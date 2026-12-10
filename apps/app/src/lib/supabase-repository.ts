import {
  ACCOUNT_KINDS,
  ACCOUNT_NAME_MAX,
  BUDGET_CATEGORIES,
  BUSINESS_BUDGET_CATEGORIES,
  budgetLinesToKeep,
  isBudgetCategoryName,
  BUDGET_MAX_CENTS,
  BUDGET_MIN_CENTS,
  ESSENTIAL_BASE_SOURCES,
  GOAL_MOVEMENT_KINDS,
  GOAL_NOTE_MAX,
  GOAL_STATUSES,
  GOAL_TYPES,
  MAX_RECORD_CENTS,
  NO_CATEGORY_LABEL,
  PARTS_PER_YEAR_MAX,
  INVITE_CODE_PATTERN,
  FAMILY_MAX_PEOPLE,
  FAMILY_DEPARTED_NAME,
  FAMILY_NEUTRAL_NAME,
  BUSINESS_ACCOUNTANT_MAX,
  BUSINESS_MAX_PEOPLE,
  BUSINESS_NEUTRAL_NAME,
  businessFirstNameOf,
  businessProfileOf,
  RepoError,
  SAVINGS_ANSWERS,
  SAVINGS_MIN_MONTHLY_CENTS,
  SEARCH_LIMIT,
  SIGNUP_SOURCES,
  searchTermPattern,
  activeAccounts,
  addMonths,
  normalizeInviteCode,
  normalizeLicenseCode,
  monthRange,
  receiptKeyValid,
  type AccountAction,
  type AccountInput,
  type AccountKind,
  type AccountStatus,
  type AffectedRef,
  type AmountMode,
  type Benefit,
  type BenefitContract,
  type BenefitPlan,
  type BenefitPreview,
  type Card,
  type CardAction,
  type CardChargeInput,
  type CardChargeType,
  type CardEntry,
  type CardEntryInput,
  type CardEntryKind,
  type CardInput,
  type CardPurchaseInput,
  type CardRefundInput,
  type CardStatus,
  type CardWrite,
  type CategoryBudget,
  type Cents,
  type Commitment,
  type CommitmentAction,
  type CommitmentInput,
  type CommitmentLimit,
  type CommitmentSeries,
  type CommitmentWrite,
  type CompanyOverview,
  type CompanyUsage,
  type ContextActivity,
  type FamilyInvite,
  type FamilyInviteWrite,
  type FamilyInvitePreview,
  type FamilyJoin,
  type FamilyMember,
  type FamilyOverview,
  type FamilyRole,
  type InviteRole,
  type FinancialAccount,
  type FinancialRecord,
  type Goal,
  type GoalAction,
  type GoalInput,
  type GoalMovement,
  type GoalMovementInput,
  type GoalMovementKind,
  type GoalStatus,
  type GoalValueSource,
  type GoalWrite,
  type ImportDestination,
  type ImportItem,
  type ImportResult,
  type IncomeReference,
  type InvoiceItem,
  type InvoicePaymentWrite,
  type LinkableRecord,
  type IsoDate,
  type IsoMonth,
  type License,
  type LicenseInviteResult,
  type LicenseInviteWrite,
  type LicenseRenewWrite,
  type LicenseStatus,
  type MonthBudgetRead,
  type MonthCheck,
  type MonthCheckKind,
  type MonthOverview,
  type NewGoalInput,
  type OccurrenceMode,
  type PaymentRequest,
  type PersonalSpace,
  type RecordInput,
  type RecordSearchFilter,
  type RecordKind,
  type ReceiptMatch,
  type RecordsRepository,
  type RepoErrorCode,
  type ReturnDecision,
  type ReturnReviewMark,
  type ReturnReviewState,
  type SavingsAnswer,
  type SavingsCheck,
  type SearchPage,
  type SeriesAction,
  type SubscriptionReviewWrite,
  type SeriesEditInput,
  type SeriesInput,
  type SeriesKind,
  type SeriesNature,
  type SeriesWrite,
  type SignupSource,
  type SignupSourceOption,
  type ChatChannel,
  type ChatCode,
  type ChatLinkState,
  type GoalImage,
  type GoalImageChoice,
  type ProfilePhoto,
  type ProfilePhotoRead,
  type ProfilePhotoState,
  type GoalOrderWrite,
  INVESTMENT_KINDS,
  INVESTMENT_MOVEMENT_KINDS,
  INVESTMENT_STATUSES,
  type Investment,
  type InvestmentInput,
  type InvestmentMovement,
  type InvestmentMovementInput,
  type InvestmentMovementKind,
  type InvestmentPlan,
  type PublicPrices,
  type TreasuryPrice,
  type TreasuryPrices,
  type FundQuoteResult,
  type InvestmentStatus,
  type InvestmentWrite,
  type MarketIndices,
  type NewInvestmentInput,
  type InvestmentDetails,
  EMPTY_INVESTMENT_DETAILS,
  INVESTMENT_INCOME_KINDS,
  INVESTMENT_INDEX_KINDS,
  INVESTMENT_LIQUIDITIES,
  INVESTMENT_SUBKINDS,
  investmentDetailsError,
  investmentPlanError,
  isGoalImageKey,
  parseAccess,
  parseStoreForget,
  parseStoreSync,
  parseAccountMarks,
  parseAccountLevelState,
  levelStateOf,
  parseWebSubscriptionCancel,
  parseWebSubscriptionStatus,
  parseOwnWebEntitlementsWithPlan,
  parseWebSubscriptionStart,
  parseWebWithdrawalResult,
  parseWebWithdrawalState,
  STORE_SUBSCRIPTION_FUNCTION,
  WEB_SUBSCRIPTION_FUNCTION,
  parseLegalAcceptance,
  type Access,
  type BillingPeriod,
  type PlanKind,
  type StoreForget,
  type StoreSync,
  type AccountMarks,
  type AccountLevelState,
  type WebSubscriptionCancel,
  type WebSubscriptionStatus,
  type OwnWebEntitlement,
  type WebSubscriptionStart,
  type WebWithdrawalResult,
  type WebWithdrawalState,
  type LegalAcceptance,
  type BusinessContext,
  type BusinessContribution,
  type BusinessContributionInput,
  type BusinessProfile,
  type BusinessWithdrawal,
  type BusinessWithdrawalInput,
  type AccountingBusiness,
  type BusinessInvite,
  type BusinessInvitePreview,
  type BusinessInviteRole,
  type BusinessInviteWrite,
  type BusinessJoin,
  type BusinessMember,
  type BusinessMemberRole,
  type BusinessPeople,
  type PlusStatus,
  isBusinessInviteRole,
  isBusinessRole,
  sortAccountingBusinesses,
  RECEIVED_READ_LIMIT,
  isPayerKind,
  isReceivableKind,
  marksPayload,
  type Receivable,
  type ReceivableInput,
  type ReceivableReceiveWrite,
  type ReceiveInput,
} from '@clarevo/core';
import type { SupabaseClient } from '@supabase/supabase-js';

import { accessRefused } from './access-refused';

// ---------------------------------------------------------------------------
// Repositório: leitura filtrada pelo banco (RLS), escrita só por funções com idempotência e versão.
// ---------------------------------------------------------------------------

/** Linha de financial_accounts (e retorno jsonb das cinco funções de contas). */
interface AccountRow {
  id: string;
  context_id: string;
  name: string;
  currency: string;
  status: AccountStatus;
  initial_balance_cents: number | null;
  kind: AccountKind;
  is_default: boolean;
  version: number;
}

const ACCOUNT_COLUMNS = 'id, context_id, name, currency, status, initial_balance_cents, kind, is_default, version';
/** Ações de contas: a conta em target_id. */
const ACCOUNT_ACTIONS: AccountAction[] = ['criar_conta', 'alterar_conta', 'conta_principal', 'situacao_conta', 'excluir_conta'];

