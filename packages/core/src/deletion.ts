import { BUSINESS_TEXT } from './business';
import type { BusinessContext } from './business';
import { BUSINESS_PEOPLE_TEXT, canEndBusiness } from './business-people';
import type { BusinessMember } from './business-people';
import { FAMILY_DEPARTED_NAME, FAMILY_TEXT, canEndFamily } from './family';
import type { FamilyOverview } from './family';
import type { RepoErrorCode } from './repository';

/**
 * Excluir minha conta (D-058, Ciclo P), pelas regras de docs/00 (a confirmar com advogado: os prazos de guarda e os textos finais).
 * Regras puras, repetidas no banco por `delete_my_account(p_confirmation, p_key)` (migração 0015):
 *
 * 1. Quem exclui perde o acesso na hora e não desfaz. O e-mail fica livre para uma conta nova, que começa vazia.
 * 2. O Pessoal inteiro é apagado de verdade (não é exclusão lógica).
 * 3. Família: quem é titular com outras pessoas ativas precisa passar a titularidade ou remover as pessoas antes (`transferir_antes`).
 *    Titular sozinha ou sozinho: a Família é encerrada e os dados dela são apagados como no Pessoal. Membro ou leitor sai da Família, e
 *    o que anotou continua como histórico da casa, com a autoria "Pessoa que saiu" (nome e e-mail apagados).
 * 4. Benefício pela empresa: a licença ativa termina no ato (a empresa vê só que terminou) e os direitos ao plano são apagados.
 * 5. Nada é mantido por garantia além do item 3 e do que continua por um prazo, pela lei ou para a exclusão valer (`DELETE_TEXT.kept`,
 *    a mesma lista de "O que pode continuar depois da exclusão?" em `docs/legal/exclusao-de-conta.md` e da Política, seção 11): o
 *    registro de acesso (6 meses, migração 0052), a lista de contas excluídas (30 dias, migração 0054), as cópias de segurança (7 dias),
 *    os registros dos fornecedores, as mensagens ao suporte, os dados de pagamento no Asaas e o e-mail do convite da empresa. O rastro
 *    técnico da pessoa (P-010) sai junto.
 *
 * Nada aqui lê dados da pessoa nem grava. A tela mostra o que o banco vai fazer; quem decide é o banco.
 */

/** A palavra que a pessoa digita para confirmar. O banco aceita só esta, exatamente; o app aceita também minúsculas e espaços nas pontas. */
export const DELETE_CONFIRMATION_WORD = 'EXCLUIR';

/** O que a pessoa digitou, pronto para comparar: sem os espaços das pontas e em maiúsculas. */
export function normalizeDeleteConfirmation(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLocaleUpperCase('pt-BR') : '';
}

/** A confirmação vale? O que o app envia ao banco é sempre `DELETE_CONFIRMATION_WORD`, nunca o texto digitado. */
export function deleteConfirmationError(input: unknown): 'confirmacao_invalida' | null {
  return normalizeDeleteConfirmation(input) === DELETE_CONFIRMATION_WORD ? null : 'confirmacao_invalida';
}

/**
 * O que acontece com a Família da pessoa ao excluir a conta:
 * - 'nenhuma': não está em nenhuma Família;
 * - 'sai': membro ou leitor (sai, e o que anotou continua com a autoria "Pessoa que saiu");
 * - 'encerra': titular sem outra pessoa ativa (a Família é encerrada e os dados dela, apagados);
 * - 'bloqueia': titular com outras pessoas ativas (precisa passar a titularidade ou remover as pessoas antes).
 */
export type DeleteFamilyOutcome = 'nenhuma' | 'sai' | 'encerra' | 'bloqueia';

export function deleteFamilyOutcome(family: Pick<FamilyOverview, 'role' | 'members'> | null | undefined): DeleteFamilyOutcome {
  if (!family) return 'nenhuma';
  if (family.role !== 'titular') return 'sai';
  return canEndFamily(family.members) ? 'encerra' : 'bloqueia';
}

/**
 * O que acontece com o negócio da pessoa ao excluir a conta (negócio compartilhado, D-116 e D-120; migração 0043):
 * - 'nenhum': não participa de nenhum negócio;
 * - 'proprio': administra um negócio sem outras pessoas ativas (é apagado junto, como o Pessoal; a tela fica como antes);
 * - 'sai': participa do negócio de outra pessoa (sai, e o que anotou continua lá com a autoria "Pessoa que saiu");
 * - 'bloqueia': administra um negócio com outras pessoas ativas que anotam ou só veem (passa a administração ou remove as pessoas
 *   antes, D-123). A Contabilidade não bloqueia: o negócio é apagado como hoje, e ela perde o acesso.
 * `people` indefinido enquanto as pessoas não chegaram: quem administra conta como 'proprio' (a tela espera antes de deixar confirmar).
 */
