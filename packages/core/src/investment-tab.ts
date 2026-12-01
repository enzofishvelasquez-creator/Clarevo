import type { IsoDate } from './dates';
import { addMonthsToDate, formatDateBR, formatDayMonth, isValidIsoDate, monthOf } from './dates';
import { VALUE_SOURCE_NOTE } from './investment-detail';
import type { InvestmentDetailsDraft } from './investment-details';
import { guaranteeOf, institutionKey, taxRegimeOf } from './investment-details';
import type { AllocationDimension } from './investment-insights';
import { FGC_LIMIT_CENTS, allocationUseful, investmentAllocation } from './investment-insights';
import type { Investment, InvestmentKind, InvestmentMovement, InvestmentPlan } from './investments';
import { INVESTMENT_TEXT, joinNamesBR } from './investments';
import { estimateNetIncome, netEstimateWhen } from './investment-tax';
import type { Cents } from './money';
import { formatBRL } from './money';

/**
 * Aba Investir, melhorias da D-103 (estudo "Bolsa no site e aba Investir", seção "Dezesseis melhorias para Investir"): de quando é cada
 * valor (item 1), o ganho em reais antes da porcentagem e "Como a conta é feita" (item 2), modelos de registro na tela vazia (item 5), a
 * divisão por instituição com a soma da garantia do FGC (item 9) e a revisão opcional do plano de aportes (item 14). Só organiza o que a
 * pessoa registrou: nada aqui recomenda produto, instituição ou momento, e nada tem cor de alerta.
 */

type MovementLike = Pick<InvestmentMovement, 'kind' | 'amountCents' | 'occurredOn'> & { note?: string | null; createdAt?: string; id?: string };

// ---------------------------------------------------------------------------
// 1. De quando é cada valor
// ---------------------------------------------------------------------------

/**
 * De onde veio o valor registrado: digitado pela pessoa (o extrato), o preço publicado do título, a cota do fundo ou a taxa contratada.
 * Os três últimos vêm de "Usar este valor" no investimento, que grava a atualização com a observação de VALUE_SOURCE_NOTE; sem ela (ou
 * com a observação mudada pela pessoa), o valor conta como digitado.
 */
export type ValueSource = { kind: 'extrato' } | { kind: 'tesouro'; on: IsoDate } | { kind: 'cota'; on: IsoDate } | { kind: 'taxa' };


const brDateToIso = (d: string): IsoDate | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return isValidIsoDate(iso) ? iso : null;
};

/** A origem pela observação da atualização (exatamente como VALUE_SOURCE_NOTE grava); qualquer outra observação: o extrato. */
export function valueSourceFromNote(note: string | null | undefined): ValueSource {
  const text = (note ?? '').trim();
  if (text === VALUE_SOURCE_NOTE.rate()) return { kind: 'taxa' };
  const treasury = /^Pelo preço do Tesouro Nacional de (\d{2}\/\d{2}\/\d{4})$/.exec(text);
  const treasuryOn = treasury ? brDateToIso(treasury[1]!) : null;
  if (treasuryOn) return { kind: 'tesouro', on: treasuryOn };
  const fund = /^Pela cota do fundo de (\d{2}\/\d{2}\/\d{4})$/.exec(text);
  const fundOn = fund ? brDateToIso(fund[1]!) : null;
  if (fundOn) return { kind: 'cota', on: fundOn };
  return { kind: 'extrato' };
}

export interface ValueStamp {
  /** O dia da última atualização de valor (null sem nenhuma: o valor é o aplicado menos o resgatado). */
  on: IsoDate | null;
  source: ValueSource;
  /** Aportes e resgates depois da última atualização (o valor de hoje os soma e desconta pelo valor de cada um). */
  depositsAfter: boolean;
  withdrawalsAfter: boolean;
}

/**
 * De quando é o valor de um investimento: a última atualização até hoje (no mesmo dia, a criada por último, como nas contas do valor),
 * de onde ela veio e se houve aportes ou resgates depois.
 */