interface RecordRow {
  id: string;
  context_id: string;
  account_id: string;
  kind: RecordKind;
  status: 'realizado';
  amount_cents: number;
  currency: 'BRL';
  occurred_on: string;
  description: string;
  category: string | null;
  commitment_id: string | null;
  /** Pagamento de fatura (pay_invoice): cartão e mês de vencimento (AAAA-MM-01); nulos nos outros gastos. */
  card_id: string | null;
  invoice_month: string | null;
  /** Resumo SHA-256 da chave da nota (64 hexadecimais minúsculos), nunca a chave. */
  receipt_key: string | null;
  /** Recebimento que conta no mês seguinte (D-089 A, migração 0030); ausente antes da 0030. */
  next_month?: boolean | null;
  /** Subcategoria, gasto ligado depois e rendimento de investimento (D-107, migração 20261117000002); ausentes antes dela. */
  subcategory?: string | null;
  linked_payment?: boolean | null;
  investment_id?: string | null;
  investment_movement_id?: string | null;
  /** Retirada para o Pessoal (D-113, migração 0042): o lançamento do outro lado; ausente antes dela. */
  paired_record_id?: string | null;
  /** A receber e as marcas da entrada do negócio (D-122, migração 0045); ausentes antes dela. */
  receivable_id?: string | null;
  has_invoice?: boolean | null;
  payer_kind?: string | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Colunas da visão commitment_items (conta a pagar + gasto vivo que a quitou + série, quando houver). */
interface CommitmentRow {
  id: string;
  context_id: string;
  description: string;
  amount_cents: number;
  currency: 'BRL';
  due_on: string;
  status: string;
  category: string | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  paid_record_id: string | null;
  paid_on: string | null;
  paid_amount_cents: number | null;
  paid_account_id: string | null;
  // Ocorrência de série (nulos na conta avulsa). Tipo, total de parcelas e parcelas por ano vêm da série pela junção.
  series_id: string | null;
  occurrence_number: number | null;
  series_override: boolean;
  amount_is_estimate: boolean;
  series_kind: SeriesKind | null;
  series_nature: SeriesNature | null;
  series_installment_total: number | null;
  /** Só na conta do ano (1 = cota única); nulo nas outras. */
  series_parts_per_year: number | null;
  /** Conta de fatura de cartão: cartão, mês de vencimento (AAAA-MM-01) e fechamento gravado; nulos nas outras contas. */
  card_id: string | null;
  invoice_month: string | null;
  card_closing_on: string | null;
}

/** Retorno (jsonb) das funções de conta a pagar. record: gasto criado (pagar) ou excluído (desfazer). */
interface CommitmentResult {
  commitment: CommitmentRow | null;
  record: RecordRow | null;
}

/** Vigência viva, como em series_items.terms. */
interface SeriesTermRow {
  from_number: number;
  description: string;
  category: string | null;
  amount_cents: number;
  amount_mode: AmountMode;
  due_day: number;
}

/** Colunas da visão series_items (e o objeto series do retorno das funções de série). */
interface SeriesRow {
  id: string;
  context_id: string;
  kind: SeriesKind;
  nature: SeriesNature;
  /** Primeiro dia do mês (AAAA-MM-01). */
  first_due_month: string;
  first_number: number;
  last_number: number | null;
  installment_total: number | null;
  currency: 'BRL';
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  terms: SeriesTermRow[];
  skipped_numbers: number[];
  paid_count: number;
  open_count: number;
  generating: boolean;
  /** Só na conta do ano, de 1 (cota única) a 12; nulo nas outras. */
  parts_per_year: number | null;
  /**
   * Assinaturas (D-046, migração 0011): ausentes enquanto a 0011 não foi colada (o app novo com o banco antigo): valem falso e nulo,
   * e nada quebra. subscription_reviewed_on e subscription_since: AAAA-MM-DD.
   */
  subscription?: boolean | null;
  subscription_reviewed_on?: string | null;
  subscription_since?: string | null;
}

/** Retorno (jsonb) das funções de série: ocorrências vivas por número crescente; changed conforme a função. */
interface SeriesResult {
  series: SeriesRow | null;
  occurrences: CommitmentRow[] | null;
  changed: number;
}

/** Linha de context_activity (só datas, no fuso da pessoa; RLS: só a própria pessoa lê). */
interface ContextActivityRow {
  last_write_on: string;
  absence_from_on: string | null;
  absence_until_on: string | null;
}

/** Linha de return_reviews (e retorno jsonb de decide_return_review). reviewed_through: AAAA-MM-01. */
interface ReturnReviewRow {
  reviewed_through: string;
  decision: ReturnDecision;
  decided_on: string;
  version: number;
}

/** Linha de months_overview: month AAAA-MM-01; centavos em bigint (número JSON). */
interface MonthOverviewRow {
  month: string;
  received_count: number;
  received_cents: number;
  paid_count: number;
  paid_cents: number;
  /** "Conferi este mês" (0016): a marca vale (está ligada e o mês não tem registro do tipo). Ausente (banco sem a 0016): sem marca. */
  received_checked?: boolean | null;
  paid_checked?: boolean | null;
  /** A versão da linha da marca (0 sem linha), que o app manda ao marcar e desmarcar. Ausente (banco sem a 0016): 0. */
  received_check_version?: number | null;
  paid_check_version?: number | null;
  /** Compras no cartão vivas pela data da compra no mês (só informa; não entra em Pago). Ausente (banco sem a 0016): 0. */
  card_purchase_count?: number | null;
}

/** Retorno de set_month_check e clear_month_check (0016): o estado da marca do contexto, mês e tipo. */
interface MonthCheckRow {
  context_id: string;
  month: string;
  kind: string;
  checked: boolean;
  version: number;
  checked_at: string | null;
}

/** Linha de income_references (e retorno de set/delete_income_reference, que traz também deleted_at e deleted_by). */
interface IncomeReferenceRow {
  id: string;
  context_id: string;
  /** Sempre o dia 1 (AAAA-MM-01). */
  from_month: string;
  amount_cents: number;
  varies: boolean;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  /** Instante em que o valor mudou pela última vez (null: nunca mudou desde que foi criada). */
  amount_changed_at: string | null;
}

/** Linha de category_budgets (e retorno de set/delete_category_budget, que traz também deleted_at e deleted_by). */
interface CategoryBudgetRow {
  id: string;
  context_id: string;
  category: string;
  /** Sempre o dia 1 (AAAA-MM-01). */
  from_month: string;
  /** null: a linha que encerra a vigência ("Tirar o orçamento a partir de"). */
  amount_cents: number | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Linha de commitment_limits (e retorno de set/delete_commitment_limit). */
interface CommitmentLimitRow {
  id: string;
  context_id: string;
  from_month: string;
  /** null: a linha que encerra a vigência ("Tirar o limite a partir de"). */
  percent: number | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Linha de month_budget: o orçamento vigente (nulos sem linha; budget_cents nulo se a vigente foi encerrada) e o usado no mês. */
interface MonthBudgetRow {
  category: string;
  budget_id: string | null;
  budget_version: number | null;
  budget_from: string | null;
  budget_cents: number | null;
  used_cents: number;
}

/** Linha da visão goal_items (e a meta do retorno das funções de metas, que traz também deleted_at e deleted_by). */
interface GoalRow {
  id: string;
  context_id: string;
  goal_type: Goal['goalType'];
  name: string;
  target_cents: number;
  target_month: string | null;
  planned_monthly_cents: number | null;
  essential_base_cents: number | null;
  essential_months: number | null;
  essential_base_source: Goal['essentialBaseSource'];
  status: GoalStatus;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  saved_cents: number;
  initial_cents: number;
  deposits_cents: number;
  withdrawals_cents: number;
  income_cents: number;
  appreciation_cents: number;
  depreciation_cents: number;
  last_movement_on: string | null;
  /** D-093 (0031); ausente num banco ainda sem a migração. */
  priority?: number | null;
  /** D-099 (0037): de onde vem o valor guardado; ausente num banco ainda sem a migração ('registros'). */
  value_source?: string | null;
}

/** Linha de goal_movements. */
interface GoalMovementRow {
  id: string;
  goal_id: string;
  context_id: string;
  kind: GoalMovementKind;
  amount_cents: number;
  occurred_on: string;
  note: string | null;
  /** Origem do aporte ou destino do resgate (D-043); nulo nos outros tipos. */
  account_id: string | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Retorno (jsonb) das sete funções de metas: a meta no estado atual e o movimento envolvido (ou null). */
interface GoalResult {
  goal: GoalRow | null;
  movement: GoalMovementRow | null;
}

/** Linha de savings_checks (e retorno de set_savings_answer). person_id é sempre o da sessão. */
interface SavingsCheckRow {
  context_id: string;
  answer: SavingsAnswer;
  monthly_cents: number | null;
  answered_on: string;
  ask_again_on: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Linha de signup_sources (e retorno de set_signup_source). person_id é sempre o da sessão e o app não o usa. */
interface SignupSourceRow {
  source: string | null;
  version: number;
  answered_at: string | null;
  updated_at: string | null;
}

/** Linha da visão card_items (e o cartão do retorno das funções de cartão, que traz também deleted_at e deleted_by). */
interface CardRow {
  id: string;
  context_id: string;
  nickname: string;
  last_digits: string | null;
  closing_day: number;
  due_day: number;
  limit_cents: number | null;
  status: CardStatus;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  used_cents: number;
  /** A fatura que recebe uma compra de hoje: mês de vencimento (AAAA-MM-01), fechamento e vencimento. */
  current_month: string;
  current_closing_on: string;
  current_due_on: string;
}

/** Linha da visão card_entry_items (e o lançamento do retorno das funções de cartão). A compra é UMA linha, com o valor total. */
interface CardEntryRow {
  id: string;
  context_id: string;
  card_id: string;
  kind: CardEntryKind;
  description: string | null;
  category: string | null;
  charge_kind: CardChargeType | null;
  purchased_on: string | null;
  amount_cents: number;
  installments: number;
  /** D-089 B: parcelas que já tinham passado antes da primeira guardada (0 nas compras do app); ausente nas funções antigas. */
  installment_offset?: number | null;
  invoice_month: string;
  source_month: string | null;
  payment_record_id: string | null;
  receipt_key: string | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Linha da visão invoice_items: uma por fatura que tem lançamento vivo ou conta viva. */
interface InvoiceItemRow {
  card_id: string;
  context_id: string;
  month: string;
  closing_on: string;
  due_on: string;
  status: InvoiceItem['status'];
  total_cents: number;
  purchases_cents: number;
  charges_cents: number;
  carried_in_cents: number;
  refunds_cents: number;
  credit_cents: number;
  entry_count: number;
  commitment_id: string | null;
  commitment_version: number | null;
  amount_is_estimate: boolean;
  to_pay_cents: number;
  paid_record_id: string | null;
  paid_cents: number | null;
  paid_on: string | null;
  paid_account_id: string | null;
  left_over_cents: number | null;
}

/** Retorno (jsonb) das 11 funções de cartão. Só as chaves que o app usa; entries (linhas cruas das parcelas) fica de fora. */
interface CardResult {
  card: CardRow | null;
  entry: CardEntryRow | null;
  invoices: InvoiceItemRow[] | null;
  commitments: CommitmentRow[] | null;
  commitment: CommitmentRow | null;
  record: RecordRow | null;
}

const CATEGORY_BUDGET_COLUMNS = 'id, context_id, category, from_month, amount_cents, created_by, version, created_at, updated_at';
const COMMITMENT_LIMIT_COLUMNS = 'id, context_id, from_month, percent, created_by, version, created_at, updated_at';
const INCOME_REFERENCE_COLUMNS = 'id, context_id, from_month, amount_cents, varies, created_by, version, created_at, updated_at, amount_changed_at';
const GOAL_MOVEMENT_COLUMNS = 'id, goal_id, context_id, kind, amount_cents, occurred_on, note, account_id, created_by, version, created_at, updated_at';
const SIGNUP_SOURCE_COLUMNS = 'source, version, answered_at, updated_at';
const SAVINGS_CHECK_COLUMNS = 'context_id, answer, monthly_cents, answered_on, ask_again_on, version, created_at, updated_at';

const RECORD_ACTIONS = ['criar', 'editar', 'excluir'];
/**
 * 'criar_ocorrencia' (conta de mês passado de uma série, create_series_occurrence) é ação de conta a pagar: a conta
 * fica em commitment_id. Embora tenha target_id (a série), nunca entra em SERIES_ACTIONS.
 */
const COMMITMENT_ACTIONS: CommitmentAction[] = [
  'criar_compromisso',
  'editar_compromisso',
  'excluir_compromisso',
  'pagar_compromisso',
  'desfazer_pagamento',
  'criar_ocorrencia',
];
const SERIES_ACTIONS: SeriesAction[] = [
  'criar_serie',
  'alterar_serie',
  'encerrar_serie',
  'excluir_serie',
  'informar_ano',
  'tirar_ano',
  // Assinaturas (D-046): o alvo (target_id) também é a série.
  'marcar_assinatura',
];
/** Ações de metas: o alvo (target_id) é a meta nas quatro primeiras e o movimento nas três últimas. */
const GOAL_ACTIONS: GoalAction[] = [
  'criar_meta',
  'alterar_meta',
  'situacao_meta',
  'excluir_meta',
  'registrar_movimento_meta',
  'alterar_movimento_meta',
  'excluir_movimento_meta',
];
/** Ações de cartão: o cartão em target_id; entry_id só nas cinco ações de lançamento. */
const CARD_ACTIONS: CardAction[] = [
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
const GOAL_MOVEMENT_ACTIONS: readonly GoalAction[] = ['registrar_movimento_meta', 'alterar_movimento_meta', 'excluir_movimento_meta'];

const KNOWN: RepoErrorCode[] = [
  'versao_desatualizada',
  // Espaço Negócio (D-113, 20261117000004).
  'nome_do_negocio_invalido',
  'ja_tem_negocio',
  'negocio_com_membros',
  // Negócio compartilhado (D-116, 20261123000001, migração 0043).
  'plus_indisponivel',
  'negocio_cheio',
  // Negócio com equipe (D-123, 20261126000001, migração 0046): os acessos de Contabilidade.
  'contabilidade_cheia',
  'ja_no_negocio',
  'retirada_ligada',
  'nao_e_retirada',
  'lancamento_ligado',
  // Tipo do negócio (D-121, 20261124000001, migração 0044).
  'perfil_invalido',
  // A receber e as marcas da entrada do negócio (D-122, 20261125000001, migração 0045).
  'ja_recebido',
  'recebimento_ligado',
  'marcas_invalidas',
  'descricao_invalida',
  // Gasto ligado, subcategoria, troca de tipo e rendimento de investimento (D-107, 20261117000002).
  'subcategoria_invalida',
  'tipo_nao_muda',
  'investimento_invalido',
  'registro_invalido',
  'registro_ja_ligado',
  // Investimentos (D-093, 0032).
  'investimento_encerrado',
  'valor_insuficiente',
  'limite_de_investimentos',
  'situacao_invalida',
  'nome_invalido',
  'lista_invalida',
  // Meta ligada ao investimento (D-099, 0036), quantidade e CNPJ do fundo e a origem do valor da meta (0037).
  'meta_invalida',
  'quantidade_invalida',
  'cnpj_invalido',
  'origem_invalida',
  // Taxa com data de fim, condição da taxa e descrição (D-104, 0039).
  'taxa_condicional_invalida',
  'condicao_invalida',
  'descricao_investimento_invalida',
  // Assinatura paga (D-083): o gatilho de record_operations recusa a escrita em só leitura. Avisa a tela de acesso (accessRefused).
  'assinatura_necessaria',
  // Aceite dos termos (A1): só a versão vigente.
  'versao_invalida',
  'chave_reutilizada',
  'nao_encontrado',
  'sem_permissao',
  'nao_autenticado',
  'email_nao_confirmado',
  'descricao_obrigatoria',
  'descricao_longa',
  'valor_invalido',
  'valor_acima_do_limite',
  'data_invalida',
  'data_futura',
  'mes_seguinte_invalido',
  'conta_invalida',
  'categoria_invalida',
  'nome_da_conta_invalido',
  // Contas de origem (D-043). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'tipo_da_conta_invalido',
  'nome_da_conta_repetido',
  'limite_de_contas',
  'conta_principal',
  'ultima_conta_ativa',
  'conta_com_lancamentos',
  'conta_arquivada',
  'vencimento_fora_do_intervalo',
  'compromisso_quitado',
  'compromisso_aberto',
  'tipo_invalido',
  'natureza_invalida',
  'modo_de_valor_invalido',
  'dia_invalido',
  'inicio_fora_do_intervalo',
  'parcelas_invalidas',
  'parcelas_no_ano_invalidas',
  'parcela_inicial_invalida',
  'fim_invalido',
  'numero_fora_da_serie',
  'inicio_em_conta_paga',
  'limite_de_gastos_fixos',
  'serie_tem_pagamento_posterior',
  'serie_tem_pagamentos',
  'vencimento_fora_do_mes',
  'estimativa_invalida',
  'serie_inconsistente',
  // Revisão dos últimos meses (D-030). Nenhum código acima termina com estes, nem estes com outro da lista.
  'ocorrencia_existente',
  'mes_fora_da_revisao',
  'modo_invalido',
  'decisao_invalida',
  'mes_invalido',
  'mes_com_registros',
  'periodo_invalido',
  // Renda de referência (D-026). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'referencia_fora_do_intervalo',
  // Orçamento por categoria e limite pessoal (D-041). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'vigencia_fora_do_intervalo',
  'percentual_invalido',
  // Metas e reserva (D-027).
  'reserva_ja_existe',
  'nome_da_meta_invalido',
  'alvo_acima_do_limite',
  'alvo_invalido',
  'prazo_invalido',
  'meses_invalidos',
  'origem_invalida',
  'plano_invalido',
  'saldo_inicial_invalido',
  'observacao_longa',
  'situacao_invalida',
  'meta_arquivada',
  'saldo_da_meta_insuficiente',
  // Plano de guardar (D-036).
  'resposta_invalida',
  // Cartões de crédito e notas fiscais (D-037 e D-038). Nenhum termina com outro código da lista (valor_acima_da_fatura,
  // fatura_paga, fatura_aberta e fatura_seguinte_paga são diferentes até o fim; os "_invalido" têm prefixos próprios), com uma
  // exceção: dias_com_fatura_paga termina com fatura_paga, e o mais longo vence em repoError.
  'conta_de_fatura',
  'pagamento_de_fatura',
  'fatura_paga',
  'fatura_aberta',
  'fatura_seguinte_paga',
  'dias_com_fatura_paga',
  'valor_acima_da_fatura',
  'lancamento_automatico',
  'campo_nao_se_aplica',
  'apelido_invalido',
  'final_invalido',
  'dia_de_fechamento_invalido',
  'dia_de_vencimento_invalido',
  'limite_invalido',
  'limite_de_cartoes',
  'limite_de_lancamentos',
  'cartao_arquivado',
  'cartao_com_lancamentos',
  'tipo_de_encargo_invalido',
  'chave_de_nota_invalida',
  'nota_ja_anotada',
  // Assinaturas (D-046). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'marca_invalida',
  'assinatura_so_gasto_fixo',
  // Importar extrato ou fatura (D-048). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'destino_invalido',
  'itens_invalidos',
  'chave_de_importacao_invalida',
  // Família (D-055). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'nome_da_familia_invalido',
  'ja_em_familia',
  'familia_cheia',
  'convite_invalido',
  'convite_ja_usado',
  'papel_invalido',
  'titular_nao_sai',
  'nao_sobre_si',
  'contexto_invalido',
  'familia_com_membros',
  // Excluir a conta (D-058). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'confirmacao_invalida',
  'transferir_antes',
  // Empresas (D-056). Nenhum é sufixo de outro código da lista, nem tem outro como sufixo.
  'email_invalido',
  'contrato_nao_vigente',
  'vagas_insuficientes',
  'licenca_nao_convidada',
  'licenca_nao_ativa',
  'ja_tem_licenca',
  'imagem_invalida',
  'foto_invalida',
  'foto_grande',
];

/**
 * Códigos que o banco só lança em escrita direta na tabela (23514), nunca pelas funções: defeito de consistência, não recusa.
 * Viram 'desconhecido' com o nome como mensagem (sem valores), para a tela mostrar o erro genérico.
 */
const INCONSISTENCY_CODES = ['fatura_inconsistente', 'compra_inconsistente'];

/**
 * Dos detalhes do banco, só quatro seguem adiante, e só para montar uma mensagem ou abrir o registro: "dia=AAAA-MM-DD" (primeiro
 * dia em que o valor guardado ficaria negativo), "versao_atual=N" e, em nota_ja_anotada, "registro=<id>" ou "compra=<id>" e, ao importar, "item=N" (a posição do item recusado).
 * Qualquer outro texto é descartado.
 */
function safeDetail(code: RepoErrorCode, details: string | null | undefined): string | undefined {
  if (typeof details !== 'string') return undefined;
  if ((code === 'saldo_da_meta_insuficiente' || code === 'valor_insuficiente') && /^dia=\d{4}-\d{2}-\d{2}$/.test(details)) return details;
  if (code === 'versao_desatualizada' && /^versao_atual=\d{1,9}$/.test(details)) return details;
  if (code === 'nota_ja_anotada' && /^(registro|compra)=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(details)) return details;
  // Importar (D-048) e convidar pela empresa (D-056): a posição do item recusado no lote, de 1 a 500.
  if (/^item=\d{1,3}$/.test(details)) return details;
  // Convidar pela empresa: quantas vagas livres sobram.
  if (code === 'vagas_insuficientes' && /^disponiveis=\d{1,7}$/.test(details)) return details;
  return undefined;
}

/**
 * Converte o erro da API pelo nome (message) que o banco lança.
 * Privacidade: nunca registrar error.details (o Postgres pode incluir valores da linha), nem valores
 * ou descrições, em log ou evento. Só o nome do erro segue adiante, mais os dois detalhes de safeDetail (para a mensagem).
 */
function repoError(e: { message?: string; code?: string; details?: string | null } | null): RepoError {
  const msg = e?.message ?? '';
  // O mais longo vence: 'modo_de_valor_invalido' termina com 'valor_invalido'.
  const known = KNOWN.filter((k) => msg === k || msg.endsWith(k)).sort((a, b) => b.length - a.length)[0];
  if (known === 'assinatura_necessaria') accessRefused.notify();
  if (known) return new RepoError(known, undefined, safeDetail(known, e?.details));
  const broken = INCONSISTENCY_CODES.find((k) => msg === k || msg.endsWith(k));
  if (broken) return new RepoError('desconhecido', broken);
  if (e?.code === '42501') return new RepoError('sem_permissao');
  if (/fetch|network|Failed to fetch|timeout/i.test(msg) || !e?.code) return new RepoError('rede');
  return new RepoError('desconhecido', msg);
}

/** Mês do vencimento da fatura: o banco devolve o dia 1 (AAAA-MM-01); o core usa AAAA-MM. */
function invoiceMonthOf(v: string | null | undefined): IsoMonth {
  if (typeof v !== 'string' || !FIRST_DAY.test(v)) throw new RepoError('desconhecido', 'fatura_inconsistente');
  return v.slice(0, 7);
}

/** Cartão e mês juntos ou nenhum dos dois; o resumo da nota, quando existe, tem a forma do banco (nunca a chave de 44 caracteres). */
function toRecord(r: RecordRow): FinancialRecord {
  const cardId = r.card_id ?? null;
  const month = r.invoice_month ?? null;
  const receiptKey = r.receipt_key ?? null;
  if ((cardId === null) !== (month === null)) throw new RepoError('desconhecido', 'fatura_inconsistente');
  if (receiptKey !== null && !receiptKeyValid(receiptKey)) throw new RepoError('desconhecido', 'nota_inconsistente');
  return {
    id: r.id,
    contextId: r.context_id,
    accountId: r.account_id,
    kind: r.kind,
    status: r.status,
    amountCents: Number(r.amount_cents),
    currency: r.currency,
    occurredOn: r.occurred_on,
    description: r.description,
    category: r.category,
    commitmentId: r.commitment_id ?? null,
    invoice: cardId !== null && month !== null ? { cardId, month: invoiceMonthOf(month) } : null,
    receiptKey,
    // Só quando ligado, como o repositório em memória: o registro sem a marca fica como antes.
    ...(r.next_month === true ? { nextMonth: true } : {}),
    // D-107: só quando existem, como o repositório em memória.
    ...(r.subcategory ? { subcategory: r.subcategory } : {}),
    ...(r.linked_payment === true ? { linkedPayment: true } : {}),
    ...(r.investment_id && r.investment_movement_id ? { investmentId: r.investment_id, investmentMovementId: r.investment_movement_id } : {}),
    // D-113: só quando existe, como o repositório em memória.
    ...(r.paired_record_id ? { pairedRecordId: r.paired_record_id } : {}),
    // D-122: o "a receber" e as marcas só quando existem, como o repositório em memória (uma marca desconhecida fica de fora).
    ...(r.receivable_id ? { receivableId: r.receivable_id } : {}),
    ...(typeof r.has_invoice === 'boolean' ? { hasInvoice: r.has_invoice } : {}),
    ...(isPayerKind(r.payer_kind) ? { payerKind: r.payer_kind } : {}),
    createdBy: r.created_by,
    version: r.version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Parcelas por ano coerentes com o tipo da série (S9): de 1 a 12 na conta do ano, nulo nas outras. Sem isso, o mês, o
 * ano e os rótulos das parcelas sairiam errados.
 */
function partsPerYearOf(kind: SeriesKind, value: number | null | undefined): number | null {
  const k = value == null ? null : Number(value);
  const consistent = kind === 'anual' ? k !== null && Number.isInteger(k) && k >= 1 && k <= PARTS_PER_YEAR_MAX : k === null;
  if (!consistent) throw new RepoError('desconhecido', 'serie_inconsistente');
  return k;
}

/**
 * Paga se e somente se há gasto vivo vinculado. Qualquer outra combinação é recusada: nunca mostrar "paga" sem o gasto.
 * Ocorrência de série só com número e tipo da série; conta avulsa sem marcas de série (como commitments_series_marcas).
 */
function toCommitment(c: CommitmentRow): Commitment {
  const paid = c.status === 'quitado';
  const hasPayment =
    c.paid_record_id != null && c.paid_on != null && c.paid_amount_cents != null && c.paid_account_id != null;
  const consistent = paid ? hasPayment : c.status === 'aberto' && c.paid_record_id == null;
  if (!consistent) throw new RepoError('desconhecido', 'vinculo_inconsistente');
  const inSeries = c.series_id != null;
  const seriesConsistent = inSeries
    ? c.occurrence_number != null && c.series_kind != null && c.series_nature != null
    : // A conta de fatura aberta é "estimada" até o fechamento (amount_is_estimate), sem ser de série.
      c.occurrence_number == null && !c.series_override && (c.card_id != null || !c.amount_is_estimate);
  if (!seriesConsistent) throw new RepoError('desconhecido', 'serie_inconsistente');
  const partsPerYear = inSeries ? partsPerYearOf(c.series_kind!, c.series_parts_per_year) : null;
  // Conta de fatura: cartão, mês e fechamento juntos ou nenhum dos três, e nunca de série.
  const cardId = c.card_id ?? null;
  const closingOn = c.card_closing_on ?? null;
  if ((cardId === null) !== (c.invoice_month == null) || (cardId === null) !== (closingOn === null)) {
    throw new RepoError('desconhecido', 'fatura_inconsistente');
  }
  if (cardId !== null && (inSeries || !ISO_DATE.test(closingOn!))) throw new RepoError('desconhecido', 'fatura_inconsistente');
  return {
    id: c.id,
    contextId: c.context_id,
    description: c.description,
    amountCents: Number(c.amount_cents),
    currency: c.currency,
    dueOn: c.due_on,
    category: c.category,
    status: paid ? 'quitado' : 'aberto',
    payment: paid
      ? {
          recordId: c.paid_record_id!,
          amountCents: Number(c.paid_amount_cents),
          paidOn: c.paid_on!,
          accountId: c.paid_account_id!,
        }
      : null,
    series: inSeries
      ? {
          id: c.series_id!,
          number: c.occurrence_number!,
          kind: c.series_kind!,
          nature: c.series_nature!,
          installmentTotal: c.series_installment_total ?? null,
          partsPerYear,
        }
      : null,
    seriesOverride: c.series_override === true,
    amountIsEstimate: c.amount_is_estimate === true,
    invoice: cardId !== null ? { cardId, month: invoiceMonthOf(c.invoice_month), closingOn: closingOn! } : null,
    createdBy: c.created_by,
    version: c.version,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  };
}

/** Toda série tem vigência viva no primeiro número (S5); sem ela, nenhum vencimento ou valor pode ser calculado. */
function toSeries(s: SeriesRow): CommitmentSeries {
  const terms = s.terms ?? [];
  if (terms[0]?.from_number !== s.first_number) throw new RepoError('desconhecido', 'serie_inconsistente');
  const partsPerYear = partsPerYearOf(s.kind, s.parts_per_year);
  return {
    id: s.id,
    contextId: s.context_id,
    kind: s.kind,
    nature: s.nature,
    firstDueMonth: s.first_due_month.slice(0, 7),
    firstNumber: s.first_number,
    lastNumber: s.last_number,
    installmentTotal: s.installment_total,
    partsPerYear,
    currency: s.currency,
    terms: terms.map((t) => ({
      fromNumber: t.from_number,
      description: t.description,
      category: t.category,
      amountCents: Number(t.amount_cents),
      amountMode: t.amount_mode,
      dueDay: t.due_day,
    })),
    skippedNumbers: s.skipped_numbers ?? [],
    paidCount: s.paid_count,
    openCount: s.open_count,
    generating: s.generating,
    subscription: s.subscription === true,
    subscriptionReviewedOn: s.subscription === true && typeof s.subscription_reviewed_on === 'string' ? s.subscription_reviewed_on.slice(0, 10) : null,
    subscriptionSince: s.subscription === true && typeof s.subscription_since === 'string' ? s.subscription_since.slice(0, 10) : null,
    createdBy: s.created_by,
    version: s.version,
    createdAt: s.created_at,
    updatedAt: s.updated_at,
  };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FIRST_DAY = /^\d{4}-\d{2}-01$/;

/** Datas da atividade: o banco devolve AAAA-MM-DD; a ausência tem as duas pontas ou nenhuma (context_activity_ausencia). */
function toActivity(a: ContextActivityRow): ContextActivity {
  const dates = [a.last_write_on, a.absence_from_on, a.absence_until_on].filter((d): d is string => d !== null);
  const consistent = dates.every((d) => ISO_DATE.test(d)) && (a.absence_from_on === null) === (a.absence_until_on === null);
  if (!consistent) throw new RepoError('desconhecido', 'atividade_inconsistente');
  return { lastWriteOn: a.last_write_on, absenceFromOn: a.absence_from_on, absenceUntilOn: a.absence_until_on };
}

/** Marca da revisão: o banco guarda o mês revisado como AAAA-MM-01; o core usa AAAA-MM. */
function toReviewMark(r: ReturnReviewRow): ReturnReviewMark {
  const consistent =
    FIRST_DAY.test(r.reviewed_through) && ISO_DATE.test(r.decided_on) && (r.decision === 'atualizou' || r.decision === 'seguiu');
  if (!consistent) throw new RepoError('desconhecido', 'revisao_inconsistente');
  return { reviewedThrough: r.reviewed_through.slice(0, 7), decision: r.decision, decidedOn: r.decided_on, version: Number(r.version) };
}

function toMonthOverview(m: MonthOverviewRow): MonthOverview {
  if (!FIRST_DAY.test(m.month)) throw new RepoError('desconhecido', 'periodo_inconsistente');
  return {
    month: m.month.slice(0, 7),
    receivedCount: Number(m.received_count),
    receivedCents: Number(m.received_cents),
    paidCount: Number(m.paid_count),
    paidCents: Number(m.paid_cents),
    receivedChecked: m.received_checked === true,
    paidChecked: m.paid_checked === true,
    receivedCheckVersion: countOf(m.received_check_version),
    paidCheckVersion: countOf(m.paid_check_version),
    cardPurchaseCount: countOf(m.card_purchase_count),
  };
}

/** Inteiro não negativo que o banco devolve (versão ou contagem); ausente, nulo ou fora da forma vale 0 (banco sem a 0016). */
function countOf(value: number | null | undefined): number {
  const n = Number(value ?? 0);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** Marca de "Conferi este mês": o banco guarda o mês como AAAA-MM-01; o core usa AAAA-MM. Sem marca, versão 0 e sem hora. */
function toMonthCheck(r: MonthCheckRow): MonthCheck {
  const kind = r.kind;
  const consistent =
    FIRST_DAY.test(r.month) && (kind === 'recebimentos' || kind === 'pagamentos') && typeof r.checked === 'boolean' && Number.isInteger(Number(r.version));
  if (!consistent) throw new RepoError('desconhecido', 'marca_inconsistente');
  return {
    contextId: r.context_id,
    month: r.month.slice(0, 7),
    kind: kind as MonthCheckKind,
    checked: r.checked,
    version: Number(r.version),
    checkedAt: r.checked_at ?? null,
  };
}

/** Número inteiro seguro vindo do banco (bigint sai como número JSON); qualquer outra coisa é inconsistência. */
function whole(v: unknown): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isSafeInteger(n)) throw new RepoError('desconhecido', 'valor_inconsistente');
  return n;
}

const wholeOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : whole(v));

/** Referência de renda: mês no dia 1 (AAAA-MM-01 vira AAAA-MM), valor de 1 a 999.999.999 e versão a partir de 1. */
function toIncomeReference(r: IncomeReferenceRow): IncomeReference {
  const amountCents = whole(r.amount_cents);
  const version = whole(r.version);
  const consistent = FIRST_DAY.test(r.from_month) && amountCents >= 1 && amountCents <= MAX_RECORD_CENTS && typeof r.varies === 'boolean' && version >= 1;
  if (!consistent) throw new RepoError('desconhecido', 'referencia_inconsistente');
  return {
    id: r.id,
    contextId: r.context_id,
    fromMonth: r.from_month.slice(0, 7),
    amountCents,
    varies: r.varies,
    createdBy: r.created_by,
    version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    amountChangedAt: r.amount_changed_at ?? null,
  };
}

/**
 * As listas de categorias do orçamento: a do Pessoal e da Família e a do negócio (D-113; as 9 de sempre: a D-121 acrescenta categorias de
 * saída que ainda não entram no orçamento, e um banco mais novo que as tenha no orçamento é lido por budgetLinesToKeep).
 */
const BUDGET_LISTS: readonly (readonly string[])[] = [BUDGET_CATEGORIES, BUSINESS_BUDGET_CATEGORIES];
/** A ordem de uma categoria na lista dela (as do negócio nunca se misturam com as do Pessoal num mesmo contexto); uma desconhecida no fim. */
const budgetOrder = (category: string): number => {
  for (const list of BUDGET_LISTS) if (list.includes(category)) return list.indexOf(category);
  return 99;
};
/**
 * Orçamento de uma categoria: categoria com nome (das listas do app ou uma que ele ainda não conhece), mês no dia 1, valor nulo ou de
 * R$ 1,00 a R$ 9.999.999,99 e versão a partir de 1.
 */
function toCategoryBudget(r: CategoryBudgetRow): CategoryBudget {
  const amountCents = wholeOrNull(r.amount_cents);
  const version = whole(r.version);
  const consistent =
    isBudgetCategoryName(r.category) &&
    FIRST_DAY.test(r.from_month) &&
    (amountCents === null || (amountCents >= BUDGET_MIN_CENTS && amountCents <= BUDGET_MAX_CENTS)) &&
    version >= 1;
  if (!consistent) throw new RepoError('desconhecido', 'orcamento_inconsistente');
  return {
    id: r.id,
    contextId: r.context_id,
    category: r.category,
    fromMonth: r.from_month.slice(0, 7),
    amountCents,
    createdBy: r.created_by,
    version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Limite pessoal: mês no dia 1, percentual nulo ou inteiro de 10 a 100 e versão a partir de 1. */
function toCommitmentLimit(r: CommitmentLimitRow): CommitmentLimit {
  const percent = r.percent === null ? null : whole(r.percent);
  const version = whole(r.version);
  if (!FIRST_DAY.test(r.from_month) || (percent !== null && (percent < 10 || percent > 100)) || version < 1) throw new RepoError('desconhecido', 'limite_inconsistente');
  return {
    id: r.id,
    contextId: r.context_id,
    fromMonth: r.from_month.slice(0, 7),
    percent,
    createdBy: r.created_by,
    version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * month_budget: as categorias de BUDGET_CATEGORIES (sete) ou, no negócio, as 9 de BUSINESS_BUDGET_CATEGORIES (D-113), na ordem delas;
 * orçamento (id, versão, mês e valor) e usado coerentes. Uma lista incompleta ou fora de ordem nunca aparece como um orçamento zerado.
 * Defensivo (D-121, budgetLinesToKeep): uma categoria que o app não conhece (de um banco mais novo, como o que vai pôr "Divulgação",
 * "Contabilidade e sistemas" e "Juros e multas" no orçamento do negócio) não derruba a tela: fica com o nome só se já tiver orçamento
 * gravado, e sai da lista se não tiver (esta versão não oferece "Definir orçamento" para ela).
 */
function toMonthBudget(month: IsoMonth, rows: readonly MonthBudgetRow[]): MonthBudgetRead {
  const keep = budgetLinesToKeep(
    rows.map((r) => ({ category: r.category, hasBudgetRow: r.budget_id !== null })),
    BUDGET_LISTS,
  );
  if (!keep) throw new RepoError('desconhecido', 'orcamento_inconsistente');
  return {
    month,
    lines: keep.map((i) => rows[i]!).map((r) => {
      const budgetCents = wholeOrNull(r.budget_cents);
      const budgetVersion = wholeOrNull(r.budget_version);
      const usedCents = whole(r.used_cents);
      const hasRow = r.budget_id !== null;
      const consistent =
        usedCents >= 0 &&
        hasRow === (r.budget_from !== null) &&
        hasRow === (budgetVersion !== null) &&
        (r.budget_from === null || FIRST_DAY.test(r.budget_from)) &&
        (budgetCents === null || (hasRow && budgetCents >= BUDGET_MIN_CENTS && budgetCents <= BUDGET_MAX_CENTS));
      if (!consistent) throw new RepoError('desconhecido', 'orcamento_inconsistente');
      return {
        category: r.category,
        budgetId: r.budget_id,
        budgetVersion,
        budgetFrom: r.budget_from === null ? null : r.budget_from.slice(0, 7),
        budgetCents,
        usedCents,
      };
    }),
  };
}

/**
 * Meta com os totais dos movimentos vivos (goal_items). Recusa o que o banco nunca devolve: tipo ou situação fora da lista,
 * prazo fora do dia 1, reserva sem os três campos (ou outra meta com algum) ou com alvo diferente de base × meses, e guardado
 * que não fecha com os totais. Nunca mostrar um guardado errado.
 */
/** Linha de goal_images (sem a foto) e retorno de set_goal_image. */
interface GoalImageRow {
  goal_id: string;
  image_key: string | null;
  has_photo: boolean;
  version: number;
  updated_at: string | null;
}

/** Sugestão desconhecida (de uma versão mais nova do app) vira "automática"; sugestão e foto juntas nunca. */
function toGoalImage(r: GoalImageRow | null): GoalImage {
  const version = whole(r?.version);
  if (!r || typeof r.goal_id !== 'string' || typeof r.has_photo !== 'boolean' || (r.has_photo && r.image_key !== null) || version < 0) {
    throw new RepoError('desconhecido', 'imagem_inconsistente');
  }
  return { goalId: r.goal_id, imageKey: isGoalImageKey(r.image_key) ? r.image_key : null, hasPhoto: r.has_photo, version, updatedAt: r.updated_at };
}

/** Linha de investment_items (D-093). */
interface InvestmentRow {
  id: string;
  context_id: string;
  name: string;
  kind: Investment['kind'];
  status: Investment['status'];
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
  deposits_cents: number;
  withdrawals_cents: number;
  income_cents: number;
  value_cents: number;
  last_value_on: string | null;
  first_movement_on: string | null;
  /** Ficha ampliada (D-099, migração 0035); ausente num banco sem a migração. */
  subkind?: string | null;
  institution?: string | null;
  index_kind?: string | null;
  rate_bp?: number | null;
  maturity_on?: string | null;
  liquidity?: string | null;
  liquidity_on?: string | null;
  liquidity_days?: number | null;
  /** Meta ligada (D-099, item 13; migração 0036); ausente num banco sem a migração. */
  goal_id?: string | null;
  /** Quantidade em milionésimos e CNPJ do fundo (D-099, itens 19 e 20; migração 0037); ausentes num banco sem a migração. */
  quantity_micro?: number | null;
  fund_cnpj?: string | null;
  /** Taxa com data de fim, condição da taxa e descrição (D-104, itens 12 e 13; migração 0039); ausentes num banco sem a migração. */
  rate_until?: string | null;
  rate_after_bp?: number | null;
  rate_condition?: string | null;
  description?: string | null;
}

/** A ficha da linha: o que o app não conhece fica vazio (nunca um valor errado na tela). */
function toInvestmentDetails(r: InvestmentRow): InvestmentDetails {
  const known = <T extends string>(v: string | null | undefined, list: readonly T[]): T | null => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null);
  const date = (v: string | null | undefined) => (typeof v === 'string' && ISO_DATE.test(v) ? v : null);
  const int = (v: number | null | undefined) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null);
  const details: InvestmentDetails = {
    subkind: known(r.subkind, INVESTMENT_SUBKINDS),
    institution: typeof r.institution === 'string' && r.institution !== '' ? r.institution : null,
    indexKind: known(r.index_kind, INVESTMENT_INDEX_KINDS),
    rateBp: int(r.rate_bp),
    maturityOn: date(r.maturity_on),
    liquidity: known(r.liquidity, INVESTMENT_LIQUIDITIES),
    liquidityOn: date(r.liquidity_on),
    liquidityDays: int(r.liquidity_days),
    quantityMicro: int(r.quantity_micro),
    fundCnpj: typeof r.fund_cnpj === 'string' && /^[0-9A-Z]{14}$/.test(r.fund_cnpj) ? r.fund_cnpj : null,
    // 0039 (D-104): sem a coluna (banco ainda sem a migração), nulos.
    rateUntil: date(r.rate_until),
    rateAfterBp: int(r.rate_after_bp),
    rateCondition: typeof r.rate_condition === 'string' && r.rate_condition !== '' ? r.rate_condition : null,
    description: typeof r.description === 'string' && r.description !== '' ? r.description : null,
  };
  return investmentDetailsError(r.kind, details) === null ? details : { ...EMPTY_INVESTMENT_DETAILS, institution: details.institution };
}

/** A ficha como a função do banco recebe (chaves do banco), com a meta ligada junto (sem a ficha, a meta fica como está). */
function detailsPayload(d: InvestmentDetails | undefined, goalId?: string | null): Record<string, unknown> | null {
  if (!d) return null;
  return {
    // Sem a chave, o banco mantém a meta de antes (é o que a versão anterior do app manda); null tira.
    ...(goalId !== undefined ? { goal_id: goalId } : {}),
    subkind: d.subkind,
    institution: d.institution,
    index_kind: d.indexKind,
    rate_bp: d.rateBp,
    maturity_on: d.maturityOn,
    liquidity: d.liquidity,
    liquidity_on: d.liquidityOn,
    liquidity_days: d.liquidityDays,
    // Quantidade e CNPJ (0037): sem o campo (ficha de uma versão anterior), a chave não vai e o banco mantém o que tinha.
    ...(d.quantityMicro !== undefined ? { quantity_micro: d.quantityMicro } : {}),
    ...(d.fundCnpj !== undefined ? { fund_cnpj: d.fundCnpj } : {}),
    // Taxa com data de fim, condição e descrição (0039, D-104): sem o campo, a chave não vai e o banco mantém o que tinha. Um banco sem a
    // migração ignora as chaves que não conhece (clarevo_validate_investment_details), e o resto da ficha é gravado igual.
    ...(d.rateUntil !== undefined || d.rateAfterBp !== undefined ? { rate_until: d.rateUntil ?? null, rate_after_bp: d.rateAfterBp ?? null } : {}),
    ...(d.rateCondition !== undefined ? { rate_condition: d.rateCondition } : {}),
    ...(d.description !== undefined ? { description: d.description } : {}),
  };
}

/** Linha de investment_movements. */
interface InvestmentMovementRow {
  id: string;
  investment_id: string;
  context_id: string;
  kind: InvestmentMovement['kind'];
  amount_cents: number;
  occurred_on: string;
  note: string | null;
  income_kind?: string | null;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Investimento com os totais: tipo e situação da lista, valores inteiros não negativos e datas no formato. Nunca um valor errado. */
function toInvestment(r: InvestmentRow): Investment {
  const consistent =
    INVESTMENT_KINDS.includes(r.kind) &&
    INVESTMENT_STATUSES.includes(r.status) &&
    (r.last_value_on === null || ISO_DATE.test(r.last_value_on)) &&
    (r.first_movement_on === null || ISO_DATE.test(r.first_movement_on));
  if (!consistent) throw new RepoError('desconhecido', 'investimento_inconsistente');
  const value = whole(r.value_cents);
  const deposits = whole(r.deposits_cents);
  const withdrawals = whole(r.withdrawals_cents);
  const income = whole(r.income_cents);
  if (value < 0 || deposits < 0 || withdrawals < 0 || income < 0) throw new RepoError('desconhecido', 'investimento_inconsistente');
  return {
    id: r.id,
    contextId: r.context_id,
    name: r.name,
    kind: r.kind,
    status: r.status,
    createdBy: r.created_by,
    version: whole(r.version),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    depositsCents: deposits,
    withdrawalsCents: withdrawals,
    incomeCents: income,
    valueCents: value,
    lastValueOn: r.last_value_on,
    firstMovementOn: r.first_movement_on,
    goalId: typeof r.goal_id === 'string' && r.goal_id !== '' ? r.goal_id : null,
    ...toInvestmentDetails(r),
  };
}

/** Linha de investment_plans (D-099, item 12). */
interface InvestmentPlanRow {
  context_id: string;
  planned_monthly_cents: number;
  version: number;
  created_at: string;
  updated_at: string;
}

function toInvestmentPlan(r: InvestmentPlanRow | null | undefined): InvestmentPlan | null {
  if (!r) return null;
  const cents = whole(r.planned_monthly_cents);
  if (investmentPlanError(cents)) throw new RepoError('desconhecido', 'plano_inconsistente');
  return { contextId: r.context_id, plannedMonthlyCents: cents, version: whole(r.version), createdAt: r.created_at, updatedAt: r.updated_at };
}

function toInvestmentMovement(r: InvestmentMovementRow): InvestmentMovement {
  const amount = whole(r.amount_cents);
  if (!INVESTMENT_MOVEMENT_KINDS.includes(r.kind) || !ISO_DATE.test(r.occurred_on) || amount < 0) throw new RepoError('desconhecido', 'movimento_inconsistente');
  return {
    id: r.id,
    investmentId: r.investment_id,
    contextId: r.context_id,
    kind: r.kind,
    amountCents: amount,
    occurredOn: r.occurred_on,
    note: r.note,
    incomeKind: r.kind === 'rendimento' && typeof r.income_kind === 'string' && (INVESTMENT_INCOME_KINDS as readonly string[]).includes(r.income_kind) ? (r.income_kind as InvestmentMovement['incomeKind']) : null,
    createdBy: r.created_by,
    version: whole(r.version),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function toInvestmentWrite(data: unknown): InvestmentWrite {
  const d = (data ?? {}) as { investment?: InvestmentRow | null; movement?: InvestmentMovementRow | null };
  return { investment: d.investment ? toInvestment(d.investment) : null, movement: d.movement ? toInvestmentMovement(d.movement) : null };
}

const INVESTMENT_MOVEMENT_COLUMNS = 'id, investment_id, context_id, kind, amount_cents, occurred_on, note, income_kind, created_by, version, created_at, updated_at';
/** A função do servidor do CDI e do IPCA (D-093). */
const INDICES_FUNCTION = 'indices';
const PRECOS_FUNCTION = 'precos';

/** A resposta da função "precos", conferida: título, vencimento e preço inteiros e no formato; cota em texto decimal. Nada errado na tela. */
function toPublicPrices(data: unknown): PublicPrices {
  const d = (data ?? {}) as { treasury?: unknown; fundos?: unknown; fetchedOn?: unknown };
  const int = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null);
  let treasury: TreasuryPrices | null = null;
  const t = d.treasury as { on?: unknown; titles?: unknown } | null | undefined;
  if (t && typeof t.on === 'string' && ISO_DATE.test(t.on) && Array.isArray(t.titles)) {
    const titles: TreasuryPrice[] = [];
    for (const x of t.titles as Record<string, unknown>[]) {
      const pu = int(x?.puSellCents);
      if (typeof x?.title !== 'string' || typeof x.maturityOn !== 'string' || !ISO_DATE.test(x.maturityOn) || pu === null || pu <= 0) continue;
      titles.push({ title: x.title, maturityOn: x.maturityOn, puSellCents: pu, puBuyCents: int(x.puBuyCents), rateSellBp: int(x.rateSellBp), rateBuyBp: int(x.rateBuyBp) });
    }
    treasury = { on: t.on, titles };
  }
  const fundos: Record<string, FundQuoteResult> = {};
  if (typeof d.fundos === 'object' && d.fundos !== null) {
    for (const [cnpj, q] of Object.entries(d.fundos as Record<string, unknown>)) {
      if (!/^[0-9A-Z]{14}$/.test(cnpj)) continue;
      const v = q as { on?: unknown; quota?: unknown; subclasses?: unknown } | null;
      if (v === null) fundos[cnpj] = null;
      else if (v.subclasses === true) fundos[cnpj] = { subclasses: true };
      else if (typeof v.on === 'string' && ISO_DATE.test(v.on) && typeof v.quota === 'string' && /^\d+(\.\d{1,12})?$/.test(v.quota)) fundos[cnpj] = { on: v.on, quota: v.quota };
    }
  }
  return { treasury, fundos, fetchedOn: typeof d.fetchedOn === 'string' && ISO_DATE.test(d.fetchedOn) ? d.fetchedOn : '' };
}

function toGoal(g: GoalRow): Goal {
  const targetCents = whole(g.target_cents);
  const base = wholeOrNull(g.essential_base_cents);
  const months = wholeOrNull(g.essential_months);
  const source = g.essential_base_source ?? null;
  const initialCents = whole(g.initial_cents);
  const depositsCents = whole(g.deposits_cents);
  const withdrawalsCents = whole(g.withdrawals_cents);
  const incomeCents = whole(g.income_cents);
  const appreciationCents = whole(g.appreciation_cents);
  const depreciationCents = whole(g.depreciation_cents);
  const savedCents = whole(g.saved_cents);
  const reserve = g.goal_type === 'emergencia';
  const consistent =
    GOAL_TYPES.includes(g.goal_type) &&
    GOAL_STATUSES.includes(g.status) &&
    (g.target_month === null || FIRST_DAY.test(g.target_month)) &&
    (g.last_movement_on === null || ISO_DATE.test(g.last_movement_on)) &&
    (reserve
      ? base !== null && months !== null && source !== null && ESSENTIAL_BASE_SOURCES.includes(source) && targetCents === base * months
      : base === null && months === null && source === null) &&
    savedCents === initialCents + depositsCents + incomeCents + appreciationCents - withdrawalsCents - depreciationCents;
  if (!consistent) throw new RepoError('desconhecido', 'meta_inconsistente');
  return {
    id: g.id,
    contextId: g.context_id,
    goalType: g.goal_type,
    name: g.name,
    targetCents,
    targetMonth: g.target_month === null ? null : g.target_month.slice(0, 7),
    plannedMonthlyCents: wholeOrNull(g.planned_monthly_cents),
    essentialBaseCents: base,
    essentialMonths: months,
    essentialBaseSource: source,
    status: g.status,
    createdBy: g.created_by,
    version: whole(g.version),
    createdAt: g.created_at,
    updatedAt: g.updated_at,
    savedCents,
    initialCents,
    depositsCents,
    withdrawalsCents,
    incomeCents,
    appreciationCents,
    depreciationCents,
    lastMovementOn: g.last_movement_on,
    priority: g.priority === null || g.priority === undefined ? null : whole(g.priority),
    valueSource: g.value_source === 'investimentos' ? 'investimentos' : 'registros',
  };
}

/** Conta: tipo e situação da lista, nome de 1 a 40 caracteres e versão a partir de 1 (financial_accounts). */
function toAccount(a: AccountRow): FinancialAccount {
  const consistent =
    ACCOUNT_KINDS.includes(a.kind) &&
    (a.status === 'ativa' || a.status === 'arquivada') &&
    typeof a.name === 'string' &&
    [...a.name].length >= 1 &&
    [...a.name].length <= ACCOUNT_NAME_MAX &&
    Number.isInteger(Number(a.version)) &&
    Number(a.version) >= 1 &&
    (a.is_default !== true || a.status === 'ativa');
  if (!consistent) throw new RepoError('desconhecido', 'conta_inconsistente');
  return {
    id: a.id,
    contextId: a.context_id,
    name: a.name,
    currency: 'BRL',
    initialBalanceCents: a.initial_balance_cents === null || a.initial_balance_cents === undefined ? null : Number(a.initial_balance_cents),
    kind: a.kind,
    status: a.status,
    isDefault: a.is_default === true,
    version: Number(a.version),
  };
}

/** Movimento: tipo da lista, valor positivo (o sentido vem do tipo), data AAAA-MM-DD e observação de 1 a 80 caracteres. */
function toGoalMovement(m: GoalMovementRow): GoalMovement {
  const amountCents = whole(m.amount_cents);
  const consistent =
    GOAL_MOVEMENT_KINDS.includes(m.kind) &&
    amountCents >= 1 &&
    ISO_DATE.test(m.occurred_on) &&
    (m.note === null || (typeof m.note === 'string' && m.note.length >= 1 && m.note.length <= GOAL_NOTE_MAX));
  // A conta só existe em aporte e resgate (goal_movements_conta).
  const accountId = m.account_id ?? null;
  if (!consistent || (accountId !== null && m.kind !== 'aporte' && m.kind !== 'resgate')) throw new RepoError('desconhecido', 'movimento_inconsistente');
  return {
    id: m.id,
    goalId: m.goal_id,
    contextId: m.context_id,
    kind: m.kind,
    amountCents,
    occurredOn: m.occurred_on,
    note: m.note,
    accountId,
    createdBy: m.created_by,
    version: whole(m.version),
    createdAt: m.created_at,
    updatedAt: m.updated_at,
  };
}

/**
 * Resposta do plano de guardar. "consigo" tem valor (R$ 1,00 a R$ 9.999.999,99) e nenhuma data de volta; as outras duas não
 * têm valor e voltam depois do dia da resposta (savings_checks_valor e savings_checks_retorno).
 */
function toSavingsCheck(r: SavingsCheckRow): SavingsCheck {
  const monthly = wholeOrNull(r.monthly_cents);
  const version = whole(r.version);
  const answered = ISO_DATE.test(r.answered_on);
  const consistent =
    SAVINGS_ANSWERS.includes(r.answer) &&
    answered &&
    version >= 1 &&
    (r.answer === 'consigo'
      ? monthly !== null && monthly >= SAVINGS_MIN_MONTHLY_CENTS && monthly <= MAX_RECORD_CENTS && r.ask_again_on === null
      : monthly === null && r.ask_again_on !== null && ISO_DATE.test(r.ask_again_on) && r.ask_again_on > r.answered_on);
  if (!consistent) throw new RepoError('desconhecido', 'guardar_inconsistente');
  return {
    contextId: r.context_id,
    answer: r.answer,
    monthlyCents: monthly,
    answeredOn: r.answered_on,
    askAgainOn: r.ask_again_on,
    version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** "Como você conheceu o Clarevo?": uma das seis origens, versão de 1 em diante e as duas datas. Sem resposta (versão 0), o banco devolve origem nula. */
/** Retorno de my_<canal> e unlink_<canal>. Quem escreve nunca vem: o banco guarda só o resumo. */
interface ChatStateRow {
  linked: boolean;
  context_id: string | null;
  linked_at: string | null;
  code_context_id: string | null;
  code_expires_at: string | null;
}

function toChatState(r: ChatStateRow | null): ChatLinkState {
  if (!r || typeof r.linked !== 'boolean' || r.linked !== (r.context_id !== null) || r.linked !== (r.linked_at !== null)
      || (r.code_context_id === null) !== (r.code_expires_at === null)) {
    throw new RepoError('desconhecido', 'mensagens_inconsistente');
  }
  return { linked: r.linked, contextId: r.context_id, linkedAt: r.linked_at, codeContextId: r.code_context_id, codeExpiresAt: r.code_expires_at };
}

/** Retorno de create_<canal>_code: o código só na primeira resposta (na repetição, nulo). */
function toChatCode(r: { code: string | null; context_id: string; expires_at: string | null } | null): ChatCode {
  if (!r || typeof r.context_id !== 'string' || (r.code !== null && !/^[A-HJ-NP-Z2-9]{8}$/.test(r.code)) || (r.code !== null && !r.expires_at)) {
    throw new RepoError('desconhecido', 'codigo_inconsistente');
  }
  return { code: r.code, contextId: r.context_id, expiresAt: r.expires_at };
}

function toSignupSource(r: SignupSourceRow): SignupSource {
  const version = whole(r.version);
  if (typeof r.source !== 'string' || !(SIGNUP_SOURCES as readonly string[]).includes(r.source) || version < 1 || !r.answered_at || !r.updated_at) {
    throw new RepoError('desconhecido', 'origem_inconsistente');
  }
  return { source: r.source as SignupSourceOption, version, answeredAt: r.answered_at, updatedAt: r.updated_at };
}

const CARD_STATUSES: readonly CardStatus[] = ['ativo', 'arquivado'];
const CARD_ENTRY_KINDS: readonly CardEntryKind[] = ['compra', 'encargo', 'estorno', 'saldo_anterior'];
const CARD_CHARGE_TYPES: readonly CardChargeType[] = ['juros', 'multa', 'iof', 'anuidade', 'tarifa'];
const INVOICE_STATUSES: readonly InvoiceItem['status'][] = ['aberta', 'fechada', 'paga', 'paga_em_parte'];

/**
 * Cartão (card_items). O banco só guarda o apelido e os 4 últimos dígitos: qualquer outra forma de final é recusada aqui
 * (nunca mostrar nem repassar algo que pareça um número de cartão). O apelido do banco vira name.
 */
function toCard(c: CardRow): Card {
  const closingDay = whole(c.closing_day);
  const dueDay = whole(c.due_day);
  const limit = wholeOrNull(c.limit_cents);
  const consistent =
    CARD_STATUSES.includes(c.status) &&
    (c.last_digits === null || /^\d{4}$/.test(c.last_digits)) &&
    closingDay >= 1 &&
    closingDay <= 31 &&
    dueDay >= 1 &&
    dueDay <= 31 &&
    (limit === null || limit >= 1) &&
    ISO_DATE.test(c.current_closing_on) &&
    ISO_DATE.test(c.current_due_on);
  if (!consistent) throw new RepoError('desconhecido', 'cartao_inconsistente');
  return {
    id: c.id,
    contextId: c.context_id,
    name: c.nickname,
    lastDigits: c.last_digits ?? null,
    closingDay,
    dueDay,
    limitCents: limit,
    status: c.status,
    createdBy: c.created_by,
    version: whole(c.version),
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    usedCents: whole(c.used_cents),
    currentMonth: invoiceMonthOf(c.current_month),
    currentClosingOn: c.current_closing_on,
    currentDueOn: c.current_due_on,
  };
}

/**
 * Lançamento do cartão (card_entry_items). A compra é uma linha, com o valor total, as parcelas e a fatura da 1ª parcela;
 * só a compra tem data de compra e só o encargo tem tipo. O resumo da chave da nota, quando existe, só vale na compra e tem a
 * forma do banco.
 */
function toCardEntry(e: CardEntryRow): CardEntry {
  const amountCents = whole(e.amount_cents);
  const installments = whole(e.installments);
  const installmentOffset = whole(e.installment_offset ?? 0);
  const purchase = e.kind === 'compra';
  const receiptKey = e.receipt_key ?? null;
  const consistent =
    CARD_ENTRY_KINDS.includes(e.kind) &&
    amountCents >= 1 &&
    installments >= 1 &&
    installments <= 48 &&
    installmentOffset >= 0 &&
    installmentOffset + installments <= 48 &&
    (purchase || installmentOffset === 0) &&
    (purchase ? e.purchased_on != null && ISO_DATE.test(e.purchased_on) : e.purchased_on == null && installments === 1) &&
    (e.kind === 'encargo' ? e.charge_kind != null && CARD_CHARGE_TYPES.includes(e.charge_kind) : e.charge_kind == null) &&
    (receiptKey === null || (purchase && receiptKeyValid(receiptKey)));
  if (!consistent) throw new RepoError('desconhecido', 'lancamento_inconsistente');
  return {
    id: e.id,
    contextId: e.context_id,
    cardId: e.card_id,
    kind: e.kind,
    description: e.description ?? null,
    category: e.category ?? null,
    chargeType: e.charge_kind ?? null,
    purchasedOn: e.purchased_on ?? null,
    amountCents,
    installments,
    ...(installmentOffset > 0 ? { installmentOffset } : {}),
    invoiceMonth: invoiceMonthOf(e.invoice_month),
    sourceMonth: e.source_month == null ? null : invoiceMonthOf(e.source_month),
    paymentRecordId: e.payment_record_id ?? null,
    receiptKey,
    createdBy: e.created_by,
    version: whole(e.version),
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  };
}

/** Fatura (invoice_items). Com conta, id e versão vêm juntos; sem conta (total <= 0), nada a pagar e nenhum pagamento. */
function toInvoiceItem(i: InvoiceItemRow): InvoiceItem {
  const commitmentVersion = wholeOrNull(i.commitment_version);
  const toPayCents = whole(i.to_pay_cents);
  const consistent =
    INVOICE_STATUSES.includes(i.status) &&
    ISO_DATE.test(i.closing_on) &&
    ISO_DATE.test(i.due_on) &&
    (i.commitment_id === null) === (commitmentVersion === null) &&
    typeof i.amount_is_estimate === 'boolean' &&
    toPayCents >= 0 &&
    ((i.status === 'paga' || i.status === 'paga_em_parte') === (i.paid_record_id != null));
  if (!consistent) throw new RepoError('desconhecido', 'fatura_inconsistente');
  return {
    cardId: i.card_id,
    month: invoiceMonthOf(i.month),
    closingOn: i.closing_on,
    dueOn: i.due_on,
    status: i.status,
    totalCents: whole(i.total_cents),
    purchasesCents: whole(i.purchases_cents),
    chargesCents: whole(i.charges_cents),
    carriedInCents: whole(i.carried_in_cents),
    refundsCents: whole(i.refunds_cents),
    creditCents: whole(i.credit_cents),
    entryCount: whole(i.entry_count),
    commitmentId: i.commitment_id ?? null,
    commitmentVersion,
    amountIsEstimate: i.amount_is_estimate,
    toPayCents,
    paidRecordId: i.paid_record_id ?? null,
    paidCents: wholeOrNull(i.paid_cents),
    paidOn: i.paid_on ?? null,
    paidAccountId: i.paid_account_id ?? null,
    leftOverCents: wholeOrNull(i.left_over_cents),
  };
}

/** Páginas de 500 linhas até acabar: a API limita cada resposta, e uma lista incompleta não pode aparecer como confirmada. */
async function readAll<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message?: string; code?: string; details?: string | null } | null }>,
): Promise<T[]> {
  const PAGE = 500;
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) throw repoError(error);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) break;
  }
  return rows;
}

/**
 * Até `limit` linhas, em páginas de 500 (a API limita cada resposta), pedindo uma a mais para saber se havia mais:
 * `truncated` é verdadeiro só quando existe pelo menos uma linha além do limite. Páginas por posição podem repetir uma linha se
 * algo mudar entre os pedidos: as repetidas (mesmo id) saem, mantendo a ordem em que chegaram.
 */
async function readUpTo<T extends { id: string }>(
  limit: number,
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message?: string; code?: string; details?: string | null } | null }>,
): Promise<SearchPage<T>> {
  const PAGE = 500;
  const want = limit + 1;
  const rows: T[] = [];
  const seen = new Set<string>();
  // `from` anda pelas linhas lidas (repetidas incluídas); cada pedido traz no máximo o que ainda falta.
  for (let from = 0; rows.length < want; ) {
    const size = Math.min(PAGE, want - rows.length);
    const { data, error } = await fetchPage(from, from + size - 1);
    if (error) throw repoError(error);
    for (const row of data ?? []) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
    if ((data?.length ?? 0) < size) break;
    from += size;
  }
  return { items: rows.slice(0, limit), truncated: rows.length > limit };
}

/** Filtros da busca (período, categoria, valor e texto) sobre a coluna de data da tabela; `Sem categoria` pede a coluna nula. */
function searchFilters<
  Q extends {
    gte(column: string, value: unknown): Q;
    lte(column: string, value: unknown): Q;
    eq(column: string, value: unknown): Q;
    is(column: string, value: null): Q;
    ilike(column: string, pattern: string): Q;
  },
>(query: Q, filter: RecordSearchFilter, dateColumn: string): Q {
  let q = query;
  if (filter.from !== null) q = q.gte(dateColumn, filter.from);
  if (filter.to !== null) q = q.lte(dateColumn, filter.to);
  if (filter.category !== null) q = filter.category === NO_CATEGORY_LABEL ? q.is('category', null) : q.eq('category', filter.category);
  if (filter.minCents !== null) q = q.gte('amount_cents', filter.minCents);
  if (filter.maxCents !== null) q = q.lte('amount_cents', filter.maxCents);
  // Texto: um ILIKE por palavra (todas precisam aparecer), mais largo que a conferência exata do aparelho; assim o limite de
  // linhas vale só para o que combina. O texto vai na consulta e não é guardado em lugar nenhum.
  for (const term of filter.terms) q = q.ilike('description', searchTermPattern(term));
  return q;
}

/** Só {id, version}: um campo a mais faria a conferência de conjunto do banco recusar a escrita. */
const affectedJson = (list: readonly AffectedRef[]) => list.map((a) => ({ id: a.id, version: a.version }));

export class SupabaseRepository implements RecordsRepository {
  constructor(
    private readonly db: SupabaseClient,
    private readonly user: { id: string },
  ) {}