export type DeleteBusinessOutcome = 'nenhum' | 'proprio' | 'sai' | 'bloqueia';

export function deleteBusinessOutcome(
  business: Pick<BusinessContext, 'role'> | null | undefined,
  people: { members: readonly (Pick<BusinessMember, 'status' | 'isMe'> & { role?: BusinessMember['role'] })[] } | null | undefined,
): DeleteBusinessOutcome {
  if (!business) return 'nenhum';
  if (business.role !== 'titular') return 'sai';
  return people && !canEndBusiness(people.members) ? 'bloqueia' : 'proprio';
}

/**
 * Os códigos que `delete_my_account` lança, além dos comuns (nao_autenticado, chave_invalida, chave_reutilizada). negocio_com_membros:
 * quem administra um negócio com outras pessoas ativas (negócio compartilhado, D-116, migração 0043).
 */
export const DELETE_ERROR_CODES: readonly RepoErrorCode[] = ['confirmacao_invalida', 'transferir_antes', 'negocio_com_membros'];

export const DELETE_TEXT = {
  /** Item de Conta (o último, sem destaque de alerta). */
  entry: 'Excluir minha conta',
  /** Embaixo do nome, na linha de Conta (D-141): o toque só abre a tela que explica; nada é apagado nele. */
  entryCaption: 'A próxima tela mostra o que é apagado e o que continua.',
  entryHint: 'Apaga a sua conta e os seus dados. Antes de confirmar, a próxima tela mostra o que é apagado e o que continua.',
  entryButton: 'Ver o que é apagado',
  /** O nome acessível começa pelo texto visível do botão (WCAG 2.5.3). */
  entryA11y: 'Ver o que é apagado ao excluir minha conta e o que continua',
  /** A tela. */
  title: 'Excluir minha conta',
  intro: 'Ao excluir, você perde o acesso na hora e não é possível desfazer. O seu e-mail fica livre para uma conta nova, que começa vazia.',
  erasedTitle: 'O que é apagado',
  erased: [
    'Tudo o que você anotou no seu Pessoal e no seu espaço Negócio, se tiver um, como gastos, recebimentos, contas a pagar, gastos fixos, parcelamentos e contas do ano. Os dados são apagados de verdade, não ficam só escondidos.',
    'As metas e o que você guardou ou retirou delas, e os investimentos e o que você registrou neles. Também os cartões, as compras e as faturas, as notas fiscais, o orçamento, o limite e a renda de referência.',
    'Bancos e carteira, as assinaturas, as importações e a revisão dos últimos meses. Também o que você respondeu sobre guardar dinheiro por mês e em "Como você conheceu o Clarevo?".',
    'O histórico de operações e de atividade da sua conta, menos o registro de acesso que a lei manda guardar.',
    'Se você usa o Clarevo como benefício da empresa, o benefício termina na hora. A empresa vê só que a licença terminou.',
  ],
  keptTitle: 'O que continua',
  /**
   * O que continua depois da exclusão, cada item pelo seu prazo (D-138): o mesmo de `docs/legal/exclusao-de-conta.md` e da Política de
   * Privacidade (seções 3.5, 3.9, 3.11 e 11). A Família de outras pessoas vem logo abaixo, em "Sua Família".
   */
  keptIntro: 'Depois da exclusão, continua guardado só o que está nesta parte, cada item pelo seu prazo. Fora isso, o Clarevo não guarda nada por garantia.',
  kept: [
    'O registro de acesso exigido pelo Marco Civil da Internet, com o identificador da conta, o endereço IP e a data e a hora das entradas no app. A lei manda guardar cada registro por 6 meses, e depois ele é apagado automaticamente, salvo se uma autoridade pedir que ele seja guardado por mais tempo.',
    'Os registros técnicos dos fornecedores, como o das entradas no serviço de autenticação, com o e-mail e o endereço IP, pelo prazo de cada um.',
    'As cópias de segurança do banco de dados, uma por dia, guardadas por 7 dias. Os dados apagados podem ficar nelas até elas serem descartadas.',
    'A lista de contas excluídas, só com o identificador da conta e a hora da exclusão, por 30 dias. Ela serve para refazer a exclusão se for preciso restaurar uma cópia de segurança.',
    'As mensagens que você trocou com o suporte ou com a privacidade, por até 5 anos depois da última.',
    'Os dados de pagamento guardados pelo Asaas e o documento fiscal de cada pagamento, pelo prazo da lei.',
    'Se você recebeu o Clarevo como benefício, o e-mail que a empresa informou no convite continua na licença encerrada, como registro da empresa.',
  ],
  /** A Família de quem excluiu, conforme o papel. */
  familyTitle: 'Sua Família',
  familyNone: 'Você não está em nenhuma Família.',
  familyLoading: 'Conferindo a sua Família…',
  familyLeaves: (familyName: string): string =>
    `Você sai da Família ${familyName}. O que você anotou continua lá, como histórico da casa, com a autoria "${FAMILY_DEPARTED_NAME}". O seu nome e o seu e-mail são apagados.`,
  familyEnds: (familyName: string): string =>
    `Você é a única pessoa ativa da Família ${familyName}. Ela é encerrada e os dados dela são apagados, como o seu Pessoal.`,
  familyBlocked: (familyName: string): string =>
    `Você é titular da Família ${familyName} e há outras pessoas nela. Antes de excluir a conta, passe a titularidade para outra pessoa ou remova as pessoas da Família.`,
  familyBlockedHow: `Na Família, toque em "${FAMILY_TEXT.manage}" ao lado de uma pessoa e escolha "${FAMILY_TEXT.transfer}" ou "${FAMILY_TEXT.remove}".`,
  familyOpen: 'Abrir a Família',
  /** O negócio de quem exclui (só com outras pessoas: sozinha, a tela fica como antes, e o negócio entra em "O que é apagado"). */
  businessTitle: 'Espaço Negócio',
  businessLoading: 'Conferindo o seu negócio…',
  businessLeaves: (businessName: string): string =>
    `Você sai do negócio ${businessName}. O que você anotou continua lá, como histórico, com a autoria "${FAMILY_DEPARTED_NAME}". O seu nome e o seu e-mail são apagados.`,
  businessBlocked: (businessName: string): string =>
    `Você administra o negócio ${businessName} e há outras pessoas nele. Antes de excluir a conta, remova as outras pessoas do negócio.`,
  businessBlockedHow: `Em "${BUSINESS_TEXT.overviewTitle}", toque em "${BUSINESS_PEOPLE_TEXT.manage}" ao lado de cada pessoa e escolha "${BUSINESS_PEOPLE_TEXT.remove}".`,
  /** Com o Plus aberto (D-123), passar a administração também resolve; com ele fechado, a tela fica como antes (nada novo aparece). */
  businessBlockedPlus: (businessName: string): string =>
    `Você administra o negócio ${businessName} e há outras pessoas nele. Antes de excluir a conta, passe a administração para outra pessoa ou remova as outras pessoas do negócio.`,
  businessBlockedHowPlus: `Em "${BUSINESS_TEXT.overviewTitle}", toque em "${BUSINESS_PEOPLE_TEXT.manage}" ao lado de uma pessoa e escolha "${BUSINESS_PEOPLE_TEXT.transfer}" ou "${BUSINESS_PEOPLE_TEXT.remove}".`,
  businessOpen: BUSINESS_TEXT.accountOpen,
  /** A primeira linha de "O que é apagado" para quem participa do negócio de outra pessoa: o negócio dela não é apagado. */
  erasedPersonalOnly:
    'Tudo o que você anotou no seu Pessoal, como gastos, recebimentos, contas a pagar, gastos fixos, parcelamentos e contas do ano. Os dados são apagados de verdade, não ficam só escondidos.',
  familyGeneral:
    'Para quem está em uma Família, funciona assim. Quem anota ou só vê sai da Família, e o que anotou fica lá com o nome "Pessoa que saiu". Quem é titular e tem outras pessoas na Família precisa passar a titularidade antes. Se a Família tem só a pessoa titular, a Família é apagada junto.',
  /** Exportar antes (D-047). */
  exportTitle: 'Antes de excluir',
  exportHint: 'Depois de excluir, não há como recuperar. Se quiser guardar uma cópia, exporte os seus dados antes.',
  exportButton: 'Exportar meus dados antes',
  /** Confirmar. */
  confirmTitle: 'Confirmar',
  confirmLabel: 'Digite EXCLUIR para confirmar',
  confirmHint: 'Escreva a palavra EXCLUIR, em maiúsculas ou minúsculas.',
  submit: 'Excluir minha conta',
  submitBusy: 'Excluindo…',
  cancel: 'Cancelar',
  /** Demonstração: a tela abre e explica, mas nada é apagado. */
  demo: 'Na demonstração nada é apagado. Para excluir uma conta de verdade, entre com uma conta sua.',
  /** Depois de excluir: a tela de entrada mostra a faixa e a rota /conta-excluida o texto completo. */
  done: 'Sua conta foi excluída.',
  doneTitle: 'Sua conta foi excluída',
  doneBody: 'Os seus dados foram apagados e o seu e-mail ficou livre. Se um dia quiser voltar, é só criar uma conta nova, que começa vazia.',
  doneCreate: 'Criar uma conta',
  doneStart: 'Voltar ao início',
  /** Resposta perdida: a sessão terminou depois de pedir a exclusão, sem a confirmação do servidor. */
  unsureTitle: 'Não foi possível confirmar a exclusão',
  unsureBody:
    'A conexão caiu antes da resposta e você saiu da conta neste aparelho. Entre de novo para conferir: se a conta foi excluída, o seu e-mail está livre; se não, a conta e os seus dados continuam como estavam.',
  unsureEnter: 'Entrar',
  /** "Quem vê estes dados?". */
  whoSees:
    'Quem exclui a conta apaga o Pessoal inteiro, de verdade. Na Família, quem sai deixa o que anotou como histórico da casa, com a autoria "Pessoa que saiu", sem nome e sem e-mail. Se a pessoa é a única titular, a Família é apagada junto. A empresa só vê que a licença terminou.',
  whoSeesLink: 'Excluir minha conta',
} as const;

