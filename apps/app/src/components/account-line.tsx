import { accountLineLabel } from '@clarevo/core';
import { ChevronDown, ChevronRight, ChevronUp, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt, clampLines } from '@/components/ui';
import { cardShadowOpacity, colors, fonts, radius, space } from '@/theme/tokens';

/**
 * Conta em linhas (D-141, `docs/55_CONTA_MAIS_CURTA.md`). Cada assunto de Conta é uma linha: o ícone, o nome, a situação em poucas palavras
 * e a seta. São três jeitos de linha:
 * - `tela`: abre uma tela que já existe (seta para a direita);
 * - `aqui`: abre ali mesmo (seta para baixo, que vira para cima), com o que o card mostrava dentro; diz ao leitor de tela se está aberta;
 * - `acao`: não leva a outra tela nem abre no lugar (sair da conta, que pergunta antes de sair), sem seta.
 * As linhas ficam em grupos (`LineGroup`), um cartão branco por seção, separadas por um fio que começa depois do ícone.
 */

/** Marca do cartão na web (`data-card`), como em `Card`: o teste de telas confere que nenhum cartão encosta em outro. */
const CARD_MARK = { dataSet: { card: '1' } } as object;

/** O recuo do que abre dentro da linha: alinhado com o nome, depois do ícone. */
const INDENT = space[4] + 20 + space[3];

/**
 * O cartão de um grupo de linhas. Cada linha desenha o próprio fio embaixo; o do fim do grupo fica cortado (a margem de -1 px com o corte
 * do cartão), porque uma linha pode não aparecer (o benefício enquanto carrega) e o grupo não sabe qual é a última.
 */
export function LineGroup({ children }: { children: ReactNode }) {
  return (
    <View style={styles.group} {...CARD_MARK}>
      <View style={styles.clip}>
        <View style={styles.lines}>{children}</View>
      </View>
    </View>
  );
}

export function AccountLine({
  icon: Icon,
  label,
  status,
  statusA11y,
  pill = false,
  caption,
  kind,
  open = false,
  onPress,
  anchorRef,
  note,
  children,
}: {
  icon: LucideIcon;
  label: string;
  /** A situação, à direita ("Teste grátis", "Criar", "2 cadastrados"). */
  status?: string | null;
  /** Como o leitor de tela lê a situação, quando o texto da linha é abreviado ("Ouro · 13 de 18"). */
  statusA11y?: string | null;
  /** A situação no selo lima (Assinatura). */
  pill?: boolean;
  /** Uma segunda linha, embaixo do nome: a situação longa demais para a direita ou a frase de "Excluir minha conta". */
  caption?: string | null;
  kind: 'tela' | 'aqui' | 'acao';
  open?: boolean;
  onPress: () => void;
  /** Para a tela medir onde a linha está e rolar até ela (um atalho que abre a linha, ou a linha de cima que fechou). */
  anchorRef?: Ref<View>;
  /** Um aviso sempre à vista embaixo da linha, antes do fio que a separa da próxima (a queda de nível, D-111). */
  note?: ReactNode;
  /** O que a linha mostra aberta (só nas linhas `aqui`). */
  children?: ReactNode;
}) {
  const Chevron = kind === 'tela' ? ChevronRight : open ? ChevronUp : ChevronDown;
  const spoken = accountLineLabel(label, [statusA11y ?? status, caption].filter(Boolean).join('. '));
  const expanded = kind === 'aqui' ? { accessibilityState: { expanded: open }, 'aria-expanded': open } : null;
  return (
    <View ref={anchorRef} collapsable={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken}
        {...expanded}
        onPress={onPress}
        style={(s) => [styles.row, s.pressed && { opacity: 0.7 }, (s as { focused?: boolean }).focused && styles.focusRing]}>
        <View style={styles.icon}>
          <Icon size={20} color={colors.brandText} strokeWidth={2} aria-hidden />
        </View>
        {/* O nome e a situação lado a lado; quando não cabem (tela estreita, letra grande, nome comprido), a situação desce para
            a linha de baixo, inteira, em vez de quebrar o nome no meio da palavra. */}
        <View style={styles.body}>
          <View style={styles.name}>
            <Txt style={styles.label}>{label}</Txt>
            {caption ? (
              <Txt variant="caption" color={colors.textSecondary}>
                {caption}
              </Txt>
            ) : null}
          </View>
          {status ? (
            pill ? (
              <View style={styles.pill}>
                <Txt variant="caption" color={colors.textOnAccent} style={styles.pillText} numberOfLines={clampLines(2)}>
                  {status}
                </Txt>
              </View>
            ) : (
              <Txt variant="label" color={colors.textSecondary} style={styles.status} numberOfLines={clampLines(2)}>
                {status}
              </Txt>
            )
          ) : null}
        </View>
        {kind === 'acao' ? null : <Chevron size={20} color={colors.borderStrong} strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden />}
      </Pressable>
      {kind === 'aqui' && open ? <View style={styles.panel}>{children}</View> : null}
      {note ? <View style={styles.panel}>{note}</View> : null}
      <View style={styles.divider} />
    </View>
  );
}

/**
 * Quando a linha fecha (pelo toque nela ou porque outra abriu), esquece os avisos de dentro dela ("Resposta guardada.", "Não foi possível
 * ..."): eles respondem a um toque de agora e não voltam a aparecer na próxima vez que a linha abrir.
 */
export function useLineClosed(open: boolean, forget: () => void): void {
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (!open) forget();
  }
}

/** A frase de ajuda de uma linha aberta: a mesma que o card mostrava embaixo do título. */
export function LineHint({ children }: { children: string }) {
  return (
    <Txt variant="caption" color={colors.textSecondary}>
      {children}
    </Txt>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    shadowColor: colors.shadow,
    shadowOpacity: cardShadowOpacity,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  clip: { borderRadius: radius.lg, overflow: 'hidden' },
  lines: { marginBottom: -1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56, paddingHorizontal: space[4], paddingVertical: space[2] },
  icon: { width: 20, alignItems: 'center', flexShrink: 0 },
  body: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[3], rowGap: 2 },
  name: { flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: '100%', gap: 2 },
  label: { fontFamily: fonts.semibold },
  status: { fontFamily: fonts.medium, flexShrink: 1, maxWidth: '100%' },
  pill: { flexShrink: 1, maxWidth: '100%', backgroundColor: colors.accent, borderRadius: 13, paddingHorizontal: 10, paddingVertical: space[1] },
  pillText: { fontFamily: fonts.bold, textAlign: 'center' },
  // O que abre dentro da linha: até 560 px de texto no computador (as notas pequenas não passam de 110 letras por linha).
  panel: { paddingLeft: INDENT, paddingRight: space[4], paddingTop: space[1], paddingBottom: space[4], gap: space[3], maxWidth: INDENT + 560 + space[4] },
  divider: { height: 1, marginLeft: INDENT, backgroundColor: colors.border },
  // O foco por dentro da linha: por fora, o corte do cartão esconderia o contorno nas bordas.
  focusRing: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: colors.brandText, outlineOffset: -3, borderRadius: radius.sm } as object,
});
