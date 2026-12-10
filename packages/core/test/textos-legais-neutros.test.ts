/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Revisão independente da D-138 (04/12/2026): os textos de `docs/legal` falam das pessoas sem marcar gênero. Nos Termos, seção 12, "Quem sai
 * da Família, é removido ou fica numa Família encerrada volta ao próprio acesso" tinha o particípio no masculino, concordando com "quem", e
 * uma vírgula entre o sujeito e o verbo; o resumo para o advogado tinha "Quem sai ou é removido" duas vezes. A varredura recusa "quem ... é
 * removido" e os particípios parecidos, que descrevem a pessoa. Fica de fora o particípio que concorda com outra coisa ("Quem pode ver os
 * dados é decidido pelo servidor": o que é decidido é quem pode ver).
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const LEGAL = join(ROOT, 'docs', 'legal');
const ler = (nome: string) => readFileSync(join(LEGAL, nome), 'utf8');

/** Início e fim de palavra que conhecem acento (`\b` do JavaScript trata "é" como fora da palavra). */
const INICIO = '(?<![\\p{L}\\p{N}_])';
const FIM = '(?![\\p{L}\\p{N}_])';
const PARTICIPIOS = [
  'removido', 'excluído', 'convidado', 'incluído', 'bloqueado', 'retirado', 'tirado', 'expulso', 'avisado', 'notificado', 'chamado',
  'cadastrado', 'desligado', 'aceito',
].flatMap((p) => [p, `${p}s`]);
const QUEM_NO_MASCULINO = new RegExp(
  `${INICIO}[Qq]uem${FIM}[^.;:?!\\n]{0,120}?${INICIO}(?:é|for|foi|seja|fica|ficar|ficou|estiver|está|esteja|tiver sido)\\s+(?:${PARTICIPIOS.join('|')})${FIM}`,
  'gu',
);

describe('textos jurídicos sem gênero marcado nas pessoas (revisão independente da D-138)', () => {
  it('nenhum texto de docs/legal diz "quem ... é removido" ou um particípio parecido no masculino', () => {
    const achados: string[] = [];
    for (const nome of readdirSync(LEGAL).filter((n) => n.endsWith('.md'))) {
      for (const m of ler(nome).matchAll(QUEM_NO_MASCULINO)) achados.push(`${nome}: ${m[0]}`);
    }
    expect(achados).toEqual([]);
    // A varredura pega o texto antigo.
    expect('Quem sai da Família, é removido ou fica numa Família encerrada volta ao próprio acesso.'.match(QUEM_NO_MASCULINO)).not.toBeNull();
    expect('Quem sai ou é removido perde o acesso na hora.'.match(QUEM_NO_MASCULINO)).not.toBeNull();
    expect('Quem pode ver os dados é decidido pelo servidor.'.match(QUEM_NO_MASCULINO)).toBeNull();
  });

  it('Termos, seção 12, Plano Família: quem deixa a Família, por escolha ou por remoção, e quem fica numa Família encerrada', () => {
    const termos = ler('termos-de-uso.md');
    expect(termos).toContain(
      '- **Plano Família:** quem paga é a pessoa titular. Quem deixa a Família, por escolha ou por remoção, e quem fica numa Família encerrada voltam ao próprio acesso.',
    );
    expect(termos).not.toContain('Quem sai da Família, é');
  });
});
