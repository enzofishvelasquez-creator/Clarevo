'use strict';
/**
 * Início. Desde 25/11/2026 (D-125, estudo "Clarevo frente ao mercado"), a página diz numa frase o que o app faz, em poucos blocos. Desde
 * 26/11/2026 (D-128, pedido do Enzo), a capa ficou mais leve e a página ganhou dois blocos antes da chamada final:
 *   1. a capa: o título "Cuidar da vida financeira faz parte de cuidar de você." (de novo a frase da marca, sem a assinatura pequena acima;
 *      revisão da D-126), o benefício concreto como primeira frase do subtítulo, as duas chamadas ("Assine aqui" e "Conheça o app", pelo
 *      estado do produto, `estado.js`; sem loja com endereço, desde a D-137, "Usar no celular"), a linha curta do teste (sem loja, com "sem
 *      baixar app" embaixo, D-137), o vídeo do Resumo e, depois dele, a faixa de confiança (D-143: a capa em três partes, com só o
 *      benefício no subtítulo);
 *   2. as três portas: pessoas e famílias, quem trabalha por conta e MEI (`mei.html`) e empresas (`empresas/index.html`);
 *   3. como funciona, em três passos, com a tela da meta com a foto ao lado (D-143; de 25/11 a 30/12/2026, o vídeo da fatura por print)
 *      e, no primeiro passo, o exemplo de conversa pelo Telegram (D-137) e as palavras daqui (D-143);
 *   4. "Você decide o que entra": a privacidade e o modelo de negócio;
 *   5. os planos, com os textos do núcleo, a escolha "Mensal" ou "Anual" (D-137), a fita "Em breve" em cada cartão antes do lançamento e uma
 *      linha só com o teste, o cancelamento e o "só ver e exportar";
 *   6. "Use no navegador ou no celular" (D-128): a mesma conta na web e no celular, com o link para `web.html`;
 *   7. "Neste mês" (D-143): os temas de Aprender do mês de hoje, mostrados pelo script do próprio site; sem JavaScript e nos meses sem
 *      tema, "Agenda financeira", com um texto geral;
 *   8. "Perguntas frequentes" (D-128): nove perguntas recolhidas desde a D-137 (eram seis), com os dados estruturados FAQPage;
 *   9. a chamada final.
 * O que saiu em 25/11/2026 foi para as páginas próprias: "Seus dados" e "A empresa nunca vê suas finanças" estão em Segurança e privacidade
 * e em Para empresas; "Indicadores de hoje" é o painel de `indicadores/index.html`; "Bem-estar financeiro, com apoio prático" virou "Por que
 * o Clarevo existe", em Sobre; "O que o app faz" está em O app.
 */
const { esc } = require('../texto');
const { rel } = require('../util');
const { montarPagina, marcadoresEmHtml, bloco, celular, faixaDeConfianca, dominioDe, icone } = require('../modelo');
const { catalogo } = require('../catalogo');
const { valorDe } = require('../texto');
const { celularComVideo, telaLargaComVideo, SCRIPT_DOS_VIDEOS } = require('../videos');
const { cartaoDoTema } = require('./aprender');
const { PAGINA_DO_PLANO, dadosDoApp, escolhaDoPeriodo, linhaDosPlanos, pessoasNaFamilia, precosDoCartao } = require('./planos');
const { chamadas, conviteAoCadastro, emBreveNoTitulo, estadoEmVigor, fitaEmBreve, linhaDaCapa, lojasPublicadas, noCelular, selosDasLojas, semBaixarApp, textoDoAcesso } = require('../estado');

const ARQUIVO = 'index.html';
/**
 * O título da página (D-128, Enzo, 26/11/2026, revisão da D-126): de novo a frase da marca (Manual v2.2, seção 19, a mensagem central da ficha
 * das lojas), sem frase pequena acima. O mesmo título das boas-vindas do app (`WELCOME_TEXT.title`, `packages/core/src/welcome.ts`).
 */
const TITULO = 'Cuidar da vida financeira faz parte de cuidar de você.';
const BENEFICIO = 'Contas, cartões e gastos do mês em ordem, com o pessoal, a família e o negócio separados.';
/** A mensagem central (D-068): o título, o `slogan` dos dados estruturados e a ficha das lojas. */
const MENSAGEM_CENTRAL = TITULO;
/** A frase de apoio (D-067): continua na ficha das lojas e nas imagens de compartilhamento, e saiu da capa. */
const FRASE_DE_APOIO = 'Mais clareza para decidir';
/**
 * O benefício concreto (o mesmo subtítulo das boas-vindas do app e a primeira linha das descrições das lojas) e uma frase curta com o que o
 * app mostra, com as mesmas palavras da primeira captura das lojas ("o que ainda vence", D-129). Até 30/12/2026 era o subtítulo da capa
 * (D-128); desde a D-143 (31/12/2026), o subtítulo da capa é só o benefício (`BENEFICIO`), porque o Resumo ao lado já mostra o que entrou, o
 * que saiu e o que ainda vence, e o passo "Veja o mês" diz o mesmo. A frase inteira continua nos dados estruturados (`DESCRICAO`).
 */
