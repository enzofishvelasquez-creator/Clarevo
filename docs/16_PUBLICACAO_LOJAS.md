# Clarevo · Publicação nas lojas (Apple e Google)

> **Parado desde a D-136 (02/12/2026):** o lançamento é só pela web. Este passo a passo vale para quando o Enzo decidir publicar nas lojas.

19/10/2026, Ciclo R (D-060 item 1, `docs/00`). Passo a passo para Enzo publicar o app no iPhone e no Android, o que já está pronto no repositório, o que falta e as decisões que só ele toma. Tudo o que não depende de conta de desenvolvedor, de cobrança nem de segredo foi feito neste ciclo. **Nada aqui foi publicado nem enviado a loja alguma**, e nenhuma chave, senha ou identificador de conta foi escrito no repositório: onde a loja pede um identificador, o campo está vazio para Enzo.

**Como ler as fontes.** Valores e regras das lojas só entram com fonte oficial e data de consulta. O que não pôde ser lido na fonte (a rede desta sessão não abriu `support.google.com`, `docs.expo.dev` nem `play.google.com`) aparece como "conferir na página oficial". Fontes lidas em 19/10/2026: páginas de ajuda do App Store Connect e do programa de desenvolvedores em `developer.apple.com` (inscrição, especificações de captura, propriedades da ficha, classificação etária, privacidade, TestFlight, criação do app, exportação de criptografia, App Review Guidelines); `developer.android.com` (ícone do Google Play e categorias de "Segurança dos dados"); a documentação do Expo no GitHub (`raw.githubusercontent.com/expo/expo`, páginas de envio ao Google Play, versões do app e variáveis de ambiente); os tipos e o esquema instalados (`@expo/config-types` 57.0.2 e `@expo/eas-json` 25.2.0).

## 1. Resumo

**Lista do primeiro build, atualizada em 05/11/2026: `docs/40_PRIMEIRO_BUILD.md`** (o que a equipe conferiu sem as contas, o que falta antes do primeiro build e o que conferir no aparelho). Nessa conferência, a câmera estava bloqueada no app do celular desde a foto das metas (D-077) e foi corrigida; ver a seção 8.

| | Estado |
|---|---|
| Configuração de build (`apps/app/eas.json`, `apps/app/app.json`, `apps/app/app.config.js`) | Pronta e validada (seção 8), sem nenhum identificador de conta. Nunca rodou um build de verdade: o primeiro é do Enzo. O perfil `preview-widget` (D-063 item 3) liga o widget da tela inicial só para teste (`docs/21`) |
| Ícones e abertura | Prontos, gerados por `scripts/gerar-icones.js` a partir de `docs/marca/` (seção 6) |
| Capturas das lojas | Prontas, 6 capturas com frase de benefício em 3 tamanhos (`loja-1-resumo.png` a `loja-6-privacidade.png`, refeitas em 25/11/2026, D-125, sem o selo "Demonstração" e com a nota "Dados fictícios"; a 6 trocada em 27/11/2026 pelo convite para a Família, mais legível), geradas por `scripts/capturas-lojas.js` com a demonstração (seção 7) |
| Ficha (pt-BR) | Pronta, com limites conferidos: `docs/lojas/ficha.md`. Campos de contato, URLs e direitos autorais: vazios para Enzo |
| Privacidade nas lojas | Roteiro pronto, derivado do código e do banco: `docs/lojas/privacidade.md`. Depende do advogado; o Sentry entra no lançamento (D-093), e as respostas de diagnóstico já dizem isso |
| Gráfico de recursos do Google Play (1024 x 500) | **Feito** (D-064): `apps/app/assets/loja/grafico-recursos-1024x500.png`, gerado por `scripts/gerar-grafico-loja.js` (seção 6) |
| Site público, política de privacidade, termos de uso, página de exclusão e suporte | Páginas prontas em `site/`, geradas por `scripts/gerar-site.js` dos textos em rascunho de `docs/legal/`, do catálogo e do guia do app e de `site-src/` (D-064 e D-065, `docs/07`, seção "Site público", e `docs/22_SITE.md`). **Nada foi publicado**: dependem da revisão do advogado, do nome legal, do CNPJ, do endereço e dos e-mails (marcadores em `site/dados-da-empresa.json`). As URLs que as lojas pedem estão na seção 3 |
| Contas Apple, Google e Expo | **Não existem.** Dependem de CNPJ, domínio e da pessoa responsável (P-006) |
| Conta de teste para a revisão | A criar (seção 5) |

## 2. Decisões que ficam com Enzo

**Aprovadas em 03/11/2026 (D-082, `docs/37_LANCAMENTO.md`, seção 3):** 1 `app.clarevo`; 2 a razão social do CNPJ; 3 contato@clarevo.app.br e `https://clarevo.app.br/suporte`; 4 `https://clarevo.app.br/privacidade` e `/termos`, depois do advogado; 5 Enzo; 6 Clarevo; 7 18+; 8 isenta (`ios.config.usesNonExemptEncryption: false` em `app.json`); 9 backup desligado (`android.allowBackup: false`); 10 declarar os 4 últimos dígitos; 11 sem Sentry no lançamento; 12 gratuito para baixar, com assinatura dentro do app desde a D-083 (linha 12 abaixo); 13 Brasil. As contas são de empresa, com o CNPJ da Clarevo e o D-U-N-S.

Nenhuma destas foi tomada pelo Claude. A coluna "Proposta" é só o que está no repositório hoje ou o que o Claude recomenda.

