import { createDeletionIntent } from '@clarevo/core';
import { router, type Href } from 'expo-router';
import { Platform } from 'react-native';

import { flash } from '@/lib/flash';

/**
 * Destino a retomar depois que a sessão expira e a mesma pessoa entra de novo.
 * Guardado só em memória.
 */
let destination: { path: string; userId: string } | null = null;
let manualSignOut = false;

export const afterLogin = {
  set(path: string | null, userId: string) {
    destination = path && path !== '/' && !path.startsWith('/carregando') ? { path, userId } : null;
  },
  /** Há um destino pendente (para decidir entre Entrar e Boas-vindas)? */
  pending(): boolean {
    return destination !== null;
  },
  take(userId: string): string | null {
    const d = destination;
    destination = null;
    return d && d.userId === userId ? d.path : null;
  },
};

/**
 * O link de cadastro do site (27/11/2026; regra em `signupEntryFrom`, no núcleo): na web, a página aberta direto em `/criar-conta` (com ou
 * sem `?plano=` e `?periodo=`) é lida uma vez, ao carregar o app (`readSignupEntry`, em app/_layout.tsx), antes de a navegação trocar o
 * endereço pela tela de carregamento. Sem sessão, a tela de carregamento abre Criar conta no lugar das boas-vindas; com sessão, o destino
 * sai da memória sem uso (quem já está na conta segue para o Resumo, como antes). No celular, nada é guardado: os links do site abrem a
 * versão web. Só na memória.
 */
let signupEntry: string | null = null;

export const signupEntryTarget = {
  set(target: string | null) {
    signupEntry = target;
  },
  /** Devolve o destino guardado uma única vez. */
  take(): string | null {
    const t = signupEntry;
    signupEntry = null;
    return t;
  },
};

/**
 * O atalho escolhido em "Sua primeira conta" (estudo de 25/11/2026, Onda 1, item 8): "Importar extrato, fatura ou print" ou "Anotar pelo
 * Telegram" criam a conta e, com o espaço pronto, abrem a tela pedida por cima do Resumo (`app/_layout.tsx`). Só na memória do app.
 */
let firstStep: '/importar' | '/conta/telegram' | null = null;

export const firstStepTarget = {
  set(target: '/importar' | '/conta/telegram' | null) {
    firstStep = target;
  },
  /** Há um destino guardado, ainda não aberto (a oferta da biometria espera, `biometricOfferFits`). */
  pending(): boolean {
    return firstStep !== null;
  },
  /** Devolve o destino guardado uma única vez. */
  take(): string | null {
    const t = firstStep;
    firstStep = null;
    return t;
  },
};

export const signOutIntent = {
  mark() {
    manualSignOut = true;
  },
  consume(): boolean {
    const m = manualSignOut;
    manualSignOut = false;
    return m;
  },
};

/**
 * Excluir a conta (D-058): a tela marca a intenção antes de chamar o banco e o hook a confirma ou a limpa conforme a resposta. Lida uma
 * única vez, quando a sessão termina: com a exclusão confirmada, a sessão que termina não é "expirou" (que voltaria a Entrar para
 * retomar o destino) e a tela que aparece é "Sua conta foi excluída"; com o pedido sem resposta (a resposta se perdeu e a sessão caiu),
 * o aparelho é limpo e a tela diz que não foi possível confirmar. Só na memória do app.
 */
export const deletedAccountIntent = createDeletionIntent();

let summaryFromTop = false;

/**
 * "Ver resumo do mês": volta ao Resumo que já está na pilha, em vez de empilhar outra cópia dele,
 * e pede que ele apareça do topo, com os totais à vista. Quem chama define antes o mês e o contexto.
 */
export function openSummary() {
  summaryFromTop = true;
  router.dismissTo('/');
}

/** Lido pelo Resumo ao receber o foco: true uma única vez depois de openSummary. */
export const summaryTop = {
  take(): boolean {
    const t = summaryFromTop;
    summaryFromTop = false;
    return t;
  },
};

/** As abas, menos o Resumo (que é o início): Movimentos, Metas, Investir (D-093) e Aprender. */
const TAB_TARGET = /^\/(movimentacoes|metas|investimentos|aprender)\/?(\?|$)/;

/**
 * Abre uma tela pedida (endereço da versão web, destino depois de entrar de novo ou o atalho de "Sua primeira conta"). Abas substituem a
 * pilha; as outras telas ficam por cima do Resumo, para "Voltar" sempre ter para onde ir.
 *
 * Na web, o "voltar" do navegador também (QA de 04/12/2026): com as duas trocas no mesmo instante, o roteador da web juntava as duas numa
 * troca só da entrada do histórico (a de "Sua primeira conta" virava a do Telegram, sem o Resumo embaixo), e o "voltar" do navegador saía
 * do app. A tela de cima só entra quando o Resumo já assumiu a entrada de baixo (`afterSummaryEntry`): ela vira uma entrada nova, e o
 * "voltar" leva ao Resumo, como o "Voltar" do cabeçalho. No celular, como antes, de uma vez.
 *
 * O aviso deixado para a tela pedida (`flash`: "Você entrou na Família Casa Lima." ao aceitar um convite) vai junto com ela: na web, o
 * Resumo recebe o foco antes e o lia (`useFlash`), e a tela pedida abria sem o aviso (revisão de 04/12/2026, D-138).
 */
export function restoreTarget(target: string) {
  if (TAB_TARGET.test(target)) router.replace(target as Href);
  else {
    const notice = flash.take();
    router.replace('/');
    afterSummaryEntry(() => {
      if (notice !== null) flash.set(notice);
      router.push(target as Href);
    });
  }
}

/** Na web, espera o endereço do navegador ser o do Resumo (o roteador já trocou a entrada), por no máximo um segundo; no celular, já. */
function afterSummaryEntry(fn: () => void) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    fn();
    return;
  }
  let tries = 0;
  const step = () => {
    tries += 1;
    if (window.location.pathname === '/' || tries >= 60) fn();
    else setTimeout(step, 16);
  };
  setTimeout(step, 16);
}