export function investmentValueStamp(movements: readonly MovementLike[], today: IsoDate): ValueStamp {
  const live = movements.filter((m) => m.occurredOn <= today);
  let last: MovementLike | null = null;
  for (const m of live) {
    if (m.kind !== 'valor') continue;
    if (last === null || m.occurredOn > last.occurredOn || (m.occurredOn === last.occurredOn && (m.createdAt ?? '') >= (last.createdAt ?? ''))) last = m;
  }
  if (last === null) return { on: null, source: { kind: 'extrato' }, depositsAfter: false, withdrawalsAfter: false };
  const on = last.occurredOn;
  return {
    on,
    source: valueSourceFromNote(last.note),
    depositsAfter: live.some((m) => m.kind === 'aporte' && m.occurredOn > on),
    withdrawalsAfter: live.some((m) => m.kind === 'resgate' && m.occurredOn > on),
  };
}

/** De quando são os valores da carteira (card azul): a data mais antiga e a mais recente das últimas atualizações dos ativos. */
export interface PortfolioDates {
  from: IsoDate | null;
  to: IsoDate | null;
  /** Ativos sem nenhuma atualização de valor no mês de hoje, na ordem recebida (os sem nenhuma atualização também). */
  notThisMonth: string[];
}

export function portfolioValueDates(items: readonly Pick<Investment, 'name' | 'status' | 'lastValueOn'>[], today: IsoDate): PortfolioDates {
  const active = items.filter((i) => i.status === 'ativo');
  const dates = active.map((i) => i.lastValueOn).filter((d): d is IsoDate => d !== null && d <= today).sort();
  const month = monthOf(today);
  return {
    from: dates[0] ?? null,
    to: dates[dates.length - 1] ?? null,
    notThisMonth: active.filter((i) => i.lastValueOn === null || monthOf(i.lastValueOn) !== month).map((i) => i.name),
  };
}

const afterText = (s: ValueStamp) =>
  s.depositsAfter && s.withdrawalsAfter
    ? ', mais os aportes e menos os resgates depois dessa data'
    : s.depositsAfter
      ? ', mais os aportes depois dessa data'
      : s.withdrawalsAfter
        ? ', menos os resgates depois dessa data'
        : '';

export const TAB_VALUE_DATE_TEXT = {
  /** Linha de cada investimento na lista. */
  row: (s: ValueStamp): string => {
    if (s.on === null) return 'Sem atualização do extrato: mostra o que foi aplicado.';
    const after = afterText(s);
    switch (s.source.kind) {
      case 'tesouro':
        return `Valor de ${formatDateBR(s.on)}, pelo preço do Tesouro Nacional de ${formatDateBR(s.source.on)}${after}.`;
      case 'cota':
        return `Valor de ${formatDateBR(s.on)}, pela cota do fundo de ${formatDateBR(s.source.on)}${after}.`;
      case 'taxa':
        return `Valor de ${formatDateBR(s.on)}, pela taxa contratada${after}.`;
      default:
        return `Atualizado por você em ${formatDateBR(s.on)}${after}.`;
    }
  },
  /** Linha do card azul: "Valores de 30/09 a 06/10/2026, como você registrou." */
  card: (d: PortfolioDates): string => {
    if (d.from === null || d.to === null) return 'Nenhum valor atualizado ainda: o total é o que foi aplicado.';
    if (d.from === d.to) return `Valores de ${formatDateBR(d.to)}, como você registrou.`;
    const from = d.from.slice(0, 4) === d.to.slice(0, 4) ? formatDayMonth(d.from) : formatDateBR(d.from);
    return `Valores de ${from} a ${formatDateBR(d.to)}, como você registrou.`;
  },
  /** "Sem atualização neste mês: Previdência e Ações." */
  notThisMonth: (names: readonly string[]) => `Sem atualização neste mês: ${joinNamesBR(names)}.`,
  /** Uma falha ao recarregar com os valores de antes ainda na tela (nunca zero no lugar deles). */
  stale: 'Não foi possível atualizar agora. Os valores abaixo são os últimos carregados, cada um com a data dele.',
  /** Os movimentos não vieram: os totais e a lista continuam, sem as partes que dependem deles. */
  partial: 'Não foi possível carregar tudo agora. Os valores abaixo são os últimos registrados, cada um com a data dele.',
  retry: 'Tentar de novo',
} as const;

// ---------------------------------------------------------------------------
// 2. Ganho em reais primeiro e "Como a conta é feita"
// ---------------------------------------------------------------------------

export interface PortfolioTotals {
  valueCents: Cents;
  depositsCents: Cents;
  withdrawalsCents: Cents;
  incomeCents: Cents;
  /** valor + resgatado + rendimentos recebidos − aportado. */
  gainCents: Cents;
}