| # | Decisão | Proposta | O que está em jogo |
|---|---|---|---|
| 1 | **Identificador do app** (`ios.bundleIdentifier` e `android.package`) | `app.clarevo`, o que já está em `app.json`, igual nas duas lojas. Alternativas: `com.clarevo.app` ou `br.com.clarevo` | **Não muda depois de publicado.** A Apple diz que não dá para trocar o Bundle ID depois de enviar um build (`.../reference/app-information/app-information`); no Google, conferir na página oficial. O costume é o domínio ao contrário (P-006): escolher conforme o domínio que a Clarevo tiver. Trocar antes do primeiro build é só editar `app.json` |
| 2 | **Nome do desenvolvedor exibido** | Nome legal da empresa | Na Apple, quem se inscreve como organização pode usar um nome fantasia registrado, mas **só ao criar o primeiro app, e não dá para editar depois** (`.../create-an-app-record/set-your-developer-name`). No Google, é o nome público da conta: conferir |
| 3 | **E-mail de suporte e URL de suporte** | E-mail dedicado no domínio da Clarevo (P-023), sem formulário no app | A Apple exige uma URL de suporte que leve a contato real (endereço legal, e-mail ou telefone) |
| 4 | **URL da política de privacidade** (e dos termos de uso) | Páginas públicas no domínio, escritas com o advogado | Obrigatória nas duas lojas; a Apple também exige um acesso dentro do app (5.1.1(i)) |
| 5 | **Pessoa responsável pelas contas** (titular da conta Apple, "Account Holder") | Quem tem poder de assinar pela empresa | A Apple exige que a pessoa que inscreve a organização tenha autoridade legal para vinculá-la (dona ou fundador, diretoria, líder sênior ou quem recebeu autoridade por escrito): `developer.apple.com/programs/enroll/` |
| 6 | Nome do app nas lojas | "Clarevo" (alternativa: "Clarevo: controle de gastos", desde 25/11/2026, D-125; antes, "Clarevo: bem-estar financeiro") | O nome só vale para um app por localização na Apple; se estiver em uso, a Apple oferece alternativas (`.../add-a-new-app`) |
| 7 | Classificação etária (P-002) | 4+ pelo questionário; 18+ por substituição se os termos exigirem | Se o contrato de uso tem idade mínima acima da calculada, a Apple exige substituir (`.../manage-app-information/set-an-app-age-rating`) |
| 8 | Declaração de exportação de criptografia (`ITSAppUsesNonExemptEncryption`) | Escrita em `app.json` em 03/11/2026 (`ios.config.usesNonExemptEncryption: false`, aprovada). O app usa HTTPS e resumo SHA-256 | A Apple avisa que quem declara isenção responde por erro de interpretação (`.../manage-app-information/overview-of-export-compliance`). Sem a chave, o App Store Connect pergunta a cada build; depois de decidir, a chave `ios.config.usesNonExemptEncryption` em `app.json` evita a pergunta |
| 9 | Backup automático do Android (`android.allowBackup`) | Desligado em 03/11/2026 (`"allowBackup": false`, aprovado) | Com ele ligado, o Android copia os dados do app para o Google Drive da pessoa. Para um app financeiro, a recomendação é `"allowBackup": false` em `app.json`; é uma linha, mas muda o que a pessoa recebe ao trocar de celular |
| 10 | Os 4 últimos dígitos do cartão nas respostas de privacidade; compras no cartão e notas entram em "outras informações financeiras" nas duas lojas | Declarar por prudência (ou tirar o campo) | `docs/lojas/privacidade.md`, seções 1 a 3 |
| 11 | Sentry (relatório de falhas) antes do lançamento? | Instalar antes, com `sendDefaultPii` desligado (**decidido pela D-093, 11/11/2026: entra no lançamento**, `docs/46`) | Muda as respostas de diagnóstico nas duas lojas (feito em `docs/lojas/privacidade.md`) e a política |
| 12 | Preço | Gratuito para baixar, com assinatura dentro do app (D-083, D-090; `docs/42_ASSINATURA_LOJAS.md`): `clarevo_individual_mensal` a R$ 29,90 e `clarevo_familia_mensal` a R$ 69,90 por mês, e, desde a D-127, `clarevo_individual_anual` a R$ 269,90 e `clarevo_familia_anual` a R$ 629,90 por ano | A compra dentro do app pede o contrato de apps pagos da Apple e o perfil de pagamentos do Google, com conta bancária e dados fiscais da empresa (`docs/42`, seção 4) |
| 13 | Países e regiões | Brasil | |

## 3. O que já está no repositório

| Arquivo | O que é |
|---|---|
| `apps/app/eas.json` | Perfis `preview` e `production`, os dois com `CLAREVO_WIDGET=1` (widget ligado no lançamento, D-093, `docs/21`), e `preview-sem-widget` (parte do `preview` e desliga o widget, de reserva); submissão `production` |
| `apps/app/app.config.js` e `widget.config.js` | Devolvem o `app.json` sem mudar; só com `CLAREVO_WIDGET=1` acrescentam os plugins do widget (`docs/21` seção 4). Os builds `preview` e `production` não mudam |
| `apps/app/app.json` | Nome, versão 1.0.0, identificadores, `buildNumber` 1, `versionCode` 1, orientação retrato, fundo `#2457F5`, `scheme` `clarevo`, textos de permissão, permissões bloqueadas do Android |
| `apps/app/assets/images/` | `icon.png`, `android-icon-*.png` e `splash-icon.png` (gerados); `favicon.png` e `notification-icon.png` (mantidos) |
| `apps/app/assets/loja/icone-play-512.png` | Ícone da página do app no Google Play |
| `apps/app/assets/loja/grafico-recursos-1024x500.png` | Gráfico de recursos do Google Play (D-064), 1024 x 500, PNG RGB de 24 bits, sem transparência |
| `scripts/gerar-grafico-loja.js` | Desenha o gráfico em HTML no Chromium do Playwright, com o logotipo reverso oficial, a mensagem central e a frase de apoio da ficha e a captura do Resumo da demonstração |
| `site/`, `site-src/`, `scripts/gerar-site.js`, `scripts/site/` | Site público (`clarevo-site`): início, o app, para empresas, Aprender, Novidades, Ajuda, segurança, sobre, suporte, privacidade, termos e excluir conta, sem cookies nem recurso de fora (o único JavaScript é a busca da Ajuda). Mapa e manual em `docs/22_SITE.md`; passo a passo e publicação em `docs/07` |
| `packages/core/test/site.test.ts` | Teste do site (conversor de Markdown, páginas em dia, Aprender, Ajuda, Novidades, imagens, redação, contraste, `--final`), da imagem de compartilhamento e do gráfico |
| `scripts/gerar-icones.js` | Gera os PNG a partir de `docs/marca/` (`--verificar` confere sem gravar) |
| `scripts/capturas-lojas.js` | Gera as capturas a partir da demonstração |
| `docs/lojas/capturas/` | Em cada um dos 3 tamanhos: as 6 capturas das lojas (`loja-*.png`, as que vão para as lojas) e as 10 telas cruas da demonstração (`01_resumo.png` a `10_telegram.png`, com o selo, usadas pelo site, pelo kit de imprensa e pelas imagens que montam a tela num aparelho desenhado) |
| `docs/lojas/ficha.md` | Ficha em pt-BR com limites conferidos |
| `docs/lojas/privacidade.md` | Respostas de privacidade da Apple e do Google |
| `packages/core/test/lojas.test.ts` | Teste dos limites e termos da ficha e da configuração (`npm test`) |

### URLs que as lojas pedem (D-064)

As páginas são as de `site/` (`docs/07`, seção "Site público"). Enquanto não houver domínio, o endereço é o do projeto `clarevo-site` no Cloudflare Pages, **a conferir**: `clarevo-site.pages.dev` só existe se o nome estiver livre, e vale o endereço que a Cloudflare mostrar ao criar o projeto. O Cloudflare Pages serve `privacidade.html` em `/privacidade`. Com o domínio, as mesmas páginas passam para o domínio raiz (o app web iria para `app.` do domínio, a confirmar).

