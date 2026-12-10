/// <reference types="node" />
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src';
import { APP_DIR, loadApp } from './app-sandbox';
import {
  ACCESS_TEXT,
  CHOSEN_PLAN_MAX_AGE_MS,
  CHOSEN_PLAN_PARAMS,
  CHOSEN_PLAN_STORAGE_KEY,
  CHOSEN_PLAN_TEXT,
  FAMILY_MAX_PEOPLE,
  FAMILY_PLAN_NEXT_TEXT,
  PLAN_PERIOD_DEFAULT,
  SIGNUP_TEXT,
  STORE_SUBSCRIPTION_TEXT,
  SUBSCRIBE_OPEN,
  WEB_SUBSCRIPTION_TEXT,
  WELCOME_TEXT,
  chosenPlanFromSearch,
  chosenPlanStillUseful,
  familyPlanNextStep,
  parseChosenPlan,
  parseStoredChosenPlan,
  serializeChosenPlan,
  serializeStoredChosenPlan,
  signedOutScreen,
  signupEntryFrom,
  signupTrialLine,
  welcomeTrialNote,
  type Access,
  type FamilyOverview,
} from '../src';

/**
 * Jornada de compra de 27/11/2026 (itens 2, 3, 4, 7 e 15 do relatório): a linha do teste grátis em Criar conta, o plano escolhido no site
 * levado à tela Assinatura (só no aparelho), o que a página de pagamento pede, o próximo passo do plano Família e a descrição do app web
 * instalado. A ordem da tela Assinatura é conferida no roteiro web (scripts/e2e-web.js).
 */
const raiz = (p: string) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const ler = (p: string) => readFileSync(raiz(p), 'utf8');
const FORBIDDEN = /[–—]|\bfaz(er|endo)?\s+sentido\b|bem-vind[oa]|usu[aá]ri[oa]s?\b|recomend|invista|aplique|plus\b|urgente|aproveite|não perca|só hoje/i;

