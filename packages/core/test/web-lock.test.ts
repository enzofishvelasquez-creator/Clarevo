/// <reference types="node" />
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src';
import { base64urlFromBytes } from '../src';
import { PRIVACY_TEXT } from '../../../apps/app/src/lib/privacy';
import { APP_DIR, createHooksHarness, loadApp } from './app-sandbox';

/**
 * "Pedir biometria ao abrir" na web (D-136), sem navegador: `lib/web-lock.web.ts` com a API de chaves de acesso (WebAuthn) de mentira,
 * para provar o que o app pede ao aparelho (o endereço atual, a conferência obrigatória, sem chave descoberta, sem atestado, um
 * identificador aleatório e um nome sem dado da pessoa) e como lê a resposta; e `components/web-lock.tsx` montado com um React de mentira,
 * para provar quando a trava aparece (ao abrir, na volta depois de um tempo com a página escondida), quando sai e a oferta depois de
 * entrar. Nada vai para o servidor: não há servidor nestas funções.
 */

const SRC = path.join(APP_DIR, 'src');
const HOST = 'app.clarevo.app.br';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Erro do navegador com o nome do DOMException. */
const domError = (name: string) => Object.assign(new Error(name), { name });

function browser(over: { uvpaa?: boolean | (() => Promise<boolean>); secure?: boolean; noPkc?: boolean; signal?: boolean } = {}) {
  const create = vi.fn();
  const get = vi.fn();
  const signal = vi.fn(async (_o: { rpId: string; credentialId: string }) => {});
  const uvpaa = vi.fn(typeof over.uvpaa === 'function' ? over.uvpaa : async () => over.uvpaa ?? true);
  const PublicKeyCredential = Object.assign(function PublicKeyCredential() {}, {
    isUserVerifyingPlatformAuthenticatorAvailable: uvpaa,
    ...(over.signal === false ? {} : { signalUnknownCredential: signal }),
  });
  vi.stubGlobal('PublicKeyCredential', over.noPkc ? undefined : PublicKeyCredential);
  vi.stubGlobal('navigator', { credentials: { create, get } });
  vi.stubGlobal('isSecureContext', over.secure ?? true);
  vi.stubGlobal('location', { hostname: HOST });
  const mod = loadApp(path.join(SRC, 'lib', 'web-lock.web.ts'), { platform: 'web', mocks: { '@clarevo/core': core, './privacy': { PRIVACY_TEXT } } });
  return { mod, create, get, signal, uvpaa };
}

const bytes = (n: number, seed = 1) => new Uint8Array(n).map((_, i) => (i * 31 + seed) % 256);
const authData = (flags: number) => {
  const data = new Uint8Array(37);
  data[32] = flags;
  return data.buffer;
};
const created = (rawId: Uint8Array, flags = 0x45) => ({ type: 'public-key', rawId: rawId.buffer, response: { getAuthenticatorData: () => authData(flags) } });
const assertion = (rawId: Uint8Array, flags = 0x05) => ({ type: 'public-key', rawId: rawId.buffer, response: { authenticatorData: authData(flags) } });

describe('lib/web-lock.web.ts: quando a web oferece a trava', () => {
  it('com a API, página segura e o autenticador do aparelho; sem um deles, não; e nunca falha', async () => {
    expect(await browser().mod.webLockAvailable()).toBe(true);
    expect(await browser({ uvpaa: false }).mod.webLockAvailable()).toBe(false);
    expect(await browser({ secure: false }).mod.webLockAvailable()).toBe(false);
    expect(await browser({ noPkc: true }).mod.webLockAvailable()).toBe(false);
    expect(await browser({ uvpaa: async () => Promise.reject(new Error('x')) }).mod.webLockAvailable()).toBe(false);
  });
});

