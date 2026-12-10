import {
  LEGAL_ACCEPT_TEXT,
  acceptLegalInOrder,
  legalAcceptVersions,
  legalGateMode,
  legalGateNeeded,
  legalGateVersion,
  newOperationKey,
  type LegalAcceptAttempt,
  type LegalAcceptance,
} from '@clarevo/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AlertCircle, ExternalLink, FileDown, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Banner, Button, LinkButton, Txt } from '@/components/ui';
import { APP_LEGAL_NEXT, LEGAL_PREVIEW, LEGAL_PREVIEW_SITE } from '@/lib/capture';
import { useDeviceLocked } from '@/lib/device-lock';
import { signOutIntent } from '@/lib/nav';
import { SITE_URL, openLegalVersionsPage, openSitePage } from '@/lib/site';
import { useSession } from '@/state/session';
import { colors, fonts, radius, space } from '@/theme/tokens';

const T = LEGAL_ACCEPT_TEXT;

/** O aceite da própria pessoa (my_legal_acceptance, A1). */
export function useLegalAcceptance(enabled: boolean) {
  const { repo, user } = useSession();
  return useQuery({
    queryKey: ['legal-acceptance', user?.id ?? null],
    queryFn: (): Promise<LegalAcceptance> => repo!.getLegalAcceptance(),
    enabled: Boolean(enabled && repo && user),
    retry: 1,
  });
}

/** O endereço do site que o aviso usa nos links (no roteiro de telas, o do roteiro). */
const legalSite = (): string | null => SITE_URL ?? LEGAL_PREVIEW_SITE;

/**
 * Se o aviso de aceite pode aparecer, pela mesma regra dele (`legalGateNeeded`): enquanto a leitura do aceite não chega, ou com algo a
 * aceitar que o aviso de fato pede. É o que segura as ofertas da biometria e dos lembretes (`device-features.tsx`, `web-lock.tsx`).
 */
export function useLegalGatePending(enabled: boolean): boolean {
  const { today } = useSession();
  const legal = useLegalAcceptance(enabled);
  return !legal.data || legalGateNeeded(legal.data, APP_LEGAL_NEXT, today, legalSite() !== null);
}

/**
 * Aceite dos termos e da política (A1): por cima do app, uma vez, para quem ainda não aceitou a versão pedida (`legalGateVersion`: a
 * menor entre a que as datas do app pedem e a vigente do banco). São as contas criadas antes do registro do aceite e, do dia da vigência
 * da Versão 2 em diante (com a migração 0057 aplicada), quem aceitou a Versão 1 (A10, D-138). "Aceitar e continuar" ou "Sair da conta";
 * quem não concorda pode exportar os dados e excluir a conta (Termos, seção 8), e nessas duas telas o aviso sai da frente. Os links abrem
 * as páginas do site (quando há endereço do site); na versão nova, também a página de versões, com o que mudou. Espera o app destravar
 * (biometria). Se a leitura do aceite falhar, nada aparece: o aceite não pode travar o app por uma falha de rede. A demonstração nunca
 * mostra o aceite (só o roteiro de telas, com as marcas dele, `LEGAL_PREVIEW`).
 */
