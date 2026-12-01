import { ANALYSES_TEXT } from './analises';
import { BUDGET_TEXT } from './budget';
import { BUSINESS_WORDS } from './business';
import { CALENDAR_TEXT } from './calendar';
import type { IsoDate, IsoMonth } from './dates';
import { formatDateBR, formatMonthYearBR } from './dates';
import type { Investment } from './investments';
import type { Cents } from './money';
import { formatBRL } from './money';
import { ORGANIZE_TEXT } from './shortcuts';

/**
 * Atalhos do Resumo (D-105): um cartão curto, sem título, depois de "Pagamentos do mês", com as Análises do mês, o calendário do mês e, só no Pessoal e com
 * algum investimento ativo, a linha "Investir", que leva à aba com o valor de hoje e a data das atualizações. A ordem dos blocos aprovados não
 * muda (o cartão entra entre "Pagamentos do mês" e o cartão de Aprender). "Ocultar valores" vale para a linha de Investir.
 *
 * A data é a da última atualização de valor de cada investimento ativo: com todas no mesmo dia, "valores de 06/10/2026"; com dias
 * diferentes, o intervalo, "valores de 30/09/2026 a 06/10/2026" (o mais antigo primeiro, para nenhum valor velho passar por novo). Um
 * investimento ainda sem atualização vale o aportado: a linha diz quantos estão assim.
 */

export interface InvestmentsSummaryLine {
  /** Soma do valor de hoje dos investimentos ativos. */
  valueCents: Cents;
  count: number;
  /** Datas da atualização de valor (a mais antiga e a mais recente); null se nenhum tem atualização. */
  oldestOn: IsoDate | null;
  newestOn: IsoDate | null;
  /** Ativos sem nenhuma atualização de valor. */
  withoutUpdate: number;
  /** "R$ 15.955,00 · valores de 06/10/2026". */
  caption: string;
  /** Nome acessível, com o valor em reais (o app mascara com "Ocultar valores"). */
  a11y: string;
}

export const SUMMARY_SHORTCUTS_TEXT = {
  /** As Análises do mês (retorno do teste, 17/11/2026: "não estou mais achando as análises"), primeira linha do cartão. */
  analysesTitle: 'Análises do mês',
  analysesCaption: ANALYSES_TEXT.rowCaption,
  calendarTitle: CALENDAR_TEXT.rowTitle,
  /** "Contas, faturas e datas de outubro de 2026". */
  calendarCaption: (month: IsoMonth) => `Contas, faturas e datas de ${formatMonthYearBR(month)}`,
  /** "Investir", o nome da aba (o título "Seus investimentos hoje" fica só na aba, para as duas telas não se confundirem). */
  investTitle: 'Investir',
  sameDay: (d: IsoDate) => `valores de ${formatDateBR(d)}`,
  range: (from: IsoDate, to: IsoDate) => `valores de ${formatDateBR(from)} a ${formatDateBR(to)}`,
  withoutUpdate: (n: number) => (n === 1 ? '1 sem atualização de valor' : `${n} sem atualização de valor`),
  /** Toque: "Abre a aba Investir, para ver e atualizar valores". */
  investHint: 'Abre a aba Investir, para ver e atualizar valores',
} as const;

/** A linha de Investir no Resumo; null sem investimento ativo (a linha some). */
export function investmentsSummaryLine(investments: readonly Pick<Investment, 'status' | 'valueCents' | 'lastValueOn'>[]): InvestmentsSummaryLine | null {
  const active = investments.filter((i) => i.status === 'ativo');
  if (active.length === 0) return null;
  const T = SUMMARY_SHORTCUTS_TEXT;
  const dates = active.flatMap((i) => (i.lastValueOn ? [i.lastValueOn] : [])).sort();
  const oldestOn = dates[0] ?? null;
  const newestOn = dates[dates.length - 1] ?? null;
  const withoutUpdate = active.length - dates.length;
  const valueCents = active.reduce((sum, i) => sum + i.valueCents, 0);
  const parts = [formatBRL(valueCents)];
  if (oldestOn && newestOn) parts.push(oldestOn === newestOn ? T.sameDay(oldestOn) : T.range(oldestOn, newestOn));
  if (withoutUpdate > 0) parts.push(T.withoutUpdate(withoutUpdate));
  const caption = parts.join(' · ');
  return { valueCents, count: active.length, oldestOn, newestOn, withoutUpdate, caption, a11y: `${T.investTitle}, ${parts.join(', ')}` };
}

