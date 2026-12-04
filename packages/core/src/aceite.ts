/**
 * Aceite dos termos de uso e da política de privacidade (A1, aprovada em 04/11/2026; migração 0024). Fica fora de legal.ts porque as
 * funções do servidor (WhatsApp e Telegram) embutem aquele arquivo.
 */
import { formatDateBR, type IsoDate } from './dates';

// ---------------------------------------------------------------------------
// Aceite dos termos e da política (A1, migração 0024)
// ---------------------------------------------------------------------------

/**
 * A Versão 2 dos termos e da política (A10, D-138, decisão D6): **o interruptor do dia do lançamento**. Desligado (o padrão), o app pede e
 * manda a versão 1, a "Versão preliminar", como antes. Ligado, quem já tem conta aceita a Versão 2 no próximo acesso, antes de usar o
 * app (`legal-gate.tsx`), e o cadastro manda a 2. O banco já aceita as duas (migração 0055), então a troca no dia é só esta linha e uma
 * nova publicação do app. Ligar só depois de o site publicar os textos da Versão 2 (com `EXPO_PUBLIC_SITE_URL` no app, para os links).
 * A demonstração nunca mostra o aceite.
 */
export const LEGAL_VERSION_2_ON = false;

/**
 * A versão mais nova que o banco conhece: a mesma de `clarevo_legal_version()` (o teste confere a última migração). É o `current` que
 * `my_legal_acceptance` devolve; o app decide pela versão que pede (`LEGAL_VERSION`), não por ela.
 */
export const LEGAL_LATEST_VERSION = 2;

/** A versão que o app pede: a 2 com o interruptor ligado, a 1 sem ele. Os testes passam os dois estados. */
export function legalVersionRequired(v2On: boolean = LEGAL_VERSION_2_ON): number {
  return v2On ? 2 : 1;
}

/**
 * A versão que o app pede e aceita agora (`legalVersionRequired()`): vai nos metadados do cadastro, e o banco grava o aceite quando a
 * pessoa entra pela primeira vez. Muda só pelo interruptor (`LEGAL_VERSION_2_ON`); uma Versão 3 pediria uma migração nova.
 */
export const LEGAL_VERSION = legalVersionRequired();

/** O aceite da própria pessoa, como `my_legal_acceptance` devolve: a versão vigente, a última aceita (nula se nenhuma) e quando. */
export interface LegalAcceptance {
  current: number;
  version: number | null;
  acceptedAt: string | null;
}

/** Lê a resposta de `my_legal_acceptance` e de `accept_legal_terms`. Fora do formato, erro (o app não mostra o aviso). */
export function parseLegalAcceptance(raw: unknown): LegalAcceptance {
  if (!raw || typeof raw !== 'object') throw new Error('aceite_invalido');
  const r = raw as Record<string, unknown>;
  const current = r.current;
  const version = r.version ?? null;
  const acceptedAt = r.accepted_at ?? null;
  if (typeof current !== 'number' || !Number.isInteger(current) || current < 1) throw new Error('aceite_invalido');
  if (version !== null && (typeof version !== 'number' || !Number.isInteger(version) || version < 1)) throw new Error('aceite_invalido');
  if (acceptedAt !== null && (typeof acceptedAt !== 'string' || Number.isNaN(Date.parse(acceptedAt)))) throw new Error('aceite_invalido');
  return { current, version: version as number | null, acceptedAt: acceptedAt as string | null };
}

/** Se a pessoa precisa aceitar a versão que o app pede (`required`, por padrão `LEGAL_VERSION`): nunca aceitou, ou aceitou uma anterior. */
export function legalAcceptanceNeeded(a: LegalAcceptance, required: number = LEGAL_VERSION): boolean {
  return a.version === null || a.version < required;
}

/**
 * O que o aviso de aceite mostra (`legal-gate.tsx`): `primeiro` para quem nunca aceitou (contas de antes do registro do aceite), com a
 * idade; `atualizado` para quem aceitou uma versão anterior (a Versão 2, A10); nulo quando não há o que aceitar. `site`: se o app tem o
 * endereço do site (`EXPO_PUBLIC_SITE_URL`). Sem ele, a versão nova não é pedida (nulo): o aviso pede para ler os dois textos, e não
 * haveria link para eles (A7); o pedido espera o app ser publicado de novo com o endereço. O primeiro aceite continua como antes.
 */
export function legalGateMode(a: LegalAcceptance, required: number = LEGAL_VERSION, site: boolean = true): 'primeiro' | 'atualizado' | null {
  if (!legalAcceptanceNeeded(a, required)) return null;
  if (a.version === null) return 'primeiro';
  return site ? 'atualizado' : null;
}

/** O aviso de aceite: aparece uma vez, por cima do app, até a pessoa aceitar (ou sair da conta). */
export const LEGAL_ACCEPT_TEXT = {
  title: 'Termos de uso e política de privacidade',
  /** Quem ainda não tem aceite guardado (contas criadas antes do registro do aceite). */
  first: 'Para continuar, confirme que tem 18 anos ou mais e que concorda com os termos de uso e a política de privacidade do Clarevo.',
  /** Versão nova que pede novo aceite (A5; a Versão 2, A10, D-138). */
  updated:
    'Os termos de uso e a política de privacidade foram atualizados para a Versão 2. Para continuar usando o Clarevo, leia os dois textos e confirme que concorda.',
  terms: 'Ler os termos de uso',
  privacy: 'Ler a política de privacidade',
  /** Na versão nova: a página de versões do site, com o resumo do que mudou. */
  changes: 'Ver o que mudou',
  accept: 'Aceitar e continuar',
  signOut: 'Sair da conta',
  /** Quem não concorda (Termos, seção 8). */
  disagree: 'Se não concordar, você pode exportar os seus dados e excluir a conta.',
  export: 'Exportar meus dados',
  delete: 'Excluir minha conta',
  failed: 'Não foi possível guardar o aceite agora. Tente de novo em instantes.',
  openFailed: 'Não foi possível abrir a página agora. Tente de novo em instantes.',
} as const;

/**
 * Próxima versão dos textos, anunciada com pelo menos 30 dias de antecedência (A5): a versão, o dia em que passa a valer e um resumo
 * curto do que muda. `null` quando não há mudança marcada. Junto com a troca, a equipe manda o aviso por e-mail.
 */
export interface LegalNextVersion {
  version: number;
  effectiveOn: IsoDate;
  summary: string;
}

export const LEGAL_NEXT: LegalNextVersion | null = null;

/** Antecedência mínima do aviso, em dias (A5). */
export const LEGAL_NOTICE_DAYS = 30;

/** O aviso no Resumo enquanto a próxima versão não vale; nulo sem mudança marcada ou depois que ela passa a valer. */
export function legalChangeNotice(next: LegalNextVersion | null, today: IsoDate): string | null {
  if (!next || today >= next.effectiveOn) return null;
  return `Os termos de uso e a política de privacidade mudam em ${formatDateBR(next.effectiveOn)}. ${next.summary}`;
}

/** O link do aviso: a página de versões do site. */
export const LEGAL_NOTICE_LINK = 'Ver o que muda';
