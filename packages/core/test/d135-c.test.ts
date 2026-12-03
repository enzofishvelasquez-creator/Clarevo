import { describe, expect, it } from 'vitest';
import {
  CALENDAR_FILE_EVENT_TITLE,
  CALENDAR_FILE_MONTHS,
  CALENDAR_FILE_TEXT,
  DEFAULT_REMINDER_OFFSETS,
  DEMO_TODAY,
  GOAL_REMINDER_TEXT,
  GOAL_SNOOZED_BODY,
  INVESTMENT_REMINDER_TEXT,
  NO_ROUTINE_REMINDERS,
  REMINDER_LIMIT,
  REMINDER_OFFSETS,
  REMINDER_TEXT,
  ROUTINE_REMINDER_ROUTE,
  ROUTINE_REMINDER_TEXT,
  addDays,
  applyGoalReminderHolds,
  buildBillsIcs,
  buildCalendarFile,
  calendarFileItems,
  calendarFileKey,
  calendarFileName,
  calendarFileRange,
  calendarFileUid,
  createDemoRepository,
  formatBRL,
  holdState,
  icsDate,
  icsEscapeText,
  icsFoldLine,
  icsUtcStamp,
  isGoalReminderKind,
  isReminderOffset,
  loadCalendarFile,
  offerCaption,
  parseGoalReminderHolds,
  parseReminderOffsets,
  pauseHold,
  reminderBody,
  reminderCaption,
  reminderHoldState,
  reminderOfferTitle,
  reminderOffsetLabel,
  reminderPlan,
  resumeHold,
  routineReminderPlan,
  snoozeHold,
  snoozeReminder,
  toggleReminderOffset,
  utf8Bytes,
  type Commitment,
  type CommitmentSeries,
  type ReminderOffset,
} from '../src';

/** Regras de redação (CLAUDE.md): sem travessão, sem a expressão proibida, sem pessoa no masculino ou no feminino, sem cobrança. */
const textRules = (t: string) => {
  expect(t, t).not.toMatch(/[–—]/);
  expect(t, t).not.toMatch(/faz(er|endo)?\s+sentido/i);
  expect(t, t).not.toMatch(/\b(usuári[oa]|sozinh[oa]s?|obrigad[oa]|atrasad[oa]s?|esquec\w*|deveria|cuidado|nubank)\b/i);
  expect(t, t).not.toMatch(/(?<![\p{L}])(a|da|na|à|pela)\s+Clarevo(?![\p{L}])/u);
};

