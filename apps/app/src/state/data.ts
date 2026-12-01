import {
  ESSENTIAL_LOOKBACK_MONTHS,
  INSTALLMENT_NATURES,
  SIGNUP_SOURCE_QUERY_KEY,
  activeAccounts,
  addDays,
  contextKindOfItem,
  contextName,
  addMonths,
  annualCommitmentIds,
  budgetNotice,
  buildSeuMes,
  buildFinancialCalendar,
  categoryRefunds,
  categoryBreakdown,
  committedEvolutionPoints,
  committedGoalLines,
  deviceTimeZone,
  evolutionExplanation,
  evolutionMonths,
  essentialMonthly,
  goalPlan,
  isRefusal,
  isRepoError,
  includesCardPurchases,
  isSavingsStepDone,
  lastIncomeReferenceChangeAt,
  limitCrossing,
  loadInvoices,
  loadEvolutionGaps,
  loadInvoicesOfRecords,
  paidCategoryParts,
  signupSourceRefused,
  signupSourceSaved,
  phase3ClosedMonths,
  receiptKeyValid,
  receivedCategoryBreakdown,
  receivedCategoryParts,
  reserveEssentialBaseCents,
  seriesDebtDrafts,
  seriesEnded,
  loadReturnReview,
  monthOf,
  newAttemptSlot,
  newOperationKey,
  organizeGoals,
  slotKeys,
  type AttemptSlot,
  type OperationAttempt,
  paymentsForecast,
  plannedForGoals,
  projectCommitted,
  returnWindow,
  savedInMonth,
  countedGoalMovements,
  savingsCardState,
  savingsEvolutionPoints,
  searchFilterOf,
  suggestReference,
  summarizeBudget,
  summarizeCard,
  summarizeCommitted,
  summarizeMonth,
  summarizeToPay,
  upcomingCommittedMonths,
  type AccountAction,
  type AccountInput,
  type AccountStatus,
  type AffectedRef,
  type Card,
  type CardAction,
  type CardChargeInput,
  type CardEntry,
  type CardEntryInput,
  type CardInput,
  type CardPurchaseInput,
  type CardRefundInput,
  type CardStatus,
  type CardSummary,
  type CardWrite,
  type CategoryBudget,
  type CategoryPart,
  type CategoryShare,
  type Cents,
  type Commitment,
  type CommitmentInput,
  type CommitmentLimit,
  type CommitmentWrite,
  type CommittedGoalLines,
  type CommittedProjection,
  type CommittedSummary,
  type EssentialEstimate,
  type EvolutionExplainPlan,
  type EvolutionExplanation,
  type EvolutionMetric,
  type EvolutionWindow,
  type FinancialCalendar,
  type MonthOverview,
  type Phase3Point,
  type BusinessMonth,
  type BusinessOutLine,
  type BusinessYear,
  type ContextKind,
  type FamilyRole,
  type FinancialRecord,
  type Goal,
  type GoalAction,
  type GoalInput,
  type GoalMovement,
  type GoalMovementInput,
  type GoalMovementKind,
  type GoalPlan,
  type GoalStatus,
  type GoalValueSource,
  type GoalWrite,
  type ImportDestination,
  type ImportItem,
  type IncomeReference,
  type InvoiceItem,
  type InvoicePaymentWrite,
  type Invoice,
  type SeuMesView,
  type IsoDate,
  type IsoMonth,
  type LimitWatchMonth,
  type LinkableRecord,
  type MonthBudgetLine,
  type NewGoalInput,
  type MonthCheckKind,
  type OccurrenceMode,
  type PaymentInput,
  type PersonalSpace,
  type PaymentsForecast,
  type ReceiptMatch,
  type RecordInput,
  type RecordKind,
  type ReferenceSuggestion,
  type ReturnDecision,
  type ReturnReview,
  type ReturnReviewState,
  type SavingsAnswer,
  type SavingsCardState,
  type SavingsCheck,
  type SignupSourceOption,
  type SearchParams,
  type SeriesAction,
  type SeriesDebtDraft,
  type SeriesEditInput,
  type SeriesInput,
  type SeriesWrite,
  nextMonthAllowed,
  businessMonth,
  businessMonths,
  businessTopOut,
  businessYear,
  businessYearMarks,
  type BusinessYearMarks,
} from '@clarevo/core';
import { useMutation, useQueries, useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { createContext, use, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

import { pendingAttempts } from '@/lib/pending-attempts';
import { valuesHidden } from '@/lib/privacy';
import { useAccessCanWrite } from '@/state/access';
import { useBusiness } from '@/state/business';
import { useFamily } from '@/state/family';
import { useRepo, useSession } from '@/state/session';

/** Lista, detalhe e totais leem a mesma origem: os registros do contexto no mês. */
export function useSpace() {
  const repo = useRepo();
  const { user } = useSession();
  return useQuery({ queryKey: ['space', user?.id], queryFn: () => repo.getSpace() });
}

/**
 * O contexto em que as telas trabalham (D-055): o Pessoal ou, com a Família escolhida no seletor, a Família. Tem a forma do
 * espaço pessoal, com o contexto escolhido à frente: `contextId` é o contexto das leituras e gravações, `accounts` são as contas
 * ativas dele (a principal primeiro) e `personalContextId` continua sendo o Pessoal, para o que é só da pessoa (exportar, lembretes).
 */
export interface WorkSpace extends PersonalSpace {
  contextId: string;
  contextKind: ContextKind;
  /** "Pessoal", "Família" ou o nome do negócio (D-113): o nome do contexto nas pílulas e nos avisos dos formulários. */
  contextName: string;
  /** O nome que a Família recebeu ("Casa Lima"); nulo no Pessoal e no negócio. */
  familyName: string | null;
  /** O nome do negócio ("Sacolé da Mãe", D-113); nulo no Pessoal e na Família. */
  businessName: string | null;
  /** Papel no contexto: titular no Pessoal; titular, membro ou leitor na Família e no negócio (D-120). */
  role: FamilyRole;
  /** Quem só lê a Família ou o negócio (leitor) não anota, nem quem está em só ver e exportar (assinatura paga, D-083). */
  canWrite: boolean;
}

/** Resultado de useWork: a parte de UseQueryResult que as telas usam. */
export interface WorkResult {
  data: WorkSpace | undefined;
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  /** Uma leitura (o espaço ou as contas do contexto) está em andamento, inclusive a que repete uma que falhou. */
  isFetching: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
}

/**
 * O espaço de trabalho de um tipo de contexto, com as contas dele. A Família só vale com a Família carregada; sem ela, o Pessoal.
 * É o corpo de useWork (o contexto do seletor) e de useWorkFor (o contexto de um item).
 */
/** O espaço de trabalho de um contexto fixo (Investimentos usa sempre o Pessoal, D-093). */
export function useWorkOf(kind: SpaceKind): WorkResult {
  const space = useSpace();
  const family = useFamily();
  const business = useBusiness();
  const familyId = kind === 'familia' ? family.data?.context.id : undefined;
  const businessId = kind === 'negocio' ? business.data?.id : undefined;
  const accounts = useAccounts(familyId ?? businessId);
  const personal = space.data;
  const fam = family.data;
  const biz = business.data;
  const otherAccounts = accounts.data;
  const accessCanWrite = useAccessCanWrite();
  const data = useMemo((): WorkSpace | undefined => {
    if (!personal) return undefined;
    if (kind === 'familia' && fam) {
      if (!otherAccounts) return undefined;
      return {
        ...personal,
        accounts: activeAccounts(otherAccounts),
        contextId: fam.context.id,
        contextKind: 'familia',
        contextName: contextName('familia'),
        familyName: fam.context.name,
        businessName: null,
        role: fam.role,
        canWrite: fam.role !== 'leitor' && accessCanWrite,
      };
    }
    // Espaço Negócio (D-113): quem criou administra; no negócio compartilhado (D-116, D-120), quem só vê não anota, como na Família.
    if (kind === 'negocio' && biz) {
      if (!otherAccounts) return undefined;
      return {
        ...personal,
        accounts: activeAccounts(otherAccounts),
        contextId: biz.id,
        contextKind: 'negocio',
        contextName: contextName('negocio', biz.name),
        familyName: null,
        businessName: biz.name,
        role: biz.role,
        canWrite: biz.role !== 'leitor' && accessCanWrite,
      };
    }
    return {
      ...personal,
      contextId: personal.personalContextId,
      contextKind: 'pessoal',
      contextName: contextName('pessoal'),
      familyName: null,
      businessName: null,
      role: 'titular',
      canWrite: accessCanWrite,
    };
  }, [personal, kind, fam, biz, otherAccounts, accessCanWrite]);
  const other = (kind === 'familia' && Boolean(fam)) || (kind === 'negocio' && Boolean(biz));
  const loadingOther = other && accounts.isPending;
  const failed = space.isError || (other && accounts.isError);
  return {
    data,
    isPending: space.isPending || loadingOther,
    isError: failed,
    isSuccess: data !== undefined,
    isFetching: space.isFetching || (other && accounts.isFetching),
    error: (space.error ?? accounts.error) as Error | null,
    refetch: () => (space.isError ? space.refetch() : other && accounts.isError ? accounts.refetch() : space.refetch()),
  };
}

/**
 * O contexto escolhido ("Pessoal | Família", `useView().space`) com as contas dele. Todas as telas que leem ou gravam um contexto
 * usam isto no lugar de `useSpace`. As telas de UM item (pagar, editar) usam `useWorkFor`, com o contexto do item.
 */
export function useWork(): WorkResult {
  const { space: kind } = useView();
  return useWorkOf(kind);
}

/**
 * O espaço de trabalho do contexto de um item (a conta a pagar, o registro), e não o do seletor: as contas oferecidas e o rótulo
 * "Salvando em" são os do contexto do item. Recarregar `/a-pagar/<id de conta da Família>/pagar` com o seletor em Pessoal oferecia as
 * contas do Pessoal, e o banco recusava com `conta_invalida`. Sem o item ainda (`contextId` indefinido) ou com um contexto que não
 * é o Pessoal nem a Família da pessoa, vale o contexto do seletor (a tela mostra o "não encontrado" de sempre); enquanto a Família
 * carrega, fica pendente, sem mostrar as contas do Pessoal.
 */
export function useWorkFor(contextId: string | undefined): WorkResult {
  const selected = useWork();
  const space = useSpace();
  const family = useFamily();
  const business = useBusiness();
  const kind = contextKindOfItem(contextId, space.data?.personalContextId, family.data?.context.id, business.data?.id);
  const ofItem = useWorkOf(kind ?? 'pessoal');
  if (kind) return ofItem;
  if (contextId && ((family.isPending && family.fetchStatus !== 'idle') || (business.isPending && business.fetchStatus !== 'idle'))) {
    return { ...selected, data: undefined, isPending: true, isSuccess: false };
  }
  return selected;
}

/**
 * Contas não excluídas do contexto (D-043): ativas, a principal primeiro, e arquivadas. Os seletores usam as ativas de `useSpace`;
 * esta lista serve à tela de contas e aos nomes (inclusive da arquivada, de um registro antigo).
 */
export function useAccounts(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['accounts', contextId], queryFn: () => repo.listAccounts(contextId!), enabled: Boolean(contextId) });
}

export function useMonthRecords(contextId: string | undefined, month: IsoMonth) {
  const repo = useRepo();
  const query = useQuery({
    queryKey: ['records', contextId, month],
    queryFn: () => repo.listRecords(contextId!, month),
    enabled: Boolean(contextId),
  });
  // Os totais do mês só são refeitos quando os registros mudam (não a cada quadro da tela, com centenas de lançamentos).
  const data = query.data;
  const summary = useMemo(() => (data && contextId ? summarizeMonth(data, contextId, month) : null), [data, contextId, month]);
  return { ...query, summary };
}

/**
 * Buscar em Movimentos (D-045). Dois pedidos só de leitura: os registros (gastos, recebimentos e pagamentos de conta e de
 * fatura) e, quando a busca olha o cartão, as compras no cartão, cada um com até 1.000 linhas. A chave leva o filtro do servidor
 * (período, tipo, categoria, conta e valor) e nunca o texto buscado, que é filtrado no aparelho e fica só na memória da tela.
 * `params` nulo (valor digitado inválido) não consulta. As chaves começam por 'records' e 'cards', então toda escrita de
 * registro, de pagamento ou de cartão recarrega a busca aberta.
 */
export function useRecordSearch(contextId: string | undefined, params: SearchParams | null) {
  const repo = useRepo();
  const { today } = useSession();
  const filter = params ? searchFilterOf(params, today) : null;
  const withCards = params !== null && includesCardPurchases(params);
  const records = useQuery({
    queryKey: ['records', 'search', contextId, filter],
    queryFn: () => repo.searchRecords(contextId!, filter!),
    enabled: Boolean(contextId) && filter !== null,
  });
  const purchases = useQuery({
    queryKey: ['cards', 'search', contextId, filter],
    queryFn: () => repo.searchCardPurchases(contextId!, filter!),
    enabled: Boolean(contextId) && filter !== null && withCards,
  });
  return { records, purchases, withCards };
}

/**
 * Recebido e Pago por mês, de `from` a `to` (até 12 meses), para a tela Evolução (D-057): `months_overview`, a mesma soma de
 * `month_totals` do Resumo, com a contagem de lançamentos e o mês sem lançamento com valor 0 e contagem 0. O banco confere a
 * permissão (na Família, a mesma de ler os registros) e recusa sem leitura: isso é erro, nunca "sem registros". A chave começa por
 * 'records': toda escrita de registro, pagamento, fatura ou importação recarrega a tela aberta (T26).
 */
export function useMonthsOverview(contextId: string | undefined, from: IsoMonth, to: IsoMonth) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['records', 'overview', contextId, from, to],
    queryFn: () => repo.monthsOverview(contextId!, from, to),
    enabled: Boolean(contextId),
  });
}

/**
 * A linha de `months_overview` de um mês (D-060, "Conferi este mês"): a contagem de recebimentos e de gastos e as marcas que valem, para a
 * tela de Pago e Recebido do mês e para a revisão dos últimos meses. A mesma chave da Evolução ('records', 'overview'), então toda
 * escrita de registro e toda marca nova recarregam. `undefined` enquanto carrega ou se a leitura falhou: a tela não mostra a conferência
 * sem ela (nunca um "conferido" que não foi lido).
 */
export function useMonthCheckRow(contextId: string | undefined, month: IsoMonth) {
  const query = useMonthsOverview(contextId, month, month);
  return { ...query, row: query.data?.find((r) => r.month === month) };
}

