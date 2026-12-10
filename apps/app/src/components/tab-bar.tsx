import { BAR_TEXT, INVESTMENT_TEXT, LEARN_UI_TEXT, TAB_LABEL_MAX_FONT_SCALE, barModeFor, barTabFor } from '@clarevo/core';
import { router, usePathname, useSegments } from 'expo-router';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import { ArrowLeftRight, BookOpen, Flag, House, TrendingUp, type LucideIcon } from 'lucide-react-native';
import { forwardRef, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type PressableProps, type ViewProps } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { FitTxt } from '@/components/ui';
import { useBarGlass } from '@/lib/bar-glass';
import { setBrowseBarInset, setTabBarInset } from '@/lib/bar-inset';
import { useShortLandscape, useWideLayout } from '@/lib/layout';
import { contaBelow, useNavState } from '@/lib/nav-state';
import { colors, floatShadowOpacity, fonts, radius } from '@/theme/tokens';

/**
 * Navegação: Resumo, Movimentos, Metas, Investir (D-093) e Aprender. "Movimentos" é o rótulo compacto; o nome acessível o contém
 * ("Movimentos do mês"; WCAG 2.5.3, rótulo no nome).
 * Aprender mantém o rótulo curto (quatro destinos do Primeiro Ciclo) e o nome acessível "Aprender e dúvidas", que
 * contém o rótulo visível (D-031(1); WCAG 2.5.3).
 */
export const TABS: { name: string; href: '/' | '/movimentacoes' | '/metas' | '/investimentos' | '/aprender'; label: string; a11y: string; icon: LucideIcon }[] = [
  { name: 'index', href: '/', label: 'Resumo', a11y: 'Resumo', icon: House },
  { name: 'movimentacoes', href: '/movimentacoes', label: 'Movimentos', a11y: 'Movimentos do mês', icon: ArrowLeftRight },
  { name: 'metas', href: '/metas', label: 'Metas', a11y: 'Metas', icon: Flag },
  // Investimentos (D-093): rótulo curto, para caber nas cinco abas a 320 px.
  { name: 'investimentos', href: '/investimentos', label: INVESTMENT_TEXT.tabLabel, a11y: INVESTMENT_TEXT.tabLabel, icon: TrendingUp },
  { name: 'aprender', href: '/aprender', label: LEARN_UI_TEXT.tabLabel, a11y: LEARN_UI_TEXT.tabA11y, icon: BookOpen },
];

type Tab = (typeof TABS)[number];

/**
 * Barra de baixo flutuante (D-138, pedido do Enzo de 04/12/2026, no jeito da barra nova do Instagram), no celular e na web estreita (a
 * versão para computador usa a barra lateral, `DesktopNav`): uma pílula que flutua por cima do conteúdo, afastada das bordas e acima da
 * área segura (o indicador de início do iPhone e a barra de gestos), mais baixa que a barra encaixada de antes (aba de 48 px em vez de 56,
 * sem descer dos 44 px de alvo) e de vidro na web (translúcida, com desfoque; `lib/bar-glass.ts`), com o conteúdo aparecendo por baixo.
 * A aba marcada ganha uma pílula suave atrás do ícone e do rótulo.
 */
export const FLOATING_BAR = {
  /** Altura de cada aba em pé (antes, 56). O ícone (22), o espaço (2) e o rótulo (linha de 18) cabem com folga, também a 1,3 vez. */
  tab: 48,
  /** Celular deitado: o ícone ao lado do rótulo, no alvo mínimo. */
  tabShort: 44,
  /** Respiro de dentro da pílula, em volta das abas (deitado, 2). */
  pad: 3,
  padShort: 2,
  /** Contorno da pílula, que a separa de um cartão branco por trás. */
  border: 1,
  /** Distância da pílula até a borda de baixo e os lados da tela (ou até a área segura, se ela for maior). */
  gap: 12,
  /** Dos lados, abaixo de 360 px de largura: os rótulos precisam do espaço. */
  gapNarrow: 8,
  /** Embaixo, com o celular deitado: a altura é curta. */
  gapShort: 6,
  /** A pílula acompanha a coluna de conteúdo (560 px) no tablet em pé e no celular deitado. */
  maxWidth: 560,
} as const;

