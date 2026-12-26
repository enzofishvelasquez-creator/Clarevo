/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { createHmac, createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';
import {
  RECORD_LINK_TEXT,
  TELEGRAM_REPLY,
  WHATSAPP_CODE_ALPHABET,
  WHATSAPP_REPLY,
  WHATSAPP_TEXT,
  chatMessageKey,
  createWhatsAppHandler,
  formatWhatsAppNumber,
  handleWhatsAppMessage,
  hmacSha256Hex,
  normalizeWhatsAppCode,
  readWhatsAppMessage,
  utf8Bytes,
  verifyMetaSignature,
  whatsappActivationText,
  whatsappCategory,
  whatsappChatLink,
  whatsappConfigFrom,
  whatsappInbound,
  whatsappOutcomeReply,
  whatsappParseReply,
  whatsappPhoneHash,
  type WhatsAppConfig,
  type WhatsAppFetch,
  type WhatsAppInbound,
  type WhatsAppOutcome,
  type WhatsAppParseError,
} from '../src';

const TODAY = '2026-10-30';
const read = (text: string) => readWhatsAppMessage(text, TODAY);
const anotar = (
  kind: 'despesa' | 'receita',
  amountCents: number,
  description: string,
  category: string | null,
  occurredOn = TODAY,
  daysAgo: number | null = 0,
) => ({ type: 'anotar', kind, amountCents, occurredOn, daysAgo, description, category, card: null });

describe('WhatsApp: leitura das mensagens (sem IA)', () => {
  it('gasto com valor e descrição, em vários jeitos de escrever', () => {
    expect(read('mercado 52,30')).toEqual(anotar('despesa', 5230, 'Mercado', 'Mercado'));
    expect(read('Mercado R$ 52,30')).toEqual(anotar('despesa', 5230, 'Mercado', 'Mercado'));
    expect(read('R$52,30 mercado')).toEqual(anotar('despesa', 5230, 'Mercado', 'Mercado'));
    expect(read('gastei 52,30 no mercado')).toEqual(anotar('despesa', 5230, 'Mercado', 'Mercado'));
    expect(read('paguei 180 de luz')).toEqual(anotar('despesa', 18000, 'Luz', 'Moradia'));
    expect(read('52 reais de padaria.')).toEqual(anotar('despesa', 5200, 'Padaria', 'Mercado'));
    expect(read('uber 23,50')).toEqual(anotar('despesa', 2350, 'Uber', null));
    expect(read('Farmácia São João 38,90')).toEqual(anotar('despesa', 3890, 'Farmácia São João', 'Saúde'));
    expect(read('aluguel 1.500,00')).toEqual(anotar('despesa', 150000, 'Aluguel', 'Moradia'));
    expect(read('-40 cinema')).toEqual(anotar('despesa', 4000, 'Cinema', 'Lazer'));
    expect(read('lazer 80')).toEqual(anotar('despesa', 8000, 'Lazer', 'Lazer'));
    // D-086: "prestação do carro" é Crédito e parcelas; "prestação de serviço" fica sem categoria.
    expect(read('prestação do carro 450')).toEqual(anotar('despesa', 45000, 'Prestação do carro', 'Crédito e parcelas'));
    expect(read('prestação de serviço 300')).toEqual(anotar('despesa', 30000, 'Prestação de serviço', null));
    expect(read('pizza 12.5')).toEqual(anotar('despesa', 1250, 'Pizza', null));
    expect(read('mercado - 50')).toEqual(anotar('despesa', 5000, 'Mercado', 'Mercado'));
    expect(read('luz \u2013 180')).toEqual(anotar('despesa', 18000, 'Luz', 'Moradia'));
  });

  it('recebimento: sinal de mais, palavra de recebimento ou só palavras de recebimento', () => {
    expect(read('recebi 1500 salário')).toEqual(anotar('receita', 150000, 'Salário', 'Salário'));
    expect(read('+3000 salario')).toEqual(anotar('receita', 300000, 'Salario', 'Salário'));
    expect(read('+ 200 freela')).toEqual(anotar('receita', 20000, 'Freela', null));
    expect(read('salário 3.000,00')).toEqual(anotar('receita', 300000, 'Salário', 'Salário'));
    expect(read('reembolso 80')).toEqual(anotar('receita', 8000, 'Reembolso', 'Reembolso'));
    expect(read('entrou 250 venda do bolo')).toEqual(anotar('receita', 25000, 'Venda do bolo', 'Renda extra'));
    // Palavra de gasto ganha da descrição: "paguei" a "venda" é gasto.
    expect(read('paguei 50 venda')).toEqual(anotar('despesa', 5000, 'Venda', null));
  });

  it('palavras daqui (D-142): dão a categoria do gasto, mas não transformam em gasto o que é recebimento', () => {
    // Gasto, com a categoria.
    expect(read('pastel 12')).toEqual(anotar('despesa', 1200, 'Pastel', 'Lazer'));
    expect(read('busão 5')).toEqual(anotar('despesa', 500, 'Busão', 'Transporte'));
    expect(read('van escolar 250')).toEqual(anotar('despesa', 25000, 'Van escolar', 'Transporte'));
    expect(read('faxina 150')).toEqual(anotar('despesa', 15000, 'Faxina', 'Moradia'));
    expect(read('botijão 110')).toEqual(anotar('despesa', 11000, 'Botijão', 'Moradia'));
    // Quem vende pastel ou faz faxina recebe: continuam recebimentos, como antes das palavras novas.
    expect(read('venda de pastel 50')).toEqual(anotar('receita', 5000, 'Venda de pastel', 'Renda extra'));
    expect(read('venda de açaí 300')).toEqual(anotar('receita', 30000, 'Venda de açaí', 'Renda extra'));
    expect(read('freelance faxina 200')).toEqual(anotar('receita', 20000, 'Freelance faxina', 'Renda extra'));
    expect(read('reembolso van escolar 120')).toEqual(anotar('receita', 12000, 'Reembolso van escolar', 'Reembolso'));
    expect(read('comissão van 200')).toEqual(anotar('receita', 20000, 'Comissão van', 'Renda extra'));
    expect(read('salário diarista 1500')).toEqual(anotar('receita', 150000, 'Salário diarista', 'Salário'));
    // As palavras de gasto de antes continuam decidindo o tipo, como sempre: nada mudou para elas.
    expect(read('venda de lanche 50')).toEqual(anotar('despesa', 5000, 'Venda de lanche', 'Lazer'));
    // Marca e cidade não viram transporte.
    expect(read('tênis vans 300')).toEqual(anotar('despesa', 30000, 'Tênis vans', null));
  });

  it('data: hoje, ontem, anteontem, dia N e dia/mês', () => {
    expect(read('farmácia 38 ontem')).toEqual(anotar('despesa', 3800, 'Farmácia', 'Saúde', '2026-10-29', 1));
    expect(read('anteontem feira 45')).toEqual(anotar('despesa', 4500, 'Feira', 'Mercado', '2026-10-28', 2));
    expect(read('luz 180 12/10')).toEqual(anotar('despesa', 18000, 'Luz', 'Moradia', '2026-10-12', null));
    expect(read('luz 180 12/10/2025')).toEqual(anotar('despesa', 18000, 'Luz', 'Moradia', '2025-10-12', null));
    expect(read('luz 180 12/10/25')).toEqual(anotar('despesa', 18000, 'Luz', 'Moradia', '2025-10-12', null));
    expect(read('gás 120 dia 5')).toEqual(anotar('despesa', 12000, 'Gás', 'Moradia', '2026-10-05', null));
    expect(read('café 8 hoje')).toEqual(anotar('despesa', 800, 'Café', 'Lazer'));
    expect(read('café 8 hoje hoje')).toEqual(anotar('despesa', 800, 'Café', 'Lazer'));
    // Na virada do ano, "ontem" é o dia anterior de verdade.
    expect(readWhatsAppMessage('café 8 ontem', '2027-01-01')).toEqual(anotar('despesa', 800, 'Café', 'Lazer', '2026-12-31', 1));
  });

  it('recusas com o motivo, sem anotar nada', () => {
    const reason = (text: string) => {
      const out = read(text);
      return out.type === 'erro' ? out.reason : out.type;
    };
    expect(reason('mercado')).toBe('sem_valor');
    expect(reason('oi, tudo bem com vocês')).toBe('sem_valor');
    // Pergunta sem valor recebe a ajuda, não o erro de valor (teste do Enzo no Telegram, 03/11/2026).
    expect(reason('O que este bot pode fazer?')).toBe('ajuda');
    expect(reason('como eu anoto um gasto')).toBe('ajuda');
    expect(reason('preciso de ajuda')).toBe('ajuda');
    expect(reason('mercado?')).toBe('ajuda');
    expect(reason('posso anotar pelo cartão?')).toBe('ajuda');
    // Com valor, a pergunta segue a leitura de sempre.
    expect(read('quanto deu o mercado 52,30?').type).toBe('anotar');
    expect(reason('mercado 50 farmácia 30')).toBe('valor_ambiguo');
    expect(reason('52,30')).toBe('sem_descricao');
    expect(reason('R$ 52,30 reais')).toBe('sem_descricao');
    expect(reason('mercado 0')).toBe('valor_invalido');
    expect(reason('casa 99999999999')).toBe('valor_acima_do_limite');
    expect(reason('luz 180 31/02')).toBe('data_invalida');
    expect(reason('luz 180 ontem 12/10')).toBe('data_invalida');
    expect(reason('luz 180 25/12')).toBe('data_futura');
    expect(reason('gás 120 dia 31')).toBe('data_futura');
    expect(reason('ativar ABC')).toBe('codigo_invalido');
    expect(reason('código 1234-0000')).toBe('codigo_invalido');
  });

  it('compra no cartão (D-089 C): "cartão" no fim, com ou sem o nome do cartão, ou com "no cartão"; "do cartão" é descrição; recebimento nunca', () => {
    const card = (description: string, category: string | null, hint: string | null, cents = 4100) => ({ ...anotar('despesa', cents, description, category), card: { hint } });
    expect(read('Farmácia 41 hoje cartão')).toEqual(card('Farmácia', 'Saúde', null));
    expect(read('farmácia 41 cartão')).toEqual(card('Farmácia', 'Saúde', null));
    expect(read('farmácia 41 cartão azul')).toEqual(card('Farmácia', 'Saúde', 'azul'));
    expect(read('mercado 120 ontem cartão roxo')).toEqual({ ...card('Mercado', 'Mercado', 'roxo', 12000), occurredOn: '2026-10-29', daysAgo: 1 });
    expect(read('comprei no cartão 120 mercado')).toEqual(card('Mercado', 'Mercado', null, 12000));
    expect(read('no crédito 120 mercado')).toEqual(card('Mercado', 'Mercado', null, 12000));
    expect(read('Cartão farmácia 41')).toEqual(card('Farmácia', 'Saúde', null));
    // "do cartão" é parte da descrição (recarga do cartão de transporte), e "crédito" sozinho também.
    expect(read('recarga do cartão de transporte 50')).toEqual(anotar('despesa', 5000, 'Recarga do cartão de transporte', 'Transporte'));
    expect(read('parcela do crédito 300')).toEqual(anotar('despesa', 30000, 'Parcela do crédito', null));
    // Recebimento nunca vira compra no cartão.
    expect(read('recebi 50 estorno cartão')).toEqual(anotar('receita', 5000, 'Estorno cartão', 'Reembolso'));
    // Só a palavra e o valor: falta a descrição.
    expect(read('cartão 41')).toEqual({ type: 'erro', reason: 'sem_descricao' });
  });

  it('compra no cartão, revisão independente: nome do cartão antes do valor ou depois de "no cartão"; "de crédito" não é nome; estorno, fatura e pagamento não são compra', () => {
    const card = (description: string, category: string | null, hint: string | null, cents: number) => ({ ...anotar('despesa', cents, description, category), card: { hint } });
    expect(read('cartão azul 50 mercado')).toEqual(card('Mercado', 'Mercado', 'azul', 5000));
    expect(read('mercado 120 no cartão nubank')).toEqual(card('Mercado', 'Mercado', 'nubank', 12000));
    expect(read('farmácia 41 no cartão de crédito')).toEqual(card('Farmácia', 'Saúde', null, 4100));
    expect(read('farmácia 41 cartão de crédito azul')).toEqual(card('Farmácia', 'Saúde', 'azul', 4100));
    expect(read('cartão mercado 50')).toEqual(card('Mercado', 'Mercado', null, 5000));
    // O nome sem palavras de ligação nem "dia" nas pontas.
    expect(read('cinema 40 cartão do Pedro')).toEqual(card('Cinema', 'Lazer', 'Pedro', 4000));
    const dia = read('mercado 120 no cartão dia 05/10');
    expect(dia.type === 'anotar' && dia.card).toEqual({ hint: null });
    // Com estorno, reembolso, fatura, pagamento ou recarga, "cartão" é parte da descrição: nada de compra nova no cartão.
    for (const text of ['estorno cartão 30', 'reembolso cartão 50', 'fatura cartão 500', 'pagamento cartão 800', 'recarga cartão transporte 20']) {
      const r = read(text);
      expect(r.type === 'anotar' && r.card, text).toBeNull();
    }
  });

  it('dois números: vale o que tem centavos ou R$, se for só um', () => {
    expect(read('13 salário 3.000,00')).toEqual(anotar('receita', 300000, '13 salário', 'Salário'));
    expect(read('2 pães 10,50')).toEqual(anotar('despesa', 1050, '2 pães', null));
    expect(read('uber 99 R$ 18')).toEqual(anotar('despesa', 1800, 'Uber 99', null));
  });

  it('descrição de até 80 caracteres, cortada no último espaço', () => {
    const long = `${'presente de aniversário para a família toda '.repeat(3)}120`;
    const out = read(long);
    expect(out.type).toBe('anotar');
    if (out.type !== 'anotar') return;
    expect(out.description.length).toBeLessThanOrEqual(80);
    expect(out.description.endsWith(' ')).toBe(false);
    expect(long.startsWith(out.description.toLowerCase())).toBe(true);
  });

  it('comandos: desfazer, desligar, ajuda (também mensagem vazia e saudação)', () => {
    for (const t of ['desfazer', 'DESFAZER', 'Desfaz!', 'desfaça', 'desfazer a última']) expect(read(t), t).toEqual({ type: 'desfazer' });
    for (const t of ['desligar', 'PARAR', 'sair', 'Stop']) expect(read(t), t).toEqual({ type: 'desligar' });
    for (const t of ['ajuda', 'Oi', 'olá!', 'bom dia', '?', '', '   ', 'menu']) expect(read(t), t).toEqual({ type: 'ajuda' });
  });

  it('ligar: "Ativar" e o código, a palavra "código" ou só o código com hífen', () => {
    expect(read('Ativar ABCD-EF23')).toEqual({ type: 'ligar', code: 'ABCDEF23' });
    expect(read('ativar abcd ef23')).toEqual({ type: 'ligar', code: 'ABCDEF23' });
    expect(read('Código: ABCDEF23')).toEqual({ type: 'ligar', code: 'ABCDEF23' });
    expect(read('abcd-ef23')).toEqual({ type: 'ligar', code: 'ABCDEF23' });
    // Oito letras sem hífen e sem a palavra de ligar: não é código.
    expect(read('MERCADOS').type).toBe('erro');
    expect(normalizeWhatsAppCode('ABCD-EF2O')).toBeNull();
    expect(normalizeWhatsAppCode('ABCD-EF21')).toBeNull();
  });

  it('categoria pelo nome escrito ou pelas regras da importação', () => {
    expect(whatsappCategory('Consulta médica', 'despesa')).toBe('Saúde');
    expect(whatsappCategory('Coisas de educação', 'despesa')).toBe('Educação');
    expect(whatsappCategory('Uber', 'despesa')).toBeNull();
    expect(whatsappCategory('Renda extra', 'receita')).toBe('Renda extra');
    expect(whatsappCategory('Mercado', 'receita')).toBeNull();
  });
});

describe('WhatsApp: respostas', () => {
  const space = { kind: 'pessoal' as const, name: 'Pessoal' };
  const record = {
    kind: 'despesa' as const,
    amount_cents: 5230,
    occurred_on: TODAY,
    description: 'Mercado',
    category: 'Mercado',
    account_name: 'Conta principal',
  };

  it('anotado: espaço, valor, categoria, data e conta de origem, com DESFAZER', () => {
    expect(whatsappOutcomeReply({ result: 'anotado', space, record }, TODAY)).toBe(
      'Anotado no espaço Pessoal:\nGasto: Mercado, R$ 52,30\nCategoria: Mercado\nData: hoje, 30/10\nSaiu de: Conta principal\n\n' +
        'Se algo ficou errado, responda DESFAZER.',
    );
    const income = { ...record, kind: 'receita' as const, description: 'Salário', category: null, occurred_on: '2026-10-29', amount_cents: 300000 };
    expect(whatsappOutcomeReply({ result: 'anotado', space: { kind: 'familia', name: 'Família Souza' }, record: income }, TODAY)).toBe(
      'Anotado no espaço Família Souza:\nRecebimento: Salário, R$ 3.000,00\nCategoria: Sem categoria\nData: ontem, 29/10\nEntrou em: Conta principal\n\n' +
        'Se algo ficou errado, responda DESFAZER.',
    );
    const old = { ...record, occurred_on: '2025-12-20' };
    expect(whatsappOutcomeReply({ result: 'desfeito', space, record: old }, TODAY)).toContain('Data: 20/12/2025');
  });

  it('compra no cartão (D-089 C): anotada e desfeita com o apelido do cartão e a fatura; sem cartão, qual cartão e fatura paga', () => {
    const purchase = { amount_cents: 4100, purchased_on: TODAY, description: 'Farmácia', category: 'Saúde', card_nickname: 'Azul', invoice_month: '2026-12-01' };
    expect(whatsappOutcomeReply({ result: 'compra_anotada', space, purchase }, TODAY)).toBe(
      'Anotado no espaço Pessoal:\nCompra no cartão Azul: Farmácia, R$ 41,00\nCategoria: Saúde\nData da compra: hoje, 30/10\nFatura de dezembro\n\n' +
        'Se algo ficou errado, responda DESFAZER.',
    );
    expect(whatsappOutcomeReply({ result: 'compra_desfeita', space, purchase: { ...purchase, category: null, invoice_month: '2027-01-01' } }, TODAY)).toBe(
      'Desfeito. Saiu do espaço Pessoal:\nCompra no cartão Azul: Farmácia, R$ 41,00\nCategoria: Sem categoria\nData da compra: hoje, 30/10\nFatura de janeiro de 2027',
    );
    expect(whatsappOutcomeReply({ result: 'sem_cartao', space }, TODAY)).toBe(
      'O espaço Pessoal não tem cartão de crédito cadastrado. Para anotar no cartão, cadastre um no app, em Movimentos, Cartões. Para anotar como gasto já pago, mande sem a palavra cartão.',
    );
    expect(whatsappOutcomeReply({ result: 'sem_cartao', space: { kind: 'familia', name: 'Família Souza' } }, TODAY, 'telegram')).toBe(
      'Compras no cartão entram só no espaço Pessoal, e este Telegram está ligado ao espaço Família Souza. Mande sem a palavra cartão para anotar como gasto, ou ligue de novo escolhendo o Pessoal.',
    );
    expect(whatsappOutcomeReply({ result: 'qual_cartao', space, cards: ['Azul', 'Roxo'] }, TODAY)).toBe(
      'Qual cartão? Você tem: Azul e Roxo. Mande de novo com o nome depois da palavra cartão, como "farmácia 41 cartão azul".',
    );
    expect(whatsappOutcomeReply({ result: 'qual_cartao', space, cards: ['Azul', 'Roxo', 'Verde'] }, TODAY)).toContain('Azul, Roxo e Verde');
    // Apelido que já começa com "Cartão": a palavra não se repete.
    expect(whatsappOutcomeReply({ result: 'qual_cartao', space, cards: ['Cartão Azul', 'Roxo'] }, TODAY)).toContain('"farmácia 41 cartão azul"');
    expect(whatsappOutcomeReply({ result: 'limite_do_cartao', space }, TODAY)).toBe('Este cartão chegou a 5.000 lançamentos guardados. Para anotar outros, exclua no app os lançamentos que não usa mais.');
    expect(whatsappOutcomeReply({ result: 'compra_anotada', space, purchase: { ...purchase, card_nickname: 'Cartão Azul' } } as never, TODAY)).toContain('Compra no Cartão Azul: Farmácia');
    expect(whatsappOutcomeReply({ result: 'compra_anotada', space, purchase: { ...purchase, card_nickname: 'Cartão' } } as never, TODAY)).toContain('Compra no Cartão: Farmácia');
    expect(whatsappOutcomeReply({ result: 'fatura_paga', space }, TODAY)).toBe(
      'A fatura desse mês já está marcada como paga no app, então a compra não pode entrar nem sair por aqui. Confira a data ou anote no app.',
    );
    expect(WHATSAPP_REPLY.ajuda).toContain('farmácia 41 cartão');
  });

  it('DESFAZER de um gasto que virou o pagamento de uma fatura no app (D-107, revisão de 17/11/2026): a resposta diz o caminho no app', () => {
    expect(whatsappOutcomeReply({ result: 'pagamento_de_fatura' }, TODAY)).toBe(
      'A última anotação feita por aqui virou o pagamento de uma fatura no app e não sai por aqui. No app, abra o gasto e toque em Desligar da fatura; depois, se quiser, exclua o gasto.',
    );
    expect(whatsappOutcomeReply({ result: 'pagamento_de_fatura' }, TODAY, 'telegram')).toBe(TELEGRAM_REPLY.pagamento_de_fatura);
    // O botão citado é o do detalhe do gasto ligado à fatura.
    expect(WHATSAPP_REPLY.pagamento_de_fatura).toContain(RECORD_LINK_TEXT.unlinkInvoice);
  });

  it('repetida não responde; as demais têm texto', () => {
    expect(whatsappOutcomeReply({ result: 'repetida' }, TODAY)).toBeNull();
    const all: WhatsAppOutcome[] = [
      { result: 'ligado', space },
      { result: 'desfeito', space, record },
      { result: 'sem_permissao', space },
      { result: 'sem_conta', space },
      { result: 'sem_cartao', space },
      { result: 'fatura_paga', space },
      { result: 'qual_cartao', space, cards: ['Azul'] },
      ...(['nada_para_desfazer', 'pagamento_de_fatura', 'desligado', 'nao_ligado', 'codigo_invalido', 'muitas_tentativas', 'muitas_mensagens', 'data_futura',
        'valor_invalido', 'valor_acima_do_limite', 'descricao_invalida', 'erro'] as const).map((result) => ({ result }) as WhatsAppOutcome),
    ];
    for (const o of all) expect(whatsappOutcomeReply(o, TODAY), o.result).toMatch(/\S/);
    expect(whatsappOutcomeReply({ result: 'ligado', space }, TODAY)).toContain('ligado ao Clarevo, no espaço Pessoal');
  });

  it('cada motivo de recusa tem resposta com exemplo ou caminho', () => {
    const reasons: WhatsAppParseError[] = ['sem_valor', 'valor_ambiguo', 'valor_invalido', 'valor_acima_do_limite', 'sem_descricao',
      'data_invalida', 'data_futura', 'codigo_invalido'];
    for (const r of reasons) expect(whatsappParseReply(r), r).toMatch(/\S/);
    expect(whatsappParseReply('sem_valor')).toContain('mercado 52,30');
  });

  it('textos: pt-BR neutro, sem travessão, sem "contexto", sem promessa de IA nem de áudio', () => {
    const texts = [
      ...Object.values(WHATSAPP_REPLY),
      ...Object.values(WHATSAPP_TEXT).flatMap((v) => (typeof v === 'function' ? [v('Pessoal')] : Array.isArray(v) ? v : [v])),
      whatsappOutcomeReply({ result: 'ligado', space: { kind: 'pessoal', name: 'Pessoal' } }, TODAY)!,
    ] as string[];
    for (const t of texts) {
      expect(t, t).not.toMatch(/—|–/);
      expect(t, t).not.toMatch(/contexto|fazer sentido|inteligência artificial|\bIA\b|obrigad[oa]|bem-vind[oa]/i);
      expect(t, t).not.toMatch(/(?<![\p{L}])(a|da|na|à|pela)\s+Clarevo(?![\p{L}])/u);
    }
  });
});

describe('WhatsApp: código e link do app', () => {
  it('alfabeto sem I, O, 0 e 1', () => {
    expect(WHATSAPP_CODE_ALPHABET).toHaveLength(32);
    expect(WHATSAPP_CODE_ALPHABET).not.toMatch(/[IO01]/);
  });

  it('o texto pronto e o link oficial do WhatsApp', () => {
    expect(whatsappActivationText('ABCDEF23')).toBe('Ativar ABCD-EF23');
    expect(whatsappChatLink('5521912345678', 'ABCDEF23')).toBe('https://wa.me/5521912345678?text=Ativar%20ABCD-EF23');
    // O que o app preenche é o que a leitura reconhece.
    expect(read(whatsappActivationText('ABCDEF23'))).toEqual({ type: 'ligar', code: 'ABCDEF23' });
    expect(formatWhatsAppNumber('5521912345678')).toBe('+55 21 91234-5678');
    expect(formatWhatsAppNumber('15551234567')).toBe('+1 (555) 123-4567');
    expect(formatWhatsAppNumber('447911123456')).toBe('+447911123456');
  });
});

describe('WhatsApp: servidor', () => {
  it('HMAC-SHA256 igual ao do Node (RFC 4231 e chave longa)', () => {
    const hex = (s: string) => Array.from(Buffer.from(s, 'hex'));
    // RFC 4231, caso 2.
    expect(hmacSha256Hex(utf8Bytes('Jefe'), utf8Bytes('what do ya want for nothing?'))).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );
    // RFC 4231, caso 6 (chave maior que o bloco).
    expect(hmacSha256Hex(hex('aa'.repeat(131)), utf8Bytes('Test Using Larger Than Block-Size Key - Hash Key First'))).toBe(
      '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54',
    );
    for (const [key, msg] of [
      ['segredo', '{"object":"whatsapp_business_account"}'],
      ['', 'x'],
      ['chave-com-acentuação', 'mensagem com ç e emoji 🙂'],
    ] as const) {
      expect(hmacSha256Hex(utf8Bytes(key), utf8Bytes(msg))).toBe(createHmac('sha256', key).update(msg).digest('hex'));
    }
  });

  it('assinatura da Meta: confere o corpo exato', () => {
    const body = utf8Bytes('{"a":1}');
    const sig = `sha256=${createHmac('sha256', 'app-secret').update('{"a":1}').digest('hex')}`;
    expect(verifyMetaSignature(body, sig, 'app-secret')).toBe(true);
    expect(verifyMetaSignature(body, sig.toUpperCase().replace('SHA256=', 'sha256='), 'app-secret')).toBe(true);
    expect(verifyMetaSignature(utf8Bytes('{"a":2}'), sig, 'app-secret')).toBe(false);
    expect(verifyMetaSignature(body, sig, 'outro')).toBe(false);
    expect(verifyMetaSignature(body, null, 'app-secret')).toBe(false);
    expect(verifyMetaSignature(body, 'sha1=abc', 'app-secret')).toBe(false);
    expect(verifyMetaSignature(body, sig, '')).toBe(false);
  });

  it('resumo do número: HMAC-SHA256 dos algarismos com a chave da função (sem a chave, não volta ao número)', () => {
    expect(whatsappPhoneHash('5521900000001', 'chave')).toBe(createHmac('sha256', 'chave').update('5521900000001').digest('hex'));
    expect(whatsappPhoneHash('+55 21 90000-0001', 'chave')).toBe(whatsappPhoneHash('5521900000001', 'chave'));
    expect(whatsappPhoneHash('5521900000001', 'outra')).not.toBe(whatsappPhoneHash('5521900000001', 'chave'));
    expect(whatsappPhoneHash('5521900000001', 'chave')).not.toBe(createHash('sha256').update('5521900000001').digest('hex'));
  });

  const payload = (messages: unknown[], phoneNumberId = '111') => ({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'waba',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { display_phone_number: '5521900000000', phone_number_id: phoneNumberId },
              contacts: [{ profile: { name: 'Nome que não é guardado' }, wa_id: '5521988887777' }],
              messages,
            },
          },
          { field: 'messages', value: { metadata: { phone_number_id: phoneNumberId }, statuses: [{ id: 'x', status: 'read' }] } },
        ],
      },
    ],
  });
  const text = (id: string, body: string, from = '5521988887777', ts = 1793361600) => ({ from, id, timestamp: String(ts), type: 'text', text: { body } });

  it('lê só as mensagens do número do Clarevo, sem nome de perfil nem avisos de leitura', () => {
    const p = payload([text('m1', 'mercado 10'), { from: '5521988887777', id: 'm2', timestamp: '1793361600', type: 'audio', audio: { id: 'a' } }]);
    expect(whatsappInbound(p, '111')).toEqual([
      { id: 'm1', from: '5521988887777', timestamp: 1793361600, type: 'text', text: 'mercado 10' },
      { id: 'm2', from: '5521988887777', timestamp: 1793361600, type: 'audio', text: null },
    ]);
    expect(whatsappInbound(p, '222')).toEqual([]);
    expect(whatsappInbound({ object: 'page', entry: [] }, '111')).toEqual([]);
    expect(whatsappInbound(null, '111')).toEqual([]);
    expect(whatsappInbound(payload([text('m3', 'x', '+55 21')]), '111')).toEqual([]);
    expect(whatsappInbound(payload([{ ...text('', 'x') }]), '111')).toEqual([]);
  });

  it('cada mensagem: o que vai ao banco e a resposta', async () => {
    const calls: [string, Record<string, unknown>][] = [];
    const outcome: WhatsAppOutcome = {
      result: 'anotado',
      space: { kind: 'pessoal', name: 'Pessoal' },
      record: { kind: 'despesa', amount_cents: 1000, occurred_on: '2026-10-30', description: 'Mercado', category: 'Mercado', account_name: 'Conta principal' },
      today: '2026-10-30',
    };
    const rpc = async (fn: string, args: Record<string, unknown>) => {
      calls.push([fn, args]);
      if (fn === 'whatsapp_note') return { result: 'registrada' } as WhatsAppOutcome;
      return fn === 'whatsapp_add_record' ? outcome : ({ result: 'repetida' } as WhatsAppOutcome);
    };
    // 1793361600 = 30/10/2026 às 12h (UTC), 9h em Brasília.
    const msg = (t: string, type = 'text', systemType?: string): WhatsAppInbound => ({
      id: 'wamid.1', from: '5521988887777', timestamp: 1793361600, type, text: type === 'text' ? t : null, ...(systemType ? { systemType } : {}),
    });
    const hash = whatsappPhoneHash('5521988887777', 'chave');
    const sentAt = '2026-10-30T12:00:00.000Z';
    // O identificador da Meta (wamid) traz o número: ao banco vai só o resumo dele, com a chave da função.
    const key = chatMessageKey('whatsapp', 'wamid.1', 'chave');
    expect(key).toBe(`whatsapp:${createHmac('sha256', 'chave').update('whatsapp-mensagem:wamid.1').digest('hex')}`);

    expect(await handleWhatsAppMessage(msg('mercado 10'), rpc, 'chave')).toContain('Anotado no espaço Pessoal');
    expect(calls).toEqual([
      ['whatsapp_add_record', {
        p_message_id: key, p_phone_hash: hash, p_sent_at: sentAt, p_kind: 'despesa', p_amount_cents: 1000, p_days_ago: 0, p_occurred_on: null,
        p_description: 'Mercado', p_category: 'Mercado',
      }],
    ]);
    calls.length = 0;
    // "ontem" vai como 1 dia antes (o banco usa o dia da pessoa, no fuso dela); a data escrita vai como está.
    await handleWhatsAppMessage(msg('farmácia 38 ontem'), rpc, 'chave');
    await handleWhatsAppMessage(msg('luz 180 12/10'), rpc, 'chave');
    expect(calls.map((c) => [c[1].p_days_ago, c[1].p_occurred_on])).toEqual([[1, null], [null, '2026-10-12']]);
    calls.length = 0;
    // Compra no cartão (D-089 C): outra função do banco, com o nome do cartão escrito (ou nenhum).
    await handleWhatsAppMessage(msg('farmácia 41 cartão azul'), rpc, 'chave');
    await handleWhatsAppMessage(msg('mercado 120 cartão'), rpc, 'chave');
    expect(calls.map((c) => c[0])).toEqual(['whatsapp_add_card_purchase', 'whatsapp_add_card_purchase']);
    expect(calls[0]![1]).toEqual({
      p_message_id: key, p_phone_hash: hash, p_sent_at: sentAt, p_amount_cents: 4100, p_days_ago: 0, p_occurred_on: null, p_description: 'Farmácia', p_category: 'Saúde', p_card_hint: 'azul',
    });
    expect(calls[1]![1]).toMatchObject({ p_amount_cents: 12000, p_description: 'Mercado', p_card_hint: null });
    calls.length = 0;
    expect(await handleWhatsAppMessage(msg('Ativar ABCD-EF23'), rpc, 'chave')).toBeNull();
    expect(await handleWhatsAppMessage(msg('desfazer'), rpc, 'chave')).toBeNull();
    expect(await handleWhatsAppMessage(msg('parar'), rpc, 'chave')).toBeNull();
    expect(calls.map((c) => c[0])).toEqual(['whatsapp_link', 'whatsapp_undo', 'whatsapp_unlink']);
    expect(calls[0]![1]).toEqual({ p_message_id: key, p_phone_hash: hash, p_code: 'ABCDEF23' });
    expect(calls[1]![1]).toEqual({ p_message_id: key, p_phone_hash: hash, p_sent_at: sentAt });
    calls.length = 0;
    // Sem dados, mas registradas (repetição da Meta e limite de mensagens): ajuda, recusa de leitura, mídia; reação nem isso.
    expect(await handleWhatsAppMessage(msg('oi'), rpc, 'chave')).toBe(WHATSAPP_REPLY.ajuda);
    expect(await handleWhatsAppMessage(msg('mercado'), rpc, 'chave')).toBe(whatsappParseReply('sem_valor'));
    expect(await handleWhatsAppMessage(msg('', 'audio'), rpc, 'chave')).toBe(WHATSAPP_REPLY.midia);
    expect(await handleWhatsAppMessage(msg('', 'image'), rpc, 'chave')).toBe(WHATSAPP_REPLY.midia);
    expect(await handleWhatsAppMessage(msg('', 'reaction'), rpc, 'chave')).toBeNull();
    expect(await handleWhatsAppMessage(msg('', 'request_welcome'), rpc, 'chave')).toBe(WHATSAPP_REPLY.ajuda);
    expect(calls.map((c) => [c[0], c[1].p_outcome])).toEqual([
      ['whatsapp_note', 'ajuda'], ['whatsapp_note', 'nao_entendi'], ['whatsapp_note', 'midia'], ['whatsapp_note', 'midia'], ['whatsapp_note', 'ajuda'],
    ]);
    calls.length = 0;
    // Troca de número no WhatsApp (aviso do sistema): o número antigo é desligado, sem resposta.
    expect(await handleWhatsAppMessage(msg('', 'system', 'user_changed_number'), rpc, 'chave')).toBeNull();
    expect(await handleWhatsAppMessage(msg('', 'system', 'outro_aviso'), rpc, 'chave')).toBeNull();
    expect(calls.map((c) => c[0])).toEqual(['whatsapp_unlink']);
  });

  it('a repetição e a enxurrada também calam as respostas sem dados', async () => {
    const msg: WhatsAppInbound = { id: 'w', from: '5521988887777', timestamp: 1793361600, type: 'text', text: 'oi' };
    for (const result of ['repetida', 'silencio'] as const) {
      expect(await handleWhatsAppMessage(msg, async () => ({ result }) as WhatsAppOutcome, 'k')).toBeNull();
    }
    expect(await handleWhatsAppMessage(msg, async () => ({ result: 'muitas_mensagens' }) as WhatsAppOutcome, 'k')).toBe(WHATSAPP_REPLY.muitas_mensagens);
  });

  it('a resposta usa o dia da pessoa que o banco devolve ("hoje" no fuso dela)', async () => {
    // 31/10/2026 às 02h30 (UTC): 23h30 de 30/10 em Brasília, 21h30 no Acre. O banco devolve o dia da pessoa.
    const outcome: WhatsAppOutcome = {
      result: 'anotado',
      space: { kind: 'pessoal', name: 'Pessoal' },
      record: { kind: 'despesa', amount_cents: 500, occurred_on: '2026-10-30', description: 'Café', category: 'Lazer', account_name: 'Conta principal' },
      today: '2026-10-30',
    };
    const reply = await handleWhatsAppMessage(
      { id: 'w', from: '5521988887777', timestamp: Date.UTC(2026, 9, 31, 2, 30) / 1000, type: 'text', text: 'café 5' },
      async () => outcome,
      'k',
    );
    expect(reply).toContain('Data: hoje, 30/10');
  });

  describe('a função inteira (sem Deno)', () => {
    const config: WhatsAppConfig = {
      verifyToken: 'token-de-verificacao',
      appSecret: 'segredo-do-app',
      phoneKey: 'chave-dos-numeros',
      accessToken: 'token-de-acesso',
      phoneNumberId: '111',
      supabaseUrl: 'https://projeto.supabase.co',
      serviceKey: 'sb_secret_teste',
      graphVersion: 'v23.0',
    };
    const signed = (obj: unknown) => {
      const t = JSON.stringify(obj);
      return { t, sig: `sha256=${createHmac('sha256', config.appSecret).update(t).digest('hex')}` };
    };
    const request = (method: string, url: string, body = '', sig: string | null = null) => ({
      method,
      url,
      header: (name: string) => (name.toLowerCase() === 'x-hub-signature-256' ? sig : null),
      body: async () => ({ bytes: utf8Bytes(body), text: body }),
    });
    function fakeNet(dbStatus = 200, outcome: WhatsAppOutcome = { result: 'nao_ligado' }, statusOf?: (body: string) => number) {
      const sent: { url: string; headers: Record<string, string>; body: unknown }[] = [];
      const fetcher: WhatsAppFetch = async (url, init) => {
        sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
        if (url.endsWith('/rpc/whatsapp_note')) return { status: 200, text: async () => '{"result":"registrada"}' };
        if (url.startsWith(config.supabaseUrl)) return { status: statusOf ? statusOf(init.body) : dbStatus, text: async () => JSON.stringify(outcome) };
        return { status: 200, text: async () => '{}' };
      };
      return { sent, fetcher };
    }

    it('GET confirma o endereço só com o token certo', async () => {
      const h = createWhatsAppHandler({ config, fetch: fakeNet().fetcher });
      expect(await h(request('GET', 'https://f/whatsapp?hub.mode=subscribe&hub.verify_token=token-de-verificacao&hub.challenge=123'))).toEqual({ status: 200, body: '123' });
      expect((await h(request('GET', 'https://f/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=123'))).status).toBe(403);
      expect((await h(request('GET', 'https://f/whatsapp'))).status).toBe(403);
      expect((await h(request('PUT', 'https://f/whatsapp'))).status).toBe(405);
    });

    it('sem os segredos, não faz nada', async () => {
      const logs: string[] = [];
      const h = createWhatsAppHandler({ config: whatsappConfigFrom(() => undefined), fetch: fakeNet().fetcher, log: (m) => logs.push(m) });
      expect((await h(request('POST', 'https://f/whatsapp', '{}', 'sha256=00'))).status).toBe(503);
      expect(logs).toHaveLength(1);
      const env: Record<string, string> = {
        WHATSAPP_VERIFY_TOKEN: 'a', WHATSAPP_APP_SECRET: 'b', WHATSAPP_PHONE_KEY: 'k', WHATSAPP_ACCESS_TOKEN: 'c', WHATSAPP_PHONE_NUMBER_ID: 'd',
        SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'e',
      };
      expect(whatsappConfigFrom((n) => env[n])).toEqual({
        verifyToken: 'a', appSecret: 'b', phoneKey: 'k', accessToken: 'c', phoneNumberId: 'd', supabaseUrl: 'https://x.supabase.co', serviceKey: 'e', graphVersion: 'v23.0',
      });
      // Sem a chave dos números, nada roda (o resumo dependeria de um valor vazio).
      expect(whatsappConfigFrom((n) => (n === 'WHATSAPP_PHONE_KEY' ? undefined : env[n]))).toBeNull();
      // A chave secreta nova do Supabase (SUPABASE_SECRET_KEYS) vale antes da antiga; JSON inválido volta para a antiga.
      const withNew = (keys: string) => whatsappConfigFrom((n) => (n === 'SUPABASE_SECRET_KEYS' ? keys : env[n]))?.serviceKey;
      expect(withNew('{"default":"sb_secret_novo"}')).toBe('sb_secret_novo');
      expect(withNew('{"outra":"sb_secret_outra"}')).toBe('sb_secret_outra');
      expect(withNew('não é json')).toBe('e');
      expect(withNew('{}')).toBe('e');
      expect(whatsappConfigFrom((n) => (n === 'SUPABASE_SERVICE_ROLE_KEY' ? undefined : n === 'SUPABASE_SECRET_KEYS' ? '{"default":"sb_secret_x"}' : env[n]))?.serviceKey).toBe('sb_secret_x');
      expect(whatsappConfigFrom((n) => (n === 'SUPABASE_SERVICE_ROLE_KEY' ? undefined : env[n]))).toBeNull();
    });

    it('POST sem assinatura válida é recusado antes de qualquer chamada', async () => {
      const net = fakeNet();
      const h = createWhatsAppHandler({ config, fetch: net.fetcher });
      const { t } = signed(payload([text('m1', 'mercado 10')]));
      expect((await h(request('POST', 'https://f/whatsapp', t, null))).status).toBe(401);
      expect((await h(request('POST', 'https://f/whatsapp', t, 'sha256=' + '0'.repeat(64)))).status).toBe(401);
      expect(net.sent).toEqual([]);
    });

    it('POST válido: chama o banco com a chave de serviço e só RESPONDE, em texto, a quem escreveu', async () => {
      const net = fakeNet();
      const h = createWhatsAppHandler({ config, fetch: net.fetcher });
      const { t, sig } = signed(payload([text('wamid.A', 'mercado 10')]));
      expect(await h(request('POST', 'https://f/whatsapp', t, sig))).toEqual({ status: 200, body: 'ok' });
      expect(net.sent).toHaveLength(2);
      const [db, meta] = net.sent;
      expect(db!.url).toBe('https://projeto.supabase.co/rest/v1/rpc/whatsapp_add_record');
      expect(db!.headers).toEqual({ apikey: 'sb_secret_teste', 'Content-Type': 'application/json' });
      expect(meta!.url).toBe('https://graph.facebook.com/v23.0/111/messages');
      expect(meta!.headers.Authorization).toBe('Bearer token-de-acesso');
      expect(meta!.body).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '5521988887777',
        context: { message_id: 'wamid.A' },
        type: 'text',
        text: { preview_url: false, body: WHATSAPP_REPLY.nao_ligado },
      });
    });

    it('chave antiga (JWT) vai também em Authorization', async () => {
      const net = fakeNet();
      const h = createWhatsAppHandler({ config: { ...config, serviceKey: 'eyJ.teste' }, fetch: net.fetcher });
      const { t, sig } = signed(payload([text('wamid.B', 'mercado 10')]));
      await h(request('POST', 'https://f/whatsapp', t, sig));
      expect(net.sent[0]!.headers).toEqual({ apikey: 'eyJ.teste', 'Content-Type': 'application/json', Authorization: 'Bearer eyJ.teste' });
    });

    it('falha do banco: 500 (a Meta entrega de novo) e nenhuma resposta enviada', async () => {
      const net = fakeNet(500);
      const logs: string[] = [];
      const h = createWhatsAppHandler({ config, fetch: net.fetcher, log: (m) => logs.push(m) });
      const { t, sig } = signed(payload([text('wamid.C', 'mercado 10')]));
      expect((await h(request('POST', 'https://f/whatsapp', t, sig))).status).toBe(500);
      expect(net.sent.filter((s) => s.url.includes('graph.facebook.com'))).toEqual([]);
      // O log não traz o texto nem o número.
      expect(logs.join(' ')).not.toMatch(/mercado|5521988887777/);
    });

    it('repetida: 200 e nenhuma resposta (a Meta entregou de novo)', async () => {
      const net = fakeNet(200, { result: 'repetida' });
      const h = createWhatsAppHandler({ config, fetch: net.fetcher });
      const { t, sig } = signed(payload([text('wamid.D', 'mercado 10')]));
      expect((await h(request('POST', 'https://f/whatsapp', t, sig))).status).toBe(200);
      expect(net.sent.map((s) => s.url)).toEqual(['https://projeto.supabase.co/rest/v1/rpc/whatsapp_add_record']);
    });

    it('DESFAZER de um gasto que virou pagamento de fatura (revisão de 17/11/2026): o servidor aceita o resultado e responde o caminho no app', async () => {
      const net = fakeNet(200, { result: 'pagamento_de_fatura' });
      const logs: string[] = [];
      const h = createWhatsAppHandler({ config, fetch: net.fetcher, log: (m) => logs.push(m) });
      const { t, sig } = signed(payload([text('wamid.U', 'desfazer')]));
      expect((await h(request('POST', 'https://f/whatsapp', t, sig))).status).toBe(200);
      expect(net.sent[0]!.url).toBe('https://projeto.supabase.co/rest/v1/rpc/whatsapp_undo');
      const replies = net.sent.filter((s) => s.url.includes('graph.facebook.com')).map((s) => (s.body as { text: { body: string } }).text.body);
      expect(replies).toEqual([WHATSAPP_REPLY.pagamento_de_fatura]);
      expect(logs).toEqual([]);
    });

    it('no máximo 100 mensagens por entrega, com aviso no log', async () => {
      const net = fakeNet();
      const logs: string[] = [];
      const h = createWhatsAppHandler({ config, fetch: net.fetcher, log: (m) => logs.push(m) });
      const { t, sig } = signed(payload(Array.from({ length: 105 }, (_, i) => text(`wamid.${i}`, 'oi'))));
      await h(request('POST', 'https://f/whatsapp', t, sig));
      // Cada uma: o registro (whatsapp_note) e a resposta.
      expect(net.sent).toHaveLength(200);
      expect(logs).toEqual(['entrega com 105 mensagens: só as primeiras 100 tratadas']);
    });

    it('recusa definitiva do banco (4xx): responde que não deu, segue com as outras e devolve 200', async () => {
      const net = fakeNet(200, { result: 'nao_ligado' }, (body) => (body.includes(chatMessageKey('whatsapp', 'wamid.ruim', config.phoneKey)) ? 400 : 200));
      const logs: string[] = [];
      const h = createWhatsAppHandler({ config, fetch: net.fetcher, log: (m) => logs.push(m) });
      const { t, sig } = signed(payload([text('wamid.ruim', 'mercado 10'), text('wamid.boa', 'mercado 20')]));
      expect((await h(request('POST', 'https://f/whatsapp', t, sig))).status).toBe(200);
      const replies = net.sent.filter((s) => s.url.includes('graph.facebook.com')).map((s) => (s.body as { text: { body: string } }).text.body);
      expect(replies).toEqual([WHATSAPP_REPLY.erro, WHATSAPP_REPLY.nao_ligado]);
      expect(logs).toHaveLength(1);
    });

    it('corpo grande demais: 413 antes da assinatura', async () => {
      const net = fakeNet();
      const h = createWhatsAppHandler({ config, fetch: net.fetcher });
      const big = 'x'.repeat(256 * 1024 + 1);
      const bodyCalled: string[] = [];
      const declared = {
        ...request('POST', 'https://f/whatsapp', big, 'sha256=' + '0'.repeat(64)),
        header: (n: string) => (n === 'content-length' ? String(big.length) : null),
        body: async () => {
          bodyCalled.push('lido');
          return { bytes: utf8Bytes(big), text: big };
        },
      };
      expect((await h(declared)).status).toBe(413);
      expect(bodyCalled).toEqual([]);
      expect((await h(request('POST', 'https://f/whatsapp', big, 'sha256=' + '0'.repeat(64)))).status).toBe(413);
      expect(net.sent).toEqual([]);
    });
  });

  it('a função gerada (supabase/functions/whatsapp) está em dia com o núcleo e roda como no Deno', async () => {
    const root = join(__dirname, '../../..');
    execFileSync('node', [join(root, 'scripts/gerar-funcoes.js'), '--conferir']);
    const src = readFileSync(join(root, 'supabase/functions/whatsapp/index.ts'), 'utf8');
    const env: Record<string, string> = {
      WHATSAPP_VERIFY_TOKEN: 'verifica',
      WHATSAPP_APP_SECRET: 'segredo',
      WHATSAPP_PHONE_KEY: 'chave',
      WHATSAPP_ACCESS_TOKEN: 'acesso',
      WHATSAPP_PHONE_NUMBER_ID: '111',
      SUPABASE_URL: 'https://projeto.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x',
    };
    let serve: ((req: Request) => Promise<Response>) | undefined;
    const deno = { env: { get: (n: string) => env[n] }, serve: (h: (req: Request) => Promise<Response>) => (serve = h) };
    const sent: string[] = [];
    const fakeFetch = async (url: string, init: { body: string }) => {
      sent.push(`${url} ${init.body}`);
      return new Response(url.includes('supabase.co') ? '{"result":"nao_ligado"}' : '{}', { status: 200 });
    };
    new Function('Deno', 'fetch', 'console', src)(deno, fakeFetch, { error: () => {} });
    expect(serve).toBeDefined();
    const get = await serve!(new Request('https://f/whatsapp?hub.mode=subscribe&hub.verify_token=verifica&hub.challenge=42'));
    expect([get.status, await get.text()]).toEqual([200, '42']);
    const body = JSON.stringify(payload([text('wamid.Z', 'café 5 ☕')]));
    const sig = `sha256=${createHmac('sha256', 'segredo').update(body).digest('hex')}`;
    const post = await serve!(new Request('https://f/whatsapp', { method: 'POST', body, headers: { 'X-Hub-Signature-256': sig } }));
    expect(post.status).toBe(200);
    expect(sent).toHaveLength(2);
    expect(sent[0]).toContain('https://projeto.supabase.co/rest/v1/rpc/whatsapp_add_record');
    expect(sent[0]).toContain('"p_description":"Café ☕"');
    expect(sent[1]).toContain('https://graph.facebook.com/v23.0/111/messages');
    const bad = await serve!(new Request('https://f/whatsapp', { method: 'POST', body, headers: { 'X-Hub-Signature-256': 'sha256=' + '1'.repeat(64) } }));
    expect(bad.status).toBe(401);
  });

  it('nenhum envio por iniciativa do Clarevo nem mensagem de modelo (as cobradas) no código do WhatsApp', () => {
    const dir = join(__dirname, '../src/whatsapp');
    const files = [...readdirSync(dir).map((f) => join(dir, f)), join(__dirname, '../../../supabase/functions/whatsapp/index.ts')];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/['"]template['"]|type:\s*['"]template|\/marketing_messages|\/message_templates/);
    }
    // O único envio responde a uma mensagem recebida (context.message_id) e manda para quem escreveu.
    const server = readFileSync(join(dir, 'servidor.ts'), 'utf8');
    expect(server.match(/graph\.facebook\.com/g)).toHaveLength(1);
    expect(server).toMatch(/sendWhatsAppReply\(config, deps\.fetch, msg\.from, msg\.id, reply\)/);
  });
});