/**
 * Meses fechados com sinal de lacuna para a Evolução (D-057, D04): número de gasto fixo, parcelamento ou conta do ano sem conta
 * registrada, ou conta em aberto vencida no mês (`loadEvolutionGaps`). Só depois da sincronização do dia, como a revisão dos últimos
 * meses: sem ela, uma conta que a geração ainda vai criar apareceria como lacuna. É só um aviso, que a tela nunca espera: enquanto
 * a leitura não termina, ou se ela falha (ou se a série é inconsistente), o gráfico sai sem o aviso. A chave começa por 'returnReview',
 * que toda escrita invalida (a conta paga, criada ou excluída muda o sinal na hora).
 */
export function useEvolutionGaps(contextId: string | undefined, windowMonths: EvolutionWindow = 12) {
  const repo = useRepo();
  const { today } = useSession();
  const sync = useSeriesSync(contextId);
  // Com 24 ou 36 meses (D-105), o aviso cobre a janela inteira; até 12, a mesma leitura (e a mesma chave) de sempre.
  const span = windowMonths > 12 ? windowMonths : 12;
  const query = useQuery({
    queryKey: ['returnReview', 'evolucao', contextId, today, ...(span > 12 ? [span] : [])],
    queryFn: (): Promise<IsoMonth[]> => loadEvolutionGaps(repo, contextId!, monthOf(today), span),
    enabled: Boolean(contextId) && synced(sync),
  });
  return useMemo((): IsoMonth[] => (query.isError ? [] : (query.data ?? [])), [query.isError, query.data]);
}

/** Resultado da sincronização do dia: contas de gastos fixos criadas e, entre elas, as já vencidas. */
export interface SeriesSyncResult {
  created: number;
  createdOverdue: number;
}

/**
 * Cria as contas dos gastos fixos do contexto que entram na janela de hoje (do mês anterior ao seguinte).
 * Uma vez por dia e por contexto: a chave inclui hoje, e a geração no banco é idempotente. As escritas de gasto fixo
 * não pedem outra: create_series, update_series_from e end_series já criam as contas da janela na mesma transação.
 * As contagens se somam no mesmo dia, para a faixa "O Clarevo criou 2 contas..." não sumir depois de uma
 * nova sincronização que não cria nada (por exemplo, ao tentar de novo depois de uma falha).
 */
export function useSeriesSync(contextId: string | undefined) {
  const repo = useRepo();
  const qc = useQueryClient();
  const { today } = useSession();
  const queryKey = ['seriesSync', contextId, today];
  return useQuery({
    queryKey,
    queryFn: async (): Promise<SeriesSyncResult> => {
      const r = await repo.syncSeriesOccurrences(contextId!);
      if (r.created > 0) {
        // Listas carregadas antes desta sincronização (por exemplo, na virada do dia) recarregam.
        qc.invalidateQueries({ queryKey: ['commitments'] });
        qc.invalidateQueries({ queryKey: ['series'] });
        // Uma conta criada agora deixa de ser "sem conta registrada" na revisão dos últimos meses.
        qc.invalidateQueries({ queryKey: ['returnReview'] });
      }
      const prev = qc.getQueryData<SeriesSyncResult>(queryKey);
      return prev ? { created: prev.created + r.created, createdOverdue: prev.createdOverdue + r.createdOverdue } : r;
    },
    enabled: Boolean(contextId),
    staleTime: Infinity,
  });
}

/** Consulta que só vale depois da sincronização do dia. Se a sincronização falha, falha inteira (nunca lista ou total parcial). */
export type SyncedQuery<T> = {
  isFetching: boolean;
  /** Tenta de novo a sincronização, se foi ela que falhou; senão, a consulta. */
  refetch: () => Promise<unknown>;
} & (
  | { data: T; error: null; isPending: false; isError: false; isSuccess: true }
  | { data: undefined; error: Error | null; isPending: boolean; isError: boolean; isSuccess: false }
);

/** A sincronização do dia já terminou bem uma vez: uma nova tentativa que falha depois não desfaz as contas criadas. */
const synced = (sync: UseQueryResult<SeriesSyncResult>) => sync.data !== undefined;

function afterSync<T>(sync: UseQueryResult<SeriesSyncResult>, query: UseQueryResult<T>): SyncedQuery<T> {
  const done = synced(sync);
  const refetch = () => (!done ? sync.refetch() : query.refetch());
  const isFetching = sync.isFetching || query.isFetching;
  // Sincronização já feita prevalece: uma falha dela em segundo plano não apaga listas carregadas. Uma falha da
  // própria consulta continua mostrando erro (por exemplo, depois de um pagamento), nunca um total antigo.
  if (done && query.isSuccess) return { data: query.data, error: null, isPending: false, isError: false, isSuccess: true, isFetching, refetch };
  const error = !done && sync.isError ? sync.error : query.isError ? query.error : null;
  return { data: undefined, error, isPending: !error, isError: Boolean(error), isSuccess: false, isFetching, refetch };
}

/**
 * Contas a pagar com vencimento no mês (abertas e pagas), as pagas com data de pagamento no mês e as abertas de outros meses;
 * o total sai de summarizeToPay. Só depois da sincronização dos gastos fixos do dia: sem ela, o total poderia faltar uma conta.
 */
export function useCommitments(contextId: string | undefined, month: IsoMonth) {
  const repo = useRepo();
  const { today } = useSession();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['commitments', contextId, month],
    queryFn: () => repo.listCommitments(contextId!, month),
    enabled: Boolean(contextId) && synced(sync),
  });
  const result = afterSync(sync, query);
  const data = result.data;
  const summary = useMemo(() => (data && contextId ? summarizeToPay(data, contextId, month, today) : null), [data, contextId, month, today]);
  return { ...result, summary };
}

export function useCommitment(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['commitment', id], queryFn: () => repo.getCommitment(id!), enabled: Boolean(id) });
}

export function useRecord(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['record', id], queryFn: () => repo.getRecord(id!), enabled: Boolean(id) });
}

/** Depois de gravar, os totais de todos os meses afetados são recarregados. */
function useInvalidate() {
  const qc = useQueryClient();
  return (record: FinancialRecord, deleted = false) => {
    // O detalhe mostra na hora a versão confirmada pelo servidor; listas e totais recarregam.
    if (deleted) qc.invalidateQueries({ queryKey: ['record', record.id], refetchType: 'none' });
    else qc.setQueryData(['record', record.id], record);
    qc.invalidateQueries({ queryKey: ['records'] });
    // Editar ou excluir o gasto de uma conta a pagar muda a conta (versão, reabertura): sempre recarregar.
    qc.invalidateQueries({ queryKey: ['commitments'] });
    qc.invalidateQueries({ queryKey: ['commitment'] });
    // Reabrir a conta de um gasto fixo muda as contagens e a lista de contas da série.
    if (record.commitmentId) qc.invalidateQueries({ queryKey: ['series'] });
    // Pagamento de fatura (a conta, a data e a faturas mudam) e gasto com nota (o aviso "já anotada" muda): cartões recarregam.
    if (record.invoice || record.receiptKey) qc.invalidateQueries({ queryKey: ['cards'] });
    // A entrada de um "a receber" (D-122): excluir a devolve para "aberto"; editar muda o valor e a data mostrados como recebidos.
    if (record.receivableId) {
      qc.invalidateQueries({ queryKey: ['receivables'] });
      qc.invalidateQueries({ queryKey: ['receivable'] });
    }
    // Toda escrita muda a revisão dos últimos meses (atividade, recebimentos e gastos do mês).
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

export function useCreateRecord() {
  const repo = useRepo();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; kind: RecordKind; input: RecordInput }) =>
      repo.createRecord(v.key, v.contextId, v.kind, v.input),
    onSuccess: (r) => invalidate(r),
  });
}

export function useUpdateRecord() {
  const repo = useRepo();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: RecordInput }) =>
      repo.updateRecord(v.key, v.id, v.version, v.input),
    onSuccess: (r) => invalidate(r),
  });
}

export function useDeleteRecord() {
  const repo = useRepo();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteRecord(v.key, v.id, v.version),
    onSuccess: (r) => invalidate(r, true),
  });
}

// ---------------------------------------------------------------------------
// Contas a pagar
// ---------------------------------------------------------------------------

/** Depois de gravar uma conta a pagar; pagar e desfazer também mexem no gasto e nos totais realizados. */
function useInvalidateCommitment() {
  const qc = useQueryClient();
  return (w: CommitmentWrite, deleted = false) => {
    if (deleted) qc.invalidateQueries({ queryKey: ['commitment', w.commitment.id], refetchType: 'none' });
    else qc.setQueryData(['commitment', w.commitment.id], w.commitment);
    qc.invalidateQueries({ queryKey: ['commitments'] });
    // Conta de gasto fixo: pagar, desfazer, alterar ou excluir só este mês muda a série (contagens, números pulados).
    if (w.commitment.series) qc.invalidateQueries({ queryKey: ['series'] });
    if (w.record) {
      qc.invalidateQueries({ queryKey: ['records'] });
      qc.invalidateQueries({ queryKey: ['record', w.record.id] });
    }
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

export function useCreateCommitment() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; input: CommitmentInput }) => repo.createCommitment(v.key, v.contextId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUpdateCommitment() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: CommitmentInput }) =>
      repo.updateCommitment(v.key, v.id, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useDeleteCommitment() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteCommitment(v.key, v.id, v.version),
    onSuccess: (w) => invalidate(w, true),
  });
}

export function usePayCommitment() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: PaymentInput }) =>
      repo.payCommitment(v.key, v.id, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUndoCommitmentPayment() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.undoCommitmentPayment(v.key, v.id, v.version),
    onSuccess: (w) => invalidate(w),
  });
}

/**
 * Gasto ligado ao que pagou (D-107): ligar um gasto que já existe a uma conta a pagar ou à fatura de um cartão, e desligar mantendo o
 * gasto. Todo dado que o vínculo muda é lido de novo: o gasto, as contas a pagar, as séries, os cartões e as faturas e a revisão.
 */
export function useRecordLinks() {
  const repo = useRepo();
  const qc = useQueryClient();
  const after = (record: FinancialRecord) => {
    qc.setQueryData(['record', record.id], record);
    qc.invalidateQueries({ queryKey: ['records'] });
    qc.invalidateQueries({ queryKey: ['commitments'] });
    qc.invalidateQueries({ queryKey: ['commitment'] });
    qc.invalidateQueries({ queryKey: ['series'] });
    qc.invalidateQueries({ queryKey: ['cards'] });
    qc.invalidateQueries({ queryKey: BUDGET_MONTH_KEY });
    qc.invalidateQueries({ queryKey: ['returnReview'] });
    return record;
  };
  return {
    linkCommitment: async (key: string, commitmentId: string, version: number, record: LinkableRecord) =>
      after((await repo.linkRecordToCommitment(key, commitmentId, version, record)).record),
    linkInvoice: async (key: string, cardId: string, month: IsoMonth, version: number, record: LinkableRecord) =>
      after((await repo.linkRecordToInvoice(key, cardId, month, version, record)).record),
    unlinkCommitment: async (key: string, commitmentId: string, version: number) => after((await repo.undoCommitmentPayment(key, commitmentId, version, true)).record),
    unlinkInvoice: async (key: string, cardId: string, month: IsoMonth, version: number) =>
      after((await repo.undoInvoicePayment(key, cardId, month, version, true)).record),
  };
}

// ---------------------------------------------------------------------------
// Gastos fixos e parcelamentos (D-024)
// ---------------------------------------------------------------------------

/**
 * Gastos fixos e parcelamentos do contexto (inclusive encerrados), depois da sincronização do dia. enabled: false só adia a
 * carga (a renda comprometida do Resumo não precisa da lista de séries).
 */
export function useSeriesList(contextId: string | undefined, enabled = true) {
  const repo = useRepo();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['series', 'list', contextId],
    queryFn: () => repo.listSeries(contextId!),
    enabled: Boolean(contextId) && enabled && synced(sync),
  });
  return afterSync(sync, query);
}

/**
 * Dívidas da calculadora "Em que ordem quitar as dívidas?" (D-040): os parcelamentos ativos com parcelas a vencer (financiamento,
 * compra parcelada e outro parcelamento), com o valor da próxima parcela e quantas faltam. Contam só as parcelas com
 * vencimento de hoje em diante (seriesDebtDrafts): as já vencidas e em aberto ficam fora, e um parcelamento sem parcela a
 * vencer também; o filtro por série encerrada abaixo só evita ler o que não teria parcela a vencer. Só leitura: a calculadora
 * nunca grava nem altera um parcelamento. As consultas são as mesmas do detalhe do parcelamento (mesmas chaves). Sem dado parcial:
 * falha de uma consulta falha o conjunto.
 */
export function useSeriesDebts(contextId: string | undefined) {
  const repo = useRepo();
  const { today } = useSession();
  const series = useSeriesList(contextId);
  const eligible = useMemo(
    () => (series.data ?? []).filter((s) => s.kind === 'parcelada' && INSTALLMENT_NATURES.includes(s.nature) && !seriesEnded(s, today)),
    [series.data, today],
  );
  const occurrences = useQueries({
    queries: eligible.map((s) => ({ queryKey: ['series', 'occurrences', s.id], queryFn: () => repo.listSeriesOccurrences(s.id) })),
  });
  const open = useQueries({
    queries: eligible.map((s) => ({ queryKey: ['series', 'open', s.id], queryFn: () => repo.listOpenSeriesOccurrences(s.id) })),
  });
  const parts: QueryPart[] = [series, ...occurrences, ...open];
  const ready = parts.every((p) => p.isSuccess);
  const version = stamp([...occurrences, ...open]);
  const value = useMemo(
    (): SeriesDebtDraft[] | undefined =>
      ready ? seriesDebtDrafts(eligible.map((s, i) => ({ series: s, occurrences: occurrences[i]!.data!, open: open[i]!.data! })), today) : undefined,
    [ready, eligible, today, version], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<SeriesDebtDraft[]>(parts, value);
}

/** Um gasto fixo, depois da sincronização do dia do contexto (as contagens de contas dependem dela). */
export function useSeries(id: string | undefined, contextId: string | undefined) {
  const repo = useRepo();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['series', 'one', id],
    queryFn: () => repo.getSeries(id!),
    enabled: Boolean(id) && Boolean(contextId) && synced(sync),
  });
  return afterSync(sync, query);
}

/** Contas vivas do gasto fixo (abertas e pagas), por número decrescente, até 60. */
export function useSeriesOccurrences(id: string | undefined, contextId: string | undefined) {
  const repo = useRepo();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['series', 'occurrences', id],
    queryFn: () => repo.listSeriesOccurrences(id!),
    enabled: Boolean(id) && Boolean(contextId) && synced(sync),
  });
  return afterSync(sync, query);
}

/**
 * Contas vivas em aberto do gasto fixo, todas (sem o limite de 60), por número crescente. Junto da lista de
 * useSeriesOccurrences (mergeOccurrences), é o conjunto que o banco confere em "esta e as próximas", encerrar e
 * excluir, e as parcelas em aberto de "Faltam".
 */
