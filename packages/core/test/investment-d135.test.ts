import { describe, expect, it } from 'vitest';
import {
  ALLOCATION_TEXT,
  DEFAULT_INVESTMENT_MAIN_VALUE,
  DEMO_TODAY,
  EMPTY_INVESTMENT_DETAILS,
  FICHA_TOPIC_LINKS,
  INVESTMENT_SUBKINDS,
  MAIN_VALUE_TEXT,
  PORTFOLIO_EVOLUTION_TEXT,
  PRICE_BELOW_APPLIED,
  PRICE_BELOW_APPLIED_SUBKINDS,
  createDemoRepository,
  howCalculatedLines,
  investmentAllocation,
  investmentGain,
  investmentNetValue,
  isInvestmentMainValue,
  isTopicPublished,
  marksToMarket,
  monthlyReturns,
  portfolioEvolution,
  portfolioNetTotals,
  portfolioTotals,
  priceBelowApplied,
  type Investment,
  type InvestmentMovementKind,
  type InvestmentSubkind,
} from '../src';

// Pessoas, instituições e valores FICTÍCIOS.
const mv = (kind: InvestmentMovementKind, amountCents: number, occurredOn: string, investmentId = 'a') => ({
  id: `${investmentId}-${kind}-${occurredOn}-${amountCents}`,
  investmentId,
  kind,
  amountCents,
  occurredOn,
});
const inv = (p: Partial<Investment> & { id: string }): Investment => ({
  contextId: 'ctx',
  name: p.id,
  kind: 'renda_fixa',
  status: 'ativo',
  createdBy: 'p',
  version: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  depositsCents: 0,
  withdrawalsCents: 0,
  incomeCents: 0,
  valueCents: 0,
  lastValueOn: null,
  firstMovementOn: null,
  goalId: null,
  ...EMPTY_INVESTMENT_DETAILS,
  ...p,
});
const allTexts = (o: unknown): string[] =>
  typeof o === 'string' ? [o] : typeof o === 'object' && o !== null ? Object.values(o).flatMap(allTexts) : [];
/** Regras de texto: sem travessão nem meia-risca, sem a expressão vetada, sem "nós", sem recomendação, sem "imposto devido". */
const checkCopy = (t: string) => {
  expect(t, t).not.toMatch(/[–—]/);
  expect(t, t).not.toMatch(new RegExp(['faz(er|endo)?', 'sentido'].join('\\s+'), 'i'));
  expect(t, t).not.toMatch(/\b(nós|calculamos|recomendamos|recomendo|invista|aplique|melhor|pior|deveria|cuidado|aten[çc][ãa]o)\b/i);
  expect(t, t).not.toMatch(/imposto devido|nubank/i);
  expect(t, t).not.toMatch(/(?<![\p{L}])(a|da|na|à|pela)\s+Clarevo(?![\p{L}])/u);
  expect(t, t).not.toMatch(/\bo usu[áa]rio\b/i);
};

