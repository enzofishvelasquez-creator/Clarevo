import { describe, expect, it } from 'vitest';

import { ONCE_HINT_KEYS, ONCE_HINT_VIEWS, onceHintSeenOnce, onceHintVisible, parseOnceHintsSeen } from '../src';

describe('texto de ajuda nas primeiras vezes (D-139)', () => {
  it('aparece nas primeiras aberturas e some depois', () => {
    let seen = parseOnceHintsSeen(undefined);
    for (let i = 0; i < ONCE_HINT_VIEWS; i++) {
      expect(onceHintVisible(seen, 'resumo-previstos')).toBe(true);
      seen = onceHintSeenOnce(seen, 'resumo-previstos');
    }
    expect(onceHintVisible(seen, 'resumo-previstos')).toBe(false);
    expect(onceHintSeenOnce(seen, 'resumo-previstos')['resumo-previstos']).toBe(ONCE_HINT_VIEWS);
    // Uma dica não conta pela outra.
    expect(onceHintVisible(seen, 'a-pagar')).toBe(true);
  });

  it('o que foi guardado no aparelho é conferido', () => {
    expect(parseOnceHintsSeen({ 'resumo-previstos': 2, 'cartoes-limite': 9, outra: 1, 'a-pagar': 1.5, 'cartoes-fatura-paga': 0 })).toEqual({
      'resumo-previstos': 2,
      'cartoes-limite': ONCE_HINT_VIEWS,
    });
    for (const bad of [null, 'x', 3, ['resumo-previstos']]) expect(parseOnceHintsSeen(bad)).toEqual({});
  });

  it('as chaves são curtas e sem dado da pessoa', () => {
    for (const k of ONCE_HINT_KEYS) expect(k).toMatch(/^[a-z-]{3,30}$/);
    expect(new Set(ONCE_HINT_KEYS).size).toBe(ONCE_HINT_KEYS.length);
  });
});
