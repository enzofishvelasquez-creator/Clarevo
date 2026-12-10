/**
 * Aceite dos termos de uso e da política de privacidade (A1, aprovada em 04/11/2026; migração 0024). Fica fora de legal.ts porque as
 * funções do servidor (WhatsApp e Telegram) embutem aquele arquivo.
 */
import { formatDateBR, type IsoDate } from './dates';

// ---------------------------------------------------------------------------
// Aceite dos termos e da política (A1, migração 0024)
// ---------------------------------------------------------------------------

/**
 * A Versão 2 dos termos e da política (A10, D-138, decisão D6): **as duas datas do lançamento**, uma constante cada, marcadas no dia do
 * lançamento (docs/05, passo 12ax; o teste aceite.test confere as duas). Os Termos da Versão 1 (seção 8) prometem o aviso de mudança com
 * pelo menos 30 dias de antecedência, no app e por e-mail. Por isso a troca tem duas fases:
 * - `LEGAL_V2_NOTICE_ON`, o dia do aviso (o do lançamento): dele em diante, quem se cadastra aceita a Versão 2 no cadastro, e quem já tem
 *   conta com a Versão 1 vê no Resumo o aviso "os termos mudam em <data>", com os links dos textos novos (`legal-notice.tsx`), sem travar
 *   nada. O e-mail de aviso é mandado pela equipe nesse dia.
 * - `LEGAL_V2_EFFECTIVE_ON`, o dia da vigência (pelo menos `LEGAL_NOTICE_DAYS` depois do aviso, o mesmo de [DATA DE VIGÊNCIA] no site):
 *   dele em diante, quem já tem conta aceita a Versão 2 no app, antes de usar (`legal-gate.tsx`), assim que o banco também disser que ela
 *   vale (a migração 0057, aplicada nesse dia: o app pede a menor entre as duas, `legalGateVersion`).
 * As duas nulas (o padrão, e também com uma só marcada): nada muda, e o app pede e manda a 1. Nada aparece sem o endereço do site no app
 * (`EXPO_PUBLIC_SITE_URL`, para os links), e a demonstração nunca mostra nada disso.
 */
export const LEGAL_V2_NOTICE_ON: IsoDate | null = null;
export const LEGAL_V2_EFFECTIVE_ON: IsoDate | null = null;

/**
 * A versão mais nova que o banco aceita: a mesma de `clarevo_legal_max_version()` (o teste confere a migração 0055). Não é a que vale
 * para quem já tem conta: essa é o `current` de `my_legal_acceptance` (1 até a 0057).
 */
export const LEGAL_LATEST_VERSION = 2;

/** O resumo do que muda na Versão 2, no aviso do app e no e-mail (docs/legal/versoes.md tem o resumo completo). */
export const LEGAL_V2_SUMMARY =
  'Assinatura na web por cartão ou Pix, desistência em 7 dias pelo app, registro de acesso por 6 meses e novos prazos de resposta.';

/** Antecedência mínima do aviso, em dias (A5; Termos, seção 8). */
export const LEGAL_NOTICE_DAYS = 30;

/** A próxima versão dos textos: a versão, o dia do aviso, o dia em que passa a valer e um resumo curto do que muda. */
export interface LegalNextVersion {
  version: number;
  noticeOn: IsoDate;
  effectiveOn: IsoDate;
  summary: string;
}

/** A Versão 2 com as duas datas; nula se faltar uma delas (nada muda). */
export function legalNextVersion(noticeOn: IsoDate | null, effectiveOn: IsoDate | null): LegalNextVersion | null {
  if (!noticeOn || !effectiveOn) return null;
  return { version: 2, noticeOn, effectiveOn, summary: LEGAL_V2_SUMMARY };
}

/** A mudança marcada (das duas constantes acima), ou nula. */
export const LEGAL_NEXT: LegalNextVersion | null = legalNextVersion(LEGAL_V2_NOTICE_ON, LEGAL_V2_EFFECTIVE_ON);

/** Em que fase da troca o dia está: `antes` do aviso (ou sem mudança marcada), no `aviso` (a vigência ainda não chegou) ou `vigente`. */
export type LegalPhase = 'antes' | 'aviso' | 'vigente';

export function legalPhase(next: LegalNextVersion | null, today: IsoDate): LegalPhase {
  if (!next || today < next.noticeOn) return 'antes';
  return today < next.effectiveOn ? 'aviso' : 'vigente';
}

/**
 * A versão que o cadastro manda (o banco grava o aceite quando a pessoa entra pela primeira vez): a nova a partir do aviso, com o endereço
 * do site no app (`site`, para o cadastro ter os links dos textos novos); antes, ou sem ele, a 1. Se o banco ainda não conhecer a nova
 * (migração 0055 não aplicada), nada é gravado e a pessoa aceita no app a vigente, sem travar.
 */
export function legalSignupVersion(next: LegalNextVersion | null, today: IsoDate, site: boolean): number {
  return next && site && legalPhase(next, today) !== 'antes' ? next.version : 1;
}

/** A versão que as datas do app pedem a quem já tem conta: a nova a partir da vigência; antes, a 1. */
export function legalRequiredVersion(next: LegalNextVersion | null, today: IsoDate): number {
  return next && legalPhase(next, today) === 'vigente' ? next.version : 1;
}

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

/**
 * A versão que o aviso de aceite pede e manda: a menor entre a que as datas do app pedem e a vigente do banco (`current`). Assim o
 * aceite da Versão 2 só aparece com as duas de acordo (a data chegou e a 0057 foi aplicada), em qualquer ordem: nunca se pede uma versão
 * que o banco ainda não aceita.
 */
