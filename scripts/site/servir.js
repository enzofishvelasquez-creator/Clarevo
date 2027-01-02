'use strict';
/**
 * Servidor local mínimo para o teste de navegador do site (`scripts/e2e-site.js`) e para as capturas: serve a pasta `site/` como o
 * Cloudflare Pages faz (`/x` abre `x.html`, `/pasta/` abre `pasta/index.html`, 404 com `404.html`, e redireciona com 308 os mesmos endereços
 * que o Pages redireciona, como `/x.html` e `/pasta`, desde 30/11/2026), aplica os cabeçalhos do
 * `_headers` (a política de segurança inclusive, para o navegador acusar qualquer violação, e a guarda longa de `/fontes/*`, `/imagens/*` e
 * `/marca/*` nos arquivos estáticos), responde pedidos de um pedaço (`Range`, 206, como o Pages faz com os vídeos) e, se houver `_worker.js` (modo avançado),
 * entrega a ele só o que o `_routes.json` manda (`include` menos `exclude`, com `*` no fim ou no meio, como o Pages; sem o arquivo, tudo),
 * com um `env.ASSETS` que devolve os arquivos estáticos. O resto sai direto dos arquivos, sem passar pelo worker. Sem pacote novo: só `node:http`.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { cabecalhosDoTexto, blocosDeCabecalhos } = require('./util');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/** Os cabeçalhos do bloco `/*` do `_headers`. */
function lerCabecalhos(pasta) {
  const arquivo = path.join(pasta, '_headers');
  return fs.existsSync(arquivo) ? cabecalhosDoTexto(fs.readFileSync(arquivo, 'utf8')) : {};
}

const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Os cabeçalhos dos outros blocos do `_headers` (como `/fontes/*`, com a guarda longa no navegador) que valem para um caminho, como o
 * Pages faz com os arquivos estáticos: uma função do caminho para `{ nome: valor }`.
 */
function lerCabecalhosPorCaminho(pasta) {
  const arquivo = path.join(pasta, '_headers');
  const blocos = fs.existsSync(arquivo) ? blocosDeCabecalhos(fs.readFileSync(arquivo, 'utf8')).filter((b) => b.padrao !== '/*') : [];
  const regras = blocos.map((b) => ({ re: new RegExp(`^${b.padrao.split('*').map(escRe).join('.*')}$`), cabecalhos: b.cabecalhos }));
  return (caminho) => Object.assign({}, ...regras.filter((r) => r.re.test(caminho)).map((r) => r.cabecalhos));
}

/**
 * As rotas do `_routes.json` como uma função: `true` se o caminho vai para o worker. `include` diz o que entra (padrão: tudo), `exclude`
 * tira de novo (e vale mais), e `*` casa com qualquer sequência. Sem o arquivo, o worker recebe tudo, como o Pages no modo avançado.
 */
function lerRotas(pasta) {
  const arquivo = path.join(pasta, '_routes.json');
  if (!fs.existsSync(arquivo)) return () => true;
  const { include = ['/*'], exclude = [] } = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const regra = (padrao) => new RegExp(`^${String(padrao).split('*').map(escRe).join('.*')}$`);
  const entra = include.map(regra);
  const sai = exclude.map(regra);
  return (caminho) => entra.some((r) => r.test(caminho)) && !sai.some((r) => r.test(caminho));
}

/** O arquivo de um caminho, como o Cloudflare Pages resolve: o próprio arquivo, `x.html` ou `x/index.html`. */
function resolverArquivo(pasta, caminho) {
  const limpo = decodeURIComponent(caminho).replace(/^\/+/, '');
  const candidatos = limpo === '' || limpo.endsWith('/') ? [`${limpo}index.html`] : [limpo, `${limpo}.html`, `${limpo}/index.html`];
  for (const c of candidatos) {
    const alvo = path.resolve(pasta, c);
    if (alvo.startsWith(path.resolve(pasta) + path.sep) && fs.existsSync(alvo) && fs.statSync(alvo).isFile() && !path.basename(alvo).startsWith('_')) return alvo;
  }
  return null;
}

/**
 * O endereço para onde o Cloudflare Pages redireciona um caminho (308), ou `null` (30/11/2026): `x.html` vai para `x`, `pasta/index.html`
 * e `pasta/index` para `pasta/`, a pasta sem a barra no fim para `pasta/`, e `x/` para `x` quando só existe `x.html`. Assim o teste do site
 * vê um link que passaria por um redirecionamento no ar, e a pasta de onde os links relativos partem é a mesma do Cloudflare.
 */
