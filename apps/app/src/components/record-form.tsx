import {
  BUSINESS_TEXT,
  BUSINESS_WORDS,
  ACCOUNTS_TEXT,
  CARDS_TEXT,
  isChoosableExpenseCategory,
  cardCategories,
  contextCategories,
  COMPROVANTE_TEXT,
  DEMO_EMAIL,
  DESCRIPTION_MAX,
  MAX_RECORD_CENTS,
  parseBRL,
  ERROR_TEXT,
  FUTURE_EXPENSE_TEXT,
  NEXT_MONTH_TEXT,
  addDays,
  cardErrorText,
  cardTitle,
  charCount,
  maskDateBR,
  FIELD_ORDER,
  GOALS_TEXT,
  NOTA_FLOW_TEXT,
  NOTA_PAYMENT_TEXT,
  NOTA_TEXT,
  RECORD_TEXT,
  RETURN_TEXT,
  canReadSefazPage,
  accountForPaymentForms,
  accountsForPicker,
  centsToInput,
  chooseAccountId,
  comprovanteDraft,
  comprovanteFillPlan,
  comprovanteMemoryFor,
  comprovanteMismatch,
  counterpartMemoryId,
  dateOutsideNoteMonth,
  UNCERTAIN_TEXT,
  dayErrorText,
  dayInMonthDate,
  categorySuggestionLabel,
  descriptionAfterCategory,
  exampleReceiptQr,
  factsWithPage,
  fieldForErrorCode,
  findLookalikeRecord,
  formatBRL,
  installmentAmounts,
  installmentsNotice,
  formatDateBR,
  formatMonthBR,
  formatMonthName,
  formatMonthYearBR,
  isRepoError,
  looksLikeSavings,
  monthOf,
  keyForSend,
  newOperationKey,
  noteErrorText,
  noteFillPlan,
  noteIssuedOn,
  dropAttempts,
  recordUncertain,
  refuseKey,
  reconcileStep,
  relevantAttempts,
  spaceSnapshot,
  repeatAfterSaved,
  settleSlot,
  paidInvoiceMonths,
  parseDateBR,
  paymentChoiceFor,
  purchasePreview,
  receiptDraft,
  sefazReadErrorText,
  seriesGapForExpense,
  storeMemoryFor,
  storeMemoryId,
  suggestComprovanteDescription,
  suggestDescription,
  validateCardPurchaseDraft,
  validateRecordDraft,
  type ComprovanteDraft,
  type ComprovanteReading,
  type DraftField,
  type FieldErrors,
  type Card as CardData,
  type FinancialRecord,
  type IsoDate,
  type IsoMonth,
  type PaymentChoice,
  type PaymentForm,
  type PendingAttempt,
  type ReceiptMatch,
  type RecordDraft,
  type StoreMemory,
  type RecordInput,
  type RecordKind,
  rememberCategories,
  suggestCategory,
  nextMonthAllowed,
  recordMonth,
  RECORD_KIND_ERROR_TEXT,
  RECORD_LINK_TEXT,
  SUBCATEGORIES,
  commitmentLinkLabel,
  forgetSubcategory,
  incomeInvestmentOptions,
  kindSwitchNotice,
  linkSteps,
  linkedOptionKey,
  normalizeSubcategory,
  paymentLinkOptions,
  recordLinkErrorText,
  rememberSubcategory,
  saveErrorAfterUnlink,
  showPaymentLink,
  type PaymentLinkOption,
  RECEIVABLE_TEXT,
  RECORD_MARKS_TEXT,
  receivableErrorText,
  recordMarksOf,
  recordMarksAllowed,
  type PayerKind,
  WRITTEN_NOTE_TEXT,
  cardForHint,
  contextName as spaceName,
  formSpaceFor,
  readWrittenNote,
  writtenAsksBusiness,
  type ContextKind,
} from '@clarevo/core';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AlertCircle, Check, Info, Pencil } from 'lucide-react-native';
import { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, PixelRatio, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDiscardGuard } from '@/lib/discard-guard';
import { AccountPicker } from '@/components/account-picker';
import { SettingSwitch } from '@/components/setting-switch';
import { ConfirmDialog } from '@/components/dialog';
import { ContextPill, SubHeader } from '@/components/header';
import { MoneyTxt } from '@/components/money-text';
import { LookalikeBanner, NoteBlock, ProofBlock, type SefazState } from '@/components/receipt-block';
import { ChoiceDialog } from '@/components/choice-dialog';
import { AlreadyNotedBanner, CameraModal, PasteModal, ScanLine, ScanSheet, cameraIsAvailable } from '@/components/receipt-scan';
import { returnSession } from '@/components/retorno-acoes';
import { ChoiceGroup } from '@/components/series-parts';
import { InvestmentIncomeBlock, KindChoice, PaymentLinkBlock, SubcategoryPicker, categoryOfKind } from '@/components/record-link';
import { RecordMarksBlock } from '@/components/record-marks';
import { useSavedBefore } from '@/components/saved-before';
import { SumValues } from '@/components/sum-values';
import { CategoryPicker } from '@/components/category-picker';
import { ShortcutPill, ShortcutRow } from '@/components/form-shortcuts';
import { Segmented } from '@/components/segmented';
import { Banner, Button, Card, Chip, LinkButton, Screen, TextField, Txt, styles as ui } from '@/components/ui';
import { UnsavedChangesText } from '@/components/context-text';
import { announceOnIOS } from '@/lib/a11y';
import { cardHref, invoiceHref } from '@/lib/cards';
import { getPrefs, loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { flash } from '@/lib/flash';
import { guardedWrite } from '@/lib/guarded-write';
import { totalChange } from '@/lib/highlight';
import { KEYBOARD_BEHAVIOR } from '@/lib/keyboard';
import { useOnceHint } from '@/lib/once-hint';
import { cameraWasUsed, markCameraUsed, payeeMemoryOf, rememberPayee, rememberStore, storeMemoryOf } from '@/lib/note-prefs';
import { comprovanteHandoff } from '@/lib/comprovante-handoff';
import { draftHandoff } from '@/lib/draft-handoff';
import { pickAndReadComprovanteImage, pickAndReadComprovantePdf } from '@/lib/comprovante-read';
import { OCR_AVAILABLE } from '@/lib/ocr';
import { pickAndReadNotePdf, readNoteCode, type NoteReading } from '@/lib/receipt-read';
import { receiptLinks, openOfficialUrl } from '@/lib/receipt-link';
import { readSefazOnDevice, sefazReadAvailable } from '@/lib/sefaz-fetch';
import {
  useAccounts,
  useAddCardPurchase,
  useAttemptSlot,
  useBudgetWatch,
  useCardInvoices,
  useCardOperationKey,
  useCards,
  useCommitment,
  useCommitments,
  useCreateRecord,
  useInvestments,
  useRecordLinks,
  useReceiptMatch,
  useRecordsNear,
  useReturnReview,
  useUpdateRecord,
  withNotice,
  type WorkSpace,
} from '@/state/data';
import { useBusiness } from '@/state/business';
import type { FormSpaceControl } from '@/state/form-space';
import { FormSpaceBanners } from '@/components/form-space-parts';
import { useRepo, useSession } from '@/state/session';
import { colors, fonts, space, tabular } from '@/theme/tokens';

type Mode = { type: 'novo'; kind: RecordKind } | { type: 'editar'; record: FinancialRecord };

/** "Escreva como no Telegram" (D-135): o texto é curto, uma anotação por vez. */
const WRITTEN_NOTE_MAX = 200;

/**
 * O preenchimento do formulário (D-107): o rascunho de sempre, o tipo (que muda só ao editar), a subcategoria (uma da lista ou "Outra",
 * com o texto em `subcategory`), o rendimento de investimento (no recebimento) e a conta a pagar ou fatura que o gasto pagou (a chave da
 * opção de "O que este gasto pagou?"; null = "Nenhuma destas"). Tudo junto, para "sair sem salvar" conferir o que mudou.
 */
type FormDraft = RecordDraft & {
  kind: RecordKind;
  subcategory: string | null;
  subOther: boolean;
  incomeOn: boolean;
  investmentId: string | null;
  linkKey: string | null;
  /** Marcas da entrada do negócio (D-122), em "Mais detalhes": nota fiscal e quem pagou (null = não marcado). */
  hasInvoice: boolean | null;
  payerKind: PayerKind | null;
};

/** Valores dos campos que a leitura de uma nota preencheu (ou o que havia antes), para desfazer sem perder o que a pessoa digitou. */
interface NoteFields {
  description: string;
  amountText: string;
  dateText: string;
  category: string | null;
}

/** A nota lida (só em memória): a leitura com a chave e o endereço, a data que a nota informa e o estado da página da Sefaz. */
interface NoteState {
  reading: Extract<NoteReading, { ok: true }>;
  issuedOn: IsoDate | null;
  filled: NoteFields;
  before: NoteFields;
  legend: string | null;
  /** O que a mesma loja já teve neste aparelho (descrição e categoria), lido na leitura nova. */
  lastTime: StoreMemory | null;
  storeId: string | null;
  sefaz: SefazState;
  sefazMessage: string | null;
  /** "Como você pagou?" que a nota escolheu (D-042); null quando ela não escolheu (sem forma, mais de uma ou "outra forma"). */
  paySet: PaymentChoice;
  /** "Como você pagou?" antes de a primeira nota escolher, para "Desfazer leitura". */
  payBefore: { payWith: 'dinheiro' | 'cartao'; chosenCardId: string | null };
  /** Conta que a forma de pagamento da nota escolheu (D-043); null quando ela não escolheu. */
  accountSet: string | null;
  /** A conta antes de a primeira nota escolher, para "Desfazer leitura". */
  accountBefore: string;
}

/**
 * O comprovante de Pix ou de pagamento lido (D-051), só em memória: o que ele disse (já sem documento, chave nem códigos), o que a
 * leitura preencheu e o que havia antes (para "Desfazer leitura"), a lembrança por nome e, quando a leitura trocou "Como você pagou?"
 * (Pix nunca é cartão de crédito), o que havia antes. `mismatch`: o comprovante é do outro tipo e nada foi preenchido.
 */
interface ProofState {
  reading: ComprovanteReading;
  draft: ComprovanteDraft;
  mismatch: { text: string; action: string } | null;
  filled: NoteFields;
  before: NoteFields;
  legend: string | null;
  placeholder: string;
  payeeId: string | null;
  payBefore: { payWith: 'dinheiro' | 'cartao'; chosenCardId: string | null };
  paySet: boolean;
}

/** Mês fechado vindo da revisão dos últimos meses (?mes=AAAA-MM). */
const ISO_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const COPY = {
  despesa: {
    newTitle: 'Anotar gasto',
    editTitle: 'Editar gasto',
    situation: 'Gasto já pago',
    dateLabel: 'Data do pagamento',
    save: 'Salvar gasto',
  },
  receita: {
    newTitle: 'Registrar recebimento',
    editTitle: 'Editar recebimento',
    situation: 'Recebimento já realizado',
    dateLabel: 'Data do recebimento',
    save: 'Salvar recebimento',
  },
} as const;

/** No espaço Negócio, entradas e saídas (auditoria de 18/11/2026: um vocabulário por espaço). */
const BUSINESS_COPY = {
  despesa: { newTitle: BUSINESS_WORDS.addOut, editTitle: BUSINESS_WORDS.editOut, situation: BUSINESS_WORDS.outDone, dateLabel: BUSINESS_WORDS.outDate, save: BUSINESS_WORDS.saveOut },
  receita: { newTitle: BUSINESS_WORDS.addIn, editTitle: BUSINESS_WORDS.editIn, situation: BUSINESS_WORDS.inDone, dateLabel: BUSINESS_WORDS.inDate, save: BUSINESS_WORDS.saveIn },
} as const;

/**
 * Formulário único de criar e editar (CL C002, C003, C005).
 * Modo "Dia" (D-030, revisão dos últimos meses): /registro/novo?tipo=…&mes=AAAA-MM&origem=retomar abre com um mês
 * fechado já escolhido; o campo de data vira "Dia" ("/06/2026"), com "Usar outra data", e o rodapé ganha "Salvar e
 * anotar outro" (limpa descrição, valor e categoria; mantém tipo, conta e mês) e "Salvar" (volta à revisão).
 * `spaceControl` (D-133, 30/11/2026): num registro novo, fora do modo "Dia", a pílula "Salvando em ..." troca o espaço do formulário.
 */
export function RecordForm({ mode, space: personal, spaceControl }: { mode: Mode; space: WorkSpace; spaceControl?: FormSpaceControl }) {
  const { today, user, auth } = useSession();
  const params = useLocalSearchParams<{ mes?: string; origem?: string; cartao?: string; categoria?: string }>();
  /** Mês fechado do modo "Dia" (só ao criar); null no formulário comum. */
  const dayMonth: IsoMonth | null =
    mode.type === 'novo' && typeof params.mes === 'string' && ISO_MONTH.test(params.mes) && params.mes < monthOf(today) ? params.mes : null;
  const fromReview = dayMonth !== null && params.origem === 'retomar';
  const repo = useRepo();
  const insets = useSafeAreaInsets();
  const create = useCreateRecord();
  const update = useUpdateRecord();
  const qc = useQueryClient();
  // Aviso dentro do app (D-041): se o gasto fez a categoria chegar a 80% ou passar do orçamento do mês, a mensagem de sucesso ganha uma linha.
  const budgetWatch = useBudgetWatch();

  /** O tipo com que o formulário abriu; ao editar, a pessoa pode trocar (draft.kind, D-107). */
  const baseKind = mode.type === 'novo' ? mode.kind : mode.record.kind;
  const contextId = mode.type === 'novo' ? personal.contextId : mode.record.contextId;

  // Como você pagou? (D-037): só em gasto novo, fora do modo "Dia". Dinheiro, débito ou Pix é o jeito de sempre; cartão de
  // crédito anota a compra na fatura (ela só entra em Pago quando a fatura for paga).
  const cardMode = mode.type === 'novo' && baseKind === 'despesa' && dayMonth === null;
  const cards = useCards(cardMode ? contextId : undefined);
  const activeCards = (cards.data ?? []).filter((c) => c.status === 'ativo');
  const userId = user?.id;
  const persistPrefs = auth.mode !== 'demo';
  const prefs = useDevicePrefs(userId);
  const addPurchase = useAddCardPurchase();
  const cardKeys = useCardOperationKey(mode.type === 'novo' ? 'registro:compra-no-cartao' : undefined);
  const [payWith, setPayWith] = useState<'dinheiro' | 'cartao'>('dinheiro');
  const [chosenCardId, setChosenCardId] = useState<string | null>(null);
  const [installmentsText, setInstallmentsText] = useState('1');
  const [installmentsError, setInstallmentsError] = useState<string | undefined>();
  const [cardError, setCardError] = useState<string | undefined>();
  /** A pessoa já escolheu a forma de pagamento: a escolha lembrada só vale até aí. */
  const paymentTouched = useRef(false);
  /** A pessoa já escolheu a conta (D-043): nem a última conta usada nem a conta da nota a trocam depois disso. */
  const accountPickedRef = useRef(false);
  const [accountPicked, setAccountPicked] = useState(false);
  const allAccounts = useAccounts(contextId);
  /** A pessoa mexeu em "Como você pagou?" depois de a nota escolher: uma leitura nova da página da Sefaz não troca a escolha dela. */
  const [payPicked, setPayPicked] = useState(false);
  const payPickedRef = useRef(false);
  const payRef = useRef<{ payWith: 'dinheiro' | 'cartao'; chosenCardId: string | null }>({ payWith: 'dinheiro', chosenCardId: null });
  /** Cartões ativos no momento de "Cadastrar cartão": o que aparecer depois vem escolhido ao voltar. */
  const registering = useRef<string[] | null>(null);
  const selectedCard: CardData | null =
    payWith === 'cartao' ? (activeCards.find((c) => c.id === chosenCardId) ?? (activeCards.length === 1 ? activeCards[0]! : null)) : null;
  const cardPurchase = cardMode && payWith === 'cartao';
  // D-140 (princípio 5 do estudo docs/54): "Compra no cartão não entra em Pago agora..." só nas primeiras vezes em que a compra no cartão
  // aparece com um cartão para escolher (no formulário e no aviso depois de salvar); depois, a fatura e o Resumo já mostram isso.
  const cardNoteFirstTimes = useOnceHint('compra-no-cartao', cardPurchase && activeCards.length > 0);

  // Escanear nota fiscal (D-038): só em gasto novo, fora do modo "Dia" (mesma regra de "Como você pagou?").
  const scanMode = cardMode;
  // Ler comprovante de Pix ou de pagamento (D-051): em gasto novo (pela folha de "Escanear nota fiscal") e em recebimento novo (pela
  // linha própria), também fora do modo "Dia".
  const proofMode = mode.type === 'novo' && dayMonth === null;
  const [note, setNote] = useState<NoteState | null>(null);
  const noteRef = useRef<NoteState | null>(null);
  const [proof, setProof] = useState<ProofState | null>(null);
  const proofRef = useRef<ProofState | null>(null);
  /** Qual leitura de PDF está em andamento (decide o texto "Lendo ... aqui no aparelho"). */
  const [readingWhat, setReadingWhat] = useState<'nota' | 'comprovante' | 'imagem'>('nota');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteMessage, setPasteMessage] = useState<string | null>(null);
  const [pasteBoleto, setPasteBoleto] = useState(false);
  const [reading, setReading] = useState(false);
  const readingRef = useRef(false);
  const readSeq = useRef(0);
  // Ao sair da tela, o número da leitura muda e `unmounted` passa a valer: o que a leitura em andamento ainda devolver é ignorado
  // (nenhum setState depois de sair).
  const unmounted = useRef(false);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      readSeq.current++;
    };
  }, []);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [cameraOk, setCameraOk] = useState(false);
  const [cameraUsed, setCameraUsed] = useState(false);
  /** Aviso de nota repetida vindo do banco (duas pessoas ou dois aparelhos ao mesmo tempo): mesma tela do aviso comum. */
  const [forcedMatch, setForcedMatch] = useState<ReceiptMatch | null>(null);
  const receiptMatch = useReceiptMatch(scanMode && note ? contextId : undefined, note?.reading.draft.receiptKey);
  const match: ReceiptMatch | null = note ? (forcedMatch ?? receiptMatch.data ?? null) : null;

  const [initial, setInitial] = useState<FormDraft>(() =>
      mode.type === 'novo'
        ? {
            accountId: chooseAccountId(personal.accounts),
            amountText: '',
            description: '',
            // D-140 (princípio 8 do estudo docs/54): aberto a partir de uma categoria ("Para onde foi o dinheiro", orçamento), já vem com ela.
            category:
              typeof params.categoria === 'string' && contextCategories(personal.contextKind, mode.kind).includes(params.categoria) ? params.categoria : null,
            dateText: formatDateBR(today),
            // "Este valor é do mês seguinte" (D-089 A): só no recebimento.
            ...(mode.kind === 'receita' ? { nextMonth: false } : {}),
            kind: mode.kind,
            subcategory: null,
            subOther: false,
            incomeOn: false,
            investmentId: null,
            linkKey: null,
            hasInvoice: null,
            payerKind: null,
          }
        : {
            accountId: mode.record.accountId,
            amountText: centsToInput(mode.record.amountCents),
            description: mode.record.description,
            category: mode.record.category,
            dateText: formatDateBR(mode.record.occurredOn),
            ...(mode.record.kind === 'receita' ? { nextMonth: mode.record.nextMonth === true } : {}),
            kind: mode.record.kind,
            subcategory: mode.record.subcategory ?? null,
            // Uma subcategoria fora das sugestões da categoria abre em "Outra", com o texto.
            subOther:
              (mode.record.subcategory ?? null) !== null && !(SUBCATEGORIES[mode.record.category ?? ''] ?? []).includes(mode.record.subcategory!),
            incomeOn: (mode.record.investmentId ?? null) !== null,
            investmentId: mode.record.investmentId ?? null,
            linkKey: linkedOptionKey(mode.record),
            hasInvoice: recordMarksOf(mode.record).hasInvoice,
            payerKind: recordMarksOf(mode.record).payerKind,
          },
  );
  const [dayMode, setDayMode] = useState(dayMonth !== null);
  const [dayText, setDayText] = useState('');
  const [initialDay, setInitialDay] = useState('');
  /** "Anotado: Salário, R$ 6.000,00 em 01/06/2026." depois de "Salvar e anotar outro". */
  const [noted, setNoted] = useState<string | null>(null);

  const [draft, setDraft] = useState<FormDraft>(initial);
  const draftRef = useRef<FormDraft>(draft);
  // O tipo de agora (ao editar, a pessoa pode trocar) e os textos dele.
  const kind = draft.kind;
  const copy = personal.contextKind === 'negocio' ? BUSINESS_COPY[kind] : COPY[kind];
  const [subError, setSubError] = useState<string | undefined>();
  const [incomeError, setIncomeError] = useState<string | undefined>();
  const [editingSubs, setEditingSubs] = useState(false);
  const subRef = useRef<TextInput>(null);
  const links = useRecordLinks();
  /** Chave de cada passo de ligar ou desligar, guardada entre tentativas com o mesmo conteúdo (a repetição não duplica). */
  const linkKeys = useRef(new Map<string, string>());
  const linkKeyFor = (content: string) => {
    const found = linkKeys.current.get(content);
    if (found) return found;
    const key = newOperationKey();
    linkKeys.current.set(content, key);
    return key;
  };
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState<FinancialRecord | null>(null);
  const [baseVersion, setBaseVersion] = useState(mode.type === 'editar' ? mode.record.version : 0);
  const [busy, setBusy] = useState(false);
  const [leaveTo, setLeaveTo] = useState<null | (() => void)>(null);
  const [confirmDiscard, setConfirmDiscard] = useState<null | (() => void)>(null);

  // A chave do envio e as tentativas com resultado incerto (falha de rede), da mais antiga para a mais recente. Num registro novo,
  // ficam na memória do app (CL-03 e CL-19): sair do formulário e anotar de novo confere a tentativa anterior e reusa a chave.
  const attempts = useAttemptSlot(mode.type === 'novo' ? `registro:novo:${kind}` : undefined);
  const refs = {
    description: useRef<TextInput>(null),
    amountText: useRef<TextInput>(null),
    dateText: useRef<TextInput>(null),
    accountId: useRef<TextInput>(null),
  } satisfies Record<DraftField, React.RefObject<TextInput | null>>;
  const installmentsRef = useRef<TextInput>(null);
  const registerCardRef = useRef<View>(null);

  useEffect(() => {
    // Também no editar (D-086): a sugestão e a memória de categorias dependem das preferências já lidas.
    if (userId) loadPrefs(userId, persistPrefs);
  }, [userId, persistPrefs, cardMode, mode.type]);

  // Conta que vem marcada (D-043): a principal ou, se ainda existir e estiver ativa, a última usada neste aparelho. Só até a pessoa
  // escolher; a conta de um registro que se edita nunca muda sozinha.
  const lastAccount = prefs?.lastAccount ?? null;
  useEffect(() => {
    if (mode.type !== 'novo' || accountPickedRef.current || noteRef.current?.accountSet) return;
    const wanted = chooseAccountId(personal.accounts, lastAccount);
    if (!wanted || wanted === draftRef.current.accountId) return;
    setInitial((i) => ({ ...i, accountId: wanted }));
    setDraft((d) => ({ ...d, accountId: wanted }));
  }, [lastAccount]); // eslint-disable-line react-hooks/exhaustive-deps

  // As leituras assíncronas (página da Sefaz, memória da loja) trabalham com o preenchimento e a nota de agora.
  useEffect(() => {
    draftRef.current = draft;
    noteRef.current = note;
    proofRef.current = proof;
    payPickedRef.current = payPicked;
    payRef.current = { payWith, chosenCardId };
  });

  // Câmera: existe? Já foi usada neste aparelho (então o toque abre a câmera direto)?
  useEffect(() => {
    if (!scanMode) return;
    let alive = true;
    cameraIsAvailable().then((ok) => alive && setCameraOk(ok));
    if (userId) cameraWasUsed(userId, persistPrefs).then((used) => alive && setCameraUsed(used));
    return () => {
      alive = false;
    };
  }, [scanMode, userId, persistPrefs]);

  // Forma de pagamento: o cartão pedido pelo endereço (?cartao=) ou a última escolha deste aparelho, se ainda existir.
  const wantedCard = typeof params.cartao === 'string' ? params.cartao : prefs?.lastPayment && prefs.lastPayment !== 'dinheiro' ? prefs.lastPayment : null;
  const wantedActive = wantedCard !== null && activeCards.some((c) => c.id === wantedCard);
  useEffect(() => {
    if (!cardMode || paymentTouched.current || !cards.isSuccess) return;
    if (wantedActive) {
      setPayWith('cartao');
      setChosenCardId(wantedCard);
    }
  }, [cardMode, cards.isSuccess, wantedActive, wantedCard]);

  // Voltou de "Cadastrar cartão": o cartão novo já vem escolhido.
  const activeIds = activeCards.map((c) => c.id).join(',');
  useEffect(() => {
    const before = registering.current;
    if (!before) return;
    const created = activeCards.find((c) => !before.includes(c.id));
    if (created) {
      registering.current = null;
      paymentTouched.current = true;
      setPayWith('cartao');
      setChosenCardId(created.id);
    }
  }, [activeIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Escreva como no Telegram" (D-135, item 8): o texto escrito, só num registro novo e fora do modo "Dia" (a revisão dos últimos meses tem
  // o campo "Dia" do mês fechado). Fica só na tela; nunca é guardado.
  const writtenMode = mode.type === 'novo' && dayMonth === null;
  const [written, setWritten] = useState('');
  /** O campo de escrever fica recolhido no atalho "Escrever uma frase" até a pessoa abrir (D-139). */
  const [writtenOpen, setWrittenOpen] = useState(false);
  const writtenRef = useRef<TextInput>(null);
  /** O que aconteceu no último "Preencher": preenchido (o aviso usa o nome do botão de agora) ou a dica para o texto que não preencheu. */
  const [writtenResult, setWrittenResult] = useState<{ type: 'preenchido'; space: string | null; switched?: boolean } | { type: 'dica'; text: string } | null>(null);
  /**
   * O que o texto preencheu e ainda espera: a categoria e o cartão são do espaço (a pílula pode estar passando o formulário para o negócio)
   * e o cartão escolhido pelo nome espera os cartões chegarem.
   */
  const writtenPending = useRef<{ space: ContextKind; category: string | null; setCategory: boolean; cardHint: string | null | undefined } | null>(null);
  /** A categoria que o último "Preencher" deixou (undefined: nenhum ainda), para o texto seguinte sem categoria não apagar a da pessoa. */
  const writtenCategory = useRef<string | null | undefined>(undefined);
  /** A forma de pagamento veio de um "Preencher" (D-135): só essa um texto sem "cartão" volta para dinheiro. A do cartão de onde a
   * pessoa veio (`?cartao=`) e a que ela escolheu ficam (revisão independente da D-135). */
  const writtenPay = useRef(false);
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initial) ||
    (dayMode && dayText !== initialDay) ||
    installmentsText !== '1' ||
    note !== null ||
    proof !== null ||
    (writtenMode && written.trim() !== '');
  const day = dayMode && dayMonth ? dayInMonthDate(dayMonth, dayText) : null;
  const contextName = personal.contextName;
  // As categorias do espaço (D-113): as do negócio no negócio, as de sempre no Pessoal e na Família.
  const business = personal.contextKind === 'negocio';
  // As marcas da entrada (D-122): só na entrada da operação do negócio (Vendas, Serviços e Outras entradas), nunca num lado ligado.
  const marksAllowed =
    business && recordMarksAllowed({ kind, category: draft.category, pairedRecordId: mode.type === 'editar' ? (mode.record.pairedRecordId ?? null) : null });
  // Na compra no cartão (D-121), sem "Parcela de empréstimo" e "Equipamento": a fatura paga entra em Saiu, na operação.
  const categoryList = cardPurchase ? cardCategories(contextCategories(personal.contextKind, kind)) : contextCategories(personal.contextKind, kind);
  // As leituras que terminam depois (PDF, print, a página da Sefaz, a memória da loja) usam as categorias e as contas do espaço de agora, e
  // não as do desenho em que começaram (D-133): trocar o espaço pela pílula no meio de uma leitura não traz "Mercado" nem a Carteira do
  // Pessoal para o negócio. Valor, data e descrição, que não são de espaço nenhum, entram como sempre.
  const spaceNow = useRef({ categories: categoryList, accounts: personal.accounts });
  spaceNow.current = { categories: categoryList, accounts: personal.accounts };
  // Ao passar para o cartão, uma dessas duas já escolhida volta para "Sem categoria".
  useEffect(() => {
    if (cardPurchase && draftRef.current.category !== null && !categoryList.includes(draftRef.current.category)) setDraft((d) => ({ ...d, category: null }));
  }, [cardPurchase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Outro espaço pela pílula (D-133, 30/11/2026): o que foi digitado fica (descrição, valor, data, o tipo e a nota ou o comprovante lido);
  // o que é do espaço muda. A conta volta à principal do espaço novo (ou à última usada nele), a categoria que não existe ali volta para
  // "Sem categoria" (e a subcategoria sai junto), o cartão é escolhido de novo entre os do espaço, e saem o rendimento de investimento (só
  // do Pessoal), a conta a pagar ligada (as do outro espaço) e as marcas da entrada (só do negócio) quando não valem no espaço novo.
  const shownContext = useRef(personal.contextId);
  useEffect(() => {
    if (mode.type !== 'novo' || shownContext.current === personal.contextId) return;
    shownContext.current = personal.contextId;
    const accountId = chooseAccountId(personal.accounts, lastAccount);
    accountPickedRef.current = false;
    setAccountPicked(false);
    const inPersonal = personal.contextKind === 'pessoal';
    const inBusiness = personal.contextKind === 'negocio';
    // A categoria que veio do caminho (`?categoria=`, D-140) sai do ponto de partida junto com a do rascunho quando o espaço novo não a
    // tem: trocar de espaço sem digitar nada não deixa o formulário "preenchido".
    setInitial((i) => ({ ...i, accountId, category: i.category !== null && categoryList.includes(i.category) ? i.category : null }));
    const d = draftRef.current;
    const next: FormDraft = {
      ...d,
      accountId,
      category: d.category !== null && categoryList.includes(d.category) ? d.category : null,
      incomeOn: inPersonal ? d.incomeOn : false,
      investmentId: inPersonal ? d.investmentId : null,
      linkKey: null,
      hasInvoice: inBusiness ? d.hasInvoice : null,
      payerKind: inBusiness ? d.payerKind : null,
    };
    draftRef.current = next;
    setDraft(next);
    setChosenCardId(null);
    payRef.current = { ...payRef.current, chosenCardId: null };
    setNote((n) => (n ? { ...n, accountSet: null, accountBefore: accountId } : n));
    setForcedMatch(null);
    setErrors((e) => ({ ...e, accountId: undefined, category: undefined }));
    setCardError(undefined);
    setIncomeError(undefined);
    setBanner(null);
  }, [personal.contextId]); // eslint-disable-line react-hooks/exhaustive-deps
  // A pílula troca o espaço só num registro novo e fora do modo "Dia" (a revisão dos últimos meses é do Pessoal). Enquanto salva e enquanto
  // uma tentativa com resultado incerto (do registro ou da compra no cartão) não foi conferida, a pílula não troca: o que a falha de
  // conexão pode ter gravado é do espaço de agora.
  const pillControl = mode.type === 'novo' && dayMonth === null ? spaceControl : undefined;
  const pillLocked = busy || relevantAttempts(attempts).length > 0 || cardKeys.hasPending();
  /** O espaço do formulário nos endereços dos outros formulários abertos daqui (o que foi digitado vai junto para o mesmo espaço). */
  const spaceParam = { espaco: personal.contextKind };

  // Sair com alterações não salvas pede confirmação (voltar, gesto, botão do sistema e, na web, o "voltar" do navegador e fechar a aba).
  useDiscardGuard(dirty && !leaveTo, (go) => setConfirmDiscard(() => go));

  useEffect(() => {
    if (leaveTo) leaveTo();
  }, [leaveTo]);

  const leave = (fn: () => void) => setLeaveTo(() => fn);
  // Aberto por atalho ou endereço recarregado, o formulário pode ser a única tela da pilha: volta ao registro ou ao Resumo.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(mode.type === 'editar' ? `/registro/${mode.record.id}` : '/'));

  // "Este gasto já tinha sido salvo. Anotar outro igual?" (CL-03 e CL-19): uma tentativa de visita anterior achada gravada não conclui
  // sozinha. O aviso sai da tela quando o preenchimento muda, porque já não fala do que está nos campos.
  const watchKey = JSON.stringify([draft, dayText, installmentsText, payWith, chosenCardId]);
  const savedBeforeRecord = useSavedBefore<{ id: string; attempt: PendingAttempt; another: boolean }>(
    kind === 'despesa' ? 'gasto' : 'recebimento',
    watchKey,
    {
      onView: (saved) => {
        settleSlot(attempts);
        leave(() => router.replace(`/registro/${saved.id}`));
      },
      onAnother: (saved) => {
        repeatAfterSaved(attempts, saved.attempt);
        submit(undefined, saved.another);
      },
    },
    busy,
  );
  /** Abre a fatura da compra já gravada (a fatura real vem do lançamento) ou, sem ela, o cartão. */
  const openSavedPurchase = async (cardId: string, entryId: string | null) => {
    let invoiceMonth: IsoMonth | null = null;
    if (entryId) {
      try {
        invoiceMonth = (await repo.getCardEntry(entryId))?.invoiceMonth ?? null;
      } catch {
        invoiceMonth = null;
      }
    }
    leave(() => router.replace(invoiceMonth ? invoiceHref(cardId, invoiceMonth) : cardHref(cardId)));
  };
  const savedBeforeCard = useSavedBefore<{ key: string; snapshot: string; cardId: string; entryId: string | null }>(
    'compra',
    watchKey,
    {
      onView: (saved) => {
        cardKeys.settled();
        openSavedPurchase(saved.cardId, saved.entryId);
      },
      onAnother: (saved) => {
        cardKeys.release(saved);
        submitCard();
      },
    },
    busy,
  );

  const set = <K extends keyof FormDraft>(k: K, v: FormDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const focusFirst = (errs: FieldErrors) => {
    const first = FIELD_ORDER.find((f) => errs[f]);
    if (first) refs[first].current?.focus();
  };


  // ---------------------------------------------------------------------------------------------------------------------------
  // Escanear nota fiscal (D-038). A leitura só preenche o formulário; nada é gravado sem "Salvar". A chave de 44 caracteres e o
  // endereço do QR ficam só em memória (state `note`); o registro leva apenas o resumo da chave.
  // ---------------------------------------------------------------------------------------------------------------------------

  const onScan = async () => {
    if (readingRef.current) return;
    setScanMessage(null);
    if (cameraOk && cameraUsed) {
      setCameraOpen(true);
      return;
    }
    setSheetOpen(true);
  };

  /** iOS não apresenta uma tela (câmera, seletor de arquivos) enquanto o diálogo anterior ainda está saindo: espera um instante. */
  const afterModal = (fn: () => void) => (Platform.OS === 'ios' ? setTimeout(fn, 450) : fn());

  const chooseScan = (option: 'camera' | 'pdf' | 'colar' | 'comprovante') => {
    setSheetOpen(false);
    if (option === 'camera') afterModal(() => setCameraOpen(true));
    else if (option === 'pdf') afterModal(choosePdf);
    else if (option === 'comprovante') afterModal(chooseProof);
    else afterModal(openPaste);
  };

  const openPaste = () => {
    setCameraOpen(false);
    setPasteMessage(null);
    setPasteBoleto(false);
    setPasteOpen(true);
  };

  const choosePdf = async () => {
    setCameraOpen(false);
    setPasteOpen(false);
    setScanMessage(null);
    // Número da leitura: "Desfazer leitura" ou sair da tela (a saída muda o número ao desmontar) invalida a que está em andamento, e o
    // resultado dela é ignorado.
    const token = ++readSeq.current;
    readingRef.current = true;
    setReadingWhat('nota');
    setReading(true);
    try {
      const r = await pickAndReadNotePdf(today);
      if (token !== readSeq.current) return;
      if (r.ok) await applyNote(r);
      else if (!r.cancelled) setScanMessage(r.message);
    } finally {
      if (token === readSeq.current) {
        readingRef.current = false;
        setReading(false);
      }
    }
  };

  /**
   * Comprovante de Pix ou de pagamento em PDF (D-051): abre o seletor de arquivos e lê o escolhido no aparelho. A direção da tela
   * (gasto: o dinheiro saiu; recebimento: entrou) só vale quando o comprovante não diz.
   */
  const chooseProofPdf = async (source: 'arquivo' | 'galeria' | 'camera' = 'arquivo') => {
    if (readingRef.current) return;
    setProofChoice(false);
    setCameraOpen(false);
    setPasteOpen(false);
    setScanMessage(null);
    const token = ++readSeq.current;
    readingRef.current = true;
    setReadingWhat('comprovante');
    setReading(true);
    try {
      // Print ou foto (D-078 B): a leitura de imagem é mais lenta e ganha o aviso próprio.
      const direction = kind === 'despesa' ? 'saida' : 'entrada';
      const r =
        source === 'arquivo'
          ? await pickAndReadComprovantePdf(direction, today, () => setReadingWhat('imagem'))
          : await pickAndReadComprovanteImage(source, direction, today, () => setReadingWhat('imagem'));
      if (token !== readSeq.current) return;
      if (r.ok) await applyProof(r.reading);
      else if (!r.cancelled) setScanMessage(r.message);
    } finally {
      if (token === readSeq.current) {
        readingRef.current = false;
        setReading(false);
      }
    }
  };

  /**
   * "Ler comprovante": no app de celular com leitor de texto (D-078 B), a pessoa escolhe PDF, print ou foto da galeria, ou tirar uma
   * foto; na web, o seletor de arquivos já aceita PDF e imagem.
   */
  const [proofChoice, setProofChoice] = useState(false);
  const chooseProof = () => {
    if (Platform.OS !== 'web' && OCR_AVAILABLE) {
      setScanMessage(null);
      setProofChoice(true);
    } else void chooseProofPdf('arquivo');
  };

  /** Texto lido pela câmera: devolve o erro (a câmera continua procurando) ou null quando a nota foi aceita. */
  const onCameraCode = (data: string): string | null => {
    const r = readNoteCode(data, today);
    if (r.ok) {
      setCameraOpen(false);
      if (userId) {
        markCameraUsed(userId, persistPrefs);
        setCameraUsed(true);
      }
      applyNote(r);
      return null;
    }
    return r.boleto || r.message !== noteErrorText('codigo_nao_reconhecido') ? r.message : NOTA_FLOW_TEXT.notReceiptKeepLooking;
  };

  const submitPaste = (text: string) => {
    const r = readNoteCode(text, today);
    if (r.ok) {
      setPasteOpen(false);
      applyNote(r);
      return;
    }
    setPasteMessage(r.message);
    setPasteBoleto(r.boleto);
  };

  const readExample = () => {
    const r = readNoteCode(exampleReceiptQr(monthOf(today)), today);
    if (r.ok) {
      setPasteOpen(false);
      applyNote(r);
    }
  };

  /**
   * Coloca a nota no formulário. Nota nova substitui o que a leitura anterior preencheu (e o que a pessoa digitou no lugar fica);
   * `refine` (a página da Sefaz chegou depois) só completa o que ainda está vazio ou como a leitura deixou.
   */
  const applyNote = async (r: Extract<NoteReading, { ok: true }>, refine = false) => {
    const prev = noteRef.current;
    // Um comprovante lido antes sai de cena: o que ele preencheu é substituído como se fosse de uma nota anterior.
    const prevProof = refine ? null : proofRef.current;
    const d = r.draft;
    const issuedOn = noteIssuedOn(r.facts, d, today);
    const plan = noteFillPlan(d);
    const storeId = storeMemoryId(r.facts.key);
    // A memória da loja é lida só na leitura nova; a complementação pela página da Sefaz mantém a que já valia.
    const lastTime = refine ? (prev?.lastTime ?? null) : storeId && userId ? await storeMemoryOf(userId, storeId, persistPrefs) : null;
    if (unmounted.current) return;
    const sug = suggestDescription({ issuerName: d.issuerName, lastTime });
    const prevFilled = prev?.filled ?? prevProof?.filled ?? null;
    const cur = draftRef.current;
    const before: NoteFields = prev
      ? prev.before
      : prevProof
        ? prevProof.before
        : { description: cur.description, amountText: cur.amountText, dateText: cur.dateText, category: cur.category };
    // Valor e data: a nota prevalece numa leitura nova; numa complementação, só onde a pessoa não mexeu.
    const mine = (value: string, auto: string | undefined) => value === '' || value === auto;
    const next = { ...cur };
    if (plan.amountText !== null) {
      if (!refine || mine(cur.amountText, prevFilled?.amountText)) next.amountText = plan.amountText;
    } else if (prevFilled && cur.amountText === prevFilled.amountText) next.amountText = '';
    // Complementação: só troca a data que a própria leitura preencheu (inclusive o "hoje" que ela supôs) ou que está vazia; uma data que a pessoa digitou, mesmo igual a hoje, fica.
    if (!refine || mine(cur.dateText, prevFilled?.dateText)) next.dateText = plan.dateText;
    // Descrição e categoria: só onde a pessoa não digitou.
    // O que a loja já teve neste aparelho vale mais do que o nome lido da página (a leitura da página não troca a descrição repetida).
    if (!(refine && lastTime !== null)) {
      if (sug.description !== '' && (cur.description.trim() === '' || cur.description === prevFilled?.description)) next.description = sug.description;
      else if (sug.description === '' && prevFilled && cur.description === prevFilled.description) next.description = '';
    }
    // A categoria sugerida pela nota só entra se for do espaço de agora (D-113: no negócio, "Mercado" não existe).
    if (sug.category && spaceNow.current.categories.includes(sug.category) && (cur.category === null || cur.category === prevFilled?.category)) next.category = sug.category;
    const filled: NoteFields = { description: next.description, amountText: next.amountText, dateText: next.dateText, category: next.category };
    draftRef.current = next;
    setDraft(next);
    setErrors({});
    setBanner(null);
    setScanMessage(null);
    if (!refine) setForcedMatch(null);

    // Como você pagou? (D-042): a forma que a nota informa pré-seleciona; mais de uma forma, "outra forma" ou nenhuma, não. Uma leitura
    // nova substitui a escolha da nota anterior; a página da Sefaz (refine) só escolhe se a nota ainda não escolheu e a pessoa não mexeu.
    const choice: PaymentChoice = scanMode ? paymentChoiceFor(d.payments) : null;
    // Leitura nova depois de a pessoa escolher à mão: "Desfazer leitura" devolve essa escolha, não a de antes da nota anterior.
    const payBefore = !refine && payPickedRef.current ? payRef.current : (prev?.payBefore ?? prevProof?.payBefore ?? payRef.current);
    let paySet: PaymentChoice = refine ? (prev?.paySet ?? null) : null;
    if (!refine) {
      payPickedRef.current = false;
      setPayPicked(false);
    }
    if (choice && (!refine || (paySet === null && !payPickedRef.current))) {
      paySet = choice;
      paymentTouched.current = true;
      payRef.current = { ...payRef.current, payWith: choice };
      setPayWith(choice);
      setCardError(undefined);
    } else if (!refine && prev?.paySet && !payPickedRef.current && payRef.current.payWith === prev.paySet) {
      // A nota nova não diz como foi pago: volta ao que havia antes da nota anterior.
      payRef.current = payBefore;
      setPayWith(payBefore.payWith);
      setChosenCardId(payBefore.chosenCardId);
    }

    // Conta (D-043): dinheiro escolhe a conta do tipo dinheiro, se houver uma só; Pix e débito, a principal se for banco. Uma leitura
    // nova substitui a escolha da nota anterior; a página da Sefaz só escolhe se a nota ainda não escolheu; nada vale depois de a
    // pessoa escolher a conta à mão.
    const noteAccount = scanMode && choice === 'dinheiro' ? accountForPaymentForms(spaceNow.current.accounts, d.payments) : null;
    const accountBefore = prev?.accountBefore ?? draftRef.current.accountId;
    let accountSet: string | null = refine ? (prev?.accountSet ?? null) : null;
    if (noteAccount && !accountPickedRef.current && (!refine || accountSet === null)) {
      accountSet = noteAccount;
      draftRef.current = { ...draftRef.current, accountId: noteAccount };
      setDraft(draftRef.current);
    } else if (!refine && prev?.accountSet && !accountPickedRef.current && draftRef.current.accountId === prev.accountSet) {
      // A nota nova não escolhe a conta: volta ao que havia antes da nota anterior.
      draftRef.current = { ...draftRef.current, accountId: accountBefore };
      setDraft(draftRef.current);
    }

    const sefazPossible = canReadSefazPage(d) && sefazReadAvailable();
    const state: NoteState = {
      reading: r,
      issuedOn,
      filled,
      before,
      legend: refine && lastTime !== null ? (prev?.legend ?? sug.legend) : sug.legend,
      lastTime,
      storeId,
      sefaz: refine ? (prev?.sefaz ?? 'idle') : sefazPossible ? 'reading' : 'idle',
      sefazMessage: null,
      paySet,
      payBefore,
      accountSet,
      accountBefore,
    };
    noteRef.current = state;
    setNote(state);
    if (prevProof) {
      proofRef.current = null;
      setProof(null);
    }

    if (!refine) {
      // Anúncio "Nota lida" (iOS não tem região viva), vibração leve e foco no primeiro campo que falta.
      announceOnIOS(NOTA_TEXT.readAnnounce, { delay: 250 });
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setTimeout(() => {
        if (plan.focus) refs[plan.focus].current?.focus();
        else {
          refs.description.current?.blur();
          Keyboard.dismiss();
        }
      }, 300);
      if (sefazPossible && d.officialUrl) readSefaz(r, d.officialUrl);
    }
  };

  /** Lê a página da Sefaz-RJ no aparelho; qualquer falha deixa o preenchimento manual (nada é perdido). */
  const readSefaz = async (r: Extract<NoteReading, { ok: true }>, url: string) => {
    const digest = r.draft.receiptKey;
    const result = await readSefazOnDevice(url, r.facts.key);
    if (unmounted.current) return;
    const current = noteRef.current;
    if (!current || current.reading.draft.receiptKey !== digest) return;
    if (!result.ok) {
      const next = { ...current, sefaz: 'failed' as const, sefazMessage: sefazReadErrorText(result.code) };
      noteRef.current = next;
      setNote(next);
      return;
    }
    const facts = factsWithPage(r.facts, result.reading);
    const merged: Extract<NoteReading, { ok: true }> = { ok: true, source: r.source, facts, draft: receiptDraft(facts, today) };
    await applyNote(merged, true);
    if (unmounted.current) return;
    const after = noteRef.current;
    if (after && after.reading.draft.receiptKey === digest) {
      const done = { ...after, sefaz: 'done' as const, sefazMessage: null };
      noteRef.current = done;
      setNote(done);
    }
  };

  const undoNote = () => {
    const n = note;
    if (!n) return;
    readSeq.current++;
    readingRef.current = false;
    setReading(false);
    setDraft((cur) => ({
      ...cur,
      description: cur.description === n.filled.description ? n.before.description : cur.description,
      amountText: cur.amountText === n.filled.amountText ? n.before.amountText : cur.amountText,
      dateText: cur.dateText === n.filled.dateText ? n.before.dateText : cur.dateText,
      category: cur.category === n.filled.category ? n.before.category : cur.category,
    }));
    // "Como você pagou?": volta ao que havia antes da nota, se a pessoa não mexeu depois de a nota escolher.
    if (n.paySet && !payPickedRef.current && payRef.current.payWith === n.paySet) {
      payRef.current = n.payBefore;
      setPayWith(n.payBefore.payWith);
      setChosenCardId(n.payBefore.chosenCardId);
    }
    // Conta: volta ao que havia antes da nota, se a pessoa não escolheu depois de a nota escolher.
    if (n.accountSet && !accountPickedRef.current) {
      setDraft((cur) => (cur.accountId === n.accountSet ? { ...cur, accountId: n.accountBefore } : cur));
    }
    setPayPicked(false);
    payPickedRef.current = false;
    setNote(null);
    setForcedMatch(null);
    setScanMessage(null);
  };

  /**
   * Coloca o comprovante no formulário (D-051). Nada é gravado sem "Salvar". Um comprovante novo substitui o que a leitura anterior
   * (de comprovante ou de nota) preencheu, e o que a pessoa digitou no lugar fica. Comprovante do outro tipo (um Pix recebido em
   * Anotar gasto, um Pix enviado em Registrar recebimento) não preenche nada: o bloco avisa e oferece a troca.
   */
  const applyProof = async (reading: ComprovanteReading) => {
    const prevProof = proofRef.current;
    const prevNote = noteRef.current;
    // Na nota de serviço, a tela decide o lado (prestou ou contratou) e o nome da outra ponta (D-079).
    const d = comprovanteDraft(reading, today, kind);
    const mismatch = comprovanteMismatch(d, kind);
    const payeeId = counterpartMemoryId(d.counterpart, kind, d.kind === 'nota_servico' ? 'nota_servico' : 'comprovante');
    const lastTime = !mismatch && payeeId && userId ? await payeeMemoryOf(userId, payeeId, persistPrefs) : null;
    if (unmounted.current) return;
    const sug = suggestComprovanteDescription(d, lastTime, kind);
    const cur = draftRef.current;
    const prevFilled = prevProof?.filled ?? prevNote?.filled ?? null;
    const before: NoteFields = prevProof?.before ?? prevNote?.before ?? { description: cur.description, amountText: cur.amountText, dateText: cur.dateText, category: cur.category };
    let next = { ...cur };
    if (mismatch) {
      // Nada novo é preenchido, e o que uma leitura anterior preencheu volta ao que havia antes (se a pessoa não mexeu).
      if (prevFilled) {
        if (cur.description === prevFilled.description) next.description = before.description;
        if (cur.amountText === prevFilled.amountText) next.amountText = before.amountText;
        if (cur.dateText === prevFilled.dateText) next.dateText = before.dateText;
        if (cur.category === prevFilled.category) next.category = before.category;
      }
    } else {
      const plan = comprovanteFillPlan(d, sug.description);
      // Valor e data: o comprovante novo prevalece; sem valor ou sem data nele, o campo da leitura anterior esvazia.
      if (plan.amountText !== null) next.amountText = plan.amountText;
      else if (prevFilled && cur.amountText === prevFilled.amountText) next.amountText = '';
      next.dateText = plan.dateText;
      // Descrição e categoria: só onde a pessoa não digitou.
      if (sug.description !== '' && (cur.description.trim() === '' || cur.description === prevFilled?.description)) next.description = sug.description;
      else if (sug.description === '' && prevFilled && cur.description === prevFilled.description) next.description = '';
      // A categoria sugerida pelo comprovante, holerite ou nota de serviço só entra se for do espaço de agora (D-113: no negócio, "Salário"
      // não existe).
      if (sug.category && spaceNow.current.categories.includes(sug.category) && (cur.category === null || cur.category === prevFilled?.category)) next.category = sug.category;
    }
    // Uma nota lida antes sai de cena: a conta que ela escolheu volta, se a pessoa não escolheu outra.
    if (prevNote?.accountSet && !accountPickedRef.current && next.accountId === prevNote.accountSet) next = { ...next, accountId: prevNote.accountBefore };
    const filled: NoteFields = { description: next.description, amountText: next.amountText, dateText: next.dateText, category: next.category };
    draftRef.current = next;
    setDraft(next);
    setErrors({});
    setBanner(null);
    setScanMessage(null);
    setForcedMatch(null);

    // "Como você pagou?": Pix e débito são "Dinheiro, débito ou Pix", nunca cartão de crédito (a pessoa pode mudar depois).
    // Uma escolha feita à mão antes desta leitura vale como o "antes"; só a feita depois dela impede o "Desfazer leitura" de devolver.
    const manual = payPickedRef.current;
    const payBefore = manual ? payRef.current : (prevProof?.payBefore ?? prevNote?.payBefore ?? payRef.current);
    let paySet = manual ? false : (prevProof?.paySet ?? false);
    if (!mismatch) {
      payPickedRef.current = false;
      setPayPicked(false);
    }
    // A nota de serviço não diz como foi pago: a escolha do cartão fica (D-079).
    if (!mismatch && cardMode && payRef.current.payWith === 'cartao' && d.kind !== 'nota_servico') {
      paySet = true;
      paymentTouched.current = true;
      payRef.current = { ...payRef.current, payWith: 'dinheiro' };
      setPayWith('dinheiro');
      setCardError(undefined);
    }
    // A leitura anterior de uma nota pode ter escolhido a forma: a escolha dela deixa de valer com o comprovante.
    if (prevNote) {
      noteRef.current = null;
      setNote(null);
    }

    const state: ProofState = {
      reading,
      draft: d,
      mismatch: mismatch ? { text: mismatch.text, action: mismatch.action } : null,
      filled,
      before,
      legend: sug.legend,
      placeholder: sug.placeholder,
      payeeId,
      payBefore,
      paySet,
    };
    proofRef.current = state;
    setProof(state);

    // Anúncio "Comprovante lido" (iOS não tem região viva), vibração leve e foco no primeiro campo que falta.
    announceOnIOS(COMPROVANTE_TEXT.readAnnounce, { delay: 250 });
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!mismatch) {
      const plan = comprovanteFillPlan(d, next.description);
      setTimeout(() => {
        if (plan.focus) refs[plan.focus].current?.focus();
        else {
          refs.description.current?.blur();
          Keyboard.dismiss();
        }
      }, 300);
    }
  };

  const undoProof = () => {
    const p = proofRef.current;
    if (!p) return;
    readSeq.current++;
    readingRef.current = false;
    setReading(false);
    setDraft((cur) => ({
      ...cur,
      description: cur.description === p.filled.description ? p.before.description : cur.description,
      amountText: cur.amountText === p.filled.amountText ? p.before.amountText : cur.amountText,
      dateText: cur.dateText === p.filled.dateText ? p.before.dateText : cur.dateText,
      category: cur.category === p.filled.category ? p.before.category : cur.category,
    }));
    // "Como você pagou?": volta ao que havia antes, se o comprovante o trocou e a pessoa não escolheu depois.
    if (p.paySet && !payPickedRef.current && payRef.current.payWith === 'dinheiro') {
      payRef.current = p.payBefore;
      setPayWith(p.payBefore.payWith);
      setChosenCardId(p.payBefore.chosenCardId);
    }
    proofRef.current = null;
    setProof(null);
    setScanMessage(null);
  };

  /** "Trocar para Registrar recebimento" (ou "Anotar gasto"): abre o outro formulário com o mesmo comprovante, sem pedir o PDF de novo. */
  const switchKind = () => {
    const p = proofRef.current;
    if (!p) return;
    comprovanteHandoff.set(p.reading);
    const other: RecordKind = kind === 'despesa' ? 'receita' : 'despesa';
    leave(() => router.replace({ pathname: '/registro/novo', params: { tipo: other, ...spaceParam } }));
  };

  // O comprovante que veio da troca de tipo entra assim que o formulário abre (uma vez só).
  useEffect(() => {
    if (!proofMode) return;
    const handed = comprovanteHandoff.take();
    if (handed) applyProof(handed);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // O que foi digitado no formulário do outro tipo ("É um recebimento? Registrar recebimento", docs/10 A4) entra ao abrir (uma vez).
  useEffect(() => {
    if (mode.type !== 'novo' || dayMonth !== null) return;
    const handed = draftHandoff.take();
    if (!handed) return;
    const handedAccount = handed.accountId;
    const keepAccount = handedAccount !== null && personal.accounts.some((a) => a.id === handedAccount);
    // A conta escolhida no outro formulário vale como escolha da pessoa: a última usada não a troca depois.
    if (keepAccount) accountPickedRef.current = true;
    const accountId = keepAccount ? handedAccount : draftRef.current.accountId;
    // O texto escrito do outro tipo (D-135): a categoria que ele deu, se for deste tipo e deste espaço (a do cartão é conferida ao passar
    // para o cartão).
    const w = handed.written;
    const category = w && w.category !== null && contextCategories(personal.contextKind, baseKind).includes(w.category) ? w.category : null;
    setDraft((d) => ({ ...d, description: handed.description, amountText: handed.amountText, dateText: handed.dateText, accountId, ...(w ? { category } : {}) }));
    // Do parcelamento que fala em cartão (docs/10 A15): já em "Cartão de crédito", com as parcelas.
    if (handed.card && cardMode) {
      paymentTouched.current = true;
      setPayWith('cartao');
      setInstallmentsText(handed.card.installmentsText);
    }
    if (w) {
      // Sem a palavra "cartão", o texto é de gasto já pago: a última forma lembrada no aparelho não troca para o cartão.
      paymentTouched.current = true;
      if (handed.card && cardMode) writtenPending.current = { space: personal.contextKind, category: null, setCategory: false, cardHint: w.cardHint };
      setWritten(w.text);
      // O campo da frase abre junto: o aviso de "Preenchido" fica dentro dele (revisão do D-139).
      setWrittenOpen(true);
      // O texto trocou o formulário de tipo (QA de 04/12/2026): o aviso diz para qual, em vez de só "Preenchido".
      setWrittenResult({ type: 'preenchido', space: null, switched: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Troca para o outro tipo levando descrição, valor, data e conta (a categoria não vai: as listas são outras). */
  const switchKindKeeping = () => {
    const d = draftRef.current;
    // Sem pedir para descartar: o que foi digitado vai junto. O rascunho só é entregue ao sair, para não sobrar para outro formulário.
    leave(() => {
      draftHandoff.set({ description: d.description, amountText: d.amountText, dateText: d.dateText, accountId: d.accountId });
      router.replace({ pathname: '/registro/novo', params: { tipo: kind === 'despesa' ? 'receita' : 'despesa', ...spaceParam } });
    });
  };

  // ---------------------------------------------------------------------------------------------------------------------------
  // "Escreva como no Telegram" (D-135, item 8): o texto preenche o formulário pelo leitor do Telegram (`readWrittenNote`); nada é gravado
  // sem "Salvar". O campo sai depois da leitura de uma nota ou de um comprovante (que têm o próprio "Desfazer leitura") e fica parado
  // enquanto salva ou lê.
  // ---------------------------------------------------------------------------------------------------------------------------
  const businessQuery = useBusiness();
  const ownBusiness = businessQuery.data;
  const businessLoading = businessQuery.isLoading;
  /** A pessoa tem o negócio e anota nele, e a pílula troca o espaço (D-133): só então a palavra "negócio" passa o formulário para ele. */
  const businessAllowed = Boolean(pillControl?.canWrite) && formSpaceFor('negocio', null, ownBusiness ?? null) === 'negocio';
  const writtenShown = writtenMode && note === null && proof === null;

  const fillWritten = () => {
    if (busy || readingRef.current) return;
    // O texto pede o negócio, mas o negócio da pessoa ainda está carregando: espera, em vez de anotar no espaço de agora (revisão da D-135).
    if (businessLoading && personal.contextKind !== 'negocio' && writtenAsksBusiness(written)) {
      setWrittenResult({ type: 'dica', text: WRITTEN_NOTE_TEXT.businessLoading });
      announceOnIOS(WRITTEN_NOTE_TEXT.businessLoading, { delay: 250 });
      return;
    }
    // O tipo do formulário (QA de 04/12/2026): em Registrar recebimento, o texto sem sinal de gasto fica recebimento ("freela 800").
    const where = { space: personal.contextKind, businessAllowed, kind };
    const r = readWrittenNote(written, today, where);
    if (r.type === 'dica') {
      const text = WRITTEN_NOTE_TEXT.hintFor(r.hint, where);
      setWrittenResult({ type: 'dica', text });
      announceOnIOS(text, { delay: 250 });
      return;
    }
    const switching = r.space !== personal.contextKind;
    // Enquanto salva ou uma tentativa incerta não foi conferida, a pílula não troca (D-133): o texto do negócio espera.
    if (switching && (pillLocked || !pillControl)) {
      setWrittenResult({ type: 'dica', text: WRITTEN_NOTE_TEXT.spaceLocked });
      announceOnIOS(WRITTEN_NOTE_TEXT.spaceLocked, { delay: 250 });
      return;
    }
    const amountText = centsToInput(r.amountCents);
    const dateText = formatDateBR(r.occurredOn);
    Keyboard.dismiss();
    if (r.kind !== kind) {
      // O outro tipo ("recebi 1500 salário" em Anotar gasto): o mesmo caminho de "É um recebimento?", com o que o texto preencheu, no
      // espaço do texto. O formulário do outro tipo confere a categoria e escolhe o cartão pelo nome.
      const accountId = switching ? null : draftRef.current.accountId;
      const text = written.trim();
      leave(() => {
        draftHandoff.set({
          description: r.description,
          amountText,
          dateText,
          accountId,
          ...(r.card ? { card: { installmentsText: '1' } } : {}),
          written: { text, category: r.category, cardHint: r.card?.hint ?? null },
        });
        router.replace({ pathname: '/registro/novo', params: { tipo: r.kind, espaco: r.space } });
      });
      return;
    }
    // Valor, data e descrição não são de espaço nenhum: entram já. A categoria é do espaço do texto (a do cartão sai ao passar para ele).
    // Sem categoria no texto, a que a pessoa escolheu fica; só a que um texto anterior preencheu sai.
    const categories = contextCategories(r.space, kind);
    const current = draftRef.current;
    const category =
      r.category !== null && categories.includes(r.category)
        ? r.category
        : writtenCategory.current !== undefined && current.category === writtenCategory.current
          ? null
          : current.category;
    writtenCategory.current = category;
    const next: FormDraft = { ...current, description: r.description, amountText, dateText, ...(switching ? {} : { category }) };
    draftRef.current = next;
    setDraft(next);
    setErrors((e) => ({ ...e, description: undefined, amountText: undefined, dateText: undefined }));
    // Como você pagou? (D-089 C): "cartão" no texto é compra no cartão; sem a palavra, gasto já pago, como no Telegram.
    // A compra aberta de um cartão (`?cartao=`) ou com o cartão escolhido pela pessoa continua no cartão: só o que um "Preencher"
    // anterior pôs volta para dinheiro (revisão independente da D-135).
    const keepCard =
      !r.card && payRef.current.payWith === 'cartao' && (typeof params.cartao === 'string' || (payPickedRef.current && !writtenPay.current));
    if (cardMode && !keepCard) {
      const payNext = r.card ? 'cartao' : 'dinheiro';
      writtenPay.current = true;
      paymentTouched.current = true;
      payPickedRef.current = true;
      setPayPicked(true);
      payRef.current = { ...payRef.current, payWith: payNext };
      setPayWith(payNext);
      setCardError(undefined);
    }
    writtenPending.current = switching || (cardMode && r.card) ? { space: r.space, category, setCategory: switching, cardHint: cardMode && r.card ? r.card.hint : undefined } : null;
    if (switching) pillControl!.choose(r.space);
    else applyWrittenPending();
    const name = switching ? spaceName(r.space, ownBusiness?.name) : null;
    setWrittenResult({ type: 'preenchido', space: name });
    announceOnIOS(WRITTEN_NOTE_TEXT.filledAnnounce, { delay: 250 });
  };

  /** Aplica o que o texto deixou esperando, quando o formulário já está no espaço dele (e, para o cartão, os cartões chegaram). */
  const applyWrittenPending = () => {
    const p = writtenPending.current;
    if (!p || personal.contextKind !== p.space) return;
    if (p.setCategory) {
      p.setCategory = false;
      const category = p.category !== null && categoryList.includes(p.category) ? p.category : null;
      setDraft((d) => ({ ...d, category }));
    }
    if (p.cardHint !== undefined) {
      if (!cards.isSuccess) return;
      const id = cardForHint(activeCards, p.cardHint);
      if (id) setChosenCardId(id);
    }
    writtenPending.current = null;
  };
  // A troca de espaço terminou (ou os cartões chegaram): o que esperava entra. A troca que falhou esquece o que esperava.
  useEffect(() => {
    if (pillControl?.failed) {
      // A troca pedida pelo texto falhou: o aviso "agora salva em ..." sai, e a dica diz onde o formulário ficou (revisão da D-135).
      if (writtenPending.current && writtenPending.current.space !== personal.contextKind) {
        const text = WRITTEN_NOTE_TEXT.spaceFailed(spaceName(personal.contextKind, ownBusiness?.name));
        setWrittenResult({ type: 'dica', text });
        announceOnIOS(text, { delay: 250 });
      }
      writtenPending.current = null;
    } else applyWrittenPending();
  }, [personal.contextId, activeIds, cards.isSuccess, pillControl?.failed]); // eslint-disable-line react-hooks/exhaustive-deps

  const installmentsFromNote = () => {
    const name = draft.description.trim() || note?.reading.draft.issuerName || '';
    router.push({
      pathname: '/gastos-fixos/novo',
      params: {
        ...spaceParam,
        tipo: 'parcelada',
        natureza: 'compra_parcelada',
        ...(name ? { descricao: name.slice(0, DESCRIPTION_MAX), origem: 'digitado' } : {}),
        ...(isChoosableExpenseCategory(draft.category) ? { categoria: draft.category } : {}),
      },
    });
  };

  /** Nota repetida recusada pelo banco: mesma tela do aviso ("Esta nota já foi anotada em ..."). */
  const showDuplicate = async (detail: string | null | undefined) => {
    const m = /^(registro|compra)=(.+)$/.exec(detail ?? '');
    if (!m) return;
    if (m[1] === 'registro') setForcedMatch({ recordId: m[2]!, cardEntryId: null, cardId: null });
    else {
      try {
        const entry = await repo.getCardEntry(m[2]!);
        if (entry) setForcedMatch({ recordId: null, cardEntryId: entry.id, cardId: entry.cardId });
      } catch {
        // O aviso comum (sem detalhe) já diz que a nota foi anotada.
      }
    }
  };

  /** Depois de gravar: o endereço oficial fica na memória da sessão (detalhe do gasto) e a loja é lembrada neste aparelho. */
  const afterNoteSaved = () => {
    const n = noteRef.current;
    if (n) {
      receiptLinks.remember(n.reading.draft.receiptKey, n.reading.draft.officialUrl);
      const memory = storeMemoryFor(draft.description, draft.category);
      if (userId && n.storeId && memory) rememberStore(userId, n.storeId, memory, persistPrefs);
    }
    // Comprovante de Pix (D-051): a pessoa ou empresa é lembrada neste aparelho pelo resumo do nome (nunca o nome como chave).
    const p = proofRef.current;
    if (p && !p.mismatch && userId && p.payeeId) {
      const memory = comprovanteMemoryFor(draft.description, draft.category, kind);
      if (memory) rememberPayee(userId, p.payeeId, memory, persistPrefs);
    }
  };

  /**
   * Categoria lembrada neste aparelho (D-086): a mesma memória da importação de extrato (nome parecido → categoria escolhida da última
   * vez, por tipo). Gravada ao salvar com categoria; salvar sem categoria não mexe na memória (no formulário "Sem categoria" é o padrão,
   * não uma escolha). Só com as preferências já lidas do aparelho, para não gravar por cima delas. Nunca vai ao servidor.
   */
  const rememberCategory = (description: string, category: string | null) => {
    if (!userId || category === null) return;
    const current = getPrefs(userId);
    if (!current) return;
    updatePrefs(userId, { importCategories: rememberCategories(current.importCategories, [{ description: description.trim(), category, kind }]) }, persistPrefs);
  };
  /** A subcategoria escrita em "Outra" (D-107) volta como opção nas próximas vezes, só neste aparelho. */
  const rememberSub = () => {
    const d = draftRef.current;
    const sub = normalizeSubcategory(d.subcategory);
    if (!userId || !d.subOther || sub === null || d.category === null || d.kind !== 'despesa') return;
    const current = getPrefs(userId);
    if (!current) return;
    updatePrefs(userId, { subcategories: rememberSubcategory(current.subcategories, d.category, sub) }, persistPrefs);
  };
  /** A sugestão de categoria para o nome digitado, só com a categoria em "Sem categoria" (D-086). */
  const suggested =
    draft.category === null && draft.description.trim().length >= 3 ? suggestCategory(draft.description, kind, prefs?.importCategories ?? {}).category : null;
  // No negócio (D-113), só uma categoria do negócio é sugerida.
  const categorySuggestion = suggested !== null && categoryList.includes(suggested) ? suggested : null;

  /** Modo "Dia": gravação confirmada. another: "Salvar e anotar outro" (o formulário fica, limpo); senão volta à revisão. */
  const finishDay = (input: RecordInput, another: boolean) => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (userId && input.accountId) updatePrefs(userId, { lastAccount: input.accountId }, persistPrefs);
    rememberCategory(input.description, input.category);
    rememberSub();
    if (fromReview) returnSession.noteAction();
    const text = RETURN_TEXT.noted(input);
    if (!another) {
      flash.set(text);
      leave(goBack);
      return;
    }
    const next: FormDraft = { ...draft, description: '', amountText: '', category: null, subcategory: null, subOther: false };
    setInitial(next);
    setDraft(next);
    setInitialDay(dayText);
    setErrors({});
    setNoted(text);
    attempts.current = newOperationKey();
    refs.amountText.current?.focus();
  };

  const finish = (recordId: string, saved?: Pick<FinancialRecord, 'amountCents' | 'occurredOn' | 'nextMonth'>, notice: string | null = null) => {
    // Confirmação tátil só depois da gravação confirmada.
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (saved) {
      const total = kind === 'despesa' ? 'pago' : 'recebido';
      // O mês em que conta (D-089 A): o da data ou, no recebimento marcado, o seguinte.
      const month = recordMonth(saved);
      // O espaço do registro: o "+ R$" só aparece no Resumo desse espaço (D-133, 30/11/2026, a pílula pode trocar o espaço do formulário).
      const where = personal.contextKind;
      if (mode.type === 'novo') totalChange.set({ total, month, deltaCents: saved.amountCents, space: where });
      else if (recordMonth(mode.record) === month) totalChange.set({ total, month, deltaCents: saved.amountCents - mode.record.amountCents, space: where });
      else totalChange.set({ total, month, deltaCents: saved.amountCents, space: where });
    }
    // Recebimento que conta num mês que ainda não começou (D-089 A): o aviso diz quando ele aparece no Resumo.
    const counted = saved && saved.nextMonth === true && recordMonth(saved) > monthOf(today) ? NEXT_MONTH_TEXT.futureNotice(recordMonth(saved)) : null;
    if (counted !== null) notice = notice === null ? counted : `${notice}\n${counted}`;
    afterNoteSaved();
    rememberCategory(draftRef.current.description, draftRef.current.category);
    rememberSub();
    // A última conta usada vale só neste aparelho (D-043): abre o próximo formulário já nela.
    if (userId && !cardPurchase && draftRef.current.accountId) updatePrefs(userId, { lastAccount: draftRef.current.accountId }, persistPrefs);
    if (mode.type === 'novo') {
      // Só quem tem cartão ativo tem o que lembrar: a escolha vale só neste aparelho.
      if (cardMode && userId && activeCards.length > 0) updatePrefs(userId, { lastPayment: 'dinheiro' }, persistPrefs);
      flash.set(withNotice(RECORD_TEXT.saved(kind), notice));
      leave(() => router.replace(`/registro/${recordId}`));
    } else {
      flash.set(withNotice(RECORD_TEXT.updated, notice));
      leave(goBack);
    }
  };

  const send = async (key: string, input: RecordInput, version: number) => {
    if (mode.type === 'novo') return create.mutateAsync({ key, contextId, kind, input });
    return update.mutateAsync({ key, id: mode.record.id, version, input });
  };

  /**
   * Resultado de rede incerto: antes de repetir, conferir se alguma tentativa anterior foi gravada.
   * - Gravada e excluída depois: não conta como salva. A tentativa é esquecida e o envio segue com chave nova.
   * - Gravada em uma visita anterior ao formulário (`carried`): não conclui sozinha, porque pode ser outro gasto igual de verdade.
   *   Devolve `asked`, e o formulário pergunta ("Este gasto já tinha sido salvo. Anotar outro igual?"). O mesmo vale para o que foi
   *   gravado em outro espaço que o do formulário agora (D-133, `reconcileStep` no núcleo).
   * - Gravada nesta visita: se o preenchimento mudou depois da falha, aplica o preenchimento atual como edição desse mesmo registro
   *   (nunca cria um segundo).
   * Devolve null se nada foi gravado. As tentativas só são esquecidas depois que a leitura e a edição de acompanhamento dão certo: se
   * uma delas falhar, a próxima tentativa reconcilia de novo em vez de repetir a criação.
   */
  const reconcile = async (
    input: RecordInput,
    snapshot: string,
  ): Promise<{ record: { id: string } & Partial<FinancialRecord>; asked: PendingAttempt | null } | null> => {
    for (const attempt of [...relevantAttempts(attempts, snapshot)].reverse()) {
      const op = await repo.findOperation(attempt.key);
      if (!op) continue;
      qc.invalidateQueries({ queryKey: ['records'] });
      qc.invalidateQueries({ queryKey: ['record', op.recordId] });
      // Editar o gasto de uma conta a pagar muda a conta (versão e valor pago): o detalhe e a lista recarregam.
      qc.invalidateQueries({ queryKey: ['commitments'] });
      qc.invalidateQueries({ queryKey: ['commitment'] });
      qc.invalidateQueries({ queryKey: ['returnReview'] });
      const current = await repo.getRecord(op.recordId);
      if (!current) {
        dropAttempts(attempts, (a) => a.key === attempt.key);
        continue;
      }
      // Gravado numa visita anterior ou em outro espaço que o do formulário agora (D-133: a pílula trocou o espaço depois da falha):
      // pergunta, sem editar o do outro espaço (lá, a conta escolhida aqui nem existe).
      const step = reconcileStep(attempt, snapshot, current.contextId, contextId);
      if (step === 'ask') return { record: current, asked: attempt };
      if (step === 'done') {
        settleSlot(attempts);
        return { record: current, asked: null };
      }
      const saved = await update.mutateAsync({ key: newOperationKey(), id: current.id, version: current.version, input });
      settleSlot(attempts);
      return { record: saved, asked: null };
    }
    return null;
  };

  /**
   * Compra no cartão de crédito (D-037): vai para a fatura, não para Pago. Usa a chave de operação dos cartões (a mesma depois de
   * uma falha de rede, e o banco reconhece a repetição); nada é anunciado antes de o servidor confirmar.
   */
  const submitCard = async () => {
    if (busy || pillControl?.pending) return;
    const card = selectedCard;
    if (!card) {
      if (cards.isSuccess && activeCards.length === 0) {
        // Sem cartão cadastrado, o aviso do bloco "Cadastrar cartão" é onde a pessoa olha: a mensagem entra nele e o foco vai ao botão.
        setCardError(NOTA_PAYMENT_TEXT.noCardToSave);
        announceOnIOS(NOTA_PAYMENT_TEXT.noCardToSave);
        setTimeout(() => {
          const button = registerCardRef.current;
          if (!button) return;
          if (Platform.OS === 'web') (button as unknown as { focus?: () => void }).focus?.();
          else AccessibilityInfo.sendAccessibilityEvent(button, 'focus');
        }, 50);
        return;
      }
      setCardError(CARDS_TEXT.expense.chooseCard);
      return;
    }
    const v = validateCardPurchaseDraft(
      { description: draft.description, amountText: draft.amountText, dateText: draft.dateText, category: draft.category, installmentsText },
      today,
    );
    if (!v.ok) {
      const errs: FieldErrors = {};
      if (v.errors.description) errs.description = v.errors.description;
      if (v.errors.amountText) errs.amountText = v.errors.amountText;
      if (v.errors.dateText) errs.dateText = v.errors.dateText;
      setErrors(errs);
      setInstallmentsError(v.errors.installmentsText);
      setCardError(undefined);
      if (v.errors.installmentsText && !Object.keys(errs).length) installmentsRef.current?.focus();
      else focusFirst(errs);
      return;
    }
    setErrors({});
    setInstallmentsError(undefined);
    setCardError(undefined);
    setBanner(null);
    setBusy(true);
    // Compra lida de uma nota: leva o resumo da chave (nunca a chave) para o aviso de nota repetida.
    const purchase = note ? { ...v.input, receiptKey: note.reading.draft.receiptKey } : v.input;
    try {
      // O estado do orçamento da categoria no mês da compra, antes de gravar (a parcela 1 conta no mês da data da compra).
      const budgetBefore = await budgetWatch.before(contextId, purchase.category, purchase.purchasedOn);
      const r = await guardedWrite(
        cardKeys,
        JSON.stringify([card.id, purchase]),
        (key) => addPurchase.mutateAsync({ key, cardId: card.id, input: purchase }),
        (s) => s.action === 'criar_compra_cartao' && s.cardId === card.id,
      );
      if (r.status === 'saved_before') {
        // Uma compra de visita anterior foi gravada: a pessoa escolhe entre ver a compra e anotar outra igual.
        savedBeforeCard.show(r.saved, watchKey);
        return;
      }
      if (r.status === 'ok' || r.status === 'reconciled') {
        // Confirmação tátil, aviso e lembrança da escolha só depois de o servidor confirmar.
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        if (userId) updatePrefs(userId, { lastPayment: card.id }, persistPrefs);
        afterNoteSaved();
    rememberCategory(draftRef.current.description, draftRef.current.category);
        let invoiceMonth: IsoMonth | null = r.status === 'ok' ? (r.value.entry?.invoiceMonth ?? null) : null;
        if (r.status === 'reconciled' && r.saved.entryId) {
          // A tentativa anterior foi gravada: a fatura real vem do lançamento.
          try {
            invoiceMonth = (await repo.getCardEntry(r.saved.entryId))?.invoiceMonth ?? null;
          } catch {
            invoiceMonth = null;
          }
        }
        // A compra vai para a fatura: o aviso diz isso e que só conta em Pago quando a fatura for paga.
        // Só uma gravação confirmada agora compara o antes e o depois; uma tentativa reconciliada fica sem o aviso.
        const budgetNotice = r.status === 'ok' ? await budgetWatch.after(budgetBefore) : null;
        flash.set(
          withNotice(
            invoiceMonth
              ? cardNoteFirstTimes
                ? `${CARDS_TEXT.expense.savedFor(invoiceMonth, today)} ${CARDS_TEXT.screens.cardPurchaseNote}`
                : CARDS_TEXT.expense.savedFor(invoiceMonth, today)
              : CARDS_TEXT.expense.saved,
            budgetNotice,
          ),
        );
        leave(() => router.replace(invoiceMonth ? invoiceHref(card.id, invoiceMonth) : cardHref(card.id)));
        return;
      }
      if (r.status === 'refused') {
        const field: Partial<Record<string, 'description' | 'amountText' | 'dateText'>> = {
          valor_invalido: 'amountText',
          valor_acima_do_limite: 'amountText',
          descricao_obrigatoria: 'description',
          descricao_longa: 'description',
          categoria_invalida: 'description',
          data_invalida: 'dateText',
          data_futura: 'dateText',
        };
        const f = field[r.code];
        if (f) {
          const errs: FieldErrors = { [f]: cardErrorText(r.code, { purchase: true }) };
          setErrors(errs);
          focusFirst(errs);
          return;
        }
        if (r.code === 'parcelas_invalidas') {
          setInstallmentsError(cardErrorText(r.code));
          installmentsRef.current?.focus();
          return;
        }
        if (r.code === 'cartao_arquivado' || r.code === 'nao_encontrado' || r.code === 'fatura_paga') qc.invalidateQueries({ queryKey: ['cards'] });
        if (r.code === 'nota_ja_anotada') showDuplicate(r.detail);
        setBanner(r.code === 'nota_ja_anotada' ? NOTA_FLOW_TEXT.alreadyNotedSave : cardErrorText(r.code, { purchase: true }));
        return;
      }
      setBanner(UNCERTAIN_TEXT.cartoes);
    } catch {
      setBanner(UNCERTAIN_TEXT.cartoes);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Gasto novo com data futura (teste de 09/11/2026): o erro continua, e o link leva o que já foi digitado para Anotar conta a pagar
   * (descrição, valor em centavos, a data como vencimento e a categoria), sem gravar nada aqui. `replace`, liberado pelo guarda de
   * alterações (`leave`): nada deste formulário fica para trás, e voltar da conta a pagar não cai num gasto sujo.
   */
  const futureExpense = !cardPurchase && kind === 'despesa' && mode.type === 'novo' && errors.dateText === ERROR_TEXT.data_futura;
  const toCommitment = () => {
    const cents = parseBRL(draft.amountText);
    const due = parseDateBR(draft.dateText);
    const params: Record<string, string> = { ...spaceParam };
    if (draft.description.trim()) params.descricao = draft.description.trim();
    if (cents !== null && cents >= 1) params.valor = String(cents);
    if (due) params.vencimento = due;
    if (draft.category) params.categoria = draft.category;
    leave(() => router.replace({ pathname: '/a-pagar/nova', params }));
  };

  /**
   * Liga o gasto gravado à conta a pagar ou à fatura escolhida (D-107), pelo caminho de "Já paguei" e de "Registrar pagamento"
   * (pay_commitment e pay_invoice com o gasto): nenhum gasto a mais. A chave se repete numa nova tentativa com o mesmo conteúdo.
   */
  const linkTo = async (option: PaymentLinkOption, r: FinancialRecord): Promise<{ notice: string } | { error: string }> => {
    const content = JSON.stringify(['ligar', option.key, option.version, r.id, r.amountCents, r.occurredOn, r.accountId]);
    try {
      if (option.type === 'conta') await links.linkCommitment(linkKeyFor(content), option.commitmentId, option.version, r);
      else await links.linkInvoice(linkKeyFor(content), option.cardId, option.month, option.version, r);
      linkKeys.current.delete(content);
      return { notice: option.type === 'conta' ? RECORD_LINK_TEXT.linkedNotice(option.label) : RECORD_LINK_TEXT.linkedInvoiceNotice(option.label) };
    } catch (e) {
      if (isRepoError(e) && e.code !== 'rede' && e.code !== 'desconhecido') {
        linkKeys.current.delete(content);
        return { error: recordLinkErrorText(e.code) };
      }
      return { error: UNCERTAIN_TEXT.movimentos };
    }
  };

  /** "Nenhuma destas" (ou outra conta) ao editar: a conta de antes volta a ficar em aberto e o gasto continua (devolve a versão dele). */
  const unlinkCurrent = async (commitmentId: string): Promise<{ version: number } | { error: string }> => {
    try {
      const c = await repo.getCommitment(commitmentId);
      if (!c) return { error: recordLinkErrorText('nao_encontrado') };
      // Uma tentativa anterior já desligou: segue com a versão de agora do gasto.
      if (c.status === 'aberto' || c.payment?.recordId !== (mode.type === 'editar' ? mode.record.id : '')) {
        const now = mode.type === 'editar' ? await repo.getRecord(mode.record.id) : null;
        return now && now.commitmentId === null ? { version: now.version } : { error: recordLinkErrorText('versao_desatualizada') };
      }
      const content = JSON.stringify(['desligar', c.id, c.version]);
      const kept = await links.unlinkCommitment(linkKeyFor(content), c.id, c.version);
      linkKeys.current.delete(content);
      return { version: kept.version };
    } catch (e) {
      if (isRepoError(e) && e.code !== 'rede' && e.code !== 'desconhecido') return { error: recordLinkErrorText(e.code) };
      return { error: UNCERTAIN_TEXT.movimentos };
    }
  };

  /** A conta de antes desligada por uma tentativa desta edição cuja gravação falhou depois (a chave dela), para o aviso continuar. */
  const unlinkedEarlier = useRef<string | null>(null);

  const submit = async (versionOverride?: number, another = false) => {
    // Envio repetido bloqueado enquanto o anterior não termina; com a troca de espaço em andamento, "Salvar" espera o espaço abrir.
    if (busy || pillControl?.pending) return;
    if (cardPurchase) {
      await submitCard();
      return;
    }
    // Modo "Dia": o dia vira a data do mês fechado; erro do dia ("Informe o dia.", "Junho tem 30 dias.") no lugar da data.
    const dayError = day && 'error' in day ? dayErrorText(day.error, dayMonth!) : null;
    const effective = day ? { ...draft, dateText: 'date' in day ? formatDateBR(day.date) : '' } : draft;
    const v = validateRecordDraft(effective, today);
    // Subcategoria (D-107): "Outra" pede o nome; rendimento de investimento ligado pede o investimento.
    const sub = kind === 'despesa' && effective.category !== null ? normalizeSubcategory(draft.subcategory) : null;
    const subMissing = kind === 'despesa' && effective.category !== null && draft.subOther && sub === null;
    const incomeMissing = incomeShown && draft.incomeOn && draft.investmentId === null;
    if (!v.ok || dayError || subMissing || incomeMissing) {
      const errs = { ...(v.ok ? {} : v.errors), ...(dayError ? { dateText: dayError } : {}) };
      setErrors(errs);
      setSubError(subMissing ? RECORD_LINK_TEXT.subcategoryOtherEmpty : undefined);
      setIncomeError(incomeMissing ? RECORD_LINK_TEXT.incomeChooseError : undefined);
      if (Object.keys(errs).length > 0) focusFirst(errs);
      else if (subMissing) subRef.current?.focus();
      return;
    }
    // O que este gasto pagou? (D-107): a opção escolhida precisa estar carregada (a ligação de agora pode ficar como está).
    const steps = draft.linkKey === currentLink ? { unlink: false, link: null } : linkSteps(currentLink, chosenLink);
    if (draft.linkKey !== null && draft.linkKey !== currentLink && !chosenLink) {
      setBanner(RECORD_LINK_TEXT.linkNotLoaded);
      return;
    }
    setErrors({});
    setSubError(undefined);
    setIncomeError(undefined);
    setBanner(null);
    setNoted(null);
    setBusy(true);
    let version = versionOverride ?? baseVersion;
    // Ao editar, desligar a conta de antes vem primeiro (o gasto fica, e a troca de tipo passa a valer).
    let unlinkedNotice: string | null = null;
    if (mode.type === 'editar' && steps.unlink && mode.record.commitmentId) {
      const before = currentLink;
      const kept = await unlinkCurrent(mode.record.commitmentId);
      if ('error' in kept) {
        setBanner(kept.error);
        setBusy(false);
        return;
      }
      version = kept.version;
      setBaseVersion(kept.version);
      unlinkedEarlier.current = before;
      unlinkedNotice = RECORD_LINK_TEXT.unlinkedNotice;
    } else if (unlinkedEarlier.current !== null && chosenLink?.key !== unlinkedEarlier.current) {
      // Uma tentativa anterior desta edição já desligou a conta de antes e a gravação falhou depois (o gasto lido de novo já vem sem a
      // conta): o aviso continua valendo, na faixa de erro e no aviso de salvo. Ligado de novo à mesma conta, não.
      unlinkedNotice = RECORD_LINK_TEXT.unlinkedNotice;
    }
    // Gasto lido de uma nota: leva o resumo da chave (nunca a chave) para o aviso de nota repetida.
    const base: RecordInput = kind === 'receita' ? { ...v.input, nextMonth: v.input.nextMonth === true } : v.input;
    // D-107: subcategoria, tipo e rendimento de investimento entram só quando valem (o app antigo manda o de antes).
    // Marcas da entrada do negócio (D-122): só na entrada da operação do negócio (marksAllowed); ao criar, só quando há alguma; ao editar, só
    // quando mudam (num gasto, o banco tira as marcas sozinho). Uma entrada marcada que passa para uma categoria sem marcas leva as duas nulas.
    const marks = marksAllowed ? { hasInvoice: draft.hasInvoice, payerKind: draft.payerKind } : { hasInvoice: null, payerKind: null };
    const extras: Partial<RecordInput> =
      mode.type === 'novo'
        ? {
            ...(sub !== null ? { subcategory: sub } : {}),
            ...(incomeShown && draft.incomeOn && draft.investmentId ? { investmentId: draft.investmentId } : {}),
            ...(marksAllowed && (marks.hasInvoice !== null || marks.payerKind !== null) ? { marks } : {}),
          }
        : (() => {
            // Só o que muda vai na chamada (sem mudança, a mesma chamada de antes): a subcategoria, quando difere do que o banco
            // manteria sozinho; o investimento, quando a ligação muda.
            const kept = kind === mode.record.kind && (effective.category ?? null) === (mode.record.category ?? null) ? (mode.record.subcategory ?? null) : null;
            const wantedInvestment = incomeShown && draft.incomeOn ? draft.investmentId : null;
            const before = recordMarksOf(mode.record);
            const marksChanged = marks.hasInvoice !== before.hasInvoice || marks.payerKind !== before.payerKind;
            return {
              ...(kind !== mode.record.kind ? { kind } : {}),
              ...(sub !== kept ? { subcategory: sub } : {}),
              ...(kind === 'receita' && wantedInvestment !== (mode.record.investmentId ?? null) ? { investmentId: wantedInvestment } : {}),
              ...(business && kind === 'receita' && marksChanged ? { marks } : {}),
            };
          })();
    const withExtras: RecordInput = { ...base, ...extras };
    const input: RecordInput = note && mode.type === 'novo' ? { ...withExtras, receiptKey: note.reading.draft.receiptKey } : withExtras;
    // O espaço vai no conteúdo (D-133): o mesmo preenchimento em outro espaço é outro registro, nunca o de antes da troca.
    const snapshot = spaceSnapshot(contextId, input, version);
    /**
     * A faixa de erro depois de uma falha: com a conta de antes já desligada (acima), diz também que ela voltou para Ainda a pagar. Sem
     * motivo (o erro ficou junto do campo), só esse aviso, quando houve o desligar. `uncertain`: falha de rede, sem saber se gravou.
     */
    const fail = (message: string | null, uncertain = false) => setBanner(saveErrorAfterUnlink(message, unlinkedNotice !== null, uncertain));
    /** Depois de gravar: liga a conta escolhida (se houver) e junta as linhas do aviso. Ao editar, uma ligação recusada deixa o formulário aberto. */
    const afterSave = async (saved: FinancialRecord, budgetNotice: string | null): Promise<string | null | false> => {
      const lines = [budgetNotice, unlinkedNotice];
      if (steps.link) {
        const r = await linkTo(steps.link, saved);
        if ('error' in r) {
          if (mode.type === 'editar') {
            setBaseVersion(saved.version);
            setBanner([RECORD_LINK_TEXT.linkFailedAfterUpdate(r.error), unlinkedNotice].filter((x): x is string => x !== null).join(' '));
            return false;
          }
          lines.push(RECORD_LINK_TEXT.linkFailedAfterSave(r.error));
        } else lines.push(r.notice);
      }
      const joined = lines.filter((x): x is string => x !== null).join('\n');
      return joined === '' ? null : joined;
    };
    try {
      if (relevantAttempts(attempts, snapshot).length > 0) {
        const found = await reconcile(input, snapshot);
        if (found?.asked) {
          // Uma tentativa de visita anterior foi gravada: a pessoa escolhe entre ver o gasto e anotar outro igual.
          savedBeforeRecord.show({ id: found.record.id, attempt: found.asked, another }, watchKey);
          return;
        }
        if (found) {
          const saved = found.record;
          if (dayMode || fromReview) finishDay(v.input, another);
          else {
            const full = steps.link ? await repo.getRecord(saved.id) : null;
            const notice = full ? await afterSave(full, null) : unlinkedNotice;
            if (notice === false) return;
            finish(saved.id, saved.amountCents !== undefined && saved.occurredOn ? { amountCents: saved.amountCents, occurredOn: saved.occurredOn, nextMonth: saved.nextMonth } : undefined, notice);
          }
          return;
        }
      }
      // Repete a chave se o conteúdo é o mesmo da última tentativa; com outro conteúdo, sempre uma chave nova (mesmo se a última
      // tentativa for de uma visita anterior, que não conta como relevante: a chave antiga voltaria como chave_reutilizada).
      const key = keyForSend(attempts, snapshot);
      // O estado do orçamento da categoria no mês da data, antes de gravar (só gasto, fora do modo "Dia").
      const budgetBefore = kind === 'despesa' && !dayMode && !fromReview ? await budgetWatch.before(contextId, v.input.category, v.input.occurredOn) : null;
      try {
        const saved = await send(key, input, version);
        settleSlot(attempts);
        // Vindo da revisão, sempre volta a ela e anota a ação, também depois de "Usar outra data".
        if (dayMode || fromReview) finishDay(v.input, another);
        else {
          const notice = await afterSave(saved, await budgetWatch.after(budgetBefore));
          if (notice === false) return;
          finish(saved.id, saved, notice);
        }
      } catch (e) {
        if (isRepoError(e) && e.code !== 'rede' && e.code !== 'desconhecido') {
          refuseKey(attempts);
          if (e.code === 'nota_ja_anotada') {
            showDuplicate(e.detail);
            setBanner(NOTA_FLOW_TEXT.alreadyNotedSave);
            return;
          }
          const field = fieldForErrorCode(e.code);
          if (field) {
            const errs = { [field]: ERROR_TEXT[e.code as keyof typeof ERROR_TEXT] };
            setErrors(errs);
            focusFirst(errs);
            fail(null);
            return;
          }
          // D-107: a subcategoria e o investimento têm o erro junto do campo.
          if (e.code === 'subcategoria_invalida') {
            setSubError(RECORD_KIND_ERROR_TEXT.subcategoria_invalida);
            fail(null);
            return;
          }
          if (e.code === 'investimento_invalido' || e.code === 'investimento_encerrado') {
            setIncomeError(RECORD_KIND_ERROR_TEXT[e.code]);
            qc.invalidateQueries({ queryKey: ['investments'] });
            fail(null);
            return;
          }
          // D-122: a entrada de um valor a receber continua entrada; marcas fora da entrada do negócio.
          if (e.code === 'recebimento_ligado' || e.code === 'marcas_invalidas') {
            fail(receivableErrorText(e.code));
            return;
          }
          if (e.code === 'versao_desatualizada' && mode.type === 'editar') {
            try {
              const current = await repo.getRecord(mode.record.id);
              qc.invalidateQueries({ queryKey: ['records'] });
              if (current) {
                qc.setQueryData(['record', current.id], current);
                setConflict(current);
                fail(null);
              } else fail(ERROR_TEXT.nao_encontrado);
            } catch {
              fail(`${ERROR_TEXT.versao_desatualizada} ${ERROR_TEXT.carregar_falhou}`);
            }
            return;
          }
          fail(RECORD_KIND_ERROR_TEXT[e.code] ?? (e.code in ERROR_TEXT ? ERROR_TEXT[e.code as keyof typeof ERROR_TEXT] : ERROR_TEXT.salvar_falhou));
          return;
        }
        // Falha de rede: a gravação pode ou não ter acontecido. Guardar a tentativa para reconciliar.
        recordUncertain(attempts, key, snapshot);
        fail(UNCERTAIN_TEXT.movimentos, true);
      }
    } catch {
      // Não deu para conferir a tentativa anterior: ela continua guardada e é conferida de novo na próxima vez.
      fail(UNCERTAIN_TEXT.movimentos, true);
    } finally {
      setBusy(false);
    }
  };

  const applyOverConflict = () => {
    if (!conflict) return;
    setBaseVersion(conflict.version);
    setConflict(null);
    submit(conflict.version);
  };

  const requestCancel = () => {
    if (dirty) setConfirmDiscard(() => goBack);
    else goBack();
  };

  const parsedDate = day ? ('date' in day ? day.date : null) : parseDateBR(draft.dateText);
  // "Este valor é do mês seguinte" (D-089 A): só no recebimento, fora do modo "Dia", com a data nos últimos 7 dias do mês.
  const nextMonthShown = kind === 'receita' && !dayMode && parsedDate !== null && nextMonthAllowed(parsedDate);
  const countedMonth = parsedDate ? recordMonth({ occurredOn: parsedDate, nextMonth: nextMonthShown && draft.nextMonth === true }) : null;
  const movesMonth = mode.type === 'editar' && countedMonth !== null && countedMonth !== recordMonth(mode.record) && kind === mode.record.kind;

  // ---------------------------------------------------------------------------------------------------------------------------
  // D-107 (retorno de 17/11/2026): "O que este gasto pagou?", rendimento de investimento, subcategoria, troca de tipo e o caminho
  // de cadastrar e voltar com o preenchimento guardado.
  // ---------------------------------------------------------------------------------------------------------------------------
  const typedCents = parseBRL(draft.amountText);
  /** O vínculo que o gasto tem agora (só ao editar; a fatura não chega aqui: a edição dela é pela fatura). */
  const currentLink = mode.type === 'editar' ? linkedOptionKey(mode.record) : null;
  const linkAllowed = kind === 'despesa' && !cardPurchase && dayMonth === null;
  const openBills = useCommitments(linkAllowed ? contextId : undefined, monthOf(today));
  const linkCards = useCards(linkAllowed ? contextId : undefined);
  // A conta já ligada (paga por este gasto) não está entre as abertas: entra na lista para aparecer marcada.
  const linkedBill = useCommitment(mode.type === 'editar' && mode.record.commitmentId && !mode.record.invoice ? mode.record.commitmentId : undefined);
  const openOptions = linkAllowed && openBills.data ? paymentLinkOptions(openBills.data, linkCards.data ?? [], today, typedCents) : [];
  const linkOptions: PaymentLinkOption[] =
    linkedBill.data && currentLink && !openOptions.some((o) => o.key === currentLink)
      ? [
          {
            type: 'conta',
            key: currentLink,
            commitmentId: linkedBill.data.id,
            version: linkedBill.data.version,
            label: commitmentLinkLabel(linkedBill.data),
            amountCents: linkedBill.data.amountCents,
            dueOn: linkedBill.data.dueOn,
          },
          ...openOptions,
        ]
      : openOptions;
  const chosenLink = draft.linkKey === null ? null : (linkOptions.find((o) => o.key === draft.linkKey) ?? null);
  const showLink =
    linkAllowed && (draft.linkKey !== null || showPaymentLink(draft.category, linkOptions, draft.description, typedCents, currentLink, parsedDate));
  /** Cadastrar conta a pagar ou parcelamento: as opções de agora, para escolher a nova quando a pessoa voltar. */
  const registeringBills = useRef<Set<string> | null>(null);
  const optionKeys = linkOptions.map((o) => o.key).join(',');
  useEffect(() => {
    const before = registeringBills.current;
    if (!before || !openBills.isSuccess) return;
    const fresh = linkOptions.filter((o) => o.type === 'conta' && !before.has(o.key));
    if (fresh.length === 0) return;
    registeringBills.current = null;
    if (fresh.length === 1) setDraft((d) => ({ ...d, linkKey: fresh[0]!.key }));
  }, [optionKeys]); // eslint-disable-line react-hooks/exhaustive-deps
  const registerBill = (what: 'conta' | 'parcelamento') => {
    registeringBills.current = new Set(linkOptions.map((o) => o.key));
    const params: Record<string, string> = { origem: 'registro', ...spaceParam };
    if (draft.description.trim()) params.descricao = draft.description.trim().slice(0, DESCRIPTION_MAX);
    if (typedCents !== null && typedCents >= 1 && typedCents <= MAX_RECORD_CENTS) params.valor = String(typedCents);
    if (isChoosableExpenseCategory(draft.category)) params.categoria = draft.category;
    if (what === 'conta') {
      if (parsedDate) params.vencimento = parsedDate;
      router.push({ pathname: '/a-pagar/nova', params });
    } else router.push({ pathname: '/gastos-fixos/novo', params: { ...params, tipo: 'parcelada' } });
  };

  // Rendimento de investimento: só no recebimento do espaço Pessoal (investimentos ficam no Pessoal).
  const incomeShown = kind === 'receita' && personal.contextKind === 'pessoal' && dayMonth === null;
  const investments = useInvestments(incomeShown ? contextId : undefined);
  const investmentChoices = incomeInvestmentOptions(investments.data ?? [], mode.type === 'editar' ? (mode.record.investmentId ?? null) : null);
  const registeringInvestments = useRef<Set<string> | null>(null);
  const investmentIds = (investments.data ?? []).map((i) => i.id).join(',');
  useEffect(() => {
    const before = registeringInvestments.current;
    if (!before) return;
    const created = (investments.data ?? []).find((i) => !before.has(i.id) && i.status === 'ativo');
    if (!created) return;
    registeringInvestments.current = null;
    setDraft((d) => ({ ...d, incomeOn: true, investmentId: created.id }));
    setIncomeError(undefined);
  }, [investmentIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bancos e carteira: a conta cadastrada em "Gerenciar bancos e carteira" vem escolhida ao voltar.
  const registeringAccounts = useRef<Set<string> | null>(null);
  const accountIds = (allAccounts.data ?? personal.accounts).map((a) => a.id).join(',');
  useEffect(() => {
    const before = registeringAccounts.current;
    if (!before) return;
    const created = (allAccounts.data ?? personal.accounts).find((a) => !before.has(a.id) && a.status === 'ativa');
    if (!created) return;
    registeringAccounts.current = null;
    accountPickedRef.current = true;
    setAccountPicked(true);
    setDraft((d) => ({ ...d, accountId: created.id }));
  }, [accountIds]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Cadastrar banco ou carteira": o cadastro volta sozinho para cá depois de salvar.
  const registerAccount = () => {
    registeringAccounts.current = new Set((allAccounts.data ?? personal.accounts).map((a) => a.id));
    router.push('/contas/nova');
  };

  // A subcategoria some quando a categoria muda (inclusive pela leitura de uma nota ou de um comprovante).
  const lastCategory = useRef(draft.category);
  useEffect(() => {
    if (lastCategory.current === draft.category) return;
    lastCategory.current = draft.category;
    setDraft((d) => (d.subcategory === null && !d.subOther ? d : { ...d, subcategory: null, subOther: false }));
    setSubError(undefined);
  }, [draft.category]);
  const subMemory = prefs?.subcategories ?? {};

  /** Trocar o tipo ao editar: as categorias passam a ser as do outro tipo; o que só vale num tipo (conta paga, rendimento, mês seguinte) sai. */
  const pickKind = (next: RecordKind) => {
    setDraft((d) => {
      if (d.kind === next) return d;
      const { nextMonth: _nm, ...rest } = d;
      return {
        ...rest,
        ...(next === 'receita' ? { nextMonth: false } : {}),
        kind: next,
        category: categoryOfKind(next, d.category, personal.contextKind),
        subcategory: null,
        subOther: false,
        incomeOn: next === 'receita' ? d.incomeOn : false,
        investmentId: next === 'receita' ? d.investmentId : null,
        linkKey: next === 'despesa' ? d.linkKey : null,
        // As marcas (D-122) são só da entrada: trocar para saída as tira.
        hasInvoice: next === 'receita' ? d.hasInvoice : null,
        payerKind: next === 'receita' ? d.payerKind : null,
      };
    });
    setSubError(undefined);
    setIncomeError(undefined);
  };
  const kindLocked =
    mode.type !== 'editar'
      ? null
      : mode.record.receivableId
        ? RECEIVABLE_TEXT.kindLocked
        : mode.record.receiptKey
          ? RECORD_LINK_TEXT.kindLockedReceipt
          : mode.record.commitmentId && draft.linkKey === currentLink
            ? RECORD_LINK_TEXT.kindLocked
            : null;

  // "Parece já anotado" (D-051): o comprovante não deixa chave no registro, então a duplicidade só se avisa por semelhança (mesmo tipo,
  // mesmo valor e data a até um dia de um registro que já existe). Vale para o que está nos campos agora, e nunca bloqueia o Salvar.
  const proofChecks = proof !== null && proof.mismatch === null;
  const nearRecords = useRecordsNear(proofChecks ? contextId : undefined, proofChecks ? parsedDate : null);
  const lookalike = proofChecks ? findLookalikeRecord(nearRecords, { kind, amountCents: parseBRL(draft.amountText), date: parsedDate }) : null;

  // Aviso contra contar duas vezes (D-024): gasto com a descrição de uma conta de gasto fixo em aberto no mês da data.
  // Gasto que já é o pagamento de uma conta a pagar não precisa do aviso.
  const seriesCheckMonth =
    kind === 'despesa' && !cardPurchase && !(mode.type === 'editar' && mode.record.commitmentId) && parsedDate ? monthOf(parsedDate) : null;
  const monthBills = useCommitments(seriesCheckMonth ? contextId : undefined, seriesCheckMonth ?? monthOf(today));
  const typed = draft.description.trim().toLocaleLowerCase('pt-BR');
  const openSeriesBill =
    seriesCheckMonth && typed
      ? (monthBills.data?.find(
          (c) => c.series !== null && c.status === 'aberto' && monthOf(c.dueOn) === seriesCheckMonth && c.description.trim().toLocaleLowerCase('pt-BR') === typed,
        ) ?? null)
      : null;
  const billMonth = openSeriesBill
    ? `${formatMonthName(monthOf(openSeriesBill.dueOn))}${openSeriesBill.dueOn.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${openSeriesBill.dueOn.slice(0, 4)}`}`
    : '';

  // Modo "Dia" a partir da revisão: gasto com a descrição de um gasto fixo sem conta registrada no mês (use Já paguei).
  const returnReview = useReturnReview(fromReview && kind === 'despesa' ? contextId : undefined);
  // O mês é o da data efetiva: depois de "Usar outra data", o da data digitada.
  const gapMonth = parsedDate ? monthOf(parsedDate) : dayMonth;
  const gapRow = fromReview && gapMonth && returnReview.data?.review ? seriesGapForExpense(returnReview.data.review, gapMonth, draft.description) : null;

  // Compra no cartão: em qual fatura entra (a real, que pode ser a seguinte se a do ciclo já foi paga) e as parcelas.
  const cardInvoices = useCardInvoices(cardPurchase ? selectedCard : null);
  const installments = /^\d{1,3}$/.test(installmentsText.trim()) ? Number(installmentsText.trim()) : installmentsText.trim() === '' ? 1 : Number.NaN;
  const purchaseAmount = parseBRL(draft.amountText);
  let purchaseText: string | null = null;
  let installmentsLine: string | null = null;
  if (cardPurchase && selectedCard && cardInvoices.data && parsedDate && parsedDate <= today && Number.isInteger(installments) && installments >= 1 && installments <= 48) {
    try {
      // A fatura da compra é sempre a natural; se ela (ou uma parcela adiante) já está paga, o texto é o da recusa do banco.
      purchaseText = purchasePreview(selectedCard, parsedDate, installments, paidInvoiceMonths(cardInvoices.data), today).text;
    } catch {
      purchaseText = null;
    }
  }
  if (cardPurchase && purchaseAmount !== null && purchaseAmount > 0 && purchaseAmount <= MAX_RECORD_CENTS && Number.isInteger(installments) && installments > 1 && installments <= 48) {
    const first = installmentAmounts(purchaseAmount, installments)[0]!;
    if (first >= 1) installmentsLine = installmentsNotice(installments, first);
  }

  // A nota informa uma forma só e ela escolheu "Como você pagou?" (a pessoa ainda não mexeu): a legenda diz de onde veio a escolha.
  const noteForm: PaymentForm | null =
    note && note.paySet !== null && note.paySet === payWith && !payPicked && note.reading.draft.payments.length === 1 ? note.reading.draft.payments[0]! : null;
  const noteSaysCredit = note !== null && paymentChoiceFor(note.reading.draft.payments) === 'cartao';

  const choosePayment = (next: 'dinheiro' | 'cartao') => {
    writtenPay.current = false;
    paymentTouched.current = true;
    payPickedRef.current = true;
    setPayPicked(true);
    setPayWith(next);
    setCardError(undefined);
    setBanner(null);
  };

  // Conta de origem (D-043): "Saiu de" no gasto e "Entrou em" no recebimento. Ao editar, a conta que o registro já tem entra na lista
  // mesmo arquivada. A conta que a nota escolheu leva uma legenda, até a pessoa escolher outra.
  const pickerAccounts = accountsForPicker(personal.accounts, allAccounts.data, mode.type === 'editar' ? mode.record.accountId : null);
  const accountFromNote = note !== null && note.accountSet !== null && note.accountSet === draft.accountId && !accountPicked;
  // D-139: a origem fica sempre depois da data. Com duas ou mais contas, chips; com uma só, o nome em texto ("Saiu de: ..."), sem a
  // frase "Será salvo em". "Cadastrar banco ou carteira" fica nos dois casos (volta com a conta nova escolhida); "Gerenciar" fica em Conta.
  const accountPicker = (
    <View style={{ gap: space[1] }}>
      <AccountPicker
        accounts={pickerAccounts}
        value={draft.accountId}
        label={kind === 'despesa' ? ACCOUNTS_TEXT.out : ACCOUNTS_TEXT.into}
        error={errors.accountId}
        hideManage
        onChange={(id) => {
          accountPickedRef.current = true;
          setAccountPicked(true);
          set('accountId', id ?? '');
        }}
      />
      <LinkButton label={RECORD_LINK_TEXT.registerAccount} style={styles.inlineLink} onPress={registerAccount} />
      {accountFromNote ? (
        <Txt variant="caption" color={colors.textSecondary}>
          {ACCOUNTS_TEXT.fromNote(pickerAccounts.find((a) => a.id === draft.accountId)?.name ?? '')}
        </Txt>
      ) : null}
    </View>
  );

  const formatAmountOnBlur = () => {
    const cents = parseBRL(draft.amountText);
    if (cents !== null && cents > 0 && cents <= MAX_RECORD_CENTS) setDraft((d) => ({ ...d, amountText: centsToInput(cents) }));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={KEYBOARD_BEHAVIOR}>
      <SubHeader
        title={mode.type === 'novo' ? copy.newTitle : copy.editTitle}
        onBack={requestCancel}
        right={<ContextPill label={`Salvando em ${contextName}`} fixed choose={pillControl} locked={pillLocked} />}
      />
      <Screen contentStyle={styles.body}>
        <FormSpaceBanners control={pillControl} />
        {noted ? (
          <Banner tone="sucesso" icon={Check}>
            <MoneyTxt variant="label" color={colors.successText} style={{ fontFamily: fonts.bold }}>
              {noted}
            </MoneyTxt>
          </Banner>
        ) : null}
        {savedBeforeRecord.banner}
        {savedBeforeCard.banner}
        {conflict ? (
          <Banner tone="erro" icon={AlertCircle}>
            <Txt variant="label" color={colors.error}>
              {ERROR_TEXT.versao_desatualizada}
            </Txt>
            <MoneyTxt variant="caption">
              {`Como está agora: ${conflict.description} · ${formatBRL(conflict.amountCents)} · ${formatDateBR(conflict.occurredOn)}`}
            </MoneyTxt>
            <Txt variant="caption">Seu preenchimento foi mantido abaixo.</Txt>
            <Button label="Usar o que preenchi" tone="soft" onPress={applyOverConflict} />
            <Button label="Descartar minhas alterações" tone="ghost" onPress={() => leave(goBack)} />
          </Banner>
        ) : null}

        {mode.type === 'editar' && mode.record.commitmentId && draft.linkKey === currentLink ? (
          <Banner tone="info" icon={Info}>
            <Txt variant="label">
              Este gasto é o pagamento de uma conta a pagar. Mudar valor, data ou conta altera Pago; o valor previsto da conta a pagar não muda.
            </Txt>
          </Banner>
        ) : null}

        {/* O destaque da tela (D-139): o tipo, o valor grande e os atalhos de preenchimento, fora do cartão; os detalhes vêm no cartão,
            abaixo. Abriu o tipo errado (docs/10 A4): o segmento troca sem perder o que foi digitado, só ao anotar um novo, fora da revisão
            dos meses e sem comprovante lido (que já tem a própria troca). */}
        <View style={styles.hero}>
          {mode.type === 'novo' && dayMonth === null && !proof ? (
            <Segmented
              label={RECORD_LINK_TEXT.kindTitle}
              style={styles.kindToggle}
              options={[
                {
                  key: 'despesa',
                  label: business ? BUSINESS_WORDS.outRow : RECORD_LINK_TEXT.kindExpense,
                  selected: kind === 'despesa',
                  onPress: () => kind !== 'despesa' && switchKindKeeping(),
                },
                {
                  key: 'receita',
                  label: business ? BUSINESS_WORDS.inRow : RECORD_LINK_TEXT.kindIncome,
                  selected: kind === 'receita',
                  onPress: () => kind !== 'receita' && switchKindKeeping(),
                },
              ]}
            />
          ) : null}

          {/* Depois da leitura, o bloco "Nota lida" ou "Comprovante lido" vem antes do valor: é de onde os campos saíram. */}
          {proofMode && proof ? (
            <ProofBlock
              draft={proof.draft}
              mismatch={proof.mismatch}
              amountEmpty={draft.amountText.trim() === ''}
              dayEmpty={draft.dateText.trim() === ''}
              descriptionEmpty={draft.description.trim() === ''}
              onSwitch={switchKind}
              onReadAnother={chooseProof}
              readAnotherDisabled={reading}
              onUndo={undoProof}
            />
          ) : scanMode && note ? (
            <NoteBlock
              draft={note.reading.draft}
              issuedOn={note.issuedOn}
              amountEmpty={draft.amountText.trim() === ''}
              dayEmpty={draft.dateText.trim() === ''}
              descriptionEmpty={draft.description.trim() === ''}
              sefaz={note.sefaz}
              sefazMessage={note.sefazMessage}
              webLinkOnly={!sefazReadAvailable()}
              onOpenSefaz={() => {
                const url = note.reading.draft.officialUrl;
                if (url) openOfficialUrl(url).then((ok) => ok || setScanMessage(NOTA_FLOW_TEXT.openFailed));
              }}
              onReadAnother={onScan}
              readAnotherDisabled={reading}
              onUndo={undoNote}
              onInstallments={installmentsFromNote}
            />
          ) : null}

          <TextField
            ref={refs.amountText}
            label="Valor em reais"
            prefix="R$"
            hero
            value={draft.amountText}
            onChangeText={(t) => set('amountText', t)}
            onBlur={formatAmountOnBlur}
            placeholder="0,00"
            keyboardType="decimal-pad"
            inputMode="decimal"
            autoFocus={mode.type === 'novo' && !proof && !note}
            returnKeyType="next"
            onSubmitEditing={() => refs.description.current?.focus()}
            error={errors.amountText}
          />
          <SumValues centered target={refs.amountText} onUse={(t) => set('amountText', t)} />

          {/* Atalhos de preenchimento em pílula (D-139): escanear a nota (gasto), ler o comprovante (recebimento) e escrever uma frase
              (D-135, item 8), que abre o campo no lugar. */}
          {(scanMode && !note && !proof) || (proofMode && !proof && !scanMode) || writtenShown ? (
            <ShortcutRow>
              {scanMode && !note && !proof ? <ScanLine compact onPress={onScan} disabled={reading} /> : null}
              {proofMode && !proof && !scanMode ? <ScanLine compact variant="comprovante" onPress={chooseProof} disabled={reading} /> : null}
              {writtenShown ? (
                <ShortcutPill
                  icon={Pencil}
                  label={WRITTEN_NOTE_TEXT.open}
                  a11y={WRITTEN_NOTE_TEXT.openA11y}
                  expanded={writtenOpen}
                  onPress={() => {
                    setWrittenOpen((o) => !o);
                    if (!writtenOpen) setTimeout(() => writtenRef.current?.focus(), 50);
                  }}
                />
              ) : null}
            </ShortcutRow>
          ) : null}
          {proofMode && !proof && !scanMode ? (
            <Txt variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>
              {COMPROVANTE_TEXT.pillPrivacy}
            </Txt>
          ) : null}
        </View>

        <Card style={{ gap: space[5] }}>
          {/* "Escreva como no Telegram" (D-135, item 8), aberto pelo atalho: o texto preenche, e a pessoa confere e salva. */}
          {writtenShown && writtenOpen ? (
            <View style={{ gap: space[2] }}>
              <TextField
                ref={writtenRef}
                label={WRITTEN_NOTE_TEXT.label}
                value={written}
                onChangeText={(t) => {
                  setWritten(t);
                  if (writtenResult) setWrittenResult(null);
                }}
                placeholder={WRITTEN_NOTE_TEXT.placeholderFor(kind, personal.contextKind)}
                maxLength={WRITTEN_NOTE_MAX}
                autoCorrect={false}
                editable={!busy && !reading}
                returnKeyType="done"
                onSubmitEditing={fillWritten}
              />
              <Button
                label={WRITTEN_NOTE_TEXT.fill}
                accessibilityLabel={WRITTEN_NOTE_TEXT.fillA11y}
                tone="soft"
                disabled={busy || reading}
                onPress={fillWritten}
                style={styles.fillButton}
              />
              {writtenResult ? (
                <Banner tone="info" icon={Info}>
                  <Txt variant="label">
                    {writtenResult.type === 'dica'
                      ? writtenResult.text
                      : writtenResult.space
                        ? WRITTEN_NOTE_TEXT.filledIn(writtenResult.space, cardPurchase ? CARDS_TEXT.expense.saveShort : copy.save)
                        : writtenResult.switched
                          ? WRITTEN_NOTE_TEXT.filledSwitched(copy.newTitle, cardPurchase ? CARDS_TEXT.expense.saveShort : copy.save)
                          : WRITTEN_NOTE_TEXT.filled(cardPurchase ? CARDS_TEXT.expense.saveShort : copy.save)}
                  </Txt>
                </Banner>
              ) : null}
            </View>
          ) : null}
          {reading ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">
                {readingWhat === 'imagem' ? COMPROVANTE_TEXT.workingImage : readingWhat === 'comprovante' ? COMPROVANTE_TEXT.working : NOTA_FLOW_TEXT.pdfWorking}
              </Txt>
            </Banner>
          ) : null}
          {scanMessage ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">{scanMessage}</Txt>
            </Banner>
          ) : null}
          {match ? <AlreadyNotedBanner match={match} /> : null}
          {lookalike ? <LookalikeBanner record={lookalike} onOpen={() => router.push(`/registro/${lookalike.id}`)} /> : null}

          {/* Trocar entre gasto e recebimento ao editar (D-107, item 3), com o efeito no mês. */}
          {mode.type === 'editar' ? (
            <KindChoice
              value={kind}
              onChange={pickKind}
              locked={kindLocked}
              notice={kindSwitchNotice(mode.record.kind, kind, { occurredOn: parsedDate ?? mode.record.occurredOn, nextMonth: draft.nextMonth === true })}
            />
          ) : null}

          <TextField
            ref={refs.description}
            label="Descrição"
            value={draft.description}
            onChangeText={(t) => set('description', t)}
            placeholder={proof ? proof.placeholder : note ? NOTA_FLOW_TEXT.descriptionPlaceholder : kind === 'despesa' ? 'Ex.: Café' : 'Ex.: Salário'}
            maxLength={DESCRIPTION_MAX}
            error={errors.description}
            hint={
              charCount(draft.description) >= 60
                ? `${charCount(draft.description)} de ${DESCRIPTION_MAX} caracteres`
                : (proof ?? note)?.legend && draft.description === (proof ?? note)!.filled.description && draft.description !== ''
                  ? (proof ?? note)!.legend!
                  : undefined
            }
            returnKeyType="done"
          />

          {openSeriesBill && !showLink ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">
                Você tem a conta {openSeriesBill.description} de {billMonth} em aberto. Se este gasto é o pagamento dela, marque a conta como paga
                para não contar duas vezes.
              </Txt>
              <LinkButton
                label={`Abrir a conta de ${billMonth}`}
                style={styles.inlineLink}
                onPress={() => router.push(`/a-pagar/${openSeriesBill.id}`)}
              />
            </Banner>
          ) : null}

          {/* Dinheiro guardado não é gasto (D-027): a descrição lembra reserva, poupança, aporte etc. Só um lembrete, nada é bloqueado. */}
          {kind === 'despesa' && looksLikeSavings(draft.description) ? (
            <Banner tone="info" icon={Info} live={false}>
              <Txt variant="label">{GOALS_TEXT.savingsHint}</Txt>
              <LinkButton label={GOALS_TEXT.savingsHintLink} style={styles.inlineLink} onPress={() => router.navigate('/metas')} />
            </Banner>
          ) : null}

          {gapRow ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">{RETURN_TEXT.dayGapHint(gapRow)}</Txt>
              <LinkButton label={RETURN_TEXT.backToReview} style={styles.inlineLink} onPress={requestCancel} />
            </Banner>
          ) : null}

          {/* Categorias em grade de ícones (D-139). Depois de ler uma nota sem o nome da loja, tocar numa categoria com a descrição vazia
              a preenche com o nome dela. */}
          <View style={{ gap: space[2] }}>
            <CategoryPicker
              categories={categoryList}
              value={draft.category}
              onChange={(c) => {
                if (c === null) set('category', null);
                else if ((note && kind === 'despesa') || proof) setDraft((d) => ({ ...d, category: c, description: descriptionAfterCategory(d.description, c) }));
                else set('category', c);
              }}
            />
            {categorySuggestion ? (
              // Fora do grupo de rádios (é um botão) e sem reservar espaço: aparece quando o nome combina com uma regra ou com a memória.
              <LinkButton
                label={categorySuggestionLabel(categorySuggestion).label}
                accessibilityLabel={categorySuggestionLabel(categorySuggestion).a11y}
                style={styles.inlineLink}
                onPress={() => {
                  set('category', categorySuggestion);
                  announceOnIOS(`Categoria ${categorySuggestion}`);
                }}
              />
            ) : null}
          </View>
          {/* No negócio (D-121), a ajuda curta da categoria escolhida: "Contas do ponto" também na parte da casa usada no trabalho, e as de fora
              da operação dizem por que não entram em Entrou e Saiu, em "Seu negócio". */}
          {business && BUSINESS_TEXT.categoryHint(draft.category) ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {BUSINESS_TEXT.categoryHint(draft.category)}
            </Txt>
          ) : null}
          {/* Marcas da entrada do negócio (D-122): "Mais detalhes (opcional)", com "Teve nota fiscal?" e "Quem pagou". Só na entrada da
              operação do negócio (Vendas, Serviços e Outras entradas), fora dos lados ligados; não mudam nenhum total. */}
          {marksAllowed ? (
            <RecordMarksBlock
              hasInvoice={draft.hasInvoice}
              payerKind={draft.payerKind}
              onInvoice={(v) => setDraft((d) => ({ ...d, hasInvoice: v }))}
              onPayer={(v) => setDraft((d) => ({ ...d, payerKind: v }))}
            />
          ) : null}
          {/* Ao trocar uma entrada marcada para saída, as marcas saem (o banco também as tira). */}
          {business && mode.type === 'editar' && kind === 'despesa' && mode.record.kind === 'receita' && (mode.record.hasInvoice != null || mode.record.payerKind != null) ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {RECORD_MARKS_TEXT.clearedOnExpense}
            </Txt>
          ) : null}
          {/* Uma entrada marcada que passa para uma categoria sem marcas (fora da operação ou sem categoria): elas saem ao salvar. */}
          {business && mode.type === 'editar' && kind === 'receita' && !marksAllowed && (mode.record.hasInvoice != null || mode.record.payerKind != null) ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {RECORD_MARKS_TEXT.clearedOnCategory}
            </Txt>
          ) : null}

          {/* Subcategoria opcional (D-107, item 2): só no gasto com categoria (a compra no cartão fica sem). */}
          {kind === 'despesa' && draft.category !== null && !cardPurchase && !business ? (
            <SubcategoryPicker
              ref={subRef}
              category={draft.category}
              value={draft.subcategory}
              other={draft.subOther}
              memory={subMemory}
              editing={editingSubs}
              error={subError}
              onPick={(value, other) => {
                setDraft((d) => ({ ...d, subcategory: value, subOther: other }));
                setSubError(undefined);
                if (other) setTimeout(() => subRef.current?.focus(), 50);
              }}
              onOtherText={(t) => {
                setDraft((d) => ({ ...d, subcategory: t }));
                setSubError(undefined);
              }}
              onToggleEdit={() => setEditingSubs((e) => !e)}
              onForget={(name) => {
                if (!userId || draft.category === null) return;
                const current = getPrefs(userId);
                if (current) updatePrefs(userId, { subcategories: forgetSubcategory(current.subcategories, draft.category, name) }, persistPrefs);
                if (!draft.subOther && draft.subcategory === name) setDraft((d) => ({ ...d, subcategory: name, subOther: true }));
              }}
            />
          ) : null}

          {dayMode && dayMonth ? (
            <View style={{ gap: space[2] }}>
              <DayField
                inputRef={refs.dateText}
                month={dayMonth}
                kind={kind}
                value={dayText}
                onChange={(t) => {
                  setDayText(t);
                  if (errors.dateText) setErrors((e) => ({ ...e, dateText: undefined }));
                }}
                error={errors.dateText}
              />
              <LinkButton
                label={RETURN_TEXT.otherDate}
                style={styles.inlineLink}
                onPress={() => {
                  // A data do dia já digitado (ou a de hoje) passa para o campo de data comum.
                  if (day && 'date' in day) set('dateText', formatDateBR(day.date));
                  setDayMode(false);
                  setErrors((e) => ({ ...e, dateText: undefined }));
                }}
              />
            </View>
          ) : (
            <View style={{ gap: space[2] }}>
              {/* A data com "Hoje" e "Ontem" na linha do rótulo (D-139): a máscara põe as barras e o erro diz o que falta, sem a dica fixa
                  embaixo. */}
              <TextField
                ref={refs.dateText}
                label={cardPurchase ? CARDS_TEXT.screens.purchaseDateLabel : copy.dateLabel}
                value={draft.dateText}
                onChangeText={(t) => set('dateText', maskDateBR(t))}
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={10}
                error={errors.dateText}
                accessory={
                  <>
                    <Chip compact label="Hoje" selected={draft.dateText === formatDateBR(today)} onPress={() => set('dateText', formatDateBR(today))} />
                    <Chip
                      compact
                      label="Ontem"
                      selected={draft.dateText === formatDateBR(addDays(today, -1))}
                      onPress={() => set('dateText', formatDateBR(addDays(today, -1)))}
                    />
                  </>
                }
              />
              {futureExpense ? (
                <LinkButton
                  label={FUTURE_EXPENSE_TEXT.toCommitment}
                  accessibilityLabel={FUTURE_EXPENSE_TEXT.toCommitmentA11y}
                  style={styles.inlineLink}
                  onPress={toCommitment}
                />
              ) : null}
              {nextMonthShown && parsedDate ? (
                <SettingSwitch
                  label={NEXT_MONTH_TEXT.toggle}
                  caption={NEXT_MONTH_TEXT.caption(parsedDate, today)}
                  value={draft.nextMonth === true}
                  onChange={(v) => setDraft((d) => ({ ...d, nextMonth: v }))}
                />
              ) : null}
            </View>
          )}

          {/* A origem do dinheiro depois da data, no gasto e no recebimento (revisão das telas, 16/11/2026). */}
          {cardMode ? (
            <View style={{ gap: space[3] }}>
              <ChoiceGroup label={CARDS_TEXT.screens.payHow}>
                <Chip label={CARDS_TEXT.expense.cash} selected={payWith === 'dinheiro'} onPress={() => choosePayment('dinheiro')} />
                <Chip label={CARDS_TEXT.expense.credit} selected={payWith === 'cartao'} onPress={() => choosePayment('cartao')} />
              </ChoiceGroup>
              {noteForm && !(noteSaysCredit && cards.isSuccess && activeCards.length === 0) ? (
                <Txt variant="caption" color={colors.textSecondary}>
                  {NOTA_PAYMENT_TEXT.fromNote(noteForm)}
                </Txt>
              ) : null}
              {payWith === 'dinheiro' ? accountPicker : null}

              {payWith === 'cartao' ? (
                cards.isPending ? (
                  <Txt variant="label" color={colors.textSecondary}>
                    Carregando seus cartões…
                  </Txt>
                ) : cards.isError ? (
                  <Banner tone="erro" icon={AlertCircle}>
                    <Txt variant="label" color={colors.error}>
                      {ERROR_TEXT.carregar_falhou}
                    </Txt>
                    <Button label="Tentar de novo" tone="soft" onPress={() => cards.refetch()} />
                  </Banner>
                ) : activeCards.length === 0 ? (
                  <Banner tone="info" icon={Info} live={false}>
                    <Txt variant="label">{noteSaysCredit ? NOTA_PAYMENT_TEXT.creditNoCard : CARDS_TEXT.screens.noCardsInline}</Txt>
                    {cardError ? (
                      <Txt variant="label" color={colors.error} accessibilityRole="alert">
                        {cardError}
                      </Txt>
                    ) : null}
                    <Button
                      ref={registerCardRef}
                      label={CARDS_TEXT.expense.registerCard}
                      tone="soft"
                      onPress={() => {
                        registering.current = activeCards.map((c) => c.id);
                        router.push({ pathname: '/cartoes/novo', params: { origem: 'gasto' } });
                      }}
                    />
                  </Banner>
                ) : (
                  <>
                    {activeCards.length > 1 ? (
                      <ChoiceGroup label={CARDS_TEXT.expense.chooseCard} error={cardError}>
                        {activeCards.map((c) => (
                          <Chip
                            key={c.id}
                            label={cardTitle(c)}
                            selected={selectedCard?.id === c.id}
                            onPress={() => {
                              paymentTouched.current = true;
                              payPickedRef.current = true;
                              setPayPicked(true);
                              setChosenCardId(c.id);
                              setCardError(undefined);
                            }}
                          />
                        ))}
                      </ChoiceGroup>
                    ) : null}
                    {/* Cadastrar e voltar (D-107): o cartão novo vem escolhido ao voltar, com o preenchimento guardado. */}
                    <LinkButton
                      label={RECORD_LINK_TEXT.registerAnotherCard}
                      style={styles.inlineLink}
                      onPress={() => {
                        registering.current = activeCards.map((c) => c.id);
                        router.push({ pathname: '/cartoes/novo', params: { origem: 'gasto' } });
                      }}
                    />
                    <TextField
                      ref={installmentsRef}
                      label={CARDS_TEXT.expense.installments}
                      value={installmentsText}
                      onChangeText={(t) => {
                        setInstallmentsText(t.replace(/\D/g, '').slice(0, 2));
                        setInstallmentsError(undefined);
                      }}
                      keyboardType="number-pad"
                      inputMode="numeric"
                      maxLength={2}
                      placeholder="1"
                      hint={CARDS_TEXT.expense.installmentsHint}
                      error={installmentsError}
                    />
                    {purchaseText || installmentsLine ? (
                      <Banner tone="info" icon={Info} live={false}>
                        {purchaseText ? <Txt variant="label">{purchaseText}</Txt> : null}
                        {installmentsLine ? (
                          <MoneyTxt variant="label" style={tabular}>
                            {installmentsLine}
                          </MoneyTxt>
                        ) : null}
                      </Banner>
                    ) : null}
                    {/* A compra no cartão conta em Pago só com a fatura paga: só nas primeiras vezes (D-140, decisão do Enzo). */}
                    {cardNoteFirstTimes ? (
                      <Txt variant="caption" color={colors.textSecondary}>
                        {CARDS_TEXT.screens.cardPurchaseNote}
                      </Txt>
                    ) : null}
                  </>
                )
              ) : null}
            </View>
          ) : null}

          {!cardMode && !cardPurchase ? accountPicker : null}

          {/* O que este gasto pagou? (D-107, item 1): com "Crédito e parcelas" ou quando alguma conta em aberto parece com o gasto. */}
          {showLink ? (
            <PaymentLinkBlock
              options={linkOptions}
              value={draft.linkKey}
              onChange={(key) => setDraft((d) => ({ ...d, linkKey: key }))}
              loading={openBills.isPending}
              linkedNow={currentLink}
              onRegisterCommitment={() => registerBill('conta')}
              onRegisterInstallment={() => registerBill('parcelamento')}
            />
          ) : null}

          {/* Rendimento de investimento (D-107, item 4): só no recebimento do espaço Pessoal. */}
          {incomeShown ? (
            <InvestmentIncomeBlock
              on={draft.incomeOn}
              onToggle={(next) => {
                setDraft((d) => ({ ...d, incomeOn: next, investmentId: next ? (d.investmentId ?? (investmentChoices.length === 1 ? investmentChoices[0]!.id : null)) : null }));
                setIncomeError(undefined);
              }}
              investments={investmentChoices}
              value={draft.investmentId}
              onChange={(id) => {
                setDraft((d) => ({ ...d, investmentId: id }));
                setIncomeError(undefined);
              }}
              onRegister={() => {
                registeringInvestments.current = new Set((investments.data ?? []).map((i) => i.id));
                // origem=registro: depois de criar, o investimento volta para cá (como conta a pagar, cartão e banco ou carteira).
                router.push({ pathname: '/investimento/novo', params: { origem: 'registro' } });
              }}
              error={incomeError}
              removing={mode.type === 'editar' && (mode.record.investmentId ?? null) !== null}
            />
          ) : null}

          {note && dateOutsideNoteMonth(parsedDate, note.reading.draft.month) ? (
            <Txt variant="label" color={colors.textSecondary}>
              {dateOutsideNoteMonth(parsedDate, note.reading.draft.month)}
            </Txt>
          ) : null}

          {movesMonth && parsedDate ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">
                O registro sai de {formatMonthBR(recordMonth(mode.record)).toLowerCase()} e passa a contar em{' '}
                {formatMonthBR(countedMonth ?? monthOf(parsedDate)).toLowerCase()}.
              </Txt>
            </Banner>
          ) : null}
        </Card>
      </Screen>

      {/* Rodapé fixo: a ação principal fica sempre visível, acima do teclado. */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        <View style={styles.footerInner}>
          {banner ? (
            <Banner tone="erro" icon={AlertCircle}>
              <Txt variant="label" color={colors.error}>
                {banner}
              </Txt>
            </Banner>
          ) : null}
          {dayMode ? (
            // Modo "Dia": "Salvar e anotar outro" mantém o formulário (tipo, conta e mês); "Salvar" volta à revisão.
            <View style={styles.footerRow}>
              <Button
                label={RETURN_TEXT.saveAndAnother}
                tone="soft"
                disabled={busy}
                onPress={() => submit(undefined, true)}
                style={styles.save}
              />
              <Button
                label={banner && !conflict ? 'Tentar de novo' : RETURN_TEXT.save}
                busy={busy}
                busyLabel="Salvando…"
                onPress={() => submit()}
                style={styles.save}
              />
            </View>
          ) : (
            <View style={styles.footerRow}>
              <Button label="Cancelar" tone="ghost" onPress={requestCancel} style={styles.cancel} />
              <Button
                label={banner && !conflict ? 'Tentar de novo' : cardPurchase ? CARDS_TEXT.expense.saveShort : copy.save}
                accessibilityLabel={cardPurchase && !busy && !(banner && !conflict) ? CARDS_TEXT.expense.save : undefined}
                busy={busy}
                busyLabel="Salvando…"
                disabled={Boolean(pillControl?.pending)}
                onPress={() => submit()}
                style={styles.save}
              />
            </View>
          )}
        </View>
      </View>

      {scanMode ? (
        <>
          <ScanSheet visible={sheetOpen} cameraAvailable={cameraOk} showCameraIntro={!cameraUsed} onChoose={chooseScan} onClose={() => setSheetOpen(false)} />
          <CameraModal
            visible={cameraOpen}
            contextName={contextName}
            onCode={onCameraCode}
            onPdf={() => {
              setCameraOpen(false);
              afterModal(choosePdf);
            }}
            onPaste={() => {
              setCameraOpen(false);
              afterModal(openPaste);
            }}
            onProof={() => {
              setCameraOpen(false);
              afterModal(chooseProof);
            }}
            onClose={() => setCameraOpen(false)}
          />
          <ChoiceDialog
            visible={proofChoice}
            title={kind === 'despesa' ? COMPROVANTE_TEXT.chooseTitleExpense : COMPROVANTE_TEXT.chooseTitle}
            choices={[
              { label: COMPROVANTE_TEXT.chooseGallery, tone: 'brand', onPress: () => { setProofChoice(false); afterModal(() => void chooseProofPdf('galeria')); } },
              { label: COMPROVANTE_TEXT.chooseCamera, tone: 'soft', onPress: () => { setProofChoice(false); afterModal(() => void chooseProofPdf('camera')); } },
              { label: COMPROVANTE_TEXT.choosePdf, tone: 'soft', onPress: () => { setProofChoice(false); afterModal(() => void chooseProofPdf('arquivo')); } },
            ]}
            onCancel={() => setProofChoice(false)}>
            <Txt variant="caption" color={colors.textSecondary}>
              {COMPROVANTE_TEXT.chooseIntro}
            </Txt>
          </ChoiceDialog>
          <PasteModal
            visible={pasteOpen}
            message={pasteMessage}
            boleto={pasteBoleto}
            demo={auth.mode === 'demo' && user?.email === DEMO_EMAIL}
            onSubmit={submitPaste}
            onExample={readExample}
            onBoleto={() => {
              setPasteOpen(false);
              afterModal(() => router.push({ pathname: '/a-pagar/nova', params: spaceParam }));
            }}
            onClose={() => setPasteOpen(false)}
          />
        </>
      ) : null}

      <ConfirmDialog
        visible={Boolean(confirmDiscard)}
        title="Descartar o preenchimento?"
        cancelLabel="Continuar editando"
        confirmLabel="Descartar alterações"
        onCancel={() => setConfirmDiscard(null)}
        onConfirm={() => {
          const action = confirmDiscard;
          setConfirmDiscard(null);
          if (action) leave(action);
        }}>
        <UnsavedChangesText kind={personal.contextKind} businessName={personal.businessName} />
      </ConfirmDialog>
    </KeyboardAvoidingView>
  );
}

/**
 * Campo "Dia" do modo "Dia": só o dia, com o mês fechado como sufixo ("/06/2026"), dica e erro ligados ao campo (o
 * erro é anunciado ao aparecer, como nos campos de texto).
 */
function DayField({
  inputRef,
  month,
  kind,
  value,
  onChange,
  error,
}: {
  inputRef: React.RefObject<TextInput | null>;
  month: IsoMonth;
  kind: RecordKind;
  value: string;
  onChange: (text: string) => void;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);
  const id = useId().replace(/:/g, '');
  const hint = RETURN_TEXT.dayHint(kind, month);
  const aria = { 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-erro` : `${id}-dica` } as object;
  return (
    <View style={{ gap: space[2] }}>
      <Txt variant="label" style={{ fontFamily: fonts.bold }}>
        {RETURN_TEXT.dayLabel}
      </Txt>
      {/* A caixa toda leva o foco ao campo (o dia é só 1 ou 2 algarismos); sem papel próprio para o leitor de tela. */}
      <Pressable
        accessible={false}
        tabIndex={-1}
        onPress={() => inputRef.current?.focus()}
        style={[ui.input, focused && ui.inputFocused, error ? ui.inputError : null]}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={`${RETURN_TEXT.dayLabel} de ${formatMonthYearBR(month)}`}
          accessibilityHint={error ?? hint}
          value={value}
          onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 2))}
          placeholder="DD"
          placeholderTextColor={colors.placeholder}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={2}
          {...aria}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.dayInput, dayFit(value)]}
        />
        <Txt color={colors.textSecondary} style={tabular} accessibilityElementsHidden importantForAccessibility="no">
          {RETURN_TEXT.daySuffix(month)}
        </Txt>
      </Pressable>
      {error ? (
        <Animated.View entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)}>
          <Txt variant="label" color={colors.error} accessibilityLiveRegion="polite" accessibilityRole="alert" nativeID={`${id}-erro`}>
            {error}
          </Txt>
        </Animated.View>
      ) : (
        <Txt variant="caption" color={colors.textSecondary} nativeID={`${id}-dica`}>
          {hint}
        </Txt>
      )}
    </View>
  );
}

/**
 * Campo do dia: a largura do que está escrito (1 ou 2 algarismos, ou "DD"), na letra do aparelho. O campo continua com 44 px ou mais, e
 * a margem negativa leva a parte vazia para baixo do respiro da caixa: o dia fica no começo, colado ao sufixo.
 */
function dayFit(value: string): { width: number; marginLeft: number } {
  const used = (value.length === 0 ? 26 : value.length * 10) * PixelRatio.getFontScale();
  const width = Math.max(44, Math.ceil(used) + 2);
  return { width, marginLeft: -Math.max(0, width - Math.ceil(used) - 2) };
}

const styles = StyleSheet.create({
  body: { padding: space[5], gap: space[4], paddingBottom: space[6] },
  // Só o dia (1 ou 2 algarismos), alinhado à direita e colado ao sufixo "/06/2026". O campo tem pelo menos 44 px (alvo de toque), e a
  // parte vazia à esquerda fica por baixo do respiro da caixa (dayFit), para o dia não parecer solto no meio (revisão de 23/11/2026).
  // Sem respiro lateral próprio: no Android, o tema põe um por padrão e cortaria o número.
  dayInput: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    alignSelf: 'stretch',
    paddingVertical: space[3],
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    outlineStyle: 'none',
  } as object,
  // O destaque (D-139): o tipo, o valor e os atalhos, sobre o fundo da tela, antes do cartão dos detalhes.
  hero: { gap: space[3], paddingTop: space[1], paddingBottom: space[2] },
  kindToggle: { alignSelf: 'center', width: '100%', maxWidth: 360 },

  inlineLink: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  fillButton: { alignSelf: 'flex-start' },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3], paddingHorizontal: space[5] },
  footerInner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space[3] },
  footerRow: { flexDirection: 'row', gap: space[3], alignItems: 'center' },
  cancel: { alignSelf: 'auto', flexGrow: 0 },
  save: { alignSelf: 'auto', flex: 1 },
});