  async getSpace(): Promise<PersonalSpace | null> {
    const [person, ctx] = await Promise.all([
      this.db.from('persons').select('id, display_name, time_zone').eq('id', this.user.id).maybeSingle(),
      this.db.from('financial_contexts').select('id').eq('owner_person_id', this.user.id).eq('kind', 'pessoal').maybeSingle(),
    ]);
    if (person.error) throw repoError(person.error);
    if (ctx.error) throw repoError(ctx.error);
    if (!person.data || !ctx.data) return null;
    // Só as contas ativas, a principal primeiro (os seletores e a conta que vem marcada). A RLS já esconde as excluídas.
    const accounts = await this.db
      .from('financial_accounts')
      .select(ACCOUNT_COLUMNS)
      .eq('context_id', ctx.data.id)
      .eq('status', 'ativa')
      .order('is_default', { ascending: false })
      .order('created_at')
      .order('id');
    if (accounts.error) throw repoError(accounts.error);
    if (accounts.data.length === 0) return null;
    return {
      personId: person.data.id,
      displayName: person.data.display_name,
      timeZone: person.data.time_zone,
      personalContextId: ctx.data.id,
      accounts: (accounts.data as AccountRow[]).map(toAccount),
    };
  }

  async ensurePersonalSpace(accountName: string, timeZone?: string) {
    const { error } = await this.db.rpc('ensure_personal_space', { p_account_name: accountName, p_time_zone: timeZone ?? null });
    if (error) throw repoError(error);
    const space = await this.getSpace();
    if (!space) throw new RepoError('desconhecido');
    return space;
  }

