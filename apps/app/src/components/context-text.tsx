import { unsavedChangesText, type ContextKind } from '@clarevo/core';

import { Txt } from '@/components/ui';
import { useBusiness } from '@/state/business';
import { useView } from '@/state/data';
import { colors } from '@/theme/tokens';

/**
 * "Você tem alterações que ainda não foram salvas em Pessoal." (ou "em Família", ou, no espaço Negócio, com o nome do negócio, D-113a):
 * o contexto escolhido no seletor (D-055) ou, num formulário que tem o próprio espaço (`kind`; decisão de 27/11/2026, a pílula troca o
 * espaço do formulário), o dele.
 */
export function UnsavedChangesText({ kind, businessName }: { kind?: ContextKind; businessName?: string | null } = {}) {
  const { space: viewKind } = useView();
  const business = useBusiness();
  const space = kind ?? viewKind;
  const name = kind ? businessName : business.data?.name;
  return <Txt color={colors.textSecondary}>{unsavedChangesText(space, space === 'negocio' ? name : null)}</Txt>;
}
