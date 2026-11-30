import { useLocalSearchParams } from 'expo-router';

import { RecordForm } from '@/components/record-form';
import { LoadingState } from '@/components/states';
import { useFormSpace } from '@/state/form-space';

/**
 * Anotar gasto e Registrar recebimento. O espaço é o das telas ou o pedido pelo endereço (`?espaco=negocio`, do atalho "Anotar no
 * negócio"), e a pílula "Salvando em ..." troca só este formulário (decisão de 27/11/2026, `useFormSpace`).
 */
export default function NovoRegistro() {
  const { tipo, espaco } = useLocalSearchParams<{ tipo?: string; espaco?: string }>();
  const { space, control } = useFormSpace(espaco);
  if (!space) return <LoadingState />;
  return <RecordForm mode={{ type: 'novo', kind: tipo === 'receita' ? 'receita' : 'despesa' }} space={space} spaceControl={control} />;
}