export function useSeriesOpenOccurrences(id: string | undefined, contextId: string | undefined) {
  const repo = useRepo();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['series', 'open', id],
    queryFn: () => repo.listOpenSeriesOccurrences(id!),
    enabled: Boolean(id) && Boolean(contextId) && synced(sync),
  });
  return afterSync(sync, query);
}

/**
 * Depois de gravar um gasto fixo: série, contas da série e o detalhe de cada conta confirmados pelo servidor na hora;
 * listas, contas a pagar e os detalhes de conta recarregam. Escritas de série não criam gastos, e a sincronização do
 * dia não roda de novo: a própria escrita cria as contas da janela.
 */
function useInvalidateSeries() {
  const qc = useQueryClient();
  return (w: SeriesWrite, deleted = false) => {
    const id = w.series.id;
    if (deleted) {
      qc.invalidateQueries({ queryKey: ['series', 'one', id], refetchType: 'none' });
      qc.invalidateQueries({ queryKey: ['series', 'occurrences', id], refetchType: 'none' });
      qc.invalidateQueries({ queryKey: ['series', 'open', id], refetchType: 'none' });
    } else {
      qc.setQueryData(['series', 'one', id], w.series);
      // O resultado vem em número crescente e com todas as contas vivas; a consulta guarda as 60 mais recentes, em
      // número decrescente, e a das em aberto, todas, em número crescente.
      qc.setQueryData<Commitment[]>(['series', 'occurrences', id], [...w.occurrences].reverse().slice(0, 60));
      qc.setQueryData<Commitment[]>(['series', 'open', id], w.occurrences.filter((c) => c.status === 'aberto'));
      // A conta aberta logo depois (detalhe em Contas a pagar) já mostra o valor e a versão novos.
      for (const c of w.occurrences) qc.setQueryData(['commitment', c.id], c);
    }
    qc.invalidateQueries({ queryKey: ['series', 'list'] });
    qc.invalidateQueries({ queryKey: ['commitments'] });
    // Contas tiradas por encerrar ou excluir recarregam como não encontradas.
    qc.invalidateQueries({ queryKey: ['commitment'] });
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

export function useCreateSeries() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; input: SeriesInput }) => repo.createSeries(v.key, v.contextId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUpdateSeriesFrom() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; fromNumber: number; affected: AffectedRef[]; input: SeriesEditInput }) =>
      repo.updateSeriesFrom(v.key, v.id, v.version, v.fromNumber, v.affected, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useEndSeries() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; lastNumber: number | null; affected: AffectedRef[] }) =>
      repo.endSeries(v.key, v.id, v.version, v.lastNumber, v.affected),
    onSuccess: (w) => invalidate(w),
  });
}

export function useDeleteSeries() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; affected: AffectedRef[] }) =>
      repo.deleteSeries(v.key, v.id, v.version, v.affected),
    onSuccess: (w) => invalidate(w, true),
  });
}

/**
 * Conta do ano, "Informar o valor de 2027": as parcelas do ano em aberto e estimadas recebem o valor (versão + 1 em cada
 * uma; a versão da série não muda). Mesmas invalidações das outras escritas de série.
 */
export function useInformSeriesYear() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; seriesId: string; number: number; affected: AffectedRef[]; amountCents: number }) =>
      repo.informSeriesYear(v.key, v.seriesId, v.number, v.affected, v.amountCents),
    onSuccess: (w) => invalidate(w),
  });
}

/**
 * Conta do ano, "Tirar as parcelas de 2027" (e "Não houve em 2027"): as parcelas do ano em aberto saem de Contas a pagar
 * e nunca voltam. As contas tiradas recarregam como não encontradas (useInvalidateSeries invalida todas as contas).
 */
export function useSkipSeriesYear() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; seriesId: string; number: number; affected: AffectedRef[] }) =>
      repo.skipSeriesYear(v.key, v.seriesId, v.number, v.affected),
    onSuccess: (w) => invalidate(w),
  });
}

/**
 * Assinaturas (D-046): marca ou desmarca um gasto fixo mensal. Mesmas invalidações das outras escritas de série (a marca conta
 * como anotação, e a série volta com as contas).
 */
export function useSetSeriesSubscription() {
  const repo = useRepo();
  const invalidate = useInvalidateSeries();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; subscription: boolean }) =>
      repo.setSeriesSubscription(v.key, v.id, v.version, v.subscription),
    onSuccess: (w) => invalidate(w),
  });
}

/**
 * "Revisei minhas assinaturas" (D-046): grava só a data de hoje nas assinaturas ativas. Não conta como anotação, então a revisão dos
 * últimos meses não recarrega; a lista de séries recarrega para o aviso sumir.
 */
export function useMarkSubscriptionsReviewed() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string }) => repo.markSubscriptionsReviewed(v.key, v.contextId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['series'] });
    },
  });
}

/** Tentativa de escrita de gasto fixo com resultado incerto (falha de rede). snapshot = conteúdo enviado. */
export type SeriesAttempt = OperationAttempt;

/**
 * O espaço de tentativas de um formulário (CL-03 e CL-19). Com `scope`, fica na memória do app, por pessoa: sair do formulário e
 * anotar de novo continua conferindo a tentativa anterior e reusando a chave, sem duplicar (as tentativas de uma visita anterior só
 * valem para o mesmo conteúdo; ver `pending.ts` no core). Sem `scope`, vale só enquanto o formulário está aberto.
 */
export function useAttemptSlot(scope?: string): AttemptSlot {
  const { user } = useSession();
  const slot = useRef<AttemptSlot | null>(null);
  if (slot.current === null) slot.current = scope ? pendingAttempts.adopt(user?.id ?? '', scope) : newAttemptSlot();
  return slot.current;
}

/**
 * Chave de operação das escritas de gasto fixo, guardada entre tentativas (padrão das contas a pagar):
 * - o mesmo conteúdo depois de uma falha de rede vai com a mesma chave, e o banco reconhece a repetição;
 * - antes de repetir, findSaved confere com findSeriesOperation se alguma tentativa anterior foi gravada;
 * - as tentativas só são esquecidas depois de uma gravação confirmada ou reconciliada (settled).
 * `scope`: formulário que cria (novo gasto fixo), para a tentativa sobreviver a sair e voltar (useAttemptSlot).
 */
export function useSeriesOperationKey(scope?: string) {
  const repo = useRepo();
  const qc = useQueryClient();
  const slot = useAttemptSlot(scope);
  return slotKeys<{ action: SeriesAction; seriesId: string }>(
    slot,
    (key) => repo.findSeriesOperation(key),
    () => {
      qc.invalidateQueries({ queryKey: ['series'] });
      qc.invalidateQueries({ queryKey: ['commitments'] });
      qc.invalidateQueries({ queryKey: ['commitment'] });
      qc.invalidateQueries({ queryKey: ['returnReview'] });
    },
    // Excluído nunca conta como salvo: um gasto fixo criado e excluído depois não é "o que foi salvo".
    async (found) => found.action !== 'criar_serie' || (await repo.getSeries(found.seriesId)) !== null,
  );
}

// ---------------------------------------------------------------------------
// Seus últimos meses (D-030, Ciclo A4)
// ---------------------------------------------------------------------------

/** Atividade, marca e revisão montada (review null: nenhuma revisão ativa; review.isEmpty: nada a conferir). */
export interface ReturnReviewData {
  state: ReturnReviewState;
  review: ReturnReview | null;
}

/**
 * Revisão dos últimos meses do contexto, com a chave ['returnReview', ctx, hoje]. Só depois da sincronização do dia dar
 * certo: sem ela, contas que a geração ainda vai criar apareceriam como "sem conta registrada". Se a sincronização ou a
 * carga falham, falha inteira (sem faixa no Resumo; /retomar mostra ErrorState), nunca uma lista parcial.
 * Toda escrita invalida ['returnReview']; ao voltar para o app (outro aparelho pode ter decidido), recarrega.
 */
export function useReturnReview(contextId: string | undefined) {
  const repo = useRepo();
  const qc = useQueryClient();
  const { today } = useSession();
  const sync = useSeriesSync(contextId);
  const query = useQuery({
    queryKey: ['returnReview', contextId, today],
    queryFn: (): Promise<ReturnReviewData> => loadReturnReview(repo, contextId!, today),
    enabled: Boolean(contextId) && synced(sync),
  });
  useEffect(() => {
    if (!contextId) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') qc.invalidateQueries({ queryKey: ['returnReview', contextId] });
    });
    return () => sub.remove();
  }, [qc, contextId]);
  return afterSync(sync, query);
}

/**
 * Conta de um mês passado de uma série ("Já paguei", "Ainda não paguei" e "Não houve" de uma linha sem conta
 * registrada). A versão da série não muda, mas a lista de contas dela muda: as mesmas invalidações das contas a pagar.
 */
export function useCreateSeriesOccurrence() {
  const repo = useRepo();
  const invalidate = useInvalidateCommitment();
  return useMutation({
    mutationFn: (v: { key: string; seriesId: string; seriesVersion: number; number: number; mode: OccurrenceMode }) =>
      repo.createSeriesOccurrence(v.key, v.seriesId, v.seriesVersion, v.number, v.mode),
    onSuccess: (w, v) => invalidate(w, v.mode === 'nao_houve'),
  });
}

/**
 * "Seguir adiante" e "Concluir": grava só a decisão. Confirmada pelo servidor, a revisão em cache passa a usar a marca
 * nova (a faixa some na hora, com a animação de saída) e depois recarrega. Nada mais muda: a decisão não é anotação.
 */
export function useDecideReturnReview() {
  const repo = useRepo();
  const qc = useQueryClient();
  const { today } = useSession();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; expectedVersion: number; reviewedThrough: IsoMonth; decision: ReturnDecision }) =>
      repo.decideReturnReview(v.key, v.contextId, v.expectedVersion, v.reviewedThrough, v.decision),
    onSuccess: (mark, v) => {
      qc.setQueryData<ReturnReviewData>(['returnReview', v.contextId, today], (old) => {
        if (!old) return old;
        const state = { ...old.state, mark };
        return { state, review: returnWindow(state, today) ? old.review : null };
      });
      qc.invalidateQueries({ queryKey: ['returnReview'] });
    },
  });
}

/**
 * "Conferi este mês" e "Desfazer a conferência" (D-060): a marca de um mês fechado sem recebimentos ou sem pagamentos (o tipo de Pago). Manda a versão que a tela leu; confirmada pelo
 * servidor, recarrega as leituras que mostram o mês (Evolução, Pago e Recebido, revisão dos últimos meses). A marca não muda nenhum
 * total nem conta como anotação, então só `months_overview` e a revisão precisam recarregar, e nada mais.
 */
function useInvalidateMonthChecks() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['records', 'overview'] });
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

export function useSetMonthCheck() {
  const repo = useRepo();
  const invalidate = useInvalidateMonthChecks();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; month: IsoMonth; kind: MonthCheckKind; expectedVersion: number }) =>
      repo.setMonthCheck(v.key, v.contextId, v.month, v.kind, v.expectedVersion),
    onSuccess: invalidate,
    // Algo mudou em outro aparelho (já marcado, ou já com registro): a tela recarrega e mostra o que está valendo.
    onError: (e) => {
      if (isRepoError(e, 'versao_desatualizada') || isRepoError(e, 'mes_com_registros')) invalidate();
    },
  });
}

export function useClearMonthCheck() {
  const repo = useRepo();
  const invalidate = useInvalidateMonthChecks();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; month: IsoMonth; kind: MonthCheckKind; expectedVersion: number }) =>
      repo.clearMonthCheck(v.key, v.contextId, v.month, v.kind, v.expectedVersion),
    onSuccess: invalidate,
    onError: (e) => {
      if (isRepoError(e, 'versao_desatualizada')) invalidate();
    },
  });
}

// ---------------------------------------------------------------------------
// Consultas combinadas
// ---------------------------------------------------------------------------

/** O que uma consulta precisa ter para entrar numa combinação (UseQueryResult e SyncedQuery têm). */
interface QueryPart {
  isSuccess: boolean;
  isError: boolean;
  error: Error | null;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}

/**
 * Junta consultas num resultado só, com a regra das demais: só há dado quando todas deram certo (value pronto); uma falha
 * falha tudo, nunca um valor parcial (nem R$ 0,00 nem 0%). Tentar de novo recarrega só as que falharam. value null é um
 * dado válido (por exemplo, "sem previsão"); undefined, não.
 */
function combineParts<T>(parts: readonly QueryPart[], value: T | undefined): SyncedQuery<T> {
  const isFetching = parts.some((p) => p.isFetching);
  const failed = parts.filter((p) => p.isError);
  const refetch = () => Promise.all((failed.length > 0 ? failed : parts).map((p) => p.refetch()));
  if (failed.length === 0 && value !== undefined && parts.every((p) => p.isSuccess)) {
    return { data: value, error: null, isPending: false, isError: false, isSuccess: true, isFetching, refetch };
  }
  return { data: undefined, error: failed[0]?.error ?? null, isPending: failed.length === 0, isError: failed.length > 0, isSuccess: false, isFetching, refetch };
}

/** Versão de um conjunto de consultas (instantes das últimas cargas): dependência estável para useMemo. */
const stamp = (results: readonly { dataUpdatedAt: number }[]) => results.map((r) => r.dataUpdatedAt).join('|');

/**
 * Registros do contexto nos meses do dia anterior, do dia e do dia seguinte à data (a janela do aviso "Parece já anotado" do
 * comprovante de Pix, D-051). As mesmas chaves de useMonthRecords: toda escrita de registro recarrega. Sem data ou sem contexto, não
 * consulta e devolve lista vazia.
 */
export function useRecordsNear(contextId: string | undefined, date: IsoDate | null): FinancialRecord[] {
  // O recebimento dos últimos dias do mês marcado "do mês seguinte" (D-089 A) está na lista do mês seguinte.
  const months = date
    ? [...new Set([addDays(date, -1), date, addDays(date, 1)].map(monthOf).concat(nextMonthAllowed(addDays(date, 1)) ? [addMonths(monthOf(addDays(date, 1)), 1)] : []))]
    : [];
  const results = useRecordsOfMonths(contextId, months);
  return results.flatMap((r) => r.data ?? []);
}

/** Registros de vários meses do contexto, com as mesmas chaves de useMonthRecords (invalidadas junto com ['records']). */
export function useRecordsOfMonths(contextId: string | undefined, months: readonly IsoMonth[]) {
  const repo = useRepo();
  return useQueries({
    queries: months.map((m) => ({ queryKey: ['records', contextId, m], queryFn: () => repo.listRecords(contextId!, m), enabled: Boolean(contextId) })),
  });
}

/** Seu negócio (D-113): o mês escolhido, os últimos meses e as maiores saídas, pelos lançamentos do negócio. */
export interface BusinessOverviewData {
  current: BusinessMonth;
  months: BusinessMonth[];
  topOut: BusinessOutLine[];
}