| Campo da loja | Loja | URL (projeto `clarevo-site`) | Com o domínio |
|---|---|---|---|
| URL da política de privacidade | Apple e Google | `https://clarevo-site.pages.dev/privacidade` | `https://[DOMÍNIO]/privacidade` |
| Termos de uso (contrato de uso, se a loja pedir) | Apple e Google | `https://clarevo-site.pages.dev/termos` | `https://[DOMÍNIO]/termos` |
| URL de exclusão da conta e dos dados | Google ("Segurança dos dados") | `https://clarevo-site.pages.dev/excluir-conta` | `https://[DOMÍNIO]/excluir-conta` |
| URL de suporte | Apple | `https://clarevo-site.pages.dev/suporte` | `https://[DOMÍNIO]/suporte` |
| URL de marketing (opcional) | Apple | `https://clarevo-site.pages.dev/` | `https://[DOMÍNIO]/` |

O site da segunda etapa (D-066, `docs/22_SITE.md`) tem também um **kit de imprensa** (`/imprensa`, com logotipo, capturas e descrições prontas) e **calculadoras** (`/calculadoras`), que as lojas não pedem mas podem ser citadas na ficha ou na resposta à revisão. O kit usa as mesmas capturas da demonstração de `docs/lojas/capturas/` (sem preço nem selos). O formulário de contato e as Novidades por e-mail do site ficam desligados até Enzo ligar; **se forem ligados antes do envio às lojas, a declaração de privacidade das lojas (`docs/lojas/privacidade.md`) precisa citar Resend e Brevo como operadores**, e o texto da página de privacidade precisa estar revisado (seções 3.6 e 3.7).

Só informe uma URL na loja depois de a página estar publicada, sem faixa de versão preliminar e com o `--final` passando. A mesma regra vale para a variável `EXPO_PUBLIC_SITE_URL` do app (fase 1, passo 3): ela só é configurada com o site no ar.

## 4. Passo a passo

A ordem importa: o caminho mais longo é o das contas (CNPJ, domínio, verificação de empresa), então as fases 0 a 2 começam juntas.

### Fase 0. Antes de abrir contas (P-006)

1. **CNPJ ativo** e **pessoa responsável** (decisão 5). A Apple não aceita nome fantasia nem filial como entidade: "We do not accept DBAs, fictitious business names, trade names, or branches"; o nome da organização aparece como vendedora do app (`developer.apple.com/programs/enroll/`).
2. **Número D-U-N-S** da empresa: obrigatório na Apple para organizações (exceto órgãos do governo); quem não tem pede à Dun & Bradstreet pelo caminho que a Apple indica na mesma página. No Google, conferir na página oficial se a conta de organização pede o mesmo.
3. **Domínio, site público e e-mail no domínio.** A Apple exige que o e-mail de trabalho use o domínio da organização e que o site seja público e funcional, "links para redes sociais ou páginas de registrador de domínio não são aceitos". O domínio também resolve P-008 (e-mail de confirmação), P-023 (canal de pedidos de titular) e o link de convite direto no app (links universais).
4. **Advogado:** política de privacidade, termos de uso, D-058 (prazos de guarda e exclusão), M-5 (papel da empresa) e a página de exclusão. Sem isso, as duas lojas barram o envio (seção 9).
5. **Supabase de produção em dia:** migrações até a 0015 coladas e conferidas (`docs/05`, passo 12e e consulta 21c), e os endereços de retorno do Supabase com `clarevo://**` (já em `docs/07`). Sem a 0015, a tela "Excluir minha conta" abre, mas a exclusão falha.

### Fase 1. Expo e EAS

1. Criar a conta em `expo.dev` (gratuita para começar; limites de build do plano gratuito: conferir na página oficial de preços).
2. Em `apps/app`: `npx eas-cli@latest login` e `npx eas-cli@latest init`. O `init` grava `extra.eas.projectId` em `app.json`: é o primeiro identificador de conta no repositório, não é segredo, e só Enzo o gera. **Feito em 06/11/2026 sem terminal:** Enzo criou a conta (`clarevos-team`) e o projeto (`clarevo`) pelo site e a equipe gravou `owner` e `extra.eas.projectId` em `app.json` (`docs/40`, seção 2a).
3. Variáveis de ambiente do app, criadas no EAS (nunca no repositório). O app lê `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_KEY` (a chave pública, `docs/07`). Cada perfil de `eas.json` aponta um ambiente do EAS: `preview` (use o projeto `clarevo-teste`) e `production` (`clarevo-producao`). Exemplo, com a visibilidade `plaintext` (as variáveis `EXPO_PUBLIC_*` vão dentro do app e **não podem** ser "secret", segundo a documentação do Expo):
   `npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --environment production --visibility plaintext` (o comando pede o valor).
   Sem as duas variáveis, o build de produção abre "Configuração incompleta" (`apps/app/src/state/session.tsx`), de propósito: nunca vira demonstração em silêncio.
   **`EXPO_PUBLIC_SITE_URL` (D-064).** Uma terceira variável, também `plaintext`, com o endereço do site público (por exemplo `https://clarevo-site.pages.dev` ou `https://[DOMÍNIO]`, sem barra no fim): `npx eas-cli@latest env:set --name EXPO_PUBLIC_SITE_URL --environment production --visibility plaintext` (e o mesmo para `preview`). **Crie só quando o site estiver publicado**, depois da revisão do advogado e do `node scripts/gerar-site.js --final` (`docs/07`). Com ela, o cadastro mostra "Termos de uso" e "Política de privacidade" como links e Conta ganha a seção "Privacidade e termos" (política, termos e "Excluir conta: como funciona", abrindo o site no navegador). **Sem ela, os links não aparecem** (o texto do cadastro sai sem link e a seção de Conta não é desenhada). O app lê o endereço num só módulo (`apps/app/src/lib/site.ts`, sem valor padrão no código) e as páginas são fixas (`privacidade.html`, `termos.html`, `excluir-conta.html` e `suporte.html`). A Apple pede o acesso à política dentro do app (App Review Guidelines 5.1.1(i)): sem a variável, esse acesso não existe no build.
4. Primeiro build de teste, para pessoas de confiança: `npx eas-cli@latest build --platform android --profile preview` (gera o APK, instalável por link). No iOS, o perfil `preview` gera um build de loja, que vai ao TestFlight. Para testar o widget da tela inicial (D-063 item 3), o mesmo comando com `--profile preview-widget` (`docs/21`): é o `preview` mais `CLAREVO_WIDGET=1`, e o iOS cria na conta Apple o App Group `group.app.clarevo` e a extensão do widget na primeira vez. Não use esse perfil para a loja enquanto o widget não for conferido no aparelho.
5. **Versões:** `cli.appVersionSource` é `remote` e os perfis `preview` e `production` somam o número de build sozinhos (`autoIncrement`), que é o comportamento recomendado pelo Expo para evitar "versão duplicada" na loja (o `preview` também vai ao TestFlight no iOS, então um segundo build com o mesmo número seria recusado). Na primeira vez, o EAS pergunta se começa a partir dos valores de `app.json` (1 e 1). A versão que a pessoa vê (`version`, 1.0.0) só Enzo muda, a cada lançamento.