/** Largura de "Movimentos", o rótulo mais longo, por px de letra (Manrope Bold, -0,1 de espaçamento: 70,4 px a 12 px; 61,5 a 10,5), com folga. */
const LONGEST_LABEL_PER_PX = 5.9;
/** Letras do rótulo, da maior para a menor (o iOS usa 10 pt nas barras de abas). */
const LABEL_SIZES = [12, 11, 10.5, 10] as const;

/**
 * Onde a pílula fica e a letra dos rótulos, pela largura da janela, pelo celular deitado e pela área segura (na web instalada no iPhone, o
 * indicador de início; deitado, também os lados do recorte da câmera). A letra é a maior em que "Movimentos" cabe inteiro na aba sem
 * encolher (12 px de 390 px para cima, 11 de 360, 10,5 de 340 e 10 em 320); com a letra grande do aparelho, o rótulo cresce até 1,3 vez
 * e encolhe para caber.
 */
export function floatingBarFrame(width: number, short: boolean, insets: Pick<EdgeInsets, 'bottom' | 'left' | 'right'>) {
  const side = width < 360 ? FLOATING_BAR.gapNarrow : FLOATING_BAR.gap;
  const left = Math.max(insets.left, side);
  const right = Math.max(insets.right, side);
  const bottom = Math.max(insets.bottom, short ? FLOATING_BAR.gapShort : FLOATING_BAR.gap);
  const pad = short ? FLOATING_BAR.padShort : FLOATING_BAR.pad;
  const pill = Math.min(width - left - right, FLOATING_BAR.maxWidth);
  const tab = (pill - 2 * (pad + FLOATING_BAR.border)) / TABS.length;
  // Deitado, o rótulo divide a aba com o ícone (22 px), o espaço entre os dois (6) e o respiro dos lados (4 + 4).
  const room = short ? tab - 22 - 6 - 8 : tab;
  const labelSize = LABEL_SIZES.find((s) => s * LONGEST_LABEL_PER_PX <= room) ?? LABEL_SIZES[LABEL_SIZES.length - 1];
  return { left, right, bottom, pad, labelSize };
}

function useFloatingBarFrame() {
  const { width } = useWindowDimensions();
  const short = useShortLandscape();
  const insets = useSafeAreaInsets();
  return { ...floatingBarFrame(width, short, insets), short };
}

/**
 * Aba de onde a pessoa saiu para uma tela de consulta (Contas a pagar, Calculadoras...). Fica só em memória: a barra das
 * telas de consulta marca essa aba, como a barra das abas faria.
 */
let lastTab: Tab['href'] | null = null;
const lastTabListeners = new Set<() => void>();
function setLastTab(href: Tab['href']) {
  if (lastTab === href) return;
  lastTab = href;
  lastTabListeners.forEach((l) => l());
}
const subscribeLastTab = (l: () => void) => {
  lastTabListeners.add(l);
  return () => void lastTabListeners.delete(l);
};
export const useLastTab = () => useSyncExternalStore(subscribeLastTab, () => lastTab, () => null);

type FaceProps = PressableProps & { focused: boolean; label: string; a11y: string; icon: LucideIcon };

/**
 * Botão da barra: o mesmo desenho nas abas e nas telas de consulta (ícone, rótulo curto, 48 px, aba marcada com a pílula suave). Com letra
 * grande (estudo de 25/11/2026, sinal 20: "Resu…", "Movi…"), o rótulo cresce até 1,3 vez e encolhe para caber, nunca com reticências, e
 * continua à vista em qualquer escala (revisão de 26/11/2026: sumir com o rótulo acima de 1,3 tirava o nome de quem mais precisa dele). No
 * iPhone, tocar e segurar a aba mostra o nome grande no centro da tela (o visualizador de conteúdo grande do sistema, como nas barras de
 * abas do próprio iOS); o nome acessível continua para o leitor de tela.
 */
