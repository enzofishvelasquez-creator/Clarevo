# Estudo de design de outros apps: princípios para as próximas telas

11/12/2026. Pedido do Enzo, depois do redesenho de Anotar gasto (D-139): estudar de forma autônoma apps conhecidos pelo design, para tirar princípios (quanto texto aparece, a ordem dos campos, como mostram categorias, como explicam só na primeira vez). Palavras do Enzo: "sim, comece pela lista".

Os apps estudados:
- Finanças no Brasil: Mobills e Organizze. O Nubank já tinha sido estudado no PR #75.
- Finanças fora do Brasil: Copilot Money, YNAB e Monarch.
- Fora de finanças: Duolingo, Things e Headspace, escolhidos pelo jeito de ensinar sem encher a tela e pelos formulários curtos.

O estudo é para princípios, não para copiar o visual de ninguém (regra da D-139). Os nomes dos apps aparecem só neste estudo interno, nunca em peça de divulgação.

**Como ler.**
- **De onde veio cada fato.** A pesquisa foi feita em 11/12/2026, por busca na web. A rede desta sessão não abre as centrais de ajuda nem os blogs desses apps, porque os endereços estão fora da lista de acesso do ambiente. Também não abre as lojas de apps. Por isso, quase todos os fatos vieram dos trechos que a busca devolveu de cada página, sem leitura da página inteira, e as frases entre aspas podem não ser literais.
- **Antes de citar em público,** conferir na página.
- **"[dedução]"** marca conclusão nossa, não da fonte.
- **Os colchetes** apontam para as fontes, listadas no fim por app.
- **Datas.** Vários artigos têm de 2 a 7 anos e as telas podem ter mudado; quando a fonte tem data, ela aparece no texto.

---

## (a) Resumo para o Enzo

1. **Quem tem fama de bom design mostra um número por tela, com um nome que já explica.**
   - O Copilot abre com "Free to Spend" e o YNAB com "Ready to Assign".
   - O Mobills e o Organizze mostram até três saldos (atual, previsto, acumulado) e precisam de artigos de ajuda para explicar a diferença.
   - O Clarevo já está do lado certo, com "Diferença do mês" como único destaque.
2. **O que está resolvido sai da tela.** As faixas de aviso do YNAB, do Monarch e do Mobills só aparecem quando há algo a fazer e somem quando acaba.
3. **A ajuda chega na hora do caso, não ao abrir a tela.**
   - O Duolingo mostra a explicação depois de um erro específico, e quem a viu errou menos.
   - O Copilot só liga as sugestões de categoria depois de 30 transações revisadas.
4. **A primeira vez começa fazendo, em passos curtos que se podem pausar.** O Duolingo deixa fazer uma lição antes do cadastro, o YNAB deixa configurar "no próprio ritmo" e o Organizze fala em "4 etapas rapidinhas".
5. **Formulário com o essencial à vista e o resto a um toque.** O Things guarda etiquetas e prazos "num canto até você precisar", e o Mobills põe o que não é obrigatório em "Mais detalhes".
6. **Estado se mostra com forma e palavra, não só com cor.**
   - O próprio YNAB admitiu que vermelho e verde atrapalham quem tem daltonismo.
   - O Copilot criou "cores acessíveis" e sinais de mais e menos.
   - Quase todos os apps de finanças ainda usam semáforo (verde, amarelo, vermelho), que o Clarevo evita de propósito.
7. **Tom sem culpa.** "Skip the shame" (YNAB) e "desmistificar" (Headspace) são o oposto da sequência de dias movida a medo de perder (Duolingo), que fica de fora.
8. **O Clarevo já faz boa parte disso** (seção b). O que falta virou propostas por tela (seção e), para o Enzo escolher. Nada foi mudado no app.

---

## (b) O que o Clarevo já faz e o estudo confirma