describe('D-135 item 2: quanto rendeu em cada mês, separado do que foi aporte', () => {
  // A carteira da demonstração: um CDB desde 01/06 (valores no fim de cada mês, aporte e valor em 06/10) e uma previdência desde 01/08.
  const cdb = [
    mv('aporte', 1_000_000, '2026-06-01'),
    mv('valor', 1_008_500, '2026-06-30'),
    mv('valor', 1_018_000, '2026-07-31'),
    mv('valor', 1_027_000, '2026-08-31'),
    mv('valor', 1_036_000, '2026-09-30'),
    mv('aporte', 50_000, '2026-10-06'),
    mv('valor', 1_087_500, '2026-10-06'),
  ];
  const prev = [mv('aporte', 500_000, '2026-08-01', 'b'), mv('valor', 504_000, '2026-08-31', 'b'), mv('valor', 508_000, '2026-09-30', 'b'), mv('valor', 508_000, '2026-10-06', 'b')];

  it('em cada mês, o que você aportou e quanto rendeu; a soma do que rendeu é o ganho desde o início', () => {
    const ev = portfolioEvolution([{ movements: cdb, active: true }, { movements: prev, active: true }], DEMO_TODAY, 6);
    expect(ev.map((p) => [p.month, p.monthDepositsCents, p.monthWithdrawalsCents, p.earnedCents])).toEqual([
      ['2026-06', 1_000_000, 0, 8_500],
      ['2026-07', 0, 0, 9_500],
      ['2026-08', 500_000, 0, 13_000],
      ['2026-09', 0, 0, 13_000],
      ['2026-10', 50_000, 0, 1_500],
    ]);
    // O que já existia continua igual (o valor e o aportado acumulado).
    expect(ev.map((p) => [p.valueCents, p.investedCents])).toEqual([
      [1_008_500, 1_000_000],
      [1_018_000, 1_000_000],
      [1_531_000, 1_500_000],
      [1_544_000, 1_500_000],
      [1_595_500, 1_550_000],
    ]);
    expect(ev.reduce((a, p) => a + p.earnedCents!, 0)).toBe(1_595_500 - 1_550_000);
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev[0]!)).toBe('Você aportou R$ 10.000,00. Rendeu: R$ 85,00.');
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev[1]!)).toBe('Sem aportes nem resgates. Rendeu: R$ 95,00.');
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev[4]!)).toBe('Você aportou R$ 500,00. Rendeu: R$ 15,00.');
  });

  it('um mês sem o valor nas duas pontas fica "sem atualização", e o ganho de vários meses nunca cai num mês só (a regra de monthlyReturns)', () => {
    // Valor em agosto, nenhum em setembro, de novo em outubro: setembro (sem valor no mês) e outubro (sem valor no mês anterior) ficam sem número.
    const g = [mv('aporte', 100_000, '2026-07-10'), mv('valor', 101_000, '2026-08-31'), mv('valor', 104_000, '2026-10-05')];
    const ev = portfolioEvolution([{ movements: g, active: true }], '2026-11-03', 6);
    expect(ev.map((p) => [p.month, p.earnedCents])).toEqual([
      ['2026-07', null],
      ['2026-08', null],
      ['2026-09', null],
      ['2026-10', null],
      ['2026-11', null],
    ]);
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev[2]!)).toBe('Sem aportes nem resgates. Rendeu: sem atualização.');
    // O mesmo critério da taxa do mês: onde a taxa é nula, o "rendeu" também é.
    const rates = monthlyReturns([g], '2026-11-03');
    expect(rates.map((r) => r.rate === null)).toEqual(ev.map((p) => p.earnedCents === null));
    // Com um valor em julho, agosto passa a ter número; setembro continua sem.
    const withJuly = [...g, mv('valor', 100_400, '2026-07-31')];
    const ev2 = portfolioEvolution([{ movements: withJuly, active: true }], '2026-11-03', 6);
    expect(ev2.map((p) => p.earnedCents)).toEqual([400, 600, null, null, null]);
    // Um investimento sem atualização deixa a carteira inteira sem número no mês (o valor dela não é conhecido nas duas pontas).
    const other = [mv('aporte', 50_000, '2026-08-02', 'b'), mv('valor', 50_100, '2026-08-31', 'b'), mv('valor', 50_300, '2026-09-30', 'b')];
    const both = portfolioEvolution([{ movements: withJuly, active: true }, { movements: other, active: true }], '2026-11-03', 6);
    expect(both.map((p) => [p.month, p.earnedCents])).toEqual([
      ['2026-07', 400],
      ['2026-08', 700],
      ['2026-09', null],
      ['2026-10', null],
      ['2026-11', null],
    ]);
  });

  it('cadastro com "Quanto vale hoje": o ganho de antes do cadastro não entra no mês; resgate, rendimento recebido e perda', () => {
    // Criado em 10/11 com R$ 1.000,00 aplicados desde 10/11 e R$ 1.050,00 hoje: o mês conta a partir do valor informado.
    const g = [mv('aporte', 100_000, '2026-11-10'), mv('valor', 105_000, '2026-11-10'), mv('valor', 105_400, '2026-11-20')];
    const ev = portfolioEvolution([{ movements: g, active: true }], '2026-11-20', 6);
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ monthDepositsCents: 100_000, earnedCents: 400 });
    // Resgate e rendimento recebido no mês: rendeu = valor final − inicial + resgatado + rendimentos − aportado.
    const h = [
      mv('aporte', 200_000, '2026-09-01'),
      mv('valor', 201_000, '2026-09-30'),
      mv('resgate', 30_000, '2026-10-10'),
      mv('rendimento', 1_200, '2026-10-15'),
      mv('aporte', 5_000, '2026-10-20'),
      mv('valor', 175_000, '2026-10-31'),
      mv('valor', 174_000, '2026-11-15'),
    ];
    const ev2 = portfolioEvolution([{ movements: h, active: true }], '2026-11-15', 6);
    expect(ev2.map((p) => [p.month, p.monthDepositsCents, p.monthWithdrawalsCents, p.earnedCents])).toEqual([
      ['2026-09', 200_000, 0, 1_000],
      ['2026-10', 5_000, 30_000, 175_000 - 201_000 + 30_000 + 1_200 - 5_000],
      ['2026-11', 0, 0, -1_000],
    ]);
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev2[1]!)).toBe('Você aportou R$ 50,00 e resgatou R$ 300,00. Rendeu: R$ 2,00.');
    // Perda: as mesmas palavras do card azul ("Perda: R$ ..."), sem sinal de menos e sem cor.
    expect(PORTFOLIO_EVOLUTION_TEXT.month(ev2[2]!)).toBe('Sem aportes nem resgates. Perda: R$ 10,00.');
    expect(PORTFOLIO_EVOLUTION_TEXT.month({ monthDepositsCents: 0, monthWithdrawalsCents: 9_000, earnedCents: 0 })).toBe('Você resgatou R$ 90,00. Rendeu: R$ 0,00.');
  });

  it('um encerrado conta até o mês do último movimento; quem ainda não começou fica fora do mês', () => {
    const closed = [mv('aporte', 100_000, '2026-06-01'), mv('valor', 100_500, '2026-08-31'), mv('resgate', 100_900, '2026-09-10'), mv('valor', 0, '2026-09-10')];
    const later = [mv('aporte', 20_000, '2026-09-15', 'b'), mv('valor', 20_100, '2026-09-30', 'b'), mv('valor', 20_250, '2026-10-31', 'b')];
    const ev = portfolioEvolution([{ movements: closed, active: false }, { movements: later, active: true }], '2026-10-31', 6);
    const sep = ev.find((p) => p.month === '2026-09')!;
    expect(sep).toMatchObject({ monthDepositsCents: 20_000, monthWithdrawalsCents: 100_900, earnedCents: 400 + 100 });
    expect(ev.find((p) => p.month === '2026-10')).toMatchObject({ monthDepositsCents: 0, monthWithdrawalsCents: 0, earnedCents: 150 });
    // Em agosto, "later" ainda não existia: o mês só tem o encerrado (sem valor em julho, sem número).
    expect(ev.find((p) => p.month === '2026-08')).toMatchObject({ monthDepositsCents: 0, earnedCents: null });
  });

  it('textos: "pelos valores que você anotou", sem cor nem julgamento', () => {
    expect(PORTFOLIO_EVOLUTION_TEXT.monthNote).toContain('pelos valores que você anotou');
    expect(PORTFOLIO_EVOLUTION_TEXT.monthNote).toContain('"sem atualização"');
    for (const t of allTexts(PORTFOLIO_EVOLUTION_TEXT)) checkCopy(t);
  });
});

