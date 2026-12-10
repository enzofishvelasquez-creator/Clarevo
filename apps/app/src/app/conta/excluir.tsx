import {
  DELETE_CONFIRMATION_WORD,
  DELETE_TEXT,
  FAMILY_TEXT,
  STORE_SUBSCRIPTION_TEXT,
  WEB_SUBSCRIPTION_TEXT,
  hasLiveWebEntitlement,
  BUSINESS_TEXT,
  canSubmitDelete,
  deleteBusinessHow,
  deleteBusinessOutcome,
  deleteBusinessText,
  deleteErasedLines,
  deleteErrorText,
  deleteFamilyOutcome,
  deleteFamilyText,
} from '@clarevo/core';
import { router } from 'expo-router';
import { AlertCircle, ExternalLink, FileDown, Info, Store, Users } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { SubHeader } from '@/components/header';
import { Banner, Button, Card, LinkButton, Screen, TextField, Txt } from '@/components/ui';
import { forgetDevice } from '@/lib/device-forget';
import { useWideLayout } from '@/lib/layout';
import { KEYBOARD_BEHAVIOR } from '@/lib/keyboard';
import { signOutIntent } from '@/lib/nav';
import { DEVICE_STORE, openStoreSubscriptions, storeUsedHere } from '@/lib/store-purchases';
import { useAccess, useOwnWebEntitlements } from '@/state/access';
import { useDeleteAccount } from '@/state/account';
import { useBusiness, useSharedBusinessPeople } from '@/state/business';
import { useFamily } from '@/state/family';
import { useRepo, useSession } from '@/state/session';
import { colors, fonts, space } from '@/theme/tokens';

const T = DELETE_TEXT;

type Msg = { tone: 'erro' | 'info'; text: string } | null;

/** Uma linha de lista: o marcador é enfeite, só o texto é lido. */
function Line({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space[2] }}>
      <Txt color={colors.textSecondary} accessibilityElementsHidden importantForAccessibility="no">
        •
      </Txt>
      <Txt style={{ flex: 1 }}>{text}</Txt>
    </View>
  );
}

/**
 * Excluir minha conta (D-058, CL-04 e CL-16): explica o que é apagado e o que continua (a Família conforme o papel), oferece
 * exportar antes (D-047), mostra o bloqueio de titular com o caminho para passar a titularidade, pede para digitar EXCLUIR e confirma.
 * Depois de excluir, o aparelho esquece a pessoa, a sessão termina e a tela de entrada diz "Sua conta foi excluída". Na demonstração a
 * tela abre e explica, mas o botão final diz que nada é apagado. Sem tom de alerta: a escolha é da pessoa.
 */
