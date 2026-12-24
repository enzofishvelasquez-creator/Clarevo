import {
  DEMO_EMAIL,
  lockSwitchShown,
  webLockOn,
  REMINDER_HOURS,
  REMINDER_OFFSETS,
  REMINDER_TEXT,
  DEPOSIT_REMINDER_DAYS,
  ROUTINE_REMINDER_HOURS,
  ROUTINE_REMINDER_KINDS,
  ROUTINE_REMINDER_TEXT,
  WIDGET_TEXT,
  INVESTMENT_REMINDER_TEXT,
  anyRoutineReminder,
  holdState,
  isGoalReminderKind,
  isInvestmentReminderKind,
  reminderHoldState,
  reminderCaption,
  reminderHourA11y,
  reminderHourLabel,
  reminderOffsetLabel,
  remindersLineStatus,
  resumeHold,
  resumeReminder,
  toggleReminderOffset,
  type ReminderOffset,
} from '@clarevo/core';
import { AppWindow, Bell, BellOff, EyeOff, Settings } from 'lucide-react-native';
import { useEffect, useState, type Ref } from 'react';
import { AppState, Platform, View } from 'react-native';

import { AccountLine, useLineClosed } from '@/components/account-line';
import { CheckOption, ChoiceGroup } from '@/components/series-parts';
import { SettingSwitch } from '@/components/setting-switch';
import { Banner, Button, Chip, Txt } from '@/components/ui';
import { announceOnIOS } from '@/lib/a11y';
import { authenticate, biometricsAvailable, DEVICE_FEATURES, openDeviceSettings, type NotificationPermission } from '@/lib/device';
import { loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { PRIVACY_TEXT, setValuesHidden, webLockKeyNote } from '@/lib/privacy';
import { disableReminders, enableReminders, getNotificationPermission, type ReminderSwitch } from '@/lib/reminders';
import { createWebLock, forgetWebLock, WEB_LOCK, webLockAvailable, webLockHost } from '@/lib/web-lock';
import { widgetAvailable } from '@/lib/widget-bridge';
import { useSession } from '@/state/session';
import { colors, fonts, space } from '@/theme/tokens';

function useDeviceSettings() {
  const { user, auth } = useSession();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';
  const prefs = useDevicePrefs(userId);
  useEffect(() => {
    if (userId) loadPrefs(userId, persist);
  }, [userId, persist]);
  return { userId, persist, prefs, demo: auth.mode === 'demo' };
}

/** O que uma linha de Conta que abre ali mesmo recebe da tela: se está aberta e o toque que abre e fecha (D-141). */
type LineProps = { open: boolean; onToggle: () => void; anchorRef?: Ref<View> };

/**
 * Conta › Lembretes (em linha desde a D-141): a linha diz "Ligados" ou "Desligados" e abre ali mesmo com os lembretes de contas a pagar
 * (D-025: interruptor e horário do aviso) e os do dia a dia (D-087: um interruptor por aviso e o horário deles), com o caminho para as
 * configurações quando o aparelho bloqueia os avisos. A permissão do sistema só é pedida depois do toque. Só no app de celular: a versão
 * web não tem lembretes, e lá a linha não aparece (Conta nem a desenha).
 */
export function RemindersLine({ open, onToggle, anchorRef }: LineProps) {
  const { userId, persist, prefs, demo } = useDeviceSettings();
  const { today } = useSession();
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [busy, setBusy] = useState(false);
  // "Pelo menos uma opção fica marcada.": depois do toque na única opção marcada de "Quando avisar".
  const [offsetNote, setOffsetNote] = useState(false);

  // Conferida ao abrir Conta e ao voltar das configurações do aparelho.
  useEffect(() => {
    let alive = true;
    const check = () =>
      getNotificationPermission().then((p) => {
        if (alive) setPermission(p);
      });
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const toggle = async (which: ReminderSwitch, next: boolean) => {
    if (!userId || busy) return;
    if (!next) {
      disableReminders(userId, persist, which);
      return;
    }
    setBusy(true);
    try {
      setPermission(await enableReminders(userId, persist, which));
    } finally {
      setBusy(false);
    }
  };

  const routineOn = prefs ? anyRoutineReminder(prefs.routineReminders) : false;
  const toggleOffset = (offset: ReminderOffset) => {
    if (!userId || !prefs) return;
    const next = toggleReminderOffset(prefs.reminderOffsets, offset);
    const kept = next.length === prefs.reminderOffsets.length && next.every((o, i) => o === prefs.reminderOffsets[i]);
    setOffsetNote(kept);
    if (kept) announceOnIOS(REMINDER_TEXT.offsetsMinimum);
    else updatePrefs(userId, { reminderOffsets: next }, persist);
  };
  const body = demo ? (
    <Txt color={colors.textSecondary}>{REMINDER_TEXT.demo}</Txt>
  ) : !prefs || !permission || !userId ? null : (
    <>
      <SettingSwitch
        label={REMINDER_TEXT.toggle}
        caption={reminderCaption(prefs.reminderOffsets)}
        value={prefs.reminders}
        disabled={busy}
        onChange={(v) => toggle('contas', v)}
      />
      {prefs.reminders ? (
        <ChoiceGroup label={REMINDER_TEXT.hourLabel}>
          {REMINDER_HOURS.map((h) => (
            <Chip
              key={h}
              label={reminderHourLabel(h)}
              accessibilityLabel={reminderHourA11y(h)}
              selected={prefs.reminderHour === h}
              onPress={() => updatePrefs(userId, { reminderHour: h }, persist)}
            />
          ))}
        </ChoiceGroup>
      ) : null}
      {prefs.reminders ? (
        // D-135 (item 7): quando o aviso chega, uma ou mais opções; a última marcada não sai.
        <View style={{ gap: space[1] }}>
          <Txt variant="label" style={{ fontFamily: fonts.bold }}>
            {REMINDER_TEXT.offsetsLabel}
          </Txt>
          <Txt variant="caption" color={colors.textSecondary}>
            {REMINDER_TEXT.offsetsHint}
          </Txt>
          {REMINDER_OFFSETS.map((o) => (
            <CheckOption key={o} label={reminderOffsetLabel(o)} checked={prefs.reminderOffsets.includes(o)} onPress={() => toggleOffset(o)} />
          ))}
          {offsetNote ? (
            <Txt variant="caption" color={colors.textSecondary} accessibilityLiveRegion="polite" aria-live="polite">
              {REMINDER_TEXT.offsetsMinimum}
            </Txt>
          ) : null}
        </View>
      ) : null}
      <View style={{ gap: space[1] }}>
        <Txt variant="label" accessibilityRole="header" aria-level={3}>
          {ROUTINE_REMINDER_TEXT.section}
        </Txt>
        <Txt color={colors.textSecondary}>{ROUTINE_REMINDER_TEXT.intro}</Txt>
      </View>
      {ROUTINE_REMINDER_KINDS.map((k) => {
        // Investimentos (D-104, item 6) e metas (D-135, item 5): adiado ou pausado pela tela do lembrete, com o caminho para retomar.
        const hold = !prefs.routineReminders[k]
          ? null
          : isInvestmentReminderKind(k)
            ? reminderHoldState(prefs.investmentReminderHolds, k, today)
            : isGoalReminderKind(k)
              ? holdState(prefs.goalReminderHolds, k, today)
              : null;
        const holdLine = hold ? INVESTMENT_REMINDER_TEXT.settingsState(hold) : null;
        const resume = () =>
          isInvestmentReminderKind(k)
            ? updatePrefs(userId, { investmentReminderHolds: resumeReminder(prefs.investmentReminderHolds, k) }, persist)
            : isGoalReminderKind(k)
              ? updatePrefs(userId, { goalReminderHolds: resumeHold(prefs.goalReminderHolds, k) }, persist)
              : undefined;
        return (
          <View key={k} style={{ gap: space[1] }}>
            <SettingSwitch
              label={ROUTINE_REMINDER_TEXT.kinds[k].toggle}
              caption={ROUTINE_REMINDER_TEXT.kinds[k].caption}
              value={prefs.routineReminders[k]}
              disabled={busy}
              onChange={(v) => toggle(k, v)}
            />
            {holdLine ? (
              <View style={{ gap: space[1] }}>
                <Txt variant="caption" color={colors.textSecondary}>
                  {holdLine}
                </Txt>
                <Button label={INVESTMENT_REMINDER_TEXT.resume} tone="ghost" compact onPress={resume} />
              </View>
            ) : null}
          </View>
        );
      })}
      {prefs.routineReminders.aporte || prefs.routineReminders.aporte_investimentos ? (
        <ChoiceGroup label={ROUTINE_REMINDER_TEXT.depositDayLabel}>
          {DEPOSIT_REMINDER_DAYS.map((d) => (
            <Chip
              key={d}
              label={ROUTINE_REMINDER_TEXT.depositDay(d)}
              selected={prefs.depositReminderDay === d}
              onPress={() => updatePrefs(userId, { depositReminderDay: d }, persist)}
            />
          ))}
        </ChoiceGroup>
      ) : null}
      {routineOn ? (
        <ChoiceGroup label={ROUTINE_REMINDER_TEXT.hourLabel}>
          {ROUTINE_REMINDER_HOURS.map((h) => (
            <Chip
              key={h}
              label={reminderHourLabel(h)}
              accessibilityLabel={reminderHourA11y(h)}
              selected={prefs.routineReminderHour === h}
              onPress={() => updatePrefs(userId, { routineReminderHour: h }, persist)}
            />
          ))}
        </ChoiceGroup>
      ) : null}
      {(prefs.reminders || routineOn) && !permission.granted ? (
        <View style={{ gap: space[2] }}>
          <Banner tone="info" icon={BellOff}>
            <Txt variant="label">{REMINDER_TEXT.denied}</Txt>
          </Banner>
          <Button label={REMINDER_TEXT.openSettings} icon={Settings} tone="soft" onPress={openDeviceSettings} />
        </View>
      ) : null}
    </>
  );

  // A situação só com as preferências e a permissão lidas, fora da demonstração (lá nenhum aviso é agendado): antes disso a linha não
  // diz nada, para não dizer "Ligados" e trocar em seguida. Com um lembrete ligado e os avisos desativados nas configurações do aparelho,
  // a linha fechada diz isso em vez de "Ligados": o aviso e "Abrir configurações" ficam dentro.
  const status = !demo && prefs && permission ? remindersLineStatus({ bills: prefs.reminders, routine: routineOn, blocked: !permission.granted }) : null;
  useLineClosed(open, () => setOffsetNote(false));
  return (
    <AccountLine icon={Bell} label={REMINDER_TEXT.section} status={status} kind="aqui" open={open} onPress={onToggle} anchorRef={anchorRef}>
      {body}
    </AccountLine>
  );
}

/**
 * Conta › Privacidade neste aparelho (em linha desde a D-141; abre ali mesmo): "Ocultar valores ao abrir" e "Pedir biometria ao abrir"
 * (desligado por padrão). No celular, a
 * biometria aparece com biometria cadastrada e ligar pede uma confirmação antes. Na web (D-136), aparece quando o navegador tem um
 * autenticador do próprio aparelho (digital, rosto ou bloqueio de tela), e ligar cria a chave de acesso (lib/web-lock.web.ts); nunca na
 * demonstração com dados fictícios. Desligar nunca pede confirmação, nem quando a chave de acesso já não existe.
 */
export function PrivacyLine({ open, onToggle, anchorRef }: LineProps) {
  const { userId, persist, prefs, demo } = useDeviceSettings();
  const { user } = useSession();
  const seededDemo = demo && user?.email === DEMO_EMAIL;
  const [biometrics, setBiometrics] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useLineClosed(open, () => setMsg(null));

  useEffect(() => {
    if (!DEVICE_FEATURES && (!WEB_LOCK || seededDemo)) return;
    let alive = true;
    (DEVICE_FEATURES ? biometricsAvailable() : webLockAvailable()).then((ok) => {
      if (alive) setBiometrics(ok);
    });
    return () => {
      alive = false;
    };
  }, [seededDemo]);

  if (!prefs || !userId) return null;

  const lockOn = DEVICE_FEATURES ? prefs.biometricLock : webLockOn(prefs.biometricLock, prefs.webLockCredential);
  const toggleLock = async (next: boolean) => {
    if (busy) return;
    setMsg(null);
    if (!next) {
      if (DEVICE_FEATURES) updatePrefs(userId, { biometricLock: false }, persist);
      else {
        // Sem pedir a confirmação: a chave pode nem existir mais. O gerenciador de senhas fica sabendo que ela não vale mais.
        forgetWebLock(prefs.webLockCredential);
        updatePrefs(userId, { biometricLock: false, webLockCredential: null }, persist);
      }
      return;
    }
    setBusy(true);
    try {
      if (DEVICE_FEATURES) {
        const r = await authenticate(PRIVACY_TEXT.lockConfirmPrompt);
        if (r === 'ok') updatePrefs(userId, { biometricLock: true }, persist);
        else if (r !== 'cancelado') setMsg(PRIVACY_TEXT.lockConfirmFailed);
      } else {
        // Na hora do toque, sem espera antes (o Safari só cria a chave dentro de um toque).
        const { result, credential } = await createWebLock();
        if (result === 'ok' && credential) updatePrefs(userId, { biometricLock: true, webLockCredential: credential }, persist);
        else if (result !== 'cancelado') setMsg(PRIVACY_TEXT.lockConfirmFailed);
      }
    } finally {
      setBusy(false);
    }
  };
  const lockShown = DEVICE_FEATURES ? biometrics || prefs.biometricLock : WEB_LOCK && lockSwitchShown({ available: biometrics, on: lockOn, seededDemo });

  return (
    <AccountLine icon={EyeOff} label={PRIVACY_TEXT.section} kind="aqui" open={open} onPress={onToggle} anchorRef={anchorRef}>
      <SettingSwitch
        label={PRIVACY_TEXT.hideToggle}
        caption={PRIVACY_TEXT.hideCaption}
        value={prefs.hideOnOpen}
        onChange={(v) => {
          updatePrefs(userId, { hideOnOpen: v }, persist);
          setValuesHidden(v);
        }}
      />
      {lockShown ? (
        <SettingSwitch
          label={PRIVACY_TEXT.lockToggle}
          caption={DEVICE_FEATURES ? PRIVACY_TEXT.lockCaption : PRIVACY_TEXT.lockCaptionWeb}
          value={lockOn}
          disabled={busy}
          onChange={toggleLock}
        />
      ) : null}
      {lockShown && !DEVICE_FEATURES ? (
        <Txt variant="caption" color={colors.textSecondary}>
          {webLockKeyNote(webLockHost())}
        </Txt>
      ) : null}
      {msg ? (
        <Banner tone="info">
          <Txt variant="label">{msg}</Txt>
        </Banner>
      ) : null}
    </AccountLine>
  );
}

/**
 * Conta › "Widget na tela inicial" (D-052; ligado no lançamento, D-093): no celular com o widget, como pô-lo na tela inicial; na web, que
 * ele existe no app de celular, sem o interruptor (D-110); num build sem ele, que vem numa próxima versão. A escolha de mostrar ou não os
 * valores fica só neste aparelho. Desligada de início: o widget mostra
 * R$ •••• no lugar dos valores. Não depende de "Ocultar valores ao abrir" e não muda nada no app.
 */
export function WidgetLine({ open, onToggle, anchorRef }: LineProps) {
  const { userId, persist, prefs } = useDeviceSettings();
  if (!prefs || !userId) return null;
  return (
    <AccountLine icon={AppWindow} label={WIDGET_TEXT.section} kind="aqui" open={open} onPress={onToggle} anchorRef={anchorRef}>
      <Txt style={{ fontFamily: fonts.bold }}>
        {Platform.OS === 'web' ? WIDGET_TEXT.availabilityWeb : widgetAvailable() ? WIDGET_TEXT.howTo[Platform.OS === 'ios' ? 'ios' : 'android'] : WIDGET_TEXT.availabilityLater}
      </Txt>
      <Txt color={colors.textSecondary}>{WIDGET_TEXT.explain}</Txt>
      {/* Na web não há widget: o interruptor, que vale só para o aparelho, ficaria sem efeito (D-110). Como os lembretes, só o texto. */}
      {Platform.OS !== 'web' ? (
        <SettingSwitch
          label={WIDGET_TEXT.showValues}
          caption={WIDGET_TEXT.showValuesCaption}
          value={prefs.widgetShowValues}
          onChange={(v) => updatePrefs(userId, { widgetShowValues: v }, persist)}
        />
      ) : null}
    </AccountLine>
  );
}
