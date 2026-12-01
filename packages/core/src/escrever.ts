import { fold } from './comprovante/texto';
import type { IsoDate } from './dates';
import { MAX_RECORD_CENTS, formatBRL, type Cents } from './money';
import type { ContextKind, RecordKind } from './records';
import { TELEGRAM_TEXT } from './telegram/app';
import { businessMessageRest, readWhatsAppMessage, type WhatsAppParseError } from './whatsapp/mensagem';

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

/**
 * Lê o texto escrito no formulário. `space` é o espaço do formulário agora; `businessAllowed`, se a pessoa tem o negócio e anota nele
 * (a pílula "Salvando em ..." pode passar para ele). `today` é o dia do aparelho, como no resto do formulário.
 */
export function readWrittenNote(text: string, today: IsoDate, where: { space: ContextKind; businessAllowed: boolean }): WrittenNote {
  const trimmed = text.trim();
  if (trimmed === '') return { type: 'dica', hint: 'exemplos' };
  const rest = businessMessageRest(trimmed);
  const toBusiness = rest !== null && (where.businessAllowed || where.space === 'negocio');
  const space: ContextKind = toBusiness ? 'negocio' : where.space;
  // Sem o negócio (ou sem anotar nele), a palavra "negócio" é ignorada: o resto é lido como um texto comum.
  const plain = rest !== null && !toBusiness ? rest : trimmed;
  const first = readWhatsAppMessage(plain, today);
  const command = first.type === 'ligar' || first.type === 'desfazer' || first.type === 'desligar' || first.type === 'ajuda';
  const cmd =
    space === 'negocio' && !toBusiness && !command && !(first.type === 'erro' && first.reason === 'codigo_invalido')
      ? readWhatsAppMessage(`negócio ${plain}`, today)
      : first;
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

/** Um exemplo curto, no vocabulário do espaço. */
const example = (where: { space: ContextKind }) => (where.space === 'negocio' ? 'material 120' : 'mercado 52,30');

/** Os exemplos, no vocabulário do espaço: no negócio, saídas e entradas do negócio. */
function examples(where: { space: ContextKind; businessAllowed: boolean }): string {
  if (where.space === 'negocio') return 'Escreva o que foi e o valor, como material 120, gás 45 ontem ou vendi 80. Com a palavra cartão, vira compra no cartão do negócio.';
  const business = where.businessAllowed ? ' Com negócio no começo, anota no seu negócio: negócio material 120.' : '';
  return `Escreva o que foi e o valor, como mercado 52,30, farmácia 38 ontem ou recebi 1500 salário. Com a palavra cartão, vira compra no cartão: farmácia 41 cartão.${business}`;
}

/** O texto começa pela palavra "negócio" (a mesma regra do Telegram, `businessMessageRest`). */
export function writtenAsksBusiness(text: string): boolean {
  return businessMessageRest(text.trim()) !== null;
}

/** Textos do campo "Escreva como no Telegram". */
export const WRITTEN_NOTE_TEXT = {
  label: 'Escreva como no Telegram',
  placeholder: 'Ex.: mercado 52,30',
  businessPlaceholder: 'Ex.: material 120',
  hint: 'O Clarevo preenche o formulário com o que você escrever. Nada é salvo antes de você conferir.',
  fill: 'Preencher',
  fillA11y: 'Preencher o formulário com o texto escrito',
  /** Depois de preencher: "Preenchido. Confira os campos e toque em Salvar gasto." */
  filled: (save: string) => `Preenchido. Confira os campos e toque em ${save}.`,
  /** Com a palavra "negócio", o formulário passa para o negócio: "Preenchido. O formulário agora salva em Sacolé da Maria. ..." */
  filledIn: (name: string, save: string) => `Preenchido. O formulário agora salva em ${name}. Confira os campos e toque em ${save}.`,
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
  hintFor: (hint: WrittenNoteHint, where: { space: ContextKind; businessAllowed: boolean }): string => {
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
