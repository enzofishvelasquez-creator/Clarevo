# Investimentos (D-093)

Decisão de 11/11/2026 (D-093, item 2). Pedido do Enzo: "Encontrar soluções para investidores. Pessoas que investem, e que querem controlar,
investimentos, ganhos, rentabilidades, aportes. E etc. Como podemos fazer isso?". Respostas dele nas perguntas do mesmo dia: acompanhamento
**manual + CDI e IPCA**, numa **aba nova**, **antes do lançamento**, **só no Pessoal**.

## 1. O que é

A aba **Investir** (a quarta da barra, entre Metas e Aprender; o título da tela é "Investimentos") acompanha o que a pessoa **já investe**.
Ela registra o que colocou (aporte), o que tirou (resgate), o rendimento que recebeu na conta e o valor que aparece no extrato. A Clarevo
calcula o aportado, o valor de hoje, o ganho ou a perda, a rentabilidade de cada mês e compara com o CDI e o IPCA do mesmo período.

Fica de fora, de propósito:

- **Recomendação de investimento** e qualquer nome de produto, banco ou corretora (regra de textos de sempre). A tela diz: "Não é
  recomendação de investimento, e o que rendeu no passado não garante o futuro" e "A Clarevo não guarda, não movimenta nem indica
  investimentos".
- **Cotação automática** de ações, fundos ou títulos e **conexão com corretora** (exigiria fonte paga ou Open Finance, `docs/11`).
- **Cálculo de imposto** (come-cotas, IR na fonte, isenções). O valor é o do extrato, já com o que o banco descontou. *(Atualização: desde a D-099, o app mostra o IR e o IOF estimados, sempre como estimativa, e desde a D-135 pode mostrar o total pelo líquido estimado; seções 7 e 13.)*
- **Família**: investimentos não vão para a Família (escolha do Enzo). Mesmo com a Família escolhida no seletor, a aba mostra o Pessoal.
- **Exportar meus dados**: hoje a exportação leva lançamentos e compras no cartão, sem metas nem investimentos. Se entrar, entra junto *(Atualização: a exportação de investimentos em CSV e PDF entrou na D-099.)*
  com as metas, depois do lançamento.

## 2. As telas

| Tela | Endereço | O que tem |
| --- | --- | --- |
| Investimentos (aba) | `/investimentos` | Card azul "Seus investimentos hoje" (total, aportado, resgatado e rendimentos quando houver, ganho, rentabilidade com CDI e IPCA), a lista "Seus investimentos", "Encerrados", "Novo investimento" e os avisos (não é recomendação, não entra em Pago nem em Recebido, ninguém da Família nem a empresa vê) |
| Novo investimento | `/investimento/novo` | Nome (até 40 caracteres), tipo (renda fixa, títulos públicos, ações, fundos, previdência, criptoativos, outro), quanto aplicou até hoje (obrigatório), quanto vale hoje (opcional) e desde quando (opcional, hoje sem ela) |
| Detalhe | `/investimento/<id>` | Valor, totais, última atualização, rentabilidade, "Atualizar valor", "Registrar aporte", "Registrar resgate", "Registrar rendimento recebido", o valor no fim de cada mês (até 12), o histórico, editar, encerrar ou reabrir e excluir |
| Editar | `/investimento/<id>/editar` | Só nome e tipo; os valores mudam pelos movimentos |
| Movimento | `/investimento/<id>/movimento?tipo=aporte\|resgate\|rendimento\|valor` ou `?movimento=<id>` | Valor, data (hoje preenchida, sem data futura) e observação (até 80 caracteres); alterar e excluir um movimento |
| Desempenho (D-103) | `/investimento/desempenho` | Cada investimento comparado no próprio período com o CDI, o IPCA e a poupança, em três períodos fixos (seção 11) |
| Lembrete (D-104) | `/investimento/lembrete` | O fato do lembrete, "Lembrar de novo em 3 dias", "Pausar este lembrete por 30 dias" e "Retomar este lembrete" (seção 12) |

Formulários sem a barra inferior; a aba e o detalhe com a barra (regra de navegação de `docs/10`). O selo do contexto fica fixo em
"Pessoal" em todas as telas de investimento. Capturas: `docs/telas/540_investimentos.png`, `541_investimento_detalhe.png` e
`542_novo_investimento.png`; o manual do app tem a entrada "Investimentos".

## 3. As regras

### 3.1 O valor de cada dia

- **Aporte** soma ao valor e ao aportado. **Resgate** tira do valor e soma ao resgatado. **Rendimento recebido** é o que caiu na conta da
  pessoa (juros, dividendos): não muda o valor do investimento, só conta no ganho.
- **Atualizar valor** grava o valor total do extrato numa data. No mesmo dia, os aportes e resgates entram primeiro e a atualização fecha o
  dia: ela já inclui os movimentos daquele dia.
- Sem atualização num dia, o valor é o do dia anterior mais aportes menos resgates. Antes da primeira atualização, o valor é o custo
  (o aportado menos o resgatado), e a tela pede para atualizar.