  // -------------------------------------------------------------------------
  // Contas de origem do dinheiro (D-043): as cinco funções da migração 0010
  // -------------------------------------------------------------------------

  /** Contas não excluídas do contexto: ativas (a principal primeiro) e arquivadas (por criação). */
  async listAccounts(contextId: string): Promise<FinancialAccount[]> {
    const rows = await readAll<AccountRow>((from, to) =>
      this.db
        .from('financial_accounts')
        .select(ACCOUNT_COLUMNS)
        .eq('context_id', contextId)
        // 'ativa' vem depois de 'arquivada' na ordem do texto: descendente põe as ativas antes, a principal no topo.
        .order('status', { ascending: false })
        .order('is_default', { ascending: false })
        .order('created_at')
        .order('id')
        .range(from, to),
    );
    // A ordem final não depende do agrupamento do banco: ativas primeiro (a principal no topo), depois as arquivadas.
    const all = rows.map(toAccount);
    return [...activeAccounts(all), ...all.filter((a) => a.status === 'arquivada')];
  }

  /** As cinco funções devolvem a conta em jsonb (na repetição, a conta atual): sem .single(). */
  private async callAccount(fn: string, args: Record<string, unknown>): Promise<FinancialAccount> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toAccount(data as AccountRow);
  }

  createAccount(key: string, contextId: string, input: AccountInput) {
    return this.callAccount('create_account', { p_idempotency_key: key, p_context_id: contextId, p_name: input.name, p_kind: input.kind });
  }

  updateAccount(key: string, id: string, expectedVersion: number, input: AccountInput) {
    return this.callAccount('update_account', {
      p_idempotency_key: key,
      p_account_id: id,
      p_expected_version: expectedVersion,
      p_name: input.name,
      p_kind: input.kind,
    });
  }

  setDefaultAccount(key: string, id: string, expectedVersion: number) {
    return this.callAccount('set_default_account', { p_idempotency_key: key, p_account_id: id, p_expected_version: expectedVersion });
  }

  setAccountStatus(key: string, id: string, expectedVersion: number, status: AccountStatus, newDefaultId: string | null = null) {
    return this.callAccount('set_account_status', {
      p_idempotency_key: key,
      p_account_id: id,
      p_expected_version: expectedVersion,
      p_status: status,
      p_new_default_id: newDefaultId,
    });
  }

  deleteAccount(key: string, id: string, expectedVersion: number) {
    return this.callAccount('delete_account', { p_idempotency_key: key, p_account_id: id, p_expected_version: expectedVersion });
  }

  /** Só operações de contas, da própria pessoa; a conta é o target_id. */
  async findAccountOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('action, target_id')
      .eq('idempotency_key', key)
      .in('action', ACCOUNT_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    if (!data) return null;
    const target = data.target_id as string | null;
    if (!target) throw new RepoError('desconhecido', 'operacao_inconsistente');
    return { action: data.action as AccountAction, accountId: target };
  }

  /**
   * Lê o mês inteiro em páginas: a API limita cada resposta, e um total incompleto não pode aparecer como confirmado. O mês é o
   * em que o registro conta (`counted_month`, migração 0030): o da data ou, no recebimento marcado do mês seguinte, o seguinte (D-089 A).
   */
  async listRecords(contextId: string, month: IsoMonth) {
    const { start } = monthRange(month);
    const PAGE = 500;
    const rows: RecordRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db
        .from('financial_records')
        .select('*')
        .eq('context_id', contextId)
        .eq('counted_month', start)
        .order('occurred_on', { ascending: false })
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw repoError(error);
      rows.push(...(data as RecordRow[]));
      if (data.length < PAGE) break;
    }
    return rows.map(toRecord);
  }

  /**
   * Buscar em Movimentos (D-045): período, tipo, categoria, conta e valor no servidor, do mais recente ao mais antigo, até 1.000
   * linhas (ou `limit`, que a exportação de dados, D-047, eleva a 20.000). O texto da descrição entra como filtro mais largo (ILIKE por palavra, `_` no lugar das letras que podem ter acento) e o
   * aparelho confere o resto, sem diferenciar acentos. Só leitura, na mesma tabela que listRecords.
   */
  async searchRecords(contextId: string, filter: RecordSearchFilter, limit: number = SEARCH_LIMIT): Promise<SearchPage<FinancialRecord>> {
    const page = await readUpTo<RecordRow>(limit, (from, to) => {
      let q = searchFilters(this.db.from('financial_records').select('*').eq('context_id', contextId), filter, 'occurred_on');
      if (filter.kind !== null) q = q.eq('kind', filter.kind);
      if (filter.accountId !== null) q = q.eq('account_id', filter.accountId);
      return q
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to);
    });
    return { items: page.items.map(toRecord), truncated: page.truncated };
  }

  /** Compras no cartão (uma linha por compra, valor total) pela data da compra; sem recebimento nem conta de origem no filtro. */
  async searchCardPurchases(contextId: string, filter: RecordSearchFilter, limit: number = SEARCH_LIMIT): Promise<SearchPage<CardEntry>> {
    if (filter.kind === 'receita' || filter.accountId !== null) return { items: [], truncated: false };
    const page = await readUpTo<CardEntryRow>(limit, (from, to) =>
      searchFilters(this.db.from('card_entry_items').select('*').eq('context_id', contextId).eq('kind', 'compra'), filter, 'purchased_on')
        .order('purchased_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    return { items: page.items.map(toCardEntry), truncated: page.truncated };
  }

  async getRecord(id: string) {
    const { data, error } = await this.db.from('financial_records').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toRecord(data as RecordRow) : null;
  }

  /**
   * Contas a pagar do contexto: todas com vencimento no mês (abertas e pagas), as pagas com data de
   * pagamento no mês (paid_on vem do gasto vivo) e as abertas de outros meses.
   * Em páginas, como listRecords: um total incompleto não pode aparecer como confirmado.
   */
  async listCommitments(contextId: string, month: IsoMonth): Promise<Commitment[]> {
    const { start, endExclusive } = monthRange(month);
    const PAGE = 500;
    const rows: CommitmentRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db
        .from('commitment_items')
        .select('*')
        .eq('context_id', contextId)
        .or(
          `and(due_on.gte.${start},due_on.lt.${endExclusive}),and(paid_on.gte.${start},paid_on.lt.${endExclusive}),status.eq.aberto`,
        )
        .order('due_on')
        .order('created_at')
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw repoError(error);
      rows.push(...(data as CommitmentRow[]));
      if (data.length < PAGE) break;
    }
    return rows.map(toCommitment);
  }

  async getCommitment(id: string) {
    const { data, error } = await this.db.from('commitment_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toCommitment(data as CommitmentRow) : null;
  }

  /** Só operações de registro: a chave de um pagamento não pode ser lida como edição do gasto. */
  async findOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('record_id')
      .eq('idempotency_key', key)
      .in('action', RECORD_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    return data ? { recordId: data.record_id as string } : null;
  }

  async findCommitmentOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('action, commitment_id, record_id')
      .eq('idempotency_key', key)
      .in('action', COMMITMENT_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    return data
      ? {
          action: data.action as CommitmentAction,
          commitmentId: data.commitment_id as string,
          recordId: (data.record_id as string | null) ?? null,
        }
      : null;
  }

  /** Só operações de série: o alvo fica em target_id. */
  async findSeriesOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('action, target_id')
      .eq('idempotency_key', key)
      .in('action', SERIES_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    return data ? { action: data.action as SeriesAction, seriesId: data.target_id as string } : null;
  }

  private async call(fn: string, args: Record<string, unknown>) {
    const { data, error } = await this.db.rpc(fn, args).single();
    if (error) throw repoError(error);
    return toRecord(data as RecordRow);
  }

  createRecord(key: string, contextId: string, kind: RecordKind, input: RecordInput) {
    return this.call('create_record', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_account_id: input.accountId,
      p_kind: kind,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_description: input.description,
      p_category: input.category,
      // Só despesa lida de uma nota (D-038): o resumo SHA-256, nunca a chave. Sem nota, o hash é o de antes.
      ...(input.receiptKey != null ? { p_receipt_key: input.receiptKey } : {}),
      // Só quando ligado (D-089 A): sem a marca, a chamada é a de antes.
      ...(input.nextMonth === true ? { p_next_month: true } : {}),
      // Subcategoria e rendimento de investimento (D-107): só quando vêm.
      ...(input.subcategory ? { p_subcategory: input.subcategory } : {}),
      ...(input.investmentId ? { p_investment_id: input.investmentId } : {}),
      // Marcas da entrada do negócio (D-122, migração 0045): só quando vêm; sem elas, a chamada é a de antes.
      ...(input.marks ? { p_marks: marksPayload(input.marks) } : {}),
    });
  }

  updateRecord(key: string, id: string, expectedVersion: number, input: RecordInput) {
    return this.call('update_record', {
      p_idempotency_key: key,
      p_record_id: id,
      p_expected_version: expectedVersion,
      p_account_id: input.accountId,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_description: input.description,
      p_category: input.category,
      // Ausente mantém a marca do mês seguinte enquanto a data cabe (D-089 A); o formulário de recebimento manda true ou false.
      ...(input.nextMonth !== undefined ? { p_next_month: input.nextMonth } : {}),
      // D-107: o tipo novo; a subcategoria ('' tira); o investimento (null desliga, um id liga). Ausentes: a chamada é a de antes.
      ...(input.kind !== undefined ? { p_kind: input.kind } : {}),
      ...(input.subcategory !== undefined ? { p_subcategory: input.subcategory ?? '' } : {}),
      ...(input.investmentId !== undefined
        ? input.investmentId === null
          ? { p_link_investment: false }
          : { p_link_investment: true, p_investment_id: input.investmentId }
        : {}),
      // D-122: as marcas só quando vêm (nulo no banco mantém as de antes, menos num gasto).
      ...(input.marks ? { p_marks: marksPayload(input.marks) } : {}),
    });
  }

  deleteRecord(key: string, id: string, expectedVersion: number) {
    return this.call('delete_record', { p_idempotency_key: key, p_record_id: id, p_expected_version: expectedVersion });
  }

  /** Funções de conta a pagar devolvem jsonb {commitment, record}: sem .single(). */
  private async callCommitment(fn: string, args: Record<string, unknown>): Promise<CommitmentWrite> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    const result = data as CommitmentResult | null;
    if (!result?.commitment) throw new RepoError('desconhecido');
    return { commitment: toCommitment(result.commitment), record: result.record ? toRecord(result.record) : null };
  }

  /** Pagar e desfazer sempre devolvem o gasto envolvido. */
  private async callPayment(fn: string, args: Record<string, unknown>) {
    const { commitment, record } = await this.callCommitment(fn, args);
    if (!record) throw new RepoError('desconhecido');
    return { commitment, record };
  }

  createCommitment(key: string, contextId: string, input: CommitmentInput) {
    return this.callCommitment('create_commitment', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_amount_cents: input.amountCents,
      p_due_on: input.dueOn,
      p_description: input.description,
      p_category: input.category,
    });
  }

  /**
   * p_amount_is_estimate só vai em "Informar o valor da conta" (false). Sem ele, o banco mantém a marca e calcula
   * o mesmo hash da assinatura antiga: uma repetição em trânsito continua reconhecida.
   */
  updateCommitment(key: string, id: string, expectedVersion: number, input: CommitmentInput) {
    return this.callCommitment('update_commitment', {
      p_idempotency_key: key,
      p_commitment_id: id,
      p_expected_version: expectedVersion,
      p_amount_cents: input.amountCents,
      p_due_on: input.dueOn,
      p_description: input.description,
      p_category: input.category,
      ...(input.amountIsEstimate === false ? { p_amount_is_estimate: false } : {}),
    });
  }

  deleteCommitment(key: string, id: string, expectedVersion: number) {
    return this.callCommitment('delete_commitment', {
      p_idempotency_key: key,
      p_commitment_id: id,
      p_expected_version: expectedVersion,
    });
  }

  payCommitment(key: string, id: string, expectedVersion: number, input: PaymentRequest) {
    return this.callPayment('pay_commitment', {
      p_idempotency_key: key,
      p_commitment_id: id,
      p_expected_version: expectedVersion,
      p_account_id: input.accountId,
      p_amount_cents: input.amountCents,
      p_paid_on: input.paidOn,
      p_category: input.category,
    });
  }

  undoCommitmentPayment(key: string, id: string, expectedVersion: number, keepRecord = false) {
    return this.callPayment('undo_commitment_payment', {
      p_idempotency_key: key,
      p_commitment_id: id,
      p_expected_version: expectedVersion,
      // D-107: só quando pedido, para a chamada de antes continuar igual.
      ...(keepRecord ? { p_keep_record: true } : {}),
    });
  }

  /** D-107: pay_commitment com p_record_id (o gasto que já existe vira o pagamento); a categoria fica a do gasto. */
  linkRecordToCommitment(key: string, commitmentId: string, expectedVersion: number, record: LinkableRecord) {
    return this.callPayment('pay_commitment', {
      p_idempotency_key: key,
      p_commitment_id: commitmentId,
      p_expected_version: expectedVersion,
      p_account_id: record.accountId,
      p_amount_cents: record.amountCents,
      p_paid_on: record.occurredOn,
      p_category: null,
      p_record_id: record.id,
    });
  }

  /** Gastos fixos, parcelamentos e contas do ano do contexto (inclusive encerrados), em páginas como as demais listas. */
  async listSeries(contextId: string): Promise<CommitmentSeries[]> {
    const PAGE = 500;
    const rows: SeriesRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db
        .from('series_items')
        .select('*')
        .eq('context_id', contextId)
        .order('created_at')
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw repoError(error);
      rows.push(...(data as SeriesRow[]));
      if (data.length < PAGE) break;
    }
    return rows.map(toSeries);
  }

  async getSeries(id: string) {
    const { data, error } = await this.db.from('series_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toSeries(data as SeriesRow) : null;
  }

  /** Ocorrências vivas (abertas e pagas), da mais recente para a mais antiga, até 60. */
  async listSeriesOccurrences(seriesId: string) {
    const { data, error } = await this.db
      .from('commitment_items')
      .select('*')
      .eq('series_id', seriesId)
      .order('occurrence_number', { ascending: false })
      .limit(60);
    if (error) throw repoError(error);
    return (data as CommitmentRow[]).map(toCommitment);
  }

  /**
   * Todas as ocorrências vivas em aberto, por número crescente, sem limite: em páginas, como listCommitments,
   * porque o banco confere o conjunto inteiro nas escritas de série.
   */
  async listOpenSeriesOccurrences(seriesId: string): Promise<Commitment[]> {
    const PAGE = 500;
    const rows: CommitmentRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db
        .from('commitment_items')
        .select('*')
        .eq('series_id', seriesId)
        .eq('status', 'aberto')
        .order('occurrence_number')
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw repoError(error);
      rows.push(...(data as CommitmentRow[]));
      if (data.length < PAGE) break;
    }
    return rows.map(toCommitment);
  }

  /** Funções de série devolvem jsonb {series, occurrences, changed}: sem .single(). */
  private async callSeries(fn: string, args: Record<string, unknown>): Promise<SeriesWrite> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    const result = data as SeriesResult | null;
    if (!result?.series) throw new RepoError('desconhecido');
    return {
      series: toSeries(result.series),
      occurrences: (result.occurrences ?? []).map(toCommitment),
      changed: Number(result.changed),
    };
  }

