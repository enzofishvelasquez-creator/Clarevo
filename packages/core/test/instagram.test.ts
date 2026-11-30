/// <reference types="node" />
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Instagram do Clarevo (D-069, `docs/25_INSTAGRAM.md`): a lógica pura do gerador `scripts/gerar-instagram.js`. Sem navegador e sem ffmpeg:
 * confere os limites do perfil (nome até 30 caracteres, bio até 150), as contas dos exemplos numéricos das peças (4.200 = 2.550 + 800 + 850;
 * 60,714% + 19,048% + 20,238%; 10 x 120 = 1.200; 6 x 120 = 720; 50 x 12 = 600), os contrastes do Manual v2.2, a redação de todo texto que
 * sai (sem travessão, sem a expressão proibida pelo CLAUDE.md, a marca no masculino, sem nome de pessoa real, sem promessa), a estrutura de cada peça e que os
 * nomes de tela do app que as artes citam existem de verdade no app. O desenho em si (margens, fontes e contraste do texto real) é conferido
 * pelo próprio gerador, em cada página, no navegador.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(import.meta.url);

type Exemplos = Record<string, Record<string, unknown>>;
const calc = require(join(ROOT, 'scripts', 'instagram', 'calculos.js')) as {
  contarCaracteres: (t: string) => number;
  LIMITES: { nome: number; bio: number };
  reais: (c: number, o?: { centavos?: boolean }) => string;
  percentual: (parte: number, total: number, casas: number) => string;
  milesimos: (parte: number, total: number) => number;
  EXEMPLOS: Exemplos & { mes: { recebido: number; pago: number; aPagar: number; diferenca: number }; parcelado: { total: number } };
  conferirExemplos: (e?: unknown) => string[];
  contraste: (a: string, b: string) => number;
  PALETA: Record<string, string>;
  CONTRASTES_DO_MANUAL: { texto: string; fundo: string; relacao: number }[];
  PARES_EM_USO: { texto: string; fundo: string; soIcone?: boolean }[];
  conferirContrastes: () => string[];
  conferirRedacao: (texto: string, origem: string) => string[];
  FRASE_DA_ASSINATURA: string;
};
const conteudo = require(join(ROOT, 'scripts', 'instagram', 'conteudo.js')) as {
  PERFIL: { nome: string; bio: string[]; link: string; identificador: string };
  DESTAQUES: { id: string; nome: string }[];
  TERMOS_DO_APP: string[];
  PECAS: {
    id: string;
    paginas?: { modelo: string; titulo?: string; nota?: string; numero?: string; corpo?: string }[];
    formato: string;
    legenda?: string;
    alt?: unknown;
    semArte?: boolean;
    roteiro?: { em?: number; tela?: string; fala: string }[];
    depende?: string[];
  }[];
  CALENDARIO: { dia: number; peca: string }[];
};
const validar = require(join(ROOT, 'scripts', 'instagram', 'validar.js')) as {
  validarTudo: (o?: { modelos?: unknown }) => string[];
  textosPublicos: () => { origem: string; texto: string }[];
  conferirValoresCitados: (t?: { origem: string; texto: string }[]) => string[];
  conferirRegrasDasPecas: (p?: unknown[]) => string[];
  PAGINAS_ESPERADAS: Record<string, number>;
};
const { MODELOS } = require(join(ROOT, 'scripts', 'instagram', 'modelos.js')) as { MODELOS: Record<string, unknown> };

const peca = (id: string) => {
  const p = conteudo.PECAS.find((x) => x.id === id);
  if (!p) throw new Error(`peça ${id} não existe`);
  return p;
};

