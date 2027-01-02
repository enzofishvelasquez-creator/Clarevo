/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/contrast';
import { formatDateBR, formatMonthName } from '../src/dates';
import { GOALS_TEXT, GOAL_DEADLINE_SHORTCUTS, GOAL_MILESTONES } from '../src/goals';
import { GUIDE_ENTRIES } from '../src/guide';
import { INVESTMENT_TEXT } from '../src/investments';
import { LEARN_SECTIONS, LEARN_UI_TEXT, SEASONAL_CALENDAR, SEASONAL_TEXT, publishedTopics, relatedTopics } from '../src/learn';
import { ACCESS_TEXT, PLAN_NAME, PLAN_PERIOD_DEFAULT, PLAN_PERIOD_ORDER, PLAN_PERIOD_PRICE_CENTS, PLAN_PERIOD_TEXT, SUBSCRIBE_OPEN, SUBSCRIPTION_SCREEN_TEXT, planPeriodPriceAmount, planPriceAmount } from '../src/plano';
import { formatBRL } from '../src/money';
import { HOME_SCREEN_STEPS, HOME_SCREEN_TEXT } from '../src/tela-inicial';
import { SITE_CALCULATORS } from '../src/calculators';
import { INDICADORES_TEXT, INDICADOR_IDS, exibirIndicador, type RetratoIndicadores } from '../src/indicadores';
import { GLOSSARIO, INDICADORES_REVIEWED_ON, PAGINAS_INDICADORES, explicacoesDeMercado } from '../src/indicadores/conteudo';
import { FONTES_NOTICIAS, NOTICIAS_TEXT, fontesParaLer } from '../src/noticias/fontes';
import { DEFAULT_ACCOUNT_NAME } from '../src/accounts';
import { readWhatsAppMessage, whatsappOutcomeReply } from '../src/whatsapp';

/**
 * Site público (D-064 e D-065, `docs/22_SITE.md`): `scripts/gerar-site.js` gera o site em `site/` a partir de `docs/legal/*.md`, do
 * catálogo de Aprender e do guia de uso do `packages/core`, do conteúdo próprio de `site-src/` e dos modelos de `scripts/site/`. O
 * teste confere o conversor de Markdown; que as páginas gravadas estão em dia; a redação (sem travessão nem a expressão proibida);
 * a ausência de recurso de fora; a estrutura (um `h1`, títulos sem pular nível, links internos); que cada tema publicado de Aprender
 * tem página com o texto do catálogo, a data de revisão e as fontes; a Ajuda e a busca; as Novidades e o feed; os dados
 * estruturados; as capturas; o contraste das cores (a regra de `src/contrast.ts`); a recusa de `--final` enquanto sobrar marcador;
 * a imagem de compartilhamento e o gráfico de recursos do Google Play.
 */
/** A razão social como aparece no site gravado: o valor de `site/dados-da-empresa.json` ou, vazio, o marcador. */
function dadoDoSite(nome: string): string {
  const dados = JSON.parse(readFileSync(join(SITE, 'dados-da-empresa.json'), 'utf8')) as Record<string, string>;
  return dados[nome] || `[${nome}]`;
}
function razaoSocialDoSite(): string {
  return dadoDoSite('RAZÃO SOCIAL');
}

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SITE = join(ROOT, 'site');
const SCRIPT = join(ROOT, 'scripts', 'gerar-site.js');
/** Frases que a comunicação de bem-estar financeiro não pode usar (Playbook v2.2, "Bem-estar financeiro e saúde mental" e "Proposta empresarial e comunicação sobre NR 1"). */
const PROMESSAS_PROIBIDAS = /ninguém prospera no caos|não adianta fazer terapia|acaba com a ansiedade|app certificado|redução garantida de afastamentos|sua empresa adequada/i;
const require = createRequire(import.meta.url);

interface GerarOpcoes {
  legal?: string;
  dados?: Record<string, string | boolean>;
  arquivoDados?: string;
  referencia?: string;
  novidades?: string;
  retrato?: unknown;
  noticias?: string;
  /** As chaves que trocam as do estado do produto (`ESTADO_DO_PRODUTO`), como no `--estado`. */
  estado?: Record<string, unknown>;
}
interface Gerado {
  arquivos: Map<string, string | Buffer>;
  avisos: string[];
  pendencias: Map<string, string[]>;
  problemasFinais: string[];
  posts: { arquivo: string; data: string; titulo: string; autoria: string; fontes: unknown[] }[];
  retrato: RetratoIndicadores;
  edicoes: { data: string; arquivo: string }[];
}
const gerador = require(SCRIPT) as {
  MARCADORES: string[];
  HOSTS_DE_LINK_PERMITIDOS: string[];
  markdownParaHtml: (md: string, opcoes?: Record<string, unknown>) => string;
  titulosDoMarkdown: (md: string, opcoes?: Record<string, unknown>) => { nivel: number; texto: string; id: string }[];
  separarTitulo: (md: string) => { titulo: string | null; corpo: string };
  problemasDeTitulos: (html: string) => string[];
  pendenciasDoTexto: (texto: string, valores?: Record<string, string>) => string[];
  slug: (texto: string) => string;
  lerDados: (arquivo: string) => { dados: Record<string, string>; avisos: string[] };
  gerarSite: (opcoes?: GerarOpcoes) => Gerado;
  linksQuebrados: (arquivos: Map<string, string | Buffer>) => string[];
};
const conteudo = require(join(ROOT, 'scripts', 'site', 'conteudo.js')) as {
  lerCabecalho: (t: string) => { meta: Record<string, string | string[]>; corpo: string };
  lerPosts: (pasta: string, opcoes?: { referencia?: string | null }) => { posts: { arquivo: string; data: string }[]; problemas: string[] };
  dataExiste: (iso: string) => boolean;
  lerPerguntas: (arquivo: string) => { pergunta: string; tema: string; id: string; resposta: string }[];
};
const png = require(join(ROOT, 'scripts', 'site', 'png.js')) as {
  decodificar: (b: Buffer) => { largura: number; altura: number; rgb: Buffer };
  dimensoes: (b: Buffer) => { largura: number; altura: number; tipoCor: number };
  reduzir: (i: { largura: number; altura: number; rgb: Buffer }, l: number) => { largura: number; altura: number; rgb: Buffer };
  codificar: (i: { largura: number; altura: number; rgb: Buffer }, o?: { paleta?: boolean }) => Buffer;
};
const { markdownParaHtml, MARCADORES } = gerador;

/**
 * Um retrato dos indicadores (D-106) para os testes que pedem um site sem pendência: números fictícios, do dia da referência dos posts. O
 * repositório não tem retrato (a rede deste ambiente não alcança o Banco Central), e sem ele o `--final` recusa.
 */
const RETRATO_DE_TESTE: RetratoIndicadores = {
  consultadoEm: '2026-11-27T16:00:00.000Z',
  valores: {
    selic: { valor: 12.25, data: '2026-11-12' },
    cdi: { valor: 12.15, data: '2026-11-11', dia: 0.045877 },
    ipca: { valor: 4.1, data: '2026-10-01', mes: 0.3 },
    poupanca: { valor: 0.6512, data: '2026-11-12', fim: '2026-12-12' },
    ptax: { valor: 5.1234, data: '2026-11-11' },
  },
};
const DIR_DO_RETRATO = mkdtempSync(join(tmpdir(), 'clarevo-retrato-'));
const ARQUIVO_DO_RETRATO = join(DIR_DO_RETRATO, 'retrato.json');
writeFileSync(ARQUIVO_DO_RETRATO, JSON.stringify(RETRATO_DE_TESTE));
afterAll(() => rmSync(DIR_DO_RETRATO, { recursive: true, force: true }));

/**
 * O gerador é puro: o resultado com os dados do repositório é calculado uma vez e vale para todos os grupos de teste. Com opções (um caso
 * de teste), entra o retrato de teste, a não ser que o caso traga outro.
 */
let geradoDoRepositorio: Gerado | null = null;
const gerarSite = (opcoes?: GerarOpcoes): Gerado => {
  if (opcoes) return gerador.gerarSite({ retrato: RETRATO_DE_TESTE, ...opcoes });
  geradoDoRepositorio ??= gerador.gerarSite();
  return geradoDoRepositorio;
};

// O mesmo `esc` do gerador (scripts/site/texto.js), com o espaço fixo entre "R$" e o valor (12/11/2026).
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/R\$ (?=\d)/g, 'R$\u00a0');

/** Os temas de Aprender que viram página: publicados, não legados, das seções organizar, juros e tempo. */
const TEMAS_DO_SITE = publishedTopics().filter((t) => !t.legacy && ['organizar', 'juros', 'tempo'].includes(t.section));
const TEMAS_DA_AJUDA = ['comecar', 'organizar', 'contas', 'familia', 'negocio', 'beneficio', 'privacidade', 'conta'];
const POSTS_INICIAIS = [
  'novidades/2026-10-23-conheca-a-clarevo.html',
  'novidades/2026-10-23-13o-salario-quando-cai-e-como-se-organizar.html',
  'novidades/2026-10-23-como-a-empresa-oferece-a-clarevo-sem-ver-suas-financas.html',
];
/** O texto de novembro de 2026, com o que chegou ao app (aba Investir, metas, Multa e juros com a fatura e as cinco abas). */
const POST_DE_NOVEMBRO = 'novidades/2026-11-12-o-que-chegou-ao-app-em-novembro.html';
/** Os textos de 27/11/2026, da sessão de redes (D-130): janeiro (volta às aulas e contas do ano) e as assinaturas do mês. */
const POSTS_DE_27_DE_NOVEMBRO = [
  'novidades/2026-11-27-janeiro-chega-antes-matricula-material-e-contas-do-ano.html',
  'novidades/2026-11-27-as-assinaturas-do-mes-quanto-somam-e-quando-revisar.html',
];
const POSTS = [...POSTS_INICIAIS, POST_DE_NOVEMBRO, ...POSTS_DE_27_DE_NOVEMBRO];
/**
 * A data de referência dos posts nos testes: a do post mais novo do repositório (nenhum post pode ter data depois dela). Um post novo
 * pede a data dele aqui; o dia seguinte serve para o caso do post com data futura.
 */
const REFERENCIA_DOS_POSTS = '2026-11-27';
const DIA_SEGUINTE = '2026-11-28';
const PAGINAS_BASE = [
  'index.html',
  'comece.html',
  'app/index.html',
  // A versão web (D-128, 26/11/2026).
  'web.html',
  'planos.html',
  'planos/individual.html',
  'planos/familia.html',
  // A porta de quem trabalha por conta e MEI (D-125, 25/11/2026).
  'mei.html',
  'empresas/index.html',
  'aprender/index.html',
  'aprender/agenda.html',
  'novidades/index.html',
  'novidades/como-escrevemos.html',
  'ajuda/index.html',
  ...TEMAS_DA_AJUDA.map((t) => `ajuda/${t}.html`),
  'seguranca.html',
  'sobre.html',
  'suporte.html',
  'privacidade.html',
  'termos.html',
  'excluir-conta.html',
  'versoes.html',
  'licencas.html',
  '404.html',
];
/** As dez calculadoras do app (D-066), na ordem do catálogo, as duas que só o site mostra (D-106) e o índice delas. */
const CALCULADORAS = ['antes-de-financiar', 'parcelado-ou-a-vista', 'custo-por-ano', 'custo-da-divida', 'quitar-antes', 'multa-e-juros', 'plano-dividas', 'reserva', 'juntar-para-objetivo', 'dividir-contas', 'juros-compostos', 'rendimento-cdi'];
const PAGINAS_DE_CALCULADORAS = ['calculadoras/index.html', ...CALCULADORAS.map((c) => `calculadoras/${c}.html`)];
/** As páginas de mercado (D-106): o painel, uma por indicador, o glossário e as duas explicações. */
const PAGINAS_DE_MERCADO = [
  'indicadores/index.html',
  'indicadores/selic-hoje.html',
  'indicadores/cdi-hoje.html',
  'indicadores/ipca-12-meses.html',
  'indicadores/rendimento-da-poupanca.html',
  'indicadores/dolar-ptax-hoje.html',
  'indicadores/glossario.html',
  'indicadores/quando-a-selic-muda.html',
  'indicadores/como-ler-o-ipca.html',
  // As notícias de fontes públicas (D-117): a lista e a página de leitura, sempre geradas (as rotas é que ligam).
  'noticias/index.html',
  'noticias/materia.html',
];
/**
 * As páginas fora do mapa do site e com `noindex` mesmo com tudo preenchido: a 404, a página de leitura das notícias (o texto é da fonte) e,
 * enquanto as notícias estão desligadas (`noticiasLigadas: false` em `scripts/site/config.js`, revisão independente da D-131), a lista de
 * notícias, que só diz "Em breve".
 */
const SEM_INDEXAR = ['404.html', 'noticias/materia.html', 'noticias/index.html'];
const PAGINAS = [...PAGINAS_BASE, 'imprensa.html', ...PAGINAS_DE_CALCULADORAS, ...PAGINAS_DE_MERCADO, ...TEMAS_DO_SITE.map((t) => `aprender/${t.slug}.html`), ...POSTS];
/**
 * As páginas do menu principal (a página atual é marcada com aria-current). Desde 25/11/2026 (D-125), Planos e a página do MEI entraram;
 * "Início" saiu (o logotipo leva ao início) e Novidades ficou no rodapé. Desde 26/11/2026 (D-128), "Na web" (`web.html`). Desde a D-129,
 * "Segurança" saiu (continua no rodapé e na faixa de confiança das capas).
 */
const NO_MENU = ['app/index.html', 'web.html', 'planos.html', 'mei.html', 'empresas/index.html', 'aprender/index.html', 'calculadoras/index.html', 'ajuda/index.html'];

const VAZIOS = Object.fromEntries(MARCADORES.map((m) => [m, '']));
const PREENCHIDOS: Record<string, string> = {
  'RAZÃO SOCIAL': 'Empresa Exemplo Ltda',
  CNPJ: '00.000.000/0001-00',
  ENDEREÇO: 'Rua Exemplo, 1, Rio de Janeiro',
  'E-MAIL DE PRIVACIDADE': 'privacidade@exemplo.test',
  'E-MAIL DE SUPORTE': 'suporte@exemplo.test',
  'E-MAIL DE CONTATO': 'contato@exemplo.test',
  DOMÍNIO: 'exemplo.test',
  'DATA DE VIGÊNCIA': '1 de janeiro de 2027',
};
const PROIBIDO_TRAVESSAO = /[\u2013\u2014]/;
const PROIBIDO_EXPRESSAO = /faz\w*\s+sentido/i;

/** Texto de exemplo com um caso de cada elemento do conversor, marcadores e trechos que o escape precisa segurar. */
const EXEMPLO = `# Política de exemplo

> Vigência a partir de [DATA DE VIGÊNCIA].

O **Clarevo** é de [RAZÃO SOCIAL], CNPJ [CNPJ], em [ENDEREÇO]. Escreva para [E-MAIL DE PRIVACIDADE] ou veja *o suporte*, \`código\` e __negrito__.

## 1. Dados

### 1.1 O que guardamos

- E-mail e senha
- Nome
  - Só o primeiro nome
- Preferências

1. Primeiro
2. Segundo
3. Veja os [termos](termos-de-uso.md#quem-pode-usar) e a [exclusão](exclusao-de-conta.md)

| Dado | Para quê | Prazo |
|---|:-:|--:|
| E-mail | Entrar | Até a exclusão |
| Nota | Evitar repetição | [A DEFINIR: prazo] |

## 2. Contato

Fale com [a lei](https://www.planalto.gov.br/lei) ou com [o suporte](mailto:[E-MAIL DE SUPORTE]).

Texto com <script>alert(1)</script> & "aspas" e [javascript:alert(1)](javascript:alert(1)).

\`\`\`
bloco <b>cru</b>
\`\`\`

---

Texto final.
`;
const TERMOS = '# Termos de exemplo\n\n## 1. Quem pode usar\n\nPessoas com 18 anos ou mais.\n';
const EXCLUSAO = '# Excluir conta de exemplo\n\n## Como excluir\n\nNo app, abra Conta.\n';
const VERSOES = '# Versões de exemplo\n\n## Versão 1\n\nA primeira versão.\n';

function pastaDeExemplo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'clarevo-site-'));
  writeFileSync(join(dir, 'politica-de-privacidade.md'), EXEMPLO);
  writeFileSync(join(dir, 'termos-de-uso.md'), TERMOS.replace('## 1. Quem pode usar', '## Quem pode usar'));
  writeFileSync(join(dir, 'exclusao-de-conta.md'), EXCLUSAO);
  writeFileSync(join(dir, 'versoes.md'), VERSOES);
  return dir;
}

const texto = (v: string | Buffer | undefined): string => (typeof v === 'string' ? v : v ? v.toString('utf8') : '');

/**
 * Endereço limpo de uma página, como o Cloudflare Pages serve (30/11/2026): `x.html` é `x`, `pasta/index.html` é `pasta/`, `index.html` é
 * `./` (ou `/` a partir da raiz). Outros arquivos ficam como estão.
 */
function limpo(u: string): string {
  const [semAncora, ancora] = u.split('#') as [string, string | undefined];
  const [c, consulta] = semAncora.split('?') as [string, string | undefined];
  let r = c;
  if (c === 'index.html') r = './';
  else if (c === '/index.html') r = '/';
  else if (c.endsWith('/index.html')) r = c.slice(0, -'index.html'.length);
  else if (c.endsWith('.html')) r = c.slice(0, -'.html'.length);
  if (consulta !== undefined) r += `?${consulta}`;
  return ancora !== undefined ? `${r}#${ancora}` : r;
}

/** Caminho de um arquivo do site visto de uma página: relativo, e a partir da raiz na 404; uma página sai com o endereço limpo. */
function visto(de: string, para: string): string {
  if (de === '404.html') return limpo(`/${para}`);
  return limpo(posix.relative(posix.dirname(de), para) || posix.basename(para));
}

/** O que o `--final` imprime como pendência: os marcadores por página e os problemas de texto. */
function razoesFinais(g: Gerado): string[] {
  return [...[...g.pendencias].flatMap(([p, l]) => l.map((m) => `${p}: ${m}`)), ...g.problemasFinais];
}

/** XML bem formado: declaração, etiquetas abertas e fechadas na ordem, atributos entre aspas e entidades válidas. */
function problemasDeXml(xml: string): string[] {
  const erros: string[] = [];
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) erros.push('sem a declaração XML');
  const corpo = xml.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const pilha: string[] = [];
  let ultimo = 0;
  const entreOk = (t: string) => !/[<>]/.test(t) && !/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(t);
  for (const m of corpo.matchAll(/<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/g)) {
    if (!entreOk(corpo.slice(ultimo, m.index))) erros.push(`texto inválido antes de ${m[0].slice(0, 40)}`);
    ultimo = (m.index ?? 0) + m[0].length;
    if (m[1]) {
      const topo = pilha.pop();
      if (topo !== m[2]) erros.push(`fecha ${m[2]}, mas estava aberto ${topo}`);
    } else if (!m[4]) pilha.push(m[2]!);
  }
  if (!entreOk(corpo.slice(ultimo))) erros.push('texto inválido no fim');
  if (pilha.length) erros.push(`sem fechar: ${pilha.join(', ')}`);
  return erros;
}

const hostsPermitidos = (dominio: string): string[] => [...gerador.HOSTS_DE_LINK_PERMITIDOS, 'schema.org', ...(dominio ? [dominio] : [])];

/** As verificações que valem para qualquer conjunto de páginas geradas (as gravadas em `site/` e as do texto de exemplo). */
function verificarPaginas(arquivos: Map<string, string | Buffer>, dominio: string, paginas: string[] = PAGINAS_BASE, opcoes: { formularios?: string[] } = {}) {
  const hosts = hostsPermitidos(dominio);
  const prefixoDe = (nome: string) => visto(nome, 'estilo.css').replace('estilo.css', '');
  for (const nome of paginas) {
    const html = texto(arquivos.get(nome));
    const noAjuda = nome.startsWith('ajuda/');
    expect(html.length, nome).toBeGreaterThan(500);
    expect(html, nome).toMatch(/^<!doctype html>\n<html lang="pt-BR">/);
    expect(html, `${nome}: travessão`).not.toMatch(PROIBIDO_TRAVESSAO);
    expect(html, `${nome}: expressão proibida`).not.toMatch(PROIBIDO_EXPRESSAO);
    // Os códigos das decisões internas do projeto (D-011, D-053) não são conteúdo público: fontes do tipo `clarevo` saem como "Regra do próprio Clarevo".
    expect(html, `${nome}: código de decisão interna`).not.toMatch(/\bD-\d{3}\b/);
    // Sem cookies e sem nada que rastreie: os únicos scripts são os dados estruturados (que não executam), a busca da Ajuda e o módulo das
    // calculadoras (que só faz a conta no navegador, com o núcleo de js/nucleo/).
    const noCalc = /^calculadoras\/[a-z-]+\.html$/.test(nome) && nome !== 'calculadoras/index.html';
    // D-106: o painel e as páginas de indicador têm o script do painel, que pergunta uma vez ao próprio site (/api/indicadores).
    const noPainel = /^indicadores\/(index|selic-hoje|cdi-hoje|ipca-12-meses|rendimento-da-poupanca|dolar-ptax-hoje)\.html$/.test(nome);
    // D-117: a lista e a página de leitura das notícias têm o script delas, que pergunta uma vez ao próprio site (/api/noticias).
    const nasNoticias = /^noticias\/(index|materia)\.html$/.test(nome);
    // D-115: a página inicial e O app têm o script dos vídeos (js/videos.js), que toca e pausa os vídeos e não pede nada a ninguém.
    // Desde 27/11/2026, também Use no navegador (web.html), com os vídeos do computador.
    const comVideos = ['index.html', 'app/index.html', 'web.html'].includes(nome);
    for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
      const ld = /^\s*type="application\/ld\+json"\s*$/.test(m[1]!);
      const busca = noAjuda && /^\s*src="busca\.js"\s+defer\s*$/.test(m[1]!);
      const calculadora = noCalc && /^\s*type="module"\s+src="calculadora\.js"\s*$/.test(m[1]!);
      const painel = noPainel && /^\s*src="painel\.js"\s+defer\s*$/.test(m[1]!);
      const noticias = nasNoticias && /^\s*src="noticias\.js"\s+defer\s*$/.test(m[1]!);
      const videos = comVideos && /^\s*src="(\.\.\/)?js\/videos\.js"\s+defer\s*$/.test(m[1]!);
      // D-115: "Indicadores de hoje" na página inicial usa o script do painel; a página do feed RSS, o botão de copiar o endereço.
      const painelNoInicio = nome === 'index.html' && /^\s*src="indicadores\/painel\.js"\s+defer\s*$/.test(m[1]!);
      const copiar = nome === 'novidades/rss.html' && /^\s*src="\.\.\/js\/copiar\.js"\s+defer\s*$/.test(m[1]!);
      // D-143: "Neste mês" na página inicial (js/neste-mes.js, que lê só o mês do relógio do aparelho).
      const nesteMes = nome === 'index.html' && /^\s*src="js\/neste-mes\.js"\s+defer\s*$/.test(m[1]!);
      // D-115: o tema do site em todas as páginas, no <head>, sem defer (marca o <html> antes de a página aparecer).
      const tema = /^\s*src="(\/|(\.\.\/)*)js\/tema\.js"\s*$/.test(m[1]!);
      expect(ld || busca || calculadora || painel || noticias || videos || painelNoInicio || copiar || nesteMes || tema, `${nome}: script não permitido: ${m[0]}`).toBe(true);
    }
    expect(html, `${nome}: manipulador de evento`).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html, `${nome}: atributo style (a política de segurança não permite)`).not.toMatch(/\sstyle\s*=/i);
    expect(html, `${nome}: iframe ou objeto`).not.toMatch(/<(iframe|object|embed|audio)\b/i);
    // Vídeos (D-114 e D-115): só na página inicial, em O app e, desde 27/11/2026, em Use no navegador, do próprio site, sem controles de
    // player e sem `autoplay` (quem toca e pausa é js/videos.js, só com o vídeo na tela), sem som, em repetição e sem baixar nada antes de
    // aparecer.
    if (!['index.html', 'app/index.html', 'web.html'].includes(nome)) expect(html, `${nome}: vídeo fora da página inicial, de O app e de Use no navegador`).not.toMatch(/<video\b/i);
    for (const v of html.matchAll(/<video\b[^>]*>/gi)) {
      expect(v[0], `${nome}: vídeo`).toMatch(/^<video muted loop playsinline preload="none" width="\d+" height="\d+" poster="[^"]+\.png" aria-labelledby="[^"]+" aria-describedby="[^"]+">$/);
      expect(v[0], `${nome}: vídeo com controles ou autoplay`).not.toMatch(/\s(controls|autoplay)\b/);
    }
    // Formulário só nas páginas que o interruptor liga (D-066), e sempre um POST para o próprio site.
    if (opcoes.formularios?.includes(nome)) {
      for (const m of html.matchAll(/<form\b[^>]*>/gi)) expect(m[0], `${nome}: formulário`).toMatch(/^<form class="formulario" method="post" action="\/api\/(contato|newsletter)">$/);
    } else expect(html, `${nome}: formulário`).not.toMatch(/<form\b/i);
    for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
      const campoDeFormulario = opcoes.formularios?.includes(nome) && /type="(text|email|checkbox)"/.test(m[0]);
      const enderecoDoFeed = nome === 'novidades/rss.html' && /^<input id="rss-endereco" type="text" readonly /.test(m[0]);
      const temaDoSite = /^<input type="radio" name="tema-site" value="(aparelho|claro|escuro)">$/.test(m[0]);
      // D-137: a escolha "Mensal" ou "Anual" dos cartões dos planos, só CSS, no início e em planos.html (fora de formulário: não envia nada).
      const periodoDosPlanos = ['index.html', 'planos.html'].includes(nome) && /^<input type="radio" name="periodo-dos-planos" value="(mensal|anual)"(?: checked)?>$/.test(m[0]);
      expect(campoDeFormulario || enderecoDoFeed || temaDoSite || periodoDosPlanos || (noAjuda && /type="search"/.test(m[0])), `${nome}: campo que não é a busca da Ajuda nem de um formulário ligado: ${m[0]}`).toBe(true);
    }
    // Recursos (src, link, preload) só locais; links de texto só para o app, as fontes citadas no catálogo, o domínio da empresa e as páginas oficiais.
    for (const m of html.matchAll(/<(?:img|link|source|script)\b[^>]*\s(?:src|href)="(https?:)?\/\/[^"]*"/gi)) {
      if (!/rel="canonical"/.test(m[0])) expect.fail(`${nome}: recurso de fora em ${m[0]}`);
    }
    for (const m of html.matchAll(/https?:\/\/([^\s"'<>/\\]+)/g)) expect(hosts, `${nome}: ${m[0]}`).toContain(m[1]);
    for (const m of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) expect(m[0], `${nome}: link externo sem noopener`).toContain('noopener');
    // Estrutura.
    expect(html.match(/<h1[\s>]/g)?.length, `${nome}: h1`).toBe(1);
    expect(gerador.problemasDeTitulos(html), nome).toEqual([]);
    expect(html.match(/<main\b/g)?.length, `${nome}: main`).toBe(1);
    expect(html, `${nome}: link para pular`).toContain('<a class="pular" href="#conteudo">Pular para o conteúdo</a>');
    expect(html, `${nome}: viewport`).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html, `${nome}: cookie ou analytics`).not.toMatch(/gtag|pixel|google-analytics/i);
    const titulo = /<title>([^<]+)<\/title>/.exec(html)?.[1] ?? '';
    expect(titulo.length, `${nome}: título`).toBeGreaterThan(4);
    expect(titulo.length, `${nome}: título longo demais (${titulo})`).toBeLessThanOrEqual(80);
    const descricao = /<meta name="description" content="([^"]+)">/.exec(html)?.[1] ?? '';
    expect(descricao.length, `${nome}: descrição`).toBeGreaterThanOrEqual(40);
    // Até 160 caracteres, que é o que as buscas costumam mostrar (a de um tema ou de um post maior é cortada no fim de uma palavra).
    expect(descricao.length, `${nome}: descrição longa demais (${descricao.length})`).toBeLessThanOrEqual(160);
    expect(html, `${nome}: Open Graph`).toContain('<meta property="og:title"');
    expect(html, `${nome}: favicon`).toContain(`<link rel="icon" href="${visto(nome, 'favicon.svg')}" type="image/svg+xml">`);
    expect(html, `${nome}: estilo`).toContain(`<link rel="stylesheet" href="${visto(nome, 'estilo.css')}">`);
    expect(html, `${nome}: logotipo oficial no cabeçalho`).toMatch(/<header class="topo">[\s\S]*<img src="[^"]*marca\/clarevo-logotipo-reverso\.svg" alt="[^"]+"/);
    // Imagens: texto alternativo (só o logotipo decorativo do rodapé é vazio, dentro de um link com nome) e tamanho declarado.
    for (const img of html.matchAll(/<img\b[^>]*>/g)) {
      expect(img[0], `${nome}: imagem sem alt`).toMatch(/\salt="/);
      expect(img[0], `${nome}: imagem sem tamanho`).toMatch(/\swidth="\d+"/);
      expect(img[0], `${nome}: imagem sem altura`).toMatch(/\sheight="\d+"/);
      if (!/rodape-marca/.test(html.slice(Math.max(0, (img.index ?? 0) - 200), img.index))) expect(img[0], `${nome}: alt vazio`).toMatch(/\salt="[^"]+"/);
    }
    // Menu: no celular é um <details>, que funciona sem JavaScript; a página atual é marcada.
    expect(html, `${nome}: menu do celular`).toContain('<details class="menu-movel"><summary>Menu</summary>');
    const cabecalho = /<header class="topo">([\s\S]*?)<\/header>/.exec(html)?.[1] ?? '';
    if (NO_MENU.includes(nome)) expect(cabecalho.match(/aria-current="page"/g)?.length, `${nome}: aria-current`).toBe(2);
    // Desde 25/11/2026 (D-125), Novidades saiu do menu e Planos entrou: as páginas de cada plano marcam Planos como seção atual.
    else if (/^(aprender|calculadoras|ajuda|planos)\//.test(nome)) expect(cabecalho.match(/class="secao-atual"/g)?.length, `${nome}: seção atual`).toBe(2);
    else if (/^novidades\//.test(nome)) expect(cabecalho, `${nome}: Novidades fora do menu`).not.toMatch(/secao-atual|aria-current/);
    // Rodapé em todas: todas as seções, as páginas legais e "Clarevo é a marca de [RAZÃO SOCIAL], CNPJ [CNPJ]." (com os valores, quando
    // houver; D-129: antes, só "[RAZÃO SOCIAL] · CNPJ [CNPJ]").
    const rodape = /<footer class="rodape">([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
    for (const p of ['index.html', 'comece.html', 'app/index.html', 'web.html', 'planos.html', 'mei.html', 'empresas/index.html', 'aprender/index.html', 'aprender/agenda.html', 'calculadoras/index.html', 'novidades/index.html', 'novidades/como-escrevemos.html', 'ajuda/index.html', 'seguranca.html', 'sobre.html', 'imprensa.html', 'suporte.html', 'privacidade.html', 'termos.html', 'excluir-conta.html']) {
      expect(rodape, `${nome}: rodapé sem ${p}`).toContain(`<a href="${visto(nome, p)}">`);
    }
    expect(rodape, `${nome}: rodapé`).toMatch(/<p>Clarevo é a marca de .+?, CNPJ .+?\.<\/p>/);
    expect(['RAZÃO SOCIAL', 'Empresa Exemplo', razaoSocialDoSite()].some((r) => rodape.includes(r)), `${nome}: rodapé com a razão social`).toBe(true);
    if (nome === '404.html') expect(html, 'a 404 usa caminhos a partir da raiz').toContain('href="/estilo.css"');
    expect(prefixoDe(nome)).toBe(nome === '404.html' ? '/' : nome.includes('/') ? '../'.repeat(nome.split('/').length - 1) : '');
    // Dados estruturados: JSON válido.
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(m[1]!), `${nome}: JSON-LD`).not.toThrow();
  }
  // Todo link interno (href e src, com âncora) existe.
  expect(gerador.linksQuebrados(arquivos)).toEqual([]);
}

describe('site público: conversor de Markdown (scripts/gerar-site.js)', () => {
  it('títulos de # a #### viram h1 a h4 com âncora estável, sem acento e sem repetir', () => {
    const html = markdownParaHtml('# Um\n\n## Seção 1: Ação\n\n### Seção 1: Ação\n\n#### Fundo\n');
    expect(html).toContain('<h1 id="um">Um</h1>');
    expect(html).toContain('<h2 id="secao-1-acao">Seção 1: Ação</h2>');
    expect(html).toContain('<h3 id="secao-1-acao-2">Seção 1: Ação</h3>');
    expect(html).toContain('<h4 id="fundo">Fundo</h4>');
    // A âncora não muda quando o marcador do título é preenchido, e não leva o marcador.
    expect(markdownParaHtml('## Contato [E-MAIL DE SUPORTE]')).toContain('id="contato"');
    expect(markdownParaHtml('## Contato [E-MAIL DE SUPORTE]', { valores: PREENCHIDOS })).toContain('id="contato"');
    expect(gerador.titulosDoMarkdown('# A\n## B').map((t) => [t.nivel, t.id])).toEqual([[1, 'a'], [2, 'b']]);
    expect(markdownParaHtml('# A\n## B', { prefixoId: 'doc-' })).toContain('id="doc-b"');
    expect(markdownParaHtml('# A\n\n# B', { rebaixarH1: true })).toBe('<h2 id="a">A</h2>\n<h2 id="b">B</h2>');
  });

  it('parágrafos juntam as linhas seguidas e respeitam a quebra de linha forçada', () => {
    expect(markdownParaHtml('Uma linha\noutra linha\n\nSegundo')).toBe('<p>Uma linha outra linha</p>\n<p>Segundo</p>');
    expect(markdownParaHtml('Quebra  \nforçada')).toBe('<p>Quebra<br>forçada</p>');
  });

  it('negrito, itálico, código e links em linha', () => {
    expect(markdownParaHtml('**negrito** e __negrito__')).toBe('<p><strong>negrito</strong> e <strong>negrito</strong></p>');
    expect(markdownParaHtml('*itálico* e _itálico_')).toBe('<p><em>itálico</em> e <em>itálico</em></p>');
    expect(markdownParaHtml('use `a < b` e **`código` forte**')).toBe('<p>use <code>a &lt; b</code> e <strong><code>código</code> forte</strong></p>');
    // Sublinhado no meio de uma palavra ou de um endereço não vira itálico.
    expect(markdownParaHtml('o_nome_da_coisa')).toBe('<p>o_nome_da_coisa</p>');
    expect(markdownParaHtml('[veja](https://clarevo.pages.dev/a_b_c)')).toBe('<p><a href="https://clarevo.pages.dev/a_b_c" rel="noopener noreferrer">veja</a></p>');
    expect(markdownParaHtml('[interno](termos.html#x) e [e-mail](mailto:a@b.test) e <https://clarevo.pages.dev>')).toBe(
      '<p><a href="termos#x">interno</a> e <a href="mailto:a@b.test">e-mail</a> e <a href="https://clarevo.pages.dev" rel="noopener noreferrer">https://clarevo.pages.dev</a></p>',
    );
  });

  it('listas com marcador, numeradas e aninhadas; "2026. Texto" não é lista', () => {
    expect(markdownParaHtml('- a\n- b\n  - b1\n- c')).toBe('<ul><li>a</li><li>b<ul><li>b1</li></ul></li><li>c</li></ul>');
    expect(markdownParaHtml('1. um\n2. dois\n3. três')).toBe('<ol><li>um</li><li>dois</li><li>três</li></ol>');
    expect(markdownParaHtml('3. três\n4. quatro')).toBe('<ol start="3"><li>três</li><li>quatro</li></ol>');
    expect(markdownParaHtml('- a\n\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
    expect(markdownParaHtml('texto\n2026. continua o parágrafo')).toBe('<p>texto 2026. continua o parágrafo</p>');
    expect(markdownParaHtml('- item\n  continua no mesmo item')).toBe('<ul><li>item continua no mesmo item</li></ul>');
  });

  it('tabelas simples, com alinhamento, rótulo por célula (para telas estreitas) e barra escapada', () => {
    const html = markdownParaHtml('| Dado | Prazo |\n|---|--:|\n| E-mail | 5 \\| 6 |\n| **Nota** | `x` |');
    expect(html).toContain('<div class="tabela"><table><thead><tr><th scope="col">Dado</th><th scope="col" class="alinha-d">Prazo</th></tr></thead>');
    expect(html).toContain('<td data-rotulo="Dado">E-mail</td><td data-rotulo="Prazo" class="alinha-d">5 | 6</td>');
    expect(html).toContain('<td data-rotulo="Dado"><strong>Nota</strong></td>');
    // Uma barra no meio do texto, sem linha de separação, não é tabela.
    expect(markdownParaHtml('a | b')).toBe('<p>a | b</p>');
  });

  it('citação, bloco de código e linha horizontal', () => {
    expect(markdownParaHtml('> Aviso **importante**\n> segunda linha')).toBe('<blockquote><p>Aviso <strong>importante</strong> segunda linha</p></blockquote>');
    expect(markdownParaHtml('```\n<b>cru</b> **sem negrito**\n```')).toBe('<pre><code>&lt;b&gt;cru&lt;/b&gt; **sem negrito**</code></pre>');
    expect(markdownParaHtml('antes\n\n---\n\ndepois')).toBe('<p>antes</p>\n<hr>\n<p>depois</p>');
  });

  it('escapa HTML do texto e nunca deixa passar script, evento nem endereço javascript:', () => {
    const html = markdownParaHtml('<script>alert(1)</script> & "aspas" e <img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))\n\n![figura](https://fora.test/a.png)');
    expect(html).not.toMatch(/<script|<img/i);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;aspas&quot;');
    expect(html).not.toContain('href="javascript');
    // Imagem de Markdown vira só o texto alternativo: o site não carrega nada de fora.
    expect(html).toContain('<p>figura</p>');
    expect(markdownParaHtml('[a"b](https://x.test/?q="1"&r=2)')).toContain('href="https://x.test/?q=&quot;1&quot;&amp;r=2"');
  });

  it('marcadores: sem valor ficam visíveis e destacados; com valor são trocados (e-mail vira link); [A DEFINIR] sempre destacado', () => {
    for (const m of MARCADORES) expect(markdownParaHtml(`Veja [${m}] aqui.`)).toBe(`<p>Veja <mark class="pendente">[${m}]</mark> aqui.</p>`);
    expect(markdownParaHtml('Prazo: [A DEFINIR: prazo de guarda]')).toBe('<p>Prazo: <mark class="pendente">[A DEFINIR: prazo de guarda]</mark></p>');
    expect(markdownParaHtml('[A DEFINIR: x]', { valores: PREENCHIDOS })).toContain('class="pendente"');
    expect(markdownParaHtml('Valor [RAZÃO SOCIAL] e [CNPJ]', { valores: PREENCHIDOS })).toBe('<p>Valor Empresa Exemplo Ltda e 00.000.000/0001-00</p>');
    expect(markdownParaHtml('Escreva para [E-MAIL DE SUPORTE].', { valores: PREENCHIDOS })).toBe('<p>Escreva para <a href="mailto:suporte@exemplo.test">suporte@exemplo.test</a>.</p>');
    expect(markdownParaHtml('[fale](mailto:[E-MAIL DE SUPORTE])', { valores: PREENCHIDOS })).toBe('<p><a href="mailto:suporte@exemplo.test">fale</a></p>');
    // O valor também é escapado, e valor só de espaços conta como vazio.
    expect(markdownParaHtml('[RAZÃO SOCIAL]', { valores: { 'RAZÃO SOCIAL': 'A & B <Ltda>' } })).toBe('<p>A &amp; B &lt;Ltda&gt;</p>');
    expect(markdownParaHtml('[CNPJ]', { valores: { CNPJ: '   ' } })).toContain('class="pendente"');
    // Qualquer outro marcador em maiúsculas entre colchetes também aparece como pendência; texto de link com colchetes, não.
    expect(markdownParaHtml('[NOME DO ENCARREGADO]')).toContain('class="pendente"');
    expect(markdownParaHtml('[LGPD](https://www.planalto.gov.br/lei)')).not.toContain('pendente');
  });

  it('pendenciasDoTexto lista o que falta: valores vazios, [A DEFINIR] e marcadores desconhecidos', () => {
    expect(gerador.pendenciasDoTexto('[CNPJ] e [CNPJ] e [RAZÃO SOCIAL] e [A DEFINIR: x] e [NOME DO ENCARREGADO]', { CNPJ: '1', 'RAZÃO SOCIAL': '' })).toEqual(['[RAZÃO SOCIAL]', '[A DEFINIR: x]', '[NOME DO ENCARREGADO]']);
    expect(gerador.pendenciasDoTexto('Sem marcador, [link](x) e [1].', PREENCHIDOS)).toEqual([]);
    expect(gerador.pendenciasDoTexto(MARCADORES.map((m) => `[${m}]`).join(' '), PREENCHIDOS)).toEqual([]);
  });

  it('links entre os textos jurídicos apontam para as páginas do site, e a âncora ganha o prefixo quando vários documentos dividem uma página', () => {
    const mapa = { 'termos-de-uso.md': 'termos.html' };
    expect(markdownParaHtml('[t](termos-de-uso.md#quem) [t](./termos-de-uso.md) [o](outro.md)', { mapaLinks: mapa })).toBe('<p><a href="termos#quem">t</a> <a href="termos">t</a> <a href="outro.md">o</a></p>');
    expect(markdownParaHtml('[t](#secao)', { prefixoId: 'doc-' })).toBe('<p><a href="#doc-secao">t</a></p>');
    expect(markdownParaHtml('[t](https://x.test/termos-de-uso.md)', { mapaLinks: mapa })).toContain('href="https://x.test/termos-de-uso.md"');
  });

  it('separarTitulo tira o primeiro "# Título" e o resto vira o corpo', () => {
    expect(gerador.separarTitulo('# Título **x**\n\ntexto\n\n## Dois')).toEqual({ titulo: 'Título **x**', corpo: '\ntexto\n\n## Dois' });
    expect(gerador.separarTitulo('sem título\n\n## Dois').titulo).toBeNull();
    expect(gerador.separarTitulo('```\n# dentro do código\n```\n\n# Fora').titulo).toBe('Fora');
  });

  it('problemasDeTitulos aponta h1 ausente ou repetido e título que pula de nível', () => {
    expect(gerador.problemasDeTitulos('<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>')).toEqual([]);
    expect(gerador.problemasDeTitulos('<h1>a</h1><h3>c</h3>')).toHaveLength(1);
    expect(gerador.problemasDeTitulos('<h2>a</h2>').length).toBeGreaterThan(0);
    expect(gerador.problemasDeTitulos('<h1>a</h1><h1>b</h1>')).toHaveLength(1);
  });

  it('o texto de exemplo vira HTML completo, sem nada de fora e sem sobras de Markdown', () => {
    const html = markdownParaHtml(EXEMPLO, { rebaixarH1: true, mapaLinks: { 'termos-de-uso.md': 'termos.html', 'exclusao-de-conta.md': 'excluir-conta.html' } });
    expect(html).not.toMatch(/<script/);
    expect(html).not.toMatch(/\*\*|__|```/);
    expect(html).toContain('<blockquote><p>Vigência a partir de <mark class="pendente">[DATA DE VIGÊNCIA]</mark>.</p></blockquote>');
    expect(html).toContain('<td data-rotulo="Para quê" class="alinha-c">Entrar</td>');
    expect(html).toContain('<td data-rotulo="Prazo" class="alinha-d"><mark class="pendente">[A DEFINIR: prazo]</mark></td>');
    expect(html).toContain('<a href="termos#quem-pode-usar">termos</a>');
    expect(html).toContain('<hr>\n<p>Texto final.</p>');
  });
});


describe('site público: conversor de Markdown, novidades', () => {
  it('links sem endereço completo são caminhos a partir da raiz do site e ficam relativos à página', () => {
    expect(markdownParaHtml('[o app](app/index.html) e [a política](privacidade.html#x)', { paginaAtual: 'novidades/post.html' })).toBe(
      '<p><a href="../app/">o app</a> e <a href="../privacidade#x">a política</a></p>',
    );
    expect(markdownParaHtml('[o app](app/index.html)', { paginaAtual: 'index.html' })).toBe('<p><a href="app/">o app</a></p>');
    expect(markdownParaHtml('[fora](https://www.gov.br/x) [e-mail](mailto:a@b.test) [âncora](#x)', { paginaAtual: 'a/b.html' })).toContain('href="https://www.gov.br/x"');
  });

  // 30/11/2026: com o ".html", cada link interno passava por um redirecionamento do Cloudflare Pages, e o Search Console listava as páginas
  // como "Página com redirecionamento". Os links saem com o endereço limpo, o mesmo do canonical e do sitemap.
  it('links internos saem com o endereço limpo, e o verificador recusa ".html" e acha os endereços limpos', () => {
    expect(markdownParaHtml('[t](termos.html#x) [a](ajuda/index.html) [i](index.html) [c](calculadoras/juros.html?modo=x) [f](feed.xml) [p](arquivo.pdf)')).toBe(
      '<p><a href="termos#x">t</a> <a href="ajuda/">a</a> <a href="./">i</a> <a href="calculadoras/juros?modo=x">c</a> <a href="feed.xml">f</a> <a href="arquivo.pdf">p</a></p>',
    );
    // De dentro de uma pasta com o mesmo nome de uma página (planos/familia.html e planos.html), o link volta uma pasta.
    expect(markdownParaHtml('[os planos](planos.html)', { paginaAtual: 'planos/familia.html' })).toBe('<p><a href="../planos">os planos</a></p>');
    const arquivos = new Map<string, string>([
      ['index.html', '<a href="planos">p</a> <a href="ajuda/">a</a> <a href="./">i</a> <a href="ajuda/conta#x">c</a> <a href="planos.html">velho</a> <a href="nao-existe">x</a> <a href="ajuda/conta#y">y</a>'],
      ['planos.html', '<a href="planos/familia">f</a>'],
      ['planos/familia.html', '<a href="../planos">p</a> <a href="../">i</a>'],
      ['ajuda/index.html', '<a href="../">i</a> <a href="conta#x">c</a> <a href="../planos">p</a> <a href="./">a</a>'],
      ['ajuda/conta.html', '<h2 id="x">X</h2>'],
    ]);
    expect(gerador.linksQuebrados(arquivos)).toEqual([
      'index.html: "planos.html" é um link interno com ".html"; use o endereço limpo (sem ".html")',
      'index.html: "nao-existe" aponta para um arquivo que não existe',
      'index.html: "ajuda/conta#y" aponta para uma âncora que não existe',
    ]);
    // O que o Cloudflare responde com um redirecionamento: a pasta sem a barra no fim, o `index` escrito e a barra no fim de uma página.
    const redirecionam = new Map<string, string>([
      ['index.html', '<a href="ajuda">a</a> <a href="index">i</a> <a href="ajuda/index">ai</a> <a href="planos/">p</a> <a href="/ajuda#x">ax</a>'],
      ['planos.html', ''],
      ['ajuda/index.html', '<h2 id="x">X</h2> <a href="../aprender">ap</a>'],
      ['aprender/index.html', ''],
    ]);
    expect(gerador.linksQuebrados(redirecionam)).toEqual([
      'index.html: "ajuda" passa por um redirecionamento; use o endereço da pasta, com a barra no fim',
      'index.html: "index" passa por um redirecionamento; use o endereço da pasta, com a barra no fim',
      'index.html: "ajuda/index" passa por um redirecionamento; use o endereço da pasta, com a barra no fim',
      'index.html: "planos/" passa por um redirecionamento; use o endereço sem a barra no fim',
      'index.html: "/ajuda#x" passa por um redirecionamento; use o endereço da pasta, com a barra no fim',
      'ajuda/index.html: "../aprender" passa por um redirecionamento; use o endereço da pasta, com a barra no fim',
    ]);
    // Um link para uma pasta escrito com a barra (`ajuda/`) continua com ela, também de dentro da própria pasta.
    expect(markdownParaHtml('[a](ajuda/) [b](aprender/)', { paginaAtual: 'novidades/post.html' })).toBe('<p><a href="../ajuda/">a</a> <a href="../aprender/">b</a></p>');
    expect(markdownParaHtml('[n](novidades/)', { paginaAtual: 'novidades/post.html' })).toBe('<p><a href="./">n</a></p>');
  });

  it('o marcador [E-MAIL DE CONTATO] é um marcador de dado, com valor ou destacado', () => {
    expect(MARCADORES).toContain('E-MAIL DE CONTATO');
    expect(markdownParaHtml('Escreva para [E-MAIL DE CONTATO].')).toBe('<p>Escreva para <mark class="pendente">[E-MAIL DE CONTATO]</mark>.</p>');
    expect(markdownParaHtml('Escreva para [E-MAIL DE CONTATO].', { valores: PREENCHIDOS })).toBe('<p>Escreva para <a href="mailto:contato@exemplo.test">contato@exemplo.test</a>.</p>');
  });

  it('o cabeçalho de um Markdown entende texto, lista e fontes de três tipos, e recusa o que não entende', () => {
    const r = conteudo.lerCabecalho('---\ntitulo: Um título: com dois pontos\ndata: 2026-10-23\nfontes:\n  - tema: decimo-terceiro\n  - Rótulo | https://www.gov.br/x\n  - Só texto\n---\nCorpo\n');
    expect(r.meta.titulo).toBe('Um título: com dois pontos');
    expect(r.meta.fontes).toEqual(['tema: decimo-terceiro', 'Rótulo | https://www.gov.br/x', 'Só texto']);
    expect(r.corpo).toBe('Corpo\n');
    expect(conteudo.lerCabecalho('sem cabeçalho').meta).toEqual({});
    expect(() => conteudo.lerCabecalho('---\nlinha solta\n---\n')).toThrow(/não entendi/);
    expect(() => conteudo.lerCabecalho('---\ntitulo: x\n')).toThrow(/fecha/);
  });

  it('um post sem fontes, sem resumo, com data diferente da do nome do arquivo ou com nome fora do padrão é recusado com a lista do que falta', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-posts-'));
    try {
      writeFileSync(join(dir, '2026-10-23-ok.md'), '---\ntitulo: Ok\ndata: 2026-10-23\nresumo: Resumo\nautoria: Equipe Clarevo\nfontes:\n  - Fonte\n---\nTexto\n');
      writeFileSync(join(dir, '2026-10-22-sem-fontes.md'), '---\ntitulo: Sem\ndata: 2026-10-22\nresumo: Resumo\nautoria: Equipe Clarevo\n---\nTexto\n');
      writeFileSync(join(dir, '2026-10-21-data-errada.md'), '---\ntitulo: Errada\ndata: 2026-10-20\nresumo: Resumo\nautoria: Equipe Clarevo\nfontes:\n  - Fonte\n---\nTexto\n');
      writeFileSync(join(dir, 'sem-data.md'), 'ignorado');
      writeFileSync(join(dir, 'notas.txt'), 'não é post');
      const r = conteudo.lerPosts(dir);
      expect(r.posts.map((p) => p.arquivo)).toEqual(['novidades/2026-10-23-ok.html', 'novidades/2026-10-22-sem-fontes.html', 'novidades/2026-10-21-data-errada.html']);
      expect(r.problemas.some((p) => p.includes('2026-10-22-sem-fontes.md') && p.includes('fontes'))).toBe(true);
      expect(r.problemas.some((p) => p.includes('2026-10-21-data-errada.md') && p.includes('não é a do nome do arquivo'))).toBe(true);
      expect(r.problemas.some((p) => p.includes('2026-10-23-ok.md'))).toBe(false);
      // Um .md com nome fora do padrão não some em silêncio; outro tipo de arquivo não é post.
      expect(r.problemas.some((p) => p.includes('sem-data.md') && p.includes('AAAA-MM-DD-slug.md'))).toBe(true);
      expect(r.problemas.some((p) => p.includes('notas.txt'))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('uma data que não existe no calendário e uma data depois da referência explícita são problemas; até a referência, não', () => {
    expect(['2026-10-23', '2024-02-29'].every((d) => conteudo.dataExiste(d))).toBe(true);
    expect(['2026-02-30', '2026-13-01', '2026-10-32', '2025-02-29', '26-10-23', '', 'ontem'].some((d) => conteudo.dataExiste(d))).toBe(false);
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-posts-data-'));
    try {
      const post = (data: string) => `---\ntitulo: T\ndata: ${data}\nresumo: R\nautoria: Equipe Clarevo\nfontes:\n  - Fonte\n---\nTexto\n`;
      writeFileSync(join(dir, '2026-02-30-impossivel.md'), post('2026-02-30'));
      writeFileSync(join(dir, '2026-10-24-amanha.md'), post('2026-10-24'));
      writeFileSync(join(dir, '2026-10-23-hoje.md'), post('2026-10-23'));
      writeFileSync(join(dir, '2026-10-22-cabecalho-torto.md'), post('22/10/2026'));
      const r = conteudo.lerPosts(dir, { referencia: '2026-10-23' });
      const doArquivo = (nome: string) => r.problemas.filter((p) => p.includes(nome));
      expect(doArquivo('2026-02-30-impossivel.md').some((p) => p.includes('não existe no calendário'))).toBe(true);
      expect(doArquivo('2026-10-24-amanha.md').some((p) => p.includes('depois da data de referência (2026-10-23)'))).toBe(true);
      expect(doArquivo('2026-10-23-hoje.md')).toEqual([]);
      expect(doArquivo('2026-10-22-cabecalho-torto.md').some((p) => p.includes('não é uma data válida'))).toBe(true);
      // Sem referência, só a validade do calendário conta; com a referência de amanhã, o post de amanhã passa.
      expect(conteudo.lerPosts(dir).problemas.some((p) => p.includes('depois da data de referência'))).toBe(false);
      expect(conteudo.lerPosts(dir, { referencia: '2026-10-24' }).problemas.some((p) => p.includes('2026-10-24-amanha.md'))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('site público: as páginas geradas', () => {
  const gerado = gerarSite();
  const valores = JSON.parse(readFileSync(join(SITE, 'dados-da-empresa.json'), 'utf8')) as Record<string, string>;
  const dominio = (valores['DOMÍNIO'] ?? '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const html = (nome: string) => texto(gerado.arquivos.get(nome));

  it('site/dados-da-empresa.json tem um campo para cada marcador, só com texto', () => {
    for (const m of MARCADORES) expect(typeof valores[m], m).toBe('string');
    // Além dos marcadores, só os dois interruptores dos formulários (D-066), booleanos e desligados no repositório.
    const extras = Object.keys(valores).filter((k) => !k.startsWith('_') && !MARCADORES.includes(k));
    expect(extras).toEqual(['formulario_contato', 'newsletter']);
    expect((valores as unknown as Record<string, unknown>).formulario_contato).toBe(false);
    expect((valores as unknown as Record<string, unknown>).newsletter).toBe(false);
  });

  it('o catálogo que o gerador lê (TypeScript do core, sem pacote novo) é o mesmo que o teste importa', () => {
    const c = require(join(ROOT, 'scripts', 'site', 'catalogo.js')).catalogo();
    expect(c.publicados.length).toBe(publishedTopics().filter((t) => !t.legacy).length);
    expect(JSON.stringify(c.publicados)).toBe(JSON.stringify(publishedTopics().filter((t) => !t.legacy)));
    expect(c.GUIA.length).toBe(GUIDE_ENTRIES.length);
    expect(c.CALENDARIO.length).toBe(12);
  });

  it('todas as páginas existem: as do mapa do site, um tema por página de Aprender e os três posts iniciais', () => {
    for (const nome of PAGINAS) expect(gerado.arquivos.has(nome), nome).toBe(true);
    expect(PAGINAS.filter((n) => n.endsWith('.html')).length).toBeGreaterThanOrEqual(50);
    // O feed RSS só existe com domínio (endereços completos); sem ele não há feed nem link para ele.
    expect(gerado.arquivos.has('novidades/feed.xml'), 'feed.xml só com domínio').toBe(dominio !== '');
    for (const extra of ['estilo.css', '_headers', 'robots.txt', 'ajuda/indice.json', 'ajuda/busca.js', 'favicon.svg', 'og/clarevo.png', 'marca/clarevo-logotipo-reverso.svg', 'calculadoras/calculadora.js', 'js/nucleo/calculators/catalog.js', '_worker.js', '_routes.json', 'imprensa/clarevo-logotipo.svg', 'imprensa/clarevo-logotipo.png']) expect(gerado.arquivos.has(extra), extra).toBe(true);
    const htmls = [...gerado.arquivos.keys()].filter((k) => k.endsWith('.html'));
    // A página do feed RSS (D-115) existe só com domínio, como o feed.
    expect(gerado.arquivos.has('novidades/rss.html'), 'rss.html só com domínio').toBe(dominio !== '');
    expect(htmls.filter((n) => !PAGINAS.includes(n) && n !== 'novidades/rss.html')).toEqual([]);
  });

  it('as páginas e os arquivos gravados em site/ estão em dia com o gerador e o conteúdo (rode: node scripts/gerar-site.js)', () => {
    const desatualizados: string[] = [];
    for (const [nome, esperado] of gerado.arquivos) {
      const arquivo = join(SITE, nome);
      if (!existsSync(arquivo)) {
        desatualizados.push(`${nome} (não existe)`);
        continue;
      }
      const atual = readFileSync(arquivo);
      const certo = typeof esperado === 'string' ? Buffer.from(esperado, 'utf8') : esperado;
      if (atual.equals(certo)) continue;
      // O zlib de cada versão do Node pode gerar bytes diferentes para o mesmo PNG: o que vale são os pixels.
      if (nome.endsWith('.png')) {
        const a = png.decodificar(atual);
        const b = png.decodificar(certo);
        if (a.largura === b.largura && a.altura === b.altura && a.rgb.equals(b.rgb)) continue;
      }
      desatualizados.push(nome);
    }
    expect(desatualizados, 'rode "node scripts/gerar-site.js" e confira as mudanças').toEqual([]);
  });

  it('site/ não tem arquivo que o gerador não conhece (fora o JSON da empresa)', () => {
    const achados: string[] = [];
    const visitar = (dir: string, prefixo: string) => {
      for (const nome of readdirSync(dir)) {
        const rel = prefixo + nome;
        if (statSync(join(dir, nome)).isDirectory()) visitar(join(dir, nome), `${rel}/`);
        else achados.push(rel);
      }
    };
    visitar(SITE, '');
    expect(achados.filter((a) => a !== 'dados-da-empresa.json' && !gerado.arquivos.has(a))).toEqual([]);
  });

  it('a lista de licenças (licencas.html) está em dia com o package-lock.json e tem a versão e a licença de cada pacote', () => {
    const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'gerar-licencas.js'), '--conferir'], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const lista = JSON.parse(readFileSync(join(ROOT, 'site-src', 'licencas.json'), 'utf8')) as { nome: string; versao: string; licenca: string }[];
    expect(lista.length).toBeGreaterThan(100);
    for (const nome of ['react', 'react-native', 'expo', '@supabase/supabase-js']) expect(lista.some((i) => i.nome === nome), nome).toBe(true);
    expect(lista.every((i) => i.versao && i.licenca)).toBe(true);
    expect(html('licencas.html')).toContain('<td>react-native</td>');
  });

  it('cada página legal vem do Markdown quando ele existe e, senão, sai como espaço reservado com [A DEFINIR]', () => {
    const origem: Record<string, string> = { 'privacidade.html': 'politica-de-privacidade.md', 'termos.html': 'termos-de-uso.md', 'excluir-conta.html': 'exclusao-de-conta.md', 'versoes.html': 'versoes.md' };
    for (const [pagina, md] of Object.entries(origem)) {
      if (existsSync(join(ROOT, 'docs', 'legal', md))) {
        expect(html(pagina), pagina).not.toContain('texto desta página, que vem de docs/legal');
        const titulo = gerador.separarTitulo(readFileSync(join(ROOT, 'docs', 'legal', md), 'utf8')).titulo;
        expect(titulo, `${md} precisa de um título "# ..."`).not.toBeNull();
      } else {
        expect(html(pagina), pagina).toContain('[A DEFINIR: texto desta página');
        expect(gerado.avisos.join('\n')).toContain(`docs/legal/${md} ainda não existe`);
      }
    }
  });

  it('nenhuma página tem travessão, a expressão proibida, script além do permitido, atributo de evento ou endereço de fora além do permitido; um h1, títulos sem pular nível, rodapé e links internos', () => {
    verificarPaginas(gerado.arquivos, dominio, [...PAGINAS, ...(dominio ? ['novidades/rss.html'] : [])]);
  });

  it('com os formulários ligados (D-066), todas as páginas, inclusive as de resposta, passam nas mesmas verificações e só as três páginas com formulário têm <form>', () => {
    const g = gerarSite({ dados: { ...PREENCHIDOS, formulario_contato: true, newsletter: true }, referencia: REFERENCIA_DOS_POSTS });
    const respostas = ['contato-enviado.html', 'contato-erro.html', 'novidades/receber.html', 'novidades/receber-enviado.html', 'novidades/receber-confirmado.html', 'novidades/receber-erro.html'];
    for (const nome of respostas) expect(g.arquivos.has(nome), nome).toBe(true);
    verificarPaginas(g.arquivos, 'exemplo.test', [...PAGINAS, 'novidades/rss.html', ...respostas], { formularios: ['empresas/index.html', 'novidades/index.html', 'novidades/receber.html'] });
    // As páginas de resposta não são indexadas nem entram no sitemap; a página da inscrição, sim.
    const sitemap = texto(g.arquivos.get('sitemap.xml'));
    for (const nome of ['contato-enviado', 'contato-erro', 'novidades/receber-enviado', 'novidades/receber-confirmado', 'novidades/receber-erro']) {
      expect(sitemap, nome).not.toContain(`/${nome}<`);
      expect(texto(g.arquivos.get(`${nome}.html`)), nome).toContain('<meta name="robots" content="noindex">');
    }
    expect(sitemap).toContain('<loc>https://exemplo.test/novidades/receber</loc>');
    expect(sitemap).not.toContain('404');
    // Os links entre as páginas e para o worker existem.
    expect(gerador.linksQuebrados(g.arquivos)).toEqual([]);
  });

  it('todo texto gerado (páginas, feed, índice da busca e arquivos de apoio) está livre de travessão e da expressão proibida', () => {
    for (const [nome, conteudoDoArquivo] of gerado.arquivos) {
      if (!/\.(html|xml|json|js|css|txt)$/.test(nome) || nome === 'dados-da-empresa.json') continue;
      const t = texto(conteudoDoArquivo);
      expect(t, `${nome}: travessão`).not.toMatch(PROIBIDO_TRAVESSAO);
      expect(t, `${nome}: expressão proibida`).not.toMatch(PROIBIDO_EXPRESSAO);
    }
    for (const f of readdirSync(join(ROOT, 'site-src', 'novidades'))) {
      const t = readFileSync(join(ROOT, 'site-src', 'novidades', f), 'utf8');
      expect(t, f).not.toMatch(PROIBIDO_TRAVESSAO);
      expect(t, f).not.toMatch(PROIBIDO_EXPRESSAO);
    }
  });

  it('com marcadores vazios, a faixa "Versão preliminar, em revisão" aparece no topo, os marcadores ficam destacados, nada é indexado e não há domínio nem sitemap', () => {
    const g = gerarSite({ dados: VAZIOS });
    for (const nome of PAGINAS) {
      const h = texto(g.arquivos.get(nome));
      expect(h, nome).toMatch(/<body>\n<a class="pular"[^\n]*\n<div class="faixa" role="note">[\s\S]*Versão preliminar, em revisão\./);
      expect(h, nome).toContain('<meta name="robots" content="noindex">');
      expect(h, nome).toContain('<mark class="pendente">[RAZÃO SOCIAL]</mark>');
      expect(h, nome).not.toContain('rel="canonical"');
      expect(h, nome).not.toContain('og:image"');
      expect(g.pendencias.get(nome)?.length, nome).toBeGreaterThan(0);
    }
    expect(g.arquivos.has('sitemap.xml')).toBe(false);
    expect(texto(g.arquivos.get('robots.txt'))).toContain('Disallow: /');
    const suporte = texto(g.arquivos.get('suporte.html'));
    for (const m of ['E-MAIL DE SUPORTE', 'E-MAIL DE PRIVACIDADE', 'ENDEREÇO', 'CNPJ']) expect(suporte).toContain(`[${m}]`);
    for (const nome of ['sobre.html', 'empresas/index.html', 'novidades/como-escrevemos.html']) expect(texto(g.arquivos.get(nome)), nome).toContain('<mark class="pendente">[E-MAIL DE CONTATO]</mark>');
  });

  it('com todos os valores e sem [A DEFINIR], a faixa some, os valores entram (e-mail como link), há domínio com canonical, Open Graph, sitemap e robots, e nada pendente resta', () => {
    const dir = pastaDeExemplo();
    try {
      writeFileSync(join(dir, 'politica-de-privacidade.md'), EXEMPLO.replace('[A DEFINIR: prazo]', 'cinco anos'));
      const g = gerarSite({ legal: dir, dados: PREENCHIDOS });
      for (const nome of PAGINAS) {
        const h = texto(g.arquivos.get(nome));
        expect(h, nome).not.toContain('class="faixa"');
        expect(h, nome).not.toContain('class="pendente"');
        expect(g.pendencias.get(nome), nome).toEqual([]);
        expect(h, nome).toContain('<p>Clarevo é a marca de Empresa Exemplo Ltda, CNPJ 00.000.000/0001-00.</p>');
        if (SEM_INDEXAR.includes(nome)) {
          expect(h, nome).toContain('noindex');
          continue;
        }
        expect(h, nome).not.toContain('noindex');
        const limpo = nome === 'index.html' ? '/' : nome.endsWith('/index.html') ? `/${nome.slice(0, -'index.html'.length)}` : `/${nome.replace(/\.html$/, '')}`;
        expect(h, nome).toContain(`<link rel="canonical" href="https://exemplo.test${limpo}">`);
        expect(h, nome).toContain(`<meta property="og:url" content="https://exemplo.test${limpo}">`);
        expect(h, nome).toContain('<meta property="og:image" content="https://exemplo.test/og/clarevo.png">');
        expect(h, nome).toContain('<meta property="og:image:width" content="1200">');
        expect(h, nome).toContain('<meta property="og:image:height" content="630">');
      }
      const sobre = texto(g.arquivos.get('sobre.html'));
      expect(sobre).toContain('<a href="mailto:contato@exemplo.test">contato@exemplo.test</a>');
      expect(texto(g.arquivos.get('suporte.html'))).toContain('<a href="mailto:suporte@exemplo.test">suporte@exemplo.test</a>');
      expect(texto(g.arquivos.get('privacidade.html'))).toContain('<h1>Política de exemplo</h1>');
      const sitemap = texto(g.arquivos.get('sitemap.xml'));
      expect(problemasDeXml(sitemap)).toEqual([]);
      expect(sitemap).toContain('<loc>https://exemplo.test/</loc>');
      expect(sitemap).toContain('<loc>https://exemplo.test/app/</loc>');
      expect(sitemap).toContain('<loc>https://exemplo.test/aprender/decimo-terceiro</loc>');
      expect(sitemap).not.toContain('404');
      expect(sitemap).not.toContain('/noticias/materia');
      expect(sitemap).not.toContain('<loc>https://exemplo.test/noticias/</loc>');
      // Sem a 404, a página de leitura das notícias e a lista de notícias desligada, e com a página do feed RSS (D-115), que só existe com domínio.
      expect((sitemap.match(/<loc>/g) ?? []).length).toBe(PAGINAS.length - SEM_INDEXAR.length + 1);
      expect(sitemap).toContain('<loc>https://exemplo.test/novidades/rss</loc>');
      const robots = texto(g.arquivos.get('robots.txt'));
      expect(robots).toContain('Allow: /');
      expect(robots).toContain('Sitemap: https://exemplo.test/sitemap.xml');
      expect(robots).not.toContain('Disallow');
      const feed = texto(g.arquivos.get('novidades/feed.xml'));
      expect(feed).toContain('<link>https://exemplo.test/novidades/2026-10-23-conheca-a-clarevo</link>');
      expect(feed).toContain('<atom:link href="https://exemplo.test/novidades/feed.xml" rel="self" type="application/rss+xml"/>');
      const org = /<script type="application\/ld\+json">(\{[^<]*"Organization"[^<]*\})<\/script>/.exec(texto(g.arquivos.get('index.html')));
      expect(JSON.parse(org![1]!)).toMatchObject({ '@type': 'Organization', name: 'Clarevo', legalName: 'Empresa Exemplo Ltda', url: 'https://exemplo.test/' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('um texto jurídico de exemplo (títulos, listas, tabela, links) gera páginas que passam em todas as verificações', () => {
    const dir = pastaDeExemplo();
    try {
      const g = gerarSite({ legal: dir, dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
      verificarPaginas(g.arquivos, 'exemplo.test', [...PAGINAS, 'novidades/rss.html']);
      const h = texto(g.arquivos.get('privacidade.html'));
      expect(h).toContain('href="termos#quem-pode-usar"');
      expect(h).toContain('href="excluir-conta"');
      expect(g.avisos.filter((a) => !a.includes('dados-da-empresa'))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('o gerador avisa de travessão e da expressão proibida no Markdown, com a linha', () => {
    const dir = pastaDeExemplo();
    try {
      writeFileSync(join(dir, 'termos-de-uso.md'), `# Termos\n\nTexto com travessão \u2014 aqui.\n\nIsso não faz ${'sentido'}.\n`);
      const g = gerarSite({ legal: dir, dados: PREENCHIDOS });
      expect(g.avisos.some((a) => a.includes('termos-de-uso.md, linha 3') && a.includes('travessão'))).toBe(true);
      expect(g.avisos.some((a) => a.includes('termos-de-uso.md, linha 5') && a.includes('expressão proibida'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // D-125 (25/11/2026, estudo "Clarevo frente ao mercado") e D-128 (26/11/2026, pedido do Enzo): o título é de novo a frase da marca, sem
  // frase pequena acima, e o benefício concreto é a primeira frase do subtítulo; blocos curtos (capa, três portas, como funciona, "Você
  // decide o que entra", Planos, "Use no navegador ou no celular", as perguntas frequentes e a chamada final); as chamadas são "Assine aqui"
  // (antes do lançamento, para a seção Planos) e "Conheça o app", sem a demonstração; a faixa de confiança começa por "Você decide o que
  // entra". O que saiu da página foi para as páginas próprias (Segurança, Para empresas, Sobre, indicadores).
  // D-143 (31/12/2026): a capa em três partes (o texto com as chamadas, o Resumo e, depois dele, a faixa de confiança), para o app aparecer
  // na primeira tela do celular; o subtítulo é só o benefício; "Neste mês" entre "Use no navegador ou no celular" e as perguntas; e, em
  // "Como funciona", a tela da meta com a foto no lugar do vídeo da fatura por print.
  it('a página inicial: a frase da marca como título, o benefício no subtítulo, os blocos na ordem, "Assine aqui" para os planos, a faixa "Você decide o que entra", o vídeo do Resumo, a tela da meta e nada de selo nem número de uso', () => {
    const h = html('index.html');
    const titulo = '<h1>Cuidar da vida financeira faz parte de cuidar de você.</h1>';
    expect(h).toContain(titulo);
    // D-128: nenhuma frase pequena acima do título, e o benefício concreto abrindo o subtítulo, logo abaixo.
    expect(h).toContain(`<div class="capa-grade capa-em-tres">\n<div class="capa-texto">\n${titulo}\n<p class="lead">Contas, cartões e gastos do mês em ordem, com o pessoal, a família e o negócio separados.</p>`);
    // D-143: na capa, a ordem do HTML é a da tela do celular: o texto com as chamadas, o vídeo do Resumo e, depois, a faixa de confiança.
    expect(h).toMatch(/<p class="sem-baixar">[^<]+<\/p>\n\n?<\/div>\n<figure class="celular celular-video" data-video data-titulo="O Resumo do mês">[\s\S]*?<\/figure>\n<div class="capa-depois">\n<p class="confianca">/);
    expect(h).not.toContain('class="assinatura-marca"');
    expect(h).not.toContain('Organize as contas');
    expect(h).not.toContain('class="frase-apoio"');
    // Os blocos, na ordem.
    expect([...h.matchAll(/<section class="bloco[^"]*" aria-labelledby="([^"]+)"/g)].map((m) => m[1])).toEqual(['para-quem', 'como-funciona', 'voce-decide', 'planos', 'na-web', 'neste-mes', 'perguntas', 'comecar']);
    // Antes do lançamento (o padrão em config.js): "Assine aqui" para a seção Planos; nada de demonstração nem de fase de testes; a linha
    // curta da assinatura em breve. Desde 27/11/2026, o cadastro só pelo convite da seção Planos ("Criar conta grátis"). Desde a D-137
    // (03/12/2026), sem loja com endereço (D-136), a segunda chamada é "Usar no celular", para "Use como app no celular" de Use no navegador
    // (era "Conheça o app"), e a capa diz, embaixo da linha curta, que funciona sem baixar app (lançado com loja, em site-estado.test.ts).
    const capa = /<section class="capa[^"]*">[\s\S]*?<\/section>/.exec(h)![0];
    expect(capa).toContain('<div class="acoes">\n<a class="botao botao-principal" href="#planos">Assine aqui</a>\n<a class="botao botao-suave" href="web#como-app">Usar no celular</a>\n</div>');
    expect(capa).toContain('<p class="estado-produto">Assinatura em breve, com 14 dias grátis, sem cartão. Cancele quando quiser.</p>\n<p class="sem-baixar">Funciona no navegador do celular e do computador, sem baixar app.</p>');
    expect(capa).not.toContain('Conheça o app');
    expect(html('web.html')).toContain('<h2 id="como-app">Use como app no celular</h2>');
    expect(h).toContain('<h2 id="planos">');
    expect(h).not.toMatch(/demo\.clarevo|Ver a demonstração|Como ter acesso|fase de testes|comece(\.html)?#acesso/);
    expect(h.match(/\/criar-conta/g)?.length).toBe(1);
    expect(/<section[^>]*aria-labelledby="planos"[\s\S]*?<\/section>/.exec(h)![0]).toContain('<a class="botao botao-principal" href="https://app.clarevo.app.br/criar-conta" rel="noopener noreferrer">Criar conta grátis</a>');
    expect(h).not.toContain('class="selo-loja"');
    // O botão do menu, antes do lançamento, é "Entrar", para a tela de entrar (D-128; a tela inicial do app web nunca, antes do lançamento).
    // Todas as páginas, nos dois estados, em site-estado.test.ts.
    expect(h).toContain('<a class="menu-cta" href="https://app.clarevo.app.br/entrar" rel="noopener noreferrer">Entrar</a>');
    expect(h).not.toContain('href="https://app.clarevo.app.br"');
    // A chamada final: "Assine aqui" e "Use no navegador".
    const final = /<div class="chamada-final">[\s\S]*?<\/div>\n<\/div>/.exec(h)![0];
    expect(final).toContain('<h2 id="comecar">Comece pelo seu mês</h2>');
    expect(final).toContain('<a class="botao botao-principal" href="#planos">Assine aqui</a>\n<a class="botao botao-suave" href="web">Use no navegador</a>');
    // Nenhum bloco de chamadas com mais de dois botões.
    for (const m of h.matchAll(/<(?:div|p) class="acoes">([\s\S]*?)<\/(?:div|p)>/g)) expect(m[1]!.match(/class="botao /g)?.length ?? 0).toBeLessThanOrEqual(2);
    // A faixa de confiança: um link só para Segurança e privacidade, com "Você decide o que entra" (era "Sem conexão com o seu banco").
    expect(h).not.toContain('Sem conexão com o seu banco');
    const faixa = /<p class="confianca"><a href="seguranca">[\s\S]*?<\/a><\/p>/.exec(h)?.[0] ?? '';
    for (const frase of ['Você decide o que entra', 'Sem anúncios e sem venda de dados', 'Não movimenta dinheiro nem oferece crédito']) expect(faixa, frase).toContain(`${frase}</span>`);
    expect(faixa.match(/<a\b/g)?.length).toBe(1);
    expect(faixa).toContain('<span class="so-leitor">. Mais em </span><span class="confianca-mais">Segurança e privacidade<svg');
    expect(capa).toContain(faixa);
    // Segurança continua dizendo, como informação, que o app não se conecta ao banco (uma vez, na pergunta recolhida).
    const seg = html('seguranca.html');
    const naoFaz = /<details class="duvida" id="nao-faz">\n<summary>O que o Clarevo faz e não faz<\/summary>[\s\S]*?<\/details>/.exec(seg)?.[0] ?? '';
    for (const frase of ['Não é banco', 'Não movimenta dinheiro', 'Não oferece crédito', 'não recomenda produtos financeiros', 'Não é atendimento de saúde e não substitui o acompanhamento de profissionais', 'Não se conecta ao seu banco e não pede senha bancária', 'tudo o que aparece no app foi anotado ou importado por você ou pelas pessoas da sua Família']) expect(naoFaz, frase).toContain(frase);
    expect(seg.match(/não se conecta ao seu banco/gi)?.length).toBe(1);
    // As três portas, cada uma com um link só.
    const portas = /<ul class="portas" role="list">[\s\S]*?<\/ul>/.exec(h)![0];
    expect([...portas.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual(['Pessoas e famílias', 'Quem trabalha por conta e MEI', 'Empresas']);
    expect([...portas.matchAll(/<a href="([^"]+)">/g)].map((m) => m[1])).toEqual(['planos/familia', 'mei', 'empresas/']);
    // "Você decide o que entra": o modelo de negócio e a empresa que nunca vê finanças.
    const decide = /<section[^>]*aria-labelledby="voce-decide"[\s\S]*?<\/section>/.exec(h)![0];
    for (const t of ['Só aparece no app o que você anota, importa ou manda por mensagem.', 'O Clarevo ganha com a assinatura', 'Sem anúncios, sem venda de dados e sem indicar produto financeiro.', 'A empresa nunca vê as suas finanças']) expect(decide, t).toContain(t);
    expect(h).not.toMatch(PROMESSAS_PROIBIDAS);
    expect(h).not.toContain('não é atendimento de saúde');
    expect(h).not.toContain('eficácia clínica');
    // O vídeo de celular do Resumo na capa e, desde a D-143, a tela parada da meta com a foto em "Como funciona" (era o vídeo da fatura por
    // print, que continua em O app). Desde 27/11/2026, o bloco "Use no navegador ou no celular" tem o vídeo do Resumo no computador (no
    // lugar da captura parada), a terceira tela com a legenda da demonstração.
    expect(h.match(/<figure class="celular celular-video" data-video /g)?.length).toBe(1);
    expect(h.match(/<figure class="larga larga-video so-tela-larga" data-video /g)?.length).toBe(1);
    expect(h.match(/<figure class="celular">/g)?.length).toBe(1);
    expect(h).not.toContain('<figure class="larga">');
    expect(h.match(/<figcaption>Tela da demonstração, com dados fictícios<\/figcaption>/g)?.length).toBe(3);
    // As portas sem a frase que repetia os três títulos (D-143, `docs/57_JEITO_DE_FALAR.md`); a primeira porta continua com o Pessoal de
    // cada pessoa só dela.
    expect(h).toContain('<h2 id="para-quem">Para quem é</h2>\n<ul class="portas" role="list">');
    expect(h).toContain('<p>O seu Pessoal e, se quiser, uma Família de até 6 pessoas, com as contas da casa em comum e o Pessoal de cada pessoa só dela.</p>');
    for (const alvo of ['app/', 'web', 'empresas/', 'mei', 'planos', 'seguranca', 'sobre']) expect(h, alvo).toContain(`href="${alvo}"`);
    // Sem selos das lojas, depoimento, cliente, prêmio nem número de uso inventado. "R$" com número só na seção Planos e, desde a D-137, no
    // exemplo de conversa pelo Telegram (a resposta de verdade do bot, "Gasto: Mercado, R$ 52,30"); "grátis" só na seção Planos, na linha
    // curta da capa e nas perguntas (o teste grátis é uma condição do plano).
    const foraDosPlanos = h.replace(/<section[^>]*aria-labelledby="planos"[\s\S]*?<\/section>/, '');
    expect(foraDosPlanos).not.toBe(h);
    expect(h).not.toMatch(/<img[^>]*(apple|google|store|play)/i);
    const semAConversa = foraDosPlanos.replace(/<figure class="conversa">[\s\S]*?<\/figure>/, '');
    expect(semAConversa).not.toBe(foraDosPlanos);
    expect(semAConversa).not.toMatch(/R\$\s?\d/);
    expect([...foraDosPlanos.matchAll(/R\$\s?[\d.,]+/g)].map((m) => m[0])).toEqual(['R$\u00a052,30']);
    expect(
      foraDosPlanos
        .replace(/<p class="estado-produto">[^<]*<\/p>/, '')
        .replace(/<section[^>]*aria-labelledby="perguntas"[\s\S]*?<\/section>/, '')
        .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ''),
    ).not.toMatch(/gr[áa]tis/i);
    expect(h).not.toMatch(/depoimento|milh[õo]es|\d+\s*mil\s+(pessoas|usu)|melhor|pr[êe]mio|nossos clientes|Clarevo Plus/i);
    expect(h).not.toMatch(/Download on the|App Store badge|Get it on/i);
    // Os dados estruturados: Organization (com a frase de marca), SoftwareApplication (sem nota nem avaliação) e FAQPage (D-128). Antes do
    // lançamento, sem oferta: os planos estão "Em breve" e ninguém assina ainda (os planos com preço, no site lançado, em site-estado.test.ts).
    const dados = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
    expect(dados.map((d) => d['@type'])).toEqual(['Organization', 'SoftwareApplication', 'FAQPage']);
    expect(dados[0].slogan).toBe('Cuidar da vida financeira faz parte de cuidar de você.');
    expect(dados[1]).toMatchObject({ name: 'Clarevo', applicationCategory: 'FinanceApplication', operatingSystem: 'Web' });
    expect(dados[1]).not.toHaveProperty('offers');
    expect(JSON.stringify(dados[1])).not.toMatch(/aggregateRating|ratingValue/);
  });

  // D-128 (pedido do Enzo, 26/11/2026): entre os Planos e a chamada final, "Use no navegador ou no celular" (com o link para web.html) e as
  // perguntas frequentes, com respostas curtas e verdadeiras e os dados estruturados FAQPage com o mesmo texto.
  it('a página inicial tem "Use no navegador ou no celular" e nove perguntas frequentes (D-137), com FAQPage igual ao texto e sem prometer recurso futuro', () => {
    const h = html('index.html');
    const web = /<section[^>]*aria-labelledby="na-web"[\s\S]*?<\/section>/.exec(h)![0];
    expect(web).toContain('<h2 id="na-web">Use no navegador ou no celular</h2>');
    // D-136 ("caminho A"): sem loja com endereço, o celular é a versão web na tela inicial, e a assinatura é toda na web.
    for (const t of ['A mesma conta no computador e no celular: o que você anota num aparece no outro.', 'No computador, é só abrir o navegador.', 'o menu ao lado', 'A assinatura é paga na web, com cartão ou Pix, pelo serviço de pagamento.', 'No celular, use o navegador e, se quiser, ponha o Clarevo na tela inicial, para abrir pelo ícone, como um app.']) expect(web, t).toContain(t);
    expect(web).not.toMatch(/App Store|Google Play|lojas|em breve/i);
    expect(web).toContain('<a class="botao botao-suave" href="web">Ver como é usar no navegador</a>');
    // Desde 27/11/2026, o vídeo do Resumo no computador (no lugar da captura parada), só na tela larga.
    expect(web).toMatch(/<figure class="larga larga-video so-tela-larga" data-video data-titulo="O Resumo no computador"><div class="larga-moldura"><video muted loop playsinline preload="none" width="1600" height="1000" poster="imagens\/video-computador-resumo\.[0-9a-f]{10}\.png"/);
    expect(web).not.toMatch(/desconto|mais barato|R\$\s?\d/i);
    const perguntas = /<section[^>]*aria-labelledby="perguntas"[\s\S]*?<\/section>/.exec(h)![0];
    const resumos = [...perguntas.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
    // D-137 (03/12/2026): "Preciso baixar algum app?" e "Funciona com o meu banco e o meu cartão?" em volta da pergunta do banco, e "Como
    // falo com o suporte?" no fim.
    expect(resumos).toEqual([
      'Posso cancelar quando quiser?',
      'Quem vê os meus dados?',
      'Preciso baixar algum app?',
      'O Clarevo se conecta ao meu banco?',
      'Funciona com o meu banco e o meu cartão?',
      'Como funciona o plano Família?',
      'Tenho MEI ou trabalho por conta. Serve para mim?',
      'O que acontece depois dos 14 dias grátis?',
      'Como falo com o suporte?',
    ]);
    // Recolhidas (sem JavaScript), no desenho das de Segurança.
    expect([...perguntas.matchAll(/<details class="duvida" id="pergunta-([a-z-]+)">/g)].map((m) => m[1])).toEqual(['cancelar', 'quem-ve', 'baixar', 'banco', 'meu-banco', 'familia', 'mei', 'depois', 'suporte']);
    expect(perguntas).not.toMatch(/<details[^>]*\sopen/);
    // Respostas verdadeiras: o Pessoal só da pessoa, a empresa sem finanças, sem conexão com banco, a Família de até 6 pessoas, o Espaço
    // Negócio incluído e o "só ver e exportar". Nada de Open Finance, de recurso futuro nem de nome de banco.
    for (const t of ['O seu Pessoal é só seu', 'nunca os seus valores, categorias ou metas', 'não se conecta a bancos e não pede senha bancária', 'Até 6 pessoas na mesma assinatura', 'O Espaço Negócio vem nos dois planos, sem custo a mais', 'só para ver e exportar', 'Nada é cobrado sem você assinar.']) expect(perguntas, t).toContain(t);
    expect(perguntas).not.toMatch(/Open Finance|em breve|futur|ainda não|por enquanto|\bhoje\b|Telegram|WhatsApp/i);
    // D-137: sem loja com endereço (D-136), não é preciso baixar app: o navegador e a tela inicial do celular, sem falar das lojas.
    const resposta = (id: string) => new RegExp(`<details class="duvida" id="pergunta-${id}">[\\s\\S]*?<div class="duvida-corpo"><p>([\\s\\S]*?)</p></div>`).exec(perguntas)![1]!;
    expect(resposta('baixar')).toBe('Não. O Clarevo funciona no navegador do celular e do computador. No celular, ele pode ficar na tela inicial e abrir pelo ícone, como um app.');
    expect(resposta('meu-banco')).toBe('Sim, com qualquer banco e qualquer cartão. Você digita os gastos, importa o extrato ou a fatura em arquivo ou print, ou manda uma mensagem, e não precisa trocar de banco.');
    // O suporte: o e-mail fica na página de Suporte (os dados estruturados levam o texto como está, sem trocar marcador), o prazo de resposta
    // do estado do produto (`prazoDeResposta`, o mesmo de Suporte e Sobre; sem ele, a frase sai, site-estado.test.ts) e a Ajuda, com os dois
    // links só na página.
    const { ESTADO_DO_PRODUTO } = require(join(ROOT, 'scripts', 'site', 'config.js')) as { ESTADO_DO_PRODUTO: { prazoDeResposta: string } };
    const prazo = ESTADO_DO_PRODUTO.prazoDeResposta;
    // D-138 (04/12/2026, decisão do Enzo): "Até 2 dias úteis", o mesmo prazo da seção 13 dos Termos de Uso (textos-legais.test.ts).
    expect(prazo).toBe('até 2 dias úteis');
    expect(resposta('suporte')).toBe(`Por e-mail, no endereço que está na <a href="suporte">página de Suporte</a>. Respondemos em ${prazo}. Na <a href="ajuda/">Ajuda</a>, há o passo a passo de cada recurso do app.`);
    expect(html('suporte.html')).toContain(`<li>Prazo de resposta: ${prazo}</li>`);
    // Os pedidos sobre dados pessoais têm o prazo da Política (seção 12, LGPD art. 19, II), dito também em Suporte (D-138).
    expect(html('suporte.html')).toContain('</a>, com resposta completa em até 15 dias, como diz a Política de privacidade</li>');
    expect(perguntas).not.toMatch(/\[[A-ZÀ-Ú -]+\]|mailto:/i);
    expect(html('suporte.html')).toContain(dadoDoSite('E-MAIL DE SUPORTE'));
    const faq = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!)).find((d) => d['@type'] === 'FAQPage');
    expect(faq.mainEntity.map((q: { name: string }) => q.name)).toEqual(resumos);
    expect(JSON.stringify(faq)).not.toMatch(/<a\b|href|\[[A-ZÀ-Ú -]+\]|\w@\w/);
    for (const q of faq.mainEntity as { '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } }[]) {
      expect(q['@type']).toBe('Question');
      expect(q.acceptedAnswer['@type']).toBe('Answer');
      // Na página, o mesmo texto; só a resposta do suporte tem links, que os dados estruturados não levam.
      const naPagina = [...perguntas.matchAll(/<div class="duvida-corpo"><p>([\s\S]*?)<\/p><\/div>/g)].map((m) => m[1]!.replace(/<a href="[^"]+">([^<]+)<\/a>/g, '$1'));
      expect(naPagina, q.name).toContain(q.acceptedAnswer.text);
    }
  });

  // D-137 (03/12/2026, do estudo com Nubank, PicPay, Seox e Pierre): no primeiro passo de "Como funciona", um exemplo de conversa pelo
  // Telegram, com a resposta de verdade do bot (feita pelo núcleo na geração), o texto no DOM, o "digitando" só de desenho, sem logotipo do
  // Telegram, e uma animação só de CSS, presa à rolagem, que fica parada com movimento reduzido. Desde a D-143 (31/12/2026), o terceiro
  // passo é o das metas, com a tela da meta "Viagem de férias" (a foto do Brasil no alto) ao lado, no lugar do vídeo da fatura.
  it('"Como funciona" tem, no primeiro passo, o exemplo de conversa pelo Telegram com a resposta de verdade do bot, acessível e parado com movimento reduzido', () => {
    const h = html('index.html');
    const comoFunciona = /<section[^>]*aria-labelledby="como-funciona"[\s\S]*?<\/section>/.exec(h)![0];
    const passos = [...comoFunciona.matchAll(/<li><h3>([^<]+)<\/h3>([\s\S]*?)<\/li>/g)];
    expect(passos.map((m) => m[1])).toEqual(['Anote do jeito mais fácil', 'Veja o mês', 'Acompanhe as metas']);
    expect(passos[2]![2]).toContain('<p>Cada meta mostra o guardado, o que falta e, com prazo, quanto guardar por mês. A foto vem do nome da meta, ou você escolhe a sua.</p>');
    expect(h.match(/<figure class="conversa">/g)?.length).toBe(1);
    const figura = /<figure class="conversa">[\s\S]*?<\/figure>/.exec(passos[0]![2]!)![0];
    // A mensagem e a resposta: a leitura do núcleo acha Mercado, R$ 52,30, categoria Mercado, e a resposta é a do bot para "anotado" no
    // Pessoal, com a conta que todo espaço novo ganha, numa data fixa.
    expect(readWhatsAppMessage('mercado 52,30', '2026-11-10')).toMatchObject({ type: 'anotar', kind: 'despesa', amountCents: 5230, description: 'Mercado', category: 'Mercado', card: null });
    const resposta = whatsappOutcomeReply(
      { result: 'anotado', space: { kind: 'pessoal', name: 'Pessoal' }, record: { kind: 'despesa', amount_cents: 5230, occurred_on: '2026-11-10', description: 'Mercado', category: 'Mercado', account_name: DEFAULT_ACCOUNT_NAME }, today: '2026-11-10' },
      '2026-11-10',
      'telegram',
    )!;
    expect(resposta).toBe('Anotado no espaço Pessoal:\nGasto: Mercado, R$ 52,30\nCategoria: Mercado\nData: hoje, 10/11\nSaiu de: Conta principal\n\nSe algo ficou errado, responda DESFAZER.');
    // Revisão independente da D-137: o núcleo escreve "Data: hoje, 10/11"; o site tira o dia (com ele, a resposta parece errada em qualquer
    // outro dia). Se o núcleo deixar de escrever "hoje, " seguido do dia, este teste e a geração falham.
    expect(resposta).toMatch(/^Data: hoje, \d{2}\/\d{2}$/m);
    const noSite = resposta.replace(/^(Data: hoje), \d{2}\/\d{2}$/m, '$1');
    expect(noSite).toContain('\nData: hoje\nSaiu de:');
    expect(figura).not.toMatch(/hoje, |\d{2}\/\d{2}/);
    const paragrafos = noSite.split('\n\n').map((b, i) => `<p>${i === 0 ? '<span class="so-leitor">Clarevo: </span>' : ''}${b.split('\n').map(esc).join('<br>')}</p>`).join('');
    expect(figura).toContain(`<p class="balao balao-pessoa"><span class="so-leitor">Você: </span>mercado 52,30</p>\n<div class="conversa-resposta">\n<span class="balao balao-digitando" aria-hidden="true"><span></span><span></span><span></span></span>\n<div class="balao balao-clarevo">${paragrafos}</div>`);
    // Acessível: a figura com a legenda, o cabeçalho de enfeite e os três pontos escondidos do leitor de tela; nada de logotipo nem de link
    // do Telegram (o ícone é o balão de conversa do site).
    expect(figura).toContain('<figcaption>Exemplo de conversa com o Clarevo no Telegram</figcaption>');
    expect(figura).toContain('<p class="conversa-topo" aria-hidden="true">');
    expect(figura).not.toMatch(/<img|<a\b|telegram\.(org|me)|t\.me\//i);
    expect(figura.match(/<svg/g)?.length).toBe(1);
    // D-143: ao lado dos passos, a tela da meta com a foto (captura parada da demonstração, sem valor em reais no texto alternativo).
    const telaDaMeta = /<\/ol>\n(<figure class="celular"><div class="celular-moldura"><img src="imagens\/meta-viagem\.[0-9a-f]{10}\.png" alt="([^"]+)"[^>]*loading="lazy"[^>]*><\/div><figcaption>Tela da demonstração, com dados fictícios<\/figcaption><\/figure>)/.exec(comoFunciona);
    expect(telaDaMeta, 'a tela da meta ao lado dos passos').not.toBeNull();
    expect(telaDaMeta![2]).toContain('Tela da meta Viagem de férias');
    expect(telaDaMeta![2]).not.toMatch(/R\$|\d/);
    expect(comoFunciona).not.toContain('<video');
    // A animação: só CSS, só com movimento e só onde o navegador prende a animação à rolagem; parado, as duas mensagens à vista e o
    // "digitando" escondido. Com movimento reduzido (ou na impressão), nada disso vale.
    const css = html('estilo.css');
    const animada = /@media screen and \(prefers-reduced-motion:no-preference\)\{\s*@supports \(animation-timeline:view\(\)\)\{([\s\S]*?\})\s*\}\s*\}/.exec(css)![1]!;
    for (const t of ['.conversa-tela{view-timeline:--conversa block}', 'animation-timeline:--conversa', '.balao-pessoa{animation-name:conversa-pessoa}', '.balao-digitando{display:flex;animation-name:conversa-digitando}', '.balao-clarevo{animation-name:conversa-clarevo}']) expect(animada, t).toContain(t);
    expect(css.replace(animada, '')).not.toMatch(/animation(?:-name)?:[^;{}]*conversa-|view-timeline/);
    expect(css).toMatch(/\.balao-digitando\{display:none;/);
    expect(css).not.toMatch(/\.(?:balao|conversa)[^{]*\{[^}]*(?:infinite|animation-iteration-count)/);
    // Sem cor de alerta: as cores do site.
    expect(/\.balao-pessoa\{[^}]*\}/.exec(css)![0]).toContain('background:var(--botao)');
  });

  // D-143 (31/12/2026, brasilidade no site, `docs/56_BRASILIDADE.md`, proposta C): embaixo do exemplo de conversa, três mensagens com
  // palavras do dia a dia do Brasil e a categoria em que a leitura do núcleo (a mesma do bot) põe cada uma. A categoria vem da geração, e
  // este teste confere de novo com o núcleo: se a leitura mudar, o site e o teste param.
  it('"Como funciona" tem as palavras daqui embaixo da conversa, cada mensagem com a categoria que o núcleo acha, sem valor em reais', () => {
    const h = html('index.html');
    const comoFunciona = /<section[^>]*aria-labelledby="como-funciona"[\s\S]*?<\/section>/.exec(h)![0];
    // Dentro do primeiro passo, logo depois da figura da conversa.
    expect(comoFunciona).toMatch(/<\/figure>\n<div class="palavras-daqui">\n<p>Escreva do seu jeito:<\/p>\n<ul role="list">/);
    const bloco = /<div class="palavras-daqui">[\s\S]*?<\/div>/.exec(comoFunciona)![0];
    const itens = [...bloco.matchAll(/<li><span class="palavra">([^<]+)<\/span><span class="so-leitor"> entra em <\/span><svg [^>]*aria-hidden="true"[^>]*>.*?<\/svg><span class="palavra-categoria">([^<]+)<\/span><\/li>/g)].map((m) => [m[1]!, m[2]!]);
    expect(itens).toEqual([['busão 5', 'Transporte'], ['botijão 110', 'Moradia'], ['açaí 18', 'Lazer']]);
    expect(bloco.match(/<li>/g)?.length).toBe(3);
    for (const [mensagem, categoria] of itens) expect(readWhatsAppMessage(mensagem!, '2026-11-10'), mensagem).toMatchObject({ type: 'anotar', kind: 'despesa', category: categoria });
    expect(bloco).not.toMatch(/R\$|<a\b|<img/);
    expect(h.match(/class="palavras-daqui"/g)?.length).toBe(1);
  });

  // D-143: "Neste mês" na página inicial, com os temas de Aprender do mês de hoje, do mesmo calendário do card "Neste mês" do app e da
  // Agenda. O site é gerado e não sabe a data: a página sai com os meses que têm tema, cada um escondido, e o título "Agenda financeira"
  // com um texto geral à vista; o script do próprio site lê só o mês do relógio do aparelho e, com tema no mês, põe "Neste mês" no título.
  // Sem JavaScript e nos meses sem tema, ficam o título e o texto gerais: "Neste mês" nunca fica em cima de um texto sobre o ano todo.
  it('"Neste mês" (D-143): os meses do calendário do núcleo, escondidos, o título e o texto gerais à vista, a Agenda e um script que só lê o mês do aparelho', () => {
    const h = html('index.html');
    const secao = /<section[^>]*aria-labelledby="neste-mes"[\s\S]*?<\/section>/.exec(h)![0];
    expect(secao).toContain(`<div class="neste-mes" data-neste-mes>\n<h2 id="neste-mes" data-mes-titulo="${SEASONAL_TEXT.title}">Agenda financeira</h2>\n<p class="lead-bloco" data-mes-geral>Cada época do ano tem os seus temas: IPVA e IPTU, volta às aulas, Imposto de Renda, férias e 13º salário.</p>`);
    // O título geral é o da página da Agenda, para onde o botão leva.
    expect(html('aprender/agenda.html')).toContain('<h1>Agenda financeira</h1>');
    // O texto geral não chama de "contas" o que é dinheiro que entra (férias e 13º salário).
    expect(secao).not.toMatch(/tem as suas contas/);
    const meses = [...secao.matchAll(/<div class="neste-mes-do-mes" data-mes="(\d+)" hidden>\n<p class="lead-bloco">([^<]+)<\/p>\n<ul class="temas" role="list">\n([\s\S]*?)\n<\/ul>\n<\/div>/g)];
    // Os mesmos meses e os mesmos temas, na mesma ordem, do calendário do núcleo (só temas publicados; mês sem tema fica de fora).
    const publicados = new Map(publishedTopics().filter((t) => !t.legacy).map((t) => [t.slug as string, t]));
    const esperados = SEASONAL_CALENDAR.map((m) => ({ mes: m.month, slugs: m.slugs.filter((x) => publicados.has(x)) })).filter((m) => m.slugs.length > 0);
    expect(esperados.length).toBeGreaterThanOrEqual(8);
    expect(meses.map((m) => Number(m[1]))).toEqual(esperados.map((m) => m.mes));
    meses.forEach((m, i) => {
      const esperado = esperados[i]!;
      expect(m[2], `mês ${esperado.mes}`).toBe(SEASONAL_TEXT.caption(formatMonthName(`2000-${String(esperado.mes).padStart(2, '0')}`)));
      expect([...m[3]!.matchAll(/<li><a class="cartao" href="aprender\/([a-z0-9-]+)"><span class="titulo-cartao">([^<]+)<\/span>/g)].map((x) => [x[1], x[2]]), `mês ${esperado.mes}`).toEqual(esperado.slugs.map((slug) => [slug, esc(publicados.get(slug)!.title)]));
      for (const slug of esperado.slugs) expect(gerado.arquivos.has(`aprender/${slug}.html`), slug).toBe(true);
    });
    // Só os meses ficam escondidos; o título, o texto geral e o link da Agenda ficam à vista sem JavaScript.
    expect(secao.match(/\shidden[\s>]/g)?.length).toBe(meses.length);
    expect(secao).toContain('<p class="acoes"><a class="botao botao-suave" href="aprender/agenda">Ver a agenda do ano</a></p>');
    expect(gerado.arquivos.has('aprender/agenda.html')).toBe(true);
    // Sem valor em reais (na página inicial, só na seção Planos e na conversa) e sem promessa.
    expect(secao).not.toMatch(/R\$\s?\d|gr[áa]tis|melhor/i);
    // O script: só na página inicial, do próprio site, lê só a data do aparelho; não pede, não guarda e não envia nada.
    expect(h).toContain('<script src="js/neste-mes.js" defer></script>');
    for (const [nome, conteudo] of gerado.arquivos) if (nome.endsWith('.html') && nome !== 'index.html') expect(texto(conteudo), nome).not.toContain('neste-mes.js');
    const js = html('js/neste-mes.js');
    expect(js).toContain("document.querySelector('[data-neste-mes]')");
    expect(js).toContain('new Date().getMonth() + 1');
    expect(js).toContain("titulo.textContent = titulo.getAttribute('data-mes-titulo')");
    expect(js).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB|navigator\.|location\.|import\(|eval\(|innerHTML/);
    expect(html('_headers')).toContain('js/neste-mes.js');
  });

  // Planos (16/11/2026, pedido do Enzo): no início, com os nomes, os preços e as frases do núcleo. Desde 26/11/2026 (D-128), antes do
  // lançamento cada cartão leva a fita "Em breve" (com o "em breve" também no título, para o leitor de tela), e a frase "A assinatura pelo app
  // abre no lançamento" e a etiqueta "Preços no lançamento" saíram; embaixo dos cartões, uma linha só com o teste e o "só ver e exportar".
  it('Planos: os dois planos com os textos do núcleo, a fita "Em breve" só antes do lançamento e uma linha só com o teste, sem nada de "lançamento"', () => {
    const h = html('index.html');
    expect(h).toContain('<h2 id="planos">');
    expect(h).not.toContain(ACCESS_TEXT.notOpenYet);
    expect(h).not.toContain('Preços no lançamento');
    expect(SUBSCRIBE_OPEN).toBe(false);
    const { conteudoPlanos } = require(join(ROOT, 'scripts', 'site', 'paginas', 'inicio.js')) as {
      conteudoPlanos: (planos: unknown, u: (d: string) => string, estado?: { lancado: boolean; assinaturaAberta: boolean }) => string;
    };
    const { catalogo } = require(join(ROOT, 'scripts', 'site', 'catalogo.js')) as { catalogo: () => { PLANOS: { aberta: boolean } } };
    const { PLANOS } = catalogo();
    expect(PLANOS.aberta).toBe(SUBSCRIBE_OPEN);
    const secao = conteudoPlanos(PLANOS, (d) => d);
    expect(secao).toContain(`<h2 id="planos">${ACCESS_TEXT.plansTitle}</h2>`);
    expect(secao.match(/<h3>/g)?.length).toBe(2);
    for (const plano of ['individual', 'familiar'] as const) {
      // A fita no canto, só desenho, e o "em breve" no título para o leitor de tela.
      expect(secao).toContain(`<article class="cartao plano plano-link com-fita">\n<span class="fita-em-breve" aria-hidden="true">Em breve</span>\n<h3>${PLAN_NAME[plano]}<span class="so-leitor"> (em breve)</span></h3>`);
      // O site junta "R$" e o número com espaço sem quebra (esc), para o preço não partir entre linhas.
      expect(secao).toContain(`<span class="preco-valor">${planPriceAmount(plano).replace("R$ ", "R$\u00a0")}</span>${SUBSCRIPTION_SCREEN_TEXT.perMonth}</p>`);
      // D-127: o preço anual logo abaixo do mensal, com o equivalente por mês dito como equivalente, do núcleo; desde 27/11/2026 (jornada de
      // compra, S6), também a diferença para 12 mensalidades, a mesma frase da tela Assinatura do app.
      expect(secao).toContain(
        `<p class="preco-anual">ou <span class="preco-valor-anual">${planPeriodPriceAmount(plano, 'anual').replace('R$ ', 'R$\u00a0')}</span> por ano (${PLAN_PERIOD_TEXT.equivalent(plano).replace(/^E/, 'e').replace('R$ ', 'R$\u00a0')}, ${PLAN_PERIOD_TEXT.saving(plano).replace('R$ ', 'R$\u00a0')})</p>`,
      );
    }
    expect(secao.match(/class="fita-em-breve"/g)?.length).toBe(2);
    // D-137 (03/12/2026): a escolha "Mensal" ou "Anual" antes dos cartões, só CSS: um grupo de opções de verdade (fieldset com legend e dois
    // radio, com o nome do grupo e das opções da tela Assinatura do app), o mensal primeiro e marcado (PLAN_PERIOD_ORDER e
    // PLAN_PERIOD_DEFAULT), e nada interativo dentro dos cartões (cada um continua com um link só).
    expect(secao).toContain(
      `<fieldset class="periodo-planos">\n<legend>${PLAN_PERIOD_TEXT.choiceLabel}</legend>\n<div class="periodo-opcoes"><label class="periodo-opcao"><input type="radio" name="periodo-dos-planos" value="mensal" checked><span>Mensal</span></label><label class="periodo-opcao"><input type="radio" name="periodo-dos-planos" value="anual"><span>Anual</span></label></div>\n</fieldset>\n<div class="grade">`,
    );
    expect(PLAN_PERIOD_TEXT.choiceLabel).toBe('Período da assinatura');
    expect(PLAN_PERIOD_ORDER).toEqual(['mensal', 'anual']);
    expect(PLAN_PERIOD_DEFAULT).toBe('mensal');
    for (const cartao of secao.match(/<article[\s\S]*?<\/article>/g)!) {
      expect(cartao.match(/<(a|input|button|label)\b/g)).toEqual(['<a']);
      // Os dois períodos, um bloco para cada: no mensal, o preço por mês e o anual embaixo; no anual, o preço por ano, o equivalente por
      // mês, a diferença para 12 mensalidades e "Uma cobrança por ano.", os textos da tela Assinatura do app, e o mensal em letra menor
      // (`PLAN_PERIOD_TEXT.other`, revisão independente da D-137): os dois preços sempre à vista, como no app.
      expect([...cartao.matchAll(/<div class="preco-periodo" data-periodo="([a-z]+)">/g)].map((m) => m[1])).toEqual(['mensal', 'anual']);
    }
    for (const plano of ['individual', 'familiar'] as const) {
      expect(secao).toContain(
        `<div class="preco-periodo" data-periodo="anual">\n<p class="preco"><span class="preco-valor">${esc(planPeriodPriceAmount(plano, 'anual'))}</span> por ano</p>\n<p class="preco-detalhe">${esc(`${PLAN_PERIOD_TEXT.equivalent(plano)}, ${PLAN_PERIOD_TEXT.saving(plano)}. ${PLAN_PERIOD_TEXT.optionHint.anual}.`)}</p>\n<p class="preco-outro">${esc(`${PLAN_PERIOD_TEXT.other(plano, 'anual')}.`)}</p>\n</div>`,
      );
    }
    expect(secao).toContain('<p class="preco-detalhe">Equivale a R$\u00a022,49 por mês, R$\u00a088,90 a menos que 12 mensalidades. Uma cobrança por ano.</p>\n<p class="preco-outro">No mensal: R$\u00a029,90 por mês.</p>');
    expect(secao).toContain('<p class="preco-outro">No mensal: R$\u00a069,90 por mês.</p>');
    // O estilo: o anual escondido de início (display: none, para o leitor de tela também não ler), e a escolha "Anual" troca os dois, pela
    // irmã que vem depois da escolha (`~ .grade`); sem :has no navegador, a escolha some e o cartão fica como antes.
    const css = html('estilo.css');
    expect(css).toContain('.preco-periodo[data-periodo="anual"]{display:none}');
    expect(css).toContain('.periodo-planos:has(input[value="anual"]:checked)~.grade .preco-periodo[data-periodo="mensal"]{display:none}');
    expect(css).toContain('.periodo-planos:has(input[value="anual"]:checked)~.grade .preco-periodo[data-periodo="anual"]{display:block}');
    expect(css).toContain('@supports not selector(:has(*)){.periodo-planos{display:none}}');
    expect(css).toContain('.periodo-opcao input:focus-visible+span{outline:3px solid var(--foco);outline-offset:2px}');
    // Na página, a mesma escolha antes dos cartões do início e de planos.html; a capa de cada plano fica sem ela (um preço só, os dois
    // períodos já à vista um embaixo do outro).
    for (const nome of ['index.html', 'planos.html']) expect(html(nome).match(/<fieldset class="periodo-planos">/g)?.length, nome).toBe(1);
    for (const nome of ['planos/individual.html', 'planos/familia.html']) expect(html(nome), nome).not.toContain('periodo-planos');
    expect(secao).toContain('R$\u00a0269,90</span> por ano (equivale a R$\u00a022,49 por mês, R$\u00a088,90 a menos que 12 mensalidades)');
    expect(secao).toContain('R$\u00a0629,90</span> por ano (equivale a R$\u00a052,49 por mês, R$\u00a0208,90 a menos que 12 mensalidades)');
    for (const p of ACCESS_TEXT.plans) expect(secao).toContain(p.who);
    // Uma linha só embaixo dos cartões: o teste, o cancelamento e o "só ver e exportar", com o passo a passo da assinatura na Ajuda.
    // Aqui o link vem como o gerador o entrega (`(d) => d`); na página, ele sai limpo (`ajuda/conta#guia-assinatura`).
    expect(secao).toContain('<p class="nota nota-planos">14 dias grátis, sem cartão. Cancele quando quiser. Depois do teste, sem assinatura, só ver e exportar. <a href="ajuda/conta.html#guia-assinatura">Como funciona a assinatura</a></p>');
    expect(html('ajuda/conta.html')).toContain('id="guia-assinatura"');
    expect(secao).not.toMatch(/[\u2013\u2014]|\b(?:no|até o|antes do|para o) lançamento\b/);
    // Lançado, a fita some (e o título fica só com o nome).
    const lancado = conteudoPlanos(PLANOS, (d) => d, { lancado: true, assinaturaAberta: true });
    expect(lancado).not.toMatch(/fita-em-breve|em breve|com-fita/i);
    for (const plano of ['individual', 'familiar'] as const) expect(lancado).toContain(`<article class="cartao plano plano-link">\n<h3>${PLAN_NAME[plano]}</h3>`);
  });

  // Espaço Negócio no site (D-115, a partir de D-113 e docs/52): o recurso em O app, com a tela da demonstração e o link da Ajuda, o
  // cartão de "Para quem é" na página inicial e a página Planos. O texto do site descreve a tela de visão geral sem o nome dela, que muda no app ("Seu negócio").
  it('Espaço Negócio: o recurso em O app (com a tela do cenário "negocio" nos dois temas), o cartão na página inicial e a Ajuda', () => {
    const app = html('app/index.html');
    const recurso = /<article class="recurso" id="negocio" aria-labelledby="t-negocio">[\s\S]*?<\/article>/.exec(app)?.[0] ?? '';
    const guia = GUIDE_ENTRIES.find((x) => x.id === 'negocio')!;
    expect(recurso).toContain('<h3 id="t-negocio">Espaço Negócio</h3>');
    expect(recurso).toContain(`<p>${esc(guia.purpose)}</p>`);
    // Revisão de 18/11/2026: o Espaço Negócio não é diferença entre os planos (o app não limita por plano), com o mesmo texto neutro em
    // O app, na página inicial e em Planos. Desde a D-144 (02/01/2027), o recurso tem a frase do guia, esta nota (o que protege: não custa
    // a mais e não faz contabilidade nem imposto) e o link do passo a passo; a Retirada para o Pessoal e a tela do negócio estão na página
    // do MEI (conferida abaixo) e na Ajuda.
    expect(recurso).toContain('<p>Incluído na assinatura: um negócio por pessoa, sem custo a mais. É leve: o Clarevo não faz contabilidade nem cálculo de impostos.</p>');
    expect(recurso).not.toMatch(/<ul|<li/);
    expect(recurso).toContain('<p class="pequeno"><a href="../ajuda/negocio#guia-negocio" aria-label="Como usar, passo a passo: Espaço Negócio">Como usar, passo a passo</a></p>');
    // Só no tema claro, como as outras telas de O app (revisão: um celular escuro entre os claros parecia defeito).
    expect(recurso).toMatch(/<img src="\.\.\/imagens\/negocio\.[0-9a-f]{10}\.png" alt="Tela do negócio Sacolé da Maria/);
    expect(recurso).not.toContain('<picture>');
    expect([...gerado.arquivos.keys()].some((k) => k.startsWith('imagens/negocio-escura.'))).toBe(false);
    // Depois de Família.
    expect(app.indexOf('id="t-negocio"')).toBeGreaterThan(app.indexOf('id="t-familia"'));
    // A Ajuda tem a entrada e a busca acha.
    expect(html('ajuda/negocio.html')).toContain('id="guia-negocio"');
    expect(html('ajuda/index.html')).toContain('href="negocio"');
    expect(html('ajuda/indice.json')).toContain('guia-negocio');
    // A porta "Quem trabalha por conta e MEI" da página inicial (D-125) leva à página do MEI, que mostra só o Espaço Negócio de hoje.
    const inicio = html('index.html');
    const paraQuem = /<section[^>]*aria-labelledby="para-quem"[\s\S]*?<\/section>/.exec(inicio)![0];
    expect(paraQuem.match(/<li class="porta">/g)?.length).toBe(3);
    expect(paraQuem).toContain('<h3>Quem trabalha por conta e MEI</h3>');
    expect(paraQuem).toContain('<a href="mei">Ver o Espaço Negócio</a>');
    expect(paraQuem).toContain('Incluído na assinatura.');
    const mei = html('mei.html');
    expect(mei).toContain('<h1>O dinheiro do negócio separado do da casa.</h1>');
    for (const t of ['Retirada para o Pessoal', 'Trazer dinheiro do Pessoal', 'A receber', 'Recebi', 'Nota e quem pagou', 'limite anual do MEI', 'DAS do mês', 'Incluído na assinatura, no plano Individual e no Família: um negócio por pessoa, sem custo a mais.', 'O Clarevo não faz contabilidade, não calcula imposto e não diz o que declarar']) expect(mei, t).toContain(t);
    // Nada do Clarevo Plus (D-116, D-123, D-124): negócio compartilhado, sócios, ajudantes, papéis, vários negócios ou acesso de contabilidade.
    const textoMei = mei.replace(/<script[\s\S]*?<\/script>/g, '');
    expect(textoMei).not.toMatch(/Plus|sóci|ajudante|compartilh|vários negócios|Contabilidade|contador/);
    // O limite do MEI sem o valor (o app mantém o número e a data da regra).
    expect(/<main[\s\S]*<\/main>/.exec(mei)![0]).not.toMatch(/R\$/);
    // D-128: a demonstração saiu da página do MEI (só fica como link de texto em O app e em Use no navegador); as chamadas são "Assine aqui",
    // para os planos, e "Conheça o app" na capa e "Use no navegador" no fim.
    expect(mei).not.toContain('demo.clarevo.app.br');
    expect(mei).toContain('<a class="botao botao-principal" href="planos">Assine aqui</a>\n<a class="botao botao-suave" href="app/">Conheça o app</a>');
    expect(mei).toContain('<a class="botao botao-principal" href="planos">Assine aqui</a>\n<a class="botao botao-suave" href="web">Use no navegador</a>');
    expect(mei).toContain('href="ajuda/negocio#guia-negocio"');
    for (const p of ['planos/individual.html', 'planos/familia.html']) expect(html(p), p).toContain('Incluído na assinatura: um negócio por pessoa, sem custo a mais.');
    for (const p of ['index.html', 'app/index.html', 'planos.html', 'planos/individual.html', 'planos/familia.html', 'mei.html']) expect(html(p), p).not.toMatch(/plano Individual inclui um negócio|Inclui o Espaço Negócio|Incluído no plano Individual/);
  });

  // O aviso de saúde (revisado no pacote do advogado, seção j) sem mudar o texto, fora do começo das páginas (D-115, retorno de quem testa:
  // "O negativo não deveria estar logo no começo da página. Isso é advertência, não propaganda."). Desde 19/11/2026 (pedido do Enzo), sai do
  // fim da página inicial e de Sobre e fica em Segurança e privacidade, dentro da pergunta recolhida "O que o Clarevo faz e não faz", e na
  // nota de ressalvas de Para empresas.
  it('o aviso de saúde, com o mesmo texto, fica na pergunta recolhida de Segurança e na nota de ressalvas de Para empresas, e não na página inicial nem em Sobre', () => {
    const { AVISO_DE_SAUDE } = require(join(ROOT, 'scripts', 'site', 'paginas', 'seguranca.js')) as { AVISO_DE_SAUDE: string };
    expect(AVISO_DE_SAUDE).toBe('O Clarevo não é atendimento de saúde e não promete resultado financeiro nem efeito sobre saúde mental, sono, produtividade ou tranquilidade. A vida financeira é uma dimensão do bem-estar, entre outras, e o app não tem eficácia clínica comprovada.');
    expect(readFileSync(join(ROOT, 'docs', 'legal', 'resumo-para-advogado.md'), 'utf8')).toContain('"O Clarevo não é atendimento de saúde e não promete resultado financeiro nem efeito sobre saúde mental, sono, produtividade ou tranquilidade."');
    // Desde 25/11/2026 (D-125), o texto de "Bem-estar financeiro, com apoio prático" está em Sobre ("Por que o Clarevo existe"), sem ressalva.
    const sobre = html('sobre.html');
    const porQue = /<section[^>]*aria-labelledby="por-que"[\s\S]*?<\/section>/.exec(sobre)![0];
    expect(porQue).not.toMatch(/não promete|O que o Clarevo não/);
    expect(porQue).toContain('dificuldade financeira não é falta de disciplina');
    for (const p of ['index.html', 'sobre.html', 'app/index.html', 'planos.html', 'mei.html']) {
      expect(html(p), p).not.toContain('eficácia clínica');
      expect(html(p), p).not.toContain('class="aviso-final"');
    }
    expect(html('estilo.css')).not.toContain('.aviso-final');
    // Em Segurança: uma vez só, dentro da pergunta recolhida (fechada) "O que o Clarevo faz e não faz", depois da nota sobre organização e educação financeira.
    const seg = html('seguranca.html');
    expect(seg.split(esc(AVISO_DE_SAUDE)).length - 1).toBe(1);
    const naoFaz = /<details class="duvida" id="nao-faz">[\s\S]*?<\/details>/.exec(seg)?.[0] ?? '';
    expect(naoFaz).toContain(`<p>${esc(AVISO_DE_SAUDE)}</p>`);
    expect(naoFaz.indexOf(esc(AVISO_DE_SAUDE))).toBeGreaterThan(naoFaz.indexOf('O Clarevo é uma ferramenta de organização e de educação financeira.'));
    expect(naoFaz).not.toMatch(/<details[^>]*\sopen/);
    const empresas = html('empresas/index.html');
    const primeira = /<section[^>]*aria-labelledby="bem-estar"[\s\S]*?<\/section>/.exec(empresas)![0];
    expect(primeira).not.toMatch(/não promete|não está incluído|não fazem parte/);
    // Revisão de 18/11/2026: as ressalvas ficam numa nota curta depois de "Como funciona", e não em cartões no bloco da NR-1.
    // Desde 27/11/2026, o bloco da NR-1 fica recolhido em "Mais detalhes" (um <details> com o id da seção de antes).
    const nr1 = /<details class="duvida" id="nr-1">[\s\S]*?<\/details>/.exec(empresas)![0];
    expect(nr1).not.toMatch(/<h3>O que não está incluído<\/h3>|não é atendimento de saúde/);
    const comoFunciona = /<section[^>]*aria-labelledby="como-funciona"[\s\S]*?<\/section>/.exec(empresas)![0];
    const nota = /<p class="nota nota-ressalvas">[\s\S]*?<\/p>/.exec(comoFunciona)?.[0] ?? '';
    for (const t of ['Atendimento psicológico, mentoria, palestras, laudos, PGR e relatórios de risco não fazem parte do que o Clarevo oferece hoje.', 'não promete redução de absenteísmo, de estresse nem de adoecimento', esc(AVISO_DE_SAUDE)]) expect(nota, t).toContain(t);
    expect(comoFunciona.indexOf('nota-ressalvas')).toBeGreaterThan(comoFunciona.indexOf('</ol>'));
    // Os Termos de uso não falam de saúde (seção 2, "O que o Clarevo não é", lista banco, dinheiro, crédito, conexão com banco, recomendação
    // e consultoria): o aviso continua só no site, revisado no pacote do advogado. Se os Termos ganharem uma cláusula de saúde, revise este teste.
    expect(readFileSync(join(ROOT, 'docs', 'legal', 'termos-de-uso.md'), 'utf8')).not.toMatch(/saúde/i);
  });

  // Indicadores mais fáceis de achar (D-115): "Indicadores de hoje" na página inicial, com o retrato e o script do painel, e o cartão dos
  // indicadores em Aprender e em Novidades. O menu principal não ganhou "Indicadores": não cabe sem quebrar a linha a partir de 1120 px.
  // Indicadores mais fáceis de achar (D-115). Desde 25/11/2026 (D-125), "Indicadores de hoje" saiu da página inicial (o estudo "Clarevo
  // frente ao mercado" e a D-065 recusam a notícia diária de mercado no começo): os números ficam no painel, com o link no rodapé de todas as
  // páginas e o cartão em Aprender e em Novidades.
  it('Indicadores: fora da página inicial, no painel com o link no rodapé, e o cartão em Aprender e em Novidades', () => {
    const inicio = html('index.html');
    expect(inicio).not.toContain('id="indicadores"');
    expect(inicio).not.toContain('data-painel');
    expect(inicio).not.toContain('indicadores/painel.js');
    expect(inicio).toContain('<a href="indicadores/">Indicadores</a>');
    const painel = html('indicadores/index.html');
    expect(painel).toContain('data-painel');
    for (const id of ['selic', 'cdi', 'ipca', 'poupanca', 'ptax']) expect(painel, id).toContain(`data-indicador="${id}"`);
    for (const [pagina, alvo] of [['aprender/index.html', '../indicadores/'], ['novidades/index.html', '../indicadores/']] as const) {
      expect(html(pagina), pagina).toContain(`<a class="cartao cartao-calculadoras" href="${alvo}"><span class="titulo-cartao">Indicadores oficiais</span>`);
    }
    const cabecalho = /<header class="topo">([\s\S]*?)<\/header>/.exec(inicio)![1]!;
    expect(cabecalho).not.toContain('Indicadores');
  });

  // Planos (D-115, 18/11/2026; separados por plano em 19/11/2026, pedido do Enzo: clicar num plano mostra o que aquele plano inclui, e não os
  // dois). Os cartões da página inicial levam à página de cada plano; planos.html é um resumo curto, com os dois cartões e o que muda; cada
  // página de plano tem o nome, o preço, para quem é, o que só ele tem, todos os recursos (com os links), como funciona a assinatura e os
  // caminhos para o outro plano e para o resumo, com os textos do núcleo.
  it('Planos: os cartões da página inicial levam à página de cada plano; planos.html resume os dois; cada página mostra só o próprio plano, com os recursos e a assinatura', () => {
    const PAGINAS_DOS_PLANOS = { individual: 'planos/individual.html', familiar: 'planos/familia.html' } as const;
    const inicio = html('index.html');
    const secao = /<section[^>]*aria-labelledby="planos"[\s\S]*?<\/section>/.exec(inicio)![0];
    for (const plano of ['individual', 'familiar'] as const) {
      const cartao = new RegExp(`<article class="cartao plano plano-link com-fita">\\n<span class="fita-em-breve" aria-hidden="true">Em breve</span>\\n<h3>${PLAN_NAME[plano]}<span class="so-leitor"> \\(em breve\\)</span></h3>[\\s\\S]*?</article>`).exec(secao)?.[0] ?? '';
      expect(cartao, plano).toContain(`<a href="${PAGINAS_DOS_PLANOS[plano].replace(/\.html$/, '')}">Ver o que o plano ${PLAN_NAME[plano]} inclui</a>`);
      expect(cartao.match(/<a\b/g)?.length, plano).toBe(1);
    }
    expect(inicio).not.toMatch(/planos(\.html)?#/);

    // planos.html: o resumo curto, sem a lista de recursos.
    const h = html('planos.html');
    expect(h).toContain('<h1>Planos do Clarevo</h1>');
    expect([...h.matchAll(/<h2 id="([^"]+)">/g)].map((m) => m[1])).toEqual(['comparar']);
    expect(h).not.toMatch(/id="recursos"|O que os dois planos incluem|grupos-recursos|recursos-plano/);
    for (const plano of ['individual', 'familiar'] as const) {
      // Antes do lançamento (D-128), a fita "Em breve" no canto de cada cartão.
      const cartao = new RegExp(`<article class="cartao plano plano-link com-fita">\\n<span class="fita-em-breve" aria-hidden="true">Em breve</span>\\n<h3>${PLAN_NAME[plano]}<span class="so-leitor"> \\(em breve\\)</span></h3>[\\s\\S]*?</article>`).exec(h)?.[0] ?? '';
      expect(cartao, plano).toContain(`<span class="preco-valor">${planPriceAmount(plano).replace('R$ ', 'R$\u00a0')}</span>${SUBSCRIPTION_SCREEN_TEXT.perMonth}</p>`);
      expect(cartao, plano).toContain(`<span class="preco-valor-anual">${planPeriodPriceAmount(plano, 'anual').replace('R$ ', 'R$\u00a0')}</span> por ano`);
      expect(cartao, plano).toContain(ACCESS_TEXT.plans.find((p) => p.plan === plano)!.who);
      expect(cartao, plano).toContain(`<p class="ver-plano"><a href="${PAGINAS_DOS_PLANOS[plano].replace(/\.html$/, '')}">Ver o plano ${PLAN_NAME[plano]}</a></p>`);
      expect(cartao.match(/<a\b/g)?.length, plano).toBe(1);
    }
    expect(h).toContain('Uma assinatura só, paga pela pessoa titular.');
    // D-128: uma linha só com o teste, o cancelamento e o "só ver e exportar"; nada de "Preços no lançamento" nem da frase da assinatura fechada.
    expect(h).toContain('<p class="nota nota-planos">14 dias grátis, sem cartão. Cancele quando quiser. Depois do teste, sem assinatura, só ver e exportar. <a href="ajuda/conta#guia-assinatura">Como funciona a assinatura</a></p>');
    // D-129: a nota do anual do site diz que o cartão e as lojas renovam e que o Pix não (sem nome de loja); sem texto sobre a própria página.
    expect(h).toContain(esc(PLAN_PERIOD_TEXT.noteSite));
    expect(h).not.toContain('A página de cada plano mostra');
    expect(h).not.toContain(esc(ACCESS_TEXT.notOpenYet));
    expect(h).not.toMatch(/Preços no lançamento|\b(?:no|até o|antes do|para o) lançamento\b/);
    // O anual não promete teste grátis (o anual no cartão é cobrado no dia; o teste é da conta, na nota dos planos).
    expect(h).not.toContain('mesmo teste grátis');
    // Preço só nos dois cartões; fora deles, nenhum "R$" com número.
    const foraDosCartoes = h.replace(/<section[^>]*aria-labelledby="comparar"[\s\S]*?<\/section>/, '');
    expect(foraDosCartoes).not.toBe(h);
    expect(foraDosCartoes).not.toMatch(/R\$\s?\d/);
    expect(h).not.toMatch(/[\u2013\u2014]|faz\w*\s+sentido|melhor|depoimento|milh[õo]es/i);

    // A página de cada plano.
    // Desde 23/11/2026, "O que o plano inclui" em cartões, em quatro grupos de 3, 3, 3 e 5 (os mesmos 14 recursos e destinos de antes).
    const NOMES_DOS_RECURSOS = ['Anotar e Resumo', 'Contas a pagar', 'Calendário do mês', 'Cartões e faturas', 'Importar extrato e fatura', 'Ler nota, comprovante e boleto', 'Metas e reserva', 'Investir', 'Aprender, simulador e calculadoras', 'Espaço Negócio', 'Anotar pelo Telegram', 'Tema claro ou escuro', 'Ocultar valores', 'Exportar meus dados'];
    const ESPECIFICOS = {
      individual: ['Para uma pessoa: a assinatura é sua.', 'O seu Pessoal, que só você vê.'],
      familiar: ['Até 6 pessoas na mesma Família, contando a pessoa titular.', 'Uma assinatura só, paga pela pessoa titular. Quem recebe o convite para a Família não paga.', 'Convite por link, de uso único e válido por 7 dias, com o papel de quem anota e vê ou de quem só vê.', 'Cada pessoa continua com o próprio Pessoal, que só ela vê', 'Quem é titular muda o papel de cada pessoa, passa a titularidade ou encerra a Família, e quem quiser sai.'],
    };
    for (const plano of ['individual', 'familiar'] as const) {
      const arquivo = PAGINAS_DOS_PLANOS[plano];
      const outro = plano === 'individual' ? 'familiar' : 'individual';
      const p = html(arquivo);
      const capa = /<section class="capa[^"]*">[\s\S]*?<\/section>/.exec(p)![0];
      expect(capa, arquivo).toContain('<p class="migalha"><a href="../planos">Planos</a></p>');
      expect(capa, arquivo).toContain(`<h1>Plano ${PLAN_NAME[plano]}</h1>`);
      // Antes do lançamento (D-128, o estado do produto em config.js), o preço leva a etiqueta "Em breve", como a fita dos cartões.
      expect(capa, arquivo).toContain(`<p class="preco-capa"><span class="preco-valor">${planPriceAmount(plano).replace('R$ ', 'R$\u00a0')}</span>${SUBSCRIPTION_SCREEN_TEXT.perMonth} <span class="etiqueta etiqueta-capa">Em breve</span></p>`);
      // D-127: o anual logo abaixo, na capa (o único lugar da página com preço).
      expect(capa, arquivo).toContain(`<p class="preco-capa-anual">ou <span class="preco-valor-anual">${planPeriodPriceAmount(plano, 'anual').replace('R$ ', 'R$\u00a0')}</span> por ano (equivale a`);
      expect(p, arquivo).toContain(esc(PLAN_PERIOD_TEXT.noteSite));
      expect(p, arquivo).not.toContain('mesmo teste grátis');
      expect(p, arquivo).toContain('Com Pix, você paga um mês por vez ou o ano de uma vez.');
      expect(capa, arquivo).toContain(`<p class="lead">${esc(ACCESS_TEXT.plans.find((x) => x.plan === plano)!.who)}</p>`);
      const { linhaDaFamiliaPorCasa } = require(join(ROOT, 'scripts', 'site', 'paginas', 'planos.js')) as { linhaDaFamiliaPorCasa: () => string };
      // Preço só na capa, e só o deste plano; no Família, também a conta do preço por casa em "Para quem é" (jornada de compra, S4).
      expect(p.replace(capa, '').replace(`<li>${esc(linhaDaFamiliaPorCasa())}</li>`, ''), arquivo).not.toMatch(/R\$\s?\d/);
      expect(p, arquivo).not.toContain(planPriceAmount(outro).replace('R$ ', 'R$\u00a0'));
      expect([...p.matchAll(/<h2 id="([^"]+)">/g)].map((m) => m[1]), arquivo).toEqual(plano === 'familiar' ? ['para-quem', 'inclui', 'assinatura', 'perguntas'] : ['para-quem', 'inclui', 'assinatura']);
      // O que só este plano tem, e nada do que só o outro tem.
      const paraQuem = /<h2 id="para-quem">[\s\S]*?<\/section>/.exec(p)![0];
      for (const t of ESPECIFICOS[plano]) expect(paraQuem, `${arquivo}: ${t}`).toContain(esc(t));
      for (const t of ESPECIFICOS[outro]) expect(p, `${arquivo} sem: ${t}`).not.toContain(esc(t));
      if (plano === 'individual') expect(p).not.toMatch(/titular|convite por link|Até 6 pessoas|papel de quem/i);
      // Todos os recursos do app, com o link para a Ajuda ou O app, que existe.
      const recursos = /<h2 id="inclui">[\s\S]*?<\/section>\n<\/div>/.exec(p)![0];
      // Cada recurso é um cartão com um link só: o nome, no título do cartão.
      const cartoes = [...recursos.matchAll(/<li class="recurso-cartao">[\s\S]*?<\/li>/g)].map((m) => m[0]);
      expect(cartoes.length, arquivo).toBe(14);
      for (const c of cartoes) expect(c.match(/<a\b/g)?.length, c).toBe(1);
      expect([...recursos.matchAll(/<h3 id="g-[^"]+">([^<]+)<\/h3>/g)].map((m) => m[1]), arquivo).toEqual(['O dia a dia', 'Cartões, extratos e notas', 'Guardar, investir e aprender', 'Do seu jeito']);
      const links = [...recursos.matchAll(/<h4><a href="([^"]+)">([^<]+)<\/a><\/h4>/g)].map((m): [string, string] => [m[1]!, m[2]!]);
      expect(links.map(([, n]) => n), arquivo).toEqual(NOMES_DOS_RECURSOS);
      for (const [destino] of links) {
        expect(destino, destino).toMatch(/^\.\.\//);
        const [alvoRel, ancora] = destino.split('#');
        // O endereço limpo é o arquivo: `../app/` é `app/index.html`, `../mei` é `mei.html`.
        const caminho = posix.join('planos', alvoRel!);
        const alvo = html(caminho.endsWith('/') ? `${caminho}index.html` : `${posix.normalize(caminho)}.html`);
        expect(alvo, destino).toBeTruthy();
        if (ancora) expect(alvo, destino).toContain(`id="${ancora}"`);
      }
      // O Espaço Negócio incluído na assinatura, sem prometer negócio compartilhado com a Família (D-116).
      expect(recursos).toContain('Incluído na assinatura: um negócio por pessoa, sem custo a mais.');
      expect(p).not.toMatch(/negócio (da|com a|em) Família|compartilh|sócio/i);
      // Como funciona a assinatura, com os textos do núcleo.
      const assinatura = /<h2 id="assinatura">[\s\S]*?<\/section>/.exec(p)![0];
      for (const t of [ACCESS_TEXT.plansNote, ACCESS_TEXT.readOnlyWhat, ACCESS_TEXT.howToPay, ACCESS_TEXT.benefitNote]) expect(assinatura, `${arquivo}: ${t}`).toContain(esc(t));
      // D-128: sem a frase da assinatura fechada ("abre no lançamento").
      expect(p, arquivo).not.toContain(esc(ACCESS_TEXT.notOpenYet));
      expect(assinatura).toContain('Com Pix, você paga um mês por vez ou o ano de uma vez.');
      // No fim: o outro plano e o resumo.
      const fim = PAGINAS_DOS_PLANOS[outro].replace('planos/', '').replace(/\.html$/, '');
      expect(p, arquivo).toContain(`<p class="acoes"><a class="botao botao-principal" href="${fim}">Ver o plano ${PLAN_NAME[outro]}</a> <a class="botao botao-suave" href="../planos">Comparar os planos</a></p>`);
      expect(p).not.toMatch(/[\u2013\u2014]|faz\w*\s+sentido|melhor|depoimento|milh[õo]es/i);
    }
    // No Família, as perguntas não repetem o resto da página e respondem direto.
    const familia = html('planos/familia.html');
    const perguntas = /<h2 id="perguntas">[\s\S]*?<\/section>/.exec(familia)![0];
    expect(perguntas).toContain('Quem eu convido precisa ter conta?');
    expect(perguntas).toContain('O que acontece com o que eu anotei se eu sair da Família?');
    // O nome de quem saiu, como o app mostra (FAMILY_TEXT.exMember: "Nina (saiu da Família)").
    expect(perguntas).toContain('com o seu primeiro nome e "saiu da Família" ao lado');
    for (const t of [ACCESS_TEXT.plansNote, ACCESS_TEXT.readOnlyWhat, ACCESS_TEXT.benefitNote, 'Quem recebe o convite para a Família não paga.']) expect(perguntas, t).not.toContain(esc(t));
    // Onde cada recurso vale, só no Família: Investir só no Pessoal, com a ressalva de sempre.
    const cartaoDe = (pagina: string, nome: string) => new RegExp(`<li class="recurso-cartao">\\n<div class="recurso-topo">[^\\n]*>${nome}</a></h4>[\\s\\S]*?</li>`).exec(pagina)?.[0] ?? '';
    expect(cartaoDe(familia, 'Investir')).toContain('O que você já investe');
    expect(cartaoDe(familia, 'Investir')).toContain('<p class="recurso-onde">Só no seu Pessoal: ninguém da Família vê.</p>');
    expect(cartaoDe(familia, 'Investir')).toContain('Não é recomendação de investimento.');
    expect(cartaoDe(familia, 'Espaço Negócio')).toContain('O negócio é só de quem o criou e não entra na Família.');
    expect(cartaoDe(html('planos/individual.html'), 'Investir')).toContain('Não é recomendação de investimento.');
    expect(html('planos/individual.html')).not.toContain('recurso-onde');
    // No rodapé de todas as páginas, o resumo dos planos; as páginas dos planos entram no mapa do site.
    expect(html('sobre.html')).toContain('<a href="planos">Planos</a>');
    const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    for (const loc of ['/planos', '/planos/individual', '/planos/familia']) expect(texto(g.arquivos.get('sitemap.xml')), loc).toContain(`<loc>https://exemplo.test${loc}</loc>`);
  });

  // Desde 26/11/2026 (D-128, pedido do Enzo), Comece aqui deixou de explicar a fase de testes: é uma página neutra de como começar, igual nos
  // dois estados do produto (só as chamadas e o celular seguem o estado), no mesmo endereço (a bio e os links que já circulam continuam).
  // Desde 31/12/2026 (D-143), a capa mostra o app: o que o Clarevo é, as chamadas, a tela do Resumo (parada, sem script) e, depois dela, a
  // faixa de confiança do início. As três afirmações que fechavam o texto continuam na capa, sem repetir: "Não é banco" e "não recomenda
  // produtos financeiros" no texto, e "não movimenta dinheiro" na faixa.
  it('Comece aqui (o link da bio, D-067): o que é o Clarevo, "Assine aqui", a tela do Resumo, três passos para começar e oito caminhos, sem fase de testes, sem espera, sem data, sem demonstração, sem script e sem rastreamento', () => {
    const h = html('comece.html');
    const principal = /<main[\s\S]*<\/main>/.exec(h)![0];
    expect(h).toContain('<h1>Comece aqui</h1>');
    expect(h).not.toContain('class="assinatura-marca"');
    const lead = /<p class="lead">([^<]+)<\/p>/.exec(h)![1]!;
    expect(lead).toBe('O Clarevo é um app para organizar as contas, os cartões e os gastos do mês, com o pessoal, a família e o negócio separados. Não é banco e não recomenda produtos financeiros.');
    const capa = /<section class="capa[^"]*">[\s\S]*?<\/section>/.exec(h)![0];
    // D-143: o texto, a tela do Resumo (a primeira imagem, que carrega logo) e, depois dela, a faixa de confiança, nessa ordem no HTML.
    expect(capa).not.toContain('capa-simples');
    expect(capa).toMatch(/<div class="capa-grade capa-em-tres">\n<div class="capa-texto">\n<h1>Comece aqui<\/h1>[\s\S]*?<\/div>\n<figure class="celular"><div class="celular-moldura"><img src="imagens\/resumo\.[0-9a-f]{10}\.png" alt="Tela Resumo do Clarevo[^"]*"[^>]*loading="eager"[^>]*><\/div><figcaption>Tela da demonstração, com dados fictícios<\/figcaption><\/figure>\n<div class="capa-depois">\n<p class="confianca"><a href="seguranca">/);
    for (const frase of ['Você decide o que entra', 'Sem anúncios e sem venda de dados', 'Não movimenta dinheiro nem oferece crédito']) expect(capa, frase).toContain(`${frase}</span>`);
    // O que o Clarevo não é continua na capa: banco, movimentar dinheiro e recomendar produto financeiro.
    for (const protege of [/Não é banco/, /não recomenda produtos financeiros/, /Não movimenta dinheiro/]) expect(capa).toMatch(protege);
    expect(h).toMatch(/<link rel="preload" as="image" href="imagens\/resumo\.[0-9a-f]{10}\.png" fetchpriority="high">/);
    expect(principal.match(/<img\b/g)?.length).toBe(1);
    expect(h).not.toContain('<video');
    expect(capa).toContain('<div class="acoes">\n<a class="botao botao-principal" href="planos">Assine aqui</a>\n<a class="botao botao-suave" href="app/">Conheça o app</a>\n</div>');
    // Os três passos, na ordem, cada um com o link dele; a âncora de antes (#acesso) deu lugar a #passos.
    expect(h).not.toContain('id="acesso"');
    const passos = /<h2 id="passos">Três passos para começar<\/h2>\n<ol class="passos">[\s\S]*?<\/ol>/.exec(h)![0];
    // Antes do lançamento (27/11/2026), o primeiro passo convida a criar a conta, com a linha honesta e o botão; os planos, no link do passo.
    expect([...passos.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual(['Crie a sua conta', 'Use no navegador ou no celular', 'Dê os primeiros passos']);
    expect([...passos.matchAll(/<p class="passo-link"><a href="([^"]+)">/g)].map((m) => m[1])).toEqual(['planos', 'web', 'ajuda/comecar']);
    expect(passos).toContain('<li><h3>Crie a sua conta</h3><p>A assinatura abre em breve. Por enquanto, o acesso é completo e nada é cobrado. Os planos Individual, para uma pessoa, e Família, para até 6 pessoas, têm todos os recursos.</p><p class="acoes acoes-passo"><a class="botao botao-principal" href="https://app.clarevo.app.br/criar-conta" rel="noopener noreferrer">Criar conta grátis</a></p>');
    const lancadoComece = texto(gerarSite({ referencia: REFERENCIA_DOS_POSTS, estado: { lancado: true, simularAssinaturaAberta: true } }).arquivos.get('comece.html'));
    expect([...lancadoComece.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]).slice(0, 1)).toEqual(['Escolha o plano']);
    expect(lancadoComece).not.toContain('Criar conta grátis');
    // D-136: o celular é a versão web na tela inicial, sem a promessa das lojas.
    expect(passos).toContain('No celular, use o navegador e, se quiser, ponha o Clarevo na tela inicial, para abrir pelo ícone, como um app.');
    expect(passos).not.toMatch(/App Store|Google Play/);
    expect(principal).not.toMatch(/fase de testes|em testes|piloto|quem (?:já )?testa|lançamento|Até lá|lista de espera|cadastre-se|inscreva|a partir de \d|dia \d|janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|teste gratuito|demo\.clarevo|Ver a demonstração/i);
    // O cadastro, só pelo convite do primeiro passo (o endereço sem parâmetro, como todo link desta página).
    expect(principal.match(/criar-conta/g)?.length).toBe(1);
    // Os oito caminhos, nesta ordem, sem a demonstração (D-128), e nenhum link leva parâmetro de rastreamento.
    const links = [...h.matchAll(/<a class="cartao" href="([^"]+)"[^>]*><span class="titulo-cartao">([^<]+)<\/span>/g)].map((m) => [m[2], m[1]]);
    expect(links).toEqual([
      ['O app', 'app/'],
      ['Use no navegador', 'web'],
      ['Planos', 'planos'],
      ['Para quem trabalha por conta e MEI', 'mei'],
      ['Para empresas', 'empresas/'],
      ['Aprender', 'aprender/'],
      ['Calculadoras', 'calculadoras/'],
      ['Ajuda', 'ajuda/'],
    ]);
    for (const m of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) expect(m[1], `link com parâmetro: ${m[1]}`).not.toMatch(/[?&]|utm_|fbclid|gclid|igshid/i);
    // Nenhum script (só dados estruturados, se houver, e o tema do site, que toda página tem desde D-115), nenhum formulário e nenhum
    // recurso de fora.
    expect([...h.matchAll(/<script\b([^>]*)>/g)].filter((m) => !/application\/ld\+json|^ src="js\/tema\.js"$/.test(m[1]!))).toEqual([]);
    expect(h).not.toMatch(/<form\b/);
    // O rodapé leva a ela, e ela entra no mapa do site quando há domínio.
    expect(html('index.html')).toContain('<a href="comece">Comece aqui</a>');
    const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    expect(texto(g.arquivos.get('sitemap.xml'))).toContain('<loc>https://exemplo.test/comece</loc>');
  });

  it('O app passeia por todos os recursos pedidos, cada um com a captura da demonstração e o texto do guia de uso do app', () => {
    const h = html('app/index.html');
    expect(h).toContain('<h1>O Clarevo por dentro</h1>');
    for (const titulo of ['Resumo do mês', 'Anotar gasto e recebimento', 'Leitura de nota fiscal e de comprovante', 'Contas a pagar e gastos fixos', 'Cartões e faturas', 'Metas e reserva', 'Investir', 'Família', 'Aprender e calculadoras', 'Lembretes']) expect(h, titulo).toContain(`>${titulo}</h`);
    for (const id of ['resumo', 'anotar-gasto', 'nota-fiscal', 'contas-a-pagar', 'cartoes', 'metas', 'investimentos', 'familia', 'aprender']) {
      const e = GUIDE_ENTRIES.find((x) => x.id === id)!;
      expect(h, id).toContain(esc(e.purpose));
    }
    // D-115: seis recursos e o cartão do tema com o vídeo do que mostram; os outros (com o Espaço Negócio) com a captura da demonstração.
    const figuras = h.match(/<figure class="celular">/g)?.length ?? 0;
    expect(figuras).toBe(7);
    expect(h).not.toContain('Dados fictícios de demonstração');
    expect(h.match(/<figure class="celular celular-video" data-video /g)?.length).toBe(7);
    expect(h.match(/<figcaption>Tela da demonstração, com dados fictícios<\/figcaption>/g)?.length).toBe(figuras + 7);
    // Desde 27/11/2026 (análise de 26/11, lista "Depois": a página tinha cerca de 21 telas de celular), a página em cinco blocos: "Como
    // funciona" com os três recursos do dia a dia à vista, "Os recursos" com os outros numa frase e recolhidos (um <details> fechado, com o
    // mesmo texto, as telas e os vídeos), "Seus dados", "Onde usar" e a chamada dos planos.
    expect([...h.matchAll(/<section class="bloco[^"]*" aria-labelledby="([^"]+)"/g)].map((m) => m[1])).toEqual(['como-funciona', 'recursos', 'seus-dados', 'onde', 'planos']);
    const comoFunciona = /<section class="bloco[^"]*" aria-labelledby="como-funciona">[\s\S]*?<\/section>/.exec(h)![0];
    expect([...comoFunciona.matchAll(/<article class="recurso" id="([^"]+)"/g)].map((m) => m[1])).toEqual(['resumo', 'anotar', 'contas']);
    const recursos = /<section class="bloco[^"]*" aria-labelledby="recursos">[\s\S]*?<\/section>/.exec(h)![0];
    const recolhido = /<details class="ver-mais" id="todos-os-recursos">\n<summary>Ver todos os recursos<\/summary>[\s\S]*?<\/details>/.exec(recursos)?.[0] ?? '';
    expect(recolhido, 'o <details> fechado de "Os recursos"').not.toBe('');
    expect(recolhido).not.toMatch(/<details[^>]*\sopen/);
    expect([...recolhido.matchAll(/<article class="recurso" id="([^"]+)"/g)].map((m) => m[1])).toEqual(['nota', 'cartoes', 'evolucao', 'metas', 'investir', 'familia', 'negocio', 'aprender']);
    // A frase à vista diz, na ordem, o que está recolhido, para quem não abre.
    expect(recursos).toContain('<p class="lead-bloco">Também no app: leitura de nota fiscal e de comprovante, cartões e faturas, evolução e análises, metas e reserva, Investir, Família, Espaço Negócio, Aprender e calculadoras, lembretes, a tela Quem vê estes dados, benefício pela empresa e tema claro ou escuro.</p>');
    // "E mais" (dentro do recolhido): os Lembretes, sem tela, num cartão só de texto na largura toda; os três cartões com celular numa linha só.
    expect(recolhido).toMatch(/<div class="grade grade-texto">\n<article class="cartao sem-captura">\n<h3>Lembretes<\/h3>/);
    expect(/<div class="mini">[\s\S]*?\n<\/div>/.exec(recolhido)![0].match(/<article class="cartao">/g)?.length).toBe(3);
    // "Seus dados": o essencial de privacidade, à vista, com o link de Segurança e privacidade.
    const dados = /<section class="bloco[^"]*" aria-labelledby="seus-dados">[\s\S]*?<\/section>/.exec(h)![0];
    for (const t of ['O seu Pessoal é só seu', 'Você decide o que entra', 'Do cartão, só o apelido', 'Sem anúncios e sem venda de dados']) expect(dados, t).toContain(`<h3>${t}</h3>`);
    expect(dados).toContain('O Clarevo não se conecta ao banco e não pede senha bancária.');
    expect(dados).toContain('<a href="../seguranca">Segurança e privacidade</a>');
    // A chamada dos planos, no fim: "Assine aqui" (antes do lançamento, para os planos) e "Use no navegador".
    const planos = /<section class="bloco[^"]*" aria-labelledby="planos">[\s\S]*?<\/section>/.exec(h)![0];
    expect(planos).toContain('<h2 id="planos">Individual ou Família</h2>\n<p>Os dois planos têm tudo o que o Clarevo oferece. O que muda é para quem é a assinatura.</p>\n<div class="acoes">\n<a class="botao botao-principal" href="../planos">Assine aqui</a>\n<a class="botao botao-suave" href="../web">Use no navegador</a>\n</div>');
    // D-128: nada de fase de testes; a web com o link para Use no navegador e, antes do lançamento, só a tela de entrar de quem já tem conta
    // (D-064), nenhum link para a tela inicial do app.
    expect(h).toContain('<h3>Na web</h3>');
    expect(h).not.toMatch(/fase de testes|quem (?:já )?testa/);
    // D-136: sem loja com endereço, "a mesma conta em todo aparelho" no lugar de "do app para celular", que não está nas lojas.
    expect(h).toContain('<p>A versão web do Clarevo funciona no navegador do computador ou do celular, sem instalar nada, com a mesma conta em todo aparelho. <a href="../web">Use o Clarevo no navegador</a>. Já tem conta? <a href="https://app.clarevo.app.br/entrar" rel="noopener noreferrer">Entrar na versão web</a>.</p>');
    expect(h).not.toContain('href="https://app.clarevo.app.br"');
    expect(h).not.toContain('Abrir a versão web');
    // As chamadas da capa: "Assine aqui" (para os planos, antes do lançamento) e "Use no navegador"; a demonstração só como link de texto
    // discreto logo abaixo (D-128), nunca como botão.
    const capa = /<section class="capa[^"]*">[\s\S]*?<\/section>/.exec(h)![0];
    expect(capa).toContain('<div class="acoes">\n<a class="botao botao-principal" href="../planos">Assine aqui</a>\n<a class="botao botao-suave" href="../web">Use no navegador</a>\n</div>\n<p class="link-demo"><a href="https://demo.clarevo.app.br" rel="noopener noreferrer">Ver uma demonstração com dados fictícios</a></p>');
    expect(h.match(/demo\.clarevo\.app\.br/g)?.length).toBe(1);
    expect(h).not.toMatch(/class="botao[^"]*" href="https:\/\/demo\./);
    // Sem texto sobre a própria página (D-129 e a análise de 26/11, lista "Depois"): saíram "Um passeio pelos recursos do app" e a frase de
    // como os vídeos tocam (o próprio vídeo diz ao leitor de tela "Pausar o vídeo" ou "Tocar o vídeo").
    expect(h).not.toContain('tocar num vídeo pausa ou toca de novo');
    expect(h).not.toContain('Um passeio pelos recursos');
    expect(h).not.toContain('botão redondo');
    // "Cada texto vem do guia" não é verdade (os pontos são do site). Desde a D-129, nada de texto sobre como a página foi feita: só o que a
    // pessoa vê (as cinco abas, os dados fictícios e os vídeos).
    expect(h).not.toContain('Cada texto vem do guia');
    expect(h).not.toContain('guia de uso do próprio app');
    expect(h).toContain('<p class="lead">Contas, cartões e gastos do mês em ordem, com o pessoal, a família e o negócio separados. As telas e os vídeos usam dados fictícios, e uma conta nova começa vazia.</p>');
    // O que o app não faz: a faixa curta da capa, com link para o bloco completo de Segurança e privacidade (D-115).
    expect(h).not.toContain('id="nao-faz"');
    expect(h).toContain('<p class="confianca"><a href="../seguranca">');
    // Lembretes são do app para celular: a única captura que existe é a da web, que só avisa que eles não existem, então não há imagem.
    expect(h).toContain('>Lembretes</h3>');
    expect(h).not.toContain('imagens/lembretes.png');
    expect(gerado.arquivos.has('imagens/lembretes.png')).toBe(false);
    // D-136 ("caminho A", 02/12/2026): nenhuma promessa das lojas; o cartão "No celular" leva aos passos da tela inicial e diz, com calma, o
    // que a versão web não faz (os lembretes, com o calendário no lugar, e a nota fiscal).
    expect(h).not.toMatch(/App Store|Google Play|será publicado/);
    expect(h).toContain('<p>O Clarevo no celular é a versão web: use no navegador e, se quiser, ponha na tela inicial, para abrir pelo ícone, como um app. <a href="../web#como-app">Veja como pôr na tela inicial</a>.</p>');
    expect(h).toContain('Os lembretes de vencimento não chegam na versão web.');
    expect(h).toContain('Na versão web, os lembretes não chegam. Em Contas a pagar, Adicionar ao calendário põe as contas em aberto no calendário do celular ou do computador');
    expect(h).not.toMatch(/<img[^>]*(apple|google|store|play)/i);
    expect(h).not.toMatch(/gr[áa]tis|R\$\s?\d+,\d{2}\s*(por|\/)\s*m[eê]s/i);
  });

  // D-128 (pedido do Enzo, 26/11/2026): a página da versão web, para incentivar o uso no navegador. Só o que o app faz hoje: sem instalar,
  // a mesma conta, o desenho largo com o menu ao lado (as telas de verdade do computador) e o pagamento na web pelo serviço de pagamento, com
  // os mesmos preços das lojas (sem desconto na web). A demonstração só como link de texto discreto.
  // Jornada de compra de 27/11/2026, S4: a página do Família abre pelo que a casa ganha, com a conta do preço por casa feita com os preços de
  // plano-precos.ts (hoje, 3 x R$ 29,90 = R$ 89,70 contra R$ 69,90), dita como fato, sem "economize"; a logística do convite vem depois.
  it('o plano Família abre pelo que a casa ganha e diz, como fato, a partir de quantas pessoas custa menos que planos Individuais separados', () => {
    const planos = require(join(ROOT, 'scripts', 'site', 'paginas', 'planos.js')) as { familiaCustaMenosAPartirDe: () => number | null; linhaDaFamiliaPorCasa: () => string; LEAD_DA_FAMILIA: string };
    const n = planos.familiaCustaMenosAPartirDe();
    // A conta, refeita aqui com os centavos do núcleo: o menor número de pessoas em que n planos Individuais custam mais que um Família, no mensal e no anual.
    const menor = (periodo: 'mensal' | 'anual') => { let k = 1; while (k * PLAN_PERIOD_PRICE_CENTS.individual[periodo] <= PLAN_PERIOD_PRICE_CENTS.familiar[periodo]) k++; return k; };
    expect(n).toBe(Math.max(menor('mensal'), menor('anual')));
    expect(n).toBe(3);
    expect(planos.linhaDaFamiliaPorCasa()).toBe(`Com 3 pessoas ou mais, o Família custa menos que planos Individuais separados: ${formatBRL(PLAN_PERIOD_PRICE_CENTS.familiar.mensal)} por mês, contra ${formatBRL(3 * PLAN_PERIOD_PRICE_CENTS.individual.mensal)} de 3 planos Individuais.`);
    expect(planos.linhaDaFamiliaPorCasa()).toContain('R$ 89,70');
    const p = html('planos/familia.html');
    const paraQuem = /<h2 id="para-quem">Para quem é<\/h2>\n([\s\S]*?)<\/ul>/.exec(p)![1]!;
    expect(paraQuem).toMatch(new RegExp(`^<p class="lead-bloco">${planos.LEAD_DA_FAMILIA}</p>\n<ul class="como-funciona lista-marcada">\n<li>Cada pessoa continua com o próprio Pessoal, que só ela vê`));
    const itens = [...paraQuem.matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]!);
    expect(itens.indexOf(esc(planos.linhaDaFamiliaPorCasa()))).toBeGreaterThan(0);
    // A logística (convite e titularidade) depois do que a casa ganha e do preço.
    expect(itens.findIndex((i) => i.startsWith('Convite por link'))).toBeGreaterThan(itens.indexOf(esc(planos.linhaDaFamiliaPorCasa())));
    expect(p).not.toMatch(/economiz|vale a pena|imperd|melhor op/i);
    // No Individual, nada disso.
    expect(html('planos/individual.html')).not.toContain('planos Individuais separados');
  });

  it('Use o Clarevo no navegador (web.html): os vídeos do computador logo depois da capa, sem instalar, a mesma conta, cartão ou Pix pelo serviço de pagamento, os mesmos preços, "Assine aqui", o convite ao cadastro e a demonstração como link de texto', () => {
    const h = html('web.html');
    expect(h).toContain('<h1>Use o Clarevo no navegador</h1>');
    const capa = /<section class="capa[^"]*">[\s\S]*?<\/section>/.exec(h)![0];
    expect(capa).toContain('<div class="acoes">\n<a class="botao botao-principal" href="planos">Assine aqui</a>\n<a class="botao botao-suave" href="app/">Conheça o app</a>\n</div>');
    expect(capa).toContain('<p class="link-demo"><a href="https://demo.clarevo.app.br" rel="noopener noreferrer">Ver uma demonstração com dados fictícios</a></p>');
    expect(h.match(/demo\.clarevo\.app\.br/g)?.length).toBe(1);
    // Desde 27/11/2026 (pedido do Enzo, "focar em demonstração por vídeos do app"), os vídeos do computador vêm logo depois da capa.
    expect([...h.matchAll(/<h2 id="([^"]+)">/g)].map((m) => m[1])).toEqual(['no-computador', 'no-navegador', 'como-app', 'pagar', 'comecar']);
    // Use como app no celular (jornada de compra de 27/11/2026, S5): os passos do Safari e do Chrome, sem link para a tela inicial do app web.
    const comoApp = /<section class="bloco[^"]*" aria-labelledby="como-app">[\s\S]*?<\/section>/.exec(h)![0];
    for (const t of ['No iPhone, pelo Safari', 'Toque em Compartilhar, o quadrado com a seta para cima.', 'Escolha Adicionar à Tela de Início e confirme.', 'No Android, pelo Chrome', 'Toque no menu, os três pontos ao lado da barra de endereço.', 'Escolha Instalar app ou Adicionar à tela inicial e confirme.', 'Os nomes dos menus podem mudar um pouco']) expect(comoApp, t).toContain(t);
    // D-136: os passos e o que a versão web não faz vêm do núcleo (os mesmos da folha de Conta, no app), sem mandar ao app das lojas.
    for (const id of ['iphone', 'android'] as const) for (const passo of HOME_SCREEN_STEPS[id].steps) expect(comoApp, passo).toContain(esc(passo));
    for (const t of HOME_SCREEN_TEXT.limits) expect(comoApp, t).toContain(esc(t));
    expect(comoApp).not.toMatch(/são do app para celular|App Store|Google Play/);
    expect(comoApp).not.toMatch(/href=/);
    for (const t of ['Nada para instalar', 'A mesma conta do celular', 'A tela larga do computador', 'o menu fica ao lado']) expect(h, t).toContain(t);
    // Os quatro vídeos do computador, gravados da demonstração (dados fictícios, sem o selo), cada um com a capa, o texto e a legenda de
    // sempre: o principal (o Resumo e Movimentos) e os outros três ao lado de um título e de uma frase. Nenhuma captura parada.
    const noComputador = /<section class="bloco[^"]*" aria-labelledby="no-computador">[\s\S]*?<\/section>/.exec(h)![0];
    const ids = [...noComputador.matchAll(/<span id="video-([a-z-]+)-nome">/g)].map((m) => m[1]);
    expect(ids).toEqual(['computador-resumo', 'computador-anotar', 'computador-importar', 'computador-contas']);
    expect(noComputador).toMatch(/<figure class="larga larga-video video-principal" data-video data-titulo="O Resumo no computador"><div class="larga-moldura"><video muted loop playsinline preload="none" width="1600" height="1000" poster="imagens\/video-computador-resumo\.[0-9a-f]{10}\.png"/);
    expect([...noComputador.matchAll(/<article class="video-web">\n<div class="video-web-texto">\n<h3>([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual(['Anotar sem sair do Resumo', 'Importar o extrato', 'As contas do mês']);
    expect(noComputador.match(/<figcaption>Tela da demonstração, com dados fictícios<\/figcaption>/g)?.length).toBe(4);
    expect(h).not.toMatch(/<img src="imagens\/computador-/);
    expect(h.match(/<figcaption>Tela da demonstração, com dados fictícios<\/figcaption>/g)?.length).toBe(4);
    expect(h).toContain('<script src="js/videos.js" defer></script>');
    // A chamada final, antes do lançamento (27/11/2026): o convite ao cadastro, com a linha honesta, no lugar de "Por enquanto, veja o app por dentro."
    const final = /<div class="chamada-final">[\s\S]*?<\/div>\n<p class="ja-tem-conta">/.exec(h)![0];
    expect(final).toContain('Crie a sua conta, anote os gastos de hoje e veja o mês tomar forma no computador. A assinatura abre em breve. Por enquanto, o acesso é completo e nada é cobrado.');
    expect(final).toContain('<div class="acoes">\n<a class="botao botao-principal" href="https://app.clarevo.app.br/criar-conta" rel="noopener noreferrer">Criar conta grátis</a>\n<a class="botao botao-suave" href="app/">Conheça o app</a>\n</div>');
    expect(h).not.toContain('Por enquanto, veja o app por dentro');
    // O pagamento na web: cartão (renova sozinho, mês ou ano, cancela na tela Assinatura) e Pix (um mês ou um ano por vez, com o aviso do
    // Resumo), pelo serviço de pagamento, sem dado do cartão no Clarevo, e os mesmos preços das lojas; antes do lançamento, "Em breve".
    const pagar = /<h2 id="pagar">[\s\S]*?<\/section>/.exec(h)![0];
    expect(pagar).toContain('<h2 id="pagar">Assinar na web <span class="etiqueta">Em breve</span></h2>');
    for (const t of ['renova sozinha a cada mês ou a cada ano', 'use a tela Assinatura do app', 'Com Pix, você paga um mês ou um ano de cada vez.', 'O Pix não renova sozinho', 'pelo serviço de pagamento', 'nunca no Clarevo', 'A assinatura é feita na versão web, no computador ou no celular']) expect(pagar, t).toContain(t);
    // D-136: sem loja com endereço, nada de comparar com as lojas; a página toda sem App Store nem Google Play.
    expect(h).not.toMatch(/App Store|Google Play|app para celular/);
    expect(h).not.toMatch(/desconto|mais barat|economi|R\$\s?\d|Open Finance|fase de testes|Clarevo Plus/i);
    // Nenhum nome de serviço de pagamento, banco ou concorrente.
    expect(h).not.toMatch(/asaas|stripe|mercado pago|pagseguro|nubank|ita[uú]|bradesco|santander|picpay/i);
    // No menu ("Na web"), no rodapé ("Use no navegador"), na página inicial, em O app e em Comece aqui.
    expect(h).toContain('<li><a href="web" aria-current="page">Na web</a></li>');
    for (const p of ['index.html', 'app/index.html', 'comece.html', 'mei.html']) expect(html(p), p).toMatch(/href="(?:\.\.\/)?web"/);
    const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    expect(texto(g.arquivos.get('sitemap.xml'))).toContain('<loc>https://exemplo.test/web</loc>');
  });

  // D-128 (pedido do Enzo: o seletor de tema estava em evidência demais): três ícones num grupo só, na linha de baixo do rodapé, com o nome
  // do grupo e de cada opção para o leitor de tela e na dica do mouse; e o texto logo embaixo dos botões com o respiro de cima deles.
  it('o tema do site é um controle discreto na linha de baixo do rodapé, com nomes acessíveis, e o texto embaixo dos botões tem respiro', () => {
    const h = html('index.html');
    const fim = /<div class="rodape-fim">([\s\S]*?)<\/div>\n<\/div>\n<\/footer>/.exec(h)![1]!;
    // (A frase contra golpes da D-137 fica no parágrafo da marca, mais acima; ver o fim do teste de Segurança.)
    expect(fim).toMatch(/^<div class="rodape-linha"><p>[^<]*(?:<mark[^>]*>[^<]*<\/mark>[^<]*)*<\/p><fieldset class="tema-site" data-tema-site hidden><legend class="so-leitor">Tema do site<\/legend>/);
    const opcoes = [...fim.matchAll(/<label class="tema-opcao" title="([^"]+)"><input type="radio" name="tema-site" value="([a-z]+)"><span class="tema-icone"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><span class="so-leitor">([^<]+)<\/span><\/span><\/label>/g)].map((m) => [m[1], m[2], m[3]]);
    expect(opcoes).toEqual([
      ['Igual ao aparelho', 'aparelho', 'Igual ao aparelho'],
      ['Claro', 'claro', 'Claro'],
      ['Escuro', 'escuro', 'Escuro'],
    ]);
    const css = html('estilo.css');
    expect(css).toContain('.tema-icone{display:flex;align-items:center;justify-content:center;width:44px;height:44px;');
    expect(css).not.toMatch(/\.tema-site legend\{/);
    expect(css).toContain('.acoes+:is(p,.selos-lojas){margin-top:1rem}');
    expect(css).toContain('@media (min-width:48rem){.acoes+:is(p,.selos-lojas){margin-top:1.25rem}}');
    expect(css).toContain('.fita-em-breve{position:absolute;');
  });

  it('Para empresas abre com a proposta de bem-estar financeiro, diz o que não está incluído, traz o bloco da NR-1 e explica o benefício, o que a empresa vê e nunca vê (como no código e nos textos jurídicos), o painel só na web, o fim do benefício e a apresentação, sem preço', () => {
    const h = html('empresas/index.html');
    // D-068: o herói é o do Manual v2.2 (seção 19), com o subtexto sem "colaboradores" (linguagem neutra) e a chamada "Solicitar apresentação".
    expect(h).toContain('<h1>Bem-estar financeiro também faz parte do cuidado com sua equipe.</h1>');
    expect(h).toContain('<p class="lead">Conheça a proposta do Clarevo para apoiar a organização financeira das pessoas da equipe e integrar esse cuidado ao programa de bem-estar da empresa.</p>');
    expect(h).toContain('<a class="botao botao-principal" href="#apresentacao">Solicitar apresentação</a>');
    expect(h).toContain('<h2 id="apresentacao">Solicitar apresentação</h2>');
    expect(h).not.toContain('Falar sobre um piloto');
    // Nada de psicologia, mentoria, palestras, laudos, PGR ou relatórios de risco como incluídos: a página diz que não fazem parte.
    expect(h).toContain('Atendimento psicológico, mentoria, palestras, laudos, PGR e relatórios de risco não fazem parte do que o Clarevo oferece hoje.');
    expect(h).toContain('não promete redução de absenteísmo, de estresse nem de adoecimento');
    // O bloco da NR-1 (Manual v2.2, seção 12): a norma não exige app financeiro, a proposta é ação complementar, a contratação isolada não comprova nada.
    // Desde 27/11/2026 (análise de 26/11, lista "Depois": a página tinha cerca de 12 telas de celular), à vista ficam o que a empresa recebe,
    // o que vê e o que nunca vê, como funciona (com as ressalvas) e como falar com o Clarevo; o painel, o fim do benefício e a NR-1 ficam
    // recolhidos em "Mais detalhes", com o mesmo texto, cada um com o id da seção de antes.
    expect([...h.matchAll(/<section class="bloco[^"]*" aria-labelledby="([^"]+)"/g)].map((m) => m[1])).toEqual(['bem-estar', 'o-que-ve', 'como-funciona', 'detalhes', 'apresentacao']);
    expect([...h.matchAll(/<details class="duvida" id="([^"]+)">\n<summary>([^<]+)<\/summary>/g)].map((m) => [m[1], m[2]])).toEqual([['painel', 'O painel, só na web'], ['fim', 'Quando o benefício acaba'], ['nr-1', 'Bem-estar financeiro e a NR-1']]);
    expect(h).not.toMatch(/<details class="duvida"[^>]*\sopen/);
    for (const frase of [
      'A NR-1 trata dos fatores de risco psicossociais relacionados ao trabalho, dentro do gerenciamento de riscos ocupacionais.',
      'A NR-1 não exige a contratação de um aplicativo financeiro.',
      'pode ser considerada como ação complementar, conforme a avaliação técnica da empresa.',
      'Contratar o Clarevo, sozinho, não comprova atendimento à norma.',
      'não substitui as ações sobre a organização do trabalho, como sobrecarga e assédio',
      'O endividamento pessoal não deve ser classificado automaticamente como risco ocupacional',
      'não equivale a uma avaliação clínica individual',
      'Veja como a proposta se relaciona com a norma.',
      'Portaria MTE nº 1.419/2024',
      'consultada em 24/10/2026.',
    ]) expect(h, frase).toContain(frase);
    expect(h).not.toContain('pode e o que não pode dizer');
    expect(h).not.toContain('por si só, um risco ocupacional');
    expect(h).toContain('href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-1" rel="noopener noreferrer"');
    expect(h).not.toMatch(PROMESSAS_PROIBIDAS);
    expect(h).not.toMatch(/colaboradores/i);
    for (const frase of ['Como funciona', 'A empresa vê', 'A empresa nunca vê', 'O painel, só na web', 'Quando o benefício acaba', 'Solicitar apresentação']) expect(h, frase).toContain(frase);
    expect(h).toContain('os e-mails que ela mesma convidou');
    expect(h).toContain('convite enviado, convite cancelado, ativa ou encerrada');
    for (const nunca of ['gastos, recebimentos e valores', 'categorias, metas, contas a pagar e cartões', 'a Família da pessoa', 'números somados de finanças']) expect(h, nunca).toContain(nunca);
    expect(h).toContain('de 1 a 500 por vez');
    expect(h).toContain('link de uso único');
    expect(h).toContain('o Clarevo não envia e-mail de convite');
    // O fim do benefício: só o que o código garante (nada é apagado; 30 dias de acesso pleno, o prazo de `BENEFIT_GRACE_DAYS` e da migração
    // de empresas) e, depois, o acesso da própria pessoa (assinatura paga, D-083, migração 0023). Não existe plano gratuito.
    expect(h).toContain('O acesso pleno continua por 30 dias, contados do encerramento da licença ou do fim do contrato');
    expect(h).toContain('Depois desses 30 dias, vale o acesso da própria pessoa: com assinatura, tudo continua; sem assinatura, a conta fica só para ver e exportar.');
    expect(h).not.toMatch(/plano gratuito|leitura do histórico/i);
    expect(h).toContain('Nada é apagado por causa do fim do benefício');
    // A empresa vê as datas do convite, do aceite ("Ativa desde") e do encerramento; não vê quando a pessoa abre o app nem o que anota.
    expect(h).toContain('a de quando a pessoa aceitou ("Ativa desde") e a do encerramento');
    expect(h).toContain('quando a pessoa abre o app e o que ela anota nele: o painel mostra só a data em que ela aceitou o convite e a do encerramento');
    expect(h).not.toContain('o painel não mostra quem entrou no app');
    expect(h).toContain(dadoDoSite('E-MAIL DE CONTATO'));
    expect(h).toContain('Ainda não há tabela de preços');
    expect(h).toMatch(/src="\.\.\/imagens\/empresa-painel\.[0-9a-f]{10}\.png"/);
    expect(h).toContain('Tela da demonstração, com dados fictícios');
    expect(h).not.toMatch(/R\$\s?\d|por vaga|gr[áa]tis|nossos clientes|depoimento|\d+\s*empresas/i);
  });

  it('Segurança e privacidade traz o que guardamos, o que não guardamos, quem vê, a empresa, a exclusão e o link para a política', () => {
    const h = html('seguranca.html');
    for (const frase of ['O essencial', 'O que guardamos', 'Dados que o Clarevo não guarda', 'Quem vê os seus dados', 'Como protegemos', 'Sobre este site', 'Como excluir a conta']) expect(h, frase).toContain(frase);
    // Desde 19/11/2026 (pedido do Enzo): a parte visível começa pelo essencial, quem vê, como protegemos e o que guardamos; o que o Clarevo faz
    // e não faz, os dados que ela não guarda, este site e como excluir a conta ficam em perguntas recolhidas (fechadas) no fim, com o texto
    // inteiro, e só a linha dos links fica visível depois delas.
    const principal = /<main[\s\S]*<\/main>/.exec(h)![0];
    // Desde a D-137 (03/12/2026), "Como reconhecer um golpe" logo depois de "Como protegemos" (os fundos continuam alternando).
    expect([...principal.matchAll(/<h2 id="([^"]+)">/g)].map((m) => m[1])).toEqual(['essencial', 'quem-ve', 'protecao', 'golpes', 'guardamos', 'detalhes']);
    expect([...principal.matchAll(/<section class="(bloco[^"]*)" aria-labelledby="([^"]+)">/g)].map((m) => `${m[2]}:${m[1]}`)).toEqual([
      'essencial:bloco', 'quem-ve:bloco bloco-alt', 'protecao:bloco', 'golpes:bloco bloco-alt', 'guardamos:bloco', 'detalhes:bloco bloco-alt',
    ]);
    const detalhes = /<h2 id="detalhes">Mais detalhes<\/h2>[\s\S]*?<\/section>/.exec(h)![0];
    expect([...detalhes.matchAll(/<details class="duvida" id="([^"]+)">\n<summary>([^<]+)<\/summary>/g)].map((m) => [m[1], m[2]])).toEqual([
      ['nao-faz', 'O que o Clarevo faz e não faz'],
      ['nao-guardamos', 'Dados que o Clarevo não guarda'],
      ['este-site', 'Sobre este site'],
      ['excluir', 'Como excluir a conta'],
    ]);
    expect(h).not.toMatch(/<details[^>]*\sopen/);
    expect(detalhes).not.toMatch(/class="cartao|nunca-ve|ve-nao-ve|lista-nao-faz/);
    expect(detalhes).toMatch(/<\/details>\n<\/div>\n<p>Leia também a <a href="privacidade">Política de privacidade<\/a>, os <a href="termos">Termos de uso<\/a> e as respostas da <a href="ajuda\/privacidade">Ajuda sobre privacidade e segurança<\/a>\. Dúvidas sobre os seus dados: /);
    const duvida = (id: string) => new RegExp(`<details class="duvida" id="${id}">[\\s\\S]*?</details>`).exec(h)?.[0] ?? '';
    expect(duvida('excluir')).toContain('No app, abra Conta e, no último item, toque em "Excluir minha conta". Você digita EXCLUIR e o seu Pessoal é apagado de verdade, na hora.');
    expect(duvida('excluir')).toContain('Quem não consegue entrar no app pede pela página <a href="excluir-conta">Excluir conta</a>.');
    expect(duvida('este-site')).toContain('O site guarda no navegador só o tema que você escolher no rodapé (claro ou escuro), se escolher um: essa escolha nunca sai do seu aparelho e serve só para mostrar o tema escolhido.');
    for (const nao of ['número completo de cartão, código de segurança (CVV) e validade', 'CPF da nota fiscal', 'dados do comprovante de Pix ou de pagamento', 'fotos e imagens da câmera', 'No Android, a leitura do QR Code usa um componente do Google (ML Kit) incluído no app']) expect(duvida('nao-guardamos'), nao).toContain(nao);
    // A página pública de exclusão de conta (as lojas pedem) continua no rodapé de todas as páginas.
    expect(/<footer[\s\S]*<\/footer>/.exec(h)![0]).toContain('<a href="excluir-conta">Excluir conta</a>');
    // Nenhum link do site leva a uma pergunta recolhida: nem os de outras páginas (seguranca.html#...) nem os de dentro da página (#...).
    for (const [arquivo, conteudo] of gerado.arquivos) {
      if (!arquivo.endsWith('.html')) continue;
      expect(texto(conteudo), arquivo).not.toMatch(/seguranca(\.html)?#(nao-faz|nao-guardamos|este-site|excluir)"/);
    }
    expect(h).not.toMatch(/href="#(nao-faz|nao-guardamos|este-site|excluir)"/);
    for (const nao of ['número completo de cartão, código de segurança (CVV) e validade', 'CPF da nota fiscal', 'dados do comprovante de Pix ou de pagamento', 'fotos e imagens da câmera']) expect(h, nao).toContain(nao);
    expect(h).toContain('ela nunca vê as suas finanças, nem somadas às de outras pessoas');
    // O site: sem cookies próprios nem análise de acesso; a hospedagem recebe o endereço da página e o IP (não "só para entregá-las").
    expect(h).toContain('O site não usa cookies próprios, não tem análise de acesso');
    expect(h).toContain('a hospedagem recebe o endereço da página que você abre e o seu IP');
    expect(h).not.toContain('só para entregá-las');
    expect(h).not.toContain('O site não usa cookies,');
    // O Android lê o QR Code com um componente do Google (ML Kit), como nas seções 5 e 8 da política.
    expect(h).toContain('No Android, a leitura do QR Code usa um componente do Google (ML Kit) incluído no app');
    expect(h).toContain('pode enviar ao Google dados técnicos de uso e do aparelho');
    expect(h).toContain('seções 5 e 8 da');
    // Na Família, as pessoas anotam também: o que está guardado não é "só o que você anota".
    expect(h).toContain('Você decide o que entra: guardamos só o que você, ou as pessoas da sua Família, anotam, mandam por mensagem ou escolhem importar.');
    expect(h).toContain('href="privacidade"');
    expect(h).toContain('href="excluir-conta"');
    expect(h).toContain('href="termos"');
    expect(h).not.toContain('[PROPOSTA');
  });

  // D-137 (03/12/2026, do estudo com Nubank, PicPay, Seox e Pierre): como reconhecer um golpe em nome do Clarevo, à vista em Segurança, com
  // cada frase verdadeira no app de hoje, e uma linha curta no rodapé de todas as páginas com o link para o bloco.
  it('Segurança diz como reconhecer um golpe (#golpes), e o rodapé de todas as páginas leva até lá', () => {
    const h = html('seguranca.html');
    const golpes = /<section class="bloco bloco-alt" aria-labelledby="golpes">[\s\S]*?<\/section>/.exec(h)![0];
    expect(golpes).toContain('<h2 id="golpes">Como reconhecer um golpe</h2>');
    // Revisão independente da D-137: verdadeiro em qualquer caso, também se o serviço de pagamento mandar avisos de cobrança com link (uma
    // configuração da conta de pagamento). Por isso nada de "nunca pede Pix" nem "nunca pede o número do cartão": a página de pagamento pede.
    expect([...golpes.matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1])).toEqual([
      'O Clarevo nunca liga para você.',
      'Nunca pede a senha do seu banco nem um código recebido por SMS.',
      'A senha da sua conta do Clarevo só é digitada no app. Ninguém do Clarevo pede essa senha por mensagem, ligação ou e-mail.',
      // A página de pagamento, aberta pela tela Assinatura do app, pede nome, CPF, e-mail e o cartão (docs/39_ASAAS.md, item 2); o app não.
      // Sem loja com endereço (o padrão em config.js); com loja, também a compra pela loja (site-estado.test.ts).
      'Os dados do cartão e o CPF só são digitados na página de pagamento que abre a partir da tela Assinatura do app. Nos cartões que você cadastra para organizar as contas, você nunca digita o número completo: só um apelido e, se quiser, os 4 últimos dígitos.',
      // A função do Telegram não tem o token do bot: só responde (D-080, docs/35_TELEGRAM.md).
      'O bot do Clarevo no Telegram só responde às mensagens que você manda e nunca começa uma conversa.',
      // A tela Assinatura fica em Conta (o cartão "Assinatura" e "abra Conta e toque em Assinatura", do núcleo).
      'Recebeu uma cobrança em nome do Clarevo e ficou com dúvida? Não pague pelo link da mensagem: entre no app, em Conta e depois em Assinatura, e confira a sua assinatura.',
    ]);
    expect(ACCESS_TEXT.cardTitle).toBe('Assinatura');
    // O que fazer: não responder e escrever para o suporte, com o e-mail de dados-da-empresa.json (o marcador, como em Sobre e Suporte).
    const suporte = dadoDoSite('E-MAIL DE SUPORTE');
    // Sem o nome do serviço de pagamento, sem Pix e sem endereço de site (fora o e-mail do suporte).
    expect(golpes.split(suporte).join('')).not.toMatch(/Pix|Asaas|https?:|www\.|\b[a-z0-9-]+\.(?:com|app|br)\b/i);
    expect(golpes).toContain(`<p>Se alguém pedir senha ou código em nome do Clarevo, não responda e escreva para o suporte: ${suporte.startsWith('[') ? `<mark class="pendente">${suporte}</mark>` : `<a href="mailto:${suporte}">${suporte}</a>`}.</p>`);
    // Sem alarme: a lista do essencial, sem cor de alerta, sem caixa alta e sem ponto de exclamação.
    expect(golpes).toContain('<ul class="nao-e">');
    expect(golpes).not.toMatch(/!|ATENÇÃO|CUIDADO|alerta|perigo|urgente/i);
    expect(readFileSync(join(ROOT, 'docs', '35_TELEGRAM.md'), 'utf8')).toContain('A função do servidor **não tem o token do bot**');
    // O rodapé de todas as páginas (a 404 com o endereço a partir da raiz): no fim do parágrafo da marca, depois do que o Clarevo não faz, e
    // não numa linha à parte (no celular, o rodapé cresceria uma linha a mais em todas as páginas).
    for (const [nome, conteudo] of gerado.arquivos) {
      if (!nome.endsWith('.html')) continue;
      const marca = /<div class="rodape-marca">[\s\S]*?<\/div>/.exec(texto(conteudo))?.[0] ?? '';
      expect(marca.endsWith(`<p>Cuidar da vida financeira faz parte de cuidar de você. Sem anúncios, sem venda de dados e sem recomendar produtos financeiros. <span class="rodape-golpes">O Clarevo nunca liga para você nem pede senha ou código de SMS por mensagem. <a href="${visto(nome, 'seguranca.html')}#golpes">Saiba mais sobre golpes</a>.</span></p></div>`), `${nome}: ${marca}`).toBe(true);
      expect(texto(conteudo).match(/rodape-golpes/g), nome).toHaveLength(1);
    }
    expect(html('404.html')).toContain('<a href="/seguranca#golpes">Saiba mais sobre golpes</a>');
  });

  it('Sobre fala do que move o Clarevo e de quem está por trás, sem nomes de pessoas, fotos nem números de uso', () => {
    const h = html('sobre.html');
    for (const frase of ['Clareza', 'Sem anúncio', 'Sem venda de dados', 'Sem recomendar produtos']) expect(h, frase).toContain(frase);
    expect(h).toContain(razaoSocialDoSite());
    expect(h).toContain(dadoDoSite('E-MAIL DE CONTATO'));
    expect(h).not.toMatch(/<img[^>]*(foto|retrato|equipe)/i);
    expect(h).not.toMatch(/fundador|fundadora|CEO|\d+\s*mil\s+(pessoas|usu)|milh[õo]es/i);
  });

  it('Suporte continua sendo a página de contato que as lojas citam, com a Ajuda e as perguntas mais comuns', () => {
    const h = html('suporte.html');
    expect(h).toContain(dadoDoSite('E-MAIL DE SUPORTE'));
    expect(h).toContain(dadoDoSite('E-MAIL DE PRIVACIDADE'));
    expect(h).toContain('href="privacidade"');
    expect(h).toContain('href="ajuda/"');
    for (const p of conteudo.lerPerguntas(join(ROOT, 'site-src', 'ajuda', 'perguntas.md'))) expect(h, p.pergunta).toContain(esc(p.pergunta));
    expect(h).toContain('o suporte nunca pede essas informações');
  });

  it('a 404 não pede indexação e usa só caminhos a partir da raiz', () => {
    const h = html('404.html');
    expect(h).toContain('noindex');
    expect(h).toContain('<h1>Página não encontrada</h1>');
    for (const m of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|#)/.test(m[1]!)) continue;
      expect(m[1], `caminho relativo na 404: ${m[1]}`).toMatch(/^\//);
    }
  });

  it('os cabeçalhos de segurança permitem só o próprio site, um script próprio e nada inline', () => {
    const h = html('_headers');
    expect(h).toContain("default-src 'none'");
    expect(h).toContain("script-src 'self'");
    expect(h).toContain("connect-src 'self'");
    expect(h).toContain("img-src 'self'");
    expect(h).not.toContain('unsafe-inline');
    expect(h).not.toContain('unsafe-eval');
    expect(h).not.toMatch(/https?:\/\/[^\s]*;/);
    expect(h).toContain("frame-ancestors 'none'");
    // Os formulários (D-066) enviam só para o próprio site; ninguém mais recebe um envio.
    expect(h).toContain("form-action 'self'");
    expect(h).not.toContain("form-action 'none'");
    expect(h).toContain('X-Content-Type-Options: nosniff');
    // `interest-cohort` era da FLoC, que acabou: só as permissões que o site realmente nega.
    expect(h).not.toContain('interest-cohort');
    expect(h).toContain('Permissions-Policy: camera=(), microphone=(), geolocation=()');
  });

  it('o estilo não carrega nada de fora, usa só as fontes locais e tem foco visível, modo escuro e a identidade da marca', () => {
    const css = html('estilo.css');
    expect(css).not.toMatch(/https?:|@import|\/\/[a-z]/i);
    for (const m of css.matchAll(/url\(([^)]+)\)/g)) expect(m[1], 'url() no CSS').toMatch(/^fontes\/Manrope_(500Medium|700Bold|800ExtraBold)\.(woff2|ttf)$/);
    // Desde 27/11/2026, o WOFF2 primeiro e o TTF como segunda opção (navegador que lê WOFF2 nunca baixa o TTF), em cada peso.
    for (const peso of ['500Medium', '700Bold', '800ExtraBold']) expect(css, peso).toContain(`src:url(fontes/Manrope_${peso}.woff2) format("woff2"),url(fontes/Manrope_${peso}.ttf) format("truetype")}`);
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('--azul:#2457F5');
    expect(css).toContain('--lima:#D4F05B');
    expect(css).toContain('--texto:#17223B');
    expect(css).not.toMatch(/[\u2013\u2014]/);
    expect(css).toContain('@media print');
    for (const peso of ['500Medium', '700Bold', '800ExtraBold']) expect(existsSync(join(SITE, 'fontes', `Manrope_${peso}.ttf`)), peso).toBe(true);
    expect(readFileSync(join(SITE, 'fontes', 'OFL.txt'), 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  // As fontes em WOFF2 (27/11/2026, análise de 26/11, lista "Depois"): feitas do TTF do app por scripts/gerar-fontes-site.js, com o
  // origem.json (tamanho e resumo de cada TTF e de cada WOFF2). Sem descomprimir (o wawoff2 não é dependência do repositório), o teste confere
  // que cada WOFF2 é do TTF de hoje, é um WOFF2 de verdade, com as mesmas tabelas do TTF, e é bem menor; e que o gerador avisa se o TTF mudar.
  it('as fontes do site em WOFF2: do TTF de hoje (origem.json), com as mesmas tabelas, bem menores, copiadas para site/fontes com o TTF e a licença', () => {
    const resumo = (b: Buffer) => createHash('sha256').update(b).digest('hex');
    const origem = JSON.parse(readFileSync(join(ROOT, 'site-src', 'fontes', 'origem.json'), 'utf8')) as { ferramenta: string; fontes: Record<string, { ttf: { bytes: number; sha256: string }; woff2: { bytes: number; sha256: string } }> };
    expect(origem.ferramenta).toMatch(/^wawoff2 \d+\.\d+\.\d+$/);
    let ttfs = 0;
    let woff2s = 0;
    for (const peso of ['500Medium', '700Bold', '800ExtraBold']) {
      const ttf = readFileSync(join(ROOT, 'apps', 'app', 'assets', 'fonts', `Manrope_${peso}.ttf`));
      const woff2 = readFileSync(join(ROOT, 'site-src', 'fontes', `Manrope_${peso}.woff2`));
      expect(resumo(ttf), `${peso}: o TTF do app mudou; rode node scripts/gerar-fontes-site.js`).toBe(origem.fontes[peso]!.ttf.sha256);
      expect(resumo(woff2), peso).toBe(origem.fontes[peso]!.woff2.sha256);
      // O cabeçalho do WOFF2: a assinatura "wOF2", o tipo TrueType (0x00010000), o tamanho do arquivo e as mesmas tabelas do TTF.
      expect(woff2.subarray(0, 4).toString('latin1'), peso).toBe('wOF2');
      expect(woff2.readUInt32BE(4), peso).toBe(0x00010000);
      expect(woff2.readUInt32BE(8), peso).toBe(woff2.length);
      expect(woff2.readUInt16BE(12), peso).toBe(ttf.readUInt16BE(4));
      expect(woff2.length, peso).toBeLessThan(ttf.length * 0.5);
      // Copiado para site/ sem mudar um byte.
      expect(readFileSync(join(SITE, 'fontes', `Manrope_${peso}.woff2`)).equals(woff2), peso).toBe(true);
      ttfs += ttf.length;
      woff2s += woff2.length;
    }
    // As três juntas: cerca de 101 KB em TTF e menos de 45 KB em WOFF2.
    expect(ttfs - woff2s).toBeGreaterThan(55 * 1024);
    const { conferir } = require(join(ROOT, 'scripts', 'gerar-fontes-site.js')) as { conferir: () => string[] };
    expect(conferir()).toEqual([]);
  });

  it('o logotipo e o favicon são os arquivos de docs/marca, sem redesenho', () => {
    expect(readFileSync(join(SITE, 'marca', 'clarevo-logotipo-reverso.svg')).equals(readFileSync(join(ROOT, 'docs', 'marca', 'clarevo-logotipo-reverso.svg')))).toBe(true);
    expect(readFileSync(join(SITE, 'marca', 'clarevo-logotipo.svg')).equals(readFileSync(join(ROOT, 'docs', 'marca', 'clarevo-logotipo.svg')))).toBe(true);
    expect(readFileSync(join(SITE, 'favicon.svg')).equals(readFileSync(join(ROOT, 'docs', 'marca', 'clarevo-simbolo.svg')))).toBe(true);
  });

  it('na impressão entra o logotipo oficial de fundo claro, e não o reverso com as cores invertidas', () => {
    const css = html('estilo.css');
    const impressao = /@media print\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(impressao).toContain('.marca .logo-tela{display:none}');
    expect(impressao).toContain('.marca .logo-papel{display:block}');
    expect(css).not.toMatch(/invert\(/);
    expect(css).toContain('.marca .logo-papel{display:none}');
    for (const nome of PAGINAS_BASE) {
      const h = html(nome);
      const p = visto(nome, 'marca/clarevo-logotipo-reverso.svg').replace('clarevo-logotipo-reverso.svg', '');
      expect(h, nome).toContain(`<img src="${p}clarevo-logotipo-reverso.svg" alt="Clarevo, página inicial" width="140" height="28" class="logo-tela">`);
      expect(h, nome).toContain(`<img src="${p}clarevo-logotipo.svg" alt="Clarevo, página inicial" width="140" height="28" class="logo-papel">`);
    }
  });
});

describe('site público: Investir, metas, segurança, títulos e acabamento (12/11/2026)', () => {
  const gerado = gerarSite();
  const html = (nome: string) => texto(gerado.arquivos.get(nome));
  const recurso = (id: string) => new RegExp(`<article class="recurso" id="${id}"[\\s\\S]*?</article>`).exec(html('app/index.html'))?.[0] ?? '';
  const descricaoDe = (nome: string) => /<meta name="description" content="([^"]+)">/.exec(html(nome))?.[1] ?? '';
  const tituloDe = (nome: string) => /<title>([^<]+)<\/title>/.exec(html(nome))?.[1] ?? '';

  // Desde a D-144 (02/01/2027), o recurso tem a frase do guia, a nota que protege ("Não é recomendação de investimento...") e o link do
  // passo a passo; os outros dois pontos saíram da página e continuam no passo a passo da Ajuda.
  it('O app tem a seção Investir, com o texto do guia do app, a nota de que não é recomendação e o vídeo da demonstração, sem recomendar investimento', () => {
    const h = html('app/index.html');
    const secao = recurso('investir');
    const guia = GUIDE_ENTRIES.find((x) => x.id === 'investimentos')!;
    expect(INVESTMENT_TEXT.tabLabel).toBe('Investir');
    expect(secao).toContain('<h3 id="t-investir">Investir</h3>');
    expect(secao).toContain(`<p>${esc(guia.purpose)}</p>`);
    expect(secao).toContain('<p>Não é recomendação de investimento, e os investimentos ficam só no seu Pessoal.</p>');
    expect(secao).not.toMatch(/<ul|<li/);
    // A nota diz o que o guia do app diz, nos passos dele (que a Ajuda mostra).
    const passos = guia.steps.join(' ');
    expect(passos).toContain('compara os meses fechados com o CDI e o IPCA do mesmo período, com os dados públicos do Banco Central. Não é recomendação de investimento.');
    expect(passos).toContain('os investimentos ficam só no seu Pessoal');
    expect(INVESTMENT_TEXT.whoSees).toContain('ficam só no seu Pessoal');
    // Desde 18/11/2026 (D-115), o vídeo de Investir (o card e o Desempenho) no lugar da captura, com a legenda da demonstração; o passo a
    // passo fica na Ajuda. A captura antiga saiu do site (nenhuma página a usava).
    expect(secao).toMatch(/<figure class="celular celular-video" data-video data-titulo="Investir">/);
    expect(secao).toContain('Tela da demonstração, com dados fictícios');
    expect(secao).toContain('href="../ajuda/organizar#guia-investimentos"');
    expect([...gerado.arquivos.keys()].some((k) => /^imagens\/investimentos\.[0-9a-f]{10}\.png$/.test(k))).toBe(false);
    // Vem depois de Metas e antes de Família, na ordem das abas, e a página diz quais são as cinco.
    expect(h.indexOf('<article class="recurso" id="metas"')).toBeGreaterThan(0);
    expect(h.indexOf('<article class="recurso" id="investir"')).toBeGreaterThan(h.indexOf('<article class="recurso" id="metas"'));
    expect(h.indexOf('<article class="recurso" id="familia"')).toBeGreaterThan(h.indexOf('<article class="recurso" id="investir"'));
    expect(h).toContain('O app tem cinco abas: Resumo, Movimentos, Metas, Investir e Aprender.');
    // "Quatro abas" nunca aparece sobre as abas do app. Até a D-144, aparecia uma vez, no texto do guia sobre a tela Análises (as abas
    // dela), que agora fica só na Ajuda.
    expect(h.match(/quatro abas/gi) ?? []).toHaveLength(0);
    // Nada de recomendar produto financeiro, de preço nem de convite a cadastrar.
    expect(secao).not.toMatch(/recomendamos|invista|vale a pena|rende mais|gr[áa]tis|cadastre|assine|R\$\s?\d/i);
  });

  // Até 01/01/2027, o recurso citava os atalhos de prazo, o ritmo no cartão da meta e os marcos de 25%, 50% e 75%. Desde a D-144
  // (02/01/2027), tem a frase do guia e os links do passo a passo das duas entradas (Metas e reserva e Plano de guardar); esses detalhes
  // saíram do texto deste recurso (continuam na novidade de novembro e na descrição do vídeo). Os nomes continuam os do app, conferidos
  // aqui para o dia em que voltarem a ser citados.
  it('Metas, em O app, tem a frase do guia e o passo a passo de Metas e reserva e do Plano de guardar, sem cobrar quem está atrás do plano', () => {
    const secao = recurso('metas');
    const entrada = (id: string) => GUIDE_ENTRIES.find((x) => x.id === id)!;
    const link = (tema: string, id: string) => `<a href="../ajuda/${tema}#guia-${id}" aria-label="${esc(`${entrada(id).title}, passo a passo`)}">${esc(entrada(id).title)}</a>`;
    expect(secao).toContain(`<p>${esc(entrada('metas').purpose)}</p>`);
    expect(secao).toContain(`<p class="pequeno">Passo a passo: ${link('organizar', 'metas')}<span aria-hidden="true"> · </span>${link('organizar', 'plano-de-guardar')}</p>`);
    expect(secao).not.toMatch(/<ul|<li/);
    expect(GOALS_TEXT.form.deadlineShortcuts).toBe('Atalhos de prazo');
    expect(GOAL_DEADLINE_SHORTCUTS.map((s) => s.label)).toEqual(['6 meses', '1 ano', '2 anos', '5 anos']);
    expect(GOALS_TEXT.pace.onTrack).toBe('No ritmo do plano');
    expect([...GOAL_MILESTONES]).toEqual([25, 50, 75]);
    // Desde 25/11/2026 (D-125), a página inicial não detalha cada recurso: as metas ficam em O app e na página de cada plano.
    // O tom não cobra: o site não repete "meses atrás do plano".
    expect(`${secao} ${html('index.html')}`).not.toMatch(/atr[áa]s do plano|atrasad/i);
  });

  // D-144 (02/01/2027, segunda leva de melhorias do site aprovada pelo Enzo, `docs/22_SITE.md`, seção 26): em O app, cada recurso tem o
  // vídeo ou a tela, a frase do guia de uso do app e o passo a passo na Ajuda. Os 34 pontos que os recursos tinham (de um a quatro por
  // recurso) e as frases das outras entradas do guia saíram da página; seis frases desses pontos ficaram, palavra por palavra, como uma
  // segunda frase (a nota): onde a frase do guia não diz o que protege quem lê (Resumo, nota fiscal, Cartões, Investir e Espaço Negócio)
  // e onde o vídeo mostra uma tela que a frase não nomeia (o Calendário do mês em Contas a pagar e Importar fatura em Cartões).
  it('O app (D-144): cada recurso com a frase do guia, a nota só onde precisa, o passo a passo na Ajuda e a tela, sem lista de pontos', () => {
    const h = html('app/index.html');
    const artigos = [...h.matchAll(/<article class="recurso" id="([a-z-]+)" aria-labelledby="t-\1">\n<div>\n<h3 id="t-\1">([^<]+)<\/h3>\n<p>([^<]+)<\/p>\n(?:<p>([^<]+)<\/p>\n)?<p class="pequeno">(.+)<\/p>\n<\/div>\n<figure class="celular[^"]*"[\s\S]*?<\/figure>\n<\/article>/g)];
    // Os onze recursos, na ordem, cada um no desenho inteiro acima (nada a mais dentro do artigo).
    expect(artigos.map((m) => m[1])).toEqual(['resumo', 'anotar', 'contas', 'nota', 'cartoes', 'evolucao', 'metas', 'investir', 'familia', 'negocio', 'aprender']);
    expect(h.match(/<article class="recurso"/g)?.length).toBe(11);
    const entrada = (id: string) => GUIDE_ENTRIES.find((x) => x.id === id)!;
    const GUIA_DE: Record<string, string[]> = {
      resumo: ['resumo'], anotar: ['anotar-gasto', 'importar-extrato'], contas: ['contas-a-pagar', 'gastos-fixos', 'contas-do-ano'], nota: ['nota-fiscal', 'comprovante-e-holerite'], cartoes: ['cartoes', 'importar-extrato'],
      evolucao: ['evolucao', 'analises', 'orcamento'], metas: ['metas', 'plano-de-guardar'], investir: ['investimentos'], familia: ['familia'], negocio: ['negocio'], aprender: ['aprender', 'calculadoras'],
    };
    const NOTAS: Record<string, string> = {
      resumo: 'A Diferença do mês é recebido menos pago, e o app lembra que ela não é o saldo da conta.',
      contas: 'No Calendário do mês, as contas, as faturas e os gastos fixos aparecem por dia, com o previsto separado do que já foi pago.',
      nota: 'O arquivo é lido no aparelho e não é guardado. Da nota, só um resumo matemático da chave é guardado, nunca o CPF.',
      cartoes: 'Na tela do cartão, Importar fatura lê o arquivo ou os prints da fatura aberta no próprio aparelho, e você confere cada linha antes de importar.',
      investir: 'Não é recomendação de investimento, e os investimentos ficam só no seu Pessoal.',
      negocio: 'Incluído na assinatura: um negócio por pessoa, sem custo a mais. É leve: o Clarevo não faz contabilidade nem cálculo de impostos.',
    };
    let totalDeLinks = 0;
    for (const [, id, titulo, frase, nota, links] of artigos) {
      const ids = GUIA_DE[id!]!;
      // A frase é a do guia do app (a primeira entrada), e mais nenhuma.
      expect(frase, id).toBe(esc(entrada(ids[0]!).purpose));
      expect(nota, id).toBe(NOTAS[id!]);
      // O passo a passo: com uma entrada, um link; com mais de uma, um link por entrada, com o título que a Ajuda mostra. O nome falado
      // de cada link começa pelo texto que se vê e diz de quem é o passo a passo; o ponto entre os links fica fora da leitura.
      const achados = [...links!.matchAll(/<a href="\.\.\/ajuda\/([a-z-]+)#guia-([a-z-]+)" aria-label="([^"]+)">([^<]+)<\/a>/g)].map((m) => ({ tema: m[1]!, guia: m[2]!, falado: m[3]!, texto: m[4]! }));
      totalDeLinks += achados.length;
      expect(achados.map((x) => x.guia), id).toEqual(ids);
      for (const x of achados) expect(x.falado.startsWith(x.texto), `${id}: ${x.falado}`).toBe(true);
      if (ids.length === 1) expect(links, id).toBe(`<a href="../ajuda/${achados[0]!.tema}#guia-${ids[0]}" aria-label="Como usar, passo a passo: ${titulo}">Como usar, passo a passo</a>`);
      else {
        expect(links, id).toBe(`Passo a passo: ${achados.map((x) => `<a href="../ajuda/${x.tema}#guia-${x.guia}" aria-label="${esc(`${entrada(x.guia).title}, passo a passo`)}">${esc(entrada(x.guia).title)}</a>`).join('<span aria-hidden="true"> · </span>')}`);
      }
      // Cada link leva a uma entrada que existe na Ajuda.
      for (const x of achados) expect(html(`ajuda/${x.tema}.html`), `${id}: ${x.guia}`).toContain(`id="guia-${x.guia}"`);
    }
    expect(totalDeLinks).toBe(20);
    // O nome falado não se repete: cada link diz um destino diferente.
    const falados = [...h.matchAll(/<p class="pequeno">.*?<\/p>/g)].flatMap((m) => [...m[0].matchAll(/aria-label="([^"]+)"/g)].map((x) => x[1]));
    expect(new Set(falados).size).toBe(falados.length - 1); // "Importar extrato ou fatura" aparece em Anotar e em Cartões, com o mesmo destino
    // Nenhuma lista de pontos dentro dos recursos.
    for (const m of artigos) expect(m[0], m[1]).not.toMatch(/<ul|<ol|<li/);
    // O que o app guarda do cartão (que estava nos pontos) continua à vista, em "Seus dados".
    const dados = /<section class="bloco[^"]*" aria-labelledby="seus-dados">[\s\S]*?<\/section>/.exec(h)![0];
    expect(dados).toContain('O app guarda o apelido do cartão e, se você quiser, os 4 últimos dígitos: nunca o número completo, o código de segurança nem a validade. Da nota fiscal, nenhuma foto e nunca o CPF.');
    // Os planos apontam para `#contas` com "Calendário do mês": o recurso nomeia o calendário que o vídeo mostra.
    expect(html('planos/individual.html')).toMatch(/href="\.\.\/app\/#contas"/);
    expect(recurso('contas')).toContain('Calendário do mês');
    // O tamanho: a página tinha 2.409 palavras no conteúdo (com o que fica recolhido) e passa a ter cerca de 1.800; o limite segura a
    // volta dos pontos.
    const principal = /<main[\s\S]*?<\/main>/.exec(h)![0].replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    expect(principal.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(1950);
    // Na tela, a partir de 48rem os recursos ficam em duas colunas e, a partir de 62rem, em três, com o texto em cima e o celular embaixo,
    // na ordem do HTML; no papel continuam em linhas (a regra é só de `screen`).
    const css = html('estilo.css');
    expect(css).toMatch(/@media screen and \(min-width:48rem\)\{\s*\.recursos\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);[^}]*\}\s*\.recurso,\.recurso:nth-of-type\(even\)\{display:flex;flex-direction:column;align-items:stretch;[^}]*\}\s*\.recurso \.celular,\.recurso:nth-of-type\(even\) \.celular\{order:0;[^}]*\}/);
    expect(css).toMatch(/@media screen and \(min-width:62rem\)\{\s*\.recursos\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
    expect(css).toContain('.recurso .pequeno{line-height:2}');
    expect(css).not.toContain('.recurso ul');
  });

  it('as áreas do app nas descrições incluem Investir: O app, a Ajuda e "O que é" do kit de imprensa', () => {
    expect(descricaoDe('app/index.html')).toContain('cinco abas do Clarevo: Resumo, Movimentos, Metas, Investir e Aprender');
    expect(descricaoDe('ajuda/organizar.html')).toContain('metas, investimentos, simulador e calculadoras');
    expect(html('ajuda/index.html')).toContain('metas, investimentos, simulador e calculadoras');
    expect(html('imprensa.html')).toContain('<li><strong>O que é:</strong> um aplicativo e uma versão web para organizar finanças pessoais e da família, em cinco abas (Resumo, Movimentos, Metas, Investir e Aprender), com educação financeira com fonte.</li>');
  });

  it('em O app, "Anotar gasto" e a leitura de nota e de comprovante mostram telas diferentes, cada uma com o seu texto alternativo', () => {
    const { IMAGENS } = require(join(ROOT, 'scripts', 'site', 'imagens.js')) as { IMAGENS: { id: string; origem: string; alt: string }[] };
    const anotar = IMAGENS.find((i) => i.id === 'anotar')!;
    const nota = IMAGENS.find((i) => i.id === 'nota')!;
    // Desde 27/11/2026, as telas sem o selo "Demonstração", gravadas por scripts/gravar-videos-site.js --capturas.
    expect(anotar.origem).toMatch(/site-src\/imagens\/telas\/app-anotar-gasto\.png$/);
    expect(nota.origem).toMatch(/site-src\/imagens\/telas\/app-comprovante-lido\.png$/);
    expect(nota.alt).toBe('Tela Anotar gasto depois de ler um comprovante de Pix: o aviso do que foi lido e a descrição e o valor já preenchidos, para conferir antes de salvar.');
    expect(nota.alt).not.toBe(anotar.alt);
    expect(recurso('nota')).toContain(`alt="${esc(nota.alt)}"`);
    expect(recurso('nota')).toContain('>Leitura de nota fiscal e de comprovante</h3>');
    // Anotar gasto mostra o vídeo de anotar um gasto (D-115); a captura "anotar" continua no kit de imprensa.
    expect(recurso('anotar')).toContain('data-titulo="Anotar um gasto"');
    expect(html('imprensa.html')).toContain(`alt="${esc(anotar.alt)}"`);
    // As duas capturas não são a mesma imagem (os pixels diferem) e toda captura do site tem origem que existe.
    const daImagem = (id: string) => gerado.arquivos.get([...gerado.arquivos.keys()].find((k) => k.startsWith(`imagens/${id}.`))!) as Buffer;
    const a = png.decodificar(daImagem('anotar'));
    const b = png.decodificar(daImagem('nota'));
    expect(a.rgb.equals(b.rgb)).toBe(false);
    for (const i of IMAGENS) expect(existsSync(join(ROOT, i.origem)), i.origem).toBe(true);
    expect(new Set(IMAGENS.map((i) => i.origem)).size).toBe(IMAGENS.length);
  });

  it('Segurança e privacidade espelha a política em investimentos, assinatura e pagamento e anotar por mensagem, sem preço nem período de teste', () => {
    const h = html('seguranca.html');
    const guardamos = /<h2 id="guardamos">[\s\S]*?<\/section>/.exec(h)?.[0] ?? '';
    const cartao = (titulo: string) => new RegExp(`<article class="cartao">\\s*<h3>${titulo.replace(/[()]/g, '\\$&')}</h3>\\s*<p>([\\s\\S]*?)</p>`).exec(guardamos)?.[1] ?? '';
    const politica = readFileSync(join(ROOT, 'docs', 'legal', 'politica-de-privacidade.md'), 'utf8');
    // Investimentos: o que a seção 3.2 lista, e só no Pessoal (a empresa não vê, seção 7).
    const investimentos = cartao('Investimentos, só no seu Pessoal');
    // Com a ficha ampliada (D-099): os campos opcionais e o tipo do rendimento, nas duas. Com D-104: a descrição livre, a condição da taxa e a taxa que muda numa data.
    const campos = 'o nome que você escolhe, o tipo e, se você preencher, o tipo exato, uma descrição livre, o nome da instituição, como rende, a taxa e a condição dela, a data em que a taxa muda e a taxa de depois, como em "120% do CDI até 31/03/2027, depois 100%", o vencimento e quando pode resgatar; os aportes, os resgates, os rendimentos recebidos com o tipo de cada um e os valores do extrato';
    expect(politica).toContain(`os investimentos que você registra (${campos})`);
    expect(investimentos).toContain(campos);
    expect(investimentos).toContain('ficam só no seu Pessoal: ninguém da Família vê, nem a empresa que oferece o benefício');
    expect(politica).toContain('A empresa não vê valores, categorias, metas, investimentos, contas, cartões');
    expect(h).toContain('Nunca vê valores, categorias, metas, investimentos, contas, cartões');
    // Assinatura e pagamento: a seção 3.9, sem o preço nem o período de teste, que o site ainda não comunica. Desde a Versão 2 da política
    // (D-138), só na web, pelo Asaas: o plano, o período, até quando vale e a forma de pagamento (cartão ou Pix).
    const assinatura = cartao('Assinatura e pagamento');
    expect(politica).toContain('A situação do seu acesso: o plano (Individual ou Família), o período (mensal ou anual), até quando ele vale, a forma de pagamento (cartão ou Pix)');
    expect(politica).toContain('Número do cartão, código de segurança, validade, dados do Pix, CPF ou endereço de cobrança. Esses dados ficam com o Asaas, pelas regras dele e da lei.');
    // QA de 04/12/2026 (D-136): sem loja com endereço (o site de agora), toda assinatura é na web, e o cartão diz o mesmo que a política: a
    // forma de pagamento (cartão ou Pix), não "por onde foi assinado", e os dados de pagamento só com o serviço de pagamento; com loja, como
    // antes (site-estado.test).
    expect(assinatura).toContain('A situação do seu acesso: o plano, o período (mensal ou anual), até quando ele vale, a forma de pagamento (cartão ou Pix) e um resumo matemático que identifica a assinatura.');
    expect(assinatura).toContain('Nunca guardamos número de cartão, código de segurança, validade, dados do Pix, CPF nem endereço de cobrança: esses dados ficam com o serviço de pagamento, pelas regras dele.');
    expect(assinatura).not.toMatch(/loja|por onde/);
    // Anotar por mensagem: a seção 3.8 (opcional; só resumos; nunca o texto, o nome nem o usuário).
    const mensagem = cartao('Anotar por mensagem (opcional)');
    expect(politica).toContain('**Não guardamos o texto das mensagens, o seu nome nem o seu usuário no Telegram.**');
    expect(politica).toContain('De cada mensagem tratada, por 30 dias, guardamos um resumo');
    expect(politica).toContain('Ao desligar, o vínculo é apagado na hora');
    expect(mensagem).toContain('Não guardamos o texto das mensagens, o seu nome nem o seu usuário.');
    expect(mensagem).toContain('por 30 dias');
    expect(mensagem).toContain('Ao desligar, o vínculo é apagado na hora.');
    // A regra vigente do site: nada de preço, "grátis", "14 dias" nem convite a assinar ou cadastrar.
    expect(h).not.toMatch(/R\$\s?\d|gr[áa]tis|14 dias|teste gratuito|assine|cadastre-se|por m[êe]s/i);
    // Dados técnicos (D-138, Política da Versão 2, seção 3.5): o registro de acesso do Marco Civil, numa frase só, com o que guarda, de
    // quanto em quanto tempo, para quê e por quanto tempo, também depois da exclusão.
    const tecnicos = cartao('Dados técnicos');
    expect(tecnicos).toContain('Quando você exclui a conta, o rastro técnico dela é apagado junto.');
    expect(tecnicos).toContain(
      'Como manda o Marco Civil da Internet, quando você abre o app, no máximo uma vez por hora em cada endereço IP, registramos o identificador da conta, o endereço IP e a data e a hora, só para cumprir a lei e atender ordem judicial; esse registro fica guardado por 6 meses, mesmo se você excluir a conta antes, e depois é apagado, salvo se uma autoridade pedir que ele seja guardado por mais tempo.',
    );
    expect(guardamos.match(/<article class="cartao">/g)).toHaveLength(8);
  });

  // Desde 25/11/2026 (D-125), a grade de atalhos (Aprender, Agenda, Calculadoras, Novidades, Ajuda e Segurança) saiu da página inicial; os
  // mesmos destinos estão no menu e no rodapé. Desde 26/11/2026 (D-128), nenhuma frase pequena acima do título (o estilo dela saiu).
  it('a página inicial não tem frase pequena acima do título nem a linha "App de finanças...", e os atalhos de antes ficam no menu e no rodapé', () => {
    const h = html('index.html');
    expect(h).not.toContain('<p class="sobretitulo">App de finanças pessoais e da família</p>');
    expect(h).not.toContain('<h2 id="mais">');
    expect(html('estilo.css')).not.toContain('.assinatura-marca');
    for (const p of ['index.html', 'comece.html', 'sobre.html']) expect(html(p), p).not.toContain('assinatura-marca');
    const menu = /<ul class="menu-lista">[\s\S]*?<\/ul>/.exec(h)![0];
    const rodape = /<footer class="rodape">[\s\S]*?<\/footer>/.exec(h)![0];
    for (const alvo of ['aprender/', 'calculadoras/', 'ajuda/']) expect(menu, alvo).toContain(`href="${alvo}"`);
    // D-129: Segurança saiu do menu (o site lançado tem "Entrar" ao lado de "Assine aqui"); continua no rodapé e na faixa de confiança.
    expect(menu).not.toContain('href="seguranca"');
    for (const alvo of ['aprender/agenda', 'novidades/', 'indicadores/', 'mei', 'planos', 'web', 'seguranca']) expect(rodape, alvo).toContain(`href="${alvo}"`);
    expect(menu).toContain('<li><a href="web">Na web</a></li>');
  });

  it('títulos e descrições: O app e Sobre têm assunto no título, e as descrições mais longas foram encurtadas sem perder a mensagem', () => {
    // Desde 25/11/2026 (D-125), títulos com os termos que as pessoas buscam (controle de gastos, app para MEI, planos e preços).
    expect(tituloDe('app/index.html')).toBe('O app por dentro: contas, cartões e controle de gastos · Clarevo');
    expect(tituloDe('sobre.html')).toBe('Sobre o Clarevo: por que existimos e como a empresa funciona');
    expect(tituloDe('index.html')).toBe('Clarevo: controle de gastos, contas e cartões do mês');
    expect(tituloDe('planos.html')).toBe('Planos e preços: Individual e Família · Clarevo');
    expect(tituloDe('mei.html')).toBe('App para MEI e quem trabalha por conta · Clarevo');
    expect(tituloDe('comece.html')).toBe('Comece aqui: como começar a usar o Clarevo · Clarevo');
    expect(tituloDe('web.html')).toBe('Use o Clarevo no navegador: controle de gastos na web · Clarevo');
    expect(descricaoDe('index.html')).toBe('Controle de gastos sem planilha: contas, cartões e gastos do mês num app, com o pessoal, a família e o negócio separados. Você decide o que entra.');
    expect(descricaoDe('empresas/index.html')).toBe('Bem-estar financeiro também faz parte do cuidado com sua equipe. O Clarevo entra no programa de bem-estar, e a empresa nunca vê as finanças das pessoas.');
    expect(descricaoDe('comece.html')).toMatch(/^Como começar no Clarevo: crie a conta, use no navegador ou no celular/);
    // Um resumo de post maior que 160 caracteres é cortado no fim de uma palavra, com reticências; o resumo inteiro continua na página.
    const conheca = 'novidades/2026-10-23-conheca-a-clarevo.html';
    expect(descricaoDe(conheca).length).toBeLessThanOrEqual(160);
    expect(descricaoDe(conheca)).toMatch(/\S\.\.\.$/);
    expect(html(conheca)).toContain('<p class="lead">O Clarevo é uma solução de bem-estar financeiro, apoiada por um aplicativo de finanças pessoais e da família. Veja o que ele faz, o que não faz e onde já dá para usar.</p>');
    // Nenhum título de página se repete.
    const titulos = [...gerado.arquivos.keys()].filter((k) => k.endsWith('.html')).map(tituloDe);
    expect(titulos.filter((t, i) => titulos.indexOf(t) !== i)).toEqual([]);
  });

  it('acabamento: rodapé em duas colunas no celular, área de toque dos links soltos, letras de 14 px e guarda longa das fontes, das capturas e da marca', () => {
    const css = html('estilo.css');
    // O rodapé começa em duas colunas (celular) e volta à grade automática a partir de 48rem.
    expect(css).toContain('.rodape-grade{display:grid;gap:1.5rem 1.25rem;grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:1.5rem}');
    expect(css).toMatch(/@media \(min-width:48rem\)\{\s*\.rodape-grade\{[^}]*grid-template-columns:repeat\(auto-fit,/);
    // Migalhas, "Voltar para..." e "Fonte N": 44 px de área de toque sem mudar a altura da linha.
    expect(css).toContain('.migalha a,.voltar a,.fatos li a{display:inline-block;padding:.65rem .3rem;margin:-.65rem -.3rem}');
    expect(html('aprender/decimo-terceiro.html')).toContain('<p class="voltar"><a href="./">Voltar para Aprender</a></p>');
    expect(html(POST_DE_NOVEMBRO)).toContain('<p class="voltar"><a href="./">Voltar para Novidades</a></p>');
    // 14 px (era 13 px) nas linhas de apoio dos cartões e nas etiquetas.
    expect(/\.tema-meta\{[^}]*\}/.exec(css)?.[0]).toContain('font-size:.875rem');
    expect(/\.etiqueta\{[^}]*\}/.exec(css)?.[0]).toContain('font-size:.875rem');
    expect(css).not.toContain('font-size:.8125rem');
    // _headers: o bloco de segurança continua igual, e as fontes, as capturas e a marca ganham guarda longa no navegador.
    const h = html('_headers');
    expect(h).toContain('/*\n  Content-Security-Policy: default-src \'none\';');
    expect(h).toContain('/fontes/*\n  Cache-Control: public, max-age=31536000, immutable\n');
    expect(h).toContain('/imagens/*\n  Cache-Control: public, max-age=31536000, immutable\n');
    expect(h).toContain('/marca/*\n  Cache-Control: public, max-age=2592000\n');
    // O worker continua levando só os cabeçalhos do bloco /* (a guarda longa é dos arquivos estáticos).
    expect(html('_worker.js')).not.toContain('max-age=2592000');
    const { servir } = require(join(ROOT, 'scripts', 'site', 'servir.js')) as { servir: unknown };
    expect(typeof servir).toBe('function');
    const { lerCabecalhosPorCaminho } = require(join(ROOT, 'scripts', 'site', 'servir.js')) as { lerCabecalhosPorCaminho: (pasta: string) => (caminho: string) => Record<string, string> };
    const doCaminho = lerCabecalhosPorCaminho(SITE);
    expect(doCaminho('/fontes/Manrope_500Medium.ttf')).toEqual({ 'Cache-Control': 'public, max-age=31536000, immutable' });
    expect(doCaminho('/imagens/resumo.1a2b3c4d5e.png')).toEqual({ 'Cache-Control': 'public, max-age=31536000, immutable' });
    expect(doCaminho('/marca/clarevo-simbolo.svg')).toEqual({ 'Cache-Control': 'public, max-age=2592000' });
    expect(doCaminho('/estilo.css')).toEqual({});
    expect(doCaminho('/index.html')).toEqual({});
  });

  it('o sitemap traz <lastmod> só onde o conteúdo tem data própria (posts e temas de Aprender), e gerar de novo dá o mesmo arquivo', () => {
    const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    const sitemap = texto(g.arquivos.get('sitemap.xml'));
    expect(problemasDeXml(sitemap)).toEqual([]);
    expect(sitemap).toContain('<url><loc>https://exemplo.test/novidades/2026-11-12-o-que-chegou-ao-app-em-novembro</loc><lastmod>2026-11-12</lastmod></url>');
    expect(sitemap).toContain('<url><loc>https://exemplo.test/novidades/2026-10-23-conheca-a-clarevo</loc><lastmod>2026-10-23</lastmod></url>');
    for (const novo of POSTS_DE_27_DE_NOVEMBRO) expect(sitemap, novo).toContain(`<url><loc>https://exemplo.test/${novo.replace(/\.html$/, '')}</loc><lastmod>2026-11-27</lastmod></url>`);
    expect(sitemap).toContain('<url><loc>https://exemplo.test/novidades/</loc><lastmod>2026-11-27</lastmod></url>');
    for (const t of TEMAS_DO_SITE) expect(sitemap, t.slug).toContain(`<url><loc>https://exemplo.test/aprender/${t.slug}</loc><lastmod>${t.reviewedOn}</lastmod></url>`);
    const maisRecente = TEMAS_DO_SITE.map((t) => t.reviewedOn).sort().pop();
    expect(sitemap).toContain(`<url><loc>https://exemplo.test/aprender/</loc><lastmod>${maisRecente}</lastmod></url>`);
    // As páginas sem data própria ficam sem <lastmod> (nunca a data da geração).
    for (const semData of ['/', '/app/', '/empresas/', '/seguranca', '/calculadoras/', '/ajuda/', '/sobre']) expect(sitemap, semData).toContain(`<url><loc>https://exemplo.test${semData}</loc></url>`);
    // Com os textos jurídicos fechados (D-138) e todos os dados preenchidos, Termos, Política, Excluir conta e Versões entram no sitemap,
    // sem data própria. Com um marcador pendente (aqui, a data de vigência), ficam fora do sitemap e com noindex (D-131).
    const juridicas = ['/privacidade', '/termos', '/excluir-conta', '/versoes'];
    for (const p of juridicas) expect(sitemap, p).toContain(`<url><loc>https://exemplo.test${p}</loc></url>`);
    const semVigencia = gerarSite({ dados: { ...PREENCHIDOS, 'DATA DE VIGÊNCIA': '' }, referencia: REFERENCIA_DOS_POSTS });
    const sitemapSemVigencia = texto(semVigencia.arquivos.get('sitemap.xml'));
    for (const p of juridicas) {
      expect(sitemapSemVigencia, p).not.toContain(`<loc>https://exemplo.test${p}</loc>`);
      expect(texto(semVigencia.arquivos.get(`${p.slice(1)}.html`)), p).toContain('<meta name="robots" content="noindex');
    }
    expect(sitemapSemVigencia).toContain('<url><loc>https://exemplo.test/sobre</loc></url>');
    // Nenhum <lastmod> depois do conteúdo mais novo: o post mais novo ou o tema revisado por último (os de investimentos, D-093, são
    // de 13/11/2026, um dia depois do post de novembro; a data de revisão de um tema nunca passa de hoje, R6).
    // As explicações de mercado (D-106) têm a data de revisão delas (17/11/2026).
    expect(sitemap).toContain(`<url><loc>https://exemplo.test/indicadores/como-ler-o-ipca</loc><lastmod>${INDICADORES_REVIEWED_ON}</lastmod></url>`);
    const conteudoMaisNovo = [REFERENCIA_DOS_POSTS, maisRecente!, INDICADORES_REVIEWED_ON].sort().pop()!;
    for (const m of sitemap.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) {
      expect(conteudo.dataExiste(m[1]!), m[1]).toBe(true);
      expect(m[1]! <= conteudoMaisNovo, `lastmod no futuro: ${m[1]}`).toBe(true);
    }
    // Estável: outra geração, com a data de hoje como referência, dá o mesmo sitemap.
    expect(texto(gerarSite({ dados: PREENCHIDOS, referencia: '2030-01-01' }).arquivos.get('sitemap.xml'))).toBe(sitemap);
    expect(texto(gerador.gerarSite({ dados: PREENCHIDOS }).arquivos.get('sitemap.xml'))).toBe(sitemap);
    // Três gerações do site inteiro: com a máquina ocupada passam dos 5 segundos padrão.
  }, 60_000);

  it('análise geral de 26/11/2026 (D-129): o Telegram na Família, a linguagem de quem visita, "No celular" sem "em breve" repetido e o rodapé com a marca', () => {
    // O Telegram anota no Pessoal ou na Família em que a pessoa anota (o código de ligar escolhe o espaço) e, desde 27/11/2026, no negócio, com a palavra "negócio" no começo da mensagem.
    const familia = html('planos/familia.html');
    // Desde 27/11/2026, também no negócio, com a palavra "negócio" no começo da mensagem (a frente do app desta rodada).
    expect(familia).toContain('<p class="recurso-onde">No seu Pessoal ou na Família em que você anota e, com a palavra negócio no começo da mensagem, no seu negócio.</p>');
    expect(familia).not.toContain('Só no seu Pessoal.</p>');
    // Nada de jargão interno nem de texto sobre a própria página.
    const proibidos: [string, string][] = [
      ['index.html', 'Uma promessa para três jeitos'],
      ['index.html', 'Ver Para empresas'],
      ['mei.html', 'numa cor só'],
      ['app/index.html', 'numa cor só'],
      ['app/index.html', 'Veja Para empresas'],
      ['comece.html', 'card Primeiros passos'],
      ['app/index.html', 'A explicação de abertura'],
      ['planos.html', 'A página de cada plano mostra'],
      ['planos/individual.html', 'Veja Para empresas'],
    ];
    for (const [pagina, trecho] of proibidos) expect(html(pagina), `${pagina}: ${trecho}`).not.toContain(trecho);
    // D-143: a frase que repetia os títulos das três portas saiu ("Para a vida pessoal e da família, para quem trabalha por conta...").
    expect(html('index.html')).not.toContain('Para a vida pessoal e da família');
    expect(html('index.html')).toContain('<a href="empresas/">Ver o Clarevo para empresas</a>');
    expect(html('comece.html')).toContain('Numa conta nova, o Resumo mostra os primeiros passos, com um atalho para cada um.');
    // O app, antes do lançamento: "No celular", sem "em breve" (D-136: saíram a etiqueta e a linha das lojas da capa, que prometiam a App
    // Store e o Google Play).
    const app = html('app/index.html');
    expect(app).toContain('<h3>No celular</h3>');
    expect(app).not.toContain('No celular, em breve');
    expect(app.match(/em breve/gi)).toBeNull();
    // O site e a primeira captura das lojas dizem o mesmo: "o que ainda vence".
    for (const pagina of ['index.html', 'comece.html', 'planos/individual.html']) expect(html(pagina), pagina).not.toContain('ainda vai vencer');
    // O rodapé: a marca e a empresa dona dela, com o CNPJ (o endereço continua em Sobre e em Suporte).
    expect(html('index.html')).toMatch(/<div class="rodape-linha"><p>Clarevo é a marca de .+?, CNPJ .+?\.<\/p>/);
  });
});

describe('site público: Aprender (o catálogo do app, uma fonte de verdade)', () => {
  const gerado = gerarSite();
  const h = (nome: string) => texto(gerado.arquivos.get(nome));

  it('o site tem 30 ou mais temas, só publicados e não legados, das seções organizar, juros e tempo', () => {
    expect(TEMAS_DO_SITE.length).toBeGreaterThanOrEqual(30);
    const paginas = [...gerado.arquivos.keys()].filter((k) => /^aprender\/[^/]+\.html$/.test(k) && !['aprender/index.html', 'aprender/agenda.html'].includes(k));
    expect(paginas.sort()).toEqual(TEMAS_DO_SITE.map((t) => `aprender/${t.slug}.html`).sort());
    // Nada de rascunho, de "usar" nem de "dúvidas" (esses vão para a Ajuda).
    expect(gerado.arquivos.has('aprender/apagar-dados.html')).toBe(false);
    expect(gerado.arquivos.has('aprender/diferenca.html')).toBe(false);
    expect(gerado.arquivos.has('aprender/quem-ve-meus-dados.html')).toBe(false);
  });

  for (const t of TEMAS_DO_SITE) {
    it(`tema ${t.slug}: a página tem o texto do catálogo, o exemplo, as hipóteses, os fatos, as fontes, a data de revisão e os temas relacionados`, () => {
      const pagina = h(`aprender/${t.slug}.html`);
      expect(pagina).toContain(`<h1>${esc(t.title)}</h1>`);
      if (t.subtitle) expect(pagina).toContain(esc(t.subtitle));
      expect(pagina).toContain(esc(t.short));
      for (const p of t.paragraphs) expect(pagina).toContain(`<p>${esc(p)}</p>`);
      if (t.example) expect(pagina).toContain(esc(t.example));
      if (t.hypotheses) expect(pagina).toContain(esc(t.hypotheses));
      if (t.calculation) {
        for (const linha of t.calculation.split(' · ')) expect(pagina).toContain(`<li>${esc(linha.trim())}</li>`);
      }
      for (const f of t.facts) expect(pagina).toContain(`${esc(f.text)} <a href="#fonte-${f.source + 1}">Fonte ${f.source + 1}</a>`);
      // A data de revisão e todas as fontes (o texto da linha, o endereço e a data de consulta).
      expect(pagina).toContain(`Revisado em ${formatDateBR(t.reviewedOn)}.`);
      expect(t.sources.length).toBeGreaterThan(0);
      t.sources.forEach((s, i) => {
        expect(pagina, `fonte ${i + 1}`).toContain(`id="fonte-${i + 1}"`);
        if (s.kind === 'clarevo') {
          // As referências internas do projeto ("Clarevo: D-011") não aparecem no site público: só "Regra do próprio Clarevo".
          expect(pagina).toContain(`id="fonte-${i + 1}">Regra do próprio Clarevo<`);
          expect(pagina).not.toContain(esc(LEARN_UI_TEXT.sourceLine(s)));
          for (const ref of s.refs) expect(pagina, `código ${ref}`).not.toContain(ref);
        } else expect(pagina).toContain(esc(LEARN_UI_TEXT.sourceLine(s)));
        if (s.kind === 'oficial' || s.kind === 'mercado') {
          expect(pagina).toContain(`href="${esc(s.url)}" rel="noopener noreferrer"`);
          if (s.consultedOn) expect(pagina).toContain(`Consultada em ${formatDateBR(s.consultedOn)}`);
        }
      });
      if (t.reviewEveryMonths) expect(pagina).toContain(`Revisamos este tema a cada ${t.reviewEveryMonths} meses.`);
      expect(pagina).toContain(esc(LEARN_UI_TEXT.disclaimer));
      for (const r of relatedTopics(t.slug).filter((x) => !x.legacy && TEMAS_DO_SITE.includes(x))) expect(pagina).toContain(`href="${r.slug}"`);
      // Dados estruturados do artigo.
      const ld = /<script type="application\/ld\+json">([^<]*)<\/script>/.exec(pagina)![1]!;
      expect(JSON.parse(ld)).toMatchObject({ '@type': 'Article', headline: t.title, dateModified: t.reviewedOn });
    });
  }

  it('o índice lista cada tema uma vez, nas seções do app e na ordem do catálogo', () => {
    const indice = h('aprender/index.html');
    expect(indice).toContain('<h1>Aprender</h1>');
    let ultimo = -1;
    for (const id of ['organizar', 'juros', 'tempo']) {
      const secao = LEARN_SECTIONS.find((s) => s.id === id)!;
      const pos = indice.indexOf(`<h2 id="${id}">${esc(secao.title)}</h2>`);
      expect(pos, id).toBeGreaterThan(ultimo);
      ultimo = pos;
    }
    for (const t of TEMAS_DO_SITE) expect(indice.split(`href="${t.slug}"`).length - 1, t.slug).toBe(1);
    expect(indice).toContain('href="agenda"');
  });

  it('a Agenda financeira vem do calendário de época do catálogo: os doze meses, cada tema com link, data de revisão e fontes oficiais', () => {
    const agenda = h('aprender/agenda.html');
    expect(agenda).toContain('<h1>Agenda financeira</h1>');
    const nomes = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    SEASONAL_CALENDAR.forEach((m) => {
      expect(agenda).toContain(`<h2 id="mes-${m.month}">${nomes[m.month - 1]}</h2>`);
      const secao = agenda.slice(agenda.indexOf(`<h2 id="mes-${m.month}">`)).split('</section>')[0]!;
      if (m.slugs.length === 0) expect(secao).toContain('Sem tema de época neste mês');
      for (const slug of m.slugs) {
        const t = TEMAS_DO_SITE.find((x) => x.slug === slug)!;
        expect(secao, `${nomes[m.month - 1]}: ${slug}`).toContain(`href="${slug}"`);
        expect(secao).toContain(esc(t.short));
        expect(secao).toContain(`Revisado em ${formatDateBR(t.reviewedOn)}`);
        expect(secao).toContain('Fontes oficiais:');
      }
    });
    expect(agenda).toContain('deve ser conferido na fonte oficial do ano');
  });
});

describe('site público: Ajuda, busca e perguntas do suporte', () => {
  const gerado = gerarSite();
  const h = (nome: string) => texto(gerado.arquivos.get(nome));
  const temas = TEMAS_DA_AJUDA.map((t) => `ajuda/${t}.html`);
  const perguntasNasPaginas = temas.flatMap((nome) => [...h(nome).matchAll(/<article class="pergunta" id="([^"]+)"><h3>([^<]+)<\/h3>/g)].map((m) => ({ nome, id: m[1]!, pergunta: m[2]! })));
  const indice = JSON.parse(h('ajuda/indice.json')) as { i: string; t: string; a: string; u: string; k: string; x: string }[];

  it('a Ajuda tem os oito temas (os sete pedidos e o Espaço Negócio, D-113), com a lista completa visível sem JavaScript', () => {
    const index = h('ajuda/index.html');
    expect(index).toContain('<h1>Ajuda</h1>');
    for (const titulo of ['Começar', 'Anotar e organizar', 'Contas e cartões', 'Família', 'Espaço Negócio', 'Benefício da empresa', 'Privacidade e segurança', 'Conta e acesso']) expect(index, titulo).toContain(titulo);
    for (const nome of temas) {
      const pagina = h(nome);
      expect(pagina).toContain('<article class="pergunta"');
      // A busca começa escondida (sem JavaScript seria um campo morto); a lista completa nunca é escondida pela página.
      expect(pagina).toMatch(/<div class="busca" role="search" data-busca data-indice="indice\.json" hidden>/);
      expect(pagina).toContain('<div data-some-na-busca>\n');
      expect(pagina).not.toMatch(/data-some-na-busca[^>]*hidden/);
      expect(pagina).toContain('<script src="busca.js" defer></script>');
      const faq = JSON.parse(/<script type="application\/ld\+json">([^<]*)<\/script>/.exec(pagina)![1]!);
      expect(faq['@type']).toBe('FAQPage');
      expect(faq.mainEntity.length).toBe(pagina.match(/<article class="pergunta"/g)!.length);
      expect(faq.mainEntity[0]).toMatchObject({ '@type': 'Question', acceptedAnswer: { '@type': 'Answer' } });
    }
  });

  it('toda função do guia de uso do app e todo tema de "usar" e "dúvidas" do catálogo tem resposta na Ajuda; o rascunho fica de fora', () => {
    const ids = new Set(perguntasNasPaginas.map((p) => p.id));
    for (const e of GUIDE_ENTRIES) expect(ids.has(`guia-${e.id}`), `guia ${e.id}`).toBe(true);
    for (const t of publishedTopics().filter((x) => x.section === 'usar' || x.section === 'duvidas')) expect(ids.has(`tema-${t.slug}`), `tema ${t.slug}`).toBe(true);
    expect(ids.has('tema-apagar-dados')).toBe(false);
    expect(ids.size).toBe(perguntasNasPaginas.length);
    for (const p of conteudo.lerPerguntas(join(ROOT, 'site-src', 'ajuda', 'perguntas.md'))) {
      expect(ids.has(`p-${p.id}`), `suporte ${p.id}`).toBe(true);
      expect(perguntasNasPaginas.find((x) => x.id === `p-${p.id}`)!.nome).toBe(`ajuda/${p.tema}.html`);
    }
    // O texto do guia é o do app: o "para que serve" e os passos.
    const cartoes = GUIDE_ENTRIES.find((e) => e.id === 'cartoes')!;
    expect(h('ajuda/contas.html')).toContain(esc(cartoes.purpose));
    for (const passo of cartoes.steps) expect(h('ajuda/contas.html')).toContain(`<li>${esc(passo)}</li>`);
  });

  it('as respostas que vêm do catálogo trazem o que o app mostra: "Ver a conta", as hipóteses (também sem exemplo), os números citados e a fonte, sem códigos internos', () => {
    const tema = (slug: string) => publishedTopics().find((t) => t.slug === slug)!;
    const resposta = (arquivo: string, slug: string) => {
      const pagina = h(`ajuda/${arquivo}.html`);
      const inicio = pagina.indexOf(`<article class="pergunta" id="tema-${slug}">`);
      expect(inicio, `${arquivo}: tema-${slug}`).toBeGreaterThan(-1);
      return pagina.slice(inicio, pagina.indexOf('</article>', inicio));
    };
    for (const [arquivo, slug] of [['comecar', 'diferenca'], ['contas', 'estimativa'], ['contas', 'parcelamentos']] as const) {
      const t = tema(slug);
      expect(t.calculation, `${slug} tem "Ver a conta" no catálogo`).toBeTruthy();
      const r = resposta(arquivo, slug);
      expect(r).toContain(`<summary>${LEARN_UI_TEXT.showCalculation}</summary>`);
      for (const linha of t.calculation!.split(' · ')) expect(r, `${slug}: ${linha}`).toContain(`<li>${esc(linha.trim())}</li>`);
      expect(r).toContain(esc(t.example!));
      expect(r).toContain(esc(t.hypotheses!));
    }
    // "Mês sem registro" não tem exemplo, mas o app mostra as hipóteses e o número citado ("R$ 0,00"), e a Ajuda também.
    const sem = tema('sem-registro');
    expect(sem.example).toBeNull();
    const rSem = resposta('organizar', 'sem-registro');
    expect(rSem).toContain(esc(sem.hypotheses!));
    for (const f of sem.facts) expect(rSem).toContain(`<strong>Números e regras citados:</strong> ${esc(f.text)}`);
    // A fonte do tipo `clarevo` aparece como "Regra do próprio Clarevo", igual em todas as respostas que vêm do catálogo.
    for (const t of publishedTopics().filter((x) => (x.section === 'usar' || x.section === 'duvidas') && !x.legacy)) {
      const arquivo = TEMAS_DA_AJUDA.find((a) => new RegExp(`id="tema-${t.slug}"`).test(h(`ajuda/${a}.html`)))!;
      const r = resposta(arquivo, t.slug);
      expect(r, t.slug).toContain(`Revisado em ${formatDateBR(t.reviewedOn)}. Fonte: Regra do próprio Clarevo.`);
      for (const s of t.sources) if (s.kind === 'clarevo') for (const ref of s.refs) expect(r, `${t.slug}: ${ref}`).not.toContain(ref);
    }
    expect(JSON.stringify(indice)).not.toMatch(/\bD-\d{3}\b/);
    // A busca acha o passo a passo da conta e as hipóteses pelo texto.
    expect(indice.find((i) => i.i === 'tema-diferenca')!.x).toContain('Ver a conta');
  });

  it('a Ajuda não fala em plano gratuito: depois dos 30 dias de acesso pleno, vale o acesso da própria pessoa (assinatura paga, D-083)', () => {
    const b = h('ajuda/beneficio.html');
    expect(b).toContain('o acesso pleno continua por 30 dias. Depois desses 30 dias, vale o acesso da própria pessoa: com assinatura, tudo continua; sem assinatura, a conta fica só para ver e exportar. Nada é apagado.');
    expect(b).not.toMatch(/plano gratuito/i);
    expect(b).toContain('Também não vê quando você abre o app nem o que você anota.');
    expect(b).toContain('as datas (como a do aceite do convite e a do encerramento)');
    expect(b).not.toContain('Os e-mails que ela convidou, a situação de cada convite ou licença (convite enviado, convite cancelado, ativa ou encerrada), as datas e as contagens');
    expect(b).not.toContain('o que você faz no app');
    expect(h('ajuda/comecar.html')).toContain('anotado por você ou pelas pessoas da sua Família, ou importado de um arquivo');
  });

  it('o índice da busca (JSON) tem todas as perguntas, com título, tema, endereço e texto, e cada endereço existe', () => {
    expect(indice.length).toBe(perguntasNasPaginas.length);
    for (const p of perguntasNasPaginas) {
      const item = indice.find((x) => x.i === p.id);
      expect(item, p.id).toBeDefined();
      expect(item!.t).toBe(p.pergunta.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
      expect(item!.u).toBe(`${p.nome.replace('ajuda/', '').replace(/\.html$/, '')}#${p.id}`);
      expect(item!.x.length).toBeGreaterThan(20);
      expect(item!.a.length).toBeGreaterThan(3);
    }
    for (const item of indice) {
      const [pagina, ancora] = item.u.split('#');
      expect(h(`ajuda/${pagina}.html`), item.u).toContain(`id="${ancora}"`);
    }
    // Termos que a pessoa procura achariam resposta: senha, fatura, Família, empresa, exportar.
    const acha = (t: string) => indice.filter((i) => `${i.t} ${i.k} ${i.x}`.toLowerCase().includes(t)).length;
    for (const termo of ['senha', 'fatura', 'família', 'empresa', 'exportar', 'lembrete']) expect(acha(termo), termo).toBeGreaterThan(0);
  });

  it('o script da busca é do próprio site, só lê o índice local e não envia o que a pessoa digita', () => {
    const js = h('ajuda/busca.js');
    expect(js).toContain('fetch(caixa.getAttribute(\'data-indice\'))');
    expect(js).not.toMatch(/https?:|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|eval\(|innerHTML/);
    expect(js.length).toBeLessThan(5000);
    expect(js).toContain('textContent');
  });

  it('a busca funciona no navegador: acha por palavra sem acento, mostra o resultado com link e devolve a lista inteira ao limpar', async () => {
    // O script roda como no navegador, com um DOM mínimo e o índice real.
    class No {
      children: No[] = [];
      hidden = false;
      href = '';
      value = '';
      listeners: Record<string, () => void> = {};
      private t = '';
      get textContent() {
        return this.t;
      }
      set textContent(v: string) {
        this.t = v;
        this.children = [];
      }
      appendChild(c: No) {
        this.children.push(c);
        return c;
      }
      addEventListener(e: string, f: () => void) {
        this.listeners[e] = f;
      }
    }
    const campo = new No();
    const estado = new No();
    const lista = new No();
    const caixa = Object.assign(new No(), {
      hidden: true,
      getAttribute: () => 'indice.json',
      querySelector: (s: string) => (s === 'input' ? campo : s === '.busca-estado' ? estado : lista),
    });
    const escondido = new No();
    const doc = { querySelector: () => caixa, querySelectorAll: () => [escondido], createElement: () => new No() };
    const consultas: string[] = [];
    const fetchFalso = (url: string) => {
      consultas.push(url);
      return Promise.resolve({ ok: true, json: () => Promise.resolve(indice) });
    };
    new Function('document', 'window', 'fetch', h('ajuda/busca.js'))(doc, { fetch: fetchFalso }, fetchFalso);
    await new Promise((r) => setTimeout(r, 0));
    expect(consultas).toEqual(['indice.json']);
    expect(caixa.hidden).toBe(false);
    campo.value = 'SENHA';
    campo.listeners.input!();
    expect(escondido.hidden).toBe(true);
    expect(estado.textContent).toMatch(/respostas? para "SENHA"/);
    expect(lista.children.length).toBeGreaterThan(0);
    expect(lista.children[0]!.children[0]!.href).toMatch(/^[a-z]+#/);
    campo.value = 'familía';
    campo.listeners.input!();
    expect(lista.children.length).toBeGreaterThan(0);
    campo.value = 'xyzxyzxyz';
    campo.listeners.input!();
    expect(estado.textContent).toContain('Nenhuma resposta');
    expect(lista.children.length).toBe(0);
    campo.value = '';
    campo.listeners.input!();
    expect(escondido.hidden).toBe(false);
    expect(estado.textContent).toBe('');
  });
});

describe('site público: Novidades, feed e dados estruturados', () => {
  const gerado = gerarSite();
  const h = (nome: string) => texto(gerado.arquivos.get(nome));

  it('os três posts iniciais têm data 23/10/2026, autoria "Equipe Clarevo", resumo, fontes e dados estruturados de artigo', () => {
    expect(gerado.posts.map((p) => p.arquivo).sort()).toEqual([...POSTS].sort());
    for (const nome of POSTS_INICIAIS) {
      const pagina = h(nome);
      expect(pagina, nome).toContain('<time datetime="2026-10-23">23 de outubro de 2026</time> · Equipe Clarevo');
      // D-115: as fontes em grupos ("No Clarevo" e "Fontes oficiais"), sem numeração e sem lista dentro de lista.
      const fontes = /<h2 id="fontes">Fontes<\/h2>([\s\S]*?)<p class="revisao">/.exec(pagina)?.[1] ?? '';
      expect((fontes.match(/<li/g) ?? []).length, `${nome}: fontes`).toBeGreaterThanOrEqual(2);
      expect(fontes, nome).not.toMatch(/<ol\b|<li>(?:(?!<\/li>)[\s\S])*<(ul|ol)\b/);
      expect(fontes, nome).toMatch(/^\n<h3 id="fontes-clarevo">No Clarevo<\/h3>\n<ul class="fontes-lista">/);
      const ld = JSON.parse(/<script type="application\/ld\+json">([^<]*)<\/script>/.exec(pagina)![1]!);
      expect(ld).toMatchObject({ '@type': 'Article', datePublished: '2026-10-23', author: { name: 'Equipe Clarevo' } });
      expect(ld.headline.length).toBeGreaterThan(10);
      expect(pagina, nome).toContain('corrigimos neste mesmo texto');
    }
  });

  it('"Conheça o Clarevo" só afirma o que o produto faz e manda para as páginas do site como fonte', () => {
    const p = h(POSTS[0]!);
    expect(p).toContain('<h1>Conheça o Clarevo</h1>');
    expect(p).toContain('O Clarevo não é banco');
    expect(p).toContain('tudo o que aparece no app foi anotado ou importado por você ou pelas pessoas da sua Família');
    expect(p).toContain('href="../app/"');
    expect(p).toContain('href="../seguranca"');
    expect(p).toContain('href="../empresas/"');
    expect(p).not.toMatch(/R\$\s?\d|gr[áa]tis|milh[õo]es|melhor/i);
  });

  it('"O que chegou ao app em novembro" conta a aba Investir, as melhorias das metas, a fatura em Multa e juros e as cinco abas, sem preço, sem "grátis" e sem convite a cadastrar', () => {
    const p = h(POST_DE_NOVEMBRO);
    expect(p).toContain('<h1>O que chegou ao app em novembro</h1>');
    expect(p).toContain('<time datetime="2026-11-12">12 de novembro de 2026</time> · Equipe Clarevo');
    const ld = JSON.parse(/<script type="application\/ld\+json">([^<]*)<\/script>/.exec(p)![1]!);
    expect(ld).toMatchObject({ '@type': 'Article', datePublished: '2026-11-12', author: { name: 'Equipe Clarevo' } });
    for (const secao of ['A aba Investir', 'Metas com atalhos de prazo, ritmo e marcos', 'Multa e juros, agora com a fatura do cartão', 'Cinco abas']) expect(p, secao).toContain(`>${secao}</h2>`);
    // Investir: o que o guia do app diz, sem recomendar investimento.
    expect(p).toContain('A rentabilidade dos meses fechados aparece ao lado do CDI e do IPCA do mesmo período, com dados públicos do Banco Central.');
    expect(p).toContain('Não é recomendação de investimento');
    expect(p).toContain('Os investimentos ficam só no seu Pessoal');
    // Metas: os nomes e os números do app.
    expect(p).toContain('6 meses, 1 ano, 2 anos ou 5 anos');
    expect(p).toContain('Ao passar de 25%, 50% e 75% da meta');
    // Multa e juros: os dois modos, com o texto e as fontes do tema do catálogo (sem copiar à mão) e o link da calculadora.
    expect(p).toContain('Em &quot;Fatura do cartão&quot;, ela soma os juros do rotativo, os juros de mora, a multa e o IOF estimado');
    const tema = publishedTopics().find((t) => t.slug === 'rotativo-cartao')!;
    expect(p).toContain(`<p>${esc(tema.short)}</p>`);
    expect(p).toContain('href="../calculadoras/multa-e-juros"');
    expect(p).toContain('href="../aprender/rotativo-cartao"');
    expect(p).not.toMatch(/\{\{/);
    // As cinco abas, pelo nome.
    expect(p).toContain('cinco abas: Resumo, Movimentos, Metas, Investir e Aprender');
    // Fontes: as páginas do site e as fontes do tema.
    const fontes = /<h3 id="fontes-clarevo">No Clarevo<\/h3>\n<ul class="fontes-lista">([\s\S]*?)<\/ul>/.exec(p)?.[1] ?? '';
    for (const destino of ['../app/', '../ajuda/organizar#guia-investimentos', '../ajuda/organizar#guia-metas', '../calculadoras/multa-e-juros', '../seguranca', '../aprender/rotativo-cartao']) expect(fontes, destino).toContain(`href="${destino}"`);
    // O tema de Aprender com a data de revisão na mesma linha, e as fontes oficiais dele no outro grupo, cada uma com a organização em
    // negrito, o título como link e a data de consulta.
    expect(fontes).toContain(`Aprender: ${esc(tema.title)}</a> <span class="fonte-data">revisado em ${tema.reviewedOn.split('-').reverse().join('/')}</span></li>`);
    const oficiais = /<h3 id="fontes-externas">Fontes oficiais<\/h3>\n<ul class="fontes-lista">([\s\S]*?)<\/ul>/.exec(p)?.[1] ?? '';
    for (const s of tema.sources) {
      if (s.kind !== 'oficial') continue;
      expect(oficiais, s.url).toContain(`<li><strong>${esc(s.publisher)}</strong>: <a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.title)}</a> <span class="fonte-data">consultada em ${s.consultedOn!.split('-').reverse().join('/')}</span></li>`);
    }
    expect(p).toContain('<p class="fontes-nota">Os temas também se apoiam em regras do próprio Clarevo, que dizem como o app funciona e por isso não têm link.</p>');
    // A regra vigente: nada de preço, "grátis", período de teste, data de lançamento, lojas nem convite a cadastrar, baixar ou assinar no
    // texto da matéria. A linha do fim das páginas de conteúdo (`ponteParaOProduto`, que antes do lançamento convida a criar a conta, com a
    // linha do convite) fica de fora: ela tem o próprio teste, em site-estado.test.ts.
    const principal = /<main[\s\S]*<\/main>/.exec(p)![0].replace(/<div class="bloco bloco-ponte">[\s\S]*?<\/div>\n<\/div>/, '');
    expect(principal).not.toContain('class="ponte"');
    expect(principal).not.toMatch(/R\$\s?\d|gr[áa]tis|gratuit|14 dias|teste gr|assin(e|ar|atura)|cadastr|baix(e|ar)|crie (a )?sua conta|comece agora|em breve|App Store|Google Play|milh[õo]es|\bmelhor(es)?\b/i);
    // O resumo cabe no limite dos posts e aparece no índice.
    const post = gerado.posts.find((x) => x.arquivo === POST_DE_NOVEMBRO)!;
    expect(post.data).toBe('2026-11-12');
    expect(h('novidades/index.html').indexOf('href="2026-11-12-o-que-chegou-ao-app-em-novembro"')).toBeLessThan(h('novidades/index.html').indexOf('href="2026-10-23-conheca-a-clarevo"'));
  });

  it('"13º salário" usa o texto e as fontes do tema decimo-terceiro do catálogo, sem copiar à mão', () => {
    const t = TEMAS_DO_SITE.find((x) => x.slug === 'decimo-terceiro')!;
    const p = h(POSTS[1]!);
    expect(p).toContain(`<p>${esc(t.short)}</p>`);
    for (const par of t.paragraphs) expect(p).toContain(`<p>${esc(par)}</p>`);
    expect(p).toContain(`<p>${esc(t.example!)}</p>`);
    expect(p).toContain(`<p>${esc(t.hypotheses!)}</p>`);
    // As fontes dos dois temas, sem repetir endereço, cada uma numa linha com a organização em negrito e o título como link (D-115); as
    // regras do próprio Clarevo viram a nota do fim, sem os códigos internos.
    for (const s of t.sources) {
      if (s.kind === 'clarevo') {
        expect(p).toContain('regras do próprio Clarevo, que dizem como o app funciona');
        expect(p).not.toContain(esc(LEARN_UI_TEXT.sourceLine(s)));
      } else if (s.kind === 'oficial') {
        expect(p).toContain(`<strong>${esc(s.publisher)}</strong>: <a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.title)}</a>`);
        expect(p.split(`href="${esc(s.url)}"`).length - 1, s.url).toBe(1);
      }
    }
    expect(p).not.toMatch(/<ol class="fontes">/);
    expect(p).toContain('href="../aprender/decimo-terceiro"');
    expect(p).not.toMatch(/\{\{/);
    // Nada sobra de diretiva: toda "{{tema:...}}" dos posts existe no catálogo.
    for (const f of readdirSync(join(ROOT, 'site-src', 'novidades'))) {
      for (const m of readFileSync(join(ROOT, 'site-src', 'novidades', f), 'utf8').matchAll(/\{\{tema:([a-z0-9-]+):/g)) expect(publishedTopics().some((x) => x.slug === m[1]), `${f}: ${m[1]}`).toBe(true);
    }
  });

  it('"Como a empresa oferece o Clarevo sem ver suas finanças" bate com a página Para empresas e com o texto jurídico', () => {
    const p = h(POSTS[2]!);
    expect(p).toContain('os e-mails que ela mesma convidou');
    expect(p).toContain('convite enviado, convite cancelado, ativa ou encerrada');
    expect(p).toContain('números somados de finanças');
    expect(p).toContain('o Clarevo não envia e-mail de convite');
    expect(p).toContain('href="../ajuda/beneficio#tema-empresa-ve"');
    expect(p).toContain('O banco de dados nega a leitura a quem administra o benefício, e isso é testado.');
    // O fim do benefício diz só o que o código garante: nada é apagado e 30 dias de acesso pleno. O plano gratuito é [A DEFINIR] e não aparece.
    expect(p).toContain('o acesso pleno continua por 30 dias, contados do encerramento da licença ou do fim do contrato');
    expect(p).toContain('O que vale depois desses 30 dias ainda não está definido.');
    expect(p).not.toMatch(/plano gratuito|leitura do histórico/i);
    expect(p).toContain('a empresa a vê como encerrada, com a data');
    // A empresa vê a data do aceite e a do encerramento, mas não quando a pessoa abre o app nem o que anota.
    expect(p).toContain('a do convite, a de quando a pessoa aceitou e a do encerramento');
    expect(p).toContain('quando a pessoa abre o app e o que ela anota nele: o painel mostra só a data em que ela aceitou o convite e a do encerramento');
    expect(p).not.toContain('quando ou como a pessoa usa o app');
  });

  it('o índice de Novidades lista os posts do mais novo para o mais antigo, com "Como escrevemos"; o feed e o link para ele só existem com domínio', () => {
    const i = h('novidades/index.html');
    expect(i).toContain('<h1>Novidades</h1>');
    for (const nome of POSTS) expect(i).toContain(`href="${nome.replace('novidades/', '').replace(/\.html$/, '')}"`);
    expect(i).toContain('href="como-escrevemos"');
    // Sem domínio (o caso do repositório hoje) não há feed.xml, nem botão, nem <link rel="alternate"> para ele.
    const semDominio = gerarSite({ dados: { ...PREENCHIDOS, DOMÍNIO: '' }, referencia: REFERENCIA_DOS_POSTS });
    expect(semDominio.arquivos.has('novidades/feed.xml')).toBe(false);
    for (const [nome, conteudoDaPagina] of semDominio.arquivos) {
      if (!nome.endsWith('.html')) continue;
      expect(texto(conteudoDaPagina), nome).not.toMatch(/feed\.xml|application\/rss\+xml|Feed RSS/);
    }
    expect(gerador.linksQuebrados(semDominio.arquivos)).toEqual([]);
    // Com domínio, o botão e o link existem e apontam para o feed.
    const comDominio = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    const ic = texto(comDominio.arquivos.get('novidades/index.html'));
    // D-115: o botão "Feed RSS" leva à página que explica o RSS e mostra o endereço; o <link rel="alternate"> continua no XML.
    expect(ic).toContain('href="rss">Feed RSS</a>');
    const rss = texto(comDominio.arquivos.get('novidades/rss.html'));
    expect(rss).toContain('<h1>Acompanhar as Novidades por RSS</h1>');
    expect(rss).toContain('<input id="rss-endereco" type="text" readonly value="https://exemplo.test/novidades/feed.xml"');
    expect(rss).toContain('<button type="button" class="botao botao-principal" data-copiar="rss-endereco" data-estado="rss-estado" hidden>Copiar o endereço</button>');
    // O arquivo do feed como link de texto, dentro da nota (revisão: não um botão em destaque).
    expect(rss).toContain('<a href="feed.xml">abrir o arquivo do feed</a>.</p>');
    expect(rss).not.toMatch(/class="botao[^"]*" href="feed\.xml"/);
    expect(rss).not.toMatch(/xsl|stylesheet[^"]*feed/i);
    expect(semDominio.arquivos.has('novidades/rss.html')).toBe(false);
    expect(ic).toContain('<link rel="alternate" type="application/rss+xml" title="Novidades do Clarevo" href="feed.xml">');
    for (const nome of POSTS) expect(texto(comDominio.arquivos.get(nome)), nome).toContain('<link rel="alternate" type="application/rss+xml" title="Novidades do Clarevo" href="feed.xml">');
  });

  it('o feed RSS (só com domínio) é XML bem formado, com um item por post, data, descrição e endereços completos, nunca relativos', () => {
    const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
    const feed = texto(g.arquivos.get('novidades/feed.xml'));
    expect(problemasDeXml(feed)).toEqual([]);
    expect(feed).toContain('<rss version="2.0"');
    expect((feed.match(/<item>/g) ?? []).length).toBe(POSTS.length);
    expect((feed.match(/<pubDate>Fri, 23 Oct 2026 12:00:00 -0300<\/pubDate>/g) ?? []).length).toBe(3);
    expect((feed.match(/<pubDate>Thu, 12 Nov 2026 12:00:00 -0300<\/pubDate>/g) ?? []).length).toBe(1);
    expect((feed.match(/<pubDate>Fri, 27 Nov 2026 12:00:00 -0300<\/pubDate>/g) ?? []).length).toBe(POSTS_DE_27_DE_NOVEMBRO.length);
    // O post mais novo vem primeiro e dá a data do feed.
    expect(feed.indexOf('2026-11-27-')).toBeLessThan(feed.indexOf('2026-11-12-o-que-chegou-ao-app-em-novembro'));
    expect(feed.indexOf('2026-11-12-o-que-chegou-ao-app-em-novembro')).toBeLessThan(feed.indexOf('2026-10-23-conheca-a-clarevo'));
    expect(feed).toContain('<lastBuildDate>Fri, 27 Nov 2026 12:00:00 -0300</lastBuildDate>');
    for (const p of g.posts) expect(feed).toContain(`<title>${esc(p.titulo)}</title>`);
    for (const m of feed.matchAll(/<(?:link|guid isPermaLink="true")>([^<]*)<\/(?:link|guid)>/g)) expect(m[1], 'endereço do feed').toMatch(/^https:\/\/exemplo\.test\//);
    expect(feed).not.toContain('isPermaLink="false"');
    expect(feed).toContain('<link>https://exemplo.test/novidades/</link>');
    // O verificador de XML do teste pega o que é malformado.
    expect(problemasDeXml('<?xml version="1.0" encoding="UTF-8"?><a><b></a></b>').length).toBeGreaterThan(0);
    expect(problemasDeXml('<?xml version="1.0" encoding="UTF-8"?><a>1 & 2</a>').length).toBeGreaterThan(0);
    expect(problemasDeXml('<a></a>').length).toBeGreaterThan(0);
  });

  it('"Como escrevemos" traz as regras editoriais: fonte, data, revisão, sem recomendar produto, sem publicidade e correções no próprio texto', () => {
    const p = h('novidades/como-escrevemos.html');
    expect(p).toContain('<h1>Como escrevemos</h1>');
    for (const regra of ['Toda informação tem fonte', 'Toda informação tem data', 'a cada 6 ou 12 meses', 'Não recomendamos produto financeiro', 'Não há publicidade', 'Corrigimos no próprio texto', 'Não apagamos o erro em silêncio']) expect(p, regra).toContain(regra);
    expect(p).toContain(dadoDoSite('E-MAIL DE CONTATO'));
  });
});

describe('site público: imagens, tamanho e Open Graph', () => {
  const gerado = gerarSite();

  it('as capturas são de demonstração, com largura adequada, tamanho declarado igual ao do arquivo e peso razoável', () => {
    // D-114: as ilustrações (SVG) ficam em imagens/ também e são conferidas no bloco das Novidades com imagens.
    const imagens = [...gerado.arquivos.keys()].filter((k) => k.startsWith('imagens/') && k.endsWith('.png'));
    expect(imagens.length).toBeGreaterThanOrEqual(12);
    let total = 0;
    for (const nome of imagens) {
      const bytes = gerado.arquivos.get(nome) as Buffer;
      const d = png.dimensoes(bytes);
      expect(d.largura, nome).toBeLessThanOrEqual(960);
      expect(d.largura, nome).toBeGreaterThanOrEqual(480);
      expect(bytes.length, nome).toBeLessThanOrEqual(120 * 1024);
      total += bytes.length;
      // Toda página que usa a imagem declara a mesma largura e altura.
      for (const [pagina, conteudoDaPagina] of gerado.arquivos) {
        if (!pagina.endsWith('.html')) continue;
        for (const m of texto(conteudoDaPagina).matchAll(new RegExp(`<img src="[^"]*${nome.replace('/', '\\/')}"[^>]*>`, 'g'))) {
          expect(m[0], `${pagina}: ${nome}`).toContain(`width="${d.largura}" height="${d.altura}"`);
        }
      }
    }
    // Desde 17/11/2026 (D-114), 2 MB: entraram as telas das Novidades, cada uma no tema claro e no escuro (quem visita baixa só uma das
    // duas), e as capas dos vídeos. Desde 31/12/2026 (D-143), 2,1 MB: entrou a tela da meta com a foto (89 KB, a mais pesada, por causa da
    // foto; dentro dos 120 KB de cada captura), que só a página inicial pede, e só quando "Como funciona" chega perto da tela. O limite
    // deixa cerca de 100 KB de folga: a próxima captura grande volta a pedir uma decisão.
    expect(total, 'peso total das capturas').toBeLessThanOrEqual(2.1 * 1024 * 1024);
    // O site inteiro, sem os vídeos, cabe com folga. Desde 12/11/2026, 5 MB (as capturas originais do kit de imprensa, só para baixar,
    // cresceram com as fotos das metas e as cinco abas); desde 17/11/2026, 6,5 MB, com as telas das Novidades e as capas dos vídeos.
    const tudo = [...gerado.arquivos.entries()].filter(([k]) => !k.startsWith('videos/')).reduce((n, [, c]) => n + Buffer.byteLength(c), 0);
    expect(tudo).toBeLessThanOrEqual(6.5 * 1024 * 1024);
    // Com os vídeos (D-114), até 20 MB, e nenhum arquivo passa de 25 MB, o limite do Cloudflare Pages por arquivo.
    const comVideos = [...gerado.arquivos.values()].reduce((n, c) => n + Buffer.byteLength(c), 0);
    expect(comVideos).toBeLessThanOrEqual(20 * 1024 * 1024);
    for (const [nome, c] of gerado.arquivos) expect(Buffer.byteLength(c), nome).toBeLessThan(25 * 1024 * 1024);
  });

  it('a chave do cache das imagens inclui o resumo do código de png.js e de imagens.js: mudar o método invalida o cache sozinho', () => {
    const imagens = require(join(ROOT, 'scripts', 'site', 'imagens.js')) as {
      RESUMO_DO_CODIGO: string;
      chaveDoCache: (original: Buffer, largura: number, resumo?: string) => string;
      IMAGENS: { id: string; origem: string }[];
    };
    const arquivoDoMetodo = readFileSync(join(ROOT, 'scripts', 'site', 'png.js'));
    const arquivoDaLista = readFileSync(join(ROOT, 'scripts', 'site', 'imagens.js'));
    expect(imagens.RESUMO_DO_CODIGO).toBe(createHash('sha1').update(arquivoDoMetodo).update('|').update(arquivoDaLista).digest('hex').slice(0, 12));
    const original = Buffer.from('captura de teste');
    const chave = imagens.chaveDoCache(original, 480);
    expect(imagens.chaveDoCache(original, 480)).toBe(chave);
    expect(imagens.chaveDoCache(original, 480, 'outro-codigo')).not.toBe(chave);
    expect(imagens.chaveDoCache(original, 960)).not.toBe(chave);
    expect(imagens.chaveDoCache(Buffer.from('outra captura'), 480)).not.toBe(chave);
    // Nada de número de versão escrito à mão para lembrar de trocar.
    expect(arquivoDaLista.toString('utf8')).not.toContain('VERSAO_DO_METODO');
    // A tela de lembretes da web só avisa que o recurso não existe na web: não é captura do recurso.
    expect(imagens.IMAGENS.some((i) => i.id === 'lembretes')).toBe(false);
  });

  it('o reduzir mantém a proporção e o PNG gravado tem os mesmos pixels ao ler de volta', () => {
    const orig = png.decodificar(readFileSync(join(ROOT, 'docs', 'telas', '402_familia_titular.png')));
    const menor = png.reduzir(orig, 390);
    expect(menor.largura).toBe(390);
    expect(Math.abs(menor.altura / menor.largura - orig.altura / orig.largura)).toBeLessThan(0.01);
    const volta = png.decodificar(png.codificar(menor));
    expect(volta.rgb.equals(menor.rgb)).toBe(true);
  });

  it('a imagem de compartilhamento é um PNG de 1200 x 630, RGB de 24 bits, sem transparência, e vai para site/og/clarevo.png', () => {
    const arquivo = join(ROOT, 'site-src', 'imagens', 'og-clarevo-1200x630.png');
    const bytes = readFileSync(arquivo);
    expect(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    expect(bytes[24], 'profundidade de bits').toBe(8);
    expect(bytes[25], 'tipo de cor 2 = RGB, sem alfa').toBe(2);
    expect(bytes.length).toBeLessThanOrEqual(600 * 1024);
    expect((gerado.arquivos.get('og/clarevo.png') as Buffer).equals(bytes)).toBe(true);
    const script = readFileSync(join(ROOT, 'scripts', 'gerar-og-site.js'), 'utf8');
    expect(script).toContain('clarevo-logotipo-reverso.svg');
    // D-068 e D-129: a imagem mostra a mensagem central, lida da ficha das lojas, o benefício concreto do site e a nota "Dados fictícios", com
    // o Resumo sem o selo "Demonstração" (a captura com a marca das capturas das lojas). Nada da linha de recursos de antes.
    expect(script).toContain('mensagem-central');
    expect(script).toContain('BENEFICIO_DO_INICIO');
    expect(script).toContain('resumo-sem-selo.png');
    expect(script).toContain('<p class="nota">Dados fictícios</p>');
    expect(script).not.toContain('Contas a pagar, cartões, metas e Família');
    expect(existsSync(join(ROOT, 'docs', 'lojas', 'capturas', 'apple-iphone-6-3pol-1206x2622', 'resumo-sem-selo.png'))).toBe(true);
    // O texto que o desenho mostra, sem preço, ranking, "melhor", "grátis" nem selos.
    const ficha = readFileSync(join(ROOT, 'docs', 'lojas', 'ficha.md'), 'utf8');
    const campo = (nome: string) => ficha.match(new RegExp(`${nome}[^\\n]*\\n\`\`\`\\n([^\\n]+)`))?.[1] ?? '';
    expect(campo('mensagem-central')).toBe('Cuidar da vida financeira faz parte de cuidar de você.');
    const { BENEFICIO_DO_INICIO } = require(join(ROOT, 'scripts', 'site', 'paginas', 'inicio.js')) as { BENEFICIO_DO_INICIO: string };
    expect(BENEFICIO_DO_INICIO).toBe('Contas, cartões e gastos do mês em ordem, com o pessoal, a família e o negócio separados.');
    expect(`${campo('mensagem-central')} ${BENEFICIO_DO_INICIO} Dados fictícios`).not.toMatch(/gr[áa]tis|melhor|baixe|download|R\$|ranking|#1|\bn[úu]mero 1\b/i);
  });
});

describe('site público: vídeos de uso do app e imagens das Novidades (D-114)', () => {
  const gerado = gerarSite();
  const h = (nome: string) => texto(gerado.arquivos.get(nome));
  const videos = require(join(ROOT, 'scripts', 'site', 'videos.js')) as {
    VIDEOS: { id: string; titulo: string; descricao: string; aparelho?: string }[];
    LEGENDA_TELA: string;
  };
  const imagens = require(join(ROOT, 'scripts', 'site', 'imagens.js')) as {
    TELAS_DAS_NOVIDADES: { id: string; origem: string; escura: string; alt: string }[];
    ILUSTRACOES: { id: string; origem: string; alt: string }[];
  };

  it('os sete vídeos de celular (anotar um gasto, Resumo, Metas, Investir, fatura por print, Calendário e o tema) e os quatro do computador saem em MP4 e WebM leves, do próprio site, com nome que muda com o conteúdo', () => {
    expect(videos.VIDEOS.map((v) => v.id)).toEqual([
      'anotar-gasto', 'resumo-do-mes', 'metas', 'investir', 'importar-fatura-print', 'calendario-do-mes', 'tema-escuro-claro',
      // Desde 27/11/2026, os vídeos da versão web no computador (web.html e o bloco "Use no navegador ou no celular" do início).
      'computador-resumo', 'computador-anotar', 'computador-importar', 'computador-contas',
    ]);
    expect(videos.VIDEOS.filter((v) => v.aparelho === 'computador').map((v) => v.id)).toEqual(['computador-resumo', 'computador-anotar', 'computador-importar', 'computador-contas']);
    const manifesto = JSON.parse(readFileSync(join(ROOT, 'site-src', 'videos', 'videos.json'), 'utf8')) as { videos: Record<string, { duracao: number; largura: number; altura: number }> };
    for (const v of videos.VIDEOS) {
      const m = manifesto.videos[v.id]!;
      expect(m.duracao, v.id).toBeGreaterThanOrEqual(10);
      expect(m.duracao, v.id).toBeLessThanOrEqual(25);
      // Retrato de celular (720 x 1560) ou, no computador, a janela larga reduzida a 1600 x 1000.
      const computador = v.aparelho === 'computador';
      if (computador) expect([m.largura, m.altura], v.id).toEqual([1600, 1000]);
      else expect([m.largura, m.altura], v.id).toEqual([720, 1560]);
      const mp4 = [...gerado.arquivos.keys()].filter((k) => new RegExp(`^videos/${v.id}\\.[0-9a-f]{10}\\.mp4$`).test(k));
      const webm = [...gerado.arquivos.keys()].filter((k) => new RegExp(`^videos/${v.id}\\.[0-9a-f]{10}\\.webm$`).test(k));
      expect(mp4.length, v.id).toBe(1);
      expect(webm.length, v.id).toBe(1);
      const bytesMp4 = gerado.arquivos.get(mp4[0]!) as Buffer;
      const bytesWebm = gerado.arquivos.get(webm[0]!) as Buffer;
      expect(bytesMp4.subarray(4, 8).toString('latin1'), `${v.id}: MP4`).toBe('ftyp');
      expect(bytesWebm.readUInt32BE(0), `${v.id}: WebM`).toBe(0x1a45dfa3);
      // Leves: até 2 MB cada no celular e 750 KB no computador (o gravador baixa a qualidade até caber).
      const limite = computador ? 750 * 1000 : 2 * 1000 * 1000;
      expect(bytesMp4.length, mp4[0]).toBeLessThanOrEqual(limite);
      expect(bytesWebm.length, webm[0]).toBeLessThanOrEqual(limite);
      // O arquivo de site-src/videos é o mesmo publicado.
      expect(bytesMp4.equals(readFileSync(join(ROOT, 'site-src', 'videos', `${v.id}.mp4`))), v.id).toBe(true);
      // O texto: título, frase e descrição, sem valores em reais (que só aparecem na seção Planos da página inicial).
      for (const t of [v.titulo, v.descricao]) expect(t, v.id).not.toMatch(/R\$\s?\d|[\u2013\u2014]|faz\w*\s+sentido/);
      expect(v.descricao.length, v.id).toBeGreaterThan(120);
    }
    // A política de segurança aceita vídeo só do próprio site, e os vídeos ficam guardados por um ano no navegador.
    expect(h('_headers')).toContain("media-src 'self'");
    expect(h('_headers')).toContain('/videos/*\n  Cache-Control: public, max-age=31536000, immutable\n');
  });

  it('D-115: cada vídeo fica no bloco que ele mostra, na moldura de celular, sem controles nem autoplay, com a legenda da demonstração, o nome e a descrição em texto', () => {
    // Onde cada vídeo fica: a página inicial (a capa; de 25/11 a 30/12/2026, também "Como funciona", que desde a D-143 mostra a tela da
    // meta) e O app (seis recursos e o cartão do tema).
    const lugares: [string, string, RegExp][] = [
      ['index.html', 'resumo-do-mes', /<section class="capa[^"]*">[\s\S]*?<\/section>/],
      ['app/index.html', 'resumo-do-mes', /<article class="recurso" id="resumo"[\s\S]*?<\/article>/],
      ['app/index.html', 'anotar-gasto', /<article class="recurso" id="anotar"[\s\S]*?<\/article>/],
      ['app/index.html', 'calendario-do-mes', /<article class="recurso" id="contas"[\s\S]*?<\/article>/],
      ['app/index.html', 'importar-fatura-print', /<article class="recurso" id="cartoes"[\s\S]*?<\/article>/],
      ['app/index.html', 'metas', /<article class="recurso" id="metas"[\s\S]*?<\/article>/],
      ['app/index.html', 'investir', /<article class="recurso" id="investir"[\s\S]*?<\/article>/],
      ['app/index.html', 'tema-escuro-claro', /<article class="cartao">\n<h3>Tema claro ou escuro<\/h3>[\s\S]*?<\/article>/],
    ];
    for (const [pagina, id, onde] of lugares) {
      const p = h(pagina);
      const v = videos.VIDEOS.find((x) => x.id === id)!;
      const bloco = onde.exec(p)?.[0] ?? '';
      expect(bloco, `${pagina}: ${id}`).toContain(`data-titulo="${esc(v.titulo)}"`);
      const item = /<figure class="celular celular-video" data-video [\s\S]*?<\/figure>/.exec(bloco)?.[0] ?? '';
      expect(item).toMatch(/<video muted loop playsinline preload="none" width="720" height="1560" poster="[^"]*imagens\/video-[a-z-]+\.[0-9a-f]{10}\.png"/);
      expect(item).toContain(`aria-labelledby="video-${id}-nome" aria-describedby="video-${id}-descricao"`);
      // WebM primeiro (mais leve), depois o MP4, e um link para o MP4 se o navegador não tocar nenhum dos dois.
      expect(item).toMatch(new RegExp(`<source src="[^"]*videos/${id}\\.[0-9a-f]{10}\\.webm" type="video/webm">\\s*<source src="[^"]*videos/${id}\\.[0-9a-f]{10}\\.mp4" type="video/mp4">\\s*<a href="[^"]*videos/${id}\\.[0-9a-f]{10}\\.mp4">`));
      expect(item).toMatch(new RegExp(`<p class="video-texto" hidden><span id="video-${id}-nome">Vídeo: ${esc(v.titulo)}</span>, \\d+ segundos, sem som\\. <span id="video-${id}-descricao">`));
      expect(item).toContain(`<span id="video-${id}-descricao">${esc(v.descricao)}</span>`);
      expect(item).toContain(`<figcaption>${videos.LEGENDA_TELA}</figcaption>`);
      expect(item).not.toMatch(/\s(controls|autoplay)\b|<details/);
    }
    // Cada vídeo aparece uma vez em cada página onde fica; a seção "Veja o app em uso" saiu (D-115).
    for (const pagina of ['index.html', 'app/index.html', 'web.html']) {
      const p = h(pagina);
      expect(p).not.toContain('Veja o app em uso');
      expect(p).not.toContain('id="em-uso"');
      expect(p).not.toMatch(/\sautoplay\b|\scontrols\b|<audio\b|youtube|vimeo/i);
      for (const v of videos.VIDEOS) expect((p.match(new RegExp(`id="video-${v.id}-nome"`, 'g')) ?? []).length, `${pagina}: ${v.id}`).toBeLessThanOrEqual(1);
      expect(p).toMatch(/<script src="(\.\.\/)?js\/videos\.js" defer><\/script>/);
    }
    expect(h('app/index.html').match(/<video\b/g)?.length).toBe(7);
    // Na página inicial, o do Resumo no celular (a capa) e, desde 27/11/2026, o do Resumo no computador (no bloco "Use no navegador ou no
    // celular"); desde a D-143, "Como funciona" mostra a tela parada da meta.
    expect(h('index.html').match(/<video\b/g)?.length).toBe(2);
    expect(h('web.html').match(/<video\b/g)?.length).toBe(4);
    // O cartão do tema leva à resposta da Ajuda sobre o tema.
    expect(h('app/index.html')).toMatch(/<h3>Tema claro ou escuro<\/h3>[\s\S]*?<a href="\.\.\/ajuda\/conta#p-tema">Como usar<\/a>/);
    expect(h('ajuda/conta.html')).toContain('id="p-tema"');
    // O script dos vídeos: do próprio site, sem rede, sem guardar nada, com as preferências de movimento e de dados. Sem botão de pausar
    // (D-115c, 19/11/2026): o próprio vídeo é o controle, com papel de botão, foco pelo teclado, Enter e Espaço e o nome que diz o que um
    // toque faz; o nome sem script (aria-labelledby) dá lugar a esse.
    const js = h('js/videos.js');
    expect(js).toContain('IntersectionObserver');
    expect(js).toContain('prefers-reduced-motion: reduce');
    expect(js).toContain('saveData');
    expect(js).toContain('Pausar o vídeo: ');
    expect(js).toContain('Tocar o vídeo: ');
    for (const t of ["video.setAttribute('tabindex', '0')", "video.setAttribute('role', 'button')", "video.removeAttribute('aria-labelledby')", "ev.key === 'Enter'", "ev.key === ' '", "video.addEventListener('click'"]) expect(js, t).toContain(t);
    expect(js).not.toMatch(/createElement\('button'\)|video-botao/);
    expect(h('estilo.css')).not.toContain('video-botao');
    expect(h('estilo.css')).toContain('.celular video:focus-visible{');
    expect(h('estilo.css')).toContain('.larga video:focus-visible{');
    expect(js).not.toMatch(/fetch\(|XMLHttpRequest|localStorage|sessionStorage|document\.cookie|innerHTML|eval\(/);
    expect(videos.LEGENDA_TELA).toBe('Tela da demonstração, com dados fictícios');
  });

  it('27/11/2026: os vídeos do computador ficam na moldura larga, em Use no navegador (os quatro) e no bloco "Use no navegador ou no celular" do início (o do Resumo, só na tela larga), com a capa, o nome, a descrição e a legenda', () => {
    const lugares: [string, string, string][] = [
      ['web.html', 'computador-resumo', 'larga larga-video video-principal'],
      ['web.html', 'computador-anotar', 'larga larga-video'],
      ['web.html', 'computador-importar', 'larga larga-video'],
      ['web.html', 'computador-contas', 'larga larga-video'],
      ['index.html', 'computador-resumo', 'larga larga-video so-tela-larga'],
    ];
    for (const [pagina, id, classe] of lugares) {
      const v = videos.VIDEOS.find((x) => x.id === id)!;
      const item = new RegExp(`<figure class="${classe}" data-video data-titulo="${esc(v.titulo)}">[\\s\\S]*?</figure>`).exec(h(pagina))?.[0] ?? '';
      expect(item, `${pagina}: ${id}`).toMatch(new RegExp(`<div class="larga-moldura"><video muted loop playsinline preload="none" width="1600" height="1000" poster="imagens/video-${id}\\.[0-9a-f]{10}\\.png" aria-labelledby="video-${id}-nome" aria-describedby="video-${id}-descricao">`));
      expect(item).toMatch(new RegExp(`<source src="videos/${id}\\.[0-9a-f]{10}\\.webm" type="video/webm">\\s*<source src="videos/${id}\\.[0-9a-f]{10}\\.mp4" type="video/mp4">`));
      expect(item).toContain(`<span id="video-${id}-descricao">${esc(v.descricao)}</span>`);
      expect(item).toContain(`<figcaption>${videos.LEGENDA_TELA}</figcaption>`);
      expect(item).not.toMatch(/\s(controls|autoplay)\b/);
    }
    // A capa de cada vídeo do computador, na largura das telas largas.
    const capa = [...gerado.arquivos.keys()].find((k) => /^imagens\/video-computador-resumo\.[0-9a-f]{10}\.png$/.test(k))!;
    expect(png.dimensoes(gerado.arquivos.get(capa) as Buffer)).toMatchObject({ largura: 960, altura: 600 });
    // O vídeo do computador não entra na moldura de celular, nem o de celular na larga.
    const modulo = require(join(ROOT, 'scripts', 'site', 'videos.js')) as Record<string, (...a: unknown[]) => unknown>;
    const info = { videos: (modulo.videosDoSite!() as { info: unknown }).info, img: (require(join(ROOT, 'scripts', 'site', 'imagens.js')).imagensDoSite() as { info: unknown }).info };
    expect(() => modulo.celularComVideo!('computador-resumo', info, 'web.html')).toThrow(/use telaLargaComVideo/);
    expect(() => modulo.telaLargaComVideo!('resumo-do-mes', info, 'web.html')).toThrow(/use celularComVideo/);
  });

  it('as matérias de Novidades têm imagem de capa (tela da demonstração ou, na do 13º, a ilustração da marca) e as telas ao lado das seções, nos temas claro e escuro', () => {
    const capas: Record<string, string> = {
      'novidades/2026-10-23-conheca-a-clarevo.html': 'post-resumo',
      'novidades/2026-10-23-como-a-empresa-oferece-a-clarevo-sem-ver-suas-financas.html': 'post-quem-ve',
      'novidades/2026-11-12-o-que-chegou-ao-app-em-novembro.html': 'post-investir',
    };
    for (const [pagina, id] of Object.entries(capas)) {
      const p = h(pagina);
      expect(p, pagina).toContain('<section class="capa capa-simples capa-com-imagem">');
      const capa = /<div class="capa-grade capa-post">[\s\S]*?<\/figure>\n<\/div>/.exec(p)?.[0] ?? '';
      expect(capa, pagina).toContain('<figure class="celular capa-tela">');
      expect(capa).toMatch(new RegExp(`<source srcset="[^"]*imagens/${id}-escura\\.[0-9a-f]{10}\\.png" media="\\(prefers-color-scheme: dark\\)" width="480" height="\\d+"><img src="[^"]*imagens/${id}\\.[0-9a-f]{10}\\.png" alt="[^"]{40,}" width="480" height="\\d+" loading="eager"`));
      expect(capa).toContain('<figcaption>Tela da demonstração, com dados fictícios</figcaption>');
    }
    // A matéria sem tela: a ilustração da marca, em SVG feito no repositório, com largura, altura e texto alternativo.
    const treze = h('novidades/2026-10-23-13o-salario-quando-cai-e-como-se-organizar.html');
    expect(treze).toMatch(/<figure class="capa-ilustracao"><img src="\.\.\/imagens\/ilustracao-decimo-terceiro\.[0-9a-f]{10}\.svg" alt="Ilustração do Clarevo: [^"]+" width="400" height="400" decoding="async"><\/figure>/);
    const svg = texto([...gerado.arquivos.entries()].find(([k]) => /^imagens\/ilustracao-decimo-terceiro\.[0-9a-f]{10}\.svg$/.test(k))?.[1]);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 400 400"/);
    expect(svg, 'a ilustração não carrega nada de fora nem tem script').not.toMatch(/<script|<image|href=|url\(/i);
    expect(Buffer.byteLength(svg)).toBeLessThan(8 * 1024);
    // As telas ao lado das seções: a aba Investir (Desempenho), Metas, a fatura em Multa e juros e as cinco abas (Resumo); e o painel da
    // empresa, largo, embaixo do texto.
    const nov = h('novidades/2026-11-12-o-que-chegou-ao-app-em-novembro.html');
    const secoes = [...nov.matchAll(/<div class="post-secao">\n<div class="post-secao-texto">\n<h2 id="([^"]+)">[\s\S]*?<figure class="celular post-tela">[\s\S]*?<img src="[^"]*imagens\/(post-[a-z-]+)\.[0-9a-f]{10}\.png"/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(secoes).toEqual(['a-aba-investir:post-desempenho', 'metas-com-atalhos-de-prazo-ritmo-e-marcos:post-metas', 'multa-e-juros-agora-com-a-fatura-do-cartao:post-multa-fatura', 'cinco-abas:post-resumo']);
    const empresa = h('novidades/2026-10-23-como-a-empresa-oferece-a-clarevo-sem-ver-suas-financas.html');
    expect(empresa).toMatch(/<figure class="larga post-tela"><div class="larga-moldura"><picture><source srcset="\.\.\/imagens\/post-empresa-painel-escura\.[0-9a-f]{10}\.png" media="\(prefers-color-scheme: dark\)" width="960" height="\d+"><img src="\.\.\/imagens\/post-empresa-painel\.[0-9a-f]{10}\.png" alt="Painel da empresa[^"]+" width="960" height="\d+" loading="lazy" decoding="async"><\/picture><\/div><figcaption>Tela da demonstração, com dados fictícios<\/figcaption><\/figure>/);
    // Cada tela das Novidades tem a versão escura, do mesmo tamanho, e nenhuma diretiva ficou sem trocar.
    for (const t of imagens.TELAS_DAS_NOVIDADES) {
      expect(existsSync(join(ROOT, t.origem)), t.origem).toBe(true);
      expect(existsSync(join(ROOT, t.escura)), t.escura).toBe(true);
      const a = png.dimensoes(readFileSync(join(ROOT, t.origem)));
      const b = png.dimensoes(readFileSync(join(ROOT, t.escura)));
      expect(`${b.largura}x${b.altura}`, t.escura).toBe(`${a.largura}x${a.altura}`);
    }
    for (const p of [...gerado.arquivos.keys()].filter((k) => k.startsWith('novidades/') && k.endsWith('.html'))) expect(h(p), p).not.toMatch(/\{\{tela:|class="pendente">Falta a tela/);
  });
});

describe('site público: contraste das cores (a regra de src/contrast.ts, 4,5:1 para texto e 3:1 para foco e contornos)', () => {
  const css = readFileSync(join(SITE, 'estilo.css'), 'utf8');
  const variaveis = (bloco: string) => Object.fromEntries([...bloco.matchAll(/--([a-z0-9-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
  const claro = variaveis(/:root\{([^}]*)\}/.exec(css)![1]!);
  // D-115: as cores escuras valem com o tema do aparelho (sem a escolha "Claro") e com a escolha "Escuro"; os dois blocos são iguais.
  const blocoEscuro = /@media \(prefers-color-scheme: dark\)\{\s*:root:not\(\[data-tema="claro"\]\)\{([^}]*)\}/.exec(css)![1]!;
  const blocoEscolhido = /\n:root\[data-tema="escuro"\]\{([^}]*)\}/.exec(css)![1]!;
  const escuro = { ...claro, ...variaveis(blocoEscuro) };
  it('o tema escuro escolhido no rodapé usa exatamente as cores do tema escuro do aparelho', () => {
    expect(variaveis(blocoEscolhido)).toEqual(variaveis(blocoEscuro));
    expect(Object.keys(variaveis(blocoEscuro)).length).toBeGreaterThanOrEqual(12);
    expect(css).toContain(':root[data-tema="claro"]{color-scheme:light}');
    expect(css).toContain(':root[data-tema="escuro"]{color-scheme:dark}');
  });

  /** [texto, fundo, onde aparece] */
  const TEXTOS: [string, string, string][] = [
    ['texto', 'fundo', 'texto da página'],
    ['texto', 'superficie', 'texto nos cartões e no rodapé'],
    ['texto-2', 'fundo', 'nota sob a lista'],
    ['texto-2', 'superficie', 'rodapé e rótulos das células da tabela'],
    ['texto', 'azul-claro', 'código, citação e cabeçalho da tabela'],
    ['texto', 'lima-claro', 'destaque "A empresa nunca vê suas finanças"'],
    ['link', 'fundo', 'links no texto'],
    ['link', 'superficie', 'links nos cartões e no rodapé'],
    ['link', 'azul-claro', 'links dentro de citação'],
    ['link', 'lima-claro', 'links dentro do destaque'],
    ['sobre-topo', 'topo', 'logotipo, menu, título e botão suave sobre o azul'],
    ['sobre-topo-suave', 'topo', 'texto de apoio sobre o azul'],
    ['sobre-lima', 'lima', 'faixa de versão preliminar, marcador pendente e botão principal na capa e no menu'],
    ['sobre-botao', 'botao', 'botão principal fora da capa, número dos passos e tema atual da Ajuda'],
    ['sobre-topo', 'disco', 'texto da capa sobre o disco decorativo'],
    ['sobre-topo-suave', 'disco', 'texto de apoio da capa sobre o disco decorativo'],
    ['sobre-rodape', 'rodape', 'títulos e linha legal do rodapé'],
    ['sobre-rodape-2', 'rodape', 'texto do rodapé'],
    ['link-rodape', 'rodape', 'links do rodapé'],
    ['texto-2', 'azul-claro', 'legenda dentro de bloco azul'],
    ['texto', 'lima-claro', 'resposta aberta pelo link da Ajuda e aviso "No app"'],
  ];
  /** [cor, fundo, onde aparece]: foco, contornos e sublinhado do menu (3:1). */
  const GRAFICOS: [string, string, string][] = [
    ['foco', 'fundo', 'anel de foco sobre o fundo'],
    ['foco', 'superficie', 'anel de foco sobre os cartões'],
    ['foco-topo', 'topo', 'anel de foco sobre o azul'],
    ['lima', 'topo', 'sublinhado da página atual, botão principal e frase de apoio da capa (20 px em negrito, texto grande) sobre o azul'],
    ['lima', 'disco', 'frase de apoio da capa sobre o disco decorativo'],
    ['sobre-topo', 'topo', 'contorno do botão suave e do botão do menu'],
    ['link', 'fundo', 'contorno do botão suave e dos temas da Ajuda'],
    ['contorno', 'fundo', 'contorno do campo de busca'],
    ['contorno', 'superficie', 'contorno do campo de busca nos blocos claros'],
    ['link-rodape', 'rodape', 'anel de foco no rodapé'],
  ];

  it('as variáveis das duas aparências foram lidas (claro e escuro) e as marcas da identidade estão certas', () => {
    expect(claro.azul).toBe('#2457F5');
    expect(claro.lima).toBe('#D4F05B');
    expect(claro.texto).toBe('#17223B');
    expect(escuro.fundo).not.toBe(claro.fundo);
    expect(escuro.texto).not.toBe(claro.texto);
  });

  for (const [nome, cores] of [['claro', claro], ['escuro', escuro]] as const) {
    it(`modo ${nome}: todo par de texto passa de 4,5:1`, () => {
      for (const [fg, bg, onde] of TEXTOS) {
        expect(cores[fg], fg).toBeDefined();
        expect(cores[bg], bg).toBeDefined();
        const razao = contrastRatio(cores[fg]!, cores[bg]!);
        expect(razao, `${onde}: ${fg} ${cores[fg]} sobre ${bg} ${cores[bg]} = ${razao.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`modo ${nome}: foco e contornos passam de 3:1`, () => {
      for (const [fg, bg, onde] of GRAFICOS) {
        const razao = contrastRatio(cores[fg]!, cores[bg]!);
        expect(razao, `${onde}: ${fg} sobre ${bg} = ${razao.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});

describe('site público: gerar-site.js na linha de comando', () => {
  // O retrato de teste dos indicadores (D-106) vai em toda chamada: sem ele, o --final recusaria só por isso.
  const rodar = (args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args, ...(args.includes('--retrato') ? [] : ['--retrato', ARQUIVO_DO_RETRATO])], { cwd: ROOT, encoding: 'utf8' });
  const LIMPO = EXEMPLO.replace('[A DEFINIR: prazo]', 'cinco anos');
  /** Pasta de exemplo sem nenhuma pendência, com o ajuste do caso (arquivo e texto a somar ou a trocar). */
  const pasta = (pastas: string[], ajuste?: (md: Record<string, string>) => void): string => {
    const legal = pastaDeExemplo();
    pastas.push(legal);
    const md: Record<string, string> = {
      'politica-de-privacidade.md': LIMPO,
      'termos-de-uso.md': readFileSync(join(legal, 'termos-de-uso.md'), 'utf8'),
      'exclusao-de-conta.md': readFileSync(join(legal, 'exclusao-de-conta.md'), 'utf8'),
    };
    ajuste?.(md);
    for (const [nome, conteudoDoArquivo] of Object.entries(md)) writeFileSync(join(legal, nome), conteudoDoArquivo);
    return legal;
  };

  it('--estado com a assinatura simulada nunca grava na pasta site/ (D-129): sem --saida para outra pasta, recusa antes de gerar', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-simulado-'));
    try {
      const estado = join(dir, 'estado.json');
      writeFileSync(estado, JSON.stringify({ lancado: true, simularAssinaturaAberta: true }));
      const antes = statSync(join(ROOT, 'site', 'index.html')).mtimeMs;
      for (const args of [['--estado', estado], ['--estado', estado, '--saida', join(ROOT, 'site')]]) {
        const r = rodar(args);
        expect(r.status, args.join(' ')).toBe(1);
        expect(r.stderr).toContain('use --saida com outra pasta');
      }
      expect(statSync(join(ROOT, 'site', 'index.html')).mtimeMs).toBe(antes);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--final falha (código 1) e lista o que falta, sem gravar nada, enquanto sobrar marcador ou [A DEFINIR]; passa e grava o site todo quando está limpo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-final-'));
    const pastas: string[] = [];
    try {
      writeFileSync(join(dir, 'vazios.json'), JSON.stringify(VAZIOS));
      const saida = join(dir, 'site');
      const r = rodar(['--final', '--dados', join(dir, 'vazios.json'), '--saida', saida]);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('--final');
      expect(r.stderr).toContain('[RAZÃO SOCIAL]');
      expect(r.stderr).toContain('[CNPJ]');
      expect(r.stderr).toContain('suporte.html: [E-MAIL DE SUPORTE]');
      expect(r.stderr).toContain('sobre.html: [E-MAIL DE CONTATO]');
      expect(r.stderr).toContain('index.html: [RAZÃO SOCIAL]');
      expect(r.stderr).toContain('aprender/decimo-terceiro.html: [RAZÃO SOCIAL]');
      expect(existsSync(saida)).toBe(false);
      // Com todos os valores mas com um [A DEFINIR] no texto, ainda falha.
      const legal = pasta(pastas);
      writeFileSync(join(legal, 'politica-de-privacidade.md'), EXEMPLO);
      writeFileSync(join(dir, 'cheios.json'), JSON.stringify(PREENCHIDOS));
      const r2 = rodar(['--final', '--dados', join(dir, 'cheios.json'), '--legal', legal, '--saida', saida]);
      expect(r2.status).toBe(1);
      expect(r2.stderr).toContain('privacidade.html: [A DEFINIR: prazo]');
      expect(r2.stderr).not.toContain('[RAZÃO SOCIAL]');
      expect(existsSync(saida)).toBe(false);
      // Sem nenhuma pendência, passa e grava as páginas, o feed, o sitemap e a busca na pasta pedida.
      const limpa = pasta(pastas);
      const r3 = rodar(['--final', '--dados', join(dir, 'cheios.json'), '--legal', limpa, '--referencia', REFERENCIA_DOS_POSTS, '--saida', saida]);
      expect(r3.status, r3.stderr).toBe(0);
      for (const nome of [...PAGINAS, 'sitemap.xml', 'robots.txt', 'novidades/feed.xml', 'ajuda/indice.json', 'ajuda/busca.js', 'og/clarevo.png']) expect(existsSync(join(saida, nome)), nome).toBe(true);
      expect(readdirSync(join(saida, 'imagens')).some((n) => /^resumo\.[0-9a-f]{10}\.png$/.test(n)), 'imagens/resumo.<resumo>.png').toBe(true);
      expect(readFileSync(join(saida, 'suporte.html'), 'utf8')).toContain('suporte@exemplo.test');
      expect(r3.stdout).toMatch(/\d+ páginas/);
      // Rodar de novo não muda nada (as capturas são comparadas pelos pixels).
      const r4 = rodar(['--dados', join(dir, 'cheios.json'), '--legal', limpa, '--referencia', REFERENCIA_DOS_POSTS, '--saida', saida]);
      expect(r4.status, r4.stderr).toBe(0);
      expect(r4.stdout).toContain('0 mudaram');
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  }, 180_000);

  it('--final recusa cada caso de rascunho (marca, proposta, travessão, link interno quebrado, expressão proibida) e, sem --final, os mesmos casos só viram aviso ou ficam visíveis', () => {
    const pastas: string[] = [];
    try {
      const FRASE = 'Rascunho preparado pela equipe do Clarevo para revisão jurídica. Não é parecer jurídico.';
      const casos: [string, (md: Record<string, string>) => void, string[]][] = [
        ['a frase de rascunho', (md) => (md['termos-de-uso.md'] = `${FRASE}\n\n${md['termos-de-uso.md']}`), ['termos.html: frase de rascunho']],
        ['"Proposta:"', (md) => (md['exclusao-de-conta.md'] += '\nProposta: pedir a confirmação pelo e-mail.\n'), ['excluir-conta.html: texto de proposta ("Proposta:")']],
        ['"proposta, ainda sem confirmação"', (md) => (md['politica-de-privacidade.md'] += '\nAs bases abaixo são uma proposta, ainda sem confirmação jurídica.\n'), ['privacidade.html: texto de proposta ("proposta, ainda sem confirmação")']],
        ['a marca [PROPOSTA]', (md) => (md['termos-de-uso.md'] += '\n[PROPOSTA: prazo de 30 dias]\n'), ['termos.html: [PROPOSTA: prazo de 30 dias]']],
        ['travessão', (md) => (md['termos-de-uso.md'] += '\nTexto com travessão \u2014 aqui.\n'), ['termos.html: travessão']],
        ['link interno para arquivo que não existe', (md) => (md['politica-de-privacidade.md'] += '\nVeja [o contrato](contrato.md).\n'), ['link interno com problema em privacidade.html', 'contrato.md']],
        ['link interno para âncora que não existe', (md) => (md['politica-de-privacidade.md'] += '\nVeja [os termos](termos-de-uso.md#nao-existe).\n'), ['link interno com problema em privacidade.html', '#nao-existe']],
        ['[A DEFINIR', (md) => (md['exclusao-de-conta.md'] += '\nPrazo: [A DEFINIR: prazo]\n'), ['excluir-conta.html: [A DEFINIR: prazo]']],
        ['a expressão proibida', (md) => (md['termos-de-uso.md'] += `\nIsso não faz ${'sentido'}.\n`), ['termos.html: expressão proibida']],
      ];
      // Um exemplo limpo não tem nenhum motivo para o --final recusar.
      const limpo = gerarSite({ legal: pasta(pastas), dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
      expect(razoesFinais(limpo)).toEqual([]);
      for (const [nome, ajuste, esperado] of casos) {
        const g = gerarSite({ legal: pasta(pastas, ajuste), dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
        const motivos = razoesFinais(g).join('\n');
        expect(motivos.length, `${nome}: o --final deveria recusar`).toBeGreaterThan(0);
        for (const trecho of esperado) expect(motivos, `${nome}: ${trecho}`).toContain(trecho);
      }
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
    }
  }, 180_000);

  it('na linha de comando, um caso de rascunho falha com código 1 e a lista, sem gravar nada, e sem --final só avisa e grava', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-final-caso-'));
    const pastas: string[] = [];
    try {
      writeFileSync(join(dir, 'cheios.json'), JSON.stringify(PREENCHIDOS));
      const legal = pasta(pastas, (md) => (md['termos-de-uso.md'] += '\nTexto com travessão \u2014 aqui.\n'));
      const saida = join(dir, 'site');
      const r = rodar(['--final', '--dados', join(dir, 'cheios.json'), '--legal', legal, '--saida', saida]);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('--final');
      expect(r.stderr).toContain('termos.html: travessão');
      expect(existsSync(saida)).toBe(false);
      const normal = rodar(['--dados', join(dir, 'cheios.json'), '--legal', legal, '--saida', saida]);
      expect(normal.status, normal.stderr).toBe(0);
      expect(normal.stderr).toContain('termos-de-uso.md, linha');
      expect(existsSync(join(saida, 'index.html'))).toBe(true);
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  it('--final falha também com os dados e os textos atuais do repositório, enquanto houver valor vazio ou [A DEFINIR] (hoje: o advogado e a empresa ainda não entregaram)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-final-'));
    try {
      const r = rodar(['--final', '--saida', join(dir, 'site')]);
      const atuais = JSON.parse(readFileSync(join(SITE, 'dados-da-empresa.json'), 'utf8')) as Record<string, string>;
      const vazio = MARCADORES.find((m) => !(atuais[m] ?? '').trim());
      if (vazio) {
        expect(r.status).toBe(1);
        expect(r.stderr).toContain('Falta preencher');
        expect(r.stderr).toContain(`[${vazio}]`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  it('sem --final, o gerador funciona com um aviso quando docs/legal não existe e grava só o que tem', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-sem-legal-'));
    try {
      mkdirSync(join(dir, 'vazia'));
      const r = rodar(['--legal', join(dir, 'vazia'), '--saida', join(dir, 'site')]);
      expect(r.status, r.stderr).toBe(0);
      expect(r.stderr).toContain('ainda não existe');
      expect(existsSync(join(dir, 'site', 'index.html'))).toBe(true);
      expect(readFileSync(join(dir, 'site', 'privacidade.html'), 'utf8')).toContain('[A DEFINIR: texto desta página');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  /** Uma cópia dos posts do repositório em uma pasta temporária, com o ajuste do caso (nome do arquivo para texto). */
  const posts = (pastas: string[], ajuste?: (arquivos: Record<string, string>) => void): string => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-posts-final-'));
    pastas.push(dir);
    const origem = join(ROOT, 'site-src', 'novidades');
    const arquivos: Record<string, string> = {};
    for (const nome of readdirSync(origem)) arquivos[nome] = readFileSync(join(origem, nome), 'utf8');
    ajuste?.(arquivos);
    for (const [nome, c] of Object.entries(arquivos)) writeFileSync(join(dir, nome), c);
    return dir;
  };
  const CABECALHO = (data: string, extra = '', fontes = '\nfontes:\n  - Fonte de teste') => `---\ntitulo: Post de teste\ndata: ${data}\nresumo: Um resumo curto.\nautoria: Equipe Clarevo${fontes}\n---\n${extra || 'Texto do post.\n'}`;
  const REFERENCIA = REFERENCIA_DOS_POSTS;

  it('--final recusa cada caso de Novidades (post sem fontes, data inválida ou futura, tema que não existe, nome fora do padrão) e, sem --final, o aviso aparece e o texto não some em silêncio', () => {
    const pastas: string[] = [];
    try {
      const limpa = pasta(pastas);
      const gerar = (novidades: string, referencia = REFERENCIA, dados: Record<string, string> = PREENCHIDOS) => gerarSite({ legal: limpa, dados, referencia, novidades });
      // Os posts do repositório, com tudo preenchido, não têm motivo nenhum para o --final recusar.
      const bom = gerar(posts(pastas));
      expect(razoesFinais(bom)).toEqual([]);
      expect(bom.avisos.filter((a) => !a.includes('dados-da-empresa'))).toEqual([]);
      const casos: [string, (a: Record<string, string>) => void, string[]][] = [
        ['post sem fontes', (a) => (a['2026-10-22-sem-fontes.md'] = CABECALHO('2026-10-22', undefined, '')), ['site-src/novidades/2026-10-22-sem-fontes.md: falta "fontes" no cabeçalho']],
        ['data que não existe no calendário', (a) => (a['2026-02-30-impossivel.md'] = CABECALHO('2026-02-30')), ['2026-02-30-impossivel.md: a data do nome do arquivo (2026-02-30) não existe no calendário']],
        ['data com formato errado no cabeçalho', (a) => (a['2026-10-22-torto.md'] = CABECALHO('22/10/2026')), ['2026-10-22-torto.md: a data do cabeçalho (22/10/2026) não é uma data válida']],
        ['data futura em relação à referência', (a) => (a[`${DIA_SEGUINTE}-amanha.md`] = CABECALHO(DIA_SEGUINTE)), [`${DIA_SEGUINTE}-amanha.md: a data (${DIA_SEGUINTE}) é depois da data de referência (${REFERENCIA})`]],
        ['tema que não existe em {{tema:...}}', (a) => (a['2026-10-22-tema.md'] = CABECALHO('2026-10-22', '{{tema:nao-existe:p1}}\n')), ['2026-10-22-tema.md: {{tema:nao-existe:p1}} não existe no catálogo de Aprender']],
        ['tema que não existe em "tema:" das fontes', (a) => (a['2026-10-22-fonte.md'] = CABECALHO('2026-10-22', undefined, '\nfontes:\n  - tema: nao-existe')), ['2026-10-22-fonte.md: a fonte "tema: nao-existe" não existe no catálogo de Aprender']],
        ['nome fora do padrão', (a) => (a['sem-data.md'] = CABECALHO('2026-10-22')), ['site-src/novidades/sem-data.md: o nome do arquivo precisa ser AAAA-MM-DD-slug.md']],
      ];
      for (const [nome, ajuste, esperado] of casos) {
        const g = gerar(posts(pastas, ajuste));
        const motivos = razoesFinais(g).join('\n');
        for (const trecho of esperado) {
          expect(motivos, `${nome}: o --final deveria recusar com "${trecho}"`).toContain(trecho);
          // Sem --final, o mesmo problema é um aviso (o console o mostra), e a geração continua.
          expect(g.avisos.join('\n'), `${nome}: aviso`).toContain(trecho);
        }
      }
      // A data de referência é explícita: o mesmo post passa quando a referência chega até a data dele.
      const amanha = posts(pastas, (a) => (a[`${DIA_SEGUINTE}-amanha.md`] = CABECALHO(DIA_SEGUINTE)));
      expect(razoesFinais(gerar(amanha, DIA_SEGUINTE))).toEqual([]);
      expect(razoesFinais(gerar(amanha, REFERENCIA)).length).toBeGreaterThan(0);
      // Os posts do próprio repositório também são conferidos: com a referência do ciclo inicial, o texto de novembro seria futuro.
      expect(razoesFinais(gerar(posts(pastas), '2026-10-23')).join('\n')).toContain('2026-11-12-o-que-chegou-ao-app-em-novembro.md: a data (2026-11-12) é depois da data de referência (2026-10-23)');
      expect(() => gerar(amanha, '2026-13-40')).toThrow(/data de referência/);
      // O parágrafo de um tema que não existe não some em silêncio: fica na página, destacado como pendente.
      const semTema = gerar(posts(pastas, (a) => (a['2026-10-22-tema.md'] = CABECALHO('2026-10-22', '{{tema:nao-existe:p1}}\n'))));
      const pagina = texto(semTema.arquivos.get('novidades/2026-10-22-tema.html'));
      expect(pagina).toContain('<mark class="pendente">Falta o texto do tema "nao-existe", campo "p1"');
      expect(pagina).not.toContain('{{');
      // O domínio é exigido de propósito no --final, mesmo que nenhum texto cite [DOMÍNIO] (o texto jurídico de exemplo não cita).
      const semDominio = gerar(posts(pastas), REFERENCIA, { ...PREENCHIDOS, DOMÍNIO: '' });
      expect(semDominio.pendencias.get('privacidade.html')).toEqual([]);
      expect(razoesFinais(semDominio)).toEqual([expect.stringContaining('[DOMÍNIO] sem valor em site/dados-da-empresa.json')]);
      expect(semDominio.avisos.join('\n')).toContain('o --final recusaria: [DOMÍNIO] sem valor');
      const invalido = gerar(posts(pastas), REFERENCIA, { ...PREENCHIDOS, DOMÍNIO: 'isto não é um domínio' });
      expect(razoesFinais(invalido)).toEqual([expect.stringContaining('não parece um domínio')]);
      for (const bomDominio of ['clarevo.com.br', 'https://www.exemplo.test/', 'app.exemplo.com.br']) expect(razoesFinais(gerar(posts(pastas), REFERENCIA, { ...PREENCHIDOS, DOMÍNIO: bomDominio })), bomDominio).toEqual([]);
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
    }
  }, 240_000);

  it('na linha de comando, --final falha (código 1) e lista o post com problema ou o domínio sem valor, sem gravar nada; sem --final só avisa, grava e não cria feed sem domínio', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-final-posts-'));
    const pastas: string[] = [];
    try {
      writeFileSync(join(dir, 'cheios.json'), JSON.stringify(PREENCHIDOS));
      writeFileSync(join(dir, 'sem-dominio.json'), JSON.stringify({ ...PREENCHIDOS, DOMÍNIO: '' }));
      const legal = pasta(pastas);
      const ruins = posts(pastas, (a) => {
        a[`${DIA_SEGUINTE}-amanha.md`] = CABECALHO(DIA_SEGUINTE);
        a['2026-10-22-sem-fontes.md'] = CABECALHO('2026-10-22', undefined, '');
        a['2026-10-22-tema.md'] = CABECALHO('2026-10-22', '{{tema:nao-existe:p1}}\n');
      });
      const saida = join(dir, 'site');
      const r = rodar(['--final', '--dados', join(dir, 'cheios.json'), '--legal', legal, '--novidades', ruins, '--referencia', REFERENCIA, '--saida', saida]);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('--final');
      expect(r.stderr).toContain(`${DIA_SEGUINTE}-amanha.md: a data (${DIA_SEGUINTE}) é depois da data de referência (${REFERENCIA})`);
      expect(r.stderr).toContain('2026-10-22-sem-fontes.md: falta "fontes" no cabeçalho');
      expect(r.stderr).toContain('{{tema:nao-existe:p1}} não existe no catálogo de Aprender');
      expect(existsSync(saida)).toBe(false);
      // Sem --final: avisos no console (stderr), e o site é gravado.
      const normal = rodar(['--dados', join(dir, 'cheios.json'), '--legal', legal, '--novidades', ruins, '--referencia', REFERENCIA, '--saida', saida]);
      expect(normal.status, normal.stderr).toBe(0);
      expect(normal.stderr).toContain('aviso: site-src/novidades/2026-10-22-sem-fontes.md: falta "fontes" no cabeçalho');
      expect(normal.stderr).toContain('aviso: site-src/novidades/2026-10-22-tema.md: {{tema:nao-existe:p1}} não existe no catálogo de Aprender');
      expect(normal.stdout).toMatch(/o --final ainda recusaria \d+ ponto/);
      expect(existsSync(join(saida, 'novidades', 'feed.xml'))).toBe(true);
      // A data de referência inválida na linha de comando é recusada.
      const ruim = rodar(['--dados', join(dir, 'cheios.json'), '--legal', legal, '--referencia', '2026-02-30', '--saida', join(dir, 'x')]);
      expect(ruim.status).toBe(1);
      expect(ruim.stderr).toContain('data de referência');
      // Posts bons e domínio sem valor: o --final recusa só por causa do domínio, mesmo com a política sem [DOMÍNIO]; sem --final, não há feed.
      const boa = posts(pastas);
      const saida2 = join(dir, 'site2');
      const semDominio = rodar(['--final', '--dados', join(dir, 'sem-dominio.json'), '--legal', legal, '--novidades', boa, '--referencia', REFERENCIA, '--saida', saida2]);
      expect(semDominio.status).toBe(1);
      expect(semDominio.stderr).toContain('[DOMÍNIO] sem valor em site/dados-da-empresa.json');
      expect(semDominio.stderr).not.toContain('Falta preencher');
      expect(existsSync(saida2)).toBe(false);
      const semFinal = rodar(['--dados', join(dir, 'sem-dominio.json'), '--legal', legal, '--novidades', boa, '--referencia', REFERENCIA, '--saida', saida2]);
      expect(semFinal.status, semFinal.stderr).toBe(0);
      expect(semFinal.stderr).toContain('aviso: o --final recusaria: [DOMÍNIO] sem valor');
      expect(existsSync(join(saida2, 'index.html'))).toBe(true);
      expect(existsSync(join(saida2, 'novidades', 'feed.xml'))).toBe(false);
      expect(existsSync(join(saida2, 'sitemap.xml'))).toBe(false);
      // Com o domínio, passa e grava o feed.
      const saida3 = join(dir, 'site3');
      const ok = rodar(['--final', '--dados', join(dir, 'cheios.json'), '--legal', legal, '--novidades', boa, '--referencia', REFERENCIA, '--saida', saida3]);
      expect(ok.status, ok.stderr).toBe(0);
      expect(existsSync(join(saida3, 'novidades', 'feed.xml'))).toBe(true);
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  }, 240_000);
});


describe('site público: indicadores oficiais, páginas de mercado e resumo semanal (D-106)', { timeout: 180_000 }, () => {
  const repo = gerarSite();
  const comRetrato = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
  const h = (g: Gerado, nome: string) => texto(g.arquivos.get(nome));
  const AVISO = 'Conteúdo educativo. Não é recomendação nem análise de valores mobiliários.';
  /** Uma pasta de edições do resumo semanal, com os arquivos do caso. */
  const edicoes = (pastas: string[], arquivos: Record<string, unknown>): string => {
    const dir = mkdtempSync(join(tmpdir(), 'clarevo-noticias-'));
    pastas.push(dir);
    for (const [nome, conteudoDoArquivo] of Object.entries(arquivos)) writeFileSync(join(dir, nome), typeof conteudoDoArquivo === 'string' ? conteudoDoArquivo : JSON.stringify(conteudoDoArquivo));
    return dir;
  };
  /** O que `noticias/` sempre tem (D-117): a lista, a página de leitura e o script delas. */
  const NOTICIAS_SEMPRE = ['noticias/index.html', 'noticias/materia.html', 'noticias/noticias.js'];
  const NOTICIA = { titulo: 'Copom decide a meta da Selic na reunião da semana', resumo: 'O comitê do Banco Central anunciou a meta da Selic. A decisão vale a partir do dia seguinte.', veiculo: 'Agência de Exemplo', autor: 'Pessoa de Exemplo', data: '2026-11-11', link: 'https://noticias.exemplo.test/copom', tema: 'copom' };

  it('as páginas de mercado existem, com o aviso no rodapé, e as outras páginas não têm o aviso', () => {
    for (const nome of PAGINAS_DE_MERCADO) {
      const pagina = h(repo, nome);
      const rodape = /<footer class="rodape">([\s\S]*?)<\/footer>/.exec(pagina)?.[1] ?? '';
      expect(rodape, nome).toContain(`<p class="rodape-aviso">${esc(AVISO)}</p>`);
    }
    for (const nome of ['index.html', 'aprender/selic.html', 'calculadoras/rendimento-cdi.html', 'sobre.html']) expect(h(repo, nome), nome).not.toContain('rodape-aviso');
    expect(INDICADORES_TEXT.avisoMercado).toBe(AVISO);
  });

  it('o painel mostra os cinco números do retrato com a data, a hora da consulta e "Fonte: Banco Central do Brasil"; o dólar é "Dólar PTAX (Banco Central)"', () => {
    const painel = h(comRetrato, 'indicadores/index.html');
    expect(painel).toContain('<h1>Indicadores oficiais</h1>');
    expect(painel).toContain(`data-painel data-consultado="${RETRATO_DE_TESTE.consultadoEm}"`);
    expect(painel).toContain(`<span data-campo="hora">${esc(INDICADORES_TEXT.retrato(RETRATO_DE_TESTE.consultadoEm!))}</span> Fonte: Banco Central do Brasil.`);
    expect(painel).toContain('Retrato de 27/11/2026 às 13:00, horário de Brasília.');
    for (const id of INDICADOR_IDS) {
      const ex = exibirIndicador(id, RETRATO_DE_TESTE.valores[id]);
      expect(painel, id).toContain(`data-indicador="${id}"><span class="titulo-cartao">${esc(ex.nome)}</span><span class="indicador-numero"><span data-campo="numero">${esc(ex.numero)}</span>`);
      expect(painel, id).toContain(`<span data-campo="data">${esc(ex.data)}</span>`);
    }
    expect(painel).toContain('<span class="titulo-cartao">Dólar PTAX (Banco Central)</span>');
    expect(painel).toContain(esc('R$ 5,1234'));
    expect(painel).toContain('Não são cotações ao vivo nem previsões.');
    // Sem calendário do Copom: só o link para a página oficial do Banco Central.
    expect(painel).toContain('<a href="https://www.bcb.gov.br/controleinflacao/copom" rel="noopener noreferrer">');
    expect(painel).not.toMatch(/\d{1,2} e \d{1,2} de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/);
    // O script do painel é do próprio site e a página não tem formulário.
    expect(painel).toContain('<script src="painel.js" defer></script>');
    expect(painel).not.toMatch(/<form\b/);
  });

  it('sem retrato, as páginas dizem que ainda não há números salvos, e o --final recusa', () => {
    // O repositório tem retrato desde 18/11/2026; o caso vazio é montado aqui.
    const semRetrato = gerarSite({ retrato: { consultadoEm: null, valores: {} } });
    expect(semRetrato.retrato).toEqual({ consultadoEm: null, valores: {} });
    const painel = h(semRetrato, 'indicadores/index.html');
    expect(painel).toContain(esc(INDICADORES_TEXT.semRetrato));
    expect(painel).toContain('<span data-campo="numero">Sem número</span>');
    expect(semRetrato.problemasFinais.join('\n')).toContain('indicadores sem retrato');
    // O retrato gravado no repositório passa na leitura, com os cinco números.
    expect(Object.keys(repo.retrato.valores).sort()).toEqual(['cdi', 'ipca', 'poupanca', 'ptax', 'selic']);
    // Com o retrato de teste e tudo preenchido, o retrato não é motivo de recusa; antigo ou incompleto, é.
    expect(comRetrato.problemasFinais.filter((p) => p.includes('retrato'))).toEqual([]);
    const antigo = gerarSite({ dados: PREENCHIDOS, referencia: '2026-12-15' });
    expect(antigo.problemasFinais.join('\n')).toContain('o retrato dos indicadores é de 18 dias antes de 2026-12-15 (o limite é 7)');
    const incompleto = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, retrato: { ...RETRATO_DE_TESTE, valores: { selic: RETRATO_DE_TESTE.valores.selic } } });
    expect(incompleto.problemasFinais.join('\n')).toContain('o retrato dos indicadores não tem CDI, IPCA em 12 meses, Rendimento da poupança, Dólar PTAX (Banco Central)');
    // Um retrato com número fora das faixas ou sem a hora da consulta não entra.
    const estranho = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, retrato: { consultadoEm: 'ontem', valores: RETRATO_DE_TESTE.valores } });
    expect(estranho.retrato).toEqual({ consultadoEm: null, valores: {} });
  });

  it('uma página por indicador, com o número, a data, o que é, o que muda na vida da pessoa, a origem e os links para Aprender e as calculadoras', () => {
    for (const p of PAGINAS_INDICADORES) {
      const nome = `indicadores/${p.slug}.html`;
      const pagina = h(comRetrato, nome);
      const ex = exibirIndicador(p.id, RETRATO_DE_TESTE.valores[p.id]);
      expect(pagina, nome).toContain(`<h1>${esc(p.titulo)}</h1>`);
      expect(pagina, nome).toContain(`<p class="indicador-capa-numero"><span data-campo="numero">${esc(ex.numero)}</span>`);
      expect(pagina, nome).toContain('Fonte: Banco Central do Brasil.');
      expect(pagina, nome).toContain('<h2 id="o-que-e">O que é</h2>');
      expect(pagina, nome).toContain('<h2 id="o-que-muda">O que muda na sua vida</h2>');
      for (const secao of p.oQueMuda) expect(pagina, `${nome}: ${secao.titulo}`).toContain(`<h3>${esc(secao.titulo)}</h3>`);
      expect(pagina, nome).toContain(esc(p.origem));
      for (const t of p.temas) expect(pagina, `${nome}: ${t}`).toContain(`href="../aprender/${t}"`);
      for (const c of p.calculadoras) expect(pagina, `${nome}: ${c}`).toContain(`href="../calculadoras/${c}"`);
      // A descrição traz o número do retrato e a fonte.
      expect(/<meta name="description" content="([^"]+)">/.exec(pagina)?.[1], nome).toContain(esc(ex.numero));
      expect(pagina, nome).toContain('<script src="painel.js" defer></script>');
    }
    expect(h(comRetrato, 'indicadores/dolar-ptax-hoje.html')).toContain('Não é cotação ao vivo.');
    expect(h(comRetrato, 'indicadores/selic-hoje.html')).toContain('controleinflacao/copom');
  });

  it('o glossário tem os termos pedidos, com âncora, e aponta para os temas de Aprender e para os indicadores', () => {
    const pagina = h(repo, 'indicadores/glossario.html');
    for (const t of GLOSSARIO) {
      expect(pagina, t.termo).toContain(`<h2 id="${t.id}">${esc(t.termo)}</h2>`);
      expect(pagina, t.termo).toContain(`<a href="#${t.id}">${esc(t.termo)}</a>`);
      for (const tema of t.temas) expect(pagina, `${t.termo}: ${tema}`).toContain(`href="../aprender/${tema}"`);
    }
    for (const termo of ['CDI', 'IPCA', 'Selic', 'FGC', 'Come-cotas', 'Marcação a mercado', 'Liquidez', 'IR regressivo', 'IOF', 'PTAX']) expect(pagina, termo).toContain(`>${esc(termo)}</h2>`);
  });

  it('as duas explicações permanentes trazem o exemplo calculado pelo núcleo, as hipóteses e as fontes, sem previsão', () => {
    for (const e of explicacoesDeMercado()) {
      const pagina = h(repo, `indicadores/${e.slug}.html`);
      expect(pagina, e.slug).toContain(`<h1>${esc(e.titulo)}</h1>`);
      expect(pagina, e.slug).toContain(esc(e.exemplo.texto));
      expect(pagina, e.slug).toContain(esc(e.exemplo.hipoteses));
      for (const s of e.secoes) expect(pagina, `${e.slug}: ${s.titulo}`).toContain(`>${esc(s.titulo)}</h2>`);
      expect(pagina, e.slug).toContain('<h2 id="fontes">Fontes</h2>');
    }
    expect(h(repo, 'indicadores/quando-a-selic-muda.html')).toContain('O Clarevo não prevê a Selic');
  });

  it('Indicadores e Glossário estão no rodapé de todas as páginas; nenhuma página de mercado fala de ação, empresa, ranking ou "melhores"', () => {
    for (const nome of PAGINAS) {
      const rodape = /<footer class="rodape">([\s\S]*?)<\/footer>/.exec(h(repo, nome))?.[1] ?? '';
      expect(rodape, nome).toContain(`<a href="${visto(nome, 'indicadores/index.html')}">Indicadores</a>`);
      expect(rodape, nome).toContain(`<a href="${visto(nome, 'indicadores/glossario.html')}">Glossário</a>`);
    }
    for (const nome of PAGINAS_DE_MERCADO) {
      const t = (/<main[\s\S]*<\/main>/.exec(h(repo, nome))?.[0] ?? '').replace(/<[^>]+>/g, ' ');
      expect(t, nome).not.toMatch(/\b[A-Z]{4}\d{1,2}\b|Ibovespa|IFIX|ranking|\bmelhores\b|compre agora|preço-alvo/i);
    }
  });

  it('as duas calculadoras novas estão no índice, no grupo "Guardar e dividir", e a do CDI liga para "CDI hoje"', () => {
    const indice = h(repo, 'calculadoras/index.html');
    for (const c of SITE_CALCULATORS) expect(indice, c.slug).toContain(`<a class="cartao" href="${c.slug}"><span class="titulo-cartao">${esc(c.title)}</span>`);
    expect(indice.indexOf('href="dividir-contas"')).toBeLessThan(indice.indexOf('href="juros-compostos"'));
    expect(h(repo, 'calculadoras/rendimento-cdi.html')).toContain('href="../indicadores/cdi-hoje">CDI hoje</a>');
    // Desde 25/11/2026 (D-125), a página inicial não lista as calculadoras: o índice tem as 12, e o menu leva a ele.
    expect(indice.match(/<a class="cartao" href="[a-z-]+"><span class="titulo-cartao">/g)?.length).toBe(12);
    expect(h(repo, 'index.html')).toContain('href="calculadoras/">Calculadoras</a>');
  });

  it('resumo semanal: sem edição, só a página de notícias (D-117), sem "Resumos da semana" e sem página de edição', () => {
    const pastas: string[] = [];
    try {
      const sem = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, noticias: edicoes(pastas, {}) });
      expect([...sem.arquivos.keys()].filter((k) => k.startsWith('noticias/')).sort()).toEqual(NOTICIAS_SEMPRE);
      expect(h(sem, 'index.html')).not.toContain('Resumo semanal');
      expect(h(sem, 'noticias/index.html')).not.toContain('Resumos da semana');
      expect(h(sem, 'sitemap.xml')).not.toContain('/noticias/semana-');
      expect(repo.edicoes).toEqual([]);
      expect([...repo.arquivos.keys()].filter((k) => k.startsWith('noticias/')).sort()).toEqual(NOTICIAS_SEMPRE);
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
    }
  });

  it('resumo semanal: com uma edição, a página de notícias ganha "Resumos da semana" e a edição entra no mapa do site, com links simples, sem imagem nem script', () => {
    const pastas: string[] = [];
    try {
      const pasta = edicoes(pastas, { 'semana-2026-11-12.json': { itens: [NOTICIA] } });
      const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, noticias: pasta });
      expect(g.problemasFinais.filter((p) => p.includes('noticias'))).toEqual([]);
      const edicao = h(g, 'noticias/semana-2026-11-12.html');
      expect(edicao).toContain('<h1>Resumo da semana: 12 de novembro de 2026</h1>');
      expect(edicao).toContain(`<h2 id="noticia-1">${esc(NOTICIA.titulo)}</h2>`);
      expect(edicao).toContain(esc(NOTICIA.resumo));
      expect(edicao).toContain('Copom e Selic · 11/11/2026 · Agência de Exemplo, por Pessoa de Exemplo.');
      expect(edicao).toContain('<a href="https://noticias.exemplo.test/copom" rel="noopener noreferrer">Ler a matéria completa no site de Agência de Exemplo</a>');
      expect(edicao).toContain(`<p class="rodape-aviso">${esc(AVISO)}</p>`);
      const main = /<main[\s\S]*<\/main>/.exec(edicao)?.[0] ?? '';
      expect(main).not.toMatch(/<img\b|<script\b|<iframe\b/);
      expect(h(g, 'noticias/index.html')).toContain('href="semana-2026-11-12"');
      expect(h(g, 'noticias/index.html')).toContain('<h2 id="resumos">Resumos da semana</h2>');
      expect(edicao).toContain('<a href="./#resumos">Ver todas as edições</a>');
      expect(h(g, 'sobre.html')).toContain('<a href="noticias/">Notícias</a>');
      expect(h(g, 'indicadores/index.html')).toContain('href="../noticias/"');
      const sitemap = h(g, 'sitemap.xml');
      expect(sitemap).toContain('<url><loc>https://exemplo.test/noticias/semana-2026-11-12</loc><lastmod>2026-11-12</lastmod></url>');
      // A lista de notícias, com as notícias desligadas (o padrão), fica fora; o resumo da semana, escrito pelo Clarevo, entra.
      expect(sitemap).not.toContain('<loc>https://exemplo.test/noticias/</loc>');
      expect(h(g, 'noticias/semana-2026-11-12.html')).not.toContain('noindex');
      for (const nome of ['noticias/index.html', 'noticias/semana-2026-11-12.html']) {
        expect(h(g, nome).match(/<h1[\s>]/g)?.length, nome).toBe(1);
        expect(gerador.problemasDeTitulos(h(g, nome)), nome).toEqual([]);
        expect(h(g, nome), nome).not.toMatch(PROIBIDO_TRAVESSAO);
      }
      expect(gerador.linksQuebrados(g.arquivos)).toEqual([]);
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
    }
  });

  it('resumo semanal: o gerador recusa edição com problema (sem --final, aviso; a edição não vira página)', () => {
    const pastas: string[] = [];
    try {
      const casos: [string, Record<string, unknown>, string][] = [
        ['nome fora do padrão', { 'resumo.json': { itens: [NOTICIA] } }, 'o nome precisa ser semana-AAAA-MM-DD.json'],
        ['JSON ilegível', { 'semana-2026-11-12.json': '{ itens' }, 'não é um JSON válido'],
        ['sem notícias', { 'semana-2026-11-12.json': { itens: [] } }, 'pelo menos uma notícia'],
        ['data depois da referência', { [`semana-${DIA_SEGUINTE}.json`]: { itens: [{ ...NOTICIA, data: DIA_SEGUINTE }] } }, 'é depois da data de referência'],
        ['campo faltando', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, autor: '' }] } }, 'falta autor'],
        ['resumo com três frases', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, resumo: 'Uma. Duas. Três.' }] } }, 'mais de duas frases'],
        ['link sem https', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, link: 'http://noticias.exemplo.test/x' }] } }, 'https://'],
        ['tema fora da lista', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, tema: 'acoes' }] } }, 'não é um dos permitidos'],
        ['notícia fora da semana', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, data: '2026-11-01' }] } }, 'não é da semana da edição'],
        ['código de ação', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, titulo: 'PETR4 sobe' }] } }, 'código de ação'],
        ['índice de bolsa', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, resumo: 'O Ibovespa fechou em alta.' }] } }, 'índice de bolsa'],
        ['travessão', { 'semana-2026-11-12.json': { itens: [{ ...NOTICIA, resumo: 'Texto — com travessão.' }] } }, 'travessão'],
      ];
      for (const [nome, arquivos, esperado] of casos) {
        const g = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, noticias: edicoes(pastas, arquivos) });
        expect(g.problemasFinais.join('\n'), nome).toContain(esperado);
        expect(g.avisos.join('\n'), nome).toContain(esperado);
        expect([...g.arquivos.keys()].filter((k) => k.startsWith('noticias/')).sort(), nome).toEqual(NOTICIAS_SEMPRE);
      }
    } finally {
      for (const p of pastas) rmSync(p, { recursive: true, force: true });
    }
  });
});

describe('site público: notícias de fontes públicas (D-117), prontas e desligadas até o advogado', { timeout: 180_000 }, () => {
  const repo = gerarSite();
  const comDominio = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS });
  const h = (g: Gerado, nome: string) => texto(g.arquivos.get(nome));
  const AVISO = 'Conteúdo educativo. Não é recomendação nem análise de valores mobiliários.';
  const main = (html: string) => /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '';

  it('a lista: título, o aviso sem JavaScript com os links para as fontes, os avisos que o script mostra ("Em breve" inclusive) e de onde vêm as notícias', () => {
    const pagina = h(repo, 'noticias/index.html');
    expect(pagina).toContain(`<h1>${esc(NOTICIAS_TEXT.titulo)}</h1>`);
    expect(pagina).toContain('<script src="noticias.js" defer></script>');
    expect(pagina).toContain(`<p class="noticias-estado" data-estado="sem-js">${esc(NOTICIAS_TEXT.semJavaScript)}</p>`);
    for (const [estado, txt] of [['carregando', NOTICIAS_TEXT.carregando], ['em-breve', NOTICIAS_TEXT.emBreve], ['falha', NOTICIAS_TEXT.falha], ['vazia', NOTICIAS_TEXT.vazia]] as const) {
      expect(pagina, estado).toContain(`<p class="noticias-estado" data-estado="${estado}" hidden>${esc(txt)}</p>`);
    }
    for (const f of fontesParaLer()) expect(pagina, f.nome).toContain(`<li><a href="${esc(f.site)}" rel="noopener noreferrer">${esc(f.nome)}</a></li>`);
    expect(pagina).toContain(`<h2 id="de-onde">${esc(NOTICIAS_TEXT.tituloDeOnde)}</h2>`);
    expect(pagina).toContain(esc(NOTICIAS_TEXT.deOnde));
    expect(pagina).toContain('<strong>Banco Central do Brasil</strong></a>: só título, data, link e, quando o feed traz, um resumo curto.');
    expect(pagina).toContain('<strong>Agência Brasil</strong></a>: o texto pode aparecer aqui quando o feed traz a matéria inteira.');
    expect(pagina).toContain('data-endereco-materia="materia" data-ler-aqui="Ler aqui" data-ler-na-fonte="Ler na fonte"');
    expect(pagina).toContain(`<p class="rodape-aviso">${esc(AVISO)}</p>`);
    // Nenhuma notícia vem escrita na página (a lista vem da API) e nada de imagem, iframe ou script de outro site.
    expect(main(pagina)).not.toMatch(/<img\b|<iframe\b|<video\b|<li class="noticia-item"/);
    expect(pagina).not.toMatch(PROIBIDO_TRAVESSAO);
  });

  it('a página de leitura: os lugares do título, da data e da fonte, da autoria, da licença, de "Ver a matéria original" e do texto; fora do mapa do site e sem indexar', () => {
    const pagina = h(comDominio, 'noticias/materia.html');
    expect(pagina).toContain('<meta name="robots" content="noindex">');
    expect(pagina).toContain(`<h1 data-materia-titulo>${esc(NOTICIAS_TEXT.tituloDaMateria)}</h1>`);
    expect(pagina).toContain(`data-materia data-ver-original="${esc(NOTICIAS_TEXT.verOriginal)}"`);
    for (const lugar of ['data-materia-meta', 'data-materia-credito', 'data-materia-licenca', 'data-materia-original', 'data-materia-texto', 'data-materia-original-fim']) expect(pagina, lugar).toMatch(new RegExp(`${lugar} hidden>`));
    expect(pagina).toContain(`data-estado="sem-js">${esc(NOTICIAS_TEXT.materiaSemJavaScript)}</p>`);
    expect(pagina).toContain(`data-estado="em-breve" hidden>${esc(NOTICIAS_TEXT.emBreve)}</p>`);
    expect(pagina).toContain(`data-estado="nao-encontrada" hidden>${esc(NOTICIAS_TEXT.materiaNaoEncontrada)}</p>`);
    expect(pagina).toContain(`<p class="rodape-aviso">${esc(AVISO)}</p>`);
    expect(h(comDominio, 'sitemap.xml')).not.toContain('noticias/materia');
    expect(main(pagina)).not.toMatch(/<img\b|<iframe\b/);
  });

  it('a lista de notícias só entra na busca com as notícias ligadas (noticiasLigadas em scripts/site/config.js, junto com NOTICIAS=ligado na Cloudflare)', () => {
    // Desligadas (o padrão, até a resposta do advogado): a página só diz "Em breve", então fica com noindex e fora do sitemap.
    const config = require(join(ROOT, 'scripts', 'site', 'config.js')) as { ESTADO_DO_PRODUTO: { noticiasLigadas: unknown } };
    expect(config.ESTADO_DO_PRODUTO.noticiasLigadas).toBe(false);
    expect(h(comDominio, 'noticias/index.html')).toContain('<meta name="robots" content="noindex">');
    expect(h(comDominio, 'sitemap.xml')).not.toContain('<loc>https://exemplo.test/noticias/</loc>');
    // Ligadas: a lista entra no sitemap e perde o noindex; a página de leitura continua fora (o texto é da fonte).
    const ligadas = gerarSite({ dados: PREENCHIDOS, referencia: REFERENCIA_DOS_POSTS, estado: { noticiasLigadas: true } });
    expect(h(ligadas, 'noticias/index.html')).not.toContain('noindex');
    expect(h(ligadas, 'noticias/index.html')).toContain('<link rel="canonical" href="https://exemplo.test/noticias/">');
    expect(h(ligadas, 'sitemap.xml')).toContain('<loc>https://exemplo.test/noticias/</loc>');
    expect(h(ligadas, 'sitemap.xml')).not.toContain('noticias/materia');
    expect(h(ligadas, 'noticias/materia.html')).toContain('<meta name="robots" content="noindex">');
    // Só o interruptor muda: o resto do site é o mesmo, e o mapa ganha só a lista.
    const locs = (g: Gerado): string[] => [...(h(g, 'sitemap.xml').match(/<loc>[^<]+<\/loc>/g) ?? [])];
    expect(locs(ligadas).filter((l) => !locs(comDominio).includes(l))).toEqual(['<loc>https://exemplo.test/noticias/</loc>']);
    expect(locs(comDominio).filter((l) => !locs(ligadas).includes(l))).toEqual([]);
    expect(() => gerarSite({ referencia: REFERENCIA_DOS_POSTS, estado: { noticiasLigadas: 'sim' } })).toThrow(/"noticiasLigadas" precisa ser true ou false/);
  });

  it('"Notícias" no rodapé de todas as páginas; o menu principal não muda; as páginas das fontes são os únicos links novos para fora', () => {
    for (const nome of PAGINAS) {
      const rodape = /<footer class="rodape">([\s\S]*?)<\/footer>/.exec(h(repo, nome))?.[1] ?? '';
      expect(rodape, nome).toContain(`<a href="${visto(nome, 'noticias/index.html')}">Notícias</a>`);
      const cabecalho = /<header class="topo">([\s\S]*?)<\/header>/.exec(h(repo, nome))?.[1] ?? '';
      expect(cabecalho, nome).not.toContain('noticias/');
    }
    const hosts = gerador.HOSTS_DE_LINK_PERMITIDOS;
    for (const f of FONTES_NOTICIAS) expect(hosts, f.site).toContain(new URL(f.site).host);
  });

  it('o script das páginas: só pergunta ao próprio site, não grava nada, não carrega imagem e filtra de novo o texto da matéria', () => {
    const script = h(repo, 'noticias/noticias.js');
    expect(script).toBe(readFileSync(join(ROOT, 'site-src', 'noticias', 'noticias.js'), 'utf8'));
    expect(script).toContain("pedir('/api/noticias')");
    expect(script).toContain("pedir('/api/noticias/materia?id=' + id)");
    expect(script).toContain("credentials: 'omit'");
    expect(script).not.toMatch(/https?:\/\/|localStorage|sessionStorage|document\.cookie|innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function|createElement\('img'\)|new Image/);
    expect(script).toContain('new window.DOMParser().parseFromString(d.html');
    expect(script).not.toMatch(/[\u2013\u2014]/);
  });

  it('o worker gravado tem as duas rotas de notícias, desligadas sem a variável NOTICIAS=ligado (uma variável no painel liga)', () => {
    const worker = readFileSync(join(SITE, '_worker.js'), 'utf8');
    expect(worker).toContain("const noticiasLigadas = (env) => umaLinha(env.NOTICIAS).toLowerCase() === 'ligado';");
    expect(worker).toContain("if (!noticiasLigadas(env)) return naoExiste();");
    expect(worker).toContain("if (url.pathname === '/api/noticias') return noticias(request, env, url, 'lista');");
    expect(worker).toContain("if (url.pathname === '/api/noticias/materia') return noticias(request, env, url, 'materia');");
    expect(worker).toContain("redirect: 'manual'");
  });
});

describe('gráfico de recursos do Google Play (scripts/gerar-grafico-loja.js)', () => {
  const arquivo = join(ROOT, 'apps', 'app', 'assets', 'loja', 'grafico-recursos-1024x500.png');

  it('é um PNG de 1024 x 500, RGB de 24 bits (sem canal alfa), com até 1 MB', () => {
    const png = readFileSync(arquivo);
    expect(png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
    expect(png.readUInt32BE(16)).toBe(1024);
    expect(png.readUInt32BE(20)).toBe(500);
    expect(png[24], 'profundidade de bits').toBe(8);
    expect(png[25], 'tipo de cor 2 = RGB, sem alfa').toBe(2);
    expect(png.length).toBeLessThanOrEqual(1024 * 1024);
    expect(png.length).toBeGreaterThan(10_000);
  });

  it('usa a mensagem central aprovada da ficha, o benefício concreto do site, o logotipo reverso oficial e o Resumo da demonstração sem o selo (D-129), sem texto de preço nem selos', () => {
    const script = readFileSync(join(ROOT, 'scripts', 'gerar-grafico-loja.js'), 'utf8');
    expect(script).toContain('clarevo-logotipo-reverso.svg');
    expect(script).toContain('mensagem-central');
    expect(script).toContain('BENEFICIO_DO_INICIO');
    expect(script).toContain('resumo-sem-selo.png');
    expect(script).toContain('<p class="nota">Dados fictícios</p>');
    expect(script).not.toContain('Contas a pagar, cartões, metas e Família');
    expect(existsSync(join(ROOT, 'docs', 'lojas', 'capturas', 'google-play-celular-1080x1920', 'resumo-sem-selo.png'))).toBe(true);
    // Nada importante no centro nem na faixa de baixo ao meio (onde o Google pode sobrepor o botão de vídeo): o script mede e recusa o desenho.
    expect(script).toContain('ZONAS_LIVRES');
    expect(script).toContain('faixa inferior central');
    expect(script).toContain('o desenho invade as zonas livres do gráfico');
    expect(existsSync(join(ROOT, 'docs', 'lojas', 'capturas', 'google-play-celular-1080x1920', '01_resumo.png'))).toBe(true);
    const ficha = readFileSync(join(ROOT, 'docs', 'lojas', 'ficha.md'), 'utf8');
    expect(ficha).toContain('Mais clareza para decidir');
    expect(ficha).not.toContain('Organize seu mês e aprenda');
    const textoDoGrafico = [...script.matchAll(/<(?:h1|p)>([^<]*)<\/p>|<h1>([^<]*)<\/h1>/g)].map((m) => m[1] ?? m[2]).join(' ');
    expect(textoDoGrafico).not.toMatch(/gr[áa]tis|melhor|baixe|download|R\$|ranking|#1|\bn[úu]mero 1\b/i);
  });
});

