import { ACCOUNTS_TEXT, ACCOUNT_LINES_TEXT, IMPORT_TEXT, canAddActiveAccount, type AccountKind, type FinancialAccount } from '@clarevo/core';
import { router } from 'expo-router';
import { ChevronRight, Coins, FileUp, Landmark, Plus, Wallet, type LucideIcon } from 'lucide-react-native';
import type { Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AccountLine, LineHint } from '@/components/account-line';
import { FlashBanner } from '@/components/flash';
import { ContextPill } from '@/components/header';
import { useSpaceChoices } from '@/components/space-sheet';
import { ErrorState, LoadingState } from '@/components/states';
import { TermHint } from '@/components/term-hint';
import { Button, LinkButton, Txt, clampLines } from '@/components/ui';
import { useAccounts, useView } from '@/state/data';
import { colors, fonts, radius, space } from '@/theme/tokens';

const ICON: Record<AccountKind, LucideIcon> = { banco: Landmark, dinheiro: Wallet, outra: Coins };

/**
 * "Bancos e carteira" em Conta (D-043; em linha desde a D-141): a linha diz quantos estão cadastrados e abre ali mesmo com as contas de
 * onde sai o dinheiro, com o tipo e a marca "Principal" ou "Arquivada". Tocar numa conta abre o formulário (renomear, mudar o tipo, tornar
 * principal, arquivar ou reativar, excluir); "Adicionar banco ou carteira" abre o cadastro. A conta só informa a origem: o Clarevo não
 * guarda saldo por conta nem movimenta dinheiro.
 */
export function AccountsLine({
  contextId,
  canWrite = true,
  open,
  onToggle,
  anchorRef,
  notice = null,
}: {
  contextId: string | undefined;
  canWrite?: boolean;
  open: boolean;
  onToggle: () => void;
  anchorRef?: Ref<View>;
  /** "Conta adicionada." ou "Conta salva.", na volta do formulário: dentro da linha aberta, onde a pessoa está olhando. */
  notice?: string | null;
}) {
  const accounts = useAccounts(contextId);
  const { space: kind } = useView();
  // Com a Família ou o negócio (D-113b), a pílula aparece também no Pessoal e troca o espaço da lista (a mesma folha das telas de consulta).
  const several = useSpaceChoices().spaces.length > 1;
  return (
    <AccountLine
      icon={Landmark}
      label={ACCOUNTS_TEXT.title}
      status={accounts.data ? ACCOUNT_LINES_TEXT.accounts(accounts.data.length) : null}
      kind="aqui"
      open={open}
      onPress={onToggle}
      anchorRef={anchorRef}>
      <FlashBanner message={notice} />
      {/* Com a Família ou o negócio escolhido (D-055, D-113), as contas são as dele: a pílula diz de qual contexto é a lista. */}
      {kind !== 'pessoal' || several ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <ContextPill label="Pessoal" switchable />
        </View>
      ) : null}
      <LineHint>{ACCOUNTS_TEXT.intro}</LineHint>
      {accounts.isError ? (
        <ErrorState message={ACCOUNTS_TEXT.loadFailed} onRetry={() => accounts.refetch()} />
      ) : !accounts.data ? (
        <LoadingState />
      ) : (
        <>
          <View>
            {accounts.data.map((a, i) => (
              <AccountRow key={a.id} account={a} last={i === accounts.data.length - 1} />
            ))}
          </View>
          {canWrite ? (
            <Button
              label={ACCOUNTS_TEXT.add}
              icon={Plus}
              tone="soft"
              disabled={!canAddActiveAccount(accounts.data)}
              onPress={() => router.push('/contas/nova')}
            />
          ) : null}
          {canWrite && !canAddActiveAccount(accounts.data) ? (
            <Txt variant="caption" color={colors.textSecondary}>
              {ACCOUNTS_TEXT.limitNote}
            </Txt>
          ) : null}
        </>
      )}
      {/* Os dois atalhos de texto juntos, sem o espaço dos botões entre eles. */}
      <View>
        {/* Importar extrato (D-048): atalho para trazer os lançamentos de um arquivo do banco para uma destas contas. */}
        {canWrite && accounts.data ? (
          <LinkButton
            label={IMPORT_TEXT.accountsShortcut}
            icon={FileUp}
            accessibilityHint={IMPORT_TEXT.accountsShortcutHint}
            style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
            onPress={() => router.push('/importar')}
          />
        ) : null}
        {/* O saldo já está dito na introdução ("o Clarevo não guarda saldo"): sem a segunda frase (auditoria de 18/11/2026). */}
        <TermHint term="Saldo inicial" slug="saldo" />
      </View>
    </AccountLine>
  );
}

function AccountRow({ account, last }: { account: FinancialAccount; last: boolean }) {
  const Icon = ICON[account.kind];
  const archived = account.status === 'arquivada';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ACCOUNTS_TEXT.rowA11y(account.name, account.kind, account.isDefault, account.status)}
      onPress={() => router.push(`/contas/${account.id}/editar`)}
      style={(s) => [
        styles.row,
        !last && styles.divider,
        s.pressed && { opacity: 0.7 },
        (s as { focused?: boolean }).focused && styles.focusRing,
      ]}>
      <View style={styles.icon}>
        <Icon size={20} color={archived ? colors.textSecondary : colors.brandText} strokeWidth={2.25} aria-hidden />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="label" style={{ fontFamily: fonts.bold, fontSize: 15 }} color={archived ? colors.textSecondary : colors.text} numberOfLines={clampLines(2)}>
          {account.name}
        </Txt>
        <Txt variant="caption" color={colors.textSecondary}>
          {ACCOUNTS_TEXT.rowCaption(account.kind, account.isDefault, account.status)}
        </Txt>
      </View>
      <ChevronRight size={20} color={colors.textSecondary} aria-hidden />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 10, minHeight: 56 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  icon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  focusRing: { outlineWidth: 3, outlineColor: colors.brandText, outlineStyle: 'solid', outlineOffset: 2 } as object,
});