/** Mensagens de erro da tela. O que não é conhecido cai em `failed`. */
export const DELETE_ERROR_TEXT = {
  confirmacao_invalida: 'Digite EXCLUIR para confirmar.',
  transferir_antes: 'Antes de excluir a conta, passe a titularidade da Família para outra pessoa ou remova as outras pessoas dela.',
  /** Quem administra um negócio com outras pessoas ativas (negócio compartilhado, 0043; passar a administração, D-123). */
  negocio_com_membros: 'Antes de excluir a conta, passe a administração do seu negócio para outra pessoa ou remova as outras pessoas dele.',
  rede: 'Sem conexão no momento. Tente de novo: se a conta já tiver sido excluída, você sai dela.',
  failed: 'Não foi possível excluir a conta agora. Tente de novo.',
} as const;

/** negocio_com_membros com o Plus fechado: a frase de antes da D-123 (sem passar a administração, que só aparece com o Plus aberto). */
const NEGOCIO_COM_MEMBROS_SEM_PLUS = 'Antes de excluir a conta, remova as outras pessoas do seu negócio.';

/**
 * Texto de um erro da tela; o que não é conhecido cai em "Não foi possível excluir a conta agora...". `plusOpen` falso: negocio_com_membros
 * fica com a frase de antes (com o Plus fechado, nada novo aparece no app).
 */
