import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  LEGAL_ACCEPT_TEXT,
  LEGAL_LATEST_VERSION,
  LEGAL_NEXT,
  LEGAL_NOTICE_DAYS,
  LEGAL_NOTICE_LINKS,
  LEGAL_V2_EFFECTIVE_ON,
  LEGAL_V2_NOTICE_ON,
  LEGAL_V2_SUMMARY,
  MemoryRepository,
  RepoError,
  acceptLegalInOrder,
  addDays,
  legalAcceptVersions,
  legalAcceptanceNeeded,
  legalChangeNotice,
  legalGateMode,
  legalGateNeeded,
  legalGateVersion,
  legalNextVersion,
  legalPhase,
  legalRequiredVersion,
  legalSignupVersion,
  parseLegalAcceptance,
  type LegalAcceptAttempt,
  type LegalAcceptance,
} from '../src';
import { WITHDRAWAL_DAYS } from '../src/assinatura-web/desistencia';

const MIGRATIONS = join(__dirname, '..', '..', '..', 'supabase', 'migrations');
const APP_SRC = join(__dirname, '..', '..', '..', 'apps', 'app', 'src');
const migracoes = readdirSync(MIGRATIONS)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => ({ f, sql: readFileSync(join(MIGRATIONS, f), 'utf8') }));
/** O SQL sem as linhas de comentário. */
const semComentario = (sql: string) => sql.split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n');

/**
 * As datas da Versão 2 marcadas no código (`LEGAL_V2_NOTICE_ON` e `LEGAL_V2_EFFECTIVE_ON`). **No dia do lançamento, só esta linha muda
 * neste teste**: `{ aviso: 'AAAA-MM-DD', vigencia: 'AAAA-MM-DD' }`, com as mesmas datas da constante (e a vigência também na 0057).
 */
const DATAS_MARCADAS: { aviso: string | null; vigencia: string | null } = { aviso: null, vigencia: null };

/** Um calendário de exemplo, como o do dia do lançamento: o aviso em 05/12/2026 e a vigência 41 dias depois. */
const AVISO = '2026-12-05';
const VIGENCIA = '2027-01-15';
const next = legalNextVersion(AVISO, VIGENCIA)!;
const aceitou = (version: number | null, current = 1): LegalAcceptance => ({
  current,
  version,
  acceptedAt: version === null ? null : '2026-11-01T00:00:00Z',
});

