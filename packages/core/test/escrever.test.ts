import { describe, expect, it } from 'vitest';
import { WRITTEN_NOTE_TEXT, cardForHint, readWrittenNote, readWhatsAppMessage, writtenAsksBusiness, type ContextKind, type WrittenNoteHint } from '../src';

/** "Escreva como no Telegram" (D-135, item 8): o mesmo leitor do Telegram preenche o formulário. Textos fictícios. */
const TODAY = '2026-10-07';
type Where = { space: ContextKind; businessAllowed: boolean };
const PESSOAL: Where = { space: 'pessoal', businessAllowed: false };
const COM_NEGOCIO: Where = { space: 'pessoal', businessAllowed: true };
const NO_NEGOCIO: Where = { space: 'negocio', businessAllowed: true };
const read = (text: string, where: Where = PESSOAL) => readWrittenNote(text, TODAY, where);

describe('o que o texto preenche', () => {
  it('descrição, valor, categoria e a data de hoje, como no Telegram', () => {
    expect(read('mercado 52,30')).toEqual({
      type: 'preencher',
      kind: 'despesa',
      amountCents: 5_230,
      occurredOn: TODAY,
      description: 'Mercado',
      category: 'Mercado',
      card: null,
      space: 'pessoal',
    });
  });

  it('o tipo: "recebi 1500 salário" é recebimento, com a categoria Salário', () => {
    const r = read('recebi 1500 salário');
    expect(r).toMatchObject({ type: 'preencher', kind: 'receita', amountCents: 150_000, description: 'Salário', category: 'Salário' });
  });

  it('a data, quando o leitor entende: ontem, anteontem, dia 5 e 12/09', () => {
    expect(read('farmácia 38 ontem')).toMatchObject({ occurredOn: '2026-10-06', description: 'Farmácia', amountCents: 3_800 });
    expect(read('padaria 12 anteontem')).toMatchObject({ occurredOn: '2026-10-05' });
    expect(read('feira 40 dia 5')).toMatchObject({ occurredOn: '2026-10-05' });
    expect(read('luz 180 12/09')).toMatchObject({ occurredOn: '2026-09-12', category: 'Moradia' });
  });

  it('a compra no cartão quando o texto diz cartão (D-089 C), com o nome do cartão depois da palavra', () => {
    expect(read('farmácia 41 cartão')).toMatchObject({ kind: 'despesa', description: 'Farmácia', card: { hint: null } });
    expect(read('mercado 120 cartão azul')).toMatchObject({ description: 'Mercado', card: { hint: 'azul' } });
    // "recarga do cartão" é descrição, não compra no cartão.
    expect(read('recarga do cartão de transporte 50')).toMatchObject({ card: null });
  });

  it('é o mesmo leitor do Telegram: o resultado bate com readWhatsAppMessage', () => {
    for (const text of ['mercado 52,30', 'recebi 1500 salário', 'farmácia 41 cartão', 'uber 23,90 ontem', '+300 reembolso']) {
      const cmd = readWhatsAppMessage(text, TODAY);
      const r = read(text);
      expect(cmd.type, text).toBe('anotar');
      if (cmd.type !== 'anotar' || r.type !== 'preencher') continue;
      expect({ kind: r.kind, amountCents: r.amountCents, occurredOn: r.occurredOn, description: r.description, category: r.category, card: r.card }, text).toEqual({
        kind: cmd.kind,
        amountCents: cmd.amountCents,
        occurredOn: cmd.occurredOn,
        description: cmd.description,
        category: cmd.category,
        card: cmd.card,
      });
    }
  });
});

