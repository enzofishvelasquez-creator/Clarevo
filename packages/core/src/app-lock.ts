/**
 * "Pedir biometria ao abrir" (A2, D-025; na web desde a D-136): uma trava só deste aparelho, que pede a confirmação do próprio aparelho
 * (digital, rosto, senha ou bloqueio de tela) antes de mostrar os dados. A senha da conta e a sessão não mudam, e nada vai para o servidor.
 * No celular, a confirmação é a do sistema (expo-local-authentication); na web, uma chave de acesso (WebAuthn) do autenticador do próprio
 * aparelho, criada ao ligar a trava e conferida ao abrir, sem servidor. Aqui ficam as regras puras, iguais nas duas versões: quando a
 * trava volta depois de um tempo fora, quando a web oferece a trava, como o identificador da chave fica guardado e como ler a resposta do
 * navegador. Os textos ficam em `apps/app/src/lib/privacy.ts` (`PRIVACY_TEXT`), com os outros textos da trava.
 */

/** Fora do app (ou com a página escondida, na web) por pelo menos 1 minuto: ao voltar, a trava aparece de novo (se ligada). */
export const LOCK_AFTER_MS = 60_000;

/**
 * Numa tela aberta pelo próprio app (câmera, galeria, seletor de arquivos, compartilhar, configurações), a trava só vem depois de 10
 * minutos fora: quem tira uma foto ou escolhe um arquivo não volta para a trava; quem compartilha um convite e fica uma hora no outro
 * app, sim (revisão independente, 17/11/2026).
 */
export const LOCK_AFTER_EXTERNAL_MS = 10 * 60_000;

/**
 * A volta trava? `awayMs`: tempo fora do app por conta própria; `externalMs`: tempo numa tela de fora aberta pelo app. Sem ida (0), não
 * trava. Valores que não são números finitos (relógio estranho) contam como 0.
 */
export function lockOnReturn(awayMs: number, externalMs: number): boolean {
  const away = Number.isFinite(awayMs) ? awayMs : 0;
  const external = Number.isFinite(externalMs) ? externalMs : 0;
  return away >= LOCK_AFTER_MS || external >= LOCK_AFTER_EXTERNAL_MS;
}

/** O que o navegador oferece para a trava na web (lido no app, `lib/web-lock.web.ts`). */
export interface WebLockEnvironment {
  /** `window.PublicKeyCredential` existe. */
  publicKeyCredential: boolean;
  /** `navigator.credentials.create` e `navigator.credentials.get` existem. */
  credentials: boolean;
  /** Página segura (https, ou localhost no desenvolvimento): sem ela, o navegador recusa as chaves de acesso. */
  secureContext: boolean;
  /** `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()` respondeu verdadeiro (digital, rosto ou bloqueio de tela). */
  platformAuthenticator: boolean;
}

/**
 * A web oferece "Pedir biometria ao abrir" só com tudo isto: a API de chaves de acesso, uma página segura e um autenticador do próprio
 * aparelho que confere quem usa (digital, rosto ou bloqueio de tela). Sem isso, o interruptor não aparece, como no celular sem biometria.
 */
export function webLockAvailable(env: WebLockEnvironment): boolean {
  return env.publicKeyCredential === true && env.credentials === true && env.secureContext === true && env.platformAuthenticator === true;
}

/**
 * O interruptor de Conta aparece com a trava disponível ou já ligada (para desligar mesmo se o aparelho deixou de ter como confirmar).
 * Na demonstração com dados fictícios, nunca: ela nunca trava (D-136).
 */
export function lockSwitchShown(o: { available: boolean; on: boolean; seededDemo: boolean }): boolean {
  if (o.seededDemo) return false;
  return o.available || o.on;
}

/** Tamanho máximo do identificador de uma chave de acesso: 1023 bytes, 1364 caracteres em base64url. */
const CREDENTIAL_MAX_CHARS = 1364;

/**
 * O identificador da chave guardado nas preferências do aparelho (`webLockCredential`): texto base64url, sem "=", de 16 a 1364
 * caracteres (12 a 1023 bytes). Qualquer outra coisa vale como "sem chave".
 */
export function parseWebLockCredential(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (value.length < 16 || value.length > CREDENTIAL_MAX_CHARS || value.length % 4 === 1) return null;
  return /^[A-Za-z0-9_-]+$/.test(value) ? value : null;
}

/** A trava da web vale só ligada e com a chave guardada: sem a chave, não há o que conferir (e o interruptor aparece desligado). */
export function webLockOn(lockOn: boolean, credential: string | null): boolean {
  return lockOn === true && parseWebLockCredential(credential) !== null;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Bytes em base64url, sem "=" (o formato do identificador da chave). */
export function base64urlFromBytes(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]!;
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63]!;
    if (i + 2 < bytes.length) out += B64[n & 63]!;
  }
  return out;
}

/** Texto base64url (sem "=") em bytes; null se não for base64url válido. */
export function bytesFromBase64url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let j = 0;
  for (let i = 0; i < text.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => (i + k < text.length ? B64.indexOf(text[i + k]!) : 0));
    const n = (v[0]! << 18) | (v[1]! << 12) | (v[2]! << 6) | v[3]!;
    out[j++] = (n >> 16) & 255;
    if (i + 2 < text.length) out[j++] = (n >> 8) & 255;
    if (i + 3 < text.length) out[j++] = n & 255;
  }
  return out;
}

/**
 * A resposta do autenticador diz que a pessoa estava lá (UP, bit 0) e foi conferida (UV, bit 2): o byte de marcas fica logo depois dos 32
 * bytes do resumo do endereço, em `authenticatorData`. O navegador já recusa sem a conferência (`userVerification: 'required'`); a
 * leitura aqui é uma segunda garantia.
 */
export function assertionUserVerified(authenticatorData: Uint8Array): boolean {
  if (authenticatorData.length < 37) return false;
  const flags = authenticatorData[32]!;
  return (flags & 0x01) === 0x01 && (flags & 0x04) === 0x04;
}

/** Resultado de um pedido de confirmação, o mesmo do celular (`lib/device.ts`). */
export type LockConfirmResult = 'ok' | 'cancelado' | 'indisponivel' | 'falhou';

/**
 * O erro do navegador num pedido de chave de acesso. Por privacidade, o navegador dá o mesmo `NotAllowedError` para "cancelou", "o tempo
 * acabou", "a conferência falhou" e "esta chave não existe mais neste aparelho": tudo vira `cancelado` (a tela de trava diz "Tente de
 * novo" e explica o que fazer se a chave foi apagada). Sem suporte ou com o endereço recusado, `indisponivel`; o resto, `falhou`.
 */
export function webLockFailure(errorName: unknown): Exclude<LockConfirmResult, 'ok'> {
  if (errorName === 'NotAllowedError' || errorName === 'AbortError') return 'cancelado';
  if (errorName === 'NotSupportedError' || errorName === 'SecurityError') return 'indisponivel';
  return 'falhou';
}