  /**
   * p_parts_per_year só vai na conta do ano. Sem ele, o banco calcula o mesmo hash do Ciclo A: uma repetição em
   * trânsito de gasto fixo ou parcelamento continua reconhecida.
   */
  createSeries(key: string, contextId: string, input: SeriesInput) {
    return this.callSeries('create_series', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_kind: input.kind,
      p_nature: input.nature,
      p_description: input.description,
      p_category: input.category,
      p_amount_cents: input.amountCents,
      p_amount_mode: input.amountMode,
      p_due_day: input.dueDay,
      p_first_due_month: `${input.firstDueMonth}-01`,
      p_first_number: input.firstNumber,
      p_installment_total: input.installmentTotal,
      p_last_month: input.lastMonth ? `${input.lastMonth}-01` : null,
      ...(input.partsPerYear != null ? { p_parts_per_year: input.partsPerYear } : {}),
    });
  }

  updateSeriesFrom(
    key: string,
    id: string,
    expectedVersion: number,
    fromNumber: number,
    expectedAffected: AffectedRef[],
    input: SeriesEditInput,
  ) {
    return this.callSeries('update_series_from', {
      p_idempotency_key: key,
      p_series_id: id,
      p_expected_version: expectedVersion,
      p_from_number: fromNumber,
      p_expected_affected: affectedJson(expectedAffected),
      p_nature: input.nature,
      p_description: input.description,
      p_category: input.category,
      p_amount_cents: input.amountCents,
      p_amount_mode: input.amountMode,
      p_due_day: input.dueDay,
    });
  }

  endSeries(key: string, id: string, expectedVersion: number, lastNumber: number | null, expectedAffected: AffectedRef[]) {
    return this.callSeries('end_series', {
      p_idempotency_key: key,
      p_series_id: id,
      p_expected_version: expectedVersion,
      p_last_number: lastNumber,
      p_expected_affected: affectedJson(expectedAffected),
    });
  }

  deleteSeries(key: string, id: string, expectedVersion: number, expectedAffected: AffectedRef[]) {
    return this.callSeries('delete_series', {
      p_idempotency_key: key,
      p_series_id: id,
      p_expected_version: expectedVersion,
      p_expected_affected: affectedJson(expectedAffected),
    });
  }

  /**
   * Conta do ano, "Informar o valor de 2027": o ano é o da parcela `number`. O banco confere o conjunto esperado
   * (affectedByYear(…, 'informar')) e não muda a versão da série.
   */
  informSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[], amountCents: Cents) {
    return this.callSeries('inform_series_year', {
      p_idempotency_key: key,
      p_series_id: seriesId,
      p_number: number,
      p_expected_affected: affectedJson(expectedAffected),
      p_amount_cents: amountCents,
    });
  }

  /**
   * Conta do ano, "Tirar as parcelas de 2027" e a segunda etapa de "Paguei o ano todo de uma vez": o conjunto esperado
   * vem de affectedByYear(…, 'tirar') ou de wholeYearPayment(…).affectedAfterPayment.
   */
  skipSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[]) {
    return this.callSeries('skip_series_year', {
      p_idempotency_key: key,
      p_series_id: seriesId,
      p_number: number,
      p_expected_affected: affectedJson(expectedAffected),
    });
  }

  /**
   * Assinaturas (D-046, migração 0011). Marca ou desmarca o gasto fixo mensal; a série volta como nas outras escritas de série.
   * Com o banco ainda sem a 0011, a função não existe e a chamada falha (desconhecido); o app trata como "a marca não foi salva".
   */
  setSeriesSubscription(key: string, id: string, expectedVersion: number, subscription: boolean) {
    return this.callSeries('set_series_subscription', {
      p_idempotency_key: key,
      p_series_id: id,
      p_expected_version: expectedVersion,
      p_subscription: subscription,
    });
  }

  /** "Revisei minhas assinaturas": retorno {reviewed_on, changed}. Não conta como anotação. */
  async markSubscriptionsReviewed(key: string, contextId: string): Promise<SubscriptionReviewWrite> {
    const { data, error } = await this.db.rpc('mark_subscriptions_reviewed', { p_idempotency_key: key, p_context_id: contextId });
    if (error) throw repoError(error);
    const r = data as { reviewed_on?: string | null; changed?: number } | null;
    if (!r || typeof r.changed !== 'number') throw new RepoError('desconhecido');
    return { reviewedOn: typeof r.reviewed_on === 'string' ? r.reviewed_on.slice(0, 10) : null, changed: r.changed };
  }

  /** Volátil: vai por POST (padrão do rpc). Leitura basta; a autoria das contas criadas é de quem criou a série. */
  async syncSeriesOccurrences(contextId: string) {
    const { data, error } = await this.db.rpc('sync_series_occurrences', { p_context_id: contextId });
    if (error) throw repoError(error);
    const result = data as { created: number; created_overdue: number } | null;
    if (!result) throw new RepoError('desconhecido');
    return { created: Number(result.created), createdOverdue: Number(result.created_overdue) };
  }

  // -------------------------------------------------------------------------
  // Revisão dos últimos meses (D-030, Ciclo A4)
  // -------------------------------------------------------------------------

  /**
   * Atividade e marca da revisão da própria pessoa (RLS: person_id = auth.uid() e leitura no contexto). Sem linha, ou
   * sem leitura no contexto: null. O filtro por pessoa é redundante com a RLS, de propósito.
   */
  async getReturnReviewState(contextId: string): Promise<ReturnReviewState> {
    const [activity, review] = await Promise.all([
      this.db
        .from('context_activity')
        .select('last_write_on, absence_from_on, absence_until_on')
        .eq('context_id', contextId)
        .eq('person_id', this.user.id)
        .maybeSingle(),
      this.db
        .from('return_reviews')
        .select('reviewed_through, decision, decided_on, version')
        .eq('context_id', contextId)
        .eq('person_id', this.user.id)
        .maybeSingle(),
    ]);
    if (activity.error) throw repoError(activity.error);
    if (review.error) throw repoError(review.error);
    return {
      activity: activity.data ? toActivity(activity.data as ContextActivityRow) : null,
      mark: review.data ? toReviewMark(review.data as ReturnReviewRow) : null,
    };
  }

  /** Um item por mês de from a to (até 12), com zeros em mês sem anotação; mesmo critério de month_totals. */
  async monthsOverview(contextId: string, from: IsoMonth, to: IsoMonth): Promise<MonthOverview[]> {
    const { data, error } = await this.db.rpc('months_overview', { p_context_id: contextId, p_from: `${from}-01`, p_to: `${to}-01` });
    if (error) throw repoError(error);
    return ((data ?? []) as MonthOverviewRow[]).map(toMonthOverview);
  }

  /**
   * "Conferi este mês" (0016): marca que o mês já terminado não teve recebimentos ('recebimentos') ou pagamentos ('pagamentos', a base
   * de Pago); marcar espera a versão da linha que a tela leu (0 sem linha). Devolve o estado da marca; uma repetição com a mesma chave
   * devolve o estado de agora (a tela confere o `checked`). Reconciliação: repetir com a mesma chave e os mesmos argumentos.
   */
  async setMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck> {
    const { data, error } = await this.db.rpc('set_month_check', {
      p_context: contextId,
      p_month: `${month}-01`,
      p_kind: kind,
      p_key: key,
      p_version: expectedVersion,
    });
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toMonthCheck(data as MonthCheckRow);
  }

  /** Desfaz a marca (clear_month_check); desmarcar espera a versão da linha ligada que a tela leu. A linha fica, desligada, na versão seguinte. */
  async clearMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck> {
    const { data, error } = await this.db.rpc('clear_month_check', {
      p_context: contextId,
      p_month: `${month}-01`,
      p_kind: kind,
      p_key: key,
      p_version: expectedVersion,
    });
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toMonthCheck(data as MonthCheckRow);
  }

  /**
   * Contas vivas (abertas e pagas; a visão já tira as excluídas e as "não houve") com vencimento de from-01 até antes do
   * dia 1 do mês seguinte a to, por vencimento, criação e id. Em páginas, como listCommitments.
   */
  async listCommitmentsDueBetween(contextId: string, from: IsoMonth, to: IsoMonth): Promise<Commitment[]> {
    const start = `${from}-01`;
    const endExclusive = `${addMonths(to, 1)}-01`;
    const PAGE = 500;
    const rows: CommitmentRow[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await this.db
        .from('commitment_items')
        .select('*')
        .eq('context_id', contextId)
        .gte('due_on', start)
        .lt('due_on', endExclusive)
        .order('due_on')
        .order('created_at')
        .order('id')
        .range(offset, offset + PAGE - 1);
      if (error) throw repoError(error);
      rows.push(...(data as CommitmentRow[]));
      if (data.length < PAGE) break;
    }
    return rows.map(toCommitment);
  }

  /**
   * Conta do número n de uma série num dos 11 meses fechados anteriores ao atual: 'aberta' ou 'nao_houve' (gravada já
   * excluída só neste mês). Mesmo retorno {commitment, record: null} das funções de conta a pagar. Reconciliação:
   * findCommitmentOperation (criar_ocorrencia) ou repetir com a mesma chave e os mesmos argumentos.
   */
  createSeriesOccurrence(key: string, seriesId: string, expectedSeriesVersion: number, n: number, mode: OccurrenceMode) {
    return this.callCommitment('create_series_occurrence', {
      p_idempotency_key: key,
      p_series_id: seriesId,
      p_expected_version: expectedSeriesVersion,
      p_number: n,
      p_mode: mode,
    });
  }

  /**
   * Decisão da revisão (versão 0 = ainda não existe marca). Devolve a linha atual da marca; uma repetição com a mesma
   * chave devolve a linha atual, que pode ter versão maior.
   */
  async decideReturnReview(
    key: string,
    contextId: string,
    expectedVersion: number,
    reviewedThrough: IsoMonth,
    decision: ReturnDecision,
  ): Promise<ReturnReviewMark> {
    const { data, error } = await this.db.rpc('decide_return_review', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_expected_version: expectedVersion,
      p_reviewed_through: `${reviewedThrough}-01`,
      p_decision: decision,
    });
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toReviewMark(data as ReturnReviewRow);
  }

  // -------------------------------------------------------------------------
  // Renda de referência (D-026, Ciclo B)
  // -------------------------------------------------------------------------

  /** Referências vivas do contexto, por mês de início crescente (a RLS já tira as excluídas e o que a pessoa não lê). */
  async listIncomeReferences(contextId: string): Promise<IncomeReference[]> {
    const rows = await readAll<IncomeReferenceRow>((from, to) =>
      this.db
        .from('income_references')
        .select(INCOME_REFERENCE_COLUMNS)
        .eq('context_id', contextId)
        .is('deleted_at', null)
        .order('from_month', { ascending: true })
        .order('id')
        .range(from, to),
    );
    return rows.map(toIncomeReference);
  }

  /** As duas funções da renda de referência devolvem jsonb (a linha): sem .single(). */
  private async callReference(fn: string, args: Record<string, unknown>): Promise<IncomeReference> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toIncomeReference(data as IncomeReferenceRow);
  }

  /**
   * Versão 0 cria a referência do mês; a versão atual altera. O mês vai como AAAA-MM-01. Uma repetição com a mesma chave e o
   * mesmo conteúdo devolve a linha atual, que pode ser mais nova (ou até excluída): é assim que se reconcilia um resultado incerto.
   */
  setIncomeReference(key: string, contextId: string, fromMonth: IsoMonth, expectedVersion: number, amountCents: Cents, varies: boolean) {
    return this.callReference('set_income_reference', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_from_month: `${fromMonth}-01`,
      p_expected_version: expectedVersion,
      p_amount_cents: amountCents,
      p_varies: varies,
    });
  }

  /** Exclusão lógica: devolve a referência excluída (versão + 1). A anterior volta a valer. */
  deleteIncomeReference(key: string, id: string, expectedVersion: number) {
    return this.callReference('delete_income_reference', {
      p_idempotency_key: key,
      p_id: id,
      p_expected_version: expectedVersion,
    });
  }

  // -------------------------------------------------------------------------
  // Orçamento por categoria e limite pessoal de comprometimento (D-041, Ciclo F2)
  // -------------------------------------------------------------------------

  /** Linhas vivas do orçamento do contexto (a RLS já tira as excluídas e o que a pessoa não lê), por categoria e mês de início. */
  async listCategoryBudgets(contextId: string): Promise<CategoryBudget[]> {
    const rows = await readAll<CategoryBudgetRow>((from, to) =>
      this.db
        .from('category_budgets')
        .select(CATEGORY_BUDGET_COLUMNS)
        .eq('context_id', contextId)
        .is('deleted_at', null)
        .order('from_month', { ascending: true })
        .order('id')
        .range(from, to),
    );
    // A ordem das categorias é a do app, não a alfabética do banco.
    return rows
      .map(toCategoryBudget)
      .sort((a, b) => budgetOrder(a.category) - budgetOrder(b.category) || a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id));
  }

  /** As funções de orçamento e de limite devolvem jsonb (a linha): sem .single(). */
  private async callBudget(fn: string, args: Record<string, unknown>): Promise<CategoryBudget> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toCategoryBudget(data as CategoryBudgetRow);
  }

  private async callLimit(fn: string, args: Record<string, unknown>): Promise<CommitmentLimit> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toCommitmentLimit(data as CommitmentLimitRow);
  }

  /**
   * Versão 0 cria a linha da categoria no mês; a versão atual altera. O mês vai como AAAA-MM-01; amountCents null grava a linha que
   * encerra a vigência. Uma repetição com a mesma chave e o mesmo conteúdo devolve a linha atual (reconcilia um resultado incerto).
   */
  setCategoryBudget(key: string, contextId: string, category: string, fromMonth: IsoMonth, expectedVersion: number, amountCents: Cents | null) {
    return this.callBudget('set_category_budget', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_category: category,
      p_from_month: `${fromMonth}-01`,
      p_expected_version: expectedVersion,
      p_amount_cents: amountCents,
    });
  }

  /** Exclusão lógica: devolve a linha excluída (versão + 1). A anterior da categoria volta a valer. */
  deleteCategoryBudget(key: string, id: string, expectedVersion: number) {
    return this.callBudget('delete_category_budget', { p_idempotency_key: key, p_id: id, p_expected_version: expectedVersion });
  }

  /** month_budget: seis linhas (uma por categoria) com o orçamento vigente e o usado no mês (competência), calculado pelo banco. */
  async getMonthBudget(contextId: string, month: IsoMonth): Promise<MonthBudgetRead> {
    const { data, error } = await this.db.rpc('month_budget', { p_context_id: contextId, p_month: `${month}-01` });
    if (error) throw repoError(error);
    return toMonthBudget(month, (data ?? []) as MonthBudgetRow[]);
  }

  /** Limites vivos do contexto, por mês de início crescente (a RLS já tira os excluídos e o que a pessoa não lê). */
  async listCommitmentLimits(contextId: string): Promise<CommitmentLimit[]> {
    const rows = await readAll<CommitmentLimitRow>((from, to) =>
      this.db
        .from('commitment_limits')
        .select(COMMITMENT_LIMIT_COLUMNS)
        .eq('context_id', contextId)
        .is('deleted_at', null)
        .order('from_month', { ascending: true })
        .order('id')
        .range(from, to),
    );
    return rows.map(toCommitmentLimit);
  }

  /** percent null grava a linha que encerra a vigência ("Tirar o limite a partir de {mês}"). */
  setCommitmentLimit(key: string, contextId: string, fromMonth: IsoMonth, expectedVersion: number, percent: number | null) {
    return this.callLimit('set_commitment_limit', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_from_month: `${fromMonth}-01`,
      p_expected_version: expectedVersion,
      p_percent: percent,
    });
  }

  deleteCommitmentLimit(key: string, id: string, expectedVersion: number) {
    return this.callLimit('delete_commitment_limit', { p_idempotency_key: key, p_id: id, p_expected_version: expectedVersion });
  }

  // -------------------------------------------------------------------------
  // Metas e reserva para imprevistos (D-027, Ciclo C)
  // -------------------------------------------------------------------------

  /** Metas vivas do contexto, de todas as situações, por criação, com os totais dos movimentos (goal_items). */
  async listGoals(contextId: string): Promise<Goal[]> {
    const rows = await readAll<GoalRow>((from, to) =>
      this.db.from('goal_items').select('*').eq('context_id', contextId).order('created_at').order('id').range(from, to),
    );
    return rows.map(toGoal);
  }

  async getGoal(id: string): Promise<Goal | null> {
    const { data, error } = await this.db.from('goal_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toGoal(data as GoalRow) : null;
  }

  /** Imagens guardadas das metas do contexto (goal_images, sem a coluna da foto). */
  async listGoalImages(contextId: string): Promise<GoalImage[]> {
    const rows = await readAll<GoalImageRow>((from, to) =>
      this.db.from('goal_images').select('goal_id, image_key, has_photo, version, updated_at').eq('context_id', contextId).order('goal_id').range(from, to),
    );
    return rows.map(toGoalImage);
  }

  /** A foto pela função goal_photo (base64): só quem lê o espaço; sem foto, null. */
  async getGoalPhoto(goalId: string): Promise<{ mime: string; base64: string; version: number } | null> {
    const { data, error } = await this.db.rpc('goal_photo', { p_goal_id: goalId });
    if (error) throw repoError(error);
    if (data === null || data === undefined) return null;
    const d = data as { mime?: unknown; base64?: unknown; version?: unknown };
    if (typeof d.mime !== 'string' || !/^image\/(jpeg|png|webp)$/.test(d.mime) || typeof d.base64 !== 'string') {
      throw new RepoError('desconhecido', 'imagem_inconsistente');
    }
    return { mime: d.mime, base64: d.base64.replace(/\s+/g, ''), version: whole(d.version) };
  }

  /** A foto do perfil pela função my_photo (0038): só a da própria pessoa; a versão segue depois de remover; sem linha, versão 0. */
  async getMyPhoto(): Promise<ProfilePhotoRead> {
    const { data, error } = await this.db.rpc('my_photo');
    if (error) throw repoError(error);
    if (data === null || data === undefined) return { version: 0, photo: null };
    const d = data as { mime?: unknown; base64?: unknown; version?: unknown };
    if (d.mime === null && d.base64 === null) return { version: whole(d.version), photo: null };
    if (typeof d.mime !== 'string' || !/^image\/(jpeg|png|webp)$/.test(d.mime) || typeof d.base64 !== 'string') {
      throw new RepoError('desconhecido', 'foto_inconsistente');
    }
    return { version: whole(d.version), photo: { mime: d.mime as ProfilePhoto['mime'], base64: d.base64.replace(/\s+/g, '') } };
  }

  /** set_my_photo (0038): base64 põe ou troca; null remove. */
  async setMyPhoto(base64: string | null, expectedVersion: number): Promise<ProfilePhotoState> {
    const { data, error } = await this.db.rpc('set_my_photo', { p_photo: base64, p_expected_version: expectedVersion });
    if (error) throw repoError(error);
    const d = data as { has_photo?: unknown; version?: unknown; updated_at?: unknown } | null;
    if (!d || typeof d.has_photo !== 'boolean') throw new RepoError('desconhecido', 'foto_inconsistente');
    return { hasPhoto: d.has_photo, version: whole(d.version), updatedAt: typeof d.updated_at === 'string' ? d.updated_at : null };
  }

  async setGoalImage(key: string, goalId: string, expectedVersion: number, choice: GoalImageChoice): Promise<GoalImage> {
    const { data, error } = await this.db.rpc('set_goal_image', {
      p_goal_id: goalId,
      p_image_key: choice.kind === 'sugestao' ? choice.key : null,
      p_photo: choice.kind === 'foto' ? choice.base64 : null,
      p_expected_version: expectedVersion,
      p_key: key,
    });
    if (error) throw repoError(error);
    return toGoalImage(data as GoalImageRow | null);
  }

  /** Ordem das metas ativas do contexto, sem a reserva (D-093, set_goal_order). */
  async setGoalOrder(key: string, contextId: string, goalIds: readonly string[]): Promise<GoalOrderWrite> {
    const { data, error } = await this.db.rpc('set_goal_order', { p_key: key, p_context_id: contextId, p_goal_ids: [...goalIds] });
    if (error) throw repoError(error);
    const d = data as { context_id?: unknown; ids?: unknown } | null;
    if (!d || typeof d.context_id !== 'string' || !Array.isArray(d.ids) || d.ids.some((x) => typeof x !== 'string')) {
      throw new RepoError('desconhecido', 'ordem_inconsistente');
    }
    return { contextId: d.context_id, ids: d.ids as string[] };
  }

  // ---------------------------------------------------------------------------
  // Investimentos (D-093, migração 0032)
  // ---------------------------------------------------------------------------

  async listInvestments(contextId: string): Promise<Investment[]> {
    const rows = await readAll<InvestmentRow>((from, to) =>
      this.db.from('investment_items').select('*').eq('context_id', contextId).order('created_at').order('id').range(from, to),
    );
    return rows.map(toInvestment);
  }

  async getInvestment(id: string): Promise<Investment | null> {
    const { data, error } = await this.db.from('investment_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toInvestment(data as InvestmentRow) : null;
  }

  async listInvestmentMovements(investmentId: string): Promise<InvestmentMovement[]> {
    const rows = await readAll<InvestmentMovementRow>((from, to) =>
      this.db
        .from('investment_movements')
        .select(INVESTMENT_MOVEMENT_COLUMNS)
        .eq('investment_id', investmentId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    return rows.map(toInvestmentMovement);
  }

  async listContextInvestmentMovements(contextId: string): Promise<InvestmentMovement[]> {
    const rows = await readAll<InvestmentMovementRow>((from, to) =>
      this.db
        .from('investment_movements')
        .select(INVESTMENT_MOVEMENT_COLUMNS)
        .eq('context_id', contextId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    return rows.map(toInvestmentMovement);
  }

  async createInvestment(key: string, contextId: string, input: NewInvestmentInput): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('create_investment', {
      p_key: key,
      p_context_id: contextId,
      p_name: input.name,
      p_kind: input.kind,
      p_invested_cents: input.investedCents,
      p_start_on: input.startOn,
      p_current_cents: input.currentCents,
      p_details: detailsPayload(input.details, input.goalId),
    });
    if (error) throw repoError(error);
    return toInvestmentWrite(data);
  }

  async updateInvestment(key: string, id: string, expectedVersion: number, input: InvestmentInput): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('update_investment', {
      p_key: key,
      p_id: id,
      p_expected_version: expectedVersion,
      p_name: input.name,
      p_kind: input.kind,
      p_details: detailsPayload(input.details, input.goalId),
    });
    if (error) throw repoError(error);
    return toInvestmentWrite(data);
  }

  async setInvestmentStatus(key: string, id: string, expectedVersion: number, status: InvestmentStatus): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('set_investment_status', { p_key: key, p_id: id, p_expected_version: expectedVersion, p_status: status });
    if (error) throw repoError(error);
    return toInvestmentWrite(data);
  }

  async deleteInvestment(key: string, id: string, expectedVersion: number): Promise<{ deleted: true; id: string }> {
    const { data, error } = await this.db.rpc('delete_investment', { p_key: key, p_id: id, p_expected_version: expectedVersion });
    if (error) throw repoError(error);
    const d = data as { deleted?: unknown; id?: unknown } | null;
    if (!d || d.deleted !== true || typeof d.id !== 'string') throw new RepoError('desconhecido', 'investimento_inconsistente');
    return { deleted: true, id: d.id };
  }

  async addInvestmentMovement(key: string, investmentId: string, kind: InvestmentMovementKind, input: InvestmentMovementInput): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('add_investment_movement', {
      p_key: key,
      p_investment_id: investmentId,
      p_kind: kind,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_note: input.note,
      p_income_kind: input.incomeKind ?? null,
    });
    if (error) throw repoError(error);
    return toInvestmentWrite(data);
  }

  async updateInvestmentMovement(key: string, movementId: string, expectedVersion: number, input: InvestmentMovementInput): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('update_investment_movement', {
      p_key: key,
      p_movement_id: movementId,
      p_expected_version: expectedVersion,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_note: input.note,
      // Sem o campo, o tipo fica como está no banco ('manter', o padrão da função).
      ...(input.incomeKind === undefined ? {} : { p_income_kind: input.incomeKind }),
    });
    if (error) throw repoError(error);
    return toInvestmentWrite(data);
  }

  async deleteInvestmentMovement(key: string, movementId: string, expectedVersion: number): Promise<InvestmentWrite> {
    const { data, error } = await this.db.rpc('delete_investment_movement', { p_key: key, p_movement_id: movementId, p_expected_version: expectedVersion });
    if (error) throw repoError(error);
    const d = (data ?? {}) as { investment?: InvestmentRow | null };
    return { investment: d.investment ? toInvestment(d.investment) : null, movement: null };
  }

  /** Plano de aportes (D-099, item 12), ou null sem plano. */
  async getInvestmentPlan(contextId: string): Promise<InvestmentPlan | null> {
    const { data, error } = await this.db
      .from('investment_plans')
      .select('context_id, planned_monthly_cents, version, created_at, updated_at')
      .eq('context_id', contextId)
      .maybeSingle();
    // Banco ainda sem a migração 0036: sem plano (a aba segue funcionando).
    if (error && (error.code === 'PGRST205' || error.code === '42P01')) return null;
    if (error) throw repoError(error);
    return toInvestmentPlan(data as InvestmentPlanRow | null);
  }

  async setInvestmentPlan(key: string, contextId: string, plannedCents: Cents | null): Promise<InvestmentPlan | null> {
    const { data, error } = await this.db.rpc('set_investment_plan', { p_key: key, p_context_id: contextId, p_planned_cents: plannedCents });
    if (error) throw repoError(error);
    return toInvestmentPlan((data as { plan?: InvestmentPlanRow | null } | null)?.plan);
  }

  /** Preço dos títulos públicos e cota dos fundos pela função "precos" (dados abertos): no pedido, só os CNPJs dos fundos. */
  async getPublicPrices(request: { treasury: boolean; fundos: readonly string[] }): Promise<PublicPrices> {
    const { data, error } = await this.db.functions.invoke(PRECOS_FUNCTION, { body: { treasury: request.treasury, fundos: request.fundos } });
    if (error) throw new RepoError('precos_indisponiveis');
    return toPublicPrices(data);
  }

  /** CDI e IPCA pela função "indices" (que busca no Banco Central): sem dado de ninguém no pedido, só o mês de partida. */
  async getMarketIndices(fromMonth: IsoMonth): Promise<MarketIndices> {
    const { data, error } = await this.db.functions.invoke(INDICES_FUNCTION, { body: { desde: fromMonth } });
    if (error) throw new RepoError('indices_indisponiveis');
    const d = (data ?? {}) as { cdi?: unknown; ipca?: unknown; selic?: unknown; poupanca?: unknown; fetchedOn?: unknown };
    const series = (v: unknown): Record<IsoMonth, number> => {
      const out: Record<IsoMonth, number> = {};
      if (typeof v !== 'object' || v === null) return out;
      for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
        if (/^\d{4}-\d{2}$/.test(k) && typeof n === 'number' && Number.isFinite(n) && n > -10 && n < 10) out[k] = n;
      }
      return out;
    };
    return {
      cdi: series(d.cdi),
      ipca: series(d.ipca),
      selic: series(d.selic),
      poupanca: series(d.poupanca),
      fetchedOn: typeof d.fetchedOn === 'string' && ISO_DATE.test(d.fetchedOn) ? d.fetchedOn : null,
      example: false,
    };
  }

  /** Movimentos vivos da meta, do mais recente ao mais antigo (data, criação, id). */
  async listGoalMovements(goalId: string): Promise<GoalMovement[]> {
    const rows = await readAll<GoalMovementRow>((from, to) =>
      this.db
        .from('goal_movements')
        .select(GOAL_MOVEMENT_COLUMNS)
        .eq('goal_id', goalId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    return rows.map(toGoalMovement);
  }

  /** Movimentos vivos de todas as metas do contexto com data no mês, do mais recente ao mais antigo. */
  async listGoalMovementsInMonth(contextId: string, month: IsoMonth): Promise<GoalMovement[]> {
    const { start, endExclusive } = monthRange(month);
    const rows = await readAll<GoalMovementRow>((from, to) =>
      this.db
        .from('goal_movements')
        .select(GOAL_MOVEMENT_COLUMNS)
        .eq('context_id', contextId)
        .gte('occurred_on', start)
        .lt('occurred_on', endExclusive)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to),
    );
    return rows.map(toGoalMovement);
  }

  /** As sete funções de metas devolvem jsonb {goal, movement}: sem .single(). */
  private async callGoal(fn: string, args: Record<string, unknown>): Promise<GoalWrite> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    const result = data as GoalResult | null;
    if (!result?.goal) throw new RepoError('desconhecido');
    return { goal: toGoal(result.goal), movement: result.movement ? toGoalMovement(result.movement) : null };
  }

  /** Os campos da meta, na ordem dos argumentos das funções (o prazo vai como AAAA-MM-01). */
  private goalFields(input: GoalInput) {
    return {
      p_goal_type: input.goalType,
      p_name: input.name,
      p_target_cents: input.targetCents,
      p_target_month: input.targetMonth ? `${input.targetMonth}-01` : null,
      p_planned_monthly_cents: input.plannedMonthlyCents,
      p_essential_base_cents: input.essentialBaseCents,
      p_essential_months: input.essentialMonths,
      p_essential_base_source: input.essentialBaseSource,
    };
  }

  createGoal(key: string, contextId: string, input: NewGoalInput) {
    return this.callGoal('create_goal', {
      p_idempotency_key: key,
      p_context_id: contextId,
      ...this.goalFields(input),
      p_initial_cents: input.initialCents ?? null,
      p_initial_on: input.initialOn ?? null,
    });
  }

  updateGoal(key: string, goalId: string, expectedVersion: number, input: GoalInput) {
    return this.callGoal('update_goal', {
      p_idempotency_key: key,
      p_goal_id: goalId,
      p_expected_version: expectedVersion,
      ...this.goalFields(input),
    });
  }

  setGoalValueSource(key: string, goalId: string, expectedVersion: number, source: GoalValueSource) {
    return this.callGoal('set_goal_value_source', { p_key: key, p_goal_id: goalId, p_expected_version: expectedVersion, p_source: source });
  }

  setGoalStatus(key: string, goalId: string, expectedVersion: number, status: GoalStatus) {
    return this.callGoal('set_goal_status', {
      p_idempotency_key: key,
      p_goal_id: goalId,
      p_expected_version: expectedVersion,
      p_status: status,
    });
  }

  deleteGoal(key: string, goalId: string, expectedVersion: number) {
    return this.callGoal('delete_goal', { p_idempotency_key: key, p_goal_id: goalId, p_expected_version: expectedVersion });
  }

  /** Sem versão (como create_record): a versão da meta não sobe. saldo_da_meta_insuficiente traz o dia em RepoError.detail. */
  addGoalMovement(key: string, goalId: string, kind: GoalMovementKind, input: GoalMovementInput) {
    return this.callGoal('add_goal_movement', {
      p_idempotency_key: key,
      p_goal_id: goalId,
      p_kind: kind,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_note: input.note,
      // A conta de aporte e resgate (D-043) só vai quando informada: o banco anterior à 0010 não conhece o argumento.
      ...(input.accountId ? { p_account_id: input.accountId } : {}),
    });
  }

  updateGoalMovement(key: string, movementId: string, expectedVersion: number, input: GoalMovementInput) {
    return this.callGoal('update_goal_movement', {
      p_idempotency_key: key,
      p_movement_id: movementId,
      p_expected_version: expectedVersion,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_note: input.note,
      // Informada: troca ou mantém a conta. Nula: tira a conta. Ausente: nada é enviado e o banco mantém a conta do movimento
      // (o padrão de p_account_id é "manter"; o banco anterior à 0010 não conhece o argumento).
      ...(input.accountId !== undefined ? { p_account_id: input.accountId } : {}),
    });
  }

  deleteGoalMovement(key: string, movementId: string, expectedVersion: number) {
    return this.callGoal('delete_goal_movement', {
      p_idempotency_key: key,
      p_movement_id: movementId,
      p_expected_version: expectedVersion,
    });
  }

  /**
   * Só operações de metas, da própria pessoa. Nas ações de meta, target_id é a meta. Nas de movimento, é o movimento e a meta
   * sai de goal_movements; como a RLS esconde movimento excluído (e o de meta excluída), nesse caso goalId vem vazio: quem
   * chama já sabe qual meta estava aberta, e a tela recarrega as metas inteiras.
   */
  async findGoalOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('action, target_id')
      .eq('idempotency_key', key)
      .in('action', GOAL_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    if (!data) return null;
    const action = data.action as GoalAction;
    const target = data.target_id as string | null;
    if (!target) throw new RepoError('desconhecido', 'operacao_inconsistente');
    if (!GOAL_MOVEMENT_ACTIONS.includes(action)) return { action, goalId: target, movementId: null };
    const movement = await this.db.from('goal_movements').select('goal_id').eq('id', target).maybeSingle();
    if (movement.error) throw repoError(movement.error);
    return { action, goalId: (movement.data?.goal_id as string | undefined) ?? '', movementId: target };
  }

  // -------------------------------------------------------------------------
  // Plano de guardar (D-036)
  // -------------------------------------------------------------------------

  /** Resposta da própria pessoa no contexto, ou null (nunca respondeu). A RLS já limita à pessoa; o filtro é redundante de propósito. */
  async getSavingsCheck(contextId: string): Promise<SavingsCheck | null> {
    const { data, error } = await this.db
      .from('savings_checks')
      .select(SAVINGS_CHECK_COLUMNS)
      .eq('context_id', contextId)
      .eq('person_id', this.user.id)
      .maybeSingle();
    if (error) throw repoError(error);
    return data ? toSavingsCheck(data as SavingsCheckRow) : null;
  }

  /**
   * Versão 0 = ainda não há resposta. As datas de volta são do banco (o app não manda data). Uma repetição com a mesma chave e o
   * mesmo conteúdo devolve a linha atual: é assim que se reconcilia um resultado incerto.
   */
  async setSavingsAnswer(key: string, contextId: string, expectedVersion: number, answer: SavingsAnswer, monthlyCents: Cents | null = null) {
    const { data, error } = await this.db.rpc('set_savings_answer', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_expected_version: expectedVersion,
      p_answer: answer,
      p_monthly_cents: monthlyCents ?? null,
    });
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toSavingsCheck(data as SavingsCheckRow);
  }

  // -------------------------------------------------------------------------
  // "Como você conheceu o Clarevo?" (D-067, migração 0018)
  // -------------------------------------------------------------------------

  /** A resposta da própria pessoa, ou null (ainda não respondeu). A RLS já limita à pessoa; o filtro é redundante de propósito. */
  async getSignupSource(): Promise<SignupSource | null> {
    const { data, error } = await this.db
      .from('signup_sources')
      .select(SIGNUP_SOURCE_COLUMNS)
      .eq('person_id', this.user.id)
      .maybeSingle();
    if (error) throw repoError(error);
    return data ? toSignupSource(data as SignupSourceRow) : null;
  }

  /**
   * Versão 0 = ainda não há resposta. Uma repetição com a mesma chave e o mesmo pedido devolve a resposta atual: é assim que se
   * reconcilia um resultado incerto. Não é de nenhum contexto e não conta como anotação.
   */
  async setSignupSource(key: string, expectedVersion: number, source: SignupSourceOption): Promise<SignupSource> {
    const { data, error } = await this.db.rpc('set_signup_source', { p_source: source, p_key: key, p_version: expectedVersion });
    if (error) throw repoError(error);
    if (!data) throw new RepoError('desconhecido');
    return toSignupSource(data as SignupSourceRow);
  }

  // -------------------------------------------------------------------------
  // WhatsApp e Telegram (D-076, D-080; migrações 0020 e 0022): as funções de cada canal, com os mesmos argumentos e respostas.
  // -------------------------------------------------------------------------

  async getChatLink(channel: ChatChannel): Promise<ChatLinkState> {
    const { data, error } = await this.db.rpc(channel === 'telegram' ? 'my_telegram' : 'my_whatsapp');
    if (error) throw repoError(error);
    return toChatState(data as ChatStateRow | null);
  }

  /** O código vem só na primeira resposta; a repetição da chave devolve code nulo (quem perdeu a resposta gera outro). */
  async createChatCode(channel: ChatChannel, key: string, contextId: string): Promise<ChatCode> {
    const fn = channel === 'telegram' ? 'create_telegram_code' : 'create_whatsapp_code';
    const { data, error } = await this.db.rpc(fn, { p_context_id: contextId, p_key: key });
    if (error) throw repoError(error);
    return toChatCode(data as { code: string | null; context_id: string; expires_at: string | null } | null);
  }

  async unlinkChat(channel: ChatChannel, key: string): Promise<ChatLinkState> {
    const { data, error } = await this.db.rpc(channel === 'telegram' ? 'unlink_telegram' : 'unlink_whatsapp', { p_key: key });
    if (error) throw repoError(error);
    return toChatState(data as ChatStateRow | null);
  }

  // -------------------------------------------------------------------------
  // Cartões de crédito (D-037, Ciclo E) e notas fiscais (D-038)
  // -------------------------------------------------------------------------

  /** Cartões vivos do contexto (ativos e arquivados), por criação, com o limite usado e a fatura atual (card_items). */
  async listCards(contextId: string): Promise<Card[]> {
    const rows = await readAll<CardRow>((from, to) =>
      this.db.from('card_items').select('*').eq('context_id', contextId).order('created_at').order('id').range(from, to),
    );
    return rows.map(toCard);
  }

  async getCard(id: string): Promise<Card | null> {
    const { data, error } = await this.db.from('card_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toCard(data as CardRow) : null;
  }

  async getCardEntry(id: string): Promise<CardEntry | null> {
    const { data, error } = await this.db.from('card_entry_items').select('*').eq('id', id).maybeSingle();
    if (error) throw repoError(error);
    return data ? toCardEntry(data as CardEntryRow) : null;
  }

  /**
   * Nota já anotada (receipt_items): o gasto vivo ou a compra viva no cartão com este resumo da chave. Resumo sem a forma de
   * 64 hexadecimais minúsculos nem chega ao banco (a chave de 44 caracteres, com o CPF de quem emitiu, nunca sai do aparelho).
   * Quem não lê o contexto não vê nada: null. Só leitura.
   */
  async findReceipt(contextId: string, receiptKey: string): Promise<ReceiptMatch | null> {
    if (!receiptKeyValid(receiptKey)) return null;
    const { data, error } = await this.db
      .from('receipt_items')
      .select('record_id, card_entry_id, card_id')
      .eq('context_id', contextId)
      .eq('receipt_key', receiptKey)
      .limit(2);
    if (error) throw repoError(error);
    const rows = (data ?? []) as { record_id: string | null; card_entry_id: string | null; card_id: string | null }[];
    if (rows.length === 0) return null;
    const row = rows[0]!;
    if (rows.length > 1) throw new RepoError('desconhecido', 'nota_inconsistente');
    if (row.record_id != null && row.card_entry_id == null && row.card_id == null) {
      return { recordId: row.record_id, cardEntryId: null, cardId: null };
    }
    if (row.record_id == null && row.card_entry_id != null && row.card_id != null) {
      return { recordId: null, cardEntryId: row.card_entry_id, cardId: row.card_id };
    }
    throw new RepoError('desconhecido', 'nota_inconsistente');
  }

  /** Lançamentos vivos do cartão (a compra é uma linha), por criação. Em páginas: até 5.000 por cartão. */
  async listCardEntries(cardId: string): Promise<CardEntry[]> {
    const rows = await readAll<CardEntryRow>((from, to) =>
      this.db.from('card_entry_items').select('*').eq('card_id', cardId).order('created_at').order('id').range(from, to),
    );
    return rows.map(toCardEntry);
  }

  /** Contas de fatura vivas do cartão (abertas e pagas), por mês da fatura. Em páginas, como as demais listas. */
  async listInvoiceCommitments(cardId: string): Promise<Commitment[]> {
    const rows = await readAll<CommitmentRow>((from, to) =>
      this.db.from('commitment_items').select('*').eq('card_id', cardId).order('invoice_month').order('id').range(from, to),
    );
    return rows.map(toCommitment);
  }

  /** Faturas do cartão (uma por mês com lançamento ou conta viva), do mês mais antigo ao mais novo. */
  async listInvoiceItems(cardId: string): Promise<InvoiceItem[]> {
    const rows = await readAll<InvoiceItemRow>((from, to) =>
      this.db.from('invoice_items').select('*').eq('card_id', cardId).order('month').range(from, to),
    );
    return rows.map(toInvoiceItem);
  }

  /**
   * As 11 funções de cartão devolvem jsonb {card, entry, entries, invoices, commitments, commitment, record}: sem .single().
   * O cartão vem sempre, no estado atual (inclusive excluído). As parcelas cruas (entries) não são usadas.
   */
  private async callCard(fn: string, args: Record<string, unknown>): Promise<CardResult> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    const result = data as CardResult | null;
    if (!result?.card) throw new RepoError('desconhecido');
    return result;
  }

  private cardWrite(r: CardResult): CardWrite {
    return {
      card: toCard(r.card!),
      entry: r.entry ? toCardEntry(r.entry) : null,
      invoices: (r.invoices ?? []).map(toInvoiceItem),
      commitments: (r.commitments ?? []).map(toCommitment),
    };
  }

  private async writeCard(fn: string, args: Record<string, unknown>): Promise<CardWrite> {
    return this.cardWrite(await this.callCard(fn, args));
  }

  /** Pagar e desfazer sempre devolvem a conta da fatura e o gasto do pagamento (criado ou excluído). */
  private async writeInvoicePayment(fn: string, args: Record<string, unknown>): Promise<InvoicePaymentWrite> {
    const r = await this.callCard(fn, args);
    if (!r.commitment || !r.record) throw new RepoError('desconhecido');
    return { ...this.cardWrite(r), commitment: toCommitment(r.commitment), record: toRecord(r.record) };
  }

  createCard(key: string, contextId: string, input: CardInput) {
    return this.writeCard('create_card', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_nickname: input.name,
      p_last_digits: input.lastDigits,
      p_closing_day: input.closingDay,
      p_due_day: input.dueDay,
      p_limit_cents: input.limitCents,
    });
  }

  updateCard(key: string, id: string, expectedVersion: number, input: CardInput) {
    return this.writeCard('update_card', {
      p_idempotency_key: key,
      p_card_id: id,
      p_expected_version: expectedVersion,
      p_nickname: input.name,
      p_last_digits: input.lastDigits,
      p_closing_day: input.closingDay,
      p_due_day: input.dueDay,
      p_limit_cents: input.limitCents,
    });
  }

  setCardStatus(key: string, id: string, expectedVersion: number, status: CardStatus) {
    return this.writeCard('set_card_status', {
      p_idempotency_key: key,
      p_card_id: id,
      p_expected_version: expectedVersion,
      p_status: status,
    });
  }

  deleteCard(key: string, id: string, expectedVersion: number) {
    return this.writeCard('delete_card', { p_idempotency_key: key, p_card_id: id, p_expected_version: expectedVersion });
  }

  /** p_receipt_key (o resumo SHA-256, nunca a chave) só vai quando há nota: sem ela, o hash da operação é o de uma compra comum. */
  addCardPurchase(key: string, cardId: string, input: CardPurchaseInput) {
    return this.writeCard('add_card_purchase', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_purchased_on: input.purchasedOn,
      p_total_cents: input.totalCents,
      p_installments: input.installments,
      p_description: input.description,
      p_category: input.category,
      ...(input.receiptKey != null ? { p_receipt_key: input.receiptKey } : {}),
    });
  }

  /**
   * O valor é sempre o novo inteiro (compra: o total). Cada tipo manda só os campos que usa e deixa os outros nulos
   * (campo_nao_se_aplica); a chave da nota não muda depois de gravada.
   */
  updateCardEntry(key: string, entryId: string, expectedVersion: number, input: CardEntryInput) {
    const common = { p_idempotency_key: key, p_entry_id: entryId, p_expected_version: expectedVersion, p_kind: input.kind };
    if (input.kind === 'compra') {
      return this.writeCard('update_card_entry', {
        ...common,
        p_amount_cents: input.totalCents,
        p_occurred_on: input.purchasedOn,
        p_description: input.description,
        p_category: input.category,
        p_installments: input.installments,
        p_invoice_month: null,
        p_charge_kind: null,
      });
    }
    if (input.kind === 'encargo') {
      return this.writeCard('update_card_entry', {
        ...common,
        p_amount_cents: input.amountCents,
        p_occurred_on: null,
        p_description: null,
        p_category: null,
        p_installments: null,
        p_invoice_month: `${input.invoiceMonth}-01`,
        p_charge_kind: input.chargeType,
      });
    }
    return this.writeCard('update_card_entry', {
      ...common,
      p_amount_cents: input.amountCents,
      p_occurred_on: null,
      p_description: input.description,
      p_category: input.category,
      p_installments: null,
      p_invoice_month: `${input.invoiceMonth}-01`,
      p_charge_kind: null,
    });
  }

  deleteCardEntry(key: string, entryId: string, expectedVersion: number) {
    return this.writeCard('delete_card_entry', { p_idempotency_key: key, p_entry_id: entryId, p_expected_version: expectedVersion });
  }

  addCardCharge(key: string, cardId: string, input: CardChargeInput) {
    return this.writeCard('add_card_charge', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_invoice_month: `${input.invoiceMonth}-01`,
      p_charge_kind: input.chargeType,
      p_amount_cents: input.amountCents,
    });
  }

  addCardRefund(key: string, cardId: string, input: CardRefundInput) {
    return this.writeCard('add_card_refund', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_invoice_month: `${input.invoiceMonth}-01`,
      p_amount_cents: input.amountCents,
      p_description: input.description,
      p_category: input.category,
    });
  }

  /** expectedVersion = versão da conta da fatura (InvoiceItem.commitmentVersion). Sem accountId, o banco usa a conta principal do contexto. */
  payInvoice(
    key: string,
    cardId: string,
    month: IsoMonth,
    expectedVersion: number,
    amountCents: Cents,
    paidOn: IsoDate,
    accountId?: string | null,
  ) {
    return this.writeInvoicePayment('pay_invoice', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_month: `${month}-01`,
      p_expected_version: expectedVersion,
      p_paid_cents: amountCents,
      p_paid_on: paidOn,
      ...(accountId != null ? { p_account_id: accountId } : {}),
    });
  }

  undoInvoicePayment(key: string, cardId: string, month: IsoMonth, expectedVersion: number, keepRecord = false) {
    return this.writeInvoicePayment('undo_invoice_payment', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_month: `${month}-01`,
      p_expected_version: expectedVersion,
      // D-107: só quando pedido, para a chamada de antes continuar igual.
      ...(keepRecord ? { p_keep_record: true } : {}),
    });
  }

  /** D-107: pay_invoice com p_record_id (o gasto que já existe vira o pagamento, na conta dele). */
  linkRecordToInvoice(key: string, cardId: string, month: IsoMonth, expectedVersion: number, record: LinkableRecord) {
    return this.writeInvoicePayment('pay_invoice', {
      p_idempotency_key: key,
      p_card_id: cardId,
      p_month: `${month}-01`,
      p_expected_version: expectedVersion,
      p_paid_cents: record.amountCents,
      p_paid_on: record.occurredOn,
      p_record_id: record.id,
    });
  }

  /** Só operações de cartão: o cartão em target_id e, nas ações de lançamento, o lançamento em entry_id. */
  async findCardOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('action, target_id, entry_id, commitment_id, record_id')
      .eq('idempotency_key', key)
      .in('action', CARD_ACTIONS)
      .maybeSingle();
    if (error) throw repoError(error);
    if (!data) return null;
    if (!data.target_id) throw new RepoError('desconhecido', 'operacao_inconsistente');
    return {
      action: data.action as CardAction,
      cardId: data.target_id as string,
      entryId: (data.entry_id as string | null) ?? null,
      commitmentId: (data.commitment_id as string | null) ?? null,
      recordId: (data.record_id as string | null) ?? null,
    };
  }

  // -------------------------------------------------------------------------
  // Importar extrato ou fatura (D-048): import_records (0012) e a visão import_items
  // -------------------------------------------------------------------------

  /**
   * import_records devolve {created, skipped} em jsonb: sem .single(). O arquivo não chega aqui: só as linhas confirmadas, com o
   * resumo SHA-256 de cada uma. Cada chamada leva de 1 a 500 itens (a tela divide); o app nunca manda um item além disso.
   */
  async importRecords(key: string, contextId: string, destination: ImportDestination, targetId: string, items: readonly ImportItem[]): Promise<ImportResult> {
    const { data, error } = await this.db.rpc('import_records', {
      p_idempotency_key: key,
      p_context_id: contextId,
      p_destination: destination,
      p_target_id: targetId,
      p_items: items.map((i) => ({
        import_key: i.importKey,
        kind: i.kind,
        amount_cents: i.amountCents,
        occurred_on: i.occurredOn,
        description: i.description,
        category: i.category,
        // D-089 B: a parcela escrita na linha da fatura; o banco cria as que faltam.
        ...(i.installment ? { installment_number: i.installment.number, installment_count: i.installment.count } : {}),
      })),
    });
    if (error) throw repoError(error);
    return toImportResult(data);
  }

  /** Quais das chaves o contexto já tem em linhas importadas vivas. Em pedaços de 40 chaves (o endereço da consulta tem limite) e até 6 ao mesmo tempo. */
  async findImportedKeys(contextId: string, keys: readonly string[]): Promise<string[]> {
    const unique = [...new Set(keys)].filter((k) => /^[0-9a-f]{64}$/.test(k));
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += 40) chunks.push(unique.slice(i, i + 40));
    const found = new Set<string>();
    for (let i = 0; i < chunks.length; i += 6) {
      const parts = await Promise.all(
        chunks.slice(i, i + 6).map(async (chunk) => {
          const { data, error } = await this.db.from('import_items').select('import_key').eq('context_id', contextId).in('import_key', chunk);
          if (error) throw repoError(error);
          return (data ?? []) as { import_key: string }[];
        }),
      );
      for (const rows of parts) for (const r of rows) found.add(r.import_key);
    }
    return [...found];
  }

  /** Só operações de importação: o destino em target_id e o resultado em import_result. */
  async findImportOperation(key: string) {
    const { data, error } = await this.db
      .from('record_operations')
      .select('target_id, import_result')
      .eq('idempotency_key', key)
      .eq('action', 'importar_extrato')
      .maybeSingle();
    if (error) throw repoError(error);
    if (!data) return null;
    if (!data.target_id) throw new RepoError('desconhecido', 'operacao_inconsistente');
    return { targetId: data.target_id as string, result: toImportResult(data.import_result) };
  }

  // -------------------------------------------------------------------------
  // Família (D-055): as nove funções da migração 0013, a visão family_member_items e a tabela family_invites (só o titular lê)
  // -------------------------------------------------------------------------

  /**
   * A Família ativa da pessoa: o contexto (a RLS só deixa ler quem tem vínculo ativo, e Família encerrada ninguém lê), as pessoas
   * pela visão family_member_items (ativos e ex-membros, só o primeiro nome) e, para o titular, os convites ainda válidos.
   */
  async getFamily(): Promise<FamilyOverview | null> {
    const ctx = await this.db
      .from('financial_contexts')
      .select('id, name, created_at')
      .eq('kind', 'familia')
      .is('ended_at', null)
      .order('created_at')
      .order('id')
      .limit(1);
    if (ctx.error) throw repoError(ctx.error);
    const context = (ctx.data ?? [])[0] as { id: string; name: string; created_at: string } | undefined;
    if (!context) return null;
    const rows = await readAll<MemberRow>((from, to) =>
      this.db
        .from('family_member_items')
        .select('person_id, first_name, role, status, is_me, joined_at, left_at')
        .eq('context_id', context.id)
        .order('joined_at')
        .order('person_id')
        .range(from, to),
    );
    const members = rows.map(toMember);
    const me = members.find((m) => m.isMe && m.status === 'ativo');
    if (!me) return null;
    if (members.filter((m) => m.status === 'ativo').length > FAMILY_MAX_PEOPLE) throw new RepoError('desconhecido', 'familia_inconsistente');
    // Ativos primeiro (titular no topo), ex-membros depois: a ordem não depende do banco.
    const active = members.filter((m) => m.status === 'ativo').sort((a, b) => Number(b.role === 'titular') - Number(a.role === 'titular') || a.joinedAt.localeCompare(b.joinedAt));
    const former = members.filter((m) => m.status === 'ex-membro').sort((a, b) => (a.leftAt ?? '').localeCompare(b.leftAt ?? ''));
    let invites: FamilyInvite[] = [];
    if (me.role === 'titular') {
      const { data, error } = await this.db
        .from('family_invites')
        .select(INVITE_COLUMNS)
        .eq('context_id', context.id)
        .is('used_at', null)
        .is('cancelled_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at')
        .order('id');
      if (error) throw repoError(error);
      invites = ((data ?? []) as InviteRow[]).map(toInvite);
    }
    return { context: { id: context.id, name: context.name, createdAt: context.created_at }, role: me.role, members: [...active, ...former], invites };
  }

  async createFamily(key: string, name: string): Promise<FamilyJoin> {
    const { data, error } = await this.db.rpc('create_family', { p_name: name, p_key: key });
    if (error) throw repoError(error);
    return toFamilyJoin(data);
  }

  async createFamilyInvite(key: string, contextId: string, role: InviteRole): Promise<FamilyInviteWrite> {
    const { data, error } = await this.db.rpc('create_family_invite', { p_context: contextId, p_role: role, p_key: key });
    if (error) throw repoError(error);
    const r = data as { invite?: unknown; code?: unknown } | null;
    if (!r || (r.code !== null && (typeof r.code !== 'string' || !INVITE_CODE_PATTERN.test(r.code)))) throw new RepoError('desconhecido', 'convite_inconsistente');
    return { invite: toInvite(r.invite as InviteRow), code: (r.code as string | null) ?? null };
  }

  async cancelFamilyInvite(key: string, inviteId: string): Promise<FamilyInvite> {
    const { data, error } = await this.db.rpc('cancel_family_invite', { p_invite: inviteId, p_key: key });
    if (error) throw repoError(error);
    return toInvite((data as { invite?: unknown } | null)?.invite as InviteRow);
  }

  async previewFamilyInvite(code: string): Promise<FamilyInvitePreview> {
    const normalized = normalizeInviteCode(code);
    // Código fora do formato: a mesma resposta do banco para qualquer convite que não vale, sem ir à rede.
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('preview_family_invite', { p_code: normalized });
    if (error) throw repoError(error);
    const r = data as { family_name?: unknown; invited_by?: unknown; role?: unknown; expires_at?: unknown } | null;
    if (!r || typeof r.family_name !== 'string' || typeof r.invited_by !== 'string' || !isInviteRoleValue(r.role) || typeof r.expires_at !== 'string') {
      throw new RepoError('desconhecido', 'convite_inconsistente');
    }
    return { familyName: r.family_name, invitedBy: r.invited_by, role: r.role, expiresAt: r.expires_at };
  }

  async acceptFamilyInvite(key: string, code: string): Promise<FamilyJoin> {
    const normalized = normalizeInviteCode(code);
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('accept_family_invite', { p_code: normalized, p_key: key });
    if (error) throw repoError(error);
    return toFamilyJoin(data);
  }

  async leaveFamily(key: string, contextId: string): Promise<void> {
    const { error } = await this.db.rpc('leave_family', { p_context: contextId, p_key: key });
    if (error) throw repoError(error);
  }

  async removeFamilyMember(key: string, contextId: string, personId: string): Promise<void> {
    const { error } = await this.db.rpc('remove_family_member', { p_context: contextId, p_person: personId, p_key: key });
    if (error) throw repoError(error);
  }

  async setMemberRole(key: string, contextId: string, personId: string, role: InviteRole): Promise<void> {
    const { error } = await this.db.rpc('set_member_role', { p_context: contextId, p_person: personId, p_role: role, p_key: key });
    if (error) throw repoError(error);
  }

  async transferFamilyOwnership(key: string, contextId: string, personId: string): Promise<void> {
    const { error } = await this.db.rpc('transfer_family_ownership', { p_context: contextId, p_person: personId, p_key: key });
    if (error) throw repoError(error);
  }

  async endFamily(key: string, contextId: string): Promise<void> {
    const { error } = await this.db.rpc('end_family', { p_context: contextId, p_key: key });
    if (error) throw repoError(error);
  }

  // -------------------------------------------------------------------------
  // Espaço Negócio (D-113): as seis funções da migração 0042 e a leitura de financial_contexts (kind 'negocio')
  // -------------------------------------------------------------------------

  /**
   * O negócio ativo da pessoa: a RLS só deixa ler quem tem vínculo ativo, e negócio encerrado ninguém lê. O papel (D-120) vem do próprio
   * vínculo em context_memberships (a política memberships_read deixa ler o próprio), sem nada da migração 0043. Os negócios que a pessoa
   * acompanha como Contabilidade (D-123, context_memberships.accountant) ficam de fora: o negócio dela é o primeiro ativo em que ela NÃO é
   * da Contabilidade.
   */
  async getBusiness(): Promise<BusinessContext | null> {
    type Row = { id: string; name: string; created_at: string; business_profile?: unknown; business_partnership?: unknown };
    const read = (skip: readonly string[], limit: number) => {
      let q = this.db.from('financial_contexts').select(this.businessColumns()).eq('kind', 'negocio').is('ended_at', null);
      if (skip.length > 0) q = q.not('id', 'in', `(${skip.join(',')})`);
      return q.order('created_at').order('id').limit(limit);
    };
    /** A leitura com as colunas que o banco tem: num banco sem a sociedade (0046) ou sem o tipo (0044), a coluna sai e fica guardada como ausente. */
    const readRows = async (skip: readonly string[], limit: number): Promise<Row[]> => {
      for (;;) {
        const { data, error } = await read(skip, limit);
        if (!error) return (data ?? []) as unknown as Row[];
        if (!this.dropMissingBusinessColumn(error)) throw repoError(error);
      }
    };
    // Os vínculos da Contabilidade e os primeiros negócios ativos, juntos (sem esperar um pelo outro). Na grande maioria das vezes o
    // negócio da pessoa está entre eles; se todos forem da Contabilidade, a leitura se repete deixando-os de fora.
    const FIRST = 20;
    const [skip, first] = await Promise.all([this.myAccountantContexts(), readRows([], FIRST)]);
    const skipped = new Set(skip);
    let row: Row | undefined = first.find((r) => !skipped.has(r.id));
    if (!row && first.length === FIRST && skip.length > 0) row = (await readRows(skip, 1))[0];
    if (!row) return null;
    const mine = await this.myBusinessMembership(row.id);
    // Sem o próprio vínculo (não deveria acontecer: create_business e o aceite o criam), o menor papel: o banco decide o resto.
    return {
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
      role: mine?.role ?? 'leitor',
      businessProfile: businessProfileOf(row.business_profile),
      businessPartnership: partnershipOf(row.business_partnership),
    };
  }

  /**
   * As colunas de financial_contexts que o banco tem para o negócio, guardadas por 10 minutos depois de uma coluna ausente (42703): 2, com
   * o tipo (0044) e a sociedade (0046); 1, só com o tipo; 0, nenhuma das duas. Assim, um banco sem a 0046 não recebe a cada leitura uma
   * consulta que falha.
   */
  private businessColumnsLevel = 2;
  private businessColumnsUntil = 0;

  private businessColumns(): string {
    if (this.businessColumnsLevel < 2 && Date.now() >= this.businessColumnsUntil) this.businessColumnsLevel = 2;
    return ['id, name, created_at', 'id, name, created_at, business_profile', 'id, name, created_at, business_profile, business_partnership'][this.businessColumnsLevel]!;
  }

  /** Uma coluna ausente (42703, ou o nome dela na mensagem): baixa um nível e devolve true para ler de novo; outro erro, false. */
  private dropMissingBusinessColumn(error: { code?: string; message?: string }): boolean {
    const missing = error.code === '42703' || /business_partnership|business_profile/.test(error.message ?? '');
    if (!missing || this.businessColumnsLevel === 0) return false;
    this.businessColumnsLevel -= 1;
    this.businessColumnsUntil = Date.now() + 10 * 60 * 1000;
    return true;
  }

  /** Até quando (relógio do aparelho) a coluna accountant é dada como ausente (o banco sem a migração 0046), como plus_status. */
  private accountantMissingUntil = 0;

  /**
   * Os contextos em que a pessoa é da Contabilidade (D-123): vínculos ativos com accountant = true. Num banco sem a coluna (sem a migração
   * 0046: 42703), nenhum: todos os vínculos contam como antes, e a coluna fica dada como ausente por 10 minutos.
   */
  private async myAccountantContexts(): Promise<string[]> {
    if (Date.now() < this.accountantMissingUntil) return [];
    const { data, error } = await this.db
      .from('context_memberships')
      .select('context_id')
      .eq('person_id', this.user.id)
      .eq('accountant', true)
      .is('revoked_at', null);
    if (error) {
      if (error.code === '42703' || /accountant/.test(error.message ?? '')) {
        this.accountantMissingUntil = Date.now() + 10 * 60 * 1000;
        return [];
      }
      throw repoError(error);
    }
    return ((data ?? []) as { context_id?: unknown }[]).map((r) => r.context_id).filter((id): id is string => typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id));
  }

  /** O vínculo ativo da própria pessoa no negócio (context_memberships, política memberships_read): o papel e desde quando. */
  private async myBusinessMembership(contextId: string): Promise<{ role: FamilyRole; joinedAt: string } | null> {
    const { data, error } = await this.db
      .from('context_memberships')
      .select('role, can_write, created_at')
      .eq('context_id', contextId)
      .eq('person_id', this.user.id)
      .is('revoked_at', null)
      .maybeSingle();
    if (error) throw repoError(error);
    const m = data as { role?: unknown; can_write?: unknown; created_at?: unknown } | null;
    if (!m) return null;
    // A Contabilidade (D-123) é um vínculo de leitura: aqui, 'leitor' (getBusiness já deixa os negócios dela de fora).
    const role: FamilyRole = m.role === 'titular' ? 'titular' : m.can_write === true ? 'membro' : 'leitor';
    return { role, joinedAt: typeof m.created_at === 'string' ? m.created_at : new Date(0).toISOString() };
  }

  async createBusiness(key: string, name: string): Promise<BusinessContext> {
    const { data, error } = await this.db.rpc('create_business', { p_name: name, p_key: key });
    if (error) throw repoError(error);
    return toBusiness(data);
  }

  async renameBusiness(key: string, contextId: string, name: string): Promise<BusinessContext> {
    const { data, error } = await this.db.rpc('rename_business', { p_context: contextId, p_name: name, p_key: key });
    if (error) throw repoError(error);
    return toBusiness(data);
  }

  async endBusiness(key: string, contextId: string): Promise<void> {
    const { error } = await this.db.rpc('end_business', { p_context: contextId, p_key: key });
    if (error) throw repoError(error);
  }

  async createBusinessWithdrawal(key: string, businessContextId: string, input: BusinessWithdrawalInput): Promise<BusinessWithdrawal> {
    const { data, error } = await this.db.rpc('create_business_withdrawal', {
      p_key: key,
      p_business: businessContextId,
      p_business_account: input.businessAccountId,
      p_personal_account: input.personalAccountId,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_description: input.description,
    });
    if (error) throw repoError(error);
    return toWithdrawal(data);
  }

  async deleteBusinessWithdrawal(key: string, recordId: string, expectedVersion: number): Promise<BusinessWithdrawal> {
    const { data, error } = await this.db.rpc('delete_business_withdrawal', { p_key: key, p_record: recordId, p_expected_version: expectedVersion });
    if (error) throw repoError(error);
    return toWithdrawal(data);
  }

  /** create_business_contribution (D-121, 0044): o dinheiro trazido do Pessoal, com os dois lados no formato da retirada. */
  async createBusinessContribution(key: string, businessContextId: string, input: BusinessContributionInput): Promise<BusinessContribution> {
    const { data, error } = await this.db.rpc('create_business_contribution', {
      p_key: key,
      p_business: businessContextId,
      p_business_account: input.businessAccountId,
      p_personal_account: input.personalAccountId,
      p_amount_cents: input.amountCents,
      p_occurred_on: input.occurredOn,
      p_description: input.description,
    });
    if (error) throw repoError(error);
    return toWithdrawal(data);
  }

  /** set_business_partnership (D-123, 0046): só quem administra; devolve {context: {..., business_profile, business_partnership}}. */
  async setBusinessPartnership(key: string, contextId: string, partnership: boolean | null): Promise<BusinessContext> {
    const { data, error } = await this.db.rpc('set_business_partnership', { p_context: contextId, p_partnership: partnership, p_key: key });
    if (error) throw repoError(error);
    return toBusiness(data);
  }

  /** set_business_profile (D-121, 0044): só quem administra; devolve {context: {..., business_profile}}. */
  async setBusinessProfile(key: string, contextId: string, profile: BusinessProfile | null): Promise<BusinessContext> {
    const { data, error } = await this.db.rpc('set_business_profile', { p_context: contextId, p_profile: profile, p_key: key });
    if (error) throw repoError(error);
    return toBusiness(data);
  }

  async moveRecord(key: string, recordId: string, expectedVersion: number, targetContextId: string, accountId: string, category: string | null): Promise<FinancialRecord> {
    const { data, error } = await this.db.rpc('move_record', {
      p_key: key,
      p_record: recordId,
      p_expected_version: expectedVersion,
      p_target_context: targetContextId,
      p_account: accountId,
      p_category: category,
    });
    if (error) throw repoError(error);
    return toRecord(data as RecordRow);
  }

  // -------------------------------------------------------------------------
  // A receber do negócio (D-122, migração 0045): a tabela business_receivables (a RLS deixa ler quem lê o negócio) e as quatro funções.
  // A entrada que recebeu vem de financial_records (receivable_id), lida à parte, como o pagamento de uma conta a pagar.
  // -------------------------------------------------------------------------

  /** As entradas vivas que receberam os "a receber" informados (a RLS esconde as excluídas), em lotes. */
  private async receiptsOf(ids: readonly string[]): Promise<Map<string, RecordRow>> {
    const out = new Map<string, RecordRow>();
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100);
      const { data, error } = await this.db.from('financial_records').select('*').in('receivable_id', chunk);
      if (error) throw repoError(error);
      for (const r of (data ?? []) as RecordRow[]) if (r.receivable_id) out.set(r.receivable_id, r);
    }
    return out;
  }

  private async withReceipts(rows: readonly ReceivableRow[]): Promise<Receivable[]> {
    const received = rows.filter((r) => r.status === 'recebido').map((r) => r.id);
    const receipts = received.length > 0 ? await this.receiptsOf(received) : new Map<string, RecordRow>();
    return rows.map((r) => toReceivable(r, receipts.get(r.id) ?? null));
  }

  /** Os em aberto (todos, em páginas, pela data) e os RECEIVED_READ_LIMIT recebidos mudados por último, como a memória. */
  async listReceivables(contextId: string): Promise<Receivable[]> {
    const PAGE = 500;
    const open: ReceivableRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.db
        .from('business_receivables')
        .select('*')
        .eq('context_id', contextId)
        .is('deleted_at', null)
        .eq('status', 'aberto')
        .order('expected_on')
        .order('created_at')
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw repoError(error);
      open.push(...((data ?? []) as ReceivableRow[]));
      if ((data ?? []).length < PAGE) break;
    }
    const { data, error } = await this.db
      .from('business_receivables')
      .select('*')
      .eq('context_id', contextId)
      .is('deleted_at', null)
      .eq('status', 'recebido')
      .order('updated_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(RECEIVED_READ_LIMIT);
    if (error) throw repoError(error);
    return this.withReceipts([...open, ...((data ?? []) as ReceivableRow[])]);
  }

  async getReceivable(id: string): Promise<Receivable | null> {
    const { data, error } = await this.db.from('business_receivables').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
    if (error) throw repoError(error);
    if (!data) return null;
    return (await this.withReceipts([data as ReceivableRow]))[0] ?? null;
  }

  /** As funções devolvem a linha (to_jsonb); a entrada que recebeu, quando houver, é lida à parte. */
  private async callReceivable(fn: string, args: Record<string, unknown>): Promise<Receivable> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw repoError(error);
    const row = data as ReceivableRow | null;
    if (!row || typeof row.id !== 'string') throw new RepoError('desconhecido', 'a_receber_inconsistente');
    return (await this.withReceipts([row]))[0]!;
  }

  createReceivable(key: string, contextId: string, input: ReceivableInput): Promise<Receivable> {
    return this.callReceivable('create_receivable', {
      p_key: key,
      p_context: contextId,
      p_kind: input.kind,
      p_description: input.description,
      p_amount_cents: input.amountCents,
      p_expected_on: input.expectedOn,
      p_category: input.category,
      p_debtor: input.debtor,
    });
  }

  updateReceivable(key: string, id: string, expectedVersion: number, input: ReceivableInput): Promise<Receivable> {
    return this.callReceivable('update_receivable', {
      p_key: key,
      p_receivable: id,
      p_expected_version: expectedVersion,
      p_kind: input.kind,
      p_description: input.description,
      p_amount_cents: input.amountCents,
      p_expected_on: input.expectedOn,
      p_category: input.category,
      p_debtor: input.debtor,
    });
  }

  deleteReceivable(key: string, id: string, expectedVersion: number): Promise<Receivable> {
    return this.callReceivable('delete_receivable', { p_key: key, p_receivable: id, p_expected_version: expectedVersion });
  }

  /** receive_receivable → {receivable, record}: o "a receber" recebido e a entrada gravada (que é a que o recebeu). */
  async receiveReceivable(key: string, id: string, expectedVersion: number, input: ReceiveInput): Promise<ReceivableReceiveWrite> {
    const { data, error } = await this.db.rpc('receive_receivable', {
      p_key: key,
      p_receivable: id,
      p_expected_version: expectedVersion,
      p_account: input.accountId,
      p_amount_cents: input.amountCents,
      p_received_on: input.receivedOn,
    });
    if (error) throw repoError(error);
    const r = data as { receivable?: ReceivableRow | null; record?: RecordRow | null } | null;
    if (!r?.receivable || !r.record) throw new RepoError('desconhecido', 'a_receber_inconsistente');
    return { receivable: toReceivable(r.receivable, r.record), record: toRecord(r.record) };
  }

  // -------------------------------------------------------------------------
  // Negócio compartilhado (D-116, Clarevo Plus; D-120): plus_status, a visão business_member_items, a tabela business_invites (só quem
  // administra lê) e as sete funções da migração 0043. Com o Plus fechado, o app não depende da migração (o banco de produção pode ainda
  // não tê-la): plus_status que falha conta como fechado, e a visão e os convites só são lidos com o Plus aberto ou por quem não administra.
  // -------------------------------------------------------------------------

  /**
   * Até quando (relógio do aparelho) a função plus_status é dada como ausente neste repositório: o banco sem a migração 0043 não ganha a
   * função de uma hora para outra, e cada tela não precisa pedir de novo uma função que não existe.
   */
  private plusMissingUntil = 0;

  /**
   * plus_status → {open}. Só a função ausente (o banco sem a migração 0043: PGRST202, 42883 ou 404) conta como fechado. Qualquer outra
   * falha (sem conexão, erro do servidor) é lançada, para a leitura ser repetida e nada ficar guardado como fechado por engano; quem
   * mostra a tela trata a falha como fechado.
   */
  async getPlusStatus(): Promise<PlusStatus> {
    if (Date.now() < this.plusMissingUntil) return { open: false };
    const { data, error, status } = await this.db.rpc('plus_status');
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883' || status === 404) {
        this.plusMissingUntil = Date.now() + 10 * 60 * 1000;
        return { open: false };
      }
      throw repoError(error);
    }
    return { open: (data as { open?: unknown } | null)?.open === true };
  }

  /**
   * Há (ou houve) outra pessoa no negócio? Por context_memberships, que existe antes da 0043: a política memberships_read deixa quem lê o
   * negócio ler os vínculos dele, inclusive os revogados de quem saiu.
   */
  private async businessHasOtherMembers(contextId: string): Promise<boolean> {
    const { data, error } = await this.db.from('context_memberships').select('person_id').eq('context_id', contextId).neq('person_id', this.user.id).limit(1);
    if (error) throw repoError(error);
    return (data ?? []).length > 0;
  }

  async getBusinessPeople(contextId: string): Promise<BusinessPeople> {
    const [plus, mine, others] = await Promise.all([
      // A chave do Plus só decide os convites e "Convidar": uma falha aqui não esconde as pessoas (vale fechado só nesta leitura).
      this.getPlusStatus().catch((): PlusStatus => ({ open: false })),
      this.myBusinessMembership(contextId),
      this.businessHasOtherMembers(contextId),
    ]);
    if (!mine) throw new RepoError('nao_encontrado');
    if (!plus.open && mine.role === 'titular' && !others) {
      // O Plus fechado, quem consulta administra e ninguém mais: nada da 0043 é lido. Só a própria pessoa, como a visão a mostraria.
      const person = await this.db.from('persons').select('display_name').eq('id', this.user.id).maybeSingle();
      if (person.error) throw repoError(person.error);
      const me: BusinessMember = {
        personId: this.user.id,
        firstName: businessFirstNameOf(String((person.data as { display_name?: unknown } | null)?.display_name ?? '')),
        role: 'titular',
        status: 'ativo',
        isMe: true,
        joinedAt: mine.joinedAt,
        leftAt: null,
      };
      return { role: 'titular', members: [me], invites: [], plusOpen: false };
    }
    const rows = await readAll<MemberRow>((from, to) =>
      this.db
        .from('business_member_items')
        .select('person_id, first_name, role, status, is_me, joined_at, left_at')
        .eq('context_id', contextId)
        .order('joined_at')
        .order('person_id')
        .range(from, to),
    );
    const members = rows.map(toBusinessMember);
    const me = members.find((m) => m.isMe && m.status === 'ativo');
    if (!me) throw new RepoError('nao_encontrado');
    // As 6 pessoas e, à parte, os 3 acessos de Contabilidade (D-123).
    const activeAll = members.filter((m) => m.status === 'ativo');
    if (activeAll.filter((m) => m.role !== 'contabilidade').length > BUSINESS_MAX_PEOPLE || activeAll.filter((m) => m.role === 'contabilidade').length > BUSINESS_ACCOUNTANT_MAX) {
      throw new RepoError('desconhecido', 'negocio_inconsistente');
    }
    // Ativas primeiro (quem administra no topo, a Contabilidade por último), as que saíram depois: a ordem não depende do banco.
    const active = activeAll.sort(
      (a, b) =>
        Number(b.role === 'titular') - Number(a.role === 'titular') ||
        Number(a.role === 'contabilidade') - Number(b.role === 'contabilidade') ||
        a.joinedAt.localeCompare(b.joinedAt),
    );
    const former = members.filter((m) => m.status === 'ex-membro').sort((a, b) => (a.leftAt ?? '').localeCompare(b.leftAt ?? ''));
    let invites: BusinessInvite[] = [];
    // Os convites só com o Plus aberto: com ele fechado, um convite pendente já não vale (preview e aceite respondem convite_invalido).
    if (me.role === 'titular' && plus.open) {
      const { data, error } = await this.db
        .from('business_invites')
        .select(INVITE_COLUMNS)
        .eq('context_id', contextId)
        .is('used_at', null)
        .is('cancelled_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at')
        .order('id');
      if (error) throw repoError(error);
      invites = ((data ?? []) as InviteRow[]).map(toBusinessInvite);
    }
    return { role: me.role, members: [...active, ...former], invites, plusOpen: plus.open };
  }

  async createBusinessInvite(key: string, contextId: string, role: BusinessInviteRole): Promise<BusinessInviteWrite> {
    const { data, error } = await this.db.rpc('create_business_invite', { p_context: contextId, p_role: role, p_key: key });
    if (error) throw repoError(error);
    const r = data as { invite?: unknown; code?: unknown } | null;
    if (!r || (r.code !== null && (typeof r.code !== 'string' || !INVITE_CODE_PATTERN.test(r.code)))) throw new RepoError('desconhecido', 'convite_inconsistente');
    return { invite: toBusinessInvite(r.invite as InviteRow), code: (r.code as string | null) ?? null };
  }

  async cancelBusinessInvite(key: string, inviteId: string): Promise<BusinessInvite> {
    const { data, error } = await this.db.rpc('cancel_business_invite', { p_invite: inviteId, p_key: key });
    if (error) throw repoError(error);
    return toBusinessInvite((data as { invite?: unknown } | null)?.invite as InviteRow);
  }

  async previewBusinessInvite(code: string): Promise<BusinessInvitePreview> {
    const normalized = normalizeInviteCode(code);
    // Código fora do formato: a mesma resposta do banco para qualquer convite que não vale, sem ir à rede.
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('preview_business_invite', { p_code: normalized });
    if (error) throw repoError(error);
    const r = data as { business_name?: unknown; invited_by?: unknown; role?: unknown; expires_at?: unknown } | null;
    if (!r || typeof r.business_name !== 'string' || typeof r.invited_by !== 'string' || !isBusinessInviteRole(r.role) || typeof r.expires_at !== 'string') {
      throw new RepoError('desconhecido', 'convite_inconsistente');
    }
    return { businessName: r.business_name, invitedBy: r.invited_by, role: r.role, expiresAt: r.expires_at };
  }

  async acceptBusinessInvite(key: string, code: string): Promise<BusinessJoin> {
    const normalized = normalizeInviteCode(code);
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('accept_business_invite', { p_code: normalized, p_key: key });
    if (error) throw repoError(error);
    return toBusinessJoin(data);
  }

  async leaveBusiness(key: string, contextId: string): Promise<void> {
    const { error } = await this.db.rpc('leave_business', { p_context: contextId, p_key: key });
    if (error) throw repoError(error);
  }

  async removeBusinessMember(key: string, contextId: string, personId: string): Promise<void> {
    const { error } = await this.db.rpc('remove_business_member', { p_context: contextId, p_person: personId, p_key: key });
    if (error) throw repoError(error);
  }

  async setBusinessMemberRole(key: string, contextId: string, personId: string, role: BusinessMemberRole): Promise<void> {
    const { error } = await this.db.rpc('set_business_member_role', { p_context: contextId, p_person: personId, p_role: role, p_key: key });
    if (error) throw repoError(error);
  }

  /** transfer_business_admin (D-123, 0046) → {context_id, person_id, role: 'titular'}: quem administrava passa a "Anota e vê". */
  async transferBusinessAdmin(key: string, contextId: string, personId: string): Promise<void> {
    const { data, error } = await this.db.rpc('transfer_business_admin', { p_context: contextId, p_person: personId, p_key: key });
    if (error) throw repoError(error);
    const r = data as { context_id?: unknown; person_id?: unknown; role?: unknown } | null;
    if (!r || r.role !== 'titular' || r.context_id !== contextId || r.person_id !== personId) throw new RepoError('desconhecido', 'negocio_inconsistente');
  }

  /**
   * Até quando (relógio do aparelho) a função my_accounting_businesses é dada como ausente neste repositório (o banco sem a migração 0046),
   * como plus_status.
   */
  private accountingMissingUntil = 0;

  /**
   * my_accounting_businesses (D-123, 0046) → [{id, name, business_profile, admin_name, created_at, since}], por nome. A função ausente (PGRST202, 42883
   * ou 404) devolve a lista vazia; outra falha é lançada. Uma linha em outra forma é defeito, não recusa.
   */
  async listAccountingBusinesses(): Promise<AccountingBusiness[]> {
    if (Date.now() < this.accountingMissingUntil) return [];
    const { data, error, status } = await this.db.rpc('my_accounting_businesses');
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883' || status === 404) {
        this.accountingMissingUntil = Date.now() + 10 * 60 * 1000;
        return [];
      }
      throw repoError(error);
    }
    if (data === null || data === undefined) return [];
    if (!Array.isArray(data)) throw new RepoError('desconhecido', 'contabilidade_inconsistente');
    return sortAccountingBusinesses(data.map(toAccountingBusiness));
  }

  // -------------------------------------------------------------------------
  // Excluir a conta (D-058): delete_my_account, da migração 0015
  // -------------------------------------------------------------------------

  /**
   * Chama delete_my_account com a palavra exata (o texto digitado nunca vai ao banco: quem chama passa DELETE_CONFIRMATION_WORD).
   * A resposta é só {deleted: true}; qualquer outra forma é defeito, não recusa. Depois dela a conta não existe mais: quem chama sai
   * da sessão.
   */
  async deleteMyAccount(confirmation: string, key: string): Promise<void> {
    const { data, error } = await this.db.rpc('delete_my_account', { p_confirmation: confirmation, p_key: key });
    if (error) throw repoError(error);
    if ((data as { deleted?: unknown } | null)?.deleted !== true) throw new RepoError('desconhecido', 'exclusao_inconsistente');
  }

  // -------------------------------------------------------------------------
  // Empresas (D-056): as sete funções da migração 0014, a visão my_benefit e as tabelas que o RH lê (organizations,
  // benefit_contracts e licenses, sem o resumo do código nem a pessoa)
  // -------------------------------------------------------------------------

  /**
   * As organizações que a pessoa administra (a RLS só deixa o RH ler a própria), com os contratos e as licenças deles. As licenças
   * vêm só das colunas liberadas e só dos contratos da organização: a licença que a própria pessoa recebe de outra empresa fica de fora.
   */
  async listAdministeredCompanies(): Promise<CompanyOverview[]> {
    const orgs = await this.db.from('organizations').select('id, name').order('name').order('id');
    if (orgs.error) throw repoError(orgs.error);
    const organizations = (orgs.data ?? []) as { id: string; name: string }[];
    if (organizations.length === 0) return [];
    const ids = organizations.map((o) => o.id);
    const contractRows = await readAll<ContractRow>((from, to) =>
      this.db
        .from('benefit_contracts')
        .select('id, organization_id, seats, plan, starts_on, ends_on')
        .in('organization_id', ids)
        .order('starts_on')
        .order('id')
        .range(from, to),
    );
    const contracts = contractRows.map(toContract);
    const contractIds = contracts.map((c) => c.id);
    const licenseRows =
      contractIds.length === 0
        ? []
        : await readAll<LicenseRow>((from, to) =>
            this.db.from('licenses').select(LICENSE_COLUMNS).in('contract_id', contractIds).order('created_at').order('id').range(from, to),
          );
    const licenses = licenseRows.map(toLicense);
    return organizations.map((o) => {
      const own = contracts.filter((c) => c.organizationId === o.id);
      const ownIds = new Set(own.map((c) => c.id));
      return { organization: { id: o.id, name: o.name }, contracts: own, licenses: licenses.filter((l) => ownIds.has(l.contractId)), demo: false };
    });
  }

  async getCompanyUsage(organizationId: string): Promise<CompanyUsage> {
    const { data, error } = await this.db.rpc('organization_usage', { p_org: organizationId });
    if (error) throw repoError(error);
    return toUsage(data);
  }

  async inviteLicenses(key: string, contractId: string, emails: readonly string[]): Promise<LicenseInviteWrite> {
    const { data, error } = await this.db.rpc('invite_licenses', { p_contract: contractId, p_emails: [...emails], p_key: key });
    if (error) throw repoError(error);
    const r = data as { contract_id?: unknown; results?: unknown; seats?: unknown; in_use?: unknown } | null;
    if (!r || typeof r.contract_id !== 'string' || !Array.isArray(r.results) || typeof r.seats !== 'number' || typeof r.in_use !== 'number') {
      throw new RepoError('desconhecido', 'convite_inconsistente');
    }
    const results = (r.results as { email?: unknown; outcome?: unknown; code?: unknown; license?: unknown }[]).map((x): LicenseInviteResult => {
      const code = x.code === null || x.code === undefined ? null : normalizeLicenseCode(x.code);
      if (typeof x.email !== 'string' || (x.outcome !== 'convidada' && x.outcome !== 'ja_convidado') || (x.code != null && code === null) || (x.outcome === 'ja_convidado' && code !== null)) {
        throw new RepoError('desconhecido', 'convite_inconsistente');
      }
      return { email: x.email, outcome: x.outcome, code, license: toLicense(x.license as LicenseRow) };
    });
    return { contractId: r.contract_id, results, seats: r.seats, inUse: r.in_use };
  }

  async renewLicenseInvite(key: string, licenseId: string): Promise<LicenseRenewWrite> {
    const { data, error } = await this.db.rpc('renew_license_invite', { p_license: licenseId, p_key: key });
    if (error) throw repoError(error);
    const r = data as { license?: unknown; code?: unknown } | null;
    const code = r?.code === null || r?.code === undefined ? null : normalizeLicenseCode(r.code);
    if (!r || (r.code != null && code === null)) throw new RepoError('desconhecido', 'convite_inconsistente');
    return { license: toLicense(r.license as LicenseRow), code };
  }

  async cancelLicenseInvite(key: string, licenseId: string): Promise<License> {
    const { data, error } = await this.db.rpc('cancel_license_invite', { p_license: licenseId, p_key: key });
    if (error) throw repoError(error);
    return toLicense((data as { license?: unknown } | null)?.license as LicenseRow);
  }

  async endLicense(key: string, licenseId: string): Promise<License> {
    const { data, error } = await this.db.rpc('end_license', { p_license: licenseId, p_key: key });
    if (error) throw repoError(error);
    return toLicense((data as { license?: unknown } | null)?.license as LicenseRow);
  }

  async previewLicenseInvite(code: string): Promise<BenefitPreview> {
    const normalized = normalizeLicenseCode(code);
    // Código fora do formato: a mesma resposta do banco para qualquer convite que não vale, sem ir à rede.
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('preview_license_invite', { p_code: normalized });
    if (error) throw repoError(error);
    const r = data as { organization_name?: unknown; plan?: unknown } | null;
    if (!r || typeof r.organization_name !== 'string' || !isBenefitPlanValue(r.plan)) throw new RepoError('desconhecido', 'convite_inconsistente');
    return { organizationName: r.organization_name, plan: r.plan };
  }

  async acceptLicense(key: string, code: string): Promise<Benefit> {
    const normalized = normalizeLicenseCode(code);
    if (normalized === null) throw new RepoError('convite_invalido');
    const { data, error } = await this.db.rpc('accept_license', { p_code: normalized, p_key: key });
    if (error) throw repoError(error);
    return toBenefit(data as Record<string, unknown> | null);
  }

  /** O aceite dos termos e da política da própria pessoa (my_legal_acceptance, A1). */
  async getLegalAcceptance(): Promise<LegalAcceptance> {
    const { data, error } = await this.db.rpc('my_legal_acceptance');
    if (error) throw repoError(error);
    return parseLegalAcceptance(data);
  }

  /** Aceita a versão vigente dos termos e da política (accept_legal_terms, A1). */
  async acceptLegalTerms(key: string, version: number): Promise<LegalAcceptance> {
    const { data, error } = await this.db.rpc('accept_legal_terms', { p_version: version, p_key: key });
    if (error) throw repoError(error);
    return parseLegalAcceptance(data);
  }

  /**
   * Registro de acesso do Marco Civil (log_app_access, A5, D-138): sem parâmetros (a pessoa e o IP o banco tira da sessão e do cabeçalho da
   * Cloudflare; o app nunca manda IP). Uma falha vira erro; quem chama (`access-log.tsx`) a engole.
   */
  async logAppAccess(): Promise<void> {
    const { error } = await this.db.rpc('log_app_access');
    if (error) throw repoError(error);
  }

  /** Os marcos do nível da conta (my_account_marks, D-095), sem começar a contagem do tempo sem anotar. */
  async getAccountMarks(): Promise<AccountMarks> {
    const { data, error } = await this.db.rpc('my_account_marks');
    if (error) throw repoError(error);
    return parseAccountMarks(data);
  }

  /**
   * Os marcos e o tempo sem anotar (my_account_marks(true), migração 0041, D-111). Com o banco ainda sem a migração (a função não aceita o
   * parâmetro: PGRST202), só os marcos, e o nível não desce.
   */
  async getAccountLevel(): Promise<AccountLevelState> {
    const { data, error } = await this.db.rpc('my_account_marks', { p_level_state: true });
    if (error?.code === 'PGRST202') return levelStateOf(await this.getAccountMarks());
    if (error) throw repoError(error);
    return parseAccountLevelState(data);
  }

  /** A situação do acesso da própria pessoa (my_access, D-083). */
  async getMyAccess(): Promise<Access> {
    const { data, error } = await this.db.rpc('my_access');
    if (error) throw repoError(error);
    return parseAccess(data);
  }

  /**
   * Assinatura na web (D-084): a função do servidor "assinatura-web", chamada com o token da sessão (o cliente do Supabase o manda em
   * Authorization). A função responde em JSON também quando recusa (401, 503...): o corpo da recusa é lido do mesmo jeito; sem corpo,
   * "tente_de_novo".
   */
  async startWebSubscription(plan: PlanKind, period: BillingPeriod = 'mensal'): Promise<WebSubscriptionStart> {
    // O período (D-127) vai sempre: a função de antes do plano anual o ignora e cria a assinatura mensal.
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'assinar', plan, period } });
    return parseWebSubscriptionStart(error ? await functionErrorBody(error) : data);
  }

  async cancelWebSubscription(): Promise<WebSubscriptionCancel> {
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'cancelar' } });
    return parseWebSubscriptionCancel(error ? await functionErrorBody(error) : data);
  }

  /** "situacao": a assinatura no cartão ainda ativa no Asaas ou cancelada (o acesso continua até o fim do período pago). */
  async getWebSubscriptionStatus(): Promise<WebSubscriptionStatus | null> {
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'situacao' } });
    return error ? null : parseWebSubscriptionStatus(data);
  }

  /**
   * O próprio direito pela web (D-129): `plan_entitlements` com o provedor "web", lido com a RLS (`entitlements_own_read`: só as linhas da
   * pessoa), sem chamar o Asaas. Só o começo, o fim e o plano de cada direito (o plano, para o próximo passo do Família assinado no teste).
   */
  async getOwnWebEntitlements(): Promise<OwnWebEntitlement[]> {
    const { data, error } = await this.db.from('plan_entitlements').select('valid_from, valid_until, plan').eq('provider', 'web');
    if (error) throw repoError(error);
    return parseOwnWebEntitlementsWithPlan(data);
  }

  /**
   * "desistencia" (D-131, item F): a compra pela web no prazo de 7 dias, ou o pedido já recebido. Só leitura; a função recusa (503) com a
   * desistência fechada, e então a tela não mostra nada.
   */
  async getWebWithdrawal(): Promise<WebWithdrawalState | null> {
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'desistencia' } });
    return error ? null : parseWebWithdrawalState(data);
  }

  /** "desistir" (D-131, item F): o pedido de desistência, com a devolução integral; a recusa (503, 429...) vem no mesmo formato. */
  async requestWebWithdrawal(): Promise<WebWithdrawalResult> {
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'desistir' } });
    return parseWebWithdrawalResult(error ? await functionErrorBody(error) : data);
  }

  /** "pix": o Checkout do Asaas de um mês (ou de um ano, D-127) com Pix (D-093). As mesmas respostas de "assinar", mais "ja_pago". */
  async startPixPayment(plan: PlanKind, period: BillingPeriod = 'mensal'): Promise<WebSubscriptionStart> {
    const { data, error } = await this.db.functions.invoke(WEB_SUBSCRIPTION_FUNCTION, { body: { action: 'pix', plan, period } });
    return parseWebSubscriptionStart(error ? await functionErrorBody(error) : data);
  }

  /**
   * Assinatura pelas lojas (D-090): a função do servidor "assinatura-lojas", com o token da sessão, consulta o RevenueCat e atualiza o
   * direito da pessoa, logo depois de uma compra ou de "Restaurar compras" (o aviso do RevenueCat faz o mesmo, um pouco depois).
   */
  async syncStoreSubscription(): Promise<StoreSync> {
    const { data, error } = await this.db.functions.invoke(STORE_SUBSCRIPTION_FUNCTION, { body: { action: 'sincronizar' } });
    return parseStoreSync(error ? await functionErrorBody(error) : data);
  }

  /** Antes de excluir a conta (D-090): a função apaga a pessoa no RevenueCat, se ela já teve assinatura por alguma loja. */
  async forgetStoreCustomer(usedHere: boolean): Promise<StoreForget> {
    const { data, error } = await this.db.functions.invoke(STORE_SUBSCRIPTION_FUNCTION, { body: { action: 'esquecer', visto: usedHere } });
    return parseStoreForget(error ? await functionErrorBody(error) : data);
  }

  /** O benefício da própria pessoa (visão my_benefit): a licença ativa, ou a encerrada mais recente; null se nunca teve. */
  async getMyBenefit(): Promise<Benefit | null> {
    const { data, error } = await this.db
      .from('my_benefit')
      .select('license_id, organization_name, plan, status, activated_at, ended_at, access_until, contract_ends_on')
      .order('activated_at', { ascending: false })
      .order('license_id');
    if (error) throw repoError(error);
    const rows = (data ?? []) as Record<string, unknown>[];
    if (rows.length === 0) return null;
    const benefits = rows.map(toBenefit);
    return benefits.find((b) => b.status === 'ativa') ?? benefits[0]!;
  }
}

