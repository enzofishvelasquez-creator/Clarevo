/**
 * Contraste de cor (WCAG 2.2, critérios 1.4.3 e 1.4.11) dos pares de texto e fundo do tema (D-062 item 5, `docs/19`).
 * Metas: 4,5:1 para texto normal, 3:1 para texto grande (24 px, ou 18,66 px em negrito), ícones e contornos de campos.
 * A razão é a do WCAG: (L1 + 0,05) / (L2 + 0,05), com L a luminância relativa em sRGB. Cores com transparência (o botão
 * desabilitado fica com 65% de opacidade) são compostas sobre o que está atrás antes da conta.
 * A tabela `THEME_CONTRAST_PAIRS` lista cada par de cor realmente usado nas telas (conferido na demonstração, em todas as
 * telas, e nos estados que a demonstração não mostra: erro, foco, desabilitado, pressionado). Os testes leem as duas paletas de
 * `apps/app/src/theme/palettes.ts` (claro e escuro, D-096), então trocar uma cor sem rever o contraste quebra o teste.
 */

export type Rgb = readonly [number, number, number];

/** Meta para texto normal (WCAG 1.4.3). */
export const CONTRAST_TEXT = 4.5;
/** Meta para texto grande, ícones e contornos de campos (WCAG 1.4.3 e 1.4.11). */
export const CONTRAST_LARGE = 3;

const HEX = /^#([0-9a-fA-F]{6})$/;

