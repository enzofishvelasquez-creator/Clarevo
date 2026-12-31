/*
 * "Neste mês" (D-143, docs/22_SITE.md, seção 25): na página inicial, mostra os temas de Aprender do mês de hoje. A página já vem com os
 * meses que têm tema, cada um escondido, e um texto geral à vista. Este script lê só o mês do relógio do aparelho, mostra o mês de hoje e
 * esconde o texto geral. Em mês sem tema, e sem JavaScript, fica o texto geral. Este script não envia nada, não grava nada no navegador e
 * não lê cookie.
 */
(function () {
  'use strict';
  var caixa = document.querySelector('[data-neste-mes]');
  if (!caixa) return;
  var doMes = caixa.querySelector('[data-mes="' + (new Date().getMonth() + 1) + '"]');
  if (!doMes) return;
  var geral = caixa.querySelector('[data-mes-geral]');
  doMes.hidden = false;
  if (geral) geral.hidden = true;
})();
