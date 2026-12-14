# Estudo de design de outros apps: princípios para as próximas telas

11/12/2026. Pedido do Enzo, depois do redesenho de Anotar gasto (D-139): estudar de forma autônoma apps conhecidos pelo design, para tirar princípios (quanto texto aparece, a ordem dos campos, como mostram categorias, como explicam só na primeira vez). Palavras do Enzo: "sim, comece pela lista".

Os apps estudados:
- **Finanças no Brasil:** Mobills e Organizze. O Nubank já tinha sido estudado (D-135, PR #75).
- **Finanças fora do Brasil:** Copilot Money, YNAB e Monarch.
- **Fora de finanças:** Duolingo, Things e Headspace, escolhidos pelo jeito de ensinar sem encher a tela e pelos formulários curtos.

**Atualização de 14/12/2026 (D-140).** O Enzo aprovou as sete propostas que recebeu ("aprovo todas, pode fazer"). A seção (e) diz o que entrou no app e o que ficou para depois, e a seção (g) traz o pedido para quem desenhar os ícones. Aprender e diagramação não estavam entre as sete e continuam como propostas.

O estudo serve para tirar princípios, não para copiar o visual de ninguém ("Não copiar ativos de concorrentes", `docs/referencias/CLAREVO_Handoff_Identidade_e_Experiencia_v1.0.md`). Os nomes dos apps aparecem só neste estudo interno, nunca em peça de divulgação.

**Como ler.**
- **De onde vieram os fatos.** A pesquisa foi feita em 11/12/2026, por busca na web. A rede desta sessão não abre as centrais de ajuda nem os blogs desses apps, porque os endereços ficam fora da lista de acesso do ambiente, e também não abre as lojas de apps. Por isso, quase todos os fatos saíram dos trechos que a busca devolveu de cada página, sem a página inteira, e as frases entre aspas podem não ser literais. Antes de citar qualquer uma em público, conferir na página.
- **[dedução]** marca uma conclusão nossa, que não está na fonte.
- **Colchetes** apontam para as fontes, listadas por app no fim.
- **Datas.** Vários artigos têm de 2 a 9 anos, e as telas podem ter mudado desde então. Quando a fonte tem data, ela aparece no texto.

---

## (a) Resumo para o Enzo

1. **Um número por tela, com um nome que já explica.**
   - O Copilot abre com "Free to Spend" e o YNAB com "Ready to Assign".
   - O Mobills e o Organizze mostram até três saldos (atual, previsto e acumulado) e precisam de artigos de ajuda para explicar a diferença.
   - O Clarevo já faz assim no Resumo, em A pagar e em Cartões.
2. **O que está resolvido sai da tela.** As faixas de aviso do YNAB, do Monarch e do Mobills só aparecem quando há algo a fazer e somem quando acaba.
3. **A ajuda chega na hora do caso, não ao abrir a tela.**
   - O Duolingo mostra a explicação depois de um erro específico, e quem a viu errou menos.
   - O Copilot só liga as sugestões de categoria depois de 30 transações revisadas.
4. **A primeira vez começa fazendo, em passos curtos que se podem pausar.** O Duolingo deixa fazer uma lição antes do cadastro, o YNAB deixa configurar "no próprio ritmo" e o Organizze fala em "4 etapas rapidinhas".
5. **No formulário, o essencial fica à vista e o resto a um toque.** O Things guarda etiquetas e prazos "num canto até você precisar", e o Mobills põe o que não é obrigatório em "Mais detalhes".
6. **Estado se mostra com forma e palavra, não só com cor.**
   - O próprio YNAB admitiu que vermelho e verde atrapalham quem tem daltonismo.
   - O Copilot criou "cores acessíveis" e sinais de mais e menos.
   - Quase todos os apps de finanças usam semáforo (verde, amarelo e vermelho). O Clarevo não usa em orçamento, metas, cartões e categorias. O vermelho aparecia só em conta vencida (sempre com ícone e palavra), em erros e no botão de excluir; desde a D-140, só em erros e no botão de excluir.
7. **Tom sem culpa.** "Skip the shame" (YNAB) e "desmistificar" (Headspace) são o oposto da sequência de dias movida a medo de perder (Duolingo), que fica de fora.
8. **O Clarevo já faz boa parte disso** (seção b). O que falta virou propostas por tela (seção e), para o Enzo escolher. As sete que ele recebeu entraram pela D-140, em 14/12/2026.

---

## (b) O que o Clarevo já faz e o estudo confirma

| O que o estudo mostra | Onde o Clarevo já faz |
|---|---|
| Um número de destaque com nome próprio [C2][Y4] | "Diferença do mês" no Resumo, com "não é saldo" (D-022, D-139). "Ainda a pagar neste mês" em A pagar. "Faturas de {mês}" e o total em Cartões (D-042). "Guardado em {mês}" no card "Seu mês" de Metas |
| Bloco vazio some [MB8][MO10] | Em A pagar, seção sem contas não aparece (`sections.filter`). O card "Primeiros passos" some quando os passos acabam (D-033) |
| Marcar como pago na própria linha [O16] | "Já paguei" na linha da conta a vencer |
| Anotar a próxima sem voltar [O2][MB4] | "Salvar e anotar outro", só no modo "Dia" da revisão de Seus últimos meses (D-030). O Anotar gasto comum tem só "Salvar" |
| Datas em palavras do dia a dia [T2] | "Hoje" e "Ontem" no rótulo da data (D-139) |
| Categoria com ícone e cor [O10][MB10][C4] | Ícone e um de oito tons por categoria, fixos e sem vermelho (`category-look.ts`) |
| Estado com ícone e palavra [Y11][C9] | Cada situação de conta tem ícone e palavra (`SITUATION_LOOK` em `commitment-row.tsx`), e o valor estimado leva "≈" e "estimado" |
| Progresso sem semáforo [MB13] | Orçamento e metas mostram valor e percentual em texto ("Faltam R$ X"), sem cor de alerta |
| Abrir o formulário a partir do contexto [Y1] | "Anotar compra neste cartão" abre o formulário com o cartão escolhido (parâmetro `cartao` em `record-form.tsx`) |
| Conferir antes de gravar o que não passou pelo formulário [C2][MO9] | A importação de extrato e fatura tem a etapa "revisar" antes de gravar (`import-flow.tsx`) |
| Primeiros passos contados [O12] | Card "Primeiros passos", com quatro passos (D-033, D-036) |
| Lembrete ligado pela pessoa [H5] | Lembretes opcionais (D-025) |

---

## (c) Princípios

Cada princípio traz o achado que o sustenta e o que ele quer dizer para o Clarevo.

### 1. Um número por tela, com um nome que explica

- **Achado.** O Copilot põe no alto "Free to Spend" ("$1,380 left") [C2], e o Flex do Monarch resume o mês num número [MO8]. O Mobills e o Organizze mostram saldo atual, saldo previsto e saldo acumulado, e a diferença entre eles só se entende pelos artigos da central de ajuda [O14][O15][MB12].
- **Para o Clarevo.** O Resumo, A pagar e Cartões já têm um número de destaque cada. Ao redesenhar uma tela, manter um número só, com o resto em lista, e nunca criar um segundo "saldo".

### 2. O que está resolvido sai da tela ou recolhe

- **Achado.**
  - A faixa "Ready to Assign" do YNAB some quando todo o dinheiro tem destino [Y4].
  - A faixa de revisão do Monarch só aparece quando há o que revisar [MO10].
  - O card "Pendências e Alertas" do Mobills só existe quando há pendências [MB8].
  - O Copilot tira da lista o que já foi revisado [C2].
- **Para o Clarevo.** Seção vazia já some, e o card "Primeiros passos" também. O passo seguinte seria recolher o que já foi feito enquanto ainda há o que fazer. Em A pagar, por exemplo, "Pagas" ficaria fechada numa linha com a quantidade e o total, e abriria com um toque [dedução].

### 3. Previsto e realizado: um par de palavras, sempre o mesmo

- **Achado.** O Copilot usa "paid" e "left to pay" [C7], e o Monarch usa "Upcoming" e "Complete" [MO7]. O Organizze fala em "saldo" e "previsão" e precisa de dois artigos para explicar [O14][O15].
- **Para o Clarevo.** O par já existe: "Pago" e "Ainda a pagar", no Resumo e em A pagar. "A vencer" e "Vencidas" são partes de "Ainda a pagar", não sinônimos dele. "Previsto e realizado" fica só como nome da explicação. Ao redesenhar Cartões, Movimentos e o Resumo, não inventar um terceiro nome.

### 4. Estado com forma e palavra, nunca só com cor

- **Achado.**
  - O YNAB pinta o disponível de verde, amarelo e vermelho [Y11]. Num texto da própria empresa, admitiu que vermelho e verde atrapalham quem tem daltonismo e disse que procurava sinais sem cor [Y12]. Para estados, usa desenhos, como um calendário para conta sem dinheiro separado e "Zz" para meta adiada [Y11].
  - O Copilot criou "cores acessíveis" (19/06/2024) e a opção de sinais de mais e menos [C9][C10].
  - O Monarch marca conta perdida com vermelho e X [MO7], e o Organizze leva o limite a amarelo em 80% e a vermelho em 100% [O17].
- **Para o Clarevo.** Cada situação de conta já tem ícone e palavra. Faltam duas coisas:
  - **Desenho próprio para cada estado** (D-139, "Fica para depois"), que se reconheça em preto e branco. Hoje dois pares dividem o mesmo ícone: "A vencer" e "Vence hoje"; "Paga" e "Paga em parte".
  - **Uma pergunta para o Enzo:** a conta vencida precisa do vermelho, se ícone e palavra já dizem o estado? [dedução]

### 5. A ajuda chega na hora do caso

- **Achado.**
  - As "Smart Tips" do Duolingo aparecem depois de um erro específico, e quem as viu errou menos depois (experimento da própria empresa) [D3].
  - O Copilot só sugere categorias depois de 30 transações revisadas [C6].
  - Na web, o YNAB esconde algumas funções até a configuração acabar [Y8].
- **Para o Clarevo.**
  - **Como o `useOnceHint` conta hoje:** aberturas do app em que a dica apareceu na tela, por pessoa, só neste aparelho. Voltar à tela na mesma abertura não soma.
  - **Onde o Clarevo já ajuda na hora do caso:** a nota "Compra no cartão não entra em Pago agora: ela entra quando a fatura for paga." aparece no formulário, na hora da compra, sempre e de propósito, porque muda a forma de ler o total do mês.
  - **Dicas novas:** prender ao acontecimento, não à abertura da tela [dedução].
  - **Uma pergunta para o Enzo:** essa nota do cartão passaria a aparecer só nas primeiras compras?

### 6. A primeira vez começa fazendo, curta e pausável

- **Achado.**
  - O Duolingo deixa fazer uma lição inteira antes de criar a conta. Fontes de terceiros falam em cerca de 20% mais pessoas ativas por dia [D1].
  - O YNAB trocou a configuração de uma vez por uma lista de passos que se pode pausar (cerca de out/2025) [Y7].
  - O Monarch põe o guia num bloco que a pessoa desliga [MO2], e o Organizze fala em "4 etapas rapidinhas" e deixa configurar "para depois" [O12][O13].
  - O Headspace começa pequeno, com "Take 10" [H4].
  - Num estudo da Irrational Labs, perguntar antes de recomendar dobrou o início de cursos no Headspace, de 31% para 63%, sem aumentar os dias de prática [H3]. Perguntas ajudam a começar, não a continuar.
- **Para o Clarevo.** Hoje a primeira vez tem duas peças:
  - a tela "Sua primeira conta" (D-125);
  - o card "Primeiros passos" (D-033, D-036), que ensina fazendo.

  O tour de cinco cartões (`TOUR_CARDS`, D-049) não abre sozinho desde 25/11/2026 (D-125): fica em Aprender › Como usar o app do Clarevo › "Ver o tour do app". A primeira versão deste estudo o contava como parte da primeira vez, o que estava errado. Por isso, a D-140 não mexeu no tour: o que falta é testar com pessoas se elas acham os Primeiros passos e se alguém precisa do tour (roteiro em `docs/15_TESTE_DE_USABILIDADE.md`, seção 8), já que o Clarevo não lê analytics.

### 7. No formulário, o essencial fica à vista e o resto a um toque

- **Achado.**
  - No Things, etiquetas, checklist, data de início e prazo ficam "neatly tucked away in the corner until you need them" [T1].
  - No Mobills, valor, data, categoria e conta são obrigatórios, e o resto (descrição, etiquetas, observação, lembrete e repetição) fica em "Mais detalhes" [MB1].
  - No YNAB, data, memo, foto e repetição são opcionais [Y1].
- **Para o Clarevo.**
  - **O bloco já existe:** "Mais detalhes (opcional)", nos investimentos (D-099) e no "a receber" do negócio (D-122). É o nome a repetir, sem criar sinônimo.
  - **Proposta:** levantar, formulário por formulário (contas a pagar, gastos fixos, metas, aportes), os campos que quase ninguém usa, e levar só esses para o bloco [dedução].
  - **O que não muda:** a origem do dinheiro continua sempre à vista depois da data (D-139 A).

### 8. Abrir um formulário a partir do contexto já traz o campo escolhido

- **Achado.**
  - No YNAB, segurar o dedo numa categoria abre "Add Transaction" com ela [Y1][Y2].
  - O Copilot já traz a data de hoje e uma categoria padrão [C1].
  - O Mobills tem lançamentos favoritos na tela principal [MB5].
- **Para o Clarevo.**
  - **Cartão:** já é assim, com "Anotar compra neste cartão".
  - **Categoria:** falta. A partir de "Para onde foi o dinheiro" ou do orçamento de uma categoria, Anotar gasto já viria com ela escolhida [dedução].

### 9. Os próximos em degraus

- **Achado.** O "Upcoming" do Things mostra os próximos sete dias um a um e agrupa o resto por semana ou mês, e "This Evening" fica no fim de "Today", "visível mas fora do caminho" [T3].
- **Para o Clarevo.**
  - **Proposta:** em A pagar, "A vencer" separaria "Nesta semana" do resto do mês; "Próximos meses" já existe [dedução].
  - **Condição:** o primeiro "Já paguei" continua inteiro acima da barra em 360 × 640 e em 320 px (D-039, A8). Se não couber, a divisão fica de fora.

### 10. Superfície simples e profundidade a um toque

- **Achado.**
  - **Headspace:** "There's still simplicity at the surface [...] But there's an incredible depth of content underneath" (Apple, 05/06/2023) [H1].
  - **Duolingo:** no redesenho das abas, trocou caixas por espaço em branco, com a frase-guia "simplicity is good but not at the expense of clarity" [D4].
  - **Things:** tirou "o máximo de ornamentos possível" (2017) [T5].
- **Para o Clarevo.**
  - **Blocos:** menos blocos em card separado (hoje brancos com sombra) e mais espaço entre eles, fora dos blocos do Resumo, que seguem a D-022 [dedução].
  - **Aprender:** conferir se cada tema abre com uma frase e um número; o que passar disso desce um toque [dedução].

### 11. Conferir de leve, só o que não passou pelo formulário

- **Achado.**
  - A fila "To Review" do Copilot é de transações importadas [C2].
  - O Monarch deixa adiar a revisão com "Skip for now" [MO9].
  - Segundo a central de ajuda do YNAB (artigo exato a confirmar), a transação importada que a pessoa já tinha anotado se junta à anotada e é aprovada sozinha [Y13].
- **Para o Clarevo.** Para quem anota à mão, uma fila de revisão seria trabalho repetido [dedução]. O que entra sem formulário já passa por conferência: a importação tem a etapa "revisar" antes de gravar. O "Conferi este mês" (D-060) é outra coisa, um botão de um toque ("Conferi: não houve pagamentos em {mês}") só para mês terminado sem registro do tipo. Ele não confere saldo.

### 12. Vocabulário curto, sem culpa, com termos explicados por uma pergunta

- **Achado.**
  - O YNAB escreve "Skip the shame, no one is born knowing how to handle money. It's a muscle you can build." [Y15] e explica cada termo do método com "What's it for?" [Y9].
  - O Headspace fala em "demystification" e passou a ilustrar estresse e tristeza, não só alegria (abr/2024) [H1][H2].
- **Para o Clarevo.** O formato de pergunta já existe ("O que é previsto e realizado?", em A pagar) e pode virar o padrão das explicações. Um mês apertado é tratado sem drama, no texto e no tom das cores.

---

## (d) O que não aproveitar

- **Sequência de dias movida a medo de perder.** O próprio Duolingo diz que usa "loss aversion" [D5]. Ficam de fora a contagem que volta a zero, a notificação com culpa (mesmo em tom de humor), o ranking e a comparação com outras pessoas. Se um dia existir algum contador, a pessoa pode escondê-lo e ele não castiga, como no Headspace [H6].
- **Semáforo de cores** (verde, amarelo e vermelho) para limite, orçamento ou conta perdida, usado pelo Organizze, pelo Monarch, pelo YNAB e pelo Copilot [O17][MO7][Y11][C3].
- **Três saldos com nomes parecidos,** que pedem artigo de ajuda para entender [O14][MB12].
- **Tela inicial montada pela pessoa,** com blocos que ela liga, desliga e reordena [O9][MB8][MO2]. Os blocos do Resumo (D-022) não se escondem nem mudam de lugar.
- **Conquistas e medalhas.** O Mobills tem, "apenas por diversão" [MB6].
- **Mascote de personalidade forte ou sarcástica,** que briga com o tom calmo [dedução].
- **Tutorial com itens de exemplo dentro dos dados da pessoa,** como o projeto "Meet Things" [T4]. Esbarra na regra "conta nova nunca recebe dados de exemplo"; os exemplos continuam na demonstração.
- **Teste de textos ligado a analytics,** como faz o Duolingo [D6]. O Clarevo não lê analytics, então textos se testam em conversas e sessões de uso com pessoas.
- **Questionário de primeira vez cujas respostas não mudam nada,** ou que leva a uma recomendação errada [H3].

---

## (e) Propostas por tela, para o Enzo escolher

Pela regra da D-139, cada proposta diz o que sai ou se esconde da tela. As sete primeiras foram aprovadas pelo Enzo em 14/12/2026 (D-140); o que entrou no app está marcado em cada uma.

- **A pagar.** Recolher "Pagas" numa linha com a quantidade e o total enquanto houver contas em aberto (princípio 2). No espaço que sobra, separar "Nesta semana" do resto do mês, se o primeiro "Já paguei" continuar acima da barra (9). Sai da tela: a lista das pagas.
  - **Feito (D-140).** "Pagas" começa recolhida numa linha ("Pagas", "1 conta · R$ 2.500,00") quando há conta em aberto no mês; um toque mostra a lista. No mês atual, quando há contas nos próximos 7 dias e depois deles, "A vencer" se divide em "Nos próximos 7 dias" e "Até o fim de outubro". O nome não é "Nesta semana" porque a semana do calendário termina no domingo e a conta de segunda ficaria de fora; com uma só das duas partes, fica a seção única de antes.
- **Formulários de contas a pagar, gastos fixos, metas e aportes.** Levar os campos pouco usados para "Mais detalhes (opcional)" (7). Sai da tela: esses campos. A origem do dinheiro fica à vista.
  - **Feito (D-140).** Em gasto fixo, "Até quando" e "É uma assinatura?" (só "Todo mês"; ao editar, só a assinatura); em conta do ano, "Até quando"; na meta nova, "Tipo de meta" e "Quanto você já tem guardado para isso?" (na edição, só o tipo); no aporte e no resgate, "Observação". O bloco abre sozinho quando já tem algo preenchido ou um erro. A conta a pagar não mudou: só tem campos essenciais.
- **Anotar gasto a partir de uma categoria.** Chegar com a categoria escolhida, vindo de "Para onde foi o dinheiro" ou do orçamento dela (8). Sai: a escolha da categoria. Na tela da categoria, a entrada usa um atalho que já existe ou toma o lugar de outro.
  - **Feito (D-140).** Em Análises, o card da categoria escolhida ganhou "Anotar gasto nesta categoria" (no negócio, "Anotar saída nesta categoria"), que abre Anotar gasto com a categoria marcada; saiu a frase "Do maior para o menor valor.". O orçamento não ganhou o botão: cada linha já abre o formulário do valor, e um botão por categoria encheria a tela.
- **Primeira vez.** Testar com pessoas se o tour de cinco cartões ainda é necessário ao lado do card "Primeiros passos" e trocar parte dele por dicas na hora do caso (5, 6). Sai: parte do tour.
  - **D-140.** O tour já não abre sozinho (princípio 6). Fica o teste com pessoas, em `docs/15`, seção 8.
- **Nota da compra no cartão.** Mostrar só nas primeiras compras (5). Decisão do Enzo, porque hoje ela aparece sempre de propósito. Sai: a nota, depois das primeiras vezes.
  - **Feito (D-140).** A nota e o complemento do aviso depois de salvar seguem a regra das primeiras vezes da D-139 (três aberturas do app em que aparecem, só neste aparelho).
- **Conta vencida.** Avaliar trocar o vermelho por um tom neutro forte, mantendo ícone e palavra (4). Decisão do Enzo. Sai: a única cor de alerta fora de erro e de excluir.
  - **Feito (D-140).** Vencida fica no tom do texto, com o ícone de alerta, a palavra e o prazo em negrito, na lista, no detalhe e no pagamento. "Vence hoje" ganhou um despertador (o relógio já é de "Juros e multas") e "Paga em parte", um visto num círculo tracejado, para cada estado ter o seu ícone até o desenho próprio.
- **Aprender.** Cada tema abre com uma frase e um número; a fonte e o exemplo calculado ficam um toque abaixo, e os termos se explicam por pergunta (10, 12). Sai: o que passar disso na abertura.
- **Diagramação.** Menos blocos em card separado e mais espaço entre eles, fora dos blocos do Resumo (10).
- **Para quem desenhar os ícones:**
  - um desenho por estado de conta, legível em preto e branco, separando "A vencer" de "Vence hoje" e "Paga" de "Paga em parte" (4);
  - os ícones de categoria redesenhados como uma família só.
  - **D-140.** O pedido está na seção (g). Até lá, os ícones da biblioteca fazem o papel.

---

## (f) O que não deu para descobrir

- **Leitura das páginas.** As centrais de ajuda e os blogs dos oito apps ficam fora da rede desta sessão (por exemplo, help.copilot.money, support.ynab.com, help.monarch.com, ajuda.organizze.com.br, mobills.zendesk.com, blog.mobills.com.br, culturedcode.com e blog.duolingo.com). Só developer.apple.com abriu, e as citações vieram dos trechos da busca. Para conferir cada página, esses endereços teriam de entrar na lista de rede do ambiente. Para tirar princípios, não foi preciso.
- **Telas atuais.** As lojas de apps também estão bloqueadas, então não vimos capturas oficiais. Os prints de 3 a 5 apps que o Enzo mandar continuam valendo como referência visual.
- **Sem fonte nenhuma:**
  - os textos reais das telas vazias dos oito apps;
  - as categorias de fábrica do Mobills e do Organizze;
  - os nomes e o número atuais das abas do Organizze, do Mobills, do Copilot e do Monarch;
  - a contagem de toques para anotar;
  - os recursos de acessibilidade do Mobills, do Organizze e do Monarch.
- **Duolingo.** Nenhuma fonte oficial atual confirma que ele ainda deixa fazer a lição antes do cadastro. O número de 20% vem de fala citada de segunda mão.

---

## (g) Pedido para quem desenhar os ícones

Para entregar ao designer de produto que o Enzo vai contratar (D-139). Sem copiar ícone de outro app.

- **Estados de conta, um desenho por estado:** "A vencer", "Vence hoje", "Vencida", "Paga" e "Paga em parte".
  - Legíveis em preto e branco, sem depender da cor (o daltonismo e o modo escuro), no tamanho do app (18 px) e até 16 px.
  - Diferentes dos ícones de categoria, que aparecem nas mesmas listas.
  - "Vencida" sem vermelho e sem susto: mostra que o prazo passou, sem culpa (princípio 12).
  - "Paga em parte" lembra "Paga", mas incompleta.
- **Categorias como uma família só:** as categorias de `packages/core/src/category-look.ts` (as do Pessoal e da Família e as do Negócio), com o mesmo traço e o mesmo peso, sobre os oito tons suaves que já existem.
- **Entrega:** SVG em grade de 24 px, traço de 2 px com pontas arredondadas, uma cor só (o app pinta), com o nome de cada arquivo igual à chave do estado ou da categoria.
- **Fica com o Clarevo:** o logotipo e o símbolo C (`docs/marca/`, não redesenhar).

---

## Fontes

Pesquisa de 11/12/2026. A data de cada página, quando havia, está no texto acima. A numeração segue a das pesquisas, e os códigos que faltam são de fontes consultadas e não citadas aqui.

**Organizze** (código do artigo em `https://ajuda.organizze.com.br/hc/pt-br/articles/`):
- O2 5662695438739
- O9 360036296853
- O10 9996008563987
- O12 360044787873
- O13 7225843037715
- O14 360024039593
- O15 5987519236243
- O16 5884725104531
- O17 360036178614 e 360036177154

**Mobills:**
- MB1 https://mobills.zendesk.com/hc/en-us/articles/360049650153 e 360049489133
- MB4 https://comunidade.mobills.com.br/hc/en-us/articles/115004536893
- MB5 https://mobills.zendesk.com/hc/en-us/articles/360049346954 e 360051656593
- MB6 https://blog.mobills.com.br/introducao-menus-e-ferramentas-do-mobills-ios/
- MB8 https://mobills.zendesk.com/hc/en-us/articles/360051434294
- MB10 https://mobills.zendesk.com/hc/en-us/articles/360051317613
- MB12 https://comunidade.mobills.com.br/hc/pt-br/articles/115004254074
- MB13 https://mobills.zendesk.com/hc/pt-br/articles/17042787020443

**Copilot Money:**
- C1 https://help.copilot.money/en/articles/4038706-creating-manual-transactions
- C2 https://help.copilot.money/en/articles/6045480-dashboard-tab-overview
- C3 https://help.copilot.money/en/articles/10309907-dashboard-line-colors
- C4 https://help.copilot.money/en/articles/11157550-quick-start-guide
- C6 https://help.copilot.money/en/articles/8182433-copilot-intelligence-for-spending
- C7 https://help.copilot.money/en/articles/9778259-recurrings-tab-overview
- C9 https://help.copilot.money/en/articles/11062072-settings-overview
- C10 https://changelog.copilot.money/log/accessible-charting

**YNAB:**
- Y1 https://support.ynab.com/en_us/how-to-add-transactions-in-ynab-HyDwA_byi
- Y2 https://support.ynab.com/en_us/adding-transactions-without-direct-import-B1kBALVaxx
- Y4 https://support.ynab.com/en_us/assigning-your-money-a-guide-SypgkrNJi
- Y7 https://www.ynab.com/whats-new/set-up-ynab-at-your-own-pace
- Y8 https://support.ynab.com/en_us/missing-features-H19srFG_le
- Y9 https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe
- Y11 https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko
- Y12 https://www.ynab.com/blog/a-budget-thats-easy-on-the-eyes
- Y13 https://support.ynab.com/en_us/linked-accounts-in-ynab-B1991f2Cc (artigo exato a confirmar)
- Y15 https://ynab.com/bad-with-money

**Monarch:**
- MO2 https://help.monarch.com/hc/en-us/articles/360058127551-Customizing-Your-Dashboard
- MO7 https://help.monarch.com/hc/en-us/articles/4890751141908-Tracking-Recurring-Expenses-and-Bills
- MO8 https://help.monarch.com/hc/en-us/articles/32125337244052-Using-Flex-Budgeting
- MO9 https://help.monarch.com/hc/en-us/articles/5528707082516-Reviewing-Transactions
- MO10 https://www.monarch.com/blog/review-on-the-go-and-smart-split

**Duolingo:**
- D1 https://taplytics.com/blog/duolingo-ab-test-onboarding e https://goodux.appcues.com/blog/duolingo-user-onboarding
- D3 https://blog.duolingo.com/what-is-implicit-learning/ e https://blog.duolingo.com/duolingo-grammar-skills-improvements-2021/
- D4 https://blog.duolingo.com/core-tabs-redesign/ e https://blog.duolingo.com/new-duolingo-home-screen-design/
- D5 https://blog.duolingo.com/how-duolingo-streak-builds-habit/ e https://blog.duolingo.com/improving-the-streak/
- D6 https://blog.duolingo.com/copy-testing-experiments/

**Things:**
- T1 https://culturedcode.com/things/features/
- T2 https://culturedcode.com/things/support/articles/2803579/ e https://culturedcode.com/things/support/articles/9780167/
- T3 https://culturedcode.com/things/support/articles/4001304/
- T4 https://culturedcode.com/things/support/articles/2803553/
- T5 https://culturedcode.com/things/blog/2017/11/hello-x/

**Headspace:**
- H1 https://developer.apple.com/news/?id=fkfnhq8u (lida na íntegra)
- H2 https://www.itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424
- H3 https://irrationallabs.com/case-studies/headspace-doubled-course-starts/
- H4 https://irrationallabs.com/blog/7-insights-headspace-episode-1-the-irrational-mind/
- H5 https://help.headspace.com/hc/en-us/articles/115008276788-How-can-I-set-up-Reminders
- H6 https://help.headspace.com/hc/en-us/articles/215730567-How-does-the-run-streak-feature-work
