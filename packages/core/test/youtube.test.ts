/// <reference types="node" />
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Vídeos animados do YouTube (D-130, item 6): a parte sem navegador de `scripts/gerar-youtube.js`. Confere que o conteúdo sai dos temas
 * de Aprender (o exemplo do Y01 fecha a conta e o vídeo falha se o tema mudar), que nenhum texto quebra as regras de redação, que a tela
 * do app é captura da demonstração e que a legenda acompanha as cenas.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(import.meta.url);

type Cena = { tipo: string; narracao: string; ini: number; dur: number; imagem?: string; nota?: string; rotulo?: string; rodape?: string; convite?: string };
type Video = { id: string; slug: string; titulo: string; cenas: Cena[]; descricao: string[]; fontes: string[] };
const { catalogo } = require(join(ROOT, 'scripts', 'site', 'catalogo.js')) as { catalogo: () => unknown };
const { videos, lerExemploDoAno, lerExemploParcelado, lerExemploReserva, lerExemploFixoVariavel, lerOrcamentoDaDemo, lerExemploImposto, centavos } = require(join(ROOT, 'scripts', 'youtube', 'videos.js')) as {
  videos: (c: unknown) => Video[];
  lerExemploDoAno: (e: string) => { itens: { nome: string; valor: string }[]; ano: string; mes: string };
  lerExemploParcelado: (e: string) => Record<string, string | number>;
  lerExemploReserva: (e: string) => unknown;
  lerExemploFixoVariavel: (e: string) => unknown;
  lerOrcamentoDaDemo: (e: string) => unknown;
  lerExemploImposto: (e: string) => unknown;
  centavos: (r: string) => number;
};
const { tempos, legendas, conferir, capitulos, PROIBIDO, esc } = require(join(ROOT, 'scripts', 'gerar-youtube.js')) as {
  esc: (s: string) => string;
  tempos: (v: Video) => Cena[];
  capitulos: (c: Cena[], duracao: number) => { ini: number; nome: string }[];
  legendas: (c: Cena[]) => string;
  conferir: (v: Video, c: Cena[]) => void;
  PROIBIDO: RegExp;
};

const lista = videos(catalogo());

