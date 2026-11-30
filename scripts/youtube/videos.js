'use strict';
/**
 * Os vídeos animados do canal da Clarevo no YouTube (D-130, item 6: os mesmos assuntos do Instagram, em outra linguagem).
 *
 * Cada vídeo é uma lista de cenas. O texto de cada cena vem dos temas de Aprender (`packages/core/src/learn`), que têm fonte, data de
 * revisão e exemplo calculado e testado: o vídeo nunca reescreve um número à mão. A narração sugerida de cada cena vira a legenda (.srt)
 * e o roteiro para gravar a voz; a duração da cena sai do tamanho da narração (cerca de 15 caracteres por segundo, no ritmo de uma fala
 * calma), então a legenda nunca corre mais que a voz.
 *
 * Tipos de cena (desenhados em `scripts/gerar-youtube.js`): abertura, lista, exemplo, citacao, tela e fechamento.
 */

/** Os valores de um exemplo do tipo "IPVA de R$ 1.800,00, IPTU de R$ 1.200,00, ... somam R$ 4.500,00 no ano, ou R$ 375,00 por mês". */
function lerExemploDoAno(exemplo) {
  const itens = [...exemplo.matchAll(/(IPVA|IPTU|matrícula|material escolar) de (R\$ [\d.]+,\d{2})/g)].map((m) => ({
    nome: m[1].charAt(0).toUpperCase() + m[1].slice(1),
    valor: m[2],
  }));
  const total = /somam (R\$ [\d.]+,\d{2}) no ano, ou (R\$ [\d.]+,\d{2}) por mês/.exec(exemplo);
  if (itens.length !== 4 || !total) throw new Error(`o exemplo do tema "contas-do-ano" mudou e o vídeo Y01 precisa ser revisto: ${exemplo}`);
  return { itens, ano: total[1], mes: total[2] };
}

/** Converte "R$ 1.800,00" em centavos. */
const centavos = (reais) => Number(reais.replace(/[^\d]/g, ''));

/** O primeiro trecho de `texto` que termina em ponto, até `n` frases. */
const frases = (texto, n) => texto.split(/(?<=\.)\s+/).slice(0, n).join(' ');