describe('D-135 item 3: o ganho de cada grupo na divisão', () => {
  const items = [
    inv({ id: 'cdb', valueCents: 1_087_500, depositsCents: 1_050_000, subkind: 'cdb', institution: 'Banco Azul', indexKind: 'cdi' }),
    inv({ id: 'lci', valueCents: 300_000, depositsCents: 290_000, withdrawalsCents: 5_000, subkind: 'lci', institution: 'Banco Azul', indexKind: 'cdi' }),
    inv({ id: 'acoes', kind: 'acoes', valueCents: 400_000, depositsCents: 500_000, incomeCents: 3_000 }),
    inv({ id: 'zero', valueCents: 0, depositsCents: 10_000, withdrawalsCents: 10_200 }),
    inv({ id: 'fim', status: 'encerrado', valueCents: 0, depositsCents: 99_000, withdrawalsCents: 120_000 }),
  ];

  it('a soma de investmentGain de cada fatia, em todas as dimensões; a ordem continua pelo valor, nunca pelo ganho', () => {
    const byKind = investmentAllocation(items, 'kind', '2026-11-20');
    expect(byKind.map((s) => [s.key, s.cents, s.gainCents])).toEqual([
      ['renda_fixa', 1_387_500, 37_500 + 15_000],
      ['acoes', 400_000, -97_000],
    ]);
    // Ações perdem e ficam em segundo pelo valor; se a ordem fosse pelo ganho, nada mudaria aqui: confere com um grupo de ganho maior e valor menor.
    const twist = [...items, inv({ id: 'fii', kind: 'fundos', subkind: 'fii', valueCents: 200_000, depositsCents: 100_000 })];
    expect(investmentAllocation(twist, 'kind', '2026-11-20').map((s) => s.key)).toEqual(['renda_fixa', 'acoes', 'fundos']);
    for (const dim of ['kind', 'subkind', 'institution', 'liquidity', 'index', 'guarantee'] as const) {
      const slices = investmentAllocation(twist, dim, '2026-11-20');
      const counted = twist.filter((i) => i.status === 'ativo' && i.valueCents > 0);
      expect(slices.reduce((a, s) => a + s.gainCents, 0), dim).toBe(counted.reduce((a, i) => a + investmentGain(i), 0));
      const withInfo = slices.filter((s) => s.key !== 'sem_informacao');
      expect(withInfo.map((s) => s.cents), dim).toEqual([...withInfo.map((s) => s.cents)].sort((a, b) => b - a));
    }
    expect(ALLOCATION_TEXT.gain(byKind[0]!)).toBe('Ganho: R$ 525,00');
    expect(ALLOCATION_TEXT.gain(byKind[1]!)).toBe('Perda: R$ 970,00');
    for (const t of allTexts(ALLOCATION_TEXT)) checkCopy(t);
    expect(ALLOCATION_TEXT.note).toContain('O Clarevo não indica como dividir.');
  });
});

