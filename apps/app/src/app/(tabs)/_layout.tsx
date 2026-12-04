import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { View } from 'react-native';

import { TABS, TabBar, TabButton } from '@/components/tab-bar';
import { TabScreenContext } from '@/lib/bar-inset';
import { useWideLayout } from '@/lib/layout';
import { colors } from '@/theme/tokens';

/**
 * Cinco destinos: Resumo, Movimentos, Metas, Investir (D-093) e Aprender. Conta fica no avatar. A barra flutua por cima das telas das abas
 * (D-138): cada tela ocupa a altura toda, aparece pelo vidro da barra e reserva o espaço dela no fim da rolagem (`TabScreenContext`).
 */
export default function TabsLayout() {
  // Versão para computador: a barra lateral da raiz (`DesktopNav`) navega, e as abas de baixo saem.
  const wide = useWideLayout();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs>
        <TabScreenContext value>
          <TabSlot style={{ flex: 1 }} />
        </TabScreenContext>
        <TabList asChild>
          <TabBar hidden={wide}>
            {TABS.map((t) => (
              <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
                <TabButton label={t.label} a11y={t.a11y} icon={t.icon} />
              </TabTrigger>
            ))}
          </TabBar>
        </TabList>
      </Tabs>
    </View>
  );
}
