import { describe, expect, it } from 'vitest';
import {
  BUSINESS_WORDS,
  CARD_CHARGES_CATEGORY,
  CARD_MONTH_TEXT,
  DEFAULT_SUMMARY_SHORTCUTS,
  INVOICE_CATEGORY_TEXT,
  MemoryRepository,
  NO_CATEGORY_LABEL,
  ORGANIZE_SHORTCUTS_TEXT,
  SUMMARY_SHORTCUTS_MAX,
  SUMMARY_SHORTCUTS_TEXT,
  SUMMARY_SHORTCUT_IDS,
  addSummaryShortcut,
  cardInvoicesMonth,
  cardMonthInvoiceTexts,
  cardMonthInvoices,
  cardMonthUpcomingBars,
  createDemoRepository,
  defaultSummaryShortcuts,
  invoiceCategoryBlock,
  invoiceCategoryShares,
  invoiceFor,
  isDefaultSummaryShortcuts,
  loadInvoices,
  moveSummaryShortcut,
  newOperationKey,
  parseSummaryShortcutChoices,
  removeSummaryShortcut,
  summaryShortcutCaption,
  summaryShortcutOptions,
  summaryShortcutTitle,
  summaryShortcutsFor,
  visibleSummaryShortcuts,
  withSummaryShortcuts,
  type Invoice,
  type SummaryShortcutId,
} from '../src';

const TODAY = '2026-10-07';
const NOV = '2026-11';
const key = () => newOperationKey();

/** Os termos que nenhum texto de tela usa (como em copy.test.ts), com a expressão vetada montada por partes. */
const FORBIDDEN = new RegExp(
  `\\b(recomendamos|recomendo|invista|aplique|tesouro|cdb|lci|lca|caixinha|cofrinho)\\b|${['faz(er|endo)?', 'sentido'].join('\\s+')}|[\\u2013\\u2014]|usu[aá]ri[oa]|nubank`,
  'i',
);

async function cardScenario() {
  const repo = new MemoryRepository({ actorId: 'pessoa-teste', displayName: 'Pessoa de teste', today: () => TODAY });
  const ctx = (await repo.ensurePersonalSpace('Conta principal')).personalContextId;
  const a = (await repo.createCard(key(), ctx, { name: 'Cartão Azul', lastDigits: '1234', closingDay: 3, dueDay: 10, limitCents: 500_000 })).card;
  const b = (await repo.createCard(key(), ctx, { name: 'Cartão Verde', lastDigits: null, closingDay: 20, dueDay: 25, limitCents: null })).card;
  const buy = (cardId: string, description: string, category: string | null, totalCents: number, purchasedOn: string, installments = 1) =>
    repo.addCardPurchase(key(), cardId, { description, category, purchasedOn, totalCents, installments });
  const invoicesOf = async (cardId: string) => loadInvoices(repo, (await repo.getCard(cardId))!, TODAY);
  const overview = async () => Promise.all((await repo.listCards(ctx)).map(async (card) => ({ card, invoices: await invoicesOf(card.id) })));
  return { repo, ctx, a, b, buy, invoicesOf, overview };
}

