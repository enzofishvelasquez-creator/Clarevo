import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Vidro da barra de baixo flutuante (D-138): fundo translúcido com desfoque por trás, como a barra nova do Instagram. Só na web, onde o
 * navegador desfoca (`backdrop-filter`, que o React Native Web passa adiante com o prefixo `-webkit-` do Safari). A barra fica opaca
 * (`colors.surface`):
 * - com "reduzir transparência" (`prefers-reduced-transparency: reduce`), lida de novo quando a pessoa muda a preferência com o app aberto;
 * - no navegador sem `backdrop-filter`: sem desfoque, o texto de trás apareceria riscado por baixo dos rótulos;
 * - no app nativo, adormecido desde a D-136: sem o `expo-blur` (nenhuma dependência nova), o mesmo motivo. Assim, o "Reduzir
 *   transparência" do iPhone também deixa a barra opaca, porque ela já é.
 */
export const REDUCED_TRANSPARENCY_QUERY = '(prefers-reduced-transparency: reduce)';

/** O navegador desfoca o que está por trás de um elemento? */
export function backdropFilterSupported(): boolean {
  try {
    return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));
  } catch {
    return false;
  }
}

function reducedTransparencyMedia(): MediaQueryList | null {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED_TRANSPARENCY_QUERY) : null;
  } catch {
    return null;
  }
}

/** A barra usa o vidro (translúcido, com desfoque)? Falso fora da web, com "reduzir transparência" ou sem `backdrop-filter`. */
export function useBarGlass(): boolean {
  const web = Platform.OS === 'web';
  const [reduced, setReduced] = useState(() => (web ? (reducedTransparencyMedia()?.matches ?? false) : true));
  useEffect(() => {
    if (!web) return;
    const media = reducedTransparencyMedia();
    if (!media) return;
    const update = () => setReduced(media.matches);
    // Safari antes do 14 só tem addListener.
    if (media.addEventListener) media.addEventListener('change', update);
    else media.addListener?.(update);
    update();
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', update);
      else media.removeListener?.(update);
    };
  }, [web]);
  return web && !reduced && backdropFilterSupported();
}
