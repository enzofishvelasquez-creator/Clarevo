# YouTube, Facebook e LinkedIn

Plano e primeiros conteúdos das outras redes (D-130, item 6: os mesmos assuntos do Instagram, em linguagens diferentes), a pedido do Enzo em 30/11/2026, com o YouTube primeiro. Valem todas as regras de `docs/44_SESSAO_REDES_SOCIAIS.md` (redação, o que se pode afirmar, pessoas e IA, métricas sem rastreamento). Proposta da sessão de redes, revisável.

## 1. O que depende do Enzo

1. **Criar as contas** (só o Enzo, à mão, seção 11.1 do guia): o canal do Clarevo no YouTube, a Página do Clarevo no Facebook (ligada ao Instagram, para a Elis publicar nos dois pelo mesmo painel) e a Página do Clarevo no LinkedIn. Identificador `@clarevo` onde estiver livre. A Elis administra as três, como o Instagram.
2. **O convite em cada rede.** Antes da abertura, o convite continua só para conhecer (D-130). No Instagram a frase é "Conheça o Clarevo pelo link da bio.". Proposta para as outras redes, a confirmar:
   - YouTube: "Conheça o Clarevo pelo link na descrição." (já está no vídeo Y01), com o link `https://clarevo.app.br/comece` na descrição (sem ".html": o site está passando a usar endereços sem a extensão, e os antigos continuam abrindo por redirecionamento).
   - Facebook e LinkedIn: "Conheça o Clarevo: clarevo.app.br/comece" (as duas redes aceitam link no texto).
   Sempre sem parâmetro de campanha (seção 7 do guia).
3. **A voz dos vídeos.** O Y01 sai sem voz e sem trilha. A narração está pronta no roteiro (`<slug>-roteiro.md`) e na legenda (`.srt`). Quem grava: Enzo, Elis ou ninguém (o vídeo funciona só com texto na tela e a legenda). Voz gerada por IA fica de fora (seção 6 do guia). A trilha entra na edição, com direitos de uso, e cada rede tem a sua fonte gratuita:
   - **YouTube:** a Biblioteca de áudio do YouTube Studio, com o filtro "Atribuição não exigida". A Elis escolhe a faixa e a põe no editor do próprio YouTube Studio, depois de enviar o vídeo, sem baixar nada. Uso só no YouTube: guias de terceiros divergem sobre usar essas faixas fora dele, e a ajuda do YouTube não esclarece.
   - **Facebook e Instagram:** as músicas do próprio app (Reels) e a Sound Collection da Meta, que só valem dentro do Facebook e do Instagram.
   - **LinkedIn:** a rede não tem biblioteca. A saída é o vídeo sem trilha ou uma faixa da Pixabay, cuja licença permite uso comercial sem atribuição. Algumas faixas da Pixabay geram reivindicação automática de direitos no YouTube, então ela fica só para o LinkedIn.
   - Guardar o nome da faixa e um print da licença no dia em que foi usada, porque as condições podem mudar. Nada de música de artista conhecido, nem "sem direitos autorais" de origem incerta.
4. **LinkedIn do Enzo.** Os posts de fundador (seção 4) saem do perfil pessoal do Enzo, se ele quiser. A Página do Clarevo compartilha.

## 2. YouTube (prioridade)

**Nome do canal:** Clarevo. **Descrição do canal** (até 1.000 caracteres):

> Organizar a vida financeira, um assunto de cada vez. Vídeos curtos sobre as contas do mês e do ano, orçamento, metas e reserva para imprevistos, com exemplos fictícios e as fontes oficiais na descrição. O Clarevo é um app para organizar a vida financeira pessoal e da família: não se conecta a contas bancárias e não recomenda produto financeiro. Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo: https://clarevo.app.br/comece

**Formatos:**

| Formato | O que é | Como sai |
|---|---|---|
| Vídeo animado (1 a 2 min, 16:9) | Um tema de Aprender por vídeo: situação, exemplo fictício calculado, o que a fonte oficial diz e como fica no Clarevo, com a tela da demonstração | `node scripts/gerar-youtube.js` (seção 2.1) |
| Shorts (até 60 s, 9:16) | Os Reels do Instagram, como estão | Reels do mercado com destaque (36,6 s) e o "Clarevo na prática" da cesta de frutas (31 s) já servem. Na descrição do Short, o convite do YouTube |

**Ritmo proposto:** um vídeo animado a cada duas semanas e dois Shorts por semana (os Reels da semana). A Elis publica, à mão.