### Fase 2. Conta Apple e iPhone

1. **Inscrever-se** no Apple Developer Program como **organização** (`developer.apple.com/programs/enroll/`): conta Apple com autenticação em dois fatores, nome legal, D-U-N-S, site e e-mail da empresa. **US$ 99 por ano** (a Apple mostra o valor em moeda local na inscrição; há isenção para organizações sem fins lucrativos, instituições de ensino e governo). Prazo de aprovação: conferir na página oficial, não há valor lido.
2. No App Store Connect, **o titular da conta (Account Holder) aceita o último acordo em "Business"**: sem isso não se cria app (`.../add-a-new-app`).
3. **Novo app:** plataforma iOS, nome (decisão 6), idioma principal **Português (Brasil)**, Bundle ID (o de `app.json`; o EAS o registra no primeiro build, ou se registra antes no portal de certificados), **SKU** (código interno qualquer, sem espaços, que não muda depois) e, se for empresa, o nome do desenvolvedor (decisão 2: só aqui). Acesso: "Acesso total".
4. **Build de loja:** `npx eas-cli@latest build --platform ios --profile production`. O EAS pede o login Apple e cuida de certificados e perfis (não ficam no repositório; `*.p12`, `*.p8`, `*.key`, `*.jks` e `*.mobileprovision` estão no `.gitignore` do app).
5. **Envio ao TestFlight:** `npx eas-cli@latest submit --platform ios`. O build aparece no TestFlight depois do processamento.
6. **TestFlight antes de publicar** (`.../test-a-beta-version/testflight-overview`): testadores internos são até 100 pessoas com acesso ao App Store Connect; externos, até 10 mil por convite ou link. **O primeiro build de um grupo externo passa por análise da Apple** (revisão para testes), e cada build fica disponível para teste por 90 dias. Faça primeiro o teste interno e percorra os itens "Teste em aparelho" de `docs/04`.
7. **Ficha:** colar os textos de `docs/lojas/ficha.md` (nome, subtítulo, promocional, descrição, palavras-chave), as URLs (decisões 3 e 4), a categoria Finanças, a classificação (seção 9 da ficha), os **direitos autorais** e as **capturas** (seção 7 deste documento).
8. **Privacidade do app:** responder conforme `docs/lojas/privacidade.md`, seção 2, depois de o advogado conferir. A URL da política é obrigatória.
9. **Exportação de criptografia:** responder o questionário do App Store Connect (decisão 8).
10. **Informações para a revisão:** conta de teste e notas (seção 5 deste documento e `docs/lojas/ficha.md`, seção 10).
11. **Enviar para análise.** A Apple informa que revisa, em geral, pelo menos 50% dos envios em menos de 24 horas e 90% em menos de 48 horas (`developer.apple.com/distribute/app-review/`). Escolher o modo de liberação: manual, automática, ou automática a partir de uma data.

**Regras da Apple que o app já cumpre** (App Review Guidelines, lidas em 19/10/2026): quem permite criar conta precisa permitir **excluí-la dentro do app** (5.1.1(v); feito em D-058); apps que pedem login precisam dar conta de demonstração funcional ou modo de demonstração (2.1); o "Entrar com Apple" só é exigido quando o app usa login de terceiros (4.8), e a Clarevo entra só com e-mail e senha; apps de áreas muito reguladas, como serviços financeiros, devem ser enviados por uma entidade jurídica, não por pessoa física (5.1.1(ix)), o que reforça a inscrição como organização. A compra dentro do app (3.1.1): no app das lojas, "Ver a demonstração" das boas-vindas abre a demonstração da web (`DEMO_URL`), e a demonstração nunca mostra botão de assinar nem de pagar, nem como pagar na web; a tela Assinatura dela diz só "Na demonstração não há assinatura nem pagamento." (revisão de 26/11/2026, D-125a; conferido no roteiro web). O teste grátis é escrito igual no app e nas lojas (3.1.2): "14 dias grátis, sem cartão" nas boas-vindas e "Toda conta começa com 14 dias grátis, sem cartão" nos planos; ele é dado pela própria conta, sem compra, e não é oferta introdutória da loja.

### Fase 3. Conta Google e Android

Tudo desta fase é **a conferir na página oficial do Play Console**, porque a rede desta sessão não abriu a ajuda do Google. O que está escrito vem do `docs/04` (taxa única de US$ 25) e da documentação do Expo.

1. Criar a conta de desenvolvedor do Google Play (`play.google.com/console`), de preferência como organização. Conferir: taxa, verificação de identidade e de empresa, **exigências de teste fechado antes da produção para contas novas** e o prazo.
2. **Criar o app** no Play Console: nome (decisão 6), idioma padrão Português (Brasil), aplicativo (não jogo), gratuito.
3. **Chave de serviço do Google** para o EAS enviar por você (guia do Expo: `expo.fyi/creating-google-service-account`). O arquivo JSON da chave **é segredo**: o EAS o guarda na conta Expo (`eas credentials`), e ele nunca vai ao repositório (o `.gitignore` do app ignora `*service-account*.json` por garantia).
4. **Build de loja:** `npx eas-cli@latest build --platform android --profile production` gera o **AAB**. O Google Play exige pacote AAB para app novo, e o APK do perfil `preview` não pode ser enviado à loja (documentação do Expo, página de envio ao Google Play).
5. **Primeiro envio:** `npx eas-cli@latest submit --platform android` cria a primeira versão na **faixa de teste interno**; o perfil `submit.production` de `eas.json` usa `track: internal` e `releaseStatus: draft`, e o app fica em rascunho no Play Console até a ficha e as declarações estarem completas.
6. **Teste interno antes de publicar:** criar a lista de testadores (e-mails) e testar o app instalado pela loja, nos mesmos itens de aparelho do TestFlight.
7. **Conteúdo do app** (todas as declarações são obrigatórias para sair do rascunho; conferir a lista atual no Play Console): política de privacidade (URL), acesso ao app (conta de teste: seção 5), anúncios (não há), classificação etária (`docs/lojas/ficha.md`, seção 9), público-alvo (adultos), **Segurança dos dados** (`docs/lojas/privacidade.md`, seção 3), recursos financeiros (declaração que o Play Console traz para apps de finanças: conferir as opções e responder conforme o app: ele não é banco, não concede crédito e não movimenta dinheiro), e as demais (governo, saúde, notícias: não se aplicam).
8. **Página do app:** ícone `apps/app/assets/loja/icone-play-512.png` (512 x 512, PNG de 32 bits, sRGB, até 1024 KB, formato dado em `developer.android.com/distribute/google-play/resources/icon-design-specifications`), **gráfico de recursos de 1024 x 500** (`apps/app/assets/loja/grafico-recursos-1024x500.png`, feito; seção 6), capturas (seção 7), descrições curta e completa e categoria Finanças.
9. Promover da faixa interna para teste fechado ou produção conforme as regras da conta.

