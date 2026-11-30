import {
  ANNUAL_SERIES_ERROR_TEXT,
  BOLETO_TEXT,
  boletoGaps,
  contextCategories,
  COMMITMENT_ERROR_TEXT,
  COMMITMENT_NOTICE_TEXT,
  COMMITMENT_FIELD_ORDER,
  DESCRIPTION_MAX,
  MAX_RECORD_CENTS,
  NO_CATEGORY_LABEL,
  UNCERTAIN_TEXT,
  addDays,
  annualYearLabelOf,
  centsToInput,
  charCount,
  dueKindOfSeries,
  effectiveOverdue,
  fieldForErrorCode,
  formatBRL,
  formatDateBR,
  formatListDate,
  formatMonthBR,
  formatMonthName,
  isRepoError,
  maskDateBR,
  monthOf,
  dropAttempts,
  keyForSend,
  newOperationKey,
  recordUncertain,
  refuseKey,
  reconcileStep,
  relevantAttempts,
  repeatAfterSaved,
  settleSlot,
  spaceSnapshot,
  parseBRL,
  parseDateBR,
  validateCommitmentDraft,
  type BoletoReading,
  type Commitment,
  type CommitmentDraft,
  type CommitmentInput,
  type DraftField,
  type FieldErrors,
  type PendingAttempt,
  RECORD_LINK_TEXT,
} from '@clarevo/core';
import { useQueryClient } from '@tanstack/react-query';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import * as Haptics from 'expo-haptics';
import { AlertCircle, Info } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BoletoReader } from '@/components/boleto-scan';
import { ConfirmDialog } from '@/components/dialog';
import { FormSpaceBanners } from '@/components/form-space-parts';
import { ContextPill, SubHeader } from '@/components/header';
import { MoneyTxt } from '@/components/money-text';
import { useSavedBefore } from '@/components/saved-before';
import { SumValues } from '@/components/sum-values';
import { ChoiceGroup, ofSeries, SERIES_NOUN } from '@/components/series-parts';
import { TermHint } from '@/components/term-hint';
import { Banner, Button, Card, Chip, LinkButton, Screen, TextField, Txt } from '@/components/ui';
import { UnsavedChangesText } from '@/components/context-text';
import { flash } from '@/lib/flash';
import { KEYBOARD_BEHAVIOR } from '@/lib/keyboard';
import { explanationHref } from '@/lib/learn';
import { useAttemptSlot, useCreateCommitment, useLimitWatch, useUpdateCommitment, withNotice, type WorkSpace } from '@/state/data';
import type { FormSpaceControl } from '@/state/form-space';
import { useRepo, useSession } from '@/state/session';
import { colors, fonts, space } from '@/theme/tokens';

export type CommitmentFormMode =
  | { type: 'nova'; prefill?: Partial<CommitmentInput>; /** Veio de Anotar gasto ("Cadastrar conta a pagar", D-107): depois de salvar, volta para lá. */ backToRecord?: boolean }
  /** informValue: "Informar o valor da conta" numa conta estimada (valor vazio com foco; envia amountIsEstimate: false). */
  | { type: 'editar'; commitment: Commitment; informValue?: boolean };

/** Descrição que sugere fatura de cartão: pagar a fatura como conta a pagar contaria as compras duas vezes. */
const INVOICE_HINT = /\bfatura\b|cart[aã]o/i;

const commitmentText = (code: string) =>
  code in COMMITMENT_ERROR_TEXT ? COMMITMENT_ERROR_TEXT[code as keyof typeof COMMITMENT_ERROR_TEXT] : COMMITMENT_ERROR_TEXT.salvar_falhou;