/**
 * A entrada das Análises no topo de Movimentos (D-105, retorno do teste de 17/11/2026): uma pílula "Análises" na linha do título, que não
 * empurra a lista. A linha "Ver análises do mês" depois da lista continua. O nome acessível começa pelo texto visível.
 */
export const ANALYSES_ENTRY_TEXT = {
  label: 'Análises',
  a11y: `Análises do mês. ${ANALYSES_TEXT.rowCaption}.`,
} as const;

// ---------------------------------------------------------------------------------------------------------------------
// Organizar atalhos (D-135)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * "Organizar atalhos" (D-135, item 10 do estudo de 01/12/2026): a pessoa escolhe quais atalhos o cartão do Resumo mostra e em que
 * ordem, com botões de subir e descer (sem arrastar). Só o cartão de atalhos muda: o resto do Resumo fica como está (CLAUDE.md).
 *
 * - Opções, na ordem da lista de escolha: Análises do mês, Calendário do mês, Registrar recebimento ("Anotar entrada" no negócio), Contas
 *   a pagar, Orçamento por categoria, Calculadoras, Gastos fixos e parcelamentos e, só no Pessoal, Investir e Atualizar investimentos.
 *   Cada uma abre uma tela que já existe.
 * - No máximo `SUMMARY_SHORTCUTS_MAX` (4): um a mais que os 3 de sempre, para o cartão continuar curto. Pode ficar sem nenhum: o cartão
 *   mostra só "Organizar atalhos".
 * - O padrão é o cartão de sempre (D-105): Análises do mês, Calendário do mês e Investir. Quem não mexe não vê diferença nenhuma, e uma
 *   escolha igual ao padrão não é guardada (volta a seguir o padrão).
 * - A escolha fica só no aparelho, por pessoa (`lib/device-prefs.ts`), e uma por espaço (Pessoal, Família e Negócio têm usos
 *   diferentes, e as opções do Pessoal não existem nos outros dois). Nada vai para o servidor.
 * - No cartão, Investir e Atualizar investimentos só aparecem com algum investimento ativo (nunca um R$ 0,00 enquanto carrega), e
 *   Registrar recebimento e Atualizar investimentos só para quem anota no espaço, como "Anotar gasto".
 * - Atualizar investimentos: com um investimento ativo só, abre "Atualizar valor" dele; com mais de um, a aba Investir, onde cada um tem
 *   "Atualizar valor" (não existe uma tela que atualize todos de uma vez).
 */
export const SUMMARY_SHORTCUT_IDS = [
  'analises',
  'calendario',
  'recebimento',
  'a-pagar',
  'orcamento',
  'calculadoras',
  'gastos-fixos',
  'investir',
  'atualizar-investimentos',
] as const;
export type SummaryShortcutId = (typeof SUMMARY_SHORTCUT_IDS)[number];
export type SummaryShortcutSpace = 'pessoal' | 'familia' | 'negocio';
/** A escolha guardada de cada espaço; sem a chave, vale o padrão. */
export type SummaryShortcutChoices = Partial<Record<SummaryShortcutSpace, SummaryShortcutId[]>>;

/** Quantos atalhos cabem no cartão. */
export const SUMMARY_SHORTCUTS_MAX = 4;
/** O cartão de sempre (D-105). Fora do Pessoal, Investir sai e ficam os dois primeiros. */
export const DEFAULT_SUMMARY_SHORTCUTS: readonly SummaryShortcutId[] = ['analises', 'calendario', 'investir'];
/** Só no Pessoal: investimentos não vão para a Família nem para o negócio (D-093, D-113). */
export const PERSONAL_ONLY_SHORTCUTS: readonly SummaryShortcutId[] = ['investir', 'atualizar-investimentos'];
/** Anotam alguma coisa: só aparecem no cartão para quem anota no espaço. */
export const WRITE_SHORTCUTS: readonly SummaryShortcutId[] = ['recebimento', 'atualizar-investimentos'];

const SHORTCUT_SPACES: readonly SummaryShortcutSpace[] = ['pessoal', 'familia', 'negocio'];

export function isSummaryShortcutId(value: unknown): value is SummaryShortcutId {
  return typeof value === 'string' && (SUMMARY_SHORTCUT_IDS as readonly string[]).includes(value);
}

/** As opções do espaço, na ordem da lista de escolha. */
export function summaryShortcutOptions(space: SummaryShortcutSpace): SummaryShortcutId[] {
  return SUMMARY_SHORTCUT_IDS.filter((id) => space === 'pessoal' || !PERSONAL_ONLY_SHORTCUTS.includes(id));
}

