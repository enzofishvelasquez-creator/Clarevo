import { DEMO_PILL_MAX_FONT_SCALE, clampedLines, formatBRL, maskMoneyEdit, moneyTextOnBlur } from '@clarevo/core';
import { Check, Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { Children, forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode, type Ref } from 'react';
import {
  FlatList,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewProps,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBarInset } from '@/lib/bar-inset';
import { STORE_CAPTURE } from '@/lib/capture';
import { WIDE_GUTTER, WIDE_TAB_MAX, useWideLayout } from '@/lib/layout';
import { HIDDEN_MONEY, HIDDEN_MONEY_A11Y, maskMoneyLabel, maskMoneyText, spokenText, useValuesHidden } from '@/lib/privacy';
import { yearA11y, yearA11yLabel } from '@/lib/years';
import { cardShadowOpacity, colors, fonts, motion, radius, space, tabular, type } from '@/theme/tokens';

type Variant = keyof typeof type;

/** "R$" e "≈" nunca ficam sozinhos no fim da linha: o espaço depois deles vira não separável (só no texto mostrado). */
const glueMoney = (children: ReactNode) =>
  Children.map(children, (c) => (typeof c === 'string' ? c.replace(/(R\$|≈) /g, '$1\u00a0') : c));

export function Txt({ variant = 'body', color = colors.text, style, children, ...props }: TextProps & { variant?: Variant; color?: string; ref?: Ref<Text> }) {
  return (
    <Text {...props} style={[type[variant], { color }, style]}>
      {glueMoney(children)}
    </Text>
  );
}

/**
 * Na web, o texto de uma linha diminui para caber, como o `adjustsFontSizeToFit` do celular (que a web não tem): o texto é medido e o
 * próprio elemento ganha `zoom`, sem mudar a fonte pedida pela tela. Mede de novo quando a caixa muda (largura da tela, letra maior) e
 * quando o texto muda. A medida roda no quadro seguinte, fora do aviso de tamanho. No celular, não faz nada.
 */
function useWebFit(min: number, content: unknown) {
  const ref = useRef<Text>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const fit = () => {
      frame = 0;
      el.style.zoom = '';
      const box = el.clientWidth;
      const need = el.scrollWidth;
      if (box > 0 && need > box + 0.5) el.style.zoom = String(Math.max(min, Math.floor((box / need) * 1000) / 1000));
    };
    fit();
    const observer = new ResizeObserver(() => {
      if (!frame) frame = requestAnimationFrame(fit);
    });
    observer.observe(el);
    if (el.parentElement) observer.observe(el.parentElement);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [min, content]);
  return ref;
}

/**
 * Texto de uma linha só que diminui a letra para caber (estudo de 25/11/2026, sinal 20): um valor em reais nunca quebra no meio
 * ("R$ 2.100 / ,00") nem termina em "…", também com a letra grande do aparelho. No celular, `adjustsFontSizeToFit` com
 * `minimumFontScale`; na web, `useWebFit`. O texto tem de caber na largura do pai (numa linha com outro texto, sem `flexShrink: 0`).
 */
export function FitTxt({ minimumFontScale = 0.5, style, children, ...props }: Omit<ComponentProps<typeof Txt>, 'ref'> & { minimumFontScale?: number }) {
  const ref = useWebFit(minimumFontScale, children);
  return (
    <Txt {...props} ref={ref} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={minimumFontScale} style={[styles.fit, style]}>
      {children}
    </Txt>
  );
}

/**
 * Linhas que um título de lista pode ocupar. Com letra grande no aparelho (escala de fonte acima de 1), ele quebra quanto precisar:
 * terminar em "…" esconderia parte do nome (a legenda da linha já quebra sem limite). Na web a escala é sempre 1, então vale o limite.
 */
export const clampLines = (lines: number): number | undefined => clampedLines(lines, PixelRatio.getFontScale());

/**
 * Valor em reais, numa linha só que diminui a letra para caber (`FitTxt`): nos cards e nas listas, o valor nunca quebra no meio. Com
 * valores ocultos (lib/privacy.ts), mostra "R$ ••••" e o leitor de tela diz "valor oculto".
 */