/** "novembro" no ano de hoje; "janeiro de 2027" em outro ano. */
const monthWord = (dueOn: string, today: string) => `${formatMonthName(monthOf(dueOn))}${dueOn.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${dueOn.slice(0, 4)}`}`;

/**
 * Anotar e editar conta a pagar. Mesmos cuidados do RecordForm: rascunho preservado, chave por conteúdo e reconciliação.
 * Conta de gasto fixo ("Só esta conta"): o vencimento fica no mesmo mês (o banco recusa outro mês) e a conta passa a ser
 * alterada só neste mês. "Informar o valor da conta" tira a marca de estimado, mesmo com o valor igual à estimativa.
 * `spaceControl` (D-133, 30/11/2026): numa conta nova, a pílula "Salvando em ..." troca o espaço do formulário; a categoria que não
 * existe no espaço novo volta para "Sem categoria", e o resto do que foi digitado fica.
 */
export function CommitmentForm({ mode, space: personal, spaceControl }: { mode: CommitmentFormMode; space: WorkSpace; spaceControl?: FormSpaceControl }) {
  const { today } = useSession();
  const repo = useRepo();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const create = useCreateCommitment();
  const update = useUpdateCommitment();
  const limitWatch = useLimitWatch();
  const qc = useQueryClient();

  const contextId = mode.type === 'nova' ? personal.contextId : mode.commitment.contextId;
  const contextName = personal.contextName;
  /** Conta de gasto fixo em edição: o número e o mês nunca mudam. */
  const occurrence = mode.type === 'editar' && mode.commitment.series ? mode.commitment : null;
  const occurrenceMonth = occurrence ? monthOf(occurrence.dueOn) : null;
  const informValue = mode.type === 'editar' && Boolean(mode.informValue) && mode.commitment.amountIsEstimate;

  // O inicial já inclui o preenchimento da rota: abrir preenchido e sair sem mexer não pede confirmação.
  const initial = useMemo<CommitmentDraft>(() => {
    if (mode.type === 'editar') {
      const c = mode.commitment;
      // Informar o valor: o campo abre vazio, para a estimativa não passar por valor da conta.
      return { description: c.description, amountText: informValue ? '' : centsToInput(c.amountCents), dateText: formatDateBR(c.dueOn), category: c.category };
    }
    const p = mode.prefill ?? {};
    return {
      description: p.description ?? '',
      amountText: p.amountCents ? centsToInput(p.amountCents) : '',
      dateText: p.dueOn ? formatDateBR(p.dueOn) : '',
      category: p.category ?? null,
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [draft, setDraft] = useState<CommitmentDraft>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [retry, setRetry] = useState(false);
  const [conflict, setConflict] = useState<Commitment | null>(null);
  const [paidElsewhere, setPaidElsewhere] = useState(false);
  // Versão e vencimento de base: os da versão em que as alterações serão aplicadas.
  const [base, setBase] = useState(mode.type === 'editar' ? { version: mode.commitment.version, dueOn: mode.commitment.dueOn } : null);
  const [busy, setBusy] = useState(false);
  const [leaveTo, setLeaveTo] = useState<null | (() => void)>(null);
  const [confirmDiscard, setConfirmDiscard] = useState<null | (() => void)>(null);

  // A chave do envio e as tentativas com resultado incerto, da mais antiga para a mais recente. Numa conta nova, ficam na memória do
  // app (CL-03 e CL-19): sair do formulário e anotar de novo confere a tentativa anterior e reusa a chave.
  const attempts = useAttemptSlot(mode.type === 'nova' ? 'conta-a-pagar:nova' : undefined);
  const refs = {
    description: useRef<TextInput>(null),
    amountText: useRef<TextInput>(null),
    dateText: useRef<TextInput>(null),
    accountId: useRef<TextInput>(null),
  } satisfies Record<DraftField, React.RefObject<TextInput | null>>;

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const editingId = mode.type === 'editar' ? mode.commitment.id : null;
  // A pílula troca o espaço só numa conta nova (D-133, 30/11/2026). Enquanto salva e enquanto uma tentativa com resultado incerto não foi
  // conferida, a pílula não troca: o que a falha de conexão pode ter gravado é do espaço de agora.
  const pillControl = mode.type === 'nova' ? spaceControl : undefined;
  const pillLocked = busy || relevantAttempts(attempts).length > 0;

  // Outro espaço pela pílula: a categoria que não existe no espaço novo volta para "Sem categoria".
  const shownContext = useRef(personal.contextId);
  useEffect(() => {
    if (mode.type !== 'nova' || shownContext.current === personal.contextId) return;
    shownContext.current = personal.contextId;
    const list = contextCategories(personal.contextKind, 'despesa');
    setDraft((d) => (d.category !== null && !list.includes(d.category) ? { ...d, category: null } : d));
    setErrors((e) => ({ ...e, category: undefined }));
    setBanner(null);
  }, [personal.contextId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sair com alterações não salvas pede confirmação (voltar, gesto, botão do sistema).
  usePreventRemove(dirty && !leaveTo, ({ data }) => {
    setConfirmDiscard(() => () => navigation.dispatch(data.action));
  });

  useEffect(() => {
    if (leaveTo) leaveTo();
  }, [leaveTo]);

  const leave = (fn: () => void) => setLeaveTo(() => fn);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(editingId ? `/a-pagar/${editingId}` : '/a-pagar'));

  // "Esta conta a pagar já tinha sido salva. Anotar outra igual?" (CL-03 e CL-19): uma tentativa de visita anterior achada gravada não
  // conclui sozinha. O aviso sai da tela quando o preenchimento muda.
  const watchKey = JSON.stringify(draft);
  const savedBefore = useSavedBefore<{ id: string; attempt: PendingAttempt }>(
    'conta-a-pagar',
    watchKey,
    {
      onView: (saved) => {
        settleSlot(attempts);
        leave(() => router.replace(`/a-pagar/${saved.id}`));
      },
      onAnother: (saved) => {
        repeatAfterSaved(attempts, saved.attempt);
        submit();
      },
    },
    busy,
  );

  // "Ler boleto" (D-078 G): a leitura e os campos de antes dela, para "Desfazer leitura".
  const [boleto, setBoleto] = useState<{ reading: BoletoReading; before: CommitmentDraft } | null>(null);
  const applyBoleto = (reading: BoletoReading) => {
    // "Desfazer leitura" volta ao que estava antes da primeira leitura; a leitura nova vale sobre o que está nos campos agora (o
    // que a pessoa digitou depois da primeira leitura continua).
    const before = boleto ? boleto.before : draft;
    setBoleto({ reading, before });
    setDraft((d) => ({
      ...d,
      amountText: reading.amountCents !== null ? centsToInput(reading.amountCents) : d.amountText,
      dateText: reading.dueOn ? formatDateBR(reading.dueOn) : d.dateText,
      description: d.description.trim() === '' && reading.description ? reading.description : d.description,
    }));
    setErrors({});
    // O primeiro campo que falta recebe o foco: valor, depois vencimento, depois descrição.
    setTimeout(() => {
      if (reading.amountCents === null) refs.amountText.current?.focus();
      else if (reading.dueOn === null) refs.dateText.current?.focus();
      else if (draft.description.trim() === '' && !reading.description) refs.description.current?.focus();
    }, 50);
  };
  const undoBoleto = () => {
    if (!boleto) return;
    setDraft(boleto.before);
    setBoleto(null);
  };

  const set = <K extends keyof CommitmentDraft>(k: K, v: CommitmentDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const focusFirst = (errs: FieldErrors) => {
    const first = COMMITMENT_FIELD_ORDER.find((f) => errs[f]);
    if (first) refs[first].current?.focus();
  };

  const finish = (id: string, notice: string | null = null) => {
    // Confirmação tátil só depois da gravação confirmada.
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (mode.type === 'nova') {
      flash.set(withNotice(COMMITMENT_NOTICE_TEXT.saved, notice));
      // Cadastrar e voltar (D-107): de volta ao gasto, que escolhe a conta nova em "O que este gasto pagou?".
      if (mode.backToRecord && router.canGoBack()) leave(() => router.back());
      else leave(() => router.replace(`/a-pagar/${id}`));
    } else {
      flash.set(withNotice(informValue ? COMMITMENT_NOTICE_TEXT.valueInformed : COMMITMENT_NOTICE_TEXT.updated, notice));
      leave(() => (router.canGoBack() ? router.back() : router.replace(`/a-pagar/${id}`)));
    }
  };

  const send = async (key: string, input: CommitmentInput, version: number) => {
    if (mode.type === 'nova') return create.mutateAsync({ key, contextId, input });
    return update.mutateAsync({ key, id: mode.commitment.id, version, input });
  };

  /**
   * Resultado de rede incerto: antes de repetir, conferir se alguma tentativa anterior foi gravada (`reconcileStep`, no núcleo).
   * - Gravada e excluída depois: não conta como salva (a tentativa é esquecida e o envio segue com chave nova).
   * - Gravada em uma visita anterior ao formulário, ou em outro espaço que o do formulário agora (D-133: a pílula trocou o espaço depois
   *   da falha): não conclui sozinha nem edita a do outro espaço. Devolve `asked` e o formulário pergunta ("Esta conta a pagar já tinha
   *   sido salva. Anotar outra igual?").
   * - Gravada nesta visita: se o preenchimento mudou depois da falha, aplica o preenchimento atual como edição dessa mesma conta a
   *   pagar (nunca cria uma segunda).
   * Devolve o ID, ou null se nada foi gravado. As tentativas só são esquecidas depois que a leitura e a edição de acompanhamento dão
   * certo: se uma delas falhar, a próxima tentativa reconcilia de novo em vez de repetir a criação.
   */
  const reconcile = async (input: CommitmentInput, snapshot: string): Promise<{ id: string; asked: PendingAttempt | null } | null> => {
    for (const attempt of [...relevantAttempts(attempts, snapshot)].reverse()) {
      const op = await repo.findCommitmentOperation(attempt.key);
      if (!op || (op.action !== 'criar_compromisso' && op.action !== 'editar_compromisso')) continue;
      qc.invalidateQueries({ queryKey: ['commitments'] });
      qc.invalidateQueries({ queryKey: ['commitment', op.commitmentId] });
      const current = await repo.getCommitment(op.commitmentId);
      if (!current) {
        dropAttempts(attempts, (a) => a.key === attempt.key);
        continue;
      }
      const step = reconcileStep(attempt, snapshot, current.contextId, contextId);
      if (step === 'ask') return { id: op.commitmentId, asked: attempt };
      if (step === 'done') {
        settleSlot(attempts);
        return { id: op.commitmentId, asked: null };
      }
      const saved = await update.mutateAsync({ key: newOperationKey(), id: current.id, version: current.version, input });
      settleSlot(attempts);
      return { id: saved.commitment.id, asked: null };
    }
    return null;
  };

  /** Versão desatualizada na edição: recarrega e mostra o que mudou, sem perder o preenchimento. */
  const showConflict = async (id: string) => {
    try {
      const current = await repo.getCommitment(id);
      qc.invalidateQueries({ queryKey: ['commitments'] });
      if (!current) {
        setBanner(COMMITMENT_ERROR_TEXT.nao_encontrado);
        return;
      }
      qc.setQueryData(['commitment', current.id], current);
      if (current.status === 'quitado') setPaidElsewhere(true);
      else setConflict(current);
    } catch {
      setBanner(`${COMMITMENT_ERROR_TEXT.versao_desatualizada} ${COMMITMENT_ERROR_TEXT.carregar_falhou}`);
    }
  };

  const submit = async (override?: { version: number; dueOn: string }) => {
    // Envio repetido bloqueado enquanto o anterior não termina; com a troca de espaço em andamento, "Salvar" espera o espaço abrir.
    if (busy || pillControl?.pending) return;
    const current = override ?? base;
    const v = validateCommitmentDraft(draft, today, { originalDueOn: current?.dueOn });
    if (!v.ok) {
      setErrors(v.errors);
      focusFirst(v.errors);
      return;
    }
    // Conta de gasto fixo: o vencimento fica no mês dela (o banco confere de novo).
    if (occurrenceMonth && monthOf(v.input.dueOn) !== occurrenceMonth) {
      const errs = { dateText: annualName ? ANNUAL_SERIES_ERROR_TEXT.vencimento_fora_do_mes : COMMITMENT_ERROR_TEXT.vencimento_fora_do_mes };
      setErrors(errs);
      focusFirst(errs);
      return;
    }
    const input: CommitmentInput = informValue ? { ...v.input, amountIsEstimate: false } : v.input;
    setErrors({});
    setBanner(null);
    setPaidElsewhere(false);
    setBusy(true);
    const version = current?.version ?? 0;
    // O espaço vai no conteúdo (D-133): o mesmo preenchimento em outro espaço é outra conta, nunca a de antes da troca.
    const snapshot = spaceSnapshot(contextId, input, version);
    try {
      if (relevantAttempts(attempts, snapshot).length > 0) {
        const found = await reconcile(input, snapshot);
        if (found?.asked) {
          // Uma tentativa de visita anterior foi gravada: a pessoa escolhe entre ver a conta e anotar outra igual.
          setRetry(false);
          savedBefore.show({ id: found.id, attempt: found.asked }, watchKey);
          return;
        }
        if (found) {
          setRetry(false);
          finish(found.id);
          return;
        }
      }
      // Repete a chave se o conteúdo é o mesmo da última tentativa; com outro conteúdo, sempre uma chave nova (mesmo se a última
      // tentativa for de uma visita anterior, que não conta como relevante: a chave antiga voltaria como chave_reutilizada).
      const key = keyForSend(attempts, snapshot);
      // Aviso do limite pessoal (D-041): o comprometido dos próximos meses antes de gravar, para ver se algum mês passou a ficar acima.
      const limitBefore = await limitWatch.before(contextId);
      try {
        const saved = await send(key, input, version);
        settleSlot(attempts);
        setRetry(false);
        finish(saved.commitment.id, await limitWatch.after(limitBefore));
      } catch (e) {
        if (isRepoError(e) && e.code !== 'rede' && e.code !== 'desconhecido') {
          refuseKey(attempts);
          setRetry(false);
          const field = fieldForErrorCode(e.code);
          if (field && COMMITMENT_FIELD_ORDER.includes(field)) {
            const errs = {
              [field]: e.code === 'vencimento_fora_do_mes' && annualName ? ANNUAL_SERIES_ERROR_TEXT.vencimento_fora_do_mes : commitmentText(e.code),
            };
            setErrors(errs);
            focusFirst(errs);
            return;
          }
          if (e.code === 'versao_desatualizada' && editingId) {
            await showConflict(editingId);
            return;
          }
          if (e.code === 'compromisso_quitado') {
            setPaidElsewhere(true);
            return;
          }
          setBanner(commitmentText(e.code));
          return;
        }
        // Falha de rede: a gravação pode ou não ter acontecido. Guardar a tentativa para reconciliar.
        recordUncertain(attempts, key, snapshot);
        // Se foi gravada, a lista e o Resumo que ficaram abertos recarregam e mostram a conta.
        qc.invalidateQueries({ queryKey: ['commitments'] });
        if (editingId) qc.invalidateQueries({ queryKey: ['commitment', editingId] });
        setRetry(true);
        setBanner(UNCERTAIN_TEXT.movimentos);
      }
    } catch (e) {
      // Falhou a reconciliação: a tentativa pendente continua guardada e é conferida de novo na próxima vez.
      setRetry(true);
      if (isRepoError(e) && e.code === 'compromisso_quitado') {
        setPaidElsewhere(true);
        return;
      }
      setBanner(isRepoError(e) && e.code !== 'rede' && e.code !== 'desconhecido' ? commitmentText(e.code) : UNCERTAIN_TEXT.movimentos);
    } finally {
      setBusy(false);
    }
  };

  const applyOverConflict = () => {
    if (!conflict) return;
    const next = { version: conflict.version, dueOn: conflict.dueOn };
    setBase(next);
    setConflict(null);
    submit(next);
  };

  const requestCancel = () => {
    if (dirty) setConfirmDiscard(() => goBack);
    else goBack();
  };

  const formatAmountOnBlur = () => {
    const cents = parseBRL(draft.amountText);
    if (cents !== null && cents > 0 && cents <= MAX_RECORD_CENTS) setDraft((d) => ({ ...d, amountText: centsToInput(cents) }));
  };

  /** "Todo mês", "Todo ano" e "Parcelado": abrem o formulário de série com o que já foi digitado (valores válidos, campo a campo). */
  const toSeries = (tipo: 'mensal' | 'anual' | 'parcelada') => {
    // O cadastro abre no mesmo espaço deste formulário (D-133, 30/11/2026).
    const params: Record<string, string> = { tipo, espaco: personal.contextKind };
    const description = draft.description.trim();
    if (description) params.descricao = description;
    const cents = parseBRL(draft.amountText);
    if (cents !== null && cents > 0 && cents <= MAX_RECORD_CENTS) params.valor = String(cents);
    if (draft.category) params.categoria = draft.category;
    const due = parseDateBR(draft.dateText);
    if (due) params.vencimento = due;
    // O que foi digitado aqui segue para o cadastro, que pede "Descartar o preenchimento?" antes de sair, como este pediria.
    if (dirty) params.origem = 'digitado';
    leave(() => router.replace({ pathname: '/gastos-fixos/novo', params }));
  };

  // Avisos ao vivo (informativos; a validação continua no salvar).
  const dueOn = parseDateBR(draft.dateText);
  // Vencida de verdade (D-061): em dia que não é útil, só depois do próximo dia útil; conta do ano, depois da data.
  const alreadyDue = dueOn !== null && effectiveOverdue(dueOn, occurrence?.series ? dueKindOfSeries(occurrence.series.kind) : 'conta', today);
  // Conta de gasto fixo não muda de mês: em vez do aviso, o salvar mostra o erro no campo.
  const movesFrom = !occurrence && base && dueOn && monthOf(dueOn) !== monthOf(base.dueOn) ? monthOf(base.dueOn) : null;
  const looksLikeInvoice = INVOICE_HINT.test(draft.description);
  const occurrenceWord = occurrence ? monthWord(occurrence.dueOn, today) : '';
  const occurrenceKind = occurrence?.series?.kind ?? 'mensal';
  const seriesNoun = SERIES_NOUN[occurrenceKind];
  /** Conta do ano: "a conta de 2027" (cota única) ou "a parcela 3 de 2027". */
  const annualName = (() => {
    if (!occurrence?.series || occurrence.series.kind !== 'anual') return null;
    const label = annualYearLabelOf(occurrence)!;
    const k = occurrence.series.partsPerYear ?? 1;
    const part = ((occurrence.series.number - 1) % k) + 1;
    return k === 1 ? `a conta de ${label}` : `a parcela ${part} de ${label}`;
  })();
  const tomorrow = addDays(today, 1);
  // Atalhos de vencimento: numa conta de gasto fixo, só os que ficam no mês dela.
  const showToday = !occurrenceMonth || monthOf(today) === occurrenceMonth;
  const showTomorrow = !occurrenceMonth || monthOf(tomorrow) === occurrenceMonth;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={KEYBOARD_BEHAVIOR}>
      <SubHeader
        title={mode.type === 'nova' ? 'Anotar conta a pagar' : informValue ? 'Informar o valor da conta' : 'Editar conta a pagar'}
        onBack={requestCancel}
        right={<ContextPill label={`Salvando em ${contextName}`} fixed choose={pillControl} locked={pillLocked} />}
      />
      <Screen contentStyle={styles.body}>
        <FormSpaceBanners control={pillControl} />
        {conflict ? (
          <Banner tone="erro" icon={AlertCircle}>
            <Txt variant="label" color={colors.error}>
              {COMMITMENT_ERROR_TEXT.versao_desatualizada}
            </Txt>
            <MoneyTxt variant="caption">
              {`Como está agora: ${conflict.description} · ${formatBRL(conflict.amountCents)} · vence em ${formatListDate(conflict.dueOn, today)}`}
            </MoneyTxt>
            <Txt variant="caption">Seu preenchimento foi mantido abaixo.</Txt>
            <Button label="Usar o que preenchi" tone="soft" onPress={applyOverConflict} />
            <Button label="Descartar minhas alterações" tone="ghost" onPress={() => leave(goBack)} />
          </Banner>
        ) : null}
        {paidElsewhere && editingId ? (
          <Banner tone="erro" icon={AlertCircle}>
            <Txt variant="label" color={colors.error}>
              {COMMITMENT_ERROR_TEXT.compromisso_quitado}
            </Txt>
            <Button label="Ver conta a pagar" tone="soft" onPress={() => leave(goBack)} />
          </Banner>
        ) : null}

        <Card style={{ gap: space[4] }}>
          {/* Ler boleto: a primeira linha do cartão, como "Escanear nota fiscal" no gasto (revisão das telas, 16/11/2026). */}
          {mode.type === 'nova' ? (
            <View style={{ gap: space[2] }}>
              <BoletoReader today={today} disabled={busy} onRead={applyBoleto} />
              {boleto ? (
                <Banner tone="info" icon={Info}>
                  <MoneyTxt variant="label" style={{ fontFamily: fonts.bold }} accessibilityLiveRegion="polite">
                    {BOLETO_TEXT.readLine(boleto.reading)}
                  </MoneyTxt>
                  {boletoGaps(boleto.reading, today).map((gap) => (
                    <Txt key={gap} variant="label">
                      {gap}
                    </Txt>
                  ))}
                  {boletoGaps(boleto.reading, today).length === 0 ? <Txt variant="label">{BOLETO_TEXT.filled}</Txt> : null}
                  <Txt variant="caption" color={colors.textSecondary}>
                    {BOLETO_TEXT.privacy}
                  </Txt>
                  <LinkButton label={BOLETO_TEXT.undo} onPress={undoBoleto} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
                </Banner>
              ) : null}
            </View>
          ) : null}
          {mode.type === 'nova' ? (
            <>
              <ChoiceGroup label="Com que frequência?">
                <Chip label="Só uma vez" selected onPress={() => {}} />
                <Chip label="Todo mês" selected={false} onPress={() => toSeries('mensal')} />
                <Chip label="Todo ano" selected={false} onPress={() => toSeries('anual')} />
                <Chip label="Parcelado" selected={false} onPress={() => toSeries('parcelada')} />
              </ChoiceGroup>
              <TermHint term="Gasto fixo" slug="gasto-fixo" />
            </>
          ) : null}
          <Txt variant="caption" color={colors.textSecondary}>
            Prevista · só entra em Pago quando for marcada como paga
          </Txt>
          {occurrence ? (
            <Txt variant="label" color={colors.textSecondary}>
              {annualName
                ? informValue
                  ? `Informe o valor que veio n${annualName}. Ela deixa de ser estimada.`
                  : `Só ${annualName}. Ela fica marcada como alterada só nesta conta; a conta do ano continua igual nas outras.`
                : informValue
                  ? `Informe o valor que veio na conta de ${occurrenceWord}. Ela deixa de ser estimada.`
                  : `Só a conta de ${occurrenceWord}. Ela fica marcada como alterada só neste mês; o ${seriesNoun} continua igual nos outros meses.`}
            </Txt>
          ) : null}

          <TextField
            ref={refs.description}
            label="Descrição"
            value={draft.description}
            onChangeText={(t) => set('description', t)}
            placeholder="Ex.: Internet"
            maxLength={DESCRIPTION_MAX}
            autoFocus={mode.type === 'nova' && !mode.prefill?.description}
            error={errors.description}
            hint={charCount(draft.description) >= 60 ? `${charCount(draft.description)} de ${DESCRIPTION_MAX} caracteres` : undefined}
            returnKeyType="next"
            onSubmitEditing={() => refs.amountText.current?.focus()}
          />

          {looksLikeInvoice ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">
                Se as compras do cartão já foram anotadas como gastos, não anote a fatura como conta a pagar: ao pagar, o valor contaria duas
                vezes em Pago.
              </Txt>
              <LinkButton label="Fatura sem contar duas vezes" style={styles.inlineLink} onPress={() => router.push(explanationHref('fatura'))} />
            </Banner>
          ) : null}

          <TextField
            ref={refs.amountText}
            label="Valor em reais"
            prefix="R$"
            value={draft.amountText}
            onChangeText={(t) => set('amountText', t)}
            onBlur={formatAmountOnBlur}
            placeholder="0,00"
            keyboardType="decimal-pad"
            inputMode="decimal"
            large
            autoFocus={informValue}
            error={errors.amountText}
            moneyHint
            hint={
              informValue
                ? `A estimativa era ${formatBRL(occurrence?.amountCents ?? 0)}.`
                : occurrence?.amountIsEstimate
                  ? `Valor estimado pela referência ${ofSeries(occurrenceKind)}. Para tirar a marca de estimado, use Informar o valor da conta.`
                  : 'Valor previsto. Ao marcar como paga, você informa o valor que saiu da conta.'
            }
          />
          <SumValues target={refs.amountText} onUse={(t) => set('amountText', t)} />

          <View style={{ gap: space[2] }}>
            <TextField
              ref={refs.dateText}
              label="Data de vencimento"
              value={draft.dateText}
              onChangeText={(t) => set('dateText', maskDateBR(t))}
              placeholder="DD/MM/AAAA"
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={10}
              error={errors.dateText}
              hint={
                occurrence
                  ? annualName
                    ? `O vencimento fica em ${occurrenceWord}. Para mudar o dia de todos os anos, edite a conta do ano.`
                    : `O vencimento fica em ${occurrenceWord}. Para mudar o dia de todos os meses, edite o ${seriesNoun}.`
                  : 'Digite só os números.'
              }
            />
            {showToday || showTomorrow ? (
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Atalhos de vencimento">
                {showToday ? (
                  <Chip label="Hoje" selected={draft.dateText === formatDateBR(today)} onPress={() => set('dateText', formatDateBR(today))} />
                ) : null}
                {showTomorrow ? (
                  <Chip label="Amanhã" selected={draft.dateText === formatDateBR(tomorrow)} onPress={() => set('dateText', formatDateBR(tomorrow))} />
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={{ gap: space[2] }} accessibilityRole="radiogroup" accessibilityLabel="Categoria">
            <Txt variant="label" style={{ fontFamily: fonts.bold }}>
              Categoria
            </Txt>
            <View style={styles.chips}>
              <Chip label={NO_CATEGORY_LABEL} selected={draft.category === null} onPress={() => set('category', null)} />
              {contextCategories(personal.contextKind, 'despesa').map((c) => (
                <Chip key={c} label={c} selected={draft.category === c} onPress={() => set('category', c)} />
              ))}
            </View>
          </View>

          {alreadyDue ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">Esta conta a pagar já venceu. Ela aparece como vencida até ser marcada como paga.</Txt>
            </Banner>
          ) : null}
          {movesFrom && dueOn ? (
            <Banner tone="info" icon={Info}>
              <Txt variant="label">
                A conta a pagar sai de {formatMonthBR(movesFrom).toLowerCase()} e passa a contar em {formatMonthBR(monthOf(dueOn)).toLowerCase()}.
              </Txt>
            </Banner>
          ) : null}
        </Card>

        <Txt variant="label" color={colors.textSecondary}>
          Será salva em <Txt variant="label" style={{ fontFamily: fonts.bold }}>{contextName}</Txt> como conta a pagar prevista.
        </Txt>
        {mode.type === 'nova' && mode.backToRecord ? (
          <Txt variant="label" color={colors.textSecondary}>
            {RECORD_LINK_TEXT.registerBackHint}
          </Txt>
        ) : null}
        <LinkButton
          label="Como uma conta a pagar entra no mês?"
          color={colors.textSecondary}
          onPress={() => router.push(explanationHref('realizado-previsto'))}
        />
      </Screen>

      {/* Rodapé fixo: a ação principal fica sempre visível, acima do teclado. */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[3]) }]}>
        <View style={styles.footerInner}>
          {savedBefore.banner}
          {banner ? (
            <Banner tone="erro" icon={AlertCircle}>
              <Txt variant="label" color={colors.error}>
                {banner}
              </Txt>
            </Banner>
          ) : null}
          <View style={styles.footerRow}>
            <Button label="Cancelar" tone="ghost" onPress={requestCancel} style={styles.cancel} />
            <Button
              label={retry ? 'Tentar de novo' : 'Salvar conta a pagar'}
              busy={busy}
              busyLabel="Salvando…"
              disabled={Boolean(pillControl?.pending)}
              onPress={() => submit()}
              style={styles.save}
            />
          </View>
        </View>
      </View>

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

const styles = StyleSheet.create({
  body: { padding: space[5], gap: space[4], paddingBottom: space[6] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  inlineLink: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3], paddingHorizontal: space[5] },
  footerInner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space[3] },
  footerRow: { flexDirection: 'row', gap: space[3], alignItems: 'center' },
  cancel: { alignSelf: 'auto', flexGrow: 0 },
  save: { alignSelf: 'auto', flex: 1 },
});