/** Uma lista limpa para o espaço: só opções dele, sem repetir, na ordem recebida, até o máximo. */
function cleanList(list: readonly unknown[], space: SummaryShortcutSpace): SummaryShortcutId[] {
  const options = summaryShortcutOptions(space);
  const out: SummaryShortcutId[] = [];
  for (const id of list) if (isSummaryShortcutId(id) && options.includes(id) && !out.includes(id)) out.push(id);
  return out.slice(0, SUMMARY_SHORTCUTS_MAX);
}

/** O padrão do espaço: o cartão de sempre, sem o que o espaço não tem. */
export function defaultSummaryShortcuts(space: SummaryShortcutSpace): SummaryShortcutId[] {
  return cleanList(DEFAULT_SUMMARY_SHORTCUTS, space);
}

/** A escolha lida do aparelho: só espaços e opções conhecidos; o que não for uma lista é ignorado (vale o padrão). */
export function parseSummaryShortcutChoices(value: unknown): SummaryShortcutChoices {
  const out: SummaryShortcutChoices = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const space of SHORTCUT_SPACES) {
    const list = (value as Record<string, unknown>)[space];
    if (Array.isArray(list)) out[space] = cleanList(list, space);
  }
  return out;
}

/** Os atalhos escolhidos no espaço, na ordem (sem escolha guardada, o padrão). */
export function summaryShortcutsFor(choices: SummaryShortcutChoices | undefined, space: SummaryShortcutSpace): SummaryShortcutId[] {
  const stored = choices?.[space];
  return stored ? cleanList(stored, space) : defaultSummaryShortcuts(space);
}

/** A lista é a do padrão do espaço (mesmos atalhos, mesma ordem)? */
export function isDefaultSummaryShortcuts(list: readonly SummaryShortcutId[], space: SummaryShortcutSpace): boolean {
  const def = defaultSummaryShortcuts(space);
  return list.length === def.length && list.every((id, i) => id === def[i]);
}

/** A escolha com a lista nova do espaço; `null` (ou uma lista igual ao padrão) apaga a do espaço, que volta a seguir o padrão. */
export function withSummaryShortcuts(choices: SummaryShortcutChoices | undefined, space: SummaryShortcutSpace, list: readonly SummaryShortcutId[] | null): SummaryShortcutChoices {
  const next: SummaryShortcutChoices = { ...(choices ?? {}) };
  const clean = list === null ? null : cleanList(list, space);
  if (clean === null || isDefaultSummaryShortcuts(clean, space)) delete next[space];
  else next[space] = clean;
  return next;
}