export function Money({
  cents,
  variant = 'amount',
  color = colors.text,
  style,
  accessibilityLabel,
  ...props
}: TextProps & { cents: number; variant?: Variant; color?: string }) {
  const hidden = useValuesHidden();
  const label = hidden ? (accessibilityLabel ? maskMoneyLabel(accessibilityLabel, true) : HIDDEN_MONEY_A11Y) : accessibilityLabel;
  return (
    <FitTxt variant={variant} color={color} style={[tabular, style]} {...props} accessibilityLabel={label}>
      {hidden ? HIDDEN_MONEY : formatBRL(cents)}
    </FitTxt>
  );
}

/**
 * Valor de destaque (o topo do Resumo, a meta, a fatura): uma linha só, que diminui a letra para caber na largura (`FitTxt`), também com a
 * letra grande do aparelho, que faz o texto crescer até 1,4 vez. `minSize` é o menor tamanho, no celular, sem a letra grande.
 */
export function FitMoney({ cents, color = colors.text, maxSize = 36, minSize = 22 }: { cents: number; color?: string; maxSize?: number; minSize?: number }) {
  const hidden = useValuesHidden();
  const text = hidden ? HIDDEN_MONEY : formatBRL(cents);
  return (
    <View style={{ alignSelf: 'stretch' }}>
      <FitTxt
        variant="hero"
        color={color}
        style={[tabular, { fontSize: maxSize, lineHeight: Math.round(maxSize * 1.22) }]}
        maxFontSizeMultiplier={1.4}
        minimumFontScale={Math.min(0.5, minSize / maxSize)}
        accessibilityLabel={hidden ? HIDDEN_MONEY_A11Y : undefined}>
        {text}
      </FitTxt>
    </View>
  );
}

/**
 * Estilo do conteúdo de uma tela que rola (`Screen` e `ScreenList`): limite de largura, respiro de baixo com a área segura e, nas abas e
 * nas telas de consulta, o espaço da barra de baixo flutuante, sobreposta ao fim da tela (D-138).
 */
function useScreenContentStyle(contentStyle: StyleProp<ViewStyle> | undefined, bottomInset: boolean, wide: boolean | undefined) {
  const insets = useSafeAreaInsets();
  // Barra flutuante (a das abas nas telas das abas, a das telas de consulta nas outras): já inclui a área segura de baixo e o respiro
  // da barra. Soma-se ao respiro de baixo que a tela já tem (o `padding` de `contentStyle` ou o padrão), por último, para o último item
  // rolar até ficar inteiro acima da barra.
  const barInset = useBarInset();
  const own = StyleSheet.flatten(contentStyle) as ViewStyle | undefined;
  const ownBottom = own?.paddingBottom ?? own?.paddingVertical ?? own?.padding;
  const underBar = bottomInset && barInset > 0 ? { paddingBottom: barInset + (typeof ownBottom === 'number' ? ownBottom : space[10]) } : null;
  // Versão para computador: as telas de consulta usam até 760 px (dentro do painel dos formulários, que tem 560, o limite não muda nada).
  const desktop = useWideLayout();
  return [!wide && styles.screenContent, !wide && desktop && { maxWidth: WIDE_TAB_MAX }, bottomInset && { paddingBottom: insets.bottom + space[10] }, contentStyle, underBar];
}

