import { CALENDAR_FILE_TEXT, calendarFileRange, loadCalendarFile } from '@clarevo/core';
import { Check, CalendarDays, Info } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Banner, Button, Card, Txt } from '@/components/ui';
import { useContextChange } from '@/lib/context-change';
import { cleanupExportFiles, deliverExportFile, EXPORT_NATIVE } from '@/lib/export-share';
import { useWideLayout } from '@/lib/layout';
import { useRepo, useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const T = CALENDAR_FILE_TEXT;

/**
 * "Adicionar ao calendário" (D-135, item 11), em Contas a pagar e no Calendário do mês: lê as contas em aberto do espaço escolhido (de hoje
 * até o fim do terceiro mês seguinte, com a previsão dos gastos fixos e as faturas), monta o arquivo .ics neste aparelho (core:
 * calendar-file.ts) e entrega pelo caminho da exportação (D-047): download na web, compartilhamento no celular. Cada evento só tem o título
 * "Conta a pagar", sem valor nem descrição, porque o calendário fica sincronizado fora do Clarevo e aparece na tela bloqueada. Nada é gravado
 * e nada vai a servidor além das leituras de sempre. Na demonstração, o arquivo sai com as contas de exemplo.
 */
export function CalendarFileCard({ contextId }: { contextId: string | undefined }) {
  const repo = useRepo();
  const { today } = useSession();
  const wide = useWideLayout();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'sucesso' | 'info'; text: string; hint?: string } | null>(null);
  // Outro espaço pela pílula: o aviso do arquivo anterior era do espaço de antes.
  useContextChange(contextId, () => setMsg(null));
  const { to } = calendarFileRange(today);
  // Computador: as notas param em 560 px, como na exportação.
  const note = wide ? { maxWidth: 560 } : undefined;

  const add = async () => {
    if (busy || !contextId) return;
    setBusy(true);
    setMsg(null);
    // Sai o que uma entrega anterior deixou no cache do aparelho (no Android a cópia fica até aqui).
    cleanupExportFiles();
    try {
      let result;
      try {
        result = await loadCalendarFile(repo, contextId, today, new Date());
      } catch {
        setMsg({ tone: 'info', text: T.loadFailed });
        return;
      }
      if (!result.file) {
        setMsg({ tone: 'info', text: T.empty(result.until) });
        return;
      }
      const r = await deliverExportFile(result.file, T.dialogTitle);
      // Na web, o que fazer com o arquivo baixado só aparece depois do toque; no celular, o compartilhamento já mostra os apps.
      setMsg(
        r === 'ok'
          ? { tone: 'sucesso', text: T.done(result.count, result.until), hint: EXPORT_NATIVE ? undefined : T.hint.web }
          : { tone: 'info', text: r === 'indisponivel' ? T.shareUnavailable : T.shareFailed },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: space[2] }}>
      <Button
        label={T.button}
        icon={CalendarDays}
        tone="soft"
        busy={busy}
        busyLabel={T.preparing}
        disabled={!contextId}
        onPress={add}
        style={wide ? { alignSelf: 'flex-start', minWidth: 240 } : undefined}
      />
      <View style={[{ gap: space[1] }, note]}>
        <Txt variant="caption" color={colors.textSecondary}>
          {T.intro(to)}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {T.notUpdated}
        </Txt>
      </View>
      {msg ? (
        <Banner tone={msg.tone} icon={msg.tone === 'sucesso' ? Check : Info}>
          <Txt variant="label" color={msg.tone === 'sucesso' ? colors.successText : colors.text}>
            {msg.text}
          </Txt>
          {msg.hint ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {msg.hint}
            </Txt>
          ) : null}
        </Banner>
      ) : null}
    </Card>
  );
}
