import {
  CARDS_TEXT,
  CARD_ERROR_TEXT,
  ERROR_TEXT,
  INVOICE_CATEGORY_TEXT,
  UNCERTAIN_TEXT,
  addMonths,
  cardErrorText,
  formatBRL,
  formatDayMonth,
  invoiceCanBePaid,
  invoiceCategoryBlock,
  invoiceDueNotice,
  invoiceFor,
  invoiceLineText,
  invoiceMonthLabel,
  invoiceTexts,
  isLongList,
  monthOf,
  partialPaymentCalcLink,
  titledRows,
  type Invoice,
  type InvoiceCategoryShare,
  type InvoiceLine,
  type TitledRow,
} from '@clarevo/core';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleAlert, Plus, Receipt, RotateCcw, Undo2, Wallet } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ChoiceDialog, type DialogChoice } from '@/components/choice-dialog';
import { ConfirmDialog } from '@/components/dialog';
import { DueDayNotice } from '@/components/due-day-notice';
import { FlashBanner, useFlash } from '@/components/flash';
import { ContextPill, SubHeader, useHeroCard } from '@/components/header';
import { MoneyTxt, useMoneyLabelMask } from '@/components/money-text';
import { ErrorState } from '@/components/states';
import { Banner, Body, Button, Card, CardSlice, FitMoney, LinkButton, ListCell, Money, ScreenList, Skeleton, Txt, clampLines, styles as ui } from '@/components/ui';
import { cap } from '@/components/series-parts';
import { cardHref, invoiceHref, readInvoiceMonth } from '@/lib/cards';
import { announceOnIOS } from '@/lib/a11y';
import { flash } from '@/lib/flash';
import { guardedWrite } from '@/lib/guarded-write';
import { totalChange } from '@/lib/highlight';
import { useCard, useCardInvoices, useCardOperationKey, useDeleteCardEntry, useUndoInvoicePayment } from '@/state/data';
import { useBusinessItemAccess } from '@/state/business';
import { useSession } from '@/state/session';
import { colors, fonts, radius, space, tabular } from '@/theme/tokens';

/** Linha da lista da fatura: o cartão de lançamentos inteiro (poucos lançamentos) ou, na lista longa, o título e um lançamento por linha. */
type FaturaCell = { type: 'card'; key: string; first: boolean; last: boolean } | TitledRow<InvoiceLine>;

const T = CARDS_TEXT;
const I = CARDS_TEXT.invoice;
const S = CARDS_TEXT.screens;

const editable = (l: InvoiceLine) => l.entryId !== null && l.version !== null && (l.kind === 'parcela' || l.kind === 'encargo' || l.kind === 'estorno');

/**
 * Fatura (D-037): faixa azul com o mês, a situação e o total (estimado enquanto aberta), fechamento, vencimento e período; o que
 * foi pago e, no pagamento parcial, o que ficou para a fatura seguinte com o caminho para "Quanto custa pagar só uma parte?";
 * os lançamentos (parcelas com "parcela 3 de 10", encargos, estornos, saldo anterior); "Pagar fatura", "Informar encargos",
 * "Registrar estorno" e "Desfazer pagamento". A fatura paga não muda os lançamentos. Nenhuma cor de alerta.
 */