| O que o estudo mostra | Onde o Clarevo já faz |
|---|---|
| Um número de destaque com nome próprio [C2][Y4] | "Diferença do mês" no Resumo, com "não é saldo" (D-022, D-139) |
| Bloco vazio some [MB8][MO10] | Em A pagar, seção sem contas não aparece (`a-pagar/index.tsx`, `sections.filter`) |
| Marcar como pago na própria linha [O16] | "Já paguei" na linha da conta a vencer |
| Anotar a próxima sem voltar [O2][MB4] | "Salvar e anotar outro", com o foco no valor (D-139) |
| Datas em palavras do dia a dia [T2] | "Hoje" e "Ontem" no rótulo da data (D-139) |
| Ajuda só nas primeiras vezes [Y8][C6] | `useOnceHint`, três vezes por aparelho (D-139) |
| Categoria com ícone e cor, personalizável [O10][MB10][C4] | Ícone e um de oito tons por categoria, sem vermelho (`category-look.ts`) |
| Progresso sem semáforo [MB13] | Orçamento e metas sem cor de alerta; o vermelho fica só nos botões de excluir |
| Abrir Anotar a partir do contexto [Y1] | "Anotar compra" na tela do cartão já vem com o cartão escolhido (`record-form.tsx`, parâmetro `cartao`) |
| Primeiros passos contados [O12] | Card "Primeiros passos", com quatro passos (D-033) |
| Lembrete ligado pela pessoa [H5] | Lembretes opcionais (D-025) |

---

## (c) Princípios

Cada princípio traz o achado que o sustenta e o que ele quer dizer para o Clarevo.

### 1. Um número por tela, com um nome que explica

- **Achado.** O Copilot põe no alto "Free to Spend" ("$1,380 left") [C2], e o Flex do Monarch resume o mês num número [MO8]. Já o Mobills e o Organizze mostram saldo atual, saldo previsto e saldo acumulado, e a diferença entre eles é explicada em artigos da central de ajuda, não na tela [O14][O15][MB12].
- **Para o Clarevo.** Cada tela nova escolhe um número e o resto vira lista. Nunca criar um segundo "saldo". Sugestões [dedução]:
  - A pagar: "Ainda a pagar neste mês", o mesmo nome do Resumo;
  - Cartões: o total das faturas abertas;
  - Metas: o guardado no mês.

### 2. O que está resolvido sai da tela ou recolhe

- **Achado.**
  - A faixa "Ready to Assign" do YNAB some quando todo o dinheiro tem destino [Y4].
  - A faixa de revisão do Monarch só aparece quando há o que revisar [MO10].
  - O card "Pendências e Alertas" do Mobills só existe quando há pendências [MB8].
  - O Copilot tira da lista o que já foi revisado [C2].
- **Para o Clarevo.** O Clarevo já esconde seção vazia. O passo seguinte é recolher o que já foi feito quando ainda há o que fazer: em A pagar, "Pagas" fechada numa linha com a quantidade e o total, aberta por um toque [dedução]. O mesmo vale para o card "Primeiros passos" (some quando termina) e para avisos (só enquanto houver o que fazer).

### 3. Previsto e realizado em pares de palavras, sempre as mesmas

- **Achado.** O Copilot usa "paid" e "left to pay" [C7], e o Monarch usa "Upcoming" e "Complete" [MO7]. O Organizze chama de "saldo" e "previsão" e precisa de dois artigos para explicar [O14][O15].
- **Para o Clarevo.** Usar o mesmo par em todas as telas: "Pago" ou "Pagas" para o que aconteceu, "Ainda a pagar" ou "A vencer" para o que falta. A pagar, Cartões e Resumo não inventam sinônimos.

### 4. Estado com forma e palavra, nunca só com cor

- **Achado.**
  - O YNAB pinta o disponível de verde, amarelo e vermelho [Y11], mas admitiu num texto da empresa que vermelho e verde atrapalham quem tem daltonismo e que procurava sinais sem cor [Y12]. Para estados, usa desenhos, como um calendário para conta sem dinheiro separado e "Zz" para meta adiada [Y11].
  - O Copilot criou "cores acessíveis" (19/06/2024) e a opção de sinais de mais e menos [C9][C10].
  - O Monarch marca conta perdida com vermelho e um X [MO7], e o Organizze leva o limite a amarelo em 80% e a vermelho em 100% [O17].
- **Para o Clarevo.** O Clarevo já não usa cor de alerta. Para o designer dos ícones: cada estado de conta (a vencer, vencida, paga, valor estimado) precisa de um desenho próprio, que se reconheça em preto e branco, e sempre com a palavra ao lado [dedução].

