import type { IsoDate, IsoMonth } from './dates';
import { addDays, addMonths, addMonthsToDate, daysBetween, formatDateBR, formatListDate, formatMonthBR, formatMonthName, monthOf, monthRange } from './dates';
import { dueKindOf, isCommitmentOverdue, lastOnTimeDay, nextBusinessDayWhen } from './dia-util';
import { formatBRL } from './money';
import type { Commitment, CommitmentInput } from './records';
import type { ToPaySummary } from './summary';

/**
 * Situação derivada de uma conta a pagar. Nunca é gravada (D-021, regra 4). `paga_em_parte` (CL-07) é só da conta de uma fatura de
 * cartão paga por menos que o total: o resto foi para a fatura seguinte (D-037(6)), e a tela da fatura diz "Paga em parte".
 */
export type CommitmentSituation = 'paga' | 'paga_em_parte' | 'vencida' | 'vence_hoje' | 'a_vencer';

/** Conta de fatura de cartão paga por menos que o total da fatura: o que sobrou vira "Saldo anterior" na fatura seguinte. */
export function isPartialInvoicePayment(c: Pick<Commitment, 'invoice' | 'status' | 'payment' | 'amountCents'>): boolean {
  return c.invoice !== null && c.status === 'quitado' && c.payment !== null && c.payment.amountCents < c.amountCents;
}

/**
 * Comparação de texto ISO, sem passar por Date local. Paga nunca é vencida, mesmo paga depois do vencimento. A conta de uma fatura
 * paga em parte é "paga em parte", igual à tela da fatura.
 *
 * "Vencida" é a de D-061 (`effectiveOverdue`): com vencimento em sábado, domingo ou feriado nacional, só depois que o próximo dia útil
 * termina (conta do ano: a partir do dia seguinte à data cadastrada). Até lá a conta é "a vencer", ou "vence hoje" no último dia sem
 * atraso, que nessa tolerância é o próximo dia útil.
 */
export function commitmentSituation(c: Commitment, today: IsoDate): CommitmentSituation {
  if (c.status === 'quitado') return isPartialInvoicePayment(c) ? 'paga_em_parte' : 'paga';
  const last = lastOnTimeDay(c.dueOn, dueKindOf(c));
  if (last < today) return 'vencida';
  if (last === today) return 'vence_hoje';
  return 'a_vencer';
}

/** "Vence terça, 13/10 (próximo dia útil)" quando a tolerância de D-061 vale para a conta; senão null. */
function nextBusinessDayDueLabel(c: Pick<Commitment, 'dueOn' | 'invoice' | 'series'>, today: IsoDate): string | null {
  const w = nextBusinessDayWhen(c.dueOn, dueKindOf(c), today);
  return w === null ? null : `Vence ${w.when}`;
}

/** Mês por extenso no texto: "dezembro" e, em outro ano que o de hoje, "janeiro de 2027" (como invoiceMonthLabel, em cards.ts). */
function monthLabelFor(month: string, today: IsoDate): string {
  const name = formatMonthName(month);
  return month.slice(0, 4) === today.slice(0, 4) ? name : `${name} de ${month.slice(0, 4)}`;
}

/**
 * Legenda da conta a pagar: "Vence amanhã", "Vence em 3 dias · 10/10", "Vence em 15/10", "Venceu em 05/10", "Paga em 07/10" e, na
 * conta de uma fatura paga em parte, "Paga em parte em 08/11 · R$ 230,00 foram para a fatura de dezembro". A data leva o ano só
 * quando é de outro ano que o de hoje ("Venceu em 20/12/2025"; formatListDate). Com vencimento em dia que não
 * é útil (D-061): "Vence terça, 13/10 (próximo dia útil)" ou "Vence hoje (próximo dia útil)"; a data cadastrada segue no detalhe.
 */