describe('D-135 item 4: o valor pelo preço publicado abaixo do aplicado', () => {
  const title = (subkind: InvestmentSubkind, p: Partial<Investment> = {}) =>
    inv({ id: subkind, kind: 'titulos_publicos', subkind, maturityOn: '2029-05-15', depositsCents: 400_000, quantityMicro: 1_000_000, ...p });

  it('só nos títulos sem pagamento no caminho (Selic, Prefixado e IPCA+), antes do vencimento e abaixo de aportes menos resgates', () => {
    expect(PRICE_BELOW_APPLIED_SUBKINDS).toEqual(['tesouro_selic', 'tesouro_prefixado', 'tesouro_ipca']);
    for (const s of ['tesouro_selic', 'tesouro_prefixado', 'tesouro_ipca'] as const) expect(priceBelowApplied(title(s), 398_295, '2026-10-07'), s).toBe(true);
    // Juros semestrais, RendA+ e Educa+: o valor também cai pelos pagamentos já feitos; o Reserva não tem preço publicado.
    for (const s of ['tesouro_prefixado_juros', 'tesouro_ipca_juros', 'tesouro_renda', 'tesouro_educa', 'tesouro_reserva'] as const) expect(priceBelowApplied(title(s), 1, '2026-10-07'), s).toBe(false);
    // Os outros tipos nunca.
    for (const s of INVESTMENT_SUBKINDS.filter((x) => !x.startsWith('tesouro_'))) expect(priceBelowApplied(title(s), 1, '2026-10-07'), s).toBe(false);
    expect(priceBelowApplied(title('tesouro_ipca', { subkind: null }), 1, '2026-10-07')).toBe(false);
    // Igual ou acima do aplicado, sem nada aplicado, já vencido ou sem vencimento: sem a frase.
    expect(priceBelowApplied(title('tesouro_ipca'), 400_000, '2026-10-07')).toBe(false);
    expect(priceBelowApplied(title('tesouro_ipca'), 400_001, '2026-10-07')).toBe(false);
    expect(priceBelowApplied(title('tesouro_ipca', { depositsCents: 0 }), 0, '2026-10-07')).toBe(false);
    expect(priceBelowApplied(title('tesouro_ipca'), 398_295, '2029-05-15')).toBe(false);
    expect(priceBelowApplied(title('tesouro_ipca', { maturityOn: null }), 398_295, '2026-10-07')).toBe(false);
    // O aplicado é aportes menos resgates.
    expect(priceBelowApplied(title('tesouro_ipca', { withdrawalsCents: 10_000 }), 385_000, '2026-10-07')).toBe(true);
    expect(priceBelowApplied(title('tesouro_ipca', { withdrawalsCents: 10_000 }), 395_000, '2026-10-07')).toBe(false);
  });

  it('a frase aprovada, neutra, com o tema de marcação a mercado', () => {
    expect(PRICE_BELOW_APPLIED.text).toBe(
      'Antes do vencimento, o título vale o preço do dia, que sobe e desce. Por isso o valor pode ficar abaixo do que você aplicou. No vencimento, vale a taxa contratada.',
    );
    expect(PRICE_BELOW_APPLIED.slug).toBe('marcacao-a-mercado');
    expect(isTopicPublished(PRICE_BELOW_APPLIED.slug)).toBe(true);
    checkCopy(PRICE_BELOW_APPLIED.text);
    checkCopy(PRICE_BELOW_APPLIED.link);
    // Nas telas de Investir, "tesouro" só entra nos nomes oficiais (e2e-web.js, INVEST_NAMES).
    expect(PRICE_BELOW_APPLIED.text).not.toMatch(/tesouro/i);
  });
});