### Fase 4. Antes do envio de produção

1. `npm test`, `npm run typecheck` e `npm run test:web` verdes na `main`.
2. Teste em aparelho dos itens abertos de `docs/04`: câmera da nota, biometria, lembretes, exportar e compartilhar, importar arquivo, letra grande e leitor de tela, e-mail de confirmação abrindo o app (`clarevo://`).
3. **Teste de usabilidade** com 5 pessoas (`docs/15`, D-054 item 8), planejado para antes das lojas.
4. Conferir o checklist "Conferir no primeiro build" (seção 10).

## 5. Conta de teste para a revisão (Apple e Google)

A Apple pede, quando o app exige login, uma **conta de demonstração ativa que não expire** (ou um modo de demonstração totalmente funcional), mais o que for preciso para testar (`.../reference/app-information/platform-version-information`, "App Review information"; App Review Guidelines 2.1). O Google pede o mesmo no formulário "Acesso ao app". Na Clarevo de produção **não existe o botão "Ver demonstração com dados fictícios"** (a demonstração só vale no build `export:demo`, e conta nova nunca recebe dados de exemplo, CLAUDE.md), então a conta de teste é uma conta comum com dados fictícios que Enzo anota:

1. No Supabase de **produção**, criar a conta por Authentication › Users › "Add user" com "Auto Confirm User" (ou pelo app, com um e-mail da empresa que Enzo controle, por exemplo uma caixa do domínio). **Nunca** usar o e-mail de uma pessoa real.
2. Senha forte, guardada no gerenciador de senhas de Enzo e **escrita só nos campos de acesso do App Store Connect e do Play Console**, nunca no repositório, em documento, em chat nem em commit.
3. Entrar pelo app, criar a primeira conta e anotar dados **fictícios e identificados**, no padrão da demonstração (`packages/core/src/demo.ts`): por exemplo "Salário (exemplo)" de R$ 6.000,00 recebido, "Aluguel (exemplo)" de R$ 2.500,00 e "Mercado (exemplo)" de R$ 1.400,00 pagos, duas contas a pagar ("Internet (exemplo)", "Condomínio (exemplo)"), um gasto fixo, um cartão "Cartão Exemplo" com uma compra parcelada, uma meta "Viagem (exemplo)" e a renda de referência. Assim todas as telas mostram algo.
4. Conferir a conta no build do TestFlight e do teste interno do Google antes de enviar.
5. **Não excluir esta conta** pelo app durante a revisão (a exclusão é definitiva, D-058). Manter a conta ativa enquanto durar a revisão e trocar a senha depois da aprovação.
6. Se a revisão pedir Família ou empresa, explicar nas notas: a Família funciona com duas contas de teste; o painel das empresas existe só na web e não é parte do app das lojas.

## 6. Ícones e abertura

`node scripts/gerar-icones.js` desenha cada SVG de `docs/marca/` no Chromium do Playwright e grava PNG sem compressão com perdas (nada é redesenhado, `docs/marca/LEIAME.md`). `--verificar` confere, sem gravar, se os PNG gravados são os que os SVG produzem.

| Arquivo | Origem | Tamanho e formato | Uso |
|---|---|---|---|
| `apps/app/assets/images/icon.png` | `icone-app.svg` | 1024 x 1024, PNG RGB **sem canal alfa** | Ícone do iOS e da App Store (`ios.icon` e `icon`). O Expo gera os outros tamanhos; a Apple pede 1024 sem transparência |
| `android-icon-foreground.png` | `icone-android-frente.svg` | 1024 x 1024, RGBA | Frente do ícone adaptativo; o símbolo C fica dentro da zona segura central |
| `android-icon-background.png` | cor do `icone-app.svg` (`#2457F5`) | 1024 x 1024, RGB | Fundo do ícone adaptativo |
| `android-icon-monochrome.png` | `icone-android-uma-cor.svg` | 1024 x 1024, RGBA | Ícone temático do Android 13 em diante (o SDK 57 suporta `monochromeImage`) |
| `splash-icon.png` | `icone-splash.svg` | 1024 x 1024, RGBA | Abertura, sobre o fundo azul do `expo-splash-screen` (largura 140) |
| `apps/app/assets/loja/icone-play-512.png` | `icone-app.svg` | 512 x 512, PNG de 32 bits (RGBA) | Ícone da página do app no Google Play (fonte: `developer.android.com`, acima) |
| `apps/app/assets/loja/grafico-recursos-1024x500.png` | `scripts/gerar-grafico-loja.js` (D-064) | 1024 x 500, PNG RGB de 24 bits, sem transparência, até 1 MB | Gráfico de recursos do Google Play (abaixo) |

**Gráfico de recursos do Google Play (D-064).** `node scripts/gerar-grafico-loja.js` desenha, em HTML no Chromium do Playwright, o fundo azul da marca (`#2457F5`), o logotipo reverso oficial de `docs/marca/` (nada redesenhado), a mensagem central ("Cuidar da vida financeira faz parte de cuidar de você.", D-068) e a frase de apoio ("Mais clareza para decidir"), lidas dos campos `mensagem-central` e `frase-de-apoio` de `docs/lojas/ficha.md`, e uma linha de recursos ("Contas a pagar, cartões, metas e Família."), com a tela Resumo da demonstração (`docs/lojas/capturas/google-play-celular-1080x1920/01_resumo.png`, dados fictícios e com a etiqueta "Demonstração") num aparelho simples desenhado em CSS. O texto e o aparelho ficam a 72 px das laterais e a 44 px do alto, e **fora das zonas onde o Google pode sobrepor o botão de vídeo**: o centro e a faixa de baixo ao meio (`ZONAS_LIVRES` no script, que mede cada linha de texto e o aparelho e recusa o desenho se algo entrar, ou se chegar perto demais da borda; o texto ocupa só a metade esquerda, o aparelho sai pela borda de baixo de propósito). Sem preço, ranking, "melhor", "grátis", chamada para baixar nem selos das lojas. O script confere 1024 x 500, opacidade total e até 1 MB (hoje, 71 KB) e grava PNG de 24 bits; `packages/core/test/site.test.ts` confere o arquivo. Os 1024 x 500, o PNG de 24 bits sem transparência e o limite de 1 MB seguem o pedido do projeto; **conferir o formato na página oficial do Play Console** (a rede desta sessão não abriu `support.google.com`).