export function Screen({
  children,
  contentStyle,
  bottomInset = true,
  wide,
  scrollRef,
  onScroll,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: boolean;
  /** Sem limite de largura (o cabeçalho ocupa a tela inteira; use Body para o conteúdo). */
  wide?: boolean;
  /** Acesso à rolagem (por exemplo, para voltar ao topo). */
  scrollRef?: Ref<ScrollView>;
  /** A posição da rolagem, em px, a cada movimento (para uma tela decidir se algo já está à vista). */
  onScroll?: (offsetY: number) => void;
}) {
  const content = useScreenContentStyle(contentStyle, bottomInset, wide);
  const gutter = useWideLayout() ? styles.screenGutter : null;
  return (
    <ScrollView
      ref={scrollRef}
      onScroll={onScroll ? (e) => onScroll(e.nativeEvent.contentOffset.y) : undefined}
      scrollEventThrottle={onScroll ? 64 : undefined}
      style={[styles.screen, gutter]}
      contentContainerStyle={content}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/**
 * Tela que rola numa lista virtualizada (D-062 item 5): o cabeçalho e o que vem antes da lista ficam em `header`, o que vem depois
 * em `footer`, e a lista monta só as linhas perto da área visível. O `Screen` (ScrollView) monta tudo de uma vez, o que pesa em
 * celular simples com centenas de linhas. Não se põe uma FlatList dentro de um `Screen`: a lista aninhada monta tudo do mesmo jeito.
 * Cada item é uma linha inteira; use `ListCell` para limitar a largura a 560 px e `CardSlice` para desenhar o cartão em pedaços.
 */
export function ScreenList<T>({
  data,
  renderItem,
  keyExtractor,
  extraData,
  header,
  footer,
  contentStyle,
  bottomInset = true,
  wide,
}: {
  data: readonly T[];
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
  /** O que a linha usa além do item (a lista só monta de novo a linha quando o item ou isto muda). */
  extraData?: unknown;
  header?: ReactElement | null;
  footer?: ReactElement | null;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: boolean;
  wide?: boolean;
}) {
  const content = useScreenContentStyle(contentStyle, bottomInset, wide);
  const gutter = useWideLayout() ? styles.screenGutter : null;
  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      extraData={extraData}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      style={[styles.screen, gutter]}
      contentContainerStyle={content}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={LIST_INITIAL_ROWS}
      maxToRenderPerBatch={LIST_BATCH_ROWS}
      windowSize={LIST_WINDOW}
      updateCellsBatchingPeriod={LIST_BATCH_MS}
    />
  );
}

/**
 * Linhas montadas de início, por lote, o intervalo entre lotes (ms) e a janela (em telas de altura) da lista virtualizada. Medido no
 * Chromium com a CPU 4x mais lenta e 500 lançamentos (docs/19): lotes pequenos espalham o trabalho em quadros curtos; lotes de 14
 * linhas e janela de 7 telas travavam quadros de 90 ms.
 */
const LIST_INITIAL_ROWS = 12;
const LIST_BATCH_ROWS = 6;
const LIST_BATCH_MS = 30;
const LIST_WINDOW = 5;

/** Uma linha de `ScreenList` com a largura do `Body` (560 px, centralizada, margem de 24 px dos lados). */
export function ListCell({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  // Versão para computador: a mesma largura e a mesma margem do `Body` das abas e das telas de consulta (760 px, WIDE_GUTTER).
  const wide = useWideLayout();
  return <View style={[styles.listCell, wide && { maxWidth: WIDE_TAB_MAX, paddingHorizontal: WIDE_GUTTER }, style]}>{children}</View>;
}

/**
 * Um pedaço do cartão de uma lista longa: o `Card` branco inteiro não cabe numa linha só, então o primeiro pedaço leva os cantos de
 * cima e o respiro de cima, o último leva os de baixo. Sem a sombra do `Card` (a sombra de cada pedaço riscaria o vizinho).
 */
export function CardSlice({ first, last, children, style }: { first?: boolean; last?: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.slice, first && styles.sliceFirst, last && styles.sliceLast, style]}>{children}</View>;
}

/** Conteúdo das abas abaixo do cabeçalho de ponta a ponta: limitado a 560 px e centralizado. */
export function Body({ children, style, onLayout }: { children: ReactNode; style?: StyleProp<ViewStyle>; onLayout?: ViewProps['onLayout'] }) {
  // Versão para computador: as abas usam mais da largura (o Resumo, em painel, passa o próprio limite em `style`), com a margem dos lados
  // de todas as telas (WIDE_GUTTER), para os cartões alinharem com o cartão azul de cima.
  const wide = useWideLayout();
  return (
    <View style={[styles.body, wide && { maxWidth: WIDE_TAB_MAX, paddingTop: space[8], paddingHorizontal: WIDE_GUTTER }, style]} onLayout={onLayout}>
      {children}
    </View>
  );
}

export function TopInset({ color }: { color: string }) {
  const insets = useSafeAreaInsets();
  return <View style={{ height: insets.top, backgroundColor: color }} />;
}

/**
 * O bloco colorido de um ícone (12/11/2026, no estilo da tela Assinatura): fundo azul claro com o ícone azul ou, em `lime`, lima claro
 * com o ícone escuro. Só decoração: o nome de quem o usa vem escrito ao lado.
 */
export function IconBlock({ icon: Icon, lime = false, size = 40 }: { icon: LucideIcon; lime?: boolean; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: lime ? colors.accentTint : colors.brandTint }}>
      <Icon size={Math.round(size / 2)} color={lime ? colors.text : colors.brandText} strokeWidth={2.25} aria-hidden />
    </View>
  );
}