const SUBTEXTO = `${BENEFICIO} Veja o que entrou, o que saiu e o que ainda vence.`;
/** A descrição completa, nos dados estruturados. */
const DESCRICAO = `${SUBTEXTO} ${TITULO}`;
/** A descrição da página para as buscas e o compartilhamento, em até 160 caracteres, com o termo que as pessoas buscam. */
const DESCRICAO_CURTA = 'Controle de gastos sem planilha: contas, cartões e gastos do mês num app, com o pessoal, a família e o negócio separados. Você decide o que entra.';

/**
 * A seção Planos (pedido do Enzo, 16/11/2026): os dois planos com os nomes, os preços e as frases da tela Assinatura do app, lidos do
 * núcleo (`catalogo().PLANOS`), para o site e o app dizerem o mesmo. Cada cartão tem um link só, que cobre o cartão inteiro, para a página
 * do plano. Desde 27/11/2026 (D-127), cada cartão mostra também o preço anual, com o equivalente por mês. Desde 26/11/2026 (D-128), antes
 * do lançamento cada cartão leva a fita "Em breve" no canto de cima (`fitaEmBreve`, só desenho, com o mesmo "em breve" no título para o
 * leitor de tela), no lugar da etiqueta "Preços no lançamento" e da frase "A assinatura pelo app abre no lançamento. Até lá, nada é
 * cobrado."; embaixo dos cartões, uma linha só (`linhaDosPlanos`). Desde a D-129, antes do lançamento, logo abaixo do título (é aqui que
 * "Assine aqui" da capa chega), à vista, a linha de que a assinatura abre em breve; desde 27/11/2026 (decisão do Enzo, jornada de compra,
 * pergunta 1), com uma ação de verdade ao lado: "Criar conta grátis" e "A assinatura abre em breve. Por enquanto, o acesso é completo e
 * nada é cobrado." (`conviteAoCadastro`; até então, só a linha, e a seção era um beco sem saída). Desde 03/12/2026 (D-137), a escolha
 * "Mensal" ou "Anual" logo antes dos cartões, só CSS (`escolhaDoPeriodo` e `precosDoCartao`, em `paginas/planos.js`), com o mensal marcado.
 * `u` monta o caminho relativo.
 */
function conteudoPlanos(PLANOS, u, estado = estadoEmVigor()) {
  const fita = fitaEmBreve(estado);
  const convite = conviteAoCadastro(estado);
  const cartoes = PLANOS.texto.plans
    .map(
      (p) => `<article class="cartao plano plano-link${fita ? ' com-fita' : ''}">
${fita ? `${fita}\n` : ''}<h3>${esc(PLANOS.nome[p.plan])}${emBreveNoTitulo(estado)}</h3>
${precosDoCartao(p.plan)}
<p>${esc(p.who)}</p>
<p class="ver-plano"><a href="${u(PAGINA_DO_PLANO[p.plan])}">Ver o que o plano ${esc(PLANOS.nome[p.plan])} inclui</a></p>
</article>`,
    )
    .join('\n');
  return `<h2 id="planos">${esc(PLANOS.texto.plansTitle)}</h2>
<p class="lead-bloco">${esc(PLANOS.texto.plansNote.split('. ')[0])}. O que muda é para quem é a assinatura.</p>
${convite ? `${convite}\n` : ''}${escolhaDoPeriodo()}
<div class="grade">
${cartoes}
</div>
${linhaDosPlanos(u)}
<p class="acoes"><a class="botao botao-suave" href="${u('planos.html')}">Comparar os planos</a></p>`;
}

/** Uma porta (D-125): um cartão com ícone, título, uma frase e um link só, que cobre o cartão inteiro. */
const porta = (u, { icone: ic, titulo, texto, href, link }) => `<li class="porta">
<span class="porta-icone">${icone(ic)}</span>
<h3>${esc(titulo)}</h3>
<p>${esc(texto)}</p>
<p class="porta-link"><a href="${u(href)}">${esc(link)}</a>${icone('seta', 18, 2)}</p>
</li>`;

