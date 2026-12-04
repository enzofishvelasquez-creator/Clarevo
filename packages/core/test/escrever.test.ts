import { describe, expect, it } from 'vitest';
import { WRITTEN_EXPENSE_WORDS, WRITTEN_NOTE_TEXT, cardForHint, readWrittenNote, readWhatsAppMessage, writtenAsksBusiness, type ContextKind, type WrittenNoteHint } from '../src';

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

describe('QA de 04/12/2026: o tipo do formulário decide o texto sem sinal (Registrar recebimento não vira gasto sozinho)', () => {
  const GASTO: Where & { kind: 'despesa' } = { ...PESSOAL, kind: 'despesa' };
  const RECEBIMENTO: Where & { kind: 'receita' } = { ...PESSOAL, kind: 'receita' };
  const ENTRADA: Where & { kind: 'receita' } = { ...NO_NEGOCIO, kind: 'receita' };
  const SAIDA: Where & { kind: 'despesa' } = { ...NO_NEGOCIO, kind: 'despesa' };
  const kindOf = (text: string, where: Where & { kind?: 'despesa' | 'receita' }) => {
    const r = readWrittenNote(text, TODAY, where);
    return r.type === 'preencher' ? r.kind : null;
  };

  it('em Registrar recebimento, o texto ambíguo fica recebimento, com a descrição, o valor e a data do texto', () => {
    expect(readWrittenNote('freela 800', TODAY, RECEBIMENTO)).toEqual({
      type: 'preencher',
      kind: 'receita',
      amountCents: 80_000,
      occurredOn: TODAY,
      description: 'Freela',
      category: null,
      card: null,
      space: 'pessoal',
    });
    // O que pode ser dos dois lados fica recebimento, também o que se recebe e a regra lê como gasto (o aluguel, a consulta, a corrida).
    for (const t of ['pix 200', 'presente 100 ontem', 'aluguel 1500', 'consulta 200', 'corrida 30', 'R$ 800 freela', 'freela 800,50 dia 3']) {
      expect(kindOf(t, RECEBIMENTO), t).toBe('receita');
    }
    expect(readWrittenNote('freela 800 ontem', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'receita', occurredOn: '2026-10-06', description: 'Freela' });
    // A categoria de recebimento que o texto diz continua (a regra das palavras).
    expect(readWrittenNote('salário 3000', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'receita', category: 'Salário' });
    expect(readWrittenNote('reembolso 80', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'receita', category: 'Reembolso' });
  });

  it('em Registrar recebimento, só um sinal claro de gasto passa para Anotar gasto: "-", palavra de gasto ou a palavra cartão', () => {
    expect(readWrittenNote('-52,30 mercado', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Mercado', category: 'Mercado' });
    for (const t of ['paguei 52,30 mercado', 'gastei 30 farmácia', 'comprei livro 80', 'Paguei: luz 180', 'despesa 40 padaria', 'compra 60 feira']) {
      expect(kindOf(t, RECEBIMENTO), t).toBe('despesa');
    }
    expect(readWrittenNote('livro 80 cartão', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Livro', card: { hint: null } });
    // O sinal de recebimento continua recebimento, nos dois formulários.
    expect(kindOf('recebi 1500 salário', RECEBIMENTO)).toBe('receita');
    expect(kindOf('+300 reembolso', RECEBIMENTO)).toBe('receita');
  });

  // Revisão independente da D-138: "venda 300 cartão" virava compra no cartão, e "mercado 52,30" ficava recebimento sem categoria.
  it('em Registrar recebimento, a descrição só de gasto passa para Anotar gasto, com a categoria, como Anotar gasto faz com a de recebimento', () => {
    expect(readWrittenNote('mercado 52,30', TODAY, RECEBIMENTO)).toEqual({
      type: 'preencher',
      kind: 'despesa',
      amountCents: 5_230,
      occurredOn: TODAY,
      description: 'Mercado',
      category: 'Mercado',
      card: null,
      space: 'pessoal',
    });
    expect(readWrittenNote('luz 120', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Luz', category: 'Moradia', card: null });
    expect(readWrittenNote('gasolina 200', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Gasolina', category: 'Transporte', card: null });
    // Boleto e fatura são conta a pagar, sem categoria: passam para Anotar gasto do mesmo jeito.
    expect(readWrittenNote('boleto 200', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Boleto', category: null, card: null });
    expect(readWrittenNote('fatura 1200', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', description: 'Fatura', category: null, card: null });
    expect(readWrittenNote('mercado 52,30 cartão', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', category: 'Mercado', card: { hint: null } });
  });

  it('em Registrar recebimento, "cartão" com uma descrição de recebimento continua recebimento, sem o cartão', () => {
    expect(readWrittenNote('venda 300 cartão', TODAY, RECEBIMENTO)).toEqual({
      type: 'preencher',
      kind: 'receita',
      amountCents: 30_000,
      occurredOn: TODAY,
      description: 'Venda',
      category: 'Renda extra',
      card: null,
      space: 'pessoal',
    });
    expect(readWrittenNote('venda 300 no cartão azul', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'receita', description: 'Venda', card: null });
    expect(readWrittenNote('salário 3000 cartão', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'receita', description: 'Salário', category: 'Salário', card: null });
    // Com uma descrição que não é de recebimento, "cartão" ainda é compra no cartão (a troca é dita no formulário).
    expect(readWrittenNote('livro 80 cartão', TODAY, RECEBIMENTO)).toMatchObject({ kind: 'despesa', card: { hint: null } });
  });

  it('em Anotar gasto, os mesmos textos ficam como no Telegram', () => {
    for (const t of ['mercado 52,30', 'luz 120', 'gasolina 200', 'boleto 200', 'fatura 1200', 'freela 800', 'aluguel 1500', 'consulta 200']) {
      const r = readWrittenNote(t, TODAY, GASTO);
      const cmd = readWhatsAppMessage(t, TODAY);
      expect(r, t).toMatchObject({ kind: 'despesa' });
      expect(r.type === 'preencher' && cmd.type === 'anotar' && r.category === cmd.category && r.description === cmd.description, t).toBe(true);
    }
    // "cartão" é compra no cartão em Anotar gasto, como no Telegram, também com "venda" e "salário".
    expect(readWrittenNote('venda 300 cartão', TODAY, GASTO)).toMatchObject({ kind: 'despesa', description: 'Venda', card: { hint: null } });
    expect(readWrittenNote('salário 3000 cartão', TODAY, GASTO)).toMatchObject({ kind: 'despesa', card: { hint: null } });
    for (const t of ['salário 3000', 'reembolso 52,30', 'venda 300']) expect(kindOf(t, GASTO), t).toBe('receita');
  });

  it('a leitura do Telegram desses textos não muda', () => {
    expect(readWhatsAppMessage('venda 300 cartão', TODAY)).toMatchObject({ type: 'anotar', kind: 'despesa', description: 'Venda', card: { hint: null } });
    expect(readWhatsAppMessage('mercado 52,30', TODAY)).toMatchObject({ type: 'anotar', kind: 'despesa', category: 'Mercado', card: null });
    expect(readWhatsAppMessage('boleto 200', TODAY)).toMatchObject({ type: 'anotar', kind: 'despesa', description: 'Boleto' });
    expect(readWhatsAppMessage('aluguel 1500', TODAY)).toMatchObject({ type: 'anotar', kind: 'despesa', category: 'Moradia' });
  });

  it('em Anotar gasto, nada muda: o texto ambíguo continua gasto, e o sinal (ou a descrição) de recebimento troca, como no Telegram', () => {
    for (const t of ['freela 800', 'pix 200', 'mercado 52,30', 'paguei 52,30 mercado', '-50 feira']) {
      expect(kindOf(t, GASTO), t).toBe('despesa');
      expect(kindOf(t, PESSOAL), `${t} (sem o tipo, o padrão é gasto)`).toBe('despesa');
    }
    for (const t of ['recebi 800 freela', '+800 freela', 'salário 3000', 'ganhei 50 presente']) expect(kindOf(t, GASTO), t).toBe('receita');
  });

  it('a leitura do Telegram não muda: readWhatsAppMessage continua lendo o texto sem sinal como gasto', () => {
    const cmd = readWhatsAppMessage('freela 800', TODAY);
    expect(cmd).toMatchObject({ type: 'anotar', kind: 'despesa', description: 'Freela' });
  });

  it('no negócio: Anotar entrada fica entrada sem sinal de saída, com as categorias do negócio; Anotar saída continua como antes', () => {
    expect(readWrittenNote('encomenda 150', TODAY, ENTRADA)).toMatchObject({ kind: 'receita', description: 'Encomenda', category: null, space: 'negocio' });
    expect(readWrittenNote('conserto 300', TODAY, ENTRADA)).toMatchObject({ kind: 'receita', category: 'Serviços', space: 'negocio' });
    expect(readWrittenNote('vendi 80 no cartão', TODAY, ENTRADA)).toMatchObject({ kind: 'receita', category: 'Vendas', card: null });
    expect(readWrittenNote('paguei 120 material', TODAY, ENTRADA)).toMatchObject({ kind: 'despesa', category: 'Material e mercadoria' });
    expect(readWrittenNote('material 120 cartão', TODAY, ENTRADA)).toMatchObject({ kind: 'despesa', card: { hint: null } });
    // A descrição só de saída do negócio passa para Anotar saída; a que também se recebe (o frete cobrado) e a venda no cartão ficam entrada.
    expect(readWrittenNote('material 120', TODAY, ENTRADA)).toMatchObject({ kind: 'despesa', category: 'Material e mercadoria', card: null });
    expect(readWrittenNote('gás 45', TODAY, ENTRADA)).toMatchObject({ kind: 'despesa', category: 'Contas do ponto' });
    expect(readWrittenNote('frete 50', TODAY, ENTRADA)).toMatchObject({ kind: 'receita', space: 'negocio' });
    expect(readWrittenNote('venda 300 cartão', TODAY, ENTRADA)).toMatchObject({ kind: 'receita', category: 'Vendas', card: null });
    expect(kindOf('material 120', SAIDA)).toBe('despesa');
    expect(kindOf('encomenda 150', SAIDA)).toBe('despesa');
    // Com a palavra "negócio" num formulário de recebimento do Pessoal: passa para o negócio, e o texto sem sinal fica entrada.
    expect(readWrittenNote('negócio encomenda 150', TODAY, { ...COM_NEGOCIO, kind: 'receita' })).toMatchObject({ kind: 'receita', description: 'Encomenda', space: 'negocio' });
    expect(readWrittenNote('Negócio: paguei 45 gás', TODAY, { ...COM_NEGOCIO, kind: 'receita' })).toMatchObject({ kind: 'despesa', category: 'Contas do ponto', space: 'negocio' });
  });

  it('as palavras de gasto do formulário são as do leitor do Telegram (cada uma vence a descrição de recebimento) e nenhuma ficou de fora', () => {
    for (const w of WRITTEN_EXPENSE_WORDS) {
      expect(readWhatsAppMessage(`${w} 50 salário`, TODAY), w).toMatchObject({ type: 'anotar', kind: 'despesa', description: 'Salário' });
    }
    // Palavras de gasto que alguém escreveria: as que o leitor trata como palavra de tipo estão na lista.
    for (const w of ['gastei', 'gasto', 'paguei', 'pago', 'pagou', 'paga', 'comprei', 'compra', 'compras', 'comprado', 'despesa', 'despesas', 'saiu', 'saída', 'debitado', 'debito', 'transferi', 'enviei']) {
      const cmd = readWhatsAppMessage(`${w} 50 salário`, TODAY);
      const readerWord = cmd.type === 'anotar' && cmd.kind === 'despesa' && cmd.description === 'Salário';
      expect(readerWord, w).toBe(WRITTEN_EXPENSE_WORDS.includes(w));
    }
  });

  it('cada formulário tem o próprio exemplo, no campo e nas dicas', () => {
    expect(WRITTEN_NOTE_TEXT.placeholderFor('despesa', 'pessoal')).toBe('Ex.: mercado 52,30');
    expect(WRITTEN_NOTE_TEXT.placeholderFor('despesa', 'familia')).toBe('Ex.: mercado 52,30');
    expect(WRITTEN_NOTE_TEXT.placeholderFor('despesa', 'negocio')).toBe('Ex.: material 120');
    expect(WRITTEN_NOTE_TEXT.placeholderFor('receita', 'pessoal')).toBe('Ex.: freela 800');
    expect(WRITTEN_NOTE_TEXT.placeholderFor('receita', 'negocio')).toBe('Ex.: vendi 80');
    // O exemplo do campo de recebimento é lido como recebimento, nos dois espaços.
    expect(kindOf('freela 800', RECEBIMENTO)).toBe('receita');
    expect(kindOf('vendi 80', ENTRADA)).toBe('receita');
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', RECEBIMENTO)).toBe(
      'Escreva o que foi e o valor, como freela 800, salário 3000 ontem ou reembolso 52,30. Para anotar um gasto, comece com paguei ou gastei: paguei 52,30 mercado.',
    );
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', { ...COM_NEGOCIO, kind: 'receita' })).toContain('negócio vendi 80');
    expect(WRITTEN_NOTE_TEXT.hintFor('exemplos', ENTRADA)).toContain('vendi 80, conserto 300 ontem ou encomenda 150');
    expect(WRITTEN_NOTE_TEXT.hintFor('sem_descricao', RECEBIMENTO)).toBe('Falta dizer o que foi. Escreva junto do valor, como freela 800.');
    expect(WRITTEN_NOTE_TEXT.hintFor('valor_ambiguo', ENTRADA)).toContain('como vendi 80.');
    // Os exemplos das dicas de recebimento ficam recebimento; o de gasto ("paguei 52,30 mercado") troca para Anotar gasto.
    for (const t of ['freela 800', 'salário 3000 ontem', 'reembolso 52,30']) expect(kindOf(t, RECEBIMENTO), t).toBe('receita');
    expect(kindOf('paguei 52,30 mercado', RECEBIMENTO)).toBe('despesa');
    for (const t of ['vendi 80', 'conserto 300 ontem', 'encomenda 150']) expect(kindOf(t, ENTRADA), t).toBe('receita');
    expect(kindOf('paguei 120 material', ENTRADA)).toBe('despesa');
    for (const where of [RECEBIMENTO, ENTRADA, { ...COM_NEGOCIO, kind: 'receita' as const }]) {
      for (const h of ['exemplos', 'sem_valor', 'valor_ambiguo', 'valor_invalido', 'sem_descricao', 'data_invalida'] as const) {
        expect(WRITTEN_NOTE_TEXT.hintFor(h, where), h).not.toMatch(/[–—]|fazer sentido|voc[eê] errou|inv[aá]lid|erro\b|usu[aá]rio/i);
      }
    }
  });

  it('a troca de tipo não fica calada: o aviso diz para qual formulário o texto passou', () => {
    expect(WRITTEN_NOTE_TEXT.filledSwitched('Anotar gasto', 'Salvar gasto')).toBe('Preenchido. Pelo texto, o formulário passou para Anotar gasto. Confira os campos e toque em Salvar gasto.');
    expect(WRITTEN_NOTE_TEXT.filledSwitched('Registrar recebimento', 'Salvar recebimento')).not.toMatch(/[–—]/);
  });
});
