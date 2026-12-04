/**
 * Sair de um formulário preenchido pela web (QA de 04/12/2026, D-138): o lançamento é só na versão web, e o "voltar" do navegador (e o
 * gesto de voltar do Android, que é o mesmo "voltar" do navegador) é o caminho principal de saída. `usePreventRemove` não vê esse
 * "voltar": o roteador da web troca a pilha inteira pelo estado guardado no histórico (`resetRoot`), sem passar pelas ações que ele
 * intercepta, e o que foi digitado se perdia sem pergunta. Fechar a aba ou recarregar também não avisava.
 *
 * Enquanto um formulário tem alterações não salvas:
 * - fechar a aba, recarregar ou sair do endereço do app pede a confirmação do próprio navegador (`beforeunload`; o texto é o do navegador);
 * - o "voltar" do navegador com o formulário à vista é parado antes de chegar ao roteador, a entrada do formulário volta ao histórico (com
 *   o mesmo `state`, o identificador que o roteador usa) e `onBack` mostra a mesma pergunta do "Voltar" do cabeçalho. "Descartar
 *   alterações" volta uma entrada (`history.back()`), já sem a guarda; "Continuar editando" deixa tudo como estava.
 *
 * O ouvinte do "voltar" é um só, ligado ao carregar o app (`installWebLeave`, em `app/_layout.tsx`), antes de o roteador ligar o dele: o
 * navegador chama os ouvintes da janela na ordem em que foram ligados, e um ouvinte ligado pelo formulário (depois do roteador) chegava
 * tarde, com o formulário já fechado. `stopImmediatePropagation` não deixa o roteador ver o evento parado.
 *
 * Só o "voltar" que sai da entrada do formulário é parado: com outra tela por cima (o formulário fora de foco) ou chegando à entrada dele
 * (o fechar de uma tela de cima), o evento segue para o roteador. Sem `window` (no celular), nada.
 *
 * A entrada do formulário só é guardada com o formulário à vista e o endereço do navegador já no dele (revisão independente da D-138): o
 * formulário pode ficar preenchido com outra tela por cima (a conta nova de "Cadastrar banco ou carteira" já vem escolhida) ou logo depois
 * de ela fechar, antes de o navegador voltar à entrada dele; guardar a entrada nesse momento guardava a da tela de cima, e o "voltar"
 * seguinte era parado sem a pessoa ter pedido. Até lá a guarda fica armada só para fechar a aba; ela se arma a cada desenho do formulário,
 * quando ele volta a ficar à vista e depois de cada "voltar" ou "avançar" que o roteador tratou.
 */

/** O que a guarda usa da janela: os ouvintes, o histórico e o endereço. Nos testes, uma janela de mentira. */
export interface LeaveWindow {
  addEventListener(type: 'popstate' | 'beforeunload', listener: (event: any) => void, options?: boolean | { capture?: boolean }): void;
  removeEventListener(type: 'popstate' | 'beforeunload', listener: (event: any) => void, options?: boolean | { capture?: boolean }): void;
  history: { state: unknown; pushState(state: unknown, unused: string, url?: string): void; back(): void };
  location: { pathname: string; search: string; hash: string };
}

export interface WebLeaveGuard {
  /**
   * Arma a guarda, se ainda não se armou e o formulário está à vista no endereço dele; armada, guarda de novo o endereço e o `state` da
   * entrada do formulário (o endereço muda com os parâmetros, como o espaço).
   */
  refresh(): void;
  /** Tira a guarda. */
  release(): void;
}

export interface GuardOptions {
  /** O formulário está à vista (com outra tela por cima, o "voltar" é dela). */
  isFocused: () => boolean;
  /** O endereço do formulário pelo roteador (sem a busca), ou null se ainda não se sabe: a entrada só é guardada com o navegador nele. */
  path: () => string | null;
  /** O "voltar" do navegador foi parado; `leave` sai de verdade (volta uma entrada), depois que a pessoa confirma e a guarda já saiu. */
  onBack: (leave: () => void) => void;
}

export interface WebLeave {
  /** Liga a guarda de um formulário com alterações não salvas. */
  guard(opts: GuardOptions): WebLeaveGuard;
}

/** O identificador da entrada do histórico que o roteador da web guarda em `history.state` (`{ id }`). */
const entryId = (state: unknown): string | null =>
  state && typeof state === 'object' && typeof (state as { id?: unknown }).id === 'string' ? (state as { id: string }).id : null;

