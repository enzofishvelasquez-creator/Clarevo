/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { topicBySlug } from '../src';

/**
 * D-134 (30/11/2026, substitui a D-068): a marca é tratada no masculino em tudo o que a pessoa lê. "O Clarevo", "do Clarevo", "no Clarevo",
 * "ao Clarevo", "pelo Clarevo", com a concordância ("o Clarevo é gratuito"). Este teste varre os textos públicos (app, catálogo de Aprender e
 * guia, site e suas fontes, ficha e privacidade das lojas, `app.json`, página de abertura da web) e recusa o artigo, a preposição contraída ou
 * o pronome no feminino diante de "Clarevo". Comentários de código ficam de fora (não vão para o público), assim como o nome dos arquivos e os
 * identificadores (o tema `o-que-a-clarevo-nao-faz` mantém o endereço).
 *
 * Os textos jurídicos (`docs/legal`: Termos, Política, Exclusão de conta e Versões) estão com o advogado e continuam no feminino até ele
 * aplicar a troca (pendência B15): ficam fora da varredura, assim como as páginas do site geradas deles.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/**
 * Início de palavra que conhece acento: `\b` do JavaScript trata "ã" como fora da palavra. A busca olha para trás por qualquer letra ou
 * número Unicode.
 */
const INICIO = '(?<![\\p{L}\\p{N}_])';
const FEMININO = new RegExp(
  `${INICIO}(?:a|A|da|Da|na|Na|à|À|pela|Pela|uma|Uma|numa|Numa|sua|Sua|nossa|Nossa|esta|Esta|essa|Essa|aquela|Aquela|desta|Desta|nesta|Nesta|dessa|nessa|DA|NA|PELA)\\s+(?:Clarevo|CLAREVO)(?![\\p{L}\\p{N}_])`,
  'gu',
);

/**
 * Concordância comum depois de "o Clarevo é ...": o adjetivo ou particípio no feminino ("o Clarevo é gratuita", "está aberta"). Só aceita,
 * entre o verbo e a palavra, advérbios e intensificadores; "o Clarevo é uma ferramenta gratuita" concorda com "ferramenta" e fica de fora.
 */
const ADVERBIOS = 'não|nunca|sempre|bem|muito|mais|menos|totalmente|completamente|só|apenas|ainda|também|já|realmente|100%';
const ADJETIVOS_FEMININOS =
  'apoiada|gratuita|pensada|feita|criada|desenvolvida|projetada|mantida|oferecida|paga|segura|conectada|ligada|certificada|autorizada|' +
  'regulada|vinculada|patrocinada|financiada|recomendada|aprovada|indicada|protegida|limitada|ilimitada|obrigada|cobrada|ofertada|gerida|' +
  'administrada|operada|controlada|lançada|publicada|construída|organizada|preparada|planejada|voltada|dedicada|focada|baseada|pronta|' +
  'aberta|fechada|nova|pequena';
const DISCORDANCIA = new RegExp(
  `${INICIO}(?:o|O)\\s+Clarevo\\s+(?:(?:${ADVERBIOS})\\s+)*(?:é|era|foi|está|estava|fica|ficou|será|seria|continua|segue|permanece|nasceu|vem|segue sendo|está sendo)\\s+(?:(?:${ADVERBIOS})\\s+)*(?:${ADJETIVOS_FEMININOS})(?![\\p{L}\\p{N}_])`,
  'gu',
);

function arquivos(dir: string, extensoes: string[], ignorar: RegExp = /node_modules|\/dist\/|\/\.expo\//): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (ignorar.test(caminho)) continue;
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho, extensoes, ignorar));
    else if (extensoes.includes(extname(nome))) saida.push(caminho);
  }
  return saida;
}