describe('o plano escolhido no site (item 15)', () => {
  it('os nomes dos parâmetros são os do site: plano e periodo', () => {
    expect(CHOSEN_PLAN_PARAMS).toEqual({ plan: 'plano', period: 'periodo' });
  });

  it('aceita só individual ou familia, com mensal, anual ou sem período', () => {
    expect(parseChosenPlan({ plano: 'individual', periodo: 'mensal' })).toEqual({ plan: 'individual', period: 'mensal' });
    expect(parseChosenPlan({ plano: 'familia', periodo: 'anual' })).toEqual({ plan: 'familiar', period: 'anual' });
    expect(parseChosenPlan({ plano: 'familia' })).toEqual({ plan: 'familiar', period: null });
    expect(parseChosenPlan({ plano: 'individual', periodo: undefined })).toEqual({ plan: 'individual', period: null });
    // Sem período no endereço, a tela abre no mensal, o marcado de sempre desde 27/11/2026 (o anual só com periodo=anual).
    expect(parseChosenPlan({ plano: 'familia' })?.period ?? PLAN_PERIOD_DEFAULT).toBe('mensal');
    expect(chosenPlanFromSearch('?plano=individual')?.period ?? PLAN_PERIOD_DEFAULT).toBe('mensal');
    expect(chosenPlanFromSearch('?plano=individual&periodo=anual')?.period ?? PLAN_PERIOD_DEFAULT).toBe('anual');
  });

  it('recusa a escolha inteira com qualquer valor fora da lista, lista repetida ou plano ausente', () => {
    for (const params of [
      {},
      { periodo: 'anual' },
      { plano: '' },
      { plano: 'familiar' },
      { plano: 'Familia' },
      { plano: 'FAMILIA' },
      { plano: ' familia' },
      { plano: 'empresa' },
      { plano: 'plus' },
      { plano: 'toString' },
      { plano: '__proto__' },
      { plano: 'familia', periodo: '' },
      { plano: 'familia', periodo: 'Anual' },
      { plano: 'familia', periodo: 'semestral' },
      { plano: ['familia', 'individual'] },
      { plano: 'familia', periodo: ['anual'] },
      { plano: 1 },
      { plano: 'individual', periodo: 12 },
    ]) {
      expect(parseChosenPlan(params as Record<string, unknown>), JSON.stringify(params)).toBeNull();
    }
  });

  it('lê do endereço, com as mesmas regras (o parâmetro repetido também recusa)', () => {
    expect(chosenPlanFromSearch('?plano=familia&periodo=anual')).toEqual({ plan: 'familiar', period: 'anual' });
    expect(chosenPlanFromSearch('plano=individual&periodo=mensal&utm=x')).toEqual({ plan: 'individual', period: 'mensal' });
    expect(chosenPlanFromSearch('?plano=individual')).toEqual({ plan: 'individual', period: null });
    expect(chosenPlanFromSearch('?plano=familia&plano=individual')).toBeNull();
    expect(chosenPlanFromSearch('?plano=familia&periodo=anual&periodo=mensal')).toBeNull();
    expect(chosenPlanFromSearch('?plano=familia%20&periodo=anual')).toBeNull();
    expect(chosenPlanFromSearch('')).toBeNull();
    expect(chosenPlanFromSearch('?email=ana%40exemplo.com')).toBeNull();
  });

  it('o texto guardado no aparelho volta igual, com o instante em que foi guardado, e um texto fora do formato não vale', () => {
    const SALVO = Date.UTC(2026, 10, 27, 15, 0);
    for (const c of [
      { plan: 'individual', period: 'mensal' },
      { plan: 'individual', period: 'anual' },
      { plan: 'familiar', period: 'mensal' },
      { plan: 'familiar', period: 'anual' },
      { plan: 'familiar', period: null },
    ] as const) {
      expect(parseStoredChosenPlan(serializeStoredChosenPlan(c, SALVO), SALVO + 60_000)).toEqual(c);
    }
    expect(serializeChosenPlan({ plan: 'familiar', period: 'anual' })).toBe('familia:anual');
    expect(serializeStoredChosenPlan({ plan: 'familiar', period: 'anual' }, SALVO)).toBe(`familia:anual@${SALVO}`);
    for (const raw of [null, undefined, 1, '', 'familia:', 'familia:anual:x', 'familiar:anual', '{"plan":"familiar"}', `familia:${'x'.repeat(50)}`,
      `familia:@${SALVO}`, `familia:anual:x@${SALVO}`, `familiar:anual@${SALVO}`, `familia:anual@`, `familia:anual@-1`, `familia:anual@${SALVO}@${SALVO}`]) {
      expect(parseStoredChosenPlan(raw, SALVO + 60_000), String(raw)).toBeNull();
    }
    expect(CHOSEN_PLAN_STORAGE_KEY).toMatch(/^clarevo\./);
  });

  it('a escolha vale no aparelho por 24 horas (revisão independente da D-131); o formato de antes, sem o instante, e o instante no futuro não valem', () => {
    const SALVO = Date.UTC(2026, 10, 27, 15, 0);
    const guardado = serializeStoredChosenPlan({ plan: 'familiar', period: 'anual' }, SALVO);
    expect(CHOSEN_PLAN_MAX_AGE_MS).toBe(24 * 60 * 60 * 1000);
    expect(parseStoredChosenPlan(guardado, SALVO)).toEqual({ plan: 'familiar', period: 'anual' });
    expect(parseStoredChosenPlan(guardado, SALVO + CHOSEN_PLAN_MAX_AGE_MS - 1)).toEqual({ plan: 'familiar', period: 'anual' });
    expect(parseStoredChosenPlan(guardado, SALVO + CHOSEN_PLAN_MAX_AGE_MS)).toBeNull();
    expect(parseStoredChosenPlan(guardado, SALVO + 3 * CHOSEN_PLAN_MAX_AGE_MS)).toBeNull();
    // O relógio do aparelho voltou: o instante guardado ficou no futuro.
    expect(parseStoredChosenPlan(guardado, SALVO - 1)).toBeNull();
    // O texto de antes de 27/11/2026, sem o instante, não vale (e o app o apaga ao ler).
    expect(parseStoredChosenPlan('familia:anual', SALVO)).toBeNull();
  });

  it('só vale para quem ainda escolhe um plano (antes do início da cobrança, no teste e em só ver e exportar)', () => {
    expect(['pre_lancamento', 'teste', 'leitura'].map(chosenPlanStillUseful)).toEqual([true, true, true]);
    expect(['assinatura', 'familia', 'beneficio', 'cortesia'].map(chosenPlanStillUseful)).toEqual([false, false, false, false]);
  });

  describe('no aparelho (apps/app/src/lib/chosen-plan.ts, na web)', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });
    /** O módulo do app, carregado de novo a cada teste, com um localStorage de mentira e o endereço da primeira carga. */
    function carregar(endereco = { pathname: '/', search: '' }) {
      const guardado = new Map<string, string>();
      const localStorage = {
        getItem: (k: string) => guardado.get(k) ?? null,
        setItem: (k: string, v: string) => void guardado.set(k, v),
        removeItem: (k: string) => void guardado.delete(k),
      };
      vi.stubGlobal('window', { localStorage, location: endereco });
      const lib = loadApp(path.join(APP_DIR, 'src', 'lib', 'chosen-plan.ts'), {
        platform: 'web',
        mocks: { '@clarevo/core': core, 'react-native-web/dist/exports/Platform': { __esModule: true, default: { OS: 'web' } } },
      });
      return { lib, guardado };
    }
    const AGORA = new Date('2026-11-27T15:00:00.000Z');

    it('guarda com o instante, devolve por 24 horas e depois ignora e apaga', () => {
      vi.useFakeTimers();
      vi.setSystemTime(AGORA);
      const { lib, guardado } = carregar({ pathname: '/criar-conta', search: '?plano=familia&periodo=anual' });
      lib.rememberChosenPlanFromLocation();
      expect(guardado.get(CHOSEN_PLAN_STORAGE_KEY)).toBe(`familia:anual@${AGORA.getTime()}`);
      vi.setSystemTime(AGORA.getTime() + CHOSEN_PLAN_MAX_AGE_MS - 60_000);
      expect(lib.peekChosenPlan()).toEqual({ plan: 'familiar', period: 'anual' });
      vi.setSystemTime(AGORA.getTime() + CHOSEN_PLAN_MAX_AGE_MS);
      expect(lib.peekChosenPlan()).toBeNull();
      expect(guardado.has(CHOSEN_PLAN_STORAGE_KEY)).toBe(false);
    });

    it('a escolha guardada antes (outra aba ou outra abertura) vale pelo instante dela; a velha e a do formato de antes saem ao ler', () => {
      vi.useFakeTimers();
      vi.setSystemTime(AGORA);
      const fresca = carregar();
      fresca.guardado.set(CHOSEN_PLAN_STORAGE_KEY, `individual@${AGORA.getTime() - 60 * 60 * 1000}`);
      expect(fresca.lib.peekChosenPlan()).toEqual({ plan: 'individual', period: null });
      const velha = carregar();
      velha.guardado.set(CHOSEN_PLAN_STORAGE_KEY, `familia:mensal@${AGORA.getTime() - CHOSEN_PLAN_MAX_AGE_MS - 1}`);
      expect(velha.lib.peekChosenPlan()).toBeNull();
      expect(velha.guardado.has(CHOSEN_PLAN_STORAGE_KEY)).toBe(false);
      const antiga = carregar();
      antiga.guardado.set(CHOSEN_PLAN_STORAGE_KEY, 'familia:anual');
      expect(antiga.lib.peekChosenPlan()).toBeNull();
      expect(antiga.guardado.has(CHOSEN_PLAN_STORAGE_KEY)).toBe(false);
    });

    it('ao entrar numa conta que já não escolhe plano (assinatura, Família de outra pessoa, benefício, cortesia), a escolha sai; no teste, fica', () => {
      for (const status of ['assinatura', 'familia', 'beneficio', 'cortesia', 'teste', 'leitura', 'pre_lancamento']) {
        const { lib, guardado } = carregar();
        lib.rememberChosenPlan({ plano: 'individual', periodo: 'mensal' });
        lib.forgetChosenPlanUnlessUseful(status);
        expect(guardado.has(CHOSEN_PLAN_STORAGE_KEY), status).toBe(chosenPlanStillUseful(status));
        expect(lib.peekChosenPlan() !== null, status).toBe(chosenPlanStillUseful(status));
      }
      // O acesso da conta, quando chega, passa por aí: na entrada e ao abrir o app, sem esperar a tela Assinatura.
      const acesso = ler('apps/app/src/state/access.ts');
      expect(acesso).toContain("import { forgetChosenPlanUnlessUseful } from '@/lib/chosen-plan';");
      expect(acesso).toMatch(/if \(status\) forgetChosenPlanUnlessUseful\(status\);/);
    });
  });

  it('o app guarda a escolha só no aparelho e a apaga depois de usar ou ao esquecer o aparelho; nada vai ao servidor', () => {
    const lib = ler('apps/app/src/lib/chosen-plan.ts');
    expect(lib).toContain('localStorage');
    expect(lib).not.toMatch(/repo\.|supabase|fetch\(/);
    expect(lib.match(/try \{/g)?.length).toBeGreaterThanOrEqual(4);
    expect(ler('apps/app/src/app/criar-conta.tsx')).toContain('rememberChosenPlan(params)');
    expect(ler('apps/app/src/app/entrar.tsx')).toContain('rememberChosenPlan(params)');
    expect(ler('apps/app/src/app/_layout.tsx')).toContain('rememberChosenPlanFromLocation()');
    expect(ler('apps/app/src/lib/device-forget.ts')).toContain('clearChosenPlan()');
    const tela = ler('apps/app/src/app/conta/assinatura.tsx');
    expect(tela).toContain('peekChosenPlan()');
    expect(tela).toContain('clearChosenPlan()');
    expect(CHOSEN_PLAN_TEXT.badge).toBe('O plano que você escolheu');
  });
});

