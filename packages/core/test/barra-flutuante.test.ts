/// <reference types="node" />
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src';
import { CONTRAST_TEXT, GLASS_CONTRAST_PAIRS, contrastRatio, contrastTarget, hexToRgb, parseRgba, worstContrastOverGlass } from '../src';
import { darkColors, lightColors } from '../../../apps/app/src/theme/palettes';
import { APP_DIR, createHooksHarness, loadApp } from './app-sandbox';

/**
 * Barra de baixo flutuante (D-138, pedido do Enzo de 04/12/2026: "o instagram atualizou a barra de funcionalidades deles de feed. verifica
 * e vamos aplicar no nosso app"; aprovado: "pode aplicar a primeira, do jeito que você propôs"). A pílula flutua por cima do conteúdo,
 * afastada das bordas e acima da área segura, mais baixa (aba de 48 px, nunca abaixo de 44), de vidro na web (translúcida, com desfoque) e
 * opaca com "reduzir transparência", sem desfoque no navegador e no app nativo. As telas reservam o espaço dela no fim da rolagem. O
 * componente é montado com o React de mentira de `app-sandbox.ts`; a posição, o contraste sobre o conteúdo e a rolagem até o fim são
 * conferidos no navegador pelo roteiro (`scripts/e2e-web.js`, "Barra flutuante").
 */
const SRC = path.join(APP_DIR, 'src');
const icons = new Proxy({}, { get: () => () => null });
const PALETTES = { claro: lightColors, escuro: darkColors } as const;

/** Junta um estilo do React Native (lista, aninhado, com `false` e `null`) num objeto só. */
function flat(style: unknown): Record<string, any> {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flat));
  return style && typeof style === 'object' ? (style as Record<string, any>) : {};
}

type Insets = { top: number; bottom: number; left: number; right: number };