**Subtítulo e descrição curta desde 25/11/2026 (D-125).** O subtítulo da Apple passou a "Controle de gastos e contas" (27 caracteres), o nome alternativo a "Clarevo: controle de gastos" (27) e a descrição curta do Google a "Controle de gastos e contas do mês, com pessoal, família e negócio separados." (77); as primeiras linhas das descrições trazem a promessa, a privacidade e o preço com o teste grátis. O motivo e os textos estão em `docs/lojas/ficha.md` (seção 1). O parágrafo abaixo registra o posicionamento de antes.

**Posicionamento e frase de marca (25/10/2026, D-068; a frase é de 24/10/2026, D-067).** Pelo Playbook e Manual v2.2, a Clarevo se apresenta como solução de bem-estar financeiro, e o título principal é "Cuidar da vida financeira faz parte de cuidar de você.". Nas lojas: **subtítulo da Apple "Bem-estar financeiro"** (20 caracteres, limite 30), **nome alternativo "Clarevo: bem-estar financeiro"** (29), **descrição curta do Google "Bem-estar financeiro: organize o mês e as contas. Sem ligar a contas bancárias."** (79 caracteres, limite 80, que mantém a frase sobre contas bancárias), texto promocional da Apple com o apoio prático (165, limite 170) e descrição longa com a mensagem central, "Mais clareza para decidir" como apoio e a frase de que a Clarevo não é atendimento de saúde nem promete resultado financeiro ou de saúde. A explicação do que o app faz continua nas descrições. O gráfico de recursos (`grafico-recursos-1024x500.png`) foi desenhado de novo com a mensagem central e a frase de apoio, e o mesmo vale para a imagem de compartilhamento do site (`docs/22`, seção 12). A marca é tratada no feminino ("a Clarevo"; "o app da Clarevo" quando se fala do software), inclusive nos textos de permissão do `app.json`. Quem colar a ficha nas lojas já usa os textos novos.

O ícone da notificação (`notification-icon.png`) e o favicon continuam como estavam. O prebuild de teste (feito fora do repositório em 19/10/2026) confirmou o ícone adaptativo com fundo, frente e monocromático, e o fundo azul da abertura e da janela.

## 7. Capturas das lojas

**Desde 25/11/2026 (D-125, estudo de mercado, sinal 16), as capturas que vão para as lojas são as seis `loja-*.png`:** 1 Resumo ("Veja o que entrou, o que saiu e o que ainda vence"), 2 anotar por mensagem ("Anote um gasto com uma mensagem", a tela do Telegram), 3 contas a pagar ("Contas a pagar e faturas do cartão no mesmo lugar"), 4 Família ("As contas da casa, anotadas em família", uma Família criada na memória da página com nomes fictícios), 5 espaço Negócio ("O negócio separado das contas pessoais", cenário "negocio", o Plus fechado) e 6 privacidade ("Seus registros pessoais continuam só seus", desde 27/11/2026 o convite para a Família visto por quem é convidado, com "Aceitar não mostra nem copia o seu Pessoal"; até 26/11/2026 era "Quem vê estes dados?", com a frase "Seus registros pessoais são só seus", ilegível no tamanho da loja; o motivo está em `docs/lojas/ficha.md`, seção 1). Cada uma é um desenho com a frase no alto, a nota "Dados fictícios" e a tela inteira do aparelho (390 x 844 pontos, gravada a 3x) embaixo. O selo "Demonstração" sai só nessas capturas, pela marca `__clarevoCaptura` (apps/app/src/lib/capture.ts); a demonstração aberta no navegador continua com o selo. As frases seguem as regras de redação, sem nome de marca e sem o Plus, e o script recusa uma frase que não siga. **Ordem de envio, Apple e Google:** loja-1 a loja-6, nesta ordem. `--so-lojas` grava só essas seis; `--so-captura <texto>` só as que têm o texto no nome (por exemplo, `--so-captura loja-6`), sem as telas cruas nem o Resumo sem o selo.

Além delas, o script continua gravando as telas cruas da demonstração, com o selo, que não vão para as lojas:  **Resumo, Anotar gasto (preenchido, sem salvar), Contas a pagar, Cartões, Evolução, Análises em bolhas, Metas, Aprender, um comprovante de Pix lido (um PDF fictício gerado pelo script, lido no próprio navegador, sem salvar) e o Telegram (o que dá para mandar)**. Os dados são os fictícios da demonstração (07/10/2026), e cada tela mostra a etiqueta "Demonstração". O script bloqueia qualquer requisição para fora de `localhost` e falha se alguma tentar sair; confere o tamanho exato e a ausência de canal alfa de cada PNG. `--sem-build` reaproveita o `apps/app/dist` de um build de demonstração; `--saida` e `--tamanho` escolhem a pasta e o tamanho. Porta: `E2E_PORT` (padrão 8098).

| Pasta em `docs/lojas/capturas/` | Pixels | Loja e uso | Fonte e situação |
|---|---|---|---|
| `apple-iphone-6-3pol-1206x2622` | 1206 x 2622 (402 x 874 pontos a 3x) | Apple, iPhone com Dynamic Island, tela média (iPhone 17 Pro, 16 Pro, 15 Pro, entre outros). **É o tamanho que a Apple exige**: "pelo menos uma captura para iPhone com Dynamic Island (tela média)" | `developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications`, lida em 19/10/2026. A página aceita também 1179 x 2556 nesta classe |
| `apple-iphone-6-9pol-1320x2868` | 1320 x 2868 (440 x 956 pontos a 3x) | Apple, iPhone com Dynamic Island, tela grande (iPhone 17 Pro Max, Air, 16 Pro Max). Opcional: sem ele, a Apple escala as capturas do tamanho exigido | Mesma página |
| `google-play-celular-1080x1920` | 1080 x 1920 (450 x 800 pontos a 2,4x), proporção 9:16 | Google Play, celular | **A conferir**: a página oficial do Play Console não abriu nesta rede. O tamanho é o mais comum para celular (proporção 9:16, lados entre 320 e 3840 pixels, de 2 a 8 capturas, PNG sem alfa ou JPEG, segundo a ajuda do Google como costuma ser publicada) |

**Regras da Apple que o script segue** (mesma página): de 1 a 10 capturas por tamanho, em `.jpeg`, `.jpg` ou `.png`, "sem canal alfa nem transparência". Se a interface é igual em vários tamanhos, basta o tamanho exigido, e o App Store Connect escala para os menores. O app não é para iPad (`ios.supportsTablet` falso), então **não há capturas de iPad** (a Apple só exige 13 polegadas "se o app roda no iPadOS").