describe('o link de cadastro do site abre Criar conta direto (27/11/2026)', () => {
  it('só o endereço de Criar conta vira destino, com a escolha do plano só quando ela é válida', () => {
    expect(signupEntryFrom('/criar-conta', '')).toBe('/criar-conta');
    expect(signupEntryFrom('/criar-conta/', '')).toBe('/criar-conta');
    expect(signupEntryFrom('/criar-conta', '?plano=familia&periodo=mensal')).toBe('/criar-conta?plano=familia&periodo=mensal');
    expect(signupEntryFrom('/criar-conta', '?plano=individual&periodo=anual')).toBe('/criar-conta?plano=individual&periodo=anual');
    expect(signupEntryFrom('/criar-conta', '?plano=individual')).toBe('/criar-conta?plano=individual');
    // Outros parâmetros ficam de fora; uma escolha inválida não segue, mas Criar conta abre do mesmo jeito.
    expect(signupEntryFrom('/criar-conta', '?plano=familia&periodo=anual&utm_source=site&email=ana%40exemplo.com')).toBe('/criar-conta?plano=familia&periodo=anual');
    expect(signupEntryFrom('/criar-conta', '?plano=empresa&periodo=anual')).toBe('/criar-conta');
    expect(signupEntryFrom('/criar-conta', '?plano=familia&plano=individual')).toBe('/criar-conta');
    // A raiz, Entrar e as demais telas seguem como antes (nenhum destino de cadastro).
    for (const path of ['/', '/entrar', '/boas-vindas', '/conta/assinatura', '/criar-conta/x', '/x/criar-conta', '/criar-contas', '/confirmar-email']) {
      expect(signupEntryFrom(path, '?plano=familia&periodo=mensal'), path).toBeNull();
    }
  });

  it('sem sessão: Entrar para retomar um destino; Criar conta pelo link do site; senão, as boas-vindas', () => {
    expect(signedOutScreen(false, null)).toBe('/boas-vindas');
    expect(signedOutScreen(false, '/criar-conta')).toBe('/criar-conta');
    expect(signedOutScreen(false, '/criar-conta?plano=familia&periodo=mensal')).toBe('/criar-conta?plano=familia&periodo=mensal');
    expect(signedOutScreen(true, null)).toBe('/entrar');
    expect(signedOutScreen(true, '/criar-conta')).toBe('/entrar');
  });

  it('o app lê o endereço uma vez, só na web, e a tela de carregamento usa o destino só sem sessão (com sessão, ele sai sem uso)', () => {
    const layout = ler('apps/app/src/app/_layout.tsx');
    expect(layout).toContain('signupEntryTarget.set(readSignupEntry());');
    expect(layout).toMatch(/function readSignupEntry\(\): string \| null \{\n  if \(Platform\.OS !== 'web'/);
    expect(layout).toContain('signupEntryFrom(window.location.pathname, window.location.search)');
    const carregando = ler('apps/app/src/app/carregando.tsx');
    expect(carregando).toContain('if (user) signupEntryTarget.take();');
    expect(carregando).toContain("status === 'sem-sessao') router.replace(signedOutScreen(afterLogin.pending(), signupEntryTarget.take())");
    // O destino guardado vale uma vez (lib/nav.ts de verdade, com o roteador de mentira).
    const { signupEntryTarget } = loadApp(path.join(APP_DIR, 'src', 'lib', 'nav.ts'), { platform: 'web', mocks: { '@clarevo/core': core, 'react-native': { Platform: { OS: 'web' } }, 'expo-router': { router: {} } } });
    expect(signupEntryTarget.take()).toBeNull();
    signupEntryTarget.set('/criar-conta?plano=familia&periodo=mensal');
    expect(signupEntryTarget.take()).toBe('/criar-conta?plano=familia&periodo=mensal');
    expect(signupEntryTarget.take()).toBeNull();
    // De Criar conta, voltar leva às boas-vindas quando não há tela antes, e "Já tenho conta" a Entrar, como antes.
    expect(ler('apps/app/src/components/auth-shell.tsx')).toContain("router.canGoBack() ? router.back() : router.replace('/boas-vindas')");
    expect(ler('apps/app/src/app/criar-conta.tsx')).toContain("router.replace('/entrar')");
  });
});

describe('Criar conta diz o teste grátis (item 2)', () => {
  it('a linha começa pelo texto das boas-vindas e é verdadeira com a compra fechada e aberta', () => {
    expect(signupTrialLine(false)).toBe('14 dias grátis, sem cartão. Por enquanto, o acesso é completo e nada é cobrado.');
    expect(signupTrialLine(true)).toBe('14 dias grátis, sem cartão. O plano você escolhe depois, no app.');
    for (const open of [false, true]) expect(signupTrialLine(open).startsWith(`${WELCOME_TEXT.trial}.`)).toBe(true);
    // Com a compra fechada, a frase é a da tela Assinatura com a compra fechada, sem "Assinatura em breve".
    expect(ACCESS_TEXT.notOpenYet.endsWith('Por enquanto, o acesso é completo e nada é cobrado.')).toBe(true);
    expect(SIGNUP_TEXT.trial).toBe(signupTrialLine(SUBSCRIBE_OPEN));
    expect(ler('apps/app/src/app/criar-conta.tsx')).toContain('note={SIGNUP_TEXT.trial}');
  });
});

describe('QA de 04/12/2026 (D-138): as boas-vindas e Criar conta dizem o mesmo sobre o teste grátis', () => {
  it('com a compra fechada, as boas-vindas dizem "Por enquanto, o acesso é completo e nada é cobrado.", a frase de Criar conta', () => {
    expect(SUBSCRIBE_OPEN).toBe(false);
    expect(welcomeTrialNote(false)).toBe('Por enquanto, o acesso é completo e nada é cobrado.');
    expect(WELCOME_TEXT.trialNote).toBe(welcomeTrialNote(SUBSCRIBE_OPEN));
    // A tela seguinte (Criar conta) começa pelo teste e termina na mesma frase: as duas telas seguidas não se contradizem.
    expect(signupTrialLine(false)).toBe(`${WELCOME_TEXT.trial}. ${welcomeTrialNote(false)}`);
    expect(WELCOME_TEXT.trialNote).not.toMatch(/sem assinar|vendo e exportando/);
    expect(ler('apps/app/src/app/boas-vindas.tsx')).toContain('{WELCOME_TEXT.trialNote}');
  });

  it('com a compra aberta (o dia do lançamento), o que acontece depois do teste, sem pressão (D-083)', () => {
    expect(welcomeTrialNote(true)).toBe('Depois, sem assinar, você continua vendo e exportando o que anotou.');
    expect(signupTrialLine(true)).toBe('14 dias grátis, sem cartão. O plano você escolhe depois, no app.');
    for (const open of [false, true]) expect(welcomeTrialNote(open)).not.toMatch(/[\u2013\u2014]|lançamento|em breve/i);
  });
});

describe('a compra na web e nas lojas (itens 3 e 5)', () => {
  it('antes dos botões, o que a página de pagamento do cartão pede, como diz docs/39 (nome, CPF, e-mail e o cartão)', () => {
    expect(WEB_SUBSCRIPTION_TEXT.paymentPageAsks).toBe('Na página de pagamento, você informa nome, CPF, e-mail e os dados do cartão.');
    expect(ler('docs/39_ASAAS.md')).toContain('Lá a pessoa informa nome, CPF, e-mail e o cartão (o Clarevo não coleta nada disso).');
  });

  it('o texto da renovação nas lojas não depende de o preço estar acima (o resumo do contrato vem antes dos planos)', () => {
    expect(STORE_SUBSCRIPTION_TEXT.autoRenew).not.toContain('acima');
    expect(STORE_SUBSCRIPTION_TEXT.autoRenew).toContain('com o preço mostrado no plano');
  });
});

describe('o próximo passo do plano Família (item 4)', () => {
  const NOW = new Date('2026-12-01T12:00:00.000Z');
  const paid: Access = { status: 'assinatura', plan: 'familiar', until: '2027-01-01T12:00:00.000Z', canWrite: true, provider: 'web', period: 'mensal' };
  const me = { personId: 'a', firstName: 'Ana', role: 'titular' as const, status: 'ativo' as const, isMe: true, joinedAt: '2026-12-01', leftAt: null };
  const family = (over: Partial<FamilyOverview> = {}): FamilyOverview =>
    ({ context: { id: 'f', name: 'Casa' }, role: 'titular', members: [me], invites: [], ...over }) as unknown as FamilyOverview;
  const invite = (over: Record<string, unknown> = {}) => ({ id: 'i', contextId: 'f', role: 'membro', createdBy: 'a', expiresAt: '2026-12-08T12:00:00.000Z', usedAt: null, cancelledAt: null, createdAt: '2026-12-01', ...over });

  it('sem Família, criar; titular sozinha e sem convite válido, convidar', () => {
    expect(familyPlanNextStep(paid, null, NOW)).toBe('criar');
    expect(familyPlanNextStep(paid, family(), NOW)).toBe('convidar');
    // Convite vencido, usado ou cancelado não conta.
    expect(familyPlanNextStep(paid, family({ invites: [invite({ expiresAt: '2026-11-30T12:00:00.000Z' })] as never }), NOW)).toBe('convidar');
    expect(familyPlanNextStep(paid, family({ invites: [invite({ cancelledAt: '2026-12-01' })] as never }), NOW)).toBe('convidar');
  });

  it('some com outra pessoa na Família, com um convite válido, sem ser titular ou enquanto a Família não foi lida', () => {
    const davi = { ...me, personId: 'b', firstName: 'Davi', role: 'membro' as const, isMe: false };
    expect(familyPlanNextStep(paid, family({ members: [me, davi] }), NOW)).toBeNull();
    expect(familyPlanNextStep(paid, family({ invites: [invite()] as never }), NOW)).toBeNull();
    expect(familyPlanNextStep(paid, family({ role: 'membro' }), NOW)).toBeNull();
    expect(familyPlanNextStep(paid, undefined, NOW)).toBeNull();
    // Quem saiu não conta como pessoa na Família.
    expect(familyPlanNextStep(paid, family({ members: [me, { ...davi, status: 'ex-membro' as const }] }), NOW)).toBe('convidar');
  });

  it('só com a assinatura Família em vigor da própria pessoa', () => {
    expect(familyPlanNextStep({ ...paid, plan: 'individual' }, null, NOW)).toBeNull();
    for (const status of ['teste', 'leitura', 'pre_lancamento', 'familia', 'beneficio', 'cortesia'] as const) {
      expect(familyPlanNextStep({ ...paid, status }, null, NOW), status).toBeNull();
    }
  });

  it('logo depois de assinar o Família no cartão durante o teste grátis (D-129: o banco segue dizendo "teste" até a primeira cobrança), também', () => {
    const trial: Access = { status: 'teste', plan: null, until: '2026-12-10T12:00:00.000Z', canWrite: true, provider: null };
    // A assinatura marcada para o fim do teste, lida do próprio direito no banco: janela de até 4 dias, a partir do dia da primeira cobrança.
    const marcada = core.parseOwnWebEntitlementsWithPlan([{ valid_from: '2026-12-10T03:00:00.000Z', valid_until: '2026-12-14T02:59:59.999Z', plan: 'familiar' }]);
    expect(marcada).toEqual([{ validFrom: '2026-12-10T03:00:00.000Z', validUntil: '2026-12-14T02:59:59.999Z', plan: 'familiar' }]);
    expect(core.pendingFirstCharge(marcada, NOW)).toBe('2026-12-10');
    const scheduled = core.pendingFirstChargePlan(marcada, NOW);
    expect(scheduled).toBe('familiar');
    expect(familyPlanNextStep(trial, null, NOW, scheduled)).toBe('criar');
    expect(familyPlanNextStep(trial, family(), NOW, scheduled)).toBe('convidar');
    // Com outra pessoa ou um convite válido, sem ser titular ou com a Família ainda não lida, nada (como depois de pagar).
    const davi = { ...me, personId: 'b', firstName: 'Davi', role: 'membro' as const, isMe: false };
    expect(familyPlanNextStep(trial, family({ members: [me, davi] }), NOW, scheduled)).toBeNull();
    expect(familyPlanNextStep(trial, family({ invites: [invite()] as never }), NOW, scheduled)).toBeNull();
    expect(familyPlanNextStep(trial, family({ role: 'membro' }), NOW, scheduled)).toBeNull();
    expect(familyPlanNextStep(trial, undefined, NOW, scheduled)).toBeNull();
    // Só o plano Família: o Individual marcado, sem assinatura marcada, cancelada no Asaas ou sem o plano na linha, nada.
    const individual = core.parseOwnWebEntitlementsWithPlan([{ valid_from: '2026-12-10T03:00:00.000Z', valid_until: '2026-12-14T02:59:59.999Z', plan: 'individual' }]);
    expect(familyPlanNextStep(trial, null, NOW, core.pendingFirstChargePlan(individual, NOW))).toBeNull();
    expect(familyPlanNextStep(trial, null, NOW)).toBeNull();
    expect(core.pendingFirstChargePlan(marcada, NOW, true)).toBeNull();
    expect(core.pendingFirstChargePlan(core.parseOwnWebEntitlementsWithPlan([{ valid_from: '2026-12-10T03:00:00.000Z', valid_until: '2026-12-14T02:59:59.999Z', plan: 'outro' }]), NOW)).toBeNull();
    // O leitor de antes (o da função do servidor) continua sem o plano; o do app lê as mesmas linhas, com o plano.
    expect(core.parseOwnWebEntitlements([{ valid_from: '2026-12-10T03:00:00.000Z', valid_until: '2026-12-14T02:59:59.999Z', plan: 'familiar' }])).toEqual([
      { validFrom: '2026-12-10T03:00:00.000Z', validUntil: '2026-12-14T02:59:59.999Z' },
    ]);
    expect(core.parseOwnWebEntitlementsWithPlan([null, { valid_from: 'ontem' }, 'x'])).toEqual([]);
    expect(core.parseOwnWebEntitlementsWithPlan('x')).toEqual([]);
    // Uma assinatura já paga (um mês) não é a marcada; o plano dela vem do próprio acesso, em "assinatura".
    expect(core.pendingFirstChargePlan(core.parseOwnWebEntitlementsWithPlan([{ valid_from: '2026-11-20T03:00:00.000Z', valid_until: '2026-12-21T02:59:59.999Z', plan: 'familiar' }]), NOW)).toBeNull();
    // O plano marcado só vale no teste: em só leitura, Família de outra pessoa, benefício ou cortesia, nada.
    for (const status of ['leitura', 'pre_lancamento', 'familia', 'beneficio', 'cortesia'] as const) {
      expect(familyPlanNextStep({ ...trial, status }, null, NOW, 'familiar'), status).toBeNull();
    }
    // A tela pede o plano junto com o começo e o fim do direito, e passa o plano marcado ao próximo passo.
    expect(ler('apps/app/src/lib/supabase-repository.ts')).toContain(".select('valid_from, valid_until, plan').eq('provider', 'web')");
    expect(ler('apps/app/src/lib/supabase-repository.ts')).toContain('return parseOwnWebEntitlementsWithPlan(data);');
    expect(ler('apps/app/src/app/conta/assinatura.tsx')).toContain('scheduledPlan={web.firstChargePlan}');
  });

  it('textos calmos, com o número de pessoas do plano, e a tela leva à criação e ao convite que já existem', () => {
    expect(FAMILY_PLAN_NEXT_TEXT.createTitle).toBe(`Crie a Família e convide até ${FAMILY_MAX_PEOPLE - 1} pessoas`);
    expect(FAMILY_MAX_PEOPLE - 1).toBe(5);
    for (const t of Object.values(FAMILY_PLAN_NEXT_TEXT)) expect(t).not.toMatch(FORBIDDEN);
    const tela = ler('apps/app/src/app/conta/assinatura.tsx');
    expect(tela).toContain("'/familia/nova'");
    expect(tela).toContain("'/familia/convidar'");
  });
});

describe('o app web instalado (item 7)', () => {
  it('a descrição do manifesto é o benefício concreto das boas-vindas, sem a frase antiga', () => {
    const manifest = JSON.parse(ler('apps/app/public/manifest.webmanifest')) as { description: string };
    expect(manifest.description).toBe(WELCOME_TEXT.subtitle);
    expect(manifest.description).not.toMatch(/educação financeira/);
  });
});

describe('textos novos sem termos vetados', () => {
  it('nada de travessão, expressão vetada, recomendação, pressão ou Plus', () => {
    for (const t of [SIGNUP_TEXT.trial, signupTrialLine(true), WEB_SUBSCRIPTION_TEXT.paymentPageAsks, STORE_SUBSCRIPTION_TEXT.autoRenew, ...Object.values(CHOSEN_PLAN_TEXT)]) {
      expect(t, t).not.toMatch(FORBIDDEN);
    }
  });
});
