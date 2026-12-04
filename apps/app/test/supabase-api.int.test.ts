/// <reference types="node" />
/**
 * Teste de integração: o repositório do app falando com o banco real através de uma API
 * compatível com a do Supabase (PostgREST), com tokens de pessoas diferentes.
 * Executado por `npm run test:api` (ver supabase/tests/run_api.sh). Pessoas FICTÍCIAS.
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';

import {
  BUDGET_CATEGORIES,
  LEGAL_LATEST_VERSION,
  LEGAL_VERSION,
  DEFAULT_SEARCH,
  MemoryRepository,
  NO_CATEGORY_LABEL,
  RepoError,
  SEARCH_LIMIT,
  buildReview,
  importKey,
  lastSubscriptionReview,
  subscriptionReminderDue,
  subscriptionRows,
  subscriptionTotals,
  addMonths,
  affectedByDelete,
  affectedByEditFrom,
  affectedByEnd,
  affectedByYear,
  DELETE_CONFIRMATION_WORD,
  DELETE_ERROR_CODES,
  FAMILY_DEPARTED_NAME,
  FAMILY_MAX_PEOPLE,
  FAMILY_NEUTRAL_NAME,
  FAMILY_TEXT,
  INVITE_CODE_PATTERN,
  LICENSE_BATCH_MAX,
  LICENSE_CODE_PATTERN,
  isValidEmail,
  licenseCodeHash,
  licenseLink,
  normalizeEmail,
  authorLabel,
  inviteCodeHash,
  inviteLink,
  seatsLeft,
  annualCommitmentIds,
  annualYearSummary,
  budgetCaption,
  budgetCrossing,
  buildEvolutionView,
  buildReturnReview,
  centsToInput,
  incomeAverage,
  incomeAverageTexts,
  loadIncomeAverage,
  validateIncomeReferenceDraft,
  monthCheckPlan,
  cardErrorText,
  cardLimitUsed,
  categoryBreakdown,
  compareNewestPurchase,
  compareNewestRecord,
  committedGoalLines,
  coverageTenths,
  emergencyTarget,
  limitFor,
  limitStatus,
  emptyMonthCaption,
  exampleReceiptQr,
  essentialMonthly,
  firstNegativeDay,
  formatPermille,
  goalComposition,
  goalPlan,
  goalProgress,
  goalSaved,
  groupAnnualLater,
  installmentProgress,
  isSavingsStepDone,
  lastClosedMonth,
  lastIncomeReferenceChange,
  loadInvoices,
  loadInvoicesOfRecords,
  loadReturnReview,
  lastNumberFromEndYear,
  mergeOccurrences,
  minimumReserveInput,
  missingMonths,
  monthOf,
  monthRange,
  monthReachedWithPlan,
  monthlyNeeded,
  monthsOverview,
  negativeDayFromDetail,
  newOperationKey,
  occurrenceLabel,
  occurrencesToMaterialize,
  organizeGoals,
  paidInvoiceMonths,
  purchasePreview,
  paymentsForecast,
  plannedForGoals,
  projectCommitted,
  purchaseFirstInvoiceMonth,
  purchaseMatchesFilter,
  readMonthBudget,
  readReceiptCode,
  recordMatchesFilter,
  returnBannerText,
  returnWindow,
  reviewDecision,
  reviewExpectedVersion,
  savedInMonth,
  savingsAnswerError,
  savingsAskAgainOn,
  savingsCardState,
  savingsPlan,
  savingsReserveInput,
  searchFilterOf,
  searchResultPurchases,
  searchResultRecords,
  searchTerms,
  seriesGapsInRange,
  seriesInputError,
  seriesPreview,
  shouldAskSavings,
  suggestReference,
  suggestedAnnualReference,
  summarizeBudget,
  summarizeCommitted,
  summarizeMonth,
  summarizePurchases,
  summarizeSearch,
  summarizeToPay,
  updateSavedValue,
  upcomingCommittedMonths,
  weeklySavingsToMonthly,
  wholeYearPayment,
  type AccountKind,
  type Benefit,
  type FamilyInvite,
  type License,
  type FamilyOverview,
  type AffectedRef,
  type AmountMode,
  type Card,
  type CardEntry,
  type CardInput,
  type CategoryBudget,
  type Cents,
  type Commitment,
  type CommitmentInput,
  type CommitmentLimit,
  type CommitmentSeries,
  type CommittedSummary,
  type FinancialAccount,
  type FinancialRecord,
  type Goal,
  type GoalInput,
  type GoalMovementInput,
  type GoalMovementKind,
  type GoalStatus,
  type ImportItem,
  type ImportParse,
  type IncomeReference,
  type IsoDate,
  type IsoMonth,
  type MonthBudgetRead,
  type NewGoalInput,
  type OccurrenceMode,
  type PaymentInput,
  type PlannedOccurrence,
  type RecordInput,
  type RecordSearchFilter,
  type RecordKind,
  type ReturnDecision,
  type ReturnReview,
  type ReviewRow,
  type SavingsAnswer,
  type SavingsCheck,
  type SearchParams,
  type SeriesEditInput,
  type SeriesInput,
  type SeriesKind,
} from '@clarevo/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { loadImportContext } from '../src/lib/import-context';
import { SupabaseRepository } from '../src/lib/supabase-repository';

const API = process.env.CLAREVO_API_URL!;
const SECRET = process.env.CLAREVO_JWT_SECRET!;
const ANA = process.env.CLAREVO_ANA!;
const BRUNO = process.env.CLAREVO_BRUNO!;
const EVA = process.env.CLAREVO_EVA!;
const CARLA = process.env.CLAREVO_CARLA!;
const DAVI = process.env.CLAREVO_DAVI!;
const FABIO = process.env.CLAREVO_FABIO!;

function jwt(payload: Record<string, unknown>) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 3600, ...payload })}`;
  return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`;
}

const ANON_KEY = () => jwt({ role: 'anon' });

/**
 * today: o "hoje" desta pessoa nas requisições (cabeçalho lido só pelo banco de teste do run_api.sh); sem ele, 07/10/2026.
 * fetchImpl: troca a rede, para simular falhas.
 */
function clientFor(personId: string | null, today?: IsoDate, fetchImpl?: typeof fetch) {
  const token = personId ? jwt({ role: 'authenticated', sub: personId }) : ANON_KEY();
  return createClient(API, ANON_KEY(), {
    accessToken: async () => token,
    global: { ...(today ? { headers: { 'x-clarevo-today': today } } : {}), ...(fetchImpl ? { fetch: fetchImpl } : {}) },
  });
}

const repoFor = (id: string, today?: IsoDate) => new SupabaseRepository(clientFor(id, today), { id });

const err = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? e.code : String(e)));

const cents = (reais: number) => Math.round(reais * 100);

/** A escrita chega ao banco, mas a resposta se perde: o app não sabe o resultado. */
const lostResponse: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  await res.arrayBuffer();
  throw new TypeError('Failed to fetch');
};

/** O que importa numa conta gerada: número, vencimento, textos, valor e marca de estimado. */
const planOf = (c: Commitment) => ({
  number: c.series!.number,
  dueOn: c.dueOn,
  description: c.description,
  category: c.category,
  amountCents: c.amountCents,
  amountIsEstimate: c.amountIsEstimate,
});
const planned = ({ month: _month, ...p }: PlannedOccurrence) => p;
const byNumber = (list: readonly Commitment[], n: number) => list.find((c) => c.series!.number === n)!;

/**
 * "Ainda a pagar" pelo core (summarizeToPay sobre listCommitments) e pelo banco (month_to_pay), no mesmo dia e pela
 * mesma pessoa; a parte estimada também é somada direto em commitment_items, com o critério de D-021(5).
 */
async function checkedToPay(person: string, ctx: string, month: IsoMonth, today: IsoDate) {
  const s = summarizeToPay(await repoFor(person, today).listCommitments(ctx, month), ctx, month, today);
  const db = clientFor(person, today);
  const { data, error } = await db.rpc('month_to_pay', { p_context_id: ctx, p_month: `${month}-01` }).single();
  expect(error).toBeNull();
  const t = data as { due_in_month_cents: number; overdue_before_cents: number; to_pay_cents: number; open_count: number };
  expect([t.to_pay_cents, t.due_in_month_cents, t.overdue_before_cents, t.open_count].map(Number)).toEqual([
    s.toPayCents,
    s.dueInMonthCents,
    s.overdueBeforeCents,
    s.items.length,
  ]);
  const { start, endExclusive } = monthRange(month);
  let estimated = db
    .from('commitment_items')
    .select('amount_cents')
    .eq('context_id', ctx)
    .eq('status', 'aberto')
    .eq('amount_is_estimate', true)
    .lt('due_on', endExclusive);
  if (monthOf(today) !== month) estimated = estimated.gte('due_on', start);
  const direct = await estimated;
  expect(direct.error).toBeNull();
  expect(s.estimatedCents).toBe(direct.data!.reduce((sum, r) => sum + Number(r.amount_cents), 0));
  return s;
}

/**
 * Gerar pela API cria exatamente o que occurrencesToMaterialize calcula para cada série do contexto, com a autoria de
 * quem criou a série; gerar de novo não cria nada. Devolve o que foi criado, na ordem das séries.
 */
async function checkedSync(person: string, ctx: string, today: IsoDate) {
  const repo = repoFor(person, today);
  const expected = new Map<string, ReturnType<typeof planned>[]>();
  for (const s of await repo.listSeries(ctx)) {
    expected.set(s.id, occurrencesToMaterialize(s, await repo.listSeriesOccurrences(s.id), today).map(planned));
  }
  const all = [...expected.values()].flat();
  expect(await repo.syncSeriesOccurrences(ctx)).toEqual({
    created: all.length,
    createdOverdue: all.filter((p) => p.dueOn < today).length,
  });
  for (const [id, plan] of expected) {
    const series = (await repo.getSeries(id))!;
    const live = await repo.listSeriesOccurrences(id);
    for (const p of plan) {
      const c = byNumber(live, p.number);
      expect(planOf(c)).toEqual(p);
      expect(c).toMatchObject({ status: 'aberto', payment: null, version: 1, seriesOverride: false, createdBy: series.createdBy });
    }
    expect(occurrencesToMaterialize(series, live, today)).toEqual([]);
  }
  expect(await repo.syncSeriesOccurrences(ctx)).toEqual({ created: 0, createdOverdue: 0 });
  return all;
}

describe('API real: espaço pessoal, registros e permissões', () => {
  const ana = repoFor(ANA);
  const bruno = repoFor(BRUNO);
  let ctx = '';
  let account = '';
  const input = (reais: number, occurredOn = '2026-10-07', description = 'Café'): RecordInput => ({
    accountId: account,
    amountCents: Math.round(reais * 100),
    occurredOn,
    description,
    category: null,
  });
  const totals = async () => {
    const s = summarizeMonth(await ana.listRecords(ctx, '2026-10'), ctx, '2026-10');
    return [s.receivedCents / 100, s.paidCents / 100, s.differenceCents / 100];
  };

  beforeAll(async () => {
    expect(await ana.getSpace()).toBeNull();
    const space = await ana.ensurePersonalSpace('Conta principal');
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    await bruno.ensurePersonalSpace('Conta do Bruno');
  });

  it('assinatura (D-083) e aceite dos termos (A1) pela API: acesso completo antes do início da cobrança; aceite só da versão vigente', async () => {
    expect(await ana.getMyAccess()).toEqual({ status: 'pre_lancamento', plan: null, until: null, canWrite: true });
    const before = await bruno.getLegalAcceptance();
    // A mais nova que o banco conhece (a 2, migração 0055); o app aceita a que pede (`LEGAL_VERSION`, pelo interruptor da Versão 2).
    expect(before).toEqual({ current: LEGAL_LATEST_VERSION, version: null, acceptedAt: null });
    expect(await err(bruno.acceptLegalTerms(newOperationKey(), LEGAL_LATEST_VERSION + 1))).toBe('versao_invalida');
    const after = await bruno.acceptLegalTerms(newOperationKey(), LEGAL_VERSION);
    expect(after.version).toBe(LEGAL_VERSION);
    expect(Number.isNaN(Date.parse(after.acceptedAt ?? ''))).toBe(false);
    expect(await bruno.getLegalAcceptance()).toEqual(after);
  });

  it('registro de acesso (A5, migração 0052) pela API: a própria pessoa registra, sem resposta e sem ler nada', async () => {
    await expect(bruno.logAppAccess()).resolves.toBeUndefined();
    await expect(bruno.logAppAccess()).resolves.toBeUndefined();
  });

  it('e-mail não confirmado não cria espaço', async () => {
    expect(await err(repoFor(EVA).ensurePersonalSpace('Conta principal'))).toBe('email_nao_confirmado');
  });

  it('primeira conta é criada uma única vez, sem dados de exemplo', async () => {
    const again = await ana.ensurePersonalSpace('Outro nome');
    expect(again.personalContextId).toBe(ctx);
    expect(again.accounts).toHaveLength(1);
    expect(again.accounts[0]!.name).toBe('Conta principal');
    expect(again.accounts[0]!.initialBalanceCents).toBeNull();
    expect(await ana.listRecords(ctx, '2026-10')).toEqual([]);
    expect(await ana.listCommitments(ctx, '2026-10')).toEqual([]);
  });

  it('sequência de aceite pela API', async () => {
    await ana.createRecord(newOperationKey(), ctx, 'receita', input(6000, '2026-10-01', 'Salário'));
    await ana.createRecord(newOperationKey(), ctx, 'despesa', input(2500, '2026-10-05', 'Aluguel'));
    await ana.createRecord(newOperationKey(), ctx, 'despesa', input(1400, '2026-10-06', 'Mercado'));
    expect(await totals()).toEqual([6000, 3900, 2100]);

    const g = await ana.createRecord(newOperationKey(), ctx, 'despesa', input(80));
    expect(await totals()).toEqual([6000, 3980, 2020]);
    const g2 = await ana.updateRecord(newOperationKey(), g.id, g.version, input(95));
    expect([g2.id, g2.version]).toEqual([g.id, g.version + 1]);
    expect(await totals()).toEqual([6000, 3995, 2005]);
    await ana.deleteRecord(newOperationKey(), g.id, g2.version);
    expect(await totals()).toEqual([6000, 3900, 2100]);

    const r = await ana.createRecord(newOperationKey(), ctx, 'receita', input(200, '2026-10-07', 'Freela'));
    expect(await totals()).toEqual([6200, 3900, 2300]);
    const r2 = await ana.updateRecord(newOperationKey(), r.id, r.version, input(250, '2026-10-07', 'Freela'));
    expect(await totals()).toEqual([6250, 3900, 2350]);
    await ana.deleteRecord(newOperationKey(), r.id, r2.version);
    expect(await totals()).toEqual([6000, 3900, 2100]);
    expect(await ana.getRecord(r.id)).toBeNull();
  });

  it('repetir a operação devolve o mesmo registro; mesma chave com outro conteúdo é recusada', async () => {
    const key = newOperationKey();
    const a = await ana.createRecord(key, ctx, 'despesa', input(10));
    const b = await ana.createRecord(key, ctx, 'despesa', input(10));
    expect(b.id).toBe(a.id);
    expect((await ana.findOperation(key))?.recordId).toBe(a.id);
    expect(await err(ana.createRecord(key, ctx, 'despesa', input(11)))).toBe('chave_reutilizada');
    await ana.deleteRecord(newOperationKey(), a.id, a.version);
  });

  it('versão antiga não sobrescreve', async () => {
    const a = await ana.createRecord(newOperationKey(), ctx, 'despesa', input(10));
    const a2 = await ana.updateRecord(newOperationKey(), a.id, a.version, input(12));
    expect(await err(ana.updateRecord(newOperationKey(), a.id, a.version, input(15)))).toBe('versao_desatualizada');
    expect((await ana.getRecord(a.id))!.amountCents).toBe(1200);
    await ana.deleteRecord(newOperationKey(), a.id, a2.version);
  });

  it('validação também no banco', async () => {
    expect(await err(ana.createRecord(newOperationKey(), ctx, 'despesa', input(10, '2026-10-08')))).toBe('data_futura');
    expect(await err(ana.createRecord(newOperationKey(), ctx, 'despesa', input(10, '2026-10-07', 'x'.repeat(81))))).toBe('descricao_longa');
    expect(await err(ana.createRecord(newOperationKey(), ctx, 'despesa', input(10_000_000)))).toBe('valor_acima_do_limite');
    expect(await err(ana.createRecord(newOperationKey(), ctx, 'despesa', { ...input(10), accountId: randomUUID() }))).toBe('conta_invalida');
  });

  it('outra pessoa não lê nem altera por ID, filtro ou operação', async () => {
    const a = await ana.createRecord(newOperationKey(), ctx, 'despesa', input(33, '2026-10-07', 'Privado'));
    const key = newOperationKey();
    await ana.updateRecord(key, a.id, a.version, input(34, '2026-10-07', 'Privado'));
    expect(await bruno.getRecord(a.id)).toBeNull();
    expect(await bruno.listRecords(ctx, '2026-10')).toEqual([]);
    expect(await bruno.findOperation(key)).toBeNull();
    expect(await err(bruno.updateRecord(newOperationKey(), a.id, 2, input(1)))).toBe('nao_encontrado');
    expect(await err(bruno.deleteRecord(newOperationKey(), a.id, 2))).toBe('nao_encontrado');
    expect(await err(bruno.createRecord(newOperationKey(), ctx, 'despesa', input(1)))).toBe('sem_permissao');
    expect(await err(bruno.updateAccount(newOperationKey(), account, 1, { name: 'Invasão', kind: 'banco' }))).toBe('nao_encontrado');
    expect((await ana.getRecord(a.id))!.amountCents).toBe(3400);
    await ana.deleteRecord(newOperationKey(), a.id, 2);
  });

  it('gravação direta na tabela é recusada; sem sessão nada é visível', async () => {
    const direct = await clientFor(ANA)
      .from('financial_records')
      .insert({ context_id: ctx, account_id: account, kind: 'despesa', amount_cents: 1, currency: 'BRL', occurred_on: '2026-10-07', description: 'x', created_by: ANA });
    expect(direct.error).not.toBeNull();
    const anon = await clientFor(null).from('financial_records').select('id');
    expect(anon.data ?? []).toEqual([]);
    const rpc = await clientFor(null).rpc('ensure_personal_space', { p_account_name: 'x' });
    expect(rpc.error).not.toBeNull();
  });

  it('renomear a própria conta: só pela função (o update direto da tabela é recusado desde a 0019)', async () => {
    const acc = (await ana.getSpace())!.accounts[0]!;
    await ana.updateAccount(newOperationKey(), account, acc.version, { name: 'Conta corrente', kind: acc.kind });
    expect((await ana.getSpace())!.accounts[0]!.name).toBe('Conta corrente');
    expect(await err(ana.updateAccount(newOperationKey(), account, acc.version + 1, { name: '   ', kind: acc.kind }))).toBe('nome_da_conta_invalido');
    const direct = await clientFor(ANA).from('financial_accounts').update({ name: 'Direto' }).eq('id', account);
    expect(direct.error).not.toBeNull();
    expect((await ana.getSpace())!.accounts[0]!.name).toBe('Conta corrente');
  });
});

describe('API real: contas a pagar', () => {
  // Mesmo dia de clarevo.today no run_api.sh. Roda depois da sequência de aceite acima (base 6.000 / 3.900 / 2.100).
  const TODAY = '2026-10-07';
  const ana = repoFor(ANA);
  const bruno = repoFor(BRUNO);
  let ctx = '';
  let account = '';
  let internet: Commitment;
  let condominio: Commitment;
  let agua: Commitment;
  let gas: Commitment;
  let payKey = '';
  let gasto: FinancialRecord;

  const bill = (description: string, reais: number, dueOn: string, category: string | null = null): CommitmentInput => ({
    description,
    amountCents: Math.round(reais * 100),
    dueOn,
    category,
  });
  const payment = (reais: number, paidOn = TODAY, accountId = account): PaymentInput => ({
    accountId,
    amountCents: Math.round(reais * 100),
    paidOn,
    category: 'Moradia',
  });
  const totals = async () => {
    const s = summarizeMonth(await ana.listRecords(ctx, '2026-10'), ctx, '2026-10');
    return [s.receivedCents / 100, s.paidCents / 100, s.differenceCents / 100];
  };
  const names = (list: Commitment[]) => list.map((c) => c.description);

  /** "Ainda a pagar" pelo core (summarizeToPay sobre listCommitments) e pelo banco (month_to_pay): precisam bater. */
  const toPay = async (month: IsoMonth, who = ANA, context = ctx) => {
    const repo = who === ANA ? ana : bruno;
    const s = summarizeToPay(await repo.listCommitments(context, month), context, month, TODAY);
    const { data, error } = await clientFor(who).rpc('month_to_pay', { p_context_id: context, p_month: `${month}-01` }).single();
    expect(error).toBeNull();
    const db = data as { due_in_month_cents: number; overdue_before_cents: number; to_pay_cents: number; open_count: number };
    expect([db.to_pay_cents, db.due_in_month_cents, db.overdue_before_cents, db.open_count].map(Number)).toEqual([
      s.toPayCents,
      s.dueInMonthCents,
      s.overdueBeforeCents,
      s.items.length,
    ]);
    return s;
  };

  beforeAll(async () => {
    const space = (await ana.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    expect(await totals()).toEqual([6000, 3900, 2100]);
  });

  it('1. base: anotar e conferir "Ainda a pagar" no core e no banco', async () => {
    const key = newOperationKey();
    const i = await ana.createCommitment(key, ctx, bill('Internet', 150, '2026-10-15', 'Moradia'));
    expect(i.record).toBeNull();
    expect(i.commitment).toMatchObject({
      contextId: ctx,
      description: 'Internet',
      amountCents: 15000,
      currency: 'BRL',
      dueOn: '2026-10-15',
      category: 'Moradia',
      status: 'aberto',
      payment: null,
      createdBy: ANA,
      version: 1,
    });
    internet = i.commitment;
    // Repetir devolve a mesma conta; a operação é de conta a pagar, não de registro.
    expect((await ana.createCommitment(key, ctx, bill(' Internet ', 150, '2026-10-15', 'Moradia'))).commitment.id).toBe(internet.id);
    expect(await ana.findCommitmentOperation(key)).toEqual({ action: 'criar_compromisso', commitmentId: internet.id, recordId: null });
    expect(await ana.findOperation(key)).toBeNull();
    condominio = (await ana.createCommitment(newOperationKey(), ctx, bill('Condomínio', 500, '2026-10-20', 'Moradia'))).commitment;
    // A leitura pela visão e o retorno da função usam o mesmo conversor e dão o mesmo objeto.
    expect(await ana.getCommitment(internet.id)).toEqual(internet);

    const s = await toPay('2026-10');
    expect(s.toPayCents).toBe(65000);
    expect(names(s.items)).toEqual(['Internet', 'Condomínio']);
    expect(s.nextDue?.id).toBe(internet.id);
    expect(await totals()).toEqual([6000, 3900, 2100]);
  });

  it('2. vencidas: do mês e de meses anteriores', async () => {
    agua = (await ana.createCommitment(newOperationKey(), ctx, bill('Água', 90, '2026-10-05'))).commitment;
    gas = (await ana.createCommitment(newOperationKey(), ctx, bill('Gás', 40, '2026-09-28'))).commitment;
    const out = await toPay('2026-10');
    expect([out.toPayCents, out.overdueBeforeCents, out.overdueCount]).toEqual([78000, 4000, 2]);
    expect(names(out.items)).toEqual(['Gás', 'Água', 'Internet', 'Condomínio']);
    const set = await toPay('2026-09');
    expect(set.toPayCents).toBe(4000);
    expect(names(set.items)).toEqual(['Gás']);
  });

  it('3. pagar cria um gasto e quita a conta', async () => {
    payKey = newOperationKey();
    const paid = await ana.payCommitment(payKey, internet.id, 1, payment(155));
    expect(paid.record).toMatchObject({
      kind: 'despesa',
      commitmentId: internet.id,
      description: 'Internet',
      category: 'Moradia',
      amountCents: 15500,
      occurredOn: TODAY,
      accountId: account,
      version: 1,
    });
    expect(paid.commitment).toMatchObject({ status: 'quitado', version: 2, amountCents: 15000 });
    gasto = paid.record;
    const fresh = await ana.getCommitment(internet.id);
    expect(fresh!.payment).toEqual({ recordId: gasto.id, amountCents: 15500, paidOn: TODAY, accountId: account });
    expect(fresh).toEqual(paid.commitment);
    expect(await totals()).toEqual([6000, 4055, 1945]);
    const s = await toPay('2026-10');
    expect(s.toPayCents).toBe(63000);
    expect(names(s.paidInMonth)).toEqual(['Internet']);
  });

  it('4. repetir o pagamento devolve o mesmo gasto', async () => {
    const again = await ana.payCommitment(payKey, internet.id, 1, payment(155));
    expect(again.record.id).toBe(gasto.id);
    expect(again.commitment.version).toBe(2);
    expect((await ana.listRecords(ctx, '2026-10')).filter((r) => r.commitmentId === internet.id)).toHaveLength(1);
    expect(await totals()).toEqual([6000, 4055, 1945]);
    expect(await ana.findCommitmentOperation(payKey)).toEqual({ action: 'pagar_compromisso', commitmentId: internet.id, recordId: gasto.id });
    expect(await ana.findOperation(payKey)).toBeNull();
    expect(await err(ana.payCommitment(payKey, internet.id, 1, payment(156)))).toBe('chave_reutilizada');
  });

  it('5. segundo pagamento é recusado', async () => {
    expect(await err(ana.payCommitment(newOperationKey(), internet.id, 1, payment(150)))).toBe('versao_desatualizada');
    expect(await err(ana.payCommitment(newOperationKey(), internet.id, 2, payment(150)))).toBe('compromisso_quitado');
    expect(await totals()).toEqual([6000, 4055, 1945]);
  });

  it('6. desfazer exclui o gasto e reabre a conta', async () => {
    const key = newOperationKey();
    const undo = await ana.undoCommitmentPayment(key, internet.id, 2);
    expect(undo.record).toMatchObject({ id: gasto.id, commitmentId: internet.id, version: 2 });
    expect(undo.commitment).toMatchObject({ status: 'aberto', payment: null, version: 3 });
    expect(await totals()).toEqual([6000, 3900, 2100]);
    expect(await ana.getRecord(gasto.id)).toBeNull();
    expect(await ana.getCommitment(internet.id)).toMatchObject({ status: 'aberto', payment: null, version: 3 });
    expect((await toPay('2026-10')).toPayCents).toBe(78000);
    expect((await ana.undoCommitmentPayment(key, internet.id, 2)).commitment.version).toBe(3);
    expect(await ana.findCommitmentOperation(key)).toEqual({ action: 'desfazer_pagamento', commitmentId: internet.id, recordId: gasto.id });
    expect(await err(ana.undoCommitmentPayment(newOperationKey(), internet.id, 3))).toBe('compromisso_aberto');
  });

  it('7. excluir o gasto em Movimentações reabre a conta', async () => {
    const paid = await ana.payCommitment(newOperationKey(), internet.id, 3, payment(150));
    expect(paid.record.id).not.toBe(gasto.id);
    expect(paid.commitment.version).toBe(4);
    expect(await totals()).toEqual([6000, 4050, 1950]);
    expect((await toPay('2026-10')).toPayCents).toBe(63000);
    const key = newOperationKey();
    await ana.deleteRecord(key, paid.record.id, paid.record.version);
    expect(await ana.getCommitment(internet.id)).toMatchObject({ status: 'aberto', payment: null, version: 5 });
    expect(await totals()).toEqual([6000, 3900, 2100]);
    expect((await toPay('2026-10')).toPayCents).toBe(78000);
    expect(await ana.findOperation(key)).toEqual({ recordId: paid.record.id });
    // A exclusão do gasto guarda o vínculo, mas continua sendo operação de registro.
    expect(await ana.findCommitmentOperation(key)).toBeNull();
    // Repetir a exclusão não reabre de novo.
    await ana.deleteRecord(key, paid.record.id, paid.record.version);
    expect((await ana.getCommitment(internet.id))!.version).toBe(5);
  });

  it('8. validação também no banco', async () => {
    expect(await err(ana.createCommitment(newOperationKey(), ctx, bill('Luz', 100, '2028-10-08')))).toBe('vencimento_fora_do_intervalo');
    expect(await err(ana.payCommitment(newOperationKey(), internet.id, 5, payment(150, '2026-10-08')))).toBe('data_futura');
    expect(await err(ana.payCommitment(newOperationKey(), internet.id, 5, payment(150, TODAY, randomUUID())))).toBe('conta_invalida');
    // As recusas não gravam nada.
    expect(await ana.getCommitment(internet.id)).toMatchObject({ status: 'aberto', version: 5 });
    expect(await totals()).toEqual([6000, 3900, 2100]);

    const paid = await ana.payCommitment(newOperationKey(), internet.id, 5, payment(150));
    const v = paid.commitment.version;
    expect(await err(ana.updateCommitment(newOperationKey(), internet.id, v, bill('Internet', 160, '2026-10-15')))).toBe('compromisso_quitado');
    expect(await err(ana.deleteCommitment(newOperationKey(), internet.id, v))).toBe('compromisso_quitado');

    // Versão ausente é recusada como desatualizada (antes passava sem conferir conflito).
    const recordInput: RecordInput = { accountId: account, amountCents: 15800, occurredOn: TODAY, description: 'Internet', category: 'Moradia' };
    expect(await err(ana.updateRecord(newOperationKey(), paid.record.id, null as unknown as number, recordInput))).toBe('versao_desatualizada');
    expect(await err(ana.deleteRecord(newOperationKey(), paid.record.id, null as unknown as number))).toBe('versao_desatualizada');
    expect(await err(ana.updateCommitment(newOperationKey(), condominio.id, null as unknown as number, bill('Condomínio', 1, '2026-10-20')))).toBe(
      'versao_desatualizada',
    );
    expect(await ana.getRecord(paid.record.id)).toMatchObject({ amountCents: 15000, version: 1 });

    // Editar o gasto gerado: o previsto não muda, a versão da conta sobe e o pagamento acompanha.
    const edited = await ana.updateRecord(newOperationKey(), paid.record.id, 1, recordInput);
    expect(edited.commitmentId).toBe(internet.id);
    const after = await ana.getCommitment(internet.id);
    expect(after).toMatchObject({ status: 'quitado', amountCents: 15000, version: v + 1 });
    expect(after!.payment!.amountCents).toBe(15800);
    expect(await err(ana.undoCommitmentPayment(newOperationKey(), internet.id, v))).toBe('versao_desatualizada');
    await ana.undoCommitmentPayment(newOperationKey(), internet.id, v + 1);
    internet = (await ana.getCommitment(internet.id))!;
    expect(internet).toMatchObject({ status: 'aberto', version: v + 2 });
    expect(await totals()).toEqual([6000, 3900, 2100]);
  });

  it('9. outra pessoa não lê, não altera e não consulta o total', async () => {
    const brunoCtx = (await bruno.getSpace())!.personalContextId;
    expect(await bruno.getCommitment(internet.id)).toBeNull();
    expect(await bruno.listCommitments(ctx, '2026-10')).toEqual([]);
    expect(await err(bruno.payCommitment(newOperationKey(), internet.id, internet.version, payment(150)))).toBe('nao_encontrado');
    expect(await err(bruno.deleteCommitment(newOperationKey(), internet.id, internet.version))).toBe('nao_encontrado');
    expect(await err(bruno.updateCommitment(newOperationKey(), internet.id, internet.version, bill('Invasão', 1, TODAY)))).toBe('nao_encontrado');
    expect(await err(bruno.undoCommitmentPayment(newOperationKey(), internet.id, internet.version))).toBe('nao_encontrado');
    expect(await err(bruno.createCommitment(newOperationKey(), ctx, bill('Invasão', 1, TODAY)))).toBe('sem_permissao');
    expect(await bruno.findCommitmentOperation(payKey)).toBeNull();
    const total = await clientFor(BRUNO).rpc('month_to_pay', { p_context_id: ctx, p_month: '2026-10-01' });
    expect(total.error?.message).toBe('sem_permissao');
    // Conta nova nunca recebe dados de exemplo.
    expect(await bruno.listCommitments(brunoCtx, '2026-10')).toEqual([]);
    expect((await toPay('2026-10', BRUNO, brunoCtx)).toPayCents).toBe(0);
    expect(await ana.getCommitment(internet.id)).toEqual(internet);
  });

  it('10. gravação direta é recusada; sem sessão nada é visível', async () => {
    const db = clientFor(ANA);
    const row = { context_id: ctx, description: 'x', amount_cents: 1, currency: 'BRL', due_on: TODAY, created_by: ANA };
    expect((await db.from('commitments').insert(row)).error).not.toBeNull();
    expect((await db.from('commitment_items').insert(row)).error).not.toBeNull();
    expect((await db.from('commitments').update({ amount_cents: 1 }).eq('id', internet.id)).error).not.toBeNull();
    expect((await db.from('commitments').delete().eq('id', internet.id)).error).not.toBeNull();
    expect((await db.from('financial_records').update({ commitment_id: null }).eq('id', gasto.id)).error).not.toBeNull();
    const rpc = await clientFor(null).rpc('pay_commitment', {
      p_idempotency_key: newOperationKey(),
      p_commitment_id: internet.id,
      p_expected_version: internet.version,
      p_account_id: account,
      p_amount_cents: 15000,
      p_paid_on: TODAY,
      p_category: null,
    });
    expect(rpc.error).not.toBeNull();
    const anon = await clientFor(null).from('commitment_items').select('id');
    expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
    expect(await ana.getCommitment(internet.id)).toEqual(internet);
  });

  it('11. limpeza: excluir Água e Gás volta à base', async () => {
    const key = newOperationKey();
    const removed = await ana.deleteCommitment(key, agua.id, agua.version);
    expect(removed).toMatchObject({ record: null, commitment: { id: agua.id, status: 'aberto', version: agua.version + 1 } });
    expect((await ana.deleteCommitment(key, agua.id, agua.version)).commitment.version).toBe(agua.version + 1);
    expect(await ana.getCommitment(agua.id)).toBeNull();
    expect(await err(ana.updateCommitment(newOperationKey(), agua.id, agua.version + 1, bill('Água', 90, '2026-10-05')))).toBe('nao_encontrado');
    await ana.deleteCommitment(newOperationKey(), gas.id, gas.version);

    const s = await toPay('2026-10');
    expect(s.toPayCents).toBe(65000);
    expect(names(s.items)).toEqual(['Internet', 'Condomínio']);
    expect(s.overdueCount).toBe(0);
    expect((await toPay('2026-09')).toPayCents).toBe(0);
    expect(await totals()).toEqual([6000, 3900, 2100]);
  });

  it('12. conta paga em outro mês aparece em "Pagas" do mês do pagamento (paid_on), sem mudar os totais', async () => {
    const seguro = (await ana.createCommitment(newOperationKey(), ctx, bill('Seguro do carro', 300, '2026-11-10', 'Transporte'))).commitment;
    const luz = (await ana.createCommitment(newOperationKey(), ctx, bill('Luz', 120, '2026-09-25'))).commitment;
    expect(names(await ana.listCommitments(ctx, '2026-10'))).toEqual(['Luz', 'Internet', 'Condomínio', 'Seguro do carro']);

    // Seguro vence em novembro e é pago adiantado em outubro; Luz vence em setembro e é paga em outubro.
    await ana.payCommitment(newOperationKey(), seguro.id, seguro.version, payment(300));
    const luzPaid = await ana.payCommitment(newOperationKey(), luz.id, luz.version, payment(120, '2026-10-02'));
    expect(await totals()).toEqual([6000, 4320, 1680]);
    const oct = await ana.listCommitments(ctx, '2026-10');
    expect(oct.map((c) => [c.description, c.status])).toEqual([
      ['Luz', 'quitado'],
      ['Internet', 'aberto'],
      ['Condomínio', 'aberto'],
      ['Seguro do carro', 'quitado'],
    ]);
    const s = await toPay('2026-10');
    expect(names(s.paidInMonth)).toEqual(['Luz', 'Seguro do carro']);
    expect(names(s.items)).toEqual(['Internet', 'Condomínio']);
    expect(s.later).toEqual([]);
    expect(s.toPayCents).toBe(65000);
    // Também no mês do vencimento.
    expect(names((await toPay('2026-11')).paidInMonth)).toEqual(['Seguro do carro']);
    const sep = await toPay('2026-09');
    expect(names(sep.paidInMonth)).toEqual(['Luz']);
    expect(sep.toPayCents).toBe(0);

    // O mês do pagamento segue o gasto vivo: com a data do gasto em setembro, Luz sai de outubro.
    await ana.updateRecord(newOperationKey(), luzPaid.record.id, luzPaid.record.version, {
      accountId: account,
      amountCents: 12000,
      occurredOn: '2026-09-30',
      description: 'Luz',
      category: 'Moradia',
    });
    expect(names(await ana.listCommitments(ctx, '2026-10'))).toEqual(['Internet', 'Condomínio', 'Seguro do carro']);
    expect(names((await toPay('2026-09')).paidInMonth)).toEqual(['Luz']);
    expect(await totals()).toEqual([6000, 4200, 1800]);
    expect(await bruno.listCommitments(ctx, '2026-10')).toEqual([]);

    // Limpeza: desfazer e excluir voltam à base.
    for (const id of [seguro.id, luz.id]) {
      const undone = await ana.undoCommitmentPayment(newOperationKey(), id, (await ana.getCommitment(id))!.version);
      await ana.deleteCommitment(newOperationKey(), id, undone.commitment.version);
    }
    expect(names(await ana.listCommitments(ctx, '2026-10'))).toEqual(['Internet', 'Condomínio']);
    expect((await toPay('2026-10')).toPayCents).toBe(65000);
    expect(await totals()).toEqual([6000, 3900, 2100]);
  });
});

describe('API real: gastos fixos e parcelamentos', () => {
  // Roda depois das contas a pagar: Ana com a base 6.000 / 3.900 / 2.100 e Internet (15/10) e Condomínio (20/10)
  // em aberto, 650,00. Passos da sequência de aceite A do Ciclo A, com os valores somados a essa base.
  const TODAY = '2026-10-07';
  const NOV = '2026-11-02';
  const MAR = '2027-03-15';
  const ana = repoFor(ANA);
  const bruno = repoFor(BRUNO);
  let ctx = '';
  let account = '';
  let escola: CommitmentSeries;
  let carro: CommitmentSeries;
  let luz: CommitmentSeries;
  let luzPayKey = '';

  const monthly = (
    description: string,
    reais: number,
    dueDay: number,
    firstDueMonth: IsoMonth,
    lastMonth: IsoMonth | null,
    category: string | null,
    amountMode: AmountMode = 'fixo',
  ): SeriesInput => ({
    kind: 'mensal',
    nature: 'conta',
    description,
    category,
    amountCents: cents(reais),
    amountMode,
    dueDay,
    firstDueMonth,
    firstNumber: 1,
    installmentTotal: null,
    partsPerYear: null,
    lastMonth,
  });
  const carroInput: SeriesInput = {
    kind: 'parcelada',
    nature: 'financiamento',
    description: 'Financiamento do carro',
    category: 'Transporte',
    amountCents: 98000,
    amountMode: 'fixo',
    dueDay: 20,
    firstDueMonth: '2026-10',
    firstNumber: 14,
    installmentTotal: 48,
    partsPerYear: null,
    lastMonth: null,
  };
  const escolaInput = monthly('Escola', 1200, 10, '2026-10', '2026-12', 'Educação');
  const luzInput = monthly('Luz', 210, 12, '2026-10', null, 'Moradia', 'variavel');
  const payment = (reais: number, paidOn = TODAY): PaymentInput => ({ accountId: account, amountCents: cents(reais), paidOn, category: 'Moradia' });
  const totals = async () => {
    const s = summarizeMonth(await ana.listRecords(ctx, '2026-10'), ctx, '2026-10');
    return [s.receivedCents / 100, s.paidCents / 100, s.differenceCents / 100];
  };
  const names = (list: Commitment[]) => list.map((c) => c.description);
  const toPay = (month: IsoMonth, today: IsoDate = TODAY) => checkedToPay(ANA, ctx, month, today);
  const syncMatchesCore = (today: IsoDate) => checkedSync(ANA, ctx, today);

  beforeAll(async () => {
    const space = (await ana.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    expect(await totals()).toEqual([6000, 3900, 2100]);
    expect((await toPay('2026-10')).toPayCents).toBe(65000);
  });

  it('1. conta nova sem gastos fixos; gerar não cria nada', async () => {
    const brunoCtx = (await bruno.getSpace())!.personalContextId;
    expect(await bruno.listSeries(brunoCtx)).toEqual([]);
    expect(await bruno.syncSeriesOccurrences(brunoCtx)).toEqual({ created: 0, createdOverdue: 0 });
    expect(await ana.listSeries(ctx)).toEqual([]);
    expect(await ana.syncSeriesOccurrences(ctx)).toEqual({ created: 0, createdOverdue: 0 });
  });

  it('2. criar: o banco gera as contas da prévia do core; visão e retorno da função dão o mesmo objeto', async () => {
    const created: CommitmentSeries[] = [];
    for (const input of [escolaInput, carroInput, luzInput]) {
      const preview = seriesPreview(input, TODAY);
      const key = newOperationKey();
      const w = await ana.createSeries(key, ctx, input);
      expect(w.occurrences.map(planOf)).toEqual(preview.createdNow.map(planned));
      expect(w.changed).toBe(preview.createdNow.length);
      expect(w.series).toMatchObject({
        contextId: ctx,
        kind: input.kind,
        nature: input.nature,
        firstDueMonth: input.firstDueMonth,
        firstNumber: input.firstNumber,
        lastNumber: preview.lastNumber,
        installmentTotal: input.installmentTotal,
        partsPerYear: null,
        currency: 'BRL',
        terms: [
          {
            fromNumber: input.firstNumber,
            description: input.description,
            category: input.category,
            amountCents: input.amountCents,
            amountMode: input.amountMode,
            dueDay: input.dueDay,
          },
        ],
        skippedNumbers: [],
        paidCount: 0,
        openCount: preview.createdNow.length,
        generating: true,
        createdBy: ANA,
        version: 1,
      });
      expect(await ana.getSeries(w.series.id)).toEqual(w.series);
      expect(await ana.listSeriesOccurrences(w.series.id)).toEqual([...w.occurrences].reverse());
      for (const c of w.occurrences) {
        expect(await ana.getCommitment(c.id)).toEqual(c);
        expect(c).toMatchObject({
          contextId: ctx,
          status: 'aberto',
          payment: null,
          series: { id: w.series.id, kind: input.kind, nature: input.nature, installmentTotal: input.installmentTotal, partsPerYear: null },
          seriesOverride: false,
          amountIsEstimate: input.amountMode === 'variavel',
          createdBy: ANA,
          version: 1,
        });
      }
      expect(await ana.findSeriesOperation(key)).toEqual({ action: 'criar_serie', seriesId: w.series.id });
      created.push(w.series);
    }
    [escola, carro, luz] = created as [CommitmentSeries, CommitmentSeries, CommitmentSeries];
    expect(await ana.listSeries(ctx)).toEqual(created);

    // Sequência A, passos 1 a 4: Escola 10/10 e 10/11; parcelas 14 (20/10) e 15 (20/11), a 48 em 20/08/2029;
    // Luz 12/10 e 12/11, estimadas.
    expect(escola.lastNumber).toBe(3);
    expect(carro.lastNumber).toBe(48);
    expect(seriesPreview(carroInput, TODAY).lastDueOn).toBe('2029-08-20');
    const out = await toPay('2026-10');
    expect(out.toPayCents).toBe(65000 + 120000 + 98000 + 21000);
    expect(out.estimatedCents).toBe(21000);
    expect(names(out.items)).toEqual(['Escola', 'Luz', 'Internet', 'Condomínio', 'Financiamento do carro']);
    expect(out.later.map((c) => [c.description, c.dueOn, occurrenceLabel(c)])).toEqual([
      ['Escola', '2026-11-10', 'Todo mês'],
      ['Luz', '2026-11-12', 'Todo mês'],
      ['Financiamento do carro', '2026-11-20', 'Parcela 15 de 48'],
    ]);
    const nov = await toPay('2026-11');
    expect([nov.toPayCents, nov.estimatedCents]).toEqual([239000, 21000]);
    expect(await totals()).toEqual([6000, 3900, 2100]);

    // Gerar de novo não cria nada (passo 2).
    expect(await syncMatchesCore(TODAY)).toEqual([]);
  });

  it('3. validação também no banco, com o mesmo código e a mesma ordem do core', async () => {
    const invalid: SeriesInput[] = [
      { ...escolaInput, kind: 'semanal' as SeriesKind },
      { ...carroInput, nature: 'conta' },
      { ...escolaInput, nature: 'financiamento' },
      { ...escolaInput, amountCents: 0 },
      { ...escolaInput, amountCents: 1_000_000_000 },
      { ...escolaInput, description: '' },
      { ...escolaInput, description: 'x'.repeat(81) },
      { ...escolaInput, amountMode: 'anual' as AmountMode },
      { ...escolaInput, dueDay: 0 },
      { ...escolaInput, dueDay: 32 },
      { ...escolaInput, firstDueMonth: '2026-08' },
      { ...escolaInput, firstDueMonth: '2027-11' },
      { ...carroInput, installmentTotal: 1 },
      { ...carroInput, installmentTotal: 481 },
      { ...escolaInput, installmentTotal: 12 },
      { ...escolaInput, partsPerYear: 1 },
      { ...carroInput, firstNumber: 49 },
      { ...carroInput, firstNumber: 0 },
      { ...escolaInput, firstNumber: 2 },
      { ...escolaInput, lastMonth: '2026-09' },
      { ...escolaInput, lastMonth: '2076-10' },
      { ...carroInput, lastMonth: '2029-08' },
    ];
    const codes: (string | null)[] = [];
    for (const input of invalid) {
      const code = seriesInputError(input, TODAY);
      expect(code).not.toBeNull();
      expect(await err(ana.createSeries(newOperationKey(), ctx, input))).toBe(code);
      codes.push(code);
    }
    expect(new Set(codes)).toEqual(
      new Set([
        'tipo_invalido',
        'natureza_invalida',
        'valor_invalido',
        'valor_acima_do_limite',
        'descricao_obrigatoria',
        'descricao_longa',
        'modo_de_valor_invalido',
        'dia_invalido',
        'inicio_fora_do_intervalo',
        'parcelas_invalidas',
        'parcelas_no_ano_invalidas',
        'parcela_inicial_invalida',
        'fim_invalido',
      ]),
    );
    // Limites aceitos: primeiro mês de setembro de 2026 a outubro de 2027.
    expect(seriesInputError({ ...escolaInput, firstDueMonth: '2026-09' }, TODAY)).toBeNull();
    expect(seriesInputError({ ...escolaInput, firstDueMonth: '2027-10', lastMonth: null }, TODAY)).toBeNull();
    // As recusas não gravam nada.
    expect((await ana.listSeries(ctx)).map((s) => s.id)).toEqual([escola.id, carro.id, luz.id]);

    // "Esta e as próximas" fora do período da série.
    const edit: SeriesEditInput = { ...escola.terms[0]!, nature: 'conta' };
    for (const from of [0, 4]) {
      expect(await err(ana.updateSeriesFrom(newOperationKey(), escola.id, escola.version, from, [], edit))).toBe('numero_fora_da_serie');
    }
    expect(await err(ana.updateSeriesFrom(newOperationKey(), escola.id, escola.version, 1, [], { ...edit, nature: 'financiamento' }))).toBe(
      'natureza_invalida',
    );
    expect(await err(ana.endSeries(newOperationKey(), carro.id, carro.version, null, []))).toBe('fim_invalido');
    expect(await err(ana.endSeries(newOperationKey(), carro.id, carro.version, 49, []))).toBe('fim_invalido');
    expect(await ana.getSeries(escola.id)).toEqual(escola);
  });

  it('4. pagar uma conta da série cria um único gasto; repetir não duplica', async () => {
    const luzOut = byNumber(await ana.listSeriesOccurrences(luz.id), 1);
    luzPayKey = newOperationKey();
    const paid = await ana.payCommitment(luzPayKey, luzOut.id, luzOut.version, payment(232.4));
    expect(paid.record).toMatchObject({ kind: 'despesa', commitmentId: luzOut.id, description: 'Luz', amountCents: 23240, occurredOn: TODAY });
    // O previsto e a marca de estimado da conta paga não mudam; o gasto tem o valor real.
    expect(paid.commitment).toMatchObject({ status: 'quitado', amountCents: 21000, amountIsEstimate: true, version: 2 });
    expect(await ana.getCommitment(luzOut.id)).toEqual(paid.commitment);
    const again = await ana.payCommitment(luzPayKey, luzOut.id, luzOut.version, payment(232.4));
    expect(again.record.id).toBe(paid.record.id);
    expect((await ana.listRecords(ctx, '2026-10')).filter((r) => r.commitmentId === luzOut.id)).toHaveLength(1);
    expect(await ana.findSeriesOperation(luzPayKey)).toBeNull();
    expect(await totals()).toEqual([6000, 4132.4, 1867.6]);
    expect(await ana.getSeries(luz.id)).toMatchObject({ paidCount: 1, openCount: 1, version: 1 });

    const out = await toPay('2026-10');
    expect([out.toPayCents, out.estimatedCents]).toEqual([65000 + 120000 + 98000, 0]);
    expect(names(out.paidInMonth)).toEqual(['Luz']);
    // Luz de novembro continua 210,00 estimada (passo 5).
    const nov = await toPay('2026-11');
    expect([nov.toPayCents, nov.estimatedCents]).toEqual([239000, 21000]);

    // "Esta e as próximas" a partir da conta paga é recusada.
    const occ = await ana.listSeriesOccurrences(luz.id);
    expect(affectedByEditFrom(occ, luz, 1)).toEqual({ ok: false, code: 'inicio_em_conta_paga' });
    const edit: SeriesEditInput = { ...luz.terms[0]!, nature: 'conta', amountCents: 25000 };
    const affected = occ.filter((c) => c.status === 'aberto').map((c) => ({ id: c.id, version: c.version }));
    expect(await err(ana.updateSeriesFrom(newOperationKey(), luz.id, luz.version, 1, affected, edit))).toBe('inicio_em_conta_paga');
  });

  it('5. "Informar o valor da conta": sem a marca a estimativa continua; com false ela sai, mesmo com o valor igual', async () => {
    const luzNov = byNumber(await ana.listSeriesOccurrences(luz.id), 2);
    const bill: CommitmentInput = { description: 'Luz', amountCents: 21000, dueOn: '2026-11-12', category: 'Moradia' };
    const kept = await ana.updateCommitment(newOperationKey(), luzNov.id, luzNov.version, bill);
    expect(kept.commitment).toMatchObject({ amountIsEstimate: true, seriesOverride: true, version: 2 });
    const key = newOperationKey();
    const informed = await ana.updateCommitment(key, luzNov.id, 2, { ...bill, amountIsEstimate: false });
    expect(informed.commitment).toMatchObject({ amountCents: 21000, amountIsEstimate: false, seriesOverride: true, version: 3 });
    expect(await ana.getCommitment(luzNov.id)).toEqual(informed.commitment);
    // Repetir devolve o mesmo estado; sem a marca é outro pedido, que não cabe na mesma chave.
    expect((await ana.updateCommitment(key, luzNov.id, 2, { ...bill, amountIsEstimate: false })).commitment.version).toBe(3);
    expect(await err(ana.updateCommitment(key, luzNov.id, 2, bill))).toBe('chave_reutilizada');
    expect(await ana.findCommitmentOperation(key)).toEqual({ action: 'editar_compromisso', commitmentId: luzNov.id, recordId: null });
    // A edição de uma conta da série continua sendo operação de conta a pagar, não de série.
    expect(await ana.findSeriesOperation(key)).toBeNull();
    // A estimativa só nasce da vigência da série.
    const raw = await clientFor(ANA).rpc('update_commitment', {
      p_idempotency_key: newOperationKey(),
      p_commitment_id: luzNov.id,
      p_expected_version: 3,
      p_amount_cents: 21000,
      p_due_on: '2026-11-12',
      p_description: 'Luz',
      p_category: 'Moradia',
      p_amount_is_estimate: true,
    });
    expect(raw.error?.message).toBe('estimativa_invalida');
    const nov = await toPay('2026-11');
    expect([nov.toPayCents, nov.estimatedCents]).toEqual([239000, 0]);

    // "Só esta conta" com vencimento em outro mês é recusada (passo 10).
    const escolaOut = byNumber(await ana.listSeriesOccurrences(escola.id), 1);
    const moved: CommitmentInput = { description: 'Escola', amountCents: 120000, dueOn: '2026-11-05', category: 'Educação' };
    expect(await err(ana.updateCommitment(newOperationKey(), escolaOut.id, escolaOut.version, moved))).toBe('vencimento_fora_do_mes');
    expect(await ana.getCommitment(escolaOut.id)).toEqual(escolaOut);
  });

  it('6. excluir só esta: o número fica pulado e a geração não o recria', async () => {
    const escolaNov = byNumber(await ana.listSeriesOccurrences(escola.id), 2);
    const removed = await ana.deleteCommitment(newOperationKey(), escolaNov.id, escolaNov.version);
    expect(removed.commitment).toMatchObject({ id: escolaNov.id, version: 2 });
    expect(await ana.getCommitment(escolaNov.id)).toBeNull();
    escola = (await ana.getSeries(escola.id))!;
    expect(escola).toMatchObject({ skippedNumbers: [2], openCount: 1, version: 1 });
    expect(await syncMatchesCore(TODAY)).toEqual([]);
    expect((await ana.listSeriesOccurrences(escola.id)).map((c) => c.series!.number)).toEqual([1]);
    expect((await toPay('2026-11')).toPayCents).toBe(119000);
  });

  it('7. "esta e as próximas": conjunto afetado conferido; conta escolhida muda e a anterior não', async () => {
    const occ = await ana.listSeriesOccurrences(carro.id);
    const plan = affectedByEditFrom(occ, carro, 15);
    if (!plan.ok) throw new Error(plan.code);
    const parcela15 = byNumber(occ, 15);
    expect(plan.affected).toEqual([{ id: parcela15.id, version: 1 }]);
    const edit: SeriesEditInput = { ...carro.terms[0]!, nature: 'financiamento', amountCents: 101000 };
    const stale = async (expectedVersion: number, affected: unknown) =>
      err(ana.updateSeriesFrom(newOperationKey(), carro.id, expectedVersion, 15, affected as { id: string; version: number }[], edit));
    expect(await stale(carro.version, [{ id: parcela15.id, version: 2 }])).toBe('versao_desatualizada');
    expect(await stale(carro.version, [])).toBe('versao_desatualizada');
    expect(await stale(carro.version, [...plan.affected, { id: byNumber(occ, 14).id, version: 1 }])).toBe('versao_desatualizada');
    expect(await stale(carro.version + 1, plan.affected)).toBe('versao_desatualizada');
    expect(await stale(null as unknown as number, plan.affected)).toBe('versao_desatualizada');

    const key = newOperationKey();
    const w = await ana.updateSeriesFrom(key, carro.id, carro.version, 15, plan.affected, edit);
    expect(w.changed).toBe(1);
    expect(w.series).toMatchObject({
      version: 2,
      terms: [
        { fromNumber: 14, amountCents: 98000 },
        { fromNumber: 15, amountCents: 101000, description: 'Financiamento do carro', dueDay: 20 },
      ],
    });
    expect(byNumber(w.occurrences, 14)).toEqual(byNumber(occ, 14));
    expect(byNumber(w.occurrences, 15)).toMatchObject({ amountCents: 101000, version: 2, seriesOverride: false, dueOn: '2026-11-20' });
    expect(await ana.getSeries(carro.id)).toEqual(w.series);
    expect(await ana.findSeriesOperation(key)).toEqual({ action: 'alterar_serie', seriesId: carro.id });
    // Repetir devolve o estado atual, sem mudar nada.
    const again = await ana.updateSeriesFrom(key, carro.id, carro.version, 15, plan.affected, edit);
    expect(again).toEqual({ ...w, changed: 0 });
    carro = w.series;
    expect((await toPay('2026-11')).toPayCents).toBe(122000);
    expect((await toPay('2026-10')).toPayCents).toBe(65000 + 120000 + 98000);
  });

  it('8. reconciliação por findSeriesOperation depois de falha de rede; excluir o gasto fixo', async () => {
    // A criação chega ao banco, mas a resposta se perde: o app não sabe nem o id da série.
    const flaky = new SupabaseRepository(clientFor(ANA, undefined, lostResponse), { id: ANA });
    // Dia 31 desde setembro: 30/09 (vencida), 31/10 e 30/11.
    const input = monthly('Academia', 99.9, 31, '2026-09', null, 'Lazer');
    const key = newOperationKey();
    expect(await err(flaky.createSeries(key, ctx, input))).toBe('rede');
    const op = await ana.findSeriesOperation(key);
    expect(op?.action).toBe('criar_serie');
    expect(await ana.findOperation(key)).toBeNull();
    expect(await ana.findCommitmentOperation(key)).toBeNull();
    expect(await bruno.findSeriesOperation(key)).toBeNull();
    const academia = (await ana.getSeries(op!.seriesId))!;
    expect(academia).toMatchObject({ terms: [{ description: 'Academia', amountCents: 9990, dueDay: 31 }], openCount: 3 });
    const occ = await ana.listSeriesOccurrences(academia.id);
    expect([...occ].reverse().map(planOf)).toEqual(seriesPreview(input, TODAY).createdNow.map(planned));
    expect(occ.map((c) => c.dueOn)).toEqual(['2026-11-30', '2026-10-31', '2026-09-30']);
    // Tentar de novo com a mesma chave devolve a mesma série, sem criar outra.
    const again = await ana.createSeries(key, ctx, input);
    expect([again.series.id, again.changed]).toEqual([academia.id, 0]);
    expect(again.series).toEqual(academia);
    expect(await err(ana.endSeries(key, academia.id, academia.version, 0, []))).toBe('chave_reutilizada');
    const out = await toPay('2026-10');
    expect([out.toPayCents, out.overdueBeforeCents, out.overdueCount]).toEqual([65000 + 120000 + 98000 + 9990 + 9990, 9990, 1]);

    // Excluir: com conta paga é recusado (use Encerrar); sem paga, saem a série e as contas em aberto.
    expect(affectedByDelete(await ana.listSeriesOccurrences(luz.id), luz)).toEqual({ ok: false, code: 'serie_tem_pagamentos' });
    const luzOpen = (await ana.listSeriesOccurrences(luz.id)).filter((c) => c.status === 'aberto').map((c) => ({ id: c.id, version: c.version }));
    expect(await err(ana.deleteSeries(newOperationKey(), luz.id, luz.version, luzOpen))).toBe('serie_tem_pagamentos');
    const plan = affectedByDelete(occ, academia);
    if (!plan.ok) throw new Error(plan.code);
    expect(await err(ana.deleteSeries(newOperationKey(), academia.id, academia.version, plan.affected.slice(1)))).toBe('versao_desatualizada');
    const delKey = newOperationKey();
    const del = await ana.deleteSeries(delKey, academia.id, academia.version, plan.affected);
    expect(del).toMatchObject({ series: { id: academia.id, version: 2 }, occurrences: [], changed: 3 });
    expect((await ana.deleteSeries(delKey, academia.id, academia.version, plan.affected)).changed).toBe(0);
    expect(await ana.findSeriesOperation(delKey)).toEqual({ action: 'excluir_serie', seriesId: academia.id });
    expect(await ana.getSeries(academia.id)).toBeNull();
    expect(await ana.listSeriesOccurrences(academia.id)).toEqual([]);
    for (const c of occ) expect(await ana.getCommitment(c.id)).toBeNull();
    expect(await ana.syncSeriesOccurrences(ctx)).toEqual({ created: 0, createdOverdue: 0 });
    expect((await ana.listSeries(ctx)).map((s) => s.id)).toEqual([escola.id, carro.id, luz.id]);
    expect((await toPay('2026-10')).toPayCents).toBe(65000 + 120000 + 98000);
  });

  it('9. outra pessoa não lê, não altera e não gera', async () => {
    const occ = await ana.listSeriesOccurrences(carro.id);
    const open = occ.filter((c) => c.status === 'aberto').map((c) => ({ id: c.id, version: c.version }));
    const edit: SeriesEditInput = { ...carro.terms[1]!, nature: 'financiamento', description: 'Invasão' };
    expect(await bruno.getSeries(carro.id)).toBeNull();
    expect(await bruno.listSeries(ctx)).toEqual([]);
    expect(await bruno.listSeriesOccurrences(carro.id)).toEqual([]);
    expect(await err(bruno.updateSeriesFrom(newOperationKey(), carro.id, carro.version, 15, open.slice(1), edit))).toBe('nao_encontrado');
    expect(await err(bruno.endSeries(newOperationKey(), carro.id, carro.version, 20, []))).toBe('nao_encontrado');
    expect(await err(bruno.deleteSeries(newOperationKey(), carro.id, carro.version, open))).toBe('nao_encontrado');
    expect(await err(bruno.createSeries(newOperationKey(), ctx, escolaInput))).toBe('sem_permissao');
    expect(await err(bruno.syncSeriesOccurrences(ctx))).toBe('sem_permissao');
    const brunoDb = clientFor(BRUNO);
    for (const table of ['commitment_series', 'series_terms', 'series_items']) {
      const { data, error } = await brunoDb.from(table).select('id');
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
    // Gravação direta é recusada; sem sessão nada é visível.
    const db = clientFor(ANA);
    expect((await db.from('commitment_series').update({ last_number: 20 }).eq('id', carro.id)).error).not.toBeNull();
    expect((await db.from('series_terms').delete().eq('series_id', carro.id)).error).not.toBeNull();
    expect((await db.from('commitments').update({ series_override: true }).eq('id', occ[0]!.id)).error).not.toBeNull();
    const anon = await clientFor(null).from('series_items').select('id');
    expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
    expect((await clientFor(null).rpc('sync_series_occurrences', { p_context_id: ctx })).error).not.toBeNull();
    expect(await ana.getSeries(carro.id)).toEqual(carro);
    expect(await ana.listSeriesOccurrences(carro.id)).toEqual(occ);
  });

  it('10. em 02/11/2026: gerar cria dezembro como o core; encerrar e retomar', async () => {
    const created = await syncMatchesCore(NOV);
    // Passo 11: Escola 10/12 (a última), parcela 16 em 20/12 pela vigência nova e Luz 12/12 estimada. Novembro da Escola não volta.
    expect(created.map((p) => [p.description, p.number, p.dueOn, p.amountCents, p.amountIsEstimate])).toEqual([
      ['Escola', 3, '2026-12-10', 120000, false],
      ['Financiamento do carro', 16, '2026-12-20', 101000, false],
      ['Luz', 3, '2026-12-12', 21000, true],
    ]);
    const dec = await toPay('2026-12', NOV);
    expect([dec.toPayCents, dec.estimatedCents]).toEqual([242000, 21000]);
    await toPay('2026-11', NOV);

    const anaNov = repoFor(ANA, NOV);
    luz = (await anaNov.getSeries(luz.id))!;
    let occ = await anaNov.listSeriesOccurrences(luz.id);
    // Passo 12: "nenhuma conta" é recusado, porque outubro está paga.
    expect(affectedByEnd(occ, luz, 0)).toEqual({ ok: false, code: 'serie_tem_pagamento_posterior' });
    expect(await err(anaNov.endSeries(newOperationKey(), luz.id, luz.version, 0, []))).toBe('serie_tem_pagamento_posterior');
    // Passo 13: última conta em outubro; novembro (alterada só no mês) e dezembro saem.
    const end = affectedByEnd(occ, luz, 1);
    if (!end.ok) throw new Error(end.code);
    expect(end.removed.map((c) => c.series!.number)).toEqual([2, 3]);
    const endKey = newOperationKey();
    // As próprias contas servem de conjunto afetado: o repositório manda só {id, version} (o banco recusaria campos a mais).
    const ended = await anaNov.endSeries(endKey, luz.id, luz.version, 1, end.removed);
    expect(ended.changed).toBe(2);
    expect(ended.series).toMatchObject({ lastNumber: 1, version: 2, openCount: 0, paidCount: 1 });
    expect(ended.occurrences.map((c) => [c.series!.number, c.status])).toEqual([[1, 'quitado']]);
    expect((await anaNov.endSeries(endKey, luz.id, luz.version, 1, end.affected)).changed).toBe(0);
    expect(await anaNov.findSeriesOperation(endKey)).toEqual({ action: 'encerrar_serie', seriesId: luz.id });
    expect(await anaNov.syncSeriesOccurrences(ctx)).toEqual({ created: 0, createdOverdue: 0 });

    // Passo 14: retomar sem data para terminar recria novembro e dezembro com a vigência atual, estimadas,
    // sem a marca "alterada só neste mês".
    occ = await anaNov.listSeriesOccurrences(luz.id);
    const expected = occurrencesToMaterialize({ ...ended.series, lastNumber: null }, occ, NOV).map(planned);
    const resume = affectedByEnd(occ, ended.series, null);
    if (!resume.ok) throw new Error(resume.code);
    const resumed = await anaNov.endSeries(newOperationKey(), luz.id, ended.series.version, null, resume.affected);
    expect(resumed.changed).toBe(0);
    expect(resumed.series).toMatchObject({ lastNumber: null, version: 3, openCount: 2 });
    const recreated = resumed.occurrences.filter((c) => c.series!.number > 1);
    expect(recreated.map(planOf)).toEqual(expected);
    expect(expected.map((p) => [p.number, p.dueOn, p.amountCents, p.amountIsEstimate])).toEqual([
      [2, '2026-11-12', 21000, true],
      [3, '2026-12-12', 21000, true],
    ]);
    for (const c of recreated) expect(c).toMatchObject({ seriesOverride: false, version: 1, createdBy: ANA });
    luz = resumed.series;
    expect(await syncMatchesCore(NOV)).toEqual([]);
    await toPay('2026-11', NOV);
  });

  it('11. em 15/03/2027 (ausência longa): só do mês anterior ao seguinte; janeiro fica sem conta registrada', async () => {
    const created = await syncMatchesCore(MAR);
    expect(created.map((p) => [p.description, p.number, p.dueOn])).toEqual([
      ['Financiamento do carro', 18, '2027-02-20'],
      ['Financiamento do carro', 19, '2027-03-20'],
      ['Financiamento do carro', 20, '2027-04-20'],
      ['Luz', 5, '2027-02-12'],
      ['Luz', 6, '2027-03-12'],
      ['Luz', 7, '2027-04-12'],
    ]);
    expect(created.filter((p) => p.dueOn < MAR)).toHaveLength(3);
    const anaMar = repoFor(ANA, MAR);
    for (const [s, n] of [[carro, 17], [luz, 4]] as const) {
      const series = (await anaMar.getSeries(s.id))!;
      expect(missingMonths(series, await anaMar.listSeriesOccurrences(s.id), MAR)).toEqual([{ number: n, month: '2027-01' }]);
    }
    const mar = await toPay('2027-03', MAR);
    expect(mar.overdueCount).toBeGreaterThan(0);
    expect(mar.estimatedCents).toBe(4 * 21000);
    await toPay('2027-04', MAR);
  });

  it('12. listOpenSeriesOccurrences: todas as em aberto, por número crescente, com o mesmo conversor da visão', async () => {
    const anaMar = repoFor(ANA, MAR);
    // Escola: 2 excluída só esta. Carro: 17 sem conta registrada. Luz: 1 paga, 4 sem conta registrada.
    const cases: [CommitmentSeries, number[]][] = [
      [escola, [1, 3]],
      [carro, [14, 15, 16, 18, 19, 20]],
      [luz, [2, 3, 5, 6, 7]],
    ];
    for (const [s, numbers] of cases) {
      const capped = await anaMar.listSeriesOccurrences(s.id);
      const open = await anaMar.listOpenSeriesOccurrences(s.id);
      expect(open.map((c) => c.series!.number)).toEqual(numbers);
      expect(open).toEqual(capped.filter((c) => c.status === 'aberto').reverse());
      for (const c of open) expect(await anaMar.getCommitment(c.id)).toEqual(c);
      expect((await anaMar.getSeries(s.id))!.openCount).toBe(open.length);
      expect(mergeOccurrences(capped, open)).toEqual(capped);
    }
    expect(await bruno.listOpenSeriesOccurrences(carro.id)).toEqual([]);
    expect(await anaMar.listOpenSeriesOccurrences(randomUUID())).toEqual([]);
  });
});

describe('API real: contas do ano', () => {
  // Bruno, sem nenhum dado até aqui, faz a sequência de aceite A3: base de outubro de 2026 com Recebido 6.000,00,
  // Pago 3.900,00 e Ainda a pagar 650,00 (Internet em 15/10 e Condomínio em 20/10), mais Seguro do carro em 10/11.
  // Cada passo usa o "hoje" da tabela da sequência. Ana é a pessoa de fora. Pessoas e contas fictícias.
  const OCT = '2026-10-07';
  const NOV = '2026-11-01';
  const DEC = '2026-12-01';
  const DEC10 = '2026-12-10';
  const JAN15 = '2027-01-15';
  const JAN20 = '2027-01-20';
  const FEB10 = '2027-02-10';
  const NOV27 = '2027-11-01';
  const DEC27 = '2027-12-01';
  const NOV28 = '2028-11-01';
  const bruno = repoFor(BRUNO);
  const ana = repoFor(ANA);
  let ctx = '';
  let account = '';
  let ipva: CommitmentSeries;
  let iptu: CommitmentSeries;
  let matricula: CommitmentSeries;
  let informKey = '';

  const annual = (
    description: string,
    reais: number,
    partsPerYear: number,
    firstDueMonth: IsoMonth,
    dueDay: number,
    amountMode: AmountMode,
    category: string,
  ): SeriesInput => ({
    kind: 'anual',
    nature: 'conta',
    description,
    category,
    amountCents: cents(reais),
    amountMode,
    dueDay,
    firstDueMonth,
    firstNumber: 1,
    installmentTotal: null,
    partsPerYear,
    lastMonth: null,
  });
  // Passos 1 a 3: IPVA em cota única, IPTU em 10 parcelas de fevereiro a novembro e Matrícula com valor fixo.
  const ipvaInput = annual('IPVA', 2400, 1, '2027-01', 20, 'variavel', 'Transporte');
  const iptuInput = annual('IPTU', 180, 10, '2027-02', 10, 'variavel', 'Moradia');
  const matriculaInput = annual('Matrícula', 1200, 1, '2026-12', 10, 'fixo', 'Educação');

  const at = (today: IsoDate) => repoFor(BRUNO, today);
  const payment = (amountCents: Cents, paidOn: IsoDate): PaymentInput => ({ accountId: account, amountCents, paidOn, category: null });
  /** Colunas da sequência A3, em reais: Ainda a pagar (conferido no core e no banco) e Pago do mês de hoje. */
  const columns = async (today: IsoDate) => {
    const month = monthOf(today);
    const toPay = await checkedToPay(BRUNO, ctx, month, today);
    const paid = summarizeMonth(await at(today).listRecords(ctx, month), ctx, month).paidCents;
    return [toPay.toPayCents / 100, paid / 100];
  };
  /** Geração conferida com o core; nenhuma conta viva vence depois do fim do 13º mês a partir do mês de hoje (S10). */
  const sync = async (today: IsoDate) => {
    const created = await checkedSync(BRUNO, ctx, today);
    const limit = `${addMonths(monthOf(today), 14)}-01`;
    for (const s of await at(today).listSeries(ctx)) {
      for (const c of await at(today).listSeriesOccurrences(s.id)) expect(c.dueOn < limit).toBe(true);
    }
    return created.map((p) => [p.description, p.number, p.dueOn, p.amountCents, p.amountIsEstimate]);
  };
  /** Lista completa da série (as 60 mais recentes e todas as em aberto), como pedem affectedByYear e wholeYearPayment. */
  const full = async (repo: SupabaseRepository, id: string) =>
    mergeOccurrences(await repo.listSeriesOccurrences(id), await repo.listOpenSeriesOccurrences(id));
  /** Parcelas de um ano do IPTU (dia 10, de fevereiro a novembro). */
  const iptuYear = (year: number, firstNumber: number, reais: number) =>
    Array.from({ length: 10 }, (_, i) => ['IPTU', firstNumber + i, `${year}-${String(i + 2).padStart(2, '0')}-10`, cents(reais), true]);

  beforeAll(async () => {
    const space = (await bruno.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    expect(await bruno.listSeries(ctx)).toEqual([]);
    expect(await bruno.listRecords(ctx, '2026-10')).toEqual([]);
  });

  it('base da sequência A3: outubro com 6.000,00 recebidos, 3.900,00 pagos e 650,00 a pagar', async () => {
    const record = (kind: RecordKind, description: string, reais: number, occurredOn: IsoDate) =>
      bruno.createRecord(newOperationKey(), ctx, kind, { accountId: account, amountCents: cents(reais), occurredOn, description, category: null });
    await record('receita', 'Salário', 6000, '2026-10-01');
    await record('despesa', 'Aluguel', 2500, '2026-10-05');
    await record('despesa', 'Mercado', 1400, '2026-10-06');
    const bills = [
      ['Internet', 150, '2026-10-15'],
      ['Condomínio', 500, '2026-10-20'],
      ['Seguro do carro', 300, '2026-11-10'],
    ] as const;
    for (const [description, reais, dueOn] of bills) {
      await bruno.createCommitment(newOperationKey(), ctx, { description, amountCents: cents(reais), dueOn, category: null });
    }
    expect(await columns(OCT)).toEqual([650, 3900]);
  });

  it('passos 1 a 4: o banco gera o que a prévia do core calcula; parcelas por ano mapeadas na série e nas contas', async () => {
    const created: CommitmentSeries[] = [];
    for (const input of [ipvaInput, iptuInput, matriculaInput]) {
      const preview = seriesPreview(input, OCT);
      const key = newOperationKey();
      const w = await bruno.createSeries(key, ctx, input);
      expect(w.occurrences.map(planOf)).toEqual(preview.createdNow.map(planned));
      expect(w.changed).toBe(preview.createdNow.length);
      expect(w.series).toMatchObject({
        contextId: ctx,
        kind: 'anual',
        nature: 'conta',
        firstDueMonth: input.firstDueMonth,
        firstNumber: 1,
        lastNumber: null,
        installmentTotal: null,
        partsPerYear: input.partsPerYear,
        currency: 'BRL',
        terms: [
          {
            fromNumber: 1,
            description: input.description,
            category: input.category,
            amountCents: input.amountCents,
            amountMode: input.amountMode,
            dueDay: input.dueDay,
          },
        ],
        skippedNumbers: [],
        paidCount: 0,
        openCount: preview.createdNow.length,
        generating: true,
        createdBy: BRUNO,
        version: 1,
      });
      expect(await bruno.getSeries(w.series.id)).toEqual(w.series);
      for (const c of w.occurrences) {
        expect(await bruno.getCommitment(c.id)).toEqual(c);
        expect(c.series).toEqual({ id: w.series.id, number: c.series!.number, kind: 'anual', nature: 'conta', installmentTotal: null, partsPerYear: input.partsPerYear });
      }
      expect(await bruno.findSeriesOperation(key)).toEqual({ action: 'criar_serie', seriesId: w.series.id });
      // Repetir devolve a mesma conta do ano; outro número de parcelas por ano com a mesma chave é outro pedido.
      expect(await bruno.createSeries(key, ctx, input)).toEqual({ ...w, changed: 0 });
      expect(await err(bruno.createSeries(key, ctx, { ...input, partsPerYear: input.partsPerYear! + 1 }))).toBe('chave_reutilizada');
      created.push(w.series);
    }
    [ipva, iptu, matricula] = created as [CommitmentSeries, CommitmentSeries, CommitmentSeries];
    expect(await bruno.listSeries(ctx)).toEqual(created);

    // IPVA e IPTU sem conta criada; Matrícula 10/12/2026 em Próximos meses, como conta do ano de 2026. Nada muda nos totais.
    expect(created.map((s) => s.openCount)).toEqual([0, 0, 1]);
    const out = await checkedToPay(BRUNO, ctx, '2026-10', OCT);
    expect(out.later.map((c) => [c.description, c.dueOn, occurrenceLabel(c)])).toEqual([
      ['Seguro do carro', '2026-11-10', null],
      ['Matrícula', '2026-12-10', 'Conta do ano de 2026'],
    ]);
    expect(await columns(OCT)).toEqual([650, 3900]);
    // Passo 4: gerar de novo não cria nada.
    expect(await sync(OCT)).toEqual([]);
  });

  it('validação da conta do ano no banco, com o mesmo código e a mesma ordem do core', async () => {
    const invalid: SeriesInput[] = [
      { ...ipvaInput, kind: 'semanal' as SeriesKind },
      { ...ipvaInput, nature: 'financiamento' },
      { ...ipvaInput, firstDueMonth: '2026-08' },
      { ...ipvaInput, firstDueMonth: '2028-10' },
      { ...iptuInput, installmentTotal: 10 },
      { ...iptuInput, partsPerYear: 0 },
      { ...iptuInput, partsPerYear: 13 },
      { ...iptuInput, partsPerYear: null },
      { ...ipvaInput, kind: 'mensal' },
      { ...iptuInput, firstNumber: 0 },
      { ...iptuInput, firstNumber: 11 },
      { ...iptuInput, lastMonth: '2026-11' },
      { ...iptuInput, lastMonth: '2029-10' },
      { ...ipvaInput, lastMonth: '2077-01' },
    ];
    const codes: (string | null)[] = [];
    for (const input of invalid) {
      const code = seriesInputError(input, OCT);
      expect(await err(bruno.createSeries(newOperationKey(), ctx, input))).toBe(code);
      codes.push(code);
    }
    expect(codes).toEqual([
      'tipo_invalido',
      'natureza_invalida',
      'inicio_fora_do_intervalo',
      'inicio_fora_do_intervalo',
      'parcelas_invalidas',
      'parcelas_no_ano_invalidas',
      'parcelas_no_ano_invalidas',
      'parcelas_no_ano_invalidas',
      'parcelas_no_ano_invalidas',
      'parcela_inicial_invalida',
      'parcela_inicial_invalida',
      'fim_invalido',
      'fim_invalido',
      'fim_invalido',
    ]);
    // Limites aceitos: primeiro vencimento até setembro de 2028; último ano em até 50 anos.
    expect(seriesInputError({ ...ipvaInput, firstDueMonth: '2028-09' }, OCT)).toBeNull();
    expect(seriesInputError({ ...ipvaInput, lastMonth: '2076-01' }, OCT)).toBeNull();
    // IPTU até 2029: o último mês vai como o da última parcela de 2029, e o banco grava a parcela 30, como o core.
    const until2029: SeriesInput = { ...iptuInput, description: 'IPTU até 2029', lastMonth: '2029-11' };
    const w = await bruno.createSeries(newOperationKey(), ctx, until2029);
    expect([w.series.lastNumber, seriesPreview(until2029, OCT).lastNumber, w.occurrences.length]).toEqual([30, 30, 0]);
    await bruno.deleteSeries(newOperationKey(), w.series.id, w.series.version, []);
    // As recusas não gravam nada.
    expect((await bruno.listSeries(ctx)).map((s) => s.id)).toEqual([ipva.id, iptu.id, matricula.id]);
  });

  it('passos 5 a 8: em 01/11/2026 entra o IPVA e em 01/12/2026 as 10 parcelas do IPTU, sem mudar Ainda a pagar', async () => {
    // Passo 5: pagar Internet, Condomínio e Seguro do carro em 07/10.
    for (const c of (await bruno.listCommitments(ctx, '2026-10')).filter((x) => x.series === null)) {
      await bruno.payCommitment(newOperationKey(), c.id, c.version, payment(c.amountCents, OCT));
    }
    expect(await columns(OCT)).toEqual([0, 4850]);

    // Passo 6: o IPVA de 2027 entra dois meses antes de vencer, estimado, só em Próximos meses.
    expect(await sync(NOV)).toEqual([['IPVA', 1, '2027-01-20', 240000, true]]);
    expect(await columns(NOV)).toEqual([0, 0]);
    const nov = await checkedToPay(BRUNO, ctx, '2026-11', NOV);
    expect(nov.later.map((c) => [c.description, occurrenceLabel(c), c.amountIsEstimate])).toEqual([
      ['Matrícula', 'Conta do ano de 2026', false],
      ['IPVA', 'Conta do ano de 2027', true],
    ]);
    // Mês que não é o atual: janeiro de 2027 visto em 01/11/2026.
    const jan = await checkedToPay(BRUNO, ctx, '2027-01', NOV);
    expect([jan.dueInMonthCents, jan.overdueBeforeCents, jan.toPayCents, jan.items.length, jan.estimatedCents]).toEqual([
      240000, 0, 240000, 1, 240000,
    ]);

    // Passo 7: as 10 parcelas de 2027 do IPTU, estimadas; Ainda a pagar de dezembro só com a Matrícula.
    expect(await sync(DEC)).toEqual(iptuYear(2027, 1, 180));
    expect(await columns(DEC)).toEqual([1200, 0]);
    const grouped = groupAnnualLater((await checkedToPay(BRUNO, ctx, '2026-12', DEC)).later);
    expect(grouped.map((g) => (g.type === 'conta' ? g.commitment.description : g.group.title))).toEqual(['IPVA', 'IPTU de 2027']);
    expect(grouped[1]).toMatchObject({
      type: 'ano',
      group: { seriesId: iptu.id, count: 10, totalCents: 180000, approximate: true, caption: '10 parcelas, de 10/02 a 10/11/2027 · estimado' },
    });

    // Passo 8: pagar a Matrícula em 10/12.
    const mat = byNumber(await at(DEC10).listSeriesOccurrences(matricula.id), 1);
    await at(DEC10).payCommitment(newOperationKey(), mat.id, mat.version, payment(120000, DEC10));
    expect(await columns(DEC10)).toEqual([0, 1200]);
  });

  it('passos 9 a 12: "Informar o valor de 2027" por RPC, com conjunto conferido, repetição e reconciliação depois de falha de rede', async () => {
    const repo = at(JAN15);
    const plan = affectedByYear(await full(repo, iptu.id), iptu, 1, 'informar', 18990);
    if (!plan.ok) throw new Error(plan.code);
    expect([plan.affected.length, plan.totalCents]).toEqual([10, 189900]);
    // Conjunto diferente do que o banco vê: recusa sem gravar.
    const stale = (affected: AffectedRef[]) => err(repo.informSeriesYear(newOperationKey(), iptu.id, 1, affected, 18990));
    expect(await stale(plan.affected.slice(1))).toBe('versao_desatualizada');
    expect(await stale(plan.affected.map((a) => ({ ...a, version: 2 })))).toBe('versao_desatualizada');
    expect(await stale([])).toBe('versao_desatualizada');
    expect(await full(repo, iptu.id)).toEqual(plan.changing.slice().reverse());

    // Passo 9: n1 a n10 com 189,90, não estimadas e alteradas só neste ano; a versão da série não muda.
    informKey = newOperationKey();
    const w = await repo.informSeriesYear(informKey, iptu.id, 1, plan.affected, 18990);
    expect(w.changed).toBe(10);
    expect(w.series).toEqual(await repo.getSeries(iptu.id));
    expect(w.series.version).toBe(iptu.version);
    expect(w.occurrences.map((c) => [c.series!.number, c.amountCents, c.amountIsEstimate, c.seriesOverride, c.version])).toEqual(
      Array.from({ length: 10 }, (_, i) => [i + 1, 18990, false, true, 2]),
    );
    for (const c of w.occurrences) expect(await repo.getCommitment(c.id)).toEqual(c);
    expect(await repo.findSeriesOperation(informKey)).toEqual({ action: 'informar_ano', seriesId: iptu.id });
    expect(await repo.findCommitmentOperation(informKey)).toBeNull();
    expect(await repo.findOperation(informKey)).toBeNull();
    // Passo 10: repetir com a mesma chave não muda nada; outro valor com a mesma chave é recusado.
    expect(await repo.informSeriesYear(informKey, iptu.id, 1, plan.affected, 18990)).toEqual({ ...w, changed: 0 });
    expect(await err(repo.informSeriesYear(informKey, iptu.id, 1, plan.affected, 19000))).toBe('chave_reutilizada');
    const summary = annualYearSummary(w.series, await repo.listSeriesOccurrences(iptu.id), await repo.listOpenSeriesOccurrences(iptu.id), 0, JAN15);
    expect([summary.open, summary.totalCents, summary.approximate]).toEqual([10, 189900, false]);
    expect(await columns(JAN15)).toEqual([2400, 0]);
    expect((await checkedToPay(BRUNO, ctx, '2027-01', JAN15)).estimatedCents).toBe(240000);

    // Passo 11, com a resposta perdida: o valor chega ao banco e a chave mostra que a operação foi concluída.
    const ipvaPlan = affectedByYear(await full(repo, ipva.id), ipva, 1, 'informar', 251230);
    if (!ipvaPlan.ok) throw new Error(ipvaPlan.code);
    const flaky = new SupabaseRepository(clientFor(BRUNO, JAN15, lostResponse), { id: BRUNO });
    const key = newOperationKey();
    expect(await err(flaky.informSeriesYear(key, ipva.id, 1, ipvaPlan.affected, 251230))).toBe('rede');
    expect(await repo.findSeriesOperation(key)).toEqual({ action: 'informar_ano', seriesId: ipva.id });
    expect(await ana.findSeriesOperation(key)).toBeNull();
    const again = await repo.informSeriesYear(key, ipva.id, 1, ipvaPlan.affected, 251230);
    expect(again.changed).toBe(0);
    expect(again.occurrences.map((c) => [c.series!.number, c.amountCents, c.amountIsEstimate, c.version])).toEqual([[1, 251230, false, 2]]);
    expect(await columns(JAN15)).toEqual([2512.3, 0]);

    // Passo 12: pagar o IPVA em 20/01/2027.
    const n1 = byNumber(await at(JAN20).listSeriesOccurrences(ipva.id), 1);
    await at(JAN20).payCommitment(newOperationKey(), n1.id, n1.version, payment(251230, JAN20));
    expect(await columns(JAN20)).toEqual([0, 2512.3]);
  });

  it('passos 13 a 16: "Paguei o ano todo de uma vez" paga a parcela 1 e tira as outras 9, que não voltam', async () => {
    const repo = at(FEB10);
    const n1 = byNumber(await repo.listSeriesOccurrences(iptu.id), 1);
    const whole = wholeYearPayment(await full(repo, iptu.id), iptu, n1);
    if (!whole) throw new Error('sem cota única');
    expect([whole.others.length, whole.openTotalCents, whole.approximate]).toEqual([9, 189900, false]);
    // Passo 13: cota única com 10% de desconto, 189.900 × 0,9 = 170.910; depois, tirar as outras.
    const paid = await repo.payCommitment(newOperationKey(), n1.id, n1.version, payment(170910, FEB10));
    expect(paid.record).toMatchObject({ amountCents: 170910, commitmentId: n1.id, occurredOn: FEB10 });
    // O pagamento não muda a versão das outras; com a parcela paga no conjunto, o banco recusa.
    const withPaid = [{ id: n1.id, version: n1.version }, ...whole.affectedAfterPayment];
    expect(await err(repo.skipSeriesYear(newOperationKey(), iptu.id, 1, withPaid))).toBe('versao_desatualizada');
    const skipKey = newOperationKey();
    const skip = await repo.skipSeriesYear(skipKey, iptu.id, n1.series!.number, whole.affectedAfterPayment);
    expect(skip.changed).toBe(9);
    expect(skip.series).toMatchObject({ skippedNumbers: [2, 3, 4, 5, 6, 7, 8, 9, 10], paidCount: 1, openCount: 0, version: iptu.version });
    expect(skip.occurrences.map((c) => [c.series!.number, c.status])).toEqual([[1, 'quitado']]);
    expect(await repo.getSeries(iptu.id)).toEqual(skip.series);
    for (const c of whole.others) expect(await repo.getCommitment(c.id)).toBeNull();
    expect(await repo.skipSeriesYear(skipKey, iptu.id, 1, whole.affectedAfterPayment)).toEqual({ ...skip, changed: 0 });
    expect(await repo.findSeriesOperation(skipKey)).toEqual({ action: 'tirar_ano', seriesId: iptu.id });
    expect(await columns(FEB10)).toEqual([0, 1709.1]);
    // Passo 14: gerar não recria as parcelas tiradas.
    expect(await sync(FEB10)).toEqual([]);

    // Passo 15: desfazer o pagamento traz só a parcela 1 de volta (189,90); 2 a 10 continuam fora, mesmo ao gerar.
    const undone = await repo.undoCommitmentPayment(newOperationKey(), n1.id, paid.commitment.version);
    expect(undone.commitment).toMatchObject({ status: 'aberto', amountCents: 18990 });
    expect(await sync(FEB10)).toEqual([]);
    expect((await repo.listSeriesOccurrences(iptu.id)).map((c) => c.series!.number)).toEqual([1]);
    expect(await columns(FEB10)).toEqual([189.9, 0]);
    // Passo 16: pagar de novo.
    await repo.payCommitment(newOperationKey(), n1.id, undone.commitment.version, payment(170910, FEB10));
    expect(await columns(FEB10)).toEqual([0, 1709.1]);
    iptu = (await repo.getSeries(iptu.id))!;
    const summary = annualYearSummary(iptu, await repo.listSeriesOccurrences(iptu.id), await repo.listOpenSeriesOccurrences(iptu.id), 0, FEB10);
    expect([summary.paid, summary.skipped, summary.open, summary.totalCents]).toEqual([1, 9, 0, 170910]);
  });

  it('passo 17: sugestão do IPVA aplicada com update_series_from a partir de 2028; o IPTU, com parcelas tiradas, fica sem sugestão', async () => {
    const repo = at(FEB10);
    ipva = (await repo.getSeries(ipva.id))!;
    const suggestion = suggestedAnnualReference(ipva, await repo.listSeriesOccurrences(ipva.id), FEB10);
    if (!suggestion) throw new Error('sem sugestão');
    expect([suggestion.amountCents, suggestion.fromNumber, suggestion.fromLabel, suggestion.paidYear.label]).toEqual([251230, 2, '2028', '2027']);
    expect(suggestedAnnualReference(iptu, await repo.listSeriesOccurrences(iptu.id), FEB10)).toBeNull();
    // A parcela 2 ainda não existe: conjunto esperado vazio, como o reajuste programado do Ciclo A.
    const plan = affectedByEditFrom(await full(repo, ipva.id), ipva, suggestion.fromNumber);
    if (!plan.ok) throw new Error(plan.code);
    expect(plan.affected).toEqual([]);
    const key = newOperationKey();
    const w = await repo.updateSeriesFrom(key, ipva.id, ipva.version, suggestion.fromNumber, plan.affected, suggestion.edit);
    expect(w.changed).toBe(0);
    expect(w.series).toMatchObject({
      version: 2,
      partsPerYear: 1,
      terms: [
        { fromNumber: 1, amountCents: 240000, amountMode: 'variavel', dueDay: 20 },
        { fromNumber: 2, amountCents: 251230, amountMode: 'variavel', dueDay: 20 },
      ],
    });
    expect(w.occurrences.map((c) => [c.series!.number, c.status, c.amountCents])).toEqual([[1, 'quitado', 251230]]);
    expect(await repo.findSeriesOperation(key)).toEqual({ action: 'alterar_serie', seriesId: ipva.id });
    ipva = w.series;
    expect(await columns(FEB10)).toEqual([0, 1709.1]);
  });

  it('passos 18 a 21: geração em 01/11/2027, 01/12/2027 e 01/11/2028; encerrar o IPVA em 2028', async () => {
    // Passo 18: IPVA de 2028 pela referência nova, estimado; Matrícula de 2027.
    expect(await sync(NOV27)).toEqual([
      ['IPVA', 2, '2028-01-20', 251230, true],
      ['Matrícula', 2, '2027-12-10', 120000, false],
    ]);
    expect(await columns(NOV27)).toEqual([0, 0]);
    // Passo 19: as 10 parcelas de 2028 do IPTU pela referência, que não mudou.
    expect(await sync(DEC27)).toEqual(iptuYear(2028, 11, 180));
    expect(await columns(DEC27)).toEqual([1200, 0]);

    // Passo 20: encerrar o IPVA com a última conta em 2028; nada sai.
    const repo = at(DEC27);
    const last = lastNumberFromEndYear(ipva, 2028);
    const end = affectedByEnd(await full(repo, ipva.id), ipva, last);
    if (!end.ok) throw new Error(end.code);
    expect([last, end.removed]).toEqual([2, []]);
    const ended = await repo.endSeries(newOperationKey(), ipva.id, ipva.version, last, end.affected);
    expect(ended).toMatchObject({ changed: 0, series: { lastNumber: 2, version: 3, openCount: 1, paidCount: 1, partsPerYear: 1 } });
    ipva = ended.series;
    expect(await columns(DEC27)).toEqual([1200, 0]);

    // Passo 21: o IPVA de 2029 não é criado; a Matrícula de 2028 sim.
    expect(await sync(NOV28)).toEqual([['Matrícula', 3, '2028-12-10', 120000, false]]);
    await checkedToPay(BRUNO, ctx, '2028-11', NOV28);
  });

  it('informar e tirar: validação no banco; outra pessoa não lê nem altera', async () => {
    const repo = at(NOV28);
    const before = await full(repo, iptu.id);
    const year2028 = affectedByYear(before, iptu, 11, 'tirar');
    if (!year2028.ok) throw new Error(year2028.code);
    expect(year2028.affected).toHaveLength(10);

    // Outra pessoa não encontra a conta do ano, as parcelas nem a operação.
    expect(await ana.getSeries(iptu.id)).toBeNull();
    expect(await ana.listSeries(ctx)).toEqual([]);
    expect(await ana.listOpenSeriesOccurrences(iptu.id)).toEqual([]);
    expect(await err(ana.informSeriesYear(newOperationKey(), iptu.id, 11, year2028.affected, 19000))).toBe('nao_encontrado');
    expect(await err(ana.skipSeriesYear(newOperationKey(), iptu.id, 11, year2028.affected))).toBe('nao_encontrado');
    expect(await ana.findSeriesOperation(informKey)).toBeNull();
    // Só conta do ano: no gasto fixo de Ana, tipo_invalido.
    const anaCtx = (await ana.getSpace())!.personalContextId;
    const monthly = (await ana.listSeries(anaCtx)).find((s) => s.kind === 'mensal')!;
    expect(affectedByYear([], monthly, 1, 'informar')).toEqual({ ok: false, code: 'tipo_invalido' });
    expect(await err(ana.informSeriesYear(newOperationKey(), monthly.id, 1, [], 1000))).toBe('tipo_invalido');
    expect(await err(ana.skipSeriesYear(newOperationKey(), monthly.id, 1, []))).toBe('tipo_invalido');

    // Número fora da conta do ano (antes da primeira ou depois do término) e valor inválido.
    expect(affectedByYear([], ipva, 3, 'informar')).toEqual({ ok: false, code: 'numero_fora_da_serie' });
    expect(await err(repo.informSeriesYear(newOperationKey(), ipva.id, 3, [], 1000))).toBe('numero_fora_da_serie');
    expect(await err(repo.skipSeriesYear(newOperationKey(), iptu.id, 0, year2028.affected))).toBe('numero_fora_da_serie');
    expect(await err(repo.informSeriesYear(newOperationKey(), iptu.id, 11, year2028.affected, 0))).toBe('valor_invalido');
    expect(await err(repo.informSeriesYear(newOperationKey(), iptu.id, 11, year2028.affected, 1_000_000_000))).toBe('valor_acima_do_limite');
    // Ano sem parcela a mudar: o core não monta o pedido, e o banco recusa o conjunto vazio.
    expect(affectedByYear(before, iptu, 1, 'informar')).toMatchObject({ ok: false, code: 'nada_a_mudar' });
    expect(affectedByYear(before, iptu, 1, 'tirar')).toMatchObject({ ok: false, code: 'nada_a_mudar' });
    expect(await err(repo.informSeriesYear(newOperationKey(), iptu.id, 1, [], 19000))).toBe('versao_desatualizada');
    expect(await err(repo.skipSeriesYear(newOperationKey(), iptu.id, 1, []))).toBe('versao_desatualizada');

    // Gravação direta é recusada; as recusas não gravam nada.
    const db = clientFor(BRUNO);
    expect((await db.from('commitment_series').update({ parts_per_year: 12 }).eq('id', iptu.id)).error).not.toBeNull();
    expect((await clientFor(null).rpc('skip_series_year', {
      p_idempotency_key: newOperationKey(),
      p_series_id: iptu.id,
      p_number: 11,
      p_expected_affected: year2028.affected,
    })).error).not.toBeNull();
    expect(await full(repo, iptu.id)).toEqual(before);
    expect((await repo.getSeries(iptu.id))!.partsPerYear).toBe(10);
  });

  it('ausência longa (Ana): IPTU criado em 07/10/2026 e app aberto só em 15/06/2028 cria 7 parcelas, 2 vencidas', async () => {
    const LONG = '2028-06-15';
    const anaCtx = (await ana.getSpace())!.personalContextId;
    const w = await ana.createSeries(newOperationKey(), anaCtx, { ...iptuInput, description: 'IPTU do apartamento' });
    expect(w.occurrences).toEqual([]);
    const created = (await checkedSync(ANA, anaCtx, LONG)).filter((p) => p.description === 'IPTU do apartamento');
    expect(created.map((p) => [p.number, p.dueOn])).toEqual(
      Array.from({ length: 7 }, (_, i) => [14 + i, `2028-${String(5 + i).padStart(2, '0')}-10`]),
    );
    expect(created.filter((p) => p.dueOn < LONG)).toHaveLength(2);
    const repo = repoFor(ANA, LONG);
    const s = (await repo.getSeries(w.series.id))!;
    const occ = await repo.listSeriesOccurrences(s.id);
    const open = await repo.listOpenSeriesOccurrences(s.id);
    expect(annualYearSummary(s, occ, open, 0, LONG).texts.missing).toBe(
      '2027: as 10 parcelas ficaram sem conta registrada. Se você pagou, anote o gasto em Anotar gasto.',
    );
    expect(annualYearSummary(s, occ, open, 1, LONG).texts.missing).toBe('2028: parcelas 1 a 3 sem conta registrada.');
    await checkedToPay(ANA, anaCtx, '2028-06', LONG);
  });

  it('sugestão de referência (Ana): paga antes do ano começar, só aparece quando o banco aceita; com o ano seguinte informado, some', async () => {
    const space = (await ana.getSpace())!;
    const anaCtx = space.personalContextId;
    const pay = (amountCents: Cents, paidOn: IsoDate): PaymentInput => ({ accountId: space.accounts[0]!.id, amountCents, paidOn, category: null });
    // Matrícula da escola de 10/12, desde 2028, referência R$ 1.200,00 que muda; criada e paga adiantada em 15/10/2028.
    const OCT28 = '2028-10-15';
    const created = await repoFor(ANA, OCT28).createSeries(
      newOperationKey(),
      anaCtx,
      annual('Matrícula da escola', 1200, 1, '2028-12', 10, 'variavel', 'Educação'),
    );
    const id = created.series.id;
    expect(created.occurrences.map((c) => [c.series!.number, c.dueOn])).toEqual([[1, '2028-12-10']]);
    const n1 = created.occurrences[0]!;
    await repoFor(ANA, OCT28).payCommitment(newOperationKey(), n1.id, n1.version, pay(125000, OCT28));
    const edit: SeriesEditInput = { nature: 'conta', description: 'Matrícula da escola', category: 'Educação', amountCents: 125000, amountMode: 'variavel', dueDay: 10 };
    // Antes de dezembro de 2028, o banco recusa "a partir de 2029" (numero_fora_da_serie), e o core não sugere.
    for (const today of [OCT28, '2028-11-30']) {
      const repo = repoFor(ANA, today);
      const s = (await repo.getSeries(id))!;
      expect(suggestedAnnualReference(s, await full(repo, id), today)).toBeNull();
      expect(await err(repo.updateSeriesFrom(newOperationKey(), id, s.version, 2, [], edit))).toBe('numero_fora_da_serie');
    }
    // Em 01/12/2028 a sugestão aparece e o banco aceita.
    const DEC28 = '2028-12-01';
    const dec = repoFor(ANA, DEC28);
    const s = (await dec.getSeries(id))!;
    const suggestion = suggestedAnnualReference(s, await dec.listSeriesOccurrences(id), DEC28);
    if (!suggestion) throw new Error('sem sugestão');
    expect([suggestion.fromNumber, suggestion.edit, suggestion.text]).toEqual([
      2,
      edit,
      'Em 2028 você pagou R$ 1.250,00. Usar esse valor como referência a partir de 2029?',
    ]);
    const plan = affectedByEditFrom(await full(dec, id), s, suggestion.fromNumber);
    if (!plan.ok) throw new Error(plan.code);
    const applied = await dec.updateSeriesFrom(newOperationKey(), id, s.version, suggestion.fromNumber, plan.affected, suggestion.edit);
    expect(applied.series.terms.map((t) => [t.fromNumber, t.amountCents])).toEqual([
      [1, 120000],
      [2, 125000],
    ]);

    // 2029 paga com R$ 1.300,00 (sugestão para 2030 em aberto); em 01/10/2030, 2030 entra e é informada com R$ 1.350,00.
    await repoFor(ANA, '2029-10-01').syncSeriesOccurrences(anaCtx);
    const DEC29 = '2029-12-10';
    const n2 = byNumber(await repoFor(ANA, DEC29).listSeriesOccurrences(id), 2);
    expect([n2.dueOn, n2.amountCents, n2.amountIsEstimate]).toEqual(['2029-12-10', 125000, true]);
    await repoFor(ANA, DEC29).payCommitment(newOperationKey(), n2.id, n2.version, pay(130000, DEC29));
    const OCT30 = '2030-10-01';
    const oct30 = repoFor(ANA, OCT30);
    await oct30.syncSeriesOccurrences(anaCtx);
    let current = (await oct30.getSeries(id))!;
    expect(suggestedAnnualReference(current, await full(oct30, id), OCT30)).toMatchObject({ fromNumber: 3, amountCents: 130000 });
    const year = affectedByYear(await full(oct30, id), current, 3, 'informar', 135000);
    if (!year.ok) throw new Error(year.code);
    await oct30.informSeriesYear(newOperationKey(), id, 3, year.affected, 135000);
    current = (await oct30.getSeries(id))!;
    // Aplicar agora trocaria os R$ 1.350,00 informados pela referência (o banco muda sempre a conta escolhida).
    expect(suggestedAnnualReference(current, await full(oct30, id), OCT30)).toBeNull();
    expect(suggestedAnnualReference(current, await oct30.listSeriesOccurrences(id), OCT30)).toBeNull();
    const stale = affectedByEditFrom(await full(oct30, id), current, 3);
    expect(stale.ok && stale.chosen).toMatchObject({ amountCents: 135000, amountIsEstimate: false, seriesOverride: true });
  });
});

describe('conversor de contas a pagar e gastos fixos', () => {
  // Defesa de último nível, sem rede: o banco garante o vínculo (I1), mas o app nunca mostra "paga" sem o gasto.
  const row = {
    id: 'c1',
    context_id: 'ctx',
    description: 'Internet',
    amount_cents: 15000,
    currency: 'BRL',
    due_on: '2026-10-15',
    status: 'aberto',
    category: null,
    created_by: 'p1',
    version: 1,
    created_at: '2026-10-07T12:00:00Z',
    updated_at: '2026-10-07T12:00:00Z',
    paid_record_id: null,
    paid_on: null,
    paid_amount_cents: null,
    paid_account_id: null,
  };
  const paidCols = { paid_record_id: 'r1', paid_on: '2026-10-07', paid_amount_cents: 15500, paid_account_id: 'a1' };
  /** Cliente falso que devolve a mesma linha pela visão (getCommitment) e pela função (createCommitment). */
  const repoWith = (r: object) => {
    const db = {
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: r, error: null }) }) }) }),
      rpc: async () => ({ data: { commitment: r, record: null }, error: null }),
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) =>
    p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message] : String(e)));
  const create = (r: object) => repoWith(r).createCommitment('chave-0001', 'ctx', { description: 'Internet', amountCents: 15000, dueOn: '2026-10-15', category: null });

  it('aberta sem gasto e paga com gasto', async () => {
    expect((await repoWith(row).getCommitment('c1'))!.payment).toBeNull();
    const paid = { ...row, status: 'quitado', ...paidCols };
    const expected = { recordId: 'r1', amountCents: 15500, paidOn: '2026-10-07', accountId: 'a1' };
    expect((await repoWith(paid).getCommitment('c1'))!.payment).toEqual(expected);
    expect((await create(paid)).commitment.payment).toEqual(expected);
    // Pagar e desfazer sem o gasto no retorno também são recusados.
    expect(await failure(repoWith(paid).undoCommitmentPayment('chave-0002', 'c1', 1))).toEqual(['desconhecido', 'desconhecido']);
  });

  it('paga sem gasto, aberta com gasto e status desconhecido são recusados', async () => {
    for (const bad of [{ ...row, status: 'quitado' }, { ...row, ...paidCols }, { ...row, status: 'cancelado' }]) {
      expect(await failure(repoWith(bad).getCommitment('c1'))).toEqual(['desconhecido', 'vinculo_inconsistente']);
      expect(await failure(create(bad))).toEqual(['desconhecido', 'vinculo_inconsistente']);
    }
  });

  const avulsa = {
    ...row,
    series_id: null,
    occurrence_number: null,
    series_override: false,
    amount_is_estimate: false,
    series_kind: null,
    series_nature: null,
    series_installment_total: null,
    series_parts_per_year: null,
  };
  const occurrence = {
    ...avulsa,
    series_id: 's1',
    occurrence_number: 13,
    series_override: true,
    amount_is_estimate: true,
    series_kind: 'parcelada',
    series_nature: 'financiamento',
    series_installment_total: 48,
  };
  /** Parcela 3 de um IPTU de 10 parcelas de fevereiro a novembro de 2027. */
  const annualOccurrence = {
    ...occurrence,
    occurrence_number: 3,
    due_on: '2027-04-10',
    series_kind: 'anual',
    series_nature: 'conta',
    series_installment_total: null,
    series_parts_per_year: 10,
  };

  it('ocorrência de série com número, tipo e marcas; conta avulsa sem nenhuma marca de série', async () => {
    expect(await repoWith(occurrence).getCommitment('c1')).toMatchObject({
      series: { id: 's1', number: 13, kind: 'parcelada', nature: 'financiamento', installmentTotal: 48, partsPerYear: null },
      seriesOverride: true,
      amountIsEstimate: true,
    });
    expect(await repoWith(avulsa).getCommitment('c1')).toMatchObject({ series: null, seriesOverride: false, amountIsEstimate: false });
    expect((await create(occurrence)).commitment.series?.number).toBe(13);
    const bad = [
      { ...occurrence, series_kind: null },
      { ...occurrence, series_nature: null },
      { ...occurrence, occurrence_number: null },
      { ...avulsa, occurrence_number: 2 },
      { ...avulsa, series_override: true },
      { ...avulsa, amount_is_estimate: true },
    ];
    for (const r of bad) expect(await failure(repoWith(r).getCommitment('c1'))).toEqual(['desconhecido', 'serie_inconsistente']);
  });

  it('conta do ano: parcelas por ano mapeadas na conta (rótulo com o ano); tipo e parcelas por ano incoerentes são recusados', async () => {
    const c = (await repoWith(annualOccurrence).getCommitment('c1'))!;
    expect(c.series).toEqual({ id: 's1', number: 3, kind: 'anual', nature: 'conta', installmentTotal: null, partsPerYear: 10 });
    expect(occurrenceLabel(c)).toBe('Parcela 3 de 10 de 2027');
    expect((await create(annualOccurrence)).commitment).toEqual(c);
    const single = (await repoWith({ ...annualOccurrence, occurrence_number: 1, due_on: '2027-01-20', series_parts_per_year: 1 }).getCommitment('c1'))!;
    expect([single.series?.partsPerYear, occurrenceLabel(single)]).toEqual([1, 'Conta do ano de 2027']);
    const bad = [
      { ...annualOccurrence, series_parts_per_year: null },
      { ...annualOccurrence, series_parts_per_year: 0 },
      { ...annualOccurrence, series_parts_per_year: 13 },
      { ...annualOccurrence, series_parts_per_year: 2.5 },
      { ...occurrence, series_parts_per_year: 10 },
      { ...occurrence, series_kind: 'mensal', series_nature: 'conta', series_installment_total: null, series_parts_per_year: 1 },
    ];
    for (const r of bad) {
      expect(await failure(repoWith(r).getCommitment('c1'))).toEqual(['desconhecido', 'serie_inconsistente']);
      expect(await failure(create(r))).toEqual(['desconhecido', 'serie_inconsistente']);
    }
  });

  const term = { from_number: 1, description: 'Luz', category: null, amount_cents: 18000, amount_mode: 'variavel', due_day: 12, created_at: '2026-10-07T12:00:00Z' };
  const series = {
    id: 's1',
    context_id: 'ctx',
    kind: 'mensal',
    nature: 'conta',
    first_due_month: '2026-11-01',
    first_number: 1,
    last_number: null,
    installment_total: null,
    currency: 'BRL',
    created_by: 'p1',
    version: 2,
    created_at: '2026-10-07T12:00:00Z',
    updated_at: '2026-10-08T12:00:00Z',
    terms: [term, { ...term, from_number: 3, amount_cents: 19000, amount_mode: 'fixo', due_day: 31 }],
    skipped_numbers: [2],
    paid_count: 1,
    open_count: 1,
    generating: false,
    parts_per_year: null,
    subscription: false,
    subscription_reviewed_on: null,
    subscription_since: null,
  };
  /** IPTU de 10 parcelas por ano desde fevereiro de 2027, como a visão series_items e o objeto series das funções o devolvem. */
  const annualSeries = {
    ...series,
    kind: 'anual',
    first_due_month: '2027-02-01',
    last_number: 30,
    terms: [{ ...term, description: 'IPTU', amount_cents: 18000, due_day: 10 }],
    skipped_numbers: [],
    parts_per_year: 10,
  };

  it('série: mês, vigências, números pulados e generating; sem vigência no primeiro número é recusada', async () => {
    expect(await repoWith(series).getSeries('s1')).toEqual({
      id: 's1',
      contextId: 'ctx',
      kind: 'mensal',
      nature: 'conta',
      firstDueMonth: '2026-11',
      firstNumber: 1,
      lastNumber: null,
      installmentTotal: null,
      partsPerYear: null,
      currency: 'BRL',
      terms: [
        { fromNumber: 1, description: 'Luz', category: null, amountCents: 18000, amountMode: 'variavel', dueDay: 12 },
        { fromNumber: 3, description: 'Luz', category: null, amountCents: 19000, amountMode: 'fixo', dueDay: 31 },
      ],
      skippedNumbers: [2],
      paidCount: 1,
      openCount: 1,
      generating: false,
      subscription: false,
      subscriptionReviewedOn: null,
      subscriptionSince: null,
      createdBy: 'p1',
      version: 2,
      createdAt: '2026-10-07T12:00:00Z',
      updatedAt: '2026-10-08T12:00:00Z',
    });
    for (const bad of [{ ...series, terms: [] }, { ...series, terms: [{ ...term, from_number: 2 }] }]) {
      expect(await failure(repoWith(bad).getSeries('s1'))).toEqual(['desconhecido', 'serie_inconsistente']);
    }
  });

  it('conta do ano: parcelas por ano mapeadas na série; tipo e parcelas por ano incoerentes são recusados', async () => {
    expect(await repoWith(annualSeries).getSeries('s1')).toMatchObject({ kind: 'anual', firstDueMonth: '2027-02', lastNumber: 30, partsPerYear: 10 });
    const bad = [
      { ...annualSeries, parts_per_year: null },
      { ...annualSeries, parts_per_year: 0 },
      { ...annualSeries, parts_per_year: 13 },
      { ...series, parts_per_year: 1 },
      { ...series, kind: 'parcelada', nature: 'financiamento', installment_total: 48, parts_per_year: 10 },
    ];
    for (const r of bad) expect(await failure(repoWith(r).getSeries('s1'))).toEqual(['desconhecido', 'serie_inconsistente']);
  });

  it('contas do ano por RPC: parcelas por ano só na conta do ano; informar e tirar mandam só {id, version}', async () => {
    const calls: [string, Record<string, unknown>][] = [];
    const db = {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return { data: { series: annualSeries, occurrences: [annualOccurrence], changed: 1 }, error: null };
      },
    };
    const repo = new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
    const monthlyInput: SeriesInput = {
      kind: 'mensal',
      nature: 'conta',
      description: 'Luz',
      category: null,
      amountCents: 18000,
      amountMode: 'variavel',
      dueDay: 12,
      firstDueMonth: '2026-11',
      firstNumber: 1,
      installmentTotal: null,
      partsPerYear: null,
      lastMonth: null,
    };
    const annualInput: SeriesInput = { ...monthlyInput, kind: 'anual', description: 'IPTU', dueDay: 10, firstDueMonth: '2027-02', partsPerYear: 10, lastMonth: '2029-11' };
    // Uma conta inteira serve de conjunto afetado: o repositório manda só {id, version}.
    const occurrence = (await repo.createSeries('chave-0003', 'ctx', annualInput)).occurrences[0]!;
    await repo.createSeries('chave-0004', 'ctx', monthlyInput);
    const w = await repo.informSeriesYear('chave-0005', 's1', 3, [occurrence], 18990);
    await repo.skipSeriesYear('chave-0006', 's1', 3, [occurrence]);
    expect(w).toMatchObject({ series: { id: 's1', partsPerYear: 10 }, occurrences: [{ id: 'c1', series: { partsPerYear: 10 } }], changed: 1 });
    expect(calls.map(([fn]) => fn)).toEqual(['create_series', 'create_series', 'inform_series_year', 'skip_series_year']);
    expect(calls[0]![1]).toMatchObject({ p_kind: 'anual', p_first_due_month: '2027-02-01', p_installment_total: null, p_last_month: '2029-11-01', p_parts_per_year: 10 });
    // Sem parcelas por ano, o pedido é o mesmo do Ciclo A (o banco calcula o mesmo hash).
    expect(calls[1]![1]).not.toHaveProperty('p_parts_per_year');
    expect(Object.keys(calls[1]![1])).toHaveLength(13);
    expect(calls[2]![1]).toEqual({
      p_idempotency_key: 'chave-0005',
      p_series_id: 's1',
      p_number: 3,
      p_expected_affected: [{ id: 'c1', version: 1 }],
      p_amount_cents: 18990,
    });
    expect(calls[3]![1]).toEqual({ p_idempotency_key: 'chave-0006', p_series_id: 's1', p_number: 3, p_expected_affected: [{ id: 'c1', version: 1 }] });
  });
});

describe('API real: Seus últimos meses (Ciclo A4, D-030)', () => {
  // Ana, no fim desta suíte, volta a anotar só em 20/05/2033 (a última anotação dela aqui é de 2030): a montagem da
  // sequência R (spec3 §2.3) com as datas sete anos à frente, mais Academia para "Não houve". Ana ainda tem os gastos
  // fixos e as contas do ano dos ciclos anteriores, então as contagens da revisão são conferidas com o core (paridade)
  // e os números da sequência R nas séries criadas aqui. Bruno é a pessoa de fora. Pessoas e contas fictícias.
  const SETUP = '2033-05-20';
  const R1 = '2033-10-07';
  const OCT15 = '2033-10-15';
  const NOV29 = '2033-11-29';
  const at = (today: IsoDate) => repoFor(ANA, today);
  const bruno = repoFor(BRUNO, R1);
  let ctx = '';
  let account = '';
  let aluguel: CommitmentSeries;
  let luz: CommitmentSeries;
  let carro: CommitmentSeries;
  let academia: CommitmentSeries;

  const monthly = (description: string, reais: number, dueDay: number, amountMode: AmountMode = 'fixo', category = 'Moradia'): SeriesInput => ({
    kind: 'mensal',
    nature: 'conta',
    description,
    category,
    amountCents: cents(reais),
    amountMode,
    dueDay,
    firstDueMonth: '2033-05',
    firstNumber: 1,
    installmentTotal: null,
    partsPerYear: null,
    lastMonth: null,
  });
  const payment = (amountCents: Cents, paidOn: IsoDate, category: string | null = 'Moradia'): PaymentInput => ({ accountId: account, amountCents, paidOn, category });
  const record = (today: IsoDate, kind: RecordKind, description: string, amountCents: Cents, occurredOn: IsoDate) =>
    at(today).createRecord(newOperationKey(), ctx, kind, { accountId: account, amountCents, occurredOn, description, category: null });
  /** Recebido, Pago e Diferença do mês pelo core sobre listRecords. */
  const month = async (m: IsoMonth, today = R1) => {
    const s = summarizeMonth(await at(today).listRecords(ctx, m), ctx, m);
    return [s.receivedCents, s.paidCents, s.differenceCents];
  };
  /** months_overview pela API igual ao core (monthsOverview) sobre os registros de listRecords de cada mês. */
  const overviewMatchesCore = async (from: IsoMonth, to: IsoMonth, today = R1) => {
    const repo = at(today);
    const records: FinancialRecord[] = [];
    for (let m = from; m <= to; m = addMonths(m, 1)) records.push(...(await repo.listRecords(ctx, m)));
    const api = await repo.monthsOverview(ctx, from, to);
    expect(api).toEqual(monthsOverview(records, ctx, from, to));
    return api;
  };
  /** listCommitmentsDueBetween igual às contas de listCommitments de cada mês com vencimento no próprio mês. */
  const dueBetweenMatches = async (from: IsoMonth, to: IsoMonth, today = R1) => {
    const repo = at(today);
    const expected: Commitment[] = [];
    for (let m = from; m <= to; m = addMonths(m, 1)) expected.push(...(await repo.listCommitments(ctx, m)).filter((c) => monthOf(c.dueOn) === m));
    expected.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    const api = await repo.listCommitmentsDueBetween(ctx, from, to);
    expect(api.map((c) => c.id)).toEqual(expected.map((c) => c.id));
    expect(api).toEqual(expected);
    return api;
  };
  const review = async (today: IsoDate) => {
    const r = await loadReturnReview(at(today), ctx, today);
    return r;
  };
  /** Linhas da revisão de uma série (todas as de meses fechados e do mês atual). */
  const rowsOf = (rv: ReturnReview, s: CommitmentSeries) =>
    [...rv.months.flatMap((m) => m.rows), ...rv.current.rows].filter((r) => r.series?.id === s.id);
  const rowAt = (rv: ReturnReview, s: CommitmentSeries, n: number) => rowsOf(rv, s).find((r) => r.series!.number === n)!;
  /** I1: conta paga se e somente se há gasto vivo vinculado, com o mesmo valor, data e conta. */
  const checkPaid = async (c: Commitment, today = R1) => {
    expect(c.status).toBe('quitado');
    const r = (await at(today).getRecord(c.payment!.recordId))!;
    expect([r.kind, r.commitmentId, r.amountCents, r.occurredOn, r.accountId]).toEqual([
      'despesa',
      c.id,
      c.payment!.amountCents,
      c.payment!.paidOn,
      c.payment!.accountId,
    ]);
  };
  /** "Já paguei" pela revisão: em aberto, paga; sem conta registrada, cria (K1) e paga (K2). */
  const paid = async (row: ReviewRow, amountCents = row.amountCents, paidOn = row.dueOn) => {
    const repo = at(R1);
    const target = row.commitment ?? (await repo.createSeriesOccurrence(newOperationKey(), row.series!.id, row.seriesVersion!, row.series!.number, 'aberta')).commitment;
    const w = await repo.payCommitment(newOperationKey(), target.id, target.version, payment(amountCents, paidOn, row.category));
    await checkPaid(w.commitment);
    return w.commitment;
  };

  beforeAll(async () => {
    const space = (await at(SETUP).getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
  });

  it('montagem em 20/05/2033: a primeira anotação depois de anos grava a ausência; gerar e ler não mexem na atividade', async () => {
    const before = await at(SETUP).getReturnReviewState(ctx);
    expect(before.mark).toBeNull();
    const last = before.activity!.lastWriteOn;
    expect(last < '2031-01-01').toBe(true);
    // A revisão de quem não anota há anos começa no corte de 11 meses (sem nenhuma anotação nova ainda).
    const window = returnWindow(before, SETUP)!;
    expect([window.kind, window.anchor, window.fromMonth, window.toMonth, window.cutBefore]).toEqual(['ausencia', last, '2032-06', '2033-04', '2032-06']);
    await checkedSync(ANA, ctx, SETUP);
    expect(await at(SETUP).getReturnReviewState(ctx)).toEqual(before);

    aluguel = (await at(SETUP).createSeries(newOperationKey(), ctx, monthly('Aluguel', 2500, 5))).series;
    // Primeira anotação depois da ausência longa: de `last` a 20/05/2033.
    expect((await at(SETUP).getReturnReviewState(ctx)).activity).toEqual({ lastWriteOn: SETUP, absenceFromOn: last, absenceUntilOn: SETUP });
    luz = (await at(SETUP).createSeries(newOperationKey(), ctx, monthly('Luz', 180, 12, 'variavel'))).series;
    const carroW = await at(SETUP).createSeries(newOperationKey(), ctx, {
      kind: 'parcelada',
      nature: 'financiamento',
      description: 'Financiamento do carro',
      category: 'Transporte',
      amountCents: 85000,
      amountMode: 'fixo',
      dueDay: 10,
      firstDueMonth: '2033-05',
      firstNumber: 8,
      installmentTotal: 48,
      partsPerYear: null,
      lastMonth: null,
    });
    carro = carroW.series;
    academia = (await at(SETUP).createSeries(newOperationKey(), ctx, monthly('Academia', 120, 15, 'fixo', 'Saúde'))).series;
    expect(carroW.occurrences.map((c) => [c.series!.number, c.dueOn])).toEqual([
      [8, '2033-05-10'],
      [9, '2033-06-10'],
    ]);
    const occ = async (s: CommitmentSeries, n: number) => byNumber(await at(SETUP).listSeriesOccurrences(s.id), n);
    const pay = (c: Commitment, amountCents: Cents) => at(SETUP).payCommitment(newOperationKey(), c.id, c.version, payment(amountCents, c.dueOn));
    await pay(await occ(aluguel, 1), 250000);
    await pay(await occ(luz, 1), 16530);
    await pay(await occ(carro, 8), 85000);
    await pay(await occ(academia, 1), 12000);
    await record(SETUP, 'receita', 'Salário', 600000, '2033-05-01');
    await record(SETUP, 'despesa', 'Mercado', 125000, '2033-05-15');
    expect(await month('2033-05', SETUP)).toEqual([600000, 488530, 111470]);
    await overviewMatchesCore('2033-05', '2033-05', SETUP);
    // Nenhuma anotação nova muda as pontas da ausência; ninguém além de Ana lê a atividade dela.
    expect((await at(SETUP).getReturnReviewState(ctx)).activity).toEqual({ lastWriteOn: SETUP, absenceFromOn: last, absenceUntilOn: SETUP });
    expect(await bruno.getReturnReviewState(ctx)).toEqual({ activity: null, mark: null });
  });

  it('R1 em 07/10/2033: revisão "ausência" de maio a setembro, igual ao core; lacunas de julho e agosto; progresso do carro', async () => {
    await checkedSync(ANA, ctx, R1);
    const { state, review: rv } = await review(R1);
    expect(state.activity!.lastWriteOn).toBe(SETUP);
    const w = rv!.window;
    expect([w.kind, w.anchor, w.returnedOn, w.fromMonth, w.toMonth, w.currentMonth, w.cutBefore]).toEqual([
      'ausencia',
      SETUP,
      null,
      '2033-05',
      '2033-09',
      '2033-10',
      null,
    ]);
    expect(returnBannerText(rv!)!.body).toMatch(/^Sua última anotação foi em 20\/05\/2033\. Desde então: /);
    // Paridade: as três leituras da revisão pela API são as do core sobre as listas de sempre.
    const overview = await overviewMatchesCore('2033-05', '2033-09');
    const commitments = await dueBetweenMatches('2033-05', '2033-10');
    const series = await at(R1).listSeries(ctx);
    expect(rv).toEqual(buildReturnReview(w, overview, commitments, series, R1));
    expect(overview.map((o) => [o.month, o.receivedCount, o.receivedCents, o.paidCount, o.paidCents])).toEqual([
      ['2033-05', 1, 600000, 5, 488530],
      ['2033-06', 0, 0, 0, 0],
      ['2033-07', 0, 0, 0, 0],
      ['2033-08', 0, 0, 0, 0],
      ['2033-09', 0, 0, 0, 0],
    ]);

    // Séries da sequência R: junho e setembro em aberto, julho e agosto sem conta registrada, outubro com o Aluguel vencido.
    const states = (s: CommitmentSeries) => rowsOf(rv!, s).map((r) => [r.series!.number, r.state, r.dueOn, r.amountCents, r.amountIsEstimate]);
    expect(states(aluguel)).toEqual([
      [2, 'aberta', '2033-06-05', 250000, false],
      [3, 'sem_conta', '2033-07-05', 250000, false],
      [4, 'sem_conta', '2033-08-05', 250000, false],
      [5, 'aberta', '2033-09-05', 250000, false],
      [6, 'aberta', '2033-10-05', 250000, false],
    ]);
    expect(states(luz)).toEqual([
      [2, 'aberta', '2033-06-12', 18000, true],
      [3, 'sem_conta', '2033-07-12', 18000, true],
      [4, 'sem_conta', '2033-08-12', 18000, true],
      [5, 'aberta', '2033-09-12', 18000, true],
    ]);
    expect(states(carro).map(([n, st, due]) => [n, st, due])).toEqual([
      [9, 'aberta', '2033-06-10'],
      [10, 'sem_conta', '2033-07-10'],
      [11, 'sem_conta', '2033-08-10'],
      [12, 'aberta', '2033-09-10'],
    ]);
    expect(rowAt(rv!, carro, 10).label).toBe('Parcela 10 de 48');
    expect(rowAt(rv!, aluguel, 6).month).toBe('2033-10');
    // seriesGapsInRange sobre listSeries e listCommitmentsDueBetween: as mesmas lacunas da revisão.
    for (const s of [aluguel, luz, carro, academia]) {
      const live = series.find((x) => x.id === s.id)!;
      expect(seriesGapsInRange(live, commitments, '2033-05', '2033-09')).toEqual(rowsOf(rv!, s).filter((r) => r.state === 'sem_conta'));
    }

    // Carro: pagas antes 7, no Clarevo 1, sem conta registrada 2, faltam 38.
    const c = (await at(R1).getSeries(carro.id))!;
    const occ = await at(R1).listSeriesOccurrences(carro.id);
    const open = await at(R1).listOpenSeriesOccurrences(carro.id);
    const progress = installmentProgress(c, occ, open, R1);
    expect([progress.paidBefore, progress.paidInApp, missingMonths(c, occ, R1).length, progress.remaining]).toEqual([7, 1, 2, 38]);
    await checkedToPay(ANA, ctx, '2033-10', R1);
  });

  it('create_series_occurrence: cada lacuna é aceita, com a vigência do número; número que não é lacuna dá ocorrencia_existente', async () => {
    const rv = (await review(R1)).review!;
    const repo = at(R1);
    // Academia: "Não houve" em julho e agosto grava os números 3 e 4 como excluídos só naquele mês.
    for (const n of [3, 4]) {
      const row = rowAt(rv, academia, n);
      const w = await repo.createSeriesOccurrence(newOperationKey(), academia.id, row.seriesVersion!, n, 'nao_houve');
      expect([w.commitment.series!.number, w.commitment.dueOn, w.commitment.status, w.record]).toEqual([n, row.dueOn, 'aberto', null]);
    }
    const ac = (await repo.getSeries(academia.id))!;
    expect(ac.skippedNumbers).toEqual([3, 4]);
    expect(ac.version).toBe(academia.version);
    expect(seriesGapsInRange(ac, await repo.listCommitmentsDueBetween(ctx, '2033-05', '2033-10'), '2033-05', '2033-09')).toEqual([]);

    // "Ainda não paguei" na Luz de agosto: a conta fica em aberto, com a vigência do número (estimada) e a autoria da série.
    const luzAug = rowAt(rv, luz, 4);
    const open = (await repo.createSeriesOccurrence(newOperationKey(), luz.id, luzAug.seriesVersion!, 4, 'aberta')).commitment;
    expect([open.series!.number, open.dueOn, open.amountCents, open.amountIsEstimate, open.description, open.category, open.status, open.version, open.createdBy, open.payment]).toEqual([
      4,
      '2033-08-12',
      18000,
      true,
      'Luz',
      'Moradia',
      'aberto',
      1,
      luz.createdBy,
      null,
    ]);

    // Número que já tem conta (viva, paga, em aberto ou excluída só naquele mês): ocorrencia_existente, com chave nova.
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), academia.id, academia.version, 3, 'aberta'))).toBe('ocorrencia_existente');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), luz.id, luz.version, 4, 'aberta'))).toBe('ocorrencia_existente');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 5, 'aberta'))).toBe('ocorrencia_existente');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 1, 'aberta'))).toBe('ocorrencia_existente');
    // Mês atual e seguinte: mes_fora_da_revisao (antes de conferir se existe); antes do primeiro número: numero_fora_da_serie.
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 6, 'aberta'))).toBe('mes_fora_da_revisao');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 7, 'aberta'))).toBe('mes_fora_da_revisao');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), carro.id, carro.version, 7, 'aberta'))).toBe('numero_fora_da_serie');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version + 1, 3, 'aberta'))).toBe('versao_desatualizada');
    expect(await err(repo.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 3, 'talvez' as OccurrenceMode))).toBe('modo_invalido');
    // Outra pessoa: a série de Ana não existe para Bruno.
    expect(await err(bruno.createSeriesOccurrence(newOperationKey(), aluguel.id, aluguel.version, 3, 'aberta'))).toBe('nao_encontrado');
    expect(await err(bruno.monthsOverview(ctx, '2033-05', '2033-09'))).toBe('sem_permissao');
    expect(await bruno.listCommitmentsDueBetween(ctx, '2033-05', '2033-10')).toEqual([]);
    // Período inválido antes da permissão (como em month_totals).
    expect(await err(repo.monthsOverview(ctx, '2032-09', '2033-09'))).toBe('periodo_invalido');
    expect(await err(repo.monthsOverview(ctx, '2033-09', '2033-05'))).toBe('periodo_invalido');
    expect(await err(bruno.monthsOverview(ctx, '2032-09', '2033-09'))).toBe('periodo_invalido');
  });

  it('reconciliação depois de falha de rede: findCommitmentOperation reconhece criar_ocorrencia; repetir a chave devolve a mesma conta', async () => {
    const rv = (await review(R1)).review!;
    const row = rowAt(rv, carro, 11);
    expect(row.state).toBe('sem_conta');
    const key = newOperationKey();
    const lost = new SupabaseRepository(clientFor(ANA, R1, lostResponse), { id: ANA });
    expect(await err(lost.createSeriesOccurrence(key, carro.id, row.seriesVersion!, 11, 'aberta'))).toBe('rede');
    const repo = at(R1);
    const op = (await repo.findCommitmentOperation(key))!;
    expect([op.action, op.recordId]).toEqual(['criar_ocorrencia', null]);
    expect(await repo.findSeriesOperation(key)).toBeNull();
    expect(await repo.findOperation(key)).toBeNull();
    const created = (await repo.getCommitment(op.commitmentId))!;
    expect([created.series!.number, created.dueOn, created.amountCents, created.status]).toEqual([11, '2033-08-10', 85000, 'aberto']);
    const again = await repo.createSeriesOccurrence(key, carro.id, row.seriesVersion!, 11, 'aberta');
    expect(again.commitment).toEqual(created);
    expect(await err(repo.createSeriesOccurrence(key, carro.id, row.seriesVersion!, 11, 'nao_houve'))).toBe('chave_reutilizada');
    // Depois de pagar, a repetição devolve o estado atual (paga), sem criar outra conta; I1 vale.
    const w = await repo.payCommitment(newOperationKey(), created.id, created.version, payment(85000, created.dueOn, 'Transporte'));
    await checkPaid(w.commitment);
    expect((await repo.createSeriesOccurrence(key, carro.id, row.seriesVersion!, 11, 'aberta')).commitment).toEqual(w.commitment);
  });

  it('R5 · Atualizar agora: mês a mês, como a tela; totais da sequência R e decisão "atualizou"', async () => {
    let rv = (await review(R1)).review!;
    // Junho: lote (Aluguel e carro em aberto), Luz 171,90 e Salário com "Dia" 1.
    await paid(rowAt(rv, aluguel, 2));
    await paid(rowAt(rv, carro, 9));
    await paid(rowAt(rv, luz, 2), 17190);
    await record(R1, 'receita', 'Salário', 600000, '2033-06-01');
    // Julho: lote com criação, Luz 179,90 criada e paga, Salário.
    await paid(rowAt(rv, aluguel, 3));
    await paid(rowAt(rv, carro, 10));
    await paid(rowAt(rv, luz, 3), 17990);
    await record(R1, 'receita', 'Salário', 600000, '2033-07-01');
    // Agosto: lote (carro já pago na reconciliação); Luz "Ainda não paguei" já registrada; recebimentos pulados.
    await paid(rowAt(rv, aluguel, 4));
    // Setembro e este mês.
    await paid(rowAt(rv, aluguel, 5));
    await paid(rowAt(rv, carro, 12));
    await paid(rowAt(rv, luz, 5), 19420);
    await record(R1, 'receita', 'Salário', 600000, '2033-09-01');
    await paid(rowAt(rv, aluguel, 6));

    expect(await month('2033-06')).toEqual([600000, 352190, 247810]);
    expect(await month('2033-07')).toEqual([600000, 352990, 247010]);
    expect(await month('2033-08')).toEqual([0, 335000, -335000]);
    expect(await month('2033-09')).toEqual([600000, 354420, 245580]);
    expect((await month('2033-10'))[1]).toBe(250000);
    await overviewMatchesCore('2033-05', '2033-09');
    await dueBetweenMatches('2033-05', '2033-10');
    expect(emptyMonthCaption(summarizeMonth(await at(R1).listRecords(ctx, '2033-08'), ctx, '2033-08'), '2033-08', '2033-10')).toBe(
      'Nenhum recebimento anotado em agosto.',
    );

    // Carro: pagas antes 7, no Clarevo 5, sem conta 0, faltam 36; parcela 13 em 10/10/2033; última em 10/09/2036.
    const c = (await at(R1).getSeries(carro.id))!;
    const occ = await at(R1).listSeriesOccurrences(carro.id);
    const open = await at(R1).listOpenSeriesOccurrences(carro.id);
    const progress = installmentProgress(c, occ, open, R1);
    expect([c.paidCount, progress.paidBefore, progress.paidInApp, missingMonths(c, occ, R1).length, progress.remaining, progress.lastDueOn]).toEqual([
      5,
      7,
      5,
      0,
      36,
      '2036-09-10',
    ]);
    expect(byNumber(open, 13).dueOn).toBe('2033-10-10');

    // Depois das ações, a revisão é "volta" (a primeira anotação depois da ausência foi hoje), com a mesma âncora.
    const after = await review(R1);
    rv = after.review!;
    expect([rv.window.kind, rv.window.anchor, rv.window.returnedOn]).toEqual(['volta', SETUP, R1]);
    expect(after.state.activity).toEqual({ lastWriteOn: R1, absenceFromOn: SETUP, absenceUntilOn: R1 });
    // Das séries da sequência, continuam para conferir só contas em aberto (Luz de agosto e Academia de junho e
    // setembro); nenhuma lacuna.
    expect([aluguel, luz, carro, academia].flatMap((s) => rowsOf(rv, s)).map((r) => [r.description, r.state, r.dueOn])).toEqual([
      ['Luz', 'aberta', '2033-08-12'],
      ['Academia', 'aberta', '2033-06-15'],
      ['Academia', 'aberta', '2033-09-15'],
    ]);
    await checkedToPay(ANA, ctx, '2033-10', R1);

    // Concluir: decide 'atualizou' com o último mês fechado; a revisão some e a atividade não muda.
    const key = newOperationKey();
    const mark = await at(R1).decideReturnReview(key, ctx, reviewExpectedVersion(after.state), lastClosedMonth(R1), reviewDecision(true));
    expect(mark).toEqual({ reviewedThrough: '2033-09', decision: 'atualizou', decidedOn: R1, version: 1 });
    expect(await at(R1).getReturnReviewState(ctx)).toEqual({ activity: after.state.activity, mark });
    expect((await review(R1)).review).toBeNull();
    // Repetição devolve a marca atual; mesma chave com outro pedido é recusada.
    expect(await at(R1).decideReturnReview(key, ctx, 0, '2033-09', 'atualizou')).toEqual(mark);
    expect(await err(at(R1).decideReturnReview(key, ctx, 0, '2033-09', 'seguiu'))).toBe('chave_reutilizada');
  });

  it('R6 · decisão: versão, mês e decisão conferidos; o mês revisado nunca recua; só a própria pessoa decide e lê', async () => {
    const repo = at(R1);
    expect(await err(repo.decideReturnReview(newOperationKey(), ctx, 0, '2033-09', 'seguiu'))).toBe('versao_desatualizada');
    expect(await err(repo.decideReturnReview(newOperationKey(), ctx, 1, '2033-10', 'seguiu'))).toBe('mes_invalido');
    expect(await err(repo.decideReturnReview(newOperationKey(), ctx, 1, '2032-10', 'seguiu'))).toBe('mes_invalido');
    expect(await err(repo.decideReturnReview(newOperationKey(), ctx, 1, '2033-09', 'talvez' as ReturnDecision))).toBe('decisao_invalida');
    expect(await err(bruno.decideReturnReview(newOperationKey(), ctx, 1, '2033-09', 'seguiu'))).toBe('sem_permissao');
    // Seguir com agosto: reviewed_through continua setembro; a versão sobe.
    const mark = await repo.decideReturnReview(newOperationKey(), ctx, 1, '2033-08', 'seguiu');
    expect(mark).toEqual({ reviewedThrough: '2033-09', decision: 'seguiu', decidedOn: R1, version: 2 });
    expect((await repo.getReturnReviewState(ctx)).mark).toEqual(mark);
    expect(await bruno.getReturnReviewState(ctx)).toEqual({ activity: null, mark: null });
    // A marca de Bruno no próprio espaço é dele (começa na versão 0); a de Ana não aparece para ele.
    const brunoCtx = (await bruno.getSpace())!.personalContextId;
    expect((await bruno.getReturnReviewState(brunoCtx)).mark).toBeNull();
  });

  it('R3 e R4: nova anotação logo depois da decisão não traz a faixa; 45 dias depois, a revisão volta só com outubro', async () => {
    await record(OCT15, 'despesa', 'Mercado', 30000, OCT15);
    const r3 = await review(OCT15);
    expect(r3.state.activity).toEqual({ lastWriteOn: OCT15, absenceFromOn: SETUP, absenceUntilOn: R1 });
    expect(r3.review).toBeNull();
    await checkedSync(ANA, ctx, NOV29);
    const r4 = (await review(NOV29)).review!;
    const w = r4.window;
    expect([w.kind, w.anchor, w.fromMonth, w.toMonth, w.cutBefore]).toEqual(['ausencia', OCT15, '2033-10', '2033-10', null]);
    expect(r4.months.map((m) => m.month)).toEqual(['2033-10']);
    // Academia: os números excluídos só naquele mês nunca voltam, nem com a geração de novembro.
    const academiaRows = await at(NOV29).listCommitmentsDueBetween(ctx, '2033-07', '2033-08');
    expect(academiaRows.filter((c) => c.series?.id === academia.id)).toEqual([]);
    expect((await at(NOV29).getSeries(academia.id))!.skippedNumbers).toEqual([3, 4]);
  });
});

describe('conversor da revisão dos últimos meses', () => {
  // Sem rede: os argumentos das funções do Ciclo A4 e a leitura das linhas (mês AAAA-MM-01 ↔ AAAA-MM).
  const calls: [string, Record<string, unknown>][] = [];
  const mark = { reviewed_through: '2026-09-01', decision: 'seguiu', decided_on: '2026-10-07', version: 1 };
  // O que a API devolve de months_overview e de set_month_check e clear_month_check neste bloco (mudado pelos casos de "Conferi este mês").
  let overviewRows: object[] = [{ month: '2026-05-01', received_count: 1, received_cents: 600000, paid_count: 4, paid_cents: 476530 }];
  let monthCheckRow: object | null = null;
  const fake = (activity: object | null, review: object | null) => {
    const db = {
      from: (table: string) => {
        const query = {
          select: () => query,
          eq: () => query,
          maybeSingle: async () => ({ data: table === 'context_activity' ? activity : review, error: null }),
        };
        return query;
      },
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        if (fn === 'months_overview') return { data: overviewRows, error: null };
        if (fn === 'set_month_check' || fn === 'clear_month_check') return { data: monthCheckRow, error: null };
        if (fn === 'decide_return_review') return { data: { person_id: 'p1', context_id: 'ctx', ...mark, created_at: 'x', updated_at: 'x' }, error: null };
        return { data: null, error: { message: 'ocorrencia_existente', code: 'PT409' } };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message] : String(e)));

  it('atividade e marca: datas do banco, mês revisado como AAAA-MM; sem linha, null', async () => {
    const activity = { last_write_on: '2026-10-07', absence_from_on: '2026-05-20', absence_until_on: '2026-10-07' };
    expect(await fake(activity, mark).getReturnReviewState('ctx')).toEqual({
      activity: { lastWriteOn: '2026-10-07', absenceFromOn: '2026-05-20', absenceUntilOn: '2026-10-07' },
      mark: { reviewedThrough: '2026-09', decision: 'seguiu', decidedOn: '2026-10-07', version: 1 },
    });
    expect(await fake(null, null).getReturnReviewState('ctx')).toEqual({ activity: null, mark: null });
    // Ausência com uma ponta só, mês revisado fora do dia 1 ou decisão desconhecida: recusados (nunca uma faixa errada).
    expect(await failure(fake({ ...activity, absence_until_on: null }, null).getReturnReviewState('ctx'))).toEqual(['desconhecido', 'atividade_inconsistente']);
    expect(await failure(fake(null, { ...mark, reviewed_through: '2026-09-15' }).getReturnReviewState('ctx'))).toEqual(['desconhecido', 'revisao_inconsistente']);
    expect(await failure(fake(null, { ...mark, decision: 'talvez' }).getReturnReviewState('ctx'))).toEqual(['desconhecido', 'revisao_inconsistente']);
  });

  it('argumentos: meses como AAAA-MM-01; create_series_occurrence com os cinco parâmetros; códigos novos reconhecidos', async () => {
    calls.length = 0;
    const repo = fake(null, null);
    expect(await repo.monthsOverview('ctx', '2026-05', '2026-09')).toEqual([
      { month: '2026-05', receivedCount: 1, receivedCents: 600000, paidCount: 4, paidCents: 476530, receivedChecked: false, paidChecked: false, receivedCheckVersion: 0, paidCheckVersion: 0, cardPurchaseCount: 0 },
    ]);
    expect(await repo.decideReturnReview('chave-0007', 'ctx', 0, '2026-09', 'seguiu')).toEqual({
      reviewedThrough: '2026-09',
      decision: 'seguiu',
      decidedOn: '2026-10-07',
      version: 1,
    });
    expect(await failure(repo.createSeriesOccurrence('chave-0008', 's1', 3, 7, 'nao_houve'))).toEqual(['ocorrencia_existente', 'ocorrencia_existente']);
    expect(calls).toEqual([
      ['months_overview', { p_context_id: 'ctx', p_from: '2026-05-01', p_to: '2026-09-01' }],
      ['decide_return_review', { p_idempotency_key: 'chave-0007', p_context_id: 'ctx', p_expected_version: 0, p_reviewed_through: '2026-09-01', p_decision: 'seguiu' }],
      ['create_series_occurrence', { p_idempotency_key: 'chave-0008', p_series_id: 's1', p_expected_version: 3, p_number: 7, p_mode: 'nao_houve' }],
    ]);
  });

  it('"Conferi este mês" (D-060): as marcas de months_overview, os cinco argumentos de set_month_check e clear_month_check e o resultado', async () => {
    calls.length = 0;
    // As marcas que valem vêm do banco, com a versão da linha e as compras no cartão do mês; ausentes ou nulas (banco antes da 0016) valem
    // false, 0 e 0, e só true vale.
    overviewRows = [
      { month: '2026-06-01', received_count: 0, received_cents: 0, paid_count: 0, paid_cents: 0, received_checked: true, paid_checked: false, received_check_version: 3, paid_check_version: 2, card_purchase_count: 0 },
      { month: '2026-07-01', received_count: 0, received_cents: 0, paid_count: 2, paid_cents: 900, received_checked: null, paid_checked: true, received_check_version: null, paid_check_version: 1, card_purchase_count: 2 },
    ];
    const repo = fake(null, null);
    expect(await repo.monthsOverview('ctx', '2026-06', '2026-07')).toEqual([
      { month: '2026-06', receivedCount: 0, receivedCents: 0, paidCount: 0, paidCents: 0, receivedChecked: true, paidChecked: false, receivedCheckVersion: 3, paidCheckVersion: 2, cardPurchaseCount: 0 },
      { month: '2026-07', receivedCount: 0, receivedCents: 0, paidCount: 2, paidCents: 900, receivedChecked: false, paidChecked: true, receivedCheckVersion: 0, paidCheckVersion: 1, cardPurchaseCount: 2 },
    ]);
    monthCheckRow = { context_id: 'ctx', month: '2026-08-01', kind: 'pagamentos', checked: true, version: 1, checked_at: '2026-10-07T12:00:00Z' };
    expect(await repo.setMonthCheck('chave-1001', 'ctx', '2026-08', 'pagamentos', 0)).toEqual({
      contextId: 'ctx',
      month: '2026-08',
      kind: 'pagamentos',
      checked: true,
      version: 1,
      checkedAt: '2026-10-07T12:00:00Z',
    });
    // Desmarcar devolve a linha desligada, com a versão seguinte e sem hora.
    monthCheckRow = { context_id: 'ctx', month: '2026-08-01', kind: 'recebimentos', checked: false, version: 2, checked_at: null };
    expect(await repo.clearMonthCheck('chave-1002', 'ctx', '2026-08', 'recebimentos', 1)).toEqual({
      contextId: 'ctx',
      month: '2026-08',
      kind: 'recebimentos',
      checked: false,
      version: 2,
      checkedAt: null,
    });
    expect(calls).toEqual([
      ['months_overview', { p_context_id: 'ctx', p_from: '2026-06-01', p_to: '2026-07-01' }],
      ['set_month_check', { p_context: 'ctx', p_month: '2026-08-01', p_kind: 'pagamentos', p_key: 'chave-1001', p_version: 0 }],
      ['clear_month_check', { p_context: 'ctx', p_month: '2026-08-01', p_kind: 'recebimentos', p_key: 'chave-1002', p_version: 1 }],
    ]);
    // Resultado vazio ou fora da forma (mês fora do dia 1, tipo desconhecido, "checked" que não é verdadeiro ou falso): nunca uma marca inventada.
    for (const bad of [null, { ...(monthCheckRow as object), month: '2026-08-15' }, { ...(monthCheckRow as object), kind: 'gastos' }, { ...(monthCheckRow as object), checked: 'sim' }]) {
      monthCheckRow = bad;
      const out = await failure(repo.setMonthCheck('chave-1003', 'ctx', '2026-08', 'pagamentos', 0));
      expect(out?.[0]).toBe('desconhecido');
    }
    overviewRows = [{ month: '2026-05-01', received_count: 1, received_cents: 600000, paid_count: 4, paid_cents: 476530 }];
  });

  it('os códigos novos voltam com o nome (mes_com_registros, mes_invalido, tipo_invalido, versao_desatualizada com a versão atual)', async () => {
    const withError = (message: string, details: string | null = null) =>
      new SupabaseRepository(
        { rpc: async () => ({ data: null, error: { message, code: 'PT409', details } }) } as unknown as SupabaseClient,
        { id: 'p1' },
      );
    for (const code of ['mes_com_registros', 'mes_invalido', 'tipo_invalido', 'sem_permissao', 'chave_reutilizada'] as const) {
      expect(await failure(withError(code).setMonthCheck('chave-1004', 'ctx', '2026-08', 'pagamentos', 0))).toEqual([code, code]);
    }
    const stale = await withError('versao_desatualizada', 'versao_atual=1').setMonthCheck('chave-1005', 'ctx', '2026-08', 'pagamentos', 0).catch((e: RepoError) => e);
    expect([(stale as RepoError).code, (stale as RepoError).detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
  });
});

// ---------------------------------------------------------------------------
// Ciclo B · renda comprometida (D-026)
// ---------------------------------------------------------------------------

/** Linha de month_committed pela API (bigint como número; datas AAAA-MM-DD). */
interface CommittedRow {
  fixed_cents: number;
  annual_cents: number;
  installment_cents: number;
  debt_cents: number;
  other_cents: number;
  committed_cents: number;
  paid_part_cents: number;
  open_part_cents: number;
  estimated_open_cents: number;
  overdue_before_cents: number;
  reference_cents: number | null;
  reference_from: string | null;
  reference_varies: boolean | null;
  outside_cents: number | null;
  committed_permille: number | null;
  debt_permille: number | null;
  fixed_permille: number | null;
  annual_permille: number | null;
  installment_permille: number | null;
  other_permille: number | null;
}

/**
 * Os números de um mês, em quatro grupos: [fixos, contas do ano, parcelamentos, dívidas, outras, comprometido],
 * [pago, em aberto, estimado, vencidas antes], [referência, a partir de, fora dos compromissos] e os milésimos
 * [comprometido, dívidas, fixos, contas do ano, parcelamentos, outras].
 */
const committedShape = (s: CommittedSummary) => [
  [s.fixedCents, s.annualCents, s.installmentCents, s.debtCents, s.otherCents, s.committedCents],
  [s.paidPartCents, s.openPartCents, s.estimatedOpenCents, s.overdueBeforeCents],
  [s.referenceCents, s.referenceFrom, s.outsideCents],
  [s.committedPermille, s.debtPermille, s.fixedPermille, s.annualPermille, s.installmentPermille, s.otherPermille],
];

const NO_PERMILLE = [null, null, null, null, null, null];

describe('API real: renda comprometida (Ciclo B, D-026)', () => {
  // Bruno refaz a demonstração um ano antes dos blocos anteriores (hoje 07/10/2025), num período em que ele não tem nenhum
  // dado: os números da spec (52,5%, 63,8%, 69,0%...) valem em qualquer ano, e os de 2026 em diante dos outros blocos ficam
  // fora do mês, dos próximos meses e das sugestões. Ana é a pessoa de fora. Pessoas e contas fictícias.
  const T0 = '2025-10-07';
  const AUG = '2025-08';
  const SEP = '2025-09';
  const OCT = '2025-10';
  const NOV = '2025-11';
  const at = (today: IsoDate = T0) => repoFor(BRUNO, today);
  const ana = repoFor(ANA, T0);
  let ctx = '';
  let account = '';
  let internet: Commitment;
  let aluguel: CommitmentSeries;
  let refSep: IncomeReference;
  // O que a sequência acrescenta à base e a limpeza final desfaz.
  let conserto: Commitment;
  let gas: Commitment;
  let aluguelNov: Commitment;
  let mercado200: FinancialRecord;
  let cafe: FinancialRecord;

  const record = (kind: RecordKind, description: string, reais: number, occurredOn: IsoDate, category: string | null) =>
    at().createRecord(newOperationKey(), ctx, kind, { accountId: account, amountCents: cents(reais), occurredOn, description, category });
  const pay = (c: Commitment, amountCents: Cents, paidOn: IsoDate) =>
    at().payCommitment(newOperationKey(), c.id, c.version, { accountId: account, amountCents, paidOn, category: 'Moradia' });
  const setRef = (fromMonth: IsoMonth, expectedVersion: number, reais: number, varies = false) =>
    at().setIncomeReference(newOperationKey(), ctx, fromMonth, expectedVersion, cents(reais), varies);
  const totals = async (month: IsoMonth) => {
    const s = summarizeMonth(await at().listRecords(ctx, month), ctx, month);
    return [s.receivedCents, s.paidCents, s.differenceCents];
  };

  /**
   * month_committed pela API é igual ao summarizeCommitted do core sobre as leituras do app (campo a campo, inclusive os
   * milésimos de cada grupo), e a identidade com "Ainda a pagar" vale: comprometido = pagas do mês + em aberto do mês.
   */
  const committed = async (month: IsoMonth, today: IsoDate = T0) => {
    const repo = at(today);
    const list = await repo.listCommitments(ctx, month);
    const s = summarizeCommitted(list, ctx, month, today, await repo.listIncomeReferences(ctx), await repo.listSeries(ctx));
    const { data, error } = await clientFor(BRUNO, today).rpc('month_committed', { p_context_id: ctx, p_month: `${month}-01` }).single();
    expect(error).toBeNull();
    const r = data as CommittedRow;
    const n = (v: number | null) => (v === null ? null : Number(v));
    expect({
      fixed: n(r.fixed_cents),
      annual: n(r.annual_cents),
      installment: n(r.installment_cents),
      debt: n(r.debt_cents),
      other: n(r.other_cents),
      committed: n(r.committed_cents),
      paid: n(r.paid_part_cents),
      open: n(r.open_part_cents),
      estimated: n(r.estimated_open_cents),
      overdueBefore: n(r.overdue_before_cents),
      reference: n(r.reference_cents),
      referenceFrom: r.reference_from === null ? null : r.reference_from.slice(0, 7),
      referenceVaries: r.reference_varies,
      outside: n(r.outside_cents),
      permille: [n(r.committed_permille), n(r.debt_permille), n(r.fixed_permille), n(r.annual_permille), n(r.installment_permille), n(r.other_permille)],
    }).toEqual({
      fixed: s.fixedCents,
      annual: s.annualCents,
      installment: s.installmentCents,
      debt: s.debtCents,
      other: s.otherCents,
      committed: s.committedCents,
      paid: s.paidPartCents,
      open: s.openPartCents,
      estimated: s.estimatedOpenCents,
      overdueBefore: s.overdueBeforeCents,
      reference: s.referenceCents,
      referenceFrom: s.referenceFrom,
      referenceVaries: s.reference?.varies ?? null,
      outside: s.outsideCents,
      permille: [s.committedPermille, s.debtPermille, s.fixedPermille, s.annualPermille, s.installmentPermille, s.otherPermille],
    });
    const toPay = await checkedToPay(BRUNO, ctx, month, today);
    const paidOfMonth = list.filter((c) => monthOf(c.dueOn) === month && c.status === 'quitado').reduce((sum, c) => sum + c.payment!.amountCents, 0);
    expect(s.committedCents).toBe(paidOfMonth + toPay.dueInMonthCents);
    expect(s.paidPartCents).toBe(paidOfMonth);
    expect(s.openPartCents).toBe(toPay.dueInMonthCents);
    expect(s.overdueBeforeCents).toBe(toPay.overdueBeforeCents);
    expect(s.overReference).toBe(s.outsideCents !== null && s.outsideCents < 0);
    return s;
  };
  /** Paridade com o banco e os números esperados do mês (committedShape). */
  const expectMonth = async (month: IsoMonth, shape: unknown[][], today: IsoDate = T0) => {
    const s = await committed(month, today);
    expect(committedShape(s)).toEqual(shape);
    return s;
  };

  beforeAll(async () => {
    const space = (await at().getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    expect(await at().listRecords(ctx, SEP)).toEqual([]);
    expect(await at().listCommitmentsDueBetween(ctx, '2025-07', '2025-12')).toEqual([]);
    expect(await at().listIncomeReferences(ctx)).toEqual([]);
  });

  it('sem referência nem contas: uma linha de zeros e nenhum percentual; a base da demonstração tem a renda sem referência', async () => {
    expect(await at().listIncomeReferences(ctx)).toEqual([]);
    const zero = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0], [null, null, null], NO_PERMILLE];
    await expectMonth(OCT, zero);

    await record('receita', 'Salário', 6000, '2025-09-01', 'Salário');
    await record('despesa', 'Aluguel', 2500, '2025-09-05', 'Moradia');
    await record('despesa', 'Mercado', 1250, '2025-09-12', 'Mercado');
    await record('receita', 'Salário', 6000, '2025-10-01', 'Salário');
    await record('despesa', 'Mercado', 1400, '2025-10-06', 'Mercado');
    const series = (input: Partial<SeriesInput> & Pick<SeriesInput, 'kind' | 'description' | 'category' | 'amountCents' | 'dueDay' | 'firstDueMonth'>): SeriesInput => ({
      nature: 'conta',
      amountMode: 'fixo',
      firstNumber: 1,
      installmentTotal: null,
      partsPerYear: null,
      lastMonth: null,
      ...input,
    });
    aluguel = (await at().createSeries(newOperationKey(), ctx, series({ kind: 'mensal', description: 'Aluguel', category: 'Moradia', amountCents: 250000, dueDay: 5, firstDueMonth: OCT }))).series;
    await pay(byNumber(await at().listSeriesOccurrences(aluguel.id), 1), 250000, '2025-10-05');
    await at().createSeries(newOperationKey(), ctx, series({ kind: 'mensal', description: 'Luz', category: 'Moradia', amountCents: 18000, amountMode: 'variavel', dueDay: 12, firstDueMonth: NOV }));
    await at().createSeries(
      newOperationKey(),
      ctx,
      series({ kind: 'parcelada', nature: 'financiamento', description: 'Financiamento do carro', category: 'Transporte', amountCents: 85000, dueDay: 10, firstDueMonth: NOV, firstNumber: 13, installmentTotal: 48 }),
    );
    await at().createSeries(newOperationKey(), ctx, series({ kind: 'anual', description: 'IPVA', category: 'Transporte', amountCents: 240000, amountMode: 'variavel', dueDay: 20, firstDueMonth: '2026-01', partsPerYear: 1 }));
    await at().createSeries(newOperationKey(), ctx, series({ kind: 'anual', description: 'IPTU', category: 'Moradia', amountCents: 18000, amountMode: 'variavel', dueDay: 10, firstDueMonth: '2026-02', partsPerYear: 10 }));
    internet = (await at().createCommitment(newOperationKey(), ctx, { description: 'Internet', amountCents: 15000, dueOn: '2025-10-15', category: 'Moradia' })).commitment;
    await at().createCommitment(newOperationKey(), ctx, { description: 'Condomínio', amountCents: 50000, dueOn: '2025-10-20', category: 'Moradia' });
    await at().createCommitment(newOperationKey(), ctx, { description: 'Seguro do carro', amountCents: 30000, dueOn: '2025-11-10', category: 'Transporte' });

    // Base de outubro: Recebido 6.000,00, Pago 3.900,00, Diferença 2.100,00, Ainda a pagar 650,00.
    expect(await totals(OCT)).toEqual([600000, 390000, 210000]);
    const toPay = await checkedToPay(BRUNO, ctx, OCT, T0);
    expect([toPay.toPayCents, toPay.dueInMonthCents, toPay.overdueBeforeCents, toPay.items.length]).toEqual([65000, 65000, 0, 2]);
    // Sem referência: só os valores em reais; a identidade com "Ainda a pagar" vale.
    const s = await expectMonth(OCT, [[250000, 0, 0, 0, 65000, 315000], [250000, 65000, 0, 0], [null, null, null], NO_PERMILLE]);
    expect([s.count, s.items.fixos.length, s.items.outras.length, s.annualShare !== null]).toEqual([3, 1, 2, true]);
  });

  it('referência de R$ 6.000,00 desde setembro: outubro 52,5%, novembro 63,8% com dívidas 14,2% e R$ 180,00 estimados', async () => {
    refSep = await setRef(SEP, 0, 6000);
    expect(refSep).toMatchObject({ contextId: ctx, fromMonth: SEP, amountCents: 600000, varies: false, createdBy: BRUNO, version: 1 });
    expect(await at().listIncomeReferences(ctx)).toEqual([refSep]);
    const oct = await expectMonth(OCT, [[250000, 0, 0, 0, 65000, 315000], [250000, 65000, 0, 0], [600000, SEP, 285000], [525, 0, 417, 0, 0, 108]]);
    expect(formatPermille(oct.committedPermille!, oct.committedCents)).toBe('52,5%');
    const nov = await expectMonth(NOV, [[268000, 0, 85000, 85000, 30000, 383000], [0, 383000, 18000, 0], [600000, SEP, 217000], [638, 142, 447, 0, 142, 50]]);
    expect(formatPermille(nov.committedPermille!, nov.committedCents)).toBe('63,8%');
    // Setembro: o Aluguel anotado como gasto comum não entra. Agosto: nenhuma referência começa até agosto.
    await expectMonth(SEP, [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0], [600000, SEP, 600000], [0, 0, 0, 0, 0, 0]]);
    await expectMonth(AUG, [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0], [null, null, null], NO_PERMILLE]);
    // A referência nunca entra em Recebido, e Pago e Ainda a pagar continuam os da base.
    expect(await totals(OCT)).toEqual([600000, 390000, 210000]);
    expect((await checkedToPay(BRUNO, ctx, OCT, T0)).toPayCents).toBe(65000);
  });

  it('Internet paga com R$ 159,90 (52,7%) e desfeita; Conserto da geladeira (57,5%); Mercado e Gás vencido', async () => {
    const w = await pay(internet, 15990, '2025-10-07');
    await expectMonth(OCT, [[250000, 0, 0, 0, 65990, 315990], [265990, 50000, 0, 0], [600000, SEP, 284010], [527, 0, 417, 0, 0, 110]]);
    expect((await checkedToPay(BRUNO, ctx, OCT, T0)).toPayCents).toBe(50000);
    await at().undoCommitmentPayment(newOperationKey(), w.commitment.id, w.commitment.version);
    await expectMonth(OCT, [[250000, 0, 0, 0, 65000, 315000], [250000, 65000, 0, 0], [600000, SEP, 285000], [525, 0, 417, 0, 0, 108]]);

    conserto = (await at().createCommitment(newOperationKey(), ctx, { description: 'Conserto da geladeira', amountCents: 30000, dueOn: '2025-10-28', category: 'Casa' })).commitment;
    const base = [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 0], [600000, SEP, 255000], [575, 0, 417, 0, 0, 158]];
    await expectMonth(OCT, base);

    // Gasto comum "Mercado" de R$ 200,00: muda Pago, não o comprometido.
    mercado200 = await record('despesa', 'Mercado', 200, '2025-10-07', 'Mercado');
    await expectMonth(OCT, base);
    expect(await totals(OCT)).toEqual([600000, 410000, 190000]);

    // Gás de R$ 40,00 com vencimento em 28/09: linha à parte em outubro (só no mês de hoje); em setembro, 0,7%.
    gas = (await at().createCommitment(newOperationKey(), ctx, { description: 'Gás', amountCents: 4000, dueOn: '2025-09-28', category: 'Moradia' })).commitment;
    const withGas = [base[0]!, [250000, 95000, 0, 4000], base[2]!, base[3]!];
    const oct = await expectMonth(OCT, withGas);
    expect(oct.overdueBefore.map((c) => c.description)).toEqual(['Gás']);
    await expectMonth(SEP, [[0, 0, 0, 0, 4000, 4000], [0, 4000, 0, 0], [600000, SEP, 596000], [7, 0, 0, 0, 0, 7]]);
    const toPay = await checkedToPay(BRUNO, ctx, OCT, T0);
    expect([toPay.toPayCents, toPay.dueInMonthCents, toPay.overdueBeforeCents, toPay.items.length]).toEqual([99000, 95000, 4000, 4]);
  });

  it('pagar hoje o Aluguel de novembro muda Pago de outubro e nenhum comprometido; previsão dos pagamentos do mês', async () => {
    const forecastBefore = paymentsForecast((await totals(OCT))[1]!, await checkedToPay(BRUNO, ctx, OCT, T0));
    // Pago 4.100,00 + Ainda a pagar 990,00 (inclui o Gás vencido): sem as palavras que o texto da previsão nunca usa.
    expect([forecastBefore!.totalCents, forecastBefore!.estimatedCents]).toEqual([509000, 0]);
    expect(forecastBefore!.text).toBe('Se pagar tudo o que está em aberto, os pagamentos de outubro chegam a R$ 5.090,00.');

    const nov1 = byNumber(await at().listSeriesOccurrences(aluguel.id), 2);
    expect(nov1.dueOn).toBe('2025-11-05');
    aluguelNov = (await pay(nov1, 250000, '2025-10-07')).commitment;
    await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [600000, SEP, 255000], [575, 0, 417, 0, 0, 158]]);
    await expectMonth(NOV, [[268000, 0, 85000, 85000, 30000, 383000], [250000, 133000, 18000, 0], [600000, SEP, 217000], [638, 142, 447, 0, 142, 50]]);
    expect(await totals(OCT)).toEqual([600000, 660000, -60000]);
  });

  it('referência de R$ 5.000,00 desde outubro: 69,0% e novembro 76,6%; excluir volta à anterior; sem nenhuma, só valores', async () => {
    const refOct = await setRef(OCT, 0, 5000);
    expect((await at().listIncomeReferences(ctx)).map((r) => [r.fromMonth, r.amountCents])).toEqual([[SEP, 600000], [OCT, 500000]]);
    const oct = await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [500000, OCT, 155000], [690, 0, 500, 0, 0, 190]]);
    expect(formatPermille(oct.committedPermille!, oct.committedCents)).toBe('69,0%');
    await expectMonth(SEP, [[0, 0, 0, 0, 4000, 4000], [0, 4000, 0, 0], [600000, SEP, 596000], [7, 0, 0, 0, 0, 7]]);
    await expectMonth(NOV, [[268000, 0, 85000, 85000, 30000, 383000], [250000, 133000, 18000, 0], [500000, OCT, 117000], [766, 170, 536, 0, 170, 60]]);
    expect(await totals(OCT)).toEqual([600000, 660000, -60000]);

    // Excluir a de outubro: a de setembro volta a valer. A referência excluída sai da leitura.
    const deleted = await at().deleteIncomeReference(newOperationKey(), refOct.id, refOct.version);
    expect([deleted.id, deleted.version]).toEqual([refOct.id, 2]);
    expect(await at().listIncomeReferences(ctx)).toEqual([refSep]);
    await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [600000, SEP, 255000], [575, 0, 417, 0, 0, 158]]);
    await expectMonth(NOV, [[268000, 0, 85000, 85000, 30000, 383000], [250000, 133000, 18000, 0], [600000, SEP, 217000], [638, 142, 447, 0, 142, 50]]);

    // Excluir também a de setembro: sem percentual e sem "fora dos compromissos"; Pago e Ainda a pagar não mudam.
    await at().deleteIncomeReference(newOperationKey(), refSep.id, refSep.version);
    expect(await at().listIncomeReferences(ctx)).toEqual([]);
    await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [null, null, null], NO_PERMILLE]);
    await expectMonth(SEP, [[0, 0, 0, 0, 4000, 4000], [0, 4000, 0, 0], [null, null, null], NO_PERMILLE]);
    expect(await totals(OCT)).toEqual([600000, 660000, -60000]);
    expect((await checkedToPay(BRUNO, ctx, OCT, T0)).toPayCents).toBe(99000);
  });

  it('acima de 100% (valor real, fora negativo), exatamente 100% com "minha renda varia" e conta excluída fora', async () => {
    const over = await setRef(OCT, 0, 3000);
    const s115 = await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [300000, OCT, -45000], [1150, 0, 833, 0, 0, 317]]);
    expect([s115.overReference, formatPermille(s115.committedPermille!, s115.committedCents)]).toEqual([true, '115,0%']);
    const exact = await at().setIncomeReference(newOperationKey(), ctx, OCT, over.version, 345000, true);
    expect([exact.version, exact.varies, exact.amountCents]).toEqual([2, true, 345000]);
    const s100 = await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [345000, OCT, 0], [1000, 0, 725, 0, 0, 275]]);
    expect([s100.overReference, s100.needsReview, s100.reference?.varies]).toEqual([false, false, true]);
    // Referência "varia" de um mês anterior pede revisão no mês mostrado (nov), sem bloquear o cálculo.
    const nov = await committed(NOV);
    expect([nov.needsReview, nov.referenceFrom, nov.referenceCents]).toEqual([true, OCT, 345000]);
    await at().deleteIncomeReference(newOperationKey(), exact.id, exact.version);

    const extra = (await at().createCommitment(newOperationKey(), ctx, { description: 'Teste', amountCents: 1000, dueOn: '2025-10-25', category: null })).commitment;
    expect((await committed(OCT)).committedCents).toBe(346000);
    await at().deleteCommitment(newOperationKey(), extra.id, extra.version);
    await expectMonth(OCT, [[250000, 0, 0, 0, 95000, 345000], [250000, 95000, 0, 4000], [null, null, null], NO_PERMILLE]);
  });

  it('validação também no banco, com o mesmo código e a mesma ordem do core; limites do intervalo; recusa não gasta a chave', async () => {
    const repo = at();
    const key = newOperationKey();
    // Hoje é 07/10/2025: de outubro de 2023 a outubro de 2026.
    expect(await err(repo.setIncomeReference(key, ctx, '2023-09', 0, 100, false))).toBe('referencia_fora_do_intervalo');
    expect(await err(repo.setIncomeReference(key, ctx, '2026-11', 0, 100, false))).toBe('referencia_fora_do_intervalo');
    expect(await err(repo.setIncomeReference(key, ctx, '2025-10', 0, 0, false))).toBe('valor_invalido');
    expect(await err(repo.setIncomeReference(key, ctx, '2025-10', 0, 1_000_000_000, false))).toBe('valor_acima_do_limite');
    expect(await err(repo.setIncomeReference(key, ctx, '2025-10', 0, 100, null as unknown as boolean))).toBe('tipo_invalido');
    // Versão antes da validação do mês (como em todas as funções de escrita); o detalhe traz a versão atual.
    const first = await setRef(OCT, 0, 1);
    const stale = (await repo.setIncomeReference(newOperationKey(), ctx, OCT, 0, 100, false).catch((e: unknown) => e)) as RepoError;
    expect([stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await err(repo.setIncomeReference(newOperationKey(), ctx, OCT, null as unknown as number, 100, false))).toBe('versao_desatualizada');
    expect(await err(repo.setIncomeReference(newOperationKey(), ctx, OCT, 5, 100, false))).toBe('versao_desatualizada');
    expect(await err(repo.deleteIncomeReference(newOperationKey(), first.id, 7))).toBe('versao_desatualizada');
    expect(await err(repo.deleteIncomeReference(newOperationKey(), randomUUID(), 1))).toBe('nao_encontrado');
    await repo.deleteIncomeReference(newOperationKey(), first.id, first.version);
    // Os dois limites são aceitos, e a mesma chave recusada antes ainda vale com argumentos certos (nada foi gravado).
    const low = await repo.setIncomeReference(key, ctx, '2023-10', 0, 100, false);
    expect(low.fromMonth).toBe('2023-10');
    const high = await setRef('2026-10', 0, 1);
    expect(high.fromMonth).toBe('2026-10');
    expect((await repo.listIncomeReferences(ctx)).map((r) => [r.fromMonth, r.amountCents])).toEqual([['2023-10', 100], ['2026-10', 100]]);
    await repo.deleteIncomeReference(newOperationKey(), low.id, low.version);
    await repo.deleteIncomeReference(newOperationKey(), high.id, high.version);
    // Mês fora do dia 1 (o app sempre manda AAAA-MM-01; aqui direto): mes_invalido, também em month_committed.
    const db = clientFor(BRUNO, T0);
    const badDay = await db.rpc('set_income_reference', {
      p_idempotency_key: newOperationKey(),
      p_context_id: ctx,
      p_from_month: '2025-10-15',
      p_expected_version: 0,
      p_amount_cents: 100,
      p_varies: false,
    });
    expect(badDay.error?.message).toBe('mes_invalido');
    expect((await db.rpc('month_committed', { p_context_id: ctx, p_month: '2025-10-15' })).error?.message).toBe('mes_invalido');
    expect(await at().listIncomeReferences(ctx)).toEqual([]);
  });

  it('repetição, chave reutilizada e resultado incerto: repetir a mesma chave reconcilia, sem referência duplicada', async () => {
    const repo = at();
    const key = newOperationKey();
    const a = await repo.setIncomeReference(key, ctx, SEP, 0, 600000, false);
    // Mesma chave e mesmo pedido: a mesma referência. Outro conteúdo, outra ação ou chave de outra operação: chave_reutilizada.
    expect(await repo.setIncomeReference(key, ctx, SEP, 0, 600000, false)).toEqual(a);
    expect(await err(repo.setIncomeReference(key, ctx, SEP, 0, 600001, false))).toBe('chave_reutilizada');
    expect(await err(repo.setIncomeReference(key, ctx, SEP, 0, 600000, true))).toBe('chave_reutilizada');
    expect(await err(repo.deleteIncomeReference(key, a.id, 1))).toBe('chave_reutilizada');
    const recordKey = newOperationKey();
    cafe = await repo.createRecord(recordKey, ctx, 'despesa', { accountId: account, amountCents: 100, occurredOn: '2025-10-07', description: 'Café', category: null });
    expect(await err(repo.setIncomeReference(recordKey, ctx, SEP, 0, 600000, false))).toBe('chave_reutilizada');
    // Depois de alterada, a repetição da primeira chave devolve a linha atual (versão 2), sem gravar de novo.
    const changed = await repo.setIncomeReference(newOperationKey(), ctx, SEP, 1, 650000, false);
    expect(await repo.setIncomeReference(key, ctx, SEP, 0, 600000, false)).toEqual(changed);
    // A alteração conta como mudança da renda de referência no dia em que foi feita (savings.lastIncomeReferenceChange).
    expect(changed.amountChangedAt).not.toBeNull();
    expect(lastIncomeReferenceChange(await repo.listIncomeReferences(ctx))).toBe(changed.amountChangedAt!.slice(0, 10));
    expect(lastIncomeReferenceChange([{ ...changed, amountChangedAt: null }])).toBeNull();

    // A resposta se perde: o app não sabe o resultado. Repetir a mesma chave e o mesmo conteúdo devolve a referência criada.
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const lostKey = newOperationKey();
    expect(await err(lost.setIncomeReference(lostKey, ctx, OCT, 0, 700000, false))).toBe('rede');
    const created = await repo.setIncomeReference(lostKey, ctx, OCT, 0, 700000, false);
    expect((await repo.listIncomeReferences(ctx)).filter((r) => r.fromMonth === OCT)).toEqual([created]);
    expect(created.version).toBe(1);
    // A exclusão perdida também se reconcilia repetindo a chave: devolve a referência já excluída, sem erro.
    const deleteKey = newOperationKey();
    expect(await err(lost.deleteIncomeReference(deleteKey, created.id, 1))).toBe('rede');
    const deleted = await repo.deleteIncomeReference(deleteKey, created.id, 1);
    expect([deleted.id, deleted.version]).toEqual([created.id, 2]);
    // De volta aos R$ 6.000,00 de setembro para os blocos seguintes.
    const restored = await repo.setIncomeReference(newOperationKey(), ctx, SEP, changed.version, 600000, false);
    expect([restored.version, restored.amountCents]).toEqual([3, 600000]);
    expect(await repo.listIncomeReferences(ctx)).toEqual([restored]);
  });

  it('outra pessoa não lê nem altera a referência, nem consulta a renda comprometida; gravação direta é recusada', async () => {
    const mine = (await at().listIncomeReferences(ctx))[0]!;
    expect(await ana.listIncomeReferences(ctx)).toEqual([]);
    expect(await err(ana.setIncomeReference(newOperationKey(), ctx, SEP, 1, 100, false))).toBe('sem_permissao');
    expect(await err(ana.deleteIncomeReference(newOperationKey(), mine.id, mine.version))).toBe('nao_encontrado');
    const db = clientFor(ANA, T0);
    expect((await db.rpc('month_committed', { p_context_id: ctx, p_month: '2025-10-01' }).single()).error?.message).toBe('sem_permissao');
    const direct = await clientFor(BRUNO, T0)
      .from('income_references')
      .insert({ context_id: ctx, from_month: '2025-07-01', amount_cents: 1, varies: false, created_by: BRUNO });
    expect(direct.error).not.toBeNull();
    expect((await clientFor(BRUNO, T0).from('income_references').update({ amount_cents: 1 }).eq('id', mine.id)).error).not.toBeNull();
    expect((await clientFor(BRUNO, T0).from('income_references').delete().eq('id', mine.id)).error).not.toBeNull();
    const anon = await clientFor(null).from('income_references').select('id');
    expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
    expect(await at().listIncomeReferences(ctx)).toEqual([mine]);
    // A referência é lida só pelo Pessoal de quem a criou: Ana não vê a de Bruno, e a de Ana (nenhuma) não aparece para ele.
    expect(await ana.listIncomeReferences((await ana.getSpace())!.personalContextId)).toEqual([]);
  });

  it('Próximos meses: as contas criadas e a previsão das séries; marco da última parcela; sugestão de referência', async () => {
    const repo = at();
    const months = upcomingCommittedMonths(OCT);
    expect(months).toEqual(['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04']);
    const due = await repo.listCommitmentsDueBetween(ctx, months[0]!, months[5]!);
    const refs = await repo.listIncomeReferences(ctx);
    const series = await repo.listSeries(ctx);
    const projection = projectCommitted(series, due, refs, months, T0);
    // Novembro já tem as contas criadas (o mesmo número de month_committed); dezembro a abril são previsão: 3.530,00 em dezembro
    // (58,8%), 5.930,00 em janeiro com o IPVA (98,8%, contas do ano 40,0%) e 3.710,00 de fevereiro em diante (61,8%).
    expect(projection.months.map((m) => [m.month, m.committedCents, m.committedPermille, m.plannedCents])).toEqual([
      ['2025-11', 383000, 638, 0],
      ['2025-12', 353000, 588, 353000],
      ['2026-01', 593000, 988, 593000],
      ['2026-02', 371000, 618, 371000],
      ['2026-03', 371000, 618, 371000],
      ['2026-04', 371000, 618, 371000],
    ]);
    expect((await committed(NOV)).committedCents).toBe(projection.months[0]!.committedCents);
    expect(projection.months[2]!.annualPermille).toBe(400);
    expect(projection.months[3]!.annualPermille).toBe(30);
    expect(projection.milestones.map((m) => m.text)).toEqual(
      expect.arrayContaining([
        'Janeiro de 2026: IPVA, cerca de R$ 2.400,00.',
        'Fevereiro de 2026: IPTU, 10 parcelas de cerca de R$ 180,00.',
        'Outubro de 2028: última parcela de Financiamento do carro (R$ 850,00).',
      ]),
    );

    // Sugestão: entre os 3 meses fechados anteriores, só setembro tem recebimentos (média de R$ 6.000,00).
    const records = [];
    for (const m of ['2025-07', '2025-08', '2025-09']) records.push(...(await repo.listRecords(ctx, m)));
    expect(suggestReference(records, OCT)).toEqual({ amountCents: 600000, months: [SEP] });
  });

  it('limpeza: desfazer o que a sequência acrescentou volta exatamente à base (52,5% em outubro, 63,8% em novembro)', async () => {
    const repo = at();
    const undone = await repo.undoCommitmentPayment(newOperationKey(), aluguelNov.id, aluguelNov.version);
    expect(undone.commitment.status).toBe('aberto');
    await repo.deleteCommitment(newOperationKey(), conserto.id, conserto.version);
    await repo.deleteCommitment(newOperationKey(), gas.id, gas.version);
    await repo.deleteRecord(newOperationKey(), mercado200.id, mercado200.version);
    await repo.deleteRecord(newOperationKey(), cafe.id, cafe.version);
    expect(await totals(OCT)).toEqual([600000, 390000, 210000]);
    expect((await checkedToPay(BRUNO, ctx, OCT, T0)).toPayCents).toBe(65000);
    await expectMonth(OCT, [[250000, 0, 0, 0, 65000, 315000], [250000, 65000, 0, 0], [600000, SEP, 285000], [525, 0, 417, 0, 0, 108]]);
    await expectMonth(NOV, [[268000, 0, 85000, 85000, 30000, 383000], [0, 383000, 18000, 0], [600000, SEP, 217000], [638, 142, 447, 0, 142, 50]]);
    await expectMonth(SEP, [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0], [600000, SEP, 600000], [0, 0, 0, 0, 0, 0]]);
  });

  it('contas do ano (hoje 05/01/2026): month_committed separa o IPVA e o IPTU, que não são dívida, igual ao core', async () => {
    const JAN5 = '2026-01-05';
    await checkedSync(BRUNO, ctx, JAN5);
    // Janeiro: Aluguel, Luz (estimada), parcela do carro e IPVA (estimado): 5.930,00, 98,8% (contas do ano 40,0%, dívidas 14,2%).
    const jan = await committed('2026-01', JAN5);
    expect([jan.fixedCents, jan.annualCents, jan.installmentCents, jan.debtCents, jan.otherCents, jan.committedCents]).toEqual([268000, 240000, 85000, 85000, 0, 593000]);
    expect([jan.committedPermille, jan.debtPermille, jan.fixedPermille, jan.annualPermille, jan.installmentPermille, jan.otherPermille]).toEqual([988, 142, 447, 400, 142, 0]);
    expect([jan.estimatedOpenCents, jan.outsideCents, jan.overReference]).toEqual([258000, 7000, false]);
    expect(jan.items.anuais.map((c) => [c.description, c.series!.partsPerYear])).toEqual([['IPVA', 1]]);
    // Fevereiro: a 1ª das 10 parcelas do IPTU (3,0%); o IPVA não aparece e nenhuma conta do ano entra em dívidas.
    const feb = await committed('2026-02', JAN5);
    expect([feb.annualCents, feb.debtCents, feb.committedCents, feb.committedPermille, feb.annualPermille]).toEqual([18000, 85000, 371000, 618, 30]);
    expect(feb.items.anuais.map((c) => [c.description, c.series!.partsPerYear])).toEqual([['IPTU', 10]]);
    // A linha informativa das contas do ano (÷ 12) vem das séries, fora do percentual.
    expect(feb.annualShare).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Ciclo C · metas e reserva para imprevistos (D-027)
// ---------------------------------------------------------------------------

describe('API real: metas e reserva para imprevistos (Ciclo C, D-027)', () => {
  // Bruno, na montagem do bloco anterior (hoje 07/10/2025, base de outubro de volta: Recebido 6.000,00, Pago 3.900,00,
  // Diferença 2.100,00, Ainda a pagar 650,00, renda comprometida 52,5%). A sequência de aceite C não pode mudar nenhum desses
  // números em nenhum passo (G3). Ana é a pessoa de fora. Pessoas e contas fictícias.
  const T0 = '2025-10-07';
  const SEP = '2025-09';
  const OCT = '2025-10';
  const NOV = '2025-11';
  const at = (today: IsoDate = T0) => repoFor(BRUNO, today);
  const ana = repoFor(ANA, T0);
  let ctx = '';
  let reserve: Goal;
  /** Chave do aporte da demonstração: uma operação de metas que a pessoa de fora não consegue buscar. */
  let demoKey = '';
  let base: Awaited<ReturnType<typeof money>>;

  const reserveInput = (over: Partial<NewGoalInput> = {}): NewGoalInput => ({
    goalType: 'emergencia',
    name: 'Reserva para imprevistos',
    targetCents: null,
    targetMonth: null,
    plannedMonthlyCents: null,
    essentialBaseCents: 375000,
    essentialMonths: 6,
    essentialBaseSource: 'media_gastos',
    initialCents: 300000,
    initialOn: '2025-10-01',
    ...over,
  });
  const goalInput = (over: Partial<NewGoalInput> = {}): NewGoalInput => ({
    goalType: 'objetivo',
    name: 'Curso',
    targetCents: 120000,
    targetMonth: '2026-03',
    plannedMonthlyCents: 5000,
    essentialBaseCents: null,
    essentialMonths: null,
    essentialBaseSource: null,
    initialCents: 10000,
    initialOn: '2025-10-01',
    ...over,
  });
  const move = (reais: number, occurredOn: IsoDate, note: string | null = null): GoalMovementInput => ({ amountCents: cents(reais), occurredOn, note });

  /** O dinheiro do mês pelas leituras do app e pelas funções do banco: nada disso muda com uma meta (G3). */
  async function money() {
    const repo = at();
    const db = clientFor(BRUNO, T0);
    const rows = async (fn: string, month: IsoMonth) => {
      const { data, error } = await db.rpc(fn, { p_context_id: ctx, p_month: `${month}-01` });
      expect(error).toBeNull();
      return data;
    };
    return {
      records: [await repo.listRecords(ctx, SEP), await repo.listRecords(ctx, OCT)],
      commitments: [await repo.listCommitments(ctx, OCT), await repo.listCommitments(ctx, NOV)],
      refs: await repo.listIncomeReferences(ctx),
      totals: [await rows('month_totals', SEP), await rows('month_totals', OCT)],
      toPay: await rows('month_to_pay', OCT),
      committed: [await rows('month_committed', OCT), await rows('month_committed', NOV)],
    };
  }
  const same = async () => expect(await money()).toEqual(base);

  /** goal_items pela API é o que o core calcula sobre os movimentos lidos (guardado, composição, último movimento). */
  const checkGoal = async (id: string) => {
    const repo = at();
    const goal = (await repo.getGoal(id))!;
    const movements = await repo.listGoalMovements(id);
    const c = goalComposition(movements);
    expect(goalSaved(movements)).toBe(goal.savedCents);
    expect({
      savedCents: goal.savedCents,
      initialCents: goal.initialCents,
      depositsCents: goal.depositsCents,
      withdrawalsCents: goal.withdrawalsCents,
      incomeCents: goal.incomeCents,
      appreciationCents: goal.appreciationCents,
      depreciationCents: goal.depreciationCents,
      lastMovementOn: goal.lastMovementOn,
    }).toEqual(c);
    expect(await repo.listGoals(ctx)).toContainEqual(goal);
    // Do mais recente ao mais antigo.
    expect(movements.map((m) => m.occurredOn)).toEqual([...movements.map((m) => m.occurredOn)].sort().reverse());
    return goal;
  };
  const percent = (g: Goal) => goalProgress(g.savedCents, g.targetCents).percent;
  const tenths = (g: Goal) => coverageTenths(g.savedCents, g.essentialBaseCents);
  const fail = async (p: Promise<unknown>) => (await p.then(() => null, (e: unknown) => e)) as RepoError;

  beforeAll(async () => {
    ctx = (await at().getSpace())!.personalContextId;
    base = await money();
    // A base do bloco anterior: outubro 52,5% com a referência de setembro.
    const oct = base.committed[0] as { committed_cents: number; committed_permille: number; outside_cents: number }[];
    expect([oct[0]!.committed_cents, oct[0]!.committed_permille, oct[0]!.outside_cents].map(Number)).toEqual([315000, 525, 285000]);
  });

  it('conta sem metas; gastos essenciais pelo core sobre as leituras: R$ 3.750,00 em setembro (Moradia e Mercado)', async () => {
    const repo = at();
    expect(await repo.listGoals(ctx)).toEqual([]);
    expect(await repo.listGoalMovementsInMonth(ctx, OCT)).toEqual([]);
    const records: FinancialRecord[] = [];
    for (let i = 1; i <= 6; i += 1) records.push(...(await repo.listRecords(ctx, addMonths(OCT, -i))));
    const annualIds = annualCommitmentIds(
      (await Promise.all((await repo.listSeries(ctx)).filter((s) => s.kind === 'anual').map((s) => repo.listSeriesOccurrences(s.id)))).flat(),
    );
    const committedNow = summarizeCommitted(await repo.listCommitments(ctx, OCT), ctx, OCT, T0, await repo.listIncomeReferences(ctx)).committedCents;
    const estimate = essentialMonthly(records, OCT, committedNow, annualIds);
    expect(estimate).toMatchObject({ source: 'media_gastos', amountCents: 375000, months: [SEP], excludedAnnualCents: 0 });
    expect(emergencyTarget(375000, 6)).toBe(2250000);
    // Sem meses com gastos, as contas do mês; sem elas, digitado.
    expect(essentialMonthly([], OCT, committedNow, annualIds)).toEqual({ source: 'contas_do_mes', amountCents: 315000, month: OCT });
    expect(essentialMonthly([], OCT, null, annualIds)).toEqual({ source: 'informado', amountCents: null });
  });

  it('sequência de aceite C: 13% e 0,8 mês, aporte, resgate retroativo recusado, valorização; o dinheiro do mês não muda', async () => {
    const repo = at();
    // Passo 1: reserva com essenciais de R$ 3.750,00 e 6 meses (alvo R$ 22.500,00) e R$ 3.000,00 já guardados em 01/10.
    const created = await repo.createGoal(newOperationKey(), ctx, reserveInput());
    reserve = created.goal;
    expect(reserve).toMatchObject({
      contextId: ctx,
      goalType: 'emergencia',
      name: 'Reserva para imprevistos',
      targetCents: 2250000,
      targetMonth: null,
      plannedMonthlyCents: null,
      essentialBaseCents: 375000,
      essentialMonths: 6,
      essentialBaseSource: 'media_gastos',
      status: 'ativa',
      createdBy: BRUNO,
      version: 1,
      savedCents: 300000,
      initialCents: 300000,
      depositsCents: 0,
      withdrawalsCents: 0,
      lastMovementOn: '2025-10-01',
    });
    expect(created.movement).toMatchObject({ goalId: reserve.id, contextId: ctx, kind: 'saldo_inicial', amountCents: 300000, occurredOn: '2025-10-01', note: null, version: 1 });
    expect([percent(reserve), tenths(reserve)]).toEqual([13, 8]);
    expect(await checkGoal(reserve.id)).toEqual(reserve);
    await same();

    // Passo 2: aporte de R$ 1.500,00 em 06/10. A versão da meta não sobe com movimento.
    const deposit = await repo.addGoalMovement(newOperationKey(), reserve.id, 'aporte', move(1500, '2025-10-06'));
    expect(deposit.goal).toMatchObject({ savedCents: 450000, depositsCents: 150000, version: 1, lastMovementOn: '2025-10-06' });
    expect(deposit.movement).toMatchObject({ kind: 'aporte', amountCents: 150000, occurredOn: '2025-10-06', createdBy: BRUNO, version: 1 });
    expect([percent(deposit.goal), tenths(deposit.goal)]).toEqual([20, 12]);
    // Com R$ 4.500,00 e aporte em outubro, P0 é novembro: até dezembro de 2026 são 14 meses (R$ 1.285,72 por mês); com R$ 1.000,00
    // por mês, chega em abril de 2027.
    const plan = goalPlan(deposit.goal, await repo.listGoalMovementsInMonth(ctx, OCT), T0);
    expect(plan.firstProjectedMonth).toBe('2025-11');
    expect(monthlyNeeded(plan.progress.missingCents, plan.firstProjectedMonth, '2026-12')).toBe(128572);
    expect(monthReachedWithPlan(plan.progress.missingCents, 100000, plan.firstProjectedMonth)).toBe('2027-04');
    await checkGoal(reserve.id);
    await same();

    // Passo 3: resgate de R$ 3.500,00 com data 02/10: em 02/10 ficaria -R$ 500,00. Recusado, com o dia no detalhe.
    const refusedKey = newOperationKey();
    const before = await repo.listGoalMovements(reserve.id);
    const refused = await fail(repo.addGoalMovement(refusedKey, reserve.id, 'resgate', move(3500, '2025-10-02')));
    expect([refused.code, refused.detail, refused.message]).toEqual(['saldo_da_meta_insuficiente', 'dia=2025-10-02', 'saldo_da_meta_insuficiente']);
    expect(negativeDayFromDetail(refused.detail)).toBe('2025-10-02');
    expect(firstNegativeDay(before, { op: 'add', kind: 'resgate', amountCents: 350000, occurredOn: '2025-10-02' })).toBe('2025-10-02');
    expect(await repo.findGoalOperation(refusedKey)).toBeNull();
    expect(await repo.listGoalMovements(reserve.id)).toEqual(before);
    await same();

    // Passo 4: resgate de R$ 500,00 em 07/10 (com a chave recusada: a recusa não gastou a chave).
    const withdrawal = await repo.addGoalMovement(refusedKey, reserve.id, 'resgate', move(500, '2025-10-07'));
    expect(withdrawal.goal).toMatchObject({ savedCents: 400000, withdrawalsCents: 50000, version: 1 });
    expect([percent(withdrawal.goal), tenths(withdrawal.goal)]).toEqual([17, 10]);
    expect(await repo.findGoalOperation(refusedKey)).toEqual({ action: 'registrar_movimento_meta', goalId: reserve.id, movementId: withdrawal.movement!.id });
    await same();

    // Passo 5: "Atualizar valor guardado" para R$ 4.037,20: valorização de R$ 37,20 (17% e 1,0 mês; R$ 1.318,78 por mês).
    const change = updateSavedValue(withdrawal.goal.savedCents, 403720)!;
    expect(change).toEqual({ kind: 'valorizacao', amountCents: 3720 });
    const appreciation = await repo.addGoalMovement(newOperationKey(), reserve.id, change.kind, { amountCents: change.amountCents, occurredOn: T0, note: null });
    expect(appreciation.goal).toMatchObject({ savedCents: 403720, appreciationCents: 3720, version: 1 });
    expect([percent(appreciation.goal), tenths(appreciation.goal)]).toEqual([17, 10]);
    expect(monthlyNeeded(appreciation.goal.targetCents - appreciation.goal.savedCents, '2025-11', '2026-12')).toBe(131878);
    await same();

    // Passo 6: resgate de R$ 4.100,00 em 07/10: ficaria -R$ 62,80. Recusado.
    const second = await fail(repo.addGoalMovement(newOperationKey(), reserve.id, 'resgate', move(4100, T0)));
    expect([second.code, second.detail]).toEqual(['saldo_da_meta_insuficiente', 'dia=2025-10-07']);

    // Guardado em outubro: aportes menos resgates (sem o já guardado e sem a valorização) = R$ 1.000,00.
    expect(savedInMonth(await repo.listGoalMovementsInMonth(ctx, OCT), OCT)).toBe(100000);
    reserve = await checkGoal(reserve.id);
    expect(reserve.version).toBe(1);
    await same();
  });

  it('repetição, chave reutilizada e resultado incerto: findGoalOperation e repetir a chave reconciliam; nada duplica', async () => {
    const repo = at();
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const course = (await repo.createGoal(newOperationKey(), ctx, goalInput())).goal;
    const key = newOperationKey();
    const a = await repo.addGoalMovement(key, course.id, 'aporte', move(50, '2025-10-05', 'Parte "extra" | bônus'));
    expect(a.movement!.note).toBe('Parte "extra" | bônus');
    expect(await repo.addGoalMovement(key, course.id, 'aporte', move(50, '2025-10-05', 'Parte "extra" | bônus'))).toEqual(a);
    expect(await err(repo.addGoalMovement(key, course.id, 'aporte', move(51, '2025-10-05', 'Parte "extra" | bônus')))).toBe('chave_reutilizada');
    expect(await err(repo.addGoalMovement(key, course.id, 'resgate', move(50, '2025-10-05', 'Parte "extra" | bônus')))).toBe('chave_reutilizada');
    expect(await err(repo.deleteGoalMovement(key, a.movement!.id, 1))).toBe('chave_reutilizada');
    expect((await repo.listGoalMovements(course.id)).filter((m) => m.kind === 'aporte')).toHaveLength(1);
    const op = (await repo.findGoalOperation(key))!;
    expect(op).toEqual({ action: 'registrar_movimento_meta', goalId: course.id, movementId: a.movement!.id });
    // Chave de outra operação (registro, conta a pagar, renda de referência) não vale em metas, e a busca só olha metas.
    const recordKey = newOperationKey();
    const coffee = await repo.createRecord(recordKey, ctx, 'despesa', { accountId: (await repo.getSpace())!.accounts[0]!.id, amountCents: 100, occurredOn: T0, description: 'Café', category: null });
    expect(await err(repo.addGoalMovement(recordKey, course.id, 'aporte', move(1, T0)))).toBe('chave_reutilizada');
    expect(await repo.findGoalOperation(recordKey)).toBeNull();
    await repo.deleteRecord(newOperationKey(), coffee.id, coffee.version);
    // Observação vazia vira nula, e a de 81 caracteres é recusada.
    const blank = await repo.addGoalMovement(newOperationKey(), course.id, 'rendimento', move(1, T0, '   '));
    expect(blank.movement!.note).toBeNull();
    expect(await err(repo.addGoalMovement(newOperationKey(), course.id, 'rendimento', move(1, T0, 'x'.repeat(81))))).toBe('observacao_longa');
    expect((await repo.addGoalMovement(newOperationKey(), course.id, 'rendimento', move(1, T0, 'x'.repeat(80)))).movement!.note).toHaveLength(80);

    // A resposta se perde: a operação existe; repetir a chave devolve o mesmo movimento, sem duplicar.
    const lostKey = newOperationKey();
    expect(await err(lost.addGoalMovement(lostKey, course.id, 'aporte', move(20, '2025-10-06')))).toBe('rede');
    const found = (await repo.findGoalOperation(lostKey))!;
    expect([found.action, found.goalId]).toEqual(['registrar_movimento_meta', course.id]);
    const again = await repo.addGoalMovement(lostKey, course.id, 'aporte', move(20, '2025-10-06'));
    expect(again.movement!.id).toBe(found.movementId);
    expect((await repo.listGoalMovements(course.id)).filter((m) => m.id === found.movementId)).toHaveLength(1);

    // Alterar o movimento: versão do movimento (não a da meta), com a versão atual no detalhe; a repetição devolve o estado atual.
    const updateKey = newOperationKey();
    const updated = await repo.updateGoalMovement(updateKey, found.movementId!, 1, move(25, '2025-10-06', 'Ajuste'));
    expect(updated.movement).toMatchObject({ amountCents: 2500, note: 'Ajuste', version: 2 });
    expect(updated.goal.version).toBe(course.version);
    const stale = await fail(repo.updateGoalMovement(newOperationKey(), found.movementId!, 1, move(26, '2025-10-06')));
    expect([stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=2']);
    expect(await repo.updateGoalMovement(updateKey, found.movementId!, 1, move(25, '2025-10-06', 'Ajuste'))).toEqual(updated);
    expect(await err(repo.updateGoalMovement(newOperationKey(), found.movementId!, null as unknown as number, move(25, '2025-10-06')))).toBe('versao_desatualizada');
    // Excluir o movimento: a RLS esconde o excluído, então a busca devolve a ação e o movimento, com a meta em branco.
    const deleteKey = newOperationKey();
    expect(await err(lost.deleteGoalMovement(deleteKey, found.movementId!, 2))).toBe('rede');
    expect(await repo.findGoalOperation(deleteKey)).toEqual({ action: 'excluir_movimento_meta', goalId: '', movementId: found.movementId });
    const deleted = await repo.deleteGoalMovement(deleteKey, found.movementId!, 2);
    expect([deleted.movement!.id, deleted.movement!.version]).toEqual([found.movementId, 3]);
    expect((await repo.listGoalMovements(course.id)).map((m) => m.id)).not.toContain(found.movementId);
    expect(await err(repo.deleteGoalMovement(newOperationKey(), found.movementId!, 3))).toBe('nao_encontrado');
    await checkGoal(course.id);

    // Excluir a meta tira os movimentos junto; a repetição devolve a meta excluída; depois, nao_encontrado em tudo.
    const delKey = newOperationKey();
    const current = (await repo.getGoal(course.id))!;
    const gone = await repo.deleteGoal(delKey, course.id, current.version);
    expect([gone.goal.id, gone.goal.version, gone.goal.savedCents, gone.movement]).toEqual([course.id, current.version + 1, 0, null]);
    expect(await repo.deleteGoal(delKey, course.id, current.version)).toEqual(gone);
    expect(await repo.findGoalOperation(delKey)).toEqual({ action: 'excluir_meta', goalId: course.id, movementId: null });
    expect(await repo.getGoal(course.id)).toBeNull();
    expect(await repo.listGoalMovements(course.id)).toEqual([]);
    expect((await repo.listGoalMovementsInMonth(ctx, OCT)).filter((m) => m.goalId === course.id)).toEqual([]);
    expect(await err(repo.addGoalMovement(newOperationKey(), course.id, 'aporte', move(1, T0)))).toBe('nao_encontrado');
    expect(await err(repo.updateGoal(newOperationKey(), course.id, gone.goal.version, goalInput()))).toBe('nao_encontrado');
    expect(await err(repo.setGoalStatus(newOperationKey(), course.id, gone.goal.version, 'arquivada'))).toBe('nao_encontrado');
    expect(await err(repo.deleteGoal(newOperationKey(), course.id, gone.goal.version))).toBe('nao_encontrado');
    expect((await repo.listGoals(ctx)).map((g) => g.id)).toEqual([reserve.id]);
    await same();
  });

  it('validação também no banco, com o mesmo código e a mesma ordem do core; recusa não grava nada', async () => {
    const repo = at();
    const key = () => newOperationKey();
    const create = (over: Partial<NewGoalInput>) => err(repo.createGoal(key(), ctx, goalInput(over)));
    const reserveWith = (over: Partial<NewGoalInput>) => err(repo.createGoal(key(), ctx, reserveInput(over)));
    expect(await create({ goalType: 'outro' as NewGoalInput['goalType'] })).toBe('tipo_invalido');
    expect(await create({ name: '' })).toBe('nome_da_meta_invalido');
    expect(await create({ name: 'x'.repeat(41) })).toBe('nome_da_meta_invalido');
    expect(await create({ targetCents: 0 })).toBe('valor_invalido');
    expect(await create({ targetCents: 1_000_000_000 })).toBe('alvo_acima_do_limite');
    expect(await create({ essentialMonths: 6 })).toBe('tipo_invalido');
    expect(await create({ targetMonth: '2025-09' })).toBe('prazo_invalido');
    expect(await create({ targetMonth: '2075-11' })).toBe('prazo_invalido');
    expect(await create({ plannedMonthlyCents: 0 })).toBe('plano_invalido');
    expect(await create({ initialCents: -1 })).toBe('saldo_inicial_invalido');
    expect(await create({ initialCents: 100, initialOn: null })).toBe('data_invalida');
    expect(await create({ initialCents: 100, initialOn: '2025-10-08' })).toBe('data_futura');
    expect(await reserveWith({ essentialBaseCents: 0 })).toBe('valor_invalido');
    expect(await reserveWith({ essentialMonths: 25 })).toBe('meses_invalidos');
    expect(await reserveWith({ essentialBaseSource: null })).toBe('origem_invalida');
    expect(await reserveWith({ essentialBaseCents: 999_999_999, essentialMonths: 2 })).toBe('alvo_acima_do_limite');
    expect(await reserveWith({ targetCents: 2250001 })).toBe('alvo_invalido');
    // Já existe uma reserva viva e não arquivada: reserva_ja_existe (depois da validação dos campos).
    expect(await reserveWith({})).toBe('reserva_ja_existe');
    expect(await reserveWith({ name: '' })).toBe('nome_da_meta_invalido');
    // Reserva com o alvo igual ao produto é aceita no formato (aqui só recusada por já existir uma).
    expect(await reserveWith({ targetCents: 2250000 })).toBe('reserva_ja_existe');
    expect((await repo.listGoals(ctx)).map((g) => g.id)).toEqual([reserve.id]);

    const move1 = (kind: GoalMovementKind, input: GoalMovementInput) => err(repo.addGoalMovement(key(), reserve.id, kind, input));
    expect(await move1('saldo_inicial', move(1, T0))).toBe('tipo_invalido');
    expect(await move1('aporte', { amountCents: 0, occurredOn: T0, note: null })).toBe('valor_invalido');
    expect(await move1('aporte', { amountCents: 1_000_000_000, occurredOn: T0, note: null })).toBe('valor_acima_do_limite');
    expect(await move1('aporte', { amountCents: 100, occurredOn: null as unknown as IsoDate, note: null })).toBe('data_invalida');
    expect(await move1('aporte', move(1, '2025-10-08'))).toBe('data_futura');
    // update_goal: versão antes da validação; prazo só é conferido quando muda (a reserva tem prazo vencido? não: nulo).
    const asGoalInput = (g: Goal, over: Partial<GoalInput> = {}): GoalInput => ({
      goalType: g.goalType,
      name: g.name,
      targetCents: g.targetCents,
      targetMonth: g.targetMonth,
      plannedMonthlyCents: g.plannedMonthlyCents,
      essentialBaseCents: g.essentialBaseCents,
      essentialMonths: g.essentialMonths,
      essentialBaseSource: g.essentialBaseSource,
      ...over,
    });
    expect(await err(repo.updateGoal(key(), reserve.id, 9, asGoalInput(reserve, { name: '' })))).toBe('versao_desatualizada');
    expect(await err(repo.updateGoal(key(), reserve.id, reserve.version, asGoalInput(reserve, { name: '' })))).toBe('nome_da_meta_invalido');
    expect(await err(repo.updateGoal(key(), reserve.id, reserve.version, asGoalInput(reserve, { plannedMonthlyCents: 0 })))).toBe('plano_invalido');
    expect(await err(repo.setGoalStatus(key(), reserve.id, reserve.version, 'pausada' as GoalStatus))).toBe('situacao_invalida');
    expect(await err(repo.setGoalStatus(key(), reserve.id, 99, 'concluida'))).toBe('versao_desatualizada');
    expect((await repo.getGoal(reserve.id))!).toEqual(reserve);
    await same();
  });

  it('uma reserva por contexto, inclusive ao reativar; meta arquivada não recebe movimento; concluir e reativar', async () => {
    const repo = at();
    const status = (g: Goal, s: GoalStatus) => repo.setGoalStatus(newOperationKey(), g.id, g.version, s);
    const archived = (await status(reserve, 'arquivada')).goal;
    expect([archived.status, archived.version]).toEqual(['arquivada', 2]);
    // Arquivada: movimento recusado nas três funções; editar a meta continua valendo.
    const mv = (await repo.listGoalMovements(archived.id))[0]!;
    expect(await err(repo.addGoalMovement(newOperationKey(), archived.id, 'aporte', move(1, T0)))).toBe('meta_arquivada');
    expect(await err(repo.updateGoalMovement(newOperationKey(), mv.id, mv.version, move(1, mv.occurredOn)))).toBe('meta_arquivada');
    expect(await err(repo.deleteGoalMovement(newOperationKey(), mv.id, mv.version))).toBe('meta_arquivada');
    // Com a antiga arquivada, uma nova reserva é aceita; reativar a antiga é recusado enquanto a nova existir.
    const second = (await repo.createGoal(newOperationKey(), ctx, reserveInput({ name: 'Reserva nova', initialCents: null, initialOn: null }))).goal;
    expect(second.goalType).toBe('emergencia');
    expect(await err(status(archived, 'ativa'))).toBe('reserva_ja_existe');
    expect(await err(status(archived, 'concluida'))).toBe('reserva_ja_existe');
    // Virar reserva também respeita a vaga.
    const trip = (await repo.createGoal(newOperationKey(), ctx, goalInput({ name: 'Viagem', initialCents: null, initialOn: null }))).goal;
    expect(await err(repo.updateGoal(newOperationKey(), trip.id, trip.version, { ...reserveInput(), targetCents: null, name: 'Viagem' }))).toBe('reserva_ja_existe');
    await repo.deleteGoal(newOperationKey(), trip.id, trip.version);
    // Concluída ainda ocupa a vaga e continua recebendo movimentos (por exemplo, o resgate de quem usou o dinheiro).
    const done = (await status(second, 'concluida')).goal;
    expect(await err(status(archived, 'ativa'))).toBe('reserva_ja_existe');
    const used = await repo.addGoalMovement(newOperationKey(), done.id, 'aporte', move(10, T0));
    expect(used.goal.status).toBe('concluida');
    await repo.deleteGoal(newOperationKey(), done.id, done.version);
    // Excluída libera a vaga: a antiga volta a ser a reserva.
    reserve = (await status(archived, 'ativa')).goal;
    expect([reserve.status, reserve.version]).toEqual(['ativa', 3]);
    expect(organizeGoals(await repo.listGoals(ctx)).reserve?.id).toBe(reserve.id);
    await same();
  });

  it('demonstração do Ciclo C: reserva 15% e 0,9 mês (dezembro de 2028), viagem 20% e R$ 480,00 por mês; guardado, planejado e fora', async () => {
    const repo = at();
    await repo.deleteGoal(newOperationKey(), reserve.id, reserve.version);
    expect(await repo.listGoals(ctx)).toEqual([]);
    reserve = (await repo.createGoal(newOperationKey(), ctx, reserveInput({ plannedMonthlyCents: 50000 }))).goal;
    demoKey = newOperationKey();
    await repo.addGoalMovement(demoKey, reserve.id, 'aporte', move(500, '2025-10-06'));
    const trip = (
      await repo.createGoal(newOperationKey(), ctx, goalInput({ name: 'Viagem de férias', targetCents: 600000, targetMonth: '2026-07', plannedMonthlyCents: 48000, initialCents: 120000 }))
    ).goal;
    reserve = (await repo.getGoal(reserve.id))!;
    const month = await repo.listGoalMovementsInMonth(ctx, OCT);
    expect(month.map((m) => [m.goalId === reserve.id ? 'reserva' : 'viagem', m.kind, m.amountCents]).sort()).toEqual([
      ['reserva', 'aporte', 50000],
      ['reserva', 'saldo_inicial', 300000],
      ['viagem', 'saldo_inicial', 120000],
    ]);
    expect([reserve.savedCents, percent(reserve), tenths(reserve)]).toEqual([350000, 15, 9]);
    expect([trip.savedCents, percent(trip)]).toEqual([120000, 20]);
    const reservePlan = goalPlan(reserve, month, T0);
    const tripPlan = goalPlan(trip, month, T0);
    // Reserva: P0 novembro (houve aporte em outubro), 38 aportes de R$ 500,00 → dezembro de 2028.
    expect([reservePlan.firstProjectedMonth, reservePlan.reachMonth]).toEqual(['2025-11', '2028-12']);
    // Viagem: sem aporte em outubro, P0 outubro; até julho de 2026, 10 meses → R$ 480,00 por mês, chega em julho de 2026.
    expect([tripPlan.firstProjectedMonth, tripPlan.deadline]).toEqual(['2025-10', { month: '2026-07', months: 10, monthlyCents: 48000 }]);
    expect(tripPlan.reachMonth).toBe('2026-07');
    const organized = organizeGoals(await repo.listGoals(ctx));
    expect([organized.reserve?.id, organized.active.map((g) => g.id)]).toEqual([reserve.id, [trip.id]]);

    // Guardado em outubro R$ 500,00, planejado R$ 980,00 por mês e fora dos compromissos depois do planejado R$ 1.870,00,
    // tudo fora do percentual (52,5% e fora R$ 2.850,00 continuam os mesmos).
    const goals = await repo.listGoals(ctx);
    const summary = summarizeCommitted(await repo.listCommitments(ctx, OCT), ctx, OCT, T0, await repo.listIncomeReferences(ctx));
    const lines = committedGoalLines(summary, savedInMonth(month, OCT), plannedForGoals(goals));
    expect([lines.savedInMonthCents, lines.plannedCents, lines.outsideAfterPlannedCents]).toEqual([50000, 98000, 187000]);
    expect(lines.outsideAfterPlanned).toBe('Fora dos compromissos depois do planejado: R$ 1.870,00');
    expect([summary.committedPermille, summary.outsideCents]).toEqual([525, 285000]);
    await same();
  });

  it('outra pessoa não lê nem altera metas, movimentos nem operações; gravação direta é recusada', async () => {
    const repo = at();
    const [reserveNow] = await repo.listGoals(ctx);
    const mv = (await repo.listGoalMovements(reserveNow!.id))[0]!;
    const anaCtx = (await ana.getSpace())!.personalContextId;
    expect(await ana.listGoals(ctx)).toEqual([]);
    expect(await ana.getGoal(reserveNow!.id)).toBeNull();
    expect(await ana.listGoalMovements(reserveNow!.id)).toEqual([]);
    expect(await ana.listGoalMovementsInMonth(ctx, OCT)).toEqual([]);
    expect(await ana.listGoals(anaCtx)).toEqual([]);
    expect(await err(ana.createGoal(newOperationKey(), ctx, goalInput()))).toBe('sem_permissao');
    expect(await err(ana.updateGoal(newOperationKey(), reserveNow!.id, reserveNow!.version, goalInput()))).toBe('nao_encontrado');
    expect(await err(ana.setGoalStatus(newOperationKey(), reserveNow!.id, reserveNow!.version, 'arquivada'))).toBe('nao_encontrado');
    expect(await err(ana.deleteGoal(newOperationKey(), reserveNow!.id, reserveNow!.version))).toBe('nao_encontrado');
    expect(await err(ana.addGoalMovement(newOperationKey(), reserveNow!.id, 'aporte', move(1, T0)))).toBe('nao_encontrado');
    expect(await err(ana.updateGoalMovement(newOperationKey(), mv.id, mv.version, move(1, T0)))).toBe('nao_encontrado');
    expect(await err(ana.deleteGoalMovement(newOperationKey(), mv.id, mv.version))).toBe('nao_encontrado');
    expect((await repo.findGoalOperation(demoKey))!.action).toBe('registrar_movimento_meta');
    expect(await ana.findGoalOperation(demoKey)).toBeNull();
    // Gravação direta nas tabelas e na visão, por quem tem acesso e por quem não tem sessão.
    const db = clientFor(BRUNO, T0);
    expect((await db.from('goals').insert({ context_id: ctx, goal_type: 'objetivo', name: 'x', target_cents: 1, created_by: BRUNO })).error).not.toBeNull();
    expect((await db.from('goals').update({ name: 'x' }).eq('id', reserveNow!.id)).error).not.toBeNull();
    expect((await db.from('goals').delete().eq('id', reserveNow!.id)).error).not.toBeNull();
    expect((await db.from('goal_movements').insert({ goal_id: reserveNow!.id, context_id: ctx, kind: 'aporte', amount_cents: 1, occurred_on: T0, created_by: BRUNO })).error).not.toBeNull();
    expect((await db.from('goal_movements').update({ amount_cents: 1 }).eq('id', mv.id)).error).not.toBeNull();
    for (const table of ['goals', 'goal_movements', 'goal_items']) {
      const anon = await clientFor(null).from(table).select('id');
      expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
      const outsider = await clientFor(ANA, T0).from(table).select('id');
      expect(outsider.error).toBeNull();
      expect(outsider.data).toEqual([]);
    }
    const sent = await clientFor(null).rpc('create_goal', {
      p_idempotency_key: newOperationKey(),
      p_context_id: ctx,
      p_goal_type: 'objetivo',
      p_name: 'x',
      p_target_cents: 1,
      p_target_month: null,
      p_planned_monthly_cents: null,
      p_essential_base_cents: null,
      p_essential_months: null,
      p_essential_base_source: null,
      p_initial_cents: null,
      p_initial_on: null,
    });
    expect(sent.error).not.toBeNull();
    expect((await repo.getGoal(reserveNow!.id))!.withdrawalsCents).toBe(reserveNow!.withdrawalsCents);
  });
});

// ---------------------------------------------------------------------------
// Plano de guardar (D-036)
// ---------------------------------------------------------------------------

describe('API real: plano de guardar (D-036)', () => {
  // Bruno, com as metas da demonstração do bloco anterior (reserva R$ 3.500,00 guardados, viagem R$ 1.200,00), hoje 07/10/2025.
  // As datas de volta são do banco: cada resposta é feita no "hoje" que a tabela do teste indica. A resposta não é anotação
  // e não mexe em nenhum outro dado. Ana é a pessoa de fora. Pessoas e contas fictícias.
  const T0 = '2025-10-07';
  const OCT = '2025-10';
  const at = (today: IsoDate = T0) => repoFor(BRUNO, today);
  const ana = repoFor(ANA, T0);
  let ctx = '';

  const fail = async (p: Promise<unknown>) => (await p.then(() => null, (e: unknown) => e)) as RepoError;
  /** Responde no "hoje" indicado, com a versão atual (0 = ainda não há resposta). */
  const answer = async (today: IsoDate, a: SavingsAnswer, monthlyCents: Cents | null = null) => {
    const repo = at(today);
    const current = await repo.getSavingsCheck(ctx);
    return repo.setSavingsAnswer(newOperationKey(), ctx, current?.version ?? 0, a, monthlyCents);
  };
  const shape = (c: SavingsCheck | null) => c && [c.answer, c.monthlyCents, c.answeredOn, c.askAgainOn, c.version];

  beforeAll(async () => {
    ctx = (await at().getSpace())!.personalContextId;
  });

  it('sem resposta: o card pergunta pela primeira vez e o 4º passo de Primeiros passos não está concluído', async () => {
    expect(await at().getSavingsCheck(ctx)).toBeNull();
    expect(isSavingsStepDone(null)).toBe(false);
    expect(savingsCardState(null, T0, null)).toMatchObject({ kind: 'pergunta', reason: 'primeira' });
    expect(shouldAskSavings(null, T0, null)).toBe(true);
  });

  it('"Responder depois": o banco calcula a data de volta (+ 7 dias); repetição, chave reutilizada e versão', async () => {
    const repo = at();
    const key = newOperationKey();
    const first = await repo.setSavingsAnswer(key, ctx, 0, 'depois');
    expect(first).toMatchObject({ contextId: ctx, answer: 'depois', monthlyCents: null, answeredOn: T0, askAgainOn: '2025-10-14', version: 1 });
    expect(await repo.getSavingsCheck(ctx)).toEqual(first);
    expect(shouldAskSavings(first, '2025-10-13', null)).toBe(false);
    expect(shouldAskSavings(first, '2025-10-14', null)).toBe(true);
    // Mesma chave e mesmo pedido: a mesma resposta, sem gravar de novo; outro conteúdo ou outra operação: chave reutilizada.
    expect(await repo.setSavingsAnswer(key, ctx, 0, 'depois')).toEqual(first);
    expect(await err(repo.setSavingsAnswer(key, ctx, 0, 'agora_nao'))).toBe('chave_reutilizada');
    expect(await err(repo.setSavingsAnswer(key, ctx, 1, 'depois'))).toBe('chave_reutilizada');
    expect(await err(repo.setSavingsAnswer(key, ctx, 0, 'consigo', 30000))).toBe('chave_reutilizada');
    // Versão: 0 só vale sem resposta; nula, negativa e antiga são recusadas, com a versão atual no detalhe.
    const stale = await fail(repo.setSavingsAnswer(newOperationKey(), ctx, 0, 'agora_nao'));
    expect([stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await err(repo.setSavingsAnswer(newOperationKey(), ctx, null as unknown as number, 'agora_nao'))).toBe('versao_desatualizada');
    expect(await err(repo.setSavingsAnswer(newOperationKey(), ctx, -1, 'agora_nao'))).toBe('versao_desatualizada');
    expect(await err(repo.setSavingsAnswer(newOperationKey(), ctx, 2, 'agora_nao'))).toBe('versao_desatualizada');
    expect(shape(await repo.getSavingsCheck(ctx))).toEqual(['depois', null, T0, '2025-10-14', 1]);
  });

  it('validação antes da versão, com o mesmo código do core; a recusa não gasta a chave', async () => {
    const repo = at();
    const key = newOperationKey();
    const monthly = (cents: number | null) => err(repo.setSavingsAnswer(key, ctx, 1, 'consigo', cents));
    // Resposta e valor são conferidos antes da versão: com a versão errada (0) o código é o da validação.
    expect(await err(repo.setSavingsAnswer(key, ctx, 0, 'talvez' as SavingsAnswer))).toBe('resposta_invalida');
    expect(await err(repo.setSavingsAnswer(key, ctx, 0, null as unknown as SavingsAnswer))).toBe('resposta_invalida');
    expect(await monthly(null)).toBe('valor_invalido');
    expect(await monthly(99)).toBe('valor_invalido');
    expect(await monthly(1_000_000_000)).toBe('valor_acima_do_limite');
    expect(await err(repo.setSavingsAnswer(key, ctx, 1, 'agora_nao', 100))).toBe('valor_invalido');
    expect(await err(repo.setSavingsAnswer(key, ctx, 1, 'depois', 0))).toBe('valor_invalido');
    for (const [a, v] of [['talvez', null], ['consigo', null], ['consigo', 99], ['consigo', 1_000_000_000], ['agora_nao', 100]] as const) {
      expect(savingsAnswerError(a as SavingsAnswer, v)).toBe(
        a === 'talvez' ? 'resposta_invalida' : v === 1_000_000_000 ? 'valor_acima_do_limite' : 'valor_invalido',
      );
    }
    expect(shape(await repo.getSavingsCheck(ctx))).toEqual(['depois', null, T0, '2025-10-14', 1]);
    // A chave das recusas segue livre: vale com os argumentos certos (limites de R$ 1,00 e R$ 9.999.999,99 aceitos).
    const low = await repo.setSavingsAnswer(key, ctx, 1, 'consigo', 100);
    expect(shape(low)).toEqual(['consigo', 100, T0, null, 2]);
    const high = await repo.setSavingsAnswer(newOperationKey(), ctx, 2, 'consigo', 999_999_999);
    expect(shape(high)).toEqual(['consigo', 999_999_999, T0, null, 3]);
  });

  it('"Sim, consigo" e "Agora não": a resposta nova substitui a anterior (apaga o valor); datas do banco iguais ao core', async () => {
    const repo = at();
    const yes = await answer(T0, 'consigo', 30000);
    expect(shape(yes)).toEqual(['consigo', 30000, T0, null, 4]);
    expect(isSavingsStepDone(yes)).toBe(true);
    expect(savingsCardState(yes, T0, null)).toEqual({ kind: 'plano', monthlyCents: 30000 });
    // "Manter o valor" (renda de referência mudou): "consigo" de novo com o mesmo valor renova o dia e some a pergunta.
    const later = await answer('2025-11-10', 'consigo', 30000);
    expect(shape(later)).toEqual(['consigo', 30000, '2025-11-10', null, 5]);
    expect(savingsCardState(later, '2025-11-10', '2025-11-09').kind).toBe('plano');
    expect(savingsCardState(later, '2025-11-10', '2025-11-11')).toMatchObject({ kind: 'pergunta', reason: 'renda_mudou' });

    // "Agora não" por cima de "consigo" apaga o valor por mês; volta em 30 dias.
    const no = await answer('2025-11-10', 'agora_nao');
    expect(shape(no)).toEqual(['agora_nao', null, '2025-11-10', '2025-12-10', 6]);
    expect(isSavingsStepDone(no)).toBe(true);
    expect(shouldAskSavings(no, '2025-12-09', null)).toBe(false);
    expect(savingsCardState(no, '2025-12-10', null)).toMatchObject({ kind: 'pergunta', reason: 'agora_nao' });
    // O banco e o core calculam as mesmas datas, inclusive na virada de ano e de mês e em ano bissexto.
    for (const [today, a] of [
      ['2025-12-28', 'depois'],
      ['2025-12-20', 'agora_nao'],
      ['2026-02-01', 'agora_nao'],
      ['2025-10-31', 'agora_nao'],
      ['2028-02-01', 'agora_nao'],
      ['2028-02-25', 'depois'],
      ['2025-01-01', 'depois'],
    ] as const) {
      const c = await answer(today, a);
      expect([c.answeredOn, c.askAgainOn]).toEqual([today, savingsAskAgainOn(a, today)]);
      expect(c.monthlyCents).toBeNull();
    }
    expect((await repo.getSavingsCheck(ctx))!.askAgainOn).toBe('2025-01-08');
    expect(await answer(T0, 'agora_nao')).toMatchObject({ askAgainOn: '2025-11-06', version: 14 });
  });

  it('a resposta é só da pessoa e não grava nada além dela: sem anotação, sem meta, sem conta; operação sem alvo', async () => {
    const repo = at();
    const before = await Promise.all([repo.getReturnReviewState(ctx), repo.listGoals(ctx), repo.listGoalMovementsInMonth(ctx, OCT), repo.listRecords(ctx, OCT), repo.listIncomeReferences(ctx)]);
    const key = newOperationKey();
    const current = (await repo.getSavingsCheck(ctx))!;
    const saved = await repo.setSavingsAnswer(key, ctx, current.version, 'consigo', 50000);
    expect(await Promise.all([repo.getReturnReviewState(ctx), repo.listGoals(ctx), repo.listGoalMovementsInMonth(ctx, OCT), repo.listRecords(ctx, OCT), repo.listIncomeReferences(ctx)])).toEqual(before);
    const ops = await clientFor(BRUNO, T0).from('record_operations').select('action, context_id, record_id, commitment_id, target_id').eq('idempotency_key', key);
    expect(ops.data).toEqual([{ action: 'responder_guardar', context_id: ctx, record_id: null, commitment_id: null, target_id: null }]);
    // As operações de metas e de renda não são buscadas como se fossem resposta, e vice-versa.
    expect(await repo.findGoalOperation(key)).toBeNull();
    expect(await repo.findOperation(key)).toBeNull();
    // Outra pessoa não lê a resposta, nem pelo repositório nem direto, e não responde no contexto dele; sem sessão, nada.
    expect(await ana.getSavingsCheck(ctx)).toBeNull();
    expect(await err(ana.setSavingsAnswer(newOperationKey(), ctx, saved.version, 'consigo', 50000))).toBe('sem_permissao');
    expect(await err(ana.setSavingsAnswer(newOperationKey(), randomUUID(), 0, 'depois'))).toBe('sem_permissao');
    const outsider = await clientFor(ANA, T0).from('savings_checks').select('context_id');
    expect(outsider.error).toBeNull();
    expect(outsider.data).toEqual([]);
    const anon = await clientFor(null).from('savings_checks').select('context_id');
    expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
    const db = clientFor(BRUNO, T0);
    expect((await db.from('savings_checks').insert({ person_id: BRUNO, context_id: ctx, answer: 'depois', answered_on: T0, ask_again_on: '2025-10-14' })).error).not.toBeNull();
    expect((await db.from('savings_checks').update({ answer: 'depois' }).eq('context_id', ctx)).error).not.toBeNull();
    expect((await db.from('savings_checks').delete().eq('context_id', ctx)).error).not.toBeNull();
    // Resultado incerto: a resposta se perde; repetir a mesma chave devolve a linha atual, sem gravar de novo.
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const lostKey = newOperationKey();
    const version = (await repo.getSavingsCheck(ctx))!.version;
    expect(await err(lost.setSavingsAnswer(lostKey, ctx, version, 'consigo', 45000))).toBe('rede');
    const landed = await repo.setSavingsAnswer(lostKey, ctx, version, 'consigo', 45000);
    expect(shape(landed)).toEqual(['consigo', 45000, T0, null, version + 1]);
    expect((await repo.getSavingsCheck(ctx))!.version).toBe(version + 1);
  });

  it('o plano com as metas da demonstração: etapas da reserva e das metas iguais ao core; "Usar este plano" e reserva mínima', async () => {
    const repo = at();
    const goals = await repo.listGoals(ctx);
    const movements = await repo.listGoalMovementsInMonth(ctx, OCT);
    const reserve = goals.find((g) => g.goalType === 'emergencia')!;
    const trip = goals.find((g) => g.name === 'Viagem de férias')!;
    expect(reserve.savedCents).toBe(350000);
    const plan = savingsPlan({ monthlyCents: 50000, essentialCents: reserve.essentialBaseCents, goals, movements, today: T0 });
    // Gastos essenciais R$ 3.750,00 e R$ 500,00 por mês, P0 em novembro (houve aporte em outubro): 1 mês falta R$ 250,00;
    // 3 meses faltam R$ 7.750,00; 6 meses faltam R$ 19.000,00 (a mesma data do plano da reserva); a viagem entra depois da 1ª etapa.
    expect(plan.firstProjectedMonth).toBe('2025-11');
    expect(plan.chosenStageId).toBe('reserva-1');
    expect(plan.stages.map((s) => [s.id, s.targetCents, s.missingCents, s.reachMonth])).toEqual([
      ['reserva-1', 375000, 25000, '2025-11'],
      ['reserva-3', 1125000, 775000, '2027-02'],
      ['reserva-6', 2250000, 1900000, '2028-12'],
      [`meta-${trip.id}`, 600000, 480000, '2026-09'],
    ]);
    expect(goalPlan(reserve, movements, T0).reachMonth).toBe('2028-12');

    // "Usar este plano": o banco aceita os campos que o core monta (etapa de 3 meses, valor por mês igual ao informado).
    const input = savingsReserveInput(plan, 'media_gastos', { stageId: 'reserva-3', existing: reserve })!;
    const updated = await repo.updateGoal(newOperationKey(), reserve.id, reserve.version, input);
    expect(updated.goal).toMatchObject({ targetCents: 1125000, essentialBaseCents: 375000, essentialMonths: 3, plannedMonthlyCents: 50000, name: 'Reserva para imprevistos', version: reserve.version + 1 });
    expect(updated.goal.savedCents).toBe(350000);
    // A lista segue a ordem de criação mesmo depois de a reserva ser alterada (a linha alterada não passa para o fim).
    expect((await repo.listGoals(ctx)).map((g) => g.id)).toEqual([reserve.id, trip.id]);

    // "Agora não" → reserva mínima: sem reserva (a antiga é excluída), o banco aceita a mínima de R$ 300,00 com o passo semanal.
    expect(weeklySavingsToMonthly(1000)).toBe(4333);
    await repo.deleteGoal(newOperationKey(), reserve.id, updated.goal.version);
    const minimum = await repo.createGoal(newOperationKey(), ctx, minimumReserveInput(30000, weeklySavingsToMonthly(1000)));
    expect(minimum.goal).toMatchObject({
      goalType: 'emergencia',
      name: 'Reserva para imprevistos',
      targetCents: 30000,
      essentialBaseCents: 30000,
      essentialMonths: 1,
      essentialBaseSource: 'reserva_minima',
      plannedMonthlyCents: 4333,
      savedCents: 0,
      status: 'ativa',
    });
    expect(minimum.movement).toBeNull();
    // Sem o plano da reserva mínima, as etapas voltam a contar o que a nova reserva guarda (nada).
    const none = savingsPlan({ monthlyCents: 4333, essentialCents: 375000, goals: await repo.listGoals(ctx), movements: await repo.listGoalMovementsInMonth(ctx, OCT), today: T0 });
    expect(none.stages[0]).toMatchObject({ id: 'reserva-1', missingCents: 375000, reachMonth: '2032-12' });
  });
});

describe('conversor da renda de referência, das metas e do plano de guardar', () => {
  // Sem rede: os argumentos das funções, a leitura das linhas (mês AAAA-MM-01 ↔ AAAA-MM, bigint) e os códigos de erro.
  const calls: [string, Record<string, unknown>][] = [];
  const ref = { id: 'r1', context_id: 'ctx', from_month: '2026-09-01', amount_cents: 600000, varies: false, created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b', amount_changed_at: null };
  const goal = {
    id: 'g1',
    context_id: 'ctx',
    goal_type: 'emergencia',
    name: 'Reserva para imprevistos',
    target_cents: 2250000,
    target_month: '2029-12-01',
    planned_monthly_cents: 50000,
    essential_base_cents: 375000,
    essential_months: 6,
    essential_base_source: 'media_gastos',
    status: 'ativa',
    created_by: 'p1',
    version: 1,
    created_at: 'a',
    updated_at: 'b',
    saved_cents: 350000,
    initial_cents: 300000,
    deposits_cents: 50000,
    withdrawals_cents: 0,
    income_cents: 0,
    appreciation_cents: 0,
    depreciation_cents: 0,
    last_movement_on: '2026-10-06',
    deleted_at: null,
    deleted_by: null,
  };
  const movement = { id: 'm1', goal_id: 'g1', context_id: 'ctx', kind: 'aporte', amount_cents: 50000, occurred_on: '2026-10-06', note: null, created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b' };
  const check = { person_id: 'p1', context_id: 'ctx', answer: 'consigo', monthly_cents: 30000, answered_on: '2026-10-07', ask_again_on: null, version: 1, created_at: 'a', updated_at: 'b' };
  const goalInput: NewGoalInput = {
    goalType: 'objetivo',
    name: 'Curso',
    targetCents: 120000,
    targetMonth: '2027-03',
    plannedMonthlyCents: 5000,
    essentialBaseCents: null,
    essentialMonths: null,
    essentialBaseSource: null,
    initialCents: 10000,
    initialOn: '2026-10-01',
  };

  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'in', 'is', 'gte', 'lt', 'order', 'range']) q[m] = () => q;
    q.maybeSingle = async () => ({ data: Array.isArray(result.data) ? (result.data[0] ?? null) : result.data, error: result.error });
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, { data: unknown; error?: unknown }> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table]?.data ?? null, error: tables[table]?.error ?? null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));

  it('renda de referência: AAAA-MM vira AAAA-MM-01 e volta; linha incoerente é recusada', async () => {
    calls.length = 0;
    const repo = fake({ set_income_reference: ref, delete_income_reference: { ...ref, version: 2, deleted_at: 'c', deleted_by: 'p1' } }, { income_references: { data: [ref] } });
    const expected = { id: 'r1', contextId: 'ctx', fromMonth: '2026-09', amountCents: 600000, varies: false, createdBy: 'p1', version: 1, createdAt: 'a', updatedAt: 'b', amountChangedAt: null };
    expect(await repo.listIncomeReferences('ctx')).toEqual([expected]);
    // O instante da última mudança do valor vem da coluna amount_changed_at.
    const changedRow = { ...ref, version: 2, amount_changed_at: '2026-10-05T12:00:00.000Z' };
    expect(await fake({}, { income_references: { data: [changedRow] } }).listIncomeReferences('ctx')).toEqual([
      { ...expected, version: 2, amountChangedAt: '2026-10-05T12:00:00.000Z' },
    ]);
    expect(await repo.setIncomeReference('chave-0001', 'ctx', '2026-09', 0, 600000, false)).toEqual(expected);
    expect(await repo.deleteIncomeReference('chave-0002', 'r1', 1)).toEqual({ ...expected, version: 2 });
    expect(calls).toEqual([
      ['set_income_reference', { p_idempotency_key: 'chave-0001', p_context_id: 'ctx', p_from_month: '2026-09-01', p_expected_version: 0, p_amount_cents: 600000, p_varies: false }],
      ['delete_income_reference', { p_idempotency_key: 'chave-0002', p_id: 'r1', p_expected_version: 1 }],
    ]);
    for (const bad of [{ ...ref, from_month: '2026-09-15' }, { ...ref, amount_cents: 0 }, { ...ref, amount_cents: 1_000_000_000 }, { ...ref, varies: null }, { ...ref, version: 0 }, { ...ref, amount_cents: 1.5 }]) {
      expect(await failure(fake({ set_income_reference: bad }).setIncomeReference('chave-0003', 'ctx', '2026-09', 0, 600000, false))).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    // bigint como texto (valores grandes) é aceito; texto qualquer, não.
    expect((await fake({ set_income_reference: { ...ref, amount_cents: '600000' } }).setIncomeReference('chave-0004', 'ctx', '2026-09', 0, 600000, false)).amountCents).toBe(600000);
    expect(await failure(fake({ set_income_reference: { ...ref, amount_cents: 'muito' } }).setIncomeReference('chave-0005', 'ctx', '2026-09', 0, 600000, false))).toEqual(['desconhecido', 'valor_inconsistente', null]);
    // Sem retorno, nunca uma referência inventada.
    expect(await failure(fake({}).setIncomeReference('chave-0006', 'ctx', '2026-09', 0, 600000, false))).toEqual(['desconhecido', 'desconhecido', null]);
  });

  it('metas: argumentos de cada função, prazo como AAAA-MM-01, observação nula e leitura da meta e do movimento', async () => {
    calls.length = 0;
    const result = { goal, movement };
    const repo = fake(
      { create_goal: result, update_goal: { goal, movement: null }, set_goal_status: { goal, movement: null }, delete_goal: { goal: { ...goal, deleted_at: 'c', saved_cents: 0, initial_cents: 0, deposits_cents: 0, last_movement_on: null }, movement: null }, add_goal_movement: result, update_goal_movement: result, delete_goal_movement: result },
      { goal_items: { data: [goal] }, goal_movements: { data: [movement] } },
    );
    const goalOut = {
      id: 'g1',
      contextId: 'ctx',
      goalType: 'emergencia',
      name: 'Reserva para imprevistos',
      targetCents: 2250000,
      targetMonth: '2029-12',
      plannedMonthlyCents: 50000,
      essentialBaseCents: 375000,
      essentialMonths: 6,
      essentialBaseSource: 'media_gastos',
      status: 'ativa',
      createdBy: 'p1',
      version: 1,
      createdAt: 'a',
      updatedAt: 'b',
      savedCents: 350000,
      initialCents: 300000,
      depositsCents: 50000,
      withdrawalsCents: 0,
      incomeCents: 0,
      appreciationCents: 0,
      depreciationCents: 0,
      lastMovementOn: '2026-10-06',
    };
    const movementOut = { id: 'm1', goalId: 'g1', contextId: 'ctx', kind: 'aporte', amountCents: 50000, occurredOn: '2026-10-06', note: null, accountId: null, createdBy: 'p1', version: 1, createdAt: 'a', updatedAt: 'b' };
    expect(await repo.listGoals('ctx')).toEqual([goalOut]);
    expect(await repo.getGoal('g1')).toEqual(goalOut);
    expect(await repo.listGoalMovements('g1')).toEqual([movementOut]);
    expect(await repo.listGoalMovementsInMonth('ctx', '2026-10')).toEqual([movementOut]);
    expect(await fake({}, { goal_items: { data: null } }).getGoal('nada')).toBeNull();

    expect(await repo.createGoal('chave-1001', 'ctx', goalInput)).toEqual({ goal: goalOut, movement: movementOut });
    await repo.createGoal('chave-1002', 'ctx', { ...goalInput, targetMonth: null, initialCents: null, initialOn: null });
    await repo.updateGoal('chave-1003', 'g1', 2, goalInput);
    await repo.setGoalStatus('chave-1004', 'g1', 3, 'arquivada');
    const deleted = await repo.deleteGoal('chave-1005', 'g1', 4);
    expect([deleted.goal.savedCents, deleted.goal.lastMovementOn, deleted.movement]).toEqual([0, null, null]);
    await repo.addGoalMovement('chave-1006', 'g1', 'resgate', { amountCents: 100, occurredOn: '2026-10-07', note: 'Conserto' });
    await repo.updateGoalMovement('chave-1007', 'm1', 2, { amountCents: 200, occurredOn: '2026-10-07', note: null });
    await repo.deleteGoalMovement('chave-1008', 'm1', 3);
    const fields = (input: NewGoalInput, month: string | null) => ({
      p_goal_type: input.goalType,
      p_name: input.name,
      p_target_cents: input.targetCents,
      p_target_month: month,
      p_planned_monthly_cents: input.plannedMonthlyCents,
      p_essential_base_cents: null,
      p_essential_months: null,
      p_essential_base_source: null,
    });
    expect(calls.slice(-8)).toEqual([
      ['create_goal', { p_idempotency_key: 'chave-1001', p_context_id: 'ctx', ...fields(goalInput, '2027-03-01'), p_initial_cents: 10000, p_initial_on: '2026-10-01' }],
      ['create_goal', { p_idempotency_key: 'chave-1002', p_context_id: 'ctx', ...fields(goalInput, null), p_initial_cents: null, p_initial_on: null }],
      ['update_goal', { p_idempotency_key: 'chave-1003', p_goal_id: 'g1', p_expected_version: 2, ...fields(goalInput, '2027-03-01') }],
      ['set_goal_status', { p_idempotency_key: 'chave-1004', p_goal_id: 'g1', p_expected_version: 3, p_status: 'arquivada' }],
      ['delete_goal', { p_idempotency_key: 'chave-1005', p_goal_id: 'g1', p_expected_version: 4 }],
      ['add_goal_movement', { p_idempotency_key: 'chave-1006', p_goal_id: 'g1', p_kind: 'resgate', p_amount_cents: 100, p_occurred_on: '2026-10-07', p_note: 'Conserto' }],
      ['update_goal_movement', { p_idempotency_key: 'chave-1007', p_movement_id: 'm1', p_expected_version: 2, p_amount_cents: 200, p_occurred_on: '2026-10-07', p_note: null }],
      ['delete_goal_movement', { p_idempotency_key: 'chave-1008', p_movement_id: 'm1', p_expected_version: 3 }],
    ]);
  });

  it('meta e movimento incoerentes são recusados: nunca mostrar um guardado ou um alvo errado', async () => {
    const bad = (g: object) => failure(fake({ create_goal: { goal: g, movement: null } }).createGoal('chave-2001', 'ctx', goalInput));
    const code = ['desconhecido', 'meta_inconsistente', null];
    expect(await bad({ ...goal, goal_type: 'poupanca' })).toEqual(code);
    expect(await bad({ ...goal, status: 'pausada' })).toEqual(code);
    expect(await bad({ ...goal, target_month: '2029-12-15' })).toEqual(code);
    expect(await bad({ ...goal, target_cents: 2250001 })).toEqual(code);
    expect(await bad({ ...goal, essential_base_source: 'chute' })).toEqual(code);
    expect(await bad({ ...goal, essential_months: null })).toEqual(code);
    expect(await bad({ ...goal, goal_type: 'objetivo' })).toEqual(code);
    expect(await bad({ ...goal, saved_cents: 350001 })).toEqual(code);
    expect(await bad({ ...goal, last_movement_on: '06/10/2026' })).toEqual(code);
    const objective = { ...goal, goal_type: 'objetivo', essential_base_cents: null, essential_months: null, essential_base_source: null };
    expect(await bad(objective)).toBeNull();
    const withMovement = (m: object) => failure(fake({ add_goal_movement: { goal, movement: m } }).addGoalMovement('chave-2002', 'g1', 'aporte', { amountCents: 1, occurredOn: '2026-10-07', note: null }));
    const movementCode = ['desconhecido', 'movimento_inconsistente', null];
    expect(await withMovement({ ...movement, kind: 'doacao' })).toEqual(movementCode);
    expect(await withMovement({ ...movement, amount_cents: 0 })).toEqual(movementCode);
    expect(await withMovement({ ...movement, amount_cents: -5 })).toEqual(movementCode);
    expect(await withMovement({ ...movement, occurred_on: '2026-10-6' })).toEqual(movementCode);
    expect(await withMovement({ ...movement, note: '' })).toEqual(movementCode);
    expect(await withMovement({ ...movement, note: 'x'.repeat(81) })).toEqual(movementCode);
    expect(await withMovement({ ...movement, note: 'x'.repeat(80) })).toBeNull();
    // Retorno sem meta: nunca uma meta inventada.
    expect(await failure(fake({ add_goal_movement: { goal: null, movement } }).addGoalMovement('chave-2003', 'g1', 'aporte', { amountCents: 1, occurredOn: '2026-10-07', note: null }))).toEqual(['desconhecido', 'desconhecido', null]);
  });

  it('findGoalOperation: meta pelo alvo; movimento pela meta do movimento; movimento ou meta ilegível devolve a meta em branco', async () => {
    expect(await fake({}, { record_operations: { data: null } }).findGoalOperation('x')).toBeNull();
    expect(await fake({}, { record_operations: { data: { action: 'criar_meta', target_id: 'g9' } } }).findGoalOperation('x')).toEqual({ action: 'criar_meta', goalId: 'g9', movementId: null });
    expect(await fake({}, { record_operations: { data: { action: 'excluir_meta', target_id: 'g9' } } }).findGoalOperation('x')).toEqual({ action: 'excluir_meta', goalId: 'g9', movementId: null });
    const tables = (row: unknown) => ({ record_operations: { data: { action: 'alterar_movimento_meta', target_id: 'm9' } }, goal_movements: { data: row } });
    expect(await fake({}, tables({ goal_id: 'g1' })).findGoalOperation('x')).toEqual({ action: 'alterar_movimento_meta', goalId: 'g1', movementId: 'm9' });
    expect(await fake({}, tables(null)).findGoalOperation('x')).toEqual({ action: 'alterar_movimento_meta', goalId: '', movementId: 'm9' });
    expect(await failure(fake({}, { record_operations: { data: { action: 'criar_meta', target_id: null } } }).findGoalOperation('x'))).toEqual(['desconhecido', 'operacao_inconsistente', null]);
  });

  it('plano de guardar: argumentos (valor nulo explícito), leitura da linha e linha incoerente recusada', async () => {
    calls.length = 0;
    const repo = fake({ set_savings_answer: check }, { savings_checks: { data: check } });
    const expected = { contextId: 'ctx', answer: 'consigo', monthlyCents: 30000, answeredOn: '2026-10-07', askAgainOn: null, version: 1, createdAt: 'a', updatedAt: 'b' };
    expect(await repo.getSavingsCheck('ctx')).toEqual(expected);
    expect(await fake({}, { savings_checks: { data: null } }).getSavingsCheck('ctx')).toBeNull();
    expect(await repo.setSavingsAnswer('chave-3001', 'ctx', 0, 'consigo', 30000)).toEqual(expected);
    await repo.setSavingsAnswer('chave-3002', 'ctx', 1, 'depois');
    expect(calls).toEqual([
      ['set_savings_answer', { p_idempotency_key: 'chave-3001', p_context_id: 'ctx', p_expected_version: 0, p_answer: 'consigo', p_monthly_cents: 30000 }],
      ['set_savings_answer', { p_idempotency_key: 'chave-3002', p_context_id: 'ctx', p_expected_version: 1, p_answer: 'depois', p_monthly_cents: null }],
    ]);
    const bad = (row: object) => failure(fake({ set_savings_answer: row }).setSavingsAnswer('chave-3003', 'ctx', 0, 'consigo', 30000));
    const code = ['desconhecido', 'guardar_inconsistente', null];
    expect(await bad({ ...check, answer: 'talvez' })).toEqual(code);
    expect(await bad({ ...check, monthly_cents: null })).toEqual(code);
    expect(await bad({ ...check, monthly_cents: 99 })).toEqual(code);
    expect(await bad({ ...check, ask_again_on: '2026-11-06' })).toEqual(code);
    expect(await bad({ ...check, answer: 'agora_nao' })).toEqual(code);
    expect(await bad({ ...check, answer: 'agora_nao', monthly_cents: null, ask_again_on: null })).toEqual(code);
    expect(await bad({ ...check, answer: 'agora_nao', monthly_cents: null, ask_again_on: '2026-10-07' })).toEqual(code);
    expect(await bad({ ...check, answer: 'agora_nao', monthly_cents: null, ask_again_on: '2026-11-06' })).toBeNull();
    expect(await bad({ ...check, answered_on: '7/10/2026' })).toEqual(code);
    expect(await bad({ ...check, version: 0 })).toEqual(code);
  });

  it('listas longas são lidas em páginas de 500, na ordem, até a última (uma lista incompleta nunca aparece como completa)', async () => {
    const rows = Array.from({ length: 1203 }, (_, i) => ({ ...movement, id: `m${String(i).padStart(4, '0')}` }));
    const ranges: [number, number][] = [];
    const db = {
      from: () => {
        const q: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'is', 'gte', 'lt', 'order']) q[m] = () => q;
        q.range = (from: number, to: number) => {
          ranges.push([from, to]);
          const page = { data: rows.slice(from, to + 1), error: null };
          return { then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(page).then(resolve, reject) };
        };
        return q;
      },
    };
    const repo = new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
    const list = await repo.listGoalMovements('g1');
    expect(list.map((m) => m.id)).toEqual(rows.map((m) => m.id));
    expect(ranges).toEqual([[0, 499], [500, 999], [1000, 1499]]);
    // Uma página exata de 500 pede a seguinte, que vem vazia.
    ranges.length = 0;
    rows.length = 500;
    expect(await repo.listGoalMovementsInMonth('ctx', '2026-10')).toHaveLength(500);
    expect(ranges).toEqual([[0, 499], [500, 999]]);
  });

  it('códigos de erro: cada um volta com o próprio nome (o mais longo vence); só dois detalhes seguem, e nada é registrado em log', async () => {
    const codes = [
      'referencia_fora_do_intervalo',
      'mes_invalido',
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
      'resposta_invalida',
      // Os que já existiam e as metas reaproveitam, inclusive o que termina com outro código.
      'valor_invalido',
      'valor_acima_do_limite',
      'modo_de_valor_invalido',
      'tipo_invalido',
      'data_invalida',
      'data_futura',
      'versao_desatualizada',
      'chave_reutilizada',
      'nao_encontrado',
      'sem_permissao',
    ] as const;
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of codes) {
        // O PostgREST manda o nome em message (às vezes com prefixo) e o texto do Postgres em details.
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
          expect(await failure(repo.addGoalMovement('chave-4001', 'g1', 'aporte', { amountCents: 1, occurredOn: '2026-10-07', note: null }))).toEqual([code, code, null]);
          expect(await failure(repo.setSavingsAnswer('chave-4002', 'ctx', 0, 'depois'))).toEqual([code, code, null]);
          expect(await failure(repo.setIncomeReference('chave-4003', 'ctx', '2026-09', 0, 100, false))).toEqual([code, code, null]);
        }
      }
      // Detalhes: só "dia=AAAA-MM-DD" (saldo da meta) e "versao_atual=N" (versão), e só nesses dois códigos.
      const withDetails = (message: string, details: unknown) =>
        failure(fake({}, {}, { message, code: 'PT409', details }).addGoalMovement('chave-4004', 'g1', 'resgate', { amountCents: 1, occurredOn: '2026-10-07', note: null }));
      expect(await withDetails('saldo_da_meta_insuficiente', 'dia=2026-10-02')).toEqual(['saldo_da_meta_insuficiente', 'saldo_da_meta_insuficiente', 'dia=2026-10-02']);
      expect(await withDetails('saldo_da_meta_insuficiente', 'dia=2026-10-02 (valor R$ 3.500,00)')).toEqual(['saldo_da_meta_insuficiente', 'saldo_da_meta_insuficiente', null]);
      expect(await withDetails('saldo_da_meta_insuficiente', 'versao_atual=2')).toEqual(['saldo_da_meta_insuficiente', 'saldo_da_meta_insuficiente', null]);
      expect(await withDetails('versao_desatualizada', 'versao_atual=12')).toEqual(['versao_desatualizada', 'versao_desatualizada', 'versao_atual=12']);
      expect(await withDetails('versao_desatualizada', 'dia=2026-10-02')).toEqual(['versao_desatualizada', 'versao_desatualizada', null]);
      expect(await withDetails('versao_desatualizada', 'versao_atual=2; Key (id)=(1)')).toEqual(['versao_desatualizada', 'versao_desatualizada', null]);
      expect(await withDetails('versao_desatualizada', null)).toEqual(['versao_desatualizada', 'versao_desatualizada', null]);
      expect(await withDetails('sem_permissao', 'versao_atual=2')).toEqual(['sem_permissao', 'sem_permissao', null]);
      // Erro de rede e erro desconhecido não carregam nenhum detalhe.
      expect(await failure(fake({}, {}, { message: 'Failed to fetch' }).listGoals('ctx'))).toEqual(['rede', 'rede', null]);
      expect(await failure(fake({}, {}, { message: 'falha estranha', code: 'XX000', details: 'dia=2026-10-02' }).setSavingsAnswer('chave-4005', 'ctx', 0, 'depois'))).toEqual(['desconhecido', 'falha estranha', null]);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});

// ---------------------------------------------------------------------------
// Ciclo E · cartões de crédito (D-037) e notas fiscais (D-038)
// ---------------------------------------------------------------------------

describe('API real: cartões de crédito e notas fiscais (Ciclo E, D-037 e D-038)', () => {
  // Bruno repete a sequência de aceite cinco anos adiante (hoje 07/10/2031), num período em que nenhum bloco anterior gravou
  // nada. Ana é a pessoa de fora. Cartões, notas e pessoas FICTÍCIOS; as notas vêm da nota de exemplo do core (homologação,
  // domínio inexistente) e o app só manda o RESUMO da chave, nunca a chave de 44 caracteres.
  const T0 = '2031-10-07';
  const AFTER_CLOSING = '2031-11-12';
  const OCT = '2031-10';
  const NOV = '2031-11';
  const DEC = '2031-12';
  const JAN = '2032-01';
  const AUG = '2032-08';
  const bruno = repoFor(BRUNO, T0);
  // O dia seguinte ao fechamento de novembro (03/11): só então a fatura de novembro aceita o pagamento.
  const late = repoFor(BRUNO, AFTER_CLOSING);
  const ana = repoFor(ANA, T0);
  let ctx = '';
  let account = '';
  let card: Card;
  let tenis: CardEntry;
  let notebook: CardEntry;
  let restaurante: CardEntry;
  let anuidade: CardEntry;
  let estorno: CardEntry;

  const nubank: CardInput = { name: 'Nubank', lastDigits: '1234', closingDay: 3, dueDay: 10, limitCents: 500000 };
  const purchase = (description: string, totalCents: Cents, purchasedOn: IsoDate, installments = 1, category: string | null = 'Lazer') => ({
    description,
    category,
    purchasedOn,
    totalCents,
    installments,
  });
  const invoicesOf = (c: Pick<Card, 'id' | 'closingDay' | 'dueDay'> = card, today: IsoDate = T0) => loadInvoices(repoFor(BRUNO, today), c, today);
  const totalsOf = async (c: Card = card) => (await bruno.listInvoiceItems(c.id)).map((i) => [i.month, i.totalCents]);
  const paidOfOctober = async () => summarizeMonth(await bruno.listRecords(ctx, OCT), ctx, OCT).paidCents;
  const code = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)),
    );
  /** O resumo da nota de exemplo do mês, e a chave de 44 caracteres que NUNCA pode chegar ao banco. */
  const note = (month: IsoMonth) => {
    const r = readReceiptCode(exampleReceiptQr(month));
    if (!r.ok) throw new Error('nota de exemplo inválida');
    return { digest: r.key.digest, rawKey: r.key.key };
  };

  /** month_committed pela API é igual ao summarizeCommitted do core, inclusive o grupo "Faturas de cartão". */
  const committedCard = async (month: IsoMonth) => {
    const repo = repoFor(BRUNO, T0);
    const s = summarizeCommitted(await repo.listCommitments(ctx, month), ctx, month, T0, await repo.listIncomeReferences(ctx), await repo.listSeries(ctx));
    const { data, error } = await clientFor(BRUNO, T0).rpc('month_committed', { p_context_id: ctx, p_month: `${month}-01` }).single();
    expect(error).toBeNull();
    const r = data as CommittedRow & { card_cents: number; card_permille: number | null };
    expect([Number(r.card_cents), r.card_permille === null ? null : Number(r.card_permille), Number(r.committed_cents), Number(r.other_cents)]).toEqual([
      s.cardCents,
      s.cardPermille,
      s.committedCents,
      s.otherCents,
    ]);
    return s;
  };

  beforeAll(async () => {
    const space = (await bruno.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
  });

  it('cadastrar o cartão guarda só apelido e final; repetir a chave devolve o mesmo cartão', async () => {
    expect(await bruno.listCards(ctx)).toEqual([]);
    const key = newOperationKey();
    const w = await bruno.createCard(key, ctx, nubank);
    card = w.card;
    expect(card).toMatchObject({
      name: 'Nubank',
      lastDigits: '1234',
      closingDay: 3,
      dueDay: 10,
      limitCents: 500000,
      status: 'ativo',
      version: 1,
      usedCents: 0,
      // Hoje (07/10) já passou do fechamento de outubro: a compra de hoje cai na fatura que vence em novembro.
      currentMonth: NOV,
      currentClosingOn: '2031-11-03',
      currentDueOn: '2031-11-10',
    });
    expect([w.entry, w.invoices, w.commitments]).toEqual([null, [], []]);
    expect((await bruno.createCard(key, ctx, nubank)).card.id).toBe(card.id);
    expect(await code(bruno.createCard(key, ctx, { ...nubank, closingDay: 4 }))).toEqual(['chave_reutilizada', null]);
    expect(await bruno.findCardOperation(key)).toEqual({ action: 'criar_cartao', cardId: card.id, entryId: null, commitmentId: null, recordId: null });
    expect(await bruno.findCardOperation(newOperationKey())).toBeNull();
    expect(await bruno.listCards(ctx)).toEqual([card]);
    expect(await bruno.getCard(card.id)).toEqual(card);
    // A tabela nunca guarda mais que o apelido e os 4 últimos dígitos.
    const row = await clientFor(BRUNO).from('cards').select('*').eq('id', card.id).single();
    expect(Object.keys(row.data!).filter((k) => /number|numero|cvv|expir|validade|cpf/i.test(k))).toEqual([]);
  });

  it('validação do cartão também no banco, na ordem das conferências', async () => {
    const make = (patch: Partial<CardInput>) => code(bruno.createCard(newOperationKey(), ctx, { ...nubank, ...patch }));
    expect(await make({ name: '' })).toEqual(['apelido_invalido', null]);
    expect(await make({ name: 'x'.repeat(31) })).toEqual(['apelido_invalido', null]);
    // Número de cartão no apelido, com qualquer separador: o app nunca guarda.
    expect(await make({ name: '4111 1111 1111 1111' })).toEqual(['apelido_invalido', null]);
    expect(await make({ name: '4111-1111-1111-1111' })).toEqual(['apelido_invalido', null]);
    expect(await make({ lastDigits: '12a4' })).toEqual(['final_invalido', null]);
    expect(await make({ lastDigits: '12345' })).toEqual(['final_invalido', null]);
    expect(await make({ closingDay: 0 })).toEqual(['dia_de_fechamento_invalido', null]);
    expect(await make({ dueDay: 32 })).toEqual(['dia_de_vencimento_invalido', null]);
    expect(await make({ limitCents: 50 })).toEqual(['limite_invalido', null]);
    expect(await make({ limitCents: 1_000_000_000 })).toEqual(['limite_invalido', null]);
    // Apelido com dígitos espalhados é aceito; sem final e sem limite também.
    const free = await bruno.createCard(newOperationKey(), ctx, { name: 'Conta 0001 12345678-9', lastDigits: null, closingDay: 31, dueDay: 5, limitCents: null });
    expect([free.card.name, free.card.lastDigits, free.card.limitCents]).toEqual(['Conta 0001 12345678-9', null, null]);
    await bruno.deleteCard(newOperationKey(), free.card.id, free.card.version);
    expect((await bruno.listCards(ctx)).map((c) => c.id)).toEqual([card.id]);
  });

  it('outra pessoa não vê o cartão, não lança nem cria cartão no contexto', async () => {
    expect(await ana.getCard(card.id)).toBeNull();
    expect(await ana.listCards(ctx)).toEqual([]);
    expect(await ana.listCardEntries(card.id)).toEqual([]);
    expect(await ana.listInvoiceItems(card.id)).toEqual([]);
    expect(await ana.listInvoiceCommitments(card.id)).toEqual([]);
    expect(await code(ana.addCardPurchase(newOperationKey(), card.id, purchase('Invasão', 100, T0)))).toEqual(['nao_encontrado', null]);
    expect(await code(ana.updateCard(newOperationKey(), card.id, 1, nubank))).toEqual(['nao_encontrado', null]);
    expect(await code(ana.deleteCard(newOperationKey(), card.id, 1))).toEqual(['nao_encontrado', null]);
    expect(await code(ana.payInvoice(newOperationKey(), card.id, NOV, 1, 100, T0))).toEqual(['nao_encontrado', null]);
    expect(await code(ana.createCard(newOperationKey(), ctx, nubank))).toEqual(['sem_permissao', null]);
    expect(await ana.findCardOperation(newOperationKey())).toBeNull();
    // Gravação direta nas tabelas de cartão é recusada.
    const direct = await clientFor(BRUNO).from('cards').insert({ context_id: ctx, nickname: 'Direto', closing_day: 1, due_day: 2, created_by: BRUNO });
    expect(direct.error).not.toBeNull();
    expect((await clientFor(null).from('card_items').select('id')).data ?? []).toEqual([]);
  });

  it('compras parceladas viram faturas e contas a pagar; compra no cartão não entra em Pago', async () => {
    const t = await bruno.addCardPurchase(newOperationKey(), card.id, purchase('Tênis de corrida', 60000, '2031-10-05', 3));
    tenis = t.entry!;
    expect(tenis).toMatchObject({ kind: 'compra', description: 'Tênis de corrida', category: 'Lazer', amountCents: 60000, installments: 3, invoiceMonth: NOV, purchasedOn: '2031-10-05', receiptKey: null, version: 1 });
    expect(t.invoices.map((i) => [i.month, i.totalCents])).toEqual([[NOV, 20000], [DEC, 20000], [JAN, 20000]]);
    expect(t.commitments.map((c) => [c.invoice!.month, c.amountCents])).toEqual([[NOV, 20000], [DEC, 20000], [JAN, 20000]]);
    notebook = (await bruno.addCardPurchase(newOperationKey(), card.id, purchase('Notebook', 150000, '2031-10-05', 10, 'Educação'))).entry!;
    restaurante = (await bruno.addCardPurchase(newOperationKey(), card.id, purchase('Restaurante', 20000, '2031-10-06'))).entry!;
    expect(notebook.invoiceMonth).toBe(NOV);

    // Novembro 550,00; dezembro e janeiro 350,00; de fevereiro a agosto 150,00 (as dez faturas do Notebook).
    const expected = [[NOV, 55000], [DEC, 35000], [JAN, 35000], ...['2032-02', '2032-03', '2032-04', '2032-05', '2032-06', '2032-07', AUG].map((m) => [m, 15000])];
    expect(await totalsOf()).toEqual(expected);
    const invoices = await invoicesOf();
    expect(invoices.map((i) => [i.month, i.totalCents])).toEqual(expected);
    expect((await bruno.getCard(card.id))!.usedCents).toBe(230000);
    expect(cardLimitUsed(invoices)).toBe(230000);
    expect(await paidOfOctober()).toBe(0);
    expect((await bruno.listCardEntries(card.id)).map((e) => e.id)).toEqual([tenis.id, notebook.id, restaurante.id]);
    expect(await bruno.getCardEntry(notebook.id)).toEqual(notebook);

    // A conta da fatura é uma conta a pagar comum, estimada até o fechamento, e o "Ainda a pagar" a conta uma vez.
    // listCommitments traz também as abertas de outros meses: só a fatura que vence em novembro.
    const nov = (await bruno.listCommitments(ctx, NOV)).filter((c) => c.invoice?.month === NOV);
    expect(nov).toHaveLength(1);
    expect(nov[0]).toMatchObject({
      description: 'Fatura Nubank',
      amountCents: 55000,
      dueOn: '2031-11-10',
      status: 'aberto',
      amountIsEstimate: true,
      category: null,
      series: null,
      invoice: { cardId: card.id, month: NOV, closingOn: '2031-11-03' },
    });
    expect((await bruno.listInvoiceCommitments(card.id)).map((c) => [c.invoice!.month, c.amountCents])).toEqual(expected);
    const toPay = await checkedToPay(BRUNO, ctx, NOV, T0);
    expect([toPay.dueInMonthCents, toPay.estimatedCents]).toEqual([55000, 55000]);
    expect((await committedCard(NOV)).cardCents).toBe(55000);
  });

  it('compra recusada pelo banco: parcelas, data, valor, descrição e categoria', async () => {
    const buy = (patch: Partial<ReturnType<typeof purchase>>) => code(bruno.addCardPurchase(newOperationKey(), card.id, { ...purchase('Teste', 1000, T0), ...patch }));
    expect(await buy({ installments: 49 })).toEqual(['parcelas_invalidas', null]);
    expect(await buy({ installments: 0 })).toEqual(['parcelas_invalidas', null]);
    expect(await buy({ totalCents: 2, installments: 3 })).toEqual(['parcelas_invalidas', null]);
    expect(await buy({ purchasedOn: '2031-10-08' })).toEqual(['data_futura', null]);
    expect(await buy({ purchasedOn: '2027-09-30' })).toEqual(['data_invalida', null]);
    expect(await buy({ totalCents: 0 })).toEqual(['valor_invalido', null]);
    expect(await buy({ totalCents: 1_000_000_000 })).toEqual(['valor_acima_do_limite', null]);
    expect(await buy({ description: '  ' })).toEqual(['descricao_obrigatoria', null]);
    expect(await buy({ description: 'x'.repeat(81) })).toEqual(['descricao_longa', null]);
    expect(await buy({ category: 'x'.repeat(41) })).toEqual(['categoria_invalida', null]);
    expect(await bruno.listCardEntries(card.id)).toHaveLength(3);
  });

  it('encargo e estorno entram na fatura; editar e excluir respeitam versão e tipo', async () => {
    anuidade = (await bruno.addCardCharge(newOperationKey(), card.id, { chargeType: 'anuidade', amountCents: 3000, invoiceMonth: NOV })).entry!;
    expect(anuidade).toMatchObject({ kind: 'encargo', chargeType: 'anuidade', amountCents: 3000, invoiceMonth: NOV, description: null, category: null, purchasedOn: null, installments: 1 });
    const r = await bruno.addCardRefund(newOperationKey(), card.id, { description: 'Devolução da loja', category: 'Lazer', amountCents: 5000, invoiceMonth: NOV });
    estorno = r.entry!;
    expect(estorno).toMatchObject({ kind: 'estorno', description: 'Devolução da loja', category: 'Lazer', amountCents: 5000, invoiceMonth: NOV, sourceMonth: null });
    // 550,00 + 30,00 de anuidade - 50,00 de estorno.
    expect(r.invoices.find((i) => i.month === NOV)).toMatchObject({ totalCents: 53000, purchasesCents: 55000, chargesCents: 3000, refundsCents: 5000, carriedInCents: 0, creditCents: 0 });
    expect((await bruno.listCommitments(ctx, NOV)).find((c) => c.invoice?.month === NOV)!.amountCents).toBe(53000);
    expect((await committedCard(NOV)).cardCents).toBe(53000);

    const bad = (input: Parameters<typeof bruno.addCardCharge>[2]) => code(bruno.addCardCharge(newOperationKey(), card.id, input));
    expect(await bad({ chargeType: 'taxa' as 'juros', amountCents: 100, invoiceMonth: NOV })).toEqual(['tipo_de_encargo_invalido', null]);
    expect(await bad({ chargeType: 'juros', amountCents: 0, invoiceMonth: NOV })).toEqual(['valor_invalido', null]);
    expect(await bad({ chargeType: 'juros', amountCents: 100, invoiceMonth: '2036-01' })).toEqual(['mes_invalido', null]);
    expect(await code(bruno.addCardRefund(newOperationKey(), card.id, { description: '', category: null, amountCents: 100, invoiceMonth: NOV }))).toEqual(['descricao_obrigatoria', null]);

    // Editar o encargo: valor novo inteiro, versão nova; a versão antiga não sobrescreve; tipo errado é recusado.
    const edited = await bruno.updateCardEntry(newOperationKey(), anuidade.id, anuidade.version, { kind: 'encargo', chargeType: 'tarifa', amountCents: 3500, invoiceMonth: NOV });
    expect(edited.entry).toMatchObject({ id: anuidade.id, chargeType: 'tarifa', amountCents: 3500, version: anuidade.version + 1 });
    expect(edited.invoices.find((i) => i.month === NOV)!.totalCents).toBe(53500);
    expect(await code(bruno.updateCardEntry(newOperationKey(), anuidade.id, anuidade.version, { kind: 'encargo', chargeType: 'anuidade', amountCents: 3000, invoiceMonth: NOV }))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(await code(bruno.updateCardEntry(newOperationKey(), anuidade.id, edited.entry!.version, { kind: 'estorno', description: 'x', category: null, amountCents: 3500, invoiceMonth: NOV }))).toEqual(['tipo_invalido', null]);
    const back = await bruno.updateCardEntry(newOperationKey(), anuidade.id, edited.entry!.version, { kind: 'encargo', chargeType: 'anuidade', amountCents: 3000, invoiceMonth: NOV });
    anuidade = back.entry!;
    expect(back.invoices.find((i) => i.month === NOV)!.totalCents).toBe(53000);

    // Campo que o tipo não usa: o app nunca o manda, e o banco recusa se vier.
    const raw = await clientFor(BRUNO, T0).rpc('update_card_entry', {
      p_idempotency_key: newOperationKey(),
      p_entry_id: anuidade.id,
      p_expected_version: anuidade.version,
      p_kind: 'encargo',
      p_amount_cents: 3000,
      p_occurred_on: null,
      p_description: 'não se aplica',
      p_category: null,
      p_invoice_month: `${NOV}-01`,
      p_charge_kind: 'anuidade',
    });
    expect(raw.error?.message).toBe('campo_nao_se_aplica');

    // Compra: descrição e categoria mudam com valor, data e parcelas iguais; o total é sempre o novo inteiro.
    const renamed = await bruno.updateCardEntry(newOperationKey(), restaurante.id, restaurante.version, { kind: 'compra', ...purchase('Restaurante japonês', 20000, '2031-10-06') });
    restaurante = renamed.entry!;
    expect(restaurante).toMatchObject({ description: 'Restaurante japonês', amountCents: 20000, version: 2 });
    expect(await totalsOf()).toContainEqual([NOV, 53000]);
  });

  it('pagamento parcial: gasto em Pago, saldo anterior na fatura seguinte, Por categoria e desfazer', async () => {
    const nov = (await bruno.listInvoiceItems(card.id)).find((i) => i.month === NOV)!;
    expect(nov).toMatchObject({ status: 'aberta', totalCents: 53000, toPayCents: 53000, amountIsEstimate: true, paidRecordId: null });
    // Em 07/10 a fatura de novembro ainda está aberta (fecha em 03/11): o banco recusa o pagamento, qualquer que seja o valor.
    expect(await code(bruno.payInvoice(newOperationKey(), card.id, NOV, nov.commitmentVersion!, 30000, T0))).toEqual(['fatura_aberta', null]);
    expect(await code(bruno.payInvoice(newOperationKey(), card.id, NOV, nov.commitmentVersion!, 0, T0))).toEqual(['fatura_aberta', null]);
    expect(await code(bruno.payInvoice(newOperationKey(), card.id, DEC, 1, 100, T0))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(await paidOfOctober()).toBe(0);
    // Em 12/11 ela já fechou: o pagamento vale, e a data pode ser anterior ao fechamento (quem pagou antes informa o dia).
    const pay = (patch: Partial<{ version: number; cents: Cents; on: IsoDate; accountId: string | null }> = {}) =>
      late.payInvoice(newOperationKey(), card.id, NOV, patch.version ?? nov.commitmentVersion!, patch.cents ?? 30000, patch.on ?? T0, patch.accountId ?? null);
    expect(await code(pay({ cents: 0 }))).toEqual(['valor_invalido', null]);
    expect(await code(pay({ cents: 53001 }))).toEqual(['valor_acima_da_fatura', null]);
    expect(await code(pay({ on: '2031-11-13' }))).toEqual(['data_futura', null]);
    expect(await code(pay({ on: '2020-01-01' }))).toEqual(['data_invalida', null]);
    expect(await code(pay({ version: nov.commitmentVersion! + 5 }))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(await code(pay({ accountId: randomUUID() }))).toEqual(['conta_invalida', null]);
    expect(await code(late.payInvoice(newOperationKey(), card.id, '2031-03', 1, 100, T0))).toEqual(['nao_encontrado', null]);
    expect(await paidOfOctober()).toBe(0);

    const key = newOperationKey();
    const paid = await late.payInvoice(key, card.id, NOV, nov.commitmentVersion!, 30000, T0, account);
    expect(paid.record).toMatchObject({
      kind: 'despesa',
      amountCents: 30000,
      occurredOn: T0,
      description: 'Fatura Nubank (novembro)',
      category: null,
      accountId: account,
      commitmentId: paid.commitment.id,
      invoice: { cardId: card.id, month: NOV },
      receiptKey: null,
    });
    expect(paid.commitment).toMatchObject({ status: 'quitado', payment: { recordId: paid.record.id, amountCents: 30000, paidOn: T0 }, invoice: { cardId: card.id, month: NOV } });
    // 530,00 - 300,00: 230,00 viram o saldo anterior de dezembro, sem juros.
    expect(paid.entry).toMatchObject({ kind: 'saldo_anterior', amountCents: 23000, invoiceMonth: DEC, sourceMonth: NOV, paymentRecordId: paid.record.id, description: null });
    expect(paid.invoices.find((i) => i.month === NOV)).toMatchObject({ status: 'paga_em_parte', paidCents: 30000, paidOn: T0, paidRecordId: paid.record.id, leftOverCents: 23000, toPayCents: 0 });
    expect(paid.invoices.find((i) => i.month === DEC)).toMatchObject({ totalCents: 58000, carriedInCents: 23000, status: 'aberta' });
    expect(paid.commitments.find((c) => c.invoice!.month === DEC)!.amountCents).toBe(58000);
    // Repetir a chave devolve o mesmo pagamento; a operação é achada pela chave.
    expect((await late.payInvoice(key, card.id, NOV, nov.commitmentVersion!, 30000, T0, account)).record.id).toBe(paid.record.id);
    expect(await bruno.findCardOperation(key)).toEqual({ action: 'pagar_fatura', cardId: card.id, entryId: null, commitmentId: paid.commitment.id, recordId: paid.record.id });
    expect(await paidOfOctober()).toBe(30000);
    expect((await committedCard(DEC)).cardCents).toBe(58000);

    // Por categoria: o pagamento se divide pelas categorias da fatura; sem a fatura, cai em "Sem categoria".
    const records = await bruno.listRecords(ctx, OCT);
    const shares = categoryBreakdown(records, await loadInvoicesOfRecords(bruno, records, T0));
    expect(shares.reduce((sum, r) => sum + r.cents, 0)).toBe(30000);
    expect(shares.length).toBeGreaterThan(1);
    expect(categoryBreakdown(records).map((r) => [r.category, r.cents])).toEqual([[null, 30000]]);
    expect(await bruno.getRecord(paid.record.id)).toEqual(paid.record);

    // O gasto de um pagamento de fatura só muda de conta e de data; a conta da fatura só muda pelo cartão.
    expect(await code(bruno.deleteRecord(newOperationKey(), paid.record.id, paid.record.version))).toEqual(['pagamento_de_fatura', null]);
    const same = { accountId: account, amountCents: 30000, occurredOn: T0, description: paid.record.description, category: null };
    expect(await code(bruno.updateRecord(newOperationKey(), paid.record.id, paid.record.version, { ...same, amountCents: 29000 }))).toEqual(['pagamento_de_fatura', null]);
    expect(await code(bruno.updateRecord(newOperationKey(), paid.record.id, paid.record.version, { ...same, description: 'Outra' }))).toEqual(['pagamento_de_fatura', null]);
    const moved = await bruno.updateRecord(newOperationKey(), paid.record.id, paid.record.version, { ...same, occurredOn: '2031-10-06' });
    expect([moved.occurredOn, moved.invoice]).toEqual(['2031-10-06', { cardId: card.id, month: NOV }]);
    const novItem = (await bruno.listInvoiceItems(card.id)).find((i) => i.month === NOV)!;
    expect([novItem.paidOn, novItem.status]).toEqual(['2031-10-06', 'paga_em_parte']);

    // Conta de fatura: nenhuma função de conta a pagar a toca.
    const dec = paid.commitments.find((c) => c.invoice!.month === DEC)!;
    const novCommitment = (await bruno.getCommitment(paid.commitment.id))!;
    const input: CommitmentInput = { amountCents: 1000, dueOn: dec.dueOn, description: 'Outra', category: null };
    expect(await code(bruno.updateCommitment(newOperationKey(), dec.id, dec.version, input))).toEqual(['conta_de_fatura', null]);
    expect(await code(bruno.deleteCommitment(newOperationKey(), dec.id, dec.version))).toEqual(['conta_de_fatura', null]);
    expect(await code(bruno.payCommitment(newOperationKey(), dec.id, dec.version, { accountId: account, amountCents: dec.amountCents, paidOn: T0, category: null }))).toEqual(['conta_de_fatura', null]);
    expect(await code(bruno.undoCommitmentPayment(newOperationKey(), novCommitment.id, novCommitment.version))).toEqual(['conta_de_fatura', null]);
    expect(await code(pay({ version: novCommitment.version }))).toEqual(['compromisso_quitado', null]);

    // Desfazer: apaga o gasto e o saldo anterior e reabre a conta.
    expect(await code(bruno.undoInvoicePayment(newOperationKey(), card.id, NOV, novCommitment.version + 3))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(await code(bruno.undoInvoicePayment(newOperationKey(), card.id, DEC, dec.version))).toEqual(['compromisso_aberto', null]);
    const undone = await bruno.undoInvoicePayment(newOperationKey(), card.id, NOV, novCommitment.version);
    expect(undone.record.id).toBe(paid.record.id);
    expect(undone.commitment).toMatchObject({ status: 'aberto', payment: null, amountCents: 53000 });
    expect(undone.entry).toMatchObject({ id: paid.entry!.id, kind: 'saldo_anterior' });
    expect(undone.invoices.find((i) => i.month === NOV)).toMatchObject({ status: 'aberta', totalCents: 53000, paidRecordId: null });
    expect(undone.invoices.find((i) => i.month === DEC)).toMatchObject({ totalCents: 35000, carriedInCents: 0 });
    expect(await bruno.getRecord(paid.record.id)).toBeNull();
    expect(await bruno.getCardEntry(paid.entry!.id)).toBeNull();
    expect(await paidOfOctober()).toBe(0);
    expect((await bruno.getCard(card.id))!.usedCents).toBe(230000 + 3000 - 5000);
    await checkedToPay(BRUNO, ctx, DEC, T0);
  });

  it('a fatura aberta não aceita pagamento; depois do fechamento paga com a data real; a compra de uma fatura paga é recusada', async () => {
    const lost = new SupabaseRepository(clientFor(BRUNO, AFTER_CLOSING, lostResponse), { id: BRUNO });
    const nov = (await bruno.listInvoiceItems(card.id)).find((i) => i.month === NOV)!;
    // Em 07/10 (novembro fecha em 03/11) o pagamento é recusado e nada é gravado; dezembro, que ainda não começou, também.
    expect(await code(bruno.payInvoice(newOperationKey(), card.id, NOV, nov.commitmentVersion!, 53000, T0))).toEqual(['fatura_aberta', null]);
    const decItem = (await bruno.listInvoiceItems(card.id)).find((i) => i.month === DEC)!;
    expect(await code(late.payInvoice(newOperationKey(), card.id, DEC, decItem.commitmentVersion!, 35000, T0))).toEqual(['fatura_aberta', null]);
    expect(await paidOfOctober()).toBe(0);
    expect(cardErrorText('fatura_aberta', { closingOn: nov.closingOn })).toBe(
      'Esta fatura ainda está aberta. Registre o pagamento depois do fechamento, em 03/11/2031. Se você já pagou antes, use a data em que pagou.',
    );
    // Em 12/11 a resposta se perde: o resultado é incerto, e a chave diz se gravou (e repetir não paga duas vezes). A data do
    // pagamento é anterior ao fechamento: o dia em que a pessoa pagou de fato.
    const key = newOperationKey();
    expect(await err(lost.payInvoice(key, card.id, NOV, nov.commitmentVersion!, 53000, T0))).toBe('rede');
    const op = await bruno.findCardOperation(key);
    expect(op).toMatchObject({ action: 'pagar_fatura', cardId: card.id, entryId: null });
    const replay = await late.payInvoice(key, card.id, NOV, nov.commitmentVersion!, 53000, T0);
    expect([replay.record.id, replay.commitment.id]).toEqual([op!.recordId, op!.commitmentId]);
    expect(await paidOfOctober()).toBe(53000);
    expect((await bruno.listInvoiceItems(card.id)).find((i) => i.month === NOV)).toMatchObject({ status: 'paga', paidCents: 53000, leftOverCents: 0 });

    // Sem desvio: a compra vai sempre para a fatura natural. A de 12/11 (depois do fechamento) é de dezembro; a de 07/10 é de
    // novembro, que está paga, e é recusada (o banco já a cobrou ali).
    const faturas = await invoicesOf(card, AFTER_CLOSING);
    expect(purchaseFirstInvoiceMonth(card, AFTER_CLOSING)).toBe(DEC);
    expect(purchaseFirstInvoiceMonth(card, T0)).toBe(NOV);
    expect(purchasePreview(card, T0, 1, paidInvoiceMonths(faturas), AFTER_CLOSING)).toMatchObject({ blocked: true });
    expect(purchasePreview(card, AFTER_CLOSING, 3, paidInvoiceMonths(faturas), AFTER_CLOSING)).toMatchObject({ blocked: false });
    const mercado = await late.addCardPurchase(newOperationKey(), card.id, purchase('Mercado', 10000, AFTER_CLOSING, 1, 'Alimentação'));
    expect(mercado.entry).toMatchObject({ invoiceMonth: DEC, purchasedOn: AFTER_CLOSING });
    expect(await totalsOf()).toContainEqual([DEC, 45000]);
    expect((await bruno.getCard(card.id))!.usedCents).toBe(cardLimitUsed(await invoicesOf()));
    expect(cardLimitUsed(await invoicesOf())).toBe(185000 + 10000 - 10000);
    expect(await code(late.addCardPurchase(newOperationKey(), card.id, purchase('Esquecida de outubro', 5000, T0)))).toEqual(['fatura_paga', null]);

    // Fatura paga não aceita encargo, estorno nem mudança de valor, data ou parcelas; só descrição e categoria.
    expect(await code(bruno.addCardCharge(newOperationKey(), card.id, { chargeType: 'juros', amountCents: 100, invoiceMonth: NOV }))).toEqual(['fatura_paga', null]);
    expect(await code(bruno.addCardRefund(newOperationKey(), card.id, { description: 'x', category: null, amountCents: 100, invoiceMonth: NOV }))).toEqual(['fatura_paga', null]);
    expect(await code(bruno.updateCardEntry(newOperationKey(), tenis.id, tenis.version, { kind: 'compra', ...purchase('Tênis de corrida', 61000, '2031-10-05', 3) }))).toEqual(['fatura_paga', null]);
    expect(await code(bruno.deleteCardEntry(newOperationKey(), tenis.id, tenis.version))).toEqual(['fatura_paga', null]);
    const relabel = await bruno.updateCardEntry(newOperationKey(), tenis.id, tenis.version, { kind: 'compra', ...purchase('Tênis de corrida azul', 60000, '2031-10-05', 3, 'Vestuário') });
    tenis = relabel.entry!;
    expect(tenis).toMatchObject({ description: 'Tênis de corrida azul', category: 'Vestuário', amountCents: 60000, invoiceMonth: NOV });

    // Depois do fechamento de novembro (12/11), uma compra de 20/10 pertence a ela: a fatura já foi paga, e nada é gravado.
    const before = (await bruno.listCardEntries(card.id)).length;
    expect(await code(late.addCardPurchase(newOperationKey(), card.id, purchase('Esquecida', 5000, '2031-10-20')))).toEqual(['fatura_paga', null]);
    expect((await bruno.listCardEntries(card.id)).length).toBe(before);
    // Depois do fechamento a conta paga deixa de ser estimada; as seguintes ainda são.
    const lateItems = await late.listInvoiceItems(card.id);
    expect(lateItems.find((i) => i.month === NOV)).toMatchObject({ status: 'paga', amountIsEstimate: false });
    expect(lateItems.find((i) => i.month === DEC)).toMatchObject({ status: 'aberta', amountIsEstimate: true });

    // Desfazer o pagamento reabre novembro; a compra de dezembro fica até ser excluída.
    const undone = await bruno.undoInvoicePayment(newOperationKey(), card.id, NOV, replay.commitment.version);
    expect([undone.entry, undone.commitment.status]).toEqual([null, 'aberto']);
    expect(await paidOfOctober()).toBe(0);
    const removed = await bruno.deleteCardEntry(newOperationKey(), mercado.entry!.id, mercado.entry!.version);
    expect(removed.entry).toMatchObject({ id: mercado.entry!.id });
    expect(await bruno.getCardEntry(mercado.entry!.id)).toBeNull();
    expect(await totalsOf()).toContainEqual([DEC, 35000]);
  });

  it('crédito maior que a fatura é levado como estorno automático; o automático não se edita', async () => {
    const w = await bruno.createCard(newOperationKey(), ctx, { name: 'Mercado', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null });
    const other = w.card;
    const geladeira = (await bruno.addCardPurchase(newOperationKey(), other.id, purchase('Geladeira', 45000, '2031-10-05', 3, 'Moradia'))).entry!;
    const refund = await bruno.addCardRefund(newOperationKey(), other.id, { description: 'Devolução', category: 'Moradia', amountCents: 40000, invoiceMonth: NOV });
    // 150,00 - 400,00 = -250,00 em novembro; levados a dezembro: 150,00 - 250,00 = -100,00; janeiro: 150,00 - 100,00 = 50,00.
    expect(await totalsOf(other)).toEqual([[NOV, -25000], [DEC, -10000], [JAN, 5000]]);
    const items = await bruno.listInvoiceItems(other.id);
    expect(items.map((i) => [i.creditCents, i.commitmentId === null])).toEqual([[25000, true], [10000, true], [0, false]]);
    expect((await bruno.listInvoiceCommitments(other.id)).map((c) => [c.invoice!.month, c.amountCents])).toEqual([[JAN, 5000]]);
    expect((await bruno.getCard(other.id))!.usedCents).toBe(5000);
    expect(cardLimitUsed(await invoicesOf(other))).toBe(5000);
    const automatic = (await bruno.listCardEntries(other.id))
      .filter((e) => e.kind === 'estorno' && e.description === null)
      .sort((a, b) => a.invoiceMonth.localeCompare(b.invoiceMonth));
    expect(automatic.map((e) => [e.invoiceMonth, e.sourceMonth, e.amountCents])).toEqual([[DEC, NOV, 25000], [JAN, DEC, 10000]]);
    const auto = automatic[0]!;
    expect(await code(bruno.updateCardEntry(newOperationKey(), auto.id, auto.version, { kind: 'estorno', description: 'x', category: null, amountCents: 1, invoiceMonth: DEC }))).toEqual(['lancamento_automatico', null]);
    expect(await code(bruno.deleteCardEntry(newOperationKey(), auto.id, auto.version))).toEqual(['lancamento_automatico', null]);

    // Sem conta a pagar, não há fatura para pagar.
    expect(await code(bruno.payInvoice(newOperationKey(), other.id, NOV, 1, 100, T0))).toEqual(['nao_encontrado', null]);
    // Arquivado não recebe compra, mas aceita encargo; reativar volta ao normal.
    const archived = await bruno.setCardStatus(newOperationKey(), other.id, other.version, 'arquivado');
    expect(archived.card).toMatchObject({ status: 'arquivado', version: other.version + 1 });
    expect(await code(bruno.addCardPurchase(newOperationKey(), other.id, purchase('Nova', 100, T0)))).toEqual(['cartao_arquivado', null]);
    const fee = await bruno.addCardCharge(newOperationKey(), other.id, { chargeType: 'iof', amountCents: 100, invoiceMonth: JAN });
    expect(await code(bruno.setCardStatus(newOperationKey(), other.id, other.version, 'ativo'))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(await code(bruno.setCardStatus(newOperationKey(), other.id, archived.card.version, 'suspenso' as 'ativo'))).toEqual(['situacao_invalida', null]);
    const active = await bruno.setCardStatus(newOperationKey(), other.id, archived.card.version, 'ativo');
    expect(active.card.status).toBe('ativo');

    // Excluir: só sem lançamentos; as contas somem junto com os lançamentos.
    expect(await code(bruno.deleteCard(newOperationKey(), other.id, active.card.version))).toEqual(['cartao_com_lancamentos', null]);
    await bruno.deleteCardEntry(newOperationKey(), fee.entry!.id, fee.entry!.version);
    await bruno.deleteCardEntry(newOperationKey(), refund.entry!.id, refund.entry!.version);
    const last = await bruno.deleteCardEntry(newOperationKey(), geladeira.id, geladeira.version);
    expect(last.invoices).toEqual([]);
    expect(await bruno.listCardEntries(other.id)).toEqual([]);
    expect(await bruno.listInvoiceCommitments(other.id)).toEqual([]);
    expect(await code(bruno.deleteCard(newOperationKey(), other.id, active.card.version))).toBeNull();
    expect(await bruno.getCard(other.id)).toBeNull();
    expect((await bruno.listCards(ctx)).map((c) => c.id)).toEqual([card.id]);
  });

  it('nota fiscal: só o resumo da chave chega ao banco; nota repetida é achada antes de salvar', async () => {
    const a = note('2031-10');
    const b = note('2031-09');
    expect(a.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(a.digest).not.toBe(b.digest);
    expect(await bruno.findReceipt(ctx, a.digest)).toBeNull();
    // Resumo malformado e chave inteira nem chegam ao banco.
    expect(await bruno.findReceipt(ctx, 'abc')).toBeNull();
    expect(await bruno.findReceipt(ctx, a.rawKey)).toBeNull();
    expect(await bruno.findReceipt(ctx, a.digest.toUpperCase())).toBeNull();
    // A chave inteira é recusada pelo banco, em gasto e em compra; receita não leva nota.
    const expense = { accountId: account, amountCents: 8740, occurredOn: T0, description: 'Mercado', category: 'Alimentação' };
    expect(await code(bruno.createRecord(newOperationKey(), ctx, 'despesa', { ...expense, receiptKey: a.rawKey }))).toEqual(['chave_de_nota_invalida', null]);
    expect(await code(bruno.addCardPurchase(newOperationKey(), card.id, { ...purchase('Mercado', 8740, T0), receiptKey: a.rawKey }))).toEqual(['chave_de_nota_invalida', null]);
    expect(await code(bruno.createRecord(newOperationKey(), ctx, 'receita', { ...expense, receiptKey: b.digest }))).toEqual(['chave_de_nota_invalida', null]);

    // Gasto com nota.
    const key = newOperationKey();
    const record = await bruno.createRecord(key, ctx, 'despesa', { ...expense, receiptKey: b.digest });
    expect(record).toMatchObject({ receiptKey: b.digest, invoice: null, commitmentId: null });
    expect((await bruno.createRecord(key, ctx, 'despesa', { ...expense, receiptKey: b.digest })).id).toBe(record.id);
    expect(await bruno.findReceipt(ctx, b.digest)).toEqual({ recordId: record.id, cardEntryId: null, cardId: null });
    expect(await code(bruno.createRecord(newOperationKey(), ctx, 'despesa', { ...expense, receiptKey: b.digest }))).toEqual(['nota_ja_anotada', `registro=${record.id}`]);
    expect(await code(bruno.addCardPurchase(newOperationKey(), card.id, { ...purchase('Mercado', 8740, T0), receiptKey: b.digest }))).toEqual(['nota_ja_anotada', `registro=${record.id}`]);
    // A edição ignora a chave: continua a mesma e a nota continua achada.
    const edited = await bruno.updateRecord(newOperationKey(), record.id, record.version, { ...expense, amountCents: 8800, receiptKey: a.digest });
    expect([edited.amountCents, edited.receiptKey]).toEqual([8800, b.digest]);

    // Compra no cartão com nota (na parcela 1).
    const purchaseKey = newOperationKey();
    const bought = await bruno.addCardPurchase(purchaseKey, card.id, { ...purchase('Farmácia', 9000, T0, 3, 'Saúde'), receiptKey: a.digest });
    const entry = bought.entry!;
    expect(entry).toMatchObject({ kind: 'compra', receiptKey: a.digest, installments: 3 });
    expect((await bruno.addCardPurchase(purchaseKey, card.id, { ...purchase('Farmácia', 9000, T0, 3, 'Saúde'), receiptKey: a.digest })).entry!.id).toBe(entry.id);
    expect(await bruno.findReceipt(ctx, a.digest)).toEqual({ recordId: null, cardEntryId: entry.id, cardId: card.id });
    expect(await bruno.getCardEntry(entry.id)).toEqual(entry);
    expect((await bruno.getCard(card.id))!.id).toBe(card.id);
    expect(await code(bruno.createRecord(newOperationKey(), ctx, 'despesa', { ...expense, receiptKey: a.digest }))).toEqual(['nota_ja_anotada', `compra=${entry.id}`]);
    expect(await code(bruno.addCardPurchase(newOperationKey(), card.id, { ...purchase('Outra vez', 100, T0), receiptKey: a.digest }))).toEqual(['nota_ja_anotada', `compra=${entry.id}`]);
    // Editar a compra não mexe na nota.
    const renamed = await bruno.updateCardEntry(newOperationKey(), entry.id, entry.version, { kind: 'compra', ...purchase('Farmácia do bairro', 9000, T0, 3, 'Saúde') });
    expect(renamed.entry).toMatchObject({ description: 'Farmácia do bairro', receiptKey: a.digest });

    // Quem não lê o contexto não descobre a nota; no banco só há resumos, nunca a chave.
    expect(await ana.findReceipt(ctx, a.digest)).toBeNull();
    expect(await ana.getCardEntry(entry.id)).toBeNull();
    const stored = JSON.stringify([
      (await clientFor(BRUNO).from('financial_records').select('*').eq('context_id', ctx)).data,
      (await clientFor(BRUNO).from('card_entries').select('*').eq('card_id', card.id)).data,
      (await clientFor(BRUNO).from('receipt_items').select('*').eq('context_id', ctx)).data,
    ]);
    expect(stored).toContain(a.digest);
    expect(stored).not.toContain(a.rawKey);
    expect(stored).not.toContain(a.rawKey.slice(6, 20));

    // Excluir libera a nota para ser anotada de novo.
    await bruno.deleteCardEntry(newOperationKey(), entry.id, renamed.entry!.version);
    expect(await bruno.findReceipt(ctx, a.digest)).toBeNull();
    const again = await bruno.createRecord(newOperationKey(), ctx, 'despesa', { ...expense, receiptKey: a.digest });
    expect(await bruno.findReceipt(ctx, a.digest)).toEqual({ recordId: again.id, cardEntryId: null, cardId: null });
    await bruno.deleteRecord(newOperationKey(), again.id, again.version);
    await bruno.deleteRecord(newOperationKey(), record.id, edited.version);
    expect(await bruno.findReceipt(ctx, b.digest)).toBeNull();
  });

  it('compra com a resposta perdida: a chave mostra se foi gravada e repetir não duplica', async () => {
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const before = (await bruno.listCardEntries(card.id)).length;
    const key = newOperationKey();
    const input = purchase('Padaria', 1500, T0, 1, 'Alimentação');
    expect(await err(lost.addCardPurchase(key, card.id, input))).toBe('rede');
    const op = await bruno.findCardOperation(key);
    expect(op).toMatchObject({ action: 'criar_compra_cartao', cardId: card.id, commitmentId: null, recordId: null });
    expect(op!.entryId).not.toBeNull();
    const replay = await bruno.addCardPurchase(key, card.id, input);
    expect(replay.entry!.id).toBe(op!.entryId);
    expect((await bruno.listCardEntries(card.id)).length).toBe(before + 1);
    expect(await code(bruno.addCardPurchase(key, card.id, { ...input, totalCents: 1600 }))).toEqual(['chave_reutilizada', null]);
    // Uma recusa não grava operação: a chave pode ser usada de novo.
    const refusedKey = newOperationKey();
    expect(await code(bruno.addCardPurchase(refusedKey, card.id, { ...input, totalCents: 0 }))).toEqual(['valor_invalido', null]);
    expect(await bruno.findCardOperation(refusedKey)).toBeNull();
    await bruno.deleteCardEntry(newOperationKey(), replay.entry!.id, replay.entry!.version);
  });

  it('limite de cartões ativos, exclusão do cartão e limpeza', async () => {
    const extra: Card[] = [];
    // Até 20 ativos por contexto (já há um).
    for (let n = 1; n <= 19; n++) {
      extra.push((await bruno.createCard(newOperationKey(), ctx, { name: `Lote ${n}`, lastDigits: null, closingDay: 5, dueDay: 12, limitCents: null })).card);
    }
    expect(await code(bruno.createCard(newOperationKey(), ctx, { name: 'Lote 20', lastDigits: null, closingDay: 5, dueDay: 12, limitCents: null }))).toEqual(['limite_de_cartoes', null]);
    // Arquivar um libera a vaga, e reativar com 20 ativos é recusado.
    const first = extra[0]!;
    const archived = await bruno.setCardStatus(newOperationKey(), first.id, first.version, 'arquivado');
    const slot = await bruno.createCard(newOperationKey(), ctx, { name: 'Lote 20', lastDigits: null, closingDay: 5, dueDay: 12, limitCents: null });
    expect(await code(bruno.setCardStatus(newOperationKey(), first.id, archived.card.version, 'ativo'))).toEqual(['limite_de_cartoes', null]);
    expect((await bruno.listCards(ctx)).map((c) => c.name)).toHaveLength(21);
    for (const c of [...extra.slice(1), slot.card]) await bruno.deleteCard(newOperationKey(), c.id, c.version);
    await bruno.deleteCard(newOperationKey(), first.id, archived.card.version);
    expect((await bruno.listCards(ctx)).map((c) => c.id)).toEqual([card.id]);

    // O Nubank: com lançamentos não se exclui; sem eles, sim, e as contas das faturas somem com os lançamentos.
    const fresh = (await bruno.getCard(card.id))!;
    expect(await code(bruno.deleteCard(newOperationKey(), card.id, fresh.version))).toEqual(['cartao_com_lancamentos', null]);
    for (const e of await bruno.listCardEntries(card.id)) await bruno.deleteCardEntry(newOperationKey(), e.id, e.version);
    expect(await bruno.listInvoiceItems(card.id)).toEqual([]);
    expect(await bruno.listInvoiceCommitments(card.id)).toEqual([]);
    const edited = await bruno.updateCard(newOperationKey(), card.id, fresh.version, { ...nubank, name: 'Nubank Ultravioleta', limitCents: 800000 });
    expect(await code(bruno.updateCard(newOperationKey(), card.id, fresh.version, nubank))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=\d+$/)]);
    expect(edited.card).toMatchObject({ name: 'Nubank Ultravioleta', limitCents: 800000 });
    const deleted = await bruno.deleteCard(newOperationKey(), card.id, edited.card.version);
    expect(deleted.card.id).toBe(card.id);
    expect(await bruno.getCard(card.id)).toBeNull();
    expect(await bruno.listCards(ctx)).toEqual([]);
    expect((await bruno.listCommitments(ctx, NOV)).filter((c) => c.invoice)).toEqual([]);
  });
});

describe('conversor dos cartões e das notas fiscais', () => {
  // Sem rede: os argumentos de cada função, a leitura das linhas (AAAA-MM-01 ↔ AAAA-MM, bigint), a recusa de linha incoerente
  // e os códigos de erro novos.
  const calls: [string, Record<string, unknown>][] = [];
  const DIGEST = 'a'.repeat(64);
  const cardRow = {
    id: 'c1',
    context_id: 'ctx',
    nickname: 'Nubank',
    last_digits: '1234',
    closing_day: 3,
    due_day: 10,
    limit_cents: 500000,
    status: 'ativo',
    created_by: 'p1',
    version: 1,
    created_at: 'a',
    updated_at: 'b',
    used_cents: 230000,
    current_month: '2026-11-01',
    current_closing_on: '2026-11-03',
    current_due_on: '2026-11-10',
    deleted_at: null,
    deleted_by: null,
  };
  const entryRow = {
    id: 'e1',
    context_id: 'ctx',
    card_id: 'c1',
    kind: 'compra',
    description: 'Tênis',
    category: 'Lazer',
    charge_kind: null,
    purchased_on: '2026-10-05',
    amount_cents: 60000,
    installments: 3,
    invoice_month: '2026-11-01',
    source_month: null,
    payment_record_id: null,
    receipt_key: DIGEST,
    created_by: 'p1',
    version: 1,
    created_at: 'a',
    updated_at: 'b',
  };
  const invoiceRow = {
    card_id: 'c1',
    context_id: 'ctx',
    month: '2026-11-01',
    closing_on: '2026-11-03',
    due_on: '2026-11-10',
    status: 'aberta',
    total_cents: 20000,
    purchases_cents: 20000,
    charges_cents: 0,
    carried_in_cents: 0,
    refunds_cents: 0,
    credit_cents: 0,
    entry_count: 1,
    commitment_id: 'm1',
    commitment_version: 1,
    amount_is_estimate: true,
    to_pay_cents: 20000,
    paid_record_id: null,
    paid_cents: null,
    paid_on: null,
    paid_account_id: null,
    left_over_cents: null,
  };
  const commitmentRow = {
    id: 'm1',
    context_id: 'ctx',
    description: 'Fatura Nubank',
    amount_cents: 20000,
    currency: 'BRL',
    due_on: '2026-11-10',
    status: 'aberto',
    category: null,
    created_by: 'p1',
    version: 1,
    created_at: 'a',
    updated_at: 'b',
    paid_record_id: null,
    paid_on: null,
    paid_amount_cents: null,
    paid_account_id: null,
    series_id: null,
    occurrence_number: null,
    series_override: false,
    amount_is_estimate: true,
    series_kind: null,
    series_nature: null,
    series_installment_total: null,
    series_parts_per_year: null,
    card_id: 'c1',
    invoice_month: '2026-11-01',
    card_closing_on: '2026-11-03',
  };
  const recordRow = {
    id: 'r1',
    context_id: 'ctx',
    account_id: 'a1',
    kind: 'despesa',
    status: 'realizado',
    amount_cents: 20000,
    currency: 'BRL',
    occurred_on: '2026-10-07',
    description: 'Fatura Nubank (novembro)',
    category: null,
    commitment_id: 'm1',
    card_id: 'c1',
    invoice_month: '2026-11-01',
    receipt_key: null,
    created_by: 'p1',
    version: 1,
    created_at: 'a',
    updated_at: 'b',
  };
  const write = { card: cardRow, entry: entryRow, entries: [], invoices: [invoiceRow], commitments: [commitmentRow], commitment: null, record: null };
  const payment = { ...write, entry: null, commitment: { ...commitmentRow, status: 'quitado', paid_record_id: 'r1', paid_on: '2026-10-07', paid_amount_cents: 20000, paid_account_id: 'a1' }, record: recordRow };

  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'in', 'is', 'gte', 'lt', 'order', 'range', 'limit']) q[m] = () => q;
    q.maybeSingle = async () => ({ data: Array.isArray(result.data) ? (result.data[0] ?? null) : result.data, error: result.error });
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, { data: unknown; error?: unknown }> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table]?.data ?? null, error: tables[table]?.error ?? null }),
      // create_record devolve a linha e a chamada termina em .single(); as outras, jsonb sem .single().
      rpc: (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        const result = error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
        return Object.assign(Promise.resolve(result), { single: async () => result });
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));
  const cardOut = {
    id: 'c1',
    contextId: 'ctx',
    name: 'Nubank',
    lastDigits: '1234',
    closingDay: 3,
    dueDay: 10,
    limitCents: 500000,
    status: 'ativo',
    createdBy: 'p1',
    version: 1,
    createdAt: 'a',
    updatedAt: 'b',
    usedCents: 230000,
    currentMonth: '2026-11',
    currentClosingOn: '2026-11-03',
    currentDueOn: '2026-11-10',
  };
  const entryOut = {
    id: 'e1',
    contextId: 'ctx',
    cardId: 'c1',
    kind: 'compra',
    description: 'Tênis',
    category: 'Lazer',
    chargeType: null,
    purchasedOn: '2026-10-05',
    amountCents: 60000,
    installments: 3,
    invoiceMonth: '2026-11',
    sourceMonth: null,
    paymentRecordId: null,
    receiptKey: DIGEST,
    createdBy: 'p1',
    version: 1,
    createdAt: 'a',
    updatedAt: 'b',
  };

  it('leitura: cartão, lançamento, fatura e conta de fatura (mês AAAA-MM-01 vira AAAA-MM, fechamento gravado)', async () => {
    const repo = fake({}, { card_items: { data: [cardRow] }, card_entry_items: { data: [entryRow] }, invoice_items: { data: [invoiceRow] }, commitment_items: { data: [commitmentRow] } });
    expect(await repo.listCards('ctx')).toEqual([cardOut]);
    expect(await repo.getCard('c1')).toEqual(cardOut);
    expect(await repo.getCardEntry('e1')).toEqual(entryOut);
    expect(await repo.listCardEntries('c1')).toEqual([entryOut]);
    const [invoice] = await repo.listInvoiceItems('c1');
    expect(invoice).toMatchObject({ cardId: 'c1', month: '2026-11', closingOn: '2026-11-03', dueOn: '2026-11-10', status: 'aberta', totalCents: 20000, commitmentId: 'm1', commitmentVersion: 1, amountIsEstimate: true, paidCents: null, leftOverCents: null });
    const [account] = await repo.listInvoiceCommitments('c1');
    expect(account).toMatchObject({ id: 'm1', status: 'aberto', amountIsEstimate: true, series: null, invoice: { cardId: 'c1', month: '2026-11', closingOn: '2026-11-03' } });
    expect(await fake({}, { card_items: { data: null } }).getCard('nada')).toBeNull();
    // Conta e gasto comuns: sem fatura e sem nota.
    const plain = await fake({}, { commitment_items: { data: [{ ...commitmentRow, card_id: null, invoice_month: null, card_closing_on: null, amount_is_estimate: false }] } }).getCommitment('m1');
    expect(plain?.invoice).toBeNull();
    const rec = await fake({}, { financial_records: { data: [{ ...recordRow, card_id: null, invoice_month: null, receipt_key: DIGEST }] } }).getRecord('r1');
    expect([rec?.invoice, rec?.receiptKey]).toEqual([null, DIGEST]);
  });

  it('linhas incoerentes são recusadas: nunca mostrar um final, uma chave ou uma fatura errados', async () => {
    const card = (patch: object) => failure(fake({}, { card_items: { data: [{ ...cardRow, ...patch }] } }).getCard('c1'));
    for (const patch of [{ last_digits: '1234567890123456' }, { last_digits: '12' }, { status: 'suspenso' }, { closing_day: 0 }, { due_day: 32 }, { limit_cents: 0 }, { current_month: '2026-11-05' }]) {
      expect(await card(patch)).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    const entry = (patch: object) => failure(fake({}, { card_entry_items: { data: [{ ...entryRow, ...patch }] } }).getCardEntry('e1'));
    // A chave de 44 caracteres nunca é aceita no lugar do resumo.
    for (const patch of [{ receipt_key: '3'.repeat(44) }, { receipt_key: 'A'.repeat(64) }, { kind: 'estorno', receipt_key: DIGEST }, { kind: 'rebate' }, { installments: 49 }, { kind: 'encargo', purchased_on: null, installments: 1, charge_kind: 'taxa', receipt_key: null }, { purchased_on: null }, { invoice_month: '2026-11-15' }]) {
      expect(await entry(patch)).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    expect(await entry({ receipt_key: null })).toBeNull();
    const invoice = (patch: object) => failure(fake({}, { invoice_items: { data: [{ ...invoiceRow, ...patch }] } }).listInvoiceItems('c1'));
    for (const patch of [{ status: 'vencida' }, { commitment_version: null }, { status: 'paga' }, { paid_record_id: 'r1' }, { month: '2026-11-02' }]) {
      expect(await invoice(patch)).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    const record = (patch: object) => failure(fake({}, { financial_records: { data: [{ ...recordRow, ...patch }] } }).getRecord('r1'));
    for (const patch of [{ invoice_month: null }, { card_id: null }, { receipt_key: '3'.repeat(44) }]) {
      expect(await record(patch)).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    const account = (patch: object) => failure(fake({}, { commitment_items: { data: [{ ...commitmentRow, ...patch }] } }).getCommitment('m1'));
    for (const patch of [{ card_closing_on: null }, { invoice_month: null }, { series_id: 's1', occurrence_number: 1, series_kind: 'mensal', series_nature: 'fixo' }]) {
      expect(await account(patch)).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
  });

  it('findReceipt: resumo malformado não consulta; gasto, compra e nada; linha incoerente é recusada', async () => {
    const find = (rows: unknown[] | null, digest = DIGEST) => fake({}, { receipt_items: { data: rows } }).findReceipt('ctx', digest);
    expect(await find([{ record_id: 'r1', card_entry_id: null, card_id: null }])).toEqual({ recordId: 'r1', cardEntryId: null, cardId: null });
    expect(await find([{ record_id: null, card_entry_id: 'e1', card_id: 'c1' }])).toEqual({ recordId: null, cardEntryId: 'e1', cardId: 'c1' });
    expect(await find([])).toBeNull();
    expect(await find(null)).toBeNull();
    expect(await find([{ record_id: 'r1', card_entry_id: null, card_id: null }], '3'.repeat(44))).toBeNull();
    expect(await find([{ record_id: 'r1', card_entry_id: null, card_id: null }], 'A'.repeat(64))).toBeNull();
    expect(await failure(find([{ record_id: 'r1', card_entry_id: 'e1', card_id: null }]))).toEqual(['desconhecido', 'nota_inconsistente', null]);
    expect(await failure(find([{ record_id: 'r1', card_entry_id: null, card_id: null }, { record_id: 'r2', card_entry_id: null, card_id: null }]))).toEqual(['desconhecido', 'nota_inconsistente', null]);
  });

  it('argumentos de cada função de cartão; o resumo da nota e a conta de saída só vão quando existem', async () => {
    calls.length = 0;
    const repo = fake({
      create_card: write,
      update_card: write,
      set_card_status: write,
      delete_card: write,
      add_card_purchase: write,
      update_card_entry: write,
      delete_card_entry: write,
      add_card_charge: write,
      add_card_refund: write,
      pay_invoice: payment,
      undo_invoice_payment: payment,
      create_record: recordRow,
    });
    const input = { name: 'Nubank', lastDigits: '1234', closingDay: 3, dueDay: 10, limitCents: 500000 };
    const base = { p_nickname: 'Nubank', p_last_digits: '1234', p_closing_day: 3, p_due_day: 10, p_limit_cents: 500000 };
    expect(await repo.createCard('chave-5001', 'ctx', input)).toEqual({ card: cardOut, entry: entryOut, invoices: [expect.objectContaining({ month: '2026-11' })], commitments: [expect.objectContaining({ id: 'm1' })] });
    await repo.updateCard('chave-5002', 'c1', 2, { ...input, lastDigits: null, limitCents: null });
    await repo.setCardStatus('chave-5003', 'c1', 3, 'arquivado');
    await repo.deleteCard('chave-5004', 'c1', 4);
    const p = { description: 'Tênis', category: 'Lazer', purchasedOn: '2026-10-05', totalCents: 60000, installments: 3 };
    await repo.addCardPurchase('chave-5005', 'c1', p);
    await repo.addCardPurchase('chave-5006', 'c1', { ...p, receiptKey: DIGEST });
    await repo.updateCardEntry('chave-5007', 'e1', 1, { kind: 'compra', ...p, receiptKey: DIGEST });
    await repo.updateCardEntry('chave-5008', 'e2', 1, { kind: 'encargo', chargeType: 'juros', amountCents: 700, invoiceMonth: '2026-12' });
    await repo.updateCardEntry('chave-5009', 'e3', 1, { kind: 'estorno', description: 'Devolução', category: null, amountCents: 900, invoiceMonth: '2026-12' });
    await repo.deleteCardEntry('chave-5010', 'e1', 2);
    await repo.addCardCharge('chave-5011', 'c1', { chargeType: 'anuidade', amountCents: 3000, invoiceMonth: '2026-11' });
    await repo.addCardRefund('chave-5012', 'c1', { description: 'Devolução', category: 'Lazer', amountCents: 5000, invoiceMonth: '2026-11' });
    const paid = await repo.payInvoice('chave-5013', 'c1', '2026-11', 1, 20000, '2026-10-07');
    await repo.payInvoice('chave-5014', 'c1', '2026-11', 1, 20000, '2026-10-07', 'a1');
    await repo.undoInvoicePayment('chave-5015', 'c1', '2026-11', 2);
    await repo.createRecord('chave-5016', 'ctx', 'despesa', { accountId: 'a1', amountCents: 100, occurredOn: '2026-10-07', description: 'Mercado', category: null });
    await repo.createRecord('chave-5017', 'ctx', 'despesa', { accountId: 'a1', amountCents: 100, occurredOn: '2026-10-07', description: 'Mercado', category: null, receiptKey: DIGEST });
    expect(paid.record).toMatchObject({ invoice: { cardId: 'c1', month: '2026-11' }, commitmentId: 'm1', receiptKey: null });
    expect(paid.commitment).toMatchObject({ status: 'quitado', payment: { recordId: 'r1', amountCents: 20000, paidOn: '2026-10-07', accountId: 'a1' } });
    expect(paid.entry).toBeNull();
    const k = (n: number) => ({ p_idempotency_key: `chave-${n}` });
    const pur = { p_purchased_on: '2026-10-05', p_total_cents: 60000, p_installments: 3, p_description: 'Tênis', p_category: 'Lazer' };
    const none = { p_installments: null, p_invoice_month: null, p_charge_kind: null };
    expect(calls).toEqual([
      ['create_card', { ...k(5001), p_context_id: 'ctx', ...base }],
      ['update_card', { ...k(5002), p_card_id: 'c1', p_expected_version: 2, ...base, p_last_digits: null, p_limit_cents: null }],
      ['set_card_status', { ...k(5003), p_card_id: 'c1', p_expected_version: 3, p_status: 'arquivado' }],
      ['delete_card', { ...k(5004), p_card_id: 'c1', p_expected_version: 4 }],
      ['add_card_purchase', { ...k(5005), p_card_id: 'c1', ...pur }],
      ['add_card_purchase', { ...k(5006), p_card_id: 'c1', ...pur, p_receipt_key: DIGEST }],
      // A chave da nota não muda depois de gravada: a edição nunca a manda.
      ['update_card_entry', { ...k(5007), p_entry_id: 'e1', p_expected_version: 1, p_kind: 'compra', p_amount_cents: 60000, p_occurred_on: '2026-10-05', p_description: 'Tênis', p_category: 'Lazer', p_installments: 3, p_invoice_month: null, p_charge_kind: null }],
      ['update_card_entry', { ...k(5008), p_entry_id: 'e2', p_expected_version: 1, p_kind: 'encargo', p_amount_cents: 700, p_occurred_on: null, p_description: null, p_category: null, ...none, p_invoice_month: '2026-12-01', p_charge_kind: 'juros' }],
      ['update_card_entry', { ...k(5009), p_entry_id: 'e3', p_expected_version: 1, p_kind: 'estorno', p_amount_cents: 900, p_occurred_on: null, p_description: 'Devolução', p_category: null, ...none, p_invoice_month: '2026-12-01' }],
      ['delete_card_entry', { ...k(5010), p_entry_id: 'e1', p_expected_version: 2 }],
      ['add_card_charge', { ...k(5011), p_card_id: 'c1', p_invoice_month: '2026-11-01', p_charge_kind: 'anuidade', p_amount_cents: 3000 }],
      ['add_card_refund', { ...k(5012), p_card_id: 'c1', p_invoice_month: '2026-11-01', p_amount_cents: 5000, p_description: 'Devolução', p_category: 'Lazer' }],
      ['pay_invoice', { ...k(5013), p_card_id: 'c1', p_month: '2026-11-01', p_expected_version: 1, p_paid_cents: 20000, p_paid_on: '2026-10-07' }],
      ['pay_invoice', { ...k(5014), p_card_id: 'c1', p_month: '2026-11-01', p_expected_version: 1, p_paid_cents: 20000, p_paid_on: '2026-10-07', p_account_id: 'a1' }],
      ['undo_invoice_payment', { ...k(5015), p_card_id: 'c1', p_month: '2026-11-01', p_expected_version: 2 }],
      ['create_record', { ...k(5016), p_context_id: 'ctx', p_account_id: 'a1', p_kind: 'despesa', p_amount_cents: 100, p_occurred_on: '2026-10-07', p_description: 'Mercado', p_category: null }],
      ['create_record', { ...k(5017), p_context_id: 'ctx', p_account_id: 'a1', p_kind: 'despesa', p_amount_cents: 100, p_occurred_on: '2026-10-07', p_description: 'Mercado', p_category: null, p_receipt_key: DIGEST }],
    ]);
    // Sem cartão ou sem conta/gasto no retorno do pagamento, nunca um resultado inventado.
    expect(await failure(fake({}).createCard('chave-5018', 'ctx', input))).toEqual(['desconhecido', 'desconhecido', null]);
    expect(await failure(fake({ pay_invoice: { ...payment, record: null } }).payInvoice('chave-5019', 'c1', '2026-11', 1, 100, '2026-10-07'))).toEqual(['desconhecido', 'desconhecido', null]);
    expect(await failure(fake({ undo_invoice_payment: { ...payment, commitment: null } }).undoInvoicePayment('chave-5020', 'c1', '2026-11', 1))).toEqual(['desconhecido', 'desconhecido', null]);
  });

  it('operação de cartão: ação, cartão, lançamento, conta e gasto', async () => {
    const op = { action: 'pagar_fatura', target_id: 'c1', entry_id: null, commitment_id: 'm1', record_id: 'r1' };
    expect(await fake({}, { record_operations: { data: [op] } }).findCardOperation('chave-6001')).toEqual({ action: 'pagar_fatura', cardId: 'c1', entryId: null, commitmentId: 'm1', recordId: 'r1' });
    expect(await fake({}, { record_operations: { data: [{ ...op, action: 'criar_compra_cartao', entry_id: 'e1', commitment_id: null, record_id: null }] } }).findCardOperation('chave-6002')).toEqual({
      action: 'criar_compra_cartao',
      cardId: 'c1',
      entryId: 'e1',
      commitmentId: null,
      recordId: null,
    });
    expect(await fake({}, { record_operations: { data: [] } }).findCardOperation('chave-6003')).toBeNull();
    expect(await failure(fake({}, { record_operations: { data: [{ ...op, target_id: null }] } }).findCardOperation('chave-6004'))).toEqual(['desconhecido', 'operacao_inconsistente', null]);
  });

  it('códigos de erro de cartão e de nota: o nome vai adiante, o texto do banco não', async () => {
    const codes = [
      'conta_de_fatura',
      'pagamento_de_fatura',
      'fatura_paga',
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
      // Já existentes e usados pelos cartões.
      'compromisso_quitado',
      'compromisso_aberto',
      'mes_invalido',
      'situacao_invalida',
      'tipo_invalido',
      'parcelas_invalidas',
      'conta_invalida',
      'valor_invalido',
      'data_futura',
      'data_invalida',
      'versao_desatualizada',
    ];
    const input = { name: 'Nubank', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null };
    for (const c of codes) {
      for (const message of [c, `ERROR: ${c}`]) {
        const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
        expect(await failure(repo.createCard('chave-7001', 'ctx', input))).toEqual([c, c, null]);
        expect(await failure(repo.payInvoice('chave-7002', 'c1', '2026-11', 1, 100, '2026-10-07'))).toEqual([c, c, null]);
        expect(await failure(repo.findReceipt('ctx', DIGEST))).toEqual([c, c, null]);
      }
    }
    // O detalhe da nota repetida (gasto ou compra) segue adiante só com a forma certa.
    const id = '3f2b8c1e-9d4a-4c55-8e7a-0b1c2d3e4f50';
    const withDetails = (message: string, details: unknown) => failure(fake({}, {}, { message, code: 'PT409', details }).createCard('chave-7003', 'ctx', input));
    expect(await withDetails('nota_ja_anotada', `registro=${id}`)).toEqual(['nota_ja_anotada', 'nota_ja_anotada', `registro=${id}`]);
    expect(await withDetails('nota_ja_anotada', `compra=${id}`)).toEqual(['nota_ja_anotada', 'nota_ja_anotada', `compra=${id}`]);
    expect(await withDetails('nota_ja_anotada', `compra=${id}; Key (receipt_key)=(${DIGEST})`)).toEqual(['nota_ja_anotada', 'nota_ja_anotada', null]);
    expect(await withDetails('nota_ja_anotada', 'registro=abc')).toEqual(['nota_ja_anotada', 'nota_ja_anotada', null]);
    expect(await withDetails('fatura_paga', `compra=${id}`)).toEqual(['fatura_paga', 'fatura_paga', null]);
    // Defeito de consistência (só escrita direta na tabela) vira erro genérico, sem valores.
    for (const c of ['fatura_inconsistente', 'compra_inconsistente']) {
      expect(await withDetails(c, 'Failing row contains (1, segredo)')).toEqual(['desconhecido', c, null]);
    }
  });
});

// ---------------------------------------------------------------------------
// Ciclo F2 · orçamento por categoria e limite pessoal de comprometimento (D-041)
// ---------------------------------------------------------------------------

describe('API real: orçamento por categoria e limite pessoal (Ciclo F2, D-041)', () => {
  // Bruno repete a montagem quatro anos depois do bloco dos cartões (hoje 07/10/2035), num período em que nenhum bloco anterior
  // gravou nada. Ana é a pessoa de fora. Cartão, gastos e pessoas FICTÍCIOS.
  const T0 = '2035-10-07';
  const AUG = '2035-08';
  const SEP = '2035-09';
  const OCT = '2035-10';
  const NOV = '2035-11';
  const DEC = '2035-12';
  const JAN = '2036-01';
  const MONTHS = [AUG, SEP, OCT, NOV, DEC, JAN];
  const bruno = repoFor(BRUNO, T0);
  const ana = repoFor(ANA, T0);
  let ctx = '';
  let account = '';
  let card: Card;

  const code = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)),
    );
  const record = (kind: RecordKind, description: string, reais: number, occurredOn: IsoDate, category: string | null, cents_?: number) =>
    bruno.createRecord(newOperationKey(), ctx, kind, { accountId: account, amountCents: cents_ ?? cents(reais), occurredOn, description, category });
  const setBudget = (category: string, month: IsoMonth, version: number, amountCents: Cents | null) =>
    bruno.setCategoryBudget(newOperationKey(), ctx, category, month, version, amountCents);
  const line = (read: MonthBudgetRead, category: string) => read.lines.find((l) => l.category === category)!;
  const usedBy = async (month: IsoMonth) => Object.fromEntries((await bruno.getMonthBudget(ctx, month)).lines.map((l) => [l.category, l.usedCents]));

  /**
   * month_budget pela API é igual ao readMonthBudget do core sobre as leituras do app (linhas de orçamento, gastos dos meses da
   * janela e lançamentos do cartão): campo a campo, inclusive o id e a versão da linha vigente.
   */
  const checked = async (month: IsoMonth) => {
    const db = await bruno.getMonthBudget(ctx, month);
    const records = (await Promise.all(MONTHS.map((m) => bruno.listRecords(ctx, m)))).flat();
    const entries = card ? await bruno.listCardEntries(card.id) : [];
    const core = readMonthBudget(month, await bruno.listCategoryBudgets(ctx), { records, entries });
    expect(db).toEqual(core);
    expect(db.lines.map((l) => l.category)).toEqual([...BUDGET_CATEGORIES]);
    return db;
  };
  const checkedAll = async () => Object.fromEntries(await Promise.all(MONTHS.map(async (m) => [m, await checked(m)] as const)));

  beforeAll(async () => {
    const space = (await bruno.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
  });

  it('conta sem orçamento nem limite: sete categorias, sem orçamento e sem uso, igual ao core', async () => {
    expect(await bruno.listCategoryBudgets(ctx)).toEqual([]);
    expect(await bruno.listCommitmentLimits(ctx)).toEqual([]);
    const read = await checked(OCT);
    expect(read.lines).toEqual(BUDGET_CATEGORIES.map((category) => ({ category, budgetId: null, budgetVersion: null, budgetFrom: null, budgetCents: null, usedCents: 0 })));
    const s = summarizeBudget(read);
    expect([s.hasAny, s.totalLine, budgetCaption(s), s.without.length]).toEqual([false, null, 'Nenhum orçamento definido', 7]);
  });

  it('o usado do banco é o do core: gastos, parcelas pelo mês da compra, estornos e fatura paga fora', async () => {
    await record('receita', 'Salário', 6000, '2035-10-01', 'Salário');
    await record('despesa', 'Feira', 0, '2035-10-02', 'Mercado', 41230);
    await record('despesa', 'Sem categoria', 50, '2035-10-02', null);
    await record('receita', 'Reembolso do mercado', 500, '2035-10-03', 'Mercado');
    await record('despesa', 'Pão', 10, '2035-09-30', 'Mercado');
    card = (await bruno.createCard(newOperationKey(), ctx, { name: 'Cartão Exemplo', lastDigits: '1234', closingDay: 3, dueDay: 10, limitCents: 500000 })).card;
    const buy = (description: string, category: string | null, purchasedOn: IsoDate, totalCents: Cents, installments: number) =>
      bruno.addCardPurchase(newOperationKey(), card.id, { description, category, purchasedOn, totalCents, installments });
    await buy('Geladeira', 'Mercado', '2035-09-30', 12000, 2);
    await buy('Show', 'Lazer', '2035-10-05', 90000, 3);
    await buy('Jogos', 'Lazer', '2035-10-05', 10001, 3);
    await buy('Sem categoria no cartão', null, '2035-10-06', 5000, 1);
    await bruno.addCardRefund(newOperationKey(), card.id, { description: 'Devolução', category: 'Lazer', amountCents: 4000, invoiceMonth: NOV });
    await bruno.addCardCharge(newOperationKey(), card.id, { chargeType: 'juros', amountCents: 1500, invoiceMonth: NOV });
    await bruno.addCardRefund(newOperationKey(), card.id, { description: 'Estorno grande', category: 'Lazer', amountCents: 50000, invoiceMonth: DEC });
    const all = await checkedAll();
    const used = (m: IsoMonth, c: string) => line(all[m]!, c).usedCents;
    // Os mesmos números da montagem do teste do core e de 80_orcamento.sql.
    expect([used(SEP, 'Mercado'), used(OCT, 'Mercado'), used(NOV, 'Mercado')]).toEqual([7000, 47230, 0]);
    expect([used(OCT, 'Lazer'), used(NOV, 'Lazer'), used(DEC, 'Lazer'), used(JAN, 'Lazer')]).toEqual([33335, 29333, 0, 0]);
    expect([used(AUG, 'Mercado'), used(OCT, 'Moradia'), used(OCT, 'Transporte')]).toEqual([0, 0, 0]);
    // A compra no cartão nunca entra em Pago: só os gastos anotados.
    expect(summarizeMonth(await bruno.listRecords(ctx, OCT), ctx, OCT).paidCents).toBe(46230);

    // O pagamento da fatura de outubro (só depois do fechamento) cria um gasto, e ele nunca conta no orçamento.
    const late = repoFor(BRUNO, '2035-10-20');
    const invoice = (await late.listInvoiceItems(card.id)).find((i) => i.month === OCT)!;
    const paid = await late.payInvoice(newOperationKey(), card.id, OCT, invoice.commitmentVersion!, invoice.totalCents, '2035-10-06');
    expect(paid.record.invoice).toEqual({ cardId: card.id, month: OCT });
    expect(summarizeMonth(await bruno.listRecords(ctx, OCT), ctx, OCT).paidCents).toBe(46230 + invoice.totalCents);
    const after = await checked(OCT);
    expect(line(after, 'Mercado').usedCents).toBe(47230);
    expect(line(after, 'Lazer').usedCents).toBe(33335);
  });

  it('orçamento: criar, alterar com a versão, tirar a partir de um mês e excluir; sempre igual ao core', async () => {
    const mercado = await setBudget('Mercado', SEP, 0, 100000);
    expect(mercado).toMatchObject({ category: 'Mercado', fromMonth: SEP, amountCents: 100000, version: 1, createdBy: BRUNO, contextId: ctx });
    const moradia = await setBudget('Moradia', OCT, 0, 250000);
    const lazer = await setBudget('Lazer', OCT, 0, 30000);
    // Lista na ordem das categorias do app (não a alfabética do banco).
    expect((await bruno.listCategoryBudgets(ctx)).map((b) => b.category)).toEqual(['Moradia', 'Mercado', 'Lazer'].sort((a, b) => BUDGET_CATEGORIES.indexOf(a) - BUDGET_CATEGORIES.indexOf(b)));
    let all = await checkedAll();
    expect([line(all[AUG]!, 'Mercado').budgetCents, line(all[SEP]!, 'Mercado').budgetCents, line(all[OCT]!, 'Mercado').budgetCents]).toEqual([null, 100000, 100000]);
    expect(line(all[OCT]!, 'Lazer')).toMatchObject({ budgetId: lazer.id, budgetVersion: 1, budgetFrom: OCT, budgetCents: 30000, usedCents: 33335 });
    expect(line(all[SEP]!, 'Moradia')).toMatchObject({ budgetId: null, budgetCents: null });
    const oct = summarizeBudget(all[OCT]!);
    expect(oct.rows.map((r) => [r.category, r.amountLine, r.percentText])).toEqual([
      ['Moradia', 'R$ 0,00 de R$ 2.500,00', '0,0%'],
      ['Mercado', 'R$ 472,30 de R$ 1.000,00', '47,2%'],
      ['Lazer', 'R$ 333,35 de R$ 300,00', '111,1%'],
    ]);
    expect(oct.totalLine).toBe('Orçado R$ 3.800,00 · Usado R$ 805,65');

    // Um valor novo a partir de dezembro não reescreve meses anteriores; excluir devolve a linha anterior.
    const dez = await setBudget('Mercado', DEC, 0, 150000);
    all = await checkedAll();
    expect([line(all[NOV]!, 'Mercado').budgetCents, line(all[DEC]!, 'Mercado').budgetCents]).toEqual([100000, 150000]);
    const changed = await bruno.setCategoryBudget(newOperationKey(), ctx, 'Mercado', SEP, 1, 90000);
    expect([changed.id, changed.version, changed.amountCents]).toEqual([mercado.id, 2, 90000]);
    all = await checkedAll();
    expect([line(all[OCT]!, 'Mercado').budgetCents, line(all[DEC]!, 'Mercado').budgetCents]).toEqual([90000, 150000]);
    const gone = await bruno.deleteCategoryBudget(newOperationKey(), dez.id, 1);
    expect(gone).toMatchObject({ id: dez.id, version: 2 });
    all = await checkedAll();
    expect(line(all[DEC]!, 'Mercado')).toMatchObject({ budgetId: mercado.id, budgetVersion: 2, budgetFrom: SEP, budgetCents: 90000 });

    // "Tirar o orçamento a partir de novembro": linha sem valor; outubro continua como era.
    const removed = await setBudget('Lazer', NOV, 0, null);
    expect(removed).toMatchObject({ category: 'Lazer', fromMonth: NOV, amountCents: null, version: 1 });
    all = await checkedAll();
    expect(line(all[OCT]!, 'Lazer').budgetCents).toBe(30000);
    expect(line(all[NOV]!, 'Lazer')).toMatchObject({ budgetId: removed.id, budgetFrom: NOV, budgetCents: null, usedCents: 29333 });
    expect(summarizeBudget(all[NOV]!).without).toContain('Lazer');
    // Voltar atrás: excluir a linha que encerra a vigência.
    await bruno.deleteCategoryBudget(newOperationKey(), removed.id, 1);
    all = await checkedAll();
    expect(line(all[NOV]!, 'Lazer')).toMatchObject({ budgetId: lazer.id, budgetCents: 30000 });
    // Excluída não bloqueia o mês: uma linha nova (versão 0) na mesma categoria e mês.
    expect((await setBudget('Lazer', NOV, 0, 20000)).version).toBe(1);
    expect(moradia.version).toBe(1);
  });

  it('validação também no banco, com o mesmo código e a mesma ordem do core; recusa não gasta a chave', async () => {
    const key = newOperationKey();
    // Hoje é 07/10/2035: de outubro de 2033 a outubro de 2036.
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Salário', OCT, 0, 100000))).toEqual(['categoria_invalida', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Sem categoria', OCT, 0, 100000))).toEqual(['categoria_invalida', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Compras', OCT, 0, 100000))).toEqual(['categoria_invalida', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', '2033-09', 0, 100000))).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', '2036-11', 0, 100000))).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', OCT, 0, 99))).toEqual(['valor_invalido', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', OCT, 0, 0))).toEqual(['valor_invalido', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', OCT, 0, 1_000_000_000))).toEqual(['valor_acima_do_limite', null]);
    // Ordem: intervalo antes do valor; versão antes do intervalo.
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', '2036-11', 0, 0))).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Transporte', '2036-11', 3, 0))).toEqual(['versao_desatualizada', 'versao_atual=0']);
    expect(await code(bruno.setCategoryBudget(newOperationKey(), ctx, 'Lazer', OCT, 0, 30000))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await code(bruno.setCategoryBudget(newOperationKey(), ctx, 'Lazer', OCT, null as unknown as number, 30000))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await code(bruno.deleteCategoryBudget(newOperationKey(), randomUUID(), 1))).toEqual(['nao_encontrado', null]);
    const lazer = (await bruno.listCategoryBudgets(ctx)).find((b) => b.category === 'Lazer' && b.fromMonth === OCT)!;
    expect(await code(bruno.deleteCategoryBudget(newOperationKey(), lazer.id, 9))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    // Os dois limites do intervalo e os dois do valor são aceitos, e a mesma chave recusada antes ainda vale (nada foi gravado).
    const low = await bruno.setCategoryBudget(key, ctx, 'Transporte', '2033-10', 0, 100);
    const high = await setBudget('Transporte', '2036-10', 0, 999_999_999);
    expect([low.amountCents, high.amountCents]).toEqual([100, 999_999_999]);
    await bruno.deleteCategoryBudget(newOperationKey(), low.id, 1);
    await bruno.deleteCategoryBudget(newOperationKey(), high.id, 1);
    // Mês fora do dia 1 e mês de leitura inválido (o app sempre manda AAAA-MM-01; aqui direto).
    const db = clientFor(BRUNO, T0);
    const badDay = await db.rpc('set_category_budget', {
      p_idempotency_key: newOperationKey(),
      p_context_id: ctx,
      p_category: 'Mercado',
      p_from_month: '2035-10-15',
      p_expected_version: 0,
      p_amount_cents: 100,
    });
    expect(badDay.error?.message).toBe('mes_invalido');
    expect((await db.rpc('month_budget', { p_context_id: ctx, p_month: '2035-10-15' })).error?.message).toBe('mes_invalido');
    expect((await db.rpc('set_commitment_limit', { p_idempotency_key: newOperationKey(), p_context_id: ctx, p_from_month: '2035-10-15', p_expected_version: 0, p_percent: 40 })).error?.message).toBe('mes_invalido');
  });

  it('repetição, chave reutilizada e resultado incerto: repetir a mesma chave reconcilia, sem linha duplicada', async () => {
    const key = newOperationKey();
    const a = await bruno.setCategoryBudget(key, ctx, 'Saúde', OCT, 0, 40000);
    expect(await bruno.setCategoryBudget(key, ctx, 'Saúde', OCT, 0, 40000)).toEqual(a);
    // Outro conteúdo, outra ação ou chave de outra operação: chave_reutilizada.
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Saúde', OCT, 0, 40001))).toEqual(['chave_reutilizada', null]);
    expect(await code(bruno.setCategoryBudget(key, ctx, 'Educação', OCT, 0, 40000))).toEqual(['chave_reutilizada', null]);
    expect(await code(bruno.deleteCategoryBudget(key, a.id, 1))).toEqual(['chave_reutilizada', null]);
    expect(await code(bruno.setCommitmentLimit(key, ctx, OCT, 0, 40))).toEqual(['chave_reutilizada', null]);
    const recordKey = newOperationKey();
    await bruno.createRecord(recordKey, ctx, 'despesa', { accountId: account, amountCents: 100, occurredOn: '2035-10-07', description: 'Café', category: null });
    expect(await code(bruno.setCategoryBudget(recordKey, ctx, 'Saúde', OCT, 0, 40000))).toEqual(['chave_reutilizada', null]);
    // Depois de alterada, a repetição da primeira chave devolve a linha atual (versão 2), sem gravar de novo.
    const changed = await bruno.setCategoryBudget(newOperationKey(), ctx, 'Saúde', OCT, 1, 45000);
    expect(await bruno.setCategoryBudget(key, ctx, 'Saúde', OCT, 0, 40000)).toEqual(changed);

    // A resposta se perde: o app não sabe o resultado. Repetir a mesma chave e o mesmo conteúdo devolve a linha criada.
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const lostKey = newOperationKey();
    expect(await err(lost.setCategoryBudget(lostKey, ctx, 'Educação', OCT, 0, 70000))).toBe('rede');
    const created = await bruno.setCategoryBudget(lostKey, ctx, 'Educação', OCT, 0, 70000);
    expect((await bruno.listCategoryBudgets(ctx)).filter((b) => b.category === 'Educação')).toEqual([created]);
    expect(created.version).toBe(1);
    // A exclusão perdida também se reconcilia repetindo a chave: devolve a linha já excluída, sem erro.
    const deleteKey = newOperationKey();
    expect(await err(lost.deleteCategoryBudget(deleteKey, created.id, 1))).toBe('rede');
    const deleted = await bruno.deleteCategoryBudget(deleteKey, created.id, 1);
    expect([deleted.id, deleted.version]).toEqual([created.id, 2]);
    await bruno.deleteCategoryBudget(newOperationKey(), changed.id, changed.version);
    expect((await bruno.listCategoryBudgets(ctx)).map((b) => b.category)).not.toContain('Educação');
    expect((await bruno.listCategoryBudgets(ctx)).map((b) => b.category)).not.toContain('Saúde');
  });

  it('limite pessoal: criar, alterar, excluir, validação e repetição', async () => {
    const key = newOperationKey();
    const a = await bruno.setCommitmentLimit(key, ctx, OCT, 0, 60);
    expect(a).toMatchObject({ contextId: ctx, fromMonth: OCT, percent: 60, version: 1, createdBy: BRUNO });
    expect(await bruno.setCommitmentLimit(key, ctx, OCT, 0, 60)).toEqual(a);
    expect(await code(bruno.setCommitmentLimit(key, ctx, OCT, 0, 61))).toEqual(['chave_reutilizada', null]);
    expect(await code(bruno.setCommitmentLimit(newOperationKey(), ctx, OCT, 0, 50))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    const v = (percent: number | null, month: IsoMonth = OCT, version = 1) => code(bruno.setCommitmentLimit(newOperationKey(), ctx, month, version, percent));
    expect([await v(9), await v(101), await v(0), await v(-5)]).toEqual(Array(4).fill(['percentual_invalido', null]));
    expect(await v(40, '2033-09', 0)).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await v(40, '2036-11', 0)).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await v(9, '2036-11', 0)).toEqual(['vigencia_fora_do_intervalo', null]);
    expect(await v(null, '2036-11', 0)).toEqual(['vigencia_fora_do_intervalo', null]);
    const b = await bruno.setCommitmentLimit(newOperationKey(), ctx, DEC, 0, 40);
    const rows = await bruno.listCommitmentLimits(ctx);
    expect(rows.map((r) => [r.fromMonth, r.percent])).toEqual([[OCT, 60], [DEC, 40]]);
    expect([limitFor(rows, NOV)?.percent, limitFor(rows, DEC)?.percent, limitFor(rows, SEP)]).toEqual([60, 40, null]);
    const changed = await bruno.setCommitmentLimit(newOperationKey(), ctx, OCT, 1, 55);
    expect([changed.id, changed.version, changed.percent]).toEqual([a.id, 2, 55]);
    expect(await bruno.setCommitmentLimit(key, ctx, OCT, 0, 60)).toEqual(changed);
    expect(await code(bruno.deleteCommitmentLimit(newOperationKey(), a.id, 1))).toEqual(['versao_desatualizada', 'versao_atual=2']);
    expect(await code(bruno.deleteCommitmentLimit(newOperationKey(), randomUUID(), 1))).toEqual(['nao_encontrado', null]);
    const lost = new SupabaseRepository(clientFor(BRUNO, T0, lostResponse), { id: BRUNO });
    const deleteKey = newOperationKey();
    expect(await err(lost.deleteCommitmentLimit(deleteKey, b.id, 1))).toBe('rede');
    const gone = await bruno.deleteCommitmentLimit(deleteKey, b.id, 1);
    expect([gone.id, gone.version]).toEqual([b.id, 2]);
    expect((await bruno.listCommitmentLimits(ctx)).map((r) => r.percent)).toEqual([55]);
    // "Tirar o limite a partir de dezembro": percentual nulo grava a linha que encerra a vigência (a leitura devolve null).
    const endKey = newOperationKey();
    const ended = await bruno.setCommitmentLimit(endKey, ctx, DEC, 0, null);
    expect([ended.fromMonth, ended.percent, ended.version]).toEqual([DEC, null, 1]);
    expect(await bruno.setCommitmentLimit(endKey, ctx, DEC, 0, null)).toEqual(ended);
    const withEnd = await bruno.listCommitmentLimits(ctx);
    expect(withEnd.map((r) => [r.fromMonth, r.percent])).toEqual([[OCT, 55], [DEC, null]]);
    expect([limitFor(withEnd, NOV)?.percent, limitFor(withEnd, DEC)?.percent]).toEqual([55, null]);
    expect((await bruno.deleteCommitmentLimit(newOperationKey(), ended.id, 1)).version).toBe(2);
    expect((await bruno.listCommitmentLimits(ctx)).map((r) => r.percent)).toEqual([55]);
    // O core lê o limite sobre a renda comprometida do banco; sem renda de referência, não há situação a mostrar.
    const refs = await bruno.listIncomeReferences(ctx);
    const c = summarizeCommitted(await bruno.listCommitments(ctx, OCT), ctx, OCT, T0, refs, []);
    expect(refs.length > 0).toBe(c.committedPermille !== null);
    expect(limitStatus(OCT, c.committedPermille, c.committedCents, 55, T0)?.line.endsWith(' de 55% que você escolheu') ?? null).toBe(c.committedPermille === null ? null : true);
    expect(limitStatus(OCT, null, 0, 55, T0)).toBeNull();
    await bruno.deleteCommitmentLimit(newOperationKey(), a.id, 2);
    expect(await bruno.listCommitmentLimits(ctx)).toEqual([]);
  });

  it('aviso ao cruzar 80% e 100%: o banco devolve o antes e o depois, e o core monta a frase', async () => {
    const budget = await setBudget('Transporte', OCT, 0, 100000);
    const before = async () => line(await bruno.getMonthBudget(ctx, OCT), 'Transporte');
    const crossing = async (hide: boolean, b: MonthBudgetRead['lines'][number]) =>
      budgetCrossing(b, line(await bruno.getMonthBudget(ctx, OCT), 'Transporte'), OCT, T0, hide);
    // Gasto de R$ 790,00: 79%, ainda abaixo de 80%.
    let b = await before();
    const g1 = await record('despesa', 'Combustível', 790, '2035-10-07', 'Transporte');
    expect(await crossing(false, b)).toBeNull();
    // Mais R$ 20,00: 81% (chegou a 80%).
    b = await before();
    await record('despesa', 'Estacionamento', 20, '2035-10-07', 'Transporte');
    expect(await crossing(false, b)).toBe('Transporte chegou a 81% do orçamento de outubro.');
    // Compra no cartão de R$ 400,00 em 2 vezes: a 1ª parcela, de R$ 200,00, passa em R$ 10,00 (conta no mês da compra).
    b = await before();
    await bruno.addCardPurchase(newOperationKey(), card.id, { description: 'Pneu', category: 'Transporte', purchasedOn: '2035-10-07', totalCents: 40000, installments: 2 });
    expect(await crossing(false, b)).toBe('Transporte passou do orçamento de outubro em R$ 10,00.');
    // O mesmo cruzamento, com os valores ocultos, sem o valor.
    expect(await crossing(true, { ...b })).toBe('Transporte passou do orçamento de outubro.');
    // Editar o gasto de R$ 790,00 para R$ 100,00 volta a ficar abaixo; editar de novo para cima cruza de novo.
    const down = await bruno.updateRecord(newOperationKey(), g1.id, g1.version, { accountId: account, amountCents: 10000, occurredOn: '2035-10-07', description: 'Combustível', category: 'Transporte' });
    b = await before();
    expect(budgetCrossing(b, b, OCT, T0)).toBeNull();
    await bruno.updateRecord(newOperationKey(), down.id, down.version, { accountId: account, amountCents: 90000, occurredOn: '2035-10-07', description: 'Combustível', category: 'Transporte' });
    // A 2ª parcela do pneu cai em novembro: o aviso do mês de outubro não fala dele.
    expect(line(await bruno.getMonthBudget(ctx, NOV), 'Transporte').usedCents).toBe(20000);
    const after = await before();
    expect(after.usedCents).toBe(90000 + 2000 + 20000);
    expect(budget.version).toBe(1);
  });

  it('orçamento e limite não mexem em nenhum total: Recebido, Pago, Diferença, Ainda a pagar e renda comprometida ficam iguais', async () => {
    const snapshot = async () => {
      const rows = await Promise.all([OCT, NOV].map(async (m) => summarizeMonth(await bruno.listRecords(ctx, m), ctx, m)));
      const toPay = await checkedToPay(BRUNO, ctx, OCT, T0);
      const { data, error } = await clientFor(BRUNO, T0).rpc('month_committed', { p_context_id: ctx, p_month: `${OCT}-01` }).single();
      expect(error).toBeNull();
      return JSON.stringify([rows.map((r) => [r.receivedCents, r.paidCents, r.differenceCents]), toPay.toPayCents, data, await bruno.listCommitments(ctx, OCT)]);
    };
    const before = await snapshot();
    const a = await setBudget('Educação', OCT, 0, 50000);
    const l = await bruno.setCommitmentLimit(newOperationKey(), ctx, OCT, 0, 30);
    await setBudget('Educação', NOV, 0, null);
    expect(await snapshot()).toBe(before);
    await bruno.deleteCategoryBudget(newOperationKey(), a.id, 1);
    await bruno.deleteCommitmentLimit(newOperationKey(), l.id, 1);
    expect(await snapshot()).toBe(before);
  });

  it('as quatro ações ficam em record_operations com a linha em target_id', async () => {
    const db = clientFor(BRUNO, T0);
    const { data, error } = await db
      .from('record_operations')
      .select('action, target_id, record_id, commitment_id')
      .in('action', ['definir_orcamento_categoria', 'excluir_orcamento_categoria', 'definir_limite_comprometimento', 'excluir_limite_comprometimento']);
    expect(error).toBeNull();
    const actions = new Set((data ?? []).map((o) => o.action));
    expect([...actions].sort()).toEqual(['definir_limite_comprometimento', 'definir_orcamento_categoria', 'excluir_limite_comprometimento', 'excluir_orcamento_categoria']);
    expect((data ?? []).every((o) => o.target_id !== null && o.record_id === null && o.commitment_id === null)).toBe(true);
  });

  it('outra pessoa não lê nem altera orçamento e limite, nem consulta o usado; gravação direta é recusada', async () => {
    const mine = (await bruno.listCategoryBudgets(ctx))[0]!;
    const limit = await bruno.setCommitmentLimit(newOperationKey(), ctx, OCT, 0, 35);
    expect(await ana.listCategoryBudgets(ctx)).toEqual([]);
    expect(await ana.listCommitmentLimits(ctx)).toEqual([]);
    expect(await err(ana.getMonthBudget(ctx, OCT))).toBe('sem_permissao');
    expect(await err(ana.setCategoryBudget(newOperationKey(), ctx, 'Mercado', OCT, 0, 100))).toBe('sem_permissao');
    expect(await err(ana.setCommitmentLimit(newOperationKey(), ctx, OCT, 0, 40))).toBe('sem_permissao');
    expect(await err(ana.deleteCategoryBudget(newOperationKey(), mine.id, mine.version))).toBe('nao_encontrado');
    expect(await err(ana.deleteCommitmentLimit(newOperationKey(), limit.id, limit.version))).toBe('nao_encontrado');
    const mineDb = clientFor(BRUNO, T0);
    expect((await mineDb.from('category_budgets').insert({ context_id: ctx, category: 'Mercado', from_month: '2035-07-01', amount_cents: 100, created_by: BRUNO })).error).not.toBeNull();
    expect((await mineDb.from('category_budgets').update({ amount_cents: 1 }).eq('id', mine.id)).error).not.toBeNull();
    expect((await mineDb.from('category_budgets').delete().eq('id', mine.id)).error).not.toBeNull();
    expect((await mineDb.from('commitment_limits').insert({ context_id: ctx, from_month: '2035-07-01', percent: 40, created_by: BRUNO })).error).not.toBeNull();
    expect((await mineDb.from('commitment_limits').update({ percent: 50 }).eq('id', limit.id)).error).not.toBeNull();
    expect((await mineDb.from('commitment_limits').delete().eq('id', limit.id)).error).not.toBeNull();
    for (const table of ['category_budgets', 'commitment_limits']) {
      const anon = await clientFor(null).from(table).select('id');
      expect(anon.error !== null || (anon.data ?? []).length === 0).toBe(true);
    }
    expect((await ana.getSpace()) && (await ana.listCategoryBudgets((await ana.getSpace())!.personalContextId))).toEqual([]);
    await bruno.deleteCommitmentLimit(newOperationKey(), limit.id, limit.version);
  });

  it('limpeza: sem orçamento nem limite, e a conta volta a só os gastos', async () => {
    for (const b of await bruno.listCategoryBudgets(ctx)) await bruno.deleteCategoryBudget(newOperationKey(), b.id, b.version);
    for (const l of await bruno.listCommitmentLimits(ctx)) await bruno.deleteCommitmentLimit(newOperationKey(), l.id, l.version);
    expect(await bruno.listCategoryBudgets(ctx)).toEqual([]);
    expect(await bruno.listCommitmentLimits(ctx)).toEqual([]);
    const read = await checked(OCT);
    expect(read.lines.every((l) => l.budgetCents === null)).toBe(true);
    expect(line(read, 'Mercado').usedCents).toBe(47230);
    // Os lançamentos do cartão e o cartão saem para não deixar fatura nos meses de 2035.
    for (const e of await bruno.listCardEntries(card.id)) await bruno.deleteCardEntry(newOperationKey(), e.id, e.version).catch(() => undefined);
  });
});

describe('conversor do orçamento e do limite', () => {
  // Sem rede: os argumentos de cada função, a leitura das linhas (AAAA-MM-01 ↔ AAAA-MM, bigint), a recusa de linha incoerente e
  // os códigos de erro novos.
  const calls: [string, Record<string, unknown>][] = [];
  const budget = { id: 'b1', context_id: 'ctx', category: 'Mercado', from_month: '2026-10-01', amount_cents: 180000, created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b' };
  const limit = { id: 'l1', context_id: 'ctx', from_month: '2026-10-01', percent: 60, created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b' };
  const monthRows = (patch: Record<string, unknown> = {}) =>
    BUDGET_CATEGORIES.map((category, i) => ({
      category,
      budget_id: i === 1 ? 'b1' : null,
      budget_version: i === 1 ? 1 : null,
      budget_from: i === 1 ? '2026-10-01' : null,
      budget_cents: i === 1 ? 180000 : null,
      used_cents: i === 1 ? 140000 : 0,
      ...(i === 1 ? patch : {}),
    }));
  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'is', 'order', 'range']) q[m] = () => q;
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table] ?? null, error: null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));
  const expectedBudget = { id: 'b1', contextId: 'ctx', category: 'Mercado', fromMonth: '2026-10', amountCents: 180000, createdBy: 'p1', version: 1, createdAt: 'a', updatedAt: 'b' };

  it('orçamento: AAAA-MM vira AAAA-MM-01 e volta; valor nulo encerra; linha incoerente é recusada', async () => {
    calls.length = 0;
    const repo = fake({ set_category_budget: budget, delete_category_budget: { ...budget, version: 2, deleted_at: 'c', deleted_by: 'p1' } }, { category_budgets: [budget] });
    expect(await repo.listCategoryBudgets('ctx')).toEqual([expectedBudget]);
    expect(await repo.setCategoryBudget('chave-0001', 'ctx', 'Mercado', '2026-10', 0, 180000)).toEqual(expectedBudget);
    expect(await repo.deleteCategoryBudget('chave-0002', 'b1', 1)).toEqual({ ...expectedBudget, version: 2 });
    await fake({ set_category_budget: { ...budget, amount_cents: null } }).setCategoryBudget('chave-0003', 'ctx', 'Mercado', '2026-11', 0, null);
    expect(calls).toEqual([
      ['set_category_budget', { p_idempotency_key: 'chave-0001', p_context_id: 'ctx', p_category: 'Mercado', p_from_month: '2026-10-01', p_expected_version: 0, p_amount_cents: 180000 }],
      ['delete_category_budget', { p_idempotency_key: 'chave-0002', p_id: 'b1', p_expected_version: 1 }],
      ['set_category_budget', { p_idempotency_key: 'chave-0003', p_context_id: 'ctx', p_category: 'Mercado', p_from_month: '2026-11-01', p_expected_version: 0, p_amount_cents: null }],
    ]);
    expect((await fake({ set_category_budget: { ...budget, amount_cents: null } }).setCategoryBudget('chave-0004', 'ctx', 'Mercado', '2026-10', 0, null)).amountCents).toBeNull();
    for (const bad of [{ ...budget, category: 'Salário' }, { ...budget, from_month: '2026-10-15' }, { ...budget, amount_cents: 99 }, { ...budget, amount_cents: 1_000_000_000 }, { ...budget, version: 0 }, { ...budget, amount_cents: 1.5 }]) {
      expect(await failure(fake({ set_category_budget: bad }).setCategoryBudget('chave-0005', 'ctx', 'Mercado', '2026-10', 0, 180000))).toEqual(['desconhecido', expect.stringMatching(/inconsistente$/), null]);
    }
    expect((await fake({ set_category_budget: { ...budget, amount_cents: '180000' } }).setCategoryBudget('chave-0006', 'ctx', 'Mercado', '2026-10', 0, 180000)).amountCents).toBe(180000);
    expect(await failure(fake({}).setCategoryBudget('chave-0007', 'ctx', 'Mercado', '2026-10', 0, 100))).toEqual(['desconhecido', 'desconhecido', null]);
    // Lista na ordem das categorias do app, mesmo se o banco devolve fora dela.
    const lazer = { ...budget, id: 'b2', category: 'Lazer' };
    const moradia = { ...budget, id: 'b3', category: 'Moradia' };
    expect((await fake({}, { category_budgets: [lazer, budget, moradia] }).listCategoryBudgets('ctx')).map((b) => b.category)).toEqual(['Moradia', 'Mercado', 'Lazer']);
  });

  it('limite: argumentos, leitura e linha incoerente recusada', async () => {
    calls.length = 0;
    const expected = { id: 'l1', contextId: 'ctx', fromMonth: '2026-10', percent: 60, createdBy: 'p1', version: 1, createdAt: 'a', updatedAt: 'b' };
    const repo = fake({ set_commitment_limit: limit, delete_commitment_limit: { ...limit, version: 2, deleted_at: 'c', deleted_by: 'p1' } }, { commitment_limits: [limit] });
    expect(await repo.listCommitmentLimits('ctx')).toEqual([expected]);
    expect(await repo.setCommitmentLimit('chave-0010', 'ctx', '2026-10', 0, 60)).toEqual(expected);
    expect(await repo.deleteCommitmentLimit('chave-0011', 'l1', 1)).toEqual({ ...expected, version: 2 });
    expect(calls).toEqual([
      ['set_commitment_limit', { p_idempotency_key: 'chave-0010', p_context_id: 'ctx', p_from_month: '2026-10-01', p_expected_version: 0, p_percent: 60 }],
      ['delete_commitment_limit', { p_idempotency_key: 'chave-0011', p_id: 'l1', p_expected_version: 1 }],
    ]);
    // Percentual nulo é a linha que encerra a vigência: aceito na leitura.
    expect(await fake({ set_commitment_limit: { ...limit, percent: null } }).setCommitmentLimit('chave-0013', 'ctx', '2026-10', 0, null)).toEqual({ ...expected, percent: null });
    expect(calls[calls.length - 1]).toEqual(['set_commitment_limit', { p_idempotency_key: 'chave-0013', p_context_id: 'ctx', p_from_month: '2026-10-01', p_expected_version: 0, p_percent: null }]);
    for (const bad of [{ ...limit, percent: 9 }, { ...limit, percent: 101 }, { ...limit, percent: 30.5 }, { ...limit, from_month: '2026-10-02' }, { ...limit, version: 0 }]) {
      expect(await failure(fake({ set_commitment_limit: bad }).setCommitmentLimit('chave-0012', 'ctx', '2026-10', 0, 60))).toEqual(['desconhecido', expect.stringMatching(/inconsistente$|valor_inconsistente$/), null]);
    }
  });

  it('month_budget: o mês vai como AAAA-MM-01 e as seis linhas voltam em ordem; lista incompleta ou incoerente é recusada', async () => {
    calls.length = 0;
    const repo = fake({ month_budget: monthRows() });
    const read = await repo.getMonthBudget('ctx', '2026-10');
    expect(calls).toEqual([['month_budget', { p_context_id: 'ctx', p_month: '2026-10-01' }]]);
    expect(read.month).toBe('2026-10');
    expect(read.lines.map((l) => l.category)).toEqual([...BUDGET_CATEGORIES]);
    expect(read.lines[1]).toEqual({ category: 'Mercado', budgetId: 'b1', budgetVersion: 1, budgetFrom: '2026-10', budgetCents: 180000, usedCents: 140000 });
    expect(read.lines[0]).toEqual({ category: 'Moradia', budgetId: null, budgetVersion: null, budgetFrom: null, budgetCents: null, usedCents: 0 });
    // Orçamento encerrado: a linha vigente existe (id, versão e mês), mas sem valor.
    expect((await fake({ month_budget: monthRows({ budget_cents: null }) }).getMonthBudget('ctx', '2026-11')).lines[1]).toMatchObject({ budgetId: 'b1', budgetFrom: '2026-10', budgetCents: null });
    // bigint como texto é aceito.
    expect((await fake({ month_budget: monthRows({ used_cents: '140000', budget_cents: '180000' }) }).getMonthBudget('ctx', '2026-10')).lines[1]).toMatchObject({ budgetCents: 180000, usedCents: 140000 });
    const bad = (rows: unknown) => failure(fake({ month_budget: rows }).getMonthBudget('ctx', '2026-10'));
    const incoherent = ['orcamento_inconsistente'];
    expect(await bad(monthRows().slice(1))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad([...monthRows().reverse()])).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(monthRows({ used_cents: -1 }))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(monthRows({ budget_from: null }))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(monthRows({ budget_version: null }))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(monthRows({ budget_from: '2026-10-15' }))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(monthRows({ budget_cents: 50 }))).toEqual(['desconhecido', incoherent[0], null]);
    expect(await bad(null)).toEqual(['desconhecido', incoherent[0], null]);
  });

  it('códigos de erro novos voltam com o próprio nome, sem detalhe além de versao_atual', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of ['vigencia_fora_do_intervalo', 'percentual_invalido', 'categoria_invalida', 'mes_invalido', 'valor_invalido', 'valor_acima_do_limite'] as const) {
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: '22023', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
          expect(await failure(repo.setCategoryBudget('chave-4001', 'ctx', 'Mercado', '2026-10', 0, 100))).toEqual([code, code, null]);
          expect(await failure(repo.setCommitmentLimit('chave-4002', 'ctx', '2026-10', 0, 40))).toEqual([code, code, null]);
          expect(await failure(repo.getMonthBudget('ctx', '2026-10'))).toEqual([code, code, null]);
        }
      }
      const stale = fake({}, {}, { message: 'versao_desatualizada', code: 'PT409', details: 'versao_atual=7' });
      expect(await failure(stale.setCategoryBudget('chave-4003', 'ctx', 'Mercado', '2026-10', 0, 100))).toEqual(['versao_desatualizada', 'versao_desatualizada', 'versao_atual=7']);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});

describe('API real: contas de origem do dinheiro (Ciclo G1, D-043)', () => {
  // Ana, doze anos depois (hoje 07/10/2036), num período em que nenhum bloco anterior gravou nada. Bruno é a pessoa de fora.
  // Contas, gastos, cartão e metas FICTÍCIOS. A conta só informa a origem: nenhum total muda por causa dela.
  const T0 = '2036-10-07';
  const SEP = '2036-09';
  const OCT = '2036-10';
  const ana = repoFor(ANA, T0);
  const bruno = repoFor(BRUNO, T0);
  let ctx = '';
  let principal = '';
  let wallet: FinancialAccount;

  const code = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)),
    );
  const shape = (a: FinancialAccount) => [a.name, a.kind, a.status, a.isDefault ? 'principal' : '-', a.version].join('|');
  const names = async (all = false) => (all ? await ana.listAccounts(ctx) : (await ana.getSpace())!.accounts).map((a) => a.name);
  const create = (name: string, kind: AccountKind = 'banco') => ana.createAccount(newOperationKey(), ctx, { name, kind });
  const goalInput: NewGoalInput = {
    goalType: 'objetivo',
    name: 'Viagem',
    targetCents: 500000,
    targetMonth: null,
    plannedMonthlyCents: null,
    essentialBaseCents: null,
    essentialMonths: null,
    essentialBaseSource: null,
    initialCents: 100000,
    initialOn: '2036-10-01',
  };

  beforeAll(async () => {
    const space = (await ana.getSpace())!;
    ctx = space.personalContextId;
    principal = space.accounts[0]!.id;
  });

  it('conta com a Conta principal só: banco, ativa, principal, sem conta de exemplo', async () => {
    const space = (await ana.getSpace())!;
    expect(space.accounts).toHaveLength(1);
    expect(space.accounts[0]).toMatchObject({ id: principal, kind: 'banco', status: 'ativa', isDefault: true, currency: 'BRL', initialBalanceCents: null });
    expect(await ana.listAccounts(ctx)).toEqual(space.accounts);
    // A pessoa de fora não enxerga nenhuma conta da Ana.
    expect(await bruno.listAccounts(ctx)).toEqual([]);
  });

  it('cria, valida, recusa nome repetido (sem diferenciar maiúsculas) e repete a mesma chave', async () => {
    expect(await code(ana.createAccount(newOperationKey(), ctx, { name: '   ', kind: 'banco' }))).toEqual(['nome_da_conta_invalido', null]);
    expect(await code(ana.createAccount(newOperationKey(), ctx, { name: 'x'.repeat(41), kind: 'banco' }))).toEqual(['nome_da_conta_invalido', null]);
    expect(await code(ana.createAccount(newOperationKey(), ctx, { name: 'Carteira', kind: 'poupanca' as AccountKind }))).toEqual(['tipo_da_conta_invalido', null]);
    expect(await code(ana.createAccount(newOperationKey(), ctx, { name: (await ana.listAccounts(ctx))[0]!.name.toUpperCase(), kind: 'banco' }))).toEqual(['nome_da_conta_repetido', null]);
    expect(await code(bruno.createAccount(newOperationKey(), ctx, { name: 'Invasão', kind: 'banco' }))).toEqual(['sem_permissao', null]);
    const k = newOperationKey();
    wallet = await ana.createAccount(k, ctx, { name: '  Carteira ', kind: 'dinheiro' });
    expect(shape(wallet)).toBe('Carteira|dinheiro|ativa|-|1');
    expect(wallet.contextId).toBe(ctx);
    expect(await ana.createAccount(k, ctx, { name: 'Carteira', kind: 'dinheiro' })).toEqual(wallet);
    expect(await code(ana.createAccount(k, ctx, { name: 'Carteira', kind: 'banco' }))).toEqual(['chave_reutilizada', null]);
    expect(await ana.findAccountOperation(k)).toEqual({ action: 'criar_conta', accountId: wallet.id });
    expect(await bruno.findAccountOperation(k)).toBeNull();
    expect(await names()).toEqual([(await ana.listAccounts(ctx))[0]!.name, 'Carteira']);
    expect((await ana.getSpace())!.accounts.map((a) => a.id)).toEqual([principal, wallet.id]);
  });

  it('altera nome e tipo com a versão; a versão velha traz a atual; a renomeação direta é recusada (0019)', async () => {
    expect(await code(ana.updateAccount(newOperationKey(), wallet.id, 5, { name: 'Dinheiro', kind: 'dinheiro' }))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await code(ana.updateAccount(newOperationKey(), wallet.id, 1, { name: '', kind: 'dinheiro' }))).toEqual(['nome_da_conta_invalido', null]);
    expect(await code(bruno.updateAccount(newOperationKey(), wallet.id, 1, { name: 'Roubada', kind: 'dinheiro' }))).toEqual(['nao_encontrado', null]);
    const k = newOperationKey();
    const updated = await ana.updateAccount(k, wallet.id, 1, { name: 'Dinheiro vivo', kind: 'outra' });
    expect(shape(updated)).toBe('Dinheiro vivo|outra|ativa|-|2');
    expect(await ana.updateAccount(k, wallet.id, 1, { name: 'Dinheiro vivo', kind: 'outra' })).toEqual(updated);
    // Sem renomeação direta (saiu na 0019): o update da tabela é recusado e nada muda; renomear é pela função, que recusa nome repetido.
    const directRename = await clientFor(ANA).from('financial_accounts').update({ name: 'Carteira' }).eq('id', wallet.id);
    expect(directRename.error).not.toBeNull();
    await ana.updateAccount(newOperationKey(), wallet.id, 2, { name: 'Carteira', kind: 'outra' });
    wallet = (await ana.listAccounts(ctx)).find((a) => a.id === wallet.id)!;
    expect(wallet).toMatchObject({ name: 'Carteira', kind: 'outra', version: 3 });
    expect(await code(ana.updateAccount(newOperationKey(), wallet.id, 3, { name: (await ana.listAccounts(ctx))[0]!.name.toLowerCase(), kind: 'outra' }))).toEqual([
      'nome_da_conta_repetido',
      null,
    ]);
    await ana.updateAccount(newOperationKey(), wallet.id, 3, { name: 'Carteira', kind: 'dinheiro' });
    wallet = (await ana.listAccounts(ctx)).find((a) => a.id === wallet.id)!;
  });

  it('um resultado incerto se reconcilia: a resposta se perde, a conta foi gravada e a mesma chave devolve a mesma conta', async () => {
    const flaky = new SupabaseRepository(clientFor(ANA, T0, lostResponse), { id: ANA });
    const k = newOperationKey();
    expect(await code(flaky.createAccount(k, ctx, { name: 'Cofre', kind: 'outra' }))).toEqual(['rede', null]);
    const saved = await ana.findAccountOperation(k);
    expect(saved?.action).toBe('criar_conta');
    const again = await ana.createAccount(k, ctx, { name: 'Cofre', kind: 'outra' });
    expect(again.id).toBe(saved!.accountId);
    expect((await ana.listAccounts(ctx)).filter((a) => a.name === 'Cofre')).toHaveLength(1);
    await ana.deleteAccount(newOperationKey(), again.id, again.version);
  });

  it('a principal: troca, a anterior sobe +1, arquivada recusada; arquivar a principal exige escolher outra', async () => {
    const before = (await ana.listAccounts(ctx)).find((a) => a.id === principal)!;
    const k = newOperationKey();
    const next = await ana.setDefaultAccount(k, wallet.id, wallet.version);
    expect(next).toMatchObject({ isDefault: true, version: wallet.version + 1 });
    expect(await ana.setDefaultAccount(k, wallet.id, wallet.version)).toEqual(next);
    const all = await ana.listAccounts(ctx);
    expect(all.filter((a) => a.isDefault).map((a) => a.id)).toEqual([wallet.id]);
    expect(all.find((a) => a.id === principal)!.version).toBe(before.version + 1);
    expect((await ana.getSpace())!.accounts.map((a) => a.id)).toEqual([wallet.id, principal]);
    expect(await code(ana.setAccountStatus(newOperationKey(), wallet.id, next.version, 'arquivada'))).toEqual(['conta_principal', null]);
    expect(await code(ana.setAccountStatus(newOperationKey(), wallet.id, next.version, 'arquivada', wallet.id))).toEqual(['conta_invalida', null]);
    // Volta: a Conta principal fica como principal e a Carteira, comum.
    const back = await ana.setDefaultAccount(newOperationKey(), principal, before.version + 1);
    expect(back).toMatchObject({ id: principal, isDefault: true });
    wallet = (await ana.listAccounts(ctx)).find((a) => a.id === wallet.id)!;
    expect(wallet.isDefault).toBe(false);
    expect(await code(ana.setAccountStatus(newOperationKey(), wallet.id, wallet.version, 'ativa', principal))).toEqual(['campo_nao_se_aplica', null]);
  });

  it('gastos, pagamentos e faturas saem da conta escolhida; a arquivada não recebe lançamento novo, mas o antigo se edita', async () => {
    const old = await create('Conta velha');
    const rec = (accountId: string, reais: number, description = 'Troco', occurredOn = '2036-10-06'): RecordInput => ({
      accountId,
      amountCents: cents(reais),
      occurredOn,
      description,
      category: null,
    });
    await ana.createRecord(newOperationKey(), ctx, 'receita', rec(principal, 6000, 'Salário', '2036-10-01'));
    const feira = await ana.createRecord(newOperationKey(), ctx, 'despesa', { ...rec(wallet.id, 90, 'Feira'), category: 'Mercado' });
    expect(feira.accountId).toBe(wallet.id);
    const troco = await ana.createRecord(newOperationKey(), ctx, 'despesa', rec(old.id, 7));
    const archivedOld = await ana.setAccountStatus(newOperationKey(), old.id, old.version, 'arquivada');
    expect(archivedOld).toMatchObject({ status: 'arquivada', isDefault: false, version: old.version + 1 });
    expect((await ana.getSpace())!.accounts.map((a) => a.id)).not.toContain(old.id);
    expect((await ana.listAccounts(ctx)).map((a) => a.id)).toContain(old.id);
    // A lista põe as ativas antes das arquivadas, com a principal no topo (e a arquivada por último).
    const listedAll = await ana.listAccounts(ctx);
    expect(listedAll.map((a) => a.status)).toEqual([...listedAll.map((a) => a.status)].sort((x, y) => (x === y ? 0 : x === 'ativa' ? -1 : 1)));
    expect(listedAll[0]).toMatchObject({ id: principal, isDefault: true, status: 'ativa' });
    expect(listedAll[listedAll.length - 1]).toMatchObject({ id: old.id, status: 'arquivada' });
    expect(listedAll.filter((a) => a.status === 'ativa').map((a) => a.id)).toEqual((await ana.getSpace())!.accounts.map((a) => a.id));
    expect(await code(ana.createRecord(newOperationKey(), ctx, 'despesa', rec(old.id, 3)))).toEqual(['conta_invalida', null]);
    expect(await code(bruno.createRecord(newOperationKey(), ctx, 'despesa', rec(old.id, 3)))).toEqual(['sem_permissao', null]);
    // Editar mantendo a conta arquivada vale; trocar para outra arquivada, não.
    const edited = await ana.updateRecord(newOperationKey(), troco.id, troco.version, rec(old.id, 8, 'Troco do pão'));
    expect([edited.accountId, edited.amountCents]).toEqual([old.id, 800]);
    const moved = await ana.updateRecord(newOperationKey(), troco.id, edited.version, rec(wallet.id, 8, 'Troco do pão'));
    expect(moved.accountId).toBe(wallet.id);
    expect(await code(ana.updateRecord(newOperationKey(), troco.id, moved.version, rec(old.id, 8, 'Troco do pão')))).toEqual(['conta_invalida', null]);
    // Conta a pagar paga numa conta escolhida.
    const bill = await ana.createCommitment(newOperationKey(), ctx, { description: 'Internet', amountCents: 15000, dueOn: '2036-10-15', category: 'Moradia' });
    expect(await code(ana.payCommitment(newOperationKey(), bill.commitment.id, 1, { accountId: old.id, amountCents: 15000, paidOn: T0, category: 'Moradia' }))).toEqual(['conta_invalida', null]);
    const paid = await ana.payCommitment(newOperationKey(), bill.commitment.id, 1, { accountId: wallet.id, amountCents: 15000, paidOn: T0, category: 'Moradia' });
    expect(paid.record.accountId).toBe(wallet.id);
    expect((await ana.getCommitment(bill.commitment.id))!.payment?.accountId).toBe(wallet.id);
    // Fatura paga numa conta escolhida.
    const card = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão Exemplo', lastDigits: '1234', closingDay: 3, dueDay: 10, limitCents: 500000 })).card;
    await ana.addCardPurchase(newOperationKey(), card.id, { description: 'Livro', category: 'Educação', purchasedOn: '2036-09-20', totalCents: 20000, installments: 1 });
    const invoice = (await ana.listInvoiceItems(card.id)).find((i) => i.month === OCT)!;
    expect(await code(ana.payInvoice(newOperationKey(), card.id, OCT, invoice.commitmentVersion!, 20000, T0, old.id))).toEqual(['conta_invalida', null]);
    const payment = await ana.payInvoice(newOperationKey(), card.id, OCT, invoice.commitmentVersion!, 20000, T0, wallet.id);
    expect(payment.record.accountId).toBe(wallet.id);
    expect((await ana.listInvoiceItems(card.id)).find((i) => i.month === OCT)!.paidAccountId).toBe(wallet.id);
    // Totais do mês: a soma de todas as contas, sem separar por conta.
    const s = summarizeMonth(await ana.listRecords(ctx, OCT), ctx, OCT);
    expect([s.receivedCents, s.paidCents]).toEqual([600000, 9000 + 800 + 15000 + 20000]);
    // Sem a conta (nula), a principal do contexto e não a mais antiga (A9): primeiro a Conta principal, depois a Carteira quando ela
    // passa a principal; e a primeira entrada devolve a principal, mesmo com a mais antiga arquivada.
    const water = await ana.createCommitment(newOperationKey(), ctx, { description: 'Água', amountCents: 5000, dueOn: '2036-10-16', category: 'Moradia' });
    expect((await ana.payCommitment(newOperationKey(), water.commitment.id, 1, { accountId: null, amountCents: 5000, paidOn: T0, category: 'Moradia' })).record.accountId).toBe(principal);
    const versionOf = async (id: string) => (await ana.listAccounts(ctx)).find((a) => a.id === id)!.version;
    await ana.setDefaultAccount(newOperationKey(), wallet.id, await versionOf(wallet.id));
    const gas = await ana.createCommitment(newOperationKey(), ctx, { description: 'Gás', amountCents: 6000, dueOn: '2036-10-17', category: 'Moradia' });
    expect((await ana.payCommitment(newOperationKey(), gas.commitment.id, 1, { accountId: null, amountCents: 6000, paidOn: T0, category: 'Moradia' })).record.accountId).toBe(wallet.id);
    const invoiceOf = async () => (await ana.listInvoiceItems(card.id)).find((i) => i.month === OCT)!.commitmentVersion!;
    await ana.undoInvoicePayment(newOperationKey(), card.id, OCT, await invoiceOf());
    expect((await ana.payInvoice(newOperationKey(), card.id, OCT, await invoiceOf(), 20000, T0)).record.accountId).toBe(wallet.id);
    await ana.setAccountStatus(newOperationKey(), principal, await versionOf(principal), 'arquivada');
    const eps = await clientFor(ANA, T0).rpc('ensure_personal_space', { p_account_name: 'Outro nome', p_time_zone: null });
    expect(eps.error).toBeNull();
    expect((eps.data as { account: { id: string } }).account.id).toBe(wallet.id);
    await ana.setAccountStatus(newOperationKey(), principal, await versionOf(principal), 'ativa');
    await ana.setDefaultAccount(newOperationKey(), principal, await versionOf(principal));
    wallet = (await ana.listAccounts(ctx)).find((a) => a.id === wallet.id)!;
    expect(wallet.isDefault).toBe(false);
    // Excluir: a conta com lançamentos pede para arquivar; a sem lançamentos sai.
    expect(await code(ana.deleteAccount(newOperationKey(), wallet.id, wallet.version))).toEqual(['conta_com_lancamentos', null]);
    // A conta antiga ficou sem lançamentos (o gasto dela passou para a Carteira): excluída, some da leitura e libera o nome.
    const goneOld = await ana.deleteAccount(newOperationKey(), old.id, archivedOld.version);
    expect(goneOld).toMatchObject({ status: 'arquivada', isDefault: false });
    expect((await ana.listAccounts(ctx)).map((a) => a.id)).not.toContain(old.id);
    const empty = await create('Sem uso');
    const gone = await ana.deleteAccount(newOperationKey(), empty.id, empty.version);
    expect(gone).toMatchObject({ status: 'arquivada', isDefault: false });
    expect((await ana.listAccounts(ctx)).map((a) => a.id)).not.toContain(empty.id);
    expect(await code(ana.deleteAccount(newOperationKey(), principal, 99))).toEqual(['versao_desatualizada', expect.stringMatching(/^versao_atual=/)]);
    expect(await code(ana.deleteAccount(newOperationKey(), principal, (await ana.listAccounts(ctx)).find((a) => a.id === principal)!.version))).toEqual(['conta_principal', null]);
    expect(await code(ana.updateAccount(newOperationKey(), empty.id, gone.version, { name: 'Volta', kind: 'banco' }))).toEqual(['nao_encontrado', null]);
  });

  it('aporte e resgate de meta com a conta: só informativa, só nesses tipos, e o cliente antigo continua funcionando', async () => {
    const goal = await ana.createGoal(newOperationKey(), ctx, goalInput);
    const gid = goal.goal.id;
    const before = summarizeMonth(await ana.listRecords(ctx, OCT), ctx, OCT);
    const move = (kind: GoalMovementKind, accountId?: string | null, reais = 10): GoalMovementInput => ({ amountCents: cents(reais), occurredOn: T0, note: null, accountId });
    const k = newOperationKey();
    const a = await ana.addGoalMovement(k, gid, 'aporte', move('aporte', wallet.id));
    expect(a.movement).toMatchObject({ kind: 'aporte', accountId: wallet.id, version: 1 });
    expect(a.goal.savedCents).toBe(101000);
    expect(await ana.addGoalMovement(k, gid, 'aporte', move('aporte', wallet.id))).toEqual(a);
    expect(await code(ana.addGoalMovement(k, gid, 'aporte', move('aporte', principal)))).toEqual(['chave_reutilizada', null]);
    const r = await ana.addGoalMovement(newOperationKey(), gid, 'resgate', move('resgate', principal, 5));
    expect(r.movement!.accountId).toBe(principal);
    for (const kind of ['rendimento', 'valorizacao', 'desvalorizacao'] as const) {
      expect(await code(ana.addGoalMovement(newOperationKey(), gid, kind, move(kind, principal)))).toEqual(['campo_nao_se_aplica', null]);
    }
    const spare = await create('Reserva do mês');
    const archived = await ana.setAccountStatus(newOperationKey(), spare.id, spare.version, 'arquivada');
    expect(await code(ana.addGoalMovement(newOperationKey(), gid, 'aporte', move('aporte', archived.id)))).toEqual(['conta_invalida', null]);
    expect(await code(ana.addGoalMovement(newOperationKey(), gid, 'aporte', move('aporte', '00000000-0000-0000-0000-000000000001')))).toEqual(['conta_invalida', null]);
    // Alterar: trocar, tirar a conta (nulo) e manter a que o movimento já tem, mesmo arquivada.
    const swapped = await ana.updateGoalMovement(newOperationKey(), a.movement!.id, 1, move('aporte', principal));
    expect(swapped.movement).toMatchObject({ accountId: principal, version: 2 });
    // Cliente antigo corrigindo o valor (por nome, sem p_account_id): a conta do movimento é mantida, e não apagada.
    const oldUpdate = await clientFor(ANA, T0).rpc('update_goal_movement', {
      p_idempotency_key: newOperationKey(),
      p_movement_id: a.movement!.id,
      p_expected_version: 2,
      p_amount_cents: 1100,
      p_occurred_on: T0,
      p_note: null,
    });
    expect(oldUpdate.error).toBeNull();
    expect((oldUpdate.data as { movement: { account_id: string | null; version: number; amount_cents: number } }).movement).toMatchObject({ account_id: principal, version: 3, amount_cents: 1100 });
    // O repositório novo, sem accountId no pedido, também mantém; com null informado, tira.
    const keptByRepo = await ana.updateGoalMovement(newOperationKey(), a.movement!.id, 3, { amountCents: cents(10), occurredOn: T0, note: null });
    expect(keptByRepo.movement).toMatchObject({ accountId: principal, version: 4 });
    const cleared = await ana.updateGoalMovement(newOperationKey(), a.movement!.id, 4, move('aporte', null));
    expect(cleared.movement).toMatchObject({ accountId: null, version: 5 });
    expect(await code(ana.updateGoalMovement(newOperationKey(), a.movement!.id, 5, move('aporte', archived.id)))).toEqual(['conta_invalida', null]);
    const listed = await ana.listGoalMovements(gid);
    expect(listed.find((m) => m.id === r.movement!.id)!.accountId).toBe(principal);
    expect(listed.find((m) => m.id === a.movement!.id)!.accountId).toBeNull();
    expect(listed.find((m) => m.kind === 'saldo_inicial')!.accountId).toBeNull();
    // Cliente antigo (anterior à 0010): chamada por nome, sem p_account_id, com o hash de antes.
    const old = await clientFor(ANA, T0).rpc('add_goal_movement', {
      p_idempotency_key: newOperationKey(),
      p_goal_id: gid,
      p_kind: 'aporte',
      p_amount_cents: 700,
      p_occurred_on: T0,
      p_note: null,
    });
    expect(old.error).toBeNull();
    expect((old.data as { movement: { account_id: string | null } }).movement.account_id).toBeNull();
    // A conta com movimento de meta vivo não se exclui.
    const used = await create('Só para meta');
    await ana.addGoalMovement(newOperationKey(), gid, 'aporte', move('aporte', used.id));
    expect(await code(ana.deleteAccount(newOperationKey(), used.id, used.version))).toEqual(['conta_com_lancamentos', null]);
    // Só informativo: nenhum gasto, e os totais de outubro são os de antes.
    expect(summarizeMonth(await ana.listRecords(ctx, OCT), ctx, OCT)).toEqual(before);
    expect((await ana.listRecords(ctx, OCT)).some((x) => x.description === 'Viagem')).toBe(false);
  });

  it('limite de 10 contas ativas; arquivar libera uma vaga; a última ativa nunca se arquiva', async () => {
    let active = (await ana.listAccounts(ctx)).filter((a) => a.status === 'ativa');
    for (let i = 0; active.length < 10; i++) {
      await create(`Extra ${i}`);
      active = (await ana.listAccounts(ctx)).filter((a) => a.status === 'ativa');
    }
    expect(await code(create('Extra demais'))).toEqual(['limite_de_contas', null]);
    const extra = active.find((a) => a.name.startsWith('Extra'))!;
    const archived = await ana.setAccountStatus(newOperationKey(), extra.id, extra.version, 'arquivada');
    await create('Cabe agora');
    expect(await code(ana.setAccountStatus(newOperationKey(), extra.id, archived.version, 'ativa'))).toEqual(['limite_de_contas', null]);
    // Mesma situação: sem mudança.
    expect((await ana.setAccountStatus(newOperationKey(), extra.id, archived.version, 'arquivada')).version).toBe(archived.version);
    // Limpeza: exclui as extras (sem lançamentos).
    for (const a of (await ana.listAccounts(ctx)).filter((x) => /^(Extra|Cabe|Reserva do mês)/.test(x.name))) await ana.deleteAccount(newOperationKey(), a.id, a.version);
    const left = (await ana.listAccounts(ctx)).filter((a) => a.status === 'ativa');
    expect(left.map((a) => a.name).sort()).toEqual(['Carteira', (await ana.listAccounts(ctx)).find((a) => a.id === principal)!.name, 'Só para meta'].sort());
    // Arquivar tudo menos a principal; a última ativa (a principal) nunca se arquiva.
    for (const a of left.filter((x) => x.id !== principal)) await ana.setAccountStatus(newOperationKey(), a.id, a.version, 'arquivada');
    const only = (await ana.getSpace())!.accounts;
    expect(only.map((a) => a.id)).toEqual([principal]);
    expect(await code(ana.setAccountStatus(newOperationKey(), principal, only[0]!.version, 'arquivada'))).toEqual(['ultima_conta_ativa', null]);
  });

  it('escrita direta: sem inserir, excluir, renomear ou mudar outra coluna; a pessoa de fora não renomeia nem lê', async () => {
    const db = clientFor(ANA, T0);
    const ins = await db.from('financial_accounts').insert({ context_id: ctx, name: 'Direta', created_by: ANA });
    expect(ins.error?.code).toBe('42501');
    const del = await db.from('financial_accounts').delete().eq('id', principal);
    expect(del.error?.code).toBe('42501');
    // Desde a 0019, nem o nome (a renomeação direta do app publicado antes da 0010 saiu).
    for (const patch of [{ name: 'Direto' }, { status: 'arquivada' }, { is_default: false }, { kind: 'outra' }, { version: 99 }, { deleted_at: new Date().toISOString() }]) {
      const upd = await db.from('financial_accounts').update(patch).eq('id', principal);
      expect(upd.error?.code, JSON.stringify(patch)).toBe('42501');
    }
    const outsider = clientFor(BRUNO, T0);
    const rename = await outsider.from('financial_accounts').update({ name: 'Invasão' }, { count: 'exact' }).eq('id', principal);
    expect(rename.error?.code).toBe('42501');
    expect((await outsider.from('financial_accounts').select('id').eq('id', principal)).data).toEqual([]);
    const anon = await clientFor(null).from('financial_accounts').select('id');
    expect(anon.error?.code).toBe('42501');
    const call = await clientFor(null).rpc('create_account', { p_idempotency_key: newOperationKey(), p_context_id: ctx, p_name: 'Anônima', p_kind: 'banco' });
    expect(call.error?.code).toBe('42501');
  });
});

describe('conversor das contas de origem', () => {
  // Sem rede: os argumentos de cada função, a leitura das linhas, a recusa de linha incoerente e os códigos de erro novos.
  const calls: [string, Record<string, unknown>][] = [];
  const row = { id: 'a1', context_id: 'ctx', name: 'Carteira', currency: 'BRL', status: 'ativa', initial_balance_cents: null, kind: 'dinheiro', is_default: false, version: 1 };
  const expected = { id: 'a1', contextId: 'ctx', name: 'Carteira', currency: 'BRL', initialBalanceCents: null, kind: 'dinheiro', status: 'ativa', isDefault: false, version: 1 };
  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'is', 'in', 'order', 'range', 'maybeSingle', 'update']) q[m] = () => q;
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table] ?? null, error: null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));

  it('argumentos das cinco funções e leitura da conta', async () => {
    calls.length = 0;
    const repo = fake({
      create_account: row,
      update_account: { ...row, version: 2 },
      set_default_account: { ...row, is_default: true, version: 2 },
      set_account_status: { ...row, status: 'arquivada', version: 2 },
      delete_account: { ...row, status: 'arquivada', version: 2, deleted_at: 'x', deleted_by: 'p1' },
    }, { financial_accounts: [row, { ...row, id: 'a2', name: 'Antiga', status: 'arquivada' }] });
    expect(await repo.createAccount('chave-0001', 'ctx', { name: 'Carteira', kind: 'dinheiro' })).toEqual(expected);
    expect(await repo.updateAccount('chave-0002', 'a1', 1, { name: 'Dinheiro', kind: 'outra' })).toEqual({ ...expected, version: 2 });
    expect(await repo.setDefaultAccount('chave-0003', 'a1', 1)).toEqual({ ...expected, isDefault: true, version: 2 });
    expect(await repo.setAccountStatus('chave-0004', 'a1', 1, 'arquivada')).toEqual({ ...expected, status: 'arquivada', version: 2 });
    expect((await repo.deleteAccount('chave-0005', 'a1', 1)).status).toBe('arquivada');
    await repo.setAccountStatus('chave-0006', 'a1', 2, 'arquivada', 'a2');
    expect(calls).toEqual([
      ['create_account', { p_idempotency_key: 'chave-0001', p_context_id: 'ctx', p_name: 'Carteira', p_kind: 'dinheiro' }],
      ['update_account', { p_idempotency_key: 'chave-0002', p_account_id: 'a1', p_expected_version: 1, p_name: 'Dinheiro', p_kind: 'outra' }],
      ['set_default_account', { p_idempotency_key: 'chave-0003', p_account_id: 'a1', p_expected_version: 1 }],
      ['set_account_status', { p_idempotency_key: 'chave-0004', p_account_id: 'a1', p_expected_version: 1, p_status: 'arquivada', p_new_default_id: null }],
      ['delete_account', { p_idempotency_key: 'chave-0005', p_account_id: 'a1', p_expected_version: 1 }],
      ['set_account_status', { p_idempotency_key: 'chave-0006', p_account_id: 'a1', p_expected_version: 2, p_status: 'arquivada', p_new_default_id: 'a2' }],
    ]);
    expect((await repo.listAccounts('ctx')).map((a) => a.name)).toEqual(['Carteira', 'Antiga']);
    // bigint como texto no saldo inicial.
    expect((await fake({ create_account: { ...row, initial_balance_cents: '1500' } }).createAccount('chave-0007', 'ctx', { name: 'Carteira', kind: 'dinheiro' })).initialBalanceCents).toBe(1500);
  });

  it('linha incoerente é recusada e a movimentação com conta só vale em aporte e resgate', async () => {
    for (const bad of [{ ...row, kind: 'poupanca' }, { ...row, status: 'excluida' }, { ...row, name: '' }, { ...row, name: 'x'.repeat(41) }, { ...row, version: 0 }, { ...row, is_default: true, status: 'arquivada' }]) {
      expect(await failure(fake({ create_account: bad }).createAccount('chave-0008', 'ctx', { name: 'Carteira', kind: 'dinheiro' }))).toEqual(['desconhecido', 'conta_inconsistente', null]);
    }
    expect(await failure(fake({}).createAccount('chave-0009', 'ctx', { name: 'Carteira', kind: 'dinheiro' }))).toEqual(['desconhecido', 'desconhecido', null]);
    const goal = {
      id: 'g1', context_id: 'ctx', goal_type: 'objetivo', name: 'Viagem', target_cents: 500000, target_month: null, planned_monthly_cents: null,
      essential_base_cents: null, essential_months: null, essential_base_source: null, status: 'ativa', created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b',
      saved_cents: 1000, initial_cents: 0, deposits_cents: 1000, withdrawals_cents: 0, income_cents: 0, appreciation_cents: 0, depreciation_cents: 0, last_movement_on: '2036-10-07',
    };
    const movement = { id: 'm1', goal_id: 'g1', context_id: 'ctx', kind: 'aporte', amount_cents: 1000, occurred_on: '2036-10-07', note: null, account_id: 'a1', created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b' };
    expect((await fake({ add_goal_movement: { goal, movement } }).addGoalMovement('chave-0010', 'g1', 'aporte', { amountCents: 1000, occurredOn: '2036-10-07', note: null, accountId: 'a1' })).movement!.accountId).toBe('a1');
    expect((await fake({ add_goal_movement: { goal, movement: { ...movement, account_id: undefined } } }).addGoalMovement('chave-0011', 'g1', 'aporte', { amountCents: 1000, occurredOn: '2036-10-07', note: null })).movement!.accountId).toBeNull();
    expect(await failure(fake({ add_goal_movement: { goal, movement: { ...movement, kind: 'rendimento' } } }).addGoalMovement('chave-0012', 'g1', 'rendimento', { amountCents: 1000, occurredOn: '2036-10-07', note: null }))).toEqual(['desconhecido', 'movimento_inconsistente', null]);
  });

  it('listAccounts devolve as ativas antes das arquivadas, a principal no topo, qualquer que seja a ordem que o banco entregue', async () => {
    const mk = (id: string, status: string, isDefault = false) => ({ ...row, id, name: id, status, is_default: isDefault });
    const rows = [mk('arq1', 'arquivada'), mk('ativa2', 'ativa'), mk('arq2', 'arquivada'), mk('principal', 'ativa', true), mk('ativa3', 'ativa')];
    const listed = await fake({}, { financial_accounts: rows }).listAccounts('ctx');
    expect(listed.map((a) => a.id)).toEqual(['principal', 'ativa2', 'ativa3', 'arq1', 'arq2']);
  });

  it('a conta de aporte vai só quando informada; em alterar, nula tira a conta e ausente não manda nada (o banco mantém a conta)', async () => {
    calls.length = 0;
    const goal = { id: 'g1', context_id: 'ctx', goal_type: 'objetivo', name: 'Viagem', target_cents: 500000, target_month: null, planned_monthly_cents: null, essential_base_cents: null, essential_months: null, essential_base_source: null, status: 'ativa', created_by: 'p1', version: 1, created_at: 'a', updated_at: 'b', saved_cents: 0, initial_cents: 0, deposits_cents: 0, withdrawals_cents: 0, income_cents: 0, appreciation_cents: 0, depreciation_cents: 0, last_movement_on: null };
    const repo = fake({ add_goal_movement: { goal, movement: null }, update_goal_movement: { goal, movement: null } });
    const base = { amountCents: 1000, occurredOn: '2036-10-07', note: null };
    await repo.addGoalMovement('chave-0020', 'g1', 'aporte', base);
    await repo.addGoalMovement('chave-0021', 'g1', 'aporte', { ...base, accountId: null });
    await repo.addGoalMovement('chave-0022', 'g1', 'aporte', { ...base, accountId: 'a1' });
    await repo.updateGoalMovement('chave-0023', 'm1', 1, base);
    await repo.updateGoalMovement('chave-0024', 'm1', 1, { ...base, accountId: null });
    await repo.updateGoalMovement('chave-0025', 'm1', 1, { ...base, accountId: 'a1' });
    expect(calls.map(([, args]) => ('p_account_id' in args ? args.p_account_id : 'ausente'))).toEqual(['ausente', 'ausente', 'a1', 'ausente', null, 'a1']);
  });

  it('códigos de erro novos voltam com o próprio nome, sem detalhe além de versao_atual', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of ['tipo_da_conta_invalido', 'nome_da_conta_repetido', 'limite_de_contas', 'conta_principal', 'ultima_conta_ativa', 'conta_com_lancamentos', 'conta_arquivada', 'nome_da_conta_invalido', 'conta_invalida'] as const) {
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
          expect(await failure(repo.createAccount('chave-4001', 'ctx', { name: 'X', kind: 'banco' }))).toEqual([code, code, null]);
          expect(await failure(repo.setAccountStatus('chave-4002', 'a1', 1, 'arquivada'))).toEqual([code, code, null]);
          expect(await failure(repo.deleteAccount('chave-4003', 'a1', 1))).toEqual([code, code, null]);
        }
      }
      const stale = fake({}, {}, { message: 'versao_desatualizada', code: 'PT409', details: 'versao_atual=7' });
      expect(await failure(stale.updateAccount('chave-4004', 'a1', 1, { name: 'X', kind: 'banco' }))).toEqual(['versao_desatualizada', 'versao_desatualizada', 'versao_atual=7']);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});

describe('API real: buscar em Movimentações (Ciclo H1, D-045)', () => {
  // Ana, em 07/10/2037, num período em que nenhum bloco anterior gravou nada. Bruno é a pessoa de fora. Gastos, contas, cartão e
  // pessoas FICTÍCIOS. A busca só lê: o teste confere que nenhuma requisição de escrita sai nas buscas.
  const T0 = '2037-10-07';
  const YEAR: RecordSearchFilter = { from: '2037-01-01', to: '2037-12-31', kind: null, category: null, accountId: null, minCents: null, maxCents: null, terms: [] };
  const methods: string[] = [];
  const spy: typeof fetch = async (input, init) => {
    methods.push((init?.method ?? 'GET').toUpperCase());
    return fetch(input, init);
  };
  const ana = repoFor(ANA, T0);
  const bruno = repoFor(BRUNO, T0);
  const reader = new SupabaseRepository(clientFor(ANA, T0, spy), { id: ANA });
  let ctx = '';
  let principal = '';
  let wallet = '';
  let card: Card;

  const params = (over: Partial<SearchParams> = {}): SearchParams => ({ ...DEFAULT_SEARCH, ...over });
  const record = (kind: RecordKind, description: string, reais: number, occurredOn: IsoDate, category: string | null, accountId = principal) =>
    ana.createRecord(newOperationKey(), ctx, kind, { accountId, amountCents: cents(reais), occurredOn, description, category });
  const allOf2037 = async () => {
    const rows: FinancialRecord[] = [];
    for (let m = 1; m <= 12; m++) rows.push(...(await ana.listRecords(ctx, `2037-${String(m).padStart(2, '0')}`)));
    return rows;
  };
  const line = (r: FinancialRecord) => `${r.occurredOn} ${r.description} ${r.amountCents}`;

  beforeAll(async () => {
    const space = (await ana.getSpace())!;
    ctx = space.personalContextId;
    principal = space.accounts[0]!.id;
    wallet = (await ana.createAccount(newOperationKey(), ctx, { name: 'Carteira da busca', kind: 'dinheiro' })).id;
    await record('despesa', 'Conta de luz', 140, '2037-08-10', 'Moradia');
    await record('despesa', 'Conta de LUZ', 150, '2037-09-10', 'Moradia');
    await record('despesa', 'Luz da casa (Enel)', 170.5, '2037-10-05', 'Moradia');
    await record('despesa', 'Farmácia', 45.9, '2037-09-12', 'Saúde');
    await record('despesa', 'Café', 8, '2037-10-02', null);
    await record('despesa', 'Padaria', 12, '2037-10-03', 'Mercado', wallet);
    await record('receita', 'Salário', 6000, '2037-10-01', 'Salário');
    await record('receita', 'Freela de luz', 300, '2037-09-20', 'Renda extra');
    // Uma conta a pagar paga: o gasto do pagamento entra na busca.
    const bill = (await ana.createCommitment(newOperationKey(), ctx, { description: 'Internet da busca', amountCents: cents(99), dueOn: '2037-10-04', category: 'Moradia' })).commitment;
    await ana.payCommitment(newOperationKey(), bill.id, bill.version, { accountId: principal, amountCents: cents(99), paidOn: '2037-10-04', category: 'Moradia' });
    // Um cartão com duas compras; a fatura de outubro (fechada em 03/10) é paga em 06/10.
    card = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão da busca', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null })).card;
    await ana.addCardPurchase(newOperationKey(), card.id, { description: 'Tênis de corrida', category: 'Lazer', purchasedOn: '2037-09-20', totalCents: 60000, installments: 3 });
    await ana.addCardPurchase(newOperationKey(), card.id, { description: 'Livro de luz', category: 'Educação', purchasedOn: '2037-08-02', totalCents: 5000, installments: 1 });
    const october = (await ana.listInvoiceItems(card.id)).find((i) => i.month === '2037-10')!;
    await ana.payInvoice(newOperationKey(), card.id, '2037-10', october.commitmentVersion!, october.totalCents, '2037-10-06', principal);
  });

  it('a busca do banco é a regra do core: cada filtro devolve o mesmo que recordMatchesFilter sobre os registros do ano, na mesma ordem', async () => {
    const universe = await allOf2037();
    expect(universe.length).toBe(10);
    const filters: RecordSearchFilter[] = [
      YEAR,
      { ...YEAR, kind: 'despesa' },
      { ...YEAR, kind: 'receita' },
      { ...YEAR, category: 'Moradia' },
      { ...YEAR, category: NO_CATEGORY_LABEL },
      { ...YEAR, accountId: wallet },
      { ...YEAR, accountId: principal, kind: 'despesa' },
      { ...YEAR, minCents: cents(100), maxCents: cents(200) },
      { ...YEAR, minCents: cents(170.5), maxCents: cents(170.5) },
      { ...YEAR, from: '2037-09-10', to: '2037-10-02' },
      { ...YEAR, from: '2037-10-05', to: null },
      { ...YEAR, to: '2037-08-10' },
      { ...YEAR, kind: 'despesa', category: 'Saúde', minCents: 1, maxCents: cents(50) },
      // Texto: o filtro mais largo do banco (ILIKE com _ nas letras que podem ter acento) é o mesmo do core, com e sem acento.
      { ...YEAR, terms: searchTerms('farmacia') },
      { ...YEAR, terms: searchTerms('FARMÁCIA') },
      { ...YEAR, terms: searchTerms('cafe') },
      { ...YEAR, terms: searchTerms('salario') },
      { ...YEAR, terms: searchTerms('luz') },
      { ...YEAR, terms: searchTerms('luz conta'), kind: 'despesa' },
      { ...YEAR, terms: searchTerms('de   casa') },
      { ...YEAR, terms: searchTerms('50%') },
      { ...YEAR, terms: searchTerms('a_b') },
      { ...YEAR, terms: searchTerms('l\\z') },
    ];
    for (const filter of filters) {
      const page = await reader.searchRecords(ctx, filter);
      const expected = universe.filter((r) => recordMatchesFilter(r, filter)).sort(compareNewestRecord);
      expect(page.items.map(line), JSON.stringify(filter)).toEqual(expected.map(line));
      expect(page.truncated).toBe(false);
    }
    // Exportar meus dados (D-047): o limite passado pela exportação corta no banco real e avisa que havia mais.
    const two = await reader.searchRecords(ctx, YEAR, 2);
    expect(two.items.map(line)).toEqual([...universe].sort(compareNewestRecord).slice(0, 2).map(line));
    expect(two.truncated).toBe(true);
    const wide = await reader.searchRecords(ctx, YEAR, 20_000);
    expect([wide.items.length, wide.truncated]).toEqual([universe.length, false]);
    expect((await reader.searchCardPurchases(ctx, YEAR, 1)).truncated).toBe(true);
    // O texto já vem filtrado do banco: "farmacia" (sem acento) acha "Farmácia", e a conferência exata do aparelho confirma.
    const farmacia = await reader.searchRecords(ctx, { ...YEAR, terms: searchTerms('farmacia') });
    expect(farmacia.items.map((r) => r.description)).toEqual(['Farmácia']);
    expect((await reader.searchRecords(ctx, { ...YEAR, terms: searchTerms('CAFE') })).items.map((r) => r.description)).toEqual(['Café']);
    expect((await reader.searchRecords(ctx, { ...YEAR, terms: searchTerms('%') })).items).toEqual([]);
    expect((await reader.searchRecords(ctx, { ...YEAR, terms: searchTerms('_') })).items).toEqual([]);
    // Datas incluem os dois limites; o filtro com valor exato acha o gasto de R$ 170,50.
    expect((await reader.searchRecords(ctx, { ...YEAR, minCents: cents(170.5), maxCents: cents(170.5) })).items.map((r) => r.description)).toEqual(['Luz da casa (Enel)']);
    expect((await reader.searchRecords(ctx, { ...YEAR, from: '2037-10-05', to: '2037-10-05' })).items.map((r) => r.description)).toEqual(['Luz da casa (Enel)']);
  });

  it('"quanto paguei de luz?": o texto vai ao banco como filtro mais largo, o aparelho confere sem acento nem maiúsculas, e a soma sai do core', async () => {
    const page = await reader.searchRecords(ctx, searchFilterOf(params({ text: 'LUZ', kind: 'despesa', period: 'ano' }), T0));
    expect(page.items.every((r) => /l.z/i.test(r.description))).toBe(true);
    expect(page.items.some((r) => r.description === 'Farmácia')).toBe(false);
    const luz = searchResultRecords(page.items, params({ text: 'LUZ', kind: 'despesa', period: 'ano' }), T0);
    expect(luz.map(line)).toEqual(['2037-10-05 Luz da casa (Enel) 17050', '2037-09-10 Conta de LUZ 15000', '2037-08-10 Conta de luz 14000']);
    const s = summarizeSearch(luz);
    expect(s.paid).toEqual({ count: 3, cents: 46050, months: 3 });
    expect(s.averagePaidCents).toBe(15350);
    // Farmácia com acento achada sem acento (e com acento, e em maiúsculas), pelo filtro do banco e pela conferência do aparelho.
    for (const text of ['farmacia', 'farmácia', 'FARMACIA', 'Farmácia']) {
      const p = params({ text, kind: 'despesa', period: 'ano' });
      const found = await reader.searchRecords(ctx, searchFilterOf(p, T0));
      expect(searchResultRecords(found.items, p, T0).map((r) => r.description), text).toEqual(['Farmácia']);
    }
    // O recebimento "Freela de luz" não entra na busca de gastos.
    expect(luz.some((r) => r.kind === 'receita')).toBe(false);
  });

  it('pagamento de conta e de fatura aparecem como gastos; a fatura é um gasto só, sem abrir as compras', async () => {
    const page = await reader.searchRecords(ctx, { ...YEAR, kind: 'despesa' });
    const bill = page.items.find((r) => r.description === 'Internet da busca')!;
    expect(bill.commitmentId).not.toBeNull();
    const invoice = page.items.filter((r) => r.invoice !== null);
    expect(invoice).toHaveLength(1);
    expect(invoice[0]!.invoice).toEqual({ cardId: card.id, month: '2037-10' });
    expect(invoice[0]!.description).toBe('Fatura Cartão da busca (outubro)');
    expect(invoice[0]!.amountCents).toBe(20000);
    expect(page.items.some((r) => /tênis|livro/i.test(r.description))).toBe(false);
  });

  it('compras no cartão: uma linha por compra, valor total, parcelas e data da compra; fora dos gastos', async () => {
    const page = await reader.searchCardPurchases(ctx, YEAR);
    expect(page.truncated).toBe(false);
    expect(page.items.map((e) => [e.purchasedOn, e.description, e.amountCents, e.installments])).toEqual([
      ['2037-09-20', 'Tênis de corrida', 60000, 3],
      ['2037-08-02', 'Livro de luz', 5000, 1],
    ]);
    const expected = page.items.filter((e) => purchaseMatchesFilter(e, YEAR)).sort(compareNewestPurchase);
    expect(page.items.map((e) => e.id)).toEqual(expected.map((e) => e.id));
    expect(summarizePurchases(page.items)).toEqual({ count: 2, totalCents: 65000 });
    // Categoria, valor total e texto.
    expect((await reader.searchCardPurchases(ctx, { ...YEAR, category: 'Lazer' })).items.map((e) => e.description)).toEqual(['Tênis de corrida']);
    expect((await reader.searchCardPurchases(ctx, { ...YEAR, minCents: 50000 })).items.map((e) => e.description)).toEqual(['Tênis de corrida']);
    expect((await reader.searchCardPurchases(ctx, { ...YEAR, from: '2037-09-01' })).items.map((e) => e.description)).toEqual(['Tênis de corrida']);
    expect(searchResultPurchases(page.items, params({ text: 'LUZ', period: 'tudo' }), T0).map((e) => e.description)).toEqual(['Livro de luz']);
    // O texto também vai ao banco nas compras: "tenis" (sem acento) acha "Tênis de corrida" e "luz" só o livro.
    expect((await reader.searchCardPurchases(ctx, { ...YEAR, terms: searchTerms('tenis') })).items.map((e) => e.description)).toEqual(['Tênis de corrida']);
    expect((await reader.searchCardPurchases(ctx, { ...YEAR, terms: searchTerms('LUZ') })).items.map((e) => e.description)).toEqual(['Livro de luz']);
    // A soma de Pago do mês é a de sempre: a compra no cartão não entra.
    const october = summarizeMonth(await ana.listRecords(ctx, '2037-10'), ctx, '2037-10');
    expect(october.composition.paid.map((r) => r.description)).not.toContain('Tênis de corrida');
  });

  it('recebimento ou conta de origem no filtro: nenhuma compra no cartão (e nem pergunta ao banco)', async () => {
    const before = methods.length;
    expect(await reader.searchCardPurchases(ctx, { ...YEAR, kind: 'receita' })).toEqual({ items: [], truncated: false });
    expect(await reader.searchCardPurchases(ctx, { ...YEAR, accountId: principal })).toEqual({ items: [], truncated: false });
    expect(methods.length).toBe(before);
  });

  it('só lê: nenhuma escrita sai nas buscas, e o app não deixa rastro no banco', async () => {
    const operations = async () => (await clientFor(ANA, T0).from('record_operations').select('idempotency_key', { count: 'exact', head: true })).count;
    const operationsBefore = await operations();
    expect(operationsBefore).toBeGreaterThan(0);
    const before = methods.length;
    await reader.searchRecords(ctx, YEAR);
    await reader.searchCardPurchases(ctx, YEAR);
    const after = methods.slice(before);
    expect(after.length).toBeGreaterThan(1);
    expect(after.every((m) => m === 'GET')).toBe(true);
    expect(await operations()).toBe(operationsBefore);
  });

  it('a pessoa de fora não lê nada deste contexto', async () => {
    expect(await bruno.searchRecords(ctx, YEAR)).toEqual({ items: [], truncated: false });
    expect(await bruno.searchCardPurchases(ctx, YEAR)).toEqual({ items: [], truncated: false });
  });

  it('registro excluído sai da busca', async () => {
    const gone = await record('despesa', 'Registro que será excluído', 5, '2037-10-06', null);
    expect((await reader.searchRecords(ctx, { ...YEAR, from: '2037-10-06', to: '2037-10-06' })).items.map((r) => r.id)).toContain(gone.id);
    await ana.deleteRecord(newOperationKey(), gone.id, gone.version);
    expect((await reader.searchRecords(ctx, { ...YEAR, from: '2037-10-06', to: '2037-10-06' })).items.map((r) => r.id)).not.toContain(gone.id);
  });
});

describe('conversor da busca em Movimentações', () => {
  // Sem rede: os filtros que chegam ao PostgREST, as páginas de 500 até o limite de 1.000 e o aviso de que havia mais.
  const filter: RecordSearchFilter = { from: '2026-01-01', to: '2026-12-31', kind: 'despesa', category: 'Moradia', accountId: 'a1', minCents: 100, maxCents: 90000, terms: [] };
  const none: RecordSearchFilter = { from: null, to: null, kind: null, category: null, accountId: null, minCents: null, maxCents: null, terms: [] };
  const recordRow = (i: number) => ({
    id: `r${String(i).padStart(5, '0')}`,
    context_id: 'ctx',
    account_id: 'a1',
    kind: 'despesa',
    status: 'realizado',
    amount_cents: 1000,
    currency: 'BRL',
    occurred_on: '2026-10-05',
    description: 'Luz',
    category: null,
    commitment_id: null,
    card_id: null,
    invoice_month: null,
    receipt_key: null,
    created_by: 'p1',
    version: 1,
    created_at: '2026-10-05T10:00:00.000Z',
    updated_at: '2026-10-05T10:00:00.000Z',
  });
  const purchaseRow = (i: number) => ({
    id: `e${String(i).padStart(5, '0')}`,
    context_id: 'ctx',
    card_id: 'k1',
    kind: 'compra',
    description: 'Tênis',
    category: 'Lazer',
    charge_kind: null,
    purchased_on: '2026-10-05',
    amount_cents: 60000,
    installments: 3,
    invoice_month: '2026-11-01',
    source_month: null,
    payment_record_id: null,
    receipt_key: null,
    created_by: 'p1',
    version: 1,
    created_at: '2026-10-05T10:00:00.000Z',
    updated_at: '2026-10-05T10:00:00.000Z',
  });
  /** Banco de mentira: guarda a ordem das chamadas de filtro, de ordenação e de página, e devolve `total` linhas. */
  const fakeDb = (total: number, makeRow: (i: number) => unknown) => {
    const log: unknown[][] = [];
    const ranges: [number, number][] = [];
    const tables: string[] = [];
    const db = {
      from: (table: string) => {
        tables.push(table);
        const q: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'is', 'gte', 'lte', 'ilike', 'order']) q[m] = (...args: unknown[]) => (log.push([m, ...args]), q);
        q.range = (from: number, to: number) => {
          ranges.push([from, to]);
          const page = { data: Array.from({ length: Math.max(0, Math.min(total, to + 1) - from) }, (_, k) => makeRow(from + k)), error: null };
          return { then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(page).then(resolve, reject) };
        };
        return q;
      },
    };
    return { repo: new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' }), log, ranges, tables };
  };

  it('registros: todos os filtros vão ao banco, do mais recente ao mais antigo, e o texto vai como ILIKE por palavra', async () => {
    const { repo, log, tables } = fakeDb(3, recordRow);
    const page = await repo.searchRecords('ctx', { ...filter, terms: ['farmacia', '50%', 'a_b'] });
    expect(page.items).toHaveLength(3);
    expect(tables).toEqual(['financial_records']);
    expect(log).toEqual([
      ['select', '*'],
      ['eq', 'context_id', 'ctx'],
      ['gte', 'occurred_on', '2026-01-01'],
      ['lte', 'occurred_on', '2026-12-31'],
      ['eq', 'category', 'Moradia'],
      ['gte', 'amount_cents', 100],
      ['lte', 'amount_cents', 90000],
      ['ilike', 'description', '%f_rm____%'],
      ['ilike', 'description', '%50\\%%'],
      ['ilike', 'description', '%_\\_b%'],
      ['eq', 'kind', 'despesa'],
      ['eq', 'account_id', 'a1'],
      ['order', 'occurred_on', { ascending: false }],
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
    ]);
  });

  it('sem filtro só vai o contexto; "Sem categoria" pede a coluna nula', async () => {
    const a = fakeDb(1, recordRow);
    await a.repo.searchRecords('ctx', none);
    expect(a.log.filter(([m]) => m !== 'order')).toEqual([['select', '*'], ['eq', 'context_id', 'ctx']]);
    const b = fakeDb(1, recordRow);
    await b.repo.searchRecords('ctx', { ...none, category: NO_CATEGORY_LABEL });
    expect(b.log).toContainEqual(['is', 'category', null]);
    expect(b.log.some(([m, c]) => m === 'eq' && c === 'category')).toBe(false);
  });

  it('o limite de 1.000: páginas de 500, uma linha a mais para saber se havia mais', async () => {
    const big = fakeDb(1203, recordRow);
    const page = await big.repo.searchRecords('ctx', none);
    expect(big.ranges).toEqual([[0, 499], [500, 999], [1000, 1000]]);
    expect(page.items).toHaveLength(SEARCH_LIMIT);
    expect(page.truncated).toBe(true);
    expect(page.items[0]!.id).toBe('r00000');
    expect(page.items[SEARCH_LIMIT - 1]!.id).toBe('r00999');

    // Exatamente 1.000: sem aviso.
    const exact = fakeDb(1000, recordRow);
    const full = await exact.repo.searchRecords('ctx', none);
    expect(full.items).toHaveLength(1000);
    expect(full.truncated).toBe(false);
    expect(exact.ranges).toEqual([[0, 499], [500, 999], [1000, 1000]]);

    // Uma página parcial acaba na primeira chamada.
    const small = fakeDb(300, recordRow);
    expect((await small.repo.searchRecords('ctx', none)).truncated).toBe(false);
    expect(small.ranges).toEqual([[0, 499]]);
    const empty = fakeDb(0, recordRow);
    expect(await empty.repo.searchRecords('ctx', none)).toEqual({ items: [], truncated: false });
  });

  it('exportar meus dados (D-047): o limite da leitura é um parâmetro (20.000), com as mesmas páginas de 500 e a linha a mais', async () => {
    const many = fakeDb(1203, recordRow);
    const page = await many.repo.searchRecords('ctx', none, 20_000);
    expect(many.ranges).toEqual([[0, 499], [500, 999], [1000, 1499]]);
    expect(page.items).toHaveLength(1203);
    expect(page.truncated).toBe(false);
    const cut = fakeDb(1203, recordRow);
    const some = await cut.repo.searchRecords('ctx', none, 700);
    expect(cut.ranges).toEqual([[0, 499], [500, 700]]);
    expect(some.items).toHaveLength(700);
    expect(some.truncated).toBe(true);
    // Sem o parâmetro, a busca de Movimentações continua nas 1.000 mais recentes.
    expect((await fakeDb(1203, recordRow).repo.searchRecords('ctx', none)).items).toHaveLength(SEARCH_LIMIT);
    // Exatamente o limite: sem aviso; uma a mais: avisa. É o que a exportação usa para pedir um período menor.
    const exact = fakeDb(20_000, recordRow);
    const all = await exact.repo.searchRecords('ctx', none, 20_000);
    expect([all.items.length, all.truncated]).toEqual([20_000, false]);
    expect(exact.ranges.at(-1)).toEqual([20_000, 20_000]);
    const over = fakeDb(20_001, recordRow);
    const first = await over.repo.searchRecords('ctx', none, 20_000);
    expect([first.items.length, first.truncated]).toEqual([20_000, true]);
  });

  it('linhas repetidas entre as páginas (mesmo id) saem antes do corte, na ordem em que chegaram', async () => {
    // A leitura por posição pode repetir uma linha se algo mudar entre os pedidos: aqui a segunda página começa repetindo as ids 498 e 499.
    const total = 1100;
    const rowAt = (i: number) => recordRow(i < 500 ? i : i - 2);
    const dup = fakeDb(total, rowAt);
    const page = await dup.repo.searchRecords('ctx', none);
    const ids = page.items.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.slice(0, 3)).toEqual(['r00000', 'r00001', 'r00002']);
    expect(ids.slice(496, 503)).toEqual(['r00496', 'r00497', 'r00498', 'r00499', 'r00500', 'r00501', 'r00502']);
    expect(page.items).toHaveLength(SEARCH_LIMIT);
    expect(page.truncated).toBe(true);
    // Sem mais linhas além das repetidas: não avisa à toa.
    const exact = fakeDb(1002, rowAt);
    const full = await exact.repo.searchRecords('ctx', none);
    expect(full.items).toHaveLength(1000);
    expect(full.truncated).toBe(false);
  });

  it('compras: só kind compra, pela data da compra; recebimento e conta de origem nem consultam', async () => {
    const { repo, log, tables } = fakeDb(2, purchaseRow);
    const page = await repo.searchCardPurchases('ctx', { ...filter, accountId: null });
    expect(tables).toEqual(['card_entry_items']);
    expect(page.items.map((e) => [e.purchasedOn, e.amountCents, e.installments, e.invoiceMonth])).toEqual([
      ['2026-10-05', 60000, 3, '2026-11'],
      ['2026-10-05', 60000, 3, '2026-11'],
    ]);
    expect(log).toEqual([
      ['select', '*'],
      ['eq', 'context_id', 'ctx'],
      ['eq', 'kind', 'compra'],
      ['gte', 'purchased_on', '2026-01-01'],
      ['lte', 'purchased_on', '2026-12-31'],
      ['eq', 'category', 'Moradia'],
      ['gte', 'amount_cents', 100],
      ['lte', 'amount_cents', 90000],
      ['order', 'purchased_on', { ascending: false }],
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
    ]);
    const skipped = fakeDb(2, purchaseRow);
    expect(await skipped.repo.searchCardPurchases('ctx', { ...none, kind: 'receita' })).toEqual({ items: [], truncated: false });
    expect(await skipped.repo.searchCardPurchases('ctx', { ...none, accountId: 'a1' })).toEqual({ items: [], truncated: false });
    expect(skipped.tables).toEqual([]);
    const big = fakeDb(1100, purchaseRow);
    const many = await big.repo.searchCardPurchases('ctx', none);
    expect(many.items).toHaveLength(SEARCH_LIMIT);
    expect(many.truncated).toBe(true);
  });

  it('linha incoerente é recusada, e um erro do banco vira o erro de sempre', async () => {
    const bad = fakeDb(1, (i) => ({ ...recordRow(i), card_id: 'k1' }));
    expect(await bad.repo.searchRecords('ctx', none).then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message] : String(e)))).toEqual(['desconhecido', 'fatura_inconsistente']);
    const badPurchase = fakeDb(1, (i) => ({ ...purchaseRow(i), installments: 0 }));
    expect(await badPurchase.repo.searchCardPurchases('ctx', none).then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message] : String(e)))).toEqual(['desconhecido', 'lancamento_inconsistente']);
    const failing = {
      from: () => {
        const q: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'is', 'gte', 'lte', 'ilike', 'order']) q[m] = () => q;
        q.range = () => Promise.resolve({ data: null, error: { message: 'Failed to fetch' } });
        return q;
      },
    };
    const repo = new SupabaseRepository(failing as unknown as SupabaseClient, { id: 'p1' });
    expect(await repo.searchRecords('ctx', none).then(() => null, (e: unknown) => (e instanceof RepoError ? e.code : String(e)))).toBe('rede');
  });
});

describe('API real: assinaturas (Ciclo H2, D-046)', () => {
  // Ana, treze anos depois (hoje 07/10/2037), num período em que nenhum bloco anterior gravou nada; este é o último bloco da
  // sequência. Bruno é a pessoa de fora. Gastos fixos FICTÍCIOS. A marca nunca muda Recebido, Pago, Diferença nem Ainda a pagar.
  const T0 = '2037-10-07';
  const ana = repoFor(ANA, T0);
  const bruno = repoFor(BRUNO, T0);
  let ctx = '';
  const stream = { s: null as unknown as CommitmentSeries };
  const gym = { s: null as unknown as CommitmentSeries };
  const clube = { s: null as unknown as CommitmentSeries };
  const rent = { s: null as unknown as CommitmentSeries };
  const sofa = { s: null as unknown as CommitmentSeries };
  const ipva = { s: null as unknown as CommitmentSeries };

  const code = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)),
    );
  const monthly = (description: string, amountCents: number, firstDueMonth: IsoMonth = '2037-10', lastMonth: IsoMonth | null = null): SeriesInput => ({
    kind: 'mensal',
    nature: 'conta',
    description,
    category: 'Lazer',
    amountCents,
    amountMode: 'fixo',
    dueDay: 10,
    firstDueMonth,
    firstNumber: 1,
    installmentTotal: null,
    partsPerYear: null,
    lastMonth,
  });
  const mine = async (id: string) => (await ana.getSeries(id))!;
  const flags = (x: CommitmentSeries) => [x.subscription, x.subscriptionReviewedOn, x.version].map(String).join('|');
  /** O dia em que a série virou assinatura (subscription_since), como texto. */
  const since = (x: CommitmentSeries) => String(x.subscriptionSince);

  beforeAll(async () => {
    ctx = (await ana.getSpace())!.personalContextId;
  });

  it('a série nasce sem a marca e a visão devolve as três colunas', async () => {
    stream.s = (await ana.createSeries(newOperationKey(), ctx, monthly('Streaming', cents(39.9)))).series;
    gym.s = (await ana.createSeries(newOperationKey(), ctx, monthly('Academia', cents(99), '2037-11'))).series;
    clube.s = (await ana.createSeries(newOperationKey(), ctx, monthly('Clube', cents(45), '2037-09', '2037-09'))).series;
    rent.s = (await ana.createSeries(newOperationKey(), ctx, monthly('Aluguel', cents(2500)))).series;
    sofa.s = (
      await ana.createSeries(newOperationKey(), ctx, {
        ...monthly('Sofá', cents(200), '2037-11'),
        kind: 'parcelada',
        nature: 'compra_parcelada',
        installmentTotal: 10,
      })
    ).series;
    ipva.s = (await ana.createSeries(newOperationKey(), ctx, { ...monthly('IPVA', cents(2400), '2038-01'), kind: 'anual', partsPerYear: 1, amountMode: 'variavel' })).series;
    for (const x of [stream.s, gym.s, clube.s, rent.s, sofa.s, ipva.s]) expect([flags(x), since(x)]).toEqual(['false|null|1', 'null']);
    expect((await ana.listSeries(ctx)).every((x) => x.subscription === false && x.subscriptionReviewedOn === null && x.subscriptionSince === null)).toBe(true);
    expect(await bruno.listSeries(ctx)).toEqual([]);
  });

  it('marca com a versão, repete a mesma chave e recusa outro conteúdo com ela', async () => {
    const k = newOperationKey();
    const w = await ana.setSeriesSubscription(k, stream.s.id, 1, true);
    expect(w.changed).toBe(1);
    expect(flags(w.series)).toBe('true|null|2');
    // O dia da marca é o de hoje da pessoa (T0), não o do cadastro da série.
    expect(w.series.subscriptionSince).toBe(T0);
    expect(w.series.id).toBe(stream.s.id);
    expect(w.occurrences.length).toBeGreaterThan(0);
    stream.s = w.series;
    expect(await mine(stream.s.id)).toEqual(w.series);
    expect(await ana.findSeriesOperation(k)).toEqual({ action: 'marcar_assinatura', seriesId: stream.s.id });
    expect(await bruno.findSeriesOperation(k)).toBeNull();
    const replay = await ana.setSeriesSubscription(k, stream.s.id, 1, true);
    expect(replay.changed).toBe(0);
    expect(replay.series).toEqual(w.series);
    expect(await code(ana.setSeriesSubscription(k, stream.s.id, 1, false))).toEqual(['chave_reutilizada', null]);
    expect(await code(ana.setSeriesSubscription(k, stream.s.id, 2, true))).toEqual(['chave_reutilizada', null]);
    expect(await code(ana.markSubscriptionsReviewed(k, ctx))).toEqual(['chave_reutilizada', null]);
  });

  it('versão velha traz a atual; marcar o que já está marcado não muda nada; só gasto fixo mensal; fora da pessoa não existe', async () => {
    expect(await code(ana.setSeriesSubscription(newOperationKey(), stream.s.id, 1, true))).toEqual(['versao_desatualizada', 'versao_atual=2']);
    const same = await ana.setSeriesSubscription(newOperationKey(), stream.s.id, 2, true);
    expect(same.changed).toBe(0);
    expect(flags(same.series)).toBe('true|null|2');
    // Marcar de novo em outro dia não muda o dia da marca.
    const later = await repoFor(ANA, '2037-10-20').setSeriesSubscription(newOperationKey(), stream.s.id, 2, true);
    expect([later.changed, flags(later.series), since(later.series)]).toEqual([0, 'true|null|2', T0]);
    const nothing = await ana.setSeriesSubscription(newOperationKey(), rent.s.id, 1, false);
    expect(nothing.changed).toBe(0);
    expect([flags(nothing.series), since(nothing.series)]).toEqual(['false|null|1', 'null']);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), sofa.s.id, 1, true))).toEqual(['assinatura_so_gasto_fixo', null]);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), sofa.s.id, 1, false))).toEqual(['assinatura_so_gasto_fixo', null]);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), ipva.s.id, 1, true))).toEqual(['assinatura_so_gasto_fixo', null]);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), sofa.s.id, 9, true))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), stream.s.id, 2, null as never))).toEqual(['marca_invalida', null]);
    expect(await code(bruno.setSeriesSubscription(newOperationKey(), stream.s.id, 2, true))).toEqual(['nao_encontrado', null]);
    expect(await code(ana.setSeriesSubscription(newOperationKey(), randomUUID(), 1, true))).toEqual(['nao_encontrado', null]);
    // O app não traduz chave_invalida (a chave vem de newOperationKey, sempre válida): vira o erro genérico.
    expect(await code(ana.setSeriesSubscription('curta', stream.s.id, 2, true))).toEqual(['desconhecido', null]);
    // Nada disso mudou as séries.
    expect(flags(await mine(sofa.s.id))).toBe('false|null|1');
    expect(flags(await mine(ipva.s.id))).toBe('false|null|1');
    expect(flags(await mine(stream.s.id))).toBe('true|null|2');
    expect(since(await mine(stream.s.id))).toBe(T0);
  });

  it('um resultado incerto se reconcilia: a resposta se perde, a marca foi gravada e a mesma chave devolve a série', async () => {
    const flaky = new SupabaseRepository(clientFor(ANA, T0, lostResponse), { id: ANA });
    const k = newOperationKey();
    expect(await code(flaky.setSeriesSubscription(k, gym.s.id, 1, true))).toEqual(['rede', null]);
    expect(await ana.findSeriesOperation(k)).toEqual({ action: 'marcar_assinatura', seriesId: gym.s.id });
    expect(flags(await mine(gym.s.id))).toBe('true|null|2');
    const again = await ana.setSeriesSubscription(k, gym.s.id, 1, true);
    expect(again.changed).toBe(0);
    expect(flags(again.series)).toBe('true|null|2');
    gym.s = again.series;
    const lostReview = newOperationKey();
    expect(await code(flaky.markSubscriptionsReviewed(lostReview, ctx))).toEqual(['rede', null]);
    // A revisão foi gravada: a mesma chave devolve a data mais recente, sem gravar de novo.
    expect(await ana.markSubscriptionsReviewed(lostReview, ctx)).toEqual({ reviewedOn: T0, changed: 0 });
    expect((await ana.listSeries(ctx)).filter((x) => x.subscriptionReviewedOn === T0).map((x) => x.id).sort()).toEqual([gym.s.id, stream.s.id].sort());
  });

  it('"Revisei minhas assinaturas": só as ativas recebem a data de hoje, a versão não sobe, a data nunca recua', async () => {
    // Clube: marcada e encerrada (último mês em setembro de 2037) entra na lista, mas não na revisão.
    clube.s = (await ana.setSeriesSubscription(newOperationKey(), clube.s.id, 1, true)).series;
    expect(flags(clube.s)).toBe('true|null|2');
    const before = JSON.stringify([await ana.listCommitments(ctx, '2037-10'), await ana.listRecords(ctx, '2037-10')]);
    expect(await ana.markSubscriptionsReviewed(newOperationKey(), ctx)).toEqual({ reviewedOn: T0, changed: 0 });
    expect(JSON.stringify([await ana.listCommitments(ctx, '2037-10'), await ana.listRecords(ctx, '2037-10')])).toBe(before);
    const list = await ana.listSeries(ctx);
    const by = (id: string) => list.find((x) => x.id === id)!;
    expect(flags(by(stream.s.id))).toBe('true|2037-10-07|2');
    expect(flags(by(gym.s.id))).toBe('true|2037-10-07|2');
    expect(flags(by(clube.s.id))).toBe('true|null|2');
    expect(flags(by(rent.s.id))).toBe('false|null|1');
    // Relógio para trás: a data fica; no dia seguinte, muda de novo.
    const back = repoFor(ANA, '2037-10-01');
    expect(await back.markSubscriptionsReviewed(newOperationKey(), ctx)).toEqual({ reviewedOn: '2037-10-01', changed: 0 });
    expect(by(stream.s.id).subscriptionReviewedOn).toBe(T0);
    const next = repoFor(ANA, '2037-10-08');
    expect(await next.markSubscriptionsReviewed(newOperationKey(), ctx)).toEqual({ reviewedOn: '2037-10-08', changed: 2 });
    expect(flags((await ana.getSeries(stream.s.id))!)).toBe('true|2037-10-08|2');
    expect(await code(bruno.markSubscriptionsReviewed(newOperationKey(), ctx))).toEqual(['sem_permissao', null]);
    expect(await code(ana.markSubscriptionsReviewed('curta', ctx))).toEqual(['desconhecido', null]);
  });

  it('retomar a encerrada a traz para a revisão; desmarcar tira e apaga a data; marcar de novo começa sem data', async () => {
    const resumed = await ana.endSeries(newOperationKey(), clube.s.id, 2, null, []);
    expect(flags(resumed.series)).toBe('true|null|3');
    const day = repoFor(ANA, '2037-10-09');
    expect((await day.markSubscriptionsReviewed(newOperationKey(), ctx)).changed).toBe(3);
    expect(flags((await ana.getSeries(clube.s.id))!)).toBe('true|2037-10-09|3');
    expect(since((await ana.getSeries(gym.s.id))!)).toBe(T0);
    const off = await ana.setSeriesSubscription(newOperationKey(), gym.s.id, 2, false);
    expect([flags(off.series), since(off.series)]).toEqual(['false|null|3', 'null']);
    const on = await repoFor(ANA, '2037-10-21').setSeriesSubscription(newOperationKey(), gym.s.id, 3, true);
    expect([flags(on.series), since(on.series)]).toEqual(['true|null|4', '2037-10-21']);
    gym.s = on.series;
  });

  it('a marca sobrevive a editar a partir de um mês e a encerrar; excluir devolve a série com a marca', async () => {
    const open = (await ana.listOpenSeriesOccurrences(stream.s.id)).filter((c) => c.series!.number >= 2);
    const edited = await ana.updateSeriesFrom(newOperationKey(), stream.s.id, 2, 2, open.map((c) => ({ id: c.id, version: c.version })), {
      nature: 'conta',
      description: 'Streaming',
      category: 'Lazer',
      amountCents: cents(44.9),
      amountMode: 'fixo',
      dueDay: 10,
    });
    expect(flags(edited.series)).toBe('true|2037-10-09|3');
    expect(since(edited.series)).toBe(T0);
    stream.s = edited.series;
    const all = await ana.listOpenSeriesOccurrences(rent.s.id);
    const gone = await ana.deleteSeries(newOperationKey(), rent.s.id, 1, all.map((c) => ({ id: c.id, version: c.version })));
    expect(gone.series.subscription).toBe(false);
    expect(await ana.getSeries(rent.s.id)).toBeNull();
  });

  it('o core e o banco concordam: totais, lista, última revisão e lembrete sobre o que o banco devolveu', async () => {
    const list = await ana.listSeries(ctx);
    const rows = subscriptionRows(list, T0);
    // Ativas: Streaming (R$ 44,90 desde novembro; R$ 39,90 em outubro), Academia (R$ 99,00) e Clube (R$ 45,00), retomado.
    // O por ano soma o valor de cada mês da janela (revisão do D-050): o Streaming é 1 mês a R$ 39,90 e 11 a R$ 44,90, não 12 × R$ 39,90.
    const streamingYear = cents(39.9) + cents(44.9) * 11;
    expect(rows.map((r) => [r.name, r.monthlyCents, r.yearlyCents])).toEqual([
      ['Academia', cents(99), cents(99) * 12],
      ['Clube', cents(45), cents(45) * 12],
      ['Streaming', cents(39.9), streamingYear],
    ]);
    expect(subscriptionTotals(list, T0)).toEqual({
      count: 3,
      monthlyCents: cents(183.9),
      yearlyCents: cents(99) * 12 + cents(45) * 12 + streamingYear,
      estimatedMonthlyCents: 0,
      endingCount: 0,
    });
    expect(lastSubscriptionReview(list, T0)).toBe('2037-10-09');
    expect(subscriptionReminderDue(list, '2038-04-09')).toBe(false);
    expect(subscriptionReminderDue(list, '2038-04-10')).toBe(true);
    // Sem as séries da pessoa de fora.
    expect(subscriptionTotals(await bruno.listSeries(ctx), T0).count).toBe(0);
  });

  it('a mesma sequência no MemoryRepository e no banco dá a mesma marca, data, versão e changed', async () => {
    type Repo = MemoryRepository | SupabaseRepository;
    const run = async (c: string, at: (day: IsoDate) => Repo) => {
      const out: unknown[] = [];
      const mk = async (description: string, first: IsoMonth, last: IsoMonth | null = null) =>
        (await at(T0).createSeries(newOperationKey(), c, monthly(description, 5000, first, last))).series;
      const a = await mk('Revista', '2037-10');
      const b = await mk('Aplicativo', '2037-11');
      const e = await mk('Antiga', '2037-09', '2037-09');
      const log = (w: { changed: number; series: CommitmentSeries }) => out.push([w.changed, `${flags(w.series)}|${since(w.series)}`]);
      log(await at(T0).setSeriesSubscription(newOperationKey(), a.id, 1, true));
      log(await at(T0).setSeriesSubscription(newOperationKey(), a.id, 2, true));
      log(await at(T0).setSeriesSubscription(newOperationKey(), b.id, 1, true));
      log(await at(T0).setSeriesSubscription(newOperationKey(), e.id, 1, true));
      out.push(await at(T0).markSubscriptionsReviewed(newOperationKey(), c));
      out.push(await at(T0).markSubscriptionsReviewed(newOperationKey(), c));
      out.push(await at('2037-10-08').markSubscriptionsReviewed(newOperationKey(), c));
      log(await at('2037-10-08').setSeriesSubscription(newOperationKey(), a.id, 2, false));
      log(await at('2037-10-08').setSeriesSubscription(newOperationKey(), a.id, 3, true));
      out.push(
        (await at(T0).listSeries(c))
          .filter((x) => [a.id, b.id, e.id].includes(x.id))
          .map((x) => [x.terms[0]!.description, `${flags(x)}|${since(x)}`])
          .sort(),
      );
      // O detalhe "versao_atual=N" só existe no banco; aqui só o código.
      for (const x of [a, b]) out.push((await code(at(T0).setSeriesSubscription(newOperationKey(), x.id, 99, true)))?.[0]);
      return out;
    };
    // Bruno tem o próprio contexto e nenhuma assinatura: a contagem de "changed" parte do zero, como na memória.
    const brunoCtx = (await bruno.ensurePersonalSpace('Conta do Bruno')).personalContextId;
    const db = await run(brunoCtx, (d) => repoFor(BRUNO, d));
    let day: IsoDate = T0;
    const mem = new MemoryRepository({ actorId: 'pessoa', displayName: 'Pessoa', today: () => day });
    const memCtx = (await mem.ensurePersonalSpace('Conta principal')).personalContextId;
    const memory = await run(memCtx, (d) => ((day = d), mem));
    expect(memory).toEqual(db);
    expect(db[0]).toEqual([1, `true|null|2|${T0}`]);
    expect(db[6]).toEqual({ reviewedOn: '2037-10-08', changed: 2 });
  });
});

describe('conversor das assinaturas', () => {
  // Sem rede: os argumentos das duas funções, a leitura das duas colunas (e a tolerância ao banco sem a 0011) e os códigos novos.
  const calls: [string, Record<string, unknown>][] = [];
  const term = { from_number: 1, description: 'Streaming', category: 'Lazer', amount_cents: 3990, amount_mode: 'fixo', due_day: 10 };
  const seriesRow = {
    id: 's1',
    context_id: 'ctx',
    kind: 'mensal',
    nature: 'conta',
    first_due_month: '2026-10-01',
    first_number: 1,
    last_number: null,
    installment_total: null,
    currency: 'BRL',
    created_by: 'p1',
    version: 2,
    created_at: '2026-10-07T12:00:00Z',
    updated_at: '2026-10-07T12:00:00Z',
    terms: [term],
    skipped_numbers: [],
    paid_count: 0,
    open_count: 1,
    generating: true,
    parts_per_year: null,
    subscription: true,
    subscription_reviewed_on: '2026-10-07',
    subscription_since: '2026-07-01',
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => {
        const q: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'order', 'range', 'maybeSingle']) q[m] = () => q;
        q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
          Promise.resolve(error ? { data: null, error } : { data: tables[table] ?? null, error: null }).then(resolve, reject);
        return q;
      },
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));

  it('argumentos das duas funções e leitura da série devolvida', async () => {
    calls.length = 0;
    const repo = fake({
      set_series_subscription: { series: seriesRow, occurrences: [], changed: 1 },
      mark_subscriptions_reviewed: { reviewed_on: '2026-10-07', changed: 2 },
    });
    const w = await repo.setSeriesSubscription('chave-0001', 's1', 1, true);
    expect(w.changed).toBe(1);
    expect(w.series).toMatchObject({ id: 's1', subscription: true, subscriptionReviewedOn: '2026-10-07', subscriptionSince: '2026-07-01', version: 2 });
    expect(await repo.markSubscriptionsReviewed('chave-0002', 'ctx')).toEqual({ reviewedOn: '2026-10-07', changed: 2 });
    expect(calls).toEqual([
      ['set_series_subscription', { p_idempotency_key: 'chave-0001', p_series_id: 's1', p_expected_version: 1, p_subscription: true }],
      ['mark_subscriptions_reviewed', { p_idempotency_key: 'chave-0002', p_context_id: 'ctx' }],
    ]);
  });

  it('banco sem a 0011 ou linha antiga: sem as colunas, a série vale sem marca e sem data', async () => {
    const { subscription: _s, subscription_reviewed_on: _d, subscription_since: _i, ...old } = seriesRow;
    const repo = fake({}, { series_items: [old] });
    expect((await repo.listSeries('ctx'))[0]).toMatchObject({ subscription: false, subscriptionReviewedOn: null, subscriptionSince: null });
    // Linha sem o dia da marca: a marca vale e o dia fica nulo (o lembrete cai no dia do cadastro).
    const { subscription_since: _j, ...noSince } = seriesRow;
    expect((await fake({}, { series_items: [noSince] }).listSeries('ctx'))[0]).toMatchObject({ subscription: true, subscriptionSince: null });
    // A data sem a marca nunca aparece (a restrição do banco impede, e o app não confia).
    const odd = fake({}, { series_items: [{ ...seriesRow, subscription: false, subscription_reviewed_on: '2026-10-07', subscription_since: '2026-07-01' }] });
    expect((await odd.listSeries('ctx'))[0]).toMatchObject({ subscription: false, subscriptionReviewedOn: null, subscriptionSince: null });
    const nulls = fake({}, { series_items: [{ ...seriesRow, subscription: null, subscription_reviewed_on: null, subscription_since: null }] });
    expect((await nulls.listSeries('ctx'))[0]).toMatchObject({ subscription: false, subscriptionReviewedOn: null, subscriptionSince: null });
  });

  it('resposta da revisão incoerente é recusada; sem a função (banco antigo) vira erro desconhecido', async () => {
    expect(await failure(fake({ mark_subscriptions_reviewed: { reviewed_on: '2026-10-07' } }).markSubscriptionsReviewed('chave-0003', 'ctx'))).toEqual(['desconhecido', 'desconhecido', null]);
    expect(await failure(fake({}).markSubscriptionsReviewed('chave-0004', 'ctx'))).toEqual(['desconhecido', 'desconhecido', null]);
    expect((await fake({ mark_subscriptions_reviewed: { reviewed_on: null, changed: 0 } }).markSubscriptionsReviewed('chave-0005', 'ctx')).reviewedOn).toBeNull();
    expect(await failure(fake({}, {}, { message: 'Could not find the function public.set_series_subscription', code: 'PGRST202' }).setSeriesSubscription('chave-0006', 's1', 1, true))).toEqual([
      'desconhecido',
      'Could not find the function public.set_series_subscription',
      null,
    ]);
  });

  it('os códigos novos do banco viram os códigos do app', async () => {
    for (const name of ['marca_invalida', 'assinatura_so_gasto_fixo', 'versao_desatualizada']) {
      expect(await failure(fake({}, {}, { message: name, code: '22023' }).setSeriesSubscription('chave-0007', 's1', 1, true))).toEqual([name, name, null]);
    }
    expect(await failure(fake({}, {}, { message: 'versao_desatualizada', code: 'PT409', details: 'versao_atual=7' }).setSeriesSubscription('chave-0008', 's1', 1, true))).toEqual([
      'versao_desatualizada',
      'versao_desatualizada',
      'versao_atual=7',
    ]);
    expect(await failure(fake({}, {}, { message: 'sem_permissao', code: '42501' }).markSubscriptionsReviewed('chave-0009', 'ctx'))).toEqual(['sem_permissao', 'sem_permissao', null]);
  });
});

describe('API real: importar extrato e fatura (Ciclo I1, D-048)', () => {
  // Ana, mais um ano depois (hoje 07/10/2038), num período em que nenhum bloco anterior gravou nada; este é o último bloco da
  // sequência. Bruno é a pessoa de fora. Linhas FICTÍCIAS. Cartão: fecha dia 3, vence dia 10.
  const T0 = '2038-10-07';
  const ana = repoFor(ANA, T0);
  const bruno = repoFor(BRUNO, T0);
  let ctx = '';
  let account = '';
  let card = '';
  /** Chave de importação de teste (64 hexadecimais), como o aparelho a calcularia. */
  const k = (name: string) => importKey('api-teste', { date: '2038-01-01', amountCents: 1, description: name, fitId: null }, 0);
  const item = (name: string, kind: ImportItem['kind'], amountCents: number, occurredOn: IsoDate, description: string, category: string | null = null): ImportItem => ({
    importKey: k(name),
    kind,
    amountCents,
    occurredOn,
    description,
    category,
  });
  const code = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)),
    );
  const month = async (m: IsoMonth) => {
    const s = summarizeMonth(await ana.listRecords(ctx, m), ctx, m);
    return [s.receivedCents, s.paidCents, s.differenceCents];
  };

  beforeAll(async () => {
    const space = (await ana.getSpace())!;
    ctx = space.personalContextId;
    account = space.accounts[0]!.id;
    card = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão Importação', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null })).card.id;
    await bruno.ensurePersonalSpace('Conta do Bruno');
  });

  it('conta: cria os registros nos dias deles; Pago e Recebido mudam, Ainda a pagar não; repetir a chave devolve o mesmo resultado', async () => {
    const before = await checkedToPay(ANA, ctx, '2038-10', T0);
    const totals = await month('2038-10');
    expect(totals).toEqual([0, 0, 0]);
    const items = [
      item('conta-1', 'despesa', 4590, '2038-10-02', '  Padaria  Pão Quente ', 'Mercado'),
      item('conta-2', 'despesa', 12000, '2038-10-03', 'Posto', 'Transporte'),
      item('conta-3', 'receita', 500000, '2038-10-05', 'Salário', 'Salário'),
      item('conta-4', 'despesa', 3500, '2038-09-28', 'Farmácia', null),
    ];
    const key = newOperationKey();
    expect(await ana.importRecords(key, ctx, 'conta', account, items)).toEqual({ created: 4, skipped: 0 });
    expect(await month('2038-10')).toEqual([500000, 16590, 483410]);
    expect(await month('2038-09')).toEqual([0, 3500, -3500]);
    const records = await ana.listRecords(ctx, '2038-10');
    expect(records.map((r) => [r.kind, r.amountCents, r.occurredOn, r.description, r.category, r.accountId, r.version, r.commitmentId, r.receiptKey]).sort()).toEqual(
      [
        ['despesa', 12000, '2038-10-03', 'Posto', 'Transporte', account, 1, null, null],
        ['despesa', 4590, '2038-10-02', 'Padaria  Pão Quente', 'Mercado', account, 1, null, null],
        ['receita', 500000, '2038-10-05', 'Salário', 'Salário', account, 1, null, null],
      ].sort(),
    );
    const after = await checkedToPay(ANA, ctx, '2038-10', T0);
    expect([after.toPayCents, after.items.length]).toEqual([before.toPayCents, before.items.length]);
    // Repetição: o mesmo resultado, sem registro novo; outro conteúdo com a mesma chave é recusado.
    expect(await ana.importRecords(key, ctx, 'conta', account, items)).toEqual({ created: 4, skipped: 0 });
    expect((await ana.listRecords(ctx, '2038-10')).length).toBe(3);
    expect(await code(ana.importRecords(key, ctx, 'conta', account, items.slice(0, 2)))).toEqual(['chave_reutilizada', null]);
    expect(await ana.findImportOperation(key)).toEqual({ targetId: account, result: { created: 4, skipped: 0 } });
    expect(await ana.findImportOperation(newOperationKey())).toBeNull();
    expect(await ana.findOperation(key)).toBeNull();
  });

  it('chaves já importadas viram "puladas"; editar mantém a chave, excluir a libera; findImportedKeys enxerga só as vivas e só do contexto', async () => {
    const dup = [item('conta-1', 'despesa', 0, '2038-10-02', ''), item('conta-5', 'despesa', 300, '2038-10-06', 'Doce')];
    expect(await ana.importRecords(newOperationKey(), ctx, 'conta', account, dup)).toEqual({ created: 1, skipped: 1 });
    expect((await ana.findImportedKeys(ctx, [k('conta-1'), k('conta-5'), k('nunca')])).sort()).toEqual([k('conta-1'), k('conta-5')].sort());
    expect(await bruno.findImportedKeys(ctx, [k('conta-1')])).toEqual([]);
    expect(await ana.findImportedKeys(ctx, [])).toEqual([]);
    const doce = (await ana.listRecords(ctx, '2038-10')).find((r) => r.description === 'Doce')!;
    const edited = await ana.updateRecord(newOperationKey(), doce.id, doce.version, { accountId: account, amountCents: 350, occurredOn: '2038-10-06', description: 'Doce de leite', category: 'Mercado' });
    expect(await ana.importRecords(newOperationKey(), ctx, 'conta', account, [dup[1]!])).toEqual({ created: 0, skipped: 1 });
    await ana.deleteRecord(newOperationKey(), doce.id, edited.version);
    expect(await ana.findImportedKeys(ctx, [k('conta-5')])).toEqual([]);
    expect(await ana.importRecords(newOperationKey(), ctx, 'conta', account, [dup[1]!])).toEqual({ created: 1, skipped: 0 });
    // Mais de 40 chaves de uma vez: a consulta é feita em pedaços e junta tudo.
    const many = Array.from({ length: 130 }, (_, i) => k(`conta-${i % 2 === 0 ? 1 : 5}-x${i}`));
    expect(await ana.findImportedKeys(ctx, [...many, k('conta-1'), k('conta-5')])).toHaveLength(2);
  });

  it('recusas: a posição do item vem no detalhe e nada do lote é gravado', async () => {
    const good = item('erro-0', 'despesa', 100, '2038-10-01', 'Bom');
    const bad = (patch: Partial<ImportItem>) => [good, { ...item('erro-1', 'despesa', 100, '2038-10-01', 'x'), ...patch }];
    const run = (items: readonly ImportItem[], dest: 'conta' | 'cartao' = 'conta', target = account) => code(ana.importRecords(newOperationKey(), ctx, dest, target, items));
    const before = (await ana.listRecords(ctx, '2038-10')).length;
    expect(await run(bad({ amountCents: 0 }))).toEqual(['valor_invalido', 'item=2']);
    expect(await run(bad({ amountCents: 1_000_000_000 }))).toEqual(['valor_acima_do_limite', 'item=2']);
    expect(await run(bad({ description: '  ' }))).toEqual(['descricao_obrigatoria', 'item=2']);
    expect(await run(bad({ description: 'x'.repeat(81) }))).toEqual(['descricao_longa', 'item=2']);
    expect(await run(bad({ category: 'c'.repeat(41) }))).toEqual(['categoria_invalida', 'item=2']);
    expect(await run(bad({ occurredOn: '2038-02-30' }))).toEqual(['data_invalida', 'item=2']);
    expect(await run(bad({ occurredOn: '2038-10-08' }))).toEqual(['data_futura', 'item=2']);
    expect(await run(bad({ kind: 'compra' }))).toEqual(['tipo_invalido', 'item=2']);
    expect(await run(bad({ importKey: 'abc' }))).toEqual(['chave_de_importacao_invalida', 'item=2']);
    expect(await run([])).toEqual(['itens_invalidos', null]);
    expect(await run(Array.from({ length: 501 }, (_, i) => item(`muitos-${i}`, 'despesa', 1, '2038-10-01', 'x')))).toEqual(['itens_invalidos', null]);
    expect(await run([good], 'conta', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc')).toEqual(['conta_invalida', null]);
    expect(await run([good], 'cartao', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc')).toEqual(['nao_encontrado', null]);
    expect(await run([good], 'banco' as 'conta')).toEqual(['destino_invalido', null]);
    expect((await ana.listRecords(ctx, '2038-10')).length).toBe(before);
    // Pessoa de fora: nem a conta nem o cartão de Ana são dela.
    const outsider = (items: readonly ImportItem[], dest: 'conta' | 'cartao', target: string) => code(bruno.importRecords(newOperationKey(), ctx, dest, target, items));
    expect(await outsider([good], 'conta', account)).toEqual(['sem_permissao', null]);
    expect(await outsider([good], 'cartao', card)).toEqual(['sem_permissao', null]);
  });

  it('um lote de 500 linhas passa de uma vez', async () => {
    const items = Array.from({ length: 500 }, (_, i) => item(`lote-${i}`, 'despesa', 100 + i, '2038-09-15', `Linha ${i}`));
    expect(await ana.importRecords(newOperationKey(), ctx, 'conta', account, items)).toEqual({ created: 500, skipped: 0 });
    expect((await month('2038-09'))[1]).toBe(3500 + items.reduce((n, i) => n + i.amountCents, 0));
    expect(await ana.importRecords(newOperationKey(), ctx, 'conta', account, items)).toEqual({ created: 0, skipped: 500 });
  });

  it('cartão: compras na fatura da data e estorno na do estorno; nada entra em Pago; a fatura entra em Ainda a pagar; fatura paga recusa', async () => {
    const before = await checkedToPay(ANA, ctx, '2038-10', T0);
    const totals = await month('2038-10');
    const items = [
      item('cartao-1', 'compra', 20000, '2038-09-20', 'Livro', 'Educação'),
      item('cartao-2', 'compra', 8050, '2038-10-03', 'Mercado do bairro', 'Mercado'),
      item('cartao-3', 'compra', 15990, '2038-10-04', 'Cinema', 'Lazer'),
      item('cartao-4', 'compra', 3000, '2038-10-06', ' Café ', null),
      item('cartao-5', 'estorno', 4000, '2038-10-05', 'Devolução do cinema', 'Lazer'),
    ];
    const key = newOperationKey();
    expect(await ana.importRecords(key, ctx, 'cartao', card, items)).toEqual({ created: 5, skipped: 0 });
    expect(await ana.importRecords(key, ctx, 'cartao', card, items)).toEqual({ created: 5, skipped: 0 });
    expect(await ana.findImportOperation(key)).toEqual({ targetId: card, result: { created: 5, skipped: 0 } });
    expect(await ana.findCardOperation(key)).toBeNull();
    expect(await month('2038-10')).toEqual(totals);
    const entries = await ana.listCardEntries(card);
    expect(entries.map((e) => [e.kind, e.amountCents, e.invoiceMonth, e.installments, e.purchasedOn, e.description, e.category]).sort()).toEqual(
      [
        ['compra', 20000, '2038-10', 1, '2038-09-20', 'Livro', 'Educação'],
        ['compra', 8050, '2038-10', 1, '2038-10-03', 'Mercado do bairro', 'Mercado'],
        ['compra', 15990, '2038-11', 1, '2038-10-04', 'Cinema', 'Lazer'],
        ['compra', 3000, '2038-11', 1, '2038-10-06', 'Café', null],
        ['estorno', 4000, '2038-11', 1, null, 'Devolução do cinema', 'Lazer'],
      ].sort(),
    );
    expect((await ana.listInvoiceItems(card)).map((i) => [i.month, i.totalCents])).toEqual([
      ['2038-10', 28050],
      ['2038-11', 14990],
    ]);
    const after = await checkedToPay(ANA, ctx, '2038-10', T0);
    expect(after.toPayCents - before.toPayCents).toBe(28050);
    expect(after.items.length - before.items.length).toBe(1);
    // Pagar a fatura de outubro (já fechada) e tentar importar uma linha que cai nela.
    const oct = (await ana.listInvoiceItems(card)).find((i) => i.month === '2038-10')!;
    await ana.payInvoice(newOperationKey(), card, '2038-10', oct.commitmentVersion!, 28050, T0);
    expect(await code(ana.importRecords(newOperationKey(), ctx, 'cartao', card, [item('cartao-6', 'compra', 500, '2038-10-06', 'Pão'), item('cartao-7', 'compra', 700, '2038-09-25', 'Livro usado')]))).toEqual([
      'fatura_paga',
      'item=2',
    ]);
    expect(await ana.importRecords(newOperationKey(), ctx, 'cartao', card, [items[0]!, item('cartao-6', 'compra', 500, '2038-10-06', 'Pão')])).toEqual({ created: 1, skipped: 1 });
    // O pagamento da fatura é o único gasto do cartão em Pago.
    expect((await month('2038-10'))[1]).toBe(totals[1]! + 28050);
    expect(await ana.findImportedKeys(ctx, [k('cartao-1'), k('cartao-5'), k('cartao-7')])).toHaveLength(2);
  });

  it('cartão: limites do dia, tipos e cartão arquivado', async () => {
    const run = (it: ImportItem, target = card) => code(ana.importRecords(newOperationKey(), ctx, 'cartao', target, [it]));
    expect(await run(item('lim-1', 'compra', 100, '2034-09-30', 'Antiga'))).toEqual(['data_invalida', 'item=1']);
    expect(await run(item('lim-2', 'estorno', 100, '2034-06-15', 'Antigo'))).toEqual(['mes_invalido', 'item=1']);
    expect(await run(item('lim-3', 'compra', 100, '2038-10-08', 'Futura'))).toEqual(['data_futura', 'item=1']);
    expect(await run(item('lim-4', 'despesa', 100, '2038-10-06', 'Errado'))).toEqual(['tipo_invalido', 'item=1']);
    expect(await run(item('lim-5', 'compra', 100, '2034-10-01', 'No limite'))).toBeNull();
    const old = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão Arquivado', lastDigits: null, closingDay: 28, dueDay: 5, limitCents: null })).card;
    await ana.setCardStatus(newOperationKey(), old.id, old.version, 'arquivado');
    expect(await run(item('lim-6', 'compra', 100, '2038-10-06', 'Pão'), old.id)).toEqual(['cartao_arquivado', null]);
  });

  it('cartão: compra parcelada já anotada marca a parcela da fatura como "Já anotado", lida do banco; a outra parcela fica como "Parece parcela"', async () => {
    const c2 = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão Parcelas', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null })).card;
    // 10x de R$ 120,00 comprada em 15/07/2038: a 1ª parcela cai na fatura de agosto e a 3ª na de outubro.
    await ana.addCardPurchase(newOperationKey(), c2.id, { description: 'Loja de móveis', category: 'Casa', purchasedOn: '2038-07-15', totalCents: 120000, installments: 10 });
    const parseOf = (lines: [string, string, number][]): ImportParse => ({
      source: 'csv',
      statement: null,
      lines: lines.map(([date, description, amountCents], i) => ({ ordinal: i + 1, date, description, amountCents, fitId: null })),
      ignored: 0,
      balanceIgnored: false,
      cardPositive: true,
    });
    const parsed = parseOf([
      ['2038-10-02', 'LOJA DE MOVEIS 03/10', 12000],
      ['2038-07-15', 'LOJA DE MOVEIS 04/10', 12000],
      ['2038-10-02', 'PAPELARIA CENTRAL 02/05', 5000],
      ['2038-10-02', 'PADARIA SAO JOAO', 1800],
    ]);
    const data = await loadImportContext(ana, ctx, 'cartao', c2.id, parsed, c2);
    const months = ['2038-08', '2038-09', '2038-10', '2038-11', '2038-12', '2039-01', '2039-02', '2039-03', '2039-04', '2039-05'];
    expect(data.existing.filter((e) => e.installmentNumber !== undefined).map((e) => [e.installmentNumber, e.installmentCount, e.amountCents, e.invoiceMonth])).toEqual(
      months.map((m, i) => [i + 1, 10, 12000, m]),
    );
    const review = buildReview({
      parse: parsed,
      destination: 'cartao',
      targetId: c2.id,
      today: T0,
      invertSigns: false,
      memory: {},
      existing: data.existing,
      importedKeys: data.importedKeys,
      card: { days: c2, paidMonths: data.paidMonths },
    });
    // 04/10 com a data da compra original (fatura de agosto): bate pelo número da parcela.
    expect(review.map((l) => [l.description, l.label, l.include])).toEqual([
      ['LOJA DE MOVEIS 03/10', 'ja_anotado', false],
      ['LOJA DE MOVEIS 04/10', 'ja_anotado', false],
      ['PAPELARIA CENTRAL 02/05', 'parcela', false],
      ['PADARIA SAO JOAO', null, true],
    ]);
  });

  it('a resposta se perde: a importação foi gravada, e a chave encontra o resultado e repete sem duplicar', async () => {
    const lossy = new SupabaseRepository(clientFor(ANA, T0, lostResponse), { id: ANA });
    const key = newOperationKey();
    const items = [item('rede-1', 'despesa', 111, '2038-10-06', 'Rede um'), item('rede-2', 'despesa', 222, '2038-10-06', 'Rede dois')];
    expect(await code(lossy.importRecords(key, ctx, 'conta', account, items))).toEqual(['rede', null]);
    expect(await ana.findImportOperation(key)).toEqual({ targetId: account, result: { created: 2, skipped: 0 } });
    expect(await ana.importRecords(key, ctx, 'conta', account, items)).toEqual({ created: 2, skipped: 0 });
    expect((await ana.listRecords(ctx, '2038-10')).filter((r) => r.description.startsWith('Rede ')).length).toBe(2);
  });

  it('a mesma sequência no MemoryRepository e no banco dá os mesmos resultados, erros e detalhes', async () => {
    type Repo = MemoryRepository | SupabaseRepository;
    const run = async (repo: Repo, c: string, acc: string, cd: string) => {
      const out: unknown[] = [];
      const go = async (dest: 'conta' | 'cartao', items: ImportItem[]) => {
        const target = dest === 'conta' ? acc : cd;
        try {
          out.push(await repo.importRecords(newOperationKey(), c, dest, target, items));
        } catch (e) {
          out.push(e instanceof RepoError ? [e.code, e.detail ?? null] : String(e));
        }
      };
      await go('conta', [item('par-1', 'despesa', 1000, '2038-10-01', 'Um', 'Mercado'), item('par-2', 'receita', 2000, '2038-10-02', 'Dois', 'Salário')]);
      await go('conta', [item('par-1', 'despesa', 0, '2038-10-01', ''), item('par-3', 'despesa', 300, '2038-10-03', 'Três'), item('par-3', 'despesa', 300, '2038-10-03', 'Três')]);
      await go('conta', [item('par-4', 'despesa', 300, '2038-10-03', 'Quatro'), item('par-5', 'despesa', 300, '2038-10-08', 'Futura')]);
      await go('conta', [item('par-6', 'compra', 300, '2038-10-03', 'Tipo')]);
      await go('cartao', [item('par-7', 'compra', 5000, '2038-09-25', 'Cartão um'), item('par-8', 'estorno', 1000, '2038-09-26', 'Estorno um'), item('par-7', 'compra', 5000, '2038-09-25', 'Cartão um')]);
      await go('cartao', [item('par-9', 'compra', 100, '2034-09-30', 'Antiga')]);
      await go('cartao', [item('par-10', 'estorno', 100, '2034-06-15', 'Antigo')]);
      await go('cartao', [item('par-11', 'despesa', 100, '2038-10-01', 'Tipo')]);
      await go('conta', []);
      const records = (await repo.listRecords(c, '2038-10')).filter((r) => r.description.length > 0 && ['Um', 'Dois', 'Três', 'Quatro'].includes(r.description));
      out.push(records.map((r) => [r.kind, r.amountCents, r.occurredOn, r.description, r.category]).sort());
      out.push((await repo.listCardEntries(cd)).map((e) => [e.kind, e.amountCents, e.invoiceMonth, e.installments, e.description]).sort());
      out.push((await repo.listInvoiceItems(cd)).map((i) => [i.month, i.totalCents, i.creditCents]));
      return out;
    };
    const space = (await ana.ensurePersonalSpace('Conta principal'));
    const acc2 = (await ana.createAccount(newOperationKey(), ctx, { name: 'Paridade', kind: 'banco' })).id;
    const card2 = (await ana.createCard(newOperationKey(), ctx, { name: 'Cartão Paridade', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null })).card.id;
    expect(space.personalContextId).toBe(ctx);
    const db = await run(ana, ctx, acc2, card2);
    const mem = new MemoryRepository({ actorId: 'pessoa', displayName: 'Pessoa', today: () => T0 });
    const memSpace = await mem.ensurePersonalSpace('Conta principal');
    const memAcc = (await mem.createAccount(newOperationKey(), memSpace.personalContextId, { name: 'Paridade', kind: 'banco' })).id;
    const memCard = (await mem.createCard(newOperationKey(), memSpace.personalContextId, { name: 'Cartão Paridade', lastDigits: null, closingDay: 3, dueDay: 10, limitCents: null })).card.id;
    const memory = await run(mem, memSpace.personalContextId, memAcc, memCard);
    expect(memory).toEqual(db);
    expect(db[0]).toEqual({ created: 2, skipped: 0 });
    expect(db[1]).toEqual({ created: 1, skipped: 2 });
    expect(db[2]).toEqual(['data_futura', 'item=2']);
    expect(db[3]).toEqual(['tipo_invalido', 'item=1']);
    expect(db[4]).toEqual({ created: 2, skipped: 1 });
  });
});

describe('conversor da importação de extrato e fatura', () => {
  // Sem rede: os argumentos da função, a leitura do resultado, a consulta em pedaços e os códigos novos do banco.
  const calls: [string, Record<string, unknown>][] = [];
  const queries: { table: string; in: string[] }[] = [];
  const KEY_A = 'a'.repeat(64);
  const KEY_B = 'b'.repeat(64);
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => {
        const query: { table: string; in: string[] } = { table, in: [] };
        const q: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'order', 'range', 'maybeSingle']) q[m] = () => q;
        q.in = (_column: string, values: string[]) => {
          query.in = values;
          queries.push(query);
          return q;
        };
        q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => {
          const rows = tables[table];
          const data = Array.isArray(rows) && query.in.length > 0 ? (rows as { import_key: string }[]).filter((r) => query.in.includes(r.import_key)) : rows ?? null;
          return Promise.resolve(error ? { data: null, error } : { data, error: null }).then(resolve, reject);
        };
        return q;
      },
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));
  const item: ImportItem = { importKey: KEY_A, kind: 'despesa', amountCents: 4590, occurredOn: '2026-10-02', description: 'Padaria', category: 'Mercado' };

  it('os argumentos de import_records e a leitura do resultado', async () => {
    calls.length = 0;
    const repo = fake({ import_records: { created: 18, skipped: 4 } });
    expect(await repo.importRecords('chave-0001', 'ctx', 'conta', 'acc', [item, { ...item, importKey: KEY_B, kind: 'receita', category: null }])).toEqual({ created: 18, skipped: 4 });
    expect(calls).toEqual([
      [
        'import_records',
        {
          p_idempotency_key: 'chave-0001',
          p_context_id: 'ctx',
          p_destination: 'conta',
          p_target_id: 'acc',
          p_items: [
            { import_key: KEY_A, kind: 'despesa', amount_cents: 4590, occurred_on: '2026-10-02', description: 'Padaria', category: 'Mercado' },
            { import_key: KEY_B, kind: 'receita', amount_cents: 4590, occurred_on: '2026-10-02', description: 'Padaria', category: null },
          ],
        },
      ],
    ]);
  });

  it('resultado incoerente é defeito, não recusa; sem a função (banco antigo) vira erro desconhecido', async () => {
    for (const bad of [null, {}, { created: 1 }, { created: -1, skipped: 0 }, { created: 1.5, skipped: 0 }, { created: 501, skipped: 0 }, { created: '1', skipped: 0 }]) {
      expect(await failure(fake({ import_records: bad }).importRecords('chave-0002', 'ctx', 'conta', 'acc', [item])), JSON.stringify(bad)).toEqual([
        'desconhecido',
        'importacao_inconsistente',
        null,
      ]);
    }
    expect(await failure(fake({}, {}, { message: 'Could not find the function public.import_records', code: 'PGRST202' }).importRecords('chave-0003', 'ctx', 'conta', 'acc', [item]))).toEqual([
      'desconhecido',
      'Could not find the function public.import_records',
      null,
    ]);
  });

  it('os códigos novos e a posição do item vêm do banco; outros detalhes são descartados', async () => {
    for (const name of ['destino_invalido', 'itens_invalidos', 'chave_de_importacao_invalida', 'fatura_paga', 'conta_invalida', 'limite_de_lancamentos', 'tipo_invalido']) {
      expect(await failure(fake({}, {}, { message: name, code: '22023' }).importRecords('chave-0004', 'ctx', 'conta', 'acc', [item]))).toEqual([name, name, null]);
    }
    expect(await failure(fake({}, {}, { message: 'valor_invalido', code: '22023', details: 'item=12' }).importRecords('chave-0005', 'ctx', 'conta', 'acc', [item]))).toEqual([
      'valor_invalido',
      'valor_invalido',
      'item=12',
    ]);
    expect(await failure(fake({}, {}, { message: 'valor_invalido', code: '22023', details: 'Failing row contains (Padaria, 4590)' }).importRecords('chave-0006', 'ctx', 'conta', 'acc', [item]))).toEqual([
      'valor_invalido',
      'valor_invalido',
      null,
    ]);
    expect(await failure(fake({}, {}, { message: 'sem_permissao', code: '42501' }).importRecords('chave-0007', 'ctx', 'conta', 'acc', [item]))).toEqual(['sem_permissao', 'sem_permissao', null]);
    expect(await failure(fake({}, {}, { message: 'Failed to fetch' }).importRecords('chave-0008', 'ctx', 'conta', 'acc', [item]))).toEqual(['rede', 'rede', null]);
  });

  it('findImportedKeys consulta import_items em pedaços de 40 chaves, sem repetir, e ignora o que não é chave', async () => {
    queries.length = 0;
    const keys = Array.from({ length: 95 }, (_, i) => i.toString(16).padStart(64, '0'));
    const repo = fake({}, { import_items: [{ import_key: keys[3] }, { import_key: keys[90] }] });
    const found = await repo.findImportedKeys('ctx', [...keys, ...keys.slice(0, 10), 'curta', '']);
    expect(found.sort()).toEqual([keys[3], keys[90]].sort());
    expect(queries.map((q) => q.in.length)).toEqual([40, 40, 15]);
    expect(queries.every((q) => q.table === 'import_items')).toBe(true);
    expect(await repo.findImportedKeys('ctx', [])).toEqual([]);
    expect(await failure(fake({}, {}, { message: 'Failed to fetch' }).findImportedKeys('ctx', keys))).toEqual(['rede', 'rede', null]);
  });

  it('findImportOperation lê o destino e o resultado; resultado incoerente é defeito', async () => {
    const op = { target_id: 'acc-1', import_result: { created: 3, skipped: 1 } };
    expect(await fake({}, { record_operations: op }).findImportOperation('chave-0009')).toEqual({ targetId: 'acc-1', result: { created: 3, skipped: 1 } });
    expect(await fake({}, { record_operations: null }).findImportOperation('chave-0010')).toBeNull();
    expect(await failure(fake({}, { record_operations: { ...op, import_result: { created: 'x' } } }).findImportOperation('chave-0011'))).toEqual(['desconhecido', 'importacao_inconsistente', null]);
    expect(await failure(fake({}, { record_operations: { ...op, target_id: null } }).findImportOperation('chave-0012'))).toEqual(['desconhecido', 'operacao_inconsistente', null]);
  });
});


/**
 * Só para a Família: o banco descartável do run_api.sh (CLAREVO_DB), lido e mexido como superusuário. Vencer um convite precisa
 * mexer no relógio guardado (a API não deixa), e conferir que os dados de uma Família encerrada seguem no banco precisa ler sem a RLS.
 */
function adminSql(sql: string): string {
  const db = process.env.CLAREVO_DB;
  if (!db) throw new Error('CLAREVO_DB não definido: rode pelo run_api.sh (npm run test:api)');
  return execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-qAt', '-d', db, '-c', sql], { encoding: 'utf8' }).trim();
}

/** O convite venceu há 1 dia (a guarda de family_invites fica desligada só neste comando). */
async function expireInvite(codeHash: string) {
  expect(codeHash).toMatch(/^[0-9a-f]{64}$/);
  adminSql(
    `alter table public.family_invites disable trigger family_invites_guard;
     update public.family_invites set created_at = created_at - interval '9 days', expires_at = expires_at - interval '9 days' where code_hash = '${codeHash}';
     alter table public.family_invites enable trigger family_invites_guard;`,
  );
}

/** O que o banco guarda de uma Família: encerrada, registros vivos e vínculos ativos. */
async function famRows(context: string) {
  const [ended, records, memberships] = adminSql(
    `select (ended_at is not null)::text || '|' ||
            (select count(*) from public.financial_records r where r.context_id = c.id and r.deleted_at is null) || '|' ||
            (select count(*) from public.context_memberships m where m.context_id = c.id and m.revoked_at is null)
       from public.financial_contexts c where c.id = '${context}'`,
  ).split('|');
  return { ended: ended === 'true', records: Number(records), memberships: Number(memberships) };
}

describe('API real: Família (Ciclo L, D-055)', () => {
  // Ana (titular), Bruno (membro), Carla (só vê), Fábio (membro, sai) e Davi (de fora, com Família própria). Eva não confirmou o e-mail.
  // Roda no fim: as Famílias criadas aqui não mudam nenhum bloco anterior. Pessoas FICTÍCIAS.
  const TODAY = '2026-10-07';
  const ana = repoFor(ANA);
  const bruno = repoFor(BRUNO);
  const carla = repoFor(CARLA);
  const davi = repoFor(DAVI);
  const fabio = repoFor(FABIO);
  let anaCtx = '';
  let fam = '';
  let famAccount = '';
  const codes: Record<string, string> = {};
  const inviteIds: Record<string, string> = {};

  const record = (accountId: string, description: string, cents = 1500): RecordInput => ({
    accountId,
    amountCents: cents,
    occurredOn: TODAY,
    description,
    category: null,
  });
  const names = (f: FamilyOverview) => f.members.map((m) => `${m.firstName}:${m.role}:${m.status}`);
  const viewOf = (who: SupabaseRepository) => who.getFamily();
  const sql = (who: string) => clientFor(who);

  beforeAll(async () => {
    anaCtx = (await ana.getSpace())!.personalContextId;
    for (const r of [carla, davi, fabio]) await r.ensurePersonalSpace('Conta principal');
  });

  it('1. sem Família: nada a mostrar; nome inválido, chave curta e quem ainda não tem espaço são recusados', async () => {
    expect(await ana.getFamily()).toBeNull();
    expect(await err(ana.createFamily(newOperationKey(), '   '))).toBe('nome_da_familia_invalido');
    expect(await err(ana.createFamily(newOperationKey(), 'x'.repeat(61)))).toBe('nome_da_familia_invalido');
    // Eva não confirmou o e-mail: não tem espaço pessoal, então não tem permissão para nada.
    expect(await err(repoFor(EVA).createFamily(newOperationKey(), 'Casa'))).toBe('sem_permissao');
    expect(await ana.getFamily()).toBeNull();
  });

  it('2. criar a Família: Ana vira titular, com a Conta principal e nenhum dado de exemplo; repetir a chave devolve o mesmo resultado', async () => {
    const key = newOperationKey();
    const joined = await ana.createFamily(key, '  Casa Lima ');
    fam = joined.context.id;
    expect(joined).toMatchObject({ role: 'titular', invitedBy: null, context: { name: 'Casa Lima' } });
    expect(await ana.createFamily(key, 'Casa Lima')).toEqual(joined);
    expect(await err(ana.createFamily(key, 'Outro nome'))).toBe('chave_reutilizada');
    expect(await err(ana.createFamily(newOperationKey(), 'Outra casa'))).toBe('ja_em_familia');
    const overview = (await ana.getFamily())!;
    expect(overview.context).toEqual(joined.context);
    expect(overview.role).toBe('titular');
    expect(overview.invites).toEqual([]);
    expect(overview.members).toEqual([expect.objectContaining({ personId: ANA, firstName: 'Ana', role: 'titular', status: 'ativo', isMe: true, leftAt: null })]);
    const accounts = await ana.listAccounts(fam);
    expect(accounts).toHaveLength(1);
    expect(accounts[0]).toMatchObject({ name: 'Conta principal', kind: 'banco', status: 'ativa', isDefault: true, contextId: fam });
    famAccount = accounts[0]!.id;
    expect(await ana.listRecords(fam, '2026-10')).toEqual([]);
    expect(await ana.listCommitments(fam, '2026-10')).toEqual([]);
    expect(await ana.listGoals(fam)).toEqual([]);
    expect(await ana.listCards(fam)).toEqual([]);
    // O Pessoal continua o mesmo, e nenhuma operação da Família conta como anotação.
    expect((await ana.getSpace())!.personalContextId).toBe(anaCtx);
    expect(await ana.getReturnReviewState(fam)).toMatchObject({ activity: null });
    // Davi cria a Família dele: Famílias de outras pessoas não aparecem.
    await davi.createFamily(newOperationKey(), 'Casa Prado');
    expect((await ana.getFamily())!.context.id).toBe(fam);
    expect((await davi.getFamily())!.context.id).not.toBe(fam);
  });

  it('3. convite: o código aparece uma vez, o banco guarda só o resumo, e a prévia mostra só o necessário', async () => {
    const key = newOperationKey();
    const w = await ana.createFamilyInvite(key, fam, 'membro');
    expect(w.code).toMatch(INVITE_CODE_PATTERN);
    codes.bruno = w.code!;
    inviteIds.bruno = w.invite.id;
    expect(w.invite).toMatchObject({ contextId: fam, role: 'membro', createdBy: ANA, usedAt: null, cancelledAt: null });
    expect(Date.parse(w.invite.expiresAt) - Date.parse(w.invite.createdAt)).toBe(7 * 24 * 60 * 60 * 1000);
    // Repetir a chave devolve o convite sem o código; outro papel com a mesma chave é recusado.
    const again = await ana.createFamilyInvite(key, fam, 'membro');
    expect(again.code).toBeNull();
    expect(again.invite).toEqual(w.invite);
    expect(await err(ana.createFamilyInvite(key, fam, 'leitor'))).toBe('chave_reutilizada');
    // O titular lê os convites válidos; quem não é titular, não. O resumo do código não é lido por ninguém.
    expect((await ana.getFamily())!.invites).toEqual([w.invite]);
    expect(inviteLink(w.code!)).toBe(`https://app.clarevo.app.br/convite/${w.code}`);
    const direct = await sql(ANA).from('family_invites').select('id, role, used_at');
    expect(direct.error).toBeNull();
    expect(direct.data).toEqual([{ id: w.invite.id, role: 'membro', used_at: null }]);
    expect((await sql(ANA).from('family_invites').select('code_hash')).error).not.toBeNull();
    expect((await sql(ANA).from('family_invites').select('*')).error).not.toBeNull();
    expect((await sql(BRUNO).from('family_invites').select('id')).data).toEqual([]);
    // Recusas.
    expect(await err(bruno.createFamilyInvite(newOperationKey(), fam, 'membro'))).toBe('nao_encontrado');
    expect(await err(ana.createFamilyInvite(newOperationKey(), anaCtx, 'membro'))).toBe('contexto_invalido');
    expect(await err(ana.createFamilyInvite(newOperationKey(), fam, 'titular' as never))).toBe('papel_invalido');
    // Prévia: nome da Família, primeiro nome de quem convidou, papel e validade.
    expect(await bruno.previewFamilyInvite(w.code!)).toEqual({ familyName: 'Casa Lima', invitedBy: 'Ana', role: 'membro', expiresAt: w.invite.expiresAt });
    expect(await bruno.previewFamilyInvite(` ${w.code!.toUpperCase()} `)).toEqual(await bruno.previewFamilyInvite(w.code!));
    expect(inviteCodeHash(w.code)).toMatch(/^[0-9a-f]{64}$/);
    // A prévia não usa o convite.
    expect(await bruno.getFamily()).toBeNull();
  });

  it('4. convite que não vale: usado, cancelado, vencido, inexistente e malformado dizem o mesmo (convite_invalido)', async () => {
    const cancelled = await ana.createFamilyInvite(newOperationKey(), fam, 'membro');
    const cancelKey = newOperationKey();
    const done = await ana.cancelFamilyInvite(cancelKey, cancelled.invite.id);
    expect(done.cancelledAt).not.toBeNull();
    expect(await ana.cancelFamilyInvite(cancelKey, cancelled.invite.id)).toEqual(done);
    expect(await ana.cancelFamilyInvite(newOperationKey(), cancelled.invite.id)).toEqual(done);
    expect(await err(bruno.cancelFamilyInvite(newOperationKey(), cancelled.invite.id))).toBe('nao_encontrado');
    const expired = await ana.createFamilyInvite(newOperationKey(), fam, 'membro');
    // Vencer o convite: o banco de teste muda o relógio só aqui, com o titular de superusuário.
    const hash = inviteCodeHash(expired.code)!;
    await expireInvite(hash);
    for (const code of [cancelled.code!, expired.code!, 'b'.repeat(32), 'não é um código']) {
      expect(await err(davi.previewFamilyInvite(code))).toBe('convite_invalido');
      expect(await err(davi.acceptFamilyInvite(newOperationKey(), code))).toBe('convite_invalido');
    }
    // Eva não tem espaço pessoal (e-mail não confirmado): o aceite confere isso antes de olhar o código e responde igual para
    // qualquer um, também para o convite que ainda vale; a resposta não diz quais códigos existem.
    const eva = repoFor(EVA);
    for (const code of [codes.bruno!, cancelled.code!, expired.code!, 'b'.repeat(32)]) {
      expect(await err(eva.acceptFamilyInvite(newOperationKey(), code))).toBe('sem_permissao');
    }
    expect((await ana.getFamily())!.invites.map((i) => i.id)).toEqual([inviteIds.bruno]);
    expect((await ana.getFamily())!.invites.map((i) => i.id)).toEqual([inviteIds.bruno]);
  });

  it('5. aceitar: Bruno entra como membro, uma vez; o Pessoal de ninguém aparece; quem já tem Família não aceita', async () => {
    const key = newOperationKey();
    const joined = await bruno.acceptFamilyInvite(key, codes.bruno!);
    expect(joined).toMatchObject({ role: 'membro', invitedBy: 'Ana', context: { id: fam, name: 'Casa Lima' } });
    expect(await bruno.acceptFamilyInvite(key, codes.bruno!)).toEqual(joined);
    expect(await err(bruno.acceptFamilyInvite(newOperationKey(), codes.bruno!))).toBe('convite_invalido');
    expect(await err(carla.acceptFamilyInvite(newOperationKey(), codes.bruno!))).toBe('convite_invalido');
    // A mesma chave com outro código é recusada antes de olhar o código; uma chave nova com código que não existe é convite_invalido.
    expect(await err(bruno.acceptFamilyInvite(key, 'a'.repeat(32)))).toBe('chave_reutilizada');
    expect(await err(bruno.acceptFamilyInvite(newOperationKey(), 'a'.repeat(32)))).toBe('convite_invalido');
    const view = (await bruno.getFamily())!;
    expect(view.role).toBe('membro');
    expect(view.invites).toEqual([]);
    expect(names(view)).toEqual(['Ana:titular:ativo', 'Bruno:membro:ativo']);
    expect(view.members.find((m) => m.isMe)!.personId).toBe(BRUNO);
    expect(JSON.stringify(view)).not.toMatch(/@|Souza|Prado|Reis/);
    // O nome inteiro de outra pessoa não é lido, nem por quem divide a Família: persons só devolve a própria linha.
    expect((await sql(BRUNO).from('persons').select('id, display_name')).data).toEqual([{ id: BRUNO, display_name: 'Bruno' }]);
    expect((await sql(ANA).from('persons').select('id, display_name')).data).toEqual([{ id: ANA, display_name: 'Ana' }]);
    expect((await sql(BRUNO).from('persons').select('display_name').eq('id', ANA)).data).toEqual([]);
    expect((await ana.getFamily())!.invites).toEqual([]);
    // Davi tem Família própria: não aceita outro convite, e o convite continua valendo.
    const dv = await ana.createFamilyInvite(newOperationKey(), fam, 'leitor');
    expect(await err(davi.acceptFamilyInvite(newOperationKey(), dv.code!))).toBe('ja_em_familia');
    expect((await ana.getFamily())!.invites.map((i) => i.id)).toEqual([dv.invite.id]);
    await ana.cancelFamilyInvite(newOperationKey(), dv.invite.id);
    // Cada um vê só o que é seu: Bruno não lê o Pessoal da Ana.
    expect(await bruno.listRecords(anaCtx, '2026-10')).toEqual([]);
    expect(await bruno.listAccounts(anaCtx)).toEqual([]);
  });

  it('6. limite de 6 pessoas: pessoas ativas mais convites válidos; cancelar libera uma vaga', async () => {
    const created: { code: string; invite: FamilyInvite }[] = [];
    for (let i = 0; i < FAMILY_MAX_PEOPLE - 2; i += 1) {
      const w = await ana.createFamilyInvite(newOperationKey(), fam, i === 0 ? 'leitor' : 'membro');
      created.push({ code: w.code!, invite: w.invite });
    }
    expect(await err(ana.createFamilyInvite(newOperationKey(), fam, 'membro'))).toBe('familia_cheia');
    const overview = (await ana.getFamily())!;
    expect(seatsLeft(overview, Date.now())).toBe(0);
    await ana.cancelFamilyInvite(newOperationKey(), created[3]!.invite.id);
    expect(seatsLeft((await ana.getFamily())!, Date.now())).toBe(1);
    const [forCarla, forFabio] = created;
    codes.carla = forCarla!.code;
    codes.fabio = forFabio!.code;
    await carla.acceptFamilyInvite(newOperationKey(), codes.carla);
    await fabio.acceptFamilyInvite(newOperationKey(), codes.fabio);
    // Restam dois convites válidos e quatro pessoas ativas: 6.
    const full = (await ana.getFamily())!;
    expect(names(full)).toEqual(['Ana:titular:ativo', 'Bruno:membro:ativo', 'Carla:leitor:ativo', 'Fábio:membro:ativo']);
    expect(full.invites).toHaveLength(1);
    expect(seatsLeft(full, Date.now())).toBe(1);
    await ana.cancelFamilyInvite(newOperationKey(), full.invites[0]!.id);
    const fresh = (await ana.getFamily())!;
    expect(fresh.invites).toEqual([]);
    expect(seatsLeft(fresh, Date.now())).toBe(2);
  });

  it('7. na Família quem tem escrita anota, quem só vê lê, e quem é de fora não lê nem grava', async () => {
    famAccount = (await bruno.listAccounts(fam))[0]!.id;
    expect(famAccount).toBeTruthy();
    const casa = await bruno.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Mercado da casa', 15000));
    expect(casa).toMatchObject({ contextId: fam, createdBy: BRUNO });
    const seen = await ana.listRecords(fam, '2026-10');
    expect(seen.map((r) => r.id)).toEqual([casa.id]);
    expect((await carla.listRecords(fam, '2026-10')).map((r) => r.id)).toEqual([casa.id]);
    expect(await err(carla.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Intrusa')))).toBe('sem_permissao');
    expect(await err(davi.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Intruso')))).toBe('sem_permissao');
    expect(await davi.listRecords(fam, '2026-10')).toEqual([]);
    expect(await davi.getRecord(casa.id)).toBeNull();
    // Quem anota altera só o que anotou, salvo o titular ("editar de outras pessoas").
    expect(await err(fabio.updateRecord(newOperationKey(), casa.id, casa.version, record(famAccount, 'x')))).toBe('sem_permissao');
    const edited = await ana.updateRecord(newOperationKey(), casa.id, casa.version, record(famAccount, 'Mercado da casa', 16000));
    expect(edited.amountCents).toBe(16000);
    // Os totais do mês da Família seguem o mesmo cálculo do core.
    const s = summarizeMonth(await ana.listRecords(fam, '2026-10'), fam, '2026-10');
    expect([s.receivedCents, s.paidCents, s.differenceCents]).toEqual([0, 16000, -16000]);
    const { data } = await sql(ANA).rpc('month_totals', { p_context_id: fam, p_month: '2026-10-01' }).single();
    expect(Number((data as { paid_cents: number }).paid_cents)).toBe(16000);
    // Quem lê a Família e a autoria: "Bruno" para os outros; o primeiro nome só.
    const members = (await ana.getFamily())!.members;
    expect(authorLabel(members, casa.createdBy)).toBe('Bruno');
    expect(authorLabel((await bruno.getFamily())!.members, casa.createdBy)).toBe('Bruno (você)');
  });

  it('8. L-4: quem anota marca como paga a conta de outra pessoa; desfazer, só quem pagou ou o titular; alterar e excluir seguem a edição', async () => {
    const luz = (await ana.createCommitment(newOperationKey(), fam, { description: 'Luz da casa', amountCents: 12000, dueOn: '2026-10-15', category: null })).commitment;
    const pay = (id: string, version: number) => ({ accountId: famAccount, amountCents: 12000, paidOn: TODAY, category: null }) satisfies PaymentInput;
    const paid = await bruno.payCommitment(newOperationKey(), luz.id, luz.version, pay(luz.id, luz.version));
    expect(paid.commitment.status).toBe('quitado');
    expect(paid.record.createdBy).toBe(BRUNO);
    // Alterar e excluir seguem a edição; quem só vê e quem é de fora não pagam.
    expect(await err(bruno.updateCommitment(newOperationKey(), luz.id, paid.commitment.version, { description: 'Luz', amountCents: 100, dueOn: '2026-10-15', category: null }))).toBe('sem_permissao');
    expect(await err(bruno.deleteCommitment(newOperationKey(), luz.id, paid.commitment.version))).toBe('sem_permissao');
    expect(await err(fabio.undoCommitmentPayment(newOperationKey(), luz.id, paid.commitment.version))).toBe('sem_permissao');
    const open = (await ana.createCommitment(newOperationKey(), fam, { description: 'Água da casa', amountCents: 8000, dueOn: '2026-10-16', category: null })).commitment;
    expect(await err(carla.payCommitment(newOperationKey(), open.id, open.version, pay(open.id, open.version)))).toBe('sem_permissao');
    expect(await err(davi.payCommitment(newOperationKey(), open.id, open.version, pay(open.id, open.version)))).toBe('nao_encontrado');
    // O titular desfaz o pagamento de outra pessoa; quem pagou desfaz o próprio.
    const undone = await ana.undoCommitmentPayment(newOperationKey(), luz.id, paid.commitment.version);
    expect(undone.commitment.status).toBe('aberto');
    const again = await bruno.payCommitment(newOperationKey(), luz.id, undone.commitment.version, pay(luz.id, undone.commitment.version));
    const own = await bruno.undoCommitmentPayment(newOperationKey(), luz.id, again.commitment.version);
    expect(own.commitment.status).toBe('aberto');
    // O Pessoal da Ana não se paga por outra pessoa.
    const internet = (await ana.listCommitments(anaCtx, '2026-10'))[0]!;
    expect(await err(bruno.payCommitment(newOperationKey(), internet.id, internet.version, pay(internet.id, internet.version)))).toBe('nao_encontrado');
    // "Ainda a pagar" da Família: igual no core e no banco.
    const toPay = summarizeToPay(await ana.listCommitments(fam, '2026-10'), fam, '2026-10', TODAY);
    const { data } = await sql(ANA).rpc('month_to_pay', { p_context_id: fam, p_month: '2026-10-01' }).single();
    expect(Number((data as { to_pay_cents: number }).to_pay_cents)).toBe(toPay.toPayCents);
    expect(toPay.toPayCents).toBe(20000);
  });

  it('9. L-5: a renda de referência é da casa; quem só vê não grava; no Pessoal a regra é a de sempre', async () => {
    const OCT = '2026-10';
    const first = await ana.setIncomeReference(newOperationKey(), fam, OCT, 0, 500000, false);
    const byBruno = await bruno.setIncomeReference(newOperationKey(), fam, OCT, first.version, 520000, true);
    expect(byBruno).toMatchObject({ version: 2, amountCents: 520000, createdBy: ANA });
    expect(await err(carla.setIncomeReference(newOperationKey(), fam, OCT, 2, 1, false))).toBe('sem_permissao');
    expect(await err(carla.deleteIncomeReference(newOperationKey(), first.id, 2))).toBe('sem_permissao');
    expect(await err(davi.deleteIncomeReference(newOperationKey(), first.id, 2))).toBe('nao_encontrado');
    const gone = await fabio.deleteIncomeReference(newOperationKey(), first.id, 2);
    expect(gone).toMatchObject({ id: first.id, createdBy: ANA });
    expect(await ana.listIncomeReferences(fam)).toEqual([]);
    // O Pessoal da Ana: Bruno não grava nem exclui lá.
    expect(await err(bruno.setIncomeReference(newOperationKey(), anaCtx, OCT, 0, 100, false))).toBe('sem_permissao');
    const own = await ana.listIncomeReferences(anaCtx);
    if (own.length > 0) expect(await err(bruno.deleteIncomeReference(newOperationKey(), own[0]!.id, own[0]!.version))).toBe('nao_encontrado');
  });

  it('10. papéis: o titular muda; quem só vê passa a anotar e volta; as recusas', async () => {
    const k = newOperationKey();
    await ana.setMemberRole(k, fam, CARLA, 'membro');
    await ana.setMemberRole(k, fam, CARLA, 'membro');
    expect((await ana.getFamily())!.members.find((m) => m.personId === CARLA)!.role).toBe('membro');
    const mine = await carla.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Pão da Carla', 900));
    expect(mine.createdBy).toBe(CARLA);
    await ana.setMemberRole(newOperationKey(), fam, CARLA, 'leitor');
    expect(await err(carla.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Outro')))).toBe('sem_permissao');
    expect(await err(bruno.setMemberRole(newOperationKey(), fam, CARLA, 'membro'))).toBe('sem_permissao');
    expect(await err(ana.setMemberRole(newOperationKey(), fam, ANA, 'leitor'))).toBe('nao_sobre_si');
    expect(await err(ana.setMemberRole(newOperationKey(), fam, CARLA, 'titular' as never))).toBe('papel_invalido');
    expect(await err(ana.setMemberRole(newOperationKey(), fam, DAVI, 'leitor'))).toBe('nao_encontrado');
    expect(await err(ana.setMemberRole(k, fam, CARLA, 'leitor'))).toBe('chave_reutilizada');
  });

  it('11. sair e remover: o vínculo some na hora, o que a pessoa anotou continua e aparece como "ex-membro · Nome"', async () => {
    await fabio.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Café do Fábio', 700));
    const k = newOperationKey();
    await fabio.leaveFamily(k, fam);
    await fabio.leaveFamily(k, fam);
    expect(await fabio.getFamily()).toBeNull();
    expect(await fabio.listRecords(fam, '2026-10')).toEqual([]);
    expect(await err(fabio.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Depois')))).toBe('sem_permissao');
    expect(await err(fabio.leaveFamily(newOperationKey(), fam))).toBe('nao_encontrado');
    expect(await err(ana.leaveFamily(newOperationKey(), fam))).toBe('titular_nao_sai');
    expect(await err(fabio.leaveFamily(newOperationKey(), anaCtx))).toBe('nao_encontrado');
    const members = (await ana.getFamily())!.members;
    expect(names((await ana.getFamily())!)).toEqual(['Ana:titular:ativo', 'Bruno:membro:ativo', 'Carla:leitor:ativo', 'Fábio:membro:ex-membro']);
    const cafe = (await ana.listRecords(fam, '2026-10')).find((r) => r.description === 'Café do Fábio')!;
    expect(authorLabel(members, cafe.createdBy)).toBe('ex-membro · Fábio');
    expect(members.find((m) => m.personId === FABIO)!.leftAt).not.toBeNull();
    // Remover: só o titular, nunca sobre si; a pessoa perde a leitura na hora.
    expect(await err(bruno.removeFamilyMember(newOperationKey(), fam, CARLA))).toBe('sem_permissao');
    expect(await err(ana.removeFamilyMember(newOperationKey(), fam, ANA))).toBe('nao_sobre_si');
    expect(await err(ana.removeFamilyMember(newOperationKey(), fam, FABIO))).toBe('nao_encontrado');
    const rk = newOperationKey();
    await ana.removeFamilyMember(rk, fam, CARLA);
    await ana.removeFamilyMember(rk, fam, CARLA);
    expect(await carla.getFamily()).toBeNull();
    expect(await carla.listRecords(fam, '2026-10')).toEqual([]);
    // Os ex-membros vêm na ordem em que saíram.
    expect(names((await ana.getFamily())!)).toEqual(['Ana:titular:ativo', 'Bruno:membro:ativo', 'Fábio:membro:ex-membro', 'Carla:leitor:ex-membro']);
    // Quem saiu pode voltar por um novo convite, e o vínculo é o mesmo.
    const back = await ana.createFamilyInvite(newOperationKey(), fam, 'membro');
    const rejoined = await fabio.acceptFamilyInvite(newOperationKey(), back.code!);
    expect(rejoined.role).toBe('membro');
    expect((await fabio.listRecords(fam, '2026-10')).some((r) => r.description === 'Café do Fábio')).toBe(true);
    await fabio.leaveFamily(newOperationKey(), fam);
  });

  it('12. passar a titularidade: quem era titular vira membro, o convite pendente continua e some quando ela sai', async () => {
    const pending = await ana.createFamilyInvite(newOperationKey(), fam, 'membro');
    expect(await err(ana.transferFamilyOwnership(newOperationKey(), fam, ANA))).toBe('nao_sobre_si');
    expect(await err(ana.transferFamilyOwnership(newOperationKey(), fam, CARLA))).toBe('nao_encontrado');
    expect(await err(bruno.transferFamilyOwnership(newOperationKey(), fam, BRUNO))).toBe('sem_permissao');
    const k = newOperationKey();
    await ana.transferFamilyOwnership(k, fam, BRUNO);
    await ana.transferFamilyOwnership(k, fam, BRUNO);
    expect(names((await bruno.getFamily())!).slice(0, 2)).toEqual(['Bruno:titular:ativo', 'Ana:membro:ativo']);
    expect((await ana.getFamily())!.role).toBe('membro');
    // O novo titular vê o convite pendente e a ex-titular já não convida nem remove.
    expect((await bruno.getFamily())!.invites.map((i) => i.id)).toEqual([pending.invite.id]);
    expect(await err(ana.createFamilyInvite(newOperationKey(), fam, 'membro'))).toBe('sem_permissao');
    expect(await err(ana.cancelFamilyInvite(newOperationKey(), pending.invite.id))).toBe('sem_permissao');
    // O titular novo edita o que é de outras pessoas.
    const mercado = (await bruno.listRecords(fam, '2026-10')).find((r) => r.description === 'Mercado da casa')!;
    await bruno.updateRecord(newOperationKey(), mercado.id, mercado.version, record(famAccount, 'Mercado da casa', 15500));
    await ana.leaveFamily(newOperationKey(), fam);
    expect(await ana.getFamily()).toBeNull();
    expect(await err(davi.previewFamilyInvite(pending.code!))).toBe('convite_invalido');
    expect((await bruno.getFamily())!.invites).toEqual([]);
    // Ana pode abrir uma Família própria.
    expect((await ana.createFamily(newOperationKey(), 'Casa da Ana')).role).toBe('titular');
    await ana.endFamily(newOperationKey(), (await ana.getFamily())!.context.id);
  });

  it('13. encerrar: só o titular e só sem outra pessoa ativa; os dados ficam guardados, sem leitura por ninguém', async () => {
    expect(await err(bruno.endFamily(newOperationKey(), anaCtx))).toBe('nao_encontrado');
    const overview = (await bruno.getFamily())!;
    expect(names(overview).filter((n) => n.endsWith(':ativo'))).toEqual(['Bruno:titular:ativo']);
    const last = await bruno.createFamilyInvite(newOperationKey(), fam, 'leitor');
    const k = newOperationKey();
    await bruno.endFamily(k, fam);
    await bruno.endFamily(k, fam);
    for (const who of [bruno, ana, carla, fabio, davi]) {
      expect(who === davi ? (await who.getFamily())?.context.id !== fam : (await who.getFamily()) === null || (await who.getFamily())!.context.id !== fam).toBe(true);
      expect(await who.listRecords(fam, '2026-10')).toEqual([]);
      expect(await who.listAccounts(fam)).toEqual([]);
    }
    expect(await err(davi.acceptFamilyInvite(newOperationKey(), last.code!))).toBe('convite_invalido');
    expect(await err(bruno.createFamilyInvite(newOperationKey(), fam, 'membro'))).toBe('nao_encontrado');
    expect(await err(bruno.createRecord(newOperationKey(), fam, 'despesa', record(famAccount, 'Depois')))).toBe('sem_permissao');
    expect((await bruno.createFamily(newOperationKey(), 'Casa Dias')).role).toBe('titular');
    // Os dados seguem no banco (leitura de superusuário), e a Família está marcada como encerrada.
    expect(await famRows(fam)).toMatchObject({ ended: true, records: 3, memberships: 0 });
  });

  it('14. sem sessão e gravação direta: nada é lido nem gravado fora das funções', async () => {
    const anon = clientFor(null);
    for (const [fn, args] of [
      ['create_family', { p_name: 'Casa', p_key: newOperationKey() }],
      ['create_family_invite', { p_context: fam, p_role: 'membro', p_key: newOperationKey() }],
      ['cancel_family_invite', { p_invite: randomUUID(), p_key: newOperationKey() }],
      ['preview_family_invite', { p_code: 'b'.repeat(32) }],
      ['accept_family_invite', { p_code: 'b'.repeat(32), p_key: newOperationKey() }],
      ['leave_family', { p_context: fam, p_key: newOperationKey() }],
      ['remove_family_member', { p_context: fam, p_person: ANA, p_key: newOperationKey() }],
      ['set_member_role', { p_context: fam, p_person: ANA, p_role: 'leitor', p_key: newOperationKey() }],
      ['transfer_family_ownership', { p_context: fam, p_person: ANA, p_key: newOperationKey() }],
      ['end_family', { p_context: fam, p_key: newOperationKey() }],
    ] as const) {
      const r = await anon.rpc(fn, args as Record<string, unknown>);
      expect(r.error, fn).not.toBeNull();
    }
    expect((await anon.from('family_invites').select('id')).error).not.toBeNull();
    expect((await anon.from('family_member_items').select('person_id')).error).not.toBeNull();
    const db = sql(BRUNO);
    expect((await db.from('family_invites').insert({ context_id: fam, created_by: BRUNO, role: 'membro', code_hash: 'a'.repeat(64), expires_at: '2030-01-01T00:00:00Z' })).error).not.toBeNull();
    expect((await db.from('family_invites').update({ cancelled_at: '2030-01-01T00:00:00Z' }).eq('context_id', fam)).error).not.toBeNull();
    expect((await db.from('context_memberships').update({ can_write: true }).eq('person_id', BRUNO)).error).not.toBeNull();
    expect((await db.from('context_memberships').update({ revoked_at: null }).eq('context_id', fam)).error).not.toBeNull();
    expect((await db.from('context_memberships').delete().eq('context_id', fam)).error).not.toBeNull();
    expect((await db.from('financial_contexts').update({ ended_at: null }).eq('id', fam)).error).not.toBeNull();
    expect((await db.from('financial_contexts').insert({ kind: 'familia', name: 'Intrusa', owner_person_id: BRUNO })).error).not.toBeNull();
    // A tradução mantém a promessa do texto.
    expect(FAMILY_TEXT.privacy).toContain('ninguém da Família');
  });

  it('15. concorrência: titularidade, remoção, papel, convite, cancelamento e encerramento ao mesmo tempo nunca deixam a Família sem titular', async () => {
    // Ana abre outra Família (já não tem uma), convida Carla e deixa um convite pendente para o cancelamento.
    const house = (await ana.createFamily(newOperationKey(), 'Casa Rocha')).context.id;
    const toCarla = await ana.createFamilyInvite(newOperationKey(), house, 'membro');
    await carla.acceptFamilyInvite(newOperationKey(), toCarla.code!);
    const pending = await ana.createFamilyInvite(newOperationKey(), house, 'leitor');
    const titulars = () => Number(adminSql(`select count(*) from public.context_memberships where context_id = '${house}' and role = 'titular' and revoked_at is null`));
    expect(titulars()).toBe(1);

    // Uma sessão separada segura a trava da Família. As seis chamadas entram na fila UMA DE CADA VEZ (esperando a anterior chegar à
    // trava), então a ordem de execução é a da fila: a titularidade passa para Carla primeiro. Cada chamada seguinte confere o
    // titular só depois de ganhar a trava, já com o resultado da primeira: Ana já não é titular e todas respondem sem_permissao.
    // (Com a conferência antes da trava, a remoção tiraria Carla, que já era titular, e a Família ficaria sem titular.)
    const holder = spawn('psql', ['-v', 'ON_ERROR_STOP=1', '-qAt', '-d', process.env.CLAREVO_DB!], { stdio: ['pipe', 'ignore', 'inherit'] });
    const advisory = (granted: boolean) => Number(adminSql(`select count(*) from pg_locks where locktype = 'advisory' and ${granted ? '' : 'not '}granted`));
    const until = async (check: () => boolean, what: string) => {
      const start = Date.now();
      while (!check()) {
        if (Date.now() - start > 20000) throw new Error(`tempo esgotado esperando: ${what}`);
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
    };
    try {
      holder.stdin.write(`select pg_advisory_lock(hashtext('familia:c:${house}'));\n`);
      await until(() => advisory(true) === 1, 'a sessão de apoio segurar a trava da Família');

      const calls: [string, () => Promise<unknown>][] = [
        ['passar a titularidade', () => ana.transferFamilyOwnership(newOperationKey(), house, CARLA)],
        ['remover', () => ana.removeFamilyMember(newOperationKey(), house, CARLA)],
        ['mudar o papel', () => ana.setMemberRole(newOperationKey(), house, CARLA, 'leitor')],
        ['convidar', () => ana.createFamilyInvite(newOperationKey(), house, 'membro')],
        ['cancelar o convite', () => ana.cancelFamilyInvite(newOperationKey(), pending.invite.id)],
        ['encerrar', () => ana.endFamily(newOperationKey(), house)],
      ];
      const outcomes: Promise<string | null>[] = [];
      for (const [i, [name, run]] of calls.entries()) {
        outcomes.push(err(run()));
        await until(() => advisory(false) === i + 1, `${name} chegar à trava da Família`);
      }
      holder.stdin.end();
      expect(await Promise.all(outcomes)).toEqual([null, 'sem_permissao', 'sem_permissao', 'sem_permissao', 'sem_permissao', 'sem_permissao']);
    } finally {
      holder.stdin.end();
      holder.kill();
    }

    // Sobrou um titular ativo, Carla; Ana é membro; nada mais mudou (nenhum convite novo, o pendente não foi cancelado, a Família segue ativa).
    expect(titulars()).toBe(1);
    const view = (await carla.getFamily())!;
    expect(names(view)).toEqual(['Carla:titular:ativo', 'Ana:membro:ativo']);
    expect(view.invites.map((i) => i.id)).toEqual([pending.invite.id]);
    expect((await ana.getFamily())!.role).toBe('membro');
    expect((await famRows(house)).ended).toBe(false);
  });
});

describe('conversor da Família', () => {
  // Sem rede: os argumentos de cada função, a leitura das linhas, a recusa de linha incoerente e os códigos de erro novos.
  const calls: [string, Record<string, unknown>][] = [];
  const ctxRow = { id: 'fam1', name: 'Casa Lima', created_at: '2026-10-07T12:00:00Z' };
  const member = (over: Record<string, unknown> = {}) => ({
    person_id: 'p1', first_name: 'Ana', role: 'titular', status: 'ativo', is_me: true, joined_at: '2026-10-07T12:00:00Z', left_at: null, ...over,
  });
  const inviteRow = { id: 'i1', context_id: 'fam1', role: 'membro', created_by: 'p1', expires_at: '2026-10-14T12:00:00Z', used_at: null, cancelled_at: null, created_at: '2026-10-07T12:00:00Z' };
  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'is', 'gt', 'in', 'order', 'range', 'limit', 'maybeSingle']) q[m] = () => q;
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table] ?? null, error: null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));
  const joined = { context: { id: 'fam1', name: 'Casa Lima', created_at: '2026-10-07T12:00:00Z', ended_at: null }, role: 'titular' };

  it('argumentos das nove funções e da prévia, com os nomes de parâmetro da especificação (a chave por último)', async () => {
    calls.length = 0;
    const repo = fake({
      create_family: joined,
      create_family_invite: { invite: inviteRow, code: '0123456789abcdef0123456789abcdef' },
      cancel_family_invite: { invite: { ...inviteRow, cancelled_at: '2026-10-08T00:00:00Z' } },
      preview_family_invite: { family_name: 'Casa Lima', invited_by: 'Ana', role: 'membro', expires_at: '2026-10-14T12:00:00Z' },
      accept_family_invite: { ...joined, role: 'membro', invited_by: 'Ana' },
    });
    expect(await repo.createFamily('chave-0001', 'Casa Lima')).toEqual({ context: { id: 'fam1', name: 'Casa Lima', createdAt: '2026-10-07T12:00:00Z' }, role: 'titular', invitedBy: null });
    expect(await repo.createFamilyInvite('chave-0002', 'fam1', 'membro')).toEqual({
      invite: { id: 'i1', contextId: 'fam1', role: 'membro', createdBy: 'p1', expiresAt: '2026-10-14T12:00:00Z', usedAt: null, cancelledAt: null, createdAt: '2026-10-07T12:00:00Z' },
      code: '0123456789abcdef0123456789abcdef',
    });
    expect((await repo.cancelFamilyInvite('chave-0003', 'i1')).cancelledAt).toBe('2026-10-08T00:00:00Z');
    expect(await repo.previewFamilyInvite(' 0123456789ABCDEF0123456789abcdef ')).toEqual({ familyName: 'Casa Lima', invitedBy: 'Ana', role: 'membro', expiresAt: '2026-10-14T12:00:00Z' });
    expect(await repo.acceptFamilyInvite('chave-0004', '0123456789abcdef0123456789abcdef')).toMatchObject({ role: 'membro', invitedBy: 'Ana' });
    await repo.leaveFamily('chave-0005', 'fam1');
    await repo.removeFamilyMember('chave-0006', 'fam1', 'p2');
    await repo.setMemberRole('chave-0007', 'fam1', 'p2', 'leitor');
    await repo.transferFamilyOwnership('chave-0008', 'fam1', 'p2');
    await repo.endFamily('chave-0009', 'fam1');
    expect(calls).toEqual([
      ['create_family', { p_name: 'Casa Lima', p_key: 'chave-0001' }],
      ['create_family_invite', { p_context: 'fam1', p_role: 'membro', p_key: 'chave-0002' }],
      ['cancel_family_invite', { p_invite: 'i1', p_key: 'chave-0003' }],
      ['preview_family_invite', { p_code: '0123456789abcdef0123456789abcdef' }],
      ['accept_family_invite', { p_code: '0123456789abcdef0123456789abcdef', p_key: 'chave-0004' }],
      ['leave_family', { p_context: 'fam1', p_key: 'chave-0005' }],
      ['remove_family_member', { p_context: 'fam1', p_person: 'p2', p_key: 'chave-0006' }],
      ['set_member_role', { p_context: 'fam1', p_person: 'p2', p_role: 'leitor', p_key: 'chave-0007' }],
      ['transfer_family_ownership', { p_context: 'fam1', p_person: 'p2', p_key: 'chave-0008' }],
      ['end_family', { p_context: 'fam1', p_key: 'chave-0009' }],
    ]);
  });

  it('código fora do formato vira convite_invalido sem ir à rede; a repetição do convite vem sem o código', async () => {
    calls.length = 0;
    const repo = fake({ create_family_invite: { invite: inviteRow, code: null } });
    for (const bad of ['', 'abc', 'x'.repeat(32), '0123456789abcdef0123456789abcdef0']) {
      expect(await failure(repo.previewFamilyInvite(bad))).toEqual(['convite_invalido', 'convite_invalido', null]);
      expect(await failure(repo.acceptFamilyInvite('chave-0010', bad))).toEqual(['convite_invalido', 'convite_invalido', null]);
    }
    expect(calls).toEqual([]);
    expect((await repo.createFamilyInvite('chave-0011', 'fam1', 'membro')).code).toBeNull();
    // Um código com formato errado na resposta é defeito, não recusa.
    expect(await failure(fake({ create_family_invite: { invite: inviteRow, code: 'curto' } }).createFamilyInvite('chave-0012', 'fam1', 'membro'))).toEqual(['desconhecido', 'convite_inconsistente', null]);
  });

  it('getFamily lê o contexto, as pessoas (ativas primeiro, o titular no topo, ex-membros depois) e, só para o titular, os convites', async () => {
    const rows = [
      member({ person_id: 'p9', first_name: 'Carla', role: 'leitor', status: 'ex-membro', is_me: false, left_at: '2026-10-09T00:00:00Z', joined_at: '2026-10-02T00:00:00Z' }),
      member({ person_id: 'p2', first_name: 'Bruno', role: 'membro', is_me: false, joined_at: '2026-10-08T00:00:00Z' }),
      member(),
    ];
    const f = (await fake({}, { financial_contexts: [ctxRow], family_member_items: rows, family_invites: [inviteRow] }).getFamily())!;
    expect(f.context).toEqual({ id: 'fam1', name: 'Casa Lima', createdAt: '2026-10-07T12:00:00Z' });
    expect(f.role).toBe('titular');
    expect(f.members.map((m) => `${m.firstName}:${m.role}:${m.status}`)).toEqual(['Ana:titular:ativo', 'Bruno:membro:ativo', 'Carla:leitor:ex-membro']);
    expect(f.invites.map((i) => i.id)).toEqual(['i1']);
    // Quem não é titular não lê convites: a lista vem vazia mesmo que a tabela devolvesse linhas.
    const asMember = (await fake({}, { financial_contexts: [ctxRow], family_member_items: [member({ person_id: 'p1', role: 'membro' }), member({ person_id: 'p2', first_name: 'Bruno', is_me: false })], family_invites: [inviteRow] }).getFamily())!;
    expect(asMember.role).toBe('membro');
    expect(asMember.invites).toEqual([]);
    // Quem não tem nome para mostrar vem com o rótulo neutro do banco ("Pessoa da Família"), o único primeiro nome com espaço que vale.
    const neutral = (await fake({}, { financial_contexts: [ctxRow], family_member_items: [member(), member({ person_id: 'p3', first_name: 'Pessoa da Família', role: 'membro', is_me: false })] }).getFamily())!;
    expect(neutral.members.map((m) => m.firstName)).toEqual(['Ana', FAMILY_NEUTRAL_NAME]);
    // Sem contexto legível, sem Família; sem linha "eu" ativa, também.
    expect(await fake({}, { financial_contexts: [] }).getFamily()).toBeNull();
    expect(await fake({}, { financial_contexts: [ctxRow], family_member_items: [member({ is_me: false })] }).getFamily()).toBeNull();
  });

  it('linha incoerente é recusada: papel, situação, primeiro nome e datas', async () => {
    const bad: Record<string, unknown>[] = [
      { role: 'dono' },
      { status: 'suspenso' },
      { first_name: '' },
      { first_name: 'Ana Lima' },
      { first_name: 'ana@exemplo.test' },
      { first_name: 'Pessoa da Familia' },
      { first_name: 'Pessoa da Família Lima' },
      { status: 'ex-membro' },
      { status: 'ativo', left_at: '2026-10-09T00:00:00Z' },
    ];
    for (const over of bad) {
      expect(await failure(fake({}, { financial_contexts: [ctxRow], family_member_items: [member(over)] }).getFamily())).toEqual(['desconhecido', 'familia_inconsistente', null]);
    }
    for (const row of [{ ...inviteRow, role: 'titular' }, { ...inviteRow, id: undefined }, null]) {
      expect(await failure(fake({ cancel_family_invite: { invite: row } }).cancelFamilyInvite('chave-0020', 'i1'))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    }
    for (const data of [null, { role: 'titular' }, { ...joined, role: 'dono' }, { ...joined, context: { ...joined.context, id: 7 } }]) {
      expect(await failure(fake({ create_family: data }).createFamily('chave-0021', 'Casa'))).toEqual(['desconhecido', 'familia_inconsistente', null]);
    }
    expect(await failure(fake({ preview_family_invite: { family_name: 'Casa', invited_by: 'Ana', role: 'titular', expires_at: 'x' } }).previewFamilyInvite('0123456789abcdef0123456789abcdef'))).toEqual(['desconhecido', 'convite_inconsistente', null]);
  });

  it('as dez recusas novas voltam com o próprio nome, sem o detalhe do banco', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of [
        'nome_da_familia_invalido', 'ja_em_familia', 'familia_cheia', 'convite_invalido', 'convite_ja_usado', 'papel_invalido', 'titular_nao_sai', 'nao_sobre_si',
        'contexto_invalido', 'familia_com_membros',
      ] as const) {
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
          expect(await failure(repo.createFamily('chave-4001', 'Casa'))).toEqual([code, code, null]);
          expect(await failure(repo.acceptFamilyInvite('chave-4002', '0123456789abcdef0123456789abcdef'))).toEqual([code, code, null]);
          expect(await failure(repo.leaveFamily('chave-4003', 'fam1'))).toEqual([code, code, null]);
          expect(await failure(repo.getFamily())).toEqual([code, code, null]);
        }
      }
      expect(await failure(fake({}, {}, { message: 'permission denied for table family_invites', code: '42501' }).getFamily())).toEqual(['sem_permissao', 'sem_permissao', null]);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});


/** O psql do banco descartável sem lançar: o que as funções da equipe Clarevo (clarevo_staff_*) devolvem ou o erro que dão. */
function staffSql(sql: string): { ok: boolean; out: string } {
  const db = process.env.CLAREVO_DB;
  if (!db) throw new Error('CLAREVO_DB não definido: rode pelo run_api.sh (npm run test:api)');
  const r = spawnSync('psql', ['-v', 'ON_ERROR_STOP=1', '-qAt', '-d', db, '-c', sql], { encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.status === 0 ? r.stdout : r.stderr).trim() };
}

describe('API real: Empresas (Ciclo M, D-056)', () => {
  // Ana administra a Empresa Alfa (6 vagas, plano individual, sem fim); Davi administra a Empresa Beta e também recebe o benefício da
  // Alfa. Bruno, Carla, Davi, Fábio, Gil e Hana recebem convites da Alfa. Eva não confirmou o e-mail. As empresas nascem como na
  // produção: pela equipe Clarevo, com as funções clarevo_staff_* (aqui, o psql do banco descartável). Roda no fim e só mexe em
  // licenças e direitos de plano: nenhum bloco anterior muda. Pessoas e empresas FICTÍCIAS.
  const GIL = '00000000-0000-0000-0000-0000000001a1';
  const HANA = '00000000-0000-0000-0000-0000000001b1';
  const ana = repoFor(ANA);
  const bruno = repoFor(BRUNO);
  const carla = repoFor(CARLA);
  const davi = repoFor(DAVI);
  const fabio = repoFor(FABIO);
  const eva = repoFor(EVA);
  const gil = repoFor(GIL);
  const hana = repoFor(HANA);
  const sql = (who: string) => clientFor(who);
  let alfa = { org: '', contract: '' };
  let beta = { org: '', contract: '' };
  const codes: Record<string, string> = {};
  const licenseIds: Record<string, string> = {};
  const failWith = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.detail ?? null] : String(e)));
  const staff = (query: string) => {
    const r = staffSql(query);
    if (!r.ok) throw new Error(r.out);
    return JSON.parse(r.out) as Record<string, string>;
  };
  const licensesOf = async (who: SupabaseRepository, org: string) => (await who.listAdministeredCompanies()).find((o) => o.organization.id === org)!.licenses;
  const byEmail = async (who: SupabaseRepository, org: string, email: string) => (await licensesOf(who, org)).filter((l) => l.email === email);
  const count = (query: string) => Number(adminSql(query));
  const emailsOf = (r: { results: { email: string }[] }) => r.results.map((x) => x.email);
  /** A recusa é de privilégio (permission denied, 42501), não só "algum erro". */
  const denied = (error: { message?: string; code?: string } | null, label: string) => {
    expect(error?.message, label).toMatch(/permission denied/);
    expect(error?.code, label).toBe('42501');
  };

  beforeAll(async () => {
    adminSql(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
         ('${GIL}', 'Gil@Exemplo.Test', now(), '{"display_name":"Gil Prado"}'),
         ('${HANA}', 'hana@exemplo.test', now(), '{"display_name":"Hana Reis"}')`,
    );
    for (const r of [gil, hana]) await r.ensurePersonalSpace('Conta principal');
    // A equipe Clarevo cadastra: nome com espaços, e-mail com maiúsculas e espaços.
    const a = staff(`select public.clarevo_staff_create_organization('  Empresa Alfa ', 6, 'individual', '2026-10-01', null, ' ANA@Exemplo.test ')`);
    alfa = { org: a.organization_id!, contract: a.contract_id! };
    expect(a.admin_person_id).toBe(ANA);
    const b = staff(`select public.clarevo_staff_create_organization('Empresa Beta', 3, 'familiar', '2026-09-01', '2027-12-31', 'davi@exemplo.test')`);
    beta = { org: b.organization_id!, contract: b.contract_id! };
  });

  it('1. a equipe cadastra a empresa; ninguém mais cadastra nem vira administradora; quem administra vê só a sua', async () => {
    // As funções da equipe recusam o que não é cadastro possível.
    for (const [query, expected] of [
      [`select public.clarevo_staff_create_organization('Empresa Nova', 3, 'individual', '2026-10-01', null, 'ninguem@exemplo.test')`, 'administrador_sem_conta'],
      [`select public.clarevo_staff_create_organization('Empresa Nova', 3, 'individual', '2026-10-01', null, 'eva@exemplo.test')`, 'administrador_sem_conta'],
      [`select public.clarevo_staff_create_organization('Empresa Nova', 3, 'individual', '2026-10-01', null, 'isto não é e-mail')`, 'email_invalido'],
      [`select public.clarevo_staff_create_organization('empresa ALFA', 3, 'individual', '2026-10-01', null, 'ana@exemplo.test')`, 'organizacao_ja_existe'],
      [`select public.clarevo_staff_add_org_admin('${randomUUID()}', 'ana@exemplo.test')`, 'organizacao_nao_encontrada'],
      [`select public.clarevo_staff_update_contract('${randomUUID()}', 3, null)`, 'contrato_nao_encontrado'],
    ] as const) {
      const r = staffSql(query);
      expect(r.ok, query).toBe(false);
      expect(r.out, query).toContain(expected);
    }
    // Nada ficou pela metade: duas organizações, uma administradora cada.
    expect(count(`select count(*) from public.organizations`)).toBe(2);
    expect(count(`select count(*) from public.organization_admins`)).toBe(2);
    // Cadastrar de novo a mesma administradora não duplica nada.
    expect(staff(`select public.clarevo_staff_add_org_admin('${alfa.org}', 'ANA@exemplo.test')`)).toMatchObject({ already_admin: true, admin_person_id: ANA });
    expect(count(`select count(*) from public.organization_admins`)).toBe(2);

    // Quem usa o app não executa nenhuma delas, nem cadastra empresa, contrato ou administradora direto.
    for (const who of [clientFor(null), sql(ANA), sql(BRUNO)]) {
      for (const [fn, args] of [
        ['clarevo_staff_create_organization', { p_name: 'X', p_seats: 1, p_plan: 'individual', p_starts_on: '2026-10-01', p_ends_on: null, p_admin_email: 'ana@exemplo.test' }],
        ['clarevo_staff_add_org_admin', { p_org: alfa.org, p_admin_email: 'bruno@exemplo.test' }],
        ['clarevo_staff_update_contract', { p_contract: alfa.contract, p_seats: 99, p_ends_on: null }],
        ['clarevo_staff_find_admin', { p_email: 'bruno@exemplo.test' }],
      ] as const) {
        denied((await who.rpc(fn, args as Record<string, unknown>)).error, fn);
      }
    }
    denied((await sql(ANA).from('organizations').insert({ name: 'Minha empresa' })).error, 'organizations insert');
    denied((await sql(BRUNO).from('organization_admins').insert({ organization_id: alfa.org, person_id: BRUNO })).error, 'organization_admins insert');
    denied((await sql(ANA).from('benefit_contracts').insert({ organization_id: alfa.org, seats: 999, plan: 'individual', starts_on: '2026-10-01' })).error, 'benefit_contracts insert');
    denied((await sql(ANA).from('benefit_contracts').update({ seats: 999 }).eq('id', alfa.contract)).error, 'benefit_contracts update');
    expect(count(`select seats from public.benefit_contracts where id = '${alfa.contract}'`)).toBe(6);

    // Cada administradora lê só a própria organização; quem não administra nada não lê nenhuma.
    expect(await ana.listAdministeredCompanies()).toEqual([
      {
        organization: { id: alfa.org, name: 'Empresa Alfa' },
        contracts: [{ id: alfa.contract, organizationId: alfa.org, seats: 6, plan: 'individual', startsOn: '2026-10-01', endsOn: null }],
        licenses: [],
        demo: false,
      },
    ]);
    expect(await davi.listAdministeredCompanies()).toEqual([
      {
        organization: { id: beta.org, name: 'Empresa Beta' },
        contracts: [{ id: beta.contract, organizationId: beta.org, seats: 3, plan: 'familiar', startsOn: '2026-09-01', endsOn: '2027-12-31' }],
        licenses: [],
        demo: false,
      },
    ]);
    for (const who of [bruno, carla, fabio, eva, gil]) expect(await who.listAdministeredCompanies()).toEqual([]);
    for (const who of [ana, bruno, davi]) expect(await who.getMyBenefit()).toBeNull();
    expect((await sql(BRUNO).from('organizations').select('id, name')).data).toEqual([]);
    expect((await sql(BRUNO).from('benefit_contracts').select('id')).data).toEqual([]);
    expect((await sql(BRUNO).from('organization_admins').select('person_id')).data).toEqual([]);
  });

  it('2. convidar: e-mails normalizados e sem repetidos, um código por pessoa, e a repetição da chave devolve o mesmo resultado sem os códigos', async () => {
    const key = newOperationKey();
    const emails = [' BRUNO@Exemplo.test ', 'carla@exemplo.test', 'bruno@exemplo.test', 'davi@exemplo.test', 'fabio@exemplo.test'];
    const w = await ana.inviteLicenses(key, alfa.contract, emails);
    expect(w).toMatchObject({ contractId: alfa.contract, seats: 6, inUse: 4 });
    expect(emailsOf(w)).toEqual(['bruno@exemplo.test', 'carla@exemplo.test', 'davi@exemplo.test', 'fabio@exemplo.test']);
    for (const r of w.results) {
      expect(r.outcome).toBe('convidada');
      expect(r.code).toMatch(LICENSE_CODE_PATTERN);
      expect(r.license).toMatchObject({ contractId: alfa.contract, email: r.email, status: 'convidada', activatedAt: null, endedAt: null, cancelledAt: null });
      codes[r.email.split('@')[0]!] = r.code!;
      licenseIds[r.email.split('@')[0]!] = r.license.id;
      // O banco guarda só o resumo SHA-256: o código não está em nenhuma linha de licenças nem de operações.
      expect(count(`select count(*) from public.licenses where code_hash = '${licenseCodeHash(r.code)}'`)).toBe(1);
      expect(count(`select count(*) from public.licenses l where l::text like '%${r.code}%'`)).toBe(0);
      expect(count(`select count(*) from public.record_operations o where o::text like '%${r.code}%'`)).toBe(0);
    }
    expect(new Set(Object.values(codes)).size).toBe(4);
    expect(licenseLink(codes.bruno!)).toBe(`https://app.clarevo.app.br/beneficio/${codes.bruno}`);

    // Repetir a chave: as mesmas licenças, sem código algum; outra lista com a mesma chave é recusada.
    const again = await ana.inviteLicenses(key, alfa.contract, emails);
    expect(again.results.map((r) => [r.email, r.outcome, r.code, r.license.id])).toEqual(w.results.map((r) => [r.email, r.outcome, null, r.license.id]));
    expect(again).toMatchObject({ seats: 6, inUse: 4 });
    expect(await err(ana.inviteLicenses(key, alfa.contract, ['outra@exemplo.test']))).toBe('chave_reutilizada');

    // Quem não administra a Alfa (inclusive a administradora da Beta) não convida e não descobre nada.
    expect(await err(bruno.inviteLicenses(newOperationKey(), alfa.contract, ['x1@exemplo.test']))).toBe('nao_encontrado');
    expect(await err(davi.inviteLicenses(newOperationKey(), alfa.contract, ['x1@exemplo.test']))).toBe('nao_encontrado');
    expect(await err(ana.inviteLicenses(newOperationKey(), randomUUID(), ['x1@exemplo.test']))).toBe('nao_encontrado');
    expect(await err(ana.inviteLicenses(newOperationKey(), beta.contract, ['x1@exemplo.test']))).toBe('nao_encontrado');

    // Recusas de lista: e-mail inválido (com a posição), lista vazia e lista grande demais. Nada é gravado.
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['gil@exemplo.test', 'sem-arroba']))).toEqual(['email_invalido', 'item=2']);
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['   ']))).toEqual(['email_invalido', 'item=1']);
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, []))).toEqual(['itens_invalidos', null]);
    const many = Array.from({ length: LICENSE_BATCH_MAX + 1 }, (_, i) => `pessoa${i}@exemplo.test`);
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, many))).toEqual(['itens_invalidos', null]);
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}'`)).toBe(4);

    // Vagas: sobram duas; três novas e-mails não cabem (tudo ou nada); dois cabem; depois nenhuma, mas quem já tem convite volta como já convidado.
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['gil@exemplo.test', 'hana@exemplo.test', 'ivo@exemplo.test']))).toEqual(['vagas_insuficientes', 'disponiveis=2']);
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}'`)).toBe(4);
    const two = await ana.inviteLicenses(newOperationKey(), alfa.contract, ['gil@exemplo.test', 'Hana@exemplo.test']);
    expect(two).toMatchObject({ seats: 6, inUse: 6 });
    for (const r of two.results) {
      codes[r.email.split('@')[0]!] = r.code!;
      licenseIds[r.email.split('@')[0]!] = r.license.id;
    }
    expect(await failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['ivo@exemplo.test']))).toEqual(['vagas_insuficientes', 'disponiveis=0']);
    const known = await ana.inviteLicenses(newOperationKey(), alfa.contract, ['BRUNO@exemplo.test']);
    expect(known.results).toEqual([{ email: 'bruno@exemplo.test', outcome: 'ja_convidado', code: null, license: w.results[0]!.license }]);
    expect(known.inUse).toBe(6);
    expect(await byEmail(ana, alfa.org, 'bruno@exemplo.test')).toHaveLength(1);
  });

  it('3. o RH lê só as colunas liberadas das licenças: nunca o resumo do código nem a pessoa; quem ainda não aceitou não lê nada', async () => {
    const mine = await sql(ANA).from('licenses').select('id, invited_email, status, cancelled_at');
    expect(mine.error).toBeNull();
    expect(mine.data).toHaveLength(6);
    for (const column of ['code_hash', 'person_id', '*']) expect((await sql(ANA).from('licenses').select(column)).error, column).not.toBeNull();
    const list = await licensesOf(ana, alfa.org);
    expect(list.map((l) => `${l.email}:${l.status}`).sort()).toEqual([
      'bruno@exemplo.test:convidada',
      'carla@exemplo.test:convidada',
      'davi@exemplo.test:convidada',
      'fabio@exemplo.test:convidada',
      'gil@exemplo.test:convidada',
      'hana@exemplo.test:convidada',
    ]);
    expect(Object.keys(list[0]!).sort()).toEqual(['activatedAt', 'cancelledAt', 'contractId', 'createdAt', 'email', 'endedAt', 'id', 'invitedAt', 'status']);
    const text = JSON.stringify(list);
    for (const code of Object.values(codes)) expect(text).not.toContain(licenseCodeHash(code)!);
    // As pessoas convidadas ainda não têm licença: não leem a Alfa, nem a lista, nem o benefício.
    for (const who of [BRUNO, CARLA, GIL]) {
      expect((await sql(who).from('licenses').select('id')).data).toEqual([]);
      expect((await sql(who).from('my_benefit').select('license_id')).data).toEqual([]);
    }
    for (const who of [bruno, carla, gil]) expect(await who.getMyBenefit()).toBeNull();
    // A administradora da Beta não lê nenhuma licença da Alfa, e a da Alfa não lê as dela.
    expect(await licensesOf(davi, beta.org)).toEqual([]);
    expect((await sql(DAVI).from('licenses').select('id')).data).toEqual([]);
  });

  it('4. convite que não vale: de outra pessoa, malformado e inexistente dizem o mesmo (convite_invalido); conta sem espaço pessoal (sem persons) responde sem_permissao para qualquer código', async () => {
    const stranger = 'b'.repeat(32);
    for (const who of [davi, carla, fabio, hana, eva]) expect(await err(who.previewLicenseInvite(codes.bruno!))).toBe('convite_invalido');
    for (const code of [stranger, 'não é um código', '', 'b'.repeat(31), 'B'.repeat(33)]) {
      expect(await err(davi.previewLicenseInvite(code))).toBe('convite_invalido');
      expect(await err(davi.acceptLicense(newOperationKey(), code))).toBe('convite_invalido');
    }
    // O e-mail da conta tem de ser o do convite: Carla, Davi e Fábio com o código do Bruno, e o do Bruno com o de outra pessoa.
    for (const who of [carla, davi, fabio, hana, gil]) expect(await err(who.acceptLicense(newOperationKey(), codes.bruno!))).toBe('convite_invalido');
    expect(await err(bruno.acceptLicense(newOperationKey(), codes.carla!))).toBe('convite_invalido');
    // Eva não confirmou o e-mail e não tem espaço (sem linha em persons): a resposta é sempre sem_permissao, para o código que vale e
    // para o que nem existe...
    for (const code of [codes.bruno!, stranger]) expect(await err(eva.acceptLicense(newOperationKey(), code)), code).toBe('sem_permissao');
    // ...e também direto no banco, com o código malformado ou vazio (o repositório já recusa esses antes de chamar o banco, como convite_invalido).
    for (const code of ['não é um código', 'b'.repeat(31), 'B'.repeat(33), '']) {
      const raw = await sql(EVA).rpc('accept_license', { p_code: code, p_key: newOperationKey() });
      expect(raw.error?.message, `direto no banco: "${code}"`).toBe('sem_permissao');
    }
    // Sem sessão não há prévia nem aceite.
    const anon = clientFor(null);
    expect((await anon.rpc('preview_license_invite', { p_code: codes.bruno })).error).not.toBeNull();
    expect((await anon.rpc('accept_license', { p_code: codes.bruno, p_key: newOperationKey() })).error).not.toBeNull();
    // Nada mudou: as seis licenças seguem convidadas e com o resumo do código.
    expect(count(`select count(*) from public.licenses where status = 'convidada' and code_hash is not null`)).toBe(6);
    expect(count(`select count(*) from public.plan_entitlements where source = 'beneficio'`)).toBe(0);
  });

  it('5. prévia e aceite: só o nome da organização e o plano; uma vez; o direito ao plano nasce; a pessoa lê só o próprio benefício', async () => {
    const preview = await bruno.previewLicenseInvite(codes.bruno!);
    expect(preview).toEqual({ organizationName: 'Empresa Alfa', plan: 'individual' });
    expect(await bruno.previewLicenseInvite(` ${codes.bruno!.toUpperCase()} `)).toEqual(preview);
    // A prévia não usa o convite.
    expect(await bruno.getMyBenefit()).toBeNull();

    const key = newOperationKey();
    const benefit: Benefit = await bruno.acceptLicense(key, codes.bruno!);
    expect(benefit).toMatchObject({ licenseId: licenseIds.bruno, organizationName: 'Empresa Alfa', plan: 'individual', status: 'ativa', endedAt: null, accessUntil: null, contractEndsOn: null });
    expect(Date.now() - Date.parse(benefit.activatedAt)).toBeLessThan(60_000);
    expect(await bruno.acceptLicense(key, codes.bruno!)).toEqual(benefit);
    expect(await err(bruno.acceptLicense(key, codes.carla!))).toBe('chave_reutilizada');
    expect(await err(bruno.acceptLicense(newOperationKey(), codes.bruno!))).toBe('convite_invalido');
    expect(await err(bruno.previewLicenseInvite(codes.bruno!))).toBe('convite_invalido');
    expect(await bruno.getMyBenefit()).toEqual(benefit);

    // O código usado é apagado do banco; a licença guarda quem a tem e o direito ao plano é de origem "beneficio".
    expect(count(`select count(*) from public.licenses where id = '${licenseIds.bruno}' and code_hash is null and person_id = '${BRUNO}' and status = 'ativa'`)).toBe(1);
    expect((await sql(BRUNO).from('plan_entitlements').select('source, plan, valid_until, license_id')).data).toEqual([
      { source: 'beneficio', plan: 'individual', valid_until: null, license_id: licenseIds.bruno },
    ]);
    // Visão do benefício: só a licença da própria pessoa e só as colunas combinadas.
    const view = await sql(BRUNO).from('my_benefit').select('*');
    expect(view.error).toBeNull();
    expect(Object.keys(view.data![0]!).sort()).toEqual(['access_until', 'activated_at', 'contract_ends_on', 'ended_at', 'license_id', 'organization_name', 'plan', 'status']);
    expect(view.data).toHaveLength(1);
    expect((await sql(ANA).from('my_benefit').select('license_id')).data).toEqual([]);
    // A própria licença é lida, com o e-mail; a dos outros não.
    expect((await sql(BRUNO).from('licenses').select('id, invited_email, status')).data).toEqual([{ id: licenseIds.bruno, invited_email: 'bruno@exemplo.test', status: 'ativa' }]);
    expect((await sql(BRUNO).from('licenses').select('code_hash')).error).not.toBeNull();
    // A administradora vê a licença ativa sem saber quem é a pessoa.
    const seen = (await byEmail(ana, alfa.org, 'bruno@exemplo.test'))[0]!;
    expect(seen).toMatchObject({ id: licenseIds.bruno, status: 'ativa', cancelledAt: null, endedAt: null });
    expect(seen.activatedAt).toBe(benefit.activatedAt);
    expect(JSON.stringify(seen)).not.toContain(BRUNO);

    // Carla, Davi e Fábio aceitam; o e-mail da conta do Gil vem com maiúsculas e vale do mesmo jeito.
    for (const [who, name] of [[carla, 'carla'], [davi, 'davi'], [fabio, 'fabio']] as const) {
      expect(await who.acceptLicense(newOperationKey(), codes[name]!)).toMatchObject({ licenseId: licenseIds[name], status: 'ativa', plan: 'individual' });
    }
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}' and status = 'ativa'`)).toBe(4);
  });

  it('6. contagens de licenças: só vagas, convidadas, ativas e encerradas; nenhum indicador de uso nem de acesso', async () => {
    const before = await ana.getCompanyUsage(alfa.org);
    expect(before).toEqual({ organizationId: alfa.org, seats: 6, invited: 2, active: 4, ended: 0 });
    // O último acesso de cada pessoa (auth.users.last_sign_in_at) não entra em número nenhum, com qualquer valor.
    adminSql(`update auth.users set last_sign_in_at = '2026-10-06T12:00:00Z' where id = '${BRUNO}'`);
    adminSql(`update auth.users set last_sign_in_at = '2026-10-01T03:00:00Z' where id = '${CARLA}'`);
    adminSql(`update auth.users set last_sign_in_at = '2026-10-01T02:59:00Z' where id = '${DAVI}'`);
    adminSql(`update auth.users set last_sign_in_at = '2026-09-15T12:00:00Z' where id = '${FABIO}'`);
    expect(await ana.getCompanyUsage(alfa.org)).toEqual(before);

    expect(await gil.acceptLicense(newOperationKey(), codes.gil!)).toMatchObject({ licenseId: licenseIds.gil, status: 'ativa' });
    const usage = await ana.getCompanyUsage(alfa.org);
    expect(usage).toEqual({ organizationId: alfa.org, seats: 6, invited: 1, active: 5, ended: 0 });
    // A resposta crua só tem contagens: nenhuma pessoa, e-mail, valor ou data de acesso, com 4 ou com 5 pessoas ativas.
    const raw = await sql(ANA).rpc('organization_usage', { p_org: alfa.org });
    expect(raw.error).toBeNull();
    expect(Object.keys(raw.data as object).sort()).toEqual(['active', 'ended', 'invited', 'organization_id', 'seats']);
    expect(JSON.stringify(raw.data)).not.toMatch(new RegExp(`${BRUNO}|${CARLA}|${GIL}|@|2026-10-0|joined|usage|month`));
    // Só quem administra a organização lê o uso; as outras pessoas recebem o mesmo "não encontrado" de uma organização que não existe.
    for (const who of [bruno, davi, eva, gil]) expect(await err(who.getCompanyUsage(alfa.org))).toBe('nao_encontrado');
    expect(await err(ana.getCompanyUsage(beta.org))).toBe('nao_encontrado');
    expect(await err(ana.getCompanyUsage(randomUUID()))).toBe('nao_encontrado');
    expect(await davi.getCompanyUsage(beta.org)).toEqual({ organizationId: beta.org, seats: 3, invited: 0, active: 0, ended: 0 });
    // O uso não conta como anotação de ninguém: o Gil, que só aceitou o benefício, segue sem atividade.
    expect(await gil.getReturnReviewState((await gil.getSpace())!.personalContextId)).toMatchObject({ activity: null });
  });

  it('7. outra empresa: uma licença ativa por pessoa; quem administra uma não vê nem mexe na outra', async () => {
    // Davi (administrador da Beta) convida o Bruno, que já tem a licença da Alfa: o aceite é recusado e o convite segue valendo.
    const w = await davi.inviteLicenses(newOperationKey(), beta.contract, ['bruno@exemplo.test']);
    expect(w).toMatchObject({ seats: 3, inUse: 1 });
    const betaCode = w.results[0]!.code!;
    const betaLicense = w.results[0]!.license.id;
    expect(await bruno.previewLicenseInvite(betaCode)).toEqual({ organizationName: 'Empresa Beta', plan: 'familiar' });
    expect(await err(bruno.acceptLicense(newOperationKey(), betaCode))).toBe('ja_tem_licenca');
    expect((await bruno.getMyBenefit())!.organizationName).toBe('Empresa Alfa');
    expect((await byEmail(davi, beta.org, 'bruno@exemplo.test'))[0]!.status).toBe('convidada');
    // A Alfa e a Beta não se enxergam, nem mesmo na licença que o Davi recebe da Alfa.
    expect((await licensesOf(davi, beta.org)).map((l) => l.email)).toEqual(['bruno@exemplo.test']);
    expect((await licensesOf(ana, alfa.org)).every((l) => l.contractId === alfa.contract)).toBe(true);
    expect(await ana.listAdministeredCompanies().then((l) => l.map((o) => o.organization.name))).toEqual(['Empresa Alfa']);
    expect(await davi.listAdministeredCompanies().then((l) => l.map((o) => o.organization.name))).toEqual(['Empresa Beta']);
    for (const run of [
      (who: SupabaseRepository, id: string) => who.renewLicenseInvite(newOperationKey(), id),
      (who: SupabaseRepository, id: string) => who.cancelLicenseInvite(newOperationKey(), id),
      (who: SupabaseRepository, id: string) => who.endLicense(newOperationKey(), id),
    ]) {
      expect(await err(run(davi, licenseIds.bruno!))).toBe('nao_encontrado');
      expect(await err(run(ana, betaLicense))).toBe('nao_encontrado');
      expect(await err(run(bruno, licenseIds.bruno!))).toBe('nao_encontrado');
      expect(await err(run(ana, randomUUID()))).toBe('nao_encontrado');
    }
    // Davi cancela o convite da Beta: a licença fica encerrada, com a data de cancelamento, e o código deixa de valer.
    const cancelled = await davi.cancelLicenseInvite(newOperationKey(), betaLicense);
    expect(cancelled).toMatchObject({ id: betaLicense, status: 'encerrada', endedAt: null });
    expect(cancelled.cancelledAt).not.toBeNull();
    expect(await err(bruno.previewLicenseInvite(betaCode))).toBe('convite_invalido');
    expect(await err(bruno.acceptLicense(newOperationKey(), betaCode))).toBe('convite_invalido');
    expect(await davi.getCompanyUsage(beta.org)).toMatchObject({ invited: 0, ended: 0 });
  });

  it('8. reenviar, cancelar e encerrar: o link anterior deixa de valer, a vaga volta, e encerrar dá 30 dias e não apaga nada', async () => {
    // Reenviar: código novo e o anterior invalida.
    const renewKey = newOperationKey();
    const renewed = await ana.renewLicenseInvite(renewKey, licenseIds.hana!);
    expect(renewed.code).toMatch(LICENSE_CODE_PATTERN);
    expect(renewed.code).not.toBe(codes.hana);
    expect(renewed.license).toMatchObject({ id: licenseIds.hana, status: 'convidada' });
    expect(await err(hana.previewLicenseInvite(codes.hana!))).toBe('convite_invalido');
    expect(await err(hana.acceptLicense(newOperationKey(), codes.hana!))).toBe('convite_invalido');
    expect(await hana.previewLicenseInvite(renewed.code!)).toEqual({ organizationName: 'Empresa Alfa', plan: 'individual' });
    expect(count(`select count(*) from public.licenses where code_hash = '${licenseCodeHash(renewed.code)}' and id = '${licenseIds.hana}'`)).toBe(1);
    expect(count(`select count(*) from public.licenses l where l::text like '%${renewed.code}%'`)).toBe(0);
    const repeated = await ana.renewLicenseInvite(renewKey, licenseIds.hana!);
    expect(repeated).toEqual({ license: renewed.license, code: null });
    expect(await hana.previewLicenseInvite(renewed.code!)).toBeTruthy();
    codes.hana = renewed.code!;
    // Só convite pendente se reenvia e se cancela; só licença ativa se encerra.
    expect(await err(ana.renewLicenseInvite(newOperationKey(), licenseIds.bruno!))).toBe('licenca_nao_convidada');
    expect(await err(ana.cancelLicenseInvite(newOperationKey(), licenseIds.bruno!))).toBe('licenca_nao_convidada');
    expect(await err(ana.endLicense(newOperationKey(), licenseIds.hana!))).toBe('licenca_nao_ativa');

    // Cancelar: a linha fica (encerrada, cancelada), a vaga volta, o link morre; cancelar de novo não falha.
    const cancelKey = newOperationKey();
    const cancelled = await ana.cancelLicenseInvite(cancelKey, licenseIds.hana!);
    expect(cancelled).toMatchObject({ id: licenseIds.hana, status: 'encerrada', activatedAt: null, endedAt: null });
    expect(cancelled.cancelledAt).not.toBeNull();
    expect(await ana.cancelLicenseInvite(cancelKey, licenseIds.hana!)).toEqual(cancelled);
    expect(await ana.cancelLicenseInvite(newOperationKey(), licenseIds.hana!)).toEqual(cancelled);
    expect(await err(ana.renewLicenseInvite(newOperationKey(), licenseIds.hana!))).toBe('licenca_nao_convidada');
    expect(await err(hana.previewLicenseInvite(codes.hana!))).toBe('convite_invalido');
    expect(await err(hana.acceptLicense(newOperationKey(), codes.hana!))).toBe('convite_invalido');
    expect(count(`select count(*) from public.licenses where id = '${licenseIds.hana}' and code_hash is null`)).toBe(1);
    expect(await ana.getCompanyUsage(alfa.org)).toMatchObject({ invited: 0, active: 5, ended: 0 });
    // O mesmo e-mail pode ser convidado de novo: uma licença nova, com código novo, e a antiga fica guardada como cancelada.
    const again = await ana.inviteLicenses(newOperationKey(), alfa.contract, ['hana@exemplo.test']);
    expect(again.inUse).toBe(6);
    expect(again.results[0]).toMatchObject({ outcome: 'convidada' });
    expect(again.results[0]!.license.id).not.toBe(licenseIds.hana);
    expect(await byEmail(ana, alfa.org, 'hana@exemplo.test')).toHaveLength(2);
    codes.hana = again.results[0]!.code!;
    licenseIds.hana = again.results[0]!.license.id;

    // Encerrar a licença do Fábio: ele mantém a conta, o espaço e a Família; o direito ao plano vale mais 30 dias.
    const space = await fabio.getSpace();
    const familyBefore = await fabio.getFamily();
    const accountsBefore = await fabio.listAccounts(space!.personalContextId);
    const endKey = newOperationKey();
    const ended = await ana.endLicense(endKey, licenseIds.fabio!);
    expect(ended).toMatchObject({ id: licenseIds.fabio, status: 'encerrada', cancelledAt: null });
    expect(ended.endedAt).not.toBeNull();
    expect(ended.activatedAt).not.toBeNull();
    expect(await ana.endLicense(endKey, licenseIds.fabio!)).toEqual(ended);
    expect(await err(ana.endLicense(newOperationKey(), licenseIds.fabio!))).toBe('licenca_nao_ativa');
    expect(await err(ana.cancelLicenseInvite(newOperationKey(), licenseIds.fabio!))).toBe('licenca_nao_convidada');
    expect(await err(bruno.endLicense(newOperationKey(), licenseIds.carla!))).toBe('nao_encontrado');
    const left = (await fabio.getMyBenefit())!;
    expect(left).toMatchObject({ licenseId: licenseIds.fabio, status: 'encerrada', endedAt: ended.endedAt });
    const days = (Date.parse(left.accessUntil!) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.99);
    expect(days).toBeLessThan(30.01);
    expect(count(`select count(*) from public.plan_entitlements where license_id = '${licenseIds.fabio}'`)).toBe(1);
    expect(await fabio.getSpace()).toEqual(space);
    expect(await fabio.getFamily()).toEqual(familyBefore);
    expect(await fabio.listAccounts(space!.personalContextId)).toEqual(accountsBefore);
    expect(count(`select count(*) from public.persons where id = '${FABIO}'`)).toBe(1);
    // A vaga volta (a licença encerrada não conta); os números mostram uma encerrada e a pessoa não é identificada.
    const usage = await ana.getCompanyUsage(alfa.org);
    expect(usage).toEqual({ organizationId: alfa.org, seats: 6, invited: 1, active: 4, ended: 1 });
    expect((await byEmail(ana, alfa.org, 'fabio@exemplo.test'))[0]).toMatchObject({ status: 'encerrada', cancelledAt: null });
    // Quem teve a licença encerrada pode ser convidado de novo, em outra licença (a antiga fica no histórico).
    expect(await ana.inviteLicenses(newOperationKey(), alfa.contract, ['fabio@exemplo.test'])).toMatchObject({ inUse: 6 });
    expect(await byEmail(ana, alfa.org, 'fabio@exemplo.test')).toHaveLength(2);
    // Quem encerrou a licença do Fábio não encerra a da Carla por outra empresa (a Beta).
    expect(await err(davi.endLicense(newOperationKey(), licenseIds.carla!))).toBe('nao_encontrado');
  });

  it('9. concorrência: duas pessoas convidadas ao mesmo tempo disputam a última vaga e só uma entra', async () => {
    // A Alfa tem 6 vagas em uso (4 ativas, Hana e Fábio convidados). Cancelar o convite do Fábio libera exatamente uma vaga.
    const fabioInvite = (await byEmail(ana, alfa.org, 'fabio@exemplo.test')).find((l) => l.status === 'convidada')!;
    await ana.cancelLicenseInvite(newOperationKey(), fabioInvite.id);
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}' and status in ('convidada', 'ativa')`)).toBe(5);
    const outcomes = await Promise.all([
      failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['ivo@exemplo.test'])),
      failWith(ana.inviteLicenses(newOperationKey(), alfa.contract, ['jose@exemplo.test'])),
    ]);
    expect(outcomes.map((o) => (o === null ? 'entrou' : o[0])).sort()).toEqual(['entrou', 'vagas_insuficientes']);
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}' and status in ('convidada', 'ativa')`)).toBe(6);
    // O mesmo pedido enviado duas vezes ao mesmo tempo (cancelar o convite da Hana) grava uma vez só e as duas respostas são iguais.
    const key = newOperationKey();
    const hanaInvite = (await byEmail(ana, alfa.org, 'hana@exemplo.test')).find((l) => l.status === 'convidada')!.id;
    const [one, other] = await Promise.all([ana.cancelLicenseInvite(key, hanaInvite), ana.cancelLicenseInvite(key, hanaInvite)]);
    expect(one).toEqual(other);
    expect(one).toMatchObject({ id: hanaInvite, status: 'encerrada' });
    expect(count(`select count(*) from public.record_operations where idempotency_key = '${key}'`)).toBe(1);
  });

  it('10. contrato: fora da vigência não convida nem aceita; a equipe muda o fim e as vagas, e o acesso pleno acompanha', async () => {
    const old = staff(`select public.clarevo_staff_create_organization('Empresa Antiga', 5, 'individual', '2025-01-01', '2025-12-31', 'ana@exemplo.test')`);
    const future = staff(`select public.clarevo_staff_create_organization('Empresa Futura', 5, 'individual', '2026-11-01', null, 'ana@exemplo.test')`);
    expect((await ana.listAdministeredCompanies()).map((o) => o.organization.name)).toEqual(['Empresa Alfa', 'Empresa Antiga', 'Empresa Futura']);
    expect(await err(ana.inviteLicenses(newOperationKey(), old.contract_id!, ['x2@exemplo.test']))).toBe('contrato_nao_vigente');
    expect(await err(ana.inviteLicenses(newOperationKey(), future.contract_id!, ['x2@exemplo.test']))).toBe('contrato_nao_vigente');
    expect((await ana.getCompanyUsage(old.organization_id!)).seats).toBe(0);
    expect((await ana.getCompanyUsage(future.organization_id!)).seats).toBe(0);
    expect((await ana.getCompanyUsage(alfa.org)).seats).toBe(6);

    // Vagas nunca abaixo das que estão em uso (5: 4 ativas e 1 convidada); o fim do contrato leva o acesso pleno das licenças ativas
    // para o fim + 30 dias, no fim do dia em São Paulo.
    const low = staffSql(`select public.clarevo_staff_update_contract('${alfa.contract}', 4, null)`);
    expect(low.ok).toBe(false);
    expect(low.out).toContain('vagas_em_uso');
    expect(staffSql(`select public.clarevo_staff_update_contract('${alfa.contract}', 8, '2026-09-30')`).out).toContain('datas_invalidas');
    expect(staff(`select public.clarevo_staff_update_contract('${alfa.contract}', 8, '2026-12-31')`)).toMatchObject({ seats: 8, in_use: 5 });
    expect(await bruno.getMyBenefit()).toMatchObject({ status: 'ativa', contractEndsOn: '2026-12-31' });
    expect(Date.parse((await bruno.getMyBenefit())!.accessUntil!)).toBe(Date.parse('2027-01-31T02:59:59Z'));
    expect((await ana.listAdministeredCompanies())[0]!.contracts[0]).toMatchObject({ seats: 8, endsOn: '2026-12-31' });
    // A licença já encerrada não muda com o contrato (segue nos 30 dias do encerramento).
    const left = (await fabio.getMyBenefit())!;
    expect(left.status).toBe('encerrada');
    // O encerramento é no relógio de verdade (não no dia fixo do banco de teste): o acesso vai até 30 dias depois dele, não até o fim do
    // contrato mais 30 dias.
    expect(Date.parse(left.accessUntil!)).toBeLessThanOrEqual(Date.now() + 30 * 86_400_000);
    // O convite que a Hana tinha foi cancelado: o link dela diz convite_invalido. Com um convite novo, o aceite cria o direito já com
    // o fim + 30 dias.
    expect(await err(hana.acceptLicense(newOperationKey(), codes.hana!))).toBe('convite_invalido');
    const fresh = (await ana.inviteLicenses(newOperationKey(), alfa.contract, ['hana@exemplo.test'])).results[0]!;
    // O contrato termina antes de hoje (5 de outubro): o convite pendente deixa de valer, ninguém convida e a empresa não tem vagas em vigor.
    expect(staff(`select public.clarevo_staff_update_contract('${alfa.contract}', 8, '2026-10-05')`)).toMatchObject({ ends_on: '2026-10-05' });
    expect(await err(hana.previewLicenseInvite(fresh.code!))).toBe('convite_invalido');
    expect(await err(hana.acceptLicense(newOperationKey(), fresh.code!))).toBe('convite_invalido');
    expect(await err(ana.inviteLicenses(newOperationKey(), alfa.contract, ['kiko@exemplo.test']))).toBe('contrato_nao_vigente');
    expect(await err(ana.renewLicenseInvite(newOperationKey(), fresh.license.id))).toBe('contrato_nao_vigente');
    expect((await ana.getCompanyUsage(alfa.org)).seats).toBe(0);
    expect(Date.parse((await bruno.getMyBenefit())!.accessUntil!)).toBe(Date.parse('2026-11-05T02:59:59Z'));
    // O contrato da Alfa terminou: o Bruno já lê a licença como encerrada, no fim do contrato (5 de outubro, 23:59:59 em São Paulo)...
    expect(await bruno.getMyBenefit()).toMatchObject({ status: 'encerrada', contractEndsOn: '2026-10-05' });
    expect(Date.parse((await bruno.getMyBenefit())!.endedAt!)).toBe(Date.parse('2026-10-06T02:59:59Z'));
    // ...e ela não o prende: ele aceita o convite de outra empresa (a Nova) e a licença da Alfa se encerra de verdade, no fim do contrato,
    // com o direito ao plano de 30 dias contados dali.
    const nova = staff(`select public.clarevo_staff_create_organization('Empresa Nova', 3, 'familiar', '2026-10-01', null, 'ana@exemplo.test')`);
    const novaInvite = (await ana.inviteLicenses(newOperationKey(), nova.contract_id!, ['bruno@exemplo.test'])).results[0]!;
    expect(count(`select count(*) from public.licenses where id = '${licenseIds.bruno}' and status = 'ativa'`)).toBe(1);
    expect(await bruno.acceptLicense(newOperationKey(), novaInvite.code!)).toMatchObject({ status: 'ativa', organizationName: 'Empresa Nova', plan: 'familiar' });
    expect(count(`select count(*) from public.licenses where id = '${licenseIds.bruno}' and status = 'encerrada' and ended_at = '2026-10-05 23:59:59-03'`)).toBe(1);
    expect(count(`select count(*) from public.plan_entitlements where license_id = '${licenseIds.bruno}' and valid_until = '2026-11-04 23:59:59-03'`)).toBe(1);
    expect(count(`select count(*) from public.licenses where person_id = '${BRUNO}' and status = 'ativa'`)).toBe(1);
    expect(await bruno.getMyBenefit()).toMatchObject({ status: 'ativa', organizationName: 'Empresa Nova', contractEndsOn: null });
    // A equipe prorroga: o mesmo convite volta a valer e o aceite cria o direito com o fim + 30 dias.
    staff(`select public.clarevo_staff_update_contract('${alfa.contract}', 8, '2026-12-31')`);
    expect(await hana.previewLicenseInvite(fresh.code!)).toEqual({ organizationName: 'Empresa Alfa', plan: 'individual' });
    const entered = await hana.acceptLicense(newOperationKey(), fresh.code!);
    expect(entered).toMatchObject({ status: 'ativa', contractEndsOn: '2026-12-31' });
    expect(Date.parse(entered.accessUntil!)).toBe(Date.parse('2027-01-31T02:59:59Z'));
    // Sem fim de novo: o acesso fica aberto para todas as licenças ativas.
    expect(staff(`select public.clarevo_staff_update_contract('${alfa.contract}', 6, null)`)).toMatchObject({ seats: 6, ends_on: null });
    expect(await hana.getMyBenefit()).toMatchObject({ status: 'ativa', accessUntil: null, contractEndsOn: null });
    expect(await gil.getMyBenefit()).toMatchObject({ status: 'ativa', accessUntil: null, contractEndsOn: null });
    expect(Date.parse((await fabio.getMyBenefit())!.accessUntil!)).toBeLessThanOrEqual(Date.now() + 30 * 86_400_000);
  });

  it('11. sem sessão e gravação direta: nada é lido nem gravado fora das funções; nenhuma delas toca dados financeiros', async () => {
    const anon = clientFor(null);
    for (const [fn, args] of [
      ['invite_licenses', { p_contract: alfa.contract, p_emails: ['a@b.co'], p_key: newOperationKey() }],
      ['renew_license_invite', { p_license: licenseIds.hana, p_key: newOperationKey() }],
      ['cancel_license_invite', { p_license: licenseIds.hana, p_key: newOperationKey() }],
      ['end_license', { p_license: licenseIds.bruno, p_key: newOperationKey() }],
      ['preview_license_invite', { p_code: 'b'.repeat(32) }],
      ['accept_license', { p_code: 'b'.repeat(32), p_key: newOperationKey() }],
      ['organization_usage', { p_org: alfa.org }],
    ] as const) {
      expect((await anon.rpc(fn, args as Record<string, unknown>)).error, fn).not.toBeNull();
    }
    for (const table of ['licenses', 'organizations', 'benefit_contracts', 'organization_admins', 'plan_entitlements', 'my_benefit']) {
      expect((await anon.from(table).select('*')).error, table).not.toBeNull();
    }
    // Quem administra também não grava direto: nem licença, nem direito ao plano, nem contrato, nem administradora.
    const db = sql(ANA);
    expect((await db.from('licenses').insert({ contract_id: alfa.contract, invited_email: 'direto@exemplo.test' })).error).not.toBeNull();
    expect((await db.from('licenses').update({ status: 'encerrada' }).eq('contract_id', alfa.contract)).error).not.toBeNull();
    expect((await db.from('licenses').update({ ended_at: '2030-01-01T00:00:00Z' }).eq('id', licenseIds.bruno)).error).not.toBeNull();
    expect((await db.from('licenses').delete().eq('contract_id', alfa.contract)).error).not.toBeNull();
    expect((await db.from('plan_entitlements').insert({ person_id: ANA, source: 'beneficio', plan: 'individual' })).error).not.toBeNull();
    expect((await db.from('plan_entitlements').update({ valid_until: null }).eq('license_id', licenseIds.fabio)).error).not.toBeNull();
    expect((await db.from('organizations').update({ name: 'Outro nome' }).eq('id', alfa.org)).error).not.toBeNull();
    expect((await db.from('organization_admins').insert({ organization_id: alfa.org, person_id: BRUNO })).error).not.toBeNull();
    // Quem recebe o benefício também não mexe no próprio direito ao plano.
    expect((await sql(BRUNO).from('plan_entitlements').update({ valid_until: '2099-01-01T00:00:00Z' }).eq('license_id', licenseIds.bruno)).error).not.toBeNull();
    expect((await sql(BRUNO).from('licenses').update({ status: 'ativa' }).eq('id', licenseIds.bruno)).error).not.toBeNull();
    expect(count(`select count(*) from public.licenses where contract_id = '${alfa.contract}' and invited_email = 'direto@exemplo.test'`)).toBe(0);
    expect(count(`select count(*) from public.plan_entitlements where valid_until = '2099-01-01T00:00:00Z'`)).toBe(0);
    // A empresa nunca lê finanças: nem as registradas nem as de quem recebeu o benefício.
    const brunoCtx = (await bruno.getSpace())!.personalContextId;
    expect(await ana.listRecords(brunoCtx, '2026-10')).toEqual([]);
    expect(await ana.listAccounts(brunoCtx)).toEqual([]);
    expect(await ana.listGoals(brunoCtx)).toEqual([]);
    expect(await ana.listCards(brunoCtx)).toEqual([]);
    expect(await ana.listCommitments(brunoCtx, '2026-10')).toEqual([]);
    expect((await sql(ANA).from('financial_records').select('id').eq('context_id', brunoCtx)).data).toEqual([]);
    // As ações novas ficam registradas, mas nenhuma conta como anotação (a atividade do Bruno e da Hana segue vazia).
    expect(count(`select count(*) from public.record_operations where action in ('convidar_licencas', 'renovar_convite_licenca', 'cancelar_convite_licenca', 'encerrar_licenca', 'aceitar_licenca')`)).toBeGreaterThan(10);
    expect(count(`select count(*) from public.context_activity where person_id in ('${GIL}', '${HANA}')`)).toBe(0);
    expect(await hana.getReturnReviewState((await hana.getSpace())!.personalContextId)).toMatchObject({ activity: null });
  });

  it('12. e-mail: a regra do core e a do banco dizem o mesmo sobre cada exemplo', async () => {
    const samples = [
      'ana@exemplo.test', ' ANA@Exemplo.Test ', 'a@b.co', 'a@b', 'a@b.c', 'a b@x.com', 'a@@x.com', '.a@x.com', 'a.@x.com', 'a..b@x.com', 'a@x..com',
      'a@-x.com', 'a@x-.com', 'josé@x.com', 'a@x.com.br', 'a+tag@x.com', 'a_b%c@x-y.com', `${'a'.repeat(64)}@x.com`, `${'a'.repeat(65)}@x.com`,
      `a@${'b'.repeat(63)}.com`, `a@${'b'.repeat(64)}.com`, `a@x.${'c'.repeat(63)}`, `a@x.${'c'.repeat(64)}`, '', '   ', '@x.com', 'a@', 'a@.com',
      'a@x.com.', "o'neil@x.com", 'a@x_y.com', 'A@X.COM', 'a@x.c0m', 'a@x.123', 'a@1.2.33', 'a@x.c-m', 'a@x.-cm', 'a@x.cm-',
      `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.com`, 'a\tb@x.com', 'a@x.com\n', 'a,b@x.com', 'a;b@x.com', 'a@x.co m',
    ];
    const rows = adminSql(
      `select string_agg(public.clarevo_email_valid(public.clarevo_normalize_email(t.x))::text, ',' order by t.n)
         from jsonb_array_elements_text($j$${JSON.stringify(samples)}$j$::jsonb) with ordinality as t(x, n)`,
    ).split(',');
    expect(rows).toHaveLength(samples.length);
    expect(rows.map((v) => v === 'true')).toEqual(samples.map((s) => isValidEmail(normalizeEmail(s))));
    expect(samples.some((s) => isValidEmail(normalizeEmail(s)))).toBe(true);
    expect(samples.some((s) => !isValidEmail(normalizeEmail(s)))).toBe(true);
  });
});

describe('conversor da empresa', () => {
  // Sem rede: os argumentos de cada função, a leitura das linhas, a recusa de linha incoerente e os códigos de erro novos.
  const calls: [string, Record<string, unknown>][] = [];
  const reads: { table: string; columns: string }[] = [];
  const CODE = '0123456789abcdef0123456789abcdef';
  const licRow = (over: Record<string, unknown> = {}) => ({
    id: 'l1', contract_id: 'c1', invited_email: 'bruno@exemplo.test', status: 'convidada', invited_at: '2026-10-07T12:00:00Z', created_at: '2026-10-07T12:00:00Z',
    activated_at: null, ended_at: null, cancelled_at: null, ...over,
  });
  const activeRow = licRow({ status: 'ativa', activated_at: '2026-10-08T12:00:00Z' });
  const contractRow = { id: 'c1', organization_id: 'o1', seats: 6, plan: 'individual', starts_on: '2026-10-01', ends_on: null };
  const benefitRow = (over: Record<string, unknown> = {}) => ({
    license_id: 'l1', organization_name: 'Empresa Alfa', plan: 'individual', status: 'ativa', activated_at: '2026-10-08T12:00:00Z', ended_at: null, access_until: null, contract_ends_on: null, ...over,
  });
  const usageRow = (over: Record<string, unknown> = {}) => ({
    organization_id: 'o1', seats: 6, invited: 1, active: 5, ended: 0, ...over,
  });
  const query = (table: string, result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['eq', 'is', 'gt', 'in', 'order', 'range', 'limit', 'maybeSingle']) q[m] = () => q;
    q.select = (columns: string) => {
      reads.push({ table, columns });
      return q;
    };
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(table, error ? { data: null, error } : { data: tables[table] ?? null, error: null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));
  const license = (over: Partial<License> = {}): License => ({
    id: 'l1', contractId: 'c1', email: 'bruno@exemplo.test', status: 'convidada', invitedAt: '2026-10-07T12:00:00Z', createdAt: '2026-10-07T12:00:00Z',
    activatedAt: null, endedAt: null, cancelledAt: null, ...over,
  });

  it('argumentos das sete funções e da prévia, com os nomes de parâmetro da especificação (a chave por último)', async () => {
    calls.length = 0;
    const repo = fake({
      invite_licenses: {
        contract_id: 'c1',
        results: [
          { email: 'bruno@exemplo.test', outcome: 'convidada', code: CODE.toUpperCase(), license: licRow() },
          { email: 'carla@exemplo.test', outcome: 'ja_convidado', code: null, license: licRow({ id: 'l2', invited_email: 'carla@exemplo.test' }) },
        ],
        seats: 6,
        in_use: 2,
      },
      renew_license_invite: { license: licRow(), code: CODE },
      cancel_license_invite: { license: licRow({ status: 'encerrada', cancelled_at: '2026-10-09T00:00:00Z' }) },
      end_license: { license: licRow({ status: 'encerrada', activated_at: '2026-10-08T12:00:00Z', ended_at: '2026-10-09T00:00:00Z' }) },
      preview_license_invite: { organization_name: 'Empresa Alfa', plan: 'familiar' },
      accept_license: benefitRow(),
      organization_usage: usageRow(),
    });
    const invited = await repo.inviteLicenses('chave-0001', 'c1', ['bruno@exemplo.test', 'carla@exemplo.test']);
    expect(invited).toEqual({
      contractId: 'c1',
      seats: 6,
      inUse: 2,
      results: [
        { email: 'bruno@exemplo.test', outcome: 'convidada', code: CODE, license: license() },
        { email: 'carla@exemplo.test', outcome: 'ja_convidado', code: null, license: license({ id: 'l2', email: 'carla@exemplo.test' }) },
      ],
    });
    expect(await repo.renewLicenseInvite('chave-0002', 'l1')).toEqual({ license: license(), code: CODE });
    expect((await repo.cancelLicenseInvite('chave-0003', 'l1')).cancelledAt).toBe('2026-10-09T00:00:00Z');
    expect(await repo.endLicense('chave-0004', 'l1')).toMatchObject({ status: 'encerrada', endedAt: '2026-10-09T00:00:00Z', cancelledAt: null });
    expect(await repo.previewLicenseInvite(` ${CODE.toUpperCase()} `)).toEqual({ organizationName: 'Empresa Alfa', plan: 'familiar' });
    expect(await repo.acceptLicense('chave-0005', CODE)).toEqual({
      licenseId: 'l1', organizationName: 'Empresa Alfa', plan: 'individual', status: 'ativa', activatedAt: '2026-10-08T12:00:00Z', endedAt: null, accessUntil: null, contractEndsOn: null,
    });
    expect(await repo.getCompanyUsage('o1')).toEqual({ organizationId: 'o1', seats: 6, invited: 1, active: 5, ended: 0 });
    expect(calls).toEqual([
      ['invite_licenses', { p_contract: 'c1', p_emails: ['bruno@exemplo.test', 'carla@exemplo.test'], p_key: 'chave-0001' }],
      ['renew_license_invite', { p_license: 'l1', p_key: 'chave-0002' }],
      ['cancel_license_invite', { p_license: 'l1', p_key: 'chave-0003' }],
      ['end_license', { p_license: 'l1', p_key: 'chave-0004' }],
      ['preview_license_invite', { p_code: CODE }],
      ['accept_license', { p_code: CODE, p_key: 'chave-0005' }],
      ['organization_usage', { p_org: 'o1' }],
    ]);
  });

  it('código fora do formato vira convite_invalido sem ir à rede; a repetição de convidar e de reenviar vem sem código', async () => {
    calls.length = 0;
    const repo = fake({
      invite_licenses: { contract_id: 'c1', results: [{ email: 'bruno@exemplo.test', outcome: 'convidada', code: null, license: licRow() }], seats: 6, in_use: 1 },
      renew_license_invite: { license: licRow(), code: null },
    });
    for (const bad of ['', 'abc', 'x'.repeat(32), `${CODE}0`, null, 42]) {
      expect(await failure(repo.previewLicenseInvite(bad as string))).toEqual(['convite_invalido', 'convite_invalido', null]);
      expect(await failure(repo.acceptLicense('chave-0010', bad as string))).toEqual(['convite_invalido', 'convite_invalido', null]);
    }
    expect(calls).toEqual([]);
    expect((await repo.inviteLicenses('chave-0011', 'c1', ['bruno@exemplo.test'])).results[0]!.code).toBeNull();
    expect((await repo.renewLicenseInvite('chave-0012', 'l1')).code).toBeNull();
    // Um código com formato errado na resposta é defeito, não recusa; "já convidado" nunca traz código.
    const wrongCode = { contract_id: 'c1', results: [{ email: 'a@b.co', outcome: 'convidada', code: 'curto', license: licRow() }], seats: 6, in_use: 1 };
    expect(await failure(fake({ invite_licenses: wrongCode }).inviteLicenses('chave-0013', 'c1', ['a@b.co']))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    const knownWithCode = { ...wrongCode, results: [{ email: 'a@b.co', outcome: 'ja_convidado', code: CODE, license: licRow() }] };
    expect(await failure(fake({ invite_licenses: knownWithCode }).inviteLicenses('chave-0014', 'c1', ['a@b.co']))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    expect(await failure(fake({ renew_license_invite: { license: licRow(), code: 'curto' } }).renewLicenseInvite('chave-0015', 'l1'))).toEqual(['desconhecido', 'convite_inconsistente', null]);
  });

  it('as organizações vêm só das colunas liberadas; as licenças, só dos contratos delas e sem o resumo do código nem a pessoa', async () => {
    reads.length = 0;
    const tables = {
      organizations: [{ id: 'o1', name: 'Empresa Alfa' }, { id: 'o2', name: 'Empresa Beta' }],
      benefit_contracts: [contractRow, { ...contractRow, id: 'c2', organization_id: 'o2', seats: 3, plan: 'familiar', ends_on: '2027-12-31' }],
      licenses: [licRow(), licRow({ id: 'l2', contract_id: 'c2', invited_email: 'carla@exemplo.test' }), activeRow],
    };
    const list = await fake({}, tables).listAdministeredCompanies();
    expect(list.map((o) => [o.organization.name, o.contracts.map((c) => [c.id, c.seats, c.plan, c.endsOn]), o.licenses.map((l) => l.id), o.demo])).toEqual([
      ['Empresa Alfa', [['c1', 6, 'individual', null]], ['l1', 'l1'], false],
      ['Empresa Beta', [['c2', 3, 'familiar', '2027-12-31']], ['l2'], false],
    ]);
    expect(reads.map((r) => r.table)).toEqual(['organizations', 'benefit_contracts', 'licenses']);
    expect(reads[2]!.columns).not.toMatch(/code_hash|person_id|\*/);
    expect(reads[2]!.columns.split(',').map((c) => c.trim()).sort()).toEqual([
      'activated_at', 'cancelled_at', 'contract_id', 'created_at', 'ended_at', 'id', 'invited_at', 'invited_email', 'status',
    ]);
    // Sem organização, nada é perguntado a mais.
    reads.length = 0;
    expect(await fake({}, { organizations: [] }).listAdministeredCompanies()).toEqual([]);
    expect(reads.map((r) => r.table)).toEqual(['organizations']);
  });

  it('getMyBenefit lê a visão do benefício: a licença ativa tem a vez; senão, a mais recente; sem linhas, null', async () => {
    reads.length = 0;
    const ended = benefitRow({ license_id: 'l0', status: 'encerrada', ended_at: '2026-09-30T00:00:00Z', access_until: '2026-10-30T00:00:00Z', activated_at: '2026-08-01T00:00:00Z' });
    const repo = fake({}, { my_benefit: [ended, benefitRow()] });
    expect((await repo.getMyBenefit())!.licenseId).toBe('l1');
    expect(reads).toEqual([{ table: 'my_benefit', columns: 'license_id, organization_name, plan, status, activated_at, ended_at, access_until, contract_ends_on' }]);
    expect(await fake({}, { my_benefit: [ended] }).getMyBenefit()).toEqual({
      licenseId: 'l0', organizationName: 'Empresa Alfa', plan: 'individual', status: 'encerrada', activatedAt: '2026-08-01T00:00:00Z', endedAt: '2026-09-30T00:00:00Z',
      accessUntil: '2026-10-30T00:00:00Z', contractEndsOn: null,
    });
    expect(await fake({}, { my_benefit: [] }).getMyBenefit()).toBeNull();
    expect(await fake({}, {}).getMyBenefit()).toBeNull();
  });

  it('linha incoerente é recusada: situação, datas, contrato, benefício e números de uso', async () => {
    const lic = (row: Record<string, unknown>) => failure(fake({ end_license: { license: row } }).endLicense('chave-0020', 'l1'));
    for (const row of [
      licRow({ status: 'cancelada' }),
      licRow({ id: undefined }),
      licRow({ status: 'ativa' }),
      licRow({ status: 'convidada', activated_at: '2026-10-08T12:00:00Z' }),
      licRow({ status: 'convidada', cancelled_at: '2026-10-08T12:00:00Z' }),
      licRow({ status: 'ativa', activated_at: '2026-10-08T12:00:00Z', ended_at: '2026-10-09T00:00:00Z' }),
      licRow({ invited_email: 7 }),
      null,
    ]) {
      expect(await lic(row as Record<string, unknown>)).toEqual(['desconhecido', 'licenca_inconsistente', null]);
    }
    for (const row of [{ ...contractRow, seats: 0 }, { ...contractRow, plan: 'gratis' }, { ...contractRow, id: 3 }, { ...contractRow, seats: 2.5 }]) {
      expect(await failure(fake({}, { organizations: [{ id: 'o1', name: 'A' }], benefit_contracts: [row] }).listAdministeredCompanies())).toEqual(['desconhecido', 'contrato_inconsistente', null]);
    }
    const accept = (row: unknown) => failure(fake({ accept_license: row }).acceptLicense('chave-0021', CODE));
    for (const row of [null, benefitRow({ plan: 'gratis' }), benefitRow({ status: 'convidada' }), benefitRow({ ended_at: '2026-10-09T00:00:00Z' }), benefitRow({ status: 'encerrada' }), benefitRow({ license_id: 5 }), benefitRow({ activated_at: null })]) {
      expect(await accept(row)).toEqual(['desconhecido', 'beneficio_inconsistente', null]);
    }
    const usage = (row: unknown) => failure(fake({ organization_usage: row }).getCompanyUsage('o1'));
    for (const row of [
      null,
      usageRow({ seats: -1 }),
      usageRow({ active: 1.5 }),
      usageRow({ invited: '1' }),
      usageRow({ ended: null }),
      usageRow({ organization_id: 7 }),
    ]) {
      expect(await usage(row)).toEqual(['desconhecido', 'uso_inconsistente', null]);
    }
    expect(await failure(fake({ preview_license_invite: { organization_name: 'Empresa Alfa', plan: 'gratis' } }).previewLicenseInvite(CODE))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    expect(await failure(fake({ preview_license_invite: null }).previewLicenseInvite(CODE))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    expect(await failure(fake({ invite_licenses: { contract_id: 'c1', results: 'x', seats: 6, in_use: 1 } }).inviteLicenses('chave-0022', 'c1', ['a@b.co']))).toEqual(['desconhecido', 'convite_inconsistente', null]);
    // Só as contagens: campos de uso que o banco já não manda (nem os antigos) não chegam ao app.
    expect(await fake({ organization_usage: usageRow({ active: 3, joined_this_month: 2, usage_visible: true, month: '2026-10-01' }) }).getCompanyUsage('o1')).toEqual({
      organizationId: 'o1', seats: 6, invited: 1, active: 3, ended: 0,
    });
  });

  it('os códigos de erro da empresa voltam com o próprio nome, sem o detalhe do banco; só a posição e as vagas livres seguem', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of [
        'email_invalido', 'itens_invalidos', 'contrato_nao_vigente', 'vagas_insuficientes', 'licenca_nao_convidada', 'licenca_nao_ativa', 'convite_invalido', 'ja_tem_licenca',
      ] as const) {
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (invited_email)=(segredo@exemplo.test) já existe. 12345678' });
          expect(await failure(repo.inviteLicenses('chave-4001', 'c1', ['a@b.co']))).toEqual([code, code, null]);
          expect(await failure(repo.renewLicenseInvite('chave-4002', 'l1'))).toEqual([code, code, null]);
          expect(await failure(repo.cancelLicenseInvite('chave-4003', 'l1'))).toEqual([code, code, null]);
          expect(await failure(repo.endLicense('chave-4004', 'l1'))).toEqual([code, code, null]);
          expect(await failure(repo.previewLicenseInvite(CODE))).toEqual([code, code, null]);
          expect(await failure(repo.acceptLicense('chave-4005', CODE))).toEqual([code, code, null]);
          expect(await failure(repo.getCompanyUsage('o1'))).toEqual([code, code, null]);
          expect(await failure(repo.listAdministeredCompanies())).toEqual([code, code, null]);
          expect(await failure(repo.getMyBenefit())).toEqual([code, code, null]);
        }
      }
      const withDetail = (message: string, details: string) => fake({}, {}, { message, code: 'PT409', details }).inviteLicenses('chave-4010', 'c1', ['a@b.co']);
      expect(await failure(withDetail('email_invalido', 'item=7'))).toEqual(['email_invalido', 'email_invalido', 'item=7']);
      expect(await failure(withDetail('vagas_insuficientes', 'disponiveis=2'))).toEqual(['vagas_insuficientes', 'vagas_insuficientes', 'disponiveis=2']);
      expect(await failure(withDetail('vagas_insuficientes', 'disponiveis=dois'))).toEqual(['vagas_insuficientes', 'vagas_insuficientes', null]);
      expect(await failure(withDetail('contrato_nao_vigente', 'disponiveis=2'))).toEqual(['contrato_nao_vigente', 'contrato_nao_vigente', null]);
      expect(await failure(fake({}, {}, { message: 'permission denied for table licenses', code: '42501' }).listAdministeredCompanies())).toEqual(['sem_permissao', 'sem_permissao', null]);
      expect(await failure(fake({}, {}, { message: 'Failed to fetch' }).endLicense('chave-4011', 'l1'))).toEqual(['rede', 'rede', null]);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
});

describe('API real: excluir a conta (Ciclo P, D-058)', () => {
  // Hélio (membro da Família da Irene, com o Pessoal cheio), Irene (titular) e Joel (conta que nunca criou o espaço). Roda no fim: nada
  // dos blocos anteriores depende destas pessoas. Pessoas FICTÍCIAS.
  const TODAY = '2026-10-07';
  const HELIO = '00000000-0000-0000-0000-0000000002a1';
  const IRENE = '00000000-0000-0000-0000-0000000002b1';
  const JOEL = '00000000-0000-0000-0000-0000000002c1';
  const HELIO2 = '00000000-0000-0000-0000-0000000002d1';
  const KATIA = '00000000-0000-0000-0000-0000000002e1';
  const helio = repoFor(HELIO);
  const irene = repoFor(IRENE);
  const joel = repoFor(JOEL);
  const count = (query: string) => Number(adminSql(query));
  let fam = '';
  let helioCtx = '';
  let ireneCtx = '';
  let famRecord = '';

  const record = (accountId: string, description: string): RecordInput => ({ accountId, amountCents: 2500, occurredOn: TODAY, description, category: null });
  /** Um resumo (md5) de tudo que importa nas tabelas de dados: serve para provar que repetir a exclusão não muda nada. */
  const world = () =>
    adminSql(
      `select md5(concat_ws('|',
         (select coalesce(string_agg(t::text, '|' order by t::text), '') from public.financial_records t),
         (select coalesce(string_agg(t::text, '|' order by t::text), '') from public.persons t),
         (select coalesce(string_agg(t::text, '|' order by t::text), '') from public.context_memberships t),
         (select coalesce(string_agg(t::text, '|' order by t::text), '') from public.financial_contexts t),
         (select coalesce(string_agg(id::text, '|' order by id::text), '') from auth.users)))`,
    );

  beforeAll(async () => {
    adminSql(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
         ('${HELIO}', 'helio@exemplo.test', now(), '{"display_name":"Hélio Prado"}'),
         ('${IRENE}', 'irene@exemplo.test', now(), '{"display_name":"Irene Souza"}'),
         ('${JOEL}', 'joel@exemplo.test', now(), '{"display_name":"Joel Reis"}')`,
    );
    helioCtx = (await helio.ensurePersonalSpace('Conta principal')).personalContextId;
    ireneCtx = (await irene.ensurePersonalSpace('Conta principal')).personalContextId;
  });

  it('1. a Família da Irene, o Pessoal do Hélio e o que ele anotou nos dois lados', async () => {
    fam = (await irene.createFamily(newOperationKey(), 'Casa da Irene')).context.id;
    const invite = await irene.createFamilyInvite(newOperationKey(), fam, 'membro');
    await helio.acceptFamilyInvite(newOperationKey(), invite.code!);
    const hAcc = (await helio.getSpace())!.accounts[0]!.id;
    const fAcc = (await helio.listAccounts(fam))[0]!.id;
    await helio.createRecord(newOperationKey(), helioCtx, 'despesa', record(hAcc, 'Mercado do Hélio'));
    await helio.createCommitment(newOperationKey(), helioCtx, { description: 'Internet do Hélio', amountCents: 9000, dueOn: '2026-10-20', category: null });
    famRecord = (await helio.createRecord(newOperationKey(), fam, 'despesa', record(fAcc, 'Padaria da casa'))).id;
    await irene.createRecord(newOperationKey(), ireneCtx, 'despesa', record((await irene.getSpace())!.accounts[0]!.id, 'Mercado da Irene'));
    expect(count(`select count(*) from public.financial_records where context_id = '${helioCtx}'`)).toBe(1);
    expect(count(`select count(*) from public.financial_records where context_id = '${fam}' and created_by = '${HELIO}'`)).toBe(1);
  });

  it('2. recusas: sem sessão, confirmação errada de todos os jeitos, chave já usada e titular com outras pessoas; nada muda', async () => {
    const used = newOperationKey();
    await helio.createRecord(used, helioCtx, 'receita', record((await helio.getSpace())!.accounts[0]!.id, 'Bônus'));
    const before = world();
    const anon = new SupabaseRepository(clientFor(null), { id: HELIO });
    expect(await err(anon.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey()))).toBe('sem_permissao');
    const denied = await clientFor(null).rpc('delete_my_account', { p_confirmation: 'EXCLUIR', p_key: newOperationKey() });
    expect(denied.error?.code).toBe('42501');
    expect(denied.error?.message).toMatch(/permission denied/);
    for (const bad of ['excluir', ' EXCLUIR', 'EXCLUIR ', '', 'SIM', 'EXCLUIR!']) expect(await err(helio.deleteMyAccount(bad, newOperationKey())), JSON.stringify(bad)).toBe('confirmacao_invalida');
    expect(await err(helio.deleteMyAccount(DELETE_CONFIRMATION_WORD, used))).toBe('chave_reutilizada');
    // A titular com outras pessoas ativas passa a titularidade ou remove as pessoas antes.
    expect(await err(irene.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey()))).toBe('transferir_antes');
    expect([...DELETE_ERROR_CODES]).toEqual(['confirmacao_invalida', 'transferir_antes']);
    expect(world()).toBe(before);
    expect(count(`select count(*) from auth.users where id in ('${HELIO}', '${IRENE}')`)).toBe(2);
    expect((await irene.getFamily())!.members.filter((m) => m.status === 'ativo')).toHaveLength(2);
    expect((await irene.listRecords(ireneCtx, '2026-10')).length).toBe(1);
  });

  it('3. Hélio exclui: o Pessoal some de verdade, o que ele anotou na Família fica como "Pessoa que saiu", e a Irene não perde nada', async () => {
    const ireneBefore = adminSql(`select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.financial_records t where t.context_id in ('${ireneCtx}', '${fam}') and t.created_by <> '${HELIO}'`);
    const key = newOperationKey();
    await helio.deleteMyAccount(DELETE_CONFIRMATION_WORD, key);
    // O banco: a conta, o Pessoal e o rastro saíram; sobrou só a linha anônima, enquanto ele é autor na Família.
    expect(count(`select count(*) from auth.users where id = '${HELIO}' or lower(email) = 'helio@exemplo.test'`)).toBe(0);
    expect(count(`select count(*) from public.financial_contexts where owner_person_id = '${HELIO}'`)).toBe(0);
    expect(count(`select count(*) from public.financial_records where context_id = '${helioCtx}'`)).toBe(0);
    expect(count(`select count(*) from public.commitments where context_id = '${helioCtx}'`)).toBe(0);
    expect(count(`select count(*) from public.record_operations where actor_id = '${HELIO}'`)).toBe(0);
    expect(adminSql(`select (deleted_at is not null)::text || '|' || display_name from public.persons where id = '${HELIO}'`)).toBe('true|');
    expect(count(`select count(*) from public.financial_records where context_id = '${fam}' and created_by = '${HELIO}'`)).toBe(1);
    // A Irene: a Família segue, o que ele anotou continua à vista e a autoria é "Pessoa que saiu".
    const family = (await irene.getFamily())!;
    const gone = family.members.find((m) => m.personId === HELIO)!;
    expect(gone).toMatchObject({ firstName: FAMILY_DEPARTED_NAME, status: 'ex-membro', role: 'membro', isMe: false });
    expect(authorLabel(family.members, HELIO)).toBe('Pessoa que saiu');
    expect(JSON.stringify(family)).not.toMatch(/Hélio|Helio|Prado|helio@/);
    expect((await irene.listRecords(fam, '2026-10')).map((r) => r.description)).toEqual(['Padaria da casa']);
    expect((await irene.getRecord(famRecord))!.createdBy).toBe(HELIO);
    expect((await irene.listRecords(ireneCtx, '2026-10')).map((r) => r.description)).toEqual(['Mercado da Irene']);
    expect(adminSql(`select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.financial_records t where t.context_id in ('${ireneCtx}', '${fam}') and t.created_by <> '${HELIO}'`)).toBe(ireneBefore);
    // Repetir a mesma chave (e outra) com o token ainda válido responde sem erro e sem efeito.
    const w = world();
    await helio.deleteMyAccount(DELETE_CONFIRMATION_WORD, key);
    await helio.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey());
    expect(world()).toBe(w);
  });

  it('4. a conta não existe mais: a linha de auth.users sumiu e, com o token antigo ou com um token novo para o mesmo id, nada é lido, recriado nem gravado', async () => {
    const w = world();
    // Entrar de novo, no servidor de autenticação de verdade, exige a linha de auth.users (e-mail e senha): ela sumiu, e o e-mail está livre.
    expect(count(`select count(*) from auth.users where id = '${HELIO}' or lower(email) = 'helio@exemplo.test'`)).toBe(0);
    // Este ambiente só tem o PostgREST, que confere a assinatura do token e não o usuário. O equivalente a "token novo recusado" é um token
    // novo para o mesmo id (outro iat e outro jti) que, como o antigo, não lê, não recria a conta e não grava nada.
    const fresh = new SupabaseRepository(
      createClient(API, ANON_KEY(), { accessToken: async () => jwt({ role: 'authenticated', sub: HELIO, iat: Math.floor(Date.now() / 1000) + 1, jti: randomUUID() }) }),
      { id: HELIO },
    );
    const accountId = (await irene.listAccounts(fam))[0]!.id;
    for (const [name, repo] of [['token antigo', helio], ['token novo', fresh]] as const) {
      expect(await repo.getSpace(), name).toBeNull();
      expect(await err(repo.ensurePersonalSpace('Conta principal')), name).toBe('email_nao_confirmado');
      expect(await repo.getFamily(), name).toBeNull();
      expect(await repo.listRecords(fam, '2026-10'), name).toEqual([]);
      expect(await repo.listRecords(helioCtx, '2026-10'), name).toEqual([]);
      expect(await err(repo.createFamily(newOperationKey(), 'Casa fantasma')), name).toBe('sem_permissao');
      expect(await err(repo.createRecord(newOperationKey(), fam, 'despesa', record(accountId, 'x'))), name).toBe('sem_permissao');
      expect(await repo.getMyBenefit(), name).toBeNull();
      // A linha anônima é só dele para ler, e ele não a renomeia.
      const db = repo === helio ? clientFor(HELIO) : createClient(API, ANON_KEY(), { accessToken: async () => jwt({ role: 'authenticated', sub: HELIO, jti: randomUUID() }) });
      const own = await db.from('persons').select('id, display_name, deleted_at');
      expect(own.error, name).toBeNull();
      expect(own.data, name).toEqual([{ id: HELIO, display_name: '', deleted_at: expect.any(String) }]);
      const rename = await db.from('persons').update({ display_name: 'Hélio Prado' }).eq('id', HELIO).select();
      expect(rename.data ?? [], name).toEqual([]);
    }
    // Nada voltou a existir: nem usuário, nem Pessoal, nem pessoa viva; o resumo de todas as tabelas é o mesmo.
    expect(count(`select count(*) from auth.users where id = '${HELIO}'`)).toBe(0);
    expect(count(`select count(*) from public.financial_contexts where owner_person_id = '${HELIO}'`)).toBe(0);
    expect(count(`select count(*) from public.persons where id = '${HELIO}' and deleted_at is null`)).toBe(0);
    expect(world()).toBe(w);
  });

  it('5. o e-mail fica livre: a conta nova começa vazia e a Irene não a vê na Família', async () => {
    adminSql(`insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values ('${HELIO2}', 'Helio@Exemplo.test', now(), '{"display_name":"Hélio Prado"}')`);
    const novo = repoFor(HELIO2);
    expect(await novo.getSpace()).toBeNull();
    const space = await novo.ensurePersonalSpace('Conta principal');
    expect(space.personalContextId).not.toBe(helioCtx);
    expect(space.accounts).toHaveLength(1);
    expect(await novo.listRecords(space.personalContextId, '2026-10')).toEqual([]);
    expect(await novo.listCommitments(space.personalContextId, '2026-10')).toEqual([]);
    expect(await novo.getFamily()).toBeNull();
    expect(await novo.listRecords(fam, '2026-10')).toEqual([]);
    expect((await irene.getFamily())!.members.map((m) => m.personId)).not.toContain(HELIO2);
  });

  it('5b. outro aparelho grava na Família durante a exclusão (duas conexões de verdade): a gravação é recusada, nada da pessoa sobra e a exclusão termina', async () => {
    // Kátia entra na Família da Irene, anota nela e no Pessoal. Uma sessão separada executa a exclusão e segura a transação aberta; a
    // gravação do outro aparelho espera a linha da pessoa. Quando a exclusão termina, a gravação já não encontra a conta e é desfeita.
    adminSql(`insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values ('${KATIA}', 'katia@exemplo.test', now(), '{"display_name":"Kátia Alves"}')`);
    const katia = repoFor(KATIA);
    const kSpace = await katia.ensurePersonalSpace('Conta principal');
    await katia.acceptFamilyInvite(newOperationKey(), (await irene.createFamilyInvite(newOperationKey(), fam, 'membro')).code!);
    const fAcc = (await katia.listAccounts(fam))[0]!.id;
    await katia.createRecord(newOperationKey(), fam, 'despesa', record(fAcc, 'Feira da Kátia'));
    await katia.createRecord(newOperationKey(), kSpace.personalContextId, 'despesa', record(kSpace.accounts[0]!.id, 'Mercado da Kátia'));
    expect(count(`select count(*) from public.record_operations where actor_id = '${KATIA}'`)).toBeGreaterThan(0);

    const holder = spawn('psql', ['-v', 'ON_ERROR_STOP=1', '-qAt', '-d', process.env.CLAREVO_DB!], { stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    holder.stdout.on('data', (d) => {
      out += String(d);
    });
    const until = async (check: () => boolean, what: string) => {
      const start = Date.now();
      while (!check()) {
        if (Date.now() - start > 20000) throw new Error(`tempo esgotado esperando: ${what}`);
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
    };
    let write: Promise<string | null>;
    try {
      holder.stdin.write(
        `begin;\nset local role authenticated;\nselect set_config('request.jwt.claim.sub', '${KATIA}', true);\nselect public.delete_my_account('EXCLUIR', 'api-corrida-excluir-0001');\nselect 'exclusao-feita';\n`,
      );
      await until(() => out.includes('exclusao-feita'), 'a sessão de apoio executar a exclusão e segurar a transação');
      // O outro aparelho grava na Família agora: espera (a exclusão ainda não terminou).
      write = err(katia.createRecord(newOperationKey(), fam, 'despesa', record(fAcc, 'Feira fantasma')));
      await until(() => count(`select count(*) from pg_locks where not granted`) >= 1, 'a gravação esperar a exclusão');
      holder.stdin.write('commit;\n');
      holder.stdin.end();
      expect(await write).toBe('sem_permissao');
    } finally {
      holder.stdin.end();
      holder.kill();
    }
    // Nada da Kátia sobrou além do que a regra 3 mantém: a anotação antiga na Família, com a autoria anônima.
    expect(count(`select count(*) from auth.users where id = '${KATIA}'`)).toBe(0);
    expect(count(`select count(*) from public.financial_records where description = 'Feira fantasma'`)).toBe(0);
    expect(count(`select count(*) from public.financial_records where context_id = '${fam}' and created_by = '${KATIA}'`)).toBe(1);
    expect(count(`select count(*) from public.financial_records where context_id = '${kSpace.personalContextId}'`)).toBe(0);
    expect(count(`select count(*) from public.record_operations where actor_id = '${KATIA}'`)).toBe(0);
    expect(count(`select count(*) from public.context_activity where person_id = '${KATIA}'`)).toBe(0);
    expect(adminSql(`select (deleted_at is not null)::text || '|' || display_name from public.persons where id = '${KATIA}'`)).toBe('true|');
    expect((await irene.listRecords(fam, '2026-10')).map((r) => r.description).sort()).toEqual(['Feira da Kátia', 'Padaria da casa'].sort());
    // A mesma corrida ao contrário (a gravação chegou antes e terminou) está em supabase/tests/99_exclusao.sql, seção 10 (S6).
  });

  it('6. Irene, agora sozinha na Família, exclui: o Pessoal e a Família somem, e a pessoa anônima do Hélio some com ela', async () => {
    await irene.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey());
    expect(count(`select count(*) from auth.users where id = '${IRENE}'`)).toBe(0);
    expect(count(`select count(*) from public.financial_contexts where id in ('${fam}', '${ireneCtx}')`)).toBe(0);
    expect(count(`select count(*) from public.financial_records where context_id in ('${fam}', '${ireneCtx}')`)).toBe(0);
    expect(count(`select count(*) from public.persons where id in ('${IRENE}', '${HELIO}', '${KATIA}')`)).toBe(0);
    expect(count(`select count(*) from public.context_memberships where context_id = '${fam}'`)).toBe(0);
    // A conta nova do e-mail do Hélio não foi tocada.
    expect(count(`select count(*) from public.persons where id = '${HELIO2}' and deleted_at is null`)).toBe(1);
    expect((await repoFor(HELIO2).getSpace())).not.toBeNull();
    expect(await irene.getSpace()).toBeNull();
  });

  it('7. conta que nunca criou o espaço também exclui; a repetição responde sem erro', async () => {
    expect(await joel.getSpace()).toBeNull();
    const key = newOperationKey();
    await joel.deleteMyAccount(DELETE_CONFIRMATION_WORD, key);
    expect(count(`select count(*) from auth.users where id = '${JOEL}'`)).toBe(0);
    await joel.deleteMyAccount(DELETE_CONFIRMATION_WORD, key);
  });
});

describe('conversor da exclusão da conta', () => {
  // Sem rede: os argumentos de delete_my_account, o resultado, os códigos de erro novos e a leitura de "Pessoa que saiu".
  const calls: [string, Record<string, unknown>][] = [];
  const ctxRow = { id: 'fam1', name: 'Casa Lima', created_at: '2026-10-07T12:00:00Z' };
  const member = (over: Record<string, unknown> = {}) => ({
    person_id: 'p1', first_name: 'Ana', role: 'titular', status: 'ativo', is_me: true, joined_at: '2026-10-07T12:00:00Z', left_at: null, ...over,
  });
  const query = (result: { data: unknown; error: unknown }) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'is', 'gt', 'in', 'order', 'range', 'limit', 'maybeSingle']) q[m] = () => q;
    q.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
    return q;
  };
  const fake = (rpc: Record<string, unknown>, tables: Record<string, unknown> = {}, error: unknown = null) => {
    const db = {
      from: (table: string) => query(error ? { data: null, error } : { data: tables[table] ?? null, error: null }),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push([fn, args]);
        return error ? { data: null, error } : { data: rpc[fn] ?? null, error: null };
      },
    };
    return new SupabaseRepository(db as unknown as SupabaseClient, { id: 'p1' });
  };
  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof RepoError ? [e.code, e.message, e.detail ?? null] : String(e)));

  it('chama delete_my_account com a palavra exata e a chave (p_confirmation e p_key) e só aceita {deleted: true}', async () => {
    calls.length = 0;
    await fake({ delete_my_account: { deleted: true } }).deleteMyAccount(DELETE_CONFIRMATION_WORD, 'chave-0001');
    expect(calls).toEqual([['delete_my_account', { p_confirmation: 'EXCLUIR', p_key: 'chave-0001' }]]);
    for (const data of [null, {}, { deleted: false }, { deleted: 'true' }, 'ok']) {
      expect(await failure(fake({ delete_my_account: data }).deleteMyAccount(DELETE_CONFIRMATION_WORD, 'chave-0002'))).toEqual(['desconhecido', 'exclusao_inconsistente', null]);
    }
  });

  it('as duas recusas novas e as comuns voltam com o próprio nome, sem o detalhe do banco; a rede é a rede', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      for (const code of ['confirmacao_invalida', 'transferir_antes', 'chave_reutilizada', 'nao_autenticado'] as const) {
        for (const message of [code, `ERROR: ${code}`]) {
          const repo = fake({}, {}, { message, code: 'PT409', details: 'Key (id)=(0000)=(segredo) já existe. 12345678' });
          expect(await failure(repo.deleteMyAccount(DELETE_CONFIRMATION_WORD, 'chave-4001'))).toEqual([code, code, null]);
        }
      }
      expect(await failure(fake({}, {}, { message: 'permission denied for function delete_my_account', code: '42501' }).deleteMyAccount(DELETE_CONFIRMATION_WORD, 'chave-4002'))).toEqual(['sem_permissao', 'sem_permissao', null]);
      expect(await failure(fake({}, {}, { message: 'Failed to fetch' }).deleteMyAccount(DELETE_CONFIRMATION_WORD, 'chave-4003'))).toEqual(['rede', 'rede', null]);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });

  it('"Pessoa que saiu" é o único primeiro nome com espaço além do neutro, e só como ex-membro', async () => {
    const gone = member({ person_id: 'p9', first_name: FAMILY_DEPARTED_NAME, role: 'membro', status: 'ex-membro', is_me: false, left_at: '2026-10-09T00:00:00Z', joined_at: '2026-10-02T00:00:00Z' });
    const f = (await fake({}, { financial_contexts: [ctxRow], family_member_items: [gone, member()] }).getFamily())!;
    expect(f.members.map((m) => `${m.firstName}:${m.status}`)).toEqual(['Ana:ativo', 'Pessoa que saiu:ex-membro']);
    expect(authorLabel(f.members, 'p9')).toBe('Pessoa que saiu');
    // Ativo com este rótulo é defeito (quem saiu nunca está ativo), e variações do rótulo e nomes com espaço também.
    for (const over of [{ first_name: FAMILY_DEPARTED_NAME, status: 'ativo', left_at: null }, { first_name: 'Pessoa que saiu da Família', status: 'ex-membro', left_at: '2026-10-09T00:00:00Z' }, { first_name: 'pessoa que saiu', status: 'ex-membro', left_at: '2026-10-09T00:00:00Z' }]) {
      expect(await failure(fake({}, { financial_contexts: [ctxRow], family_member_items: [member(over as Record<string, unknown>), member({ person_id: 'p2', first_name: 'Bia', is_me: false })] }).getFamily())).toEqual(['desconhecido', 'familia_inconsistente', null]);
    }
  });
});

describe('API real: Conferi este mês (Ciclo S, D-060)', () => {
  // Lívia (titular da Casa Moura, com o Pessoal), Mário (membro), Nádia (só vê), Pedro (de fora) e Rita (repetição com a resposta
  // perdida). A marca "Conferi este mês" não muda nenhum total, não é anotação e vale por contexto. Roda no fim: nada dos blocos anteriores
  // depende destas pessoas. Pessoas FICTÍCIAS.
  const TODAY = '2026-10-07';
  const LIVIA = '00000000-0000-0000-0000-0000000003a1';
  const MARIO = '00000000-0000-0000-0000-0000000003b1';
  const NADIA = '00000000-0000-0000-0000-0000000003c1';
  const PEDRO = '00000000-0000-0000-0000-0000000003d1';
  const RITA = '00000000-0000-0000-0000-0000000003e1';
  const livia = repoFor(LIVIA);
  const mario = repoFor(MARIO);
  const nadia = repoFor(NADIA);
  const pedro = repoFor(PEDRO);
  let liviaCtx = '';
  let liviaAcc = '';
  let fam = '';
  let famAcc = '';

  const fail = async (p: Promise<unknown>) => (await p.then(() => null, (e: unknown) => e)) as RepoError;
  const row = async (who: SupabaseRepository, ctx: string, month: IsoMonth) => (await who.monthsOverview(ctx, month, month))[0]!;
  const flags = async (who: SupabaseRepository, ctx: string, month: IsoMonth) => {
    const r = await row(who, ctx, month);
    return [r.receivedChecked, r.paidChecked, r.receivedCount, r.paidCount];
  };
  // As marcas LIGADAS do contexto ("2026-08 pagamentos v1; ..."), direto na tabela; rows() traz todas as linhas, ligadas e desligadas.
  const marks = (ctx: string) => adminSql(`select coalesce(string_agg(to_char(month, 'YYYY-MM') || ' ' || kind || ' v' || version, '; ' order by month, kind), '-') from public.month_checks where context_id = '${ctx}' and checked`);
  const rows = (ctx: string) => adminSql(`select coalesce(string_agg(to_char(month, 'YYYY-MM') || ' ' || kind || ' v' || version || case when checked then ' on' else ' off' end, '; ' order by month, kind), '-') from public.month_checks where context_id = '${ctx}'`);
  const versions = async (who: SupabaseRepository, ctx: string, month: IsoMonth) => {
    const r = await row(who, ctx, month);
    return [r.receivedCheckVersion, r.paidCheckVersion, r.cardPurchaseCount];
  };
  const totals = async (who: SupabaseRepository, ctx: string, month: IsoMonth) => {
    const s = summarizeMonth(await who.listRecords(ctx, month), ctx, month);
    return [s.receivedCents, s.paidCents, s.differenceCents];
  };
  const expense = (who: SupabaseRepository, ctx: string, acc: string, occurredOn: IsoDate, amountCents = 3000) =>
    who.createRecord(newOperationKey(), ctx, 'despesa', { accountId: acc, amountCents, occurredOn, description: 'Farmácia', category: null });

  beforeAll(async () => {
    adminSql(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
         ('${LIVIA}', 'livia@exemplo.test', now(), '{"display_name":"Lívia Moura"}'),
         ('${MARIO}', 'mario@exemplo.test', now(), '{"display_name":"Mário Moura"}'),
         ('${NADIA}', 'nadia@exemplo.test', now(), '{"display_name":"Nádia Moura"}'),
         ('${PEDRO}', 'pedro@exemplo.test', now(), '{"display_name":"Pedro Lima"}'),
         ('${RITA}', 'rita.s@exemplo.test', now(), '{"display_name":"Rita Sá"}')`,
    );
    const space = await livia.ensurePersonalSpace('Conta principal');
    liviaCtx = space.personalContextId;
    liviaAcc = space.accounts[0]!.id;
    for (const r of [mario, nadia, pedro, repoFor(RITA)]) await r.ensurePersonalSpace('Conta principal');
    fam = (await livia.createFamily(newOperationKey(), 'Casa Moura')).context.id;
    famAcc = (await livia.listAccounts(fam))[0]!.id;
    await mario.acceptFamilyInvite(newOperationKey(), (await livia.createFamilyInvite(newOperationKey(), fam, 'membro')).code!);
    await nadia.acceptFamilyInvite(newOperationKey(), (await livia.createFamilyInvite(newOperationKey(), fam, 'leitor')).code!);
  });

  it('1. conta nova: nenhuma marca de exemplo; a leitura traz as marcas em false e a mesma contagem de antes', async () => {
    expect(marks(liviaCtx)).toBe('-');
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([false, false, 0, 0]);
    const six = await livia.monthsOverview(liviaCtx, '2026-05', '2026-10');
    expect(six).toHaveLength(6);
    for (const r of six) {
      expect(r).toEqual({ month: r.month, receivedCount: 0, receivedCents: 0, paidCount: 0, paidCents: 0, receivedChecked: false, paidChecked: false, receivedCheckVersion: 0, paidCheckVersion: 0, cardPurchaseCount: 0 });
    }
  });

  it('2. marcar: devolve a marca, a leitura mostra só o tipo marcado, nenhum total muda e a atividade não conta', async () => {
    await expense(livia, liviaCtx, liviaAcc, '2026-09-10', 4500);
    const before = await totals(livia, liviaCtx, '2026-08');
    const activityBefore = await livia.getReturnReviewState(liviaCtx);
    expect(activityBefore.activity).toMatchObject({ lastWriteOn: TODAY });
    // As marcas são feitas em OUTRO dia que o da última anotação (12/10, ainda em outubro): se marcar contasse como anotação, o dia da
    // última anotação mudaria e o teste falharia.
    const later = repoFor(LIVIA, '2026-10-12');
    const key = newOperationKey();
    const w = await later.setMonthCheck(key, liviaCtx, '2026-08', 'pagamentos', 0);
    expect(w).toMatchObject({ contextId: liviaCtx, month: '2026-08', kind: 'pagamentos', checked: true, version: 1 });
    expect(w.checkedAt).toMatch(/^2026-|^20\d\d-/);
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([false, true, 0, 0]);
    expect((await later.setMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'recebimentos', 0)).kind).toBe('recebimentos');
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, true, 0, 0]);
    expect(await versions(livia, liviaCtx, '2026-08')).toEqual([1, 1, 0]);
    expect(await totals(livia, liviaCtx, '2026-08')).toEqual(before);
    expect(await later.getReturnReviewState(liviaCtx)).toEqual(activityBefore);
    expect((await later.getReturnReviewState(liviaCtx)).activity).toMatchObject({ lastWriteOn: TODAY });
    expect(marks(liviaCtx)).toBe('2026-08 pagamentos v1; 2026-08 recebimentos v1');
    // Repetir devolve o mesmo, sem outra marca; a mesma chave com outros argumentos, ou de outra ação, é recusada.
    expect(await later.setMonthCheck(key, liviaCtx, '2026-08', 'pagamentos', 0)).toEqual(w);
    expect(await err(livia.setMonthCheck(key, liviaCtx, '2026-08', 'recebimentos', 0))).toBe('chave_reutilizada');
    expect(await err(livia.clearMonthCheck(key, liviaCtx, '2026-08', 'pagamentos', 1))).toBe('chave_reutilizada');
    expect(marks(liviaCtx)).toBe('2026-08 pagamentos v1; 2026-08 recebimentos v1');
    // A marca de setembro não existe: setembro tem registros nos dois tipos? Só Pago; marcar Recebido vale, marcar Pago, não.
    expect(await err(livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-09', 'pagamentos', 0))).toBe('mes_com_registros');
    expect((await livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-09', 'recebimentos', 0)).checked).toBe(true);
  });

  it('3. recusas: mês atual e futuro, outro dia que não o 1º, tipo, versão e permissão; recusa não grava nem gasta a chave', async () => {
    const before = marks(liviaCtx);
    const key = newOperationKey();
    for (const month of ['2026-10', '2026-11', '2031-01']) {
      expect(await err(livia.setMonthCheck(key, liviaCtx, month, 'pagamentos', 0))).toBe('mes_invalido');
    }
    // O banco só aceita o primeiro dia do mês; o repositório sempre manda o dia 1, então o dia 15 vai direto à função.
    const db = clientFor(LIVIA);
    const raw = await db.rpc('set_month_check', { p_context: liviaCtx, p_month: '2026-07-15', p_kind: 'pagamentos', p_key: key, p_version: 0 });
    expect(raw.error?.message).toBe('mes_invalido');
    expect(await err(livia.setMonthCheck(key, liviaCtx, '2026-07', 'gastos' as never, 0))).toBe('tipo_invalido');
    // Versão: marcar o que já está marcado, ou com versão que não é 0; desmarcar com a versão errada ou sem marca.
    const stale = await fail(livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'pagamentos', 0));
    expect([stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
    const none = await fail(livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-07', 'pagamentos', 1));
    expect([none.code, none.detail]).toEqual(['versao_desatualizada', 'versao_atual=0']);
    const wrong = await fail(livia.clearMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'pagamentos', 2));
    expect([wrong.code, wrong.detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
    const absent = await fail(livia.clearMonthCheck(newOperationKey(), liviaCtx, '2026-07', 'pagamentos', 1));
    expect([absent.code, absent.detail]).toEqual(['versao_desatualizada', 'versao_atual=0']);
    // Pessoa de fora: nem lê nem escreve, no Pessoal da Lívia e na Casa Moura; contexto que não existe dá o mesmo erro.
    for (const ctx of [liviaCtx, fam, randomUUID()]) {
      expect(await err(pedro.setMonthCheck(newOperationKey(), ctx, '2026-07', 'pagamentos', 0))).toBe('sem_permissao');
      expect(await err(pedro.clearMonthCheck(newOperationKey(), ctx, '2026-08', 'pagamentos', 1))).toBe('sem_permissao');
      expect(await err(pedro.monthsOverview(ctx, '2026-08', '2026-08'))).toBe('sem_permissao');
    }
    const peek = await clientFor(PEDRO).from('month_checks').select('*');
    expect(peek.error).toBeNull();
    expect(peek.data).toEqual([]);
    expect(marks(liviaCtx)).toBe(before);
    // Sem sessão: o anônimo não executa nem lê.
    const anon = clientFor(null);
    expect((await anon.rpc('set_month_check', { p_context: liviaCtx, p_month: '2026-07-01', p_kind: 'pagamentos', p_key: newOperationKey(), p_version: 0 })).error?.code).toBe('42501');
    expect((await anon.rpc('months_overview', { p_context_id: liviaCtx, p_from: '2026-08-01', p_to: '2026-08-01' })).error?.code).toBe('42501');
    expect((await anon.from('month_checks').select('*')).error?.code).toBe('42501');
  });

  it('4. gravação direta recusada: nem a dona do contexto insere, muda ou apaga em month_checks', async () => {
    const db = clientFor(LIVIA);
    const ins = await db.from('month_checks').insert({ context_id: liviaCtx, month: '2026-06-01', kind: 'pagamentos', checked: true, updated_by: LIVIA });
    expect(ins.error?.code).toBe('42501');
    const upd = await db.from('month_checks').update({ kind: 'recebimentos' }).eq('context_id', liviaCtx);
    expect(upd.error?.code).toBe('42501');
    const off = await db.from('month_checks').update({ checked: false, version: 2 }).eq('context_id', liviaCtx);
    expect(off.error?.code).toBe('42501');
    const del = await db.from('month_checks').delete().eq('context_id', liviaCtx);
    expect(del.error?.code).toBe('42501');
    expect(marks(liviaCtx)).toBe('2026-08 pagamentos v1; 2026-08 recebimentos v1; 2026-09 recebimentos v1');
    // A leitura direta traz as marcas do contexto (RLS) e só elas.
    const read = await db.from('month_checks').select('context_id, month, kind, checked, updated_by, version').eq('context_id', liviaCtx);
    expect(read.data).toHaveLength(3);
    expect(read.data!.every((r) => r.updated_by === LIVIA && r.version === 1 && r.checked === true)).toBe(true);
  });

  it('5. a marca deixa de valer com um registro do tipo no mês, sem ser apagada, e volta a valer quando o registro sai', async () => {
    const first = await expense(livia, liviaCtx, liviaAcc, '2026-08-31', 7000);
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, false, 0, 1]);
    expect(marks(liviaCtx)).toContain('2026-08 pagamentos v1');
    const second = await expense(livia, liviaCtx, liviaAcc, '2026-08-01', 2000);
    await livia.deleteRecord(newOperationKey(), first.id, first.version);
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, false, 0, 1]);
    await livia.deleteRecord(newOperationKey(), second.id, second.version);
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, true, 0, 0]);
    // Marcar de novo com a marca (que deixou de valer) ainda ligada: versão desatualizada, não duplica.
    await expense(livia, liviaCtx, liviaAcc, '2026-08-15', 100);
    const again = await fail(livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'pagamentos', 0));
    expect([again.code, again.detail]).toEqual(['versao_desatualizada', 'versao_atual=1']);
    expect(await versions(livia, liviaCtx, '2026-08')).toEqual([1, 1, 0]);
    // Desmarcar vale mesmo com registro no mês; a linha fica, desligada, na versão 2.
    const off = await livia.clearMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'pagamentos', 1);
    expect(off).toMatchObject({ checked: false, version: 2, checkedAt: null });
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, false, 0, 1]);
    expect(rows(liviaCtx)).toBe('2026-08 pagamentos v2 off; 2026-08 recebimentos v1 on; 2026-09 recebimentos v1 on');
  });

  it('6. desmarcar: a versão certa, a repetição devolve o mesmo e o mês pode ser marcado de novo (a versão só cresce)', async () => {
    const key = newOperationKey();
    const cleared = await livia.clearMonthCheck(key, liviaCtx, '2026-08', 'recebimentos', 1);
    expect(cleared).toEqual({ contextId: liviaCtx, month: '2026-08', kind: 'recebimentos', checked: false, version: 2, checkedAt: null });
    expect(await livia.clearMonthCheck(key, liviaCtx, '2026-08', 'recebimentos', 1)).toEqual(cleared);
    expect(await err(livia.setMonthCheck(key, liviaCtx, '2026-08', 'recebimentos', 0))).toBe('chave_reutilizada');
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([false, false, 0, 1]);
    expect(await versions(livia, liviaCtx, '2026-08')).toEqual([2, 2, 0]);
    // Marcar manda a versão que a tela leu (2): a versão velha (0, de quando não havia linha, ou 1) é recusada.
    for (const stale of [0, 1, 3]) {
      const out = await fail(livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'recebimentos', stale));
      expect([out.code, out.detail]).toEqual(['versao_desatualizada', 'versao_atual=2']);
    }
    // Desmarcar o que já está desligado, mesmo com a versão da linha, também é recusado.
    const twice = await fail(livia.clearMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'recebimentos', 2));
    expect([twice.code, twice.detail]).toEqual(['versao_desatualizada', 'versao_atual=2']);
    const set = await livia.setMonthCheck(newOperationKey(), liviaCtx, '2026-08', 'recebimentos', 2);
    expect(set).toMatchObject({ checked: true, version: 3 });
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, false, 0, 1]);
    expect(await versions(livia, liviaCtx, '2026-08')).toEqual([3, 2, 0]);
    expect(rows(liviaCtx)).toBe('2026-08 pagamentos v2 off; 2026-08 recebimentos v3 on; 2026-09 recebimentos v1 on');
  });

  it('6b. dois aparelhos: cada um manda a versão que leu, e a versão antiga é recusada, em marcar e em desmarcar', async () => {
    // Fevereiro de 2026, tipo pagamentos, na conta da Lívia: os dois aparelhos são a mesma pessoa com o mesmo mês aberto.
    const A = repoFor(LIVIA);
    const B = repoFor(LIVIA);
    const stale = async (p: Promise<unknown>) => {
      const out = await fail(p);
      return [out.code, out.detail];
    };
    // Os dois leram "sem linha" (versão 0): A marca; B, com a versão 0, é recusado e recebe a versão nova.
    expect((await versions(B, liviaCtx, '2026-02'))[1]).toBe(0);
    expect(await A.setMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 0)).toMatchObject({ checked: true, version: 1 });
    expect(await stale(B.setMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 0))).toEqual(['versao_desatualizada', 'versao_atual=1']);
    // Os dois leram "marcado, versão 1": A desmarca (versão 2); B, com a versão 1, é recusado, e a marca segue desligada.
    expect(await A.clearMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 1)).toMatchObject({ checked: false, version: 2 });
    expect(await stale(B.clearMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 1))).toEqual(['versao_desatualizada', 'versao_atual=2']);
    expect(await flags(B, liviaCtx, '2026-02')).toEqual([false, false, 0, 0]);
    // B lê de novo (versão 2) e marca (versão 3); A, que também leu a 2, é recusado nos dois pedidos.
    expect(await B.setMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 2)).toMatchObject({ checked: true, version: 3 });
    expect(await stale(A.setMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 2))).toEqual(['versao_desatualizada', 'versao_atual=3']);
    expect(await stale(A.clearMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 2))).toEqual(['versao_desatualizada', 'versao_atual=3']);
    // A resposta de uma repetição é o estado de agora: a chave de uma marcação antiga, repetida depois de desmarcar, devolve "desligada".
    const kept = newOperationKey();
    expect(await A.clearMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 3)).toMatchObject({ checked: false, version: 4 });
    expect(await A.setMonthCheck(kept, liviaCtx, '2026-02', 'pagamentos', 4)).toMatchObject({ checked: true, version: 5 });
    await B.clearMonthCheck(newOperationKey(), liviaCtx, '2026-02', 'pagamentos', 5);
    expect(await A.setMonthCheck(kept, liviaCtx, '2026-02', 'pagamentos', 4)).toMatchObject({ checked: false, version: 6, checkedAt: null });
    expect(await versions(A, liviaCtx, '2026-02')).toEqual([0, 6, 0]);
    expect(rows(liviaCtx)).toBe('2026-02 pagamentos v6 off; 2026-08 pagamentos v2 off; 2026-08 recebimentos v3 on; 2026-09 recebimentos v1 on');
  });

  it('7. a resposta se perde: a marca ficou gravada e repetir com a mesma chave devolve a marca, sem refazer', async () => {
    const rita = new SupabaseRepository(clientFor(RITA, undefined, lostResponse), { id: RITA });
    const ritaCtx = (await repoFor(RITA).getSpace())!.personalContextId;
    const key = newOperationKey();
    expect(await err(rita.setMonthCheck(key, ritaCtx, '2026-08', 'pagamentos', 0))).toBe('rede');
    expect(await flags(repoFor(RITA), ritaCtx, '2026-08')).toEqual([false, true, 0, 0]);
    const again = await repoFor(RITA).setMonthCheck(key, ritaCtx, '2026-08', 'pagamentos', 0);
    expect(again).toMatchObject({ checked: true, version: 1 });
    expect(marks(ritaCtx)).toBe('2026-08 pagamentos v1');
    const keyClear = newOperationKey();
    expect(await err(rita.clearMonthCheck(keyClear, ritaCtx, '2026-08', 'pagamentos', 1))).toBe('rede');
    expect(await flags(repoFor(RITA), ritaCtx, '2026-08')).toEqual([false, false, 0, 0]);
    expect(await repoFor(RITA).clearMonthCheck(keyClear, ritaCtx, '2026-08', 'pagamentos', 1)).toMatchObject({ checked: false, version: 2 });
    expect(rows(ritaCtx)).toBe('2026-08 pagamentos v2 off');
  });

  it('8. Família: quem escreve (titular e membro) marca e desmarca a marca de outra pessoa; quem só lê vê, sem escrever', async () => {
    const w = await mario.setMonthCheck(newOperationKey(), fam, '2026-08', 'pagamentos', 0);
    expect(w).toMatchObject({ contextId: fam, checked: true, version: 1 });
    expect(marks(fam)).toBe('2026-08 pagamentos v1');
    expect(adminSql(`select updated_by = '${MARIO}' from public.month_checks where context_id = '${fam}'`)).toBe('t');
    for (const who of [livia, mario, nadia]) expect(await flags(who, fam, '2026-08')).toEqual([false, true, 0, 0]);
    // Nádia só vê: não marca nem desmarca; os dois tipos recusam com sem_permissao.
    expect(await err(nadia.setMonthCheck(newOperationKey(), fam, '2026-08', 'recebimentos', 0))).toBe('sem_permissao');
    expect(await err(nadia.clearMonthCheck(newOperationKey(), fam, '2026-08', 'pagamentos', 1))).toBe('sem_permissao');
    expect(await flags(nadia, fam, '2026-08')).toEqual([false, true, 0, 0]);
    // Lívia (titular) desmarca a marca do Mário (a linha fica, desligada, e a autoria passa a ser da Lívia); a marca do Pessoal da Lívia
    // não tem relação com a da Casa.
    expect(await livia.clearMonthCheck(newOperationKey(), fam, '2026-08', 'pagamentos', 1)).toMatchObject({ checked: false, version: 2 });
    expect(adminSql(`select updated_by = '${LIVIA}' from public.month_checks where context_id = '${fam}' and kind = 'pagamentos'`)).toBe('t');
    expect(await flags(mario, fam, '2026-08')).toEqual([false, false, 0, 0]);
    expect((await livia.setMonthCheck(newOperationKey(), fam, '2026-08', 'recebimentos', 0)).checked).toBe(true);
    expect(await flags(livia, liviaCtx, '2026-08')).toEqual([true, false, 0, 1]);
    // O registro da Casa vale só nela: um gasto da Casa em agosto anula a marca de pagamentos da Casa, não a do Pessoal.
    await mario.setMonthCheck(newOperationKey(), fam, '2026-07', 'pagamentos', 0);
    await expense(mario, fam, famAcc, '2026-07-12', 1200);
    expect(await flags(livia, fam, '2026-07')).toEqual([false, false, 0, 1]);
    expect(await flags(livia, liviaCtx, '2026-07')).toEqual([false, false, 0, 0]);
    // Ex-membro: perde a leitura e a escrita, e o que marcou continua.
    await livia.removeFamilyMember(newOperationKey(), fam, MARIO);
    expect(await err(mario.setMonthCheck(newOperationKey(), fam, '2026-06', 'pagamentos', 0))).toBe('sem_permissao');
    expect(await err(mario.monthsOverview(fam, '2026-07', '2026-07'))).toBe('sem_permissao');
    expect(marks(fam)).toBe('2026-07 pagamentos v1; 2026-08 recebimentos v1');
  });

  it('9. o core e o banco concordam: monthsOverview puro com os mesmos registros e marcas devolve as mesmas linhas', async () => {
    const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09'] as IsoMonth[];
    const records = (await Promise.all(months.map((m) => livia.listRecords(liviaCtx, m)))).flat();
    // As linhas da marca, ligadas e desligadas, com a versão (o que o banco guarda), e as compras no cartão vivas do contexto.
    const checks = adminSql(`select coalesce(string_agg(to_char(month, 'YYYY-MM') || ',' || kind || ',' || checked || ',' || version, ';'), '') from public.month_checks where context_id = '${liviaCtx}'`)
      .split(';')
      .filter(Boolean)
      .map((s) => {
        const [month, kind, checked, version] = s.split(',');
        return { month: month!, kind: kind as 'recebimentos' | 'pagamentos', checked: checked === 'true' || checked === 't', version: Number(version) };
      });
    expect(checks.length).toBeGreaterThan(0);
    expect(checks.some((c) => !c.checked)).toBe(true);
    const cardPurchases = adminSql(`select coalesce(string_agg(purchased_on::text, ';'), '') from public.card_entries where context_id = '${liviaCtx}' and kind = 'parcela' and installment_number = 1 and deleted_at is null`)
      .split(';')
      .filter(Boolean)
      .map((purchasedOn) => ({ purchasedOn }));
    expect(monthsOverview(records, liviaCtx, '2026-05', '2026-09', checks, cardPurchases)).toEqual(await livia.monthsOverview(liviaCtx, '2026-05', '2026-09'));
    // E o estado dos pontos: o zero confirmado de agosto (Recebido) vem do banco.
    const received = buildEvolutionView({ overview: await livia.monthsOverview(liviaCtx, '2025-11', '2026-10'), metric: 'recebido', windowMonths: 12, currentMonth: '2026-10', hiddenMonths: [] });
    expect(received.points.find((p) => p.month === '2026-08')).toMatchObject({ state: 'zero_confirmado', valueText: 'R$ 0,00' });
    expect(received.points.find((p) => p.month === '2026-07')!.state).toBe('sem_registros');
  });

  it('10. a revisão dos últimos meses lê as marcas: o mês conferido deixa de ser lacuna', async () => {
    // Rita volta a anotar em 21/05/2033 e, em 07/10/2033, os meses de junho a setembro estão sem anotação.
    const SETUP = '2033-05-21';
    const R1 = '2033-10-07';
    const at = (today: IsoDate) => repoFor(RITA, today);
    const ritaCtx = (await at(SETUP).getSpace())!.personalContextId;
    const acc = (await at(SETUP).getSpace())!.accounts[0]!.id;
    await at(SETUP).createRecord(newOperationKey(), ritaCtx, 'despesa', { accountId: acc, amountCents: 1000, occurredOn: '2033-05-20', description: 'Mercado', category: null });
    await at(SETUP).createRecord(newOperationKey(), ritaCtx, 'receita', { accountId: acc, amountCents: 5000, occurredOn: '2033-05-21', description: 'Venda', category: null });
    const load = async () => (await loadReturnReview(at(R1), ritaCtx, R1)).review!;
    const open = await load();
    const gaps = open.months.filter((m) => m.missing).map((m) => m.month);
    expect(gaps).toEqual(['2033-06', '2033-07', '2033-08', '2033-09']);
    for (const m of ['2033-06', '2033-07']) {
      await at(R1).setMonthCheck(newOperationKey(), ritaCtx, m, 'recebimentos', 0);
      await at(R1).setMonthCheck(newOperationKey(), ritaCtx, m, 'pagamentos', 0);
    }
    // Agosto: só os gastos conferidos (falta o recebimento); setembro segue aberto.
    await at(R1).setMonthCheck(newOperationKey(), ritaCtx, '2033-08', 'pagamentos', 0);
    const after = await load();
    expect(after.months.filter((m) => m.missing).map((m) => m.month)).toEqual(['2033-08', '2033-09']);
    expect(after.counts.monthsWithGaps).toBe(2);
    expect(after.steps.map((s) => s.month)).toEqual(['2033-08', '2033-09']);
    expect(after.months.find((m) => m.month === '2033-06')!.overview).toMatchObject({ receivedChecked: true, paidChecked: true });
    // Conferir o resto esvazia a revisão.
    await at(R1).setMonthCheck(newOperationKey(), ritaCtx, '2033-08', 'recebimentos', 0);
    for (const kind of ['recebimentos', 'pagamentos'] as const) await at(R1).setMonthCheck(newOperationKey(), ritaCtx, '2033-09', kind, 0);
    const done = await load();
    expect(done.isEmpty).toBe(true);
    // A marca nunca contou como anotação: a última anotação de Rita segue sendo a de 21/05/2033.
    expect((await at(R1).getReturnReviewState(ritaCtx)).activity).toMatchObject({ lastWriteOn: '2033-05-21' });
  });

  it('10b. cartão: compra no cartão não é registro de Pago (a marca segue o caixa): só uma compra, só uma fatura paga e só uma importação para o cartão', async () => {
    // O Pessoal do Pedro, que não tem marca nenhuma. Pago é caixa, pela data do pagamento (D-057 D07): a compra no cartão só entra no Pago
    // quando a fatura é paga (o pagamento é um registro, no dia em que foi pago). Hoje é 07/10/2026.
    const ctx = (await pedro.getSpace())!.personalContextId;
    const card = (await pedro.createCard(newOperationKey(), ctx, { name: 'Cartão do Pedro', lastDigits: '1234', closingDay: 5, dueDay: 15, limitCents: null })).card.id;
    const month = (m: IsoMonth) => row(pedro, ctx, m);
    const paidOf = async (m: IsoMonth) => (await totals(pedro, ctx, m))[1];
    const plan = async (m: IsoMonth, canWrite = true) => monthCheckPlan(await month(m), 'pagamentos', '2026-10', canWrite);
    const importItem = (name: string, amountCents: number, occurredOn: IsoDate, description: string) => ({
      importKey: importKey('teste', { date: '2026-01-01', amountCents: 1, description: name, fitId: null }, 0),
      kind: 'compra' as const,
      amountCents,
      occurredOn,
      description,
      category: null,
    });

    // (a) Só uma compra no cartão (fevereiro): nenhum registro de Pago; o mês aceita a marca, ela vale e o aviso aparece.
    await pedro.addCardPurchase(newOperationKey(), card, { description: 'Compra de fevereiro', category: 'Mercado', purchasedOn: '2026-02-03', totalCents: 25_000, installments: 1 });
    expect(await month('2026-02')).toMatchObject({ paidCount: 0, paidCents: 0, paidChecked: false, paidCheckVersion: 0, cardPurchaseCount: 1 });
    expect(await paidOf('2026-02')).toBe(0);
    expect(await plan('2026-02')).toMatchObject({
      state: 'sem_registros',
      version: 0,
      action: 'Conferi: não houve pagamentos em fevereiro de 2026',
      cardNotice: 'Há compras no cartão em fevereiro de 2026. Elas entram no Pago quando a fatura é paga.',
    });
    expect(await pedro.setMonthCheck(newOperationKey(), ctx, '2026-02', 'pagamentos', 0)).toMatchObject({ checked: true, version: 1 });
    expect(await month('2026-02')).toMatchObject({ paidChecked: true, paidCheckVersion: 1, cardPurchaseCount: 1 });
    expect(await plan('2026-02')).toMatchObject({ state: 'conferido', version: 1, cardNotice: expect.stringContaining('Há compras no cartão em fevereiro de 2026') });
    expect(await paidOf('2026-02')).toBe(0);
    // Um parcelamento de 3 vezes em março conta uma compra, em março; as parcelas de abril e maio não são compras de abril nem de maio.
    await pedro.addCardPurchase(newOperationKey(), card, { description: 'Compra parcelada', category: null, purchasedOn: '2026-03-04', totalCents: 30_000, installments: 3 });
    expect((await pedro.monthsOverview(ctx, '2026-02', '2026-06')).map((r) => r.cardPurchaseCount)).toEqual([1, 1, 0, 0, 0]);

    // (b) Só uma fatura paga (abril): o pagamento de 02/04 é um registro de Pago em abril; marcar pagamentos é recusado, sem aviso.
    const feb = (await pedro.listInvoiceItems(card)).find((i) => i.month === '2026-02')!;
    await pedro.payInvoice(newOperationKey(), card, '2026-02', feb.commitmentVersion!, 25_000, '2026-04-02');
    expect(await month('2026-04')).toMatchObject({ paidCount: 1, paidCents: 25_000, paidChecked: false, cardPurchaseCount: 0 });
    expect(await paidOf('2026-04')).toBe(25_000);
    expect(await err(pedro.setMonthCheck(newOperationKey(), ctx, '2026-04', 'pagamentos', 0))).toBe('mes_com_registros');
    expect(await plan('2026-04')).toMatchObject({ state: 'com_registros', action: null, cardNotice: null });
    expect((await pedro.setMonthCheck(newOperationKey(), ctx, '2026-04', 'recebimentos', 0)).checked).toBe(true);
    expect(await paidOf('2026-04')).toBe(25_000);
    // Fevereiro segue conferido, com o aviso, mesmo com a fatura paga em abril.
    expect(await month('2026-02')).toMatchObject({ paidChecked: true, cardPurchaseCount: 1 });

    // (c) Só uma importação para o cartão (maio): é uma compra no cartão pela data dela, não um registro de Pago.
    expect(await pedro.importRecords(newOperationKey(), ctx, 'cartao', card, [importItem('c1', 8_050, '2026-05-08', 'Mercado importado')])).toEqual({ created: 1, skipped: 0 });
    expect(await month('2026-05')).toMatchObject({ paidCount: 0, paidChecked: false, cardPurchaseCount: 1 });
    expect(await paidOf('2026-05')).toBe(0);
    expect(await pedro.setMonthCheck(newOperationKey(), ctx, '2026-05', 'pagamentos', 0)).toMatchObject({ checked: true, version: 1 });
    expect(await plan('2026-05')).toMatchObject({ state: 'conferido', cardNotice: expect.stringContaining('maio de 2026') });
    // Excluída a compra, o aviso some (só conta compra viva) e a marca segue valendo, porque nunca dependeu da compra.
    const bought = (await pedro.listCardEntries(card)).find((e) => e.kind === 'compra' && e.description === 'Mercado importado')!;
    await pedro.deleteCardEntry(newOperationKey(), bought.id, bought.version);
    expect(await month('2026-05')).toMatchObject({ paidChecked: true, cardPurchaseCount: 0 });
    expect((await plan('2026-05')).cardNotice).toBeNull();
    // Uma compra importada num mês com registro de Pago: o aviso aparece nos dados, mas a marca não vale (o registro vence).
    await pedro.importRecords(newOperationKey(), ctx, 'cartao', card, [importItem('c2', 1_500, '2026-04-20', 'Compra de abril importada')]);
    expect(await month('2026-04')).toMatchObject({ paidCount: 1, paidChecked: false, cardPurchaseCount: 1 });
    expect(await plan('2026-04')).toMatchObject({ state: 'com_registros', cardNotice: null });
    // Outra pessoa não vê as compras no cartão do Pedro (a leitura é do contexto).
    expect(await err(livia.monthsOverview(ctx, '2026-02', '2026-02'))).toBe('sem_permissao');
    expect(adminSql(`select coalesce(string_agg(to_char(month, 'YYYY-MM') || ' ' || kind || ' v' || version || case when checked then ' on' else ' off' end, '; ' order by month, kind), '-') from public.month_checks where context_id = '${ctx}'`))
      .toBe('2026-02 pagamentos v1 on; 2026-04 recebimentos v1 on; 2026-05 pagamentos v1 on');
  });

  it('11. excluir a conta: o Pessoal some com as marcas; na Casa, a marca fica, com a autoria "Pessoa que saiu"', async () => {
    const before = marks(fam);
    expect(before).toBe('2026-07 pagamentos v1; 2026-08 recebimentos v1');
    // Nádia (leitora) não marca; Lívia é titular e tem a Casa com outra pessoa ativa (Nádia): precisa passar a titularidade antes.
    expect(await err(livia.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey()))).toBe('transferir_antes');
    // Mário voltou como membro para marcar e depois excluir a conta.
    await livia.createFamilyInvite(newOperationKey(), fam, 'membro').then(async (w) => mario.acceptFamilyInvite(newOperationKey(), w.code!));
    await mario.setMonthCheck(newOperationKey(), fam, '2026-05', 'recebimentos', 0);
    const marioCtx = (await mario.getSpace())!.personalContextId;
    await mario.setMonthCheck(newOperationKey(), marioCtx, '2026-05', 'pagamentos', 0);
    expect(marks(marioCtx)).toBe('2026-05 pagamentos v1');
    await mario.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey());
    expect(adminSql(`select count(*) from public.month_checks where context_id = '${marioCtx}'`)).toBe('0');
    expect(marks(fam)).toBe('2026-05 recebimentos v1; 2026-07 pagamentos v1; 2026-08 recebimentos v1');
    expect(adminSql(`select (deleted_at is not null)::text || ':' || display_name from public.persons where id = '${MARIO}'`)).toBe('true:');
    // Quem fica lê as marcas; a Família mostra a autoria anônima.
    expect(await flags(livia, fam, '2026-05')).toEqual([true, false, 0, 0]);
    expect((await livia.getFamily())!.members.find((m) => m.personId === MARIO)).toMatchObject({ firstName: FAMILY_DEPARTED_NAME, status: 'ex-membro' });
  });
});

describe('API real: Renda variável (Ciclo V, D-062)', () => {
  // "Calcular pela média" no formulário da renda de referência: a média do Recebido dos 3 ou dos 6 meses fechados, lida de months_overview
  // do banco (com as marcas de "Conferi este mês"), no Pessoal e na Família. Lia (titular da Casa Dias, com o Pessoal), Marcos (membro),
  // Nina (só vê) e Otto (de fora). Só lê: nada é gravado ao calcular, e quem grava é a mesma set_income_reference de sempre. Roda no fim:
  // nada dos blocos anteriores depende destas pessoas. Pessoas FICTÍCIAS. Hoje é 07/10/2026.
  const LIA = '00000000-0000-0000-0000-0000000004a1';
  const MARCOS = '00000000-0000-0000-0000-0000000004b1';
  const NINA = '00000000-0000-0000-0000-0000000004c1';
  const OTTO = '00000000-0000-0000-0000-0000000004d1';
  const lia = repoFor(LIA);
  const marcos = repoFor(MARCOS);
  const nina = repoFor(NINA);
  const otto = repoFor(OTTO);
  const NOW = '2026-10';
  let liaCtx = '';
  let liaAcc = '';
  let marcosCtx = '';
  let marcosAcc = '';
  let fam = '';
  let famAcc = '';

  const receive = (who: SupabaseRepository, ctx: string, acc: string, amountCents: number, occurredOn: IsoDate, description = 'Recebimento') =>
    who.createRecord(newOperationKey(), ctx, 'receita', { accountId: acc, amountCents, occurredOn, description, category: null });
  /** O que a conta guarda, para provar que calcular não grava nada. */
  const stored = (ctx: string) =>
    adminSql(
      `select (select count(*) from public.record_operations where actor_id in ('${LIA}', '${MARCOS}', '${NINA}', '${OTTO}'))
          || '|' || (select count(*) from public.financial_records where context_id = '${ctx}')
          || '|' || (select count(*) from public.month_checks where context_id = '${ctx}')
          || '|' || (select count(*) from public.income_references where context_id = '${ctx}')`,
    );
  const ok = (out: Awaited<ReturnType<typeof loadIncomeAverage>>) => {
    if (!out.ok) throw new Error(`esperava média, veio ${out.reason}`);
    return out;
  };

  beforeAll(async () => {
    adminSql(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
         ('${LIA}', 'lia.dias@exemplo.test', now(), '{"display_name":"Lia Dias"}'),
         ('${MARCOS}', 'marcos.dias@exemplo.test', now(), '{"display_name":"Marcos Dias"}'),
         ('${NINA}', 'nina.dias@exemplo.test', now(), '{"display_name":"Nina Dias"}'),
         ('${OTTO}', 'otto.lima@exemplo.test', now(), '{"display_name":"Otto Lima"}')`,
    );
    const space = await lia.ensurePersonalSpace('Conta principal');
    liaCtx = space.personalContextId;
    liaAcc = space.accounts[0]!.id;
    const mine = await marcos.ensurePersonalSpace('Conta principal');
    marcosCtx = mine.personalContextId;
    marcosAcc = mine.accounts[0]!.id;
    for (const r of [nina, otto]) await r.ensurePersonalSpace('Conta principal');
    fam = (await lia.createFamily(newOperationKey(), 'Casa Dias')).context.id;
    famAcc = (await lia.listAccounts(fam))[0]!.id;
    await marcos.acceptFamilyInvite(newOperationKey(), (await lia.createFamilyInvite(newOperationKey(), fam, 'membro')).code!);
    await nina.acceptFamilyInvite(newOperationKey(), (await lia.createFamilyInvite(newOperationKey(), fam, 'leitor')).code!);
  });

  it('1. conta nova: nenhum recebimento, nenhum mês conferido, e a explicação de que precisa de um mês fechado com recebimentos', async () => {
    for (const choice of [3, 6] as const) {
      const out = await loadIncomeAverage(lia, liaCtx, NOW, choice);
      expect(out).toMatchObject({ ok: false, reason: 'sem_meses', choice });
      expect(out.excluded).toEqual(out.window);
      expect(incomeAverageTexts(out).empty).toContain('pelo menos um mês fechado com recebimentos');
    }
    expect(incomeAverageTexts(await loadIncomeAverage(lia, liaCtx, NOW, 3)).empty).toBe(
      'Para calcular a média, é preciso ter pelo menos um mês fechado com recebimentos anotados. Nos últimos 3 meses (julho a setembro), nenhum mês tem.',
    );
  });

  it('2. Pessoal: a média de months_overview real em 3 e em 6 meses, com o mês atual, os gastos e o mês sem registros de fora', async () => {
    await receive(lia, liaCtx, liaAcc, 520_000, '2026-04-05', 'Comissão de abril');
    await receive(lia, liaCtx, liaAcc, 500_000, '2026-05-05', 'Comissão de maio');
    await receive(lia, liaCtx, liaAcc, 510_000, '2026-06-05', 'Comissão de junho');
    // Julho só tem um gasto: para o Recebido é um mês sem registros.
    await lia.createRecord(newOperationKey(), liaCtx, 'despesa', { accountId: liaAcc, amountCents: 10_000, occurredOn: '2026-07-10', description: 'Gasto de julho', category: null });
    await receive(lia, liaCtx, liaAcc, 300_000, '2026-08-05', 'Aula de agosto');
    await receive(lia, liaCtx, liaAcc, 120_000, '2026-08-20', 'Aula extra de agosto');
    await receive(lia, liaCtx, liaAcc, 650_001, '2026-09-05', 'Venda de setembro');
    await receive(lia, liaCtx, liaAcc, 900_000, '2026-10-05', 'Venda de outubro, o mês atual');
    const before = stored(liaCtx);

    // Três meses (julho a setembro): agosto 4.200,00 e setembro 6.500,01; julho fica de fora. 10.700,01 ÷ 2 = 5.350,005, metade para cima.
    const three = ok(await loadIncomeAverage(lia, liaCtx, NOW, 3));
    expect(three).toMatchObject({ choice: 3, averageCents: 535_001, included: ['2026-08', '2026-09'], excluded: ['2026-07'], zeroConfirmed: [] });
    expect(incomeAverageTexts(three)).toMatchObject({
      headline: 'Média de agosto e setembro: R$ 5.350,01',
      count: 'Meses usados: 2 de 3, julho sem registros ficou de fora',
      zero: null,
      notice: 'É uma estimativa feita com o que você anotou. Ajuste se souber que o próximo mês será diferente.',
    });
    // Seis meses (abril a setembro): 26.000,01 ÷ 5 = 5.200,002.
    const six = ok(await loadIncomeAverage(lia, liaCtx, NOW, 6));
    expect(six).toMatchObject({ choice: 6, averageCents: 520_000, included: ['2026-04', '2026-05', '2026-06', '2026-08', '2026-09'], excluded: ['2026-07'] });
    expect(six.points.find((p) => p.month === '2026-08')).toMatchObject({ cents: 420_000, count: 2, state: 'com_registros' });
    expect(incomeAverageTexts(six).headline).toBe('Média de abril, maio, junho, agosto e setembro: R$ 5.200,00');
    // Calcular só lê.
    expect(stored(liaCtx)).toBe(before);
  });

  it('3. o mês conferido como zero entra (set_month_check); um registro no mês tira a marca de vigor; excluí-lo a devolve; desfazer tira o mês', async () => {
    const mark = await lia.setMonthCheck(newOperationKey(), liaCtx, '2026-07', 'recebimentos', 0);
    expect(mark).toMatchObject({ checked: true, version: 1 });
    // 10.700,01 ÷ 3 = 3.566,67; seis meses: 26.000,01 ÷ 6 = 4.333,335, metade para cima: 4.333,34.
    const three = ok(await loadIncomeAverage(lia, liaCtx, NOW, 3));
    expect(three).toMatchObject({ averageCents: 356_667, included: ['2026-07', '2026-08', '2026-09'], excluded: [], zeroConfirmed: ['2026-07'] });
    expect(incomeAverageTexts(three)).toMatchObject({
      headline: 'Média de julho a setembro: R$ 3.566,67',
      count: 'Meses usados: 3 de 3',
      zero: 'Julho entrou com R$ 0,00 porque você conferiu que não houve recebimentos.',
    });
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 6)).averageCents).toBe(433_334);
    // O Pago de julho tem um gasto, mas a conferência foi dos recebimentos: o gasto não atrapalha, e a conferência de pagamentos é recusada.
    expect(await err(lia.setMonthCheck(newOperationKey(), liaCtx, '2026-07', 'pagamentos', 0))).toBe('mes_com_registros');
    // Um recebimento em julho: o registro vence a marca, que deixa de valer (sem ser desligada).
    const july = await receive(lia, liaCtx, liaAcc, 100_000, '2026-07-15', 'Aula de julho');
    const withRecord = ok(await loadIncomeAverage(lia, liaCtx, NOW, 3));
    expect(withRecord).toMatchObject({ averageCents: 390_000, zeroConfirmed: [], excluded: [] });
    expect(withRecord.points[0]).toMatchObject({ month: '2026-07', cents: 100_000, count: 1, state: 'com_registros' });
    // Excluído o registro, a marca volta a valer.
    await lia.deleteRecord(newOperationKey(), july.id, july.version);
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 3))).toMatchObject({ averageCents: 356_667, zeroConfirmed: ['2026-07'] });
    // Desfazer a conferência: julho volta a ficar de fora.
    await lia.clearMonthCheck(newOperationKey(), liaCtx, '2026-07', 'recebimentos', 1);
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 3))).toMatchObject({ averageCents: 535_001, excluded: ['2026-07'], zeroConfirmed: [] });
  });

  it('4. o core e o banco concordam: incomeAverage sobre months_overview real = sobre monthsOverview puro dos mesmos registros e marcas', async () => {
    await lia.setMonthCheck(newOperationKey(), liaCtx, '2026-07', 'recebimentos', 2);
    const months = ['2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09'] as IsoMonth[];
    const records = (await Promise.all(months.map((m) => lia.listRecords(liaCtx, m)))).flat();
    const checks = adminSql(`select coalesce(string_agg(to_char(month, 'YYYY-MM') || ',' || kind || ',' || checked || ',' || version, ';'), '') from public.month_checks where context_id = '${liaCtx}'`)
      .split(';')
      .filter(Boolean)
      .map((line) => {
        const [month, kind, checked, version] = line.split(',');
        return { month: month!, kind: kind as 'recebimentos' | 'pagamentos', checked: checked === 'true' || checked === 't', version: Number(version) };
      });
    expect(checks.some((c) => c.checked)).toBe(true);
    for (const choice of [3, 6] as const) {
      const pure = incomeAverage(monthsOverview(records, liaCtx, months[0]!, months[5]!, checks, []), choice, NOW);
      expect(await loadIncomeAverage(lia, liaCtx, NOW, choice)).toEqual(pure);
    }
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 3)).zeroConfirmed).toEqual(['2026-07']);
    // Desfeita a conferência (a versão da linha é a 3), os próximos casos partem de julho sem registros.
    await lia.clearMonthCheck(newOperationKey(), liaCtx, '2026-07', 'recebimentos', 3);
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 3)).averageCents).toBe(535_001);
  });

  it('5. Família: quem escreve e quem só lê calculam a média da casa, sem misturar com o Pessoal; de fora não lê nada', async () => {
    for (const [cents, on] of [[800_000, '2026-07-05'], [1_000_000, '2026-08-05'], [900_001, '2026-09-05']] as const) {
      await receive(lia, fam, famAcc, cents, on, 'Renda da casa');
    }
    // (8.000,00 + 10.000,00 + 9.000,01) ÷ 3 = 9.000,0033: R$ 9.000,00, sem o Pessoal da Lia.
    for (const who of [lia, marcos, nina]) {
      const out = ok(await loadIncomeAverage(who, fam, NOW, 3));
      expect(out).toMatchObject({ averageCents: 900_000, included: ['2026-07', '2026-08', '2026-09'], excluded: [], zeroConfirmed: [] });
      expect(incomeAverageTexts(out).headline).toBe('Média de julho a setembro: R$ 9.000,00');
    }
    // Seis meses na Família: abril a junho sem registros ficam de fora.
    expect(incomeAverageTexts(ok(await loadIncomeAverage(marcos, fam, NOW, 6))).count).toBe('Meses usados: 3 de 6, abril, maio e junho sem registros ficaram de fora');
    // O Pessoal da Lia não é da casa: Marcos e Nina não o leem, e a média do Pessoal não muda por causa da Família.
    expect(await err(loadIncomeAverage(marcos, liaCtx, NOW, 3))).toBe('sem_permissao');
    expect(await err(loadIncomeAverage(nina, liaCtx, NOW, 3))).toBe('sem_permissao');
    expect(ok(await loadIncomeAverage(lia, liaCtx, NOW, 3)).averageCents).toBe(535_001);
    // Quem é de fora não lê a Família nem o Pessoal de ninguém.
    expect(await err(loadIncomeAverage(otto, fam, NOW, 3))).toBe('sem_permissao');
    expect(await err(loadIncomeAverage(otto, liaCtx, NOW, 6))).toBe('sem_permissao');
    // A marca de "Conferi este mês" é do contexto: Marcos confere agosto no Pessoal dele e a Família não muda. Um mês conferido como zero
    // sozinho não dá média (a referência precisa ser maior que zero).
    await marcos.setMonthCheck(newOperationKey(), marcosCtx, '2026-08', 'recebimentos', 0);
    expect(ok(await loadIncomeAverage(nina, fam, NOW, 3)).zeroConfirmed).toEqual([]);
    const onlyZero = await loadIncomeAverage(marcos, marcosCtx, NOW, 3);
    expect(onlyZero).toMatchObject({ ok: false, reason: 'sem_meses', excluded: ['2026-07', '2026-09'] });
    expect(onlyZero.points.find((p) => p.month === '2026-08')).toMatchObject({ cents: 0, state: 'zero_confirmado' });
    await marcos.clearMonthCheck(newOperationKey(), marcosCtx, '2026-08', 'recebimentos', 1);
  });

  it('6. virada de ano: em janeiro e em fevereiro de 2027, a janela passa por 2026 e o texto traz o ano quando preciso', async () => {
    const jan = repoFor(MARCOS, '2027-01-12');
    for (const [cents, on] of [[400_000, '2026-10-05'], [500_000, '2026-11-05'], [600_001, '2026-12-05'], [900_000, '2027-01-05']] as const) {
      await receive(jan, marcosCtx, marcosAcc, cents, on, 'Renda de Marcos');
    }
    // Em janeiro de 2027: outubro, novembro e dezembro de 2026; janeiro, o mês atual, fica de fora. 15.000,01 ÷ 3 = 5.000,003 → 5.000,00.
    const inJan = ok(await loadIncomeAverage(jan, marcosCtx, '2027-01', 3));
    expect(inJan).toMatchObject({ averageCents: 500_000, window: ['2026-10', '2026-11', '2026-12'], included: ['2026-10', '2026-11', '2026-12'] });
    expect(incomeAverageTexts(inJan).headline).toBe('Média de outubro a dezembro: R$ 5.000,00');
    // Em fevereiro de 2027: novembro, dezembro e janeiro (outubro sai): (5.000,00 + 6.000,01 + 9.000,00) ÷ 3 = 6.666,67.
    const inFeb = ok(await loadIncomeAverage(jan, marcosCtx, '2027-02', 3));
    expect(inFeb).toMatchObject({ averageCents: 666_667, included: ['2026-11', '2026-12', '2027-01'] });
    expect(incomeAverageTexts(inFeb).headline).toBe('Média de novembro de 2026 a janeiro de 2027: R$ 6.666,67');
    // Seis meses em fevereiro de 2027: agosto de 2026 a janeiro de 2027; agosto e setembro não têm registros. 24.000,01 ÷ 4 = 6.000,0025.
    const six = ok(await loadIncomeAverage(jan, marcosCtx, '2027-02', 6));
    expect(six).toMatchObject({ averageCents: 600_000, window: ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'], excluded: ['2026-08', '2026-09'] });
  });

  it('7. a média só preenche o campo: o texto do campo é aceito como está pela validação do formulário, e quem grava é a set_income_reference de sempre', async () => {
    const avg = ok(await loadIncomeAverage(lia, liaCtx, NOW, 3)).averageCents;
    expect(avg).toBe(535_001);
    const before = stored(liaCtx);
    const draft = validateIncomeReferenceDraft({ amountText: centsToInput(avg), fromMonth: NOW, varies: true }, '2026-10-07');
    expect(draft).toMatchObject({ ok: true, amountCents: avg });
    expect(stored(liaCtx)).toBe(before);
    // Só depois de a pessoa salvar, a referência existe, no valor exato da média.
    const saved = await lia.setIncomeReference(newOperationKey(), liaCtx, NOW, 0, avg, true);
    expect(saved).toMatchObject({ amountCents: 535_001, fromMonth: NOW, varies: true, version: 1 });
    expect((await lia.listIncomeReferences(liaCtx)).map((r) => [r.fromMonth, r.amountCents, r.varies])).toEqual([[NOW, 535_001, true]]);
    // Calcular de novo não toca na referência salva.
    const after = stored(liaCtx);
    await loadIncomeAverage(lia, liaCtx, NOW, 6);
    expect(stored(liaCtx)).toBe(after);
  });

  it('8. a leitura que falha (rede) ou que o banco recusa passa como erro, nunca como "sem registros"', async () => {
    const down: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    const offline = new SupabaseRepository(clientFor(LIA, undefined, down), { id: LIA });
    expect(await err(loadIncomeAverage(offline, liaCtx, NOW, 3))).toBe('rede');
    expect(await err(loadIncomeAverage(otto, 'ctx-que-nao-existe', NOW, 3))).not.toBeNull();
    expect(await err(loadIncomeAverage(otto, fam, NOW, 3))).toBe('sem_permissao');
  });
});

describe('API real: Como você conheceu o Clarevo? (D-067, item 2)', () => {
  // Sofia (responde e muda), Tiago (outra pessoa, que não lê a resposta dela), Úrsula (nunca criou o espaço pessoal), Vera (repetição com
  // a resposta perdida) e Wagner (exclui a conta). A pergunta é opcional, só da própria pessoa, não conta como anotação e só entra em
  // contagens da equipe, que o app não executa. Roda no fim: nada dos blocos anteriores depende destas pessoas. Pessoas FICTÍCIAS.
  // Hoje é 07/10/2026.
  const TODAY = '2026-10-07';
  const SOFIA = '00000000-0000-0000-0000-0000000005a1';
  const TIAGO = '00000000-0000-0000-0000-0000000005b1';
  const URSULA = '00000000-0000-0000-0000-0000000005c1';
  const VERA = '00000000-0000-0000-0000-0000000005d1';
  const WAGNER = '00000000-0000-0000-0000-0000000005e1';
  const sofia = repoFor(SOFIA);
  const tiago = repoFor(TIAGO);
  const ursula = repoFor(URSULA);
  const fail = async (p: Promise<unknown>) => (await p.then(() => null, (e: unknown) => e)) as RepoError;
  // A resposta da pessoa, direto na tabela (sem a RLS): "origem vversão" ou "-".
  const stored = (id: string) => adminSql(`select coalesce((select source || ' v' || version from public.signup_sources where person_id = '${id}'), '-')`);
  const operations = (id: string) => Number(adminSql(`select count(*) from public.record_operations where actor_id = '${id}' and action = 'responder_origem_cadastro'`));

  beforeAll(async () => {
    adminSql(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
         ('${SOFIA}', 'sofia@exemplo.test', now(), '{"display_name":"Sofia Lima"}'),
         ('${TIAGO}', 'tiago@exemplo.test', now(), '{"display_name":"Tiago Lima"}'),
         ('${URSULA}', 'ursula@exemplo.test', now(), '{"display_name":"Úrsula Reis"}'),
         ('${VERA}', 'vera@exemplo.test', now(), '{"display_name":"Vera Reis"}'),
         ('${WAGNER}', 'wagner@exemplo.test', now(), '{"display_name":"Wagner Reis"}')`,
    );
    for (const r of [sofia, tiago, repoFor(VERA), repoFor(WAGNER)]) await r.ensurePersonalSpace('Conta principal');
  });

  it('1. conta nova: nenhuma resposta de exemplo, para ninguém', async () => {
    expect(await sofia.getSignupSource()).toBeNull();
    expect(await tiago.getSignupSource()).toBeNull();
    expect(Number(adminSql('select count(*) from public.signup_sources'))).toBe(0);
  });

  it('2. responder: devolve a resposta, a leitura traz a mesma, e não é anotação nem muda nenhum registro', async () => {
    const space = (await sofia.getSpace())!;
    await sofia.createRecord(newOperationKey(), space.personalContextId, 'despesa', { accountId: space.accounts[0]!.id, amountCents: 4500, occurredOn: TODAY, description: 'Café', category: null });
    const activityBefore = await sofia.getReturnReviewState(space.personalContextId);
    expect(activityBefore.activity).toMatchObject({ lastWriteOn: TODAY });
    const recordsBefore = JSON.stringify(await sofia.listRecords(space.personalContextId, '2026-10'));
    // Em outro dia, para que uma anotação mudasse a última data da atividade.
    const later = repoFor(SOFIA, '2026-10-12');
    const key = newOperationKey();
    const written = await later.setSignupSource(key, 0, 'instagram');
    expect(written).toMatchObject({ source: 'instagram', version: 1 });
    expect(Date.parse(written.answeredAt)).toBeGreaterThan(0);
    expect(written.updatedAt).toBe(written.answeredAt);
    expect(await sofia.getSignupSource()).toEqual(written);
    expect(stored(SOFIA)).toBe('instagram v1');
    expect(await sofia.getReturnReviewState(space.personalContextId)).toEqual(activityBefore);
    expect(JSON.stringify(await sofia.listRecords(space.personalContextId, '2026-10'))).toBe(recordsBefore);
    // A operação fica no Pessoal, sem alvo.
    expect(adminSql(`select action || ' ' || (context_id = '${space.personalContextId}')::text || ' ' || (record_id is null and commitment_id is null and target_id is null)::text from public.record_operations where actor_id = '${SOFIA}' and idempotency_key = '${key}'`)).toBe('responder_origem_cadastro true true');
    // Repetir a mesma chave devolve a mesma resposta; outro pedido com a chave é reutilizado.
    expect(await later.setSignupSource(key, 0, 'instagram')).toEqual(written);
    expect(await err(later.setSignupSource(key, 0, 'busca'))).toBe('chave_reutilizada');
    expect(operations(SOFIA)).toBe(1);
  });

  it('3. mudar: a versão sobe de 1 em 1; versão antiga é recusada com a atual; a mesma origem não grava', async () => {
    const changed = await sofia.setSignupSource(newOperationKey(), 1, 'busca');
    expect(changed).toMatchObject({ source: 'busca', version: 2 });
    const stale = await fail(sofia.setSignupSource(newOperationKey(), 1, 'outro'));
    expect([stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=2']);
    expect(await err(sofia.setSignupSource(newOperationKey(), 0, 'outro'))).toBe('versao_desatualizada');
    expect(await err(sofia.setSignupSource(newOperationKey(), 3, 'outro'))).toBe('versao_desatualizada');
    const same = await sofia.setSignupSource(newOperationKey(), 2, 'busca');
    expect(same).toEqual(changed);
    expect(stored(SOFIA)).toBe('busca v2');
    // As seis origens são aceitas, e a versão acompanha.
    let version = 2;
    for (const source of ['instagram', 'indicacao', 'empresa', 'outro', 'prefiro_nao_dizer'] as const) {
      expect(await sofia.setSignupSource(newOperationKey(), version, source)).toMatchObject({ source, version: version + 1 });
      version += 1;
    }
    expect(stored(SOFIA)).toBe('prefiro_nao_dizer v7');
  });

  it('4. recusas: origem fora da lista, sem espaço pessoal, sem sessão; nada é gravado', async () => {
    const before = adminSql('select count(*) from public.signup_sources');
    for (const bad of ['Instagram', 'facebook', '', ' busca', 'outro: um amigo']) {
      expect(await err(tiago.setSignupSource(newOperationKey(), 0, bad as never)), JSON.stringify(bad)).toBe('origem_invalida');
    }
    expect(await err(ursula.setSignupSource(newOperationKey(), 0, 'instagram'))).toBe('sem_permissao');
    const anon = new SupabaseRepository(clientFor(null), { id: TIAGO });
    expect(await err(anon.setSignupSource(newOperationKey(), 0, 'instagram'))).toBe('sem_permissao');
    expect(await err(anon.getSignupSource())).toBe('sem_permissao');
    expect(await tiago.getSignupSource()).toBeNull();
    expect(adminSql('select count(*) from public.signup_sources')).toBe(before);
    // A chave de uma recusa serve de novo.
    const key = newOperationKey();
    expect(await err(tiago.setSignupSource(key, 0, 'facebook' as never))).toBe('origem_invalida');
    expect(await tiago.setSignupSource(key, 0, 'empresa')).toMatchObject({ source: 'empresa', version: 1 });
  });

  it('5. só a própria pessoa lê; ninguém grava direto; a função da equipe não é chamada pelo app', async () => {
    // Tiago lê só a dele, e Sofia só a dela.
    expect(await tiago.getSignupSource()).toMatchObject({ source: 'empresa' });
    expect(await sofia.getSignupSource()).toMatchObject({ source: 'prefiro_nao_dizer' });
    const all = await clientFor(TIAGO).from('signup_sources').select('person_id, source');
    expect(all.error).toBeNull();
    expect(all.data).toEqual([{ person_id: TIAGO, source: 'empresa' }]);
    // Sem texto livre e sem outras colunas além das quatro que o app lê.
    const cols = await clientFor(TIAGO).from('signup_sources').select('*');
    expect(Object.keys(cols.data![0]!).sort()).toEqual(['answered_at', 'person_id', 'source', 'updated_at', 'version']);
    // Escrita direta: recusada para todas as formas.
    const db = clientFor(TIAGO);
    expect((await db.from('signup_sources').insert({ person_id: TIAGO, source: 'busca' })).error?.code).toBe('42501');
    expect((await db.from('signup_sources').update({ source: 'busca' }).eq('person_id', TIAGO)).error?.code).toBe('42501');
    expect((await db.from('signup_sources').delete().eq('person_id', TIAGO)).error?.code).toBe('42501');
    expect((await clientFor(null).from('signup_sources').select('source')).error?.code).toBe('42501');
    expect(stored(TIAGO)).toBe('empresa v1');
    // As contagens da equipe e as auxiliares não existem para quem tem sessão (nem anônima).
    for (const client of [clientFor(TIAGO), clientFor(null)]) {
      const staff = await client.rpc('clarevo_staff_signup_metrics', { p_from: '2026-08-01', p_to: '2026-10-07' });
      expect(staff.error?.code).toBe('42501');
      expect(staff.data).toBeNull();
      expect((await client.rpc('clarevo_signup_source_result', { p_person: TIAGO })).error?.code).toBe('42501');
    }
  });

  it('6. a resposta se perde (gravou, a rede caiu): repetir a mesma chave reconcilia, sem versão a mais', async () => {
    const lost = new SupabaseRepository(clientFor(VERA, undefined, lostResponse), { id: VERA });
    const key = newOperationKey();
    expect(await err(lost.setSignupSource(key, 0, 'indicacao'))).toBe('rede');
    expect(stored(VERA)).toBe('indicacao v1');
    const again = await repoFor(VERA).setSignupSource(key, 0, 'indicacao');
    expect(again).toMatchObject({ source: 'indicacao', version: 1 });
    expect(stored(VERA)).toBe('indicacao v1');
    expect(operations(VERA)).toBe(1);
  });

  it('7. excluir a conta apaga a resposta e o rastro; a conta excluída não responde com o token ainda válido', async () => {
    const wagner = repoFor(WAGNER);
    await wagner.setSignupSource(newOperationKey(), 0, 'outro');
    expect(stored(WAGNER)).toBe('outro v1');
    await wagner.deleteMyAccount(DELETE_CONFIRMATION_WORD, newOperationKey());
    expect(stored(WAGNER)).toBe('-');
    expect(operations(WAGNER)).toBe(0);
    expect(await err(wagner.setSignupSource(newOperationKey(), 0, 'instagram'))).toBe('sem_permissao');
    expect(stored(WAGNER)).toBe('-');
    // As outras respostas seguem.
    expect(stored(SOFIA)).toBe('prefiro_nao_dizer v7');
    expect(stored(VERA)).toBe('indicacao v1');
  });
});

describe('conversor da resposta de "Como você conheceu o Clarevo?"', () => {
  // O repositório de verdade, com um cliente que devolve o que o teste manda: a leitura e o resultado de set_signup_source passam pela
  // mesma conferência e nunca viram uma resposta inventada.
  const chain = (row: unknown, error: unknown = null) => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq']) q[m] = () => q;
    q.maybeSingle = async () => ({ data: row, error });
    return q;
  };
  const repoWith = (row: unknown, rpcData: unknown = row, rpcError: unknown = null) => {
    const rpcCalls: unknown[][] = [];
    const client = {
      from: (table: string) => {
        expect(table).toBe('signup_sources');
        return chain(row);
      },
      rpc: async (fn: string, args: unknown) => {
        rpcCalls.push([fn, args]);
        return { data: rpcData, error: rpcError };
      },
    } as unknown as SupabaseClient;
    return { repo: new SupabaseRepository(client, { id: 'p1' }), rpcCalls };
  };
  const good = { source: 'instagram', version: 2, answered_at: '2026-10-07T12:00:00+00:00', updated_at: '2026-10-09T12:00:00+00:00' };

  it('a leitura devolve a resposta no formato do app, ou nulo sem linha', async () => {
    expect(await repoWith(good).repo.getSignupSource()).toEqual({ source: 'instagram', version: 2, answeredAt: '2026-10-07T12:00:00+00:00', updatedAt: '2026-10-09T12:00:00+00:00' });
    expect(await repoWith(null).repo.getSignupSource()).toBeNull();
  });

  it('o set_signup_source recebe a origem, a chave e a versão, pelos nomes do banco', async () => {
    const { repo, rpcCalls } = repoWith(null, good);
    expect(await repo.setSignupSource('chave-9001', 1, 'instagram')).toMatchObject({ source: 'instagram', version: 2 });
    expect(rpcCalls).toEqual([['set_signup_source', { p_source: 'instagram', p_key: 'chave-9001', p_version: 1 }]]);
  });

  it('resposta fora da forma (origem desconhecida, versão zero, sem datas, sem dado) nunca vira uma resposta inventada', async () => {
    for (const bad of [
      { ...good, source: 'tiktok' },
      { ...good, source: null },
      { ...good, version: 0 },
      { ...good, answered_at: null },
      { ...good, updated_at: null },
      { source: null, version: 0, answered_at: null, updated_at: null },
    ]) {
      expect(await err(repoWith(bad).repo.getSignupSource()), JSON.stringify(bad)).toBe('desconhecido');
      expect(await err(repoWith(null, bad).repo.setSignupSource('chave-9002', 0, 'instagram')), JSON.stringify(bad)).toBe('desconhecido');
    }
    expect(await err(repoWith(null, null).repo.setSignupSource('chave-9003', 0, 'instagram'))).toBe('desconhecido');
  });

  it('os códigos do banco voltam com o nome, e a versão atual vem no detalhe', async () => {
    for (const code of ['origem_invalida', 'sem_permissao', 'chave_reutilizada', 'nao_autenticado'] as const) {
      const out = await err(repoWith(null, null, { message: code, code: 'PT409', details: null }).repo.setSignupSource('chave-9004', 0, 'instagram'));
      expect(out, code).toBe(code);
    }
    const stale = await repoWith(null, null, { message: 'versao_desatualizada', code: 'PT409', details: 'versao_atual=3' })
      .repo.setSignupSource('chave-9005', 0, 'instagram')
      .catch((e: RepoError) => e);
    expect([(stale as RepoError).code, (stale as RepoError).detail]).toEqual(['versao_desatualizada', 'versao_atual=3']);
  });
});