describe('"Por categoria" na fatura (D-135, item 1)', () => {
  it('a fatura de novembro da demonstração: Lazer e Educação, a soma é o total e os percentuais fecham 100%', async () => {
    const repo = await createDemoRepository();
    const ctx = (await repo.getSpace())!.personalContextId;
    const card = (await repo.listCards(ctx))[0]!;
    const nov = invoiceFor(card, await loadInvoices(repo, card, TODAY), NOV, TODAY);
    const shares = invoiceCategoryBlock(nov)!;
    expect(shares.map((s) => [s.label, s.cents, s.percentText, s.valueText, s.a11yLabel])).toEqual([
      ['Lazer', 40_000, '72,7%', 'R$ 400,00 · 72,7%', 'Lazer, R$ 400,00, 72,7% da fatura'],
      ['Educação', 15_000, '27,3%', 'R$ 150,00 · 27,3%', 'Educação, R$ 150,00, 27,3% da fatura'],
    ]);
    expect(shares.reduce((acc, s) => acc + s.cents, 0)).toBe(nov.totalCents);
    expect(shares.reduce((acc, s) => acc + s.tenths, 0)).toBe(1000);
    expect(shares.map((s) => s.key)).toEqual(['c:Lazer', 'c:Educação']);
  });

  it('encargos e "Sem categoria" em linhas próprias, como na composição; o estorno abate a categoria dele; "Sem categoria" por último', async () => {
    const s = await cardScenario();
    await s.buy(s.a.id, 'Mercado', 'Mercado', 30_000, '2026-10-05');
    await s.buy(s.a.id, 'Presente', null, 50_000, '2026-10-05');
    await s.buy(s.a.id, 'Cinema', 'Lazer', 10_000, '2026-10-06');
    await s.repo.addCardCharge(key(), s.a.id, { chargeType: 'anuidade', amountCents: 2_000, invoiceMonth: NOV });
    await s.repo.addCardRefund(key(), s.a.id, { description: 'Devolução', category: 'Mercado', amountCents: 5_000, invoiceMonth: NOV });
    const nov = invoiceFor(s.a, await s.invoicesOf(s.a.id), NOV, TODAY);
    const shares = invoiceCategoryBlock(nov)!;
    expect(shares.map((x) => [x.label, x.cents, x.key])).toEqual([
      ['Mercado', 25_000, 'c:Mercado'],
      ['Lazer', 10_000, 'c:Lazer'],
      [CARD_CHARGES_CATEGORY, 2_000, 'encargos'],
      [NO_CATEGORY_LABEL, 50_000, 'sem-categoria'],
    ]);
    expect(shares.find((x) => x.charges)!.category).toBeNull();
    expect(shares.reduce((acc, x) => acc + x.cents, 0)).toBe(nov.totalCents);
    expect(shares.reduce((acc, x) => acc + x.tenths, 0)).toBe(1000);
  });

  it('quando aparece: só com alguma compra e total maior que zero (só encargos, zerada por estorno ou vazia: sem o bloco)', async () => {
    const s = await cardScenario();
    await s.repo.addCardCharge(key(), s.b.id, { chargeType: 'anuidade', amountCents: 2_000, invoiceMonth: NOV });
    const onlyCharges = invoiceFor(s.b, await s.invoicesOf(s.b.id), NOV, TODAY);
    expect(onlyCharges.totalCents).toBe(2_000);
    expect(invoiceCategoryShares(onlyCharges)).toHaveLength(1);
    expect(invoiceCategoryBlock(onlyCharges)).toBeNull();
    await s.buy(s.a.id, 'Tênis', 'Lazer', 20_000, '2026-10-05');
    await s.repo.addCardRefund(key(), s.a.id, { description: 'Devolução', category: 'Lazer', amountCents: 20_000, invoiceMonth: NOV });
    const zeroed = invoiceFor(s.a, await s.invoicesOf(s.a.id), NOV, TODAY);
    expect(zeroed.totalCents).toBe(0);
    expect(invoiceCategoryBlock(zeroed)).toBeNull();
    expect(invoiceCategoryBlock(invoiceFor(s.a, [], '2027-05', TODAY))).toBeNull();
    // Uma compra só: o bloco aparece, com a categoria a 100%.
    const one = { lines: [{ kind: 'parcela' }], mix: [{ category: 'Mercado', charges: false, cents: 1_000 }] } as unknown as Invoice;
    expect(invoiceCategoryBlock(one)!.map((x) => x.percentText)).toEqual(['100%']);
  });

  it('textos sem termo proibido, travessão longo nem marca de banco', () => {
    for (const text of [INVOICE_CATEGORY_TEXT.title, INVOICE_CATEGORY_TEXT.listA11y, INVOICE_CATEGORY_TEXT.note, INVOICE_CATEGORY_TEXT.a11y('Lazer', 100, '10%')]) {
      expect(text, text).not.toMatch(FORBIDDEN);
    }
  });
});

