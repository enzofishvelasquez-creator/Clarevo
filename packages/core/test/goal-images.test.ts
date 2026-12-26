/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GOAL_IMAGES,
  GOAL_IMAGE_KEYS,
  GOAL_IMAGE_TEXT,
  GOAL_PHOTO_MAX_BYTES,
  GOAL_PRESETS,
  GOAL_PRESET_TEXT,
  GOAL_PRESETS_EMPTY,
  goalPresetById,
  MemoryRepository,
  base64Bytes,
  goalImageView,
  goalPhotoError,
  goalPhotoMime,
  isRepoError,
  newOperationKey,
  suggestGoalImage,
  type GoalInput,
} from '../src';

const b64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64');
const JPEG = b64('ffd8ffe000104a4649460001');
const PNG = b64('89504e470d0a1a0a0000000d');
const WEBP = b64('52494646240000005745425056503820');

describe('metas com imagem (D-077): sugestão pelo nome e pelo tipo', () => {
  it('as metas prontas de "Nova meta" (D-092): as 15 mais comuns, e o nome de cada uma puxa a imagem dela', () => {
    expect(GOAL_PRESETS.map((p) => p.name)).toEqual([
      'Reserva para imprevistos',
      'Casa própria',
      'Viagem',
      'Quitar dívidas',
      'Carro',
      'Reforma da casa',
      'Meu negócio',
      'Moto',
      'Celular novo',
      'Aposentadoria',
      'Estudos',
      'Casamento',
      'Futuro das crianças',
      'Saúde',
      'Festa',
    ]);
    for (const p of GOAL_PRESETS) {
      expect(suggestGoalImage(p.name, p.id === 'reserva' ? 'emergencia' : 'objetivo'), p.name).toBe(p.image);
      expect(GOAL_IMAGE_KEYS).toContain(p.image);
      expect(goalPresetById(p.id)).toBe(p);
      for (const t of [p.name, p.hint, p.link?.label ?? '']) {
        expect(t, t).not.toMatch(/—|–|fazer sentido|(?<![\p{L}])(a|da|na|à|pela)\s+Clarevo(?![\p{L}])|obrigad|cobrad/iu);
      }
      expect(p.name.length).toBeLessThanOrEqual(40);
    }
    expect(goalPresetById('nave')).toBeNull();
    expect(GOAL_PRESETS_EMPTY.every((id) => goalPresetById(id) !== null && id !== 'reserva')).toBe(true);
    expect(Object.values(GOAL_PRESET_TEXT).every((t) => !/—|–/.test(t))).toBe(true);
  });

  it('Moto tem imagem própria, separada do carro (pedido do Enzo, 10/11/2026)', () => {
    for (const n of ['Moto', 'Moto nova', 'Minha moto', 'Motinha', 'Motos', 'Scooter elétrica', 'Entrada da moto', 'Guardar para a moto', 'Moto para trabalhar']) {
      expect(suggestGoalImage(n, 'objetivo'), n).toBe('moto');
    }
    for (const n of ['Carro', 'Carro novo', 'Troca do carro', 'Entrada do carro', 'CNH', 'Picape']) expect(suggestGoalImage(n, 'objetivo'), n).toBe('carro');
  });

  it('vale a pista que aparece primeiro no nome; palavras de contexto e de só guardar ficam por último', () => {
    const cases: [string, string][] = [
      ['Moto para viajar', 'moto'],
      ['Viagem de moto', 'viagem'],
      ['Casamento na praia', 'casamento'],
      ['Guardar para o casamento', 'casamento'],
      ['Poupança para a viagem', 'viagem'],
      ['Reserva para a reforma', 'reforma'],
      ['Poupança', 'reserva'],
      ['Pé de meia', 'reserva'],
      ['Entrada do apê', 'casa'],
      ['Entrada', 'casa'],
      ['Sair do aluguel', 'casa'],
      ['Construir a casa', 'casa'],
      ['Reforma da cozinha', 'reforma'],
      ['Reforma do carro', 'reforma'],
      ['Tratamento do cachorro', 'pet'],
      ['Futuro da Ana na faculdade', 'estudos'],
      ['Liberdade financeira', 'aposentadoria'],
      ['Quitar dívidas', 'dividas'],
      ['Limpar o nome', 'dividas'],
      ['Abrir meu negócio', 'negocio'],
      ['Lojinha', 'negocio'],
      ['Festa de 15 anos', 'festa'],
      ['Natal', 'festa'],
      ['Formatura', 'estudos'],
      ['Festa de casamento', 'casamento'],
      ['Festa', 'festa'],
      ['Salão de festas', 'festa'],
      ['Salão de beleza', 'negocio'],
      ['Mensalidade da academia', 'saude'],
      ['Mensalidade do plano de saúde', 'saude'],
      ['Mensalidade', 'estudos'],
      ['Pós-graduação', 'estudos'],
      ['Pós-parto', 'bebe'],
      ['Pós-operatório', 'saude'],
      ['CNH da moto', 'moto'],
      ['Habilitação para moto', 'moto'],
      ['Auto escola', 'carro'],
      ['Cirurgia do cachorro', 'pet'],
      ['Cirurgia', 'saude'],
      ['Colchão novo', 'objetivo'],
      ['Juntar dinheiro', 'reserva'],
      ['Entrada do ap', 'casa'],
    ];
    for (const [name, key] of cases) expect(suggestGoalImage(name, 'objetivo'), name).toBe(key);
  });

  it('nomes comuns, com acento, maiúsculas e plural', () => {
    const cases: [string, string][] = [
      ['Lua de mel na Grécia', 'viagem'],
      ['Férias em família', 'viagem'],
      ['Cofrinho', 'reserva'],
      ['Moto nova', 'moto'],
      ['Apartamento próprio', 'casa'],
      ['Faculdade da Ana', 'estudos'],
      ['Intercâmbio', 'estudos'],
      ['Casamento', 'casamento'],
      ['Enxoval do bebê', 'bebe'],
      ['Notebook', 'tecnologia'],
      ['Cirurgia', 'saude'],
      ['Aposentadoria', 'aposentadoria'],
      ['Veterinário do Thor', 'pet'],
      ['Bicicleta', 'objetivo'],
      ['', 'objetivo'],
    ];
    for (const [name, key] of cases) expect(suggestGoalImage(name, 'objetivo'), name).toBe(key);
    expect(suggestGoalImage('Celular novo', 'oportunidade')).toBe('tecnologia');
  });

  it('as cinco fotos do Brasil (D-142, 26/12/2026): texto alternativo do que a foto mostra e o crédito em docs/33', () => {
    const alt = (key: string) => GOAL_IMAGES.find((g) => g.key === key)?.alt;
    expect(alt('viagem')).toBe('Barco em mar raso e claro, com recifes ao fundo');
    expect(alt('casa')).toBe('Varanda de uma casa laranja, com mesa de madeira e muro baixo');
    expect(alt('objetivo')).toBe('Caminho de terra entre morros, com um vale ao fundo');
    // Não dá para afirmar se é nascer ou pôr do sol: o texto diz só o que se vê.
    expect(alt('aposentadoria')).toBe('Sol baixo sobre os morros, refletido na água');
    expect(alt('negocio')).toBe('Banca de feira com cebolas, tomates e pimentões');
    const doc = readFileSync(join(__dirname, '..', '..', '..', 'docs', '33_METAS_COM_IMAGEM.md'), 'utf8');
    for (const [place, link] of [
      ['Maragogi, AL', 'unsplash.com/photos/rhV28yBkzcY'],
      ['Porto Seguro, BA', 'unsplash.com/photos/C6ikMoTpBc4'],
      ['Gonçalves, MG', 'unsplash.com/photos/hcmdtrkhXl8'],
      ['Florianópolis, SC', 'unsplash.com/photos/c2QPjWR4teA'],
      ['Paraipaba, CE', 'unsplash.com/photos/5k2VCE77Td0'],
    ]) {
      expect(doc, place).toContain(place);
      expect(doc, link).toContain(link);
    }
    // As de antes saíram da tabela de crédito.
    for (const old of ['64nCpuzkgVY', 'RykkS_DVhPQ', '-IMlv9Jlb24', '9hhhZaj1CxA', 'F6-U5fGAOik']) expect(doc, old).not.toContain(old);
    // Os arquivos continuam no formato das metas: JPEG de 1080 x 608, até 160 KB.
    for (const key of ['viagem', 'casa', 'objetivo', 'aposentadoria', 'negocio']) {
      const file = readFileSync(join(__dirname, '..', '..', '..', 'apps', 'app', 'assets', 'metas', `${key}.jpg`));
      expect(file.length, key).toBeLessThan(160 * 1024);
      expect(file.subarray(0, 3).toString('hex'), key).toBe('ffd8ff');
    }
  });

  it('palavras daqui na viagem (docs/56, A): nordeste, serra, chapada e rodoviária dão contexto; "interior" ficou de fora', () => {
    const cases: [string, string][] = [
      ['Nordeste em janeiro', 'viagem'],
      ['Fim de semana na serra', 'viagem'],
      ['Chapada com a turma', 'viagem'],
      ['Passagens da rodoviária', 'viagem'],
      ['Rodoviária', 'viagem'],
      ['Guardar para a serra', 'viagem'],
      // Só contexto: com o que se quer escrito no nome, vale o que se quer, venha antes ou depois.
      ['Mudança para o Nordeste', 'casa'],
      ['Mudança para a serra', 'casa'],
      ['Mudança para a Chapada', 'casa'],
      ['Aluguel na serra', 'casa'],
      ['Casa na serra', 'casa'],
      ['Na serra, uma casa', 'casa'],
      ['Moto para subir a serra', 'moto'],
      ['Loja na rodoviária', 'negocio'],
      // Entre dois contextos, o que aparece primeiro.
      ['Festa na serra', 'festa'],
      // "Interior" não puxa a viagem: morar, voltar e decorar não são viajar.
      ['Morar no interior', 'objetivo'],
      ['Decoração de interior', 'objetivo'],
      ['Uns dias no interior', 'objetivo'],
      ['Mudança para o interior', 'casa'],
      ['Projeto de interiores', 'objetivo'],
      // As palavras de antes continuam: nenhuma saiu.
      ['Grécia', 'viagem'],
      ['Mochilão pela Europa', 'viagem'],
    ];
    for (const [name, key] of cases) expect(suggestGoalImage(name, 'objetivo'), name).toBe(key);
  });

  it('a reserva para imprevistos é sempre o porquinho', () => {
    expect(suggestGoalImage('Reserva para imprevistos', 'emergencia')).toBe('reserva');
    expect(suggestGoalImage('Viagem', 'emergencia')).toBe('reserva');
  });

  it('o que mostrar: foto, sugestão escolhida ou automática; sugestão desconhecida vira automática', () => {
    const goal = { id: 'g1', name: 'Viagem', goalType: 'objetivo' as const };
    expect(goalImageView(goal, null)).toEqual({ kind: 'sugestao', key: 'viagem', chosen: false });
    expect(goalImageView(goal, { goalId: 'g1', imageKey: 'casa', hasPhoto: false, version: 1, updatedAt: 'x' })).toEqual({ kind: 'sugestao', key: 'casa', chosen: true });
    expect(goalImageView(goal, { goalId: 'g1', imageKey: null, hasPhoto: true, version: 3, updatedAt: 'x' })).toEqual({ kind: 'foto', goalId: 'g1', version: 3 });
    expect(goalImageView(goal, { goalId: 'g1', imageKey: 'nave' as never, hasPhoto: false, version: 2, updatedAt: 'x' })).toEqual({ kind: 'sugestao', key: 'viagem', chosen: false });
  });

  it('catálogo: chaves no formato do banco, rótulos e textos alternativos, "objetivo" por último', () => {
    for (const g of GOAL_IMAGES) {
      expect(g.key).toMatch(/^[a-z_]{2,30}$/);
      expect(g.label.length).toBeGreaterThan(1);
      expect(g.alt.length).toBeGreaterThan(5);
      for (const w of g.words) expect(w, w).toBe(w.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
    }
    expect(new Set(GOAL_IMAGE_KEYS).size).toBe(GOAL_IMAGES.length);
    expect(GOAL_IMAGE_KEYS.at(-1)).toBe('objetivo');
  });

  it('textos: sem travessão longo, sem "contexto" e sem "fazer sentido"', () => {
    const texts = [
      ...GOAL_IMAGES.flatMap((g) => [g.label, g.alt]),
      ...Object.values(GOAL_IMAGE_TEXT).map((v) => (typeof v === 'function' ? v('Viagem') : v)),
    ];
    // "cofrinho" e "caixinha" são nomes de produtos de bancos: nas telas, "Porquinho".
    for (const t of texts) expect(t, t).not.toMatch(/—|–|contexto|fazer sentido|\bcofrinho\b|\bcaixinha\b/i);
  });
});

describe('metas com imagem: a foto', () => {
  it('tipo pelos primeiros bytes, como o banco', () => {
    expect(goalPhotoMime(JPEG)).toBe('image/jpeg');
    expect(goalPhotoMime(PNG)).toBe('image/png');
    expect(goalPhotoMime(WEBP)).toBe('image/webp');
    expect(goalPhotoMime(b64('474946383961'))).toBeNull();
    expect(goalPhotoMime('')).toBeNull();
    expect(goalPhotoMime('@@@@')).toBeNull();
  });

  it('tamanho sem decodificar e as recusas antes de enviar', () => {
    for (const n of [1, 2, 3, 4, 299, 300, 301]) expect(base64Bytes(Buffer.alloc(n).toString('base64')), String(n)).toBe(n);
    const max = Buffer.concat([Buffer.from('ffd8ff', 'hex'), Buffer.alloc(GOAL_PHOTO_MAX_BYTES - 3)]).toString('base64');
    expect(goalPhotoError(max)).toBeNull();
    const over = Buffer.concat([Buffer.from('ffd8ff', 'hex'), Buffer.alloc(GOAL_PHOTO_MAX_BYTES - 2)]).toString('base64');
    expect(goalPhotoError(over)).toBe('foto_grande');
    expect(goalPhotoError(b64('474946383961'))).toBe('foto_invalida');
    expect(goalPhotoError('')).toBe('foto_invalida');
  });
});

describe('metas com imagem: o repositório da demonstração (as mesmas regras do banco)', () => {
  const input: GoalInput & { initialCents: null; initialOn: null } = {
    goalType: 'objetivo',
    name: 'Lua de mel',
    targetCents: 900_000,
    targetMonth: null,
    plannedMonthlyCents: null,
    essentialBaseCents: null,
    essentialMonths: null,
    essentialBaseSource: null,
    initialCents: null,
    initialOn: null,
  };
  async function setup() {
    const repo = new MemoryRepository({ actorId: 'pessoa-img', displayName: 'Pessoa', today: () => '2026-10-30' });
    const ctx = (await repo.ensurePersonalSpace('Conta principal')).personalContextId;
    const goal = (await repo.createGoal(newOperationKey(), ctx, input)).goal;
    return { repo, ctx, goal };
  }
  const code = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (isRepoError(e) ? e.code : String(e)));

  it('sugestão, foto e automática, com a versão subindo e a foto lida à parte', async () => {
    const { repo, ctx, goal } = await setup();
    expect(await repo.listGoalImages(ctx)).toEqual([]);
    const k = newOperationKey();
    const a = await repo.setGoalImage(k, goal.id, 0, { kind: 'sugestao', key: 'viagem' });
    expect(a).toMatchObject({ goalId: goal.id, imageKey: 'viagem', hasPhoto: false, version: 1 });
    expect(await repo.setGoalImage(k, goal.id, 0, { kind: 'sugestao', key: 'viagem' })).toEqual(a);
    expect(await code(repo.setGoalImage(k, goal.id, 0, { kind: 'sugestao', key: 'casa' }))).toBe('chave_reutilizada');
    const b = await repo.setGoalImage(newOperationKey(), goal.id, 1, { kind: 'foto', base64: JPEG });
    expect(b).toMatchObject({ imageKey: null, hasPhoto: true, version: 2 });
    expect(await repo.getGoalPhoto(goal.id)).toEqual({ mime: 'image/jpeg', base64: JPEG, version: 2 });
    expect(await repo.listGoalImages(ctx)).toEqual([b]);
    const c = await repo.setGoalImage(newOperationKey(), goal.id, 2, { kind: 'automatica' });
    expect(c).toMatchObject({ imageKey: null, hasPhoto: false, version: 3 });
    expect(await repo.getGoalPhoto(goal.id)).toBeNull();
  });

  it('recusas na ordem do banco', async () => {
    const { repo, goal } = await setup();
    expect(await code(repo.setGoalImage(newOperationKey(), 'nao-existe', 0, { kind: 'sugestao', key: 'viagem' }))).toBe('nao_encontrado');
    expect(await code(repo.setGoalImage(newOperationKey(), goal.id, 0, { kind: 'sugestao', key: 'Nave!' as never }))).toBe('imagem_invalida');
    expect(await code(repo.setGoalImage(newOperationKey(), goal.id, 0, { kind: 'foto', base64: b64('474946383961') }))).toBe('foto_invalida');
    const big = Buffer.concat([Buffer.from('ffd8ff', 'hex'), Buffer.alloc(GOAL_PHOTO_MAX_BYTES)]).toString('base64');
    expect(await code(repo.setGoalImage(newOperationKey(), goal.id, 0, { kind: 'foto', base64: big }))).toBe('foto_grande');
    const stale = await repo.setGoalImage(newOperationKey(), goal.id, 3, { kind: 'sugestao', key: 'viagem' }).catch((e: unknown) => e);
    expect(isRepoError(stale) && [stale.code, stale.detail]).toEqual(['versao_desatualizada', 'versao_atual=0']);
  });

  it('excluir a meta apaga a imagem', async () => {
    const { repo, ctx, goal } = await setup();
    await repo.setGoalImage(newOperationKey(), goal.id, 0, { kind: 'foto', base64: PNG });
    await repo.deleteGoal(newOperationKey(), goal.id, goal.version);
    expect(await repo.listGoalImages(ctx)).toEqual([]);
    expect(await repo.getGoalPhoto(goal.id)).toBeNull();
  });
});
