import { addDays, addMonths, formatDateBR, formatMonthName, isValidIsoDate, monthOf, type IsoDate, type IsoMonth } from './dates';
import type { ContextActivity, FinancialRecord } from './records';
import { recordMonth } from './records';
import { REMINDER_ID_PREFIX } from './reminders';

/**
 * Lembretes do dia a dia (D-087): notificações locais no aparelho, opcionais uma a uma, para manter o hábito de anotar.
 * Mesma base dos lembretes de vencimento (D-025): sem banco, o plano sai do que o app já lê (os registros do mês do
 * Pessoal e o dia da última anotação), e o app cancela e agenda os avisos a cada abertura, volta ao app e escrita.
 *
 * Quatro avisos, cada um com o seu interruptor em Conta:
 * - "gastos": todo dia, no horário escolhido, "Não se esqueça de anotar os gastos de hoje."; não entra no dia que já tem
 *   gasto ou compra no cartão anotados (pelo que o app sabe na hora de agendar: anotações pelo WhatsApp ou Telegram só
 *   contam na próxima abertura do app, e os avisos ficam agendados para as próximas duas semanas);
 * - "recebimentos": no dia 10 de cada mês, se o mês ainda não tem recebimento anotado;
 * - "mapa": no dia 15 de cada mês, para olhar o mapa de gastos do mês até agora;
 * - "ausencia": um aviso quando a última anotação completa 7 dias;
 * - "aporte" (D-093): no dia escolhido de cada mês, para guardar para as metas, quando há meta ativa com plano por mês e o mês
 *   ainda não tem aporte registrado; desde a D-135 (item 5), o toque abre a tela do lembrete, com adiar e pausar (goal-reminders.ts).
 * - "aporte_investimentos" (D-099, item 12): no mesmo dia escolhido, quando há plano de aportes nos investimentos e o mês ainda não
 *   tem aporte registrado em nenhum investimento.
 *
 * Privacidade (tela bloqueada): nenhuma saída deste módulo leva valor, descrição, categoria ou identificador de registro.
 */

export type RoutineReminderKind = 'gastos' | 'recebimentos' | 'mapa' | 'ausencia' | 'aporte' | 'vencimentos' | 'atualizar' | 'aporte_investimentos';
export const ROUTINE_REMINDER_KINDS: readonly RoutineReminderKind[] = ['gastos', 'recebimentos', 'mapa', 'ausencia', 'aporte', 'vencimentos', 'atualizar', 'aporte_investimentos'];
/** Investimentos (D-099): o aviso de vencimento sai 7 dias antes e no dia; o de atualizar os valores, no dia 1. */
export const INVESTMENT_REMINDER_DAYS_BEFORE = 7;
export const INVESTMENT_UPDATE_DAY = 1;

/** Horários oferecidos em Conta ("Horário dos lembretes do dia a dia"), separados do horário dos lembretes de vencimento. */
export const ROUTINE_REMINDER_HOURS = [12, 18, 20, 21] as const;
export type RoutineReminderHour = (typeof ROUTINE_REMINDER_HOURS)[number];
export const DEFAULT_ROUTINE_REMINDER_HOUR: RoutineReminderHour = 20;

/** Dias à frente do aviso diário: o app reagenda a cada abertura, e o iOS guarda só as 64 notificações mais próximas. */
export const ROUTINE_DAILY_DAYS = 14;
/** Meses à frente dos avisos mensais (o mês atual, se o dia ainda não passou, e o seguinte). */
export const ROUTINE_MONTHLY_MONTHS = 2;
export const ROUTINE_INCOME_DAY = 10;
export const ROUTINE_MAP_DAY = 15;
export const ROUTINE_ABSENCE_DAYS = 7;
/** Dias oferecidos para o lembrete do aporte (D-093), até o dia 25 para valer em todos os meses. */
export const DEPOSIT_REMINDER_DAYS = [1, 5, 10, 15, 20, 25] as const;
export type DepositReminderDay = (typeof DEPOSIT_REMINDER_DAYS)[number];
export const DEFAULT_DEPOSIT_REMINDER_DAY: DepositReminderDay = 5;
/** No máximo 21 avisos do dia a dia (14 + 2 + 2 + 1 + 2 = 21), somados aos 30 de vencimento: abaixo das 64 do iOS. */
export const ROUTINE_REMINDER_LIMIT = 21;

