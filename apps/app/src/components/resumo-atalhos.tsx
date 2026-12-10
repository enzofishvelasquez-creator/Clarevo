import {
  ORGANIZE_SHORTCUTS_TEXT,
  SUMMARY_SHORTCUTS_MAX,
  SUMMARY_SHORTCUTS_TEXT,
  PERSONAL_ONLY_SHORTCUTS,
  WRITE_SHORTCUTS,
  addSummaryShortcut,
  analysesParams,
  calendarMonthParams,
  investmentsSummaryLine,
  isDefaultSummaryShortcuts,
  isStackedLayout,
  moveSummaryShortcut,
  payablesMonthParams,
  removeSummaryShortcut,
  summaryShortcutCaption,
  summaryShortcutOptions,
  summaryShortcutTitle,
  visibleSummaryShortcuts,
  type IsoMonth,
  type SummaryShortcutId,
  type SummaryShortcutSpace,
} from '@clarevo/core';
import { router } from 'expo-router';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpDown,
  Calculator,
  CalendarClock,
  CalendarDays,
  ChartPie,
  ChevronRight,
  Plus,
  RefreshCw,
  Repeat,
  Target,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useSpaceChoices } from '@/components/space-sheet';
import { Button, Card, LinkButton, Txt } from '@/components/ui';
import { announceOnIOS } from '@/lib/a11y';
import { maskMoneyLabel, maskMoneyText, useValuesHidden } from '@/lib/privacy';
import { useSummaryShortcutsPref } from '@/lib/summary-shortcuts';
import { useInvestments } from '@/state/data';
import { colors, fonts, radius, space } from '@/theme/tokens';

const O = ORGANIZE_SHORTCUTS_TEXT;

const ICON: Readonly<Record<SummaryShortcutId, LucideIcon>> = {
  analises: ChartPie,
  calendario: CalendarDays,
  recebimento: ArrowDownLeft,
  'a-pagar': CalendarClock,
  orcamento: Target,
  calculadoras: Calculator,
  'gastos-fixos': Repeat,
  investir: TrendingUp,
  'atualizar-investimentos': RefreshCw,
};

const SPACE_NAME: Readonly<Record<SummaryShortcutSpace, string>> = { pessoal: 'Pessoal', familia: 'Família', negocio: 'Negócio' };

/**
 * Atalhos do Resumo (D-105): um cartão sem título, depois de "Pagamentos do mês", com as Análises do mês (retorno do teste de 17/11/2026:
 * "não estou mais achando as análises"), o Calendário do mês e, só no Pessoal e com algum investimento ativo, "Investir" (o valor de hoje
 * e a data das atualizações), que leva a Investir em um toque para ver e atualizar valores. Não muda a ordem dos blocos aprovados nem os
 * títulos da tela. Enquanto os investimentos carregam, ou se a leitura falha, a linha de Investir não aparece (nunca um R$ 0,00).
 * "Ocultar valores" vale para a linha.
 *
 * D-135 (item 10 do estudo de 01/12/2026): no fim do cartão, "Organizar atalhos" abre a folha em que a pessoa escolhe até 4 atalhos e a
 * ordem deles (`resumo-atalhos.ts` no core), guardada só neste aparelho, uma escolha por espaço. Sem escolha, o cartão é o de sempre.
 */
