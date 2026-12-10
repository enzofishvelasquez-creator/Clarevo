import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { styles as ui, Txt } from '@/components/ui';
import { colors, fonts, radius, space } from '@/theme/tokens';

/**
 * Atalho de preenchimento em pílula (D-139): ler uma nota, ler um comprovante ou escrever uma frase. Ficam numa linha só, logo abaixo do
 * valor, em vez de três blocos com explicação acima do formulário: quem quer usar acha, e quem não quer vai direto ao valor. O nome falado
 * (`a11y`) pode dizer mais que o rótulo curto à vista.
 */
export function ShortcutPill({
  icon: Icon,
  label,
  a11y,
  onPress,
  disabled,
  expanded,
}: {
  icon: LucideIcon;
  label: string;
  a11y?: string;
  onPress: () => void;
  disabled?: boolean;
  /** O atalho abre um campo no lugar (escrever): diz se está aberto. */
  expanded?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: Boolean(disabled), ...(expanded === undefined ? {} : { expanded }) }}
      // Na web, `accessibilityState.expanded` não vira atributo: o leitor de tela só sabe se está aberto por `aria-expanded`.
      aria-expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      style={(s) => [
        styles.pill,
        expanded && styles.pillOpen,
        disabled && { opacity: 0.6 },
        s.pressed && { backgroundColor: colors.brandTintPressed },
        (s as { focused?: boolean }).focused && ui.focusRing,
      ]}>
      <Icon size={18} color={colors.brandText} strokeWidth={2.25} aria-hidden />
      <Txt variant="label" color={colors.brandText} style={{ fontFamily: fonts.bold, flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** A linha dos atalhos: quebra em duas em tela estreita ou com letra grande, sem cortar nenhum. */
export function ShortcutRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space[2] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: 44,
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
    backgroundColor: colors.brandTint,
    maxWidth: '100%',
  },
  pillOpen: { backgroundColor: colors.brandTintPressed },
});
