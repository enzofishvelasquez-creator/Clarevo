import { formatBRL, type Cents } from '@clarevo/core';
import { useSyncExternalStore } from 'react';

import { yearA11y } from './years';

/**
 * Ocultar valores (docs/08 §5 item 8): com valores ocultos, os valores em reais aparecem como "R$ ••••" e o leitor de
 * tela diz "valor oculto". O estado vale para a sessão do app: começa pela preferência "Ocultar valores ao abrir"
 * (guardada só neste aparelho, lib/device-prefs.ts) e muda pelo olho do cabeçalho das abas ou pelo interruptor em Conta.
 *
 * O que é ocultado (todo valor em reais de dados guardados, no texto e no nome acessível): totais do Resumo, linhas de
 * registros e de contas a pagar, gastos fixos e parcelamentos, composição, renda comprometida, metas e reserva, plano de
 * guardar, revisão dos últimos meses, avisos de resultado (FlashBanner), títulos e textos de diálogos e o anúncio do iOS
 * (announceOnIOS). Como usar: `Money` e `FitMoney` (components/ui.tsx) para um valor; `MoneyTxt` (components/money-text.tsx)
 * para uma frase com valores, pronta do core ou montada com formatBRL; moneyText, moneyA11y, maskMoneyText, maskMoneyLabel
 * e spokenText daqui para textos que não são Txt (rótulo de botão, nome acessível, dica de campo com `moneyHint`).
 *
 * O que continua à vista, por decisão: o que a pessoa digita ou edita (campos de texto, inclusive o que vem preenchido
 * com um valor guardado ao abrir um formulário de edição), calculadoras e simulador (entrada e resultado são o que ela
 * digitou), a soma de "Somar valores", os exemplos de Aprender (números de exemplo, não dela), limites fixos ("até
 * R$ 9.999.999,99") e percentuais. Ver packages/core/test/privacy-app.test.ts.
 */
export const HIDDEN_MONEY = 'R$ ••••';
export const HIDDEN_MONEY_A11Y = 'valor oculto';

/** Textos de Conta e da tela de desbloqueio (A2). */
export const PRIVACY_TEXT = {
  section: 'Privacidade neste aparelho',
  hideToggle: 'Ocultar valores ao abrir',
  hideCaption: 'Ao abrir o app, os valores aparecem como R$ ••••. Vale só para este aparelho.',
  showNow: 'Mostrar valores',
  hideNow: 'Ocultar valores',
  lockToggle: 'Pedir biometria ao abrir',
  lockCaption: 'Ao abrir o app, o aparelho pede a biometria ou, se ela falhar, a senha do aparelho. Sair da conta nunca depende dela.',
  lockConfirmPrompt: 'Confirme para pedir biometria ao abrir',
  lockConfirmFailed: 'Não foi possível confirmar. A biometria continua desligada.',
  /** Oferta logo depois de entrar na conta (pedido do Enzo, 16/11/2026), uma vez por pessoa e aparelho. */
  offerTitle: 'Pedir biometria ao abrir o app?',
  offerBody:
    'Ao abrir o app, o aparelho pede a digital, o rosto ou a senha do aparelho antes de mostrar os seus dados. Você pode mudar quando quiser em Conta, Privacidade neste aparelho.',
  offerAccept: 'Pedir biometria',
  offerDecline: 'Agora não',
  lockTitle: 'Desbloquear o app do Clarevo',
  lockBody: 'Use a biometria ou a senha do aparelho para ver seus dados.',
  unlock: 'Desbloquear',
  unlockFailed: 'Não foi possível confirmar agora. Tente de novo.',
  signOut: 'Sair da conta',
  signOutCaption: 'Você sai só neste aparelho. Seus registros continuam guardados.',
  // Na web (D-136): a mesma trava, com a digital, o rosto ou o bloqueio de tela do celular ou do computador (uma chave de acesso).
  lockCaptionWeb: 'Ao abrir o app, o celular ou o computador pede a digital, o rosto ou o bloqueio de tela. Sair da conta nunca depende dessa confirmação.',
  offerBodyWeb:
    'Ao abrir o app, o celular ou o computador pede a digital, o rosto ou o bloqueio de tela antes de mostrar os seus dados. O aparelho pode oferecer salvar uma chave de acesso: ela só serve para desbloquear o Clarevo aqui e não substitui a senha da conta. Você pode mudar quando quiser em Conta, Privacidade neste aparelho.',
  lockBodyWeb: 'Toque em Desbloquear e use a digital, o rosto ou o bloqueio de tela do aparelho para ver seus dados.',
  /** Depois de uma confirmação que não deu certo, na web: o caminho de quem perdeu a chave de acesso, sem ficar do lado de fora. */
  lostKeyTitleWeb: 'A chave de acesso foi apagada?',
  lostKeyBodyWeb:
    'Se a chave de acesso do Clarevo saiu deste aparelho (ao limpar os dados do navegador ou apagar as chaves salvas, por exemplo), a confirmação não funciona mais. Saia da conta e entre de novo com seu e-mail e senha: a trava sai deste aparelho, e você pode ligar de novo em Conta.',
  /** O nome da chave de acesso no gerenciador de senhas do aparelho: só diz o que ela é, sem o e-mail nem o nome da pessoa. */
  webKeyName: 'Trava do Clarevo neste aparelho',
} as const;

