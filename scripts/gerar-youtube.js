#!/usr/bin/env node
/**
 * Vídeos animados para o canal do Clarevo no YouTube (D-130, item 6). Conteúdo em `scripts/youtube/videos.js`, tirado dos temas de
 * Aprender (fonte, data de revisão e exemplo testado no `packages/core`).
 *
 * Como sai: cada cena é desenhada em HTML (1920 x 1080, cores e fonte da marca: DM Sans, como nas artes do Canva, e o logotipo de
 * `docs/marca/`), e o vídeo é montado quadro a quadro: para cada instante, a página calcula a posição de cada elemento e o Chromium
 * tira a foto. Nada depende do relógio, então o vídeo sai igual em toda máquina e nenhum quadro se perde. As telas do app são capturas
 * da demonstração (`docs/telas/`, dados fictícios, etiqueta "Demonstração"), sem redesenhar. Sem IA, sem voz gerada e sem trilha: a
 * narração sugerida vira a legenda (.srt) e o roteiro para gravar a voz (Enzo ou Elis), e a trilha entra na edição, com direitos de uso.
 *
 * Uso:
 *   node scripts/gerar-youtube.js --saida <pasta>      gera todos os vídeos (padrão: <pasta temporária>/clarevo-youtube)
 *   node scripts/gerar-youtube.js --so y01             só estes
 *   node scripts/gerar-youtube.js --rascunho           12 quadros por segundo, para conferir rápido
 * Ambiente: CHROMIUM_PATH (outro Chromium) e FFMPEG (padrão /usr/bin/ffmpeg ou o do PATH).
 *
 * Tipos de cena: abertura, lista, exemplo (lista de valores e o total), compara (dois preços lado a lado), taxa (um percentual grande),
 * citacao (frase com a fonte), tela (captura da demonstração num aparelho) e fechamento.
 *
 * Saída por vídeo: <slug>.mp4 (H.264, 1920 x 1080, 25 quadros por segundo, sem áudio), <slug>.srt (a narração), <slug>-capa.png
 * (1280 x 720, a miniatura do YouTube), <slug>-roteiro.md (narração por cena, com o tempo, para gravar a voz), <slug>-descricao.txt
 * (título, descrição, capítulos e fontes) e <slug>-montagem.png (um quadro de cada cena). Mídia não vai para o repositório.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/opt/pw-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
const { chromium } = require('playwright');
const { catalogo } = require('./site/catalogo');
const { videos } = require('./youtube/videos');

const RAIZ = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const opcao = (nome) => { const i = argv.indexOf(nome); return i >= 0 ? argv[i + 1] : null; };
const SAIDA = path.resolve(opcao('--saida') || path.join(os.tmpdir(), 'clarevo-youtube'));
const SO = opcao('--so') ? opcao('--so').split(',').map((s) => s.trim()) : null;
const FPS = argv.includes('--rascunho') ? 12 : 25;
const FFMPEG = process.env.FFMPEG || (fs.existsSync('/usr/bin/ffmpeg') ? '/usr/bin/ffmpeg' : 'ffmpeg');
const W = 1920;
const H = 1080;
const CARACTERES_POR_SEGUNDO = 15;
/** Travessão, meio-travessão, a expressão que o CLAUDE.md proíbe, a marca no masculino e palavras que o app não diz. */
// D-134 (30/11/2026): a marca é masculina ("o Clarevo"); o feminino é que fica fora das regras.
const PROIBIDO = /[—–]|faz(er|endo|ia)? sentido|(?<![\p{L}\p{N}_])(a|da|na|pela|à|uma) Clarevo(?![\p{L}\p{N}_])|\bsaldo\b|economi[zs]|enriquec/iu;

