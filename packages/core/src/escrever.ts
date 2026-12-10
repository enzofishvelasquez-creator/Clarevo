import { fold } from './comprovante/texto';
import type { IsoDate } from './dates';
import { MAX_RECORD_CENTS, formatBRL, type Cents } from './money';
import type { ContextKind, RecordKind } from './records';
import { TELEGRAM_TEXT } from './telegram/app';
import { businessMessageRest, readWhatsAppMessage, whatsappCategory, type ChatNoteSpace, type WhatsAppParseError } from './whatsapp/mensagem';

/**
 * "Escreva como no Telegram" (D-135, item 8, estudo de 01/12/2026): em Anotar gasto e Registrar recebimento novos, um campo de texto
 * ("mercado 52,30") que preenche o formulário com o mesmo leitor das mensagens do Telegram (`readWhatsAppMessage`, D-076 e D-080). Regra
 * fixa, sem IA, no aparelho; nada é gravado: a pessoa confere e toca em Salvar. O texto escrito não é guardado.
 *
 * - O que o leitor entende entra no formulário: descrição, valor, categoria, data, o tipo ("recebi 1500 salário" troca para Registrar
 *   recebimento) e a compra no cartão quando o texto diz "cartão" (D-089 C).
 * - A palavra "negócio" no começo passa o formulário para o espaço Negócio só quando a pessoa tem um e anota nele (D-131 e D-133); senão,
 *   a palavra é ignorada e o resto é lido como sempre. No próprio espaço Negócio, o texto é lido com as regras do negócio (as categorias
 *   dele, "vendi", o DAS), como a mensagem que começa com "negócio".
 * - Os comandos do Telegram que não são anotação (DESFAZER, AJUDA, o código de ligar, DESLIGAR) e o texto que não dá para ler recebem uma
 *   dica curta, com exemplos, sem nenhuma ação.
 * - O formulário de onde se escreve conta (QA de 04/12/2026 e revisão independente da D-138): em Anotar gasto, tudo como no Telegram (o
 *   texto sem sinal é gasto; "+", "recebi" e as outras palavras de recebimento, ou uma descrição só de recebimento, como "salário 3000",
 *   passam para Registrar recebimento). Registrar recebimento (e Anotar entrada, no negócio) é o espelho: o texto fica recebimento, a não
 *   ser que diga gasto, e passa para Anotar gasto, com o aviso da troca, com
 *   - o "-" na frente ou uma palavra de gasto ("paguei", "gastei", "comprei", "gasto", "pago", "compra", "despesa");
 *   - uma descrição só de gasto: a de uma categoria de gasto e de nenhuma de recebimento ("mercado 52,30", "luz 120", "gasolina 200"), ou
 *     um boleto ou uma fatura ("boleto 200", "fatura 1200");
 *   - a palavra "cartão" com uma descrição que não é de recebimento ("livro 80 cartão": compra no cartão).
 *   Fica recebimento a descrição de recebimento, mesmo com "cartão" ("venda 300 cartão": a venda paga no cartão, sem o cartão), e a que
 *   pode ser dos dois lados ("freela 800", "pix 200", e o que também se recebe, como "aluguel 1500" ou "consulta 200"). A leitura do
 *   Telegram (`readWhatsAppMessage`) não muda: lá não há formulário, e o texto sem sinal é gasto.
 */

/** O que o texto preenche: tudo o que o leitor entendeu, e o espaço em que a anotação fica. */
export interface WrittenNoteFill {
  type: 'preencher';
  kind: RecordKind;
  amountCents: Cents;
  occurredOn: IsoDate;
  description: string;
  category: string | null;
  /** Compra no cartão (D-089 C): "farmácia 41 cartão", com o nome do cartão depois da palavra, se vier. Só em gasto. */
  card: { hint: string | null } | null;
  /** O espaço do formulário ou, com a palavra "negócio" e o negócio em que a pessoa anota, o negócio. */
  space: ContextKind;
}

