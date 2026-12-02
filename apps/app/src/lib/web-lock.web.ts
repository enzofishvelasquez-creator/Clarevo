/**
 * Versão web de `web-lock.ts`: "Pedir biometria ao abrir" no navegador (D-136), com uma chave de acesso (WebAuthn) do autenticador do
 * próprio aparelho (digital, rosto ou bloqueio de tela), só com a API do navegador. É uma trava só deste aparelho, como a do celular: a
 * senha da conta e a sessão não mudam e nada vai para o servidor. Ligar cria a chave (o aparelho pode oferecer salvá-la) e guarda só o
 * identificador dela nas preferências deste aparelho (`webLockCredential`, `lib/device-prefs.ts`); desbloquear pede a mesma chave, com a
 * conferência de quem usa obrigatória, e confere a resposta aqui mesmo (sem servidor não há assinatura a conferir: vale a conferência que
 * o próprio aparelho fez, como na biometria do celular). O identificador da pessoa na chave é aleatório, nunca o da conta, e o nome dela só
 * diz o que ela é, sem e-mail nem nome da pessoa.
 *
 * Os pedidos são feitos na hora do toque, antes de qualquer espera: o Safari só abre a confirmação dentro de um toque.
 */
import { assertionUserVerified, base64urlFromBytes, bytesFromBase64url, parseWebLockCredential, webLockAvailable as availableIn, webLockFailure } from '@clarevo/core';

import type { UnlockResult } from './device';
import { PRIVACY_TEXT } from './privacy';

export type { UnlockResult };

export const WEB_LOCK = true;

/** Tempo máximo de um pedido (o navegador pode encurtar). */
const TIMEOUT_MS = 60_000;

type PublicKeyCredentialStatics = {
  isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
  /** Signal API (Chrome 132 ou mais novo, Safari 26): diz ao gerenciador de senhas que a chave não vale mais. */
  signalUnknownCredential?: (options: { rpId: string; credentialId: string }) => Promise<void>;
};

const pkc = (): PublicKeyCredentialStatics | null => {
  const value = (globalThis as { PublicKeyCredential?: unknown }).PublicKeyCredential;
  return typeof value === 'function' ? (value as PublicKeyCredentialStatics) : null;
};

const credentialsApi = (): CredentialsContainer | null => {
  const container = (globalThis.navigator as Navigator | undefined)?.credentials;
  return container && typeof container.create === 'function' && typeof container.get === 'function' ? container : null;
};

const host = (): string => {
  const value = (globalThis as { location?: { hostname?: unknown } }).location?.hostname;
  return typeof value === 'string' ? value : '';
};

const random = (size: number): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(new ArrayBuffer(size));
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
};

/** A API está aqui (sem perguntar ao autenticador)? */
function apiPresent(): boolean {
  return pkc() !== null && credentialsApi() !== null && (globalThis as { isSecureContext?: boolean }).isSecureContext === true && host() !== '';
}

/** O endereço do app neste navegador, para o texto da chave de acesso ("app.clarevo.app.br" no app publicado). */
export function webLockHost(): string {
  return host();
}

/**
 * O navegador tem como travar: a API de chaves de acesso, página segura e um autenticador do próprio aparelho que confere quem usa
 * (`isUserVerifyingPlatformAuthenticatorAvailable`). Nunca falha: na dúvida, não.
 */
export async function webLockAvailable(): Promise<boolean> {
  const statics = pkc();
  let platformAuthenticator = false;
  try {
    platformAuthenticator = apiPresent() && typeof statics?.isUserVerifyingPlatformAuthenticatorAvailable === 'function' && (await statics.isUserVerifyingPlatformAuthenticatorAvailable()) === true;
  } catch {
    platformAuthenticator = false;
  }
  return availableIn({
    publicKeyCredential: statics !== null,
    credentials: credentialsApi() !== null,
    secureContext: (globalThis as { isSecureContext?: boolean }).isSecureContext === true,
    platformAuthenticator,
  });
}

const errorName = (e: unknown): unknown => (e as { name?: unknown } | null)?.name;

/**
 * Ligar a trava: cria a chave de acesso no autenticador do aparelho, com o endereço atual, a conferência de quem usa obrigatória, sem
 * chave "descoberta" (a chave só serve para este app neste aparelho) e sem atestado. Devolve o identificador para guardar.
 */