/** Identificadores "clarevo-lembrete-rotina-<tipo>-<dia ou mês>": o app cancela só os seus avisos (isReminderId). */
export const ROUTINE_REMINDER_ID_PREFIX = `${REMINDER_ID_PREFIX}rotina-`;

/** Tela aberta pelo toque em cada aviso (endereço do app, sem dado da pessoa). */
export const ROUTINE_REMINDER_ROUTE: Readonly<Record<RoutineReminderKind, string>> = {
  gastos: '/registro/novo',
  recebimentos: '/registro/novo?tipo=receita',
  mapa: '/analises',
  ausencia: '/',
  // Adiar e pausar também no lembrete das metas (D-135, item 5): o toque abre a tela do lembrete, como nos investimentos.
  aporte: '/meta/lembrete',
  // Os três dos investimentos abrem o lembrete com o fato, os atalhos, adiar e pausar (D-104, item 6).
  vencimentos: '/investimento/lembrete?tipo=vencimentos',
  atualizar: '/investimento/lembrete?tipo=atualizar',
  aporte_investimentos: '/investimento/lembrete?tipo=aporte_investimentos',
};

export const ROUTINE_REMINDER_TEXT = {
  section: 'Lembretes do dia a dia',
  intro: 'Avisos para manter o hábito de anotar. Cada um é opcional, sem valores nem descrições na tela bloqueada, e fica neste aparelho.',
  hourLabel: 'Horário dos lembretes do dia a dia',
  depositDayLabel: 'Dia do lembrete para guardar',
  /** "Dia 5" */
  depositDay: (day: number) => `Dia ${day}`,
  channelName: 'Lembretes do dia a dia',
  kinds: {
    gastos: {
      toggle: 'Anotar os gastos do dia',
      caption: 'Todo dia, no horário escolhido. Não avisa no dia em que você já anotou um gasto ou uma compra no cartão.',
      title: 'Anotar gasto',
      body: 'Não se esqueça de anotar os gastos de hoje.',
    },
    recebimentos: {
      toggle: 'Recebimentos do mês',
      caption: 'No dia 10, se o mês ainda não tem recebimento anotado.',
      title: 'Registrar recebimento',
      body: 'Não se esqueça de anotar o que você recebeu este mês.',
    },
    mapa: {
      toggle: 'Mapa de gastos do mês',
      caption: 'No dia 15, para ver como está o mês até agora.',
      title: 'Análises',
      body: 'Acompanhe o mapa de gastos do seu mês até agora.',
    },
    ausencia: {
      toggle: 'Uma semana sem anotar',
      caption: 'Um aviso quando a última anotação completa 7 dias.',
      title: 'Resumo',
      body: 'Faz uma semana sem anotações. Quando quiser, é só retomar.',
    },
    aporte: {
      toggle: 'Guardar para as metas',
      caption: 'No dia escolhido de cada mês, se você tem meta com plano por mês e o mês ainda não tem aporte registrado. Ao abrir, dá para adiar ou pausar.',
      title: 'Metas',
      body: 'Dia de guardar para as suas metas. Quando guardar, registre o aporte.',
    },
    // Investimentos (D-104, item 6): em tom de fato, com uma pergunta; ao abrir, dá para adiar ou pausar.
    vencimentos: {
      toggle: 'Vencimentos dos investimentos',
      caption: '7 dias antes e no dia em que um investimento vence ou pode ser resgatado, pela data da ficha. Ao abrir, dá para adiar ou pausar.',
      title: 'Investimentos',
      body: 'Um investimento vence em 7 dias. Quer conferir?',
    },
    atualizar: {
      toggle: 'Atualizar os investimentos',
      caption: 'No dia 1 de cada mês, se algum investimento ainda não tem o valor do extrato do mês passado. Ao abrir, dá para adiar ou pausar.',
      title: 'Investimentos',
      body: 'Hoje é dia 1. Quer atualizar o valor dos investimentos com o extrato?',
    },
    aporte_investimentos: {
      toggle: 'Aportar nos investimentos',
      caption: 'No dia escolhido para guardar, se você definiu um plano de aportes e o mês ainda não tem aporte registrado nos investimentos. Ao abrir, dá para adiar ou pausar.',
      title: 'Investimentos',
      body: 'Hoje é o dia do aporte do seu plano de investimentos. Quer registrar?',
    },
  } as Readonly<Record<RoutineReminderKind, { toggle: string; caption: string; title: string; body: string }>>,
} as const;