/** "#2457F5" em [36, 87, 245]. Só o formato de seis dígitos, que é o do tema. */
export function hexToRgb(hex: string): Rgb {
  const m = HEX.exec(hex);
  if (!m) throw new Error(`cor inválida: ${hex}`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Cor `fg` com opacidade `alpha` (0 a 1) sobre `bg`. */
export function blendOver(fg: Rgb, bg: Rgb, alpha: number): Rgb {
  const mix = (a: number, b: number) => a * alpha + b * (1 - alpha);
  return [mix(fg[0], bg[0]), mix(fg[1], bg[1]), mix(fg[2], bg[2])];
}

/** Luminância relativa (WCAG), de 0 (preto) a 1 (branco). */
export function relativeLuminance(c: Rgb): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
}

/** Razão de contraste entre duas cores, de 1 a 21. */
export function contrastRatio(a: Rgb | string, b: Rgb | string): number {
  const la = relativeLuminance(typeof a === 'string' ? hexToRgb(a) : a);
  const lb = relativeLuminance(typeof b === 'string' ? hexToRgb(b) : b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Texto grande pelo WCAG: 24 px ou mais, ou 18,66 px (14 pt) ou mais em negrito. */
export function isLargeText(sizePx: number, bold: boolean): boolean {
  return sizePx >= 24 || (bold && sizePx >= 18.66);
}

/** A meta que vale para um par: 4,5 para texto normal, 3 para texto grande, ícone ou contorno. */
export function contrastTarget(kind: ContrastKind): number {
  return kind === 'texto' ? CONTRAST_TEXT : CONTRAST_LARGE;
}

export type ContrastKind = 'texto' | 'texto grande' | 'ícone' | 'contorno';

export interface ContrastPair {
  /** Onde o par aparece, em poucas palavras. */
  use: string;
  /** Nome de uma cor do tema (`colors.*`) ou uma cor literal ("#E6EBF5") usada direto no código. */
  fg: string;
  bg: string;
  kind: ContrastKind;
  /**
   * Opacidade do elemento inteiro (texto e fundo juntos) sobre `behind`: o botão desabilitado usa 0,65 sobre o cartão.
   * `behind` é o que está atrás do elemento (nome de cor do tema).
   */
  opacity?: number;
  behind?: string;
  /** Par que não chega à meta, com o motivo (só estados desabilitados, que o WCAG 1.4.3 dispensa, e o segmento "em aberto" com rótulo). */
  exception?: string;
}

const DISABLED_EXEMPT = 'Componente desabilitado: o WCAG 1.4.3 não pede contraste mínimo; o estado também é dito pelo leitor de tela.';

/** Pares de cor do tema e onde cada um é usado. A conta é de `contrastOfPair`. */
export const THEME_CONTRAST_PAIRS: readonly ContrastPair[] = [
  // Texto sobre fundos claros
  { use: 'Texto principal sobre cartão branco', fg: 'text', bg: 'surface', kind: 'texto' },
  { use: 'Texto principal sobre o fundo da tela', fg: 'text', bg: 'background', kind: 'texto' },
  { use: 'Texto escuro sobre o lima (selo "Demonstração", pílulas, cartões de Aprender), nos dois temas', fg: 'textOnAccent', bg: 'accent', kind: 'texto' },
  { use: 'Texto principal sobre o fundo do resumo de explicação', fg: 'text', bg: 'accentTint', kind: 'texto' },
  { use: 'Texto principal sobre azul claro (aviso informativo, chip, aba ativa)', fg: 'text', bg: 'brandTint', kind: 'texto' },
  { use: 'Texto principal sobre o trilho do seletor "Por registro | Por categoria"', fg: 'text', bg: 'muted', kind: 'texto' },
  { use: 'Texto principal sobre o fundo de confirmação', fg: 'text', bg: 'successTint', kind: 'texto' },
  { use: 'Texto principal sobre o botão suave pressionado', fg: 'text', bg: 'brandTintPressed', kind: 'texto' },
  { use: 'Texto principal sobre o selo de linha sem importar (divisória)', fg: 'text', bg: 'border', kind: 'texto' },
  { use: 'Texto principal sobre o aviso de erro', fg: 'text', bg: 'errorTint', kind: 'texto' },
  { use: 'Texto secundário sobre cartão branco (legendas, dicas)', fg: 'textSecondary', bg: 'surface', kind: 'texto' },
  { use: 'Texto secundário sobre o fundo da tela', fg: 'textSecondary', bg: 'background', kind: 'texto' },
  { use: 'Texto secundário sobre azul claro', fg: 'textSecondary', bg: 'brandTint', kind: 'texto' },
  { use: 'Texto secundário sobre o fundo do resumo de explicação', fg: 'textSecondary', bg: 'accentTint', kind: 'texto' },
  { use: 'Texto secundário sobre o aviso de erro', fg: 'textSecondary', bg: 'errorTint', kind: 'texto' },
  { use: 'Texto de exemplo (placeholder) sobre campo branco', fg: 'placeholder', bg: 'surface', kind: 'texto' },
  { use: 'Texto de exemplo (placeholder) sobre campo com erro', fg: 'placeholder', bg: 'errorTint', kind: 'texto' },
  // Azul como texto (brandText; no claro, o mesmo azul da marca)
  { use: 'Links e botões suaves sobre cartão branco', fg: 'brandText', bg: 'surface', kind: 'texto' },
  { use: 'Links e "Voltar" sobre o fundo da tela', fg: 'brandText', bg: 'background', kind: 'texto' },
  { use: 'Botão suave, chip selecionado e aba ativa (azul sobre azul claro)', fg: 'brandText', bg: 'brandTint', kind: 'texto' },
  { use: 'Azul sobre o fundo do resumo de explicação ("O que é isso?")', fg: 'brandText', bg: 'accentTint', kind: 'texto' },
  { use: 'Azul sobre o botão suave pressionado', fg: 'brandText', bg: 'brandTintPressed', kind: 'texto' },
  { use: 'Valor do plano Individual sobre o azul claro', fg: 'brandTextDeep', bg: 'brandTint', kind: 'texto grande' },
  { use: '"Ler a explicação completa" sobre o fundo do resumo de explicação', fg: 'brandTextDeep', bg: 'accentTint', kind: 'texto' },
  { use: 'Iniciais e espaço (Pessoal ou Família) em azul sobre a pílula branca do cabeçalho', fg: 'brand', bg: 'surfaceOnBrand', kind: 'texto' },
  { use: 'Azul sobre o botão suave dentro de um cartão azul (reserva, plano de guardar)', fg: 'brand', bg: 'onBrandSoft', kind: 'texto' },
  // Texto sobre o azul
  { use: 'Texto branco sobre o azul (cabeçalho, botão principal)', fg: 'textOnBrand', bg: 'brand', kind: 'texto' },
  { use: 'Texto branco sobre o botão principal pressionado', fg: 'textOnBrand', bg: 'brandPressed', kind: 'texto' },
  { use: 'Texto branco sobre o trilho do seletor Pessoal | Família e os blocos Recebido e Pago (computador)', fg: 'textOnBrand', bg: 'brandDeep', kind: 'texto' },
  { use: 'Legenda clara sobre o azul ("Recebido menos pago até 07/10")', fg: 'textOnBrandSoft', bg: 'brand', kind: 'texto' },
  { use: 'Legenda clara sobre o trilho do seletor e os blocos Recebido e Pago', fg: 'textOnBrandSoft', bg: 'brandDeep', kind: 'texto' },
  { use: 'Legenda clara sobre o bloco Recebido ou Pago com o mouse em cima (computador)', fg: 'textOnBrandSoft', bg: 'brandPressed', kind: 'texto' },
  { use: 'Valor grande em branco sobre o azul (diferença do mês)', fg: 'textOnBrand', bg: 'brand', kind: 'texto grande' },
  // Avisos e valores
  { use: 'Mensagem de erro de campo e botão "Excluir"', fg: 'error', bg: 'surface', kind: 'texto' },
  { use: 'Aviso de erro', fg: 'error', bg: 'errorTint', kind: 'texto' },
  { use: 'Valor recebido (verde) sobre cartão branco', fg: 'success', bg: 'surface', kind: 'texto' },
  { use: 'Aviso de confirmação ("Gasto salvo")', fg: 'successText', bg: 'successTint', kind: 'texto' },
  // Ícones e contornos (3:1)
  { use: 'Ícone azul sobre o quadrado azul claro (linha de gasto, atalhos)', fg: 'brandText', bg: 'brandTint', kind: 'ícone' },
  { use: 'Ícone escuro sobre o lima (tour, meta alcançada, passo feito)', fg: 'textOnAccent', bg: 'accent', kind: 'ícone' },
  { use: 'Ícone sobre o lima claro (atalho de calculadora, plano Família)', fg: 'text', bg: 'accentTint', kind: 'ícone' },
  { use: 'Barra de progresso e linha de gráfico sobre o cartão', fg: 'brandMark', bg: 'surface', kind: 'ícone' },
  { use: 'Barra de progresso sobre o trilho azul claro', fg: 'brandMark', bg: 'brandTint', kind: 'ícone' },
  { use: '"Já pago" e "Aportado" (parte sólida) sobre o trilho azul claro', fg: 'brandMarkDeep', bg: 'brandTint', kind: 'ícone' },
  { use: '"Aportado" (parte sólida) sobre o cartão', fg: 'brandMarkDeep', bg: 'surface', kind: 'ícone' },
  { use: 'Ícone verde sobre o quadrado verde claro (linha de recebimento)', fg: 'success', bg: 'successTint', kind: 'ícone' },
  { use: 'Ícone cinza (setas "›", lupa) sobre cartão branco', fg: 'textSecondary', bg: 'surface', kind: 'ícone' },
  { use: 'Ícone branco sobre o azul (voltar, olho, mês anterior)', fg: 'textOnBrand', bg: 'brand', kind: 'ícone' },
  { use: 'Contorno de campo e de chip sobre cartão branco', fg: 'borderStrong', bg: 'surface', kind: 'contorno' },
  { use: 'Contorno de campo sobre o fundo da tela', fg: 'borderStrong', bg: 'background', kind: 'contorno' },
  { use: 'Contorno de campo com erro sobre o fundo de erro', fg: 'error', bg: 'errorTint', kind: 'contorno' },
  { use: 'Anel de foco azul sobre cartão branco', fg: 'brandText', bg: 'surface', kind: 'contorno' },
  { use: 'Anel de foco azul sobre o fundo da tela', fg: 'brandText', bg: 'background', kind: 'contorno' },
  { use: 'Anel de foco azul sobre o azul claro (aba ativa)', fg: 'brandText', bg: 'brandTint', kind: 'contorno' },
  { use: 'Anel de foco azul da marca sobre o lima (cartões de Aprender)', fg: 'brand', bg: 'accent', kind: 'contorno' },
  { use: 'Contorno azul do chip, da caixa e do interruptor marcados sobre o cartão', fg: 'brandText', bg: 'surface', kind: 'contorno' },
  { use: 'Anel de foco lima sobre o azul (cabeçalho)', fg: 'accent', bg: 'brand', kind: 'contorno' },
  { use: 'Anel de foco lima sobre o trilho do seletor', fg: 'accent', bg: 'brandDeep', kind: 'contorno' },
  { use: 'Anel de foco lima sobre o bloco Recebido ou Pago com o mouse em cima', fg: 'accent', bg: 'brandPressed', kind: 'contorno' },
  { use: 'Campo em foco: contorno escuro sobre cartão branco', fg: 'text', bg: 'surface', kind: 'contorno' },
  // Estados desabilitados e o segmento em aberto
  {
    use: 'Botão principal desabilitado (65% de opacidade sobre o cartão)',
    fg: 'textOnBrand',
    bg: 'brand',
    kind: 'texto',
    opacity: 0.65,
    behind: 'surface',
    exception: DISABLED_EXEMPT,
  },
  {
    use: 'Botão suave desabilitado (65% de opacidade sobre o cartão)',
    fg: 'brandText',
    bg: 'brandTint',
    kind: 'texto',
    opacity: 0.65,
    behind: 'surface',
    exception: DISABLED_EXEMPT,
  },
  {
    use: 'Seta de mês indisponível no cabeçalho (35% de opacidade sobre o azul)',
    fg: 'textOnBrand',
    bg: 'brand',
    kind: 'ícone',
    opacity: 0.35,
    behind: 'brand',
    exception: DISABLED_EXEMPT,
  },
  {
    use: 'Segmento "em aberto" das barras (azul claro sobre branco), sempre com rótulo e listras',
    fg: 'brandSoft',
    bg: 'surface',
    kind: 'ícone',
    exception: 'Gráfico que nunca depende só da cor: o segmento tem listras e o valor escrito ao lado (WCAG 1.4.1 e 1.4.11).',
  },
];

/** A cor de um par: nome do tema, ou a cor literal quando começa com "#". */
function colorOf(colors: Readonly<Record<string, string>>, name: string): Rgb {
  if (name.startsWith('#')) return hexToRgb(name);
  const hex = colors[name];
  if (!hex) throw new Error(`cor do tema não encontrada: ${name}`);
  return hexToRgb(hex);
}

/** Razão de contraste de um par, com a opacidade do elemento (se houver) composta sobre o que está atrás. */
export function contrastOfPair(colors: Readonly<Record<string, string>>, pair: ContrastPair): number {
  const fg = colorOf(colors, pair.fg);
  const bg = colorOf(colors, pair.bg);
  if (pair.opacity === undefined) return contrastRatio(fg, bg);
  // O elemento inteiro (texto e fundo) é composto sobre o que está atrás: cada cor vira `opacidade × cor + (1 − opacidade) × atrás`.
  const behind = colorOf(colors, pair.behind ?? 'background');
  return contrastRatio(blendOver(fg, behind, pair.opacity), blendOver(bg, behind, pair.opacity));
}

/** "rgba(29,43,84,0.9)" em cor e opacidade (o formato das cores translúcidas das paletas, sem espaços). */
export function parseRgba(value: string): { rgb: Rgb; alpha: number } {
  const m = /^rgba\((\d+),(\d+),(\d+),(0?\.\d+|1|0)\)$/.exec(value);
  if (!m) throw new Error(`cor translúcida inválida: ${value}`);
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (r > 255 || g > 255 || b > 255) throw new Error(`cor translúcida inválida: ${value}`);
  return { rgb: [r, g, b], alpha: Number(m[4]) };
}

/**
 * Contraste de `fg` sobre uma camada translúcida (`glass`, rgba) com QUALQUER conteúdo por trás (D-138, a barra de baixo flutuante): o
 * conteúdo que rola por baixo da barra pode ser um cartão azul, uma foto ou o branco. A cor que se vê é `alpha × vidro + (1 − alpha) ×
 * conteúdo`, canal a canal, e a luminância cresce com cada canal: as cores possíveis vão do vidro sobre o preto ao vidro sobre o branco,
 * passando por toda luminância entre as duas. O pior caso é a ponta mais perto da luminância de `fg` (ou 1:1, se `fg` cai entre as duas).
 * O desfoque e a saturação do `backdrop-filter` só misturam e realçam o que está por trás, sem sair do intervalo de preto a branco: a conta
 * continua valendo.
 */
export function worstContrastOverGlass(fg: string, glass: string): number {
  const { rgb, alpha } = parseRgba(glass);
  const lf = relativeLuminance(hexToRgb(fg));
  const low = relativeLuminance(blendOver(rgb, [0, 0, 0], alpha));
  const high = relativeLuminance(blendOver(rgb, [255, 255, 255], alpha));
  if (lf < low) return (low + 0.05) / (lf + 0.05);
  if (lf > high) return (lf + 0.05) / (high + 0.05);
  return 1;
}

/** Um par de cor sobre o vidro da barra flutuante (`glass`, nome de uma cor translúcida do tema). */
export interface GlassContrastPair {
  use: string;
  fg: string;
  glass: string;
  kind: ContrastKind;
}

/**
 * O que fica direto sobre o vidro da barra de baixo flutuante (D-138). A aba marcada tem a pílula `brandTint` opaca por baixo do ícone e
 * do rótulo (o par "aba ativa" de `THEME_CONTRAST_PAIRS`), então não depende do que está por trás.
 */
export const GLASS_CONTRAST_PAIRS: readonly GlassContrastPair[] = [
  { use: 'Rótulo das abas não marcadas sobre a barra translúcida, com qualquer conteúdo por trás', fg: 'textSecondary', glass: 'barGlass', kind: 'texto' },
  { use: 'Ícone das abas não marcadas sobre a barra translúcida', fg: 'textSecondary', glass: 'barGlass', kind: 'ícone' },
  { use: 'Anel de foco azul sobre a barra translúcida', fg: 'brandText', glass: 'barGlass', kind: 'contorno' },
];

export interface ContrastResult {
  pair: ContrastPair;
  ratio: number;
  target: number;
  ok: boolean;
}

/** Todos os pares com a razão, a meta e se passa (os que têm `exception` aparecem com `ok` falso se não chegam à meta). */
export function checkThemeContrast(colors: Readonly<Record<string, string>>, pairs: readonly ContrastPair[] = THEME_CONTRAST_PAIRS): ContrastResult[] {
  return pairs.map((pair) => {
    const ratio = contrastOfPair(colors, pair);
    const target = contrastTarget(pair.kind);
    return { pair, ratio, target, ok: ratio >= target };
  });
}
