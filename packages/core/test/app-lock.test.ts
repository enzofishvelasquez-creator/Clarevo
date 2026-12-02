/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import {
  LOCK_AFTER_EXTERNAL_MS,
  LOCK_AFTER_MS,
  assertionUserVerified,
  base64urlFromBytes,
  bytesFromBase64url,
  lockOnReturn,
  lockSwitchShown,
  parseWebLockCredential,
  webLockAvailable,
  webLockFailure,
  webLockOn,
  type WebLockEnvironment,
} from '../src';
import { PRIVACY_TEXT, webLockKeyNote } from '../../../apps/app/src/lib/privacy';

/**
 * "Pedir biometria ao abrir" (A2, D-025) também na web (D-136): as regras puras da trava local, as mesmas no celular e no navegador.
 * A trava não toca na senha da conta nem na sessão e nada vai para o servidor.
 */

describe('trava na volta ao app (lockOnReturn)', () => {
  it('1 minuto fora trava; menos que isso, não', () => {
    expect(LOCK_AFTER_MS).toBe(60_000);
    expect(lockOnReturn(0, 0)).toBe(false);
    expect(lockOnReturn(59_999, 0)).toBe(false);
    expect(lockOnReturn(60_000, 0)).toBe(true);
    expect(lockOnReturn(5 * 60_000, 0)).toBe(true);
  });

  it('numa tela aberta pelo próprio app (câmera, arquivos, compartilhar), só depois de 10 minutos', () => {
    expect(LOCK_AFTER_EXTERNAL_MS).toBe(10 * 60_000);
    expect(lockOnReturn(0, 5 * 60_000)).toBe(false);
    expect(lockOnReturn(0, 10 * 60_000 - 1)).toBe(false);
    expect(lockOnReturn(0, 10 * 60_000)).toBe(true);
  });

  it('relógio estranho (NaN, infinito, negativo) não trava por engano', () => {
    expect(lockOnReturn(Number.NaN, Number.NaN)).toBe(false);
    expect(lockOnReturn(Number.POSITIVE_INFINITY, 0)).toBe(false);
    expect(lockOnReturn(-120_000, -1)).toBe(false);
  });
});

describe('quando a web oferece a trava (webLockAvailable e lockSwitchShown)', () => {
  const all: WebLockEnvironment = { publicKeyCredential: true, credentials: true, secureContext: true, platformAuthenticator: true };

  it('só com a API de chaves de acesso, página segura e um autenticador do aparelho que confere quem usa', () => {
    expect(webLockAvailable(all)).toBe(true);
    for (const key of Object.keys(all) as (keyof WebLockEnvironment)[]) expect(webLockAvailable({ ...all, [key]: false }), key).toBe(false);
  });

  it('o interruptor aparece disponível ou já ligado (para desligar sem o aparelho conferir); na demonstração com dados fictícios, nunca', () => {
    expect(lockSwitchShown({ available: true, on: false, seededDemo: false })).toBe(true);
    expect(lockSwitchShown({ available: false, on: true, seededDemo: false })).toBe(true);
    expect(lockSwitchShown({ available: false, on: false, seededDemo: false })).toBe(false);
    expect(lockSwitchShown({ available: true, on: true, seededDemo: true })).toBe(false);
  });
});

describe('o identificador da chave guardado no aparelho (parseWebLockCredential e webLockOn)', () => {
  const id = base64urlFromBytes(new Uint8Array(32).map((_, i) => (i * 37 + 11) % 256));

  it('aceita base64url sem "=" de 16 a 1364 caracteres; o resto vale como sem chave', () => {
    expect(id).toHaveLength(43);
    expect(parseWebLockCredential(id)).toBe(id);
    expect(parseWebLockCredential('A'.repeat(16))).toBe('A'.repeat(16));
    expect(parseWebLockCredential('A'.repeat(1364))).toBe('A'.repeat(1364));
    for (const bad of [null, undefined, 42, {}, [], '', 'curto', 'A'.repeat(15), 'A'.repeat(1365), `${id}=`, `${id}+`, `${id}/`, 'A'.repeat(17), `${id.slice(0, 40)} ab`]) {
      expect(parseWebLockCredential(bad), String(bad)).toBeNull();
    }
  });

  it('a trava da web só vale ligada e com a chave guardada', () => {
    expect(webLockOn(true, id)).toBe(true);
    expect(webLockOn(true, null)).toBe(false);
    expect(webLockOn(true, 'quebrado!')).toBe(false);
    expect(webLockOn(false, id)).toBe(false);
  });

  it('base64url vai e volta sem perder bytes, em todos os tamanhos', () => {
    for (let size = 0; size <= 70; size++) {
      const bytes = new Uint8Array(size).map((_, i) => (i * 97 + size) % 256);
      const text = base64urlFromBytes(bytes);
      expect(text).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(Array.from(bytesFromBase64url(text)!)).toEqual(Array.from(bytes));
    }
    // O mesmo texto do navegador (btoa com as trocas do base64url).
    const bytes = Uint8Array.from([251, 255, 191, 0, 1, 62, 63]);
    expect(base64urlFromBytes(bytes)).toBe(Buffer.from(bytes).toString('base64url'));
    expect(bytesFromBase64url('a+b')).toBeNull();
    expect(bytesFromBase64url('abcde')).toBeNull();
  });
});