/**
 * "Use no navegador ou no celular" (D-128): a mesma conta e os mesmos dados na web e no celular, sem instalar nada no computador, a tela larga
 * com o menu ao lado e o pagamento na web com cartão ou Pix, pelo serviço de pagamento. O celular segue o estado do produto (`noCelular`).
 * A tela do computador só aparece a partir de 56 rem: no celular, a tela larga ficaria pequena demais para ler. Desde 27/11/2026 (pedido do
 * Enzo, "deixar como vídeo de demonstração como os outros"), é o vídeo do Resumo no computador (`computador-resumo`, o mesmo de `web.html`,
 * sem o selo), no lugar da captura parada `docs/telas/630_computador_resumo.png`. O detalhe está em `web.html`.
 */
function blocoNaWeb(u, img, videos, estado) {
  const itens = [
    'A mesma conta no computador e no celular: o que você anota num aparece no outro.',
    'No computador, é só abrir o navegador. A tela larga mostra o menu ao lado e o mês inteiro.',
    noCelular(estado),
    // D-136: sem loja com endereço, toda assinatura é na web, e a frase não compara com as lojas.
    lojasPublicadas(estado).length
      ? 'Na web, a assinatura é paga com cartão ou Pix, pelo serviço de pagamento, com os mesmos preços das lojas.'
      : 'A assinatura é paga na web, com cartão ou Pix, pelo serviço de pagamento.',
  ];
  return `<div class="na-web">
<div>
<h2 id="na-web">Use no navegador ou no celular</h2>
<ul class="como-funciona lista-marcada">
${itens.map((i) => `<li>${esc(i)}</li>`).join('\n')}
</ul>
<p class="acoes"><a class="botao botao-suave" href="${u('web.html')}">Ver como é usar no navegador</a></p>
</div>
${telaLargaComVideo('computador-resumo', { videos, img }, ARQUIVO, { classe: 'so-tela-larga' })}
</div>`;
}

/**
 * As perguntas frequentes da página inicial (D-128): respostas curtas e verdadeiras, conferidas no app (`plano.ts`, o guia de uso, D-055,
 * D-056, D-083, D-113 e Segurança), sem prometer recurso futuro. Texto fixo e sem marcação, escrito aqui: entra na página e nos dados
 * estruturados (FAQPage) igual. Por isso nenhum marcador (como `[E-MAIL DE SUPORTE]`): os dados estruturados levam o texto como está, sem
 * trocar o marcador pelo valor. `links` (D-137): trechos da resposta que, só na página, viram link para outra página do site; os dados
 * estruturados ficam com o texto, sem link.
 *
 * Desde 03/12/2026 (D-137, do estudo com Nubank, PicPay, Seox e Pierre), nove perguntas: "Preciso baixar algum app?" (sem loja com endereço,
 * D-136, a versão web no navegador e na tela inicial; com loja, também o app de cada loja) e "Funciona com o meu banco e o meu cartão?", em
 * volta da pergunta do banco, e "Como falo com o suporte?" no fim, sem o endereço (ele fica na página de Suporte) e com o prazo de resposta
 * do estado do produto (`prazoDeResposta` em `config.js`, o mesmo de Suporte e Sobre, `paginas/outras.js`), só quando ele existe.
 */
