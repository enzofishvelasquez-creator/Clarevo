import { addMonths, formatDayMonth, formatMonthBR, isValidIsoMonth, monthOf, type IsoDate, type IsoMonth } from './dates';
import { searchWords } from './learn/search';
import { STORE_APPS } from './apps-lojas';

/**
 * Navegação (D-039): regras puras que o app usa para mostrar a barra inferior, abrir Contas a pagar no mês certo e achar
 * telas do app pela busca de Aprender. Nada aqui grava, lê dados da pessoa ou registra buscas.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Barra inferior
// ---------------------------------------------------------------------------------------------------------------------

/** As cinco abas, na ordem da barra (Investir é da D-093). */
export const TAB_ROUTES = ['/', '/movimentacoes', '/metas', '/investimentos', '/aprender'] as const;
export type TabRoute = (typeof TAB_ROUTES)[number];

/**
 * Como a barra inferior aparece numa tela:
 * - 'abas': a própria tela é uma aba (o layout das abas desenha a barra);
 * - 'consulta': tela de consulta aberta por cima de uma aba; a barra continua à vista, com a aba de origem marcada;
 * - 'formulario': formulário, passo a passo com rodapé fixo ou tela de entrada; sem barra (a ação principal fica no rodapé).
 */
export type BarMode = 'abas' | 'consulta' | 'formulario';

const ID = '[^/]+';
const MONTH = '\\d{4}-\\d{2}';

/**
 * Telas sem barra: só formulários, passos com rodapé fixo e as telas de entrada. Qualquer outra tela é de consulta e mostra
 * a barra, de modo que uma tela nova nunca perde a barra por esquecimento.
 */
const FORM_PATHS: readonly RegExp[] = [
  // Registro de gasto ou recebimento (novo, editar e mover para o espaço Negócio ou para o Pessoal, D-113).
  new RegExp(`^/registro/(novo|${ID}/(editar|mover))$`),
  // Contas a pagar: nova, editar, pagar e a revisão de vencidas (rodapé fixo com o pagamento em lote).
  new RegExp(`^/a-pagar/(nova|vencidas|${ID}/(editar|pagar))$`),
  // Gastos fixos, parcelamentos e contas do ano.
  new RegExp(`^/gastos-fixos/(novo|${ID}/(editar|encerrar|informar))$`),
  // Metas, reserva e plano de guardar.
  new RegExp(`^/meta/(nova|ordenar|${ID}/(editar|movimento))$`),
  new RegExp(`^/investimento/(novo|${ID}/(editar|movimento))$`),
  /^\/(reserva|guardar|guardar\/minima)$/,
  // Renda de referência e limite pessoal (D-041).
  /^\/renda-comprometida\/(referencia|limite)$/,
  // Orçamento de uma categoria (D-041): o formulário. A lista do orçamento (/orcamento) é de consulta e mostra a barra.
  new RegExp(`^/orcamento/${ID}$`),
  // Contas de origem do dinheiro (D-043): cadastrar e editar. A lista fica em Conta (consulta).
  new RegExp(`^/contas/(nova|${ID}/editar)$`),
  // Cartões: cadastrar, editar e os formulários da fatura.
  new RegExp(`^/cartoes/(novo|${ID}/editar|${ID}/fatura/${MONTH}/(pagar|encargo|estorno|compra))$`),
  // Seus últimos meses: o passo a passo e o pagamento de uma conta sem registro.
  /^\/retomar\/(atualizar|pagar)$/,
  // Importar extrato ou fatura (D-048): escolher o arquivo, o destino, revisar as linhas e importar, com rodapé fixo.
  /^\/importar$/,
  // Família (D-055): criar e convidar são formulários com rodapé fixo. A lista da Família (/familia) é de consulta.
  /^\/familia\/(nova|convidar)$/,
  // Espaço Negócio (D-113): criar, a retirada para o Pessoal e o nome são formulários. "Seu negócio" (/negocio) é de consulta. Negócio
  // compartilhado (D-116, D-120): convidar também é formulário, com rodapé fixo. D-121: trazer dinheiro do Pessoal é formulário; o resumo
  // do ano (/negocio/ano) é de consulta e mostra a barra.
  /^\/negocio\/(novo|retirada|trazer|nome|convidar)$/,
  // A receber (D-122): anotar, editar e "Recebi" são formulários; a lista (/negocio/a-receber) e o detalhe são de consulta.
  new RegExp(`^/negocio/a-receber/(novo|${ID}/(editar|receber))$`),
  // Convite para a Família: abre antes de entrar e depois de entrar, como as telas de entrada, sem barra.
  new RegExp(`^/convite/${ID}$`),
  // Convite para um negócio (D-116, D-120): /convite/negocio/<código>, como o da Família, sem barra.
  new RegExp(`^/convite/negocio/${ID}$`),
  // Convite da empresa (D-056): o mesmo caminho do convite da Família, aberto pelo link do RH, sem barra.
  new RegExp(`^/beneficio/${ID}$`),
  // Excluir minha conta (D-058): o que é apagado, exportar antes e digitar EXCLUIR; sem barra, para a confirmação não se perder.
  /^\/conta\/excluir$/,
  // Entrada, cadastro, recuperação e carregamento; "Sua conta foi excluída" é a entrada depois de excluir a conta (D-058).
  /^\/(boas-vindas|criar-conta|confirmar-email|entrar|recuperar-acesso|nova-senha|primeira-conta|carregando|confirmado|conta-excluida)$/,
];

