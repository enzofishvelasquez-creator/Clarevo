/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LEGAL_ACCEPT_TEXT, LEGAL_LATEST_VERSION, LEGAL_NOTICE_DAYS, legalNextVersion } from '../src/aceite';
import { WEB_WITHDRAWAL_TEXT } from '../src/assinatura-web/desistencia-app';
import { WITHDRAWAL_DAYS } from '../src/assinatura-web/desistencia';
import { WEB_SUBSCRIPTION_TEXT } from '../src/assinatura-web/app';
import { PIX_PAY_AHEAD_DAYS_BY_PERIOD } from '../src/assinatura-web/pix';
import { TRIAL_NOTICE_DAYS_BEFORE } from '../src/avisos-email';
import { DELETE_TEXT } from '../src/deletion';
import { FAMILY_MAX_PEOPLE, INVITE_VALID_DAYS } from '../src/family';
import { formatBRL } from '../src/money';
import { ACCESS_TEXT, PLAN_NAME, PLAN_PERIOD_PRICE_CENTS, SUBSCRIBE_OPEN, TRIAL_DAYS, WITHDRAWAL_OPEN } from '../src/plano';

/**
 * A Versão 2 dos textos jurídicos (D-138, 04/12/2026): Termos de Uso, Política de Privacidade, Exclusão de conta e Versões, finais, sem o
 * parecer do advogado (risco aceito pelo Enzo, com revisão recomendada em até 90 dias). Os textos ficam em Markdown, legíveis para quem
 * revisa, com os números escritos por extenso; este teste prende cada número e cada nome de botão ao código, para uma mudança de preço,
 * de prazo ou de tela não deixar os textos para trás em silêncio. O gerador do site não tem marcador de preço (só os dados da empresa), e
 * um contrato que muda de preço precisa de uma versão nova com aviso, não de uma troca automática.
 */
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(import.meta.url);
const ler = (nome: string) => readFileSync(join(ROOT, 'docs', 'legal', nome), 'utf8');
const termos = ler('termos-de-uso.md');
const politica = ler('politica-de-privacidade.md');
const exclusao = ler('exclusao-de-conta.md');
const versoes = ler('versoes.md');
const TEXTOS: [string, string][] = [
  ['termos-de-uso.md', termos],
  ['politica-de-privacidade.md', politica],
  ['exclusao-de-conta.md', exclusao],
  ['versoes.md', versoes],
];

const { MARCADORES, ESTADO_DO_PRODUTO, PRAZO_DOS_PEDIDOS_DE_DADOS } = require(join(ROOT, 'scripts', 'site', 'config.js')) as {
  MARCADORES: string[];
  ESTADO_DO_PRODUTO: { prazoDeResposta: string };
  PRAZO_DOS_PEDIDOS_DE_DADOS: string;
};
const { pendenciasDoTexto } = require(join(ROOT, 'scripts', 'site', 'texto.js')) as {
  pendenciasDoTexto: (texto: string, valores: Record<string, string>) => string[];
};
const { MARCAS_DE_RASCUNHO } = require(join(ROOT, 'scripts', 'site', 'verificacoes.js')) as { MARCAS_DE_RASCUNHO: { re: RegExp; motivo: string }[] };

/** Uma seção `## N. ...` de um texto, até a próxima `## `. */
function secao(md: string, inicio: string): string {
  const i = md.indexOf(`\n## ${inicio}`);
  expect(i, inicio).toBeGreaterThan(-1);
  const resto = md.slice(i + 1);
  const fim = resto.indexOf('\n## ', 1);
  return fim === -1 ? resto : resto.slice(0, fim);
}

