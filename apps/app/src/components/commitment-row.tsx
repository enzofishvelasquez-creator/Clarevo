import {
  commitmentDueNotice,
  commitmentSituation,
  dueText,
  formatMonthBR,
  isStackedLayout,
  monthOf,
  occurrenceLabel,
  type AnnualGroup,
  type Commitment,
  type IsoDate,
} from '@clarevo/core';
import { AlarmClock, AlertCircle, CalendarClock, CalendarRange, Check, CircleDashedCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { DueDaySign } from '@/components/due-day-notice';
import { Txt, clampLines } from '@/components/ui';
import { maskMoneyLabel, maskMoneyText, moneyA11y, moneyText, useValuesHidden } from '@/lib/privacy';
import { colors, fonts, radius, space, tabular } from '@/theme/tokens';

/**
 * Ícone e cores de cada situação. O texto da situação sempre acompanha o ícone (nunca só a cor), e cada situação tem um desenho próprio,
 * que se reconhece em preto e branco (D-140, princípio 4 do estudo docs/54): calendário com relógio (a vencer), despertador (vence hoje;
 * o relógio é o de "Juros e multas"), círculo com exclamação (vencida), visto (paga) e visto num círculo tracejado (paga em parte). A
 * vencida não usa vermelho (D-140): o tom é o neutro forte (texto escuro sobre `muted`), e o vermelho fica para erros e excluir.
 */
export const SITUATION_LOOK = {
  a_vencer: { Icon: CalendarClock, fg: colors.brandText, bg: colors.brandTint, label: 'A vencer' },
  vence_hoje: { Icon: AlarmClock, fg: colors.brandText, bg: colors.brandTint, label: 'Vence hoje' },
  vencida: { Icon: AlertCircle, fg: colors.text, bg: colors.muted, label: 'Vencida' },
  paga: { Icon: Check, fg: colors.successText, bg: colors.successTint, label: 'Paga' },
  // A conta de uma fatura paga por menos que o total (CL-07): igual à tela da fatura ("Paga em parte").
  paga_em_parte: { Icon: CircleDashedCheck, fg: colors.successText, bg: colors.successTint, label: 'Paga em parte' },
} as const;

/** Ação rápida abaixo da linha, como "Já paguei" (nome acessível com a conta e o vencimento). */
export interface RowAction {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
}

/**
 * Linha de conta a pagar: abre o detalhe; nenhuma ação aninhada. Conta de gasto fixo leva o rótulo em texto
 * ("Todo mês", "Parcela 13 de 48") e, com valor estimado, "≈" no valor e "estimado" na legenda (nunca só a cor).
 * Conta em aberto que vence em sábado, domingo ou feriado nacional (D-060 item 3 e D-061) tem a legenda "Vence terça, 13/10 (próximo dia
 * útil)", fica "a vencer" até esse dia terminar e leva, abaixo, o sinal "Não é dia útil · vencimento anotado: domingo, 11/10": texto com
 * ícone, discreto, e a data de vencimento não muda. Conta do ano não ganha o próximo dia útil: a legenda é a de sempre e o sinal manda
 * conferir a data no carnê ou no site do órgão.
 * action: botão secundário pequeno logo abaixo, irmão da linha (nunca dentro dela), alinhado ao texto.
 * compact (revisão das telas, 16/11/2026): só a legenda de uma linha, sem o sinal do dia útil embaixo; o aviso completo fica na tela
 * da conta (usado em "Próximos meses", que lista contas de muitos meses). O nome acessível continua com o sinal.
 */
export function CommitmentRow({
  commitment: c,
  today,
  onPress,
  last,
  action,
  compact,
}: {
  commitment: Commitment;
  today: IsoDate;
  onPress: () => void;
  last?: boolean;
  action?: RowAction;
  compact?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const hidden = useValuesHidden();
  const stacked = isStackedLayout(width, fontScale);
  const situation = commitmentSituation(c, today);
  const look = SITUATION_LOOK[situation];
  const due = dueText(c, today);
  const dueNotice = commitmentDueNotice(c, today);
  const paid = situation === 'paga' || situation === 'paga_em_parte' ? c.payment : null;
  const cents = paid ? paid.amountCents : c.amountCents;
  // O valor pago é sempre o real; só a conta em aberto pode estar estimada.
  const estimate = !paid && c.amountIsEstimate;
  // Paga em outro mês: o gasto conta em Pago do mês da data do pagamento, não do vencimento.
  const paidMonth = paid && monthOf(paid.paidOn) !== monthOf(c.dueOn) ? formatMonthBR(monthOf(paid.paidOn)).toLowerCase() : null;
  const seriesLabel = occurrenceLabel(c);
  const caption = [due, paidMonth ? `entra em Pago de ${paidMonth}` : null, seriesLabel, estimate ? 'estimado' : null].filter(Boolean).join(' · ');
  const showsPlanned = Boolean(paid && paid.amountCents !== c.amountCents);
  const previsto = showsPlanned ? `Previsto ${moneyText(c.amountCents, hidden)}` : null;
  // A descrição e o vencimento abrem o nome acessível (as buscas por linha dependem desse começo).
  const label =
    `${c.description}, ${due.charAt(0).toLowerCase()}${due.slice(1)}, ` +
    (estimate ? `cerca de ${moneyA11y(cents, hidden)}, valor estimado` : moneyA11y(cents, hidden)) +
    (paidMonth ? `, entra em Pago de ${paidMonth}` : '') +
    (showsPlanned ? `, previsto ${moneyA11y(c.amountCents, hidden)}`.toLowerCase() : '') +
    (c.series ? seriesA11y(c.series.kind, seriesLabel!) : '') +
    (dueNotice ? `, ${dueNotice.signA11y}` : '');

  const amount = (
    <View style={stacked ? undefined : styles.amountCol}>
      <Txt variant="label" style={[styles.amount, tabular]}>
        {estimate ? `≈ ${moneyText(cents, hidden)}` : moneyText(cents, hidden)}
      </Txt>
      {previsto ? (
        <Txt variant="caption" color={colors.textSecondary}>
          {previsto}
        </Txt>
      ) : null}
    </View>
  );

  const row = (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={c.invoice ? 'Abre a fatura' : 'Abre a conta a pagar'}
      style={(s) => [
        styles.row,
        action ? styles.rowWithAction : !last && styles.divider,
        s.pressed && { opacity: 0.7 },
        (s as { focused?: boolean }).focused && { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid' },
      ]}>
      <View style={[styles.icon, { backgroundColor: look.bg }]}>
        <look.Icon size={18} color={situation === 'paga' || situation === 'paga_em_parte' ? colors.success : look.fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={clampLines(2)}>
          {c.description}
        </Txt>
        <Txt
          variant="caption"
          color={situation === 'vencida' ? colors.text : colors.textSecondary}
          style={situation === 'vence_hoje' || situation === 'vencida' ? { fontFamily: fonts.bold } : undefined}>
          {caption}
        </Txt>
        {dueNotice && !compact ? <DueDaySign notice={dueNotice} /> : null}
        {stacked ? amount : null}
      </View>
      {stacked ? null : amount}
    </Pressable>
  );
  if (!action) return row;
  return (
    <View style={[styles.withAction, !last && styles.divider]}>
      {row}
      <RowActionButton {...action} />
    </View>
  );
}

/** Botão secundário pequeno (alvo de 44 px), no tom suave da marca; sem cor de alerta. */
export function RowActionButton({ label, accessibilityLabel, onPress, icon: Icon = Check, disabled }: RowAction) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={(s) => [
        styles.action,
        { backgroundColor: s.pressed ? colors.brandTintPressed : colors.brandTint, opacity: disabled ? 0.65 : 1 },
        !disabled && (s as { focused?: boolean }).focused && { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid', outlineOffset: 2 },
      ]}>
      <Icon size={18} color={colors.brandText} strokeWidth={2.25} />
      <Txt variant="label" color={colors.brandText} style={{ fontFamily: fonts.bold, flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Fim do nome acessível: ", parcela 13 de 48", ", gasto fixo", ", conta do ano de 2027" ou ", parcela 3 de 10 de 2027, conta do ano". */
function seriesA11y(kind: NonNullable<Commitment['series']>['kind'], label: string): string {
  const lower = `${label.charAt(0).toLowerCase()}${label.slice(1)}`.replace(/(\d{4})\/(\d{4})/, '$1 a $2');
  if (kind === 'parcelada') return `, ${lower}`;
  if (kind === 'anual') return lower.startsWith('conta do ano') ? `, ${lower}` : `, ${lower}, conta do ano`;
  return ', gasto fixo';
}

/**
 * Parcelas da mesma conta do ano e do mesmo ano, numa linha só ("IPTU de 2027 · 10 parcelas, de 10/02 a 10/11/2027 ·
 * estimado · ≈ R$ 1.800,00"). O toque abre a conta do ano; um único nome acessível descreve o grupo.
 */
export function AnnualGroupRow({ group: g, onPress, last }: { group: AnnualGroup; onPress: () => void; last?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const hidden = useValuesHidden();
  const stacked = isStackedLayout(width, fontScale);
  const amount = (
    <View style={stacked ? undefined : styles.amountCol}>
      <Txt variant="label" style={[styles.amount, tabular]}>
        {g.approximate ? `≈ ${moneyText(g.totalCents, hidden)}` : moneyText(g.totalCents, hidden)}
      </Txt>
    </View>
  );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={maskMoneyLabel(g.a11yLabel, hidden)}
      accessibilityHint="Abre a conta do ano"
      style={(s) => [
        styles.row,
        !last && styles.divider,
        s.pressed && { opacity: 0.7 },
        (s as { focused?: boolean }).focused && { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid' },
      ]}>
      <View style={[styles.icon, { backgroundColor: colors.brandTint }]}>
        <CalendarRange size={18} color={colors.brandText} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={clampLines(2)}>
          {g.title}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {maskMoneyText(g.caption, hidden)}
        </Txt>
        {stacked ? amount : null}
      </View>
      {stacked ? null : amount}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], minHeight: 56 },
  rowWithAction: { paddingBottom: space[2] },
  withAction: { paddingBottom: space[3] },
  // Alinhado ao texto da linha (ícone de 40 px + espaço).
  action: {
    alignSelf: 'flex-start',
    marginLeft: 40 + space[3],
    minHeight: 44,
    paddingHorizontal: space[4],
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  amountCol: { flexShrink: 0, alignItems: 'flex-end' },
  amount: { fontFamily: fonts.bold, fontSize: 15 },
  icon: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