/** Os totais dos ativos (os encerrados ficam fora, como no card azul). */
export function portfolioTotals(items: readonly Pick<Investment, 'status' | 'valueCents' | 'depositsCents' | 'withdrawalsCents' | 'incomeCents'>[]): PortfolioTotals {
  const active = items.filter((i) => i.status === 'ativo');
  const sum = (f: (i: (typeof active)[number]) => number) => active.reduce((a, i) => a + f(i), 0);
  const valueCents = sum((i) => i.valueCents);
  const depositsCents = sum((i) => i.depositsCents);
  const withdrawalsCents = sum((i) => i.withdrawalsCents);
  const incomeCents = sum((i) => i.incomeCents);
  return { valueCents, depositsCents, withdrawalsCents, incomeCents, gainCents: valueCents + withdrawalsCents + incomeCents - depositsCents };
}

/** Ganho ÷ aportado (fração), desde o primeiro aporte; null sem aporte. */
export function gainOverInvested(gainCents: Cents, depositsCents: Cents): number | null {
  return depositsCents > 0 ? gainCents / depositsCents : null;
}

const signedPct = (fraction: number) => INVESTMENT_TEXT.percent(fraction);

export const HOW_CALC_TEXT = {
  /** "+2,94% sobre o investido" (logo abaixo do ganho em reais). */
  onInvested: (fraction: number) => `${signedPct(fraction)} sobre o investido`,
  open: 'Como a conta é feita',
  openHint: 'Explica cada número do card',
  title: 'Como a conta é feita',
  close: 'Fechar',
  note: 'O Clarevo faz a conta só com o que você registra. O extrato de cada instituição é o que vale.',
} as const;

export interface HowLine {
  title: string;
  text: string;
}

/**
 * As linhas de "Como a conta é feita", com os números do card. Resgatado e rendimentos só aparecem quando existem. D-135 (item 12): com
 * `view`, a linha da escolha do número principal no fim; com "Líquido estimado" (e o líquido calculado), o líquido estimado primeiro e o
 * ganho e a porcentagem pelo líquido, como no card.
 */
export function howCalculatedLines(t: PortfolioTotals, view?: { mode: InvestmentMainValue; net: PortfolioNetTotals | null }): HowLine[] {
  const net = view?.mode === 'liquido' ? view.net : null;
  const out: HowLine[] = [];
  if (net) out.push({ title: MAIN_VALUE_TEXT.netTotal(net.netCents), text: MAIN_VALUE_TEXT.howNet(net) });
  out.push(
    {
      title: net ? MAIN_VALUE_TEXT.statement(t.valueCents) : `Valor de hoje: ${formatBRL(t.valueCents)}`,
      text: 'A soma do último valor que você registrou em cada investimento ativo, mais os aportes e menos os resgates feitos depois dele. Investimento sem atualização entra pelo que foi aplicado.',
    },
    { title: INVESTMENT_TEXT.invested(t.depositsCents), text: 'A soma do que você colocou nos investimentos ativos, sem os rendimentos.' },
  );
  if (t.withdrawalsCents > 0) out.push({ title: INVESTMENT_TEXT.withdrawn(t.withdrawalsCents), text: 'O que você já tirou deles. Entra no ganho, porque saiu com o rendimento junto.' });
  if (t.incomeCents > 0) out.push({ title: INVESTMENT_TEXT.income(t.incomeCents), text: 'O que caiu na sua conta, como dividendos e juros pagos.' });
  const gain = net ? net.gainCents : t.gainCents;
  const result = gain < 0 ? `perda de ${formatBRL(-gain)}` : `ganho de ${formatBRL(gain)}`;
  out.push(
    net
      ? {
          title: MAIN_VALUE_TEXT.gain(gain),
          text: `O líquido estimado, mais o resgatado e os rendimentos recebidos, menos o aportado: ${formatBRL(net.netCents)} + ${formatBRL(t.withdrawalsCents)} + ${formatBRL(t.incomeCents)} − ${formatBRL(t.depositsCents)}. Resultado: ${result}, estimado.`,
        }
      : {
          title: INVESTMENT_TEXT.gain(t.gainCents),
          text: `Valor de hoje, mais o resgatado e os rendimentos recebidos, menos o aportado: ${formatBRL(t.valueCents)} + ${formatBRL(t.withdrawalsCents)} + ${formatBRL(t.incomeCents)} − ${formatBRL(t.depositsCents)}. Resultado: ${result}.`,
        },
  );
  const share = gainOverInvested(gain, t.depositsCents);
  if (share !== null) {
    out.push({
      title: net ? MAIN_VALUE_TEXT.onInvested(share) : HOW_CALC_TEXT.onInvested(share),
      text: `${net ? 'O ganho líquido estimado' : 'O ganho'} dividido pelo aportado: ${formatBRL(gain)} ÷ ${formatBRL(t.depositsCents)}. É o total desde o primeiro aporte, não uma taxa ao ano nem a do mês.`,
    });
  }
  out.push({
    title: 'De quando é cada valor',
    text: 'Cada valor é do dia em que você o atualizou. A lista mostra a data de cada investimento, e o card vai da data mais antiga à mais recente.',
  });
  out.push({
    title: 'Desempenho',
    text: 'Em "Ver desempenho", cada investimento é comparado com o CDI, o IPCA e a poupança no próprio período. Acima da inflação: (1 + rendimento) ÷ (1 + IPCA) − 1, no mesmo período.',
  });
  if (view) out.push({ title: MAIN_VALUE_TEXT.howTitle, text: MAIN_VALUE_TEXT.howChoice });
  return out;
}

