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
| Sair da conta | abre a pergunta "Sair da conta?", com a frase "Você sai só neste aparelho. Seus registros continuam guardados." (até 24/12/2026 a linha saía no toque, com a frase logo abaixo do nome) |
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

**Medido na demonstração, na tela de 390 px:** a tela fechada rola 1.580 px (antes, 4.291 px), com 15 linhas e só os 4 títulos de seção. Com a frase de "Sair da conta" na pergunta (abaixo), 1.558 px.

**Diferenças em relação à proposta:**
- **Nível da conta:** à direita aparece "Ouro · 13 de 18", mais curto que "Nível Ouro · 13 de 18 marcos", para caber na linha; o leitor de tela diz "Nível da conta, Nível Ouro, 13 de 18 marcos". O aviso de queda (D-111) fica à vista logo abaixo da linha, com "Agora não". O que falta para o próximo nível e a frase do degrau abaixo ficam na tela do nível.
- **Sugestão ou problema:** abre ali mesmo, com a frase "sem nenhum dado da sua conta" e o botão "Enviar sugestão ou problema", para a frase que protege continuar antes do toque que abre o e-mail.
- **Excluir minha conta:** a linha tem uma legenda curta, "A próxima tela mostra o que é apagado e o que continua.".
- **Negócios que você acompanha:** à direita, só o número; o leitor de tela diz "1 negócio" ou "2 negócios".
- **Benefício pela empresa:** à direita, "Ativo" ou "Encerrado"; sem benefício, nada.
- **Tela estreita (320 px):** quando o nome e a situação não cabem lado a lado, a situação desce para a linha de baixo.
- **Linha aberta por um atalho:** `?secao=contas` abre "Bancos e carteira" e rola até ela; `?secao=lembretes` abre "Lembretes" só no app de celular. Depois de cadastrar ou editar um banco, a volta para Conta mantém a linha aberta.

**Ajustes da revisão independente (24/12/2026):**
- **Lembretes bloqueados:** com um lembrete ligado e os avisos desativados nas configurações do aparelho, a linha fechada diz "Bloqueados no aparelho" em vez de "Ligados" (o aviso e "Abrir configurações" ficam dentro dela). Só no app de celular.
- **Tema escolhido e ainda não aplicado:** a linha diz "Escuro, na próxima abertura", para não dizer "Escuro" com o app ainda claro.
- **Aviso de queda de nível:** fica entre a linha do nível e o fio que a separa de "Sugestão ou problema" (antes, o fio passava entre a linha e o aviso).
- **"Adicionado em Bancos e carteira." e "Alterações salvas.":** aparecem dentro da linha aberta, onde a pessoa está olhando, e não no alto da tela.
- **Linha tocada perto do fim da tela:** a tela sobe só o que falta para o que abriu aparecer acima da barra de baixo.
- **Linha aberta por um atalho:** a tela a mantém no alto enquanto as linhas de cima chegam, só até o primeiro gesto da pessoa (um toque, a roda do mouse, uma tecla). Daí em diante, nada rola sozinho.
- **Avisos de dentro de uma linha** ("O Clarevo enviou um link...", "Resposta guardada."): saem quando a linha fecha, e não reaparecem na próxima vez.
- **"Como você conheceu o Clarevo?":** a resposta aparece embaixo do nome da linha e na opção marcada; a frase "Sua resposta: ..." saiu, por repetir.
- **Assinatura:** a linha não lê mais a assinatura no cartão da web (a situação não depende dela); quem lê é a tela Assinatura.
- **Na versão web:** a busca descreve Conta como "Perfil, senha, privacidade, tema e sair", e o Calendário não fala mais do lembrete para guardar "em Conta" (lá não há lembretes).

**Ajustes da segunda revisão (24/12/2026), que conferiu as correções acima:**
- **Rolagem mais simples:** a primeira correção deduzia pela posição da tela se a pessoa tinha rolado, e em iPhone e Safari podia errar (a linha do atalho ficava um pouco abaixo do alto, ou a tela pulava). Agora a regra é a de cima: o primeiro gesto solta.
- **Barra de baixo:** a tela não rola mais sozinha quando a barra some ou volta (um formulário aberto por cima de Conta, o teclado). Antes, voltar do formulário de um banco, mesmo sem salvar, levava a tela para o alto da linha.
- **Aviso de banco salvo:** sai junto quando a linha fecha (antes, pulava para o alto da tela e empurrava as linhas). Se a pessoa tinha rolado a lista antes de abrir o formulário, a linha volta para a vista quando o aviso chega.
- **Lembretes:** a situação só aparece depois que a permissão do aparelho é lida, para não dizer "Ligados" e trocar em seguida para "Bloqueados no aparelho".
- **Avisos que chegam depois de a linha fechar** (o envio do link da senha, "Resposta guardada."): não ficam guardados para a próxima vez que a linha abrir.