/** Colunas de licenses que a empresa e a própria pessoa podem ler (o resumo do código e a pessoa nunca são lidos). */
const LICENSE_COLUMNS = 'id, contract_id, invited_email, status, invited_at, created_at, activated_at, ended_at, cancelled_at';

interface LicenseRow {
  id: string;
  contract_id: string;
  invited_email: string;
  status: string;
  invited_at: string;
  created_at: string;
  activated_at: string | null;
  ended_at: string | null;
  cancelled_at: string | null;
}

interface ContractRow {
  id: string;
  organization_id: string;
  seats: number;
  plan: string;
  starts_on: string;
  ends_on: string | null;
}

const isBenefitPlanValue = (v: unknown): v is BenefitPlan => v === 'individual' || v === 'familiar';
const isLicenseStatusValue = (v: unknown): v is LicenseStatus => v === 'convidada' || v === 'ativa' || v === 'encerrada';

/** Licença: situação conhecida e datas coerentes; qualquer outra forma é defeito, não recusa. */
function toLicense(r: LicenseRow | null | undefined): License {
  if (
    !r ||
    typeof r.id !== 'string' ||
    typeof r.contract_id !== 'string' ||
    typeof r.invited_email !== 'string' ||
    !isLicenseStatusValue(r.status) ||
    typeof r.invited_at !== 'string' ||
    typeof r.created_at !== 'string' ||
    (r.status === 'ativa') !== (r.activated_at !== null && r.ended_at === null && r.cancelled_at === null) ||
    (r.status === 'convidada' && (r.activated_at !== null || r.ended_at !== null || r.cancelled_at !== null))
  ) {
    throw new RepoError('desconhecido', 'licenca_inconsistente');
  }
  return {
    id: r.id,
    contractId: r.contract_id,
    email: r.invited_email,
    status: r.status,
    invitedAt: r.invited_at,
    createdAt: r.created_at,
    activatedAt: r.activated_at ?? null,
    endedAt: r.ended_at ?? null,
    cancelledAt: r.cancelled_at ?? null,
  };
}

