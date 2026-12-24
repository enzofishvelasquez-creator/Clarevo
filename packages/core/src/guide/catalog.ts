import { ACCOUNT_SECTIONS } from '../account-lines';
import { ACCOUNTS_TEXT } from '../accounts';
import { ANALYSES_TABS, ANALYSES_TEXT } from '../analises';
import { BUDGET_TEXT, LIMIT_TEXT } from '../budget';
import { BUSINESS_TEXT } from '../business';
import { RECEIVABLE_TEXT, RECORD_MARKS_TEXT } from '../business-receivables';
import { MEI_REMINDER_TEXT } from '../mei-reminders';
import { SPACE_TEXT } from '../spaces';
import { PERFORMANCE_TEXT } from '../investment-performance';
import { ANTES_FIELDS, ANTES_TEXT } from '../calculators/antes-de-financiar';
import { CALCULATORS, CALC_GROUPS, CALC_UI_TEXT } from '../calculators/catalog';
import { PLANO_FIELDS, PLANO_TEXT } from '../calculators/plano-dividas';
import { CARDS_TEXT } from '../cards';
import { CARD_MONTH_TEXT } from '../cards-month';
import { INVOICE_CATEGORY_TEXT } from '../invoice-categories';
import { PAYABLES_SECTIONS_TEXT, QUICK_PAY_TEXT } from '../commitments';
import { MORE_DETAILS_TEXT } from '../mais-detalhes';
import { COMMITTED_TEXT } from '../committed';
import { BOLETO_TEXT } from '../boleto';
import { CALENDAR_TEXT } from '../calendar';
import { CALENDAR_FILE_ALARM_HOUR, CALENDAR_FILE_EVENT_TITLE, CALENDAR_FILE_TEXT } from '../calendar-file';
import { LEGAL_TEXT } from '../legal';
import { BENEFIT_TEXT, COMPANY_TEXT, ENTRY_INVITE_TEXT } from '../company';
import { COMPANY_REPORT_TEXT } from '../company-report';
import { COMPROVANTE_TEXT } from '../comprovante/fluxo';
import { DELETE_CONFIRMATION_WORD, DELETE_TEXT } from '../deletion';
import { EVOLUTION_CASH_WINDOWS, EVOLUTION_TEXT } from '../evolucao-tela';
import { EXPORT_TEXT } from '../export';
import { WRITTEN_NOTE_TEXT } from '../escrever';
import { FAMILY_DEPARTED_NAME, FAMILY_TEXT, INVITE_TEXT } from '../family';
import { GOAL_IMAGE_TEXT } from '../goal-images';
import { GOALS_TEXT } from '../goals';
import { GOALS_REVIEW_TEXT } from '../goals-review';
import { INVESTMENT_TEXT } from '../investments';
import { INVESTMENT_REMINDER_TEXT } from '../investment-reminders';
import { GOAL_REMINDER_TEXT } from '../goal-reminders';
import { INVESTMENT_PLAN_TEXT } from '../investment-plan';
import { DETAILS_TEXT } from '../investment-details';
import { ESTIMATE_TEXT, PORTFOLIO_EVOLUTION_TEXT } from '../investment-insights';
import { MAIN_VALUE_TEXT } from '../investment-tab';
import { INVESTING_MARK_KEYS, LEVEL_IDLE_STEP_DAYS, LEVEL_INVESTING_THRESHOLD, LEVEL_NAME, LEVEL_TEXT, LEVEL_THRESHOLD, LEVEL_WARNING_DAYS } from '../levels';
import { MONTH_CHECK_TEXT } from '../month-check';
import { IMPORT_SUGGESTION_TEXT } from '../importar/sugestoes';
import { IMPORT_TEXT } from '../importar/textos';
import { LEARN_SECTIONS } from '../learn/sections';
import { LEARN_UI_TEXT, SEASONAL_TEXT } from '../learn/ui-text';
import { GOALS_NAV_TEXT, REMINDERS_SETTINGS_HREF, SUMMARY_NAV_TEXT } from '../navigation';
import { NOTA_TEXT } from '../nota';
import { ACCESS_TEXT, PLAN_PERIOD_TEXT, TRIAL_DAYS, TRIAL_WARNING_DAYS, guideHowToPay, planPeriodPrice, planPrice } from '../plano';
import { INCOME_AVERAGE_TEXT } from '../renda-media';
import { REMINDER_OFFSETS, REMINDER_TEXT, reminderOffsetLabel } from '../reminders';
import { RECURRING_ASK_TEXT } from '../recurring';
import { ROUTINE_REMINDER_TEXT } from '../routine-reminders';
import { RETURN_TEXT } from '../retorno';
import { ANALYSES_ENTRY_TEXT, ORGANIZE_SHORTCUTS_TEXT, SUMMARY_SHORTCUTS_MAX, SUMMARY_SHORTCUTS_TEXT } from '../resumo-atalhos';
import { EXTRA_SAVINGS_TEXT, SAVINGS_TEXT } from '../savings';
import { SEARCH_TEXT } from '../search';
import { SEU_MES_TEXT } from '../seu-mes';
import { ORGANIZE_TEXT } from '../shortcuts';
import { SIMULATE_TEXT } from '../simulate';
import { SUBSCRIPTION_TEXT } from '../subscriptions';
import { HOME_SCREEN_TEXT } from '../tela-inicial';
import { TELEGRAM_DOWNLOAD_TEXT, TELEGRAM_TEXT } from '../telegram/app';
import { WIDGET_TEXT } from '../widget';
import { GUIDE_GROUPS, GUIDE_TEXT, HELP_TEXT } from './text';
import type { GuideEntry, GuideGroup, GuideGroupId, GuideLine, HelpScreen } from './types';
import { STORE_APPS } from '../apps-lojas';

/** Nome de botão, aba ou seção entre aspas, como a pessoa lê na tela. */
const q = (label: string): string => `"${label}"`;

/**
 * A frase da equipe de "Quem vê estes dados?" (`LEGAL_TEXT.whoSees.team`), nas duas frases dela: inteira, passa do tamanho de um passo do
 * guia. Juntas, com um espaço, são a frase da tela (teste em guide.test).
 */
const TEAM_SENTENCES: readonly string[] = (() => {
  const team = LEGAL_TEXT.whoSees.team;
  const end = team.indexOf('. ');
  return end < 0 ? [team] : [team.slice(0, end + 1), team.slice(end + 2)];
})();

/** "A, B e C" (ou "A, B ou C"): lista de nomes entre aspas para uma frase. */
const list = (labels: readonly string[], joiner: 'e' | 'ou'): string => {
  const quoted = labels.map(q);
  return quoted.length < 2 ? quoted.join('') : `${quoted.slice(0, -1).join(', ')} ${joiner} ${quoted[quoted.length - 1]}`;
};

/** Nomes que o app só desenha na tela (a barra, o cabeçalho e Conta); o teste confere cada um nos textos do código. */
const TAB = { resumo: 'Resumo', movimentos: 'Movimentos', metas: 'Metas', investimentos: INVESTMENT_TEXT.tabLabel, aprender: LEARN_UI_TEXT.tabLabel } as const;
const ACCOUNT_SCREEN = 'Conta';
const PRIVACY_SECTION = 'Privacidade neste aparelho';
/** A seção de Conta com as linhas só deste aparelho (lembretes, privacidade, tema e, na versão web do celular, a tela inicial). */
const DEVICE_SECTION = ACCOUNT_SECTIONS.device;

const calcTitle = (slug: string): string => CALCULATORS.find((c) => c.slug === slug)!.title;

/** "Movimentos › Organizar › X": o caminho comum de quase todas as telas do card Organizar. */
const organizar = (name: string): readonly string[] => [TAB.movimentos, ORGANIZE_TEXT.title, name];

/** Uma linha por calculadora, com o título e a legenda do próprio catálogo de calculadoras. */
const CALCULATOR_LINES: readonly GuideLine[] = CALCULATORS.map((c) => ({ title: c.title, caption: c.subtitle, href: `/calcular/${c.slug}` }));

/**
 * O catálogo: uma entrada por função publicada (D-049). Cada entrada diz para que serve, onde fica (com os nomes que existem nas
 * telas, conferidos pelo teste), como usar em 3 a 6 passos e qual tela abrir. Os nomes de botões vêm das constantes de texto do
 * core sempre que existem, para o guia nunca divergir da tela. Sem produto financeiro, sem julgamento, sem valores da pessoa.
 * A busca olha o título e as palavras de busca (nunca o texto dos passos).
 */