const ehComentario = (linha: string) => /^\s*(\/\/|\*|\/\*|\{\/\*)/.test(linha);

function achados(caminho: string): string[] {
  const codigo = ['.ts', '.tsx', '.js', '.cjs', '.mjs', '.css'].includes(extname(caminho));
  const linhas = readFileSync(caminho, 'utf8').split('\n');
  const saida: string[] = [];
  linhas.forEach((linha, i) => {
    if (codigo && ehComentario(linha)) return;
    for (const re of [FEMININO, DISCORDANCIA]) for (const m of linha.matchAll(re)) saida.push(`${relative(ROOT, caminho)}:${i + 1}: "${m[0]}"`);
  });
  return saida;
}

/** As páginas do site geradas dos textos jurídicos (`docs/legal`), que continuam no feminino até o advogado (pendência B15). */
const PAGINAS_JURIDICAS = /^site\/(termos|privacidade|excluir-conta|versoes)\.html$/;

describe('a marca no masculino (D-134)', () => {
  const lista: [string, string[]][] = [
    ['packages/core/src', ['.ts']],
    ['apps/app/src', ['.ts', '.tsx']],
    ['site-src', ['.md', '.js', '.css']],
    ['scripts/site', ['.js']],
    ['docs/lojas', ['.md']],
  ];

  it.each(lista)('%s não trata o Clarevo no feminino', (pasta, extensoes) => {
    const todos = arquivos(join(ROOT, pasta), extensoes).flatMap(achados);
    expect(todos).toEqual([]);
  });

  it('app.json, a página de abertura da web e os scripts que geram o site e as imagens não tratam o Clarevo no feminino', () => {
    const arquivosAvulsos = [
      'apps/app/app.json',
      'apps/app/public/index.html',
      'apps/app/widget.config.js',
      'scripts/gerar-site.js',
      'scripts/gerar-og-site.js',
      'scripts/gerar-grafico-loja.js',
      'scripts/gerar-marca-imprensa.js',
      'scripts/gravar-redes.js',
      'scripts/video-demonstracao.js',
      'docs/manual/index.html',
    ];
    expect(arquivosAvulsos.flatMap((a) => achados(join(ROOT, a)))).toEqual([]);
  });

  it('o manual de uso para compartilhar (docs/manual/index.html, gerado do guia por `npm run manual`) está em dia e no masculino', () => {
    const manual = readFileSync(join(ROOT, 'docs', 'manual', 'index.html'), 'utf8');
    expect(manual).toMatch(/do Clarevo, com dados fictícios/);
    expect(manual.match(/Clarevo/g)!.length).toBeGreaterThan(20);
    expect(achados(join(ROOT, 'docs', 'manual', 'index.html'))).toEqual([]);
  });

  it('o tema do que o Clarevo não faz mantém o endereço de antes, com o título no masculino, e o apelido também abre o tema (topicBySlug)', () => {
    const tema = topicBySlug('o-que-a-clarevo-nao-faz');
    expect(tema?.slug).toBe('o-que-a-clarevo-nao-faz');
    expect(tema?.title).toBe('O Clarevo se conecta ao meu banco ou indica investimentos?');
    expect(topicBySlug('o-que-o-clarevo-nao-faz')?.slug).toBe('o-que-a-clarevo-nao-faz');
  });

  it('o detector acerta: pega o feminino e a discordância comum, e não acusa palavra acentuada nem concordância certa', () => {
    const acha = (texto: string) => [...texto.matchAll(FEMININO), ...texto.matchAll(DISCORDANCIA)].map((m) => m[0]);
    // Pega.
    expect(acha('Abra a Clarevo.')).toEqual(['a Clarevo']);
    expect(acha('Você usa na Clarevo e pela Clarevo.')).toEqual(['na Clarevo', 'pela Clarevo']);
    expect(acha('Dê boas-vindas à Clarevo.')).toEqual(['à Clarevo']);
    expect(acha('O QUE VOCÊ FAZ NA CLAREVO')).toEqual(['NA CLAREVO']);
    for (const adj of ['apoiada', 'gratuita', 'pensada', 'feita', 'criada', 'aberta']) expect(acha(`O Clarevo é ${adj} por gente.`), adj).toHaveLength(1);
    expect(acha('O Clarevo não é gratuita.')).toHaveLength(1);
    expect(acha('O Clarevo foi criada em 2026.')).toHaveLength(1);
    expect(acha('O Clarevo está sempre pronta.')).toHaveLength(1);
    // Não pega: palavra acentuada antes de "Clarevo" ("\\b" não conhece acento), o masculino certo, o substantivo feminino que vem depois.
    expect(acha('Está no mês? Já Clarevo.')).toEqual([]);
    expect(acha('Só a Clarevox existe.')).toEqual([]);
    expect(acha('O Clarevo é gratuito, apoiado por um app e feito no Brasil.')).toEqual([]);
    expect(acha('O Clarevo é uma ferramenta gratuita e uma forma pensada para o mês.')).toEqual([]);
    expect(acha('O app do Clarevo é gratuito, e a assinatura do Clarevo é paga.')).toEqual([]);
    expect(acha('O Clarevo não é banco, nem corretora, nem um produto financeiro.')).toEqual([]);
  });

  it('o site gerado (páginas, scripts e dados) também não, fora as páginas dos textos jurídicos, e a ficha das lojas usa o título no masculino', () => {
    const gerados = arquivos(join(ROOT, 'site'), ['.html', '.js', '.json', '.xml', '.css', '.txt'])
      .filter((c) => !PAGINAS_JURIDICAS.test(relative(ROOT, c)))
      .flatMap(achados);
    expect(gerados).toEqual([]);
    const ficha = readFileSync(join(ROOT, 'docs', 'lojas', 'ficha.md'), 'utf8');
    expect(ficha).not.toMatch(/O QUE VOCÊ FAZ NA CLAREVO/);
    expect(ficha).toContain('O QUE VOCÊ FAZ NO CLAREVO');
  });

  it('enquanto o advogado não aplica a troca (B15), só as páginas dos textos jurídicos ainda falam no feminino', () => {
    // Quando o texto final chegar no masculino, esta conferência falha de propósito: aí é tirar a exceção acima e este teste.
    const juridicas = arquivos(join(ROOT, 'site'), ['.html']).filter((c) => PAGINAS_JURIDICAS.test(relative(ROOT, c)));
    expect(juridicas.length).toBe(4);
    expect(juridicas.some((c) => achados(c).length > 0)).toBe(true);
  });
});