function toContract(r: ContractRow): BenefitContract {
  if (!r || typeof r.id !== 'string' || typeof r.organization_id !== 'string' || !isBenefitPlanValue(r.plan) || !Number.isInteger(r.seats) || r.seats < 1) {
    throw new RepoError('desconhecido', 'contrato_inconsistente');
  }
  return { id: r.id, organizationId: r.organization_id, seats: r.seats, plan: r.plan, startsOn: r.starts_on, endsOn: r.ends_on ?? null };
}

/** {license_id, organization_name, plan, status, activated_at, ended_at, access_until, contract_ends_on} de accept_license e de my_benefit. */
function toBenefit(r: Record<string, unknown> | null | undefined): Benefit {
  if (
    !r ||
    typeof r.license_id !== 'string' ||
    typeof r.organization_name !== 'string' ||
    !isBenefitPlanValue(r.plan) ||
    (r.status !== 'ativa' && r.status !== 'encerrada') ||
    typeof r.activated_at !== 'string' ||
    (r.status === 'ativa') !== (r.ended_at === null || r.ended_at === undefined)
  ) {
    throw new RepoError('desconhecido', 'beneficio_inconsistente');
  }
  return {
    licenseId: r.license_id,
    organizationName: r.organization_name,
    plan: r.plan,
    status: r.status,
    activatedAt: r.activated_at,
    endedAt: typeof r.ended_at === 'string' ? r.ended_at : null,
    accessUntil: typeof r.access_until === 'string' ? r.access_until : null,
    contractEndsOn: typeof r.contract_ends_on === 'string' ? r.contract_ends_on : null,
  };
}

