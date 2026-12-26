'use strict';
/**
 * Os vídeos animados do canal do Clarevo no YouTube (D-130, item 6: os mesmos assuntos do Instagram, em outra linguagem).
 *
 * Cada vídeo é uma lista de cenas. O texto de cada cena vem dos temas de Aprender (`packages/core/src/learn`), que têm fonte, data de
 * revisão e exemplo calculado e testado: o vídeo nunca reescreve um número à mão. A narração sugerida de cada cena vira a legenda (.srt)
 * e o roteiro para gravar a voz; a duração da cena sai do tamanho da narração (cerca de 15 caracteres por segundo, no ritmo de uma fala
 * calma), então a legenda nunca corre mais que a voz.
 *
 * Tipos de cena (desenhados em `scripts/gerar-youtube.js`): abertura, lista, exemplo, compara, taxa, citacao, tela e fechamento.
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

/**
 * Os valores do exemplo de "parcelado-ou-a-vista": "Uma compra de R$ 1.200,00 sai em 10 parcelas de R$ 120,00 "sem juros" ou por
 * R$ 1.080,00 à vista. Parcelar custa R$ 120,00 a mais, o que equivale a juros de 1,96% ao mês (26,27% ao ano). Se a primeira parcela
 * for paga no ato da compra, a taxa embutida sobe para 2,42% ao mês (33,28% ao ano)."
 */
function lerExemploParcelado(exemplo) {
  const m = /compra de (R\$ [\d.]+,\d{2}) sai em (\d+) parcelas de (R\$ [\d.]+,\d{2}) "sem juros" ou por (R\$ [\d.]+,\d{2}) à vista\. Parcelar custa (R\$ [\d.]+,\d{2}) a mais, o que equivale a juros de ([\d,]+%) ao mês \(([\d,]+%) ao ano\)\..*sobe para ([\d,]+%) ao mês \(([\d,]+%) ao ano\)/.exec(exemplo);
  if (!m) throw new Error(`o exemplo do tema "parcelado-ou-a-vista" mudou e o vídeo Y02 precisa ser revisto: ${exemplo}`);
  return { total: m[1], parcelas: Number(m[2]), parcela: m[3], aVista: m[4], diferenca: m[5], mes: m[6], ano: m[7], mesNoAto: m[8], anoNoAto: m[9] };
}

/**
 * Os valores do exemplo de "reserva-imprevistos": "Com gastos essenciais de R$ 3.750,00 por mês, 1 mês de reserva é R$ 3.750,00;
 * 3 meses, R$ 11.250,00; 6 meses, R$ 22.500,00; 12 meses, R$ 45.000,00. Guardando R$ 500,00 por mês, o primeiro mês de reserva fica
 * completo no 8º mês."
 */
function lerExemploReserva(exemplo) {
  const m = /gastos essenciais de (R\$ [\d.]+,\d{2}) por mês, 1 mês de reserva é (R\$ [\d.]+,\d{2}); 3 meses, (R\$ [\d.]+,\d{2}); 6 meses, (R\$ [\d.]+,\d{2}); 12 meses, (R\$ [\d.]+,\d{2})\. Guardando (R\$ [\d.]+,\d{2}) por mês, o primeiro mês de reserva fica completo no (\d+)º mês/.exec(exemplo);
  if (!m) throw new Error(`o exemplo do tema "reserva-imprevistos" mudou e o vídeo Y03 precisa ser revisto: ${exemplo}`);
  return {
    essenciais: m[1],
    metas: [1, 3, 6, 12].map((meses, k) => ({ meses, valor: m[2 + k] })),
    mensal: m[6],
    mesCompleto: Number(m[7]),
  };
}

/**
 * Os valores do exemplo de "gasto-fixo-variavel": "Aluguel de R$ 2.500,00 e internet de R$ 120,00 somam R$ 2.620,00 em gastos fixos.
 * Mercado de R$ 1.100,00 e luz de R$ 172,40 somam R$ 1.272,40 em gastos variáveis. O mês fica em R$ 3.892,40."
 */