describe('barras de "Próximas faturas" que abrem as faturas (D-135, item 1)', () => {
  it('uma fatura por cartão, só as que entram na soma, na ordem da lista (ativos e depois arquivados), e a soma é o valor da barra', async () => {
    const s = await cardScenario();
    // Cartão Azul: fecha no dia 3 e vence no 10. Compras de 05/10 vão para a fatura de novembro.
    await s.buy(s.a.id, 'Notebook', 'Educação', 120_000, '2026-10-05', 4);
    // Cartão Verde: fecha no dia 20 e vence no 25. A compra de 05/10 em 3 vezes cai em outubro, novembro e dezembro.
    await s.buy(s.b.id, 'Sofá', 'Casa', 90_000, '2026-10-05', 3);
    const overview = await s.overview();
    const all = overview.flatMap((o) => o.invoices);
    const bars = cardMonthUpcomingBars(cardInvoicesMonth(all, '2026-10', []));
    for (const bar of bars) {
      const list = cardMonthInvoices(overview, bar.month);
      expect(list.reduce((acc, i) => acc + i.cents, 0), bar.month).toBe(bar.cents);
      expect(new Set(list.map((i) => i.cardId)).size).toBe(list.length);
    }
    const nov = cardMonthInvoices(overview, NOV);
    expect(nov.map((i) => [i.cardName, i.cents])).toEqual([
      ['Cartão Azul', 30_000],
      ['Cartão Verde', 30_000],
    ]);
    // Janeiro de 2027: só o Notebook (o sofá acaba em dezembro): um cartão só, e a barra abre a fatura dele.
    expect(cardMonthInvoices(overview, '2027-01').map((i) => i.cardName)).toEqual(['Cartão Azul']);
    // O cartão arquivado vai para o fim, mesmo vindo antes na lista e com valor maior.
    const archived = [{ ...overview[0]!, card: { ...overview[0]!.card, status: 'arquivado' as const } }, overview[1]!];
    expect(cardMonthInvoices(archived, NOV).map((i) => [i.cardName, i.archived])).toEqual([
      ['Cartão Verde', false],
      ['Cartão Azul', true],
    ]);
    // Mês sem fatura: lista vazia.
    expect(cardMonthInvoices(overview, '2027-09')).toEqual([]);
  });

  it('a fatura paga entra pelo valor pago, e a sem valor fica de fora', () => {
    const inv = (cardId: string, totalCents: number, paidCents: number | null) => ({ cardId, month: NOV, totalCents, paidCents, situation: 'aberta' }) as Invoice;
    const list = cardMonthInvoices(
      [
        { card: { id: 'a', name: 'A', status: 'ativo' }, invoices: [inv('a', 50_000, 30_000)] },
        { card: { id: 'b', name: 'B', status: 'ativo' }, invoices: [inv('b', 0, null)] },
      ],
      NOV,
    );
    expect(list.map((i) => [i.cardName, i.cents])).toEqual([['A', 30_000]]);
  });

  it('os textos da lista: o título com o mês, a legenda e o nome acessível com o cartão, o valor e a situação', async () => {
    const s = await cardScenario();
    await s.buy(s.a.id, 'Notebook', 'Educação', 120_000, '2026-10-05', 4);
    const [item] = cardMonthInvoices(await s.overview(), NOV);
    expect(cardMonthInvoiceTexts(item!, TODAY)).toEqual({
      caption: 'Aberta · valor estimado · Vence em 10/11',
      a11y: 'Cartão Azul: R$ 300,00. Fatura de novembro, aberta, valor estimado. Vence em 10/11.',
    });
    const future = cardMonthInvoices(await s.overview(), '2027-01')[0]!;
    expect(cardMonthInvoiceTexts({ ...future, archived: true }, TODAY).caption).toBe(
      'Arquivado · Ainda não começou · valor estimado · Vence segunda, 11/01/2027 (próximo dia útil)',
    );
    expect(cardMonthInvoiceTexts({ ...future, archived: true }, TODAY).a11y).toBe(
      'Cartão Azul, arquivado: R$ 300,00. Fatura de janeiro de 2027, ainda não começou, valor estimado. Vence segunda, 11/01/2027 (próximo dia útil).',
    );
    expect(CARD_MONTH_TEXT.listTitle(NOV, TODAY)).toBe('Faturas de novembro');
    expect(CARD_MONTH_TEXT.listTitle('2027-01', TODAY)).toBe('Faturas de janeiro de 2027');
    expect(CARD_MONTH_TEXT.listTotal(90_000)).toBe('Total previsto: R$ 900,00');
    for (const text of [CARD_MONTH_TEXT.barHintOne, CARD_MONTH_TEXT.barHintMany, CARD_MONTH_TEXT.listIntro, CARD_MONTH_TEXT.listClose, CARD_MONTH_TEXT.rowHint]) {
      expect(text, text).not.toMatch(FORBIDDEN);
    }
  });
});