export const GUIDE_ENTRIES: readonly GuideEntry[] = [
  // ---------------------------------------------------------------------------------------------------------------- Dia a dia
  {
    id: 'resumo',
    group: 'dia-a-dia',
    title: 'Resumo do mês',
    purpose: 'Mostra, de uma vez, o que você recebeu, o que pagou e o que ainda vai vencer no mês.',
    where: [TAB.resumo],
    steps: [
      `No topo, ${q('Diferença do mês')} é o que você recebeu menos o que já pagou até hoje, e a legenda lembra que não é saldo. Toque em ${q('Recebido')} ou ${q('Pago')} para ver os registros de cada total.`,
      'Use as setas ao lado do nome do mês para ver outros meses.',
      `Em ${q('Ainda a pagar neste mês')} fica o que ainda vai vencer. Toque em ${q(SUMMARY_NAV_TEXT.viewPayables)} para abrir Contas a pagar.`,
      // D-135: o cartão de atalhos e "Organizar atalhos".
      `${q('Pagamentos do mês')} lista os últimos gastos, e ${q('Ver todos')} abre a lista completa, com a divisão por categoria. Logo abaixo, o cartão de atalhos leva a ${q(SUMMARY_SHORTCUTS_TEXT.analysesTitle)}, ${q(SUMMARY_SHORTCUTS_TEXT.calendarTitle)} e, no Pessoal, ${q(SUMMARY_SHORTCUTS_TEXT.investTitle)}. Em ${q(ORGANIZE_SHORTCUTS_TEXT.entry)}, escolha até ${SUMMARY_SHORTCUTS_MAX} atalhos e a ordem deles, só neste aparelho.`,
      `Logo abaixo do cabeçalho fica o botão ${q('Anotar gasto')}. No computador, ele fica no topo da barra lateral, à vista em todas as telas.`,
      `Em conta nova, o card ${q('Primeiros passos')} leva aos primeiros cadastros.`,
    ],
    screenName: TAB.resumo,
    href: '/',
    keywords: ['resumo', 'mês', 'diferença', 'recebido', 'pago', 'ainda a pagar', 'início', 'tela inicial', 'totais', 'primeiros passos', 'atalhos', 'organizar atalhos'],
    routes: ['/', '/composicao'],
    screenshot: '06_resumo_demo.png',
  },
  {
    id: 'seu-mes',
    group: 'dia-a-dia',
    title: SEU_MES_TEXT.title,
    purpose: 'Resume o mês em poucos cartões, lidos um por vez: o que entrou e saiu, para onde foi o dinheiro, o que ainda vence, o orçamento e as metas.',
    where: [TAB.movimentos, ANALYSES_TEXT.title, SEU_MES_TEXT.title],
    steps: [
      `Em Movimentos, depois da lista do mês, toque em ${q(ANALYSES_TEXT.rowTitle)} e, logo abaixo do mês, em ${q(SEU_MES_TEXT.title)}.`,
      `Leia um cartão por vez: toque em ${q(SEU_MES_TEXT.next)} (ou deslize para o lado) e use ${q(SEU_MES_TEXT.previous)} para voltar. No último cartão, o botão é ${q(SEU_MES_TEXT.finish)}.`,
      `${q(SEU_MES_TEXT.cards.enteredAndLeft)} mostra ${q(SEU_MES_TEXT.entered.received)}, ${q(SEU_MES_TEXT.entered.paid)} e ${q(SEU_MES_TEXT.entered.difference)}, que não é saldo da conta.`,
      `${q(SEU_MES_TEXT.cards.whereItWent)} traz as três maiores categorias de Pago e, quando o mês anterior tem pagamentos, a diferença para ele. É só um fato, sem nota.`,
      `${q(SEU_MES_TEXT.cards.stillDue)} mostra o total a pagar e as próximas contas. ${q(SEU_MES_TEXT.cards.budget)} e ${q(SEU_MES_TEXT.cards.goals)} só aparecem se você tem orçamento ou metas.`,
      'Use as setas ao lado do nome do mês para ver outro mês. Os valores seguem o que você escolheu em Ocultar valores.',
    ],
    screenName: SEU_MES_TEXT.title,
    href: '/seu-mes',
    keywords: ['seu mês', 'mês em 30 segundos', '30 segundos', 'revisão do mês', 'balanço do mês', 'o que entrou', 'o que saiu', 'resumo rápido', 'visão do mês'],
    routes: ['/seu-mes'],
    screenshot: '360_seu_mes_entrou_saiu.png',
  },
  {
    id: 'evolucao',
    group: 'dia-a-dia',
    title: EVOLUTION_TEXT.title,
    purpose: 'Mostra o Recebido ou o Pago de cada mês em um gráfico de linha, com média e mediana, e deixa tirar um mês da comparação sem mexer em nenhum lançamento.',
    where: [TAB.movimentos, ANALYSES_TEXT.title, EVOLUTION_TEXT.title],
    steps: [
      `Em Movimentos, toque em ${q(ANALYSES_ENTRY_TEXT.label)}, no topo, ou em ${q(ANALYSES_TEXT.rowTitle)}, depois da lista do mês; escolha a aba ${q(ANALYSES_TEXT.tabs.evolucao)} e toque em ${q(ANALYSES_TEXT.evolution.action)}.`,
      `Escolha ${q(EVOLUTION_TEXT.metrics.recebido)} ou ${q(EVOLUTION_TEXT.metrics.pago)} e ${list(EVOLUTION_CASH_WINDOWS.map((n) => EVOLUTION_TEXT.windowLabel[n]), 'ou')}. O gráfico tem um ponto por mês, pela data do pagamento. ${EVOLUTION_TEXT.windowPhase3Note}`,
      `Toque em um mês para ver o valor exato, a variação com o mês anterior na comparação e as 3 maiores categorias do mês. ${q(EVOLUTION_TEXT.explain.title)} mostra as categorias e os lançamentos que mais mudaram entre os dois meses, sem dizer qual é a causa.`,
      `Para tirar um mês da comparação, desligue ${q(EVOLUTION_TEXT.panel.switchLabel)}. Isso não apaga nem muda lançamento, e ${q(EVOLUTION_TEXT.custom.restore)} traz os meses de volta.`,
      `${q(EVOLUTION_TEXT.stats.average)} e ${q(EVOLUTION_TEXT.stats.median)} usam só os meses da comparação. ${q(EVOLUTION_TEXT.stats.total)} soma todos e não muda. Toque em ${q(EVOLUTION_TEXT.stats.whatIsMedian)} para ler a diferença entre média e mediana e abrir o tema completo, com um exemplo, em Aprender.`,
      `${q(EVOLUTION_TEXT.table.show)} abre os mesmos valores em texto. O mês em andamento e os meses sem registros ficam à vista, fora das contas, a menos que você use o botão que começa com ${q('Conferi')} num mês fechado sem registros: o zero fica ${q(MONTH_CHECK_TEXT.zeroConfirmed)} e entra nas contas como zero. A seleção vale só enquanto o app está aberto.`,
    ],
    screenName: EVOLUTION_TEXT.title,
    href: '/evolucao',
    keywords: ['evolução', 'evolucao', 'gráfico', 'mês a mês', 'comparar meses', 'comparação', 'média', 'mediana', 'variação', 'tirar mês da comparação', 'linha do tempo'],
    routes: ['/evolucao'],
    screenshot: '443_evolucao_abril_fora.png',
  },
  {
    id: 'analises',
    group: 'dia-a-dia',
    title: ANALYSES_TEXT.title,
    purpose: 'Reúne, em quatro abas, as categorias do Pago em barras ou bolhas, a evolução, os próximos meses e o orçamento do mês escolhido.',
    where: [TAB.movimentos, ANALYSES_TEXT.title],
    steps: [
      `Em Movimentos, toque em ${q(ANALYSES_ENTRY_TEXT.label)}, no topo, ou em ${q(ANALYSES_TEXT.rowTitle)}, depois da lista do mês. No Resumo, o atalho ${q(SUMMARY_SHORTCUTS_TEXT.analysesTitle)} abre o mesmo. Use as setas ao lado do nome do mês para escolher o mês.`,
      `Toque em uma aba: ${list(ANALYSES_TABS.map((t) => ANALYSES_TEXT.tabs[t]), 'ou')}.`,
      `Em ${q(ANALYSES_TEXT.tabs.categorias)}, escolha ${q(ANALYSES_TEXT.categories.views.barras)} ou ${q(ANALYSES_TEXT.categories.views.bolhas)}. As barras comparam com mais precisão; as bolhas são uma visão exploratória, com o nome e o percentual escritos em cada uma. A escolha fica só neste aparelho.`,
      `Toque em uma categoria para abrir o cartão ${q(ANALYSES_TEXT.categories.selected.title)}, com o valor, o percentual e os lançamentos do mês nela. Toque em um lançamento para abri-lo, ou em ${q(ANALYSES_TEXT.categories.selected.add)} para anotar um gasto já com essa categoria.`,
      `${q(ANALYSES_TEXT.tabs.evolucao)}, ${q(ANALYSES_TEXT.tabs['proximos-meses'])} e ${q(ANALYSES_TEXT.tabs.orcamento)} mostram um resumo do mês e um botão (${q(ANALYSES_TEXT.evolution.action)}, ${q(ANALYSES_TEXT.upcoming.action)} ou ${q(ANALYSES_TEXT.budget.action)}) para a tela completa.`,
      'As análises só leem: nada é gravado. Os valores seguem Ocultar valores. O espaço é o escolhido (Pessoal, Família ou o negócio): toque na pílula do espaço, no topo da tela, para trocar.',
    ],
    screenName: ANALYSES_TEXT.title,
    href: '/analises',
    keywords: ['análises', 'análise', 'analisar', 'categorias', 'bolhas', 'barras', 'distribuição', 'para onde foi', 'comparar categorias', 'explorar'],
    routes: ['/analises'],
    screenshot: '481_analises_categorias_barras.png',
  },
  {
    id: 'anotar-gasto',
    group: 'dia-a-dia',
    title: 'Anotar gasto e recebimento',
    purpose: 'Registra um gasto que você já pagou ou um recebimento que já aconteceu, com valor, data e categoria.',
    where: [TAB.resumo, 'Anotar gasto'],
    alsoWhere: [
      [TAB.movimentos, 'Anotar gasto'],
      [TAB.movimentos, 'Registrar recebimento'],
    ],
    steps: [
      `Toque em ${q('Anotar gasto')}, logo abaixo do cabeçalho do Resumo (no computador, no topo da barra lateral), ou em ${q('Registrar recebimento')}, em Movimentos.`,
      `Para ir mais rápido, escreva em ${q(WRITTEN_NOTE_TEXT.label)} como numa mensagem, por exemplo mercado 52,30, farmácia 38 ontem ou recebi 1500 salário, e toque em ${q(WRITTEN_NOTE_TEXT.fill)}. É a mesma regra do Telegram, sem inteligência artificial: ela só preenche os campos.`,
      `Ou digite a descrição e o ${q('Valor em reais')}, e escolha a data (${q('Hoje')}, ${q('Ontem')} ou outra) e a categoria.`,
      `Se pagou no cartão de crédito, escolha o cartão em ${q(CARDS_TEXT.screens.payHow)}. Com mais de um banco ou carteira cadastrado, escolha de onde o dinheiro saiu em ${q(ACCOUNTS_TEXT.out)}.`,
      `Confira e toque em ${q('Salvar gasto')} (ou ${q('Salvar recebimento')}). O valor entra no total do mês na hora.`,
      `Se o gasto aparece uma vez por mês, com valores parecidos, como uma mensalidade, o detalhe dele pergunta se você quer anotar como gasto fixo, com ${q(RECURRING_ASK_TEXT.accept)} e ${q(RECURRING_ASK_TEXT.dismiss)}.`,
    ],
    screenName: 'Anotar gasto',
    href: '/registro/novo?tipo=despesa',
    keywords: ['gasto', 'despesa', 'compra', 'anotar', 'lançar', 'registrar', 'recebimento', 'receber', 'salário', 'receita', 'paguei', 'mercado', 'escrever', 'escreva como no telegram', 'preencher'],
    routes: ['/registro/novo', '/registro/[id]', '/registro/[id]/editar'],
    screenshot: '150_anotar_gasto_escanear.png',
  },
  {
    id: 'nota-fiscal',
    group: 'dia-a-dia',
    title: 'Escanear nota fiscal',
    purpose: 'Preenche o gasto com os dados de uma nota fiscal, lendo o QR Code, o PDF ou a chave de acesso.',
    where: [TAB.resumo, 'Anotar gasto', NOTA_TEXT.scanButton],
    steps: [
      `Abra ${q('Anotar gasto')} e toque em ${q(NOTA_TEXT.scanButton)}, a primeira linha da tela.`,
      `Escolha como ler a nota: ${list([NOTA_TEXT.sheet.camera, NOTA_TEXT.sheet.pdf, NOTA_TEXT.sheet.paste], 'ou')}.`,
      `Aponte a câmera para o QR Code do cupom ou para o código de barras da chave de acesso. Em ${q(NOTA_TEXT.sheet.paste)}, também dá para usar ${q(NOTA_TEXT.keyPhoto)}: uma foto dos 44 números da chave.`,
      'Confira o que foi preenchido, como valor, data e descrição, e mude o que precisar.',
      `Para ler o comprovante de um Pix, TED, boleto pago ou débito, e também um boleto ou uma conta de luz pela linha digitável, em PDF ou imagem, escolha ${q(COMPROVANTE_TEXT.optionExpense)} na mesma folha. Em Registrar recebimento, a linha é ${q(COMPROVANTE_TEXT.option)}. O arquivo é lido no aparelho e não é guardado.`,
      `Toque em ${q('Salvar gasto')}. Só um resumo da chave é guardado, nunca o CPF, a chave inteira nem o link.`,
    ],
    screenName: 'Anotar gasto',
    href: '/registro/novo?tipo=despesa',
    keywords: ['nota', 'fiscal', 'cupom', 'qr', 'qr code', 'nfc-e', 'nf-e', 'danfe', 'escanear', 'câmera', 'chave de acesso', 'recibo', 'comprovante', 'pix', 'ted', 'boleto', 'conta de luz'],
    routes: [],
    screenshot: '153_nota_lida.png',
  },
  {
    id: 'comprovante-e-holerite',
    group: 'dia-a-dia',
    title: 'Ler comprovante, holerite ou nota de serviço',
    purpose:
      'Preenche o gasto ou o recebimento com um comprovante de Pix, TED, boleto pago ou débito, com um boleto ou uma conta de luz, água ou telefone (valor e vencimento pela linha digitável), com o holerite ou com a nota fiscal de serviço (NFS-e), em PDF ou imagem. Tudo é lido no aparelho e nada é guardado.',
    where: [TAB.movimentos, 'Registrar recebimento', COMPROVANTE_TEXT.option],
    alsoWhere: [[TAB.resumo, 'Anotar gasto', NOTA_TEXT.scanButton, COMPROVANTE_TEXT.optionExpense]],
    steps: [
      `Em ${q('Registrar recebimento')}, toque em ${q(COMPROVANTE_TEXT.option)}, a primeira linha. Em ${q('Anotar gasto')}, a opção é ${q(COMPROVANTE_TEXT.optionExpense)}, em ${q(NOTA_TEXT.scanButton)}: ela lê também um boleto ou uma conta de consumo, com o valor e o vencimento da linha digitável e o nome de quem recebe.`,
      `Escolha o PDF do comprovante, do holerite ou da nota de serviço, ou uma imagem: um print do app do banco ou uma foto.${STORE_APPS ? ` No app de celular, escolha ${list([COMPROVANTE_TEXT.chooseGallery, COMPROVANTE_TEXT.chooseCamera, COMPROVANTE_TEXT.choosePdf], 'ou')}.` : ''}`,
      `O Clarevo preenche o valor, a data e a descrição com o nome de quem enviou ou recebeu. Se o comprovante for do outro lado, como um Pix enviado em Registrar recebimento, aparece ${q(COMPROVANTE_TEXT.switchToExpense)}.`,
      'No holerite, entram o valor líquido e a descrição com o mês de competência, como Salário de setembro de 2026, na categoria Salário. Escolha o dia em que o salário entrou.',
      'Na nota de serviço que você emitiu, entram o valor líquido, a data de emissão e a descrição com o número da nota e o nome de quem contratou, como Nota fiscal 35 para Empresa Exemplo. Se o pagamento entrou em outro dia, troque a data. Em Anotar gasto, a nota de um serviço que você contratou entra com o nome de quem prestou.',
      `Confira e toque em ${q('Salvar recebimento')} (ou ${q('Salvar gasto')}). CPF, CNPJ, chave Pix, conta, endereço, a chave da nota e os descontos do holerite nem saem da leitura.`,
    ],
    screenName: 'Registrar recebimento',
    href: '/registro/novo?tipo=receita',
    keywords: ['comprovante', 'print', 'imagem', 'foto', 'captura de tela', 'pix', 'ted', 'transferência', 'boleto', 'conta de luz', 'holerite', 'contracheque', 'salário', 'recebimento', 'nota de serviço', 'nfs-e', 'nota fiscal emitida', 'mei', 'autônomo'],
    routes: [],
    screenshot: '355_comprovante_recebimento.png',
  },
  {
    id: 'movimentos',
    group: 'dia-a-dia',
    title: 'Movimentos e Organizar',
    purpose: 'Lista os gastos e recebimentos do mês e reúne, em Organizar, os atalhos para contas a pagar, gastos fixos, cartões e orçamento.',
    where: [TAB.movimentos],
    steps: [
      'Veja os registros do mês, do mais recente para o mais antigo. Use as setas ao lado do nome do mês para mudar de mês.',
      `Filtre por ${list(['Todos', 'Recebidos', 'Pagos'], 'ou')}.`,
      'Toque em um registro para ver o detalhe, editar ou excluir.',
      `Depois da lista, no card ${q(ORGANIZE_TEXT.title)}, abra ${list(
        [ORGANIZE_TEXT.payables.title, ORGANIZE_TEXT.series.title, CARDS_TEXT.organizeRow, BUDGET_TEXT.organize.title, IMPORT_TEXT.rowTitle, ORGANIZE_TEXT.calculators.title],
        'ou',
      )}.`,
      `Com dois ou mais itens em ${q(ACCOUNTS_TEXT.title)}, aparece o filtro ${q(ACCOUNTS_TEXT.filterLabel)} para ver só os registros de uma delas.`,
    ],
    screenName: TAB.movimentos,
    href: '/movimentacoes',
    keywords: ['movimentos', 'movimentações', 'extrato', 'histórico', 'registros', 'lista de gastos', 'editar gasto', 'excluir gasto', 'organizar'],
    routes: ['/movimentacoes'],
    screenshot: '260_movimentos_buscar_entrada.png',
  },
  {
    id: 'buscar',
    group: 'dia-a-dia',
    title: 'Buscar em Movimentos',
    purpose: 'Acha um gasto ou recebimento em todos os meses e mostra quanto deu no período.',
    where: [TAB.movimentos, SEARCH_TEXT.entry],
    steps: [
      `Em Movimentos, toque em ${q(SEARCH_TEXT.entry)}, a lupa ao lado dos filtros, logo acima da lista do mês.`,
      `Digite o que procura, como ${q('luz')} ou ${q('mercado')}. Não precisa de acento.`,
      `Escolha o ${q(SEARCH_TEXT.kindLabel)} (${SEARCH_TEXT.kinds.todos}, ${SEARCH_TEXT.kinds.despesa} ou ${SEARCH_TEXT.kinds.receita}) e o ${q(SEARCH_TEXT.periodLabel)}.`,
      `Toque em ${q(SEARCH_TEXT.moreFilters(0))} para limitar por categoria, conta ou valor.`,
      'Veja o total e a média do período e toque em uma linha para abrir o registro. Nada do que você busca é guardado.',
    ],
    screenName: SEARCH_TEXT.entry,
    href: '/movimentacoes/buscar',
    keywords: ['buscar', 'busca', 'procurar', 'pesquisar', 'achar', 'encontrar', 'quanto paguei', 'quanto gastei', 'gasto antigo', 'registro antigo', 'luz'],
    routes: ['/movimentacoes/buscar'],
    help: ['buscar'],
    screenshot: '261_buscar_luz.png',
  },
  {
    id: 'importar-extrato',
    group: 'dia-a-dia',
    title: 'Importar extrato ou fatura',
    purpose: 'Traz gastos, recebimentos e compras no cartão de um arquivo do banco (PDF, OFX ou planilha CSV) ou de prints da tela do banco, com revisão de cada linha antes de importar.',
    where: organizar(IMPORT_TEXT.rowTitle),
    alsoWhere: [[ACCOUNT_SCREEN, ACCOUNTS_TEXT.title, IMPORT_TEXT.accountsShortcut]],
    steps: [
      `Toque em ${q(IMPORT_TEXT.pickFile)} e escolha o PDF, o arquivo OFX ou a planilha CSV que o banco gera. Para a fatura do mês atual, que ainda não dá para baixar, toque em ${q(IMPORT_TEXT.pickImages)} e escolha um ou mais prints da tela do banco. Tudo é lido neste aparelho e não é guardado.`,
      `Diga para onde vão os lançamentos: ${q(IMPORT_TEXT.destinationAccount)} (extrato) ou ${q(IMPORT_TEXT.destinationCard)} (fatura), e escolha a conta ou o cartão. Compras no cartão só contam em Pago quando a fatura é paga.`,
      `Se o Clarevo não reconhecer as colunas, escolha qual é a data, a descrição e o valor e toque em ${q(IMPORT_TEXT.columnsApply)}.`,
      `Toque em ${q(IMPORT_TEXT.continueToReview)}. Marque o que vira lançamento e, em ${q(IMPORT_TEXT.editLine)}, mude a descrição, a categoria ou se a linha é gasto ou recebimento.`,
      `Linhas com ${list([IMPORT_TEXT.labels.ja_anotado, IMPORT_TEXT.labels.parcela, IMPORT_TEXT.labels.pagamento_fatura], 'ou')} vêm desmarcadas, para nada entrar duas vezes.`,
      `Toque no botão de importar, que mostra quantos lançamentos entram. No fim, ${q(IMPORT_SUGGESTION_TEXT.title)} propõe gasto fixo para o que se repete todo mês e orçamento pela média de cada categoria, sempre com o cadastro preenchido para você conferir.`,
    ],
    screenName: IMPORT_TEXT.rowTitle,
    href: '/importar',
    keywords: ['importar', 'importação', 'extrato', 'ofx', 'pdf', 'banco', 'planilha', 'csv', 'arquivo do banco', 'trazer lançamentos', 'fatura', 'sugestões', 'conta recorrente', 'print', 'prints'],
    routes: ['/importar'],
    help: ['importar'],
    screenshot: '303_importar_revisar.png',
  },
  {
    id: 'ultimos-meses',
    group: 'dia-a-dia',
    title: 'Seus últimos meses',
    purpose: 'Ajuda a atualizar os meses em que você não anotou nada, sem cobrança. Atualizar é opcional.',
    where: [TAB.resumo, RETURN_TEXT.title],
    steps: [
      `Quando há meses sem anotação, o Resumo mostra a faixa ${q(RETURN_TEXT.title)}. Ela some quando você decide.`,
      `Toque em ${q(RETURN_TEXT.seeSummary)} para ver, mês a mês, o que está registrado e as contas para conferir.`,
      'Mês sem anotação não quer dizer mês sem gastos: aqui aparece só o que está registrado no Clarevo.',
      `Toque em ${q(RETURN_TEXT.updateNow)} para passar pelos meses um a um. Em cada conta, use ${list([RETURN_TEXT.paidButton, RETURN_TEXT.notHappenedButton, RETURN_TEXT.stillOpenButton], 'ou')}; nos meses, ${q(RETURN_TEXT.addReceipts)} ou ${q(RETURN_TEXT.addExpenses)}.`,
      `Num mês sem recebimentos ou sem pagamentos, o botão que começa com ${q('Conferi')} confirma que não houve: o mês deixa de aparecer como possível lacuna, e ${q(MONTH_CHECK_TEXT.undo)} desfaz. Compra no cartão só entra no Pago quando a fatura é paga, e o app avisa quando o mês tem compras no cartão.`,
      `Para deixar como está, toque em ${q(RETURN_TEXT.moveOn)}. Nada é criado, pago nem excluído.`,
    ],
    screenName: RETURN_TEXT.title,
    href: '/retomar',
    keywords: ['voltei', 'voltar', 'últimos meses', 'meses sem anotação', 'atualizar meses', 'fiquei sem usar', 'retomar'],
    routes: ['/retomar', '/retomar/atualizar', '/retomar/pagar'],
    screenshot: '72_seus_ultimos_meses.png',
  },

  // ---------------------------------------------------------------------------------------------------------- Contas e cartões
  {
    id: 'contas-a-pagar',
    group: 'contas-e-cartoes',
    title: 'Contas a pagar e Já paguei',
    purpose: 'Reúne as contas que ainda vão vencer. Quando você paga, marca como paga e o valor passa a contar em Pago.',
    where: organizar(ORGANIZE_TEXT.payables.title),
    alsoWhere: [[TAB.resumo, 'Ainda a pagar neste mês', SUMMARY_NAV_TEXT.viewPayables]],
    steps: [
      `Toque em ${q('Anotar conta a pagar')} e preencha a descrição, o valor e o vencimento.`,
      `A lista separa ${list(['Vencidas', 'A vencer', PAYABLES_SECTIONS_TEXT.paid, 'Próximos meses'], 'e')}, com o total em ${q('Ainda a pagar neste mês')}. ${q('A vencer')} pode se dividir em ${q(PAYABLES_SECTIONS_TEXT.soon)} e no resto do mês. Com conta em aberto, ${q(PAYABLES_SECTIONS_TEXT.paid)} fica numa linha: toque para ver a lista.`,
      `Quando pagar, toque em ${q(QUICK_PAY_TEXT.button)} na linha da conta e confirme com ${q(QUICK_PAY_TEXT.confirm)}. Para mudar o valor ou a data do pagamento, escolha ${q(QUICK_PAY_TEXT.change)}. A conta paga passa a contar em ${q('Pago')}, no mês da data do pagamento.`,
      `Use as setas ao lado do nome do mês para ver as contas de outros meses. Para ver as datas do mês num lugar só (contas, faturas, aportes planejados e o Imposto de Renda), abra ${q(CALENDAR_TEXT.rowTitle)}, em ${q(ORGANIZE_TEXT.title)} ou no Resumo.`,
      `Para ver os vencimentos no calendário do celular ou do computador, toque em ${q(CALENDAR_FILE_TEXT.button)}, no fim da lista ou no ${q(CALENDAR_TEXT.rowTitle)}. Cada conta em aberto dos próximos meses vira um evento só com o título ${q(CALENDAR_FILE_EVENT_TITLE)}, sem valor e sem descrição.`,
      'O arquivo do calendário não se atualiza: se uma conta mudar, adicione de novo. Também funciona na versão para navegador.',
    ],
    screenName: ORGANIZE_TEXT.payables.title,
    href: '/a-pagar',
    keywords: ['conta', 'pagar', 'boleto', 'vencimento', 'vencer', 'vencida', 'já paguei', 'marcar como paga', 'ainda a pagar', 'internet', 'condomínio', 'calendário', 'adicionar ao calendário', 'agenda', 'ics'],
    routes: ['/a-pagar', '/a-pagar/nova', '/a-pagar/[id]', '/a-pagar/[id]/editar', '/a-pagar/[id]/pagar', '/calendario'],
    screenshot: '175_contas_a_pagar_outubro.png',
  },
  // QA de 04/12/2026 (D-136): sem os apps das lojas, a entrada diz só o que a web faz, os vencimentos no calendário por "Adicionar ao
  // calendário", em Contas e cartões, logo depois de Contas a pagar; o id continua o mesmo, e a busca por "lembrete" acha esta resposta
  // primeiro (no empate, vale a ordem do catálogo). Com os apps (`STORE_APPS`), os lembretes do app para celular, primeira entrada de Conta
  // e privacidade, como antes.
  STORE_APPS
    ? {
        id: 'lembretes',
        group: 'conta-e-privacidade',
        title: 'Lembretes de vencimento',
        purpose:
          'Um aviso antes do vencimento de cada conta a pagar, no dia, 1 dia antes ou 3 dias antes, e, se quiser, lembretes do dia a dia para manter o hábito de anotar. Funciona no app para celular.',
        where: [ACCOUNT_SCREEN, REMINDER_TEXT.section],
        steps: [
          `No app para celular, em Conta, abra ${q(REMINDER_TEXT.section)} e ligue ${q(REMINDER_TEXT.toggle)}; permita os avisos quando o aparelho pedir.`,
          `Escolha o ${q(REMINDER_TEXT.hourLabel)} e, em ${q(REMINDER_TEXT.offsetsLabel)}, uma ou mais opções: ${list(REMINDER_OFFSETS.map(reminderOffsetLabel), 'e')}. Sem mudar nada, o aviso chega 1 dia antes.`,
          `Em ${q(ROUTINE_REMINDER_TEXT.section)}, ligue só os que quiser: ${q(ROUTINE_REMINDER_TEXT.kinds.gastos.toggle)}, ${q(ROUTINE_REMINDER_TEXT.kinds.recebimentos.toggle)}, ${q(ROUTINE_REMINDER_TEXT.kinds.mapa.toggle)}, ${q(ROUTINE_REMINDER_TEXT.kinds.ausencia.toggle)} e ${q(ROUTINE_REMINDER_TEXT.kinds.aporte.toggle)}, com o horário deles. O lembrete das metas e os dos investimentos abrem uma tela com ${q(INVESTMENT_REMINDER_TEXT.snooze)} e ${q(INVESTMENT_REMINDER_TEXT.pause)}.`,
          'Nenhum aviso mostra valores nem descrições na tela bloqueada, e todos ficam só neste aparelho. O app refaz os avisos a cada abertura; com mais opções de quando avisar, eles cobrem menos dias à frente. O que você anota pelo Telegram só conta na próxima abertura.',
          `Se o aparelho bloquear os avisos, use ${q(REMINDER_TEXT.openSettings)}.`,
          `Na versão para navegador, os lembretes não existem. Para ter os vencimentos no calendário, use ${q(CALENDAR_FILE_TEXT.button)}, em Contas a pagar.`,
        ],
        screenName: ACCOUNT_SCREEN,
        href: REMINDERS_SETTINGS_HREF,
        keywords: ['lembrete', 'lembretes', 'aviso', 'avisar', 'notificação', 'um dia antes', 'no dia', 'três dias antes', '3 dias antes', 'quando avisar', 'horário do aviso', 'vencimento', 'dia a dia', 'hábito', 'gastos do dia', 'semana sem anotar', 'adiar', 'pausar'],
        routes: ['/conta'],
        screenshot: '329_conta_privacidade.png',
      }
    : {
        id: 'lembretes',
        group: 'contas-e-cartoes',
        title: 'Vencimentos no calendário',
        purpose: `Leva as contas a pagar em aberto e as faturas dos próximos meses para o calendário do celular ou do computador, com um aviso no dia anterior. Você adiciona por ${q(CALENDAR_FILE_TEXT.button)}, em Contas a pagar.`,
        where: organizar(ORGANIZE_TEXT.payables.title),
        alsoWhere: [[...organizar(CALENDAR_TEXT.rowTitle)]],
        steps: [
          `Em Contas a pagar, no fim da lista, toque em ${q(CALENDAR_FILE_TEXT.button)}. O mesmo botão fica no ${q(CALENDAR_TEXT.rowTitle)}.`,
          `As contas em aberto e as faturas, de hoje até o fim do terceiro mês seguinte, viram eventos de dia inteiro só com o título ${q(CALENDAR_FILE_EVENT_TITLE)}, sem valor e sem descrição, com um aviso às ${CALENDAR_FILE_ALARM_HOUR}h do dia anterior. Há calendários que usam o aviso padrão deles.`,
          CALENDAR_FILE_TEXT.hint.web,
          `${CALENDAR_FILE_TEXT.notUpdated} Conta paga ou excluída continua no calendário até você apagar o evento.`,
        ],
        screenName: ORGANIZE_TEXT.payables.title,
        href: '/a-pagar',
        keywords: ['lembrete', 'lembretes', 'aviso', 'avisar', 'notificação', 'um dia antes', 'dia anterior', 'quando avisar', 'vencimento', 'vencimentos', 'calendário', 'adicionar ao calendário', 'agenda', 'ics'],
        routes: [],
        screenshot: '841_d135_arquivo_pronto.png',
      },
  {
    id: 'ler-boleto',
    group: 'contas-e-cartoes',
    title: 'Ler boleto',
    purpose: 'Anota uma conta a pagar a partir do boleto: o valor e o vencimento saem do código de barras, da linha digitável, do PDF ou de uma foto.',
    where: [...organizar(ORGANIZE_TEXT.payables.title), 'Anotar conta a pagar', BOLETO_TEXT.line],
    steps: [
      `Em Contas a pagar, toque em ${q('Anotar conta a pagar')} e depois em ${q(BOLETO_TEXT.line)}, a primeira linha.`,
      `Escolha ${list([BOLETO_TEXT.camera, BOLETO_TEXT.pdfOrImage, BOLETO_TEXT.paste], 'ou')}. Com a câmera, deixe o código de barras inteiro dentro da moldura.`,
      'Os números são conferidos pelos dígitos verificadores do boleto. O valor e o vencimento vão para os campos, e o nome de quem recebe, quando o PDF traz.',
      `Contas de luz, água e telefone não trazem o vencimento no código: digite a data. Para voltar ao que estava, toque em ${q(BOLETO_TEXT.undo)}.`,
      `Confira e toque em ${q('Salvar conta a pagar')}. O boleto é lido no aparelho e não é guardado.`,
    ],
    screenName: ORGANIZE_TEXT.payables.title,
    href: '/a-pagar/nova',
    keywords: ['boleto', 'código de barras', 'linha digitável', 'ler boleto', 'conta', 'vencimento', 'seguro', 'conta de luz', 'pagar conta'],
    routes: [],
    screenshot: '530_boleto_lido.png',
  },
  {
    id: 'vencidas',
    group: 'contas-e-cartoes',
    title: 'Contas vencidas',
    purpose: 'Ajuda a conferir, de uma vez, as contas que passaram do vencimento e continuam em aberto.',
    where: [...organizar(ORGANIZE_TEXT.payables.title), 'Revisar vencidas'],
    steps: [
      `Em Contas a pagar, abra a seção ${q('Vencidas')} e toque em ${q('Revisar vencidas')}.`,
      'Marque as contas que você já pagou.',
      `Com mais de um banco ou carteira cadastrado, escolha de onde o dinheiro saiu em ${q(ACCOUNTS_TEXT.out)}.`,
      `Toque em ${q('Marcar como pagas')} e confirme. Cada conta vira um gasto com o valor previsto, na data do vencimento.`,
      `Se uma conta não houve, toque em ${q(RETURN_TEXT.notHappenedButton)}: ela sai da lista e não volta.`,
    ],
    screenName: 'Contas vencidas',
    href: '/a-pagar/vencidas',
    keywords: ['vencida', 'vencidas', 'vencimento', 'passou do vencimento', 'em aberto', 'revisar vencidas', 'multa'],
    routes: ['/a-pagar/vencidas'],
    screenshot: '34_revisar_vencidas.png',
  },
  {
    id: 'gastos-fixos',
    group: 'contas-e-cartoes',
    title: 'Gastos fixos e parcelamentos',
    purpose: 'Cadastra uma vez o que se repete todo mês, como aluguel e escola, ou o que você paga em parcelas. Cada mês vira uma conta a pagar.',
    where: organizar(ORGANIZE_TEXT.series.title),
    steps: [
      `Toque em ${q('Novo gasto fixo ou parcelamento')}. Depois de anotar um gasto que aparece uma vez por mês, com valores parecidos, o detalhe dele também oferece ${q(RECURRING_ASK_TEXT.accept)}, já preenchido; ${q(RECURRING_ASK_TEXT.dismiss)} esconde a sugestão neste aparelho.`,
      `Em ${q('Com que frequência?')}, escolha ${q('Todo mês')} para um gasto fixo ou ${q('Parcelado')} para parcelas.`,
      'Informe a descrição, o valor e o dia do vencimento. Se o valor muda de um mês para outro, como luz e água, marque que ele muda: o valor do cadastro vira estimativa.',
      `Toque em ${q('Salvar gasto fixo')} ou ${q('Salvar parcelamento')}.`,
      'Cada mês aparece em Contas a pagar. Só o que você marca como paga entra em Pago.',
      `Para mudar o valor a partir de um mês ou terminar, abra o item e use ${q('Mudar valor ou dia a partir de uma conta')} ou ${q('Encerrar gasto fixo')}.`,
    ],
    screenName: ORGANIZE_TEXT.series.title,
    href: '/gastos-fixos',
    keywords: ['gasto fixo', 'fixo', 'parcelamento', 'parcela', 'aluguel', 'escola', 'financiamento', 'mensalidade', 'carnê', 'crediário', 'se repete', 'todo mês'],
    routes: ['/gastos-fixos', '/gastos-fixos/novo', '/gastos-fixos/[id]', '/gastos-fixos/[id]/editar', '/gastos-fixos/[id]/encerrar'],
    screenshot: '270_gastos_fixos_assinaturas.png',
  },
  {
    id: 'contas-do-ano',
    group: 'contas-e-cartoes',
    title: 'Contas do ano',
    purpose: 'Para contas que vencem uma vez por ano ou em poucas parcelas, como IPVA e IPTU. O Clarevo cria a conta do mês certo, dois meses antes de vencer.',
    where: [...organizar(ORGANIZE_TEXT.series.title), 'Contas do ano'],
    steps: [
      `Em ${q('Contas do ano')}, toque em ${q('Nova conta do ano')}.`,
      `Em ${q('Como você paga?')}, escolha ${q('Uma vez no ano (cota única)')} ou ${q('Em parcelas no ano')}.`,
      `Informe o mês do vencimento, o valor e, em ${q('O valor muda de um ano para outro?')}, se ele muda.`,
      `Toque em ${q('Salvar conta do ano')}. Nos anos seguintes, o Clarevo cria as contas automaticamente.`,
      `Quando chegar o carnê ou o boleto com outro valor, abra a conta do ano e use, em ${q('Ano a ano')}, o botão que começa com ${q('Informar o valor de')}. Só aquele ano muda.`,
      `Se uma conta do ano não houve, use o botão que começa com ${q('Não houve em')} (ou ${q('Tirar as parcelas de')}, quando há várias parcelas).`,
    ],
    screenName: 'Contas do ano',
    href: '/gastos-fixos',
    keywords: ['conta do ano', 'anual', 'ipva', 'iptu', 'matrícula', 'seguro', 'licenciamento', 'imposto', 'cota única'],
    routes: ['/gastos-fixos/[id]/informar'],
    help: ['conta-do-ano'],
    screenshot: '221_contas_do_ano_lista.png',
  },
  {
    id: 'assinaturas',
    group: 'contas-e-cartoes',
    title: 'Assinaturas',
    purpose: 'Mostra quanto as assinaturas custam por mês e por ano e dá um lugar para conferir, de tempos em tempos, se cada uma ainda é usada.',
    where: [...organizar(ORGANIZE_TEXT.series.title), SUBSCRIPTION_TEXT.groupTitle],
    steps: [
      `Ao cadastrar ou editar um gasto fixo ${q('Todo mês')}, abra ${q(MORE_DETAILS_TEXT.title)} e ligue ${q(SUBSCRIPTION_TEXT.switchLabel)}.`,
      `Em Gastos fixos e parcelamentos, as assinaturas aparecem no grupo ${q(SUBSCRIPTION_TEXT.groupTitle)}, com o total por mês e por ano.`,
      `Toque em ${q(SUBSCRIPTION_TEXT.reviewLink)} para ver cada uma e o custo por ano.`,
      `Se não usa mais uma assinatura, toque em ${q(SUBSCRIPTION_TEXT.endFrom)} e escolha o mês. Isso a tira só do Clarevo: para deixar de pagar, encerre também com quem oferece o serviço.`,
      `Toque em ${q(SUBSCRIPTION_TEXT.reviewedButton)} para registrar a data da revisão. O Clarevo guarda só essa data.`,
    ],
    screenName: SUBSCRIPTION_TEXT.reviewTitle,
    href: '/gastos-fixos/assinaturas',
    keywords: ['assinatura', 'assinaturas', 'streaming', 'academia', 'plano de celular', 'clube', 'aplicativo', 'mensalidade', 'revisar assinaturas'],
    routes: ['/gastos-fixos/assinaturas'],
    screenshot: '272_revisar_assinaturas.png',
  },
  {
    id: 'cartoes',
    group: 'contas-e-cartoes',
    title: 'Cartões e faturas',
    purpose: 'Cadastra seus cartões de crédito para anotar as compras na fatura. A compra só entra em Pago quando você paga a fatura.',
    where: organizar(CARDS_TEXT.organizeRow),
    steps: [
      `Toque em ${q(CARDS_TEXT.newCard)} (com algum cartão, ${q(CARDS_TEXT.addAnotherCard)}, depois da lista). Informe o apelido, os 4 últimos dígitos (opcional) e os dias de fechamento e de vencimento. Nunca digite o número completo, o código de segurança nem a validade.`,
      `Para anotar uma compra, abra ${q('Anotar gasto')}, escolha ${q(CARDS_TEXT.expense.credit)} em ${q(CARDS_TEXT.screens.payHow)} e depois o cartão.`,
      // D-135: as barras de "Próximas faturas" abrem as faturas, e a fatura com compras mostra "Por categoria".
      `Toque no cartão para ver a ${q(CARDS_TEXT.currentInvoice)}, as anteriores e as próximas. No topo, cada barra de ${q(CARD_MONTH_TEXT.upcomingTitle)} abre a fatura do mês ou, com mais de um cartão, a lista das faturas do mês.`,
      `Na fatura, ${q(INVOICE_CATEGORY_TEXT.title)} soma as compras de cada categoria. Use ${q(CARDS_TEXT.invoice.addCharges)} para juros, multa ou tarifa que o banco cobrou, e ${q(CARDS_TEXT.invoice.addRefund)} para uma devolução. ${CARDS_TEXT.refundBudget.editInstead}`,
      `Depois do fechamento, toque em ${q(CARDS_TEXT.invoice.payInvoice)} e informe o valor e a data. O pagamento vira um gasto só, na data em que você pagou.`,
      `Para desfazer um pagamento, use ${q(CARDS_TEXT.invoice.undoPayment)}.`,
    ],
    screenName: CARDS_TEXT.title,
    href: '/cartoes',
    keywords: ['cartão', 'cartões', 'cartao', 'fatura', 'crédito', 'limite', 'compra no cartão', 'pagar fatura', 'estorno', 'encargos', 'fatura por categoria', 'próximas faturas'],
    routes: [
      '/cartoes',
      '/cartoes/novo',
      '/cartoes/[id]',
      '/cartoes/[id]/editar',
      '/cartoes/[id]/fatura/[mes]',
      '/cartoes/[id]/fatura/[mes]/pagar',
      '/cartoes/[id]/fatura/[mes]/encargo',
      '/cartoes/[id]/fatura/[mes]/estorno',
      '/cartoes/[id]/fatura/[mes]/compra',
    ],
    help: ['cartoes', 'fatura'],
    screenshot: '130_cartoes.png',
  },
  {
    id: 'contas-de-origem',
    group: 'contas-e-cartoes',
    title: ACCOUNTS_TEXT.title,
    purpose: 'Cadastra de onde sai o dinheiro, como o banco e a carteira, para escolher de onde saiu em cada gasto, pagamento e aporte. É só a origem: o Clarevo não guarda saldo.',
    where: [ACCOUNT_SCREEN, ACCOUNTS_TEXT.title],
    steps: [
      'Toque no círculo com as suas iniciais, no canto do cabeçalho (no computador, embaixo na barra lateral), para abrir Conta.',
      `Abra ${q(ACCOUNTS_TEXT.title)} e toque em ${q(ACCOUNTS_TEXT.add)}; dê um nome e escolha o tipo: banco, dinheiro ou outro.`,
      `Nos gastos, pagamentos e aportes, escolha de onde saiu em ${q(ACCOUNTS_TEXT.out)}, ${q(ACCOUNTS_TEXT.into)} ou ${q(ACCOUNTS_TEXT.to)}. A principal já vem marcada.`,
      `Toque em um banco ou carteira para renomear, usar ${q(ACCOUNTS_TEXT.makeDefault)}, arquivar ou excluir.`,
      `${ACCOUNTS_TEXT.balanceNote} Ele mostra só de onde o dinheiro saiu.`,
    ],
    screenName: ACCOUNTS_TEXT.title,
    href: '/conta?secao=contas',
    keywords: ['bancos e carteira', 'banco', 'contas', 'suas contas', 'contas de origem', 'origem do dinheiro', 'saiu de', 'carteira', 'conta principal', 'adicionar conta', 'arquivar conta'],
    routes: ['/conta', '/contas/nova', '/contas/[id]/editar'],
    help: ['contas-de-origem'],
    screenshot: '240_suas_contas.png',
  },

  // ---------------------------------------------------------------------------------------------------------------- Planejar
  {
    id: 'orcamento',
    group: 'planejar',
    title: 'Orçamento por categoria',
    purpose: 'Define quanto você pretende usar por mês em cada categoria de gasto e mostra quanto já foi usado.',
    where: organizar(BUDGET_TEXT.organize.title),
    steps: [
      `Em ${q(BUDGET_TEXT.withoutTitle)}, escolha uma categoria, como Mercado ou Lazer.`,
      `Informe o ${q(BUDGET_TEXT.form.amountLabel)} e ${q(BUDGET_TEXT.form.fromLabel)} qual mês ele vale. Os meses anteriores não mudam.`,
      `Toque em ${q(BUDGET_TEXT.form.save)}.`,
      `Em ${q(BUDGET_TEXT.withBudgetTitle)}, cada categoria mostra o usado no mês, quanto falta e o percentual. Acima de 100%, a barra fica cheia, com um trecho listrado e o texto sobre quanto passou. De 80% a 100%, ${q(BUDGET_TEXT.dismissNotice)} esconde o aviso do mês.`,
      BUDGET_TEXT.rule,
      `Para mudar ou tirar um orçamento, toque na categoria e use ${q(BUDGET_TEXT.form.remove)}.`,
    ],
    screenName: BUDGET_TEXT.title,
    href: '/orcamento',
    keywords: ['orçamento', 'orcamento', 'limite', 'limite de gastos', 'gastar menos', 'quanto gastar', 'teto de gastos', 'meta de gasto', 'categoria', 'lazer'],
    routes: ['/orcamento', '/orcamento/[categoria]'],
    help: ['orcamento'],
    screenshot: '200_orcamento.png',
  },
  {
    id: 'renda-comprometida',
    group: 'planejar',
    title: 'Renda comprometida e limite pessoal',
    purpose: 'Mostra quanto da sua renda de referência já tem destino em contas, parcelas e faturas, e deixa você escolher um limite seu.',
    where: [TAB.metas, GOALS_TEXT.monthTitle, GOALS_TEXT.seeCommitted],
    alsoWhere: [[TAB.resumo, 'Ainda a pagar neste mês']],
    steps: [
      `Toque em ${q(COMMITTED_TEXT.noReferenceButton)} e digite quanto costuma cair na sua conta por mês. Esse valor só calcula percentuais: ele não conta como recebido.`,
      `Veja o percentual da renda que já tem destino no mês, por grupo: ${COMMITTED_TEXT.groupLabel.fixos.toLowerCase()}, ${COMMITTED_TEXT.groupLabel.parcelamentos.toLowerCase()}, ${COMMITTED_TEXT.groupLabel.anuais.toLowerCase()}, ${COMMITTED_TEXT.groupLabel.faturas.toLowerCase()} e outras contas.`,
      `Em ${q(COMMITTED_TEXT.upcomingTitle)}, veja a previsão dos meses seguintes e, em ${q(COMMITTED_TEXT.milestonesTitle)}, quando uma parcela termina.`,
      `Em ${q(LIMIT_TEXT.title)}, toque em ${q(LIMIT_TEXT.choose)} e informe até quantos por cento da renda você quer comprometer. A escolha é sua: o Clarevo não sugere um valor.`,
      `Se a renda mudar, toque em ${q(COMMITTED_TEXT.change)} na renda de referência. Se ela muda de um mês para o outro, toque em ${q(INCOME_AVERAGE_TEXT.action)} e escolha os últimos 3 ou 6 meses: o valor vai para o campo e só é salvo quando você toca em ${q(COMMITTED_TEXT.reference.save)}.`,
      'Metas e aportes não entram no percentual: guardar não é conta a pagar.',
    ],
    screenName: COMMITTED_TEXT.title,
    href: '/renda-comprometida',
    keywords: ['renda comprometida', 'comprometimento', 'renda de referência', 'quanto da renda', 'fora dos compromissos', 'meu limite', 'limite de renda', 'limite de comprometimento', 'renda variável', 'renda que varia', 'média da renda', 'calcular pela média'],
    routes: ['/renda-comprometida', '/renda-comprometida/referencia', '/renda-comprometida/limite'],
    help: ['renda-comprometida'],
    screenshot: '101_renda_comprometida_outubro.png',
  },
  {
    id: 'metas',
    group: 'planejar',
    title: 'Metas e reserva',
    purpose: 'Acompanha o que você está juntando para uma viagem, um curso ou imprevistos, mostrando só o que você registrou como guardado.',
    where: [TAB.metas],
    steps: [
      `Em ${q(GOALS_TEXT.reserveTitle)}, toque em ${q(GOALS_TEXT.reserveCalculate)} para ver quantos meses de gastos essenciais você quer cobrir.`,
      `Toque em ${q(GOALS_TEXT.newGoal)}, dê um nome e informe o valor e, se quiser, o prazo. A cada três meses, se quiser, ${q(GOALS_REVIEW_TEXT.cardTitle)} leva a ${q(GOALS_REVIEW_TEXT.screenTitle)}, com o guardado, o prazo e o plano de cada meta; ${q(GOALS_REVIEW_TEXT.later)} esconde o convite.`,
      `Quando guardar dinheiro, abra a meta e use ${q(GOALS_TEXT.detail.addDeposit)}. O valor guardado só anda com o que você registrar. No celular, o lembrete ${q(ROUTINE_REMINDER_TEXT.kinds.aporte.toggle)} abre ${q(GOAL_REMINDER_TEXT.screenTitle)}, com o atalho do aporte, ${q(INVESTMENT_REMINDER_TEXT.snooze)} e ${q(INVESTMENT_REMINDER_TEXT.pause)}.`,
      `Para usar o dinheiro, use ${q(GOALS_TEXT.detail.addWithdrawal)}. Aportes e resgates não entram em Pago nem em Recebido: o dinheiro continua seu, só mudou de lugar.`,
      `Cada meta mostra uma imagem sugerida pelo nome. Para trocar, abra a meta, toque em "Mais ações" e em ${q(GOAL_IMAGE_TEXT.change)}: escolha outra sugestão ou uma foto sua.`,
      `Quando a meta chegar ao valor, use ${q(GOALS_TEXT.detail.conclude)}. No fim da tela, ${q(SEASONAL_TEXT.title)} traz os temas de Aprender do mês.`,
    ],
    screenName: TAB.metas,
    href: '/metas',
    keywords: ['meta', 'metas', 'guardar', 'poupar', 'economizar', 'reserva', 'imprevistos', 'emergência', 'objetivo', 'aporte', 'resgate', 'imagem', 'foto', 'investimentos ligados', 'lembrete das metas', 'adiar', 'pausar'],
    routes: ['/metas', '/meta/nova', '/meta/ordenar', '/meta/rever', '/meta/lembrete', '/meta/[id]', '/meta/[id]/editar', '/meta/[id]/movimento', '/meta/[id]/imagem', '/reserva'],
    screenshot: '16_metas.png',
  },
  {
    id: 'investimentos',
    group: 'planejar',
    title: 'Investimentos',
    purpose: 'Acompanha o que você já investe, com o valor que aparece no seu extrato: quanto aplicou, quanto vale, quanto rendeu e a comparação com o CDI e o IPCA.',
    where: [TAB.investimentos],
    steps: [
      `Toque em ${q(INVESTMENT_TEXT.newInvestment)}, dê um nome, escolha o tipo e informe quanto você aplicou até hoje e, se souber, quanto vale hoje. Se quiser, diga para que é o dinheiro: uma meta ou a reserva, só como informação.`,
      `Quando colocar ou tirar dinheiro, abra o investimento e use ${q(INVESTMENT_TEXT.detail.addDeposit)} ou ${q(INVESTMENT_TEXT.detail.addWithdrawal)}. O que caiu na sua conta, como dividendos, entra em ${q(INVESTMENT_TEXT.detail.addIncome)}.`,
      `De tempos em tempos, use ${q(INVESTMENT_TEXT.detail.updateValue)} com o valor do extrato: é com ele que o Clarevo calcula quanto rendeu, também mês a mês, em ${q(PORTFOLIO_EVOLUTION_TEXT.title)}. Em ${q(MAIN_VALUE_TEXT.label)}, escolha ${q(MAIN_VALUE_TEXT.option.extrato)} ou ${q(MAIN_VALUE_TEXT.option.liquido)}, o valor menos o IR e o IOF estimados. A escolha fica neste aparelho.`,
      `Em ${q(DETAILS_TEXT.sectionTitle)}, conte qual é o investimento, onde está, como rende, a taxa, o vencimento e quando pode resgatar. Aparecem os próximos vencimentos, a divisão da carteira com o ganho de cada grupo, a garantia do FGC e o imposto estimado. Cada termo leva ao tema de Aprender que o explica.`,
      `Com a taxa preenchida, o investimento mostra o valor pela taxa contratada, e ${q(ESTIMATE_TEXT.use)} registra esse valor só quando você toca. ${q(INVESTMENT_PLAN_TEXT.cardTitle)} mostra o aportado do mês ao lado do que você planejou, e ${q('Resumo para a declaração')} junta os valores em 31/12 e os rendimentos do ano.`,
      `No card ${q(PERFORMANCE_TEXT.title)}, logo abaixo do total, a rentabilidade compara os meses fechados com o CDI e o IPCA do mesmo período, com os dados públicos do Banco Central. Não é recomendação de investimento. Aportes e resgates não entram em Pago nem em Recebido, e os investimentos ficam só no seu Pessoal.`,
    ],
    screenName: TAB.investimentos,
    href: '/investimentos',
    keywords: [
      'investimento',
      'investimentos',
      'investir',
      'carteira',
      'rendimento',
      'rentabilidade',
      'cdi',
      'ipca',
      'aporte',
      'resgate',
      'extrato',
      'valor atual',
      'vencimento',
      'fgc',
      'imposto',
      'declaração',
      'proventos',
      'dividendos',
      'plano de aportes',
      'aporte mensal',
      'preço público',
      'cota do fundo',
      'quantidade de títulos',
      'cnpj do fundo',
      'líquido estimado',
      'rendeu no mês',
    ],
    routes: [
      '/investimentos',
      '/investimento/novo',
      '/investimento/[id]',
      '/investimento/[id]/editar',
      '/investimento/[id]/movimento',
      '/investimento/declaracao',
      '/investimento/lembrete',
      '/investimento/comparar',
      '/investimento/plano',
      '/investimento/desempenho',
    ],
    screenshot: '540_investimentos.png',
  },
  {
    id: 'plano-de-guardar',
    group: 'planejar',
    title: 'Plano de guardar',
    purpose: 'Pergunta se você consegue guardar um valor por mês e monta um plano em etapas com os seus números, sem contar rendimento.',
    where: [TAB.metas, SAVINGS_TEXT.askTitle],
    alsoWhere: [[TAB.resumo, 'Primeiros passos', SAVINGS_TEXT.firstStepTitle]],
    steps: [
      `No topo de Metas, responda ${q(SAVINGS_TEXT.askTitle)} com ${list([SAVINGS_TEXT.yes, SAVINGS_TEXT.notNow, SAVINGS_TEXT.later], 'ou')}.`,
      `Com ${q(SAVINGS_TEXT.yes)}, informe quanto por mês. O plano mostra etapas de 1, 3 e 6 meses de gastos essenciais e o mês previsto de cada uma.`,
      'Se o plano pedir, informe quanto você gasta por mês com o essencial: moradia, mercado, transporte, saúde e educação.',
      `Toque em ${q(SAVINGS_TEXT.useThisPlan)} para criar ou atualizar a sua reserva com o valor por mês.`,
      `Com ${q(SAVINGS_TEXT.notNow)}, você pode começar uma reserva mínima, a partir de R$ 100,00, ou escolher um passo pequeno. Com só ${q(SAVINGS_TEXT.extraStep)}, toque em ${q(EXTRA_SAVINGS_TEXT.saveOnly)} e o Resumo avisa quando entrar dinheiro a mais.`,
      'Só você vê a sua resposta, e a pergunta pode voltar mais tarde, sem cobrança.',
    ],
    screenName: TAB.metas,
    href: '/metas',
    keywords: ['plano de guardar', 'guardar', 'quanto guardar', 'reserva mínima', 'etapas', 'plano', 'poupar', 'economizar', 'valor extra', 'renda extra'],
    routes: ['/guardar', '/guardar/minima'],
    screenshot: '119_plano_de_guardar.png',
  },
  {
    id: 'simulador',
    group: 'planejar',
    title: 'Simulador',
    purpose: 'Faz contas com hipóteses suas: quanto guardar por mês, em quanto tempo ou quanto você pode ter. Nada é gravado.',
    where: [TAB.metas, GOALS_NAV_TEXT.doTheMathTitle, SIMULATE_TEXT.title],
    steps: [
      `Em ${q(SIMULATE_TEXT.modeLabel)}, escolha ${list([SIMULATE_TEXT.modes['quanto-guardar'], SIMULATE_TEXT.modes['em-quanto-tempo'], SIMULATE_TEXT.modes['quanto-ter']], 'ou')}.`,
      'Preencha os campos. A taxa de rendimento é a que você quer testar: o Clarevo não sugere taxas.',
      `Toque em ${q(SIMULATE_TEXT.simulateButton)} e veja o resultado, as hipóteses e a tabela ${q(SIMULATE_TEXT.chart.title)}.`,
      `Em ${q(SIMULATE_TEXT.fields.inflationLabel)}, escolha ${q(SIMULATE_TEXT.fields.inflationChoices.mostrar)} para ver quanto o total vale hoje, ou ${q(SIMULATE_TEXT.fields.inflationChoices.corrigir)} para a meta subir com a inflação e manter o poder de compra.`,
      `Para guardar o resultado, toque em ${q(SIMULATE_TEXT.createGoal)}.`,
      'É uma simulação com as hipóteses que você informou, não uma promessa de rendimento.',
    ],
    screenName: SIMULATE_TEXT.title,
    href: '/simular',
    keywords: ['simular', 'simulador', 'simulação', 'rendimento', 'aporte', 'quanto vou ter', 'plano', 'inflação'],
    routes: ['/simular'],
    screenshot: '131_simular_resultado.png',
  },
  {
    id: 'calculadoras',
    group: 'planejar',
    title: 'Calculadoras',
    purpose: CALC_UI_TEXT.intro,
    where: organizar(ORGANIZE_TEXT.calculators.title),
    alsoWhere: [
      [TAB.metas, GOALS_NAV_TEXT.doTheMathTitle, GOALS_TEXT.calculators],
      [TAB.aprender, CALC_UI_TEXT.learnCardTitle],
    ],
    steps: [
      `Abra ${q(ORGANIZE_TEXT.calculators.title)} e escolha uma, organizadas em ${list(
        CALC_GROUPS.map((g) => g.title),
        'e',
      )}.`,
      'Digite os valores. O resultado aparece enquanto você digita, sem botão de calcular.',
      'As taxas são sempre as que você digita: o Clarevo não traz taxa pronta.',
      `Confira as ${q(CALC_UI_TEXT.hypothesesTitle)}, logo abaixo do resultado.`,
      `Algumas calculadoras oferecem ${q(CALC_UI_TEXT.noteInstallment)} ou ${q(CALC_UI_TEXT.noteFixed)}, para guardar o que você calculou.`,
    ],
    screenName: ORGANIZE_TEXT.calculators.title,
    href: '/calcular',
    keywords: ['calculadora', 'calculadoras', 'calcular', 'cálculo', 'fazer a conta', 'à vista', 'quitar', 'multa', 'dividir contas', 'reserva'],
    routes: ['/calcular', '/calcular/[slug]'],
    lines: CALCULATOR_LINES,
    screenshot: '236_calculadoras_com_antes_de_financiar.png',
  },
  {
    id: 'antes-de-financiar',
    group: 'planejar',
    title: 'Antes de financiar',
    purpose: 'Mostra a parcela, os juros totais e quanto a parcela pesa na renda antes de você comprar a prazo, e compara com juntar antes.',
    where: [...organizar(ORGANIZE_TEXT.calculators.title), calcTitle('antes-de-financiar')],
    steps: [
      `Informe o ${q(ANTES_FIELDS.preco.label)} e a ${q(ANTES_FIELDS.entrada.label)}, se houver.`,
      `Digite o ${q(ANTES_FIELDS.parcelas.label)} e a ${q(ANTES_FIELDS.taxaMes.label)}, que está na proposta do banco ou da loja. Com ${q(ANTES_FIELDS.tipoTaxa.options![1]!.label)}, a conta vira uma simulação de custo equivalente.`,
      `Em ${q(ANTES_FIELDS.primeiraEmUmMes.label)}, escolha Sim ou Não.`,
      `Para ver quanto a parcela pesa, informe ${q(ANTES_FIELDS.renda.label)}. A renda de referência entra automaticamente, e mudar aqui não altera a referência.`,
      `Veja o total pago, os juros e a alternativa ${q(ANTES_TEXT.savingTitle)}. Se for financiar, ${q(ANTES_TEXT.noteInstallment)}, logo abaixo do resultado, leva as parcelas para as contas a pagar.`,
      'É uma estimativa: as condições oficiais são as da proposta, e vale pedir o CET.',
    ],
    screenName: calcTitle('antes-de-financiar'),
    href: '/calcular/antes-de-financiar',
    keywords: ['financiar', 'financiamento', 'financiado', 'poder de compra', 'entrada', 'à vista', 'comprar a prazo', 'parcela', 'prestação'],
    routes: [],
    help: ['antes-de-financiar'],
    screenshot: '231_antes_de_financiar_resultado.png',
  },
  {
    id: 'plano-dividas',
    group: 'planejar',
    title: 'Plano para quitar dívidas',
    purpose: 'Compara duas ordens de pagamento das suas dívidas, lado a lado, para você ver o efeito de cada uma. Nada é gravado.',
    where: [TAB.metas, GOALS_NAV_TEXT.doTheMathTitle, calcTitle('plano-dividas')],
    steps: [
      `A lista já vem com os seus parcelamentos em aberto. Para outras dívidas, toque em ${q(PLANO_TEXT.addDebt)}, de 1 a 10.`,
      `Escolha o tipo: ${q('Parcelada')} ou ${q('Saldo com juros')}.`,
      'Preencha o valor da parcela, as parcelas que faltam e a taxa ao mês, ou o saldo de hoje, a taxa e quanto você paga por mês. As taxas são as do seu contrato.',
      `Em ${q(PLANO_FIELDS.extra.label)}, informe um valor extra, se houver.`,
      `Veja primeiro o que o valor a mais muda, em meses e em juros estimados. Depois, ${q(PLANO_TEXT.scenario.maior_taxa)} e ${q(PLANO_TEXT.scenario.menor_divida)} lado a lado e o plano passo a passo de cada ordem: por qual dívida começar e para onde vai o pagamento de cada dívida que acaba.`,
      'O Clarevo não diz qual ordem escolher e não oferece crédito.',
    ],
    screenName: calcTitle('plano-dividas'),
    href: '/calcular/plano-dividas',
    keywords: ['dívida', 'dívidas', 'quitar', 'quitação', 'bola de neve', 'avalanche', 'sair das dívidas', 'ordem de pagamento', 'rotativo', 'cheque especial'],
    routes: [],
    help: ['plano-dividas'],
    screenshot: '190_plano_dividas_demonstracao.png',
  },

  // ---------------------------------------------------------------------------------------------------------- Aprender e ajuda
  {
    id: 'aprender',
    group: 'aprender-e-ajuda',
    title: 'Aprender',
    purpose: 'Explicações curtas sobre contas, juros e o próprio app, com exemplos fictícios e fontes. Funciona no aparelho, sem registrar o que você lê nem o que busca.',
    where: [TAB.aprender],
    steps: [
      `Em ${q(LEARN_UI_TEXT.startHere)}, leia os três temas para começar.`,
      `Em ${q(SEASONAL_TEXT.title)}, veja os temas do mês: 13º salário e contas do começo do ano no fim do ano, volta às aulas no começo, Imposto de Renda de fevereiro a maio e férias em junho e julho. O card some nos meses sem tema.`,
      `Use ${q(LEARN_UI_TEXT.goTo)} para pular a uma seção: ${list(
        LEARN_SECTIONS.map((s) => s.title),
        'ou',
      )}.`,
      `Busque em ${q(LEARN_UI_TEXT.searchLabel)}. A busca acha temas, telas do app e passos do guia.`,
      `Abra um tema para ver o resumo, o exemplo com ${q(LEARN_UI_TEXT.showCalculation)}, as fontes e, quando houver, a ação em ${q(LEARN_UI_TEXT.inClarevo)}.`,
      'O Clarevo não registra quais temas você abre nem o que busca.',
    ],
    screenName: TAB.aprender,
    href: '/aprender',
    keywords: ['aprender', 'dúvidas', 'tema', 'explicação', 'o que é', 'educação financeira', 'dúvidas frequentes'],
    routes: ['/aprender', '/explicacao/[tema]'],
    screenshot: '320_aprender_como_usar.png',
  },
  {
    id: 'ajuda',
    group: 'aprender-e-ajuda',
    title: 'Guia, ajuda no lugar e tour',
    purpose: 'Reúne o passo a passo de cada função. A ajuda também aparece no próprio lugar, com o botão ?, e num tour curto, quando você quiser.',
    where: [TAB.aprender, GUIDE_TEXT.cardTitle],
    steps: [
      `Em Aprender, toque em ${q(GUIDE_TEXT.cardTitle)}.`,
      `Escolha uma função na lista, organizada em grupos. Cada uma mostra ${list([GUIDE_TEXT.purposeTitle, GUIDE_TEXT.whereTitle, GUIDE_TEXT.stepsTitle], 'e')}.`,
      `Toque em ${q('Abrir')} e o nome da tela para ir direto a ela.`,
      `Em algumas telas, o botão ${q('?')} no cabeçalho abre o ${q(HELP_TEXT.sheetSteps)} daquela tela, com o atalho ${q(HELP_TEXT.seeInGuide)}.`,
      `Para ver o tour com as áreas do app, toque em ${q(GUIDE_TEXT.tourAgain)}, no topo do guia.`,
      'Nada do que você abre ou busca no guia é registrado.',
    ],
    screenName: GUIDE_TEXT.cardTitle,
    href: '/aprender/guia',
    keywords: ['guia', 'como usar', 'tutorial', 'ajuda', 'tour', 'primeiros passos', 'manual', 'passo a passo', 'onde fica', 'interrogação'],
    routes: ['/aprender/guia', '/aprender/guia/[id]'],
    screenshot: '321_guia_lista.png',
  },

  // ---------------------------------------------------------------------------------------------------- Conta e privacidade
  {
    id: 'ocultar-valores',
    group: 'conta-e-privacidade',
    title: 'Ocultar valores e biometria',
    purpose: 'Esconde os valores em reais da tela e pede a biometria ou o bloqueio de tela ao abrir o app, no celular e no navegador. As escolhas valem só para este aparelho.',
    where: [ACCOUNT_SCREEN, PRIVACY_SECTION],
    alsoWhere: STORE_APPS ? [[ACCOUNT_SCREEN, WIDGET_TEXT.section]] : [],
    steps: [
      `Toque no olho, no cabeçalho, para ${q('Ocultar valores')} ou ${q('Mostrar valores')} na hora (no computador, o botão com o texto fica no bloco azul e na barra lateral). Os valores aparecem como R$ ••••.`,
      `Em telas estreitas, o olho não aparece. Em Conta, toque em ${q(PRIVACY_SECTION)} e ligue ${q('Ocultar valores ao abrir')}: os valores ficam ocultos agora e sempre que você abrir o app.`,
      `Ligue ${q('Pedir biometria ao abrir')}: ao abrir o app, o aparelho pede a digital, o rosto ou o bloqueio de tela. ${STORE_APPS ? 'Vale no app para celular e no navegador, no celular e no computador' : 'Vale no navegador, no celular e no computador'}, quando o aparelho tem como confirmar. Sair da conta nunca depende dessa confirmação.`,
      'No navegador, na primeira vez, o aparelho pode oferecer salvar uma chave de acesso para app.clarevo.app.br. Ela só serve para desbloquear o Clarevo neste aparelho e não substitui a senha da conta. Se ela for apagada, saia da conta e entre de novo.',
      `O arquivo de ${q(EXPORT_TEXT.entry)} mostra os valores, mesmo com a ocultação ligada.`,
      ...(STORE_APPS ? [`Em Conta, ${q(WIDGET_TEXT.section)} guarda se o widget mostra valores: ${q(WIDGET_TEXT.showValues)} começa desligado e, desligado, o widget não mostra o nome da próxima conta, só o prazo. O widget existe só no app de celular; a linha aberta diz como pôr na tela inicial.`] : []),
    ],
    screenName: ACCOUNT_SCREEN,
    href: '/conta',
    keywords: ['ocultar', 'esconder', 'valores', 'privacidade', 'biometria', 'digital', 'rosto', 'olho', 'bloqueio de tela'],
    routes: ['/conta'],
    screenshot: '110_resumo_valores_ocultos.png',
  },
  {
    // D-136 ("caminho A"): sem os apps das lojas, o Clarevo no celular é a versão web, que vai para a tela inicial como um app. O card fica
    // em Conta só no navegador do celular, fora do modo instalado; no computador, "Instalar no computador", na barra lateral (D-110).
    id: 'tela-inicial',
    group: 'conta-e-privacidade',
    title: HOME_SCREEN_TEXT.cardTitle,
    purpose: 'No celular, o Clarevo é a versão web, no navegador. Na tela inicial, ele abre pelo ícone, numa janela própria, como um app, com a mesma conta.',
    where: [ACCOUNT_SCREEN, HOME_SCREEN_TEXT.cardTitle],
    steps: [
      `No navegador do celular, abra Conta e, em ${q(DEVICE_SECTION)}, toque em ${q(HOME_SCREEN_TEXT.cardTitle)}.`,
      // Os nomes dos menus são os de HOME_SCREEN_STEPS (a folha e o site); o teste confere.
      `No Android, quando o Chrome oferece, toque em ${q(HOME_SCREEN_TEXT.install)} e confirme. Sem esse botão, toque no menu do Chrome, os três pontos ao lado da barra de endereço, e escolha Instalar app ou Adicionar à tela inicial.`,
      'No iPhone, no Safari, toque em Compartilhar, o quadrado com a seta para cima (se ele não estiver à vista, toque antes nos três pontos), e escolha Adicionar à Tela de Início.',
      `No computador, quando o navegador oferece, use ${q('Instalar no computador')}, na barra lateral.`,
      HOME_SCREEN_TEXT.limits[0],
      'Aberto pela tela inicial, o Clarevo não mostra mais essa linha.',
    ],
    screenName: ACCOUNT_SCREEN,
    href: '/conta',
    keywords: ['tela inicial', 'tela de início', 'ícone', 'atalho', 'instalar', 'instalar app', 'baixar o app', 'app para celular', 'aplicativo', 'iphone', 'android', 'loja de aplicativos', 'versão web'],
    routes: ['/conta'],
    screenshot: '329_conta_privacidade.png',
  },
  {
    id: 'exportar',
    group: 'conta-e-privacidade',
    title: 'Exportar meus dados',
    purpose: 'Leva seus gastos e recebimentos para uma planilha (CSV) ou para um resumo em PDF, montado neste aparelho.',
    where: [ACCOUNT_SCREEN, EXPORT_TEXT.entry],
    steps: [
      `Em Conta, toque em ${q(EXPORT_TEXT.entry)}.`,
      `Escolha o ${q(EXPORT_TEXT.periodLabel)}, como ${list([EXPORT_TEXT.periods.mes, EXPORT_TEXT.periods['12m'], EXPORT_TEXT.periods.tudo], 'ou')}.`,
      `Escolha o ${q(EXPORT_TEXT.formatLabel)}: ${q(EXPORT_TEXT.formats.csv)} ou ${q(EXPORT_TEXT.formats.pdf)}.`,
      `Toque em ${q(EXPORT_TEXT.prepare)}. Com a biometria ligada, o aparelho pede a confirmação antes.`,
      `Em ${q(EXPORT_TEXT.readyTitle)}, baixe ou compartilhe o arquivo. O Clarevo não guarda cópia dele.`,
      'O arquivo tem dados financeiros: guarde e compartilhe só com quem você escolher.',
    ],
    screenName: EXPORT_TEXT.title,
    href: '/conta/exportar',
    keywords: ['exportar', 'exportação', 'planilha', 'excel', 'csv', 'pdf', 'backup', 'baixar', 'baixar meus dados', 'levar meus dados', 'relatório', 'cópia dos dados'],
    routes: ['/conta/exportar'],
    screenshot: '291_exportar_meus_dados.png',
  },
  {
    id: 'telegram',
    group: 'conta-e-privacidade',
    title: 'Anotar pelo Telegram',
    purpose: 'Anota gastos e recebimentos mandando uma mensagem escrita, como mercado 52,30, para o Clarevo no Telegram.',
    where: [ACCOUNT_SCREEN, TELEGRAM_TEXT.cardTitle],
    steps: [
      `Em Conta, toque em ${q(TELEGRAM_TEXT.cardTitle)}.`,
      `Se você ainda não tem o Telegram, toque em ${q(TELEGRAM_DOWNLOAD_TEXT.button)}: ele é gratuito. Crie a sua conta e volte para a mesma tela.`,
      `Se você anota também numa Família, escolha o espaço. Toque em ${q(TELEGRAM_TEXT.generate)}.`,
      `Toque em ${q(TELEGRAM_TEXT.openChat)} e, no Telegram, em Iniciar. O Clarevo responde com o nome da conta que foi ligada; confira se é a sua.`,
      'Mande o que foi e o valor, como mercado 52,30, farmácia 38 ontem ou recebi 1500 salário. Com o espaço Negócio, comece com a palavra negócio para anotar nele, como negócio material 120. A resposta repete o que foi anotado, e o registro aparece no app na hora.',
      'DESFAZER apaga a última anotação feita pelo Telegram nas últimas 24 horas, e DESLIGAR desliga o Telegram do Clarevo. Só mensagens escritas; o texto, o seu nome e o seu usuário no Telegram não ficam guardados.',
    ],
    screenName: TELEGRAM_TEXT.title,
    href: '/conta/telegram',
    keywords: ['telegram', 'mensagem', 'bot', 'anotar por mensagem', 'chat', 'conversa', 'celular', 'baixar o telegram', 'instalar'],
    routes: ['/conta/telegram'],
    screenshot: '614_telegram_demonstracao.png',
  },
  {
    id: 'assinatura',
    group: 'conta-e-privacidade',
    title: 'Assinatura e teste grátis',
    purpose: `Mostra a situação do seu acesso (teste grátis, assinatura, benefício da empresa ou Plano Família) e os planos: Individual por ${planPrice('individual')} ou ${planPeriodPrice('individual', 'anual')} e Família por ${planPrice('familiar')} ou ${planPeriodPrice('familiar', 'anual')}.`,
    where: [ACCOUNT_SCREEN, ACCESS_TEXT.cardTitle],
    steps: [
      `Em Conta, toque em ${q(ACCESS_TEXT.cardTitle)}.`,
      `Em ${q(ACCESS_TEXT.situation)}, veja como está o seu acesso. Toda conta começa com ${TRIAL_DAYS} dias grátis, sem cartão; a tela diz quando o teste termina, e nos últimos ${TRIAL_WARNING_DAYS} dias dele o Resumo mostra um aviso com ${q(ACCESS_TEXT.bannerAction)}.`,
      'Sem assinatura depois do teste, a conta fica só para ver e exportar: os seus dados continuam guardados, você vê tudo, exporta e pode excluir a conta, mas não anota nem muda nada.',
      `Em ${q(ACCESS_TEXT.plansTitle)}, escolha ${q(PLAN_PERIOD_TEXT.option.mensal)} ou ${q(PLAN_PERIOD_TEXT.option.anual)} e compare o Individual e o Família. ${guideHowToPay()}`,
      // A nota do anual sem canal (D-129: o guia aparece na web e no app das lojas): a assinatura renova, e pagar um período de cada vez não.
      PLAN_PERIOD_TEXT.note.neutral,
      'Com o benefício da empresa ou no Plano Família de outra pessoa, nada a pagar: a situação mostra quem cobre o seu acesso.',
    ],
    screenName: ACCESS_TEXT.screenTitle,
    href: '/conta/assinatura',
    keywords: ['assinatura', 'assinar', 'plano', 'preço', 'preco', 'quanto custa', 'mensalidade', 'anual', 'plano anual', 'pagar o clarevo', 'pagar a clarevo', 'teste grátis', 'teste gratis', 'grátis', 'gratis', 'cancelar assinatura', 'só ver e exportar'],
    routes: ['/conta/assinatura'],
    screenshot: '615_assinatura_demonstracao.png',
  },
  {
    id: 'nivel-da-conta',
    group: 'conta-e-privacidade',
    title: 'Nível da conta',
    purpose: `Mostra o nível da sua conta, de ${LEVEL_NAME.bronze} a ${LEVEL_NAME.esmeralda}, pelo quanto do Clarevo você já usa. Não tem a ver com quanto dinheiro você tem. O nível desce um degrau depois de ${LEVEL_IDLE_STEP_DAYS} dias sem anotar nada e volta assim que você voltar a anotar.`,
    where: [ACCOUNT_SCREEN, LEVEL_TEXT.cardTitle],
    steps: [
      `Em Conta, a linha ${q(LEVEL_TEXT.cardTitle)} mostra o seu nível. Toque nela para ver os marcos.`,
      `O nível sobe com os marcos, que são coisas que você já fez alguma vez, como anotar um gasto, criar uma meta ou cadastrar um banco ou carteira. Toda conta começa no ${LEVEL_NAME.bronze}; com ${LEVEL_THRESHOLD.prata} marcos, ${LEVEL_NAME.prata}; com ${LEVEL_THRESHOLD.ouro}, ${LEVEL_NAME.ouro}; com ${LEVEL_THRESHOLD.diamante}, ${LEVEL_NAME.diamante}.`,
      `O ${LEVEL_NAME.esmeralda} pede o ${LEVEL_NAME.diamante} e ${LEVEL_INVESTING_THRESHOLD.esmeralda} dos ${INVESTING_MARK_KEYS.length} marcos de ${q(LEVEL_TEXT.investingTitle)}, como atualizar o valor de um investimento ou criar o plano de aportes. Eles contam pelo uso, nunca pelo valor, e os de investimento só valem no Pessoal.`,
      `Em ${q(LEVEL_TEXT.todoTitle)}, toque num marco para ir à tela dele. Nada ali é obrigatório: use só o que ajudar no seu dia a dia.`,
      `Depois de ${LEVEL_IDLE_STEP_DAYS} dias sem anotar nenhum gasto ou recebimento, o nível mostrado desce um degrau, e mais um a cada ${LEVEL_IDLE_STEP_DAYS} dias, nunca abaixo do ${LEVEL_NAME.bronze}. ${LEVEL_WARNING_DAYS} dias antes, um aviso aparece em Conta e no Resumo, com ${q(LEVEL_TEXT.warningDismiss)}. Os marcos ficam guardados: ao anotar de novo, o nível volta na hora.`,
      'Quando a conta muda de nível, o Resumo mostra um card de comemoração, uma vez por nível em cada aparelho. Em Conta, um selo pequeno no canto das suas iniciais mostra o nível.',
    ],
    screenName: LEVEL_TEXT.screenTitle,
    href: '/conta/nivel',
    keywords: ['nível', 'nivel', 'níveis', 'niveis', 'bronze', 'prata', 'ouro', 'diamante', 'esmeralda', 'marcos', 'medalha', 'conquista', 'nível desceu', 'nivel caiu'],
    routes: ['/conta/nivel'],
    screenshot: '620_nivel_da_conta.png',
  },
  {
    id: 'excluir-conta',
    group: 'conta-e-privacidade',
    title: 'Excluir minha conta',
    purpose: 'Apaga a sua conta e o seu Pessoal de verdade, e não é possível desfazer. O e-mail fica livre para uma conta nova. Na Família, o que você anotou continua como histórico da casa.',
    where: [ACCOUNT_SCREEN, DELETE_TEXT.entry],
    steps: [
      `Em Conta, toque em ${q(DELETE_TEXT.entry)}, a última linha. O toque só abre a tela que explica: nada é apagado nele.`,
      `Leia ${q(DELETE_TEXT.erasedTitle)} e ${q(DELETE_TEXT.keptTitle)}. O Pessoal inteiro é apagado de verdade; na Família, quem é membro ou só vê sai, e o que anotou continua com a autoria ${q(FAMILY_DEPARTED_NAME)}.`,
      `Quem é titular com outras pessoas na Família passa a titularidade ou remove as pessoas antes: toque em ${q(DELETE_TEXT.familyOpen)}. Quem é titular sem mais ninguém tem a Família apagada junto.`,
      `Se quiser guardar uma cópia, toque em ${q(DELETE_TEXT.exportButton)}: depois de excluir, não há como recuperar.`,
      `Digite ${q(DELETE_CONFIRMATION_WORD)} no campo e toque em ${q(DELETE_TEXT.submit)}. Você sai da conta, e a tela de entrada confirma com ${q(DELETE_TEXT.done)} Pronto.`,
      'Se a sua empresa oferece o Clarevo como benefício, a licença termina na hora e a empresa vê só que ela terminou. Na demonstração, nada é apagado.',
    ],
    screenName: DELETE_TEXT.title,
    href: '/conta/excluir',
    keywords: ['excluir', 'excluir conta', 'excluir minha conta', 'apagar conta', 'apagar meus dados', 'excluir meus dados', 'deletar conta', 'encerrar conta', 'cancelar conta', 'lgpd', 'privacidade', 'sair da clarevo', 'sair do clarevo'],
    routes: ['/conta/excluir'],
    screenshot: '460_excluir_conta.png',
  },
  {
    id: 'familia',
    group: 'conta-e-privacidade',
    title: 'Família',
    purpose: 'Reúne até 6 pessoas para ver e anotar as contas da casa em conjunto. O Pessoal de cada pessoa continua só dela.',
    where: [ACCOUNT_SCREEN, FAMILY_TEXT.title],
    steps: [
      `Em Conta, toque em ${q(FAMILY_TEXT.title)} e depois em ${q(FAMILY_TEXT.create)}, dê um nome e confirme. Quem cria é titular. O + do seletor de espaço, no topo das abas, também tem ${q(SPACE_TEXT.familyOption)}.`,
      `Toque em ${q(FAMILY_TEXT.invite)}, escolha ${q('Anota e vê')} ou ${q('Só vê')} e toque em ${q(FAMILY_TEXT.inviteGenerate)}. Envie o link com ${q(FAMILY_TEXT.share)}: ele vale por 7 dias e serve uma vez.`,
      `Quem recebe o link entra ou cria a conta, vê o nome da Família e quem convidou e toca em ${q(INVITE_TEXT.accept)}.`,
      `Com Família, o seletor do topo das abas mostra ${q('Pessoal')} e ${q(FAMILY_TEXT.context)}: cada tela usa o espaço escolhido, e os formulários dizem onde a anotação vai ficar. Nas telas de consulta, a pílula do espaço, no topo da tela, também troca.`,
      `Quem é titular muda o papel de cada pessoa, remove, usa ${q(FAMILY_TEXT.transfer)} ou ${q(FAMILY_TEXT.end)}. Quem não é titular usa ${q(FAMILY_TEXT.leave)}.`,
      'O que alguém anotou continua na Família depois que sai, como "ex-membro" e o primeiro nome. Quem exclui a conta fica como "Pessoa que saiu", sem nome.',
    ],
    screenName: FAMILY_TEXT.title,
    href: '/familia',
    keywords: ['família', 'familia', 'casa', 'convidar', 'convite', 'link de convite', 'pessoas', 'membros', 'titular', 'dividir contas da casa', 'anotar junto', 'compartilhar contas'],
    routes: ['/familia'],
    screenshot: '400_familia_criar.png',
  },
  {
    id: 'negocio',
    group: 'conta-e-privacidade',
    title: BUSINESS_TEXT.accountTitle,
    purpose: 'Para quem tem CNPJ ou trabalha por conta: separa as contas do negócio das pessoais. Você anota o que entrou e o que saiu do negócio e vê quanto sobrou no mês, sem virar contabilidade.',
    where: [ACCOUNT_SCREEN, BUSINESS_TEXT.accountTitle],
    steps: [
      `Em Conta, toque em ${q(BUSINESS_TEXT.accountTitle)}, ou, no Resumo de uma conta nova, em ${q(BUSINESS_TEXT.firstStepsTip)}. O + do seletor, no topo das abas, e a pílula "Salvando em" de um gasto novo também têm ${q(SPACE_TEXT.businessOption)}. Dê o nome do negócio e confirme. O plano inclui um negócio por pessoa.`,
      `O nome do negócio aparece no seletor do topo das abas, ao lado de ${q('Pessoal')}: com ele escolhido, os gastos, recebimentos, contas a pagar, cartões e bancos e carteira são do negócio, com as categorias do negócio. Nas telas de consulta, como Análises, a pílula do espaço, no topo da tela, troca o espaço.`,
      `Em ${q(BUSINESS_TEXT.overviewTitle)}, veja quanto entrou, saiu e sobrou na operação no mês e nos últimos meses, as maiores saídas e, à parte, o que ficou ${q(BUSINESS_TEXT.outsideTitle)} (empréstimo, equipamento, dinheiro trazido do Pessoal). Em ${q(BUSINESS_TEXT.yearTitle)}, o ano por categoria. Em ${q(BUSINESS_TEXT.profileTitle)}, quem escolhe ${q('MEI')} vê também o limite anual.`,
      `O cartão ${q(RECEIVABLE_TEXT.cardTitle)} junta o que o negócio ainda vai receber (fiado, venda que vai cair da maquininha ou outro valor). Quando o dinheiro entrar, toque em ${q(RECEIVABLE_TEXT.receive)}: vira uma entrada comum. Na entrada, ${q(RECORD_MARKS_TEXT.section)} tem ${q(RECORD_MARKS_TEXT.invoiceLabel)} e ${q(RECORD_MARKS_TEXT.payerLabel)}. Com o tipo ${q('MEI')}, ${q(MEI_REMINDER_TEXT.title)} tem dois avisos de data.`,
      `Para levar dinheiro do negócio para casa, use ${q(BUSINESS_TEXT.withdraw)}; para pôr dinheiro do Pessoal no negócio, ${q(BUSINESS_TEXT.contribute)}. O valor sai de um espaço e entra no outro, sem contar duas vezes. Anotou no lugar errado? No detalhe do lançamento, toque em ${q(BUSINESS_TEXT.moveToBusiness)} ou ${q(BUSINESS_TEXT.moveToPersonal)}.`,
      `Metas e investimentos ficam no Pessoal. ${BUSINESS_TEXT.chatNoteOwner}`,
    ],
    screenName: BUSINESS_TEXT.overviewTitle,
    href: '/negocio',
    keywords: [
      'negócio',
      'negocio',
      'cnpj',
      'mei',
      'limite do mei',
      'empresa própria',
      'trabalho por conta',
      'autônomo',
      'loja',
      'vendas',
      'serviços',
      'retirada',
      'pró-labore',
      'separar contas',
      'contas do negócio',
      'dinheiro do pessoal',
      'empréstimo',
      'equipamento',
      'resumo do ano',
      'a receber',
      'fiado',
      'quem me deve',
      'quem pagou',
      'lembretes do mei',
    ],
    routes: [
      '/negocio',
      '/negocio/novo',
      '/negocio/retirada',
      '/negocio/trazer',
      '/negocio/ano',
      '/negocio/nome',
      '/registro/[id]/mover',
      '/negocio/a-receber',
      '/negocio/a-receber/novo',
      '/negocio/a-receber/[id]',
      '/negocio/a-receber/[id]/editar',
      '/negocio/a-receber/[id]/receber',
    ],
    screenshot: '730_negocio_como_esta.png',
  },
  {
    id: 'painel-da-empresa',
    group: 'conta-e-privacidade',
    title: 'Painel da empresa',
    purpose: 'Para quem administra o benefício de uma empresa: convida pessoas por link, acompanha as vagas e as licenças e baixa o relatório de adesão. Só na web, e a empresa nunca vê os registros de ninguém, nem quem usa o app.',
    where: [ACCOUNT_SCREEN, COMPANY_TEXT.accountTitle],
    steps: [
      `Na web, em Conta, toque em ${q(COMPANY_TEXT.accountTitle)}. A linha só aparece para quem administra uma empresa.`,
      `Em ${q(COMPANY_TEXT.contractTitle)}, confira o plano, as vagas e o fim. Cada convite pendente e cada licença ativa ocupa uma vaga.`,
      `Em ${q(COMPANY_TEXT.inviteTitle)}, cole os e-mails, um por linha ou separados por vírgula, confira a lista e confirme. Cada pessoa recebe um link de uso único.`,
      `Em ${q(COMPANY_TEXT.linksTitle)}, use ${q(COMPANY_TEXT.copyAll)} ou ${q(COMPANY_TEXT.download)} e envie cada link pelo canal interno da empresa. O Clarevo não envia e-mail, e os links aparecem só nessa hora.`,
      `Em ${q(COMPANY_TEXT.licensesTitle)}, filtre pela situação e use ${list([COMPANY_TEXT.renew, COMPANY_TEXT.cancelInvite, COMPANY_TEXT.end], 'ou')}. Quem tem a licença encerrada mantém conta, histórico e Família, com 30 dias de acesso pleno.`,
      `Em ${q(COMPANY_TEXT.usageTitle)}, veja só a contagem de vagas, convites e licenças: o painel não mostra quem entrou no app. Em ${q(COMPANY_REPORT_TEXT.cardTitle)}, baixe a planilha ou o PDF para levar ao RH, com a lista de licenças só se você marcar. Em ${q(COMPANY_TEXT.promoTitle)}, copie textos prontos.`,
    ],
    screenName: COMPANY_TEXT.title,
    href: '/empresa',
    keywords: ['empresa', 'rh', 'recursos humanos', 'benefício', 'beneficio', 'licença', 'licenças', 'convidar pessoas', 'vagas', 'contrato', 'painel', 'uso do app', 'textos para divulgar', 'relatório', 'relatorio', 'relatório de adesão', 'adesão', 'adesao'],
    routes: ['/empresa'],
    screenshot: '421_empresa_painel.png',
  },
  {
    id: 'beneficio-da-empresa',
    group: 'conta-e-privacidade',
    title: 'Benefício pela empresa',
    purpose: 'Mostra se a sua empresa oferece o Clarevo como benefício e deixa aceitar o convite por link. A empresa administra só o seu acesso ao plano, nunca os seus registros.',
    where: [ACCOUNT_SCREEN, BENEFIT_TEXT.accountTitle],
    steps: [
      `Abra o link de convite que o RH enviou. Se ainda não entrou na conta, toque em ${q(BENEFIT_TEXT.enter)} ou ${q(BENEFIT_TEXT.createAccount)} com o e-mail do convite; depois você volta ao convite.`,
      `Confira o nome da empresa e o plano e toque em ${q(BENEFIT_TEXT.accept)}. O link serve uma vez e só com o e-mail do convite.`,
      `Sem o link aberto, em Conta, toque em ${q(BENEFIT_TEXT.accountTitle)}, cole o link em ${q(BENEFIT_TEXT.haveInvite)} e toque em ${q(BENEFIT_TEXT.pasteSubmit)}. Antes de ter conta, a tela de entrada tem o mesmo ${q(ENTRY_INVITE_TEXT.open)}.`,
      `Depois de aceitar, a linha aberta mostra a empresa, o plano e desde quando vale. Na linha ${q(ACCESS_TEXT.cardTitle)}, a situação aparece como ${q(BENEFIT_TEXT.planCardSituation)}, sem nada a pagar.`,
      'Se a licença for encerrada, você fica com a conta, o histórico e a Família. O acesso pleno continua por 30 dias, e a linha aberta diz até quando.',
      `Para saber o que a empresa vê, toque em ${q('Quem vê estes dados?')}. Ela não vê seus registros, contas, metas, cartões nem a sua Família.`,
    ],
    screenName: ACCOUNT_SCREEN,
    href: '/conta',
    keywords: ['benefício', 'beneficio', 'empresa', 'convite da empresa', 'link do rh', 'licença', 'plano da empresa', 'aceitar convite', 'tenho um convite'],
    routes: ['/beneficio/[codigo]'],
    screenshot: '433_conta_beneficio_ativo.png',
  },
  {
    id: 'quem-ve',
    group: 'conta-e-privacidade',
    title: 'Quem vê estes dados',
    purpose: 'Mostra quem tem acesso aos registros: em Pessoal, só você, entre as pessoas do app; na Família, as pessoas e o papel de cada uma. A empresa que oferece o plano não vê seus registros.',
    where: [TAB.resumo, 'Quem vê estes dados?'],
    steps: [
      `No fim do Resumo, de Contas a pagar e de outras telas, toque em ${q('Quem vê estes dados?')}.`,
      'Veja o nome e a permissão de cada pessoa com acesso. Em Pessoal, só você vê, anota, edita e exclui, entre as pessoas do app. Na Família, aparecem as pessoas e o papel de cada uma.',
      // A frase da equipe é a da tela (`LEGAL_TEXT.whoSees.team`, Política de Privacidade da Versão 2, seção 7, D-138), sem mudar uma
      // palavra: a primeira frase fecha este passo e a segunda (as quatro situações e o mínimo necessário) é o passo seguinte.
      `A empresa que oferece o Clarevo como benefício administra só o seu acesso ao plano, não os seus registros. Gastos fixos, renda de referência, metas, simulações e a revisão dos últimos meses também ficam só no seu Pessoal, sem nenhuma outra pessoa do app ver. ${TEAM_SENTENCES[0]}`,
      ...TEAM_SENTENCES.slice(1),
      'Mais abaixo, a explicação da exclusão da conta: o Pessoal é apagado de verdade, e o que foi anotado na Família continua como "Pessoa que saiu".',
      `Para uma resposta mais completa, toque em ${q('A empresa vê meus gastos?')}.`,
    ],
    screenName: 'Quem vê estes dados?',
    href: '/quem-ve',
    keywords: ['quem vê', 'privacidade', 'permissões', 'meus dados', 'compartilhar', 'acesso', 'família', 'empresa'],
    routes: ['/quem-ve'],
    screenshot: '330_quem_ve.png',
  },
];

