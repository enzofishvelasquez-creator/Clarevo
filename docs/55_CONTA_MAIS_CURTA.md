# Conta mais curta (proposta para o Enzo, 15/12/2026)

Pedido do Enzo (15/12/2026): "Na aba conta, ela está muito longa, como podemos condensar isso?". Esta é a proposta; nada foi mudado no app.

## Como está hoje

Medido na demonstração, na tela de 390 px:
- a tela rola 4.291 px, cerca de 5,5 telas de celular;
- tem 15 cards com título e 20 botões.

Na conta real, no celular, a tela fica mais longa, perto de 7 telas, porque aparecem também:
- "Como você conheceu o Clarevo?", que sozinho ocupa quase uma tela no print do Enzo de 14/12/2026;
- "Privacidade e termos", com 4 botões;
- o widget;
- WhatsApp e Telegram, quando abertos.

O motivo é que cada assunto é um card com três partes: o título, uma frase de ajuda e um botão grande. A frase e o botão repetem o título ("Exportar meus dados", depois a frase, depois "Escolher período e formato").

## Proposta: uma lista de linhas, como nos ajustes do celular

Cada assunto vira uma linha:
- o ícone;
- o nome;
- à direita, a situação em poucas palavras;
- a seta.

O toque abre a tela daquele assunto, e a frase de ajuda vai para dentro dela. A ordem das seções continua a mesma.

**No alto**
- **Perfil:** iniciais ou foto, com o selo do nível no canto, o nome e o e-mail. Abre a tela do perfil, com a foto e o nível.
- **Enviar sugestão ou problema:** enquanto houver teste com pessoas.

**Plano e espaços**

| Linha | O que mostra à direita |
|---|---|
| Assinatura | "Teste grátis · 14 dias", "Mensal", "Anual", "Pela empresa" ou "Pela Família". O benefício pela empresa fica dentro dela. |
| Espaço Negócio | o nome do negócio, ou "Criar" |
| Família | o nome da Família, ou "Criar" |
| Negócios que você acompanha | só para quem acompanha |
| Painel da empresa | só na web e só para quem administra |

**Este aparelho**

| Linha | Como funciona |
|---|---|
| Ocultar valores ao abrir | interruptor na própria linha, sem abrir outra tela |
| Tema | mostra "Igual ao aparelho", "Claro" ou "Escuro"; o toque abre uma folha com as três opções |
| Lembretes | "Ligados" ou "Desligados" no celular |
| Widget ou "Pôr na tela inicial" | conforme o aparelho |

**Dados e segurança**

| Linha | O que tem dentro |
|---|---|
| Segurança | alterar senha e sair em todos os aparelhos |
| Bancos e carteira | à direita, quantos estão cadastrados (por exemplo, "2 cadastrados") |
| Exportar meus dados | a tela que já existe |
| WhatsApp e Telegram | "Ligado" ou "Desligado", quando abertos |

**Ajuda**

| Linha | O que tem dentro |
|---|---|
| Ajuda e contato | escrever para o suporte |
| Privacidade e termos | os 4 links |
| Como você conheceu o Clarevo? | à direita, "Não respondeu" ou a resposta; o toque abre uma folha com as opções |

**No fim**
- "Sair da conta".
- "Excluir minha conta", sem cor de alerta. As lojas exigem que ela seja fácil de achar.
- A versão do app.

**Resultado esperado:** perto de 19 linhas de 56 px e 4 títulos de seção, cerca de 1.300 px. Menos de 2 telas, no lugar de 5,5 a 7.

## O que sai da tela (D-139)

- As 15 frases de ajuda dos cards vão para dentro das telas. As que protegem continuam lá, sem mudar: quem vê os dados, privacidade, o que a exclusão apaga e "você sai só neste aparelho".
- Os botões grandes que repetiam o título.
- O card "Nível da conta" vira o selo no perfil e fica dentro da tela do perfil.
- O card "Como você conheceu o Clarevo?" vira uma linha.

## O que não muda

- O que cada coisa faz.
- As telas que já existem: Assinatura, Exportar, Excluir, WhatsApp, Telegram, Nível, Família e Negócio.
- Os nomes, para quem já conhece o app.
- A versão no fim, para quem testa dizer qual está usando.

## Como fazer

- **Telas novas, pequenas:**
  - Perfil (foto e nível);
  - Segurança;
  - Lembretes;
  - Privacidade e termos;
  - Bancos e carteira (a lista que hoje está no card);
  - Widget ou tela inicial.
- **Acessibilidade:** cada linha é um botão de 44 px ou mais, com o nome completo para o leitor de tela (por exemplo, "Assinatura, teste grátis, 14 dias").
- **Testes:**
  - o teste das telas de Conta é refeito;
  - as capturas do manual e das lojas que mostram Conta são tiradas de novo;
  - os atalhos que levam a um card de Conta passam a abrir a tela certa: "Lembretes" a partir de A pagar e "Bancos e carteira" a partir de Anotar gasto.
- **Esforço e entrega:** um PR, sem banco e sem parte nativa, chegando pelo ar.

## Para o Enzo decidir

1. Aprovar a lista de linhas.
2. "Enviar sugestão ou problema" no alto enquanto houver teste com pessoas, ou já junto de "Ajuda e contato".
3. "Como você conheceu o Clarevo?" como linha em Ajuda, ou só em Assinatura, perto do fim do teste grátis.