- **I1. O valor ao fim de cada dia nunca fica negativo.** Um resgate maior que o valor, ou excluir um aporte que cobre um resgate, é
  recusado antes de enviar, com o dia: "Com este movimento, o investimento ficaria com valor negativo em 07/10/2026. Confira o valor e a
  data." O banco confere de novo (`valor_insuficiente`, com `dia=AAAA-MM-DD`).
- **Ganho** = valor de hoje + resgatado + rendimentos recebidos − aportado.

### 3.2 Rentabilidade

- **Por mês, pelo método de Dietz modificado**: (valor no fim − valor no início − entradas + saídas + rendimentos) ÷ (valor no início +
  entradas e saídas ponderadas pelos dias que faltam até o fim do período). O período é o mês, ou do dia 1 até hoje no mês em andamento.
  Os aportes e resgates contam no fim do dia em que aconteceram.
- **O mês só tem taxa com o valor conhecido nas duas pontas** (revisão independente de 11/11/2026): no começo, o investimento teve uma
  atualização de valor no mês anterior (ou começou no próprio mês); no fim, teve uma atualização no mês. Sem isso, o mês fica "sem taxa"
  (antes, o ganho de meses sem atualização caía todo num mês só e dava taxas absurdas).
- **Investimento que começa no mês** entra como um aporte: com "Quanto vale hoje" no cadastro, entra no fim daquele dia pelo valor
  informado, então o ganho de antes do cadastro aparece no "Ganho", mas não como rendimento do mês; sem o valor, os aportes do primeiro dia
  contam desde o começo do dia.
- **Sem taxa** também quando a base é zero ou negativa, quando nenhum dia passou e quando a conta daria −100% ou menos.
- **No mesmo dia**, duas atualizações de valor: vale a última criada, como no banco.
- **A carteira** soma o valor de cada investimento ativo e usa o mesmo cálculo: um investimento sem atualização no mês deixa a carteira sem
  taxa naquele mês. No mês de hoje, o card azul diz quem falta atualizar, no lugar do aviso geral (pedido do Enzo, 11/11/2026, depois do
  teste na web): "Para ter a taxa deste mês, falta atualizar o valor de Ações." e, para quem começou antes e não tem valor no mês
  passado, "Falta o valor de outubro para Previdência: em "Atualizar valor", use a data 31/10/2026." (o último dia do mês passado, que
  nunca fica antes do primeiro aporte; até três nomes, depois "e mais N"; `investmentsMissingValue`). Só cita quando atualizar dá a taxa
  hoje: se tudo começou hoje (base zero), fica o aviso geral (revisão independente de 11/11/2026).