export function LegalGate({ active }: { active: boolean }) {
  const locked = useDeviceLocked();
  const { repo, user, auth, signOut, today } = useSession();
  const demo = auth.mode === 'demo' && !LEGAL_PREVIEW;
  const qc = useQueryClient();
  const acceptance = useLegalAcceptance(active && !demo);
  // A chave e a versão da tentativa em curso, para um novo toque depois de uma falha continuar delas (`acceptLegalInOrder`).
  const attempt = useRef<LegalAcceptAttempt>({ key: null, step: 0 });
  const [error, setError] = useState<string | null>(null);
  const [openFailed, setOpenFailed] = useState(false);
  const { height } = useWindowDimensions();
  const accept = useMutation({
    mutationFn: (versions: number[]) =>
      acceptLegalInOrder((k, v) => repo!.acceptLegalTerms(k, v), versions, attempt.current, newOperationKey),
    onSuccess: (data) => {
      qc.setQueryData(['legal-acceptance', user?.id ?? null], data);
    },
    onError: () => setError(T.failed),
  });

  const a = acceptance.data;
  // O endereço do site (no roteiro de telas, o do roteiro). Sem ele, a versão nova espera (`legalGateMode`).
  const site = legalSite();
  const required = a ? legalGateVersion(a, APP_LEGAL_NEXT, today) : 1;
  const mode = a ? legalGateMode(a, required, site !== null) : null;
  // Quem nunca aceitou aceita a mesma versão do cadastro do dia (a dos links), e a pedida se o banco ainda não a aceitar.
  const versions = a ? legalAcceptVersions(a, APP_LEGAL_NEXT, today, site !== null) : [required];
  if (!active || demo || locked || !a || !mode) return null;
  const open = async (page: 'termos' | 'privacidade' | 'versoes') => {
    setOpenFailed(false);
    const ok = page === 'versoes' ? await openLegalVersionsPage(site) : await openSitePage(page, site);
    if (!ok) setOpenFailed(true);
  };
  return (
    <Modal visible transparent animationType="none" onRequestClose={() => {}} {...({ 'aria-label': T.title } as object)}>
      <View style={styles.backdrop}>
        <View style={[styles.box, { maxHeight: Math.max(280, Math.round(height * 0.9)) }]} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Txt variant="title" accessibilityRole="header" aria-level={2} style={styles.title}>
              {T.title}
            </Txt>
            <Txt>{mode === 'primeiro' ? T.first : T.updated}</Txt>
            {site ? (
              <View style={{ gap: space[1] }}>
                <LinkButton label={T.terms} trailing={ExternalLink} style={styles.link} onPress={() => void open('termos')} />
                <LinkButton label={T.privacy} trailing={ExternalLink} style={styles.link} onPress={() => void open('privacidade')} />
                {mode === 'atualizado' ? (
                  <LinkButton label={T.changes} trailing={ExternalLink} style={styles.link} onPress={() => void open('versoes')} />
                ) : null}
              </View>
            ) : null}
            {openFailed ? (
              <Banner tone="erro" icon={AlertCircle}>
                <Txt variant="label" color={colors.error}>
                  {T.openFailed}
                </Txt>
              </Banner>
            ) : null}
            {/* Quem não concorda: exportar os dados e excluir a conta continuam possíveis (Termos, seção 8). */}
            <Txt variant="caption" color={colors.textSecondary}>
              {T.disagree}
            </Txt>
            <View style={{ gap: space[1] }}>
              <LinkButton label={T.export} icon={FileDown} style={styles.link} onPress={() => router.push('/conta/exportar')} />
              <LinkButton label={T.delete} icon={Trash2} style={styles.link} onPress={() => router.push('/conta/excluir')} />
            </View>
            {error ? (
              <Banner tone="erro" icon={AlertCircle}>
                <Txt variant="label" color={colors.error}>
                  {error}
                </Txt>
              </Banner>
            ) : null}
          </ScrollView>
          <View style={styles.actions}>
            <Button
              label={T.signOut}
              tone="ghost"
              style={styles.action}
              onPress={() => {
                signOutIntent.mark();
                void signOut();
              }}
            />
            <Button
              label={T.accept}
              style={styles.action}
              busy={accept.isPending}
              busyLabel="Guardando…"
              onPress={() => {
                setError(null);
                // A versão pedida, não a mais nova do banco: antes da vigência, o banco já conhece a 2 (migração 0055), mas a vigente
                // é a 1, e é ela que quem tem a 1 aceita. Quem nunca aceitou, a do cadastro do dia (`legalAcceptVersions`).
                accept.mutate(versions);
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: space[4] },
  box: { width: '100%', maxWidth: 440, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space[6], gap: space[4] },
  content: { gap: space[3] },
  title: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 30 },
  link: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], justifyContent: 'flex-end' },
  action: { alignSelf: 'auto', flexGrow: 1, flexBasis: 120 },
});
