import {
  INVESTMENT_REMINDER_TEXT,
  holdState,
  pauseHold,
  resumeHold,
  snoozeHold,
  type GoalReminderKind,
  type InvestmentReminderKind,
  type ReminderHoldState,
  type ReminderHolds,
} from '@clarevo/core';
import { useEffect } from 'react';

import { getPrefs, loadPrefs, updatePrefs, useDevicePrefs, type DevicePrefs } from '@/lib/device-prefs';
import { useSession } from '@/state/session';

/**
 * Adiar e pausar um lembrete (D-104, item 6, nos investimentos; D-135, item 5, no de guardar para as metas): lê e grava a escolha só neste
 * aparelho (lib/device-prefs.ts, uma chave por grupo de lembretes). Na demonstração, vale enquanto a página estiver aberta. Mudar a escolha
 * reagenda os avisos (components/device-features.tsx). Cada ação devolve a frase de confirmação para a tela mostrar.
 */
function useReminderHolds<K extends string>(key: 'investmentReminderHolds' | 'goalReminderHolds') {
  const { user, auth, today } = useSession();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';
  const prefs = useDevicePrefs(userId);
  useEffect(() => {
    if (userId) loadPrefs(userId, persist);
  }, [userId, persist]);
  const read = (p: DevicePrefs | undefined): ReminderHolds<K> => (p?.[key] ?? {}) as ReminderHolds<K>;
  const holds = read(prefs);
  const write = (next: ReminderHolds<K>) => {
    if (userId) updatePrefs(userId, { [key]: next } as Partial<DevicePrefs>, persist);
  };
  const current = () => read(userId ? getPrefs(userId) : undefined);
  return {
    holds,
    ready: prefs !== undefined,
    state: (kind: K): ReminderHoldState => holdState(holds, kind, today),
    snooze: (kind: K): string => {
      const next = snoozeHold(current(), kind, today);
      write(next);
      return INVESTMENT_REMINDER_TEXT.snoozed(next[kind]!.snoozedUntil!);
    },
    pause: (kind: K): string => {
      const next = pauseHold(current(), kind, today);
      write(next);
      return INVESTMENT_REMINDER_TEXT.paused(next[kind]!.pausedUntil!);
    },
    resume: (kind: K): string => {
      write(resumeHold(current(), kind));
      return INVESTMENT_REMINDER_TEXT.resumed;
    },
  };
}

/** Os três lembretes dos investimentos (D-104, item 6). */
export function useInvestmentReminderHolds() {
  return useReminderHolds<InvestmentReminderKind>('investmentReminderHolds');
}

/** O lembrete de guardar para as metas (D-135, item 5), com as mesmas frases e o mesmo jeito de guardar. */
export function useGoalReminderHolds() {
  return useReminderHolds<GoalReminderKind>('goalReminderHolds');
}