- **Na tela**: "Neste mês, até hoje", e a comparação com os **meses fechados seguidos mais recentes com taxa, até 12** ("Nos 4 meses
  fechados, de junho a setembro de 2026: +3,54%"), com o CDI e o IPCA **dos mesmos meses**, acumulados (produto de 1 + taxa de cada mês).
  Mês sem índice publicado: "CDI: sem dados para todos os meses".
- **Encerrados** saem do total e da rentabilidade da carteira; o detalhe continua mostrando o que aconteceu.

### 3.3 CDI e IPCA

- Fonte: **Banco Central do Brasil**, Sistema Gerenciador de Séries Temporais, dados públicos e gratuitos. Série **4391** (CDI acumulado no
  mês, % ao mês) e série **433** (IPCA, variação mensal, %). A tela diz a fonte e a data da consulta.
- Quem busca é a função do servidor **`indices`** (`packages/core/src/indices/servidor.ts`, gerada em `supabase/functions/indices/index.ts`
  por `npm run indices`): recebe só o mês de partida (`{"desde": "AAAA-MM"}`), nunca dado de ninguém; guarda a resposta por 6 horas; só
  responde ao endereço do app (`CLAREVO_APP_URL`, padrão `https://app.clarevo.app.br`) e ao app em desenvolvimento no próprio computador;
  e só para quem está no app (confere a sessão no Supabase Auth: sem sessão, `401 {"erro": "nao_autenticado"}`).
  Cada série é buscada à parte: o IPCA do mês ainda não publicado não leva o CDI junto (e uma resposta com uma série faltando não fica
  guardada). Se o Banco Central não responder para nenhuma das duas: `502 {"erro": "indices_indisponiveis"}`, e a tela diz "Não foi possível buscar o CDI e o IPCA agora. A
  sua rentabilidade continua aqui." O app nunca inventa índice.
- **Na demonstração**, os índices são de exemplo (CDI 0,90% e IPCA 0,35% ao mês), e a tela diz isso.

### 3.4 Limites e exclusão

- **I2.** Só no Pessoal (`contexto_invalido` na Família) e até **50 investimentos ativos** (`limite_de_investimentos`).
- **I3.** Encerrado não recebe, não altera nem exclui movimento: reabrir primeiro (`investimento_encerrado`).
- **I4.** Só as sete funções gravam (`create_investment`, `update_investment`, `set_investment_status`, `delete_investment`,
  `add_investment_movement`, `update_investment_movement`, `delete_investment_movement`); **excluir apaga de vez**, o investimento com os
  movimentos.
- **I5.** Toda escrita grava a operação (`record_operations`) e conta como anotação (vale para "Seus últimos meses").
- **I6.** Excluir a conta e encerrar a Família apagam tudo (chaves estrangeiras em cascata a partir de `financial_contexts`). A tela de
  excluir a conta cita os investimentos.
- Valor do movimento até R$ 9.999.999,99, como os registros; a atualização de valor pode ser R$ 0,00.

## 4. Onde está

| Parte | Arquivo |
| --- | --- |
| Regras, cálculo e textos | `packages/core/src/investments.ts` |
| Função dos índices | `packages/core/src/indices/servidor.ts` → `supabase/functions/indices/index.ts` |
| Banco | `supabase/migrations/20261111000002_investimentos.sql` (migração 0032), testes em `supabase/tests/99zzzzzzzzzzz_investimentos.sql` |
| Repositório | `packages/core/src/repository.ts` (contrato), `memory-repository.ts` (demonstração e testes), `apps/app/src/lib/supabase-repository.ts` |
| Telas | `apps/app/src/app/(tabs)/investimentos.tsx`, `apps/app/src/app/investimento/`, `apps/app/src/components/investment-form.tsx` e `investment-parts.tsx` |
| Testes | `packages/core/test/investments.test.ts`, `indices-servidor.test.ts`, bloco "D-093 Investimentos" de `scripts/e2e-web.js` |
| Demonstração | `packages/core/src/demo.ts`: "Aplicação do banco" e "Previdência", fictícios |

## 5. Privacidade

- Os investimentos ficam no Supabase do Pessoal, com a mesma proteção de tudo (RLS: só quem lê o contexto lê). **Ninguém da Família nem a
  empresa que oferece o benefício vê.**
- A função `indices` não recebe nem guarda dado pessoal: só o mês de partida, e devolve dados públicos.
- Nada de investimento vai para relatório da empresa, lembrete, Telegram ou WhatsApp.
- **Para o advogado (pergunta 49 de `docs/legal/resumo-para-advogado.md`):** a política de privacidade passa a citar "investimentos que você registra (nome que você escolhe,
  tipo, aportes, resgates, rendimentos e valores)" entre os dados financeiros anotados, com a mesma base legal dos registros, e a
  consulta ao Banco Central sem dado pessoal. Confirmar se o aviso "não é recomendação de investimento" basta para não caracterizar
  consultoria (CVM, Resolução 19/2021), já que o app não indica produto nenhum.

## 6. Passos do Enzo (Supabase)

Em `docs/05_SUPABASE.md`, passos 12v, 12w e 12x, e as conferências 21s e 21t:

1. SQL Editor: rodar a migração 0031 (`20261111000001_metas_ordem.sql`, prioridade das metas) e depois a 0032
   (`20261111000002_investimentos.sql`), cada uma numa consulta nova, e recarregar o esquema.
2. Edge Functions: criar a função `indices` pelo editor, colar `supabase/functions/indices/index.ts` e publicar com **"Verify JWT with legacy secret"
   desligado**, como as outras funções: só quem está no app consulta, porque a função confere a sessão da pessoa no Supabase Auth (a
   verificação do painel só aceita o segredo antigo e recusaria as sessões assinadas com as chaves novas). Não há segredo: o Banco Central
   é público. Feito em 11/11/2026: a versão que confere a sessão, com a verificação do painel desligada (aba Settings da função).
3. Aplicar antes de publicar o app novo: a aba nova lê `investment_items` e chama as funções novas.
4. Ficha ampliada (D-099): rodar a migração 0035 (`20261113000001_investimentos_ficha.sql`) e recarregar o esquema; publicar de novo a função
   `indices` (agora busca também a Selic do mês, série 4390, e a poupança, série 195), com a verificação de JWT continuando desligada. Aplicar
   antes do merge: o app novo envia a ficha nas funções novas e lê as colunas novas.
5. Plano de aportes e investimento ligado à meta (D-099, P2): rodar a migração 0036 (`20261114000001_investimentos_plano_meta.sql`) e
   recarregar o esquema (passo 12ab e conferência 21x). A função `indices` não muda. Aplicar antes do merge: o app novo lê `investment_plans`
   e a coluna `goal_id` da visão (sem a migração, o app segue funcionando sem o plano, e a meta escolhida no formulário é ignorada pelo banco).
6. Preço público, cota dos fundos e meta que lê os investimentos (D-099, P3): rodar a migração 0037 (`20261114000002_investimentos_precos.sql`)
   e recarregar o esquema (passo 12ac e conferência 21y); criar e publicar a função `precos` (passo 12ad), com a verificação de JWT desligada,
   como a `indices`. Aplicar antes do merge.
7. Taxa com data de fim e descrição (D-104): rodar a migração 0039 (`20261117000001_investimentos_taxa_descricao.sql`), recarregar o
   esquema e conferir (passo 12af e conferência 21aa), junto com a 0040 e a 0041 da mesma rodada e **antes do merge** (o app novo é
   publicado pelo ar a cada merge, D-100). As funções `indices` e `precos` não mudam.

