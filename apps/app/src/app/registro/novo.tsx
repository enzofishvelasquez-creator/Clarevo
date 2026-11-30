import { BUSINESS_WORDS } from '@clarevo/core';
import { useLocalSearchParams } from 'expo-router';

import { FormSpaceWaiting } from '@/components/form-space-parts';
import { RecordForm } from '@/components/record-form';
import { useFormSpace } from '@/state/form-space';

/**
 * Anotar gasto e Registrar recebimento. O espaço é o das telas ou o pedido pelo endereço (`?espaco=negocio`, do atalho "Anotar no
 * negócio"), e a pílula "Salvando em ..." troca só este formulário (D-133, 30/11/2026, `useFormSpace`). Se o espaço pedido não abrir no
 * primeiro carregamento, o erro com "Tentar de novo".
 */
export default function NovoRegistro() {
  const { tipo, espaco } = useLocalSearchParams<{ tipo?: string; espaco?: string }>();
  const { space, control, loadFailed, retry } = useFormSpace(espaco);
  const income = tipo === 'receita';
  if (!space) {
    const title = espaco === 'negocio' ? (income ? BUSINESS_WORDS.addIn : BUSINESS_WORDS.addOut) : income ? 'Registrar recebimento' : 'Anotar gasto';
    return <FormSpaceWaiting title={title} failed={loadFailed} onRetry={retry} />;
  }
  return <RecordForm mode={{ type: 'novo', kind: income ? 'receita' : 'despesa' }} space={space} spaceControl={control} />;
}
