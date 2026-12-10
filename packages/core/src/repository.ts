import type { CategoryBudget, CommitmentLimit, MonthBudgetRead } from './budget';
import type { IsoDate, IsoMonth } from './dates';
import type {
  Investment,
  InvestmentInput,
  InvestmentMovement,
  InvestmentMovementInput,
  InvestmentMovementKind,
  InvestmentPlan,
  InvestmentStatus,
  MarketIndices,
  NewInvestmentInput,
} from './investments';
import type { Cents } from './money';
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
  FinancialAccount,
  FinancialRecord,
  Goal,
  GoalInput,
  GoalMovement,
  GoalValueSource,
  GoalMovementInput,
  GoalMovementKind,
  GoalStatus,
  IncomeReference,
  InvoiceItem,
  ReceiptMatch,
  MonthCheck,
  MonthCheckKind,
  MonthOverview,
  NewGoalInput,
  OccurrenceMode,
  PaymentRequest,
  PersonalSpace,
  RecordInput,
  RecordKind,
  ReturnDecision,
  ReturnReviewMark,
  ReturnReviewState,
  SavingsAnswer,
  SavingsCheck,
  SeriesEditInput,
  SeriesInput,
} from './records';
import type { LegalAcceptance } from './aceite';
import type { PublicPrices } from './investment-prices';
import type { WebSubscriptionCancel, WebSubscriptionStart, WebSubscriptionStatus } from './assinatura-web/app';
import type { OwnWebEntitlement } from './assinatura-web/primeira-cobranca';
import type { WebWithdrawalResult, WebWithdrawalState } from './assinatura-web/desistencia-app';
import type { StoreForget, StoreSync } from './assinatura-lojas/app';
import type { AccountLevelState, AccountMarks } from './levels';
import type { Access } from './plano';
import type { BillingPeriod, PlanKind } from './plano-precos';
import type { Benefit, BenefitPreview, CompanyOverview, CompanyUsage, License, LicenseInviteWrite, LicenseRenewWrite } from './company';
import type { FamilyInvite, FamilyInviteWrite, FamilyInvitePreview, FamilyJoin, FamilyOverview, InviteRole } from './family';
import type { BusinessContext, BusinessContribution, BusinessContributionInput, BusinessProfile, BusinessWithdrawal, BusinessWithdrawalInput } from './business';
import type {
  AccountingBusiness,
  BusinessInvite,
  BusinessInvitePreview,
  BusinessInviteRole,
  BusinessInviteWrite,
  BusinessJoin,
  BusinessMemberRole,
  BusinessPeople,
  PlusStatus,
} from './business-people';
import type { Receivable, ReceivableInput, ReceivableReceiveWrite, ReceiveInput } from './business-receivables';
import type { ImportDestination, ImportItem, ImportResult } from './importar/tipos';
import type { RecordSearchFilter, SearchPage } from './search';
import type { SignupSource, SignupSourceOption } from './signup-source';
import type { GoalImage, GoalImageChoice } from './goal-images';
import type { ProfilePhotoRead, ProfilePhotoState } from './profile-photo';
import type { ChatCode, ChatLinkState } from './whatsapp/app';
import type { ChatChannel } from './whatsapp/respostas';

/**
 * Ações de conta a pagar gravadas em record_operations (mesmo espaço de chaves dos registros). 'criar_ocorrencia':
 * conta de mês passado de uma série (create_series_occurrence), com a conta em commitment_id e a série em target_id.
 */
export type CommitmentAction =
  | 'criar_compromisso'
  | 'editar_compromisso'
  | 'excluir_compromisso'
  | 'pagar_compromisso'
  | 'desfazer_pagamento'
  | 'criar_ocorrencia';

/** Decisão da revisão dos últimos meses (decide_return_review); não conta como anotação (D-030). */
export type ReturnReviewAction = 'decidir_revisao';

/**
 * Renda de referência (D-026, Ciclo B), gravada em record_operations com a referência em target_id:
 * set_income_reference ('definir_renda_referencia') e delete_income_reference ('excluir_renda_referencia').
 * Contam como anotação na atividade (D-030), como as demais escritas.
 */
export type IncomeReferenceAction = 'definir_renda_referencia' | 'excluir_renda_referencia';

/**
 * Orçamento por categoria e limite pessoal (D-041, Ciclo F), gravados em record_operations com a linha em target_id:
 * set_category_budget ('definir_orcamento_categoria'), delete_category_budget ('excluir_orcamento_categoria'),
 * set_commitment_limit ('definir_limite_comprometimento') e delete_commitment_limit ('excluir_limite_comprometimento').
 * Contam como anotação na atividade (D-030), como as demais escritas.
 */
export type BudgetAction =
  | 'definir_orcamento_categoria'
  | 'excluir_orcamento_categoria'
  | 'definir_limite_comprometimento'
  | 'excluir_limite_comprometimento';

/**
 * Contas de origem do dinheiro (D-043, Ciclo G1), gravadas em record_operations com a conta em target_id:
 * create_account ('criar_conta'), update_account ('alterar_conta'), set_default_account ('conta_principal'), set_account_status
 * ('situacao_conta') e delete_account ('excluir_conta'). Contam como anotação na atividade (D-030), como as demais escritas.
 */
export type AccountAction = 'criar_conta' | 'alterar_conta' | 'conta_principal' | 'situacao_conta' | 'excluir_conta';

/**
 * Resposta do plano de guardar (set_savings_answer, spec7), gravada em record_operations sem alvo. Como 'decidir_revisao',
 * não conta como anotação na atividade (D-030).
 */
export type SavingsAction = 'responder_guardar';

/**
 * Metas (D-027, Ciclo C), gravadas em record_operations com o alvo em target_id: a meta em criar_meta, alterar_meta,
 * situacao_meta e excluir_meta; o movimento em registrar_movimento_meta, alterar_movimento_meta e
 * excluir_movimento_meta. Contam como anotação na atividade (D-030), como as demais escritas.
 */
export type GoalAction =
  | 'criar_meta'
  | 'alterar_meta'
  | 'situacao_meta'
  | 'excluir_meta'
  | 'registrar_movimento_meta'
  | 'alterar_movimento_meta'
  | 'excluir_movimento_meta'
  | 'origem_valor_meta';

/** Imagem da meta (D-077, migração 0021): set_goal_image, com a meta em target_id. Não conta como anotação na atividade. */
export type GoalImageAction = 'imagem_meta';

/** Ordem das metas (D-093, migração 0031): set_goal_order, com o contexto em target_id. Não conta como anotação na atividade. */
export type GoalOrderAction = 'ordenar_metas';

/**
 * Investimentos (D-093, migração 0032), gravados em record_operations com o investimento ou o movimento em target_id. Contam como
 * anotação na atividade, como as metas.
 */
export type InvestmentAction =
  | 'criar_investimento'
  | 'alterar_investimento'
  | 'situacao_investimento'
  | 'excluir_investimento'
  | 'registrar_movimento_investimento'
  | 'alterar_movimento_investimento'
  | 'excluir_movimento_investimento';

/**
 * Plano de aportes dos investimentos (D-099, item 12; migração 0036): set_investment_plan, sem alvo (o contexto fica em context_id). Conta
 * como anotação na atividade, como os investimentos.
 */
export type InvestmentPlanAction = 'definir_plano_investimentos' | 'excluir_plano_investimentos';

/** Resultado das escritas de investimentos: o investimento (com os totais de investment_items) e o movimento envolvido, quando há. */
export interface InvestmentWrite {
  investment: Investment | null;
  movement: InvestmentMovement | null;
}

/** Resultado de set_goal_order: o contexto e as metas ativas (sem a reserva) na ordem gravada. */
export interface GoalOrderWrite {
  contextId: string;
  ids: string[];
}

/**
 * Resultado das escritas de metas: a meta no estado atual (com os totais de goal_items, inclusive excluída) e o
 * movimento envolvido (o saldo inicial em createGoal; o registrado, alterado ou excluído nas escritas de movimento).
 */
export interface GoalWrite {
  goal: Goal;
  movement: GoalMovement | null;
}

/**
 * Cartões de crédito (D-037, Ciclo E), gravados em record_operations com o cartão em target_id; nas cinco ações de
 * lançamento (criar_compra_cartao, alterar_lancamento_cartao, excluir_lancamento_cartao, criar_encargo_cartao e
 * criar_estorno_cartao) o lançamento fica também em entry_id (na compra, o id da parcela 1); em pagar_fatura e
 * desfazer_pagamento_fatura, a conta da fatura em commitment_id e o gasto em record_id. Contam como anotação na atividade
 * (D-030), como as demais escritas.
 */
export type CardAction =
  | 'criar_cartao'
  | 'alterar_cartao'
  | 'situacao_cartao'
  | 'excluir_cartao'
  | 'criar_compra_cartao'
  | 'alterar_lancamento_cartao'
  | 'excluir_lancamento_cartao'
  | 'criar_encargo_cartao'
  | 'criar_estorno_cartao'
  | 'pagar_fatura'
  | 'desfazer_pagamento_fatura';

/**
 * Resultado das escritas de cartão (o JSON {card, entry, invoices, commitments, commitment, record} do banco): o cartão no
 * estado atual (inclusive excluído, com o limite usado e a fatura atual), o lançamento envolvido (a compra inteira; criado,
 * alterado ou excluído; null nas escritas do cartão), as faturas envolvidas que ainda existem, como invoice_items, e todas as
 * contas de fatura vivas do cartão, já com o valor mantido na mesma transação.
 */
export interface CardWrite {
  card: Card;
  entry: CardEntry | null;
  invoices: InvoiceItem[];
  commitments: Commitment[];
}

/**
 * Resultado de pay_invoice e undo_invoice_payment: a conta da fatura (paga ou reaberta), o gasto do pagamento (criado ou
 * excluído) e, em entry, o saldo anterior criado (pagamento parcial) ou removido (desfazer); null sem saldo.
 */
export interface InvoicePaymentWrite extends CardWrite {
  commitment: Commitment;
  record: FinancialRecord;
}

/** O gasto que se liga a uma conta ou fatura (D-107): o valor, a data e a conta que a tela viu. */
export type LinkableRecord = Pick<FinancialRecord, 'id' | 'accountId' | 'amountCents' | 'occurredOn'>;

/** Resultado das escritas de conta a pagar: a conta no estado atual e, quando houver, o gasto envolvido. */
export interface CommitmentWrite {
  commitment: Commitment;
  record: FinancialRecord | null;
}

/** Ações de série gravadas em record_operations (alvo em target_id); 'informar_ano' e 'tirar_ano' só em contas do ano. */
export type SeriesAction =
  | 'criar_serie'
  | 'alterar_serie'
  | 'encerrar_serie'
  | 'excluir_serie'
  | 'informar_ano'
  | 'tirar_ano'
  | 'marcar_assinatura';

/**
 * "Revisei minhas assinaturas" (mark_subscriptions_reviewed, D-046), gravada em record_operations sem alvo (o contexto está na
 * operação). Como 'decidir_revisao' e 'responder_guardar', não conta como anotação na atividade (D-030).
 */
export type SubscriptionReviewAction = 'revisar_assinaturas';

/**
 * "Conferi este mês" (set_month_check e clear_month_check, D-060, migração 0016), gravadas em record_operations sem alvo (o contexto
 * está na operação). Como 'decidir_revisao' e 'responder_guardar', não contam como anotação na atividade (D-030).
 */
export type MonthCheckAction = 'marcar_mes_conferido' | 'desmarcar_mes_conferido';