export function SummaryShortcuts({
  contextId,
  month,
  currentMonth,
  spaceKind,
  canWrite,
}: {
  contextId: string | undefined;
  month: IsoMonth;
  currentMonth: IsoMonth;
  /** O espaço do Resumo: a escolha é uma por espaço. */
  spaceKind: SummaryShortcutSpace;
  canWrite: boolean;
}) {
  const personal = spaceKind === 'pessoal';
  const investments = useInvestments(personal ? contextId : undefined);
  const pref = useSummaryShortcutsPref(spaceKind);
  const [organizing, setOrganizing] = useState(false);
  const active = personal && investments.data ? investments.data.filter((i) => i.status === 'ativo') : null;
  const line = personal && investments.data ? investmentsSummaryLine(investments.data) : null;
  const facts = { activeInvestments: active ? active.length : null, canWrite };
  const shown = visibleSummaryShortcuts(pref.list, facts);
  const T = SUMMARY_SHORTCUTS_TEXT;

  const row = (id: SummaryShortcutId): RowProps => {
    const title = summaryShortcutTitle(id, spaceKind);
    switch (id) {
      case 'analises':
        return { icon: ICON[id], title, spoken: T.analysesCaption, onPress: () => router.push({ pathname: '/analises', params: analysesParams(month, currentMonth) }) };
      case 'calendario':
        return { icon: ICON[id], title, spoken: T.calendarCaption(month), onPress: () => router.push({ pathname: '/calendario', params: calendarMonthParams(month, currentMonth) }) };
      case 'investir':
        return { icon: ICON[id], title, caption: line!.caption, a11y: line!.a11y, hint: T.investHint, onPress: () => router.navigate('/investimentos') };
      case 'atualizar-investimentos': {
        // Com um investimento ativo só, "Atualizar valor" dele; com mais de um, a aba Investir (cada um tem o seu "Atualizar valor").
        const only = active && active.length === 1 ? active[0]! : null;
        return {
          icon: ICON[id],
          title,
          spoken: summaryShortcutCaption(id, spaceKind),
          hint: only ? O.updateOneHint(only.name) : O.updateManyHint,
          onPress: () => (only ? router.push({ pathname: '/investimento/[id]/movimento', params: { id: only.id, tipo: 'valor' } }) : router.navigate('/investimentos')),
        };
      }
      case 'recebimento':
        return { icon: ICON[id], title, spoken: summaryShortcutCaption(id, spaceKind), onPress: () => router.push({ pathname: '/registro/novo', params: { tipo: 'receita' } }) };
      case 'a-pagar':
        return { icon: ICON[id], title, spoken: summaryShortcutCaption(id, spaceKind), onPress: () => router.push({ pathname: '/a-pagar', params: payablesMonthParams(month, currentMonth) }) };
      case 'orcamento':
        return { icon: ICON[id], title, spoken: summaryShortcutCaption(id, spaceKind), onPress: () => router.push({ pathname: '/orcamento', params: payablesMonthParams(month, currentMonth) }) };
      case 'calculadoras':
        return { icon: ICON[id], title, spoken: summaryShortcutCaption(id, spaceKind), onPress: () => router.push('/calcular') };
      case 'gastos-fixos':
        return { icon: ICON[id], title, spoken: summaryShortcutCaption(id, spaceKind), onPress: () => router.push('/gastos-fixos') };
    }
  };

  return (
    <Card style={styles.card}>
      {shown.map((id) => (
        <Row key={id} {...row(id)} />
      ))}
      <LinkButton
        label={O.entry}
        icon={ArrowUpDown}
        accessibilityHint={O.entryHint}
        style={[styles.organize, shown.length === 0 && styles.organizeAlone]}
        onPress={() => setOrganizing(true)}
      />
      {organizing ? (
        <OrganizeShortcutsSheet
          space={spaceKind}
          facts={facts}
          list={pref.list}
          customized={pref.customized}
          onChange={pref.setList}
          onReset={pref.reset}
          onClose={() => setOrganizing(false)}
        />
      ) : null}
    </Card>
  );
}

/**
 * Só Investir tem legenda à vista (o valor de hoje e a data das atualizações); nos outros, a descrição (`spoken`) fica só no nome falado,
 * "Análises, Para onde foi o dinheiro" (D-139). No nome, e não na dica: a dica não chega ao leitor de tela na web.
 */
type RowProps = { icon: LucideIcon; title: string; caption?: string; spoken?: string; a11y?: string; hint?: string; onPress: () => void };

function Row({ icon: Icon, title, caption, spoken, a11y, hint, onPress }: RowProps) {
  const hidden = useValuesHidden();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={maskMoneyLabel(a11y ?? ((caption ?? spoken) ? `${title}, ${caption ?? spoken}` : title), hidden)}
      accessibilityHint={hint}
      onPress={onPress}
      style={(st) => [styles.row, styles.divider, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && styles.focusRing]}>
      <View style={styles.icon}>
        <Icon size={20} color={colors.brandText} strokeWidth={2.25} aria-hidden />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }}>
          {title}
        </Txt>
        {caption ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {maskMoneyText(caption, hidden)}
          </Txt>
        ) : null}
      </View>
      <ChevronRight size={20} color={colors.textSecondary} aria-hidden />
    </Pressable>
  );
}