export default function FaturaScreen() {
  const { id, mes } = useLocalSearchParams<{ id: string; mes: string }>();
  // Versão para computador (D-110): o bloco azul vira um cartão arredondado, na largura das telas de consulta.
  const heroCard = useHeroCard();
  const month = readInvoiceMonth(mes);
  const { today } = useSession();
  const card = useCard(id);
  // Negócio compartilhado (D-120): quem só vê o negócio não paga, não desfaz e não anota na fatura. Fora do negócio, nada muda.
  const access = useBusinessItemAccess(card.data?.contextId, card.data?.createdBy);
  const invoices = useCardInvoices(card.data ?? null);
  const undo = useUndoInvoicePayment();
  const removeEntry = useDeleteCardEntry();
  const keys = useCardOperationKey();
  const [notice, setNotice] = useFlash();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // O iOS não tem região viva: o erro de uma ação é anunciado ao aparecer.
  useEffect(() => {
    if (actionError) announceOnIOS(actionError, { delay: 300 });
  }, [actionError]);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [line, setLine] = useState<InvoiceLine | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const c = card.data ?? null;
  const invoice = c && invoices.data && month ? invoiceFor(c, invoices.data, month, today) : null;
  const list = invoices.data ?? [];
  const hasPrev = month !== null && list.some((i) => i.month < month);
  const hasNext = month !== null && list.some((i) => i.month > month);

  const back = () => (router.canGoBack() ? router.back() : c ? router.replace(cardHref(c.id)) : router.replace('/cartoes'));

  function haptic() {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  function fail(code: string) {
    // Recusa por versão, exclusão ou pagamento em outro aparelho: recarrega e mostra o motivo.
    if (code === 'versao_desatualizada' || code === 'nao_encontrado' || code === 'fatura_paga' || code === 'fatura_aberta' || code === 'fatura_seguinte_paga') {
      card.refetch();
      invoices.refetch();
    }
    setActionError(code === 'desconhecido' || code === 'rede' ? UNCERTAIN_TEXT.cartoes : cardErrorText(code));
  }

  async function doUndo(inv: Invoice) {
    if (busy || inv.commitmentVersion === null || !c) return;
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const version = inv.commitmentVersion;
      const r = await guardedWrite(
        keys,
        JSON.stringify(['desfazer', c.id, inv.month, version]),
        (key) => undo.mutateAsync({ key, cardId: c.id, month: inv.month, version }),
        (s) => s.action === 'desfazer_pagamento_fatura' && s.cardId === c.id,
      );
      setConfirmUndo(false);
      if (r.status === 'ok' || r.status === 'reconciled') {
        haptic();
        if (inv.paidOn && inv.paidCents) totalChange.set({ total: 'pago', month: monthOf(inv.paidOn), deltaCents: -inv.paidCents });
        setNotice(I.undone);
      } else if (r.status === 'refused') fail(r.code);
      else setActionError(CARD_ERROR_TEXT.desfazer_falhou);
    } finally {
      setBusy(false);
    }
  }

  async function doDeleteEntry(target: InvoiceLine) {
    if (busy || !target.entryId || target.version === null) return;
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const entryId = target.entryId;
      const version = target.version;
      const r = await guardedWrite(
        keys,
        JSON.stringify(['excluir-lancamento', entryId, version]),
        (key) => removeEntry.mutateAsync({ key, entryId, version }),
        (s) => s.action === 'excluir_lancamento_cartao' && s.entryId === entryId,
      );
      setConfirmDelete(false);
      setLine(null);
      if (r.status === 'ok' || r.status === 'reconciled') {
        haptic();
        setNotice(I.entryDeleted);
      } else if (r.status === 'refused') fail(r.code);
      else setActionError(UNCERTAIN_TEXT.cartoes);
    } finally {
      setBusy(false);
    }
  }

  const lineChoices = (l: InvoiceLine, inv: Invoice): DialogChoice[] => {
    const choices: DialogChoice[] = [];
    const paidInvoice = inv.situation === 'paga' || inv.situation === 'paga_em_parte';
    // Compra no cartão: descrição, valor, data, categoria e parcelas (as parcelas são recalculadas). Numa fatura paga, só a
    // descrição e a categoria mudam (o banco recusa o resto), e a compra não é excluída aqui.
    if (l.kind === 'parcela' && c) {
      choices.push({
        label: paidInvoice ? I.purchaseEditPaid : I.purchaseEdit,
        onPress: () => {
          setLine(null);
          router.push({ pathname: '/cartoes/[id]/fatura/[mes]/compra', params: { id: c.id, mes: inv.month, lancamento: l.entryId! } });
        },
      });
    }
    if ((l.kind === 'encargo' || l.kind === 'estorno') && c) {
      choices.push({
        label: I.entryEdit,
        onPress: () => {
          setLine(null);
          router.push({
            pathname: l.kind === 'encargo' ? '/cartoes/[id]/fatura/[mes]/encargo' : '/cartoes/[id]/fatura/[mes]/estorno',
            params: { id: c.id, mes: inv.month, lancamento: l.entryId! },
          });
        },
      });
    }
    if (!paidInvoice) choices.push({ label: I.entryDelete, onPress: () => setConfirmDelete(true) });
    return choices;
  };

  const openLine = useCallback((l: InvoiceLine) => {
    setActionError(null);
    setLine(l);
  }, []);
  const loading = card.isPending || (c && invoices.isPending);
  const failed = card.isError || invoices.isError;
  const showInvoice = !loading && !failed && c !== null && month !== null && invoice !== null;
  const paid = invoice ? invoice.situation === 'paga' || invoice.situation === 'paga_em_parte' : false;
  // Fatura com muitos lançamentos (D-062 item 5): a lista monta só as linhas perto da tela; abaixo disso, o cartão de sempre.
  const long = showInvoice && invoice !== null && isLongList(invoice.lines.length);
  const cells: FaturaCell[] = !showInvoice || !invoice ? [] : long ? titledRows('lancamentos', invoice.lines, (l) => l.key) : [{ type: 'card', key: 'lancamentos', first: true, last: true }];

  const renderItem = useCallback(
    ({ item }: { item: FaturaCell }) => {
      if (!invoice) return null;
      const spacing = item.first ? styles.cellFirst : null;
      if (item.type === 'card') {
        return (
          <ListCell style={spacing}>
            <InvoiceLinesCard invoice={invoice} today={today} paid={paid} editable={editable} onLine={openLine} />
          </ListCell>
        );
      }
      return (
        <ListCell style={spacing}>
          <CardSlice first={item.first} last={item.last}>
            {item.type === 'title' ? (
              <Txt variant="title" accessibilityRole="header" aria-level={2} style={{ paddingBottom: space[1] }}>
                {S.entriesTitle}
              </Txt>
            ) : (
              <LineRow
                line={item.item}
                last={item.lastItem}
                locked={paid && item.item.kind !== 'parcela'}
                editable={editable(item.item)}
                onPress={() => openLine(item.item)}
              />
            )}
          </CardSlice>
        </ListCell>
      );
    },
    [invoice, today, paid, openLine],
  );
  // O `ScreenList` só monta de novo as linhas quando o item, o `renderItem` ou isto muda: o que a linha usa além do item.
  const extraData = useMemo(() => [invoice, busy, paid], [invoice, busy, paid]);

  const header = loading ? (
    <View style={[styles.hero, { gap: space[3] }, heroCard?.band]}>
      <View style={[styles.heroInner, heroCard?.inner]}>
        <Skeleton width="50%" height={24} onBrand />
        <Skeleton width="60%" height={40} onBrand />
        <Skeleton width="100%" height={16} onBrand />
      </View>
    </View>
  ) : failed ? (
    <Body>
      <ErrorState
        message={ERROR_TEXT.carregar_falhou}
        onRetry={() => {
          card.refetch();
          invoices.refetch();
        }}
      />
    </Body>
  ) : !c || !month || !invoice ? (
    <Body>
      <Card style={{ gap: space[3] }}>
        <Txt>{CARD_ERROR_TEXT.nao_encontrado}</Txt>
        <Button label="Ir para Cartões" onPress={() => router.replace('/cartoes')} />
      </Card>
    </Body>
  ) : (
    <InvoiceTop
      cardName={c.name}
      cardId={c.id}
      cardActive={c.status === 'ativo'}
      canWrite={access.canWrite}
      invoice={invoice}
      today={today}
      notice={notice}
      actionError={actionError}
      busy={busy}
      onUndo={() => setConfirmUndo(true)}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader title={S.invoiceHeader} onBack={back} right={<ContextPill label="Pessoal" />} help="fatura" />
      <ScreenList
        wide
        data={cells}
        keyExtractor={(cell) => cell.key}
        extraData={extraData}
        header={header}
        footer={invoice && showInvoice ? <InvoiceBottom cardId={c!.id} invoice={invoice} today={today} hasPrev={hasPrev} hasNext={hasNext} /> : null}
        renderItem={renderItem}
      />

      {invoice ? (
        <>
          <ConfirmDialog
            visible={confirmUndo}
            title={I.undoTitle}
            cancelLabel="Cancelar"
            confirmLabel={I.undoPayment}
            confirmTone="brand"
            busy={busy}
            onCancel={() => setConfirmUndo(false)}
            onConfirm={() => doUndo(invoice)}>
            <Txt color={colors.textSecondary}>{I.undoBody}</Txt>
          </ConfirmDialog>
          <ChoiceDialog
            visible={line !== null && !confirmDelete}
            title={S.entryMenuTitle}
            cancelLabel="Fechar"
            onCancel={() => setLine(null)}
            choices={line ? lineChoices(line, invoice) : []}>
            {line ? <MoneyTxt style={[{ fontFamily: fonts.bold }, tabular]}>{invoiceLineText(line)}</MoneyTxt> : null}
            {/* Detalhe do estorno (D-054, E1): a regra do orçamento em uma linha; nada muda no cálculo. */}
            {line?.kind === 'estorno' ? (
              <Txt variant="label" color={colors.textSecondary}>
                {T.refundBudget.rule}
              </Txt>
            ) : null}
          </ChoiceDialog>
          <ConfirmDialog
            visible={line !== null && confirmDelete}
            title={I.entryDeleteTitle}
            cancelLabel="Cancelar"
            confirmLabel={I.entryDelete}
            busy={busy}
            onCancel={() => {
              setConfirmDelete(false);
              setLine(null);
            }}
            onConfirm={() => (line ? doDeleteEntry(line) : undefined)}>
            {line ? <MoneyTxt style={[{ fontFamily: fonts.bold }, tabular]}>{invoiceLineText(line)}</MoneyTxt> : null}
            <Txt color={colors.textSecondary}>{line?.kind === 'parcela' ? S.entryDeletePurchaseBody : S.entryDeleteBody}</Txt>
          </ConfirmDialog>
        </>
      ) : null}
    </View>
  );
}