describe('a palavra "negócio" (D-131 e D-133)', () => {
  it('com o negócio em que a pessoa anota, passa para o negócio, com as categorias dele', () => {
    expect(read('negócio material 120', COM_NEGOCIO)).toMatchObject({
      type: 'preencher',
      kind: 'despesa',
      description: 'Material',
      category: 'Material e mercadoria',
      space: 'negocio',
    });
    expect(read('Negócio: vendi 80', COM_NEGOCIO)).toMatchObject({ kind: 'receita', category: 'Vendas', space: 'negocio' });
  });

  it('sem o negócio (ou sem anotar nele), a palavra é ignorada e o resto é lido como sempre, no espaço do formulário', () => {
    expect(read('negócio mercado 52,30')).toMatchObject({ type: 'preencher', description: 'Mercado', category: 'Mercado', space: 'pessoal' });
    expect(read('negócio mercado 52,30', { space: 'familia', businessAllowed: false })).toMatchObject({ space: 'familia' });
    // "negócios" e "negociação" não são a palavra.
    expect(read('negociação 50', COM_NEGOCIO)).toMatchObject({ space: 'pessoal' });
  });

  it('no próprio espaço Negócio, o texto é lido com as regras do negócio, mesmo sem a palavra', () => {
    expect(read('material 120', NO_NEGOCIO)).toMatchObject({ category: 'Material e mercadoria', space: 'negocio' });
    expect(read('vendi 80', NO_NEGOCIO)).toMatchObject({ kind: 'receita', description: 'Vendas', category: 'Vendas', space: 'negocio' });
    expect(read('negócio gás 45', NO_NEGOCIO)).toMatchObject({ category: 'Contas do ponto', space: 'negocio' });
    // "Mercado" não é categoria do negócio.
    expect(read('mercado 52,30', NO_NEGOCIO)).toMatchObject({ category: null, space: 'negocio' });
  });
});

describe('comandos e textos que não preenchem', () => {
  const hint = (text: string, where: Where = PESSOAL): WrittenNoteHint | null => {
    const r = read(text, where);
    return r.type === 'dica' ? r.hint : null;
  };

  it('DESFAZER, DESLIGAR, AJUDA e o código de ligar recebem uma dica, sem ação', () => {
    expect(hint('DESFAZER')).toBe('desfazer');
    expect(hint('desligar')).toBe('desligar');
    expect(hint('AJUDA')).toBe('exemplos');
    expect(hint('oi')).toBe('exemplos');
    expect(hint('Ativar ABCD-EFGH')).toBe('ligar');
    expect(hint('ABCD-EFGH')).toBe('ligar');
    // O código em formato errado também é do Telegram, não do formulário.
    expect(hint('ligar 123')).toBe('ligar');
    // No negócio, os comandos continuam comandos.
    expect(hint('DESFAZER', NO_NEGOCIO)).toBe('desfazer');
    expect(hint('desligar', NO_NEGOCIO)).toBe('desligar');
  });

  it('vazio, sem valor, sem descrição, dois valores e data no futuro: o motivo do leitor', () => {
    expect(hint('   ')).toBe('exemplos');
    expect(hint('mercado')).toBe('sem_valor');
    expect(hint('52,30')).toBe('sem_descricao');
    expect(hint('mercado 52 e 30 reais')).toBe('valor_ambiguo');
    expect(hint('mercado 0')).toBe('valor_invalido');
    expect(hint('mercado 52,30 dia 31/02')).toBe('data_invalida');
    expect(hint('mercado 52,30 dia 20')).toBe('data_futura');
    expect(hint('carro 99999999')).toBe('valor_acima_do_limite');
  });

  it('as dicas são curtas, sem culpa, com exemplo, e no vocabulário do espaço', () => {
    const all: WrittenNoteHint[] = ['exemplos', 'ligar', 'desfazer', 'desligar', 'sem_valor', 'valor_ambiguo', 'valor_invalido', 'valor_acima_do_limite', 'sem_descricao', 'data_invalida', 'data_futura'];
    for (const h of all) {
      for (const where of [PESSOAL, COM_NEGOCIO, NO_NEGOCIO]) {
        const text = WRITTEN_NOTE_TEXT.hintFor(h, where);
        expect(text.length, h).toBeGreaterThan(20);
        expect(text, h).not.toMatch(/[–—]|fazer sentido|voc[eê] errou|inv[aá]lid|erro\b|usu[aá]rio/i);
      }
    }
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', PESSOAL)).toContain('mercado 52,30');
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', PESSOAL)).not.toContain('negócio');
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', COM_NEGOCIO)).toContain('negócio material 120');
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', NO_NEGOCIO)).toContain('material 120');
    expect(WRITTEN_NOTE_TEXT.hintFor('sem_descricao', NO_NEGOCIO)).toContain('material 120');
    expect(WRITTEN_NOTE_TEXT.hintFor('desligar', PESSOAL)).toBe('DESLIGAR vale na conversa do Telegram. Aqui, nada muda: para desligar o Telegram, abra Conta e toque em Telegram.');
    expect(WRITTEN_NOTE_TEXT.filled('Salvar gasto')).toBe('Preenchido. Confira os campos e toque em Salvar gasto.');
  });
});