const CTX = 'ctx-pessoal';
let seq = 0;
function conta(dueOn: string, over: Partial<Commitment> = {}): Commitment {
  seq += 1;
  return {
    id: `c${seq}`,
    contextId: CTX,
    description: `Conta secreta ${seq}`,
    amountCents: 1_234_567 + seq,
    currency: 'BRL',
    dueOn,
    category: 'Moradia',
    status: 'aberto',
    payment: null,
    series: null,
    seriesOverride: false,
    invoice: null,
    amountIsEstimate: false,
    createdBy: 'pessoa-1',
    version: 1,
    createdAt: '2026-10-01T12:00:00Z',
    updatedAt: '2026-10-01T12:00:00Z',
    ...over,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Item 7: quando chega o lembrete das contas
// ---------------------------------------------------------------------------------------------------------------------------------------

describe('D-135 item 7: "No dia", "1 dia antes" e "3 dias antes"', () => {
  it('as três opções, na ordem da tela, com o padrão "1 dia antes" (o comportamento de antes)', () => {
    expect(REMINDER_OFFSETS).toEqual([0, 1, 3]);
    expect(DEFAULT_REMINDER_OFFSETS).toEqual([1]);
    expect(REMINDER_OFFSETS.map(reminderOffsetLabel)).toEqual(['No dia', '1 dia antes', '3 dias antes']);
    expect(REMINDER_TEXT.offsetsLabel).toBe('Quando avisar');
    expect(isReminderOffset(3)).toBe(true);
    expect(isReminderOffset(2)).toBe(false);
    expect(isReminderOffset('1')).toBe(false);
  });

  it('o que vem do aparelho vira uma escolha válida, sem repetir e na ordem da lista; nada válido volta ao padrão', () => {
    expect(parseReminderOffsets(undefined)).toEqual([1]);
    expect(parseReminderOffsets([])).toEqual([1]);
    expect(parseReminderOffsets('3')).toEqual([1]);
    expect(parseReminderOffsets([2, 7, '1'])).toEqual([1]);
    expect(parseReminderOffsets([3, 0, 3])).toEqual([0, 3]);
    expect(parseReminderOffsets([1, 3, 0])).toEqual([0, 1, 3]);
  });

  it('marcar e desmarcar: mais de uma ao mesmo tempo, e a última marcada não sai', () => {
    let o: ReminderOffset[] = [...DEFAULT_REMINDER_OFFSETS];
    o = toggleReminderOffset(o, 0);
    expect(o).toEqual([0, 1]);
    o = toggleReminderOffset(o, 3);
    expect(o).toEqual([0, 1, 3]);
    o = toggleReminderOffset(o, 1);
    expect(o).toEqual([0, 3]);
    o = toggleReminderOffset(o, 0);
    expect(o).toEqual([3]);
    // Pelo menos uma: desmarcar a única não muda nada.
    expect(toggleReminderOffset(o, 3)).toEqual([3]);
    expect(toggleReminderOffset([1], 1)).toEqual([1]);
  });

  it('a legenda e a oferta acompanham a escolha; com o padrão, os textos de sempre, palavra por palavra', () => {
    const tail = ' Sem valores nem descrições na tela bloqueada. Os lembretes ficam neste aparelho.';
    expect(reminderCaption()).toBe(REMINDER_TEXT.caption);
    expect(reminderCaption([1])).toBe(`Um aviso no dia anterior ao vencimento.${tail}`);
    expect(reminderCaption([0])).toBe(`Um aviso no dia do vencimento.${tail}`);
    expect(reminderCaption([3])).toBe(`Um aviso 3 dias antes do vencimento.${tail}`);
    expect(reminderCaption([0, 1])).toBe(`Avisos no dia anterior e no dia do vencimento.${tail}`);
    expect(reminderCaption([1, 3])).toBe(`Avisos 3 dias antes e no dia anterior ao vencimento.${tail}`);
    expect(reminderCaption([0, 3])).toBe(`Avisos 3 dias antes e no dia do vencimento.${tail}`);
    expect(reminderCaption([0, 1, 3])).toBe(`Avisos 3 dias antes, no dia anterior e no dia do vencimento.${tail}`);
    expect(reminderOfferTitle()).toBe(REMINDER_TEXT.offerTitle);
    expect(reminderOfferTitle([0, 3])).toBe('Quer receber avisos 3 dias antes e no dia do vencimento?');
    expect(offerCaption(9, [1])).toBe('O aviso chega às 9h, sem valores nem descrições na tela bloqueada. O horário pode ser mudado em Conta.');
    expect(offerCaption(19, [0, 1])).toBe('Os avisos chegam às 19h, sem valores nem descrições na tela bloqueada. O horário pode ser mudado em Conta.');
    const combos: ReminderOffset[][] = [[0], [1], [3], [0, 1], [0, 3], [1, 3], [0, 1, 3]];
    for (const c of combos) {
      textRules(reminderCaption(c));
      textRules(reminderOfferTitle(c));
    }
    for (const t of [REMINDER_TEXT.offsetsLabel, REMINDER_TEXT.offsetsHint, REMINDER_TEXT.offsetsMinimum]) textRules(t);
    // A web continua igual com os apps das lojas; sem eles (D-136, o padrão), o texto da web sem app das lojas.
    expect(REMINDER_TEXT.webWithStores).toBe('Lembretes estão disponíveis no app para celular.');
    expect(REMINDER_TEXT.web).toBe(REMINDER_TEXT.webOnly);
  });

  it('o texto de cada opção: hoje, amanhã e em 3 dias com a data; o aviso de dia que não é útil continua', () => {
    expect(reminderBody(1, '2026-10-15', 0)).toBe('Você tem 1 conta com vencimento hoje.');
    expect(reminderBody(2, '2026-10-15', 1)).toBe('Você tem 2 contas com vencimento amanhã.');
    expect(reminderBody(2, '2026-10-15', 3)).toBe('Você tem 2 contas com vencimento em 3 dias, em 15/10/2026.');
    // 17/10/2026 é sábado.
    expect(reminderBody(1, '2026-10-17', 0)).toBe('Você tem 1 conta com vencimento hoje, que não é dia útil.');
    expect(reminderBody(1, '2026-10-17', 3)).toBe('Você tem 1 conta com vencimento em 3 dias, em 17/10/2026, que não é dia útil.');
    // Sem a opção, o texto de antes.
    expect(reminderBody(1)).toBe('Você tem 1 conta com vencimento amanhã.');
  });

  it('um aviso por dia de vencimento e por opção, no dia certo, com identificadores que não se repetem (o de 1 dia antes é o de antes)', () => {
    const list = [conta('2026-10-15'), conta('2026-10-15'), conta('2026-10-20')];
    const plan = reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0, 1, 3] });
    expect(plan.map((p) => `${p.id} ${p.dueOn} ${p.offset} ${p.count}`)).toEqual([
      'clarevo-lembrete-2026-10-12-3-dias 2026-10-15 3 2',
      'clarevo-lembrete-2026-10-14 2026-10-15 1 2',
      'clarevo-lembrete-2026-10-15-no-dia 2026-10-15 0 2',
      'clarevo-lembrete-2026-10-17-3-dias 2026-10-20 3 1',
      'clarevo-lembrete-2026-10-19 2026-10-20 1 1',
      'clarevo-lembrete-2026-10-20-no-dia 2026-10-20 0 1',
    ]);
    expect(plan.map((p) => p.fireAt)).toEqual([...plan.map((p) => p.fireAt)].sort());
    expect(new Set(plan.map((p) => p.id)).size).toBe(plan.length);
    // Só "No dia": o aviso sai no próprio vencimento, também o de hoje enquanto o horário não passou.
    expect(reminderPlan([conta('2026-10-09'), conta('2026-10-10')], '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0], nowMinutes: 8 * 60 }).map((p) => p.id)).toEqual([
      'clarevo-lembrete-2026-10-09-no-dia',
      'clarevo-lembrete-2026-10-10-no-dia',
    ]);
    expect(reminderPlan([conta('2026-10-09')], '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0], nowMinutes: 9 * 60 })).toEqual([]);
    // "3 dias antes" de uma conta que vence em 2 dias já passou; as outras opções continuam.
    expect(reminderPlan([conta('2026-10-11')], '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0, 1, 3] }).map((p) => p.date)).toEqual(['2026-10-10', '2026-10-11']);
  });

  it('com o padrão, o plano é o mesmo de antes da D-135', () => {
    const list = [conta('2026-10-10'), conta('2026-10-15'), conta('2026-10-15'), conta('2026-11-01')];
    const before = reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { nowMinutes: 10 * 60 });
    expect(reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { nowMinutes: 10 * 60, offsets: [1] })).toEqual(before);
    expect(reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { nowMinutes: 10 * 60, offsets: [] })).toEqual(before);
    expect(before.map((p) => p.id)).toEqual(['clarevo-lembrete-2026-10-14', 'clarevo-lembrete-2026-10-31']);
  });

  it('o limite de 30 continua, preenchido na ordem em que os avisos saem: com três opções, cobre menos dias à frente', () => {
    const list = Array.from({ length: 40 }, (_, i) => conta(addDays('2026-10-10', i)));
    const one = reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { offsets: [1] });
    const three = reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0, 1, 3] });
    expect(one).toHaveLength(30);
    expect(three).toHaveLength(30);
    expect(three.map((p) => p.fireAt)).toEqual([...three.map((p) => p.fireAt)].sort());
    expect(new Set(three.map((p) => p.id)).size).toBe(30);
    // Nada fica para trás: os 30 são os primeiros 30 avisos de todos os possíveis.
    const all = reminderPlan(list, '2026-10-09', 9, 1000, { offsets: [0, 1, 3] });
    expect(three).toEqual(all.slice(0, 30));
    expect(three.at(-1)!.date < one.at(-1)!.date).toBe(true);
    // No mesmo dia e hora, o vencimento mais próximo primeiro.
    const sameDay = three.filter((p) => p.date === '2026-10-13').map((p) => p.dueOn);
    expect(sameDay).toEqual(['2026-10-13', '2026-10-14', '2026-10-16']);
  });

  it('tela bloqueada: nenhum valor, descrição, categoria ou identificador de conta em nenhuma opção', () => {
    const list = [conta('2026-10-15'), conta('2026-10-17', { amountIsEstimate: true }), conta('2026-10-21', { category: 'Saúde' })];
    const plan = reminderPlan(list, '2026-10-09', 9, REMINDER_LIMIT, { offsets: [0, 1, 3] });
    expect(plan.length).toBe(9);
    const out = JSON.stringify(plan);
    for (const c of list) {
      expect(out).not.toContain(c.description);
      expect(out).not.toContain(String(c.amountCents));
      expect(out).not.toContain(formatBRL(c.amountCents));
      expect(out).not.toContain(`"${c.id}"`);
    }
    expect(out).not.toMatch(/R\$|Moradia|Saúde/);
    for (const p of plan) textRules(p.body);
  });

  it('demonstração: com as três opções, os avisos das contas de outubro e novembro, em ordem e no limite', async () => {
    const repo = await createDemoRepository({ cards: false });
    const ctx = (await repo.getSpace())!.personalContextId;
    const list = await repo.listCommitments(ctx, '2026-10');
    const plan = reminderPlan(list, DEMO_TODAY, 9, REMINDER_LIMIT, { nowMinutes: 8 * 60, contextId: ctx, offsets: [0, 1, 3] });
    expect(plan.slice(0, 6).map((p) => `${p.date} ${p.offset}`)).toEqual(['2026-10-12 3', '2026-10-14 1', '2026-10-15 0', '2026-10-17 3', '2026-10-19 1', '2026-10-20 0']);
    expect(plan.length).toBeLessThanOrEqual(REMINDER_LIMIT);
    const out = JSON.stringify(plan);
    for (const c of list) expect(out).not.toContain(c.description);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// Item 5: adiar e pausar no lembrete das metas
// ---------------------------------------------------------------------------------------------------------------------------------------

describe('D-135 item 5: adiar e pausar também no lembrete de guardar para as metas', () => {
  const ONLY = { ...NO_ROUTINE_REMINDERS, aporte: true };
  const deposit = { day: 5 as const, hasPlannedGoal: true, depositThisMonth: false };
  const base = (today: string, nowMinutes?: number) => routineReminderPlan(ONLY, [], null, today, 20, { deposit, nowMinutes });

  it('o toque no aviso abre a tela do lembrete das metas, e a legenda em Conta diz que dá para adiar ou pausar', () => {
    expect(ROUTINE_REMINDER_ROUTE.aporte).toBe('/meta/lembrete');
    expect(base('2026-11-03').map((i) => i.route)).toEqual(['/meta/lembrete', '/meta/lembrete']);
    expect(ROUTINE_REMINDER_TEXT.kinds.aporte.caption).toBe(
      'No dia escolhido de cada mês, se você tem meta com plano por mês e o mês ainda não tem aporte registrado. Ao abrir, dá para adiar ou pausar.',
    );
    expect(isGoalReminderKind('aporte')).toBe(true);
    expect(isGoalReminderKind('atualizar')).toBe(false);
  });

  it('guardado só no aparelho, como nos investimentos: datas no formato, o resto cai fora', () => {
    expect(parseGoalReminderHolds(null)).toEqual({});
    expect(parseGoalReminderHolds([])).toEqual({});
    expect(parseGoalReminderHolds({ aporte: { snoozedUntil: '2026-11-08', pausedUntil: 'amanhã' }, atualizar: { snoozedUntil: '2026-11-08' } })).toEqual({
      aporte: { snoozedUntil: '2026-11-08', pausedUntil: null },
    });
    expect(parseGoalReminderHolds({ aporte: { snoozedUntil: 5 } })).toEqual({});
  });

  it('as mesmas regras e frases dos investimentos: adiar 3 dias, pausar 30, retomar, e passa sozinho na data', () => {
    let h = snoozeHold(parseGoalReminderHolds({}), 'aporte', '2026-11-05');
    expect(h).toEqual({ aporte: { snoozedUntil: '2026-11-08', pausedUntil: null } });
    expect(holdState(h, 'aporte', '2026-11-05')).toEqual({ state: 'adiado', until: '2026-11-08' });
    expect(holdState(h, 'aporte', '2026-11-08')).toEqual({ state: 'ativo' });
    h = pauseHold(h, 'aporte', '2026-11-05');
    expect(holdState(h, 'aporte', '2026-12-04')).toEqual({ state: 'pausado', until: '2026-12-05' });
    expect(holdState(h, 'aporte', '2026-12-05')).toEqual({ state: 'ativo' });
    expect(resumeHold(h, 'aporte')).toEqual({});
    // As funções dos investimentos continuam iguais.
    expect(reminderHoldState(snoozeReminder({}, 'atualizar', '2026-11-05'), 'atualizar', '2026-11-05')).toEqual({ state: 'adiado', until: '2026-11-08' });
    expect(INVESTMENT_REMINDER_TEXT.snooze).toBe('Lembrar de novo em 3 dias');
    expect(INVESTMENT_REMINDER_TEXT.pause).toBe('Pausar este lembrete por 30 dias');
  });

  it('pausado: nenhum aviso antes da data; adiado: nenhum até a data e um só na data, se o mês ainda não tem aporte', () => {
    const items = base('2026-11-03');
    expect(items.map((i) => i.date)).toEqual(['2026-11-05', '2026-12-05']);
    // Pausado até 05/12: sai o de novembro, fica o de dezembro (na data, a pausa acabou).
    const paused = pauseHold({}, 'aporte', '2026-11-05');
    expect(applyGoalReminderHolds(items, paused, '2026-11-05', { depositDue: true }, true, 20).map((i) => i.date)).toEqual(['2026-12-05']);
    // Adiado no dia 5 (às 10h): o aviso do dia 5 sai e volta um só no dia 8, com o texto de quem pediu.
    const snoozed = snoozeHold({}, 'aporte', '2026-11-05');
    const today = base('2026-11-05', 10 * 60);
    const out = applyGoalReminderHolds(today, snoozed, '2026-11-05', { depositDue: true }, true, 20, 10 * 60);
    expect(out.map((i) => `${i.id} ${i.fireAt} ${i.route}`)).toEqual([
      'clarevo-lembrete-rotina-aporte-adiado-2026-11-08 2026-11-08T20:00 /meta/lembrete',
      'clarevo-lembrete-rotina-aporte-2026-12 2026-12-05T20:00 /meta/lembrete',
    ]);
    expect(out[0]!.body).toBe(GOAL_SNOOZED_BODY);
    expect(out[0]!.title).toBe('Metas');
    // O mês já teve aporte: nenhum aviso adiado.
    expect(applyGoalReminderHolds(today, snoozed, '2026-11-05', { depositDue: false }, true, 20).map((i) => i.date)).toEqual(['2026-12-05']);
    // Desligado em Conta: nada adiado.
    expect(applyGoalReminderHolds([], snoozed, '2026-11-05', { depositDue: true }, false, 20)).toEqual([]);
    // No dia 8 depois das 20h, o aviso adiado de hoje já passou.
    expect(applyGoalReminderHolds([], snoozed, '2026-11-08', { depositDue: true }, true, 20, 21 * 60)).toEqual([]);
    expect(applyGoalReminderHolds([], snoozed, '2026-11-08', { depositDue: true }, true, 20, 19 * 60).map((i) => i.date)).toEqual(['2026-11-08']);
    // Os outros lembretes não mudam.
    const mixed = routineReminderPlan({ ...ONLY, mapa: true }, [], null, '2026-11-03', 20, { deposit });
    expect(applyGoalReminderHolds(mixed, paused, '2026-11-05', { depositDue: true }, true, 20).filter((i) => i.kind === 'mapa')).toEqual(mixed.filter((i) => i.kind === 'mapa'));
  });

  it('textos: tela bloqueada sem nome nem valor; a tela do lembrete com os valores e o tom de fato', () => {
    expect(GOAL_SNOOZED_BODY).not.toMatch(/R\$|\d/);
    textRules(GOAL_SNOOZED_BODY);
    expect(GOAL_REMINDER_TEXT.screenTitle).toBe('Lembrete das metas');
    expect(GOAL_REMINDER_TEXT.today(98_000)).toBe('Hoje é o dia de guardar para as suas metas. Os planos por mês somam R$ 980,00. Quer registrar um aporte?');
    expect(GOAL_REMINDER_TEXT.otherDay(98_000, 5)).toBe('Os planos por mês das suas metas somam R$ 980,00, com o lembrete no dia 5. Quer registrar um aporte?');
    expect(GOAL_REMINDER_TEXT.monthSoFar('2026-10', 50_000)).toBe('Em outubro, os aportes registrados nas metas somam R$ 500,00.');
    expect(GOAL_REMINDER_TEXT.monthSoFar('2026-10', 0)).toBe('Em outubro, nenhum aporte registrado nas metas até agora.');
    for (const t of [
      GOAL_REMINDER_TEXT.screenTitle,
      GOAL_REMINDER_TEXT.kindTitle,
      GOAL_REMINDER_TEXT.today(1),
      GOAL_REMINDER_TEXT.otherDay(1, 5),
      GOAL_REMINDER_TEXT.monthSoFar('2026-10', 1),
      GOAL_REMINDER_TEXT.noPlan,
      GOAL_REMINDER_TEXT.pick,
      GOAL_REMINDER_TEXT.register('Viagem'),
      GOAL_REMINDER_TEXT.plan(48_000),
      GOAL_REMINDER_TEXT.noActive,
      ROUTINE_REMINDER_TEXT.kinds.aporte.caption,
    ])
      textRules(t);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// Item 11: "Adicionar ao calendário"
// ---------------------------------------------------------------------------------------------------------------------------------------

const NOW = new Date('2026-10-07T15:30:45.123Z');

function serie(over: Partial<CommitmentSeries> = {}): CommitmentSeries {
  return {
    id: 'serie-1',
    contextId: CTX,
    kind: 'mensal',
    nature: 'conta',
    firstDueMonth: '2026-10',
    firstNumber: 1,
    lastNumber: null,
    installmentTotal: null,
    partsPerYear: null,
    currency: 'BRL',
    terms: [{ fromNumber: 1, description: 'Aluguel secreto', category: 'Moradia', amountCents: 250_000, amountMode: 'fixo', dueDay: 5 }],
    skippedNumbers: [],
    paidCount: 0,
    openCount: 0,
    generating: true,
    subscription: false,
    subscriptionReviewedOn: null,
    subscriptionSince: null,
    createdBy: 'pessoa-1',
    version: 1,
    createdAt: '2026-10-01T12:00:00Z',
    updatedAt: '2026-10-01T12:00:00Z',
    ...over,
  } as CommitmentSeries;
}

const lines = (ics: string) => ics.split('\r\n').slice(0, -1);
/** Desdobra (RFC 5545, 3.1): CRLF seguido de espaço some. */
const unfold = (ics: string) => ics.replace(/\r\n /g, '');

describe('D-135 item 11: o arquivo de calendário (RFC 5545)', () => {
  it('escapa barra invertida, ponto e vírgula, vírgula e quebra de linha', () => {
    expect(icsEscapeText('Conta a pagar')).toBe('Conta a pagar');
    expect(icsEscapeText('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf');
  });

  it('dobra em 75 bytes UTF-8, com CRLF e espaço, sem partir caractere, e o desdobrado volta ao original', () => {
    expect(icsFoldLine('SUMMARY:Conta a pagar')).toBe('SUMMARY:Conta a pagar');
    const ascii = `DESCRIPTION:${'x'.repeat(200)}`;
    const folded = icsFoldLine(ascii);
    for (const l of folded.split('\r\n')) expect(utf8Bytes(l).length).toBeLessThanOrEqual(75);
    expect(folded.split('\r\n')[0]).toHaveLength(75);
    expect(folded.split('\r\n').slice(1).every((l) => l.startsWith(' '))).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe(ascii);
    // Acentos (2 bytes) e emoji (4 bytes): nenhum pedaço passa de 75 bytes e nenhum caractere é partido.
    const wide = `SUMMARY:${'ção'.repeat(40)}${'😀'.repeat(20)}`;
    const parts = icsFoldLine(wide).split('\r\n');
    for (const l of parts) {
      expect(utf8Bytes(l).length).toBeLessThanOrEqual(75);
      expect(l).not.toContain('�');
    }
    expect(parts.join('\r\n').replace(/\r\n /g, '')).toBe(wide);
    // Exatamente 75 bytes não dobra; 76 dobra.
    expect(icsFoldLine('x'.repeat(75))).toBe('x'.repeat(75));
    expect(icsFoldLine('x'.repeat(76))).toBe(`${'x'.repeat(75)}\r\n x`);
  });

  it('datas de dia inteiro e o instante em UTC', () => {
    expect(icsDate('2026-12-31')).toBe('20261231');
    expect(icsUtcStamp(NOW)).toBe('20261007T153045Z');
  });

  it('o horizonte: de hoje até o fim do terceiro mês seguinte (também na virada do ano e em fevereiro)', () => {
    expect(CALENDAR_FILE_MONTHS).toBe(3);
    expect(calendarFileRange('2026-10-07')).toEqual({ from: '2026-10-07', to: '2027-01-31', fromMonth: '2026-10', toMonth: '2027-01' });
    expect(calendarFileRange('2026-11-30').to).toBe('2027-02-28');
    expect(calendarFileRange('2027-11-01').to).toBe('2028-02-29');
  });

  it('as contas do arquivo: em aberto, de hoje ao fim do horizonte, com a previsão dos gastos fixos e as faturas; uma vez cada', () => {
    const s = serie();
    const outubro = conta('2026-10-05', { series: { id: s.id, number: 1, kind: 'mensal', nature: 'conta', installmentTotal: null, partsPerYear: null }, status: 'quitado', payment: { recordId: 'r', amountCents: 1, paidOn: '2026-10-05', accountId: 'a' } });
    const novembro = conta('2026-11-05', { series: { id: s.id, number: 2, kind: 'mensal', nature: 'conta', installmentTotal: null, partsPerYear: null } });
    const fatura = conta('2026-11-10', { invoice: { cardId: 'cartao-1', month: '2026-11', closingOn: '2026-11-03' } as Commitment['invoice'] });
    const avulsa = conta('2026-10-15');
    const vencida = conta('2026-10-01');
    const hoje = conta('2026-10-07');
    const depois = conta('2027-02-01');
    const paga = conta('2026-10-20', { status: 'quitado', payment: { recordId: 'r2', amountCents: 1, paidOn: '2026-10-02', accountId: 'a' } });
    const items = calendarFileItems([outubro, novembro, fatura, avulsa, vencida, hoje, depois, paga], [s], '2026-10-07');
    expect(items).toEqual([
      { key: `conta:${hoje.id}`, dueOn: '2026-10-07' },
      { key: `conta:${avulsa.id}`, dueOn: '2026-10-15' },
      { key: 'serie:serie-1:2', dueOn: '2026-11-05' },
      { key: 'fatura:cartao-1:2026-11', dueOn: '2026-11-10' },
      { key: 'serie:serie-1:3', dueOn: '2026-12-05' },
      { key: 'serie:serie-1:4', dueOn: '2027-01-05' },
    ]);
    // A previsão que vira conta mantém a chave (e o UID): adicionar de novo atualiza em vez de duplicar.
    expect(calendarFileKey(novembro)).toBe('serie:serie-1:2');
    expect(calendarFileKey(fatura)).toBe('fatura:cartao-1:2026-11');
    expect(calendarFileKey(avulsa)).toBe(`conta:${avulsa.id}`);
    expect(calendarFileItems([], [], 'hoje' as never)).toEqual([]);
  });

  it('UID estável por conta, diferente entre contas, sem código interno à vista', () => {
    const a = calendarFileUid('conta:3f2a9c4e-0000-4000-8000-000000000001');
    expect(a).toBe(calendarFileUid('conta:3f2a9c4e-0000-4000-8000-000000000001'));
    expect(a).toMatch(/^[0-9a-f]{32}@clarevo\.app\.br$/);
    expect(a).not.toContain('3f2a9c4e');
    expect(calendarFileUid('serie:s1:2')).not.toBe(calendarFileUid('serie:s1:3'));
    expect(calendarFileUid('fatura:c1:2026-11')).not.toBe(calendarFileUid('fatura:c1:2026-12'));
  });

  it('o arquivo: CRLF em toda linha, eventos de dia inteiro só com o título "Conta a pagar", um aviso às 9h do dia anterior', () => {
    const ics = buildBillsIcs(
      [
        { key: 'conta:c1', dueOn: '2026-12-31' },
        { key: 'serie:s1:2', dueOn: '2027-01-05' },
      ],
      NOW,
    );
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    const l = lines(ics);
    for (const x of l) expect(utf8Bytes(x).length).toBeLessThanOrEqual(75);
    expect(l.slice(0, 5)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clarevo//Contas a pagar//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']);
    expect(l.at(-1)).toBe('END:VCALENDAR');
    const first = l.slice(l.indexOf('BEGIN:VEVENT'), l.indexOf('END:VEVENT') + 1);
    expect(first).toEqual([
      'BEGIN:VEVENT',
      `UID:${calendarFileUid('conta:c1')}`,
      'DTSTAMP:20261007T153045Z',
      'DTSTART;VALUE=DATE:20261231',
      // O fim de um evento de dia inteiro é o dia seguinte (exclusivo), também na virada do ano.
      'DTEND;VALUE=DATE:20270101',
      'SUMMARY:Conta a pagar',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Conta a pagar',
      'TRIGGER:-PT15H',
      'END:VALARM',
      'END:VEVENT',
    ]);
    expect(l.filter((x) => x === 'BEGIN:VEVENT')).toHaveLength(2);
    expect(l.filter((x) => x.startsWith('SUMMARY:'))).toEqual(['SUMMARY:Conta a pagar', 'SUMMARY:Conta a pagar']);
    // A única DESCRIPTION é a do aviso (obrigatória no VALARM de exibição), com o mesmo título.
    expect(l.filter((x) => x.startsWith('DESCRIPTION:'))).toEqual(['DESCRIPTION:Conta a pagar', 'DESCRIPTION:Conta a pagar']);
    expect(ics).not.toMatch(/LOCATION|URL:|ATTENDEE|ORGANIZER|CATEGORIES|R\$|\d,\d{2}/);
    expect(CALENDAR_FILE_EVENT_TITLE).toBe('Conta a pagar');
    // Sem conta, o calendário vazio continua válido.
    expect(lines(buildBillsIcs([], NOW))).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clarevo//Contas a pagar//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'END:VCALENDAR']);
  });

  it('nenhum valor, descrição, categoria, cartão ou código de conta no arquivo', () => {
    const s = serie();
    const fatura = conta('2026-11-10', { description: 'Fatura Cartão Secreto', invoice: { cardId: 'cartao-secreto', month: '2026-11', closingOn: '2026-11-03' } as Commitment['invoice'] });
    const list = [conta('2026-10-15', { amountIsEstimate: true }), fatura];
    const built = buildCalendarFile(list, [s], '2026-10-07', NOW);
    expect(built.count).toBe(5);
    expect(built.until).toBe('2027-01-31');
    const ics = built.file!.content;
    for (const c of list) {
      expect(ics).not.toContain(c.description);
      expect(ics).not.toContain(c.id);
      expect(ics).not.toContain(String(c.amountCents));
      expect(ics).not.toContain(formatBRL(c.amountCents));
    }
    expect(ics).not.toMatch(/secret|Moradia|Aluguel|cartao|serie-1|R\$/i);
    expect(built.file).toMatchObject({ fileName: 'clarevo-contas-a-pagar-2026-10-07.ics', mime: 'text/calendar;charset=utf-8', kind: 'ics' });
    expect(calendarFileName('2026-10-07')).toBe('clarevo-contas-a-pagar-2026-10-07.ics');
    // Sem conta em aberto no horizonte: nenhum arquivo.
    expect(buildCalendarFile([], [], '2026-10-07', NOW)).toEqual({ count: 0, until: '2027-01-31', file: null });
  });

  it('demonstração: as contas, a previsão dos gastos fixos e as faturas de 07/10/2026 a 31/01/2027, lidas com as leituras de sempre', async () => {
    const repo = await createDemoRepository();
    const ctx = (await repo.getSpace())!.personalContextId;
    const result = await loadCalendarFile(repo, ctx, DEMO_TODAY, NOW);
    const days = unfold(result.file!.content)
      .split('\r\n')
      .filter((l) => l.startsWith('DTSTART'))
      .map((l) => l.slice(-8));
    expect(days).toEqual([
      '20261015',
      '20261020',
      '20261105',
      '20261110',
      '20261110',
      '20261110',
      '20261112',
      '20261205',
      '20261210',
      '20261210',
      '20261212',
      '20270105',
      '20270110',
      '20270110',
      '20270112',
      '20270120',
    ]);
    expect(result.count).toBe(16);
    const uids = unfold(result.file!.content)
      .split('\r\n')
      .filter((l) => l.startsWith('UID:'));
    expect(new Set(uids).size).toBe(16);
    // Mesmas contas, outro instante: os mesmos UIDs (adicionar de novo atualiza).
    const again = await loadCalendarFile(repo, ctx, DEMO_TODAY, new Date('2026-10-08T09:00:00Z'));
    expect(unfold(again.file!.content).split('\r\n').filter((l) => l.startsWith('UID:'))).toEqual(uids);
    const list = await repo.listCommitmentsDueBetween(ctx, '2026-10', '2027-01');
    for (const c of list) {
      expect(result.file!.content).not.toContain(c.description);
      expect(result.file!.content).not.toContain(c.id);
    }
  });

  it('textos da tela: o horizonte com a data, o aviso de que o arquivo não se atualiza e as regras de redação', () => {
    expect(CALENDAR_FILE_TEXT.button).toBe('Adicionar ao calendário');
    expect(CALENDAR_FILE_TEXT.intro('2027-01-31')).toBe(
      'Contas em aberto e faturas até 31/01/2027, cada uma em um evento de dia inteiro só com o título "Conta a pagar", sem valor e sem descrição, com um aviso às 9h do dia anterior.',
    );
    expect(CALENDAR_FILE_TEXT.notUpdated).toBe('O arquivo não se atualiza: se uma conta mudar, adicione de novo. Conta paga ou excluída continua no calendário até você apagar o evento.');
    expect(CALENDAR_FILE_TEXT.done(1, '2027-01-31')).toBe('Arquivo pronto, com 1 conta até 31/01/2027.');
    expect(CALENDAR_FILE_TEXT.done(16, '2027-01-31')).toBe('Arquivo pronto, com 16 contas até 31/01/2027.');
    const all = [
      CALENDAR_FILE_TEXT.button,
      CALENDAR_FILE_TEXT.intro('2027-01-31'),
      CALENDAR_FILE_TEXT.notUpdated,
      CALENDAR_FILE_TEXT.hint.web,
      CALENDAR_FILE_TEXT.hint.native,
      CALENDAR_FILE_TEXT.done(2, '2027-01-31'),
      CALENDAR_FILE_TEXT.empty('2027-01-31'),
      CALENDAR_FILE_TEXT.loadFailed,
      CALENDAR_FILE_TEXT.shareFailed,
      CALENDAR_FILE_TEXT.shareUnavailable,
      CALENDAR_FILE_TEXT.dialogTitle,
    ];
    for (const t of all) textRules(t);
    // Nenhum nome de outra marca (calendários de terceiros) nos textos.
    expect(all.join(' ')).not.toMatch(/google|icloud|outlook|apple|gmail/i);
  });
});
