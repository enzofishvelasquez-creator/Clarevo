import {
  CARDS_TEXT,
  CARD_MONTH_TEXT,
  cardMonthInvoiceTexts,
  cardMonthInvoices,
  cardMonthUpcomingBars,
  cardSummaryTexts,
  formatBRL,
  invoiceMonthLabel,
  invoiceTexts,
  isStackedLayout,
  type Card as CardData,
  type CardInvoicesMonth,
  type CardMonthInvoice,
  type CardMonthUpcomingBar,
  type CardSummary,
  type Invoice,
  type IsoDate,
  type IsoMonth,
} from '@clarevo/core';
import { router } from 'expo-router';
import { ChevronRight, CreditCard, Receipt } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { GoalProgress } from '@/components/goal-progress';
import { MoneyTxt, useMoneyLabelMask } from '@/components/money-text';
import { Button, Card, FitMoney, LinkButton, Money, Txt, clampLines, styles as ui } from '@/components/ui';
import { cardHref, invoiceHref } from '@/lib/cards';
import { useWideLayout } from '@/lib/layout';
import { colors, fonts, radius, space, tabular } from '@/theme/tokens';

const focusRing = { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid', outlineOffset: 2 } as const;

/** Esconde de leitores de tela (o mês e o valor de cada barra já estão em texto e no nome da linha). */
const decorative = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true } as const;

/** "final 1234" ou nada (o número completo nunca existe no app). */
export const finalText = (card: Pick<CardData, 'lastDigits'>) => (card.lastDigits ? `final ${card.lastDigits}` : null);

/**
 * Cartão na lista (D-037): apelido e final, a fatura atual (mês, total e situação), fechamento e vencimento, o limite usado e as
 * faturas fechadas ainda sem pagamento. O cartão inteiro abre o cartão e carrega a frase completa; a barra do limite é só desenho.
 * Sem cor de alerta: usar mais que o limite continua a mesma barra azul cheia, e o texto diz o resto.
 */
export function CardTile({ summary, today }: { summary: CardSummary; today: IsoDate }) {
  const maskLabel = useMoneyLabelMask();
  const { width, fontScale } = useWindowDimensions();
  const stacked = isStackedLayout(width, fontScale);
  const { card } = summary;
  const t = cardSummaryTexts(summary, today);
  const inv = invoiceTexts(summary.current, today);
  const fin = finalText(card);
  const limitPercent = card.limitCents ? Math.min(100, Math.round((summary.limitUsedCents / card.limitCents) * 100)) : null;
  const archived = card.status === 'arquivado';
  const amount = (
    <View style={stacked ? undefined : styles.amountCol}>
      <Money cents={summary.current.totalCents} variant="label" style={[styles.amount, tabular]} />
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={maskLabel(t.a11yLabel)}
      accessibilityHint={CARDS_TEXT.screens.openCardHint}
      onPress={() => router.push(cardHref(card.id))}
      style={(st) => [ui.card, styles.tile, st.pressed && { opacity: 0.85 }, (st as { focused?: boolean }).focused && focusRing]}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <CreditCard size={20} color={colors.brandText} strokeWidth={2.25} aria-hidden />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="title" numberOfLines={clampLines(2)} style={{ fontSize: 17, lineHeight: 24 }}>
            {card.name}
          </Txt>
          {fin || archived ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {[fin, archived ? CARDS_TEXT.archivedBadge : null].filter(Boolean).join(' · ')}
            </Txt>
          ) : null}
        </View>
        <ChevronRight size={20} color={colors.textSecondary} aria-hidden />
      </View>

      {archived ? null : (
        <View style={styles.invoice}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="label" style={{ fontFamily: fonts.bold }}>
              {inv.title}
            </Txt>
            <Txt variant="caption" color={colors.textSecondary}>
              {inv.situation}
              {inv.estimated ? ' · valor estimado' : ''}
            </Txt>
            {stacked ? amount : null}
          </View>
          {stacked ? null : amount}
        </View>
      )}
      {archived ? null : (
        <Txt variant="caption" color={colors.textSecondary}>
          {t.closes} · {t.due}
        </Txt>
      )}

      <MoneyTxt variant="label" style={tabular}>
        {t.limit}
      </MoneyTxt>
      {limitPercent !== null ? <GoalProgress percent={limitPercent} decorative /> : null}
      {t.closed.map((line) => (
        <MoneyTxt key={line} variant="caption" color={colors.textSecondary} style={tabular}>
          {line}
        </MoneyTxt>
      ))}
    </Pressable>
  );
}

/**
 * Fatura numa lista (a do cartão): "Fatura de novembro", situação, fechamento e vencimento, e o total à direita. O toque abre
 * a fatura; um nome acessível só descreve a linha.
 */