function perguntasDoInicio(estado = estadoEmVigor()) {
  const { PLANOS } = catalogo();
  const lojas = lojasPublicadas(estado);
  // D-136: sem loja com endereço, nada de "a das lojas": toda assinatura é na web.
  const cancelar = lojas.length
    ? 'Sim. A assinatura no cartão feita na web se cancela na tela Assinatura do app, e a das lojas, na App Store ou no Google Play. O acesso completo continua até o fim do período já pago, sem nova cobrança. O Pix não renova sozinho: basta não pagar o próximo período.'
    : 'Sim. A assinatura no cartão se cancela na tela Assinatura do app. O acesso completo continua até o fim do período já pago, sem nova cobrança. O Pix não renova sozinho: basta não pagar o próximo período.';
  // D-137: sem loja com endereço (D-136), só a versão web, que no celular vai para a tela inicial (`tela-inicial.ts`); com loja, como `noCelular`.
  const baixar = lojas.length
    ? `Não é preciso. O Clarevo funciona no navegador do celular e do computador, com a mesma conta. Se preferir, também há o app para ${lojas.map((l) => (l.id === 'appStore' ? 'iPhone, na App Store' : 'Android, no Google Play')).join(', e para ')}.`
    : 'Não. O Clarevo funciona no navegador do celular e do computador. No celular, ele pode ficar na tela inicial e abrir pelo ícone, como um app.';
  // QA de 04/12/2026 (D-138): com a assinatura fechada (antes do lançamento), o acesso é completo e nada é cobrado, como dizem as boas-vindas
  // e a tela de criar conta do app (`ACCESS_TEXT.notOpenYet`) e a linha ao lado dos planos: a resposta começa por aí, e os dias grátis contam
  // quando o Clarevo passar a ser pago (as palavras da tela Assinatura do app antes do início da cobrança). Sem "em breve" nem "por enquanto",
  // que as perguntas frequentes não usam (D-137). Com a assinatura aberta, lançado ou não, só o que acontece depois do teste.
  const semAssinatura = 'a conta fica só para ver e exportar: os seus dados continuam guardados, você vê e exporta tudo e pode excluir a conta, mas não anota nem muda nada. Nada é cobrado sem você assinar.';
  const depois =
    estado.lancado || estado.assinaturaAberta
      ? `Sem assinatura, ${semAssinatura}`
      : `Enquanto a assinatura não abre, o acesso é completo e nada é cobrado. Quando o Clarevo passar a ser pago, cada conta tem ${PLANOS.diasDeTeste} dias grátis antes de precisar assinar. Depois deles, sem assinatura, ${semAssinatura}`;
  return [
    { id: 'cancelar', pergunta: 'Posso cancelar quando quiser?', resposta: cancelar },
    { id: 'quem-ve', pergunta: 'Quem vê os meus dados?', resposta: 'O seu Pessoal é só seu: ninguém mais no app vê, nem as pessoas da sua Família. Se a sua empresa oferece o Clarevo como benefício, ela vê convites, licenças, datas e contagens, nunca os seus valores, categorias ou metas.' },
    { id: 'baixar', pergunta: 'Preciso baixar algum app?', resposta: baixar },
    { id: 'banco', pergunta: 'O Clarevo se conecta ao meu banco?', resposta: 'Não. O Clarevo não se conecta a bancos e não pede senha bancária. Você decide o que entra: anota no app, importa o extrato ou a fatura (arquivo ou print) ou manda por mensagem.' },
    // A importação lê o arquivo ou o print de qualquer banco, por regras, sem marca de banco (`importar/textos.ts`); anotar e mandar por mensagem não dependem do banco.
    { id: 'meu-banco', pergunta: 'Funciona com o meu banco e o meu cartão?', resposta: 'Sim, com qualquer banco e qualquer cartão. Você digita os gastos, importa o extrato ou a fatura em arquivo ou print, ou manda uma mensagem, e não precisa trocar de banco.' },
    { id: 'familia', pergunta: 'Como funciona o plano Família?', resposta: `Até ${pessoasNaFamilia()} pessoas na mesma assinatura, paga pela pessoa titular. A Família tem as contas da casa em comum, e o Pessoal de cada pessoa continua só dela.` },
    { id: 'mei', pergunta: 'Tenho MEI ou trabalho por conta. Serve para mim?', resposta: 'Sim. O Espaço Negócio vem nos dois planos, sem custo a mais: o dinheiro do negócio fica separado do Pessoal, com a retirada para o Pessoal, o A receber e o limite do MEI. O Clarevo não calcula imposto nem faz contabilidade.' },
    { id: 'depois', pergunta: `O que acontece depois dos ${PLANOS.diasDeTeste} dias grátis?`, resposta: depois },
    {
      id: 'suporte',
      pergunta: 'Como falo com o suporte?',
      resposta: `Por e-mail, no endereço que está na página de Suporte.${estado.prazoDeResposta ? ` Respondemos em ${estado.prazoDeResposta}.` : ''} Na Ajuda, há o passo a passo de cada recurso do app.`,
      links: [['página de Suporte', 'suporte.html'], ['Ajuda', 'ajuda/index.html']],
    },
  ];
}

/** A resposta em HTML, na página: o texto, com os trechos de `links` como link (`u` monta o caminho relativo). Recusa trecho que não está no texto. */
function respostaEmHtml(q, u) {
  let html = esc(q.resposta);
  for (const [trecho, destino] of q.links || []) {
    const t = esc(trecho);
    if (!html.includes(t)) throw new Error(`a resposta de "${q.pergunta}" não tem o trecho "${trecho}" do link`);
    html = html.replace(t, `<a href="${u(destino)}">${t}</a>`);
  }
  return html;
}

/** As perguntas recolhidas (`<details>`, sem JavaScript), no desenho das de Segurança. */
function blocoDasPerguntas(u) {
  return `<h2 id="perguntas">Perguntas frequentes</h2>
<div class="duvidas">
${perguntasDoInicio().map((q) => `<details class="duvida" id="pergunta-${q.id}">
<summary>${esc(q.pergunta)}</summary>
<div class="duvida-corpo"><p>${respostaEmHtml(q, u)}</p></div>
</details>`).join('\n')}
</div>`;
}

