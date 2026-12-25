/**
 * Conta em linhas (D-141, `docs/55_CONTA_MAIS_CURTA.md`): cada assunto de Conta é uma linha com o ícone, o nome, a situação em poucas
 * palavras e a seta. As linhas que já têm tela abrem a tela; as pequenas abrem ali mesmo, e só uma fica aberta por vez. Aqui ficam os
 * textos das linhas, o nome que o leitor de tela lê e as regras de abrir e fechar; o desenho fica em `apps/app/src/components/account-line.tsx`.
 */

/** Os títulos das seções de Conta, na ordem da tela. */
export const ACCOUNT_SECTIONS = { plan: 'Plano e espaços', device: 'Este aparelho', data: 'Dados e segurança', help: 'Ajuda e conta' } as const;

/** As linhas de Conta que abrem ali mesmo, na ordem da tela. */
export const ACCOUNT_INLINE_LINES = [
  'sugestao',
  'beneficio',
  'lembretes',
  'privacidade',
  'tema',
  'widget',
  'seguranca',
  'bancos',
  'origem',
  'ajuda',
  'termos',
] as const;

export type AccountInlineLine = (typeof ACCOUNT_INLINE_LINES)[number];

/** O toque numa linha que abre ali mesmo: abre a linha tocada e fecha a que estava aberta; tocar na aberta fecha. */
export function toggleAccountLine(open: AccountInlineLine | null, line: AccountInlineLine): AccountInlineLine | null {
  return open === line ? null : line;
}

/**
 * A linha que um atalho abre ao chegar a Conta (`?secao=`): "contas" abre "Bancos e carteira"; "lembretes" abre "Lembretes" só onde a
 * linha existe (o app de celular; a versão web não tem lembretes). Qualquer outro valor não abre nada.
 */
export function accountLineForSection(section: unknown, opts: { reminders: boolean }): AccountInlineLine | null {
  if (section === 'contas') return 'bancos';
  if (section === 'lembretes') return opts.reminders ? 'lembretes' : null;
  return null;
}

/** O nome da linha para o leitor de tela: o nome e, quando há, a situação ("Assinatura, Teste grátis"). */
export function accountLineLabel(label: string, status?: string | null): string {
  const s = status?.trim();
  return s ? `${label}, ${s}` : label;
}

export const ACCOUNT_LINES_TEXT = {
  /** Espaço Negócio e Família, para quem ainda não tem. */
  create: 'Criar',
  /** Telegram e WhatsApp. */
  channelOn: 'Ligado',
  channelOff: 'Desligado',
  /** Lembretes (no app de celular): ligados com qualquer aviso ligado. */
  remindersOn: 'Ligados',
  remindersOff: 'Desligados',
  /** Lembretes ligados no Clarevo com os avisos desativados nas configurações do aparelho: nenhum aviso chega. */
  remindersBlocked: 'Bloqueados no aparelho',
  /** Tema: a escolha que ainda não vale nesta abertura ("Escuro, na próxima abertura"). */
  themePending: (label: string): string => `${label}, na próxima abertura`,
  benefitActive: 'Ativo',
  benefitEnded: 'Encerrado',
  /** "Como você conheceu o Clarevo?", sem resposta. */
  signupNone: 'Não respondeu',
  security: 'Segurança',
  signOut: 'Sair da conta',
  /** A pergunta antes de sair (24/12/2026): a frase que ficava embaixo do nome da linha passou para ela. */
  signOutConfirmTitle: 'Sair da conta?',
  signOutConfirmBody: 'Você sai só neste aparelho. Seus registros continuam guardados.',
  signOutConfirm: 'Sair',
  signOutCancel: 'Cancelar',
  /** Bancos e carteira: quantos aparecem na lista. */
  accounts: (count: number): string => (count <= 0 ? 'Nenhum' : count === 1 ? '1 cadastrado' : `${count} cadastrados`),
  /** Negócios que você acompanha: na linha, só o número; o leitor de tela lê a frase. */
  followed: (count: number): string => String(count),
  followedA11y: (count: number): string => (count === 1 ? '1 negócio' : `${count} negócios`),
  /** Nível da conta: "Ouro · 13 de 18" na linha. */
  level: (name: string, done: number, total: number): string => `${name} · ${done} de ${total}`,
} as const;

/**
 * A situação da linha "Lembretes": ligados quando os de contas a pagar ou algum do dia a dia está ligado. Ligados com os avisos
 * desativados no aparelho (`blocked`), a linha diz isso em vez de "Ligados": nenhum aviso chega, e o caminho para as configurações
 * fica dentro da linha.
 */
export function remindersLineStatus(state: { bills: boolean; routine: boolean; blocked?: boolean }): string {
  if (!state.bills && !state.routine) return ACCOUNT_LINES_TEXT.remindersOff;
  return state.blocked ? ACCOUNT_LINES_TEXT.remindersBlocked : ACCOUNT_LINES_TEXT.remindersOn;
}

/**
 * A situação da linha "Tema": a escolha de agora e, enquanto ela não vale nesta abertura (`pending`), que vale na próxima, para a linha
 * fechada não dizer "Escuro" com o app ainda claro.
 */
export function themeLineStatus(label: string, pending: boolean): string {
  return pending ? ACCOUNT_LINES_TEXT.themePending(label) : label;
}

/** A situação da linha de um canal de mensagens: ligado, desligado ou nada enquanto a leitura não chegou (nunca inventada). */
export function channelLineStatus(linked: boolean | null | undefined): string | null {
  return linked === true ? ACCOUNT_LINES_TEXT.channelOn : linked === false ? ACCOUNT_LINES_TEXT.channelOff : null;
}
