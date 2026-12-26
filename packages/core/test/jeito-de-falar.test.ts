import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLANK_MONTH_TEXT, GOALS_TEXT, RETURN_TEXT, SEU_MES_TEXT } from '../src';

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

  it('no Resumo, "Tudo pago por aqui" só no ramo em que havia conta do mês e todas foram pagas', () => {
    const resumo = read('apps/app/src/app/(tabs)/index.tsx');
    const at = resumo.indexOf("s.paidInMonth.some((c) => monthOf(c.dueOn) <= month)");
    expect(at).toBeGreaterThan(0);
    const branch = resumo.slice(at, at + 420);
    expect(branch).toContain("? 'Tudo pago por aqui neste mês.'");
    expect(branch).toContain(': `Tudo pago por aqui em ${monthName}.`');
    // Sem conta nenhuma, e com conta só de outros meses, as frases de antes continuam.
    expect(resumo).toContain("'Nenhuma conta a pagar em aberto.'");
    expect(branch).toContain("'Nenhuma conta a pagar vence neste mês.'");
    expect(resumo.match(/Tudo pago por aqui/g)).toHaveLength(2);
    expect(resumo).not.toContain('foram pagas.');
  });

  it('o guia de voz existe e traz as regras', () => {
    const guia = read('docs/57_JEITO_DE_FALAR.md');
    for (const palavra of ['Meta batida', 'em branco', 'Tudo pago por aqui', 'não é saldo', 'Meta concluída.']) expect(guia, palavra).toContain(palavra);
    expect(guia).not.toMatch(/[—–]/);
  });
});