describe('textos jurídicos, Versão 2 (D-138)', () => {
  it('não sobra rascunho: só os marcadores dos dados da empresa, nenhum [A DEFINIR], [PROPOSTA] ou [A RETIRAR], nem frase de rascunho', () => {
    // Com todos os dados da empresa preenchidos, nenhuma pendência: é o que o `--final` confere nas páginas.
    const cheios = Object.fromEntries(MARCADORES.map((m) => [m, 'x']));
    for (const [nome, md] of TEXTOS) {
      expect(pendenciasDoTexto(md, cheios), nome).toEqual([]);
      for (const { re, motivo } of MARCAS_DE_RASCUNHO) expect(re.test(md), `${nome}: ${motivo}`).toBe(false);
      expect(md, nome).not.toMatch(/Rascunho|Versão preliminar|\[(?:A DEFINIR|PROPOSTA|A RETIRAR)/);
    }
    // A data de vigência continua marcador: o Enzo preenche no dia da publicação (D4), em site/dados-da-empresa.json.
    for (const [nome, md] of TEXTOS) expect(md, nome).toContain('[DATA DE VIGÊNCIA]');
    // O endereço também (D1): nunca escrito no texto, só pelo marcador.
    for (const md of [termos, politica, exclusao]) expect(md).toContain('Endereço: [ENDEREÇO].');
  });

  it('a Versão 2 está no topo de cada texto e é a vigente na página de versões; o app e o banco conhecem a mesma versão, e as datas dela são constantes', () => {
    // A versão dos textos é a mais nova que o núcleo conhece, a mesma de clarevo_legal_max_version() nas migrações (0055, aceite.test).
    const vigente = LEGAL_LATEST_VERSION;
    expect(vigente).toBe(2);
    for (const md of [termos, politica, exclusao]) expect(md.split('\n')[2]).toBe(`Versão ${vigente}. Vigência: [DATA DE VIGÊNCIA].`);
    // Durante o aviso, quem já tinha conta continua na Versão 1: a página diz desde quando a 2 vale, sem chamá-la de vigente antes disso.
    expect(versoes).toContain(
      `## Versão ${vigente} (vigente a partir de [DATA DE VIGÊNCIA])\n\n- Vigência: a partir de [DATA DE VIGÊNCIA] para quem já tinha conta; para as contas criadas a partir do aviso, desde o cadastro.`,
    );
    expect(versoes).toContain(`## Versão ${vigente - 1}\n\n- Período: vale de 05/11/2026 até o dia anterior à vigência da Versão ${vigente}, para quem a aceitou.`);
    expect(versoes.match(/\(vigente/g)).toHaveLength(1);
    expect(versoes).not.toContain('A versão vigente é sempre a publicada');
    // O pedido de novo aceite (D6) nomeia a mesma versão.
    expect(LEGAL_ACCEPT_TEXT.updated).toContain(`Versão ${vigente}.`);
    // As duas datas da troca (A10): marcadas, a versão anunciada é a destes textos (o estado das datas fica preso em aceite.test).
    expect(legalNextVersion('2026-12-05', '2027-01-15')?.version).toBe(vigente);
    // A página de versões conta as duas fases: o cadastro a partir do aviso, e quem já tinha conta a partir da vigência, no app.
    const v2 = secao(versoes, `Versão ${vigente} (vigente a partir de`);
    expect(v2).toContain(`com pelo menos ${LEGAL_NOTICE_DAYS} dias de antecedência`);
    expect(v2).toContain('Contas criadas a partir do aviso aceitam a Versão 2 no cadastro.');
    expect(v2).toContain(
      'Quem já tinha conta e aceitou a Versão 1 continua nela até o dia anterior à vigência e, a partir dela, aceita a Versão 2 no app, no primeiro acesso.',
    );
  });

  it('Termos, seção 12: os quatro preços são os do núcleo (plano-precos.ts), e nenhum outro valor em reais aparece nos textos', () => {
    const s12 = secao(termos, '12. Preço, pagamento e cancelamento');
    const p = PLAN_PERIOD_PRICE_CENTS;
    expect(s12).toContain(
      `**Planos e preços:** ${PLAN_NAME.individual}, para uma pessoa, por ${formatBRL(p.individual.mensal)} por mês ou ${formatBRL(p.individual.anual)} por ano; ` +
        `${PLAN_NAME.familiar}, para a pessoa titular e as pessoas da Família dela no Clarevo, até ${FAMILY_MAX_PEOPLE} pessoas no total, por ${formatBRL(p.familiar.mensal)} por mês ou ${formatBRL(p.familiar.anual)} por ano.`,
    );
    const valores = (md: string) => [...md.matchAll(/R\$ ?[\d.]+,\d{2}/g)].map((m) => m[0]);
    expect(valores(termos).sort()).toEqual([p.individual.mensal, p.individual.anual, p.familiar.mensal, p.familiar.anual].map(formatBRL).sort());
    for (const md of [politica, exclusao, versoes]) expect(valores(md)).toEqual([]);
  });

  it('Termos, seção 12: os prazos e os nomes da tela são os do código (teste, Pix, desistência, aviso de mudança e botões)', () => {
    const s12 = secao(termos, '12. Preço, pagamento e cancelamento');
    expect(s12).toContain(`toda conta começa com ${TRIAL_DAYS} dias grátis`);
    expect(s12).toContain(
      `O próximo período pode ser pago nos últimos ${PIX_PAY_AHEAD_DAYS_BY_PERIOD.mensal} dias do mês pago, ou nos últimos ${PIX_PAY_AHEAD_DAYS_BY_PERIOD.anual} dias do ano pago`,
    );
    expect(s12).toContain(`você pode desistir da compra em até ${WITHDRAWAL_DAYS} dias`);
    expect(s12).toContain(`avisamos com pelo menos ${LEGAL_NOTICE_DAYS} dias de antecedência`);
    expect(secao(termos, '8. Disponibilidade do serviço e mudanças')).toContain(`Avisamos as mudanças com pelo menos ${LEGAL_NOTICE_DAYS} dias de antecedência`);
    // Os botões e a tela citados existem com esses nomes.
    expect(s12).toContain(`toque em "${WEB_WITHDRAWAL_TEXT.action}"`);
    expect(exclusao).toContain(`toque antes em "${WEB_WITHDRAWAL_TEXT.action}"`);
    expect(s12).toContain(`em Conta, "${ACCESS_TEXT.screenTitle}", "${WEB_SUBSCRIPTION_TEXT.cancel}"`);
    expect(termos).toContain(`"${DELETE_TEXT.entry}"`);
    // Só na web: nenhuma loja como forma de pagamento em vigor (D-136).
    for (const [nome, md] of TEXTOS) expect(md, nome).not.toMatch(/App Store|Google Play|RevenueCat|Expo\b|ML Kit|Sentry\b/);
  });

  it('os Termos prometem o botão de desistência: a compra só abre com ele ligado (SUBSCRIBE_OPEN pede WITHDRAWAL_OPEN)', () => {
    expect(termos).toContain('"Desistir e receber de volta"');
    expect(!SUBSCRIBE_OPEN || WITHDRAWAL_OPEN).toBe(true);
  });

  it('os prazos de atendimento: o suporte em "até 2 dias úteis" (o mesmo do site) e os pedidos sobre dados em até 15 dias', () => {
    expect(ESTADO_DO_PRODUTO.prazoDeResposta).toBe('até 2 dias úteis');
    expect(secao(termos, '13. Comunicações')).toContain(`Respondemos em ${ESTADO_DO_PRODUTO.prazoDeResposta}.`);
    expect(PRAZO_DOS_PEDIDOS_DE_DADOS).toBe('15 dias');
    expect(secao(politica, '12. Quais são os seus direitos e como pedir?')).toContain(`respondemos por completo em até ${PRAZO_DOS_PEDIDOS_DE_DADOS}, contados do recebimento do pedido (LGPD, art. 19, II)`);
    expect(exclusao).toContain(`Prazo para atender: até ${PRAZO_DOS_PEDIDOS_DE_DADOS} depois da sua confirmação.`);
    expect(termos).toContain(`com resposta em até ${PRAZO_DOS_PEDIDOS_DE_DADOS}`);
  });

  it('a Política diz o registro de acesso do Marco Civil como combinado: 6 meses, uma vez por hora, sem porta, e que ele fica depois da exclusão', () => {
    expect(politica).toContain(
      'Cada vez que você, com a sessão aberta, abre o app ou volta a ele, no máximo uma vez por hora em cada endereço IP, o Clarevo registra o identificador da sua conta, o endereço IP e a data e a hora (em UTC). Esse registro é guardado por 6 meses e depois apagado automaticamente.',
    );
    expect(politica).toContain('Ele continua guardado mesmo se você excluir a conta, até completar os 6 meses, porque a lei obriga a guardá-lo (LGPD, art. 7º, II, e art. 16, I).');
    expect(politica).toContain('Se uma autoridade pedir, como permite o Marco Civil da Internet (art. 15, § 2º), um registro pode ficar guardado por mais tempo, só para atender esse pedido.');
    expect(politica).toContain('(Marco Civil da Internet, art. 10, § 1º, e art. 15), nunca para montar perfil nem para publicidade. Não registramos a porta de origem da conexão.');
    expect(politica).not.toMatch(/não cria registros de acesso/);
    expect(exclusao).toContain('O registro de acesso exigido pelo Marco Civil da Internet');
  });

  it('a Política: cópias de 7 dias, fornecedores com país, a chave de acesso do navegador, o aviso de fim do teste e o incidente em 3 dias úteis', () => {
    expect(politica).toContain('O banco de dados tem uma cópia de segurança por dia, guardada por 7 dias.');
    expect(exclusao).toContain('As cópias de segurança do banco de dados: uma por dia, guardada por 7 dias.');
    const s8 = secao(politica, '8. Quais serviços recebem dados e onde ficam?');
    for (const f of ['**Supabase**', '**Cloudflare**', '**Resend**', '**Zoho Mail**', '**Asaas**', '**Telegram, só para quem liga o Telegram**']) expect(s8, f).toContain(f);
    expect(s8).toContain('O banco de dados fica na região de São Paulo (Brasil).');
    expect(s8).toContain('**Transferência internacional.**');
    expect(s8).toContain('(LGPD, art. 33, II, b)');
    expect(politica).toContain('O Clarevo guarda no aparelho só o identificador dessa chave; a biometria nunca sai do aparelho, e nada disso vai para o servidor.');
    const dias = ['zero', 'Um', 'Dois', 'Três'][TRIAL_NOTICE_DAYS_BEFORE];
    expect(politica).toContain(`${dias} dias antes do fim do teste grátis, enviamos um único e-mail de serviço`);
    expect(politica).toContain('em até 3 dias úteis depois de sabermos que ele atingiu dados pessoais');
    expect(termos).toContain(`válido por ${INVITE_VALID_DAYS} dias`);
  });

  it('o foro é o do domicílio de quem consome (CDC, art. 101, I) e a seção 15 dá a empresa, o CNPJ e o endereço', () => {
    expect(secao(termos, '14. Lei aplicável e foro')).toContain('foro do seu domicílio (Código de Defesa do Consumidor, art. 101, I)');
    const s15 = secao(termos, '15. Contato');
    for (const t of ['Empresa: [RAZÃO SOCIAL], CNPJ [CNPJ].', 'Endereço: [ENDEREÇO].', 'Suporte: [E-MAIL DE SUPORTE].', 'Privacidade: [E-MAIL DE PRIVACIDADE].']) expect(s15, t).toContain(t);
  });
});