describe('o cartão pelo nome escrito (a regra do Telegram)', () => {
  const cards = [
    { id: 'a', name: 'Azul', status: 'ativo' },
    { id: 'b', name: 'Azul Infinite', status: 'ativo' },
    { id: 'c', name: 'Cartão Roxo', status: 'ativo' },
    { id: 'd', name: 'Antigo', status: 'arquivado' },
  ];

  it('com um cartão ativo só, é ele; com mais de um, o apelido igual, depois o único que contenha o nome', () => {
    expect(cardForHint([cards[0]!, cards[3]!], null)).toBe('a');
    expect(cardForHint(cards, 'azul')).toBe('a');
    expect(cardForHint(cards, 'AZUL INFINITE')).toBe('b');
    expect(cardForHint(cards, 'roxo')).toBe('c');
  });

  it('sem nome, nome que não combina ou que combina com mais de um: a pessoa escolhe', () => {
    expect(cardForHint(cards, null)).toBeNull();
    expect(cardForHint(cards, 'verde')).toBeNull();
    expect(cardForHint(cards, 'antigo')).toBeNull();
    expect(cardForHint([{ id: 'x', name: 'Azul pessoal', status: 'ativo' }, { id: 'y', name: 'Azul casa', status: 'ativo' }], 'azul')).toBeNull();
    expect(cardForHint([], 'azul')).toBeNull();
  });
});

describe('revisão independente da D-135: o texto que pede o negócio e a troca que falhou', () => {
  it('writtenAsksBusiness segue a regra do Telegram (a palavra no começo, com ":", "," ou "." depois; "negócios" e "negociação" não contam)', () => {
    for (const t of ['negócio material 120', '  Negocio: gás 45', 'NEGÓCIO, recebi 300 conserto', 'Negócio. Material 120']) expect(writtenAsksBusiness(t), t).toBe(true);
    for (const t of ['material 120', 'negócios 50', 'negociação 50', 'mercado do negócio 30', '']) expect(writtenAsksBusiness(t), t).toBe(false);
  });

  it('os textos novos dizem onde o formulário ficou, sem culpa, sem travessão e com o Clarevo no masculino', () => {
    expect(WRITTEN_NOTE_TEXT.spaceFailed('Pessoal')).toBe('Não foi possível abrir o negócio agora. O formulário continua em Pessoal. Confira os campos antes de salvar.');
    expect(WRITTEN_NOTE_TEXT.businessLoading).toBe('O seu negócio ainda está abrindo. Toque em Preencher de novo em instantes.');
    for (const t of [WRITTEN_NOTE_TEXT.spaceFailed('Família'), WRITTEN_NOTE_TEXT.businessLoading]) expect(t).not.toMatch(/[\u2013\u2014]|fazer sentido|culpa|erro seu/i);
  });
});
