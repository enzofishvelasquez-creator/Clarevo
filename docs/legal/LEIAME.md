Preparado pela equipe do Clarevo. Não é parecer jurídico.

# Textos jurídicos do Clarevo

04/12/2026 (D-138). Esta pasta reúne os textos jurídicos do Clarevo e os documentos de apoio. Os Termos de Uso, a Política de Privacidade e a página de exclusão de conta estão fechados na **Versão 2**, para o lançamento só na web (D-136), e são publicados sem a revisão jurídica prévia, por decisão do Enzo (D-138). Quando a revisão acontecer, ela parte de `resumo-para-advogado.md`, seção q, onde cada pergunta tem a resposta adotada.

Os textos foram escritos a partir do código e das decisões do produto (`docs/00_VISAO_E_DECISOES.md`), não da memória. Onde um texto diverge do código, vale o código, e o texto é corrigido numa versão nova.

## O que é cada arquivo

| Arquivo | O que é | Vai para o site? |
|---|---|---|
| `termos-de-uso.md` | Termos de Uso, Versão 2 | Sim, `termos.html` |
| `politica-de-privacidade.md` | Política de Privacidade, Versão 2 | Sim, `privacidade.html` |
| `exclusao-de-conta.md` | Como excluir a conta e os dados, Versão 2 | Sim, `excluir-conta.html` |
| `versoes.md` | Histórico das versões, com o período de cada uma e o resumo do que mudou | Sim, `versoes.html` |
| `resumo-para-advogado.md` | O pacote da revisão jurídica: o produto, o mapa de dados, as 76 perguntas e, na seção q, a resposta adotada para cada uma em 04/12/2026 | Não |
| `pendencias-do-lancamento.md` | O que cada marcador virou e o que ainda depende do Enzo (painéis dos fornecedores e contador) | Não |
| `politica-trechos-desligados.md` | Trechos da Política dos recursos desligados (formulário de contato, Novidades por e-mail e WhatsApp), guardados para quando forem ligados | Não |
| `regra-de-acesso-a-dados.md` | Regra interna de quem da equipe acessa os dados das pessoas, em que situações e como o acesso fica registrado (item B5 e pergunta 14) | Não |
| `empresas-pontos-do-contrato.md` | Cláusulas essenciais para o contrato com as empresas, cada uma com texto proposto curto | Não |
| `contrato-empresas-minuta.md` | Minuta do contrato com empresas privadas (26/10/2026), com o Anexo I de cada contrato | Não |
| `plano-de-trabalho-piloto.md` | Rascunho do plano de trabalho do acordo de cooperação técnica para o piloto de 90 dias com órgão público (26/10/2026) | Não |
| `acordo-de-socios-minuta.md` | Minuta do acordo entre as pessoas que constroem o Clarevo (26/10/2026) | Não |

As minutas (contrato com empresas, plano de trabalho e acordo de sócios) e os pontos do contrato não fazem parte da D-138 e continuam como rascunho.

## Convenções dos textos publicados

- **Marcadores de dados.** `[RAZÃO SOCIAL]`, `[CNPJ]`, `[ENDEREÇO]`, `[E-MAIL DE PRIVACIDADE]`, `[E-MAIL DE SUPORTE]`, `[DOMÍNIO]` e `[DATA DE VIGÊNCIA]` são trocados pelos valores de `site/dados-da-empresa.json` na geração do site. Os valores reais nunca são escritos nos textos. A razão social entra como "a empresa [RAZÃO SOCIAL]" (nunca "a [RAZÃO SOCIAL]", que viraria "a CLAREVO") e o endereço numa linha própria, "Endereço: [ENDEREÇO].".
- **Sem marca de rascunho.** Os textos publicados não têm `[A DEFINIR: ...]`, `[PROPOSTA: ...]`, `[A RETIRAR]`, a frase de rascunho nem texto de proposta ("Proposta:", "proposta, ainda sem confirmação"). Uma dúvida nova vai para o resumo ou para as pendências, nunca para o texto publicado. O teste `packages/core/test/textos-legais.test.ts` confere.
- **Redação.** Português do Brasil, marca no masculino ("o Clarevo", D-134, conferido por `marca-masculina.test.ts`), pessoas em linguagem neutra, frases curtas, sem travessão e sem a expressão proibida em `CLAUDE.md`. Os textos podem citar leis. Não prometem nada que o produto não faça.
- **Preços.** Os únicos valores em reais estão na seção 12 dos Termos e são os de `packages/core/src/plano-precos.ts`; o teste recusa diferença. Mudar o preço muda os Termos, com o aviso de 30 dias.
- **Prazos.** Cada prazo que aparece em mais de um lugar tem uma fonte só: o do suporte, "até 2 dias úteis", em `prazoDeResposta` (`scripts/site/config.js`); o dos pedidos sobre dados, 15 dias, em `PRAZO_DOS_PEDIDOS_DE_DADOS`; os do teste grátis, da desistência, do Pix e do aviso de mudança, no núcleo (`packages/core/src`). O teste confere cada um.
- **Versão.** A linha 3 dos três textos diz "Versão N. Vigência: [DATA DE VIGÊNCIA]." Uma versão nova muda o número nos três textos, ganha uma entrada em `versoes.md`, com o resumo do que mudou, e muda o número no código: `LEGAL_LATEST_VERSION` (`packages/core/src/aceite.ts`), junto com a migração de `clarevo_legal_max_version()`. A Versão 2 tem duas datas, marcadas no dia do lançamento: `LEGAL_V2_NOTICE_ON` (o aviso: o cadastro passa a aceitar a 2, e quem já tem conta vê no app o aviso com os links, sem travar nada; a equipe manda o e-mail) e `LEGAL_V2_EFFECTIVE_ON` (a vigência, pelo menos 30 dias depois: quem já tem conta aceita a 2 no app, no primeiro acesso, depois da migração 0057, aplicada nesse dia). A migração 0055 já deixa o banco aceitar a 2, com a vigente em 1 até a 0057. A ordem está em `docs/05_SUPABASE.md` (passos 12av a 12ax).