/** Os lançamentos dos últimos `count` meses até `month` (as chaves de useMonthRecords), resumidos para "Seu negócio". */
export function useBusinessOverview(contextId: string | undefined, month: IsoMonth, count = 6) {
  const months = useMemo(() => Array.from({ length: count }, (_, i) => addMonths(month, i - count + 1)), [month, count]);
  const results = useRecordsOfMonths(contextId, months);
  const ready = results.every((q) => q.isSuccess);
  const failed = results.some((q) => q.isError);
  const version = results.map((q) => q.dataUpdatedAt).join('|');
  const data = useMemo((): BusinessOverviewData | undefined => {
    if (!ready || !contextId) return undefined;
    const all = results.flatMap((q) => q.data ?? []);
    return { current: businessMonth(all, contextId, month), months: businessMonths(all, contextId, month, count), topOut: businessTopOut(all, contextId, month) };
  }, [ready, contextId, month, count, version]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, isPending: !ready && !failed, isError: failed, refetch: () => Promise.all(results.map((q) => q.refetch())) };
}

/**
 * O ano do negócio (D-121): os meses de janeiro até dezembro, ou até o mês de hoje no ano corrente (as chaves de useMonthRecords),
 * resumidos para o "Resumo do ano" e o limite do MEI. Lê também janeiro do ano seguinte, se já chegou: uma venda de 30/12 marcada para o mês
 * seguinte conta em janeiro, mas o limite do MEI a soma no ano da data dela. `year` indefinido ou `contextId` indefinido: desligado.
 */
export function useBusinessYear(contextId: string | undefined, year: number | undefined, currentMonth: IsoMonth) {
  const months = useMemo(() => {
    if (year === undefined) return [] as IsoMonth[];
    const out: IsoMonth[] = [];
    for (let m = 1; m <= 13; m += 1) {
      const month = m <= 12 ? `${String(year).padStart(4, '0')}-${String(m).padStart(2, '0')}` : `${String(year + 1).padStart(4, '0')}-01`;
      if (month > currentMonth) break;
      out.push(month);
    }
    return out;
  }, [year, currentMonth]);
  const results = useRecordsOfMonths(contextId, months);
  const ready = results.every((q) => q.isSuccess);
  const failed = results.some((q) => q.isError);
  const version = results.map((q) => q.dataUpdatedAt).join('|');
  const data = useMemo((): BusinessYear | undefined => {
    if (!ready || !contextId || year === undefined) return undefined;
    return businessYear(results.flatMap((q) => q.data ?? []), contextId, year);
  }, [ready, contextId, year, version]); // eslint-disable-line react-hooks/exhaustive-deps
  // As entradas da operação por marca (D-122): nota fiscal e quem pagou, com os mesmos lançamentos.
  const marks = useMemo((): BusinessYearMarks | undefined => {
    if (!ready || !contextId || year === undefined) return undefined;
    return businessYearMarks(results.flatMap((q) => q.data ?? []), contextId, year);
  }, [ready, contextId, year, version]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, marks, isPending: year !== undefined && !ready && !failed, isError: failed, refetch: () => Promise.all(results.map((q) => q.refetch())) };
}

// ---------------------------------------------------------------------------
// Chaves de operação (padrão de useSeriesOperationKey, para renda de referência, metas e plano de guardar)
// ---------------------------------------------------------------------------

/** O servidor respondeu e recusou a escrita (nada foi gravado com a chave: use refused())? Falha de rede ou erro desconhecido, não. */
export { isRefusal };

/**
 * Chave de operação guardada entre tentativas:
 * - o mesmo conteúdo depois de uma falha de rede vai com a mesma chave, e o banco reconhece a repetição (devolve o estado
 *   atual, sem gravar de novo);
 * - antes de repetir, findSaved confere com a busca da operação (quando existe) se alguma tentativa anterior foi gravada;
 * - as tentativas só são esquecidas depois de uma gravação confirmada ou reconciliada (settled).
 * Renda de referência e resposta do plano de guardar não têm busca de operação: a reconciliação é repetir a mesma chave com o
 * mesmo conteúdo (findSaved devolve sempre null).
 * `scope`: formulário que cria algo; a tentativa fica na memória do app e sobrevive a sair do formulário e voltar (useAttemptSlot).
 */
function useOperationAttempts<F extends object>(
  find: ((key: string) => Promise<F | null>) | null,
  refresh: (qc: QueryClient) => void,
  scope?: string,
  /** O que a operação gravou ainda existe? Excluído nunca conta como salvo (só para as ações que criam). */
  alive?: (found: F) => Promise<boolean>,
) {
  const qc = useQueryClient();
  const slot = useAttemptSlot(scope);
  return slotKeys<F>(slot, find, () => refresh(qc), alive);
}

const refreshGoals = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['goals'] });
  qc.invalidateQueries({ queryKey: ['returnReview'] });
};
const refreshReferences = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['incomeRefs'] });
  qc.invalidateQueries({ queryKey: ['returnReview'] });
};
const refreshSavings = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['savings'] });
};

/** Metas: findSaved usa findGoalOperation (goalId vazio quando a meta ou o movimento já não é legível; ver o repositório). */
export function useGoalOperationKey(scope?: string) {
  const repo = useRepo();
  return useOperationAttempts<{ action: GoalAction; goalId: string; movementId: string | null }>(
    (key) => repo.findGoalOperation(key),
    refreshGoals,
    scope,
    async (found) => {
      // A meta criada e excluída depois não conta; o aporte ou resgate excluído (ou de meta excluída) volta com goalId vazio.
      if (found.action === 'criar_meta') return (await repo.getGoal(found.goalId)) !== null;
      if (found.action === 'registrar_movimento_meta') {
        return found.goalId !== '' && (await repo.listGoalMovements(found.goalId)).some((m) => m.id === found.movementId);
      }
      return true;
    },
  );
}

/** Renda de referência: sem busca de operação; repetir a mesma chave com o mesmo conteúdo reconcilia. */
export function useIncomeReferenceOperationKey() {
  return useOperationAttempts<Record<never, never>>(null, refreshReferences);
}

/** Resposta do plano de guardar: sem busca de operação; repetir a mesma chave com o mesmo conteúdo reconcilia. */
export function useSavingsOperationKey() {
  return useOperationAttempts<Record<never, never>>(null, refreshSavings);
}

// ---------------------------------------------------------------------------
// Renda de referência e renda comprometida (D-026, Ciclo B)
// ---------------------------------------------------------------------------

/** Referências de renda vivas do contexto, por mês de início crescente. A renda comprometida deriva daqui. */
export function useIncomeReferences(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['incomeRefs', contextId],
    queryFn: () => repo.listIncomeReferences(contextId!),
    enabled: Boolean(contextId),
  });
}

/**
 * Renda comprometida do mês (summarizeCommitted): as contas de useCommitments (a mesma consulta do "Ainda a pagar", só depois
 * da sincronização do dia), as referências de renda e, com withSeries, a lista de séries (só para a linha de contas do ano
 * da tela /renda-comprometida; o Resumo não pede). Sem dado parcial: falha ou carregando, nunca 0%. Atualiza sozinha depois de
 * qualquer escrita de conta a pagar, pagamento, gasto fixo ou referência, porque deriva das consultas delas.
 */
export function useCommittedSummary(contextId: string | undefined, month: IsoMonth, options: { withSeries?: boolean } = {}) {
  const withSeries = options.withSeries === true;
  const { today } = useSession();
  const commitments = useCommitments(contextId, month);
  const refs = useIncomeReferences(contextId);
  const series = useSeriesList(contextId, withSeries);
  const parts: QueryPart[] = withSeries ? [commitments, refs, series] : [commitments, refs];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo(
    () =>
      ready && contextId
        ? summarizeCommitted(commitments.data!, contextId, month, today, refs.data!, withSeries ? series.data! : [])
        : undefined,
    [ready, contextId, month, today, withSeries, commitments.data, refs.data, series.data],
  );
  return combineParts<CommittedSummary>(parts, value);
}

/**
 * "Próximos meses" e "O que muda" (projectCommitted): as contas já criadas dos 6 meses seguintes ao mês mostrado, as séries e as
 * referências. A consulta das contas usa a chave ['commitments', 'due', ...]: toda invalidação de ['commitments'] a recarrega.
 */
export function useCommittedUpcoming(contextId: string | undefined, month: IsoMonth) {
  const repo = useRepo();
  const { today } = useSession();
  const sync = useSeriesSync(contextId);
  const months = useMemo(() => upcomingCommittedMonths(month), [month]);
  const first = months[0]!;
  const last = months[months.length - 1]!;
  const due = useQuery({
    queryKey: ['commitments', 'due', contextId, first, last],
    queryFn: () => repo.listCommitmentsDueBetween(contextId!, first, last),
    enabled: Boolean(contextId) && synced(sync),
  });
  const dueList = afterSync(sync, due);
  const refs = useIncomeReferences(contextId);
  const series = useSeriesList(contextId);
  const parts: QueryPart[] = [dueList, refs, series];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo(
    () => (ready ? projectCommitted(series.data!, dueList.data!, refs.data!, months, today) : undefined),
    [ready, months, today, series.data, dueList.data, refs.data],
  );
  return combineParts<CommittedProjection>(parts, value);
}

/**
 * Sugestão de renda de referência (suggestReference) a partir dos 3 meses fechados anteriores ao atual. data null: nenhum
 * mês fechado com recebimentos (sem sugestão). Os registros usam as chaves de useMonthRecords.
 */
export function useReferenceSuggestion(contextId: string | undefined) {
  const { today } = useSession();
  const current = monthOf(today);
  const months = useMemo(() => [addMonths(current, -3), addMonths(current, -2), addMonths(current, -1)], [current]);
  const results = useRecordsOfMonths(contextId, months);
  const ready = results.every((r) => r.isSuccess);
  const version = stamp(results);
  const value = useMemo(
    () => (ready ? suggestReference(results.flatMap((r) => r.data ?? []), current) : undefined),
    [ready, current, version], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<ReferenceSuggestion | null>(results, value);
}

/**
 * Previsão dos pagamentos do mês (paymentsForecast): só em /a-pagar, só no mês de hoje e com algo em aberto (data null nos
 * outros casos). Pago do mês de useMonthRecords e "Ainda a pagar" de useCommitments.
 */
export function usePaymentsForecast(contextId: string | undefined, month: IsoMonth) {
  const { today } = useSession();
  const records = useMonthRecords(contextId, month);
  const commitments = useCommitments(contextId, month);
  const parts: QueryPart[] = [records, commitments];
  const value = useMemo(
    () =>
      contextId && records.data && commitments.data
        ? paymentsForecast(summarizeMonth(records.data, contextId, month).paidCents, summarizeToPay(commitments.data, contextId, month, today))
        : undefined,
    [contextId, month, today, records.data, commitments.data],
  );
  return combineParts<PaymentsForecast | null>(parts, value);
}

/** Depois de gravar uma referência: a lista confirmada pelo servidor entra na hora e recarrega; conta como anotação (atividade). */
function useInvalidateReferences() {
  const qc = useQueryClient();
  return (ref: IncomeReference, deleted = false) => {
    qc.setQueryData<IncomeReference[]>(['incomeRefs', ref.contextId], (old) => {
      if (!old) return old;
      const others = old.filter((r) => r.id !== ref.id);
      return deleted ? others : [...others, ref].sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id));
    });
    qc.invalidateQueries({ queryKey: ['incomeRefs'] });
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

/** Salvar a renda de referência de um mês (versão 0 cria; a versão atual altera). A renda comprometida recalcula na hora. */
export function useSetIncomeReference() {
  const repo = useRepo();
  const invalidate = useInvalidateReferences();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; fromMonth: IsoMonth; expectedVersion: number; amountCents: Cents; varies: boolean }) =>
      repo.setIncomeReference(v.key, v.contextId, v.fromMonth, v.expectedVersion, v.amountCents, v.varies),
    onSuccess: (ref) => invalidate(ref),
  });
}

/** Excluir uma referência (a anterior volta a valer; sem nenhuma, só valores em reais). */
export function useDeleteIncomeReference() {
  const repo = useRepo();
  const invalidate = useInvalidateReferences();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteIncomeReference(v.key, v.id, v.version),
    onSuccess: (ref) => invalidate(ref, true),
  });
}

// ---------------------------------------------------------------------------
// Orçamento por categoria e limite pessoal de comprometimento (D-041, Ciclo F2)
// ---------------------------------------------------------------------------

/**
 * Chave do usado no mês: fica sob ['records'], de modo que toda escrita de gasto, pagamento e reconciliação que recarrega os
 * registros recarrega também o orçamento (o usado vem dos gastos e dos lançamentos de cartão); as escritas de cartão a
 * invalidam à parte. As linhas de orçamento (['budgetRows']) só mudam por set/delete_category_budget.
 */
const BUDGET_MONTH_KEY = ['records', 'budget'] as const;

const refreshBudgets = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['budgetRows'] });
  qc.invalidateQueries({ queryKey: BUDGET_MONTH_KEY });
  qc.invalidateQueries({ queryKey: ['commitmentLimits'] });
  qc.invalidateQueries({ queryKey: ['returnReview'] });
};

/** Orçamento e limite: sem busca de operação; repetir a mesma chave com o mesmo conteúdo reconcilia. */
export function useBudgetOperationKey() {
  return useOperationAttempts<Record<never, never>>(null, refreshBudgets);
}

/** Linhas vivas do orçamento do contexto (todas as categorias e meses de início), na ordem das categorias do app. */
export function useCategoryBudgets(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['budgetRows', contextId],
    queryFn: () => repo.listCategoryBudgets(contextId!),
    enabled: Boolean(contextId),
  });
}

/**
 * O orçamento vigente e o usado no mês de cada categoria (month_budget, no banco; o MemoryRepository repete a regra) e o resumo
 * pronto para a tela (summarizeBudget). Falha ou carregando: nunca um orçamento zerado.
 */
export function useMonthBudget(contextId: string | undefined, month: IsoMonth) {
  const repo = useRepo();
  const query = useQuery({
    queryKey: [...BUDGET_MONTH_KEY, contextId, month],
    queryFn: () => repo.getMonthBudget(contextId!, month),
    enabled: Boolean(contextId),
  });
  const summary = useMemo(() => (query.data ? summarizeBudget(query.data) : null), [query.data]);
  return { ...query, summary };
}

/**
 * Estornos de cartão informados numa fatura do mês, por categoria (D-054, E1), para a tela do orçamento explicar que o estorno conta
 * no mês da fatura em que foi informado. Só lê (os lançamentos de cada cartão, que o app já guarda em cache); não muda o usado, que vem
 * de `month_budget`. `refunds` é null enquanto carrega ou se alguma leitura falhou: nesse caso a tela não mostra a explicação, nunca um
 * valor de mentira.
 */