**Ordem e uso sugerido na loja até 25/11/2026 (substituída pelas seis `loja-*.png`, acima; fica o registro):** as primeiras capturas são as que mais aparecem, então elas mostram o que diferencia a Clarevo. **Apple, as dez nesta ordem:** 01 Resumo, 09 Comprovante lido, 10 Telegram, 03 Contas a pagar, 04 Cartões, 06 Análises em bolhas, 07 Metas, 05 Evolução, 02 Anotar gasto, 08 Aprender. **Google Play (até oito), as oito primeiras da mesma ordem:** 01, 09, 10, 03, 04, 06, 07 e 05. Os números dos arquivos ficaram os de antes, porque o site usa algumas dessas capturas pelo nome. A Evolução usa o cenário fictício "evolucao" da demonstração com a janela de 12 meses (para o gráfico mostrar meses de comparação); as outras usam a demonstração padrão. As capturas não foram retocadas.

## 8. Configuração de build e permissões

**`apps/app/eas.json`** (validado em 19/10/2026 com o esquema oficial `@expo/eas-json` 25.2.0, que resolveu os três perfis de então por plataforma sem erro; depois disso o perfil `development` saiu e o `autoIncrement` entrou no `preview`, e esta versão do arquivo só foi conferida como JSON, porque o pacote do esquema não está instalado no repositório):

| Perfil | Distribuição | Android | iOS | Ambiente EAS |
|---|---|---|---|---|
| `preview` | interna | APK (instalável por link) | **loja** (vai ao TestFlight, sem cadastrar aparelhos); soma o número de build sozinho | `preview`; com `CLAREVO_WIDGET=1` (widget, D-093) |
| `preview-sem-widget` (D-093) | a do `preview` (`extends`) | a do `preview` | a do `preview` | `preview`; troca para `CLAREVO_WIDGET=0`, sem o widget, para o caso de o build com ele falhar (`docs/21`) |
| `production` | loja | **AAB** | loja | `production`; com `CLAREVO_WIDGET=1` (widget, D-093) |

**Sem perfil `development`.** O cliente de desenvolvimento (`expo-dev-client`) não está instalado, e um perfil com `developmentClient: true` geraria um build sem ele. Se for preciso, instalar depois com `npx expo install expo-dev-client` e então criar o perfil `development` (`developmentClient: true`, distribuição `internal`, ambiente `development`; para o simulador do iOS, um perfil à parte com `ios.simulator: true`, como o Expo sugere).

**Widget ligado (D-093, 11/11/2026).** Até 11/11/2026, só o perfil `preview-widget` ligava o widget; desde D-093, `preview` e `production` ligam e o `preview-sem-widget` existe só de reserva: se o primeiro build com o widget falhar, ele gera o app sem o widget (como era antes, `docs/21` seção 4), e o widget fica para o build seguinte. Conferido com `JSON.parse` e com `packages/core/test/widget-config.test.ts` (o esquema oficial do EAS continua fora do repositório).

`cli.version` exige `>= 25.2.0` (a versão com que o arquivo foi validado; em 06/11/2026 o arquivo foi lido de novo com o `@expo/eas-json` 27.5.0) e `appVersionSource` é `remote`. Cada perfil declara `image: latest` nas duas plataformas, porque o build pelo GitHub exige a imagem de build declarada (`docs/40`, seção 2a). A submissão `production` usa `track: internal` e `releaseStatus: draft` no Android e `language: pt-BR` no iOS. Não há `appleId`, `ascAppId`, `appleTeamId`, chave de serviço nem senha de keystore.

**`apps/app/app.json`**, em relação ao que já existia: `backgroundColor` `#2457F5`, `ios.buildNumber` `"1"`, `ios.supportsTablet` `false`, `android.versionCode` `1` e `android.blockedPermissions`. O resto (nome "Clarevo", versão 1.0.0, retrato, `scheme` `clarevo`, os dois identificadores `app.clarevo`, ícones, abertura e os textos de permissão) já estava e foi conferido. `app.config.js` (D-063 item 3) devolve esse `app.json` sem mudar quando `CLAREVO_WIDGET` não é `1`; `npx expo config --type public` rodou sem erro e saiu idêntico com e sem o `app.config.js`; um `expo prebuild` de teste em cópia fora do repositório gerou o `Info.plist` e o `AndroidManifest.xml` descritos abaixo.

**Permissões que o app usa de fato** (conferidas no código):

| Permissão ou capacidade | Onde o app usa | Como está declarada |
|---|---|---|
| Câmera | `components/receipt-scan.tsx` e `components/boleto-scan.tsx`: lê o QR Code e o código de barras da nota fiscal e do boleto; `lib/image-pick.ts` tira a foto de um documento para ler (D-078 B, a chave da nota ou um comprovante). Nenhuma foto é guardada | iOS `NSCameraUsageDescription`: "A Clarevo usa a câmera só para ler o código da nota fiscal ou do boleto e para fotografar um documento que você quer ler. Nenhuma foto é guardada." Android `CAMERA`. Microfone removido (`microphonePermission` e `recordAudioAndroid` falsos) |
| Biometria | `lib/device.ts`: bloqueio opcional ao abrir (Conta) | iOS `NSFaceIDUsageDescription`: "A Clarevo usa o Face ID só para desbloquear o app, quando você liga essa opção em Conta." Android `USE_BIOMETRIC` e `USE_FINGERPRINT` (a segunda é a que o Android 7 e o 8 usam; o app aceita a partir do Android 7) |
| Notificações de lembrete | `lib/device.ts`: avisos locais de contas a pagar, ligados pela pessoa | iOS pede a permissão na hora, sem texto no `Info.plist`. Android `POST_NOTIFICATIONS` e `RECEIVE_BOOT_COMPLETED` (vêm da biblioteca; o segundo reagenda os avisos depois de reiniciar) |
| Vibração | `expo-haptics`, em 28 arquivos de telas e formulários | Android `VIBRATE` |
| Internet | Supabase | Android `INTERNET` |
| Compartilhar a exportação, escolher arquivo | `lib/export-share.ts` (`expo-sharing`, `expo-print`, cache do app) e `expo-document-picker` | Nenhuma permissão: usam a folha de compartilhamento e o seletor do sistema |
| Fotos e leitura de imagem | `lib/goal-photo.ts` (foto da meta, D-077) e `lib/image-pick.ts` (print ou foto de comprovante, holerite ou boleto, D-078 B), pelo seletor do sistema: só a imagem escolhida chega ao app. O texto é lido no aparelho por `lib/ocr.ts` (`expo-text-extractor`: Apple Vision no iPhone, ML Kit do Google no Android, com o modelo baixado na instalação pelo plugin `plugins/leitura-imagem.js`) | iOS: o seletor de fotos do sistema não pede permissão; o texto do plugin `expo-image-picker` (`photosPermission`) fica para versões antigas. Android: nenhuma permissão a mais (o seletor do sistema). **"Tirar uma foto" usa a câmera pelo `expo-image-picker`:** o `cameraPermission` desse plugin tem o mesmo texto do `expo-camera` e nunca pode ser `false`, porque `false` bloqueia a CAMERA no Android e apaga o texto da câmera no iOS para o app inteiro (aconteceu de 31/10 a 05/11/2026; `packages/core/test/lojas.test.ts` confere a configuração resolvida pelos plugins) |

