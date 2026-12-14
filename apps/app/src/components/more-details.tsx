import { MORE_DETAILS_TEXT } from '@clarevo/core';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';

import { Txt, styles as ui } from '@/components/ui';
import { colors, fonts, space } from '@/theme/tokens';

/**
 * Bloco "Mais detalhes (opcional)" (D-140): recolhido de início, com o que há dentro embaixo do título. Abre e fecha por um botão que diz se
 * está aberto (`aria-expanded`) e fica no lugar. `forceOpen`: algo dentro já foi escolhido (fora do padrão) ou tem erro; o bloco fica aberto
 * e o título deixa de ser botão; quando deixa de ser forçado, o bloco continua aberto, com o botão de volta. `errorTarget`: o campo com
 * erro aqui dentro; se o bloco estava fechado quando o erro apareceu, o foco vai para ele depois de abrir (o formulário não consegue focar
 * um campo que ainda não estava na tela).
 */
export function MoreDetails({
  contents,
  forceOpen = false,
  errorTarget = null,
  children,
}: {
  contents: string;
  forceOpen?: boolean;
  errorTarget?: RefObject<TextInput | null> | null;
  children: ReactNode;
}) {
  const [userOpen, setUserOpen] = useState(forceOpen);
  // Aberto à força fica aberto: desfazer a escolha lá dentro (voltar a "Sem data para terminar", desligar a assinatura) não fecha o bloco
  // debaixo do dedo; o título volta a ser o botão, já aberto.
  if (forceOpen && !userOpen) setUserOpen(true);
  const open = userOpen || forceOpen;
  const openBefore = useRef(open);
  useEffect(() => {
    const wasClosed = !openBefore.current;
    openBefore.current = open;
    if (!open || !wasClosed || !errorTarget) return;
    const t = setTimeout(() => errorTarget.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open, errorTarget]);
  const Chevron = open ? ChevronUp : ChevronDown;
  const head = (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 16 }}>
        {MORE_DETAILS_TEXT.title}
      </Txt>
      <Txt variant="caption" color={colors.textSecondary}>
        {contents}
      </Txt>
    </View>
  );
  return (
    <View style={{ gap: space[4] }}>
      {forceOpen ? (
        <View style={styles.toggle}>{head}</View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${MORE_DETAILS_TEXT.title}. ${contents}`}
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setUserOpen((o) => !o)}
          style={(st) => [styles.toggle, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && ui.focusRing]}>
          {head}
          <Chevron size={20} color={colors.textSecondary} aria-hidden />
        </Pressable>
      )}
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 48, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3] },
});
