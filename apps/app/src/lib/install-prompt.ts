import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Instalar a versão web no computador (pedido do Enzo em 12/11/2026, D-098): o Chrome e o Edge avisam, pelo evento `beforeinstallprompt`,
 * que o app pode ser instalado (janela própria e ícone na barra de tarefas, com o manifesto de `public/manifest.webmanifest`). O app guarda
 * o aviso e mostra "Instalar no computador" na barra lateral; tocar abre a pergunta do próprio navegador. Instalado (ou aberto já como
 * app instalado), o item some. Nada vai para o servidor.
 *
 * D-136 ("caminho A"): no celular, o aviso também fica guardado, para o botão "Instalar o Clarevo" da folha "Pôr o Clarevo na tela
 * inicial" (Conta, `components/home-screen.tsx`). Lá, o app não cancela o aviso: o navegador continua mostrando a sugestão dele, como antes,
 * e o botão só pede a mesma pergunta; se ela não abrir, a folha mostra os passos. `useStandalone`: o Clarevo aberto pela tela inicial.
 */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // No computador, o item da barra lateral no lugar da sugestão do navegador; no celular, a sugestão do navegador continua, como antes, e
    // o aviso fica guardado para a folha da tela inicial (D-136).
    if (window.innerWidth >= 1024) e.preventDefault();
    pending = e as InstallEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    pending = null;
    notify();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Se o navegador oferece instalar agora. */
export function useCanInstall(): boolean {
  return useSyncExternalStore(subscribe, () => pending !== null, () => false);
}

/**
 * Abre a pergunta do navegador. Depois de respondida, o aviso não serve mais (o navegador manda outro, se for o caso). Devolve a resposta:
 * `aceito`, `recusado` ou `indisponivel` (sem aviso guardado, ou o navegador recusou abrir a pergunta: já respondida ou fora do gesto).
 */
export async function promptInstall(): Promise<'aceito' | 'recusado' | 'indisponivel'> {
  const e = pending;
  if (!e) return 'indisponivel';
  pending = null;
  notify();
  try {
    await e.prompt();
    return (await e.userChoice).outcome === 'accepted' ? 'aceito' : 'recusado';
  } catch {
    return 'indisponivel';
  }
}

/** O Clarevo aberto pela tela inicial ou como app instalado: `display-mode: standalone` ou, no Safari do iPhone, `navigator.standalone`. */
function standaloneNow(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const ios = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
}

const subscribeStandalone = (l: () => void) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia('(display-mode: standalone)');
  query.addEventListener?.('change', l);
  return () => query.removeEventListener?.('change', l);
};

/** Se o Clarevo está aberto como app instalado (pela tela inicial ou pela janela própria do computador). Fora da web, falso. */
export function useStandalone(): boolean {
  return useSyncExternalStore(subscribeStandalone, standaloneNow, () => false);
}