/**
 * "Organizar atalhos" (D-135): a folha com os atalhos do cartão, na ordem, cada um com "Subir", "Descer" e "Tirar", e os outros atalhos do
 * espaço com "Pôr no Resumo" (até 4). Cada toque já vale (o cartão de trás muda na hora) e é dito ao leitor de tela; "Voltar ao padrão"
 * volta ao cartão de sempre e "Pronto" fecha. Mesmo desenho da folha de espaços: caixa central, sem animação com "reduzir movimento", Esc
 * e o voltar do sistema fecham, foco preso na folha. Com a letra grande ou em tela estreita, os botões descem para baixo do nome.
 */
function OrganizeShortcutsSheet({
  space: shortcutSpace,
  facts,
  list,
  customized,
  onChange,
  onReset,
  onClose,
}: {
  space: SummaryShortcutSpace;
  /** O que decide se um atalho aparece agora no cartão: a legenda de quando ele aparece só vem para o que está escondido. */
  facts: { activeInvestments: number | null; canWrite: boolean };
  list: readonly SummaryShortcutId[];
  customized: boolean;
  onChange: (list: readonly SummaryShortcutId[]) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const { width, height, fontScale } = useWindowDimensions();
  const stacked = isStackedLayout(width, fontScale);
  // Os ícones só com espaço: no celular, o nome fica com a largura toda ao lado dos botões.
  const icons = width >= 440 && !stacked;
  const multiSpace = useSpaceChoices().spaces.length > 1;
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (said) announceOnIOS(said, { delay: 150 });
  }, [said]);
  const options = summaryShortcutOptions(shortcutSpace);
  const others = options.filter((id) => !list.includes(id));
  const full = list.length >= SUMMARY_SHORTCUTS_MAX;
  const title = (id: SummaryShortcutId) => summaryShortcutTitle(id, shortcutSpace);
  // Só para o que o cartão esconde agora: sem investimento ativo (ou ainda carregando) e, para quem só vê o espaço, os que anotam.
  const note = (id: SummaryShortcutId) => {
    if (visibleSummaryShortcuts([id], facts).length > 0) return null;
    return WRITE_SHORTCUTS.includes(id) && !facts.canWrite ? O.writeNote : PERSONAL_ONLY_SHORTCUTS.includes(id) ? O.investNote : null;
  };
  const apply = (next: SummaryShortcutId[], message: string) => {
    onChange(next);
    setSaid(message);
  };
  const move = (id: SummaryShortcutId, delta: -1 | 1) => {
    const next = moveSummaryShortcut(list, id, delta);
    apply(next, O.moved(title(id), next.indexOf(id) + 1, next.length));
  };
  const remove = (id: SummaryShortcutId) => apply(removeSummaryShortcut(list, id), O.removed(title(id)));
  const add = (id: SummaryShortcutId) => {
    const next = addSummaryShortcut(list, id);
    apply(next, O.added(title(id), next.indexOf(id) + 1, next.length));
  };
  const listRole = (name: string) => (Platform.OS === 'web' ? ({ role: 'list', 'aria-label': name } as object) : {});
  const itemRole = Platform.OS === 'web' ? ({ role: 'listitem' } as object) : {};

  return (
    <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose} {...({ 'aria-label': O.title } as object)}>
      <View style={styles.backdrop}>
        <View style={[styles.box, { maxHeight: Math.max(320, Math.round(height * 0.9)) }]} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={{ gap: space[3] }} style={{ flexShrink: 1 }}>
            <Txt variant="title" accessibilityRole="header" aria-level={2}>
              {O.title}
            </Txt>
            <Txt color={colors.textSecondary}>{O.intro}</Txt>
            {multiSpace ? (
              <Txt variant="label" color={colors.textSecondary}>
                {O.spaceNote(SPACE_NAME[shortcutSpace])}
              </Txt>
            ) : null}

            <Txt variant="label" accessibilityRole="header" aria-level={3} style={styles.section}>
              {O.chosenTitle}
            </Txt>
            {list.length === 0 ? (
              <Txt variant="label" color={colors.textSecondary}>
                {O.noneChosen}
              </Txt>
            ) : (
              <View {...listRole(O.chosenTitle)}>
                {list.map((id, i) => (
                  <View key={id} {...itemRole} style={[styles.choice, stacked && styles.choiceStacked, i < list.length - 1 && styles.divider]}>
                    <ChoiceName icon={icons ? ICON[id] : null} title={title(id)} note={note(id)} label={O.position(title(id), i + 1, list.length)} />
                    <View style={[styles.actions, stacked && styles.actionsStacked]}>
                      <IconAction icon={ArrowUp} label={O.moveUp(title(id))} disabled={i === 0} onPress={() => move(id, -1)} />
                      <IconAction icon={ArrowDown} label={O.moveDown(title(id))} disabled={i === list.length - 1} onPress={() => move(id, 1)} />
                      <IconAction icon={X} label={O.remove(title(id))} onPress={() => remove(id)} />
                    </View>
                  </View>
                ))}
              </View>
            )}

            {others.length > 0 ? (
              <>
                <Txt variant="label" accessibilityRole="header" aria-level={3} style={styles.section}>
                  {O.othersTitle}
                </Txt>
                {full ? (
                  <Txt variant="label" color={colors.textSecondary}>
                    {O.full}
                  </Txt>
                ) : null}
                <View {...listRole(O.othersTitle)}>
                  {others.map((id, i) => (
                    <View key={id} {...itemRole} style={[styles.choice, stacked && styles.choiceStacked, i < others.length - 1 && styles.divider]}>
                      <ChoiceName icon={icons ? ICON[id] : null} title={title(id)} note={note(id)} />
                      <View style={[styles.actions, stacked && styles.actionsStacked]}>
                        <IconAction icon={Plus} label={O.add(title(id))} disabled={full} onPress={() => add(id)} />
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            {/* No fim da lista, e não preso embaixo: com a letra grande, a rolagem fica com o espaço. */}
            <Button
              label={O.reset}
              tone="soft"
              style={styles.reset}
              disabled={!customized && isDefaultSummaryShortcuts(list, shortcutSpace)}
              onPress={() => {
                onReset();
                setSaid(O.resetDone);
              }}
            />
            {/* Região viva escondida só da vista (1×1 px cortado): cada mudança é dita uma vez ao leitor de tela. */}
            <View style={styles.liveClip} accessibilityElementsHidden={Platform.OS === 'ios'}>
              <Txt style={styles.liveText} accessibilityLiveRegion="polite" aria-live="polite">
                {said}
              </Txt>
            </View>
          </ScrollView>
          <Button label={O.done} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

/** O ícone e o nome do atalho na folha, com a legenda de quando ele aparece (investimentos, quem anota). */
function ChoiceName({ icon: Icon, title, note, label }: { icon: LucideIcon | null; title: string; note: string | null; label?: string }) {
  return (
    <View style={styles.choiceName} accessible={label !== undefined} accessibilityLabel={label ? [label, note].filter(Boolean).join('. ') : undefined}>
      {Icon ? (
        <View style={styles.icon}>
          <Icon size={18} color={colors.brandText} strokeWidth={2.25} aria-hidden />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }}>
          {title}
        </Txt>
        {note ? (
          <Txt variant="caption" color={colors.textSecondary}>
            {note}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

/** Botão só com o ícone (44 × 44 px), com o nome que diz a ação e o atalho ("Subir Calendário do mês"). */
function IconAction({ icon: Icon, label, disabled, onPress }: { icon: LucideIcon; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(st) => [styles.iconAction, disabled && styles.iconActionDisabled, st.pressed && { opacity: 0.7 }, (st as { focused?: boolean }).focused && styles.focusRing]}>
      <Icon size={20} color={disabled ? colors.textSecondary : colors.brandText} strokeWidth={2.25} aria-hidden />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 10, minHeight: 56 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  icon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  focusRing: { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid', outlineOffset: 2 } as object,
  // "Organizar atalhos": um link pequeno no fim do cartão, à esquerda; sozinho (nenhum atalho escolhido), sem a folga de cima.
  organize: { alignSelf: 'flex-start', paddingHorizontal: 0, marginTop: space[1] },
  organizeAlone: { marginTop: 0 },
  backdrop: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: space[4] },
  box: { width: '100%', maxWidth: 480, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space[5], gap: space[3] },
  section: { fontFamily: fonts.bold, marginTop: space[1] },
  reset: { marginTop: space[1] },
  choice: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2], minHeight: 56 },
  choiceStacked: { flexDirection: 'column', alignItems: 'stretch' },
  choiceName: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  actions: { flexDirection: 'row', gap: space[1], flexShrink: 0 },
  actionsStacked: { justifyContent: 'flex-end' },
  iconAction: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandTint },
  iconActionDisabled: { backgroundColor: colors.muted },
  liveClip: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
  liveText: { width: 240 },
});
