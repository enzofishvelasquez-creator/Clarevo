/// <reference types="node" />
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src';
import { NO_ROUTINE_REMINDERS, REMINDER_ROUTE, createDemoRepository, isRoutineReminderId, type RecordSearchFilter, type RecordsRepository } from '../src';
import { APP_DIR, loadApp } from './app-sandbox';

/**
 * `lib/reminders.ts` do app (o agendamento dos lembretes de vencimento, D-025, e do dia a dia, D-087) rodando sem aparelho: a ponte
 * nativa (`lib/device.ts`) é trocada por uma de mentira que guarda o que seria agendado. Prova que os dois planos vão numa só passada
 * (o aparelho cancela o que saiu e mantém o resto), que as leituras extras só acontecem com um lembrete do dia a dia ligado, e que
 * cada aviso leva a tela e o canal certos.
 */

const SRC = path.join(APP_DIR, 'src');
const CTX_TODAY = '2026-10-07';

/** Espera a fila de `queueReminders` esvaziar (uma execução por vez, sem promessa devolvida). */
const settle = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
};

async function setup(granted = true) {
  const demo = await createDemoRepository();
  const space = (await demo.getSpace())!;
  const contextId = space.personalContextId;
  const listCommitments = vi.fn((ctx: string, month: string) => demo.listCommitments(ctx, month));
  const listRecords = vi.fn((ctx: string, month: string) => demo.listRecords(ctx, month));
  const getReturnReviewState = vi.fn(async (_ctx: string) => ({ activity: { lastWriteOn: '2026-10-05', absenceFromOn: null, absenceUntilOn: null }, mark: null }));
  const searchCardPurchases = vi.fn((ctx: string, filter: RecordSearchFilter, limit: number) => demo.searchCardPurchases(ctx, filter, limit));
  const repo = { listCommitments, listRecords, getReturnReviewState, searchCardPurchases } as unknown as RecordsRepository;
  const synced: Record<string, unknown>[][] = [];
  const syncScheduledReminders = vi.fn(async (items: Record<string, unknown>[]) => {
    synced.push(items);
  });
  const cancelAllReminders = vi.fn(async () => {});
  const requestNotificationPermission = vi.fn(async () => ({ granted, canAsk: true }));
  const prefs: Record<string, unknown> = { reminders: false, routineReminders: { ...NO_ROUTINE_REMINDERS } };
  const updatePrefs = vi.fn((_userId: string, patch: Record<string, unknown>) => Object.assign(prefs, patch));
  const mod = loadApp(path.join(SRC, 'lib', 'reminders.ts'), {
    platform: 'ios',
    mocks: {
      '@clarevo/core': core,
      '@/lib/device': {
        DEVICE_FEATURES: true,
        getNotificationPermission: async () => ({ granted, canAsk: true }),
        requestNotificationPermission,
        syncScheduledReminders,
        cancelAllReminders,
      },
      '@/lib/device-prefs': { getPrefs: () => prefs, updatePrefs },
    },
  });
  return { mod, contextId, repo, listCommitments, listRecords, getReturnReviewState, searchCardPurchases, synced, cancelAllReminders, requestNotificationPermission, prefs, updatePrefs };
}