describe('Instagram: perfil (D-069)', () => {
  it('o nome de exibição tem até 30 caracteres e a bio, até 150, mesmo se a quebra de linha valesse 2', () => {
    expect(calc.contarCaracteres(conteudo.PERFIL.nome)).toBe(30);
    expect(calc.contarCaracteres(conteudo.PERFIL.nome)).toBeLessThanOrEqual(calc.LIMITES.nome);
    for (const linhas of [conteudo.PERFIL.bio]) {
      const total = calc.contarCaracteres(linhas.join('\n'));
      expect(total).toBeLessThanOrEqual(calc.LIMITES.bio);
      expect(total + linhas.length - 1).toBeLessThanOrEqual(calc.LIMITES.bio);
      expect(linhas).toHaveLength(3);
    }
    expect(conteudo.PERFIL.bio.map((l) => calc.contarCaracteres(l))).toEqual([54, 27, 19]);
    expect(calc.contarCaracteres(conteudo.PERFIL.bio.join('\n'))).toBe(102);
  });

  it('a bio segue o Playbook v2.2 e termina com "Conheça o Clarevo" (D-130), e o identificador é @clarevo', () => {
    expect(conteudo.PERFIL.nome).toBe('Clarevo | Bem-estar financeiro');
    expect(conteudo.PERFIL.bio[0]).toBe('Cuidar da vida financeira faz parte de cuidar de você.');
    expect(conteudo.PERFIL.bio[1]).toBe('App para organizar seu mês.');
    expect(conteudo.PERFIL.bio[2]).toBe('Conheça o Clarevo ↓');
    expect(conteudo.PERFIL.identificador).toBe('@clarevo');
    expect(conteudo.PERFIL.link).toBe('clarevo.app.br/comece.html');
    expect(conteudo.PERFIL.link).not.toMatch(/[?&#]|utm_/);
  });

  it('são seis destaques, na ordem do Playbook, com "Para empresas" por último', () => {
    expect(conteudo.DESTAQUES.map((d) => d.nome)).toEqual(['Comece aqui', 'Na prática', 'Dúvidas', 'Quem faz', 'Ajuda', 'Para empresas']);
  });
});

describe('Instagram: as contas dos exemplos (centavos inteiros)', () => {
  const R = (n: number) => n * 100;

  it('4.200 = 2.550 + 800 + 850, e a diferença depois das despesas é 850', () => {
    const m = calc.EXEMPLOS.mes;
    expect(m.pago + m.aPagar + m.diferenca).toBe(m.recebido);
    expect(m.recebido - m.pago - m.aPagar).toBe(m.diferenca);
    expect([m.recebido, m.pago, m.aPagar, m.diferenca]).toEqual([R(4200), R(2550), R(800), R(850)]);
  });

  it('60,714% + 19,048% + 20,238% = 100,000%, e a uma casa 60,7% + 19,0% + 20,2% = 99,9%', () => {
    const m = calc.EXEMPLOS.mes;
    expect([m.pago, m.aPagar, m.diferenca].map((p) => calc.percentual(p, m.recebido, 3))).toEqual(['60,714', '19,048', '20,238']);
    expect([m.pago, m.aPagar, m.diferenca].reduce((s, p) => s + calc.milesimos(p, m.recebido), 0)).toBe(100000);
    const umaCasa = [m.pago, m.aPagar, m.diferenca].map((p) => calc.percentual(p, m.recebido, 1));
    expect(umaCasa).toEqual(['60,7', '19,0', '20,2']);
    expect(umaCasa.reduce((s, p) => s + Number(p.replace(',', '')), 0)).toBe(999);
  });

  it('10 x 120 = 1.200 (diferença de 200, 20% do preço à vista) e 6 x 120 = 720 (70 acima de 650)', () => {
    const d = calc.EXEMPLOS.dezParcelas as unknown as { parcelas: number; valorParcela: number; total: number; aVista: number; diferenca: number };
    expect(d.parcelas * d.valorParcela).toBe(R(1200));
    expect(d.total - d.aVista).toBe(R(200));
    expect((d.diferenca * 100) / d.aVista).toBe(20);
    const p = calc.EXEMPLOS.parcelado as unknown as { parcelas: number; valorParcela: number; total: number; aVista: number; diferenca: number };
    expect(p.parcelas * p.valorParcela).toBe(R(720));
    expect(p.total - p.aVista).toBe(R(70));
  });

  it('T01: 200 - 150 = 50, 50 x 12 = 600 e 600 é metade de 1.200; P04: 900 - 650 = 250', () => {
    const a = calc.EXEMPLOS.assinaturas as unknown as { hoje: number; depois: number; diferencaPorMes: number; meses: number; somaNoAno: number; meta: number };
    expect(a.hoje - a.depois).toBe(R(50));
    expect(a.diferencaPorMes * a.meses).toBe(R(600));
    expect(a.somaNoAno * 2).toBe(a.meta);
    const c = calc.EXEMPLOS.conta as unknown as { naConta: number; previstas: number; diferenca: number };
    expect(c.naConta - c.previstas).toBe(c.diferenca);
  });

  it('os números das gravações (P02, P05, P08 e P11) fecham com o que a tela mostra', () => {
    expect(calc.conferirExemplos()).toEqual([]);
    expect(calc.percentual(140000, 180000, 1)).toBe('77,8');
    expect(calc.percentual(40000, 30000, 1)).toBe('133,3');
    expect(calc.percentual(60000, 300000, 0)).toBe('20');
  });

  it('o dinheiro nunca é decimal: valor não inteiro e centavos sem pedir são recusados', () => {
    expect(() => calc.reais(1.5)).toThrow();
    expect(() => calc.reais(12345)).toThrow();
    expect(calc.reais(12345, { centavos: true })).toBe('R$ 123,45');
    expect(calc.reais(420000)).toBe('R$ 4.200');
  });

  it('todo valor em reais citado numa arte, legenda ou texto alternativo é um valor dos exemplos conferidos', () => {
    expect(validar.conferirValoresCitados()).toEqual([]);
    expect(validar.conferirValoresCitados([{ origem: 'teste', texto: 'São R$ 5.600 no mês.' }])).toHaveLength(1);
  });
});

describe('Instagram: contraste (Manual v2.2, WCAG 2.2 1.4.3)', () => {
  it('os pares do Manual dão as relações que ele informa, e nenhum par em uso fica abaixo do mínimo', () => {
    for (const par of calc.CONTRASTES_DO_MANUAL) expect(calc.contraste(calc.PALETA[par.texto] ?? '', calc.PALETA[par.fundo] ?? '')).toBeCloseTo(par.relacao, 1);
    expect(calc.conferirContrastes()).toEqual([]);
  });

  it('branco sobre lima (1,28:1) nunca é usado como texto, e lima sobre azul só vale como texto grande', () => {
    expect(calc.contraste('#FFFFFF', '#D4F05B')).toBeLessThan(1.5);
    expect(calc.PARES_EM_USO.some((p) => p.texto === 'branco' && p.fundo === 'lima')).toBe(false);
    const limaSobreAzul = calc.contraste('#D4F05B', '#2457F5');
    expect(limaSobreAzul).toBeGreaterThanOrEqual(3);
    expect(limaSobreAzul).toBeLessThan(4.5);
  });
});

describe('Instagram: redação de tudo o que sai', () => {
  it('o conteúdo inteiro passa na conferência do gerador (redação, números, estrutura, limites e modelos existentes)', () => {
    expect(validar.validarTudo({ modelos: MODELOS })).toEqual([]);
  });

  it('a conferência recusa travessão, a expressão proibida, a marca no feminino (D-134), nome de pessoa real e promessa', () => {
    const ruim = (t: string) => calc.conferirRedacao(t, 'x').length;
    expect(ruim('Veja isto \u2014 agora')).toBe(1);
    expect(ruim('Veja 2010\u20132020')).toBe(1);
    expect(ruim(`Isso ${'faz'} ${'sentido'} para você`)).toBe(1);
    expect(ruim('Conheça a Clarevo')).toBe(1);
    expect(ruim('Conheça o Clarevo')).toBe(0);
    expect(ruim('Vídeo com a Adriana')).toBe(1);
    expect(ruim('Teste grátis por 7 dias')).toBe(1);
    expect(ruim('Entre na lista de espera')).toBe(1);
    expect(ruim('Isso é o seu saldo disponível')).toBe(1);
    expect(ruim('Não é saldo disponível.')).toBe(0);
    expect(ruim('Veja como acessar o Clarevo')).toBe(1);
    expect(ruim('Para conhecer o acesso, veja o fixado Como acessar.')).toBeGreaterThanOrEqual(1);
    expect(ruim('Veja no perfil as informações de acesso.')).toBe(1);
    expect(ruim('O Clarevo está em fase de testes.')).toBe(1);
    expect(ruim('A versão para pessoas e empresas abre no piloto.')).toBe(1);
    expect(ruim('Não estamos mais em fase de testes.')).toBe(1);
    expect(ruim('Conheça o Clarevo pelo link da bio.')).toBe(0);
    expect(ruim('Assinatura em breve, com 14 dias grátis, sem cartão.')).toBe(0);
    expect(ruim('Comece agora, com 14 dias grátis.')).toBeGreaterThanOrEqual(1);
    // "grátis", "gratuito" e "em breve" só na frase do site, mesmo em frase com "sem" ou "não".
    expect(ruim('14 dias grátis, sem cartão.')).toBe(1);
    expect(ruim('Teste gratuito de 14 dias, sem cartão.')).toBe(1);
    expect(ruim('Em breve nas lojas.')).toBe(1);
    expect(ruim('Assinatura em breve, com 14 dias grátis, sem cartão. Cancele quando quiser.')).toBe(0);
    // Convite para criar conta ou assinar, e as variações do texto antigo do acesso.
    expect(ruim('Crie sua conta e organize o mês.')).toBe(1);
    expect(ruim('Assine o Clarevo.')).toBe(1);
    expect(ruim('O Clarevo está em fase de teste.')).toBe(1);
    expect(ruim('Acesso em preparação.')).toBe(1);
    expect(ruim('Acompanhe a disponibilidade do Clarevo.')).toBe(1);
    expect(ruim('O acesso abre no lançamento.')).toBe(1);
    expect(ruim('Entrar (quem testa)')).toBe(1);
    expect(ruim('O Clarevo acaba com a ansiedade')).toBe(1);
    expect(ruim('Sem lista de espera nem data de abertura.')).toBe(0);
  });

  it('todo texto público está no masculino para a marca (D-134) e sem os limites de saúde mental violados', () => {
    const todos = validar.textosPublicos().map((t) => t.texto).join('\n');
    expect(todos).not.toMatch(/(?<![\p{L}])(a|da|na|à|pela|uma|esta|essa|sua)\s+Clarevo(?![\p{L}])/iu);
    expect(todos).not.toMatch(/ninguém prospera no caos|não adianta fazer terapia|acaba com a ansiedade/i);
    expect(todos).not.toMatch(/\bcura\b|\bsono\b|produtividade|tranquilidade|ansiedade|depress/i);
    expect(todos).not.toMatch(/[\u2014\u2013]/);
  });

  it('a P03 convida só a conhecer (D-130): sem lista de espera, data, preço nem cadastro, e "grátis" só na frase do site', () => {
    const p03 = peca('P03');
    const txt = JSON.stringify(p03.paginas) + (p03.legenda ?? '');
    const semFrase = txt.split(calc.FRASE_DA_ASSINATURA).join(' ');
    expect(calc.FRASE_DA_ASSINATURA).toBe('Assinatura em breve, com 14 dias grátis, sem cartão.');
    expect(txt).toContain(calc.FRASE_DA_ASSINATURA);
    expect(semFrase).not.toMatch(/lista de espera|gr[áa]tis|teste gratuito|cadastre|R\$|\d{1,2}\/\d{1,2}|\bem breve\b/i);
    expect(txt).not.toMatch(/fase de testes|piloto|informações de acesso/i);
    expect(txt).toMatch(/Conheça o Clarevo pelo link da bio\./);
    expect(p03.paginas?.[0]).toMatchObject({ titulo: 'Quer conhecer o Clarevo *por dentro*?' });
  });

  it('a B01 traz a ressalva da NR-1 e nenhum serviço que o produto não tem', () => {
    const b01 = peca('B01');
    const txt = JSON.stringify(b01.paginas) + (b01.legenda ?? '');
    expect(txt).toMatch(/NR-1/);
    expect(txt).toMatch(/depende de avaliação técnica e não substitui o gerenciamento de riscos/);
    expect(txt).not.toMatch(/certificad|conformidade|laudo|\bPGR\b|psicolog|mentoria|palestra|absente[ií]smo|colaboradores/i);
  });

  it('as peças com número dizem "exemplo fictício" e as de comparação de compra nunca chamam a diferença de juros nem de CET', () => {
    expect(validar.conferirRegrasDasPecas()).toEqual([]);
  });

  it('a B01 diz, como D-056, que a empresa nunca vê as finanças de ninguém, nem somadas (página 2 e legenda)', () => {
    const b01 = peca('B01');
    expect(b01.paginas?.[1]?.corpo).toBe('A empresa nunca vê as finanças de ninguém, nem somadas.');
    expect(b01.legenda).toContain('A empresa nunca vê as finanças de ninguém, nem somadas.');
    expect(Array.isArray(b01.alt) ? b01.alt[1] : '').toContain('nunca vê as finanças de ninguém, nem somadas');
  });

  it('a P11 avisa que, numa conta nova, o primeiro registro começa do zero (a gravação usa a demonstração, que já tem registros)', () => {
    const p11 = peca('P11');
    const frase = 'Na sua conta, o primeiro registro começa do zero.';
    expect(p11.legenda).toContain(frase);
    expect(p11.roteiro?.some((t) => t.fala.includes(frase))).toBe(true);
    expect(p11.roteiro?.some((t) => (t.tela ?? '').includes(frase))).toBe(true);
    // A frase vem depois do resultado no Resumo e cabe nos segundos finais da gravação (35,6 s).
    const ultimo = p11.roteiro?.[p11.roteiro.length - 1];
    expect(ultimo?.fala).toBe(frase);
    expect(ultimo?.em).toBeLessThan(35.6 - 3);
  });

  it('os Reels terminam com "Conheça o Clarevo pelo link da bio" (D-130), sem o texto antigo do acesso nem convite para usar ou criar conta', () => {
    for (const id of ['P02', 'P05', 'P08', 'N02', 'P11']) {
      const p = peca(id);
      const todos = JSON.stringify([p.roteiro, p.legenda, p.alt]);
      expect(todos, id).toContain('Conheça o Clarevo pelo link da bio');
      expect(todos, id).not.toMatch(/fixado Como acessar|como acessar|conhecer o acesso|informações de acesso|fase de testes|cadastr|comece a usar/i);
      if (id === 'P11') continue;
      const ultimo = p.roteiro?.[p.roteiro.length - 1];
      expect(ultimo?.fala.endsWith('Conheça o Clarevo pelo link da bio.'), id).toBe(true);
      expect(ultimo?.tela?.endsWith('Conheça o Clarevo pelo link da bio'), id).toBe(true);
      expect(p.legenda?.endsWith('Conheça o Clarevo pelo link da bio.'), id).toBe(true);
    }
  });

  it('as regras recusam um Reel com outro fecho depois da frase, sem a frase na tela ou com outra chamada no fim da legenda, e uma P03 com data ou convite para criar conta', () => {
    const copia = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
    const com = (id: string, muda: (p: (typeof conteudo.PECAS)[number]) => void) => {
      const pecas = copia(conteudo.PECAS);
      muda(pecas.find((x) => x.id === id)!);
      return validar.conferirRegrasDasPecas(pecas).filter((e) => e.startsWith(id + ':'));
    };
    expect(validar.conferirRegrasDasPecas()).toEqual([]);
    expect(com('P02', (p) => p.roteiro!.push({ em: 99, tela: 'Outro fecho', fala: 'Outro fecho.' })).length).toBeGreaterThanOrEqual(1);
    expect(com('P05', (p) => { p.roteiro!.at(-1)!.tela = 'Depois, confira os registros da categoria'; }).length).toBeGreaterThanOrEqual(1);
    expect(com('P08', (p) => { p.legenda = 'Conheça o Clarevo pelo link da bio. Veja também o destaque.'; }).length).toBeGreaterThanOrEqual(1);
    expect(com('P03', (p) => { p.legenda = (p.legenda ?? '') + ' A partir de janeiro de 2027.'; }).length).toBeGreaterThanOrEqual(1);
    expect(com('P03', (p) => { p.legenda = (p.legenda ?? '') + ' Crie sua conta agora.'; }).length).toBeGreaterThanOrEqual(1);
  });

  it('a P02 dá sujeito à frase "não é saldo nem autorização para gastar" no texto na tela dos 17 aos 24 s', () => {
    const t = peca('P02').roteiro?.find((x) => x.em === 17.4);
    expect(t?.tela).toBe('A diferença do orçamento não é saldo nem autorização para gastar');
  });

  it('a página 3 da T01 traz "Exemplo fictício" junto de "R$ 50 × 12 = R$ 600"', () => {
    const pg = peca('T01').paginas?.[2];
    expect(pg?.numero).toBe('R$ 50 × 12 = R$ 600');
    expect(pg?.nota).toBe('Exemplo fictício.');
  });

  it('a R01 diz "Não é saldo disponível." (sem "necessariamente"), e a B cita a calculadora "Parcelado ou à vista?" na página 5', () => {
    const r01 = JSON.stringify(peca('R01'));
    expect(r01).toContain('Não é saldo disponível.');
    expect(r01).not.toMatch(/necessariamente/i);
    const b = peca('B');
    const ultima = JSON.stringify(b.paginas?.[4]);
    expect(ultima).toContain('Parcelado ou à vista?');
    expect(JSON.stringify([b.paginas, b.legenda, b.alt])).not.toContain('Antes de financiar');
  });

  it('nenhuma legenda tem campo entre colchetes (legenda dita pronta), inclusive a da P12; o que depende da equipe fica na ficha', () => {
    for (const p of conteudo.PECAS) expect(p.legenda ?? '', p.id).not.toMatch(/\[[^\]]*\]/);
    const p12 = peca('P12');
    expect(p12.legenda).toContain('A dúvida de hoje é sobre o acesso.');
    expect((p12.depende ?? []).join('\n')).toMatch(/legenda\.txt/);
  });
});

describe('Instagram: estrutura das peças e do calendário', () => {
  it('cada carrossel tem o número de páginas do Playbook, e o texto alternativo tem uma linha por página', () => {
    for (const [id, n] of Object.entries(validar.PAGINAS_ESPERADAS)) {
      const p = peca(id);
      expect(p.paginas?.length, id).toBe(n);
      expect(Array.isArray(p.alt) ? p.alt.length : -1, id).toBe(n);
    }
  });

  it('os quatro Reels do calendário (P02, P05, P08, P11) têm roteiro (de 6 trechos, 7 na P11) e os vídeos com integrante só têm roteiro e capa', () => {
    for (const id of ['P02', 'P05', 'P08', 'P11']) expect(peca(id).formato).toBe('reel');
    for (const id of ['P06', 'P09', 'P12']) expect(peca(id).formato).toBe('video-integrante');
    expect(peca('T02').semArte).toBe(true);
  });

  it('o calendário cobre D1 a D30, com as peças do plano de dezembro (D-130) nos dias certos', () => {
    const dias = new Map(conteudo.CALENDARIO.map((c) => [c.dia, c.peca]));
    expect([...dias.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(dias.get(5)).toBe('P01');
    expect(dias.get(6)).toBe('P02');
    expect(dias.get(7)).toBe('P03');
    expect(dias.get(9)).toBe('P04');
    expect(dias.get(11)).toBe('P05');
    expect(dias.get(13)).toBe('R01');
    expect(dias.get(16)).toBe('P07');
    expect(dias.get(18)).toBe('P08');
    expect(dias.get(20)).toBe('N02');
    expect(dias.get(23)).toBe('P10');
    expect(dias.get(25)).toBe('Sem publicação');
    expect(dias.get(26)).toBe('Sem publicação');
    expect(dias.get(27)).toBe('N01');
    expect(dias.get(30)).toBe('F01');
  });

  it('a pasta de cada peça diz o dia do calendário, e o que saiu de dezembro fica em reserva', () => {
    const pecas = conteudo.PECAS as unknown as { id: string; pasta: string; dia?: number | null; reserva?: boolean }[];
    for (const p of pecas) {
      if (p.dia) expect(p.pasta.startsWith(`D${String(p.dia).padStart(2, '0')}-${p.id}-`), p.id).toBe(true);
      if (p.reserva) expect(p.pasta.startsWith(`reserva-${p.id}-`), p.id).toBe(true);
      expect(Boolean(p.dia) && Boolean(p.reserva), p.id).toBe(false);
    }
    const noCalendario = pecas.filter((p) => p.dia).map((p) => p.id).sort();
    expect(noCalendario).toEqual(['F01', 'N01', 'N02', 'P01', 'P02', 'P03', 'P04', 'P05', 'P07', 'P08', 'P10', 'R01']);
    for (const id of ['P06', 'P09', 'P11', 'B01', 'T01', 'T02', 'R02', 'R03', 'B', 'F02']) expect(pecas.find((p) => p.id === id)?.reserva, id).toBe(true);
  });

  it('a N01 traz os quatro preços dos planos iguais aos do núcleo, com a frase do site e sem convite para assinar', () => {
    const fonte = readFileSync(join(ROOT, 'packages', 'core', 'src', 'plano-precos.ts'), 'utf8');
    expect(fonte).toContain('individual: { mensal: 2990, anual: 26990 }');
    expect(fonte).toContain('familiar: { mensal: 6990, anual: 62990 }');
    const planos = (calc.EXEMPLOS as unknown as { planos: Record<string, number> }).planos;
    expect(planos).toEqual({ individualMes: 2990, individualAno: 26990, familiaMes: 6990, familiaAno: 62990 });
    const n01 = peca('N01');
    const txt = JSON.stringify(n01.paginas) + (n01.legenda ?? '');
    for (const preco of ['R$ 29,90', 'R$ 269,90', 'R$ 69,90', 'R$ 629,90']) expect(txt).toContain(preco);
    expect(txt).toContain(calc.FRASE_DA_ASSINATURA);
    expect(txt).not.toMatch(/assine|crie sua conta|econom|desconto|equivale|fictíci/i);
    expect(n01.legenda?.endsWith('Conheça o Clarevo pelo link da bio.')).toBe(true);
  });

  it('as regras da N01 recusam preço faltando ou no plano errado, a frase longe do preço, economia, convite para assinar e data, também no texto alternativo', () => {
    type Peca = (typeof conteudo.PECAS)[number] & { alt?: string[] };
    const com = (muda: (p: Peca) => void) => {
      const pecas = JSON.parse(JSON.stringify(conteudo.PECAS)) as Peca[];
      muda(pecas.find((p) => p.id === 'N01')!);
      return validar.conferirRegrasDasPecas(pecas).filter((e) => e.startsWith('N01:')).length;
    };
    const F = calc.FRASE_DA_ASSINATURA;
    expect(com(() => {})).toBe(0);
    expect(com((p) => { p.legenda = (p.legenda ?? '').replace('R$ 269,90', 'R$ 29,90'); })).toBeGreaterThanOrEqual(1);
    expect(com((p) => { p.legenda = (p.legenda ?? '').replace(F, ''); })).toBeGreaterThanOrEqual(1);
    expect(com((p) => { p.paginas!.at(-1)!.corpo = 'Conheça o app.'; p.paginas![1]!.corpo = 'Para uma pessoa.'; delete (p.paginas![1] as { chamada?: string }).chamada; })).toBeGreaterThanOrEqual(1);
    expect(com((p) => { p.paginas![1]!.titulo = '*R$ 69,90* por mês ou R$ 629,90 por ano.'; })).toBeGreaterThanOrEqual(1);
    expect(com((p) => { p.paginas![1]!.titulo = '*R$ 269,90* por mês ou R$ 29,90 por ano.'; })).toBeGreaterThanOrEqual(1);
    for (const frase of ['No anual tem desconto.', 'Economize no anual.', 'O anual sai mais barato.', 'Pague 9 meses e leve 12.', 'Assine sem cartão.', 'Garanta o seu plano.', 'A assinatura abre em janeiro.', 'A partir de 2027.', 'Equivale a menos por mês.']) {
      expect(com((p) => { p.legenda = `${frase} ${p.legenda ?? ''}`; }), frase).toBeGreaterThanOrEqual(1);
      expect(com((p) => { p.alt = [...(p.alt ?? []).slice(0, 4), `${(p.alt ?? [])[4] ?? ''} ${frase}`]; }), `alt: ${frase}`).toBeGreaterThanOrEqual(1);
    }
    // Os preços dos planos só aparecem na N01.
    const outra = JSON.parse(JSON.stringify(conteudo.PECAS)) as Peca[];
    const p04 = outra.find((p) => p.id === 'P04')!;
    p04.legenda = `${p04.legenda ?? ''} O plano custa R$ 29,90.`;
    expect(validar.conferirRegrasDasPecas(outra).some((e) => e.startsWith('P04:'))).toBe(true);
  });

  it('o Reels do mercado (N02) usa os números da demonstração e diz que o orçamento não é saldo nem autorização para gastar', () => {
    const n02 = peca('N02');
    expect(n02.formato).toBe('reel');
    const ex = calc.EXEMPLOS as unknown as { mercado: { compra: number; usado: number; faltam: number }; orcamento: { mercado: { orcado: number; usado: number } } };
    const m = ex.mercado;
    expect(m).toMatchObject({ compra: 3890, usado: 143890, faltam: 36110, percentualAviso: '79', percentualCard: '79,9' });
    expect(ex.orcamento.mercado.usado + m.compra).toBe(m.usado);
    expect(ex.orcamento.mercado.orcado - m.usado).toBe(m.faltam);
    const txt = JSON.stringify([n02.roteiro, n02.legenda]);
    for (const v of ['R$ 38,90', 'R$ 1.438,90', 'R$ 1.800,00', 'R$ 361,10']) expect(txt).toContain(v);
    expect(txt).toContain('não é saldo nem autorização para gastar');
    expect(txt).not.toMatch(/nota fiscal|comprovante|boleto|holerite/i);
  });

  it('as regras da N02 pegam número, frase ou promessa errados em cada parte da peça', () => {
    type N02 = { id: string; legenda?: string; alt?: string; altCapa?: string; capa?: { chip?: string }; roteiro?: { fala: string; tela: string }[] };
    const muda = (f: (n: N02) => void) => {
      const outra = JSON.parse(JSON.stringify(conteudo.PECAS)) as N02[];
      f(outra.find((p) => p.id === 'N02')!);
      return validar.conferirRegrasDasPecas(outra as unknown as typeof conteudo.PECAS).filter((e: string) => e.startsWith('N02:'));
    };
    expect(muda(() => {})).toEqual([]);
    expect(muda((n) => { n.roteiro![3]!.fala = n.roteiro![3]!.fala.replace('79%', '80%'); })).not.toEqual([]);
    expect(muda((n) => { n.roteiro![4]!.fala = n.roteiro![4]!.fala.replace('R$ 361,10', 'R$ 400,00'); n.roteiro![4]!.tela = n.roteiro![4]!.tela.replace('R$ 361,10', 'R$ 400,00'); })).not.toEqual([]);
    expect(muda((n) => { for (const r of n.roteiro!) r.fala = r.fala.replace(/No exemplo fictício, /, ''); })).not.toEqual([]);
    expect(muda((n) => { n.capa = { ...(n.capa || {}), chip: '' }; })).not.toEqual([]);
    expect(muda((n) => { n.altCapa = `${n.altCapa} O app lê a nota sem digitar.`; })).not.toEqual([]);
    expect(muda((n) => { n.alt = `${n.alt ?? ''} Escaneie a nota.`; })).not.toEqual([]);
    expect(muda((n) => { n.legenda = `${n.legenda ?? ''} Você economiza todo mês.`; })).not.toEqual([]);
    expect(muda((n) => { n.legenda = (n.legenda ?? '').replace(/ Ele não é saldo nem autorização para gastar\./, ''); })).not.toEqual([]);
  });

  it('cada peça com dia está nesse dia do calendário', () => {
    const dias = new Map(conteudo.CALENDARIO.map((c) => [c.dia, c.peca]));
    for (const p of conteudo.PECAS as unknown as { id: string; dia?: number | null }[]) if (p.dia) expect(dias.get(p.dia), p.id).toBe(p.id);
  });
});

function textoDoApp(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (/node_modules|\/dist\//.test(caminho)) continue;
    if (statSync(caminho).isDirectory()) textoDoApp(caminho, saida);
    else if (['.ts', '.tsx'].includes(extname(nome))) saida.push(readFileSync(caminho, 'utf8'));
  }
  return saida;
}

describe('Instagram: o que as artes dizem do app existe no app de hoje', () => {
  const fonte = [...textoDoApp(join(ROOT, 'apps', 'app', 'src')), ...textoDoApp(join(ROOT, 'packages', 'core', 'src'))].join('\n');

  it.each(conteudo.TERMOS_DO_APP)('"%s" é texto do app', (termo) => {
    expect(fonte).toContain(termo);
  });

  it('a calculadora "Parcelado ou à vista?" (a que a reserva B cita) existe no catálogo do core, com esse título', () => {
    const catalogo = readFileSync(join(ROOT, 'packages', 'core', 'src', 'calculators', 'catalog.ts'), 'utf8');
    expect(catalogo).toContain("slug: 'parcelado-ou-a-vista', title: 'Parcelado ou à vista?'");
  });
});

describe('Instagram: marca, fonte e ativos', () => {
  it('a DM Sans está no repositório com a licença OFL, e a assinatura vem do ativo original (nunca redigitada)', () => {
    expect(existsSync(join(ROOT, 'scripts', 'instagram', 'fontes', 'DMSans-variavel.ttf'))).toBe(true);
    expect(readFileSync(join(ROOT, 'scripts', 'instagram', 'fontes', 'OFL.txt'), 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
    const modelos = readFileSync(join(ROOT, 'scripts', 'instagram', 'modelos.js'), 'utf8');
    expect(modelos).toContain("'clarevo-logotipo.svg'");
    expect(modelos).toContain("'clarevo-logotipo-reverso.svg'");
    expect(modelos).toContain("'icone-app.svg'");
    // O texto "clarevo." nunca é digitado numa arte: só o ativo.
    expect(modelos.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')).not.toMatch(/>\s*clarevo\.\s*</);
    for (const arq of ['clarevo-logotipo.svg', 'clarevo-logotipo-reverso.svg', 'icone-app.svg']) expect(existsSync(join(ROOT, 'docs', 'marca', arq))).toBe(true);
  });

  it('as cores das artes são as da paleta oficial', () => {
    expect(calc.PALETA).toMatchObject({ azul: '#2457F5', lima: '#D4F05B', marinho: '#17223B', off: '#F7F9FD', claro: '#EAF0FF', cinza: '#53637D' });
  });
});