export function legalGateVersion(a: LegalAcceptance, next: LegalNextVersion | null, today: IsoDate): number {
  return Math.min(legalRequiredVersion(next, today), a.current);
}

/** Se a pessoa precisa aceitar a versão pedida (`required`, de `legalGateVersion`): nunca aceitou, ou aceitou uma anterior. */
export function legalAcceptanceNeeded(a: LegalAcceptance, required: number): boolean {
  return a.version === null || a.version < required;
}

/**
 * O que o aviso de aceite mostra (`legal-gate.tsx`): `primeiro` para quem nunca aceitou (contas de antes do registro do aceite), com a
 * idade; `atualizado` para quem aceitou uma versão anterior (a Versão 2, A10); nulo quando não há o que aceitar. `required`: a versão
 * pedida (`legalGateVersion`). `site`: se o app tem o endereço do site (`EXPO_PUBLIC_SITE_URL`). Sem ele, a versão nova não é pedida
 * (nulo): o aviso pede para ler os dois textos, e não haveria link para eles (A7); o pedido espera o app ser publicado de novo com o
 * endereço. O primeiro aceite continua como antes.
 */
export function legalGateMode(a: LegalAcceptance, required: number, site: boolean): 'primeiro' | 'atualizado' | null {
  if (!legalAcceptanceNeeded(a, required)) return null;
  if (a.version === null) return 'primeiro';
  return site ? 'atualizado' : null;
}

/**
 * Se o aviso de aceite aparece (a mesma regra de `legal-gate.tsx`). É o que segura as outras ofertas (biometria e lembretes, em
 * `device-features.tsx` e `web-lock.tsx`) enquanto o aviso pode aparecer, e só então: sem o endereço do site ou sem as datas, o aviso da
 * Versão 2 não aparece, e as ofertas não ficam esperando por ele.
 */
export function legalGateNeeded(a: LegalAcceptance, next: LegalNextVersion | null, today: IsoDate, site: boolean): boolean {
  return legalGateMode(a, legalGateVersion(a, next, today), site) !== null;
}

/**
 * As versões que "Aceitar e continuar" tenta, em ordem. Quem nunca aceitou (contas de antes do registro do aceite) aceita a mesma do
 * cadastro do dia: a nova a partir do aviso, com o endereço do site, porque os links abrem os textos novos (e assim não precisa aceitar
 * de novo na vigência). Se o banco ainda não aceitar a nova (sem a migração 0055), a pedida (`legalGateVersion`), que ele sempre aceita.
 * Os outros aceitam só a pedida.
 */
export function legalAcceptVersions(a: LegalAcceptance, next: LegalNextVersion | null, today: IsoDate, site: boolean): number[] {
  const pedida = legalGateVersion(a, next, today);
  const cadastro = legalSignupVersion(next, today, site);
  return a.version === null && cadastro > pedida ? [cadastro, pedida] : [pedida];
}

/** A tentativa em curso de "Aceitar e continuar", guardada entre um toque e outro: a chave e a posição na lista de versões. */
export interface LegalAcceptAttempt {
  key: string | null;
  step: number;
}

/**
 * Aceita a primeira das versões (`legalAcceptVersions`) que o banco aceitar: passa à seguinte, com outra chave (`newKey`), só quando ele
 * recusa a versão (`versao_invalida`). Qualquer outra falha volta para quem chamou, e o toque seguinte continua da mesma versão, com a
 * mesma chave (`attempt`): se a resposta se perdeu depois de gravar, o banco devolve o mesmo resultado, em vez de recusar a chave
 * usada com outra versão. Quando dá certo, a tentativa volta ao começo.
 */
export async function acceptLegalInOrder(
  accept: (key: string, version: number) => Promise<LegalAcceptance>,
  versions: readonly number[],
  attempt: LegalAcceptAttempt,
  newKey: () => string,
): Promise<LegalAcceptance> {
  let i = Math.max(0, Math.min(attempt.step, versions.length - 1));
  attempt.key ??= newKey();
  for (;;) {
    try {
      const result = await accept(attempt.key, versions[i]!);
      attempt.key = null;
      attempt.step = 0;
      return result;
    } catch (e) {
      if (i + 1 >= versions.length || (e as { code?: unknown } | null)?.code !== 'versao_invalida') throw e;
      i += 1;
      attempt.step = i;
      attempt.key = newKey();
    }
  }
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
 * O aviso no Resumo (A5), só na fase do aviso e só para quem aceitou uma versão anterior à nova (`accepted`; quem se cadastrou com a nova,
 * ou sem aceite lido, não vê). Nulo fora disso. O app mostra só com o endereço do site, com os links dos textos (`LEGAL_NOTICE_LINKS`).
 */
export function legalChangeNotice(next: LegalNextVersion | null, today: IsoDate, accepted: number | null): string | null {
  if (!next || legalPhase(next, today) !== 'aviso' || accepted === null || accepted >= next.version) return null;
  return `Os termos de uso e a política de privacidade mudam em ${formatDateBR(next.effectiveOn)}. ${next.summary}`;
}

/** Os links do aviso: os textos novos e a página de versões do site, com o que muda. */
export const LEGAL_NOTICE_LINKS = {
  terms: LEGAL_ACCEPT_TEXT.terms,
  privacy: LEGAL_ACCEPT_TEXT.privacy,
  changes: 'Ver o que muda',
} as const;
