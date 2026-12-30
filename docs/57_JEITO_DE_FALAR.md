# O jeito de falar do Clarevo (guia de voz, 25/12/2026)

Primeira leva da brasilidade (`docs/56_BRASILIDADE.md`, proposta B), aprovada pelo Enzo em 25/12/2026. Este guia vale para todo texto novo do app. As regras de `CLAUDE.md` continuam valendo: português do Brasil, linguagem neutra de gênero, sem travessões longos e a marca no masculino.

## 1. Como o Clarevo fala

1. **Como gente daqui fala, sem gíria forçada.** Palavras que o país todo usa e que não envelhecem rápido: "meta batida", "em branco", "tudo pago", "por aqui". Ficam de fora "bah", "oxente", "uai", "mano", "top" e toda gíria de uma região ou de uma época só.
2. **O fato primeiro, sem julgar.** O app diz o que está anotado. Não elogia nem cobra o mês da pessoa: nada de "parabéns", "você gastou demais" ou "mandou bem".
3. **Curto.** Uma frase quando uma basta. O que a tela já mostra não se repete (D-139).
4. **"Por aqui" e "em branco" falam do Clarevo, não da vida da pessoa.** "Tudo pago por aqui" quer dizer: das contas anotadas no Clarevo, todas estão pagas. "Outubro ainda está em branco" quer dizer: não há anotação em outubro. Nenhuma das duas afirma que a pessoa não gastou ou não deve nada.
5. **O que o app reconhece pode ser regional; o que ele diz, não.** A pessoa pode digitar "busão", "lotação" ou "buteco" e o app entende (`docs/56`, proposta C). Nas telas, o app continua dizendo "Transporte" e "Lazer".
6. **Comemoração só no que é fato.** "Meta batida" aparece só com o guardado igual ou maior que o alvo. Concluir uma meta não comemora, porque a pessoa pode concluir sem ter chegado ao alvo.

## 2. O que mudou nesta leva

| Onde | Antes | Agora | Quando vale |
|---|---|---|---|
| Selo da meta, na aba Metas e na tela da meta | "Meta alcançada" | "Meta batida" | só com o guardado igual ou maior que o alvo, como antes |
| Seu mês em 30 segundos, mês em andamento sem anotação | "Nada anotado em outubro ainda" | "Outubro ainda está em branco" | mês de hoje, sem nenhum registro |
| Seu mês em 30 segundos e cabeçalho do Resumo, mês que passou sem anotação | "Nada anotado em setembro" | "Setembro ficou em branco" | mês fechado, sem nenhum registro |
| Card "Ainda a pagar" do Resumo, com o total em R$ 0,00 | "Todas as contas a pagar deste mês foram pagas." | "Tudo pago por aqui neste mês." | só quando havia conta do mês e todas foram pagas |
| O mesmo card, em outro mês | "Todas as contas a pagar de setembro de 2026 foram pagas." | "Tudo pago por aqui em setembro de 2026." | a mesma condição |

As frases ficam em `packages/core/src/goals.ts` (`reachedBadge`), `packages/core/src/mes-em-branco.ts` e `packages/core/src/commitments.ts` (`toPayZeroText`, que o Resumo usa). O teste `packages/core/test/jeito-de-falar.test.ts` confere cada uma, e as condições do "Tudo pago por aqui" caso a caso.

## 3. O que não muda

- **"Meta concluída."** fica como está: concluir é escolha da pessoa e não quer dizer que o alvo foi alcançado.
- **As frases que protegem** ficam como estão, porque precisam ser exatas:
  - "não é saldo", na diferença do mês;
  - "Mês sem anotação não quer dizer mês sem gastos: aqui aparece só o que está registrado no Clarevo.", que continua logo abaixo de "Setembro ficou em branco" em Seu mês em 30 segundos. No cabeçalho do Resumo e no cartão "Entrou e saiu", "Junho ficou em branco." aparece sozinha, como a frase de antes;
  - quem vê os dados, o que é apagado e o que é estimativa.
- **As frases de quando não há conta nenhuma** ("Nenhuma conta a pagar em aberto.", "Nenhuma conta a pagar vence neste mês."): dizem um fato diferente de "tudo pago" e continuam.
- **Os estados vazios das listas** ("Nenhuma meta ainda", "Nenhum gasto fixo ainda", "Nenhum registro em outubro de 2026"): a revisão de 25/12/2026 passou por eles e não trocou nenhum. São curtos, dizem o fato e já vêm com o botão de anotar.
- **O Espaço Negócio** segue com "Nada anotado neste mês." nesta leva, e o cabeçalho do Resumo do negócio em mês fechado segue "Nada anotado em junho.", para a tela não dizer o mesmo de dois jeitos. A troca para "em branco" ali pede escolher entre o mês em andamento e o que passou em três telas do negócio, e fica para uma próxima passada, se o Enzo quiser.
- **"A meta já está alcançada"**, na prévia de uma meta nova, **"A meta Viagem (R$ 6.000,00) já está alcançada."** e a etapa **"Alcançada"**, no plano de guardar, e **"a meta não é alcançada em 50 anos"**, no simulador: são frases corridas e o nome de uma etapa, não o selo, e continuam.

## 4. Para escrever uma frase nova

1. Diga o fato com as palavras de uma conversa: como você contaria isso a alguém da família?
2. Confira se a frase fala só do que está anotado no Clarevo. Se puder ser lida como "você não gastou" ou "você não deve", acrescente "por aqui" ou reescreva.
3. Tire o que a tela já mostra.
4. Leia em voz alta com a pessoa de qualquer região em mente. Se a palavra só funciona num lugar, troque.
5. Passe pelas regras de `CLAUDE.md` e pelo teste `packages/core/test/copy.test.ts`.

## 5. Conferências da primeira leva (26/12/2026)

Rodadas na versão final do ramo, com as frases, as palavras e as cinco fotos do Brasil nas metas (`docs/33_METAS_COM_IMAGEM.md`):

- `npm test`: 180 arquivos, 4.140 testes.
- `npm run typecheck` e `node scripts/gerar-funcoes.js --conferir` (as 7 funções em dia).
- Roteiro de telas completo (`scripts/e2e-web.js`) na versão de demonstração: 13.206 de 13.206 verificações, entre elas "Meta batida", "Junho ficou em branco.", "Outubro ainda está em branco", "Tudo pago por aqui em setembro de 2026." e o texto alternativo da foto nova da viagem.
- `npm run test:site`: 316 de 316, depois de regravar a tela da aba Metas e o vídeo de metas do site.
- Ensaios na versão de demonstração: as quatro frases nas telas, o Espaço Negócio em mês fechado ("Nada anotado em agosto." no cabeçalho e "Nada anotado neste mês." no cartão) e as cinco fotos na meta e na escolha da imagem, sem imagem quebrada.
- Conferência independente do código antes das fotos: quatro pontos corrigidos (tipo da mensagem no WhatsApp e no Telegram, "van" e "balsa", palavras da viagem só como contexto e o cabeçalho do Espaço Negócio).
- Capturas trocadas em `docs/telas`: só as nove telas que mudaram (selo da meta, mês em branco no Resumo e em Seu mês, e as telas com as fotos novas), mais a tela crua da aba Metas nos dois tamanhos da Apple em `docs/lojas/capturas`.
- Sem mudança no banco: `npm run test:db` não se aplica. Não testado em aparelho: chega pelo ar e vale conferir no app de teste depois de unir.