describe('vídeos do YouTube', () => {
  it('o Y01 usa o exemplo testado de "contas-do-ano" e a conta fecha', () => {
    const y01 = lista.find((v) => v.id === 'y01')!;
    const exemplo = y01.cenas.find((c) => c.tipo === 'exemplo') as Cena & { itens: { valor: string }[]; ano: string; mes: string };
    const soma = exemplo.itens.reduce((s, i) => s + centavos(i.valor), 0);
    expect(soma).toBe(centavos(exemplo.ano));
    expect(Math.round(soma / 12)).toBe(centavos(exemplo.mes));
    expect(exemplo.ano).toBe('R$ 4.500,00');
    expect(exemplo.mes).toBe('R$ 375,00');
    expect(`${exemplo.rotulo} ${exemplo.rodape}`).toMatch(/fictíci/i);
  });

  it('o Y02 usa o exemplo de "parcelado-ou-a-vista", conferido pela calculadora do app', () => {
    const y02 = lista.find((v) => v.id === 'y02')!;
    const narracao = y02.cenas.map((c) => c.narracao).join(' ');
    for (const t of ['R$ 1.200,00', 'R$ 1.080,00', 'R$ 120,00 a mais', '1,96% ao mês', '26,27% ao ano', '2,42% ao mês', '33,28% ao ano']) expect(narracao).toContain(t);
    for (const c of y02.cenas.filter((x) => x.tipo === 'compara' || x.tipo === 'taxa')) expect(`${c.rotulo} ${c.rodape}`).toMatch(/fictíci/i);
    expect(() => lerExemploParcelado('Uma compra de R$ 1.200,00 sai em 10 parcelas.')).toThrow(/precisa ser revisto/);
  });

  it('o Y03 usa o exemplo de "reserva-imprevistos", conferido pela calculadora do app', () => {
    const y03 = lista.find((v) => v.id === 'y03')!;
    const narracao = y03.cenas.map((c) => c.narracao).join(' ');
    for (const t of ['R$ 3.750,00', 'R$ 11.250,00', 'R$ 22.500,00', 'R$ 45.000,00', 'R$ 500,00 por mês', '8º mês', 'R$ 3.500,00', '6 a 12 meses', '1, 3 ou 6 meses']) expect(narracao).toContain(t);
    for (const c of y03.cenas.filter((x) => x.tipo === 'exemplo' || x.tipo === 'taxa')) expect(`${c.rotulo} ${c.rodape}`).toMatch(/fictíci/i);
    expect(narracao).not.toMatch(/cofrinho|caixinha|investir|aplica/i);
    expect(() => lerExemploReserva('Com gastos essenciais de R$ 3.750,00 por mês, guarde 6 meses.')).toThrow(/precisa ser revisto/);
  });

  it('o Y04 usa o exemplo de "gasto-fixo-variavel" e as somas fecham', () => {
    const y04 = lista.find((v) => v.id === 'y04')!;
    const comp = y04.cenas.find((c) => c.tipo === 'compara') as Cena & { esquerda: { valor: string }; direita: { valor: string }; diferenca: string };
    expect(comp.esquerda.valor).toBe('R$ 2.620,00');
    expect(comp.direita.valor).toBe('R$ 1.272,40');
    expect(centavos(comp.esquerda.valor) + centavos(comp.direita.valor)).toBe(centavos('R$ 3.892,40'));
    expect(comp.diferenca).toContain('R$ 3.892,40');
    expect(`${comp.rotulo} ${comp.rodape}`).toMatch(/fictíci/i);
    expect(() => lerExemploFixoVariavel('Aluguel de R$ 2.500,00 por mês.')).toThrow(/precisa ser revisto/);
  });

  it('o Y06 usa o orçamento da demonstração, com os textos da função do app, e a mesma tela', () => {
    const y06 = lista.find((v) => v.id === 'y06')!;
    const narracao = y06.cenas.map((c) => c.narracao).join(' ');
    // Os mesmos números da captura docs/telas/200_orcamento.png (Mercado 77,8% e Lazer 133,3%, R$ 100,00 acima).
    for (const t of ['R$ 1.800,00', 'R$ 1.400,00', 'faltam R$ 400,00', '77,8%', 'R$ 300,00', 'R$ 400,00', 'R$ 100,00 acima', '133,3%']) expect(narracao).toContain(t);
    for (const c of y06.cenas.filter((x) => x.tipo === 'exemplo' || x.tipo === 'taxa')) expect(`${c.rotulo} ${c.rodape}`).toMatch(/fictíci/i);
    expect(y06.cenas.find((c) => c.tipo === 'tela')!.imagem).toBe('docs/telas/200_orcamento.png');
    expect(() => lerOrcamentoDaDemo('const x = 1;')).toThrow(/precisa ser revisto/);
  });

  it('o Y05 usa o exemplo de "imposto-de-renda", trata o prazo como referência e manda conferir na Receita', () => {
    const y05 = lista.find((v) => v.id === 'y05')!;
    const narracao = y05.cenas.map((c) => c.narracao).join(' ');
    for (const t of ['R$ 1.200,00', '8 quotas', 'R$ 150,00', 'R$ 50,00', 'R$ 165,74', '20%', 'não calcula nem entrega a declaração']) expect(narracao).toContain(t);
    expect(narracao).toMatch(/Confira a data oficial do ano no site da Receita/);
    expect(y05.descricao.join(' ')).toMatch(/As datas mudam a cada ano/);
    for (const c of y05.cenas.filter((x) => x.tipo === 'compara')) expect(`${c.rotulo} ${c.rodape}`).toMatch(/fictíci/i);
    expect(() => lerExemploImposto('Imposto de R$ 1.200,00.')).toThrow(/precisa ser revisto/);
  });

  it('recusa um exemplo que mudou de forma', () => {
    expect(() => lerExemploDoAno('IPVA de R$ 1.800,00 e IPTU de R$ 1.200,00.')).toThrow(/precisa ser revisto/);
  });

  it('nenhum texto quebra as regras e toda tela é da demonstração', () => {
    for (const v of lista) {
      const cenas = tempos(v);
      expect(() => conferir(v, cenas)).not.toThrow();
      for (const c of cenas.filter((x) => x.tipo === 'tela')) {
        expect(c.imagem).toMatch(/^docs\/telas\//);
        expect(existsSync(join(ROOT, c.imagem!))).toBe(true);
        expect(c.nota).toMatch(/demonstração/i);
      }
    }
    expect(PROIBIDO.test('a Clarevo')).toBe(true);
    expect(PROIBIDO.test('um texto — com travessão')).toBe(true);
    expect(PROIBIDO.test('o Clarevo mostra a Diferença do mês')).toBe(false);
  });

  it('a legenda cobre as cenas na ordem, sem passar de 15 caracteres por segundo', () => {
    for (const v of lista) {
      const cenas = tempos(v);
      const srt = legendas(cenas);
      const blocos = srt.trim().split(/\n\n/);
      expect(blocos.length).toBeGreaterThanOrEqual(cenas.length);
      for (const c of cenas) expect(c.narracao.length / c.dur).toBeLessThanOrEqual(15);
      const ultima = cenas[cenas.length - 1]!;
      expect(ultima.ini + ultima.dur).toBeGreaterThan(60);
      expect(v.cenas[v.cenas.length - 1]!.tipo).toBe('fechamento');
    }
  });

  it('os capítulos começam em 0:00 e têm pelo menos 10 segundos, como o YouTube pede', () => {
    for (const v of lista) {
      const cenas = tempos(v);
      const duracao = cenas.reduce((s, c) => s + c.dur, 0);
      const caps = capitulos(cenas, duracao);
      expect(caps[0]!.ini).toBe(0);
      expect(caps.length).toBeGreaterThanOrEqual(3);
      caps.forEach((c, i) => expect((i + 1 < caps.length ? caps[i + 1]!.ini : duracao) - c.ini).toBeGreaterThanOrEqual(10));
    }
  });

  it('o texto da tela deixa "R$" grudado no valor, sem quebrar o HTML', () => {
    expect(esc('menor que R$ 50,00 & <b>')).toBe('menor que R$&nbsp;50,00 &amp; &lt;b&gt;');
  });

  it('a legenda não parte um valor em reais entre duas linhas', () => {
    for (const v of lista) expect(legendas(tempos(v))).not.toMatch(/R\$\n/);
  });

  it('a descrição leva só a páginas que existem no site, sem parâmetro de campanha', () => {
    for (const v of lista) {
      const links = v.descricao.join('\n').match(/https:\/\/clarevo\.app\.br\/[^\s]+/g) ?? [];
      expect(links.length).toBeGreaterThan(0);
      for (const l of links) {
        expect(l).not.toMatch(/[?&](utm_|fbclid)/);
        // Endereço limpo, sem ".html" (o site serve a página pelo nome); o arquivo da página existe em site/.
        expect(l).not.toMatch(/\.html$/);
        expect(existsSync(join(ROOT, 'site', `${l.replace('https://clarevo.app.br/', '')}.html`))).toBe(true);
      }
      expect(v.fontes.length).toBeGreaterThan(0);
    }
  });
});