export function dueText(c: Commitment, today: IsoDate): string {
  switch (commitmentSituation(c, today)) {
    case 'paga':
      return c.payment ? `Paga em ${formatListDate(c.payment.paidOn, today)}` : 'Paga';
    case 'paga_em_parte': {
      const paid = c.payment!;
      const next = addMonths(c.invoice!.month, 1);
      return `Paga em parte em ${formatListDate(paid.paidOn, today)} · ${formatBRL(c.amountCents - paid.amountCents)} foram para a fatura de ${monthLabelFor(next, today)}`;
    }
    case 'vencida':
      return `Venceu em ${formatListDate(c.dueOn, today)}`;
    case 'vence_hoje':
      return nextBusinessDayDueLabel(c, today) ?? 'Vence hoje';
    case 'a_vencer': {
      const grace = nextBusinessDayDueLabel(c, today);
      if (grace) return grace;
      const days = daysBetween(today, c.dueOn);
      if (days === 1) return 'Vence amanhã';
      if (days <= 7) return `Vence em ${days} dias · ${formatListDate(c.dueOn, today)}`;
      return `Vence em ${formatListDate(c.dueOn, today)}`;
    }
  }
}

/**
 * Onde a conta em aberto entra, no detalhe: em "Ainda a pagar" do mês do vencimento ou, com vencimento de mês anterior ao corrente, no
 * do mês corrente. "Como vencida" só quando ela venceu de verdade (D-061); ainda no prazo do próximo dia útil, "com vencimento em outubro".
 */
export function openAffectedText(c: Pick<Commitment, 'dueOn' | 'invoice' | 'series'>, currentMonth: IsoMonth, today: IsoDate): string {
  const due = monthOf(c.dueOn);
  if (due >= currentMonth) return `Ainda a pagar de ${formatMonthBR(due).toLowerCase()}`;
  const base = `Ainda a pagar de ${formatMonthBR(currentMonth).toLowerCase()}`;
  return isCommitmentOverdue(c, today) ? `${base}, como vencida` : `${base}, com vencimento em ${monthLabelFor(due, today)}`;
}

/**
 * Contas de série criadas pela sincronização do dia que já venceram, para a faixa de Contas a pagar. O banco conta pela data anotada
 * (`sync_series_occurrences`, e a memória igual); a faixa mostra pela regra de "vencida" (D-061): tira da contagem as contas de série
 * que passaram da data anotada e ainda estão no prazo do próximo dia útil, e nunca passa das vencidas de série de agora, para as
 * vencidas antigas não aumentarem o número.
 */
export function createdOverdueShown(createdByDate: number, s: Pick<ToPaySummary, 'overdue' | 'upcomingInMonth'>, today: IsoDate): number {
  const inGrace = s.upcomingInMonth.filter((c) => c.series && c.dueOn < today).length;
  const overdue = s.overdue.filter((c) => c.series).length;
  return Math.min(Math.max(createdByDate - inGrace, 0), overdue);
}

/** Preenchimento de "Adicionar a conta do próximo mês": mesma conta, vencimento um mês depois (dia limitado ao fim do mês). */
export function nextMonthPrefill(c: Commitment): CommitmentInput {
  return { description: c.description, amountCents: c.amountCents, dueOn: addMonthsToDate(c.dueOn, 1), category: c.category };
}

/**
 * Conta do mês seguinte já anotada, em aberto ou paga: mesmo vencimento do preenchimento e mesma descrição
 * (sem caixa nem espaços nas pontas). A lista vem do repositório, que não devolve excluídas; para achar
 * também a paga, o app consulta o mês de nextMonthPrefill(c).dueOn.
 */
export function findNextMonthCommitment(list: readonly Commitment[], c: Commitment): Commitment | null {
  const { dueOn } = nextMonthPrefill(c);
  const same = (text: string) => text.trim().toLocaleLowerCase('pt-BR');
  return (
    list.find((x) => x.id !== c.id && x.contextId === c.contextId && x.dueOn === dueOn && same(x.description) === same(c.description)) ?? null
  );
}

