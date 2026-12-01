import { isBusinessWithdrawal } from './business';
import { fold } from './comprovante/texto';
import { addMonths, monthOf, type IsoDate, type IsoMonth } from './dates';
import type { Cents } from './money';
import type { FinancialRecord } from './records';

/**
 * "Parece que se repete" (D-135, item 9, estudo de 01/12/2026): a regra de gasto que se repete todo mês, uma só para as duas sugestões de
 * gasto fixo. A importação de extrato (D-078 H, `importSuggestions`) olha as linhas importadas; o gasto anotado à mão olha, logo depois de
 * salvar, os gastos já anotados no mesmo espaço. Regras simples, sem IA, no aparelho; nada é gravado: a sugestão abre o cadastro do gasto
 * fixo preenchido, e a pessoa confere e salva.
 *
 * A regra: a mesma chave (`recurringKey`) em 2 meses diferentes ou mais, uma vez só em cada mês, com valores parecidos (o maior até 30%
 * acima do menor), e nenhum gasto fixo com descrição parecida no espaço (`similarRecurringKey`, a chave de um contida na do outro). A
 * vez só por mês (pedido de 01/12/2026) separa a conta do mês ("Plano de saúde", "Escola") do gasto que se repete várias vezes no mês
 * ("Mercado", "Padaria"), que muda de valor e não é gasto fixo.
 */

/** Em quantos meses diferentes a descrição precisa aparecer. */
export const RECURRING_MIN_MONTHS = 2;
/** Quantas vezes a descrição pode aparecer num mesmo mês: uma (mais do que isso é gasto do dia a dia, não conta do mês). */
export const RECURRING_MAX_PER_MONTH = 1;
/** O maior valor até 30% acima do menor. */
export const RECURRING_SPREAD = 1.3;

/** Palavras que só dizem o meio de pagamento ("pagamento de boleto", "pix enviado", "débito automático"): saem da chave. */
const PAYMENT_WORDS = new Set([
  'pag', 'pagto', 'pagamento', 'pgto', 'boleto', 'bol', 'pix', 'enviado', 'enviada', 'env', 'ted', 'doc', 'transferencia', 'transf',
  'deb', 'debito', 'automatico', 'aut', 'compra', 'cartao', 'de', 'do', 'da', 'dos', 'das', 'para', 'em', 'no', 'na', 'via', 'conta',
]);

/**
 * Descrição sem números, acentos, sinais e as palavras do meio de pagamento: "PAG*BOLETO ENEL 0412" e "PAG BOLETO ENEL 0511" ficam
 * iguais ("enel"), e "PAGAMENTO DE BOLETO NET" e "PAGAMENTO DE BOLETO CONDOMINIO" ficam diferentes. Sem nada além dessas palavras,
 * fica a descrição inteira sem números. Vazia quando a descrição não tem nenhuma palavra de duas letras ou mais.
 */
export function recurringKey(description: string): string {
  const words = fold(description)
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  const named = words.filter((w) => !PAYMENT_WORDS.has(w));
  return (named.length > 0 ? named : words).join(' ');
}

/** Duas chaves parecidas: iguais ou uma contida na outra ("aluguel" e "aluguel do apartamento"). Vazia nunca é parecida. */
export function similarRecurringKey(a: string, b: string): boolean {
  return a !== '' && b !== '' && (a === b || a.includes(b) || b.includes(a));
}

/** Já existe um gasto fixo com descrição parecida (qualquer descrição que ele já teve, a vigente ou as anteriores). */
export function hasSimilarSeries(key: string, seriesDescriptions: readonly string[]): boolean {
  return seriesDescriptions.some((d) => similarRecurringKey(recurringKey(d), key));
}

/** Uma ocorrência do mesmo gasto: a data e o valor. */
export interface RecurringOccurrence {
  date: IsoDate;
  amountCents: Cents;
}

/**
 * As ocorrências de uma mesma chave parecem uma conta de todo mês: em 2 meses diferentes ou mais, uma vez só em cada mês, e com valores
 * parecidos (o maior até 30% acima do menor). Devolve em quantos meses apareceu, ou null quando não se repete assim.
 */
export function repeatsMonthly(occurrences: readonly RecurringOccurrence[]): { months: number } | null {
  const amounts = occurrences.map((o) => o.amountCents).filter((c) => c > 0);
  if (amounts.length !== occurrences.length || amounts.length === 0) return null;
  const perMonth = new Map<IsoMonth, number>();
  for (const o of occurrences) perMonth.set(monthOf(o.date), (perMonth.get(monthOf(o.date)) ?? 0) + 1);
  if ([...perMonth.values()].some((n) => n > RECURRING_MAX_PER_MONTH)) return null;
  const months = perMonth.size;
  if (months < RECURRING_MIN_MONTHS) return null;
  if (Math.max(...amounts) > Math.min(...amounts) * RECURRING_SPREAD) return null;
  return { months };
}

/**
 * Até onde o gasto anotado à mão olha para trás: o mês dele e os 2 anteriores (3 meses, 3 leituras do mês, as mesmas do Resumo e de
 * Movimentos). Basta para "2 meses ou mais" e mantém a leitura curta depois de salvar.
 */