/** Marca do cartão na web (`data-card`): o teste de telas confere que nenhum cartão encosta em outro ou fica por cima dele. */
const CARD_MARK = { dataSet: { card: '1' } } as object;

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]} {...CARD_MARK}>
      {children}
    </View>
  );
}

/** Resposta ao toque: leve redução de escala em 120 ms (CL-V008). Com "reduzir movimento", não escala. */
function usePressScale() {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      if (!reduced) scale.value = withTiming(0.98, { duration: motion.press });
    },
    onPressOut: () => {
      scale.value = reduced ? 1 : withTiming(1, { duration: motion.press });
    },
  };
}

type ButtonTone = 'brand' | 'soft' | 'danger' | 'ghost' | 'onBrand' | 'onBrandSoft';

const TONES: Record<ButtonTone, { bg: string; bgPressed: string; fg: string }> = {
  brand: { bg: colors.brand, bgPressed: colors.brandPressed, fg: colors.textOnBrand },
  soft: { bg: colors.brandTint, bgPressed: colors.brandTintPressed, fg: colors.brandText },
  danger: { bg: colors.surface, bgPressed: colors.errorTint, fg: colors.error },
  ghost: { bg: 'transparent', bgPressed: colors.brandTint, fg: colors.brandText },
  onBrand: { bg: 'transparent', bgPressed: colors.onBrandPressed, fg: colors.textOnBrand },
  // Botão suave dentro de um cartão azul (reserva, plano de guardar): claro também no modo escuro, com o azul da marca.
  onBrandSoft: { bg: colors.onBrandSoft, bgPressed: colors.onBrandSoftPressed, fg: colors.brand },
};

