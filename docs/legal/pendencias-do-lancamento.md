# Pendências dos textos legais para o lançamento (04/11/2026)

O site só sai da "versão preliminar" quando `node scripts/gerar-site.js --final` passa. Em 16/11/2026 ele recusa por **69 marcadores**, com o endereço e o responsável pelo canal já preenchidos; antes eram **72 marcadores** (05/11/2026, depois da A1, A2, A4 a A11 (a A10 em parte), A14, A15 e A16; eram 103 antes da seção de preço e da seção da assinatura, em 04/11/2026) na política de privacidade, nos termos de uso e na página de exclusão de conta, mais as frases de rascunho e as duas seções de formulários desligados. Este documento separa os marcadores em quatro grupos, para cada um ir a quem decide. O resumo para o advogado (`resumo-para-advogado.md`, perguntas 1 a 46) continua valendo; aqui está o que falta **no texto**.

## A. Decisões do Enzo (produto), com a recomendação da equipe

**Aprovadas em 04/11/2026 (D-083)**, com a A3 trocada pela assinatura paga.

O advogado confere depois; se o Enzo aprovar, a equipe troca os marcadores pelo texto e implementa o que for do app.

| # | Marcador (onde) | Recomendação |
|---|---|---|
| A1 | Forma do aceite e registro da versão e da data (termos, política) | Manter a frase acima de "Criar conta" (sem caixa de seleção) e **passar a registrar no banco a versão dos termos e da política aceita e a data**, no cadastro e a cada versão nova. A equipe implementa |
| A2 | Forma da declaração de idade (termos, política, P-002) | A mesma frase do cadastro: "ao criar a conta, você confirma ter 18 anos ou mais" |
| A3 | O que o plano inclui e se haverá cobrança (termos, P-005) | **Substituída pela D-083 (04/11/2026):** a Clarevo é paga, R$ 29,90 por mês, com 14 dias grátis sem cartão; depois, só ver e exportar. Os termos ganham a seção de preço, pagamento, renovação, cancelamento e arrependimento (CDC, art. 49), e a política, os serviços de pagamento (Apple, Google e o da web). Vai ao advogado |
| A4 | Compromisso de disponibilidade (termos) | Sem compromisso formal: "fazemos o possível para o app funcionar sem interrupções e avisamos as manutenções planejadas" |
| A5 | Prazo e forma do aviso de mudança dos termos e da política (termos, política) | Aviso **30 dias antes**, no app e por e-mail; mudança que reduza direitos pede novo aceite no app. A equipe faz o aviso no app |
| A6 | Regras de suspensão e de encerramento por descumprimento (termos) | Só por uso que ponha outras pessoas ou o serviço em risco ou por descumprimento grave; aviso por e-mail com **10 dias** para a pessoa responder e exportar os dados, salvo risco imediato ou ordem legal |
| A7 | Prazo para apagar de vez o que foi marcado como excluído (P-010, política, exclusão) | **6 meses** |
| A8 | Contas sem uso (política) | Não apagar contas por inatividade no lançamento; revisar em 2027 |
| A9 | Apagar ao sair da conta (política, seção 9) | **Sim**: ao sair, o app apaga do aparelho as preferências e memórias da conta (hoje ficam até excluir a conta). A equipe implementa |
| A10 | Encarregado de dados (política) | Manter o canal privacidade@clarevo.app.br e indicar o Enzo como responsável pelo canal; o advogado confirma se a Clarevo é agente de pequeno porte, que a Resolução CD/ANPD nº 2/2022 dispensa de nomear encarregado |
| A11 | Backup automático do Android (política) | Já decidido em 03/11/2026: desligado (`allowBackup: false`). A equipe troca o marcador pelo texto |
| A12 | Endereço publicado (todas as páginas) | O endereço do cartão CNPJ. Se for residencial, perguntar ao advogado se basta publicar cidade e UF com os e-mails |
| A13 | Data de vigência (política, termos, exclusão) | O dia da publicação final |
| A14 | Seções 3.6 (contato pelo site) e 3.7 (Novidades por e-mail) | Os dois formulários ficam **desligados** no lançamento: a equipe tira as duas seções e os trechos ligados a elas (Resend do formulário, Brevo) do texto publicado e guarda num arquivo à parte, para quando ligar |
| A15 | Seção 3.10 (WhatsApp) e trechos da Meta | O WhatsApp fica fora no lançamento (`docs/36`): a equipe tira a seção e os trechos da Meta do texto publicado e guarda à parte |
| A16 | Versões anteriores da política | Ficam publicadas no site, numa página de versões, em vez de "mediante pedido" |