// ---------------------------------------------------------------------------
// D-135 (item 12): o número principal "como no extrato" ou "líquido estimado"
// ---------------------------------------------------------------------------

/**
 * A escolha do número principal da aba Investir, guardada só no aparelho (lib/device-prefs.ts). "Como no extrato" é o padrão: para quem não
 * escolhe, nada muda.
 */
export type InvestmentMainValue = 'extrato' | 'liquido';
export const INVESTMENT_MAIN_VALUES: readonly InvestmentMainValue[] = ['extrato', 'liquido'];
export const DEFAULT_INVESTMENT_MAIN_VALUE: InvestmentMainValue = 'extrato';

export function isInvestmentMainValue(v: unknown): v is InvestmentMainValue {
  return typeof v === 'string' && (INVESTMENT_MAIN_VALUES as readonly string[]).includes(v);
}

type NetItem = Pick<Investment, 'id' | 'kind' | 'subkind' | 'status' | 'valueCents' | 'liquidity' | 'maturityOn'>;

export interface InvestmentNetValue {
  /** O valor menos o IR e o IOF estimados. */
  netCents: Cents;
  /** IR e IOF estimados juntos. */
  taxCents: Cents;
  /** Resgate só no vencimento: a estimativa é na data do vencimento, como no detalhe (`netEstimateWhen`). */
  atMaturity: boolean;
}

/**
 * O líquido estimado de um investimento ativo, a mesma conta do card "Se resgatasse hoje" do detalhe (`estimateNetIncome` na data de
 * `netEstimateWhen`): só na tabela regressiva e nos isentos de IR. Nas outras regras (fundos com come-cotas, ações, FII, previdência,
 * criptoativos, o tipo Outro), no resgate só no vencimento sem a data, e nos encerrados, null: entra pelo valor do extrato. O valor de
 * partida é o da lista (o mesmo do card azul).
 */
export function investmentNetValue(i: NetItem, movements: readonly MovementLike[], today: IsoDate): InvestmentNetValue | null {
  if (i.status !== 'ativo') return null;
  const regime = taxRegimeOf(i.kind, i.subkind);
  if (regime !== 'regressiva' && regime !== 'isento') return null;
  const when = netEstimateWhen(i, today);
  if (when.on === null) return null;
  const e = estimateNetIncome(
    regime,
    i.subkind,
    movements.filter((m) => m.occurredOn <= today),
    when.on,
  );
  if (!e) return null;
  const taxCents = Math.min(Math.max(0, e.irCents + e.iofCents), Math.max(0, i.valueCents));
  return { netCents: i.valueCents - taxCents, taxCents, atMaturity: when.on !== today };
}

export interface PortfolioNetTotals {
  /** O número principal: o líquido estimado dos que têm, mais o valor do extrato dos outros. */
  netCents: Cents;
  /** IR e IOF estimados somados. */
  taxCents: Cents;
  /** Ganho líquido estimado: líquido + resgatado + rendimentos recebidos − aportado. */
  gainCents: Cents;
  /** Quantos ativos têm o líquido estimado, e quantos entram pelo valor do extrato. */
  estimatedCount: number;
  statementCount: number;
  /** Algum dos estimados só pode ser resgatado no vencimento (a estimativa dele é no vencimento). */
  anyAtMaturity: boolean;
  /** O líquido de cada ativo que tem a estimativa, pelo id. */
  byId: ReadonlyMap<string, InvestmentNetValue>;
}