/** A barra montada: `which` escolhe a das telas de consulta (em /a-pagar, com Movimentos marcada) ou a das abas. */
function mountBar(opts: { which?: 'consulta' | 'abas'; width?: number; short?: boolean; glass?: boolean; insets?: Partial<Insets>; hidden?: boolean; palette?: Readonly<Record<string, string>> } = {}) {
  const { which = 'consulta', width = 390, short = false, glass = true, hidden = false, palette = lightColors } = opts;
  const insets = { top: 0, bottom: 0, left: 0, right: 0, ...opts.insets };
  const views: Record<string, any>[] = [];
  const tabs: Record<string, any>[] = [];
  const FitTxt = () => null;
  const setBrowseBarInset = vi.fn();
  const setTabBarInset = vi.fn();
  const harness = createHooksHarness();
  const react = { ...(harness.mocks.react as object), forwardRef: (fn: unknown) => fn, useSyncExternalStore: (_s: unknown, get: () => unknown) => get() };
  // Montada como no Android: na web, o Babel troca 'react-native' pelos arquivos do react-native-web. O vidro vem de `useBarGlass` (de
  // mentira aqui; o de verdade é testado abaixo, na web).
  const mod = loadApp(path.join(SRC, 'components', 'tab-bar.tsx'), {
    platform: 'android',
    mocks: {
      ...harness.mocks,
      react,
      '@clarevo/core': core,
      'expo-router': { router: { dismissTo: vi.fn() }, usePathname: () => '/a-pagar', useSegments: () => [] },
      'lucide-react-native': icons,
      'react-native': {
        Keyboard: { addListener: () => ({ remove: () => {} }) },
        Platform: { OS: 'android' },
        Pressable: (props: Record<string, any>) => {
          tabs.push(props);
          return null;
        },
        StyleSheet: { create: <T,>(s: T) => s },
        View: (props: Record<string, any>) => {
          views.push(props);
          return props.children ?? null;
        },
        useWindowDimensions: () => ({ width, height: short ? 390 : 844, fontScale: 1, scale: 2 }),
      },
      'react-native-safe-area-context': { useSafeAreaInsets: () => insets },
      '@/components/ui': { FitTxt },
      '@/lib/bar-glass': { useBarGlass: () => glass },
      '@/lib/bar-inset': { setBrowseBarInset, setTabBarInset },
      '@/lib/layout': { useShortLandscape: () => short, useWideLayout: () => false },
      '@/lib/nav-state': { contaBelow: core.contaBelow, useNavState: () => undefined },
      '@/theme/tokens': { colors: palette, fonts: { bold: 'Manrope_700Bold' }, radius: { pill: 999, md: 16 }, floatShadowOpacity: 0.12 },
    },
  });
  const app = harness.mount(() => {
    views.length = 0;
    tabs.length = 0;
    return which === 'consulta' ? mod.BrowseTabBar() : mod.TabBar({ hidden, children: null });
  });
  const float = () => views.find((v) => typeof v.onLayout === 'function')!;
  const pill = () => views.find((v) => v.accessibilityRole === 'tablist')!;
  const label = (props: Record<string, any>) => (props.children as { type: unknown; props: Record<string, any> }[]).find((c) => c && c.type === FitTxt)?.props;
  return { mod, app, views, tabs, float, pill, label, setBrowseBarInset, setTabBarInset };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('barra flutuante (D-138): posição e medidas', () => {
  const { mod, app } = mountBar();
  app.unmount();
  type Frame = { left: number; right: number; bottom: number; pad: number; labelSize: number };
  const frame = mod.floatingBarFrame as (w: number, short: boolean, insets: { bottom: number; left: number; right: number }) => Frame;
  const BAR = mod.FLOATING_BAR as { tab: number; tabShort: number; pad: number; padShort: number; border: number; gap: number; gapNarrow: number; gapShort: number; maxWidth: number };
  const none = { bottom: 0, left: 0, right: 0 };

  it('mais baixa que a barra encaixada (56 px), sem descer do alvo de 44 px, em pé e deitada', () => {
    expect(BAR.tab).toBe(48);
    expect(BAR.tab).toBeLessThan(56);
    expect(BAR.tab).toBeGreaterThanOrEqual(44);
    expect(BAR.tabShort).toBe(44);
    // A pílula inteira em pé: 48 + 2 × (3 + 1) = 56 px (a barra encaixada ocupava 73).
    expect(BAR.tab + 2 * (BAR.pad + BAR.border)).toBe(56);
  });

  it('afastada 12 px da borda de baixo e dos lados (8 px dos lados abaixo de 360 px; deitado, 6 embaixo)', () => {
    expect(frame(390, false, none)).toMatchObject({ left: 12, right: 12, bottom: 12, pad: 3 });
    expect(frame(430, false, none)).toMatchObject({ left: 12, right: 12, bottom: 12 });
    expect(frame(360, false, none)).toMatchObject({ left: 12, right: 12, bottom: 12 });
    expect(frame(320, false, none)).toMatchObject({ left: 8, right: 8, bottom: 12 });
    expect(frame(844, true, none)).toMatchObject({ left: 12, right: 12, bottom: 6, pad: 2 });
  });

  it('na web instalada no iPhone, acima do indicador de início (área segura de 34 px) e, deitado, longe do recorte da câmera', () => {
    expect(frame(390, false, { bottom: 34, left: 0, right: 0 })).toMatchObject({ bottom: 34, left: 12, right: 12 });
    expect(frame(844, true, { bottom: 21, left: 47, right: 47 })).toMatchObject({ bottom: 21, left: 47, right: 47 });
  });

  it('"Movimentos", o rótulo mais longo, cabe inteiro na aba com a letra de cada largura (12 px de 390 para cima, 10 em 320)', () => {
    const sizes = Object.fromEntries([320, 340, 360, 375, 390, 430].map((w) => [w, frame(w, false, none).labelSize]));
    expect(sizes).toEqual({ 320: 10, 340: 10.5, 360: 11, 375: 11, 390: 12, 430: 12 });
    // Medido no navegador (Manrope Bold, -0,1 de espaçamento): 70,4 px a 12, 64,4 a 11, 61,5 a 10,5 e 58,6 a 10.
    const measured: Record<number, number> = { 12: 70.4, 11: 64.4, 10.5: 61.5, 10: 58.6 };
    for (const w of [320, 340, 359, 360, 375, 390, 414, 430]) {
      const f = frame(w, false, none);
      const tab = (Math.min(w - f.left - f.right, BAR.maxWidth) - 2 * (f.pad + BAR.border)) / 5;
      expect(measured[f.labelSize]!, `${w} px`).toBeLessThanOrEqual(tab);
    }
    // Deitado, o rótulo fica ao lado do ícone, também com 12 px (a pílula vai até 560 px).
    expect(frame(667, true, none).labelSize).toBe(12);
  });
});

describe('barra flutuante (D-138): a pílula', () => {
  it('fica por cima do conteúdo, no fim da tela, e só a pílula recebe o toque (fora dela, o toque passa para o conteúdo)', () => {
    const { float, app } = mountBar();
    expect(flat(float().style)).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'box-none', paddingLeft: 12, paddingRight: 12, paddingBottom: 12 });
    app.unmount();
  });

  it('é uma lista de abas com o nome de sempre, cantos de pílula, contorno, sombra e no máximo 560 px', () => {
    const { pill, tabs, app } = mountBar();
    const p = pill();
    expect(p['aria-label']).toBe(core.BAR_TEXT.label);
    expect(flat(p.style)).toMatchObject({ flexDirection: 'row', borderRadius: 999, borderWidth: 1, borderColor: lightColors.border, maxWidth: 560, padding: 3 });
    expect(flat(p.style).shadowOpacity).toBeGreaterThan(0);
    expect(tabs.map((t) => t.accessibilityLabel)).toEqual(['Resumo', 'Movimentos do mês', 'Metas', 'Investir', 'Aprender e dúvidas']);
    app.unmount();
  });

  for (const [name, palette] of Object.entries(PALETTES)) {
    it(`${name}: de vidro na web (a superfície translúcida, com desfoque) e opaca sem o vidro`, () => {
      const glass = mountBar({ palette });
      expect(flat(glass.pill().style)).toMatchObject({ backgroundColor: palette.barGlass });
      expect(flat(glass.pill().style).backdropFilter).toMatch(/^blur\(20px\)/);
      expect(glass.pill().dataSet).toEqual({ barra: 'vidro' });
      glass.app.unmount();
      const solid = mountBar({ palette, glass: false });
      expect(flat(solid.pill().style).backgroundColor).toBe(palette.surface);
      expect(flat(solid.pill().style).backdropFilter).toBeUndefined();
      expect(solid.pill().dataSet).toEqual({ barra: 'opaca' });
      solid.app.unmount();
    });
  }

  it('a aba marcada ganha a pílula suave (azul claro, cantos redondos) atrás do ícone e do rótulo; as outras ficam sem fundo', () => {
    const { tabs, app } = mountBar();
    const styles = tabs.map((t) => flat(t.style({ pressed: false })));
    expect(tabs.map((t) => t['aria-selected'])).toEqual([false, true, false, false, false]);
    expect(styles[1]).toMatchObject({ backgroundColor: lightColors.brandTint, borderRadius: 999, minHeight: 48 });
    for (const i of [0, 2, 3, 4]) expect(styles[i]!.backgroundColor, String(i)).toBeUndefined();
    app.unmount();
  });

  it('a letra do rótulo segue a largura (12 px em 390, 10 em 320), com o teto de 1,3 vez da letra grande', () => {
    const wide = mountBar({ width: 390 });
    expect(wide.tabs.map((t) => flat(wide.label(t)!.style).fontSize)).toEqual([12, 12, 12, 12, 12]);
    wide.app.unmount();
    const narrow = mountBar({ width: 320 });
    expect(narrow.tabs.map((t) => flat(narrow.label(t)!.style).fontSize)).toEqual([10, 10, 10, 10, 10]);
    for (const t of narrow.tabs) expect(narrow.label(t)!.maxFontSizeMultiplier).toBe(core.TAB_LABEL_MAX_FONT_SCALE);
    narrow.app.unmount();
  });

  it('a barra das telas de consulta e a das abas informam quanto ocupam no fim da tela (lib/bar-inset)', () => {
    const browse = mountBar({ insets: { bottom: 34 } });
    expect(flat(browse.float().style).paddingBottom).toBe(34);
    browse.float().onLayout({ nativeEvent: { layout: { height: 90 } } });
    expect(browse.setBrowseBarInset).toHaveBeenLastCalledWith(90);
    browse.app.unmount();
    expect(browse.setBrowseBarInset).toHaveBeenLastCalledWith(0);

    const tabsBar = mountBar({ which: 'abas' });
    tabsBar.float().onLayout({ nativeEvent: { layout: { height: 68 } } });
    expect(tabsBar.setTabBarInset).toHaveBeenLastCalledWith(68);
    expect(tabsBar.pill().accessibilityRole).toBe('tablist');
    tabsBar.app.unmount();
    expect(tabsBar.setTabBarInset).toHaveBeenLastCalledWith(0);

    // Na versão para computador, a barra das abas some (a lista continua montada) e não ocupa nada.
    const hidden = mountBar({ which: 'abas', hidden: true });
    expect(hidden.setTabBarInset).toHaveBeenLastCalledWith(0);
    expect(hidden.views.some((v) => flat(v.style).display === 'none')).toBe(true);
    hidden.app.unmount();
  });
});

