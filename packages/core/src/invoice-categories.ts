import type { Invoice } from './cards';
import { mixLabel } from './cards';
import { formatTenths } from './learn/format';
import { sharesCents } from './learn/math';
import type { Cents } from './money';
import { formatBRL } from './money';

/**
 * "Por categoria" na fatura do cartão (D-135, item 1 do estudo de 01/12/2026: "a fatura agrupada por categoria"). Nenhuma conta nova:
 * as linhas são as de `Invoice.mix`, a composição do total por categoria que já divide o pagamento da fatura em Pago e nas Análises
 * (cada estorno abate a categoria dele; o crédito levado é abatido na proporção; o saldo anterior entra com a composição do que ficou
 * sem pagar na fatura anterior; os encargos ficam em "Encargos do cartão" e o que não tem categoria, em "Sem categoria", por último).
 * A soma dos valores é o total da fatura, e a dos percentuais, 100% (décimos pelo maior resto, como em "Por categoria" de Pago). A
 * ordem é a de `mix`: do maior valor para o menor, com "Sem categoria" por último, a mesma das Análises (é para onde foi o gasto, não
 * nota nem ranking).
 *
 * Quando aparece (`invoiceCategoryBlock`): só na fatura com alguma compra (parcela) e total maior que zero. A fatura só de encargos ou
 * só do saldo anterior, a zerada por estorno e a vazia ficam sem o bloco: uma barra só repetiria "Como o total é formado".
 */
export interface InvoiceCategoryShare {
  /** Chave estável: "encargos", "sem-categoria" ou "c:<categoria>". */
  key: string;
  /** null em "Sem categoria" e em "Encargos do cartão". */
  category: string | null;
  charges: boolean;
  /** "Lazer", "Encargos do cartão" ou "Sem categoria". */
  label: string;
  cents: Cents;
  /** Décimos de por cento do total da fatura; a soma de todas as linhas é 1.000. */
  tenths: number;
  /** "72,7%" */
  percentText: string;
  /** "R$ 400,00 · 72,7%" */
  valueText: string;
  /** "Lazer, R$ 400,00, 72,7% da fatura" (o app mascara com "Ocultar valores"). */
  a11yLabel: string;
}

export const INVOICE_CATEGORY_TEXT = {
  title: 'Por categoria',
  /** Nome acessível da lista (na web, o leitor de tela diz quantas linhas há). */
  listA11y: 'Fatura por categoria',
  note: 'A soma é o total da fatura. Cada estorno abate a categoria dele, e os encargos ficam numa linha própria.',
  valueText: (cents: Cents, percentText: string): string => `${formatBRL(cents)} · ${percentText}`,
  a11y: (label: string, cents: Cents, percentText: string): string => `${label}, ${formatBRL(cents)}, ${percentText} da fatura`,
} as const;

/** As linhas de "Por categoria" da fatura, na ordem de `mix`; vazio quando a fatura não tem total a pagar. */
export function invoiceCategoryShares(invoice: Pick<Invoice, 'mix'>): InvoiceCategoryShare[] {
  const rows = invoice.mix.filter((m) => m.cents > 0);
  if (rows.length === 0) return [];
  const tenths = sharesCents(
    1000,
    rows.map((m) => m.cents),
  );
  return rows.map((m, i) => {
    const label = mixLabel(m);
    const percentText = formatTenths(tenths[i]!);
    return {
      key: m.charges ? 'encargos' : m.category === null ? 'sem-categoria' : `c:${m.category}`,
      category: m.charges ? null : m.category,
      charges: m.charges,
      label,
      cents: m.cents,
      tenths: tenths[i]!,
      percentText,
      valueText: INVOICE_CATEGORY_TEXT.valueText(m.cents, percentText),
      a11yLabel: INVOICE_CATEGORY_TEXT.a11y(label, m.cents, percentText),
    };
  });
}

/** O bloco "Por categoria" da fatura, ou null quando ele não aparece (fatura sem compra ou sem total a pagar). */
export function invoiceCategoryBlock(invoice: Pick<Invoice, 'mix' | 'lines'>): InvoiceCategoryShare[] | null {
  if (!invoice.lines.some((l) => l.kind === 'parcela')) return null;
  const shares = invoiceCategoryShares(invoice);
  return shares.length > 0 ? shares : null;
}