/** O ícone das abas, em px. */
export const TAB_ICON_SIZE = 20;

const TabFace = forwardRef<View, FaceProps>(function TabFace({ focused, label, a11y, icon: Icon, ...props }, ref) {
  const color = focused ? colors.brandText : colors.textSecondary;
  // Celular deitado (revisão dos tamanhos de tela, 27/11/2026): o ícone ao lado do rótulo, em 44 px de altura, como nas barras de abas
  // deitadas dos próprios sistemas.
  const { labelSize, short } = useFloatingBarFrame();
  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: focused }}
      aria-selected={focused}
      {...(Platform.OS === 'ios' ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: label } : {})}
      style={(s) => [
        styles.button,
        short && styles.buttonShort,
        focused && styles.buttonActive,
        (s as { focused?: boolean }).focused && { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid' },
      ]}>
      {/* 20 px (eram 22): pedido do Enzo, 04/12/2026, "vamos precisar encolher um pouco os ícones", com a barra flutuante da D-138. */}
      <Icon size={TAB_ICON_SIZE} color={color} strokeWidth={focused ? 2.25 : 2} />
      <FitTxt variant="caption" color={color} style={[{ fontFamily: fonts.bold, fontSize: labelSize, letterSpacing: -0.1 }, short && { flexShrink: 1 }]} maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE} minimumFontScale={0.6}>
        {label}
      </FitTxt>
    </Pressable>
  );
});

type ButtonProps = TabTriggerSlotProps & { label: string; a11y: string; icon: LucideIcon };

export const TabButton = forwardRef<View, ButtonProps>(function TabButton({ isFocused, label, a11y, icon, ...props }, ref) {
  // A aba em foco vira a "aba de origem" das telas de consulta abertas por cima dela.
  useEffect(() => {
    const tab = TABS.find((t) => t.a11y === a11y);
    if (isFocused && tab) setLastTab(tab.href);
  }, [isFocused, a11y]);
  return <TabFace ref={ref} {...props} focused={!!isFocused} label={label} a11y={a11y} icon={icon} />;
});

/** Teclado aberto: a barra sai da frente dos campos (no celular). */
function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/** Marca da pílula na web (`data-barra`): "vidro" ou "opaca". O teste de telas confere o fundo e o desfoque de cada uma. */
const glassMark = (glass: boolean) => ({ dataSet: { barra: glass ? 'vidro' : 'opaca' } }) as object;

/**
 * A pílula flutuante, a mesma nas abas e nas telas de consulta: posição absoluta no fim da tela, por cima do conteúdo, com o afastamento
 * das bordas e da área segura. Fora da pílula (os lados e o respiro de baixo), o toque passa para o conteúdo de trás (`box-none`).
 * `onHeight` recebe quanto a barra ocupa a partir da borda de baixo da tela (lib/bar-inset).
 */
function FloatingBar({ children, onHeight, hidden = false, listProps }: { children: ReactNode; onHeight: (height: number) => void; hidden?: boolean; listProps?: ViewProps }) {
  const frame = useFloatingBarFrame();
  const glass = useBarGlass();
  return (
    <View
      style={[styles.float, { paddingLeft: frame.left, paddingRight: frame.right, paddingBottom: frame.bottom }, hidden && styles.hidden]}
      onLayout={(e: LayoutChangeEvent) => onHeight(e.nativeEvent.layout.height)}>
      {/* A mesma lista de abas nas duas barras, com o mesmo nome para o leitor de tela. */}
      <View
        {...listProps}
        {...glassMark(glass)}
        accessibilityRole="tablist"
        aria-label={BAR_TEXT.label}
        style={[styles.bar, { padding: frame.pad }, glass ? styles.glass : styles.solid]}>
        {children}
      </View>
    </View>
  );
}

