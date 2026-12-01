import type { CardEntry } from './records';
import { CARDS_TEXT, installmentAmounts, invoiceMonthOf, type CardDays } from './cards';
import type { IsoDate, IsoMonth } from './dates';
import { addMonths, formatMonthBR, formatMonthName, formatMonthYearBR, isValidIsoMonth, monthOf, monthsBetween } from './dates';
import { formatInteger } from './learn/format';
import { percentTenths } from './learn/math';
import type { Cents } from './money';
import { MAX_RECORD_CENTS, formatBRL, parseBRL } from './money';
import type { FinancialRecord } from './records';
import { CATEGORIES } from './records';
import { ERROR_TEXT } from './validation';
import { formatPermille } from './committed';

/**
 * Orçamento por categoria e limite pessoal de comprometimento (D-041, Ciclo F2), no contexto Pessoal. Regras puras,
 * repetidas no banco por month_budget (usado no mês) e pelas funções set_category_budget, delete_category_budget,
 * set_commitment_limit e delete_commitment_limit.
 *
 * Orçamento: valor mensal em centavos (R$ 1,00 a R$ 9.999.999,99) por categoria de despesa, com vigência "a partir de" um mês
 * (vale a linha mais recente com início até o mês mostrado). Uma linha sem valor (null) encerra a vigência: "Tirar o orçamento
 * a partir de novembro". "Sem categoria" não tem orçamento.
 *
 * Usado no mês (competência), por categoria:
 *  + gastos (despesas) com a categoria e data no mês, menos os pagamentos de fatura (só a quitação de compras já contadas);
 *  + compras no cartão: a parcela k conta no mês da compra mais (k − 1) meses, na categoria da compra (a parcela 1 cai no
 *    mês da data da compra, não no mês da fatura);
 *  − estornos de cartão informados com categoria, no mês da fatura em que foram informados (o estorno não tem data própria);
 *  nunca abaixo de zero por categoria. Encargos, saldo anterior e crédito levado não têm categoria e ficam fora. Movimentos de
 *  metas e recebimentos nunca contam.
 *
 * D-054 (decisões de 16/10/2026), sem mudar nenhuma regra acima: (1) a tela explica que o estorno conta no mês da fatura em que foi
 * informado (`categoryRefunds`, `CARDS_TEXT.refundBudget`); (2) acima de 100% a barra fica cheia, com um trecho final listrado
 * proporcional ao excedente (`overflowBar`) e o texto "R$ X acima"; o aviso de 80% pode ser dispensado no card, por categoria e mês,
 * só neste aparelho (`budgetNoticeKey`, `dismissBudgetNotice`).
 *
 * Limite pessoal: de 10% a 100% da renda de referência, em pontos inteiros, com vigência "a partir de" um mês. É escolha da
 * pessoa e nunca vem preenchido. Uma linha sem percentual (null) encerra a vigência ("Tirar o limite a partir de novembro"),
 * como no orçamento. A referência de 30% com dívidas (D-026(5)) continua só na linha de dívidas.
 *
 * Sem cor que julgue, sem nota e sem julgamento: os textos são neutros (ver BUDGET_TEXT e LIMIT_TEXT e os testes de textos).
 */

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

/** As categorias de despesa que têm orçamento (sete, com Crédito e parcelas, D-086), na ordem de sempre. "Sem categoria" não tem. */
export const BUDGET_CATEGORIES: readonly string[] = CATEGORIES.despesa;
/** Valor do orçamento: de R$ 1,00 a R$ 9.999.999,99. */
export const BUDGET_MIN_CENTS = 100;
export const BUDGET_MAX_CENTS = MAX_RECORD_CENTS;
/** "A partir de": de 24 meses antes a 12 meses depois do mês de hoje (como a renda de referência). */
export const BUDGET_MONTHS_BACK = 24;
export const BUDGET_MONTHS_AHEAD = 12;
/** Avisos dentro do app: ao chegar a 80% e ao passar de 100%. */
export const BUDGET_WARN_PERCENT = 80;
/** Limite pessoal: de 10% a 100% da renda, em pontos inteiros. */
export const LIMIT_MIN_PERCENT = 10;
export const LIMIT_MAX_PERCENT = 100;
export const LIMIT_MONTHS_BACK = BUDGET_MONTHS_BACK;
export const LIMIT_MONTHS_AHEAD = BUDGET_MONTHS_AHEAD;
/** O aviso do limite aparece quando o comprometido chega a 5 pontos dele (50 décimos) ou passa. */
export const LIMIT_NEAR_TENTHS = 50;

export function isBudgetCategory(category: unknown, categories: readonly string[] = BUDGET_CATEGORIES): category is string {
  return typeof category === 'string' && categories.includes(category);
}

// ---------------------------------------------------------------------------
// Linhas guardadas
// ---------------------------------------------------------------------------

/**
 * Orçamento de uma categoria a partir de um mês (category_budgets). amountCents null: "Tirar o orçamento a partir de {mês}"
 * (encerra a vigência). Gravado só por set_category_budget e delete_category_budget; no máximo uma linha viva por contexto,
 * categoria e mês de início.
 */
