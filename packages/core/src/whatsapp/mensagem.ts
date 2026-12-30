import { BUSINESS_CATEGORIES, BUSINESS_NOT_ON_CARD } from '../business-categories';
import { addDays, isValidIsoDate, type IsoDate } from '../dates';
import { categoryByRules } from '../importar/categorias';
import { normalizeDescription } from '../importar/dedupe';
import { MAX_RECORD_CENTS, parseBRL, type Cents } from '../money';
import { CATEGORIES, type RecordKind } from '../records';

/**
 * Anotar pelo WhatsApp (D-076), fase 1: só mensagens escritas, lidas por regras simples, sem IA. Uma mensagem vira um comando:
 * ligar este número com o código do app, desfazer a última anotação, desligar, ajuda, ou anotar um gasto ou um recebimento.
 * O texto da mensagem nunca é guardado: só o que vira registro, pelas mesmas funções do app.
 *
 * Negócio (27/11/2026, no lugar do item 5 da D-113 para os canais de mensagem): o vínculo continua no Pessoal ou na Família, e a mensagem
 * que começa com a palavra "negócio" ("negócio material 120 cartão", "negócio recebi 300 conserto") anota no espaço Negócio da própria
 * pessoa, com as categorias do negócio. Aqui só se tira a palavra e se marca a anotação; o banco acha o negócio pela pessoa ligada
 * (clarevo_own_business, migração 0049) e confere a escrita.
 */

/** Letras e algarismos do código de ligar: sem I, O, 0 e 1, que se confundem. 32 símbolos, 8 por código (cerca de 10^12). */
export const WHATSAPP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const WHATSAPP_CODE_LENGTH = 8;
/** Descrição do registro: o mesmo limite do banco. */
export const WHATSAPP_DESCRIPTION_MAX = 80;

export type WhatsAppParseError =
  | 'sem_valor'
  | 'valor_ambiguo'
  | 'valor_invalido'
  | 'valor_acima_do_limite'
  | 'sem_descricao'
  | 'data_invalida'
  | 'data_futura'
  | 'codigo_invalido';

export type WhatsAppCommand =
  | { type: 'ligar'; code: string }
  | { type: 'desfazer' }
  | { type: 'desligar' }
  | { type: 'ajuda' }
  | {
      type: 'anotar';
      kind: RecordKind;
      amountCents: Cents;
      /** A data pelo dia de `today` (o servidor manda ao banco a data escrita ou os dias antes, e o banco usa o dia da pessoa). */
      occurredOn: IsoDate;
      /** "hoje" (0, também sem data), "ontem" (1), "anteontem" (2); null quando a data foi escrita ("dia 5", "12/10"). */
      daysAgo: number | null;
      description: string;
      category: string | null;
      /**
       * Compra no cartão de crédito (D-089 C): "farmácia 41 cartão", "mercado 120 cartão azul" (o nome do cartão depois da palavra) ou
       * "comprei no cartão 120 mercado". `hint` é o nome escrito (null sem nome: com um cartão só, é ele). Só em gasto.
       */
      card: { hint: string | null } | null;
      /** Com a palavra "negócio" no começo: anota no espaço Negócio da própria pessoa (o banco acha qual). Sem a palavra, ausente. */
      business?: true;
    }
  | { type: 'erro'; reason: WhatsAppParseError };

/** Onde a anotação entra: no espaço do vínculo (Pessoal ou Família) ou, com a palavra "negócio" no começo, no negócio da pessoa. */
export type ChatNoteSpace = 'ligado' | 'negocio';