## B. Advogado

| # | Assunto | Marcadores |
|---|---|---|
| B1 | Bases legais de cada uso (seção 6 da política): cadastro, registros, Família, empresa, "Como você conheceu a Clarevo?", contagens da equipe, Telegram, funções do aparelho | 9 |
| B2 | Fornecedores: papel (operador ou não), país, contrato e transferência internacional (LGPD, art. 33) de Supabase, Cloudflare, Resend, Zoho, Expo, Apple, Google e Telegram | 10 |
| B3 | Registros de acesso (Marco Civil da Internet, art. 15): o que guardar, onde e por quanto tempo | 2 |
| B4 | Incidente de segurança (LGPD, art. 48): prazo e forma de comunicar | 1 |
| B5 | Regra interna de quem da equipe acessa dados e em que situações, com registro desses acessos. **Rascunho em 16/11/2026:** `regra-de-acesso-a-dados.md`, para o advogado conferir | 2 |
| B6 | Pedido de autoridade: procedimento e aviso à pessoa | 1 |
| B7 | Pedidos do titular: como confirmar a identidade (proposta: responder ao e-mail cadastrado, sem pedir documento) | 2 |
| B8 | Cláusula de limitação de responsabilidade compatível com o CDC (termos) | 1 |
| B9 | Categoria e descrição livre frente aos dados sensíveis da LGPD | 1 |
| B10 | Guarda por obrigação legal e defesa de direitos | 2 |
| B11 | Telegram (pergunta 45), Inova Simples nas lojas (pergunta 46) e assinatura paga (pergunta 47: arrependimento nas lojas, renovação, preço, só leitura, Plano Família, tributos e nota fiscal) | 7 |
| B12 | Tirar as frases "Rascunho preparado pela equipe... Não é parecer jurídico" depois da revisão | 3 |
| B13 | Rodada de 20 a 26/11/2026 (`resumo-para-advogado.md`, seção m, perguntas 63 a 72): plano anual nos Termos e na Política, arrependimento e cancelamento do anual, Espaço Negócio, Plus, endereço publicado, prazo de resposta, perguntas frequentes, rodapé, Decreto do SAC e venda na web antes das lojas. **Bloqueiam a abertura da venda na web: 63, 64, 65, 67, 71 e 72**; 68, 69 e 70 vêm antes de publicar o site, com saída provisória (tirar o trecho); a 66 espera a abertura do Plus | Nenhum novo: a redação proposta está nas perguntas, e os textos publicados não mudaram |
| B14 | Rodada de 27/11/2026 (`resumo-para-advogado.md`, seção n, perguntas 73 e 74): o aviso único de fim do teste por e-mail e a desistência em 7 dias pela web, os dois prontos e desligados; e o registro de que o site entrou no Google com os textos legais fora da busca. **A 74 bloqueia, junto com a 64, a abertura da venda na web; a 73 bloqueia só ligar o aviso** | Nenhum novo: a redação proposta está nas perguntas, e os textos publicados não mudaram |
| B15 | Marca no masculino (D-134, 30/11/2026; `resumo-para-advogado.md`, seção o, pergunta 75): aplicar "o Clarevo", com a concordância, nos Termos, na Política, na página de exclusão de conta e no histórico de versões, junto da versão final. Só mudança de redação. Até lá, o teste `marca-masculina.test.ts` deixa essas quatro páginas de fora; quando o texto final chegar no masculino, a conferência da exceção falha de propósito e a exceção sai. | Nenhum novo: é só redação, e os textos publicados ainda não mudaram |
| B16 | Lançamento só pela web (D-136, 02/12/2026; `resumo-para-advogado.md`, seção p, pergunta 76): como ficam nos Termos, na Política e na exclusão de conta os trechos que citam a App Store, o Google Play e o RevenueCat, e uma frase sobre a trava por biometria na web. | A versão final dos textos para o lançamento |