### 5. A ajuda chega na hora do caso

- **Achado.**
  - As "Smart Tips" do Duolingo aparecem depois de um erro específico, e quem as viu errou menos depois (experimento da própria empresa) [D3].
  - O Copilot só sugere categorias depois de 30 transações revisadas [C6].
  - Na web, o YNAB esconde algumas funções até a configuração acabar [Y8].
- **Para o Clarevo.** Hoje o `useOnceHint` conta aberturas da tela em que a dica aparece. Algumas dicas ficariam melhor presas ao acontecimento [dedução]:
  - a primeira compra no cartão ("não entra em Pago; entra quando a fatura for paga");
  - a primeira conta com valor estimado;
  - o primeiro gasto que chegou pelo WhatsApp ou pelo Telegram.

  Continua a regra: só nas primeiras vezes, contado só no aparelho.

### 6. A primeira vez começa fazendo, curta e pausável

- **Achado.**
  - O Duolingo deixa a pessoa fazer uma lição inteira antes de criar a conta; fontes de terceiros falam em cerca de 20% mais pessoas ativas por dia [D1].
  - O YNAB trocou a configuração de uma vez por uma lista de passos que se pode pausar (cerca de out/2025) [Y7].
  - O Monarch põe o guia num bloco que a pessoa desliga [MO2], e o Organizze promete "4 etapas rapidinhas" e deixa configurar "para depois" [O12][O13].
  - O Headspace começa pequeno ("Take 10") [H4]. Num estudo da Irrational Labs, perguntar antes de recomendar dobrou o início de cursos, de 31% para 63%, sem aumentar os dias de prática [H3]: perguntas ajudam a começar, não a continuar.
- **Para o Clarevo.** Hoje a primeira vez tem duas peças: o tour de cinco cartões (`TOUR_CARDS`) e o card "Primeiros passos". Proposta para avaliar [dedução]: o card de passos já ensina fazendo, então o tour pode encolher ou virar dicas no momento do caso (princípio 5). A decisão pede teste com pessoas, porque o Clarevo não lê analytics.

### 7. Formulário com o essencial à vista e o resto a um toque

- **Achado.**
  - No Things, etiquetas, checklist, data de início e prazo ficam "neatly tucked away in the corner until you need them" [T1].
  - No Mobills, valor, data, categoria e conta são obrigatórios, e o resto (descrição, etiquetas, observação, lembrete, repetição) fica em "Mais detalhes" [MB1].
  - No YNAB, data, memo, foto e repetição são opcionais [Y1].
- **Para o Clarevo.** Anotar gasto já segue isso (D-139). Levar o mesmo a contas a pagar, gastos fixos, metas e aportes: à vista ficam valor, nome, data ou vencimento e categoria; o resto fica em "Mais opções" (observação, conta de origem, lembrete) [dedução]. Escolher o que entra no essencial pelo que a pessoa usa sempre, não pelo que a regra permite.

### 8. Abrir um formulário a partir do contexto já traz o campo escolhido

- **Achado.**
  - No YNAB, segurar o dedo numa categoria abre "Add Transaction" com ela [Y1][Y2].
  - O Copilot já traz a data de hoje e uma categoria padrão [C1].
  - O Mobills tem lançamentos favoritos na tela principal [MB5].
- **Para o Clarevo.** Isso já vale para o cartão: "Anotar compra" na tela do cartão abre o formulário com ele escolhido. Falta a categoria: abrir Anotar gasto a partir de "Para onde foi o dinheiro" ou do orçamento de uma categoria já traria a categoria escolhida [dedução].

### 9. Os próximos em degraus

- **Achado.** O "Upcoming" do Things mostra os próximos sete dias um a um e agrupa o resto por semana ou mês, e "This Evening" fica no fim de "Today", "visível mas fora do caminho" [T3].
- **Para o Clarevo.** Em A pagar, "A vencer" poderia separar "Nesta semana" do resto do mês, e "Próximos meses" já existe [dedução]. O secundário fica no fim, visível e sem destaque.

### 10. Superfície simples e profundidade a um toque