describe('lib/web-lock.web.ts: ligar a trava (createWebLock)', () => {
  it('pede a chave na hora, no endereço atual, só no autenticador do aparelho, com a conferência obrigatória, sem chave descoberta e sem atestado', async () => {
    const b = browser();
    const raw = bytes(32);
    b.create.mockResolvedValue(created(raw));
    const pending = b.mod.createWebLock();
    // Antes de qualquer espera: o Safari só cria a chave dentro do toque.
    expect(b.create).toHaveBeenCalledTimes(1);
    expect(await pending).toEqual({ result: 'ok', credential: base64urlFromBytes(raw) });
    const { publicKey } = b.create.mock.calls[0]![0] as { publicKey: Record<string, any> };
    expect(publicKey.rp).toEqual({ id: HOST, name: 'Clarevo' });
    expect(publicKey.authenticatorSelection).toEqual({ authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged', requireResidentKey: false });
    expect(publicKey.attestation).toBe('none');
    expect(publicKey.user.name).toBe('Trava do Clarevo neste aparelho');
    expect(publicKey.user.displayName).toBe('Trava do Clarevo neste aparelho');
    expect(publicKey.user.id).toBeInstanceOf(Uint8Array);
    expect(publicKey.user.id).toHaveLength(16);
    expect(publicKey.challenge).toHaveLength(32);
    expect(publicKey.pubKeyCredParams.map((p: { alg: number }) => p.alg)).toEqual([-7, -257]);
    // Um identificador aleatório a cada vez, nunca o da conta.
    b.create.mockResolvedValue(created(bytes(32, 9)));
    await b.mod.createWebLock();
    const second = (b.create.mock.calls[1]![0] as { publicKey: Record<string, any> }).publicKey;
    expect(Array.from(second.user.id)).not.toEqual(Array.from(publicKey.user.id));
    expect(JSON.stringify(Array.from(publicKey.user.id))).not.toContain('pessoa');
  });

  it('cancelar não liga; sem suporte, "indisponivel"; sem a conferência da pessoa, falha e a chave é esquecida', async () => {
    const b = browser();
    b.create.mockRejectedValueOnce(domError('NotAllowedError'));
    expect(await b.mod.createWebLock()).toEqual({ result: 'cancelado', credential: null });
    b.create.mockRejectedValueOnce(domError('NotSupportedError'));
    expect(await b.mod.createWebLock()).toEqual({ result: 'indisponivel', credential: null });
    const raw = bytes(32, 3);
    b.create.mockResolvedValueOnce(created(raw, 0x41));
    expect(await b.mod.createWebLock()).toEqual({ result: 'falhou', credential: null });
    expect(b.signal).toHaveBeenCalledWith({ rpId: HOST, credentialId: base64urlFromBytes(raw) });
    // Página sem segurança: nem chega a pedir.
    const insecure = browser({ secure: false });
    expect(await insecure.mod.createWebLock()).toEqual({ result: 'indisponivel', credential: null });
    expect(insecure.create).not.toHaveBeenCalled();
  });
});

describe('lib/web-lock.web.ts: desbloquear (unlockWebLock)', () => {
  const raw = bytes(32, 5);
  const id = base64urlFromBytes(raw);

  it('pede só a chave guardada, na hora, com a conferência obrigatória, e confere a resposta', async () => {
    const b = browser();
    b.get.mockResolvedValue(assertion(raw));
    const pending = b.mod.unlockWebLock(id);
    expect(b.get).toHaveBeenCalledTimes(1);
    expect(await pending).toBe('ok');
    const { publicKey } = b.get.mock.calls[0]![0] as { publicKey: Record<string, any> };
    expect(publicKey.rpId).toBe(HOST);
    expect(publicKey.userVerification).toBe('required');
    expect(publicKey.challenge).toHaveLength(32);
    expect(publicKey.allowCredentials).toHaveLength(1);
    expect(publicKey.allowCredentials[0].type).toBe('public-key');
    expect(Array.from(publicKey.allowCredentials[0].id)).toEqual(Array.from(raw));
    // Outra chave, ou a resposta sem a pessoa conferida: não desbloqueia.
    b.get.mockResolvedValueOnce(assertion(bytes(32, 6)));
    expect(await b.mod.unlockWebLock(id)).toBe('falhou');
    b.get.mockResolvedValueOnce(assertion(raw, 0x01));
    expect(await b.mod.unlockWebLock(id)).toBe('falhou');
  });

  it('recusa, tempo esgotado ou chave apagada: "cancelado"; se o aparelho deixou de ter como conferir, "indisponivel"', async () => {
    const b = browser();
    b.get.mockRejectedValue(domError('NotAllowedError'));
    expect(await b.mod.unlockWebLock(id)).toBe('cancelado');
    b.uvpaa.mockResolvedValue(false);
    expect(await b.mod.unlockWebLock(id)).toBe('indisponivel');
  });

  it('sem chave guardada (ou guardada quebrada), não há o que pedir: "indisponivel", sem chamar o navegador', async () => {
    const b = browser();
    expect(await b.mod.unlockWebLock(null)).toBe('indisponivel');
    expect(await b.mod.unlockWebLock('quebrada!')).toBe('indisponivel');
    expect(b.get).not.toHaveBeenCalled();
  });
});

describe('lib/web-lock.web.ts: desligar, a página escondida e o app por trás da trava', () => {
  it('desligar avisa o gerenciador de senhas que a chave não vale mais, onde o navegador permite, e nunca falha', () => {
    const b = browser();
    const id = base64urlFromBytes(bytes(32));
    b.mod.forgetWebLock(id);
    expect(b.signal).toHaveBeenCalledWith({ rpId: HOST, credentialId: id });
    b.mod.forgetWebLock(null);
    expect(b.signal).toHaveBeenCalledTimes(1);
    expect(() => browser({ signal: false }).mod.forgetWebLock(id)).not.toThrow();
  });

  it('visibilitychange vira "visível" ou "escondida", e a raiz do app sai do leitor de tela com a trava na frente', () => {
    const b = browser();
    const listeners = new Set<() => void>();
    const root = { inert: false, attrs: new Set<string>(), setAttribute(n: string) { this.attrs.add(n); }, removeAttribute(n: string) { this.attrs.delete(n); } };
    const doc = {
      visibilityState: 'visible',
      addEventListener: (_t: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_t: string, fn: () => void) => listeners.delete(fn),
      getElementById: (idName: string) => (idName === 'root' ? root : null),
    };
    vi.stubGlobal('document', doc);
    const seen: boolean[] = [];
    const stop = b.mod.onPageVisibility((v: boolean) => seen.push(v));
    doc.visibilityState = 'hidden';
    listeners.forEach((fn) => fn());
    doc.visibilityState = 'visible';
    listeners.forEach((fn) => fn());
    stop();
    expect(seen).toEqual([false, true]);
    expect(listeners.size).toBe(0);
    b.mod.hideAppBehindLock(true);
    expect(root.inert).toBe(true);
    expect(root.attrs.has('inert')).toBe(true);
    b.mod.hideAppBehindLock(false);
    expect(root.inert).toBe(false);
    expect(root.attrs.has('inert')).toBe(false);
  });

  it('revisão independente da D-136: com a trava na página, a raiz e uma janela aberta por trás saem do leitor de tela; a trava, não', () => {
    const b = browser();
    type El = { tagName: string; inert: boolean; attrs: Set<string>; children: El[]; parentElement: El | null; setAttribute(n: string): void; removeAttribute(n: string): void; hasAttribute(n: string): boolean; contains(x: El): boolean };
    const el = (tagName: string, children: El[] = []): El => {
      const e: El = {
        tagName, inert: false, attrs: new Set<string>(), children, parentElement: null,
        setAttribute(n) { this.attrs.add(n); }, removeAttribute(n) { this.attrs.delete(n); }, hasAttribute(n) { return this.attrs.has(n); },
        contains(x) { return x === this || this.children.some((c) => c.contains(x)); },
      };
      for (const c of children) c.parentElement = e;
      return e;
    };
    const lock = el('DIV');
    const root = el('DIV');
    const openDialog = el('DIV');
    const script = el('SCRIPT');
    const portal = el('DIV', [lock]);
    const body = el('BODY', [root, openDialog, script, portal]);
    vi.stubGlobal('document', { body, getElementById: (idName: string) => (idName === b.mod.LOCK_SCREEN_ID ? lock : idName === 'root' ? root : null) });
    b.mod.hideAppBehindLock(true);
    expect(root.inert).toBe(true);
    expect(openDialog.inert).toBe(true);
    expect(script.inert).toBe(false);
    expect(portal.inert).toBe(false);
    expect(lock.inert).toBe(false);
    b.mod.hideAppBehindLock(false);
    expect(root.inert).toBe(false);
    expect(openDialog.inert).toBe(false);
    expect(openDialog.attrs.has('inert')).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// components/web-lock.tsx montado sem navegador
// ---------------------------------------------------------------------------------------------------------------------------------

interface World {
  ready: boolean;
  user: { id: string; email: string } | null;
  mode: 'supabase' | 'demo';
  status: string;
  prefs: Record<string, unknown> | undefined;
  /** Entradas na conta até aqui (`signInMark`). */
  signIns: number;
  available: boolean;
  unlock: 'ok' | 'cancelado' | 'indisponivel' | 'falhou';
  created: { result: 'ok' | 'cancelado' | 'indisponivel' | 'falhou'; credential: string | null };
  legal?: unknown;
  pathname?: string;
}

const CREDENTIAL = base64urlFromBytes(bytes(32, 7));
const LOCK_PREFS = { biometricLock: true, webLockCredential: CREDENTIAL, biometricOffered: true };
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mountWebLock(over: Partial<World> = {}) {
  const world: World = {
    ready: true,
    user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' },
    mode: 'supabase',
    status: 'pronto',
    prefs: LOCK_PREFS,
    signIns: 0,
    available: true,
    unlock: 'ok',
    created: { result: 'ok', credential: CREDENTIAL },
    ...over,
  };
  const visibility = new Set<(visible: boolean) => void>();
  const lockSet = vi.fn();
  const hideApp = vi.fn();
  const updatePrefs = vi.fn();
  const unlockWebLock = vi.fn(async (_c: string | null) => world.unlock);
  const createWebLock = vi.fn(async () => world.created);
  const lockScreens: { message: string | null; onUnlock: () => void; body?: string; help?: { title: string; body: string } | null }[] = [];
  const dialogs = new Map<string, { visible: boolean; onConfirm: () => void; onCancel: () => void; onDismiss?: () => void }>();
  const harness = createHooksHarness();
  const reactNative = { AppState: { addEventListener: () => ({ remove: () => {} }) } };
  // A marca de "tela de fora" de verdade (lib/external-screen.ts; carregada como no celular, onde o AppState é o de mentira).
  const externalScreen = loadApp(path.join(SRC, 'lib', 'external-screen.ts'), { platform: 'android', mocks: { 'react-native': reactNative } });
  const mod = loadApp(path.join(SRC, 'components', 'web-lock.tsx'), {
    platform: 'web',
    mocks: {
      ...harness.mocks,
      '@clarevo/core': core,
      'expo-router': { usePathname: () => world.pathname ?? '/' },
      '@/components/dialog': {
        ConfirmDialog: (props: { title: string; visible: boolean; onConfirm: () => void; onCancel: () => void; onDismiss?: () => void }) => {
          dialogs.set(props.title, props);
          return null;
        },
      },
      // A mesma regra do aviso dos termos (legalGateNeeded), sem as datas da Versão 2 e com o endereço do site.
      '@/components/legal-gate': {
        useLegalGatePending: () => !world.legal || core.legalGateNeeded(world.legal as core.LegalAcceptance, null, '2026-10-07', true),
      },
      '@/components/lock-screen': {
        LockScreen: (props: (typeof lockScreens)[number]) => {
          lockScreens.push(props);
          return null;
        },
      },
      '@/components/ui': { Banner: () => null, Txt: () => null },
      '@/lib/auth': { signInMark: { count: () => world.signIns } },
      '@/lib/device-lock': { deviceLock: { set: lockSet } },
      '@/lib/device-prefs': { updatePrefs, useDevicePrefs: () => world.prefs },
      '@/lib/external-screen': externalScreen,
      '@/lib/nav': { firstStepTarget: { pending: () => false } },
      '@/lib/privacy': { PRIVACY_TEXT },
      '@/lib/web-lock': {
        createWebLock,
        hideAppBehindLock: hideApp,
        onPageVisibility: (fn: (visible: boolean) => void) => {
          visibility.add(fn);
          return () => visibility.delete(fn);
        },
        unlockWebLock,
        webLockAvailable: async () => world.available,
      },
      '@/state/session': { useSession: () => ({ ready: world.ready, user: world.user, auth: { mode: world.mode } }) },
      '@/state/space-status': { useSpaceStatus: () => ({ status: world.status }) },
      '@/theme/tokens': { colors: { textSecondary: '#555' } },
    },
  });
  const app = harness.mount(mod.WebLock);
  await tick();
  const change = async (next: Partial<World>) => {
    Object.assign(world, next);
    app.rerender();
    await tick();
    await tick();
  };
  /** A página fica escondida por `ms` e volta. */
  const hiddenFor = async (ms: number) => {
    const now = vi.spyOn(Date, 'now');
    const start = Date.now();
    now.mockReturnValue(start);
    visibility.forEach((fn) => fn(false));
    now.mockReturnValue(start + ms);
    visibility.forEach((fn) => fn(true));
    now.mockRestore();
    await change({});
  };
  const hide = () => visibility.forEach((fn) => fn(false));
  const show = () => visibility.forEach((fn) => fn(true));
  const screen = () => lockScreens.at(-1) ?? null;
  /** A tela de trava está na frente agora (a última renderização a mostrou). */
  const lockedNow = () => lockSet.mock.calls.at(-1)?.[0] === true;
  return { world, change, hiddenFor, hide, show, lockSet, lockedNow, hideApp, updatePrefs, unlockWebLock, createWebLock, screen, lockScreens, dialogs, externalScreen, unmount: app.unmount };
}

describe('components/web-lock.tsx: trava ao abrir', () => {
  it('a sessão que o navegador já guardava ao carregar a página trava, e o app por trás sai do leitor de tela', async () => {
    const t = await mountWebLock();
    expect(t.lockedNow()).toBe(true);
    expect(t.hideApp).toHaveBeenLastCalledWith(true);
    expect(t.screen()?.body).toBe(PRIVACY_TEXT.lockBodyWeb);
    // Na web, nada de pedido automático: só pelo toque em "Desbloquear".
    expect(t.unlockWebLock).not.toHaveBeenCalled();
    t.screen()!.onUnlock();
    await t.change({});
    expect(t.unlockWebLock).toHaveBeenCalledWith(CREDENTIAL);
    expect(t.lockedNow()).toBe(false);
    expect(t.hideApp).toHaveBeenLastCalledWith(false);
    t.unmount();
  });

  it('quem acabou de entrar na conta nesta página não é travado; a sessão que volta sozinha depois de ficar sem sessão, sim', async () => {
    const t = await mountWebLock({ user: null });
    await t.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' }, signIns: 1 });
    expect(t.lockSet.mock.calls.some(([v]) => v === true)).toBe(false);
    // Sem sessão e a sessão de volta sem entrar de novo (outra aba que entrou, a sessão guardada que volta): trava.
    await t.change({ user: null });
    await t.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' } });
    expect(t.lockedNow()).toBe(true);
    // Sair da conta pela tela de trava: nada fica bloqueado.
    await t.change({ user: null });
    expect(t.lockedNow()).toBe(false);
    t.unmount();
  });

  it('sem a chave guardada, desligada ou na demonstração com dados fictícios: não trava', async () => {
    for (const over of [
      { prefs: { biometricLock: true, webLockCredential: null } },
      { prefs: { biometricLock: false, webLockCredential: CREDENTIAL } },
      { mode: 'demo' as const, user: { id: 'pessoa-demo', email: core.DEMO_EMAIL } },
    ]) {
      const t = await mountWebLock(over);
      expect(t.lockSet.mock.calls.some(([v]) => v === true), JSON.stringify(over)).toBe(false);
      await t.hiddenFor(5 * 60_000);
      expect(t.lockSet.mock.calls.some(([v]) => v === true), JSON.stringify(over)).toBe(false);
      t.unmount();
    }
  });

  it('a confirmação recusada (ou a chave apagada) mantém a trava, com "Tente de novo" e o caminho de quem perdeu a chave', async () => {
    const t = await mountWebLock({ unlock: 'cancelado' });
    expect(t.screen()?.help ?? null).toBeNull();
    t.screen()!.onUnlock();
    await t.change({});
    expect(t.lockedNow()).toBe(true);
    expect(t.screen()?.message).toBe(PRIVACY_TEXT.unlockFailed);
    expect(t.screen()?.help).toEqual({ title: PRIVACY_TEXT.lostKeyTitleWeb, body: PRIVACY_TEXT.lostKeyBodyWeb });
    // Sem como conferir no aparelho (sem digital, rosto nem bloqueio de tela), a trava sai, como no celular sem biometria.
    await t.change({ unlock: 'indisponivel' });
    t.screen()!.onUnlock();
    await t.change({});
    expect(t.lockedNow()).toBe(false);
    t.unmount();
  });
});

describe('components/web-lock.tsx: trava na volta (visibilitychange)', () => {
  it('página escondida por 1 minuto trava; por menos, não; numa tela aberta pelo app, só com 10 minutos', async () => {
    const t = await mountWebLock({ user: null });
    await t.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' }, signIns: 1 });
    await t.hiddenFor(59_000);
    expect(t.lockedNow()).toBe(false);
    // O seletor de arquivos aberto pelo app por 5 minutos: não trava.
    let pick: (value: unknown) => void = () => {};
    const picking = t.externalScreen.withExternalScreen(() => new Promise((resolve) => (pick = resolve)));
    await t.hiddenFor(5 * 60_000);
    pick(null);
    await picking;
    expect(t.lockedNow()).toBe(false);
    await t.hiddenFor(60_000);
    expect(t.lockedNow()).toBe(true);
    t.unmount();
  });

  it('a página escondida durante o pedido de confirmação não conta como sair', async () => {
    const t = await mountWebLock();
    let answer: (r: 'ok') => void = () => {};
    t.unlockWebLock.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    t.screen()!.onUnlock();
    // A confirmação do aparelho esconde a página por 2 minutos; a resposta chega antes da volta.
    const now = vi.spyOn(Date, 'now');
    const start = Date.now();
    now.mockReturnValue(start);
    t.hide();
    answer('ok');
    await t.change({});
    expect(t.lockedNow()).toBe(false);
    now.mockReturnValue(start + 2 * 60_000);
    t.show();
    now.mockRestore();
    await t.change({});
    expect(t.lockedNow()).toBe(false);
    t.unmount();
  });
});

describe('components/web-lock.tsx: a oferta logo depois de entrar', () => {
  const accepted = { version: 1, current: 1 };
  const fresh = { biometricLock: false, webLockCredential: null, biometricOffered: false };
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('aparece depois de entrar, com o aparelho capaz, e "Pedir biometria" cria a chave e guarda o identificador', async () => {
    const t = await mountWebLock({ user: null, prefs: undefined, legal: accepted });
    await t.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' }, prefs: fresh, signIns: 1 });
    await wait(1000);
    await t.change({});
    const offer = t.dialogs.get(PRIVACY_TEXT.offerTitle)!;
    expect(offer.visible).toBe(true);
    offer.onConfirm();
    expect(t.createWebLock).toHaveBeenCalledTimes(1);
    await t.change({});
    expect(t.updatePrefs).toHaveBeenCalledWith('pessoa-1', { biometricOffered: true, biometricLock: true, webLockCredential: CREDENTIAL }, true);
    expect(t.dialogs.get(PRIVACY_TEXT.offerTitle)!.visible).toBe(false);
    t.unmount();
  });

  it('"Agora não" marca que já foi oferecida; sem o aparelho capaz, na demonstração ou ao abrir já com a sessão, não aparece', async () => {
    const t = await mountWebLock({ user: null, prefs: undefined, legal: accepted });
    await t.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' }, prefs: fresh, signIns: 1 });
    await wait(1000);
    await t.change({});
    t.dialogs.get(PRIVACY_TEXT.offerTitle)!.onCancel();
    expect(t.updatePrefs).toHaveBeenCalledWith('pessoa-1', { biometricOffered: true }, true);
    t.unmount();
    for (const over of [{ available: false }, { mode: 'demo' as const }]) {
      const n = await mountWebLock({ user: null, prefs: undefined, legal: accepted, ...over });
      await n.change({ user: { id: 'pessoa-1', email: 'pessoa@exemplo.com' }, prefs: fresh, signIns: 1 });
      await wait(1000);
      await n.change({});
      expect(n.dialogs.get(PRIVACY_TEXT.offerTitle)?.visible ?? false, JSON.stringify(over)).toBe(false);
      n.unmount();
    }
    const open = await mountWebLock({ prefs: fresh, legal: accepted });
    await wait(1000);
    await open.change({});
    expect(open.dialogs.get(PRIVACY_TEXT.offerTitle)?.visible ?? false).toBe(false);
    open.unmount();
  }, 20_000);
});
