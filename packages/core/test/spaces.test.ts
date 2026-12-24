/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BUDGET_TEXT,
  BUSINESS_TEXT,
  BUSINESS_WORDS,
  FAMILY_TEXT,
  FIRST_STEPS_TEXT,
  GUIDE_ENTRIES,
  SPACE_TEXT,
  BUDGET_CELEBRATION_TEXT,
  businessShortcutShown,
  formPillSwitches,
  formSpaceChoices,
  formSpaceCreatedSwitches,
  formSpaceFor,
  formSpaceParam,
  reconcileStep,
  spaceChoices,
  spaceSnapshot,
  tabsSelector,
} from '../src';

/** Termos que nenhum texto do app usa (o mesmo critério de copy.test.ts). */
const FORBIDDEN =
  /\b(recomendamos|recomendo|invista|aplique|tesouro|cdb|lci|lca|caixinha|cofrinho)\b|fundo de investimento|rentabilidade garantida|rendimento garantido|retorno garantido|enriquec|faz(er|endo)?\s+sentido|[–—]/i;
/** Julgamento e pressão: a folha só diz para quem é cada espaço. */
const PRESSURE = /\b(cuidado|aten[cç][aã]o|alerta|deveria|precisa|não perca|agora mesmo|urgente)\b/i;

const app = (rel: string): string => readFileSync(fileURLToPath(new URL(`../../../apps/app/src/${rel}`, import.meta.url)), 'utf8');
const repo = (rel: string): string => readFileSync(fileURLToPath(new URL(`../../../${rel}`, import.meta.url)), 'utf8');