/**
 * O exemplo de conversa pelo Telegram em "Como funciona" (D-137, 03/12/2026, do estudo com Nubank, PicPay, Seox e Pierre), no primeiro
 * passo, "Anote do jeito mais fácil": a mensagem "mercado 52,30" (o exemplo do próprio bot) e a resposta de verdade, feita pelo núcleo
 * (`whatsappOutcomeReply`, canal `telegram`) para o que o banco devolve ao anotar: o resultado `anotado` no espaço Pessoal, com o que a leitura
 * da mensagem acha (`readWhatsAppMessage`: Mercado, R$ 52,30, categoria Mercado) e a conta que todo espaço novo ganha ("Conta principal").
 * A data é fixa, para a geração dar sempre o mesmo site; se a leitura mudar no núcleo, a geração para e avisa. A linha "Data: hoje, 10/11"
 * do núcleo sai como "Data: hoje" (revisão independente da D-137): com o dia, a resposta parece errada em qualquer outro dia. Se o núcleo
 * deixar de escrever "hoje, " seguido do dia, a geração para e avisa.
 */
const MENSAGEM_DE_EXEMPLO = 'mercado 52,30';
const DIA_DO_EXEMPLO = '2026-11-10';
function conversaDeExemplo() {
  const { CONVERSA } = catalogo();
  const lida = CONVERSA.lerMensagem(MENSAGEM_DE_EXEMPLO, DIA_DO_EXEMPLO);
  const esperado = { type: 'anotar', kind: 'despesa', amountCents: 5230, occurredOn: DIA_DO_EXEMPLO, description: 'Mercado', category: 'Mercado', card: null };
  for (const [chave, valor] of Object.entries(esperado)) {
    if (lida[chave] !== valor) throw new Error(`o exemplo de conversa do início: o núcleo leu "${MENSAGEM_DE_EXEMPLO}" com ${chave} = ${JSON.stringify(lida[chave])}, e não ${JSON.stringify(valor)} (paginas/inicio.js)`);
  }
  const record = { kind: lida.kind, amount_cents: lida.amountCents, occurred_on: lida.occurredOn, description: lida.description, category: lida.category, account_name: CONVERSA.contaPadrao };
  const resposta = CONVERSA.resposta({ result: 'anotado', space: { kind: 'pessoal', name: 'Pessoal' }, record, today: DIA_DO_EXEMPLO }, DIA_DO_EXEMPLO, 'telegram');
  if (!resposta) throw new Error('o exemplo de conversa do início: o núcleo não respondeu ao resultado "anotado" (paginas/inicio.js)');
  const semODia = resposta.replace(/^(Data: hoje), \d{2}\/\d{2}$/m, '$1');
  if (semODia === resposta) throw new Error(`o exemplo de conversa do início: a resposta do núcleo não tem mais a linha "Data: hoje, dd/mm" (paginas/inicio.js): ${JSON.stringify(resposta)}`);
  return { mensagem: MENSAGEM_DE_EXEMPLO, resposta: semODia };
}

/**
 * A conversa em HTML: uma figura com a legenda, o texto das duas mensagens no DOM (com "Você:" e "Clarevo:" para o leitor de tela) e o
 * "digitando" (três pontos, só desenho, `aria-hidden`), sem logotipo do Telegram (o balão de conversa do site). A animação é só CSS
 * (`estilo.css`, `.conversa`): com o movimento reduzido, as duas mensagens aparecem juntas e paradas.
 */
const LEGENDA_DA_CONVERSA = 'Exemplo de conversa com o Clarevo no Telegram';
function figuraDaConversa() {
  const { mensagem, resposta } = conversaDeExemplo();
  const blocos = resposta.split('\n\n').map((b) => b.split('\n').map(esc).join('<br>'));
  const paragrafos = blocos.map((b, i) => `<p>${i === 0 ? '<span class="so-leitor">Clarevo: </span>' : ''}${b}</p>`).join('');
  return `<figure class="conversa">
<div class="conversa-tela">
<p class="conversa-topo" aria-hidden="true"><span class="conversa-avatar">${icone('mensagem', 18, 2)}</span>Clarevo</p>
<div class="conversa-mensagens">
<p class="balao balao-pessoa"><span class="so-leitor">Você: </span>${esc(mensagem)}</p>
<div class="conversa-resposta">
<span class="balao balao-digitando" aria-hidden="true"><span></span><span></span><span></span></span>
<div class="balao balao-clarevo">${paragrafos}</div>
</div>
</div>
</div>
<figcaption>${esc(LEGENDA_DA_CONVERSA)}</figcaption>
</figure>`;
}

