import { categoryLook, NO_CATEGORY_LABEL, type CategoryIcon } from '@clarevo/core';
import * as Haptics from 'expo-haptics';
import {
  Banknote,
  Briefcase,
  Bus,
  Calculator,
  CircleDashed,
  CirclePlus,
  Clock,
  CreditCard,
  Ellipsis,
  Fuel,
  GraduationCap,
  HandCoins,
  Handshake,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Megaphone,
  Package,
  Percent,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Ticket,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { spaceKeyPress, styles as ui, Txt } from '@/components/ui';
import { WIDE_TAB_MAX } from '@/lib/layout';
import { categoryTones, colors, fonts, motion, radius, space } from '@/theme/tokens';

/** O desenho de cada ícone das categorias (o núcleo só diz o nome, `categoryLook`). */
const ICONS = {
  House,
  ShoppingCart,
  Bus,
  HeartPulse,
  GraduationCap,
  Ticket,
  CreditCard,
  Briefcase,
  Sparkles,
  RotateCcw,
  Package,
  Wrench,
  Fuel,
  Users,
  Landmark,
  Store,
  Zap,
  Percent,
  Megaphone,
  Calculator,
  Clock,
  Ellipsis,
  HandCoins,
  Laptop,
  ShoppingBag,
  Handshake,
  CirclePlus,
  Banknote,
  CircleDashed,
} satisfies Record<CategoryIcon, LucideIcon>;

/**
 * O ícone da categoria num quadrado de cantos suaves, no tom dela (D-139). `selected`: o tom cheio, com o ícone claro por cima e o ponto
 * lima do logotipo ("clarevo.") no canto, o detalhe que é só do Clarevo. Sem nome próprio: quem lê a tela ouve o nome ao lado.
 */
export function CategoryBadge({ category, size = 40, selected = false }: { category: string | null; size?: number; selected?: boolean }) {
  const look = categoryLook(category);
  const tone = categoryTones.tones[look.tone];
  const Icon = ICONS[look.icon];
  // "Sem categoria" marcada é o começo de todo gasto: fica discreta (o contorno no tom, sem o tom cheio nem o ponto lima), para a grade não
  // chamar atenção para a ausência de escolha.
  const quiet = category === null;
  const filled = selected && !quiet;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: size, height: size, borderRadius: Math.round(size * 0.34), alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? tone.ink : tone.tint },
        quiet && selected && { borderWidth: 2, borderColor: tone.ink },
      ]}>
      <Icon size={Math.round(size * 0.48)} color={filled ? categoryTones.onInk : tone.ink} strokeWidth={2.25} aria-hidden />
      {filled ? <View style={[styles.dot, { width: size * 0.26, height: size * 0.26, borderRadius: size * 0.13 }]} /> : null}
    </View>
  );
}

/**
 * A escolha da categoria em grade de ícones (D-139, no lugar das pílulas só de texto): reconhecida antes de ser lida, com toque grande
 * (o quadrado de 52 px e o nome embaixo). Continua um grupo de rádios ("Categoria"), cada categoria um rádio com o nome dela; "Sem
 * categoria" fica por último, com o círculo tracejado. No celular, um toque leve do aparelho ao escolher.
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
  label = 'Categoria',
}: {
  categories: readonly string[];
  value: string | null;
  onChange: (category: string | null) => void;
  label?: string;
}) {
  const { width, fontScale } = useWindowDimensions();
  // Quatro por linha no celular; menos quando a palavra mais longa da lista ("Contabilidade", no negócio) não cabe inteira na largura do
  // quadro, com a letra do aparelho: o nome quebra entre palavras, nunca no meio de uma (revisão do D-139).
  const [gridWidth, setGridWidth] = useState<number | null>(null);
  const columns = pickerColumns([...categories, NO_CATEGORY_LABEL], gridWidth ?? Math.min(width, WIDE_TAB_MAX) - 56, fontScale);
  const pick = (c: string | null) => {
    if (Platform.OS !== 'web' && c !== value) Haptics.selectionAsync().catch(() => {});
    onChange(c);
  };
  return (
    <View style={{ gap: space[3] }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Txt variant="label" style={{ fontFamily: fonts.bold }}>
        {label}
      </Txt>
      <View style={styles.grid} onLayout={(e) => setGridWidth(Math.round(e.nativeEvent.layout.width))}>
        {[...categories, null].map((c) => (
          <Tile key={c ?? '__sem__'} category={c} selected={value === c} columns={columns} onPress={() => pick(c)} />
        ))}
      </View>
    </View>
  );
}

/**
 * Colunas da grade: a maior (até 4) em que a palavra mais longa cabe numa linha do nome. Manrope em 12 px, negrito: cerca de 0,55 da letra
 * por caractere ("Contabilidade" mede 82 px; medido em 10/12/2026), com a escala da letra do aparelho (até 1,4, como os textos).
 */
function pickerColumns(names: readonly string[], gridWidth: number, fontScale: number): number {
  const longest = Math.max(...names.flatMap((n) => n.split(/\s+/)).map((w) => w.length));
  const charWidth = 12 * 0.55 * Math.min(Math.max(fontScale, 1), 1.4);
  return [4, 3].find((cols) => gridWidth / cols - space[2] >= longest * charWidth) ?? 2;
}

function Tile({ category, selected, columns, onPress }: { category: string | null; selected: boolean; columns: number; onPress: () => void }) {
  const name = category ?? NO_CATEGORY_LABEL;
  const tone = categoryTones.tones[categoryLook(category).tone];
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[{ width: `${100 / columns}%` as `${number}%` }, anim]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        accessibilityLabel={name}
        onPress={onPress}
        {...spaceKeyPress(onPress)}
        onPressIn={() => {
          if (!reduced) scale.value = withTiming(0.94, { duration: motion.press });
        }}
        onPressOut={() => {
          scale.value = reduced ? 1 : withTiming(1, { duration: motion.press });
        }}
        style={(s) => [styles.tile, (s as { focused?: boolean }).focused && ui.focusRing]}>
        <CategoryBadge category={category} size={52} selected={selected} />
        <Txt
          variant="caption"
          color={selected ? tone.ink : colors.textSecondary}
          style={[styles.name, selected && { fontFamily: fonts.bold }]}
          accessibilityElementsHidden
          importantForAccessibility="no">
          {name}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space[3], marginHorizontal: -space[1] },
  tile: { alignItems: 'center', gap: space[2], paddingHorizontal: space[1], paddingVertical: space[1], borderRadius: radius.sm, minHeight: 44 },
  name: { textAlign: 'center', fontSize: 12, lineHeight: 16 },
  dot: { position: 'absolute', top: -2, right: -2, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.surface },
});