/** Os totais com "Líquido estimado" (D-135, item 12), só dos ativos, como o card azul. */
export function portfolioNetTotals(
  items: readonly (NetItem & Pick<Investment, 'depositsCents' | 'withdrawalsCents' | 'incomeCents'>)[],
  movements: readonly (MovementLike & { investmentId: string })[],
  today: IsoDate,
): PortfolioNetTotals {
  const active = items.filter((i) => i.status === 'ativo');
  const byId = new Map<string, InvestmentNetValue>();
  let netCents = 0;
  let taxCents = 0;
  let statementCount = 0;
  for (const i of active) {
    const n = investmentNetValue(
      i,
      movements.filter((m) => m.investmentId === i.id),
      today,
    );
    if (n) {
      byId.set(i.id, n);
      netCents += n.netCents;
      taxCents += n.taxCents;
    } else {
      statementCount += 1;
      netCents += i.valueCents;
    }
  }
  const t = portfolioTotals(active);
  return {
    netCents,
    taxCents,
    gainCents: netCents + t.withdrawalsCents + t.incomeCents - t.depositsCents,
    estimatedCount: byId.size,
    statementCount,
    anyAtMaturity: [...byId.values()].some((n) => n.atMaturity),
    byId,
  };
}

const people = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

export const MAIN_VALUE_TEXT = {
  /** A escolha, logo abaixo do card azul. */
  label: 'Mostrar o total',
  option: { extrato: 'Como no extrato', liquido: 'Líquido estimado' } as Readonly<Record<InvestmentMainValue, string>>,
  hint: 'Líquido estimado: o valor menos o IR e o IOF estimados, se resgatasse hoje. A escolha fica só neste aparelho.',
  /** O selo do card, sempre à vista com "Líquido estimado". */
  badge: 'Estimado',
  badgeA11y: 'Estimado: o imposto é uma estimativa pela regra em vigor, não o valor do resgate',
  /** "Líquido estimado: R$ 15.889,08" (nome acessível e "Como a conta é feita"). */
  netTotal: (c: Cents) => `Líquido estimado: ${formatBRL(c)}`,
  /** Embaixo do número principal. */
  basis: (n: Pick<PortfolioNetTotals, 'anyAtMaturity'>) =>
    `Líquido estimado, se resgatasse hoje.${n.anyAtMaturity ? ' Nos que só podem ser resgatados no vencimento, a estimativa é para o vencimento.' : ''}`,
  /** O total do extrato, em segundo plano. */
  statement: (c: Cents) => `No extrato: ${formatBRL(c)}`,
  /** "1 investimento entra pelo valor do extrato." */
  statementCount: (n: number) => (n === 1 ? '1 investimento entra pelo valor do extrato.' : `${n} investimentos entram pelo valor do extrato.`),
  /** "Ganho líquido estimado: R$ 389,08" ou "Perda líquida estimada: R$ 12,00" (sem cor). */
  gain: (c: Cents) => (c < 0 ? `Perda líquida estimada: ${formatBRL(-c)}` : `Ganho líquido estimado: ${formatBRL(c)}`),
  onInvested: (fraction: number) => `${signedPct(fraction)} sobre o investido, líquido estimado`,
  /** Os movimentos não vieram: sem eles não há estimativa, e o card mostra o extrato. */
  unavailable: 'Sem os movimentos agora, o líquido estimado não aparece. O total é o do extrato.',
  /** As linhas da lista com "Líquido estimado". */
  rowNet: (n: Pick<InvestmentNetValue, 'atMaturity'>, statementCents: Cents) => `${n.atMaturity ? 'Líquido estimado no vencimento' : 'Líquido estimado'}. No extrato: ${formatBRL(statementCents)}.`,
  rowStatement: 'Pelo valor do extrato, sem estimativa de imposto.',
  /** "Como a conta é feita". */
  howNet: (n: PortfolioNetTotals) =>
    [
      `O valor de hoje de cada investimento, menos o IR e o IOF estimados, se resgatasse hoje: ${formatBRL(n.taxCents)} no total.`,
      n.anyAtMaturity ? 'Nos que só podem ser resgatados no vencimento, a estimativa é para o vencimento, como no detalhe de cada um.' : null,
      n.statementCount > 0
        ? `${people(n.statementCount, 'investimento entra', 'investimentos entram')} pelo valor do extrato: o Clarevo só estima o imposto da tabela regressiva e dos isentos, não o de fundos com come-cotas, ações, FII, previdência e outros.`
        : null,
      'É uma estimativa pela regra em vigor, não o valor do resgate.',
    ]
      .filter(Boolean)
      .join(' '),
  howTitle: 'Como no extrato ou líquido estimado',
  howChoice:
    'Em "Mostrar o total", você escolhe o número principal do card e da lista. "Como no extrato" é o valor que você registra. "Líquido estimado" tira o IR e o IOF estimados dos investimentos da tabela regressiva e dos isentos; os outros entram pelo valor do extrato. A escolha fica só neste aparelho.',
} as const;

