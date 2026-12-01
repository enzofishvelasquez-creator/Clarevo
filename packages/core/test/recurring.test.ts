import { describe, expect, it } from 'vitest';
import {
  RECURRING_ASK_TEXT,
  RECURRING_DISMISS_KEEP,
  hasSimilarSeries,
  importSuggestions,
  isRecurringDismissKey,
  recurringDismissKey,
  recurringKey,
  rememberRecurringDismiss,
  repeatsMonthly,
  similarRecurringKey,
  typedRecurringMonths,
  typedRecurringSuggestion,
  type FinancialRecord,
} from '../src';

/** "Parece que se repete" (D-135, item 9): a regra única do gasto que se repete. Registros fictícios. */
type Rec = Pick<FinancialRecord, 'id' | 'contextId' | 'kind' | 'amountCents' | 'occurredOn' | 'description' | 'category' | 'commitmentId' | 'invoice' | 'pairedRecordId'>;
let seq = 0;
const rec = (occurredOn: string, description: string, amountCents: number, extra: Partial<Rec> = {}): Rec => ({
  id: `r${++seq}`,
  contextId: 'ctx-pessoal',
  kind: 'despesa',
  amountCents,
  occurredOn,
  description,
  category: null,
  commitmentId: null,
  invoice: null,
  pairedRecordId: null,
  ...extra,
});
const NONE = { seriesDescriptions: [], dismissed: [] };

describe('a regra (a mesma da importação)', () => {
  it('2 meses ou mais, uma vez só em cada mês, com o maior até 30% acima do menor', () => {
    expect(repeatsMonthly([{ date: '2026-09-12', amountCents: 12_500 }, { date: '2026-10-06', amountCents: 14_000 }])).toEqual({ months: 2 });
    expect(repeatsMonthly([{ date: '2026-09-12', amountCents: 10_000 }, { date: '2026-10-06', amountCents: 13_000 }])).toEqual({ months: 2 });
    expect(repeatsMonthly([{ date: '2026-09-12', amountCents: 10_000 }, { date: '2026-10-06', amountCents: 13_001 }])).toBeNull();
    // Duas vezes no mesmo mês não é "todo mês".
    expect(repeatsMonthly([{ date: '2026-10-01', amountCents: 9_900 }, { date: '2026-10-20', amountCents: 9_900 }])).toBeNull();
    expect(repeatsMonthly([])).toBeNull();
    expect(repeatsMonthly([{ date: '2026-08-05', amountCents: 9_900 }, { date: '2026-09-05', amountCents: 9_900 }, { date: '2026-10-05', amountCents: 9_900 }])).toEqual({ months: 3 });
    // Duas vezes num dos meses contados: gasto do dia a dia, não conta do mês (mesmo com 2 meses e valores parecidos).
    expect(repeatsMonthly([{ date: '2026-09-05', amountCents: 9_900 }, { date: '2026-10-05', amountCents: 9_900 }, { date: '2026-10-25', amountCents: 9_900 }])).toBeNull();
  });

  it('o mercado de 3 vezes por mês não vira sugestão; a conta de uma vez por mês, sim (importação e gasto anotado)', () => {
    const market = ['2026-09-03', '2026-09-14', '2026-09-26', '2026-10-02', '2026-10-13', '2026-10-24'].map((date, i) => ({
      date,
      description: 'Mercado',
      amountCents: 30_000 + i * 1_000,
      kind: 'despesa' as const,
      category: 'Mercado',
    }));
    const health = ['2026-09-10', '2026-10-10'].map((date) => ({ date, description: 'Plano de saúde', amountCents: 45_000, kind: 'despesa' as const, category: 'Saúde' }));
    const lines = [...market, ...health];
    expect(importSuggestions(lines, { seriesDescriptions: [], budgetCategories: [] }).recurring.map((s) => s.description)).toEqual(['Plano de saúde']);
    const records = lines.map((l) => rec(l.date, l.description, l.amountCents));
    const marketSaved = records.find((r) => r.occurredOn === '2026-10-24')!;
    const healthSaved = records.find((r) => r.occurredOn === '2026-10-10')!;
    expect(typedRecurringSuggestion(marketSaved, records, NONE)).toBeNull();
    expect(typedRecurringSuggestion(healthSaved, records, NONE)).toEqual({ key: 'plano saude', months: 2 });
  });

  it('a descrição parecida de um gasto fixo: iguais ou uma contida na outra, pela chave', () => {
    expect(similarRecurringKey('aluguel', 'aluguel do apartamento')).toBe(true);
    expect(similarRecurringKey('', 'aluguel')).toBe(false);
    expect(hasSimilarSeries(recurringKey('Aluguel do apartamento'), ['Aluguel'])).toBe(true);
    expect(hasSimilarSeries(recurringKey('PAG BOLETO ENEL 0912'), ['Enel'])).toBe(true);
    expect(hasSimilarSeries(recurringKey('Mercado'), ['Aluguel', 'Luz'])).toBe(false);
  });

  it('a importação usa a mesma regra: a sugestão do arquivo e a do gasto anotado combinam', () => {
    const lines = [
      { date: '2026-09-12', description: 'Escola', amountCents: 125_000, kind: 'despesa' as const, category: 'Educação' },
      { date: '2026-10-06', description: 'Escola', amountCents: 140_000, kind: 'despesa' as const, category: 'Educação' },
      { date: '2026-09-05', description: 'Academia', amountCents: 9_900, kind: 'despesa' as const, category: null },
      { date: '2026-10-05', description: 'Academia', amountCents: 19_900, kind: 'despesa' as const, category: null },
      { date: '2026-09-08', description: 'Padaria', amountCents: 2_000, kind: 'despesa' as const, category: 'Mercado' },
      { date: '2026-10-08', description: 'Padaria', amountCents: 2_100, kind: 'despesa' as const, category: 'Mercado' },
      { date: '2026-10-20', description: 'Padaria', amountCents: 1_900, kind: 'despesa' as const, category: 'Mercado' },
    ];
    const fromImport = importSuggestions(lines, { seriesDescriptions: [], budgetCategories: [] }).recurring.map((s) => s.description);
    const records = lines.map((l) => rec(l.date, l.description, l.amountCents));
    const typed = records.filter((r) => typedRecurringSuggestion(r, records, NONE) !== null).map((r) => r.description);
    expect(fromImport).toEqual(['Escola']);
    expect([...new Set(typed)]).toEqual(fromImport);
  });
});

