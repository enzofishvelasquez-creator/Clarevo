/**
 * A cara de cada categoria (D-139, redesenho de 10/12/2026): um ícone e um tom, para a categoria ser reconhecida antes de ser lida, no
 * Anotar gasto e nas linhas dos registros. O núcleo só diz o nome do ícone e o tom; o app desenha o ícone (lib/lucide.ts) e tira as duas
 * cores do tom da paleta do tema (`categoryTonesFor`, em apps/app/src/theme/palettes.ts), com o contraste conferido nos dois temas.
 *
 * Os tons são suaves e nenhum é vermelho: categoria não é alerta (nada de cor de perigo para gasto, nem de verde como sinal de ganho no
 * recebimento; o verde é só o de Mercado, Salário e Vendas, como uma cor entre as outras).
 */
import { BUSINESS_CATEGORIES } from './business-categories';
import { CATEGORIES } from './records';

export const CATEGORY_TONES = ['azul', 'verde', 'ciano', 'rosa', 'roxo', 'ambar', 'oliva', 'cinza'] as const;
export type CategoryTone = (typeof CATEGORY_TONES)[number];

/** Os ícones das categorias, pelo nome do componente em `lucide-react-native` (o app os lista em lib/lucide.ts). */
export const CATEGORY_ICONS = [
  'House',
  'ShoppingCart',
  'Bus',
  'HeartPulse',
  'GraduationCap',
  'Ticket',
  'CreditCard',
  'Briefcase',
  'Sparkles',
  'RotateCcw',
  'Package',
  'Wrench',
  'Fuel',
  'Users',
  'Landmark',
  'Store',
  'Zap',
  'Percent',
  'Megaphone',
  'Calculator',
  'Clock',
  'Ellipsis',
  'HandCoins',
  'Laptop',
  'ShoppingBag',
  'Handshake',
  'CirclePlus',
  'Banknote',
  'CircleDashed',
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export interface CategoryLook {
  icon: CategoryIcon;
  tone: CategoryTone;
}

/** Sem categoria: o círculo tracejado, em cinza. */
export const NO_CATEGORY_LOOK: CategoryLook = { icon: 'CircleDashed', tone: 'cinza' };

const LOOKS: Readonly<Record<string, CategoryLook>> = {
  // Gastos do Pessoal e da Família
  Moradia: { icon: 'House', tone: 'azul' },
  Mercado: { icon: 'ShoppingCart', tone: 'verde' },
  Transporte: { icon: 'Bus', tone: 'ciano' },
  Saúde: { icon: 'HeartPulse', tone: 'rosa' },
  Educação: { icon: 'GraduationCap', tone: 'roxo' },
  Lazer: { icon: 'Ticket', tone: 'ambar' },
  'Crédito e parcelas': { icon: 'CreditCard', tone: 'cinza' },
  // Recebimentos do Pessoal e da Família
  Salário: { icon: 'Briefcase', tone: 'verde' },
  'Renda extra': { icon: 'Sparkles', tone: 'oliva' },
  Reembolso: { icon: 'RotateCcw', tone: 'ciano' },
  // Saídas do negócio
  'Material e mercadoria': { icon: 'Package', tone: 'ambar' },
  'Peças e ferramentas': { icon: 'Wrench', tone: 'cinza' },
  'Combustível e transporte': { icon: 'Fuel', tone: 'ciano' },
  'Funcionários e ajudantes': { icon: 'Users', tone: 'roxo' },
  'Impostos e DAS': { icon: 'Landmark', tone: 'azul' },
  'Aluguel do ponto': { icon: 'Store', tone: 'azul' },
  'Contas do ponto': { icon: 'Zap', tone: 'ambar' },
  'Taxas e maquininha': { icon: 'Percent', tone: 'rosa' },
  Divulgação: { icon: 'Megaphone', tone: 'rosa' },
  'Contabilidade e sistemas': { icon: 'Calculator', tone: 'roxo' },
  'Juros e multas': { icon: 'Clock', tone: 'cinza' },
  'Outras saídas': { icon: 'Ellipsis', tone: 'cinza' },
  'Parcela de empréstimo': { icon: 'HandCoins', tone: 'cinza' },
  Equipamento: { icon: 'Laptop', tone: 'ciano' },
  // Entradas do negócio
  Vendas: { icon: 'ShoppingBag', tone: 'verde' },
  Serviços: { icon: 'Handshake', tone: 'oliva' },
  'Outras entradas': { icon: 'CirclePlus', tone: 'azul' },
  'Empréstimo recebido': { icon: 'Banknote', tone: 'cinza' },
};

/**
 * Ícone e tom de uma categoria. Sem categoria, o tracejado. Um nome que não é de nenhuma lista (uma categoria antiga, de antes de uma
 * troca de nomes) fica com o ícone de "Outras", em cinza: nunca some nem quebra a tela.
 */
export function categoryLook(category: string | null | undefined): CategoryLook {
  if (category == null) return NO_CATEGORY_LOOK;
  return LOOKS[category] ?? { icon: 'Ellipsis', tone: 'cinza' };
}

/** Todas as categorias de escolha, de todos os espaços (para o teste conferir que cada uma tem a sua cara). */
export const ALL_CHOOSABLE_CATEGORIES: readonly string[] = [
  ...CATEGORIES.despesa,
  ...CATEGORIES.receita,
  ...BUSINESS_CATEGORIES.despesa,
  ...BUSINESS_CATEGORIES.receita,
];

/** As categorias com uma cara própria (o teste confere que não sobra nenhuma e que nenhuma fica sem). */
export const CATEGORY_LOOK_NAMES: readonly string[] = Object.keys(LOOKS);