export function deleteErrorText(code: string, plusOpen = true): string {
  if (code === 'negocio_com_membros' && !plusOpen) return NEGOCIO_COM_MEMBROS_SEM_PLUS;
  return (DELETE_ERROR_TEXT as Record<string, string>)[code] ?? DELETE_ERROR_TEXT.failed;
}

/** O resumo do que acontece com a Família, em uma frase (a tela escolhe a frase pelo resultado de `deleteFamilyOutcome`). */
export function deleteFamilyText(outcome: DeleteFamilyOutcome, familyName: string): string {
  switch (outcome) {
    case 'nenhuma':
      return DELETE_TEXT.familyNone;
    case 'sai':
      return DELETE_TEXT.familyLeaves(familyName);
    case 'encerra':
      return DELETE_TEXT.familyEnds(familyName);
    case 'bloqueia':
      return DELETE_TEXT.familyBlocked(familyName);
  }
}

/**
 * A pessoa pode confirmar? Só com a palavra certa, sem Família que exija passar a titularidade antes e sem negócio com outras pessoas que
 * exija removê-las antes (D-120); fora da demonstração o banco decide o resto.
 */
export function canSubmitDelete(input: unknown, outcome: DeleteFamilyOutcome, business: DeleteBusinessOutcome = 'nenhum'): boolean {
  return deleteConfirmationError(input) === null && outcome !== 'bloqueia' && business !== 'bloqueia';
}

/** As linhas de "O que é apagado": quem participa do negócio de outra pessoa não apaga aquele negócio (o que anotou fica lá). */
export function deleteErasedLines(business: DeleteBusinessOutcome): readonly string[] {
  return business === 'sai' ? [DELETE_TEXT.erasedPersonalOnly, ...DELETE_TEXT.erased.slice(1)] : DELETE_TEXT.erased;
}