function videos(cat) {
  const tema = (slug) => {
    const t = cat.tema(slug);
    if (!t) throw new Error(`o tema "${slug}" não está publicado em Aprender`);
    return t;
  };
  const contas = tema('contas-do-ano');
  const aulas = tema('volta-as-aulas');
  const ex = lerExemploDoAno(contas.example);
  const soma = ex.itens.reduce((s, i) => s + centavos(i.valor), 0);
  if (soma !== centavos(ex.ano) || Math.round(soma / 12) !== centavos(ex.mes)) throw new Error('a conta do exemplo de "contas-do-ano" não fecha');
  const fonteCvm = contas.sources.find((s) => /CVM|Investidor/i.test(`${s.publisher || ''} ${s.title || ''}`));
  if (!fonteCvm) throw new Error('o tema "contas-do-ano" não traz mais a fonte da CVM que o vídeo Y01 cita');

  return [
    {
      id: 'y01',
      slug: 'y01-janeiro-chega-antes',
      titulo: 'Janeiro chega antes: IPVA, IPTU, matrícula e material escolar',
      temas: [contas.slug, aulas.slug],
      capa: { titulo: 'Janeiro chega antes.', chips: ['IPVA', 'IPTU', 'Matrícula', 'Material'] },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: 'Contas do ano',
          titulo: 'Janeiro chega antes.',
          sub: 'E algumas contas já têm data marcada.',
          narracao: 'Janeiro chega antes. E algumas contas já têm data marcada.',
          min: 5,
        },
        {
          tipo: 'lista',
          rotulo: contas.title,
          titulo: 'Não vêm todo mês, mas dá para saber que vão chegar.',
          itens: ex.itens.map((i) => i.nome),
          narracao: frases(contas.short, 1),
          min: 7,
        },
        {
          tipo: 'exemplo',
          rotulo: 'Exemplo fictício',
          titulo: 'Somar o ano e dividir por 12',
          itens: ex.itens,
          ano: ex.ano,
          mes: ex.mes,
          rodape: contas.hypotheses,
          narracao: `Num exemplo fictício, ${contas.example} ${frases(contas.paragraphs[1], 2).replace(/^Uma forma de se preparar é somar o valor do ano e dividir por 12\. /, '')}`,
          min: 13,
        },
        {
          tipo: 'citacao',
          rotulo: 'Não é imprevisto',
          titulo: 'Como são previsíveis, essas contas não são imprevistos.',
          texto: 'A reserva para imprevistos não serve para gastos de certa época do ano, como tributos e matrículas.',
          fonte: `Fonte: ${fonteCvm.publisher}`,
          narracao: contas.paragraphs[2],
          min: 9,
        },
        {
          tipo: 'citacao',
          rotulo: 'A lista de material',
          titulo: 'Itens de uso coletivo não entram na lista.',
          texto: 'O custo deles entra no cálculo da anuidade. E a escola não pode exigir marca nem local de compra dos itens de uso individual.',
          fonte: 'Fontes: Lei nº 12.886/2013 e Procon de Mato Grosso',
          // Do tema "volta-as-aulas", com as palavras das fontes: a lei manda o custo entrar no cálculo da anuidade, e as fontes dos
          // Procons são de Mato Grosso (revisão de 30/11/2026).
          narracao: 'A lista de material pode pedir itens de uso individual. Itens de uso coletivo não podem entrar na lista: o custo deles entra no cálculo da anuidade, segundo a Lei 12.886, de 2013. E, segundo o Procon de Mato Grosso, a escola não pode exigir marca nem local de compra.',
          min: 9,
        },
        {
          tipo: 'tela',
          rotulo: 'Na Clarevo',
          titulo: 'Cadastre cada uma como conta do ano.',
          texto: 'Ela aparece em Contas a pagar dois meses antes do primeiro vencimento e só entra em Ainda a pagar no mês em que vence.',
          imagem: 'docs/telas/221_contas_do_ano_lista.png',
          destaque: { topo: 585, altura: 800 },
          nota: 'Tela da demonstração, com outros valores fictícios',
          narracao: contas.paragraphs[4],
          min: 10,
        },
        {
          tipo: 'citacao',
          rotulo: 'Antes de pagar',
          titulo: 'À vista ou parcelado?',
          texto: 'As condições do IPVA e do IPTU são definidas por cada estado ou prefeitura. Confira datas e condições no site oficial.',
          fonte: 'Secretaria da Fazenda do seu estado ou da sua prefeitura',
          narracao: contas.paragraphs[3].replace('As condições de pagamento à vista ou parcelado', 'As condições de pagamento do IPVA e do IPTU, à vista ou parcelado,'),
          min: 7,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça a Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça a Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'IPVA, IPTU, matrícula e material escolar chegam em certas épocas, e muitas se concentram no começo do ano. Neste vídeo: por que essas contas não são imprevistos, um exemplo fictício de como somar o ano e dividir por 12, o que a lei diz sobre a lista de material e como deixar tudo anotado na Clarevo.',
        '',
        'Valores do exemplo são fictícios. As telas são da demonstração da Clarevo, com dados fictícios. Este vídeo não é recomendação financeira nem jurídica: confira as datas e as condições nos sites oficiais.',
        '',
        'Para ler com calma, com as fontes:',
        `${contas.title}: https://clarevo.app.br/aprender/${contas.slug}.html`,
        `${aulas.title}: https://clarevo.app.br/aprender/${aulas.slug}.html`,
        '',
        'Conheça a Clarevo: https://clarevo.app.br/comece.html',
      ],
      fontes: [...contas.sources, ...aulas.sources].filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
  ];
}

module.exports = { videos, lerExemploDoAno, centavos };