/** Por que o texto não preencheu: um comando do Telegram, o pedido de exemplos (texto vazio, AJUDA) ou um motivo do leitor. */
export type WrittenNoteHint = 'exemplos' | 'ligar' | 'desfazer' | 'desligar' | Exclude<WhatsAppParseError, 'codigo_invalido'>;

export type WrittenNote = WrittenNoteFill | { type: 'dica'; hint: WrittenNoteHint };

/** Onde se escreve: o espaço do formulário, se o negócio pode receber o texto e, opcional, o tipo do formulário (gasto, se não vier). */
export interface WrittenNoteWhere {
  space: ContextKind;
  businessAllowed: boolean;
  /** Anotar gasto ('despesa', o padrão) ou Registrar recebimento ('receita'): o texto sem sinal de tipo fica no tipo do formulário. */
  kind?: RecordKind;
}

/**
 * As palavras de gasto do leitor do Telegram (`EXPENSE_WORDS` de `whatsapp/mensagem.ts`, que não é exportada para a função do servidor não
 * mudar). O teste confere que o leitor trata cada uma como palavra de gasto, e que nenhuma outra palavra comum de gasto ficou de fora.
 */
export const WRITTEN_EXPENSE_WORDS: readonly string[] = ['gastei', 'gasto', 'paguei', 'pago', 'comprei', 'compra', 'despesa'];
const EXPENSE_WORD_SET = new Set(WRITTEN_EXPENSE_WORDS);