/**
 * "Como você conheceu o Clarevo?" (set_signup_source, D-067, migração 0018), gravada em record_operations sem alvo, no contexto Pessoal da
 * pessoa. Como 'decidir_revisao' e 'responder_guardar', não conta como anotação na atividade (D-030).
 */
export type SignupSourceAction = 'responder_origem_cadastro';

/**
 * WhatsApp e Telegram (D-076, migração 0020; D-080, migração 0022): gerar o código de ligar (create_whatsapp_code, create_telegram_code)
 * e desligar pelo app (unlink_whatsapp, unlink_telegram), gravadas em record_operations sem alvo. Ligar e desligar pela própria conversa
 * ('ligar_<canal>' e 'desligar_<canal>') vêm da função do servidor. Nenhuma conta como anotação na atividade (D-030); anotar e desfazer
 * pela conversa são 'criar' e 'excluir', como no app.
 */
export type ChatAction = 'gerar_codigo_whatsapp' | 'desligar_whatsapp' | 'gerar_codigo_telegram' | 'desligar_telegram';

/**
 * Importar extrato ou fatura (import_records, D-048), gravada em record_operations com a conta ou o cartão de destino em
 * target_id e o resultado em import_result. Conta como anotação na atividade (D-030), como as demais escritas.
 */
export type ImportAction = 'importar_extrato';

/** Resultado de markSubscriptionsReviewed: o dia gravado (hoje; na repetição, a data mais recente das assinaturas) e quantas mudaram. */
export interface SubscriptionReviewWrite {
  reviewedOn: IsoDate | null;
  changed: number;
}

/** Conta afetada que a pessoa confirmou: se o conjunto mudar até gravar, a escrita é recusada. */
export interface AffectedRef {
  id: string;
  version: number;
}

/** Resultado das escritas de gasto fixo: a série, as ocorrências vivas (número crescente) e quantas contas mudaram. */
export interface SeriesWrite {
  series: CommitmentSeries;
  occurrences: Commitment[];
  changed: number;
}

/**
 * Contrato de acesso a dados usado pelo app. Duas implementações:
 * - SupabaseRepository (app): produção, autorização no banco.
 * - MemoryRepository (core): demonstração e testes, com as mesmas regras de idempotência e versão.
 */
export interface RecordsRepository {
  /** Espaço pessoal da pessoa autenticada; null se ainda não passou por "Sua primeira conta". */
  getSpace(): Promise<PersonalSpace | null>;
  /** Cria (uma única vez) contexto pessoal e primeira conta. Idempotente. O fuso vem do aparelho. */
  ensurePersonalSpace(accountName: string, timeZone?: string): Promise<PersonalSpace>;

  // Contas de origem do dinheiro (D-043, Ciclo G1). Regras e textos em accounts.ts, iguais aos da migração 0010.
  // PersonalSpace.accounts traz só as contas ativas, a principal primeiro (os seletores "Saiu de" e "Entrou em").

  /** Contas não excluídas do contexto (ativas, a principal primeiro, e arquivadas, por criação), para a lista de contas e os nomes. Sem leitura: lista vazia. */
  listAccounts(contextId: string): Promise<FinancialAccount[]>;
  /**
   * create_account. Exige escrita no contexto. A primeira conta de um contexto sem principal já nasce principal. Ordem: repetição;
   * sem_permissao; nome_da_conta_invalido; tipo_da_conta_invalido; nome_da_conta_repetido; limite_de_contas (10 ativas).
   */
  createAccount(key: string, contextId: string, input: AccountInput): Promise<FinancialAccount>;
  /** update_account: nome e tipo, em qualquer situação. Ordem: repetição; nao_encontrado; sem_permissao; versao_desatualizada; nome; tipo; nome_da_conta_repetido. */
  updateAccount(key: string, id: string, expectedVersion: number, input: AccountInput): Promise<FinancialAccount>;
  /** set_default_account: a conta passa a ser a principal (a anterior sobe +1); já ser a principal não muda nada. conta_arquivada se arquivada. */
  setDefaultAccount(key: string, id: string, expectedVersion: number): Promise<FinancialAccount>;
  /**
   * set_account_status: arquivar e reativar (mesma situação não muda nada). Nunca a última ativa (ultima_conta_ativa); arquivar a principal
   * exige newDefaultId, outra conta ativa (conta_principal sem ela; conta_invalida se não serve); newDefaultId fora disso:
   * campo_nao_se_aplica; reativar respeita as 10 ativas (limite_de_contas). Ordem: repetição; nao_encontrado; sem_permissao;
   * versao_desatualizada; situacao_invalida; campo_nao_se_aplica; ultima_conta_ativa; conta_principal; conta_invalida; limite_de_contas.
   */
  setAccountStatus(key: string, id: string, expectedVersion: number, status: AccountStatus, newDefaultId?: string | null): Promise<FinancialAccount>;
  /**
   * delete_account: exclusão lógica (a conta fica arquivada e some da leitura). Nunca a principal (conta_principal); só sem gastos nem
   * movimentos de meta vivos (conta_com_lancamentos: arquive). Ordem: repetição; nao_encontrado; sem_permissao; versao_desatualizada;
   * conta_principal; conta_com_lancamentos.
   */
  deleteAccount(key: string, id: string, expectedVersion: number): Promise<FinancialAccount>;
  /** Reconciliação de contas: a operação com esta chave já foi concluída? */
  findAccountOperation(key: string): Promise<{ action: AccountAction; accountId: string } | null>;

  listRecords(contextId: string, month: IsoMonth): Promise<FinancialRecord[]>;
  getRecord(id: string): Promise<FinancialRecord | null>;

  // Buscar em Movimentos (D-045, Ciclo H1). Só leitura (a mesma que a RLS já permite): nada é gravado e o app não registra buscas.
  // O texto da descrição não vai ao servidor: é filtrado no aparelho (search.ts), sem diferenciar maiúsculas nem acentos.

  /**
   * Registros vivos do contexto (gastos, recebimentos, pagamentos de conta e de fatura) que passam pelo filtro (período, tipo,
   * categoria, conta e valor; regra em `recordMatchesFilter`), do mais recente ao mais antigo (data, criação, id), até
   * `limit` (padrão `SEARCH_LIMIT`, 1.000; a exportação de dados, D-047, pede `EXPORT_MAX_ROWS`); `truncated` diz que havia mais.
   * Sem leitura no contexto: nenhum item.
   */
  searchRecords(contextId: string, filter: RecordSearchFilter, limit?: number): Promise<SearchPage<FinancialRecord>>;
  /**
   * Compras no cartão vivas do contexto (uma por compra, com o valor total e as parcelas) que passam pelo filtro (data da compra,
   * categoria e valor total; regra em `purchaseMatchesFilter`), da mais recente à mais antiga, até `limit` (padrão `SEARCH_LIMIT`). Só
   * compras: não são gastos e nunca entram em Pago. Com recebimento ou conta de origem no filtro, nenhuma compra combina.
   */
  searchCardPurchases(contextId: string, filter: RecordSearchFilter, limit?: number): Promise<SearchPage<CardEntry>>;

  createRecord(key: string, contextId: string, kind: RecordKind, input: RecordInput): Promise<FinancialRecord>;
  /** Num gasto de conta a pagar, também soma 1 à versão da conta (o previsto não muda). */
  updateRecord(key: string, id: string, expectedVersion: number, input: RecordInput): Promise<FinancialRecord>;
  /** Num gasto de conta a pagar, também reabre a conta (versão +1). */
  deleteRecord(key: string, id: string, expectedVersion: number): Promise<FinancialRecord>;
  /** Reconciliação: a operação de registro (criar, editar, excluir) com esta chave já foi concluída? */
  findOperation(key: string): Promise<{ recordId: string } | null>;

  /**
   * Contas a pagar do contexto, sem excluídas: todas com vencimento no mês (abertas e pagas),
   * as pagas com data de pagamento no mês (qualquer vencimento) e todas as abertas com vencimento
   * fora do mês. A seleção do total é feita por summarizeToPay.
   */
  listCommitments(contextId: string, month: IsoMonth): Promise<Commitment[]>;
  getCommitment(id: string): Promise<Commitment | null>;
  createCommitment(key: string, contextId: string, input: CommitmentInput): Promise<CommitmentWrite>;
  /**
   * Numa ocorrência de série, o vencimento fica no mesmo mês (vencimento_fora_do_mes) e a conta passa a ser
   * "alterada só neste mês". input.amountIsEstimate === false tira a marca de estimado.
   */
  updateCommitment(key: string, id: string, expectedVersion: number, input: CommitmentInput): Promise<CommitmentWrite>;
  /** Numa ocorrência de série, exclui só este mês: o número nunca volta a ser criado. */
  deleteCommitment(key: string, id: string, expectedVersion: number): Promise<CommitmentWrite>;
  /**
   * Atômico: cria o gasto e quita a conta. record = gasto criado. input.accountId nulo = a conta principal do contexto (D-043, A9);
   * sem principal ativa, conta_invalida.
   */
  payCommitment(key: string, id: string, expectedVersion: number, input: PaymentRequest): Promise<CommitmentWrite & { record: FinancialRecord }>;
  /**
   * Atômico: exclui o gasto e reabre a conta. record = gasto excluído. keepRecord (D-107, p_keep_record): o gasto continua (em Pago, na
   * data dele) e só deixa de ser o pagamento; record = o gasto mantido.
   */
  undoCommitmentPayment(key: string, id: string, expectedVersion: number, keepRecord?: boolean): Promise<CommitmentWrite & { record: FinancialRecord }>;
  /**
   * D-107 (pay_commitment com p_record_id): o gasto que já existe vira o pagamento da conta, sem criar outro gasto. O valor, a data e a
   * conta são os do gasto, e `record` traz os que a tela viu (outros: versao_desatualizada). Ordem: repetição; trava da conta;
   * conta_de_fatura; versão; compromisso_quitado; trava do gasto (nao_encontrado, sem_permissao); registro_invalido (outro contexto ou
   * recebimento); registro_ja_ligado (já paga outra conta ou fatura); versao_desatualizada (o gasto mudou). record = o gasto ligado.
   */
  linkRecordToCommitment(key: string, commitmentId: string, expectedVersion: number, record: LinkableRecord): Promise<CommitmentWrite & { record: FinancialRecord }>;
  /** Reconciliação de conta a pagar: a operação com esta chave já foi concluída? */
  findCommitmentOperation(key: string): Promise<{ action: CommitmentAction; commitmentId: string; recordId: string | null } | null>;