- **Achado.**
  - O Headspace: "There's still simplicity at the surface [...] But there's an incredible depth of content underneath" (Apple, 05/06/2023) [H1].
  - O Duolingo trocou caixas por espaço em branco no redesenho das abas, com a frase-guia "simplicity is good but not at the expense of clarity" [D4].
  - O Things tirou "o máximo de ornamentos possível" (2017) [T5].
- **Para o Clarevo.** Menos cartões com borda e mais espaço entre os blocos. Em Aprender, cada tema abre com uma frase e um número, e a fonte e o exemplo calculado ficam um toque abaixo [dedução].

### 11. Conferir de leve, só o que não passou pelo formulário

- **Achado.**
  - A fila "To Review" do Copilot é de transações importadas [C2].
  - O YNAB junta e aprova sozinho a importada que a pessoa já tinha anotado [Y13].
  - O Monarch deixa adiar com "Skip for now" [MO9].
  - Para conferir uma conta, o YNAB faz uma pergunta de sim ou não [Y14].
- **Para o Clarevo.** Quem anota à mão não precisa de fila de revisão, porque seria trabalho repetido [dedução]. Se um dia houver conferência, ela vale só para o que entrou sem formulário (importação de extrato, WhatsApp, Telegram) e sempre com "deixar para depois". A pergunta de sim ou não já existe no "Conferi este mês" (D-060).

### 12. Vocabulário curto, sem culpa, com termos explicados por uma pergunta

- **Achado.**
  - O YNAB escreve "Skip the shame, no one is born knowing how to handle money. It's a muscle you can build." [Y15] e explica cada termo do método com "What's it for?" [Y9].
  - O Headspace fala em "demystification" e passou a ilustrar estresse e tristeza, não só alegria (abr/2024) [H1][H2].
- **Para o Clarevo.** O formato de pergunta já existe ("O que é previsto e realizado?", em A pagar) e pode ser o padrão das explicações. Um mês apertado é tratado sem drama, no texto e no tom das cores.

---

## (d) O que não aproveitar

- **Sequência de dias movida a medo de perder.** O próprio Duolingo diz que usa "loss aversion" [D5]. Também ficam de fora a contagem que volta a zero, a notificação com culpa (até em tom de humor), o ranking e a comparação com amigos. Se algum contador existir um dia, a pessoa pode escondê-lo e ele não castiga, como no Headspace [H6].
- **Semáforo de cores** (verde, amarelo, vermelho) para limite, orçamento ou conta perdida, usado pelo Organizze, pelo Monarch, pelo YNAB e pelo Copilot [O17][MO7][Y11][C3].
- **Três saldos com nomes parecidos** que pedem artigo de ajuda [O14][MB12].
- **Tela inicial montada pela pessoa,** com blocos que se reordenam [O9][MB8][MO2]. Isso quebraria a estrutura do Resumo (D-022); no máximo, esconder um bloco opcional [dedução].
- **Conquistas e medalhas** (o Mobills tem, "apenas por diversão") [MB6].
- **Mascote com personalidade forte ou sarcástica,** que briga com o tom calmo [dedução].
- **Tutorial com itens de exemplo dentro dos dados da pessoa,** como o projeto "Meet Things" [T4]. Isso esbarra na regra "conta nova nunca recebe dados de exemplo"; a demonstração continua sendo o lugar dos exemplos.
- **Teste de textos ligado a analytics** (Duolingo) [D6]. O Clarevo não lê analytics, então textos se testam em conversa e sessões de uso com pessoas.
- **Questionário de primeira vez cujas respostas não mudam nada,** ou que leva a recomendação errada [H3].

---

## (e) Propostas por tela, para o Enzo escolher

Nada disso foi feito. Cada item segue a regra da D-139 (cada recurso novo tira ou esconde algo) e precisa da aprovação do Enzo.

- **A pagar:**
  - "Pagas" recolhida numa linha com a quantidade e o total enquanto houver contas em aberto (princípio 2);
  - "Nesta semana" separado do resto do mês (9);
  - o número de destaque "Ainda a pagar neste mês" (1).
- **Cartões:**
  - um número de destaque, o total das faturas abertas (1);
  - a dica "não entra em Pago" na primeira compra, não ao abrir a tela (5).
