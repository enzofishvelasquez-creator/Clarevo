/// <reference types="node" />
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { APP_DIR, loadApp } from './app-sandbox';

/**
 * QA de 04/12/2026 (D-138): o "voltar" do navegador (e o gesto de voltar do Android) com um formulário preenchido passa pela mesma pergunta
 * do "Voltar" do cabeçalho, e fechar a aba ou recarregar pede a confirmação do navegador (`lib/web-leave.ts`, usada por
 * `lib/discard-guard.ts` em todos os formulários com "Descartar o preenchimento?", com o ouvinte ligado ao carregar o app). Sem navegador: uma janela de mentira com o histórico
 * como o do roteador da web (`history.state` com `{ id }`) e os ouvintes na ordem do navegador (os de captura antes).
 */
const mod = loadApp(path.join(APP_DIR, 'src', 'lib', 'web-leave.ts'), { platform: 'web' });

type Listener = { fn: (e: any) => void; capture: boolean };

/**
 * A janela de mentira chama os ouvintes na ordem em que foram ligados, como o Chromium fez com o roteador da web (o ouvinte de captura
 * ligado depois do roteador não rodava antes dele). Por isso o ouvinte da guarda é ligado antes (`createWebLeave`, ao carregar o app) e o
 * do roteador depois (`withRouter`).
 */
/**
 * `nav`: a janela tem a Navigation API (`navigation.currentEntry.index`), como o Chromium, o Safari e o Firefox de 2026. `later`: o
 * `history.back()` e o `history.go()` do app chegam depois (como no navegador, num evento à parte), quando o teste chama `settle`.
 */
function fakeWindow(entries: { id: string; url: string }[], at = entries.length - 1, opts: { nav?: boolean; later?: boolean } = {}) {
  const list = entries.map((e) => ({ state: { id: e.id } as unknown, url: e.url }));
  let index = at;
  const pending: number[] = [];
  const traverse = (delta: number) => (opts.later ? pending.push(delta) : go(delta));
  const listeners: Record<'popstate' | 'beforeunload', Listener[]> = { popstate: [], beforeunload: [] };
  const routerSaw: string[] = [];
  const split = (url: string) => {
    const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(url)!;
    return { pathname: m[1]!, search: m[2] ?? '', hash: m[3] ?? '' };
  };
  const win = {
    addEventListener: (type: 'popstate' | 'beforeunload', fn: (e: any) => void, options?: boolean | { capture?: boolean }) => {
      const capture = options === true || (typeof options === 'object' && options?.capture === true);
      listeners[type]!.push({ fn, capture });
    },
    removeEventListener: (type: 'popstate' | 'beforeunload', fn: (e: any) => void, options?: boolean | { capture?: boolean }) => {
      const capture = options === true || (typeof options === 'object' && options?.capture === true);
      listeners[type] = listeners[type]!.filter((l) => !(l.fn === fn && l.capture === capture));
    },
    history: {
      get state() {
        return list[index]!.state;
      },
      pushState(state: unknown, _unused: string, url?: string) {
        list.splice(index + 1);
        list.push({ state, url: url ?? list[index]!.url });
        index = list.length - 1;
      },
      replaceState(state: unknown, _unused: string, url?: string) {
        list[index] = { state, url: url ?? list[index]!.url };
      },
      back() {
        traverse(-1);
      },
      go(delta: number) {
        traverse(delta);
      },
    },
    ...(opts.nav
      ? {
          navigation: {
            get currentEntry() {
              return { index };
            },
          },
        }
      : {}),
    get location() {
      return split(list[index]!.url);
    },
  };
  const dispatch = (type: 'popstate' | 'beforeunload', event: any) => {
    let stopped = false;
    event.stopImmediatePropagation = () => {
      stopped = true;
    };
    for (const l of [...listeners[type]!]) {
      if (stopped) break;
      l.fn(event);
    }
    return event;
  };
  /** O "voltar" (ou "avançar") do navegador: muda a entrada e avisa `popstate`. */
  const go = (delta: number) => {
    index += delta;
    dispatch('popstate', { state: list[index]!.state });
  };
  const unload = () => dispatch('beforeunload', { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });
  /** O ouvinte do roteador da web (sem captura), como o de `createMemoryHistory`, ligado quando o app monta. */
  const withRouter = () => win.addEventListener('popstate', () => routerSaw.push(list[index]!.url));
  /** O navegador termina as voltas e avanços que o app pediu. */
  const settle = () => pending.splice(0).forEach((delta) => go(delta));
  return { win, go, settle, unload, withRouter, routerSaw, url: () => list[index]!.url, urls: () => list.map((e) => e.url), length: () => list.length, index: () => index, listeners };
}

