import { BUSINESS_TEXT } from './business';
import { FAMILY_TEXT, contextName, roleCanWrite, type FamilyRole } from './family';
import type { ContextKind } from './records';

/**
 * Seletor de espaço sempre à vista (D-113b, 18/11/2026). Retorno de quem testa: no alto de Análises ("Pessoal · Novembro de 2026"), uma
 * pessoa perguntou "Como eu mudo a versão do pessoal para o de negócios?", e o espaço Negócio só se criava por um card de Conta. O Enzo
 * pede o seletor à vista: nas abas que dependem do espaço (Resumo, Movimentos e Metas), o seletor aparece sempre, mesmo só com o
 * Pessoal, com um "+" enquanto houver um espaço para criar (o Negócio e a Família); nas telas de consulta, a pílula do espaço abre a
 * mesma folha, para trocar de espaço e criar. Formulários e detalhes continuam com a pílula fixa.
 *
 * Estudo de 25/11/2026 (D-125, sinal 22): o seletor para quem só tem o Pessoal e o "Pessoal" repetido em Metas pareciam descuido; o seletor
 * das abas e a pílula que troca de espaço passaram a aparecer só com mais de um espaço.
 *
 * Decisão de 27/11/2026 (retorno da Elis, aprovado pelo Enzo): "Eu não tô entendendo como chegar ou anotar coisas na área de negócios" e
 * "pra mim tá escondido". O seletor das abas volta a aparecer sempre, mesmo só com o Pessoal: compacto, com a pílula "Pessoal" e o "+"
 * discreto que abre "Criar um espaço" (`tabsSelector`). Cada tela continua dizendo o espaço uma vez só (Metas, só o seletor). A
 * pílula das telas de consulta segue a regra de 25/11 (só troca com mais de um espaço). Nos formulários que criam um registro novo
 * (Anotar gasto, Registrar recebimento, Anotar conta a pagar e os gastos fixos), a pílula "Salvando em ..." vira um botão e abre "Onde
 * salvar" (`formSpaceChoices`): os espaços em que a pessoa anota e, sem o negócio ou a Família, o que dá para criar. Editar um registro
 * que já existe continua com a pílula fixa (mudar de espaço é o "Mover para o espaço Negócio").
 */

/** Um espaço que a pessoa pode criar pela folha, na ordem da folha. */
export type CreatableSpace = 'negocio' | 'familia';

/** Um espaço que a pessoa tem, com o nome do seletor ("Pessoal", "Família" ou o nome do negócio). */
export interface SpaceChoice {
  kind: ContextKind;
  label: string;
}

/**
 * Os espaços da pessoa, na ordem do seletor (Pessoal, a Família e o negócio), e os que ela ainda pode criar (o Negócio primeiro, depois a
 * Família). `family` e `business` são `undefined` enquanto a leitura não chegou: o espaço não aparece e também não é oferecido para
 * criar (o "+" não pisca para quem já tem um). `null` é "não tem".
 */
export function spaceChoices(
  family: boolean | undefined,
  business: { name: string } | null | undefined,
): { spaces: SpaceChoice[]; creatable: CreatableSpace[] } {
  const spaces: SpaceChoice[] = [{ kind: 'pessoal', label: contextName('pessoal') }];
  if (family) spaces.push({ kind: 'familia', label: contextName('familia') });
  if (business) spaces.push({ kind: 'negocio', label: contextName('negocio', business.name) });
  const creatable: CreatableSpace[] = [];
  if (business === null) creatable.push('negocio');
  if (family === false) creatable.push('familia');
  return { spaces, creatable };
}

/**
 * O seletor das abas (decisão de 27/11/2026): aparece sempre, também só com o Pessoal. Só com o Pessoal, fica compacto, na largura da
 * pílula "Pessoal" e do "+", encostado à esquerda; com mais de um espaço, os espaços lado a lado, como antes. O "+" fica enquanto houver
 * um espaço para criar. A regra mora aqui, testada, para nenhuma aba voltar a esconder o seletor por conta própria.
 */
export function tabsSelector(choices: { spaces: readonly SpaceChoice[]; creatable: readonly CreatableSpace[] }): { shown: boolean; compact: boolean; plus: boolean } {
  return { shown: choices.spaces.length >= 1, compact: choices.spaces.length < 2, plus: choices.creatable.length > 0 };
}

/**
 * "Onde salvar" (decisão de 27/11/2026): os espaços em que a pessoa pode anotar, na ordem do seletor, e o que ela ainda pode criar. Quem
 * só vê a Família ou o negócio (leitor) não anota ali, então o espaço não aparece. `family` e `business` são `undefined` enquanto a
 * leitura não chegou (o espaço não aparece nem é oferecido para criar); `null` é "não tem".
 */