describe('seletor de espaço sempre à vista (D-113b)', () => {
  it('só com o Pessoal: o Pessoal e, para criar, o Negócio e depois a Família', () => {
    expect(spaceChoices(false, null)).toEqual({ spaces: [{ kind: 'pessoal', label: 'Pessoal' }], creatable: ['negocio', 'familia'] });
  });

  it('com a Família e o negócio: os três, na ordem do seletor, e nada para criar', () => {
    expect(spaceChoices(true, { name: 'Sacolé da Maria' })).toEqual({
      spaces: [
        { kind: 'pessoal', label: 'Pessoal' },
        { kind: 'familia', label: 'Família' },
        { kind: 'negocio', label: 'Sacolé da Maria' },
      ],
      creatable: [],
    });
  });

  it('esconde o que a pessoa já tem: com o negócio, só a Família para criar; com a Família, só o Negócio', () => {
    expect(spaceChoices(false, { name: 'Conserto' }).creatable).toEqual(['familia']);
    expect(spaceChoices(true, null).creatable).toEqual(['negocio']);
  });

  it('enquanto a leitura não chegou, o espaço não aparece nem é oferecido para criar (o "+" não pisca)', () => {
    expect(spaceChoices(undefined, undefined)).toEqual({ spaces: [{ kind: 'pessoal', label: 'Pessoal' }], creatable: [] });
    expect(spaceChoices(undefined, null).creatable).toEqual(['negocio']);
    expect(spaceChoices(false, undefined).creatable).toEqual(['familia']);
  });

  it('o nome do negócio vazio vira "Negócio" no seletor', () => {
    expect(spaceChoices(false, { name: '  ' }).spaces[1]).toEqual({ kind: 'negocio', label: 'Negócio' });
  });

  it('o "+" diz o que dá para criar: "Criar um espaço: Negócio ou Família"', () => {
    expect(SPACE_TEXT.createA11y(['negocio', 'familia'])).toBe('Criar um espaço: Negócio ou Família');
    expect(SPACE_TEXT.createA11y(['negocio'])).toBe('Criar um espaço: Negócio');
    expect(SPACE_TEXT.createA11y(['familia'])).toBe('Criar um espaço: Família');
  });

  it('a folha: o Espaço Negócio com a frase de para quem é (a mesma do núcleo) e a Família com a dela', () => {
    expect(SPACE_TEXT.businessOption).toBe('Espaço Negócio');
    expect(SPACE_TEXT.businessHint).toBe('Para quem tem CNPJ ou trabalha por conta.');
    expect(BUSINESS_TEXT.accountHintNone).toContain('Para quem tem CNPJ ou trabalha por conta');
    expect(SPACE_TEXT.familyOption).toBe('Família');
    expect(SPACE_TEXT.familyHint).toBe(FAMILY_TEXT.spaceHint);
    expect(SPACE_TEXT.optionA11y('negocio')).toBe('Espaço Negócio. Para quem tem CNPJ ou trabalha por conta.');
    expect(SPACE_TEXT.choiceA11y({ kind: 'negocio', label: 'Sacolé da Maria' })).toBe('Negócio Sacolé da Maria');
    expect(SPACE_TEXT.choiceA11y({ kind: 'pessoal', label: 'Pessoal' })).toBe('Pessoal');
  });

  it('D-133, 30/11/2026: o seletor das abas aparece sempre; só com o Pessoal, compacto, com o "+"', () => {
    expect(tabsSelector(spaceChoices(false, null))).toEqual({ shown: true, compact: true, plus: true });
    // Enquanto as leituras não chegaram: o "Pessoal", sem o "+" (não pisca).
    expect(tabsSelector(spaceChoices(undefined, undefined))).toEqual({ shown: true, compact: true, plus: false });
    expect(tabsSelector(spaceChoices(false, { name: 'Sacolé da Maria' }))).toEqual({ shown: true, compact: false, plus: true });
    expect(tabsSelector(spaceChoices(true, { name: 'Sacolé da Maria' }))).toEqual({ shown: true, compact: false, plus: false });
  });

  it('"Onde salvar": só os espaços em que a pessoa anota, e o que dá para criar', () => {
    expect(formSpaceChoices(null, null)).toEqual({ spaces: [{ kind: 'pessoal', label: 'Pessoal' }], creatable: ['negocio', 'familia'] });
    expect(formSpaceChoices({ role: 'membro' }, { name: 'Sacolé da Maria', role: 'titular' })).toEqual({
      spaces: [
        { kind: 'pessoal', label: 'Pessoal' },
        { kind: 'familia', label: 'Família' },
        { kind: 'negocio', label: 'Sacolé da Maria' },
      ],
      creatable: [],
    });
    // Quem só vê a Família ou o negócio não anota ali: o espaço não aparece (e não é oferecido para criar, porque já existe).
    expect(formSpaceChoices({ role: 'leitor' }, { name: 'Oficina', role: 'leitor' })).toEqual({ spaces: [{ kind: 'pessoal', label: 'Pessoal' }], creatable: [] });
    expect(formSpaceChoices(undefined, undefined)).toEqual({ spaces: [{ kind: 'pessoal', label: 'Pessoal' }], creatable: [] });
  });

  it('a pílula do formulário troca com outro espaço ou com um para criar; em só ver e exportar, fica fixa', () => {
    expect(formPillSwitches(formSpaceChoices(null, null), true)).toBe(true);
    expect(formPillSwitches(formSpaceChoices({ role: 'titular' }, { name: 'X', role: 'titular' }), true)).toBe(true);
    expect(formPillSwitches(formSpaceChoices(undefined, undefined), true)).toBe(false);
    expect(formPillSwitches(formSpaceChoices({ role: 'leitor' }, { name: 'X', role: 'leitor' }), true)).toBe(false);
    expect(formPillSwitches(formSpaceChoices(null, null), false)).toBe(false);
  });

  it('D-133 (revisão): a pílula vale pelo acesso da conta, não pelo papel no espaço de agora (quem está numa Família só para ver ainda troca para o Pessoal ou o negócio)', () => {
    // A folha só traz os espaços em que a pessoa anota; com o negócio dela, há para onde ir mesmo que as telas estejam numa Família só para ver.
    expect(formPillSwitches(formSpaceChoices({ role: 'leitor' }, { name: 'Oficina', role: 'titular' }), true)).toBe(true);
    // Leitora da Família, sem negócio: o Pessoal e "criar o espaço Negócio".
    expect(formPillSwitches(formSpaceChoices({ role: 'leitor' }, null), true)).toBe(true);
  });

  it('D-133 (revisão): o formulário só fica num espaço em que a pessoa anota; um espaço que ela não tem ou em que só vê vira o Pessoal', () => {
    expect(formSpaceFor('pessoal', undefined, undefined)).toBe('pessoal');
    expect(formSpaceFor('negocio', null, { role: 'titular' })).toBe('negocio');
    expect(formSpaceFor('negocio', null, { role: 'membro' })).toBe('negocio');
    expect(formSpaceFor('familia', { role: 'membro' }, null)).toBe('familia');
    // ?espaco=negocio sem negócio (encerrado, ou nunca criado): o Pessoal.
    expect(formSpaceFor('negocio', null, null)).toBe('pessoal');
    expect(formSpaceFor('familia', null, null)).toBe('pessoal');
    // ?espaco=familia ou ?espaco=negocio de quem só vê (endereço mexido), e as telas numa Família só para ver com um atalho que abre o
    // formulário: o Pessoal, nunca um formulário preso num espaço em que o banco recusaria a gravação.
    expect(formSpaceFor('familia', { role: 'leitor' }, null)).toBe('pessoal');
    expect(formSpaceFor('negocio', null, { role: 'leitor' })).toBe('pessoal');
    // Enquanto a leitura não chegou: espera (null), sem cair no Pessoal antes da hora.
    expect(formSpaceFor('negocio', null, undefined)).toBeNull();
    expect(formSpaceFor('familia', undefined, { role: 'titular' })).toBeNull();
  });

  it('D-133 (revisão): o espaço criado pela folha "Onde salvar" só leva o formulário junto quando a pessoa anota nele', () => {
    expect(formSpaceCreatedSwitches('negocio', null, { role: 'titular' })).toBe(true);
    expect(formSpaceCreatedSwitches('familia', { role: 'titular' }, null)).toBe(true);
    // Pela tela da Família, a pessoa aceitou um convite para só ver: o formulário fica onde estava.
    expect(formSpaceCreatedSwitches('familia', { role: 'leitor' }, null)).toBe(false);
    expect(formSpaceCreatedSwitches('negocio', null, undefined)).toBe(false);
  });

  it('D-133 (revisão): o espaço vai no conteúdo de uma tentativa; o mesmo preenchimento em outro espaço é outra anotação', () => {
    const input = { description: 'Embalagens', amountCents: 3550, occurredOn: '2026-10-05', category: null };
    expect(spaceSnapshot('ctx-pessoal', input, 0)).toBe(JSON.stringify(['ctx-pessoal', input, 0]));
    expect(spaceSnapshot('ctx-pessoal', input, 0)).not.toBe(spaceSnapshot('ctx-negocio', input, 0));
  });

  it('D-133 (revisão): uma tentativa incerta achada gravada em outro espaço que o do formulário pergunta, e nunca vira edição nem "salvo"', () => {
    const snap = spaceSnapshot('ctx-pessoal', { d: 'Luz' }, 0);
    const now = spaceSnapshot('ctx-negocio', { d: 'Luz' }, 0);
    // Mesma visita, mesmo espaço: o mesmo conteúdo está salvo; outro conteúdo vira edição do mesmo item (comportamento de sempre).
    expect(reconcileStep({ snapshot: snap }, snap, 'ctx-pessoal', 'ctx-pessoal')).toBe('done');
    expect(reconcileStep({ snapshot: snap }, spaceSnapshot('ctx-pessoal', { d: 'Água' }, 0), 'ctx-pessoal', 'ctx-pessoal')).toBe('update');
    // Salvo no Pessoal (a conexão caiu), a pílula passou o formulário para o negócio e a pessoa salvou de novo: pergunta ("já tinha sido
    // salvo"), sem editar a conta do Pessoal com a conta do negócio nem dar o do Pessoal como salvo no negócio.
    expect(reconcileStep({ snapshot: snap }, now, 'ctx-pessoal', 'ctx-negocio')).toBe('ask');
    expect(reconcileStep({ snapshot: snap }, snap, 'ctx-pessoal', 'ctx-negocio')).toBe('ask');
    // Visita anterior: pergunta, como sempre.
    expect(reconcileStep({ snapshot: snap, carried: true }, snap, 'ctx-pessoal', 'ctx-pessoal')).toBe('ask');
  });

  it('o espaço pedido pelo endereço do formulário (?espaco=) só vale com um dos três', () => {
    expect(formSpaceParam('negocio')).toBe('negocio');
    expect(formSpaceParam('familia')).toBe('familia');
    expect(formSpaceParam('pessoal')).toBe('pessoal');
    for (const v of [undefined, '', 'Negócio', 'empresa', ['negocio'], 1]) expect(formSpaceParam(v)).toBeNull();
  });

  it('"Anotar no negócio": só com o negócio em que a pessoa anota, fora dele e fora de só ver e exportar', () => {
    expect(businessShortcutShown({ role: 'titular' }, 'pessoal', true)).toBe(true);
    expect(businessShortcutShown({ role: 'membro' }, 'familia', true)).toBe(true);
    expect(businessShortcutShown({ role: 'titular' }, 'negocio', true)).toBe(false);
    expect(businessShortcutShown({ role: 'leitor' }, 'pessoal', true)).toBe(false);
    expect(businessShortcutShown({ role: 'titular' }, 'pessoal', false)).toBe(false);
    expect(businessShortcutShown(null, 'pessoal', true)).toBe(false);
    expect(businessShortcutShown(undefined, 'pessoal', true)).toBe(false);
  });

  it('os textos da D-133, 30/11/2026', () => {
    expect(SPACE_TEXT.saveTitle).toBe('Onde salvar');
    expect(SPACE_TEXT.saveIntro).toBe('O que você já preencheu continua no formulário.');
    expect(SPACE_TEXT.saveGroup).toBe('Salvar em');
    expect(SPACE_TEXT.formPillHint).toBe('Abre a escolha de onde salvar');
    expect(SPACE_TEXT.businessShortcut).toBe('Anotar no negócio');
    expect(SPACE_TEXT.businessShortcutHint('Sacolé da Maria')).toBe('Abre Anotar saída em Sacolé da Maria');
    expect(SPACE_TEXT.businessShortcutHint('  ')).toBe('Abre Anotar saída em Negócio');
    expect(SPACE_TEXT.opening('Sacolé da Maria')).toBe('Abrindo Sacolé da Maria…');
    expect(SPACE_TEXT.opening('Família')).toBe('Abrindo Família…');
    expect(SPACE_TEXT.formLoadFailed).toBe('Não foi possível abrir o formulário agora. Tente de novo.');
    expect(SPACE_TEXT.createdHere('negocio', 'Pintura do Léo')).toBe('Espaço Negócio criado. Este formulário agora salva em Pintura do Léo.');
    expect(SPACE_TEXT.createdHere('negocio', ' ')).toBe('Espaço Negócio criado. Este formulário agora salva em Negócio.');
    expect(SPACE_TEXT.createdHere('familia', '')).toBe('Família criada. Este formulário agora salva na Família.');
    // Dois cartões com o mesmo nome no Resumo dos primeiros dias do mês: o da comemoração fala do mês que fechou.
    expect(BUDGET_CELEBRATION_TEXT.eyebrow).toBe('Orçamento do mês passado');
    expect(BUDGET_CELEBRATION_TEXT.eyebrow).not.toBe(BUDGET_TEXT.summary.title);
    expect(BUSINESS_WORDS.switchToIn).toBe('É uma entrada? Anotar entrada');
    expect(BUSINESS_WORDS.switchToOut).toBe('É uma saída? Anotar saída');
    expect(BUDGET_TEXT.summary).toEqual({
      title: 'Orçamento do mês',
      none: 'Nenhum orçamento definido neste mês.',
      noneHint: 'Com um orçamento por categoria, este cartão mostra quanto já foi usado.',
      create: 'Criar orçamento',
      see: 'Ver o orçamento',
    });
    const all = [
      SPACE_TEXT.saveTitle,
      SPACE_TEXT.saveIntro,
      SPACE_TEXT.saveGroup,
      SPACE_TEXT.formPillHint,
      SPACE_TEXT.saveFailed,
      SPACE_TEXT.businessShortcut,
      SPACE_TEXT.businessShortcutHint('Sacolé da Maria'),
      SPACE_TEXT.opening('Sacolé da Maria'),
      SPACE_TEXT.formLoadFailed,
      SPACE_TEXT.createdHere('negocio', 'Sacolé da Maria'),
      SPACE_TEXT.createdHere('familia', ''),
      BUDGET_CELEBRATION_TEXT.eyebrow,
      BUSINESS_WORDS.switchToIn,
      BUSINESS_WORDS.switchToOut,
      ...Object.values(BUDGET_TEXT.summary),
    ];
    for (const t of all) {
      expect(t, t).not.toMatch(FORBIDDEN);
      expect(t, t).not.toMatch(PRESSURE);
      expect(t, t).not.toMatch(/\bplus\b/i);
      expect(t, t).not.toMatch(/(?<![\p{L}])(a|da|na|à|pela)\s+Clarevo(?![\p{L}])/u);
    }
  });

  it('os textos novos seguem as regras de escrita: sem travessão, sem a expressão proibida, sem pressão nem julgamento', () => {
    const texts = [
      SPACE_TEXT.createA11y(['negocio', 'familia']),
      SPACE_TEXT.createTitle,
      SPACE_TEXT.createIntro,
      SPACE_TEXT.switchTitle,
      SPACE_TEXT.switchGroup,
      SPACE_TEXT.businessHint,
      SPACE_TEXT.familyHint,
      SPACE_TEXT.pillHint,
      SPACE_TEXT.close,
      BUSINESS_TEXT.firstStepsTip,
      BUSINESS_TEXT.overviewTitle,
      BUSINESS_TEXT.accountOpen,
    ];
    for (const t of texts) {
      expect(t, t).not.toMatch(FORBIDDEN);
      expect(t, t).not.toMatch(PRESSURE);
    }
  });
});