describe('depois de salvar um gasto anotado à mão', () => {
  it('a mesma chave em 2 meses dos últimos 3, uma vez por mês, com valores parecidos, vira a sugestão', () => {
    const history = [rec('2026-08-10', 'Plano de saúde', 45_000), rec('2026-09-10', 'Plano de saúde', 47_000)];
    const saved = rec('2026-10-07', 'plano de saude', 48_000);
    expect(typedRecurringSuggestion(saved, [...history, saved], NONE)).toEqual({ key: 'plano saude', months: 3 });
    // O próprio gasto conta mesmo se a leitura do mês ainda não o trouxe.
    expect(typedRecurringSuggestion(saved, history, NONE)).toEqual({ key: 'plano saude', months: 3 });
    // Os números e o meio de pagamento não mudam a chave.
    expect(typedRecurringSuggestion(rec('2026-10-07', 'Pix enviado Plano de Saúde 0710', 48_000), history, NONE)).toEqual({ key: 'plano saude', months: 3 });
  });

  it('o gasto que já apareceu no mesmo mês não vira sugestão: o Mercado da demonstração (setembro uma vez, outubro duas)', () => {
    const history = [rec('2026-09-12', 'Mercado', 125_000), rec('2026-10-06', 'Mercado', 140_000)];
    expect(typedRecurringSuggestion(rec('2026-10-07', 'mercado', 130_000), history, NONE)).toBeNull();
    // Um segundo gasto igual no mesmo mês também tira a sugestão de uma conta de todo mês.
    const bill = [rec('2026-09-10', 'Plano de saúde', 45_000), rec('2026-10-01', 'Plano de saúde', 45_000)];
    expect(typedRecurringSuggestion(rec('2026-10-10', 'Plano de saúde', 45_000), bill, NONE)).toBeNull();
  });

  it('o mês dele e os 2 anteriores: o que veio antes disso não conta', () => {
    expect(typedRecurringMonths('2026-10-07')).toEqual(['2026-08', '2026-09', '2026-10']);
    expect(typedRecurringMonths('2026-01-31')).toEqual(['2025-11', '2025-12', '2026-01']);
    const old = [rec('2026-07-10', 'Academia', 9_900)];
    expect(typedRecurringSuggestion(rec('2026-10-10', 'Academia', 9_900), old, NONE)).toBeNull();
    expect(typedRecurringSuggestion(rec('2026-10-10', 'Academia', 9_900), [rec('2026-08-10', 'Academia', 9_900)], NONE)).toEqual({ key: 'academia', months: 2 });
  });

  it('um mês só, valores diferentes demais, ou outro espaço: nada', () => {
    expect(typedRecurringSuggestion(rec('2026-10-07', 'Café', 800), [rec('2026-10-02', 'Café', 800)], NONE)).toBeNull();
    expect(typedRecurringSuggestion(rec('2026-10-07', 'Mercado', 5_230), [rec('2026-09-12', 'Mercado', 125_000)], NONE)).toBeNull();
    const elsewhere = [rec('2026-09-12', 'Mercado', 125_000, { contextId: 'ctx-familia' })];
    expect(typedRecurringSuggestion(rec('2026-10-07', 'Mercado', 130_000), elsewhere, NONE)).toBeNull();
  });

  it('o que não é gasto comum fica de fora: recebimento, pagamento de conta, de fatura e retirada do negócio', () => {
    const history = [rec('2026-09-01', 'Salário', 600_000, { kind: 'receita' })];
    expect(typedRecurringSuggestion(rec('2026-10-01', 'Salário', 600_000, { kind: 'receita' }), history, NONE)).toBeNull();
    const paid = [rec('2026-09-15', 'Internet', 15_000)];
    expect(typedRecurringSuggestion(rec('2026-10-15', 'Internet', 15_000, { commitmentId: 'conta-1' }), paid, NONE)).toBeNull();
    const invoice = { cardId: 'cartao-1', month: '2026-10' } as Rec['invoice'];
    expect(typedRecurringSuggestion(rec('2026-10-10', 'Fatura do cartão', 55_000, { invoice }), [rec('2026-09-10', 'Fatura do cartão', 50_000, { invoice })], NONE)).toBeNull();
    // Um pagamento de fatura no histórico não conta como ocorrência.
    expect(typedRecurringSuggestion(rec('2026-10-10', 'Fatura do cartão', 55_000), [rec('2026-09-10', 'Fatura do cartão', 50_000, { invoice })], NONE)).toBeNull();
    const withdrawal = [rec('2026-09-30', 'Retirada', 100_000, { pairedRecordId: 'p1' })];
    expect(typedRecurringSuggestion(rec('2026-10-30', 'Retirada', 100_000, { pairedRecordId: 'p2' }), withdrawal, NONE)).toBeNull();
    expect(typedRecurringSuggestion(rec('2026-10-30', 'Retirada', 100_000, { category: 'Retirada para o Pessoal' }), [rec('2026-09-30', 'Retirada', 100_000, { category: 'Retirada para o Pessoal' })], NONE)).toBeNull();
  });

  it('gasto fixo com descrição parecida no espaço ou "Não sugerir de novo": nada', () => {
    const history = [rec('2026-09-05', 'Aluguel', 250_000)];
    expect(typedRecurringSuggestion(rec('2026-10-05', 'Aluguel', 250_000), history, { seriesDescriptions: ['Aluguel do apartamento'], dismissed: [] })).toBeNull();
    const gym = [rec('2026-09-05', 'Academia', 9_900)];
    const saved = rec('2026-10-05', 'Academia', 9_900);
    expect(typedRecurringSuggestion(saved, gym, NONE)).not.toBeNull();
    const dismissed = [recurringDismissKey('ctx-pessoal', 'academia')];
    expect(typedRecurringSuggestion(saved, gym, { seriesDescriptions: [], dismissed })).toBeNull();
    // A dispensa é do espaço: na Família, a mesma descrição volta a ser sugerida.
    const family = (r: Rec) => ({ ...r, contextId: 'ctx-familia' });
    expect(typedRecurringSuggestion(family(saved), gym.map(family), { seriesDescriptions: [], dismissed })).not.toBeNull();
  });

  it('a descrição sem chave (só números ou letras soltas) não vira sugestão', () => {
    expect(recurringKey('123 4')).toBe('');
    expect(typedRecurringSuggestion(rec('2026-10-05', '123', 9_900), [rec('2026-09-05', '123', 9_900)], NONE)).toBeNull();
  });
});