const BY_ID = new Map(GUIDE_ENTRIES.map((e) => [e.id, e]));

/** Entrada pelo id, ou undefined quando não existe (endereço antigo ou digitado). */
export function guideEntry(id: string): GuideEntry | undefined {
  return BY_ID.get(id);
}

/** As entradas de um grupo, na ordem do catálogo. */
export function guideEntriesOf(group: GuideGroupId): GuideEntry[] {
  return GUIDE_ENTRIES.filter((e) => e.group === group);
}

/** Os grupos com as suas entradas, na ordem da tela; grupo sem entrada não aparece. */
export function guideByGroup(): { group: GuideGroup; entries: GuideEntry[] }[] {
  return GUIDE_GROUPS.map((group) => ({ group, entries: guideEntriesOf(group.id) })).filter((g) => g.entries.length > 0);
}

/** A entrada que o botão "?" de uma tela abre. */
export function guideHelpEntry(screen: HelpScreen): GuideEntry {
  const entry = GUIDE_ENTRIES.find((e) => e.help?.includes(screen));
  if (!entry) throw new Error(`Sem entrada de guia para o "?" de ${screen}`);
  return entry;
}

/** O caminho "Movimentos › Organizar › Cartões", como mostrado em "Onde fica". */
export function guideWhere(path: readonly string[]): string {
  return path.join(GUIDE_TEXT.pathSeparator);
}

/** Endereço da entrada no guia (/aprender/guia/[id]). */
export function guideEntryHref(id: string): string {
  return `/aprender/guia/${id}`;
}

/** A primeira frase de "Para que serve": a legenda da entrada na lista do guia e na busca. */
export function guideSummary(entry: Pick<GuideEntry, 'purpose'>): string {
  return entry.purpose.split(/(?<=[.!?])\s+/)[0] ?? entry.purpose;
}
