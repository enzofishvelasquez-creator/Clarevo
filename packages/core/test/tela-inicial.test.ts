/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CALENDAR_FILE_TEXT,
  HOME_SCREEN_STEPS,
  HOME_SCREEN_TEXT,
  INVITE_BASE_URL,
  STORE_APPS,
  WEB_APP_ADDRESS,
  guideEntry,
  homeScreenCardShown,
  homeScreenPlatform,
  homeScreenSheetMode,
  homeScreenStepsOrder,
} from '../src';

/**
 * D-136 ("caminho A", 02/12/2026): sem os apps das lojas, o Clarevo no celular é a versão web, que vai para a tela inicial como um app
 * (`tela-inicial.ts`), e o interruptor dos apps das lojas (`apps-lojas.ts`) fica fora das funções do servidor.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const allTexts = (): string[] => [
  ...Object.values(HOME_SCREEN_TEXT).flatMap((v) => (typeof v === 'string' ? [v] : [...v])),
  ...Object.values(HOME_SCREEN_STEPS).flatMap((s) => [s.title, ...s.steps]),
];

describe('D-136: pôr o Clarevo na tela inicial', () => {
  it('o aparelho só pelo texto do navegador: iPhone e iPad (também o que se apresenta como Mac, com toque) pedem o Safari; Android, o Chrome', () => {
    expect(homeScreenPlatform(IPHONE)).toBe('iphone');
    expect(homeScreenPlatform(IPHONE_CHROME)).toBe('iphone');
    expect(homeScreenPlatform(IPAD)).toBe('iphone');
    expect(homeScreenPlatform(MAC, 5)).toBe('iphone');
    expect(homeScreenPlatform(MAC, 0)).toBe('outro');
    expect(homeScreenPlatform(ANDROID)).toBe('android');
    expect(homeScreenPlatform(WINDOWS)).toBe('outro');
    expect(homeScreenPlatform('')).toBe('outro');
  });

  it('o card só na versão web, em tela estreita e fora do modo instalado; no computador e no app nativo, nunca', () => {
    expect(homeScreenCardShown({ web: true, wide: false, standalone: false, platform: 'iphone' })).toBe(true);
    expect(homeScreenCardShown({ web: true, wide: false, standalone: false, platform: 'android' })).toBe(true);
    // Revisão independente da D-136: uma janela estreita do computador (aparelho desconhecido) não mostra o card.
    expect(homeScreenCardShown({ web: true, wide: false, standalone: false, platform: 'outro' })).toBe(false);
    expect(homeScreenCardShown({ web: true, wide: true, standalone: false, platform: 'iphone' })).toBe(false);
    expect(homeScreenCardShown({ web: true, wide: false, standalone: true, platform: 'iphone' })).toBe(false);
    expect(homeScreenCardShown({ web: false, wide: false, standalone: false, platform: 'iphone' })).toBe(false);
    expect(homeScreenCardShown({ web: false, wide: true, standalone: true, platform: 'iphone' })).toBe(false);
  });

  it('a folha: o botão do navegador só com a oferta de instalar e fora do iPhone; senão, os passos (o aparelho da pessoa ou os dois)', () => {
    expect(homeScreenSheetMode('android', true)).toBe('botao');
    expect(homeScreenSheetMode('outro', true)).toBe('botao');
    expect(homeScreenSheetMode('iphone', true)).toBe('passos');
    expect(homeScreenSheetMode('android', false)).toBe('passos');
    expect(homeScreenSheetMode('iphone', false)).toBe('passos');
    expect(homeScreenStepsOrder('iphone')).toEqual(['iphone']);
    expect(homeScreenStepsOrder('android')).toEqual(['android']);
    expect(homeScreenStepsOrder('outro')).toEqual(['iphone', 'android']);
  });

  it('os passos com os nomes dos menus do Safari e do Chrome em português, três de cada, e o aviso de que eles mudam com a versão', () => {
    expect(HOME_SCREEN_STEPS.iphone.title).toBe('No iPhone, pelo Safari');
    expect(HOME_SCREEN_STEPS.android.title).toBe('No Android, pelo Chrome');
    expect(HOME_SCREEN_STEPS.iphone.steps).toHaveLength(3);
    expect(HOME_SCREEN_STEPS.android.steps).toHaveLength(3);
    expect(HOME_SCREEN_STEPS.iphone.steps.join(' ')).toContain('Compartilhar');
    expect(HOME_SCREEN_STEPS.iphone.steps.join(' ')).toContain('Adicionar à Tela de Início');
    expect(HOME_SCREEN_STEPS.android.steps.join(' ')).toContain('Instalar app ou Adicionar à tela inicial');
    expect(HOME_SCREEN_TEXT.menuNote).toBe('Os nomes dos menus podem mudar um pouco com a versão do aparelho e do navegador.');
  });

  it('o que a versão web não faz, dito com calma: os lembretes (com o botão do calendário de Contas a pagar) e a nota fiscal', () => {
    expect(HOME_SCREEN_TEXT.limits[0]).toContain(`"${CALENDAR_FILE_TEXT.button}", em Contas a pagar`);
    expect(HOME_SCREEN_TEXT.limits[0]).toContain('Os lembretes de vencimento não chegam na versão web.');
    expect(HOME_SCREEN_TEXT.limits[1]).toContain('pela câmera, quando o navegador permite, pelo PDF ou por uma foto da chave de acesso');
  });

  it('os textos seguem as regras: sem travessão, sem a expressão proibida, sem loja nem promessa, sem gênero para a pessoa', () => {
    for (const t of allTexts()) {
      expect(t, t).not.toMatch(/—|–/);
      expect(t, t).not.toMatch(/fa(z|ç)er? sentido|faz sentido/i);
      expect(t, t).not.toMatch(/App Store|Google Play|em breve|ainda não|por enquanto|usuári[oa]|\bbem-vind[oa]\b/i);
    }
    // O nome do botão para o leitor de tela começa pelo texto que aparece.
    expect(HOME_SCREEN_TEXT.cardOpenA11y.startsWith(HOME_SCREEN_TEXT.cardOpen)).toBe(true);
  });

  it('o guia de uso tem a entrada, com os mesmos nomes dos menus da folha e o computador ("Instalar no computador")', () => {
    const e = guideEntry('tela-inicial')!;
    expect(e).toBeDefined();
    expect(e.title).toBe(HOME_SCREEN_TEXT.cardTitle);
    expect(e.where).toEqual(['Conta', HOME_SCREEN_TEXT.cardTitle]);
    const steps = e.steps.join(' ');
    for (const nome of ['Compartilhar', 'Adicionar à Tela de Início', 'Instalar app', 'Adicionar à tela inicial', HOME_SCREEN_TEXT.install, HOME_SCREEN_TEXT.cardOpen, 'Instalar no computador']) expect(steps, nome).toContain(nome);
    expect(e.steps).toContain(HOME_SCREEN_TEXT.limits[0]);
    expect(steps).not.toMatch(/App Store|Google Play/);
  });
});

describe('D-136: o interruptor dos apps das lojas', () => {
  it('desligado, e o endereço da versão web é o mesmo dos convites', () => {
    expect(STORE_APPS).toBe(false);
    expect(WEB_APP_ADDRESS).toBe(new URL(INVITE_BASE_URL).host);
  });

  it('fora das funções do servidor: nenhuma função gerada leva o interruptor, e plano-precos.ts (que elas levam) não o tem', () => {
    expect(readFileSync(join(ROOT, 'packages/core/src/plano-precos.ts'), 'utf8')).not.toContain('STORE_APPS');
    const funcoes = join(ROOT, 'supabase/functions');
    for (const dir of readdirSync(funcoes, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      let src = '';
      try {
        src = readFileSync(join(funcoes, dir.name, 'index.ts'), 'utf8');
      } catch {
        continue;
      }
      expect(src, dir.name).not.toMatch(/apps-lojas|STORE_APPS|tela-inicial/);
    }
  });
});