const contas = (n: number) => (n === 1 ? '1 conta' : `${n} contas`);
const vencidas = (n: number) => `${contas(n)} ${n === 1 ? 'vencida' : 'vencidas'}`;

/**
 * Vencimento curto do card: "hoje", "amanhã" ou "15/10". Com vencimento em dia que não é útil (D-061), o próximo dia útil:
 * "terça, 13/10 (próximo dia útil)" ou "hoje (próximo dia útil)".
 */
function shortDue(c: Pick<Commitment, 'dueOn' | 'invoice' | 'series'>, today: IsoDate): string {
  const grace = nextBusinessDayWhen(c.dueOn, dueKindOf(c), today);
  if (grace) return grace.when;
  if (c.dueOn === today) return 'hoje';
  if (c.dueOn === addDays(today, 1)) return 'amanhã';
  return formatListDate(c.dueOn, today);
}

/** Com um único item: "vence em 15/10", "vence hoje", "vence amanhã", "vence terça, 13/10 (próximo dia útil)" ou "venceu em 05/10". */
function singleDue(c: Pick<Commitment, 'dueOn' | 'invoice' | 'series'>, today: IsoDate): string {
  if (isCommitmentOverdue(c, today)) return `venceu em ${formatListDate(c.dueOn, today)}`;
  const when = shortDue(c, today);
  return when === 'hoje' || when === 'amanhã' || nextBusinessDayWhen(c.dueOn, dueKindOf(c), today) ? `vence ${when}` : `vence em ${when}`;
}

/**
 * "vencidas" ou "com vencimento": as contas em aberto de antes do mês continuam num total à parte pela data cadastrada (o banco
 * calcula o mesmo número), mas só se chamam "vencidas" quando todas já venceram de verdade (D-061). Nos primeiros dias do mês, uma
 * conta de dia que não é útil no fim do mês anterior ainda está no próximo dia útil: o texto diz "com vencimento antes de".
 */
function overdueBeforeWord(s: Pick<ToPaySummary, 'items' | 'month'>, today: IsoDate): 'vencidas' | 'com vencimento' {
  const { start } = monthRange(s.month);
  return s.items.filter((c) => c.dueOn < start).every((c) => isCommitmentOverdue(c, today)) ? 'vencidas' : 'com vencimento';
}

/**
 * Card "Ainda a pagar" do Resumo com o total em R$ 0,00: a frase que diz por que é zero. Total zero é um total conhecido, e são três
 * fatos diferentes: não há conta nenhuma; havia conta do mês (ou de antes) e todas foram pagas; ou nenhuma conta vence no mês.
 * "Tudo pago por aqui" (25/12/2026, `docs/57_JEITO_DE_FALAR.md`; antes, "Todas as contas a pagar deste mês foram pagas.") só no
 * segundo: "por aqui" fala das contas anotadas no Clarevo. Uma conta de mês futuro paga adiantada aparece nas pagas do mês, mas não
 * era deste mês: não conta para "tudo pago".
 */
export const TO_PAY_ZERO_TEXT = {
  none: 'Nenhuma conta a pagar em aberto.',
  allPaidCurrent: 'Tudo pago por aqui neste mês.',
  /** "Tudo pago por aqui em setembro de 2026." */
  allPaid: (month: IsoMonth) => `Tudo pago por aqui em ${formatMonthBR(month).toLowerCase()}.`,
  noneDueCurrent: 'Nenhuma conta a pagar vence neste mês.',
  /** "Nenhuma conta a pagar em aberto com vencimento em setembro de 2026." */
  noneDue: (month: IsoMonth) => `Nenhuma conta a pagar em aberto com vencimento em ${formatMonthBR(month).toLowerCase()}.`,
} as const;

