import { describe, expect, it } from 'vitest';

import {
  ANALYSES_TEXT,
  DEMO_TODAY,
  MORE_DETAILS_TEXT,
  PAYABLES_SECTIONS_TEXT,
  PAYABLES_SOON_DAYS,
  createDemoRepository,
  monthOf,
  paidStartsCollapsed,
  paidTotalCents,
  splitUpcomingSoon,
  summarizeToPay,
  type Commitment,
} from '../src';

/** D-140: as propostas do estudo de design (`docs/54`) aprovadas pelo Enzo em 14/12/2026. */

const due = (dueOn: string) => ({ dueOn });

describe('A pagar: "Nos próximos 7 dias" (D-140, princípio 9)', () => {
  it('divide em vencimento até 7 dias depois de hoje e o resto do mês', () => {
    const list = [due('2026-12-14'), due('2026-12-21'), due('2026-12-22'), due('2026-12-30')];
    const split = splitUpcomingSoon(list, '2026-12-14');
    expect(PAYABLES_SOON_DAYS).toBe(7);
    expect(split?.soon.map((c) => c.dueOn)).toEqual(['2026-12-14', '2026-12-21']);
    expect(split?.rest.map((c) => c.dueOn)).toEqual(['2026-12-22', '2026-12-30']);
  });

  it('não divide quando um dos lados fica vazio (perto do fim do mês, ou nada nos próximos 7 dias)', () => {
    expect(splitUpcomingSoon([due('2026-12-26'), due('2026-12-31')], '2026-12-24')).toBeNull();
    expect(splitUpcomingSoon([due('2026-12-25'), due('2026-12-30')], '2026-12-14')).toBeNull();
    expect(splitUpcomingSoon([], '2026-12-14')).toBeNull();
  });

  it('conta em dia que não é útil, ainda no prazo, entra nos 7 dias pela data cadastrada', () => {
    // Domingo, 13/12: vence na segunda, 14/12 (D-061); em 14/12 ainda é "a vencer" e fica no primeiro degrau.
    const split = splitUpcomingSoon([due('2026-12-13'), due('2026-12-28')], '2026-12-14');
    expect(split?.soon.map((c) => c.dueOn)).toEqual(['2026-12-13']);
  });

  it('textos', () => {
    expect(PAYABLES_SECTIONS_TEXT.soon).toBe('Nos próximos 7 dias');
    expect(PAYABLES_SECTIONS_TEXT.rest('2026-12')).toBe('Até o fim de dezembro');
  });
});

describe('A pagar: "Pagas" recolhida (D-140, princípio 2)', () => {
  const paid = (amountCents: number) => ({ payment: { recordId: 'r', amountCents, paidOn: '2026-12-05', accountId: 'a' } }) as Pick<Commitment, 'payment'>;

  it('o total é o valor pago de cada conta, não o previsto', () => {
    expect(paidTotalCents([paid(250000), paid(12990)])).toBe(262990);
    expect(paidTotalCents([])).toBe(0);
    expect(PAYABLES_SECTIONS_TEXT.paidCaption(2, 262990)).toBe('2 contas · R$ 2.629,90');
    expect(PAYABLES_SECTIONS_TEXT.paidCaption(1, 250000)).toBe('1 conta · R$ 2.500,00');
  });

  it('começa recolhida só enquanto há conta em aberto no mês', () => {
    const open = { dueOn: '2026-12-20' } as Commitment;
    const done = { dueOn: '2026-12-05' } as Commitment;
    expect(paidStartsCollapsed({ items: [open], paidInMonth: [done] })).toBe(true);
    expect(paidStartsCollapsed({ items: [], paidInMonth: [done] })).toBe(false);
    expect(paidStartsCollapsed({ items: [open], paidInMonth: [] })).toBe(false);
  });

  it('na demonstração (07/10), o Aluguel pago fica recolhido e "A vencer" não divide (Internet vence em 15/10, oito dias depois)', async () => {
    const repo = await createDemoRepository();
    const ctx = (await repo.getSpace())!.personalContextId;
    const month = monthOf(DEMO_TODAY);
    const s = summarizeToPay(await repo.listCommitments(ctx, month), ctx, month, DEMO_TODAY);
    expect(paidStartsCollapsed(s)).toBe(true);
    expect(PAYABLES_SECTIONS_TEXT.paidCaption(s.paidInMonth.length, paidTotalCents(s.paidInMonth))).toBe('1 conta · R$ 2.500,00');
    expect(splitUpcomingSoon(s.upcomingInMonth, DEMO_TODAY)).toBeNull();
  });
});

describe('"Mais detalhes (opcional)" e o atalho da categoria (D-140, princípios 7 e 8)', () => {
  it('o bloco tem o mesmo nome dos investimentos e diz o que há dentro, sem a origem do dinheiro', () => {
    expect(MORE_DETAILS_TEXT.title).toBe('Mais detalhes (opcional)');
    const contents = [MORE_DETAILS_TEXT.seriesMonthly, MORE_DETAILS_TEXT.seriesAnnual, MORE_DETAILS_TEXT.goalNew, MORE_DETAILS_TEXT.goalEdit, MORE_DETAILS_TEXT.movement];
    expect(contents).toEqual(['Até quando e assinatura', 'Até quando', 'Tipo de meta e valor já guardado', 'Tipo de meta', 'Observação']);
    for (const c of contents) expect(c).not.toMatch(/banco|carteira|conta de origem|saiu de/i);
  });

  it('o cartão da categoria escolhida anota com a categoria, no pessoal e no negócio, e saiu a frase da ordem', () => {
    expect(ANALYSES_TEXT.categories.selected.add).toBe('Anotar gasto nesta categoria');
    expect(ANALYSES_TEXT.categories.selected.addBusiness).toBe('Anotar saída nesta categoria');
    expect(JSON.stringify(ANALYSES_TEXT.categories.selected)).not.toContain('Do maior para o menor valor.');
  });
});
