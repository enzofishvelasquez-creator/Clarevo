'use strict';
/**
 * Junta tudo: gera todos os arquivos do site em memória (`Map` de caminho, relativo a `site/`, para texto ou `Buffer`), sem gravar
 * nada. Quem grava é `scripts/gerar-site.js`. Devolve também `avisos`, `pendencias` (por página, os marcadores que ainda faltam) e
 * `problemasFinais` (o que o `--final` recusa além dos marcadores: marca de rascunho ou de proposta, travessão, título fora de
 * ordem, link interno quebrado ou que passa por redirecionamento, post de Novidades com problema, domínio sem valor).
 */
const fs = require('node:fs');
const path = require('node:path');
const { RAIZ, SITE_SRC, MARCA, FONTES, PESOS_FONTE, PAGINAS_LEGAIS } = require('./config');
const { lerDados, avisosDeRedacao, problemasDeTitulos } = require('./texto');
const { dataExiste } = require('./conteudo');
const { dominioDe, SCRIPT_DO_TEMA } = require('./modelo');
const { imagensDoSite } = require('./imagens');
const { videosDoSite, SCRIPT_DOS_VIDEOS } = require('./videos');
const { linksQuebrados, problemasFinaisDaPagina } = require('./verificacoes');
const { caminhoLimpo, cabecalhosDoTexto } = require('./util');
const { paginaInicial, SCRIPT_DO_MES } = require('./paginas/inicio');
const { paginaComece } = require('./paginas/comece');
const { paginaMei } = require('./paginas/mei');
const { estadoDoProduto, usarEstado } = require('./estado');
const { paginaApp } = require('./paginas/app');
const { paginaWeb } = require('./paginas/web');
const { paginaEmpresas } = require('./paginas/empresas');
const { paginasAprender } = require('./paginas/aprender');
const { paginasCalculadoras, scriptsDasCalculadoras } = require('./paginas/calculadoras');
const { paginaImprensa, arquivosDaImprensa } = require('./paginas/imprensa');
const { paginasDosFormularios } = require('./paginas/formularios');
const { LIMITES, rotasLigadas } = require('./formularios');
const { catalogo: catalogoDoSite } = require('./catalogo');
const { nucleo, pacoteDoWorker } = require('./nucleo');
const { lerRetrato, problemasDoRetrato } = require('./indicadores');
const { paginasIndicadores, SCRIPT_DO_PAINEL } = require('./paginas/indicadores');
const { paginasNoticias, lerEdicoes, SCRIPT_DAS_NOTICIAS } = require('./paginas/noticias');
const { paginasNovidades, SCRIPT_DE_COPIAR } = require('./paginas/novidades');
const { paginasAjuda, conferirCobertura } = require('./paginas/ajuda');
const { paginaSeguranca } = require('./paginas/seguranca');
const { paginasPlanos } = require('./paginas/planos');
const { paginaSobre, paginaSuporte, paginaLegal, paginaLicencas, pagina404 } = require('./paginas/outras');

