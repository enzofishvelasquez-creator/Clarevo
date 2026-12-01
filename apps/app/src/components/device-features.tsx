import { anyMeiReminder, anyRoutineReminder, biometricOfferFits, legalAcceptanceNeeded, REMINDER_ROUTE, REMINDER_TEXT, offerCaption, reminderOfferTitle, type PersonalSpace, type SeriesWrite } from '@clarevo/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, usePathname, type Href } from 'expo-router';
import { LockKeyhole } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/dialog';
import { useLegalAcceptance } from '@/components/legal-gate';
import { Banner, Button, Txt } from '@/components/ui';
import { signInMark } from '@/lib/auth';
import { authenticate, biometricsAvailable, DEVICE_FEATURES, listenToReminders, openDeviceSettings } from '@/lib/device';
import { deviceLock } from '@/lib/device-lock';
import { loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { externalScreenOpen } from '@/lib/external-screen';
import { firstStepTarget, signOutIntent } from '@/lib/nav';
import { PRIVACY_TEXT, setValuesHidden } from '@/lib/privacy';
import { enableReminders, queueReminders } from '@/lib/reminders';
import { queueWidget } from '@/lib/widget-sync';
import { useView } from '@/state/data';
import { useSession } from '@/state/session';
import { useSpaceStatus } from '@/state/space-status';
import { colors, radius, space } from '@/theme/tokens';

/** Espera depois de uma escrita ou da volta ao app antes de reagendar (várias escritas seguidas viram uma leitura). */
const RESCHEDULE_DELAY_MS = 800;
/** Fora do app por pelo menos 1 minuto: ao voltar, pede a biometria de novo (se ligada). */
const LOCK_AFTER_MS = 60_000;
/** Numa tela aberta pelo próprio app (câmera, arquivos, compartilhar, configurações), a trava vem depois de 10 minutos fora. */
const LOCK_AFTER_EXTERNAL_MS = 10 * 60_000;

/**
 * Recursos do Ciclo A2 montados no layout (fora de state/data.ts):
 * - "Ocultar valores ao abrir": aplica a preferência da pessoa ao abrir o app ou entrar (também na web);
 * - lembretes de vencimento e do dia a dia (só no aparelho): reagenda ao abrir, ao voltar para o app e depois de escritas, e o
 *   toque no aviso abre a tela dele (Contas a pagar, Anotar gasto, Registrar recebimento, Análises ou Resumo);
 * - widget da tela inicial (só no aparelho, só em build com o widget nativo; D-063 item 3): grava o resumo para o widget nos mesmos
 *   momentos dos lembretes, e ao mudar "Mostrar valores no widget" ou entrar e sair da conta (lib/widget-sync.ts);
 * - oferta de lembretes depois do primeiro gasto fixo salvo no Pessoal (só no aparelho);
 * - biometria ao abrir (só no aparelho), que nunca impede de sair da conta, e a oferta de ligá-la logo depois de entrar na conta, uma vez
 *   por pessoa e aparelho, como na maioria dos apps (pedido do Enzo, 16/11/2026).
 * Sem conexão ao abrir, a sessão guardada no aparelho continua (lib/supabase.ts): nada de lembretes cancelados nem de widget "sem sessão",
 * e a biometria é pedida do mesmo jeito.
 */
export function DeviceFeatures() {
  const { user, auth } = useSession();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';

  // Valores ocultos começam pela preferência da pessoa; sem sessão, nada fica oculto.
  useEffect(() => {
    if (!userId) {
      setValuesHidden(false);
      return;
    }
    let alive = true;
    loadPrefs(userId, persist).then((p) => {
      if (alive) setValuesHidden(p.hideOnOpen);
    });
    return () => {
      alive = false;
    };
  }, [userId, persist]);

  return DEVICE_FEATURES ? <NativeFeatures /> : null;
}

function NativeFeatures() {
  const { ready, user, auth, repo, offline } = useSession();
  const { status } = useSpaceStatus();
  const { setSpace, setMonth, currentMonth } = useView();
  const pathname = usePathname();
  const qc = useQueryClient();
  const userId = user?.id;
  const demo = auth.mode === 'demo';
  const persist = !demo;
  const prefs = useDevicePrefs(userId);
  // Mesma consulta do layout (sem buscar de novo): o contexto Pessoal de quem usa o aparelho.
  const space = useQuery<PersonalSpace | null>({
    queryKey: ['space', userId],
    queryFn: () => repo!.getSpace(),
    enabled: false,
  });
  const contextId = space.data?.personalContextId;

  // ---- Lembretes: reagendamento -------------------------------------------------------------
  const run = () => {
    if (!ready) return;
    if (!userId || !repo) {
      // Sem conexão para conferir a sessão guardada (e sem conseguir lê-la): não se sabe se ela acabou. Os lembretes e o widget ficam
      // como estavam; quem sai da conta, ou tem a sessão encerrada pelo servidor, passa pelo caminho de baixo.
      if (offline) return;
      // Sem sessão neste aparelho: nenhum aviso de conta fica agendado, e o widget deixa de mostrar o que a pessoa viu (na demonstração,
      // nada é gravado, nem o estado sem sessão).
      queueReminders({ enabled: false });
      queueWidget(demo ? { kind: 'demo' } : { kind: 'signed-out' });
      return;
    }
    if (!prefs || status !== 'pronto' || !contextId) return;
    const routine = anyRoutineReminder(prefs.routineReminders);
    // Lembretes do MEI (D-122): no horário dos lembretes do dia a dia; o tipo do negócio é conferido na hora de agendar.
    const mei = anyMeiReminder(prefs.meiReminders);
    if (demo || (!prefs.reminders && !routine && !mei)) queueReminders({ enabled: false });
    else {
      queueReminders({
        enabled: true,
        repo,
        contextId,
        due: prefs.reminders ? prefs.reminderHour : null,
        dueOffsets: prefs.reminderOffsets,
        routine: routine
          ? {
              hour: prefs.routineReminderHour,
              choices: prefs.routineReminders,
              depositDay: prefs.depositReminderDay,
              holds: prefs.investmentReminderHolds,
              goalHolds: prefs.goalReminderHolds,
            }
          : null,
        mei: mei ? { hour: prefs.routineReminderHour, choices: prefs.meiReminders } : null,
      });
    }
    // Widget: sempre o contexto Pessoal (nunca a Família); na demonstração, nada é gravado.
    queueWidget(demo ? { kind: 'demo' } : { kind: 'signed-in', repo, contextId, showValues: prefs.widgetShowValues });
  };
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });

  // Ao abrir, ao entrar e ao mudar uma preferência de lembrete ou um horário (e "Mostrar valores no widget").
  useEffect(() => {
    runRef.current();
  }, [ready, userId, offline, contextId, status, prefs?.reminders, prefs?.reminderHour, prefs?.reminderOffsets, prefs?.routineReminders, prefs?.meiReminders, prefs?.routineReminderHour, prefs?.depositReminderDay, prefs?.investmentReminderHolds, prefs?.goalReminderHolds, prefs?.widgetShowValues, demo]);

  // Ao voltar para o app, depois de qualquer escrita concluída e da geração do dia dos gastos fixos.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        runRef.current();
      }, RESCHEDULE_DELAY_MS);
    };
    const appState = AppState.addEventListener('change', (s) => s === 'active' && schedule());
    const mutations = qc.getMutationCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'success') schedule();
    });
    const queries = qc.getQueryCache().subscribe((e) => {
      // As escritas de investimentos vão direto ao repositório: os movimentos da carteira recarregados (depois de um aporte, por exemplo)
      // reagendam os avisos dos investimentos, como o do aporte do plano (D-099, item 12).
      const k = e.query.queryKey;
      if (e.type === 'updated' && e.action.type === 'success' && (k[0] === 'seriesSync' || (k[0] === 'investments' && k[1] === 'context-movements'))) schedule();
    });
    return () => {
      appState.remove();
      mutations();
      queries();
      if (timer) clearTimeout(timer);
    };
  }, [qc]);

  // ---- Toque no aviso: a tela do aviso, no Pessoal (Contas a pagar no mês atual; Anotar gasto, Registrar recebimento,
  // Análises ou Resumo nos lembretes do dia a dia) ---------------------------------------------------------------------
  const [pendingOpen, setPendingOpen] = useState<string | null>(null);
  useEffect(() => listenToReminders((route) => setPendingOpen(route)), []);
  useEffect(() => {
    if (!pendingOpen || status !== 'pronto' || pathname === '/carregando') return;
    const route = pendingOpen;
    setPendingOpen(null);
    setSpace('pessoal');
    setMonth(currentMonth);
    // Mês atual sempre, com um parâmetro de abertura novo: se a tela (Contas a pagar, Análises) já está aberta em outro mês, ela
    // sincroniza. Anotar gasto e Registrar recebimento abrem com a data de hoje; o Resumo, no mês de hoje (setMonth).
    const [screen, query] = route.split('?') as [string, string | undefined];
    const params: Record<string, string> = Object.fromEntries(new URLSearchParams(query ?? ''));
    if (screen === REMINDER_ROUTE || screen === '/analises') Object.assign(params, { mes: currentMonth, abrir: String(Date.now()) });
    router.navigate({ pathname: screen, params } as Href);
  }, [pendingOpen, status, pathname, setSpace, setMonth, currentMonth]);

  // ---- Oferta depois do primeiro gasto fixo salvo -------------------------------------------
  const [offer, setOffer] = useState<'pergunta' | 'negada' | null>(null);
  const [offerBusy, setOfferBusy] = useState(false);
  const offerCheck = (w: SeriesWrite, vars: unknown) => {
    const ctx = (vars as { contextId?: unknown } | undefined)?.contextId;
    if (demo || !userId || !prefs || prefs.reminders || prefs.reminderOffered) return;
    if (typeof ctx !== 'string' || ctx !== contextId || w.series.contextId !== contextId) return;
    updatePrefs(userId, { reminderOffered: true }, persist);
    // Depois da navegação para a tela da série e do aviso de "salvo".
    setTimeout(() => setOffer('pergunta'), 700);
  };
  const offerRef = useRef(offerCheck);
  useEffect(() => {
    offerRef.current = offerCheck;
  });
  useEffect(
    () =>
      qc.getMutationCache().subscribe((e) => {
        if (e.type !== 'updated' || e.action.type !== 'success') return;
        const data = e.action.data as Partial<SeriesWrite> | undefined;
        const vars = e.mutation.state.variables as { contextId?: unknown; input?: unknown } | undefined;
        // Criação de gasto fixo (create_series): resultado com série e contas, variáveis com contexto e cadastro.
        if (data?.series && Array.isArray(data.occurrences) && vars && 'contextId' in vars && 'input' in vars) offerRef.current(data as SeriesWrite, vars);
      }),
    [qc],
  );

  const acceptOffer = async () => {
    if (!userId || offerBusy) return;
    setOfferBusy(true);
    const permission = await enableReminders(userId, persist);
    setOfferBusy(false);
    setOffer(permission.granted ? null : 'negada');
  };

  // ---- Biometria ao abrir ---------------------------------------------------------------------
  const [locked, setLocked] = useState(false);
  // O aviso de aceite dos termos espera o app destravar (lib/device-lock.ts).
  useEffect(() => deviceLock.set(locked), [locked]);
  const [unlockMsg, setUnlockMsg] = useState<string | null>(null);
  const authenticating = useRef(false);
  /** Entradas na conta até aqui (lib/auth.ts, `signInMark`): só as que vierem depois contam como "acabou de entrar". */
  const signInsAtStart = useRef(signInMark.count());
  /**
   * A sessão já conferida para a trava (a pessoa). Trava toda sessão que não veio de entrar na conta depois de este componente começar: a
   * que já estava no aparelho ao abrir, a sessão guardada que só volta depois, quando o app abriu sem conexão, e a de antes de o Android
   * recriar a tela do app. Quem entra agora, com e-mail e senha ou pelo link do e-mail, não é bloqueado.
   */
  const lockChecked = useRef<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (!userId) {
      lockChecked.current = null;
      return;
    }
    if (lockChecked.current === userId) return;
    if (signInMark.count() > signInsAtStart.current) {
      lockChecked.current = userId;
      return;
    }
    if (!prefs) return;
    lockChecked.current = userId;
    if (prefs.biometricLock) setLocked(true);
  }, [ready, userId, prefs]);

  const lockState = useRef({ enabled: false, userId: undefined as string | undefined });
  useEffect(() => {
    lockState.current = { enabled: Boolean(prefs?.biometricLock), userId };
  });
  useEffect(() => {
    let awaySince: number | null = null;
    // Ida para uma tela aberta pelo próprio app: conta só depois de um tempo maior (quem compartilha um convite e fica uma hora no outro app
    // volta com a trava; quem tira uma foto ou escolhe um arquivo, não). Revisão independente, 17/11/2026.
    let externalSince: number | null = null;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') {
        // A câmera, a galeria, o seletor de arquivos, a folha de compartilhar, as configurações e o pedido de biometria do sistema também
        // deixam o app em segundo plano no Android: essas idas, abertas pelo próprio app, não contam como sair (lib/external-screen.ts).
        if (authenticating.current) return;
        if (externalScreenOpen()) externalSince = Date.now();
        else awaySince = Date.now();
      } else if (s === 'active') {
        const away = awaySince === null ? 0 : Date.now() - awaySince;
        const external = externalSince === null ? 0 : Date.now() - externalSince;
        awaySince = null;
        externalSince = null;
        const lock = away >= LOCK_AFTER_MS || external >= LOCK_AFTER_EXTERNAL_MS;
        if (lock && lockState.current.enabled && lockState.current.userId && !authenticating.current) setLocked(true);
      }
    });
    return () => sub.remove();
  }, []);
  // Sem sessão (saiu da conta ou a sessão expirou), nada fica bloqueado.
  useEffect(() => {
    if (!userId) setLocked(false);
  }, [userId]);

  const unlock = async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    setUnlockMsg(null);
    const r = await authenticate(PRIVACY_TEXT.lockTitle);
    authenticating.current = false;
    // Sem biometria nem senha cadastradas, não há o que conferir.
    if (r === 'ok' || r === 'indisponivel') setLocked(false);
    else if (r === 'falhou') setUnlockMsg(PRIVACY_TEXT.unlockFailed);
  };
  const unlockRef = useRef(unlock);
  useEffect(() => {
    unlockRef.current = unlock;
  });
  // Pede a biometria uma vez ao bloquear; depois, pelo botão "Desbloquear".
  useEffect(() => {
    if (locked) unlockRef.current();
  }, [locked]);

  // ---- Oferta da biometria logo depois de entrar na conta --------------------------------------
  // Só depois de um login neste uso do app (`signInMark`; quem abre o app já com a sessão, ou com a sessão guardada que volta depois de
  // abrir sem conexão, não é perguntado), com biometria cadastrada no aparelho, uma vez por pessoa e aparelho, e sem atropelar o aviso
  // dos termos nem a tela de trava. Só no Resumo e sem um atalho do primeiro passo à espera (`biometricOfferFits`, revisão de 26/11/2026):
  // numa conta nova que começou por importar ou pelo Telegram, a pergunta espera a volta ao Resumo, em vez de cobrir a tela pedida.
  const legal = useLegalAcceptance(status === 'pronto' && !demo);
  const legalPending = !legal.data || legalAcceptanceNeeded(legal.data);
  const [bioOffer, setBioOffer] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [bioMsg, setBioMsg] = useState<string | null>(null);
  const bioChecked = useRef<string | null>(null);
  const bioFits = biometricOfferFits(pathname, firstStepTarget.pending());
  const bioFitsNow = useRef(bioFits);
  useEffect(() => {
    bioFitsNow.current = bioFits;
  });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    // Outra pessoa ou sessão encerrada: a oferta de antes não vale mais (a sessão pode cair com o diálogo aberto).
    setBioOffer(false);
    setBioMsg(null);
    if (!userId) bioChecked.current = null;
  }, [ready, userId]);
  useEffect(() => {
    if (demo || !userId || !prefs || signInMark.count() <= signInsAtStart.current || bioChecked.current === userId) return;
    if (prefs.biometricLock || prefs.biometricOffered) {
      bioChecked.current = userId;
      return;
    }
    if (status !== 'pronto' || locked || legalPending || !bioFits) return;
    bioChecked.current = userId;
    const forUser = userId;
    biometricsAvailable().then((ok) => {
      if (!ok) return;
      // Depois de a tela de destino aparecer. Se a pessoa saiu do Resumo nesse meio tempo, a oferta espera a próxima volta.
      setTimeout(() => {
        if (!mounted.current || lockState.current.userId !== forUser) return;
        if (bioFitsNow.current) setBioOffer(true);
        else if (bioChecked.current === forUser) bioChecked.current = null;
      }, 900);
    });
  }, [demo, userId, prefs, status, locked, legalPending, bioFits]);

  const answerBioOffer = async (accept: boolean) => {
    if (bioBusy) return;
    if (!userId) {
      setBioOffer(false);
      return;
    }
    setBioMsg(null);
    if (!accept) {
      updatePrefs(userId, { biometricOffered: true }, persist);
      setBioOffer(false);
      return;
    }
    setBioBusy(true);
    // O pedido do sistema deixa o app em segundo plano no Android: a volta dele não trava o app.
    authenticating.current = true;
    const r = await authenticate(PRIVACY_TEXT.lockConfirmPrompt);
    authenticating.current = false;
    setBioBusy(false);
    if (r === 'ok') {
      updatePrefs(userId, { biometricOffered: true, biometricLock: true }, persist);
      setBioOffer(false);
    } else if (r === 'indisponivel') {
      updatePrefs(userId, { biometricOffered: true }, persist);
      setBioOffer(false);
    } else if (r === 'falhou') setBioMsg(PRIVACY_TEXT.lockConfirmFailed);
  };

  return (
    <>
      <ConfirmDialog
        visible={offer !== null && !locked}
        title={reminderOfferTitle(prefs?.reminderOffsets)}
        cancelLabel={REMINDER_TEXT.offerDecline}
        confirmLabel={offer === 'negada' ? REMINDER_TEXT.openSettings : REMINDER_TEXT.offerAccept}
        confirmTone="brand"
        busy={offerBusy}
        onCancel={() => setOffer(null)}
        onConfirm={() => {
          if (offer === 'negada') {
            setOffer(null);
            openDeviceSettings();
          } else acceptOffer();
        }}>
        <Txt color={colors.textSecondary}>{offer === 'negada' ? REMINDER_TEXT.denied : offerCaption(prefs?.reminderHour, prefs?.reminderOffsets)}</Txt>
      </ConfirmDialog>
      <ConfirmDialog
        visible={bioOffer && Boolean(userId) && !locked && offer === null}
        title={PRIVACY_TEXT.offerTitle}
        cancelLabel={PRIVACY_TEXT.offerDecline}
        confirmLabel={PRIVACY_TEXT.offerAccept}
        confirmTone="brand"
        busy={bioBusy}
        onCancel={() => answerBioOffer(false)}
        // O voltar do sistema só fecha a oferta agora: diferente de "Agora não", ela pode aparecer de novo numa próxima entrada na conta.
        onDismiss={() => setBioOffer(false)}
        onConfirm={() => answerBioOffer(true)}>
        <Txt color={colors.textSecondary}>{PRIVACY_TEXT.offerBody}</Txt>
        {bioMsg ? (
          <Banner tone="info">
            <Txt variant="label">{bioMsg}</Txt>
          </Banner>
        ) : null}
      </ConfirmDialog>
      {locked && userId ? <LockScreen message={unlockMsg} onUnlock={unlock} /> : null}
    </>
  );
}