export function Button({
  label,
  icon: Icon,
  tone = 'brand',
  busyLabel,
  busy,
  compact,
  style,
  onPressIn,
  onPressOut,
  ...props
}: PressableProps & {
  /** Para mover o foco até o botão (ex.: depois de um aviso que aponta para ele). Passa direto ao Pressable. */
  ref?: Ref<View>;
  label: string;
  icon?: LucideIcon;
  tone?: ButtonTone;
  busy?: boolean;
  busyLabel?: string;
  /** Botões lado a lado em telas estreitas: 48 px de altura e margens internas menores (o alvo continua com 44 px ou mais). */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = TONES[tone];
  const disabled = props.disabled || busy;
  const press = usePressScale();
  return (
    <Animated.View style={[press.style, styles.buttonWrap, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled, busy: !!busy }}
        {...props}
        disabled={disabled}
        onPressIn={(e) => {
          press.onPressIn();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          press.onPressOut();
          onPressOut?.(e);
        }}
        style={(state) => [
          styles.button,
          compact && styles.buttonCompact,
          // Ocupado mantém a cor (o texto muda para "Salvando…"); só desabilitado fica esmaecido.
          { backgroundColor: state.pressed ? t.bgPressed : t.bg, opacity: props.disabled && !busy ? 0.65 : 1 },
          tone === 'danger' && { borderWidth: 1, borderColor: colors.border },
          !(props.disabled && !busy) && (state as { focused?: boolean }).focused && (tone === 'onBrand' ? styles.focusRingOnBrand : styles.focusRing),
        ]}>
        {/* O ícone não encolhe quando o rótulo quebra em duas linhas (na web, o desenho encolhia até sumir). */}
        {Icon ? (
          <View style={styles.iconSlot}>
            <Icon size={20} color={t.fg} strokeWidth={2.25} />
          </View>
        ) : null}
        <Txt variant="label" color={t.fg} style={styles.buttonText}>
          {busy && busyLabel ? busyLabel : label}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

export function LinkButton({
  label,
  color = colors.brandText,
  icon: Icon,
  trailing: Trailing,
  style,
  ...props
}: PressableProps & { label: string; color?: string; icon?: LucideIcon; trailing?: LucideIcon; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={10}
      {...props}
      style={(s) => [styles.link, (Icon || Trailing) && styles.linkWithIcon, style, (s as { focused?: boolean }).focused && styles.focusRing]}>
      {Icon ? (
        <View style={styles.iconSlot}>
          <Icon size={18} color={color} strokeWidth={2.25} />
        </View>
      ) : null}
      <Txt variant="label" color={color} style={{ fontFamily: fonts.bold, fontSize: 16, flexShrink: 1 }}>
        {label}
      </Txt>
      {/* Seta de "abre outra tela" (›): desenho, sem nome próprio. */}
      {Trailing ? (
        <View style={styles.iconSlot}>
          <Trailing size={18} color={color} strokeWidth={2.25} aria-hidden />
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * Campo de texto com rótulo, dica e erro ligados ao campo (leitores de tela anunciam o erro).
 * `prefix` mostra um texto fixo à esquerda (ex.: "R$"); campos de senha ganham o botão "Mostrar senha".
 * `moneyHint`: a dica traz um valor em reais de dados guardados ("A estimativa era R$ 180,00."); com "Ocultar valores"
 * (lib/privacy.ts), aparece como "R$ ••••" e o leitor de tela diz "valor oculto". Limites fixos ("até R$ 9.999.999,99")
 * não são dados da pessoa e ficam sem essa opção.
 * `hero` (D-139): o valor como destaque da tela (Anotar gasto), grande e centralizado, sem a caixa do campo, só com a linha embaixo; o
 * rótulo fica só para o leitor de tela (o "R$" e o número já dizem o que é). `accessory`: atalhos na linha do rótulo, à direita (a data com
 * "Hoje" e "Ontem"), para o campo ocupar uma linha a menos; com letra grande ou tela estreita, descem para baixo do rótulo.
 */
/** Tamanho do valor em destaque (D-139). */
const HERO_FONT_SIZE = 44;

export const TextField = forwardRef<
  TextInput,
  TextInputProps & { label: string; error?: string; hint?: string; moneyHint?: boolean; large?: boolean; prefix?: string; hero?: boolean; accessory?: ReactNode }
>(function TextField({ label, error, hint, moneyHint, large, prefix, hero, accessory, style, onFocus, onBlur, onChangeText, onKeyPress, secureTextEntry, ...props }, ref) {
  const hidden = useValuesHidden();
  // Campo de valor em reais (prefixo "R$"): a mesma máscara em todos (estudo de 25/11/2026, sinal 26). Os milhares ganham o ponto durante a
  // digitação ("2000" vira "2.000") e o valor fica completo ao sair do campo ("2.000,00"); colar segue a leitura de parseBRL
  // (core/money-input.ts).
  const money = prefix === 'R$';
  const current = typeof props.value === 'string' ? props.value : '';
  const input = useRef<TextInput | null>(null);
  const setInput = useCallback(
    (node: TextInput | null) => {
      input.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  // A última tecla (Delete apaga para a frente) e, na web, onde o cursor fica depois da máscara: sem isso, o navegador o leva para o fim
  // sempre que os pontos mudam de lugar.
  const lastKey = useRef<string | null>(null);
  const caretAfterMask = useRef<{ text: string; caret: number } | null>(null);
  const placeCaret = () => {
    const want = caretAfterMask.current;
    const el = input.current as unknown as HTMLInputElement | null;
    if (!want || !el || typeof el.setSelectionRange !== 'function' || el.value !== want.text) return;
    caretAfterMask.current = null;
    if (document.activeElement === el) el.setSelectionRange(want.caret, want.caret);
  };
  useLayoutEffect(() => {
    if (Platform.OS === 'web') placeCaret();
  });
  const changeText =
    money && onChangeText
      ? (text: string) => {
          const el = Platform.OS === 'web' ? (input.current as unknown as HTMLInputElement | null) : null;
          const caret = el && typeof el.selectionStart === 'number' ? el.selectionStart : text.length;
          const edit = maskMoneyEdit(current, text, caret, { forward: lastKey.current === 'Delete' });
          lastKey.current = null;
          if (el) {
            caretAfterMask.current = edit;
            // O texto mascarado igual ao de antes (um ponto ignorado) não desenha o campo de novo: o cursor volta depois do quadro.
            requestAnimationFrame(placeCaret);
          }
          onChangeText(edit.text);
        }
      : onChangeText;
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const id = useId().replace(/:/g, '');
  const describedBy = error ? `${id}-erro` : hint ? `${id}-dica` : undefined;
  // Dica ou erro com um ano como "2026/2027": lidos "2026 a 2027" (spec 1.7).
  const spokenHint = error ?? (moneyHint && hint !== undefined ? maskMoneyLabel(hint, hidden) : hint);
  // Atributos ARIA que o React Native Web repassa ao campo na web.
  const aria = { 'aria-invalid': Boolean(error), 'aria-describedby': describedBy } as object;
  // No destaque, a largura do campo acompanha o número (o campo do navegador tem largura fixa, e o do celular não mede o texto do mesmo
  // jeito nos dois sistemas), para o "R$" ficar colado nele e o conjunto, centralizado: cerca de 0,64 da letra por caractere nos números
  // de largura fixa, com folga para o cursor.
  const heroChars = Math.max(current.length, (typeof props.placeholder === 'string' ? props.placeholder : '').length, 4);
  // Letra grande do aparelho: o número cresce junto, até 1,4 vez. Em tela estreita, encolhe até 28 para caber inteiro (margens da tela e do
  // cartão, cerca de 72, mais o "R$" e a folga da linha, cerca de 48), em vez de cortar "100.000,00" em 320 px.
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const heroRoom = Math.min(windowWidth, WIDE_TAB_MAX) - 120;
  const heroFont = Math.max(28, Math.min(HERO_FONT_SIZE * Math.min(Math.max(fontScale, 1), 1.4), (heroRoom - 12) / (heroChars * 0.64)));
  // "flex: 0" vira "0 1 0%" no React Native Web e encolhe o campo até a largura mínima: a base é a largura, sem crescer.
  const heroWidth = hero
    ? {
        width: Math.round(heroChars * heroFont * 0.64 + 12),
        fontSize: heroFont,
        lineHeight: Math.round(heroFont * 1.23),
        flexGrow: 0,
        flexShrink: 1,
        flexBasis: 'auto' as const,
        maxWidth: '100%' as const,
      }
    : null;
  return (
    <View style={{ gap: space[2] }}>
      {hero ? null : accessory ? (
        <View style={styles.labelRow}>
          <Txt variant="label" style={{ fontFamily: fonts.bold, flexShrink: 1 }}>
            {label}
          </Txt>
          <View style={styles.labelAccessory}>{accessory}</View>
        </View>
      ) : (
        <Txt variant="label" style={{ fontFamily: fonts.bold }}>
          {label}
        </Txt>
      )}
      <View
        style={
          hero
            ? [styles.heroInput, focused && styles.heroInputFocused, error ? styles.heroInputError : null]
            : [styles.input, large && styles.inputLarge, focused && styles.inputFocused, error ? styles.inputError : null]
        }>
        {prefix ? (
          <Txt
            variant={large || hero ? 'amount' : 'body'}
            color={colors.textSecondary}
            style={[styles.prefix, hero && styles.heroPrefix]}
            accessibilityElementsHidden
            importantForAccessibility="no">
            {prefix}
          </Txt>
        ) : null}
        <TextInput
          ref={setInput}
          accessibilityLabel={label}
          accessibilityHint={spokenHint === undefined ? undefined : yearA11y(spokenHint)}
          placeholderTextColor={colors.placeholder}
          // No destaque, o tamanho já considera a letra do aparelho (acima): sem somar a escala outra vez.
          allowFontScaling={hero ? false : undefined}
          secureTextEntry={secureTextEntry && !revealed}
          {...aria}
          {...props}
          onChangeText={changeText}
          onKeyPress={(e) => {
            lastKey.current = e.nativeEvent.key;
            onKeyPress?.(e);
          }}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            // O valor completo ao sair ("2.000" vira "2.000,00"), só quando o texto muda e sem erro na tela (`moneyTextOnBlur`): o formulário
            // apaga o erro do campo a cada mudança, e completar "0" para "0,00" tiraria o "maior que zero" com o valor ainda inválido.
            const complete = money && onChangeText ? moneyTextOnBlur(current, Boolean(error)) : null;
            if (complete !== null) onChangeText?.(complete);
            onBlur?.(e);
          }}
          style={[styles.inputText, large && styles.inputTextLarge, hero && styles.heroText, heroWidth, style]}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ocultar senha' : 'Mostrar senha'}
            onPress={() => setRevealed((r) => !r)}
            hitSlop={8}
            style={styles.reveal}>
            {revealed ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
          </Pressable>
        ) : null}
      </View>
      {hint && !error ? (
        <Txt
          variant="caption"
          color={colors.textSecondary}
          style={hero ? { textAlign: 'center' } : undefined}
          nativeID={`${id}-dica`}
          accessibilityLabel={moneyHint ? spokenText(hint, hidden) : yearA11yLabel(hint)}>
          {moneyHint ? maskMoneyText(hint, hidden) : hint}
        </Txt>
      ) : null}
      {error ? (
        <Animated.View entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)}>
          <Txt
            variant="label"
            color={colors.error}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            nativeID={`${id}-erro`}
            style={hero ? { textAlign: 'center' } : undefined}
            accessibilityLabel={yearA11yLabel(error)}>
            {error}
          </Txt>
        </Animated.View>
      ) : null}
    </View>
  );
});

/**
 * Na web, o Pressable só responde ao Enter fora de botões. Rádios e caixas de seleção também respondem ao Espaço,
 * como pede o padrão de acessibilidade, sem rolar a página.
 */
export function spaceKeyPress(onPress: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: { key?: string; repeat?: boolean; preventDefault?: () => void }) => {
      if (e.key !== ' ' && e.key !== 'Spacebar') return;
      e.preventDefault?.();
      if (!e.repeat) onPress();
    },
  };
}

/**
 * Chip de escolha (rádio). accessibilityLabel: nome completo quando o rótulo é abreviado ("Jan" → "Janeiro").
 * compact: menos espaço lateral, para grades (meses); style: largura do chip na grade.
 */
export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
  compact,
  style,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const press = usePressScale();
  return (
    <Animated.View style={[press.style, styles.chipWrap, style]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        {...spaceKeyPress(onPress)}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={(s) => [
          styles.chip,
          compact && styles.chipCompact,
          selected && styles.chipSelected,
          (s as { focused?: boolean }).focused && styles.focusRing,
        ]}>
        {selected ? <Check size={16} color={colors.brandText} strokeWidth={2.5} style={{ flexShrink: 0 }} /> : null}
        <Txt variant="label" color={selected ? colors.brandText : colors.text} style={{ flexShrink: 1 }}>
          {label}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Aviso em faixa. Por padrão é anunciado por leitores de tela ao aparecer; `live={false}` serve para textos
 * que mudam enquanto a pessoa digita (prévias), que não devem ser anunciados de novo a cada tecla.
 */
export function Banner({
  tone,
  children,
  icon: Icon,
  live = true,
}: {
  tone: 'erro' | 'sucesso' | 'info';
  children: ReactNode;
  icon?: LucideIcon;
  live?: boolean;
}) {
  const bg = tone === 'erro' ? colors.errorTint : tone === 'sucesso' ? colors.successTint : colors.brandTint;
  const fg = tone === 'erro' ? colors.error : tone === 'sucesso' ? colors.successText : colors.text;
  return (
    <Animated.View
      entering={FadeIn.duration(motion.confirm).reduceMotion(ReduceMotion.System)}
      style={[styles.banner, { backgroundColor: bg }]}
      accessibilityRole={live ? 'alert' : undefined}
      accessibilityLiveRegion={live ? 'polite' : undefined}>
      {Icon ? <Icon size={20} color={fg} /> : null}
      <View style={{ flex: 1, gap: space[1] }}>{children}</View>
    </Animated.View>
  );
}

/** Bloco de carregamento no formato do conteúdo. Pulsa devagar; parado com "reduzir movimento". */
export function Skeleton({ width, height, onBrand, style }: { width: number | `${number}%`; height: number; onBrand?: boolean; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(0.5, { duration: 700 }), -1, true);
  }, [reduced, opacity]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[{ width, height, borderRadius: 8, backgroundColor: onBrand ? colors.onBrandSkeleton : colors.muted }, anim, style]}
    />
  );
}

/** Selo compacto da demonstração (acesso simulado e dados fictícios). Só as capturas das lojas o escondem (`STORE_CAPTURE`). */
export function DemoPill() {
  if (STORE_CAPTURE) return null;
  return (
    <View style={styles.demo} accessible accessibilityLabel="Demonstração: acesso simulado e dados fictícios">
      <Txt variant="caption" color={colors.textOnAccent} style={{ fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 }} maxFontSizeMultiplier={DEMO_PILL_MAX_FONT_SCALE}>
        Demonstração
      </Txt>
    </View>
  );
}

export const styles = StyleSheet.create({
  // Texto de uma linha que encolhe para caber (`FitTxt`): pode ficar mais estreito que o conteúdo, para a medida da web achar o excesso, e não
  // corta nada (na web, a linha única do React Native Web esconde o excesso; aqui o texto já cabe pela medida, e as pontas das letras de um
  // valor grande, que passam da altura da linha, continuam à vista).
  fit: { minWidth: 0, overflow: 'visible' },
  screen: { flex: 1, backgroundColor: colors.background },
  // Versão para computador: a barra de rolagem do navegador reserva o mesmo espaço dos dois lados, para o conteúdo que rola ficar
  // alinhado com o cabeçalho fixo de cima (pedido do Enzo, 23/11/2026: em Conta, o cartão azul ficava meia barra à direita dos cartões).
  screenGutter: { scrollbarGutter: 'stable both-edges' } as object,
  screenContent: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: space[6], gap: space[4] },
  listCell: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: space[6] },
  slice: { backgroundColor: colors.surface, paddingHorizontal: space[5] },
  sliceFirst: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingTop: space[5] },
  sliceLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, paddingBottom: space[5] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space[5],
    shadowColor: colors.shadow,
    shadowOpacity: cardShadowOpacity,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  buttonWrap: { alignSelf: 'stretch' },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[5],
    paddingVertical: space[3],
  },
  buttonCompact: { minHeight: 48, paddingHorizontal: space[3], paddingVertical: space[2] },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center', flexShrink: 1 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: space[2] },
  linkWithIcon: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  iconSlot: { flexShrink: 0 },
  focusRing: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: colors.brandText, outlineOffset: 2 },
  focusRingOnBrand: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: colors.accent, outlineOffset: 2 },
  /**
   * Linha de atalho que abre uma tela (Buscar, Seu mês em 30 segundos, Evolução, Análises): com a borda suave dos cartões, não a dos
   * campos de digitar. Pedido do Enzo, 13/11/2026: no modo escuro, a borda forte chamava atenção demais. O nome, a legenda e a seta já
   * dizem que é um botão.
   */
  entryRow: { borderWidth: 1, borderColor: colors.border },
  input: {
    minHeight: 52,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[4],
  },
  inputText: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingVertical: space[3],
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
    outlineStyle: 'none',
  } as object,
  inputLarge: { minHeight: 60 },
  // O valor em destaque (D-139): sem caixa, centralizado, com a linha embaixo (azul com o foco, vermelha com erro).
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space[3], rowGap: space[1] },
  labelAccessory: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginLeft: 'auto' },
  heroInput: {
    alignSelf: 'center',
    minWidth: 220,
    maxWidth: '100%',
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    // A mesma cor da borda dos outros campos (contraste de 3:1 com o fundo): a linha mostra onde digitar.
    borderBottomColor: colors.borderStrong,
    paddingHorizontal: space[2],
  },
  heroInputFocused: { borderBottomColor: colors.brandText },
  heroInputError: { borderBottomColor: colors.error },
  heroPrefix: { fontSize: 22, lineHeight: 28, marginRight: space[1], alignSelf: 'center' },
  heroText: { flexGrow: 0, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: HERO_FONT_SIZE, lineHeight: 54, paddingVertical: space[2], fontVariant: ['tabular-nums'], minWidth: 96 } as object,
  inputTextLarge: { fontFamily: fonts.extrabold, fontSize: 24, fontVariant: ['tabular-nums'] },
  prefix: { marginRight: space[2] },
  reveal: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -space[3] },
  inputFocused: { borderColor: colors.text, borderWidth: 2 },
  inputError: { borderColor: colors.error, backgroundColor: colors.errorTint },
  // Rótulos longos quebram dentro do chip em telas estreitas (nunca passam da largura do grupo).
  chipWrap: { maxWidth: '100%' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  chipCompact: { paddingHorizontal: space[2] },
  chipSelected: { borderColor: colors.brandText, backgroundColor: colors.brandTint },
  banner: { flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.md, alignItems: 'flex-start' },
  demo: { backgroundColor: colors.accent, paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.pill },
});