**Removidas do Android com `blockedPermissions`:** `READ_EXTERNAL_STORAGE` e `WRITE_EXTERNAL_STORAGE` (vêm do `expo-file-system` e do modelo do projeto, só até o Android 12L, e o app não acessa o armazenamento) e `SYSTEM_ALERT_WINDOW` (vem do modelo do projeto, só serve ao desenvolvimento). Pelo código das bibliotecas, o Android final deve ter exatamente: `CAMERA`, `INTERNET`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `USE_BIOMETRIC`, `USE_FINGERPRINT` e `VIBRATE`.

## 9. O que falta

1. Contas Apple, Google e Expo (P-006) e a pessoa responsável (decisão 5).
2. **Política de privacidade e termos de uso**, revisados pelo advogado (`docs/12`, CL-16) e publicados em URL pública. Os rascunhos estão em `docs/legal/` e as páginas, em `site/` (D-064, `docs/07`); falta a revisão, o preenchimento de `site/dados-da-empresa.json` e a publicação. O **acesso dentro do app** já está no código (D-064): no cadastro e em Conta, "Privacidade e termos", mas só aparece quando `EXPO_PUBLIC_SITE_URL` tem o endereço do site publicado (fase 1, passo 3); sem a variável, nenhum build tem o acesso, então ela precisa estar nos ambientes `preview` e `production` do EAS antes do envio às lojas.
3. **Página pública de exclusão da conta e dos dados**, exigida pelo Google na "Segurança dos dados" (a exclusão pelo app já existe). A página `excluir-conta` já está em `site/` (gerada de `docs/legal/exclusao-de-conta.md`); falta a mesma revisão e a publicação.
4. Domínio, e-mail de suporte e de recuperação (P-006, P-008, P-023). O site já existe em `site/` e vai ao Cloudflare Pages (`docs/07`) depois da revisão do advogado.
5. ~~Gráfico de recursos do Google Play (1024 x 500)~~ **Feito** (D-064): `apps/app/assets/loja/grafico-recursos-1024x500.png`, seção 6. Falta só conferir o formato na página oficial do Play Console.
6. ~~Migração 0015 colada e conferida no Supabase de produção (`docs/05`).~~ Feito: produção em dia até a 0025 (05/11/2026).
7. Decisões 1 a 13 da seção 2.
8. Conta de teste da revisão (seção 5).
9. Teste em aparelho e teste de usabilidade (seção 4, fase 4).
10. Primeiro build de verdade no EAS (a configuração só foi validada por esquema e por `expo prebuild` local) e a conferência abaixo.
11. Fora desta fase, porque dependem do build das lojas e do domínio: abrir o link do convite direto no app (links universais), "Compartilhar com a Clarevo" a partir de outros apps e o widget nativo, que já está preparado e desligado (`docs/21`) e só falta ser compilado e conferido no aparelho.

## 10. Conferir no primeiro build

- **Manifesto de privacidade do iOS.** O projeto gerado não traz um `PrivacyInfo.xcprivacy` próprio; as bibliotecas do Expo trazem os delas. Se a Apple mandar e-mail por falta de declaração de motivo de uso de API, acrescentar `ios.privacyManifests` em `app.json`.
- **SDK de leitura de código do Google (Android).** O `expo-camera` traz `com.google.mlkit:barcode-scanning` e `play-services-code-scanner` (`node_modules/expo-camera/android/build.gradle`, linhas 43 e 44), que podem enviar métricas de uso e de desempenho com identificadores do aparelho. A "Segurança dos dados" declara isso por precaução; **confirmar na documentação do ML Kit antes de enviar** (`docs/lojas/privacidade.md`, seção 3). O iOS não usa esse SDK.
- **Permissões do Android.** Abrir o AAB ou o APK e listar as permissões (por exemplo, `aapt dump permissions`): devem ser as sete da seção 8.
- **`aps-environment` no iOS.** O plugin de notificações liga a capacidade de notificação remota, embora o app só agende lembretes locais. Conferir se o App Store Connect não faz pergunta sobre isso e, na primeira revisão, se a Apple aceita.
- **Idioma do binário.** Desde 05/11/2026, o `Info.plist` declara o português do Brasil como único idioma (`CFBundleDevelopmentRegion` e `CFBundleLocalizations` em `ios.infoPlist`, `docs/40`); antes, não tinha localização em português; os textos do app e das permissões estão em português. Ver como a loja mostra o idioma no TestFlight.
- **Lembretes no Android 12 em diante.** O app não pede permissão de alarme exato; o lembrete pode atrasar alguns minutos.
- **Câmera como requisito no Android.** Declarar a permissão de câmera faz o Google Play tratá-la como requisito do aparelho; celulares sem câmera deixam de ver o app. O app já funciona sem câmera (a opção some), então é uma escolha de alcance, não de funcionamento.
- Ícone adaptativo e temático, abertura azul, e-mail de confirmação abrindo o app por `clarevo://` e as telas com letra grande, em aparelho de verdade.

## 11. Fontes

- Apple, App Store Connect, referência: `developer.apple.com/help/app-store-connect/reference/app-information/` `screenshot-specifications`, `app-information`, `platform-version-information`, `age-ratings-values-and-definitions`, `app-privacy`; `.../manage-app-information/` `set-an-app-age-rating`, `overview-of-export-compliance`; `.../create-an-app-record/` `add-a-new-app`, `set-your-developer-name`; `.../test-a-beta-version/testflight-overview`.
- Apple: `developer.apple.com/programs/enroll/`, `developer.apple.com/app-store/app-privacy-details/`, `developer.apple.com/app-store/review/guidelines/`, `developer.apple.com/distribute/app-review/`.
- Google: `developer.android.com/distribute/google-play/resources/icon-design-specifications`, `developer.android.com/privacy-and-security/declare-data-use`. Páginas do Play Console (`support.google.com`, `play.google.com/console`): **não abertas**, tudo que depende delas está marcado "a conferir".
- Expo: documentação no GitHub (`expo/expo`, `docs/pages/submit/android.mdx`, `build-reference/app-versions.mdx`, `eas/environment-variables/`), tipos de configuração do SDK 57 (`@expo/config-types`) e esquema do `eas.json` (`@expo/eas-json`).
