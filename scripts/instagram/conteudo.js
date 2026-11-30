'use strict';
/**
 * Texto e dados das peças do primeiro mês do Instagram (D-069), só dados: nenhum navegador, nenhum arquivo. O gerador
 * (`scripts/gerar-instagram.js`) desenha com isto; o teste `packages/core/test/instagram.test.ts` confere a redação, os limites do perfil e
 * os números.
 *
 * Fontes: Playbook de Redes Sociais v2.2 (24/10/2026) e Manual Operacional v2.2 (os textos das peças), com o ajuste mínimo da ficha de
 * afirmações (`docs/24_REDES_SOCIAIS.md`, seção 1) para o texto bater com o app de hoje. Onde o texto do Playbook mudou, a mudança está
 * registrada em `ajustes` da peça. Marca no masculino ("o Clarevo", D-134), sem travessão, sem nome de pessoa real, sem promessa.
 *
 * Marcação nos títulos: `*palavra*` vira destaque (lima sobre azul, azul sobre fundo claro).
 */
const { R, reais, EXEMPLOS } = require('./calculos');

// ---------------------------------------------------------------------------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------------------------------------------------------------------------
const PERFIL = {
  /** Playbook v2.2: "Clarevo | Bem-estar financeiro" (conferir o limite disponível na conta). */
  nome: 'Clarevo | Bem-estar financeiro',
  /**
   * A bio do Playbook v2.2, com "Conheça o Clarevo" (D-130, 27/11/2026). A versão "Acompanhe as informações de acesso" era do tempo em que o
   * site falava em fase de testes, o que a D-128 tirou. Antes da abertura, o convite é só para conhecer.
   */
  bio: ['Cuidar da vida financeira faz parte de cuidar de você.', 'App para organizar seu mês.', 'Conheça o Clarevo ↓'],
  link: 'clarevo.app.br/comece.html',
  linkCompleto: 'https://clarevo.app.br/comece.html',
  /** Decidido por Enzo em 27/11/2026 (D-130). Conferir na criação da conta se o identificador está livre. */
  identificador: '@clarevo',
  categoria: 'Bem-estar financeiro',
};