  /** Gastos fixos, parcelamentos e contas do ano do contexto, sem excluídos (inclusive encerrados). */
  listSeries(contextId: string): Promise<CommitmentSeries[]>;
  getSeries(id: string): Promise<CommitmentSeries | null>;
  /** Ocorrências vivas da série (abertas e pagas), por número decrescente, até 60. */
  listSeriesOccurrences(seriesId: string): Promise<Commitment[]>;
  /**
   * Todas as ocorrências vivas em aberto da série, sem limite, por número crescente. Junto de listSeriesOccurrences
   * (mergeOccurrences), dá o conjunto completo que o banco confere em update_series_from, end_series e delete_series,
   * e as parcelas em aberto de installmentProgress.
   */
  listOpenSeriesOccurrences(seriesId: string): Promise<Commitment[]>;
  createSeries(key: string, contextId: string, input: SeriesInput): Promise<SeriesWrite>;
  /** "Esta e as próximas" a partir do número fromNumber. changed = contas alteradas. */
  updateSeriesFrom(
    key: string,
    id: string,
    expectedVersion: number,
    fromNumber: number,
    expectedAffected: AffectedRef[],
    input: SeriesEditInput,
  ): Promise<SeriesWrite>;
  /** Encerrar (lastNumber) ou retomar (null ou maior). changed = contas em aberto removidas. */
  endSeries(key: string, id: string, expectedVersion: number, lastNumber: number | null, expectedAffected: AffectedRef[]): Promise<SeriesWrite>;
  /** Só sem conta paga. changed = contas em aberto removidas; occurrences vem vazio. */
  deleteSeries(key: string, id: string, expectedVersion: number, expectedAffected: AffectedRef[]): Promise<SeriesWrite>;
  /**
   * Conta do ano, "Informar o valor de 2027": as parcelas do ano da parcela `number` em aberto e estimadas passam a
   * amountCents, deixam de ser estimadas e ficam alteradas só naquele ano (versão + 1). Não mexe nas pagas, nas não
   * estimadas, nas vigências nem na série (a versão da série não muda). expectedAffected: affectedByYear(…, 'informar').
   * changed = contas alteradas.
   */
  informSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[], amountCents: Cents): Promise<SeriesWrite>;
  /**
   * Conta do ano, "Tirar as parcelas de 2027": exclui de uma vez as parcelas do ano da parcela `number` em aberto, com a
   * marca "excluída só neste mês" (nunca voltam, nem se um pagamento for desfeito). As pagas continuam e a série segue.
   * expectedAffected: affectedByYear(…, 'tirar'). changed = contas excluídas.
   */
  skipSeriesYear(key: string, seriesId: string, number: number, expectedAffected: AffectedRef[]): Promise<SeriesWrite>;
  /**
   * Assinaturas (D-046, migração 0011). Marca (true) ou desmarca (false) um gasto fixo mensal como assinatura. Desmarcar apaga a
   * data da revisão. Marcar o que já está marcado, ou desmarcar o que não está, não muda nada nem sobe a versão (changed 0);
   * quando muda, a versão sobe +1 e changed é 1. Parcelamento e conta do ano: assinatura_so_gasto_fixo. Ordem das recusas:
   * nao_encontrado, sem_permissao, versao_desatualizada, marca_invalida, assinatura_so_gasto_fixo. Conta como anotação.
   */
  setSeriesSubscription(key: string, id: string, expectedVersion: number, subscription: boolean): Promise<SeriesWrite>;
  /**
   * "Revisei minhas assinaturas": grava o dia de hoje nas assinaturas ativas do contexto (não excluídas e não encerradas) que a
   * pessoa pode alterar. A data nunca recua, repetir no mesmo dia não muda nada e a versão da série não muda. Sem assinatura
   * ativa vale e muda 0. sem_permissao sem escrita no contexto. Não conta como anotação (a atividade não muda).
   */
  markSubscriptionsReviewed(key: string, contextId: string): Promise<SubscriptionReviewWrite>;
  /** Cria as contas da janela de geração. Idempotente, sem chave. */
  syncSeriesOccurrences(contextId: string): Promise<{ created: number; createdOverdue: number }>;
  /** Reconciliação de gasto fixo: a operação com esta chave já foi concluída? */
  findSeriesOperation(key: string): Promise<{ action: SeriesAction; seriesId: string } | null>;

  // Revisão dos últimos meses (D-030, Ciclo A4).

  /** Atividade e marca da revisão da própria pessoa no contexto (context_activity e return_reviews, RLS). */
  getReturnReviewState(contextId: string): Promise<ReturnReviewState>;
  /**
   * Recebimentos e gastos anotados por mês, de `from` a `to` (no máximo 12 meses), um item por mês, do mais antigo ao
   * mais recente. Mesmo critério de month_totals. periodo_invalido; sem leitura, sem_permissao.
   */
  monthsOverview(contextId: string, from: IsoMonth, to: IsoMonth): Promise<MonthOverview[]>;
  /** Contas vivas (abertas e pagas) com vencimento do dia 1 de `from` até o fim de `to`, por vencimento. */
  listCommitmentsDueBetween(contextId: string, from: IsoMonth, to: IsoMonth): Promise<Commitment[]>;
  /**
   * Conta do número n de uma série num dos 11 meses fechados anteriores ao atual, com a vigência de n e a autoria de
   * quem criou a série. 'aberta': fica em aberto (para "Já paguei", pague depois com payCommitment; para "Ainda não
   * paguei", nada mais). 'nao_houve': gravada como excluída só neste mês (nunca volta). A versão da série não muda.
   * Códigos: versao_desatualizada, modo_invalido, numero_fora_da_serie, mes_fora_da_revisao, ocorrencia_existente,
   * nao_encontrado, sem_permissao, chave_reutilizada. Reconciliação: findCommitmentOperation (criar_ocorrencia).
   */
  createSeriesOccurrence(key: string, seriesId: string, expectedSeriesVersion: number, n: number, mode: OccurrenceMode): Promise<CommitmentWrite>;
  /**
   * Grava a decisão (versão 0 = ainda não existe). reviewedThrough: um dos 11 meses fechados anteriores ao atual;
   * o mês revisado e o dia da decisão nunca recuam. Basta leitura no contexto. Códigos: versao_desatualizada,
   * decisao_invalida, mes_invalido, sem_permissao, chave_reutilizada. Não conta como anotação.
   */
  decideReturnReview(
    key: string,
    contextId: string,
    expectedVersion: number,
    reviewedThrough: IsoMonth,
    decision: ReturnDecision,
  ): Promise<ReturnReviewMark>;

  // "Conferi este mês" (D-060, item 2; resolve P-022). A marca vem junto de monthsOverview (receivedChecked e paidChecked, com a versão
  // da linha em receivedCheckVersion e paidCheckVersion e as compras no cartão do mês em cardPurchaseCount).

  /**
   * set_month_check: a pessoa conferiu que o mês já terminado não teve recebimentos ('recebimentos') ou pagamentos ('pagamentos', a base
   * de Pago: caixa, pela data do pagamento; compra no cartão só entra quando a fatura é paga). Exige escrita no contexto (na Família,
   * quem escreve marca; quem só lê, não). A marca é uma linha persistente por contexto, mês e tipo, com a versão crescente: marcar espera
   * a versão que a pessoa leu (0 sem linha, ou a da linha desligada). Ordem: repetição (chave_reutilizada se a ação ou o conteúdo mudam);
   * sem_permissao; tipo_invalido; mes_invalido (o mês atual, os futuros e o que não é o primeiro dia de um mês); versao_desatualizada
   * (a versão não é a da linha, ou a marca já está ligada; RepoError.detail "versao_atual=N"); mes_com_registros (o mês já tem registro do
   * tipo). A primeira marcação cria a linha na versão 1; depois, cada marcar e cada desmarcar soma 1. A marca nunca muda um total e não
   * conta como anotação na atividade. Mesma chave e conteúdo: devolve o estado de agora (quem chama confere o `checked` antes de
   * anunciar: monthCheckOutcome). Reconciliação: repetir a chave.
   */
  setMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck>;
  /**
   * clear_month_check: desliga a marca (a versão esperada é a da linha ligada). Mesma ordem; sem linha, ou com a marca já desligada,
   * versao_desatualizada com a versão atual ("versao_atual=0" sem linha). A linha fica, desligada, na versão seguinte. Vale mesmo com
   * registro no mês (a marca que deixou de valer também pode sair).
   */
  clearMonthCheck(key: string, contextId: string, month: IsoMonth, kind: MonthCheckKind, expectedVersion: number): Promise<MonthCheck>;

  // Renda de referência (D-026, Ciclo B). Para "Próximos meses", as contas por vencimento vêm de
  // listCommitmentsDueBetween (mesma leitura de commitment_items).

  /** Referências vivas do contexto, por mês de início crescente. Sem leitura: lista vazia (RLS). */
  listIncomeReferences(contextId: string): Promise<IncomeReference[]>;
  /**
   * Cria (expectedVersion 0) ou altera (versão atual) a referência viva do mês fromMonth. Exige escrita no contexto.
   * Ordem do banco: repetição; sem_permissao; mes_invalido; referencia_fora_do_intervalo (fora de mês atual − 24 a
   * mês atual + 12); valor_invalido e valor_acima_do_limite; tipo_invalido (varies nulo); versao_desatualizada (versão
   * nula ou negativa, 0 com referência viva no mês, maior que 0 sem referência viva ou com outra versão); autoria ou
   * "editar de outras pessoas" (sem_permissao). Mesma chave e conteúdo: devolve o estado atual; outro conteúdo ou outra
   * ação: chave_reutilizada.
   */
  setIncomeReference(
    key: string,
    contextId: string,
    fromMonth: IsoMonth,
    expectedVersion: number,
    amountCents: Cents,
    varies: boolean,
  ): Promise<IncomeReference>;
  /**
   * Exclusão lógica com versão (a anterior volta a valer). Ordem: repetição; nao_encontrado (sem leitura ou já
   * excluída); sem_permissao (sem escrita); versao_desatualizada; autoria. Devolve a referência excluída.
   */
  deleteIncomeReference(key: string, id: string, expectedVersion: number): Promise<IncomeReference>;

  // Orçamento por categoria e limite pessoal de comprometimento (D-041, Ciclo F). Regras em budget.ts, iguais às da migração 0009.

  /** Linhas vivas do orçamento do contexto (todas as categorias e meses de início), por categoria e mês de início. Sem leitura: lista vazia. */
  listCategoryBudgets(contextId: string): Promise<CategoryBudget[]>;
  /**
   * set_category_budget. Cria (expectedVersion 0) ou altera (versão atual) a linha viva da categoria no mês fromMonth; amountCents
   * null encerra a vigência ("Tirar o orçamento a partir de"). Exige escrita no contexto. Ordem do banco: repetição; sem_permissao;
   * mes_invalido; categoria_invalida (só as de despesa, BUDGET_CATEGORIES); versao_desatualizada (nula ou negativa também; 0 com linha viva no
   * mês; maior que 0 sem linha ou com outra versão); autoria ou "editar de outras pessoas" (sem_permissao);
   * vigencia_fora_do_intervalo (de mês atual − 24 a mês atual + 12); valor_invalido e valor_acima_do_limite (R$ 1,00 a
   * R$ 9.999.999,99). Mesma chave e conteúdo: devolve o estado atual; outro conteúdo ou outra ação: chave_reutilizada.
   */
  setCategoryBudget(
    key: string,
    contextId: string,
    category: string,
    fromMonth: IsoMonth,
    expectedVersion: number,
    amountCents: Cents | null,
  ): Promise<CategoryBudget>;
  /** delete_category_budget: exclusão lógica com versão (a linha anterior volta a valer). Ordem: repetição; nao_encontrado; sem_permissao; versao_desatualizada; autoria. */
  deleteCategoryBudget(key: string, id: string, expectedVersion: number): Promise<CategoryBudget>;
  /**
   * month_budget: o orçamento vigente e o usado no mês (competência) de cada uma das categorias de despesa (BUDGET_CATEGORIES), na ordem de
   * BUDGET_CATEGORIES. Sem leitura no contexto: sem_permissao; mês que não é o dia 1: mes_invalido.
   */
  getMonthBudget(contextId: string, month: IsoMonth): Promise<MonthBudgetRead>;

  /** Limites pessoais vivos do contexto, por mês de início crescente. Sem leitura: lista vazia. */
  listCommitmentLimits(contextId: string): Promise<CommitmentLimit[]>;
  /**
   * set_commitment_limit. Cria (expectedVersion 0) ou altera (versão atual) o limite vivo do mês fromMonth. Ordem do banco:
   * repetição; sem_permissao; mes_invalido; versao_desatualizada; autoria; vigencia_fora_do_intervalo; percentual_invalido
   * (inteiro de 10 a 100). percent null grava a linha que encerra a vigência ("Tirar o limite a partir de {mês}").
   */
  setCommitmentLimit(key: string, contextId: string, fromMonth: IsoMonth, expectedVersion: number, percent: number | null): Promise<CommitmentLimit>;
  /** delete_commitment_limit: exclusão lógica com versão (o limite anterior volta a valer; sem nenhum, nada). */
  deleteCommitmentLimit(key: string, id: string, expectedVersion: number): Promise<CommitmentLimit>;

  // Metas e reservas (D-027, Ciclo C). Ordem das conferências e códigos em goals.ts (GOAL_*_CODE_ORDER).

  /** Metas vivas do contexto (todas as situações), por criação; com os totais de goal_items. Sem leitura: lista vazia. */
  listGoals(contextId: string): Promise<Goal[]>;
  /** Meta viva (com os totais de goal_items) ou null (excluída, inexistente ou sem leitura). */
  getGoal(id: string): Promise<Goal | null>;
  /** Movimentos vivos da meta, do mais recente ao mais antigo (data, criação, id). Sem leitura: lista vazia. */
  listGoalMovements(goalId: string): Promise<GoalMovement[]>;
  /** Movimentos vivos de todas as metas do contexto com data no mês, do mais recente ao mais antigo. */
  listGoalMovementsInMonth(contextId: string, month: IsoMonth): Promise<GoalMovement[]>;
  /**
   * create_goal. Exige escrita no contexto. Na reserva ('emergencia'), o alvo gravado é base × meses (targetCents nulo
   * ou igual ao produto, senão alvo_invalido). Com initialCents > 0, cria o movimento 'saldo_inicial' em initialOn.
   * Ordem: repetição; sem_permissao; GOAL_INPUT_CODE_ORDER; saldo inicial (saldo_inicial_invalido, data_invalida,
   * data_futura); reserva_ja_existe.
   */
  createGoal(key: string, contextId: string, input: NewGoalInput): Promise<GoalWrite>;
  /**
   * update_goal (mesmos campos, sem o saldo inicial), em qualquer situação. Ordem: repetição; nao_encontrado;
   * sem_permissao (inclusive autoria sem "editar de outras pessoas", só no banco); versao_desatualizada;
   * GOAL_INPUT_CODE_ORDER (o intervalo do prazo só quando ele muda); reserva_ja_existe. Movimentos não mudam.
   */
  updateGoal(key: string, goalId: string, expectedVersion: number, input: GoalInput): Promise<GoalWrite>;
  /**
   * set_goal_status: concluir, arquivar e reativar. Ordem: repetição; nao_encontrado; sem_permissao;
   * versao_desatualizada; situacao_invalida; reserva_ja_existe (reserva saindo de arquivada com outra reserva não
   * arquivada no contexto).
   */
  setGoalStatus(key: string, goalId: string, expectedVersion: number, status: GoalStatus): Promise<GoalWrite>;
  /** delete_goal: exclui a meta e os movimentos vivos (versão + 1 em cada), em qualquer situação. Ordem: repetição; trava; versão. */
  deleteGoal(key: string, goalId: string, expectedVersion: number): Promise<GoalWrite>;
  /** Imagens guardadas das metas vivas do contexto (goal_images, sem a foto). Meta sem linha: a sugestão automática. Sem leitura: vazia. */
  listGoalImages(contextId: string): Promise<GoalImage[]>;
  /** goal_photo: a foto da meta (tipo e base64) ou null (sem foto, sem leitura ou meta excluída). */
  getGoalPhoto(goalId: string): Promise<{ mime: string; base64: string; version: number } | null>;
  /**
   * set_goal_image (D-077). Escolher uma sugestão, mandar uma foto ou voltar à automática. A mesma permissão de updateGoal. Ordem:
   * repetição (chave_reutilizada se o pedido muda); nao_encontrado; sem_permissao; imagem_invalida; foto_invalida (não é JPEG, PNG
   * nem WebP); foto_grande (mais de 300 KB); versao_desatualizada (0 = sem imagem guardada; detalhe "versao_atual=N"). Não conta
   * como anotação na atividade.
   */
  setGoalImage(key: string, goalId: string, expectedVersion: number, choice: GoalImageChoice): Promise<GoalImage>;
  /**
   * Ordem das metas ativas do contexto, sem a reserva (D-093): a lista completa na ordem nova. lista_invalida quando falta, sobra ou
   * repete meta; sem_permissao para quem só vê.
   */
  setGoalOrder(key: string, contextId: string, goalIds: readonly string[]): Promise<GoalOrderWrite>;
  /**
   * De onde vem o valor guardado da meta (D-099, item 13 fase 2): 'registros' ou 'investimentos' (só no Pessoal). Erros: nao_encontrado,
   * sem_permissao, versao_desatualizada, origem_invalida, contexto_invalido (Família).
   */
  setGoalValueSource(key: string, goalId: string, expectedVersion: number, source: GoalValueSource): Promise<GoalWrite>;
  /** Preço do dia dos títulos do Tesouro e cota dos fundos pedidos (função "precos"; valores de exemplo na demonstração). */
  getPublicPrices(request: { treasury: boolean; fundos: readonly string[] }): Promise<PublicPrices>;

  // Investimentos (D-093): só no Pessoal.
  /** Investimentos do contexto (ativos e encerrados), por criação, com os totais (investment_items). */
  listInvestments(contextId: string): Promise<Investment[]>;
  getInvestment(id: string): Promise<Investment | null>;
  /** Movimentos de um investimento, do mais recente ao mais antigo (data, criação, id). */
  listInvestmentMovements(investmentId: string): Promise<InvestmentMovement[]>;
  /** Movimentos de todos os investimentos do contexto (a carteira), na mesma ordem. */
  listContextInvestmentMovements(contextId: string): Promise<InvestmentMovement[]>;
  createInvestment(key: string, contextId: string, input: NewInvestmentInput): Promise<InvestmentWrite>;
  updateInvestment(key: string, id: string, expectedVersion: number, input: InvestmentInput): Promise<InvestmentWrite>;
  setInvestmentStatus(key: string, id: string, expectedVersion: number, status: InvestmentStatus): Promise<InvestmentWrite>;
  deleteInvestment(key: string, id: string, expectedVersion: number): Promise<{ deleted: true; id: string }>;
  addInvestmentMovement(key: string, investmentId: string, kind: InvestmentMovementKind, input: InvestmentMovementInput): Promise<InvestmentWrite>;
  updateInvestmentMovement(key: string, movementId: string, expectedVersion: number, input: InvestmentMovementInput): Promise<InvestmentWrite>;
  deleteInvestmentMovement(key: string, movementId: string, expectedVersion: number): Promise<InvestmentWrite>;
  /** Plano de aportes por mês (D-099, item 12), ou null sem plano. Só no Pessoal. */
  getInvestmentPlan(contextId: string): Promise<InvestmentPlan | null>;
  /** Define (valor) ou tira (null) o plano de aportes. Erros: nao_encontrado, sem_permissao, contexto_invalido (Família), valor_invalido. */
  setInvestmentPlan(key: string, contextId: string, plannedCents: Cents | null): Promise<InvestmentPlan | null>;
  /** CDI e IPCA mensais desde `fromMonth` (função "indices" no app real; valores de exemplo na demonstração). */
  getMarketIndices(fromMonth: IsoMonth): Promise<MarketIndices>;
  /**
   * add_goal_movement: sem versão (como create_record); a versão da meta não sobe. Ordem: repetição; nao_encontrado;
   * sem_permissao; meta_arquivada; tipo_invalido ('saldo_inicial' só por createGoal); valor_invalido;
   * valor_acima_do_limite; data_invalida; data_futura; observacao_longa; conta (D-043: input.accountId só em aporte e resgate,
   * campo_nao_se_aplica nos outros tipos; conta ativa do mesmo contexto, conta_invalida); saldo_da_meta_insuficiente (o primeiro dia
   * negativo em RepoError.detail, "dia=AAAA-MM-DD"; negativeDayFromDetail).
   */
  addGoalMovement(key: string, goalId: string, kind: GoalMovementKind, input: GoalMovementInput): Promise<GoalWrite>;
  /**
   * update_goal_movement: o tipo nunca muda (o 'saldo_inicial' também pode ser corrigido). Ordem: repetição;
   * nao_encontrado; sem_permissao (autoria, só no banco); versao_desatualizada; meta_arquivada; valor, data e
   * observação; conta (input.accountId ausente mantém a conta do movimento; nulo informado tira a conta; só é conferida quando muda; manter a
   * que o movimento já tem vale, mesmo arquivada); saldo_da_meta_insuficiente.
   */
  updateGoalMovement(key: string, movementId: string, expectedVersion: number, input: GoalMovementInput): Promise<GoalWrite>;
  /** delete_goal_movement. Ordem: repetição; nao_encontrado; sem_permissao; versao_desatualizada; meta_arquivada; saldo. */
  deleteGoalMovement(key: string, movementId: string, expectedVersion: number): Promise<GoalWrite>;
  /** Reconciliação de metas: a operação com esta chave já foi concluída? movementId só nas ações de movimento. */
  findGoalOperation(key: string): Promise<{ action: GoalAction; goalId: string; movementId: string | null } | null>;

  // Plano de guardar (spec7). A resposta e as datas são só da própria pessoa (RLS como a atividade do A4).

  /** Resposta da própria pessoa no contexto (savings_checks) ou null (ainda não respondeu, sem leitura ou outra pessoa). */
  getSavingsCheck(contextId: string): Promise<SavingsCheck | null>;
  /**
   * set_savings_answer. Grava (versão 0 = ainda não existe) ou substitui a resposta viva da pessoa no contexto. Exige
   * escrita no contexto. Ordem: repetição; sem_permissao; resposta_invalida; valor_invalido e valor_acima_do_limite
   * (monthlyCents de 100 a 999.999.999 só com 'consigo'; nulo nas outras respostas); versao_desatualizada (versão nula ou
   * negativa também; RepoError.detail "versao_atual=N"). As datas são calculadas aqui, no dia da pessoa: answeredOn = hoje; askAgainOn = hoje + 7
   * ('depois'), hoje + 30 ('agora_nao') ou nula ('consigo'). Mesma chave e conteúdo: devolve o estado atual; outro
   * conteúdo ou outra ação: chave_reutilizada. Não conta como anotação na atividade. Reconciliação: repetir a chave.
   */
  setSavingsAnswer(key: string, contextId: string, expectedVersion: number, answer: SavingsAnswer, monthlyCents?: Cents | null): Promise<SavingsCheck>;

  // "Como você conheceu o Clarevo?" (D-067, item 2; migração 0018). Pergunta opcional, só da própria pessoa: não é de nenhum contexto
  // (a operação fica no Pessoal), não conta como anotação na atividade e só entra em contagens da equipe, nunca no app.

  /** A resposta da própria pessoa (signup_sources) ou null (ainda não respondeu). Só a pessoa lê. */
  getSignupSource(): Promise<SignupSource | null>;
  /**
   * set_signup_source. Grava (versão 0 = ainda não há resposta) ou muda a origem da própria pessoa. Ordem: repetição (chave_reutilizada se a
   * ação ou o pedido mudam); sem_permissao (a pessoa precisa ter o Pessoal: conta sem espaço, excluída ou anônima não responde);
   * origem_invalida (uma das seis, escrita exatamente como o banco guarda); versao_desatualizada (versão nula, negativa ou diferente da
   * atual; RepoError.detail "versao_atual=N"). A primeira resposta vale 1 e cada mudança de origem soma 1; a mesma origem com a versão
   * certa não grava nada (a versão não sobe) e devolve a resposta atual. Mesma chave e mesmo pedido: devolve a resposta de agora.
   * Não conta como anotação na atividade. Reconciliação: repetir a chave.
   */
  setSignupSource(key: string, expectedVersion: number, source: SignupSourceOption): Promise<SignupSource>;

  // WhatsApp e Telegram (D-076, D-080; migrações 0020 e 0022). Quem escreve nunca chega ao app: o banco guarda só o resumo, e só a função
  // do servidor de cada canal liga. Cada canal tem o seu vínculo e o seu código.

  /** my_whatsapp ou my_telegram: se a pessoa tem o canal ligado, em que espaço, e o código ainda válido (espaço e validade). */
  getChatLink(channel: ChatChannel): Promise<ChatLinkState>;
  /**
   * create_whatsapp_code ou create_telegram_code. Gera o código de ligar o canal (8 símbolos, 15 minutos, uso único, só vale no canal),
   * no lugar do anterior do mesmo canal. Ordem: repetição (chave_reutilizada se a ação ou o espaço mudam; a repetição certa devolve code
   * nulo, porque o código só é mostrado uma vez); sem_permissao (a pessoa precisa anotar no espaço). Não conta como anotação na
   * atividade. Reconciliação: gerar outro.
   */
  createChatCode(channel: ChatChannel, key: string, contextId: string): Promise<ChatCode>;
  /** unlink_whatsapp ou unlink_telegram. Desliga o canal e apaga o código pendente dele. sem_permissao sem o Pessoal. Repetição: o estado atual. */
  unlinkChat(channel: ChatChannel, key: string): Promise<ChatLinkState>;

  // Cartões de crédito (D-037, Ciclo E). Regras e ordem das conferências em cards.ts (CARD_*_CODE_ORDER), iguais às da migração 0008.

  /** Cartões vivos do contexto (ativos e arquivados), por criação, com o limite usado e a fatura atual (card_items). Sem leitura: lista vazia. */
  listCards(contextId: string): Promise<Card[]>;
  /** Cartão vivo ou null (excluído, inexistente ou sem leitura). */
  getCard(id: string): Promise<Card | null>;
  /** Lançamento vivo (a compra pelo id dela) ou null. Serve a "Esta nota já foi anotada" (nota_ja_anotada, detalhe compra=<id>). */
  getCardEntry(id: string): Promise<CardEntry | null>;
  /**
   * Nota fiscal já anotada neste contexto (D-038), para o aviso "Esta nota já foi anotada" logo depois de escanear, antes de
   * Salvar: procura o gasto vivo ou a compra viva no cartão que têm o resumo da chave (`ReceiptDraft.receiptKey`, 64
   * hexadecimais minúsculos; receipt_items no banco). Devolve o gasto (`recordId`, abrir com getRecord) ou a compra
   * (`cardEntryId`, abrir com getCardEntry, e `cardId`); null se a nota não foi anotada, se o resumo não tem a forma certa ou se
   * quem consulta não lê o contexto (não revela a existência). Só leitura: não grava nem conta como anotação.
   */
  findReceipt(contextId: string, receiptKey: string): Promise<ReceiptMatch | null>;
  /**
   * Lançamentos vivos do cartão: compras (uma por compra, com as parcelas calculadas por purchaseInstallments), encargos,
   * estornos (inclusive o automático) e saldos anteriores, por criação. Sem leitura: lista vazia.
   */
  listCardEntries(cardId: string): Promise<CardEntry[]>;
  /**
   * Contas de fatura vivas do cartão (uma por fatura com total maior que zero, abertas e pagas), por mês da fatura. Junto de
   * listCardEntries, dão buildInvoices (cards.ts).
   */
  listInvoiceCommitments(cardId: string): Promise<Commitment[]>;
  /** Faturas do cartão como a visão invoice_items (uma por mês com lançamento ou conta viva), do mês mais antigo ao mais novo. */
  listInvoiceItems(cardId: string): Promise<InvoiceItem[]>;
  /**
   * create_card. Exige escrita no contexto. Ordem: repetição; sem_permissao; CARD_INPUT_CODE_ORDER (apelido_invalido,
   * final_invalido, dia_de_fechamento_invalido, dia_de_vencimento_invalido, limite_invalido); limite_de_cartoes (20 ativos).
   */
  createCard(key: string, contextId: string, input: CardInput): Promise<CardWrite>;
  /**
   * update_card, em qualquer situação. Ordem: repetição; nao_encontrado; sem_permissao; versao_desatualizada;
   * CARD_INPUT_CODE_ORDER; dias_com_fatura_paga (mudar os dias quando, com os dias novos, a fatura do período de hoje ou
   * alguma depois dela já está paga; nada é gravado). As contas de fatura em aberto passam a ter o novo apelido e vencimento (mesma transação); as
   * compras já feitas ficam nas faturas em que foram lançadas.
   */
  updateCard(key: string, id: string, expectedVersion: number, input: CardInput): Promise<CardWrite>;
  /**
   * set_card_status: arquivar e reativar. Ordem: repetição; trava; versão; situacao_invalida; limite_de_cartoes (reativar
   * com 20 ativos). Mesma situação é aceita (versão + 1).
   */
  setCardStatus(key: string, id: string, expectedVersion: number, status: CardStatus): Promise<CardWrite>;
  /**
   * delete_card: exclusão lógica, só sem lançamentos vivos nem conta de fatura viva (cartao_com_lancamentos). Ordem: repetição;
   * trava; versão; lançamentos.
   */
  deleteCard(key: string, id: string, expectedVersion: number): Promise<CardWrite>;
  /**
   * add_card_purchase: sem versão (como create_record). A 1ª parcela cai sempre na fatura natural, a cujo período a data
   * pertence (`invoiceMonthOf`); as outras, nas seguintes. Se a fatura da 1ª parcela, ou de qualquer outra, já está paga, recusa
   * com fatura_paga (texto: `cardErrorText('fatura_paga', { purchase: true })`; antes de enviar, `purchasePreview` mostra o
   * mesmo texto): a compra não vai para outra fatura; quem foi cobrado depois registra um encargo ou ajuste na fatura atual.
   * Ordem: repetição; nao_encontrado; sem_permissao; cartao_arquivado; CARD_PURCHASE_CODE_ORDER
   * (valor_invalido, valor_acima_do_limite, descricao_obrigatoria, descricao_longa, categoria_invalida, parcelas_invalidas,
   * data_invalida, data_futura); com receiptKey (o resumo SHA-256 da chave, nunca a chave): chave_de_nota_invalida,
   * nota_ja_anotada (detalhe "registro=<id>" ou "compra=<id>"); limite_de_lancamentos; fatura_paga. entry = a compra.
   */
  addCardPurchase(key: string, cardId: string, input: CardPurchaseInput): Promise<CardWrite>;
  /**
   * update_card_entry (compra, encargo ou estorno manual; o tipo vem em input.kind e precisa ser o do lançamento). Ordem:
   * repetição; nao_encontrado; sem_permissao; lancamento_automatico (saldo anterior e estorno automático); tipo_invalido;
   * versao_desatualizada; campos como em add_* (a data da compra e a fatura de encargo e estorno só são conferidas no
   * intervalo quando mudam); fatura_paga (mudar valor, data ou parcelas da compra, ou o valor ou a fatura de encargo e
   * estorno, numa fatura já paga; mudar só descrição e categoria da compra vale). entry = a compra ou o lançamento.
   */
  updateCardEntry(key: string, entryId: string, expectedVersion: number, input: CardEntryInput): Promise<CardWrite>;
  /** delete_card_entry (exclusão lógica; a compra inteira). Ordem: repetição; trava; lancamento_automatico; versão; fatura_paga. */
  deleteCardEntry(key: string, entryId: string, expectedVersion: number): Promise<CardWrite>;
  /**
   * add_card_charge: encargo informado a partir da fatura do banco; cartão arquivado também aceita. Ordem: repetição;
   * nao_encontrado; sem_permissao; CARD_CHARGE_CODE_ORDER (tipo_de_encargo_invalido, valor_invalido, valor_acima_do_limite,
   * mes_invalido); limite_de_lancamentos; fatura_paga.
   */
  addCardCharge(key: string, cardId: string, input: CardChargeInput): Promise<CardWrite>;
  /**
   * add_card_refund: estorno (crédito) numa fatura escolhida; cartão arquivado também aceita. Ordem: repetição; trava;
   * CARD_REFUND_CODE_ORDER (valor_invalido, valor_acima_do_limite, descricao_obrigatoria, descricao_longa,
   * categoria_invalida, mes_invalido); limite_de_lancamentos; fatura_paga. Crédito maior que o total da fatura vira um estorno
   * automático na seguinte, enquanto houver lançamento comum nela ou depois dela (fatura_seguinte_paga se ela já foi paga).
   */
  addCardRefund(key: string, cardId: string, input: CardRefundInput): Promise<CardWrite>;
  /**
   * pay_invoice: cria UM gasto "Fatura Nubank (outubro)" na data do pagamento e marca a conta da fatura como paga.
   * expectedVersion = versão da conta da fatura (Invoice.commitmentVersion). accountId: a conta de saída; ausente, a conta principal
   * do contexto (D-043, A9). Ordem: repetição; nao_encontrado; sem_permissao; mes_invalido; nao_encontrado (a fatura não tem
   * conta); versao_desatualizada; compromisso_quitado; fatura_aberta (só se paga depois que a fatura fecha: hoje até o dia do
   * fechamento, ou fatura futura, é recusado, sem gravar nada; o texto com a data é
   * `cardErrorText('fatura_aberta', { closingOn })`); valor_invalido; valor_acima_da_fatura; data_invalida (inválida, ou
   * antes do menor entre 1 ano atrás e o início do período da fatura, para pagar uma fatura antiga na data real); data_futura;
   * conta_invalida; fatura_seguinte_paga (pagamento parcial com a fatura seguinte já paga). A data do pagamento pode ser
   * anterior ao fechamento (quem pagou antes informa o dia em que pagou).
   * Pagamento parcial: a diferença vira o lançamento "saldo anterior" na fatura do mês seguinte (entry). O gasto não tem categoria.
   */
  payInvoice(
    key: string,
    cardId: string,
    month: IsoMonth,
    expectedVersion: number,
    amountCents: Cents,
    paidOn: IsoDate,
    accountId?: string | null,
  ): Promise<InvoicePaymentWrite>;
  /**
   * undo_invoice_payment: apaga o gasto, reabre a conta e apaga o saldo anterior criado. Ordem: repetição; nao_encontrado;
   * sem_permissao; mes_invalido; nao_encontrado (sem conta); versao_desatualizada; compromisso_aberto (a conta não está paga);
   * fatura_seguinte_paga (há saldo anterior e a fatura seguinte já foi paga).
   */
  undoInvoicePayment(key: string, cardId: string, month: IsoMonth, expectedVersion: number, keepRecord?: boolean): Promise<InvoicePaymentWrite>;
  /**
   * D-107 (pay_invoice com p_record_id): o gasto que já existe vira o pagamento da fatura (fechada), com o valor, a data e a conta dele,
   * pelas mesmas regras de payInvoice (inclusive o pagamento parcial, que leva o restante à fatura seguinte). O gasto guarda a descrição
   * e a categoria dele. Recusa também registro_invalido (outro contexto, recebimento ou gasto com nota fiscal), registro_ja_ligado e
   * versao_desatualizada (o gasto mudou). undoInvoicePayment com keepRecord desliga mantendo o gasto.
   */
  linkRecordToInvoice(key: string, cardId: string, month: IsoMonth, expectedVersion: number, record: LinkableRecord): Promise<InvoicePaymentWrite>;
  // Importar extrato ou fatura (D-048, Ciclo I1). O arquivo é lido no aparelho (packages/core/src/importar); aqui chegam só as
  // linhas confirmadas, em lotes de até 500, e o resumo SHA-256 de cada uma (importKey). Nada do arquivo é guardado.

  /**
   * import_records: cria em lote gastos e recebimentos de uma conta (destination 'conta', targetId = conta ativa) ou compras à vista e
   * estornos de um cartão (destination 'cartao', targetId = cartão ativo), tudo ou nada, de 1 a 500 itens. Item cuja importKey já
   * existe viva no contexto é pulado (sem validar). Os demais seguem as regras de createRecord (conta) ou de addCardPurchase com 1
   * parcela e addCardRefund (cartão: o estorno cai na fatura da data); a recusa traz a posição do item (detalhe "item=N").
   * Ordem: repetição (chave_reutilizada se o conteúdo muda); destino_invalido; itens_invalidos; sem_permissao; conta_invalida ou
   * nao_encontrado e cartao_arquivado; por item: itens_invalidos, chave_de_importacao_invalida, pulo, tipo_invalido, valor_invalido,
   * valor_acima_do_limite, descricao_obrigatoria, descricao_longa, categoria_invalida, data_invalida, data_futura (compra: também
   * data_invalida além de 48 meses; estorno: mes_invalido), limite_de_lancamentos, fatura_paga. Gasto da conta entra em Pago na data
   * dele (D-021); compra no cartão entra na fatura e só vira gasto no pagamento da fatura (D-037).
   */
  importRecords(key: string, contextId: string, destination: ImportDestination, targetId: string, items: readonly ImportItem[]): Promise<ImportResult>;
  /** Quais das chaves dadas o contexto já tem em linhas importadas vivas (import_items): para a marca "Já anotado" antes de importar. */
  findImportedKeys(contextId: string, keys: readonly string[]): Promise<string[]>;
  /** Reconciliação da importação: a operação com esta chave já foi concluída? */
  findImportOperation(key: string): Promise<{ targetId: string; result: ImportResult } | null>;

  /** Reconciliação de cartões: a operação com esta chave já foi concluída? entryId só nas ações de lançamento. */
  findCardOperation(key: string): Promise<{
    action: CardAction;
    cardId: string;
    entryId: string | null;
    commitmentId: string | null;
    recordId: string | null;
  } | null>;

  // Família (D-055, Ciclo L). Regras e textos em family.ts, iguais aos da migração 0013 (as nove funções). Toda escrita leva uma
  // chave de idempotência (o mesmo espaço das outras operações da pessoa): repetir a mesma chave devolve o mesmo resultado;
  // outro conteúdo com a mesma chave é chave_reutilizada. Nenhuma conta como anotação na atividade (D-030). No MemoryRepository,
  // vínculos, convites e papéis são compartilhados entre repositórios por um MemoryFamilyHub; o que cada pessoa anota na Família
  // fica no repositório dela.

  /** A Família ativa da pessoa (inclusive as pessoas, com o primeiro nome, e, para o titular, os convites válidos), ou null. */
  getFamily(): Promise<FamilyOverview | null>;
  /**
   * create_family. Quem cria vira titular (ler, anotar e editar de outras pessoas) e a Família nasce com a "Conta principal". Ordem:
   * repetição; sem_permissao (sem espaço pessoal); nome_da_familia_invalido (1 a 60 caracteres); ja_em_familia.
   */
  createFamily(key: string, name: string): Promise<FamilyJoin>;
  /**
   * create_family_invite. Só o titular. Ordem: repetição; nao_encontrado (Família que não lê); contexto_invalido (o Pessoal);
   * sem_permissao; papel_invalido; familia_cheia (pessoas ativas mais convites válidos já somam 6). O código aparece uma única
   * vez; repetir a chave devolve o convite com code null.
   */
  createFamilyInvite(key: string, contextId: string, role: InviteRole): Promise<FamilyInviteWrite>;
  /** cancel_family_invite. Só o titular. Convite já usado: convite_ja_usado; já cancelado ou vencido: segue cancelado, sem erro. */
  cancelFamilyInvite(key: string, inviteId: string): Promise<FamilyInvite>;
  /**
   * preview_family_invite (só leitura): o nome da Família, o primeiro nome de quem convidou, o papel e a validade. Convite
   * malformado, que não existe, usado, cancelado ou vencido: sempre convite_invalido, sem revelar qual caso.
   */
  previewFamilyInvite(code: string): Promise<FamilyInvitePreview>;
  /**
   * accept_family_invite. Confere tudo de novo: convite_invalido, ja_em_familia (inclui esta mesma Família) e familia_cheia. Uso
   * único. Nunca copia nem mostra o Pessoal de ninguém.
   */
  acceptFamilyInvite(key: string, code: string): Promise<FamilyJoin>;
  /** leave_family. Membro ou leitor sai; o titular recebe titular_nao_sai. Os convites que a pessoa criou são cancelados. */
  leaveFamily(key: string, contextId: string): Promise<void>;
  /** remove_family_member. Só o titular, nunca sobre si (nao_sobre_si). A pessoa precisa estar ativa (nao_encontrado). */
  removeFamilyMember(key: string, contextId: string, personId: string): Promise<void>;
  /** set_member_role. Só o titular, nunca sobre si. 'membro' lê e anota; 'leitor' só lê. */
  setMemberRole(key: string, contextId: string, personId: string, role: InviteRole): Promise<void>;
  /** transfer_family_ownership. Só o titular, para uma pessoa ativa; quem era titular vira membro. */
  transferFamilyOwnership(key: string, contextId: string, personId: string): Promise<void>;
  /** end_family. Só o titular e só sem outra pessoa ativa (familia_com_membros). Os dados ficam guardados, sem leitura por ninguém. */
  endFamily(key: string, contextId: string): Promise<void>;

  // Espaço Negócio (D-113). Regras e textos em business.ts, iguais aos da migração 0042. Toda escrita leva uma chave de idempotência (o
  // mesmo espaço das outras operações): repetir a mesma chave devolve o mesmo resultado; outro conteúdo com a mesma chave é
  // chave_reutilizada. Criar, renomear e encerrar não contam como anotação na atividade.

  /**
   * O negócio ativo da pessoa (o primeiro, por criação), ou null, com o papel dela (D-120). Só quem é titular ou tem vínculo lê. Um
   * negócio por pessoa por vez: o próprio ou o de outra pessoa. Os negócios que a pessoa acompanha como Contabilidade (D-123) NÃO contam:
   * o negócio dela é o primeiro em que ela não é da Contabilidade (no banco sem a coluna accountant, todos os vínculos contam).
   */
  getBusiness(): Promise<BusinessContext | null>;
  /**
   * create_business. Quem cria vira titular e o negócio nasce com a "Conta do negócio". Ordem: repetição; sem_permissao (sem espaço
   * pessoal); nome_do_negocio_invalido (1 a 60 caracteres); ja_tem_negocio (um negócio ativo por pessoa, o próprio ou o de outra pessoa).
   */
  createBusiness(key: string, name: string): Promise<BusinessContext>;
  /** rename_business. Só o titular. Ordem: repetição; nao_encontrado; contexto_invalido; sem_permissao; nome_do_negocio_invalido. */
  renameBusiness(key: string, contextId: string, name: string): Promise<BusinessContext>;
  /**
   * end_business. Só o titular e só sem outra pessoa ativa (negocio_com_membros). Desliga as retiradas (os recebimentos do Pessoal ficam,
   * como recebimentos comuns), revoga o vínculo, cancela os convites pendentes (0043) e marca o fim; os dados ficam guardados, sem leitura,
   * até a limpeza dos 6 meses.
   */
  endBusiness(key: string, contextId: string): Promise<void>;
  /**
   * create_business_withdrawal. O gasto "Retirada para o Pessoal" no negócio e o recebimento "Retirada do negócio" no Pessoal da pessoa,
   * com o mesmo valor e a mesma data, ligados. Ordem: repetição; nao_encontrado; contexto_invalido (não é negócio); sem_permissao; as
   * regras de createRecord nos dois lados (valor, descrição, data, conta ativa de cada espaço).
   */
  createBusinessWithdrawal(key: string, businessContextId: string, input: BusinessWithdrawalInput): Promise<BusinessWithdrawal>;
  /**
   * delete_business_withdrawal. Pelo lançamento de qualquer um dos lados, os dois saem juntos. Ordem: repetição; o lançamento
   * (nao_encontrado, sem_permissao); nao_e_retirada; versao_desatualizada.
   */
  deleteBusinessWithdrawal(key: string, recordId: string, expectedVersion: number): Promise<BusinessWithdrawal>;
  /**
   * create_business_contribution (D-121, migração 0044): trazer dinheiro do Pessoal, o inverso da retirada. A entrada "Dinheiro do Pessoal"
   * no negócio e o gasto "Dinheiro para o negócio" no Pessoal da pessoa, com o mesmo valor e a mesma data, ligados. Descrição: a da pessoa
   * nos dois lados, ou "Dinheiro do Pessoal" e "Dinheiro para <negócio>". As mesmas recusas da retirada. Excluir: deleteBusinessWithdrawal
   * (o lado do negócio é o que está no espaço negócio).
   */
  createBusinessContribution(key: string, businessContextId: string, input: BusinessContributionInput): Promise<BusinessContribution>;
  /**
   * set_business_profile (D-121, migração 0044): o tipo do negócio, ou null ("Prefiro não dizer"). Só quem administra. Ordem: repetição;
   * nao_encontrado; contexto_invalido; sem_permissao; perfil_invalido; assinatura_necessaria. Não conta como anotação. Devolve o negócio.
   */
  setBusinessProfile(key: string, contextId: string, profile: BusinessProfile | null): Promise<BusinessContext>;
  /**
   * move_record. O lançamento comum é gravado de novo no outro espaço (o Pessoal da pessoa ou o negócio dela), com a categoria e a conta
   * escolhidas, e o original sai, juntos. Ordem: repetição; o lançamento (nao_encontrado, sem_permissao); versao_desatualizada;
   * lancamento_ligado; contexto_invalido; sem_permissao; as regras de createRecord no destino. Devolve o lançamento novo.
   */
  moveRecord(key: string, recordId: string, expectedVersion: number, targetContextId: string, accountId: string, category: string | null): Promise<FinancialRecord>;

  // A receber do negócio (D-122). Regras e textos em business-receivables.ts, iguais aos da migração 0045. Toda escrita leva uma chave de
  // idempotência (o mesmo espaço das outras operações): repetir a mesma chave devolve o mesmo resultado; outro conteúdo com a mesma chave é
  // chave_reutilizada. O "a receber" não entra em total nenhum: o dinheiro entra quando é recebido (uma entrada comum, ligada).

  /**
   * Os "a receber" do negócio que a pessoa lê: todos os em aberto e os RECEIVED_READ_LIMIT recebidos mudados por último, cada recebido com a
   * entrada viva que o recebeu (valor, data e conta). Sem leitura do contexto, nada.
   */
  listReceivables(contextId: string): Promise<Receivable[]>;
  /** Um "a receber" vivo, com a entrada que o recebeu (se recebido), ou null. */
  getReceivable(id: string): Promise<Receivable | null>;
  /**
   * create_receivable. Ordem: repetição; nao_encontrado (sem leitura); contexto_invalido (não é negócio); sem_permissao (quem só vê); os
   * campos (tipo_invalido, descricao_invalida, valor_invalido, data_invalida, categoria_invalida, nome_invalido); assinatura_necessaria.
   */
  createReceivable(key: string, contextId: string, input: ReceivableInput): Promise<Receivable>;
  /**
   * update_receivable. Só em aberto (ja_recebido) e só quem anotou ou quem administra (sem_permissao). Ordem: repetição; o "a receber"
   * (nao_encontrado, sem_permissao); versao_desatualizada (detalhe "versao_atual=N"); ja_recebido; os campos.
   */
  updateReceivable(key: string, id: string, expectedVersion: number, input: ReceivableInput): Promise<Receivable>;
  /** delete_receivable: exclusão lógica, só em aberto e só de quem anotou ou de quem administra. A mesma ordem de update. */
  deleteReceivable(key: string, id: string, expectedVersion: number): Promise<Receivable>;
  /**
   * receive_receivable: grava a entrada comum no negócio (a descrição e a categoria do "a receber", o valor e a data confirmados, na conta
   * escolhida), ligada a ele, que passa a "recebido". Qualquer pessoa com escrita no negócio recebe. Ordem: repetição; o "a receber"
   * (nao_encontrado, sem_permissao); versao_desatualizada; ja_recebido; as regras de createRecord (conta, valor, data). Desfazer: excluir
   * a entrada (deleteRecord), que devolve o "a receber" para "aberto".
   */
  receiveReceivable(key: string, id: string, expectedVersion: number, input: ReceiveInput): Promise<ReceivableReceiveWrite>;

  // Negócio compartilhado (D-116, Clarevo Plus; D-120: pronto e desligado). Regras e textos em business-people.ts, iguais aos da migração
  // 0043. Toda escrita leva uma chave de idempotência (o mesmo espaço das outras operações): repetir a mesma chave devolve o mesmo
  // resultado; outro conteúdo com a mesma chave é chave_reutilizada. Nenhuma conta como anotação na atividade. Compatibilidade: com o Plus
  // fechado, o app não depende da migração 0043 (o banco de produção pode ainda não tê-la).

  /** plus_status: o Plus está aberto? Qualquer falha (a função ainda não existe, sem conexão) conta como fechado. */
  getPlusStatus(): Promise<PlusStatus>;
  /**
   * As pessoas do negócio: o papel de quem consulta (o próprio vínculo), as pessoas pela visão business_member_items (ativas, quem
   * administra no topo, e as que saíram, só o primeiro nome) e, para quem administra, os convites ainda válidos. Só lê a visão e os
   * convites com o Plus aberto ou para quem não administra; senão, devolve só a própria pessoa, administrando, sem convites.
   */
  getBusinessPeople(contextId: string): Promise<BusinessPeople>;
  /**
   * create_business_invite. Ordem: repetição; nao_encontrado; contexto_invalido; sem_permissao (não administra); plus_indisponivel;
   * papel_invalido; negocio_cheio (pessoas ativas mais convites válidos já somam 6, sem contar a Contabilidade) ou, para 'contabilidade'
   * (D-123), contabilidade_cheia (3 acessos de Contabilidade, contando os convites válidos); assinatura_necessaria. O código aparece uma
   * única vez; repetir a chave devolve o convite com code null.
   */
  createBusinessInvite(key: string, contextId: string, role: BusinessInviteRole): Promise<BusinessInviteWrite>;
  /** cancel_business_invite. Só quem administra. Convite já usado: convite_ja_usado; já cancelado ou vencido: segue cancelado, sem erro. */
  cancelBusinessInvite(key: string, inviteId: string): Promise<BusinessInvite>;
  /**
   * preview_business_invite (só leitura): o nome do negócio, o primeiro nome de quem convidou, o papel e a validade. Convite malformado,
   * que não existe, usado, cancelado, vencido ou de negócio encerrado: sempre convite_invalido.
   */
  previewBusinessInvite(code: string): Promise<BusinessInvitePreview>;
  /**
   * accept_business_invite. Ordem: repetição; sem_permissao (sem espaço Pessoal); convite_invalido; ja_no_negocio (já está neste negócio,
   * com qualquer papel); ja_tem_negocio (já participa de outro negócio, próprio ou de outra pessoa); negocio_cheio. Com o papel
   * 'contabilidade' (D-123), sem ja_tem_negocio nem negocio_cheio, e contabilidade_cheia com 3 acessos ativos. Uso único.
   */
  acceptBusinessInvite(key: string, code: string): Promise<BusinessJoin>;
  /** leave_business. Quem anota ou só vê sai e as retiradas dela deixam de ser ligadas; quem administra recebe titular_nao_sai. */
  leaveBusiness(key: string, contextId: string): Promise<void>;
  /** remove_business_member. Só quem administra, nunca sobre si (nao_sobre_si); a pessoa precisa estar ativa (nao_encontrado). */
  removeBusinessMember(key: string, contextId: string, personId: string): Promise<void>;
  /**
   * set_business_member_role. Só quem administra, nunca sobre si. 'membro' lê e anota; 'leitor' só lê. A Contabilidade não muda de papel
   * (papel_invalido, D-123).
   */
  setBusinessMemberRole(key: string, contextId: string, personId: string, role: BusinessMemberRole): Promise<void>;
  /**
   * transfer_business_admin (D-123, migração 0046). Só quem administra. Ordem: chave_reutilizada; nao_encontrado (negócio que a pessoa não
   * lê, ou alvo sem vínculo ativo); contexto_invalido; sem_permissao; nao_sobre_si; papel_invalido (alvo da Contabilidade). Quem
   * administrava passa a "Anota e vê"; o alvo passa a administrar. Os convites válidos continuam. Não depende do Plus aberto.
   */
  transferBusinessAdmin(key: string, contextId: string, personId: string): Promise<void>;
  /**
   * set_business_partnership (D-123, migração 0046): o negócio é uma sociedade? true, false ou null (limpa). Só quem administra. Ordem:
   * repetição; nao_encontrado; contexto_invalido; sem_permissao; plus_indisponivel (Plus fechado); assinatura_necessaria. Não muda
   * permissão nenhuma nem conta como anotação. Devolve o negócio.
   */
  setBusinessPartnership(key: string, contextId: string, partnership: boolean | null): Promise<BusinessContext>;
  /**
   * my_accounting_businesses (D-123, só leitura): os negócios ativos que a pessoa acompanha como Contabilidade, por nome, com o primeiro
   * nome de quem administra e desde quando. A função ausente (banco sem a 0046) devolve a lista vazia.
   */
  listAccountingBusinesses(): Promise<AccountingBusiness[]>;

  // Excluir minha conta (D-058, Ciclo P). Regras e textos em deletion.ts, iguais aos da migração 0015 (delete_my_account).

  /**
   * delete_my_account. A confirmação precisa ser exatamente DELETE_CONFIRMATION_WORD ("EXCLUIR"). Apaga de verdade o Pessoal inteiro,
   * encerra e apaga a Família de quem é titular sozinha ou sozinho, tira quem é membro ou leitor da Família (o que anotou continua,
   * como "Pessoa que saiu"), encerra a licença ativa e apaga os direitos ao plano, as operações e a atividade. Ordem: sessão;
   * chave_invalida; confirmacao_invalida; chave_reutilizada; transferir_antes (titular com outras pessoas ativas). Repetir depois de
   * excluída responde sem erro e sem efeito. Depois dela a conta não existe mais: o app sai da sessão.
   */
  deleteMyAccount(confirmation: string, key: string): Promise<void>;

  // Empresas (D-056, Ciclo M). Regras e textos em company.ts, iguais aos da migração 0014 (as sete funções, a visão my_benefit e a
  // leitura de licenças do RH). Toda escrita leva uma chave de idempotência (o mesmo espaço das outras operações da pessoa): repetir
  // a mesma chave devolve o mesmo resultado; outro conteúdo com a mesma chave é chave_reutilizada. Nenhuma conta como anotação na
  // atividade (D-030). A empresa nunca lê finanças: nada aqui toca registros, contas, metas, cartões nem a Família. No
  // MemoryRepository, organizações, licenças e direitos são compartilhados entre repositórios por um MemoryCompanyHub.

  /**
   * As organizações que a pessoa administra, com os contratos e as licenças de cada uma (sem a pessoa que aceitou nem o resumo do
   * código). Quem não administra nenhuma recebe uma lista vazia.
   */
  listAdministeredCompanies(): Promise<CompanyOverview[]>;
  /** organization_usage: só quem administra (nao_encontrado). Só contagens de licenças (vagas, convidadas, ativas e encerradas), nunca acesso ao app. */
  getCompanyUsage(organizationId: string): Promise<CompanyUsage>;
  /**
   * invite_licenses. Só quem administra o contrato. Normaliza os e-mails e tira os repetidos. Ordem: repetição; nao_encontrado;
   * itens_invalidos (de 1 a 500); email_invalido (detalhe item=N); contrato_nao_vigente; vagas_insuficientes (detalhe disponiveis=N).
   * Tudo ou nada. E-mail que já tem licença aberta volta como ja_convidado, sem novo código; os códigos aparecem uma única vez.
   */
  inviteLicenses(key: string, contractId: string, emails: readonly string[]): Promise<LicenseInviteWrite>;
  /** renew_license_invite. Só licença convidada (licenca_nao_convidada), contrato em vigor. O link anterior deixa de valer. */
  renewLicenseInvite(key: string, licenseId: string): Promise<LicenseRenewWrite>;
  /** cancel_license_invite. Só convite (licenca_nao_convidada); a linha fica encerrada com cancelledAt e a vaga volta. */
  cancelLicenseInvite(key: string, licenseId: string): Promise<License>;
  /** end_license. Só licença ativa (licenca_nao_ativa); o acesso pleno vale mais 30 dias e nada é apagado. */
  endLicense(key: string, licenseId: string): Promise<License>;
  /**
   * preview_license_invite (só leitura): o nome da organização e o plano. Convite malformado, que não existe, usado, cancelado,
   * trocado por um link novo, de contrato fora da vigência ou de outro e-mail: sempre convite_invalido, sem revelar qual caso.
   */
  previewLicenseInvite(code: string): Promise<BenefitPreview>;
  /**
   * accept_license. Ordem: repetição; sem_permissao (sem espaço pessoal); convite_invalido; ja_tem_licenca (uma ativa por pessoa).
   * Uso único. Cria o direito ao plano de origem benefício. Nunca dá à empresa acesso a nada da pessoa.
   */
  acceptLicense(key: string, code: string): Promise<Benefit>;
  /** O benefício que a própria pessoa recebe (my_benefit): a licença ativa, ou a encerrada mais recente; null se nunca teve. */
  getMyBenefit(): Promise<Benefit | null>;

  // Assinatura paga (D-083, migração 0023). O banco decide e trava a escrita (assinatura_necessaria); o app só lê, para as telas.

  /** my_access: a situação do acesso da própria pessoa (assinatura, benefício, cortesia, Família, antes do início, teste ou só leitura). */
  getMyAccess(): Promise<Access>;
  /**
   * my_account_marks (migrações 0034 e 0041): os marcos "já fez alguma vez" da própria pessoa (os 18 do dia a dia e os 6 de investimentos
   * e reserva; os alcançados ficam guardados), de onde sai o nível da conta (D-095, D-111). Não começa a contar o tempo sem anotar.
   */
  getAccountMarks(): Promise<AccountMarks>;
  /**
   * my_account_marks(true) (migração 0041, D-111): os marcos e o tempo sem anotar (`idleSince`, `lastNoteOn`), de onde sai o nível mostrado.
   * A primeira leitura começa a contagem da pessoa (quem já estava parado quando a regra chegou tem os 60 dias inteiros). Com o banco sem a
   * migração, só os marcos (o nível não desce).
   */
  getAccountLevel(): Promise<AccountLevelState>;

  // Assinatura na web pelo Asaas (D-084), pela função do servidor "assinatura-web" com a sessão da pessoa. Só na web.

  /**
   * "assinar": cria o Checkout do Asaas e devolve o link da página de pagamento, ou por que não (já assinante, sem necessidade...). `period`:
   * mensal (o padrão) ou anual (D-127).
   */
  startWebSubscription(plan: PlanKind, period?: BillingPeriod): Promise<WebSubscriptionStart>;
  /** "cancelar": remove no Asaas a assinatura ativa feita na web; o período já pago continua valendo. */
  cancelWebSubscription(): Promise<WebSubscriptionCancel>;
  /**
   * "pix": cria o Checkout do Asaas de um mês (ou, no anual, de um ano, D-127) com Pix (D-093, caminho B) e devolve o link, ou por que não
   * (período já pago, já assinante...).
   */
  startPixPayment(plan: PlanKind, period?: BillingPeriod): Promise<WebSubscriptionStart>;
  /** "situacao": se a assinatura no cartão ainda está ativa no Asaas (e quando renova) ou foi cancelada; null quando não deu para saber. */
  getWebSubscriptionStatus(): Promise<WebSubscriptionStatus | null>;
  /**
   * O próprio direito pela web (`plan_entitlements`, provedor "web", lido com a RLS: só as linhas da pessoa), sem chamar o Asaas (D-129):
   * para saber se há assinatura no cartão (paga ou marcada para o fim do teste) antes de perguntar ao Asaas e antes de excluir a conta.
   */
  getOwnWebEntitlements(): Promise<OwnWebEntitlement[]>;
  /**
   * "desistencia" (D-131, item F): se há compra pela web no prazo de 7 dias (o valor, o último dia e o acesso que fica depois), ou se o pedido já
   * foi recebido; null quando não deu para saber (desistência fechada, falha). Só leitura.
   */
  getWebWithdrawal(): Promise<WebWithdrawalState | null>;
  /** "desistir" (D-131, item F): grava o pedido, cancela a assinatura do cartão e pede a devolução integral ao Asaas; idempotente. */
  requestWebWithdrawal(): Promise<WebWithdrawalResult>;

  // Assinatura pelas lojas (D-090), pela função do servidor "assinatura-lojas" com a sessão da pessoa. Só no app do iPhone e do Android.

  /** "sincronizar": depois de uma compra ou de "Restaurar compras", consulta o RevenueCat e atualiza o direito da pessoa no banco. */
  syncStoreSubscription(): Promise<StoreSync>;
  /**
   * "esquecer": antes de excluir a conta, apaga a pessoa no RevenueCat, se ela já teve assinatura por alguma loja ou usou a loja neste
   * aparelho (`usedHere`) e a assinatura da loja já não vale. Em qualquer plataforma.
   */
  forgetStoreCustomer(usedHere: boolean): Promise<StoreForget>;

  // Aceite dos termos e da política (A1, migração 0024).

  /** my_legal_acceptance: a versão mais nova que existe (`current`) e a última que a pessoa aceitou. */
  getLegalAcceptance(): Promise<LegalAcceptance>;
  /** my_photo (0038): a versão e a foto do perfil de quem está na sessão (foto null sem foto; versão 0 sem linha). Só a própria pessoa. */
  getMyPhoto(): Promise<ProfilePhotoRead>;
  /**
   * set_my_photo (0038): base64 põe ou troca a foto; null remove (a versão segue subindo). A versão que o app leu (0 sem foto). Ordem: nao_encontrado (conta
   * excluída); foto_invalida (não é JPEG, PNG nem WebP); foto_grande (mais de 150 KB); versao_desatualizada (detalhe "versao_atual=N").
   * Não passa por operação: repetir depois de uma falha de rede devolve versao_desatualizada, e o app lê de novo.
   */
  setMyPhoto(base64: string | null, expectedVersion: number): Promise<ProfilePhotoState>;
  /**
   * accept_legal_terms: aceita uma versão que existe (de 1 até a mais nova, 0055; o app manda `legalGateVersion`). Idempotente pela chave;
   * versao_invalida fora disso; sem_permissao sem o Pessoal.
   * Vale mesmo em só leitura e não conta como anotação.
   */
  acceptLegalTerms(key: string, version: number): Promise<LegalAcceptance>;

  // Registro de acesso do Marco Civil (A5, D-138, migração 0052).

  /**
   * log_app_access: registra o acesso de quem está na sessão (a conta, o IP lido pelo banco no cabeçalho da Cloudflare e a hora), no
   * máximo uma vez por hora para cada pessoa e IP, decidido no banco. Não devolve nada: o app nunca lê o registro. Só a web chama (`access-log.tsx`), e nunca a
   * demonstração.
   */
  logAppAccess(): Promise<void>;
}