export function InvoiceRow({ invoice, today, last }: { invoice: Invoice; today: IsoDate; last: boolean }) {
  const maskLabel = useMoneyLabelMask();
  const { width, fontScale } = useWindowDimensions();
  const stacked = isStackedLayout(width, fontScale);
  const t = invoiceTexts(invoice, today);
  const amount = (
    <View style={stacked ? undefined : styles.amountCol}>
      <Money cents={invoice.totalCents} variant="label" style={[styles.amount, tabular]} />
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={maskLabel(t.a11yLabel)}
      accessibilityHint={CARDS_TEXT.screens.openInvoiceHint}
      onPress={() => router.push(invoiceHref(invoice.cardId, invoice.month))}
      style={(st) => [
        styles.row,
        !last && styles.divider,
        st.pressed && { opacity: 0.7 },
        (st as { focused?: boolean }).focused && { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid' },
      ]}>
      <View style={styles.rowIcon}>
        <Receipt size={18} color={colors.brandText} aria-hidden />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={clampLines(2)}>
          {t.title}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {invoice.isFuture && invoice.situation === 'aberta' ? CARDS_TEXT.screens.notStarted : t.situation}
          {invoice.estimated && invoice.totalCents > 0 ? ' · estimado' : ''}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {t.closes} · {t.due}
        </Txt>
        {stacked ? amount : null}
      </View>
      {stacked ? null : amount}
    </Pressable>
  );
}

/** Os cartões com as faturas (useCardsOverview), para as barras abrirem as faturas de cada mês (D-135). */
type MonthCards = readonly { card: Pick<CardData, 'id' | 'name' | 'status'>; invoices: readonly Invoice[] }[];

/**
 * Próximas faturas em barras (análise geral de 26/11/2026, sinal 24 do estudo de mercado: "Barras simples por mês para faturas"; antes,
 * uma frase só). Uma linha por mês, com o mês e o valor previsto escritos e, embaixo, uma barra na escala do maior mês da lista, em
 * `brandMark` sobre `brandTint` (as cores das barras de Análises e do Orçamento, nos dois temas), sem cor que mude com o valor. Os números
 * são os de `cardInvoicesMonth` (`cardMonthUpcomingBars` só calcula a largura). Leitor de tela: uma lista, e cada linha com o nome
 * "Novembro: R$ 550,00, previsto"; a barra fica oculta. O valor segue "Ocultar valores". A barra ocupa a largura do card (no
 * computador, até 560 px, para o valor não ficar longe do mês); com a letra grande, o valor desce para baixo do mês quando não cabe ao lado.
 *
 * D-135 (item 1 do estudo de 01/12/2026): com os cartões (`cards`), cada linha é um botão. Com um cartão só naquele mês, abre a fatura
 * dele; com mais de um, a folha com as faturas do mês, uma por cartão (`cardMonthInvoices`), cada uma abrindo a sua.
 */
function UpcomingBars({ bars, cards, today }: { bars: readonly CardMonthUpcomingBar[]; cards?: MonthCards; today: IsoDate }) {
  const maskLabel = useMoneyLabelMask();
  const wide = useWideLayout();
  const [sheetMonth, setSheetMonth] = useState<IsoMonth | null>(null);
  return (
    <View style={[styles.bars, wide && styles.barsWide]}>
      <Txt variant="label" accessibilityRole="header" aria-level={3} style={{ fontFamily: fonts.bold }}>
        {CARD_MONTH_TEXT.upcomingTitle}
      </Txt>
      <View role="list" aria-label={CARD_MONTH_TEXT.upcomingListA11y} style={styles.barList}>
        {bars.map((b) => {
          const list = cards ? cardMonthInvoices(cards, b.month) : [];
          const body = (
            <>
              <View style={styles.barHead}>
                <Txt variant="label" style={styles.barMonth}>
                  {b.label}
                </Txt>
                <MoneyTxt variant="label" style={[tabular, styles.barValue]}>
                  {b.valueText}
                </MoneyTxt>
                {list.length > 0 ? <ChevronRight size={18} color={colors.textSecondary} style={styles.barChevron} aria-hidden /> : null}
              </View>
              <View style={styles.barTrack} testID="barra-fatura-prevista" {...decorative}>
                <View style={[styles.barFill, { width: `${b.tenths / 10}%` }]} />
              </View>
            </>
          );
          if (list.length === 0) {
            return (
              <View key={b.month} role="listitem" accessible focusable={false} accessibilityLabel={maskLabel(b.a11y)} style={styles.barItem}>
                {body}
              </View>
            );
          }
          const one = list.length === 1 ? list[0]! : null;
          return (
            <View key={b.month} role="listitem">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={maskLabel(b.a11y)}
                accessibilityHint={one ? CARD_MONTH_TEXT.barHintOne : CARD_MONTH_TEXT.barHintMany}
                onPress={() => (one ? router.push(invoiceHref(one.cardId, b.month)) : setSheetMonth(b.month))}
                style={(st) => [styles.barItem, styles.barPress, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && focusRing]}>
                {body}
              </Pressable>
            </View>
          );
        })}
      </View>
      {sheetMonth && cards ? <MonthInvoicesSheet month={sheetMonth} items={cardMonthInvoices(cards, sheetMonth)} today={today} onClose={() => setSheetMonth(null)} /> : null}
    </View>
  );
}

/**
 * As faturas de um mês, uma por cartão (D-135), abertas pela barra de "Próximas faturas" quando o mês tem mais de um cartão. Cada linha
 * mostra o cartão, a situação e o vencimento, e o valor que entra na barra; o toque fecha a folha e abre a fatura. Mesmo desenho da folha
 * de espaços: caixa central, sem animação com "reduzir movimento", Esc e o voltar do sistema fecham, foco preso na folha. Os valores
 * seguem "Ocultar valores"; com a letra grande ou em tela estreita, o valor desce para baixo do nome.
 */
function MonthInvoicesSheet({ month, items, today, onClose }: { month: IsoMonth; items: readonly CardMonthInvoice[]; today: IsoDate; onClose: () => void }) {
  const reduced = useReducedMotion();
  const maskLabel = useMoneyLabelMask();
  const { width, height, fontScale } = useWindowDimensions();
  const stacked = isStackedLayout(width, fontScale);
  const title = CARD_MONTH_TEXT.listTitle(month, today);
  const total = items.reduce((acc, i) => acc + i.cents, 0);
  return (
    <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose} {...({ 'aria-label': title } as object)}>
      <View style={styles.backdrop}>
        <View style={[styles.box, { maxHeight: Math.max(320, Math.round(height * 0.86)) }]} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={{ gap: space[3] }} style={{ flexShrink: 1 }}>
            <Txt variant="title" accessibilityRole="header" aria-level={2}>
              {title}
            </Txt>
            <Txt color={colors.textSecondary}>{CARD_MONTH_TEXT.listIntro}</Txt>
            <MoneyTxt variant="label" style={[tabular, { fontFamily: fonts.bold }]}>
              {CARD_MONTH_TEXT.listTotal(total)}
            </MoneyTxt>
            <View>
              {items.map((item, i) => {
                const t = cardMonthInvoiceTexts(item, today);
                const amount = (
                  <View style={stacked ? undefined : styles.amountCol}>
                    <Money cents={item.cents} variant="label" style={[styles.amount, tabular]} />
                  </View>
                );
                return (
                  <Pressable
                    key={item.cardId}
                    accessibilityRole="button"
                    accessibilityLabel={maskLabel(t.a11y)}
                    accessibilityHint={CARD_MONTH_TEXT.rowHint}
                    onPress={() => {
                      onClose();
                      router.push(invoiceHref(item.cardId, item.invoice.month));
                    }}
                    style={(st) => [styles.row, i < items.length - 1 && styles.divider, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && focusRing]}>
                    <View style={styles.rowIcon}>
                      <CreditCard size={18} color={colors.brandText} strokeWidth={2.25} aria-hidden />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={clampLines(2)}>
                        {item.cardName}
                      </Txt>
                      <Txt variant="caption" color={colors.textSecondary}>
                        {t.caption}
                      </Txt>
                      {stacked ? amount : null}
                    </View>
                    {stacked ? null : amount}
                    <ChevronRight size={20} color={colors.textSecondary} aria-hidden />
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
          <Button label={CARD_MONTH_TEXT.listClose} tone="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

/**
 * Faturas do mês no topo de Cartões (D-042): a soma das faturas que vencem no mês, quanto isso é da renda de referência, as
 * próximas faturas (previstas, em barras) e a ligação com a renda comprometida. Neutro: sem cor de alerta. Os valores em reais seguem
 * "Ocultar valores" (o percentual continua à vista, como na renda comprometida).
 */
export function CardMonthSummary({
  data,
  cards,
  today,
  incomeKnown = true,
  onSeeCommitted,
  onInformIncome,
  committed = true,
}: {
  data: CardInvoicesMonth;
  /** Os cartões com as faturas: com eles, cada barra de "Próximas faturas" abre a fatura do mês ou a lista delas (D-135). */
  cards?: MonthCards;
  today: IsoDate;
  /** A renda comprometida é do Pessoal e da Família: no espaço Negócio, o card não fala dela (auditoria de 18/11/2026). */
  committed?: boolean;
  /** A renda de referência não carregou: nem o percentual nem o convite para informá-la aparecem. */
  incomeKnown?: boolean;
  onSeeCommitted: () => void;
  onInformIncome: () => void;
}) {
  return (
    <Card style={styles.month}>
      <Txt variant="title" accessibilityRole="header" aria-level={2} style={{ fontSize: 17, lineHeight: 24 }}>
        {CARD_MONTH_TEXT.title(data.month)}
      </Txt>
      {data.invoiceCount === 0 ? (
        <Txt color={colors.textSecondary}>{CARD_MONTH_TEXT.none(data.month)}</Txt>
      ) : (
        <>
          <FitMoney cents={data.totalCents} maxSize={32} minSize={24} />
          {!incomeKnown || !committed ? null : data.percentText ? (
            <Txt variant="label" style={{ fontFamily: fonts.bold }}>
              {CARD_MONTH_TEXT.percent(data.percentText)}
            </Txt>
          ) : (
            <>
              <Txt variant="label">{CARD_MONTH_TEXT.noReference}</Txt>
              <LinkButton label={CARD_MONTH_TEXT.noReferenceLink} trailing={ChevronRight} style={styles.monthLink} onPress={onInformIncome} />
            </>
          )}
          <Txt variant="caption" color={colors.textSecondary}>
            {CARD_MONTH_TEXT.rule}
          </Txt>
          {data.hasOpenInvoice ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {CARD_MONTH_TEXT.openNote}
            </Txt>
          ) : null}
        </>
      )}
      {data.upcoming.length > 0 ? <UpcomingBars bars={cardMonthUpcomingBars(data)} cards={cards} today={today} /> : null}
      {committed ? (
        <>
          <Txt variant="caption" color={colors.textSecondary}>
            {CARD_MONTH_TEXT.inCommitted}
          </Txt>
          <LinkButton
            label={CARD_MONTH_TEXT.seeCommitted}
            accessibilityLabel={CARD_MONTH_TEXT.seeCommittedA11y}
            trailing={ChevronRight}
            style={styles.monthLink}
            onPress={onSeeCommitted}
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  month: { gap: space[2] },
  monthLink: { alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 44 },
  bars: { gap: space[2], paddingVertical: space[1] },
  barsWide: { maxWidth: 560 },
  barList: { gap: space[3] },
  barItem: { gap: 6 },
  // O mês à esquerda e o valor à direita; sem espaço para os dois (letra grande), o valor desce, ainda à direita.
  barHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space[3], rowGap: 2 },
  barMonth: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  barValue: { fontFamily: fonts.bold, marginLeft: 'auto', flexShrink: 0 },
  // A seta de "abre outra tela" (D-135), logo depois do valor; desce junto com ele quando não cabe.
  barChevron: { flexShrink: 0, alignSelf: 'center' },
  // A barra que abre a fatura (D-135): alvo de 44 px ou mais, com a folga que o anel de foco precisa.
  barPress: { minHeight: 44, justifyContent: 'center', paddingVertical: 4, borderRadius: radius.sm },
  barTrack: { height: 12, borderRadius: radius.pill, backgroundColor: colors.brandTint, overflow: 'hidden' },
  barFill: { height: 12, borderRadius: radius.pill, backgroundColor: colors.brandMark },
  tile: { gap: space[2] },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  icon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  invoice: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3], paddingTop: space[1] },
  amountCol: { flexShrink: 0, alignItems: 'flex-end' },
  amount: { fontFamily: fonts.bold, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], minHeight: 56 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  // A folha das faturas do mês (D-135): o desenho da folha de espaços.
  backdrop: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: space[4] },
  box: { width: '100%', maxWidth: 440, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space[6], gap: space[3] },
});

/**
 * Legenda de "Cartões" em Movimentos > Organizar. Sem cartão ativo: o convite; com um: "Cartão Exemplo · fatura de novembro
 * R$ 550,00"; com vários: "2 cartões · R$ 900,00 nas faturas atuais". A lista de cartões vem de useCardsOverview (null enquanto
 * carrega ou em erro: a legenda fixa). Os valores passam por maskMoneyText e maskMoneyLabel na linha de Organizar (MoneyTxt).
 */
export function cardsCaption(overview: readonly { card: CardData; summary: { current: Invoice } }[] | null, today: IsoDate): string {
  if (overview === null) return CARDS_TEXT.organizeHint;
  const active = overview.filter((o) => o.card.status === 'ativo');
  if (active.length === 0) return CARDS_TEXT.screens.organizeNone;
  if (active.length === 1) {
    const o = active[0]!;
    return `${o.card.name} · fatura de ${invoiceMonthLabel(o.summary.current.month, today)} ${formatBRL(o.summary.current.totalCents)}`;
  }
  const total = active.reduce((acc, o) => acc + o.summary.current.totalCents, 0);
  return `${active.length} cartões · ${formatBRL(total)} nas faturas atuais`;
}
