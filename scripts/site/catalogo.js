'use strict';
/**
 * O catálogo de Aprender, o calendário de época e o guia de uso do app, lidos do TypeScript do `packages/core` (uma fonte de verdade:
 * o site nunca copia esse texto à mão).
 *
 * Como o TypeScript roda no Node sem pacote novo: o `typescript` que já está instalado (devDependency do core) transpila cada arquivo
 * `.ts` na hora em que ele é carregado (`ts.transpileModule`, sem checar tipos, que é o `npm run typecheck`) e o `require` comum do
 * Node resolve os imports sem extensão. O gancho de `.ts` só existe durante o carregamento e depois é desfeito. O carregamento leva
 * alguns segundos e fica guardado em memória pelo processo.
 */
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { RAIZ } = require('./config');

const CORE_SRC = path.join(RAIZ, 'packages', 'core', 'src');
let guardado = null;

/** O compilador do TypeScript que já está instalado (dependência do core); sem ele, o gerador diz o que fazer. */
function carregarTypescript() {
  try {
    return require('typescript');
  } catch {
    throw new Error('o pacote "typescript" não está instalado: rode "npm install" na raiz do repositório (ele já é dependência do packages/core)');
  }
}

function carregarTs(ts, entradas) {
  const anterior = Module._extensions['.ts'];
  Module._extensions['.ts'] = (modulo, arquivo) => {
    const saida = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      fileName: arquivo,
    }).outputText;
    modulo._compile(saida, arquivo);
  };
  try {
    return entradas.map((e) => require(path.join(CORE_SRC, e)));
  } finally {
    if (anterior) Module._extensions['.ts'] = anterior;
    else delete Module._extensions['.ts'];
  }
}

/**
 * Carrega (uma vez) `learn`, `guide`, as calculadoras, as datas, os planos da assinatura, os indicadores, as fontes de notícias e as respostas do
 * bot de mensagens do core.
 */