describe('"Não sugerir de novo", guardado no aparelho', () => {
  it('a chave é o espaço e a chave da descrição, sem repetir, até 200 (as mais novas)', () => {
    const key = recurringDismissKey('7c3b2a10-0000-4000-8000-000000000001', 'mercado');
    expect(key).toBe('7c3b2a10-0000-4000-8000-000000000001|mercado');
    expect(isRecurringDismissKey(key)).toBe(true);
    expect(isRecurringDismissKey('ctx|plano de saude')).toBe(true);
    for (const bad of ['', 'mercado', 'ctx|', 'ctx|Mercado', 'ctx|mercado 12', 'a b|mercado', 42, null]) expect(isRecurringDismissKey(bad), String(bad)).toBe(false);
    expect(rememberRecurringDismiss(['a|mercado'], 'a|mercado')).toEqual(['a|mercado']);
    const many = Array.from({ length: RECURRING_DISMISS_KEEP }, (_, i) => `a|k${i}`);
    const next = rememberRecurringDismiss(many, 'a|novo');
    expect(next).toHaveLength(RECURRING_DISMISS_KEEP);
    expect(next.at(-1)).toBe('a|novo');
  });

  it('textos', () => {
    expect(RECURRING_ASK_TEXT.body).toBe('Parece que se repete todo mês. Quer anotar como gasto fixo?');
    expect(RECURRING_ASK_TEXT.accept).toBe('Anotar como gasto fixo');
    expect(RECURRING_ASK_TEXT.dismiss).toBe('Não sugerir de novo');
    expect(RECURRING_ASK_TEXT.basis('Plano de saúde', 2)).toBe('Plano de saúde aparece uma vez por mês, em 2 meses, com valores parecidos. Como gasto fixo, cada mês vira uma conta a pagar.');
    for (const text of [RECURRING_ASK_TEXT.body, RECURRING_ASK_TEXT.basis('Mercado', 3), RECURRING_ASK_TEXT.acceptA11y('Mercado'), RECURRING_ASK_TEXT.dismissA11y('Mercado')]) {
      expect(text).not.toMatch(/[–—]|fazer sentido/);
    }
  });
});