/**
 * A janela, o ouvinte da guarda (ao carregar o app) e depois o do roteador. `flush` roda o que a guarda deixou para depois do roteador
 * (o `setTimeout` do app).
 */
function setup(entries: { id: string; url: string }[], at = entries.length - 1, opts: { nav?: boolean; later?: boolean } = {}) {
  const w = fakeWindow(entries, at, opts);
  const queue: (() => void)[] = [];
  const hub = mod.createWebLeave(w.win, (fn: () => void) => queue.push(fn));
  w.withRouter();
  const flush = () => queue.splice(0).forEach((fn) => fn());
  return { ...w, hub, flush, queued: () => queue.length };
}

/** As opções da guarda de um formulário no endereço `path` (sem a busca), à vista salvo se `isFocused` disser outra coisa. */
const form = (path: string, onBack: (leave: () => void) => void, isFocused: () => boolean = () => true) => ({ isFocused, path: () => path, onBack });

describe('lib/web-leave.ts: o "voltar" do navegador com o formulário preenchido', () => {
  it('é parado antes do roteador, a entrada do formulário volta (mesmo id e endereço) e a pergunta aparece', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    const onBack = vi.fn();
    w.hub.guard(form('/registro/novo', onBack));
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(w.routerSaw).toEqual([]);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    expect(w.win.history.state).toEqual({ id: 'form' });
    expect(w.length()).toBe(2);
  });

  it('"Descartar alterações": a guarda sai e o voltar segue para o roteador, uma entrada para trás', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    let leave: (() => void) | null = null;
    const guard = w.hub.guard(form('/registro/novo', (go: () => void) => (leave = go)));
    w.go(-1);
    expect(leave).not.toBeNull();
    // Como o formulário faz: confirmar tira a guarda (`leaveTo`) antes de sair.
    guard.release();
    leave!();
    expect(w.routerSaw).toEqual(['/']);
    expect(w.url()).toBe('/');
  });

  it('"Continuar editando": nada muda; outro voltar pergunta de novo', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/a-pagar/nova' },
    ]);
    const onBack = vi.fn();
    w.hub.guard(form('/a-pagar/nova', onBack));
    w.go(-1);
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(2);
    expect(w.routerSaw).toEqual([]);
    expect(w.url()).toBe('/a-pagar/nova');
  });

  it('o endereço guardado acompanha os parâmetros (refresh), na mesma entrada', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    const guard = w.hub.guard(form('/registro/novo', () => {}));
    // O roteador troca o endereço da mesma entrada (`replaceState` com o mesmo id), como ao mudar o espaço pela pílula.
    w.win.history.replaceState({ id: 'form' }, '', '/registro/novo?tipo=despesa&espaco=negocio');
    guard.refresh();
    w.go(-1);
    expect(w.url()).toBe('/registro/novo?tipo=despesa&espaco=negocio');
  });

  it('com outra tela por cima (fora de foco) ou chegando à entrada do formulário, o roteador cuida do evento', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    const at = { focused: true };
    const onBack = vi.fn();
    // A guarda foi ligada com o formulário à vista; depois, "Cadastrar cartão" abre por cima (o roteador empilha uma entrada).
    w.hub.guard(form('/registro/novo', onBack, () => at.focused));
    at.focused = false;
    w.win.history.pushState({ id: 'cartao' }, '', '/cartoes/novo');
    w.win.history.pushState({ id: 'banco' }, '', '/contas/nova');
    // Fora de foco, o voltar da tela de cima é do roteador.
    w.go(-1);
    expect(onBack).not.toHaveBeenCalled();
    expect(w.routerSaw).toEqual(['/cartoes/novo']);
    // O fechar da tela de cima chega à entrada do formulário, já com ele à vista de novo: também é do roteador.
    at.focused = true;
    w.go(-1);
    expect(onBack).not.toHaveBeenCalled();
    expect(w.routerSaw).toEqual(['/cartoes/novo', '/registro/novo?tipo=despesa']);
    // Daí, o voltar que sai do formulário volta a perguntar.
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
  });

  // Revisão independente da D-138: a conta nova de "Cadastrar banco ou carteira" já vem escolhida no formulário (`record-form.tsx`), que
  // fica preenchido com a tela da conta por cima; guardar a entrada nessa hora guardava a dela, e o "voltar" seguinte era parado, o
  // endereço ia para /contas/nova e "Descartar o preenchimento?" aparecia sem a pessoa pedir.
  it('preenchido com outra tela por cima, a guarda espera o formulário à vista no endereço dele para guardar a entrada', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
      { id: 'banco', url: '/contas/nova' },
    ]);
    const at = { focused: false };
    const onBack = vi.fn();
    const guard = w.hub.guard(form('/registro/novo', onBack, () => at.focused));
    // Fechar a aba já pede confirmação, mesmo antes de a guarda guardar a entrada.
    expect(w.unload().defaultPrevented).toBe(true);
    // A tela da conta fecha: o formulário volta à vista antes de o navegador voltar à entrada dele.
    at.focused = true;
    guard.refresh();
    // O "voltar" que chega à entrada do formulário é do roteador.
    w.go(-1);
    expect(onBack).not.toHaveBeenCalled();
    expect(w.routerSaw).toEqual(['/registro/novo?tipo=despesa']);
    // De volta à vista (o aviso de foco do formulário), a guarda se arma.
    guard.refresh();
    // O "voltar" que sai do formulário pergunta, e o endereço fica no do formulário (não em /contas/nova).
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    expect(w.win.history.state).toEqual({ id: 'form' });
    expect(w.routerSaw).toEqual(['/registro/novo?tipo=despesa']);
  });

  it('à vista, mas com o navegador ainda na entrada da tela que fechou, a guarda se arma depois do "voltar" que o roteador tratou', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
      { id: 'banco', url: '/contas/nova' },
    ]);
    const onBack = vi.fn();
    w.hub.guard(form('/registro/novo', onBack));
    // O `history.go(-1)` do roteador, depois de fechar a tela da conta.
    w.go(-1);
    expect(onBack).not.toHaveBeenCalled();
    expect(w.routerSaw).toEqual(['/registro/novo?tipo=despesa']);
    expect(w.queued()).toBe(1);
    w.flush();
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    // Armada, a guarda não deixa mais nada para depois.
    w.go(-1);
    expect(w.queued()).toBe(0);
  });

  it('o endereço do navegador e o do roteador se comparam sem os escapes e sem a barra do fim', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/neg%C3%B3cio/novo/?espaco=negocio' },
    ]);
    const onBack = vi.fn();
    w.hub.guard(form('/negócio/novo', onBack));
    w.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(w.url()).toBe('/neg%C3%B3cio/novo/?espaco=negocio');
  });

  it('"avançar" do navegador com o formulário preenchido: pergunta, e "Descartar alterações" segue para a tela da frente', () => {
    const w = setup(
      [
        { id: 'resumo', url: '/' },
        { id: 'form', url: '/registro/novo?tipo=despesa' },
        { id: 'banco', url: '/contas/nova' },
      ],
      1,
    );
    let leave: (() => void) | null = null;
    const guard = w.hub.guard(form('/registro/novo', (go) => (leave = go)));
    w.go(1);
    expect(leave).not.toBeNull();
    expect(w.routerSaw).toEqual([]);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    guard.release();
    leave!();
    expect(w.routerSaw).toEqual(['/contas/nova']);
    expect(w.url()).toBe('/contas/nova');
  });

  // Revisão independente da D-138: sem saber a direção, o "avançar" parado punha a cópia da entrada do formulário depois da tela da frente
  // ([/, formulário, /contas/nova, cópia]); "Continuar editando", "voltar" e "Descartar alterações" levavam a /contas/nova, não ao Resumo.
  // Com a Navigation API, a guarda volta à entrada do formulário e o histórico fica como estava.
  const FORWARD = [
    { id: 'resumo', url: '/' },
    { id: 'form', url: '/registro/novo?tipo=despesa' },
    { id: 'banco', url: '/contas/nova' },
  ];

  it('"avançar", "Continuar editando", "voltar" e "Descartar alterações" levam ao Resumo, sem cópia do formulário depois da tela da frente', () => {
    const w = setup(FORWARD, 1, { nav: true, later: true });
    const leaves: (() => void)[] = [];
    const guard = w.hub.guard(form('/registro/novo', (go) => leaves.push(go)));
    w.go(1);
    // A pergunta espera a volta à entrada do formulário, que o roteador não vê.
    expect(leaves).toHaveLength(0);
    w.settle();
    expect(leaves).toHaveLength(1);
    expect(w.routerSaw).toEqual([]);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    expect(w.urls()).toEqual(['/', '/registro/novo?tipo=despesa', '/contas/nova']);
    // "Continuar editando" não faz nada. O "voltar" pergunta de novo, e "Descartar alterações" volta ao Resumo.
    w.go(-1);
    expect(leaves).toHaveLength(2);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    guard.release();
    leaves[1]!();
    w.settle();
    expect(w.url()).toBe('/');
    expect(w.routerSaw).toEqual(['/']);
  });

  it('"avançar" e "Descartar alterações" seguem para a tela que a pessoa abriu, também avançando duas de uma vez', () => {
    const w = setup(FORWARD, 1, { nav: true, later: true });
    let leave: (() => void) | null = null;
    const guard = w.hub.guard(form('/registro/novo', (go) => (leave = go)));
    w.go(1);
    w.settle();
    guard.release();
    leave!();
    w.settle();
    expect(w.url()).toBe('/contas/nova');
    expect(w.routerSaw).toEqual(['/contas/nova']);
    expect(w.length()).toBe(3);
    // Duas de uma vez (a lista do botão de avançar).
    const v = setup([...FORWARD, { id: 'cartao', url: '/cartoes/novo' }], 1, { nav: true, later: true });
    let leave2: (() => void) | null = null;
    const guard2 = v.hub.guard(form('/registro/novo', (go) => (leave2 = go)));
    v.go(2);
    v.settle();
    expect(leave2).not.toBeNull();
    expect(v.url()).toBe('/registro/novo?tipo=despesa');
    guard2.release();
    leave2!();
    v.settle();
    expect(v.url()).toBe('/cartoes/novo');
    expect(v.routerSaw).toEqual(['/cartoes/novo']);
  });

  it('com a Navigation API, o "voltar" segue como antes (a entrada do formulário volta logo depois da aberta), também voltando duas de uma vez', () => {
    const w = setup([{ id: 'resumo', url: '/' }, { id: 'movimentos', url: '/movimentacoes' }, { id: 'form', url: '/registro/novo?tipo=despesa' }], 2, { nav: true, later: true });
    const leaves: (() => void)[] = [];
    const guard = w.hub.guard(form('/registro/novo', (go) => leaves.push(go)));
    w.go(-2);
    expect(leaves).toHaveLength(1);
    expect(w.urls()).toEqual(['/', '/registro/novo?tipo=despesa']);
    expect(w.url()).toBe('/registro/novo?tipo=despesa');
    // A posição guardada é a da nova entrada: outro "voltar" é "voltar", não "avançar".
    w.go(-1);
    expect(leaves).toHaveLength(2);
    expect(w.urls()).toEqual(['/', '/registro/novo?tipo=despesa']);
    guard.release();
    leaves[1]!();
    w.settle();
    expect(w.url()).toBe('/');
    expect(w.routerSaw).toEqual(['/']);
  });

  it('a volta depois de um "avançar" parado só vale logo em seguida: mais tarde, chegar à entrada do formulário é do roteador', () => {
    vi.useFakeTimers();
    try {
      const w = setup(FORWARD, 1, { nav: true, later: true });
      const onBack = vi.fn();
      w.hub.guard(form('/registro/novo', onBack));
      w.go(1);
      vi.advanceTimersByTime(1500);
      w.settle();
      expect(onBack).not.toHaveBeenCalled();
      expect(w.routerSaw).toEqual(['/registro/novo?tipo=despesa']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('fechar a aba ou recarregar com o formulário preenchido pede a confirmação do navegador; sem a guarda, não', () => {
    const w = setup([{ id: 'form', url: '/registro/novo?tipo=receita' }]);
    const guard = w.hub.guard(form('/registro/novo', () => {}));
    const e = w.unload();
    expect(e.defaultPrevented).toBe(true);
    expect(e.returnValue).toBe('');
    guard.release();
    expect(w.unload().defaultPrevented).toBe(false);
    // O ouvinte do voltar (um só, ligado ao carregar o app) e o do roteador ficam; o de fechar a aba sai.
    expect(w.listeners.popstate.length).toBe(2);
    expect(w.listeners.beforeunload.length).toBe(0);
  });

  it('sem o id do roteador no histórico, nada é parado (o roteador cuida)', () => {
    const w = fakeWindow([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo' },
    ]);
    const semId = { ...w.win, history: { get state() { return null; }, pushState: w.win.history.pushState, back: w.win.history.back } };
    const hub = mod.createWebLeave(semId, () => {});
    w.withRouter();
    const onBack = vi.fn();
    hub.guard(form('/registro/novo', onBack));
    w.go(-1);
    expect(onBack).not.toHaveBeenCalled();
    expect(w.routerSaw).toEqual(['/']);
  });

  it('a guarda ligada depois do roteador (o formulário abre depois) ainda vem antes dele: o ouvinte é um só, ligado ao carregar o app', () => {
    const w = fakeWindow([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    // Como era antes: um ouvinte de captura ligado depois do roteador roda depois dele, e o formulário já tinha fechado.
    w.withRouter();
    const late = mod.createWebLeave(w.win);
    late.guard(form('/registro/novo', () => {}));
    w.go(-1);
    expect(w.routerSaw).toEqual(['/']);
    // Com o ouvinte ligado antes do roteador, a guarda do formulário que abre depois para o "voltar".
    const v = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/a-pagar/nova' },
    ]);
    const onBack = vi.fn();
    v.hub.guard(form('/a-pagar/nova', onBack));
    v.go(-1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(v.routerSaw).toEqual([]);
  });

  it('com dois formulários guardados (um por cima do outro), pergunta o que está à vista; o de baixo, fora de foco, não', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    const below = vi.fn();
    const at = { belowFocused: true };
    w.hub.guard(form('/registro/novo', below, () => at.belowFocused));
    at.belowFocused = false;
    w.win.history.pushState({ id: 'cartao' }, '', '/cartoes/novo');
    const top = vi.fn();
    w.hub.guard(form('/cartoes/novo', top));
    w.go(-1);
    expect(top).toHaveBeenCalledTimes(1);
    expect(below).not.toHaveBeenCalled();
    expect(w.url()).toBe('/cartoes/novo');
  });

  it('sem formulário guardado, nenhum ouvinte de fechar a aba; o do voltar fica, sem parar nada', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo' },
    ]);
    expect(w.listeners.beforeunload.length).toBe(0);
    const a = w.hub.guard(form('/registro/novo', () => {}));
    const b = w.hub.guard(form('/registro/novo', () => {}));
    expect(w.listeners.beforeunload.length).toBe(1);
    a.release();
    expect(w.unload().defaultPrevented).toBe(true);
    b.release();
    b.release();
    expect(w.listeners.beforeunload.length).toBe(0);
    expect(w.unload().defaultPrevented).toBe(false);
    w.go(-1);
    expect(w.routerSaw).toEqual(['/']);
  });

  it('fora do navegador (sem window), nenhuma guarda', () => {
    mod.installWebLeave();
    expect(mod.guardWebLeave({ isFocused: () => true, path: () => '/registro/novo', onBack: () => {} })).toBeNull();
  });
});