function catalogo() {
  if (guardado) return guardado;
  const ts = carregarTypescript();
  const [learn, guide, calc, datas, plano, indicadores, mercado, noticias, dinheiro, boasVindas, telaInicial, mensagem, respostas, contas] = carregarTs(ts, [
    'learn/index.ts',
    'guide/index.ts',
    'calculators/index.ts',
    'dates.ts',
    'plano.ts',
    'indicadores/index.ts',
    'indicadores/conteudo.ts',
    'noticias/fontes.ts',
    'money.ts',
    'welcome.ts',
    'tela-inicial.ts',
    'whatsapp/mensagem.ts',
    'whatsapp/respostas.ts',
    'accounts.ts',
  ]);
  const publicados = learn.publishedTopics().filter((t) => !t.legacy);
  guardado = {
    SECOES: learn.LEARN_SECTIONS,
    TEXTO: learn.LEARN_UI_TEXT,
    CALENDARIO: learn.SEASONAL_CALENDAR,
    /** O título e a legenda do card "Neste mês" do app (`SEASONAL_TEXT`), para o bloco "Neste mês" do início dizer o mesmo (D-143). */
    EPOCA: learn.SEASONAL_TEXT,
    GUIA: guide.GUIDE_ENTRIES,
    GRUPOS_DO_GUIA: guide.GUIDE_GROUPS,
    publicados,
    /** Tema publicado (não legado) por slug, ou undefined. */
    tema: (slug) => publicados.find((t) => t.slug === slug),
    minutosDeLeitura: (t) => learn.topicReadingMinutes(t),
    relacionados: (slug) => learn.relatedTopics(slug).filter((t) => !t.legacy),
    calculadora: (slug) => {
      const l = learn.topicCalculator(slug);
      if (!l) return null;
      return { slug: l.slug, params: { ...l.params }, titulo: calc.calcTitle(l.slug, l.params.modo) };
    },
    tituloDoCalculador: calc.calcTitle,
    /**
     * O catálogo das calculadoras (grupos, lista, textos fixos): a mesma fonte do app, mais as que por enquanto só o site mostra
     * (`SITE_CALCULATORS`, D-106), cada uma no grupo dela, depois das do app.
     */
    CALC_GRUPOS: calc.CALC_GROUPS,
    CALCULADORAS: calc.CALC_GROUPS.flatMap((g) => [...calc.CALCULATORS, ...calc.SITE_CALCULATORS].filter((x) => x.group === g.id)),
    calculadoraPorSlug: (slug) => calc.calculatorBySlug(slug) ?? calc.SITE_CALCULATORS.find((x) => x.slug === slug) ?? null,
    /** Só o site mostra (fora da tela do app)? */
    soNoSite: (slug) => calc.isSiteCalcSlug(slug),
    /** Os campos de uma calculadora, do app (`calcFields`) ou só do site (`SITE_CALC_FIELDS`). */
    camposDaCalculadora: (slug, modo) => (calc.isSiteCalcSlug(slug) ? calc.SITE_CALC_FIELDS[slug] : calc.calcFields(slug, modo)),
    /** O aviso fixo de uma calculadora: o do app (`calcDisclaimer`) ou o da calculadora só do site. */
    avisoDaCalculadora: (slug) => (calc.isSiteCalcSlug(slug) ? calc.SITE_CALCULATORS.find((x) => x.slug === slug).disclaimer : calc.calcDisclaimer(slug)),
    /** Todo o módulo das calculadoras do core (funções de cálculo, campos e textos), para os exemplos calculados na geração. */
    CALC: calc,
    CALC_UI: calc.CALC_UI_TEXT,
    nomeDoMes: (mes) => datas.formatMonthName(`2000-${String(mes).padStart(2, '0')}`),
    dataBR: (iso) => datas.formatDateBR(iso),
    guiaPasso: guide.guideWhere,
    /** Os planos da assinatura (D-083): nomes, preços e os textos da tela Assinatura do app, para a seção Planos do início dizer o mesmo. */
    PLANOS: {
      texto: plano.ACCESS_TEXT,
      nome: plano.PLAN_NAME,
      preco: plano.planPriceAmount,
      porMes: plano.SUBSCRIPTION_SCREEN_TEXT.perMonth,
      /**
       * O plano anual (D-125 e D-127): o preço por ano, " por ano", o equivalente por mês e a nota do anual. A nota é a do site (D-129): o
       * cartão e as lojas renovam a cada período, o Pix não, sem nome de loja.
       */
      precoAnual: (plan) => plano.planPeriodPriceAmount(plan, 'anual'),
      porAno: plano.periodSuffix('anual'),
      equivalente: plano.PLAN_PERIOD_TEXT.equivalent,
      /** "R$ 88,90 a menos que 12 mensalidades" (a mesma conta e a mesma frase da tela Assinatura do app, `PLAN_PERIOD_TEXT.saving`). */
      diferencaDoAnual: plano.PLAN_PERIOD_TEXT.saving,
      notaDoAnual: plano.PLAN_PERIOD_TEXT.noteSite,
      cobrancaAnual: plano.PLAN_PERIOD_TEXT.optionHint.anual,
      /** "No mensal: R$ 29,90 por mês": a outra opção, em letra menor, no anual dos cartões (`PLAN_PERIOD_TEXT.other`, como a tela Assinatura). */
      outroPeriodo: plano.PLAN_PERIOD_TEXT.other,
      /**
       * A escolha entre mensal e anual dos cartões dos planos (D-137), com as palavras da tela Assinatura do app: o nome do grupo ("Período
       * da assinatura"), o nome de cada opção ("Mensal", "Anual"), a ordem e o período já marcado (o mensal primeiro e marcado, decisão do
       * Enzo de 27/11/2026, `PLAN_PERIOD_ORDER` e `PLAN_PERIOD_DEFAULT`).
       */
      escolhaDoPeriodo: plano.PLAN_PERIOD_TEXT.choiceLabel,
      opcaoDoPeriodo: plano.PLAN_PERIOD_TEXT.option,
      ordemDosPeriodos: plano.PLAN_PERIOD_ORDER,
      periodoPadrao: plano.PLAN_PERIOD_DEFAULT,
      /**
       * O preço em centavos de cada plano em cada período (`PLAN_PERIOD_PRICE_CENTS` de `plano-precos.ts`, o mesmo lugar dos preços do app e
       * da função da assinatura na web), os períodos na ordem do app e o nome de cada um ("mensal", "anual"): os dados estruturados dos
       * planos (D-129, `dadosDoApp` em `paginas/planos.js`) saem daqui, sem preço escrito no site.
       */
      centavos: (plan, periodo) => plano.PLAN_PERIOD_PRICE_CENTS[plan][periodo],
      periodos: plano.BILLING_PERIODS,
      /** Centavos em reais, como o app escreve ("R$ 89,70"). */
      reais: dinheiro.formatBRL,
      nomeDoPeriodo: plano.PERIOD_NAME,
      /** Os dias do teste grátis (TRIAL_DAYS), para a pergunta da página Planos. */
      diasDeTeste: plano.TRIAL_DAYS,
      /** O teste grátis nas palavras das boas-vindas do app ("14 dias grátis, sem cartão", `WELCOME_TEXT.trial`). */
      teste: boasVindas.WELCOME_TEXT.trial,
      /** A assinatura aberta no app (SUBSCRIBE_OPEN): fechada, a seção Planos diz que nada é cobrado até o lançamento. */
      aberta: plano.SUBSCRIBE_OPEN === true,
    },
    /**
     * Pôr o Clarevo na tela inicial do celular (D-136): os passos do iPhone e do Android e o que a versão web não faz, os mesmos da folha de
     * Conta no app (`tela-inicial.ts`).
     */
    TELA_INICIAL: { passos: telaInicial.HOME_SCREEN_STEPS, texto: telaInicial.HOME_SCREEN_TEXT },
    /**
     * Anotar por mensagem (D-076 e D-080), para o exemplo de conversa de "Como funciona" no início (D-137): a leitura da mensagem
     * (`readWhatsAppMessage`), a resposta de verdade do bot para o resultado do banco (`whatsappOutcomeReply`, com o canal `telegram`) e o nome da
     * conta que todo espaço novo ganha (`DEFAULT_ACCOUNT_NAME`, "Conta principal"). O site nunca escreve a resposta à mão.
     */
    CONVERSA: { lerMensagem: mensagem.readWhatsAppMessage, resposta: respostas.whatsappOutcomeReply, contaPadrao: contas.DEFAULT_ACCOUNT_NAME },
    /** Indicadores oficiais e páginas de mercado (D-106): os códigos, as contas e os textos de cada número, e o texto das páginas. */
    INDICADORES: indicadores,
    MERCADO: mercado,
    /** Notícias de fontes públicas (D-117): as fontes, a regra de licença de cada uma e os textos das páginas. */
    NOTICIAS: noticias,
  };
  return guardado;
}

/**
 * Os endereços (só o host) das fontes de todos os temas publicados e das páginas de mercado (indicadores, glossário e explicações,
 * D-106): os únicos links externos que o site pode ter além dos de base.
 */
function hostsDeFontes() {
  const c = catalogo();
  const hosts = new Set();
  for (const t of c.publicados) for (const s of t.sources) if (s.url) hosts.add(new URL(s.url).host);
  for (const s of c.MERCADO.fontesDasPaginasDeMercado()) if (s.url) hosts.add(new URL(s.url).host);
  return [...hosts].sort();
}

module.exports = { catalogo, hostsDeFontes, carregarTypescript, carregarTs, CORE_SRC };