/** As escolhas da pessoa, uma por aviso (ficam só no aparelho). */
export type RoutineReminderChoices = Readonly<Record<RoutineReminderKind, boolean>>;
export const NO_ROUTINE_REMINDERS: RoutineReminderChoices = {
  gastos: false,
  recebimentos: false,
  mapa: false,
  ausencia: false,
  aporte: false,
  vencimentos: false,
  atualizar: false,
  aporte_investimentos: false,
};
/**
 * Textos dos avisos dos investimentos com a data (D-104, item 6): 7 dias antes e no dia do vencimento e do fim da carência, e o do dia 1 com
 * o mês do extrato. Sem nome, sem valor: a tela bloqueada só mostra o fato e a data.
 */
export const INVESTMENT_DUE_SOON_BODY = (due: IsoDate) => `Um investimento vence em 7 dias, em ${formatDateBR(due)}. Quer conferir?`;
export const INVESTMENT_DUE_TODAY_BODY = 'Um investimento vence hoje. Quer conferir?';
export const INVESTMENT_RELEASE_SOON_BODY = (due: IsoDate) => `A carência de um investimento termina em 7 dias, em ${formatDateBR(due)}. Quer conferir?`;
export const INVESTMENT_RELEASE_TODAY_BODY = 'A carência de um investimento termina hoje. Quer conferir?';
export const INVESTMENT_UPDATE_BODY = (month: IsoMonth) => `Hoje é dia 1. Quer atualizar o valor dos investimentos com o extrato de ${formatMonthName(addMonths(month, -1))}?`;

export function isRoutineReminderKind(value: unknown): value is RoutineReminderKind {
  return typeof value === 'string' && (ROUTINE_REMINDER_KINDS as readonly string[]).includes(value);
}

export function isRoutineReminderHour(value: unknown): value is RoutineReminderHour {
  return typeof value === 'number' && (ROUTINE_REMINDER_HOURS as readonly number[]).includes(value);
}

export function isDepositReminderDay(value: unknown): value is DepositReminderDay {
  return typeof value === 'number' && (DEPOSIT_REMINDER_DAYS as readonly number[]).includes(value);
}

/** O que foi guardado no aparelho vira escolhas válidas: só `true` liga; o resto (faltando, inválido) fica desligado. */
export function parseRoutineReminderChoices(value: unknown): RoutineReminderChoices {
  const v = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return {
    gastos: v.gastos === true,
    recebimentos: v.recebimentos === true,
    mapa: v.mapa === true,
    ausencia: v.ausencia === true,
    aporte: v.aporte === true,
    vencimentos: v.vencimentos === true,
    atualizar: v.atualizar === true,
    aporte_investimentos: v.aporte_investimentos === true,
  };
}

/** Algum lembrete do dia a dia ligado? (Preferências ainda sem o campo, de uma versão anterior do app, contam como nenhum.) */
export function anyRoutineReminder(choices: RoutineReminderChoices | undefined): boolean {
  return choices !== undefined && ROUTINE_REMINDER_KINDS.some((k) => choices[k] === true);
}

export interface RoutineReminderItem {
  kind: RoutineReminderKind;
  /** "clarevo-lembrete-rotina-gastos-AAAA-MM-DD", "clarevo-lembrete-rotina-recebimentos-AAAA-MM", ... */
  id: string;
  /** Dia do aviso. */
  date: IsoDate;
  /** Hora local do aparelho: "AAAA-MM-DDTHH:00". */
  fireAt: string;
  hour: RoutineReminderHour;
  title: string;
  body: string;
  /** Endereço aberto pelo toque. */
  route: string;
}

