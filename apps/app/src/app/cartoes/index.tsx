import { CARDS_TEXT, ERROR_TEXT, cardInvoicesMonth, monthOf } from '@clarevo/core';
import { router } from 'expo-router';
import { Plus, ShieldCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardMonthSummary, CardTile } from '@/components/card-parts';
import { FlashBanner, useFlash } from '@/components/flash';
import { ContextPill, SubHeader } from '@/components/header';
import { EmptyState, ErrorState } from '@/components/states';
import { Button, Card, Screen, Skeleton, Txt } from '@/components/ui';
import { useCardsOverview, useIncomeReferences, useWork } from '@/state/data';
import { useWideLayout } from '@/lib/layout';
import { useOnceHint } from '@/lib/once-hint';
import { useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const T = CARDS_TEXT;

/**
 * Cartões (D-037): apelido e final, a fatura atual (mês, total, situação, fechamento e vencimento) e o limite usado. Compras no
 * cartão só entram em Pago quando a fatura é paga. Cartões arquivados ficam por último. Nada de cor de alerta.
 */
export default function CartoesScreen() {
  const { today } = useSession();
  const personal = useWork().data;
  const overview = useCardsOverview(personal?.contextId);
  const refs = useIncomeReferences(personal?.contextId);
  const month = monthOf(today);
  // Faturas do mês (D-042): as de todos os cartões do contexto, ativos e arquivados, como a renda comprometida as conta.
  const monthTotal = overview.data ? cardInvoicesMonth(overview.data.flatMap((o) => o.invoices), month, refs.data ?? []) : null;
  const [notice] = useFlash();
  // Computador: os botões de adicionar cabem no texto, à esquerda (revisão visual de 23/11/2026: na largura toda, era o jeito do celular).
  const wide = useWideLayout();
  const fit = wide ? styles.fit : undefined;
  const list = overview.data ?? [];
  const active = list.filter((o) => o.card.status === 'ativo');
  const archived = list.filter((o) => o.card.status === 'arquivado');
  // D-139: a regra do limite usado aparece só nas primeiras vezes em que há cartão ativo na tela.
  const limitHint = useOnceHint('cartoes-limite', active.length > 0);
  const canWrite = personal?.canWrite !== false;
  // Sem cartão (ou sem conseguir ler a lista): a explicação e o botão principal no topo. Enquanto carrega, nenhum dos dois, para a tela
  // não trocar de botão quando a lista chega.
  const firstCard = overview.isError || (overview.isSuccess && list.length === 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader title={T.title} right={<ContextPill label="Pessoal" switchable />} help="cartoes" />
      <Screen contentStyle={{ padding: space[5], gap: space[4] }}>
        <FlashBanner message={notice} />
        {monthTotal && list.length > 0 ? (
          <CardMonthSummary
            data={monthTotal}
            cards={list}
            today={today}
            incomeKnown={refs.isSuccess}
            committed={personal?.contextKind !== 'negocio'}
            onSeeCommitted={() => router.push({ pathname: '/renda-comprometida', params: { mes: month } })}
            onInformIncome={() => router.push({ pathname: '/renda-comprometida/referencia', params: { mes: month } })}
          />
        ) : null}
        {/* Sem cartão: a explicação e o botão principal no topo. Com algum cartão, a lista vem primeiro e "Adicionar outro cartão" fica
            depois dela, como botão secundário (revisão das telas, 16/11/2026). */}
        {firstCard ? (
          <>
            <Txt color={colors.textSecondary}>{T.screens.listIntro}</Txt>
            {canWrite ? <Button label={T.newCard} icon={Plus} style={fit} onPress={() => router.push('/cartoes/novo')} /> : null}
          </>
        ) : null}

        {overview.isPending ? (
          <View style={{ gap: space[3] }} accessibilityRole="progressbar" accessibilityLabel="Carregando cartões">
            <Skeleton width="100%" height={150} />
          </View>
        ) : overview.isError ? (
          <ErrorState message={ERROR_TEXT.carregar_falhou} onRetry={() => overview.refetch()} />
        ) : list.length === 0 ? (
          // Sem cartão, a explicação já está no topo, com "Cadastrar cartão": o cartão vazio fica só com o título e o desenho (QA de
          // 04/12/2026: a mesma frase aparecia duas vezes).
          <Card>
            <EmptyState title={T.emptyTitle} art="cartoes" />
          </Card>
        ) : (
          <>
            {active.map((o) => (
              <CardTile key={o.card.id} summary={o.summary} today={today} />
            ))}
            {active.length > 0 && limitHint ? (
              <Txt variant="caption" color={colors.textSecondary}>
                {T.limitNote}
              </Txt>
            ) : null}
            {canWrite ? <Button label={T.addAnotherCard} icon={Plus} tone="soft" style={fit} onPress={() => router.push('/cartoes/novo')} /> : null}
            {archived.length > 0 ? (
              <View style={{ gap: space[3] }}>
                <Txt variant="title" accessibilityRole="header" aria-level={2}>
                  {T.archivedTitle}
                </Txt>
                {archived.map((o) => (
                  <CardTile key={o.card.id} summary={o.summary} today={today} />
                ))}
              </View>
            ) : null}
          </>
        )}

        <Pressable accessibilityRole="button" onPress={() => router.push('/quem-ve')} style={styles.privacy}>
          <ShieldCheck size={18} color={colors.textSecondary} />
          <Txt variant="label" color={colors.textSecondary}>
            {T.links.whoSees}
          </Txt>
        </Pressable>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  privacy: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: space[2], minHeight: 44 },
  fit: { alignSelf: 'flex-start', minWidth: 220 },
});
