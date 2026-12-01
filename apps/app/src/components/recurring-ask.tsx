import { RECURRING_ASK_TEXT, recurringDismissKey, rememberRecurringDismiss, typedRecurringMonths, typedRecurringSuggestion, type FinancialRecord } from '@clarevo/core';
import { Repeat } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, LinkButton, Txt } from '@/components/ui';
import { getPrefs, loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { useRecordsOfMonths, useSeriesList } from '@/state/data';
import { useSession } from '@/state/session';
import { colors, fonts, space } from '@/theme/tokens';

/**
 * "Parece que se repete" (D-135, item 9), no detalhe do gasto logo depois de salvar, abaixo da linha do orçamento (D-089 E) e dos botões
 * "Ver resumo do mês" e "Anotar outro gasto": a mesma regra da importação de extrato (`typedRecurringSuggestion`), com os gastos já
 * anotados no mesmo espaço no mês do gasto e nos 2 anteriores (as leituras do mês de sempre) e os gastos fixos do espaço. "Anotar como
 * gasto fixo" abre o cadastro preenchido (descrição, valor, dia, categoria e espaço), e a pessoa confere e salva; "Não sugerir de novo"
 * guarda a chave só neste aparelho. Enquanto os dados carregam, ou se uma leitura falha, nada aparece. Nada é gravado no servidor.
 */
export function RecurringAsk({ record, canWrite, onAccept }: { record: FinancialRecord; canWrite: boolean; onAccept: () => void }) {
  const { user, auth } = useSession();
  const persist = auth.mode !== 'demo';
  const [dismissed, setDismissed] = useState(false);
  const on = canWrite && record.kind === 'despesa' && record.commitmentId === null && record.invoice === null && !dismissed;
  const months = useMemo(() => typedRecurringMonths(record.occurredOn), [record.occurredOn]);
  const results = useRecordsOfMonths(on ? record.contextId : undefined, months);
  const series = useSeriesList(on ? record.contextId : undefined);
  const prefs = useDevicePrefs(user?.id);
  // As dispensas ficam nas preferências deste aparelho; o formulário já as leu, mas o detalhe pode abrir antes.
  useEffect(() => {
    if (on && user) void loadPrefs(user.id, persist);
  }, [on, user, persist]);
  const ready = on && prefs !== undefined && series.data !== undefined && results.every((r) => r.isSuccess);
  const suggestion = useMemo(() => {
    if (!ready) return null;
    const history = results.flatMap((r) => r.data ?? []);
    // Todas as descrições que os gastos fixos do espaço já tiveram (a vigente e as anteriores), como na importação.
    const seriesDescriptions = (series.data ?? []).flatMap((s) => s.terms.map((t) => t.description));
    return typedRecurringSuggestion(record, history, { seriesDescriptions, dismissed: prefs?.recurringDismissed ?? [] });
  }, [ready, results, series.data, record, prefs?.recurringDismissed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!suggestion) return null;
  const T = RECURRING_ASK_TEXT;
  const dismiss = () => {
    setDismissed(true);
    if (!user) return;
    const current = getPrefs(user.id)?.recurringDismissed ?? [];
    updatePrefs(user.id, { recurringDismissed: rememberRecurringDismiss(current, recurringDismissKey(record.contextId, suggestion.key)) }, persist);
  };

  return (
    <Card style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
        <Repeat size={22} color={colors.brandText} aria-hidden />
        <Txt style={{ flex: 1, fontFamily: fonts.bold }} accessibilityRole="header" aria-level={2}>
          {T.body}
        </Txt>
      </View>
      <Txt variant="caption" color={colors.textSecondary}>
        {T.basis(record.description, suggestion.months)}
      </Txt>
      <Button label={T.accept} accessibilityLabel={T.acceptA11y(record.description)} tone="soft" onPress={onAccept} />
      <LinkButton label={T.dismiss} accessibilityLabel={T.dismissA11y(record.description)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={dismiss} />
    </Card>
  );
}