export function toPayZeroText(s: Pick<ToPaySummary, 'hasAny' | 'paidInMonth'>, month: IsoMonth, currentMonth: IsoMonth): string {
  if (!s.hasAny) return TO_PAY_ZERO_TEXT.none;
  const isCurrent = month === currentMonth;
  if (s.paidInMonth.some((c) => monthOf(c.dueOn) <= month)) return isCurrent ? TO_PAY_ZERO_TEXT.allPaidCurrent : TO_PAY_ZERO_TEXT.allPaid(month);
  return isCurrent ? TO_PAY_ZERO_TEXT.noneDueCurrent : TO_PAY_ZERO_TEXT.noneDue(month);
}

/** Textos do card "Ainda a pagar" no Resumo. */
export function toPayCaption(
  s: ToPaySummary,
  today: IsoDate,
): { main: string | null; overdue: string | null; includes: string | null; estimated: string | null } {
  const n = s.items.length;
  const first = s.items[0];
  let main: string | null;
  if (!first) main = null;
  else if (!s.isCurrentMonth) main = `${contas(n)} em aberto`;
  else if (n === 1) main = `${first.description} · ${singleDue(first, today)}`;
  else if (s.nextDue) main = `${contas(n)} · próxima: ${s.nextDue.description}, ${shortDue(s.nextDue, today)}`;
  else main = vencidas(n);
  return {
    main,
    overdue: s.isCurrentMonth && s.overdueCount > 0 && s.overdueCount < n ? vencidas(s.overdueCount) : null,
    includes: s.overdueBeforeCents > 0 ? `Inclui ${formatBRL(s.overdueBeforeCents)} de contas ${overdueBeforeWord(s, today)} antes de ${formatMonthName(s.month)}.` : null,
    estimated: s.estimatedCents > 0 ? `Inclui ${formatBRL(s.estimatedCents)} em valores estimados.` : null,
  };
}

/**
 * "Já paguei" na lista de Contas a pagar (spec4 §1.2): pagamento hoje, com o valor previsto, de uma conta em aberto
 * que vence hoje ou depois e tem valor fixo. Estimada, paga ou vencida: null (estimada usa "Informar valor e pagar";
 * vencidas seguem pela revisão de vencidas). A gravação continua sendo pay_commitment.
 */
export function quickPayDraft(
  c: Commitment,
  today: IsoDate,
): { amountCents: number; paidOn: IsoDate; category: string | null } | null {
  // Fatura de cartão: paga pela fatura (pay_invoice), nunca por "Já paguei" (pay_commitment recusa com conta_de_fatura).
  if (c.invoice || c.status !== 'aberto' || c.amountIsEstimate || isCommitmentOverdue(c, today)) return null;
  return { amountCents: c.amountCents, paidOn: today, category: c.category };
}

/**
 * Botão da linha: 'pagar' ("Já paguei", diálogo de confirmação), 'informar' ("Informar valor e pagar", abre o
 * formulário de pagamento) ou null (paga ou vencida).
 */
export function quickPayAction(c: Commitment, today: IsoDate): 'pagar' | 'informar' | null {
  if (c.invoice || c.status !== 'aberto' || isCommitmentOverdue(c, today)) return null;
  return c.amountIsEstimate ? 'informar' : 'pagar';
}

/** Vencimento curto do nome acessível: "vence hoje" ou "vence 12/10". */
const dueShort = (dueOn: IsoDate, today: IsoDate) => (dueOn === today ? 'vence hoje' : `vence ${formatListDate(dueOn, today)}`);

/** Avisos depois de salvar, pagar, desfazer ou excluir uma conta a pagar (terminam em ponto, como os do núcleo). */
export const COMMITMENT_NOTICE_TEXT = {
  saved: 'Conta a pagar salva.',
  updated: 'Alterações salvas.',
  valueInformed: 'Valor da conta informado.',
  deleted: 'Conta a pagar excluída.',
  paid: 'Pagamento registrado.',
  undone: 'Pagamento desfeito.',
} as const;

