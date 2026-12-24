/**
 * O aviso do início da cobrança no Resumo (A11, D-138). Quando a equipe marca o dia em que o Clarevo passa a ser pago
 * (`clarevo_staff_set_billing_start`), quem já tem conta ganha TRIAL_DAYS dias grátis a contar desse dia (migração 0047). Até aqui, isso só
 * aparecia na tela Assinatura e em Conta; no Resumo, nada até os últimos dias do teste. Agora um aviso calmo, uma vez por fase:
 * antes do dia (com a data marcada) e, depois dele, durante o teste que conta a partir do dia (`billingFrom`, migração 0053). Sem prazo em
 * cor de alerta e sem pressa: a data, os dias grátis e que nada é cobrado sem a pessoa assinar. "Entendi" esconde o aviso neste aparelho
 * (`billingNoticeKey`, nas preferências do aparelho); com outro dia marcado, ele volta.
 */
import { formatDateBR, isValidIsoDate, todayIn, type IsoDate } from './dates';
import { TRIAL_DAYS, TRIAL_WARNING_DAYS, trialDaysLeft, type Access } from './plano';

/** A fase do aviso: antes do início da cobrança ou no teste que conta a partir dele. */
export type BillingNoticePhase = 'antes' | 'teste';

export interface BillingStartNotice {
  phase: BillingNoticePhase;
  text: string;
  /** A chave do aviso dispensado ("antes:2027-01-04"): a fase e o dia do início da cobrança, no fuso da pessoa. */
  key: string;
}

export const BILLING_START_TEXT = {
  before: (start: IsoDate) =>
    `A partir de ${formatDateBR(start)}, o Clarevo passa a ser pago. Como você já usa, ganha ${TRIAL_DAYS} dias grátis a contar dessa data, sem cartão. Nada é cobrado sem você assinar.`,
  trial: (start: IsoDate, end: IsoDate) =>
    `Desde ${formatDateBR(start)}, o Clarevo é pago. Como você já usava, ganhou ${TRIAL_DAYS} dias grátis a contar dessa data: o seu teste grátis termina em ${formatDateBR(end)}. Depois, sem assinatura, a conta fica só para ver e exportar, com os seus dados guardados. Nada é cobrado sem você assinar.`,
  /** O atalho para a tela Assinatura (o mesmo nome do botão que o card de Conta tinha até a D-141). */
  open: 'Ver a assinatura',
  dismiss: 'Entendi',
  dismissA11y: 'Entendi, ocultar este aviso',
} as const;

export function billingNoticeKey(phase: BillingNoticePhase, start: IsoDate): string {
  return `${phase}:${start}`;
}

/** A chave guardada no aparelho tem a forma "antes:AAAA-MM-DD" ou "teste:AAAA-MM-DD"? (o que vem do aparelho é conferido antes de valer) */
export function isBillingNoticeKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = /^(antes|teste):(\d{4}-\d{2}-\d{2})$/.exec(value);
  return m !== null && isValidIsoDate(m[2]!);
}

/**
 * O aviso do início da cobrança, ou nulo. Antes do dia: com a data marcada (`pre_lancamento` com `until`). Depois: no teste que conta a
 * partir do dia (`teste` com `billingFrom`), enquanto o aviso do fim do teste (`accessBanner`, nos últimos TRIAL_WARNING_DAYS dias) não
 * aparece, para os dois não falarem ao mesmo tempo. Nulo em qualquer outra situação: sem data marcada, cadastro depois do início (o teste
 * conta do cadastro, como o de toda conta nova), assinatura, Família, benefício, cortesia e só leitura. A demonstração não tem
 * `billingFrom`, então nunca mostra.
 */
export function billingStartNotice(access: Access, now: Date, timeZone: string): BillingStartNotice | null {
  if (access.status === 'pre_lancamento') {
    if (!access.until) return null;
    const start = todayIn(timeZone, new Date(access.until));
    return { phase: 'antes', text: BILLING_START_TEXT.before(start), key: billingNoticeKey('antes', start) };
  }
  if (access.status === 'teste' && access.billingFrom && access.until) {
    const days = trialDaysLeft(access, now, timeZone);
    if (days === null || days <= TRIAL_WARNING_DAYS) return null;
    const start = todayIn(timeZone, new Date(access.billingFrom));
    const end = todayIn(timeZone, new Date(access.until));
    return { phase: 'teste', text: BILLING_START_TEXT.trial(start, end), key: billingNoticeKey('teste', start) };
  }
  return null;
}
