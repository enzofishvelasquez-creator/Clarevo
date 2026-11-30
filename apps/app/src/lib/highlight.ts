import type { ContextKind, IsoMonth } from '@clarevo/core';

/**
 * Efeito de um registro no resumo ("+ R$ 80,00 em Pago"), mostrado uma vez quando o Resumo
 * do mesmo mês recebe o foco depois de salvar, editar ou excluir. Só em memória.
 */
export interface TotalChange {
  total: 'recebido' | 'pago';
  deltaCents: number;
  month: IsoMonth;
  /**
   * O espaço do registro (decisão de 27/11/2026: a pílula do formulário pode salvar em outro espaço que o das telas). Sem ele, vale o
   * espaço que o Resumo mostra.
   */
  space?: ContextKind;
}

let pending: TotalChange | null = null;

export const totalChange = {
  set(change: TotalChange) {
    pending = change.deltaCents === 0 ? null : change;
  },
  /** O efeito do registro para o Resumo deste mês e deste espaço; de outro espaço, é esquecido (os totais na tela não mudaram). */
  take(month: IsoMonth, space?: ContextKind): TotalChange | null {
    const c = pending;
    if (!c || c.month !== month) return null;
    pending = null;
    if (c.space && space && c.space !== space) return null;
    return c;
  },
};