export async function createWebLock(): Promise<{ result: UnlockResult; credential: string | null }> {
  const api = credentialsApi();
  if (!apiPresent() || !api) return { result: 'indisponivel', credential: null };
  try {
    // Chamado antes de qualquer espera (ver o comentário do alto).
    const created = await api.create({
      publicKey: {
        rp: { id: host(), name: 'Clarevo' },
        // Identificador aleatório, nunca o da conta; o nome só diz o que é a chave (privacidade).
        user: { id: random(16), name: PRIVACY_TEXT.webKeyName, displayName: PRIVACY_TEXT.webKeyName },
        challenge: random(32),
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged', requireResidentKey: false },
        attestation: 'none',
        timeout: TIMEOUT_MS,
      },
    });
    const cred = created as PublicKeyCredential | null;
    if (!cred || cred.type !== 'public-key') return { result: 'falhou', credential: null };
    const id = parseWebLockCredential(base64urlFromBytes(new Uint8Array(cred.rawId)));
    if (!id) return { result: 'falhou', credential: null };
    // Segunda garantia, onde o navegador mostra os dados do autenticador: a pessoa foi conferida.
    const response = cred.response as AuthenticatorAttestationResponse;
    if (typeof response.getAuthenticatorData === 'function' && !assertionUserVerified(new Uint8Array(response.getAuthenticatorData()))) {
      forgetWebLock(id);
      return { result: 'falhou', credential: null };
    }
    return { result: 'ok', credential: id };
  } catch (e) {
    return { result: webLockFailure(errorName(e)), credential: null };
  }
}

/**
 * Desbloquear: pede a chave guardada, com a conferência de quem usa obrigatória, e confere a resposta (a mesma chave, com a pessoa
 * conferida). Sem chave guardada ou sem a API, `indisponivel`, como o celular sem biometria cadastrada (não há o que conferir). Se o
 * pedido falhar e o aparelho deixou de ter como conferir (sem digital, rosto nem bloqueio de tela), também `indisponivel`.
 */
export async function unlockWebLock(credential: string | null): Promise<UnlockResult> {
  const stored = parseWebLockCredential(credential);
  const id = stored ? bytesFromBase64url(stored) : null;
  const api = credentialsApi();
  if (!stored || !id || !apiPresent() || !api) return 'indisponivel';
  try {
    // Chamado antes de qualquer espera (ver o comentário do alto).
    const got = await api.get({
      publicKey: {
        rpId: host(),
        challenge: random(32),
        allowCredentials: [{ type: 'public-key', id: id as Uint8Array<ArrayBuffer>, transports: ['internal'] }],
        userVerification: 'required',
        timeout: TIMEOUT_MS,
      },
    });
    const cred = got as PublicKeyCredential | null;
    if (!cred || cred.type !== 'public-key' || base64urlFromBytes(new Uint8Array(cred.rawId)) !== stored) return 'falhou';
    const response = cred.response as AuthenticatorAssertionResponse;
    return assertionUserVerified(new Uint8Array(response.authenticatorData)) ? 'ok' : 'falhou';
  } catch (e) {
    const result = webLockFailure(errorName(e));
    if (result === 'indisponivel') return result;
    // Recusa ou falha: se o aparelho deixou de ter como conferir quem usa, não há o que pedir (como o celular sem biometria).
    return (await webLockAvailable()) ? result : 'indisponivel';
  }
}

/**
 * Desligar a trava (ou sair da conta, que apaga as preferências deste aparelho): avisa o gerenciador de senhas, onde o navegador permite
 * (Signal API), que a chave não vale mais, para ela não ficar esquecida na lista de chaves salvas. Nunca pede confirmação e nunca falha.
 */
export function forgetWebLock(credential: string | null): void {
  const id = parseWebLockCredential(credential);
  const signal = pkc()?.signalUnknownCredential;
  if (!id || typeof signal !== 'function' || !host()) return;
  try {
    signal.call(pkc(), { rpId: host(), credentialId: id }).catch(() => {});
  } catch {
    // Sem a Signal API: a chave fica no gerenciador de senhas, sem uso.
  }
}

/** A página ficou visível ou escondida (`visibilitychange`): outra aba, outro app, a tela do aparelho apagada. */
export function onPageVisibility(listener: (visible: boolean) => void): () => void {
  const doc = globalThis.document;
  if (!doc || typeof doc.addEventListener !== 'function') return () => {};
  const handle = () => listener(doc.visibilityState !== 'hidden');
  doc.addEventListener('visibilitychange', handle);
  return () => doc.removeEventListener('visibilitychange', handle);
}

/**
 * Com a tela de trava na frente, o app por trás sai do leitor de tela, do teclado e da busca da página (`inert` na raiz). A tela de trava
 * fica fora da raiz (o Modal da web abre no fim da página).
 */
export function hideAppBehindLock(hidden: boolean): void {
  const root = globalThis.document?.getElementById('root') as (HTMLElement & { inert?: boolean }) | null | undefined;
  if (!root) return;
  try {
    root.inert = hidden;
    if (hidden) root.setAttribute('inert', '');
    else root.removeAttribute('inert');
  } catch {
    // Navegador sem `inert`: o Modal já marca a janela como modal (aria-modal).
  }
}