/**
 * Endereço que não existe no app (`+not-found` e `_sitemap`): no lugar da tela padrão do roteador, em inglês e com a lista de rotas,
 * uma tela em português com a saída para o Resumo (com sessão) ou para o início (sem sessão).
 */
export const NOT_FOUND_TEXT = {
  title: 'Página não encontrada',
  body: 'Este endereço não existe no app ou mudou de lugar. Confira o link ou siga por aqui.',
  goSummary: 'Ir para o Resumo',
  goStart: 'Ir para o início',
} as const;

/** Caminho sem parâmetros nem barra final: "/a-pagar/vencidas/?x=1" → "/a-pagar/vencidas". */
export function normalizePath(pathname: string): string {
  const path = (pathname.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

export function barModeFor(pathname: string): BarMode {
  const path = normalizePath(pathname);
  if ((TAB_ROUTES as readonly string[]).includes(path)) return 'abas';
  return FORM_PATHS.some((re) => re.test(path)) ? 'formulario' : 'consulta';
}

/** Abas que uma tela de consulta abre quando a pessoa não veio de nenhuma (endereço aberto direto): a do assunto. */
const TAB_OF_TOPIC: readonly [RegExp, TabRoute][] = [
  [/^\/(a-pagar|gastos-fixos|cartoes|registro|orcamento|movimentacoes|importar|seu-mes|evolucao|analises|calendario|negocio)(\/|$)/, '/movimentacoes'],
  [/^\/(meta|reserva|guardar|simular|renda-comprometida)(\/|$)/, '/metas'],
  [/^\/investimento(\/|$)/, '/investimentos'],
  [/^\/(explicacao|aprender)(\/|$)/, '/aprender'],
];

/** Aba do assunto da tela (Contas a pagar → Movimentos); Resumo quando o assunto não é de outra aba. */
export function topicTabFor(pathname: string): TabRoute {
  const path = normalizePath(pathname);
  return TAB_OF_TOPIC.find(([re]) => re.test(path))?.[1] ?? '/';
}

/**
 * Telas que não são de nenhuma aba: Conta e o que se abre dela (assinatura, exportar, Telegram, nível, excluir), a Família, o painel da
 * empresa e a Contabilidade. Abertas pelo avatar de qualquer aba, elas ficam sem aba marcada, sempre do mesmo jeito (estudo de 25/11/2026,
 * sinal 21: a Conta aparecia com Resumo, Aprender ou Investir marcados, conforme o caminho). A barra lateral do computador já fazia assim.
 */
const NO_TAB_AREA = /^\/(conta|familia|empresa|contabilidade)(\/|$)/;

/** A tela é da área de Conta (sem aba marcada)? */
export function isNoTabArea(pathname: string): boolean {
  return NO_TAB_AREA.test(normalizePath(pathname));
}

/**
 * A aba marcada na barra de uma tela de consulta: nenhuma (`null`) nas telas da área de Conta e nas abertas por cima dela (`fromConta`);
 * nas outras, a aba de onde a pessoa veio (`origin`) ou, sem ela (endereço aberto direto), a do assunto.
 */
export function barTabFor(pathname: string, origin: TabRoute | null, fromConta = false): TabRoute | null {
  if (fromConta || isNoTabArea(pathname)) return null;
  return origin ?? topicTabFor(pathname);
}

/** O estado do roteador, só com o que a barra precisa ler (o `getRootState()` do expo-router, sem tipos do roteador). */
export type NavState = { routes?: readonly { name: string; state?: NavState }[]; routeNames?: readonly string[]; index?: number };

/**
 * A tela de agora foi aberta por cima da Conta (a Conta está mais abaixo na pilha das telas que têm as abas)? Assim, uma tela aberta da
 * Conta, como Seu negócio ou Quem vê estes dados, também fica sem aba marcada, na barra de baixo e na barra lateral do computador
 * (`barTabFor(..., fromConta)`). O roteador guarda a pilha das telas dentro de uma rota de fora: a busca desce até a pilha que tem as
 * abas ("(tabs)"), no máximo quatro níveis. Só as rotas abaixo da atual contam: a Conta aberta agora é `isNoTabArea`.
 */
export function contaBelow(state: NavState | undefined): boolean {
  let s = state;
  for (let depth = 0; s && depth < 4 && !(s.routeNames ?? s.routes?.map((r) => r.name) ?? []).includes('(tabs)'); depth++) s = s.routes?.[s.index ?? 0]?.state;
  if (!s?.routes) return false;
  return s.routes.slice(0, s.index ?? 0).some((r) => r.name === 'conta' || r.name.startsWith('conta/'));
}

export const BAR_TEXT = {
  /** Nome acessível da barra de abas. */
  label: 'Navegação principal',
} as const;

/**
 * O nome acessível do acesso à Conta (o avatar do cabeçalho e a Conta da barra lateral no computador), com o que a Conta tem. QA de
 * 04/12/2026 (D-136): sem os apps das lojas, sem "lembretes", que a web não tem. Com os apps, como antes (D-091, A23).
 */
export const ACCOUNT_ENTRY_LABEL = STORE_APPS ? 'Conta: perfil, assinatura, lembretes, privacidade e segurança' : 'Conta: perfil, assinatura, privacidade e segurança';

// ---------------------------------------------------------------------------------------------------------------------
// Contas a pagar: mês de abertura e seletor local
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Até quantos meses à frente o seletor de Contas a pagar avança a partir do mês de hoje. Para trás não há limite (como no
 * Resumo): qualquer mês válido, a partir de `PAYABLES_FIRST_MONTH`, abre e o seletor volta quanto a pessoa quiser.
 */
export const PAYABLES_MONTH_RANGE = { forward: 12 } as const;
export const PAYABLES_FIRST_MONTH: IsoMonth = '2000-01';

/** Mês dentro do que o seletor oferece. */
export function isPayablesMonth(month: unknown, currentMonth: IsoMonth): month is IsoMonth {
  return (
    typeof month === 'string' &&
    isValidIsoMonth(month) &&
    month >= PAYABLES_FIRST_MONTH &&
    month <= addMonths(currentMonth, PAYABLES_MONTH_RANGE.forward)
  );
}

/**
 * Mês com que Contas a pagar abre. Entradas "de agora" (lembrete, atalho do ícone, aviso de vencidas, endereço salvo) não
 * levam mês e abrem no mês atual. Os cards que mostram um mês ("Previsto para setembro") levam esse mês no endereço.
 * Valor inválido, ou fora do que o seletor oferece (qualquer mês válido até 12 meses à frente), abre o mês atual.
 */
export function payablesStartMonth(param: string | string[] | undefined, currentMonth: IsoMonth): IsoMonth {
  const value = Array.isArray(param) ? param[0] : param;
  return isPayablesMonth(value, currentMonth) ? value : currentMonth;
}

/**
 * Parâmetro de endereço para abrir Contas a pagar a partir de uma tela que mostra um mês: só leva `mes` quando o mês não é o
 * atual (o mês atual é o padrão da tela, e o endereço fica limpo: `/a-pagar`).
 */
export function payablesMonthParams(month: IsoMonth, currentMonth: IsoMonth): { mes?: IsoMonth } {
  return month === currentMonth ? {} : { mes: month };
}

/**
 * A linha "Lembretes de vencimento" de Contas a pagar aparece só onde ela pode ajudar: no app de celular (a web não tem
 * lembretes), fora da demonstração, com as preferências já lidas, com os lembretes desligados e sem a oferta depois do primeiro
 * gasto fixo ter sido mostrada (quem respondeu "Agora não" não vê a linha de novo).
 */
export function showsRemindersLink(state: { deviceFeatures: boolean; demo: boolean; prefsLoaded: boolean; remindersOn: boolean; offerShown: boolean }): boolean {
  return state.deviceFeatures && !state.demo && state.prefsLoaded && !state.remindersOn && !state.offerShown;
}

/** Endereço de Conta que abre a linha "Lembretes" e rola até ela (D-141; só no app de celular, onde a linha existe). */
export const REMINDERS_SETTINGS_HREF = '/conta?secao=lembretes';

/** Mês vizinho no seletor local, ou null no limite (o botão fica desabilitado). */
export function payablesStep(month: IsoMonth, currentMonth: IsoMonth, delta: 1 | -1): IsoMonth | null {
  const next = addMonths(month, delta);
  return isPayablesMonth(next, currentMonth) ? next : null;
}

export const PAYABLES_NAV_TEXT = {
  /** "Mês anterior: setembro de 2026". */
  previous: (month: IsoMonth) => `Mês anterior: ${formatMonthBR(month).toLowerCase()}`,
  next: (month: IsoMonth) => `Próximo mês: ${formatMonthBR(month).toLowerCase()}`,
  /** "Voltar para outubro de 2026". */
  backToCurrent: (currentMonth: IsoMonth) => `Voltar para ${formatMonthBR(currentMonth).toLowerCase()}`,
  /** Lembretes de vencimento: o interruptor e o horário ficam em Conta. */
  reminders: {
    title: 'Lembretes de vencimento',
    caption: 'Ligar em Conta.',
  },
} as const;

// ---------------------------------------------------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------------------------------------------------

export const SUMMARY_NAV_TEXT = {
  /** Link do card "Ainda a pagar" (a seta › é desenho). */
  viewPayables: 'Ver contas',
  viewPayablesA11y: 'Ver contas a pagar',
  /**
   * Título de nível 1 do Resumo para o leitor de tela (D-063 item 2): o mês que se vê no cabeçalho ("Outubro de 2026") é o título da
   * tela, e o nome dele diz o que a tela é: "Resumo de outubro de 2026". Nada muda no que se vê.
   */
  pageTitleA11y: (month: IsoMonth): string => `Resumo de ${formatMonthBR(month).toLowerCase()}`,
  /** Dicas dos totais do cabeçalho (o nome acessível continua "Recebido, R$ ..." e "Pago, R$ ..."). */
  receivedHint: 'Abre os recebimentos do mês',
  paidHint: 'Abre os pagamentos do mês, com a divisão por categoria',
  /**
   * Legenda sob "Diferença do mês" (D-054, CL-05; mais curta na D-139): "Até 07/10 · não é saldo". No mês de hoje, a data de hoje da
   * sessão; em outro mês, só "Não é saldo". "Recebido menos pago" saiu da tela porque os dois totais estão logo abaixo; o leitor de tela
   * ouve a frase inteira. A estrutura do Resumo não muda (D-022): é só o texto da legenda.
   */
  differenceCaption: (viewedMonth: IsoMonth, today: IsoDate): string =>
    monthOf(today) === viewedMonth ? `Até ${formatDayMonth(today)} · não é saldo` : 'Não é saldo',
  /** A frase inteira para o leitor de tela: "Recebido menos pago até 07/10. Não é saldo." */
  differenceCaptionA11y: (viewedMonth: IsoMonth, today: IsoDate): string =>
    `Recebido menos pago ${monthOf(today) === viewedMonth ? `até ${formatDayMonth(today)}` : 'no mês'}. Não é saldo.`,
} as const;

// ---------------------------------------------------------------------------------------------------------------------
// Metas compactas
// ---------------------------------------------------------------------------------------------------------------------

export const GOALS_NAV_TEXT = {
  /** Uma linha sob a pergunta compacta, no lugar do parágrafo. */
  askPrivacy: 'Só você vê esta resposta.',
  /** Card com Simular e Calculadoras. */
  doTheMathTitle: 'Fazer as contas',
  doTheMathCaption: 'Só a conta: nada é gravado.',
} as const;

// ---------------------------------------------------------------------------------------------------------------------
// Aprender: o grupo "No app"
// ---------------------------------------------------------------------------------------------------------------------

export const APP_SEARCH_TEXT = {
  /** Título do grupo de resultados que levam a telas do app. */
  groupTitle: 'No app',
  /** Anúncio quando só há telas do app: "2 telas do app para "boleto"". */
  countFor: (n: number, query: string) => `${n === 1 ? '1 tela do app' : `${n} telas do app`} para "${query.trim()}"`,
} as const;

/** Uma tela do app que a busca de Aprender sabe achar. */
export interface AppScreen {
  id: string;
  title: string;
  /** Uma linha: o que a pessoa faz ali. */
  caption: string;
  /** Endereço da tela (com parâmetros, se houver). */
  href: string;
  /** Palavras que a pessoa usa para procurar a função, com sinônimos. */
  keywords: readonly string[];
}

/**
 * Índice fixo das telas do app (A21). Fica no core para ser testado: toda tela tem título e legenda, os endereços existem no
 * app e os textos passam pelo teste de textos. Não há produto financeiro nem recomendação: só o caminho para uma função.
 */
export const APP_SCREENS: readonly AppScreen[] = [
  {
    id: 'anotar-gasto',
    title: 'Anotar gasto',
    caption: 'Valor, data e categoria de um gasto já pago',
    href: '/registro/novo?tipo=despesa',
    keywords: ['gasto', 'despesa', 'compra', 'anotar', 'lançar', 'registrar gasto', 'paguei', 'mercado', 'farmácia'],
  },
  {
    id: 'nota-fiscal',
    title: 'Escanear nota fiscal',
    caption: 'Primeira linha de Anotar gasto: lê o QR Code, o PDF ou a chave da nota',
    href: '/registro/novo?tipo=despesa',
    keywords: ['nota', 'fiscal', 'cupom', 'qr', 'qr code', 'nfc-e', 'nf-e', 'danfe', 'escanear', 'câmera', 'chave de acesso', 'recibo'],
  },
  {
    id: 'recebimento',
    title: 'Registrar recebimento',
    caption: 'Salário, renda extra ou outro dinheiro que entrou',
    href: '/registro/novo?tipo=receita',
    keywords: ['recebimento', 'receber', 'recebi', 'salário', 'renda', 'receita', 'entrada', 'pagamento recebido'],
  },
  {
    id: 'contas-a-pagar',
    title: 'Contas a pagar',
    caption: 'Vencidas, a vencer e próximos meses, com Já paguei',
    href: '/a-pagar',
    keywords: ['conta', 'pagar', 'boleto', 'vencimento', 'vencer', 'vencida', 'atrasada', 'já paguei', 'marcar como paga', 'ainda a pagar'],
  },
  {
    id: 'anotar-conta',
    title: 'Anotar conta a pagar',
    caption: 'Uma conta que ainda vai vencer, como boleto, internet ou condomínio',
    href: '/a-pagar/nova',
    keywords: ['boleto', 'nova conta', 'anotar conta', 'conta a pagar', 'condomínio', 'internet', 'vencimento'],
  },
  {
    id: 'gastos-fixos',
    title: 'Gastos fixos e parcelamentos',
    caption: 'Aluguel, escola, financiamentos e compras parceladas',
    href: '/gastos-fixos',
    keywords: ['gasto fixo', 'fixo', 'parcelamento', 'parcela', 'aluguel', 'escola', 'financiamento', 'assinatura', 'mensalidade', 'carnê', 'crediário'],
  },
  {
    id: 'assinaturas',
    title: 'Revisar assinaturas',
    caption: 'O que as assinaturas custam por mês e por ano, e um lugar para conferir cada uma',
    href: '/gastos-fixos/assinaturas',
    keywords: ['assinatura', 'assinaturas', 'streaming', 'academia', 'plano', 'plano de celular', 'clube', 'aplicativo', 'mensalidade', 'revisar assinaturas'],
  },
  {
    id: 'contas-do-ano',
    title: 'Contas do ano',
    caption: 'Contas que vencem uma vez por ano ou em poucas parcelas, como IPVA e IPTU',
    href: '/gastos-fixos',
    keywords: ['conta do ano', 'anual', 'ipva', 'iptu', 'matrícula', 'seguro', 'licenciamento', 'imposto'],
  },
  {
    id: 'cartoes',
    title: 'Cartões',
    caption: 'Cartões de crédito, faturas e compras no cartão',
    href: '/cartoes',
    keywords: ['cartão', 'cartões', 'cartao', 'fatura', 'crédito', 'limite', 'compra no cartão', 'pagar fatura', 'estorno'],
  },
  {
    id: 'categoria',
    title: 'Pago por categoria',
    caption: 'Para onde foi o dinheiro neste mês',
    href: '/composicao?tipo=pago&vista=categoria',
    keywords: ['categoria', 'categorias', 'por categoria', 'para onde foi', 'onde gastei', 'em que gastei', 'gastos por tipo'],
  },
  {
    id: 'diferenca',
    title: 'Diferença do mês',
    caption: 'Recebido menos pago, com os registros que compõem o total',
    href: '/composicao?tipo=diferenca',
    keywords: ['diferença', 'saldo do mês', 'recebido', 'pago', 'sobrou', 'resultado do mês'],
  },
  {
    id: 'movimentos',
    title: 'Movimentos',
    caption: 'Registros do mês, contas a pagar e gastos fixos',
    href: '/movimentacoes',
    keywords: ['movimentos', 'movimentações', 'extrato', 'histórico', 'registros', 'lista de gastos', 'editar gasto', 'excluir gasto'],
  },
  {
    id: 'buscar-movimentos',
    title: 'Buscar em Movimentos',
    caption: 'Achar um gasto ou recebimento em todos os meses e ver quanto deu no período',
    href: '/movimentacoes/buscar',
    keywords: ['buscar', 'busca', 'procurar', 'pesquisar', 'achar', 'encontrar', 'quanto paguei', 'quanto gastei', 'gasto antigo', 'registro antigo', 'luz'],
  },
  {
    // O título e a legenda são os de SEU_MES_TEXT (seu-mes.ts), conferidos por teste: o arquivo do Seu mês importa este.
    id: 'seu-mes',
    title: 'Seu mês em 30 segundos',
    caption: 'Poucas telas curtas com o que entrou, saiu, vence e foi guardado no mês',
    href: '/seu-mes',
    keywords: ['seu mês', 'mês em 30 segundos', '30 segundos', 'revisão do mês', 'balanço do mês', 'o que entrou', 'o que saiu', 'resumo rápido', 'visão do mês'],
  },
  {
    // O título e a legenda são os de EVOLUTION_TEXT (evolucao-tela.ts), conferidos por teste: o arquivo da Evolução importa este.
    id: 'evolucao',
    title: 'Evolução',
    caption: 'Recebido e pago mês a mês, com média e mediana, e os meses que você tira da comparação',
    href: '/evolucao',
    keywords: ['evolução', 'evolucao', 'gráfico', 'grafico', 'mês a mês', 'comparar meses', 'comparação', 'média', 'mediana', 'variação', 'tirar mês da comparação', 'linha do tempo'],
  },
  {
    // O título e a legenda são os de ANALYSES_TEXT (analises.ts), conferidos por teste: o arquivo das Análises importa este.
    id: 'analises',
    title: 'Análises',
    caption: 'Categorias em barras ou bolhas, evolução, próximos meses e orçamento do mês',
    href: '/analises',
    keywords: ['análises', 'análise', 'analisar', 'explorar', 'bolhas', 'barras', 'gráfico de bolhas', 'categorias em bolhas', 'distribuição', 'distribuição dos gastos', 'comparar categorias', 'próximos meses'],
  },
  {
    // O título e a legenda são os de CALENDAR_TEXT (calendar.ts, D-105).
    id: 'calendario',
    title: 'Calendário do mês',
    caption: 'Contas, faturas e datas do mês, num lugar só',
    href: '/calendario',
    keywords: ['calendário', 'calendario', 'agenda', 'datas', 'datas do mês', 'quando vence', 'vencimentos do mês', 'informe de rendimentos'],
  },
  {
    // QA de 04/12/2026 (D-136): sem os apps das lojas, só o que a web faz (como a entrada "lembretes" do guia).
    id: 'lembretes',
    title: STORE_APPS ? 'Lembretes de vencimento' : 'Vencimentos no calendário',
    caption: STORE_APPS ? 'Um aviso no dia, 1 ou 3 dias antes, ligado em Conta (no app para celular)' : 'As contas a pagar no calendário do celular ou do computador, por Adicionar ao calendário',
    href: STORE_APPS ? '/conta' : '/a-pagar',
    keywords: ['lembrete', 'lembretes', 'aviso', 'avisar', 'notificação', 'alerta', 'um dia antes', 'no dia', '3 dias antes', 'quando avisar', 'horário do aviso'],
  },
  {
    id: 'ocultar-valores',
    title: 'Ocultar valores',
    caption: 'Ocultar os valores na tela, em Conta e no olho do cabeçalho',
    href: '/conta',
    keywords: ['ocultar', 'esconder', 'valores', 'privacidade', 'biometria', 'digital', 'rosto', 'olho', 'bloqueio de tela'],
  },
  {
    id: 'familia',
    title: 'Família',
    caption: 'Criar a Família, convidar por link e ver as pessoas e o papel de cada uma',
    href: '/familia',
    keywords: ['família', 'familia', 'convidar', 'convite', 'link de convite', 'membros', 'titular', 'sair da família', 'anotar junto', 'contas da casa'],
  },
  {
    id: 'negocio',
    title: 'Espaço Negócio',
    caption: 'Separar as contas do negócio das pessoais: o mês na operação, o que ficou fora dela, o resumo do ano, o tipo do negócio e o limite do MEI',
    href: '/negocio',
    keywords: [
      'negócio',
      'negocio',
      'cnpj',
      'mei',
      'limite do mei',
      'tipo do negócio',
      'resumo do ano',
      'dinheiro do pessoal',
      'trazer dinheiro',
      'empréstimo',
      'equipamento',
      'trabalho por conta',
      'autônomo',
      'loja',
      'vendas',
      'retirada',
      'pró-labore',
      'separar contas',
      'contas do negócio',
    ],
  },
  {
    // A receber (D-122): o que o negócio ainda vai receber, na lista própria de "Seu negócio".
    id: 'a-receber',
    title: 'A receber',
    caption: 'O que o negócio ainda vai receber: a venda no fiado, a venda que ainda vai cair da maquininha e outros valores',
    href: '/negocio/a-receber',
    keywords: ['a receber', 'fiado', 'quem me deve', 'receber depois', 'venda a prazo', 'recebi', 'maquininha'],
  },
  {
    id: 'conta',
    title: 'Conta',
    caption: 'Perfil, senha, privacidade, tema e sair',
    href: '/conta',
    keywords: ['conta', 'perfil', 'senha', 'alterar senha', 'sair', 'segurança', 'nome da conta', 'acesso ao plano'],
  },
  {
    id: 'contas',
    title: 'Bancos e carteira',
    caption: 'De onde sai o dinheiro dos gastos, pagamentos e aportes',
    href: '/conta?secao=contas',
    keywords: ['bancos e carteira', 'banco', 'contas', 'suas contas', 'contas de origem', 'origem do dinheiro', 'saiu de', 'carteira', 'conta principal', 'adicionar conta', 'arquivar conta'],
  },
  {
    id: 'quem-ve',
    title: 'Quem vê estes dados?',
    caption: 'Quem tem acesso aos seus registros',
    href: '/quem-ve',
    keywords: ['quem vê', 'privacidade', 'permissões', 'meus dados', 'compartilhar', 'acesso', 'família'],
  },
  {
    id: 'exportar',
    title: 'Exportar meus dados',
    caption: 'Planilha (CSV) ou resumo em PDF dos seus gastos e recebimentos',
    href: '/conta/exportar',
    keywords: ['exportar', 'exportação', 'planilha', 'excel', 'csv', 'pdf', 'backup', 'baixar', 'baixar meus dados', 'levar meus dados', 'relatório', 'cópia dos dados'],
  },
  {
    id: 'excluir-conta',
    title: 'Excluir minha conta',
    caption: 'O que é apagado e o que continua, exportar antes e confirmar com a palavra EXCLUIR',
    href: '/conta/excluir',
    keywords: ['excluir', 'excluir conta', 'apagar conta', 'apagar meus dados', 'excluir meus dados', 'deletar conta', 'encerrar conta', 'cancelar conta', 'sair da clarevo', 'sair do clarevo', 'lgpd', 'privacidade'],
  },
  {
    id: 'importar-extrato',
    title: 'Importar extrato ou fatura',
    caption: 'Arquivo PDF, OFX, planilha ou print do banco, com revisão das linhas antes de importar',
    href: '/importar',
    keywords: ['importar', 'importação', 'extrato', 'ofx', 'banco', 'planilha', 'csv', 'arquivo do banco', 'trazer lançamentos', 'extrato do banco', 'print', 'prints', 'captura de tela'],
  },
  {
    id: 'orcamento',
    title: 'Orçamento por categoria',
    caption: 'Quanto usar por mês em cada categoria de gasto, mês a mês',
    href: '/orcamento',
    keywords: ['orçamento', 'orcamento', 'limite', 'limite de gastos', 'gastar menos', 'quanto gastar', 'teto de gastos', 'meta de gasto', 'mercado', 'lazer'],
  },
  {
    id: 'metas',
    title: 'Metas e reserva',
    caption: 'Metas, reserva para imprevistos e plano de guardar',
    href: '/metas',
    keywords: ['meta', 'metas', 'guardar', 'poupar', 'economizar', 'reserva', 'imprevistos', 'emergência', 'objetivo', 'plano de guardar'],
  },
  {
    id: 'investimentos',
    title: 'Investimentos',
    caption: 'O que você já investe: aportes, valor de hoje e rendimento',
    href: '/investimentos',
    keywords: ['investimento', 'investimentos', 'investir', 'carteira', 'rendimento', 'rentabilidade', 'aporte', 'resgate', 'cdi', 'ipca', 'extrato', 'valor atual', 'vencimento', 'fgc'],
  },
  {
    id: 'investimentos-declaracao',
    title: 'Resumo para a declaração',
    caption: 'Valores em 31/12 e rendimentos do ano dos investimentos, para conferir com os informes',
    href: '/investimento/declaracao',
    keywords: ['declaração', 'declaracao', 'imposto de renda', 'irpf', 'bens e direitos', 'informe de rendimentos', 'investimentos'],
  },
  {
    id: 'investimentos-plano',
    title: 'Plano de aportes',
    caption: 'Quanto você pretende aportar por mês nos investimentos e o aportado de cada mês',
    href: '/investimento/plano',
    keywords: ['plano de aportes', 'aporte mensal', 'aportar por mês', 'quanto aportar', 'investir todo mês', 'investimentos'],
  },
  {
    id: 'investimentos-desempenho',
    // O mesmo nome do card da aba Investir (auditoria de 18/11/2026): "desempenho", "CDI", "IPCA" e "poupança" acham esta tela primeiro.
    title: 'Desempenho: comparar com CDI, IPCA e poupança',
    caption: 'Cada investimento ao lado do CDI, do IPCA e da poupança, no mês, em 12 meses e desde o início',
    href: '/investimento/desempenho',
    keywords: ['desempenho', 'rentabilidade', 'rendimento', '% do cdi', 'cdi', 'ipca', 'poupança', 'poupanca', 'indicadores', 'inflação', 'evolução', 'comparar', 'investimentos'],
  },
  {
    id: 'investimentos-comparar',
    title: 'Comparar rendimentos líquidos',
    caption: 'O mesmo valor em até quatro opções, depois do imposto',
    href: '/investimento/comparar',
    keywords: ['comparar', 'rendimento líquido', 'isento', 'imposto', 'taxa equivalente', 'investimentos'],
  },
  {
    id: 'renda-comprometida',
    title: 'Renda comprometida',
    caption: 'Quanto da sua renda de referência já tem destino',
    href: '/renda-comprometida',
    keywords: ['renda comprometida', 'comprometimento', 'renda de referência', 'quanto da renda', 'fora dos compromissos', 'meu limite', 'limite de renda', 'limite de comprometimento'],
  },
  {
    id: 'simular',
    title: 'Simular um plano',
    caption: 'Quanto guardar por mês, em quanto tempo e quanto você pode ter',
    href: '/simular',
    keywords: ['simular', 'simulador', 'simulação', 'rendimento', 'aporte', 'juros compostos', 'quanto vou ter', 'plano'],
  },
  {
    id: 'calculadoras',
    title: 'Calculadoras',
    caption: 'Parcelado ou à vista, dívidas, reserva e outras contas',
    href: '/calcular',
    keywords: ['calculadora', 'calculadoras', 'calcular', 'cálculo', 'fazer a conta', 'à vista', 'quitar', 'multa', 'dividir contas'],
  },
  {
    id: 'antes-de-financiar',
    title: 'Antes de financiar',
    caption: 'Veja a parcela, os juros e quanto pesa na renda antes de comprar a prazo',
    href: '/calcular/antes-de-financiar',
    keywords: ['financiar', 'financiamento', 'financiado', 'poder de compra', 'entrada', 'à vista', 'comprar a prazo', 'parcela', 'prestação'],
  },
  {
    id: 'plano-dividas',
    title: 'Em que ordem quitar as dívidas?',
    caption: 'Compare duas ordens de pagamento para sair das dívidas',
    href: '/calcular/plano-dividas',
    keywords: ['dívida', 'dívidas', 'quitar', 'quitação', 'bola de neve', 'avalanche', 'sair das dívidas', 'ordem de pagamento', 'rotativo', 'cheque especial', 'financiamento'],
  },
  {
    id: 'ultimos-meses',
    title: 'Seus últimos meses',
    caption: 'Atualizar os meses em que você não anotou nada, sem cobrança',
    href: '/retomar',
    keywords: ['voltei', 'voltar', 'últimos meses', 'meses sem anotação', 'atualizar meses', 'fiquei sem usar', 'atrasei'],
  },
];

/** Quantas telas do app o grupo "No app" mostra no máximo. */
export const APP_SEARCH_LIMIT = 5;

/** Peso por campo: título 8, palavras de busca 6, legenda 2. */
const APP_WEIGHTS = { title: 8, keywords: 6, caption: 2 } as const;

function appMatches(queryWord: string, words: readonly string[]): boolean {
  return queryWord.length >= 3 ? words.some((w) => w.startsWith(queryWord)) : words.includes(queryWord);
}

/**
 * Telas do app que casam com a busca, da mais à menos relevante (empate: ordem do índice). Mesma normalização dos temas de
 * Aprender (sem acentos, minúsculas, palavras vazias fora, plural simples). Todas as palavras precisam casar. Sem palavra
 * útil: []. Nada é gravado: a busca é uma conta sobre texto fixo, no aparelho.
 */
export function searchAppScreens(query: string, screens: readonly AppScreen[] = APP_SCREENS, limit: number = APP_SEARCH_LIMIT): AppScreen[] {
  const words = [...new Set(searchWords(query))];
  if (words.length === 0) return [];
  const scored: { screen: AppScreen; score: number; order: number }[] = [];
  screens.forEach((screen, order) => {
    const fields = [
      { weight: APP_WEIGHTS.title, words: searchWords(screen.title) },
      { weight: APP_WEIGHTS.keywords, words: searchWords(screen.keywords.join(' ')) },
      { weight: APP_WEIGHTS.caption, words: searchWords(screen.caption) },
    ];
    let score = 0;
    for (const q of words) {
      const hit = fields.reduce((sum, f) => sum + (appMatches(q, f.words) ? f.weight : 0), 0);
      if (hit === 0) return;
      score += hit;
    }
    scored.push({ screen, score, order });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.screen);
}

/** A tela é uma aba (abre trocando de aba, não empilhando)? */
export function appScreenIsTab(screen: Pick<AppScreen, 'href'>): boolean {
  return (TAB_ROUTES as readonly string[]).includes(normalizePath(screen.href));
}
