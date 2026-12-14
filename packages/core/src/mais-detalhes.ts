/**
 * "Mais detalhes (opcional)" nos formulários (D-140, princípio 7 do estudo `docs/54`): os campos que quase ninguém muda ficam a um toque,
 * no mesmo bloco e com o mesmo nome que os investimentos (D-099) e a entrada do negócio (D-122) já usam. Embaixo do título, o que há dentro.
 * O bloco abre sozinho quando algo dentro dele já foi escolhido ou tem erro. A origem do dinheiro nunca vai para cá (D-139 A).
 */
export const MORE_DETAILS_TEXT = {
  title: 'Mais detalhes (opcional)',
  /** Gasto fixo mensal. */
  seriesMonthly: 'Até quando e assinatura',
  /** Editar um gasto fixo mensal ("Mudar a partir de uma conta"): o término fica em "Encerrar gasto fixo". */
  seriesEdit: 'Assinatura',
  /** Conta do ano. */
  seriesAnnual: 'Até quando',
  /** Meta nova. */
  goalNew: 'Tipo de meta e valor já guardado',
  /** Meta existente (o valor guardado muda pelos aportes). */
  goalEdit: 'Tipo de meta',
  /** Aporte e resgate. */
  movement: 'Observação',
} as const;
