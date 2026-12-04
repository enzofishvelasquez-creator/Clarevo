import { LEGAL_VERSION, legalVersionRequired, normalizeSiteUrl } from '@clarevo/core';
import { Platform } from 'react-native';

/**
 * Só para as capturas das lojas (`scripts/capturas-lojas.js`) e as imagens que montam a tela do app num aparelho desenhado (o gráfico do
 * Google Play e a imagem de compartilhamento do site, D-129): com esta marca na página, a demonstração esconde o selo "Demonstração" e a
 * linha "Fica só nesta demonstração", porque cada imagem já leva a nota "Dados fictícios" ou a legenda no próprio desenho. Nenhuma pessoa
 * tem essa marca: a demonstração aberta no navegador continua com o selo em toda tela. Lida uma vez, ao carregar o app.
 */
export const STORE_CAPTURE: boolean = Platform.OS === 'web' && (globalThis as { __clarevoCaptura?: unknown }).__clarevoCaptura === true;

/**
 * Só para o roteiro de telas (`scripts/e2e-web.js`, D-129): com `__clarevoTesteCompra` na página (o endereço do site que os links dos Termos
 * e da Política usam no roteiro), a tela Assinatura da demonstração mostra o que uma conta de verdade vê na web: com `?assinar=teste`, a área
 * de compra (os textos do cartão e do Pix, os botões e os links), e sem ele, a frase da compra fechada. É o único jeito de o roteiro, que só
 * abre a demonstração, conferir o que a pessoa lê antes de pagar. Nenhuma pessoa tem essa marca: a demonstração continua sem botão de
 * assinar nem de pagar (D-125a), e na demonstração os botões não chamam servidor nenhum (o repositório em memória responde "indisponível").
 * Lida uma vez, ao carregar o app.
 */
const previewSite = (globalThis as { __clarevoTesteCompra?: unknown }).__clarevoTesteCompra;
export const PURCHASE_PREVIEW_SITE: string | null = Platform.OS === 'web' && typeof previewSite === 'string' ? normalizeSiteUrl(previewSite) : null;
/**
 * Com `__clarevoTesteCompra = 'sem-site'`, o roteiro vê a tela Assinatura como uma conta de verdade a veria num app publicado sem o endereço
 * do site (A7, D-138): sem os botões de assinar, com a frase calma no lugar.
 */
export const PURCHASE_PREVIEW_NO_SITE = 'sem-site';
export const PURCHASE_PREVIEW: boolean = PURCHASE_PREVIEW_SITE !== null || (Platform.OS === 'web' && previewSite === PURCHASE_PREVIEW_NO_SITE);

/**
 * Só para o roteiro de telas (`scripts/e2e-web.js`, A10, D-138): com `__clarevoTesteAceite` na página (o endereço do site que os links usam
 * no roteiro), a demonstração pede o aceite da Versão 2 dos termos e da política como uma conta de verdade com a Versão 1 aceita o verá no
 * dia em que o interruptor (`LEGAL_VERSION_2_ON`, `packages/core/src/aceite.ts`) for ligado. É o jeito de o roteiro conferir a tela antes
 * do dia, sem ligar o interruptor. Nenhuma pessoa tem essa marca: a demonstração nunca mostra o aceite. Lida uma vez, ao carregar o app.
 */
const legalPreviewSite = (globalThis as { __clarevoTesteAceite?: unknown }).__clarevoTesteAceite;
export const LEGAL_PREVIEW_SITE: string | null =
  Platform.OS === 'web' && typeof legalPreviewSite === 'string' ? normalizeSiteUrl(legalPreviewSite) : null;
export const LEGAL_PREVIEW: boolean = LEGAL_PREVIEW_SITE !== null;

/** A versão dos termos que o aviso de aceite pede: a do interruptor (`LEGAL_VERSION`) e, no roteiro de telas (`LEGAL_PREVIEW`), a 2. */
export const LEGAL_REQUIRED_VERSION: number = LEGAL_PREVIEW ? legalVersionRequired(true) : LEGAL_VERSION;
