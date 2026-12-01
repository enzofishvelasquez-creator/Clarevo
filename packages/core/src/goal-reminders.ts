import type { IsoDate, IsoMonth } from './dates';
import { formatMonthName } from './dates';
import { applyReminderHolds, parseReminderHolds, type ReminderHolds } from './investment-reminders';
import type { Cents } from './money';
import { formatBRL } from './money';
import type { RoutineReminderItem } from './routine-reminders';

/**
 * Adiar e pausar também no lembrete de guardar para as metas (D-135, item 5), como nos lembretes dos investimentos (D-104, item 6, L1 a L3 em
 * investment-reminders.ts): "Lembrar de novo em 3 dias" e "Pausar este lembrete por 30 dias", pela tela do lembrete (/meta/lembrete, aberta
 * pelo toque no aviso) e com "Retomar este lembrete" em Conta, Lembretes. A escolha fica só no aparelho e passa sozinha na data.
 *
 * G1. Pausado: nenhum aviso "aporte" antes da data. Adiado: nenhum até a data; na data, um aviso só, se o fato ainda vale (meta ativa com plano
 *     por mês e o mês de hoje ainda sem aporte registrado, a mesma regra do aviso do dia escolhido).
 * G2. Na tela bloqueada, como os outros lembretes do dia a dia: sem nome de meta e sem valor. Os valores aparecem só dentro do app, com
 *     "Ocultar valores" valendo.
 */

export type GoalReminderKind = 'aporte';
export const GOAL_REMINDER_KINDS: readonly GoalReminderKind[] = ['aporte'];
export type GoalReminderHolds = ReminderHolds<GoalReminderKind>;

export function isGoalReminderKind(v: unknown): v is GoalReminderKind {
  return typeof v === 'string' && (GOAL_REMINDER_KINDS as readonly string[]).includes(v);
}

/** O que foi guardado no aparelho vira escolhas válidas (datas no formato; o resto cai fora). */
export function parseGoalReminderHolds(value: unknown): GoalReminderHolds {
  return parseReminderHolds(value, GOAL_REMINDER_KINDS);
}

/** O texto do aviso adiado, sem nome e sem valor (G2). */
export const GOAL_SNOOZED_BODY = 'Como você pediu, voltou o lembrete para guardar para as suas metas. Quer registrar um aporte?';

export interface GoalReminderFacts {
  /** Há meta ativa com plano por mês e o mês de hoje ainda não tem aporte registrado. */
  depositDue: boolean;
}

/**
 * Aplica o adiar e o pausar ao plano dos avisos do dia a dia (G1). `enabled`: "Guardar para as metas" ligado em Conta (desligado, o aviso
 * adiado não entra). `nowMinutes`: o aviso adiado para hoje só entra se o horário ainda não passou.
 */
export function applyGoalReminderHolds(
  items: readonly RoutineReminderItem[],
  holds: GoalReminderHolds,
  today: IsoDate,
  facts: GoalReminderFacts,
  enabled: boolean,
  hour: number,
  nowMinutes?: number,
): RoutineReminderItem[] {
  return applyReminderHolds(items, holds, GOAL_REMINDER_KINDS, today, () => (facts.depositDue ? GOAL_SNOOZED_BODY : null), { aporte: enabled }, hour, nowMinutes);
}

/** A tela do lembrete (/meta/lembrete). Adiar, pausar e retomar usam as frases de INVESTMENT_REMINDER_TEXT, iguais nos dois lembretes. */
export const GOAL_REMINDER_TEXT = {
  screenTitle: 'Lembrete das metas',
  kindTitle: 'Guardar para as metas',
  /** "Hoje é o dia de guardar para as suas metas. Os planos por mês somam R$ 980,00. Quer registrar um aporte?" */
  today: (cents: Cents) => `Hoje é o dia de guardar para as suas metas. Os planos por mês somam ${formatBRL(cents)}. Quer registrar um aporte?`,
  otherDay: (cents: Cents, day: number) => `Os planos por mês das suas metas somam ${formatBRL(cents)}, com o lembrete no dia ${day}. Quer registrar um aporte?`,
  /** "Em outubro, os aportes registrados nas metas somam R$ 500,00." */
  monthSoFar: (month: IsoMonth, cents: Cents) =>
    cents > 0 ? `Em ${formatMonthName(month)}, os aportes registrados nas metas somam ${formatBRL(cents)}.` : `Em ${formatMonthName(month)}, nenhum aporte registrado nas metas até agora.`,
  noPlan: 'Nenhuma meta ativa tem plano por mês agora. Se quiser, dá para definir um ao editar a meta.',
  pick: 'Em qual meta?',
  register: (name: string) => `Registrar aporte em ${name}`,
  /** "Plano de R$ 480,00 por mês." */
  plan: (cents: Cents) => `Plano de ${formatBRL(cents)} por mês.`,
  noActive: 'Nenhuma meta ativa agora.',
} as const;