## Como os textos viram páginas do site

O script `scripts/gerar-site.js` lê os quatro textos publicados e gera as páginas do site. O resumo, as pendências, este LEIAME, a regra de acesso, os pontos do contrato e as minutas não vão ao site.

`node scripts/gerar-site.js --final` só grava o site se ele estiver pronto para publicar. Ele recusa (código 1, com a lista do que falta) marcador sem valor em `site/dados-da-empresa.json`, `[A DEFINIR]`, `[PROPOSTA]`, `[A RETIRAR]`, a frase de rascunho, texto de proposta, travessão, a expressão proibida, título fora de ordem, link interno quebrado e o retrato dos indicadores com mais de 7 dias. Sem `--final`, o script gera a prévia: enquanto um marcador estiver sem valor, a página leva a faixa "Versão preliminar, em revisão", fica com `noindex` e fora do sitemap.

Em 04/12/2026, com uma cópia dos dados em que só a data de vigência recebeu um valor de teste, o `--final` recusou um único ponto: o retrato dos indicadores, com 16 dias. Nenhum texto jurídico foi recusado.

## Regra de publicação (D-138)

- O Enzo publica os textos sem a revisão jurídica prévia (decisão D5 de 04/12/2026), um risco aceito por ele; a revisão é recomendada em até 90 dias depois da publicação. A revisão confirma ou corrige as respostas da seção q do resumo, e o que ela mudar entra numa versão nova.
- No dia da publicação, o Enzo preenche `DATA DE VIGÊNCIA` e o endereço do cartão CNPJ em `site/dados-da-empresa.json` (decisão D1), atualiza o retrato dos indicadores e roda o `--final`. Antes disso, faz as conferências de `pendencias-do-lancamento.md`, seção C.
- Quem já tem conta aceita a Versão 2 no app, no primeiro acesso a partir da vigência (decisão D6). Contas novas aceitam no cadastro.
- Depois da publicação, toda mudança nos textos vira versão nova, com o aviso de 30 dias.

## Quando o produto mudar, os textos mudam

Os textos descrevem o que o produto faz. Se uma destas coisas mudar, atualize o texto numa versão nova e registre a mudança em `docs/00_VISAO_E_DECISOES.md`:

- o que é guardado, ou por quanto tempo (tabelas, `record_operations`, a rotina que apaga de vez, o registro de acesso);
- a exclusão de conta (`delete_my_account`, `packages/core/src/deletion.ts`);
- o que a empresa vê (`licenses`, `packages/core/src/company.ts`);
- Família e espaço Negócio: papéis, convites e o que fica de quem sai (`packages/core/src/family.ts`);
- a assinatura: preços, períodos, teste grátis, Pix, cancelamento e desistência (`plano-precos.ts`, `plano.ts`, `docs/39_ASAAS.md`);
- um fornecedor novo ou um país novo de tratamento (Política, seção 8);
- as lojas de aplicativos (`STORE_APPS`): a Política promete ser atualizada antes de o Clarevo ter app numa loja;
- o formulário de contato, as Novidades por e-mail ou o WhatsApp, se forem ligados: os trechos guardados em `politica-trechos-desligados.md` voltam ao texto, revistos;
- o texto do cadastro, de "Privacidade e termos" em Conta e de "Quem vê estes dados?" (`packages/core/src/legal.ts`), que precisa dizer o mesmo que a Política, seção 7.

## Verificação feita

Em 04/12/2026 (D-138): `textos-legais.test.ts` confere nos quatro textos a ausência de marca de rascunho, a versão, os preços, os prazos, os nomes dos botões, o registro de acesso, o foro e o contato; `marca-masculina.test.ts` confere o masculino nos textos e nas páginas geradas; o `--final` foi rodado numa pasta de rascunho. O que depende de painel de fornecedor ou do contador não foi conferido neste ambiente e está em `pendencias-do-lancamento.md`, seção C.