/** A faixa azul da fatura e, abaixo, o que vem antes dos lançamentos: avisos, pagamento parcial e as ações. */
function InvoiceTop({
  cardName,
  cardId,
  cardActive,
  canWrite,
  invoice,
  today,
  notice,
  actionError,
  busy,
  onUndo,
}: {
  cardName: string;
  cardId: string;
  cardActive: boolean;
  canWrite: boolean;
  invoice: Invoice;
  today: string;
  notice: string | null;
  actionError: string | null;
  busy: boolean;
  onUndo: () => void;
}) {
  const t = invoiceTexts(invoice, today);
  const heroCard = useHeroCard();
  // Vencimento em sábado, domingo ou feriado nacional (D-060 item 3): só avisa, o vencimento do cartão não muda.
  const dueNotice = invoiceDueNotice(invoice, today);
  const paid = invoice.situation === 'paga' || invoice.situation === 'paga_em_parte';
  // Só se paga fatura fechada; a aberta mostra quando poderá ser paga (t.payHint).
  const canPay = invoiceCanBePaid(invoice) && canWrite;
  const canUndo = paid && invoice.commitmentVersion !== null && canWrite;
  const calc = invoice.situation === 'paga_em_parte' ? partialPaymentCalcLink(invoice.remainingCents) : null;
  const sub = (m: string) => ({ pathname: '/cartoes/[id]/fatura/[mes]/pagar' as const, params: { id: cardId, mes: m } });
  const noteOnCard = () => router.push({ pathname: '/registro/novo', params: { tipo: 'despesa', cartao: cardId } });

  return (
    <>
      <View style={[styles.hero, heroCard?.band]}>
        <View style={[styles.heroInner, heroCard?.inner]}>
          <View style={styles.heroHead}>
            <Txt variant="title" color={colors.textOnBrand} style={{ flex: 1, fontSize: 22, lineHeight: 30 }} accessibilityRole="header" aria-level={2}>
              {t.title}
            </Txt>
            <View style={styles.statusPill}>
              <Txt variant="caption" color={colors.textOnAccent} style={{ fontFamily: fonts.bold }}>
                {t.situation}
              </Txt>
            </View>
          </View>
          <Txt variant="caption" color={colors.textOnBrandSoft}>
            {cardName}
          </Txt>
          <FitMoney cents={invoice.totalCents} color={colors.textOnBrand} />
          {t.estimated ? (
            <Txt variant="label" color={colors.textOnBrand}>
              {t.estimated}
            </Txt>
          ) : null}
          <Txt color={colors.textOnBrand} style={{ fontFamily: fonts.bold }}>
            {t.closes} · {t.due}
          </Txt>
          <Txt variant="label" color={colors.textOnBrandSoft}>
            {t.period}
          </Txt>
          {t.paid ? (
            <MoneyTxt variant="label" color={colors.textOnBrand} style={[tabular, { fontFamily: fonts.bold }]}>
              {t.paid}
            </MoneyTxt>
          ) : null}
          {t.credit ? (
            <MoneyTxt variant="label" color={colors.textOnBrand} style={tabular}>
              {t.credit}
            </MoneyTxt>
          ) : null}
        </View>
      </View>

      <Body style={styles.bodyTop}>
        <FlashBanner message={notice} />
        {actionError ? (
          <Banner tone="erro" icon={CircleAlert}>
            <Txt variant="label" color={colors.error}>
              {actionError}
            </Txt>
          </Banner>
        ) : null}

        {dueNotice ? <DueDayNotice notice={dueNotice} /> : null}

        {t.partial ? (
          <Card style={{ gap: space[2] }}>
            <MoneyTxt style={tabular}>{t.partial}</MoneyTxt>
            {calc ? (
              <LinkButton
                label={I.calcLink}
                style={styles.inlineLink}
                onPress={() => router.push({ pathname: '/calcular/[slug]', params: { slug: calc.slug, ...calc.params } })}
              />
            ) : null}
          </Card>
        ) : null}

        {t.payHint ? (
          <Txt variant="label" color={colors.textSecondary}>
            {t.payHint}
          </Txt>
        ) : null}
        {/* Revisão das telas (16/11/2026): uma ação principal por situação. Fechada, "Pagar fatura"; aberta ou futura, "Anotar compra neste
            cartão"; paga, "Desfazer pagamento". Encargos e estorno ficam como links, abaixo. */}
        <View style={{ gap: space[3] }}>
          {canPay ? <Button label={I.payInvoice} icon={Wallet} disabled={busy} onPress={() => router.push(sub(invoice.month))} /> : null}
          {canUndo ? <Button label={I.undoPayment} icon={Undo2} tone="soft" disabled={busy} onPress={onUndo} /> : null}
          {cardActive && canWrite && !paid && !canPay ? (
            <Button label={S.noteOnCard} icon={Plus} disabled={busy} onPress={noteOnCard} />
          ) : null}
          {!paid && canWrite ? (
            <View style={styles.links}>
              {cardActive && canPay ? <LinkButton label={S.noteOnCard} icon={Plus} style={styles.inlineLink} onPress={noteOnCard} /> : null}
              <LinkButton
                label={I.addCharges}
                icon={Receipt}
                disabled={busy}
                style={styles.inlineLink}
                onPress={() => router.push({ pathname: '/cartoes/[id]/fatura/[mes]/encargo', params: { id: cardId, mes: invoice.month } })}
              />
              <LinkButton
                label={I.addRefund}
                icon={RotateCcw}
                disabled={busy}
                style={styles.inlineLink}
                onPress={() => router.push({ pathname: '/cartoes/[id]/fatura/[mes]/estorno', params: { id: cardId, mes: invoice.month } })}
              />
            </View>
          ) : null}
        </View>
        {paid ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {I.paidInvoiceNote}
          </Txt>
        ) : invoice.situation === 'fechada' ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {I.closedInvoiceNote}
          </Txt>
        ) : null}
        {!paid && invoice.commitmentVersion === null ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {S.noPayable}
          </Txt>
        ) : null}
      </Body>
    </>
  );
}

