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
function fakeWindow(entries: { id: string; url: string }[], at = entries.length - 1) {
  const list = entries.map((e) => ({ state: { id: e.id } as unknown, url: e.url }));
  let index = at;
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
        go(-1);
      },
    },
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
  return { win, go, unload, withRouter, routerSaw, url: () => list[index]!.url, length: () => list.length, index: () => index, listeners };
}

/** A janela, o ouvinte da guarda (ao carregar o app) e depois o do roteador. */
function setup(entries: { id: string; url: string }[]) {
  const w = fakeWindow(entries);
  const hub = mod.createWebLeave(w.win);
  w.withRouter();
  return { ...w, hub };
}

describe('lib/web-leave.ts: o "voltar" do navegador com o formulário preenchido', () => {
  it('é parado antes do roteador, a entrada do formulário volta (mesmo id e endereço) e a pergunta aparece', () => {
    const w = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/registro/novo?tipo=despesa' },
    ]);
    const onBack = vi.fn();
    w.hub.guard({ isFocused: () => true, onBack });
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
    const guard = w.hub.guard({ isFocused: () => true, onBack: (go: () => void) => (leave = go) });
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
    w.hub.guard({ isFocused: () => true, onBack });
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
    const guard = w.hub.guard({ isFocused: () => true, onBack: () => {} });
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
    w.hub.guard({ isFocused: () => at.focused, onBack });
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

  it('fechar a aba ou recarregar com o formulário preenchido pede a confirmação do navegador; sem a guarda, não', () => {
    const w = setup([{ id: 'form', url: '/registro/novo?tipo=receita' }]);
    const guard = w.hub.guard({ isFocused: () => true, onBack: () => {} });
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
    const hub = mod.createWebLeave(semId);
    w.withRouter();
    const onBack = vi.fn();
    hub.guard({ isFocused: () => true, onBack });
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
    late.guard({ isFocused: () => true, onBack: () => {} });
    w.go(-1);
    expect(w.routerSaw).toEqual(['/']);
    // Com o ouvinte ligado antes do roteador, a guarda do formulário que abre depois para o "voltar".
    const v = setup([
      { id: 'resumo', url: '/' },
      { id: 'form', url: '/a-pagar/nova' },
    ]);
    const onBack = vi.fn();
    v.hub.guard({ isFocused: () => true, onBack });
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
    w.hub.guard({ isFocused: () => at.belowFocused, onBack: below });
    at.belowFocused = false;
    w.win.history.pushState({ id: 'cartao' }, '', '/cartoes/novo');
    const top = vi.fn();
    w.hub.guard({ isFocused: () => true, onBack: top });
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
    const a = w.hub.guard({ isFocused: () => true, onBack: () => {} });
    const b = w.hub.guard({ isFocused: () => true, onBack: () => {} });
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
    expect(mod.guardWebLeave({ isFocused: () => true, onBack: () => {} })).toBeNull();
  });
});