// ---------------------------------------------------------------------------
// 5. Modelos de registro na tela vazia
// ---------------------------------------------------------------------------

/** Modelos de registro (nunca sugestão de produto): o que a pessoa já tem. Os nomes internos não citam produto. */
export type InvestmentTemplate = 'reserva' | 'titulo' | 'banco' | 'outro';
export const INVESTMENT_TEMPLATES: readonly InvestmentTemplate[] = ['reserva', 'titulo', 'banco', 'outro'];

export const INVESTMENT_TEMPLATE_TEXT = {
  title: 'Por onde começar o registro',
  intro: 'Escolha o que você já tem. O formulário abre com uma parte preenchida, e dá para mudar tudo.',
  label: {
    reserva: 'Reserva de emergência',
    titulo: 'Título do Tesouro',
    banco: 'CDB, LCI ou LCA que já tenho',
    outro: 'Outro investimento',
  } as Readonly<Record<InvestmentTemplate, string>>,
  hint: {
    reserva: 'O dinheiro guardado para imprevistos, onde ele estiver.',
    titulo: 'Um título público que você já comprou.',
    banco: 'Um título de banco que você já tem, com a taxa do contrato.',
    outro: 'Ações, fundos, previdência, criptoativos ou outro tipo.',
  } as Readonly<Record<InvestmentTemplate, string>>,
  note: 'São só modelos para registrar o que você já tem. O Clarevo não indica onde investir.',
} as const;

export interface InvestmentTemplatePreset {
  name: string;
  kind: InvestmentKind | null;
  details: Partial<InvestmentDetailsDraft>;
  /** Abre "Mais detalhes (opcional)" para a pessoa ver o que veio preenchido. */
  openDetails: boolean;
}

/**
 * O que cada modelo preenche no formulário de novo investimento: o tipo e, no título de banco, a forma de render mais comum ("Porcentagem
 * do CDI", que a pessoa troca se o contrato for outro). No título público, a forma de render vem ao escolher qual é o título, como já
 * acontece no formulário. A reserva leva só o nome e o tipo. Valor, data e taxa ficam sempre em branco.
 */
export function investmentTemplatePreset(t: InvestmentTemplate): InvestmentTemplatePreset {
  switch (t) {
    case 'reserva':
      return { name: INVESTMENT_TEMPLATE_TEXT.label.reserva, kind: 'renda_fixa', details: {}, openDetails: false };
    case 'titulo':
      return { name: '', kind: 'titulos_publicos', details: {}, openDetails: true };
    case 'banco':
      return { name: '', kind: 'renda_fixa', details: { indexKind: 'cdi' }, openDetails: true };
    default:
      return { name: '', kind: null, details: {}, openDetails: false };
  }
}

/** O modelo pelo parâmetro "modelo" da rota de novo investimento (texto ou lista do expo-router); desconhecido: null. */
export function investmentTemplateFrom(param: unknown): InvestmentTemplate | null {
  const value = Array.isArray(param) ? param[0] : param;
  return typeof value === 'string' && (INVESTMENT_TEMPLATES as readonly string[]).includes(value) ? (value as InvestmentTemplate) : null;
}

// ---------------------------------------------------------------------------
// 9. Por instituição, com a soma da garantia do FGC
// ---------------------------------------------------------------------------

/** A ordem das divisões na aba: "Por instituição" logo depois de "Por tipo". */
export const TAB_ALLOCATION_ORDER: readonly AllocationDimension[] = ['kind', 'institution', 'subkind', 'liquidity', 'index', 'guarantee'];