/** O cartão "Lançamentos" inteiro, como sempre foi (fatura com poucos lançamentos). */
function InvoiceLinesCard({
  invoice,
  today,
  paid,
  editable,
  onLine,
}: {
  invoice: Invoice;
  today: string;
  paid: boolean;
  editable: (l: InvoiceLine) => boolean;
  onLine: (l: InvoiceLine) => void;
}) {
  const t = invoiceTexts(invoice, today);
  return (
    <Card style={{ gap: space[1] }}>
      <Txt variant="title" accessibilityRole="header" aria-level={2}>
        {S.entriesTitle}
      </Txt>
      {invoice.lines.length === 0 ? (
        <Txt variant="label" color={colors.textSecondary} style={{ paddingVertical: space[2] }}>
          {t.empty ?? CARDS_TEXT.invoiceEmpty}
        </Txt>
      ) : (
        invoice.lines.map((l, i) => (
          <LineRow
            key={l.key}
            line={l}
            last={i === invoice.lines.length - 1}
            locked={paid && l.kind !== 'parcela'}
            editable={editable(l)}
            onPress={() => onLine(l)}
          />
        ))
      )}
    </Card>
  );
}

/**
 * O que vem depois dos lançamentos: "Por categoria" (D-135), a composição do total e a ida às faturas vizinhas. "Por categoria" fica junto
 * de "Como o total é formado", as duas maneiras de ler o mesmo total, e só aparece com alguma compra e total a pagar (`invoiceCategoryBlock`).
 */
