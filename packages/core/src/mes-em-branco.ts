import type { IsoMonth } from './dates';
import { formatMonthName } from './dates';

/**
 * Mês sem nenhuma anotação (25/12/2026, `docs/57_JEITO_DE_FALAR.md`): "Outubro ainda está em branco" no mês em andamento e
 * "Setembro ficou em branco" no que já passou, no lugar de "Nada anotado em outubro". "Em branco" fala do que está anotado no
 * Clarevo, não do que a pessoa gastou: a frase "Mês sem anotação não quer dizer mês sem gastos" continua ao lado, onde já estava.
 * Sem ponto final: quem usa como frase põe o ponto.
 */
export const BLANK_MONTH_TEXT = {
  current: (month: IsoMonth): string => `${monthCap(month)} ainda está em branco`,
  past: (month: IsoMonth): string => `${monthCap(month)} ficou em branco`,
} as const;

/** "2026-10" → "Outubro": o nome do mês com a inicial maiúscula, para começar a frase. */
function monthCap(month: IsoMonth): string {
  const name = formatMonthName(month);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}