export type RepoErrorCode =
  | 'versao_desatualizada'
  | 'chave_reutilizada'
  | 'nao_encontrado'
  | 'sem_permissao'
  | 'nao_autenticado'
  | 'email_nao_confirmado'
  | 'assinatura_necessaria'
  | 'versao_invalida'
  | 'rede'
  | 'descricao_obrigatoria'
  | 'descricao_longa'
  | 'valor_invalido'
  | 'valor_acima_do_limite'
  | 'data_invalida'
  | 'data_futura'
  | 'mes_seguinte_invalido'
  | 'subcategoria_invalida'
  | 'tipo_nao_muda'
  | 'investimento_invalido'
  | 'registro_invalido'
  | 'registro_ja_ligado'
  | 'conta_invalida'
  | 'categoria_invalida'
  | 'nome_da_conta_invalido'
  | 'tipo_da_conta_invalido'
  | 'nome_da_conta_repetido'
  | 'limite_de_contas'
  | 'conta_principal'
  | 'ultima_conta_ativa'
  | 'conta_com_lancamentos'
  | 'conta_arquivada'
  | 'vencimento_fora_do_intervalo'
  | 'compromisso_quitado'
  | 'compromisso_aberto'
  | 'tipo_invalido'
  | 'natureza_invalida'
  | 'modo_de_valor_invalido'
  | 'dia_invalido'
  | 'inicio_fora_do_intervalo'
  | 'parcelas_invalidas'
  | 'parcelas_no_ano_invalidas'
  | 'parcela_inicial_invalida'
  | 'fim_invalido'
  | 'numero_fora_da_serie'
  | 'inicio_em_conta_paga'
  | 'limite_de_gastos_fixos'
  | 'serie_tem_pagamento_posterior'
  | 'serie_tem_pagamentos'
  | 'vencimento_fora_do_mes'
  | 'estimativa_invalida'
  | 'serie_inconsistente'
  | 'ocorrencia_existente'
  | 'mes_fora_da_revisao'
  | 'modo_invalido'
  | 'decisao_invalida'
  | 'mes_invalido'
  | 'mes_com_registros'
  | 'periodo_invalido'
  | 'referencia_fora_do_intervalo'
  | 'vigencia_fora_do_intervalo'
  | 'percentual_invalido'
  | 'reserva_ja_existe'
  | 'nome_da_meta_invalido'
  | 'alvo_acima_do_limite'
  | 'prazo_invalido'
  | 'meses_invalidos'
  | 'origem_invalida'
  | 'alvo_invalido'
  | 'plano_invalido'
  | 'saldo_inicial_invalido'
  | 'observacao_longa'
  | 'situacao_invalida'
  | 'meta_arquivada'
  | 'saldo_da_meta_insuficiente'
  | 'resposta_invalida'
  | 'conta_de_fatura'
  | 'pagamento_de_fatura'
  | 'fatura_paga'
  | 'fatura_aberta'
  | 'fatura_seguinte_paga'
  | 'dias_com_fatura_paga'
  | 'valor_acima_da_fatura'
  | 'lancamento_automatico'
  | 'campo_nao_se_aplica'
  | 'apelido_invalido'
  | 'final_invalido'
  | 'dia_de_fechamento_invalido'
  | 'dia_de_vencimento_invalido'
  | 'limite_invalido'
  | 'limite_de_cartoes'
  | 'limite_de_lancamentos'
  | 'cartao_arquivado'
  | 'cartao_com_lancamentos'
  | 'tipo_de_encargo_invalido'
  | 'chave_de_nota_invalida'
  | 'nota_ja_anotada'
  | 'destino_invalido'
  | 'itens_invalidos'
  | 'chave_de_importacao_invalida'
  | 'marca_invalida'
  | 'assinatura_so_gasto_fixo'
  | 'nome_da_familia_invalido'
  | 'ja_em_familia'
  | 'familia_cheia'
  | 'convite_invalido'
  | 'convite_ja_usado'
  | 'papel_invalido'
  | 'titular_nao_sai'
  | 'nao_sobre_si'
  | 'contexto_invalido'
  | 'familia_com_membros'
  | 'nome_do_negocio_invalido'
  | 'ja_tem_negocio'
  | 'negocio_com_membros'
  | 'plus_indisponivel'
  | 'negocio_cheio'
  | 'contabilidade_cheia'
  | 'ja_no_negocio'
  | 'retirada_ligada'
  | 'nao_e_retirada'
  | 'lancamento_ligado'
  | 'perfil_invalido'
  | 'ja_recebido'
  | 'recebimento_ligado'
  | 'marcas_invalidas'
  | 'descricao_invalida'
  | 'confirmacao_invalida'
  | 'transferir_antes'
  | 'email_invalido'
  | 'contrato_nao_vigente'
  | 'vagas_insuficientes'
  | 'licenca_nao_convidada'
  | 'licenca_nao_ativa'
  | 'ja_tem_licenca'
  | 'imagem_invalida'
  | 'foto_invalida'
  | 'foto_grande'
  | 'lista_invalida'
  | 'nome_invalido'
  | 'investimento_encerrado'
  | 'valor_insuficiente'
  | 'limite_de_investimentos'
  | 'tipo_rendimento_invalido'
  | 'meta_invalida'
  | 'subtipo_invalido'
  | 'instituicao_invalida'
  | 'rendimento_invalido'
  | 'taxa_invalida'
  | 'vencimento_invalido'
  | 'liquidez_invalida'
  | 'origem_invalida'
  | 'quantidade_invalida'
  | 'cnpj_invalido'
  | 'taxa_condicional_invalida'
  | 'condicao_invalida'
  | 'descricao_investimento_invalida'
  | 'situacao_invalida'
  | 'observacao_invalida'
  | 'indices_indisponiveis'
  | 'precos_indisponiveis'
  | 'desconhecido';

export class RepoError extends Error {
  constructor(
    readonly code: RepoErrorCode,
    message?: string,
    /**
     * Detalhe do banco, quando houver (saldo_da_meta_insuficiente: o primeiro dia negativo, AAAA-MM-DD; versao_desatualizada:
     * "versao_atual=N"; nota_ja_anotada: "registro=<id>" ou "compra=<id>"; vagas_insuficientes: "disponiveis=N"; email_invalido:
     * "item=N").
     */
    readonly detail?: string,
  ) {
    super(message ?? code);
    this.name = 'RepoError';
  }
}

export function isRepoError(e: unknown, code?: RepoErrorCode): e is RepoError {
  return e instanceof RepoError && (code === undefined || e.code === code);
}

let counter = 0;
/** Chave de idempotência por operação (uma por tentativa de salvar um conteúdo). */
export function newOperationKey(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `op-${Date.now().toString(36)}-${(counter++).toString(36)}-${rand}`;
}