const CABECALHOS = `# Gerado por scripts/gerar-site.js. Cloudflare Pages lê este arquivo e não o publica.
# Nenhum recurso de fora é permitido: o site não carrega fontes, imagens, vídeos, scripts nem estilos de outros endereços.
# media-src 'self' (D-114, 17/11/2026): os vídeos de uso do app (videos/*.mp4 e *.webm), que ficam no próprio site, sem serviço de terceiros.
# Desde 18/11/2026 (D-115) eles tocam sozinhos, sem som, só enquanto aparecem na tela, pelo script do próprio site (js/videos.js); desde
# 19/11/2026 (D-115c), sem botão: tocar no vídeo, ou Enter e Espaço com ele em foco, pausa e toca; com movimento reduzido ou economia de
# dados, nada toca sozinho.
# script-src e connect-src 'self' valem só para os scripts do próprio site: a busca da Ajuda (ajuda/busca.js, que lê ajuda/indice.json), as
# calculadoras (calculadoras/calculadora.js e os módulos de js/nucleo/, que não enviam nada), o painel de indicadores (indicadores/painel.js,
# que pergunta uma vez ao próprio site, /api/indicadores; quem consulta o Banco Central é o _worker.js, nunca o navegador) e os vídeos
# (js/videos.js, que não pede nada a ninguém), o bloco "Neste mês" do início (js/neste-mes.js, que lê só o mês do relógio do aparelho e
# não pede nada a ninguém), o botão de copiar o endereço do feed (js/copiar.js), o tema do site (js/tema.js, que
# guarda no navegador só a escolha de tema, quando a pessoa escolhe um) e as notícias (noticias/noticias.js, D-117, que pergunta uma vez ao
# próprio site, /api/noticias; quem lê os feeds das fontes é o _worker.js, e nenhuma imagem de outro site aparece). form-action 'self' vale para os formulários de contato e de novidades, que enviam só para o
# próprio site (/api/contato e /api/newsletter, recebidos por _worker.js).
# Referrer-Policy: same-origin (e não no-referrer): com no-referrer o navegador manda "Origin: null" nos formulários, e o worker recusa o valor null.
# Nenhum outro site recebe o endereço da página (a política só manda o referenciador para o próprio site).
# HSTS desde 29/10/2026, com o domínio clarevo.app.br abrindo por HTTPS: sem includeSubDomains e sem preload (docs/07).
/*
  Content-Security-Policy: default-src 'none'; img-src 'self'; media-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
# Guarda longa no navegador para o que quase nunca muda (12/11/2026). As fontes e as capturas nunca mudam de conteúdo sem mudar de nome
# (o nome de cada captura leva um resumo do conteúdo): um ano. A marca mantém o nome quando o desenho muda: 30 dias, para chegar a quem já
# visitou o site. As páginas, o estilo e os scripts ficam fora, com a guarda curta padrão da hospedagem, porque mudam a cada publicação.
# Os vídeos (D-114) também levam o resumo do conteúdo no nome: um ano.
/fontes/*
  Cache-Control: public, max-age=31536000, immutable
/imagens/*
  Cache-Control: public, max-age=31536000, immutable
/videos/*
  Cache-Control: public, max-age=31536000, immutable
/marca/*
  Cache-Control: public, max-age=2592000
`;

/**
 * O `_worker.js`: o modelo de `site-src/worker/worker.js` com os limites dos formulários (`scripts/site/formularios.js`), os cabeçalhos
 * de segurança do `_headers`, as rotas ligadas (os interruptores de `valores`) e o pacote do núcleo de `/api/indicadores` (D-106,
 * `packages/core/src/indicadores/servidor.ts`) no lugar dos marcadores. O worker só existe no projeto `clarevo-site`; uma rota de
 * formulário desligada responde 404 mesmo com as variáveis configuradas.
 */
function workerDoSite(valores) {
  const modelo = fs.readFileSync(path.join(SITE_SRC, 'worker', 'worker.js'), 'utf8');
  const marcadores = ['/*LIMITES*/ {}', '/*CABECALHOS*/ {}', '/*ROTAS*/ {}', '/*INDICADORES*/ null', '/*NOTICIAS*/ null'];
  for (const marcador of marcadores) if (!modelo.includes(marcador)) throw new Error(`site-src/worker/worker.js perdeu o marcador ${marcador}`);
  return modelo
    .replace('/*LIMITES*/ {}', () => JSON.stringify(LIMITES))
    .replace('/*CABECALHOS*/ {}', () => JSON.stringify(cabecalhosDoTexto(CABECALHOS)))
    .replace('/*ROTAS*/ {}', () => JSON.stringify(rotasLigadas(valores)))
    .replace('/*INDICADORES*/ null', () => pacoteDoWorker('indicadores/servidor.ts'))
    .replace('/*NOTICIAS*/ null', () => pacoteDoWorker('noticias/servidor.ts'));
}

/**
 * robots.txt: com marcador pendente (versão preliminar) e `indexar` desligado, nada é indexado; com `indexar` ligado (D-131) ou sem
 * marcador pendente, tudo é (as páginas com marcador pendente seguem com `noindex` e fora do sitemap), e o sitemap só existe com domínio.
 */