export default function ExcluirContaScreen() {
  const { user, auth, signOut } = useSession();
  const repo = useRepo();
  const access = useAccess();
  // D-129: a assinatura no cartão da web pelo próprio direito no banco (paga ou marcada para o fim do teste), qualquer que seja a situação
  // de agora: quem assinou no teste e depois entrou numa Família ou ganhou o benefício fica "familia" ou "beneficio", sem provedor.
  const webEntitlements = useOwnWebEntitlements(auth.mode !== 'demo');
  const family = useFamily();
  // Computador: as notas pequenas param em 560 px (com 720 px, a linha passava de 120 letras).
  const note = useWideLayout() ? { maxWidth: 560 } : undefined;
  const deleteAccount = useDeleteAccount();
  const demo = auth.mode === 'demo';
  const outcome = deleteFamilyOutcome(family.data);
  // Negócio compartilhado (D-120): quem administra um negócio com outras pessoas remove as pessoas antes, e a tela trava ANTES de cancelar a
  // assinatura da web; quem participa do negócio de outra pessoa sai dele. Sozinha (o caso de hoje, com o Plus fechado), nada muda na tela.
  const business = useBusiness();
  const businessPeople = useSharedBusinessPeople(business.data);
  const businessOutcome = deleteBusinessOutcome(business.data, businessPeople.data);
  // D-123: com o Plus aberto, passar a administração também resolve o bloqueio; com ele fechado, as frases de antes.
  const plusOpen = businessPeople.data?.plusOpen === true;
  const businessText = deleteBusinessText(businessOutcome, business.data?.name ?? '', plusOpen);
  // Enquanto o negócio (ou as pessoas dele) não chega, ou se a leitura falhar, não dá para confirmar: o banco recusaria depois de cancelar.
  const businessPending = business.isPending || (Boolean(business.data) && !businessPeople.data);
  const businessFailed = business.isError || (Boolean(business.data) && businessPeople.isError);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const canSubmit = canSubmitDelete(typed, outcome, businessOutcome) && !family.isPending && !businessPending && !businessFailed;

  const submit = async () => {
    if (busy || !canSubmit) return;
    setMsg(null);
    if (demo) {
      setMsg({ tone: 'info', text: T.demo });
      return;
    }
    setBusy(true);
    // Assinatura feita na web (D-084): cancela no Asaas antes (em qualquer plataforma; a chamada não tem tela), para não cobrar uma
    // conta que já não existe. Sem conseguir, não exclui ainda: a rede de segurança (o próximo aviso do Asaas encontra a conta excluída
    // e a função do servidor cancela) chegaria depois de mais uma cobrança. Desde a D-129, decide pelo dado, e não pela situação: o próprio
    // direito pela web que vale ou vai valer (a assinatura paga ou a marcada para o fim do teste, mesmo de quem depois entrou numa Família ou
    // ganhou o benefício), ou o provedor "web" da situação. Sem conseguir ler o direito, confere direto no Asaas: se não der, não exclui,
    // com um aviso neutro (não se sabe se há assinatura).
    const known = access.data?.provider === 'web' || (webEntitlements.data ? hasLiveWebEntitlement(webEntitlements.data, new Date()) : false);
    const unknown = !known && !webEntitlements.data;
    if (known || unknown) {
      const cancelled = await repo.cancelWebSubscription().catch(() => 'tente_de_novo' as const);
      if (cancelled !== 'cancelada' && cancelled !== 'sem_assinatura') {
        setBusy(false);
        setMsg({ tone: 'erro', text: known ? WEB_SUBSCRIPTION_TEXT.cancelBeforeDeleteFailed : WEB_SUBSCRIPTION_TEXT.cancelBeforeDeleteUnknown });
        return;
      }
    }
    // Quem já usou uma loja (D-090): a função apaga a pessoa no RevenueCat antes, se a assinatura da loja já não vale (valendo, o
    // próximo aviso da loja, com a conta excluída, apaga). Sem trava: se falhar, a conta sai do mesmo jeito.
    await repo.forgetStoreCustomer(user ? await storeUsedHere(user.id) : false).catch(() => 'tente_de_novo' as const);
    const r = await deleteAccount(DELETE_CONFIRMATION_WORD);
    if (!r.ok) {
      setBusy(false);
      setMsg({ tone: 'erro', text: deleteErrorText(r.code, plusOpen) });
      return;
    }
    // A conta já não existe (o hook marcou a exclusão como confirmada): o que o aparelho guardava dela sai também, a sessão termina e
    // a entrada diz "Sua conta foi excluída". Se a resposta se perder, o hook deixa a intenção marcada e o layout faz o mesmo quando a
    // sessão cair (e diz que não foi possível confirmar).
    if (user) await forgetDevice(user.id);
    signOutIntent.mark();
    try {
      await signOut();
    } catch {
      // O servidor já não conhece a sessão: o aparelho a encerra do mesmo jeito.
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={KEYBOARD_BEHAVIOR}>
      <SubHeader title={T.title} />
      <Screen contentStyle={{ padding: space[5], gap: space[4] }}>
        <Txt color={colors.textSecondary}>{T.intro}</Txt>

        {/* Assinatura pela App Store ou pelo Google Play (D-090): o Clarevo não consegue cancelar na loja; a pessoa cancela lá antes. */}
        {access.data?.status === 'assinatura' && (access.data.provider === 'apple' || access.data.provider === 'google') ? (
          <Banner tone="info" icon={Info}>
            <Txt variant="label">{STORE_SUBSCRIPTION_TEXT.deleteNote(access.data.provider)}</Txt>
            {DEVICE_STORE === access.data.provider ? (
              <LinkButton
                label={STORE_SUBSCRIPTION_TEXT.manage(access.data.provider)}
                icon={ExternalLink}
                onPress={() => void openStoreSubscriptions()}
                style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
              />
            ) : null}
          </Banner>
        ) : null}

        <Card style={{ gap: space[3] }}>
          <Txt variant="title" accessibilityRole="header" aria-level={2}>
            {T.erasedTitle}
          </Txt>
          {deleteErasedLines(businessOutcome).map((line) => (
            <Line key={line} text={line} />
          ))}
        </Card>

        <Card style={{ gap: space[3] }}>
          <Txt variant="title" accessibilityRole="header" aria-level={2}>
            {T.keptTitle}
          </Txt>
          <Txt>{T.keptIntro}</Txt>
          {T.kept.map((line) => (
            <Line key={line} text={line} />
          ))}
          <Txt variant="label" style={{ fontFamily: fonts.bold }}>
            {T.familyTitle}
          </Txt>
          {family.isPending ? (
            <Txt color={colors.textSecondary}>{T.familyLoading}</Txt>
          ) : family.isError ? (
            <>
              <Txt color={colors.textSecondary}>{FAMILY_TEXT.loadFailed}</Txt>
              <LinkButton label="Tentar de novo" onPress={() => family.refetch()} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
            </>
          ) : (
            <>
              <Txt>{deleteFamilyText(outcome, family.data?.context.name ?? '')}</Txt>
              {outcome === 'nenhuma' ? <Txt variant="caption" color={colors.textSecondary} style={note}>{T.familyGeneral}</Txt> : null}
              {outcome === 'bloqueia' ? (
                <>
                  <Txt variant="caption" color={colors.textSecondary} style={note}>
                    {T.familyBlockedHow}
                  </Txt>
                  <Button label={T.familyOpen} icon={Users} tone="soft" onPress={() => router.push('/familia')} />
                </>
              ) : null}
            </>
          )}
          {/* O negócio só aparece com outras pessoas (sai ou bloqueia) ou se a leitura falhar; sozinha, a tela fica como antes. */}
          {businessText || businessFailed ? (
            <>
              <Txt variant="label" style={{ fontFamily: fonts.bold }}>
                {T.businessTitle}
              </Txt>
              {businessFailed ? (
                <>
                  <Txt color={colors.textSecondary}>{BUSINESS_TEXT.loadFailed}</Txt>
                  <LinkButton
                    label="Tentar de novo"
                    onPress={() => (business.isError ? business.refetch() : businessPeople.refetch())}
                    style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
                  />
                </>
              ) : (
                <Txt>{businessText}</Txt>
              )}
              {businessOutcome === 'bloqueia' ? (
                <>
                  <Txt variant="caption" color={colors.textSecondary} style={note}>
                    {deleteBusinessHow(plusOpen)}
                  </Txt>
                  <Button label={T.businessOpen} icon={Store} tone="soft" onPress={() => router.push('/negocio')} />
                </>
              ) : null}
            </>
          ) : null}
        </Card>

        <Card style={{ gap: space[3] }}>
          <Txt variant="title" accessibilityRole="header" aria-level={2}>
            {T.exportTitle}
          </Txt>
          <Txt color={colors.textSecondary}>{T.exportHint}</Txt>
          <Button label={T.exportButton} icon={FileDown} tone="soft" onPress={() => router.push('/conta/exportar')} />
        </Card>

        <Card style={{ gap: space[3] }}>
          <Txt variant="title" accessibilityRole="header" aria-level={2}>
            {T.confirmTitle}
          </Txt>
          <TextField
            label={T.confirmLabel}
            hint={T.confirmHint}
            value={typed}
            onChangeText={(v) => {
              setTyped(v);
              setMsg(null);
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            editable={!busy}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          {msg ? (
            <Banner tone={msg.tone} icon={msg.tone === 'erro' ? AlertCircle : Info}>
              <Txt variant="label" color={msg.tone === 'erro' ? colors.error : colors.text}>
                {msg.text}
              </Txt>
            </Banner>
          ) : null}
          <Button label={T.submit} busy={busy} busyLabel={T.submitBusy} disabled={!canSubmit} onPress={submit} />
          <Button label={T.cancel} tone="ghost" disabled={busy} onPress={() => (router.canGoBack() ? router.back() : router.replace('/conta'))} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}