/** O endereço sem os escapes (`%C3%A7`) e sem a barra do fim, para comparar o do navegador com o do roteador. */
const plainPath = (path: string): string => {
  let plain = path;
  try {
    plain = decodeURI(path);
  } catch {
    // Um escape quebrado fica como veio.
  }
  return plain.replace(/\/+$/, '') || '/';
};

interface Active {
  opts: GuardOptions;
  /** A entrada do formulário (null enquanto a guarda não se armou). */
  state: unknown;
  id: string | null;
  url: string;
}

/** Liga o ouvinte do "voltar" na janela (antes do roteador) e devolve quem liga as guardas dos formulários. */
export function createWebLeave(win: LeaveWindow, later: (fn: () => void) => void = (fn) => setTimeout(fn, 0)): WebLeave {
  const here = () => `${win.location.pathname}${win.location.search}${win.location.hash}`;
  const guards: Active[] = [];

  /** Guarda a entrada do formulário, se ele está à vista e o navegador já está no endereço dele. */
  const arm = (g: Active) => {
    if (g.id !== null || !g.opts.isFocused()) return;
    const path = g.opts.path();
    const id = entryId(win.history.state);
    if (path === null || id === null || plainPath(win.location.pathname) !== plainPath(path)) return;
    g.state = win.history.state;
    g.id = id;
    g.url = here();
  };

  const onPopState = (event: { state?: unknown; stopImmediatePropagation(): void }) => {
    // A guarda mais nova primeiro (a do formulário à vista).
    for (let i = guards.length - 1; i >= 0; i -= 1) {
      const g = guards[i]!;
      // Sem a entrada do formulário guardada, ou com outra tela por cima, o roteador cuida do "voltar".
      if (g.id === null || !g.opts.isFocused()) continue;
      // Chegando à entrada do formulário (o fechar de uma tela de cima): é do roteador.
      if (entryId(event.state ?? win.history.state) === g.id) return;
      event.stopImmediatePropagation();
      // A entrada do formulário volta ao histórico logo depois da que o navegador abriu (para trás ou para a frente): sair de verdade é
      // voltar uma entrada, até ela.
      win.history.pushState(g.state, '', g.url);
      g.opts.onBack(() => win.history.back());
      return;
    }
    // O roteador tratou o "voltar" (ou o "avançar"): depois dele, a guarda de um formulário que voltou a ficar à vista se arma.
    if (guards.some((g) => g.id === null)) later(() => guards.forEach(arm));
  };

  const onBeforeUnload = (event: { preventDefault(): void; returnValue?: unknown }) => {
    event.preventDefault();
    // Navegadores mais antigos pedem um valor em `returnValue` para mostrar a confirmação.
    event.returnValue = '';
    return '';
  };

  win.addEventListener('popstate', onPopState, true);

  return {
    guard(opts) {
      const g: Active = { opts, state: null, id: null, url: '' };
      arm(g);
      guards.push(g);
      // A confirmação ao fechar vale enquanto há formulário preenchido, à vista ou não (um ouvinte de `beforeunload` sempre ligado tira a
      // página do cache de voltar e avançar de alguns navegadores).
      if (guards.length === 1) win.addEventListener('beforeunload', onBeforeUnload);
      return {
        refresh() {
          if (g.id === null) {
            arm(g);
            return;
          }
          // Na entrada do formulário, o endereço pode mudar com os parâmetros (o espaço da pílula "Salvando em").
          if (entryId(win.history.state) === g.id) {
            g.state = win.history.state;
            g.url = here();
          }
        },
        release() {
          const at = guards.indexOf(g);
          if (at < 0) return;
          guards.splice(at, 1);
          if (guards.length === 0) win.removeEventListener('beforeunload', onBeforeUnload);
        },
      };
    },
  };
}

let shared: WebLeave | null = null;

/**
 * Liga o ouvinte na janela do navegador, uma vez, ao carregar o app (`app/_layout.tsx`, antes de o roteador ligar o dele). No celular
 * (sem `window.history` nem ouvintes na janela), nada.
 */
export function installWebLeave(): void {
  if (shared || typeof window === 'undefined') return;
  const win = window as unknown as Partial<LeaveWindow>;
  if (typeof win.addEventListener !== 'function' || typeof win.history?.pushState !== 'function' || !win.location) return;
  shared = createWebLeave(win as LeaveWindow);
}

/** A guarda de um formulário na janela do navegador; `null` fora dele (ou sem `installWebLeave`). */
export function guardWebLeave(opts: GuardOptions): WebLeaveGuard | null {
  return shared ? shared.guard(opts) : null;
}
