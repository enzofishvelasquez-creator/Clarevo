import { ERROR_TEXT, GOAL_REMINDER_TEXT, INVESTMENT_REMINDER_TEXT, monthOf, plannedForGoals, type Goal, type GoalMovement } from '@clarevo/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { FlashBanner } from '@/components/flash';
import { ContextPill, SubHeader } from '@/components/header';
import { MoneyTxt } from '@/components/money-text';
import { ErrorState, LoadingState } from '@/components/states';
import { Body, Button, Card, Screen, Txt } from '@/components/ui';
import { useDevicePrefs } from '@/lib/device-prefs';
import { useGoalReminderHolds } from '@/lib/investment-reminder-holds';
import { useGoalsOverview, useSpace } from '@/state/data';
import { useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const T = GOAL_REMINDER_TEXT;
const H = INVESTMENT_REMINDER_TEXT;

/**
 * Lembrete das metas (D-135, item 5): /meta/lembrete, aberto pelo toque no aviso "Guardar para as metas" do celular, como o lembrete dos
 * investimentos (D-104, item 6). O fato com os valores (só dentro do app, com "Ocultar valores" valendo), os atalhos para registrar o aporte
 * em cada meta ativa e, sem cobrança, "Lembrar de novo em 3 dias", "Pausar este lembrete por 30 dias" e "Retomar este lembrete". Só no
 * Pessoal, onde o lembrete é agendado.
 */
export default function LembreteMetasScreen() {
  const space_ = useSpace();
  const contextId = space_.data?.personalContextId;
  const overview = useGoalsOverview(contextId);
  const failed = space_.isError || overview.isError;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader title={T.screenTitle} onBack={() => (router.canGoBack() ? router.back() : router.replace('/metas'))} right={<ContextPill label="Pessoal" fixed />} />
      <Screen>
        <Body>
          {failed ? (
            <ErrorState
              message={ERROR_TEXT.carregar_falhou}
              onRetry={() => {
                space_.refetch();
                overview.refetch();
              }}
            />
          ) : !overview.data ? (
            <LoadingState />
          ) : (
            <Content
              // A ordem da aba Metas: a reserva (se ativa) e as metas ativas na ordem escolhida.
              active={[...(overview.data.reserve?.status === 'ativa' ? [overview.data.reserve] : []), ...overview.data.active]}
              monthMovements={overview.data.monthMovements}
            />
          )}
        </Body>
      </Screen>
    </View>
  );
}

function Content({ active, monthMovements }: { active: readonly Goal[]; monthMovements: readonly GoalMovement[] }) {
  const { today, user } = useSession();
  const prefs = useDevicePrefs(user?.id);
  const holds = useGoalReminderHolds();
  const [notice, setNotice] = useState<string | null>(null);
  const month = monthOf(today);
  const plannedCents = plannedForGoals(active.filter((g) => (g.plannedMonthlyCents ?? 0) > 0));
  const sum = monthMovements.filter((m) => m.kind === 'aporte' && monthOf(m.occurredOn) === month).reduce((a, m) => a + m.amountCents, 0);
  const day = prefs?.depositReminderDay ?? 5;
  const state = holds.state('aporte');
  const stateLine = H.stateLine(state);

  return (
    <>
      <FlashBanner message={notice} />
      <Card style={{ gap: space[3] }}>
        <Txt variant="title" accessibilityRole="header" aria-level={2}>
          {T.kindTitle}
        </Txt>
        {plannedCents === 0 ? (
          <Txt>{T.noPlan}</Txt>
        ) : (
          <MoneyTxt variant="label">{Number(today.slice(8, 10)) === day ? T.today(plannedCents) : T.otherDay(plannedCents, day)}</MoneyTxt>
        )}
        <MoneyTxt color={colors.textSecondary}>{T.monthSoFar(month, sum)}</MoneyTxt>
        {active.length === 0 ? (
          <Txt color={colors.textSecondary}>{T.noActive}</Txt>
        ) : (
          <View style={{ gap: space[2] }}>
            <Txt variant="label" accessibilityRole="header" aria-level={3}>
              {T.pick}
            </Txt>
            {active.map((g) => (
              <View key={g.id} style={{ gap: space[1] }}>
                <Button label={T.register(g.name)} tone="soft" onPress={() => router.push({ pathname: '/meta/[id]/movimento', params: { id: g.id, tipo: 'aporte' } })} />
                {g.plannedMonthlyCents !== null && g.plannedMonthlyCents > 0 ? (
                  <MoneyTxt variant="caption" color={colors.textSecondary}>
                    {T.plan(g.plannedMonthlyCents)}
                  </MoneyTxt>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </Card>
      <Card style={{ gap: space[3] }}>
        <Txt variant="title" accessibilityRole="header" aria-level={2}>
          {H.holdTitle}
        </Txt>
        {stateLine ? <Txt variant="label">{stateLine}</Txt> : null}
        {state.state === 'ativo' ? (
          <>
            <Button label={H.snooze} tone="soft" onPress={() => setNotice(holds.snooze('aporte'))} />
            <Button label={H.pause} tone="ghost" onPress={() => setNotice(holds.pause('aporte'))} />
          </>
        ) : (
          <Button label={H.resume} tone="soft" onPress={() => setNotice(holds.resume('aporte'))} />
        )}
        <Txt variant="caption" color={colors.textSecondary}>
          {H.note}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {H.settingsNote}
        </Txt>
      </Card>
    </>
  );
}