**Regras de cada vídeo** (o gerador confere as que dá para conferir sozinho):
- O texto sai dos temas de Aprender, com fonte e data de revisão; números só do exemplo testado, com "Exemplo fictício".
- Tela do app só por captura da demonstração (`docs/telas/`), com a nota "Tela da demonstração, dados fictícios".
- Descrição com as fontes, o aviso de que não é recomendação e os links do site, sem parâmetro. Capítulos prontos.
- Miniatura só com texto e a marca, sem rosto gerado.
- Comentários: a Elis responde; dúvida sobre a conta da pessoa vai para o suporte, sem pedir dado no comentário.

### 2.1 Como gerar

```
CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/gerar-youtube.js --saida <pasta>
```

`--so y01` gera um só; `--rascunho` sai com 12 quadros por segundo, para conferir rápido. Saem o MP4 (1920 x 1080, sem áudio), a legenda `.srt`, a miniatura (1280 x 720), o roteiro da narração, a descrição com capítulos e fontes, e uma montagem com um quadro de cada cena. O conteúdo fica em `scripts/youtube/videos.js`; o teste é `packages/core/test/youtube.test.ts`. Se um tema de Aprender mudar o exemplo, o gerador para e avisa.

### 2.2 Vídeos

| Vídeo | Tema de Aprender | Situação |
|---|---|---|
| **Y01 Janeiro chega antes: IPVA, IPTU, matrícula e material escolar** | `contas-do-ano` e `volta-as-aulas` | Pronto (30/11/2026), revisado. Bom para dezembro e janeiro. Antes de publicar: as fontes da cena da lista de material (a Lei 12.886/2013 e o Procon de Mato Grosso) estão no tema como "trecho de resultado de busca; a página não abriu": abrir as duas páginas e conferir |
| **Y02 Parcelado "sem juros" tem juros?** | `parcelado-ou-a-vista` e a calculadora | Pronto (30/11/2026). O exemplo do tema (R$ 1.200,00 em 10 parcelas ou R$ 1.080,00 à vista: 1,96% ao mês) é conferido também pela calculadora do app, e a tela da calculadora mostra os mesmos números. A tela de calculadora não traz a etiqueta "Demonstração" (as calculadoras não têm espaço), por isso a nota no vídeo diz que é da demonstração |
| **Y03 Reserva para imprevistos: quanto guardar e para quê** | `reserva-imprevistos` e a calculadora | Pronto (30/11/2026). O exemplo do tema (gastos essenciais de R$ 3.750,00; 1, 3, 6 e 12 meses; R$ 500,00 por mês completam o primeiro mês no 8º mês) é conferido pela calculadora "Quanto guardar para imprevistos?". A tela é a da reserva em Metas na demonstração, com a mesma base de R$ 3.750,00 e a referência da CVM. Não fala de onde guardar o dinheiro (Investir só depois de no ar) |
| **Y04 Gasto fixo e gasto variável** | `gasto-fixo-variavel` | Pronto (30/11/2026). O exemplo do tema (aluguel e internet, R$ 2.620,00 de gastos fixos; mercado e luz, R$ 1.272,40 de variáveis; o mês em R$ 3.892,40) tem as somas conferidas pelo gerador. Tela de Gastos fixos e parcelamentos da demonstração |
| **Y05 Declaração do Imposto de Renda: prazo, multa e quotas** | `imposto-de-renda` | Pronto (26/12/2026), para fevereiro. As datas de 2027 ainda não saíram (a Receita publica por instrução normativa): o vídeo cita o prazo de 2026 só como referência e manda conferir no site da Receita, e a descrição repete isso. O exemplo do tema (R$ 1.200,00 em quota única ou 8 quotas de R$ 150,00) é conferido pelo gerador. Antes de publicar: as fontes do tema estão como "trecho de resultado de busca; a página não abriu"; quando a Receita publicar as regras de 2027, conferir a multa mínima e as quotas e, se quiser, trocar o prazo pelo do ano |
| **Y06 Orçamento por categoria: quanto ainda cabe no mês?** | o orçamento da demonstração e o guia do app (passo "orcamento") | Pronto (25/12/2026). Os números vêm do orçamento da demonstração (Mercado R$ 1.400,00 de R$ 1.800,00, 77,8%; Lazer R$ 400,00 de R$ 300,00, R$ 100,00 acima), e os textos do card saem da mesma função do app; a tela é `docs/telas/200_orcamento.png`, com os mesmos números. Não usa a palavra "saldo" (regra do gerador) |

## 3. Facebook

Mesmo assunto do Instagram, com o texto mais explicado: o público do Facebook lê mais e compartilha com a família. Os carrosséis viram álbum de imagens (as mesmas artes do Canva, exportadas pela Elis), os Reels e o Y01 entram como vídeo nativo. Sem enquete de figurinha: no Facebook, a pergunta vai no texto e a resposta nos comentários.

