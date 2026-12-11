/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ALL_CHOOSABLE_CATEGORIES,
  CATEGORY_ICONS,
  CATEGORY_LOOK_NAMES,
  CATEGORY_TONES,
  CONTRAST_TEXT,
  NO_CATEGORY_LOOK,
  categoryLook,
  contrastRatio,
  hexToRgb,
  relativeLuminance,
} from '../src';
import { categoryTonesFor, darkColors, lightColors } from '../../../apps/app/src/theme/palettes';

/**
 * A cara das categorias (D-139): cada categoria que a pessoa escolhe tem um ícone e um tom; o app tem o ícone na lista dele e as duas
 * cores de cada tom passam no contraste de texto, nos dois temas.
 */
const ratio = (a: string, b: string) => contrastRatio(hexToRgb(a), hexToRgb(b));
/** O matiz (0 a 360) de uma cor #RRGGBB; null para cinza puro. */
function hueOf(hex: string): number | null {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return null;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const LUCIDE = readFileSync(fileURLToPath(new URL('../../../apps/app/src/lib/lucide.ts', import.meta.url)), 'utf8');

describe('a cara das categorias', () => {
  it('toda categoria que se escolhe tem a sua, e não sobra nenhuma', () => {
    expect([...CATEGORY_LOOK_NAMES].sort()).toEqual([...new Set(ALL_CHOOSABLE_CATEGORIES)].sort());
    for (const name of ALL_CHOOSABLE_CATEGORIES) {
      const look = categoryLook(name);
      expect(CATEGORY_ICONS, name).toContain(look.icon);
      expect(CATEGORY_TONES, name).toContain(look.tone);
    }
  });

  it('sem categoria e categoria desconhecida ficam em cinza, sem quebrar', () => {
    expect(categoryLook(null)).toEqual(NO_CATEGORY_LOOK);
    expect(categoryLook('Algo que não existe')).toEqual({ icon: 'Ellipsis', tone: 'cinza' });
  });

  it('nenhum tom é vermelho: categoria não é alerta', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const [tone, c] of Object.entries(categoryTonesFor(scheme).tones)) {
        // O matiz do ícone fica longe do vermelho (de 340° a 20°): o rosa é magenta (cerca de 330°) e o âmbar é laranja-escuro (cerca de 36°).
        const hue = hueOf(c.ink);
        expect(hue === null || (hue > 25 && hue < 335), `${scheme}.${tone} ${hue}`).toBe(true);
      }
    }
  });

  it('cada ícone está na lista de ícones do app', () => {
    for (const icon of CATEGORY_ICONS) expect(LUCIDE, icon).toMatch(new RegExp(`\\b${icon}\\b`));
  });

  it('o contraste passa nos dois temas: ícone sobre o fundo do tom, sobre o cartão e o ícone da categoria escolhida', () => {
    for (const [scheme, colors] of [['light', lightColors], ['dark', darkColors]] as const) {
      const { tones, onInk } = categoryTonesFor(scheme);
      expect(Object.keys(tones).sort()).toEqual([...CATEGORY_TONES].sort());
      for (const [tone, c] of Object.entries(tones)) {
        expect(ratio(c.ink, c.tint), `${scheme}.${tone} ink/tint`).toBeGreaterThanOrEqual(CONTRAST_TEXT);
        expect(ratio(c.ink, colors.surface), `${scheme}.${tone} ink/surface`).toBeGreaterThanOrEqual(CONTRAST_TEXT);
        expect(ratio(onInk, c.ink), `${scheme}.${tone} onInk/ink`).toBeGreaterThanOrEqual(CONTRAST_TEXT);
        // O fundo do tom é mais claro que o ícone no claro e mais escuro no escuro.
        const lighter = relativeLuminance(hexToRgb(c.tint)) > relativeLuminance(hexToRgb(c.ink));
        expect(lighter, `${scheme}.${tone}`).toBe(scheme === 'light');
      }
    }
  });
});
