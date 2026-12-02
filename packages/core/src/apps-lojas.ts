/**
 * Os apps das lojas (D-136, 02/12/2026, "caminho A"): o Clarevo é lançado sem a App Store e sem o Google Play, pelo menos por enquanto. A
 * pessoa usa a versão web (`WEB_APP_ADDRESS`) no computador e no celular, onde pode pôr o Clarevo na tela inicial como um app
 * (`tela-inicial.ts`), e toda assinatura é feita na web, por cartão ou Pix (D-084 e D-093). O app nativo (Expo) e a compra pelas lojas
 * (D-090, RevenueCat) continuam no código, parados, para uma decisão futura.
 *
 * `STORE_APPS` desligado (`false`, o de agora):
 *   - os textos da assinatura não falam das lojas: a tela Assinatura da web, os planos do site (`ACCESS_TEXT.howToPay`) e o passo do guia
 *     dizem que a assinatura é feita na versão web, por cartão ou Pix, no computador ou no celular;
 *   - o app nativo (o build de teste de quem testa) nunca mostra os botões de compra pela loja nem "Restaurar compras", nem com a compra
 *     aberta (`SUBSCRIBE_OPEN`) nem no build de teste da equipe (`STORE_TEST`): diz só onde assinar, na versão web, em Conta e Assinatura
 *     (`storePurchaseOffered` e `plansPayTexts`, em `plano.ts`);
 *   - a web diz o que ela não faz (os lembretes), sem mandar a pessoa a um app que não está nas lojas (`REMINDER_TEXT.web`).
 * Ligado (`true`): tudo como antes da D-136 (D-090). Os textos só de quem assina pela loja (gerenciar, excluir a conta, reembolso) continuam
 * nos dois casos: só aparecem para quem tem uma assinatura das lojas, e hoje ninguém tem.
 *
 * Arquivo sem dependências e fora de `plano-precos.ts`: as funções do servidor levam `plano-precos.ts` inteiro, e um interruptor novo lá
 * mudaria a função gerada (a D-136 não muda nada em produção). Nenhuma função do servidor importa este arquivo.
 */
export const STORE_APPS = false;

/** O endereço da versão web, como a pessoa digita no navegador (o mesmo de `INVITE_BASE_URL`, sem o https). */
export const WEB_APP_ADDRESS = 'app.clarevo.app.br';