/**
 * Tela de desbloqueio: cobre o app inteiro; "Sair da conta" funciona sem a biometria. O voltar do Android sai do app (a trava continua lá
 * na volta), e com letra grande em tela pequena o conteúdo rola.
 */
function LockScreen({ message, onUnlock }: { message: string | null; onUnlock: () => void }) {
  const { signOut } = useSession();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="none" onRequestClose={() => BackHandler.exitApp()} statusBarTranslucent>
      <ScrollView
        style={styles.lockScroll}
        contentContainerStyle={[styles.lock, { paddingTop: insets.top + space[10], paddingBottom: insets.bottom + space[6] }]}
        accessibilityViewIsModal>
        <View style={styles.box}>
          <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <LockKeyhole size={32} color={colors.brandText} />
          </View>
          <Txt variant="title" accessibilityRole="header" style={{ textAlign: 'center', fontSize: 22, lineHeight: 30 }}>
            {PRIVACY_TEXT.lockTitle}
          </Txt>
          <Txt color={colors.textSecondary} style={{ textAlign: 'center' }}>
            {PRIVACY_TEXT.lockBody}
          </Txt>
          {message ? (
            <Banner tone="info">
              <Txt variant="label">{message}</Txt>
            </Banner>
          ) : null}
          <Button label={PRIVACY_TEXT.unlock} icon={LockKeyhole} onPress={onUnlock} />
          <Button
            label={PRIVACY_TEXT.signOut}
            tone="soft"
            onPress={() => {
              signOutIntent.mark();
              signOut();
            }}
          />
          <Txt variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>
            {PRIVACY_TEXT.signOutCaption}
          </Txt>
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lockScroll: { flex: 1, backgroundColor: colors.background },
  lock: { flexGrow: 1, paddingHorizontal: space[6], alignItems: 'center' },
  box: { width: '100%', maxWidth: 420, gap: space[4] },
  icon: { alignSelf: 'center', width: 64, height: 64, borderRadius: radius.pill, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
});