/**
 * A frase do negócio na tela (só para 'sai' e 'bloqueia'; nos outros casos a tela fica como antes). Com o Plus aberto, o bloqueio também
 * oferece passar a administração (D-123); com ele fechado, a frase de antes.
 */
export function deleteBusinessText(outcome: DeleteBusinessOutcome, businessName: string, plusOpen = false): string | null {
  if (outcome === 'sai') return DELETE_TEXT.businessLeaves(businessName);
  if (outcome === 'bloqueia') return plusOpen ? DELETE_TEXT.businessBlockedPlus(businessName) : DELETE_TEXT.businessBlocked(businessName);
  return null;
}

/** Como resolver o bloqueio, com ou sem o Plus aberto (D-123). */
export function deleteBusinessHow(plusOpen = false): string {
  return plusOpen ? DELETE_TEXT.businessBlockedHowPlus : DELETE_TEXT.businessBlockedHow;
}

/**
 * A exclusão neste aparelho quando a resposta se perde. A tela marca a intenção ANTES de chamar o banco:
 * - 'em-andamento': o pedido saiu e o servidor ainda não respondeu (a conexão caiu, ou a resposta se perdeu);
 * - 'confirmada': o servidor respondeu que a conta foi excluída;
 * - 'nenhuma': nada foi pedido, ou o servidor recusou (a conta segue).
 * Se o servidor excluiu a conta e a resposta se perdeu, a sessão cai sozinha pouco depois (o servidor já não conhece a pessoa); sem a
 * intenção marcada, o app abriria a tela Entrar sem limpar o aparelho e sem dizer nada.
 */
export type DeletionAttempt = 'nenhuma' | 'em-andamento' | 'confirmada';

export interface DeletionIntent {
  /** O pedido vai ser enviado. */
  begin(): void;
  /** O servidor respondeu que a conta foi excluída. */
  confirm(): void;
  /** O servidor recusou (ou a pessoa desistiu antes de pedir): a conta segue. */
  clear(): void;
  /** Lido uma única vez, quando a sessão termina; volta a 'nenhuma'. */
  consume(): DeletionAttempt;
}

/** O marcador fica só na memória do app (nunca em disco). */
export function createDeletionIntent(): DeletionIntent {
  let state: DeletionAttempt = 'nenhuma';
  return {
    begin() {
      state = 'em-andamento';
    },
    confirm() {
      state = 'confirmada';
    },
    clear() {
      state = 'nenhuma';
    },
    consume() {
      const s = state;
      state = 'nenhuma';
      return s;
    },
  };
}

/** Os códigos em que o servidor não respondeu: o resultado é incerto e a mesma chave deve ser reenviada. */
export const DELETE_UNCERTAIN_CODES: readonly string[] = ['rede', 'desconhecido'];

/** A falha deixa o resultado incerto (a conta pode ter sido excluída)? Qualquer outra é uma recusa definitiva: a conta segue. */
export function deleteOutcomeUncertain(code: string): boolean {
  return DELETE_UNCERTAIN_CODES.includes(code);
}

/** O que o app faz quando a sessão termina. */
export type DeletionSessionEnd = {
  /** A tela de entrada que aparece: a conta foi excluída, ou não foi possível confirmar. */
  screen: 'excluida' | 'nao-confirmada';
  /** O aparelho esquece a pessoa (preferências, memórias, lembretes agendados). */
  forgetDevice: boolean;
};

/**
 * A sessão terminou. Com a exclusão confirmada, a tela "Sua conta foi excluída" (o aparelho já foi limpo pela tela). Com o pedido
 * enviado e sem confirmação (a resposta se perdeu e a sessão caiu), o aparelho é limpo do mesmo jeito e a tela diz que não foi possível
 * confirmar, para a pessoa entrar de novo e conferir. Sair do aparelho por vontade própria não é uma exclusão. Sem pedido de
 * exclusão, nada muda aqui (nulo): vale o fluxo de sempre (sessão expirada ou saída manual).
 */
export function sessionEndAfterDeletion(attempt: DeletionAttempt, manualSignOut: boolean): DeletionSessionEnd | null {
  if (attempt === 'confirmada') return { screen: 'excluida', forgetDevice: false };
  if (attempt === 'em-andamento' && !manualSignOut) return { screen: 'nao-confirmada', forgetDevice: true };
  return null;
}