describe('a resposta do aparelho (assertionUserVerified e webLockFailure)', () => {
  const authData = (flags: number) => {
    const data = new Uint8Array(37);
    data[32] = flags;
    return data;
  };

  it('vale só com a pessoa presente (UP) e conferida (UV)', () => {
    expect(assertionUserVerified(authData(0x05))).toBe(true);
    expect(assertionUserVerified(authData(0x45))).toBe(true);
    expect(assertionUserVerified(authData(0x01))).toBe(false);
    expect(assertionUserVerified(authData(0x04))).toBe(false);
    expect(assertionUserVerified(new Uint8Array(36))).toBe(false);
  });

  it('o navegador não diz se a pessoa cancelou ou se a chave sumiu: tudo vira "cancelado"; sem suporte, "indisponivel"', () => {
    expect(webLockFailure('NotAllowedError')).toBe('cancelado');
    expect(webLockFailure('AbortError')).toBe('cancelado');
    expect(webLockFailure('NotSupportedError')).toBe('indisponivel');
    expect(webLockFailure('SecurityError')).toBe('indisponivel');
    expect(webLockFailure('InvalidStateError')).toBe('falhou');
    expect(webLockFailure(undefined)).toBe('falhou');
  });
});

describe('os textos da trava na web (PRIVACY_TEXT)', () => {
  const web = [
    PRIVACY_TEXT.lockCaptionWeb,
    PRIVACY_TEXT.offerBodyWeb,
    PRIVACY_TEXT.lockBodyWeb,
    PRIVACY_TEXT.lostKeyTitleWeb,
    PRIVACY_TEXT.lostKeyBodyWeb,
    PRIVACY_TEXT.webKeyName,
    webLockKeyNote('app.clarevo.app.br'),
  ];

  it('dizem o que o celular ou o computador pede, a chave de acesso e que ela não substitui a senha da conta', () => {
    expect(PRIVACY_TEXT.lockCaptionWeb).toContain('o celular ou o computador pede a digital, o rosto ou o bloqueio de tela');
    expect(PRIVACY_TEXT.lockCaptionWeb).toContain('Sair da conta nunca depende');
    expect(webLockKeyNote('app.clarevo.app.br')).toBe(
      'Na primeira vez, o aparelho pode oferecer salvar uma chave de acesso (no iPhone, chave-senha) para app.clarevo.app.br. Ela só serve para desbloquear o Clarevo neste aparelho e não substitui a senha da conta.',
    );
    // Sem o endereço (nunca na web de verdade), o do app publicado.
    expect(webLockKeyNote('')).toContain('para app.clarevo.app.br.');
    expect(PRIVACY_TEXT.offerBodyWeb).toContain('não substitui a senha da conta');
    expect(PRIVACY_TEXT.lostKeyBodyWeb).toContain('Saia da conta e entre de novo');
  });

  it('o nome da chave no gerenciador de senhas só diz o que ela é (sem e-mail nem nome)', () => {
    expect(PRIVACY_TEXT.webKeyName).toBe('Trava do Clarevo neste aparelho');
  });

  it('português neutro, a marca no masculino, sem travessão nem "fazer sentido"', () => {
    for (const text of web) {
      expect(text, text).not.toMatch(/[–—]/);
      expect(text, text).not.toMatch(/faz(er)? sentido/i);
      expect(text, text).not.toMatch(/\b(o usuário|a usuária|os usuários)\b/i);
      expect(text, text).not.toMatch(/\ba Clarevo\b|\bda Clarevo\b|\bna Clarevo\b/);
    }
  });
});