- **Metas:** o progresso no tom da meta, com o número em texto ("faltam R$ 1.200"), e o guardado no mês como destaque (1, 4).
- **Formulários** de contas a pagar, gastos fixos, metas e aportes: o essencial à vista e o resto em "Mais opções" (7).
- **Anotar gasto:** abrir com a categoria escolhida a partir de "Para onde foi o dinheiro" e do orçamento da categoria (8).
- **Primeira vez:** avaliar com pessoas se o tour de cinco cartões ainda é necessário ao lado do card "Primeiros passos" e trocar parte dele por dicas no momento do caso (5, 6).
- **Aprender:** cada tema abre com uma frase e um número, e a fonte e o exemplo ficam um toque abaixo; os termos são explicados por pergunta (10, 12).
- **Para o designer dos ícones:**
  - um desenho por estado de conta, legível em preto e branco (4);
  - os 15 ícones de categoria redesenhados como uma família só;
  - menos bordas e mais espaço (10).

---

## (f) O que não deu para descobrir

- **Leitura das páginas.** As centrais de ajuda e os blogs dos oito apps ficam fora da rede desta sessão: help.copilot.money, support.ynab.com, help.monarch.com, ajuda.organizze.com.br, mobills.zendesk.com, blog.mobills.com.br, culturedcode.com e blog.duolingo.com, entre outros. Só developer.apple.com abriu. As frases marcadas como citação vieram dos trechos da busca. Para conferir na página, esses endereços precisariam entrar na lista de rede do ambiente; para tirar princípios, não foi preciso.
- **Telas atuais.** As lojas de apps também estão bloqueadas, então não vimos capturas oficiais. Os prints de 3 a 5 apps que o Enzo mandar continuam valendo como referência visual.
- **Itens sem fonte nenhuma:**
  - os textos reais das telas vazias dos oito apps;
  - as categorias de fábrica do Mobills e do Organizze;
  - os nomes e o número atuais das abas do Organizze, do Mobills, do Copilot e do Monarch;
  - a contagem de toques para anotar;
  - os recursos de acessibilidade do Mobills, do Organizze e do Monarch.
- **Duolingo.** Nenhuma fonte oficial atual confirma que ele ainda deixa fazer a lição antes do cadastro. O número de 20% vem de fala citada de segunda mão.

---

## Fontes

Pesquisa de 11/12/2026. A data de cada página, quando havia, está no texto acima.

**Organizze** (código do artigo em `https://ajuda.organizze.com.br/hc/pt-br/articles/`):
- O1 6492204625427
- O2 5662695438739
- O3 360044889813
- O4 360035805714
- O5 6106193353235
- O6 360036296013
- O7 360035804574
- O8 6106498502419
- O9 360036296853
- O10 9996008563987
- O11 6669202671507
- O12 360044787873
- O13 7225843037715
- O14 360024039593
- O15 5987519236243
- O16 5884725104531
- O17 360036178614 e 360036177154
- O18 360036298073
- O21 6372541690003
- O22 6372695337363

Fora da central de ajuda:
- O19 https://www.organizze.com.br/
- O20 https://www.idinheiro.com.br/financaspessoais/organizze-app/

**Mobills:**
- MB1 https://mobills.zendesk.com/hc/en-us/articles/360049650153 e 360049489133
- MB2 https://www.mobills.com.br/blog/mobills/como-utilizar-o-mobills/
- MB3 https://canaltech.com.br/apps/o-que-e-mobills-como-usar/
- MB4 https://comunidade.mobills.com.br/hc/en-us/articles/115004536893
- MB5 https://mobills.zendesk.com/hc/en-us/articles/360049346954 e 360051656593
- MB6 https://blog.mobills.com.br/introducao-menus-e-ferramentas-do-mobills-ios/
- MB8 https://mobills.zendesk.com/hc/en-us/articles/360051434294
- MB9 https://blog.mobills.com.br/primeiros-passos-como-utilizar-o-mobills-no-android/
- MB10 https://mobills.zendesk.com/hc/en-us/articles/360051317613
- MB11 https://mobills.zendesk.com/hc/en-us/articles/360051318853
- MB12 https://comunidade.mobills.com.br/hc/pt-br/articles/115004254074
- MB13 https://mobills.zendesk.com/hc/pt-br/articles/17042787020443
- MB14 https://mobills.zendesk.com/hc/en-us/articles/360052358273 e 360051910393