describe('aceite dos termos e da política (A1)', () => {
  it('o banco aceita de 1 até a mais nova, a mesma do app (a 2, migração 0055); a vigente para quem já tem conta não é mais uma constante', () => {
    const maximo = migracoes.flatMap(({ sql }) =>
      [...sql.matchAll(/create (?:or replace )?function public\.clarevo_legal_max_version\(\)[\s\S]*?\$\$\s*select (\d+);\s*\$\$/g)].map((m) => Number(m[1])),
    );
    expect(maximo.length).toBeGreaterThan(0);
    expect(maximo.at(-1)).toBe(LEGAL_LATEST_VERSION);
    expect(LEGAL_LATEST_VERSION).toBe(2);
    // A última definição de clarevo_legal_version() lê legal_settings (1 até a 0057), em vez de devolver um número fixo.
    const vigente = migracoes.flatMap(({ sql }) => [...sql.matchAll(/create (?:or replace )?function public\.clarevo_legal_version\(\)[\s\S]*?\$\$([\s\S]*?)\$\$/g)].map((m) => m[1]!));
    expect(vigente.at(-1)).toContain('from public.legal_settings');
    expect(vigente.at(-1)).not.toMatch(/^\s*select \d+;\s*$/);
    // A versão nova nunca passa da que o banco aceita.
    expect(next.version).toBeLessThanOrEqual(LEGAL_LATEST_VERSION);
  });

  it('a migração 0057 sobe a vigente para a versão nova no dia de LEGAL_V2_EFFECTIVE_ON, e só ela (a data é a mesma da constante)', () => {
    const chamadas = migracoes.flatMap(({ f, sql }) =>
      [...semComentario(sql).matchAll(/clarevo_staff_set_legal_version\((\d+), (null|date '(\d{4}-\d{2}-\d{2})')\)/g)].map((m) => ({
        f,
        versao: Number(m[1]),
        data: m[3] ?? null,
      })),
    );
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]!.f).toBe('20261204000006_versao_2_vigente.sql');
    expect(chamadas[0]!.versao).toBe(2);
    // No dia do lançamento, a data entra na migração e na constante, as duas juntas.
    expect(chamadas[0]!.data).toBe(LEGAL_V2_EFFECTIVE_ON);
    // Nenhuma outra migração muda a vigente.
    const mudam = migracoes.filter(({ sql }) => /update public\.legal_settings|insert into public\.legal_settings \(id, current_version/.test(semComentario(sql)));
    expect(mudam.map(({ f }) => f)).toEqual(['20261204000004_aceite_versao_2.sql']);
  });

  it('as duas datas da Versão 2 (A10, D-138): as duas marcadas ou nenhuma, e a vigência pelo menos 30 dias depois do aviso', () => {
    const aviso = LEGAL_V2_NOTICE_ON as string | null;
    const vigencia = LEGAL_V2_EFFECTIVE_ON as string | null;
    // As datas presas aqui (hoje, antes do lançamento, nenhuma: nada muda para ninguém); no dia, só DATAS_MARCADAS muda.
    expect(aviso).toBe(DATAS_MARCADAS.aviso);
    expect(vigencia).toBe(DATAS_MARCADAS.vigencia);
    expect(LEGAL_NEXT === null).toBe(aviso === null);
    expect(aviso === null).toBe(vigencia === null);
    if (aviso !== null && vigencia !== null) {
      for (const d of [aviso, vigencia]) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(vigencia >= addDays(aviso, LEGAL_NOTICE_DAYS)).toBe(true);
      expect(LEGAL_NEXT).toEqual({ version: 2, noticeOn: aviso, effectiveOn: vigencia, summary: LEGAL_V2_SUMMARY });
    }
    expect(LEGAL_NOTICE_DAYS).toBe(30);
    // Com uma só marcada, nada muda (as duas nulas).
    expect(legalNextVersion(AVISO, null)).toBeNull();
    expect(legalNextVersion(null, VIGENCIA)).toBeNull();
    expect(next).toEqual({ version: 2, noticeOn: AVISO, effectiveOn: VIGENCIA, summary: LEGAL_V2_SUMMARY });
  });

  it('antes do aviso (ou sem datas): o cadastro manda a 1, ninguém vê aviso nem aceite novo', () => {
    for (const [n, dia] of [[null, '2027-03-01'], [next, '2026-12-04']] as const) {
      expect(legalPhase(n, dia)).toBe('antes');
      expect(legalSignupVersion(n, dia, true)).toBe(1);
      expect(legalRequiredVersion(n, dia)).toBe(1);
      expect(legalChangeNotice(n, dia, 1)).toBeNull();
      expect(legalGateMode(aceitou(1), legalGateVersion(aceitou(1), n, dia), true)).toBeNull();
    }
  });

  it('fase do aviso: o cadastro manda a 2 (com o site), quem tem a 1 vê "os termos mudam em <data>" sem travar nada; quem tem a 2, nada', () => {
    for (const dia of [AVISO, '2026-12-20', '2027-01-14']) {
      expect(legalPhase(next, dia)).toBe('aviso');
      expect(legalSignupVersion(next, dia, true)).toBe(2);
      // Sem o endereço do site no app, o cadastro continua com a 1 (não haveria link para os textos novos).
      expect(legalSignupVersion(next, dia, false)).toBe(1);
      expect(legalRequiredVersion(next, dia)).toBe(1);
      expect(legalChangeNotice(next, dia, 1)).toBe(
        'Os termos de uso e a política de privacidade mudam em 15/01/2027. Assinatura na web por cartão ou Pix, desistência em 7 dias pelo app, registro de acesso por 6 meses e novos prazos de resposta.',
      );
      // Quem se cadastrou com a 2, ou sem o aceite lido: nenhum aviso.
      expect(legalChangeNotice(next, dia, 2)).toBeNull();
      expect(legalChangeNotice(next, dia, null)).toBeNull();
      // Nada trava: quem tem a 1 continua sem o aceite, mesmo se o banco já disser 2.
      for (const current of [1, 2]) expect(legalGateMode(aceitou(1, current), legalGateVersion(aceitou(1, current), next, dia), true)).toBeNull();
      // Quem nunca aceitou (contas de antes da 0024): o primeiro aceite, da mesma versão do cadastro do dia (a 2, a dos links), e a
      // vigente (1) só se o banco recusar a 2; sem o endereço do site, a 1.
      expect(legalGateMode(aceitou(null), legalGateVersion(aceitou(null), next, dia), true)).toBe('primeiro');
      expect(legalAcceptVersions(aceitou(null), next, dia, true)).toEqual([2, 1]);
      expect(legalAcceptVersions(aceitou(null), next, dia, false)).toEqual([1]);
      // Quem tem a 1 não aceita nada (nada aparece); a pedida continua a 1.
      expect(legalAcceptVersions(aceitou(1), next, dia, true)).toEqual([1]);
    }
  });

  it('fase da vigência: quem tem a 1 aceita a 2 só quando o banco também diz 2 (a 0057), e só com o endereço do site', () => {
    for (const dia of [VIGENCIA, '2027-06-01']) {
      expect(legalPhase(next, dia)).toBe('vigente');
      expect(legalSignupVersion(next, dia, true)).toBe(2);
      expect(legalRequiredVersion(next, dia)).toBe(2);
      expect(legalChangeNotice(next, dia, 1)).toBeNull();
      // A 0057 ainda não aplicada: a menor das duas é a 1, e nada aparece.
      expect(legalGateVersion(aceitou(1, 1), next, dia)).toBe(1);
      expect(legalGateMode(aceitou(1, 1), legalGateVersion(aceitou(1, 1), next, dia), true)).toBeNull();
      // Com a 0057: o aceite da Versão 2, por cima do app.
      expect(legalGateVersion(aceitou(1, 2), next, dia)).toBe(2);
      expect(legalGateMode(aceitou(1, 2), 2, true)).toBe('atualizado');
      expect(legalGateMode(aceitou(2, 2), 2, true)).toBeNull();
      // Sem o endereço do site, a versão nova espera; o primeiro aceite continua.
      expect(legalGateMode(aceitou(1, 2), 2, false)).toBeNull();
      expect(legalGateMode(aceitou(null, 2), 2, false)).toBe('primeiro');
      // Quem nunca aceitou: a 2, com ou sem a 0057.
      expect(legalAcceptVersions(aceitou(null, 1), next, dia, true)).toEqual([2, 1]);
      expect(legalAcceptVersions(aceitou(null, 2), next, dia, true)).toEqual([2]);
      expect(legalAcceptVersions(aceitou(1, 2), next, dia, true)).toEqual([2]);
    }
  });

  it('segura em qualquer ordem: com qualquer combinação do banco (antes da 0055, com ela, com a 0057) e do app (velho ou novo, qualquer fase), ninguém trava', () => {
    // O banco: a mais nova que aceita (no cadastro e no app) e a vigente. Sem a 0055, as duas são 1 (0024); a 0057 sem a 0055 falha.
    const bancos = [
      { nome: 'antes da 0055', max: 1, current: 1 },
      { nome: 'com a 0055', max: 2, current: 1 },
      { nome: 'com a 0057', max: 2, current: 2 },
    ];
    // O app velho (o publicado antes deste ramo) pede e aceita `current`; o novo, legalGateVersion.
    const apps = [
      { nome: 'velho', cadastro: () => 1, pede: (a: LegalAcceptance) => a.current, tenta: (a: LegalAcceptance) => [a.current] },
      ...(['2026-12-04', AVISO, VIGENCIA] as const).map((dia) => ({
        nome: `novo em ${dia}`,
        cadastro: () => legalSignupVersion(next, dia, true),
        pede: (a: LegalAcceptance) => legalGateVersion(a, next, dia),
        tenta: (a: LegalAcceptance) => legalAcceptVersions(a, next, dia, true),
      })),
    ];
    let casos = 0;
    for (const b of bancos) {
      for (const app of apps) {
        // Uma conta antiga (sem aceite, com a 1 ou com a 2) ou uma nova: o banco grava o aceite do cadastro só se conhece a versão
        // (senão, nada, sem erro).
        const cadastro = app.cadastro();
        const versoes = [null, 1, 2, cadastro <= b.max ? cadastro : null].filter((v) => v === null || v <= b.max);
        for (const version of versoes) {
          const a = aceitou(version, b.current);
          const pedida = app.pede(a);
          const caso = `${b.nome}, app ${app.nome}, aceite ${String(version)}`;
          // O aceite pedido é sempre um que o banco aceita, e "Aceitar e continuar" termina numa versão que ele aceita (a primeira que
          // ele não recusa; a última da lista é sempre a pedida).
          if (legalAcceptanceNeeded(a, pedida)) {
            expect(pedida, caso).toBeLessThanOrEqual(b.max);
            const tenta = app.tenta(a);
            expect(tenta.at(-1), caso).toBe(pedida);
            expect(tenta.find((v) => v <= b.max), caso).toBeDefined();
          }
          // A Versão 2 só é pedida a quem tem a 1 com o banco dizendo 2 (a 0057, que só muda no dia da vigência).
          if (version === 1 && pedida === 2) expect(b.current, caso).toBe(2);
          casos += 1;
        }
      }
    }
    expect(casos).toBeGreaterThan(30);
  });

  it('lê a resposta do banco e recusa o que foge do formato', () => {
    expect(parseLegalAcceptance({ current: 1, version: 1, accepted_at: '2026-11-01T18:30:00+00:00' })).toEqual({
      current: 1,
      version: 1,
      acceptedAt: '2026-11-01T18:30:00+00:00',
    });
    expect(parseLegalAcceptance({ current: 1, version: null, accepted_at: null })).toEqual({ current: 1, version: null, acceptedAt: null });
    expect(() => parseLegalAcceptance(null)).toThrow('aceite_invalido');
    expect(() => parseLegalAcceptance({ current: 0 })).toThrow('aceite_invalido');
    expect(() => parseLegalAcceptance({ current: 1, version: 'um' })).toThrow('aceite_invalido');
    expect(() => parseLegalAcceptance({ current: 1, version: 1, accepted_at: 'ontem' })).toThrow('aceite_invalido');
  });

  it('pede aceite só sem aceite ou com uma versão anterior à pedida', () => {
    expect(legalAcceptanceNeeded(aceitou(null), 1)).toBe(true);
    expect(legalAcceptanceNeeded(aceitou(1, 2), 2)).toBe(true);
    expect(legalAcceptanceNeeded(aceitou(1, 1), 1)).toBe(false);
    expect(legalAcceptanceNeeded(aceitou(1, 2), 1)).toBe(false);
  });

  it('as ofertas (biometria e lembretes) esperam só quando o aviso de aceite aparece: com a 0057 e sem as datas ou sem o site, não esperam', () => {
    // A 0057 aplicada (vigente 2), mas o app sem as datas, ou sem o endereço do site: o aviso não aparece, e as ofertas não esperam.
    expect(legalGateNeeded(aceitou(1, 2), null, VIGENCIA, true)).toBe(false);
    expect(legalGateNeeded(aceitou(1, 2), next, VIGENCIA, false)).toBe(false);
    // Com as duas: o aviso aparece, e elas esperam.
    expect(legalGateNeeded(aceitou(1, 2), next, VIGENCIA, true)).toBe(true);
    expect(legalGateNeeded(aceitou(2, 2), next, VIGENCIA, true)).toBe(false);
    // Na fase do aviso, nada trava; quem nunca aceitou vê o primeiro aceite, com ou sem o site.
    expect(legalGateNeeded(aceitou(1, 1), next, AVISO, true)).toBe(false);
    expect(legalGateNeeded(aceitou(null, 1), null, AVISO, false)).toBe(true);
    // A mesma regra do aviso: sempre igual a legalGateMode com a versão pedida.
    for (const a of [aceitou(null, 1), aceitou(1, 1), aceitou(1, 2), aceitou(2, 2)]) {
      for (const dia of ['2026-12-04', AVISO, VIGENCIA]) {
        for (const site of [true, false]) {
          expect(legalGateNeeded(a, next, dia, site)).toBe(legalGateMode(a, legalGateVersion(a, next, dia), site) !== null);
        }
      }
    }
  });

  it('"Aceitar e continuar" passa à versão seguinte, com outra chave, só quando o banco recusa a versão', async () => {
    const chaves: string[] = [];
    const aceitas: number[] = [];
    // Um banco sem a 0055: só aceita a 1.
    const semA0055 = async (key: string, version: number) => {
      chaves.push(key);
      if (version > 1) throw new RepoError('versao_invalida');
      aceitas.push(version);
      return { current: 1, version, acceptedAt: '2026-12-05T12:00:00Z' };
    };
    let n = 0;
    const novaChave = () => `chave-${++n}`;
    const tentativa = (): LegalAcceptAttempt => ({ key: null, step: 0 });
    const t0 = tentativa();
    expect((await acceptLegalInOrder(semA0055, [2, 1], t0, novaChave)).version).toBe(1);
    expect(chaves).toEqual(['chave-1', 'chave-2']);
    expect(aceitas).toEqual([1]);
    // Deu certo: a tentativa volta ao começo.
    expect(t0).toEqual({ key: null, step: 0 });
    // Com a 0055, a primeira vale, sem outra chamada.
    chaves.length = 0;
    const comA0055 = async (key: string, version: number) => {
      chaves.push(key);
      return { current: 1, version, acceptedAt: '2026-12-05T12:00:00Z' };
    };
    expect((await acceptLegalInOrder(comA0055, [2, 1], tentativa(), novaChave)).version).toBe(2);
    expect(chaves).toEqual(['chave-3']);
    // Outra falha (a rede, por exemplo) volta para quem chamou, sem tentar a seguinte; na última versão, a recusa também volta.
    const rede = async () => {
      throw new RepoError('desconhecido');
    };
    const t1 = tentativa();
    await expect(acceptLegalInOrder(rede, [2, 1], t1, novaChave)).rejects.toEqual(new RepoError('desconhecido'));
    expect(t1).toEqual({ key: 'chave-4', step: 0 });
    await expect(acceptLegalInOrder(semA0055, [2], tentativa(), novaChave)).rejects.toEqual(new RepoError('versao_invalida'));
  });

  it('"Aceitar e continuar" de novo depois de uma falha continua da mesma versão e da mesma chave (a resposta pode ter se perdido)', async () => {
    // Um banco sem a 0055, com a regra da chave: a mesma chave com outra versão é recusada (chave_reutilizada).
    const gravadas = new Map<string, number>();
    let perdeResposta = true;
    const chamadas: [string, number][] = [];
    const banco = async (key: string, version: number) => {
      chamadas.push([key, version]);
      const antes = gravadas.get(key);
      if (antes !== undefined && antes !== version) throw new RepoError('chave_reutilizada');
      if (version > 1) throw new RepoError('versao_invalida');
      gravadas.set(key, version);
      // A primeira vez que grava a 1, a resposta se perde no caminho.
      if (perdeResposta) {
        perdeResposta = false;
        throw new RepoError('desconhecido');
      }
      return { current: 1, version, acceptedAt: '2026-12-05T12:00:00Z' };
    };
    let n = 0;
    const novaChave = () => `k${++n}`;
    const t = { key: null, step: 0 } as LegalAcceptAttempt;
    await expect(acceptLegalInOrder(banco, [2, 1], t, novaChave)).rejects.toEqual(new RepoError('desconhecido'));
    expect(t).toEqual({ key: 'k2', step: 1 });
    // O segundo toque vai direto à 1, com a chave k2: o banco devolve o aceite já gravado, sem chave_reutilizada.
    expect((await acceptLegalInOrder(banco, [2, 1], t, novaChave)).version).toBe(1);
    expect(chamadas).toEqual([['k1', 2], ['k2', 1], ['k2', 1]]);
    expect(t).toEqual({ key: null, step: 0 });
  });

  it('textos do aviso e do aceite: sem travessão longo, sem "fazer sentido", com a idade, os dois textos e o resumo do que muda', () => {
    for (const t of [...Object.values(LEGAL_ACCEPT_TEXT), ...Object.values(LEGAL_NOTICE_LINKS), LEGAL_V2_SUMMARY]) {
      expect(t).not.toMatch(/—|–/);
      expect(t).not.toMatch(/faz(er)? sentido/i);
    }
    expect(LEGAL_ACCEPT_TEXT.first).toContain('18 anos ou mais');
    expect(LEGAL_ACCEPT_TEXT.first).toContain('termos de uso e a política de privacidade');
    // A Versão 2 (A10, D-138): o nome da versão, os dois textos, um botão de aceitar e a outra saída, sair da conta.
    expect(LEGAL_ACCEPT_TEXT.updated).toBe(
      'Os termos de uso e a política de privacidade foram atualizados para a Versão 2. Para continuar usando o Clarevo, leia os dois textos e confirme que concorda.',
    );
    expect(LEGAL_ACCEPT_TEXT.accept).toBe('Aceitar e continuar');
    expect(LEGAL_ACCEPT_TEXT.signOut).toBe('Sair da conta');
    expect(LEGAL_ACCEPT_TEXT.changes).toBe('Ver o que mudou');
    // O aviso: os dois textos novos e o que muda.
    expect(LEGAL_NOTICE_LINKS).toEqual({ terms: 'Ler os termos de uso', privacy: 'Ler a política de privacidade', changes: 'Ver o que muda' });
    // O resumo, preso aos prazos do código: a desistência (WITHDRAWAL_DAYS) e a guarda do registro de acesso (0052).
    expect(LEGAL_V2_SUMMARY).toBe(
      `Assinatura na web por cartão ou Pix, desistência em ${WITHDRAWAL_DAYS} dias pelo app, registro de acesso por 6 meses e novos prazos de resposta.`,
    );
    const acesso = migracoes.find(({ f }) => f === '20261204000001_registro_de_acesso.sql')!.sql;
    expect(acesso).toContain("p_before timestamptz default now() - interval '6 months'");
  });

  it('no app: o aceite pede a menor das duas versões, o aviso só com o site e fora da demonstração, e o cadastro manda a versão do dia', () => {
    const gate = readFileSync(join(APP_SRC, 'components', 'legal-gate.tsx'), 'utf8');
    expect(gate).toContain('const required = a ? legalGateVersion(a, APP_LEGAL_NEXT, today) : 1;');
    expect(gate).toContain('accept.mutate(versions)');
    expect(gate).toContain('const versions = a ? legalAcceptVersions(a, APP_LEGAL_NEXT, today, site !== null) : [required];');
    expect(gate).toContain('acceptLegalInOrder(');
    // As ofertas esperam pela mesma regra do aviso (legalGateNeeded), e não mais pela vigente do banco sozinha.
    expect(gate).toContain('return !legal.data || legalGateNeeded(legal.data, APP_LEGAL_NEXT, today, legalSite() !== null);');
    for (const f of ['device-features.tsx', 'web-lock.tsx']) {
      const src = readFileSync(join(APP_SRC, 'components', f), 'utf8');
      expect(src, f).toContain("const legalPending = useLegalGatePending(status === 'pronto' && !demo);");
      expect(src, f).not.toContain('legalAcceptanceNeeded');
    }
    expect(gate).not.toMatch(/mutate\(a\.current\)/);
    expect(gate).toContain("const demo = auth.mode === 'demo' && !LEGAL_PREVIEW;");
    expect(gate).toMatch(/if \(!active \|\| demo \|\|/);
    const notice = readFileSync(join(APP_SRC, 'components', 'legal-notice.tsx'), 'utf8');
    expect(notice).toContain("const demo = auth.mode === 'demo' && !LEGAL_PREVIEW;");
    expect(notice).toContain("const active = !demo && site !== null && legalPhase(APP_LEGAL_NEXT, today) === 'aviso';");
    for (const l of ['LEGAL_NOTICE_LINKS.terms', 'LEGAL_NOTICE_LINKS.privacy', 'LEGAL_NOTICE_LINKS.changes']) expect(notice).toContain(l);
    const capture = readFileSync(join(APP_SRC, 'lib', 'capture.ts'), 'utf8');
    expect(capture).toContain('__clarevoTesteAceite');
    expect(capture).toContain('__clarevoTesteFase');
    expect(capture).toMatch(/APP_LEGAL_NEXT: LegalNextVersion \| null = !LEGAL_PREVIEW\s+\? LEGAL_NEXT/);
    expect(readFileSync(join(APP_SRC, 'lib', 'supabase.ts'), 'utf8')).toContain(
      'terms_version: String(legalSignupVersion(LEGAL_NEXT, todayIn(deviceTimeZone()), SITE_URL !== null))',
    );
  });

  it('repositório em memória: como o banco, vigente 1 (até a 0057), aceite de 1 até a mais nova', async () => {
    const base = { actorId: 'p1', displayName: 'Pessoa Exemplo', today: () => '2026-11-05' };
    expect(await new MemoryRepository(base).getLegalAcceptance()).toEqual({ current: 1, version: 1, acceptedAt: '2026-11-05T12:00:00.000Z' });
    const repo = new MemoryRepository({ ...base, legalAccepted: null });
    expect(await repo.getLegalAcceptance()).toEqual({ current: 1, version: null, acceptedAt: null });
    await expect(repo.acceptLegalTerms('ac-0001', LEGAL_LATEST_VERSION + 1)).rejects.toEqual(new RepoError('versao_invalida'));
    await expect(repo.acceptLegalTerms('ac-0003', 0)).rejects.toEqual(new RepoError('versao_invalida'));
    const after = await repo.acceptLegalTerms('ac-0002', 1);
    expect(after.version).toBe(1);
    expect(legalAcceptanceNeeded(after, after.current)).toBe(false);
    // Na vigência, com a vigente 2 (o que a 0057 faz no banco): quem tem a 1 aceita a 2.
    const v1 = new MemoryRepository({ ...base, legalAccepted: 1, legalCurrent: 2 });
    const a = await v1.getLegalAcceptance();
    expect(legalGateMode(a, legalGateVersion(a, next, VIGENCIA), true)).toBe('atualizado');
    const v2 = await v1.acceptLegalTerms('ac-0004', 2);
    expect(v2).toEqual({ current: 2, version: 2, acceptedAt: expect.any(String) });
    expect(legalGateMode(v2, legalGateVersion(v2, next, VIGENCIA), true)).toBeNull();
  });
});
