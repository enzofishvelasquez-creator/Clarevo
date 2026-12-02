import { LockKeyhole } from 'lucide-react-native';
import { BackHandler, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner, Button, Txt } from '@/components/ui';
import { signOutIntent } from '@/lib/nav';
import { PRIVACY_TEXT } from '@/lib/privacy';
import { useSession } from '@/state/session';
import { LOCK_SCREEN_ID } from '@/lib/web-lock';
import { colors, fonts, radius, space } from '@/theme/tokens';

/**
 * Tela de desbloqueio de "Pedir biometria ao abrir" (A2 no celular, D-136 na web): cobre o app inteiro, sem valores nem descrições;
 * "Sair da conta" funciona sem a confirmação do aparelho. O voltar do Android sai do app (a trava continua lá na volta), e com letra
 * grande em tela pequena o conteúdo rola. Na web, `body` diz o que o navegador pede e, depois de uma confirmação que não deu certo,
 * `help` explica o caminho de quem perdeu a chave de acesso.
 */
export function LockScreen({
  message,
  onUnlock,
  body = PRIVACY_TEXT.lockBody,
  help = null,
}: {
  message: string | null;
  onUnlock: () => void;
  body?: string;
  help?: { title: string; body: string } | null;
}) {
  const { signOut } = useSession();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="none" onRequestClose={() => BackHandler.exitApp()} statusBarTranslucent>
      <ScrollView
        nativeID={LOCK_SCREEN_ID}
        style={styles.lockScroll}
        contentContainerStyle={[styles.lock, { paddingTop: insets.top + space[10], paddingBottom: insets.bottom + space[6] }]}
        accessibilityViewIsModal>
        <View style={styles.box}>
          <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <LockKeyhole size={32} color={colors.brandText} />
          </View>
          <Txt variant="title" accessibilityRole="header" style={{ textAlign: 'center', fontSize: 22, lineHeight: 30 }}>
            {PRIVACY_TEXT.lockTitle}
          </Txt>
          <Txt color={colors.textSecondary} style={{ textAlign: 'center' }}>
            {body}
          </Txt>
          {message ? (
            <Banner tone="info">
              <Txt variant="label">{message}</Txt>
            </Banner>
          ) : null}
          <Button label={PRIVACY_TEXT.unlock} icon={LockKeyhole} onPress={onUnlock} />
          <Button
            label={PRIVACY_TEXT.signOut}
            tone="soft"
            onPress={() => {
              signOutIntent.mark();
              signOut();
            }}
          />
          <Txt variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>
            {PRIVACY_TEXT.signOutCaption}
          </Txt>
          {help ? (
            <View style={styles.help}>
              <Txt variant="label" style={{ fontFamily: fonts.bold }}>
                {help.title}
              </Txt>
              <Txt variant="caption" color={colors.textSecondary}>
                {help.body}
              </Txt>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lockScroll: { flex: 1, backgroundColor: colors.background },
  lock: { flexGrow: 1, paddingHorizontal: space[6], alignItems: 'center' },
  box: { width: '100%', maxWidth: 420, gap: space[4] },
  icon: { alignSelf: 'center', width: 64, height: 64, borderRadius: radius.pill, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  help: { gap: space[1], paddingTop: space[2], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