/**
 * As palavras daqui (D-142, `docs/56_BRASILIDADE.md`, proposta C; no site desde a D-143, 31/12/2026), logo abaixo do exemplo de conversa:
 * três mensagens com palavras do dia a dia do Brasil e a categoria em que a leitura do núcleo põe cada uma (`readWhatsAppMessage`, a mesma
 * do bot). A categoria nunca é escrita à mão: se a leitura mudar no núcleo, a geração para e avisa. Sem "R$": na página inicial, valor em
 * reais só na seção Planos e na resposta do bot. O que o Clarevo reconhece pode ser de uma região; o que ele responde é a categoria de
 * sempre (`docs/57_JEITO_DE_FALAR.md`, regra 5).
 */
const PALAVRAS_DAQUI = [
  ['busão 5', 'Transporte'],
  ['botijão 110', 'Moradia'],
  ['açaí 18', 'Lazer'],
];
const TITULO_DAS_PALAVRAS = 'Escreva do seu jeito:';
function palavrasDaqui() {
  const { CONVERSA } = catalogo();
  return PALAVRAS_DAQUI.map(([mensagem, categoria]) => {
    const lida = CONVERSA.lerMensagem(mensagem, DIA_DO_EXEMPLO);
    if (lida.type !== 'anotar' || lida.kind !== 'despesa' || lida.category !== categoria) {
      throw new Error(`as palavras daqui do início: o núcleo leu "${mensagem}" como ${JSON.stringify({ type: lida.type, kind: lida.kind, category: lida.category })}, e não como um gasto em ${categoria} (paginas/inicio.js)`);
    }
    return { mensagem, categoria: lida.category };
  });
}

/** As palavras em HTML: uma linha curta e uma lista de três itens, cada um com a mensagem, a seta (só desenho) e a categoria. */
function blocoDasPalavras() {
  return `<div class="palavras-daqui">
<p>${esc(TITULO_DAS_PALAVRAS)}</p>
<ul role="list">
${palavrasDaqui().map((x) => `<li><span class="palavra">${esc(x.mensagem)}</span><span class="so-leitor"> entra em </span>${icone('seta', 16, 2)}<span class="palavra-categoria">${esc(x.categoria)}</span></li>`).join('\n')}
</ul>
</div>`;
}

/**
 * "Neste mês" (D-143, 31/12/2026; estava adiado em `docs/22_SITE.md`, seção 6, porque o site é gerado e não depende da data): os temas de
 * Aprender do mês de hoje, do mesmo calendário do card "Neste mês" do app e da Agenda (`SEASONAL_CALENDAR`, `packages/core/src/learn/epoca.ts`),
 * com o título e a legenda do núcleo (`SEASONAL_TEXT`). A página sai com os meses que têm tema, cada um escondido (`hidden`), e, à vista,
 * o título "Agenda financeira" (o da página da Agenda) com um texto geral; o script do próprio site (`js/neste-mes.js`) lê só o mês do
 * relógio do aparelho, mostra o mês de hoje, esconde o texto geral e troca o título por "Neste mês" (que vem no HTML, em `data-mes-titulo`).
 * Nada é guardado nem enviado. Sem JavaScript, e nos meses sem tema (agosto e setembro, em que o app também não mostra o card), ficam o
 * título e o texto gerais, com o link da Agenda: o título "Neste mês" nunca fica em cima de um texto sobre o ano todo. O texto geral fala
 * em "temas", e não em "contas": férias e 13º salário são dinheiro que entra.
 */
const SCRIPT_DO_MES = 'js/neste-mes.js';
const TITULO_GERAL_DO_MES = 'Agenda financeira';
const TEXTO_GERAL_DO_MES = 'Cada época do ano tem os seus temas: IPVA e IPTU, volta às aulas, Imposto de Renda, férias e 13º salário.';
function blocoNesteMes(u) {
  const c = catalogo();
  const meses = c.CALENDARIO.map((m) => ({ mes: m.month, temas: m.slugs.map((slug) => c.tema(slug)).filter(Boolean) })).filter((m) => m.temas.length);
  if (!meses.length) throw new Error('"Neste mês" do início: o calendário do núcleo não tem nenhum mês com tema publicado (paginas/inicio.js)');
  const doMes = ({ mes, temas }) => `<div class="neste-mes-do-mes" data-mes="${mes}" hidden>
<p class="lead-bloco">${esc(c.EPOCA.caption(c.nomeDoMes(mes)))}</p>
<ul class="temas" role="list">
${temas.map((t) => cartaoDoTema(ARQUIVO, t)).join('\n')}
</ul>
</div>`;
  return `<div class="neste-mes" data-neste-mes>
<h2 id="neste-mes" data-mes-titulo="${esc(c.EPOCA.title)}">${esc(TITULO_GERAL_DO_MES)}</h2>
<p class="lead-bloco" data-mes-geral>${esc(TEXTO_GERAL_DO_MES)}</p>
${meses.map(doMes).join('\n')}
<p class="acoes"><a class="botao botao-suave" href="${u('aprender/agenda.html')}">Ver a agenda do ano</a></p>
</div>`;
}

