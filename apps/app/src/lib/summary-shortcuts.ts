import { summaryShortcutsFor, withSummaryShortcuts, type SummaryShortcutId, type SummaryShortcutSpace } from '@clarevo/core';
import { useEffect } from 'react';

import { getPrefs, loadPrefs, updatePrefs, useDevicePrefs } from '@/lib/device-prefs';
import { useSession } from '@/state/session';

/**
 * "Organizar atalhos" do Resumo (D-135): a escolha fica só neste aparelho, por pessoa e por espaço (preferências locais de
 * `lib/device-prefs.ts`), sem banco. Enquanto a leitura do aparelho não terminou, vale o cartão de sempre (quem nunca mexeu, a quase
 * todos, não vê troca nenhuma). Uma lista igual ao padrão não fica guardada (`withSummaryShortcuts`). Na demonstração fica só em
 * memória, como as outras preferências.
 */
export function useSummaryShortcutsPref(space: SummaryShortcutSpace) {
  const { user, auth } = useSession();
  const userId = user?.id;
  const persist = auth.mode !== 'demo';
  const prefs = useDevicePrefs(userId);
  useEffect(() => {
    if (userId) loadPrefs(userId, persist);
  }, [userId, persist]);
  const save = (list: readonly SummaryShortcutId[] | null) => {
    if (!userId) return;
    // Lê a escolha de agora (dois toques seguidos não perdem o primeiro).
    const current = getPrefs(userId)?.summaryShortcuts;
    updatePrefs(userId, { summaryShortcuts: withSummaryShortcuts(current, space, list) }, persist);
  };
  return {
    ready: prefs !== undefined,
    list: summaryShortcutsFor(prefs?.summaryShortcuts, space),
    customized: prefs?.summaryShortcuts?.[space] !== undefined,
    setList: (list: readonly SummaryShortcutId[]) => save(list),
    reset: () => save(null),
  };
}