// "R$" fica grudado no valor também na tela (espaço inseparável), para o título nunca partir "R$" e "50,00" em duas linhas.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/R\$ /g, () => 'R$&nbsp;');
const arquivoUrl = (rel) => `file://${path.join(RAIZ, rel)}`;
const executar = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${cmd} falhou: ${r.stderr || r.stdout}`);
  return r.stdout;
};

/** Duração de cada cena: o tempo de dizer a narração com calma, mais uma folga para ler a tela. */
function tempos(video) {
  let t = 0;
  return video.cenas.map((c) => {
    const dur = Math.max(c.min || 5, c.narracao.length / CARACTERES_POR_SEGUNDO + 1.6);
    const cena = { ...c, ini: t, dur };
    t += dur;
    return cena;
  });
}

const CSS = `
@font-face { font-family: 'DM Sans'; src: url('${arquivoUrl('scripts/instagram/fontes/DMSans-variavel.ttf')}') format('truetype'); font-weight: 100 1000; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #2457F5; font-family: 'DM Sans', sans-serif; color: #17223B; }
.cena { position: absolute; inset: 0; opacity: 0; }
.azul { background: #2457F5; color: #fff; }
.claro { background: #F7F9FD; }
.lima { background: #D4F05B; }
.el { will-change: transform, opacity; }
.logo { position: absolute; right: 90px; bottom: 70px; height: 54px; }
.rotulo { position: absolute; left: 140px; top: 120px; font-size: 34px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; color: #fff; }
.claro .rotulo { color: #2457F5; }
.lima .rotulo { color: #17223B; }
.titulo { position: absolute; left: 140px; top: 200px; width: 1500px; font-size: 96px; font-weight: 700; line-height: 1.08; }
.sub { position: absolute; left: 140px; top: 560px; width: 1300px; font-size: 48px; font-weight: 400; line-height: 1.3; }
.traco { position: absolute; left: 140px; top: 500px; height: 12px; width: 170px; background: #D4F05B; border-radius: 6px; transform-origin: left center; }
.chips { position: absolute; left: 140px; top: 560px; display: flex; gap: 28px; flex-wrap: wrap; width: 1600px; }
.chip { font-size: 56px; font-weight: 700; padding: 26px 46px; border-radius: 999px; background: #fff; color: #2457F5; }
.claro .chip { background: #2457F5; color: #fff; }
.colunas { position: absolute; left: 140px; top: 330px; width: 1640px; display: flex; gap: 90px; }
.linhas { width: 760px; }
.linha { display: flex; justify-content: space-between; font-size: 46px; padding: 22px 0; border-bottom: 3px solid #DCE3F2; }
.linha b { font-weight: 700; }
.totais { flex: 1; display: flex; flex-direction: column; gap: 34px; justify-content: center; }
.total { font-size: 40px; }
.total b { display: block; font-size: 104px; font-weight: 700; color: #2457F5; line-height: 1.05; }
.pilula { align-self: flex-start; font-size: 54px; font-weight: 700; padding: 20px 40px; border-radius: 26px; background: #D4F05B; color: #17223B; }
.rodape { position: absolute; left: 140px; bottom: 80px; width: 1400px; font-size: 28px; color: #5B6785; }
.azul .rodape { color: #DCE6FF; }
.citacao { position: absolute; left: 140px; top: 520px; width: 1360px; font-size: 52px; line-height: 1.32; padding-left: 44px; border-left: 12px solid #D4F05B; }
.claro .citacao { border-left-color: #2457F5; }
.texto-tela { position: absolute; left: 140px; top: 470px; width: 900px; font-size: 46px; line-height: 1.35; }
.titulo.estreito { width: 960px; font-size: 84px; }
.aparelho { position: absolute; right: 200px; top: 70px; width: 452px; height: 940px; border-radius: 54px; background: #17223B; padding: 18px; box-shadow: 0 30px 80px rgba(23,34,59,.28); }
.vidro { position: relative; width: 100%; height: 100%; border-radius: 38px; overflow: hidden; background: #fff; }
.vidro img { position: absolute; left: 0; top: 0; width: 100%; }
.realce { position: absolute; left: 10px; right: 10px; border: 5px solid #D4F05B; border-radius: 22px; box-shadow: 0 0 0 4000px rgba(23,34,59,.35); }
.nota { position: absolute; right: 126px; top: 1026px; width: 600px; text-align: center; font-size: 24px; color: #5B6785; white-space: nowrap; }
.cartoes { position: absolute; left: 140px; top: 360px; width: 1640px; display: flex; gap: 60px; align-items: stretch; }
.cartao { flex: 1; background: #fff; border-radius: 36px; padding: 46px 54px; box-shadow: 0 16px 50px rgba(23,34,59,.10); }
.cartao span { display: block; font-size: 38px; color: #5B6785; }
.cartao b { display: block; font-size: 92px; font-weight: 700; color: #17223B; margin: 18px 0 10px; }
.cartao i { display: block; font-style: normal; font-size: 40px; color: #17223B; }
.cartao.destaque { background: #2457F5; }
.cartao.destaque span, .cartao.destaque b, .cartao.destaque i { color: #fff; }
.diferenca { position: absolute; left: 140px; top: 780px; font-size: 56px; font-weight: 700; padding: 22px 44px; border-radius: 26px; background: #D4F05B; color: #17223B; }
.taxa { position: absolute; left: 140px; top: 420px; font-size: 150px; font-weight: 800; line-height: 1; color: #fff; }
.claro .taxa { color: #2457F5; }
.taxa-extra { position: absolute; left: 146px; top: 600px; font-size: 56px; font-weight: 700; color: #D4F05B; }
.claro .taxa-extra { color: #17223B; }
.taxa-texto { position: absolute; left: 146px; top: 720px; width: 1300px; font-size: 44px; line-height: 1.35; }
.fecho { position: absolute; left: 140px; top: 260px; width: 1500px; font-size: 92px; font-weight: 700; line-height: 1.1; }
.convite { position: absolute; left: 140px; top: 640px; font-size: 54px; font-weight: 700; padding: 26px 48px; border-radius: 28px; background: #D4F05B; color: #17223B; }
`;

/** O HTML de uma cena. Cada elemento animado tem `data-in` (segundos a partir do começo da cena) e `data-fx`. */
function htmlCena(c, i) {
  const el = (classe, conteudo, entrada, fx = 'sobe', extra = '') => `<div class="el ${classe}" data-in="${entrada}" data-fx="${fx}" ${extra}>${conteudo}</div>`;
  const logo = (reverso) => `<img class="logo" src="${arquivoUrl(`docs/marca/${reverso ? 'clarevo-logotipo-reverso.svg' : 'clarevo-logotipo.svg'}`)}" alt="">`;
  const abre = (tema) => `<section class="cena ${tema}" data-i="${i}" data-ini="${c.ini}" data-dur="${c.dur}">`;
  switch (c.tipo) {
    case 'abertura':
      return `${abre('azul')}${el('rotulo', esc(c.rotulo), 0.3)}${el('titulo', esc(c.titulo), 0.5, 'sobe')}${el('traco', '', 1.1, 'barra')}${el('sub', esc(c.sub), 1.6)}${logo(true)}</section>`;
    case 'lista':
      return `${abre('claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo', esc(c.titulo), 0.4)}<div class="chips">${c.itens.map((t, k) => el('chip', esc(t), 1.4 + k * 0.45, 'zoom')).join('')}</div>${logo(false)}</section>`;
    case 'exemplo': {
      const linhas = c.itens.map((it, k) => el('linha', `<span>${esc(it.nome)}</span><b>${esc(it.valor)}</b>`, 0.9 + k * 0.7)).join('');
      const t0 = 0.9 + c.itens.length * 0.7 + 0.4;
      return `${abre('claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo', esc(c.titulo), 0.3, 'sobe', 'style="font-size:76px"')}<div class="colunas"><div class="linhas">${linhas}</div><div class="totais">${el('total', `${esc(c.totalNome || 'No ano')}<b data-conta="${esc(c.ano)}">${esc(c.ano)}</b>`, t0, 'conta')}${el('pilula', esc(c.pilula || `${c.mes} por mês`), t0 + 1.8, 'zoom')}</div></div>${el('rodape', esc(c.rodape), 1.2, 'fade')}${logo(false)}</section>`;
    }
    case 'compara':
      return `${abre('claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo', esc(c.titulo), 0.3, 'sobe', 'style="font-size:76px"')}<div class="cartoes">${el('cartao', `<span>${esc(c.esquerda.nome)}</span><b>${esc(c.esquerda.valor)}</b><i>${esc(c.esquerda.total)}</i>`, 1.0, 'sobe')}${el('cartao destaque', `<span>${esc(c.direita.nome)}</span><b>${esc(c.direita.valor)}</b><i>${esc(c.direita.total)}</i>`, 2.0, 'sobe')}</div>${el('diferenca', esc(c.diferenca), 3.4, 'zoom')}${el('rodape', esc(c.rodape), 1.2, 'fade')}${logo(false)}</section>`;
    case 'taxa':
      return `${abre(i % 2 ? 'azul' : 'claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo', esc(c.titulo), 0.3, 'sobe', 'style="font-size:64px;width:1600px"')}${el('taxa', esc(c.valor), 1.1, 'zoom')}${el('taxa-extra', esc(c.extra), 1.8)}${el('taxa-texto', esc(c.texto), 2.6)}${el('rodape', esc(c.rodape), 1.4, 'fade')}${logo(i % 2 === 1)}</section>`;
    case 'citacao':
      return `${abre(i % 2 ? 'azul' : 'claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo', esc(c.titulo), 0.4, 'sobe', 'style="font-size:80px;width:1550px"')}${el('citacao', esc(c.texto), 1.3)}${el('rodape', esc(c.fonte), 1.8, 'fade')}${logo(i % 2 === 1)}</section>`;
    case 'tela': {
      // A imagem é a captura de 780 px de largura (390 pontos a 2x); no aparelho ela ocupa 416 px, então a escala é 416 / 780.
      const escala = 416 / 780;
      const topo = c.destaque.topo * escala;
      const altura = c.destaque.altura * escala;
      return `${abre('claro')}${el('rotulo', esc(c.rotulo), 0.2)}${el('titulo estreito', esc(c.titulo), 0.4)}${el('texto-tela', esc(c.texto), 1.2)}
        ${el('aparelho', `<div class="vidro"><img src="${arquivoUrl(c.imagem)}" alt=""><div class="el realce" data-in="2.2" data-fx="fade" style="top:${topo}px;height:${altura}px"></div></div>`, 0.5, 'direita')}
        ${el('nota', esc(c.nota), 1.0, 'fade')}</section>`;
    }
    case 'fechamento':
      return `${abre('azul')}${el('fecho', esc(c.titulo), 0.3)}${el('convite', esc(c.convite), 1.5, 'zoom')}${logo(true)}</section>`;
    default:
      throw new Error(`tipo de cena desconhecido: ${c.tipo}`);
  }
}

function htmlCapa(video) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
    .capa-t { position:absolute; left:110px; top:150px; width:1600px; font-size:${video.capa.tamanho || 168}px; font-weight:800; line-height:1.0; color:#fff; }
    .capa-c { position:absolute; left:110px; top:640px; display:flex; gap:26px; }
    .capa-c span { font-size:64px; font-weight:700; padding:24px 44px; border-radius:999px; background:#D4F05B; color:#17223B; }
    .capa-r { position:absolute; left:114px; top:560px; font-size:40px; font-weight:700; letter-spacing:.6px; text-transform:uppercase; color:#fff; }
  </style></head><body class="azul"><div class="capa-t">${esc(video.capa.titulo)}</div>${video.capa.rotulo ? `<div class="capa-r">${esc(video.capa.rotulo)}</div>` : ''}<div class="capa-c">${video.capa.chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
  <img class="logo" style="height:80px" src="${arquivoUrl('docs/marca/clarevo-logotipo-reverso.svg')}" alt=""></body></html>`;
}

/** Roda na página: põe cada cena e cada elemento no estado do instante `t` (segundos). */
function desenhar(t) {
  const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
  const cenas = [...document.querySelectorAll('.cena')];
  for (const s of cenas) {
    const ini = Number(s.dataset.ini);
    const dur = Number(s.dataset.dur);
    const i = Number(s.dataset.i);
    const local = t - ini;
    // A cena seguinte entra por cima, aparecendo aos poucos; a de baixo fica inteira até a de cima cobrir tudo.
    let op = 0;
    if (local >= 0 && local <= dur + 0.45) op = i === 0 ? 1 : Math.min(1, local / 0.45);
    s.style.opacity = String(op);
    s.style.zIndex = String(i);
    if (op === 0) continue;
    for (const e of s.querySelectorAll('.el')) {
      const p = suave((local - Number(e.dataset.in)) / 0.7);
      const fx = e.dataset.fx;
      e.style.opacity = String(p);
      if (fx === 'sobe') e.style.transform = `translateY(${(1 - p) * 46}px)`;
      else if (fx === 'zoom') e.style.transform = `scale(${0.82 + 0.18 * p})`;
      else if (fx === 'direita') e.style.transform = `translateX(${(1 - p) * 140}px)`;
      else if (fx === 'barra') { e.style.opacity = '1'; e.style.transform = `scaleX(${p})`; }
      else if (fx === 'conta') {
        const b = e.querySelector('[data-conta]');
        const alvo = Number(b.dataset.conta.replace(/[^\d]/g, ''));
        const q = suave((local - Number(e.dataset.in)) / 1.6);
        const v = Math.round((alvo * q) / 100) * 100;
        b.textContent = `R$\u00a0${(v / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
    }
    // A tela do app desce devagar enquanto a cena fica no ar, sem passar do fim da captura.
    const img = s.querySelector('.vidro img');
    if (img) {
      const vidro = img.parentElement;
      const max = Math.max(0, img.offsetHeight - vidro.clientHeight);
      const desce = Math.min(max, 90) * suave(Math.max(0, local - 3) / Math.max(1, dur - 4));
      img.style.transform = `translateY(${-desce}px)`;
      const r = s.querySelector('.realce');
      if (r) r.style.marginTop = `${-desce}px`;
    }
  }
}

function tempoSrt(s) {
  const ms = Math.round(s * 1000);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
}

/** Quebra a narração em legendas de até duas linhas de 42 caracteres, repartindo o tempo da cena pelo tamanho do texto. */
function partirLegenda(palavras, max) {
  const juntar = (limite) => {
    const out = [];
    let atual = '';
    for (const w of palavras) {
      if (atual && `${atual} ${w}`.length > limite) { out.push(atual); atual = w; } else atual = atual ? `${atual} ${w}` : w;
    }
    if (atual) out.push(atual);
    return out;
  };
  const simples = juntar(max);
  if (simples.length < 2) return simples;
  const alvo = Math.ceil(palavras.join(' ').length / simples.length);
  // Tenta um limite perto do tamanho médio; fica com ele só se não aumentar o número de partes nem passar do máximo.
  for (let limite = alvo; limite < max; limite++) {
    const p = juntar(limite);
    if (p.length === simples.length && p.every((x) => x.length <= max)) return p;
  }
  return simples;
}

function legendas(cenas) {
  const cues = [];
  for (const c of cenas) {
    // "R$" fica grudado no valor (espaço inseparável), para a legenda nunca partir o número em duas linhas.
    // "R$" e as palavras curtas (artigos e preposições) ficam grudados na palavra seguinte (espaço inseparável), para a legenda nunca
    // partir o número nem deixar "o" numa linha e "Clarevo" na outra.
    const palavras = c.narracao
      .replace(/R\$ /g, 'R$\u00a0')
      .replace(/(?<=^|[\s(])(o|a|os|as|do|da|dos|das|no|na|nos|nas|de|ao|à|um|uma|e|em) +/giu, '$1\u00a0')
      .split(/ +/);
    // Partes de tamanho parecido (até 84 caracteres), para não sobrar um pedaço curto, como "lazer.", que some da tela em meio segundo.
    const partes = partirLegenda(palavras, 84);
    const total = partes.reduce((s, x) => s + x.length, 0);
    const util = c.dur - 0.5;
    let t = c.ini + 0.3;
    for (const x of partes) {
      const d = util * (x.length / total);
      const meio = x.length > 42 ? x.lastIndexOf(' ', Math.ceil(x.length / 2) + 6) : -1;
      cues.push({ ini: t, fim: t + d - 0.05, texto: meio > 0 ? `${x.slice(0, meio)}\n${x.slice(meio + 1)}` : x });
      t += d;
    }
  }
  return cues.map((q, i) => `${i + 1}\n${tempoSrt(q.ini)} --> ${tempoSrt(q.fim)}\n${q.texto}\n`).join('\n');
}

/**
 * Os capítulos da descrição. O YouTube só mostra capítulos com pelo menos 10 segundos cada e o primeiro em 0:00: uma cena curta entra
 * no capítulo anterior, e a última cena curta fica no capítulo de antes.
 */
function capitulos(cenas, duracao) {
  const lista = [];
  for (const c of cenas) {
    const nome = c.rotulo || 'Para fechar';
    if (!lista.length) { lista.push({ ini: 0, nome }); continue; }
    if (c.ini - lista[lista.length - 1].ini >= 10 && duracao - c.ini >= 10) lista.push({ ini: c.ini, nome });
  }
  return lista;
}

function conferir(video, cenas) {
  const textos = [video.titulo, ...video.descricao, ...cenas.flatMap((c) => [c.titulo, c.sub, c.texto, c.narracao, c.convite, c.rotulo, c.rodape, c.nota].filter(Boolean))];
  for (const t of textos) if (PROIBIDO.test(t)) throw new Error(`${video.id}: texto fora das regras: ${t}`);
  // Miniatura com número (R$ ou %) também diz que o exemplo é fictício.
  if (/R\$|%/.test(video.capa.chips.join(' ')) && !/fictíci/i.test(video.capa.rotulo || '')) throw new Error(`${video.id}: a miniatura tem números e precisa dizer que o exemplo é fictício`);
  // Toda cena com número (exemplo, comparação, taxa) diz na tela que o exemplo é fictício.
  for (const c of cenas.filter((x) => ['exemplo', 'compara', 'taxa'].includes(x.tipo))) {
    if (!/fictíci/i.test(`${c.rotulo} ${c.rodape}`)) throw new Error(`${video.id}: a cena "${c.rotulo}" tem números e precisa dizer que o exemplo é fictício`);
  }
  for (const c of cenas.filter((x) => x.tipo === 'tela')) {
    if (!c.imagem.startsWith('docs/telas/') || !fs.existsSync(path.join(RAIZ, c.imagem))) throw new Error(`${video.id}: a tela precisa ser uma captura da demonstração em docs/telas: ${c.imagem}`);
    if (!/demonstra/i.test(c.nota)) throw new Error(`${video.id}: a tela precisa dizer que é da demonstração`);
  }
}

async function gerar(browser, video) {
  const cenas = tempos(video);
  conferir(video, cenas);
  const duracao = cenas.reduce((s, c) => s + c.dur, 0);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${cenas.map(htmlCena).join('\n')}</body></html>`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `clarevo-youtube-${video.id}-`));
  const pagina = path.join(dir, 'video.html');
  fs.writeFileSync(pagina, html);
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(`file://${pagina}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const n = Math.ceil(duracao * FPS);
  for (let q = 0; q < n; q++) {
    await p.evaluate(desenhar, q / FPS);
    await p.screenshot({ path: path.join(dir, `q${String(q).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  // Um quadro de cada cena (no meio dela) para a montagem de conferência.
  const quadros = [];
  for (const c of cenas) {
    await p.evaluate(desenhar, c.ini + c.dur * 0.75);
    const a = path.join(dir, `cena-${quadros.length}.png`);
    await p.screenshot({ path: a });
    quadros.push(a);
  }
  // A capa (miniatura do YouTube, 1280 x 720).
  const capaHtml = path.join(dir, 'capa.html');
  fs.writeFileSync(capaHtml, htmlCapa(video));
  await p.goto(`file://${capaHtml}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  const capaGrande = path.join(dir, 'capa.png');
  await p.screenshot({ path: capaGrande });
  await ctx.close();

  const mp4 = path.join(SAIDA, `${video.slug}.mp4`);
  executar(FFMPEG, ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'q%06d.jpg'),
    '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-r', String(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-metadata', `title=Clarevo: ${video.titulo}`, '-movflags', '+faststart', mp4]);
  executar(FFMPEG, ['-y', '-v', 'error', '-i', capaGrande, '-vf', 'scale=1280:720:flags=lanczos', path.join(SAIDA, `${video.slug}-capa.png`)]);
  executar(FFMPEG, ['-y', '-v', 'error', ...quadros.flatMap((a) => ['-i', a]), '-filter_complex',
    `${quadros.map((_, i) => `[${i}:v]scale=480:270[m${i}]`).join(';')};${quadros.map((_, i) => `[m${i}]`).join('')}xstack=inputs=${quadros.length}:layout=${quadros.map((_, i) => `${(i % 4) * 480}_${Math.floor(i / 4) * 270}`).join('|')}`,
    path.join(SAIDA, `${video.slug}-montagem.png`)]);
  fs.writeFileSync(path.join(SAIDA, `${video.slug}.srt`), legendas(cenas));
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const mmssFim = (s) => mmss(Math.ceil(s));
  fs.writeFileSync(path.join(SAIDA, `${video.slug}-roteiro.md`), [
    `# ${video.titulo}`, '',
    `Duração: ${mmssFim(duracao)}. Grave a voz cena por cena, no ritmo da legenda; se uma fala passar do tempo, avise que o vídeo se ajusta.`, '',
    ...cenas.map((c, i) => `**Cena ${i + 1} (${mmss(c.ini)} a ${mmss(c.ini + c.dur)})**\n\n${c.narracao}\n`),
  ].join('\n'));
  fs.writeFileSync(path.join(SAIDA, `${video.slug}-descricao.txt`), [
    `TÍTULO: ${video.titulo}`, '', 'DESCRIÇÃO:', ...video.descricao, '', 'CAPÍTULOS:',
    ...capitulos(cenas, duracao).map((c) => `${mmss(c.ini)} ${c.nome}`), '', 'FONTES:', ...video.fontes,
  ].join('\n'));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${video.id}: ${path.basename(mp4)} (${duracao.toFixed(1)} s, ${n} quadros, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB)`);
}

async function main() {
  fs.mkdirSync(SAIDA, { recursive: true });
  const lista = videos(catalogo()).filter((v) => !SO || SO.includes(v.id));
  if (!lista.length) throw new Error('nenhum vídeo escolhido');
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const v of lista) await gerar(browser, v);
  } finally {
    await browser.close();
  }
  console.log(`Pronto: ${SAIDA}`);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });

module.exports = { tempos, legendas, conferir, capitulos, PROIBIDO, esc };
