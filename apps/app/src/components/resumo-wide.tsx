import { BUDGET_TEXT, formatBRL, goalProgress, organizeGoals, payablesMonthParams, type IsoMonth } from '@clarevo/core';
import { router } from 'expo-router';
import { ChevronRight, Flag, PieChart, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { GoalProgress } from '@/components/goal-progress';
import { MoneyTxt } from '@/components/money-text';
import { ErrorState } from '@/components/states';
import { Card, IconBlock, LinkButton, Skeleton, Txt } from '@/components/ui';
import { useGoals, useMonthBudget } from '@/state/data';
import { colors, space } from '@/theme/tokens';

/**
 * Os cartões do painel do Resumo na versão para computador (pedido do Enzo em 12/11/2026): as metas, com o caminho de cada uma, e o
 * orçamento do mês, com a categoria mais perto do limite (este também no celular, desde a D-133, de 30/11/2026). Só leem o que o app já guarda; os
 * valores seguem "ocultar valores".
 */

/** Até três metas (a reserva primeiro), com a barra do caminho e o atalho para a aba Metas. */
export function GoalsPanel({ contextId }: { contextId: string | undefined }) {
  const goals = useGoals(contextId);
  const list = goals.data ? organizeGoals(goals.data) : null;
  const shown = list ? [...(list.reserve ? [list.reserve] : []), ...list.active].slice(0, 3) : [];
  return (
    <Card style={{ gap: space[3] }}>
      <View style={styles.head}>
        <IconBlock icon={Flag} lime size={36} />
        <Txt variant="title" accessibilityRole="header" aria-level={2} style={{ flex: 1 }}>
          Metas
        </Txt>
      </View>
      {goals.isPending ? (
        <Skeleton width="100%" height={56} />
      ) : shown.length === 0 ? (
        <Txt color={colors.textSecondary}>Nenhuma meta ainda. Crie uma para acompanhar o quanto já guardou.</Txt>
      ) : (
        shown.map((g) => {
          const p = goalProgress(g.savedCents, g.targetCents);
          const amounts = `${formatBRL(g.savedCents)} de ${formatBRL(g.targetCents)}`;
          return (
            <View key={g.id} style={{ gap: space[1] }}>
              <View style={styles.row}>
                <Txt variant="label" style={{ flex: 1 }} numberOfLines={1}>
                  {g.name}
                </Txt>
                <Txt variant="label" color={colors.textSecondary}>
                  {`${p.percent}%`}
                </Txt>
              </View>
              <GoalProgress percent={p.barPercent} label={`${g.name}: ${p.percent}% da meta, ${amounts}.`} valueText={`${amounts}, ${p.percent}%`} />
              <MoneyTxt variant="caption" color={colors.textSecondary}>
                {amounts}
              </MoneyTxt>
            </View>
          );
        })
      )}
      <LinkButton label={shown.length === 0 ? 'Criar uma meta' : 'Ver metas'} trailing={ChevronRight} onPress={() => router.navigate(shown.length === 0 ? '/meta/nova' : '/metas')} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
    </Card>
  );
}

/**
 * O orçamento do mês no Resumo: o total e a categoria mais perto do limite, com o atalho para a tela do orçamento no mesmo mês. No
 * computador, na coluna principal, abaixo de "Pagamentos do mês" (auditoria de 18/11/2026); no celular (`compact`, D-133, 30/11/2026,
 * retorno da Elis: "Tá muito difícil achar os orçamentos também. Tem que ter uma opção mais na cara"), depois dos atalhos. Em todo espaço:
 * o Pessoal, a Família e o negócio têm orçamento por categoria. Os números são os da tela do orçamento; a barra é a da marca, sem cor de
 * alerta, e a frase de quem passou do orçamento é a do núcleo ("R$ 12,30 acima do orçamento"). Sem orçamento no mês, a frase calma e, para
 * quem anota no espaço, "Criar orçamento", que abre a tela do orçamento em "Definir orçamento". Falha de leitura mostra o erro com
 * "Tentar de novo", nunca "nenhum orçamento".
 */
export function BudgetPanel({
  contextId,
  month,
  currentMonth,
  canWrite,
  compact = false,
}: {
  contextId: string | undefined;
  month: IsoMonth;
  currentMonth: IsoMonth;
  canWrite: boolean;
  compact?: boolean;
}) {
  const budget = useMonthBudget(contextId, month);
  const s = budget.summary;
  const T = BUDGET_TEXT.summary;
  const open = () => router.push({ pathname: '/orcamento', params: payablesMonthParams(month, currentMonth) });
  return (
    <Card style={{ gap: space[3] }}>
      <View style={styles.head}>
        <IconBlock icon={PieChart} size={compact ? 32 : 36} />
        <Txt variant="title" accessibilityRole="header" aria-level={2} style={{ flex: 1 }}>
          {T.title}
        </Txt>
      </View>
      {budget.isPending ? (
        <Skeleton width="100%" height={56} />
      ) : budget.isError ? (
        <ErrorState message={BUDGET_TEXT.loadError} onRetry={() => budget.refetch()} />
      ) : !s || !s.hasAny ? (
        <View style={{ gap: space[1] }}>
          <Txt color={colors.textSecondary}>{T.none}</Txt>
          {canWrite ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {T.noneHint}
            </Txt>
          ) : null}
        </View>
      ) : (
        <>
          {s.totalLine ? <MoneyTxt variant="label">{s.totalLine}</MoneyTxt> : null}
          {s.nearest ? (
            <View style={{ gap: space[1] }}>
              <View style={styles.row}>
                {/* No celular, o nome da categoria quebra em vez de ser cortado (letra grande); no computador, uma linha. */}
                <Txt variant="label" style={{ flex: 1 }} numberOfLines={compact ? undefined : 1}>
                  {s.nearest.category}
                </Txt>
                <Txt variant="label" color={colors.textSecondary}>
                  {s.nearest.percentText}
                </Txt>
              </View>
              <GoalProgress percent={Math.min(100, s.nearest.barTenths / 10)} label={s.nearest.a11yLabel} valueText={s.nearest.percentText} />
              <MoneyTxt variant="caption" color={colors.textSecondary}>
                {s.nearest.balanceLine}
              </MoneyTxt>
            </View>
          ) : null}
        </>
      )}
      {budget.isError || budget.isPending ? null : s && s.hasAny ? (
        <LinkButton label={T.see} trailing={ChevronRight} onPress={open} style={styles.link} />
      ) : canWrite ? (
        <LinkButton label={T.create} icon={Plus} onPress={open} style={styles.link} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  link: { alignSelf: 'flex-start', paddingHorizontal: 0 },
});
