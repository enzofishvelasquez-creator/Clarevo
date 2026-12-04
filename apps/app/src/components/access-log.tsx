import { useEffect } from 'react';
import { Platform } from 'react-native';

import { onPageVisibility } from '@/lib/web-lock';
import { useSession } from '@/state/session';

/**
 * Intervalo mínimo entre dois pedidos deste aparelho, só para não repetir o pedido quando a aba vai e volta em segundos. Quem decide o "no
 * máximo uma vez por hora" é o servidor (`log_app_access`, migração 0052).
 */
export const ACCESS_LOG_GAP_MS = 60_000;

/**
 * O registro de acesso do Marco Civil da Internet (Lei 12.965/2014, art. 15; A5, D-138, migração 0052), na versão web: cada vez que uma
 * pessoa com a conta aberta abre o app ou volta para ele (a aba volta a ficar visível), o app pede ao servidor `log_app_access`. O
 * servidor guarda a conta, o IP (lido por ele mesmo, nunca mandado pelo app) e a hora, no máximo uma vez por hora por pessoa. Nada
 * aparece na tela; uma falha (sem internet, banco de antes da 0052) fica em silêncio e nunca trava o app. A demonstração nunca pede: lá não
 * há conta nem servidor. No app do celular, nada por enquanto (a Política fala da versão web; ver as notas de 04/12/2026).
 */
export function AccessLog() {
  const { user, auth, repo } = useSession();
  // O repositório é o mesmo enquanto a pessoa for a mesma (`state/session.tsx`): o efeito roda de novo só ao entrar com outra conta.
  const target = Platform.OS === 'web' && auth.mode !== 'demo' && user ? repo : null;

  useEffect(() => {
    if (!target) return;
    let last = -Infinity;
    const log = () => {
      const now = Date.now();
      if (now - last < ACCESS_LOG_GAP_MS) return;
      last = now;
      try {
        target.logAppAccess().catch(() => {});
      } catch {
        // Nunca trava o app: sem registro desta vez.
      }
    };
    log();
    return onPageVisibility((visible) => {
      if (visible) log();
    });
  }, [target]);

  return null;
}