## 7. Ficha ampliada (D-099, 13/11/2026)

Estudo e decisões em `docs/49_ESTUDO_INVESTIMENTOS.md`; regras no núcleo e repetidas no banco.

- **Campos (todos opcionais):** tipo exato dentro do tipo (os títulos públicos com os nomes oficiais do Tesouro Nacional), onde está (texto da
  pessoa, até 40 caracteres), como rende (% do CDI, Selic mais taxa, IPCA mais taxa, prefixado, regra da poupança ou variável), a taxa (em centésimos
  de ponto: 11000 é 110% do CDI, 650 é 6,5% ao ano), o vencimento e quando pode resgatar (qualquer dia, alguns dias depois do pedido, a partir de uma
  data, só no vencimento). Editar grava a ficha inteira; sem ela (versão antiga do app), a ficha fica como está, e só o tipo exato sai se o tipo mudou.
  No rendimento recebido, o tipo (juros ou cupom, dividendos, JCP, rendimento de FII, outro); ao alterar sem ele, o tipo fica como está.
- **O que a ficha deduz** (`investment-details.ts`): a regra de imposto (isento, tabela regressiva, come-cotas, sobre a venda, previdência,
  criptoativos) e a garantia (FGC para poupança, CDB, LC, LCI, LCA e LCD; Tesouro Nacional para os títulos públicos; nenhuma das duas para o resto).
  A tela sempre diz "Confira no seu extrato ou no contrato".
- **Imposto estimado** (`investment-tax.ts`): na tabela regressiva, cada aporte é um lote com a própria data; um resgate tira dos mais antigos, na
  proporção entre o aplicado e o valor do dia; o rendimento de hoje se divide entre os lotes pelo aplicado vezes os dias; IOF antes do imposto nos
  primeiros 30 dias. As outras regras têm só a explicação. Regras e fontes num lugar só, com revisão a cada 6 meses.
- **Valor pela taxa contratada** (`investment-insights.ts`): parte do último valor do extrato (ou dos aportes); aportes depois entram, resgates e
  rendimentos pagos saem; a taxa diária de cada mês sai do índice acumulado no mês e dos dias úteis do mercado (feriados nacionais mais Carnaval,
  Sexta-feira Santa e Corpus Christi); mês sem índice publicado repete o último. Valor "na curva", bruto. Só é gravado com "Usar este valor".
- **Na aba:** próximos vencimentos (12 meses, e os vencidos que ainda têm valor), como está dividido (seis jeitos, barras na mesma cor, sem faixa
  recomendada), soma do FGC por instituição (a grafia não importa: sem acento, sem caixa), rendimentos recebidos no ano, ganho real e poupança no
  mesmo período no bloco azul.
- **Telas novas:** `/investimento/declaracao` (resumo para conferir com os informes) e `/investimento/comparar` (até quatro opções, taxas digitadas).
- **Lembretes** (aparelho): "Vencimentos dos investimentos" (7 dias antes e no dia do vencimento, e do fim da carência com texto próprio) e
  "Atualizar os investimentos" (dia 1, se algum está sem valor desde o último dia do mês passado).
- **Itens P2 feitos em 13/11/2026 (depois do merge do PR #34):** "Evolução da carteira" (o valor no fim de cada um dos últimos 6 meses e o
  aportado acumulado, `portfolioEvolution`); "Datas do ano para quem investe" (come-cotas só com fundo que tem, informes de rendimentos,
  declaração e o 31/12, `fiscalCalendar`; e a regra do DARF para quem tem ações); o aviso neutro de taxa fora do comum na ficha (200% do CDI,
  ou o dobro do CDI dos últimos 12 meses no prefixado, no IPCA mais taxa e na Selic mais taxa, `unusualRate`, com o tema de golpes); e os
  investimentos na exportação (terceiro CSV com um movimento por linha e a seção "Investimentos" no PDF). Sem mudança no banco.
- **Revisão independente (13/11/2026):** a ordem do mesmo dia no imposto estimado, o nome da instituição na linha do FGC acima do limite,
  o total escondido com "Ocultar valores", o tipo do rendimento que não é escolhido sozinho, o texto da carência nos lembretes e a ficha mantida
  quando uma versão antiga do app edita sem ela. Corrigidos, com testes.

## 8. Plano de aportes e investimento ligado à meta (D-099, P2, 14/11/2026)

Itens 12 e 13 (fase 1) de `docs/49_ESTUDO_INVESTIMENTOS.md`. Regras em `packages/core/src/investment-plan.ts` e na migração 0036.

