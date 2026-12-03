import {
  ACCOUNTING_TEXT,
  DEFAULT_EXPORT_FORMAT,
  DEFAULT_EXPORT_PERIOD,
  EXPORT_FORMATS,
  EXPORT_PERIODS,
  EXPORT_TEXT,
  buildExportFiles,
  exportAfterAuth,
  loadExportSource,
  webLockOn,
  type ExportFile,
  type ExportFiles,
  type ExportFormat,
  type ExportPeriod,
} from '@clarevo/core';
import { useLocalSearchParams } from 'expo-router';
import { AlertCircle, Check, Download, FileText, Info, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ContextPill, SubHeader } from '@/components/header';
import { ChoiceGroup } from '@/components/series-parts';
import { ErrorState } from '@/components/states';
import { Banner, Button, Card, Chip, Screen, Txt } from '@/components/ui';
import { useWideLayout } from '@/lib/layout';
import { authenticate, DEVICE_FEATURES } from '@/lib/device';
import { getPrefs, loadPrefs } from '@/lib/device-prefs';
import { EXPORT_LOGO_SVG } from '@/lib/export-logo';
import { cleanupExportFiles, deliverExportFile, EXPORT_NATIVE, type DeliverResult } from '@/lib/export-share';
import { useValuesHidden } from '@/lib/privacy';
import { unlockWebLock, WEB_LOCK } from '@/lib/web-lock';
import { useSpace } from '@/state/data';
import { useAccounting, useBusiness } from '@/state/business';
import { useRepo, useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const T = EXPORT_TEXT;

type Msg = { tone: 'erro' | 'sucesso' | 'info'; text: string } | null;

/**
 * Exportar meus dados (D-047, docs/08 §5 item 14): o período e o formato (planilha CSV ou resumo em PDF), o arquivo montado neste
 * aparelho com as leituras de sempre (nada novo vai ao servidor) e entregue pelo compartilhamento do aparelho ou, na web, por
 * download e página de impressão. O app não grava nada: nem o arquivo, nem o período escolhido. Com "Pedir biometria ao abrir"
 * ligado (D-025), a biometria é pedida antes de gerar. O arquivo sempre leva os valores, mesmo com "Ocultar valores" ligado. D-123: aberta
 * por "Negócios que você acompanha" (?contabilidade=<id>), exporta só aquele negócio, sem a escolha do espaço. Enquanto a lista dos negócios
 * acompanhados não chega, "Preparar arquivo" fica desligado; se a leitura falhar, a tela mostra a falha com "Tentar de novo" (nada é
 * exportado por engano). Com o Plus fechado ou sem acompanhar o negócio, o endereço abre a exportação de sempre (nada novo aparece).
 */
export default function ExportarScreen() {
  const { user, auth, today } = useSession();
  const repo = useRepo();
  const wide = useWideLayout();
  const personalId = useSpace().data?.personalContextId;
  // Espaço Negócio (D-113): quem tem um negócio escolhe o espaço do arquivo (o Pessoal, como sempre, ou o negócio).
  const business = useBusiness().data;
  // Aberta pelo "Resumo do ano" ou pelo "Encerrar o espaço Negócio" (D-121): o negócio e o período já escolhidos (?espaco=negocio&periodo=...).
  // Pela área da Contabilidade (D-123): ?contabilidade=<id>, o negócio acompanhado.
  const params = useLocalSearchParams<{ espaco?: string; periodo?: string; contabilidade?: string }>();
  const accountingId = typeof params.contabilidade === 'string' && params.contabilidade !== '' ? params.contabilidade : null;
  const accounting = useAccounting(accountingId !== null);
  const followed = accountingId && accounting.data?.plusOpen ? (accounting.data.businesses.find((b) => b.id === accountingId) ?? null) : null;
  const [scope, setScope] = useState<'pessoal' | 'negocio'>(params.espaco === 'negocio' ? 'negocio' : 'pessoal');
  // Só o negócio acompanhado (com o Plus aberto) muda a tela; um endereço com outro id fica na exportação de sempre (nada novo aparece).
  // Enquanto a lista não chega, nada é exportado por engano.
  const accountantMode = followed !== null;
  const waiting = accountingId !== null && accounting.isPending;
  const onBusiness = accountantMode || (scope === 'negocio' && Boolean(business));
  const businessName = followed ? followed.name : (business?.name ?? '');
  const contextId = waiting ? undefined : followed ? followed.id : onBusiness ? business!.id : personalId;
  const hidden = useValuesHidden();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';

  const [period, setPeriod] = useState<ExportPeriod>(
    (EXPORT_PERIODS as readonly string[]).includes(params.periodo ?? '') ? (params.periodo as ExportPeriod) : DEFAULT_EXPORT_PERIOD,
  );
  const [format, setFormat] = useState<ExportFormat>(DEFAULT_EXPORT_FORMAT);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [ready, setReady] = useState<ExportFiles | null>(null);
  const [delivering, setDelivering] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // Ao abrir a tela, sai o que uma exportação anterior deixou no cache do aparelho (no Android a cópia fica até aqui).
  useEffect(() => {
    cleanupExportFiles();
  }, []);

  // Preferências do aparelho (biometria) lidas ao abrir a tela.
  useEffect(() => {
    if (userId) loadPrefs(userId, persist);
  }, [userId, persist]);

  // O arquivo pronto vale para o período e o formato escolhidos: mudar um deles tira o arquivo e os avisos.
  const choose = (patch: { period?: ExportPeriod; format?: ExportFormat; scope?: 'pessoal' | 'negocio' }) => {
    if (busy) return;
    if (patch.period) setPeriod(patch.period);
    if (patch.format) setFormat(patch.format);
    if (patch.scope) setScope(patch.scope);
    setReady(null);
    setMsg(null);
    setDone(null);
  };

  const prepare = async () => {
    if (busy || !contextId || !userId) return;
    setBusy(true);
    setMsg(null);
    setReady(null);
    setDone(null);
    cleanupExportFiles();
    try {
      const prefs = getPrefs(userId) ?? (await loadPrefs(userId, persist));
      // Com a trava ligada, a confirmação do aparelho antes: no celular, a biometria; na web (D-136), a chave de acesso, pedida na hora do
      // toque (lib/web-lock.web.ts).
      const askNative = DEVICE_FEATURES && prefs.biometricLock;
      const askWeb = !DEVICE_FEATURES && WEB_LOCK && webLockOn(prefs.biometricLock, prefs.webLockCredential);
      if (askNative || askWeb) {
        const gate = exportAfterAuth(await (askNative ? authenticate(T.biometricPrompt) : unlockWebLock(prefs.webLockCredential)));
        if (gate !== 'seguir') {
          setMsg({ tone: gate === 'cancelado' ? 'info' : 'erro', text: gate === 'cancelado' ? T.biometricCancelled : T.biometricFailed });
          return;
        }
      }
      const load = await loadExportSource(repo, contextId, period, today, { withInvoices: format === 'pdf' });
      if (!load.ok) {
        setMsg({ tone: 'erro', text: T.tooMany });
        return;
      }
      // No negócio (D-122), o CSV de lançamentos leva as marcas das entradas (Nota fiscal e Quem pagou).
      const built = buildExportFiles({ ...load.source, business: onBusiness }, format, { logoSvg: EXPORT_LOGO_SVG });
      if (built.empty) setMsg({ tone: 'info', text: `${T.emptyTitle}. ${T.emptyBody}` });
      else setReady(built);
    } catch {
      setMsg({ tone: 'erro', text: T.loadFailed });
    } finally {
      setBusy(false);
    }
  };

  const deliver = (file: ExportFile) => {
    if (delivering) return;
    setDelivering(file.id);
    setMsg(null);
    setDone(null);
    // Sem espera antes da entrega: na web, a janela de impressão precisa abrir direto do toque.
    deliverExportFile(file, T.title).then((r) => {
      setDelivering(null);
      if (r === 'ok') {
        setDone(file.id);
        setMsg({ tone: 'sucesso', text: file.kind === 'pdf' && !EXPORT_NATIVE ? T.pdfOpened : EXPORT_NATIVE ? T.fileDone.native : T.fileDone.web });
      } else setMsg({ tone: 'erro', text: failureText(r) });
    });
  };

  const hint = EXPORT_NATIVE ? T.readyHint.native : T.readyHint.web;
  // Computador: as notas pequenas param em 560 px (revisão visual de 23/11/2026: com 720 px, a linha passava de 110 letras).
  const note = wide ? { maxWidth: 560 } : undefined;

  // Aberta pela Contabilidade e a lista falhou: a falha, sem cair na exportação do Pessoal (o texto é o de sempre da tela).
  if (accountingId !== null && accounting.isError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SubHeader title={T.title} />
        <Screen contentStyle={{ padding: space[5], gap: space[4] }}>
          <ErrorState message={T.loadFailed} onRetry={() => accounting.refetch()} />
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader
        title={accountantMode ? ACCOUNTING_TEXT.export : T.title}
        right={<ContextPill label={onBusiness ? businessName : 'Pessoal'} fixed />}
      />
      <Screen contentStyle={{ padding: space[5], gap: space[4] }}>
        <Txt color={colors.textSecondary}>{accountantMode ? ACCOUNTING_TEXT.exportIntro : T.intro}</Txt>
        {accountantMode ? null : (
          <Txt variant="caption" color={colors.textSecondary} style={note}>
            {T.portability}
          </Txt>
        )}

        <Card style={{ gap: space[4] }}>
          {business && !accountantMode ? (
            <ChoiceGroup label={T.spaceLabel}>
              <Chip label="Pessoal" selected={!onBusiness} onPress={() => choose({ scope: 'pessoal' })} />
              <Chip label={business.name} selected={onBusiness} onPress={() => choose({ scope: 'negocio' })} />
            </ChoiceGroup>
          ) : null}
          <ChoiceGroup label={T.periodLabel}>
            {EXPORT_PERIODS.map((p) => (
              <Chip key={p} label={T.periods[p]} selected={period === p} onPress={() => choose({ period: p })} />
            ))}
          </ChoiceGroup>
          <ChoiceGroup label={T.formatLabel} hint={T.formatHints[format]}>
            {EXPORT_FORMATS.map((f) => (
              <Chip key={f} label={T.formats[f]} selected={format === f} onPress={() => choose({ format: f })} />
            ))}
          </ChoiceGroup>
        </Card>

        <Card style={{ gap: space[2] }}>
          <Txt variant="title" accessibilityRole="header" aria-level={2}>
            {T.contentTitle}
          </Txt>
          <Txt color={colors.textSecondary}>{format === 'csv' ? (onBusiness ? T.contentCsvBusiness : T.contentCsv) : T.contentPdf}</Txt>
          <Txt variant="caption" color={colors.textSecondary} style={note}>
            {onBusiness ? T.notIncludedBusiness(businessName) : T.notIncluded}
          </Txt>
          {hidden ? (
            <Banner tone="info" icon={Info} live={false}>
              <Txt variant="label">{T.valuesNote}</Txt>
            </Banner>
          ) : (
            <Txt variant="caption" color={colors.textSecondary} style={note}>
              {T.valuesNote}
            </Txt>
          )}
          <Txt variant="caption" color={colors.textSecondary} style={note}>
            {T.sensitiveNote}
          </Txt>
        </Card>

        <Button label={T.prepare} icon={FileText} busy={busy} busyLabel={T.preparing} disabled={!contextId} onPress={prepare} />

        {msg ? (
          <Banner tone={msg.tone} icon={msg.tone === 'erro' ? AlertCircle : msg.tone === 'sucesso' ? Check : Info}>
            <Txt variant="label" color={msg.tone === 'erro' ? colors.error : msg.tone === 'sucesso' ? colors.successText : colors.text}>
              {msg.text}
            </Txt>
          </Banner>
        ) : null}

        {ready ? (
          <Card style={{ gap: space[3] }}>
            <Txt variant="title" accessibilityRole="header" aria-level={2}>
              {T.readyTitle}
            </Txt>
            <View style={{ gap: space[1] }} accessibilityLiveRegion="polite">
              <Txt variant="label">{T.readyCounts(ready.recordCount, ready.purchaseCount, ready.investmentCount)}</Txt>
              <Txt variant="caption" color={colors.textSecondary} style={note}>
                {T.readyPeriod(ready.periodLabel)}
              </Txt>
            </View>
            <Txt variant="caption" color={colors.textSecondary} style={note}>
              {hint}
            </Txt>
            {ready.files.map((file) => (
              <Button
                key={file.id}
                label={T.fileButton(file.id, EXPORT_NATIVE)}
                icon={done === file.id ? Check : EXPORT_NATIVE ? Share2 : Download}
                tone="soft"
                busy={delivering === file.id}
                busyLabel={T.preparing}
                disabled={delivering !== null}
                onPress={() => deliver(file)}
              />
            ))}
          </Card>
        ) : null}
      </Screen>
    </View>
  );
}

function failureText(r: Exclude<DeliverResult, 'ok'>): string {
  return r === 'bloqueado' ? T.popupBlocked : r === 'indisponivel' ? T.shareUnavailable : T.shareFailed;
}