/** Quatro contagens inteiras de licenças (vagas, convidadas, ativas e encerradas) e a organização; nada de acesso ao app. */
function toUsage(data: unknown): CompanyUsage {
  const r = data as Record<string, unknown> | null;
  const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
  if (!r || typeof r.organization_id !== 'string' || !int(r.seats) || !int(r.invited) || !int(r.active) || !int(r.ended)) {
    throw new RepoError('desconhecido', 'uso_inconsistente');
  }
  return { organizationId: r.organization_id, seats: r.seats, invited: r.invited, active: r.active, ended: r.ended };
}

/** Linha de family_member_items. */
interface MemberRow {
  person_id: string;
  first_name: string;
  role: string;
  status: string;
  is_me: boolean;
  joined_at: string;
  left_at: string | null;
}

/** Colunas de family_invites que o titular pode ler (o resumo do código nunca é lido). */
const INVITE_COLUMNS = 'id, context_id, role, created_by, expires_at, used_at, cancelled_at, created_at';

interface InviteRow {
  id: string;
  context_id: string;
  role: string;
  created_by: string;
  expires_at: string;
  used_at: string | null;
  cancelled_at: string | null;
  created_at: string;
}

const isInviteRoleValue = (v: unknown): v is InviteRole => v === 'membro' || v === 'leitor';

/** A resposta da sociedade (D-123): true, false ou null (sem resposta, ou o banco sem a coluna). */
const partnershipOf = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
const isFamilyRoleValue = (v: unknown): v is FamilyRole => v === 'titular' || v === 'membro' || v === 'leitor';

/**
 * Linha da visão: papel e situação conhecidos e primeiro nome sem espaço nem arroba (ou o rótulo neutro "Pessoa da Família", que
 * o banco usa para quem não tem nome); qualquer outra forma é defeito, não recusa.
 */
function toMember(r: MemberRow): FamilyMember {
  if (
    !isFamilyRoleValue(r.role) ||
    (r.status !== 'ativo' && r.status !== 'ex-membro') ||
    typeof r.first_name !== 'string' ||
    r.first_name === '' ||
    (r.first_name !== FAMILY_NEUTRAL_NAME && r.first_name !== FAMILY_DEPARTED_NAME && /\s|@/.test(r.first_name)) ||
    // "Pessoa que saiu" (quem excluiu a conta, D-058) só aparece como ex-membro.
    (r.first_name === FAMILY_DEPARTED_NAME && r.status !== 'ex-membro') ||
    typeof r.person_id !== 'string' ||
    (r.status === 'ativo') !== (r.left_at === null)
  ) {
    throw new RepoError('desconhecido', 'familia_inconsistente');
  }
  return { personId: r.person_id, firstName: r.first_name, role: r.role, status: r.status, isMe: r.is_me === true, joinedAt: r.joined_at, leftAt: r.left_at };
}

function toInvite(r: InviteRow | null | undefined): FamilyInvite {
  if (!r || !isInviteRoleValue(r.role) || typeof r.id !== 'string' || typeof r.context_id !== 'string' || typeof r.expires_at !== 'string') {
    throw new RepoError('desconhecido', 'convite_inconsistente');
  }
  return {
    id: r.id,
    contextId: r.context_id,
    role: r.role,
    createdBy: r.created_by,
    expiresAt: r.expires_at,
    usedAt: r.used_at ?? null,
    cancelledAt: r.cancelled_at ?? null,
    createdAt: r.created_at,
  };
}

/** Convite do negócio (business_invites): os papéis da Família e, desde a D-123, 'contabilidade'. */
function toBusinessInvite(r: InviteRow | null | undefined): BusinessInvite {
  if (!r || !isBusinessInviteRole(r.role) || typeof r.id !== 'string' || typeof r.context_id !== 'string' || typeof r.expires_at !== 'string') {
    throw new RepoError('desconhecido', 'convite_inconsistente');
  }
  return {
    id: r.id,
    contextId: r.context_id,
    role: r.role,
    createdBy: r.created_by,
    expiresAt: r.expires_at,
    usedAt: r.used_at ?? null,
    cancelledAt: r.cancelled_at ?? null,
    createdAt: r.created_at,
  };
}

/** {context: {id, name, created_at}, role, invited_by?} de create_family e accept_family_invite. */
/**
 * {context: {id, name, created_at, business_profile?, business_partnership?}} de create_business, rename_business, set_business_profile e
 * set_business_partnership: só quem administra cria, renomeia, muda o tipo e responde a sociedade. Sem business_profile (o banco antes da
 * 0044), o tipo é nulo; sem business_partnership (antes da 0046), a sociedade também.
 */
function toBusiness(data: unknown): BusinessContext {
  const c = (data as { context?: { id?: unknown; name?: unknown; created_at?: unknown; business_profile?: unknown; business_partnership?: unknown } } | null)?.context;
  if (!c || typeof c.id !== 'string' || typeof c.name !== 'string' || typeof c.created_at !== 'string') throw new RepoError('desconhecido', 'negocio_inconsistente');
  return {
    id: c.id,
    name: c.name,
    createdAt: c.created_at,
    role: 'titular',
    businessProfile: businessProfileOf(c.business_profile),
    businessPartnership: partnershipOf(c.business_partnership),
  };
}

/**
 * {context: {id, name, created_at, ended_at, business_profile, business_partnership}, role, invited_by} de accept_business_invite. Com o
 * papel 'contabilidade' (D-123), o negócio é lido como quem só vê ('leitor'): ele não vira espaço de quem acompanha.
 */
function toBusinessJoin(data: unknown): BusinessJoin {
  const r = data as
    | { context?: { id?: unknown; name?: unknown; created_at?: unknown; business_profile?: unknown; business_partnership?: unknown }; role?: unknown; invited_by?: unknown }
    | null;
  const c = r?.context;
  if (!r || !c || typeof c.id !== 'string' || typeof c.name !== 'string' || typeof c.created_at !== 'string' || !isBusinessRole(r.role)) {
    throw new RepoError('desconhecido', 'negocio_inconsistente');
  }
  return {
    context: {
      id: c.id,
      name: c.name,
      createdAt: c.created_at,
      role: r.role === 'contabilidade' ? 'leitor' : r.role,
      businessProfile: businessProfileOf(c.business_profile),
      businessPartnership: partnershipOf(c.business_partnership),
    },
    role: r.role,
    invitedBy: typeof r.invited_by === 'string' ? r.invited_by : BUSINESS_NEUTRAL_NAME,
  };
}

/** Uma linha de my_accounting_businesses (D-123): o nome e o primeiro nome de quem administra sem espaço nem arroba (ou o rótulo neutro). */
function toAccountingBusiness(row: unknown): AccountingBusiness {
  const r = row as { id?: unknown; name?: unknown; business_profile?: unknown; admin_name?: unknown; created_at?: unknown; since?: unknown } | null;
  if (
    !r ||
    typeof r.id !== 'string' ||
    typeof r.name !== 'string' ||
    r.name === '' ||
    typeof r.admin_name !== 'string' ||
    r.admin_name === '' ||
    (r.admin_name !== BUSINESS_NEUTRAL_NAME && /\s|@/.test(r.admin_name)) ||
    typeof r.since !== 'string' ||
    Number.isNaN(Date.parse(r.since)) ||
    typeof r.created_at !== 'string' ||
    Number.isNaN(Date.parse(r.created_at))
  ) {
    throw new RepoError('desconhecido', 'contabilidade_inconsistente');
  }
  return { id: r.id, name: r.name, businessProfile: businessProfileOf(r.business_profile), adminName: r.admin_name, createdAt: r.created_at, since: r.since };
}

/**
 * Linha de business_member_items: papel e situação conhecidos e primeiro nome sem espaço nem arroba (ou "Pessoa do negócio", o nome de
 * quem não tem um, e "Pessoa que saiu", de quem excluiu a conta); qualquer outra forma é defeito, não recusa.
 */
function toBusinessMember(r: MemberRow): BusinessMember {
  if (
    !isBusinessRole(r.role) ||
    (r.status !== 'ativo' && r.status !== 'ex-membro') ||
    typeof r.first_name !== 'string' ||
    r.first_name === '' ||
    (r.first_name !== BUSINESS_NEUTRAL_NAME && r.first_name !== FAMILY_DEPARTED_NAME && /\s|@/.test(r.first_name)) ||
    (r.first_name === FAMILY_DEPARTED_NAME && r.status !== 'ex-membro') ||
    typeof r.person_id !== 'string' ||
    (r.status === 'ativo') !== (r.left_at === null)
  ) {
    throw new RepoError('desconhecido', 'negocio_inconsistente');
  }
  return { personId: r.person_id, firstName: r.first_name, role: r.role, status: r.status, isMe: r.is_me === true, joinedAt: r.joined_at, leftAt: r.left_at };
}

/** Linha de business_receivables (D-122, migração 0045), como a tabela e o to_jsonb das funções a devolvem. */
interface ReceivableRow {
  id: string;
  context_id: string;
  kind: string;
  description: string;
  amount_cents: number;
  expected_on: string;
  category: string;
  debtor: string | null;
  status: string;
  created_by: string;
  version: number;
  created_at: string;
  updated_at: string;
}

/**
 * O "a receber" com a entrada que o recebeu (só quando recebido e a entrada viva aponta para ele). Tipo, situação, data ou valor fora do
 * esperado é defeito, não recusa.
 */
function toReceivable(r: ReceivableRow, receipt: RecordRow | null): Receivable {
  const amount = Number(r.amount_cents);
  if (
    !isReceivableKind(r.kind) ||
    (r.status !== 'aberto' && r.status !== 'recebido') ||
    typeof r.expected_on !== 'string' ||
    !ISO_DATE.test(r.expected_on) ||
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > MAX_RECORD_CENTS
  ) {
    throw new RepoError('desconhecido', 'a_receber_inconsistente');
  }
  const linked = r.status === 'recebido' && receipt && receipt.receivable_id === r.id ? receipt : null;
  return {
    id: r.id,
    contextId: r.context_id,
    kind: r.kind,
    description: r.description,
    amountCents: amount,
    expectedOn: r.expected_on,
    category: r.category,
    debtor: r.debtor ?? null,
    status: r.status,
    received: linked ? { recordId: linked.id, amountCents: Number(linked.amount_cents), receivedOn: linked.occurred_on, accountId: linked.account_id } : null,
    createdBy: r.created_by,
    version: r.version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** {business_record, personal_record} da retirada: os dois lados, ligados um ao outro. */
function toWithdrawal(data: unknown): BusinessWithdrawal {
  const r = data as { business_record?: RecordRow | null; personal_record?: RecordRow | null } | null;
  if (!r || !r.business_record || !r.personal_record) throw new RepoError('desconhecido', 'retirada_inconsistente');
  return { businessRecord: toRecord(r.business_record), personalRecord: toRecord(r.personal_record) };
}

function toFamilyJoin(data: unknown): FamilyJoin {
  const r = data as { context?: { id?: unknown; name?: unknown; created_at?: unknown }; role?: unknown; invited_by?: unknown } | null;
  const c = r?.context;
  if (!r || !c || typeof c.id !== 'string' || typeof c.name !== 'string' || typeof c.created_at !== 'string' || !isFamilyRoleValue(r.role)) {
    throw new RepoError('desconhecido', 'familia_inconsistente');
  }
  return { context: { id: c.id, name: c.name, createdAt: c.created_at }, role: r.role, invitedBy: typeof r.invited_by === 'string' ? r.invited_by : null };
}

/** {created, skipped} de import_records: dois inteiros de 0 a 500; qualquer outra forma é defeito, não recusa. */
function toImportResult(data: unknown): ImportResult {
  const r = data as { created?: unknown; skipped?: unknown } | null;
  const ok = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 500;
  if (!r || !ok(r.created) || !ok(r.skipped)) throw new RepoError('desconhecido', 'importacao_inconsistente');
  return { created: r.created, skipped: r.skipped };
}

/** O corpo JSON de uma recusa da função do servidor (FunctionsHttpError traz a resposta em `context`); null quando não há. */
async function functionErrorBody(error: unknown): Promise<unknown> {
  const ctx = (error as { context?: unknown } | null)?.context;
  if (typeof Response === 'undefined' || !(ctx instanceof Response)) return null;
  try {
    return await ctx.json();
  } catch {
    return null;
  }
}