export const TYPED_RECURRING_MONTHS = 3;

/** Os meses que a sugestão do gasto anotado lê, do mais antigo ao do gasto. */
export function typedRecurringMonths(occurredOn: IsoDate): IsoMonth[] {
  const month = monthOf(occurredOn);
  return Array.from({ length: TYPED_RECURRING_MONTHS }, (_, i) => addMonths(month, i - TYPED_RECURRING_MONTHS + 1));
}

/** Um gasto anotado que conta para a regra: gasto já pago comum, sem ser pagamento de fatura nem retirada do negócio. */
type TypedRecord = Pick<
  FinancialRecord,
  'id' | 'contextId' | 'kind' | 'amountCents' | 'occurredOn' | 'description' | 'category' | 'commitmentId' | 'invoice' | 'pairedRecordId'
>;

const countsAsExpense = (r: TypedRecord) => r.kind === 'despesa' && r.invoice === null && !isBusinessWithdrawal(r) && r.amountCents > 0;

/** "Não sugerir de novo": a chave guardada no aparelho, pelo espaço e pela chave da descrição ("<contexto>|<chave>"). */
export function recurringDismissKey(contextId: string, key: string): string {
  return `${contextId}|${key}`;
}

/** Uma chave guardada que o app reconhece (o resto é ignorado ao ler as preferências). */
export function isRecurringDismissKey(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}\|[a-z]{2}[a-z ]{0,118}$/.test(value);
}

/** Quantas chaves de "Não sugerir de novo" o aparelho guarda (as mais novas). */
export const RECURRING_DISMISS_KEEP = 200;

/** Acrescenta a chave dispensada, sem repetir, ficando com as mais novas. */
export function rememberRecurringDismiss(list: readonly string[], key: string): string[] {
  return [...list.filter((k) => k !== key), key].slice(-RECURRING_DISMISS_KEEP);
}

/** A sugestão depois de salvar um gasto anotado à mão: o que vai para o cadastro do gasto fixo. */
export interface TypedRecurringSuggestion {
  /** A chave da descrição, para "Não sugerir de novo". */
  key: string;
  /** Em quantos meses diferentes apareceu (contando o deste gasto). */
  months: number;
}

/**
 * A sugestão de gasto fixo para o gasto que acabou de ser salvo (`saved`), com os gastos já anotados no mesmo espaço nos meses de
 * `typedRecurringMonths` (`history`, que pode já trazer o próprio gasto). null quando:
 * - o gasto não conta (recebimento, pagamento de conta a pagar ou de fatura, retirada do negócio);
 * - a descrição não tem chave, ou a pessoa pediu "Não sugerir de novo" para ela neste espaço (`dismissed`);
 * - já existe um gasto fixo com descrição parecida no espaço (`seriesDescriptions`);
 * - a mesma chave não aparece em 2 meses ou mais, uma vez só em cada mês, com valores parecidos (`repeatsMonthly`, a regra da
 *   importação). O próprio gasto conta no mês dele: um segundo gasto igual no mesmo mês já não é conta do mês.
 * A compra no cartão não chega aqui: ela vai para a fatura e não abre o detalhe do gasto.
 */
export function typedRecurringSuggestion(
  saved: TypedRecord,
  history: readonly TypedRecord[],
  existing: { seriesDescriptions: readonly string[]; dismissed: readonly string[] },
): TypedRecurringSuggestion | null {
  if (!countsAsExpense(saved) || saved.commitmentId !== null) return null;
  const key = recurringKey(saved.description);
  if (key === '') return null;
  if (existing.dismissed.includes(recurringDismissKey(saved.contextId, key))) return null;
  if (hasSimilarSeries(key, existing.seriesDescriptions)) return null;
  const window = new Set(typedRecurringMonths(saved.occurredOn));
  const same = new Map<string, TypedRecord>([[saved.id, saved]]);
  for (const r of history) {
    if (r.id === saved.id || r.contextId !== saved.contextId || !countsAsExpense(r) || !window.has(monthOf(r.occurredOn))) continue;
    if (recurringKey(r.description) === key) same.set(r.id, r);
  }
  const repeats = repeatsMonthly([...same.values()].map((r) => ({ date: r.occurredOn, amountCents: r.amountCents })));
  return repeats ? { key, months: repeats.months } : null;
}

/** Textos da sugestão no detalhe do gasto, logo depois de salvar. */
export const RECURRING_ASK_TEXT = {
  body: 'Parece que se repete todo mês. Quer anotar como gasto fixo?',
  /** "Mercado aparece em 2 meses, com valores parecidos." */
  /** "Plano de saúde aparece uma vez por mês, em 2 meses, com valores parecidos. ..." */
  basis: (description: string, months: number) =>
    `${description.trim()} aparece uma vez por mês, em ${months} meses, com valores parecidos. Como gasto fixo, cada mês vira uma conta a pagar.`,
  accept: 'Anotar como gasto fixo',
  acceptA11y: (description: string) => `Anotar ${description.trim()} como gasto fixo`,
  dismiss: 'Não sugerir de novo',
  dismissA11y: (description: string) => `Não sugerir de novo ${description.trim()} como gasto fixo`,
} as const;