**Terceira conferência (24/12/2026), só da rolagem e dos avisos:** nada que impedisse a entrega; quatro pontos pequenos, três corrigidos.
- **Leitor de tela e teclado:** quem ativa um controle sem gerar toque não soltava a linha do atalho, e a tela voltava para o alto dela. Agora, com a linha já no alto e no mesmo lugar, nada rola quando o que muda está dentro ou abaixo dela.
- **O mesmo aviso duas vezes seguidas** ("Alterações salvas." ao editar dois bancos): a linha volta para a vista nas duas.
- **Aviso de outro assunto** (o benefício ativado, o negócio que a pessoa deixou de acompanhar) com "Bancos e carteira" aberta: fica no alto da tela, e não dentro da linha dos bancos.
- **Ficou para o teste em aparelho** (`docs/47`, seção P): no Android, com a linha do atalho perto do fim de uma tela alta, conferir se ela sobe para o alto quando a lista de bancos chega (a tela repete o pedido no quadro seguinte, mas isso só se vê em aparelho).

**No teste completo de telas:** a conferência de palavras com gênero das telas de Empresas e do Relatório do RH apontou "cadastrados" na situação de "Bancos e carteira" ("2 cadastrados"). A palavra fala dos bancos, não de pessoas, e o app já usa a mesma forma em "Gastos fixos e parcelamentos, 7 cadastrados". O texto ficou, e a conferência passou a ignorar só essa situação. Se o Enzo preferir outra forma (por exemplo "2 na lista"), é uma troca de uma linha.

**Conferências da versão final (24/12/2026):** o teste completo de telas passou em 13.201 de 13.201 conferências, sem erro de JavaScript; os testes do núcleo (4.127), o typecheck e o teste do site (316 de 316) também passaram. Em `docs/telas` entraram só as capturas que mostram Conta (39 achadas pelo cabeçalho da tela, mais as duas de letra grande) e a folha "Como usar" de "Bancos e carteira", nas duas larguras; o manual e a imagem do benefício no site foram gerados de novo a partir delas, e o vídeo do tema foi gravado de novo.

**Para conferir no aparelho** (`docs/47_TESTE_EM_APARELHO.md`, seção P): a linha "Lembretes", o widget e a rolagem medida no app de celular, que a versão web não mostra.

**"Sair da conta" pede confirmação (decisão do Enzo, 24/12/2026, depois da entrega):** a linha era igual às vizinhas (só sem a seta) e saía no primeiro toque. Agora o toque abre a pergunta "Sair da conta?", com "Cancelar" e "Sair".
- A frase "Você sai só neste aparelho. Seus registros continuam guardados." saiu de baixo do nome da linha e está na pergunta, para não aparecer duas vezes (D-139). A linha ficou só com o nome.
- "Cancelar", a tecla Esc e o voltar do Android fecham a pergunta sem sair, e o foco volta para a linha. Tocar no fundo escuro não fecha nem sai.
- As outras saídas não mudaram: a tela de trava, a tela do aceite dos termos, a de erro ao carregar e a da primeira conta continuam saindo no toque, porque ali sair é a porta de quem ficou sem saída.
- Conferências (24/12/2026, na versão final): teste completo de telas com 13.205 de 13.205 verificações certas (as quatro novas são da pergunta), 4.127 testes do núcleo, typecheck, funções geradas em dia e teste do site com 316 de 316. A captura da pergunta é a `docs/telas/05d_conta_sair_pergunta.png`; a linha do roteiro que tira essa captura entrou depois da rodada completa e foi conferida numa rodada só até a saída (75 verificações, todas certas). O vídeo do tema no site foi regravado, porque mostrava a linha com a frase antiga. Falta o teste em aparelho (item 128 de `docs/47`).

**O que saiu de Conta e onde está:**
- As frases dos cards de Assinatura, Família, Negócios que você acompanha, Painel da empresa, Exportar e Excluir: cada uma está na tela que a linha abre.
- A frase do card do Espaço Negócio ("Só você vê e anota. O Pessoal continua separado."): está no formulário de criar o negócio e, para quem já tem negócio, em "Quem vê estes dados?", no fim da tela do negócio (um toque a mais do que antes). Com outras pessoas no negócio, a própria tela mostra quem são.
- Na versão web, a frase "Na versão web, não há lembretes." com o caminho de "Adicionar ao calendário": o caminho continua em Contas a pagar e no guia ("Lembretes de vencimento").
- A resposta do Telegram e do WhatsApp a quem escreve "negócio" sem ter negócio continua dizendo "abra Conta e toque em Criar o espaço Negócio". A frase não foi mudada de propósito: ela ainda leva ao lugar certo (a linha "Espaço Negócio" mostra "Criar" e abre o formulário com o botão "Criar o espaço Negócio"), e mudá-la exigiria publicar a função do Telegram de novo. Fica para a próxima vez que a função for publicada por outro motivo.