/** As mesmas perguntas como dados estruturados (FAQPage, D-128). */
function dadosDasPerguntas() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: perguntasDoInicio().map((q) => ({ '@type': 'Question', name: q.pergunta, acceptedAnswer: { '@type': 'Answer', text: q.resposta } })),
  };
}

function paginaInicial({ valores, img, videos, estado }) {
  const u = (d) => rel(ARQUIVO, d);
  const { PLANOS } = catalogo();

  // D-128: o título sem frase pequena acima, o benefício no subtítulo e as chamadas "Assine aqui" e "Conheça o app". Desde a D-137
  // (03/12/2026), sem loja com endereço (D-136), a segunda chamada é "Usar no celular", para "Use como app no celular" de Use no navegador,
  // e, embaixo da linha curta, "Funciona no navegador do celular e do computador, sem baixar app."; com loja, "Conheça o app" e os selos.
  //
  // Desde a D-143 (31/12/2026), a capa tem três partes (`capa-em-tres`): o texto com as chamadas, o celular e, depois dele, a faixa de
  // confiança. No celular, o Resumo sobe para logo abaixo das chamadas e aparece na primeira tela; no computador, o desenho é o de antes (o
  // texto e a faixa numa coluna, o celular ao lado). O subtítulo é só o benefício (`BENEFICIO`).
  const semBaixar = semBaixarApp(estado);
  const capa = `<div class="capa-grade capa-em-tres">
<div class="capa-texto">
<h1>${esc(TITULO)}</h1>
<p class="lead">${esc(BENEFICIO)}</p>
${chamadas(ARQUIVO, estado, { secundaria: semBaixar ? 'celular' : 'app' })}
<p class="estado-produto">${esc(linhaDaCapa(estado))}</p>
${semBaixar ? `<p class="sem-baixar">${esc(semBaixar)}</p>\n` : ''}${selosDasLojas(estado, { pequenos: true })}
</div>
${celularComVideo('resumo-do-mes', { videos, img }, ARQUIVO)}
<div class="capa-depois">
${faixaDeConfianca(ARQUIVO)}
</div>
</div>`;

  // O fundo alterna pela posição de cada seção.
  let posicao = 0;
  const secao = (conteudo, rotulo) => bloco(conteudo, { variante: posicao++ % 2 ? 'alt' : '', rotulo });

  const portas = [
    { icone: 'pessoas', titulo: 'Pessoas e famílias', texto: `O seu Pessoal e, se quiser, uma Família de até ${pessoasNaFamilia()} pessoas, com as contas da casa em comum e o Pessoal de cada pessoa só dela.`, href: PAGINA_DO_PLANO.familiar, link: 'Ver o plano Família' },
    { icone: 'negocio', titulo: 'Quem trabalha por conta e MEI', texto: 'O dinheiro do negócio separado do da casa, com o fiado, a retirada para o Pessoal e o limite do MEI. Incluído na assinatura.', href: 'mei.html', link: 'Ver o Espaço Negócio' },
    { icone: 'empresa', titulo: 'Empresas', texto: 'O Clarevo como benefício para a equipe. A empresa acompanha convites e licenças e nunca vê as finanças de ninguém.', href: 'empresas/index.html', link: 'Ver o Clarevo para empresas' },
  ];

  // D-137: o primeiro passo leva, embaixo do texto, o exemplo de conversa pelo Telegram (`figuraDaConversa`) e, desde a D-143, as palavras
  // daqui (`blocoDasPalavras`). D-143: o terceiro passo é o das metas, com a tela da meta ao lado (era "Família e Negócio no mesmo app", que
  // repetia as portas de "Para quem é", logo acima).
  const passos = [
    { titulo: 'Anote do jeito mais fácil', texto: 'Uma mensagem no Telegram, a câmera na nota ou no boleto, o extrato e a fatura importados, ou poucos toques no app.', depois: `${figuraDaConversa()}\n${blocoDasPalavras()}` },
    { titulo: 'Veja o mês', texto: 'O Resumo mostra o que entrou, o que saiu e o que ainda vence. Contas a pagar e cartões ficam no mesmo lugar.' },
    { titulo: 'Acompanhe as metas', texto: 'Cada meta mostra o guardado, o que falta e, com prazo, quanto guardar por mês. A foto vem do nome da meta, ou você escolhe a sua.' },
  ];

  const brutas = [
    secao(
      `<h2 id="para-quem">Para quem é</h2>
<ul class="portas" role="list">
${portas.map((p) => porta(u, p)).join('\n')}
</ul>`,
      'para-quem',
    ),
    secao(
      `<h2 id="como-funciona">Como funciona</h2>
<div class="passos-com-celular">
<ol class="passos passos-lista">
${passos.map((p) => `<li><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p>${p.depois ? `\n${p.depois}\n` : ''}</li>`).join('\n')}
</ol>
${celular(img['meta-viagem'], ARQUIVO)}
</div>
<p class="acoes"><a class="botao botao-suave" href="${u('app/index.html')}">Ver o app por dentro</a></p>`,
      'como-funciona',
    ),
    secao(
      `<h2 id="voce-decide">Você decide o que entra</h2>
<p class="lead-bloco">Só aparece no app o que você anota, importa ou manda por mensagem. O Clarevo não movimenta dinheiro e não guarda os dados completos do cartão.</p>
<div class="grade grade-3">
<article class="cartao">
<h3>O Clarevo ganha com a assinatura</h3>
<p>Sem anúncios, sem venda de dados e sem indicar produto financeiro. O Clarevo vive da assinatura e do benefício que empresas oferecem.</p>
</article>
<article class="cartao">
<h3>O seu Pessoal é só seu</h3>
<p>Na Família, cada pessoa vê o que o papel permite, e o negócio fica só com quem o criou. A tela "Quem vê estes dados?" mostra quem tem acesso.</p>
</article>
<article class="cartao">
<h3>A empresa nunca vê as suas finanças</h3>
<p>Se a sua empresa oferece o Clarevo, ela vê convites, licenças, datas e contagens. Nunca valores, categorias, metas nem números somados.</p>
</article>
</div>
<p class="nota"><a href="${u('seguranca.html')}">Segurança e privacidade</a> · <a href="${u('privacidade.html')}">Política de privacidade</a> · <a href="${u('sobre.html')}">Sobre o Clarevo</a></p>`,
      'voce-decide',
    ),
    secao(conteudoPlanos(PLANOS, u, estado), 'planos'),
    secao(blocoNaWeb(u, img, videos, estado), 'na-web'),
    secao(blocoNesteMes(u), 'neste-mes'),
    secao(blocoDasPerguntas(u), 'perguntas'),
    secao(
      `<div class="chamada-final">
<h2 id="comecar">Comece pelo seu mês</h2>
<p>${esc(`Escolha o plano, anote os gastos de hoje e veja o mês tomar forma, no navegador ou no celular.${estado.lancado ? ` ${textoDoAcesso(estado)}` : ''}`)}</p>
${chamadas(ARQUIVO, estado, { secundaria: 'web' })}
</div>`,
      'comecar',
    ),
  ];
  const secoes = brutas.map((b) => marcadoresEmHtml(b, valores));

  const dominio = dominioDe(valores);
  const razao = valorDe(valores, 'RAZÃO SOCIAL');
  const organizacao = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Clarevo',
    description: DESCRICAO,
    slogan: MENSAGEM_CENTRAL,
    ...(razao ? { legalName: razao } : {}),
    ...(dominio ? { url: `https://${dominio}/`, logo: `https://${dominio}/marca/icone-app.png` } : {}),
  };

  const fonte = brutas.join('\n') + capa;
  return montarPagina({
    arquivo: ARQUIVO,
    titulo: 'Clarevo: controle de gastos, contas e cartões do mês',
    tituloCompleto: true,
    descricao: DESCRICAO_CURTA,
    capa,
    corpo: secoes.join('\n'),
    fonte,
    valores,
    jsonld: [organizacao, dadosDoApp(valores, estado, DESCRICAO_CURTA), dadosDasPerguntas()],
    scripts: [SCRIPT_DOS_VIDEOS, SCRIPT_DO_MES],
    // A capa do vídeo do Resumo é a primeira imagem grande da página: o navegador pede logo no começo (D-115).
    cabecalho: `<link rel="preload" as="image" href="${u(img['video-resumo-do-mes'].caminho)}" fetchpriority="high">`,
  });
}

module.exports = { paginaInicial, conteudoPlanos, perguntasDoInicio, conversaDeExemplo, LEGENDA_DA_CONVERSA, SCRIPT_DO_MES, DESCRICAO_INICIO: DESCRICAO, TITULO_DO_INICIO: TITULO, BENEFICIO_DO_INICIO: BENEFICIO, MENSAGEM_CENTRAL, FRASE_DE_APOIO };
