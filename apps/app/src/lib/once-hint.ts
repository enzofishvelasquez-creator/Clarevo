import { onceHintSeenOnce, onceHintVisible, type OnceHintKey } from '@clarevo/core';
import { useEffect } from 'react';

import { getPrefs, loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { useSession } from '@/state/session';

/**
 * A decisão de cada dica vale para a abertura inteira do app (D-139): na primeira vez que a tela aparece, o app olha a contagem guardada
 * neste aparelho, decide se a dica aparece e soma uma vez. Voltar à tela na mesma abertura não soma de novo nem faz a dica sumir no meio
 * do uso. Por pessoa, como as outras preferências locais.
 */
const decided = new Map<string, boolean>();

/**
 * Mostra o texto de ajuda só nas primeiras vezes em que ele aparece (`ONCE_HINT_VIEWS`). Enquanto a leitura do aparelho não terminou, não mostra (sem
 * piscar uma dica que já foi vista). Na demonstração, fica só em memória: a dica volta a cada visita.
 */
export function useOnceHint(key: OnceHintKey, shown = true): boolean {
  const { user, auth } = useSession();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';
  const prefs = useDevicePrefs(userId);
  useEffect(() => {
    if (userId) loadPrefs(userId, persist);
  }, [userId, persist]);
  const id = userId ? `${userId}|${key}` : null;
  const ready = prefs !== undefined;
  // `shown`: a tela tem onde pôr a dica agora (ex.: há cartão ativo). Sem lugar, nem decide nem soma: a contagem é de vezes vistas.
  const visible = shown && id && ready ? (decided.get(id) ?? onceHintVisible(prefs.hintsSeen, key)) : false;
  useEffect(() => {
    if (!shown || !id || !userId || !ready || decided.has(id)) return;
    const show = onceHintVisible(getPrefs(userId)?.hintsSeen, key);
    decided.set(id, show);
    if (show) updatePrefs(userId, { hintsSeen: onceHintSeenOnce(getPrefs(userId)?.hintsSeen, key) }, persist);
  }, [shown, id, userId, ready, key, persist]);
  return visible;
}
