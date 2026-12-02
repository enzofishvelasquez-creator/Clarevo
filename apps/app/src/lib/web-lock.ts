/**
 * Trava "Pedir biometria ao abrir" na web (D-136), com uma chave de acesso do próprio aparelho: a versão de verdade fica em
 * `web-lock.web.ts`. No celular, a trava é a do sistema (`lib/device.ts`); estas funções existem só para o mesmo código compilar nas
 * duas plataformas e nunca são usadas lá.
 */

/** O identificador da tela de trava na página (na web, o `id` do elemento): o que fica fora do `inert` (`hideAppBehindLock`). */
export const LOCK_SCREEN_ID = 'clarevo-trava';
import type { UnlockResult } from './device';

export type { UnlockResult };

export const WEB_LOCK = false;

export async function webLockAvailable(): Promise<boolean> {
  return false;
}

export async function createWebLock(): Promise<{ result: UnlockResult; credential: string | null }> {
  return { result: 'indisponivel', credential: null };
}

export async function unlockWebLock(_credential: string | null): Promise<UnlockResult> {
  return 'indisponivel';
}

export function forgetWebLock(_credential: string | null): void {}

export function onPageVisibility(_listener: (visible: boolean) => void): () => void {
  return () => {};
}

export function hideAppBehindLock(_hidden: boolean): void {}

export function webLockHost(): string {
  return '';
}
