# Conta mais curta (proposta de 15/12/2026, aprovada e feita em 24/12/2026, D-141)

> **Situação em 24/12/2026: aprovada pelo Enzo ("aprovo as linhas da conta, pode fazer") e feita (D-141, `docs/00`).** O texto abaixo é a proposta, mantida como registro; onde ele diz "hoje", leia "até 24/12/2026". O que ficou diferente da proposta está em "Como ficou", no fim.

Pedido do Enzo (15/12/2026): "Na aba conta, ela está muito longa, como podemos condensar isso?". Esta é a proposta; nada foi mudado no app. Passou por revisão independente em 15/12/2026, e os achados dela estão incorporados.

Proposta visual (15/12/2026): quadro com a tela de hoje ao lado da proposta, em https://claude.ai/artifact/7hvGogNTvEfSnh4D5BN1qm (página "Conta"). A tela do meio funciona no Play: as linhas abrem e fecham.

## Como está hoje

Medido na demonstração, na tela de 390 px:
- a tela rola 4.291 px, cerca de 5,5 telas de celular;
- tem 15 cards com título e 20 botões.

Na conta real a tela fica mais longa. É uma estimativa, não uma medida: perto de 7 telas, porque aparecem também:
- "Como você conheceu o Clarevo?", que sozinho ocupa quase uma tela no print do Enzo de 14/12/2026;
- "Privacidade e termos", com 4 botões;
- o Telegram;
- no app de teste do celular, o widget.

O motivo é que cada assunto é um card com três partes: o título, uma frase de ajuda e um botão grande. A frase e o botão repetem o título ("Exportar meus dados", depois a frase, depois "Escolher período e formato").

## Proposta: cada card vira uma linha

Cada assunto vira uma linha:
- o ícone;
- o nome, o mesmo de hoje;
- à direita, a situação em poucas palavras;
- a seta.

O toque faz uma de duas coisas:
- **Abre a tela**, quando o assunto já tem tela própria: Assinatura, Espaço Negócio, Família, Negócios que você acompanha, Painel da empresa, Telegram, WhatsApp, Exportar, Excluir e Nível.
- **Abre ali mesmo**, quando o assunto é pequeno: a linha se expande e mostra o que o card mostra hoje, com a frase de ajuda e os botões. Só uma linha fica aberta por vez. É o mesmo gesto de "Pagas" e de "Mais detalhes (opcional)" (D-140).

A ordem das seções e dos itens continua a de hoje. Nenhuma tela nova é criada.

**No alto**
- **Perfil:** continua um card, com as iniciais ou a foto, o nome, o e-mail e "Pôr uma foto". Na demonstração, a nota da demonstração e "O que é a demonstração?" continuam nele.
- **Nível da conta:** vira uma linha logo abaixo ("Nível Ouro · 13 de 18 marcos"), que abre a tela do nível. O aviso de queda de nível (D-111) continua aparecendo nela quando acontece.
- **Sugestão ou problema:** uma linha, enquanto houver teste com pessoas.

**Plano e espaços**

| Linha | À direita | O toque |
|---|---|---|
| Assinatura | a situação que o app já mostra, com o selo lima: "Acesso completo", "Teste grátis", "Só ver e exportar", o plano, "Benefício pela empresa" ou "Cortesia" | abre a tela |
| Espaço Negócio | o nome do negócio, ou "Criar" | abre a tela |
| Negócios que você acompanha | quantos são; só para quem acompanha | abre a tela |
| Família | o nome da Família, ou "Criar" | abre a tela |
| Benefício pela empresa | a situação do benefício | abre ali mesmo, com o campo do convite |
| Painel da empresa | só na web e só para quem administra | abre a tela |

**Este aparelho**

| Linha | À direita | O toque |
|---|---|---|
| Lembretes | "Ligados" ou "Desligados"; só no app de celular. Na versão web a linha não aparece, porque lá não há lembretes. | abre ali mesmo |
| Privacidade neste aparelho | nada | abre ali mesmo, com "Ocultar valores ao abrir" e "Pedir biometria ao abrir" |
| Tema | "Igual ao aparelho", "Claro" ou "Escuro" | abre ali mesmo, com as três opções e o "Aplicar agora" |
| Pôr o Clarevo na tela inicial (web no celular) ou Widget (app de celular) | nada | a folha que já existe, ou abre ali mesmo |

**Dados e segurança**

| Linha | À direita | O toque |
|---|---|---|
| Segurança | nada | abre ali mesmo, com "Alterar senha" e "Sair em todos os aparelhos" |
| Telegram e WhatsApp | "Ligado" ou "Desligado"; cada canal é uma linha e só aparece quando está aberto (hoje, só o Telegram) | abre a tela |
| Bancos e carteira | quantos estão cadastrados | abre ali mesmo, com a lista, "Adicionar banco ou carteira", "Importar extrato", "O que é isso?" e a troca de espaço |
| Exportar meus dados | nada | abre a tela |
| Como você conheceu o Clarevo? | "Não respondeu" ou a resposta; só em conta real | abre ali mesmo, com as opções |

**Ajuda e conta**

| Linha | O toque |
|---|---|
| Ajuda e contato | abre ali mesmo, com "Escrever para o suporte" |
| Privacidade e termos | abre ali mesmo, com os 4 links; só aparece com o site configurado, como hoje |
| Sair da conta | sai, com a legenda "Você sai só neste aparelho. Seus registros continuam guardados." logo abaixo, como hoje |
| Excluir minha conta | abre a tela que explica o que é apagado, sem cor de alerta |

