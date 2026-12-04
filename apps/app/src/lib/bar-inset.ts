import { createContext, useContext, useSyncExternalStore } from 'react';

/**
 * Quanto a barra de baixo ocupa no fim da tela, medido pela própria barra: da borda de baixo da tela até o alto da barra (a área segura,
 * o respiro da barra flutuante e a barra). Desde a D-138 as duas barras flutuam por cima do conteúdo (posição absoluta, com o conteúdo
 * aparecendo pelo vidro): a das abas (`TabBar`, no layout das abas) e a das telas de consulta (`BrowseTabBar`, D-039, na raiz). A da
 * consulta também não encolhe a pilha de telas quando surge: durante a animação de abertura, as duas barras ocupam o mesmo lugar, sem se
 * empilhar nem dar salto. `Screen` e `ScreenList` somam esta altura ao respiro de baixo da rolagem (`useBarInset`), e o último item de
 * toda tela rola até ficar inteiro acima da barra. 0 quando não há barra (formulários, computador).
 */
let browse = 0;
let tabs = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const rounded = (next: number) => Math.max(0, Math.round(next));

/** Altura da barra das telas de consulta (0 quando ela some). */
export function setBrowseBarInset(next: number): void {
  const value = rounded(next);
  if (value === browse) return;
  browse = value;
  notify();
}

/** Altura da barra das abas (0 na versão para computador, em que a barra lateral navega). */
export function setTabBarInset(next: number): void {
  const value = rounded(next);
  if (value === tabs) return;
  tabs = value;
  notify();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/**
 * Verdadeiro nas telas das abas (dentro do `TabSlot`): elas ficam por baixo da barra das abas. As outras telas ficam por baixo da barra
 * das telas de consulta. Uma aba coberta por uma tela de consulta não muda de respiro (as duas barras têm a mesma altura).
 */
export const TabScreenContext = createContext(false);

/** O espaço da barra que fica por cima desta tela. */
export function useBarInset(): number {
  const inTabs = useContext(TabScreenContext);
  return useSyncExternalStore(subscribe, () => (inTabs ? tabs : browse), () => 0);
}