export interface CategoryBudget {
  id: string;
  contextId: string;
  category: string;
  /** Primeiro mês em que vale (no banco, o dia 1 desse mês). */
  fromMonth: IsoMonth;
  amountCents: Cents | null;
  createdBy: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Limite pessoal de comprometimento a partir de um mês (commitment_limits): percentual inteiro da renda de referência. percent
 * null: "Tirar o limite a partir de {mês}" (encerra a vigência, nenhum limite). Gravado só por set_commitment_limit e
 * delete_commitment_limit; no máximo uma linha viva por contexto e mês de início.
 */
export interface CommitmentLimit {
  id: string;
  contextId: string;
  fromMonth: IsoMonth;
  percent: number | null;
  createdBy: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** Linha vigente da categoria no mês: a mais recente com início até o mês (pode ter valor null: orçamento encerrado). */
export function budgetRowFor<T extends Pick<CategoryBudget, 'category' | 'fromMonth'>>(rows: readonly T[], category: string, month: IsoMonth): T | null {
  let best: T | null = null;
  for (const r of rows) if (r.category === category && r.fromMonth <= month && (!best || r.fromMonth > best.fromMonth)) best = r;
  return best;
}

/** Linha do limite vigente no mês: a mais recente com início até o mês (pode ter percent null: limite encerrado), ou null. */
export function limitFor<T extends Pick<CommitmentLimit, 'fromMonth'>>(rows: readonly T[], month: IsoMonth): T | null {
  let best: T | null = null;
  for (const r of rows) if (r.fromMonth <= month && (!best || r.fromMonth > best.fromMonth)) best = r;
  return best;
}

// ---------------------------------------------------------------------------
// Usado no mês
// ---------------------------------------------------------------------------

/** O que o usado no mês lê: gastos realizados e lançamentos de cartão (qualquer mês; o mês pedido filtra). */
export interface BudgetUsageSource {
  records: readonly Pick<FinancialRecord, 'kind' | 'category' | 'amountCents' | 'occurredOn' | 'invoice'>[];
  entries: readonly (Pick<CardEntry, 'kind' | 'category' | 'amountCents' | 'installments' | 'purchasedOn' | 'invoiceMonth' | 'sourceMonth'> &
    Partial<Pick<CardEntry, 'cardId' | 'installmentOffset'>>)[];
  /** Dias de fechamento e vencimento de cada cartão (pelo id): só a compra importada em andamento (D-089 B) precisa deles. */
  cardDays?: ReadonlyMap<string, CardDays>;
}

/**
 * Valor da parcela da compra que cai no mês (pela data da compra), ou 0. A compra importada em andamento (D-089 B, deslocamento
 * maior que 0) anda no orçamento a mesma distância que a importação deu à fatura da primeira parcela guardada em relação à fatura
 * natural da data: com a data da compra original, as que já passaram ficam para trás; com a data da cobrança, nada anda. O banco
 * (month_budget) faz a mesma conta.
 */
function installmentInMonth(e: BudgetUsageSource['entries'][number], month: IsoMonth, cardDays?: ReadonlyMap<string, CardDays>): Cents {
  if (e.kind !== 'compra' || e.purchasedOn === null) return 0;
  const days = (e.installmentOffset ?? 0) > 0 && e.cardId ? cardDays?.get(e.cardId) : undefined;
  const shift = days ? monthsBetween(invoiceMonthOf(days, e.purchasedOn), e.invoiceMonth) : 0;
  const k = monthsBetween(monthOf(e.purchasedOn), month) + 1 - shift;
  if (k < 1 || k > e.installments) return 0;
  return installmentAmounts(e.amountCents, e.installments)[k - 1]!;
}

/**
 * Usado no mês por categoria (as de BUDGET_CATEGORIES ou, no negócio, as de gasto do negócio, D-113), em centavos. Regra no cabeçalho do
 * arquivo; o banco a repete em month_budget.
 */
export function categoryUsage(month: IsoMonth, source: BudgetUsageSource, categories: readonly string[] = BUDGET_CATEGORIES): Record<string, Cents> {
  const spent = new Map<string, Cents>();
  const add = (category: string | null, cents: Cents) => {
    if (category !== null && isBudgetCategory(category, categories)) spent.set(category, (spent.get(category) ?? 0) + cents);
  };
  for (const r of source.records) {
    if (r.kind === 'despesa' && !r.invoice && monthOf(r.occurredOn) === month) add(r.category, r.amountCents);
  }
  for (const e of source.entries) {
    if (e.kind === 'compra') add(e.category, installmentInMonth(e, month, source.cardDays));
    // Estorno informado pela pessoa (o automático não tem categoria): desconta no mês da fatura em que foi informado.
    else if (e.kind === 'estorno' && e.sourceMonth === null && e.invoiceMonth === month) add(e.category, -e.amountCents);
  }
  return Object.fromEntries(categories.map((c) => [c, Math.max(0, spent.get(c) ?? 0)]));
}

/**
 * Estornos informados com categoria numa fatura do mês (o que o usado do mês desconta), por categoria: as seis, em centavos. Só
 * explica o usado (D-054, E1): a regra de `categoryUsage` não muda. Estorno automático (crédito levado) não tem categoria e fica fora.
 */
export function categoryRefunds(month: IsoMonth, entries: BudgetUsageSource['entries'], categories: readonly string[] = BUDGET_CATEGORIES): Record<string, Cents> {
  const refunds = new Map<string, Cents>();
  for (const e of entries) {
    if (e.kind === 'estorno' && e.sourceMonth === null && e.invoiceMonth === month && e.category !== null && isBudgetCategory(e.category, categories)) {
      refunds.set(e.category, (refunds.get(e.category) ?? 0) + e.amountCents);
    }
  }
  return Object.fromEntries(categories.map((c) => [c, refunds.get(c) ?? 0]));
}

/** Uma linha de month_budget: a categoria, o orçamento vigente (null: nenhum ou encerrado) e o usado no mês. */
export interface MonthBudgetLine {
  category: string;
  /** Linha vigente (mesmo encerrada, com valor null); null se nenhuma linha começa até o mês. */
  budgetId: string | null;
  budgetVersion: number | null;
  budgetFrom: IsoMonth | null;
  /** Valor do orçamento no mês; null sem orçamento (nenhuma linha vigente, ou a vigente foi encerrada). */
  budgetCents: Cents | null;
  usedCents: Cents;
}

/** O que month_budget devolve: uma linha por categoria, na ordem de BUDGET_CATEGORIES. */
export interface MonthBudgetRead {
  month: IsoMonth;
  lines: MonthBudgetLine[];
}

/** month_budget calculado no core: as linhas de orçamento do contexto (qualquer mês) e o que foi gasto. */
export function readMonthBudget(
  month: IsoMonth,
  budgets: readonly CategoryBudget[],
  source: BudgetUsageSource,
  categories: readonly string[] = BUDGET_CATEGORIES,
): MonthBudgetRead {
  const used = categoryUsage(month, source, categories);
  return {
    month,
    lines: categories.map((category) => {
      const row = budgetRowFor(budgets, category, month);
      return {
        category,
        budgetId: row?.id ?? null,
        budgetVersion: row?.version ?? null,
        budgetFrom: row?.fromMonth ?? null,
        budgetCents: row?.amountCents ?? null,
        usedCents: used[category] ?? 0,
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Resumo do mês
// ---------------------------------------------------------------------------

/** 0: abaixo de 80%; 1: de 80% até o valor do orçamento; 2: passou do orçamento. */
export type BudgetLevel = 0 | 1 | 2;

/** Nível pelo valor exato em centavos (nunca pelo percentual arredondado). */
export function budgetLevel(usedCents: Cents, budgetCents: Cents): BudgetLevel {
  if (usedCents > budgetCents) return 2;
  return usedCents * 100 >= budgetCents * BUDGET_WARN_PERCENT ? 1 : 0;
}

/** Percentual inteiro, para baixo: 84,9% → 84. */
export function percentFloor(usedCents: Cents, budgetCents: Cents): number {
  const a = usedCents * 100;
  return (a - (a % budgetCents)) / budgetCents;
}

// ---------------------------------------------------------------------------
// Acima de 100% (CL-10, D-054)
// ---------------------------------------------------------------------------

/** O trecho listrado nunca é menor que 2% da largura da barra, para o excedente aparecer mesmo quando é de poucos centavos. */
export const OVERFLOW_MIN_TENTHS = 20;

/** Barra de um valor contra o seu limite (orçamento ou limite pessoal). Larguras em décimos da barra inteira (0 a 1.000). */
export interface OverflowBar {
  /** max(0, usado − limite), em centavos. */
  overCents: Cents;
  /** Trecho sólido. Sem excedente, o percentual do limite (no máximo 1.000); com excedente, o que sobra do trecho listrado. */
  solidTenths: number;
  /** Trecho final listrado, proporcional ao excedente (excedente ÷ limite), de 2% da largura até a barra inteira; 0 sem excedente. */
  stripedTenths: number;
}

/**
 * A barra de `usedCents` contra `limitCents`. Até o limite, é o percentual de sempre. Acima dele, a barra fica cheia e termina num
 * trecho listrado proporcional ao excedente, limitado à largura: 133,3% (R$ 400,00 de R$ 300,00) tem 33,3% listrado e 66,7% sólido;
 * 200% ou mais é toda listrada. O excedente também sai sempre em texto ("R$ 100,00 acima"): a barra nunca é a única pista.
 */
export function overflowBar(usedCents: Cents, limitCents: Cents): OverflowBar {
  if (limitCents <= 0) return { overCents: Math.max(0, usedCents), solidTenths: 0, stripedTenths: usedCents > 0 ? 1000 : 0 };
  // Cheia só quando o usado é igual ao limite: 99,96% fica em 999, como o texto (99,9%).
  if (usedCents <= limitCents) return { overCents: 0, solidTenths: Math.min(usedCents < limitCents ? 999 : 1000, percentTenths(usedCents, limitCents)), stripedTenths: 0 };
  const overCents = usedCents - limitCents;
  const stripedTenths = Math.min(1000, Math.max(OVERFLOW_MIN_TENTHS, percentTenths(overCents, limitCents)));
  return { overCents, solidTenths: 1000 - stripedTenths, stripedTenths };
}

/** Chave do aviso de 80% dispensado: categoria e mês ("2026-10|Mercado"). Volta no mês seguinte porque a chave muda. */
export function budgetNoticeKey(month: IsoMonth, category: string): string {
  return `${month}|${category}`;
}

/** No máximo 120 avisos dispensados guardados no aparelho, os mais novos; os de mais de 24 meses atrás saem. */
export const BUDGET_NOTICE_KEEP = 120;

/** A chave guardada tem a forma "AAAA-MM|Categoria"? (o que vem do aparelho é conferido antes de valer) */
export function isBudgetNoticeKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const [month, category, ...rest] = value.split('|');
  return rest.length === 0 && month !== undefined && isValidIsoMonth(month) && category !== undefined && isBudgetCategory(category);
}

/** O aviso de 80% desta categoria e mês foi dispensado neste aparelho? */
export function isBudgetNoticeDismissed(dismissed: readonly string[], month: IsoMonth, category: string): boolean {
  return dismissed.includes(budgetNoticeKey(month, category));
}

/**
 * Lista nova com o aviso da categoria e do mês dispensado. Sem repetir, sem lixo (chaves inválidas saem), sem meses de mais de 24
 * meses antes de hoje (só das chaves que já estavam guardadas: a chave nova nunca é podada) e com no máximo `BUDGET_NOTICE_KEEP`
 * itens (os mais novos). Não muda a lista de entrada.
 */
export function dismissBudgetNotice(dismissed: readonly string[], month: IsoMonth, category: string, today: IsoDate): string[] {
  const oldest = addMonths(monthOf(today), -BUDGET_MONTHS_BACK);
  const kept = dismissed.filter((k) => isBudgetNoticeKey(k) && k.slice(0, 7) >= oldest);
  const next = [...kept, budgetNoticeKey(month, category)].filter((k, i, all) => isBudgetNoticeKey(k) && all.indexOf(k) === i);
  return next.slice(-BUDGET_NOTICE_KEEP);
}

export interface BudgetRow {
  category: string;
  budgetId: string;
  budgetVersion: number;
  budgetFrom: IsoMonth;
  budgetCents: Cents;
  usedCents: Cents;
  /** max(0, orçamento − usado). */
  leftCents: Cents;
  /** max(0, usado − orçamento). */
  overCents: Cents;
  /** Percentual do orçamento em décimos, metade para cima (pode passar de 1.000). */
  tenths: number;
  /** "34,4%" */
  percentText: string;
  /** Largura do preenchimento em décimos, de 0 a 1.000 (cheia a partir de 100%). */
  barTenths: number;
  /** Trecho sólido da barra, em décimos da largura (D-054): com excedente, o que sobra do trecho listrado. */
  solidTenths: number;
  /** Trecho final listrado, proporcional ao excedente; 0 sem excedente. */
  stripedTenths: number;
  /** "R$ 100,00 acima" (só com excedente), o texto que acompanha o trecho listrado. */
  overText: string | null;
  /** "R$ 100,00 acima do orçamento" (só com excedente), o que o leitor de tela anuncia. */
  overA11y: string | null;
  /** De 80% a menos de 100% do orçamento: o percentual inteiro, para baixo (84,9% → 84); senão null. */
  nearPercent: number | null;
  /** "Chegou a 84% do orçamento." (só com `nearPercent`), o aviso de 80% do card, que a pessoa pode dispensar. */
  nearNotice: string | null;
  level: BudgetLevel;
  /** "R$ 412,30 de R$ 1.200,00" */
  amountLine: string;
  /** "Faltam R$ 787,70", "R$ 12,30 acima do orçamento" ou "Orçamento usado por inteiro". */
  balanceLine: string;
  /** "Mercado, R$ 412,30 de R$ 1.200,00, 34,4% do orçamento. Faltam R$ 787,70." */
  a11yLabel: string;
}

export interface BudgetSummary {
  month: IsoMonth;
  /** Categorias com orçamento no mês, na ordem de BUDGET_CATEGORIES. */
  rows: BudgetRow[];
  /** Categorias sem orçamento no mês ("Definir orçamento"), na mesma ordem. */
  without: string[];
  /** Soma dos orçamentos das categorias que têm orçamento. */
  budgetCents: Cents;
  /** Soma do usado, só das categorias que têm orçamento. */
  usedCents: Cents;
  hasAny: boolean;
  /** Categoria mais perto do limite (maior percentual; empate: a primeira da ordem), ou null. */
  nearest: BudgetRow | null;
  /** "Orçado R$ 6.000,00 · Usado R$ 3.100,00"; null sem orçamento. */
  totalLine: string | null;
}

const balanceOf = (b: number, used: number) =>
  used > b ? BUDGET_TEXT.over(used - b) : used === b ? BUDGET_TEXT.full : BUDGET_TEXT.left(b - used);

export function budgetRow(line: MonthBudgetLine & { budgetId: string; budgetVersion: number; budgetFrom: IsoMonth; budgetCents: Cents }): BudgetRow {
  const { category, budgetCents: b, usedCents: used } = line;
  // 100,0% só quando o usado é igual ao orçado: 99,96% aparece como 99,9% (ainda faltam centavos) e 100,04% como 100,1% (passou).
  const rounded = percentTenths(used, b);
  const tenths = used < b ? Math.min(rounded, 999) : used > b ? Math.max(rounded, 1001) : rounded;
  const percentText = formatPermille(tenths, used);
  const balanceLine = balanceOf(b, used);
  const amountLine = BUDGET_TEXT.amounts(used, b);
  const bar = overflowBar(used, b);
  const level = budgetLevel(used, b);
  const nearPercent = level === 1 && used < b ? percentFloor(used, b) : null;
  return {
    category,
    budgetId: line.budgetId,
    budgetVersion: line.budgetVersion,
    budgetFrom: line.budgetFrom,
    budgetCents: b,
    usedCents: used,
    leftCents: Math.max(0, b - used),
    overCents: Math.max(0, used - b),
    tenths,
    percentText,
    barTenths: Math.min(1000, tenths),
    solidTenths: bar.solidTenths,
    stripedTenths: bar.stripedTenths,
    overText: bar.overCents > 0 ? BUDGET_TEXT.overShort(bar.overCents) : null,
    overA11y: bar.overCents > 0 ? BUDGET_TEXT.over(bar.overCents) : null,
    nearPercent,
    nearNotice: nearPercent === null ? null : BUDGET_TEXT.nearNotice(nearPercent),
    level,
    amountLine,
    balanceLine,
    a11yLabel: `${category}, ${amountLine}, ${percentText} do orçamento. ${balanceLine}.`,
  };
}

/**
 * Uma categoria de orçamento que o app pode mostrar mesmo sem conhecer (D-121, defensivo): nome de 1 a 40 caracteres. Um banco mais novo
 * pode devolver mais categorias do que esta versão do app conhece (como a migração que vai acrescentar "Divulgação", "Contabilidade e
 * sistemas" e "Juros e multas" ao orçamento do negócio).
 */
export function isBudgetCategoryName(category: unknown): category is string {
  return typeof category === 'string' && category.trim() !== '' && [...category].length <= 40;
}

/**
 * As linhas de month_budget que o app mostra (D-121, defensivo), por posição, ou null se a lista não é coerente (o app mostra o erro,
 * nunca um orçamento zerado). A lista do espaço é a de `lists` (o Pessoal e a Família, ou o negócio) que tem a primeira categoria
 * conhecida; as categorias dela precisam vir todas, na ordem, sem repetir. Uma categoria que o app não conhece (de nenhuma das listas,
 * vinda de um banco mais novo) é aceita, mas só fica se já tiver orçamento gravado (`hasBudgetRow`): assim o total não esconde um orçamento
 * de verdade, e esta versão nunca oferece "Definir orçamento" para uma categoria que ela não sabe gravar.
 */
export function budgetLinesToKeep(lines: readonly { category: string; hasBudgetRow: boolean }[], lists: readonly (readonly string[])[]): number[] | null {
  const list = lists.find((l) => lines.some((x) => l.includes(x.category)));
  if (!list) return null;
  const known = lines.filter((x) => list.includes(x.category)).map((x) => x.category);
  if (known.length !== list.length || known.some((c, i) => c !== list[i])) return null;
  if (new Set(lines.map((x) => x.category)).size !== lines.length) return null;
  const keep: number[] = [];
  for (const [i, x] of lines.entries()) {
    if (list.includes(x.category)) keep.push(i);
    else if (!isBudgetCategoryName(x.category) || lists.some((l) => l.includes(x.category))) return null;
    else if (x.hasBudgetRow) keep.push(i);
  }
  return keep;
}

/** Linha com orçamento no mês? (as outras vão para "Definir orçamento"). */
function hasBudget(l: MonthBudgetLine): l is MonthBudgetLine & { budgetId: string; budgetVersion: number; budgetFrom: IsoMonth; budgetCents: Cents } {
  return l.budgetCents !== null && l.budgetId !== null && l.budgetVersion !== null && l.budgetFrom !== null;
}

export function summarizeBudget(read: MonthBudgetRead): BudgetSummary {
  const rows = read.lines.filter(hasBudget).map(budgetRow);
  const without = read.lines.filter((l) => !hasBudget(l)).map((l) => l.category);
  const budgetCents = rows.reduce((s, r) => s + r.budgetCents, 0);
  const usedCents = rows.reduce((s, r) => s + r.usedCents, 0);
  let nearest: BudgetRow | null = null;
  for (const r of rows) if (!nearest || r.tenths > nearest.tenths) nearest = r;
  return {
    month: read.month,
    rows,
    without,
    budgetCents,
    usedCents,
    hasAny: rows.length > 0,
    nearest,
    totalLine: rows.length > 0 ? BUDGET_TEXT.total(budgetCents, usedCents) : null,
  };
}

/** Legenda da linha "Orçamento por categoria" em Movimentos › Organizar. */
export function budgetCaption(s: BudgetSummary): string {
  return s.nearest ? `${s.nearest.category}: ${s.nearest.amountLine}` : BUDGET_TEXT.organize.none;
}

// ---------------------------------------------------------------------------
// Aviso dentro do app: cruzar 80% ou 100% (sem notificação)
// ---------------------------------------------------------------------------

const capitalizeFirst = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

function monthNameFor(month: IsoMonth, today: IsoDate): string {
  return monthOf(today).slice(0, 4) === month.slice(0, 4) ? formatMonthName(month) : formatMonthYearBR(month);
}

/**
 * Linha neutra para a mensagem de sucesso, só no cruzamento (antes < limiar <= depois): chegou a 80% (ou mais, até o valor do
 * orçamento), chegou a 100% (usado igual ao orçamento, vindo de menos) ou passou de 100%. "Mercado chegou a 85% do orçamento
 * de outubro." / "Mercado chegou a 100% do orçamento de outubro." / "Mercado passou do orçamento de outubro em
 * R$ 12,30." Com valores ocultos, sem o valor: "Mercado passou do orçamento de outubro." before/after: a linha da categoria
 * antes e depois de gravar; sem orçamento depois, null.
 */
export function budgetCrossing(
  before: Pick<MonthBudgetLine, 'usedCents' | 'budgetCents'> | null,
  after: Pick<MonthBudgetLine, 'category' | 'usedCents' | 'budgetCents'> | null,
  month: IsoMonth,
  today: IsoDate,
  hideValues = false,
): string | null {
  if (!after || after.budgetCents === null || !before || before.budgetCents === null) return null;
  const was = budgetLevel(before.usedCents, before.budgetCents);
  const now = budgetLevel(after.usedCents, after.budgetCents);
  // Chegar exatamente ao valor do orçamento, vindo de menos (inclusive de 80% a 99%), também avisa: "chegou a 100%".
  const reachedFull = now === 1 && after.usedCents === after.budgetCents && before.usedCents < before.budgetCents;
  if (now <= was && !reachedFull) return null;
  const name = monthNameFor(month, today);
  if (now === 2) {
    return hideValues
      ? BUDGET_TEXT.crossedOverHidden(after.category, name)
      : BUDGET_TEXT.crossedOver(after.category, name, after.usedCents - after.budgetCents);
  }
  return BUDGET_TEXT.crossedNear(after.category, percentFloor(after.usedCents, after.budgetCents), name);
}

/**
 * Linha de uso do orçamento na mensagem de sucesso (D-089 E, ideia do teste de 09/11/2026: "para o usuário saber o quanto está se
 * aproximando, ao salvar o gasto"): sempre que a categoria tem orçamento no mês, "Mercado: R$ 1.550,00 de R$ 1.800,00 em outubro
 * (86%)."; com valores ocultos, "Mercado: 86% do orçamento de outubro.". null sem orçamento.
 */
export function budgetUsageLine(after: Pick<MonthBudgetLine, 'category' | 'usedCents' | 'budgetCents'> | null, month: IsoMonth, today: IsoDate, hideValues = false): string | null {
  if (!after || after.budgetCents === null) return null;
  const name = monthNameFor(month, today);
  const percent = percentFloor(after.usedCents, after.budgetCents);
  return hideValues ? BUDGET_TEXT.usageHidden(after.category, percent, name) : BUDGET_TEXT.usage(after.category, after.usedCents, after.budgetCents, percent, name);
}

/** O aviso depois de salvar: ao cruzar 80% ou 100%, a frase do cruzamento (budgetCrossing); senão, a linha de uso (budgetUsageLine). */
export function budgetNotice(
  before: Pick<MonthBudgetLine, 'usedCents' | 'budgetCents'> | null,
  after: Pick<MonthBudgetLine, 'category' | 'usedCents' | 'budgetCents'> | null,
  month: IsoMonth,
  today: IsoDate,
  hideValues = false,
): string | null {
  return budgetCrossing(before, after, month, today, hideValues) ?? budgetUsageLine(after, month, today, hideValues);
}

// ---------------------------------------------------------------------------
// Formulário do orçamento
// ---------------------------------------------------------------------------

/** "A partir de": de 24 meses antes a 12 depois do mês de hoje. */
export function budgetMonthBounds(today: IsoDate): { min: IsoMonth; max: IsoMonth } {
  const m = monthOf(today);
  return { min: addMonths(m, -BUDGET_MONTHS_BACK), max: addMonths(m, BUDGET_MONTHS_AHEAD) };
}

/** Mesmos códigos do banco: mes_invalido e vigencia_fora_do_intervalo; null quando aceito. */
export function budgetMonthError(month: unknown, today: IsoDate): 'mes_invalido' | 'vigencia_fora_do_intervalo' | null {
  if (typeof month !== 'string' || !isValidIsoMonth(month)) return 'mes_invalido';
  const { min, max } = budgetMonthBounds(today);
  return month < min || month > max ? 'vigencia_fora_do_intervalo' : null;
}

/** Valor do orçamento: null aceito (tirar o orçamento); senão de R$ 1,00 a R$ 9.999.999,99. */
export function budgetAmountError(amountCents: Cents | null): 'valor_invalido' | 'valor_acima_do_limite' | null {
  if (amountCents === null) return null;
  if (!Number.isSafeInteger(amountCents) || amountCents < BUDGET_MIN_CENTS) return 'valor_invalido';
  if (amountCents > BUDGET_MAX_CENTS) return 'valor_acima_do_limite';
  return null;
}

/** Ordem das conferências de set_category_budget depois da versão e da autoria: mês de início, valor. */
export const BUDGET_INPUT_CODE_ORDER = ['vigencia_fora_do_intervalo', 'valor_invalido', 'valor_acima_do_limite'] as const;

export const BUDGET_ERROR_TEXT = {
  ...ERROR_TEXT,
  valor_invalido: 'Informe um valor de R$ 1,00 ou mais, como 1.200,00.',
  valor_acima_do_limite: 'O valor máximo do orçamento é R$ 9.999.999,99.',
  categoria_invalida: 'Escolha uma das categorias de gasto.',
  mes_invalido: 'Escolha um mês entre dois anos atrás e os próximos 12 meses.',
  vigencia_fora_do_intervalo: 'Escolha um mês entre dois anos atrás e os próximos 12 meses.',
  versao_desatualizada: 'O orçamento deste mês foi alterado em outro aparelho. Confira o valor atual antes de salvar.',
  nao_encontrado: 'Este orçamento foi excluído. Confira os orçamentos atuais.',
} as const;

export interface BudgetDraft {
  category: string;
  amountText: string;
  fromMonth: IsoMonth;
}

export type BudgetValidation =
  | { ok: true; category: string; fromMonth: IsoMonth; amountCents: Cents }
  | { ok: false; errors: Partial<Record<'amountText' | 'fromMonth', string>> };

/** Validação do formulário, na ordem do banco (mês, valor). A categoria vem da rota e não é um campo. */
export function validateBudgetDraft(draft: BudgetDraft, today: IsoDate): BudgetValidation {
  const errors: Partial<Record<'amountText' | 'fromMonth', string>> = {};
  const monthError = budgetMonthError(draft.fromMonth, today);
  if (monthError) errors.fromMonth = BUDGET_ERROR_TEXT[monthError];
  const cents = parseBRL(draft.amountText);
  const amountError = cents === null ? 'valor_invalido' : budgetAmountError(cents);
  if (amountError) errors.amountText = BUDGET_ERROR_TEXT[amountError];
  if (errors.fromMonth || errors.amountText) return { ok: false, errors };
  return { ok: true, category: draft.category, fromMonth: draft.fromMonth, amountCents: cents! };
}

/** O que o endereço /orcamento/{categoria} aceita: o nome exato (sem acento ou caixa, o endereço é o nome codificado). */
export function budgetCategoryFromParam(param: string | string[] | undefined, categories: readonly string[] = BUDGET_CATEGORIES): string | null {
  const value = Array.isArray(param) ? param[0] : param;
  return typeof value === 'string' && isBudgetCategory(value, categories) ? value : null;
}

// ---------------------------------------------------------------------------
// Limite pessoal: validação e textos de situação
// ---------------------------------------------------------------------------

export const LIMIT_ERROR_TEXT = {
  ...ERROR_TEXT,
  percentual_invalido: 'Informe um número inteiro de 10 a 100.',
  mes_invalido: 'Escolha um mês entre dois anos atrás e os próximos 12 meses.',
  vigencia_fora_do_intervalo: 'Escolha um mês entre dois anos atrás e os próximos 12 meses.',
  versao_desatualizada: 'O limite deste mês foi alterado em outro aparelho. Confira o valor atual antes de salvar.',
  nao_encontrado: 'Este limite foi excluído. Confira o limite atual.',
} as const;

export function limitMonthBounds(today: IsoDate): { min: IsoMonth; max: IsoMonth } {
  const m = monthOf(today);
  return { min: addMonths(m, -LIMIT_MONTHS_BACK), max: addMonths(m, LIMIT_MONTHS_AHEAD) };
}

export function limitMonthError(month: unknown, today: IsoDate): 'mes_invalido' | 'vigencia_fora_do_intervalo' | null {
  if (typeof month !== 'string' || !isValidIsoMonth(month)) return 'mes_invalido';
  const { min, max } = limitMonthBounds(today);
  return month < min || month > max ? 'vigencia_fora_do_intervalo' : null;
}

/** null aceito (tirar o limite: encerra a vigência); senão um número inteiro de 10 a 100. */
export function limitPercentError(percent: unknown): 'percentual_invalido' | null {
  if (percent === null) return null;
  return typeof percent === 'number' && Number.isInteger(percent) && percent >= LIMIT_MIN_PERCENT && percent <= LIMIT_MAX_PERCENT ? null : 'percentual_invalido';
}

/** "40", "40%" ou " 40 " → 40; decimais, texto e vazio → null. */
export function parseLimitPercent(text: string): number | null {
  const m = /^\s*(\d{1,3})\s*%?\s*$/.exec(text);
  return m ? Number(m[1]) : null;
}

export interface LimitDraft {
  percentText: string;
  fromMonth: IsoMonth;
}

export type LimitValidation =
  | { ok: true; fromMonth: IsoMonth; percent: number }
  | { ok: false; errors: Partial<Record<'percentText' | 'fromMonth', string>> };

/** Validação do formulário, na ordem do banco (mês, percentual). */
export function validateLimitDraft(draft: LimitDraft, today: IsoDate): LimitValidation {
  const errors: Partial<Record<'percentText' | 'fromMonth', string>> = {};
  const monthError = limitMonthError(draft.fromMonth, today);
  if (monthError) errors.fromMonth = LIMIT_ERROR_TEXT[monthError];
  const percent = parseLimitPercent(draft.percentText);
  if (percent === null || limitPercentError(percent)) errors.percentText = LIMIT_ERROR_TEXT.percentual_invalido;
  if (errors.fromMonth || errors.percentText) return { ok: false, errors };
  return { ok: true, fromMonth: draft.fromMonth, percent: percent! };
}

export type LimitKind = 'dentro' | 'perto' | 'acima';

/** Situação de um mês em relação ao limite pessoal. Comparação em milésimos, como o percentual que a tela mostra. */
export interface LimitStatus {
  month: IsoMonth;
  percent: number;
  /** Comprometido em milésimos da renda (committedPermille). */
  permille: number;
  /** limite − comprometido, em décimos de ponto; negativo quando passou. */
  diffTenths: number;
  kind: LimitKind;
  /** "28,0% de 30% que você escolheu" */
  line: string;
  /** Só 'perto' e 'acima': "Novembro está a 2,0 pontos do limite de 30% que você escolheu." */
  note: string | null;
  /** A barra do comprometido contra o limite (D-054); null sem a renda de referência em centavos na chamada. */
  bar: LimitBar | null;
}

/** Barra do limite pessoal: 100% da barra é o limite em reais (percentual × renda de referência). */
export interface LimitBar extends OverflowBar {
  /** Limite em centavos: a renda de referência × percentual ÷ 100, para baixo. */
  limitCents: Cents;
  /** "R$ 780,00 acima" (só 'acima'), o texto que acompanha o trecho listrado. */
  overText: string | null;
  /** "R$ 780,00 acima do limite" (só 'acima'), o que o leitor de tela anuncia. */
  overA11y: string | null;
}

/** O limite em reais: renda de referência × percentual ÷ 100, para baixo (R$ 6.000,00 a 60% = R$ 3.600,00). */
export function limitAmountCents(referenceCents: Cents, percent: number): Cents {
  return Math.floor((referenceCents * percent) / 100);
}

/**
 * A barra do comprometido contra o limite. Só fica "acima" quando a situação do mês também é 'acima' (a comparação em milésimos
 * que a tela mostra), então a barra e a frase nunca discordam: o excedente é o comprometido menos o limite, de pelo menos R$ 0,01.
 */
function limitBar(kind: LimitKind, committedCents: Cents, referenceCents: Cents, percent: number): LimitBar {
  const limitCents = limitAmountCents(referenceCents, percent);
  const over = kind === 'acima' ? Math.max(1, committedCents - limitCents) : 0;
  const bar = over > 0 ? overflowBar(limitCents + over, limitCents) : overflowBar(Math.min(committedCents, limitCents), limitCents);
  return {
    ...bar,
    limitCents,
    overText: over > 0 ? LIMIT_TEXT.overShort(over) : null,
    overA11y: over > 0 ? LIMIT_TEXT.overA11y(over) : null,
  };
}

/** "2,0" a partir de 20 décimos. */
const tenthsText = (t: number) => `${Math.floor(t / 10)},${t % 10}`;
/** "ponto" até 1,0 e "pontos" acima. */
const pointsWord = (t: number) => (t <= 10 ? 'ponto' : 'pontos');

function monthStart(month: IsoMonth, today: IsoDate): string {
  const name = monthNameFor(month, today);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

/**
 * Situação do mês pelo comprometido (milésimos da renda de referência) e pelo limite vigente. Sem referência ou sem limite,
 * null: o limite só aparece com a renda de referência definida. 'perto': a 5 pontos do limite ou menos (inclusive no limite);
 * 'acima': passou do limite. referenceCents (opcional): a renda de referência, para a barra do limite (`bar`).
 */
export function limitStatus(
  month: IsoMonth,
  committedPermilleValue: number | null,
  committedCents: Cents,
  limitPercent: number | null,
  today: IsoDate,
  referenceCents: Cents | null = null,
): LimitStatus | null {
  if (committedPermilleValue === null || limitPercent === null) return null;
  const diffTenths = limitPercent * 10 - committedPermilleValue;
  const kind: LimitKind = diffTenths < 0 ? 'acima' : diffTenths <= LIMIT_NEAR_TENTHS ? 'perto' : 'dentro';
  const line = LIMIT_TEXT.line(formatPermille(committedPermilleValue, committedCents), limitPercent);
  let note: string | null = null;
  const start = monthStart(month, today);
  if (kind === 'acima') note = LIMIT_TEXT.over(start, tenthsText(-diffTenths), pointsWord(-diffTenths), limitPercent);
  else if (kind === 'perto') {
    note = diffTenths === 0 ? LIMIT_TEXT.atLimit(start, limitPercent) : LIMIT_TEXT.near(start, tenthsText(diffTenths), pointsWord(diffTenths), limitPercent);
  }
  const bar = referenceCents === null || referenceCents <= 0 ? null : limitBar(kind, committedCents, referenceCents, limitPercent);
  return { month, percent: limitPercent, permille: committedPermilleValue, diffTenths, kind, line, note, bar };
}

/** Um mês para o aviso ao gravar uma conta: comprometido em milésimos (null sem referência). */
export interface LimitWatchMonth {
  month: IsoMonth;
  committedPermille: number | null;
  committedCents: Cents;
}

/**
 * "Com esta conta, novembro chega a 32,0% da renda, acima do limite de 30% que você escolheu." Só no cruzamento: o primeiro mês
 * (em ordem) que antes estava no limite ou abaixo e agora está acima. Sem limite no mês ou sem renda de referência, nada.
 */
export function limitCrossing(
  before: readonly LimitWatchMonth[],
  after: readonly LimitWatchMonth[],
  limits: readonly Pick<CommitmentLimit, 'fromMonth' | 'percent'>[],
  today: IsoDate,
): string | null {
  const was = new Map(before.map((m) => [m.month, m]));
  for (const m of [...after].sort((a, b) => a.month.localeCompare(b.month))) {
    const limit = limitFor(limits, m.month);
    const percent = limit?.percent ?? null;
    if (percent === null || m.committedPermille === null) continue;
    const over = (permille: number) => permille > percent * 10;
    const prev = was.get(m.month);
    if (over(m.committedPermille) && !(prev && prev.committedPermille !== null && over(prev.committedPermille))) {
      return LIMIT_TEXT.crossed(monthNameFor(m.month, today), formatPermille(m.committedPermille, m.committedCents), percent);
    }
  }
  return null;
}

/** Meses previstos que passam do limite, com a frase curta de sempre (Próximos meses). */
export function limitNotesFor(
  months: readonly LimitWatchMonth[],
  limits: readonly Pick<CommitmentLimit, 'fromMonth' | 'percent'>[],
  today: IsoDate,
): Record<IsoMonth, string> {
  const out: Record<IsoMonth, string> = {};
  for (const m of months) {
    const status = limitStatus(m.month, m.committedPermille, m.committedCents, limitFor(limits, m.month)?.percent ?? null, today);
    if (status?.kind === 'acima' && status.note) out[m.month] = status.note;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Textos
// ---------------------------------------------------------------------------

const BUDGET_CARD_RULE =
  'No orçamento, cada compra no cartão conta a partir do mês da compra: a 1ª parcela no mês da compra, a 2ª no mês seguinte, e assim por diante, mesmo antes de a fatura ser paga. Em Pago, ela só entra quando a fatura é paga.';
const BUDGET_PAID_RULE = 'Gastos e contas pagas contam no mês da data do pagamento.';

/**
 * As regras de contagem no fim da tela Orçamento por categoria (estudo de 25/11/2026, sinal 23, e revisão de 26/11/2026): a das compras
 * no cartão só quando o espaço aberto tem algum cartão (no Pessoal ou no Negócio, que tem o dele); a dos gastos e contas pagas sempre,
 * porque vale com ou sem cartão, também na Família.
 */
export function budgetRuleNotes(spaceHasCard: boolean): string[] {
  return spaceHasCard ? [BUDGET_CARD_RULE, BUDGET_PAID_RULE] : [BUDGET_PAID_RULE];
}

/** Textos do orçamento por categoria. Neutros: sem cor que julgue, sem julgamento. */
export const BUDGET_TEXT = {
  title: 'Orçamento por categoria',
  intro: 'Defina quanto você pretende usar por mês em cada categoria de gasto.',
  /**
   * A regra de hoje (CL-01): a mesma na tela do orçamento, no guia e no manual (teste em `regressao-revisao.test.ts`). A parcela k
   * conta no mês da compra mais (k - 1); a compra não cai inteira no mês dela, e o pagamento da fatura não conta de novo.
   */
  cardRule: BUDGET_CARD_RULE,
  /** Gastos comuns e contas pagas: pela data do pagamento (o gasto da conta paga leva a categoria dela). */
  paidRule: BUDGET_PAID_RULE,
  /** As duas frases juntas, como aparecem na tela do orçamento, no passo do guia e no manual. */
  rule: `${BUDGET_CARD_RULE} ${BUDGET_PAID_RULE}`,
  /** Orçamento é do usado no mês; Pago por categoria é do que foi pago. */
  versusPaid: 'O orçamento conta o usado no mês. Pago por categoria mostra o que foi pago, e a compra no cartão entra em Pago quando a fatura é paga.',
  retry: 'Tentar de novo',
  loadError: 'Não foi possível carregar o orçamento.',
  withBudgetTitle: 'Com orçamento',
  withoutTitle: 'Definir orçamento',
  withoutHint: 'Categorias sem orçamento neste mês.',
  noneYet: 'Nenhum orçamento definido neste mês. Escolha uma categoria abaixo para começar.',
  noCategoryNote: 'Gastos sem categoria não têm orçamento.',
  /** "Orçado R$ 6.000,00 · Usado R$ 3.100,00" */
  total: (budgetCents: Cents, usedCents: Cents) => `Orçado ${formatBRL(budgetCents)} · Usado ${formatBRL(usedCents)}`,
  totalNote: 'Soma só as categorias com orçamento.',
  /** "R$ 412,30 de R$ 1.200,00" */
  amounts: (usedCents: Cents, budgetCents: Cents) => `${formatBRL(usedCents)} de ${formatBRL(budgetCents)}`,
  /** "Faltam R$ 787,70" */
  left: (cents: Cents) => `Faltam ${formatBRL(cents)}`,
  /** "R$ 12,30 acima do orçamento" */
  over: (cents: Cents) => `${formatBRL(cents)} acima do orçamento`,
  full: 'Orçamento usado por inteiro',
  /** O texto do trecho listrado da barra (D-054): "R$ 100,00 acima". O leitor de tela diz `over`. */
  overShort: (cents: Cents) => `${formatBRL(cents)} acima`,
  /** O aviso de 80% no card, que pode ser dispensado: "Chegou a 84% do orçamento." */
  nearNotice: (percent: number) => `Chegou a ${formatInteger(percent)}% do orçamento.`,
  dismissNotice: 'Dispensar aviso',
  /** "Dispensar aviso de Mercado em outubro de 2026" */
  dismissNoticeA11y: (category: string, month: IsoMonth) => `Dispensar aviso de ${category} em ${formatMonthYearBR(month)}`,
  dismissNoticeHint: 'O aviso some só neste aparelho e volta no mês seguinte.',
  /** Categoria com estorno informado numa fatura do mês (D-054, E1): "Inclui estorno de R$ 150,00. O estorno conta no mês da fatura..." */
  refundNote: (cents: Cents) => `Inclui estorno de ${formatBRL(cents)}. ${CARDS_TEXT.refundBudget.rule}`,
  /**
   * O cartão do orçamento no Resumo (D-133, retorno da Elis: "Tá muito difícil achar os orçamentos também"): no celular,
   * depois dos atalhos, e no computador, abaixo de "Pagamentos do mês", em todo espaço. Os números são os da tela do orçamento.
   */
  summary: {
    title: 'Orçamento do mês',
    none: 'Nenhum orçamento definido neste mês.',
    /** Só para quem pode anotar no espaço, ao lado de "Criar orçamento". */
    noneHint: 'Com um orçamento por categoria, este cartão mostra quanto já foi usado.',
    create: 'Criar orçamento',
    see: 'Ver o orçamento',
  },
  /** Legenda de Movimentos › Organizar. */
  organize: {
    title: 'Orçamento por categoria',
    none: 'Nenhum orçamento definido',
    fallback: 'Quanto usar por mês em cada categoria',
  },
  /** Composição › Por categoria: "de R$ 1.200,00 orçados". */
  budgeted: (cents: Cents) => `de ${formatBRL(cents)} orçados`,
  /** Nome acessível de uma barra de Por categoria com orçamento: "Mercado, R$ 412,30, 23,4% do pago, de R$ 1.200,00 orçados". */
  budgetedA11y: (label: string, cents: Cents) => `${label}, ${BUDGET_TEXT.budgeted(cents)}`,
  seeBudget: 'Ver orçamento por categoria',
  /** Barra das categorias: nome acessível, mês e orçamento. */
  defineButton: (category: string) => `Definir orçamento de ${category}`,
  changeButton: (category: string) => `Alterar orçamento de ${category}`,
  monthPick: (month: IsoMonth) => `Orçamento de ${formatMonthYearBR(month)}`,
  // Formulário /orcamento/[categoria].
  form: {
    title: (category: string) => `Orçamento de ${category}`,
    intro: (category: string) => `Quanto você pretende usar por mês em ${category}. Vale a partir do mês escolhido, até você mudar.`,
    amountLabel: 'Valor por mês',
    fromLabel: 'A partir de',
    fromHint: 'Meses anteriores ao escolhido não mudam.',
    save: 'Salvar orçamento',
    cancel: 'Cancelar',
    remove: 'Tirar o orçamento',
    /** "Tirar o orçamento a partir de novembro de 2026" */
    removeFrom: (month: IsoMonth) => `Tirar o orçamento a partir de ${formatMonthYearBR(month)}`,
    /** "Tirar o orçamento de Mercado a partir de novembro?" */
    removeTitle: (category: string, month: IsoMonth) => `Tirar o orçamento de ${category} a partir de ${formatMonthYearBR(month)}?`,
    removeBody: 'Os meses anteriores continuam com o orçamento que tinham. Você pode definir outro quando quiser.',
    removeConfirm: 'Tirar orçamento',
    /**
     * Desfazer a retirada: exclui a linha sem valor do mês, e a anterior volta a valer. Só é oferecido quando a linha anterior
     * tem valor, e o texto diz qual: "Voltar a R$ 1.000,00 por mês, valor de setembro de 2026".
     */
    restore: (cents: Cents, fromMonth: IsoMonth) => `Voltar a ${formatBRL(cents)} por mês, valor de ${formatMonthYearBR(fromMonth)}`,
    restoreTitle: (cents: Cents, month: IsoMonth) => `Voltar a ${formatBRL(cents)} por mês a partir de ${formatMonthYearBR(month)}?`,
    restoreBody: 'A retirada deste mês é desfeita, e o valor anterior volta a valer.',
    restoreConfirm: 'Voltar ao valor anterior',
    /** "Orçamento de Mercado salvo. Vale a partir de outubro." */
    saved: (category: string, month: IsoMonth) => `Orçamento de ${category} salvo. Vale a partir de ${formatMonthName(month)}.`,
    /** "Orçamento de Mercado tirado a partir de novembro." */
    removed: (category: string, month: IsoMonth) => `Orçamento de ${category} tirado a partir de ${formatMonthName(month)}.`,
    deleted: (category: string) => `Linha do orçamento de ${category} excluída.`,
    /** Linhas do histórico do orçamento da categoria. */
    historyTitle: 'Histórico',
    historyRow: (month: IsoMonth, cents: Cents | null) => `${capitalizeFirst(formatMonthYearBR(month))}: ${cents === null ? 'sem orçamento' : `${formatBRL(cents)} por mês`}`,
    existing: (month: IsoMonth) => `Já existe um orçamento a partir de ${formatMonthYearBR(month)}. Ao salvar, ele é alterado.`,
    monthPrev: (month: IsoMonth) => `Mês anterior: ${formatMonthYearBR(month)}`,
    monthNext: (month: IsoMonth) => `Próximo mês: ${formatMonthYearBR(month)}`,
    unknown: 'Esta categoria não tem orçamento.',
  },
  // Aviso dentro do app, depois de salvar um gasto ou uma compra no cartão.
  /** "Mercado chegou a 85% do orçamento de outubro." */
  crossedNear: (category: string, percent: number, monthName: string) => `${category} chegou a ${formatInteger(percent)}% do orçamento de ${monthName}.`,
  /** "Mercado passou do orçamento de outubro em R$ 12,30." */
  crossedOver: (category: string, monthName: string, overCents: Cents) => `${category} passou do orçamento de ${monthName} em ${formatBRL(overCents)}.`,
  /** Valores ocultos: sem o valor. */
  crossedOverHidden: (category: string, monthName: string) => `${category} passou do orçamento de ${monthName}.`,
  /** Fora do cruzamento (D-089 E): "Mercado: R$ 1.550,00 de R$ 1.800,00 em outubro (86%)." */
  usage: (category: string, usedCents: Cents, budgetCents: Cents, percent: number, monthName: string) =>
    `${category}: ${formatBRL(usedCents)} de ${formatBRL(budgetCents)} em ${monthName} (${formatInteger(percent)}%).`,
  /** Valores ocultos: "Mercado: 86% do orçamento de outubro." */
  usageHidden: (category: string, percent: number, monthName: string) => `${category}: ${formatInteger(percent)}% do orçamento de ${monthName}.`,
} as const;

/** Textos do limite pessoal de comprometimento. Neutros: sem cor que julgue, sem julgamento. */
export const LIMIT_TEXT = {
  title: 'Seu limite',
  intro: 'Escolha até quanto da sua renda de referência você quer comprometer por mês com contas. É uma escolha sua: o Clarevo não sugere um valor.',
  noReference: 'Para escolher um limite, informe antes a sua renda de referência.',
  none: 'Você ainda não escolheu um limite.',
  choose: 'Escolher meu limite',
  change: 'Alterar meu limite',
  /** "28,0% de 30% que você escolheu" */
  line: (percentText: string, percent: number) => `${percentText} de ${percent}% que você escolheu`,
  /** "Novembro está a 2,0 pontos do limite de 30% que você escolheu." */
  near: (month: string, points: string, word: string, percent: number) => `${month} está a ${points} ${word} do limite de ${percent}% que você escolheu.`,
  /** "Novembro está no limite de 30% que você escolheu." */
  atLimit: (month: string, percent: number) => `${month} está no limite de ${percent}% que você escolheu.`,
  /** "Novembro passou 3,5 pontos do limite de 30% que você escolheu." */
  over: (month: string, points: string, word: string, percent: number) => `${month} passou ${points} ${word} do limite de ${percent}% que você escolheu.`,
  /** O texto do trecho listrado da barra do limite (D-054): "R$ 780,00 acima". */
  overShort: (cents: Cents) => `${formatBRL(cents)} acima`,
  /** O que o leitor de tela diz: "R$ 780,00 acima do limite". */
  overA11y: (cents: Cents) => `${formatBRL(cents)} acima do limite`,
  /** Aviso ao gravar uma conta: "Com esta conta, novembro chega a 32,0% da renda, acima do limite de 30% que você escolheu." */
  crossed: (monthName: string, percentText: string, percent: number) =>
    `Com esta conta, ${monthName} chega a ${percentText} da renda, acima do limite de ${percent}% que você escolheu.`,
  // Formulário /renda-comprometida/limite.
  form: {
    title: 'Seu limite',
    percentLabel: 'Limite da renda (%)',
    percentHint: 'Um número inteiro de 10 a 100.',
    percentPlaceholder: 'De 10 a 100',
    fromLabel: 'Vale a partir de',
    save: 'Salvar limite',
    cancel: 'Cancelar',
    /** "Tirar o limite a partir de novembro de 2026" */
    removeFrom: (month: IsoMonth) => `Tirar o limite a partir de ${formatMonthYearBR(month)}`,
    /** "Tirar o limite a partir de novembro de 2026?" */
    removeTitle: (month: IsoMonth) => `Tirar o limite a partir de ${formatMonthYearBR(month)}?`,
    removeBody: 'Os meses anteriores continuam com o limite que tinham. Você pode escolher outro quando quiser.',
    removeConfirm: 'Tirar limite',
    /** Desfazer a retirada: só quando a linha anterior tem percentual, e o texto diz qual. */
    restore: (percent: number, fromMonth: IsoMonth) => `Voltar a ${percent}% da renda, limite de ${formatMonthYearBR(fromMonth)}`,
    restoreTitle: (percent: number, month: IsoMonth) => `Voltar a ${percent}% da renda a partir de ${formatMonthYearBR(month)}?`,
    restoreBody: 'A retirada deste mês é desfeita, e o limite anterior volta a valer.',
    restoreConfirm: 'Voltar ao limite anterior',
    /** "Limite de 40% salvo. Vale a partir de outubro." */
    saved: (percent: number, month: IsoMonth) => `Limite de ${percent}% salvo. Vale a partir de ${formatMonthName(month)}.`,
    /** "Limite tirado a partir de novembro." */
    removed: (month: IsoMonth) => `Limite tirado a partir de ${formatMonthName(month)}.`,
    /** Exclusão da linha sem percentual (voltar ao anterior) ou de uma linha sem nada antes. */
    deleted: 'Linha do limite excluída.',
    endedHere: (month: IsoMonth) => `O limite foi tirado a partir de ${formatMonthYearBR(month)}. Ao salvar, um percentual volta a valer.`,
    existing: (month: IsoMonth) => `Já existe um limite a partir de ${formatMonthYearBR(month)}. Ao salvar, ele é alterado.`,
    monthPrev: (month: IsoMonth) => `Mês anterior: ${formatMonthYearBR(month)}`,
    monthNext: (month: IsoMonth) => `Próximo mês: ${formatMonthYearBR(month)}`,
  },
} as const;

/**
 * O mês que fechou dentro do orçamento (pedido do Enzo em 12/11/2026): todas as categorias com orçamento ficaram no valor definido ou
 * abaixo, e pelo menos uma teve gasto (mês sem gasto nas categorias não é "dentro do orçamento", é mês sem anotação). null sem
 * orçamento, sem gasto ou com alguma categoria acima: nesses casos nada aparece (nunca um recado negativo).
 */
export function budgetClosedWithin(s: BudgetSummary): { month: IsoMonth; categories: number } | null {
  if (!s.hasAny || s.rows.some((r) => r.overCents > 0) || !s.rows.some((r) => r.usedCents > 0)) return null;
  return { month: s.month, categories: s.rows.length };
}

/** Até que dia do mês seguinte o Resumo mostra a comemoração do mês que fechou dentro do orçamento. */
export const BUDGET_CELEBRATION_LAST_DAY = 15;

export const BUDGET_CELEBRATION_TEXT = {
  /**
   * "Orçamento do mês passado" (D-133): o cartão fala do mês que fechou, e o Resumo do celular já tem o cartão "Orçamento do mês", do mês
   * de agora (`BUDGET_TEXT.summary.title`); com o mesmo nome, os dois apareciam juntos nos primeiros dias do mês.
   */
  eyebrow: 'Orçamento do mês passado',
  title: (month: IsoMonth) => `${formatMonthBR(month)} fechou dentro do orçamento`,
  body: (categories: number) =>
    categories === 1
      ? 'A categoria com orçamento ficou dentro do valor que você definiu.'
      : `As ${categories} categorias com orçamento ficaram dentro do valor que você definiu.`,
  // Só o nome do mês: com o ano, o botão passava da largura da tela em 320 px.
  open: (month: IsoMonth) => `Ver o orçamento de ${formatMonthName(month)}`,
  dismiss: 'Fechar',
} as const;