export function formSpaceChoices(
  family: { role: FamilyRole } | null | undefined,
  business: { name: string; role: FamilyRole } | null | undefined,
): { spaces: SpaceChoice[]; creatable: CreatableSpace[] } {
  const all = spaceChoices(family === undefined ? undefined : family !== null, business);
  const writes = (kind: ContextKind): boolean =>
    kind === 'pessoal' || (kind === 'familia' ? Boolean(family && roleCanWrite(family.role)) : Boolean(business && roleCanWrite(business.role)));
  return { spaces: all.spaces.filter((s) => writes(s.kind)), creatable: all.creatable };
}

/** A pílula do formulário troca de espaço quando há outro espaço para escolher ou um para criar; em só ver e exportar, fica fixa. */
export function formPillSwitches(choices: { spaces: readonly SpaceChoice[]; creatable: readonly CreatableSpace[] }, canWrite: boolean): boolean {
  return canWrite && (choices.spaces.length > 1 || choices.creatable.length > 0);
}

/** O espaço pedido pelo endereço de um formulário (`?espaco=negocio`); qualquer outro valor é ignorado (vale o espaço das telas). */
export function formSpaceParam(value: unknown): ContextKind | null {
  return value === 'pessoal' || value === 'familia' || value === 'negocio' ? value : null;
}

/**
 * O atalho "Anotar no negócio" (decisão de 27/11/2026), onde a pessoa escolhe o que anotar: só para quem tem o negócio e anota nele, e
 * só fora dele (no negócio, o botão principal já é "Anotar saída"). Sem o negócio, nada aparece ali: o caminho para criar fica na
 * pílula do formulário e no "+" do Resumo.
 */
export function businessShortcutShown(business: { role: FamilyRole } | null | undefined, viewing: ContextKind, canWrite: boolean): boolean {
  return Boolean(business) && roleCanWrite(business!.role) && viewing !== 'negocio' && canWrite;
}

/** O nome curto de um espaço para criar: "Negócio" ou "Família". */
const CREATABLE_NAME: Readonly<Record<CreatableSpace, string>> = { negocio: BUSINESS_TEXT.context, familia: FAMILY_TEXT.context };

/** Textos do seletor e da folha de espaços. */
export const SPACE_TEXT = {
  /** Nome acessível do "+" do seletor: "Criar um espaço: Negócio ou Família" (só o que ainda dá para criar). */
  createA11y: (creatable: readonly CreatableSpace[]): string => `Criar um espaço: ${creatable.map((k) => CREATABLE_NAME[k]).join(' ou ')}`,
  /** Título da folha quando só há o que criar. */
  createTitle: 'Criar um espaço',
  createIntro: 'Cada espaço guarda os próprios lançamentos. O Pessoal continua separado.',
  /** Título da folha aberta pela pílula, com mais de um espaço. */
  switchTitle: 'Escolher o espaço',
  /** Nome acessível do grupo dos espaços na folha. */
  switchGroup: 'Espaço',
  /** Nome acessível de um espaço na folha: "Pessoal", "Família" ou "Negócio Sacolé da Maria". */
  choiceA11y: (choice: SpaceChoice): string => (choice.kind === 'negocio' ? `${BUSINESS_TEXT.context} ${choice.label}` : choice.label),
  /** As opções de criar. */
  businessOption: BUSINESS_TEXT.accountTitle,
  businessHint: BUSINESS_TEXT.spaceHint,
  familyOption: FAMILY_TEXT.title,
  familyHint: FAMILY_TEXT.spaceHint,
  /** Nome acessível de uma opção de criar: o nome e a frase. */
  optionA11y: (kind: CreatableSpace): string =>
    kind === 'negocio' ? `${BUSINESS_TEXT.accountTitle}. ${BUSINESS_TEXT.spaceHint}` : `${FAMILY_TEXT.title}. ${FAMILY_TEXT.spaceHint}`,
  /** Dica da pílula que abre a folha (leitor de tela). */
  pillHint: 'Abre a escolha do espaço',
  close: 'Fechar',
  /** A folha da pílula dos formulários (decisão de 27/11/2026): onde o registro novo vai ficar. */
  saveTitle: 'Onde salvar',
  saveIntro: 'O que você já preencheu continua no formulário.',
  /** Nome acessível do grupo dos espaços na folha "Onde salvar". */
  saveGroup: 'Salvar em',
  /** Dica da pílula dos formulários (leitor de tela). */
  formPillHint: 'Abre a escolha de onde salvar',
  /** O espaço escolhido não abriu (as contas dele não chegaram): o formulário fica onde estava, com o que foi digitado. */
  saveFailed: 'Não foi possível abrir esse espaço agora. O formulário continua onde estava, com o que você preencheu.',
  /** O atalho de onde a pessoa escolhe o que anotar: abre Anotar saída no negócio. */
  businessShortcut: 'Anotar no negócio',
  /** Dica do atalho (leitor de tela): "Abre Anotar saída em Sacolé da Maria". */
  businessShortcutHint: (name: string): string => `Abre Anotar saída em ${contextName('negocio', name)}`,
} as const;