function lerExemploFixoVariavel(exemplo) {
  const v = '(R\\$ [\\d.]+,\\d{2})';
  const grupo = (tipo) => new RegExp(`(\\p{L}+) de ${v} e (\\p{L}+) de ${v} somam ${v} em gastos ${tipo}`, 'u').exec(exemplo);
  const f = grupo('fixos');
  const g = grupo('variáveis');
  const mes = new RegExp(`O mês fica em ${v}`).exec(exemplo);
  if (!f || !g || !mes) throw new Error(`o exemplo do tema "gasto-fixo-variavel" mudou e o vídeo Y04 precisa ser revisto: ${exemplo}`);
  const nome = (x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
  const itens = (m) => [{ nome: nome(m[1]), valor: m[2] }, { nome: nome(m[3]), valor: m[4] }];
  return { fixos: { itens: itens(f), total: f[5] }, variaveis: { itens: itens(g), total: g[5] }, mes: mes[1] };
}

/**
 * O orçamento da demonstração (D-041), lido do código de `packages/core/src/demo.ts`: cada `setCategoryBudget` dá o orçado, e o
 * comentário "Usado em outubro (competência): ..." dá o usado (o mesmo da captura `docs/telas/200_orcamento.png`). Os textos do card
 * (percentual, quanto falta, quanto passou) saem da própria função do app, `budgetRow`.
 */
function lerOrcamentoDaDemo(fonte) {
  const orcado = {};
  for (const m of fonte.matchAll(/setCategoryBudget\(newOperationKey\(\), ctx, '([^']+)', '2026-10', 0, ([\d_]+)\)/g)) orcado[m[1]] = Number(m[2].replace(/_/g, ''));
  const linha = /Usado em outubro \(competência\): Moradia (R\$ [\d.]+,\d{2})[^,]*, Mercado (R\$ [\d.]+,\d{2}) e Lazer (R\$ [\d.]+,\d{2})/.exec(fonte);
  if (!linha || Object.keys(orcado).join(',') !== 'Moradia,Mercado,Lazer') throw new Error('o orçamento da demonstração mudou e o vídeo Y06 precisa ser revisto');
  const usado = { Moradia: centavos(linha[1]), Mercado: centavos(linha[2]), Lazer: centavos(linha[3]) };
  return Object.keys(orcado).map((categoria) => ({ categoria, orcadoCents: orcado[categoria], usadoCents: usado[categoria] }));
}

/**
 * Os valores do exemplo de "imposto-de-renda": "Com imposto a pagar de R$ 1.200,00, a quota única é de R$ 1.200,00. Em 8 quotas, cada
 * uma é de R$ 150,00, acima do mínimo de R$ 50,00, sem contar os juros das quotas depois da primeira."
 */
function lerExemploImposto(exemplo) {
  const m = /imposto a pagar de (R\$ [\d.]+,\d{2}), a quota única é de (R\$ [\d.]+,\d{2})\. Em (\d+) quotas, cada uma é de (R\$ [\d.]+,\d{2}), acima do mínimo de (R\$ [\d.]+,\d{2})/.exec(exemplo);
  if (!m) throw new Error(`o exemplo do tema "imposto-de-renda" mudou e o vídeo Y05 precisa ser revisto: ${exemplo}`);
  return { imposto: m[1], unica: m[2], quotas: Number(m[3]), quota: m[4], minimo: m[5] };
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

  // Y02: o exemplo do tema, conferido também pela calculadora do app com os mesmos números (a mesma conta da tela que o vídeo mostra).
  const parc = tema('parcelado-ou-a-vista');
  const ep = lerExemploParcelado(parc.example);
  const pct = (x) => `${(x * 100).toFixed(2).replace('.', ',')}%`;
  const reais = (c) => `R$ ${(c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const calc = (primeira) => cat.CALC.calcParceladoOuAVista({ aVista: ep.aVista.replace('R$ ', ''), parcelas: String(ep.parcelas), parcela: ep.parcela.replace('R$ ', ''), primeiraNaCompra: primeira });
  const c0 = calc(false);
  const c1 = calc(true);
  if (!c0.ok || !c1.ok) throw new Error('a calculadora "Parcelado ou à vista?" recusou os números do exemplo do Y02');
  const confere = [
    [reais(c0.result.totalCents), ep.total], [reais(c0.result.differenceCents), ep.diferenca],
    [pct(c0.result.monthlyRate), ep.mes], [pct(c0.result.annualRate), ep.ano], [pct(c1.result.monthlyRate), ep.mesNoAto], [pct(c1.result.annualRate), ep.anoNoAto],
  ];
  for (const [conta, tema_] of confere) if (conta !== tema_) throw new Error(`Y02: a calculadora dá ${conta} e o tema diz ${tema_}`);
  if (centavos(ep.parcela) * ep.parcelas !== centavos(ep.total)) throw new Error('Y02: as parcelas não somam o total');

  // Y03: o exemplo do tema, conferido pela calculadora "Quanto guardar para imprevistos?" do app (a mesma conta da reserva em Metas).
  const res = tema('reserva-imprevistos');
  const er = lerExemploReserva(res.example);
  const semReais = (r) => r.replace('R$ ', '');
  for (const meta of er.metas) {
    const r = cat.CALC.calcReserva({ essenciais: semReais(er.essenciais), meses: String(meta.meses), guardado: '', mensal: semReais(er.mensal) });
    if (!r.ok) throw new Error('a calculadora "Quanto guardar para imprevistos?" recusou os números do exemplo do Y03');
    if (reais(r.result.targetCents) !== meta.valor) throw new Error(`Y03: a calculadora dá ${reais(r.result.targetCents)} para ${meta.meses} meses e o tema diz ${meta.valor}`);
    if (meta.meses === 1 && r.result.monthsToTarget !== er.mesCompleto) throw new Error(`Y03: a calculadora dá ${r.result.monthsToTarget} meses e o tema diz ${er.mesCompleto}`);
  }
  const guardadoAntes = reais(centavos(er.mensal) * (er.mesCompleto - 1));
  const fonteRes = res.sources.find((s) => /CVM/.test(s.publisher || ''));
  if (!fonteRes) throw new Error('o tema "reserva-imprevistos" não traz mais a fonte da CVM que o vídeo Y03 cita');

  // Y04: o exemplo de "gasto-fixo-variavel", com as somas conferidas aqui.
  const fv = tema('gasto-fixo-variavel');
  const ef = lerExemploFixoVariavel(fv.example);
  for (const grupo of [ef.fixos, ef.variaveis]) {
    if (grupo.itens.reduce((t, i) => t + centavos(i.valor), 0) !== centavos(grupo.total)) throw new Error(`Y04: a soma de ${grupo.total} não fecha`);
  }
  if (centavos(ef.fixos.total) + centavos(ef.variaveis.total) !== centavos(ef.mes)) throw new Error('Y04: o total do mês não fecha');
  const fonteBc = fv.sources.find((s) => /Banco Central/.test(s.publisher || ''));
  const fonteCvmFv = fv.sources.find((s) => /CVM/.test(s.publisher || ''));
  if (!fonteBc || !fonteCvmFv) throw new Error('o tema "gasto-fixo-variavel" não traz mais as fontes que o vídeo Y04 cita');
  // Espaço que não quebra depois de "R$", para o valor não ficar partido entre duas linhas do cartão.
  // Y06: o orçamento da demonstração, com os textos do card calculados pela função do app.
  const { carregarTs, carregarTypescript } = require('../site/catalogo');
  const [orc] = carregarTs(carregarTypescript(), ['budget.ts']);
  const fs = require('node:fs');
  const path = require('node:path');
  const linhasOrc = lerOrcamentoDaDemo(fs.readFileSync(path.join(__dirname, '..', '..', 'packages', 'core', 'src', 'demo.ts'), 'utf8'));
  const card = (cat_) => {
    const l = linhasOrc.find((x) => x.categoria === cat_);
    return { ...l, ...orc.budgetRow({ category: cat_, budgetCents: l.orcadoCents, usedCents: l.usadoCents, budgetId: 'y06', budgetVersion: 1, budgetFrom: '2026-10' }) };
  };
  const mercadoOrc = card('Mercado');
  const lazerOrc = card('Lazer');
  if (mercadoOrc.level !== 0 || lazerOrc.level !== 2) throw new Error('Y06: o exemplo do orçamento não tem mais Mercado abaixo de 80% e Lazer acima de 100%');
  const guiaOrc = cat.GUIA.find((g) => g.id === 'orcamento');
  if (!guiaOrc) throw new Error('o passo "orcamento" do guia sumiu e o vídeo Y06 precisa ser revisto');
  const fonteBcbOrc = fv.sources.find((s_) => /Banco Central/.test(s_.publisher || ''));
  const R = (c) => reais(c);
  // "a 1ª parcela no mês da compra, a 2ª no mês seguinte, e assim por diante, mesmo antes de a fatura ser paga."
  const parcelas = /: (a 1ª parcela[^.]+\.)/.exec(orc.BUDGET_TEXT.cardRule)?.[1];
  if (!parcelas) throw new Error('a regra do cartão no orçamento mudou e o vídeo Y06 precisa ser revisto');
  // Y05: o exemplo de "imposto-de-renda", com as contas conferidas aqui.
  const ir = tema('imposto-de-renda');
  const ei = lerExemploImposto(ir.example);
  if (centavos(ei.unica) !== centavos(ei.imposto) || centavos(ei.quota) * ei.quotas !== centavos(ei.imposto) || centavos(ei.quota) < centavos(ei.minimo)) {
    throw new Error('Y05: as quotas do exemplo não fecham');
  }
  const prazo = /em (\d{4}), o prazo foi de ([^.]+)\./.exec(ir.paragraphs[0]);
  if (!prazo) throw new Error('o tema "imposto-de-renda" não traz mais o prazo do ano e o vídeo Y05 precisa ser revisto');
  const somaGrupo = (g) => g.itens.map((i) => `${i.nome} ${i.valor.replace('R$ ', 'R$\u00a0')}`).join(' + ');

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
          rotulo: 'No Clarevo',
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
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'IPVA, IPTU, matrícula e material escolar chegam em certas épocas, e muitas se concentram no começo do ano. Neste vídeo: por que essas contas não são imprevistos, um exemplo fictício de como somar o ano e dividir por 12, o que a lei diz sobre a lista de material e como deixar tudo anotado no Clarevo.',
        '',
        'Valores do exemplo são fictícios. As telas são da demonstração do Clarevo, com dados fictícios. Este vídeo não é recomendação financeira nem jurídica: confira as datas e as condições nos sites oficiais.',
        '',
        'Para ler com calma, com as fontes:',
        `${contas.title}: https://clarevo.app.br/aprender/${contas.slug}`,
        `${aulas.title}: https://clarevo.app.br/aprender/${aulas.slug}`,
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: [...contas.sources, ...aulas.sources].filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
    {
      id: 'y02',
      slug: 'y02-parcelado-ou-a-vista',
      titulo: 'Parcelado "sem juros" tem juros? Parcelado ou à vista',
      temas: [parc.slug],
      capa: { titulo: 'Parcelado “sem juros” tem juros?', tamanho: 132, rotulo: 'Exemplo fictício', chips: [`${ep.parcelas} × ${ep.parcela}`, `À vista ${ep.aVista}`] },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: 'Parcelado ou à vista?',
          titulo: 'Parcelado “sem juros” tem juros?',
          sub: 'Depende do preço à vista.',
          narracao: 'Parcelado "sem juros" tem juros? Depende do preço à vista.',
          min: 5,
        },
        {
          tipo: 'compara',
          rotulo: 'Exemplo fictício',
          titulo: 'A mesma compra, dois preços',
          esquerda: { nome: `Em ${ep.parcelas} parcelas “sem juros”`, valor: `${ep.parcelas} × ${ep.parcela}`, total: `Total: ${ep.total}` },
          direita: { nome: 'À vista', valor: ep.aVista, total: 'Com desconto' },
          diferenca: `Parcelar custa ${ep.diferenca} a mais`,
          rodape: parc.hypotheses,
          narracao: `Num exemplo fictício, ${frases(parc.example, 1).replace(/^Uma compra/, 'uma compra')} Parcelar custa ${ep.diferenca} a mais.`,
          min: 10,
        },
        {
          tipo: 'taxa',
          rotulo: 'Os juros embutidos',
          titulo: `Esses ${ep.diferenca} equivalem a`,
          valor: `${ep.mes} ao mês`,
          extra: `${ep.ano} ao ano`,
          texto: 'É a taxa que faz as parcelas valerem hoje o mesmo que o preço à vista, em juros compostos.',
          rodape: 'Exemplo fictício, calculado só com estes números: não é a taxa de um contrato nem o custo efetivo total.',
          narracao: `Esses ${ep.diferenca} equivalem a juros de ${ep.mes} ao mês, ou ${ep.ano} ao ano: é a taxa que faz as parcelas valerem hoje o mesmo que o preço à vista.`,
          min: 10,
        },
        {
          tipo: 'taxa',
          rotulo: 'E se a primeira for no ato?',
          titulo: 'Com a primeira parcela paga na compra, a taxa sobe para',
          valor: `${ep.mesNoAto} ao mês`,
          extra: `${ep.anoNoAto} ao ano`,
          texto: `Uma parcela já sai na compra: ficam ${reais(c1.result.financedCents)} financiados em ${c1.result.financedInstallments} parcelas, e os mesmos ${ep.diferenca} a mais pesam sobre menos dinheiro, por menos tempo.`,
          rodape: 'Exemplo fictício, com os mesmos números.',
          narracao: `Se a primeira parcela for paga no ato da compra, a taxa embutida sobe para ${ep.mesNoAto} ao mês, ou ${ep.anoNoAto} ao ano.`,
          min: 8,
        },
        {
          tipo: 'citacao',
          rotulo: 'O que diz a lei',
          titulo: 'Preço diferente conforme o prazo ou a forma de pagamento pode.',
          texto: 'Mas a loja precisa informar esses descontos em local e formato visíveis.',
          fonte: 'Fonte: Lei nº 13.455/2017',
          narracao: parc.paragraphs[0].split(/(?<=\.)\s+/).slice(2).join(' '),
          min: 9,
        },
        {
          tipo: 'citacao',
          rotulo: 'Compra a prazo com crédito',
          titulo: 'Antes de fechar, a loja precisa informar',
          texto: 'o preço em reais, os juros de mora, a taxa efetiva anual de juros, os acréscimos previstos em lei, o número e a periodicidade das parcelas e a soma total a pagar, com e sem financiamento.',
          fonte: 'Fonte: Código de Defesa do Consumidor, art. 52',
          narracao: parc.paragraphs[1],
          min: 10,
        },
        {
          tipo: 'tela',
          rotulo: 'No Clarevo',
          titulo: 'A calculadora faz essa conta.',
          texto: 'Em “Parcelado ou à vista?”, você digita o preço à vista, as parcelas e o valor de cada uma, e vê quanto o parcelado custa a mais.',
          imagem: 'docs/telas/57_calc_parcelado.png',
          destaque: { topo: 370, altura: 870 },
          nota: 'Tela da demonstração, com o mesmo exemplo fictício',
          narracao: 'No Clarevo, a calculadora Parcelado ou à vista? faz essa conta com os números que você digitar, mostra a taxa embutida e deixa anotar a compra como parcelamento.',
          min: 9,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'Parcelado "sem juros" tem juros? Quando há desconto à vista, o parcelado passa a ter um custo: a diferença entre o total parcelado e o preço à vista. Neste vídeo, um exemplo fictício com a conta da taxa embutida, o que muda quando a primeira parcela é paga na compra e o que a lei manda a loja informar.',
        '',
        `Para conferir uma compra de verdade, ${frases(parc.paragraphs[2], 2).replace(/^Para comparar, /, '')}`,
        '',
        'Valores do exemplo são fictícios. A tela é da demonstração do Clarevo. A taxa do vídeo é calculada só com os números do exemplo: não é a taxa de um contrato nem o custo efetivo total. Este vídeo não é recomendação financeira.',
        '',
        'Para ler com calma, com as fontes:',
        `${parc.title}: https://clarevo.app.br/aprender/${parc.slug}`,
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: parc.sources.filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
    {
      id: 'y03',
      slug: 'y03-reserva-para-imprevistos',
      titulo: 'Reserva para imprevistos: quanto guardar e para quê',
      temas: [res.slug],
      capa: { titulo: 'Quanto guardar para imprevistos?', tamanho: 132, chips: er.metas.map((m) => (m.meses === 1 ? '1 mês' : `${m.meses} meses`)) },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: res.title,
          titulo: 'Quanto guardar para imprevistos?',
          sub: 'E para que serve esse dinheiro?',
          narracao: 'Quanto guardar para imprevistos? E para que serve esse dinheiro?',
          min: 5,
        },
        {
          tipo: 'lista',
          rotulo: 'Para que serve',
          titulo: 'Cobre os gastos essenciais quando algo foge do plano.',
          itens: ['Perda de renda', 'Um conserto', 'Um problema de saúde'],
          narracao: res.paragraphs[0],
          min: 8,
        },
        {
          tipo: 'exemplo',
          rotulo: 'Exemplo fictício',
          titulo: 'Gastos essenciais vezes os meses',
          itens: er.metas.map((m) => ({ nome: m.meses === 1 ? '1 mês' : `${m.meses} meses`, valor: m.valor })),
          totalNome: 'Gastos essenciais por mês',
          ano: er.essenciais,
          pilula: 'vezes os meses que você escolher',
          rodape: res.hypotheses,
          narracao: `Num exemplo fictício, ${frases(res.example, 1).replace(/^Com/, 'com')}`,
          min: 12,
        },
        {
          tipo: 'citacao',
          rotulo: 'Quantos meses?',
          titulo: 'De 6 a 12 meses de gastos, conforme o tipo de renda.',
          texto: 'A escolha depende do tipo de renda, fixa ou variável, da estabilidade do emprego e de quantas pessoas contribuem para a renda da casa.',
          fonte: `Fonte: ${fonteRes.publisher}`,
          narracao: frases(res.paragraphs[1], 1),
          min: 9,
        },
        {
          tipo: 'citacao',
          rotulo: 'Para começar',
          titulo: 'Uma meta menor também é um começo.',
          texto: 'Exemplo de meta para começar: 1, 3 ou 6 meses de despesas.',
          fonte: `Fonte: ${fonteRes.publisher}`,
          narracao: res.paragraphs[1].split(/(?<=\.)\s+/).slice(1).join(' '),
          min: 7,
        },
        {
          tipo: 'taxa',
          rotulo: 'Um passo de cada vez',
          titulo: `Guardando ${er.mensal} por mês, o primeiro mês de reserva fica completo no`,
          valor: `${er.mesCompleto}º mês`,
          extra: `${er.metas[0].valor} ÷ ${er.mensal} por mês = ${String(centavos(er.metas[0].valor) / centavos(er.mensal)).replace('.', ',')} meses`,
          texto: `Em ${er.mesCompleto - 1} meses, ficam ${guardadoAntes} guardados. No ${er.mesCompleto}º, a reserva de 1 mês fica completa.`,
          rodape: 'Exemplo fictício: gastos essenciais e valor guardado por mês. Sem rendimento e sem resgates no período.',
          narracao: `No mesmo exemplo, ${frases(res.example, 2).split(/(?<=\.)\s+/)[1].replace(/^Guardando/, 'guardando')} Em ${er.mesCompleto - 1} meses, ficam ${guardadoAntes} guardados.`,
          min: 9,
        },
        {
          tipo: 'citacao',
          rotulo: 'Só para imprevistos',
          titulo: 'Contas previsíveis ficam no planejamento do ano.',
          texto: 'A reserva é só para imprevistos, como problemas médicos, demissão ou reparo em casa. Por isso, precisa de acesso rápido ao dinheiro e pouca oscilação de valor.',
          fonte: `Fonte: ${fonteRes.publisher}`,
          narracao: res.paragraphs[2].replace(/ \(veja "[^"]+"\)/, ''),
          min: 10,
        },
        {
          tipo: 'tela',
          rotulo: 'No Clarevo',
          titulo: 'A reserva fica em Metas.',
          texto: 'Os gastos essenciais podem vir sugeridos pelo que você anotou, e você ajusta. Você escolhe quantos meses cobrir, com a referência da CVM ao lado, e anota cada valor que guardar.',
          imagem: 'docs/telas/126_reserva.png',
          destaque: { topo: 195, altura: 1125 },
          nota: 'Tela da demonstração, com o mesmo exemplo fictício',
          narracao: 'No Clarevo, a reserva para imprevistos fica em Metas. Os gastos essenciais podem vir sugeridos pelo que você anotou, e você ajusta. Depois, é só escolher quantos meses cobrir e anotar cada valor que guardar. A calculadora Quanto guardar para imprevistos? faz a mesma conta com os seus números.',
          min: 10,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'Quanto guardar para imprevistos, e para que serve esse dinheiro? Neste vídeo: o que a reserva cobre, um exemplo fictício com 1, 3, 6 e 12 meses de gastos essenciais, o que o Portal do Investidor, da CVM, diz sobre quantos meses guardar e por que contas previsíveis ficam fora da reserva.',
        '',
        'Valores do exemplo são fictícios, sem rendimento. A tela é da demonstração do Clarevo. Este vídeo não é recomendação financeira nem indica onde guardar o dinheiro.',
        '',
        'Para ler com calma, com as fontes:',
        `${res.title}: https://clarevo.app.br/aprender/${res.slug}`,
        `${contas.title}: https://clarevo.app.br/aprender/${contas.slug}`,
        'Calculadora "Quanto guardar para imprevistos?": https://clarevo.app.br/calculadoras/reserva',
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: res.sources.filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
    {
      id: 'y04',
      slug: 'y04-gasto-fixo-e-variavel',
      titulo: 'Gasto fixo e gasto variável: o que se repete e o que muda todo mês',
      temas: [fv.slug],
      capa: { titulo: 'Gasto fixo ou variável?', chips: ['Aluguel', 'Internet', 'Mercado', 'Luz'] },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: fv.title,
          titulo: 'O que se repete e o que muda todo mês.',
          sub: 'Separar os dois ajuda a planejar o mês.',
          narracao: 'Gasto fixo e gasto variável: o que se repete e o que muda todo mês.',
          min: 5,
        },
        {
          tipo: 'lista',
          rotulo: 'Gasto fixo',
          titulo: 'Se repete com valor igual ou quase igual todo mês.',
          itens: ['Aluguel', 'Escola', 'Internet', 'Prestações'],
          // "Prestações" no lugar de "parcelas": no Clarevo, parcela de compra no cartão fica na fatura, não vira gasto fixo.
          narracao: frases(fv.paragraphs[0], 1).replace('e parcelas', 'e prestações de financiamento'),
          min: 7,
        },
        {
          tipo: 'citacao',
          rotulo: 'A definição do Banco Central',
          titulo: 'Despesa fixa varia pouco ou nada.',
          texto: 'Despesas fixas são as que não variam ou variam muito pouco, como o aluguel e a prestação de um financiamento.',
          fonte: 'Fonte: Banco Central do Brasil, Caderno de Educação Financeira',
          narracao: 'No Caderno de Educação Financeira do Banco Central, despesas fixas são as que não variam ou variam muito pouco, como o aluguel e a prestação de um financiamento.',
          min: 9,
        },
        {
          tipo: 'lista',
          rotulo: 'Gasto variável',
          titulo: 'Muda conforme o uso ou as escolhas do mês.',
          itens: ['Mercado', 'Luz', 'Água', 'Lazer'],
          narracao: fv.paragraphs[0].split(/(?<=\.)\s+/).slice(1).join(' '),
          min: 10,
        },
        {
          tipo: 'compara',
          rotulo: 'Exemplo fictício',
          titulo: 'Um mês, dois grupos',
          esquerda: { nome: 'Gastos fixos', valor: ef.fixos.total, total: somaGrupo(ef.fixos) },
          direita: { nome: 'Gastos variáveis', valor: ef.variaveis.total, total: somaGrupo(ef.variaveis) },
          diferenca: `O mês fica em ${ef.mes}`,
          rodape: fv.hypotheses,
          narracao: `Num exemplo fictício, ${fv.example.charAt(0).toLowerCase()}${fv.example.slice(1)}`,
          // Seis valores em reais ditos por extenso levam mais tempo que o texto escrito.
          min: 19,
        },
        {
          tipo: 'citacao',
          rotulo: 'Contas de certas épocas',
          titulo: 'Impostos, seguros e matrícula entram no planejamento do ano.',
          texto: 'O guia de planejamento da CVM fala em registrar as despesas que não são mensais. E o Portal do Investidor lembra que a reserva é só para imprevistos, não para tributos e matrículas, que já se sabe que vão chegar.',
          fonte: `Fonte: ${fonteCvmFv.publisher}`,
          narracao: fv.paragraphs[1].replace(/ \(veja "[^"]+"\)/, ''),
          min: 9,
        },
        {
          tipo: 'lista',
          rotulo: 'Por que separar',
          titulo: 'Separar os dois ajuda a ver:',
          itens: ['O que já tem destino antes de o mês começar', 'Onde há espaço para ajustes'],
          narracao: frases(fv.paragraphs[2], 1),
          min: 8,
        },
        {
          tipo: 'tela',
          rotulo: 'No Clarevo',
          titulo: 'O que vem todo mês vira gasto fixo.',
          texto: 'Mesmo a conta de luz, que muda de valor: ela entra com o valor de referência que você informou, marcado como estimado, até você informar o valor da conta. Cada mês vira uma conta a pagar, e só o que você marca como paga entra em Pago.',
          imagem: 'docs/telas/25_gastos_fixos.png',
          destaque: { topo: 185, altura: 410 },
          nota: 'Tela da demonstração, com outros valores fictícios',
          // A luz é gasto variável no exemplo e pode ser gasto fixo no Clarevo: a fala liga as duas ideias (D-024, item 4).
          narracao: 'No Clarevo, o que vem todo mês pode virar um gasto fixo, mesmo quando o valor muda, como a luz. Cada mês vira uma conta a pagar. A conta de luz entra com o valor de referência que você informou, marcado como estimado, até você informar o valor da conta.',
          min: 12,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'Qual a diferença entre gasto fixo e gasto variável? Neste vídeo: o que se repete e o que muda todo mês, um exemplo fictício com os dois grupos somados, onde entram as contas de certas épocas, como impostos e matrícula, e como deixar o que se repete anotado no Clarevo.',
        '',
        'Valores do exemplo são fictícios. A tela é da demonstração do Clarevo, com dados fictícios. Este vídeo não é recomendação financeira.',
        '',
        'Para ler com calma, com as fontes:',
        `${fv.title}: https://clarevo.app.br/aprender/${fv.slug}`,
        `${contas.title}: https://clarevo.app.br/aprender/${contas.slug}`,
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: fv.sources.filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
    {
      id: 'y05',
      slug: 'y05-declaracao-do-imposto-de-renda',
      titulo: 'Declaração do Imposto de Renda: prazo, multa e quotas',
      temas: [ir.slug],
      capa: { titulo: 'Imposto de Renda: prazo, multa e quotas', tamanho: 120, chips: ['Informes', 'Prazo', 'Quotas'] },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: ir.title,
          titulo: 'A declaração tem data marcada.',
          sub: 'Com as regras da declaração de 2026: confira as do ano no site da Receita.',
          narracao: 'A declaração do Imposto de Renda tem data marcada. E dá para se preparar antes. Este vídeo usa as regras da declaração de 2026: confira as do ano no site da Receita.',
          min: 5,
        },
        {
          tipo: 'lista',
          rotulo: 'Uma vez por ano',
          titulo: 'Com os rendimentos e as despesas do ano anterior.',
          itens: ['Informes de rendimentos', 'Comprovantes de despesas', 'O prazo da Receita'],
          narracao: ir.paragraphs[0],
          min: 10,
        },
        {
          tipo: 'citacao',
          rotulo: 'Para preencher',
          titulo: 'Os informes chegam até o último dia útil de fevereiro.',
          texto: 'As fontes pagadoras fornecem o informe de rendimentos até o último dia útil de fevereiro.',
          fonte: 'Fonte: Receita Federal',
          narracao: ir.paragraphs[1],
          min: 10,
        },
        {
          tipo: 'citacao',
          rotulo: 'Depois do prazo',
          titulo: 'Entregar depois do prazo tem multa.',
          texto: 'De 1% ao mês ou fração de atraso sobre o imposto devido, mesmo que já pago, com mínimo de R$ 165,74 e máximo de 20% do imposto.',
          fonte: 'Fonte: Receita Federal',
          narracao: `${ir.paragraphs[2]} Cada parte de um mês de atraso já conta como um mês inteiro.`,
          min: 10,
        },
        {
          tipo: 'citacao',
          rotulo: 'As quotas',
          titulo: 'Até 8 quotas, nenhuma menor que R$ 50,00.',
          texto: 'Imposto menor que R$ 100,00 é pago de uma vez. A primeira quota, paga no prazo, não tem juros; as demais recebem juros pela taxa Selic.',
          fonte: 'Fonte: Receita Federal, Perguntas e Respostas IRPF 2026',
          narracao: ir.paragraphs[3].replace(/ \(veja "[^"]+"\)/, ''),
          min: 12,
        },
        {
          tipo: 'compara',
          rotulo: 'Exemplo fictício',
          titulo: `Imposto a pagar de ${ei.imposto}`,
          esquerda: { nome: 'Quota única', valor: ei.unica, total: 'Paga de uma vez' },
          direita: { nome: `Em ${ei.quotas} quotas`, valor: `${ei.quotas} × ${ei.quota}`, total: 'Mais os juros das quotas depois da primeira' },
          diferenca: `Cada quota tem pelo menos ${ei.minimo}`,
          rodape: `Exemplo fictício: imposto a pagar de ${ei.imposto}, sem multa e sem os juros das quotas.`,
          narracao: `Num exemplo fictício, ${ir.example.charAt(0).toLowerCase()}${ir.example.slice(1)}`,
          min: 12,
        },
        {
          tipo: 'tela',
          rotulo: 'No Clarevo',
          titulo: 'Cada quota pode virar uma conta a pagar.',
          texto: 'O Clarevo não calcula nem entrega a declaração. Em Contas a pagar, toque em "Anotar conta a pagar" e anote cada quota com o vencimento do mês.',
          imagem: 'docs/telas/175_contas_a_pagar_outubro.png',
          destaque: { topo: 480, altura: 860 },
          nota: 'Tela da demonstração, com outras contas fictícias',
          narracao: ir.paragraphs[4],
          min: 10,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'A declaração do Imposto de Renda tem data marcada. Neste vídeo: o que entra na declaração, quando chegam os informes de rendimentos, a multa por atraso, como funcionam as quotas, com um exemplo fictício, e como anotar cada quota no Clarevo.',
        '',
        `As datas mudam a cada ano: o vídeo cita o prazo de ${prazo[1]} só como referência. Confira o prazo do ano e quem precisa declarar no site da Receita Federal.`,
        '',
        'Valores do exemplo são fictícios. A tela é da demonstração do Clarevo. Este vídeo não é recomendação financeira nem orientação tributária. O Clarevo não calcula nem entrega a declaração.',
        '',
        'Para ler com calma, com as fontes:',
        `${ir.title}: https://clarevo.app.br/aprender/${ir.slug}`,
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: ir.sources.filter((s) => s.url).map((s) => `${s.publisher}, ${s.title}: ${s.url}`),
    },
    {
      id: 'y06',
      slug: 'y06-orcamento-por-categoria',
      titulo: 'Orçamento por categoria: quanto ainda cabe no mês?',
      temas: [fv.slug],
      capa: { titulo: 'Quanto ainda cabe no mês?', chips: linhasOrc.map((l) => l.categoria) },
      cenas: [
        {
          tipo: 'abertura',
          rotulo: orc.BUDGET_TEXT.title,
          titulo: 'Quanto ainda cabe no mês?',
          sub: 'Um valor por categoria, e o Clarevo conta o que já foi usado.',
          narracao: 'Quanto ainda cabe no mês? Com um orçamento por categoria, dá para saber.',
          min: 5,
        },
        {
          tipo: 'lista',
          rotulo: 'Como começa',
          titulo: orc.BUDGET_TEXT.intro,
          itens: linhasOrc.map((l) => l.categoria),
          narracao: `${orc.BUDGET_TEXT.intro} O Clarevo mostra quanto já foi usado. Dá para começar com uma categoria só.`,
          min: 8,
        },
        {
          tipo: 'exemplo',
          rotulo: 'Exemplo fictício',
          titulo: 'Mercado em outubro',
          itens: [{ nome: 'Orçado no mês', valor: R(mercadoOrc.orcadoCents) }, { nome: 'Usado até agora', valor: R(mercadoOrc.usadoCents) }],
          totalNome: 'Faltam',
          ano: R(mercadoOrc.leftCents),
          pilula: `Usado: ${mercadoOrc.percentText} do orçamento`,
          rodape: 'Exemplo fictício, da demonstração do Clarevo, em outubro de 2026.',
          narracao: `Num exemplo fictício, o orçamento de Mercado é de ${R(mercadoOrc.orcadoCents)} por mês. Em outubro, já foram usados ${R(mercadoOrc.usadoCents)}, ou ${mercadoOrc.percentText} do orçamento: faltam ${R(mercadoOrc.leftCents)}.`,
          min: 12,
        },
        {
          tipo: 'lista',
          rotulo: 'Perto do limite',
          titulo: `A partir de ${orc.BUDGET_WARN_PERCENT}%, o card avisa.`,
          itens: [`Abaixo de ${orc.BUDGET_WARN_PERCENT}%: só a barra`, `A partir de ${orc.BUDGET_WARN_PERCENT}%: um aviso`, 'Acima de 100%: quanto passou'],
          narracao: `A partir de ${orc.BUDGET_WARN_PERCENT}% do orçamento, o card mostra um aviso, que pode ser dispensado no mês. Acima de 100%, ele diz quanto passou.`,
          min: 9,
        },
        {
          tipo: 'taxa',
          rotulo: 'Exemplo fictício',
          titulo: 'Lazer passou do orçamento em',
          valor: R(lazerOrc.overCents),
          extra: `${lazerOrc.amountLine} · ${lazerOrc.percentText}`,
          texto: 'A barra fica cheia e termina num trecho listrado, com o texto de quanto passou.',
          rodape: 'Exemplo fictício, da demonstração do Clarevo, em outubro de 2026.',
          narracao: `No mesmo exemplo, Lazer tem orçamento de ${R(lazerOrc.orcadoCents)} e chegou a ${R(lazerOrc.usadoCents)}: ${R(lazerOrc.overCents)} acima, ou ${lazerOrc.percentText}. A barra fica cheia, com um trecho listrado.`,
          min: 10,
        },
        {
          tipo: 'citacao',
          rotulo: 'Compra no cartão',
          titulo: 'A compra no cartão conta a partir do mês da compra, uma parcela por mês.',
          // Sem a frase de Pago, que a cena seguinte explica.
          texto: `${parcelas.charAt(0).toUpperCase()}${parcelas.slice(1)} ${orc.BUDGET_TEXT.paidRule}`,
          fonte: 'Como o Clarevo conta, em Orçamento por categoria',
          narracao: `No orçamento, cada compra no cartão conta a partir do mês da compra: ${parcelas} ${orc.BUDGET_TEXT.paidRule}`,
          min: 12,
        },
        {
          tipo: 'citacao',
          rotulo: 'Orçamento e Pago',
          titulo: 'O orçamento conta o usado no mês.',
          texto: 'Pago é o total do que foi pago no mês. A compra no cartão só entra em Pago quando a fatura é paga.',
          fonte: 'Como o Clarevo conta, em Orçamento por categoria',
          narracao: 'O orçamento conta o usado no mês. Pago, no Resumo, é o total do que foi pago no mês, e a compra no cartão só entra em Pago quando a fatura é paga.',
          min: 9,
        },
        {
          tipo: 'citacao',
          rotulo: 'Para ir além',
          titulo: 'Orçamento pessoal ou familiar',
          texto: 'O Caderno de Educação Financeira do Banco Central dedica um módulo ao orçamento pessoal ou familiar.',
          fonte: `Fonte: ${fonteBcbOrc.publisher}, Caderno de Educação Financeira`,
          narracao: 'Para ir além, o Caderno de Educação Financeira do Banco Central dedica um módulo ao orçamento pessoal ou familiar.',
          min: 10,
        },
        {
          tipo: 'tela',
          rotulo: 'No Clarevo',
          titulo: 'Movimentos, Organizar, Orçamento por categoria',
          texto: 'Escolha uma categoria, informe o valor por mês e a partir de qual mês ele vale. Os meses anteriores não mudam.',
          imagem: 'docs/telas/200_orcamento.png',
          destaque: { topo: 925, altura: 625 },
          nota: 'Tela da demonstração, com o mesmo exemplo fictício',
          narracao: 'No Clarevo, o orçamento fica em Movimentos, no card Organizar. Escolha uma categoria, informe o valor por mês e a partir de qual mês ele vale. Os meses anteriores não mudam.',
          min: 11,
        },
        {
          tipo: 'fechamento',
          titulo: 'Cuidar da vida financeira faz parte de cuidar de você.',
          convite: 'Conheça o Clarevo pelo link na descrição.',
          narracao: 'Cuidar da vida financeira faz parte de cuidar de você. Conheça o Clarevo pelo link na descrição.',
          min: 7,
        },
      ],
      descricao: [
        'Quanto ainda cabe no mês? Neste vídeo: como funciona um orçamento por categoria, um exemplo fictício com Mercado e Lazer, o que acontece a partir de 80% e acima de 100%, e como a compra no cartão conta no orçamento do Clarevo.',
        '',
        'Valores do exemplo são fictícios, da demonstração do Clarevo. A tela é da demonstração. Este vídeo não é recomendação financeira.',
        '',
        'Para ler com calma:',
        'Como usar o orçamento por categoria: https://clarevo.app.br/ajuda/organizar',
        `${fv.title}: https://clarevo.app.br/aprender/${fv.slug}`,
        '',
        'Conheça o Clarevo: https://clarevo.app.br/comece',
      ],
      fontes: [guiaOrc.title ? `Clarevo, guia do app: ${guiaOrc.title}` : null, `${fonteBcbOrc.publisher}, ${fonteBcbOrc.title}: ${fonteBcbOrc.url}`].filter(Boolean),
    },
  ];
}

module.exports = { videos, lerExemploDoAno, lerExemploParcelado, lerExemploReserva, lerExemploFixoVariavel, lerOrcamentoDaDemo, lerExemploImposto, centavos };