- **Plano de aportes (item 12):** um valor por mês, opcional, só no Pessoal (`investment_plans`, uma linha por contexto; `set_investment_plan`,
  sem valor a linha sai; operações `definir_plano_investimentos` e `excluir_plano_investimentos`, que contam como anotação). É intenção, não
  cobrança (D-027): o card na aba diz "Aportado em novembro: R$ 300,00. Seu plano: R$ 500,00.", sem cor, sem sequência de dias, sem comparação e
  sem dizer onde aplicar; acima do plano, o mesmo tom. Conta como aportado do mês todo aporte registrado nos investimentos do Pessoal com data no
  mês (o aporte inicial de quem cria um investimento com data no mês conta também). Sem plano, o convite fica nos atalhos da aba. A tela
  `/investimento/plano` tem o valor, "Tirar plano" e os aportes dos últimos seis meses. Lembrete opcional "Aportar nos investimentos", no mesmo
  dia escolhido do lembrete das metas, só com plano e só se o mês ainda não tem aporte nos investimentos.
- **Investimento ligado à meta (item 13, fase 1):** no formulário, "Para que é este dinheiro? (opcional)", com "Sem meta" e as metas do Pessoal
  que não estão arquivadas (a reserva primeiro). A ligação viaja na ficha (`goal_id` no `p_details`); sem a ficha (versão antiga do app), fica
  se a meta continuar valendo. A chave (`goal_id`, `context_id`) aponta para a meta do mesmo contexto; meta excluída de vez tira a ligação (o
  guarda dos investimentos aceita só essa mudança sem versão nova); meta com marca de excluída aparece como nenhuma na visão. Na ficha, a linha
  "Para" com o caminho até a meta; na meta e na reserva, "Investimentos ligados", com o valor de hoje dos ativos ligados e, na reserva, quanto
  tem resgate em até 1 dia pela ficha. Só informação: a meta continua com o valor que a pessoa registrou nela, e a tela diz de onde vem cada
  número. Fase 2 (a meta ler o valor do investimento) fica para depois: muda as regras das metas.
- **Demonstração:** plano de R$ 600,00 por mês e a aplicação ligada à reserva.

## 9. Preço público dos títulos e cota dos fundos (D-099, itens 19 e 20, 14/11/2026)

Regras em `packages/core/src/investment-prices.ts`; função do servidor `precos` (`packages/core/src/precos/servidor.ts`, gerada em
`supabase/functions/precos/index.ts`); migração 0037.

- **Na ficha (opcionais):** a quantidade de títulos (títulos públicos) ou de cotas (fundos), em milionésimos, até 6 casas depois da vírgula;
  e o CNPJ do fundo (numérico ou alfanumérico, com os dígitos verificadores conferidos no app e no banco). Sem a chave na ficha (versão
  anterior do app), ficam como estavam.
- **Títulos públicos:** "Taxas dos Títulos Ofertados pelo Tesouro Direto", do Tesouro Transparente (dados abertos, licença ODbL), um CSV
  diário com o dia mais recente no topo: a função lê só até o fim desse dia. Vale o PU de venda da manhã (o preço de resgate antecipado) do
  título com o mesmo nome e o mesmo vencimento da ficha. Título fora da oferta do dia e o Tesouro Reserva não têm preço nesse arquivo: a tela
  diz isso e pede o extrato.
- **Fundos:** "Informe Diário" da CVM (dados abertos, licença ODbL), um zip por mês com a cota de cada dia útil (de 4 a 11 MB). A função lê
  por inteiro só as linhas dos CNPJs pedidos (o mês cheio leva cerca de 0,2 s de processamento, dentro do limite das funções do Supabase).
  Vale a cota mais recente da classe do CNPJ. O mês anterior só é lido quando o arquivo do mês ainda não existe ou nos 10 primeiros dias do
  mês (a cota sai com alguns dias de atraso); com o arquivo do mês fora do ar, nada do anterior (a cota velha pareceria a de agora): o app
  diz que não conseguiu buscar. Fonte fora do ar não é consultada de novo por 5 minutos. CNPJ com mais de uma subclasse fica sem cota
  (cada subclasse tem a sua).
- **Valor:** quantidade × preço (ou cota), em centavos, arredondado (conta exata). O card "Valor pelo preço publicado" ou "Valor pela cota do
  fundo" mostra a conta, a data, a fonte e "O valor do seu extrato é o que vale"; o valor só é gravado com "Usar este valor" (uma
  atualização com a data de hoje). Sem o que falta na ficha, o card diz o que falta.
- **Privacidade:** a função recebe só os CNPJs dos fundos (dado público do fundo) e não guarda nada em banco; a resposta fica 6 horas na
  memória da função. A licença ODbL pede a atribuição: a fonte aparece no card.
- **Demonstração:** preços e cotas de exemplo, com aviso; nada vai à rede.

## 10. Meta que lê o valor dos investimentos ligados (D-099, item 13 fase 2, 14/11/2026)

- **A escolha:** no card "Investimentos ligados" da meta ou da reserva, "De onde vem o valor guardado": "Do que eu registro na meta" (como
  sempre) ou "Dos investimentos ligados" (só no Pessoal; `goals.value_source`, `set_goal_value_source`, operação `origem_valor_meta`).
- **Com os investimentos:** o valor guardado da meta é a soma do valor de hoje dos investimentos ativos ligados a ela (`goal_items` e o
  retorno das funções de metas). Os botões de aporte, resgate e atualizar dão lugar a "Ver na aba Investir"; o ritmo pelos registros some;
  a composição diz de onde vem o valor. Os registros da meta ficam guardados e voltam a contar com "Do que eu registro na meta".
