import type { IsoDate, IsoMonth } from './dates';
import { ACCOUNT_MARK_KEYS, LEVEL_NOTE_ACTIONS, type AccountLevelState, type AccountMarkKey, type AccountMarks } from './levels';
import type { WebSubscriptionCancel, WebSubscriptionStart, WebSubscriptionStatus } from './assinatura-web/app';
import type { OwnWebEntitlement } from './assinatura-web/primeira-cobranca';
import type { WebWithdrawalResult, WebWithdrawalState } from './assinatura-web/desistencia-app';
import type { StoreForget, StoreSync } from './assinatura-lojas/app';
import { FULL_ACCESS, type Access } from './plano';
import type { BillingPeriod, PlanKind } from './plano-precos';
import { LEGAL_LATEST_VERSION, type LegalAcceptance } from './aceite';
import { addMonths, addYearsClamped, dateInMonth, isValidIsoDate, isValidIsoMonth, monthOf, monthsBetween } from './dates';
import type { Cents } from './money';
import { MAX_RECORD_CENTS } from './money';
import type {
  AccountInput,
  AccountStatus,
  Card,
  CardChargeInput,
  CardEntry,
  CardEntryInput,
  CardInput,
  CardPurchaseInput,
  CardRefundInput,
  CardStatus,
  Commitment,
  CommitmentInput,
  CommitmentSeries,
  ContextActivity,
  FinancialAccount,
  FinancialRecord,
  Goal,
  GoalInput,
  GoalMovement,
  GoalMovementInput,
  GoalMovementKind,
  GoalStatus,
  GoalValueSource,
  IncomeReference,
  MonthCheck,
  MonthCheckKind,
  NewGoalInput,
  OccurrenceMode,
  PaymentRequest,
  PersonalSpace,
  ReceiptMatch,
  RecordInput,
  RecordKind,
  ReturnDecision,
  ReturnReviewMark,
  SavingsAnswer,
  SavingsCheck,
  SeriesEditInput,
  SeriesInput,
  SeriesTerm,
} from './records';
import type {
  AccountAction,
  AffectedRef,
  BudgetAction,
  CardAction,
  CardWrite,
  CommitmentAction,
  CommitmentWrite,
  GoalAction,
  GoalImageAction,
  GoalOrderAction,
  GoalOrderWrite,
  InvestmentAction,
  InvestmentPlanAction,
  InvestmentWrite,
  GoalWrite,
  ImportAction,
  IncomeReferenceAction,
  InvoicePaymentWrite,
  RecordsRepository,
  MonthCheckAction,
  ReturnReviewAction,
  SavingsAction,
  SignupSourceAction,
  ChatAction,
  SeriesAction,
  SeriesWrite,
  SubscriptionReviewAction,
  SubscriptionReviewWrite,
} from './repository';
import { RepoError } from './repository';
import type { LinkableRecord } from './repository';
import { normalizeSubcategory, subcategoryAllowed } from './record-links';
import type { ImportDestination, ImportItem, ImportResult } from './importar/tipos';
import { IMPORT_BATCH } from './importar/tipos';
import type { FamilyAction, FamilyInvite, FamilyInviteWrite, FamilyInvitePreview, FamilyJoin, FamilyOverview, InviteRole } from './family';
import { isFamilyAction } from './family';
import { DELETE_CONFIRMATION_WORD } from './deletion';
import { MemoryFamilyHub } from './memory-family';
import type { BusinessAction, BusinessContext, BusinessContribution, BusinessContributionInput, BusinessProfile, BusinessWithdrawal, BusinessWithdrawalInput } from './business';
import type {
  AccountingBusiness,
  BusinessInvite,
  BusinessInvitePreview,
  BusinessInviteRole,
  BusinessInviteWrite,
  BusinessJoin,
  BusinessMemberRole,
  BusinessPeople,
  BusinessPeopleAction,
  PlusStatus,
} from './business-people';
import { isBusinessPeopleAction } from './business-people';
import { MemoryBusinessHub } from './memory-business-people';
import type { RecordMarks, Receivable, ReceivableAction, ReceivableInput, ReceivableReceiveWrite, ReceiveInput } from './business-receivables';
import { RECEIVED_READ_LIMIT, isPayerKind, normalizeReceivableInput, receivableInputError } from './business-receivables';
import {
  BUSINESS_DEFAULT_ACCOUNT,
  CONTRIBUTION_BUSINESS_CATEGORY,
  CONTRIBUTION_PERSONAL_CATEGORY,
  WITHDRAWAL_BUSINESS_CATEGORY,
  WITHDRAWAL_PERSONAL_CATEGORY,
  budgetCategoriesFor,
  businessNameError,
  canMoveRecord,
  contributionDescriptions,
  isBusinessProfile,
  isWithdrawal,
  normalizeBusinessName,
  withdrawalDescriptions,
} from './business';
import type { Benefit, BenefitPreview, CompanyAction, CompanyOverview, CompanyUsage, License, LicenseInviteWrite, LicenseRenewWrite } from './company';
import { isCompanyAction } from './company';
import { MemoryCompanyHub } from './memory-company';
import { SEARCH_LIMIT, compareNewestPurchase, compareNewestRecord, purchaseMatchesFilter, recordMatchesFilter } from './search';
import type { RecordSearchFilter, SearchPage } from './search';
import { referenceMonthError } from './committed';
import { installmentInvoiceMonth } from './importar/revisao';
import { ACCOUNTS_ACTIVE_MAX, ACCOUNT_KINDS, ACCOUNT_NAME_MAX, accountInputError, accountNameTaken, activeAccounts, normalizeAccountInput } from './accounts';
import {
  budgetAmountError,
  budgetMonthError,
  isBudgetCategory,
  limitMonthError,
  limitPercentError,
  readMonthBudget,
  type CategoryBudget,
  type CommitmentLimit,
} from './budget';
import {
  CARDS_ACTIVE_MAX,
  CARD_CHARGE_TYPES,
  CARD_ENTRIES_MAX,
  CARD_INSTALLMENTS_MAX,
  CARD_STATUSES,
  buildInvoices,
  cardChargeError,
  cardInputError,
  cardLimitUsed,
  cardPurchaseError,
  cardRefundError,
  invoiceClosingOn,
  invoiceCommitmentDescription,
  invoiceDueOn,
  invoiceItemOf,
  invoiceMonthOf,
  invoicePeriod,
  invoiceRecordDescription,
  normalizeCardInput,
  normalizePurchaseInput,
  normalizeRefundInput,
  purchaseInstallments,
  receiptKeyValid,
  type Invoice,
} from './cards';
import {
  GOAL_MOVEMENT_KINDS,
  GOAL_NAME_MAX,
  GOAL_NOTE_MAX,
  GOAL_STATUSES,
  GOAL_TYPES,
  ESSENTIAL_BASE_SOURCES,
  MINIMUM_RESERVE_SOURCE,
  RESERVE_MONTHS_MAX,
  RESERVE_MONTHS_MIN,
  firstNegativeDay,
  goalComposition,
  goalInputError,
  goalMovementError,
  goalTargetOf,
  initialMovementError,
  normalizeGoalNote,
  type GoalMovementChange,
} from './goals';
import {
  INVESTMENT_ACTIVE_MAX,
  applyInvestmentChange,
  exampleIndices,
  investmentInputError,
  investmentMovementError,
  investmentNegativeDay,
  investmentTotals,
  newInvestmentError,
  normalizeInvestmentName,
  type Investment,
  type InvestmentInput,
  type InvestmentMovement,
  type InvestmentMovementChange,
  type InvestmentMovementInput,
  type InvestmentMovementKind,
  type InvestmentPlan,
  type InvestmentStatus,
  type NewInvestmentInput,
} from './investments';
import { EMPTY_INVESTMENT_DETAILS, FUND_CNPJ_KINDS, QUANTITY_KINDS, indexNeedsRate, investmentDetailsError, normalizeInstitution, type InvestmentDetails } from './investment-details';
import { investmentPlanError } from './investment-plan';
import { examplePublicPrices, type PublicPrices } from './investment-prices';
import { MONTH_CHECK_KINDS, PARTS_PER_YEAR_MAX, nextMonthAllowed, recordMonth } from './records';
import { isLongAbsence, isReviewableMonth, monthsOverview as overviewOf } from './retorno';
import { savingsAnswerError, savingsAskAgainOn } from './savings';
import { signupSourceError, type SignupSource, type SignupSourceOption } from './signup-source';
import { WHATSAPP_CODE_ALPHABET, WHATSAPP_CODE_LENGTH } from './whatsapp/mensagem';
import { GOAL_PHOTO_MAX_BYTES, base64Bytes, goalPhotoMime, type GoalImage, type GoalImageChoice } from './goal-images';
import { PROFILE_PHOTO_MAX_BYTES, type ProfilePhoto, type ProfilePhotoRead, type ProfilePhotoState } from './profile-photo';
import { WHATSAPP_CODE_MINUTES } from './whatsapp/respostas';
import type { ChatCode, ChatLinkState } from './whatsapp/app';
import type { ChatChannel } from './whatsapp/respostas';
import {
  ANNUAL_MAX_YEARS,
  SERIES_LIMIT,
  affectedByDelete,
  affectedByEditFrom,
  affectedByEnd,
  affectedByYear,
  editFromMaxNumber,
  occurrencesToMaterialize,
  seriesCountsTowardLimit,
  seriesEnded,
  seriesMonthOf,
  termFor,
} from './series';
import { dueDateBounds, seriesInputError, seriesTermError } from './validation';

type RecordAction = 'criar' | 'editar' | 'excluir';

interface Operation {
  action:
    | RecordAction
    | CommitmentAction
    | SeriesAction
    | ReturnReviewAction
    | IncomeReferenceAction
    | BudgetAction
    | GoalAction
    | GoalImageAction
    | GoalOrderAction
    | InvestmentAction
    | InvestmentPlanAction
    | SavingsAction
    | CardAction
    | AccountAction
    | SubscriptionReviewAction
    | MonthCheckAction
    | SignupSourceAction
    | ChatAction
    | ImportAction
    | FamilyAction
    | CompanyAction
    | BusinessAction
    | BusinessPeopleAction
    | ReceivableAction;
  hash: string;
  contextId: string;
  recordId: string | null;
  commitmentId: string | null;
  /** Alvo genérico (target_id): a série nas ações de gasto fixo. */
  seriesId: string | null;
  /** Alvo genérico (target_id): a renda de referência nas ações de renda de referência. */
  referenceId: string | null;
  /** Alvo genérico (target_id): a linha do orçamento por categoria ou do limite pessoal nas ações de orçamento e de limite. */
  budgetId: string | null;
  /** Ações de metas: a meta e, nas ações de movimento, o movimento (target_id). */
  goalId: string | null;
  movementId: string | null;
  /** Ações de cartões: o cartão e, nas ações de lançamento, o lançamento (target_id e entry_id). */
  cardId: string | null;
  entryId: string | null;
  /** Ações de contas: a conta (target_id). */
  accountId: string | null;
  /** Importação (import_result): quantas linhas viraram lançamento e quantas já existiam. Só em 'importar_extrato'. */
  importResult: ImportResult | null;
  /** O dia em que a operação foi gravada (o created_at do banco, no dia da pessoa): a última anotação dos níveis (D-111). */
  on?: IsoDate;
  /** Negócio (D-113): o outro lançamento (target_id) da retirada (o recebimento do Pessoal) e do mover (o original). */
  targetRecordId?: string | null;
  /** A receber (D-122): o "a receber" (target_id) das quatro ações dele. */
  receivableId?: string | null;
}

/** Conta (financial_accounts): exclusão lógica (fica arquivada e some da leitura). */
type StoredAccount = FinancialAccount & { createdBy: string; createdAt: string; deletedAt?: string; deletedBy?: string };

type StoredRecord = FinancialRecord & { deletedAt?: string; importKey?: string };
/** A receber do negócio (business_receivables, D-122): exclusão lógica; a entrada que recebeu é lida do lançamento vivo ligado. */
type StoredReceivable = Omit<Receivable, 'received'> & { deletedAt?: string; deletedBy?: string };
/**
 * Conta a pagar guardada sem o pagamento (lido do gasto vivo vinculado) e sem os dados da série (lidos pela junção).
 * seriesSkipped: excluída só neste mês; o número nunca volta a ser criado.
 */
type StoredCommitment = Omit<Commitment, 'payment' | 'series' | 'invoice'> & {
  deletedAt?: string;
  seriesId: string | null;
  occurrenceNumber: number | null;
  seriesSkipped: boolean;
  /** Fatura de cartão (cartão e mês do vencimento); null nas outras contas. Imutável. */
  invoiceCardId: string | null;
  invoiceMonth: IsoMonth | null;
  /** Fechamento da fatura quando a conta foi mantida pela última vez (card_closing_on): base da marca "estimado". */
  cardClosingOn: IsoDate | null;
};
/** Série guardada sem o que é calculado (vigências, números pulados, contagens). */
type StoredSeries = Omit<CommitmentSeries, 'terms' | 'skippedNumbers' | 'paidCount' | 'openCount' | 'generating'> & { deletedAt?: string };
/** Vigência: nunca editada; "esta e as próximas" marca as substituídas. */
type StoredTerm = SeriesTerm & { id: string; seriesId: string; contextId: string; createdAt: string; supersededAt?: string };
/**
 * Marca "Conferi este mês" (month_checks): uma linha persistente por contexto, mês e tipo, com o estado (`checked`) e a versão, que cresce
 * 1 a cada marcar e cada desmarcar (a primeira marcação cria a linha na versão 1). `updatedAt` é a hora da última mudança.
 */
type StoredMonthCheck = { contextId: string; month: IsoMonth; kind: MonthCheckKind; checked: boolean; updatedAt: string; version: number };
/** Renda de referência (income_references): exclusão lógica; no máximo uma viva por contexto e mês. */
type StoredIncomeReference = IncomeReference & { deletedAt?: string; deletedBy?: string };
/** Linha do orçamento por categoria (category_budgets) e do limite pessoal (commitment_limits): exclusão lógica; no máximo uma viva por chave. */
type StoredBudget = CategoryBudget & { deletedAt?: string; deletedBy?: string };
type StoredLimit = CommitmentLimit & { deletedAt?: string; deletedBy?: string };
/** Meta (goals) sem os totais de goal_items, que são calculados dos movimentos vivos. */
type StoredGoal = Omit<
  Goal,
  'savedCents' | 'initialCents' | 'depositsCents' | 'withdrawalsCents' | 'incomeCents' | 'appreciationCents' | 'depreciationCents' | 'lastMovementOn'
> & { deletedAt?: string; deletedBy?: string };
/** Movimento de meta (goal_movements): exclusão lógica. */
type StoredGoalMovement = GoalMovement & { deletedAt?: string; deletedBy?: string };
/** Investimento (investments) sem o que é calculado (investment_items); excluir apaga de vez, como no banco. */
type StoredInvestment = Omit<Investment, 'depositsCents' | 'withdrawalsCents' | 'incomeCents' | 'valueCents' | 'lastValueOn' | 'firstMovementOn'>;
/** Cartão (cards) sem o que é calculado (card_items: limite usado e fatura atual) e lançamento do cartão (card_entries): exclusão lógica. */
type StoredCard = Omit<Card, 'usedCents' | 'currentMonth' | 'currentClosingOn' | 'currentDueOn'> & { deletedAt?: string; deletedBy?: string };
type StoredCardEntry = CardEntry & { deletedAt?: string; deletedBy?: string; importKey?: string };

const NATURES: readonly string[] = ['conta', 'financiamento', 'compra_parcelada', 'outro_parcelamento'];
const SERIES_ACTIONS: readonly string[] = [
  'criar_serie',
  'alterar_serie',
  'encerrar_serie',
  'excluir_serie',
  'informar_ano',
  'tirar_ano',
  'marcar_assinatura',
];
const GOAL_ACTIONS: readonly string[] = [
  'criar_meta',
  'alterar_meta',
  'situacao_meta',
  'excluir_meta',
  'registrar_movimento_meta',
  'alterar_movimento_meta',
  'excluir_movimento_meta',
];
const ACCOUNT_ACTIONS: readonly string[] = ['criar_conta', 'alterar_conta', 'conta_principal', 'situacao_conta', 'excluir_conta'];
const CARD_ACTIONS: readonly string[] = [
  'criar_cartao',
  'alterar_cartao',
  'situacao_cartao',
  'excluir_cartao',
  'criar_compra_cartao',
  'alterar_lancamento_cartao',
  'excluir_lancamento_cartao',
  'criar_encargo_cartao',
  'criar_estorno_cartao',
  'pagar_fatura',
  'desfazer_pagamento_fatura',
];
const COMMITMENT_ACTIONS: readonly string[] = [
  'criar_compromisso',
  'editar_compromisso',
  'excluir_compromisso',
  'pagar_compromisso',
  'desfazer_pagamento',
  'criar_ocorrencia',
];

export interface MemoryRepositoryOptions {
  actorId: string;
  displayName: string;
  timeZone?: string;
  /**
   * Dia atual (no fuso da pessoa) usado para recusar datas futuras, para a janela de geração dos gastos fixos e para a
   * atividade da revisão dos últimos meses. Pode mudar entre chamadas (testes e cenário de demonstração).
   */
  today: () => IsoDate;
  /** Atraso artificial (ms) para exibir estados de envio no protótipo. */
  latencyMs?: number;
  /**
   * Família (D-055): vínculos, convites e papéis. Repositórios de pessoas diferentes que compartilham o mesmo hub compartilham a
   * administração da Família (criar, convidar, aceitar, sair, remover, mudar papel, passar a titularidade e encerrar). Sem hub, o
   * repositório tem o próprio, só com a pessoa dele. O que cada pessoa anota na Família fica no repositório dela.
   */
  family?: MemoryFamilyHub;
  /**
   * Empresas (D-056): organizações, contratos, licenças e direitos ao plano. Repositórios de pessoas diferentes que compartilham o
   * mesmo hub compartilham a administração do benefício. Sem hub, o repositório tem o próprio, sem nenhuma empresa (conta nova
   * nunca recebe empresa de exemplo).
   */
  company?: MemoryCompanyHub;
  /**
   * Negócios (D-113) e o negócio compartilhado (D-116, Clarevo Plus): o registro dos negócios, os vínculos, os convites e a chave do Plus.
   * Repositórios de pessoas diferentes que compartilham o mesmo hub compartilham a administração dos negócios (convidar, aceitar, sair,
   * remover e mudar o papel). Sem hub, o repositório tem o próprio, com o Plus fechado. O que cada pessoa anota no negócio fica no
   * repositório dela.
   */
  business?: MemoryBusinessHub;
  /** E-mail da conta, para o convite da empresa conferir o e-mail de quem aceita. Padrão: `<pessoa>@memoria.test`. */
  email?: string;
  /**
   * Assinatura (D-083): o que my_access devolveria. Padrão: acesso pleno, sem prazo (FULL_ACCESS). A trava da escrita é do banco; aqui
   * só a leitura, para as telas.
   */
  access?: () => Access;
  /**
   * Aceite dos termos (A1): a versão que a pessoa já aceitou ao começar. Padrão: a 1, como uma conta criada pelo cadastro antes do aviso
   * da Versão 2; `null` simula uma conta criada antes do registro do aceite.
   */
  legalAccepted?: number | null;
  /**
   * A versão vigente para quem já tem conta, como `clarevo_legal_version()` (migração 0055): o `current` de `my_legal_acceptance`.
   * Padrão: a 1, como o banco até a migração 0057. Lida a cada chamada.
   */
  legalCurrent?: number;
}

/**
 * Repositório em memória com as mesmas regras do banco:
 * idempotência por (pessoa, chave), versão contra sobrescrita, exclusão lógica e validação.
 * Contas a pagar seguem as funções do banco (D-021): pagar e desfazer são atômicos e mantêm a invariante I1.
 * Gastos fixos seguem D-024 e contas do ano D-029: ocorrências são contas a pagar comuns, criadas na janela de geração,
 * com S1 a S10.
 * Revisão dos últimos meses (D-030): toda operação gravada, menos a decisão da revisão, atualiza a atividade da pessoa no
 * contexto (como o gatilho clarevo_track_activity); a geração não grava operação e não mexe nela.
 * Renda de referência (D-026): set_income_reference e delete_income_reference, com versão, exclusão lógica e no máximo
 * uma viva por contexto e mês.
 * Metas (D-027): as sete funções de metas, com G1 a G6 (saldo dia a dia nunca negativo, mesmo contexto, nenhuma escrita
 * em registros ou contas a pagar, meta excluída sem movimento vivo, meta arquivada sem movimento novo e no máximo uma
 * reserva não arquivada por contexto). Movimentos nunca mexem em registros, contas a pagar nem na versão da meta.
 * Plano de guardar (spec7): set_savings_answer, uma resposta viva por contexto, só da própria pessoa; não conta como
 * anotação na atividade (como a decisão da revisão) e não mexe em nenhum total.
 * Cartões (D-037): as onze funções de cartões. A fatura é uma conta a pagar (commitments com cartão e mês) mantida na
 * mesma transação de cada escrita do cartão; update_commitment, delete_commitment, pay_commitment e
 * undo_commitment_payment recusam essa conta (conta_de_fatura) e update_record e delete_record recusam o gasto de um
 * pagamento de fatura (pagamento_de_fatura). Compra no cartão nunca cria gasto: só o pagamento da fatura entra em Pago.
 * Contas de origem (D-043): as cinco funções de contas. Assinaturas (D-046): set_series_subscription marca um gasto fixo mensal
 * (versão, só gasto fixo mensal, desmarcar apaga a data da revisão) e mark_subscriptions_reviewed grava o dia de hoje nas
 * assinaturas ativas, sem subir a versão e sem contar como anotação.
 * Usado na demonstração (acesso simulado) e nos testes.
 */
export class MemoryRepository implements RecordsRepository {
  /** Pessoa e contexto; as contas (accounts) vêm de accountsById (ativas, a principal primeiro). */
  private space: Omit<PersonalSpace, 'accounts'> | null = null;
  private accountsById = new Map<string, StoredAccount>();
  private records = new Map<string, StoredRecord>();
  private commitments = new Map<string, StoredCommitment>();
  private seriesById = new Map<string, StoredSeries>();
  private terms = new Map<string, StoredTerm>();
  private operations = new Map<string, Operation>();
  /** context_activity e return_reviews da pessoa (só ela usa este repositório), por contexto. */
  private activity = new Map<string, ContextActivity>();
  private reviews = new Map<string, ReturnReviewMark>();
  /** month_checks nos contextos que a pessoa lê (aqui, os dela), por "contexto|mês|tipo"; a linha nunca sai (só com o contexto). */
  private monthChecks = new Map<string, StoredMonthCheck>();
  private incomeRefs = new Map<string, StoredIncomeReference>();
  /** Níveis de conta (D-095): os marcos já alcançados, como account_marks no banco (o nível volta a eles ao anotar, D-111). */
  private reachedMarks = new Set<AccountMarkKey>();
  /**
   * A contagem do tempo sem anotar (D-111), como account_level_clock no banco: o dia da primeira leitura do nível com a regra e o dia da
   * última anotação de gasto ou recebimento já vista (guardado, para não voltar atrás se as operações sumirem).
   */
  private levelStartedOn: IsoDate | null = null;
  private levelLastNoteOn: IsoDate | null = null;
  private budgets = new Map<string, StoredBudget>();
  private limits = new Map<string, StoredLimit>();
  private goals = new Map<string, StoredGoal>();
  private investments = new Map<string, StoredInvestment>();
  private investmentMovements = new Map<string, InvestmentMovement>();
  /** investment_plans (D-099, item 12): uma linha por contexto, só no Pessoal. */
  private investmentPlans = new Map<string, InvestmentPlan>();
  private goalMovements = new Map<string, StoredGoalMovement>();
  /** savings_checks da pessoa (só ela usa este repositório), por contexto: uma resposta viva por contexto. */
  private savingsChecks = new Map<string, SavingsCheck>();
  /** signup_sources da pessoa (só ela usa este repositório): no máximo uma resposta, de "Como você conheceu o Clarevo?" (D-067). */
  private signupSource: SignupSource | null = null;
  /** Código de ligar pendente de cada canal (na memória não há servidor: nada liga o canal). */
  private chatCodes: Partial<Record<ChatChannel, { contextId: string; expiresAt: string }>> = {};
  /** Imagem das metas (goal_images): a sugestão escolhida ou a foto (base64), com a versão. */
  private goalImages = new Map<string, { imageKey: string | null; photo: { mime: string; base64: string } | null; version: number; updatedAt: string }>();
  private cards = new Map<string, StoredCard>();
  private cardEntries = new Map<string, StoredCardEntry>();
  /** A receber do negócio (D-122): só os que esta pessoa anotou (como os lançamentos, cada pessoa guarda o que anota). */
  private receivables = new Map<string, StoredReceivable>();
  private seq = 0;
  /** Simula falha de rede: 'antes' (nada gravado) ou 'depois' (gravado, resposta perdida). */
  failNextWrite: 'antes' | 'depois' | null = null;
  failNextRead = false;
  /** Atraso artificial (ms) em cada operação. */
  latencyMs: number;

  /** A conta foi excluída (D-058): este repositório não guarda mais nada e não cria espaço de novo. */
  private deleted = false;

  /** Família: compartilhada entre repositórios quando o hub vem das opções. */
  private readonly hub: MemoryFamilyHub;
  /** Empresas: compartilhada entre repositórios quando o hub vem das opções. */
  private readonly company: MemoryCompanyHub;
  /**
   * Negócios (D-113) e negócio compartilhado (D-116): compartilhados entre repositórios quando o hub vem das opções. O modelo aceita vários
   * negócios (Clarevo Plus); create_business recusa o segundo ativo (o próprio ou o de outra pessoa).
   */
  private readonly biz: MemoryBusinessHub;

  constructor(private readonly opts: MemoryRepositoryOptions) {
    this.latencyMs = opts.latencyMs ?? 0;
    // Sem hub próprio, o relógio da Família é o dia da pessoa (ao meio-dia), para os convites vencerem junto com o "hoje" dos testes.
    this.hub = opts.family ?? new MemoryFamilyHub({ now: () => Date.parse(`${opts.today()}T12:00:00.000Z`) });
    this.company = opts.company ?? new MemoryCompanyHub({ now: () => Date.parse(`${opts.today()}T12:00:00.000Z`), today: opts.today });
    this.biz = opts.business ?? new MemoryBusinessHub({ now: () => Date.parse(`${opts.today()}T12:00:00.000Z`) });
  }

  /** Ids com tamanho fixo: a ordem do texto é a ordem de criação (desempate das listas). */
  private id(prefix: string) {
    this.seq += 1;
    return `${prefix}-${this.seq.toString(36).padStart(4, '0')}`;
  }

  private async delay() {
    if (this.latencyMs) await new Promise((r) => setTimeout(r, this.latencyMs));
  }

  private async read<T>(fn: () => T): Promise<T> {
    await this.delay();
    if (this.failNextRead) {
      this.failNextRead = false;
      throw new RepoError('rede');
    }
    return clone(fn());
  }

  /**
   * Escrita atômica, como uma transação do banco: fn() faz todas as leituras e validações antes da
   * primeira mutação e as mutações rodam em sequência, sem await. Objetos guardados nunca são alterados
   * no lugar (sempre substituídos), então a cópia rasa dos mapas basta. Se algo falhar, inclusive as
   * invariantes I1 e S1 a S10, registros, contas a pagar, séries, vigências e operações voltam ao estado anterior.
   */
  private async write<T>(fn: () => T): Promise<T> {
    await this.delay();
    const mode = this.failNextWrite;
    this.failNextWrite = null;
    if (mode === 'antes') throw new RepoError('rede');
    const saved = {
      records: new Map(this.records),
      commitments: new Map(this.commitments),
      seriesById: new Map(this.seriesById),
      terms: new Map(this.terms),
      operations: new Map(this.operations),
      activity: new Map(this.activity),
      reviews: new Map(this.reviews),
      monthChecks: new Map(this.monthChecks),
      incomeRefs: new Map(this.incomeRefs),
      budgets: new Map(this.budgets),
      limits: new Map(this.limits),
      goals: new Map(this.goals),
      goalMovements: new Map(this.goalMovements),
      savingsChecks: new Map(this.savingsChecks),
      signupSource: this.signupSource,
      chatCodes: { ...this.chatCodes },
      goalImages: new Map(this.goalImages),
      cards: new Map(this.cards),
      cardEntries: new Map(this.cardEntries),
      accountsById: new Map(this.accountsById),
      investments: new Map(this.investments),
      investmentMovements: new Map(this.investmentMovements),
      investmentPlans: new Map(this.investmentPlans),
      receivables: new Map(this.receivables),
    };
    let result: T;
    try {
      result = fn();
      this.checkInvariants();
      this.checkTransitions(saved);
    } catch (e) {
      ({
        records: this.records,
        commitments: this.commitments,
        seriesById: this.seriesById,
        terms: this.terms,
        operations: this.operations,
        activity: this.activity,
        reviews: this.reviews,
        monthChecks: this.monthChecks,
        incomeRefs: this.incomeRefs,
        budgets: this.budgets,
        limits: this.limits,
        goals: this.goals,
        goalMovements: this.goalMovements,
        savingsChecks: this.savingsChecks,
        signupSource: this.signupSource,
        chatCodes: this.chatCodes,
        goalImages: this.goalImages,
        cards: this.cards,
        cardEntries: this.cardEntries,
        accountsById: this.accountsById,
        investments: this.investments,
        investmentMovements: this.investmentMovements,
        investmentPlans: this.investmentPlans,
        receivables: this.receivables,
      } = saved);
      throw e;
    }
    if (mode === 'depois') throw new RepoError('rede');
    return clone(result);
  }

  async getSpace() {
    return this.read(() => this.spaceView());
  }

  /** O espaço como o app lê: só as contas ativas (a principal primeiro), nunca as arquivadas nem as excluídas. */
  private spaceView(): PersonalSpace | null {
    if (!this.space) return null;
    // Só as contas do Pessoal (como getSpace no Supabase): as do negócio (D-113) e da Família ficam no contexto delas.
    const personal = this.space.personalContextId;
    return { ...this.space, accounts: activeAccounts(this.liveAccounts().filter((a) => a.contextId === personal).map(stripAccount)) };
  }

  /** Contas não excluídas por criação (ids com tamanho fixo: a ordem do texto é a de criação). */
  private liveAccounts(): StoredAccount[] {
    return [...this.accountsById.values()].filter((a) => !a.deletedAt).sort((a, b) => a.id.localeCompare(b.id));
  }

  async ensurePersonalSpace(accountName: string, timeZone?: string) {
    return this.write(() => {
      // Conta excluída: como no banco, a conta já não existe (o e-mail não está mais em auth.users).
      if (this.deleted) throw new RepoError('email_nao_confirmado');
      if (this.space) return this.spaceView()!;
      const name = accountName.trim();
      if (name.length < 1 || name.length > 40) throw new RepoError('nome_da_conta_invalido');
      // O id leva a pessoa: repositórios que compartilham um MemoryFamilyHub não podem repetir o id do Pessoal.
      const contextId = `${this.id('ctx')}-${this.opts.actorId}`;
      const account: StoredAccount = {
        id: this.id('conta'),
        contextId,
        name,
        currency: 'BRL',
        initialBalanceCents: null,
        kind: 'banco',
        status: 'ativa',
        isDefault: true,
        version: 1,
        createdBy: this.opts.actorId,
        createdAt: this.stamp(),
      };
      this.accountsById.set(account.id, account);
      this.space = {
        personId: this.opts.actorId,
        displayName: this.opts.displayName,
        timeZone: timeZone ?? this.opts.timeZone ?? 'America/Sao_Paulo',
        personalContextId: contextId,
      };
      this.hub.register(this.opts.actorId, this.opts.displayName, contextId);
      this.biz.register(this.opts.actorId, this.opts.displayName, (business) => this.unlinkBusinessWithdrawals(business));
      this.company.register(this.opts.actorId, this.opts.email ?? `${this.opts.actorId}@memoria.test`, this.opts.displayName, this.space.timeZone);
      return this.spaceView()!;
    });
  }

  // ---------------------------------------------------------------------------
  // Contas de origem do dinheiro (D-043): as cinco funções da migração 0010
  // ---------------------------------------------------------------------------

  /** Como a leitura de financial_accounts (RLS: não excluídas, com leitura): ativas, a principal primeiro, depois as arquivadas. */
  async listAccounts(contextId: string) {
    return this.read(() => {
      if (!this.canRead(contextId)) return [];
      const all = this.liveAccounts().filter((a) => a.contextId === contextId).map(stripAccount);
      return [...activeAccounts(all), ...all.filter((a) => a.status === 'arquivada')];
    });
  }