function robots(preliminar, dominio) {
  if (preliminar) return '# Versão preliminar, em revisão: nada deve ser indexado ainda.\nUser-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\n${dominio ? `\nSitemap: https://${dominio}/sitemap.xml\n` : ''}`;
}

/**
 * O sitemap: toda página que se quer indexada. A 404 e as páginas de resposta dos formulários (`semIndexar`) ficam de fora.
 * `<lastmod>` só entra onde o conteúdo tem uma data própria e estável (`atualizada`: a data de publicação de um post, a data de revisão
 * de um tema de Aprender e, nos dois índices, a mais recente delas). Nunca a data da geração: gerar duas vezes dá o mesmo arquivo.
 */
function sitemap(paginas, dominio) {
  const urls = paginas
    .filter((p) => !p.semIndexar && !(p.pendencias && p.pendencias.length > 0))
    .map((p) => `<url><loc>https://${dominio}${caminhoLimpo(p.arquivo)}</loc>${p.atualizada && dataExiste(p.atualizada) ? `<lastmod>${p.atualizada}</lastmod>` : ''}</url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

const ler = (...partes) => fs.readFileSync(path.join(...partes));

/** Um domínio de verdade, sem `https://` nem barra: `clarevo.com.br`, `www.exemplo.com`. */
const DOMINIO_VALIDO = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

/** A data de hoje em Brasília, "AAAA-MM-DD": a referência para recusar post com data futura quando ninguém passa `--referencia`. */
function hojeEmBrasilia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

/**
 * `referencia` ("AAAA-MM-DD"): a data de referência dos posts de Novidades (nenhum pode ter data depois dela). Sem ela, vale a data de
 * hoje em Brasília; os testes e quem quer um resultado fixo passam a data explicitamente (`--referencia` na linha de comando).
 * `novidades`: outra pasta de posts (padrão: `site-src/novidades`), para os testes.
 * `retrato` (objeto) ou `arquivoRetrato`: o retrato dos indicadores (padrão: `site-src/indicadores/retrato.json`, D-106).
 * `noticias`: outra pasta de edições do resumo semanal (padrão: `site-src/noticias`).
 * `estado`: chaves que trocam as do estado do produto (`ESTADO_DO_PRODUTO` em `config.js`, D-125), como `{ lancado: true }`; sem ele, vale
 * o de `config.js`. O estado vale para todas as páginas desta geração (`usarEstado`, em `estado.js`). `lancado: true` é recusado enquanto
 * a assinatura pelo app estiver fechada (`SUBSCRIBE_OPEN`); os testes passam também `simularAssinaturaAberta: true`, que o --final recusa.
 */
function gerarSite(opcoes = {}) {
  const estado = estadoDoProduto(opcoes.estado || {});
  usarEstado(estado);
  try {
    return gerarComEstado(opcoes, estado);
  } finally {
    usarEstado(null);
  }
}

function gerarComEstado({ raiz = RAIZ, legal = path.join(raiz, 'docs', 'legal'), dados, arquivoDados, referencia, novidades: pastaDeNovidades, retrato: retratoDado, arquivoRetrato, noticias: pastaDeNoticias } = {}, estado) {
  if (referencia !== undefined && referencia !== null && !dataExiste(referencia)) throw new Error(`a data de referência "${referencia}" não é uma data válida (AAAA-MM-DD)`);
  referencia = referencia || hojeEmBrasilia();
  const avisos = [];
  const arquivos = new Map();
  const pendencias = new Map();
  const problemasFinais = [];
  let valores = dados;
  if (!valores) {
    const lido = lerDados(arquivoDados || path.join(raiz, 'site', 'dados-da-empresa.json'));
    valores = lido.dados;
    avisos.push(...lido.avisos);
  }
  // O estado do produto com a assinatura simulada (`simularAssinaturaAberta` no JSON do --estado, só para testes): o site diria o contrário
  // do app. Aviso no console, e o --final recusa.
  if (estado.assinaturaSimulada) {
    const p = `o estado do produto simula a assinatura ${estado.assinaturaAberta ? 'aberta' : 'fechada'} (simularAssinaturaAberta), ao contrário do SUBSCRIBE_OPEN de packages/core/src/plano-precos.ts: só para testes`;
    avisos.push(`o --final recusaria: ${p}`);
    problemasFinais.push(p);
  }

  const problemasDaAjuda = conferirCobertura();
  if (problemasDaAjuda.length) throw new Error(`a Ajuda não cobre o guia e o catálogo do app:\n  ${problemasDaAjuda.join('\n  ')}`);

  // Indicadores oficiais (D-106): o retrato da geração, que as páginas mostram sem JavaScript; sem retrato ou antigo, aviso, e o --final recusa.
  const lidoRetrato = retratoDado ? { retrato: catalogoDoSite().INDICADORES.retratoDeJson(retratoDado), avisos: [] } : lerRetrato(arquivoRetrato);
  avisos.push(...lidoRetrato.avisos);
  const doRetrato = problemasDoRetrato(lidoRetrato.retrato, referencia);
  avisos.push(...doRetrato.map((p) => `o --final recusaria: ${p}`));
  problemasFinais.push(...doRetrato);
  // O resumo semanal de notícias: as edições entram na página de notícias (D-117), que existe sempre.
  const resumo = lerEdicoes(pastaDeNoticias, { referencia });
  avisos.push(...resumo.problemas);
  problemasFinais.push(...resumo.problemas);

  const imagens = imagensDoSite();
  // Os vídeos de uso do app (D-114): o MP4 e o WebM de cada um, de site-src/videos; a capa vem com as imagens.
  const videos = videosDoSite();
  const ctx = { valores, img: imagens.info, videos: videos.info, referencia, pastaDePosts: pastaDeNovidades, retrato: lidoRetrato.retrato, resumoSemanal: resumo.edicoes.length > 0, estado };
  const paginas = [];
  const juntar = (pg) => paginas.push(pg);

  juntar(paginaInicial(ctx));
  juntar(paginaComece(ctx));
  juntar(paginaApp(ctx));
  // A versão web (D-128): no navegador, sem instalar nada, com a mesma conta e o pagamento com cartão ou Pix.
  juntar(paginaWeb(ctx));
  // Planos: o resumo (planos.html) e uma página por plano (planos/individual.html e planos/familia.html, desde 19/11/2026).
  paginasPlanos(ctx).forEach(juntar);
  // A porta de quem trabalha por conta e MEI (D-125): o Espaço Negócio que já está no plano.
  juntar(paginaMei(ctx));
  juntar(paginaEmpresas(ctx));
  paginasAprender(ctx).forEach(juntar);
  paginasCalculadoras(ctx).forEach(juntar);
  paginasIndicadores(ctx).forEach(juntar);
  paginasNoticias(resumo.edicoes, ctx).forEach(juntar);
  const novidades = paginasNovidades(ctx);
  novidades.paginas.forEach(juntar);
  // Post sem fontes, com data inválida ou futura, ou com {{tema:...}} que não existe: aviso no console e problema que o --final recusa.
  avisos.push(...novidades.avisos);
  problemasFinais.push(...novidades.avisos);
  const ajuda = paginasAjuda(ctx);
  ajuda.paginas.forEach(juntar);
  juntar(paginaSeguranca(ctx));
  juntar(paginaSobre(ctx));
  juntar(paginaImprensa(ctx));
  // Os formulários (contato e Novidades por e-mail) são prontos e desligados: as páginas deles só existem com o interruptor ligado.
  paginasDosFormularios(ctx).forEach(juntar);
  juntar(paginaSuporte(ctx));
  for (const p of PAGINAS_LEGAIS) {
    const arquivo = path.join(legal, p.md);
    let md = null;
    if (fs.existsSync(arquivo)) {
      md = fs.readFileSync(arquivo, 'utf8');
      avisos.push(...avisosDeRedacao(md, `docs/legal/${p.md}`));
    } else avisos.push(`docs/legal/${p.md} ainda não existe: ${p.arquivo} sai como espaço reservado, com [A DEFINIR]`);
    const pg = paginaLegal(p, md, valores);
    avisos.push(...pg.avisos);
    // As seções 3.6 e 3.7 da política só podem existir com o formulário correspondente ligado (e vice-versa).
    problemasFinais.push(...pg.problemasFinais);
    juntar({ ...pg, arquivo: p.arquivo });
  }
  juntar(paginaLicencas(ctx));
  juntar(pagina404(ctx));

  for (const pg of paginas) {
    if (arquivos.has(pg.arquivo)) throw new Error(`duas páginas geram o mesmo arquivo: ${pg.arquivo}`);
    arquivos.set(pg.arquivo, pg.html);
    pendencias.set(pg.arquivo, pg.pendencias);
    for (const problema of problemasDeTitulos(pg.html)) avisos.push(`${pg.arquivo}: ${problema}`);
    const finais = problemasFinaisDaPagina(pg.arquivo, pg.html);
    problemasFinais.push(...finais);
    // Sem `--final` o gerador só avisa. Travessão, expressão proibida, título e link já viram aviso mais acima; entram aqui as marcas
    // de rascunho e de proposta, que de outro modo só apareceriam destacadas na página.
    avisos.push(...finais.filter((f) => /frase de rascunho|texto de proposta/.test(f)).map((f) => `o --final recusaria: ${f}`));
  }

  const preliminar = [...pendencias.values()].some((l) => l.length > 0);
  const dominio = dominioDe(valores);
  // O --final exige o domínio preenchido de propósito, mesmo que nenhum texto cite [DOMÍNIO]: sem ele, o site sai sem canonical, sem
  // sitemap, sem feed e sem endereço completo no Open Graph.
  if (!dominio) {
    const falta = '[DOMÍNIO] sem valor em site/dados-da-empresa.json: sem ele o site sai sem canonical, sem sitemap, sem feed de Novidades e sem endereço completo no Open Graph';
    problemasFinais.push(falta);
    avisos.push(`o --final recusaria: ${falta}`);
  } else if (!DOMINIO_VALIDO.test(dominio)) {
    const invalido = `[DOMÍNIO] "${valores['DOMÍNIO']}" em site/dados-da-empresa.json não parece um domínio (use algo como clarevo.com.br, sem https:// nem barra)`;
    problemasFinais.push(invalido);
    avisos.push(`o --final recusaria: ${invalido}`);
  }
  const css = fs.readFileSync(path.join(SITE_SRC, 'estilo.css'), 'utf8');
  arquivos.set('estilo.css', css);
  arquivos.set('_headers', CABECALHOS);
  // Indexar antes dos textos finais (D-131) só com domínio de verdade: sem domínio, o site ainda não é o publicado.
  arquivos.set('robots.txt', robots(preliminar && !(estado.indexar && dominio), dominio));
  if (dominio) arquivos.set('sitemap.xml', sitemap(paginas, dominio));
  // O feed só existe com domínio: sem ele os endereços seriam relativos e o RSS, inválido.
  if (novidades.feed) arquivos.set('novidades/feed.xml', novidades.feed);
  arquivos.set('ajuda/indice.json', `${JSON.stringify(ajuda.indice)}\n`);
  arquivos.set('ajuda/busca.js', ajuda.script);
  // As calculadoras: os scripts da página (site-src/calculadoras: o que inicia a página, as peças comuns e uma definição por calculadora) e o
  // núcleo, o mesmo código do core transpilado para o navegador.
  for (const nome of scriptsDasCalculadoras()) arquivos.set(`calculadoras/${nome}`, fs.readFileSync(path.join(SITE_SRC, 'calculadoras', nome), 'utf8'));
  for (const [nome, texto] of nucleo()) arquivos.set(nome, texto);
  // O painel de indicadores (D-106): pergunta uma vez ao próprio site e troca os números do retrato.
  arquivos.set(SCRIPT_DO_PAINEL, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DO_PAINEL), 'utf8'));
  // As notícias (D-117): a lista e a página de leitura perguntam uma vez ao próprio site (/api/noticias).
  arquivos.set(SCRIPT_DAS_NOTICIAS, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DAS_NOTICIAS), 'utf8'));
  // Os vídeos de uso do app (D-115): toca o vídeo que aparece na tela, pausa o que sai e faz do próprio vídeo o controle de pausar e tocar (D-115c).
  arquivos.set(SCRIPT_DOS_VIDEOS, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DOS_VIDEOS), 'utf8'));
  // O tema do site (D-115): no <head> de todas as páginas, antes do estilo.
  arquivos.set(SCRIPT_DO_TEMA, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DO_TEMA), 'utf8'));
  // "Neste mês" do início (D-143): mostra os temas do mês de hoje, lendo só o relógio do aparelho.
  arquivos.set(SCRIPT_DO_MES, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DO_MES), 'utf8'));
  // O botão "Copiar o endereço" da página do feed RSS (D-115).
  arquivos.set(SCRIPT_DE_COPIAR, fs.readFileSync(path.join(SITE_SRC, SCRIPT_DE_COPIAR), 'utf8'));
  // O kit de imprensa: SVG de docs/marca (sem mudança), os PNG que scripts/gerar-marca-imprensa.js desenha deles e as capturas originais.
  const imprensa = arquivosDaImprensa();
  avisos.push(...imprensa.avisos);
  for (const [nome, bytes] of imprensa.arquivos) arquivos.set(nome, bytes);
  // O worker do Cloudflare Pages (modo avançado): recebe só /api/contato, /api/newsletter, /api/indicadores e as duas rotas de notícias
  // (/api/noticias e /api/noticias/materia, desligadas sem NOTICIAS=ligado no painel); o resto vai para os arquivos estáticos.
  arquivos.set('_worker.js', workerDoSite(valores));
  arquivos.set('_routes.json', `${JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] })}\n`);
  // As fontes (27/11/2026): o site usa o WOFF2 (site-src/fontes, feito do TTF do app por `node scripts/gerar-fontes-site.js`); o TTF fica
  // como segunda opção do @font-face (quem lê WOFF2, todo navegador atual, nunca o baixa) e para o kit de imprensa, que oferece os arquivos.
  // TTF mudado sem refazer o WOFF2: aviso, e o --final recusa.
  for (const peso of PESOS_FONTE) {
    arquivos.set(`fontes/Manrope_${peso}.woff2`, ler(SITE_SRC, 'fontes', `Manrope_${peso}.woff2`));
    arquivos.set(`fontes/Manrope_${peso}.ttf`, ler(FONTES, `Manrope_${peso}.ttf`));
  }
  const dasFontes = require('../gerar-fontes-site').conferir();
  avisos.push(...dasFontes.map((p) => `o --final recusaria: ${p}`));
  problemasFinais.push(...dasFontes);
  arquivos.set('fontes/OFL.txt', ler(FONTES, 'OFL.txt'));
  arquivos.set('marca/clarevo-logotipo-reverso.svg', ler(MARCA, 'clarevo-logotipo-reverso.svg'));
  // Na impressão o cabeçalho fica sem fundo azul: entra o logotipo oficial de fundo claro, em vez de inverter as cores do reverso.
  arquivos.set('marca/clarevo-logotipo.svg', ler(MARCA, 'clarevo-logotipo.svg'));
  arquivos.set('marca/icone-app.png', ler(MARCA, 'icone-app-1024.png'));
  arquivos.set('favicon.svg', ler(MARCA, 'clarevo-simbolo.svg'));
  for (const [nome, bytes] of imagens.arquivos) arquivos.set(nome, bytes);
  for (const [nome, bytes] of videos.arquivos) arquivos.set(nome, bytes);
  const og = path.join(SITE_SRC, 'imagens', 'og-clarevo-1200x630.png');
  if (fs.existsSync(og)) arquivos.set('og/clarevo.png', fs.readFileSync(og));
  else avisos.push('site-src/imagens/og-clarevo-1200x630.png não existe: rode "node scripts/gerar-og-site.js"');

  const quebrados = linksQuebrados(arquivos);
  avisos.push(...quebrados);
  problemasFinais.push(...quebrados.map((q) => `link interno com problema em ${q}`));
  return { arquivos, avisos, pendencias, problemasFinais, valores, posts: novidades.posts, retrato: lidoRetrato.retrato, edicoes: resumo.edicoes, estado };
}

module.exports = { gerarSite, CABECALHOS, hojeEmBrasilia, DOMINIO_VALIDO };