export function useMonthRefunds(contextId: string | undefined, month: IsoMonth, categories?: readonly string[]) {
  const repo = useRepo();
  const cards = useCards(contextId);
  const list = cards.data ?? [];
  const entries = useQueries({
    queries: list.map((card) => ({
      queryKey: cardKeys.entries(card.id),
      queryFn: (): Promise<CardEntry[]> => repo.listCardEntries(card.id),
    })),
  });
  const ready = cards.isSuccess && entries.every((q) => q.isSuccess);
  const refunds = ready ? categoryRefunds(month, entries.flatMap((q) => q.data ?? []), categories) : null;
  return { refunds };
}

/** Depois de gravar uma linha do orçamento: a lista confirmada entra na hora e o usado do mês recarrega; conta como anotação. */
function useInvalidateBudgets() {
  const qc = useQueryClient();
  return (row: CategoryBudget, deleted = false) => {
    qc.setQueryData<CategoryBudget[]>(['budgetRows', row.contextId], (old) => {
      if (!old) return old;
      const others = old.filter((r) => r.id !== row.id);
      return deleted ? others : [...others, row];
    });
    refreshBudgets(qc);
  };
}

/** Salvar o orçamento de uma categoria num mês (versão 0 cria; a versão atual altera); amountCents null tira o orçamento a partir do mês. */
export function useSetCategoryBudget() {
  const repo = useRepo();
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; category: string; fromMonth: IsoMonth; expectedVersion: number; amountCents: Cents | null }) =>
      repo.setCategoryBudget(v.key, v.contextId, v.category, v.fromMonth, v.expectedVersion, v.amountCents),
    onSuccess: (row) => invalidate(row),
  });
}

/** Excluir uma linha do orçamento (a anterior da categoria volta a valer). */
export function useDeleteCategoryBudget() {
  const repo = useRepo();
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteCategoryBudget(v.key, v.id, v.version),
    onSuccess: (row) => invalidate(row, true),
  });
}

/** Limites pessoais vivos do contexto, por mês de início crescente. */
export function useCommitmentLimits(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['commitmentLimits', contextId],
    queryFn: () => repo.listCommitmentLimits(contextId!),
    enabled: Boolean(contextId),
  });
}

function useInvalidateLimits() {
  const qc = useQueryClient();
  return (row: CommitmentLimit, deleted = false) => {
    qc.setQueryData<CommitmentLimit[]>(['commitmentLimits', row.contextId], (old) => {
      if (!old) return old;
      const others = old.filter((r) => r.id !== row.id);
      return deleted ? others : [...others, row].sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id));
    });
    refreshBudgets(qc);
  };
}

export function useSetCommitmentLimit() {
  const repo = useRepo();
  const invalidate = useInvalidateLimits();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; fromMonth: IsoMonth; expectedVersion: number; percent: number | null }) =>
      repo.setCommitmentLimit(v.key, v.contextId, v.fromMonth, v.expectedVersion, v.percent),
    onSuccess: (row) => invalidate(row),
  });
}

export function useDeleteCommitmentLimit() {
  const repo = useRepo();
  const invalidate = useInvalidateLimits();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteCommitmentLimit(v.key, v.id, v.version),
    onSuccess: (row) => invalidate(row, true),
  });
}

/** O estado do orçamento de uma categoria e mês antes de uma escrita, para o aviso de cruzamento (null: nada a comparar). */
export interface BudgetBefore {
  contextId: string;
  month: IsoMonth;
  line: MonthBudgetLine;
}

/**
 * Aviso dentro do app, sem notificação, depois de salvar um gasto ou uma compra no cartão (ou editar): com orçamento na categoria,
 * a mensagem de sucesso ganha uma linha neutra (budgetNotice): a do cruzamento de 80% ou 100%, quando cruza, ou a de uso
 * ("Mercado: R$ 1.550,00 de R$ 1.800,00 em outubro (86%).", D-089 E). before() lê o estado antes de gravar e after() lê de novo e
 * compara; qualquer falha de leitura apaga o aviso, nunca bloqueia o salvamento. Valores ocultos: a frase sai sem o valor.
 */
export function useBudgetWatch() {
  const repo = useRepo();
  const { today } = useSession();
  return useMemo(
    () => ({
      /** category null (sem categoria), fora das seis ou data inválida: sem orçamento, nada a comparar. */
      before: async (contextId: string, category: string | null, date: IsoDate): Promise<BudgetBefore | null> => {
        if (category === null) return null;
        try {
          const month = monthOf(date);
          const line = (await repo.getMonthBudget(contextId, month)).lines.find((l) => l.category === category);
          return line && line.budgetCents !== null ? { contextId, month, line } : null;
        } catch {
          return null;
        }
      },
      after: async (before: BudgetBefore | null): Promise<string | null> => {
        if (!before) return null;
        try {
          const line = (await repo.getMonthBudget(before.contextId, before.month)).lines.find((l) => l.category === before.line.category);
          return budgetNotice(before.line, line ?? null, before.month, today, valuesHidden());
        } catch {
          return null;
        }
      },
    }),
    [repo, today],
  );
}

/** Comprometido por mês antes de uma escrita (junto dos limites), para o aviso do limite pessoal. */
export interface LimitBefore {
  months: LimitWatchMonth[];
}

/**
 * Aviso dentro do app, sem notificação, ao criar ou editar uma conta a pagar, gasto fixo ou parcelamento: se algum mês (do anterior
 * ao atual até 6 meses à frente, com a previsão das séries) passou a ficar acima do limite pessoal, a mensagem de sucesso ganha
 * a linha de limitCrossing. Sem renda de referência ou sem limite, nada é lido além das duas listas. Falha de leitura apaga o aviso.
 */
export function useLimitWatch() {
  const repo = useRepo();
  const { today } = useSession();
  const read = async (contextId: string) => {
    const [limits, refs] = await Promise.all([repo.listCommitmentLimits(contextId), repo.listIncomeReferences(contextId)]);
    if (limits.length === 0 || refs.length === 0) return null;
    const current = monthOf(today);
    const months = Array.from({ length: 8 }, (_, i) => addMonths(current, i - 1));
    const [series, due] = await Promise.all([repo.listSeries(contextId), repo.listCommitmentsDueBetween(contextId, months[0]!, months[months.length - 1]!)]);
    const projection = projectCommitted(series, due, refs, months, today);
    return {
      limits,
      months: projection.months.map((m): LimitWatchMonth => ({ month: m.month, committedPermille: m.committedPermille, committedCents: m.committedCents })),
    };
  };
  return useMemo(
    () => ({
      before: async (contextId: string): Promise<(LimitBefore & { contextId: string }) | null> => {
        try {
          const r = await read(contextId);
          return r ? { contextId, months: r.months } : null;
        } catch {
          return null;
        }
      },
      after: async (before: (LimitBefore & { contextId: string }) | null): Promise<string | null> => {
        if (!before) return null;
        try {
          const r = await read(before.contextId);
          return r ? limitCrossing(before.months, r.months, r.limits, today) : null;
        } catch {
          return null;
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repo, today],
  );
}

/** Soma uma linha de aviso (D-041) à mensagem de sucesso, quando houver: cada aviso numa linha própria, depois da mensagem. */
export function withNotice(text: string, ...notices: (string | null | undefined)[]): string {
  const extra = notices.filter((n): n is string => Boolean(n));
  return extra.length > 0 ? `${text}\n${extra.join('\n')}` : text;
}

// ---------------------------------------------------------------------------
// Metas e reserva para imprevistos (D-027, Ciclo C)
// ---------------------------------------------------------------------------

/** Metas vivas do contexto (todas as situações), por criação, com os totais dos movimentos. */
export function useGoals(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['goals', 'list', contextId], queryFn: () => repo.listGoals(contextId!), enabled: Boolean(contextId) });
}

/** Imagens guardadas das metas do contexto (D-077), por meta; meta sem linha usa a sugestão automática. */
export function useGoalImages(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['goals', 'images', contextId], queryFn: () => repo.listGoalImages(contextId!), enabled: Boolean(contextId) });
}

/** Uma meta com os totais, ou null (excluída, inexistente ou sem leitura). */
export function useGoal(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['goals', 'one', id], queryFn: () => repo.getGoal(id!), enabled: Boolean(id) });
}

/** Movimentos vivos da meta, do mais recente ao mais antigo. */
export function useGoalMovements(goalId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['goals', 'movements', goalId], queryFn: () => repo.listGoalMovements(goalId!), enabled: Boolean(goalId) });
}

/** Movimentos vivos de todas as metas do contexto com data no mês. */
export function useGoalMovementsInMonth(contextId: string | undefined, month: IsoMonth) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['goals', 'month', contextId, month],
    queryFn: () => repo.listGoalMovementsInMonth(contextId!, month),
    enabled: Boolean(contextId),
  });
}

/** A aba Metas e os cartões: metas organizadas, plano de cada uma (goalPlan) e os totais do mês atual. */
export interface GoalsOverview {
  goals: Goal[];
  /** organizeGoals: a reserva não arquivada, as metas ativas e as concluídas e arquivadas. */
  reserve: Goal | null;
  active: Goal[];
  closed: Goal[];
  /** Mês atual (o de hoje): decide o P0 de cada plano e o "guardado no mês". */
  month: IsoMonth;
  /** Movimentos do mês atual (de todas as metas). */
  monthMovements: GoalMovement[];
  /** Aportes menos resgates do mês atual (savedInMonth). */
  savedInMonthCents: Cents;
  /** Plano por mês das metas ativas somado (plannedForGoals). */
  plannedCents: Cents;
  /** goalPlan de cada meta, pelo id. */
  plans: Record<string, GoalPlan>;
}

export function useGoalsOverview(contextId: string | undefined) {
  const { today } = useSession();
  const month = monthOf(today);
  const goals = useGoals(contextId);
  const movements = useGoalMovementsInMonth(contextId, month);
  const parts: QueryPart[] = [goals, movements];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo((): GoalsOverview | undefined => {
    if (!ready) return undefined;
    const list = goals.data!;
    const inMonth = movements.data!;
    const plans: Record<string, GoalPlan> = {};
    for (const g of list) plans[g.id] = goalPlan(g, inMonth, today);
    return { goals: list, ...organizeGoals(list), month, monthMovements: inMonth, savedInMonthCents: savedInMonth(countedGoalMovements(inMonth, list), month), plannedCents: plannedForGoals(list), plans };
  }, [ready, goals.data, movements.data, month, today]);
  return combineParts<GoalsOverview>(parts, value);
}

/** Detalhe de uma meta: a meta (null = excluída ou inexistente) e o histórico completo. */
export interface GoalDetailData {
  goal: Goal | null;
  movements: GoalMovement[];
}

export function useGoalDetail(id: string | undefined) {
  const goal = useGoal(id);
  const movements = useGoalMovements(id);
  const parts: QueryPart[] = [goal, movements];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo((): GoalDetailData | undefined => (ready ? { goal: goal.data ?? null, movements: movements.data! } : undefined), [ready, goal.data, movements.data]);
  return combineParts<GoalDetailData>(parts, value);
}

/** Linhas de metas da tela /renda-comprometida (fora do percentual) e a renda comprometida do mês mostrado. */
export interface CommittedGoalData {
  summary: CommittedSummary;
  lines: CommittedGoalLines;
  /** Há alguma meta? Sem meta, a tela não mostra o bloco. */
  hasGoals: boolean;
}

export function useCommittedGoalLines(contextId: string | undefined, month: IsoMonth) {
  const summary = useCommittedSummary(contextId, month);
  const goals = useGoals(contextId);
  const movements = useGoalMovementsInMonth(contextId, month);
  const parts: QueryPart[] = [summary, goals, movements];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo((): CommittedGoalData | undefined => {
    if (!ready) return undefined;
    const s = summary.data!;
    const list = goals.data!;
    return { summary: s, lines: committedGoalLines(s, savedInMonth(countedGoalMovements(movements.data!, list), month), plannedForGoals(list)), hasGoals: list.length > 0 };
  }, [ready, summary.data, goals.data, movements.data, month]);
  return combineParts<CommittedGoalData>(parts, value);
}

/**
 * Gastos essenciais por mês (essentialMonthly): os 6 meses fechados anteriores ao atual (as mesmas consultas de registros de
 * useMonthRecords), sem os gastos gerados por pagamento de conta do ano (as contas de cada série anual) e, sem meses com
 * gastos, as contas do mês atual. Os pagamentos de fatura de cartão entram divididos pelas categorias da fatura (as mesmas de
 * "Por categoria"). source 'informado' (amountCents null): a pessoa digita.
 */
export function useEssentialEstimate(contextId: string | undefined) {
  const repo = useRepo();
  const { today } = useSession();
  const current = monthOf(today);
  const months = useMemo(() => Array.from({ length: ESSENTIAL_LOOKBACK_MONTHS }, (_, i) => addMonths(current, -(i + 1))), [current]);
  const records = useRecordsOfMonths(contextId, months);
  const series = useSeriesList(contextId);
  const annual = useMemo(() => (series.data ?? []).filter((s) => s.kind === 'anual'), [series.data]);
  const occurrences = useQueries({
    queries: annual.map((s) => ({ queryKey: ['series', 'occurrences', s.id], queryFn: () => repo.listSeriesOccurrences(s.id), enabled: series.isSuccess })),
  });
  const commitments = useCommitments(contextId, current);
  // Pagamentos de fatura de cartão entre os gastos: divididos pelas categorias da fatura, como em "Por categoria".
  const allRecords = records.every((r) => r.isSuccess) ? records.flatMap((r) => r.data ?? []) : undefined;
  const invoices = useInvoicesOfRecords(contextId, current, allRecords);
  const parts: QueryPart[] = [...records, series, ...occurrences, commitments, invoices];
  const ready = parts.every((p) => p.isSuccess);
  const version = `${stamp(records)}#${stamp(occurrences)}#${invoices.dataUpdatedAt}`;
  const value = useMemo((): EssentialEstimate | undefined => {
    if (!ready || !contextId) return undefined;
    const committed = summarizeCommitted(commitments.data!, contextId, current, today, []).committedCents;
    const annualIds = annualCommitmentIds(occurrences.flatMap((o) => o.data ?? []));
    return essentialMonthly(records.flatMap((r) => r.data ?? []), current, committed, annualIds, invoices.data ?? []);
  }, [ready, contextId, current, today, commitments.data, version]); // eslint-disable-line react-hooks/exhaustive-deps
  return combineParts<EssentialEstimate>(parts, value);
}

/**
 * "Seu mês em 30 segundos" (D-052): os cartões do mês, montados no core (`buildSeuMes`) com as leituras que o Resumo, Contas a pagar, o
 * orçamento e as metas já fazem (as mesmas chaves: toda escrita recarrega). O mês anterior entra só para a comparação em "Para onde
 * foi". Num mês que passou, lê também a marca "Conferi este mês" (a frase do mês vazio e conferido). Sem dado parcial: uma falha de
 * qualquer leitura falha tudo, nunca um cartão com zero no lugar do valor.
 */