/** Sem acento e em minúsculas, para comparar palavras. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Pontuação nas pontas de uma palavra (a de dentro fica: "52,30", "12/10", "pão-de-queijo"). */
const EDGE_PUNCT = /^[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+|[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+$/gu;

function trimPunct(word: string): string {
  return word.replace(EDGE_PUNCT, '');
}

/** A mensagem inteira, sem acento, sem pontuação e com espaços simples: para reconhecer os comandos de uma palavra. */
function commandForm(text: string): string {
  return fold(text)
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNDO = new Set(['desfazer', 'desfaz', 'desfaca', 'desfazer ultimo', 'desfazer ultima', 'desfazer o ultimo', 'desfazer a ultima']);
const UNLINK = new Set(['desligar', 'parar', 'sair', 'stop', 'descadastrar', 'desligar whatsapp']);
const HELP = new Set([
  '', 'ajuda', 'oi', 'oie', 'ola', 'menu', 'inicio', 'comandos', 'help', 'exemplos', 'como funciona',
  'bom dia', 'boa tarde', 'boa noite',
]);
const LINK_WORDS = new Set(['ativar', 'ligar', 'codigo']);
/**
 * Pergunta sem valor ("O que este bot pode fazer?", "como eu anoto?", "preciso de ajuda"): recebe a ajuda, com os exemplos, e não o
 * erro de valor. Só vale quando nenhum valor foi encontrado; "quanto gastei 50?" segue a leitura de sempre.
 */
const QUESTION = /\?\s*$|^(?:o que|como|qual|quais|onde|pode|posso|consigo)\b|\bajuda\b/;

/** Código como o banco guarda o resumo: 8 símbolos do alfabeto, em maiúsculas, sem hífen. null se o formato não serve. */
export function normalizeWhatsAppCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]+/g, '');
  if (code.length !== WHATSAPP_CODE_LENGTH) return null;
  for (const ch of code) if (!WHATSAPP_CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/** "ABCDEFGH" → "ABCD-EFGH", como o app mostra. */
export function formatWhatsAppCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/**
 * Ligar: "Ativar ABCD-EFGH" (o texto que o app preenche), "ligar ...", "código ..." ou só o código com hífen. Com a palavra de
 * ligar, um código em formato errado já é recusado aqui (codigo_invalido), sem consultar o banco. undefined quando não é ligar.
 */
function readLink(text: string): WhatsAppCommand | undefined {
  const words = commandForm(text).split(' ');
  if (words.length >= 2 && LINK_WORDS.has(words[0]!)) {
    const code = normalizeWhatsAppCode(words.slice(1).join(''));
    return code === null ? { type: 'erro', reason: 'codigo_invalido' } : { type: 'ligar', code };
  }
  const only = text.trim().replace(EDGE_PUNCT, '');
  if (/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/.test(only)) {
    const code = normalizeWhatsAppCode(only);
    if (code !== null) return { type: 'ligar', code };
  }
  return undefined;
}

/**
 * Cartão de crédito (D-089 C): a palavra "cartão" vale como marca da compra no cartão, menos depois de "do", "da", "de" ("recarga do cartão
 * de transporte 50" é descrição); "crédito" só com "no" ou "com" antes ("no crédito"). Com "no", "com", "pelo" ou "via" antes, o que vem
 * depois é a descrição; no fim da mensagem, o que vem depois é o nome do cartão.
 */
const CARD_WORD = 'cartao';
const CARD_PREPOSITIONS = new Set(['no', 'com', 'pelo', 'via']);
const NOT_CARD_BEFORE = new Set(['do', 'da', 'de', 'dos', 'das']);
/** Com uma destas palavras na mensagem, "cartão" é parte da descrição: estorno, reembolso, fatura e pagamento não são compra nova. */
const NOT_CARD_WORDS = new Set(['estorno', 'reembolso', 'devolucao', 'fatura', 'pagamento', 'pagto', 'pgto', 'recarga', 'anuidade']);
/** Marca do lugar do valor na mensagem, enquanto a palavra "cartão" é lida. */
const AMOUNT_MARK = '\u0000valor';

const INCOME_WORDS = new Set(['recebi', 'recebido', 'recebimento', 'ganhei', 'entrou', 'entrada', 'caiu', 'receita']);
const EXPENSE_WORDS = new Set(['gastei', 'gasto', 'paguei', 'pago', 'comprei', 'compra', 'despesa']);
/**
 * No negócio, "vendi" também é de recebimento, como "recebi": decide o tipo e sai da descrição, e a categoria fica Vendas quando a descrição
 * não diz outra ("negócio vendi 80" é a entrada Vendas). "venda", "vendas" e "vendido" ficam na descrição ("Venda de sacolé", "Bolo
 * vendido") e são de recebimento pela regra das categorias (Vendas, em BUSINESS_INCOME_RULES): assim "taxa da venda 5" e "frete do produto
 * vendido 20" continuam saídas, porque também trazem palavra de saída.
 */
const BUSINESS_SALE_WORDS = new Set(['vendi']);
/** Palavras de ligação que saem das pontas da descrição ("52 reais de mercado" → "mercado"). */
const EDGE_STOP = new Set([
  'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'com', 'pra', 'pro', 'para', 'por', 'o', 'a', 'os', 'as', 'um',
  'uma', 'e', 'reais', 'real', 'r$', 'rs', 'foi',
]);
/** Sinais soltos nas pontas ("mercado - 50", "luz = 180"), inclusive os traços que o celular troca sozinho. */
const isEdgeStop = (folded: string) => EDGE_STOP.has(folded) || /^[-+=\u2013\u2014]+$/.test(folded);

/**
 * O DAS (a guia mensal do MEI), só no negócio: a palavra "das" (sem acento, em minúsculas, em `words`) é a guia, e não a palavra de
 * ligação ("venda das camisetas", "300 das vendas"), quando vem com "MEI" ou logo depois de "guia" ("das do mei", "guia do das"), no fim
 * da descrição ("paguei o DAS", "pagamento do das") ou no começo, sem outra palavra logo depois ("DAS 76", "das de novembro").
 */
function dasAt(words: readonly string[], k: number): boolean {
  if (words[k] !== 'das') return false;
  const link = (w: string | undefined) => w === 'do' || w === 'de' || w === 'da';
  if (words[k + 1] === 'mei' || (link(words[k + 1]) && words[k + 2] === 'mei')) return true;
  if (words[k - 1] === 'guia' || (link(words[k - 1]) && words[k - 2] === 'guia')) return true;
  if (words.slice(k + 1).every(isEdgeStop)) return true;
  return words.slice(0, k).every(isEdgeStop) && isEdgeStop(words[k + 1]!);
}

interface Token {
  raw: string;
  word: string;
  folded: string;
}

/** Valor em reais numa palavra: "52,30", "R$52", "1.500", "52.5". null quando não é valor. */
function moneyOf(folded: string): { cents: Cents; strong: boolean } | null {
  const t = folded.replace(/[.,]+$/, '');
  if (!/^(r\$)?\d[\d.,]*$/.test(t)) return null;
  const cents = parseBRL(t);
  if (cents === null) return null;
  // "Forte": com R$ ou com centavos ("52,30"), para escolher entre dois números ("13 salário 3.000,00").
  return { cents, strong: t.startsWith('r$') || /,\d{1,2}$/.test(t) };
}

/** Data numa palavra: "12/10" (ano de hoje) ou "12/10/2026" e "12/10/26". undefined quando não é data; null quando é data impossível. */
function dateOf(word: string, today: IsoDate): IsoDate | null | undefined {
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(word);
  if (!m) return undefined;
  const year = m[3] === undefined ? today.slice(0, 4) : m[3].length === 2 ? `20${m[3]}` : m[3];
  const iso = `${year}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  return isValidIsoDate(iso) ? iso : null;
}

interface BusinessRule {
  category: string;
  words: readonly string[];
  /** Também combina com o DAS escrito sozinho ("DAS 76", "paguei o das"), lido por `dasAt`. */
  das?: true;
}

/**
 * Regras de palavras do negócio, para a mensagem com a palavra "negócio": a primeira que combina vence. Palavras comuns, sem acento e em
 * minúsculas ("x" também combina com "xs"), sem marcas. Juros antes do empréstimo ("juros do empréstimo") e a maquininha antes do
 * equipamento ("máquina de cartão"). Só sugerem a categoria: a pessoa troca no app.
 */
const BUSINESS_EXPENSE_RULES: readonly BusinessRule[] = [
  { category: 'Juros e multas', words: ['juros', 'multa'] },
  { category: 'Parcela de empréstimo', words: ['emprestimo', 'financiamento'] },
  { category: 'Impostos e DAS', words: ['imposto', 'tributo', 'das do mei', 'guia do das', 'guia das', 'simples nacional'], das: true },
  { category: 'Taxas e maquininha', words: ['maquininha', 'maquina de cartao', 'taxa', 'tarifa'] },
  { category: 'Material e mercadoria', words: ['material', 'materiais', 'mercadoria', 'estoque', 'insumo', 'embalagem', 'materia prima'] },
  { category: 'Peças e ferramentas', words: ['peca', 'ferramenta'] },
  {
    category: 'Combustível e transporte',
    words: ['combustivel', 'gasolina', 'etanol', 'diesel', 'posto', 'frete', 'pedagio', 'estacionamento', 'passagem', 'onibus', 'corrida'],
  },
  { category: 'Funcionários e ajudantes', words: ['funcionario', 'funcionaria', 'ajudante', 'diarista', 'diaria'] },
  { category: 'Aluguel do ponto', words: ['aluguel'] },
  { category: 'Contas do ponto', words: ['luz', 'energia', 'agua', 'internet', 'telefone', 'gas'] },
  { category: 'Divulgação', words: ['divulgacao', 'anuncio', 'propaganda', 'panfleto', 'impulsionamento'] },
  { category: 'Contabilidade e sistemas', words: ['contador', 'contadora', 'contabilidade', 'sistema'] },
  { category: 'Equipamento', words: ['equipamento', 'maquina'] },
];
const BUSINESS_INCOME_RULES: readonly BusinessRule[] = [
  { category: 'Empréstimo recebido', words: ['emprestimo'] },
  { category: 'Vendas', words: ['venda', 'vendi', 'vendido', 'vendida'] },
  { category: 'Serviços', words: ['servico', 'conserto', 'instalacao', 'mao de obra'] },
];

/** As regras do negócio, no tipo do lançamento. Para os testes conferirem que toda categoria delas é uma do negócio. */
export const WHATSAPP_BUSINESS_RULES: Readonly<Record<RecordKind, readonly BusinessRule[]>> = {
  despesa: BUSINESS_EXPENSE_RULES,
  receita: BUSINESS_INCOME_RULES,
};

/**
 * Categoria: o nome dela escrito na mensagem ("lazer 80", "saúde 120") ou, sem isso, as mesmas regras de palavras da importação. Com a
 * palavra "negócio" (`space` 'negocio'), só as categorias do negócio (BUSINESS_CATEGORIES): o nome escrito ("vendas 300") ou as regras do
 * negócio ("material 120" é Material e mercadoria; "recebi 300 conserto", Serviços). Com `forKind`, só as palavras que decidem o tipo
 * de uma mensagem sem verbo: as palavras daqui da D-142 ("pastel", "faxina", "van") dão a categoria de um gasto, mas não o tipo.
 */
export function whatsappCategory(description: string, kind: RecordKind, space: ChatNoteSpace = 'ligado', forKind = false): string | null {
  const padded = ` ${normalizeDescription(description)} `;
  for (const category of space === 'negocio' ? BUSINESS_CATEGORIES[kind] : CATEGORIES[kind]) {
    if (padded.includes(` ${normalizeDescription(category)} `)) return category;
  }
  if (space === 'ligado') return categoryByRules(description, kind, forKind);
  if (padded.trim() === '') return null;
  const words = padded.trim().split(' ');
  const das = words.some((_, k) => dasAt(words, k));
  const rule = WHATSAPP_BUSINESS_RULES[kind].find(
    (r) => (r.das === true && das) || r.words.some((w) => padded.includes(` ${w} `) || padded.includes(` ${w}s `)),
  );
  return rule?.category ?? null;
}

/**
 * A palavra "negócio" (ou "negocio", em qualquer caixa) no começo da mensagem, com ":", "," ou "." logo depois se quiser ("Negócio: material
 * 120", "negocio, recebi 300 conserto", "Negócio. Material 120", o ponto que o celular põe sozinho). Devolve o resto da mensagem, ou null
 * sem a palavra ("negócios 50" e "negociação 50" não contam).
 */
export function businessMessageRest(text: string): string | null {
  const m = /^\s*([^\s:,.]+)\s*[:,.]?/u.exec(text);
  if (!m || fold(m[1]!) !== 'negocio') return null;
  return text.slice(m[0].length);
}

/**
 * Descrição: o que sobrou, sem a marca do valor e sem as palavras de ligação nas pontas, com a primeira letra maiúscula. No negócio, o DAS
 * fica e é escrito "DAS", e o MEI, "MEI" ("negócio guia do das 76" é Guia do DAS). Vazia quando não sobrou nada.
 */
function describe(all: readonly Token[], space: ChatNoteSpace): string {
  let tokens = all.filter((t) => t.folded !== AMOUNT_MARK);
  const business = space === 'negocio';
  const das = (k: number) => business && dasAt(tokens.map((t) => t.folded), k);
  while (tokens.length > 0 && isEdgeStop(tokens[0]!.folded) && !das(0)) tokens = tokens.slice(1);
  while (tokens.length > 0 && isEdgeStop(tokens[tokens.length - 1]!.folded) && !das(tokens.length - 1)) tokens = tokens.slice(0, -1);
  const joined = tokens
    .map((t, k) => (das(k) ? 'DAS' : business && t.folded === 'mei' ? 'MEI' : t.word))
    .filter((w) => w !== '')
    .join(' ');
  return joined === '' ? '' : clip(joined.charAt(0).toUpperCase() + joined.slice(1));
}

/** Até 80 caracteres, cortando no último espaço quando dá. */
function clip(text: string): string {
  if (text.length <= WHATSAPP_DESCRIPTION_MAX) return text;
  const cut = text.slice(0, WHATSAPP_DESCRIPTION_MAX);
  const space = cut.lastIndexOf(' ');
  return (space >= 20 ? cut.slice(0, space) : cut).trim();
}

/**
 * Lê uma mensagem escrita. `today` é o dia da mensagem no fuso de Brasília (o banco confere de novo a data futura no fuso da pessoa).
 * Anotar: o valor (um só), o que foi (a descrição) e, se vier, a data ("hoje", "ontem", "anteontem", "dia 12", "12/10"). Recebimento
 * quando a mensagem começa com "+" ou traz "recebi", "ganhei", "entrou" (ou só tem palavras de recebimento, como "salário 3000");
 * senão, gasto.
 */
export function readWhatsAppMessage(text: string, today: IsoDate): WhatsAppCommand {
  const rest = businessMessageRest(text);
  if (rest === null) return readCommand(text, today, 'ligado');
  // Com a palavra "negócio", só anotar vale (e DESFAZER, que é sempre a última anotação do canal). "negócio" sozinho, ligar, desligar e
  // ajuda depois da palavra recebem a ajuda: DESLIGAR desliga o canal todo, então não vale escondido atrás de "negócio".
  const cmd = readCommand(rest, today, 'negocio');
  if (cmd.type === 'anotar') return { ...cmd, business: true };
  if (cmd.type === 'desfazer' || (cmd.type === 'erro' && cmd.reason !== 'codigo_invalido')) return cmd;
  return { type: 'ajuda' };
}

/** Uma mensagem (ou o resto dela, depois da palavra "negócio"), com as categorias do espaço da anotação. */
function readCommand(text: string, today: IsoDate, space: ChatNoteSpace): WhatsAppCommand {
  const form = commandForm(text);
  if (UNDO.has(form)) return { type: 'desfazer' };
  if (UNLINK.has(form)) return { type: 'desligar' };
  if (HELP.has(form)) return { type: 'ajuda' };
  const link = readLink(text);
  if (link) return link;

  let tokens: Token[] = text
    .split(/\s+/)
    .filter((w) => w !== '')
    .map((raw) => {
      const word = trimPunct(raw);
      return { raw, word, folded: fold(word) };
    })
    .filter((t) => t.word !== '' || t.raw.startsWith('+') || t.raw.startsWith('-'));

  // Sinal na frente: "+3000 salário" é recebimento; "-50 mercado" é gasto.
  let kind: RecordKind | null = null;
  const first = tokens[0];
  if (first && (first.raw.startsWith('+') || first.raw.startsWith('-'))) {
    kind = first.raw.startsWith('+') ? 'receita' : 'despesa';
    const rest = first.raw.slice(1);
    const word = trimPunct(rest);
    tokens = word === '' ? tokens.slice(1) : [{ raw: rest, word, folded: fold(word) }, ...tokens.slice(1)];
  }
  // A primeira palavra de recebimento ou de gasto decide o tipo e sai da descrição (no negócio, também "vendi").
  const business = space === 'negocio';
  const income = (folded: string) => INCOME_WORDS.has(folded) || (business && BUSINESS_SALE_WORDS.has(folded));
  const verb = tokens.findIndex((t) => income(t.folded) || EXPENSE_WORDS.has(t.folded));
  let sale = false;
  if (verb >= 0) {
    if (kind === null) kind = income(tokens[verb]!.folded) ? 'receita' : 'despesa';
    sale = business && BUSINESS_SALE_WORDS.has(tokens[verb]!.folded);
    tokens = tokens.filter((_, i) => i !== verb);
  }

  // Data: uma só (repetir a mesma vale).
  let occurredOn: IsoDate | null = null;
  let daysAgo: number | null = null;
  const dateIdx = new Set<number>();
  const setDate = (d: IsoDate, rel: number | null): boolean => {
    if (occurredOn !== null && occurredOn !== d) return false;
    occurredOn = d;
    daysAgo = rel;
    return true;
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const rel = t.folded === 'hoje' ? 0 : t.folded === 'ontem' ? 1 : t.folded === 'anteontem' ? 2 : null;
    let d: IsoDate | null | undefined;
    if (rel !== null) d = addDays(today, -rel);
    else if (t.folded === 'dia' && /^\d{1,2}$/.test(tokens[i + 1]?.folded ?? '')) {
      const day = tokens[i + 1]!.folded.padStart(2, '0');
      const iso = `${today.slice(0, 8)}${day}`;
      d = isValidIsoDate(iso) ? iso : null;
      dateIdx.add(i);
      i++;
    } else d = dateOf(t.folded, today);
    if (d === undefined) continue;
    if (d === null || !setDate(d, rel)) return { type: 'erro', reason: 'data_invalida' };
    dateIdx.add(i);
  }
  tokens = tokens.filter((_, i) => !dateIdx.has(i));
  const date: IsoDate = occurredOn ?? today;
  if (date > today) return { type: 'erro', reason: 'data_futura' };

  // Valor: "R$" solto vale para o número seguinte.
  const candidates: { idx: number[]; cents: Cents; strong: boolean }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if ((t.folded === 'r$' || t.folded === 'rs') && tokens[i + 1]) {
      const m = moneyOf(`r$${tokens[i + 1]!.folded}`);
      if (m) {
        candidates.push({ idx: [i, i + 1], ...m });
        i++;
        continue;
      }
    }
    const m = moneyOf(t.folded);
    if (m) candidates.push({ idx: [i], ...m });
  }
  if (candidates.length === 0) return QUESTION.test(fold(text.trim())) ? { type: 'ajuda' } : { type: 'erro', reason: 'sem_valor' };
  let chosen = candidates[0]!;
  if (candidates.length > 1) {
    const strong = candidates.filter((c) => c.strong);
    if (strong.length !== 1) return { type: 'erro', reason: 'valor_ambiguo' };
    chosen = strong[0]!;
  }
  if (chosen.cents < 1) return { type: 'erro', reason: 'valor_invalido' };
  if (chosen.cents > MAX_RECORD_CENTS) return { type: 'erro', reason: 'valor_acima_do_limite' };
  // O valor sai, mas o lugar dele fica marcado enquanto a palavra "cartão" é lida (o nome do cartão vem antes do valor ou no fim).
  const at = chosen.idx[0]!;
  tokens = tokens.flatMap((t, i) => (i === at ? [{ ...t, folded: AMOUNT_MARK, word: '' }] : chosen.idx.includes(i) ? [] : [t]));

  // Compra no cartão de crédito (D-089 C), só em gasto e fora de estorno, reembolso, fatura, pagamento e recarga: a palavra sai da
  // descrição; o nome do cartão é o que vem depois dela, até o valor (se o valor vem depois) ou até o fim ("farmácia 41 cartão
  // azul", "cartão azul 50 mercado", "mercado 120 no cartão nubank"); "de crédito" logo depois só qualifica o cartão. Se o nome
  // levaria a descrição inteira ("cartão mercado 50"), as palavras são a descrição. No negócio, a palavra também sai da entrada
  // ("vendi 80 no cartão", "recebi 300 conserto no cartão": é como a clientela pagou), e entrada nunca vira compra no cartão (abaixo).
  const beforeCard = tokens;
  let card: { hint: string | null } | null = null;
  let cardOnly = false;
  if ((kind !== 'receita' || business) && !tokens.some((t) => NOT_CARD_WORDS.has(t.folded))) {
    const i = tokens.findIndex(
      (t, k) =>
        (t.folded === CARD_WORD && !NOT_CARD_BEFORE.has(tokens[k - 1]?.folded ?? '')) ||
        (t.folded === 'credito' && CARD_PREPOSITIONS.has(tokens[k - 1]?.folded ?? '')),
    );
    if (i >= 0) {
      const prep = i > 0 && CARD_PREPOSITIONS.has(tokens[i - 1]!.folded);
      let j = i + 1;
      if (tokens[j]?.folded === 'de' && tokens[j + 1]?.folded === 'credito') j += 2;
      else if (tokens[j]?.folded === 'credito') j += 1;
      const amountAt = tokens.findIndex((t) => t.folded === AMOUNT_MARK);
      const end = amountAt > i ? amountAt : tokens.length;
      const rest = [...tokens.slice(0, prep ? i - 1 : i), ...tokens.slice(end)];
      const hasDescription = rest.some((t) => t.folded !== AMOUNT_MARK && t.word !== '' && !isEdgeStop(t.folded));
      // O nome sem palavras de ligação nem "dia" nas pontas ("cartão do Pedro" é Pedro; "no cartão dia 05/11" não tem nome).
      let name = hasDescription ? tokens.slice(j, end).filter((t) => t.folded !== AMOUNT_MARK) : [];
      const loose = (t: { folded: string }) => isEdgeStop(t.folded) || t.folded === 'dia';
      while (name.length > 0 && loose(name[0]!)) name = name.slice(1);
      while (name.length > 0 && loose(name[name.length - 1]!)) name = name.slice(0, -1);
      const hint = name.map((t) => t.word).join(' ').trim();
      card = { hint: hint === '' ? null : clip(hint) };
      cardOnly = !hasDescription;
      tokens = hasDescription ? rest : [...tokens.slice(0, prep ? i - 1 : i), ...tokens.slice(j)];
    }
  }

  // Sem palavra de tipo: recebimento só quando a descrição é de recebimento e não de gasto ("salário 3000", "reembolso 80"). As
  // palavras daqui da D-142 não contam como gasto aqui: "venda de pastel 50" e "freelance de faxina 200" continuam recebimentos.
  const incomeByWords = (d: string) => whatsappCategory(d, 'receita', space) !== null && whatsappCategory(d, 'despesa', space, true) === null;
  let description = describe(tokens, space);
  if (card !== null && business && (kind === 'receita' || (kind === null && description !== '' && incomeByWords(description)))) {
    // Entrada do negócio paga no cartão ("vendi 80 no cartão", "venda 80 cartão"): é venda, não compra no cartão do negócio. Sem nada
    // além do cartão, a venda é Vendas (abaixo) e outra entrada fica com as palavras escritas, como antes ("recebi 300 cartão").
    if (cardOnly) description = sale ? '' : kind === 'receita' ? describe(beforeCard, space) : description;
    kind = 'receita';
    card = null;
  }
  if (card !== null) kind = 'despesa';
  if (description === '' && sale && kind === 'receita') description = 'Vendas';
  if (description === '') return { type: 'erro', reason: 'sem_descricao' };

  if (kind === null) kind = incomeByWords(description) ? 'receita' : 'despesa';
  const category = whatsappCategory(description, kind, space) ?? (sale && kind === 'receita' ? 'Vendas' : null);
  return {
    type: 'anotar',
    kind,
    amountCents: chosen.cents,
    occurredOn: date,
    daysAgo: occurredOn === null ? 0 : daysAgo,
    description,
    // No cartão do negócio, sem as saídas de fora da operação (D-121: a compra no cartão fica na operação, pelo pagamento da fatura).
    category: card && space === 'negocio' && category !== null && BUSINESS_NOT_ON_CARD.includes(category) ? null : category,
    card,
  };
}
