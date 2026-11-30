import { SPACE_TEXT } from '@clarevo/core';
import { Check, Info } from 'lucide-react-native';
import { View } from 'react-native';

import { SubHeader } from '@/components/header';
import { ErrorState, LoadingState } from '@/components/states';
import { Banner, Screen, Txt } from '@/components/ui';
import type { FormSpaceControl } from '@/state/form-space';
import { colors, fonts, space } from '@/theme/tokens';

/**
 * Um formulário de registro novo enquanto o espaço dele não abriu (D-133): carregando ou, se a leitura falhou (as contas do negócio pedido
 * por `?espaco=negocio`, por exemplo), o erro com "Tentar de novo" e o voltar do cabeçalho, nunca o carregando sem fim.
 */
export function FormSpaceWaiting({ title, failed, onRetry }: { title: string; failed: boolean; onRetry: () => void }) {
  if (!failed) return <LoadingState />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader title={title} />
      <Screen contentStyle={{ padding: space[5], gap: space[4] }}>
        <ErrorState message={SPACE_TEXT.formLoadFailed} onRetry={onRetry} />
      </Screen>
    </View>
  );
}

/**
 * Os avisos da troca de espaço no alto do formulário (D-133): a troca que não deu certo (o formulário continua onde estava; a pílula tenta
 * de novo) e o espaço criado pela folha "Onde salvar", que o formulário já usa.
 */
export function FormSpaceBanners({ control }: { control: FormSpaceControl | undefined }) {
  if (!control) return null;
  return (
    <>
      {control.failed ? (
        <Banner tone="info" icon={Info}>
          <Txt variant="label">{SPACE_TEXT.saveFailed}</Txt>
        </Banner>
      ) : null}
      {control.createdNotice ? (
        <Banner tone="sucesso" icon={Check}>
          <Txt variant="label" color={colors.successText} style={{ fontFamily: fonts.bold }}>
            {control.createdNotice}
          </Txt>
        </Banner>
      ) : null}
    </>
  );
}