function redirecionamento(pasta, caminho) {
  let limpo;
  try {
    limpo = decodeURIComponent(caminho);
  } catch {
    return null;
  }
  const existe = (rel) => {
    const alvo = path.resolve(pasta, rel);
    return alvo.startsWith(path.resolve(pasta) + path.sep) && fs.existsSync(alvo) && fs.statSync(alvo).isFile() && !path.basename(alvo).startsWith('_');
  };
  const sem = limpo.replace(/^\/+/, '');
  if (/(^|\/)index(\.html)?$/.test(sem) && existe(sem.endsWith('.html') ? sem : `${sem}.html`)) return `/${sem.replace(/index(\.html)?$/, '')}`;
  if (sem.endsWith('.html') && existe(sem)) return `/${sem.slice(0, -'.html'.length)}`;
  if (sem !== '' && !sem.endsWith('/') && !existe(sem) && !existe(`${sem}.html`) && existe(`${sem}/index.html`)) return `/${sem}/`;
  if (sem.endsWith('/') && sem !== '' && !existe(`${sem}index.html`) && existe(`${sem.slice(0, -1)}.html`)) return `/${sem.slice(0, -1)}`;
  return null;
}

/** Quantos servidores este processo já subiu (para cada um carregar uma instância nova do worker). */
let servidores = 0;

/**
 * Sobe o servidor. `env`: as variáveis que o `_worker.js` recebe (nada, por padrão: as rotas de envio respondem 503). `hostDoSite`: põe em
 * `env.SITE_HOST` o endereço deste servidor (`127.0.0.1:porta`, que só se sabe depois de subir), para o worker aceitar os pedidos dele.
 * `fetchDoWorker`: o `fetch` que o worker usa para falar com Resend, Brevo e o Banco Central (um simulado nos testes; vale no processo todo
 * até `fechar`; com dois servidores de pé, feche na ordem inversa).
 * Devolve `{ url, fechar, pedidos, doWorker }`: `pedidos` são todos os pedidos (`GET /x`) e `doWorker`, só os que passaram pelo worker.
 * `fechar` para de aceitar conexões e fecha as que estiverem abertas (inclusive as que o navegador abriu e não usou).
 */