export interface RoutineReminderPlanOptions {
  /** Minutos desde a meia-noite de `today` (hora local do aparelho). O aviso de hoje só entra se o horário ainda não passou. */
  nowMinutes?: number;
  /** Só os registros deste contexto (o Pessoal de quem usa o aparelho). */
  contextId?: string;
  limit?: number;
  /** Hoje já tem compra no cartão anotada (lida à parte, em card_entries): conta como gasto anotado para o aviso do dia. */
  cardPurchaseToday?: boolean;
  /**
   * Lembrete do aporte (D-093): o dia escolhido, se há meta ativa com plano por mês e se o mês de hoje já tem aporte registrado
   * (lidos à parte, nas metas do Pessoal). Sem isso, o aviso "aporte" não entra.
   */
  deposit?: { day: DepositReminderDay; hasPlannedGoal: boolean; depositThisMonth: boolean };
  /**
   * Investimentos (D-099), lidos à parte no Pessoal: as datas de vencimento (`maturities`) e de fim da carência (`releases`) dos ativos, se
   * há algum ativo (`hasActive`) e se algum ainda não tem valor atualizado no mês (`missingThisMonth`). Sem isso, os dois avisos não entram.
   */
  investments?: { maturities: readonly IsoDate[]; releases: readonly IsoDate[]; hasActive: boolean; missingThisMonth: boolean };
  /**
   * Plano de aportes dos investimentos (D-099, item 12), lido à parte no Pessoal: o dia escolhido (o mesmo do lembrete das metas), se há
   * plano e se o mês de hoje já tem aporte em algum investimento. Sem isso, o aviso "aporte_investimentos" não entra.
   */
  investmentDeposit?: { day: DepositReminderDay; hasPlan: boolean; depositThisMonth: boolean };
}

function hh(hour: number): string {
  return String(hour).padStart(2, '0');
}

/**
 * Plano dos avisos do dia a dia a partir dos registros do mês de hoje (`records`, os que o app já lê) e do dia da última
 * anotação (`activity`, de `getReturnReviewState`; nulo quando "Uma semana sem anotar" está desligado ou nunca houve anotação):
 * - "gastos": um por dia, de hoje a hoje + 13; o de hoje fica fora se o horário já passou ou se hoje já tem gasto anotado
 *   (registro de despesa ou, por `options.cardPurchaseToday`, compra no cartão);
 * - "recebimentos": dia 10 do mês atual (se ainda não passou e o mês não tem recebimento) e do mês seguinte;
 * - "mapa": dia 15 do mês atual (se ainda não passou) e do mês seguinte;
 * - "ausencia": última anotação + 7 dias, se ainda não passou;
 * - "aporte": o dia escolhido do mês atual (se ainda não passou e o mês não tem aporte) e do mês seguinte, só com meta ativa com plano;
 * - "vencimentos": 7 dias antes e no dia de cada vencimento e de cada fim de carência de investimento ativo (D-099), com textos próprios e
 *   sem o nome na tela bloqueada;
 * - "atualizar": dia 1 do mês atual (se ainda não passou e algum investimento está sem o valor do mês) e do mês seguinte, com algum ativo.
 * - "aporte_investimentos": o dia escolhido do mês atual (se ainda não passou e o mês não tem aporte nos investimentos) e do mês seguinte,
 *   só com plano de aportes;
 * Em ordem de data e hora, cortado em `limit`. Escolhas todas desligadas, hoje inválido ou hora fora da lista: nenhum aviso.
 */
