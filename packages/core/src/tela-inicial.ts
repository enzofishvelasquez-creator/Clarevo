/**
 * Pôr o Clarevo na tela inicial do celular (D-136, 02/12/2026, "caminho A"): sem os apps das lojas (`STORE_APPS`, `apps-lojas.ts`), o
 * Clarevo no celular é a versão web, que pode ir para a tela inicial e abrir numa janela própria, como um app (o manifesto do app web tem
 * `display: standalone`, `apps/app/public/manifest.webmanifest`). Na versão web em tela estreita, Conta ganha o card "Pôr o Clarevo na tela
 * inicial", em "Este aparelho", que abre uma folha curta: no Android, com o Chrome oferecendo a instalação (`beforeinstallprompt`), o botão
 * que abre a pergunta do próprio navegador; no iPhone, ou sem essa oferta, os passos. Some quando o Clarevo já abre pela tela inicial (modo
 * instalado), no computador (lá vale "Instalar no computador", na barra lateral, D-110) e no app nativo.
 *
 * Os mesmos passos e o mesmo aviso do que a versão web não faz estão no site (Use no navegador, "Use como app no celular"), lidos daqui.
 * Os nomes dos menus seguem os do Safari e do Chrome em português; como mudam um pouco com a versão, os passos dizem o caminho e a nota
 * avisa (D-136: as páginas de ajuda da Apple e do Google não puderam ser conferidas da rede da sessão).
 */

/** O aparelho, para escolher os passos: só pelo texto do navegador (user agent), sem outro dado do aparelho. */
export type HomeScreenPlatform = 'iphone' | 'android' | 'outro';

/**
 * O aparelho pelo texto do navegador: iPhone, iPad ou iPod (e o iPad que se apresenta como Mac, com toque, `maxTouchPoints` acima de 1)
 * pedem os passos do Safari; Android, os do Chrome; o resto, os dois.
 */
export function homeScreenPlatform(userAgent: string, maxTouchPoints = 0): HomeScreenPlatform {
  if (/\b(iPhone|iPad|iPod)\b/.test(userAgent)) return 'iphone';
  if (/\bMacintosh\b/.test(userAgent) && maxTouchPoints > 1) return 'iphone';
  if (/\bAndroid\b/.test(userAgent)) return 'android';
  return 'outro';
}

/**
 * Se o card aparece: só na versão web (`web`), em tela estreita (`wide` falso: no computador vale "Instalar no computador"), fora do modo
 * instalado (`standalone`: `display-mode: standalone` ou, no iPhone, `navigator.standalone`). Na demonstração também, para quem conhece o
 * app pelo celular.
 */
export function homeScreenCardShown({
  web,
  wide,
  standalone,
  platform,
}: {
  web: boolean;
  wide: boolean;
  standalone: boolean;
  /** Só no iPhone e no Android (revisão independente da D-136): no computador, uma janela estreita não é um celular. */
  platform: HomeScreenPlatform;
}): boolean {
  return web && !wide && !standalone && platform !== 'outro';
}

/** O que a folha mostra: o botão do navegador (Android com a oferta de instalar) ou os passos de cada aparelho. */
export function homeScreenSheetMode(platform: HomeScreenPlatform, canPrompt: boolean): 'botao' | 'passos' {
  return canPrompt && platform !== 'iphone' ? 'botao' : 'passos';
}

/** Os passos de cada aparelho, na ordem em que a folha e o site mostram. */
export const HOME_SCREEN_STEPS = {
  iphone: {
    title: 'No iPhone, pelo Safari',
    steps: [
      'Abra a versão web do Clarevo no Safari.',
      'Toque em Compartilhar, o quadrado com a seta para cima. Se ele não estiver à vista, toque antes nos três pontos.',
      'Escolha Adicionar à Tela de Início e confirme.',
    ],
  },
  android: {
    title: 'No Android, pelo Chrome',
    steps: [
      'Abra a versão web do Clarevo no Chrome.',
      'Toque no menu, os três pontos ao lado da barra de endereço.',
      'Escolha Instalar app ou Adicionar à tela inicial e confirme.',
    ],
  },
} as const;

/** Os aparelhos na ordem dos passos: o da pessoa primeiro; sem saber, o iPhone e depois o Android. */
export function homeScreenStepsOrder(platform: HomeScreenPlatform): readonly ('iphone' | 'android')[] {
  if (platform === 'iphone') return ['iphone'];
  if (platform === 'android') return ['android'];
  return ['iphone', 'android'];
}

export const HOME_SCREEN_TEXT = {
  /** O card de Conta, em "Este aparelho". */
  cardTitle: 'Pôr o Clarevo na tela inicial',
  cardHint: 'Abra o Clarevo pelo ícone, numa janela própria, como um app, com a mesma conta.',
  cardOpen: 'Ver como fazer',
  /** O nome do botão para o leitor de tela: começa pelo texto que aparece. */
  cardOpenA11y: 'Ver como fazer: pôr o Clarevo na tela inicial',
  /** A folha. */
  sheetTitle: 'Pôr o Clarevo na tela inicial',
  sheetIntro: 'O Clarevo no celular é esta versão web. Na tela inicial, ele abre pelo ícone, numa janela própria, como um app.',
  /** Android com a oferta do navegador: o botão abre a pergunta do próprio Chrome. */
  install: 'Instalar o Clarevo',
  installHint: 'O navegador pergunta se você quer instalar. Depois, o ícone aparece na tela inicial.',
  /** A pessoa aceitou na pergunta do navegador. */
  installDone: 'Pronto. O ícone do Clarevo aparece na tela inicial em instantes.',
  /** A pergunta do navegador não abriu (o navegador recusou abri-la): os passos ficam logo abaixo. Recusada pela pessoa, só os passos. */
  installFailed: 'A pergunta do navegador não abriu. Use os passos abaixo.',
  menuNote: 'Os nomes dos menus podem mudar um pouco com a versão do aparelho e do navegador.',
  /** O que a versão web não faz no celular, dito com calma (D-136). */
  limitsTitle: 'O que muda na versão web',
  limits: [
    'Os lembretes de vencimento não chegam na versão web. Para ter os vencimentos no calendário do celular, com um aviso no dia anterior, use "Adicionar ao calendário", em Contas a pagar.',
    'A nota fiscal pode ser lida pela câmera, quando o navegador permite, pelo PDF ou por uma foto da chave de acesso. No navegador, algumas notas não trazem o valor e a data: digite os do cupom.',
  ],
  close: 'Fechar',
} as const;