**FB1, com o álbum "Mito ou verdade?" (peça 07):**

> Mito ou verdade? Quatro frases que muita gente já ouviu sobre dinheiro:
>
> 1. Gasto pequeno não faz diferença.
> 2. IPVA e IPTU são imprevistos.
> 3. Orçamento é para quem ganha muito.
> 4. Parcela que cabe no mês pode pesar no ano.
>
> Passe as imagens para ver as respostas e conte nos comentários quantas você acertou. Aqui ninguém julga: a gente também já acreditou em algumas.
>
> Conheça o Clarevo: clarevo.app.br/comece

**FB2, com o vídeo Y01:**

> Janeiro chega antes. IPVA, IPTU, matrícula e material escolar não vêm todo mês, mas dá para saber que vão chegar, e muitas dessas contas se concentram no começo do ano. Num exemplo fictício, essas quatro contas somam R$ 4.500,00 no ano, ou R$ 375,00 por mês. No vídeo: por que elas não são imprevistos, o que a lei diz sobre a lista de material e como deixar tudo anotado.
>
> As condições do IPVA e do IPTU são de cada estado e prefeitura: confira no site oficial.
>
> Conheça o Clarevo: clarevo.app.br/comece

**FB3, com o álbum "Pequenas vitórias do mês" (peça 09):**

> Nem toda vitória com dinheiro é grande. Pagar uma conta antes do vencimento, anotar o gasto na hora, conversar sobre dinheiro em casa: tudo isso conta.
>
> Qual foi a sua deste mês? Conta aqui nos comentários que a gente comemora junto.
>
> Conheça o Clarevo: clarevo.app.br/comece

## 4. LinkedIn

Tom mais profissional, sem perder o jeito humano: dinheiro e trabalho (13º, férias, Imposto de Renda), como o Clarevo está sendo construída e, quando liberado, bem-estar financeiro nas empresas. Um post por semana basta no começo.

**Cuidados próprios do LinkedIn:**
- Empresas e benefício: só depois do canal comercial conferido, da revisão técnica e da pergunta 35 ao advogado (seção 14.3 do guia). Até lá, nada de "para o RH", "programa para empresas" nem NR-1.
- Nada confidencial (seção 2 do guia): números de uso, de pessoas ou de receita, conversas com instituições, valores para empresas, investidores.
- Sem promessa de produtividade nem de saúde (seção 4 do guia).

**LI1, post do Enzo (apresentação):**

> Estou construindo o Clarevo, um app para organizar a vida financeira pessoal e da família.
>
> Algumas escolhas que fizemos desde o começo:
> • o Clarevo não se conecta a contas bancárias: a pessoa anota ou importa o extrato que escolher;
> • o app mostra a diferença do mês sem julgar, sem vermelho e verde de "certo" e "errado";
> • o conteúdo educativo tem fonte oficial e data de revisão, e não recomenda produto financeiro;
> • sem anúncios e sem venda de dados.
>
> A ideia que guia o produto: cuidar da vida financeira faz parte de cuidar de você.
>
> Conheça o Clarevo: clarevo.app.br/comece

A frase sobre anúncios e venda de dados está na política publicada (`site/privacidade.html`). Como o LI1 é fala do Enzo no perfil dele, ele revisa e aprova o texto antes (seção 6 do guia).

**LI2, Página do Clarevo, com o vídeo Y01:**

> O começo do ano concentra contas que não vêm todo mês: IPVA, IPTU, matrícula e material escolar. Como são previsíveis, elas não são imprevistos, e o Portal do Investidor, da CVM, lembra que a reserva para imprevistos não serve para gastos de certa época do ano.
>
> Num exemplo fictício, quatro contas somam R$ 4.500,00 no ano: R$ 375,00 por mês. Neste vídeo curto, a conta, a fonte e como deixar tudo anotado.
>
> Conheça o Clarevo: clarevo.app.br/comece

**LI3, Página do Clarevo, para fevereiro (13º e férias), com base nos temas `decimo-terceiro` e `ferias`:** a escrever perto da data, com os prazos conferidos no tema.

## 5. Métricas

As mesmas da seção 7 do guia: só os números do painel de cada rede, anotados à mão no relatório semanal, com a janela de datas. Nada de parâmetro de campanha, pixel nem encurtador. A pergunta "Como você conheceu o Clarevo?" do app ainda não tem YouTube, Facebook nem LinkedIn como opção: quem chegar por elas cai em "Outro". Incluir as opções é decisão do Enzo e mudança da sessão do app.