describe('D-135 item 6: a ficha leva aos cinco temas curtos (D-105)', () => {
  it('cada tema publicado, cada texto pelas regras', () => {
    expect(Object.values(FICHA_TOPIC_LINKS).map((l) => l.slug).sort()).toEqual(['come-cotas', 'iof-resgate', 'ipca-mais', 'ir-regressivo', 'marcacao-a-mercado']);
    for (const l of Object.values(FICHA_TOPIC_LINKS)) {
      expect(isTopicPublished(l.slug), l.slug).toBe(true);
      for (const t of allTexts(l)) {
        checkCopy(t);
        expect(t).not.toMatch(/tesouro|\bcdb\b|\blci\b|\blca\b/i);
        expect(t).not.toMatch(/R\$\s?\d/);
      }
    }
  });

  it('marcação a mercado: títulos públicos (menos o Reserva) e os títulos de renda fixa prefixados ou IPCA+', () => {
    const t = (p: Partial<Investment>) => marksToMarket({ kind: 'renda_fixa', subkind: null, indexKind: null, ...p });
    expect(t({ kind: 'titulos_publicos', subkind: 'tesouro_selic' })).toBe(true);
    expect(t({ kind: 'titulos_publicos', subkind: 'tesouro_ipca_juros' })).toBe(true);
    expect(t({ kind: 'titulos_publicos', subkind: 'tesouro_renda' })).toBe(true);
    expect(t({ kind: 'titulos_publicos', subkind: null })).toBe(true);
    expect(t({ kind: 'titulos_publicos', subkind: 'tesouro_reserva' })).toBe(false);
    expect(t({ subkind: 'cdb', indexKind: 'prefixado' })).toBe(true);
    expect(t({ subkind: 'debenture', indexKind: 'ipca' })).toBe(true);
    expect(t({ subkind: 'cdb', indexKind: 'cdi' })).toBe(false);
    expect(t({ subkind: 'poupanca', indexKind: 'prefixado' })).toBe(false);
    expect(t({ kind: 'fundos', subkind: 'fundo_renda_fixa', indexKind: 'ipca' })).toBe(false);
  });
});

