/// <reference types="node" />
/**
 * O código do lançamento (D-138, 04/12/2026): o registro de acesso no app (A5), a trava da compra sem o endereço do site (A7) e o aviso do
 * início da cobrança para quem já tem conta (A11). O aceite da Versão 2 (A10) está em `aceite.test.ts`; o banco, em supabase/tests.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as core from '../src';
import {
  ACCESS_TEXT,
  BILLING_START_TEXT,
  MemoryRepository,
  SUBSCRIBE_OPEN,
  accessBanner,
  billingNoticeKey,
  billingStartNotice,
  demoTrialAccess,
  isBillingNoticeKey,
  parseAccess,
  webPurchaseArea,
  type Access,
} from '../src';
import { APP_DIR, createHooksHarness, loadApp } from './app-sandbox';

const SRC = path.join(APP_DIR, 'src');
const read = (rel: string) => readFileSync(path.join(SRC, rel), 'utf8');
const TZ = 'America/Sao_Paulo';
const START = '2027-01-04T03:00:00.000Z'; // 04/01/2027, meia-noite em São Paulo
const END = '2027-01-18T03:00:00.000Z'; // 14 dias depois

const copyOk = (t: string) => {
  expect(t).not.toMatch(/—|–/);
  expect(t).not.toMatch(/faz(er)? sentido/i);
  expect(t).not.toMatch(/\ba Clarevo\b/);
};

// ---------------------------------------------------------------------------------------------------------------------------------------
// A11: o aviso do início da cobrança
// ---------------------------------------------------------------------------------------------------------------------------------------
describe('A11: aviso do início da cobrança para quem já tem conta', () => {
  const trial = (billingFrom?: string): Access => ({
    status: 'teste',
    plan: null,
    until: END,
    canWrite: true,
    provider: null,
    period: null,
    ...(billingFrom ? { billingFrom } : {}),
  });

  it('my_access: billing_from só no teste e com data válida; sem ele, a resposta fica como antes', () => {
    const base = { status: 'teste', plan: null, until: END, can_write: true, provider: null, period: null };
    expect(parseAccess({ ...base, billing_from: START })).toEqual(trial(START));
    expect(parseAccess({ ...base, billing_from: null })).toEqual(trial());
    expect(parseAccess(base)).toEqual(trial());
    expect(parseAccess({ ...base, billing_from: 'ontem' })).toEqual(trial());
    expect('billingFrom' in parseAccess(base)).toBe(false);
    // Fora do teste, a chave não vale, mesmo que viesse.
    expect('billingFrom' in parseAccess({ ...base, status: 'leitura', can_write: false, billing_from: START })).toBe(false);
  });

  it('antes do dia: com a data marcada, a data e os 14 dias; sem data, nada', () => {
    const before: Access = { status: 'pre_lancamento', plan: null, until: START, canWrite: true, provider: null };
    const n = billingStartNotice(before, new Date('2026-12-20T15:00:00Z'), TZ);
    expect(n).toEqual({
      phase: 'antes',
      key: 'antes:2027-01-04',
      text: 'A partir de 04/01/2027, o Clarevo passa a ser pago. Como você já usa, ganha 14 dias grátis a contar dessa data, sem cartão. Nada é cobrado sem você assinar.',
    });
    expect(billingStartNotice({ ...before, until: null }, new Date('2026-12-20T15:00:00Z'), TZ)).toBeNull();
  });

  it('depois do dia: no teste que conta do início, o dia, o fim do teste e o que vem depois, enquanto o aviso do fim do teste não aparece', () => {
    const n = billingStartNotice(trial(START), new Date('2027-01-05T15:00:00Z'), TZ);
    expect(n).toEqual({
      phase: 'teste',
      key: 'teste:2027-01-04',
      text: 'Desde 04/01/2027, o Clarevo é pago. Como você já usava, ganhou 14 dias grátis a contar dessa data: o seu teste grátis termina em 18/01/2027. Depois, sem assinatura, a conta fica só para ver e exportar, com os seus dados guardados. Nada é cobrado sem você assinar.',
    });
    // Ainda sem o aviso do fim do teste (o Resumo mostra um de cada vez).
    expect(accessBanner(trial(START), new Date('2027-01-05T15:00:00Z'), TZ)).toBeNull();
    // Nos últimos 3 dias, só o aviso do fim do teste.
    const late = new Date('2027-01-15T15:00:00Z');
    expect(billingStartNotice(trial(START), late, TZ)).toBeNull();
    expect(accessBanner(trial(START), late, TZ)?.text).toBe('O seu teste grátis termina em 3 dias. Depois, sem assinatura, a conta fica só para ver e exportar.');
    expect(billingStartNotice(trial(START), new Date('2027-01-14T15:00:00Z'), TZ)?.phase).toBe('teste');
  });

  it('nada nas outras situações, para quem se cadastrou depois do início e na demonstração', () => {
    const now = new Date('2027-01-05T15:00:00Z');
    expect(billingStartNotice(trial(), now, TZ)).toBeNull();
    expect(billingStartNotice({ status: 'leitura', plan: null, until: END, canWrite: false, provider: null }, now, TZ)).toBeNull();
    expect(billingStartNotice({ status: 'assinatura', plan: 'individual', until: END, canWrite: true, provider: 'web', period: 'mensal' }, now, TZ)).toBeNull();
    expect(billingStartNotice({ status: 'familia', plan: 'familiar', until: null, canWrite: true, provider: null }, now, TZ)).toBeNull();
    expect(billingStartNotice({ status: 'cortesia', plan: 'individual', until: null, canWrite: true, provider: 'equipe' }, now, TZ)).toBeNull();
    expect(billingStartNotice(demoTrialAccess('2027-01-05'), now, TZ)).toBeNull();
  });

  it('a chave do aviso dispensado: a fase e o dia; o que vem do aparelho é conferido', () => {
    expect(billingNoticeKey('antes', '2027-01-04')).toBe('antes:2027-01-04');
    expect(isBillingNoticeKey('antes:2027-01-04')).toBe(true);
    expect(isBillingNoticeKey('teste:2027-01-04')).toBe(true);
    for (const bad of ['depois:2027-01-04', 'teste:2027-02-30', 'teste:2027-1-4', 'teste:', '', null, 3, 'teste:2027-01-04:x']) {
      expect(isBillingNoticeKey(bad)).toBe(false);
    }
  });

  it('textos calmos: sem travessão, sem pressa, a marca no masculino e nada é cobrado sem assinar', () => {
    const all = [BILLING_START_TEXT.before('2027-01-04'), BILLING_START_TEXT.trial('2027-01-04', '2027-01-18'), BILLING_START_TEXT.open, BILLING_START_TEXT.dismiss, BILLING_START_TEXT.dismissA11y];
    for (const t of all) copyOk(t);
    for (const t of all) expect(t).not.toMatch(/últim[oa]s? chance|corra|não perca|urgente|!/i);
    expect(BILLING_START_TEXT.before('2027-01-04')).toContain('Nada é cobrado sem você assinar.');
    expect(BILLING_START_TEXT.trial('2027-01-04', '2027-01-18')).toContain('Nada é cobrado sem você assinar.');
    expect(BILLING_START_TEXT.open).toBe(ACCESS_TEXT.cardOpen);
    expect(BILLING_START_TEXT.dismissA11y.startsWith(BILLING_START_TEXT.dismiss)).toBe(true);
  });

  it('as preferências do aparelho guardam o aviso dispensado; o que não é chave volta a nulo', async () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    vi.stubGlobal('localStorage', storage);
    try {
      const prefs = loadApp(path.join(SRC, 'lib', 'device-prefs.ts'), {
        platform: 'web',
        mocks: {
          '@clarevo/core': core,
          '@react-native-async-storage/async-storage': { default: {} },
          react: { useSyncExternalStore: () => undefined },
          'react-native': { Platform: { OS: 'web' } },
        },
      });
      expect(prefs.DEFAULT_PREFS.billingNoticeDismissed).toBeNull();
      store.set('clarevo.aparelho.v1.p1', JSON.stringify({ billingNoticeDismissed: 'teste:2027-01-04' }));
      store.set('clarevo.aparelho.v1.p2', JSON.stringify({ billingNoticeDismissed: '<script>' }));
      expect((await prefs.loadPrefs('p1', true)).billingNoticeDismissed).toBe('teste:2027-01-04');
      expect((await prefs.loadPrefs('p2', true)).billingNoticeDismissed).toBeNull();
      prefs.updatePrefs('p2', { billingNoticeDismissed: 'antes:2027-01-04' }, true);
      expect(JSON.parse(store.get('clarevo.aparelho.v1.p2')!).billingNoticeDismissed).toBe('antes:2027-01-04');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('o Resumo: o aviso aparece no lugar do aviso da assinatura, sem cor de alerta, com "Ver a assinatura" e "Entendi"', () => {
    const parts = read('components/access-parts.tsx');
    const banner = parts.slice(parts.indexOf('export function AccessBanner()'), parts.indexOf('/** Quem pode ter assinatura no cartão da web'));
    expect(banner).toContain('billingStartNotice(access, now, timeZone)');
    expect(banner).toContain('prefs.billingNoticeDismissed === notice.key');
    expect(banner).toContain("updatePrefs(user.id, { billingNoticeDismissed: notice.key }, auth.mode !== 'demo')");
    expect(banner).toContain('<Banner tone="info" icon={CalendarDays} live={false}>');
    expect(banner).not.toMatch(/tone="erro"/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// A7: sem o endereço do site, nada de botão de assinar
// ---------------------------------------------------------------------------------------------------------------------------------------
describe('A7: a compra na web só com o endereço do site', () => {
  const SITE = 'https://clarevo.app.br';

  it('os botões só com o endereço; sem ele, a frase calma; com a compra fechada ou sem poder assinar, nada', () => {
    expect(webPurchaseArea({ subscribeOpen: true, eligible: true, site: SITE })).toBe('botoes');
    expect(webPurchaseArea({ subscribeOpen: true, eligible: true, site: null })).toBe('sem_site');
    // O teste da equipe no sandbox (`?assinar=teste`) segue a mesma trava.
    expect(webPurchaseArea({ subscribeOpen: false, webTest: true, eligible: true, site: SITE })).toBe('botoes');
    expect(webPurchaseArea({ subscribeOpen: false, webTest: true, eligible: true, site: null })).toBe('sem_site');
    expect(webPurchaseArea({ subscribeOpen: false, eligible: true, site: SITE })).toBeNull();
    expect(webPurchaseArea({ subscribeOpen: true, eligible: false, site: SITE })).toBeNull();
    expect(webPurchaseArea({ subscribeOpen: true, eligible: false, site: null })).toBeNull();
    // O padrão é o interruptor da compra (fechada hoje).
    expect(webPurchaseArea({ eligible: true, site: null })).toBe(SUBSCRIBE_OPEN ? 'sem_site' : null);
  });

  it('a tela dos planos usa a trava: os botões, o resumo do contrato e o Pix só com "botoes"; sem o endereço, a frase no lugar', () => {
    const parts = read('components/access-parts.tsx');
    const card = parts.slice(parts.indexOf('export function PlansCard('));
    expect(card).toContain("const webButtons = webArea === 'botoes';");
    expect(card).toContain('site: SITE_URL ?? PURCHASE_PREVIEW_SITE,');
    expect(card).toContain("{webArea === 'sem_site' ? (");
    expect(card).toContain('{T.webUnavailable}');
    // Nenhum outro caminho liga os botões da web.
    expect(card.match(/webButtons =/g)).toHaveLength(1);
    expect(card).not.toMatch(/\(SUBSCRIBE_OPEN \|\| webTest\) && web/);
  });

  it('a frase calma: sem culpa, sem prazo e sem travessão', () => {
    expect(ACCESS_TEXT.webUnavailable).toBe('A assinatura não está disponível agora. Nada muda na sua conta: tente de novo mais tarde.');
    copyOk(ACCESS_TEXT.webUnavailable);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// A5: o registro de acesso no app (o banco está em supabase/tests/99zzz..._registro_de_acesso.sql)
// ---------------------------------------------------------------------------------------------------------------------------------------
describe('A5: o app pede o registro de acesso na web, em silêncio', () => {
  afterEach(() => vi.restoreAllMocks());

  function mount(over: { os?: string; mode?: 'demo' | 'producao'; user?: { id: string } | null; log?: () => Promise<void> } = {}) {
    const world = { os: 'web', mode: 'producao' as 'demo' | 'producao', user: { id: 'p1' } as { id: string } | null, ...over };
    const logAppAccess = vi.fn(over.log ?? (async () => {}));
    const repo = { logAppAccess };
    const visibility = new Set<(visible: boolean) => void>();
    const harness = createHooksHarness();
    const mod = loadApp(path.join(SRC, 'components', 'access-log.tsx'), {
      platform: world.os === 'web' ? 'web' : 'ios',
      mocks: {
        ...harness.mocks,
        'react-native': { Platform: { OS: world.os } },
        '@/lib/web-lock': {
          onPageVisibility: (fn: (visible: boolean) => void) => {
            visibility.add(fn);
            return () => visibility.delete(fn);
          },
        },
        '@/state/session': { useSession: () => ({ user: world.user, auth: { mode: world.mode }, repo: world.user ? repo : null }) },
      },
    });
    const app = harness.mount(mod.AccessLog);
    const at = (ms: number, visible: boolean) => {
      vi.spyOn(Date, 'now').mockReturnValue(ms);
      visibility.forEach((fn) => fn(visible));
    };
    return { logAppAccess, visibility, at, unmount: app.unmount, gap: mod.ACCESS_LOG_GAP_MS as number };
  }

  it('ao abrir e ao voltar para o app (a aba visível de novo), sem repetir em segundos; o servidor decide a hora', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const t = mount();
    expect(t.logAppAccess).toHaveBeenCalledTimes(1);
    t.at(1_000_000 + 5_000, false);
    t.at(1_000_000 + 10_000, true);
    expect(t.logAppAccess).toHaveBeenCalledTimes(1);
    t.at(1_000_000 + t.gap + 1, true);
    expect(t.logAppAccess).toHaveBeenCalledTimes(2);
    t.at(1_000_000 + 3 * t.gap, false);
    expect(t.logAppAccess).toHaveBeenCalledTimes(2);
    expect(t.logAppAccess.mock.calls.every((args) => args.length === 0)).toBe(true);
    t.unmount();
    expect(t.visibility.size).toBe(0);
  });

  it('uma falha (rede, banco de antes da 0052) fica em silêncio e não trava nada', async () => {
    const rejects = mount({ log: async () => Promise.reject(new Error('rede')) });
    await Promise.resolve();
    expect(rejects.logAppAccess).toHaveBeenCalledTimes(1);
    const throws = mount({
      log: () => {
        throw new Error('sem repositório');
      },
    });
    expect(throws.logAppAccess).toHaveBeenCalledTimes(1);
  });

  it('nunca na demonstração, sem conta aberta nem no app do celular', () => {
    expect(mount({ mode: 'demo' }).logAppAccess).not.toHaveBeenCalled();
    const demo = mount({ mode: 'demo' });
    demo.at(10 ** 9, true);
    expect(demo.logAppAccess).not.toHaveBeenCalled();
    expect(mount({ user: null }).logAppAccess).not.toHaveBeenCalled();
    expect(mount({ os: 'ios' }).logAppAccess).not.toHaveBeenCalled();
  });

  it('o app monta o registro na raiz, e o repositório em memória só conta as chamadas', async () => {
    expect(read('app/_layout.tsx')).toContain('<AccessLog />');
    expect(read('lib/supabase-repository.ts')).toContain("this.db.rpc('log_app_access')");
    // O app nunca manda o IP: a função não recebe nada.
    expect(read('lib/supabase-repository.ts')).not.toMatch(/rpc\('log_app_access', /);
    const repo = new MemoryRepository({ actorId: 'p1', displayName: 'Pessoa Exemplo', today: () => '2026-12-04' });
    await repo.logAppAccess();
    expect(repo.accessLogCalls).toBe(1);
  });
});