export function useSeuMes(contextId: string | undefined, month: IsoMonth) {
  const { today } = useSession();
  const records = useMonthRecords(contextId, month);
  const breakdown = useCategoryBreakdown(contextId, month);
  const previous = useCategoryBreakdown(contextId, addMonths(month, -1));
  const commitments = useCommitments(contextId, month);
  const budget = useMonthBudget(contextId, month);
  const goals = useGoals(contextId);
  const movements = useGoalMovementsInMonth(contextId, month);
  // "Conferi este mês" (D-060): só num mês que passou, e só ele pode estar conferido; sem a leitura, nunca um "conferido" que não foi lido.
  const needsCheck = month < monthOf(today);
  const checks = useMonthCheckRow(needsCheck ? contextId : undefined, month);
  const parts: QueryPart[] = [records, breakdown, previous, commitments, budget, goals, movements, ...(needsCheck ? [checks] : [])];
  const ready = parts.every((p) => p.isSuccess);
  const summary = records.summary;
  const toPay = commitments.summary;
  const paidChecked = needsCheck ? checks.row?.paidChecked === true : false;
  const value = useMemo((): SeuMesView | undefined => {
    if (!ready || !summary || !toPay || !breakdown.data || !previous.data || !goals.data || !movements.data) return undefined;
    return buildSeuMes({
      month,
      today,
      summary,
      breakdown: breakdown.data,
      previousBreakdown: previous.data,
      toPay,
      budget: budget.summary,
      goals: { count: goals.data.length, savedInMonthCents: savedInMonth(countedGoalMovements(movements.data, goals.data), month), plannedCents: plannedForGoals(goals.data) },
      paidChecked,
    });
  }, [ready, month, today, summary, toPay, breakdown.data, previous.data, budget.summary, goals.data, movements.data, paidChecked]);
  return combineParts<SeuMesView>(parts, value);
}

/** Depois de gravar uma meta ou um movimento: a meta confirmada entra na hora; listas e movimentos recarregam; conta como anotação. */
function useInvalidateGoals() {
  const qc = useQueryClient();
  return (w: GoalWrite, deleted = false) => {
    const id = w.goal.id;
    if (deleted) {
      // Confirmada a exclusão: a meta e o histórico dela já não existem para a pessoa.
      qc.setQueryData(['goals', 'one', id], null);
      qc.setQueryData(['goals', 'movements', id], []);
    } else {
      qc.setQueryData(['goals', 'one', id], w.goal);
      qc.invalidateQueries({ queryKey: ['goals', 'movements', id] });
    }
    qc.invalidateQueries({ queryKey: ['goals', 'list'] });
    qc.invalidateQueries({ queryKey: ['goals', 'month'] });
    // Toda escrita de metas é anotação: muda a atividade e, com ela, a revisão dos últimos meses.
    qc.invalidateQueries({ queryKey: ['returnReview'] });
    // A meta excluída deixa de aparecer como a meta de um investimento (D-099, item 13).
    if (deleted) {
      qc.invalidateQueries({ queryKey: ['investments', 'list'] });
      qc.invalidateQueries({ queryKey: ['investments', 'one'] });
    }
  };
}

// ---------------------------------------------------------------------------
// Investimentos (D-093): só no Pessoal.
// ---------------------------------------------------------------------------

export function useInvestments(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['investments', 'list', contextId], queryFn: () => repo.listInvestments(contextId!), enabled: Boolean(contextId) });
}

export function useInvestment(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['investments', 'one', id], queryFn: () => repo.getInvestment(id!), enabled: Boolean(id) });
}

export function useInvestmentMovements(investmentId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['investments', 'movements', investmentId], queryFn: () => repo.listInvestmentMovements(investmentId!), enabled: Boolean(investmentId) });
}

/** Movimentos de toda a carteira do contexto (para a rentabilidade da carteira). */
export function useContextInvestmentMovements(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['investments', 'context-movements', contextId],
    queryFn: () => repo.listContextInvestmentMovements(contextId!),
    enabled: Boolean(contextId),
  });
}

/**
 * CDI e IPCA desde `fromMonth` (função "indices"; exemplo na demonstração). Uma consulta por sessão e mês de partida, guardada por 6
 * horas; falha não tenta de novo sozinha (a tela diz que não conseguiu e mostra a rentabilidade mesmo assim).
 */
export function useMarketIndices(fromMonth: IsoMonth | null) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['investments', 'indices', fromMonth],
    queryFn: () => repo.getMarketIndices(fromMonth!),
    enabled: fromMonth !== null,
    staleTime: 6 * 60 * 60 * 1000,
    retry: false,
  });
}

/**
 * Preço do dia dos títulos públicos e cota dos fundos (função "precos"; exemplo na demonstração). Guardado por 6 horas; falha não tenta de
 * novo sozinha (a tela diz que não conseguiu e o valor do extrato continua o que vale).
 */
export function usePublicPrices(request: { treasury: boolean; fundos: readonly string[] } | null) {
  const repo = useRepo();
  const fundos = request ? [...request.fundos].sort() : [];
  return useQuery({
    queryKey: ['investments', 'prices', request?.treasury ?? false, fundos.join(',')],
    queryFn: () => repo.getPublicPrices({ treasury: request!.treasury, fundos }),
    enabled: request !== null && (request.treasury || fundos.length > 0),
    staleTime: 6 * 60 * 60 * 1000,
    retry: false,
  });
}

/** Plano de aportes por mês nos investimentos (D-099, item 12), ou null sem plano. */
export function useInvestmentPlan(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['investments', 'plan', contextId], queryFn: () => repo.getInvestmentPlan(contextId!), enabled: Boolean(contextId) });
}

/** Definir (valor) ou tirar (null) o plano de aportes. É anotação: recarrega também a atividade. */
export function useSetInvestmentPlan() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; plannedCents: Cents | null }) => repo.setInvestmentPlan(v.key, v.contextId, v.plannedCents),
    onSuccess: (plan, v) => {
      qc.setQueryData(['investments', 'plan', v.contextId], plan);
      qc.invalidateQueries({ queryKey: ['returnReview'] });
    },
  });
}

/** Toda escrita de investimentos: recarrega a lista, o investimento, os movimentos e a atividade (é anotação). */
export function useInvalidateInvestments() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['investments', 'list'] });
    qc.invalidateQueries({ queryKey: ['investments', 'one'] });
    qc.invalidateQueries({ queryKey: ['investments', 'movements'] });
    qc.invalidateQueries({ queryKey: ['investments', 'context-movements'] });
    qc.invalidateQueries({ queryKey: ['returnReview'] });
    // Meta que lê o valor dos investimentos ligados (D-099, item 13 fase 2): o valor guardado muda junto.
    qc.invalidateQueries({ queryKey: ['goals'] });
  };
}

/** Criar meta ou reserva (com "já guardado" opcional). */
export function useCreateGoal() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; input: NewGoalInput }) => repo.createGoal(v.key, v.contextId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUpdateGoal() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: GoalInput }) => repo.updateGoal(v.key, v.id, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

/** De onde vem o valor guardado da meta (D-099, item 13 fase 2): dos registros ou dos investimentos ligados. */
export function useSetGoalValueSource() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; source: GoalValueSource }) => repo.setGoalValueSource(v.key, v.id, v.version, v.source),
    onSuccess: (w) => invalidate(w),
  });
}

/** Concluir, arquivar e reativar. */
export function useSetGoalStatus() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; status: GoalStatus }) => repo.setGoalStatus(v.key, v.id, v.version, v.status),
    onSuccess: (w) => invalidate(w),
  });
}

export function useDeleteGoal() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteGoal(v.key, v.id, v.version),
    onSuccess: (w) => invalidate(w, true),
  });
}

/** Aporte, resgate, rendimento recebido, valorização e desvalorização (sem versão: a versão da meta não sobe). */
export function useAddGoalMovement() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; goalId: string; kind: GoalMovementKind; input: GoalMovementInput }) =>
      repo.addGoalMovement(v.key, v.goalId, v.kind, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUpdateGoalMovement() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; movementId: string; version: number; input: GoalMovementInput }) =>
      repo.updateGoalMovement(v.key, v.movementId, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useDeleteGoalMovement() {
  const repo = useRepo();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (v: { key: string; movementId: string; version: number }) => repo.deleteGoalMovement(v.key, v.movementId, v.version),
    onSuccess: (w) => invalidate(w),
  });
}

// ---------------------------------------------------------------------------
// Contas de origem do dinheiro (D-043, Ciclo G1)
// ---------------------------------------------------------------------------

/** Depois de gravar uma conta: a lista e o espaço (as contas ativas dos seletores) recarregam; conta como anotação. */
const refreshAccounts = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['accounts'] });
  qc.invalidateQueries({ queryKey: ['space'] });
  qc.invalidateQueries({ queryKey: ['returnReview'] });
};

/** Contas: findSaved usa findAccountOperation (a conta é o alvo da operação). */
export function useAccountOperationKey(scope?: string) {
  const repo = useRepo();
  return useOperationAttempts<{ action: AccountAction; accountId: string }>(
    (key) => repo.findAccountOperation(key),
    refreshAccounts,
    scope,
    async (found) => {
      if (found.action !== 'criar_conta') return true;
      const space = await repo.getSpace();
      if (!space) return false;
      // A conta pode ter sido criada no Pessoal, na Família ou no negócio da pessoa (D-113).
      const [family, business] = await Promise.all([repo.getFamily(), repo.getBusiness()]);
      const contexts = [space.personalContextId, ...(family ? [family.context.id] : []), ...(business ? [business.id] : [])];
      for (const ctx of contexts) if ((await repo.listAccounts(ctx)).some((a) => a.id === found.accountId)) return true;
      return false;
    },
  );
}

export function useCreateAccount() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; input: AccountInput }) => repo.createAccount(v.key, v.contextId, v.input),
    onSuccess: () => refreshAccounts(qc),
  });
}

export function useUpdateAccount() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: AccountInput }) => repo.updateAccount(v.key, v.id, v.version, v.input),
    onSuccess: () => refreshAccounts(qc),
  });
}

export function useSetDefaultAccount() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.setDefaultAccount(v.key, v.id, v.version),
    onSuccess: () => refreshAccounts(qc),
  });
}

/** Arquivar e reativar; ao arquivar a principal, newDefaultId é a conta que passa a ser a principal. */
export function useSetAccountStatus() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; status: AccountStatus; newDefaultId?: string | null }) =>
      repo.setAccountStatus(v.key, v.id, v.version, v.status, v.newDefaultId ?? null),
    onSuccess: () => refreshAccounts(qc),
  });
}

export function useDeleteAccount() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteAccount(v.key, v.id, v.version),
    onSuccess: () => refreshAccounts(qc),
  });
}

// ---------------------------------------------------------------------------
// Plano de guardar (D-036)
// ---------------------------------------------------------------------------

/** Resposta da própria pessoa no contexto, ou null (nunca respondeu). Só dela: nem a Família nem a empresa leem. */
export function useSavingsCheck(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: ['savings', contextId], queryFn: () => repo.getSavingsCheck(contextId!), enabled: Boolean(contextId) });
}

/** 4º passo de "Primeiros passos" ("Planejar quanto guardar"): concluído com a resposta "consigo" ou "agora não". */
export function useSavingsStepDone(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['savings', contextId],
    queryFn: () => repo.getSavingsCheck(contextId!),
    enabled: Boolean(contextId),
    select: isSavingsStepDone,
  });
}

/** O card da pergunta na aba Metas: a resposta, o dia da última mudança da renda de referência e o estado (savingsCardState). */
export interface SavingsCardData {
  check: SavingsCheck | null;
  /** Instante da última mudança da renda de referência para outro valor (lastIncomeReferenceChangeAt), ou null. */
  incomeChangedAt: string | null;
  state: SavingsCardState;
}

export function useSavingsCard(contextId: string | undefined) {
  const { today } = useSession();
  const space = useSpace();
  const check = useSavingsCheck(contextId);
  const refs = useIncomeReferences(contextId);
  const parts: QueryPart[] = [space, check, refs];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo((): SavingsCardData | undefined => {
    if (!ready) return undefined;
    const answer = check.data ?? null;
    const incomeChangedAt = lastIncomeReferenceChangeAt(refs.data!);
    return { check: answer, incomeChangedAt, state: savingsCardState(answer, today, incomeChangedAt) };
  }, [ready, check.data, refs.data, today]);
  return combineParts<SavingsCardData>(parts, value);
}

/**
 * O que savingsPlan precisa além do valor por mês, que a tela digita: as metas, os movimentos do mês atual e os gastos
 * essenciais. suggestedEssentialCents: a base da reserva que já existe ou, sem reserva, a sugestão (null = a pessoa informa);
 * a pessoa pode ajustá-la antes de chamar savingsPlan({ monthlyCents, essentialCents, goals, movements, today, chosenStageId }).
 */
export interface SavingsPlanInputs {
  goals: Goal[];
  movements: GoalMovement[];
  estimate: EssentialEstimate;
  suggestedEssentialCents: Cents | null;
}

export function useSavingsPlanInputs(contextId: string | undefined) {
  const { today } = useSession();
  const goals = useGoals(contextId);
  const movements = useGoalMovementsInMonth(contextId, monthOf(today));
  const estimate = useEssentialEstimate(contextId);
  const parts: QueryPart[] = [goals, movements, estimate];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo((): SavingsPlanInputs | undefined => {
    if (!ready) return undefined;
    const list = goals.data!;
    const reserve = organizeGoals(list).reserve;
    const est = estimate.data!;
    return { goals: list, movements: movements.data!, estimate: est, suggestedEssentialCents: reserveEssentialBaseCents(reserve) ?? est.amountCents };
  }, [ready, goals.data, movements.data, estimate.data]);
  return combineParts<SavingsPlanInputs>(parts, value);
}

/**
 * Responder "Sim, consigo", "Agora não" ou "Responder depois" (versão 0 = ainda não respondeu). Confirmada pelo servidor, a
 * resposta entra na hora no cache (card, plano e passo 4 de Primeiros passos). Não é anotação: não mexe na revisão dos
 * últimos meses.
 */
export function useSetSavingsAnswer() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; expectedVersion: number; answer: SavingsAnswer; monthlyCents?: Cents | null }) =>
      repo.setSavingsAnswer(v.key, v.contextId, v.expectedVersion, v.answer, v.monthlyCents ?? null),
    onSuccess: (check) => {
      qc.setQueryData(['savings', check.contextId], check);
      qc.invalidateQueries({ queryKey: ['savings'] });
    },
  });
}

// ---------------------------------------------------------------------------
// "Como você conheceu o Clarevo?" (D-067, item 2)
// ---------------------------------------------------------------------------

/**
 * A resposta da própria pessoa, ou null (nunca respondeu). Só dela: nem a Família nem a empresa leem, e a leitura só roda em conta real
 * (`enabled` falso na demonstração e antes de a pessoa existir). Falha de carga nunca vira "não respondeu": a tela não pergunta.
 */