/**
 * Motivo curto de uma falha de "Já paguei" (lista de Contas a pagar e Contas vencidas), depois do nome da conta:
 * "Luz: a conta mudou em outro aparelho. Confira e tente de novo." `code` é o código da recusa; nulo, "rede" ou "desconhecido" é
 * resultado incerto (a conexão caiu depois de enviar), com a mesma frase de UNCERTAIN_TEXT.
 */
export function payFailureReason(code: string | null | undefined): string {
  switch (code) {
    case 'versao_desatualizada':
      return 'a conta mudou em outro aparelho. Confira e tente de novo.';
    case 'compromisso_quitado':
      return 'a conta já foi marcada como paga em outro aparelho.';
    case 'nao_encontrado':
      return 'a conta não está mais disponível.';
    case 'sem_permissao':
      return 'com o papel "Só vê" na Família, você não marca contas como pagas.';
    case null:
    case undefined:
    case 'rede':
    case 'desconhecido':
      return 'não foi possível confirmar se salvou. Confira em Movimentos antes de tentar de novo.';
    default:
      return 'não foi possível registrar o pagamento. Tente de novo.';
  }
}

/** Textos de "Já paguei" na lista (diálogo e nomes acessíveis). `name` é o nome mostrado na linha. */
export const QUICK_PAY_TEXT = {
  button: 'Já paguei',
  estimateButton: 'Informar valor e pagar',
  /** "Marcar Luz como paga hoje?" */
  title: (name: string) => `Marcar ${name} como paga hoje?`,
  /** "R$ 180,00 em 08/10/2026" */
  line: (amountCents: number, paidOn: IsoDate) => `${formatBRL(amountCents)} em ${formatDateBR(paidOn)}`,
  confirm: 'Confirmar pagamento',
  change: 'Mudar valor ou data',
  cancel: 'Cancelar',
  /** "Já paguei Luz, vence 12/10" */
  a11y: (name: string, dueOn: IsoDate, today: IsoDate) => `Já paguei ${name}, ${dueShort(dueOn, today)}`,
  /** "Informar valor e pagar Luz, vence 12/10" */
  estimateA11y: (name: string, dueOn: IsoDate, today: IsoDate) => `Informar valor e pagar ${name}, ${dueShort(dueOn, today)}`,
  /** Faixa depois da confirmação do servidor. */
  done: (name: string) => `${name} marcada como paga.`,
} as const;

// ---------------------------------------------------------------------------
// "Próximos meses" em Contas a pagar, por mês (revisão das telas, 16/11/2026)
// ---------------------------------------------------------------------------

/** Um mês de "Próximos meses": o título ("Novembro de 2026 · 5 contas") e as linhas do mês, na ordem de vencimento. */
export interface LaterMonthGroup<T> {
  month: IsoMonth;
  title: string;
  items: T[];
}

/** Textos de "Próximos meses" agrupados por mês. */
export const PAYABLES_LATER_TEXT = {
  /** "Novembro de 2026 · 5 contas" (conta as linhas do mês: um grupo de parcelas de uma conta do ano é uma linha). */
  monthTitle: (month: IsoMonth, count: number) => `${formatMonthBR(month)} · ${count === 1 ? '1 conta' : `${count} contas`}`,
  showMore: 'Ver os próximos meses',
  /** "Mais 9 contas, até agosto de 2027" */
  showMoreCaption: (count: number, lastMonth: IsoMonth) =>
    `Mais ${count === 1 ? '1 conta' : `${count} contas`}, até ${formatMonthName(lastMonth)} de ${lastMonth.slice(0, 4)}`,
} as const;

/** D-140: quantos dias depois de hoje contam como "Nos próximos 7 dias" em A pagar. */
export const PAYABLES_SOON_DAYS = 7;

