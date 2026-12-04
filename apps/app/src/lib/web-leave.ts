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
 */

/** O que a guarda usa da janela: os ouvintes, o histórico e o endereço. Nos testes, uma janela de mentira. */
export interface LeaveWindow {
  addEventListener(type: 'popstate' | 'beforeunload', listener: (event: any) => void, options?: boolean | { capture?: boolean }): void;
  removeEventListener(type: 'popstate' | 'beforeunload', listener: (event: any) => void, options?: boolean | { capture?: boolean }): void;
  history: { state: unknown; pushState(state: unknown, unused: string, url?: string): void; back(): void };
  location: { pathname: string; search: string; hash: string };
}

export interface WebLeaveGuard {
  /** Guarda de novo o endereço e o `state` da entrada do formulário (o endereço muda com os parâmetros, como o espaço). */
  refresh(): void;
  /** Tira a guarda. */
  release(): void;
}

export interface GuardOptions {
  /** O formulário está à vista (com outra tela por cima, o "voltar" é dela). */
  isFocused: () => boolean;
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

interface Active {
  opts: GuardOptions;
  state: unknown;
  id: string | null;
  url: string;
}

/** Liga o ouvinte do "voltar" na janela (antes do roteador) e devolve quem liga as guardas dos formulários. */
export function createWebLeave(win: LeaveWindow): WebLeave {
  const here = () => `${win.location.pathname}${win.location.search}${win.location.hash}`;
  const guards: Active[] = [];

  const onPopState = (event: { state?: unknown; stopImmediatePropagation(): void }) => {
    // A guarda mais nova primeiro (a do formulário à vista).
    for (let i = guards.length - 1; i >= 0; i -= 1) {
      const g = guards[i]!;
      // Sem saber qual é a entrada do formulário, ou com outra tela por cima, o roteador cuida do "voltar".
      if (g.id === null || !g.opts.isFocused()) continue;
      // Chegando à entrada do formulário (o fechar de uma tela de cima): é do roteador.
      if (entryId(event.state ?? win.history.state) === g.id) return;
      event.stopImmediatePropagation();
      win.history.pushState(g.state, '', g.url);
      g.opts.onBack(() => win.history.back());
      return;
    }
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
      const g: Active = { opts, state: win.history.state, id: entryId(win.history.state), url: here() };
      guards.push(g);
      // A confirmação ao fechar só existe enquanto há formulário preenchido (um ouvinte de `beforeunload` sempre ligado tira a página do
      // cache de voltar e avançar de alguns navegadores).
      if (guards.length === 1) win.addEventListener('beforeunload', onBeforeUnload);
      return {
        refresh() {
          // Só enquanto o navegador está na entrada do formulário (a de antes de ligar a guarda, ou a mesma com outro endereço).
          const current = win.history.state;
          if (g.id === null || entryId(current) === g.id) {
            g.state = current;
            g.id = entryId(current);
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
