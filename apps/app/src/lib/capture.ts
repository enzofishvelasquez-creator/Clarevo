import { DEMO_TODAY, LEGAL_NEXT, LEGAL_NOTICE_DAYS, addDays, legalNextVersion, normalizeSiteUrl, type LegalNextVersion } from '@clarevo/core';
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
 * Só para o roteiro de telas (`scripts/e2e-web.js`, A10, D-138): com `__clarevoTesteAceite` na página (o endereço do site que os links
 * usam no roteiro) e `__clarevoTesteFase` (`'aviso'` ou `'vigente'`), a demonstração faz de conta que as duas datas da Versão 2
 * (`LEGAL_V2_NOTICE_ON` e `LEGAL_V2_EFFECTIVE_ON`, `packages/core/src/aceite.ts`) estão marcadas em volta do dia da demonstração: na fase
 * do aviso, o aviso no Resumo; na da vigência, o aceite da Versão 2, assim que o banco também disser (o roteiro muda o `current` do
 * repositório em memória, como a migração 0057). É o jeito de o roteiro conferir as duas fases antes do dia, sem marcar as datas. Sem as
 * duas marcas, a demonstração nunca mostra nada disso. Nenhuma pessoa tem essas marcas. Lidas uma vez, ao carregar o app.
 */
const legalPreviewSite = (globalThis as { __clarevoTesteAceite?: unknown }).__clarevoTesteAceite;
const legalPreviewPhase = (globalThis as { __clarevoTesteFase?: unknown }).__clarevoTesteFase;
export const LEGAL_PREVIEW_SITE: string | null =
  Platform.OS === 'web' && typeof legalPreviewSite === 'string' && (legalPreviewPhase === 'aviso' || legalPreviewPhase === 'vigente')
    ? normalizeSiteUrl(legalPreviewSite)
    : null;
export const LEGAL_PREVIEW: boolean = LEGAL_PREVIEW_SITE !== null;

/** As datas da Versão 2 que o app usa: as do núcleo (`LEGAL_NEXT`) e, no roteiro de telas (`LEGAL_PREVIEW`), as da fase marcada. */
export const APP_LEGAL_NEXT: LegalNextVersion | null = !LEGAL_PREVIEW
  ? LEGAL_NEXT
  : legalPreviewPhase === 'aviso'
    ? legalNextVersion(DEMO_TODAY, addDays(DEMO_TODAY, LEGAL_NOTICE_DAYS))
    : legalNextVersion(addDays(DEMO_TODAY, -LEGAL_NOTICE_DAYS), DEMO_TODAY);