describe('lib/reminders.ts: os dois planos numa só passada', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 10h no relógio do aparelho (o teste roda em UTC): o aviso de hoje às 20h ainda cabe; o de vencimento às 9h, não.
    vi.setSystemTime(new Date(`${CTX_TODAY}T10:00:00Z`));
  });
  afterEach(() => vi.useRealTimers());

  it('só contas a pagar: lê as contas, agenda só avisos de vencimento e não lê registros nem atividade', async () => {
    const t = await setup();
    t.mod.queueReminders({ enabled: true, repo: t.repo, contextId: t.contextId, due: 9, routine: null });
    await settle();
    expect(t.listCommitments).toHaveBeenCalledWith(t.contextId, '2026-10');
    expect(t.listRecords).not.toHaveBeenCalled();
    expect(t.searchCardPurchases).not.toHaveBeenCalled();
    expect(t.getReturnReviewState).not.toHaveBeenCalled();
    const items = t.synced.at(-1)!;
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) {
      expect(isRoutineReminderId(i.id as string)).toBe(false);
      expect(i).toMatchObject({ route: REMINDER_ROUTE, channel: 'contas' });
      expect(i.date).toBeInstanceOf(Date);
    }
  });

  it('contas a pagar e dia a dia ligados: uma só lista com os dois, cada aviso com a sua tela e o seu canal; a atividade só com "Uma semana sem anotar"', async () => {
    const t = await setup();
    t.mod.queueReminders({
      enabled: true,
      repo: t.repo,
      contextId: t.contextId,
      due: 9,
      routine: { hour: 20, choices: { gastos: true, recebimentos: true, mapa: true, ausencia: false } },
    });
    await settle();
    expect(t.listRecords).toHaveBeenCalledWith(t.contextId, '2026-10');
    // A compra no cartão de hoje: uma busca só do dia, com uma linha basta.
    expect(t.searchCardPurchases).toHaveBeenCalledTimes(1);
    expect(t.searchCardPurchases.mock.calls[0]![1]).toMatchObject({ from: CTX_TODAY, to: CTX_TODAY, kind: null, terms: [] });
    expect(t.searchCardPurchases.mock.calls[0]![2]).toBe(1);
    expect(t.getReturnReviewState).not.toHaveBeenCalled();
    expect(t.synced).toHaveLength(1);
    const items = t.synced[0]!;
    const due = items.filter((i) => !isRoutineReminderId(i.id as string));
    const routine = items.filter((i) => isRoutineReminderId(i.id as string));
    expect(due.length).toBeGreaterThan(0);
    expect(routine.map((i) => i.route)).toEqual(expect.arrayContaining(['/registro/novo', '/registro/novo?tipo=receita', '/analises']));
    for (const i of routine) expect(i.channel).toBe('rotina');
    expect(routine.some((i) => (i.id as string).includes('ausencia'))).toBe(false);
    // Nada de valor, descrição ou categoria em nenhum aviso.
    const texto = JSON.stringify(items.map((i) => [i.title, i.body]));
    expect(texto).not.toMatch(/\d,\d{2}/);
    expect(texto).not.toContain('exemplo');
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);

    // Com "Uma semana sem anotar": lê a atividade e agenda o aviso de 12/10 (última anotação 05/10 + 7).
    t.mod.queueReminders({
      enabled: true,
      repo: t.repo,
      contextId: t.contextId,
      due: null,
      routine: { hour: 20, choices: { ...NO_ROUTINE_REMINDERS, ausencia: true } },
    });
    await settle();
    expect(t.getReturnReviewState).toHaveBeenCalledWith(t.contextId);
    // Sem "Anotar os gastos do dia", as compras no cartão não são lidas.
    expect(t.searchCardPurchases).toHaveBeenCalledTimes(1);
    const only = t.synced.at(-1)!;
    expect(only.map((i) => i.id)).toEqual(['clarevo-lembrete-rotina-ausencia-2026-10-12']);
    expect(only[0]).toMatchObject({ route: '/', channel: 'rotina', title: 'Resumo' });
    expect((only[0]!.date as Date).getHours()).toBe(20);
  });

  const times = (items: Record<string, unknown>[]) => items.map((i) => (i.date as Date).getTime());

  it('D-135 (item 7): "No dia", "1 dia antes" e "3 dias antes" das contas na mesma passada, até 30, na ordem em que saem; sem a escolha, o de antes', async () => {
    const t = await setup();
    t.mod.queueReminders({ enabled: true, repo: t.repo, contextId: t.contextId, due: 9, routine: null });
    await settle();
    const beforeItems = t.synced.at(-1)!;
    const before = beforeItems.map((i) => i.id as string);
    t.mod.queueReminders({ enabled: true, repo: t.repo, contextId: t.contextId, due: 9, dueOffsets: [1], routine: null });
    await settle();
    expect(t.synced.at(-1)!.map((i) => i.id)).toEqual(before);
    t.mod.queueReminders({ enabled: true, repo: t.repo, contextId: t.contextId, due: 9, dueOffsets: [0, 1, 3], routine: null });
    await settle();
    const items = t.synced.at(-1)!;
    // Com três opções, os 30 avisos cobrem menos dias à frente.
    expect(items).toHaveLength(core.REMINDER_LIMIT);
    expect(times(items).at(-1)!).toBeLessThan(times(beforeItems).at(-1)!);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(times(items)).toEqual([...times(items)].sort((a, b) => a - b));
    const ids = items.map((i) => i.id as string);
    expect(ids.some((id) => id.endsWith('-no-dia'))).toBe(true);
    expect(ids.some((id) => id.endsWith('-3-dias'))).toBe(true);
    // O de 1 dia antes mantém o identificador de antes: um aviso já agendado continua o mesmo (até onde os 30 alcançam).
    const last = times(items).at(-1)!;
    for (const i of beforeItems) if ((i.date as Date).getTime() <= last) expect(ids).toContain(i.id);
    for (const i of items) {
      expect(i).toMatchObject({ route: REMINDER_ROUTE, channel: 'contas', title: 'Contas a pagar' });
      expect((i.date as Date).getHours()).toBe(9);
    }
    expect(JSON.stringify(items.map((i) => [i.title, i.body]))).not.toMatch(/\d,\d{2}|exemplo|Internet|Condomínio/);
  });

  it('D-135 (item 5): adiar e pausar o lembrete das metas, com o aviso adiado só se o mês continua sem aporte', async () => {
    const t = await setup();
    const demo = await createDemoRepository();
    const goals = await demo.listGoals((await demo.getSpace())!.personalContextId);
    const listGoals = vi.fn(async () => goals);
    let movements: unknown[] = [];
    const listGoalMovementsInMonth = vi.fn(async () => movements);
    const repo = { ...(t.repo as object), listGoals, listGoalMovementsInMonth, listInvestments: async () => [] } as unknown as RecordsRepository;
    const routine = (goalHolds: Record<string, unknown>) => ({ hour: 20, choices: { ...NO_ROUTINE_REMINDERS, aporte: true }, depositDay: 5, goalHolds });
    // Hoje é 07/10: o aviso do dia 5 já passou; adiado até 09/10, volta um só nesse dia, e o de novembro continua.
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: routine({ aporte: { snoozedUntil: '2026-10-09', pausedUntil: null } }) });
    await settle();
    let items = t.synced.at(-1)!;
    expect(items.map((i) => i.id)).toEqual(['clarevo-lembrete-rotina-aporte-adiado-2026-10-09', 'clarevo-lembrete-rotina-aporte-2026-11']);
    expect(items[0]).toMatchObject({ route: '/meta/lembrete', channel: 'rotina', title: 'Metas', body: core.GOAL_SNOOZED_BODY });
    expect((items[0]!.date as Date).getHours()).toBe(20);
    // Com um aporte registrado no mês, o aviso adiado não sai.
    movements = [{ kind: 'aporte', goalId: goals[0]!.id, occurredOn: '2026-10-06', amountCents: 100 }];
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: routine({ aporte: { snoozedUntil: '2026-10-09', pausedUntil: null } }) });
    await settle();
    expect(t.synced.at(-1)!.map((i) => i.id)).toEqual(['clarevo-lembrete-rotina-aporte-2026-11']);
    // Pausado até 06/11: nem o de novembro.
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: routine({ aporte: { snoozedUntil: null, pausedUntil: '2026-11-06' } }) });
    await settle();
    items = t.synced.at(-1)!;
    expect(items.filter((i) => (i.id as string).includes('aporte'))).toEqual([]);
  });

  it('tudo desligado, ou ligado sem permissão do aparelho: tira todos os avisos do Clarevo, sem ler nada', async () => {
    const t = await setup();
    t.mod.queueReminders({ enabled: true, repo: t.repo, contextId: t.contextId, due: null, routine: { hour: 20, choices: { ...NO_ROUTINE_REMINDERS } } });
    await settle();
    t.mod.queueReminders({ enabled: false });
    await settle();
    expect(t.cancelAllReminders).toHaveBeenCalledTimes(2);
    expect(t.listCommitments).not.toHaveBeenCalled();
    expect(t.listRecords).not.toHaveBeenCalled();
    expect(t.synced).toHaveLength(0);

    const semPermissao = await setup(false);
    semPermissao.mod.queueReminders({
      enabled: true,
      repo: semPermissao.repo,
      contextId: semPermissao.contextId,
      due: 9,
      routine: { hour: 20, choices: { ...NO_ROUTINE_REMINDERS, gastos: true } },
    });
    await settle();
    expect(semPermissao.cancelAllReminders).toHaveBeenCalledTimes(1);
    expect(semPermissao.synced).toHaveLength(0);
  });

  it('ligar e desligar cada interruptor: o pedido de permissão só ao ligar, e a escolha gravada no aparelho, sem mexer nas outras', async () => {
    const t = await setup();
    await t.mod.enableReminders('pessoa-1', true, 'gastos');
    expect(t.requestNotificationPermission).toHaveBeenCalledTimes(1);
    expect(t.prefs.routineReminders).toEqual({ ...NO_ROUTINE_REMINDERS, gastos: true });
    await t.mod.enableReminders('pessoa-1', true, 'ausencia');
    expect(t.prefs.routineReminders).toEqual({ ...NO_ROUTINE_REMINDERS, gastos: true, ausencia: true });
    expect(t.prefs.reminders).toBe(false);
    await t.mod.enableReminders('pessoa-1', true);
    expect(t.prefs.reminders).toBe(true);
    t.mod.disableReminders('pessoa-1', true, 'gastos');
    expect(t.prefs.routineReminders).toEqual({ ...NO_ROUTINE_REMINDERS, ausencia: true });
    expect(t.prefs.reminders).toBe(true);
    t.mod.disableReminders('pessoa-1', true);
    expect(t.prefs.reminders).toBe(false);
    expect(t.requestNotificationPermission).toHaveBeenCalledTimes(3);
  });

  it('lembretes do MEI (D-122): só com o tipo MEI, no horário do dia a dia, no canal do dia a dia, e o interruptor gravado no aparelho', async () => {
    const t = await setup();
    let profile: string | null = 'mei';
    const getBusiness = vi.fn(async () => ({ id: 'neg', name: 'Sacolé', createdAt: '', role: 'titular', businessProfile: profile }));
    const getAccountLevel = vi.fn(async () => {
      throw new Error('sem leitura do nível');
    });
    const repo = { ...(t.repo as object), getBusiness, getAccountLevel } as unknown as RecordsRepository;
    // Só os do MEI ligados (nada de vencimento nem do dia a dia): mesmo assim agenda, sem ler contas nem registros.
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: null, mei: { hour: 20, choices: { das: true, declaracao: true } } });
    await settle();
    expect(getBusiness).toHaveBeenCalledTimes(1);
    expect(t.listCommitments).not.toHaveBeenCalled();
    expect(t.listRecords).not.toHaveBeenCalled();
    // Só os do MEI ligados: o aviso de queda do nível (D-111) continua só com os lembretes de antes (nem é lido).
    expect(getAccountLevel).not.toHaveBeenCalled();
    const items = t.synced.at(-1)!;
    expect(items.map((i) => i.id)).toEqual(['clarevo-lembrete-rotina-mei-das-2026-10', 'clarevo-lembrete-rotina-mei-das-2026-11', 'clarevo-lembrete-rotina-mei-declaracao-2027']);
    for (const i of items) {
      expect(i).toMatchObject({ route: '/negocio', channel: 'rotina', title: 'Seu negócio' });
      expect((i.date as Date).getHours()).toBe(20);
    }
    // Sem o tipo MEI, nenhum aviso do MEI.
    profile = null;
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: null, mei: { hour: 20, choices: { das: true, declaracao: true } } });
    await settle();
    expect(t.synced.at(-1)).toEqual([]);
    // Com um lembrete do dia a dia ligado, o nível volta a ser lido, como antes da D-122.
    t.mod.queueReminders({
      enabled: true,
      repo,
      contextId: t.contextId,
      due: null,
      routine: { hour: 20, choices: { ...NO_ROUTINE_REMINDERS, mapa: true } },
      mei: { hour: 20, choices: { das: true, declaracao: false } },
    });
    await settle();
    expect(getAccountLevel).toHaveBeenCalledTimes(1);
    // Sem conexão para ler o negócio: nada é reagendado nem cancelado (os avisos já agendados ficam), como na falha das contas.
    profile = 'mei';
    const runs = t.synced.length;
    getBusiness.mockRejectedValueOnce(new Error('rede'));
    t.mod.queueReminders({ enabled: true, repo, contextId: t.contextId, due: null, routine: null, mei: { hour: 20, choices: { das: true, declaracao: true } } });
    await settle();
    expect(t.synced).toHaveLength(runs);
    expect(t.cancelAllReminders).not.toHaveBeenCalled();
    // Ligar e desligar: a permissão só ao ligar, e a escolha gravada sem mexer nas outras.
    await t.mod.enableMeiReminder('pessoa-1', true, 'das');
    expect(t.prefs.meiReminders).toEqual({ das: true, declaracao: false });
    expect(t.prefs.routineReminders).toEqual({ ...NO_ROUTINE_REMINDERS });
    t.mod.disableMeiReminder('pessoa-1', true, 'das');
    expect(t.prefs.meiReminders).toEqual({ das: false, declaracao: false });
    expect(t.requestNotificationPermission).toHaveBeenCalledTimes(1);
  });
});