/** Sobe (-1) ou desce (+1) um atalho uma posição; nas pontas, nada muda. */
export function moveSummaryShortcut(list: readonly SummaryShortcutId[], id: SummaryShortcutId, delta: -1 | 1): SummaryShortcutId[] {
  const i = list.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return [...list];
  const out = [...list];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

/** Põe um atalho no fim do cartão; já cheio (ou já escolhido), nada muda. */
export function addSummaryShortcut(list: readonly SummaryShortcutId[], id: SummaryShortcutId): SummaryShortcutId[] {
  if (list.includes(id) || list.length >= SUMMARY_SHORTCUTS_MAX) return [...list];
  return [...list, id];
}

/** Tira um atalho do cartão. */
export function removeSummaryShortcut(list: readonly SummaryShortcutId[], id: SummaryShortcutId): SummaryShortcutId[] {
  return list.filter((x) => x !== id);
}

/**
 * Os atalhos que o cartão mostra agora, na ordem escolhida: os de investimento só com algum investimento ativo (`activeInvestments`
 * null enquanto carrega ou em falha: ficam de fora, nunca um R$ 0,00) e os que anotam só para quem anota no espaço.
 */
export function visibleSummaryShortcuts(list: readonly SummaryShortcutId[], facts: { activeInvestments: number | null; canWrite: boolean }): SummaryShortcutId[] {
  return list.filter((id) => {
    if (PERSONAL_ONLY_SHORTCUTS.includes(id) && !(facts.activeInvestments !== null && facts.activeInvestments > 0)) return false;
    if (WRITE_SHORTCUTS.includes(id) && !facts.canWrite) return false;
    return true;
  });
}

/** O nome de cada atalho, o mesmo no cartão e na lista de escolha. No negócio, o recebimento é "Anotar entrada". */
export function summaryShortcutTitle(id: SummaryShortcutId, space: SummaryShortcutSpace): string {
  if (id === 'recebimento' && space === 'negocio') return BUSINESS_WORDS.addIn;
  return SHORTCUT_TITLE[id];
}

const SHORTCUT_TITLE: Readonly<Record<SummaryShortcutId, string>> = {
  analises: SUMMARY_SHORTCUTS_TEXT.analysesTitle,
  calendario: SUMMARY_SHORTCUTS_TEXT.calendarTitle,
  recebimento: 'Registrar recebimento',
  'a-pagar': ORGANIZE_TEXT.payables.title,
  orcamento: BUDGET_TEXT.organize.title,
  calculadoras: ORGANIZE_TEXT.calculators.title,
  'gastos-fixos': ORGANIZE_TEXT.series.title,
  investir: SUMMARY_SHORTCUTS_TEXT.investTitle,
  'atualizar-investimentos': 'Atualizar investimentos',
};

/** A legenda fixa de cada atalho no cartão (Calendário e Investir têm a sua, montada com o mês e com os valores). */
export function summaryShortcutCaption(id: Exclude<SummaryShortcutId, 'calendario' | 'investir'>, space: SummaryShortcutSpace): string {
  switch (id) {
    case 'analises':
      return SUMMARY_SHORTCUTS_TEXT.analysesCaption;
    case 'recebimento':
      return space === 'negocio' ? 'Venda, serviço ou outro dinheiro que entrou no negócio' : 'Salário, renda extra ou outro dinheiro que entrou';
    case 'a-pagar':
      return ORGANIZE_TEXT.payables.fallback;
    case 'orcamento':
      return BUDGET_TEXT.organize.fallback;
    case 'calculadoras':
      return ORGANIZE_TEXT.calculators.caption;
    case 'gastos-fixos':
      return space === 'negocio' ? ORGANIZE_TEXT.series.businessFallback : ORGANIZE_TEXT.series.fallback;
    case 'atualizar-investimentos':
      return 'O valor de hoje, como aparece no extrato';
  }
}

export const ORGANIZE_SHORTCUTS_TEXT = {
  /** A entrada no cartão de atalhos. */
  entry: 'Organizar atalhos',
  entryHint: 'Escolhe quais atalhos aparecem aqui e em que ordem',
  title: 'Organizar atalhos',
  intro: `Escolha até ${SUMMARY_SHORTCUTS_MAX} atalhos e a ordem deles no Resumo. A escolha fica só neste aparelho.`,
  /** Com mais de um espaço: "Vale para o espaço Família. Cada espaço tem a sua escolha." */
  spaceNote: (spaceName: string): string => `Vale para o espaço ${spaceName}. Cada espaço tem a sua escolha.`,
  chosenTitle: 'No Resumo',
  othersTitle: 'Outros atalhos',
  noneChosen: 'Nenhum atalho escolhido. O cartão do Resumo fica só com "Organizar atalhos".',
  full: `Já são ${SUMMARY_SHORTCUTS_MAX} atalhos. Para pôr outro, tire um deles.`,
  /** Na lista de escolha, sob Investir e Atualizar investimentos, quando o cartão os esconde agora (nenhum investimento ativo). */
  investNote: 'Aparece no Resumo com algum investimento ativo',
  /** Na lista de escolha, sob os que anotam, para quem só vê o espaço (o cartão os esconde). */
  writeNote: 'Aparece no Resumo para quem anota neste espaço',
  moveUp: (title: string): string => `Subir ${title}`,
  moveDown: (title: string): string => `Descer ${title}`,
  remove: (title: string): string => `Tirar ${title} do Resumo`,
  add: (title: string): string => `Pôr ${title} no Resumo`,
  /** Nome da linha escolhida: "Calendário do mês, 2 de 3". */
  position: (title: string, index: number, count: number): string => `${title}, ${index} de ${count}`,
  /** O que o leitor de tela ouve depois de cada toque. */
  moved: (title: string, index: number, count: number): string => `${title} agora é o ${index} de ${count}.`,
  added: (title: string, index: number, count: number): string => `${title} entrou no Resumo, ${index} de ${count}.`,
  removed: (title: string): string => `${title} saiu do Resumo.`,
  reset: 'Voltar ao padrão',
  resetDone: 'Os atalhos voltaram ao padrão.',
  done: 'Pronto',
  /** Atalhos de investimento: o toque. */
  updateOneHint: (name: string): string => `Abre Atualizar valor de ${name}`,
  updateManyHint: 'Abre a aba Investir, onde cada investimento tem Atualizar valor',
} as const;
