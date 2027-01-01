# Pendências dos textos jurídicos para o lançamento

**Situação em 04/12/2026 (D-138).** Os Termos de Uso, a Política de Privacidade, a página de exclusão de conta e a página de versões estão fechados na Versão 2. Todos os itens das seções A, B e D abaixo foram fechados em 04/12/2026, na D-138, com a resposta adotada na última coluna. O Enzo decidiu publicar sem a revisão jurídica prévia (decisão D5): os itens que eram do advogado foram fechados pela equipe com a resposta mais protetora para quem usa o Clarevo, e a revisão, quando houver, confirma ou corrige pelo `resumo-para-advogado.md`, seção q.

Nos textos, sobram só os marcadores de dados, trocados na geração do site. Com `site/dados-da-empresa.json` como está, falta um valor: `DATA DE VIGÊNCIA`, que o Enzo preenche no dia da publicação (decisão D4). Com uma data de teste, o `node scripts/gerar-site.js --final` recusou em 04/12/2026 só o retrato dos indicadores (16 dias; o limite é 7), que se atualiza no dia com `--atualizar-indicadores`. O que ainda depende do Enzo, fora do texto, está na seção C.

Histórico: em 04/11/2026 eram 103 marcadores; em 05/11/2026, 72; em 16/11/2026, 69; em 26/11/2026, 60 `[A DEFINIR]` e 17 `[PROPOSTA]`; em 04/12/2026, nenhum.

## A. Decisões do Enzo (produto)

| # | Assunto | Situação em 04/12/2026 (D-138) |
|---|---|---|
| A1 | Forma do aceite e registro da versão e da data | Feita em 05/11/2026 (migração 0024). A Versão 2 pede novo aceite no app, no primeiro acesso a partir da vigência (decisão D6), com o aviso pelo menos 30 dias antes. Pronto no código: a migração 0055 deixa o banco aceitar a 2 (a vigente continua 1); no dia do lançamento, marcam-se `LEGAL_V2_NOTICE_ON` e `LEGAL_V2_EFFECTIVE_ON` (`packages/core/src/aceite.ts`) e a mesma data na 0057, aplicada no dia da vigência (`docs/05_SUPABASE.md`, 12av a 12ax) |
| A2 | Declaração de idade | Feita: a frase do cadastro (Termos, seção 3; Política, seção 14) |
| A3 | Cobrança | Fechada: Termos, seção 12, com os planos Individual e Família, mensal e anual, os preços de `plano-precos.ts`, o teste de 14 dias, a assinatura durante o teste, o cartão com renovação, o Pix sem renovação, a mudança de preço, o cancelamento, a desistência e o Plano Família. Política, seções 3.9 e 8, com o Asaas |
| A4 | Disponibilidade | Feita: sem compromisso formal, com aviso das manutenções planejadas (Termos, seção 8) |
| A5 | Aviso de mudança | Feita: 30 dias, no app e por e-mail; mudança que reduza direitos pede novo aceite (Termos, seções 8 e 12; Política, seção 15). Novo: devolução proporcional para quem não concorda durante um período pago, e devolução do período pago se o serviço acabar |
| A6 | Suspensão e encerramento | Feita: só por risco ou descumprimento grave, com 10 dias de aviso, salvo risco imediato ou ordem legal (Termos, seções 4 e 11) |
| A7 | Apagar de vez o que foi excluído | Feita: 6 meses, pela rotina diária (Política, seção 11) |
| A8 | Contas sem uso | Feita: o Clarevo não apaga contas por falta de uso (Política, seção 11) |
| A9 | Apagar ao sair da conta | Feita (Política, seção 9) |
| A10 | Encarregado | Fechada: o Enzo é o encarregado (decisão D10), pelo e-mail de privacidade (Política, seção 1). Falta o ato de nomeação por escrito (seção C) |
| A11 | Backup automático do Android | Sem objeto: o lançamento é só na web (D-136), e a Política não fala de app de celular |
| A12 | Endereço publicado | Fechada (decisão D1): o endereço do cartão CNPJ, publicado. Os três textos dizem "Endereço: [ENDEREÇO]." Falta o valor em `site/dados-da-empresa.json`, que hoje diz só "Rio de Janeiro, RJ" (seção C) |
| A13 | Data de vigência | Fechada (decisão D4): o marcador fica até o dia da publicação |
| A14 | Formulário de contato e Novidades por e-mail | Feita: desligados, fora do texto, guardados em `politica-trechos-desligados.md` |
| A15 | WhatsApp | Feita: fora do lançamento e do texto, guardado à parte |
| A16 | Versões anteriores | Fechada com ajuste: `versoes.md` publica o período e o resumo de cada versão; o texto completo de uma versão anterior é enviado a pedido, pelo e-mail de privacidade, em até 15 dias. O texto da Versão 1 tinha marcadores de rascunho e não pode ser publicado como página |

## B. Itens que eram do advogado (fechados pela equipe, decisão D5)