type AllocationItem = Parameters<typeof investmentAllocation>[0][number];

/**
 * As divisões que aparecem: cada uma quando diz alguma coisa (allocationUseful), e "Por instituição" sempre que algum ativo com valor
 * tem a instituição na ficha, mesmo uma só, para a pessoa comparar a soma com o limite do FGC.
 */
export function tabAllocationDimensions(items: readonly AllocationItem[], today: IsoDate): AllocationDimension[] {
  return TAB_ALLOCATION_ORDER.filter((d) =>
    d === 'institution'
      ? items.some((i) => i.status === 'ativo' && i.valueCents > 0 && i.institution !== null)
      : allocationUseful(investmentAllocation(items, d, today)),
  );
}

/** A soma dos ativos com garantia do FGC por instituição (pela chave da fatia "Por instituição") e os que têm a garantia sem a instituição. */
export function fgcByInstitutionKey(items: readonly AllocationItem[]): { byKey: Map<string, Cents>; withoutInstitution: string[]; totalCents: Cents } {
  const byKey = new Map<string, Cents>();
  const withoutInstitution: string[] = [];
  let totalCents = 0;
  for (const i of items) {
    if (i.status !== 'ativo' || i.valueCents <= 0 || guaranteeOf(i.kind, i.subkind) !== 'fgc') continue;
    totalCents += i.valueCents;
    if (!i.institution) withoutInstitution.push(i.name);
    else byKey.set(institutionKey(i.institution), (byKey.get(institutionKey(i.institution)) ?? 0) + i.valueCents);
  }
  return { byKey, withoutInstitution, totalCents };
}

export const INSTITUTION_FGC_TEXT = {
  /** Embaixo da fatia da instituição: "R$ 10.875,00 em produtos com garantia do FGC." */
  slice: (cents: Cents) => `${formatBRL(cents)} em produtos com garantia do FGC.`,
  /** O limite, dito como informação (sem alerta), para a pessoa comparar com as somas. */
  limit: `Para comparar: a garantia do FGC vai até ${formatBRL(FGC_LIMIT_CENTS)} por pessoa em cada instituição ou conglomerado.`,
} as const;

// ---------------------------------------------------------------------------
// 14. Revisão opcional do plano de aportes
// ---------------------------------------------------------------------------

/** O convite aparece depois de 3 meses sem revisar o plano. */
export const PLAN_REVIEW_MONTHS = 3;

const asDate = (value: string | null | undefined): IsoDate | null => {
  const d = (value ?? '').slice(0, 10);
  return isValidIsoDate(d) ? d : null;
};

/** Meses completos de `from` até `today` (0 quando `from` é depois de hoje): o maior n com from + n meses ≤ today. */
export function fullMonthsSince(from: IsoDate, today: IsoDate): number {
  if (from >= today) return 0;
  let n = 0;
  while (addMonthsToDate(from, n + 1) <= today) n += 1;
  return n;
}

/**
 * Meses desde a última revisão do plano quando o convite deve aparecer, ou null. A revisão é a última mudança do plano (a data de
 * alteração dele) ou a última vez que a pessoa abriu a tela do plano neste aparelho, a mais recente. "Agora não" oculta o convite por
 * mais 3 meses. Sem plano, nunca.
 */
export function planReviewDue(
  plan: Pick<InvestmentPlan, 'updatedAt'> | null,
  device: { reviewedOn: string | null; dismissedOn: string | null },
  today: IsoDate,
): number | null {
  if (!plan) return null;
  const changed = asDate(plan.updatedAt);
  const seen = asDate(device.reviewedOn);
  const last = changed && seen ? (changed > seen ? changed : seen) : (changed ?? seen);
  if (!last) return null;
  const months = fullMonthsSince(last, today);
  if (months < PLAN_REVIEW_MONTHS) return null;
  const dismissed = asDate(device.dismissedOn);
  if (dismissed && fullMonthsSince(dismissed, today) < PLAN_REVIEW_MONTHS) return null;
  return months;
}

export const PLAN_REVIEW_TEXT = {
  /** "Faz 3 meses que você revisou o plano. Quer conferir?" */
  invite: (months: number) => `Faz ${months} meses que você revisou o plano. Quer conferir?`,
  later: 'Agora não',
  laterA11y: 'Agora não: ocultar o convite para conferir o plano de aportes',
} as const;