/** Os seis destaques (Playbook: cinco, e "Para empresas" quando a apresentação e o canal comercial estiverem conferidos). */
const DESTAQUES = [
  { id: 'comece-aqui', nome: 'Comece aqui', icone: 'bandeira', conteudo: 'Orientações de entrada: o que é o Clarevo e como conhecer o app (P03 e Stories de apoio).' },
  { id: 'na-pratica', nome: 'Na prática', icone: 'tela', conteudo: 'Tarefas demonstradas na versão atual (P02, P05, P08 e P11).' },
  { id: 'duvidas', nome: 'Dúvidas', icone: 'pergunta', conteudo: 'Respostas às dúvidas externas recorrentes e às caixas de perguntas dos Stories.' },
  { id: 'quem-faz', nome: 'Quem faz', icone: 'pessoas', conteudo: 'Quem está por trás do Clarevo, só com pessoas reais, funções confirmadas e autorização (P06 e P09).' },
  { id: 'ajuda', nome: 'Ajuda', icone: 'boia', conteudo: 'Orientação de acesso e de uso (P12) e o canal de ajuda confirmado. Nunca pedir senha nem dados bancários.' },
  { id: 'para-empresas', nome: 'Para empresas', icone: 'predio', conteudo: 'A proposta para empresas (B01). Só entra com a apresentação e o canal comercial conferidos.', depois: true },
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Cenas de foto real (nunca foto gerada, de banco baixado ou inventada: o quadro só indica a cena)
// ---------------------------------------------------------------------------------------------------------------------------------
const CENAS = {
  p01Capa: 'mãos organizando contas e o celular sobre a mesa da cozinha, luz natural da manhã',
  p01Final: 'uma rotina de casa, de trabalho ou de compras, com pessoas de idades e famílias diversas, de costas ou de lado se preferirem',
  f01Capa: 'objetos da rotina sobre a mesa: celular, caderno, calendário de parede e contas',
  f02Capa: 'mesa de casa com contas e xícaras e duas ou mais pessoas conversando, com autorização de imagem',
};

const PESSOA = '[Gravação com integrante real]';

/**
 * Nomes de tela e de função do app que as artes e as legendas citam (ficha de afirmações, `docs/24`). O teste confere que cada um existe
 * como texto em `apps/app/src` ou `packages/core/src`: se o app mudar o nome, a peça precisa mudar junto.
 */
const TERMOS_DO_APP = [
  'Orçamento por categoria',
  'Definir orçamento',
  'Valor por mês',
  'Orçado',
  'Usado',
  'Faltam',
  'Anotar gasto',
  'Gasto salvo',
  'Pagamentos do mês',
  'Diferença do mês',
  'Ainda a pagar neste mês',
  'Contas a pagar',
  'Seu mês em 30 segundos',
  'Nova meta',
  'Parcelado ou à vista',
  'Aprender',
  'O Clarevo não guarda nem movimenta dinheiro',
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Peças
// ---------------------------------------------------------------------------------------------------------------------------------
const ex = EXEMPLOS;
const rs = (centavos) => reais(centavos);
const rsc = (centavos) => reais(centavos, { centavos: true });

const ANTES_DA_ABERTURA = 'Antes da abertura (D-130): o convite é só para conhecer. Chamada para cadastro, lista de espera e data ficam de fora; "grátis" só na frase do site.';

/** Gravações reais que cada Reel usa (arquivos de `scripts/gravar-redes.js`, na pasta `--redes`). */
// O recorte (`recorte`, em pixels do quadro da gravação) termina sempre entre dois blocos da tela, nunca no meio de uma linha de texto:
// P02 depois do cartão de Lazer, P05 depois de "Meses anteriores ao escolhido não mudam.", P08 depois do aviso "Meta criada." e P11 depois da linha "Saiu de".
const GRAVACOES = {
  p02: { base: 'p02-orcamento-orcado-e-usado', quadroDaCapa: 'p02-orcamento-orcado-e-usado-conferencia-2.png', recorte: { x: 40, y: 325, w: 1000, h: 950 } },
  p05: { base: 'p05-orcamento-comecar-uma-categoria', quadroDaCapa: 'p05-orcamento-comecar-uma-categoria-conferencia-2.png', recorte: { x: 40, y: 290, w: 1000, h: 960 } },
  p08: { base: 'p08-meta-criar-e-ver-o-progresso', quadroDaCapa: 'p08-meta-criar-e-ver-o-progresso-capa.png', recorte: { x: 40, y: 215, w: 1000, h: 945 } },
  p11: { base: 'p11-primeiro-gasto-anotar', quadroDaCapa: 'p11-primeiro-gasto-anotar-conferencia-3.png', recorte: { x: 40, y: 240, w: 1000, h: 960 } },
  reels: { base: 'reels-compra-de-mercado-e-orcamento', quadroDaCapa: 'reels-compra-de-mercado-e-orcamento-capa.png', recorte: { x: 40, y: 300, w: 1000, h: 950 } },
  camera: { base: 'camera-nota-comprovante-e-boleto', quadroDaCapa: 'camera-nota-comprovante-e-boleto-capa.png', recorte: { x: 40, y: 200, w: 1000, h: 950 } },
};

const PECAS = [
  // =============================================================================================================================
  {
    id: 'P01',
    pasta: 'D05-P01-o-que-e-a-clarevo',
    dia: 5,
    nome: 'O que é o Clarevo',
    formato: 'carrossel',
    fixado: 1,
    objetivo: 'Compreensão do produto: apresentar o Clarevo pelo bem-estar financeiro e explicar o apoio concreto do app.',
    acao: 'Ver o fixado Clarevo na prática (P02).',
    familia: 'Editorial e demonstração real',
    paginas: [
      { modelo: 'capaAzul', titulo: 'Cuidar da vida financeira faz parte de *cuidar de você*.', sub: 'Prazer, a gente é o Clarevo.' },
      { modelo: 'contasComprasPlanos', linhas: [['Boleto', 'para lembrar.'], ['Compra', 'para decidir.'], ['Plano', 'para tirar do papel.']], corpo: 'O dinheiro está no meio de tudo, né?' },
      { modelo: 'azulTexto', titulo: 'O Clarevo é um app para ver *o mês inteiro* em um lugar só.', corpo: 'O que entrou, o que saiu e o que ainda vence.' },
      {
        modelo: 'tela',
        titulo: 'Dá para começar pequeno: quanto do orçamento de Mercado já foi usado este mês?',
        captura: { arquivo: 'capturas/orcamento-2-mercado-e-lazer.png', recorte: { x: 40, y: 215, w: 1000, h: 830 } },
        chip: 'Exemplo fictício · demonstração',
      },
      { modelo: 'texto', titulo: 'Por aqui, a conversa é sobre *dinheiro na vida real*.', corpo: 'Sem culpa, sem julgamento e sem fórmula mágica.' },
      { modelo: 'final', titulo: 'Quer ver o Clarevo *funcionando*?', corpo: 'O vídeo está fixado aqui no perfil: Clarevo na prática.' },
    ],
    legenda:
      'Dinheiro não é só conta para pagar: é rotina, é escolha, é plano. O Clarevo é um app para organizar o mês do seu jeito. E aqui no perfil a gente conversa sobre dinheiro na vida real, sem julgamento. Quer ver o app funcionando? O vídeo Clarevo na prática está fixado no perfil.',
    alt: [
      'Capa do carrossel, fundo azul, com o texto "Cuidar da vida financeira faz parte de cuidar de você. Prazer, a gente é o Clarevo."',
      'Fundo claro com o texto "Boleto para lembrar. Compra para decidir. Plano para tirar do papel. O dinheiro está no meio de tudo, né?"',
      'Fundo azul com o texto "O Clarevo é um app para ver o mês inteiro em um lugar só. O que entrou, o que saiu e o que ainda vence."',
      'Tela da demonstração do app, com dados fictícios, em Orçamento por categoria: Mercado com R$ 1.400,00 usados de R$ 1.800,00, faltam R$ 400,00, e Lazer com R$ 400,00 usados de R$ 300,00, R$ 100,00 acima. Texto: "Dá para começar pequeno: quanto do orçamento de Mercado já foi usado este mês?"',
      'Fundo claro com o texto "Por aqui, a conversa é sobre dinheiro na vida real. Sem culpa, sem julgamento e sem fórmula mágica."',
      'Fundo azul com o texto "Quer ver o Clarevo funcionando? O vídeo está fixado aqui no perfil: Clarevo na prática."',
    ],
    ajustes: [
      'Página 4: "o que você planejou com o que já registrou" virou "o que você orçou com o que usou no mês, categoria por categoria", que são os nomes da tela (Orçado e Usado) e a regra de competência do app.',
      'Texto reescrito em 27/11/2026, em tom mais solto, depois do retorno da Elis: as frases do Playbook soavam robóticas e a página 6 ("Conheça uma tarefa do aplicativo no fixado Clarevo na prática") não foi entendida. A mensagem central da capa não mudou. A arte final é montada e editada pela Elis no Canva.',
      'Capa e página 5 só com texto, sem foto (decisão do Enzo de 27/11/2026): o Playbook pede foto real cotidiana na capa. Se a equipe quiser foto depois, ela entra no Canva, com autorização de imagem.',
    ],
    depende: [
      'Conferência do produto na versão que for ao ar: Orçamento por categoria mostra Orçado, Usado e Faltam (responsável pelo produto, a designar).',
      'A P02 precisa estar pronta e fixada antes, porque a página 6 manda para ela.',
      'Montar no Canva com camadas editáveis e publicar (registrar URL, horário e janela de leitura).',
    ],
    conferencia: [
      { afirmacao: 'Cuidar da vida financeira faz parte de cuidar de você.', situacao: 'Sem afirmação sobre o app', nota: 'Mensagem central da marca (D-068); não promete resultado nem efeito sobre saúde.' },
      { afirmacao: 'Boleto para lembrar. Compra para decidir. Plano para tirar do papel.', situacao: 'Confirmado como descrição de situação', nota: 'Contas a pagar, calculadoras e simulador, Metas. Os lembretes no aparelho só existem no app de celular, não na web: se disser que o app "lembra", mostrar o celular.' },
      { afirmacao: 'Um app para ver o mês inteiro em um lugar só: o que entrou, o que saiu e o que ainda vence.', situacao: 'Confirmado', nota: 'Frase da capa do site ("Veja o que entrou, o que saiu e o que ainda vence") e o Resumo do app (Recebido, Pago e Ainda a pagar). Nenhuma tela promete efeito sobre saúde.' },
      { afirmacao: 'Quanto do orçamento de Mercado já foi usado este mês.', situacao: 'Ajustado ao app', nota: 'Orçamento por categoria (D-041) mostra Orçado, Usado e Faltam ou acima; o usado é por competência (compra no cartão conta no mês da compra).' },
      { afirmacao: 'Por aqui, a conversa é sobre dinheiro na vida real, sem culpa, sem julgamento e sem fórmula mágica.', situacao: 'Sem afirmação sobre o app', nota: '"Por aqui" é o perfil. Fala do tom do conteúdo; não promete resultado.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P02',
    pasta: 'D06-P02-reel-clarevo-na-pratica',
    dia: 6,
    nome: 'Clarevo na prática',
    formato: 'reel',
    fixado: 2,
    objetivo: 'Mostrar uma tarefa real: a comparação entre o orçado e o usado, em Orçamento por categoria.',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Demonstração real',
    gravacao: 'p02',
    capa: { titulo: 'Clarevo na prática', sub: 'Orçado e usado no mesmo exemplo', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Você sabe a diferença entre o que planejou e o que gastou?', fala: 'Você sabe a diferença entre o que planejou e o que gastou?' },
      { em: 4.7, tela: 'No exemplo fictício, Mercado: R$ 1.800,00 por mês', fala: 'Neste exemplo fictício, o orçamento de Mercado é de R$ 1.800,00 por mês.' },
      { em: 9.4, tela: 'Usado: R$ 1.400,00 (77,8%). Faltam R$ 400,00', fala: 'Foram usados R$ 1.400,00, ou 77,8%. Faltam R$ 400,00.' },
      { em: 13.0, tela: 'Lazer: R$ 400,00 de R$ 300,00, R$ 100,00 acima', fala: 'Em Lazer, o usado passou: R$ 400,00 de R$ 300,00, R$ 100,00 acima.' },
      { em: 17.4, tela: 'A diferença do orçamento não é saldo nem autorização para gastar', fala: 'Leia a diferença do orçamento junto com as despesas que ainda virão. Ela não é saldo nem autorização para gastar.' },
      { em: 24.1, tela: 'Orçamento por categoria. Conheça o Clarevo pelo link da bio', fala: 'O Clarevo mostra essa comparação em Orçamento por categoria. Conheça o Clarevo pelo link da bio.' },
    ],
    legenda:
      'Planejar e acompanhar são etapas diferentes. No exemplo do vídeo, o orçamento de Mercado é de R$ 1.800,00 por mês e foram usados R$ 1.400,00: faltam R$ 400,00. Em Lazer, o usado passou: R$ 400,00 de R$ 300,00, ou seja, R$ 100,00 acima. Antes de decidir sobre qualquer valor, confira compromissos que ainda não aconteceram.\n\nOs números são fictícios, usados para demonstrar a tarefa. Conheça o Clarevo pelo link da bio.',
    alt: 'Gravação da tela de Orçamento por categoria da demonstração do Clarevo, com dados fictícios: Mercado com R$ 1.400,00 usados de R$ 1.800,00 (faltam R$ 400,00) e Lazer com R$ 400,00 usados de R$ 300,00 (R$ 100,00 acima). Legendas na tela repetem a narração.',
    altCapa: 'Capa do Reel "Clarevo na prática, orçado e usado no mesmo exemplo", com um trecho da tela de Orçamento por categoria (Mercado e Lazer, dados fictícios).',
    ajustes: [
      'Os números são os da tela de demonstração (Mercado e Lazer), no lugar de R$ 600, R$ 450 e R$ 150 do Playbook, que o app não mostra.',
      'A tela diz "orçado", "usado", "faltam" e "acima", e não "planejado", "registrado" e "diferença"; a capa troca "Planejado e gasto" por "Orçado e usado".',
      'A narração acrescenta "nem saldo": o app nunca chama o que falta de saldo.',
      'O texto na tela do trecho de 17 a 24 s leva o sujeito ("A diferença do orçamento não é saldo nem autorização para gastar"), para a frase não ficar solta sobre os valores de Mercado e Lazer.',
      'O fim convida a conhecer o Clarevo pelo link da bio, e não a usar nem a criar conta: antes da abertura, o convite é só para conhecer (D-130).',
    ],
    depende: [
      'Conferir a prévia no Instagram: o cabeçalho do app (com a etiqueta "Demonstração") fica nos primeiros 230 px; se o topo for coberto, repetir "Exemplo fictício" dentro da área livre.',
      'Edição final no Edits (legendas revisadas, pergunta na tela, trilha só com direitos de uso) e capa no Canva.',
      'Refazer a gravação na versão que for ao ar (responsável pelo produto, a designar).',
      'Link da bio conferido no navegador do Instagram, porque o fim do vídeo manda para ele.',
    ],
    conferencia: [
      { afirmacao: 'Mercado: R$ 1.400,00 usados de R$ 1.800,00, 77,8%, faltam R$ 400,00. Lazer: R$ 400,00 de R$ 300,00, R$ 100,00 acima.', situacao: 'Confirmado', nota: 'Tela da demonstração de outubro de 2026 (gravação P02).' },
      { afirmacao: 'Essa diferença precisa ser lida junto com despesas que ainda virão; não é saldo nem autorização para gastar.', situacao: 'Confirmado', nota: 'O orçamento mede o usado no mês, não o dinheiro disponível; o app nunca chama o que falta de "saldo".' },
      { afirmacao: 'O Clarevo mostra essa comparação em Orçamento por categoria.', situacao: 'Confirmado', nota: 'Movimentos, Organizar, Orçamento por categoria.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P03',
    pasta: 'D07-P03-como-conhecer-a-clarevo',
    dia: 7,
    nome: 'Como conhecer o Clarevo',
    formato: 'carrossel',
    fixado: 3,
    objetivo: 'Dizer o que é o Clarevo e levar ao link da bio, onde o site mostra o app tela por tela. Antes da abertura, o convite é só para conhecer (D-130).',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Editorial educativa e demonstração real',
    paginas: [
      { modelo: 'capaAzul', titulo: 'Quer conhecer o Clarevo *por dentro*?' },
      { modelo: 'texto', titulo: 'É um app para organizar *as contas, os cartões e os gastos* do mês.', corpo: 'Tudo em um lugar só.' },
      { modelo: 'texto', titulo: 'No link da bio, dá para ver o app *tela por tela*.', corpo: 'As telas e os vídeos usam dados fictícios.' },
      {
        modelo: 'tela',
        titulo: 'Este é o Resumo: o que entrou e o que saiu no mês.',
        captura: { arquivo: 'capturas/resumo-diferenca-do-mes.png', recorte: { x: 0, y: 0, w: 1080, h: 900 } },
        chip: 'Dados fictícios · demonstração',
      },
      { modelo: 'final', titulo: 'Dá uma olhada: o *link está na bio*.', corpo: 'Assinatura em breve, com 14 dias grátis, sem cartão.' },
    ],
    legenda:
      'O Clarevo é um app para organizar as contas, os cartões e os gastos do mês. O site mostra o que o app faz, tela por tela, com dados fictícios. Assinatura em breve, com 14 dias grátis, sem cartão. Conheça o Clarevo pelo link da bio.',
    alt: [
      'Capa do carrossel fixado, fundo azul: "Quer conhecer o Clarevo por dentro?"',
      'Fundo claro com o texto "É um app para organizar as contas, os cartões e os gastos do mês. Tudo em um lugar só."',
      'Fundo claro com o texto "No link da bio, dá para ver o app tela por tela. As telas e os vídeos usam dados fictícios."',
      'Tela Resumo da demonstração do Clarevo, com dados fictícios: Diferença do mês R$ 2.100,00, recebido menos pago até 07/10, "não é saldo", Recebido R$ 6.000,00 e Pago R$ 3.900,00. Texto: "Este é o Resumo: o que entrou e o que saiu no mês."',
      'Fundo azul com o texto "Dá uma olhada: o link está na bio. Assinatura em breve, com 14 dias grátis, sem cartão."',
    ],
    ajustes: [
      'Tom mais solto nas páginas, depois do retorno da Elis de 27/11/2026; a legenda mantém "Conheça o Clarevo pelo link da bio.".',
      'Reescrita em 27/11/2026 (D-130): a versão anterior era a "com acesso em preparação" do Playbook e dizia "fase de testes" e "abre no piloto", que o site deixou de dizer (D-128).',
      'As páginas dizem o mesmo que a página Comece aqui do site, em tom mais solto (o app organiza as contas, os cartões e os gastos do mês; o site mostra o app tela por tela). A frase da assinatura vem com as palavras do site: "Assinatura em breve, com 14 dias grátis, sem cartão.". Sem preço: os planos têm peça própria.',
      'Na abertura, uma fixada nova ("O acesso abriu", a criar) entra no lugar desta, e o destaque Comece aqui é refeito.',
    ],
    depende: [
      'Confirmar que o link da bio funciona no navegador do Instagram e no celular, e que a página Comece aqui continua com as mesmas frases.',
      'Se o texto do site sobre a assinatura mudar, refazer a página 5 e a legenda no mesmo dia.',
    ],
    conferencia: [
      { afirmacao: 'O Clarevo é um app para organizar as contas, os cartões e os gastos do mês.', situacao: 'Confirmado', nota: 'Primeira frase da página Comece aqui do site (main de 27/11/2026, D-128).' },
      { afirmacao: 'Tudo em um lugar só.', situacao: 'Confirmado', nota: 'O Resumo junta recebido, pago e o que ainda vence no mês; as contas, os cartões e os gastos ficam no mesmo app.' },
      { afirmacao: 'No link da bio, dá para ver o app tela por tela. As telas e os vídeos usam dados fictícios.', situacao: 'Confirmado', nota: 'comece.html tem "Conheça o app", que leva à página O app, com as telas e os vídeos da demonstração ("As telas e os vídeos usam dados fictícios."). Conferido no repositório; conferir no site publicado antes de publicar.' },
      { afirmacao: 'Este é o Resumo: o que entrou e o que saiu no mês.', situacao: 'Confirmado', nota: 'Captura do Resumo da demonstração: Diferença do mês, Recebido e Pago.' },
      { afirmacao: 'Dá uma olhada: o link está na bio.', situacao: 'Confirmado', nota: 'O link da bio leva ao site (PERFIL.link); a frase "Conheça o Clarevo pelo link da bio." fica na legenda.' },
      { afirmacao: 'Assinatura em breve, com 14 dias grátis, sem cartão.', situacao: 'Confirmado', nota: 'Frase da capa do site e de Comece aqui (D-128); preço e 14 dias liberados por Enzo. Sempre com essas palavras.' },
      { afirmacao: 'Sem cadastro, lista de espera, data de abertura, preço nem plataforma; "grátis" só na frase do site.', situacao: ANTES_DA_ABERTURA, nota: 'Playbook: "não simular cadastro, lista de espera ou data de liberação que ainda não exista".' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P04',
    pasta: 'D09-P04-saldo-e-compromissos-do-mes',
    dia: 9,
    nome: 'Saldo e compromissos do mês',
    formato: 'carrossel',
    objetivo: 'Entender a diferença entre o dinheiro na conta e os compromissos do mês.',
    acao: 'Salvar a sequência de conferência.',
    familia: 'Editorial educativa',
    paginas: [
      { modelo: 'capaClara', titulo: 'O dinheiro na conta já tem *destino*?' },
      {
        modelo: 'passos',
        passos: [
          { n: 1, texto: 'Comece pelo saldo de hoje.' },
          { n: 2, texto: 'Em seguida, liste as despesas que ainda vão vencer.' },
        ],
        nota: 'O saldo é o valor que você vê no seu banco.',
      },
      {
        modelo: 'barras',
        titulo: 'Exemplo fictício: R$ 900 na conta e R$ 650 em despesas ainda previstas.',
        itens: [
          { rotulo: 'Na conta', valor: ex.conta.naConta },
          { rotulo: 'Despesas ainda previstas', valor: ex.conta.previstas },
        ],
      },
      {
        modelo: 'conta',
        titulo: 'A diferença do exemplo ainda depende de despesas variáveis e imprevistos.',
        corpo: 'Confira o restante do mês antes de decidir.',
        equacao: [rs(ex.conta.naConta), '−', rs(ex.conta.previstas), '=', rs(ex.conta.diferenca)],
        rotuloResultado: 'Diferença do exemplo',
        chip: 'Exemplo fictício',
      },
      {
        modelo: 'texto',
        titulo: 'Revise *saldo*, *próximos vencimentos* e *despesas ainda não registradas*.',
        chamada: 'Salve esta sequência para sua revisão.',
      },
    ],
    legenda:
      'O saldo de hoje conta uma parte da história. Antes de decidir sobre uma nova compra, confira também o que ainda vai acontecer neste mês. Os valores do carrossel são fictícios. Use a sequência como apoio para revisar seus próprios registros.',
    alt: [
      'Capa em fundo claro com a pergunta "O dinheiro na conta já tem destino?"',
      'Dois passos numerados em fundo claro: 1, comece pelo saldo de hoje; 2, em seguida, liste as despesas que ainda vão vencer. Nota: o saldo é o valor que você vê no seu banco.',
      'Gráfico de duas barras horizontais, a partir de zero e na mesma escala, em reais: na conta, R$ 900; despesas ainda previstas, R$ 650. Texto: "Exemplo fictício: R$ 900 na conta e R$ 650 em despesas ainda previstas."',
      'A conta do exemplo, R$ 900 menos R$ 650 igual a R$ 250, rotulada como diferença do exemplo. Texto: "A diferença do exemplo ainda depende de despesas variáveis e imprevistos. Confira o restante do mês antes de decidir."',
      'Texto "Revise saldo, próximos vencimentos e despesas ainda não registradas." e o convite "Salve esta sequência para sua revisão."',
    ],
    ajustes: [
      'Página 4: "A diferença de R$ 250" virou "A diferença do exemplo", e a conta aparece ao lado, porque o app não calcula saldo e a "Diferença do mês" do app é outra coisa (Recebido menos Pago).',
      'Página 2: nota "O saldo é o valor que você vê no seu banco", porque o app não mostra saldo de conta (D-022 e D-043).',
    ],
    depende: [
      'Não mostrar tela do app como se fosse saldo. Se a equipe quiser citar o app: "No Clarevo, as contas que ainda vão vencer ficam separadas, em Ainda a pagar neste mês" (captura `contas-a-pagar-1-ainda-a-pagar.png`, R$ 650,00 na demonstração).',
      'Montar no Canva e publicar; registrar salvamentos por alcance na janela de 7 dias.',
    ],
    conferencia: [
      { afirmacao: 'Comece pelo saldo de hoje.', situacao: 'Sem afirmação sobre o app', nota: 'O app não calcula nem mostra saldo de conta; o saldo é o que a pessoa vê no banco (D-022, D-043).' },
      { afirmacao: 'R$ 900 na conta, R$ 650 em despesas previstas, diferença de R$ 250.', situacao: 'Exemplo fictício, conta conferida', nota: 'R$ 900 − R$ 650 = R$ 250. O R$ 650 é também o "Ainda a pagar neste mês" da demonstração, mas a peça não cita o app.' },
      { afirmacao: 'A diferença não é sobra garantida.', situacao: 'Confirmado', nota: 'Playbook: não apresentar a diferença do exemplo como sobra garantida.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P05',
    pasta: 'D11-P05-reel-planejar-uma-categoria',
    dia: 11,
    nome: 'Planejar uma categoria',
    formato: 'reel',
    objetivo: 'Mostrar o início de um orçamento na versão atual.',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Demonstração real',
    gravacao: 'p05',
    capa: { tag: 'Orçamento por categoria', titulo: 'Quanto você pretende gastar nesta categoria?', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Quanto você pretende gastar nesta categoria?', fala: 'Quanto você pretende gastar nesta categoria?' },
      { em: 4.3, tela: 'No exemplo fictício: R$ 600,00 por mês para Transporte', fala: 'No exemplo fictício, vamos orçar R$ 600,00 por mês para Transporte.' },
      { em: 8.7, tela: 'Escolhemos a categoria e o valor por mês', fala: 'Escolhemos a categoria e preenchemos o valor por mês. Ele vale a partir do mês escolhido.' },
      { em: 14.5, tela: 'Salvar: vale a partir de outubro', fala: 'Ao salvar, o app avisa que o orçamento vale a partir de outubro.' },
      { em: 18.8, tela: 'Transporte: R$ 0,00 de R$ 600,00. Total orçado: R$ 5.200,00', fala: 'A categoria entra com R$ 0,00 usados de R$ 600,00, e o total orçado passa de R$ 4.600,00 para R$ 5.200,00.' },
      { em: 25.6, tela: 'Depois, confira os registros da categoria. Conheça o Clarevo pelo link da bio', fala: 'Depois, é preciso conferir os registros da categoria. Conheça o Clarevo pelo link da bio.' },
    ],
    legenda:
      'Planejar uma categoria cria uma referência para acompanhar o mês. Os R$ 600,00 por mês de Transporte neste vídeo são um exemplo fictício, sem recomendação de valor para seu orçamento. Conheça o Clarevo pelo link da bio.',
    alt: 'Gravação da tela da demonstração do Clarevo, com dados fictícios: a pessoa escolhe a categoria Transporte, preenche R$ 600,00 por mês, salva e vê o aviso de que o orçamento vale a partir de outubro e o novo card, com R$ 0,00 usados de R$ 600,00. Legendas na tela repetem a narração.',
    altCapa: 'Capa do Reel com a pergunta "Quanto você pretende gastar nesta categoria?" e um trecho da tela de definição do orçamento de Transporte, com R$ 600 no campo Valor por mês (dados fictícios).',
    ajustes: [
      'Categoria: Transporte, uma das categorias do app (o Playbook cita "alimentação", que não existe como categoria).',
      'Não há campo de nome: a pessoa escolhe a categoria e preenche "Valor por mês". O texto diz "escolhemos a categoria e preenchemos o valor por mês".',
      'A chamada final convida a conhecer o Clarevo pelo link da bio, e não a começar a usar nem a criar conta (D-130).',
    ],
    depende: [
      'A sequência só pode ser publicada se terminar corretamente no teste da versão que for ao ar (a gravação atual termina com o aviso e o card novo).',
      'Edição final no Edits e capa no Canva; repetir "Exemplo fictício" dentro da área livre enquanto os valores aparecerem.',
    ],
    conferencia: [
      { afirmacao: 'Abrimos a área de orçamento.', situacao: 'Confirmado', nota: 'Movimentos, Organizar, Orçamento por categoria.' },
      { afirmacao: 'Escolhemos a categoria e preenchemos o valor por mês.', situacao: 'Ajustado ao app', nota: 'Sete categorias (Moradia, Mercado, Transporte, Saúde, Educação, Lazer e Crédito e parcelas); "Valor por mês" de R$ 1,00 a R$ 9.999.999,99; "A partir de" (D-041).' },
      { afirmacao: 'Ao salvar, o app avisa que o orçamento vale a partir de outubro; o card entra com R$ 0,00 de R$ 600,00; o total vai de R$ 4.600,00 a R$ 5.200,00.', situacao: 'Confirmado', nota: 'Gravação P05, até o fim do fluxo.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P06',
    pasta: 'reserva-P06-video-com-integrante-por-onde-comecar',
    reserva: true,
    nome: 'Por onde começar a organizar o mês?',
    formato: 'video-integrante',
    alternativaDe: 'T01',
    objetivo: 'Apresentar uma pessoa real ligada ao projeto e uma pergunta útil para organizar o mês (fora do calendário de dezembro: espera uma pessoa real, com autorização de imagem e de fala).',
    acao: 'Recolher uma dúvida externa: qual etapa mais confunde hoje (registrar, planejar ou revisar).',
    familia: 'Humana e institucional',
    capa: { titulo: 'Por onde começar a organizar o mês?' },
    roteiro: [
      {
        fala:
          'Uma boa pergunta para começar é: o que já está comprometido neste mês? Separe as despesas que você já conhece e veja o que ainda precisa registrar. Esse primeiro levantamento ajuda a entender o mês antes de mudar o planejamento. Aqui no perfil, vamos mostrar como levar perguntas assim para tarefas do Clarevo. Qual etapa mais confunde você hoje: registrar, planejar ou revisar?',
      },
    ],
    legenda:
      'Começar pode ser uma tarefa pequena: conferir compromissos e registros. Neste vídeo, uma pessoa da equipe apresenta a pergunta que orienta essa primeira revisão. Conte qual etapa você quer entender melhor, sem publicar valores ou informações pessoais.',
    alt: 'Capa de vídeo em fundo azul com a pergunta "Por onde começar a organizar o mês?" e o quadro reservado à gravação com uma pessoa real da equipe (a escolher pela equipe).',
    ajustes: ['No Playbook o vídeo é de uma pessoa da equipe nomeada; aqui a legenda diz "uma pessoa da equipe" e o nome e a função entram só depois de confirmados com a própria pessoa.'],
    depende: [
      'Gravação com a pessoa integrante da equipe (integrante real), com áudio claro, e autorização de imagem e de fala. O roteiro é revisado pela própria pessoa antes de gravar.',
      'A fala precisa corresponder à atuação e ao método que a própria pessoa realmente adota; não atribuir experiência, títulos nem resultados não confirmados.',
      'Legendar e revisar no Edits; capa no Canva com o quadro real no lugar do marcador.',
    ],
    conferencia: [
      { afirmacao: 'O que já está comprometido neste mês? ... levar perguntas assim para tarefas do Clarevo.', situacao: 'Confirmado', nota: 'Ainda a pagar neste mês e Renda comprometida existem (D-026); a renda comprometida precisa da renda de referência informada.' },
      { afirmacao: 'Atuação e método da pessoa que fala.', situacao: 'A confirmar com a pessoa que fala', nota: 'Fora da ficha do app: conferido com a própria pessoa.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'T01',
    pasta: 'reserva-T01-trend-post-reproduzido',
    reserva: true,
    nome: 'Trend de post reproduzido (assinaturas)',
    formato: 'carrossel-trend',
    alternativaPerene: 'P06',
    objetivo: 'Refletir sobre prioridades e mudanças possíveis, no formato de post reproduzido (fora do calendário de dezembro: só entra com referência adequada e direitos de uso conferidos).',
    acao: 'Salvar para conferir as assinaturas quando as próximas cobranças chegarem; uma pergunta específica nos comentários.',
    familia: 'Trend (post reproduzido), com nome e ícone oficiais',
    paginas: [
      { modelo: 'post', titulo: 'Tem um plano que você adia todo mês?', corpo: 'Olhar para um gasto recorrente pode ajudar a avaliar possibilidades.' },
      {
        modelo: 'postColunas',
        titulo: 'Um exemplo com assinaturas',
        colunas: [
          { rotulo: 'Hoje', valor: rs(ex.assinaturas.hoje), unidade: 'por mês' },
          { rotulo: 'Depois de uma revisão', valor: rs(ex.assinaturas.depois), unidade: 'por mês' },
        ],
        corpo: `Diferença: ${rs(ex.assinaturas.diferencaPorMes)} por mês.`,
        nota: 'Exemplo fictício.',
      },
      {
        modelo: 'postNumero',
        titulo: 'Se essa redução for mantida por 12 meses:',
        numero: `${rs(ex.assinaturas.diferencaPorMes)} × ${ex.assinaturas.meses} = ${rs(ex.assinaturas.somaNoAno)}`,
        nota: 'Exemplo fictício.',
        corpo: 'Sem considerar rendimentos. A diferença só é acumulada se for separada e não gasta em outra coisa.',
      },
      {
        modelo: 'post',
        titulo: `Para uma meta de ${rs(ex.assinaturas.meta)}, esses ${rs(ex.assinaturas.somaNoAno)} seriam metade do valor.`,
        corpo: 'Você escolhe o objetivo e avalia se essa mudança cabe na sua rotina.',
        nota: 'Meta fictícia.',
      },
      {
        modelo: 'post',
        titulo: 'Qual assinatura você ainda usa e quer manter?',
        corpo: 'Comece por essa revisão. Depois, veja se existe algo que perdeu utilidade.',
        nota: 'Salve para conferir quando as próximas cobranças chegarem.',
        notaForte: true,
      },
    ],
    legenda:
      'Uma revisão pode mostrar gastos que continuam importantes e outros que perderam utilidade. Neste exemplo fictício, a redução de R$ 50 por mês poderia somar R$ 600 em um ano, se o valor fosse separado durante todo o período. O próximo passo depende do que você deseja manter e do objetivo que quer priorizar.',
    alt: [
      'Post reproduzido em fundo branco, com o ícone e o nome Clarevo no cabeçalho: "Tem um plano que você adia todo mês? Olhar para um gasto recorrente pode ajudar a avaliar possibilidades."',
      'Comparação em duas colunas, exemplo fictício de assinaturas: hoje R$ 200 por mês; depois de uma revisão R$ 150 por mês. Diferença: R$ 50 por mês.',
      'Texto "Se essa redução for mantida por 12 meses: R$ 50 × 12 = R$ 600", com a indicação "Exemplo fictício" logo abaixo da conta. Depois: "Sem considerar rendimentos. A diferença só é acumulada se for separada e não gasta em outra coisa."',
      'Texto "Para uma meta de R$ 1.200, esses R$ 600 seriam metade do valor. Você escolhe o objetivo e avalia se essa mudança cabe na sua rotina. Meta fictícia."',
      'Pergunta "Qual assinatura você ainda usa e quer manter?" e o convite a salvar para conferir quando as próximas cobranças chegarem.',
    ],
    ajustes: ['Visual de post reproduzido (fundo branco, cabeçalho de autor, texto direto), sem faixas azuis nem caixas lima, como o Playbook manda para a trend. Sem @, selo, curtidas nem comentários.'],
    depende: [
      'Decidir na revisão semanal (até 48 horas antes) se há referência de trend adequada e direitos de uso; se não houver, a peça não sai.',
      'Ficha de referência externa do Manual (mídia exata, origem, direitos, plano B) preenchida antes de produzir.',
      'Só exibir um @ depois de confirmado o identificador real.',
    ],
    conferencia: [
      { afirmacao: 'R$ 200 viram R$ 150; R$ 50 por mês; R$ 50 × 12 = R$ 600; R$ 600 é metade de uma meta de R$ 1.200.', situacao: 'Exemplo fictício, conta conferida', nota: 'Sem rendimentos; a diferença só se acumula se for separada.' },
      { afirmacao: 'Sem afirmação sobre o app.', situacao: 'Sem afirmação sobre o app', nota: 'Se a equipe citar o app: o Clarevo tem Assinaturas (D-046) e Metas "sem contar rendimentos"; guardar é registrar um aporte, não há transferência automática.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P07',
    pasta: 'D16-P07-parcela-e-total-da-compra',
    dia: 16,
    nome: 'Parcela e total da compra',
    formato: 'carrossel',
    objetivo: 'Comparar compromisso e preço: ampliar a leitura de uma compra para além do valor mensal.',
    acao: 'Guardar as perguntas antes da próxima decisão.',
    familia: 'Editorial educativa',
    paginas: [
      { modelo: 'capaAzul', titulo: 'Você comparou a *parcela* com o *total*?' },
      {
        modelo: 'parcelas',
        titulo: `Exemplo fictício: ${ex.parcelado.parcelas} parcelas de ${rs(ex.parcelado.valorParcela)} somam ${rs(ex.parcelado.total)}.`,
        parcelas: ex.parcelado.parcelas,
        valorParcela: rs(ex.parcelado.valorParcela),
        total: rs(ex.parcelado.total),
      },
      {
        modelo: 'duasCondicoes',
        titulo: `Se o preço à vista fosse ${rs(ex.parcelado.aVista)}, a diferença para esse parcelamento seria ${rs(ex.parcelado.diferenca)}.`,
        aVista: { rotulo: 'À vista', valor: ex.parcelado.aVista, texto: rs(ex.parcelado.aVista) },
        parcelado: { rotulo: `${ex.parcelado.parcelas} × ${rs(ex.parcelado.valorParcela)}`, valor: ex.parcelado.total, texto: rs(ex.parcelado.total) },
        diferenca: `+ ${rs(ex.parcelado.diferenca)}`,
        chip: 'Exemplo fictício',
      },
      {
        modelo: 'texto',
        titulo: 'Confira o *valor total* informado, as *condições* e os *meses já comprometidos*.',
        corpo: 'O exemplo não determina qual escolha serve ao seu caso.',
      },
      { modelo: 'final', titulo: 'Antes de decidir, pergunte: qual é o *total* e por quanto tempo esse compromisso permanece?' },
    ],
    legenda:
      'Uma parcela pequena pode durar vários meses. O exemplo fictício ajuda a comparar o total, mas a decisão também depende do seu orçamento e das condições da compra. Guarde as perguntas para consultar antes de assumir um compromisso.',
    alt: [
      'Capa em fundo azul com a pergunta "Você comparou a parcela com o total?"',
      'Seis quadrinhos, um por mês, cada um com R$ 120, ao lado de um produto de exemplo; total R$ 720. Texto: "Exemplo fictício: 6 parcelas de R$ 120 somam R$ 720."',
      'Duas barras horizontais, a partir de zero e na mesma escala: à vista R$ 650; parcelado, 6 vezes de R$ 120, R$ 720. A diferença é de R$ 70. Exemplo fictício.',
      'Texto "Confira o valor total informado, as condições e os meses já comprometidos. O exemplo não determina qual escolha serve ao seu caso."',
      'Fundo azul com a pergunta "Antes de decidir, pergunte: qual é o total e por quanto tempo esse compromisso permanece?"',
    ],
    ajustes: ['A diferença de R$ 70 é diferença de preço, nunca juros mensais nem CET (regra do Manual).'],
    depende: [
      'Se a equipe citar a calculadora "Parcelado ou à vista?" (app e site), dizer que a taxa que ela mostra é a que iguala as parcelas ao preço à vista, em juros compostos; não é CET.',
      'Montar no Canva e publicar; registrar salvamentos e compartilhamentos na janela de 7 dias.',
    ],
    conferencia: [
      { afirmacao: '6 parcelas de R$ 120 somam R$ 720; à vista R$ 650; diferença de R$ 70.', situacao: 'Confirmado', nota: 'A calculadora "Parcelado ou à vista?" dá "o parcelado custa R$ 70,00 a mais" e "Total parcelado: R$ 720,00 (6 × R$ 120,00)".' },
      { afirmacao: 'O exemplo não determina qual escolha serve ao seu caso.', situacao: 'Confirmado', nota: 'Preserva a autonomia de decisão; sem juros, CET nem recomendação.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P08',
    pasta: 'D18-P08-reel-uma-meta-com-proximo-passo',
    dia: 18,
    nome: 'Uma meta com próximo passo',
    formato: 'reel',
    objetivo: 'Mostrar como iniciar uma meta com informação concreta.',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Demonstração real',
    gravacao: 'p08',
    capa: { tag: 'Metas', titulo: 'Qual é o próximo passo da sua meta?', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Qual é o próximo passo da sua meta?', fala: 'Qual é o próximo passo da sua meta?' },
      { em: 4.3, tela: 'No exemplo fictício, criamos uma meta', fala: 'Neste exemplo fictício, vamos criar uma meta e registrar o que a tela pede.' },
      { em: 9.2, tela: 'Nome, valor, prazo, já guardado e quanto por mês', fala: 'Escolhemos um modelo de nome, o valor, o prazo, quanto já está guardado e quanto pretende guardar por mês.' },
      { em: 17.6, tela: 'R$ 600,00 guardados de R$ 3.000,00, 20%. Faltam R$ 2.400,00', fala: 'Depois de salvar, o app mostra R$ 600,00 guardados de R$ 3.000,00, 20%, e faltam R$ 2.400,00.' },
      { em: 23.6, tela: 'Com R$ 300,00 por mês: maio de 2027, sem rendimentos', fala: 'Com R$ 300,00 por mês, a meta chega em maio de 2027, sem rendimentos. O Clarevo não guarda nem movimenta dinheiro.' },
      { em: 31.0, tela: 'Conheça o Clarevo pelo link da bio', fala: 'Conheça o Clarevo pelo link da bio.' },
    ],
    legenda:
      'Transforme o objetivo em um registro que possa acompanhar. A meta do vídeo usa dados fictícios. Conferir o progresso faz parte da revisão, e qualquer contribuição precisa caber no orçamento. Conheça o Clarevo pelo link da bio.',
    alt: 'Gravação da tela da demonstração do Clarevo, com dados fictícios: a pessoa cria a meta Estudos, de R$ 3.000,00, com R$ 600,00 já guardados e R$ 300,00 por mês, e vê o progresso de 20%, faltam R$ 2.400,00, e a previsão de chegar em maio de 2027, sem rendimentos. Legendas na tela repetem a narração.',
    altCapa: 'Capa do Reel com a pergunta "Qual é o próximo passo da sua meta?" e um trecho da tela da meta Estudos: R$ 600,00 de R$ 3.000,00, 20%, faltam R$ 2.400,00 (dados fictícios).',
    ajustes: ['A narração diz o que o app faz de fato: a meta mostra só o que a pessoa registra, e "o Clarevo não guarda nem movimenta dinheiro" (D-027). Nada de contribuição automática, rendimento ou transferência.'],
    depende: [
      'Refazer o teste do fluxo na versão que for ao ar (criar a meta e ver o progresso).',
      'Edição final no Edits e capa no Canva; "Exemplo fictício" visível enquanto os valores aparecerem.',
    ],
    conferencia: [
      { afirmacao: 'Criar uma meta e registrar as informações que a tela pede.', situacao: 'Confirmado', nota: 'Tipo, modelo de nome, nome, valor, "Até quando?", "Quanto você já tem guardado" e "Quanto pretende guardar por mês" (gravação P08).' },
      { afirmacao: 'R$ 600,00 de R$ 3.000,00, 20%, faltam R$ 2.400,00; com R$ 300,00 por mês chega em maio de 2027, sem rendimentos.', situacao: 'Confirmado', nota: 'Lido da tela da gravação.' },
      { afirmacao: 'O Clarevo não guarda nem movimenta dinheiro.', situacao: 'Confirmado', nota: 'Aporte é um registro feito à mão (D-027).' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P09',
    pasta: 'reserva-P09-video-com-integrante-antes-de-uma-compra',
    reserva: true,
    nome: 'O que acontece antes de uma compra?',
    formato: 'video-integrante',
    alternativaDe: 'T02',
    objetivo: 'Oferecer uma pergunta de observação antes de comprar (fora do calendário de dezembro: espera uma pessoa real, com autorização de imagem e de fala).',
    acao: 'Escolher uma pergunta do vídeo para observar uma próxima decisão de compra (salvar ou comentar a experiência).',
    familia: 'Humana e institucional',
    capa: { titulo: 'O que acontece antes de uma compra?' },
    roteiro: [
      {
        fala:
          'Antes de comprar, observe o contexto. Foi uma compra planejada? Você viu uma oferta e decidiu na hora? Que informação ainda falta para avaliar essa escolha? Essas perguntas podem ajudar a perceber padrões da rotina. No perfil do Clarevo, vamos relacionar esse olhar com o registro e a revisão do orçamento.',
      },
    ],
    legenda: 'Observar o contexto de uma compra pode ser um começo para entender seus hábitos. Escolha uma pergunta do vídeo para observar uma próxima decisão de compra.',
    alt: 'Capa de vídeo em fundo azul com a pergunta "O que acontece antes de uma compra?" e o quadro reservado à gravação com uma pessoa real da equipe (a escolher pela equipe).',
    ajustes: ['A fala diz "No perfil do Clarevo", com a marca no masculino (D-134). A função profissional da pessoa só aparece se estiver confirmada.'],
    depende: [
      'Gravação com a pessoa integrante da equipe (integrante real), função confirmada, autorização de imagem e de fala; a própria pessoa revisa o texto de acordo com a sua atuação.',
      'Manter a fala educativa: nada de rótulo de transtorno, culpa ou promessa de corrigir emoções pelo aplicativo.',
    ],
    conferencia: [
      { afirmacao: 'Relacionar esse olhar com o registro e a revisão do orçamento.', situacao: 'Confirmado', nota: 'Anotar gasto, Orçamento por categoria e Seu mês em 30 segundos existem.' },
      { afirmacao: 'Função profissional da pessoa que fala.', situacao: 'A confirmar com a pessoa que fala', nota: 'Só aparece se confirmada.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'T02',
    pasta: 'reserva-T02-trend-a-definir',
    reserva: true,
    nome: 'Trend em circulação (a definir na revisão semanal)',
    formato: 'trend-a-definir',
    alternativaPerene: 'P09',
    objetivo: 'Reconhecimento e reflexão, num formato em circulação escolhido na revisão semanal.',
    acao: 'Salvar ou comentar a experiência.',
    semArte: true,
    depende: ['Escolher a referência perto da publicação (48 horas antes), registrar link, data e direitos; se faltar relevância, autorização ou tempo, a peça não sai. Fora do calendário de dezembro.'],
  },
  // =============================================================================================================================
  {
    id: 'P10',
    pasta: 'D23-P10-revisao-do-mes',
    dia: 23,
    nome: 'Revisão do mês',
    formato: 'carrossel',
    objetivo: 'Ensinar uma sequência de conferência: revisar o orçamento.',
    acao: 'Fazer a revisão com os próprios registros.',
    familia: 'Editorial educativa e demonstração real',
    paginas: [
      { modelo: 'capaAzul', titulo: 'O que você precisa conferir antes do *próximo mês*?' },
      { modelo: 'texto', titulo: 'Veja se os registros do período estão *completos*.', corpo: 'Uma despesa ausente muda a leitura.' },
      {
        modelo: 'tela',
        titulo: 'Compare o orçado com o usado nas categorias que você acompanha.',
        captura: { arquivo: 'capturas/orcamento-1-total-do-mes.png', recorte: { x: 40, y: 212, w: 1000, h: 750 } },
        chip: 'Exemplo fictício · demonstração',
      },
      {
        modelo: 'chipsTexto',
        titulo: 'Observe a diferença e procure uma explicação concreta.',
        chips: ['preço', 'frequência', 'novo compromisso', 'registro faltante'],
      },
      { modelo: 'texto', titulo: 'Revise o *próximo mês* com base no que aconteceu e nos compromissos já conhecidos.' },
      { modelo: 'final', titulo: 'Escolha uma *categoria* para começar a revisão hoje.' },
    ],
    legenda:
      'Uma revisão ajuda a transformar registros em informação para a próxima decisão. Comece conferindo se estão completos e escolha uma categoria para observar. Ajuste o planejamento com base no que aconteceu e no que já sabe sobre o próximo mês.',
    alt: [
      'Capa em fundo azul com a pergunta "O que você precisa conferir antes do próximo mês?"',
      'Fundo claro com o texto "Veja se os registros do período estão completos. Uma despesa ausente muda a leitura."',
      'Tela da demonstração do app, com dados fictícios, em Orçamento por categoria: Orçado R$ 4.600,00 e Usado R$ 4.300,00 no total; Moradia com R$ 2.500,00 de R$ 2.500,00. Texto: "Compare o orçado com o usado nas categorias que você acompanha."',
      'Texto "Observe a diferença e procure uma explicação concreta" e quatro possibilidades: preço, frequência, novo compromisso, registro faltante.',
      'Fundo claro com o texto "Revise o próximo mês com base no que aconteceu e nos compromissos já conhecidos."',
      'Fundo azul com o texto "Escolha uma categoria para começar a revisão hoje."',
    ],
    ajustes: ['Página 3: "planejado" e "registrado" viraram "orçado" e "usado", os nomes da tela. Página 4: a segunda frase do Playbook virou lista de quatro possibilidades.'],
    depende: [
      'Conferir período e nomes dos campos da captura (a de hoje é de outubro de 2026, Pessoal) antes de publicar; sem telas minúsculas.',
      'Montar no Canva e publicar; registrar salvamentos na janela de 7 dias.',
    ],
    conferencia: [
      { afirmacao: 'Veja se os registros do período estão completos.', situacao: 'Confirmado', nota: '"Conferi este mês" (D-060) e a revisão de "Seus últimos meses" (D-030).' },
      { afirmacao: 'Compare o orçado com o usado nas categorias.', situacao: 'Ajustado ao app', nota: 'Orçamento por categoria mostra Orçado e Usado.' },
      { afirmacao: 'Observe a diferença e procure uma explicação concreta.', situacao: 'Confirmado', nota: 'Seu mês em 30 segundos e Entender o que mudou descrevem a diferença sem apontar causa (D-052, D-057).' },
      { afirmacao: 'Revise o próximo mês com base nos compromissos já conhecidos.', situacao: 'Confirmado', nota: 'Análises, "Próximos meses" (sempre "previsto") e Contas a pagar.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P11',
    pasta: 'reserva-P11-reel-primeiro-registro-de-despesa',
    reserva: true,
    nome: 'Primeiro registro de despesa',
    formato: 'reel',
    objetivo: 'Reduzir a dúvida de começo: mostrar a primeira tarefa até o resultado.',
    acao: 'Concluir a primeira tarefa no app (só depois da abertura; antes dela, conhecer o Clarevo pelo link da bio).',
    familia: 'Demonstração real',
    gravacao: 'p11',
    capa: { tag: 'Primeira tarefa', titulo: 'Seu primeiro registro no Clarevo', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Seu primeiro registro no Clarevo', fala: 'Seu primeiro registro no Clarevo.' },
      { em: 4.1, tela: 'Exemplo fictício: uma despesa de R$ 35,00', fala: 'Comece com uma despesa que você já conhece. No exemplo fictício, vamos registrar R$ 35,00.' },
      { em: 9.9, tela: 'Descrição, valor e categoria', fala: 'Confira os campos que esta versão pede: descrição, valor e categoria.' },
      { em: 15.7, tela: 'Salvar e conferir o registro', fala: 'Salve e veja se o registro aparece corretamente.' },
      { em: 19.4, tela: 'Pago: R$ 3.900,00 para R$ 3.935,00', fala: 'No Resumo, o Pago vai de R$ 3.900,00 para R$ 3.935,00, e a Diferença do mês, de R$ 2.100,00 para R$ 2.065,00.' },
      { em: 26.4, tela: 'O gasto também aparece em Pagamentos do mês', fala: 'O gasto também aparece em Pagamentos do mês. Conheça o Clarevo pelo link da bio.' },
      { em: 31.8, tela: 'Na sua conta, o primeiro registro começa do zero.', fala: 'Na sua conta, o primeiro registro começa do zero.' },
    ],
    legenda:
      'Uma tarefa pequena para começar: registrar uma despesa e conferir o resultado. O vídeo usa R$ 35 como exemplo fictício, na conta de demonstração, que já tem registros. Na sua conta, o primeiro registro começa do zero. Se precisar de orientação, veja o destaque Ajuda.',
    alt: 'Gravação da tela da demonstração do Clarevo, com dados fictícios: a pessoa abre Anotar gasto, preenche Farmácia, R$ 35,00, categoria Saúde, salva, vê "Gasto salvo" e confere no Resumo que o Pago foi de R$ 3.900,00 para R$ 3.935,00. Legendas na tela repetem a narração, e a última avisa que, na conta da pessoa, o primeiro registro começa do zero.',
    altCapa: 'Capa do Reel "Seu primeiro registro no Clarevo", com um trecho da tela "Gasto salvo": Farmácia, R$ 35,00 (dados fictícios).',
    ajustes: [
      'A última frase da legenda não cita canal de ajuda: o Playbook manda "pelo canal informado no perfil", e o canal ainda está a definir. Quando existir, acrescentar.',
      'A gravação usa a conta de demonstração, que já tem registros. Numa conta nova, o primeiro gasto deixaria a Diferença do mês negativa (R$ 0,00 recebidos), e a peça teria de explicar isso. Por isso o roteiro (7 trechos), a legenda e o texto na tela do último trecho dizem "Na sua conta, o primeiro registro começa do zero."',
      'A narração do fim troca "A orientação de acesso está no perfil" por "Conheça o Clarevo pelo link da bio" (como P02, P05 e P08) e perde "É o primeiro passo para acompanhar", para caber a frase nova no tempo da gravação (a última frase fica nos 3,8 s finais, sobre o Resumo parado).',
    ],
    depende: [
      'Só depois da abertura (D-130): a peça convida a fazer o primeiro registro na própria conta, e antes da abertura o convite é só para conhecer. No plano, fica em janeiro de 2027.',
      'Definir o canal de ajuda (e-mail de suporte) e o horário real de atendimento para o destaque Ajuda; sem canal, a chamada final fica só no perfil.',
      'A cena de resultado é obrigatória; refazer a gravação na versão que for ao ar.',
      'Edição final no Edits e capa no Canva; "Exemplo fictício" visível enquanto os valores aparecerem.',
    ],
    conferencia: [
      { afirmacao: 'Registrar R$ 35,00 em Farmácia, categoria Saúde.', situacao: 'Confirmado', nota: 'Gravação P11, até "Gasto salvo".' },
      { afirmacao: 'No Resumo, o Pago vai de R$ 3.900,00 para R$ 3.935,00 e a Diferença do mês de R$ 2.100,00 para R$ 2.065,00.', situacao: 'Confirmado', nota: 'Lido da tela; a Diferença do mês é Recebido menos Pago e não é saldo.' },
      { afirmacao: 'Na sua conta, o primeiro registro começa do zero.', situacao: 'Confirmado', nota: 'Conta nova nunca recebe dados de exemplo; a gravação usa a demonstração (dados fictícios, 07/10/2026), que já tem registros e por isso mostra Pago de R$ 3.900,00 antes do registro.' },
      { afirmacao: 'Consulte o destaque Ajuda pelo canal informado.', situacao: 'A decidir', nota: 'O e-mail de suporte ainda é marcador.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'B01',
    pasta: 'reserva-B01-bem-estar-financeiro-nas-empresas',
    reserva: true,
    nome: 'Bem-estar financeiro nas empresas',
    formato: 'carrossel',
    objetivo: 'Apresentar o benefício para empresas.',
    acao: 'Solicitar apresentação pelo canal comercial conferido (bloqueada até o canal existir).',
    familia: 'Humana e institucional',
    paginas: [
      { modelo: 'capaAzul', rotulo: 'Para empresas', titulo: 'Bem-estar financeiro também faz parte do cuidado com *sua equipe*.' },
      { modelo: 'texto', titulo: 'A proposta é oferecer apoio à *organização financeira* das pessoas da equipe.', corpo: 'A empresa nunca vê as finanças de ninguém, nem somadas.' },
      {
        modelo: 'listaFerramentas',
        titulo: 'O Clarevo reúne ferramentas para acompanhar o mês e apoiar decisões.',
        itens: ['Resumo do mês', 'Contas a pagar', 'Orçamento por categoria', 'Metas', 'Calculadoras e simulador'],
      },
      {
        modelo: 'nr1',
        titulo: 'Esse benefício pode integrar o programa de bem-estar.',
        corpo: 'A relação com ações da NR-1 depende de avaliação técnica e não substitui o gerenciamento de riscos.',
      },
      { modelo: 'final', titulo: 'Conheça a proposta para *sua empresa*.' },
    ],
    legenda:
      'Bem-estar financeiro também faz parte do cuidado com a sua equipe. O Clarevo propõe apoio à organização financeira pessoal e familiar, integrado às iniciativas de bem-estar da empresa. A empresa nunca vê as finanças de ninguém, nem somadas. Esse benefício pode integrar o programa de bem-estar; a relação com ações da NR-1 depende de avaliação técnica e não substitui o gerenciamento de riscos. Para conhecer a proposta, use o canal comercial indicado no perfil.',
    alt: [
      'Capa em fundo azul, com o rótulo "Para empresas": "Bem-estar financeiro também faz parte do cuidado com sua equipe."',
      'Fundo claro com o texto "A proposta é oferecer apoio à organização financeira das pessoas da equipe. A empresa nunca vê as finanças de ninguém, nem somadas."',
      'Lista de ferramentas do Clarevo: Resumo do mês, Contas a pagar, Orçamento por categoria, Metas, Calculadoras e simulador. Texto: "O Clarevo reúne ferramentas para acompanhar o mês e apoiar decisões."',
      'Texto "Esse benefício pode integrar o programa de bem-estar. A relação com ações da NR-1 depende de avaliação técnica e não substitui o gerenciamento de riscos."',
      'Fundo azul com o texto "Conheça a proposta para sua empresa."',
    ],
    ajustes: [
      'Página 2: "dos colaboradores" virou "das pessoas da equipe" (linguagem neutra, como a ficha sugere).',
      'Página 4: a frase do Playbook foi dividida no ponto e vírgula, e a ressalva da NR-1 tem o mesmo peso visual da primeira frase.',
      'Página 2: a frase "A empresa nunca vê as finanças de ninguém, nem somadas." é acrescentada (o Playbook não a traz) e repete D-056: o RH vê vagas, convites e licenças e só as contagens de licenças, "nunca finanças, nem somadas, nem o uso do app". Não ampliar a frase (por exemplo, para "a empresa não vê nada"): o RH vê o e-mail de cada licença.',
      'Página 3: a lista de ferramentas só traz o que o app tem (ficha de afirmações), sem tela do painel da empresa (nunca com e-mails reais).',
      'A legenda é nova (o Playbook só traz as páginas): usa só frases do Playbook e do Manual e a mesma ressalva.',
    ],
    depende: [
      'BLOQUEADA até existir o canal comercial conferido: conferir se o "pedir uma apresentação" do site é esse canal. Uma arte com aparência de botão não cria acesso clicável.',
      'Revisão técnica de saúde e NR-1 e a resposta da pergunta 35 ao advogado (`docs/legal/resumo-para-advogado.md`) antes de publicar.',
      'Não usar "app certificado pela NR-1", "sua empresa adequada com uma assinatura" nem "redução garantida de afastamentos". Não anunciar psicologia, mentoria, palestras, laudos, PGR ou relatórios de risco: não existem no produto.',
      'Para o destaque Para empresas: a apresentação e o canal comercial conferidos.',
    ],
    conferencia: [
      { afirmacao: 'Apoio à organização financeira das pessoas da equipe.', situacao: 'Confirmado, com ajuste de texto', nota: 'Benefício por licença (D-056): a empresa convida, a pessoa aceita e vê, em Conta, a empresa, o plano e até quando vale.' },
      { afirmacao: 'A empresa nunca vê as finanças de ninguém, nem somadas.', situacao: 'Confirmado', nota: 'D-056 (painel de empresas, só na web): o RH vê vagas, convites, licenças (com o e-mail de cada uma) e só as contagens de licenças de `organization_usage`; nenhuma função nem visão da empresa lê finanças, Família, vínculos nem atividade. A frase fala de finanças, e não de "dados", porque o e-mail da licença o RH vê.' },
      { afirmacao: 'O Clarevo reúne ferramentas para acompanhar o mês e apoiar decisões.', situacao: 'Confirmado', nota: 'Resumo, Contas a pagar, Orçamento por categoria, Metas, simulador e as dez calculadoras.' },
      { afirmacao: 'A relação com ações da NR-1 depende de avaliação técnica e não substitui o gerenciamento de riscos.', situacao: 'Confirmado como limite; redação à espera do advogado', nota: 'O produto não tem laudo, PGR, painel de risco nem avaliação clínica; a empresa nunca lê finanças, nem somadas (D-056).' },
      { afirmacao: 'Conheça a proposta para sua empresa.', situacao: 'Bloqueada', nota: 'O canal comercial ainda é marcador.' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'N02',
    pasta: 'D20-N02-reel-a-compra-de-mercado-e-o-orcamento',
    dia: 20,
    nome: 'A compra de mercado e o orçamento',
    formato: 'reel',
    objetivo: 'Mostrar, na tela real, o que uma compra de mercado muda no orçamento do mês (pedido da Elis de 09/11/2026, D-089 F).',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Demonstração real',
    gravacao: 'reels',
    capa: { titulo: 'A compra de mercado no orçamento', sub: 'O que uma compra muda no mês', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Uma compra de mercado e o orçamento do mês, lado a lado', fala: 'Uma compra de mercado e o orçamento do mês, lado a lado.' },
      { em: 4.0, tela: 'Compra de R$ 38,90 na feira, na categoria Mercado', fala: 'No exemplo fictício, uma compra de R$ 38,90 na feira, já paga, na categoria Mercado.' },
      { em: 10.0, tela: 'Ao salvar, o aviso mostra o usado do orçamento', fala: 'Ao salvar, o aviso mostra quanto do orçamento de Mercado já foi usado no mês.' },
      { em: 15.1, tela: 'Mercado: R$ 1.438,90 de R$ 1.800,00 em outubro', fala: 'Neste exemplo, Mercado fica em R$ 1.438,90 de R$ 1.800,00 em outubro: 79% do orçamento.' },
      { em: 20.8, tela: 'O mesmo número em Orçamento por categoria. Faltam R$ 361,10', fala: 'O mesmo número aparece em Orçamento por categoria. O card de Mercado mostra R$ 1.438,90 de R$ 1.800,00, 79,9%. Faltam R$ 361,10.' },
      { em: 29.2, tela: 'O orçamento não é saldo nem autorização para gastar. Conheça o Clarevo pelo link da bio', fala: 'O orçamento conta o usado no mês. Ele não é saldo nem autorização para gastar. Conheça o Clarevo pelo link da bio.' },
    ],
    legenda:
      'Uma compra de mercado entra no orçamento do mês quando você anota. No exemplo do vídeo, uma compra de R$ 38,90 na feira leva o usado de Mercado a R$ 1.438,90 de R$ 1.800,00: faltam R$ 361,10. O orçamento conta o usado no mês. Ele não é saldo nem autorização para gastar.\n\nOs números são fictícios, usados para demonstrar a tarefa. Conheça o Clarevo pelo link da bio.',
    alt: 'Gravação da tela da demonstração do Clarevo, com dados fictícios: a pessoa anota um gasto de R$ 38,90 na feira, na categoria Mercado, salva e vê o aviso "Mercado: R$ 1.438,90 de R$ 1.800,00 em outubro (79%)"; depois abre Orçamento por categoria, em que o card de Mercado mostra R$ 1.438,90 de R$ 1.800,00, 79,9%, faltam R$ 361,10. Legendas na tela repetem a narração.',
    altCapa: 'Capa do Reels "A compra de mercado no orçamento", com o trecho da tela do gasto salvo e o aviso "Mercado: R$ 1.438,90 de R$ 1.800,00 em outubro (79%)" (dados fictícios).',
    ajustes: [
      'Peça que não está no Playbook: nasceu do pedido da Elis de 09/11/2026 (D-089 F). A gravação existe desde então em `scripts/gravar-redes.js` (`--so reels`); a pasta no gerador entrou em 27/11/2026.',
      'O aviso do app arredonda o percentual (79%) e o card mostra uma casa (79,9%): a narração lê os dois como a tela os mostra.',
      'O fim convida a conhecer o Clarevo pelo link da bio, e não a usar nem a criar conta (D-130).',
    ],
    depende: [
      'A tela Anotar gasto mostra, por alguns segundos, o botão "Escanear nota fiscal". O vídeo não fala da leitura de nota, que está fora das peças até o teste com documentos reais (D-130): o Enzo decide se a tela pode aparecer assim ou se a gravação deve começar depois dela.',
      'Edição final no Edits (legendas revisadas, trilha só com direitos de uso) e capa no Canva; "Exemplo fictício" visível enquanto os valores aparecerem.',
      'Refazer a gravação na versão que for ao ar (`node scripts/gravar-redes.js --so reels`) e conferir o `.srt`.',
    ],
    conferencia: [
      { afirmacao: 'Ao salvar um gasto de R$ 38,90 em Mercado, o aviso mostra "Mercado: R$ 1.438,90 de R$ 1.800,00 em outubro (79%)".', situacao: 'Confirmado', nota: 'Gravação reels da demonstração da main de 27/11/2026; o gravador lê os números da tela e falha se ela mudar.' },
      { afirmacao: 'Orçamento por categoria mostra o card de Mercado com R$ 1.438,90 de R$ 1.800,00, 79,9%, faltam R$ 361,10.', situacao: 'Confirmado', nota: 'Mesma gravação. O usado é por competência (D-041).' },
      { afirmacao: 'O orçamento conta o usado no mês; não é saldo nem autorização para gastar.', situacao: 'Confirmado', nota: 'O orçamento mede o usado no mês, não o dinheiro disponível; o app nunca chama o que falta de "saldo".' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'N01',
    pasta: 'D27-N01-os-planos-da-clarevo',
    dia: 27,
    nome: 'Os planos do Clarevo',
    formato: 'carrossel',
    objetivo: 'Dizer quais são os planos e quanto custam, com as palavras do site, antes da abertura (D-130): sem convite para assinar.',
    acao: 'Conhecer o Clarevo pelo link da bio.',
    familia: 'Editorial',
    paginas: [
      { modelo: 'capaAzul', titulo: 'Os *planos* do Clarevo', sub: 'Dois planos, com os mesmos recursos do app.' },
      { modelo: 'texto', rotulo: 'Individual', titulo: '*R$ 29,90* por mês ou R$ 269,90 por ano.', corpo: 'Para uma pessoa, com o seu espaço Pessoal, que só você vê.', chamada: 'Assinatura em breve, com 14 dias grátis, sem cartão.' },
      { modelo: 'texto', rotulo: 'Família', titulo: '*R$ 69,90* por mês ou R$ 629,90 por ano.', corpo: 'Uma assinatura só, para até 6 pessoas. Cada pessoa tem o próprio Pessoal, e a Família em comum mostra as contas da casa.', chamada: 'Assinatura em breve, com 14 dias grátis, sem cartão.' },
      { modelo: 'texto', titulo: 'Os dois planos têm *todos os recursos*.', corpo: 'O que muda é para quem é a assinatura.' },
      { modelo: 'final', titulo: 'Conheça o Clarevo pelo link da bio.', corpo: 'Assinatura em breve, com 14 dias grátis, sem cartão.' },
    ],
    legenda:
      'O Clarevo tem dois planos, com os mesmos recursos do app. Individual: R$ 29,90 por mês ou R$ 269,90 por ano, para uma pessoa. Família: R$ 69,90 por mês ou R$ 629,90 por ano, uma assinatura só para até 6 pessoas. O que muda é para quem é a assinatura. Assinatura em breve, com 14 dias grátis, sem cartão. Conheça o Clarevo pelo link da bio.',
    alt: [
      'Capa do carrossel, fundo azul: "Os planos do Clarevo. Dois planos, com os mesmos recursos do app."',
      'Fundo claro, plano Individual: "R$ 29,90 por mês ou R$ 269,90 por ano. Para uma pessoa, com o seu espaço Pessoal, que só você vê. Assinatura em breve, com 14 dias grátis, sem cartão."',
      'Fundo claro, plano Família: "R$ 69,90 por mês ou R$ 629,90 por ano. Uma assinatura só, para até 6 pessoas. Cada pessoa tem o próprio Pessoal, e a Família em comum mostra as contas da casa. Assinatura em breve, com 14 dias grátis, sem cartão."',
      'Fundo claro com o texto "Os dois planos têm todos os recursos. O que muda é para quem é a assinatura."',
      'Fundo azul com o texto "Conheça o Clarevo pelo link da bio. Assinatura em breve, com 14 dias grátis, sem cartão."',
    ],
    ajustes: [
      'Peça nova de 27/11/2026 (D-130, item 4: os planos e os preços podem aparecer, com as palavras do site). Não está no Playbook.',
      'Os preços são reais, não exemplo: por isso a peça não leva "Exemplo fictício". O anual aparece só como preço, sem "equivale a" e sem falar em economia (D-127).',
      'Sem convite para assinar e sem data. A frase do site acompanha cada preço (páginas 2 e 3) e fecha a peça (página 5), para uma página compartilhada sozinha não parecer venda aberta; no site, cada cartão de preço leva a etiqueta "Em breve".',
      '"Uma assinatura só" resume a frase do site "Uma assinatura só, paga pela pessoa titular", para o preço não ser lido como por pessoa; "espaço Pessoal" acrescenta a palavra do app ("espaço") à frase do site "com o seu Pessoal".',
    ],
    depende: [
      'No dia de publicar, conferir os preços e as frases com a página Planos do site. O preço ainda é uma pergunta aberta ao advogado (pergunta 47): se mudar, a peça muda junto.',
      'Não gravar nem capturar a tela Conta, Assinatura.',
      'Montar no Canva com camadas editáveis e publicar (registrar URL, horário e janela de leitura).',
    ],
    conferencia: [
      { afirmacao: 'Individual: R$ 29,90 por mês ou R$ 269,90 por ano. Família: R$ 69,90 por mês ou R$ 629,90 por ano, até 6 pessoas.', situacao: 'Confirmado', nota: 'Página Planos do site e `packages/core/src/plano-precos.ts` (D-127); o teste confere os quatro valores com o núcleo.' },
      { afirmacao: 'Dois planos, com os mesmos recursos do app. O que muda é para quem é a assinatura. Os dois planos têm todos os recursos.', situacao: 'Confirmado', nota: 'Página Planos do site; "Os dois têm todos os recursos" e "para até 6 pessoas" também estão na página Comece aqui.' },
      { afirmacao: 'Para uma pessoa, com o seu espaço Pessoal, que só você vê. Uma assinatura só, para até 6 pessoas. Cada pessoa tem o próprio Pessoal, e a Família em comum mostra as contas da casa.', situacao: 'Confirmado, com limite', nota: 'Frases da página Planos do site (D-055; "Uma assinatura só, paga pela pessoa titular"). A demonstração não tem Família de exemplo: a peça não mostra tela.' },
      { afirmacao: 'Assinatura em breve, com 14 dias grátis, sem cartão.', situacao: 'Confirmado', nota: 'Frase da capa do site (D-128), liberada para as peças (D-130).' },
    ],
  },
  // =============================================================================================================================
  {
    id: 'P12',
    pasta: 'stories-e-ajuda-P12-duvida-de-acesso',
    dia: null,
    nome: 'Dúvida de acesso (Stories e destaque Ajuda)',
    formato: 'video-integrante',
    objetivo: 'Responder uma pergunta externa recorrente sobre acesso. A P12 fica nos Stories e no destaque Ajuda, depois da abertura.',
    acao: 'Acessar ou pedir orientação pelo canal de ajuda confirmado.',
    familia: 'Humana e institucional',
    capa: { titulo: 'Dúvida de acesso', tag: 'Orientação inicial' },
    roteiro: [
      {
        fala:
          'Recebemos esta dúvida sobre o Clarevo: [pergunta real]. A orientação para esta versão é [resposta conferida]. Vou mostrar esse passo na tela. Se continuar com dificuldade, fale pelo canal de ajuda indicado no perfil. Não envie senha ou dados bancários.',
      },
    ],
    legenda: 'A dúvida de hoje é sobre o acesso. Confira o passo mostrado e a orientação atual no perfil. Para ajuda individual com o acesso, use o canal confirmado.',
    alt: 'Capa vertical em fundo azul com o título "Dúvida de acesso" e o quadro reservado à gravação com uma pessoa real da equipe (a escolher pela equipe).',
    ajustes: [
      'Os campos entre colchetes do roteiro ([pergunta real] e [resposta conferida]) são de produção: trocar pela pergunta real recebida e pela resposta conferida antes de gravar. Sem dúvida real ainda, identificar a peça como "orientação inicial".',
      'A legenda-base do Playbook traz o campo [tema]. Aqui o `legenda.txt` sai completo, com "o acesso" (o tema da P12); trocar o tema, se a dúvida recebida for outra, é tarefa da equipe e está em "O que depende da equipe".',
    ],
    depende: [
      'Uma dúvida efetivamente recebida e a resposta conferida pelo produto; pessoa integrante da equipe que conhece o fluxo, com autorização.',
      'Canal de ajuda e horário real de atendimento; não prometer resposta imediata. Nunca pedir senha nem dados bancários.',
      'Legenda: o `legenda.txt` está completo ("A dúvida de hoje é sobre o acesso"). Se a dúvida recebida for sobre outro tema, trocar "o acesso" pelo tema real. A frase "use o canal confirmado" só vale com o canal de ajuda definido.',
      'Roteiro: preencher [pergunta real] e [resposta conferida] com a dúvida recebida e a resposta que o produto conferiu (hoje, a da P03: conhecer pelo link da bio; assinatura em breve).',
    ],
    conferencia: [
      { afirmacao: 'A orientação para esta versão é [resposta conferida].', situacao: 'A preencher', nota: 'A resposta de acesso é a da P03 (conhecer pelo link da bio; assinatura em breve); o canal de ajuda é a definir.' },
      { afirmacao: 'Não envie senha ou dados bancários.', situacao: 'Confirmado', nota: 'O suporte nunca pede senha, cartão nem dados bancários.' },
    ],
    stories: [
      'Pergunta (enquete ou caixa de perguntas nativa do Instagram, nunca um desenho que simule a interação): "Você consegue comparar o que planejou com o que aconteceu?" Sem pedir valores pessoais.',
      'Explicação: um trecho real da peça do dia ou uma pessoa respondendo em uma frase.',
      'Ação: o link oficial conferido ou o fixado correspondente. Antes da abertura, só convidar a conhecer (D-130).',
    ],
    respostas: [
      { situacao: 'Pergunta de acesso', resposta: 'A orientação atual está no destaque Comece aqui. Vou indicar o passo correto para o seu caso. (Confirmar antes o dispositivo e o destino.)' },
      { situacao: 'Pergunta de preço', resposta: 'Vou confirmar as condições atuais e enviar a orientação oficial. (Só com as palavras do site: os planos e a frase da assinatura, sem convidar a assinar.)' },
      { situacao: 'Falha de uso', resposta: 'Em qual etapa ocorreu a dificuldade? Não envie senha ou dados financeiros. Vamos encaminhar pelo canal de ajuda.' },
      { situacao: 'Relato de dificuldade com dinheiro', resposta: 'Agradecemos por compartilhar. Podemos explicar o uso do Clarevo e os conteúdos do perfil. Para dúvidas sobre acesso, use o canal de ajuda indicado no perfil.' },
    ],
  },
  // =============================================================================================================================
  // Reserva de pautas (fora do calendário D1 a D30): o Playbook e o Manual trazem o texto, e a equipe usa no ciclo seguinte
  // ou no lugar de uma peça repetida.
  {
    id: 'R01',
    pasta: 'D13-R01-o-salario-entrou',
    dia: 13,
    nome: 'O salário entrou: calendário visual',
    formato: 'carrossel',
    objetivo: 'Entender que o calendário participa da leitura do mês (exemplo regular com calendário visual, sem trend).',
    acao: 'Usar as perguntas na próxima revisão.',
    familia: 'Editorial educativa',
    paginas: [
      { modelo: 'calendarioCapa', titulo: 'O salário entrou. Quais contas ainda chegam este mês?' },
      {
        modelo: 'valoresGrandes',
        titulo: `Exemplo fictício: ${rs(ex.mes.recebido)} recebidos e ${rs(ex.mes.pago)} já pagos.`,
        valores: [
          { rotulo: 'Recebidos', texto: rs(ex.mes.recebido), valor: ex.mes.recebido },
          { rotulo: 'Já pagos', texto: rs(ex.mes.pago), valor: ex.mes.pago },
        ],
      },
      {
        modelo: 'calendario',
        titulo: `${rs(ex.mes.aPagar)} ainda a pagar neste mês.`,
        contas: ex.mes.contas.map((c) => ({ dia: c.dia, texto: rs(c.valor) })),
        nota: 'Mês do exemplo, datas ilustrativas.',
        chip: 'Exemplo fictício',
      },
      {
        modelo: 'equacaoBarra',
        equacao: [rs(ex.mes.recebido), '−', rs(ex.mes.pago), '−', rs(ex.mes.aPagar), '=', rs(ex.mes.diferenca)],
        titulo: 'Diferença após essas despesas.',
        corpo: 'Não é saldo disponível.',
        chip: 'Exemplo fictício',
      },
      {
        modelo: 'checklist',
        itens: ['Faltou algum registro?', 'Há outras despesas previstas?', 'Algum valor já está reservado?'],
        chamada: 'Use essas perguntas na sua próxima revisão.',
      },
    ],
    legenda:
      'Algumas contas já foram pagas; outras ainda vão vencer. Neste exemplo fictício, considerar as despesas informadas deixa uma diferença de R$ 850. Antes de decidir sobre esse valor, confira outros compromissos e registros. O calendário ajuda a enxergar quando as despesas chegam.',
    alt: [
      'Capa em fundo azul com um calendário parcial e um dia em destaque: "O salário entrou. Quais contas ainda chegam este mês?"',
      'Dois valores grandes em fundo claro: R$ 4.200 recebidos e R$ 2.550 já pagos. Exemplo fictício.',
      'Calendário do mês do exemplo, com datas ilustrativas: dia 15, conta de R$ 300; dia 22, conta de R$ 500. Texto: "R$ 800 ainda a pagar neste mês."',
      'Conta do exemplo: R$ 4.200 menos R$ 2.550 menos R$ 800 igual a R$ 850, e uma barra de 100% com as três partes: 60,7% pago, 19,0% a pagar e 20,2% diferença (percentuais arredondados, somam 99,9%). Texto: "Diferença após essas despesas. Não é saldo disponível."',
      'Lista de perguntas: Faltou algum registro? Há outras despesas previstas? Algum valor já está reservado? Texto: "Use essas perguntas na sua próxima revisão."',
    ],
    ajustes: [
      'A página 4 traz também a barra de 100% do Manual (exemplo A): 60,714% pago, 19,048% a pagar e 20,238% diferença, que somam 100%; arredondados a uma casa, 60,7%, 19,0% e 20,2% somam 99,9%, e a página diz isso.',
      'A conta é do exemplo: no app a "Diferença do mês" é Recebido menos Pago (aqui, R$ 1.650) e o "Ainda a pagar" fica à parte. Nunca chamar a diferença desta peça de "Diferença do mês" nem mostrar tela do app com o calendário editorial.',
    ],
    depende: ['Montar no Canva com camadas editáveis e publicar (registrar URL, horário e janela de leitura).'],
    conferencia: [
      { afirmacao: 'R$ 4.200 − R$ 2.550 − R$ 800 = R$ 850, diferença após essas despesas.', situacao: 'Exemplo fictício, conta conferida', nota: 'Rotular como diferença do exemplo; o app tem outra conta (Diferença do mês é só Recebido menos Pago) e não mostra saldo.' },
    ],
  },
  {
    // Item 25 do retorno do teste de 31/10/2026 (docs/34, "Rascunho para as redes"): o diferencial de entrar com os dados sem digitar.
    id: 'R02',
    pasta: 'reserva-R02-organizar-com-a-camera-do-celular',
    reserva: true,
    nome: 'Organizar as finanças com a câmera do celular',
    formato: 'carrossel',
    objetivo: 'Mostrar que notas, comprovantes, boletos e holerites já trazem as informações, e que o Clarevo lê para a pessoa conferir.',
    acao: 'Salvar o carrossel e conhecer o app pelo link do perfil.',
    familia: 'Demonstração real',
    paginas: [
      { modelo: 'capaAzul', rotulo: 'Sem digitar', titulo: 'Já pensou em organizar suas finanças com a *câmera do celular*?' },
      {
        modelo: 'tela',
        titulo: 'Nota fiscal: o QR code do cupom ou o PDF da compra on-line. O Clarevo preenche o que a nota informa.',
        captura: { arquivo: 'capturas/leitura-1-nota.png', recorte: { x: 40, y: 175, w: 1000, h: 830 } },
        chip: 'Exemplo fictício · demonstração',
      },
      {
        modelo: 'tela',
        titulo: 'Comprovante de Pix: um print basta. O Clarevo lê o valor, a data e quem recebeu ou enviou.',
        captura: { arquivo: 'capturas/leitura-2-comprovante.png', recorte: { x: 40, y: 175, w: 1000, h: 830 } },
        chip: 'Exemplo fictício · demonstração',
      },
      {
        modelo: 'tela',
        titulo: 'Boleto: o código de barras, uma foto ou a linha digitável. A conta entra nas contas a pagar, com valor e vencimento.',
        captura: { arquivo: 'capturas/leitura-3-boleto.png', recorte: { x: 40, y: 175, w: 1000, h: 830 } },
        chip: 'Exemplo fictício · demonstração',
      },
      {
        modelo: 'tela',
        titulo: 'Holerite: o valor líquido e o mês de competência vão direto para o seu recebimento.',
        captura: { arquivo: 'capturas/leitura-4-holerite.png', recorte: { x: 40, y: 175, w: 1000, h: 830 } },
        chip: 'Exemplo fictício · demonstração',
      },
      { modelo: 'final', titulo: 'Tudo é lido no seu *aparelho*.', corpo: 'A imagem não vai para nenhum servidor do Clarevo. Você confere e salva.' },
    ],
    legenda:
      'As notas, os comprovantes, os boletos e os holerites já trazem as informações. O Clarevo lê para você, no seu aparelho, e você só confere antes de salvar. Menos digitação, mais tempo para o que importa. As telas do carrossel são da demonstração, com dados fictícios.',
    alt: [
      'Capa em fundo azul, com o rótulo "Sem digitar": "Já pensou em organizar suas finanças com a câmera do celular?"',
      'Tela da demonstração do Clarevo, em Anotar gasto: o bloco "Nota lida" com o nome da loja, o valor e a data de uma nota fictícia, e a descrição já preenchida. Texto: "Nota fiscal: o QR code do cupom ou o PDF da compra on-line. O Clarevo preenche o que a nota informa."',
      'Tela da demonstração em Anotar gasto: o bloco "Comprovante lido" de um Pix fictício, com o valor, a data e quem recebeu, e o aviso de que o arquivo foi lido no aparelho e não é guardado. Texto: "Comprovante de Pix: um print basta. O Clarevo lê o valor, a data e quem recebeu ou enviou."',
      'Tela da demonstração em Anotar conta a pagar: o bloco "Boleto lido" com o valor e o vencimento de um boleto fictício. Texto: "Boleto: o código de barras, uma foto ou a linha digitável. A conta entra nas contas a pagar, com valor e vencimento."',
      'Tela da demonstração em Registrar recebimento: o bloco "Comprovante lido: Holerite" com o valor líquido e o aviso de escolher o dia em que o salário entrou. Texto: "Holerite: o valor líquido e o mês de competência vão direto para o seu recebimento."',
      'Fundo azul com o texto "Tudo é lido no seu aparelho. A imagem não vai para nenhum servidor do Clarevo. Você confere e salva."',
    ],
    ajustes: [
      'O rascunho da página 2 dizia que a nota preenche "a loja, o valor e a data". No celular, o QR code do cupom traz o valor e a data só em parte das notas (a leitura da página da Sefaz é do RJ); o PDF da compra on-line traz tudo. Por isso a página diz "o que a nota informa", e a captura é a do PDF.',
      'Na página 6, "no seu celular" virou "no seu aparelho": na web a leitura também acontece no próprio navegador.',
      'As capturas são da web da demonstração (sem câmera): a nota e o comprovante são PDFs fictícios, e o boleto, uma linha digitável fictícia (`scripts/gravar-redes.js`, capturas `leitura-*`).',
    ],
    depende: [
      'FORA até a leitura de nota, comprovante, boleto e holerite estar testada com documentos reais (D-130, que mantém a D-093). Depois disso, a câmera ainda espera o app de celular nas lojas.',
      'Montar no Canva e publicar; para o Reels da mesma pauta, ver a peça R03.',
    ],
    conferencia: [
      { afirmacao: 'A nota fiscal é lida pelo QR code do cupom ou pelo PDF da compra on-line, e o Clarevo preenche o que a nota informa.', situacao: 'Confirmado', nota: 'Escanear nota fiscal: câmera, PDF da nota ou o link e a chave (D-038). Valor e data dependem do que a nota traz (D-039).' },
      { afirmacao: 'Comprovante de Pix em print, foto ou PDF, com valor, data e quem recebeu ou enviou.', situacao: 'Confirmado', nota: '"Ler comprovante ou boleto" (D-051, D-078 B, D-088); captura leitura-2.' },
      { afirmacao: 'Boleto pelo código de barras, foto, PDF ou linha digitável, entrando nas contas a pagar com valor e vencimento.', situacao: 'Confirmado', nota: '"Ler boleto" em Anotar conta a pagar (D-078 G); captura leitura-3.' },
      { afirmacao: 'Holerite: valor líquido e mês de competência no recebimento.', situacao: 'Confirmado', nota: 'D-078; o dia do pagamento a pessoa escolhe; captura leitura-4.' },
      { afirmacao: 'Tudo é lido no aparelho; a imagem não vai para nenhum servidor do Clarevo.', situacao: 'Confirmado', nota: 'Leitura local (D-078); a imagem e o PDF não vão a servidor do Clarevo. No Android, os componentes do Google podem enviar dados técnicos de uso (política, seção 8), não o documento.' },
    ],
  },
  {
    // A mesma pauta da R02 em vídeo (docs/34, rascunho do Reels), gravada por `scripts/gravar-redes.js --so camera`.
    id: 'R03',
    pasta: 'reserva-R03-reel-nota-comprovante-e-boleto',
    reserva: true,
    nome: 'Nota, comprovante e boleto lidos sem digitar',
    formato: 'reel',
    objetivo: 'Mostrar, na tela real, a leitura de uma nota, de um comprovante e de um boleto.',
    acao: 'Conhecer o app pelo link do perfil.',
    familia: 'Demonstração real',
    gravacao: 'camera',
    capa: { tag: 'Sem digitar', titulo: 'Nota, comprovante e boleto lidos pelo Clarevo', chip: 'Exemplo fictício' },
    roteiro: [
      { em: 0, tela: 'Notas, comprovantes e boletos já trazem as informações', fala: 'Notas, comprovantes e boletos já trazem as informações. O Clarevo lê, e você só confere.' },
      { em: 5.8, tela: 'Nota fiscal em PDF: loja, valor e data', fala: 'Nota fiscal de uma compra on-line, em PDF: a loja, o valor e a data entram sozinhos.' },
      { em: 12.6, tela: 'Comprovante de Pix: um print basta', fala: 'Comprovante de Pix, em PDF ou print: o valor, a data e quem recebeu.' },
      { em: 18.7, tela: 'Boleto: vira conta a pagar', fala: 'Boleto: a linha digitável vira conta a pagar, com o valor e o vencimento.' },
      { em: 24.4, tela: 'Lido no aparelho, sem guardar o arquivo', fala: 'Comprovantes e boletos são lidos aqui no aparelho, e o arquivo não é guardado. Você confere e salva.' },
    ],
    legenda:
      'Notas, comprovantes e boletos já trazem as informações. No Clarevo, você escolhe o arquivo ou digita a linha do boleto, confere e salva. O vídeo usa a demonstração, com dados fictícios.',
    alt: 'Gravação da tela da demonstração do Clarevo, com dados fictícios: a pessoa abre Anotar gasto e escolhe o PDF de uma nota, que preenche a loja, o valor e a data; depois lê um comprovante de Pix em PDF; por fim, em Anotar conta a pagar, digita a linha digitável de um boleto, que preenche o valor e o vencimento. Legendas na tela repetem a narração.',
    altCapa: 'Capa do Reels "Nota, comprovante e boleto lidos pelo Clarevo", com o trecho da tela "Nota lida" (dados fictícios).',
    ajustes: [
      'Na web da demonstração não há câmera: a nota e o comprovante são PDFs fictícios escolhidos no seletor de arquivos, e o boleto é uma linha digitável fictícia. Uma versão com a câmera do celular só pode ser gravada no aparelho, com o app das lojas.',
    ],
    depende: [
      'FORA até a leitura de nota, comprovante e boleto estar testada com documentos reais (D-130, que mantém a D-093).',
      'Edição final no Edits e capa no Canva; "Exemplo fictício" visível enquanto os valores aparecerem.',
      'Refazer a gravação na versão que for ao ar (`node scripts/gravar-redes.js --so camera`).',
    ],
    conferencia: [
      { afirmacao: 'A nota fiscal em PDF preenche a loja, o valor e a data.', situacao: 'Confirmado', nota: 'Gravação camera, "Nota lida: Loja Exemplo Ltda" com valor e data (DANFE fictício).' },
      { afirmacao: 'O comprovante de Pix preenche o valor, a data e quem recebeu.', situacao: 'Confirmado', nota: 'Gravação camera, "Comprovante lido: Pix enviado".' },
      { afirmacao: 'A linha digitável do boleto vira conta a pagar com valor e vencimento.', situacao: 'Confirmado', nota: 'Gravação camera, "Boleto lido" em Anotar conta a pagar.' },
      { afirmacao: 'Comprovantes e boletos são lidos no aparelho, e o arquivo não é guardado.', situacao: 'Confirmado', nota: 'Texto do próprio app ("O arquivo foi lido aqui no aparelho e não é guardado").' },
    ],
  },
  {
    id: 'B',
    pasta: 'reserva-B-a-vista-ou-em-10-parcelas',
    reserva: true,
    nome: 'À vista ou em 10 parcelas?',
    formato: 'carrossel',
    objetivo: 'Conteúdo de consulta e compartilhamento: comparar custo e prazo de uma compra (exemplo B do Manual).',
    acao: 'Guardar o roteiro para consultar antes de comparar propostas.',
    familia: 'Editorial educativa',
    paginas: [
      { modelo: 'capaAzul', titulo: 'À vista ou em *10 parcelas*?', sub: 'A parcela pode caber no mês. O custo total merece atenção.' },
      {
        modelo: 'duasCondicoes',
        titulo: `Mesmo produto: à vista ${rs(ex.dezParcelas.aVista)}; parcelado ${ex.dezParcelas.parcelas} × ${rs(ex.dezParcelas.valorParcela)} = ${rs(ex.dezParcelas.total)}.`,
        aVista: { rotulo: 'À vista', valor: ex.dezParcelas.aVista, texto: rs(ex.dezParcelas.aVista) },
        parcelado: { rotulo: `${ex.dezParcelas.parcelas} × ${rs(ex.dezParcelas.valorParcela)}`, valor: ex.dezParcelas.total, texto: rs(ex.dezParcelas.total) },
        diferenca: `+ ${rs(ex.dezParcelas.diferenca)}`,
        chip: 'Exemplo fictício',
      },
      {
        modelo: 'texto',
        titulo: `Diferença nominal de ${rs(ex.dezParcelas.diferenca)}: ${ex.dezParcelas.percentualSobreAVista}% acima do preço à vista.`,
        corpo: 'Não é taxa de juros mensal nem CET.',
        chip: 'Exemplo fictício',
      },
      { modelo: 'chipsTexto', titulo: 'Critérios para comparar:', chips: ['Quais compromissos já existem?', 'Há taxas?', 'O dinheiro à vista comprometeria outro objetivo?'], grande: true },
      { modelo: 'final', titulo: 'Compare custo e prazo com o contexto da sua vida. No Clarevo, a calculadora *Parcelado ou à vista?* pode apoiar essa avaliação.' },
    ],
    legenda:
      'Duas condições de pagamento podem parecer semelhantes quando olhamos somente para a parcela.\n\nConsidere um produto anunciado por R$ 1.000 à vista ou em 10 pagamentos de R$ 120. O parcelamento soma R$ 1.200. A diferença nominal é de R$ 200, equivalente a 20% do preço à vista. Isso não corresponde, automaticamente, à taxa de juros mensal ou ao Custo Efetivo Total.\n\nA melhor escolha depende das condições da oferta e do que já está comprometido no seu orçamento. Pagar à vista pode reduzir o custo, mas também pode consumir uma reserva necessária. Parcelar distribui os pagamentos no tempo, mas cria compromissos futuros.\n\nO exemplo serve para comparar. A decisão deve considerar suas prioridades e os detalhes reais da proposta.',
    alt: [
      'Capa em fundo azul: "À vista ou em 10 parcelas? A parcela pode caber no mês. O custo total merece atenção."',
      'Duas barras horizontais, a partir de zero e na mesma escala: à vista R$ 1.000; parcelado, 10 vezes de R$ 120, R$ 1.200. Exemplo fictício.',
      'Texto "Diferença nominal de R$ 200: 20% acima do preço à vista. Não é taxa de juros mensal nem CET."',
      'Três perguntas para comparar: quais compromissos já existem? Há taxas? O dinheiro à vista comprometeria outro objetivo?',
      'Fundo azul: "Compare custo e prazo com o contexto da sua vida. No Clarevo, a calculadora Parcelado ou à vista? pode apoiar essa avaliação."',
    ],
    ajustes: ['Do Manual v2.2, exemplo B. A conclusão cita a calculadora "Parcelado ou à vista?", a do app e do site que compara pagar à vista e parcelado (e não "Antes de financiar", que é a conta da parcela, dos juros e do peso na renda de um financiamento).'],
    depende: [
      'Peça de reserva (alternativa a uma peça repetida). Não afirmar CET nem juros mensais sem dados adicionais.',
      'Se a equipe citar o resultado da calculadora "Parcelado ou à vista?", dizer que a taxa que ela mostra é a que iguala as parcelas ao preço à vista, em juros compostos; não é CET.',
    ],
    conferencia: [
      { afirmacao: '10 × R$ 120 = R$ 1.200; diferença nominal de R$ 200, 20% sobre o preço à vista.', situacao: 'Exemplo fictício, conta conferida', nota: 'Não afirmar CET ou juros mensais.' },
      { afirmacao: 'No Clarevo, a calculadora Parcelado ou à vista? pode apoiar essa avaliação.', situacao: 'Confirmado', nota: 'A calculadora "Parcelado ou à vista?" (grupo Compra do catálogo) existe no app e no site e compara o preço à vista com o parcelado.' },
    ],
  },
  {
    id: 'F01',
    pasta: 'D30-F01-5-perguntas-para-organizar-o-mes',
    dia: 30,
    nome: '5 perguntas para organizar o mês',
    formato: 'carrossel',
    objetivo: 'Pauta F01 do Playbook: organizar o mês sem tentar resolver tudo de uma vez.',
    acao: 'Escolher uma pergunta e começar por ela; salvar para a próxima revisão.',
    familia: 'Editorial',
    paginas: [
      { modelo: 'capaAzul', titulo: '*5 perguntas* para organizar o mês sem tentar resolver tudo de uma vez' },
      { modelo: 'numeroPergunta', numero: 1, total: 5, titulo: 'O que vence primeiro?' },
      { modelo: 'numeroPergunta', numero: 2, total: 5, titulo: 'O que já foi pago?' },
      { modelo: 'numeroPergunta', numero: 3, total: 5, titulo: 'Qual despesa ainda falta registrar?' },
      { modelo: 'numeroPergunta', numero: 4, total: 5, titulo: 'O que mudou na renda ou nas contas?' },
      { modelo: 'numeroPergunta', numero: 5, total: 5, titulo: 'Qual ajuste é possível agora?' },
      { modelo: 'final', titulo: 'Escolha uma *pergunta* e comece por ela.' },
    ],
    legenda:
      'Organizar o mês não precisa começar por tudo ao mesmo tempo. Estas cinco perguntas ajudam a olhar uma parte de cada vez: o que vence primeiro, o que já foi pago, o que falta registrar, o que mudou na renda ou nas contas e qual ajuste é possível agora. Escolha uma pergunta e comece por ela. Salve para consultar na próxima revisão.',
    alt: [
      'Capa do carrossel, fundo azul, com o texto "5 perguntas para organizar o mês sem tentar resolver tudo de uma vez".',
      'Pergunta 1 de 5: "O que vence primeiro?"',
      'Pergunta 2 de 5: "O que já foi pago?"',
      'Pergunta 3 de 5: "Qual despesa ainda falta registrar?"',
      'Pergunta 4 de 5: "O que mudou na renda ou nas contas?"',
      'Pergunta 5 de 5: "Qual ajuste é possível agora?"',
      'Fundo azul com o texto "Escolha uma pergunta e comece por ela."',
    ],
    ajustes: [
      'A legenda é nova (o Playbook traz a pauta, sem legenda), só com frases da própria pauta.',
      'Capa só com texto, sem foto (decisão do Enzo de 27/11/2026); o Playbook pede foto de rotina na capa. No plano de dezembro, fecha o mês (D30).',
    ],
    depende: ['Montar no Canva com camadas editáveis e publicar (registrar URL, horário e janela de leitura).'],
    conferencia: [{ afirmacao: 'Sem afirmação sobre o app.', situacao: 'Sem afirmação sobre o app', nota: 'Pauta educativa; as perguntas valem com ou sem o app.' }],
  },
  {
    id: 'F02',
    pasta: 'reserva-F02-conversar-sobre-as-contas-da-casa',
    reserva: true,
    nome: 'Conversar sobre as contas da casa',
    formato: 'carrossel',
    objetivo: 'Pauta F02 do Playbook: conversar sobre as contas da casa sem começar pela cobrança.',
    acao: 'Guardar o roteiro para preparar a conversa.',
    familia: 'Editorial',
    paginas: [
      { modelo: 'capaAzul', titulo: 'Como conversar sobre as *contas da casa* sem começar pela cobrança?' },
      { modelo: 'numeroPergunta', numero: 1, total: 4, titulo: 'Combine um momento.', passo: true },
      { modelo: 'numeroPergunta', numero: 2, total: 4, titulo: 'Reúna as despesas compartilhadas.', passo: true },
      { modelo: 'numeroPergunta', numero: 3, total: 4, titulo: 'Ouça as prioridades de cada pessoa.', passo: true },
      { modelo: 'numeroPergunta', numero: 4, total: 4, titulo: 'Defina um acordo possível e quando rever.', passo: true },
      { modelo: 'final', titulo: 'Guarde este *roteiro* para preparar a conversa.', corpo: 'Cada casa divide renda e responsabilidades do seu jeito.' },
    ],
    legenda:
      'Falar de contas em casa pode começar de outro jeito: combinando um momento, reunindo as despesas compartilhadas, ouvindo as prioridades de cada pessoa e definindo um acordo possível, com uma data para rever. Cada casa divide renda e responsabilidades do seu jeito. Guarde este roteiro para preparar a conversa.',
    alt: [
      'Capa do carrossel, fundo azul, com o texto "Como conversar sobre as contas da casa sem começar pela cobrança?"',
      'Passo 1 de 4: "Combine um momento."',
      'Passo 2 de 4: "Reúna as despesas compartilhadas."',
      'Passo 3 de 4: "Ouça as prioridades de cada pessoa."',
      'Passo 4 de 4: "Defina um acordo possível e quando rever."',
      'Fundo azul: "Guarde este roteiro para preparar a conversa. Cada casa divide renda e responsabilidades do seu jeito."',
    ],
    ajustes: ['Os passos do Playbook ("combinar um momento; reunir...") viraram imperativos, e "não supor que toda família divide renda do mesmo modo" virou a frase "Cada casa divide renda e responsabilidades do seu jeito". A legenda é nova.'],
    depende: [
      'Fora do calendário de dezembro: no plano, fica para janeiro de 2027. Capa só com texto, sem foto (decisão do Enzo de 27/11/2026).',
      'Se a peça passar a citar a Família do Clarevo (D-055), conferir antes: a demonstração não tem Família de exemplo e não há gravação.',
    ],
    conferencia: [{ afirmacao: 'Sem afirmação sobre o app.', situacao: 'Sem afirmação sobre o app', nota: 'Pauta educativa sobre conversa em casa; não cita a Família do app.' }],
  },
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Calendário D1 a D30 (Playbook v2.2)
// ---------------------------------------------------------------------------------------------------------------------------------
/** tipos: preparo, carrossel, reel, integrante, trend, revisao, escuta, livre, decisao. */
const CALENDARIO = [
  { dia: 1, tipo: 'preparo', peca: 'Conta', formato: 'Configuração', objetivo: 'Perfil seguro e do Clarevo', acao: 'Criar a conta com o identificador @clarevo, contato de recuperação da equipe, autenticação em duas etapas e quem administra, publica e responde.', depende: 'Equipe: conta, acessos e responsáveis; guardar acessos em local restrito.' },
  { dia: 2, tipo: 'preparo', peca: 'Perfil', formato: 'Configuração', objetivo: 'Primeira visita clara', acao: 'Subir avatar, nome, bio e link; criar os destaques; testar o link no navegador do Instagram.', depende: 'Equipe: publicar; conferir o limite do nome na conta e o link da bio.' },
  { dia: 3, tipo: 'preparo', peca: 'Produto', formato: 'Conferência', objetivo: 'Acesso e primeira tarefa conferidos', acao: 'Conferir a oferta (assinatura em breve, convite só para conhecer), a demonstração e a primeira tarefa; preencher a ficha de acesso.', depende: 'Produto: responsável a designar, versão e data do teste. Proprietária: oferta.' },
  { dia: 4, tipo: 'preparo', peca: 'P01 a P03', formato: 'Produção', objetivo: 'Três fixados prontos', acao: 'Montar P01, P02 e P03 no Canva e no Edits, com texto e telas conferidos; preparar Stories de apoio; conferir a leitura no celular.', depende: 'Marketing: Canva e Edits. Revisão da conferência.' },
  { dia: 5, tipo: 'carrossel', peca: 'P01', formato: 'Carrossel fixado, 6 páginas', objetivo: 'Compreensão do produto', acao: 'Ver o fixado Clarevo na prática (P02).', depende: 'Publicar e fixar; Stories de apoio levando à peça.' },
  { dia: 6, tipo: 'reel', peca: 'P02', formato: 'Reel fixado', objetivo: 'Mostrar uma tarefa real', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Edição final no Edits; gravação refeita se a versão mudou; publicar e fixar.' },
  { dia: 7, tipo: 'carrossel', peca: 'P03', formato: 'Carrossel fixado, 5 páginas', objetivo: 'Orientar a oferta atual', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Link da bio conferido no navegador do Instagram; publicar e fixar.' },
  { dia: 8, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories com a sequência de apoio (pergunta, explicação, ação) levando ao fixado.', depende: 'Marketing: Stories com recursos nativos (enquete e caixa de perguntas).' },
  { dia: 9, tipo: 'carrossel', peca: 'P04', formato: 'Carrossel, 5 páginas', objetivo: 'Entender a diferença', acao: 'Salvar a sequência de conferência.', depende: 'Montar no Canva; publicar; registrar salvamentos.' },
  { dia: 10, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories de apoio à P04; ler e responder perguntas em dia útil.', depende: 'Quem responde: rotina de leitura e horário real de atendimento.' },
  { dia: 11, tipo: 'reel', peca: 'P05', formato: 'Reel', objetivo: 'Demonstrar orçamento', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Fluxo validado na versão atual; edição final; publicar.' },
  { dia: 12, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories de apoio à P05.', depende: 'Marketing.' },
  { dia: 13, tipo: 'carrossel', peca: 'R01', formato: 'Carrossel, 5 páginas', objetivo: 'Ler o mês com o calendário', acao: 'Usar as perguntas na próxima revisão.', depende: 'Montar no Canva; publicar; registrar salvamentos.' },
  { dia: 14, tipo: 'revisao', peca: 'Revisão D14', formato: 'Reunião curta', objetivo: 'Compreensão, visitas, acessos, cadastros e primeira tarefa', acao: 'Conferir os números do painel do Instagram e as contagens do app; anotar a pergunta externa mais frequente e o principal obstáculo.', depende: 'Equipe: relatório semanal; "não medido" onde não houver dado.' },
  { dia: 15, tipo: 'escuta', peca: 'Stories', formato: 'Stories e escuta', objetivo: 'Recolher dúvidas', acao: 'Caixa de perguntas nativa: qual parte você gostaria de entender melhor? Sem dados pessoais.', depende: 'Quem responde; a resposta padrão da equipe.' },
  { dia: 16, tipo: 'carrossel', peca: 'P07', formato: 'Carrossel, 5 páginas', objetivo: 'Comparar compromisso e preço', acao: 'Guardar o roteiro de perguntas.', depende: 'Montar no Canva; publicar; registrar salvamentos e compartilhamentos.' },
  { dia: 17, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories de apoio à P07.', depende: 'Marketing.' },
  { dia: 18, tipo: 'reel', peca: 'P08', formato: 'Reel', objetivo: 'Demonstrar o fluxo de meta', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Fluxo validado; edição final; publicar.' },
  { dia: 19, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories de apoio à P08.', depende: 'Marketing.' },
  { dia: 20, tipo: 'reel', peca: 'N02', formato: 'Reel', objetivo: 'Mostrar a compra de mercado no orçamento', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Decisão do Enzo sobre o botão "Escanear nota fiscal" que aparece na tela; edição final no Edits e capa no Canva; conferir o `.srt`; publicar.' },
  { dia: 21, tipo: 'revisao', peca: 'Revisão D21', formato: 'Reunião curta', objetivo: 'Que explicação repetir e que atrito corrigir no acesso ou no app', acao: 'Decidir o que repetir e corrigir.', depende: 'Equipe; produto para o atrito encontrado.' },
  { dia: 22, tipo: 'escuta', peca: 'Stories', formato: 'Stories e escuta', objetivo: 'Recolher dúvidas', acao: 'Caixa de perguntas nativa; transformar dúvidas recorrentes em pauta.', depende: 'Quem responde.' },
  { dia: 23, tipo: 'carrossel', peca: 'P10', formato: 'Carrossel, 6 páginas', objetivo: 'Ensinar a revisar o orçamento', acao: 'Fazer a revisão com seus registros.', depende: 'Conferir período e campos da captura; montar no Canva; publicar.' },
  { dia: 24, tipo: 'livre', peca: 'Stories', formato: 'Stories de apoio', objetivo: 'Contexto e escuta', acao: 'Stories de apoio à P10.', depende: 'Marketing.' },
  { dia: 25, tipo: 'livre', peca: 'Sem publicação', formato: 'Pausa', objetivo: 'Véspera de Natal', acao: 'Sem publicação no feed. Responder perguntas em dia útil.', depende: 'Quem responde.' },
  { dia: 26, tipo: 'livre', peca: 'Sem publicação', formato: 'Pausa', objetivo: 'Natal', acao: 'Sem publicação no feed. Conferir os preços da N01 com a página Planos do site antes do D27.', depende: 'Conferência dos preços.' },
  { dia: 27, tipo: 'carrossel', peca: 'N01', formato: 'Carrossel, 5 páginas', objetivo: 'Dizer os planos e os preços, com as palavras do site', acao: 'Conhecer o Clarevo pelo link da bio.', depende: 'Preços conferidos com o site no dia; sem convite para assinar; montar no Canva; publicar.' },
  { dia: 28, tipo: 'revisao', peca: 'Revisão D28', formato: 'Reunião curta', objetivo: 'O que trouxe perguntas externas, cadastros e primeira tarefa', acao: 'Comparar os números; separar equipe e pessoas de fora.', depende: 'Equipe; contagens do app lidas pela equipe no SQL Editor.' },
  { dia: 29, tipo: 'decisao', peca: 'Revisão D29', formato: 'Stories, escuta e decisão', objetivo: 'Há evidência para ampliar a distribuição? Quais temas repetir e quais peças refazer', acao: 'Recolher dúvidas, revisar as peças e decidir os temas a repetir e a cadência do próximo ciclo. Antes de ampliar: destino funcionando, mensagem compreendida por pessoas de fora e canal de ajuda pronto.', depende: 'Proprietária e equipe; relatório do ciclo, com "não medido" onde não houver dado.' },
  { dia: 30, tipo: 'carrossel', peca: 'F01', formato: 'Carrossel, 7 páginas', objetivo: 'Organizar o mês sem tentar resolver tudo de uma vez', acao: 'Escolher uma pergunta e começar por ela.', depende: 'Montar no Canva; publicar; registrar salvamentos.' },
];

module.exports = { PERFIL, DESTAQUES, CENAS, PESSOA, TERMOS_DO_APP, PECAS, CALENDARIO, GRAVACOES, ANTES_DA_ABERTURA, R, rs, rsc };