async function servir(pasta, { porta = 0, env = {}, hostDoSite = false, fetchDoWorker } = {}) {
  const cabecalhos = lerCabecalhos(pasta);
  const cabecalhosDoCaminho = lerCabecalhosPorCaminho(pasta);
  const noWorker = lerRotas(pasta);
  const variaveis = { ...env };
  const arquivoDoWorker = path.join(pasta, '_worker.js');
  // O worker é um módulo ES sem importações: entra por um endereço `data:`, sem o aviso do Node sobre pasta sem "type". Cada servidor
  // carrega o seu, como uma instância nova do worker na Cloudflare: o comentário com o número do servidor muda o endereço, e o Node não
  // reaproveita o módulo (nem a cópia de /api/indicadores que fica na memória dele) de um servidor anterior.
  servidores += 1;
  const fonteDoWorker = fs.existsSync(arquivoDoWorker) ? `${fs.readFileSync(arquivoDoWorker, 'utf8')}\n// servidor local ${servidores}\n` : null;
  const worker = fonteDoWorker ? (await import(`data:text/javascript;base64,${Buffer.from(fonteDoWorker).toString('base64')}`)).default : null;
  const pedidos = [];
  const doWorker = [];
  const estatico = (caminho, metodo, faixa = null) => {
    const arquivo = resolverArquivo(pasta, caminho);
    const naoAchou = !arquivo;
    const alvo = arquivo ?? path.join(pasta, '404.html');
    const tipo = TIPOS[path.extname(alvo)] || 'application/octet-stream';
    // Pedido de um pedaço (`Range: bytes=ini-fim`), como o navegador faz com os vídeos (D-114): 206 com o pedaço, como o Pages responde.
    const pedaco = !naoAchou && faixa ? /^bytes=(\d*)-(\d*)$/.exec(faixa) : null;
    if (pedaco && (pedaco[1] !== '' || pedaco[2] !== '')) {
      const total = fs.statSync(alvo).size;
      const ini = pedaco[1] === '' ? Math.max(0, total - Number(pedaco[2])) : Number(pedaco[1]);
      const fim = pedaco[1] === '' || pedaco[2] === '' ? total - 1 : Math.min(total - 1, Number(pedaco[2]));
      if (ini > fim || ini >= total) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } });
      const corpo = metodo === 'HEAD' ? null : fs.readFileSync(alvo).subarray(ini, fim + 1);
      return new Response(corpo, { status: 206, headers: { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${total}`, 'accept-ranges': 'bytes' } });
    }
    const corpo = metodo === 'HEAD' ? null : fs.readFileSync(alvo);
    return new Response(corpo, { status: naoAchou ? 404 : 200, headers: { 'content-type': tipo, ...(naoAchou ? {} : { 'accept-ranges': 'bytes' }) } });
  };
  // O worker chama o `fetch` global (Resend e Brevo). Nos testes ele é trocado pelo simulado enquanto o servidor estiver de pé, e
  // `fechar` devolve o original.
  const fetchOriginal = globalThis.fetch;
  if (fetchDoWorker) globalThis.fetch = fetchDoWorker;
  const servidor = http.createServer(async (q, r) => {
    try {
      const url = new URL(q.url, `http://${q.headers.host || 'localhost'}`);
      pedidos.push(`${q.method} ${url.pathname}`);
      const corpo = q.method === 'GET' || q.method === 'HEAD' ? undefined : await new Promise((ok) => {
        const partes = [];
        q.on('data', (d) => partes.push(d));
        q.on('end', () => ok(Buffer.concat(partes)));
      });
      const requisicao = new Request(url, { method: q.method, headers: q.headers, body: corpo, duplex: 'half' });
      let resposta;
      // Os blocos por caminho do `_headers` valem só para o que sai direto dos arquivos, e só quando o arquivo existe.
      let doCaminho = {};
      if (worker && noWorker(url.pathname)) {
        doWorker.push(`${q.method} ${url.pathname}`);
        resposta = await worker.fetch(requisicao, { ...variaveis, ASSETS: { fetch: (req) => Promise.resolve(estatico(new URL(req.url).pathname, req.method)) } });
      } else if ((q.method === 'GET' || q.method === 'HEAD') && redirecionamento(pasta, url.pathname)) {
        resposta = new Response(null, { status: 308, headers: { location: `${redirecionamento(pasta, url.pathname)}${url.search}` } });
      } else {
        resposta = estatico(url.pathname, q.method, q.headers.range || null);
        if (resposta.status === 200 || resposta.status === 206) doCaminho = cabecalhosDoCaminho(url.pathname);
      }
      const saida = { ...Object.fromEntries(resposta.headers), ...cabecalhos, ...doCaminho };
      r.writeHead(resposta.status, saida);
      r.end(Buffer.from(await resposta.arrayBuffer()));
    } catch (e) {
      r.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      r.end(String(e && e.stack ? e.stack : e));
    }
  });
  await new Promise((ok) => servidor.listen(porta, '127.0.0.1', ok));
  const { port } = servidor.address();
  if (hostDoSite) variaveis.SITE_HOST = `127.0.0.1:${port}`;
  return {
    url: `http://127.0.0.1:${port}`,
    pedidos,
    doWorker,
    fechar: () => {
      globalThis.fetch = fetchOriginal;
      // `close` só termina quando toda conexão termina. O navegador do roteiro às vezes deixa aberta uma conexão que nunca usou (aberta
      // por antecipação, sem pedido), e o Node não a fecha sozinho: o fechamento não terminava, e o roteiro ficava parado, sem usar
      // processador (02/01/2027, visto três vezes seguidas). Depois de parar de aceitar conexões, as que sobraram são fechadas: quem
      // chama `fechar` já terminou com este servidor.
      return new Promise((ok) => {
        servidor.close(ok);
        servidor.closeAllConnections();
      });
    },
  };
}

module.exports = { servir, lerCabecalhos, lerCabecalhosPorCaminho, lerRotas, resolverArquivo, redirecionamento };

// Para ver o site no computador (o site não abre direto do disco): `node scripts/site/servir.js [pasta]`, e abra o endereço que aparece.
// Sem variáveis, as rotas de envio respondem 503, como o site "pronto e desligado". A porta é a de `PORTA`, ou 8080.
if (require.main === module) {
  const pasta = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'site'));
  servir(pasta, { porta: Number(process.env.PORTA) || 8080 }).then(({ url }) => console.log(`site de ${pasta} em ${url}/ (Ctrl+C para parar)`));
}