export function useSignupSource(enabled: boolean) {
  const repo = useRepo();
  const { user } = useSession();
  return useQuery({ queryKey: [SIGNUP_SOURCE_QUERY_KEY, user?.id], queryFn: () => repo.getSignupSource(), enabled: enabled && Boolean(user) });
}

/**
 * Responder ou mudar a origem (versão 0 = ainda não respondeu). Confirmada pelo servidor, a resposta entra na hora no cache (o cartão do
 * Resumo some e Conta mostra a escolha). Recusada por `versao_desatualizada` (outro aparelho respondeu antes), a leitura é recarregada,
 * como nas metas e na conferência de mês, para o próximo toque mandar a versão certa. Não é anotação: não mexe na revisão dos últimos meses.
 */
export function useSetSignupSource() {
  const repo = useRepo();
  const qc = useQueryClient();
  const { user } = useSession();
  return useMutation({
    mutationFn: (v: { key: string; expectedVersion: number; source: SignupSourceOption }) => repo.setSignupSource(v.key, v.expectedVersion, v.source),
    onSuccess: (row) => signupSourceSaved(qc, user?.id, row),
    onError: (e) => {
      if (isRepoError(e)) signupSourceRefused(qc, e.code);
    },
  });
}

// ---------------------------------------------------------------------------
// Cartões de crédito (D-037) e notas fiscais (D-038, Ciclo E)
// ---------------------------------------------------------------------------

/**
 * Chaves de consulta: tudo de cartão fica sob ['cards', ...], então uma só invalidação de ['cards'] recarrega cartões, lançamentos,
 * faturas, "Por categoria" com faturas e o aviso de nota já anotada. Contas de fatura são contas a pagar comuns (['commitments']).
 */
const cardKeys = {
  list: (ctx: string | undefined) => ['cards', 'list', ctx] as const,
  one: (id: string | undefined) => ['cards', 'one', id] as const,
  entry: (id: string | undefined) => ['cards', 'entry', id] as const,
  entries: (cardId: string | undefined) => ['cards', 'entries', cardId] as const,
  invoiceItems: (cardId: string | undefined) => ['cards', 'invoiceItems', cardId] as const,
  invoices: (cardId: string | undefined, today: IsoDate) => ['cards', 'invoices', cardId, today] as const,
};

/** Cartões vivos do contexto (ativos e arquivados), por criação, com limite usado e fatura atual (card_items). */
export function useCards(contextId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: cardKeys.list(contextId), queryFn: () => repo.listCards(contextId!), enabled: Boolean(contextId) });
}

/** Um cartão vivo; data null = excluído, inexistente ou sem leitura. */
export function useCard(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: cardKeys.one(id), queryFn: () => repo.getCard(id!), enabled: Boolean(id) });
}

/** Um lançamento (a compra pelo id dela), por exemplo para abrir "compra=<id>" de nota_ja_anotada. */
export function useCardEntry(id: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: cardKeys.entry(id), queryFn: () => repo.getCardEntry(id!), enabled: Boolean(id) });
}

/** Lançamentos vivos do cartão (a compra é uma linha com o valor total), por criação. */
export function useCardEntries(cardId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: cardKeys.entries(cardId), queryFn: () => repo.listCardEntries(cardId!), enabled: Boolean(cardId) });
}

/** Faturas do cartão como a visão invoice_items (totais sem as linhas), do mês mais antigo ao mais novo. */
export function useInvoiceItems(cardId: string | undefined) {
  const repo = useRepo();
  return useQuery({ queryKey: cardKeys.invoiceItems(cardId), queryFn: () => repo.listInvoiceItems(cardId!), enabled: Boolean(cardId) });
}

/**
 * Faturas montadas do cartão (loadInvoices: lançamentos + contas de fatura + hoje), com linhas por parcela, composição e
 * situação. É a fonte de /cartoes/[id], da fatura, de purchasePreview(card, data, parcelas, paidInvoiceMonths(faturas), hoje), que
 * diz em qual fatura a compra entra ou se ela cairia numa fatura paga, e de invoiceFor(card, faturas, mês, hoje). Depende de hoje
 * (aberta, fechada), então a chave o traz.
 */
export function useCardInvoices(card: Pick<Card, 'id' | 'closingDay' | 'dueDay'> | null | undefined) {
  const repo = useRepo();
  const { today } = useSession();
  return useQuery({
    queryKey: cardKeys.invoices(card?.id, today),
    queryFn: (): Promise<Invoice[]> => loadInvoices(repo, card!, today),
    enabled: Boolean(card),
  });
}

/** Um cartão com as faturas montadas e o resumo (fatura atual, fechadas sem pagamento, limite usado e restante). */
export interface CardOverview {
  card: Card;
  invoices: Invoice[];
  summary: CardSummary;
}

/**
 * Todos os cartões do contexto com faturas e resumo (summarizeCard), para /cartoes e para o seletor de cartão do Anotar gasto.
 * Sem dado parcial: falha ou carregando, nunca uma lista sem fatura.
 */
export function useCardsOverview(contextId: string | undefined) {
  const repo = useRepo();
  const { today } = useSession();
  const cards = useCards(contextId);
  const list = cards.data ?? [];
  const invoices = useQueries({
    queries: list.map((card) => ({
      queryKey: cardKeys.invoices(card.id, today),
      queryFn: (): Promise<Invoice[]> => loadInvoices(repo, card, today),
      enabled: cards.isSuccess,
    })),
  });
  const parts: QueryPart[] = [cards, ...invoices];
  const ready = parts.every((p) => p.isSuccess);
  const version = `${stamp([cards])}|${stamp(invoices)}`;
  const value = useMemo(
    (): CardOverview[] | undefined =>
      ready ? list.map((card, i) => ({ card, invoices: invoices[i]!.data!, summary: summarizeCard(card, invoices[i]!.data!, today) })) : undefined,
    [ready, today, version], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<CardOverview[]>(parts, value);
}

/**
 * Faturas pagas pelos gastos de uma lista (loadInvoicesOfRecords), para "Por categoria". Sem pagamento de fatura na lista, não
 * faz leitura nenhuma (data []). A chave traz só os cartões que aparecem e hoje.
 */
export function useInvoicesOfRecords(contextId: string | undefined, month: IsoMonth, records: readonly FinancialRecord[] | undefined) {
  const repo = useRepo();
  const { today } = useSession();
  const cardIds = records ? [...new Set(records.flatMap((r) => (r.invoice ? [r.invoice.cardId] : [])))].sort().join(',') : '';
  return useQuery({
    queryKey: ['cards', 'ofRecords', contextId, month, today, cardIds],
    queryFn: (): Promise<Invoice[]> => loadInvoicesOfRecords(repo, records!, today),
    enabled: Boolean(contextId) && records !== undefined,
  });
}

/**
 * "Por categoria" do mês com os pagamentos de fatura divididos pelas categorias da fatura (categoryBreakdown(paid, faturas)).
 * Pago do mês de useMonthRecords; sem dado parcial (nunca o gasto da fatura numa categoria só por falta de leitura).
 */
export function useCategoryBreakdown(contextId: string | undefined, month: IsoMonth) {
  const records = useMonthRecords(contextId, month);
  const paid = records.summary?.composition.paid;
  const invoices = useInvoicesOfRecords(contextId, month, paid);
  const parts: QueryPart[] = [records, invoices];
  const value = useMemo(
    (): CategoryShare[] | undefined => (paid && invoices.data ? categoryBreakdown(paid, invoices.data) : undefined),
    [paid, invoices.data],
  );
  return combineParts<CategoryShare[]>(parts, value);
}

/**
 * Análises › Categorias (D-059): o mesmo "Por categoria" do Pago (`categoryBreakdown`, com a fatura paga dividida pelas categorias dela)
 * e as partes por categoria dos mesmos gastos (`paidCategoryParts`), para o cartão "Categoria selecionada" listar os lançamentos do mês
 * em cada categoria. As leituras são as de sempre (`records` e as faturas), então toda escrita recarrega a tela. Sem dado parcial: uma
 * falha de qualquer leitura falha tudo, nunca um gasto na categoria errada por falta de leitura. Só leitura.
 */
export interface CategoryAnalysis {
  paidCents: number;
  shares: CategoryShare[];
  parts: CategoryPart[];
  /** Algum gasto do mês é pagamento de fatura de cartão (a tela explica que ele entra dividido pelas categorias). */
  hasInvoicePayment: boolean;
}

export function useCategoryAnalysis(contextId: string | undefined, month: IsoMonth) {
  const records = useMonthRecords(contextId, month);
  const paid = records.summary?.composition.paid;
  const paidCents = records.summary?.paidCents;
  const invoices = useInvoicesOfRecords(contextId, month, paid);
  const parts: QueryPart[] = [records, invoices];
  const value = useMemo(
    (): CategoryAnalysis | undefined =>
      paid && paidCents !== undefined && invoices.data
        ? {
            paidCents,
            shares: categoryBreakdown(paid, invoices.data),
            parts: paidCategoryParts(paid, invoices.data),
            hasInvoicePayment: paid.some((r) => Boolean(r.invoice)),
          }
        : undefined,
    [paid, paidCents, invoices.data],
  );
  return combineParts<CategoryAnalysis>(parts, value);
}

/**
 * "Recebido por categoria" do mês (Evolução, fase 2): os recebimentos de useMonthRecords agrupados por categoria
 * (`receivedCategoryBreakdown`, o mesmo desenho de "Por categoria" de Pago). Sem dado parcial: falha de leitura é erro, nunca lista vazia.
 */
export function useReceivedBreakdown(contextId: string | undefined, month: IsoMonth) {
  const records = useMonthRecords(contextId, month);
  const received = records.summary?.composition.received;
  const value = useMemo((): CategoryShare[] | undefined => (received ? receivedCategoryBreakdown(received) : undefined), [received]);
  return combineParts<CategoryShare[]>([records], value);
}

/**
 * As partes por categoria dos lançamentos do mês na métrica da Evolução (`paidCategoryParts` com as faturas dos pagamentos de fatura, ou
 * `receivedCategoryParts`): as mesmas leituras de "Por categoria" e do Resumo (as chaves começam por 'records' e 'cards': toda escrita
 * recarrega). Sem dado parcial: uma falha de qualquer leitura falha tudo. Só leitura.
 */
function useMonthCategoryParts(contextId: string | undefined, month: IsoMonth, metric: EvolutionMetric) {
  const records = useMonthRecords(contextId, month);
  const paid = records.summary?.composition.paid;
  const received = records.summary?.composition.received;
  // Em Recebido não há fatura para ler: a lista vazia deixa a consulta de faturas sem trabalho.
  const invoices = useInvoicesOfRecords(contextId, month, metric === 'pago' ? paid : received ? [] : undefined);
  const value = useMemo(
    (): CategoryPart[] | undefined =>
      metric === 'pago' ? (paid && invoices.data ? paidCategoryParts(paid, invoices.data) : undefined) : received && invoices.data ? receivedCategoryParts(received) : undefined,
    [metric, paid, received, invoices.data],
  );
  return combineParts<CategoryPart[]>([records, invoices], value);
}

/**
 * "Entender o que mudou" (Evolução, fase 2): a explicação entre o mês escolhido e o mês de comparação do plano, montada no core
 * (`evolutionExplanation`) com os lançamentos dos dois meses, que as consultas de sempre já trazem. Chame só com o plano pronto (com
 * mês de comparação) e só quando a seção está aberta: fechada, nada é lido. Só leitura, nada é gravado. Sem dado parcial.
 */
export function useEvolutionExplanation(contextId: string | undefined, plan: EvolutionExplainPlan) {
  const base = useMonthCategoryParts(contextId, plan.baseMonth ?? plan.month, plan.metric);
  const current = useMonthCategoryParts(contextId, plan.month, plan.metric);
  const value = useMemo((): EvolutionExplanation | undefined => {
    if (!base.data || !current.data || plan.baseMonth === null) return undefined;
    return evolutionExplanation(plan, base.data, current.data);
  }, [plan, base.data, current.data]);
  return combineParts<EvolutionExplanation>([base, current], value);
}

/**
 * "Renda comprometida" mês a mês na Evolução (fase 3, D-062 item 4): uma leitura de `listCommitments` por mês fechado da janela (a mesma
 * do "Ainda a pagar" e da tela Renda comprometida, `month_committed` repetido no core por `summarizeCommitted`; no máximo 11 por janela, e
 * as chaves `['commitments', contexto, mês]` são compartilhadas entre as janelas de 3, 6 e 12 meses) e uma de `listIncomeReferences`.
 * Só depois da sincronização do dia, como `useCommitments` (o mês anterior pode ganhar conta na geração), e só com `enabled` (o valor
 * Renda comprometida escolhido): fora dele nada é lido. O mês atual nunca é lido (só meses fechados). As chaves começam por
 * 'commitments' e 'incomeRefs', então toda escrita de conta, pagamento ou referência recarrega. Sem dado parcial: uma falha de qualquer
 * leitura falha tudo, nunca um 0%.
 */
export function useEvolutionCommitted(contextId: string | undefined, months: readonly IsoMonth[], enabled: boolean) {
  const repo = useRepo();
  const { today } = useSession();
  const currentMonth = monthOf(today);
  const sync = useSeriesSync(contextId);
  const on = enabled && Boolean(contextId);
  const closed = useMemo(() => phase3ClosedMonths(months, currentMonth), [months, currentMonth]);
  const lists = useQueries({
    queries: closed.map((m) => ({
      queryKey: ['commitments', contextId, m],
      queryFn: () => repo.listCommitments(contextId!, m),
      enabled: on && synced(sync),
    })),
  });
  const refs = useQuery({ queryKey: ['incomeRefs', contextId], queryFn: () => repo.listIncomeReferences(contextId!), enabled: on });
  const done = synced(sync);
  const syncPart: QueryPart = { isSuccess: done, isError: !done && sync.isError, error: sync.error, isFetching: sync.isFetching, refetch: () => sync.refetch() };
  const parts: QueryPart[] = [syncPart, ...lists, refs];
  const ready = on && parts.every((p) => p.isSuccess);
  const version = stamp(lists);
  const value = useMemo(
    (): Phase3Point[] | undefined =>
      ready && contextId
        ? committedEvolutionPoints({
            months,
            currentMonth,
            contextId,
            today,
            commitmentsByMonth: new Map(closed.map((m, i) => [m, lists[i]!.data!] as const)),
            refs: refs.data!,
          })
        : undefined,
    [ready, contextId, months, currentMonth, today, closed, version, refs.data], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<Phase3Point[]>(parts, value);
}

/**
 * "Guardado em metas" mês a mês na Evolução (fase 3, D-062 item 4): as metas (`listGoals`) e os movimentos de cada mês fechado da janela
 * (`listGoalMovementsInMonth`, no máximo 11 por janela, com as chaves `['goals', 'month', contexto, mês]` das telas de metas), pela conta
 * de `savedInMonth` (aportes menos resgates). Só com `enabled` (o valor Guardado em metas escolhido); o mês atual nunca é lido. Toda escrita
 * de meta recarrega (as chaves começam por 'goals'). Sem dado parcial: uma falha de qualquer leitura falha tudo.
 */
export function useEvolutionSavings(contextId: string | undefined, months: readonly IsoMonth[], enabled: boolean) {
  const repo = useRepo();
  const { today } = useSession();
  const currentMonth = monthOf(today);
  const on = enabled && Boolean(contextId);
  const closed = useMemo(() => phase3ClosedMonths(months, currentMonth), [months, currentMonth]);
  const goals = useQuery({ queryKey: ['goals', 'list', contextId], queryFn: () => repo.listGoals(contextId!), enabled: on });
  const lists = useQueries({
    queries: closed.map((m) => ({
      queryKey: ['goals', 'month', contextId, m],
      queryFn: () => repo.listGoalMovementsInMonth(contextId!, m),
      enabled: on,
    })),
  });
  const parts: QueryPart[] = [goals, ...lists];
  const ready = on && parts.every((p) => p.isSuccess);
  const version = stamp(lists);
  const value = useMemo(
    (): Phase3Point[] | undefined =>
      ready
        ? savingsEvolutionPoints({
            months,
            currentMonth,
            goals: goals.data!,
            movementsByMonth: new Map(closed.map((m, i) => [m, lists[i]!.data!] as const)),
            timeZone: deviceTimeZone(),
          })
        : undefined,
    [ready, months, currentMonth, closed, version, goals.data], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<Phase3Point[]>(parts, value);
}

/** Os meses de uma janela da Evolução, do mais antigo ao mês atual (estável entre renderizações). */
export function useEvolutionWindowMonths(windowMonths: EvolutionWindow): IsoMonth[] {
  const { today } = useSession();
  const currentMonth = monthOf(today);
  return useMemo(() => evolutionMonths(currentMonth, windowMonths), [currentMonth, windowMonths]);
}

/**
 * `months_overview` em pedaços de até 12 meses (D-105: 24 e 36 meses na Evolução, sem mudar o banco). Cada pedaço usa a chave de
 * `useMonthsOverview` (o de 12 meses é o mesmo cache de sempre). Sem dado parcial: o gráfico só sai com todos os pedaços lidos, e uma
 * falha de qualquer um falha tudo (nunca um mês que não veio virando "sem registros").
 */
export function useMonthsOverviewChunks(contextId: string | undefined, chunks: readonly { from: IsoMonth; to: IsoMonth }[]) {
  const repo = useRepo();
  const results = useQueries({
    queries: chunks.map((c) => ({
      queryKey: ['records', 'overview', contextId, c.from, c.to],
      queryFn: () => repo.monthsOverview(contextId!, c.from, c.to),
      enabled: Boolean(contextId),
    })),
  });
  const ready = results.length > 0 && results.every((r) => r.isSuccess);
  const version = stamp(results);
  const value = useMemo(
    (): MonthOverview[] | undefined => (ready ? results.flatMap((r) => r.data ?? []) : undefined),
    [ready, version], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return combineParts<MonthOverview[]>(results, value);
}

/**
 * Calendário financeiro (D-105), só leitura: as contas com vencimento no mês (`listCommitmentsDueBetween`, depois da sincronização do dia,
 * como "Próximos meses"), os gastos fixos para a previsão, as metas e, só no Pessoal, os investimentos e o plano de aportes. As chaves são
 * as das outras telas (começam por 'commitments', 'series', 'goals' e 'investments'): toda escrita recarrega. Sem dado parcial.
 */
export function useFinancialCalendar(
  contextId: string | undefined,
  month: IsoMonth,
  opts: { personal: boolean; goalDepositDay: number | null; investmentDepositDay: number | null },
) {
  const repo = useRepo();
  const { today } = useSession();
  const sync = useSeriesSync(contextId);
  const due = useQuery({
    queryKey: ['commitments', 'due', contextId, month, month],
    queryFn: () => repo.listCommitmentsDueBetween(contextId!, month, month),
    enabled: Boolean(contextId) && synced(sync),
  });
  const dueList = afterSync(sync, due);
  const series = useSeriesList(contextId);
  const goals = useGoals(contextId);
  const investments = useInvestments(opts.personal ? contextId : undefined);
  const plan = useInvestmentPlan(opts.personal ? contextId : undefined);
  const parts: QueryPart[] = [dueList, series, goals, ...(opts.personal ? [investments, plan] : [])];
  const ready = parts.every((p) => p.isSuccess);
  const value = useMemo(
    (): FinancialCalendar | undefined =>
      ready
        ? buildFinancialCalendar({
            month,
            today,
            commitments: dueList.data!,
            series: series.data!,
            goals: goals.data!,
            personal: opts.personal,
            investments: opts.personal ? investments.data! : null,
            investmentPlan: opts.personal ? (plan.data ?? null) : null,
            goalDepositDay: opts.goalDepositDay,
            investmentDepositDay: opts.investmentDepositDay,
          })
        : undefined,
    [ready, month, today, dueList.data, series.data, goals.data, investments.data, plan.data, opts.personal, opts.goalDepositDay, opts.investmentDepositDay],
  );
  return combineParts<FinancialCalendar>(parts, value);
}

/**
 * Nota fiscal já anotada (findReceipt): chame com o resumo da nota (ReceiptDraft.receiptKey, 64 hexadecimais), nunca a chave de
 * 44 caracteres. digest null ou malformado: não consulta. data null = não anotada. A resposta não fica em cache (gcTime 0): o
 * aviso vale para este momento, e o resumo não fica guardado na memória do app depois da tela.
 */
export function useReceiptMatch(contextId: string | undefined, digest: string | null | undefined) {
  const repo = useRepo();
  const valid = typeof digest === 'string' && receiptKeyValid(digest);
  return useQuery({
    queryKey: ['cards', 'receipt', contextId, valid ? digest : null],
    queryFn: (): Promise<ReceiptMatch | null> => repo.findReceipt(contextId!, digest!),
    enabled: Boolean(contextId) && valid,
    staleTime: 0,
    gcTime: 0,
  });
}

/**
 * Depois de gravar no cartão. Confirmados pelo servidor entram na hora: o cartão, o lançamento e todas as contas de fatura do
 * cartão (detalhe da conta). Recarregam: cartões, lançamentos e faturas (['cards']), contas a pagar e o detalhe delas (a conta
 * da fatura muda de valor, vencimento, estimado e some quando o total chega a zero), e, de onde deriva o resto, o Resumo
 * (Ainda a pagar), a renda comprometida (grupo "Faturas de cartão") e "Ainda a pagar" nos próximos meses, que leem as contas.
 * Pagar e desfazer também mexem no gasto: registros do mês (Recebido, Pago, Diferença) e "Por categoria". Toda escrita de cartão
 * conta como anotação na revisão dos últimos meses.
 * deletedCard: o cartão excluído recarrega como não encontrado. deletedEntry: o lançamento excluído, idem.
 */
function useInvalidateCard() {
  const qc = useQueryClient();
  return (w: CardWrite | InvoicePaymentWrite, opts: { deletedCard?: boolean; deletedEntry?: boolean } = {}) => {
    if (opts.deletedCard) qc.invalidateQueries({ queryKey: cardKeys.one(w.card.id), refetchType: 'none' });
    else qc.setQueryData(cardKeys.one(w.card.id), w.card);
    if (w.entry) {
      if (opts.deletedEntry) qc.invalidateQueries({ queryKey: cardKeys.entry(w.entry.id), refetchType: 'none' });
      else qc.setQueryData(cardKeys.entry(w.entry.id), w.entry);
    }
    for (const c of w.commitments) qc.setQueryData(['commitment', c.id], c);
    qc.invalidateQueries({ queryKey: ['cards'] });
    qc.invalidateQueries({ queryKey: ['commitments'] });
    qc.invalidateQueries({ queryKey: ['commitment'] });
    // Compra, estorno e exclusão de lançamento mudam o usado no mês do orçamento (a competência vem dos lançamentos).
    qc.invalidateQueries({ queryKey: BUDGET_MONTH_KEY });
    // E as compras no cartão do mês que months_overview conta (o aviso de "Conferi este mês": compra no cartão não entra em Pago).
    qc.invalidateQueries({ queryKey: ['records', 'overview'] });
    if ('record' in w) {
      qc.invalidateQueries({ queryKey: ['records'] });
      qc.invalidateQueries({ queryKey: ['record', w.record.id] });
    }
    qc.invalidateQueries({ queryKey: ['returnReview'] });
  };
}

export function useCreateCard() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; input: CardInput }) => repo.createCard(v.key, v.contextId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useUpdateCard() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; input: CardInput }) => repo.updateCard(v.key, v.id, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

/** Arquivar e reativar. */
export function useSetCardStatus() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number; status: CardStatus }) => repo.setCardStatus(v.key, v.id, v.version, v.status),
    onSuccess: (w) => invalidate(w),
  });
}

