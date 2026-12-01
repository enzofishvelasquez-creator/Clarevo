'use strict';
/** O que o gerador confere nas páginas: links internos, marcas de rascunho e títulos. O `--final` recusa o que sobrar. */
const path = require('node:path');
const { problemasDeTitulos } = require('./texto');

/**
 * Todo endereço relativo (`href`, `src` e, desde a D-114, `srcset` das telas escuras e `poster` dos vídeos) de uma página, e se o arquivo e
 * a âncora existem entre os arquivos gerados.
 */
function linksQuebrados(arquivos) {
  const problemas = [];
  const paginas = [...arquivos.keys()].filter((k) => k.endsWith('.html'));
  const idsDe = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const nome of paginas) {
    const html = String(arquivos.get(nome));
    const enderecos = [...html.matchAll(/\s(href|src|srcset|poster)="([^"]*)"/g)].flatMap((m) => (m[1] === 'srcset' ? m[2].split(',').map((x) => x.trim().split(/\s+/)[0]) : [m[2]]));
    for (const endereco of enderecos) {
      const url = endereco.replace(/&amp;/g, '&');
      if (/^[a-z][a-z0-9+.-]*:/i.test(url)) continue;
      // O endereço pode trazer parâmetros (`?modo=emprestimo`, como nos temas de Aprender): o arquivo é o que vem antes.
      const [semAncora, ancora] = url.split('#');
      const alvo = semAncora.split('?')[0];
      // 30/11/2026: os links internos para páginas saem com o endereço limpo (`planos`, `ajuda/`), como o Cloudflare Pages serve. Um
      // `.html` num link interno passaria por um redirecionamento, e o Search Console lista a página como "Página com redirecionamento".
      if (alvo.endsWith('.html')) problemas.push(`${nome}: "${url}" é um link interno com ".html"; use o endereço limpo (sem ".html")`);
      // A pasta de onde o link parte é a mesma do arquivo: `aprender/x.html` é servida em `/aprender/x` e `ajuda/index.html` em `/ajuda/`.
      const bruto = alvo === '' ? nome : alvo.startsWith('/') ? path.posix.normalize(alvo.slice(1)) : path.posix.normalize(path.posix.join(path.posix.dirname(nome), alvo));
      const semBarra = bruto.replace(/\/+$/, '');
      const base = semBarra === '.' ? '' : semBarra;
      const pasta = alvo !== '' && (alvo.endsWith('/') || base === '');
      // Como o Cloudflare Pages resolve: `pasta/` é `pasta/index.html`; `x` é o arquivo `x`, `x.html` ou `x/index.html`.
      const candidatos = pasta ? [`${base === '' ? '' : `${base}/`}index.html`] : [base, `${base}.html`, `${base}/index.html`];
      const destino = candidatos.find((c) => arquivos.has(c));
      if (!destino) {
        // `x/` quando só existe `x.html`: o Cloudflare redireciona `/x/` para `/x`.
        if (pasta && base !== '' && arquivos.has(`${base}.html`)) problemas.push(`${nome}: "${url}" passa por um redirecionamento; use o endereço sem a barra no fim`);
        else problemas.push(`${nome}: "${url}" aponta para um arquivo que não existe`);
        continue;
      }
      // Os outros endereços que o Cloudflare responde com um redirecionamento (308): a pasta sem a barra no fim (`/ajuda` para `/ajuda/`)
      // e o `index` escrito (`/ajuda/index` e `/index` para a pasta).
      if (!pasta && destino === `${base}/index.html`) problemas.push(`${nome}: "${url}" passa por um redirecionamento; use o endereço da pasta, com a barra no fim`);
      else if (!pasta && path.posix.basename(base) === 'index') problemas.push(`${nome}: "${url}" passa por um redirecionamento; use o endereço da pasta, com a barra no fim`);
      if (ancora && destino.endsWith('.html') && !idsDe(String(arquivos.get(destino))).has(ancora)) problemas.push(`${nome}: "${url}" aponta para uma âncora que não existe`);
    }
  }
  return problemas;
}

/**
 * O que ainda marca um texto como rascunho, além dos marcadores. No modo normal só vira aviso; o `--final` recusa. Os padrões de
 * proposta cobrem o texto corrido ("Proposta: ...") que o advogado precisa resolver; a marca padrão de proposta é `[PROPOSTA: ...]`,
 * tratada como os outros marcadores. A frase de rascunho aceita as duas formas do artigo (`d[ao]`): os rascunhos de `docs/legal`
 * continuam com o advogado na forma antiga, no feminino.
 */
const MARCAS_DE_RASCUNHO = [
  { re: /Rascunho preparado pela equipe d[ao] Clarevo/i, motivo: 'frase de rascunho ("Rascunho preparado pela equipe do Clarevo para revisão jurídica. Não é parecer jurídico.")', visivel: true },
  { re: /\b[Pp]ropostas?\s*:/, motivo: 'texto de proposta ("Proposta:")', visivel: true },
  { re: /propostas?,?\s+ainda\s+sem\s+confirma/i, motivo: 'texto de proposta ("proposta, ainda sem confirmação")', visivel: true },
  { re: /[\u2013\u2014]/, motivo: 'travessão (a redação do produto não usa)', visivel: false },
  { re: /faz\w*\s+sentido/i, motivo: 'expressão proibida pela orientação do projeto', visivel: false },
];

/** O texto que a pessoa lê (sem etiquetas, estilo, script nem título do navegador), com espaços simples. */
function textoVisivel(html) {
  return html
    .replace(/<(style|title|script)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

/** Problemas de uma página que o `--final` não aceita: marcas de rascunho e de proposta, travessão e título fora de ordem. */
function problemasFinaisDaPagina(nome, html) {
  const problemas = [];
  const visivel = textoVisivel(html);
  for (const { re, motivo, visivel: soVisivel } of MARCAS_DE_RASCUNHO) {
    const alvo = soVisivel ? visivel : html;
    const m = re.exec(alvo);
    if (m) {
      const trecho = alvo.slice(Math.max(0, m.index - 20), m.index + m[0].length + 30).replace(/\s+/g, ' ').trim();
      problemas.push(`${nome}: ${motivo}, em "...${trecho}..."`);
    }
  }
  for (const problema of problemasDeTitulos(html)) problemas.push(`${nome}: ${problema}`);
  return problemas;
}

module.exports = { linksQuebrados, MARCAS_DE_RASCUNHO, textoVisivel, problemasFinaisDaPagina };