export function routineReminderPlan(
  choices: RoutineReminderChoices,
  records: readonly FinancialRecord[],
  activity: Pick<ContextActivity, 'lastWriteOn'> | null,
  today: IsoDate,
  hour: RoutineReminderHour,
  options: RoutineReminderPlanOptions = {},
): RoutineReminderItem[] {
  if (!isValidIsoDate(today) || !isRoutineReminderHour(hour) || !anyRoutineReminder(choices)) return [];
  const limit = options.limit ?? ROUTINE_REMINDER_LIMIT;
  if (!(limit > 0)) return [];
  const todayPassed = options.nowMinutes !== undefined && options.nowMinutes >= hour * 60;
  const mine = (r: FinancialRecord) => options.contextId === undefined || r.contextId === options.contextId;
  const thisMonth = monthOf(today);
  const expenseToday = options.cardPurchaseToday === true || records.some((r) => mine(r) && r.kind === 'despesa' && r.occurredOn === today);
  const incomeThisMonth = records.some((r) => mine(r) && r.kind === 'receita' && isValidIsoDate(r.occurredOn) && recordMonth(r) === thisMonth);
  /** O aviso em `date` ainda cabe: hoje só se o horário não passou; nunca no passado. */
  const fits = (date: IsoDate) => date > today || (date === today && !todayPassed);

  const items: RoutineReminderItem[] = [];
  const push = (kind: RoutineReminderKind, date: IsoDate, suffix: string, body?: string) => {
    const t = ROUTINE_REMINDER_TEXT.kinds[kind];
    items.push({
      kind,
      id: `${ROUTINE_REMINDER_ID_PREFIX}${kind}-${suffix}`,
      date,
      fireAt: `${date}T${hh(hour)}:00`,
      hour,
      title: t.title,
      body: body ?? t.body,
      route: ROUTINE_REMINDER_ROUTE[kind],
    });
  };

  if (choices.gastos) {
    for (let d = 0; d < ROUTINE_DAILY_DAYS; d += 1) {
      const date = addDays(today, d);
      if (d === 0 && expenseToday) continue;
      if (fits(date)) push('gastos', date, date);
    }
  }
  const monthly = (kind: RoutineReminderKind, day: number, skipThisMonth: boolean, body?: (month: IsoMonth) => string) => {
    for (let m = 0; m < ROUTINE_MONTHLY_MONTHS; m += 1) {
      const month: IsoMonth = addMonths(thisMonth, m);
      if (m === 0 && skipThisMonth) continue;
      const date: IsoDate = `${month}-${hh(day)}`;
      if (fits(date)) push(kind, date, month, body?.(month));
    }
  };
  if (choices.recebimentos) monthly('recebimentos', ROUTINE_INCOME_DAY, incomeThisMonth);
  if (choices.mapa) monthly('mapa', ROUTINE_MAP_DAY, false);
  const deposit = options.deposit;
  if (choices.aporte && deposit && deposit.hasPlannedGoal && isDepositReminderDay(deposit.day)) monthly('aporte', deposit.day, deposit.depositThisMonth);
  const inv = options.investments;
  if (choices.vencimentos && inv) {
    const both = (dates: readonly IsoDate[], tag: string, soon: (due: IsoDate) => string, today_: string) => {
      for (const due of [...new Set(dates)].filter(isValidIsoDate).sort()) {
        const before = addDays(due, -INVESTMENT_REMINDER_DAYS_BEFORE);
        if (fits(before)) push('vencimentos', before, `${due}-${tag}antes`, soon(due));
        if (fits(due)) push('vencimentos', due, `${due}-${tag}dia`, today_);
      }
    };
    both(inv.maturities, '', INVESTMENT_DUE_SOON_BODY, INVESTMENT_DUE_TODAY_BODY);
    // A carência que termina no mesmo dia do vencimento já tem o aviso do vencimento.
    both(inv.releases.filter((d) => !inv.maturities.includes(d)), 'carencia-', INVESTMENT_RELEASE_SOON_BODY, INVESTMENT_RELEASE_TODAY_BODY);
  }
  if (choices.atualizar && inv && inv.hasActive) monthly('atualizar', INVESTMENT_UPDATE_DAY, !inv.missingThisMonth, INVESTMENT_UPDATE_BODY);
  const plan = options.investmentDeposit;
  if (choices.aporte_investimentos && plan && plan.hasPlan && isDepositReminderDay(plan.day)) monthly('aporte_investimentos', plan.day, plan.depositThisMonth);
  if (choices.ausencia && activity && isValidIsoDate(activity.lastWriteOn)) {
    const date = addDays(activity.lastWriteOn, ROUTINE_ABSENCE_DAYS);
    if (fits(date)) push('ausencia', date, date);
  }

  return items.sort((a, b) => (a.fireAt < b.fireAt ? -1 : a.fireAt > b.fireAt ? 1 : 0)).slice(0, Math.floor(limit));
}

/**
 * Assinatura de um aviso agendado: muda quando o dia, a hora, o texto ou a tela do toque muda, e só então o aparelho cancela e
 * agenda de novo (um aviso já agendado por uma versão anterior do app, com outro texto ou outra tela, é trocado).
 */
export function routineReminderSignature(item: Pick<RoutineReminderItem, 'fireAt' | 'title' | 'body' | 'route'>): string {
  return `${item.fireAt}|${item.title}|${item.body}|${item.route}`;
}

/** O identificador é de um aviso do dia a dia? (Os de vencimento são "clarevo-lembrete-AAAA-MM-DD".) */
export function isRoutineReminderId(id: string): boolean {
  return id.startsWith(ROUTINE_REMINDER_ID_PREFIX);
}
