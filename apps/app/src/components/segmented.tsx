import { Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';

import { spaceKeyPress, Txt } from '@/components/ui';
import { cardShadowOpacity, colors, fonts, radius, space } from '@/theme/tokens';

export interface SegmentedOption {
  key: string;
  label: string;
  /** Nome falado, quando o rótulo à vista é curto. */
  a11y?: string;
  selected: boolean;
  onPress: () => void;
}

/**
 * Controle segmentado (D-139): um trilho com as opções lado a lado e a escolhida em branco, levemente elevada, com o sinal de marcado e o
 * texto em azul (a diferença não fica só na sombra). Rádios num grupo com nome, alvos de 44 px. É o mesmo desenho de "Barras | Bolhas" das Análises, agora num lugar só, para o "Gasto | Recebimento" do Anotar
 * gasto. No celular, um toque leve do aparelho ao trocar.
 */
export function Segmented({ label, options, style }: { label: string; options: SegmentedOption[]; style?: object }) {
  return (
    <View style={[styles.track, style]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const press = () => {
          if (!o.selected && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
          o.onPress();
        };
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityLabel={o.a11y}
            accessibilityState={{ checked: o.selected }}
            aria-checked={o.selected}
            onPress={press}
            {...spaceKeyPress(press)}
            style={(st) => [styles.option, o.selected && styles.selected, st.pressed && !o.selected && { opacity: 0.8 }, (st as { focused?: boolean }).focused && styles.focus]}>
            {o.selected ? <Check size={16} color={colors.brandText} strokeWidth={2.5} aria-hidden /> : null}
            <Txt variant="label" color={o.selected ? colors.brandText : colors.textSecondary} style={styles.text}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', backgroundColor: colors.muted, borderRadius: radius.md, padding: 4, gap: 4 },
  option: { flex: 1, flexDirection: 'row', gap: space[1], minHeight: 44, minWidth: 0, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[2] },
  selected: {
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: cardShadowOpacity * 1.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  text: { fontFamily: fonts.bold, textAlign: 'center', flexShrink: 1 },
  focus: { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid', outlineOffset: 1 } as object,
});