describe('"Seu negócio" (D-113b: o novo nome da visão do negócio)', () => {
  it('o título da tela, o card do Resumo do negócio e o botão de Conta', () => {
    expect(BUSINESS_TEXT.overviewTitle).toBe('Seu negócio');
    expect(BUSINESS_TEXT.overviewLink).toBe('Seu negócio');
    expect(BUSINESS_TEXT.accountOpen).toBe('Ver seu negócio');
    expect(BUSINESS_TEXT.withdrawalBusinessNote).toContain('"Seu negócio"');
  });

  it('o guia (e a Ajuda do site, que lê o guia) usa o nome novo, e nenhum texto do núcleo usa o antigo', () => {
    const entry = GUIDE_ENTRIES.find((e) => e.id === 'negocio')!;
    expect(entry.screenName).toBe('Seu negócio');
    expect(entry.steps.some((s) => s.includes('"Seu negócio"'))).toBe(true);
    const old = /como est[aá] o neg[oó]cio/i;
    for (const e of GUIDE_ENTRIES) for (const t of [e.title, e.purpose, e.screenName, ...e.steps]) expect(t, e.id).not.toMatch(old);
    for (const v of Object.values(BUSINESS_TEXT)) if (typeof v === 'string') expect(v).not.toMatch(old);
    for (const file of ['packages/core/src/business.ts', 'packages/core/src/guide/catalog.ts', 'apps/app/src/app/negocio/index.tsx', 'apps/app/src/components/business-parts.tsx', 'apps/app/src/app/conta.tsx']) {
      expect(repo(file), file).not.toMatch(old);
    }
  });

  it('o guia do espaço Negócio e da Família ensina o "+" do seletor e a pílula das telas de consulta', () => {
    const negocio = GUIDE_ENTRIES.find((e) => e.id === 'negocio')!;
    expect(negocio.steps[0]).toContain(`"${SPACE_TEXT.businessOption}"`);
    expect(negocio.steps.join(' ')).toContain('pílula do espaço');
    const familia = GUIDE_ENTRIES.find((e) => e.id === 'familia')!;
    expect(familia.steps.join(' ')).toContain('seletor de espaço');
  });
});

