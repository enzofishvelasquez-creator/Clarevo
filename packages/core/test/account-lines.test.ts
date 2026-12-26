import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ACCOUNTS_TEXT,
  ACCOUNT_INLINE_LINES,
  ACCOUNT_LINES_TEXT,
  ACCOUNT_SECTIONS,
  accountLineForSection,
  accountLineLabel,
  channelLineStatus,
  isAccountsNotice,
  remindersLineStatus,
  themeLineStatus,
  toggleAccountLine,
} from '../src';

/** Conta em linhas (D-141, docs/55_CONTA_MAIS_CURTA.md): as regras de abrir e fechar, os atalhos e os textos das linhas. */
describe('Conta em linhas (D-141)', () => {
  it('as seções continuam as mesmas, na mesma ordem', () => {
    expect(Object.values(ACCOUNT_SECTIONS)).toEqual(['Plano e espaços', 'Este aparelho', 'Dados e segurança', 'Ajuda e conta']);
  });

  it('só uma linha fica aberta por vez: abrir outra fecha a anterior, e tocar na aberta fecha', () => {
    expect(toggleAccountLine(null, 'tema')).toBe('tema');
    expect(toggleAccountLine('tema', 'seguranca')).toBe('seguranca');
    expect(toggleAccountLine('seguranca', 'seguranca')).toBeNull();
    for (const line of ACCOUNT_INLINE_LINES) {
      expect(toggleAccountLine(null, line)).toBe(line);
      expect(toggleAccountLine(line, line)).toBeNull();
    }
  });

  it('as linhas que abrem ali mesmo não se repetem', () => {
    expect(new Set(ACCOUNT_INLINE_LINES).size).toBe(ACCOUNT_INLINE_LINES.length);
  });

  it('os atalhos abrem a linha certa: "contas" abre Bancos e carteira; "lembretes" só onde há lembretes', () => {
    expect(accountLineForSection('contas', { reminders: false })).toBe('bancos');
    expect(accountLineForSection('contas', { reminders: true })).toBe('bancos');
    expect(accountLineForSection('lembretes', { reminders: true })).toBe('lembretes');
    expect(accountLineForSection('lembretes', { reminders: false })).toBeNull();
  });

  it('um atalho desconhecido, vazio ou repetido na URL não abre nada', () => {
    for (const v of [undefined, null, '', 'tema', 'Contas', 'contas ', ['contas'], 1]) {
      expect(accountLineForSection(v, { reminders: true })).toBeNull();
    }
  });

  it('o leitor de tela lê o nome e a situação; sem situação, só o nome', () => {
    expect(accountLineLabel('Assinatura', 'Teste grátis')).toBe('Assinatura, Teste grátis');
    expect(accountLineLabel('Família', ACCOUNT_LINES_TEXT.create)).toBe('Família, Criar');
    expect(accountLineLabel('Segurança')).toBe('Segurança');
    expect(accountLineLabel('Segurança', null)).toBe('Segurança');
    expect(accountLineLabel('Segurança', '   ')).toBe('Segurança');
  });

  it('Bancos e carteira diz quantos estão na lista', () => {
    expect(ACCOUNT_LINES_TEXT.accounts(0)).toBe('Nenhum');
    expect(ACCOUNT_LINES_TEXT.accounts(1)).toBe('1 cadastrado');
    expect(ACCOUNT_LINES_TEXT.accounts(2)).toBe('2 cadastrados');
    expect(ACCOUNT_LINES_TEXT.accounts(10)).toBe('10 cadastrados');
  });

  it('Negócios que você acompanha: o número na linha e a frase para o leitor de tela', () => {
    expect(ACCOUNT_LINES_TEXT.followed(3)).toBe('3');
    expect(ACCOUNT_LINES_TEXT.followedA11y(1)).toBe('1 negócio');
    expect(ACCOUNT_LINES_TEXT.followedA11y(3)).toBe('3 negócios');
  });

  it('Nível da conta: o nome do nível e os marcos', () => {
    expect(ACCOUNT_LINES_TEXT.level('Ouro', 13, 18)).toBe('Ouro · 13 de 18');
  });

  it('Lembretes: ligados com qualquer aviso ligado', () => {
    expect(remindersLineStatus({ bills: false, routine: false })).toBe('Desligados');
    expect(remindersLineStatus({ bills: true, routine: false })).toBe('Ligados');
    expect(remindersLineStatus({ bills: false, routine: true })).toBe('Ligados');
  });

  it('Lembretes: ligados com os avisos desativados no aparelho, a linha não diz "Ligados"', () => {
    expect(remindersLineStatus({ bills: true, routine: false, blocked: true })).toBe('Bloqueados no aparelho');
    expect(remindersLineStatus({ bills: false, routine: true, blocked: true })).toBe('Bloqueados no aparelho');
    expect(remindersLineStatus({ bills: true, routine: true, blocked: false })).toBe('Ligados');
    // Desligados continuam desligados: o bloqueio do aparelho só importa com algum lembrete ligado.
    expect(remindersLineStatus({ bills: false, routine: false, blocked: true })).toBe('Desligados');
  });

  it('Tema: a escolha que ainda não vale nesta abertura diz que vale na próxima', () => {
    expect(themeLineStatus('Escuro', false)).toBe('Escuro');
    expect(themeLineStatus('Escuro', true)).toBe('Escuro, na próxima abertura');
    expect(themeLineStatus('Igual ao aparelho', true)).toBe('Igual ao aparelho, na próxima abertura');
  });

  it('Telegram e WhatsApp: sem a leitura, a linha não diz nada', () => {
    expect(channelLineStatus(true)).toBe('Ligado');
    expect(channelLineStatus(false)).toBe('Desligado');
    expect(channelLineStatus(null)).toBeNull();
    expect(channelLineStatus(undefined)).toBeNull();
  });

  it('sair da conta pergunta antes, e a pergunta continua dizendo que os registros ficam guardados', () => {
    expect(ACCOUNT_LINES_TEXT.signOutConfirmTitle).toBe('Sair da conta?');
    expect(ACCOUNT_LINES_TEXT.signOutConfirmBody).toBe('Você sai só neste aparelho. Seus registros continuam guardados.');
    expect(ACCOUNT_LINES_TEXT.signOutConfirm).toBe('Sair');
    expect(ACCOUNT_LINES_TEXT.signOutCancel).toBe('Cancelar');
    const conta = readFileSync(new URL('../../../apps/app/src/app/conta.tsx', import.meta.url), 'utf8');
    // O toque na linha só abre a pergunta; quem sai é o botão de confirmar dela.
    expect(conta).toContain('<AccountLine icon={LogOut} label={ACCOUNT_LINES_TEXT.signOut} kind="acao" onPress={() => setConfirmOut(true)} />');
    expect(conta).toContain('title={ACCOUNT_LINES_TEXT.signOutConfirmTitle}');
    expect(conta).toContain('onConfirm={signOutHere}>');
    // A saída só é chamada em dois lugares: nesta confirmação e na de "Sair em todos os aparelhos".
    expect(conta.match(/\bsignOut\(/g)).toHaveLength(2);
    expect(conta).toContain("await signOut('global');");
  });
});

describe('avisos de Bancos e carteira em Conta (D-141)', () => {
  it('reconhece os avisos do formulário de banco ou carteira, e só eles', () => {
    for (const text of [ACCOUNTS_TEXT.created, ACCOUNTS_TEXT.saved, ACCOUNTS_TEXT.defaultSet, ACCOUNTS_TEXT.archivedDone, ACCOUNTS_TEXT.reactivated, ACCOUNTS_TEXT.deleted]) {
      expect(isAccountsNotice(text)).toBe(true);
    }
    expect(isAccountsNotice(null)).toBe(false);
    expect(isAccountsNotice('Benefício ativado: Empresa Alfa.')).toBe(false);
  });

  it('a tela Conta só põe dentro da linha o aviso de Bancos e carteira, e reage a cada chegada', () => {
    const conta = readFileSync(new URL('../../../apps/app/src/app/conta.tsx', import.meta.url), 'utf8');
    expect(conta).toContain("const noticeInLine = open === 'bancos' && isAccountsNotice(notice);");
    expect(conta).toContain('}, [noticeArrivals, notice, reveal]);');
    // Ao fechar a linha, só o aviso dela sai; o de outro assunto continua no alto da tela.
    expect(conta).toContain("useLineClosed(open === 'bancos', () => {\n    if (isAccountsNotice(notice)) setNotice(null);\n  });");
  });
});