**Copilot Money:**
- C1 https://help.copilot.money/en/articles/4038706-creating-manual-transactions
- C2 https://help.copilot.money/en/articles/6045480-dashboard-tab-overview
- C3 https://help.copilot.money/en/articles/10309907-dashboard-line-colors
- C4 https://help.copilot.money/en/articles/11157550-quick-start-guide
- C5 https://help.copilot.money/en/articles/10269668-genmojis-in-copilot
- C6 https://help.copilot.money/en/articles/8182433-copilot-intelligence-for-spending
- C7 https://help.copilot.money/en/articles/9778259-recurrings-tab-overview
- C8 https://help.copilot.money/en/articles/9834380-transaction-dot-color-guide
- C9 https://help.copilot.money/en/articles/11062072-settings-overview
- C10 https://changelog.copilot.money/log/accessible-charting
- C11 https://developer.apple.com/articles/copilot-money/
- C12 https://changelog.copilot.money/log/liquid-glass

**YNAB:**
- Y1 https://support.ynab.com/en_us/how-to-add-transactions-in-ynab-HyDwA_byi
- Y2 https://support.ynab.com/en_us/adding-transactions-without-direct-import-B1kBALVaxx
- Y3 https://www.ynab.com/whats-new/the-great-ynab-remodel
- Y4 https://support.ynab.com/en_us/assigning-your-money-a-guide-SypgkrNJi
- Y5 https://support.ynab.com/en_us/spotlight-BkdHBZUokg
- Y6 https://support.ynab.com/en_us/how-to-use-emoji-in-your-plan-SJTNIyQAc
- Y7 https://www.ynab.com/whats-new/set-up-ynab-at-your-own-pace
- Y8 https://support.ynab.com/en_us/missing-features-H19srFG_le
- Y9 https://support.ynab.com/en_us/getting-started-ynab-basics-and-key-terms-BJCaIHaTZe
- Y10 https://support.ynab.com/en_us/underfunded-a-guide-BJwPhQO09
- Y11 https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko
- Y12 https://www.ynab.com/blog/a-budget-thats-easy-on-the-eyes
- Y13 https://support.ynab.com/en_us/linked-accounts-in-ynab-B1991f2Cc (artigo exato a confirmar)
- Y14 https://support.ynab.com/en_us/reconciling-accounts-a-guide-BJFE3fHys
- Y15 https://ynab.com/bad-with-money
- Y16 https://www.ynab.com/accessibility

**Monarch:**
- MO1 https://help.monarch.com/hc/en-us/articles/360058441811-Creating-Manual-Transactions
- MO2 https://help.monarch.com/hc/en-us/articles/360058127551-Customizing-Your-Dashboard
- MO3 https://www.engadget.com/apps/best-budgeting-apps-120036303.html
- MO5 https://help.monarch.com/hc/en-us/articles/360048883771-Creating-Custom-Categories-and-Groups
- MO6 https://help.monarch.com/hc/en-us/articles/360048393272-Getting-Started-with-Monarch
- MO7 https://help.monarch.com/hc/en-us/articles/4890751141908-Tracking-Recurring-Expenses-and-Bills
- MO8 https://help.monarch.com/hc/en-us/articles/32125337244052-Using-Flex-Budgeting
- MO9 https://help.monarch.com/hc/en-us/articles/5528707082516-Reviewing-Transactions
- MO10 https://www.monarch.com/blog/review-on-the-go-and-smart-split
- MO13 https://www.monarch.com/blog/monarch-brand-refresh

**Duolingo:**
- D1 https://taplytics.com/blog/duolingo-ab-test-onboarding e https://goodux.appcues.com/blog/duolingo-user-onboarding
- D3 https://blog.duolingo.com/what-is-implicit-learning/ e https://blog.duolingo.com/duolingo-grammar-skills-improvements-2021/
- D4 https://blog.duolingo.com/core-tabs-redesign/ e https://blog.duolingo.com/new-duolingo-home-screen-design/
- D5 https://blog.duolingo.com/how-duolingo-streak-builds-habit/ e https://blog.duolingo.com/improving-the-streak/
- D6 https://blog.duolingo.com/copy-testing-experiments/
- D7 https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/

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