/** Pontuação nas pontas de uma palavra, como no leitor do Telegram. */
const EDGE_PUNCT = /^[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+|[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+$/gu;

/**
 * O texto (já sem a palavra "negócio") tem um sinal claro de gasto: o "-" na frente ou uma palavra de gasto. A palavra "cartão" é conferida
 * pelo próprio leitor (a compra no cartão, `card`).
 */
function saysExpense(body: string): boolean {
  if (body.trimStart().startsWith('-')) return true;
  return body
    .split(/\s+/)
    .some((w) => EXPENSE_WORD_SET.has(fold(w.replace(EDGE_PUNCT, ''))));
}

/**
 * Descrições que também se recebem, embora a regra das palavras as leia como gasto: o aluguel de um imóvel, uma consulta ou uma aula dada,
 * uma corrida, um frete, uma diária. Em Registrar recebimento, ficam recebimento (podem ser dos dois lados); em Anotar gasto, gasto.
 */
const RECEIVED_TOO = new Set(['aluguel', 'alugueis', 'consulta', 'consultas', 'corrida', 'corridas', 'frete', 'fretes', 'diaria', 'diarias']);
/** Um boleto ou uma fatura é conta a pagar: em Registrar recebimento, o texto passa para Anotar gasto ("boleto 200", "fatura 1200"). */
const BILL_WORDS = new Set(['boleto', 'boletos', 'fatura', 'faturas']);

/**
 * O que a descrição (o que o leitor deixou, sem o valor, a data e o cartão) diz em Registrar recebimento: 'gasto' só quando é de gasto e
 * de nenhum recebimento (a categoria de gasto sem a de recebimento, como em Anotar gasto ao contrário, ou um boleto ou fatura);
 * 'recebimento' quando é de recebimento e de nenhum gasto ("venda", "salário"); 'ambos' no resto.
 */
function incomeFormLook(description: string, chat: ChatNoteSpace): 'gasto' | 'recebimento' | 'ambos' {
  const words = fold(description)
    .split(/\s+/)
    .map((w) => w.replace(EDGE_PUNCT, ''));
  if (words.some((w) => RECEIVED_TOO.has(w))) return 'ambos';
  const expense = whatsappCategory(description, 'despesa', chat);
  const income = whatsappCategory(description, 'receita', chat);
  if (income !== null && expense === null) return 'recebimento';
  if ((expense !== null && income === null) || words.some((w) => BILL_WORDS.has(w))) return 'gasto';
  return 'ambos';
}

/**
 * Lê o texto escrito no formulário. `space` é o espaço do formulário agora; `businessAllowed`, se a pessoa tem o negócio e anota nele
 * (a pílula "Salvando em ..." pode passar para ele); `kind`, o tipo do formulário. `today` é o dia do aparelho, como no resto do formulário.
 */
export function readWrittenNote(text: string, today: IsoDate, where: WrittenNoteWhere): WrittenNote {
  const trimmed = text.trim();
  if (trimmed === '') return { type: 'dica', hint: 'exemplos' };
  const rest = businessMessageRest(trimmed);
  const toBusiness = rest !== null && (where.businessAllowed || where.space === 'negocio');
  const space: ContextKind = toBusiness ? 'negocio' : where.space;
  // Sem o negócio (ou sem anotar nele), a palavra "negócio" é ignorada: o resto é lido como um texto comum.
  const plain = rest !== null && !toBusiness ? rest : trimmed;
  const first = readWhatsAppMessage(plain, today);
  const command = first.type === 'ligar' || first.type === 'desfazer' || first.type === 'desligar' || first.type === 'ajuda';
  const inBusinessRules = space === 'negocio' && !toBusiness && !command && !(first.type === 'erro' && first.reason === 'codigo_invalido');
  let cmd = inBusinessRules ? readWhatsAppMessage(`negócio ${plain}`, today) : first;
  // Em Registrar recebimento, o texto que o leitor leu como gasto sem um sinal de gasto ("-" ou palavra de gasto) é conferido pela
  // descrição (`incomeFormLook`): a de gasto continua gasto (o formulário troca, com o aviso); a compra no cartão só continua com uma
  // descrição que não é de recebimento.
  if (where.kind === 'receita' && cmd.type === 'anotar' && cmd.kind === 'despesa') {
    const body = toBusiness ? (rest ?? '').trimStart() : plain;
    if (!saysExpense(body)) {
      const chat: ChatNoteSpace = space === 'negocio' ? 'negocio' : 'ligado';
      const look = incomeFormLook(cmd.description, chat);
      if (cmd.card !== null) {
        // "venda 300 cartão": a venda foi paga no cartão; fica recebimento, sem o cartão e sem o nome dele na descrição.
        if (look === 'recebimento') cmd = { ...cmd, kind: 'receita', card: null, category: whatsappCategory(cmd.description, 'receita', chat) };
      } else if (look === 'ambos') {
        // "freela 800": lido de novo com o "+" na frente, o sinal de recebimento do próprio leitor (no negócio, depois da palavra "negócio").
        const again = readWhatsAppMessage(space === 'negocio' ? `negócio +${body}` : `+${body}`, today);
        if (again.type === 'anotar' && again.kind === 'receita') cmd = again;
      }
    }
  }
  switch (cmd.type) {
    case 'ligar':
    case 'desfazer':
    case 'desligar':
      return { type: 'dica', hint: cmd.type };
    case 'ajuda':
      return { type: 'dica', hint: 'exemplos' };
    case 'erro':
      return { type: 'dica', hint: cmd.reason === 'codigo_invalido' ? 'ligar' : cmd.reason };
    case 'anotar':
      return {
        type: 'preencher',
        kind: cmd.kind,
        amountCents: cmd.amountCents,
        occurredOn: cmd.occurredOn,
        description: cmd.description,
        category: cmd.category,
        card: cmd.card,
        space,
      };
  }
}

/**
 * O cartão que o nome escrito escolhe, pela mesma regra do Telegram (D-089 C): com um cartão ativo só, é ele; com mais de um, o apelido
 * igual ao nome (sem acento e sem caixa) ou, sem isso, o único cujo apelido contenha o nome ou esteja nele. null: a pessoa escolhe.
 */
export function cardForHint(cards: readonly { id: string; name: string; status: string }[], hint: string | null): string | null {
  const active = cards.filter((c) => c.status === 'ativo');
  if (active.length === 1) return active[0]!.id;
  const wanted = hint === null ? '' : fold(hint).trim();
  if (wanted === '') return null;
  const exact = active.filter((c) => fold(c.name).trim() === wanted);
  if (exact.length === 1) return exact[0]!.id;
  const near = active.filter((c) => {
    const name = fold(c.name).trim();
    return name !== '' && (name.includes(wanted) || wanted.includes(name));
  });
  return near.length === 1 ? near[0]!.id : null;
}

/** Um exemplo curto, no vocabulário do espaço e do formulário (o mesmo do campo, sem o "Ex.:"). */
const example = (where: WrittenNoteWhere) =>
  where.kind === 'receita' ? (where.space === 'negocio' ? 'vendi 80' : 'freela 800') : where.space === 'negocio' ? 'material 120' : 'mercado 52,30';

/** Os exemplos, no vocabulário do espaço e do formulário: no negócio, saídas e entradas do negócio. */
function examples(where: WrittenNoteWhere): string {
  if (where.kind === 'receita') {
    if (where.space === 'negocio') return 'Escreva o que entrou e o valor, como vendi 80, conserto 300 ontem ou encomenda 150. Para anotar uma saída, comece com paguei: paguei 120 material.';
    const business = where.businessAllowed ? ' Com negócio no começo, anota no seu negócio: negócio vendi 80.' : '';
    return `Escreva o que foi e o valor, como freela 800, salário 3000 ontem ou reembolso 52,30. Para anotar um gasto, comece com paguei ou gastei: paguei 52,30 mercado.${business}`;
  }
  if (where.space === 'negocio') return 'Escreva o que foi e o valor, como material 120, gás 45 ontem ou vendi 80. Com a palavra cartão, vira compra no cartão do negócio.';
  const business = where.businessAllowed ? ' Com negócio no começo, anota no seu negócio: negócio material 120.' : '';
  return `Escreva o que foi e o valor, como mercado 52,30, farmácia 38 ontem ou recebi 1500 salário. Com a palavra cartão, vira compra no cartão: farmácia 41 cartão.${business}`;
}

/** O texto começa pela palavra "negócio" (a mesma regra do Telegram, `businessMessageRest`). */
export function writtenAsksBusiness(text: string): boolean {
  return businessMessageRest(text.trim()) !== null;
}

const WRITTEN_PLACEHOLDERS = { expense: 'Ex.: mercado 52,30', businessExpense: 'Ex.: material 120', income: 'Ex.: freela 800', businessIncome: 'Ex.: vendi 80' } as const;

/** Textos do campo "Escreva como no Telegram". */
export const WRITTEN_NOTE_TEXT = {
  label: 'Escreva como no Telegram',
  /** O atalho em pílula que abre o campo (D-139): o campo fica recolhido até a pessoa pedir. */
  open: 'Escrever uma frase',
  // O nome falado começa pelo texto à vista (WCAG 2.5.3).
  openA11y: 'Escrever uma frase, como no Telegram: o Clarevo preenche o formulário com ela',
  /** O exemplo do campo, um por formulário (QA de 04/12/2026): o de Registrar recebimento é de recebimento. `placeholderFor` escolhe. */
  placeholder: WRITTEN_PLACEHOLDERS.expense,
  businessPlaceholder: WRITTEN_PLACEHOLDERS.businessExpense,
  incomePlaceholder: WRITTEN_PLACEHOLDERS.income,
  businessIncomePlaceholder: WRITTEN_PLACEHOLDERS.businessIncome,
  placeholderFor: (kind: RecordKind, space: ContextKind): string =>
    kind === 'receita'
      ? space === 'negocio'
        ? WRITTEN_PLACEHOLDERS.businessIncome
        : WRITTEN_PLACEHOLDERS.income
      : space === 'negocio'
        ? WRITTEN_PLACEHOLDERS.businessExpense
        : WRITTEN_PLACEHOLDERS.expense,
  hint: 'O Clarevo preenche o formulário com o que você escrever. Nada é salvo antes de você conferir.',
  fill: 'Preencher',
  fillA11y: 'Preencher o formulário com o texto escrito',
  /** Depois de preencher: "Preenchido. Confira os campos e toque em Salvar gasto." */
  filled: (save: string) => `Preenchido. Confira os campos e toque em ${save}.`,
  /** Com a palavra "negócio", o formulário passa para o negócio: "Preenchido. O formulário agora salva em Sacolé da Maria. ..." */
  filledIn: (name: string, save: string) => `Preenchido. O formulário agora salva em ${name}. Confira os campos e toque em ${save}.`,
  /**
   * O texto era do outro tipo e o formulário trocou (QA de 04/12/2026: a troca não fica calada): "Preenchido. Pelo texto, o formulário
   * passou para Anotar gasto. Confira os campos e toque em Salvar gasto."
   */
  filledSwitched: (title: string, save: string) => `Preenchido. Pelo texto, o formulário passou para ${title}. Confira os campos e toque em ${save}.`,
  /** O anúncio do leitor de tela no iPhone (que não tem região viva). */
  filledAnnounce: 'Formulário preenchido. Confira os campos antes de salvar.',
  /** A pílula não troca enquanto uma tentativa de salvar não foi conferida (D-133): o texto do negócio espera. */
  spaceLocked: 'Para anotar no negócio, confira antes o último salvamento: toque em Tentar de novo. Depois, preencha outra vez.',
  /** A troca para o negócio, pedida pelo texto, falhou (revisão da D-135): "Não foi possível abrir o negócio agora. O formulário
   * continua em Pessoal. Confira os campos antes de salvar." */
  spaceFailed: (name: string) => `Não foi possível abrir o negócio agora. O formulário continua em ${name}. Confira os campos antes de salvar.`,
  /** O texto começa por "negócio", mas o negócio da pessoa ainda está carregando: nada é preenchido ainda. */
  businessLoading: 'O seu negócio ainda está abrindo. Toque em Preencher de novo em instantes.',
  /** A dica para o que o texto não preencheu. */
  hintFor: (hint: WrittenNoteHint, where: WrittenNoteWhere): string => {
    switch (hint) {
      case 'exemplos':
        return examples(where);
      case 'ligar':
        return 'Esse é o código de ligar o Telegram. Ele vale na conversa com o Clarevo no Telegram; aqui, nada muda.';
      case 'desfazer':
        return 'DESFAZER vale na conversa do Telegram. Aqui, nada é salvo antes de você tocar em Salvar, e um registro já salvo se exclui no detalhe dele, em Movimentos.';
      case 'desligar':
        return `DESLIGAR vale na conversa do Telegram. Aqui, nada muda: para desligar o Telegram, abra Conta e toque em ${TELEGRAM_TEXT.cardTitle}.`;
      case 'sem_valor':
        return `Não deu para achar o valor. ${examples(where)}`;
      case 'valor_ambiguo':
        return `O texto tem mais de um número, e não deu para saber qual é o valor. Escreva uma anotação por vez, como ${example(where)}.`;
      case 'valor_invalido':
        return `O valor precisa ser maior que zero, como ${example(where)}.`;
      case 'valor_acima_do_limite':
        return `O valor passa do limite de ${formatBRL(MAX_RECORD_CENTS)} por registro.`;
      case 'sem_descricao':
        return `Falta dizer o que foi. Escreva junto do valor, como ${example(where)}.`;
      case 'data_invalida':
        return `Não deu para entender a data. Use hoje, ontem, anteontem ou dia/mês, como ${example(where)} ontem.`;
      case 'data_futura':
        return 'A data fica no futuro. Para o que ainda vai vencer, use Anotar conta a pagar.';
    }
  },
} as const;