| # | Assunto | Situação em 04/12/2026 (D-138) |
|---|---|---|
| B1 | Bases legais | Fechada: Política, seção 6, uma base para cada uso. Contrato (art. 7º, V) para conta, registros, Família, Negócio, benefício, Telegram, assinatura e e-mails do serviço; obrigação legal (art. 7º, II) para o registro de acesso e o documento fiscal; legítimo interesse (art. 7º, IX) para segurança, histórico da Família, e-mail do convite da empresa, pergunta de origem, contagens, nível e estatísticas do site; exercício regular de direitos (art. 7º, VI) para ordem judicial e mensagens ao suporte |
| B2 | Fornecedores e transferência internacional | Fechada: Política, seção 8, com Supabase, Cloudflare, Resend, Zoho, Asaas e Telegram, o país e a base da transferência (art. 33, II, b, e IX). Expo, Apple, Google, RevenueCat e Sentry saíram, porque não recebem dados no lançamento só na web. Falta guardar os contratos de tratamento (seção C) |
| B3 | Registro de acesso (Marco Civil, art. 15) | Fechada: o Clarevo guarda o identificador da conta, o IP e a data e a hora (UTC) a cada abertura do app, no máximo uma vez por hora em cada IP, por 6 meses (ou mais, só o que uma autoridade pedir para preservar), também depois da exclusão da conta, só para a lei e ordem judicial (Política, seções 3.5, 11 e 13; exclusão de conta). Depende de o registro estar no ar na vigência (seção C) |
| B4 | Incidente de segurança | Fechada: aviso à ANPD e às pessoas afetadas em até 3 dias úteis, com registro de cada incidente por pelo menos 5 anos (Política, seção 13) |
| B5 | Acesso da equipe | Fechada: quatro situações (pedido da pessoa, lei ou ordem judicial, incidente ou uso de risco, falha técnica), sempre o mínimo (Política, seção 7; `regra-de-acesso-a-dados.md`). A Política também diz o que a equipe vê no painel do Asaas (seção 3.9) |
| B6 | Pedido de autoridade | Fechada: só os dados exigidos, depois de conferir a validade, com aviso à pessoa quando a lei permitir (Política, seção 7) |
| B7 | Identidade nos pedidos | Fechada: resposta ao e-mail cadastrado; documento só se houver dúvida séria, apagado depois (Política, seção 12; exclusão de conta) |
| B8 | Responsabilidade | Fechada: o Clarevo responde nos termos da lei e do CDC, inclusive pelos fornecedores que escolhe; nada limita direito garantido por lei (Termos, seção 9) |
| B9 | Dados sensíveis em categoria e descrição | Fechada: Política, seção 3.2. O Clarevo não pede dado sensível; o que a pessoa escrever em categoria, subcategoria ou descrição é tratado só para mostrar os registros a ela e a quem ela deu acesso |
| B10 | Guarda por obrigação legal | Fechada: só o mínimo, pelo tempo necessário (Política, seção 11, último item) |
| B11 | Telegram, Inova Simples nas lojas e assinatura paga | Fechada: Telegram na Política, seção 3.8, com a transferência por iniciativa da pessoa (art. 33, IX); Inova Simples nas lojas sem objeto (sem lojas); assinatura nos Termos, seção 12. Tributos: os Termos dizem que o preço é o valor total, sem acréscimo, e que cada pagamento tem o documento fiscal; o resto é do contador (decisão D2, seção C) |
| B12 | Frases de rascunho | Feita: saíram dos quatro textos publicados, deste documento, do LEIAME e do resumo |
| B13 | Perguntas 63 a 72 | Fechadas: `resumo-para-advogado.md`, seção q |
| B14 | Perguntas 73 e 74 | Fechadas: o aviso de fim do teste (Política, seção 3.9) e a desistência pelo botão "Desistir e receber de volta" (Termos, seção 12) |
| B15 | Marca no masculino | Feita: "o Clarevo" nos quatro textos e nas páginas geradas; a exceção do teste `marca-masculina.test.ts` saiu |
| B16 | Lojas e RevenueCat | Fechada: saíram dos textos. A Política diz que o Clarevo não tem app nas lojas e será atualizada antes, se passar a ter (seção 2), e explica "Pedir biometria ao abrir" no navegador (seção 9). **Antes de publicar um app nas lojas:** o app do celular precisa fazer o mesmo registro de acesso da versão web (a chamada `log_app_access` ao abrir e ao voltar para o app, pelo `AppState`; hoje só a versão web chama, em `apps/app/src/components/access-log.tsx`), para a frase da Política sobre o registro (seção 3.5, "abre o app ou volta a ele") valer também lá; e a Política precisa ser atualizada antes, como diz a seção 2, com o aviso de mudança (seção 15) |

## C. O que ainda depende do Enzo

Estes pontos não mudam o texto, mas o texto afirma algo que só fica verdadeiro com eles. Cada um diz onde conferir.

