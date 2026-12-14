/**
 * Texto de ajuda que aparece só nas primeiras vezes (D-139): a pessoa lê a explicação quando chega a uma tela nova e, depois, a tela fica
 * só com o que importa. A contagem fica só no aparelho (preferências locais do app), uma por dica, e conta as vezes em que o app foi
 * aberto e a pessoa passou pela tela, não cada visita: quem entra e sai depressa ainda vê a dica nas próximas vezes. Nada vai para o
 * servidor; o app não registra leituras (CLAUDE.md, Aprender).
 */

/** Em quantas aberturas do app a dica ainda aparece. */
export const ONCE_HINT_VIEWS = 3;

/** As dicas que aparecem só nas primeiras vezes. A chave fica guardada no aparelho: não mudar uma chave que já existe. */
export const ONCE_HINT_KEYS = ['resumo-previstos', 'a-pagar', 'cartoes-limite', 'cartoes-fatura-paga', 'compra-no-cartao'] as const;
export type OnceHintKey = (typeof ONCE_HINT_KEYS)[number];

/** Quantas vezes cada dica já apareceu, só para as chaves conhecidas, de 1 a ONCE_HINT_VIEWS. */
export type OnceHintsSeen = Partial<Record<OnceHintKey, number>>;

export const isOnceHintKey = (v: unknown): v is OnceHintKey => typeof v === 'string' && (ONCE_HINT_KEYS as readonly string[]).includes(v);

/** O que foi guardado no aparelho, conferido: chave desconhecida ou número fora da faixa ficam de fora. */
export function parseOnceHintsSeen(value: unknown): OnceHintsSeen {
  const out: OnceHintsSeen = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [k, n] of Object.entries(value as Record<string, unknown>)) {
    if (isOnceHintKey(k) && typeof n === 'number' && Number.isInteger(n) && n >= 1) out[k] = Math.min(n, ONCE_HINT_VIEWS);
  }
  return out;
}

/** A dica ainda aparece? */
export const onceHintVisible = (seen: OnceHintsSeen | undefined, key: OnceHintKey): boolean => (seen?.[key] ?? 0) < ONCE_HINT_VIEWS;

/** A contagem depois de mais uma abertura com a dica na tela (para de subir no limite). */
export const onceHintSeenOnce = (seen: OnceHintsSeen | undefined, key: OnceHintKey): OnceHintsSeen => ({
  ...seen,
  [key]: Math.min((seen?.[key] ?? 0) + 1, ONCE_HINT_VIEWS),
});
