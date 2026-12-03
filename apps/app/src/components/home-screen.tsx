import {
  HOME_SCREEN_STEPS,
  HOME_SCREEN_TEXT,
  homeScreenCardShown,
  homeScreenPlatform,
  homeScreenSheetMode,
  homeScreenStepsOrder,
  type HomeScreenPlatform,
} from '@clarevo/core';
import { CheckCircle2, Download, Info, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { dialogStyles, useDialogFrame } from '@/components/dialog';
import { Banner, Button, Card, Txt } from '@/components/ui';
import { promptInstall, useCanInstall, useStandalone } from '@/lib/install-prompt';
import { useWideLayout } from '@/lib/layout';
import { colors, fonts, space } from '@/theme/tokens';

const H = HOME_SCREEN_TEXT;

/** O aparelho pelo texto do navegador (só o user agent e, para o iPad que se apresenta como Mac, o número de toques). Fora da web, outro. */
function devicePlatform(): HomeScreenPlatform {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return 'outro';
  return homeScreenPlatform(navigator.userAgent ?? '', navigator.maxTouchPoints ?? 0);
}

/** Os passos de um aparelho: o título (nível 3) e a lista numerada. */
function Steps({ which }: { which: 'iphone' | 'android' }) {
  const s = HOME_SCREEN_STEPS[which];
  return (
    <View style={{ gap: space[1] }}>
      <Txt variant="label" accessibilityRole="header" aria-level={3} style={{ fontFamily: fonts.bold }}>
        {s.title}
      </Txt>
      {s.steps.map((step, i) => (
        <Txt key={step}>{`${i + 1}. ${step}`}</Txt>
      ))}
    </View>
  );
}

/**
 * A folha "Pôr o Clarevo na tela inicial" (D-136): no Android, com a oferta do Chrome (`beforeinstallprompt`), o botão que abre a pergunta
 * do próprio navegador; no iPhone, ou sem a oferta, os passos (o aparelho da pessoa primeiro; sem saber qual, os dois). Embaixo, o que a
 * versão web não faz. Mesmo desenho das outras folhas: caixa central, sem animação com "reduzir movimento", Esc e o voltar fecham.
 */
function HomeScreenSheet({ onClose }: { onClose: () => void }) {
  const reduced = useReducedMotion();
  const frame = useDialogFrame();
  const canPrompt = useCanInstall();
  const [platform] = useState(devicePlatform);
  const [result, setResult] = useState<'aceito' | 'recusado' | 'indisponivel' | null>(null);
  // Depois de uma resposta que não instalou, os passos ficam à mão (o navegador só oferece de novo mais tarde).
  const mode = result === 'recusado' || result === 'indisponivel' ? 'passos' : homeScreenSheetMode(platform, canPrompt);
  const install = async () => setResult(await promptInstall());
  return (
    <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose} {...({ 'aria-label': H.sheetTitle } as object)}>
      <View style={[dialogStyles.backdrop, frame.backdrop]}>
        <View style={[dialogStyles.box, frame.box]} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={dialogStyles.content}>
            <Txt variant="title" accessibilityRole="header" aria-level={2}>
              {H.sheetTitle}
            </Txt>
            <Txt color={colors.textSecondary}>{H.sheetIntro}</Txt>
            {result === 'aceito' ? (
              <Banner tone="sucesso" icon={CheckCircle2}>
                <Txt variant="label">{H.installDone}</Txt>
              </Banner>
            ) : null}
            {result === 'indisponivel' ? (
              <Banner tone="info" icon={Info}>
                <Txt variant="label">{H.installFailed}</Txt>
              </Banner>
            ) : null}
            {mode === 'botao' && result !== 'aceito' ? (
              <View style={{ gap: space[2] }}>
                <Button label={H.install} icon={Download} onPress={() => void install()} />
                <Txt variant="caption" color={colors.textSecondary}>
                  {H.installHint}
                </Txt>
              </View>
            ) : null}
            {mode === 'passos' && result !== 'aceito' ? (
              <>
                {homeScreenStepsOrder(platform).map((which) => (
                  <Steps key={which} which={which} />
                ))}
                <Txt variant="caption" color={colors.textSecondary}>
                  {H.menuNote}
                </Txt>
              </>
            ) : null}
            <View style={{ gap: space[2], marginTop: space[2] }}>
              <Txt variant="label" accessibilityRole="header" aria-level={3} style={{ fontFamily: fonts.bold }}>
                {H.limitsTitle}
              </Txt>
              {H.limits.map((l) => (
                <Txt key={l} variant="caption" color={colors.textSecondary}>
                  {l}
                </Txt>
              ))}
            </View>
            <Button label={H.close} tone="soft" onPress={onClose} style={{ marginTop: space[2] }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Conta › Este aparelho, só na versão web em tela estreita (D-136): "Pôr o Clarevo na tela inicial", com o botão que abre a folha. Some
 * no computador (lá vale "Instalar no computador", na barra lateral, D-110), quando o Clarevo já abre pela tela inicial e no app nativo.
 */
export function HomeScreenCard() {
  const wide = useWideLayout();
  const standalone = useStandalone();
  const [open, setOpen] = useState(false);
  const [platform] = useState(devicePlatform);
  if (!homeScreenCardShown({ web: Platform.OS === 'web', wide, standalone, platform })) return null;
  return (
    <Card style={{ gap: space[3] }}>
      <Txt variant="title" accessibilityRole="header" aria-level={2}>
        {H.cardTitle}
      </Txt>
      <Txt variant="caption" color={colors.textSecondary}>
        {H.cardHint}
      </Txt>
      <Button label={H.cardOpen} icon={Smartphone} tone="soft" accessibilityLabel={H.cardOpenA11y} onPress={() => setOpen(true)} />
      {open ? <HomeScreenSheet onClose={() => setOpen(false)} /> : null}
    </Card>
  );
}
