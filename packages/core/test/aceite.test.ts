import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  LEGAL_ACCEPT_TEXT,
  LEGAL_LATEST_VERSION,
  LEGAL_NEXT,
  LEGAL_VERSION,
  LEGAL_VERSION_2_ON,
  MemoryRepository,
  RepoError,
  legalAcceptanceNeeded,
  legalChangeNotice,
  legalGateMode,
  legalVersionRequired,
  parseLegalAcceptance,
} from '../src';

const MIGRATIONS = join(__dirname, '..', '..', '..', 'supabase', 'migrations');
const APP_SRC = join(__dirname, '..', '..', '..', 'apps', 'app', 'src');

describe('aceite dos termos e da política (A1)', () => {
  it('a versão mais nova do app é a mesma da última definição de clarevo_legal_version() nas migrações (a 2, migração 0055)', () => {
    const versions = readdirSync(MIGRATIONS)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .flatMap((f) => {
        const sql = readFileSync(join(MIGRATIONS, f), 'utf8');
        return [...sql.matchAll(/function public\.clarevo_legal_version\(\)[\s\S]*?\$\$\s*select (\d+);\s*\$\$/g)].map((m) => Number(m[1]));
      });
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.at(-1)).toBe(LEGAL_LATEST_VERSION);
    expect(LEGAL_LATEST_VERSION).toBe(2);
    // A versão que o app pede nunca passa da que o banco conhece.
    expect(legalVersionRequired(true)).toBeLessThanOrEqual(LEGAL_LATEST_VERSION);
    expect(legalVersionRequired(false)).toBeLessThanOrEqual(LEGAL_LATEST_VERSION);
  });

  it('o interruptor da Versão 2 (A10, D-138): desligado por padrão, o app pede a 1; ligado, a 2', () => {
    // O interruptor do dia do lançamento: só muda no dia, junto com a publicação do app (notas de 04/12/2026). No dia, esta é a única linha
    // dos testes a trocar (false por true): o resto segue o interruptor.
    expect(LEGAL_VERSION_2_ON).toBe(false);
    expect(LEGAL_VERSION).toBe(LEGAL_VERSION_2_ON ? 2 : 1);
    expect(legalVersionRequired()).toBe(LEGAL_VERSION);
    expect(legalVersionRequired(false)).toBe(1);
    // Ligado (como no dia do lançamento), o app pede a 2: quem aceitou a 1 vê o aviso "atualizado"; quem aceitou a 2, nada.
    const v1 = legalVersionRequired(false);
    const v2 = legalVersionRequired(true);
    expect(v2).toBe(2);
    const aceitouA1 = { current: 2, version: 1, acceptedAt: '2026-11-01T00:00:00Z' };
    const aceitouA2 = { current: 2, version: 2, acceptedAt: '2027-01-04T00:00:00Z' };
    expect(legalAcceptanceNeeded(aceitouA1, v1)).toBe(false);
    expect(legalAcceptanceNeeded(aceitouA1, v2)).toBe(true);
    expect(legalAcceptanceNeeded(aceitouA2, v2)).toBe(false);
    // O padrão é o interruptor.
    expect(legalAcceptanceNeeded(aceitouA1)).toBe(LEGAL_VERSION_2_ON);
    expect(legalGateMode(aceitouA1)).toBe(LEGAL_VERSION_2_ON ? 'atualizado' : null);
    expect(legalGateMode(aceitouA1, v1)).toBeNull();
    expect(legalGateMode(aceitouA1, v2)).toBe('atualizado');
    expect(legalGateMode(aceitouA2, v2)).toBeNull();
    // Sem aceite guardado (contas de antes da 0024): o primeiro aceite, com a idade, nas duas posições do interruptor.
    const semAceite = { current: 2, version: null, acceptedAt: null };
    expect(legalGateMode(semAceite)).toBe('primeiro');
    expect(legalGateMode(semAceite, v2)).toBe('primeiro');
    // Sem o endereço do site, a versão nova espera (não há link para os dois textos); o primeiro aceite continua.
    expect(legalGateMode(aceitouA1, v2, false)).toBeNull();
    expect(legalGateMode(semAceite, v2, false)).toBe('primeiro');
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

  it('pede aceite só sem aceite ou com uma versão anterior à que o app pede (não à mais nova do banco)', () => {
    expect(legalAcceptanceNeeded({ current: 1, version: null, acceptedAt: null })).toBe(true);
    expect(legalAcceptanceNeeded({ current: 2, version: 1, acceptedAt: '2026-11-01T00:00:00Z' }, 2)).toBe(true);
    expect(legalAcceptanceNeeded({ current: 1, version: 1, acceptedAt: '2026-11-01T00:00:00Z' }, 1)).toBe(false);
    // Com a 0055 aplicada e o interruptor desligado, o banco diz "a mais nova é a 2", e quem aceitou a 1 continua sem aviso.
    expect(legalAcceptanceNeeded({ current: 2, version: 1, acceptedAt: '2026-11-01T00:00:00Z' }, 1)).toBe(false);
  });

  it('textos do aviso: sem travessão longo, sem "fazer sentido", com a idade e os dois textos', () => {
    for (const t of Object.values(LEGAL_ACCEPT_TEXT)) {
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
  });

  it('o aviso no app: aceita a versão que pede (não a mais nova do banco), nunca na demonstração, e o roteiro vê a Versão 2 pela marca dele', () => {
    const gate = readFileSync(join(APP_SRC, 'components', 'legal-gate.tsx'), 'utf8');
    expect(gate).toContain('accept.mutate(LEGAL_REQUIRED_VERSION)');
    expect(gate).not.toMatch(/mutate\(a\.current\)/);
    expect(gate).toContain("const demo = auth.mode === 'demo' && !LEGAL_PREVIEW;");
    expect(gate).toMatch(/if \(!active \|\| demo \|\|/);
    const capture = readFileSync(join(APP_SRC, 'lib', 'capture.ts'), 'utf8');
    expect(capture).toContain('__clarevoTesteAceite');
    expect(capture).toContain('LEGAL_PREVIEW ? legalVersionRequired(true) : LEGAL_VERSION');
    // O cadastro manda a versão do interruptor.
    expect(readFileSync(join(APP_SRC, 'lib', 'supabase.ts'), 'utf8')).toContain('terms_version: String(LEGAL_VERSION)');
  });

  it('repositório em memória: aceito por padrão; sem aceite, aceita de 1 até a mais nova, como o banco', async () => {
    const base = { actorId: 'p1', displayName: 'Pessoa Exemplo', today: () => '2026-11-05' };
    expect((await new MemoryRepository(base).getLegalAcceptance()).version).toBe(LEGAL_VERSION);
    const repo = new MemoryRepository({ ...base, legalAccepted: null });
    expect(await repo.getLegalAcceptance()).toEqual({ current: LEGAL_LATEST_VERSION, version: null, acceptedAt: null });
    await expect(repo.acceptLegalTerms('ac-0001', LEGAL_LATEST_VERSION + 1)).rejects.toEqual(new RepoError('versao_invalida'));
    await expect(repo.acceptLegalTerms('ac-0003', 0)).rejects.toEqual(new RepoError('versao_invalida'));
    const after = await repo.acceptLegalTerms('ac-0002', LEGAL_VERSION);
    expect(after.version).toBe(LEGAL_VERSION);
    expect(legalAcceptanceNeeded(after)).toBe(false);
    // O roteiro de telas (a Versão 2 na demonstração): quem tem a 1 aceita a 2.
    const v1 = new MemoryRepository({ ...base, legalAccepted: 1 });
    expect(legalGateMode(await v1.getLegalAcceptance(), 2)).toBe('atualizado');
    const v2 = await v1.acceptLegalTerms('ac-0004', 2);
    expect(v2.version).toBe(2);
    expect(legalGateMode(v2, 2)).toBeNull();
  });

  it('aviso de mudança (A5): só enquanto a próxima versão não vale; hoje não há mudança marcada', () => {
    expect(LEGAL_NEXT).toBeNull();
    expect(legalChangeNotice(null, '2026-11-05')).toBeNull();
    const next = { version: 2, effectiveOn: '2026-12-10', summary: 'Mudou o prazo de guarda das cópias de segurança.' };
    expect(legalChangeNotice(next, '2026-11-05')).toBe(
      'Os termos de uso e a política de privacidade mudam em 10/12/2026. Mudou o prazo de guarda das cópias de segurança.',
    );
    expect(legalChangeNotice(next, '2026-12-10')).toBeNull();
  });
});
