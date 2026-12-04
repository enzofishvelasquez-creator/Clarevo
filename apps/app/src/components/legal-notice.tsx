import { LEGAL_ACCEPT_TEXT, LEGAL_NOTICE_LINKS, legalChangeNotice, legalPhase } from '@clarevo/core';
import { ExternalLink, FileText } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useLegalAcceptance } from '@/components/legal-gate';
import { Banner, LinkButton, Txt } from '@/components/ui';
import { APP_LEGAL_NEXT, LEGAL_PREVIEW, LEGAL_PREVIEW_SITE } from '@/lib/capture';
import { SITE_URL, openLegalVersionsPage, openSitePage } from '@/lib/site';
import { useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const link = { alignSelf: 'flex-start', paddingHorizontal: 0 } as const;

/**
 * Aviso de mudança dos termos e da política (A5, A10, D-138): no Resumo, na fase do aviso da Versão 2 (do dia do aviso até a véspera da
 * vigência, `LEGAL_V2_NOTICE_ON` e `LEGAL_V2_EFFECTIVE_ON`), para quem aceitou a Versão 1: "Os termos de uso e a política de privacidade
 * mudam em <data>.", o resumo do que muda e os links dos textos novos e da página de versões. Não trava nada. Fora dessa fase, para quem
 * se cadastrou com a Versão 2, sem o aceite lido ou sem o endereço do site no app, nada aparece. A demonstração nunca mostra o aviso (só o
 * roteiro de telas, com as marcas dele, `LEGAL_PREVIEW`). O novo aceite é o aviso de `legal-gate.tsx`, do dia da vigência em diante.
 */
export function LegalChangeNotice() {
  const { today, auth } = useSession();
  const demo = auth.mode === 'demo' && !LEGAL_PREVIEW;
  const site = SITE_URL ?? LEGAL_PREVIEW_SITE;
  const active = !demo && site !== null && legalPhase(APP_LEGAL_NEXT, today) === 'aviso';
  const acceptance = useLegalAcceptance(active);
  const [openFailed, setOpenFailed] = useState(false);
  const text = active && acceptance.data ? legalChangeNotice(APP_LEGAL_NEXT, today, acceptance.data.version) : null;
  if (!text) return null;
  const open = async (page: 'termos' | 'privacidade' | 'versoes') => {
    setOpenFailed(false);
    const ok = page === 'versoes' ? await openLegalVersionsPage(site) : await openSitePage(page, site);
    if (!ok) setOpenFailed(true);
  };
  return (
    <Banner tone="info" icon={FileText} live={false}>
      <Txt variant="label">{text}</Txt>
      <View style={{ gap: space[1] }}>
        <LinkButton label={LEGAL_NOTICE_LINKS.terms} trailing={ExternalLink} style={link} onPress={() => void open('termos')} />
        <LinkButton label={LEGAL_NOTICE_LINKS.privacy} trailing={ExternalLink} style={link} onPress={() => void open('privacidade')} />
        <LinkButton label={LEGAL_NOTICE_LINKS.changes} trailing={ExternalLink} style={link} onPress={() => void open('versoes')} />
      </View>
      {openFailed ? (
        <Txt variant="caption" color={colors.error}>
          {LEGAL_ACCEPT_TEXT.openFailed}
        </Txt>
      ) : null}
    </Banner>
  );
}
