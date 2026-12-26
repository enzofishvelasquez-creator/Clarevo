import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLANK_MONTH_TEXT, GOALS_TEXT, RETURN_TEXT, SEU_MES_TEXT, emptyMonthCaption, toPayZeroText } from '../src';
import type { Commitment, IsoMonth } from '../src';

/** Jeito de falar (25/12/2026, primeira leva da brasilidade, `docs/57_JEITO_DE_FALAR.md`): as frases trocadas e as que não mudam. */
const read = (path: string): string => readFileSync(join(__dirname, '..', '..', '..', path), 'utf8');

describe('jeito de falar (docs/57)', () => {
  it('o selo da meta com o guardado igual ou maior que o alvo é "Meta batida", na aba e na meta', () => {
    expect(GOALS_TEXT.reachedBadge).toBe('Meta batida');
    expect(GOALS_TEXT.detail.reachedBadge).toBe('Meta batida');
  });

  it('concluir continua "Meta concluída.": a pessoa pode concluir sem ter chegado ao alvo', () => {
    expect(GOALS_TEXT.detail.concluded).toBe('Meta concluída.');
    expect(GOALS_TEXT.detail.conclude).toBe('Concluir meta');
  });

  it('mês sem anotação: "ainda está em branco" no mês em andamento e "ficou em branco" no que passou, com o mês no começo da frase', () => {
    expect(BLANK_MONTH_TEXT.current('2026-10')).toBe('Outubro ainda está em branco');
    expect(BLANK_MONTH_TEXT.past('2026-09')).toBe('Setembro ficou em branco');
    expect(BLANK_MONTH_TEXT.past('2026-03')).toBe('Março ficou em branco');
    expect(SEU_MES_TEXT.entered.nothingYet('2026-10')).toBe('Outubro ainda está em branco.');
    expect(SEU_MES_TEXT.entered.nothingNoted('2026-09')).toBe('Setembro ficou em branco.');
    expect(SEU_MES_TEXT.empty.titleCurrent('2026-10')).toBe('Outubro ainda está em branco');
    expect(SEU_MES_TEXT.empty.titlePast('2026-09')).toBe('Setembro ficou em branco');
    expect(RETURN_TEXT.nothingNoted('2026-06')).toBe('Junho ficou em branco.');
  });

  it('a frase que protege continua ao lado do mês em branco que já passou', () => {
    expect(SEU_MES_TEXT.empty.bodyPast).toBe('Mês sem anotação não quer dizer mês sem gastos: aqui aparece só o que está registrado no Clarevo.');
  });

  it('no Resumo, "Tudo pago por aqui" só quando havia conta do mês (ou de antes) e todas foram pagas', () => {
    const paid = (dueOn: string) => ({ dueOn }) as Commitment;
    const zero = (hasAny: boolean, paidDue: string[], month: IsoMonth, currentMonth: IsoMonth) =>
      toPayZeroText({ hasAny, paidInMonth: paidDue.map(paid) }, month, currentMonth);
    // Conta do mês paga, no mês em andamento e em outro mês.
    expect(zero(true, ['2026-10-15'], '2026-10', '2026-10')).toBe('Tudo pago por aqui neste mês.');
    expect(zero(true, ['2026-09-10', '2026-09-20'], '2026-09', '2026-10')).toBe('Tudo pago por aqui em setembro de 2026.');
    // Conta de mês anterior paga neste mês também conta.
    expect(zero(true, ['2026-09-28'], '2026-10', '2026-10')).toBe('Tudo pago por aqui neste mês.');
    // Sem conta nenhuma anotada: a frase de antes, mesmo que a lista de pagas viesse preenchida.
    expect(zero(false, [], '2026-10', '2026-10')).toBe('Nenhuma conta a pagar em aberto.');
    expect(zero(false, ['2026-10-15'], '2026-10', '2026-10')).toBe('Nenhuma conta a pagar em aberto.');
    // Há contas, mas nenhuma do mês: nada foi pago "por aqui" neste mês.
    expect(zero(true, [], '2026-10', '2026-10')).toBe('Nenhuma conta a pagar vence neste mês.');
    expect(zero(true, [], '2026-09', '2026-10')).toBe('Nenhuma conta a pagar em aberto com vencimento em setembro de 2026.');
    // Conta de mês futuro paga adiantada aparece nas pagas do mês, mas não era deste mês.
    expect(zero(true, ['2026-11-05'], '2026-10', '2026-10')).toBe('Nenhuma conta a pagar vence neste mês.');
    expect(zero(true, ['2026-11-05', '2026-10-05'], '2026-10', '2026-10')).toBe('Tudo pago por aqui neste mês.');
    // A tela usa a função do núcleo, sem frase própria.
    const resumo = read('apps/app/src/app/(tabs)/index.tsx');
    expect(resumo).toContain('toPayZeroText(s, month, currentMonth)');
    expect(resumo).not.toContain('Tudo pago por aqui');
    expect(resumo).not.toContain('foram pagas.');
  });

  it('no Espaço Negócio a linha do mês fechado segue "Nada anotado em junho.", igual ao card do negócio', () => {
    const empty = { composition: { received: [], paid: [] } } as unknown as Parameters<typeof emptyMonthCaption>[0];
    expect(emptyMonthCaption(empty, '2026-06', '2026-10')).toBe('Junho ficou em branco.');
    expect(emptyMonthCaption(empty, '2026-06', '2026-10', true)).toBe('Nada anotado em junho.');
    expect(emptyMonthCaption(empty, '2026-10', '2026-10', true)).toBeNull();
    expect(read('packages/core/src/business.ts')).toContain("if (m.recordCount === 0) return 'Nada anotado neste mês.';");
    expect(read('apps/app/src/app/(tabs)/index.tsx')).toContain("emptyMonthCaption(s, month, currentMonth, kind === 'negocio')");
  });

  it('o guia de voz existe e traz as regras', () => {
    const guia = read('docs/57_JEITO_DE_FALAR.md');
    for (const palavra of ['Meta batida', 'em branco', 'Tudo pago por aqui', 'não é saldo', 'Meta concluída.']) expect(guia, palavra).toContain(palavra);
    expect(guia).not.toMatch(/[—–]/);
  });
});