/**
 * Barra das telas de consulta (D-039): as telas abertas por cima de uma aba (Calculadoras, Contas a pagar, detalhes) são
 * rotas fora do layout das abas e perdiam a barra. Esta barra, no layout da raiz, aparece em toda tela que o core
 * (`barModeFor`) classifica como de consulta e marca a aba de onde a pessoa veio. Formulários ficam sem barra: a ação
 * principal está no rodapé fixo. Tocar numa aba volta a ela, fechando as telas abertas por cima.
 */
export function BrowseTabBar() {
  const pathname = usePathname();
  const keyboard = useKeyboardVisible();
  const origin = useLastTab();
  // Versão para computador (a partir de 1024 px): a barra lateral (`DesktopNav`) faz este papel.
  const wide = useWideLayout();
  // Endereço que não existe (+not-found, e _sitemap, que mostra a mesma tela): tela de entrada, sem barra, com a saída no botão.
  const unmatched = useSegments().some((s) => s === '+not-found' || s === '_sitemap');
  const visible = !unmatched && barModeFor(pathname) === 'consulta' && !keyboard && !wide;
  // A área de Conta (e o que se abre dela) fica sem aba marcada, por qualquer caminho (estudo de 25/11/2026, sinal 21; core/navigation).
  const navState = useNavState();
  useEffect(() => {
    if (!visible) setBrowseBarInset(0);
  }, [visible]);
  useEffect(() => () => setBrowseBarInset(0), []);
  if (!visible) return null;
  const active = barTabFor(pathname, origin, contaBelow(navState));
  // Sobreposta ao fim da tela, no mesmo lugar da barra das abas: a pilha de telas não encolhe quando a barra surge, então não há barra
  // dupla nem salto na animação. A rolagem de cada tela reserva o espaço dela (lib/bar-inset).
  return (
    <FloatingBar onHeight={setBrowseBarInset}>
      {TABS.map((t) => (
        <TabFace key={t.name} focused={t.href === active} label={t.label} a11y={t.a11y} icon={t.icon} onPress={() => router.dismissTo(t.href)} />
      ))}
    </FloatingBar>
  );
}

/**
 * Os TabTrigger precisam ser filhos diretos de TabList dentro do layout de Tabs. `hidden`: na versão para computador, a barra lateral
 * navega; a lista continua montada (as abas existem para o roteador), mas fora da tela e do leitor de tela. Com o teclado aberto (no
 * celular), a barra sai da frente dos campos, como a das telas de consulta; a lista também continua montada.
 */
export function TabBar({ children, hidden = false, ...props }: TabListProps & { hidden?: boolean }) {
  const keyboard = useKeyboardVisible();
  useEffect(() => {
    if (hidden) setTabBarInset(0);
  }, [hidden]);
  useEffect(() => () => setTabBarInset(0), []);
  if (hidden) {
    return (
      <View style={{ display: 'none' }} aria-hidden>
        <View {...props}>{children}</View>
      </View>
    );
  }
  return (
    <FloatingBar onHeight={setTabBarInset} hidden={keyboard} listProps={props}>
      {children}
    </FloatingBar>
  );
}

const styles = StyleSheet.create({
  // A faixa do fim da tela onde a pílula flutua: só a pílula recebe o toque.
  float: { position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' },
  hidden: { display: 'none' },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: FLOATING_BAR.maxWidth,
    alignSelf: 'center',
    borderRadius: radius.pill,
    borderWidth: FLOATING_BAR.border,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOpacity: floatShadowOpacity,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  // Vidro (só na web; lib/bar-glass.ts): a superfície translúcida, com o conteúdo de trás desfocado.
  glass: { backgroundColor: colors.barGlass, backdropFilter: 'blur(20px) saturate(160%)' } as object,
  solid: { backgroundColor: colors.surface },
  button: { flex: 1, minHeight: FLOATING_BAR.tab, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 2 },
  // A aba marcada: a pílula suave, opaca, atrás do ícone e do rótulo (azul sobre azul claro, 4,90:1 no claro e 5,70:1 no escuro).
  buttonActive: { backgroundColor: colors.brandTint },
  // Celular deitado: o ícone e o rótulo lado a lado, com o alvo de 44 px.
  buttonShort: { minHeight: FLOATING_BAR.tabShort, flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
});