describe('no app (lido como código-fonte)', () => {
  const header = app('components/header.tsx');
  const sheet = app('components/space-sheet.tsx');

  it('o seletor das abas aparece sempre, também só com o Pessoal (D-133, 30/11/2026; de 25/11 a 30/11, D-125, sinal 22, só com mais de um), e o "+" fica fora da lista de abas', () => {
    const fn = header.slice(header.indexOf('export function ContextSwitch()'), header.indexOf('function ContextSwitchTrack'));
    expect(fn).not.toContain('spaces.length < 2');
    expect(fn).toContain('const layout = tabsSelector(choices);');
    expect(fn).toContain('single={layout.compact}');
    expect(fn).toContain('SPACE_TEXT.createA11y(choices.creatable)');
    const track = header.slice(header.indexOf('function ContextSwitchTrack'));
    expect(track).toContain('accessibilityRole="tablist"');
    expect(track).toContain('<SpaceSheet mode="criar"');
    // A animação de 200 ms e "reduzir movimento" continuam (revisão de 23/11/2026: a pílula branca acompanha a posição e a largura medidas
    // da opção escolhida, porque cada opção tem a largura do nome).
    expect(track).toContain('if (reduced || !placed) {');
    expect(track).toContain('x.value = withTiming(spotX, { duration: motion.context });');
    expect(track).toContain('w.value = withTiming(spotW, { duration: motion.context });');
    // O nome longo do negócio é cortado com reticências.
    expect(track).toContain('numberOfLines={1}');
  });

  it('a pílula das consultas só vira botão com `switchable` e nunca com `fixed`; a dos formulários, com `choose`; o nome acessível continua "Espaço: ..."', () => {
    const pill = header.slice(header.indexOf('export function ContextPill('), header.indexOf('export function ContextSwitch()'));
    // Nas consultas, só com mais de um espaço a pílula troca (D-125, sinal 22, mantido em 27/11/2026); só com o Pessoal, ela só diz o espaço.
    // No formulário de um registro novo (`choose`, 27/11/2026), troca também para criar o Negócio ou a Família.
    expect(pill).toContain('const canSwitch = choose ? formPillSwitches(formChoices, choose.canWrite) : Boolean(switchable) && !fixed && choices.spaces.length > 1;');
    expect(pill).toContain('accessibilityLabel={`Espaço: ${text}`}');
    expect(pill).toContain('accessibilityHint={choose ? SPACE_TEXT.formPillHint : SPACE_TEXT.pillHint}');
    expect(pill).toContain('<SpaceSheet mode="trocar"');
    // D-133 (revisão): com a troca em andamento, "Abrindo ..." e a folha marca o espaço pedido; salvando ou com tentativa incerta, travada.
    expect(pill).toContain('<SpaceSheet mode="salvar" current={choose.pending?.kind ?? choose.current}');
    expect(pill).toContain('const label = choose?.pending ? SPACE_TEXT.opening(choose.pending.name)');
    expect(pill).toContain('disabled={locked}');
    // O foco volta para a pílula também no celular (leitor de tela).
    expect(pill).toContain("AccessibilityInfo.sendAccessibilityEvent(target.current, 'focus')");
    // O alvo de toque de 44 px e o foco de volta na pílula ao fechar a folha.
    expect(header).toContain("pillTarget: { minHeight: 44,");
    expect(pill).toContain('target.current');
  });

  it('as telas de consulta que leem o espaço têm a pílula que troca; formulários e detalhes não', () => {
    for (const f of [
      'app/analises.tsx',
      'app/calendario.tsx',
      'app/evolucao.tsx',
      'app/a-pagar/index.tsx',
      'app/a-pagar/vencidas.tsx',
      'app/cartoes/index.tsx',
      'app/orcamento/index.tsx',
      'app/movimentacoes/buscar.tsx',
      'app/gastos-fixos/index.tsx',
      'app/gastos-fixos/assinaturas.tsx',
      'app/composicao.tsx',
      'app/seu-mes.tsx',
      'components/accounts-line.tsx',
    ]) expect(app(f), f).toMatch(/<ContextPill label="Pessoal" switchable \/>/);
    for (const f of ['components/record-form.tsx', 'components/series-form.tsx', 'components/commitment-form.tsx', 'app/registro/[id]/index.tsx', 'app/a-pagar/[id]/index.tsx', 'app/cartoes/[id]/index.tsx', 'app/negocio/index.tsx', 'app/(tabs)/investimentos.tsx']) {
      expect(app(f), f).not.toContain('switchable');
    }
  });

  it('D-133, 30/11/2026: os formulários de registro novo trocam o espaço pela pílula; editar um registro que já existe, não', () => {
    // Anotar gasto e Registrar recebimento, Anotar conta a pagar e os gastos fixos: o espaço do formulário vem de useFormSpace.
    for (const f of ['app/registro/novo.tsx', 'app/a-pagar/nova.tsx', 'app/gastos-fixos/novo.tsx']) {
      expect(app(f), f).toContain('useFormSpace(');
      expect(app(f), f).toContain('spaceControl={control}');
    }
    const record = app('components/record-form.tsx');
    // Só num registro novo e fora do modo "Dia" (a revisão dos últimos meses é do Pessoal).
    expect(record).toContain("const pillControl = mode.type === 'novo' && dayMonth === null ? spaceControl : undefined;");
    expect(record).toContain('<ContextPill label={`Salvando em ${contextName}`} fixed choose={pillControl} locked={pillLocked} />');
    expect(app('components/commitment-form.tsx')).toContain("const pillControl = mode.type === 'nova' ? spaceControl : undefined;");
    expect(app('components/series-form.tsx')).toContain('fixed choose={spaceControl}');
    // As telas de editar passam o espaço do item, sem a troca.
    for (const f of ['app/registro/[id]/editar.tsx', 'app/a-pagar/[id]/editar.tsx']) {
      expect(app(f), f).not.toContain('spaceControl');
      expect(app(f), f).toContain('useWorkFor(');
    }
    // Trocar mantém o que foi digitado: o formulário não desmonta (o espaço anterior fica até o novo carregar) e só ajusta o que é do espaço.
    const hook = app('state/form-space.ts');
    expect(hook).toContain('const space = ready ?? shown;');
    // D-133 (revisão): só num espaço em que a pessoa anota; a pílula vale pelo acesso da conta; "Abrindo ..." enquanto carrega; erro com
    // "Tentar de novo" no primeiro carregamento; o espaço criado só leva o formulário se a pessoa anota nele.
    expect(hook).toContain('const resolved = formSpaceFor(wanted, famState, bizState);');
    expect(hook).toContain('canWrite: accessCanWrite,');
    expect(hook).toContain('const pending = space && kind !== space.contextKind ? { kind, name: nameOf(kind) } : null;');
    expect(hook).toContain('if (!formSpaceCreatedSwitches(waiting, famState, bizState)) return;');
    expect(hook).toContain('const loadFailed = !space && (otherFailed || (target.isError && !target.isFetching));');
    for (const f of ['app/registro/novo.tsx', 'app/a-pagar/nova.tsx', 'app/gastos-fixos/novo.tsx']) {
      expect(app(f), f).toContain('<FormSpaceWaiting');
      expect(app(f), f).not.toContain('<LoadingState />');
    }
    // D-133 (revisão): o espaço vai no conteúdo das tentativas; salvando ou com tentativa incerta, a pílula não troca; "Salvar" espera a troca.
    for (const f of ['components/record-form.tsx', 'components/commitment-form.tsx', 'components/series-form.tsx']) {
      const src = app(f);
      expect(src, f).toContain('spaceSnapshot(contextId, ');
      expect(src, f).toContain('reconcileStep(');
      expect(src, f).toMatch(/locked=\{(pillLocked|busy \|\| keys\.hasPending\(\))\}/);
      expect(src, f).toMatch(/disabled=\{Boolean\((pillControl|spaceControl)\?\.pending\)\}/);
      expect(src, f).toContain('<FormSpaceBanners control={');
    }
    expect(record).toContain('const pillLocked = busy || relevantAttempts(attempts).length > 0 || cardKeys.hasPending();');
    // As leituras que terminam depois de uma troca usam as categorias e as contas do espaço de agora.
    expect(record).toContain('spaceNow.current = { categories: categoryList, accounts: personal.accounts };');
    expect(record).toContain('accountForPaymentForms(spaceNow.current.accounts, d.payments)');
    expect(record.match(/spaceNow\.current\.categories\.includes\(sug\.category\)/g)?.length).toBe(2);
    expect(record).toContain("category: d.category !== null && categoryList.includes(d.category) ? d.category : null,");
    expect(record).toContain('const accountId = chooseAccountId(personal.accounts, lastAccount);');
    // Os outros formulários abertos daqui (troca de tipo, conta a pagar, parcelamento) seguem no mesmo espaço.
    expect(record).toContain('const spaceParam = { espaco: personal.contextKind };');
    // Criar o negócio pela folha volta ao formulário.
    expect(sheet).toContain("router.push(fromForm ? { pathname: '/negocio/novo', params: { origem: 'formulario' } } : '/negocio/novo')");
    // Criado pelo formulário, volta para ele sem mudar o espaço das telas e sem o aviso em outra tela (o aviso fica no formulário).
    const novo = app('app/negocio/novo.tsx');
    const fromFormBranch = novo.slice(novo.indexOf('if (fromForm && router.canGoBack()) {'), novo.indexOf('flash.set(T.created);'));
    expect(fromFormBranch).toContain('guard.leave(() => router.back());');
    expect(fromFormBranch).not.toContain('setSpace(');
    // Os passos seguintes de um item continuam no espaço dele.
    expect(app('app/a-pagar/[id]/index.tsx')).toContain("router.replace({ pathname: '/a-pagar/nova', params: personal ? { espaco: personal.contextKind } : {} })");
    expect(app('app/a-pagar/[id]/index.tsx').match(/\.\.\.inSpace,/g)?.length).toBe(3);
    expect(app('app/registro/[id]/index.tsx')).toContain('openAsSeries(r, today, recordSpace)');
    expect(app('components/series-end-form.tsx')).toContain('espaco: personal.contextKind,');
  });

  it('D-133, 30/11/2026: "Anotar no negócio" logo depois de "Anotar gasto" no Resumo do celular e na barra lateral do computador', () => {
    const resumo = app('app/(tabs)/index.tsx');
    const add = resumo.indexOf('<Button label={words.add} icon={Plus}');
    const shortcut = resumo.indexOf('label={SPACE_TEXT.businessShortcut}');
    expect(add).toBeGreaterThan(0);
    expect(shortcut).toBeGreaterThan(add);
    expect(shortcut).toBeLessThan(resumo.indexOf('<FlashBanner message={notice} />'));
    expect(resumo).toContain("onPress={() => router.push({ pathname: '/registro/novo', params: { tipo: 'despesa', espaco: 'negocio' } })}");
    const nav = app('components/desktop-nav.tsx');
    expect(nav.indexOf('label={SPACE_TEXT.businessShortcut}')).toBeGreaterThan(nav.indexOf("'Anotar gasto'"));
    expect(nav).toContain("params: { tipo: 'despesa', espaco: 'negocio' }");
  });

  it('a folha leva o Negócio a /negocio/novo e a Família à tela Família; trocar de espaço usa o mesmo estado das abas, e "Onde salvar" troca só o formulário', () => {
    expect(sheet).toContain("if (kind === 'negocio') router.push(");
    expect(sheet).toContain("else router.push('/familia');");
    expect(sheet).toContain('else if (kind !== active) view.setSpace(kind);');
    // "Onde salvar" sempre avisa o formulário (o espaço de agora cancela uma troca em andamento).
    expect(sheet).toContain('if (saving) onChoose?.(kind);');
    expect(sheet).toContain('accessibilityRole="radiogroup"');
    expect(sheet).toContain('accessibilityLabel={saving ? SPACE_TEXT.saveGroup : SPACE_TEXT.switchGroup}');
  });

  it('Conta: o Espaço Negócio e a Família logo depois da assinatura, na seção "Plano e espaços", antes do benefício e de "Este aparelho"', () => {
    const conta = app('app/conta.tsx');
    const access = conta.indexOf('<AccessLine />');
    const business = conta.indexOf('BUSINESS_TEXT.accountTitle');
    const family = conta.indexOf('FAMILY_TEXT.accountTitle');
    expect(conta.indexOf('<SectionTitle>{ACCOUNT_SECTIONS.plan}</SectionTitle>')).toBeLessThan(access);
    expect(access).toBeGreaterThan(conta.indexOf('<LevelLine />'));
    expect(business).toBeGreaterThan(access);
    expect(family).toBeGreaterThan(business);
    expect(family).toBeLessThan(conta.indexOf('<BenefitLine '));
    expect(conta.indexOf('<BenefitLine ')).toBeLessThan(conta.indexOf('<SectionTitle>{ACCOUNT_SECTIONS.device}</SectionTitle>'));
    // Sem widget no navegador (auditoria de 18/11/2026).
    // O widget só no app do celular; na versão web, no lugar dele, "Pôr o Clarevo na tela inicial" (D-136).
    expect(conta).toContain("{Platform.OS === 'web' ? <HomeScreenLine /> : <WidgetLine ");
    // Lembretes só no app de celular: na versão web, a linha não aparece (D-141).
    expect(conta).toContain('{DEVICE_FEATURES ? <RemindersLine ');
  });

  it('Primeiros passos: "Tem um negócio?" só para quem não tem negócio, sem contar como passo', () => {
    const pp = app('components/primeiros-passos.tsx');
    expect(BUSINESS_TEXT.firstStepsTip).toBe('Tem um negócio? Crie o espaço Negócio');
    expect(pp).toContain('const noBusiness = business.isSuccess && business.data === null;');
    expect(pp).toContain("router.push('/negocio/novo')");
    // Os quatro passos continuam quatro; os dois jeitos rápidos (importar e o Telegram) vêm antes deles, sem contar como passo.
    expect(FIRST_STEPS_TEXT.intro).toBe('Quatro passos para o Clarevo mostrar o seu mês de verdade.');
    expect(pp).toContain('{FIRST_STEPS_TEXT.intro}');
    expect(pp).toContain("router.push('/importar')");
    expect(pp).toContain("router.push('/conta/telegram')");
  });
});