/** Textos das seções de A pagar que a D-140 acrescentou (os próximos 7 dias e "Pagas" recolhida). */
export const PAYABLES_SECTIONS_TEXT = {
  soon: 'Nos próximos 7 dias',
  /** "Até o fim de dezembro" */
  rest: (month: IsoMonth) => `Até o fim de ${formatMonthName(month)}`,
  paid: 'Pagas',
  /** "3 contas · R$ 1.230,00" */
  paidCaption: (count: number, cents: number) => `${contas(count)} · ${formatBRL(cents)}`,
} as const;

/**
 * D-140 (estudo `docs/54`, princípio 9): a seção "A vencer" do mês atual em dois degraus, as contas que vencem até 7 dias depois de hoje e
 * o resto do mês. Só divide quando os dois lados têm conta; perto do fim do mês, tudo cabe nos 7 dias e a seção fica inteira. A data é a
 * cadastrada (conta em dia que não é útil e ainda dentro do prazo, D-061, entra nos 7 dias).
 */
export function splitUpcomingSoon<T extends Pick<Commitment, 'dueOn'>>(list: readonly T[], today: IsoDate): { soon: T[]; rest: T[] } | null {
  const limit = addDays(today, PAYABLES_SOON_DAYS);
  const soon = list.filter((c) => c.dueOn <= limit);
  const rest = list.filter((c) => c.dueOn > limit);
  return soon.length > 0 && rest.length > 0 ? { soon, rest } : null;
}

/** Total pago das contas de "Pagas": o valor de cada pagamento (pode ser diferente do previsto). */
export function paidTotalCents(list: readonly Pick<Commitment, 'payment'>[]): number {
  return list.reduce((n, c) => n + (c.payment?.amountCents ?? 0), 0);
}

/**
 * D-140 (princípio 2 do estudo `docs/54`): "Pagas" começa recolhida numa linha (quantidade e total) enquanto o mês ainda tem conta em
 * aberto; sem nada em aberto, as pagas são o conteúdo da tela e ficam à vista.
 */
export function paidStartsCollapsed(s: Pick<ToPaySummary, 'items' | 'paidInMonth'>): boolean {
  return s.paidInMonth.length > 0 && s.items.length > 0;
}

/**
 * Agrupa as linhas de "Próximos meses" (já em ordem de vencimento) pelo mês do vencimento de cada uma. `monthOfItem` diz o mês da linha
 * (o de um grupo de parcelas é o da primeira parcela, onde o grupo fica).
 */
export function groupLaterByMonth<T>(items: readonly T[], monthOfItem: (item: T) => IsoMonth): LaterMonthGroup<T>[] {
  const out: LaterMonthGroup<T>[] = [];
  for (const item of items) {
    const month = monthOfItem(item);
    const last = out[out.length - 1];
    if (last && last.month === month) last.items.push(item);
    else out.push({ month, title: '', items: [item] });
  }
  return out.map((g) => ({ ...g, title: PAYABLES_LATER_TEXT.monthTitle(g.month, g.items.length) }));
}

/**
 * Quantos meses de "Próximos meses" ficam à vista de início: os que vão até o mês seguinte ao da tela (o mês atual já está em "A vencer");
 * sem nenhum, o primeiro mês com conta. O resto fica atrás de "Ver os próximos meses".
 */
export function laterMonthsShown(groups: readonly { month: IsoMonth }[], month: IsoMonth): number {
  const next = addMonths(month, 1);
  const upToNext = groups.filter((g) => g.month <= next).length;
  return upToNext > 0 ? upToNext : Math.min(1, groups.length);
}

/** "Repetir esta conta" no detalhe de uma conta avulsa paga: uma escolha só, no lugar de três botões. */
export const REPEAT_COMMITMENT_TEXT = {
  button: 'Repetir esta conta',
  title: 'Repetir esta conta',
  nextMonth: 'Só no próximo mês',
  monthly: 'Todo mês',
  yearly: 'Todo ano',
} as const;