describe('"Organizar atalhos" do Resumo (D-135, item 10)', () => {
  it('o padrão é o cartão de sempre (D-105): Análises do mês, Calendário do mês e, no Pessoal, Investir', () => {
    expect(DEFAULT_SUMMARY_SHORTCUTS).toEqual(['analises', 'calendario', 'investir']);
    expect(summaryShortcutsFor(undefined, 'pessoal')).toEqual(['analises', 'calendario', 'investir']);
    expect(summaryShortcutsFor({}, 'familia')).toEqual(['analises', 'calendario']);
    expect(summaryShortcutsFor({}, 'negocio')).toEqual(['analises', 'calendario']);
    expect(defaultSummaryShortcuts('pessoal')).toEqual(['analises', 'calendario', 'investir']);
    expect(isDefaultSummaryShortcuts(['analises', 'calendario'], 'familia')).toBe(true);
    expect(isDefaultSummaryShortcuts(['calendario', 'analises'], 'familia')).toBe(false);
  });

  it('nove opções no Pessoal, cada uma com nome; na Família e no negócio, sem Investir e Atualizar investimentos', () => {
    expect(SUMMARY_SHORTCUT_IDS).toHaveLength(9);
    expect(summaryShortcutOptions('pessoal')).toEqual([...SUMMARY_SHORTCUT_IDS]);
    for (const space of ['familia', 'negocio'] as const) {
      expect(summaryShortcutOptions(space)).toEqual(['analises', 'calendario', 'recebimento', 'a-pagar', 'orcamento', 'calculadoras', 'gastos-fixos']);
    }
    expect(summaryShortcutOptions('pessoal').map((id) => summaryShortcutTitle(id, 'pessoal'))).toEqual([
      'Análises do mês',
      'Calendário do mês',
      'Registrar recebimento',
      'Contas a pagar',
      'Orçamento por categoria',
      'Calculadoras',
      'Gastos fixos e parcelamentos',
      'Investir',
      'Atualizar investimentos',
    ]);
    expect(summaryShortcutTitle('recebimento', 'negocio')).toBe(BUSINESS_WORDS.addIn);
    expect(summaryShortcutTitle('analises', 'pessoal')).toBe(SUMMARY_SHORTCUTS_TEXT.analysesTitle);
    expect(summaryShortcutCaption('analises', 'pessoal')).toBe(SUMMARY_SHORTCUTS_TEXT.analysesCaption);
    expect(summaryShortcutCaption('gastos-fixos', 'negocio')).toBe('Aluguel do ponto, DAS, maquininha e fornecedor');
    expect(summaryShortcutCaption('recebimento', 'negocio')).toBe('Venda, serviço ou outro dinheiro que entrou no negócio');
  });

  it('a escolha lida do aparelho é limpa: só opções do espaço, sem repetir, até 4; o que não for lista volta ao padrão', () => {
    const parsed = parseSummaryShortcutChoices({
      pessoal: ['calendario', 'calendario', 'xyz', 'investir', 'a-pagar', 'orcamento', 'calculadoras'],
      familia: ['investir', 'recebimento'],
      negocio: 'a-pagar',
      outro: ['analises'],
    });
    expect(parsed).toEqual({ pessoal: ['calendario', 'investir', 'a-pagar', 'orcamento'], familia: ['recebimento'] });
    expect(parsed.pessoal).toHaveLength(SUMMARY_SHORTCUTS_MAX);
    expect(summaryShortcutsFor(parsed, 'negocio')).toEqual(['analises', 'calendario']);
    for (const bad of [null, undefined, 3, 'x', ['analises']]) expect(parseSummaryShortcutChoices(bad)).toEqual({});
    // Uma lista vazia é uma escolha: o cartão fica só com "Organizar atalhos".
    expect(summaryShortcutsFor(parseSummaryShortcutChoices({ familia: [] }), 'familia')).toEqual([]);
  });

  it('subir, descer, pôr e tirar; uma escolha igual ao padrão (ou "Voltar ao padrão") não fica guardada', () => {
    const list: SummaryShortcutId[] = ['analises', 'calendario', 'investir'];
    expect(moveSummaryShortcut(list, 'calendario', -1)).toEqual(['calendario', 'analises', 'investir']);
    expect(moveSummaryShortcut(list, 'calendario', 1)).toEqual(['analises', 'investir', 'calendario']);
    expect(moveSummaryShortcut(list, 'analises', -1)).toEqual(list);
    expect(moveSummaryShortcut(list, 'investir', 1)).toEqual(list);
    expect(moveSummaryShortcut(list, 'a-pagar', 1)).toEqual(list);
    const four = addSummaryShortcut(list, 'a-pagar');
    expect(four).toEqual(['analises', 'calendario', 'investir', 'a-pagar']);
    expect(addSummaryShortcut(four, 'orcamento')).toEqual(four);
    expect(addSummaryShortcut(list, 'analises')).toEqual(list);
    expect(removeSummaryShortcut(four, 'calendario')).toEqual(['analises', 'investir', 'a-pagar']);
    const saved = withSummaryShortcuts({}, 'pessoal', four);
    expect(saved).toEqual({ pessoal: four });
    expect(withSummaryShortcuts(saved, 'familia', ['a-pagar'])).toEqual({ pessoal: four, familia: ['a-pagar'] });
    expect(withSummaryShortcuts(saved, 'pessoal', ['analises', 'calendario', 'investir'])).toEqual({});
    expect(withSummaryShortcuts(saved, 'pessoal', null)).toEqual({});
    // Na Família, Investir não entra, mesmo pedido.
    expect(withSummaryShortcuts({}, 'familia', ['investir', 'a-pagar'])).toEqual({ familia: ['a-pagar'] });
  });

  it('no cartão: investimentos só com algum ativo (nunca enquanto carrega) e os que anotam só para quem anota', () => {
    const list: SummaryShortcutId[] = ['investir', 'recebimento', 'atualizar-investimentos', 'calculadoras'];
    expect(visibleSummaryShortcuts(list, { activeInvestments: 2, canWrite: true })).toEqual(list);
    expect(visibleSummaryShortcuts(list, { activeInvestments: 0, canWrite: true })).toEqual(['recebimento', 'calculadoras']);
    expect(visibleSummaryShortcuts(list, { activeInvestments: null, canWrite: true })).toEqual(['recebimento', 'calculadoras']);
    expect(visibleSummaryShortcuts(list, { activeInvestments: 1, canWrite: false })).toEqual(['investir', 'calculadoras']);
  });

  it('textos da lista de escolha sem termo proibido nem travessão longo', () => {
    const T = ORGANIZE_SHORTCUTS_TEXT;
    const texts = [
      T.entry,
      T.entryHint,
      T.title,
      T.intro,
      T.spaceNote('Família'),
      T.chosenTitle,
      T.othersTitle,
      T.noneChosen,
      T.full,
      T.investNote,
      T.writeNote,
      T.moveUp('Investir'),
      T.moveDown('Investir'),
      T.remove('Investir'),
      T.add('Investir'),
      T.position('Investir', 1, 3),
      T.moved('Investir', 1, 3),
      T.added('Investir', 1, 3),
      T.removed('Investir'),
      T.reset,
      T.resetDone,
      T.done,
      T.updateOneHint('Reserva'),
      T.updateManyHint,
      ...(['pessoal', 'negocio'] as const).flatMap((space) =>
        summaryShortcutOptions(space).flatMap((id) => [summaryShortcutTitle(id, space), ...(id === 'calendario' || id === 'investir' ? [] : [summaryShortcutCaption(id, space)])]),
      ),
    ];
    for (const text of texts) expect(text, text).not.toMatch(FORBIDDEN);
    expect(T.intro).toBe('Escolha até 4 atalhos e a ordem deles no Resumo. A escolha fica só neste aparelho.');
  });
});
