# Teste em aparelho: roteiro único

11/11/2026. Quase tudo o que falta conferir antes do lançamento só dá para ver num celular de verdade: lembretes, biometria, câmera,
widget, arquivos, letra grande e leitor de tela. Esses itens estavam espalhados em `docs/04` (um "Teste em aparelho" por ciclo),
`docs/37` (seção 6), `docs/40` (seção 4), `docs/21` (seção 6) e `docs/46` (seção 2). Este roteiro junta tudo numa ordem só, para fazer de
uma vez quando o build de teste sair. Cada item tem um número: basta responder "ok" ou "falhou" com o número e, se falhou, um print.

**Conta em linhas (D-141, 24/12/2026):** em Conta, cada assunto é uma linha. Onde um item deste roteiro diz "card", leia "linha"; os
interruptores e os botões dos assuntos pequenos ficam dentro da linha aberta com um toque (por exemplo, Conta > "Privacidade neste
aparelho" > "Ocultar valores ao abrir" e "Pedir biometria ao abrir"; Conta > Lembretes; Conta > Tema; Conta > "Widget na tela inicial").

**Regras de sempre:** use uma conta de teste (não a demonstração, que não grava nada) ou a sua, com dados seus. Print sem senha, sem
código e sem dado de outra pessoa; se aparecer valor seu, pode cobrir. Nada de chave ou segredo no chat.

## 0. Antes de começar (Enzo, à mão)

1. **Sentry:** a variável `EXPO_PUBLIC_SENTRY_DSN` no expo.dev, ambientes `preview` e `production` (`docs/46`, seção 2). Sem ela o app
   funciona, só não manda relatório de falhas.
2. **Build:** no expo.dev, projeto `clarevo`, "Build from GitHub": ramo `main`, plataforma **Android**, perfil **`preview`** (já sai com
   o widget e o Sentry). As variáveis do Supabase são as mesmas do primeiro build (D-086). Quando terminar, instalar pelo link do Expo.
3. **Separar antes:** um cupom fiscal com QR Code, um boleto, um print de Pix, o PDF de um holerite e o de uma nota de serviço, um
   extrato do banco (PDF ou OFX), dois ou três prints do extrato e um da fatura do cartão tirados no app do banco (seção K) e um
   segundo e-mail seu para criar uma conta nova.

No iPhone, o mesmo roteiro vale quando houver TestFlight (depende da conta da Apple, `docs/37`, seção 4); os itens só do iPhone estão na
seção 2.

## 1. Android, build `preview` (cerca de 1 hora e meia; pode ser em duas vezes)

### A. Entrar e proteger

| # | O que fazer | O esperado |
| --- | --- | --- |
| 1 | Abrir o app e entrar | Entra no Resumo com os mesmos dados da web; a abertura é azul e o ícone aparece certo na tela inicial |
| 2 | Conta > ligar a biometria; fechar o app e abrir de novo | Pede a digital ou o rosto antes de mostrar os dados |
| 3 | Na biometria, errar de propósito e depois usar a senha do aparelho | Erro sem mostrar dados; com a senha do aparelho, entra |
| 4 | Conta > "Ocultar valores ao abrir"; fechar e abrir | Os valores viram "R$ ••••" em todas as telas, inclusive Investir e Metas |
| 5 | Numa conta antiga, se aparecer o aviso dos termos | Aparece uma vez, depois da biometria, e some com "Concordo e continuar" |
| 5a | Sair; em Entrar, tocar em "Esqueci minha senha", pôr o e-mail e enviar; abrir o e-mail **no mesmo celular** e tocar em "Definir nova senha" | Chega o e-mail "Defina uma nova senha na Clarevo" (de nao-responda@clarevo.app.br; se não chegar em alguns minutos, olhar o spam); o link abre o app na tela "Nova senha" (o celular pode perguntar com qual app abrir: escolher Clarevo); depois de salvar, o app pede para entrar com a senha nova, e ela funciona |
| 5b | Repetir o 5a pela versão web no computador (pedir e abrir o e-mail no mesmo navegador) | O link abre app.clarevo.app.br na tela "Nova senha" e a senha nova funciona no celular também |

### B. Lembretes (permitir as notificações quando o celular pedir, e só depois do toque)

| # | O que fazer | O esperado |
| --- | --- | --- |
| 6 | Contas a pagar > nova conta vencendo amanhã, com lembrete | A notificação chega no horário (no Android pode atrasar alguns minutos), sem valor no texto, com o ícone em uma cor |
| 7 | Marcar essa conta como paga e depois reabrir | Pagar cancela o lembrete; reabrir agenda de novo |
| 8 | Uma conta que vence num sábado ou domingo, com lembrete | O texto diz "..., que não é dia útil" e o aviso continua na véspera da data original |
| 9 | Conta > Lembretes > "Anotar os gastos do dia" para daqui a pouco | O aviso chega no horário, sem valores, e o toque abre Anotar gasto |
| 10 | Anotar um gasto antes do horário do item 9 (no dia seguinte) | O aviso daquele dia não chega |
| 11 | Ligar "Uma semana sem anotar" | Fica ligado sem aviso imediato (só chega depois de 7 dias sem anotar) |
| 12 | Numa meta, ligar o lembrete do aporte num dia próximo (D-093) | O aviso chega no dia escolhido, sem valor |
| 13 | Conta > desligar todos os lembretes | Nenhum aviso chega depois; os agendados somem |

### C. Widget (D-093, `docs/21`, seção 6)

| # | O que fazer | O esperado |
| --- | --- | --- |
| 14 | Segurar a tela inicial > Widgets > Clarevo; pôr "Anotar gasto" e "Ainda a pagar" | Os dois aparecem; o médio diz "Ainda a pagar em {mês}", "R$ ••••" e "Próxima conta · em N dias", sem nome nem valor |
| 15 | Conta > "Mostrar valores no widget" ligado; depois desligado | Em poucos segundos mostra o total e a próxima conta; desligado, volta ao oculto |
| 16 | Tocar em "Anotar gasto" com o app fechado e com ele aberto | Abre direto o formulário de gasto |
| 17 | Tocar no médio | Abre Contas a pagar |
| 18 | Conferir a lista de widgets da tela de bloqueio | O Clarevo **não** aparece lá |
| 19 | Sair da conta | O widget diz "Entre no Clarevo para ver" e nunca mostra dado anterior |
| 20 | No dia seguinte, sem abrir o app | Em até cerca de 30 minutos depois da meia-noite: "Abra o Clarevo para atualizar"; abrir o app atualiza |
| 21 | Modo avião | O widget mostra o último conteúdo do dia, nunca erro |

### D. Câmera e leitura

| # | O que fazer | O esperado |
| --- | --- | --- |
| 22 | Anotar gasto > Escanear nota fiscal (primeira vez) | O celular pede a câmera com o texto da Clarevo; a lanterna liga e desliga; o zoom e a moldura ajudam |
| 23 | Apontar para o QR Code do cupom | Preenche valor, data, descrição e a forma de pagamento quando a nota traz |
| 24 | Foto da chave de uma nota (os 44 números) | Lê a chave e preenche |
| 25 | Ler comprovante > um print de Pix da galeria, logo depois de instalar | Preenche valor, data e quem recebeu; se a primeira leitura falhar, tentar de novo com internet e anotar o que apareceu |
| 26 | Contas a pagar > Ler boleto > foto do boleto (linha digitável inteira) | Cria a conta com valor e vencimento |
| 27 | Registrar recebimento > Ler comprovante > PDF do holerite e depois da nota de serviço, escolhidos no Google Drive | Preenche o valor líquido e a descrição; "Comprovante lido" e "Parece já anotado" são lidos pelo TalkBack |
| 28 | Foto de uma meta, pela galeria | Escolhe e mostra a foto na meta |

### E. Arquivos

| # | O que fazer | O esperado |
| --- | --- | --- |
| 29 | Importar extrato > o PDF ou OFX do banco (também pelo Google Drive) | Mostra as linhas para conferir antes de gravar; um arquivo grande (5 MB) não trava |
| 30 | Exportar meus dados > CSV e PDF > compartilhar | Pede a biometria (se ligada), abre a folha de compartilhar; o CSV abre no Google Planilhas; imprimir o PDF funciona |

### F. O que é novo no D-093

| # | O que fazer | O esperado |
| --- | --- | --- |
| 31 | Olhar a barra com Resumo, Movimentos, Metas, Investir e Aprender | Os cinco nomes inteiros, sem corte, também com letra grande |
| 32 | Investir > Novo investimento > "Atualizar valor" e "Registrar aporte" | Teclado de números com vírgula; o card mostra o CDI e o IPCA de verdade (com a fonte e a data); excluir o de teste depois |
| 33 | Metas > Nova meta > atalhos de prazo; depois "Ordenar metas" com duas ou mais | Os atalhos preenchem a data; a ordem escolhida fica |
| 34 | Calculadoras > Multa e juros > "Fatura do cartão" | Teclado de números; o resultado aparece e é lido uma vez pelo TalkBack |

### G. Letra grande e leitor de tela

| # | O que fazer | O esperado |
| --- | --- | --- |
| 35 | Letra do sistema no máximo (até 200%) e abrir Resumo, Movimentos, Anotar gasto, Contas a pagar, uma fatura, Investir e Conta | Nada cortado nem sobreposto; o selo "Demonstração" e os títulos longos cabem |
| 36 | TalkBack no Resumo | Anuncia "Resumo de {mês}"; números e botões com nomes claros; com valores ocultos, "valor oculto" |
| 37 | TalkBack em Movimentos (lista longa) | "Pago" e "Recebido" como títulos; a lista rola e lê cada linha |
| 38 | TalkBack em "Seu mês em 30 segundos" | Desliza os cartões; anuncia "Cartão 2 de 5. Para onde foi." |
| 39 | TalkBack em Análises (bolhas) e Evolução (gráfico) | Tocar numa bolha anuncia a categoria; cada mês do gráfico é um botão com nome |
| 40 | TalkBack no tour de boas-vindas e no guia (Aprender > Como usar o app) | O foco segue o cartão; o guia funciona com letra grande |
| 41 | "Remover animações" ligado no sistema | As telas trocam sem animação e nada some |

### H. Contas, convites e robustez

| # | O que fazer | O esperado |
| --- | --- | --- |
| 42 | Criar uma conta nova com o outro e-mail e tocar no link de confirmação no celular | O link abre o app (ou a web) e a conta fica confirmada |
| 43 | Família: gerar um convite e colar o link em "Tenho um convite" na conta nova | Entra na Família; a folha de compartilhar funciona |
| 44 | Conta > Telegram > Gerar código > Abrir o Telegram | Abre o @ClarevoBot; "Iniciar" liga a conta |
| 45 | Conta > Assinatura | "Acesso completo", os planos e "No celular, a assinatura é feita pela loja de aplicativos do aparelho", sem botão de assinar |
| 46 | Na conta nova de teste: Conta > Excluir conta (digitar EXCLUIR) | O teclado aparece; termina em "Sua conta foi excluída" |
| 47 | Modo avião e abrir o app | Mensagem clara de sem conexão, sem tela em branco |
| 48 | Girar o celular, voltar com o botão do sistema e trocar de app no meio de um cadastro | Nada se perde |

### I. Relatório de falhas

| # | O que fazer | O esperado |
| --- | --- | --- |
| 49 | Depois da sessão, abrir Issues no projeto do Sentry | Vazio ou só falhas técnicas, **sem** nome, e-mail, valor, endereço de tela com dados nem IP. Se aparecer qualquer dado pessoal, avisar antes do lançamento |

### J. Investimentos, o que é novo no D-099 (16/11/2026)

Os números seguem depois dos do iPhone para não mudar os anteriores. Excluir os investimentos e as metas de teste no fim.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 54 | Investir > "Definir plano de aportes" > valor por mês > "Salvar plano"; depois "Tirar plano" | Teclado de números com vírgula; o card mostra o plano ao lado do aportado no mês; "Tirar plano" pede confirmação e os investimentos ficam como estão |
| 55 | Com o plano definido e nenhum aporte no mês: Conta > Lembretes do dia a dia > "Aportar nos investimentos" | O aviso chega no dia escolhido para guardar, sem valor, e o toque abre Investir |
| 56 | Novo investimento ligado à reserva (ou a uma meta) > abrir a meta > "Dos investimentos ligados"; depois "Do que eu registro na meta" | A meta mostra "Investimentos ligados" com o valor de hoje; com "Dos investimentos ligados", o valor guardado vira a soma deles; voltar devolve os registros da meta |
| 57 | Investimento em título público (tipo, vencimento e quantidade, por exemplo 0,05) > abrir | O card "Valor pelo preço publicado" mostra o valor, o preço e a data; "Usar este valor" atualiza o investimento; a quantidade aceita vírgula |
| 58 | Investimento em fundo com o CNPJ (14 números) e a quantidade de cotas > abrir; depois um CNPJ com um número errado | "Valor pela cota do fundo" com a cota e a data; o CNPJ errado mostra aviso ao salvar |

### K. O que é novo na rodada de 17/11/2026 (D-104, D-107, D-108, D-111 e D-112)

Os números seguem depois dos da seção J. Precisa das migrações 0039, 0040 e 0041 aplicadas (`docs/05`, passos 12af a 12ah). Excluir os
lançamentos, as contas, os investimentos e as metas de teste no fim e voltar o tema para o de antes.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 59 | Conta > Tema > "Escuro" | A linha aberta diz que o tema escolhido vale na próxima abertura e mostra "Aplicar agora"; nada muda nem recarrega sozinho |
| 60 | Tocar em "Aplicar agora"; depois abrir Anotar gasto, o seletor de data e um alerta de confirmação | O app reabre no tema escuro; o teclado, o seletor de data e os alertas também ficam no escuro |
| 61 | Fechar o app de vez e abrir de novo | Continua no escuro desde a abertura |
| 62 | Conta > Tema > "Igual ao aparelho" > "Aplicar agora"; depois trocar o tema do celular, fechar o app de vez e abrir | O app volta a seguir o tema do aparelho |
| 63 | Importar extrato > "Escolher prints" > 2 ou 3 prints do app do banco escolhidos juntos na galeria, com uma parte repetida entre eles | A galeria deixa escolher várias imagens; as linhas aparecem para conferir com "Lido de imagem: confira"; a linha repetida entra uma vez; saldo, limite e botões ficam de fora; nada é gravado antes de importar |
| 64 | Um cartão > "Importar fatura" > prints da fatura do mês, com uma compra parcelada ("3/4" ou "Parcela 3 de 4") | As compras entram na fatura aberta; a parcelada vira compra com as parcelas que faltam |
| 65 | Na conferência de um extrato, uma linha de entrada (rendimento, estorno ou salário) | Vem como recebimento; em Editar, "Tipo da linha" troca entre "Gasto (saída)" e "Recebimento (entrada)" |
| 66 | Depois de importar, abrir um lançamento importado > Editar > Tipo > "Recebimento" | Salva como recebimento, com as categorias de recebimento e a frase do efeito no mês; voltar a "Gasto" também funciona |
| 67 | Conta a pagar em aberto (por exemplo, R$ 150,00 vencendo esta semana) e um gasto já anotado com o mesmo valor > Editar gasto > "O que este gasto pagou?" > a conta | A conta sai de "Ainda a pagar" como paga e nenhum gasto novo aparece em Movimentos; escolher "Nenhuma destas" e salvar devolve a conta para "Ainda a pagar" e mantém o gasto |
| 68 | Gasto em "Crédito e parcelas" > "O que este gasto pagou?" > a fatura fechada de um cartão; depois, no detalhe do gasto, "Desligar da fatura" | A fatura fica paga com o valor e a data do gasto (se for menor, o restante vai para a fatura seguinte); desligar volta a fatura para aberta e o gasto continua em Pago |
| 69 | Anotar gasto > Mercado > Subcategoria "Feira"; depois outro gasto com "Outra" e um nome curto | A subcategoria aparece no detalhe, na lista e na composição de Pago; a "Outra" passa a aparecer nas opções deste aparelho |
| 70 | Registrar recebimento no Pessoal > "Rendimento de investimento" > um investimento > salvar; depois editar o valor e, por fim, excluir o recebimento | Recebido soma o valor uma vez; o investimento mostra o rendimento recebido com o mesmo valor e a mesma data e acompanha a edição; ao excluir, o rendimento sai do investimento |
| 71 | No meio de Anotar gasto, na categoria "Crédito e parcelas", em "O que este gasto pagou?" > "Cadastrar conta a pagar"; preencher e salvar a conta | Volta para o gasto com o que já estava preenchido e o item novo já escolhido |
| 72 | Investir > um investimento de teste que vence daqui a 7 dias, com "Vencimentos dos investimentos" ligado em Conta > Lembretes; quando o aviso chegar, tocar nele | O aviso não mostra valor nem nome na tela bloqueada; o toque abre a tela do lembrete, com o fato e os atalhos |
| 73 | Na tela do lembrete, "Lembrar de novo em 3 dias"; depois "Retomar este lembrete"; depois "Pausar este lembrete por 30 dias"; depois "Retomar este lembrete" | Cada escolha mostra até quando vale e troca o botão por "Retomar este lembrete"; pausado, o cartão do lembrete some do detalhe do investimento; retomar devolve tudo como antes |
| 74 | Investir > o investimento de teste > "Registrar rendimento recebido" > "Somar a uma meta?" > uma meta | Nada vem marcado; com a meta escolhida, a meta ganha um aporte com o mesmo valor e a mesma data |
| 75 | Conta > linha "Nível da conta" | O texto diz que o nível desce um degrau depois de 60 dias sem anotar nada e volta ao anotar de novo, e a escada mostra a Esmeralda acima do Diamante; nenhum texto diz que o nível nunca desce. O aviso de queda só aparece com o cenário da demonstração na web (`?cenario=nivel`, `docs/48_NIVEIS.md`): no aparelho, conferir só o texto |

### L. Espaço Negócio (D-113, 17/11/2026)

Os números seguem depois dos da seção K. Precisa da migração 0042 aplicada (`docs/05`, passo 12ai). No fim, encerrar o negócio de teste
(Seu negócio > "Encerrar o espaço Negócio") e excluir a retirada e os lançamentos de teste do Pessoal.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 76 | Conta > linha "Espaço Negócio" (com "Criar" à direita) > nome "Negócio de teste" > "Criar o espaço Negócio" | O formulário explica para quem é (CNPJ ou trabalho por conta); depois de criar, o nome aparece no seletor do topo do Resumo, de Movimentos e de Metas, ao lado de "Pessoal" |
| 77 | Escolher o negócio no seletor > Movimentos > "Anotar entrada" de R$ 200,00 em "Vendas"; depois "Anotar saída" de R$ 50,00 em "Material e mercadoria" | A pílula diz "Salvando em Negócio de teste"; as categorias são as do negócio (sem subcategoria); no negócio, o vocabulário é de entradas e saídas (Entrou, Saiu, Sobrou, sem Recebido, Pago nem a renda comprometida); o Resumo do negócio mostra os dois lançamentos, e o Resumo do Pessoal não muda |
| 78 | No negócio, Resumo > card "Seu negócio" > "Ver seu negócio" | Entrou R$ 200,00, Saiu R$ 50,00 e Sobrou R$ 150,00, numa cor só, com a frase de fato ("Neste mês, entrou R$ 150,00 a mais do que saiu."), os últimos meses, as maiores saídas e o lembrete de que a Clarevo não faz contabilidade nem cálculo de impostos; com "Ocultar valores", tudo vira R$ •••• |
| 79 | Em "Seu negócio" > "Retirada para o Pessoal" > R$ 100,00 > "Salvar retirada"; depois, no Pessoal, abrir o recebimento "Retirada de Negócio de teste" e excluir a retirada | O negócio mostra a retirada à parte ("Não entram em Saiu") e Saiu continua R$ 50,00; o Pessoal ganha um recebimento de R$ 100,00 que não se edita; excluir pede confirmação e tira os dois lados juntos |
| 80 | No Pessoal, um gasto comum de teste > detalhe > "Mover para o espaço Negócio" > categoria e conta do negócio > "Mover"; depois, no negócio, "Mover para o Pessoal" | O lançamento sai do Pessoal e aparece no negócio com a categoria escolhida (e volta); um pagamento de conta a pagar ou de fatura não oferece mover |
| 81 | Com o negócio escolhido, abrir Metas e Investir; mandar "15 café" pelo Telegram (se ligado) | Metas e Investir explicam que ficam no Pessoal, com "Ir para o Pessoal"; a anotação do Telegram vai para o espaço ligado ao canal (Pessoal ou Família), nunca para o negócio, e Conta › Telegram não oferece o negócio |
| 82 | Antes do item 76, numa conta só com o Pessoal: Resumo > o "+" ao lado de "Pessoal" (D-113b) | O seletor aparece mesmo só com o Pessoal; o "+" (nome lido "Criar um espaço: Negócio ou Família") abre a folha "Criar um espaço" com "Espaço Negócio" ("Para quem tem CNPJ ou trabalha por conta.") e "Família"; "Espaço Negócio" abre a criação do negócio; "Fechar" não muda nada |
| 83 | Com o negócio criado, Movimentos > "Análises" > tocar na pílula "Pessoal" no alto > escolher o negócio; depois voltar ao Pessoal pela pílula | A pílula tem a seta para baixo e abre "Escolher o espaço" (Pessoal marcado, o negócio e, sem Família, "Criar um espaço" com a Família); escolher troca os números de Análises para os do negócio na mesma tela, e o seletor do Resumo acompanha; num formulário, a pílula não abre nada |


### M. Melhorias do estudo do Nubank (D-135, 01/12/2026)

Conta de teste. Os gastos de teste do item 87 são apagados no fim.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 84 | Anotar gasto > campo "Escreva como no Telegram" > `mercado 52,30` > "Preencher" | Descrição "Mercado", R$ 52,30, a data de hoje e a categoria Mercado; "Preenchido. Confira os campos e toque em Salvar gasto."; nada salvo antes de tocar em Salvar |
| 85 | Com um cartão cadastrado: Anotar gasto > `farmácia 41 cartão` > "Preencher"; depois, num cartão, "Anotar compra" > `pão 9` > "Preencher" | A primeira vira compra no cartão, com o cartão escolhido; na segunda, aberta do cartão, a compra continua no cartão |
| 86 | Anotar gasto > `recebi 1500 salário` > "Preencher" | Abre "Registrar recebimento" com Salário e R$ 1.500,00, sem salvar |
| 87 | Anotar "Plano de saúde", R$ 450,00, com data do mês passado, e salvar; anotar de novo com a data de hoje e salvar | No segundo, depois de "Ver resumo do mês" e "Anotar outro gasto": "Parece que se repete todo mês. Quer anotar como gasto fixo?"; "Anotar como gasto fixo" abre o cadastro preenchido. Apagar os dois gastos no fim |
| 88 | Resumo > "Organizar atalhos" (fim do cartão de atalhos) > pôr "Contas a pagar", subir para o primeiro > "Pronto" | O cartão muda na hora e o atalho abre Contas a pagar; "Voltar ao padrão" desfaz |
| 89 | Movimentos > Cartões > um cartão > uma fatura com compras | "Por categoria" entre os lançamentos e "Como o total é formado", numa cor só, com a soma igual ao total |
| 90 | Cartões > tocar numa barra de "Próximas faturas (previsto)" | Um cartão: abre a fatura do mês; mais de um: a lista "Faturas de <mês>" |
| 91 | Com investimentos: Investir > "Mostrar o total" > "Líquido estimado"; depois "Como no extrato" | O selo "Estimado", "No extrato: R$ ..." e quantos entram pelo extrato; volta ao de antes |
| 92 | Investir > "Ver desempenho" > "Evolução da carteira"; e o card "Como está dividido" | Cada mês com "Você aportou" e "Rendeu" ("sem atualização" quando falta valor); cada grupo com "Ganho" ou "Perda", sem verde nem vermelho |
| 93 | Abrir um investimento de renda fixa ou do Tesouro | Links "Saber mais sobre ..." (tabela regressiva, IOF, IPCA+, come-cotas, marcação a mercado) que abrem os temas de Aprender |
| 94 | Conta > Lembretes > "Quando avisar" > marcar também "3 dias antes"; tentar desmarcar todas | A frase do lembrete acompanha; a última opção não sai |
| 95 | Com uma conta a pagar vencendo em 3 dias, esperar o horário do aviso | "Você tem 1 conta com vencimento em 3 dias...", sem valor nem nome na tela bloqueada |
| 96 | Movimentos > Contas a pagar > "Adicionar ao calendário" (fim da tela) > escolher o calendário | Eventos só com o título "Conta a pagar", sem valor; apagar no calendário depois, se quiser |
| 97 | Quando chegar o aviso "Guardar para as metas": tocar nele | Abre "Lembrete das metas", com "Registrar aporte" e as opções de adiar e pausar; em Conta, Lembretes, "Retomar este lembrete" |


### N. Caminho A: o Clarevo web no celular (D-136, 02/12/2026)

No navegador do celular (Safari no iPhone, Chrome no Android), em app.clarevo.app.br, com a conta de teste. Desde a D-136, o lançamento é só pela web.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 98 | Conta > linha "Pôr o Clarevo na tela inicial"; no iPhone, seguir os passos; no Android, "Instalar o Clarevo" (ou os passos) | O ícone do Clarevo aparece na tela inicial; aberto por ele, o Clarevo abre numa janela própria e a linha some de Conta. Os nomes dos menus batem com os do aparelho (se não baterem, mandar print) |
| 99 | Aberto pelo ícone: Conta > "Pedir biometria ao abrir" > ligar | O aparelho pede a digital, o rosto ou o bloqueio de tela e pode oferecer salvar uma chave de acesso (no iPhone, chave-senha); o interruptor fica ligado |
| 100 | Sair do Clarevo por mais de 1 minuto e voltar; depois, por menos de 1 minuto | Mais de 1 minuto: a tela de trava, sem valores à vista; "Desbloquear" pede a confirmação e mostra os dados. Menos de 1 minuto: não trava |
| 101 | Na trava, "Desbloquear" e cancelar a confirmação | Continua travado, com "Tente de novo" e "A chave de acesso foi apagada?"; "Sair da conta" funciona |
| 102 | Conta > desligar "Pedir biometria ao abrir" | Desliga sem pedir a confirmação; ao voltar, não trava |
| 103 | Conta > Assinatura | "A assinatura é feita na versão web do Clarevo, por cartão ou Pix, no computador ou no celular.", sem App Store nem Google Play |
| 104 | Conta, "Este aparelho"; depois, Contas a pagar | Na versão web, Conta não tem a linha "Lembretes" (D-141); o caminho para o calendário é "Adicionar ao calendário", em Contas a pagar |
| 105 | No iPhone: Anotar gasto > "Escanear nota fiscal" > usar a câmera com o QR de um cupom | A câmera abre e lê o QR (o leitor vem do próprio endereço do Clarevo) |
| 106 | No site, clarevo.com.br > "O app" | O cartão "No celular" fala da versão web na tela inicial, sem "em breve" nas lojas |
| 107 | No computador, Conta | O card "Pôr o Clarevo na tela inicial" não aparece; "Instalar no computador" continua; "Pedir biometria ao abrir" aparece se o computador tiver digital, rosto ou bloqueio de tela |

### O. Lançamento cobrando e a barra flutuante (D-138, 04/12/2026)

No navegador do celular (Safari no iPhone, Chrome no Android), em app.clarevo.app.br, com a conta de teste, e também aberto pelo ícone da tela inicial (seção N, item 98).

| # | O que fazer | O esperado |
| --- | --- | --- |
| 108 | Abrir Resumo e Movimentos e rolar até o fim | A barra de baixo é uma pílula que flutua a pouca distância do fim da tela, com o conteúdo borrado por trás; o último item rola até ficar inteiro acima dela; todas as abas respondem ao toque |
| 109 | No iPhone, aberto pelo ícone da tela inicial | A pílula não fica atrás da barrinha de início do iPhone e nenhuma aba fica difícil de tocar (se ficar, mandar print) |
| 110 | No iPhone: Ajustes > Acessibilidade > Tela e Tamanho do Texto > "Reduzir transparência" ligado; voltar ao Clarevo | A barra fica sólida, sem desfoque; desligando, volta o vidro |
| 111 | Celular deitado, numa aba e em Anotar gasto | A pílula fica mais baixa, com o ícone ao lado do nome, e não cobre os campos |
| 112 | Anotar gasto > digitar um valor > voltar pelo gesto do Android, pelo botão voltar do navegador ou deslizando da borda no iPhone | Aparece "Descartar o preenchimento?"; "Continuar editando" mantém o valor; "Descartar alterações" volta à tela anterior |
| 113 | Com o formulário preenchido, recarregar a página | O navegador pede confirmação antes de sair |
| 114 | Movimentos > "Registrar recebimento" > "Escreva como no Telegram": "freela 800" e "Preencher"; depois "mercado 52,30" | "freela 800" continua recebimento; "mercado 52,30" passa para Anotar gasto com o aviso "Preenchido. Pelo texto, o formulário passou para Anotar gasto..." |
| 115 | Com um segundo e-mail, criar uma conta nova; em "Sua primeira conta", escolher um passo; depois voltar pelo navegador | Volta ao Resumo, sem sair do Clarevo |
| 116 | Na conta nova do item 115, ler as boas-vindas; depois, Conta > Assinatura | As boas-vindas dizem "Por enquanto, o acesso é completo e nada é cobrado."; em Assinatura, nenhum botão de compra enquanto a compra não abre |

### P. Conta em linhas (D-141, 24/12/2026)

A tela Conta passou de cards para linhas. A versão web foi conferida inteira pelo teste de telas; o que só existe no app de celular (a linha "Lembretes", o widget e a rolagem medida no aparelho) nunca foi visto num aparelho. No build `preview` do Android, com a conta de teste.

| # | O que fazer | O esperado |
| --- | --- | --- |
| 117 | Conta, sem tocar em nada | Cada assunto é uma linha, em quatro seções ("Plano e espaços", "Este aparelho", "Dados e segurança" e "Ajuda e conta"); a tela inteira cabe em pouco mais de duas rolagens; nenhuma linha fica cortada nem com texto quebrado no meio de uma palavra |
| 118 | Conta > "Lembretes" > ligar "Lembretes de contas a pagar" e um dos "Lembretes do dia a dia" | A linha abre ali mesmo; os interruptores, os horários e "Quando avisar" cabem na largura, sem texto cortado; ao ligar um lembrete do dia a dia, a tela não pula de lugar; fechada, a linha diz "Ligados" |
| 119 | Com um lembrete ligado, desativar os avisos do Clarevo nas configurações do aparelho e voltar a Conta | A linha "Lembretes" fechada diz "Bloqueados no aparelho"; aberta, mostra o aviso e "Abrir configurações" |
| 120 | Contas a pagar > "Lembretes de vencimento" (o caminho que leva a Conta) | Conta abre com "Lembretes" aberta e no alto da tela; rolar a tela e mexer nos interruptores não faz a tela voltar sozinha para o alto da linha |
| 121 | Conta > tocar em "Ajuda e contato" com ela encostada no fim da tela | A tela sobe o que falta para "Escrever para o suporte" aparecer acima da barra de baixo |
| 122 | Conta > abrir "Privacidade neste aparelho" e, com ela aberta, tocar em "Tema" | Só uma linha fica aberta por vez; a linha tocada continua à vista |
| 123 | Conta > "Widget na tela inicial" | A linha abre ali mesmo com os passos e o interruptor "Mostrar valores no widget" |
| 124 | Conta > "Bancos e carteira" > "Adicionar banco ou carteira" > salvar | De volta a Conta, a linha continua aberta e o aviso "Adicionado em Bancos e carteira." aparece dentro dela, à vista |
| 125 | Com o TalkBack ligado, passar pelas linhas de Conta | Cada linha é lida com o nome e a situação ("Assinatura, Teste grátis"; "Nível da conta, Nível Ouro, 13 de 18 marcos"); as que abrem ali mesmo dizem "recolhido" ou "expandido" |
| 126 | Com o TalkBack ligado, Contas a pagar > "Lembretes de vencimento"; em Conta, percorrer a linha "Lembretes" e ligar um interruptor | A tela não salta de volta para o alto da linha quando o interruptor muda |
| 127 | Em tablet ou tela alta: Aprender > buscar "carteira" > "Bancos e carteira" | Conta abre com "Bancos e carteira" aberta; quando a lista de bancos aparece, a linha fica no alto da tela (ou à vista, se a tela não tem mais para onde rolar) |
| 128 | Conta > "Sair da conta" | Abre a pergunta "Sair da conta?"; "Cancelar" e o voltar do Android fecham sem sair; "Sair" leva à tela de entrada, sem a pergunta por cima |

## 2. Só no iPhone (quando houver TestFlight)

| # | O que fazer | O esperado |
| --- | --- | --- |
| 50 | Os itens 1 a 49 e 54 a 83 com o VoiceOver no lugar do TalkBack e o iCloud no lugar do Google Drive | O mesmo esperado |
| 51 | Widget: tela Hoje, StandBy e tela bloqueada | Com valores ocultos, nada de valor nem nome; ligados, o iOS pode esconder (conferir) |
| 52 | Escolher foto, compartilhar e as telas do sistema dentro do app | Em português |
| 53 | Ler comprovante > "Tirar uma foto" | A câmera abre depois da folha, sem travar |

## 3. Depois, com as lojas

As compras de teste (Android na faixa de teste interno e iPhone no TestFlight) seguem `docs/42`, passo 9, quando o RevenueCat e as
contas das lojas estiverem prontos.

## 4. O que a equipe faz com o resultado

Cada "ok" marca o item correspondente em `docs/04` (os "Teste em aparelho" dos ciclos), `docs/37` (seção 6), `docs/40` (seção 4) e
`docs/21` (seção 6). Cada "falhou" vira correção, com teste automático quando der, e entra no próximo build.