| # | O quê | Onde | Trecho que depende |
|---|---|---|---|
| C1 | Cópias de segurança diárias, guardadas por 7 dias (exige o plano Pro). Em 30/12/2026 o projeto estava no plano Free, sem nenhuma cópia | Supabase, Database, Backups | Política, seção 11; exclusão de conta |
| C2 | Registro de auditoria da autenticação: se guarda IP e por quanto tempo | Supabase, Authentication, Logs, e a tabela `auth.audit_log_entries` | Política, seção 3.5; exclusão de conta. Recomendação: apagar o que passar de 6 meses |
| C3 | Resend: prazo dos registros de envio, região de São Paulo e rastreamento de abertura e de cliques desligado | Resend, configurações do domínio e da conta | Política, seções 3.9 e 8 |
| C4 | Zoho: país do data center das caixas | Zoho Mail, dados da organização | Política, seção 8 |
| C5 | Cloudflare: cookies técnicos de segurança, Web Analytics desligado, Rocket Loader e Email Obfuscation desligados | Cloudflare, zona do domínio e projetos do Pages | Política, seção 10 |
| C6 | Supabase: lista de suboperadores (a Cloudflare na borda) | Página de suboperadores do Supabase | Política, seção 8 |
| C7 | Contratos de tratamento (DPA) de Supabase, Cloudflare, Resend e Zoho, guardados em PDF, e se trazem as cláusulas-padrão da ANPD; contrato do Asaas | Painel ou site de cada fornecedor | Política, seção 8, "Transferência internacional" |
| C8 | Asaas em produção: recibo por e-mail ligado, sem cobrança por SMS; o que o painel mostra à equipe | Asaas, notificações e cobranças | Política, seção 3.9 |
| C9 | Documento fiscal a cada pagamento (NFS-e) e o preço como valor total | Contador e Asaas, notas fiscais | Termos, seção 12; Política, seção 3.9 |
| C10 | Resposta automática em suporte@ e privacidade@, confirmando o recebimento (também do pedido de desistência pelo suporte) | Zoho Mail, regras de resposta | Termos, seções 12 e 13 |
| C11 | Ato de nomeação do encarregado, por escrito e datado | Documento interno da empresa | Política, seção 1 |
| C12 | Endereço do cartão CNPJ em `ENDEREÇO` e a data em `DATA DE VIGÊNCIA` | `site/dados-da-empresa.json`, no dia | Os três textos e o site |
| C13 | Ligar o e-mail de fim do teste antes de o primeiro teste terminar depois da vigência | Roteiro de `docs/53`, seção 4 | Política, seção 3.9; Termos, seção 13 |
| C14 | Ligar a desistência pelo botão junto com a compra (`WITHDRAWAL_OPEN` antes ou junto de `SUBSCRIBE_OPEN`) | Código, com os testes do sandbox do Asaas | Termos, seção 12 |
| C15 | Marcar o início da cobrança no dia da vigência ou depois | Supabase, SQL Editor | Termos, seção 12, "Teste grátis" |
| C16 | Registro de acesso no ar na vigência, sem leitura pelo app. A migração 0052 está em produção, conferida e testada em 30/12/2026: abrir a versão web gravou o acesso, com o IP (`docs/05_SUPABASE.md`, "Estado em produção") | Código e migração | Política, seções 3.5 e 13 |
| C17 | Conferir as desistências pendentes pelo menos a cada dia útil, para cumprir "até 5 dias úteis" | Consulta de `docs/39` | Termos, seção 12, "Como desistir" |
| C18 | Apagar as mensagens das caixas de suporte e de privacidade com mais de 5 anos | Zoho Mail, uma vez por ano | Política, seções 3.11 e 11 |

## D. Equipe

1. Registro da versão aceita e da data (A1). Feito em 05/11/2026 (migração 0024). Para a Versão 2: a migração 0055 (a qualquer momento) deixa o banco aceitar a 2, com a vigente em 1; do dia do aviso (`LEGAL_V2_NOTICE_ON`) em diante, o cadastro aceita a 2; no dia da vigência (`LEGAL_V2_EFFECTIVE_ON`), a migração 0057 sobe a vigente para 2, e quem já tem conta aceita a 2 no primeiro acesso.
2. Aviso de mudança dos textos no app (A5). Feito em 05/11/2026; para a Versão 2, o aviso no Resumo vale do dia do aviso até a véspera da vigência, com os links dos textos novos (`LEGAL_NEXT`, das duas datas, em `packages/core/src/aceite.ts`). O e-mail de aviso a quem usa o Clarevo é mandado pelo Enzo no dia do aviso (o texto e a consulta dos endereços estão em `docs/05_SUPABASE.md`, logo depois de "A ordem da Versão 2").
3. Apagar do aparelho as preferências da conta ao sair (A9). Feito em 05/11/2026.
4. Tirar do texto publicado as seções do que está desligado (A14, A15). Feito em 05/11/2026.
5. Página de licenças de código aberto. Feita em 05/11/2026 (`node scripts/gerar-licencas.js`, `licencas.html`).
6. Página de versões (A16). Feita em 05/11/2026 e refeita em 04/12/2026 com a Versão 2.
7. Trocar os marcadores pelo texto e rodar o `--final`. Feito em 04/12/2026 (D-138): nenhum `[A DEFINIR]`, `[PROPOSTA]` ou `[A RETIRAR]` nos textos publicados; sobram só os marcadores de dados. O teste `textos-legais.test.ts` impede que voltem.