describe('barra flutuante (D-138): o vidro só na web, sem "reduzir transparência"', () => {
  /** `useBarGlass` montado com o navegador de mentira: suporte a `backdrop-filter` e a preferência de transparência. */
  function mountGlass(platform: 'web' | 'ios' | 'android', { supports = true, reduced = false } = {}) {
    const listeners = new Set<() => void>();
    const media = {
      matches: reduced,
      addEventListener: (_: string, l: () => void) => listeners.add(l),
      removeEventListener: (_: string, l: () => void) => listeners.delete(l),
    };
    const queries: string[] = [];
    vi.stubGlobal('CSS', { supports: (prop: string) => supports && /backdrop-filter$/.test(prop) });
    vi.stubGlobal('window', { matchMedia: (q: string) => (queries.push(q), media) });
    const harness = createHooksHarness();
    const Platform = { OS: platform };
    const mod = loadApp(path.join(SRC, 'lib', 'bar-glass.ts'), { platform, mocks: { ...harness.mocks, 'react-native': { Platform }, 'react-native-web/dist/exports/Platform': Platform } });
    let glass: boolean | null = null;
    const app = harness.mount(() => {
      glass = mod.useBarGlass();
      return null;
    });
    const change = (next: boolean) => {
      media.matches = next;
      listeners.forEach((l) => l());
    };
    return { get: () => glass, change, app, listeners, queries };
  }

  it('na web com desfoque, vidro; com "reduzir transparência", opaca, também quando a preferência muda com o app aberto', async () => {
    const m = mountGlass('web');
    expect(m.get()).toBe(true);
    expect(m.queries).toContain('(prefers-reduced-transparency: reduce)');
    m.change(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(m.get()).toBe(false);
    m.change(false);
    await new Promise((r) => setTimeout(r, 0));
    expect(m.get()).toBe(true);
    m.app.unmount();
    expect(m.listeners.size).toBe(0);
    const reduced = mountGlass('web', { reduced: true });
    expect(reduced.get()).toBe(false);
    reduced.app.unmount();
  });

  it('opaca no navegador sem backdrop-filter e no app nativo (sem expo-blur)', () => {
    const old = mountGlass('web', { supports: false });
    expect(old.get()).toBe(false);
    old.app.unmount();
    for (const platform of ['ios', 'android'] as const) {
      const native = mountGlass(platform);
      expect(native.get(), platform).toBe(false);
      native.app.unmount();
    }
  });
});

describe('barra flutuante (D-138): o espaço da barra no fim da rolagem', () => {
  function loadInset() {
    let inTabs = false;
    const mod = loadApp(path.join(SRC, 'lib', 'bar-inset.ts'), {
      platform: 'web',
      mocks: {
        'react/compiler-runtime': { c: (size: number) => Array.from({ length: size }, () => Symbol.for('react.memo_cache_sentinel')) },
        react: {
          createContext: (value: unknown) => ({ value }),
          useContext: () => inTabs,
          useSyncExternalStore: (_s: unknown, get: () => unknown) => get(),
        },
      },
    });
    return { mod, setInTabs: (v: boolean) => void (inTabs = v) };
  }

  it('as telas das abas reservam o espaço da barra das abas; as outras, o da barra das telas de consulta', () => {
    const { mod, setInTabs } = loadInset();
    mod.setTabBarInset(68.4);
    mod.setBrowseBarInset(0);
    setInTabs(true);
    expect(mod.useBarInset()).toBe(68);
    setInTabs(false);
    expect(mod.useBarInset()).toBe(0);
    mod.setBrowseBarInset(90);
    expect(mod.useBarInset()).toBe(90);
    // Uma aba coberta por uma tela de consulta continua com o espaço da barra das abas.
    setInTabs(true);
    expect(mod.useBarInset()).toBe(68);
    mod.setTabBarInset(-3);
    expect(mod.useBarInset()).toBe(0);
    expect(mod.TabScreenContext).toEqual({ value: false });
  });
});

describe('barra flutuante (D-138): contraste sobre qualquer conteúdo por trás do vidro', () => {
  it('a conta do pior caso: vidro opaco é o contraste comum; cor no meio do intervalo cai para 1:1', () => {
    expect(parseRgba('rgba(29,43,84,0.9)')).toEqual({ rgb: [29, 43, 84], alpha: 0.9 });
    expect(() => parseRgba('rgba(300,0,0,0.5)')).toThrow();
    expect(worstContrastOverGlass('#17223B', 'rgba(255,255,255,1)')).toBeCloseTo(contrastRatio('#17223B', '#FFFFFF'), 10);
    // O cinza médio cai entre o vidro branco a 50% sobre o preto e sobre o branco: algum conteúdo o apaga.
    expect(worstContrastOverGlass('#BBBBBB', 'rgba(255,255,255,0.5)')).toBe(1);
  });

  for (const [name, palette] of Object.entries(PALETTES)) {
    it(`${name}: o vidro é a superfície do tema com 80 a 90% de opacidade`, () => {
      const { rgb, alpha } = parseRgba(palette.barGlass);
      expect(rgb).toEqual(hexToRgb(palette.surface));
      expect(alpha).toBeGreaterThanOrEqual(0.8);
      expect(alpha).toBeLessThanOrEqual(0.9);
    });

    it(`${name}: rótulos e ícones das abas não marcadas (4,5:1 e 3:1) e o anel de foco (3:1) passam com qualquer conteúdo por trás`, () => {
      const failing = GLASS_CONTRAST_PAIRS.map((p) => ({ p, ratio: worstContrastOverGlass(palette[p.fg as keyof typeof palette], palette[p.glass as keyof typeof palette]) }))
        .filter(({ p, ratio }) => ratio < contrastTarget(p.kind))
        .map(({ p, ratio }) => `${p.use}: ${ratio.toFixed(2)}`);
      expect(failing).toEqual([]);
      // Os rótulos em texto normal: o pior caso fica em 4,5:1 ou mais nos dois temas (claro 5,17; escuro 4,88).
      expect(worstContrastOverGlass(palette.textSecondary, palette.barGlass)).toBeGreaterThanOrEqual(CONTRAST_TEXT);
      // A aba marcada fica sobre a pílula opaca: azul sobre azul claro.
      expect(contrastRatio(palette.brandText, palette.brandTint)).toBeGreaterThanOrEqual(CONTRAST_TEXT);
    });
  }

  it('os valores do pior caso, como ficam nos comentários das paletas', () => {
    expect(worstContrastOverGlass(lightColors.textSecondary, lightColors.barGlass)).toBeCloseTo(5.17, 2);
    expect(worstContrastOverGlass(darkColors.textSecondary, darkColors.barGlass)).toBeCloseTo(4.88, 2);
  });
});