## C. Conferência em painel (Enzo, uns 15 minutos; a equipe manda o roteiro)

| # | O quê | Onde |
|---|---|---|
| C1 | Prazo das cópias de segurança (no plano Pro, previsto em 7 dias) | Supabase, Database, Backups |
| C2 | Prazo de guarda dos registros de envio e país | Resend, configurações da conta |
| C3 | País do tratamento da caixa de e-mail (conta criada em zoho.com) | Zoho Mail, dados da conta |
| C4 | Se a hospedagem define cookie e onde processa os acessos; Web Analytics desligado | Cloudflare, projetos `clarevo`, `clarevo-demo` e `clarevo-site` |
| C5 | Se a Cloudflare fica na frente do Supabase (lista de suboperadores) | Página de suboperadores do Supabase |
| C6 | O que o componente de leitura de código do Google (ML Kit) envia | Documentação do ML Kit (a equipe lê, se a rede deixar) |

## D. Equipe (sem depender de ninguém, depois das decisões A)

1. Registro da versão aceita dos termos e da política e da data (A1), com migração e testes. **Feito em 05/11/2026** (migração 0024, aviso de aceite no app, termos e política sem os marcadores da A1, A2 e A5). Aplicada em produção no mesmo dia.
2. Aviso de mudança dos textos no app (A5). **Feito em 05/11/2026:** aviso no Resumo enquanto a próxima versão anunciada (`LEGAL_NEXT`, em `packages/core/src/aceite.ts`) não vale, com o link para a página de versões; o novo aceite aparece quando a versão nova passa a valer. O e-mail aos usuários é mandado pela equipe.
3. Apagar do aparelho as preferências da conta ao sair (A9). **Feito em 05/11/2026**, com a política (seção 9) e a A11 no texto.
4. Tirar do texto publicado as seções do que está desligado (A14, A15) e guardar à parte. **Feito em 05/11/2026:** saíram as seções 3.6, 3.7 e 3.10 e os trechos ligados a elas (guardados em `politica-trechos-desligados.md`); as seções seguintes foram renumeradas (3.6 a 3.9).
5. Página de licenças de código aberto (termos, seção de propriedade intelectual): lista gerada dos pacotes que vão no app, publicada no site e com link no app. **Feito em 05/11/2026:** `node scripts/gerar-licencas.js` grava `site-src/licencas.json` (620 pacotes, do package-lock.json), publicada como `licencas.html`, com link no rodapé, nos termos e em Conta ("Privacidade e termos"); o teste do site confere se a lista está em dia.
6. Página de versões anteriores da política (A16). **Feito em 05/11/2026** (`docs/legal/versoes.md`, publicada como `versoes.html`, com link no rodapé e na política).
7. Trocar os marcadores decididos pelo texto e rodar o `--final`. **Em 05/11/2026:** trocados os da A1, A2, A4, A5, A6, A8, A9, A11, A14, A15 e A16 (A10 ficou só com o nome de quem responde pelo canal e a confirmação do advogado). A A7 também, com a rotina que apaga de vez (migração 0025, aplicada em produção e agendada pelo pg_cron em 05/11/2026, docs/05 passo 12o). Faltam a A12 (endereço) e a A13 (data de vigência, no dia da publicação). **Em 16/11/2026:** o Enzo informou que o endereço do cartão CNPJ é residencial, e o site publica só "Rio de Janeiro, RJ" até o advogado dizer se basta (A12, em `site/dados-da-empresa.json`) e o nome que responde pelo canal (A10, Enzo Velasquez); da A10 fica só a confirmação do advogado sobre o pequeno porte.