describe('D-135 item 12: o número principal "Como no extrato" ou "Líquido estimado"', () => {
  it('a escolha: "Como no extrato" por padrão; valores desconhecidos não valem', () => {
    expect(DEFAULT_INVESTMENT_MAIN_VALUE).toBe('extrato');
    expect(isInvestmentMainValue('liquido')).toBe(true);
    expect(isInvestmentMainValue('extrato')).toBe(true);
    for (const bad of [undefined, null, '', 'bruto', 1, ['liquido']]) expect(isInvestmentMainValue(bad), String(bad)).toBe(false);
  });

  it('na demonstração: o CDB entra pelo líquido estimado no vencimento (o mesmo número do detalhe), e a previdência pelo extrato', async () => {
    const repo = await createDemoRepository();
    const ctx = (await repo.getSpace())!.personalContextId;
    const list = await repo.listInvestments(ctx);
    const movements = await repo.listContextInvestmentMovements(ctx);
    const n = portfolioNetTotals(list, movements, DEMO_TODAY);
    const t = portfolioTotals(list);
    // O detalhe do CDB diz "Cerca de R$ 10.809,08 líquidos." (IR e IOF estimados de R$ 65,92).
    expect(n).toMatchObject({ netCents: 1_080_908 + 508_000, taxCents: 6_592, estimatedCount: 1, statementCount: 1, anyAtMaturity: true });
    expect(n.gainCents).toBe(t.gainCents - n.taxCents);
    const cdb = list.find((i) => i.subkind === 'cdb')!;
    expect(n.byId.get(cdb.id)).toEqual({ netCents: 1_080_908, taxCents: 6_592, atMaturity: true });
    expect(MAIN_VALUE_TEXT.netTotal(n.netCents)).toBe('Líquido estimado: R$ 15.889,08');
    expect(MAIN_VALUE_TEXT.statement(t.valueCents)).toBe('No extrato: R$ 15.955,00');
    expect(MAIN_VALUE_TEXT.statementCount(n.statementCount)).toBe('1 investimento entra pelo valor do extrato.');
    expect(MAIN_VALUE_TEXT.gain(n.gainCents)).toBe('Ganho líquido estimado: R$ 389,08');
    expect(MAIN_VALUE_TEXT.basis(n)).toBe('Líquido estimado, se resgatasse hoje. Nos que só podem ser resgatados no vencimento, a estimativa é para o vencimento.');
    expect(MAIN_VALUE_TEXT.rowNet(n.byId.get(cdb.id)!, cdb.valueCents)).toBe('Líquido estimado no vencimento. No extrato: R$ 10.875,00.');
  });

  it('só a tabela regressiva e os isentos têm o líquido; os outros, os encerrados e o resgate no vencimento sem data entram pelo extrato', () => {
    const today = '2026-11-20';
    const moves = (id: string) => [mv('aporte', 100_000, '2026-01-05', id), mv('aporte', 20_000, '2026-11-10', id), mv('valor', 130_000, today, id)];
    const base = { valueCents: 130_000, depositsCents: 120_000, liquidity: 'diaria' as const };
    const items = [
      inv({ id: 'cdb', subkind: 'cdb', ...base }),
      inv({ id: 'lci', subkind: 'lci', ...base }),
      inv({ id: 'poup', subkind: 'poupanca', ...base }),
      inv({ id: 'fundo', kind: 'fundos', subkind: 'fundo_renda_fixa', ...base }),
      inv({ id: 'acao', kind: 'acoes', subkind: 'acao', ...base }),
      inv({ id: 'fii', kind: 'fundos', subkind: 'fii', ...base }),
      inv({ id: 'vgbl', kind: 'previdencia', subkind: 'vgbl', ...base }),
      inv({ id: 'outro', kind: 'outro', ...base }),
      inv({ id: 'semdata', subkind: 'cdb', ...base, liquidity: 'no_vencimento', maturityOn: null }),
      inv({ id: 'fim', subkind: 'cdb', status: 'encerrado', ...base }),
    ];
    const all = items.flatMap((i) => moves(i.id));
    const of = (id: string) => investmentNetValue(items.find((i) => i.id === id)!, moves(id), today);
    // CDB: IOF no aporte de 10 dias e IR pela tabela regressiva; LCI: só o IOF; poupança: nada.
    const cdb = of('cdb')!;
    expect(cdb.atMaturity).toBe(false);
    expect(cdb.taxCents).toBeGreaterThan(of('lci')!.taxCents);
    expect(of('lci')!.taxCents).toBeGreaterThan(0);
    expect(of('poup')).toEqual({ netCents: 130_000, taxCents: 0, atMaturity: false });
    for (const id of ['fundo', 'acao', 'fii', 'vgbl', 'outro', 'semdata', 'fim']) expect(of(id), id).toBeNull();
    const n = portfolioNetTotals(items, all, today);
    expect(n.estimatedCount).toBe(3);
    expect(n.statementCount).toBe(6);
    expect(n.anyAtMaturity).toBe(false);
    expect(n.netCents).toBe(9 * 130_000 - n.taxCents);
    expect(MAIN_VALUE_TEXT.statementCount(6)).toBe('6 investimentos entram pelo valor do extrato.');
    expect(MAIN_VALUE_TEXT.basis(n)).toBe('Líquido estimado, se resgatasse hoje.');
    // Sem rendimento, o líquido é o próprio valor (nada a estimar); uma perda continua perda, sem imposto.
    const loss = inv({ id: 'perda', subkind: 'cdb', valueCents: 90_000, depositsCents: 100_000, liquidity: 'diaria' });
    expect(investmentNetValue(loss, [mv('aporte', 100_000, '2026-01-05', 'perda'), mv('valor', 90_000, today, 'perda')], today)).toEqual({ netCents: 90_000, taxCents: 0, atMaturity: false });
    expect(MAIN_VALUE_TEXT.gain(-1_200)).toBe('Perda líquida estimada: R$ 12,00');
  });

  it('"Como a conta é feita": sem escolha, as linhas de antes; com ela, a explicação da escolha e, no líquido, o líquido e o ganho estimados', () => {
    const t = { valueCents: 1_595_500, depositsCents: 1_550_000, withdrawalsCents: 0, incomeCents: 0, gainCents: 45_500 };
    const before = howCalculatedLines(t);
    expect(howCalculatedLines(t, { mode: 'extrato', net: null }).map((l) => l.title)).toEqual([...before.map((l) => l.title), 'Como no extrato ou líquido estimado']);
    const net = { netCents: 1_588_908, taxCents: 6_592, gainCents: 38_908, estimatedCount: 1, statementCount: 1, anyAtMaturity: true, byId: new Map() };
    const lines = howCalculatedLines(t, { mode: 'liquido', net });
    expect(lines.map((l) => l.title)).toEqual([
      'Líquido estimado: R$ 15.889,08',
      'No extrato: R$ 15.955,00',
      'Aportado: R$ 15.500,00',
      'Ganho líquido estimado: R$ 389,08',
      '+2,51% sobre o investido, líquido estimado',
      'De quando é cada valor',
      'Desempenho',
      'Como no extrato ou líquido estimado',
    ]);
    expect(lines[0]!.text).toBe(
      'O valor de hoje de cada investimento, menos o IR e o IOF estimados, se resgatasse hoje: R$ 65,92 no total. Nos que só podem ser resgatados no vencimento, a estimativa é para o vencimento, como no detalhe de cada um. 1 investimento entra pelo valor do extrato: o Clarevo só estima o imposto da tabela regressiva e dos isentos, não o de fundos com come-cotas, ações, FII, previdência e outros. É uma estimativa pela regra em vigor, não o valor do resgate.',
    );
    expect(lines[3]!.text).toBe('O líquido estimado, mais o resgatado e os rendimentos recebidos, menos o aportado: R$ 15.889,08 + R$ 0,00 + R$ 0,00 − R$ 15.500,00. Resultado: ganho de R$ 389,08, estimado.');
    // Sem o líquido calculado (os movimentos não vieram), as linhas do extrato.
    expect(howCalculatedLines(t, { mode: 'liquido', net: null })[0]!.title).toBe('Valor de hoje: R$ 15.955,00');
    for (const l of lines) {
      checkCopy(l.title);
      checkCopy(l.text);
    }
    for (const x of allTexts(MAIN_VALUE_TEXT)) checkCopy(x);
    for (const x of [MAIN_VALUE_TEXT.howNet(net), MAIN_VALUE_TEXT.rowNet({ atMaturity: false }, 100), MAIN_VALUE_TEXT.onInvested(0.01)]) checkCopy(x);
    // Toda estimativa diz "estimado" ou "estimativa".
    for (const x of [MAIN_VALUE_TEXT.netTotal(1), MAIN_VALUE_TEXT.gain(1), MAIN_VALUE_TEXT.gain(-1), MAIN_VALUE_TEXT.onInvested(0.01), MAIN_VALUE_TEXT.rowNet({ atMaturity: true }, 1), MAIN_VALUE_TEXT.badge])
      expect(x, x).toMatch(/estimad[oa]|estimativa/i);
  });
});