/** Só cartão sem lançamentos vivos nem conta de fatura (cartao_com_lancamentos). */
export function useDeleteCard() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; id: string; version: number }) => repo.deleteCard(v.key, v.id, v.version),
    onSuccess: (w) => invalidate(w, { deletedCard: true }),
  });
}

/** Compra no cartão (com ou sem nota: input.receiptKey é o resumo). A fatura real fica em w.entry.invoiceMonth. */
export function useAddCardPurchase() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; cardId: string; input: CardPurchaseInput }) => repo.addCardPurchase(v.key, v.cardId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

/** Compra, encargo ou estorno manual (input.kind é o do lançamento). */
export function useUpdateCardEntry() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; entryId: string; version: number; input: CardEntryInput }) =>
      repo.updateCardEntry(v.key, v.entryId, v.version, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useDeleteCardEntry() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; entryId: string; version: number }) => repo.deleteCardEntry(v.key, v.entryId, v.version),
    onSuccess: (w) => invalidate(w, { deletedEntry: true }),
  });
}

/** Informar encargos (juros, multa, IOF, anuidade, tarifa) de uma fatura. */
export function useAddCardCharge() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; cardId: string; input: CardChargeInput }) => repo.addCardCharge(v.key, v.cardId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

export function useAddCardRefund() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; cardId: string; input: CardRefundInput }) => repo.addCardRefund(v.key, v.cardId, v.input),
    onSuccess: (w) => invalidate(w),
  });
}

/**
 * Pagar a fatura (total ou outro valor). version = InvoiceItem.commitmentVersion / Invoice.commitmentVersion. Cria o gasto do
 * pagamento (entra em Pago), marca a conta da fatura e, no pagamento parcial, cria o saldo anterior na fatura seguinte (w.entry).
 */
export function usePayInvoice() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; cardId: string; month: IsoMonth; version: number; amountCents: Cents; paidOn: IsoDate; accountId?: string | null }) =>
      repo.payInvoice(v.key, v.cardId, v.month, v.version, v.amountCents, v.paidOn, v.accountId ?? null),
    onSuccess: (w) => invalidate(w),
  });
}

/** Desfazer o pagamento: apaga o gasto, reabre a conta e apaga o saldo anterior criado (w.entry, excluído). */
export function useUndoInvoicePayment() {
  const repo = useRepo();
  const invalidate = useInvalidateCard();
  return useMutation({
    mutationFn: (v: { key: string; cardId: string; month: IsoMonth; version: number }) => repo.undoInvoicePayment(v.key, v.cardId, v.month, v.version),
    onSuccess: (w) => invalidate(w, { deletedEntry: true }),
  });
}

/**
 * Importar extrato ou fatura (D-048): uma chamada de até 500 linhas por vez (a tela divide). Todo dado que a importação pode ter
 * mexido é lido de novo: registros do mês, cartões e faturas, contas a pagar, orçamento e a revisão dos últimos meses. A chave de
 * cada lote é guardada pela tela entre tentativas: repetir um lote já gravado devolve o mesmo resultado, sem duplicar.
 */
export function useImportRecords() {
  const repo = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; contextId: string; destination: ImportDestination; targetId: string; items: readonly ImportItem[] }) =>
      repo.importRecords(v.key, v.contextId, v.destination, v.targetId, v.items),
    onSuccess: () => refreshCards(qc),
  });
}

const refreshCards = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: ['cards'] });
  qc.invalidateQueries({ queryKey: BUDGET_MONTH_KEY });
  qc.invalidateQueries({ queryKey: ['commitments'] });
  qc.invalidateQueries({ queryKey: ['commitment'] });
  // Uma tentativa incerta de pagar ou desfazer pode ter mexido no gasto.
  qc.invalidateQueries({ queryKey: ['records'] });
  qc.invalidateQueries({ queryKey: ['returnReview'] });
};

/**
 * Chave de operação das escritas de cartão, guardada entre tentativas (mesmo padrão de useGoalOperationKey): findSaved confere
 * com findCardOperation se uma tentativa incerta foi gravada (cardId, entryId nas ações de lançamento, commitmentId e recordId
 * no pagamento).
 */
export function useCardOperationKey(scope?: string) {
  const repo = useRepo();
  return useOperationAttempts<{ action: CardAction; cardId: string; entryId: string | null; commitmentId: string | null; recordId: string | null }>(
    (key) => repo.findCardOperation(key),
    refreshCards,
    scope,
    async (found) => {
      // Excluído nunca conta como salvo: o cartão, a compra, o encargo ou o estorno excluídos, e o pagamento de fatura desfeito.
      switch (found.action) {
        case 'criar_cartao':
          return (await repo.getCard(found.cardId)) !== null;
        case 'criar_compra_cartao':
        case 'criar_encargo_cartao':
        case 'criar_estorno_cartao':
          return found.entryId === null || (await repo.getCardEntry(found.entryId)) !== null;
        case 'pagar_fatura':
          return found.recordId === null || (await repo.getRecord(found.recordId)) !== null;
        default:
          return true;
      }
    },
  );
}

// ---------------------------------------------------------------------------
// Contexto ativo (Pessoal, Família ou Negócio) e mês em exibição
// ---------------------------------------------------------------------------

export type SpaceKind = 'pessoal' | 'familia' | 'negocio';

export interface ViewState {
  space: SpaceKind;
  setSpace: (s: SpaceKind) => void;
  month: IsoMonth;
  setMonth: (m: IsoMonth) => void;
  /** Direção da última troca de mês (1 = adiante, -1 = para trás), para a transição. */
  monthDirection: 1 | -1;
  currentMonth: IsoMonth;
}

export const ViewContext = createContext<ViewState | null>(null);

export function useView() {
  const v = use(ViewContext);
  if (!v) throw new Error('useView fora do ViewProvider');
  return v;
}

export function canGoForward(month: IsoMonth, currentMonth: IsoMonth) {
  return addMonths(month, 1) <= currentMonth;
}

export function currentMonthOf(today: string) {
  return monthOf(today);
}