/** Endereço do app publicado, para o texto da chave quando o navegador não diz o endereço. */
const APP_HOST = 'app.clarevo.app.br';

/** Na web, abaixo do interruptor: a chave de acesso que o aparelho pode oferecer salvar, para o endereço em que o app está aberto. */
export function webLockKeyNote(host: string): string {
  return `Na primeira vez, o aparelho pode oferecer salvar uma chave de acesso (no iPhone, chave-senha) para ${host || APP_HOST}. Ela só serve para desbloquear o Clarevo neste aparelho e não substitui a senha da conta.`;
}

let hidden = false;
const listeners = new Set<() => void>();

export function setValuesHidden(value: boolean) {
  if (hidden === value) return;
  hidden = value;
  listeners.forEach((l) => l());
}

export function valuesHidden() {
  return hidden;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useValuesHidden(): boolean {
  return useSyncExternalStore(subscribe, valuesHidden, valuesHidden);
}

/** Valor para mostrar: "R$ 1.234,56" ou "R$ ••••". */
export function moneyText(cents: Cents, isHidden: boolean): string {
  return isHidden ? HIDDEN_MONEY : formatBRL(cents);
}

/** Valor para o leitor de tela: "R$ 1.234,56" ou "valor oculto". */
export function moneyA11y(cents: Cents, isHidden: boolean): string {
  return isHidden ? HIDDEN_MONEY_A11Y : formatBRL(cents);
}

/** Valores em reais dentro de uma frase já formatada ("−R$ 1.234,56", "R$ 30,00"). */
const MONEY_IN_TEXT = /[\u2212-]?R\$\s?\d{1,3}(?:\.\d{3})*,\d{2}/g;

/** Frase mostrada com os valores trocados por "R$ ••••" (para telas que montam o texto com formatBRL). */
export function maskMoneyText(text: string, isHidden: boolean): string {
  return isHidden ? text.replace(MONEY_IN_TEXT, HIDDEN_MONEY) : text;
}

/**
 * Nome acessível de um texto que pode ter valores em reais e anos como "2026/2027": os valores viram "valor oculto" (com
 * valores ocultos) e o ano é lido "2026 a 2027". undefined quando o texto já se lê bem como está (o leitor de tela lê o
 * próprio texto). Use no lugar de yearA11yLabel quando o texto mostrado também passa por maskMoneyText.
 */
export function spokenText(text: string, isHidden: boolean): string | undefined {
  const spoken = yearA11y(maskMoneyLabel(text, isHidden));
  return spoken === text ? undefined : spoken;
}

/**
 * Nome acessível com os valores trocados por "valor oculto". Vários valores seguidos viram um só: "R$ 3.500,00 de
 * R$ 22.500,00" é lido "valor oculto", não "valor oculto de valor oculto".
 */
export function maskMoneyLabel(text: string, isHidden: boolean): string {
  return isHidden ? text.replace(MONEY_IN_TEXT, HIDDEN_MONEY_A11Y).replace(/valor oculto(?: (?:de|a|e) valor oculto)+/g, HIDDEN_MONEY_A11Y) : text;
}
