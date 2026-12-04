import { biometricOfferFits, DEMO_EMAIL, lockOnReturn, webLockOn } from '@clarevo/core';
import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { ConfirmDialog } from '@/components/dialog';
import { useLegalGatePending } from '@/components/legal-gate';
import { LockScreen } from '@/components/lock-screen';
import { Banner, Txt } from '@/components/ui';
import { signInMark } from '@/lib/auth';
import { deviceLock } from '@/lib/device-lock';
import { updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { externalScreenOpen } from '@/lib/external-screen';
import { firstStepTarget } from '@/lib/nav';
import { PRIVACY_TEXT } from '@/lib/privacy';
import { createWebLock, hideAppBehindLock, onPageVisibility, unlockWebLock, webLockAvailable } from '@/lib/web-lock';
import { useSession } from '@/state/session';
import { useSpaceStatus } from '@/state/space-status';
import { colors } from '@/theme/tokens';

/**
 * "Pedir biometria ao abrir" na web (D-136), montado pelo DeviceFeatures no lugar dos recursos do celular. É a mesma trava local do
 * celular (components/device-features.tsx), com a chave de acesso do próprio aparelho (lib/web-lock.web.ts): a senha da conta e a sessão
 * não mudam e nada vai para o servidor.
 * - Trava ao abrir: toda sessão que aparece sem uma entrada na conta nesta página desde a última vez sem sessão (a que o navegador já
 *   guardava ao carregar a página, ou a que volta sozinha depois). Quem acabou de entrar, com e-mail e senha, não é travado.
 * - Trava na volta: com a página escondida (`visibilitychange`: outra aba, outro app, a tela do aparelho apagada) por 1 minuto ou mais, ou
 *   por 10 minutos numa tela aberta pelo próprio app (seletor de arquivos, câmera), a mesma regra do celular (`lockOnReturn`, no núcleo).
 * - Desbloquear: só pelo toque em "Desbloquear" (o Safari só abre a confirmação dentro de um toque, e um pedido automático que falhasse
 *   mostraria um erro sem a pessoa ter feito nada). Recusa ou falha: "Tente de novo" e, embaixo, o caminho de quem perdeu a chave de
 *   acesso (sair da conta e entrar de novo, o que tira a trava deste aparelho). Sem chave guardada ou sem como conferir no aparelho, a
 *   trava sai, como no celular sem biometria cadastrada.
 * - "Sair da conta" nunca depende da trava, e o aviso de aceite dos termos espera o desbloqueio (lib/device-lock.ts).
 * - A oferta de ligar a trava logo depois de entrar na conta, como no celular: só com o aparelho capaz, uma vez por pessoa e aparelho,
 *   no Resumo, sem atropelar o aviso dos termos; fora da demonstração.
 * - A demonstração com dados fictícios nunca trava; na demonstração, a página recarregada começa sem sessão (nada fica guardado).
 */
export function WebLock() {
  const { ready, user, auth } = useSession();
  const { status } = useSpaceStatus();
  const pathname = usePathname();
  const userId = user?.id;
  const demo = auth.mode === 'demo';
  const seededDemo = demo && user?.email === DEMO_EMAIL;
  const persist = !demo;
  const prefs = useDevicePrefs(userId);
  const lockOn = !seededDemo && prefs !== undefined && webLockOn(prefs.biometricLock, prefs.webLockCredential);
  const credential = prefs?.webLockCredential ?? null;

  const [locked, setLocked] = useState(false);
  // O aviso de aceite dos termos espera o app destravar (lib/device-lock.ts).
  useEffect(() => deviceLock.set(locked), [locked]);
  const showing = locked && Boolean(userId);
  // O app por trás da tela de trava sai do leitor de tela, do teclado e da busca da página.
  useEffect(() => hideAppBehindLock(showing), [showing]);
  useEffect(() => () => hideAppBehindLock(false), []);
  const [unlockMsg, setUnlockMsg] = useState<string | null>(null);
  const [lostKey, setLostKey] = useState(false);
  useEffect(() => {
    if (!locked) return;
    setUnlockMsg(null);
    setLostKey(false);
  }, [locked]);
  const authenticating = useRef(false);

  // ---- Trava ao abrir --------------------------------------------------------------------------
  /** Entradas na conta (lib/auth.ts, `signInMark`) até a última vez sem sessão: só as que vierem depois contam como "acabou de entrar". */
  const signInsBefore = useRef(signInMark.count());
  const lockChecked = useRef<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (!userId) {
      lockChecked.current = null;
      signInsBefore.current = signInMark.count();
      return;
    }
    if (lockChecked.current === userId) return;
    if (signInMark.count() > signInsBefore.current) {
      lockChecked.current = userId;
      return;
    }
    if (!prefs) return;
    lockChecked.current = userId;
    if (lockOn) setLocked(true);
  }, [ready, userId, prefs, lockOn]);

  // ---- Trava na volta (página escondida por um tempo) -------------------------------------------
  const lockState = useRef({ enabled: false, userId: undefined as string | undefined });
  useEffect(() => {
    lockState.current = { enabled: lockOn, userId };
  });
  useEffect(() => {
    let awaySince: number | null = null;
    // Ida para uma tela aberta pelo próprio app (o seletor de arquivos ou a câmera do celular escondem a página): conta só com 10 minutos.
    let externalSince: number | null = null;
    return onPageVisibility((visible) => {
      if (!visible) {
        // O pedido de confirmação do aparelho também pode esconder a página: essa ida não conta como sair.
        if (authenticating.current) return;
        if (externalScreenOpen()) externalSince = Date.now();
        else awaySince = Date.now();
        return;
      }
      const away = awaySince === null ? 0 : Date.now() - awaySince;
      const external = externalSince === null ? 0 : Date.now() - externalSince;
      awaySince = null;
      externalSince = null;
      if (lockOnReturn(away, external) && lockState.current.enabled && lockState.current.userId && !authenticating.current) setLocked(true);
    });
  }, []);
  // Sem sessão (saiu da conta ou a sessão expirou), nada fica bloqueado.
  useEffect(() => {
    if (!userId) setLocked(false);
  }, [userId]);

  const unlock = () => {
    if (authenticating.current) return;
    authenticating.current = true;
    setUnlockMsg(null);
    // O pedido sai na hora do toque, sem espera antes (lib/web-lock.web.ts).
    unlockWebLock(credential).then((r) => {
      authenticating.current = false;
      // Sem chave guardada ou sem como conferir no aparelho, não há o que pedir (como no celular sem biometria cadastrada).
      if (r === 'ok' || r === 'indisponivel') setLocked(false);
      else {
        setUnlockMsg(PRIVACY_TEXT.unlockFailed);
        setLostKey(true);
      }
    });
  };

  // ---- Oferta da trava logo depois de entrar na conta -------------------------------------------
  // Como no celular: só depois de entrar na conta nesta página, com o aparelho capaz, uma vez por pessoa e aparelho, sem atropelar o aviso
  // dos termos nem a tela de trava, só no Resumo e sem um atalho do primeiro passo à espera (`biometricOfferFits`); nunca na demonstração.
  // Só enquanto o aviso dos termos pode aparecer (a mesma regra dele): sem o endereço do site ou sem as datas da Versão 2, ele não aparece
  // e as ofertas não esperam por ele.
  const legalPending = useLegalGatePending(status === 'pronto' && !demo);
  const [offer, setOffer] = useState(false);
  const [offerBusy, setOfferBusy] = useState(false);
  const [offerMsg, setOfferMsg] = useState<string | null>(null);
  const offerChecked = useRef<string | null>(null);
  const fits = biometricOfferFits(pathname, firstStepTarget.pending());
  const fitsNow = useRef(fits);
  useEffect(() => {
    fitsNow.current = fits;
  });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    // Outra pessoa ou sessão encerrada: a oferta de antes não vale mais.
    setOffer(false);
    setOfferMsg(null);
    if (!userId) offerChecked.current = null;
  }, [ready, userId]);
  useEffect(() => {
    if (demo || !userId || !prefs || signInMark.count() <= signInsBefore.current || offerChecked.current === userId) return;
    if (lockOn || prefs.biometricOffered) {
      offerChecked.current = userId;
      return;
    }
    if (status !== 'pronto' || locked || legalPending || !fits) return;
    offerChecked.current = userId;
    const forUser = userId;
    webLockAvailable().then((ok) => {
      if (!ok) return;
      // Depois de a tela de destino aparecer. Se a pessoa saiu do Resumo nesse meio tempo, a oferta espera a próxima volta.
      setTimeout(() => {
        if (!mounted.current || lockState.current.userId !== forUser) return;
        if (fitsNow.current) setOffer(true);
        else if (offerChecked.current === forUser) offerChecked.current = null;
      }, 900);
    });
  }, [demo, userId, prefs, status, locked, legalPending, fits, lockOn]);

  const answerOffer = (accept: boolean) => {
    if (offerBusy) return;
    if (!userId) {
      setOffer(false);
      return;
    }
    setOfferMsg(null);
    if (!accept) {
      updatePrefs(userId, { biometricOffered: true }, persist);
      setOffer(false);
      return;
    }
    setOfferBusy(true);
    authenticating.current = true;
    // O pedido sai na hora do toque em "Pedir biometria" (o Safari só cria a chave dentro de um toque).
    createWebLock().then(({ result, credential: id }) => {
      authenticating.current = false;
      setOfferBusy(false);
      if (result === 'ok' && id) {
        updatePrefs(userId, { biometricOffered: true, biometricLock: true, webLockCredential: id }, persist);
        setOffer(false);
      } else if (result === 'indisponivel') {
        updatePrefs(userId, { biometricOffered: true }, persist);
        setOffer(false);
      } else if (result === 'falhou') setOfferMsg(PRIVACY_TEXT.lockConfirmFailed);
    });
  };

  return (
    <>
      <ConfirmDialog
        visible={offer && Boolean(userId) && !locked}
        title={PRIVACY_TEXT.offerTitle}
        cancelLabel={PRIVACY_TEXT.offerDecline}
        confirmLabel={PRIVACY_TEXT.offerAccept}
        confirmTone="brand"
        busy={offerBusy}
        onCancel={() => answerOffer(false)}
        // Esc só fecha a oferta agora: diferente de "Agora não", ela pode aparecer de novo numa próxima entrada na conta.
        onDismiss={() => setOffer(false)}
        onConfirm={() => answerOffer(true)}>
        <Txt color={colors.textSecondary}>{PRIVACY_TEXT.offerBodyWeb}</Txt>
        {offerMsg ? (
          <Banner tone="info">
            <Txt variant="label">{offerMsg}</Txt>
          </Banner>
        ) : null}
      </ConfirmDialog>
      {showing ? (
        <LockScreen
          message={unlockMsg}
          onUnlock={unlock}
          body={PRIVACY_TEXT.lockBodyWeb}
          help={lostKey ? { title: PRIVACY_TEXT.lostKeyTitleWeb, body: PRIVACY_TEXT.lostKeyBodyWeb } : null}
        />
      ) : null}
    </>
  );
}
