/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DELETE_TEXT } from '../src/deletion';
import { FAMILY_TEXT } from '../src/family';
import { LEGAL_TEXT } from '../src/legal';
import { DUVIDAS_TOPICS } from '../src/learn/topics/duvidas';

/**
 * A reconciliação das duas frentes do lançamento (D-138, 04/12/2026): os textos jurídicos da Versão 2 (frente 1) e o código do registro
 * de acesso e da lista de contas excluídas (frente 2). O que o app diz sobre quem vê e sobre o que continua depois da exclusão é o mesmo da
 * Política de Privacidade e da página "Como excluir a sua conta", e os prazos são os das migrações.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ler = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const politica = ler('docs/legal/politica-de-privacidade.md');
const exclusao = ler('docs/legal/exclusao-de-conta.md');

/** Uma seção `## ...` (ou `### ...`) de um texto, até o próximo título do mesmo nível ou acima. */
function secao(md: string, titulo: string): string {
  const nivel = titulo.startsWith('### ') ? 3 : 2;
  const i = md.indexOf(`\n${titulo}`);
  expect(i, titulo).toBeGreaterThan(-1);
  const resto = md.slice(i + 1);
  const fim = resto.slice(1).search(nivel === 3 ? /\n##+ / : /\n## /);
  return fim === -1 ? resto : resto.slice(0, fim + 1);
}

const continua = secao(exclusao, '## O que pode continuar depois da exclusão?');
const itensDaPagina = continua.split('\n').filter((l) => l.startsWith('- '));
const s35 = secao(politica, '### 3.5 Dados técnicos e de segurança');
const s11 = secao(politica, '## 11. Por quanto tempo guardamos os dados?');

describe('D-138: o app, a Política e a página de exclusão dizem o mesmo', () => {
  it('"O que continua" na tela de exclusão: os mesmos itens da página, com os mesmos prazos (a Família vem na parte "Sua Família")', () => {
    // A página tem um item a mais, o da Família de outras pessoas, que a tela mostra logo abaixo, conforme o papel.
    expect(itensDaPagina).toHaveLength(DELETE_TEXT.kept.length + 1);
    expect(itensDaPagina[0]).toContain('O que você anotou numa Família de outras pessoas');
    const pares: [string, string][] = [
      ['O registro de acesso exigido pelo Marco Civil da Internet', 'O registro de acesso exigido pelo Marco Civil da Internet'],
      ['Os registros técnicos dos fornecedores', 'Os registros técnicos dos fornecedores'],
      ['As cópias de segurança do banco de dados', 'As cópias de segurança do banco de dados'],
      ['A lista de contas excluídas', 'A lista de contas excluídas'],
      ['As mensagens que você trocou com o suporte ou com a privacidade', 'As mensagens que você trocou com o suporte ou com a privacidade'],
      ['Os dados de pagamento guardados pelo Asaas e o documento fiscal', 'Os dados de pagamento guardados pelo Asaas e o documento fiscal'],
      ['o e-mail que a empresa informou no convite continua na licença encerrada', 'O e-mail informado pela empresa, na licença encerrada'],
    ];
    expect(pares).toHaveLength(DELETE_TEXT.kept.length);
    for (const [tela, pagina] of pares) {
      const linha = DELETE_TEXT.kept.find((l) => l.includes(tela));
      const item = itensDaPagina.find((l) => l.includes(pagina));
      expect(linha, tela).toBeDefined();
      expect(item, pagina).toBeDefined();
      // Os prazos em número (6 meses, 7 dias, 30 dias, 5 anos) são os mesmos nos dois.
      const prazos = (t: string) => [...t.matchAll(/\b\d+ (?:meses|dias|anos)\b/g)].map((m) => m[0]);
      expect(prazos(linha!), tela).toEqual([...new Set(prazos(item!))]);
    }
    expect(DELETE_TEXT.keptIntro).toContain('não guarda nada por garantia');
    expect(continua).toContain('Fora isso, o Clarevo não guarda nada por garantia.');
    // A frase de antes, que dizia que nada ficava, saiu.
    expect(JSON.stringify(DELETE_TEXT)).not.toContain('Nada da sua conta fica guardado');
  });

  it('os prazos da tela são os das migrações (0052 e 0054) e os da Política (seções 3.5 e 11)', () => {
    const registro = ler('supabase/migrations/20261204000001_registro_de_acesso.sql');
    const lista = ler('supabase/migrations/20261204000003_contas_excluidas.sql');
    expect(registro).toContain("p_before timestamptz default now() - interval '6 months'");
    expect(lista).toContain("p_before timestamptz default now() - interval '30 days'");
    expect(DELETE_TEXT.kept[0]).toContain('por 6 meses');
    expect(DELETE_TEXT.kept.find((l) => l.startsWith('A lista de contas excluídas'))).toContain('por 30 dias');
    expect(s35).toContain('Esse registro é guardado por 6 meses');
    expect(s35).toContain('**Lista de contas excluídas.**');
    expect(s35).toContain('só o identificador dela e a hora da exclusão, por 30 dias');
    expect(s11).toContain('- **Lista de contas excluídas** (seção 3.5). O identificador da conta e a hora da exclusão, por 30 dias');
    expect(s11).toContain('uma cópia de segurança por dia, guardada por 7 dias');
    expect(s11).toContain('Por até 5 anos depois da última mensagem');
    // A página de exclusão aponta para a seção da Política que descreve a lista.
    expect(itensDaPagina.find((l) => l.includes('A lista de contas excluídas'))).toContain('Política de Privacidade, seção 3.5');
  });

  it('"O que é apagado" não promete apagar o registro de acesso, que a lei manda guardar', () => {
    const historico = DELETE_TEXT.erased.find((l) => l.startsWith('O histórico de operações'));
    expect(historico).toContain('menos o registro de acesso que a lei manda guardar');
    expect(secao(exclusao, '## O que é apagado?')).toContain('menos o registro de acesso que a lei manda guardar');
  });

  it('a equipe do Clarevo: a mesma frase em "Quem vê estes dados?" e em Aprender, com as quatro situações da Política (seção 7)', () => {
    const tema = DUVIDAS_TOPICS.find((t) => t.slug === 'quem-ve-meus-dados');
    expect(tema?.paragraphs).toContain(LEGAL_TEXT.whoSees.team);
    expect(tema?.paragraphs.join(' ')).not.toContain('só acessa quando a lei exigir');
    const s7 = secao(politica, '## 7. Quem vê os seus dados?');
    expect(s7).toContain(
      'Ela só acessa o conteúdo de uma pessoa quando a própria pessoa pede ajuda com um problema, quando a lei ou uma ordem judicial exige, para investigar um incidente de segurança ou um uso que ponha outras pessoas em risco, ou para corrigir uma falha técnica que não dá para corrigir de outro jeito, e sempre o mínimo necessário.',
    );
  });

  it('Família encerrada: o app diz o prazo da Política (6 meses, depois apagada de vez)', () => {
    expect(FAMILY_TEXT.endBody).toContain('por 6 meses, e depois são apagados de vez');
    expect(s11).toContain('- **Família encerrada.** Os dados ficam guardados, sem leitura por ninguém, por 6 meses, e depois são apagados de vez.');
  });
});
