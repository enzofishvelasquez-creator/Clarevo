/*
 * "Neste mês" (D-143, docs/22_SITE.md, seção 25): na página inicial, mostra os temas de Aprender do mês de hoje. A página já vem com os
 * meses que têm tema, cada um escondido, e o título e o texto gerais à vista. Este script lê só o mês do relógio do aparelho, mostra o
 * mês de hoje, esconde o texto geral e põe no título o que vem em `data-mes-titulo` ("Neste mês"). Em mês sem tema, e sem JavaScript,
 * ficam o título e o texto gerais. Este script não envia nada, não grava nada no navegador e não lê cookie.
 */
(function () {
  'use strict';
  var caixa = document.querySelector('[data-neste-mes]');
  if (!caixa) return;
  var doMes = caixa.querySelector('[data-mes="' + (new Date().getMonth() + 1) + '"]');
  if (!doMes) return;
  var geral = caixa.querySelector('[data-mes-geral]');
  var titulo = caixa.querySelector('[data-mes-titulo]');
  doMes.hidden = false;
  if (geral) geral.hidden = true;
  if (titulo) titulo.textContent = titulo.getAttribute('data-mes-titulo');
})();