No fim, a versão do app, como hoje.

**Resultado esperado (estimativa):** o card do perfil, cerca de 18 linhas de 56 px e 4 títulos de seção, perto de 1.500 px. Cerca de 2 telas, no lugar de 5,5 a 7.

## O que sai da tela (D-139)

- As frases de ajuda dos cards ficam dentro da linha aberta. Nenhuma frase que protege é apagada: quem vê os dados, a privacidade, o que a exclusão apaga e "você sai só neste aparelho".
- Os botões grandes que repetiam o título.
- O card "Nível da conta" e o card "Como você conheceu o Clarevo?" viram linhas.

## O que não muda

- O que cada coisa faz, os nomes e a ordem.
- As telas que já existem.
- "Como você conheceu o Clarevo?" continua em Conta (D-067), e o Resumo continua dizendo "Você pode mudar em Conta".
- Excluir continua no fim, fácil de achar e sem cor de alerta (D-058).
- A versão no fim, para quem testa dizer qual está usando.

## Como fazer

- **Atalhos que chegam a Conta:** hoje eles rolam a tela até o card; passam a abrir a linha certa.
  - `?secao=lembretes`: vem de Contas a pagar, da busca do app e do guia.
  - `?secao=contas`: vem de "Gerenciar bancos e carteira" nos formulários de pagar conta, pagar fatura, aporte e resgate e encerrar gasto fixo, além da busca e do guia.
- **Depois de cadastrar um banco:** o aviso "Conta adicionada." e a volta para Conta continuam, com a linha "Bancos e carteira" aberta.
- **Guia e manual:** os passos que dizem "Em Conta, no card…" passam a dizer "Em Conta, toque em…", e as capturas de Conta são tiradas de novo.
- **Acessibilidade:** cada linha é um botão de 44 px ou mais, com o nome completo para o leitor de tela ("Assinatura, teste grátis") e, nas que abrem ali mesmo, o estado aberto ou fechado.
- **Testes:** o teste das telas de Conta é refeito, e as capturas do manual e das lojas que mostram Conta são tiradas de novo.
- **Esforço e entrega:** um PR, sem banco e sem parte nativa, chegando pelo ar.

**Alternativa avaliada:** abrir uma tela nova para cada assunto pequeno, como nos ajustes do celular. Exigiria 7 ou 8 telas novas e mudaria todos os atalhos, o guia e a busca. Não recomendo, porque o ganho na tela é o mesmo.

## Para o Enzo decidir

1. Aprovar as linhas, com os assuntos pequenos abrindo ali mesmo.
2. "Sugestão ou problema" no alto enquanto houver teste com pessoas, ou já dentro de "Ajuda e contato".

## Como ficou (24/12/2026, D-141)

O Enzo aprovou o item 1. O item 2 ficou no alto, que é o estado de antes; mudar para dentro de "Ajuda e contato" continua sendo uma escolha dele.

**Medido na demonstração, na tela de 390 px:** a tela fechada rola 1.580 px (antes, 4.291 px), com 15 linhas e só os 4 títulos de seção.

**Diferenças em relação à proposta:**
- **Nível da conta:** à direita aparece "Ouro · 13 de 18", mais curto que "Nível Ouro · 13 de 18 marcos", para caber na linha; o leitor de tela diz "Nível da conta, Nível Ouro, 13 de 18 marcos". O aviso de queda (D-111) fica à vista logo abaixo da linha, com "Agora não". O que falta para o próximo nível e a frase do degrau abaixo ficam na tela do nível.
- **Sugestão ou problema:** abre ali mesmo, com a frase "sem nenhum dado da sua conta" e o botão "Enviar sugestão ou problema", para a frase que protege continuar antes do toque que abre o e-mail.
- **Excluir minha conta:** a linha tem uma legenda curta, "A próxima tela mostra o que é apagado e o que continua.", como a de "Sair da conta".
- **Negócios que você acompanha:** à direita, só o número; o leitor de tela diz "1 negócio" ou "2 negócios".
- **Benefício pela empresa:** à direita, "Ativo" ou "Encerrado"; sem benefício, nada.
- **Tela estreita (320 px):** quando o nome e a situação não cabem lado a lado, a situação desce para a linha de baixo.
- **Linha aberta por um atalho:** `?secao=contas` abre "Bancos e carteira" e rola até ela; `?secao=lembretes` abre "Lembretes" só no app de celular. Depois de cadastrar ou editar um banco, a volta para Conta mantém a linha aberta.

**O que saiu de Conta e onde está:**
- As frases dos cards de Assinatura, Espaço Negócio, Família, Negócios que você acompanha, Painel da empresa, Exportar e Excluir: cada uma está na tela que a linha abre.
- Na versão web, a frase "Na versão web, não há lembretes." com o caminho de "Adicionar ao calendário": o caminho continua em Contas a pagar e no guia ("Lembretes de vencimento").
- A resposta do Telegram e do WhatsApp a quem escreve "negócio" sem ter negócio continua dizendo "abra Conta e toque em Criar o espaço Negócio". A frase não foi mudada de propósito: ela ainda leva ao lugar certo (a linha "Espaço Negócio" mostra "Criar" e abre o formulário com o botão "Criar o espaço Negócio"), e mudá-la exigiria publicar a função do Telegram de novo. Fica para a próxima vez que a função for publicada por outro motivo.