- **Lembrete "Guardar para as metas":** com uma meta planejada que lê os investimentos, um aporte do mês num investimento ligado a ela conta
  como aporte do mês.
- **"Guardado no mês"** (Metas, Seu mês e o comprometido): os registros da meta que lê os investimentos não contam, como a tela diz; a
  projeção do plano começa no mês de hoje. A Evolução continua mostrando o histórico dos registros de cada mês.

## 11. A aba com datas, ganho em reais e desempenho (D-103, 17/11/2026)

Estudo "Bolsa no site e aba Investir" (seção "Dezesseis melhorias para Investir"), pedido do Enzo "faça todas as melhorias possíveis". Regras
em `packages/core/src/investment-tab.ts` e `investment-performance.ts`; telas em `apps/app/src/app/(tabs)/investimentos.tsx`,
`components/investment-tab-parts.tsx`, `components/investment-portfolio.tsx` e `app/investimento/desempenho.tsx`. Sem mudança no banco.

- **De quando é cada valor:** cada linha da lista diz a data e a origem do valor ("Atualizado por você em 06/10/2026.", "Valor de
  06/10/2026, pelo preço do Tesouro Nacional de 03/10/2026.", pela cota do fundo ou pela taxa contratada). A origem vem da observação que
  "Usar este valor" grava no detalhe (`VALUE_SOURCE_NOTE`, seção 12); qualquer outra observação conta como valor digitado. Sem atualização,
  "Sem atualização do extrato: mostra o que foi aplicado.". No card azul, o intervalo das datas ("Valores de 30/09 a 06/10/2026, como você
  registrou.") e quem está sem atualização no mês. Numa falha ao recarregar, fica o último valor conhecido, cada um com a data dele, nunca
  zero, com "Tentar de novo".
- **Ganho em reais primeiro:** o card mostra o ganho em reais e, abaixo, a porcentagem sobre o investido (ganho ÷ aportado, desde o
  primeiro aporte: "+2,94% sobre o investido"), com a folha "Como a conta é feita", que explica cada número do card com os valores dele
  (resgatado e rendimentos só quando existem) e termina em "A Clarevo faz a conta só com o que você registra. O extrato de cada instituição
  é o que vale."
- **Desempenho por investimento** (`/investimento/desempenho`, aberto ao tocar no total do card): três períodos fixos ("No mês", "Em 12
  meses", "Desde o início"). Como os valores são digitados em datas diferentes, **não há porcentagem única da carteira**: cada investimento
  é comparado no próprio período, do primeiro ao último valor conhecido dentro do período escolhido (o valor de antes vale se for de até
  10 dias antes do começo), pelo Dietz modificado, com o CDI, o IPCA e a poupança do mesmo intervalo (mês sem índice publicado repete o
  último, com a data). "% do CDI" só com rendimento de zero ou mais, CDI acima de zero e pelo menos 5 dias úteis. A taxa da ficha aparece
  como referência, com selo de estimativa e uma cor só. Sem atualização depois do começo, a tela diz o que falta.
- **Modelos na tela vazia:** "Por onde começar o registro", com quatro modelos ("Reserva de emergência", "Título do Tesouro", "CDB, LCI ou
  LCA que já tenho" e "Outro investimento"), que abrem `/investimento/novo?modelo=reserva|titulo|banco|outro` com parte do formulário
  preenchida (`investmentTemplatePreset`: o tipo e, no título de banco, "Porcentagem do CDI"; valor, data e taxa sempre em branco). A tela
  diz "São só modelos para registrar o que você já tem. A Clarevo não indica onde investir."
- **Por instituição, com o FGC:** a divisão "Por instituição" vem logo depois de "Por tipo" e aparece sempre que algum ativo com valor tem a
  instituição na ficha. Embaixo de cada instituição, a soma dos produtos com garantia do FGC ("R$ 10.875,00 em produtos com garantia do
  FGC.") e, para comparar, o limite ("a garantia do FGC vai até R$ 250.000,00 por pessoa em cada instituição ou conglomerado"), só como
  informação, sem alerta. O card separado do FGC saiu.
- **Convite do plano de aportes:** com plano, depois de 3 meses sem revisão (a última mudança do plano ou a última vez que a tela do plano
  foi aberta neste aparelho), "Faz 3 meses que você revisou o plano. Quer conferir?", com "Agora não" por mais 3 meses. As datas ficam só
  no aparelho. O plano e a comparação de rendimentos dizem a premissa.
- **Calendário do mês** (D-105): o card dos próximos vencimentos termina em "Ver no calendário", que abre `/calendario`, onde os
  vencimentos aparecem junto das contas e dos aportes planejados.
- **Demonstração:** o plano de aportes fictício foi definido mais de 3 meses antes do dia da demonstração, para o convite aparecer.

## 12. Detalhe e formulários de cada investimento (D-104, 17/11/2026)

Regras em `packages/core/src/investment-detail.ts`, `investment-estimate.ts`, `investment-history.ts`, `investment-reminders.ts` e
`investment-informe.ts`; telas em `apps/app/src/app/investimento/[id]/`, `investimento/lembrete.tsx`, `investimento/declaracao.tsx` e
`components/investment-form.tsx`. Banco: migração 0039 (`20261117000001_investimentos_taxa_descricao.sql`), testes em
`supabase/tests/99zzzzzzzzzzzzzzzzzzzz_investimentos_taxa.sql`.

- **Colunas novas da 0039 (todas opcionais):** `rate_until` (data de fim da taxa) e `rate_after_bp` (a taxa de depois, em centésimos de
  ponto, com os mesmos limites da taxa da ficha), os dois juntos ou nenhum, só com forma de render que tem taxa (CDI, Selic, IPCA ou
  prefixado), data entre 01/01/1990 e 31/12/2100 (`taxa_condicional_invalida`); `rate_condition`, a condição da taxa, de 1 a 60 caracteres
  (`condicao_invalida`); e `description`, o que é o investimento, de 1 a 120 caracteres, em qualquer tipo (`descricao_investimento_invalida`;
  serve para o tipo "Outro" e para previdência). Viajam na ficha (`p_details`) de `create_investment` e `update_investment`, que mudam só
  por dentro, com a mesma assinatura: sem a chave (versão anterior do app), ficam como estavam (a taxa e a condição, se a forma de render
  continua a mesma). A visão `investment_items` ganha as quatro colunas no fim. Compatível nos dois sentidos: o app novo lê as colunas que
  existirem, e um banco sem a 0039 ignora as chaves novas.
- **Taxa que muda numa data:** "120% do CDI até 31/03/2027, depois 100% do CDI", com a condição ao lado, se houver. A estimativa pela taxa
  contratada muda de taxa na data (E1 a E3 de `investment-estimate.ts`): antes da data, a estimativa de sempre; depois dela, a taxa
  contratada até a data (inclusive) e a de depois do dia seguinte até hoje, com o valor estimado no dia seguinte como base da segunda
  parte. Bruta, sem imposto, sem taxas e sem oscilação de mercado; nunca gravada sozinha.
- **Data e origem de cada valor:** "atualizado por você em", a cota de, o preço do Tesouro Nacional de. "Usar este valor" grava a
  atualização com a observação de onde veio ("Pelo preço do Tesouro Nacional de 05/10/2026", "Pela cota do fundo de 05/10/2026" ou "Pela
  taxa contratada (estimativa)"), que a aba lê (seção 11). Uma falha de carga mostra o último valor conhecido com a data, nunca zero.
- **Imposto, liquidez e garantia:** o imposto estimado em três linhas alinhadas (rendimento bruto, IR e IOF estimados, rendimento líquido
  estimado), também nos isentos de IR; cada um dos três tem uma frase curta com o tema de Aprender (`ir-investimentos`,
  `liquidez-risco-retorno`, `fgc` e `titulos-publicos`, `docs/09_APRENDER.md`). Cada estimativa mostra a premissa ao lado.
- **Histórico com saldo:** cada aporte, atualização de valor, resgate e rendimento, do mais recente ao mais antigo, com "Saldo depois:
  R$ ..." (H1 a H3 de `investment-history.ts`): a atualização troca o saldo pelo valor informado e mostra quanto rendeu desde a linha de
  antes; o aporte soma; o resgate tira; o rendimento recebido não muda o saldo. A ordem do mesmo dia é a do banco.
- **Lembretes com adiar e pausar** (L1 a L3 de `investment-reminders.ts`): o aporte do plano, os vencimentos (e o fim da carência) e o
  valor sem atualização, em tom de fato, sem valor nem nome na tela bloqueada (D-087). O toque abre `/investimento/lembrete`, com o fato,
  "Lembrar de novo em 3 dias", "Pausar este lembrete por 30 dias" e, depois de escolher, "Retomar este lembrete". A escolha vale por tipo,
  para os avisos e para os cartões do detalhe, fica só no aparelho e passa sozinha na data. Adiado, um aviso só na data, se o fato ainda
  vale; pausado, nenhum aviso do tipo nem o cartão no detalhe até a data. Só no Pessoal.
- **Declaração no formato do informe** (`/investimento/declaracao`, R1 a R3 de `investment-informe.ts`): na ordem do informe de rendimentos
  das instituições, a posição em 31/12 (do ano anterior e do ano; os de custo de compra ficam sem valor), os rendimentos recebidos no ano
  separados em isentos, tributação exclusiva e "para conferir", e Bens e Direitos com grupo, código e a discriminação sugerida (com a
  descrição da pessoa, se houver). Sempre com o selo "Resumo estimado. Confira com o informe da instituição."
- **"Somar a uma meta? (opcional)":** ao registrar um rendimento recebido novo ou um resgate novo com data no vencimento ou depois, o
  formulário pergunta, sem nada marcado. Com uma meta escolhida, o aporte entra pelo caminho dos aportes de meta (`add_goal_movement`), com
  o mesmo valor e a mesma data e a observação "Rendimento de ..." ou "Resgate de ..."; se o aporte falhar, o movimento do investimento fica
  e a tela diz para registrar pela meta.
- **Opção da meta no formulário:** em "Para que é este dinheiro? (opcional)", o formulário diz que, na meta, a pessoa escolhe de onde vem
  o valor guardado (do que registra nela ou do valor dos investimentos ligados) e oferece "Usar o valor dos investimentos nesta meta", sem
  vir marcada (retorno de quem testa); com ela, depois de salvar, a meta passa a usar os investimentos ligados (`set_goal_value_source`,
  seção 10). Meta que já usa os investimentos mostra "Esta meta já usa o valor dos investimentos ligados."
- **"Outro investimento" e previdência:** dica própria no formulário (o nome, a descrição em "Mais detalhes" e o valor pelo extrato).
- **Demonstração:** a aplicação rende 105% do CDI até 31/03/2027 e 100% depois, e a previdência tem uma descrição (fictícias).
- Sem nota, ranking, recomendação nem cor de alerta.

## 13. Rendeu no mês, ganho por grupo, preço abaixo do aplicado, temas da ficha e líquido estimado (D-135, 01/12/2026)

Itens 2, 3, 4, 6 e 12 do estudo "O que o Clarevo pode aprender com o Nubank" (01/12/2026). Tudo no Pessoal, sem mudança no banco e sem
mexer em `investments.ts` nem em `investment-prices.ts`, que vão para as funções do servidor "indices" e "precos".

- **Rendeu no mês (tela Desempenho, "Evolução da carteira"):** em cada mês, "Você aportou R$ 500,00. Rendeu: R$ 15,00." (com resgate,
  "Você aportou R$ X e resgatou R$ Y."; sem movimento, "Sem aportes nem resgates."; perda, "Perda: R$ 10,00."). A conta é o valor no fim
  do mês menos o valor no fim do mês anterior, menos os aportes, mais os resgates e os rendimentos recebidos no mês (`portfolioEvolution`,
  `earnedCents`), coerente com `investmentGain`. O mês sem o valor conhecido nas duas pontas diz "Rendeu: sem atualização.", pela mesma
  regra de `monthlyReturns` (seção 3.2), reescrita em reais em `investment-insights.ts` com um teste que confere que as duas dão "sem
  número" nos mesmos meses. Uma cor só, com a nota "pelos valores que você anotou".
- **Ganho de cada grupo (Como está dividido):** "Ganho: R$ ..." ou "Perda: R$ ..." em cada fatia, nas seis divisões, pela soma de
  `investmentGain` dos investimentos da fatia, na cor do texto. A ordem continua pelo valor, nunca pelo ganho.
- **Preço publicado abaixo do aplicado (seção 9):** no Tesouro Selic, Prefixado e IPCA+ (`PRICE_BELOW_APPLIED_SUBKINDS`), antes do
  vencimento e com o valor pelo preço abaixo de aportes menos resgates: "Antes do vencimento, o título vale o preço do dia, que sobe e
  desce. Por isso o valor pode ficar abaixo do que você aplicou. No vencimento, vale a taxa contratada." e "Saber mais sobre marcação a
  mercado". Ficam de fora os títulos com juros semestrais, o RendA+ e o Educa+ (o valor também cai pelos pagamentos feitos no caminho) e
  o Reserva (sem preço publicado). A frase mora em `investment-detail.ts`.
- **Os cinco temas curtos na ficha (seção 12):** IPCA+ em "Como rende"; a tabela regressiva na linha das alíquotas; o IOF no resgate
  logo depois das três linhas do imposto, só quando a estimativa tem IOF; o come-cotas nos fundos que têm come-cotas; a marcação a
  mercado embaixo do vencimento, nos títulos públicos (menos o Reserva) e na renda fixa prefixada ou IPCA+ (`FICHA_TOPIC_LINKS`,
  `marksToMarket`).
- **"Mostrar o total" (seção 11):** logo abaixo do card azul, "Como no extrato" (padrão) ou "Líquido estimado", guardado no aparelho
  (`investmentMainValue`). Com "Líquido estimado": o selo "Estimado"; o número principal soma o líquido estimado da tabela regressiva e
  dos isentos (`estimateNetIncome`) e o valor do extrato dos outros (fundos com come-cotas, ações, FII, previdência, criptoativos,
  "Outro"); embaixo, "No extrato: R$ ..." e quantos entram pelo valor do extrato; o ganho e a porcentagem passam a ser os do líquido, com
  esse rótulo; cada linha da lista diz se é o líquido estimado ou o valor do extrato. "Como a conta é feita" explica a escolha. Quem só
  pode ser resgatado no vencimento entra pela estimativa do detalhe, na data do vencimento ("Líquido estimado no vencimento"), para o
  número da lista ser igual ao do detalhe; sem a data, entra pelo extrato. Nunca "imposto devido".
- **Testes:** `packages/core/test/investment-d135.test.ts` e o bloco "D-135 A" do roteiro de telas.