  async findAccountOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.accountId && isAccountAction(op.action) ? { action: op.action, accountId: op.accountId } : null;
    });
  }

  /**
   * Como create_account. Ordem: repetição; sem_permissao; nome_da_conta_invalido; tipo_da_conta_invalido; nome_da_conta_repetido;
   * limite_de_contas. Um contexto sem principal faz da conta nova a principal.
   */
  async createAccount(key: string, contextId: string, input: AccountInput) {
    return this.write(() => {
      const norm = normalizeAccountInput(input);
      const payload = [contextId, norm.name, norm.kind];
      const replayed = this.replayAccount(key, 'criar_conta', payload);
      if (replayed) return replayed;
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const code = accountInputError(norm);
      if (code) throw new RepoError(code);
      this.checkAccountName(contextId, norm.name, null);
      this.checkAccountLimit(contextId, null);
      const live = this.liveAccounts().filter((a) => a.contextId === contextId);
      const account: StoredAccount = {
        id: this.id('conta'),
        contextId,
        name: norm.name,
        currency: 'BRL',
        initialBalanceCents: null,
        kind: norm.kind,
        status: 'ativa',
        isDefault: !live.some((a) => a.isDefault),
        version: 1,
        createdBy: this.opts.actorId,
        createdAt: this.stamp(),
      };
      this.accountsById.set(account.id, account);
      this.saveOperation(key, 'criar_conta', payload, { contextId, recordId: null, commitmentId: null, accountId: account.id });
      return stripAccount(account);
    });
  }

  /** Como update_account. Ordem: repetição; trava (nao_encontrado, sem_permissao); versão; nome; tipo; nome repetido. */
  async updateAccount(key: string, id: string, expectedVersion: number, input: AccountInput) {
    return this.write(() => {
      const norm = normalizeAccountInput(input);
      const payload = [id, expectedVersion, norm.name, norm.kind];
      const replayed = this.replayAccount(key, 'alterar_conta', payload);
      if (replayed) return replayed;
      const acc = this.liveAccount(id);
      if (acc.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${acc.version}`);
      const code = accountInputError(norm);
      if (code) throw new RepoError(code);
      this.checkAccountName(acc.contextId, norm.name, id);
      this.accountsById.set(id, { ...acc, name: norm.name, kind: norm.kind, version: acc.version + 1 });
      this.saveOperation(key, 'alterar_conta', payload, { contextId: acc.contextId, recordId: null, commitmentId: null, accountId: id });
      return stripAccount(this.accountsById.get(id)!);
    });
  }

  /** Como set_default_account: a anterior sobe +1; já ser a principal não muda nada. Ordem: repetição; trava; versão; conta_arquivada. */
  async setDefaultAccount(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replayAccount(key, 'conta_principal', payload);
      if (replayed) return replayed;
      const acc = this.liveAccount(id);
      if (acc.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${acc.version}`);
      if (acc.status !== 'ativa') throw new RepoError('conta_arquivada');
      if (!acc.isDefault) {
        for (const other of this.liveAccounts()) {
          if (other.contextId === acc.contextId && other.isDefault) this.accountsById.set(other.id, { ...other, isDefault: false, version: other.version + 1 });
        }
        this.accountsById.set(id, { ...acc, isDefault: true, version: acc.version + 1 });
      }
      this.saveOperation(key, 'conta_principal', payload, { contextId: acc.contextId, recordId: null, commitmentId: null, accountId: id });
      return stripAccount(this.accountsById.get(id)!);
    });
  }

  /**
   * Como set_account_status. Ordem: repetição; trava; versão; situacao_invalida; campo_nao_se_aplica (newDefaultId fora de "arquivar
   * a principal"); ultima_conta_ativa; conta_principal; conta_invalida (a nova principal); limite_de_contas (reativar).
   */
  async setAccountStatus(key: string, id: string, expectedVersion: number, status: AccountStatus, newDefaultId: string | null = null) {
    return this.write(() => {
      const payload = [id, expectedVersion, status, newDefaultId];
      const replayed = this.replayAccount(key, 'situacao_conta', payload);
      if (replayed) return replayed;
      const acc = this.liveAccount(id);
      if (acc.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${acc.version}`);
      if (status !== 'ativa' && status !== 'arquivada') throw new RepoError('situacao_invalida');
      const archiving = status === 'arquivada' && acc.status === 'ativa';
      if (newDefaultId !== null && !(archiving && acc.isDefault)) throw new RepoError('campo_nao_se_aplica');
      const now = this.liveAccounts().filter((a) => a.contextId === acc.contextId);
      if (archiving) {
        if (now.filter((a) => a.status === 'ativa').length <= 1) throw new RepoError('ultima_conta_ativa');
        if (acc.isDefault) {
          if (newDefaultId === null) throw new RepoError('conta_principal');
          const next = now.find((a) => a.id === newDefaultId);
          if (!next || next.id === id || next.status !== 'ativa') throw new RepoError('conta_invalida');
          this.accountsById.set(id, { ...acc, isDefault: false, status: 'arquivada', version: acc.version + 1 });
          this.accountsById.set(next.id, { ...next, isDefault: true, version: next.version + 1 });
        } else {
          this.accountsById.set(id, { ...acc, status: 'arquivada', version: acc.version + 1 });
        }
      } else if (status === 'ativa' && acc.status === 'arquivada') {
        this.checkAccountLimit(acc.contextId, id);
        this.accountsById.set(id, { ...acc, status: 'ativa', version: acc.version + 1 });
      }
      this.saveOperation(key, 'situacao_conta', payload, { contextId: acc.contextId, recordId: null, commitmentId: null, accountId: id });
      return stripAccount(this.accountsById.get(id)!);
    });
  }

  /** Como delete_account: exclusão lógica; a conta fica arquivada. Ordem: repetição; trava; versão; conta_principal; conta_com_lancamentos. */
  async deleteAccount(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replayAccount(key, 'excluir_conta', payload);
      if (replayed) return replayed;
      const acc = this.liveAccount(id);
      if (acc.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${acc.version}`);
      if (acc.isDefault) throw new RepoError('conta_principal');
      if (
        [...this.records.values()].some((r) => !r.deletedAt && r.accountId === id) ||
        [...this.goalMovements.values()].some((m) => !m.deletedAt && m.accountId === id)
      ) {
        throw new RepoError('conta_com_lancamentos');
      }
      this.accountsById.set(id, { ...acc, status: 'arquivada', version: acc.version + 1, deletedAt: this.stamp(), deletedBy: this.opts.actorId });
      this.saveOperation(key, 'excluir_conta', payload, { contextId: acc.contextId, recordId: null, commitmentId: null, accountId: id });
      return stripAccount(this.accountsById.get(id)!);
    });
  }

  /** Como clarevo_lock_account: sem leitura ou excluída, não revela a existência; sem escrita, sem_permissao. */
  private liveAccount(id: string): StoredAccount {
    const a = this.accountsById.get(id);
    if (!a || a.deletedAt || !this.canRead(a.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(a.contextId)) throw new RepoError('sem_permissao');
    return a;
  }

  /** A4: nenhuma outra conta não excluída com o mesmo nome (sem diferenciar maiúsculas de minúsculas). */
  private checkAccountName(contextId: string, name: string, exceptId: string | null) {
    if (accountNameTaken(this.liveAccounts().filter((a) => a.contextId === contextId), name, exceptId)) throw new RepoError('nome_da_conta_repetido');
  }

  /** A3: até 10 contas ativas por contexto. */
  private checkAccountLimit(contextId: string, exceptId: string | null) {
    const active = this.liveAccounts().filter((a) => a.contextId === contextId && a.status === 'ativa' && a.id !== exceptId);
    if (active.length >= ACCOUNTS_ACTIVE_MAX) throw new RepoError('limite_de_contas');
  }

  /** Devolve a conta atual (também a excluída), como o banco devolve a linha de target_id. */
  private replayAccount(key: string, action: AccountAction, payload: unknown[]): FinancialAccount | null {
    const op = this.replay(key, action, payload);
    return op ? stripAccount(this.accountsById.get(op.accountId!)!) : null;
  }

  async listRecords(contextId: string, month: IsoMonth) {
    return this.read(() =>
      this.canRead(contextId)
        ? [...this.records.values()].filter((r) => !r.deletedAt && r.contextId === contextId && recordMonth(r) === month).map(strip)
        : [],
    );
  }

  /** Como a busca do banco: filtro de período, tipo, categoria, conta e valor; do mais recente ao mais antigo; até 1.000. */
  async searchRecords(contextId: string, filter: RecordSearchFilter, limit: number = SEARCH_LIMIT): Promise<SearchPage<FinancialRecord>> {
    return this.read(() => {
      if (!this.canRead(contextId)) return { items: [], truncated: false };
      const found = [...this.records.values()]
        .filter((r) => !r.deletedAt && r.contextId === contextId && recordMatchesFilter(r, filter))
        .map(strip)
        .sort(compareNewestRecord);
      return { items: found.slice(0, limit), truncated: found.length > limit };
    });
  }

  /** Compras vivas (uma linha por compra) que passam pelo filtro; nenhuma com recebimento ou conta de origem no filtro. */
  async searchCardPurchases(contextId: string, filter: RecordSearchFilter, limit: number = SEARCH_LIMIT): Promise<SearchPage<CardEntry>> {
    return this.read(() => {
      if (!this.canRead(contextId)) return { items: [], truncated: false };
      const found = [...this.cardEntries.values()]
        .filter((e) => !e.deletedAt && e.contextId === contextId && purchaseMatchesFilter(e, filter))
        .map(stripEntry)
        .sort(compareNewestPurchase);
      return { items: found.slice(0, limit), truncated: found.length > limit };
    });
  }

  async getRecord(id: string) {
    return this.read(() => {
      const r = this.records.get(id);
      return r && !r.deletedAt && this.canRead(r.contextId) ? strip(r) : null;
    });
  }

  async findOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.recordId && isRecordAction(op.action) ? { recordId: op.recordId } : null;
    });
  }

  async createRecord(key: string, contextId: string, kind: RecordKind, input: RecordInput) {
    return this.write(() => {
      const norm = normalize(input);
      // Com a chave da nota (D-038) o conteúdo ganha o último item; sem ela, o hash é o de antes. O mês seguinte (D-089 A) entra no
      // conteúdo só quando ligado, como no banco (false e ausente são o mesmo conteúdo de antes).
      const receipt = input.receiptKey?.trim() ? input.receiptKey.trim() : null;
      const nextMonth = input.nextMonth === true;
      // Subcategoria e rendimento de investimento (D-107) entram no conteúdo só quando vêm, como no banco.
      const subcategory = normalizeSubcategory(input.subcategory);
      const investmentId = input.investmentId ?? null;
      // Marcas da entrada do negócio (D-122): entram no conteúdo só quando vêm, como p_marks no banco.
      const marksIn = input.marks ?? null;
      const body = {
        ...norm,
        ...(nextMonth ? { nextMonth: true } : {}),
        ...(subcategory !== null ? { subcategory } : {}),
        ...(investmentId !== null ? { investmentId } : {}),
        ...(marksIn !== null ? { marks: { hasInvoice: marksIn.hasInvoice, payerKind: marksIn.payerKind } } : {}),
      };
      const payload = receipt === null ? [contextId, kind, body] : [contextId, kind, body, receipt];
      const replay = this.replayRecord(key, 'criar', payload);
      if (replay) return replay;
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      this.validate(contextId, kind, { ...norm, nextMonth });
      if (!subcategoryAllowed(kind, norm.category, subcategory)) throw new RepoError('subcategoria_invalida');
      const marks = this.checkMarks(marksIn, kind, contextId);
      if (receipt !== null) {
        if (kind !== 'despesa' || !receiptKeyValid(receipt)) throw new RepoError('chave_de_nota_invalida');
        this.checkReceiptFree(contextId, receipt);
      }
      if (investmentId !== null && kind !== 'receita') throw new RepoError('investimento_invalido');
      const investment = investmentId !== null ? this.incomeInvestment(investmentId, contextId) : null;
      const now = this.stamp();
      const movement = investment ? this.newInvestmentMovement(investment, 'rendimento', norm.amountCents, norm.occurredOn, norm.description, now) : null;
      const record: FinancialRecord = withRecordExtras(
        {
          id: this.id('reg'),
          contextId,
          kind,
          status: 'realizado',
          currency: 'BRL',
          ...norm,
          commitmentId: null,
          invoice: null,
          receiptKey: receipt,
          ...(nextMonth ? { nextMonth: true } : {}),
          createdBy: this.opts.actorId,
          version: 1,
          createdAt: now,
          updatedAt: now,
        },
        { subcategory, investmentId: investment?.id ?? null, investmentMovementId: movement?.id ?? null },
      );
      const withMarksRecord = withMarks(record, marks);
      this.records.set(record.id, withMarksRecord);
      this.saveOperation(key, 'criar', payload, { contextId, recordId: record.id, commitmentId: null });
      return withMarksRecord;
    });
  }

  async updateRecord(key: string, id: string, expectedVersion: number, input: RecordInput) {
    return this.write(() => {
      const norm = normalize(input);
      // Mês seguinte (D-089 A): ausente mantém a marca enquanto a data nova cabe (como p_next_month nulo no banco); entra no conteúdo
      // só quando veio.
      // Os campos novos (D-107) entram no conteúdo só quando vêm, como no banco.
      const marksIn = input.marks ?? null;
      const extras = {
        ...(input.kind !== undefined ? { kind: input.kind } : {}),
        ...(input.subcategory !== undefined ? { subcategory: input.subcategory === null ? '' : input.subcategory.trim() } : {}),
        ...(input.investmentId !== undefined ? { investmentId: input.investmentId } : {}),
        ...(marksIn !== null ? { marks: { hasInvoice: marksIn.hasInvoice, payerKind: marksIn.payerKind } } : {}),
      };
      const base = input.nextMonth === undefined ? norm : { ...norm, nextMonth: input.nextMonth === true };
      const payload = Object.keys(extras).length === 0 ? [id, expectedVersion, base] : [id, expectedVersion, { ...base, ...extras }];
      const replay = this.replayRecord(key, 'editar', payload);
      if (replay) return replay;
      const current = this.liveRecord(id);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      this.assertNotPaired(current);
      const kind = input.kind ?? current.kind;
      // Subcategoria: ausente mantém a de antes se o tipo e a categoria não mudam; null ou '' tira; um texto troca.
      const subcategory =
        input.subcategory === undefined
          ? kind === current.kind && norm.category === current.category
            ? (current.subcategory ?? null)
            : null
          : normalizeSubcategory(input.subcategory);
      // Gasto de pagamento de fatura: valor, descrição e categoria vêm da fatura; só a conta de saída e a data mudam.
      if (
        current.invoice &&
        (norm.amountCents !== current.amountCents ||
          norm.description !== current.description ||
          norm.category !== current.category ||
          subcategory !== (current.subcategory ?? null) ||
          kind !== current.kind)
      ) {
        throw new RepoError('pagamento_de_fatura');
      }
      // Trocar o tipo (D-107): só sem conta a pagar, sem fatura e sem nota fiscal.
      if (kind !== current.kind && (current.commitmentId || current.receiptKey)) throw new RepoError('tipo_nao_muda');
      // A entrada de um "a receber" (D-122) continua entrada.
      if (kind !== 'receita' && current.receivableId) throw new RepoError('recebimento_ligado');
      // Marcas (D-122): ausentes mantêm as de antes, menos num gasto (que não tem marca); um objeto troca.
      const marks: RecordMarks | null =
        marksIn === null
          ? kind === 'receita'
            ? { hasInvoice: current.hasInvoice ?? null, payerKind: current.payerKind ?? null }
            : null
          : this.checkMarks(marksIn, kind, current.contextId);
      // Ausente (o app antigo) mantém a marca só no recebimento, se a data nova continua no mesmo mês e na janela.
      const nextMonth =
        input.nextMonth === undefined
          ? kind === 'receita' && current.nextMonth === true && monthOf(norm.occurredOn) === monthOf(current.occurredOn) && nextMonthAllowed(norm.occurredOn)
          : input.nextMonth === true;
      this.validate(current.contextId, kind, { ...norm, nextMonth }, current.accountId);
      if (!subcategoryAllowed(kind, norm.category, subcategory)) throw new RepoError('subcategoria_invalida');
      // Rendimento de investimento (D-107): o de antes (se ainda existe) muda junto, sai ou dá lugar a outro.
      const oldMovement = current.investmentMovementId ? (this.investmentMovements.get(current.investmentMovementId) ?? null) : null;
      const oldInvestment = oldMovement ? (current.investmentId ?? null) : null;
      if (input.investmentId === '') throw new RepoError('investimento_invalido');
      const wanted = kind === 'despesa' || input.investmentId === null ? null : input.investmentId === undefined ? oldInvestment : input.investmentId;
      const now = this.stamp();
      let movementId: string | null = oldMovement?.id ?? null;
      if (oldMovement && wanted !== oldInvestment) {
        this.investmentMovements.delete(oldMovement.id);
        movementId = null;
      }
      if (wanted !== null && movementId === null) {
        const investment = this.incomeInvestment(wanted, current.contextId);
        movementId = this.newInvestmentMovement(investment, 'rendimento', norm.amountCents, norm.occurredOn, norm.description, now).id;
      } else if (movementId !== null && oldMovement) {
        if (oldMovement.amountCents !== norm.amountCents || oldMovement.occurredOn !== norm.occurredOn || oldMovement.note !== norm.description) {
          this.investmentMovements.set(oldMovement.id, {
            ...oldMovement,
            amountCents: norm.amountCents,
            occurredOn: norm.occurredOn,
            note: norm.description,
            version: oldMovement.version + 1,
            updatedAt: now,
          });
        }
      }
      const next = withMarks(
        withRecordExtras(withNextMonth({ ...current, ...norm, kind, version: current.version + 1, updatedAt: now }, nextMonth), {
          subcategory,
          investmentId: movementId !== null ? wanted : null,
          investmentMovementId: movementId,
        }),
        marks,
      );
      this.records.set(id, next);
      // Gasto de conta a pagar: a conta sobe de versão; o valor previsto não muda.
      if (current.commitmentId) this.bumpCommitment(current.commitmentId, {}, now);
      this.saveOperation(key, 'editar', payload, { contextId: current.contextId, recordId: id, commitmentId: current.commitmentId });
      return strip(next);
    });
  }

  async deleteRecord(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replay = this.replayRecord(key, 'excluir', payload);
      if (replay) return replay;
      const current = this.liveRecord(id);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      this.assertNotPaired(current);
      // Pagamento de fatura: o caminho é undo_invoice_payment, que também desfaz o saldo anterior.
      if (current.invoice) throw new RepoError('pagamento_de_fatura');
      const now = this.stamp();
      // Rendimento de investimento (D-107): o rendimento gravado com o recebimento sai junto.
      if (current.investmentMovementId) this.investmentMovements.delete(current.investmentMovementId);
      const next = { ...current, version: current.version + 1, updatedAt: now, deletedAt: now };
      this.records.set(id, next);
      // Excluir o gasto de uma conta a pagar desfaz o pagamento: a conta volta a ficar em aberto.
      if (current.commitmentId) this.bumpCommitment(current.commitmentId, { status: 'aberto' }, now);
      // Excluir a entrada de um "a receber" (D-122, gatilho financial_records_receivable_reopen) o devolve para "aberto".
      const receivable = current.receivableId ? this.receivables.get(current.receivableId) : undefined;
      if (receivable && receivable.status === 'recebido') this.bumpReceivable(receivable.id, { status: 'aberto' }, now);
      this.saveOperation(key, 'excluir', payload, { contextId: current.contextId, recordId: id, commitmentId: current.commitmentId });
      return strip(next);
    });
  }

  /** Mesmo critério do Supabase: vencimento no mês, pagamento no mês (gasto vivo) ou em aberto. */
  async listCommitments(contextId: string, month: IsoMonth) {
    const paidInMonth = (c: StoredCommitment) => {
      const r = c.status === 'quitado' ? this.livePayment(c.id) : undefined;
      return r !== undefined && monthOf(r.occurredOn) === month;
    };
    return this.read(() =>
      [...this.commitments.values()]
        .filter(
          (c) =>
            !c.deletedAt && c.contextId === contextId && this.canRead(contextId) && (monthOf(c.dueOn) === month || c.status === 'aberto' || paidInMonth(c)),
        )
        .sort(byDue)
        .map((c) => this.toCommitment(c)),
    );
  }

  async getCommitment(id: string) {
    return this.read(() => {
      const c = this.commitments.get(id);
      return c && !c.deletedAt && this.canRead(c.contextId) ? this.toCommitment(c) : null;
    });
  }

  async findCommitmentOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.commitmentId && isCommitmentAction(op.action)
        ? { action: op.action, commitmentId: op.commitmentId, recordId: op.recordId }
        : null;
    });
  }

  async createCommitment(key: string, contextId: string, input: CommitmentInput) {
    return this.write(() => {
      const norm = normalizeCommitment(input);
      const payload = [contextId, norm];
      const replay = this.replayCommitment(key, 'criar_compromisso', payload);
      if (replay) return replay;
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      this.validateCommitment(norm, true);
      const now = this.stamp();
      const commitment: StoredCommitment = {
        id: this.id('cp'),
        contextId,
        ...norm,
        currency: 'BRL',
        status: 'aberto',
        seriesId: null,
        occurrenceNumber: null,
        seriesOverride: false,
        seriesSkipped: false,
        amountIsEstimate: false,
        invoiceCardId: null,
        invoiceMonth: null,
        cardClosingOn: null,
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.commitments.set(commitment.id, commitment);
      this.saveOperation(key, 'criar_compromisso', payload, { contextId, recordId: null, commitmentId: commitment.id });
      return this.commitmentResult(commitment.id, null);
    });
  }

  async updateCommitment(key: string, id: string, expectedVersion: number, input: CommitmentInput) {
    return this.write(() => {
      const norm = normalizeCommitment(input);
      // Sem a marca, o conteúdo da repetição é o mesmo de antes dos gastos fixos (hash idêntico ao da 0002).
      const estimate = input.amountIsEstimate ?? undefined; // nulo mantém, como p_amount_is_estimate
      const payload = estimate === undefined ? [id, expectedVersion, norm] : [id, expectedVersion, norm, estimate];
      const replay = this.replayCommitment(key, 'editar_compromisso', payload);
      if (replay) return replay;
      const current = this.liveCommitment(id);
      // Fatura de cartão: muda só pelos lançamentos do cartão.
      if (current.invoiceCardId) throw new RepoError('conta_de_fatura');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (current.status !== 'aberto') throw new RepoError('compromisso_quitado');
      // Só ausente (mantém) ou false (valor da conta informado).
      if (estimate !== undefined && estimate !== false) throw new RepoError('estimativa_invalida');
      // A janela só vale para vencimento novo: uma conta antiga continua editável.
      this.validateCommitment(norm, norm.dueOn !== current.dueOn);
      // Conta de gasto fixo: o vencimento fica no mês dela (S8), para nunca haver dois meses com a mesma conta.
      const s = current.seriesId ? this.seriesById.get(current.seriesId) : undefined;
      if (s && monthOf(norm.dueOn) !== seriesMonthOf(s, current.occurrenceNumber!)) throw new RepoError('vencimento_fora_do_mes');
      this.bumpCommitment(
        id,
        { ...norm, amountIsEstimate: estimate ?? current.amountIsEstimate, seriesOverride: current.seriesOverride || current.seriesId !== null },
        this.stamp(),
      );
      this.saveOperation(key, 'editar_compromisso', payload, { contextId: current.contextId, recordId: null, commitmentId: id });
      return this.commitmentResult(id, null);
    });
  }

  async deleteCommitment(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replay = this.replayCommitment(key, 'excluir_compromisso', payload);
      if (replay) return replay;
      const current = this.liveCommitment(id);
      if (current.invoiceCardId) throw new RepoError('conta_de_fatura');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (current.status !== 'aberto') throw new RepoError('compromisso_quitado');
      const now = this.stamp();
      // Conta de gasto fixo: exclui só este mês, e o número nunca volta a ser criado.
      this.bumpCommitment(id, { deletedAt: now, seriesSkipped: current.seriesId !== null }, now);
      this.saveOperation(key, 'excluir_compromisso', payload, { contextId: current.contextId, recordId: null, commitmentId: id });
      return this.commitmentResult(id, null);
    });
  }

  async payCommitment(key: string, id: string, expectedVersion: number, input: PaymentRequest) {
    return this.write(() => {
      const norm = normalizePayment(input);
      const payload = [id, expectedVersion, norm];
      const replay = this.replayCommitment(key, 'pagar_compromisso', payload);
      if (replay) return withRecord(replay);
      const current = this.liveCommitment(id);
      // Pagar a fatura sem distribuir o saldo seria contar o pagamento sem o saldo anterior: só pay_invoice.
      if (current.invoiceCardId) throw new RepoError('conta_de_fatura');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (current.status !== 'aberto') throw new RepoError('compromisso_quitado');
      // Mesmas regras do gasto realizado: valor, categoria, data até hoje e conta do contexto.
      // Sem a conta (nula), a principal do contexto (A9); sem principal ativa, conta_invalida na validação.
      const accountId =
        norm.accountId ?? this.liveAccounts().find((a) => a.contextId === current.contextId && a.isDefault && a.status === 'ativa')?.id ?? '';
      const recordInput: RecordInput = {
        accountId,
        amountCents: norm.amountCents,
        occurredOn: norm.paidOn,
        description: current.description,
        category: norm.category,
      };
      this.validate(current.contextId, 'despesa', recordInput);
      const now = this.stamp();
      const record: FinancialRecord = {
        id: this.id('reg'),
        contextId: current.contextId,
        kind: 'despesa',
        status: 'realizado',
        currency: 'BRL',
        ...recordInput,
        commitmentId: id,
        invoice: null,
        receiptKey: null,
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.records.set(record.id, record);
      this.bumpCommitment(id, { status: 'quitado' }, now);
      this.saveOperation(key, 'pagar_compromisso', payload, { contextId: current.contextId, recordId: record.id, commitmentId: id });
      return withRecord(this.commitmentResult(id, record.id));
    });
  }

  async undoCommitmentPayment(key: string, id: string, expectedVersion: number, keepRecord = false) {
    return this.write(() => {
      const payload = keepRecord ? [id, expectedVersion, 'manter_gasto'] : [id, expectedVersion];
      const replay = this.replayCommitment(key, 'desfazer_pagamento', payload);
      if (replay) return withRecord(replay);
      const current = this.liveCommitment(id);
      if (current.invoiceCardId) throw new RepoError('conta_de_fatura');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (current.status !== 'quitado') throw new RepoError('compromisso_aberto');
      // Permissão também sobre o gasto, como clarevo_lock_record.
      const paid = this.liveRecord(this.livePayment(id)?.id ?? '');
      const now = this.stamp();
      // Desfazer mantendo o gasto (D-107): ele continua em Pago e só deixa de ser o pagamento. Sem isso, exclusão lógica: o gasto mantém
      // commitmentId como rastro.
      if (keepRecord) this.records.set(paid.id, withLinkedPayment({ ...paid, commitmentId: null, version: paid.version + 1, updatedAt: now }, false));
      else this.records.set(paid.id, { ...paid, version: paid.version + 1, updatedAt: now, deletedAt: now });
      this.bumpCommitment(id, { status: 'aberto' }, now);
      this.saveOperation(key, 'desfazer_pagamento', payload, { contextId: current.contextId, recordId: paid.id, commitmentId: id });
      return withRecord(this.commitmentResult(id, paid.id));
    });
  }

  async linkRecordToCommitment(key: string, commitmentId: string, expectedVersion: number, seen: LinkableRecord) {
    return this.write(() => {
      const payload = [commitmentId, expectedVersion, seen.accountId, seen.amountCents, seen.occurredOn, null, seen.id];
      const replay = this.replayCommitment(key, 'pagar_compromisso', payload);
      if (replay) return withRecord(replay);
      const current = this.liveCommitment(commitmentId);
      if (current.invoiceCardId) throw new RepoError('conta_de_fatura');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (current.status !== 'aberto') throw new RepoError('compromisso_quitado');
      const r = this.liveRecord(seen.id);
      if (r.contextId !== current.contextId || r.kind !== 'despesa') throw new RepoError('registro_invalido');
      if (r.commitmentId || r.invoice) throw new RepoError('registro_ja_ligado');
      this.assertNotPaired(r);
      if (r.amountCents !== seen.amountCents || r.occurredOn !== seen.occurredOn || (seen.accountId && r.accountId !== seen.accountId)) {
        throw new RepoError('versao_desatualizada', undefined, 'registro');
      }
      const now = this.stamp();
      this.records.set(r.id, withLinkedPayment({ ...r, commitmentId, version: r.version + 1, updatedAt: now }, true));
      this.bumpCommitment(commitmentId, { status: 'quitado' }, now);
      this.saveOperation(key, 'pagar_compromisso', payload, { contextId: current.contextId, recordId: r.id, commitmentId });
      return withRecord(this.commitmentResult(commitmentId, r.id));
    });
  }

  /** Investimento ativo do contexto que recebe o rendimento (clarevo_income_investment). */
  private incomeInvestment(id: string, contextId: string): StoredInvestment {
    const i = this.investments.get(id);
    if (!i || !this.canRead(i.contextId) || i.contextId !== contextId) throw new RepoError('investimento_invalido');
    if (!this.canWrite(i.contextId)) throw new RepoError('sem_permissao');
    if (i.status !== 'ativo') throw new RepoError('investimento_encerrado');
    return i;
  }

  /** O rendimento apagado pela ficha do investimento só desfaz a ligação do recebimento (on delete set null). */
  private unlinkIncome(movementIds: readonly string[]) {
    if (movementIds.length === 0) return;
    const gone = new Set(movementIds);
    for (const r of this.records.values()) {
      if (r.investmentMovementId && gone.has(r.investmentMovementId)) this.records.set(r.id, withRecordExtras(r, { subcategory: r.subcategory ?? null, investmentId: null, investmentMovementId: null }));
    }
  }

  async listSeries(contextId: string) {
    return this.read(() =>
      [...this.seriesById.values()]
        .filter((s) => !s.deletedAt && s.contextId === contextId && this.canRead(s.contextId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
        .map((s) => this.toSeries(s)),
    );
  }

  async getSeries(id: string) {
    return this.read(() => {
      const s = this.seriesById.get(id);
      return s && !s.deletedAt && this.canRead(s.contextId) ? this.toSeries(s) : null;
    });
  }

  async listSeriesOccurrences(seriesId: string) {
    return this.read(() => {
      const s = this.seriesById.get(seriesId);
      if (!s || s.deletedAt || !this.canRead(s.contextId)) return [];
      return this.liveOccurrences(seriesId)
        .sort((a, b) => b.occurrenceNumber! - a.occurrenceNumber!)
        .slice(0, 60)
        .map((c) => this.toCommitment(c));
    });
  }

  async listOpenSeriesOccurrences(seriesId: string) {
    return this.read(() => {
      const s = this.seriesById.get(seriesId);
      if (!s || s.deletedAt || !this.canRead(s.contextId)) return [];
      return this.liveOccurrences(seriesId)
        .filter((c) => c.status === 'aberto')
        .sort((a, b) => a.occurrenceNumber! - b.occurrenceNumber!)
        .map((c) => this.toCommitment(c));
    });
  }

  async findSeriesOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.seriesId && isSeriesAction(op.action) ? { action: op.action, seriesId: op.seriesId } : null;
    });
  }

  async createSeries(key: string, contextId: string, input: SeriesInput) {
    return this.write(() => {
      const norm = normalizeSeries(input);
      // Sem parcelas por ano, o conteúdo da repetição é o mesmo do Ciclo A (hash idêntico, como create_series).
      const { partsPerYear: _k, ...cycleA } = norm;
      const payload = [contextId, norm.partsPerYear === null ? cycleA : norm];
      const replay = this.replaySeries(key, 'criar_serie', payload);
      if (replay) return replay;
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const today = this.opts.today();
      const code = seriesInputError(norm, today);
      if (code) throw new RepoError(code);
      const active = [...this.seriesById.values()].filter(
        (s) => !s.deletedAt && s.contextId === contextId && seriesCountsTowardLimit(s, today),
      );
      if (active.length >= SERIES_LIMIT) throw new RepoError('limite_de_gastos_fixos');
      let firstNumber: number;
      let lastNumber: number | null;
      switch (norm.kind) {
        case 'mensal':
          firstNumber = 1;
          lastNumber = norm.lastMonth === null ? null : 1 + monthsBetween(norm.firstDueMonth, norm.lastMonth);
          break;
        case 'parcelada':
          firstNumber = norm.firstNumber;
          lastNumber = norm.installmentTotal;
          break;
        case 'anual': {
          // Último ano: (meses(âncora, último mês) / 12 + 1)·k.
          firstNumber = norm.firstNumber;
          const anchor = addMonths(norm.firstDueMonth, -(firstNumber - 1));
          lastNumber = norm.lastMonth === null ? null : (Math.floor(monthsBetween(anchor, norm.lastMonth) / 12) + 1) * norm.partsPerYear!;
          break;
        }
        default:
          throw new RepoError('tipo_invalido');
      }
      // Instante deterministico do dia da pessoa (opts.today), nao o relogio real: a idade de uma assinatura depende dele.
      const now = this.dayInstant();
      const series: StoredSeries = {
        id: this.id('serie'),
        contextId,
        kind: norm.kind,
        nature: norm.nature,
        firstDueMonth: norm.firstDueMonth,
        firstNumber,
        lastNumber,
        installmentTotal: norm.kind === 'parcelada' ? norm.installmentTotal : null,
        partsPerYear: norm.kind === 'anual' ? norm.partsPerYear : null,
        currency: 'BRL',
        subscription: false,
        subscriptionReviewedOn: null,
        subscriptionSince: null,
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.seriesById.set(series.id, series);
      this.addTerm(series, firstNumber, norm, now);
      this.saveOperation(key, 'criar_serie', payload, { contextId, recordId: null, commitmentId: null, seriesId: series.id });
      const { created } = this.materialize(series.id);
      return this.seriesResult(series.id, created);
    });
  }

  async updateSeriesFrom(
    key: string,
    id: string,
    expectedVersion: number,
    fromNumber: number,
    expectedAffected: AffectedRef[],
    input: SeriesEditInput,
  ) {
    return this.write(() => {
      const norm = normalizeSeriesEdit(input);
      const payload = [id, expectedVersion, fromNumber, normalizeRefs(expectedAffected), norm];
      const replay = this.replaySeries(key, 'alterar_serie', payload);
      if (replay) return replay;
      const s = this.liveSeries(id);
      if (s.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      // Até o último número; sem término, até 12 meses depois do mês atual (reajuste programado). Conta do ano: até a
      // última parcela do ano que começa até 12 meses depois do mês atual.
      const max = editFromMaxNumber(s, this.opts.today());
      if (!Number.isSafeInteger(fromNumber) || fromNumber < s.firstNumber || fromNumber > max) throw new RepoError('numero_fora_da_serie');
      const code = seriesTermError(norm);
      if (code) throw new RepoError(code);
      // Gasto fixo e conta do ano: 'conta'; parcelamento: um dos tipos de parcelamento.
      if (!NATURES.includes(norm.nature) || (s.kind !== 'parcelada') !== (norm.nature === 'conta')) throw new RepoError('natureza_invalida');
      // Afetadas: a conta escolhida (sempre) e as seguintes em aberto que não foram alteradas só no mês.
      const plan = affectedByEditFrom(this.liveOccurrences(s.id).map((c) => this.toCommitment(c)), s, fromNumber);
      if (!plan.ok) throw new RepoError(plan.code);
      if (!sameAffected(plan.affected, expectedAffected)) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      for (const t of this.terms.values()) {
        if (t.seriesId === s.id && !t.supersededAt && t.fromNumber >= fromNumber) this.terms.set(t.id, { ...t, supersededAt: now });
      }
      this.addTerm(s, fromNumber, norm, now);
      for (const c of plan.changing) {
        this.bumpCommitment(
          c.id,
          {
            description: norm.description,
            category: norm.category,
            amountCents: norm.amountCents,
            amountIsEstimate: norm.amountMode === 'variavel',
            seriesOverride: false,
            dueOn: dateInMonth(seriesMonthOf(s, c.series!.number), norm.dueDay),
          },
          now,
        );
      }
      this.seriesById.set(s.id, { ...s, nature: norm.nature, version: s.version + 1, updatedAt: now });
      this.saveOperation(key, 'alterar_serie', payload, { contextId: s.contextId, recordId: null, commitmentId: null, seriesId: s.id });
      // Contas novas já nascem com a vigência nova.
      this.materialize(s.id);
      return this.seriesResult(s.id, plan.changing.length);
    });
  }

  async endSeries(key: string, id: string, expectedVersion: number, lastNumber: number | null, expectedAffected: AffectedRef[]) {
    return this.write(() => {
      const payload = [id, expectedVersion, lastNumber, normalizeRefs(expectedAffected)];
      const replay = this.replaySeries(key, 'encerrar_serie', payload);
      if (replay) return replay;
      const s = this.liveSeries(id);
      if (s.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const int = lastNumber !== null && Number.isSafeInteger(lastNumber);
      let valid: boolean;
      switch (s.kind) {
        case 'mensal':
          valid = lastNumber === null || (int && lastNumber >= 0 && lastNumber <= 600);
          break;
        case 'parcelada':
          valid = int && lastNumber >= s.firstNumber - 1 && lastNumber <= s.installmentTotal!;
          break;
        case 'anual':
          valid = lastNumber === null || (int && lastNumber >= s.firstNumber - 1 && lastNumber <= ANNUAL_MAX_YEARS * s.partsPerYear!);
          break;
        default:
          valid = false;
      }
      if (!valid) throw new RepoError('fim_invalido');
      // Retomar um gasto fixo que já não contava faz ele contar de novo: mesmo limite de create_series.
      const today = this.opts.today();
      if (seriesCountsTowardLimit({ ...s, lastNumber }, today) && !seriesCountsTowardLimit(s, today)) {
        const others = [...this.seriesById.values()].filter(
          (o) => o.id !== s.id && !o.deletedAt && o.contextId === s.contextId && seriesCountsTowardLimit(o, today),
        );
        if (others.length >= SERIES_LIMIT) throw new RepoError('limite_de_gastos_fixos');
      }
      // Primeiro a seleção (trava, no banco), só então a conferência: conta paga depois recusa.
      const plan = affectedByEnd(this.liveOccurrences(s.id).map((c) => this.toCommitment(c)), s, lastNumber);
      if (!plan.ok) throw new RepoError(plan.code);
      if (!sameAffected(plan.affected, expectedAffected)) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      // Sem a marca "excluída só neste mês": retomar recria estas contas dentro da janela.
      for (const c of plan.removed) this.bumpCommitment(c.id, { deletedAt: now }, now);
      this.seriesById.set(s.id, { ...s, lastNumber, version: s.version + 1, updatedAt: now });
      this.saveOperation(key, 'encerrar_serie', payload, { contextId: s.contextId, recordId: null, commitmentId: null, seriesId: s.id });
      this.materialize(s.id);
      return this.seriesResult(s.id, plan.removed.length);
    });
  }

  async deleteSeries(key: string, id: string, expectedVersion: number, expectedAffected: AffectedRef[]) {
    return this.write(() => {
      const payload = [id, expectedVersion, normalizeRefs(expectedAffected)];
      const replay = this.replaySeries(key, 'excluir_serie', payload);
      if (replay) return replay;
      const s = this.liveSeries(id);
      if (s.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const plan = affectedByDelete(this.liveOccurrences(s.id).map((c) => this.toCommitment(c)), s);
      if (!plan.ok) throw new RepoError(plan.code);
      if (!sameAffected(plan.affected, expectedAffected)) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      for (const c of plan.removed) this.bumpCommitment(c.id, { deletedAt: now }, now);
      this.seriesById.set(s.id, { ...s, version: s.version + 1, updatedAt: now, deletedAt: now });
      this.saveOperation(key, 'excluir_serie', payload, { contextId: s.contextId, recordId: null, commitmentId: null, seriesId: s.id });
      return this.seriesResult(s.id, plan.removed.length);
    });
  }

  /** Como inform_series_year: muda as parcelas do ano em aberto e estimadas; a série não muda de versão. */
  async informSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[], amountCents: Cents) {
    return this.write(() => {
      const payload = [seriesId, number, normalizeRefs(expectedAffected), amountCents];
      const replay = this.replaySeries(key, 'informar_ano', payload);
      if (replay) return replay;
      return this.writeYear(key, 'informar_ano', payload, seriesId, number, expectedAffected, amountCents);
    });
  }

  /** Como skip_series_year: exclui as parcelas do ano em aberto com a marca "excluída só neste mês". */
  async skipSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[]) {
    return this.write(() => {
      const payload = [seriesId, number, normalizeRefs(expectedAffected)];
      const replay = this.replaySeries(key, 'tirar_ano', payload);
      if (replay) return replay;
      return this.writeYear(key, 'tirar_ano', payload, seriesId, number, expectedAffected, null);
    });
  }

  /**
   * Corpo comum de informar e tirar (mesma ordem do banco): trava e permissão da série, tipo, número, valor, conjunto
   * afetado (vazio ou diferente do confirmado: versao_desatualizada), escrita e operação com target_id.
   */
  private writeYear(
    key: string,
    action: 'informar_ano' | 'tirar_ano',
    payload: unknown[],
    seriesId: string,
    number: number,
    expectedAffected: AffectedRef[],
    amountCents: Cents | null,
  ): SeriesWrite {
    const s = this.liveSeries(seriesId);
    if (s.kind !== 'anual') throw new RepoError('tipo_invalido');
    if (!Number.isSafeInteger(number) || number < s.firstNumber || (s.lastNumber !== null && number > s.lastNumber)) {
      throw new RepoError('numero_fora_da_serie');
    }
    if (action === 'informar_ano') {
      if (!Number.isSafeInteger(amountCents) || amountCents! < 1) throw new RepoError('valor_invalido');
      if (amountCents! > MAX_RECORD_CENTS) throw new RepoError('valor_acima_do_limite');
    }
    const plan = affectedByYear(
      this.liveOccurrences(s.id).map((c) => this.toCommitment(c)),
      s,
      number,
      action === 'informar_ano' ? 'informar' : 'tirar',
    );
    const actual = plan.ok ? plan.affected : [];
    if (actual.length === 0 || !sameAffected(actual, expectedAffected)) throw new RepoError('versao_desatualizada');
    const now = this.stamp();
    for (const c of plan.ok ? plan.changing : []) {
      this.bumpCommitment(
        c.id,
        action === 'informar_ano'
          ? { amountCents: amountCents!, amountIsEstimate: false, seriesOverride: true }
          : { deletedAt: now, seriesSkipped: true },
        now,
      );
    }
    this.saveOperation(key, action, payload, { contextId: s.contextId, recordId: null, commitmentId: null, seriesId: s.id });
    return this.seriesResult(s.id, actual.length);
  }

  /**
   * Como set_series_subscription (D-046): série lida e escrita por quem chama, versão, marca, tipo (só gasto fixo mensal).
   * Marcar o que já está marcado não muda nada nem sobe a versão; quando muda, a versão sobe e a data da revisão é apagada.
   * Ao marcar, subscriptionSince recebe o dia de hoje da pessoa (opts.today); ao desmarcar, é apagado.
   */
  async setSeriesSubscription(key: string, id: string, expectedVersion: number, subscription: boolean) {
    return this.write(() => {
      const payload = [id, expectedVersion, subscription];
      const replay = this.replaySeries(key, 'marcar_assinatura', payload);
      if (replay) return replay;
      const s = this.liveSeries(id);
      if (s.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (typeof subscription !== 'boolean') throw new RepoError('marca_invalida');
      if (s.kind !== 'mensal') throw new RepoError('assinatura_so_gasto_fixo');
      let changed = 0;
      if (s.subscription !== subscription) {
        this.seriesById.set(s.id, {
          ...s,
          subscription,
          subscriptionReviewedOn: null,
          subscriptionSince: subscription ? (s.subscriptionSince ?? this.opts.today()) : null,
          version: s.version + 1,
          updatedAt: this.stamp(),
        });
        changed = 1;
      }
      this.saveOperation(key, 'marcar_assinatura', payload, { contextId: s.contextId, recordId: null, commitmentId: null, seriesId: s.id });
      return this.seriesResult(s.id, changed);
    });
  }

  /**
   * Como mark_subscriptions_reviewed (D-046): escrita no contexto; só as assinaturas ativas (não excluídas, não encerradas) recebem
   * o dia de hoje; a data nunca recua; a versão da série não muda; não conta como anotação. Sem assinatura ativa vale e muda 0.
   */
  async markSubscriptionsReviewed(key: string, contextId: string): Promise<SubscriptionReviewWrite> {
    return this.write(() => {
      const payload = [contextId];
      const replayed = this.replay(key, 'revisar_assinaturas', payload);
      if (replayed) return { reviewedOn: this.latestSubscriptionReview(replayed.contextId), changed: 0 };
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const today = this.opts.today();
      let changed = 0;
      for (const s of this.seriesById.values()) {
        if (s.deletedAt || s.contextId !== contextId || !s.subscription || seriesEnded(s, today)) continue;
        if (s.subscriptionReviewedOn !== null && s.subscriptionReviewedOn >= today) continue;
        this.seriesById.set(s.id, { ...s, subscriptionReviewedOn: today, updatedAt: this.stamp() });
        changed += 1;
      }
      this.saveOperation(key, 'revisar_assinaturas', payload, { contextId, recordId: null, commitmentId: null });
      return { reviewedOn: today, changed };
    });
  }

  /** A data de revisão mais recente entre as assinaturas não excluídas do contexto (a resposta de uma repetição). */
  private latestSubscriptionReview(contextId: string): IsoDate | null {
    let latest: IsoDate | null = null;
    for (const s of this.seriesById.values()) {
      if (s.deletedAt || s.contextId !== contextId || !s.subscription || s.subscriptionReviewedOn === null) continue;
      if (latest === null || s.subscriptionReviewedOn > latest) latest = s.subscriptionReviewedOn;
    }
    return latest;
  }

  /** Meio-dia UTC do dia de opts.today() mais o contador de ids em ms: igual a cada execução e crescente dentro do dia. */
  private dayInstant(): string {
    return new Date(Date.parse(`${this.opts.today()}T12:00:00.000Z`) + this.seq).toISOString();
  }

  /** Como sync_series_occurrences: leitura basta; a autoria e as regras são da série. Não grava operação. */
  async syncSeriesOccurrences(contextId: string) {
    return this.write(() => {
      if (!this.canRead(contextId)) throw new RepoError('sem_permissao');
      let created = 0;
      let createdOverdue = 0;
      const live = [...this.seriesById.values()].filter((s) => s.contextId === contextId && !s.deletedAt);
      for (const s of live.sort((a, b) => a.id.localeCompare(b.id))) {
        const r = this.materialize(s.id);
        created += r.created;
        createdOverdue += r.createdOverdue;
      }
      return { created, createdOverdue };
    });
  }

  /** Como as leituras de context_activity e return_reviews (RLS: só a própria pessoa; sem leitura, nada). */
  async getReturnReviewState(contextId: string) {
    return this.read(() =>
      this.canRead(contextId)
        ? { activity: this.activity.get(contextId) ?? null, mark: this.reviews.get(contextId) ?? null }
        : { activity: null, mark: null },
    );
  }

  /** Como months_overview: primeiro o período (até 12 meses), depois a permissão. */
  async monthsOverview(contextId: string, from: IsoMonth, to: IsoMonth) {
    return this.read(() => {
      // clarevo_months_between(p_from, p_to) > 11: no máximo 12 meses.
      if (!isValidIsoMonth(from) || !isValidIsoMonth(to) || to < from || monthsBetween(from, to) > 11) throw new RepoError('periodo_invalido');
      if (!this.canRead(contextId)) throw new RepoError('sem_permissao');
      const live = [...this.records.values()].filter((r) => !r.deletedAt).map(strip);
      const checks = [...this.monthChecks.values()].filter((c) => c.contextId === contextId);
      // Compras no cartão vivas do contexto, uma por compra (o lançamento 'compra'), pela data da compra: só informa, não entra em Pago.
      const purchases = [...this.cardEntries.values()].filter(
        (e): e is StoredCardEntry & { purchasedOn: IsoDate } => !e.deletedAt && e.contextId === contextId && e.kind === 'compra' && e.purchasedOn !== null,
      );
      return overviewOf(live, contextId, from, to, checks, purchases);
    });
  }

  /** Contas vivas (abertas e pagas) com vencimento de from-01 até o fim de to, por vencimento. */
  async listCommitmentsDueBetween(contextId: string, from: IsoMonth, to: IsoMonth) {
    const start = `${from}-01`;
    const endExclusive = `${addMonths(to, 1)}-01`;
    return this.read(() =>
      [...this.commitments.values()]
        .filter((c) => !c.deletedAt && c.contextId === contextId && this.canRead(c.contextId) && c.dueOn >= start && c.dueOn < endExclusive)
        .sort(byDue)
        .map((c) => this.toCommitment(c)),
    );
  }

  /**
   * Como create_series_occurrence: conta de um dos 11 meses fechados anteriores ao atual, com a vigência do número e a
   * autoria de quem criou a série; 'nao_houve' grava a conta excluída só neste mês. A versão da série não muda.
   * Ordem do banco: trava e permissão da série, versão, modo, número, mês, autoria, existência.
   */
  async createSeriesOccurrence(key: string, seriesId: string, expectedSeriesVersion: number, n: number, mode: OccurrenceMode) {
    return this.write(() => {
      const payload = [seriesId, expectedSeriesVersion, n, mode];
      const replay = this.replayCommitment(key, 'criar_ocorrencia', payload);
      if (replay) return replay;
      const s = this.liveSeries(seriesId);
      if (s.version !== expectedSeriesVersion) throw new RepoError('versao_desatualizada');
      if (mode !== 'aberta' && mode !== 'nao_houve') throw new RepoError('modo_invalido');
      if (!Number.isSafeInteger(n) || n < s.firstNumber || (s.lastNumber !== null && n > s.lastNumber)) throw new RepoError('numero_fora_da_serie');
      const month = seriesMonthOf(s, n);
      if (!isReviewableMonth(month, this.opts.today())) throw new RepoError('mes_fora_da_revisao');
      // A conta leva a autoria de quem criou a série, que precisa poder anotar no contexto.
      if (!this.isGenerating(s)) throw new RepoError('sem_permissao');
      const exists = [...this.commitments.values()].some(
        (c) => c.seriesId === s.id && c.occurrenceNumber === n && (!c.deletedAt || c.seriesSkipped),
      );
      if (exists) throw new RepoError('ocorrencia_existente');
      const term = termFor(this.toSeries(s).terms, n);
      if (!term) throw new Error('serie_inconsistente');
      const now = this.stamp();
      const skip = mode === 'nao_houve';
      const c: StoredCommitment = {
        id: this.id('cp'),
        contextId: s.contextId,
        description: term.description,
        amountCents: term.amountCents,
        currency: 'BRL',
        dueOn: dateInMonth(month, term.dueDay),
        category: term.category,
        status: 'aberto',
        seriesId: s.id,
        occurrenceNumber: n,
        seriesOverride: false,
        seriesSkipped: skip,
        amountIsEstimate: term.amountMode === 'variavel',
        invoiceCardId: null,
        invoiceMonth: null,
        cardClosingOn: null,
        createdBy: s.createdBy,
        version: 1,
        createdAt: now,
        updatedAt: now,
        ...(skip ? { deletedAt: now } : {}),
      };
      this.commitments.set(c.id, c);
      this.saveOperation(key, 'criar_ocorrencia', payload, { contextId: s.contextId, recordId: null, commitmentId: c.id, seriesId: s.id });
      return this.commitmentResult(c.id, null);
    });
  }

  /**
   * Como decide_return_review: basta leitura no contexto; versão 0 = ainda não existe. O mês revisado e o dia da
   * decisão nunca recuam. Não conta como anotação.
   */
  async decideReturnReview(key: string, contextId: string, expectedVersion: number, reviewedThrough: IsoMonth, decision: ReturnDecision) {
    return this.write(() => {
      const payload = [contextId, expectedVersion, reviewedThrough, decision];
      const replayed = this.replay(key, 'decidir_revisao', payload);
      if (replayed) return this.reviews.get(replayed.contextId)!;
      if (!this.canRead(contextId)) throw new RepoError('sem_permissao');
      if (decision !== 'atualizou' && decision !== 'seguiu') throw new RepoError('decisao_invalida');
      const today = this.opts.today();
      if (typeof reviewedThrough !== 'string' || !isValidIsoMonth(reviewedThrough) || !isReviewableMonth(reviewedThrough, today)) {
        throw new RepoError('mes_invalido');
      }
      const current = this.reviews.get(contextId);
      if (expectedVersion !== (current?.version ?? 0)) throw new RepoError('versao_desatualizada');
      const mark: ReturnReviewMark = current
        ? {
            reviewedThrough: current.reviewedThrough > reviewedThrough ? current.reviewedThrough : reviewedThrough,
            decision,
            decidedOn: current.decidedOn > today ? current.decidedOn : today,
            version: current.version + 1,
          }
        : { reviewedThrough, decision, decidedOn: today, version: 1 };
      this.reviews.set(contextId, mark);
      this.saveOperation(key, 'decidir_revisao', payload, { contextId, recordId: null, commitmentId: null });
      return mark;
    });
  }

  /**
   * Como set_month_check e clear_month_check: a validação comum é o tipo (tipo_invalido) e depois o mês, que precisa ser um mês já
   * terminado (o atual e os futuros são mes_invalido), no dia de hoje da pessoa.
   */
  private checkMonthCheckArgs(month: IsoMonth, kind: MonthCheckKind) {
    if (typeof kind !== 'string' || !MONTH_CHECK_KINDS.includes(kind)) throw new RepoError('tipo_invalido');
    if (typeof month !== 'string' || !isValidIsoMonth(month) || month >= monthOf(this.opts.today())) throw new RepoError('mes_invalido');
  }

  /**
   * O estado da marca do contexto, mês e tipo, como clarevo_month_check_result: sem linha, {checked: false, version: 0}; com a linha
   * desligada, {checked: false, version: n} sem hora; ligada, {checked: true, version: n} com a hora da última mudança.
   */
  private monthCheckResult(contextId: string, month: IsoMonth, kind: MonthCheckKind): MonthCheck {
    const c = this.monthChecks.get(`${contextId}|${month}|${kind}`);
    return c
      ? { contextId, month, kind, checked: c.checked, version: c.version, checkedAt: c.checked ? c.updatedAt : null }
      : { contextId, month, kind, checked: false, version: 0, checkedAt: null };
  }

  /**
   * Como set_month_check ("Conferi este mês", D-060). Ordem do banco: repetição; sem_permissao (escrita no contexto); tipo_invalido;
   * mes_invalido; versao_desatualizada (marcar espera a versão da linha, 0 sem linha, e a marca desligada); mes_com_registros (registro
   * vivo do tipo no mês; compra no cartão não é registro de Pago); escrita (cria a linha na versão 1, ou liga a desligada e soma 1 à
   * versão). Não conta como anotação, não muda nenhum total e vale por contexto.
   */
  async setMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck> {
    return this.write(() => {
      const payload = [contextId, month, kind, expectedVersion];
      if (this.replay(key, 'marcar_mes_conferido', payload)) return this.monthCheckResult(contextId, month, kind);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      this.checkMonthCheckArgs(month, kind);
      const line = this.monthChecks.get(`${contextId}|${month}|${kind}`);
      if (expectedVersion !== (line?.version ?? 0) || line?.checked) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${line?.version ?? 0}`);
      const wanted: RecordKind = kind === 'recebimentos' ? 'receita' : 'despesa';
      const hasRecords = [...this.records.values()].some((r) => !r.deletedAt && r.contextId === contextId && r.kind === wanted && recordMonth(r) === month);
      if (hasRecords) throw new RepoError('mes_com_registros');
      this.monthChecks.set(`${contextId}|${month}|${kind}`, { contextId, month, kind, checked: true, updatedAt: this.stamp(), version: (line?.version ?? 0) + 1 });
      this.saveOperation(key, 'marcar_mes_conferido', payload, { contextId, recordId: null, commitmentId: null });
      return this.monthCheckResult(contextId, month, kind);
    });
  }

  /**
   * Como clear_month_check. Mesma ordem; no lugar de mes_com_registros, a linha precisa existir, estar ligada e a versão esperada precisa
   * ser a dela (versao_desatualizada com "versao_atual=0" quando não há linha, ou com a versão dela quando já está desligada). Vale mesmo
   * com registro no mês. A linha fica, desligada, com a versão somada de 1.
   */
  async clearMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck> {
    return this.write(() => {
      const payload = [contextId, month, kind, expectedVersion];
      if (this.replay(key, 'desmarcar_mes_conferido', payload)) return this.monthCheckResult(contextId, month, kind);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      this.checkMonthCheckArgs(month, kind);
      const line = this.monthChecks.get(`${contextId}|${month}|${kind}`);
      if (!line || !line.checked || expectedVersion !== line.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${line?.version ?? 0}`);
      this.monthChecks.set(`${contextId}|${month}|${kind}`, { ...line, checked: false, updatedAt: this.stamp(), version: line.version + 1 });
      this.saveOperation(key, 'desmarcar_mes_conferido', payload, { contextId, recordId: null, commitmentId: null });
      return this.monthCheckResult(contextId, month, kind);
    });
  }

  /**
   * O relógio da memória: o dia de opts.today() (a "data de hoje" do aparelho ou da demonstração), ao meio-dia UTC, e a cada chamada
   * 1 ms depois da anterior. Vale para toda data de criação, alteração e exclusão: a demonstração não mistura o relógio real com o dia
   * dela (revisão de 16/11/2026: "Anotado em 16/11/2026" num mês de outubro de 2026). A ordem entre duas gravações vale também no
   * mesmo dia.
   */
  private lastStampMs = Number.NEGATIVE_INFINITY;
  private stamp(): string {
    const base = Date.parse(`${this.opts.today()}T12:00:00.000Z`);
    this.lastStampMs = Math.max(Number.isNaN(base) ? Date.now() : base, this.lastStampMs + 1);
    return new Date(this.lastStampMs).toISOString();
  }

  /** Como a leitura de income_references (RLS): vivas do contexto, por mês de início crescente; sem leitura, nada. */
  async listIncomeReferences(contextId: string) {
    return this.read(() =>
      [...this.incomeRefs.values()]
        .filter((r) => !r.deletedAt && r.contextId === contextId && this.canRead(r.contextId))
        .sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id))
        .map(stripReference),
    );
  }

  /**
   * Como set_income_reference: versão 0 cria; maior que 0 altera a referência viva do mês (fromMonth não muda: para
   * outro mês, exclua e crie). Ordem do banco: repetição, escrita no contexto, mês, faixa, valor, tipo, versão.
   */
  async setIncomeReference(key: string, contextId: string, fromMonth: IsoMonth, expectedVersion: number, amountCents: Cents, varies: boolean) {
    return this.write(() => {
      const payload = [contextId, fromMonth, expectedVersion, amountCents, varies];
      const replayed = this.replay(key, 'definir_renda_referencia', payload);
      if (replayed) return stripReference(this.incomeRefs.get(replayed.referenceId!)!);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const monthError = referenceMonthError(fromMonth, this.opts.today());
      if (monthError) throw new RepoError(monthError);
      if (!Number.isSafeInteger(amountCents) || amountCents < 1) throw new RepoError('valor_invalido');
      if (amountCents > MAX_RECORD_CENTS) throw new RepoError('valor_acima_do_limite');
      if (typeof varies !== 'boolean') throw new RepoError('tipo_invalido');
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new RepoError('versao_desatualizada');
      const current = [...this.incomeRefs.values()].find((r) => !r.deletedAt && r.contextId === contextId && r.fromMonth === fromMonth);
      if (expectedVersion !== (current?.version ?? 0)) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      const next: StoredIncomeReference = current
        ? {
            ...current,
            amountCents,
            varies,
            version: current.version + 1,
            updatedAt: now,
            // Só mudar o valor conta como mudança (como set_income_reference): repetir o valor ou trocar só "varia" não conta.
            amountChangedAt: amountCents !== current.amountCents ? now : current.amountChangedAt,
          }
        : {
            id: this.id('ref'),
            contextId,
            fromMonth,
            amountCents,
            varies,
            createdBy: this.opts.actorId,
            version: 1,
            createdAt: now,
            updatedAt: now,
            amountChangedAt: null,
          };
      this.incomeRefs.set(next.id, next);
      this.saveOperation(key, 'definir_renda_referencia', payload, { contextId, recordId: null, commitmentId: null, referenceId: next.id });
      return stripReference(next);
    });
  }

  /** Como delete_income_reference: exclusão lógica com versão; a referência anterior volta a valer. */
  async deleteIncomeReference(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_renda_referencia', payload);
      if (replayed) return stripReference(this.incomeRefs.get(replayed.referenceId!)!);
      const current = this.incomeRefs.get(id);
      if (!current || current.deletedAt || !this.canRead(current.contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(current.contextId)) throw new RepoError('sem_permissao');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      const next: StoredIncomeReference = {
        ...current,
        version: current.version + 1,
        updatedAt: now,
        deletedAt: now,
        deletedBy: this.opts.actorId,
      };
      this.incomeRefs.set(id, next);
      this.saveOperation(key, 'excluir_renda_referencia', payload, { contextId: current.contextId, recordId: null, commitmentId: null, referenceId: id });
      return stripReference(next);
    });
  }

  // ---------------------------------------------------------------------------
  // Orçamento por categoria e limite pessoal (D-041): mesmas regras e mesma ordem das funções da migração 0009
  // ---------------------------------------------------------------------------

  /** Como a leitura de category_budgets (RLS): vivas do contexto, por categoria e mês de início; sem leitura, nada. */
  async listCategoryBudgets(contextId: string) {
    return this.read(() =>
      [...this.budgets.values()]
        .filter((b) => !b.deletedAt && b.contextId === contextId && this.canRead(b.contextId))
        .sort((a, b) => {
          const order = this.budgetCategories(contextId);
          return order.indexOf(a.category) - order.indexOf(b.category) || a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id);
        })
        .map(stripBudget),
    );
  }

  /**
   * Como set_category_budget. Ordem do banco: repetição; escrita no contexto; mês (dia 1) e categoria; versão; faixa do mês;
   * valor (nulo encerra a vigência).
   */
  async setCategoryBudget(key: string, contextId: string, category: string, fromMonth: IsoMonth, expectedVersion: number, amountCents: Cents | null) {
    return this.write(() => {
      const payload = [contextId, category, fromMonth, expectedVersion, amountCents];
      const replayed = this.replay(key, 'definir_orcamento_categoria', payload);
      if (replayed) return stripBudget(this.budgets.get(replayed.budgetId!)!);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      if (typeof fromMonth !== 'string' || !isValidIsoMonth(fromMonth)) throw new RepoError('mes_invalido');
      if (!isBudgetCategory(category, this.budgetCategories(contextId))) throw new RepoError('categoria_invalida');
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new RepoError('versao_desatualizada');
      const current = [...this.budgets.values()].find((b) => !b.deletedAt && b.contextId === contextId && b.category === category && b.fromMonth === fromMonth);
      if (expectedVersion !== (current?.version ?? 0)) throw new RepoError('versao_desatualizada');
      const rangeError = budgetMonthError(fromMonth, this.opts.today());
      if (rangeError) throw new RepoError(rangeError);
      if (amountCents !== null && typeof amountCents !== 'number') throw new RepoError('valor_invalido');
      const amountError = budgetAmountError(amountCents);
      if (amountError) throw new RepoError(amountError);
      const now = this.stamp();
      const next: StoredBudget = current
        ? { ...current, amountCents, version: current.version + 1, updatedAt: now }
        : {
            id: this.id('orc'),
            contextId,
            category,
            fromMonth,
            amountCents,
            createdBy: this.opts.actorId,
            version: 1,
            createdAt: now,
            updatedAt: now,
          };
      this.budgets.set(next.id, next);
      this.saveOperation(key, 'definir_orcamento_categoria', payload, { contextId, recordId: null, commitmentId: null, budgetId: next.id });
      return stripBudget(next);
    });
  }

  /** Como delete_category_budget: exclusão lógica com versão; a linha anterior volta a valer. */
  async deleteCategoryBudget(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_orcamento_categoria', payload);
      if (replayed) return stripBudget(this.budgets.get(replayed.budgetId!)!);
      const current = this.budgets.get(id);
      if (!current || current.deletedAt || !this.canRead(current.contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(current.contextId)) throw new RepoError('sem_permissao');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      const next: StoredBudget = { ...current, version: current.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId };
      this.budgets.set(id, next);
      this.saveOperation(key, 'excluir_orcamento_categoria', payload, { contextId: current.contextId, recordId: null, commitmentId: null, budgetId: id });
      return stripBudget(next);
    });
  }

  /**
   * Como month_budget: o orçamento vigente e o usado no mês de cada categoria (budget.ts, categoryUsage). Mês fora do dia 1:
   * mes_invalido; sem leitura: sem_permissao.
   */
  async getMonthBudget(contextId: string, month: IsoMonth) {
    return this.read(() => {
      if (typeof month !== 'string' || !isValidIsoMonth(month)) throw new RepoError('mes_invalido');
      if (!this.canRead(contextId)) throw new RepoError('sem_permissao');
      const budgets = [...this.budgets.values()].filter((b) => !b.deletedAt && b.contextId === contextId).map(stripBudget);
      const records = [...this.records.values()].filter((r) => !r.deletedAt && r.contextId === contextId);
      const entries = [...this.cardEntries.values()].filter((e) => !e.deletedAt && e.contextId === contextId);
      const cardDays = new Map([...this.cards.values()].filter((c) => c.contextId === contextId).map((c) => [c.id, { closingDay: c.closingDay, dueDay: c.dueDay }]));
      return readMonthBudget(month, budgets, { records, entries, cardDays }, this.budgetCategories(contextId));
    });
  }

  /** Como a leitura de commitment_limits (RLS): vivos do contexto, por mês de início crescente; sem leitura, nada. */
  async listCommitmentLimits(contextId: string) {
    return this.read(() =>
      [...this.limits.values()]
        .filter((l) => !l.deletedAt && l.contextId === contextId && this.canRead(l.contextId))
        .sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id))
        .map(stripLimit),
    );
  }

  /** Como set_commitment_limit. Ordem do banco: repetição; escrita no contexto; mês (dia 1); versão; faixa do mês; percentual (nulo encerra a vigência). */
  async setCommitmentLimit(key: string, contextId: string, fromMonth: IsoMonth, expectedVersion: number, percent: number | null) {
    return this.write(() => {
      const payload = [contextId, fromMonth, expectedVersion, percent];
      const replayed = this.replay(key, 'definir_limite_comprometimento', payload);
      if (replayed) return stripLimit(this.limits.get(replayed.budgetId!)!);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      if (typeof fromMonth !== 'string' || !isValidIsoMonth(fromMonth)) throw new RepoError('mes_invalido');
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new RepoError('versao_desatualizada');
      const current = [...this.limits.values()].find((l) => !l.deletedAt && l.contextId === contextId && l.fromMonth === fromMonth);
      if (expectedVersion !== (current?.version ?? 0)) throw new RepoError('versao_desatualizada');
      const rangeError = limitMonthError(fromMonth, this.opts.today());
      if (rangeError) throw new RepoError(rangeError);
      if (limitPercentError(percent)) throw new RepoError('percentual_invalido');
      const now = this.stamp();
      const next: StoredLimit = current
        ? { ...current, percent, version: current.version + 1, updatedAt: now }
        : { id: this.id('lim'), contextId, fromMonth, percent, createdBy: this.opts.actorId, version: 1, createdAt: now, updatedAt: now };
      this.limits.set(next.id, next);
      this.saveOperation(key, 'definir_limite_comprometimento', payload, { contextId, recordId: null, commitmentId: null, budgetId: next.id });
      return stripLimit(next);
    });
  }

  /** Como delete_commitment_limit: exclusão lógica com versão; o limite anterior volta a valer. */
  async deleteCommitmentLimit(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_limite_comprometimento', payload);
      if (replayed) return stripLimit(this.limits.get(replayed.budgetId!)!);
      const current = this.limits.get(id);
      if (!current || current.deletedAt || !this.canRead(current.contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(current.contextId)) throw new RepoError('sem_permissao');
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      const next: StoredLimit = { ...current, version: current.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId };
      this.limits.set(id, next);
      this.saveOperation(key, 'excluir_limite_comprometimento', payload, { contextId: current.contextId, recordId: null, commitmentId: null, budgetId: id });
      return stripLimit(next);
    });
  }

  // ---------------------------------------------------------------------------
  // Metas (D-027): mesmas regras e mesma ordem das funções do banco (goals.ts, GOAL_INPUT_CODE_ORDER)
  // ---------------------------------------------------------------------------

  /** Como a leitura de goal_items (RLS): metas vivas do contexto, por criação; sem leitura, nada. */
  async listGoals(contextId: string) {
    return this.read(() =>
      [...this.goals.values()]
        .filter((g) => !g.deletedAt && g.contextId === contextId && this.canRead(g.contextId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
        .map((g) => this.toGoal(g)),
    );
  }

  async getGoal(id: string) {
    return this.read(() => {
      const g = this.goals.get(id);
      return g && !g.deletedAt && this.canRead(g.contextId) ? this.toGoal(g) : null;
    });
  }

  /** Movimentos vivos da meta, do mais recente ao mais antigo (data, criação, id). */
  async listGoalMovements(goalId: string) {
    return this.read(() => {
      const g = this.goals.get(goalId);
      if (!g || g.deletedAt || !this.canRead(g.contextId)) return [];
      return this.liveGoalMovements(goalId).sort(byMovementDesc).map(stripMovement);
    });
  }

  /** Movimentos vivos de todas as metas do contexto com data no mês, do mais recente ao mais antigo. */
  async listGoalMovementsInMonth(contextId: string, month: IsoMonth) {
    return this.read(() =>
      [...this.goalMovements.values()]
        .filter((m) => !m.deletedAt && m.contextId === contextId && this.canRead(m.contextId) && monthOf(m.occurredOn) === month)
        .sort(byMovementDesc)
        .map(stripMovement),
    );
  }

  async findGoalOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.goalId && isGoalAction(op.action) ? { action: op.action, goalId: op.goalId, movementId: op.movementId } : null;
    });
  }

  /**
   * Como create_goal (migração 0007). Ordem: repetição; sem_permissao; campos (goalInputError, como
   * clarevo_validate_goal); saldo inicial (saldo_inicial_invalido, data_invalida, data_futura); reserva_ja_existe. Na
   * reserva, o alvo gravado é base × meses (targetCents nulo ou igual). Com saldo inicial > 0, o movimento
   * 'saldo_inicial' na data informada.
   */
  async createGoal(key: string, contextId: string, input: NewGoalInput) {
    return this.write(() => {
      const norm = normalizeGoalInput(input);
      const initialCents = input.initialCents ?? null;
      const initialOn = input.initialOn ?? null;
      const payload = [contextId, ...goalPayload(norm), initialCents, initialOn];
      const replayed = this.replay(key, 'criar_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, replayed.movementId);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      // Metas não entram no negócio por enquanto (D-113; o gatilho goals_context_guard do banco).
      if (this.biz.isBusiness(contextId)) throw new RepoError('contexto_invalido');
      const today = this.opts.today();
      const code = goalInputError(norm, today) ?? initialMovementError(initialCents, initialOn, today);
      if (code) throw new RepoError(code);
      if (norm.goalType === 'emergencia' && this.otherReserve(contextId, null)) throw new RepoError('reserva_ja_existe');
      const now = this.stamp();
      const goal: StoredGoal = {
        id: this.id('meta'),
        contextId,
        goalType: norm.goalType,
        name: norm.name,
        targetCents: goalTargetOf(norm),
        targetMonth: norm.targetMonth,
        plannedMonthlyCents: norm.plannedMonthlyCents,
        essentialBaseCents: norm.essentialBaseCents,
        essentialMonths: norm.essentialMonths,
        essentialBaseSource: norm.essentialBaseSource,
        status: 'ativa',
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
        priority: null,
        valueSource: 'registros',
      };
      this.goals.set(goal.id, goal);
      let movementId: string | null = null;
      if (initialCents !== null && initialCents > 0) {
        const m = this.newMovement(goal, 'saldo_inicial', { amountCents: initialCents, occurredOn: initialOn!, note: null }, now);
        movementId = m.id;
      }
      this.saveOperation(key, 'criar_meta', payload, { contextId, recordId: null, commitmentId: null, goalId: goal.id, movementId });
      return this.goalResult(goal.id, movementId);
    });
  }

  /**
   * Como update_goal. Ordem: repetição; trava (nao_encontrado, sem_permissao); versão; campos (o intervalo do prazo só
   * quando o prazo muda); reserva_ja_existe (virar ou continuar reserva, fora de arquivada). Em qualquer situação; os
   * movimentos não mudam.
   */
  async updateGoal(key: string, goalId: string, expectedVersion: number, input: GoalInput) {
    return this.write(() => {
      const norm = normalizeGoalInput(input);
      const payload = [goalId, expectedVersion, ...goalPayload(norm)];
      const replayed = this.replay(key, 'alterar_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, null);
      const current = this.liveGoal(goalId);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const code = goalInputError(norm, this.opts.today(), { checkDeadline: norm.targetMonth !== current.targetMonth });
      if (code) throw new RepoError(code);
      if (norm.goalType === 'emergencia' && current.status !== 'arquivada' && this.otherReserve(current.contextId, goalId)) {
        throw new RepoError('reserva_ja_existe');
      }
      const now = this.stamp();
      this.goals.set(goalId, {
        ...current,
        goalType: norm.goalType,
        name: norm.name,
        targetCents: goalTargetOf(norm),
        targetMonth: norm.targetMonth,
        plannedMonthlyCents: norm.plannedMonthlyCents,
        essentialBaseCents: norm.essentialBaseCents,
        essentialMonths: norm.essentialMonths,
        essentialBaseSource: norm.essentialBaseSource,
        version: current.version + 1,
        updatedAt: now,
      });
      this.saveOperation(key, 'alterar_meta', payload, { contextId: current.contextId, recordId: null, commitmentId: null, goalId, movementId: null });
      return this.goalResult(goalId, null);
    });
  }

  /** Como set_goal_status: concluir, arquivar e reativar. Ordem: repetição; trava; versão; situacao_invalida; reserva_ja_existe. */
  async setGoalStatus(key: string, goalId: string, expectedVersion: number, status: GoalStatus) {
    return this.write(() => {
      const payload = [goalId, expectedVersion, status];
      const replayed = this.replay(key, 'situacao_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, null);
      const current = this.liveGoal(goalId);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (!GOAL_STATUSES.includes(status)) throw new RepoError('situacao_invalida');
      // Só ao tirar uma reserva de 'arquivada' (fora dela, G6 já garante que não há outra).
      if (current.goalType === 'emergencia' && current.status === 'arquivada' && status !== 'arquivada' && this.otherReserve(current.contextId, goalId)) {
        throw new RepoError('reserva_ja_existe');
      }
      const now = this.stamp();
      this.goals.set(goalId, { ...current, status, version: current.version + 1, updatedAt: now });
      this.saveOperation(key, 'situacao_meta', payload, { contextId: current.contextId, recordId: null, commitmentId: null, goalId, movementId: null });
      return this.goalResult(goalId, null);
    });
  }

  /** Como delete_goal: exclusão lógica da meta e dos movimentos vivos (versão + 1 em cada). */
  async deleteGoal(key: string, goalId: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [goalId, expectedVersion];
      const replayed = this.replay(key, 'excluir_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, null);
      const current = this.liveGoal(goalId);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      const now = this.stamp();
      for (const m of this.liveGoalMovements(goalId)) {
        this.goalMovements.set(m.id, { ...m, version: m.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      }
      this.goals.set(goalId, { ...current, version: current.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      // Como o gatilho goals_image_cleanup (0021): a imagem sai com a meta.
      this.goalImages.delete(goalId);
      this.saveOperation(key, 'excluir_meta', payload, { contextId: current.contextId, recordId: null, commitmentId: null, goalId, movementId: null });
      return this.goalResult(goalId, null);
    });
  }

  // Imagem das metas (D-077, migração 0021)

  private goalImageOf(goalId: string): GoalImage {
    const i = this.goalImages.get(goalId);
    return i
      ? { goalId, imageKey: (i.imageKey as GoalImage['imageKey']) ?? null, hasPhoto: i.photo !== null, version: i.version, updatedAt: i.updatedAt }
      : { goalId, imageKey: null, hasPhoto: false, version: 0, updatedAt: null };
  }

  /** Como a leitura de goal_images (RLS): as linhas das metas vivas do contexto, sem a foto. */
  async listGoalImages(contextId: string) {
    return this.read(() =>
      [...this.goalImages.keys()]
        .filter((id) => {
          const g = this.goals.get(id);
          return g && !g.deletedAt && g.contextId === contextId && this.canRead(g.contextId);
        })
        .sort()
        .map((id) => this.goalImageOf(id)),
    );
  }

  /** Como goal_photo. */
  async getGoalPhoto(goalId: string) {
    return this.read(() => {
      const g = this.goals.get(goalId);
      const i = this.goalImages.get(goalId);
      if (!g || g.deletedAt || !this.canRead(g.contextId) || !i?.photo) return null;
      return { mime: i.photo.mime, base64: i.photo.base64, version: i.version };
    });
  }

  /** Como set_goal_image. Ordem: repetição; trava da meta (nao_encontrado, sem_permissao); imagem_invalida; foto_invalida; foto_grande; versão. */
  async setGoalImage(key: string, goalId: string, expectedVersion: number, choice: GoalImageChoice) {
    return this.write(() => {
      const imageKey = choice.kind === 'sugestao' ? choice.key : null;
      const photo = choice.kind === 'foto' ? choice.base64.replace(/\s+/g, '') : null;
      const payload = [goalId, imageKey, photo === null ? null : hash([photo]), expectedVersion];
      const replayed = this.replay(key, 'imagem_meta', payload);
      if (replayed) return this.goalImageOf(replayed.goalId!);
      const current = this.liveGoal(goalId);
      if (imageKey !== null && !/^[a-z_]{2,30}$/.test(imageKey)) throw new RepoError('imagem_invalida');
      let mime: string | null = null;
      if (photo !== null) {
        mime = goalPhotoMime(photo);
        if (base64Bytes(photo) < 1 || mime === null) throw new RepoError('foto_invalida');
        if (base64Bytes(photo) > GOAL_PHOTO_MAX_BYTES) throw new RepoError('foto_grande');
      }
      const now = this.goalImageOf(goalId);
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion !== now.version) {
        throw new RepoError('versao_desatualizada', undefined, `versao_atual=${now.version}`);
      }
      this.goalImages.set(goalId, {
        imageKey,
        photo: photo !== null && mime !== null ? { mime, base64: photo } : null,
        version: now.version + 1,
        updatedAt: this.stamp(),
      });
      this.saveOperation(key, 'imagem_meta', payload, { contextId: current.contextId, recordId: null, commitmentId: null, goalId, movementId: null });
      return this.goalImageOf(goalId);
    });
  }

  /**
   * Como set_goal_value_source (0037). Ordem: repetição; trava (nao_encontrado, sem_permissao); versão; origem_invalida; contexto_invalido
   * ('investimentos' fora do Pessoal). Sobe a versão da meta e conta como anotação.
   */
  async setGoalValueSource(key: string, goalId: string, expectedVersion: number, source: GoalValueSource): Promise<GoalWrite> {
    return this.write(() => {
      const payload = [goalId, expectedVersion, source];
      const replayed = this.replay(key, 'origem_valor_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, null);
      const current = this.liveGoal(goalId);
      if (expectedVersion !== current.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current.version}`);
      if (source !== 'registros' && source !== 'investimentos') throw new RepoError('origem_invalida');
      if (source === 'investimentos' && this.space?.personalContextId !== current.contextId) throw new RepoError('contexto_invalido');
      this.goals.set(goalId, { ...current, valueSource: source, version: current.version + 1, updatedAt: this.stamp() });
      this.saveOperation(key, 'origem_valor_meta', payload, { contextId: current.contextId, recordId: null, commitmentId: null, goalId });
      return this.goalResult(goalId, null);
    });
  }

  /** Na demonstração, preços e cotas de exemplo (nunca os publicados, e nada vai à rede). */
  async getPublicPrices(request: { treasury: boolean; fundos: readonly string[] }): Promise<PublicPrices> {
    return this.read(() => examplePublicPrices(request, this.opts.today()));
  }

  /**
   * Como set_goal_order (D-093, migração 0031). Ordem: repetição; nao_encontrado (sem leitura); sem_permissao (sem escrita); lista_invalida
   * (a lista não é exatamente a das metas ativas do contexto, sem a reserva). A prioridade muda sem subir a versão da meta.
   */
  async setGoalOrder(key: string, contextId: string, goalIds: readonly string[]): Promise<GoalOrderWrite> {
    return this.write(() => {
      const ids = [...goalIds];
      const payload = [contextId, ids];
      const replayed = this.replay(key, 'ordenar_metas', payload);
      if (replayed) return { contextId: replayed.contextId, ids };
      if (!this.canRead(contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const expected = [...this.goals.values()]
        .filter((g) => g.contextId === contextId && !g.deletedAt && g.status === 'ativa' && g.goalType !== 'emergencia')
        .map((g) => g.id)
        .sort();
      const given = [...ids].sort();
      if (ids.length === 0 || new Set(ids).size !== ids.length || given.length !== expected.length || given.some((id, i) => id !== expected[i])) {
        throw new RepoError('lista_invalida');
      }
      ids.forEach((id, i) => {
        const g = this.goals.get(id)!;
        if (g.priority !== i + 1) this.goals.set(id, { ...g, priority: i + 1 });
      });
      this.saveOperation(key, 'ordenar_metas', payload, { contextId, recordId: null, commitmentId: null });
      return { contextId, ids };
    });
  }

  // -------------------------------------------------------------------------
  // Investimentos (D-093, migração 0032)
  // -------------------------------------------------------------------------

  /** Como investment_items: os totais dos movimentos e o valor de hoje (a atualização fecha o dia). */
  private toInvestment(i: StoredInvestment): Investment {
    const list = [...this.investmentMovements.values()].filter((m) => m.investmentId === i.id);
    const t = investmentTotals(list, '9999-12-31');
    const first = list.map((m) => m.occurredOn).sort()[0] ?? null;
    // Como a visão: meta com marca de excluída aparece como nenhuma (D-099, item 13).
    const goal = i.goalId ? this.goals.get(i.goalId) : undefined;
    const goalId = goal && !goal.deletedAt ? goal.id : null;
    return { ...i, goalId, depositsCents: t.depositsCents, withdrawalsCents: t.withdrawalsCents, incomeCents: t.incomeCents, valueCents: t.valueCents, lastValueOn: t.lastValueOn, firstMovementOn: first };
  }

  /**
   * Como clarevo_investment_goal (0036): sem a ficha ou sem `goalId` (versões anteriores do app), a meta de antes (keep) se ela continuar
   * valendo; com a ficha e `goalId`, a meta é esta (null tira), que precisa ser do contexto, sem marca de excluída e não arquivada.
   */
  private investmentGoal(contextId: string, withDetails: boolean, goalId: string | null | undefined, keep: string | null): string | null {
    const valid = (id: string) => {
      const g = this.goals.get(id);
      return !!g && g.contextId === contextId && !g.deletedAt && g.status !== 'arquivada';
    };
    if (!withDetails || goalId === undefined) return keep !== null && valid(keep) ? keep : null;
    if (goalId === null) return null;
    if (!valid(goalId)) throw new RepoError('meta_invalida');
    return goalId;
  }

  private investmentResult(investmentId: string | null, movementId: string | null): InvestmentWrite {
    const i = investmentId ? this.investments.get(investmentId) : undefined;
    const m = movementId ? this.investmentMovements.get(movementId) : undefined;
    return { investment: i ? this.toInvestment(i) : null, movement: m ? { ...m } : null };
  }

  /** Como clarevo_lock_investment: nao_encontrado sem leitura; sem_permissao sem escrita. */
  private liveInvestment(id: string): StoredInvestment {
    const i = this.investments.get(id);
    if (!i || !this.canRead(i.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(i.contextId)) throw new RepoError('sem_permissao');
    return i;
  }

  private sortedInvestmentMovements(filter: (m: InvestmentMovement) => boolean): InvestmentMovement[] {
    return [...this.investmentMovements.values()]
      .filter(filter)
      .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
      .map((m) => ({ ...m }));
  }

  async listInvestments(contextId: string) {
    return this.read(() => {
      if (!this.canRead(contextId)) return [];
      return [...this.investments.values()]
        .filter((i) => i.contextId === contextId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
        .map((i) => this.toInvestment(i));
    });
  }

  async getInvestment(id: string) {
    return this.read(() => {
      const i = this.investments.get(id);
      return i && this.canRead(i.contextId) ? this.toInvestment(i) : null;
    });
  }

  async listInvestmentMovements(investmentId: string) {
    return this.read(() => {
      const i = this.investments.get(investmentId);
      if (!i || !this.canRead(i.contextId)) return [];
      return this.sortedInvestmentMovements((m) => m.investmentId === investmentId);
    });
  }

  async listContextInvestmentMovements(contextId: string) {
    return this.read(() => (this.canRead(contextId) ? this.sortedInvestmentMovements((m) => m.contextId === contextId) : []));
  }

  private newInvestmentMovement(
    i: StoredInvestment,
    kind: InvestmentMovementKind,
    amountCents: Cents,
    occurredOn: IsoDate,
    note: string | null,
    now: string,
    incomeKind: InvestmentMovement['incomeKind'] = null,
  ) {
    const m: InvestmentMovement = {
      id: this.id('movinv'),
      investmentId: i.id,
      contextId: i.contextId,
      kind,
      amountCents,
      occurredOn,
      note,
      incomeKind,
      createdBy: this.opts.actorId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.investmentMovements.set(m.id, m);
    return m;
  }

  /** I1 depois da mudança: valor_insuficiente com o dia no detalhe. */
  private checkInvestmentBalance(investmentId: string, change: InvestmentMovementChange) {
    const list = [...this.investmentMovements.values()].filter((m) => m.investmentId === investmentId);
    const day = investmentNegativeDay(applyInvestmentChange(list, change));
    if (day) throw new RepoError('valor_insuficiente', undefined, `dia=${day}`);
  }

  /** Como clarevo_validate_investment_details: a ficha inteira, com a instituição sem espaços sobrando. */
  private investmentDetails(kind: StoredInvestment['kind'], details: InvestmentDetails | undefined): InvestmentDetails {
    const d = { ...EMPTY_INVESTMENT_DETAILS, ...(details ?? {}) };
    // Campos da 0039 (D-104) ausentes contam como vazios; a condição e a descrição sem espaços sobrando, como a instituição.
    const normalized = {
      ...d,
      institution: normalizeInstitution(d.institution),
      rateUntil: d.rateUntil ?? null,
      rateAfterBp: d.rateAfterBp ?? null,
      rateCondition: normalizeInstitution(d.rateCondition ?? null),
      description: normalizeInstitution(d.description ?? null),
    };
    const code = investmentDetailsError(kind, normalized);
    if (code) throw new RepoError(code);
    return normalized;
  }

  private checkInvestmentLimit(contextId: string) {
    if ([...this.investments.values()].filter((i) => i.contextId === contextId && i.status === 'ativo').length >= INVESTMENT_ACTIVE_MAX) {
      throw new RepoError('limite_de_investimentos');
    }
  }

  /** Como create_investment: só no Pessoal; nome, tipo, valores e datas; limite de 50 ativos. */
  async createInvestment(key: string, contextId: string, input: NewInvestmentInput) {
    return this.write(() => {
      const payload = [contextId, input.name, input.kind, input.investedCents, input.startOn, input.currentCents, input.details ?? null, input.details && input.goalId !== undefined ? input.goalId : 'manter'];
      const replayed = this.replay(key, 'criar_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, null);
      if (!this.canRead(contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      if (this.space?.personalContextId !== contextId) throw new RepoError('contexto_invalido');
      const code = newInvestmentError(input, this.opts.today());
      if (code) throw new RepoError(code);
      const details = this.investmentDetails(input.kind, input.details);
      const goalId = this.investmentGoal(contextId, input.details !== undefined, input.goalId, null);
      this.checkInvestmentLimit(contextId);
      const now = this.stamp();
      const i: StoredInvestment = {
        id: this.id('inv'),
        contextId,
        name: normalizeInvestmentName(input.name),
        kind: input.kind,
        ...details,
        goalId,
        status: 'ativo',
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.investments.set(i.id, i);
      this.newInvestmentMovement(i, 'aporte', input.investedCents, input.startOn, null, now);
      if (input.currentCents !== null) this.newInvestmentMovement(i, 'valor', input.currentCents, this.opts.today(), null, now);
      this.saveOperation(key, 'criar_investimento', payload, { contextId, recordId: null, commitmentId: null, goalId: i.id });
      return this.investmentResult(i.id, null);
    });
  }

  async updateInvestment(key: string, id: string, expectedVersion: number, input: InvestmentInput) {
    return this.write(() => {
      const payload = [id, expectedVersion, input.name, input.kind, input.details ?? null, input.details && input.goalId !== undefined ? input.goalId : 'manter'];
      const replayed = this.replay(key, 'alterar_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, null);
      const i = this.liveInvestment(id);
      if (expectedVersion !== i.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${i.version}`);
      const code = investmentInputError(input);
      if (code) throw new RepoError(code);
      // Sem a ficha (versão antiga do app), ela fica como está; com o tipo mudado, só o tipo exato que não pertence ao novo sai (F5).
      const kept: InvestmentDetails = {
        subkind: i.subkind,
        institution: i.institution,
        indexKind: i.indexKind,
        rateBp: i.rateBp,
        maturityOn: i.maturityOn,
        liquidity: i.liquidity,
        liquidityOn: i.liquidityOn,
        liquidityDays: i.liquidityDays,
        quantityMicro: i.quantityMicro,
        fundCnpj: i.fundCnpj,
        rateUntil: i.rateUntil ?? null,
        rateAfterBp: i.rateAfterBp ?? null,
        rateCondition: i.rateCondition ?? null,
        description: i.description ?? null,
      };
      // A quantidade e o CNPJ (0037) ficam quando a ficha chega sem eles (versão anterior do app), se ainda valem para o tipo; com o tipo
      // mudado, saem os que não pertencem ao novo (como o tipo exato, F5).
      // A taxa com data de fim e a condição (0039, D-104) ficam quando a ficha chega sem elas, se a forma de render é a mesma e ainda tem
      // taxa; a descrição fica sempre (como clarevo_investment_rate_step e clarevo_investment_description).
      const extrasFor = (d: Partial<InvestmentDetails>) => {
        const index = d.indexKind !== undefined ? d.indexKind : i.indexKind;
        const sameRate = index === i.indexKind && indexNeedsRate(index);
        const pairGiven = d.rateUntil !== undefined || d.rateAfterBp !== undefined;
        return {
          quantityMicro: d.quantityMicro !== undefined ? d.quantityMicro : QUANTITY_KINDS.includes(input.kind) ? i.quantityMicro : null,
          fundCnpj: d.fundCnpj !== undefined ? d.fundCnpj : FUND_CNPJ_KINDS.includes(input.kind) ? i.fundCnpj : null,
          rateUntil: pairGiven ? (d.rateUntil ?? null) : sameRate ? (i.rateUntil ?? null) : null,
          rateAfterBp: pairGiven ? (d.rateAfterBp ?? null) : sameRate ? (i.rateAfterBp ?? null) : null,
          rateCondition: d.rateCondition !== undefined ? d.rateCondition : sameRate ? (i.rateCondition ?? null) : null,
          description: d.description !== undefined ? d.description : (i.description ?? null),
        };
      };
      const keptForKind: InvestmentDetails = { ...kept, ...extrasFor({}) };
      const details =
        input.details !== undefined
          ? this.investmentDetails(input.kind, { ...input.details, ...extrasFor(input.details) })
          : investmentDetailsError(input.kind, keptForKind) === null
            ? keptForKind
            : this.investmentDetails(input.kind, { ...keptForKind, subkind: null });
      const goalId = this.investmentGoal(i.contextId, input.details !== undefined, input.goalId, i.goalId);
      this.investments.set(id, { ...i, name: normalizeInvestmentName(input.name), kind: input.kind, ...details, goalId, version: i.version + 1, updatedAt: this.stamp() });
      this.saveOperation(key, 'alterar_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: id });
      return this.investmentResult(id, null);
    });
  }

  async setInvestmentStatus(key: string, id: string, expectedVersion: number, status: InvestmentStatus) {
    return this.write(() => {
      const payload = [id, expectedVersion, status];
      const replayed = this.replay(key, 'situacao_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, null);
      const i = this.liveInvestment(id);
      if (status !== 'ativo' && status !== 'encerrado') throw new RepoError('situacao_invalida');
      if (expectedVersion !== i.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${i.version}`);
      if (status === 'ativo' && i.status !== 'ativo') this.checkInvestmentLimit(i.contextId);
      this.investments.set(id, { ...i, status, version: i.version + 1, updatedAt: this.stamp() });
      this.saveOperation(key, 'situacao_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: id });
      return this.investmentResult(id, null);
    });
  }

  async deleteInvestment(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_investimento', payload);
      if (replayed) return { deleted: true as const, id: replayed.goalId! };
      const i = this.liveInvestment(id);
      if (expectedVersion !== i.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${i.version}`);
      const gone: string[] = [];
      for (const m of [...this.investmentMovements.values()]) {
        if (m.investmentId === id) {
          this.investmentMovements.delete(m.id);
          gone.push(m.id);
        }
      }
      this.unlinkIncome(gone);
      this.investments.delete(id);
      this.saveOperation(key, 'excluir_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: id });
      return { deleted: true as const, id };
    });
  }

  async addInvestmentMovement(key: string, investmentId: string, kind: InvestmentMovementKind, input: InvestmentMovementInput) {
    return this.write(() => {
      const note = input.note === null ? null : input.note.trim() || null;
      const incomeKind = input.incomeKind ?? null;
      const payload = [investmentId, kind, input.amountCents, input.occurredOn, note, incomeKind];
      const replayed = this.replay(key, 'registrar_movimento_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, replayed.movementId);
      const i = this.liveInvestment(investmentId);
      if (i.status !== 'ativo') throw new RepoError('investimento_encerrado');
      const code = investmentMovementError(kind, { ...input, note }, this.opts.today());
      if (code) throw new RepoError(code);
      this.checkInvestmentBalance(investmentId, { op: 'add', kind, amountCents: input.amountCents, occurredOn: input.occurredOn });
      const m = this.newInvestmentMovement(i, kind, input.amountCents, input.occurredOn, note, this.stamp(), incomeKind);
      this.saveOperation(key, 'registrar_movimento_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: i.id, movementId: m.id });
      return this.investmentResult(i.id, m.id);
    });
  }

  async updateInvestmentMovement(key: string, movementId: string, expectedVersion: number, input: InvestmentMovementInput) {
    return this.write(() => {
      const note = input.note === null ? null : input.note.trim() || null;
      // Sem o tipo (undefined, versão antiga do app), ele fica como está; null tira.
      const payload = [movementId, expectedVersion, input.amountCents, input.occurredOn, note, input.incomeKind === undefined ? 'manter' : input.incomeKind];
      const replayed = this.replay(key, 'alterar_movimento_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, replayed.movementId);
      const m = this.investmentMovements.get(movementId);
      if (!m || !this.canRead(m.contextId)) throw new RepoError('nao_encontrado');
      const i = this.liveInvestment(m.investmentId);
      if (i.status !== 'ativo') throw new RepoError('investimento_encerrado');
      if (expectedVersion !== m.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${m.version}`);
      const incomeKind = input.incomeKind === undefined ? m.incomeKind : input.incomeKind;
      const code = investmentMovementError(m.kind, { ...input, note, incomeKind }, this.opts.today());
      if (code) throw new RepoError(code);
      this.checkInvestmentBalance(i.id, { op: 'update', id: m.id, amountCents: input.amountCents, occurredOn: input.occurredOn });
      this.investmentMovements.set(m.id, { ...m, amountCents: input.amountCents, occurredOn: input.occurredOn, note, incomeKind, version: m.version + 1, updatedAt: this.stamp() });
      this.saveOperation(key, 'alterar_movimento_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: i.id, movementId: m.id });
      return this.investmentResult(i.id, m.id);
    });
  }

  async deleteInvestmentMovement(key: string, movementId: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [movementId, expectedVersion];
      const replayed = this.replay(key, 'excluir_movimento_investimento', payload);
      if (replayed) return this.investmentResult(replayed.goalId, null);
      const m = this.investmentMovements.get(movementId);
      if (!m || !this.canRead(m.contextId)) throw new RepoError('nao_encontrado');
      const i = this.liveInvestment(m.investmentId);
      if (i.status !== 'ativo') throw new RepoError('investimento_encerrado');
      if (expectedVersion !== m.version) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${m.version}`);
      this.checkInvestmentBalance(i.id, { op: 'delete', id: m.id });
      this.investmentMovements.delete(m.id);
      this.unlinkIncome([m.id]);
      this.saveOperation(key, 'excluir_movimento_investimento', payload, { contextId: i.contextId, recordId: null, commitmentId: null, goalId: i.id, movementId: m.id });
      return this.investmentResult(i.id, null);
    });
  }

  async getInvestmentPlan(contextId: string) {
    return this.read(() => {
      const p = this.canRead(contextId) ? this.investmentPlans.get(contextId) : undefined;
      return p ? { ...p } : null;
    });
  }

  /**
   * Como set_investment_plan (0036). Ordem: repetição (devolve o plano de agora); nao_encontrado (sem leitura); sem_permissao (sem
   * escrita); contexto_invalido (fora do Pessoal); valor_invalido. Sem valor, a linha sai (e a operação é gravada mesmo sem plano).
   */
  async setInvestmentPlan(key: string, contextId: string, plannedCents: Cents | null) {
    return this.write(() => {
      const action = plannedCents === null ? 'excluir_plano_investimentos' : 'definir_plano_investimentos';
      const payload = [contextId, plannedCents];
      const replayed = this.replay(key, action, payload);
      if (replayed) {
        const p = this.investmentPlans.get(replayed.contextId);
        return p ? { ...p } : null;
      }
      if (!this.canRead(contextId)) throw new RepoError('nao_encontrado');
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      if (this.space?.personalContextId !== contextId) throw new RepoError('contexto_invalido');
      if (investmentPlanError(plannedCents)) throw new RepoError('valor_invalido');
      const now = this.stamp();
      const before = this.investmentPlans.get(contextId);
      if (plannedCents === null) this.investmentPlans.delete(contextId);
      else
        this.investmentPlans.set(
          contextId,
          before
            ? { ...before, plannedMonthlyCents: plannedCents, version: before.version + 1, updatedAt: now }
            : { contextId, plannedMonthlyCents: plannedCents, version: 1, createdAt: now, updatedAt: now },
        );
      this.saveOperation(key, action, payload, { contextId, recordId: null, commitmentId: null });
      const p = this.investmentPlans.get(contextId);
      return p ? { ...p } : null;
    });
  }

  /** Na demonstração, valores de exemplo (nunca os índices reais, e nada vai à rede). */
  async getMarketIndices(_fromMonth: IsoMonth) {
    return this.read(() => exampleIndices());
  }

  /**
   * Como add_goal_movement: trava a meta (serializa o saldo), sem versão; a versão da meta não sobe. Ordem: repetição;
   * trava; meta_arquivada; tipo, valor, data e observação; saldo_da_meta_insuficiente (dia no detalhe).
   */
  async addGoalMovement(key: string, goalId: string, kind: GoalMovementKind, input: GoalMovementInput) {
    return this.write(() => {
      const norm = normalizeMovementInput(input);
      const payload = [goalId, kind, ...movementPayload(norm)];
      const replayed = this.replay(key, 'registrar_movimento_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, replayed.movementId);
      const goal = this.liveGoal(goalId);
      if (goal.status === 'arquivada') throw new RepoError('meta_arquivada');
      const code = goalMovementError(kind, norm, this.opts.today());
      if (code) throw new RepoError(code);
      this.checkMovementAccount(goal.contextId, kind, norm.accountId, null);
      this.checkGoalBalance(goalId, { op: 'add', kind, amountCents: norm.amountCents, occurredOn: norm.occurredOn });
      const m = this.newMovement(goal, kind, norm, this.stamp());
      this.saveOperation(key, 'registrar_movimento_meta', payload, {
        contextId: goal.contextId,
        recordId: null,
        commitmentId: null,
        goalId,
        movementId: m.id,
      });
      return this.goalResult(goalId, m.id);
    });
  }

  /**
   * Como update_goal_movement: o tipo nunca muda. Ordem: repetição; trava (meta, depois movimento); versão;
   * meta_arquivada; valor, data e observação; saldo_da_meta_insuficiente.
   */
  async updateGoalMovement(key: string, movementId: string, expectedVersion: number, input: GoalMovementInput) {
    return this.write(() => {
      const norm = normalizeMovementInput(input);
      // Conta ausente = manter a do movimento (o padrão do banco; o hash é o de antes da 0010); nula informada = tirar a conta.
      const keepAccount = input.accountId === undefined;
      const payload = [movementId, expectedVersion, norm.amountCents, norm.occurredOn, norm.note, ...(keepAccount ? [] : [norm.accountId])];
      const replayed = this.replay(key, 'alterar_movimento_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, replayed.movementId);
      const { goal, movement } = this.liveMovement(movementId);
      if (movement.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (goal.status === 'arquivada') throw new RepoError('meta_arquivada');
      const code = goalMovementError(movement.kind, norm, this.opts.today(), { allowInitial: true });
      if (code) throw new RepoError(code);
      const accountId = keepAccount ? movement.accountId : norm.accountId;
      this.checkMovementAccount(goal.contextId, movement.kind, accountId, movement.accountId);
      this.checkGoalBalance(goal.id, { op: 'update', id: movementId, amountCents: norm.amountCents, occurredOn: norm.occurredOn });
      const now = this.stamp();
      this.goalMovements.set(movementId, { ...movement, ...norm, accountId, version: movement.version + 1, updatedAt: now });
      this.saveOperation(key, 'alterar_movimento_meta', payload, {
        contextId: goal.contextId,
        recordId: null,
        commitmentId: null,
        goalId: goal.id,
        movementId,
      });
      return this.goalResult(goal.id, movementId);
    });
  }

  /** Como delete_goal_movement. Ordem: repetição; trava; versão; meta_arquivada; saldo_da_meta_insuficiente. */
  async deleteGoalMovement(key: string, movementId: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [movementId, expectedVersion];
      const replayed = this.replay(key, 'excluir_movimento_meta', payload);
      if (replayed) return this.goalResult(replayed.goalId!, replayed.movementId);
      const { goal, movement } = this.liveMovement(movementId);
      if (movement.version !== expectedVersion) throw new RepoError('versao_desatualizada');
      if (goal.status === 'arquivada') throw new RepoError('meta_arquivada');
      this.checkGoalBalance(goal.id, { op: 'delete', id: movementId });
      const now = this.stamp();
      this.goalMovements.set(movementId, { ...movement, version: movement.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      this.saveOperation(key, 'excluir_movimento_meta', payload, {
        contextId: goal.contextId,
        recordId: null,
        commitmentId: null,
        goalId: goal.id,
        movementId,
      });
      return this.goalResult(goal.id, movementId);
    });
  }

  // ---------------------------------------------------------------------------
  // Plano de guardar (spec7): savings_checks e set_savings_answer
  // ---------------------------------------------------------------------------

  /** Como a leitura de savings_checks (RLS: só a própria pessoa; sem leitura, nada). */
  async getSavingsCheck(contextId: string) {
    return this.read(() => (this.canRead(contextId) ? (this.savingsChecks.get(contextId) ?? null) : null));
  }

  /**
   * Como set_savings_answer (migração 0007, lida em 09/10/2026). Ordem: repetição; sem_permissao (escrita no contexto);
   * resposta_invalida; valor_invalido e valor_acima_do_limite (savingsAnswerError: 'consigo' de 100 a 999.999.999
   * centavos, as outras sem valor); versao_desatualizada (versão 0 = ainda não existe; nula, negativa ou diferente da
   * atual também; detalhe "versao_atual=N"). A resposta nova substitui a anterior, inclusive o valor. As datas vêm daqui,
   * do dia da pessoa: answeredOn = hoje e askAgainOn = hoje + 7 ('depois'), hoje + 30 ('agora_nao') ou nula ('consigo').
   * Operação sem alvo; não conta como anotação na atividade.
   */
  async setSavingsAnswer(key: string, contextId: string, expectedVersion: number, answer: SavingsAnswer, monthlyCents: Cents | null = null) {
    return this.write(() => {
      const monthly = monthlyCents ?? null;
      const payload = [contextId, expectedVersion, answer, monthly];
      const replayed = this.replay(key, 'responder_guardar', payload);
      if (replayed) return this.savingsChecks.get(replayed.contextId)!;
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const code = savingsAnswerError(answer, monthly);
      if (code) throw new RepoError(code);
      const current = this.savingsChecks.get(contextId);
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 || expectedVersion !== (current?.version ?? 0)) {
        throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current?.version ?? 0}`);
      }
      const today = this.opts.today();
      const now = this.stamp();
      const next: SavingsCheck = {
        contextId,
        answer,
        monthlyCents: monthly,
        answeredOn: today,
        askAgainOn: savingsAskAgainOn(answer, today),
        version: (current?.version ?? 0) + 1,
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
      };
      this.savingsChecks.set(contextId, next);
      this.saveOperation(key, 'responder_guardar', payload, { contextId, recordId: null, commitmentId: null });
      return next;
    });
  }

  // ---------------------------------------------------------------------------
  // "Como você conheceu o Clarevo?" (D-067, migração 0018): signup_sources e set_signup_source
  // ---------------------------------------------------------------------------

  /** Como a leitura de signup_sources (RLS: só a própria pessoa). */
  async getSignupSource() {
    return this.read(() => this.signupSource);
  }

  /**
   * Como set_signup_source. Ordem: repetição; sem_permissao (a pessoa precisa ter o Pessoal); origem_invalida (signupSourceError);
   * versao_desatualizada (versão 0 = ainda não há resposta; nula, negativa ou diferente da atual também; detalhe "versao_atual=N");
   * escrita (a primeira resposta vale 1; mudar a origem soma 1; a mesma origem não grava nada). Operação sem alvo no Pessoal, que não conta
   * como anotação na atividade.
   */
  async setSignupSource(key: string, expectedVersion: number, source: SignupSourceOption) {
    return this.write(() => {
      const payload = [source, expectedVersion];
      const replayed = this.replay(key, 'responder_origem_cadastro', payload);
      if (replayed) return this.signupSource!;
      if (!this.space) throw new RepoError('sem_permissao');
      const code = signupSourceError(source);
      if (code) throw new RepoError(code);
      const current = this.signupSource;
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 || expectedVersion !== (current?.version ?? 0)) {
        throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current?.version ?? 0}`);
      }
      const now = this.stamp();
      if (!current) this.signupSource = { source, version: 1, answeredAt: now, updatedAt: now };
      else if (current.source !== source) this.signupSource = { ...current, source, version: current.version + 1, updatedAt: now };
      this.saveOperation(key, 'responder_origem_cadastro', payload, { contextId: this.space.personalContextId, recordId: null, commitmentId: null });
      return this.signupSource!;
    });
  }

  // ---------------------------------------------------------------------------
  // WhatsApp e Telegram (D-076, D-080; migrações 0020 e 0022): my_<canal>, create_<canal>_code e unlink_<canal>. Na memória
  // (demonstração e testes) não há servidor: o código é gerado, mas nenhum canal é ligado.
  // ---------------------------------------------------------------------------

  private chatState(channel: ChatChannel): ChatLinkState {
    const code = this.chatCodes[channel];
    return { linked: false, contextId: null, linkedAt: null, codeContextId: code?.contextId ?? null, codeExpiresAt: code?.expiresAt ?? null };
  }

  async getChatLink(channel: ChatChannel) {
    return this.read(() => this.chatState(channel));
  }

  /**
   * Como create_<canal>_code. Ordem: repetição (code nulo); sem_permissao (anotar no espaço); contexto_invalido (o espaço Negócio, D-113a:
   * o WhatsApp e o Telegram não anotam no negócio); código novo no lugar do anterior do canal.
   */
  async createChatCode(channel: ChatChannel, key: string, contextId: string): Promise<ChatCode> {
    return this.write(() => {
      const payload = [contextId];
      const action = channel === 'telegram' ? 'gerar_codigo_telegram' : 'gerar_codigo_whatsapp';
      const replayed = this.replay(key, action, payload);
      if (replayed) return { code: null, contextId: replayed.contextId, expiresAt: this.chatCodes[channel]?.expiresAt ?? null };
      if (!this.space || !this.canWrite(contextId)) throw new RepoError('sem_permissao');
      if (this.biz.isBusiness(contextId)) throw new RepoError('contexto_invalido');
      let code = '';
      for (let i = 0; i < WHATSAPP_CODE_LENGTH; i++) code += WHATSAPP_CODE_ALPHABET[Math.floor(Math.random() * WHATSAPP_CODE_ALPHABET.length)];
      const expiresAt = new Date(Date.parse(this.stamp()) + WHATSAPP_CODE_MINUTES * 60_000).toISOString();
      this.chatCodes = { ...this.chatCodes, [channel]: { contextId, expiresAt } };
      this.saveOperation(key, action, payload, { contextId, recordId: null, commitmentId: null });
      return { code, contextId, expiresAt };
    });
  }

  /** Como unlink_<canal>: apaga o código pendente do canal (não há canal ligado na memória). Operação no Pessoal. */
  async unlinkChat(channel: ChatChannel, key: string): Promise<ChatLinkState> {
    return this.write(() => {
      const action = channel === 'telegram' ? 'desligar_telegram' : 'desligar_whatsapp';
      if (this.replay(key, action, [])) return this.chatState(channel);
      if (!this.space) throw new RepoError('sem_permissao');
      const { [channel]: _gone, ...rest } = this.chatCodes;
      this.chatCodes = rest;
      this.saveOperation(key, action, [], { contextId: this.space.personalContextId, recordId: null, commitmentId: null });
      return this.chatState(channel);
    });
  }

  // ---------------------------------------------------------------------------
  // Cartões de crédito (D-037): mesmas regras e mesma ordem das funções do banco (migração 0008, cards.ts)
  // ---------------------------------------------------------------------------

  /** Como a leitura de card_items (RLS): cartões vivos do contexto, por criação, com limite usado e fatura atual; sem leitura, nada. */
  async listCards(contextId: string) {
    return this.read(() =>
      [...this.cards.values()]
        .filter((c) => !c.deletedAt && c.contextId === contextId && this.canRead(c.contextId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
        .map((c) => this.cardView(c)),
    );
  }

  async getCard(id: string) {
    return this.read(() => {
      const c = this.cards.get(id);
      return c && !c.deletedAt && this.canRead(c.contextId) ? this.cardView(c) : null;
    });
  }

  async getCardEntry(id: string) {
    return this.read(() => {
      const e = this.cardEntries.get(id);
      return e && !e.deletedAt && this.canRead(e.contextId) ? stripEntry(e) : null;
    });
  }

  /** Como a leitura de receipt_items: o gasto ou a compra vivos que têm o resumo da chave; sem leitura ou resumo malformado, null. */
  async findReceipt(contextId: string, receiptKey: string) {
    return this.read((): ReceiptMatch | null => {
      if (!this.canRead(contextId) || !receiptKeyValid(receiptKey)) return null;
      for (const r of this.records.values()) {
        if (!r.deletedAt && r.contextId === contextId && r.receiptKey === receiptKey) return { recordId: r.id, cardEntryId: null, cardId: null };
      }
      for (const e of this.cardEntries.values()) {
        if (!e.deletedAt && e.contextId === contextId && e.receiptKey === receiptKey) return { recordId: null, cardEntryId: e.id, cardId: e.cardId };
      }
      return null;
    });
  }

  async listCardEntries(cardId: string) {
    return this.read(() => {
      const c = this.cards.get(cardId);
      if (!c || c.deletedAt || !this.canRead(c.contextId)) return [];
      return this.liveEntries(cardId).map(stripEntry);
    });
  }

  async listInvoiceCommitments(cardId: string) {
    return this.read(() => {
      const c = this.cards.get(cardId);
      if (!c || c.deletedAt || !this.canRead(c.contextId)) return [];
      return this.invoiceCommitments(cardId).map((x) => this.toCommitment(x));
    });
  }

  async listInvoiceItems(cardId: string) {
    return this.read(() => {
      const c = this.cards.get(cardId);
      if (!c || c.deletedAt || !this.canRead(c.contextId)) return [];
      return this.invoicesOf(c).map(invoiceItemOf);
    });
  }

  async findCardOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.cardId && isCardAction(op.action)
        ? { action: op.action, cardId: op.cardId, entryId: op.entryId, commitmentId: op.commitmentId, recordId: op.recordId }
        : null;
    });
  }

  /** Como create_card. Ordem: repetição; sem_permissao; campos (cardInputError); limite_de_cartoes. */
  async createCard(key: string, contextId: string, input: CardInput) {
    return this.write(() => {
      const norm = normalizeCardInput(input);
      const payload = [contextId, ...cardPayload(norm)];
      const replayed = this.replay(key, 'criar_cartao', payload);
      if (replayed) return this.cardResult(replayed.cardId!, null, []);
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const code = cardInputError(norm);
      if (code) throw new RepoError(code);
      if (this.activeCardCount(contextId, null) >= CARDS_ACTIVE_MAX) throw new RepoError('limite_de_cartoes');
      const now = this.stamp();
      const card: StoredCard = {
        id: this.id('cartao'),
        contextId,
        ...norm,
        status: 'ativo',
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.cards.set(card.id, card);
      this.saveOperation(key, 'criar_cartao', payload, { contextId, recordId: null, commitmentId: null, cardId: card.id });
      return this.cardResult(card.id, null, []);
    });
  }

  /**
   * Como update_card. Ordem: repetição; trava; versão; campos; dias_com_fatura_paga (mudar os dias quando, com os dias novos,
   * a fatura do período de hoje ou alguma depois dela já está paga). As contas de fatura em aberto seguem o apelido e os dias novos.
   */
  async updateCard(key: string, id: string, expectedVersion: number, input: CardInput) {
    return this.write(() => {
      const norm = normalizeCardInput(input);
      const payload = [id, expectedVersion, ...cardPayload(norm)];
      const replayed = this.replay(key, 'alterar_cartao', payload);
      if (replayed) return this.cardResult(replayed.cardId!, null, []);
      const current = this.liveCard(id);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current.version}`);
      const code = cardInputError(norm);
      if (code) throw new RepoError(code);
      if (norm.closingDay !== current.closingDay || norm.dueDay !== current.dueDay) {
        const month = invoiceMonthOf(norm, this.opts.today());
        if (this.invoiceCommitments(id).some((c) => c.status === 'quitado' && c.invoiceMonth! >= month)) throw new RepoError('dias_com_fatura_paga');
      }
      this.cards.set(id, { ...current, ...norm, version: current.version + 1, updatedAt: this.stamp() });
      this.syncInvoices(id);
      this.saveOperation(key, 'alterar_cartao', payload, { contextId: current.contextId, recordId: null, commitmentId: null, cardId: id });
      return this.cardResult(id, null, []);
    });
  }

  /** Como set_card_status. Ordem: repetição; trava; versão; situacao_invalida; limite_de_cartoes (reativar com 20 ativos). */
  async setCardStatus(key: string, id: string, expectedVersion: number, status: CardStatus) {
    return this.write(() => {
      const payload = [id, expectedVersion, status];
      const replayed = this.replay(key, 'situacao_cartao', payload);
      if (replayed) return this.cardResult(replayed.cardId!, null, []);
      const current = this.liveCard(id);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current.version}`);
      if (!CARD_STATUSES.includes(status)) throw new RepoError('situacao_invalida');
      if (current.status === 'arquivado' && status === 'ativo' && this.activeCardCount(current.contextId, id) >= CARDS_ACTIVE_MAX) {
        throw new RepoError('limite_de_cartoes');
      }
      this.cards.set(id, { ...current, status, version: current.version + 1, updatedAt: this.stamp() });
      this.saveOperation(key, 'situacao_cartao', payload, { contextId: current.contextId, recordId: null, commitmentId: null, cardId: id });
      return this.cardResult(id, null, []);
    });
  }

  /** Como delete_card: só sem lançamento nem conta de fatura vivos. Ordem: repetição; trava; versão; cartao_com_lancamentos. */
  async deleteCard(key: string, id: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_cartao', payload);
      if (replayed) return this.cardResult(replayed.cardId!, null, []);
      const current = this.liveCard(id);
      if (current.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current.version}`);
      if (this.liveEntries(id).length > 0 || this.invoiceCommitments(id).length > 0) throw new RepoError('cartao_com_lancamentos');
      const now = this.stamp();
      this.cards.set(id, { ...current, version: current.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      this.saveOperation(key, 'excluir_cartao', payload, { contextId: current.contextId, recordId: null, commitmentId: null, cardId: id });
      return this.cardResult(id, null, []);
    });
  }

  /**
   * Como add_card_purchase. Ordem: repetição; trava; cartao_arquivado; campos (cardPurchaseError); chave da nota
   * (chave_de_nota_invalida, nota_ja_anotada); limite_de_lancamentos; fatura_paga; escrita. A fatura da 1ª parcela é sempre a
   * natural (a do período que contém a data, com os dias que o cartão tem hoje) e fica fixada; se ela, ou alguma fatura das
   * parcelas, já está paga, a compra é recusada com fatura_paga (sem desvio para outra fatura).
   */
  async addCardPurchase(key: string, cardId: string, input: CardPurchaseInput) {
    return this.write(() => {
      const norm = normalizePurchaseInput(input);
      const payload = [cardId, norm.purchasedOn, norm.totalCents, norm.installments, norm.description, norm.category, ...(norm.receiptKey ? [norm.receiptKey] : [])];
      const replayed = this.replay(key, 'criar_compra_cartao', payload);
      if (replayed) return this.entryResult(replayed.cardId!, replayed.entryId!);
      const card = this.liveCard(cardId);
      if (card.status !== 'ativo') throw new RepoError('cartao_arquivado');
      const today = this.opts.today();
      const code = cardPurchaseError(norm, today, true);
      if (code) throw new RepoError(code);
      if (norm.receiptKey) {
        if (!receiptKeyValid(norm.receiptKey)) throw new RepoError('chave_de_nota_invalida');
        this.checkReceiptFree(card.contextId, norm.receiptKey);
      }
      this.checkEntryCap(cardId, norm.installments);
      const first = invoiceMonthOf(card, norm.purchasedOn);
      // Fatura natural paga (ou outra parcela em fatura paga): recusa, sem empurrar a compra para outra fatura.
      for (let k = 0; k < norm.installments; k++) if (this.invoicePaid(cardId, addMonths(first, k))) throw new RepoError('fatura_paga');
      const entry = this.newEntry(card, {
        kind: 'compra',
        description: norm.description,
        category: norm.category,
        chargeType: null,
        purchasedOn: norm.purchasedOn,
        amountCents: norm.totalCents,
        installments: norm.installments,
        invoiceMonth: first,
        sourceMonth: null,
        paymentRecordId: null,
        receiptKey: norm.receiptKey ?? null,
      });
      this.syncInvoices(cardId);
      this.saveOperation(key, 'criar_compra_cartao', payload, { contextId: card.contextId, recordId: null, commitmentId: null, cardId, entryId: entry.id });
      return this.entryResult(cardId, entry.id);
    });
  }

  /** Como add_card_charge: cartão arquivado também aceita. Ordem: repetição; trava; campos (cardChargeError); limite_de_lancamentos; fatura_paga. */
  async addCardCharge(key: string, cardId: string, input: CardChargeInput) {
    return this.write(() => {
      const payload = [cardId, input.invoiceMonth, input.chargeType, input.amountCents];
      const replayed = this.replay(key, 'criar_encargo_cartao', payload);
      if (replayed) return this.entryResult(replayed.cardId!, replayed.entryId!);
      const card = this.liveCard(cardId);
      const code = cardChargeError(input, this.opts.today(), true);
      if (code) throw new RepoError(code);
      this.checkEntryCap(cardId, 1);
      if (this.invoicePaid(cardId, input.invoiceMonth)) throw new RepoError('fatura_paga');
      const entry = this.newEntry(card, {
        kind: 'encargo',
        description: null,
        category: null,
        chargeType: input.chargeType,
        purchasedOn: null,
        amountCents: input.amountCents,
        installments: 1,
        invoiceMonth: input.invoiceMonth,
        sourceMonth: null,
        paymentRecordId: null,
        receiptKey: null,
      });
      this.syncInvoices(cardId);
      this.saveOperation(key, 'criar_encargo_cartao', payload, { contextId: card.contextId, recordId: null, commitmentId: null, cardId, entryId: entry.id });
      return this.entryResult(cardId, entry.id);
    });
  }

  /** Como add_card_refund: cartão arquivado também aceita. Ordem: repetição; trava; campos (cardRefundError); limite_de_lancamentos; fatura_paga. */
  async addCardRefund(key: string, cardId: string, input: CardRefundInput) {
    return this.write(() => {
      const norm = normalizeRefundInput(input);
      const payload = [cardId, norm.invoiceMonth, norm.amountCents, norm.description, norm.category];
      const replayed = this.replay(key, 'criar_estorno_cartao', payload);
      if (replayed) return this.entryResult(replayed.cardId!, replayed.entryId!);
      const card = this.liveCard(cardId);
      const code = cardRefundError(norm, this.opts.today(), true);
      if (code) throw new RepoError(code);
      this.checkEntryCap(cardId, 1);
      if (this.invoicePaid(cardId, norm.invoiceMonth)) throw new RepoError('fatura_paga');
      const entry = this.newEntry(card, {
        kind: 'estorno',
        description: norm.description,
        category: norm.category,
        chargeType: null,
        purchasedOn: null,
        amountCents: norm.amountCents,
        installments: 1,
        invoiceMonth: norm.invoiceMonth,
        sourceMonth: null,
        paymentRecordId: null,
        receiptKey: null,
      });
      this.syncInvoices(cardId);
      this.saveOperation(key, 'criar_estorno_cartao', payload, { contextId: card.contextId, recordId: null, commitmentId: null, cardId, entryId: entry.id });
      return this.entryResult(cardId, entry.id);
    });
  }

  /**
   * Como update_card_entry. Ordem: repetição; trava (lançamento, cartão); lancamento_automatico; tipo_invalido (o tipo é o do
   * lançamento); versão; campos como em add_* (a data da compra e a fatura de encargo e estorno só são conferidas no intervalo
   * quando mudam); fatura_paga; limite_de_lancamentos (mais parcelas). Sem mudar valor, data nem parcelas, só descrição e
   * categoria mudam, mesmo numa fatura paga.
   */
  async updateCardEntry(key: string, entryId: string, expectedVersion: number, input: CardEntryInput) {
    return this.write(() => {
      const norm = normalizeEntryInput(input);
      const payload = [entryId, expectedVersion, ...entryPayload(norm)];
      const replayed = this.replay(key, 'alterar_lancamento_cartao', payload);
      if (replayed) return this.entryResult(replayed.cardId!, replayed.entryId!);
      const { card, entry } = this.liveEntry(entryId);
      if (norm.kind !== entry.kind) throw new RepoError('tipo_invalido');
      if (entry.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${entry.version}`);
      const today = this.opts.today();
      const now = this.stamp();
      if (norm.kind === 'compra') {
        const code = cardPurchaseError(norm, today, norm.purchasedOn !== entry.purchasedOn);
        if (code) throw new RepoError(code);
        // Compra importada em andamento (D-089 B): as parcelas guardadas mais as que já passaram não passam de 48.
        if (norm.installments + (entry.installmentOffset ?? 0) > 48) throw new RepoError('parcelas_invalidas');
        const change = norm.totalCents !== entry.amountCents || norm.installments !== entry.installments || norm.purchasedOn !== entry.purchasedOn;
        if (change) {
          // Data nova: a fatura natural da data. Na compra importada em andamento (D-089 B), a primeira guardada anda tantas faturas
          // quanto a natural andou, para manter a distância que a importação deu (a parcela k em k - 1 faturas depois).
          const first =
            norm.purchasedOn === entry.purchasedOn
              ? entry.invoiceMonth
              : (entry.installmentOffset ?? 0) > 0 && entry.purchasedOn !== null
                ? addMonths(entry.invoiceMonth, monthsBetween(invoiceMonthOf(card, entry.purchasedOn), invoiceMonthOf(card, norm.purchasedOn)))
                : invoiceMonthOf(card, norm.purchasedOn);
          for (let k = 0; k < entry.installments; k++) if (this.invoicePaid(card.id, addMonths(entry.invoiceMonth, k))) throw new RepoError('fatura_paga');
          for (let k = 0; k < norm.installments; k++) if (this.invoicePaid(card.id, addMonths(first, k))) throw new RepoError('fatura_paga');
          if (norm.installments > entry.installments) this.checkEntryCap(card.id, norm.installments - entry.installments);
          this.cardEntries.set(entryId, {
            ...entry,
            description: norm.description,
            category: norm.category,
            purchasedOn: norm.purchasedOn,
            amountCents: norm.totalCents,
            installments: norm.installments,
            invoiceMonth: first,
            version: entry.version + 1,
            updatedAt: now,
          });
          this.syncInvoices(card.id);
        } else {
          this.cardEntries.set(entryId, { ...entry, description: norm.description, category: norm.category, version: entry.version + 1, updatedAt: now });
        }
      } else if (norm.kind === 'encargo') {
        const code = cardChargeError(norm, today, norm.invoiceMonth !== entry.invoiceMonth);
        if (code) throw new RepoError(code);
        if (this.invoicePaid(card.id, entry.invoiceMonth) || this.invoicePaid(card.id, norm.invoiceMonth)) throw new RepoError('fatura_paga');
        this.cardEntries.set(entryId, {
          ...entry,
          invoiceMonth: norm.invoiceMonth,
          amountCents: norm.amountCents,
          chargeType: norm.chargeType,
          version: entry.version + 1,
          updatedAt: now,
        });
        this.syncInvoices(card.id);
      } else {
        const code = cardRefundError(norm, today, norm.invoiceMonth !== entry.invoiceMonth);
        if (code) throw new RepoError(code);
        if (this.invoicePaid(card.id, entry.invoiceMonth) || this.invoicePaid(card.id, norm.invoiceMonth)) throw new RepoError('fatura_paga');
        this.cardEntries.set(entryId, {
          ...entry,
          invoiceMonth: norm.invoiceMonth,
          amountCents: norm.amountCents,
          description: norm.description,
          category: norm.category,
          version: entry.version + 1,
          updatedAt: now,
        });
        this.syncInvoices(card.id);
      }
      this.saveOperation(key, 'alterar_lancamento_cartao', payload, { contextId: card.contextId, recordId: null, commitmentId: null, cardId: card.id, entryId });
      return this.entryResult(card.id, entryId);
    });
  }

  /** Como delete_card_entry (a compra inteira). Ordem: repetição; trava; lancamento_automatico; versão; fatura_paga. */
  async deleteCardEntry(key: string, entryId: string, expectedVersion: number) {
    return this.write(() => {
      const payload = [entryId, expectedVersion];
      const replayed = this.replay(key, 'excluir_lancamento_cartao', payload);
      if (replayed) return this.entryResult(replayed.cardId!, replayed.entryId!);
      const { card, entry } = this.liveEntry(entryId);
      if (entry.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${entry.version}`);
      for (const m of entryMonths(entry)) if (this.invoicePaid(card.id, m)) throw new RepoError('fatura_paga');
      const now = this.stamp();
      this.cardEntries.set(entryId, { ...entry, version: entry.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      this.syncInvoices(card.id);
      this.saveOperation(key, 'excluir_lancamento_cartao', payload, { contextId: card.contextId, recordId: null, commitmentId: null, cardId: card.id, entryId });
      return this.entryResult(card.id, entryId);
    });
  }

  /**
   * Como pay_invoice. Ordem: repetição; trava do cartão; mes_invalido; nao_encontrado (fatura sem conta); versão;
   * compromisso_quitado; fatura_aberta (hoje até o fechamento: só se paga depois que a fatura fecha); valor_invalido; valor_acima_da_fatura; data_invalida (inválida, ou antes do menor entre 1 ano atrás e o
   * início do período da fatura); data_futura;
   * conta_invalida; fatura_seguinte_paga. Cria UM gasto sem categoria, ligado ao cartão e ao mês, na conta informada (sem ela, a
   * principal do contexto) e, no pagamento parcial, o saldo anterior na fatura seguinte.
   */
  async payInvoice(key: string, cardId: string, month: IsoMonth, expectedVersion: number, amountCents: Cents, paidOn: IsoDate, accountId: string | null = null) {
    return this.payOrLinkInvoice(key, cardId, month, expectedVersion, amountCents, paidOn, accountId, null);
  }

  /** D-107: o gasto que já existe vira o pagamento da fatura (pay_invoice com p_record_id). */
  async linkRecordToInvoice(key: string, cardId: string, month: IsoMonth, expectedVersion: number, seen: LinkableRecord) {
    return this.payOrLinkInvoice(key, cardId, month, expectedVersion, seen.amountCents, seen.occurredOn, null, seen.id);
  }

  private async payOrLinkInvoice(
    key: string,
    cardId: string,
    month: IsoMonth,
    expectedVersion: number,
    amountCents: Cents,
    paidOn: IsoDate,
    accountId: string | null,
    recordId: string | null,
  ) {
    return this.write(() => {
      const payload = [cardId, month, expectedVersion, amountCents, paidOn, ...(accountId ? [accountId] : []), ...(recordId ? ['gasto', recordId] : [])];
      const replayed = this.replay(key, 'pagar_fatura', payload);
      if (replayed) return this.paymentResult(replayed, month);
      const card = this.liveCard(cardId);
      if (typeof month !== 'string' || !isValidIsoMonth(month)) throw new RepoError('mes_invalido');
      const c = this.invoiceCommitmentOf(cardId, month);
      if (!c) throw new RepoError('nao_encontrado');
      if (c.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${c.version}`);
      if (c.status !== 'aberto') throw new RepoError('compromisso_quitado');
      const today = this.opts.today();
      // Só se paga fatura fechada: aberta (hoje até o dia do fechamento gravado na conta) ou futura é recusada.
      if (today <= c.cardClosingOn!) throw new RepoError('fatura_aberta');
      // Ligar (D-107): o gasto que já existe, com o valor, a data e a conta dele (a tela manda os que viu).
      const linked = recordId !== null ? this.liveRecord(recordId) : null;
      if (linked) {
        if (linked.contextId !== card.contextId || linked.kind !== 'despesa' || linked.receiptKey) throw new RepoError('registro_invalido');
        if (linked.commitmentId || linked.invoice) throw new RepoError('registro_ja_ligado');
        this.assertNotPaired(linked);
        if (linked.amountCents !== amountCents || linked.occurredOn !== paidOn) throw new RepoError('versao_desatualizada', undefined, 'registro');
      }
      if (!Number.isSafeInteger(amountCents) || amountCents < 1) throw new RepoError('valor_invalido');
      if (amountCents > c.amountCents) throw new RepoError('valor_acima_da_fatura');
      // Não antes do menor entre 1 ano atrás e o início do período da fatura (fatura antiga paga na data real).
      const oneYearAgo = addYearsClamped(today, -1);
      const periodStart = invoicePeriod(card, month).startOn;
      if (typeof paidOn !== 'string' || !isValidIsoDate(paidOn) || paidOn < (periodStart < oneYearAgo ? periodStart : oneYearAgo)) throw new RepoError('data_invalida');
      if (paidOn > today) throw new RepoError('data_futura');
      // Sem a conta, a principal do contexto (A9; antes, a mais antiga). O gasto ligado fica na conta dele (também arquivada).
      const account = linked
        ? this.accountsById.get(linked.accountId)
        : accountId
          ? this.liveAccounts().find((a) => a.id === accountId && a.contextId === card.contextId && a.status === 'ativa')
          : activeAccounts(this.liveAccounts().filter((a) => a.contextId === card.contextId))[0];
      if (!account) throw new RepoError('conta_invalida');
      const left = c.amountCents - amountCents;
      const next = addMonths(month, 1);
      if (left > 0 && this.invoicePaid(cardId, next)) throw new RepoError('fatura_seguinte_paga');
      const now = this.stamp();
      const record: FinancialRecord = linked
        ? withLinkedPayment({ ...linked, commitmentId: c.id, invoice: { cardId, month }, version: linked.version + 1, updatedAt: now }, true)
        : {
        id: this.id('reg'),
        contextId: card.contextId,
        accountId: account.id,
        kind: 'despesa',
        status: 'realizado',
        amountCents,
        currency: 'BRL',
        occurredOn: paidOn,
        description: invoiceRecordDescription(card.name, month, paidOn),
        category: null,
        commitmentId: c.id,
        invoice: { cardId, month },
        receiptKey: null,
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.records.set(record.id, record);
      this.bumpCommitment(c.id, { status: 'quitado', amountIsEstimate: false }, now);
      let balanceId: string | null = null;
      if (left > 0) {
        balanceId = this.newEntry(card, {
          kind: 'saldo_anterior',
          description: null,
          category: null,
          chargeType: null,
          purchasedOn: null,
          amountCents: left,
          installments: 1,
          invoiceMonth: next,
          sourceMonth: month,
          paymentRecordId: record.id,
          receiptKey: null,
        }).id;
        this.syncInvoices(cardId, month, next);
      }
      this.saveOperation(key, 'pagar_fatura', payload, { contextId: card.contextId, recordId: record.id, commitmentId: c.id, cardId, entryId: balanceId });
      return this.paymentResult(this.operations.get(key)!, month);
    });
  }

  /**
   * Como undo_invoice_payment. Ordem: repetição; trava do cartão; mes_invalido; nao_encontrado (sem conta); versão; compromisso_aberto;
   * fatura_seguinte_paga (há saldo anterior e a fatura seguinte já foi paga). Apaga o gasto, reabre a conta e apaga o saldo
   * anterior criado pelo pagamento.
   */
  async undoInvoicePayment(key: string, cardId: string, month: IsoMonth, expectedVersion: number, keepRecord = false) {
    return this.write(() => {
      const payload = keepRecord ? [cardId, month, expectedVersion, 'manter_gasto'] : [cardId, month, expectedVersion];
      const replayed = this.replay(key, 'desfazer_pagamento_fatura', payload);
      if (replayed) return this.paymentResult(replayed, month);
      const card = this.liveCard(cardId);
      if (typeof month !== 'string' || !isValidIsoMonth(month)) throw new RepoError('mes_invalido');
      const c = this.invoiceCommitmentOf(cardId, month);
      if (!c) throw new RepoError('nao_encontrado');
      if (c.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${c.version}`);
      if (c.status !== 'quitado') throw new RepoError('compromisso_aberto');
      const paid = this.livePayment(c.id);
      if (!paid) throw new Error('vinculo_inconsistente');
      const next = addMonths(month, 1);
      const balance = this.liveEntries(cardId).find((e) => e.kind === 'saldo_anterior' && e.paymentRecordId === paid.id) ?? null;
      if (balance && this.invoicePaid(cardId, next)) throw new RepoError('fatura_seguinte_paga');
      const now = this.stamp();
      if (balance) this.cardEntries.set(balance.id, { ...balance, version: balance.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
      // Desligar mantendo o gasto (D-107): ele continua em Pago; senão, exclusão lógica.
      if (keepRecord) this.records.set(paid.id, withLinkedPayment({ ...paid, commitmentId: null, invoice: null, version: paid.version + 1, updatedAt: now }, false));
      else this.records.set(paid.id, { ...paid, version: paid.version + 1, updatedAt: now, deletedAt: now });
      this.bumpCommitment(c.id, { status: 'aberto' }, now);
      this.syncInvoices(cardId, month, next);
      this.saveOperation(key, 'desfazer_pagamento_fatura', payload, {
        contextId: card.contextId,
        recordId: paid.id,
        commitmentId: c.id,
        cardId,
        entryId: balance ? balance.id : null,
      });
      return this.paymentResult(this.operations.get(key)!, month);
    });
  }

  // -------------------------------------------------------------------------
  // Importar extrato ou fatura (D-048): import_records
  // -------------------------------------------------------------------------

  async findImportOperation(key: string) {
    return this.read(() => {
      const op = this.operations.get(key);
      return op && op.action === 'importar_extrato' && op.importResult
        ? { targetId: (op.accountId ?? op.cardId)!, result: op.importResult }
        : null;
    });
  }

  async findImportedKeys(contextId: string, keys: readonly string[]) {
    return this.read(() => {
      if (!this.canRead(contextId)) return [];
      const wanted = new Set(keys);
      const found = new Set<string>();
      for (const r of this.records.values()) if (!r.deletedAt && r.contextId === contextId && r.importKey && wanted.has(r.importKey)) found.add(r.importKey);
      for (const e of this.cardEntries.values()) if (!e.deletedAt && e.contextId === contextId && e.importKey && wanted.has(e.importKey)) found.add(e.importKey);
      return [...found];
    });
  }

  /** Como import_records (ordem de checagem em RecordsRepository.importRecords). Tudo ou nada: a recusa de um item desfaz o lote (write). */
  async importRecords(key: string, contextId: string, destination: ImportDestination, targetId: string, items: readonly ImportItem[]) {
    return this.write((): ImportResult => {
      const list = Array.isArray(items) ? items : [];
      const norm = list.map((it) => ({
        importKey: it.importKey,
        kind: it.kind,
        amountCents: it.amountCents,
        occurredOn: it.occurredOn,
        description: typeof it.description === 'string' ? it.description.trim() : it.description,
        category: trimCategory(it.category),
        installment: it.installment ?? null,
      }));
      const payload = [contextId, destination, targetId, norm];
      const op = this.operations.get(key);
      if (op) {
        if (op.action !== 'importar_extrato' || op.hash !== hash(['importar_extrato', ...payload])) throw new RepoError('chave_reutilizada');
        if (!this.canRead(op.contextId)) throw new RepoError('nao_encontrado');
        return op.importResult!;
      }
      if (destination !== 'conta' && destination !== 'cartao') throw new RepoError('destino_invalido');
      if (!Array.isArray(items) || items.length < 1 || items.length > IMPORT_BATCH) throw new RepoError('itens_invalidos');
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const today = this.opts.today();
      let account: StoredAccount | undefined;
      let card: StoredCard | undefined;
      if (destination === 'conta') {
        account = this.accountsById.get(targetId);
        if (!account || account.deletedAt || account.contextId !== contextId || account.status !== 'ativa') throw new RepoError('conta_invalida');
      } else {
        card = this.liveCard(targetId);
        if (card.contextId !== contextId) throw new RepoError('nao_encontrado');
        if (card.status !== 'ativo') throw new RepoError('cartao_arquivado');
      }
      let live = card ? this.liveEntries(card.id).reduce((acc, e) => acc + e.installments, 0) : 0;
      let created = 0;
      let skipped = 0;
      norm.forEach((it, index) => {
        try {
          if (typeof it !== 'object' || it === null) throw new RepoError('itens_invalidos');
          if (typeof it.importKey !== 'string' || !/^[0-9a-f]{64}$/.test(it.importKey)) throw new RepoError('chave_de_importacao_invalida');
          const exists =
            destination === 'conta'
              ? [...this.records.values()].some((r) => !r.deletedAt && r.contextId === contextId && r.importKey === it.importKey)
              : [...this.cardEntries.values()].some((e) => !e.deletedAt && e.contextId === contextId && e.importKey === it.importKey);
          if (exists) {
            skipped += 1;
            return;
          }
          const kinds = destination === 'conta' ? ['despesa', 'receita'] : ['compra', 'estorno'];
          if (!kinds.includes(it.kind)) throw new RepoError('tipo_invalido');
          const now = this.stamp();
          if (account) {
            this.validate(contextId, it.kind as RecordKind, { accountId: account.id, amountCents: it.amountCents, occurredOn: it.occurredOn, description: it.description, category: it.category });
            const record: StoredRecord = {
              id: this.id('reg'),
              contextId,
              accountId: account.id,
              kind: it.kind as RecordKind,
              status: 'realizado',
              amountCents: it.amountCents,
              currency: 'BRL',
              occurredOn: it.occurredOn,
              description: it.description,
              category: it.category,
              commitmentId: null,
              invoice: null,
              receiptKey: null,
              createdBy: this.opts.actorId,
              version: 1,
              createdAt: now,
              updatedAt: now,
              importKey: it.importKey,
            };
            this.records.set(record.id, record);
          } else {
            const c = card!;
            let month: IsoMonth;
            let remaining = 1;
            let offset = 0;
            if (it.kind === 'compra') {
              // Parcela escrita na linha (D-089 B): entram esta e as que faltam, com a numeração da fatura (deslocamento).
              const mark = it.installment ?? null;
              if (mark !== null) {
                const n = mark.count;
                const k = mark.number;
                if (!Number.isInteger(n) || !Number.isInteger(k) || n < 2 || n > 48 || k < 1 || k > n) throw new RepoError('parcelas_invalidas');
                remaining = n - k + 1;
                offset = k - 1;
              }
              const code = cardPurchaseError(
                { purchasedOn: it.occurredOn, totalCents: it.amountCents * remaining, installments: remaining, description: it.description, category: it.category },
                today,
                true,
              );
              if (code) throw new RepoError(code);
              const natural = invoiceMonthOf(c, it.occurredOn);
              month = mark ? installmentInvoiceMonth(natural, mark, invoiceMonthOf(c, today)) : natural;
            } else {
              // Estorno: valor, descrição e categoria; depois o dia (a fatura é a da data) e a faixa de 48 meses da fatura.
              const text = cardRefundError({ amountCents: it.amountCents, description: it.description, category: it.category, invoiceMonth: monthOf(today) }, today, false);
              if (text) throw new RepoError(text);
              if (typeof it.occurredOn !== 'string' || !isValidIsoDate(it.occurredOn)) throw new RepoError('data_invalida');
              if (it.occurredOn > today) throw new RepoError('data_futura');
              month = invoiceMonthOf(c, it.occurredOn);
              const range = cardRefundError({ amountCents: it.amountCents, description: it.description, category: it.category, invoiceMonth: month }, today, true);
              if (range) throw new RepoError(range);
            }
            if (live + remaining > CARD_ENTRIES_MAX) throw new RepoError('limite_de_lancamentos');
            for (let j = 0; j < remaining; j++) if (this.invoicePaid(c.id, addMonths(month, j))) throw new RepoError('fatura_paga');
            const entry = this.newEntry(c, {
              kind: it.kind as 'compra' | 'estorno',
              description: it.description,
              category: it.category,
              chargeType: null,
              purchasedOn: it.kind === 'compra' ? it.occurredOn : null,
              amountCents: it.amountCents * remaining,
              installments: remaining,
              ...(offset > 0 ? { installmentOffset: offset } : {}),
              invoiceMonth: month,
              sourceMonth: null,
              paymentRecordId: null,
              receiptKey: null,
            });
            this.cardEntries.set(entry.id, { ...entry, importKey: it.importKey });
            live += remaining;
          }
          created += 1;
        } catch (e) {
          if (e instanceof RepoError) throw new RepoError(e.code, e.message === e.code ? undefined : e.message, `item=${index + 1}`);
          throw e;
        }
      });
      if (card && created > 0) this.syncInvoices(card.id);
      const result: ImportResult = { created, skipped };
      this.saveOperation(key, 'importar_extrato', payload, {
        contextId,
        recordId: null,
        commitmentId: null,
        ...(account ? { accountId: account.id } : { cardId: card!.id }),
        importResult: result,
      });
      return result;
    });
  }

  /** Cartão vivo: sem leitura ou excluído, não revela a existência; sem escrita, sem_permissao. */
  private liveCard(id: string) {
    const c = this.cards.get(id);
    if (!c || c.deletedAt || !this.canRead(c.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(c.contextId)) throw new RepoError('sem_permissao');
    return c;
  }

  /** Trava do lançamento e depois do cartão; saldo anterior e estorno automático não se alteram (lancamento_automatico). */
  private liveEntry(id: string) {
    const e = this.cardEntries.get(id);
    if (!e || e.deletedAt || !this.canRead(e.contextId)) throw new RepoError('nao_encontrado');
    const card = this.liveCard(e.cardId);
    if (e.kind === 'saldo_anterior' || (e.kind === 'estorno' && e.sourceMonth !== null)) throw new RepoError('lancamento_automatico');
    return { card, entry: e };
  }

  private activeCardCount(contextId: string, exceptId: string | null) {
    return [...this.cards.values()].filter((c) => !c.deletedAt && c.contextId === contextId && c.status === 'ativo' && c.id !== exceptId).length;
  }

  private liveEntries(cardId: string): StoredCardEntry[] {
    return [...this.cardEntries.values()]
      .filter((e) => e.cardId === cardId && !e.deletedAt)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  }

  /** Até 5.000 lançamentos vivos por cartão (cada parcela conta como um). */
  private checkEntryCap(cardId: string, adding: number) {
    const count = this.liveEntries(cardId).reduce((acc, e) => acc + e.installments, 0);
    if (count + adding > CARD_ENTRIES_MAX) throw new RepoError('limite_de_lancamentos');
  }

  private newEntry(card: StoredCard, fields: Omit<CardEntry, 'id' | 'contextId' | 'cardId' | 'createdBy' | 'version' | 'createdAt' | 'updatedAt'>) {
    const now = this.stamp();
    const entry: StoredCardEntry = {
      id: this.id('lanc'),
      contextId: card.contextId,
      cardId: card.id,
      ...fields,
      createdBy: this.opts.actorId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.cardEntries.set(entry.id, entry);
    return entry;
  }

  /** Contas de fatura vivas do cartão, por mês da fatura. */
  private invoiceCommitments(cardId: string): StoredCommitment[] {
    return [...this.commitments.values()]
      .filter((c) => c.invoiceCardId === cardId && !c.deletedAt)
      .sort((a, b) => a.invoiceMonth!.localeCompare(b.invoiceMonth!) || a.id.localeCompare(b.id));
  }

  private invoiceCommitmentOf(cardId: string, month: IsoMonth) {
    return this.invoiceCommitments(cardId).find((c) => c.invoiceMonth === month);
  }

  /** Fatura paga ou paga em parte: a conta viva do cartão e mês está quitada (clarevo_invoice_paid). */
  private invoicePaid(cardId: string, month: IsoMonth): boolean {
    return this.invoiceCommitmentOf(cardId, month)?.status === 'quitado';
  }

  /** Faturas do cartão com os lançamentos e as contas vivas de agora (cards.ts, buildInvoices). */
  private invoicesOf(card: StoredCard): Invoice[] {
    return buildInvoices(
      card,
      this.liveEntries(card.id),
      this.invoiceCommitments(card.id).map((c) => this.toCommitment(c)),
      this.opts.today(),
    );
  }

  /**
   * Como clarevo_sync_card, na mesma transação de cada escrita: do mês `from` ao `to` (padrão: do primeiro ao último mês com
   * lançamento ou conta), em ordem crescente: (1) o total da fatura; total maior que zero: a conta existe e acompanha o total, o
   * vencimento, o fechamento, o apelido e a marca "estimado" (hoje até o fechamento); total zero ou negativo: a conta é
   * excluída; conta paga não muda (total diferente do pago: fatura_paga); (2) total negativo: o crédito vira UM estorno
   * automático na fatura seguinte (criado, ajustado ou excluído; fatura_seguinte_paga se ela já foi paga), e a rodada segue até
   * ela. A rodada começa na fatura negativa mais antiga e o crédito só é levado adiante enquanto houver, na fatura seguinte ou
   * depois dela, um lançamento comum para recebê-lo (senão ele fica parado na própria fatura, sem encadeamento infinito).
   */
  private syncInvoices(cardId: string, from?: IsoMonth, to?: IsoMonth) {
    const card = this.cards.get(cardId)!;
    const today = this.opts.today();
    const entries = this.liveEntries(cardId);
    const totals = monthTotalsOf(entries);
    const bills = new Map<IsoMonth, StoredCommitment>(this.invoiceCommitments(cardId).map((c) => [c.invoiceMonth!, c]));
    const autos = new Map<IsoMonth, StoredCardEntry>();
    for (const e of entries) if (e.kind === 'estorno' && e.sourceMonth !== null) autos.set(e.sourceMonth, e);
    const months = [...new Set([...totals.keys(), ...bills.keys()])].sort();
    let start = from ?? months[0];
    let last = to ?? months[months.length - 1];
    if (start === undefined || last === undefined) return;
    // A rodada começa na fatura negativa mais antiga (um lançamento novo mais adiante recebe o crédito que estava parado e a
    // exclusão do último lançamento comum desfaz o encadeamento).
    for (const [m, t] of totals) if (t < 0 && m < start) start = m;
    // O crédito só é levado adiante enquanto houver, na fatura seguinte ou depois dela, um lançamento comum para recebê-lo.
    const lastRegular = lastRegularMonthOf(entries);
    const now = this.stamp();
    const description = invoiceCommitmentDescription(card.name);
    let guard = 0;
    for (let m = start; m <= last; m = addMonths(m, 1)) {
      guard += 1;
      if (guard > 700) throw new Error('fatura_inconsistente');
      const next = addMonths(m, 1);
      const total = totals.get(m) ?? 0;
      const c = bills.get(m);
      if (c && c.status === 'quitado') {
        if (total !== c.amountCents) throw new RepoError('fatura_paga');
      } else {
        const dueOn = invoiceDueOn(card, m);
        const closingOn = invoiceClosingOn(card, m);
        const estimate = today <= closingOn;
        if (total > MAX_RECORD_CENTS) throw new RepoError('valor_acima_do_limite');
        if (total > 0) {
          if (!c) {
            const bill: StoredCommitment = {
              id: this.id('cp'),
              contextId: card.contextId,
              description,
              amountCents: total,
              currency: 'BRL',
              dueOn,
              category: null,
              status: 'aberto',
              seriesId: null,
              occurrenceNumber: null,
              seriesOverride: false,
              seriesSkipped: false,
              amountIsEstimate: estimate,
              invoiceCardId: cardId,
              invoiceMonth: m,
              cardClosingOn: closingOn,
              createdBy: card.createdBy,
              version: 1,
              createdAt: now,
              updatedAt: now,
            };
            this.commitments.set(bill.id, bill);
            bills.set(m, bill);
          } else if (
            c.amountCents !== total ||
            c.dueOn !== dueOn ||
            c.description !== description ||
            c.cardClosingOn !== closingOn
          ) {
            this.bumpCommitment(c.id, { amountCents: total, dueOn, description, amountIsEstimate: estimate, cardClosingOn: closingOn }, now);
            bills.set(m, this.commitments.get(c.id)!);
          }
        } else if (c) {
          this.bumpCommitment(c.id, { deletedAt: now }, now);
          bills.delete(m);
        }
      }
      // Crédito levado à fatura seguinte.
      const credit = lastRegular !== null && next <= lastRegular ? Math.max(0, -total) : 0;
      const auto = autos.get(m);
      let changed = false;
      if (credit > 0) {
        if (!auto) {
          if (this.invoicePaid(cardId, next)) throw new RepoError('fatura_seguinte_paga');
          const created = this.newEntry(card, {
            kind: 'estorno',
            description: null,
            category: null,
            chargeType: null,
            purchasedOn: null,
            amountCents: credit,
            installments: 1,
            invoiceMonth: next,
            sourceMonth: m,
            paymentRecordId: null,
            receiptKey: null,
          });
          autos.set(m, created);
          totals.set(next, (totals.get(next) ?? 0) - credit);
          changed = true;
        } else if (auto.amountCents !== credit) {
          if (this.invoicePaid(cardId, next)) throw new RepoError('fatura_seguinte_paga');
          const updated = { ...auto, amountCents: credit, version: auto.version + 1, updatedAt: now };
          this.cardEntries.set(auto.id, updated);
          autos.set(m, updated);
          totals.set(next, (totals.get(next) ?? 0) + auto.amountCents - credit);
          changed = true;
        }
      } else if (auto) {
        if (this.invoicePaid(cardId, next)) throw new RepoError('fatura_seguinte_paga');
        this.cardEntries.set(auto.id, { ...auto, version: auto.version + 1, updatedAt: now, deletedAt: now, deletedBy: this.opts.actorId });
        autos.delete(m);
        totals.set(next, (totals.get(next) ?? 0) + auto.amountCents);
        changed = true;
      }
      if (changed && next > last) last = next;
    }
  }

  /** Chave da nota já anotada neste contexto (gasto ou compra no cartão vivos): nota_ja_anotada, detalhe registro=<id> ou compra=<id>. */
  private checkReceiptFree(contextId: string, key: string) {
    for (const r of this.records.values()) {
      if (!r.deletedAt && r.contextId === contextId && r.receiptKey === key) throw new RepoError('nota_ja_anotada', undefined, `registro=${r.id}`);
    }
    for (const e of this.cardEntries.values()) {
      if (!e.deletedAt && e.contextId === contextId && e.receiptKey === key) throw new RepoError('nota_ja_anotada', undefined, `compra=${e.id}`);
    }
  }

  /** O cartão como card_items: com o limite usado (faturas ainda não pagas, nunca negativo) e a fatura que recebe uma compra de hoje. */
  private cardView(c: StoredCard, invoices: readonly Invoice[] = this.invoicesOf(c)): Card {
    const month = invoiceMonthOf(c, this.opts.today());
    const { deletedAt: _deleted, deletedBy: _by, ...rest } = c;
    return {
      ...rest,
      usedCents: cardLimitUsed(invoices),
      currentMonth: month,
      currentClosingOn: invoiceClosingOn(c, month),
      currentDueOn: invoiceDueOn(c, month),
    };
  }

  /** O cartão no estado atual (inclusive excluído), o lançamento envolvido, as faturas envolvidas que ainda existem e as contas de fatura vivas. */
  private cardResult(cardId: string, entryId: string | null, months: readonly IsoMonth[]): CardWrite {
    const card = this.cards.get(cardId)!;
    const e = entryId ? this.cardEntries.get(entryId) : undefined;
    const invoices = this.invoicesOf(card);
    return {
      card: this.cardView(card, invoices),
      entry: e ? stripEntry(e) : null,
      invoices: invoices.filter((i) => months.includes(i.month)).map(invoiceItemOf),
      commitments: this.invoiceCommitments(cardId).map((c) => this.toCommitment(c)),
    };
  }

  private entryResult(cardId: string, entryId: string): CardWrite {
    return this.cardResult(cardId, entryId, entryMonths(this.cardEntries.get(entryId)!));
  }

  private paymentResult(op: Operation, month: IsoMonth): InvoicePaymentWrite {
    const record = this.records.get(op.recordId!)!;
    return {
      ...this.cardResult(op.cardId!, op.entryId, [month, addMonths(month, 1)]),
      commitment: this.toCommitment(this.commitments.get(op.commitmentId!)!),
      record: strip(record),
    };
  }

  /**
   * Cartões e lançamentos (no banco: restrições de coluna e índices únicos). Lança Error('cartao_inconsistente').
   * Cartão: apelido, final, dias e limite como cardInputError; no máximo 20 ativos por contexto. Lançamento: forma de cada tipo
   * (card_entries_forma); no máximo um saldo anterior e um estorno automático vivos por fatura de origem; origem sempre o mês
   * anterior; lançamento vivo só em cartão vivo.
   */
  private checkCardInvariants() {
    const fail = () => {
      throw new Error('cartao_inconsistente');
    };
    const active = new Map<string, number>();
    for (const c of this.cards.values()) {
      if (cardInputError(c) !== null || !CARD_STATUSES.includes(c.status) || !Number.isSafeInteger(c.version) || c.version < 1) fail();
      if (!c.deletedAt && c.status === 'ativo') {
        const n = (active.get(c.contextId) ?? 0) + 1;
        if (n > CARDS_ACTIVE_MAX) fail();
        active.set(c.contextId, n);
      }
    }
    const carried = new Set<string>();
    const text = (v: string | null, max: number) => v !== null && v === v.trim() && [...v].length >= 1 && [...v].length <= max;
    for (const e of this.cardEntries.values()) {
      const card = this.cards.get(e.cardId);
      if (!card || card.contextId !== e.contextId) fail();
      const common =
        Number.isSafeInteger(e.amountCents) &&
        e.amountCents >= 1 &&
        e.amountCents <= MAX_RECORD_CENTS &&
        isValidIsoMonth(e.invoiceMonth) &&
        (e.category === null || text(e.category, 40)) &&
        (e.receiptKey === null || receiptKeyValid(e.receiptKey)) &&
        e.version >= 1;
      const origin = e.sourceMonth !== null && isValidIsoMonth(e.sourceMonth) && addMonths(e.sourceMonth, 1) === e.invoiceMonth;
      let kindOk: boolean;
      switch (e.kind) {
        case 'compra':
          kindOk =
            text(e.description, 80) &&
            e.chargeType === null &&
            e.sourceMonth === null &&
            e.paymentRecordId === null &&
            e.purchasedOn !== null &&
            isValidIsoDate(e.purchasedOn) &&
            Number.isSafeInteger(e.installments) &&
            e.installments >= 1 &&
            e.installments <= CARD_INSTALLMENTS_MAX &&
            e.amountCents >= e.installments;
          break;
        case 'encargo':
          kindOk =
            e.description === null &&
            e.category === null &&
            e.chargeType !== null &&
            CARD_CHARGE_TYPES.includes(e.chargeType) &&
            e.purchasedOn === null &&
            e.installments === 1 &&
            e.sourceMonth === null &&
            e.paymentRecordId === null &&
            e.receiptKey === null;
          break;
        case 'estorno':
          kindOk =
            e.chargeType === null &&
            e.purchasedOn === null &&
            e.installments === 1 &&
            e.paymentRecordId === null &&
            e.receiptKey === null &&
            (e.sourceMonth === null ? text(e.description, 80) : origin && e.description === null && e.category === null);
          break;
        case 'saldo_anterior':
          kindOk =
            origin &&
            e.paymentRecordId !== null &&
            e.description === null &&
            e.category === null &&
            e.chargeType === null &&
            e.purchasedOn === null &&
            e.installments === 1 &&
            e.receiptKey === null;
          break;
        default:
          kindOk = false;
      }
      if (!kindOk || !common) fail();
      if (e.deletedAt) continue;
      if (card!.deletedAt) fail(); // lançamento vivo sempre tem cartão vivo
      if (e.sourceMonth !== null) {
        const k = `${e.cardId}|${e.kind}|${e.sourceMonth}`;
        if (carried.has(k)) fail(); // no máximo um saldo anterior e um estorno automático vivos por fatura de origem
        carried.add(k);
      }
    }
  }

  /**
   * Faturas (no banco: C1, C3 e C4 conferidas no fim da transação): para cada cartão vivo, a conta da fatura existe quando o total
   * é maior que zero, tem o valor do total (em aberto: vencimento, fechamento e apelido atuais), é única por fatura e não existe
   * com total zero ou negativo; conta paga tem 1 gasto vivo com o mesmo vínculo e valor de R$ 0,01 até o total; o saldo anterior
   * existe se e somente se o pagamento foi parcial, com a diferença; o estorno automático de uma fatura é o crédito da anterior.
   * Lança Error('fatura_inconsistente').
   */
  private checkInvoiceInvariants() {
    const fail = () => {
      throw new Error('fatura_inconsistente');
    };
    for (const c of this.commitments.values()) {
      if (!c.invoiceCardId) continue;
      if (c.invoiceMonth === null || c.cardClosingOn === null || c.seriesId !== null) fail();
      const card = this.cards.get(c.invoiceCardId);
      if (!card || card.contextId !== c.contextId || (!c.deletedAt && card.deletedAt)) fail();
    }
    for (const r of this.records.values()) {
      if (!r.invoice) continue;
      const c = r.commitmentId ? this.commitments.get(r.commitmentId) : undefined;
      if (!c || c.invoiceCardId !== r.invoice.cardId || c.invoiceMonth !== r.invoice.month || r.kind !== 'despesa') return fail();
      // Saldo anterior vivo depende de um gasto de pagamento vivo.
      const balances = [...this.cardEntries.values()].filter((e) => e.paymentRecordId === r.id && !e.deletedAt);
      if (r.deletedAt) {
        if (balances.length > 0) fail();
        continue;
      }
      if (r.amountCents > c.amountCents) fail();
      if (r.amountCents === c.amountCents) {
        if (balances.length !== 0) fail();
      } else if (balances.length !== 1 || balances[0]!.amountCents !== c.amountCents - r.amountCents || balances[0]!.sourceMonth !== r.invoice.month) {
        fail();
      }
    }
    for (const card of this.cards.values()) {
      if (card.deletedAt) continue;
      const live = this.invoiceCommitments(card.id);
      if (new Set(live.map((c) => c.invoiceMonth)).size !== live.length) fail();
      const entries = this.liveEntries(card.id);
      const totals = monthTotalsOf(entries);
      const lastRegular = lastRegularMonthOf(entries);
      const autoSum = new Map<IsoMonth, Cents>();
      for (const e of entries) if (e.kind === 'estorno' && e.sourceMonth !== null) autoSum.set(e.invoiceMonth, (autoSum.get(e.invoiceMonth) ?? 0) + e.amountCents);
      const months = new Set<IsoMonth>([...totals.keys(), ...live.map((c) => c.invoiceMonth!)]);
      for (const m of [...months]) months.add(addMonths(m, 1));
      const bills = new Map(live.map((c) => [c.invoiceMonth!, c]));
      for (const m of months) {
        const total = totals.get(m) ?? 0;
        const c = bills.get(m);
        if (c) {
          if (c.amountCents !== total) fail();
          if (c.status === 'aberto') {
            if (c.dueOn !== invoiceDueOn(card, m) || c.cardClosingOn !== invoiceClosingOn(card, m) || c.description !== invoiceCommitmentDescription(card.name)) fail();
          } else if (!this.livePayment(c.id)?.invoice) {
            fail();
          }
        } else if (total > 0) {
          fail();
        }
        const expected = lastRegular !== null && m <= lastRegular ? Math.max(0, -(totals.get(addMonths(m, -1)) ?? 0)) : 0;
        if ((autoSum.get(m) ?? 0) !== expected) fail();
      }
    }
  }

  /** C6: a chave da nota é única por contexto entre gastos e compras no cartão vivos. Lança Error('nota_inconsistente'). */
  private checkReceiptInvariants() {
    const seen = new Set<string>();
    const add = (contextId: string, key: string | null) => {
      if (key === null) return;
      const k = `${contextId}|${key}`;
      if (!receiptKeyValid(key) || seen.has(k)) throw new Error('nota_inconsistente');
      seen.add(k);
    };
    for (const r of this.records.values()) {
      if (r.receiptKey !== null && (r.kind !== 'despesa' || r.invoice !== null)) throw new Error('nota_inconsistente');
      if (!r.deletedAt) add(r.contextId, r.receiptKey);
    }
    for (const e of this.cardEntries.values()) if (!e.deletedAt) add(e.contextId, e.receiptKey);
  }

  /** Outra reserva viva e não arquivada no contexto (G6)? */
  private otherReserve(contextId: string, exceptId: string | null) {
    return [...this.goals.values()].some(
      (g) => !g.deletedAt && g.contextId === contextId && g.goalType === 'emergencia' && g.status !== 'arquivada' && g.id !== exceptId,
    );
  }

  /** Como clarevo_goal_negative_day antes de gravar: dia negativo → saldo_da_meta_insuficiente, com o dia no detalhe. */
  private checkGoalBalance(goalId: string, change: GoalMovementChange) {
    const day = firstNegativeDay(this.liveGoalMovements(goalId), change);
    if (day) throw new RepoError('saldo_da_meta_insuficiente', undefined, `dia=${day}`);
  }

  /**
   * A conta de um aporte ou resgate (D-043), como no banco: só nesses tipos (campo_nao_se_aplica nos outros); ativa, não excluída
   * e do mesmo contexto (conta_invalida), conferida só quando muda (keepAccountId é a que o movimento já tem).
   */
  private checkMovementAccount(contextId: string, kind: GoalMovementKind, accountId: string | null, keepAccountId: string | null) {
    if (accountId === null) return;
    if (kind !== 'aporte' && kind !== 'resgate') throw new RepoError('campo_nao_se_aplica');
    if (accountId === keepAccountId) return;
    const acc = this.accountsById.get(accountId);
    if (!acc || acc.deletedAt || acc.contextId !== contextId || acc.status !== 'ativa') throw new RepoError('conta_invalida');
  }

  private newMovement(goal: StoredGoal, kind: GoalMovementKind, input: GoalMovementInput, now: string): StoredGoalMovement {
    const m: StoredGoalMovement = {
      id: this.id('mov'),
      goalId: goal.id,
      contextId: goal.contextId,
      kind,
      amountCents: input.amountCents,
      occurredOn: input.occurredOn,
      note: input.note,
      accountId: input.accountId ?? null,
      createdBy: this.opts.actorId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.goalMovements.set(m.id, m);
    return m;
  }

  private liveGoalMovements(goalId: string): StoredGoalMovement[] {
    return [...this.goalMovements.values()].filter((m) => m.goalId === goalId && !m.deletedAt);
  }

  /** Como a trava da meta: sem leitura ou excluída, não revela a existência; sem escrita, sem_permissao. */
  private liveGoal(id: string) {
    const g = this.goals.get(id);
    if (!g || g.deletedAt || !this.canRead(g.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(g.contextId)) throw new RepoError('sem_permissao');
    return g;
  }

  /** Trava da meta e depois do movimento (G4: movimento vivo sempre tem meta viva). */
  private liveMovement(id: string) {
    const m = this.goalMovements.get(id);
    if (!m || m.deletedAt || !this.canRead(m.contextId)) throw new RepoError('nao_encontrado');
    const goal = this.liveGoal(m.goalId);
    return { goal, movement: m };
  }

  /** Meta com os totais de goal_items (movimentos vivos), inclusive excluída (resultado de delete_goal e repetições). */
  private toGoal(g: StoredGoal): Goal {
    const { deletedAt: _deleted, deletedBy: _by, ...rest } = g;
    const c = goalComposition(this.liveGoalMovements(g.id));
    // Como goal_items (0037): com 'investimentos', o valor guardado é a soma do valor de hoje dos investimentos ativos ligados.
    if (g.valueSource === 'investimentos') {
      const linked = [...this.investments.values()].filter((i) => i.goalId === g.id && i.status === 'ativo' && i.contextId === g.contextId);
      return { ...rest, ...c, savedCents: linked.reduce((s, i) => s + this.toInvestment(i).valueCents, 0) };
    }
    return { ...rest, ...c };
  }

  private goalResult(goalId: string, movementId: string | null): GoalWrite {
    const m = movementId ? this.goalMovements.get(movementId) : undefined;
    return { goal: this.toGoal(this.goals.get(goalId)!), movement: m ? stripMovement(m) : null };
  }

  /**
   * G1 a G6 e as restrições de coluna de goals e goal_movements (no banco: checks, índices únicos parciais, FK composta e
   * o gatilho adiado do saldo). Lança Error('meta_inconsistente').
   */
  private checkGoalInvariants() {
    const fail = () => {
      throw new Error('meta_inconsistente');
    };
    const reserves = new Set<string>();
    for (const g of this.goals.values()) {
      if (
        !GOAL_TYPES.includes(g.goalType) ||
        !GOAL_STATUSES.includes(g.status) ||
        g.name !== g.name.trim() ||
        [...g.name].length < 1 ||
        [...g.name].length > GOAL_NAME_MAX ||
        !Number.isSafeInteger(g.targetCents) ||
        g.targetCents < 1 ||
        g.targetCents > MAX_RECORD_CENTS ||
        (g.targetMonth !== null && !isValidIsoMonth(g.targetMonth)) ||
        (g.plannedMonthlyCents !== null && (!Number.isSafeInteger(g.plannedMonthlyCents) || g.plannedMonthlyCents < 1 || g.plannedMonthlyCents > MAX_RECORD_CENTS)) ||
        g.version < 1
      ) {
        fail();
      }
      const isReserve = g.goalType === 'emergencia';
      const hasBase = g.essentialBaseCents !== null && g.essentialMonths !== null && g.essentialBaseSource !== null;
      if (isReserve !== hasBase) fail();
      if (
        isReserve &&
        (g.essentialBaseCents! < 1 ||
          g.essentialBaseCents! > MAX_RECORD_CENTS ||
          g.essentialMonths! < RESERVE_MONTHS_MIN ||
          g.essentialMonths! > RESERVE_MONTHS_MAX ||
          !ESSENTIAL_BASE_SOURCES.includes(g.essentialBaseSource!) ||
          (g.essentialBaseSource === MINIMUM_RESERVE_SOURCE && g.essentialMonths !== 1) ||
          g.targetCents !== g.essentialBaseCents! * g.essentialMonths!)
      ) {
        fail();
      }
      // G6: no máximo uma reserva viva e não arquivada por contexto.
      if (isReserve && !g.deletedAt && g.status !== 'arquivada') {
        if (reserves.has(g.contextId)) fail();
        reserves.add(g.contextId);
      }
    }
    const initials = new Set<string>();
    for (const m of this.goalMovements.values()) {
      const g = this.goals.get(m.goalId);
      // G2: meta e movimento no mesmo contexto (FK composta).
      if (!g || g.contextId !== m.contextId) fail();
      if (
        !GOAL_MOVEMENT_KINDS.includes(m.kind) ||
        !Number.isSafeInteger(m.amountCents) ||
        m.amountCents < 1 ||
        m.amountCents > MAX_RECORD_CENTS ||
        !isValidIsoDate(m.occurredOn) ||
        (m.note !== null && (m.note !== m.note.trim() || [...m.note].length < 1 || [...m.note].length > GOAL_NOTE_MAX)) ||
        m.version < 1
      ) {
        fail();
      }
      if (m.deletedAt) continue;
      // G4: meta excluída não tem movimento vivo.
      if (g!.deletedAt) fail();
      // No máximo um "já guardado ao criar" vivo por meta.
      if (m.kind === 'saldo_inicial') {
        if (initials.has(m.goalId)) fail();
        initials.add(m.goalId);
      }
    }
    // G1: o guardado ao fim de cada dia nunca fica negativo.
    for (const g of this.goals.values()) {
      if (!g.deletedAt && firstNegativeDay(this.liveGoalMovements(g.id)) !== null) fail();
    }
  }

  /**
   * Invariantes do vínculo (no banco: restrição adiada, FK composta e checagem de tipo).
   * I1: conta paga, não excluída, com exatamente 1 gasto vivo vinculado, ou em aberto com 0.
   * I2: o gasto vinculado é despesa do mesmo contexto. Lança Error('vinculo_inconsistente').
   * S1, S2, S4, S5, S6, S8, S9 e S10 das séries (S3 e S7 comparam com o estado anterior em checkTransitions).
   * Lança Error('serie_inconsistente').
   */
  checkInvariants() {
    const live = new Map<string, number>();
    for (const r of this.records.values()) {
      if (!r.commitmentId) continue;
      const c = this.commitments.get(r.commitmentId);
      if (!c || r.kind !== 'despesa' || r.contextId !== c.contextId) throw new Error('vinculo_inconsistente');
      if (!r.deletedAt) live.set(c.id, (live.get(c.id) ?? 0) + 1);
    }
    for (const c of this.commitments.values()) {
      const n = live.get(c.id) ?? 0;
      if (!((c.status === 'quitado' && !c.deletedAt && n === 1) || (c.status === 'aberto' && n === 0))) {
        throw new Error('vinculo_inconsistente');
      }
    }
    this.checkSeriesInvariants();
    this.checkReferenceInvariants();
    this.checkBudgetInvariants();
    this.checkGoalInvariants();
    this.checkSavingsInvariants();
    this.checkAccountInvariants();
    this.checkCardInvariants();
    this.checkInvoiceInvariants();
    this.checkReceiptInvariants();
    this.checkImportInvariants();
    this.checkReceivableInvariants();
  }

  /**
   * A receber (D-122, como o índice financial_records_receivable_id_vivo e as restrições da 0045): a entrada ligada é uma entrada do mesmo
   * espaço, sem marcas fora do negócio; um "a receber" recebido tem uma entrada viva ligada (a deste repositório), e um em aberto, nenhuma.
   * Lança Error('a_receber_inconsistente').
   */
  private checkReceivableInvariants() {
    const live = new Map<string, number>();
    for (const r of this.records.values()) {
      if ((r.hasInvoice != null || r.payerKind != null) && (r.kind !== 'receita' || !this.biz.isBusiness(r.contextId))) throw new Error('a_receber_inconsistente');
      if (!r.receivableId) continue;
      const v = this.receivables.get(r.receivableId);
      if (r.kind !== 'receita' || (v && v.contextId !== r.contextId)) throw new Error('a_receber_inconsistente');
      if (!r.deletedAt && v) live.set(v.id, (live.get(v.id) ?? 0) + 1);
    }
    for (const v of this.receivables.values()) {
      const n = live.get(v.id) ?? 0;
      if (n > 1 || (v.status === 'aberto' && n !== 0) || (v.status === 'recebido' && !v.deletedAt && n !== 1)) throw new Error('a_receber_inconsistente');
    }
  }

  /** Chave da importação (no banco: índices únicos parciais): no máximo uma linha viva por contexto e chave. Lança Error('importacao_inconsistente'). */
  private checkImportInvariants() {
    const seen = new Set<string>();
    const add = (contextId: string, importKey: string | undefined, deletedAt: string | undefined) => {
      if (!importKey || deletedAt) return;
      const id = `${contextId}|${importKey}`;
      if (seen.has(id)) throw new Error('importacao_inconsistente');
      seen.add(id);
    };
    for (const r of this.records.values()) add(r.contextId, r.importKey, r.deletedAt);
    for (const e of this.cardEntries.values()) add(e.contextId, e.importKey, e.deletedAt);
  }

  /**
   * Contas (D-043; no banco: restrições e índices de financial_accounts e a FK composta de goal_movements). A1: no máximo uma
   * principal por contexto, ativa e não excluída; A2: com contas ativas, exatamente uma principal; A3: no máximo 10 ativas;
   * A4: nome único entre as não excluídas; conta excluída fica arquivada; A7: a conta de um movimento de meta é do mesmo contexto
   * e o movimento é aporte ou resgate. Lança Error('conta_inconsistente').
   */
  private checkAccountInvariants() {
    const fail = (): never => {
      throw new Error('conta_inconsistente');
    };
    const byContext = new Map<string, StoredAccount[]>();
    for (const a of this.accountsById.values()) {
      if (
        !ACCOUNT_KINDS.includes(a.kind) ||
        (a.status !== 'ativa' && a.status !== 'arquivada') ||
        a.name !== a.name.trim() ||
        [...a.name].length < 1 ||
        [...a.name].length > ACCOUNT_NAME_MAX ||
        !Number.isSafeInteger(a.version) ||
        a.version < 1 ||
        (a.isDefault && (a.status !== 'ativa' || a.deletedAt)) ||
        (a.deletedAt && a.status !== 'arquivada')
      ) {
        fail();
      }
      if (a.deletedAt) continue;
      byContext.set(a.contextId, [...(byContext.get(a.contextId) ?? []), a]);
    }
    for (const list of byContext.values()) {
      const active = list.filter((a) => a.status === 'ativa');
      if (list.filter((a) => a.isDefault).length > 1 || active.length > ACCOUNTS_ACTIVE_MAX) fail();
      if (active.length > 0 && !active.some((a) => a.isDefault)) fail();
      if (new Set(list.map((a) => a.name.toLowerCase())).size !== list.length) fail();
    }
    for (const m of this.goalMovements.values()) {
      if (m.accountId === null) continue;
      const a = this.accountsById.get(m.accountId);
      if (!a || a.contextId !== m.contextId || (m.kind !== 'aporte' && m.kind !== 'resgate')) fail();
    }
  }

  /**
   * Plano de guardar (no banco: restrições de coluna de savings_checks): resposta da lista; valor de 1 a MAX_RECORD_CENTS
   * só com 'consigo'; data de volta nula só com 'consigo' e depois do dia da resposta nas outras; versão a partir de 1.
   * Lança Error('guardar_inconsistente').
   */
  private checkSavingsInvariants() {
    for (const c of this.savingsChecks.values()) {
      if (
        savingsAnswerError(c.answer, c.monthlyCents) !== null ||
        !isValidIsoDate(c.answeredOn) ||
        (c.answer === 'consigo' ? c.askAgainOn !== null : c.askAgainOn === null || !isValidIsoDate(c.askAgainOn) || c.askAgainOn <= c.answeredOn) ||
        !Number.isSafeInteger(c.version) ||
        c.version < 1
      ) {
        throw new Error('guardar_inconsistente');
      }
    }
  }

  /**
   * Renda de referência (no banco: índice único das vivas e restrições de coluna): no máximo uma viva por contexto e
   * mês; mês válido; valor de 1 a MAX_RECORD_CENTS; versão a partir de 1. Lança Error('referencia_inconsistente').
   */
  private checkReferenceInvariants() {
    const live = new Set<string>();
    for (const r of this.incomeRefs.values()) {
      if (
        !isValidIsoMonth(r.fromMonth) ||
        !Number.isSafeInteger(r.amountCents) ||
        r.amountCents < 1 ||
        r.amountCents > MAX_RECORD_CENTS ||
        r.version < 1
      ) {
        throw new Error('referencia_inconsistente');
      }
      if (r.deletedAt) continue;
      const k = `${r.contextId}|${r.fromMonth}`;
      if (live.has(k)) throw new Error('referencia_inconsistente');
      live.add(k);
    }
  }

  /**
   * Orçamento por categoria e limite pessoal (no banco: restrições de coluna e índices únicos das vivas): categoria entre as seis,
   * mês válido, valor nulo ou de R$ 1,00 a MAX_RECORD_CENTS, percentual nulo ou inteiro de 10 a 100, no máximo uma viva por chave e versão
   * a partir de 1. Lança Error('orcamento_inconsistente').
   */
  private checkBudgetInvariants() {
    const live = new Set<string>();
    for (const b of this.budgets.values()) {
      if (!isBudgetCategory(b.category, this.budgetCategories(b.contextId)) || !isValidIsoMonth(b.fromMonth) || (b.amountCents !== null && budgetAmountError(b.amountCents) !== null) || b.version < 1) {
        throw new Error('orcamento_inconsistente');
      }
      if (b.deletedAt) continue;
      const k = `${b.contextId}|${b.category}|${b.fromMonth}`;
      if (live.has(k)) throw new Error('orcamento_inconsistente');
      live.add(k);
    }
    const liveLimits = new Set<string>();
    for (const l of this.limits.values()) {
      if (!isValidIsoMonth(l.fromMonth) || limitPercentError(l.percent) !== null || l.version < 1) throw new Error('orcamento_inconsistente');
      if (l.deletedAt) continue;
      const k = `${l.contextId}|${l.fromMonth}`;
      if (liveLimits.has(k)) throw new Error('orcamento_inconsistente');
      liveLimits.add(k);
    }
  }

  private checkSeriesInvariants() {
    const fail = () => {
      throw new Error('serie_inconsistente');
    };
    for (const s of this.seriesById.values()) {
      // Forma da série (commitment_series_forma), com S9 da conta do ano.
      let shapeOk: boolean;
      switch (s.kind) {
        case 'mensal':
          shapeOk =
            s.nature === 'conta' &&
            s.installmentTotal === null &&
            s.partsPerYear === null &&
            s.firstNumber === 1 &&
            (s.lastNumber === null || (s.lastNumber >= 0 && s.lastNumber <= 600));
          break;
        case 'parcelada':
          shapeOk =
            s.nature !== 'conta' &&
            s.installmentTotal !== null &&
            s.partsPerYear === null &&
            s.installmentTotal >= 2 &&
            s.installmentTotal <= 480 &&
            s.firstNumber <= s.installmentTotal &&
            s.lastNumber !== null &&
            s.lastNumber >= s.firstNumber - 1 &&
            s.lastNumber <= s.installmentTotal;
          break;
        case 'anual': {
          const k = s.partsPerYear;
          shapeOk =
            s.nature === 'conta' &&
            s.installmentTotal === null &&
            k !== null &&
            Number.isSafeInteger(k) &&
            k >= 1 &&
            k <= PARTS_PER_YEAR_MAX &&
            s.firstNumber >= 1 &&
            s.firstNumber <= k &&
            (s.lastNumber === null || (s.lastNumber >= s.firstNumber - 1 && s.lastNumber <= ANNUAL_MAX_YEARS * k));
          break;
        }
        default:
          shapeOk = false;
      }
      if (!shapeOk) fail();
      // B1 e B2 (0011): só gasto fixo mensal é assinatura, e as datas (revisão e marca) só existem em assinatura.
      if (
        (s.subscription && s.kind !== 'mensal') ||
        (s.subscriptionReviewedOn !== null && !s.subscription) ||
        (s.subscriptionSince !== null && !s.subscription)
      ) {
        fail();
      }
      // S5: vigência viva em firstNumber, nenhuma viva antes dele e no máximo uma viva por número.
      const live = [...this.terms.values()].filter((t) => t.seriesId === s.id && !t.supersededAt);
      if (!live.some((t) => t.fromNumber === s.firstNumber) || live.some((t) => t.fromNumber < s.firstNumber)) fail();
      if (new Set(live.map((t) => t.fromNumber)).size !== live.length) fail();
    }
    for (const t of this.terms.values()) {
      if (this.seriesById.get(t.seriesId)?.contextId !== t.contextId) fail(); // S2
    }
    const liveKeys = new Set<string>();
    // S10: nenhuma ocorrência viva vence depois do fim do 13º mês após o mês de hoje (conta do ano: até mês + 2 + 11).
    const s10 = addMonths(monthOf(this.opts.today()), 13);
    for (const c of this.commitments.values()) {
      if (c.seriesId === null) {
        // Conta avulsa não tem número nem marcas de série (commitments_series_marcas).
        if (c.occurrenceNumber !== null || c.seriesOverride || c.seriesSkipped || (c.amountIsEstimate && !c.invoiceCardId)) fail();
        continue;
      }
      const s = this.seriesById.get(c.seriesId);
      if (!s || s.contextId !== c.contextId || c.occurrenceNumber === null) fail(); // S2
      if (c.seriesSkipped && !c.deletedAt) fail(); // excluída só neste mês é sempre excluída
      if (c.deletedAt) continue;
      const n = c.occurrenceNumber!;
      const key = `${c.seriesId}|${n}`;
      if (liveKeys.has(key)) fail(); // S1
      liveKeys.add(key);
      if (s!.deletedAt) fail(); // S6
      if (n < s!.firstNumber || (s!.lastNumber !== null && n > s!.lastNumber)) fail(); // S4
      if (monthOf(c.dueOn) !== seriesMonthOf(s!, n)) fail(); // S8
      if (monthOf(c.dueOn) > s10) fail(); // S10
    }
  }

  /**
   * Guardas de alteração (gatilhos do banco). S3: vínculo com a série e o número nunca mudam e
   * "excluída só neste mês" é permanente. S7: conta paga não muda o previsto nem a marca de estimado.
   * Série: campos de identidade imutáveis e excluída não muda mais. Vigência: só passa a substituída.
   * Lança Error('campo_imutavel').
   */
  private checkTransitions(before: {
    commitments: Map<string, StoredCommitment>;
    seriesById: Map<string, StoredSeries>;
    terms: Map<string, StoredTerm>;
    /** Ausentes em instantâneos antigos (testes de S3 e S7): as guardas da revisão só comparam quando vêm. */
    activity?: Map<string, ContextActivity>;
    reviews?: Map<string, ReturnReviewMark>;
    incomeRefs?: Map<string, StoredIncomeReference>;
    budgets?: Map<string, StoredBudget>;
    limits?: Map<string, StoredLimit>;
    goals?: Map<string, StoredGoal>;
    goalMovements?: Map<string, StoredGoalMovement>;
    savingsChecks?: Map<string, SavingsCheck>;
    cards?: Map<string, StoredCard>;
    cardEntries?: Map<string, StoredCardEntry>;
  }) {
    const fail = () => {
      throw new Error('campo_imutavel');
    };
    // Atividade: o último dia com anotação não recua; ausência com os dois dias ou nenhum, de < até <= último.
    for (const [ctx, a] of this.activity) {
      const old = before.activity?.get(ctx);
      if (old && a.lastWriteOn < old.lastWriteOn) fail();
      if ((a.absenceFromOn === null) !== (a.absenceUntilOn === null)) fail();
      if (a.absenceFromOn !== null && !(a.absenceFromOn < a.absenceUntilOn! && a.absenceUntilOn! <= a.lastWriteOn)) fail();
    }
    // Renda de referência: contexto, mês, autoria e criação não mudam; excluída não volta; versão + 1 por escrita.
    for (const [id, r] of this.incomeRefs) {
      const old = before.incomeRefs?.get(id);
      if (!old || old === r) continue;
      if (
        old.deletedAt ||
        old.contextId !== r.contextId ||
        old.fromMonth !== r.fromMonth ||
        old.createdBy !== r.createdBy ||
        old.createdAt !== r.createdAt ||
        r.version !== old.version + 1
      ) {
        fail();
      }
    }
    // Orçamento e limite: contexto, categoria, mês, autoria e criação não mudam; excluída não volta; versão + 1 por escrita.
    for (const [id, b] of this.budgets) {
      const old = before.budgets?.get(id);
      if (!old || old === b) continue;
      if (
        old.deletedAt ||
        old.contextId !== b.contextId ||
        old.category !== b.category ||
        old.fromMonth !== b.fromMonth ||
        old.createdBy !== b.createdBy ||
        old.createdAt !== b.createdAt ||
        b.version !== old.version + 1
      ) {
        fail();
      }
    }
    for (const [id, l] of this.limits) {
      const old = before.limits?.get(id);
      if (!old || old === l) continue;
      if (old.deletedAt || old.contextId !== l.contextId || old.fromMonth !== l.fromMonth || old.createdBy !== l.createdBy || old.createdAt !== l.createdAt || l.version !== old.version + 1) {
        fail();
      }
    }
    // Metas: contexto, autoria e criação não mudam; excluída não volta; versão + 1 por escrita. A troca só da prioridade (D-093,
    // set_goal_order) não sobe a versão, como no banco.
    for (const [id, g] of this.goals) {
      const old = before.goals?.get(id);
      if (!old || old === g) continue;
      if (!old.deletedAt && old.priority !== g.priority && JSON.stringify({ ...old, priority: null }) === JSON.stringify({ ...g, priority: null })) continue;
      if (old.deletedAt || old.contextId !== g.contextId || old.createdBy !== g.createdBy || old.createdAt !== g.createdAt || g.version !== old.version + 1) {
        fail();
      }
    }
    // Movimentos: meta, contexto, tipo, autoria e criação não mudam; excluído não volta; versão + 1 por escrita.
    // G5: meta arquivada não recebe movimento novo nem alterado (a exclusão junto com a meta continua possível).
    for (const [id, m] of this.goalMovements) {
      const old = before.goalMovements?.get(id);
      if (old === m) continue;
      if (
        old &&
        (old.deletedAt ||
          old.goalId !== m.goalId ||
          old.contextId !== m.contextId ||
          old.kind !== m.kind ||
          old.createdBy !== m.createdBy ||
          old.createdAt !== m.createdAt ||
          m.version !== old.version + 1)
      ) {
        fail();
      }
      if (before.goalMovements && !m.deletedAt && this.goals.get(m.goalId)?.status === 'arquivada') fail();
    }
    // Cartões: contexto, autoria e criação não mudam; excluído não volta; versão + 1 por escrita.
    for (const [id, c] of this.cards) {
      const old = before.cards?.get(id);
      if (!old || old === c) continue;
      if (old.deletedAt || old.contextId !== c.contextId || old.createdBy !== c.createdBy || old.createdAt !== c.createdAt || c.version !== old.version + 1) {
        fail();
      }
    }
    // Lançamentos: cartão, contexto, tipo, autoria e criação não mudam; excluído não volta; versão + 1 por escrita.
    for (const [id, e] of this.cardEntries) {
      const old = before.cardEntries?.get(id);
      if (!old || old === e) continue;
      if (
        old.deletedAt ||
        old.cardId !== e.cardId ||
        old.contextId !== e.contextId ||
        old.kind !== e.kind ||
        old.sourceMonth !== e.sourceMonth ||
        old.paymentRecordId !== e.paymentRecordId ||
        old.receiptKey !== e.receiptKey ||
        old.createdBy !== e.createdBy ||
        old.createdAt !== e.createdAt ||
        e.version !== old.version + 1
      ) {
        fail();
      }
    }
    // Plano de guardar: criação não muda; versão + 1 por escrita.
    for (const [ctx, c] of this.savingsChecks) {
      const old = before.savingsChecks?.get(ctx);
      if (!old || old === c) continue;
      if (old.contextId !== c.contextId || old.createdAt !== c.createdAt || c.version !== old.version + 1) fail();
    }
    // Revisão: mês revisado e dia da decisão nunca recuam; versão + 1 por escrita.
    for (const [ctx, r] of this.reviews) {
      const old = before.reviews?.get(ctx);
      if (!old || old === r) continue;
      if (r.reviewedThrough < old.reviewedThrough || r.decidedOn < old.decidedOn || r.version !== old.version + 1) fail();
    }
    for (const [id, c] of this.commitments) {
      const old = before.commitments.get(id);
      if (!old || old === c) continue;
      if (
        old.contextId !== c.contextId ||
        old.createdBy !== c.createdBy ||
        old.createdAt !== c.createdAt ||
        old.seriesId !== c.seriesId ||
        old.occurrenceNumber !== c.occurrenceNumber ||
        old.invoiceCardId !== c.invoiceCardId ||
        old.invoiceMonth !== c.invoiceMonth ||
        (old.seriesSkipped && !c.seriesSkipped)
      ) {
        fail();
      }
      if (
        old.status === 'quitado' &&
        c.status === 'quitado' &&
        (old.amountCents !== c.amountCents ||
          old.dueOn !== c.dueOn ||
          old.description !== c.description ||
          old.category !== c.category ||
          old.amountIsEstimate !== c.amountIsEstimate)
      ) {
        fail();
      }
    }
    for (const [id, s] of this.seriesById) {
      const old = before.seriesById.get(id);
      if (!old || old === s) continue;
      if (
        old.deletedAt ||
        old.contextId !== s.contextId ||
        old.kind !== s.kind ||
        old.firstDueMonth !== s.firstDueMonth ||
        old.firstNumber !== s.firstNumber ||
        old.installmentTotal !== s.installmentTotal ||
        old.partsPerYear !== s.partsPerYear ||
        old.createdBy !== s.createdBy ||
        old.createdAt !== s.createdAt
      ) {
        fail();
      }
    }
    for (const [id, t] of this.terms) {
      const old = before.terms.get(id);
      if (!old || old === t) continue;
      const { supersededAt: a, ...restOld } = old;
      const { supersededAt: b, ...restNew } = t;
      if (a !== undefined || b === undefined || JSON.stringify(restOld) !== JSON.stringify(restNew)) fail();
    }
  }

  /** Simula outro aparelho alterando o registro (para testar conflito de versão). */
  simulateRemoteEdit(id: string, changes: Partial<RecordInput>) {
    const r = this.liveRecord(id);
    const now = this.stamp();
    this.records.set(id, { ...r, ...changes, version: r.version + 1, updatedAt: now });
    if (r.commitmentId) this.bumpCommitment(r.commitmentId, {}, now);
  }

  /** Simula outro aparelho alterando a conta a pagar em aberto (para testar conflito de versão). */
  simulateRemoteCommitmentEdit(id: string, changes: Partial<CommitmentInput>) {
    const c = this.liveCommitment(id);
    if (c.status !== 'aberto') throw new RepoError('compromisso_quitado');
    this.bumpCommitment(id, changes, this.stamp());
  }

  /** Repetição: mesma chave, mesma ação e mesmo conteúdo devolve a operação; qualquer diferença é recusada. */
  private replay(key: string, action: Operation['action'], payload: unknown[]): Operation | null {
    const op = this.operations.get(key);
    if (!op) return null;
    if (op.action !== action || op.hash !== hash([action, ...payload])) throw new RepoError('chave_reutilizada');
    if (!this.canRead(op.contextId)) throw new RepoError('nao_encontrado');
    return op;
  }

  private replayRecord(key: string, action: RecordAction, payload: unknown[]): FinancialRecord | null {
    const op = this.replay(key, action, payload);
    return op ? strip(this.records.get(op.recordId!)!) : null;
  }

  /** Devolve o estado atual, como clarevo_commitment_result. */
  private replayCommitment(key: string, action: CommitmentAction, payload: unknown[]): CommitmentWrite | null {
    const op = this.replay(key, action, payload);
    return op ? this.commitmentResult(op.commitmentId!, op.recordId) : null;
  }

  /** Devolve o estado atual da série, como clarevo_series_result(target_id, 0) (inclusive excluída). */
  private replaySeries(key: string, action: SeriesAction, payload: unknown[]): SeriesWrite | null {
    const op = this.replay(key, action, payload);
    return op ? this.seriesResult(op.seriesId!, 0) : null;
  }

  private saveOperation(
    key: string,
    action: Operation['action'],
    payload: unknown[],
    ids: Omit<Operation, 'action' | 'hash' | 'seriesId' | 'referenceId' | 'budgetId' | 'goalId' | 'movementId' | 'cardId' | 'entryId' | 'accountId' | 'importResult'> & {
      accountId?: string;
      importResult?: ImportResult;
      seriesId?: string;
      referenceId?: string;
      budgetId?: string;
      goalId?: string;
      movementId?: string | null;
      cardId?: string;
      entryId?: string | null;
    },
  ) {
    this.operations.set(key, {
      action,
      hash: hash([action, ...payload]),
      ...ids,
      seriesId: ids.seriesId ?? null,
      referenceId: ids.referenceId ?? null,
      budgetId: ids.budgetId ?? null,
      goalId: ids.goalId ?? null,
      movementId: ids.movementId ?? null,
      cardId: ids.cardId ?? null,
      entryId: ids.entryId ?? null,
      accountId: ids.accountId ?? null,
      importResult: ids.importResult ?? null,
      on: this.opts.today(),
    });
    this.trackActivity(action, ids.contextId);
  }

  /**
   * Como o gatilho clarevo_track_activity em record_operations: toda operação nova, menos decidir_revisao,
   * responder_guardar, responder_origem_cadastro, revisar_assinaturas, as duas de "Conferi este mês" e as do WhatsApp, deixa o último dia com anotação >= hoje; se o intervalo desde o último for uma ausência longa,
   * ela passa a ser a última ausência. Mesmo dia ou relógio para trás: nada muda.
   */
  private trackActivity(action: Operation['action'], contextId: string) {
    if (
      action === 'decidir_revisao' ||
      action === 'responder_guardar' ||
      action === 'responder_origem_cadastro' ||
      action === 'revisar_assinaturas' ||
      action === 'marcar_mes_conferido' ||
      action === 'desmarcar_mes_conferido' ||
      action === 'gerar_codigo_whatsapp' ||
      action === 'imagem_meta' ||
      action === 'ordenar_metas' ||
      action === 'desligar_whatsapp' ||
      action === 'gerar_codigo_telegram' ||
      action === 'desligar_telegram' ||
      isFamilyAction(action) ||
      isCompanyAction(action) ||
      isBusinessPeopleAction(action) ||
      action === 'criar_negocio' ||
      action === 'renomear_negocio' ||
      action === 'encerrar_negocio' ||
      action === 'definir_perfil_negocio' ||
      action === 'definir_sociedade_negocio'
    )
      return;
    const day = this.opts.today();
    const a = this.activity.get(contextId);
    if (!a) {
      this.activity.set(contextId, { lastWriteOn: day, absenceFromOn: null, absenceUntilOn: null });
      return;
    }
    if (day <= a.lastWriteOn) return;
    const long = isLongAbsence(a.lastWriteOn, day);
    this.activity.set(contextId, {
      lastWriteOn: day,
      absenceFromOn: long ? a.lastWriteOn : a.absenceFromOn,
      absenceUntilOn: long ? day : a.absenceUntilOn,
    });
  }

  /** Série, ocorrências vivas por número crescente e quantas contas a escrita mudou. */
  private seriesResult(seriesId: string, changed: number): SeriesWrite {
    const s = this.seriesById.get(seriesId)!;
    const occurrences = this.liveOccurrences(seriesId)
      .sort((a, b) => a.occurrenceNumber! - b.occurrenceNumber!)
      .map((c) => this.toCommitment(c));
    return { series: this.toSeries(s), occurrences, changed };
  }

  private toSeries(s: StoredSeries): CommitmentSeries {
    const { deletedAt: _deleted, ...rest } = s;
    const terms = [...this.terms.values()]
      .filter((t) => t.seriesId === s.id && !t.supersededAt)
      .sort((a, b) => a.fromNumber - b.fromNumber)
      .map(({ fromNumber, description, category, amountCents, amountMode, dueDay }) => ({
        fromNumber,
        description,
        category,
        amountCents,
        amountMode,
        dueDay,
      }));
    const all = [...this.commitments.values()].filter((c) => c.seriesId === s.id);
    const live = all.filter((c) => !c.deletedAt);
    return {
      ...rest,
      terms,
      skippedNumbers: all
        .filter((c) => c.seriesSkipped)
        .map((c) => c.occurrenceNumber!)
        .sort((a, b) => a - b),
      paidCount: live.filter((c) => c.status === 'quitado').length,
      openCount: live.filter((c) => c.status === 'aberto').length,
      generating: this.isGenerating(s),
    };
  }

  /** Quem criou a série ainda pode anotar no contexto (aqui, o contexto pessoal de quem a criou). */
  private isGenerating(s: StoredSeries) {
    return s.createdBy === this.opts.actorId && this.canWrite(s.contextId);
  }

  private liveOccurrences(seriesId: string): StoredCommitment[] {
    return [...this.commitments.values()].filter((c) => c.seriesId === seriesId && !c.deletedAt);
  }

  private addTerm(s: StoredSeries, fromNumber: number, t: Omit<SeriesTerm, 'fromNumber'>, now: string) {
    const term: StoredTerm = {
      id: this.id('vig'),
      seriesId: s.id,
      contextId: s.contextId,
      fromNumber,
      description: t.description,
      category: t.category,
      amountCents: t.amountCents,
      amountMode: t.amountMode,
      dueDay: t.dueDay,
      createdAt: now,
    };
    this.terms.set(term.id, term);
  }

  /**
   * Como clarevo_materialize_series: cria as contas da janela (mês anterior ao seguinte a hoje; conta do ano: o ano
   * inteiro, dois meses antes) que ainda não existem vivas nem foram excluídas só neste mês, com a vigência de cada
   * número e a autoria de quem criou a série.
   */
  private materialize(seriesId: string): { created: number; createdOverdue: number } {
    const s = this.seriesById.get(seriesId);
    if (!s || s.deletedAt) return { created: 0, createdOverdue: 0 };
    const today = this.opts.today();
    const live = this.liveOccurrences(s.id).map((c) => this.toCommitment(c));
    let created = 0;
    let createdOverdue = 0;
    for (const o of occurrencesToMaterialize(this.toSeries(s), live, today)) {
      const now = this.stamp();
      const c: StoredCommitment = {
        id: this.id('cp'),
        contextId: s.contextId,
        description: o.description,
        amountCents: o.amountCents,
        currency: 'BRL',
        dueOn: o.dueOn,
        category: o.category,
        status: 'aberto',
        seriesId: s.id,
        occurrenceNumber: o.number,
        seriesOverride: false,
        seriesSkipped: false,
        amountIsEstimate: o.amountIsEstimate,
        invoiceCardId: null,
        invoiceMonth: null,
        cardClosingOn: null,
        createdBy: s.createdBy,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.commitments.set(c.id, c);
      created += 1;
      // Pela data anotada, como o banco (`sync_series_occurrences`); a tela refaz a conta pela regra de "vencida" (D-061).
      if (o.dueOn < today) createdOverdue += 1;
    }
    return { created, createdOverdue };
  }

  private commitmentResult(commitmentId: string, recordId: string | null): CommitmentWrite {
    const r = recordId ? this.records.get(recordId) : undefined;
    return { commitment: this.toCommitment(this.commitments.get(commitmentId)!), record: r ? strip(r) : null };
  }

  /** Soma 1 à versão da conta a pagar, com as mudanças. Só é chamada depois de todas as conferências. */
  private bumpCommitment(id: string, changes: Partial<StoredCommitment>, now: string) {
    const c = this.commitments.get(id)!;
    this.commitments.set(id, { ...c, ...changes, version: c.version + 1, updatedAt: now });
  }

  /** Gasto vivo que quitou a conta (I1 garante no máximo um). */
  private livePayment(commitmentId: string): StoredRecord | undefined {
    for (const r of this.records.values()) if (r.commitmentId === commitmentId && !r.deletedAt) return r;
    return undefined;
  }

  private toCommitment(c: StoredCommitment): Commitment {
    const { deletedAt: _deleted, seriesId, occurrenceNumber, seriesSkipped: _skipped, invoiceCardId, invoiceMonth, cardClosingOn: closingOn, ...rest } = c;
    const r = this.livePayment(c.id);
    const s = seriesId ? this.seriesById.get(seriesId) : undefined;
    return {
      ...rest,
      // Fatura de cartão em aberto: "estimado" calculado na hora, até o dia do fechamento (como commitment_items); a marca
      // gravada só é atualizada por uma gravação de cartão ou por syncSeriesOccurrences e fica velha depois do fechamento.
      amountIsEstimate: invoiceCardId && c.status === 'aberto' ? this.opts.today() <= closingOn! : c.amountIsEstimate,
      invoice: invoiceCardId && invoiceMonth ? { cardId: invoiceCardId, month: invoiceMonth, closingOn: closingOn! } : null,
      series:
        s && occurrenceNumber !== null
          ? {
              id: s.id,
              number: occurrenceNumber,
              kind: s.kind,
              nature: s.nature,
              installmentTotal: s.installmentTotal,
              partsPerYear: s.partsPerYear,
            }
          : null,
      payment: r ? { recordId: r.id, amountCents: r.amountCents, paidOn: r.occurredOn, accountId: r.accountId } : null,
    };
  }

  private liveRecord(id: string) {
    const r = this.records.get(id);
    if (!r || r.deletedAt || !this.canRead(r.contextId)) throw new RepoError('nao_encontrado');
    // Quem só lê a Família (leitor) não altera nem exclui; no Pessoal, quem lê escreve.
    if (!this.canWrite(r.contextId)) throw new RepoError('sem_permissao');
    return r;
  }

  /** Como clarevo_lock_commitment: sem leitura, não revela a existência; sem escrita, sem_permissao. */
  private liveCommitment(id: string) {
    const c = this.commitments.get(id);
    if (!c || c.deletedAt || !this.canRead(c.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(c.contextId)) throw new RepoError('sem_permissao');
    return c;
  }

  /** Como clarevo_lock_series: sem leitura ou excluída, não revela a existência; sem escrita, sem_permissao. */
  private liveSeries(id: string) {
    const s = this.seriesById.get(id);
    if (!s || s.deletedAt || !this.canRead(s.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(s.contextId)) throw new RepoError('sem_permissao');
    return s;
  }

  /**
   * O Pessoal da pessoa, uma Família em que ela tem vínculo ativo (Família encerrada não se lê) ou o negócio em que ela tem vínculo ativo
   * (o próprio ou, no negócio compartilhado, o de outra pessoa; negócio encerrado não se lê).
   */
  private canRead(contextId: string) {
    return this.space?.personalContextId === contextId || this.biz.canRead(contextId, this.opts.actorId) || this.hub.canRead(contextId, this.opts.actorId);
  }

  /** Contextos que a pessoa lê fora dos negócios (o Pessoal e a Família): o resto da ordem de clarevo_require_business_owner. */
  private readonly readsOutsideBusiness = (contextId: string): boolean =>
    this.space?.personalContextId === contextId || this.hub.canRead(contextId, this.opts.actorId);

  /** O negócio ativo com este id que a pessoa lê (D-113: o dela; D-116: também o de outra pessoa), ou null. */
  private liveBusiness(contextId: string) {
    return this.biz.canRead(contextId, this.opts.actorId) ? this.biz.business(contextId) : null;
  }

  /** As categorias do orçamento do contexto: as do negócio no negócio (D-113), as de sempre nos outros. */
  private budgetCategories(contextId: string): readonly string[] {
    return budgetCategoriesFor(this.biz.isBusiness(contextId) ? 'negocio' : 'pessoal');
  }

  /**
   * Como clarevo_record_marks (D-122): as marcas conferidas (nota fiscal sim, não ou nula; quem pagou pf, pj, exterior ou nulo), só em
   * entrada do negócio (marcas_invalidas). Nulo = sem marcas.
   */
  private checkMarks(marks: RecordMarks | null, kind: RecordKind, contextId: string): RecordMarks | null {
    if (marks === null) return null;
    const hasInvoice = marks.hasInvoice ?? null;
    const payerKind = marks.payerKind ?? null;
    if ((hasInvoice !== null && typeof hasInvoice !== 'boolean') || (payerKind !== null && !isPayerKind(payerKind))) throw new RepoError('marcas_invalidas');
    if ((hasInvoice !== null || payerKind !== null) && (kind !== 'receita' || !this.biz.isBusiness(contextId))) throw new RepoError('marcas_invalidas');
    return { hasInvoice, payerKind };
  }

  /** Um lado de uma retirada só muda pelas funções da retirada (o gatilho financial_records_pair_guard do banco). */
  private assertNotPaired(r: FinancialRecord) {
    if (isWithdrawal(r)) throw new RepoError('retirada_ligada');
  }

  /** No Pessoal ler e escrever equivalem; na Família e no negócio, escreve quem é titular (administra) ou membro, nunca quem só vê. */
  private canWrite(contextId: string) {
    if (this.space?.personalContextId === contextId) return true;
    if (this.biz.canWrite(contextId, this.opts.actorId)) return true;
    return this.hub.canWrite(contextId, this.opts.actorId);
  }

  /**
   * Como clarevo_validate_record: a conta é ativa, não excluída e do contexto. keepAccountId é a conta que o registro já tem
   * (update_record), que continua valendo mesmo arquivada.
   */
  private validate(contextId: string, kind: RecordKind, input: RecordInput, keepAccountId: string | null = null) {
    validateCommon(input.amountCents, input.description, input.category);
    if (typeof input.occurredOn !== 'string' || !isValidIsoDate(input.occurredOn)) throw new RepoError('data_invalida');
    if (input.occurredOn > this.opts.today()) throw new RepoError('data_futura');
    const acc = this.accountsById.get(input.accountId);
    if (!acc || acc.deletedAt || acc.contextId !== contextId || (acc.status !== 'ativa' && acc.id !== keepAccountId)) throw new RepoError('conta_invalida');
    // Mês seguinte (D-089 A, clarevo_check_next_month, depois da conta como no banco): só recebimento, só nos últimos 7 dias do mês.
    if (input.nextMonth === true && (kind !== 'receita' || !nextMonthAllowed(input.occurredOn))) throw new RepoError('mes_seguinte_invalido');
  }

  /** Mesma ordem de clarevo_validate_commitment no banco. */
  private validateCommitment(input: CommitmentInput, checkRange: boolean) {
    validateCommon(input.amountCents, input.description, input.category);
    if (!isValidIsoDate(input.dueOn)) throw new RepoError('data_invalida');
    if (checkRange) {
      const { min, max } = dueDateBounds(this.opts.today());
      if (input.dueOn < min || input.dueOn > max) throw new RepoError('vencimento_fora_do_intervalo');
    }
  }

  // ---------------------------------------------------------------------------
  // Família (D-055): as nove funções da migração 0013, sobre o hub compartilhado
  // ---------------------------------------------------------------------------

  /** Uma chave já usada por outra operação da pessoa (fora da Família) é chave_reutilizada: o espaço de chaves é um só. */
  private familyKey(key: string) {
    const prev = this.operations.get(key);
    if (prev && !isFamilyAction(prev.action)) throw new RepoError('chave_reutilizada');
  }

  /** Marca a chave como usada, uma vez (a repetição não grava de novo). Não conta como anotação na atividade. */
  private familyDone(key: string, action: FamilyAction, contextId: string) {
    if (this.operations.has(key)) return;
    this.operations.set(key, {
      action,
      hash: '',
      contextId,
      recordId: null,
      commitmentId: null,
      seriesId: null,
      referenceId: null,
      budgetId: null,
      goalId: null,
      movementId: null,
      cardId: null,
      entryId: null,
      accountId: null,
      importResult: null,
    });
  }

  /**
   * A Família nasce com a "Conta principal" (F7), como o Pessoal. Aqui a conta fica no repositório de quem cria e de quem entra:
   * cada pessoa guarda o que anota na Família no próprio repositório.
   */
  private ensureFamilyAccount(contextId: string) {
    if (this.liveAccounts().some((a) => a.contextId === contextId)) return;
    const account: StoredAccount = {
      id: this.id('conta'),
      contextId,
      name: 'Conta principal',
      currency: 'BRL',
      initialBalanceCents: null,
      kind: 'banco',
      status: 'ativa',
      isDefault: true,
      version: 1,
      createdBy: this.opts.actorId,
      createdAt: this.stamp(),
    };
    this.accountsById.set(account.id, account);
  }

  private get ownPersonal(): string | null {
    return this.space?.personalContextId ?? null;
  }

  async getFamily(): Promise<FamilyOverview | null> {
    return this.read(() => this.hub.getFamily(this.opts.actorId));
  }

  async createFamily(key: string, name: string): Promise<FamilyJoin> {
    return this.write(() => {
      this.familyKey(key);
      const joined = this.hub.create(this.opts.actorId, key, name);
      this.ensureFamilyAccount(joined.context.id);
      this.familyDone(key, 'criar_familia', joined.context.id);
      return joined;
    });
  }

  async createFamilyInvite(key: string, contextId: string, role: InviteRole): Promise<FamilyInviteWrite> {
    return this.write(() => {
      this.familyKey(key);
      const r = this.hub.createInvite(this.opts.actorId, key, contextId, role, this.ownPersonal);
      this.familyDone(key, 'criar_convite_familia', contextId);
      return r;
    });
  }

  async cancelFamilyInvite(key: string, inviteId: string): Promise<FamilyInvite> {
    return this.write(() => {
      this.familyKey(key);
      const r = this.hub.cancelInvite(this.opts.actorId, key, inviteId);
      this.familyDone(key, 'cancelar_convite_familia', r.contextId);
      return r;
    });
  }

  async previewFamilyInvite(code: string): Promise<FamilyInvitePreview> {
    return this.read(() => this.hub.preview(code));
  }

  async acceptFamilyInvite(key: string, code: string): Promise<FamilyJoin> {
    return this.write(() => {
      this.familyKey(key);
      const joined = this.hub.accept(this.opts.actorId, key, code);
      this.ensureFamilyAccount(joined.context.id);
      this.familyDone(key, 'aceitar_convite_familia', joined.context.id);
      return joined;
    });
  }

  async leaveFamily(key: string, contextId: string): Promise<void> {
    return this.write(() => {
      this.familyKey(key);
      this.hub.leave(this.opts.actorId, key, contextId, this.ownPersonal);
      this.familyDone(key, 'sair_familia', contextId);
    });
  }

  async removeFamilyMember(key: string, contextId: string, personId: string): Promise<void> {
    return this.write(() => {
      this.familyKey(key);
      this.hub.remove(this.opts.actorId, key, contextId, personId, this.ownPersonal);
      this.familyDone(key, 'remover_membro_familia', contextId);
    });
  }

  async setMemberRole(key: string, contextId: string, personId: string, role: InviteRole): Promise<void> {
    return this.write(() => {
      this.familyKey(key);
      this.hub.setRole(this.opts.actorId, key, contextId, personId, role, this.ownPersonal);
      this.familyDone(key, 'alterar_papel_familia', contextId);
    });
  }

  async transferFamilyOwnership(key: string, contextId: string, personId: string): Promise<void> {
    return this.write(() => {
      this.familyKey(key);
      this.hub.transfer(this.opts.actorId, key, contextId, personId, this.ownPersonal);
      this.familyDone(key, 'transferir_titularidade_familia', contextId);
    });
  }

  async endFamily(key: string, contextId: string): Promise<void> {
    return this.write(() => {
      this.familyKey(key);
      this.hub.end(this.opts.actorId, key, contextId, this.ownPersonal);
      this.familyDone(key, 'encerrar_familia', contextId);
    });
  }

  // ---------------------------------------------------------------------------
  // Espaço Negócio (D-113): as seis funções da migração 0042
  // ---------------------------------------------------------------------------

  /**
   * O negócio como o app lê, com o papel de quem consulta (D-120) e a resposta da sociedade (D-123); um negócio que a pessoa já não lê
   * volta como quem o criou o via.
   */
  private businessView(contextId: string): BusinessContext {
    const b = this.biz.business(contextId)!;
    return {
      id: b.id,
      name: b.name,
      createdAt: b.createdAt,
      role: this.biz.contextRoleOf(b.id, this.opts.actorId) ?? 'titular',
      businessProfile: b.profile,
      businessPartnership: b.partnership,
    };
  }

  /** Como clarevo_require_business_owner: sem leitura, nao_encontrado; não é negócio, contexto_invalido; não administra, sem_permissao. */
  private ownedBusiness(contextId: string) {
    if (!contextId || !this.canRead(contextId)) throw new RepoError('nao_encontrado');
    const b = this.liveBusiness(contextId);
    if (!b) throw new RepoError('contexto_invalido');
    if (!this.biz.isOwner(b.id, this.opts.actorId)) throw new RepoError('sem_permissao');
    return b;
  }

  /** O negócio ativo (o primeiro, por criação), como a leitura de financial_contexts com kind 'negocio', com o papel da pessoa. */
  async getBusiness(): Promise<BusinessContext | null> {
    return this.read(() => {
      const id = this.biz.activeBusinessOf(this.opts.actorId);
      return id ? this.businessView(id) : null;
    });
  }

  /** Como create_business. Ordem: repetição; sem_permissao (sem Pessoal); nome_do_negocio_invalido; ja_tem_negocio. */
  async createBusiness(key: string, name: string): Promise<BusinessContext> {
    return this.write(() => {
      const clean = normalizeBusinessName(name);
      const payload = [clean];
      const replayed = this.replay(key, 'criar_negocio', payload);
      if (replayed) return this.businessView(replayed.contextId);
      if (!this.space) throw new RepoError('sem_permissao');
      const bad = businessNameError(clean);
      if (bad) throw new RepoError(bad);
      // Um negócio por pessoa, por vez: o próprio ou o de outra pessoa (clarevo_active_business_count, 0043).
      if (this.biz.activeBusinessOf(this.opts.actorId)) throw new RepoError('ja_tem_negocio');
      const now = this.stamp();
      const id = `${this.id('neg')}-${this.opts.actorId}`;
      const account: StoredAccount = {
        id: this.id('conta'),
        contextId: id,
        name: BUSINESS_DEFAULT_ACCOUNT,
        currency: 'BRL',
        initialBalanceCents: null,
        kind: 'banco',
        status: 'ativa',
        isDefault: true,
        version: 1,
        createdBy: this.opts.actorId,
        createdAt: now,
      };
      this.accountsById.set(account.id, account);
      this.biz.open(this.opts.actorId, id, clean, now);
      this.saveOperation(key, 'criar_negocio', payload, { contextId: id, recordId: null, commitmentId: null });
      return this.businessView(id);
    });
  }

  /** Como rename_business. Ordem: repetição; nao_encontrado; contexto_invalido; nome_do_negocio_invalido. */
  async renameBusiness(key: string, contextId: string, name: string): Promise<BusinessContext> {
    return this.write(() => {
      const clean = normalizeBusinessName(name);
      const payload = [contextId, clean];
      const replayed = this.replay(key, 'renomear_negocio', payload);
      if (replayed) return this.businessView(replayed.contextId);
      const b = this.ownedBusiness(contextId);
      const bad = businessNameError(clean);
      if (bad) throw new RepoError(bad);
      this.biz.rename(b.id, clean);
      this.saveOperation(key, 'renomear_negocio', payload, { contextId: b.id, recordId: null, commitmentId: null });
      return this.businessView(b.id);
    });
  }

  /**
   * Como end_business: só sem outra pessoa ativa (negocio_com_membros); desliga as retiradas (os dois lados), cancela os convites
   * pendentes (0043), marca o fim e o negócio deixa de ser lido. Repetir não falha.
   */
  async endBusiness(key: string, contextId: string): Promise<void> {
    return this.write(() => {
      const payload = [contextId];
      const prev = this.operations.get(key);
      if (prev) {
        if (prev.action !== 'encerrar_negocio' || prev.hash !== hash(['encerrar_negocio', ...payload])) throw new RepoError('chave_reutilizada');
        return;
      }
      const b = this.ownedBusiness(contextId);
      if (this.biz.hasOtherActive(b.id, this.opts.actorId)) throw new RepoError('negocio_com_membros');
      const now = this.stamp();
      const pairedOut = new Set([...this.records.values()].filter((r) => r.contextId === b.id).map((r) => r.id));
      for (const r of [...this.records.values()]) {
        if (isWithdrawal(r) && (r.contextId === b.id || pairedOut.has(r.pairedRecordId!))) {
          const { pairedRecordId: _p, ...rest } = r;
          this.records.set(r.id, { ...rest, updatedAt: now });
        }
      }
      this.biz.close(b.id, now);
      this.saveOperation(key, 'encerrar_negocio', payload, { contextId: b.id, recordId: null, commitmentId: null });
    });
  }

  private withdrawalResult(businessId: string, personalId: string): BusinessWithdrawal {
    return { businessRecord: strip(this.records.get(businessId)!), personalRecord: strip(this.records.get(personalId)!) };
  }

  /** Como create_business_withdrawal: os dois lados juntos, ligados, com as regras de createRecord em cada um. */
  async createBusinessWithdrawal(key: string, businessContextId: string, input: BusinessWithdrawalInput): Promise<BusinessWithdrawal> {
    return this.write(() => {
      const own = typeof input.description === 'string' && input.description.trim() !== '' ? input.description.trim() : null;
      const payload = [businessContextId, input.businessAccountId, input.personalAccountId, input.amountCents, input.occurredOn, own];
      const replayed = this.replay(key, 'criar_retirada_negocio', payload);
      if (replayed) return this.withdrawalResult(replayed.recordId!, replayed.targetRecordId!);
      if (!businessContextId || !this.canRead(businessContextId)) throw new RepoError('nao_encontrado');
      const b = this.liveBusiness(businessContextId);
      if (!b) throw new RepoError('contexto_invalido');
      // Quem só vê o negócio (leitor, D-116) não retira.
      if (!this.canWrite(b.id)) throw new RepoError('sem_permissao');
      const personal = this.space?.personalContextId;
      if (!personal) throw new RepoError('sem_permissao');
      const names = withdrawalDescriptions(b.name, own);
      const bInput = { accountId: input.businessAccountId, amountCents: input.amountCents, occurredOn: input.occurredOn, description: names.business, category: WITHDRAWAL_BUSINESS_CATEGORY };
      const pInput = { accountId: input.personalAccountId, amountCents: input.amountCents, occurredOn: input.occurredOn, description: names.personal, category: WITHDRAWAL_PERSONAL_CATEGORY };
      this.validate(b.id, 'despesa', bInput);
      this.validate(personal, 'receita', pInput);
      const now = this.stamp();
      const businessId = this.id('reg');
      const personalId = this.id('reg');
      const base = { status: 'realizado' as const, currency: 'BRL' as const, commitmentId: null, invoice: null, receiptKey: null, createdBy: this.opts.actorId, version: 1, createdAt: now, updatedAt: now };
      this.records.set(businessId, { ...base, ...bInput, id: businessId, contextId: b.id, kind: 'despesa', pairedRecordId: personalId });
      this.records.set(personalId, { ...base, ...pInput, id: personalId, contextId: personal, kind: 'receita', pairedRecordId: businessId });
      this.saveOperation(key, 'criar_retirada_negocio', payload, { contextId: b.id, recordId: businessId, commitmentId: null, targetRecordId: personalId });
      return this.withdrawalResult(businessId, personalId);
    });
  }

  /** Como delete_business_withdrawal: pelo lançamento de qualquer lado, os dois saem juntos. */
  async deleteBusinessWithdrawal(key: string, recordId: string, expectedVersion: number): Promise<BusinessWithdrawal> {
    return this.write(() => {
      const payload = [recordId, expectedVersion];
      const replayed = this.replay(key, 'excluir_retirada_negocio', payload);
      if (replayed) return this.withdrawalResult(replayed.recordId!, replayed.targetRecordId!);
      const r = this.liveRecord(recordId);
      if (!isWithdrawal(r)) throw new RepoError('nao_e_retirada');
      if (r.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${r.version}`);
      let other: StoredRecord;
      try {
        other = this.liveRecord(r.pairedRecordId!);
      } catch {
        throw new RepoError('sem_permissao');
      }
      // O lado do negócio é o que está num espaço negócio (D-121, como a 0044): a retirada tem o gasto no negócio; o dinheiro trazido do
      // Pessoal, a entrada.
      const [biz, pers] = this.biz.isBusiness(r.contextId) ? [r, other] : [other, r];
      const now = this.stamp();
      for (const x of [biz, pers]) this.records.set(x.id, { ...x, version: x.version + 1, updatedAt: now, deletedAt: now });
      this.saveOperation(key, 'excluir_retirada_negocio', payload, { contextId: biz.contextId, recordId: biz.id, commitmentId: null, targetRecordId: pers.id });
      return this.withdrawalResult(biz.id, pers.id);
    });
  }

  /**
   * Como create_business_contribution (D-121, 0044): trazer dinheiro do Pessoal, o inverso da retirada. A entrada "Dinheiro do Pessoal" no
   * negócio e o gasto "Dinheiro para o negócio" no Pessoal, juntos e ligados, com as regras de createRecord em cada lado. A operação guarda a
   * entrada do negócio em recordId e o gasto do Pessoal em targetRecordId (como a retirada).
   */
  async createBusinessContribution(key: string, businessContextId: string, input: BusinessContributionInput): Promise<BusinessContribution> {
    return this.write(() => {
      const own = typeof input.description === 'string' && input.description.trim() !== '' ? input.description.trim() : null;
      const payload = [businessContextId, input.businessAccountId, input.personalAccountId, input.amountCents, input.occurredOn, own];
      const replayed = this.replay(key, 'criar_aporte_negocio', payload);
      if (replayed) return this.withdrawalResult(replayed.recordId!, replayed.targetRecordId!);
      if (!businessContextId || !this.canRead(businessContextId)) throw new RepoError('nao_encontrado');
      const b = this.liveBusiness(businessContextId);
      if (!b) throw new RepoError('contexto_invalido');
      if (!this.canWrite(b.id)) throw new RepoError('sem_permissao');
      const personal = this.space?.personalContextId;
      if (!personal) throw new RepoError('sem_permissao');
      const names = contributionDescriptions(b.name, own);
      const bInput = { accountId: input.businessAccountId, amountCents: input.amountCents, occurredOn: input.occurredOn, description: names.business, category: CONTRIBUTION_BUSINESS_CATEGORY };
      const pInput = { accountId: input.personalAccountId, amountCents: input.amountCents, occurredOn: input.occurredOn, description: names.personal, category: CONTRIBUTION_PERSONAL_CATEGORY };
      this.validate(b.id, 'receita', bInput);
      this.validate(personal, 'despesa', pInput);
      const now = this.stamp();
      const businessId = this.id('reg');
      const personalId = this.id('reg');
      const base = { status: 'realizado' as const, currency: 'BRL' as const, commitmentId: null, invoice: null, receiptKey: null, createdBy: this.opts.actorId, version: 1, createdAt: now, updatedAt: now };
      this.records.set(businessId, { ...base, ...bInput, id: businessId, contextId: b.id, kind: 'receita', pairedRecordId: personalId });
      this.records.set(personalId, { ...base, ...pInput, id: personalId, contextId: personal, kind: 'despesa', pairedRecordId: businessId });
      this.saveOperation(key, 'criar_aporte_negocio', payload, { contextId: b.id, recordId: businessId, commitmentId: null, targetRecordId: personalId });
      return this.withdrawalResult(businessId, personalId);
    });
  }

  /**
   * Como set_business_profile (D-121, 0044): o tipo do negócio, ou null. Ordem: repetição; nao_encontrado; contexto_invalido;
   * sem_permissao (só quem administra); perfil_invalido. Não conta como anotação na atividade.
   */
  async setBusinessProfile(key: string, contextId: string, profile: BusinessProfile | null): Promise<BusinessContext> {
    return this.write(() => {
      const payload = [contextId, profile];
      const replayed = this.replay(key, 'definir_perfil_negocio', payload);
      if (replayed) return this.businessView(replayed.contextId);
      const b = this.ownedBusiness(contextId);
      if (profile !== null && !isBusinessProfile(profile)) throw new RepoError('perfil_invalido');
      this.biz.setProfile(b.id, profile);
      this.saveOperation(key, 'definir_perfil_negocio', payload, { contextId: b.id, recordId: null, commitmentId: null });
      return this.businessView(b.id);
    });
  }

  /**
   * Como set_business_partnership (D-123, 0046): a resposta da sociedade, ou null (limpa). Ordem: repetição; nao_encontrado;
   * contexto_invalido; sem_permissao (só quem administra); plus_indisponivel (Plus fechado). Não muda permissão nem conta como anotação.
   */
  async setBusinessPartnership(key: string, contextId: string, partnership: boolean | null): Promise<BusinessContext> {
    return this.write(() => {
      const payload = [contextId, partnership];
      const replayed = this.replay(key, 'definir_sociedade_negocio', payload);
      if (replayed) return this.businessView(replayed.contextId);
      const b = this.ownedBusiness(contextId);
      if (!this.biz.plusOpen()) throw new RepoError('plus_indisponivel');
      if (partnership !== null && typeof partnership !== 'boolean') throw new RepoError('resposta_invalida');
      this.biz.setPartnership(b.id, partnership);
      this.saveOperation(key, 'definir_sociedade_negocio', payload, { contextId: b.id, recordId: null, commitmentId: null });
      return this.businessView(b.id);
    });
  }

  /** Como move_record: gravado de novo no outro espaço (o Pessoal da pessoa ou o negócio dela) e o original sai, juntos. */
  async moveRecord(key: string, recordId: string, expectedVersion: number, targetContextId: string, accountId: string, category: string | null): Promise<FinancialRecord> {
    return this.write(() => {
      const cat = typeof category === 'string' && category.trim() !== '' ? category.trim() : null;
      const payload = [recordId, expectedVersion, targetContextId, accountId, cat];
      const replayed = this.replay(key, 'mover_lancamento', payload);
      if (replayed) return strip(this.records.get(replayed.recordId!)!);
      const r = this.liveRecord(recordId);
      if (r.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${r.version}`);
      if (!canMoveRecord(r)) throw new RepoError('lancamento_ligado');
      const personal = this.space?.personalContextId ?? null;
      const valid =
        personal !== null &&
        targetContextId !== r.contextId &&
        ((r.contextId === personal && this.biz.isBusiness(targetContextId)) || (targetContextId === personal && this.biz.isBusiness(r.contextId)));
      if (!valid) throw new RepoError('contexto_invalido');
      if (!this.canWrite(targetContextId)) throw new RepoError('sem_permissao');
      const input = { accountId, amountCents: r.amountCents, occurredOn: r.occurredOn, description: r.description, category: cat };
      validateCommon(input.amountCents, input.description, input.category);
      if (r.occurredOn > this.opts.today()) throw new RepoError('data_futura');
      const acc = this.accountsById.get(accountId);
      if (!acc || acc.deletedAt || acc.contextId !== targetContextId || acc.status !== 'ativa') throw new RepoError('conta_invalida');
      const now = this.stamp();
      this.records.set(r.id, { ...r, version: r.version + 1, updatedAt: now, deletedAt: now });
      const id = this.id('reg');
      // As marcas de nota e de quem pagou (D-122) não vão junto: move_record grava o lançamento novo sem elas (só entrada do negócio as tem).
      const { subcategory: _s, linkedPayment: _l, deletedAt: _d, hasInvoice: _h, payerKind: _p, ...rest } = r;
      const moved: StoredRecord = { ...rest, id, contextId: targetContextId, accountId, category: cat, createdBy: this.opts.actorId, version: 1, createdAt: now, updatedAt: now };
      this.records.set(id, moved);
      this.saveOperation(key, 'mover_lancamento', payload, { contextId: targetContextId, recordId: id, commitmentId: null, targetRecordId: r.id });
      return strip(moved);
    });
  }

  // ---------------------------------------------------------------------------
  // A receber do negócio (D-122): as quatro funções da migração 0045
  // ---------------------------------------------------------------------------

  /** O "a receber" como o app lê, com a entrada viva que o recebeu (valor, data e conta). */
  private toReceivable(v: StoredReceivable): Receivable {
    const { deletedAt: _d, deletedBy: _b, ...rest } = v;
    const r = v.status === 'recebido' ? [...this.records.values()].find((x) => x.receivableId === v.id && !x.deletedAt) : undefined;
    return { ...rest, received: r ? { recordId: r.id, amountCents: r.amountCents, receivedOn: r.occurredOn, accountId: r.accountId } : null };
  }

  /**
   * Como clarevo_lock_receivable: vivo e lido (nao_encontrado); com escrita e, para alterar e excluir (`change`), de quem anotou ou de quem
   * administra (sem_permissao).
   */
  private liveReceivable(id: string, change: boolean): StoredReceivable {
    const v = this.receivables.get(id);
    if (!v || v.deletedAt || !this.canRead(v.contextId)) throw new RepoError('nao_encontrado');
    if (!this.canWrite(v.contextId) || (change && v.createdBy !== this.opts.actorId && !this.biz.isOwner(v.contextId, this.opts.actorId))) {
      throw new RepoError('sem_permissao');
    }
    return v;
  }

  private bumpReceivable(id: string, changes: Partial<StoredReceivable>, now: string) {
    const v = this.receivables.get(id)!;
    this.receivables.set(id, { ...v, ...changes, version: v.version + 1, updatedAt: now });
  }

  /** Como a leitura de business_receivables (RLS): os em aberto (pela data) e os recebidos mudados por último (até RECEIVED_READ_LIMIT). */
  async listReceivables(contextId: string): Promise<Receivable[]> {
    return this.read(() => {
      if (!this.canRead(contextId)) return [];
      const live = [...this.receivables.values()].filter((v) => !v.deletedAt && v.contextId === contextId);
      const open = live
        .filter((v) => v.status === 'aberto')
        .sort((a, b) => a.expectedOn.localeCompare(b.expectedOn) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
      const received = live
        .filter((v) => v.status === 'recebido')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
        .slice(0, RECEIVED_READ_LIMIT);
      return [...open, ...received].map((v) => this.toReceivable(v));
    });
  }

  async getReceivable(id: string): Promise<Receivable | null> {
    return this.read(() => {
      const v = this.receivables.get(id);
      return v && !v.deletedAt && this.canRead(v.contextId) ? this.toReceivable(v) : null;
    });
  }

  /** Como create_receivable. Ordem: repetição; nao_encontrado; contexto_invalido; sem_permissao; os campos. */
  async createReceivable(key: string, contextId: string, input: ReceivableInput): Promise<Receivable> {
    return this.write(() => {
      const n = normalizeReceivableInput(input);
      const payload = [contextId, n.kind, n.description, n.amountCents, n.expectedOn, n.category, n.debtor];
      const replayed = this.replay(key, 'criar_a_receber', payload);
      if (replayed) return this.toReceivable(this.receivables.get(replayed.receivableId!)!);
      if (!contextId || !this.canRead(contextId)) throw new RepoError('nao_encontrado');
      if (!this.liveBusiness(contextId)) throw new RepoError('contexto_invalido');
      if (!this.canWrite(contextId)) throw new RepoError('sem_permissao');
      const bad = receivableInputError(n);
      if (bad) throw new RepoError(bad);
      const now = this.stamp();
      const v: StoredReceivable = { id: this.id('rec'), contextId, ...n, status: 'aberto', createdBy: this.opts.actorId, version: 1, createdAt: now, updatedAt: now };
      this.receivables.set(v.id, v);
      this.saveOperation(key, 'criar_a_receber', payload, { contextId, recordId: null, commitmentId: null, receivableId: v.id });
      return this.toReceivable(v);
    });
  }

  /** Como update_receivable. Ordem: repetição; o "a receber" (nao_encontrado, sem_permissao); versão; ja_recebido; os campos. */
  async updateReceivable(key: string, id: string, expectedVersion: number, input: ReceivableInput): Promise<Receivable> {
    return this.write(() => {
      const n = normalizeReceivableInput(input);
      const payload = [id, expectedVersion, n.kind, n.description, n.amountCents, n.expectedOn, n.category, n.debtor];
      const replayed = this.replay(key, 'alterar_a_receber', payload);
      if (replayed) return this.toReceivable(this.receivables.get(replayed.receivableId!)!);
      const v = this.liveReceivable(id, true);
      if (v.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${v.version}`);
      if (v.status !== 'aberto') throw new RepoError('ja_recebido');
      const bad = receivableInputError(n);
      if (bad) throw new RepoError(bad);
      this.bumpReceivable(id, n, this.stamp());
      this.saveOperation(key, 'alterar_a_receber', payload, { contextId: v.contextId, recordId: null, commitmentId: null, receivableId: id });
      return this.toReceivable(this.receivables.get(id)!);
    });
  }

  /** Como delete_receivable: exclusão lógica, só em aberto. */
  async deleteReceivable(key: string, id: string, expectedVersion: number): Promise<Receivable> {
    return this.write(() => {
      const payload = [id, expectedVersion];
      const replayed = this.replay(key, 'excluir_a_receber', payload);
      if (replayed) return this.toReceivable(this.receivables.get(replayed.receivableId!)!);
      const v = this.liveReceivable(id, true);
      if (v.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${v.version}`);
      if (v.status !== 'aberto') throw new RepoError('ja_recebido');
      const now = this.stamp();
      this.bumpReceivable(id, { deletedAt: now, deletedBy: this.opts.actorId }, now);
      this.saveOperation(key, 'excluir_a_receber', payload, { contextId: v.contextId, recordId: null, commitmentId: null, receivableId: id });
      return this.toReceivable(this.receivables.get(id)!);
    });
  }

  /**
   * Como receive_receivable: a entrada comum no negócio (a descrição e a categoria do "a receber", o valor, a data e a conta confirmados),
   * ligada, e o "a receber" passa a recebido. Ordem: repetição; o "a receber" (nao_encontrado, sem_permissao); versão; ja_recebido; as
   * regras de createRecord.
   */
  async receiveReceivable(key: string, id: string, expectedVersion: number, input: ReceiveInput): Promise<ReceivableReceiveWrite> {
    return this.write(() => {
      const payload = [id, expectedVersion, input.accountId, input.amountCents, input.receivedOn];
      const replayed = this.replay(key, 'receber_a_receber', payload);
      if (replayed) return { receivable: this.toReceivable(this.receivables.get(replayed.receivableId!)!), record: strip(this.records.get(replayed.recordId!)!) };
      const v = this.liveReceivable(id, false);
      if (v.version !== expectedVersion) throw new RepoError('versao_desatualizada', undefined, `versao_atual=${v.version}`);
      if (v.status !== 'aberto') throw new RepoError('ja_recebido');
      const recordInput: RecordInput = { accountId: input.accountId, amountCents: input.amountCents, occurredOn: input.receivedOn, description: v.description, category: v.category };
      this.validate(v.contextId, 'receita', recordInput);
      const now = this.stamp();
      const record: StoredRecord = {
        id: this.id('reg'),
        contextId: v.contextId,
        kind: 'receita',
        status: 'realizado',
        currency: 'BRL',
        ...recordInput,
        commitmentId: null,
        invoice: null,
        receiptKey: null,
        receivableId: v.id,
        createdBy: this.opts.actorId,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      this.records.set(record.id, record);
      this.bumpReceivable(id, { status: 'recebido' }, now);
      this.saveOperation(key, 'receber_a_receber', payload, { contextId: v.contextId, recordId: record.id, commitmentId: null, receivableId: id });
      return { receivable: this.toReceivable(this.receivables.get(id)!), record: strip(record) };
    });
  }

  // ---------------------------------------------------------------------------
  // Negócio compartilhado (D-116, Clarevo Plus; D-120): as sete funções da migração 0043 e plus_status, sobre o hub dos negócios
  // ---------------------------------------------------------------------------

  /** Uma chave já usada por outra operação da pessoa (fora destas ações) é chave_reutilizada: o espaço de chaves é um só. */
  private businessPeopleKey(key: string) {
    const prev = this.operations.get(key);
    if (prev && !isBusinessPeopleAction(prev.action)) throw new RepoError('chave_reutilizada');
  }

  /** Marca a chave como usada, uma vez (a repetição não grava de novo). Não conta como anotação na atividade. */
  private businessPeopleDone(key: string, action: BusinessPeopleAction, contextId: string) {
    if (this.operations.has(key)) return;
    this.operations.set(key, {
      action,
      hash: '',
      contextId,
      recordId: null,
      commitmentId: null,
      seriesId: null,
      referenceId: null,
      budgetId: null,
      goalId: null,
      movementId: null,
      cardId: null,
      entryId: null,
      accountId: null,
      importResult: null,
    });
  }

  /**
   * A "Conta do negócio" no repositório de quem entra: no banco, todas as pessoas do negócio usam a conta que nasceu com ele; aqui cada
   * pessoa guarda no próprio repositório o que anota no negócio, com uma conta de apoio de mesmo nome.
   */
  private ensureBusinessAccount(contextId: string) {
    if (this.liveAccounts().some((a) => a.contextId === contextId)) return;
    const account: StoredAccount = {
      id: this.id('conta'),
      contextId,
      name: BUSINESS_DEFAULT_ACCOUNT,
      currency: 'BRL',
      initialBalanceCents: null,
      kind: 'banco',
      status: 'ativa',
      isDefault: true,
      version: 1,
      createdBy: this.opts.actorId,
      createdAt: this.stamp(),
    };
    this.accountsById.set(account.id, account);
  }

  /**
   * Como clarevo_unlink_withdrawals (0043): as retiradas entre o negócio e o Pessoal desta pessoa deixam de ser ligadas (os dois lados viram
   * lançamentos comuns; valores, datas e versões ficam). O hub chama quando a pessoa sai ou é removida.
   */
  private unlinkBusinessWithdrawals(contextId: string) {
    const personal = this.ownPersonal;
    if (!personal) return;
    const pairs = [...this.records.values()].filter((r) => {
      if (!isWithdrawal(r)) return false;
      const other = this.records.get(r.pairedRecordId!);
      return Boolean(other && ((r.contextId === contextId && other.contextId === personal) || (r.contextId === personal && other.contextId === contextId)));
    });
    if (pairs.length === 0) return;
    const now = this.stamp();
    for (const r of pairs) {
      const { pairedRecordId: _p, ...rest } = r;
      this.records.set(r.id, { ...rest, updatedAt: now });
    }
  }

  /** plus_status: a chave do Plus (fechada por padrão). */
  async getPlusStatus(): Promise<PlusStatus> {
    return this.read(() => ({ open: this.biz.plusOpen() }));
  }

  /**
   * As pessoas do negócio, com a mesma regra de compatibilidade do app (D-120): a lista com o Plus aberto, para quem não administra ou
   * quando há (ou houve) outras pessoas, mesmo com o Plus fechado depois; os convites só para quem administra e só com o Plus aberto. Com o
   * Plus fechado e ninguém mais, só a própria pessoa, administrando. Sem vínculo ativo: nao_encontrado.
   */
  async getBusinessPeople(contextId: string): Promise<BusinessPeople> {
    return this.read(() => {
      const plusOpen = this.biz.plusOpen();
      const role = this.biz.roleOf(contextId, this.opts.actorId);
      if (!role) throw new RepoError('nao_encontrado');
      if (plusOpen || role !== 'titular' || this.biz.hasOthers(contextId, this.opts.actorId)) {
        const view = this.biz.peopleOf(contextId, this.opts.actorId)!;
        return { role: view.role, members: view.members, invites: plusOpen ? view.invites : [], plusOpen };
      }
      return { role, members: [this.biz.selfView(contextId, this.opts.actorId)!], invites: [], plusOpen };
    });
  }

  async createBusinessInvite(key: string, contextId: string, role: BusinessInviteRole): Promise<BusinessInviteWrite> {
    return this.write(() => {
      this.businessPeopleKey(key);
      const r = this.biz.createInvite(this.opts.actorId, key, contextId, role, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'criar_convite_negocio', contextId);
      return r;
    });
  }

  async cancelBusinessInvite(key: string, inviteId: string): Promise<BusinessInvite> {
    return this.write(() => {
      this.businessPeopleKey(key);
      const r = this.biz.cancelInvite(this.opts.actorId, key, inviteId, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'cancelar_convite_negocio', r.contextId);
      return r;
    });
  }

  async previewBusinessInvite(code: string): Promise<BusinessInvitePreview> {
    return this.read(() => this.biz.preview(code));
  }

  async acceptBusinessInvite(key: string, code: string): Promise<BusinessJoin> {
    return this.write(() => {
      this.businessPeopleKey(key);
      // Sem o Pessoal, a pessoa ainda não existe no banco (sem_permissao), mesmo que o hub a conheça de outro repositório.
      if (!this.space) throw new RepoError('sem_permissao');
      const joined = this.biz.accept(this.opts.actorId, key, code);
      this.ensureBusinessAccount(joined.context.id);
      this.businessPeopleDone(key, 'aceitar_convite_negocio', joined.context.id);
      return joined;
    });
  }

  async leaveBusiness(key: string, contextId: string): Promise<void> {
    return this.write(() => {
      this.businessPeopleKey(key);
      this.biz.leave(this.opts.actorId, key, contextId, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'sair_negocio', contextId);
    });
  }

  async removeBusinessMember(key: string, contextId: string, personId: string): Promise<void> {
    return this.write(() => {
      this.businessPeopleKey(key);
      this.biz.remove(this.opts.actorId, key, contextId, personId, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'remover_membro_negocio', contextId);
    });
  }

  async setBusinessMemberRole(key: string, contextId: string, personId: string, role: BusinessMemberRole): Promise<void> {
    return this.write(() => {
      this.businessPeopleKey(key);
      this.biz.setRole(this.opts.actorId, key, contextId, personId, role, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'alterar_papel_negocio', contextId);
    });
  }

  /** transfer_business_admin (D-123): quem administrava passa a "Anota e vê", e a pessoa escolhida passa a administrar. */
  async transferBusinessAdmin(key: string, contextId: string, personId: string): Promise<void> {
    return this.write(() => {
      this.businessPeopleKey(key);
      this.biz.transfer(this.opts.actorId, key, contextId, personId, this.readsOutsideBusiness);
      this.businessPeopleDone(key, 'transferir_administracao_negocio', contextId);
    });
  }

  /** my_accounting_businesses (D-123): os negócios que a pessoa acompanha como Contabilidade, por nome. */
  async listAccountingBusinesses(): Promise<AccountingBusiness[]> {
    return this.read(() => this.biz.accountingOf(this.opts.actorId));
  }

  // ---------------------------------------------------------------------------
  // Excluir minha conta (D-058): delete_my_account, da migração 0015
  // ---------------------------------------------------------------------------

  /**
   * Os contextos de Família em que este repositório tem dados (o que a pessoa anotou ali). A "Conta principal" que cada pessoa guarda
   * ao entrar na Família é só um apoio da memória (no banco, só quem cria a Família tem uma) e não conta como anotação.
   */
  private authoredFamilyContexts(): Set<string> {
    const ids = new Set<string>();
    const personal = this.ownPersonal;
    const add = (contextId: string) => {
      if (contextId !== personal && !this.biz.isBusiness(contextId)) ids.add(contextId);
    };
    for (const r of this.records.values()) add(r.contextId);
    for (const c of this.commitments.values()) add(c.contextId);
    for (const x of this.seriesById.values()) add(x.contextId);
    for (const x of this.incomeRefs.values()) add(x.contextId);
    for (const x of this.budgets.values()) add(x.contextId);
    for (const x of this.limits.values()) add(x.contextId);
    for (const x of this.goals.values()) add(x.contextId);
    for (const x of this.goalMovements.values()) add(x.contextId);
    for (const x of this.cards.values()) add(x.contextId);
    for (const x of this.cardEntries.values()) add(x.contextId);
    for (const a of this.accountsById.values()) if (a.name !== 'Conta principal') add(a.contextId);
    return ids;
  }

  /**
   * Os negócios de outras pessoas em que este repositório tem dados (o que a pessoa anotou ali). A "Conta do negócio" que cada pessoa
   * guarda ao entrar é só um apoio da memória e não conta como anotação.
   */
  private authoredBusinessContexts(): Set<string> {
    const ids = new Set<string>();
    const add = (contextId: string) => {
      const b = this.biz.business(contextId);
      if (b && b.ownerId !== this.opts.actorId) ids.add(contextId);
    };
    for (const r of this.records.values()) add(r.contextId);
    for (const c of this.commitments.values()) add(c.contextId);
    for (const x of this.seriesById.values()) add(x.contextId);
    for (const x of this.budgets.values()) add(x.contextId);
    for (const x of this.cards.values()) add(x.contextId);
    for (const x of this.cardEntries.values()) add(x.contextId);
    return ids;
  }

  /**
   * Ordem do banco: confirmação exata (confirmacao_invalida); conta já excluída (repetir responde sem erro e sem efeito); chave já
   * usada em outra operação (chave_reutilizada); transferir_antes (titular com outras pessoas ativas). Depois apaga de verdade
   * tudo o que este repositório guarda, encerra a licença ativa e tira a pessoa da Família e da empresa. O que cada pessoa anotou na
   * Família fica no repositório dela, então aqui some junto; a autoria "Pessoa que saiu" só existe de verdade no banco, onde as
   * anotações da Família são compartilhadas (conferida em 99_exclusao.sql).
   */
  async deleteMyAccount(confirmation: string, key: string): Promise<void> {
    return this.write(() => {
      if (confirmation !== DELETE_CONFIRMATION_WORD) throw new RepoError('confirmacao_invalida');
      if (this.deleted) return;
      if (this.operations.has(key)) throw new RepoError('chave_reutilizada');
      this.hub.assertCanErase(this.opts.actorId);
      // Negócio compartilhado (0043): quem administra um negócio com outras pessoas ativas remove as pessoas antes.
      this.biz.assertCanErase(this.opts.actorId);
      this.hub.erase(this.opts.actorId, this.authoredFamilyContexts());
      this.biz.erase(this.opts.actorId, this.authoredBusinessContexts());
      this.company.erasePerson(this.opts.actorId);
      this.records.clear();
      this.commitments.clear();
      this.seriesById.clear();
      this.terms.clear();
      this.operations.clear();
      this.activity.clear();
      this.reviews.clear();
      this.monthChecks.clear();
      this.incomeRefs.clear();
      this.budgets.clear();
      this.limits.clear();
      this.goals.clear();
      this.goalMovements.clear();
      this.savingsChecks.clear();
      this.goalImages.clear();
      this.reachedMarks.clear();
      this.levelStartedOn = null;
      this.levelLastNoteOn = null;
      this.signupSource = null;
      this.chatCodes = {};
      this.cards.clear();
      this.cardEntries.clear();
      this.accountsById.clear();
      this.investments.clear();
      this.investmentMovements.clear();
      this.investmentPlans.clear();
      this.receivables.clear();
      this.space = null;
      this.deleted = true;
    });
  }

  // ---------------------------------------------------------------------------
  // Empresas (D-056): as sete funções da migração 0014, sobre o hub compartilhado
  // ---------------------------------------------------------------------------

  /** Uma chave já usada por outra operação da pessoa (fora da empresa) é chave_reutilizada: o espaço de chaves é um só. */
  private companyKey(key: string) {
    const prev = this.operations.get(key);
    if (prev && !isCompanyAction(prev.action)) throw new RepoError('chave_reutilizada');
  }

  /** Marca a chave como usada, uma vez (a repetição não grava de novo). Não tem contexto financeiro nem conta como anotação. */
  private companyDone(key: string, action: CompanyAction) {
    if (this.operations.has(key)) return;
    this.operations.set(key, {
      action,
      hash: '',
      contextId: '',
      recordId: null,
      commitmentId: null,
      seriesId: null,
      referenceId: null,
      budgetId: null,
      goalId: null,
      movementId: null,
      cardId: null,
      entryId: null,
      accountId: null,
      importResult: null,
    });
  }

  async listAdministeredCompanies(): Promise<CompanyOverview[]> {
    return this.read(() => this.company.listAdministered(this.opts.actorId));
  }

  async getCompanyUsage(organizationId: string): Promise<CompanyUsage> {
    return this.read(() => this.company.usage(this.opts.actorId, organizationId));
  }

  async inviteLicenses(key: string, contractId: string, emails: readonly string[]): Promise<LicenseInviteWrite> {
    return this.write(() => {
      this.companyKey(key);
      const r = this.company.invite(this.opts.actorId, key, contractId, emails);
      this.companyDone(key, 'convidar_licencas');
      return r;
    });
  }

  async renewLicenseInvite(key: string, licenseId: string): Promise<LicenseRenewWrite> {
    return this.write(() => {
      this.companyKey(key);
      const r = this.company.renew(this.opts.actorId, key, licenseId);
      this.companyDone(key, 'renovar_convite_licenca');
      return r;
    });
  }

  async cancelLicenseInvite(key: string, licenseId: string): Promise<License> {
    return this.write(() => {
      this.companyKey(key);
      const r = this.company.cancel(this.opts.actorId, key, licenseId);
      this.companyDone(key, 'cancelar_convite_licenca');
      return r;
    });
  }

  async endLicense(key: string, licenseId: string): Promise<License> {
    return this.write(() => {
      this.companyKey(key);
      const r = this.company.end(this.opts.actorId, key, licenseId);
      this.companyDone(key, 'encerrar_licenca');
      return r;
    });
  }

  async previewLicenseInvite(code: string): Promise<BenefitPreview> {
    return this.read(() => this.company.preview(this.opts.actorId, code));
  }

  async acceptLicense(key: string, code: string): Promise<Benefit> {
    return this.write(() => {
      this.companyKey(key);
      const r = this.company.accept(this.opts.actorId, key, code);
      this.companyDone(key, 'aceitar_licenca');
      return r;
    });
  }

  async getMyBenefit(): Promise<Benefit | null> {
    return this.read(() => this.company.myBenefit(this.opts.actorId));
  }

  /** Foto do perfil (person_photos, 0038): só a da pessoa desta memória; a versão segue depois de remover. */
  private myPhoto: { photo: ProfilePhoto | null; version: number; updatedAt: string } | null = null;

  /** Como my_photo. */
  async getMyPhoto(): Promise<ProfilePhotoRead> {
    return this.read(() => (this.myPhoto ? { version: this.myPhoto.version, photo: this.myPhoto.photo ? { ...this.myPhoto.photo } : null } : { version: 0, photo: null }));
  }

  /** Como set_my_photo. Ordem: foto_invalida; foto_grande; versão (detalhe versao_atual=n). Não passa por operação. */
  async setMyPhoto(base64: string | null, expectedVersion: number): Promise<ProfilePhotoState> {
    return this.read(() => {
      const photo = base64 === null ? null : base64.replace(/\s+/g, '');
      let mime: ProfilePhoto['mime'] | null = null;
      if (photo !== null) {
        mime = goalPhotoMime(photo);
        if (base64Bytes(photo) < 1 || mime === null) throw new RepoError('foto_invalida');
        if (base64Bytes(photo) > PROFILE_PHOTO_MAX_BYTES) throw new RepoError('foto_grande');
      }
      const current = this.myPhoto?.version ?? 0;
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion !== current) {
        throw new RepoError('versao_desatualizada', undefined, `versao_atual=${current}`);
      }
      const next = photo !== null && mime !== null ? { mime, base64: photo } : null;
      // Sem linha, remover não faz nada; com linha, a versão sobe também ao remover.
      if (!this.myPhoto && !next) return { hasPhoto: false, version: 0, updatedAt: null };
      this.myPhoto = { photo: next, version: current + 1, updatedAt: this.stamp() };
      return { hasPhoto: next !== null, version: this.myPhoto.version, updatedAt: this.myPhoto.updatedAt };
    });
  }

  /** Aceites dos termos (legal_acceptances), por versão. */
  private legal: Map<number, string> | null = null;

  private legalRows(): Map<number, string> {
    if (!this.legal) {
      this.legal = new Map();
      const start = this.opts.legalAccepted === undefined ? 1 : this.opts.legalAccepted;
      if (start !== null) this.legal.set(start, `${this.opts.today()}T12:00:00.000Z`);
    }
    return this.legal;
  }

  private legalResult(): LegalAcceptance {
    const rows = this.legalRows();
    const version = rows.size ? Math.max(...rows.keys()) : null;
    // Como o banco (0055): `current` é a vigente para quem já tem conta (1 até a 0057); aceitar vai de 1 até a mais nova.
    return { current: this.opts.legalCurrent ?? 1, version, acceptedAt: version === null ? null : rows.get(version)! };
  }

  async getLegalAcceptance(): Promise<LegalAcceptance> {
    return this.read(() => this.legalResult());
  }

  async acceptLegalTerms(key: string, version: number): Promise<LegalAcceptance> {
    return this.read(() => {
      if (!key) throw new RepoError('chave_reutilizada');
      if (!Number.isInteger(version) || version < 1 || version > LEGAL_LATEST_VERSION) throw new RepoError('versao_invalida');
      const rows = this.legalRows();
      if (!rows.has(version)) rows.set(version, this.stamp());
      return this.legalResult();
    });
  }

  /**
   * Registro de acesso (A5): a demonstração nunca chama (`access-log.tsx`); aqui só conta as chamadas, para os testes e o roteiro de telas
   * provarem isso. Nada é guardado.
   */
  accessLogCalls = 0;

  async logAppAccess(): Promise<void> {
    this.accessLogCalls += 1;
  }

  /**
   * Os marcos do nível da conta (D-095 e D-111), pelo que há na memória e pelas operações gravadas (as mesmas ações do banco). "Três meses
   * diferentes" aqui usa o mês dos lançamentos (a memória não guarda a hora de cada operação, só o dia).
   */
  async getAccountMarks(): Promise<AccountMarks> {
    return this.read(() => {
      // A mesma leitura de my_account_marks (migrações 0034 e 0041): o que a pessoa já fez, pelas operações e pelo que existe; e o que já
      // foi alcançado fica guardado (reachedMarks), para o nível voltar a ele quando a pessoa volta a anotar.
      const ops = [...this.operations.values()];
      const acts = new Set<string>(ops.map((o) => o.action));
      const has = (...actions: string[]) => actions.some((a) => acts.has(a));
      const recs = [...this.records.values()];
      // Movimento registrado num investimento já criado (o aporte e o valor do cadastro vêm com criar_investimento, não contam).
      const movement = (kind: string) =>
        ops.some((o) => o.action === 'registrar_movimento_investimento' && o.movementId !== null && this.investmentMovements.get(o.movementId)?.kind === kind);
      // O rendimento gravado pelo recebimento ligado ao investimento (D-107), que entra pela ação do recebimento (criar ou editar): conta
      // nos recebimentos criados pela pessoa, como no banco (revisão de 17/11/2026).
      const linkedIncome = recs.some(
        (r) =>
          !r.deletedAt &&
          r.kind === 'receita' &&
          r.createdBy === this.opts.actorId &&
          !!r.investmentMovementId &&
          this.investmentMovements.get(r.investmentMovementId)?.kind === 'rendimento',
      );
      const live: AccountMarks = {
        gasto: recs.some((r) => r.kind === 'despesa') || this.cardEntries.size > 0 || has('criar_compra_cartao', 'pagar_compromisso', 'pagar_fatura'),
        recebimento: recs.some((r) => r.kind === 'receita'),
        // A conta de fatura (invoiceCardId) não é gasto fixo cadastrado pela pessoa.
        gasto_fixo: this.seriesById.size > 0 || [...this.commitments.values()].some((c) => !c.invoiceCardId) || has('criar_serie', 'criar_compromisso'),
        guardar: this.savingsChecks.size > 0 || has('responder_guardar'),
        meta: this.goals.size > 0 || has('criar_meta'),
        // O saldo inicial vem com a meta (criar_meta), não é aporte registrado.
        aporte: [...this.goalMovements.values()].some((m) => m.kind !== 'saldo_inicial') || has('registrar_movimento_meta'),
        orcamento: this.budgets.size > 0 || has('definir_orcamento_categoria'),
        renda: this.incomeRefs.size > 0 || has('definir_renda_referencia'),
        cartao: this.cards.size > 0 || has('criar_cartao'),
        investimento: this.investments.size > 0 || has('criar_investimento'),
        pagou: has('pagar_compromisso', 'pagar_fatura'),
        tres_meses: new Set(recs.map((r) => r.occurredOn.slice(0, 7))).size >= 3,
        importou: has('importar_extrato'),
        telegram: has('ligar_telegram'),
        familia: has('criar_familia', 'aceitar_convite_familia'),
        conta: has('criar_conta'),
        limite: has('definir_limite_comprometimento'),
        imagem: has('imagem_meta'),
        // Investimentos e reserva (D-111): investimentos só existem no Pessoal; a reserva com plano por mês vale em qualquer contexto.
        inv_aporte: movement('aporte'),
        inv_valor: movement('valor'),
        inv_rendimento: movement('rendimento') || linkedIncome,
        inv_plano: this.investmentPlans.size > 0 || has('definir_plano_investimentos'),
        inv_meta: [...this.investments.values()].some((i) => i.goalId !== null),
        reserva_plano: [...this.goals.values()].some(
          (g) => !g.deletedAt && g.goalType === 'emergencia' && g.status !== 'arquivada' && g.plannedMonthlyCents !== null && g.createdBy === this.opts.actorId,
        ),
      };
      for (const k of ACCOUNT_MARK_KEYS) if (live[k]) this.reachedMarks.add(k);
      return Object.fromEntries(ACCOUNT_MARK_KEYS.map((k) => [k, this.reachedMarks.has(k)])) as AccountMarks;
    });
  }

  /**
   * Os marcos e o tempo sem anotar (D-111), como my_account_marks(true): a primeira leitura começa a contagem (levelStartedOn); a última
   * anotação de gasto ou recebimento vem das operações gravadas (no Pessoal e na Família) e fica guardada. Os marcos vêm de
   * `this.getAccountMarks()`, para o teste de telas poder trocar só os marcos.
   */
  async getAccountLevel(): Promise<AccountLevelState> {
    const marks = await this.getAccountMarks();
    return this.read(() => {
      let last: IsoDate | null = null;
      for (const o of this.operations.values()) if (o.on && LEVEL_NOTE_ACTIONS.includes(o.action) && (last === null || o.on > last)) last = o.on;
      if (last !== null && (this.levelLastNoteOn === null || last > this.levelLastNoteOn)) this.levelLastNoteOn = last;
      if (this.levelStartedOn === null) this.levelStartedOn = this.opts.today();
      const since = this.levelLastNoteOn !== null && this.levelLastNoteOn > this.levelStartedOn ? this.levelLastNoteOn : this.levelStartedOn;
      return { marks, idleSince: since, lastNoteOn: this.levelLastNoteOn };
    });
  }

  /**
   * Só para a demonstração (cenário FICTÍCIO 'nivel', D-111): a regra da queda passa a contar para a pessoa em `day`, como se o app com a
   * regra tivesse lido o nível nesse dia. Nunca é chamado numa conta de verdade.
   */
  startLevelCountForDemo(day: IsoDate) {
    this.levelStartedOn = day;
  }

  async getMyAccess(): Promise<Access> {
    return this.read(() => {
      // Benefício da empresa (D-056): vale enquanto a licença está ativa e, depois do fim, até o acesso pleno acabar (30 dias), como o
      // direito ao plano no banco.
      const b = this.company.myBenefit(this.opts.actorId);
      const now = Date.parse(`${this.opts.today()}T12:00:00.000Z`);
      if (b && (b.status === 'ativa' || (b.accessUntil !== null && Date.parse(b.accessUntil) > now))) {
        return { status: 'beneficio', plan: b.plan, until: b.accessUntil, canWrite: true, provider: null };
      }
      return this.opts.access?.() ?? FULL_ACCESS;
    });
  }

  // Assinatura na web (D-084): só existe com o Supabase e o Asaas; na demonstração e nos testes, indisponível.
  async startWebSubscription(_plan: PlanKind, _period?: BillingPeriod): Promise<WebSubscriptionStart> {
    return { result: 'indisponivel' };
  }

  async cancelWebSubscription(): Promise<WebSubscriptionCancel> {
    return 'indisponivel';
  }

  async startPixPayment(_plan: PlanKind, _period?: BillingPeriod): Promise<WebSubscriptionStart> {
    return { result: 'indisponivel' };
  }

  async getWebSubscriptionStatus(): Promise<WebSubscriptionStatus | null> {
    return null;
  }

  // Na demonstração e nos testes, ninguém assina na web: nenhum direito pela web.
  async getOwnWebEntitlements(): Promise<OwnWebEntitlement[]> {
    return [];
  }

  // A desistência em 7 dias (D-131, item F): só existe com o Supabase e o Asaas; na demonstração e nos testes, nada a oferecer.
  async getWebWithdrawal(): Promise<WebWithdrawalState | null> {
    return null;
  }

  async requestWebWithdrawal(): Promise<WebWithdrawalResult> {
    return { result: 'indisponivel' };
  }

  // Assinatura pelas lojas (D-090): só existe com o Supabase, as lojas e o RevenueCat; na demonstração e nos testes, indisponível.
  async syncStoreSubscription(): Promise<StoreSync> {
    return 'indisponivel';
  }

  async forgetStoreCustomer(_usedHere: boolean): Promise<StoreForget> {
    return 'indisponivel';
  }
}

function validateCommon(amountCents: Cents, description: string, category: string | null) {
  if (!Number.isSafeInteger(amountCents) || amountCents < 1) throw new RepoError('valor_invalido');
  if (amountCents > MAX_RECORD_CENTS) throw new RepoError('valor_acima_do_limite');
  if (description.length === 0) throw new RepoError('descricao_obrigatoria');
  if ([...description].length > 80) throw new RepoError('descricao_longa');
  if (category && [...category].length > 40) throw new RepoError('categoria_invalida');
}

function isRecordAction(action: Operation['action']): action is RecordAction {
  return action === 'criar' || action === 'editar' || action === 'excluir';
}

function isSeriesAction(action: Operation['action']): action is SeriesAction {
  return SERIES_ACTIONS.includes(action);
}

function isGoalAction(action: Operation['action']): action is GoalAction {
  return GOAL_ACTIONS.includes(action);
}

function isAccountAction(action: Operation['action']): action is AccountAction {
  return ACCOUNT_ACTIONS.includes(action);
}

function isCardAction(action: Operation['action']): action is CardAction {
  return CARD_ACTIONS.includes(action);
}

function isCommitmentAction(action: Operation['action']): action is CommitmentAction {
  return COMMITMENT_ACTIONS.includes(action);
}

/**
 * Igualdade de conjuntos {id, versão}, como `atual @> esperado and esperado @> atual` no banco:
 * ordem e repetição não importam; item sem versão, versão em texto ou lista ausente são recusados.
 */
function sameAffected(actual: readonly AffectedRef[], expected: unknown): boolean {
  if (!Array.isArray(expected)) return false;
  const keyOf = (e: unknown) => {
    const ref = e as Partial<AffectedRef> | null;
    return ref && typeof ref.id === 'string' && Number.isSafeInteger(ref.version) ? `${ref.id}|${ref.version}` : null;
  };
  const exp = new Set<string>();
  for (const e of expected) {
    const k = keyOf(e);
    if (k === null) return false;
    exp.add(k);
  }
  const act = new Set(actual.map((a) => `${a.id}|${a.version}`));
  return exp.size === act.size && [...exp].every((k) => act.has(k));
}

/** Só id e versão entram no hash, nessa ordem (o jsonb do banco também ignora a ordem das chaves). */
function normalizeRefs(refs: readonly AffectedRef[] | null): AffectedRef[] | null {
  return Array.isArray(refs) ? refs.map((r) => ({ id: r?.id, version: r?.version })) : null;
}

const byDue = (a: StoredCommitment, b: StoredCommitment) =>
  a.dueOn.localeCompare(b.dueOn) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

function trimCategory(category: string | null): string | null {
  return category?.trim() ? category.trim() : null;
}

/** Só os campos do formulário: nada de fora (id, versão, vínculo) entra no registro nem no hash. */
function normalize(input: RecordInput): RecordInput {
  return {
    accountId: input.accountId,
    amountCents: input.amountCents,
    occurredOn: input.occurredOn,
    description: input.description.trim(),
    category: trimCategory(input.category),
  };
}

/**
 * O mês seguinte (D-089 A) guardado só quando ligado: o registro sem a marca fica como antes (sem a propriedade), igual ao que
 * `toRecord` lê do banco.
 */
function withNextMonth<T extends object>(record: T, nextMonth: boolean): T & { nextMonth?: boolean } {
  const { nextMonth: _old, ...rest } = record as T & { nextMonth?: boolean };
  return (nextMonth ? { ...rest, nextMonth: true } : rest) as T & { nextMonth?: boolean };
}

/**
 * Subcategoria e rendimento de investimento (D-107) guardados só quando existem: o registro sem eles fica como antes (sem as
 * propriedades), igual ao que `toRecord` lê do banco.
 */
function withRecordExtras<T extends object>(
  record: T,
  extras: { subcategory: string | null; investmentId: string | null; investmentMovementId: string | null },
): T {
  const { subcategory: _s, investmentId: _i, investmentMovementId: _m, ...rest } = record as T & {
    subcategory?: string | null;
    investmentId?: string | null;
    investmentMovementId?: string | null;
  };
  return {
    ...rest,
    ...(extras.subcategory !== null ? { subcategory: extras.subcategory } : {}),
    ...(extras.investmentId !== null && extras.investmentMovementId !== null
      ? { investmentId: extras.investmentId, investmentMovementId: extras.investmentMovementId }
      : {}),
  } as T;
}

/** A marca "ligado depois" (D-107) só quando verdadeira. */
function withLinkedPayment<T extends object>(record: T, linked: boolean): T {
  const { linkedPayment: _old, ...rest } = record as T & { linkedPayment?: boolean };
  return (linked ? { ...rest, linkedPayment: true } : rest) as T;
}

/** As marcas da entrada do negócio (D-122) guardadas só quando existem, como `toRecord` lê do banco. */
function withMarks<T extends object>(record: T, marks: RecordMarks | null): T {
  const { hasInvoice: _h, payerKind: _p, ...rest } = record as T & { hasInvoice?: boolean | null; payerKind?: string | null };
  return {
    ...rest,
    ...(marks && marks.hasInvoice !== null ? { hasInvoice: marks.hasInvoice } : {}),
    ...(marks && marks.payerKind !== null ? { payerKind: marks.payerKind } : {}),
  } as T;
}

function normalizeCommitment(input: CommitmentInput): CommitmentInput {
  return { description: input.description.trim(), amountCents: input.amountCents, dueOn: input.dueOn, category: trimCategory(input.category) };
}

function normalizeSeries(input: SeriesInput): SeriesInput {
  return {
    kind: input.kind,
    nature: input.nature,
    description: input.description.trim(),
    category: trimCategory(input.category),
    amountCents: input.amountCents,
    amountMode: input.amountMode,
    dueDay: input.dueDay,
    firstDueMonth: input.firstDueMonth,
    firstNumber: input.firstNumber,
    installmentTotal: input.installmentTotal,
    // Ausente vale como nulo (p_parts_per_year default null).
    partsPerYear: input.partsPerYear ?? null,
    lastMonth: input.lastMonth,
  };
}

function normalizeSeriesEdit(input: SeriesEditInput): SeriesEditInput {
  return {
    nature: input.nature,
    description: input.description.trim(),
    category: trimCategory(input.category),
    amountCents: input.amountCents,
    amountMode: input.amountMode,
    dueDay: input.dueDay,
  };
}

function normalizePayment(input: PaymentRequest): PaymentRequest {
  return { accountId: input.accountId, amountCents: input.amountCents, paidOn: input.paidOn, category: trimCategory(input.category) };
}

/** Pagar e desfazer sempre envolvem um gasto. */
function withRecord(w: CommitmentWrite): CommitmentWrite & { record: FinancialRecord } {
  if (!w.record) throw new RepoError('desconhecido');
  return { ...w, record: w.record };
}

function hash(payload: unknown) {
  return JSON.stringify(payload);
}

/** Campos de create_goal e update_goal aparados (nome; categoria não existe), na forma do hash. */
function normalizeGoalInput(input: GoalInput): GoalInput {
  return {
    goalType: input.goalType,
    name: typeof input.name === 'string' ? input.name.trim() : input.name,
    targetCents: input.targetCents ?? null,
    targetMonth: input.targetMonth ?? null,
    plannedMonthlyCents: input.plannedMonthlyCents ?? null,
    essentialBaseCents: input.essentialBaseCents ?? null,
    essentialMonths: input.essentialMonths ?? null,
    essentialBaseSource: input.essentialBaseSource ?? null,
  };
}

/** Argumentos da meta na ordem das funções do banco (p_goal_type ... p_essential_base_source). */
function goalPayload(g: GoalInput): unknown[] {
  return [g.goalType, g.name, g.targetCents, g.targetMonth, g.plannedMonthlyCents, g.essentialBaseCents, g.essentialMonths, g.essentialBaseSource];
}

function normalizeMovementInput(input: GoalMovementInput): GoalMovementInput & { accountId: string | null } {
  return { amountCents: input.amountCents, occurredOn: input.occurredOn, note: normalizeGoalNote(input.note), accountId: input.accountId ?? null };
}

/** Conteúdo do movimento na forma do hash: a conta só entra quando informada (sem ela, o hash é o de antes da 0010). */
function movementPayload(norm: GoalMovementInput & { accountId: string | null }): unknown[] {
  return norm.accountId === null ? [norm.amountCents, norm.occurredOn, norm.note] : [norm.amountCents, norm.occurredOn, norm.note, norm.accountId];
}

const byMovementDesc = (a: StoredGoalMovement, b: StoredGoalMovement) =>
  b.occurredOn.localeCompare(a.occurredOn) || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

/** Campos do cartão na ordem das funções do banco (p_name ... p_limit_cents), na forma do hash. */
function cardPayload(c: CardInput): unknown[] {
  return [c.name, c.lastDigits, c.closingDay, c.dueDay, c.limitCents];
}

/** Lançamento aparado (descrição; categoria vazia vira nula), na forma do hash. */
function normalizeEntryInput(input: CardEntryInput): CardEntryInput {
  switch (input.kind) {
    case 'compra':
      return { kind: 'compra', ...normalizePurchaseInput(input) };
    case 'estorno':
      return { kind: 'estorno', ...normalizeRefundInput(input) };
    default:
      return { kind: input.kind, chargeType: input.chargeType, amountCents: input.amountCents, invoiceMonth: input.invoiceMonth } as CardEntryInput;
  }
}

/** Argumentos de update_card_entry depois da versão, na ordem da função: valor, data, descrição, categoria, parcelas, fatura, tipo do encargo. */
function entryPayload(input: CardEntryInput): unknown[] {
  switch (input.kind) {
    case 'compra':
      return [input.totalCents, input.purchasedOn, input.description, input.category, input.installments, null, null];
    case 'estorno':
      return [input.amountCents, null, input.description, input.category, null, input.invoiceMonth, null];
    default:
      return [input.amountCents, null, null, null, null, input.invoiceMonth, input.chargeType];
  }
}

/** Total de cada mês de fatura (parcelas, encargos e saldo anterior menos estornos, inclusive o automático), como clarevo_sync_card. */
function monthTotalsOf(entries: readonly Pick<CardEntry, 'kind' | 'amountCents' | 'installments' | 'invoiceMonth' | 'id'>[]): Map<IsoMonth, Cents> {
  const totals = new Map<IsoMonth, Cents>();
  const add = (month: IsoMonth, cents: Cents) => totals.set(month, (totals.get(month) ?? 0) + cents);
  for (const e of entries) {
    if (e.kind === 'compra') for (const p of purchaseInstallments(e)) add(p.invoiceMonth, p.amountCents);
    else add(e.invoiceMonth, e.kind === 'estorno' ? -e.amountCents : e.amountCents);
  }
  return totals;
}

/** Último mês com lançamento comum (tudo menos o estorno automático): parcela, encargo, estorno comum ou saldo anterior. */
function lastRegularMonthOf(entries: readonly Pick<CardEntry, 'kind' | 'sourceMonth' | 'installments' | 'invoiceMonth'>[]): IsoMonth | null {
  let last: IsoMonth | null = null;
  for (const e of entries) {
    if (e.kind === 'estorno' && e.sourceMonth !== null) continue;
    const m = addMonths(e.invoiceMonth, e.kind === 'compra' ? e.installments - 1 : 0);
    if (last === null || m > last) last = m;
  }
  return last;
}

/** Meses de fatura de um lançamento: as parcelas da compra, uma por mês, ou a fatura dele. */
function entryMonths(e: Pick<CardEntry, 'kind' | 'installments' | 'invoiceMonth'>): IsoMonth[] {
  return Array.from({ length: e.kind === 'compra' ? e.installments : 1 }, (_, i) => addMonths(e.invoiceMonth, i));
}

function stripEntry(e: StoredCardEntry): CardEntry {
  const { deletedAt: _deleted, deletedBy: _by, importKey: _import, ...rest } = e;
  return rest;
}

function stripAccount(a: StoredAccount): FinancialAccount {
  const { createdBy: _by, createdAt: _at, deletedAt: _deleted, deletedBy: _deletedBy, ...rest } = a;
  return rest;
}

function stripMovement(m: StoredGoalMovement): GoalMovement {
  const { deletedAt: _deleted, deletedBy: _by, ...rest } = m;
  return rest;
}

function stripBudget(b: StoredBudget): CategoryBudget {
  const { deletedAt: _deleted, deletedBy: _by, ...rest } = b;
  return rest;
}

function stripLimit(l: StoredLimit): CommitmentLimit {
  const { deletedAt: _deleted, deletedBy: _by, ...rest } = l;
  return rest;
}

function stripReference(r: StoredIncomeReference): IncomeReference {
  const { deletedAt: _deleted, deletedBy: _by, ...rest } = r;
  return rest;
}

function strip(r: StoredRecord): FinancialRecord {
  const { deletedAt: _deleted, importKey: _import, ...rest } = r;
  return rest;
}

/** Cópia profunda de dados simples (sem structuredClone, que o Hermes pode não ter). */
function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}