function InvoiceBottom({ cardId, invoice, today, hasPrev, hasNext }: { cardId: string; invoice: Invoice; today: string; hasPrev: boolean; hasNext: boolean }) {
  const prev = addMonths(invoice.month, -1);
  const next = addMonths(invoice.month, 1);
  const byCategory = invoiceCategoryBlock(invoice);
  return (
    <Body style={styles.bodyBottom}>
      {byCategory ? <InvoiceCategories shares={byCategory} /> : null}
      <Card style={{ gap: space[1] }}>
        <Txt variant="title" accessibilityRole="header" aria-level={2}>
          {S.compositionTitle}
        </Txt>
        <SumRow label={S.installmentsLine} cents={invoice.installmentsCents} />
        {invoice.chargesCents > 0 ? <SumRow label={S.chargesLine} cents={invoice.chargesCents} /> : null}
        {invoice.balanceCents > 0 ? <SumRow label={S.balanceLine} cents={invoice.balanceCents} /> : null}
        {invoice.refundsCents > 0 ? <SumRow label={S.refundsLine} cents={invoice.refundsCents} negative /> : null}
        {invoice.creditInCents > 0 ? <SumRow label={S.creditLine} cents={invoice.creditInCents} negative /> : null}
        <SumRow label={S.totalLine} cents={invoice.totalCents} strong last />
        <Txt variant="caption" color={colors.textSecondary} style={{ paddingTop: space[1] }}>
          {I.invoiceFormula}
        </Txt>
      </Card>

      {hasPrev || hasNext ? (
        <View style={styles.nav}>
          {hasPrev ? (
            <LinkButton
              label={`‹ ${cap(invoiceMonthLabel(prev, today))}`}
              accessibilityLabel={`Fatura anterior: ${invoiceMonthLabel(prev, today)}`}
              onPress={() => router.replace(invoiceHref(cardId, prev))}
            />
          ) : (
            <View />
          )}
          {hasNext ? (
            <LinkButton
              label={`${cap(invoiceMonthLabel(next, today))} ›`}
              accessibilityLabel={`Próxima fatura: ${invoiceMonthLabel(next, today)}`}
              onPress={() => router.replace(invoiceHref(cardId, next))}
            />
          ) : null}
        </View>
      ) : null}
    </Body>
  );
}

/**
 * "Por categoria" na fatura (D-135, item 1 do estudo de 01/12/2026): as partes de `Invoice.mix`, com o nome, o valor e o percentual do
 * total e uma barra na largura do percentual, as mesmas barras de "Por categoria" das Análises e da composição de Pago (`brandMark` sobre
 * `brandTint`, D-089 D: as barras seguem só no azul da marca), numa cor só. "Encargos do cartão" e "Sem categoria" são linhas próprias. Só
 * leitura. Leitor de tela: uma lista (na web) e cada linha com o nome "Lazer, R$ 400,00, 72,7% da fatura", que segue "Ocultar valores";
 * a barra fica oculta. Com a letra grande, o valor desce para baixo do nome.
 */
function InvoiceCategories({ shares }: { shares: readonly InvoiceCategoryShare[] }) {
  const maskLabel = useMoneyLabelMask();
  const listRole = Platform.OS === 'web' ? ({ role: 'list', 'aria-label': INVOICE_CATEGORY_TEXT.listA11y } as object) : {};
  const itemRole = Platform.OS === 'web' ? ({ role: 'listitem' } as object) : {};
  return (
    <Card style={{ gap: space[3] }}>
      <Txt variant="title" accessibilityRole="header" aria-level={2}>
        {INVOICE_CATEGORY_TEXT.title}
      </Txt>
      <View style={{ gap: space[4] }} {...listRole}>
        {shares.map((sh) => (
          <View key={sh.key} accessible accessibilityLabel={maskLabel(sh.a11yLabel)} style={{ gap: space[2] }} {...itemRole}>
            <View style={styles.barHead}>
              <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15, flexShrink: 1 }}>
                {sh.label}
              </Txt>
              <MoneyTxt variant="label" style={[{ fontFamily: fonts.bold, fontSize: 15, flexShrink: 0 }, tabular]}>
                {sh.valueText}
              </MoneyTxt>
            </View>
            <View style={styles.barTrack} testID="barra-fatura-categoria" {...decorative}>
              <View style={[styles.barFill, { width: `${sh.tenths / 10}%` }, sh.tenths === 0 && styles.barMin]} />
            </View>
          </View>
        ))}
      </View>
      <Txt variant="caption" color={colors.textSecondary}>
        {INVOICE_CATEGORY_TEXT.note}
      </Txt>
    </Card>
  );
}

/** Esconde de leitores de tela o que só desenha (o nome da linha já diz tudo). */
const decorative = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true } as const;

/** Lançamento da fatura: nome, "parcela 3 de 10" e a data da compra à esquerda; o valor à direita (estorno com "−"). */
function LineRow({ line: l, last, locked, editable, onPress }: { line: InvoiceLine; last: boolean; locked: boolean; editable: boolean; onPress: () => void }) {
  const maskLabel = useMoneyLabelMask();
  const negative = l.amountCents < 0;
  const caption =
    l.kind === 'saldo_anterior'
      ? I.automaticEntry
      : l.kind === 'credito_anterior'
        ? I.derivedCredit
        : [
            l.label,
            l.purchasedOn ? `compra em ${formatDayMonth(l.purchasedOn)}` : null,
            l.kind === 'estorno' && l.category ? l.category : null,
            l.kind === 'parcela' && l.category ? l.category : null,
          ]
            .filter(Boolean)
            .join(' · ');
  const body = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={clampLines(2)}>
          {l.description}
        </Txt>
        {caption ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {caption}
          </Txt>
        ) : null}
      </View>
      <View style={styles.amountCol}>
        {negative ? (
          <MoneyTxt variant="label" style={[styles.amount, tabular]}>{`− ${formatBRL(-l.amountCents)}`}</MoneyTxt>
        ) : (
          <Money cents={l.amountCents} variant="label" style={[styles.amount, tabular]} />
        )}
      </View>
    </>
  );
  const label = maskLabel(invoiceLineText(l));
  if (!editable || locked) {
    return (
      <View accessible accessibilityLabel={label} style={[styles.row, !last && styles.divider]}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={S.editEntryHint}
      onPress={onPress}
      style={(st) => [styles.row, !last && styles.divider, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && ui.focusRing]}>
      {body}
    </Pressable>
  );
}

function SumRow({ label, cents, negative, strong, last }: { label: string; cents: number; negative?: boolean; strong?: boolean; last?: boolean }) {
  return (
    <View style={[styles.sum, !last && styles.divider]}>
      <Txt variant="label" style={strong ? { fontFamily: fonts.bold } : undefined}>
        {label}
      </Txt>
      {negative ? (
        <MoneyTxt variant="label" style={tabular}>{`− ${formatBRL(cents)}`}</MoneyTxt>
      ) : (
        <Money cents={cents} variant="label" style={[tabular, strong ? { fontFamily: fonts.bold } : null]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.brand, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  heroInner: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: space[6], paddingTop: space[2], paddingBottom: space[6], gap: space[2] },
  heroHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  statusPill: { backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 2 },
  inlineLink: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  links: { gap: space[1] },
  // O topo e o fim são um `Body` cada um, sem o respiro entre eles: o vão de 16 px até a lista é do `cellFirst`, e o do fim é do `bodyBottom`.
  bodyTop: { paddingBottom: 0 },
  cellFirst: { marginTop: space[4] },
  bodyBottom: { paddingTop: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 52, paddingVertical: space[2] },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  amountCol: { flexShrink: 0, alignItems: 'flex-end' },
  amount: { fontFamily: fonts.bold, fontSize: 15 },
  sum: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3], minHeight: 40, paddingVertical: space[1] },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // "Por categoria" (D-135): o mesmo desenho das barras de Análises e da composição de Pago.
  barHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space[3], flexWrap: 'wrap' },
  barTrack: { height: 12, borderRadius: radius.pill, backgroundColor: colors.brandTint, overflow: 'hidden' },
  barFill: { height: 12, borderRadius: radius.pill, backgroundColor: colors.brandMark },
  // Categoria com valor, mas abaixo de 0,1%: um traço visível.
  barMin: { width: 4 },
});
