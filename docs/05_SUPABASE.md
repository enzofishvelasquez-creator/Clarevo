# Ligar o Clarevo ao Supabase (login e dados reais)

11/10/2026. Sem esta configuração, o app roda em **demonstração**: acesso simulado, nenhum e-mail enviado, dados só na memória do aparelho. Com ela, cadastro, confirmação de e-mail, recuperação de senha, registros, contas a pagar, gastos fixos, contas do ano, a revisão dos últimos meses, a renda de referência, o orçamento por categoria e o limite pessoal, as metas, a resposta do plano de guardar, a conferência de um mês sem registros ("Conferi este mês"), os cartões com as faturas, a chave das notas fiscais lidas, as contas de origem do dinheiro, as assinaturas, a Família, o painel da empresa e a pergunta opcional "Como você conheceu o Clarevo?" passam a ser reais. Aprender não depende do banco.

Não consegui abrir a documentação do Supabase deste ambiente (acesso bloqueado pela rede). Os nomes dos menus abaixo podem variar um pouco no painel; o conteúdo de cada passo é o mesmo.

**O projeto real (D-074 e D-075).** Desde 30/10/2026, o app usa o projeto `clarevo-producao`, na organização "Clarevo by Enzo Velasquez", região **South America (São Paulo)**, com as 19 migrações (conferidas: 27 tabelas, 27 com RLS, 83 funções do app, nenhuma para `anon`, reforço da 0019 ativo); em 06/11/2026 já com as 27 migrações (94 funções do app), o login como na seção 3 e o SMTP do Resend com a chave própria do projeto. O projeto anterior, "enzofishvelasquez-creator's Project" (us-east-1, Estados Unidos), tinha só uma conta de teste e nenhum registro: fica pausado e depois é excluído (docs/23, seção 5d, fase 7). A organização "bios-producao" é de outro produto: nada desta página vale para ela.

## 1. Criar o projeto (você, ~5 min)

1. Entre em supabase.com e crie uma conta (pode usar o GitHub).
2. **New project**: nome `clarevo-producao`, região **South America (São Paulo)**.
3. Crie uma senha forte para o banco e guarde em um gerenciador de senhas. Não envie essa senha a ninguém, nem a mim.
4. Recomendado: crie também `clarevo-teste` para testes, separado dos dados reais.

## 2. Criar as tabelas e permissões

1. No projeto, abra **SQL Editor** → **New query**.
2. Cole todo o conteúdo de `supabase/migrations/20261007000001_fundacao.sql` e clique em **Run**.
3. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261007000002_contas_a_pagar.sql` e clique em **Run**.
4. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261008000001_gastos_fixos.sql` (gastos fixos e parcelamentos) e clique em **Run**.
5. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261008000002_contas_do_ano.sql` (contas do ano) e clique em **Run**.
6. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261009000001_retorno.sql` (seus últimos meses, migração 0005) e clique em **Run**. Ela cria as tabelas da atividade e da revisão, as três funções novas e o gatilho, e preenche uma única vez a data da última anotação de quem já usava o app, a partir das operações já gravadas (só datas). No projeto que já tem as quatro primeiras, rode os passos 6 a 12, nesta ordem.
7. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261009000002_renda_comprometida.sql` (renda comprometida, migração 0006) e clique em **Run**. Ela cria a tabela da renda de referência, as funções `set_income_reference`, `delete_income_reference` e `month_committed` e atualiza a lista de operações aceitas; não muda nenhum dado que já existe.
8. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261009000003_metas.sql` (metas e plano de guardar, migração 0007) e clique em **Run**. Ela cria as tabelas de metas, de movimentos e da resposta do plano de guardar, a visão `goal_items`, as oito funções novas e atualiza de novo a lista de operações aceitas (26 ações); não muda nenhum dado que já existe. Ela depende da 0006.
9. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261010000001_cartoes.sql` (cartões, faturas e chave da nota fiscal, migração 0008, Ciclo E) e clique em **Run**. Ela cria as tabelas `cards` e `card_entries`, as visões `card_items`, `invoice_items`, `card_entry_items` e `receipt_items`, as 11 funções de cartão (`create_card`, `update_card`, `set_card_status`, `delete_card`, `add_card_purchase`, `add_card_charge`, `add_card_refund`, `update_card_entry`, `delete_card_entry`, `pay_invoice` e `undo_invoice_payment`) e as colunas de ligação em `commitments` e `financial_records`, entre elas `receipt_key`, que guarda só o resumo SHA-256 da chave da nota. Também troca `create_record` (um parâmetro novo no fim, `p_receipt_key`, opcional) e `month_committed` (duas colunas no fim), recria `commitment_items` (três colunas no fim) e atualiza de novo a lista de operações aceitas (37 ações). Não muda nenhum dado que já existe. Ela depende da 0007.
10. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261010000002_orcamento.sql` (orçamento por categoria e limite pessoal de comprometimento, migração 0009, Ciclo F2) e clique em **Run**. Ela cria as tabelas `category_budgets` e `commitment_limits` (com a RLS de leitura e os gatilhos de proteção), o índice `card_entries_ctx_kind` (para o usado no mês), as funções `set_category_budget`, `delete_category_budget`, `set_commitment_limit`, `delete_commitment_limit` e `month_budget` e atualiza de novo a lista de operações aceitas (41 ações). Não muda nenhum dado que já existe e não toca nas tabelas de registros, contas a pagar, cartões ou metas. Ela depende da 0008. Depois dela, a conta nova continua sem orçamento nem limite.
11. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261010000003_contas.sql` (contas de origem do dinheiro, migração 0010, Ciclo G1) e clique em **Run**. Ela acrescenta a `financial_accounts` o tipo (`kind`: banco, dinheiro ou outra), a conta principal (`is_default`), a versão e a exclusão lógica, com índices que garantem uma só principal e nomes sem repetição por contexto, e dois gatilhos (`financial_accounts_default`, que marca a primeira conta ativa como principal, e `financial_accounts_guard`, que impede mudar o que só as funções mudam). Cria as funções `create_account`, `update_account`, `set_default_account`, `set_account_status` e `delete_account` (até 10 contas ativas por contexto; a conta que já tem lançamentos só se arquiva), a coluna opcional `account_id` em `goal_movements` (a origem do aporte e o destino do resgate, só informativa), recria `add_goal_movement`, `update_goal_movement` (sem o argumento da conta, a conta do movimento é mantida), `update_record`, `pay_commitment` (sem conta, vale a principal), `pay_invoice` (sem conta, a principal e não a mais antiga), `ensure_personal_space` (devolve a principal, nunca uma conta arquivada ou excluída) e a validação interna dos registros para aceitar a conta e travar a linha dela, e atualiza de novo a lista de operações aceitas (46 ações). As contas que já existem viram contas do tipo banco e a mais antiga das ativas de cada contexto vira a principal; nenhum lançamento, valor ou total muda. Ela depende da 0009. Depois dela, a conta nova continua com uma só conta, a "Conta principal", e nenhum dado de exemplo. O app publicado antes da 0010 segue funcionando (a troca do nome da conta direto na tabela continua permitida até a publicação deste ciclo).
12. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261011000001_assinaturas.sql` (assinaturas, migração 0011, Ciclo H2) e clique em **Run**. Ela acrescenta a `commitment_series` a marca `subscription` (verdadeiro ou falso, padrão falso), a data da última revisão `subscription_reviewed_on` e o dia da marca `subscription_since`, com a regra `commitment_series_assinatura` (só gasto fixo mensal pode ser assinatura; as duas datas só existem em assinatura), recria a visão `series_items` com as três colunas no fim, cria as funções `set_series_subscription` e `mark_subscriptions_reviewed` e atualiza de novo a lista de operações aceitas (48 ações; a atividade passa a ignorar também `revisar_assinaturas`). Não muda nenhum dado que já existe: todo gasto fixo, parcelamento e conta do ano continua sem marca, e **nenhuma função de antes muda de assinatura**, então o app publicado antes da 0011 segue funcionando depois dela. Ela depende da 0010 e roda uma única vez (colar de novo dá erro de coluna que já existe, sem mudar nada). Depois dela, a conta nova continua sem série e sem assinatura.
12b. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261011000002_importar.sql` (importar extrato e fatura, migração 0012, Ciclo I1) e clique em **Run**. Ela acrescenta `import_key` a `financial_records` e a `card_entries` (resumo SHA-256 da linha importada, único por contexto entre as linhas vivas), a coluna `import_result` a `record_operations`, a visão `import_items` e a função `import_records` (de 1 a 500 linhas por chamada, tudo ou nada), e atualiza de novo a lista de operações aceitas (49 ações; entra `importar_extrato`). Não muda nenhum dado que já existe: todo registro e toda compra continua sem chave de importação, e **nenhuma função de antes muda de assinatura** (`create_record`, `add_card_purchase` e `add_card_refund` seguem como estão), então o app publicado antes da 0012 segue funcionando depois dela. Ela depende da 0011 e roda uma única vez (colar de novo dá erro de coluna que já existe, sem mudar nada). Depois dela, a conta nova continua sem lançamento de exemplo.

12c. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261016000001_familia.sql` (Família: criar, convidar, aceitar, sair, remover, passar a titularidade e encerrar, migração 0013, Ciclo L) e clique em **Run**. Ela acrescenta `ended_at` a `financial_contexts` (a Família encerrada), o índice `context_memberships_one_owner` (um titular ativo por Família), a tabela `family_invites` (o convite guarda só o resumo SHA-256 do código, nunca o código; lida só pelo titular), a visão `family_member_items` (pessoas e ex-membros só com o primeiro nome) e as dez funções `create_family`, `create_family_invite`, `cancel_family_invite`, `preview_family_invite` (só leitura), `accept_family_invite`, `leave_family`, `remove_family_member`, `set_member_role`, `transfer_family_ownership` e `end_family`. Retira a política `memberships_manage` e o `update` direto dos vínculos (a partir daí só as funções mudam vínculo, convite e contexto), recria a política `persons_read` (cada pessoa lê só a própria linha de `persons`: o nome inteiro de outra pessoa não é lido por ninguém, e o primeiro nome dos outros vem só da visão `family_member_items` e das respostas das funções, com "Pessoa da Família" para quem não tem nome para mostrar), recria `pay_commitment` e `undo_commitment_payment` (na Família, quem tem escrita marca como paga a conta de outra pessoa) e `set_income_reference` e `delete_income_reference` (na Família a renda de referência é da casa), todas **com as mesmas assinaturas**, e atualiza de novo a lista de operações aceitas (58 ações; entram as nove da Família, que não contam como anotação para a atividade). A guarda do convite (`family_invites_guard`) deixa `used_by` passar a nulo com o resto igual, para quem aceitou um convite poder apagar a conta (revisão de segurança de 16/10/2026). Não muda nenhum dado que já existe: nenhuma Família, vínculo ou convite é criado, e o Pessoal de ninguém muda. Ela depende da 0012 e roda uma única vez (colar de novo dá erro de coluna que já existe, sem mudar nada). Depois dela, a conta nova continua sem Família e sem dados de exemplo. O app publicado antes da 0013 segue funcionando (sem a tela Família, que só aparece com o app novo).

12d. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261017000001_empresas.sql` (painel de empresas: licenças por função, convite da empresa, contagens de licenças e cadastro pela equipe, migração 0014, Ciclo M) e clique em **Run**. Ela acrescenta a `licenses` o resumo do código do convite (`code_hash`), a data do envio (`invited_at`) e a do cancelamento (`cancelled_at`), com índices que garantem um resumo por licença, **uma licença ativa por pessoa** e um direito ao plano por licença, e três gatilhos de proteção (`licenses_guard`, `licenses_seats_guard` e `benefit_contracts_guard`); acrescenta a `record_operations` a coluna `license_result`, torna `context_id` opcional (só as cinco ações novas ficam sem contexto) e atualiza de novo a lista de operações aceitas (63 ações; a atividade passa a ignorar também as cinco). Cria as sete funções `invite_licenses`, `renew_license_invite`, `cancel_license_invite`, `end_license`, `preview_license_invite` (só leitura), `accept_license` e `organization_usage`, a visão `my_benefit` (o benefício da própria pessoa, sem vagas, outras licenças nem e-mails) e as quatro funções da equipe Clarevo, `clarevo_staff_find_admin`, `clarevo_staff_create_organization`, `clarevo_staff_add_org_admin` e `clarevo_staff_update_contract`, que **só quem roda no SQL Editor executa** (nenhuma pessoa pelo app, e também não a chave de serviço, `service_role`: a migração revoga o `execute` dela de forma segura, conferindo antes se o papel existe). `organization_usage` devolve só as contagens de licenças (vagas, convidadas, ativas e encerradas): o indicador "pessoas que entraram no mês" saiu na revisão de segurança de 16/10/2026, por poder identificar pessoas. Ao aceitar um convite novo, a licença ativa de um contrato já terminado é encerrada no fim do contrato (a pessoa não fica presa a ela), e `licenses_guard` aceita `person_id` nulo numa licença encerrada, para quem já teve licença poder apagar a conta. Retira o `insert`, o `update` e o `delete` diretos em `licenses` (a política `licenses_admin` vira só de leitura, e o app lê só colunas que não incluem o resumo do código nem a pessoa) e acrescenta uma regra ao nome da organização (de 1 a 120 caracteres, sem espaços no começo nem no fim; corrija antes se alguma organização cadastrada à mão tiver espaços nas pontas). Não cria organização, contrato, licença nem direito ao plano: **depois dela nenhuma empresa existe até a equipe cadastrar uma** (item 24). Se já havia licenças de antes (o app não tinha como criá-las), elas continuam como estão, e as convidadas ficam sem link: o RH usa "Reenviar convite" para gerar um. Ela depende da 0013 e roda uma única vez (colar de novo dá erro de coluna que já existe, sem mudar nada). O app publicado antes da 0014 segue funcionando (sem o painel e sem o card "Benefício pela empresa").

12e. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261018000001_exclusao.sql` (excluir a minha conta pelo app, migração 0015, Ciclo P, D-058, regras "a confirmar com advogado") e clique em **Run**. Ela cria a função `delete_my_account` (a pessoa digita `EXCLUIR` no app; só quem está entrando com sessão a executa, `anon` não) e as funções de apoio `clarevo_erase_context`, `clarevo_erase_person` e `clarevo_erase_on_user_delete` e as guardas `persons_auth_guard`, `financial_contexts_person_guard`, `context_memberships_person_guard` e `record_operations_actor_guard`, que **ninguém executa** pelo app (nem `anon`, nem a chave de serviço). Quem exclui a conta perde o acesso na hora, sem desfazer, e o e-mail fica livre para uma conta nova, que começa vazia: o Pessoal inteiro é apagado de verdade (lançamentos, contas a pagar, gastos fixos, contas do ano, metas e movimentos, cartões, lançamentos e faturas, notas, orçamento, limite, renda de referência, contas de origem, assinaturas, importações, operações, atividade, revisão dos últimos meses e resposta do plano de guardar); quem é titular de uma Família com outras pessoas ativas recebe `transferir_antes` e precisa passar a titularidade ou remover as pessoas antes; titular sozinho encerra a Família e apaga os dados dela; membro ou leitor sai da Família e o que anotou continua como histórico da casa, com a autoria "Pessoa que saiu"; a licença ativa da empresa é encerrada no ato e os direitos ao plano saem. Para a autoria continuar, a migração acrescenta `persons.deleted_at`, **retira a chave estrangeira de `persons` para `auth.users`** (a linha da pessoa só fica depois da exclusão, sem nome e sem e-mail, enquanto ainda for autora de algo numa Família que continua; quem não é autora de nada é apagada, e a Família que acaba leva junto as pessoas anônimas que só existiam por causa dela), deixa o nome vazio só na pessoa excluída, recria a política `persons_update_self` (só quem ainda está ativa renomeia a própria linha), recria a visão `family_member_items` e `clarevo_person_label` ("Pessoa que saiu"), recria `ensure_personal_space` e `clarevo_materialize_series` com a mesma assinatura (a primeira toma a trava por pessoa da exclusão antes de ler `auth.users`; a segunda, a geração das contas de gasto fixo, confere a pessoa que criou a série) e cria dois gatilhos: `record_operations_actor_guard`, que recusa (`conta_excluida`) gravar em nome de quem excluiu a conta, de modo que uma gravação em andamento em outro aparelho nunca deixa registro, operação nem atividade para trás, e `clarevo_erase_on_user_delete` em `auth.users`: o **"Delete user" do painel do Supabase** passa a seguir as mesmas regras (antes falhava por chaves estrangeiras) e também recusa com `transferir_antes` quem é titular com outras pessoas ativas. Não muda nenhum dado que já existe, não cria linha nenhuma e **não acrescenta ação a `record_operations`** (seguem 63: a conta some com o rastro, então não há operação para guardar); depois dela o app executa 80 funções. A função apaga a linha de `auth.users` com os privilégios de quem colou a migração (o dono do banco, no SQL Editor); a consulta 21c confere isso (`apaga_usuario_0015`). Ela depende da 0014 e roda uma única vez (colar de novo dá erro de coluna que já existe, sem mudar nada). O app publicado antes da 0015 segue funcionando (sem a tela "Excluir minha conta", que só aparece com o app novo).
12f. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261019000001_mes_conferido.sql` ("Conferi este mês", migração 0016, Ciclo S, D-060, resolve P-022) e clique em **Run**. Ela cria a tabela `month_checks` (a marca "Conferi: não houve pagamentos em {mês}" ou "não houve recebimentos": uma linha por contexto, mês e tipo, com o estado `checked` e uma versão que cresce 1 a cada marcar e desmarcar; só quem lê o contexto lê, **ninguém grava direto**), um índice em `card_entries` (`card_entries_purchased_on`, para o aviso de compras no cartão) e as funções `set_month_check` e `clear_month_check` (marcar e desmarcar, com chave de idempotência e versão; só quem entra com sessão e tem escrita no contexto as executa, `anon` não), mais as funções de apoio `month_checks_guard`, `clarevo_month_check_result` e `clarevo_month_check_validate`, que **ninguém executa** pelo app (nem `anon`, nem a chave de serviço). Recria `months_overview` com os mesmos argumentos e cinco colunas a mais no fim: `received_checked` e `paid_checked` (a marca vale: está ligada e o mês não tem registro do tipo), `received_check_version` e `paid_check_version` (a versão da linha, que o app manda ao marcar e desmarcar) e `card_purchase_count` (compras no cartão pela data da compra, que só informa: compra no cartão não entra no Pago, só o pagamento da fatura), e `clarevo_track_activity`, para que marcar e desmarcar **não contem como anotação** em "Seus últimos meses" (D-030). A marca só vale com o mês terminado e sem registro do tipo (pagamentos é a base de Pago: caixa, pela data do pagamento); se depois aparecer um registro no mês, ela deixa de valer sem ser desligada, e volta a valer quando o registro é excluído; **nunca muda nenhum total**. Desmarcar não apaga a linha: ela fica desligada, na versão seguinte. Na exclusão da conta, o Pessoal leva as marcas e, numa Família que continua, a marca fica com a autoria "Pessoa que saiu". Não muda nenhum dado que já existe, não cria linha nenhuma (a tabela nasce vazia, e conta nova nunca recebe marca de exemplo) e **acrescenta duas ações a `record_operations`** (`marcar_mes_conferido` e `desmarcar_mes_conferido`, 65 ao todo); depois dela o app executa 82 funções. Ela depende da 0015 e roda uma única vez (colar de novo dá erro de tabela que já existe, sem mudar nada). O app publicado antes da 0016 segue funcionando (a leitura devolve colunas a mais, que ele ignora, e ele não tem a ação "Conferi"; as cinco colunas de antes seguem com os mesmos valores); o app novo sem a 0016 mostra a ação, e marcar falha com o aviso de que não deu para salvar, então cole a 0016 **antes** de publicar o app do Ciclo S.

12g. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261021000001_verificador.sql` (ajustes apontados pelo Verificador do Supabase, o Security Advisor e o Performance Advisor, em 21/10/2026; migração 0017, Ciclo Verificador) e clique em **Run**. Ela faz três coisas e nada além: fixa o `search_path` da função `financial_records_guard` (aviso "Function Search Path Mutable"); reescreve 10 políticas de leitura e de atualização (`persons_read`, `persons_update_self`, `memberships_read`, `accounts_rename`, `operations_read_own`, `licenses_own_read`, `entitlements_own_read`, `context_activity_own`, `return_reviews_own` e `savings_checks_own`) trocando `auth.uid()` por `(select auth.uid())`, a mesma regra, só calculada uma vez por consulta e não a cada linha (aviso "Auth RLS Initialization Plan"); e cria 40 índices `<tabela>_<colunas>_fk_idx` nas chaves estrangeiras que não tinham índice (informação "Unindexed foreign keys": a exclusão da conta e as junções ficam mais rápidas). **Não cria tabela, visão nem função, não muda nenhum dado, nenhuma regra, nenhum papel e nenhum privilégio** (o app segue executando 82 funções), e não mexe nas oito visões nem nas 80 funções que o verificador continua apontando de propósito: ver "Verificador do Supabase: o que é esperado", mais abaixo. O SQL Editor roda tudo numa transação só (ou aplica tudo, ou nada), e o arquivo pode rodar de novo sem efeito (os índices usam `if not exists`, e trocar uma política pela mesma regra não muda nada). Depende da 0016. O app publicado antes da 0017 segue funcionando igual, e não é preciso recarregar a API (`notify pgrst, 'reload schema';`), porque nenhuma tabela nem função mudou. Criar os índices leva poucos segundos.

12h. **Depois**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261024000001_como_conheceu.sql` (a pergunta opcional "Como você conheceu o Clarevo?" e as contagens da equipe; migração 0018, Ciclo Métricas sem rastreamento, D-067 item 2) e clique em **Run**. Ela cria a tabela `signup_sources` (uma linha por pessoa: a origem, uma entre `instagram`, `indicacao`, `empresa`, `busca`, `outro` e `prefiro_nao_dizer`, mais quando respondeu e a versão; **sem texto livre**; só a própria pessoa lê, **ninguém grava direto**), a função `set_signup_source` (responder ou mudar a origem, com chave de idempotência e versão; só quem entra com sessão a executa, `anon` não; **não conta como anotação** em "Seus últimos meses"), as funções de apoio `signup_sources_guard` e `clarevo_signup_source_result`, que **ninguém executa** pelo app, e a função da equipe `clarevo_staff_signup_metrics` (contagens por semana de cadastros, de primeiro registro e de origem, **com toda contagem de 1 a 4 escondida, também a que se deduziria por subtração de outra, e a semana em andamento sem contagem nenhuma**; só quem roda no SQL Editor a executa, **nem o app, nem `anon`, nem a chave de serviço**: ver o item 25). Recria `clarevo_track_activity` (a resposta não conta como anotação) e `clarevo_erase_person` (a resposta sai com a conta, também quando a linha da pessoa continua como "Pessoa que saiu"), e **acrescenta uma ação a `record_operations`** (`responder_origem_cadastro`, 66 ao todo). Não muda nenhum dado que já existe, não cria linha nenhuma (a tabela nasce vazia, e conta nova nunca recebe resposta de exemplo) e, depois dela, o app executa 83 funções. Depende da 0017 e roda uma única vez (colar de novo dá erro de tabela que já existe, sem mudar nada: o SQL Editor roda tudo numa transação só). O app publicado antes da 0018 segue funcionando igual. O app novo sem a 0018 não mostra a pergunta (a leitura falha e o cartão do Resumo e o card de Conta ficam de fora, sem erro na tela), então cole a 0018 **antes** de publicar o app que traz a pergunta. Depois de colar, rode `notify pgrst, 'reload schema';` para a API ler a função nova.

12i. Numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261029000001_reforcos.sql` (três reforços sugeridos pela análise de segurança de 29/10/2026; migração 0019, D-073) e clique em **Run**. Ela faz três coisas e nada além: tira do app a renomeação direta das contas de origem (`update (name)` em `financial_accounts`, que só o app publicado antes da 0010 usava; o app de hoje renomeia por `update_account`); tira da chave de serviço (`service_role`) o execute das funções internas `clarevo_*` (nada as chama com essa chave); e faz a exclusão da conta gravar só o dia no fim da licença (o meio-dia de Brasília), sem o horário, para a empresa não saber a hora em que a pessoa excluiu a conta. Não cria tabela nem muda dado nenhum. Depois, rode a conferência do passo 21g.
12j. **WhatsApp (D-076)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261030000001_whatsapp.sql` (migração 0020) e clique em **Run**. Ela cria as três tabelas do WhatsApp (vínculo do número, código de ligar e mensagens tratadas, sem texto e sem número: só um resumo com a chave da função), as funções do app (`my_whatsapp`, `create_whatsapp_code`, `unlink_whatsapp`) e as da função do servidor (`whatsapp_note`, `whatsapp_link`, `whatsapp_add_record`, `whatsapp_undo`, `whatsapp_unlink`, só com a chave de serviço), e acrescenta o WhatsApp à exclusão da conta. Não muda nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21h. A função do servidor, os segredos e a Meta estão em `docs/32_WHATSAPP.md`, seção 5; enquanto o número não existe, o app não mostra o WhatsApp.
12k. **Imagem das metas (D-077)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261030000002_metas_imagem.sql` (migração 0021) e clique em **Run**. Ela cria a tabela `goal_images` (a sugestão escolhida ou a foto de cada meta, até 300 KB, só para quem lê o espaço), as funções `set_goal_image` e `goal_photo` e o gatilho que apaga a imagem quando a meta é excluída. Não muda nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21i.
12l. **Por último (Telegram, D-080)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261101000001_telegram.sql` (migração 0022) e clique em **Run**. Ela passa as três tabelas do WhatsApp a servir aos dois canais (`chat_links`, `chat_link_codes` e `chat_messages`, com o canal em cada linha; o que já existe fica como WhatsApp), cria as funções do Telegram para o app (`my_telegram`, `create_telegram_code`, `unlink_telegram`) e para a função do servidor (`telegram_note`, `telegram_link`, `telegram_add_record`, `telegram_undo`, `telegram_unlink`, só com a chave de serviço) e mantém as do WhatsApp com os mesmos nomes e as mesmas respostas: a função do WhatsApp já publicada segue funcionando. Não apaga nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21j. A função do servidor, os segredos e o bot estão em `docs/35_TELEGRAM.md`; enquanto o bot não existe, o app não mostra o Telegram.

12m. **Por último (assinatura paga, D-083)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261104000001_assinatura.sql` (migração 0023) e clique em **Run**. Ela cria a situação do acesso de cada pessoa (`my_access`, para o app), a trava "só ver e exportar" no gatilho de `record_operations` (com as ações que valem sempre, como sair da Família, aceitar convite e desligar o Telegram), o registro dos avisos de pagamento (`billing_apply`, só com a chave de serviço, para a fase 2) e as funções da equipe `clarevo_staff_set_billing_start` e `clarevo_staff_grant_courtesy`, que só quem roda no SQL Editor executa. **Não muda nada para ninguém enquanto a data de início da cobrança estiver vazia** (é assim que a migração chega): todo mundo continua com acesso completo, e o app mostra a situação "Acesso completo" em Conta. Não apaga nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21k. A data de início só é marcada depois que a compra pelas lojas e pela web estiver pronta (fase 2, `docs/37_LANCAMENTO.md`, seção 7).

12n. **Por último (aceite dos termos, A1)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261105000001_aceite.sql` (migração 0024) e clique em **Run**. Ela passa a guardar a versão dos termos e da política que cada pessoa aceitou e a data: no cadastro (a versão vai nos metadados e é gravada quando a pessoa entra pela primeira vez) e no app (`accept_legal_terms`, lida por `my_legal_acceptance`). Quem já tinha conta antes desta migração vê, uma vez, o aviso "Termos de uso e política de privacidade" no app e toca em "Concordo e continuar". Não apaga nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21l.

12o. **Por último (apagar de vez o que foi excluído, A7)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261105000002_apagar_excluidos.sql` (migração 0025) e clique em **Run**. Ela cria a rotina `clarevo_purge_deleted`, que apaga de vez o que foi marcado como excluído há mais de 6 meses e as Famílias encerradas há mais de 6 meses, como promete a política. Ninguém de fora executa a rotina: ela roda pelo agendamento do banco. Para agendar: (1) o Enzo liga, à mão, a extensão **pg_cron** no painel (Database, Extensions, procurar "pg_cron", ligar); (2) numa nova consulta, rode `select cron.schedule('clarevo-apagar-excluidos', '23 6 * * *', $$select public.clarevo_purge_deleted()$$);` (todo dia às 6h23 UTC, 3h23 em Brasília). Depois, rode a conferência do passo 21m. A migração não apaga nada sozinha; a primeira limpeza acontece no horário agendado.

12p. **Por último (assinatura na web pelo Asaas, D-084)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261106000001_assinatura_web.sql` (migração 0026) e clique em **Run**. Ela faz `my_access` dizer de onde vem o direito (`provider`: as lojas, a web ou a equipe) e cria a tabela `billing_checkouts` (o Checkout do Asaas ligado à pessoa, só o resumo do identificador) com as funções `billing_checkout_record`, `billing_checkout_person` e `billing_person_by_external_ref`, só com a chave de serviço, para a função do servidor `assinatura-web`. Não muda nenhum dado nem o acesso de ninguém. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21n. A função do servidor, os segredos e o Asaas estão em `docs/39_ASAAS.md`, seção 4; enquanto a compra não abre (`SUBSCRIBE_OPEN`), o app não mostra os botões de assinar.

12q. **Por último (categoria "Crédito e parcelas", D-086)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261106000002_categoria_credito.sql` (migração 0027) e clique em **Run**. Ela põe a sétima categoria de gasto na restrição de `category_budgets`, em `set_category_budget` e em `month_budget` (que passa a devolver sete linhas: o app recusa a leitura do orçamento com um número de linhas diferente do dele, então o app novo precisa desta migração, e o app antigo continua funcionando com ela). Não muda nenhum dado. Depois, rode `notify pgrst, 'reload schema';` e a conferência do passo 21o.

12r. **Por último (compra no cartão pelo Telegram e pelo WhatsApp, D-089 C)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261109000001_chat_cartao.sql` (migração 0028) e clique em **Run**. Ela acrescenta `entry_id` a `chat_messages`, recria `clarevo_chat_log` (com o lançamento do cartão) e `clarevo_chat_undo` (DESFAZER também desfaz a compra), e cria `clarevo_chat_add_card_purchase`, `clarevo_chat_purchase`, `clarevo_chat_fold` e as funções do servidor `whatsapp_add_card_purchase` e `telegram_add_card_purchase` (só a chave de serviço). Nenhum dado existente é alterado. Depois dela, publique de novo as funções `telegram` e `whatsapp` (o conteúdo gerado em `supabase/functions/`), porque a mensagem "farmácia 41 cartão" passa a chamar a função nova; o app não muda. Se o SQL Editor avisar operação destrutiva (o `drop function` da `clarevo_chat_log`), confirme: a função é recriada na linha seguinte.

12s. **Por último (importar a fatura com as parcelas em andamento, D-089 B)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261109000002_importar_parcelas.sql` (migração 0029) e clique em **Run**. Ela acrescenta `installment_offset` a `card_entries` (0 em tudo o que já existe), põe a coluna na visão `card_entry_items` e no retorno das funções de cartão (`clarevo_entry_json`), e recria `import_records` (a linha com a parcela escrita vira a compra com as parcelas que faltam) e `update_card_entry` (carrega o deslocamento, mantém a distância das faturas ao corrigir a data e recusa passar de 48 parcelas no total), e `month_budget` (a parcela da compra importada em andamento conta no mês certo do orçamento). Nenhum dado existente muda. Depois, recarregue o esquema da API (`notify pgrst, 'reload schema';`): o app novo lê a coluna nova da visão.

12t. **Por último (recebimento do fim do mês que conta no mês seguinte, D-089 A)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261109000003_recebimento_mes_seguinte.sql` (migração 0030) e clique em **Run**. Ela acrescenta `next_month` e `counted_month` a `financial_records` (false e o mês da data em tudo o que já existe), recria `create_record` e `update_record` com `p_next_month` no fim (o app antigo continua funcionando) e faz `month_totals`, `months_overview` e `set_month_check` contarem pelo mês em que o registro conta. Nenhum dado existente muda. Depois, recarregue o esquema da API (`notify pgrst, 'reload schema';`). Aplique antes de publicar o app novo: a lista do mês do app novo lê `counted_month`.

12u. **Função do servidor da assinatura pelas lojas (D-090), sem migração.** Quando o RevenueCat estiver pronto (`docs/42_ASSINATURA_LOJAS.md`, seção 4): em Edge Functions, criar a função `assinatura-lojas` pelo editor, colar todo o conteúdo de `supabase/functions/assinatura-lojas/index.ts`, desligar a verificação de JWT e publicar; os segredos `REVENUECAT_API_KEY` e `REVENUECAT_WEBHOOK_TOKEN` são do Enzo, à mão. A função usa `billing_apply` e `billing_person_by_external_ref`, que já estão no banco (migrações 0023 e 0026): nenhuma consulta nova a rodar no SQL Editor.

12v. **Por último (prioridade das metas, D-093)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261111000001_metas_ordem.sql` (migração 0031) e clique em **Run**. Ela acrescenta `priority` a `goals` (vazia em tudo o que já existe: as metas continuam na ordem de criação), põe a coluna na visão `goal_items`, recria `goals_guard` (trocar só a ordem não sobe a versão da meta) e `clarevo_track_activity` (ordenar não conta como anotação) e cria `set_goal_order`. Nenhum dado existente muda.

12w. **Por último (investimentos, D-093, `docs/45_INVESTIMENTOS.md`)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261111000002_investimentos.sql` (migração 0032) e clique em **Run**. Ela cria as tabelas `investments` e `investment_movements` (com RLS e apagadas em cascata com o contexto), a visão `investment_items` e as sete funções (`create_investment`, `update_investment`, `set_investment_status`, `delete_investment`, `add_investment_movement`, `update_investment_movement` e `delete_investment_movement`), e acrescenta as ações novas a `record_operations`. Nenhum dado existente muda. O SQL Editor avisa "Potential issue detected" (operações destrutivas) antes de rodar: é esperado, por causa dos `delete` dentro das funções novas e da troca das duas restrições de `record_operations`; confirme. Depois, recarregue o esquema da API (`notify pgrst, 'reload schema';`). Aplique a 0031 e a 0032 antes de publicar o app novo: a aba Investir e "Ordenar metas" usam as funções novas.

12y. **Por último (Pix mês a mês na assinatura pela web, D-093, `docs/39_ASAAS.md`, seção 6)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261111000003_pix_mes_a_mes.sql` (migração 0033) e clique em **Run**. Ela deixa a origem `pix` nas restrições de `plan_entitlements` e de `billing_events`, põe o mês pago com Pix depois do benefício, da cortesia e do Plano Família em `clarevo_access` e cria a tabela `billing_pix_payments` (cada pagamento por Pix: só o resumo do identificador da cobrança, a pessoa, o plano e o dia do pagamento, apagada com a pessoa) com as funções `billing_pix_apply` e `billing_pix_person`, só com a chave de serviço, para a função do servidor `assinatura-web`. Nenhum dado existente muda nem o acesso de ninguém. O SQL Editor pode avisar "Potential issue detected" por causa da troca das duas restrições (`drop constraint`): é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e rode a conferência do passo 21u.

12z. **Por último (níveis de conta, D-095, `docs/48_NIVEIS.md`)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261112000001_niveis.sql` (migração 0034) e clique em **Run**. Ela cria a tabela `account_marks` (quais marcos a pessoa já alcançou e quando, para o nível nunca descer; nenhum valor), a função `my_account_marks`, que devolve à própria pessoa os 18 marcos do nível da conta, lidos do registro das operações dela, e o gatilho `persons_forget_anonymous`, que apaga os marcos, o Checkout e os pagamentos por Pix de quem fica anônimo ao excluir a conta. Não muda nenhum dado existente. O SQL Editor pode avisar "Potential issue detected" por causa das linhas `delete` dentro do gatilho: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e rode a conferência do passo 21v.
12aa. **Por último (ficha ampliada dos investimentos, D-099, `docs/45_INVESTIMENTOS.md`, seção 7)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261113000001_investimentos_ficha.sql` e rode. O SQL Editor pode avisar "Potential issue detected" por causa das linhas `drop function` (as quatro funções de escrita dos investimentos voltam com um parâmetro a mais no fim): é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`), publique de novo a função `indices` (passo 12x; agora ela busca também a Selic do mês e a poupança) e confira (21w). Aplicar antes do merge do pull request que traz a ficha.
12ab. **Por último (plano de aportes e investimento ligado à meta, D-099 P2, `docs/45_INVESTIMENTOS.md`, seção 8)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261114000001_investimentos_plano_meta.sql` (migração 0036) e rode. Ela cria a tabela `investment_plans` (o valor por mês que a pessoa planeja aportar, só no Pessoal, uma linha por contexto) e a função `set_investment_plan`, acrescenta a coluna `goal_id` aos investimentos (a meta ligada, só informação) e à visão `investment_items`, e troca por dentro `create_investment` e `update_investment` (mesmos parâmetros). Não muda nenhum dado existente. O SQL Editor pode avisar "Potential issue detected" por causa das linhas `delete` e `drop constraint`: é esperado, confirme. A função `indices` não muda. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21x). Aplicar antes do merge do pull request que traz o plano.
12ac. **Por último (preço do Tesouro, cota dos fundos e meta que lê os investimentos, D-099, `docs/45_INVESTIMENTOS.md`, seções 9 e 10)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261114000002_investimentos_precos.sql` (migração 0037) e rode. Ela acrescenta aos investimentos a quantidade de títulos ou de cotas e o CNPJ do fundo (com a visão `investment_items` e as funções `create_investment` e `update_investment`, que mudam só por dentro, com os mesmos parâmetros), acrescenta às metas a origem do valor guardado (com a visão `goal_items`) e cria a função `set_goal_value_source`. Não muda nenhum dado existente. O SQL Editor pode avisar "Potential issue detected" por causa das linhas `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`), confira (21y) e publique a função `precos` (passo 12ad). Aplicar antes do merge do pull request que traz o preço público.
12ad. **Função do servidor dos preços públicos (D-099), sem segredo.** Em Edge Functions, criar a função `precos` pelo editor, colar todo o conteúdo de `supabase/functions/precos/index.ts`, publicar e deixar a verificação de JWT do painel (**"Verify JWT with legacy secret"**) **desligada**, como a `indices`: a própria função confere a sessão da pessoa no Supabase Auth. Ela busca nos dados abertos o preço do dia dos títulos do Tesouro Direto (Tesouro Transparente) e a cota mais recente dos fundos (Informe Diário da CVM, um arquivo por mês, de 4 a 11 MB), e recebe só os CNPJs dos fundos (dado público do fundo). Não guarda nada em banco: a resposta fica 6 horas na memória da função. Não há segredo a cadastrar; `CLAREVO_APP_URL` é opcional. Sem a função, o detalhe do investimento diz que não conseguiu buscar o preço publicado, e o resto funciona.
12ae. **Por último (foto do perfil, pedido do Enzo em 16/11/2026)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261116000001_foto_perfil.sql` (migração 0038) e rode. Ela cria a tabela `person_photos` (uma foto por pessoa, até 150 KB, só para ela), o gatilho que apaga a foto quando a conta é excluída e as funções `set_my_photo` e `my_photo`. Não muda nenhum dado existente nem mexe em funções antigas. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21z). Aplicar antes do merge do pull request que traz a foto do perfil: sem a migração, o app mostra as iniciais e "Não foi possível salvar a foto agora" ao tentar pôr uma.
12af. **Por último, rodada de 17/11/2026, primeiro (taxa com data de fim e descrição dos investimentos, D-104, `docs/45_INVESTIMENTOS.md`, seção 12)**, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261117000001_investimentos_taxa_descricao.sql` (migração 0039) e rode. Ela acrescenta aos investimentos quatro colunas opcionais (`rate_until`, a data de fim da taxa; `rate_after_bp`, a taxa de depois; `rate_condition`, a condição da taxa; e `description`, a descrição livre), com as três regras delas, põe as quatro colunas no fim da visão `investment_items` e cria duas funções auxiliares fechadas para o app (`clarevo_investment_rate_step` e `clarevo_investment_description`); `create_investment` e `update_investment` mudam só por dentro, com os mesmos parâmetros. Não muda nenhum dado existente. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21aa).
12ag. **Por último, rodada de 17/11/2026, segundo (gasto e recebimento ligados, subcategorias e troca de tipo, D-107)**, só depois da 0039, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261117000002_lancamentos_vinculos.sql` (migração 0040) e rode. Ela acrescenta a `financial_records` a subcategoria (`subcategory`), a marca do gasto ligado depois a uma conta ou fatura (`linked_payment`) e a ligação do recebimento a um investimento e ao rendimento gravado nele (`investment_id` e `investment_movement_id`), com as três regras; deixa o lançamento importado ser ligado e editado como qualquer outro (a restrição da importação passa a conferir só o formato da chave); recria o guarda de `financial_records` (o tipo e a ligação só mudam dentro das funções de vínculo); e troca seis funções do app por versões com os parâmetros novos no fim, com valor padrão: `create_record` (`p_subcategory`, `p_investment_id`), `update_record` (`p_kind`, `p_subcategory`, `p_investment_id`, `p_link_investment`), `pay_commitment` e `pay_invoice` (`p_record_id`, o gasto que já existe vira o pagamento) e `undo_commitment_payment` e `undo_invoice_payment` (`p_keep_record`, desfaz mantendo o gasto). `delete_record` muda só por dentro (o rendimento ligado sai junto), e as duas auxiliares novas (`clarevo_check_subcategory` e `clarevo_income_investment`) ficam fechadas para o app. Ela também recria `clarevo_chat_undo` (o "desfazer" pelo WhatsApp e pelo Telegram de um gasto que virou pagamento de fatura no app responde o caminho no app, sem apagar nada) e aceita esse resultado novo na restrição de `chat_messages`; publique as funções `whatsapp` e `telegram` deste ramo antes ou junto desta migração (com a função antiga e o banco novo, esse caso raro fica sem resposta, mas nada quebra). As assinaturas antigas saem para não haver chamada ambígua; o app anterior continua funcionando, porque chama sem os parâmetros novos. Nenhum dado existente muda. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop function` e `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ab).
12ah. **Por último, rodada de 17/11/2026, terceiro (níveis: queda com aviso e Esmeralda, D-111, `docs/48_NIVEIS.md`)**, depois da 0040 (ela usa a coluna `investment_movement_id` que a 0040 cria: o rendimento gravado por um recebimento ligado também conta para o marco), numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261117000003_niveis_queda_esmeralda.sql` (migração 0041) e rode. Ela acrescenta os 6 marcos de "Investimentos e reserva" à lista de `account_marks`, cria a tabela `account_level_clock` (desde quando conta o tempo sem anotar de cada pessoa: a primeira leitura do nível pelo app com a regra e a última anotação de gasto ou recebimento; nenhum valor, com RLS e sem leitura direta, apagada com a pessoa) e troca `my_account_marks()` por `my_account_marks(p_level_state boolean default false)`, que continua aceitando a chamada sem parâmetro do app anterior; o gatilho de quem fica anônimo ao excluir a conta apaga também a contagem. Nenhum dado existente muda. O SQL Editor pode avisar "Potential issue detected" por causa das linhas `drop function`, `drop constraint` e `delete`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ac).
12ai. **Por último, rodada de 17/11/2026, quarto (Espaço Negócio, D-113, `docs/52_ESPACO_NEGOCIO.md`)**, depois da 0041, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261117000004_espaco_negocio.sql` (migração 0042) e rode. Ela acrescenta o tipo de espaço `negocio` (`alter type ... add value if not exists`; o valor novo só é usado dentro do corpo de funções plpgsql, então a migração inteira roda numa consulta só, como o SQL Editor faz), a ligação dos dois lados da retirada (`financial_records.paired_record_id`) com o guarda `financial_records_pair_guard` (`retirada_ligada`), o guarda das metas (`goals_context_guard`: meta não entra no negócio), o orçamento pelas categorias do tipo de espaço e as 6 funções do app (`create_business`, `rename_business`, `end_business`, `create_business_withdrawal`, `delete_business_withdrawal` e `move_record`), com as 6 ações novas em `record_operations` (91 no total); a limpeza dos 6 meses passa a apagar também o negócio encerrado. Um negócio por pessoa (`ja_tem_negocio`). Depois da revisão independente (D-113a), a retirada e o mover tomam a mesma trava de `end_business` antes de conferir, e a migração recria `clarevo_chat_create_code` e `clarevo_chat_link` (internas, fechadas para o app) para o código de ligar o WhatsApp ou o Telegram recusar o negócio (`contexto_invalido`); as funções do servidor `whatsapp` e `telegram` não mudam. Nenhum dado existente muda, e o app anterior continua funcionando (ele só lê o Pessoal e a Família, e as funções que ele chama mantêm as assinaturas). O SQL Editor avisa "Potential issue detected" por causa das linhas `drop constraint` (as restrições recriadas com os valores novos): é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ad). **Sempre antes do merge:** o app novo lê o espaço `negocio` e chama as funções novas.

12aj. **Rodada de 23/11/2026 (negócio compartilhado, D-116 e D-120, `docs/52_ESPACO_NEGOCIO.md`, seção 5)**, depois da 0042, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261123000001_negocio_compartilhado.sql` (migração 0043) e rode. Ela cria a chave do Clarevo Plus (`plus_settings`, uma linha, **fechada**: `open_from` nulo), os convites do negócio (`business_invites`, com as regras do convite da Família: só o resumo do código, 7 dias, uso único), a visão `business_member_items` e as 8 funções do app (`plus_status`, `create_business_invite`, `cancel_business_invite`, `preview_business_invite`, `accept_business_invite`, `leave_business`, `remove_business_member` e `set_business_member_role`), com 6 ações novas em `record_operations` (97 no total). Também recria `end_business` (cancela os convites pendentes), `clarevo_erase_person` (quem administra um negócio com outras pessoas recebe `negocio_com_membros` ao excluir a conta), a atividade e a lista do que vale em só ver e exportar. Com o Plus fechado, ninguém consegue convidar (`plus_indisponivel`), então nada muda para quem usa o app. Nenhum dado existente muda. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ae). **Pode ser antes ou depois do merge:** enquanto o Plus estiver fechado, o app novo funciona sem esta migração (ele conta a falta de `plus_status` como Plus fechado e só lê as pessoas e os convites do negócio com o Plus aberto). **Abrir o Plus** é decisão do Enzo, com preço e lojas prontos: `select public.clarevo_staff_set_plus(now());` (e `select public.clarevo_staff_set_plus(null);` fecha de novo).

12ak. **Rodada de 24/11/2026 (movimentos do negócio, D-121, `docs/52_ESPACO_NEGOCIO.md`, seção 7)**, depois da 0043, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261124000001_negocio_movimentos.sql` (migração 0044) e rode. Ela cria o tipo do negócio, opcional (`financial_contexts.business_profile`: sem CNPJ, MEI, ME ou EPP), e as funções `set_business_profile` e `create_business_contribution` (trazer dinheiro do Pessoal para o negócio, ligado nos dois lados como a retirada); recria `delete_business_withdrawal` (exclui também esse par), `clarevo_business_json` (com o tipo) e a atividade; o orçamento do negócio não muda (as categorias novas do app são lançamentos comuns); 2 ações novas em `record_operations` (99 no total). Nenhum dado existente muda; o app anterior continua funcionando. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21af). **Sempre antes do merge:** o app novo lê o tipo do negócio e chama as funções novas. A 0043 vem antes (12aj).

12al. **Rodada de 25/11/2026 (a receber e marcas do negócio, D-122, `docs/52_ESPACO_NEGOCIO.md`, seção 8)**, depois da 0044, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261125000001_negocio_a_receber.sql` (migração 0045) e rode. Ela cria o "a receber" do negócio (`business_receivables`, com RLS de leitura e as funções `create_receivable`, `update_receivable`, `delete_receivable` e `receive_receivable`), a ligação da entrada recebida (`financial_records.receivable_id`, com os gatilhos que guardam o vínculo e reabrem o "a receber" quando a entrada é excluída) e as marcas da entrada do negócio (`has_invoice` e `payer_kind`); recria `create_record` e `update_record` com `p_marks` no fim (as assinaturas antigas saem; a chamada do app anterior continua valendo), `move_record` (a entrada de um "a receber" não muda de espaço) e a limpeza dos 6 meses; 4 ações novas em `record_operations` (103 no total). Nenhum dado existente muda. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop function` e `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ag). **Sempre antes do merge:** o app novo chama as funções novas.
12am. **Rodada de 26/11/2026 (negócio com equipe no Plus, D-123, `docs/52_ESPACO_NEGOCIO.md`, seção 9)**, depois da 0045, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261126000001_negocio_equipe.sql` (migração 0046) e rode. Tudo continua desligado até o Plus abrir. Ela cria o papel Contabilidade no negócio compartilhado (`context_memberships.accountant` e o papel `contabilidade` no convite: só lê aquele negócio, fora do limite de 6 pessoas e da regra de um negócio por vez, até 3 por negócio), a pergunta da sociedade (`financial_contexts.business_partnership` e `set_business_partnership`), passar a administração (`transfer_business_admin`) e a lista dos negócios que a pessoa acompanha (`my_accounting_businesses`); recria a visão `business_member_items`, convidar, aceitar, mudar o papel, sair e remover (os convites pendentes de quem sai são cancelados), encerrar e a exclusão da conta (a Contabilidade não impede encerrar nem excluir); 2 ações novas em `record_operations` (105 no total). Nenhum dado existente muda. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop constraint`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ah). **Sempre antes do merge.**

12an. **Rodada de 26/11/2026 (plano anual, D-125 e D-127, `docs/42_ASSINATURA_LOJAS.md` e `docs/39_ASAAS.md`)**, depois da 0046, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261127000001_plano_anual.sql` (migração 0047) e rode. A compra continua fechada (`SUBSCRIBE_OPEN`): nada novo é vendido. Ela acrescenta o período (`period`, `mensal` ou `anual`, com `mensal` como padrão) a `plan_entitlements`, `billing_checkouts` e `billing_pix_payments` (tudo o que já existe fica mensal, que é o que era); troca `billing_apply`, `billing_checkout_record` e `billing_pix_apply` por versões com `p_period` no fim (padrão `mensal`; as assinaturas antigas saem para a chamada da função do servidor, por nome, não ficar ambígua, e a chamada sem o período continua valendo); faz `billing_checkout_person`, `billing_pix_person` e `billing_person_by_external_ref` devolverem também o período; conta 12 meses por pagamento anual com Pix, na mesma sequência do mensal; e faz `clarevo_access` (e com ela `my_access`) dizer o período da assinatura em vigor (`period`; nulo fora da assinatura). Nenhuma função nova para o app (130 continuam), nenhuma ação nova em `record_operations` (105), nenhum dado muda de valor e o acesso de ninguém muda. O SQL Editor avisa "Potential issue detected" por causa das linhas `drop function`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ai). **Pode ser antes ou depois do merge:** o app novo lê `my_access` sem o período (banco de antes) e só não diz "anual"; o app publicado ignora a chave nova; e as funções do servidor deste ramo só mandam o período quando é anual, então funcionam com o banco de antes enquanto ninguém tem o anual. **Logo depois de aplicar a 0047 e conferir (21ai), antes de qualquer teste do anual** (compras de teste nas lojas, `docs/42`, seção 4, passo 9; itens j e k do sandbox do Asaas, `docs/39`, seção 4, passo 7) e, claro, antes de abrir a compra, publique de novo pelo editor as funções `assinatura-web` e `assinatura-lojas` (todo o conteúdo de `supabase/functions/assinatura-web/index.ts` e de `supabase/functions/assinatura-lojas/index.ts`, verificação de JWT desligada, como em `docs/39`, seção 4, passo 4, e em `docs/42`, seção 4, passo 7; o Claude Chrome pode preparar no editor, e o Enzo confere e clica em Deploy). **Feito em 26/11/2026:** a 0047 aplicada em `clarevo-producao` (371 linhas no editor, "Success. No rows returned"), o esquema recarregado e a conferência 21ai igual ao esperado (3, 3, 3, 0, 1, 0, 105, 130); a `assinatura-web` publicada de novo com o anual (1053 linhas, igual ao GitHub, "Verify JWT with legacy secret" desligado). **Pendente:** a `assinatura-lojas` não existe em produção (as funções são `assinatura-web`, `indices`, `precos`, `telegram` e `whatsapp`) e não foi publicada: ela é criada só pelo Enzo no passo 7 da seção 4 do `docs/42`, junto com o RevenueCat e os segredos dele, já na versão com o anual. Nenhum segredo foi mexido. A função de antes não conhece os produtos anuais das lojas nem o Checkout anual do Asaas: as compras de teste do anual não aparecem, a troca de mensal para anual numa conta de teste termina o acesso, e o app novo na web, ao pedir o anual, recebe um Checkout mensal de R$ 29,90 sem aviso. **Depois que alguém tiver o anual (compras de teste e sandbox inclusive), nunca volte essas duas funções para uma versão sem o anual:** a de antes grava "mensal" no lugar do anual, encerra o acesso do anual da loja e, depois de 4 meses, o do anual no cartão, e grava um pagamento de um ano com Pix como de um mês, para sempre. Para corrigir algo, publique a versão atual com a correção.

12ao. **Rodada de 26/11/2026 (assinar na web durante o teste grátis, D-129, `docs/39_ASAAS.md`, seção 8)**, depois da 0047, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261127000002_assinar_no_teste.sql` (migração 0048) e rode. A compra continua fechada (`SUBSCRIBE_OPEN`): nada novo é vendido. Ela acrescenta `billing_pix_payments.starts_on` (o dia em que começa o período de um pagamento por Pix feito no teste grátis: o fim do teste; nulo, o dia do pagamento, como antes; nenhuma linha que já existe muda); troca `billing_apply` por uma versão com `p_valid_from` no fim (padrão nulo; só na web, nunca depois do fim do direito nem a mais de 31 dias; a assinatura antiga sai para a chamada da função do servidor, por nome, não ficar ambígua, e a chamada sem `p_valid_from` continua valendo); e refaz `billing_pix_apply` com a mesma assinatura, para o pagamento feito no teste começar no fim do teste (pelo dia pago e pela mesma conta do fim do teste de `my_access`, e não pela situação na hora do aviso; revisão de 26/11/2026). Nenhuma função nova para o app (130 continuam), nenhuma ação nova em `record_operations` (105), nenhum dado muda de valor e o acesso de ninguém muda. O SQL Editor avisa "Potential issue detected" por causa da linha `drop function`: é esperado, confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21aj). **Pode ser antes ou depois do merge** (o app publicado e a `assinatura-web` publicada hoje funcionam com ela), **mas sempre antes de publicar de novo a `assinatura-web` deste ramo**: a função nova manda `p_valid_from` na assinatura marcada para o fim do teste, e o banco de antes recusaria esse aviso. Depois de aplicar e conferir, publique de novo a `assinatura-web` (todo o conteúdo de `supabase/functions/assinatura-web/index.ts`, verificação de JWT desligada, como em `docs/39`, seção 4, passo 4; o Claude Chrome pode preparar no editor, e o Enzo confere e clica em Deploy). Nunca volte a função para a versão de antes depois que alguém tiver assinado no teste: ela cria a primeira cobrança hoje e não conhece a assinatura marcada (o acesso continuaria certo, mas a próxima assinatura feita no teste seria cobrada no dia). **Feito:** a 0048 aplicada em produção em 26/11/2026 (228 linhas no editor, a última `end $$;`, igual ao GitHub; "Success. No rows returned"), seguida do `notify pgrst, 'reload schema';` e da conferência 21aj (1, 2, 1, 1, 0, 0, 105, 130); só depois, em 27/11/2026, a `assinatura-web` publicada de novo (1165 linhas, igual ao GitHub, "Verify JWT with legacy secret" desligado).

12ap. **Rodada de 27/11/2026 (Telegram no espaço Negócio, `docs/35_TELEGRAM.md`, seção 1a)**, depois da 0048, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261127000003_telegram_negocio.sql` (migração 0049, 508 linhas, a última `end $$;`) e rode. O vínculo do Telegram continua no Pessoal ou na Família (o código de ligar ainda recusa o negócio, D-113a); a mensagem que começa com a palavra "negócio" passa a anotar no espaço Negócio da própria pessoa. Ela cria as internas `clarevo_own_business` e `clarevo_own_business_locked` (o negócio ativo que a pessoa criou, como dona e titular com escrita; o de outra pessoa, do Plus desligado, não conta, e a resposta é a mesma de quem não tem negócio); troca `clarevo_chat_add_record` e `clarevo_chat_add_card_purchase` por versões com `p_business` no fim (padrão falso, como antes; as assinaturas antigas saem para a chamada das funções de cada canal não ficar ambígua); refaz `clarevo_chat_note` e `clarevo_chat_link` com a mesma assinatura (devolvem `"negocio": true` na ajuda e no ligado de quem tem o próprio negócio); acrescenta o resultado `sem_negocio` a `chat_messages`; e cria as funções do servidor `telegram_add_business_record`, `telegram_add_business_card_purchase`, `whatsapp_add_business_record` e `whatsapp_add_business_card_purchase` (só a chave de serviço, com os mesmos argumentos das de anotar de sempre: o espaço nunca vai na chamada). Anotar no negócio passa pelas mesmas `create_record` e `add_card_purchase` em nome da pessoa: autoria, permissão de escrita e a trava "só ver e exportar" (`sem_assinatura`) são as de sempre. Nenhuma função nova para o app (130 continuam), nenhuma ação nova em `record_operations` (105), nenhum dado muda. O SQL Editor avisa "Potential issue detected" por causa das duas linhas `drop function`: é esperado, confirme (cada função volta logo depois, na mesma transação). Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ak). **Ordem: primeiro a migração, depois a função.** A função `telegram` publicada hoje continua funcionando com a 0049 (as funções que ela chama mantêm nomes, argumentos e respostas, e a chave `negocio` a mais ela ignora; até a função nova, "negócio material 120" segue anotando "Negócio material" no espaço ligado, como hoje). Só depois de aplicar e conferir, publique de novo a função `telegram` (todo o conteúdo de `supabase/functions/telegram/index.ts`, 1762 linhas, verificação de JWT desligada, como no passo 4 da seção 5 de `docs/35`; o Claude Chrome pode preparar no editor, e o Enzo confere e clica em Deploy). Publicada antes da 0049, a função nova responderia "Não foi possível anotar agora" a toda mensagem que começa com "negócio" (as funções novas ainda não existiriam). A função `whatsapp` tem a mesma leitura (1740 linhas) e pode ser publicada de novo depois da 0049, sem pressa: o WhatsApp está em piloto fechado (`docs/36`). Nenhum segredo muda. **Antes do merge:** o app novo ensina a palavra na tela do Telegram, no guia e na tela do negócio; com a função de antes, a pessoa que seguir a dica teria a anotação no espaço ligado, com "Negócio" na descrição. **Feito:** a 0049 aplicada em produção em 27/11/2026, seguida do `notify pgrst, 'reload schema';` e da conferência 21ak (4, 4, 0, 2, 1, 0, 105, 130); só depois, no mesmo dia, a `telegram` publicada de novo (1762 linhas, igual ao GitHub, "Verify JWT with legacy secret" desligado). A `whatsapp` continua na versão de antes (piloto fechado).

12aq. **Rodada de 27/11/2026 (desistência em 7 dias pela web, D-131, item F, `docs/39_ASAAS.md`, seção 9), desligada**, depois da 0049 (não depende da 0051, o aviso de fim do teste: as duas podem ser aplicadas em qualquer ordem, cada uma numa consulta nova), numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261128000001_desistencia.sql` (migração 0050, 390 linhas, a última `end $$;`) e rode. A desistência continua desligada no app e na função (`WITHDRAWAL_OPEN`): nada muda para ninguém. Ela cria a tabela `billing_withdrawals` (um pedido de desistência por compra: a pessoa, a origem, `web` para a assinatura no cartão ou `pix`, o resumo SHA-256 da assinatura ou da cobrança no Asaas, o plano, o período, o valor, o dia de onde o prazo contou, a hora do pedido, a situação, `pedida`, `devolvida` ou `abandonada`, as tentativas, uma trava de tentativa, a hora do encerramento e, só quando a equipe encerra, uma nota curta; nenhum dado do pagamento; RLS ligada, nenhuma política e nenhum privilégio, nem para a chave de serviço; some com a conta, em cascata ou, no ramo anônimo da exclusão, pelo gatilho `persons_forget_anonymous`, cuja função `clarevo_forget_anonymous` esta migração refaz com a linha nova); a interna `clarevo_withdrawal_access_after` (o acesso que fica depois da desistência, pela mesma conta de `billing_apply` e `billing_pix_apply`, numa subtransação desfeita, sem gravar nada); as funções do servidor `billing_withdrawal_options`, `billing_withdrawal_begin` e `billing_withdrawal_finish`, só com a chave de serviço, para a função `assinatura-web`; e a da equipe `clarevo_staff_close_withdrawal` (encerra no SQL Editor um pedido que ficou sem devolução, como devolvido ou abandonado, com uma nota; ninguém de fora executa, `docs/39`, seção 9). Nenhuma função existente muda de assinatura nem de resposta (`clarevo_forget_anonymous` só passa a apagar também os pedidos), nenhuma função nova para o app (130 continuam), nenhuma ação nova em `record_operations` (105), nenhum dado muda. **Pode ser antes ou depois do merge:** o app publicado e a `assinatura-web` publicada não usam nada disso. O app novo, com a desistência desligada, só pergunta à função (ação `desistencia`) quando alguém com assinatura pela web (cartão ou Pix) abre a tela Assinatura com `?assinar=teste`: a `assinatura-web` publicada hoje responde 400 a essa pergunta, e a deste ramo, com a chave de produção, 503 "indisponivel"; nos dois casos a tela não mostra nada, e nada muda no banco nem no Asaas. Se o SQL Editor avisar "Potential issue detected" por causa das linhas `delete` e `update` dentro das funções (nenhuma roda ao aplicar), confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21al). **Ordem: primeiro a migração, depois a função.** Só depois de aplicar e conferir, publique de novo a `assinatura-web` deste ramo (todo o conteúdo de `supabase/functions/assinatura-web/index.ts`, 1564 linhas, verificação de JWT desligada, como em `docs/39`, seção 4, passo 4; o Claude Chrome pode preparar no editor, e o Enzo confere e clica em Deploy): com a desistência desligada, a chave de produção recusa "desistencia" e "desistir" (503 "indisponivel"), e a do sandbox atende, para os itens (o) a (u) de `docs/39`, seção 8. A única outra mudança: no aviso de estorno do Asaas (`PAYMENT_REFUNDED`, `PAYMENT_REFUND_IN_PROGRESS`), com a cobrança já estornada, a função também chama `billing_withdrawal_finish` para marcar como devolvido o pedido de desistência daquela compra; sem pedido (todas as compras, enquanto a desistência estiver desligada), nada muda, e o aviso nunca falha por isso. Publicada antes da 0050, a função nova responde "indisponivel" às duas ações (a função do banco ainda não existe), ignora a resposta 404 no aviso de estorno, e o resto continua igual. Ligar a desistência é outro passo, depois do advogado (`docs/39`, seção 9, "Para ligar"). Em produção, ainda não aplicada. **Feito em 29/11/2026:** a 0050 aplicada em produção, com o `notify pgrst` e a conferência 21al (1, 1, 0, 3, 2, 1, 0, 105, 130), e, depois da 0051, a `assinatura-web` publicada de novo (1564 linhas, igual ao GitHub, "Verify JWT with legacy secret" desligado); a desistência continua desligada.

12ar. **Rodada de 27/11/2026 (aviso de fim do teste por e-mail, D-131, item E, `docs/53_AVISOS_POR_EMAIL.md`), tudo desligado**, depois da 0049 (não depende da 0050, a desistência: as duas podem ser aplicadas em qualquer ordem, cada uma numa consulta nova), numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261128000002_aviso_fim_do_teste.sql` (migração 0051, 361 linhas, a última `end $$;`) e rode. **Nada é posto na fila e nada é enviado:** o interruptor nasce desligado, e o envio de verdade ainda depende da chave do Resend, que só o Enzo põe. Ela acrescenta o interruptor `billing_settings.trial_notice_mode` (`desligado`, o padrão; `ensaio`; `ligado`), mudado só por `clarevo_staff_set_trial_notice_mode` no SQL Editor; cria a tabela `trial_notices` (um aviso por pessoa e dia de fim do teste, sem e-mail: a pessoa, o dia, a situação, as horas e o identificador do Resend ou um código de erro; RLS ligada, nenhuma política e nenhum privilégio, nem para a chave de serviço; sai 6 meses depois do fim do teste e, na hora, com a conta, em cascata ou pelo gatilho novo `persons_trial_notice_cleanup`); as internas `clarevo_trial_notice_window` (9h às 18h de Brasília), `clarevo_trial_notice_eligible` e `clarevo_trial_notice_due` (quem tem o fim do teste daqui a 2 dias, pela mesma conta de `my_access`, sem assinatura, sem a assinatura no cartão marcada para o fim do teste, sem Família coberta, benefício nem cortesia, com e-mail confirmado; antes do início da cobrança, ninguém) e `clarevo_trial_notice_prepare` (a fila do dia, que o pg_cron vai rodar); e as funções do servidor `trial_notice_claim` e `trial_notice_finish`, só com a chave de serviço, para a função `aviso-fim-do-teste`. Nenhuma função existente muda, nenhuma função nova para o app (130 continuam), nenhuma ação nova em `record_operations` (105), nenhum dado muda. **Pode ser antes ou depois do merge:** o app publicado e as funções publicadas não usam nada disso. Se o SQL Editor avisar "Potential issue detected" por causa das linhas `delete` e `update` dentro das funções (nenhuma roda ao aplicar), confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21am). **Não faz parte deste passo** (fica com o Enzo, depois do advogado e com a compra aberta, na ordem de `docs/53`, seção 4): publicar a função `aviso-fim-do-teste` (todo o conteúdo de `supabase/functions/aviso-fim-do-teste/index.ts`, 442 linhas, verificação de JWT desligada), o token `AVISOS_EMAIL_TOKEN` (nos segredos das funções e no Vault), a extensão pg_net, os dois agendamentos, o ensaio, a chave `RESEND_API_KEY` e, por último, o interruptor em `ligado`. Para desligar a qualquer momento: `select public.clarevo_staff_set_trial_notice_mode('desligado');` (`docs/53`, seção 5). **Feito em 29/11/2026:** a 0051 aplicada em produção, depois da 0050, com o `notify pgrst` e a conferência 21am (1, desligado, 1, 2, 6, 1, 0, 105, 130); o aviso continua desligado, e a função `aviso-fim-do-teste` não foi criada (fica para quando o aviso for ligado).

12as. **Rodada de 04/12/2026 (registro de acesso do Marco Civil, A5, D-138)**, depois da 0051, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000001_registro_de_acesso.sql` (migração 0052, 285 linhas, a última `grant execute on function public.log_app_access() to authenticated;`) e rode. Ela cria a tabela `access_logs` (a conta, o IP e a data e a hora em UTC; no máximo uma linha por pessoa e IP por hora: outro IP na mesma hora vira outra linha; sem chave estrangeira, para continuar 6 meses depois da exclusão da conta; RLS ligada, nenhuma política e nenhum privilégio, nem para a chave de serviço), a tabela `access_log_holds` (uma linha por pedido de guarda de uma autoridade: a conta, o motivo, a hora do pedido e a data de fim; fechada como a outra), a função do app `log_app_access` (sem parâmetros: o IP vem só do cabeçalho `cf-connecting-ip`, lido pelo banco, nunca mandado pelo app), as da equipe `clarevo_staff_access_log` (para cumprir ordem judicial, no SQL Editor), `clarevo_staff_hold_access_log` e `clarevo_staff_release_access_log` (pôr e tirar uma guarda) e a limpeza `clarevo_purge_access_logs` (apaga o que passou de 6 meses, menos o que uma guarda em vigor preserva, e apaga as guardas vencidas). Com o pg_cron ligado (passo 12o), ela mesma agenda a limpeza todo dia às 6h41 UTC (`clarevo-apagar-registros-de-acesso`). Uma função nova para o app (131), nenhuma ação nova em `record_operations` (105), nenhum dado muda. **Pode ser antes ou depois do merge:** o app publicado não chama a função; o app novo chama em silêncio e, sem a 0052, ignora a falha. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21an).

   **Guardar por mais tempo (Marco Civil, art. 15, § 2º).** Quando uma autoridade pedir que os registros de uma conta sejam guardados além dos 6 meses, rode `select public.clarevo_staff_hold_access_log('<identificador da conta>', '<motivo: quem pediu, o número do pedido e a data>', date 'AAAA-MM-DD');` com o dia até quando guardar. Cada vez que roda, cria um pedido novo: a resposta traz o número dele (`hold_id`) e quantos registros ele guarda, que são os que existiam na hora do pedido (os de depois seguem a regra dos 6 meses; se chegar outro pedido, rode de novo). Um pedido nunca encurta outro: com dois pedidos para a mesma conta, cada um guarda o que pegou até a própria data. Enquanto um pedido vale, a limpeza diária pula o que ele guarda; no dia seguinte ao fim, ele sai sozinho e a limpeza volta a valer para esses registros. Para ver os pedidos de uma conta, `select * from public.access_log_holds where person_id = '<identificador da conta>';`. Para tirar um pedido antes do fim, `select public.clarevo_staff_release_access_log(<número do pedido>);`. Para entregar os registros, `select * from public.clarevo_staff_access_log('<identificador da conta>');`.

   **Limite conhecido.** O registro é feito pelo app (ao entrar e ao voltar para o app), não pelo servidor a cada pedido. Quem usar a chave pública e a sessão fora do app não deixa registro. Um gancho do banco antes de cada pedido (pre-request) resolveria, mas fica fora desta rodada.

12at. **Rodada de 04/12/2026 (aviso do início da cobrança, A11, D-138)**, depois da 0052, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000002_inicio_da_cobranca.sql` (migração 0053, 95 linhas, a última `end $$;`) e rode. Ela refaz `clarevo_access` (a da 0047) com a chave nova `billing_from` no teste grátis: o início da cobrança, só para quem já tinha conta nesse dia (o Resumo do app novo mostra o aviso calmo do início da cobrança). Nenhuma outra resposta muda, nenhum privilégio muda, nenhuma função nova. **Pode ser antes ou depois do merge:** o app publicado ignora a chave nova. Confira junto (21an).

12au. **Rodada de 04/12/2026 (lista de contas excluídas, A19, D-138)**, depois da 0053, numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000003_contas_excluidas.sql` (migração 0054, 143 linhas, a última `end $$;`) e rode. Ela cria a tabela `deleted_accounts` (só o identificador da conta e a hora, por 30 dias; RLS ligada, nenhum privilégio), o gatilho `clarevo_note_deleted_account` em `auth.users` (anota toda exclusão, pelo app ou pelo painel), a limpeza `clarevo_purge_deleted_accounts` (agendada aqui, com o pg_cron, todo dia às 6h47 UTC, `clarevo-apagar-lista-de-excluidas`) e a da equipe `clarevo_staff_redo_deletions`, que refaz as exclusões depois de restaurar uma cópia de segurança. Nenhuma função nova para o app (131), nenhum dado muda. **Pode ser antes ou depois do merge.** Se o SQL Editor avisar "Potential issue detected" por causa das linhas `delete` dentro das funções (nenhuma roda ao aplicar), confirme. Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21an).

   **Antes de restaurar uma cópia de segurança, copie a lista para fora do banco.** A restauração volta o banco inteiro ao dia da cópia, e a lista também: sem a cópia, as exclusões feitas depois desse dia se perdem. Rode `select person_id from public.deleted_accounts;` e, numa outra consulta, os titulares das Famílias, `select context_id, person_id from public.context_memberships where role = 'titular' and revoked_at is null;`, e guarde os dois resultados num arquivo no computador (Results, Export, CSV). Depois de restaurar, rode `select public.clarevo_staff_redo_deletions(array['<identificador>', ...]::uuid[]);` com a lista copiada: a resposta diz quantas foram refeitas (`redone`), quantas já não existiam (`already_gone`) e quais foram recusadas (`failed`). Copie também os pedidos de guarda dos registros de acesso (`select * from public.access_log_holds;`) e, depois de restaurar, rode de novo os que faltarem (12as). E, se a 0057 já tinha rodado e a cópia é de antes dela, rode a 0057 de novo depois de restaurar (12ax): a restauração volta a versão vigente para 1.

   **Uma conta recusada (`failed`) depois de restaurar.** Quase sempre é de quem era titular de uma Família com outras pessoas no dia da cópia e, antes de excluir a conta, passou a titularidade ou tirou as pessoas (refazer dá `transferir_antes`). Ache a Família dela (`select id from public.financial_contexts where owner_person_id = '<identificador recusado>' and kind = 'familia' and ended_at is null;`) e procure esse `id` como `context_id` nos titulares copiados. Se a cópia mostra outra pessoa como titular, rode o bloco A, que passa a titularidade para essa pessoa em nome da pessoa recusada (o `request.jwt.claim.sub` faz o banco agir como ela, só dentro do bloco). Se a Família não aparece nos titulares copiados (foi encerrada), rode o bloco B, que tira as outras pessoas da Família. Depois, rode de novo `clarevo_staff_redo_deletions` só com esse identificador: deve vir `{"redone": 1, "already_gone": 0, "failed": []}`. Os dois blocos estão testados (`supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_contas_excluidas.sql`).

   ```sql
   -- Bloco A: passa a titularidade.
   do $$
   declare
     v_pessoa uuid := '<identificador recusado>';
     v_nova uuid := '<titular da Família nos titulares copiados>';
     v_familia uuid;
   begin
     select c.id into v_familia from public.financial_contexts c
      where c.owner_person_id = v_pessoa and c.kind = 'familia' and c.ended_at is null;
     perform set_config('request.jwt.claim.sub', v_pessoa::text, true);
     perform public.transfer_family_ownership(v_familia, v_nova, 'refazer-' || gen_random_uuid()::text);
     perform set_config('request.jwt.claim.sub', '', true);
   end $$;

   -- Bloco B: tira as outras pessoas da Família.
   do $$
   declare
     v_pessoa uuid := '<identificador recusado>';
     v_familia uuid;
     v_outra uuid;
   begin
     select c.id into v_familia from public.financial_contexts c
      where c.owner_person_id = v_pessoa and c.kind = 'familia' and c.ended_at is null;
     perform set_config('request.jwt.claim.sub', v_pessoa::text, true);
     for v_outra in select m.person_id from public.context_memberships m
                     where m.context_id = v_familia and m.role <> 'titular' and m.revoked_at is null loop
       perform public.remove_family_member(v_familia, v_outra, 'refazer-' || gen_random_uuid()::text);
     end loop;
     perform set_config('request.jwt.claim.sub', '', true);
   end $$;
   ```

12av. **Rodada de 04/12/2026 (Versão 2 dos termos e da política, A10, D-138, decisão D6). Pode ser aplicada a qualquer momento, antes ou depois de publicar o app novo.** Numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000004_aceite_versao_2.sql` (migração 0055, 208 linhas, a última `grant execute on function public.accept_legal_terms(integer, text) to authenticated;`) e rode. Ela cria a tabela `legal_settings` (uma linha: a versão vigente para quem já tem conta, que continua 1; um gatilho, `clarevo_legal_settings_guard`, recusa descer a versão ou apagar a linha, mesmo direto no SQL Editor), faz `clarevo_legal_version()` ler essa linha, cria `clarevo_legal_max_version()` (a mais nova que o banco aceita, 2) e a função da equipe `clarevo_staff_set_legal_version` (a que a 0057 chama no dia da vigência), e deixa o cadastro e o aceite no app (`accept_legal_terms`) aceitarem de 1 até 2. **Nada muda para ninguém:** a vigente continua 1, o app de antes continua pedindo e aceitando a 1, e o app novo só manda a 2 no cadastro a partir do dia do aviso. Nenhuma função nova para o app (131). Depois, recarregue o esquema (`notify pgrst, 'reload schema';`) e confira (21ao).

12aw. **Rodada de 04/12/2026 (avisos de pagamento por até 5 anos, D-138)**, a qualquer momento (não depende das outras), numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000005_avisos_de_pagamento.sql` (migração 0056, 47 linhas, a última `end $$;`) e rode. Ela cria a limpeza `clarevo_purge_billing_events` (apaga os avisos de pagamento já aplicados recebidos há mais de 5 anos, como a Política diz na seção 11; nunca um prazo menor) e, com o pg_cron ligado, agenda a limpeza todo dia às 6h53 UTC (`clarevo-apagar-avisos-de-pagamento`). Ninguém de fora executa. Nenhuma função nova para o app (131), nenhum dado muda hoje (o aviso mais antigo é de novembro de 2026). Se o SQL Editor avisar "Potential issue detected" por causa da linha `delete` dentro da função, confirme. Confira (21ap).

12ax. **Só no dia da vigência da Versão 2 (a [DATA DE VIGÊNCIA] do site, `LEGAL_V2_EFFECTIVE_ON` em `packages/core/src/aceite.ts`), depois da 0055.** Numa nova consulta, cole todo o conteúdo de `supabase/migrations/20261204000006_versao_2_vigente.sql` (migração 0057, uma linha de SQL: `select public.clarevo_staff_set_legal_version(2, date 'AAAA-MM-DD');`, com a data da vigência, que entra no arquivo no dia do lançamento, junto com a constante) e rode. A resposta diz o que aconteceu: `{"resultado": "vigente", "versao_vigente": 2}` (mudou agora: quem tem a Versão 1 passa a ver o aceite da Versão 2 ao abrir o app novo); `ja_vigente` (já tinha mudado); `antes_da_data` (ainda não é o dia, no horário de Brasília: nada mudou, rode de novo no dia); `data_nao_marcada` (o arquivo ainda está com `null`: nada mudou, a data não foi marcada no lançamento). Sem a 0055, dá erro (a função não existe) e nada muda. Ela nunca desce a versão, e nem um `update` direto desce (o gatilho da 0055 recusa com `versao_nao_desce`). **Se restaurar uma cópia de segurança de antes da vigência**, rode a 0057 de novo depois de restaurar: a cópia volta a vigente para 1. Confira (21ap).

**Estado em produção, conferido em 30/12/2026.** A 0052, a 0053, a 0054, a 0055 e a 0056 estão aplicadas no `clarevo-producao` (pelo roteiro do Claude Chrome de 10/12/2026, antes do PR #79) e foram conferidas em 30/12/2026, só com consultas de leitura, pelo Claude Chrome com o Enzo: 21an devolveu 2, 0, 1, 8, 1, 1, 1, 105 e 131; 21ao, 1, 2, 1, 1, 3, 2, 0 e 131; 21ap, 1, 0, 1, `desligado` e 131; as três limpezas estão agendadas (`53 6 * * *`, `47 6 * * *` e `41 6 * * *`, com os comandos esperados); e `access_logs` tinha 1 registro, com o IP (`registros = 1`, `com_ip = 1`), de 10/12/2026. Em seguida, o Enzo abriu a versão web com a conta dele e a contagem subiu para 2, as duas com o IP, com a hora do acesso (23h54 de Brasília): o registro de acesso funciona em produção. Entre 10/12 e 30/12 ninguém abriu a versão web com a conta aberta (o app de teste do celular não registra). A 0057 não foi aplicada: continua só para o dia da vigência. No mesmo dia, os seis serviços do projeto estavam saudáveis e a página de Backups dizia que o plano Free não inclui cópias de segurança (pendência C1 de `docs/legal/pendencias-do-lancamento.md`).

**A ordem da Versão 2 (A10, D-138), segura em qualquer ordem.** (1) **Antes do lançamento, em qualquer ordem:** 0052, 0053, 0054, 0055 e 0056 (passos 12as a 12aw), cada uma segura com o app de antes e com o novo. (2) **No dia do lançamento, que é o dia do aviso:** o site publicado com os textos da Versão 2 (`--final`, com a [DATA DE VIGÊNCIA] pelo menos 30 dias depois); no código, num só PR, três arquivos e quatro linhas: em `packages/core/src/aceite.ts`, `export const LEGAL_V2_NOTICE_ON: IsoDate | null = null;` passa a `'AAAA-MM-DD'` com o dia de hoje e `export const LEGAL_V2_EFFECTIVE_ON: IsoDate | null = null;` passa a `'AAAA-MM-DD'` com a data da vigência; em `supabase/migrations/20261204000006_versao_2_vigente.sql`, `select public.clarevo_staff_set_legal_version(2, null);` passa a `select public.clarevo_staff_set_legal_version(2, date 'AAAA-MM-DD');` com a data da vigência; e em `packages/core/test/aceite.test.ts`, `const DATAS_MARCADAS: { aviso: string | null; vigencia: string | null } = { aviso: null, vigencia: null };` passa a `{ aviso: 'AAAA-MM-DD', vigencia: 'AAAA-MM-DD' }` com as mesmas duas datas (os testes falham se as datas não forem as mesmas nos três arquivos ou se a vigência ficar a menos de 30 dias do aviso); o app publicado com `EXPO_PUBLIC_SITE_URL`. A partir daí, quem se cadastra aceita a Versão 2, e quem já tem conta vê no Resumo "Os termos de uso e a política de privacidade mudam em <data>." com os links, sem travar nada. No mesmo dia, o Enzo manda o e-mail de aviso (o texto e a consulta dos endereços estão logo abaixo). (3) **Antes da vigência, obrigatório:** o aviso de fim do teste por e-mail no modo `ligado` (`docs/53_AVISOS_POR_EMAIL.md`): a Versão 2 promete esse e-mail (conferência 21ap). (4) **No dia da vigência:** a 0057 (12ax). O app só pede o aceite da Versão 2 quando a data chegou **e** o banco diz 2; sem um dos dois, nada aparece, e ninguém fica travado. Se faltar o endereço do site no app, nem o aviso nem o aceite novo aparecem (o cadastro continua com a Versão 1). Limite conhecido: uma aba do navegador aberta desde antes da publicação do dia do lançamento (mais de 30 dias sem recarregar) ainda tem o app de antes; depois da 0057, ela também pede o aceite da Versão 2, com o texto de antes ("Os termos de uso e a política de privacidade mudaram."), o que já é o certo nesse dia. Ao recarregar, vale o app novo.

**O e-mail de aviso da Versão 2 (dia do lançamento, pelo Enzo).** Os Termos da Versão 1 (seção 8) prometem o aviso no app e por e-mail com 30 dias. Mande em cópia oculta (Cco), em grupos pequenos (por exemplo, 50 por vez, uma estimativa para não passar do limite do provedor de e-mail), da caixa do suporte. Troque `<data>` pela [DATA DE VIGÊNCIA] em dd/mm/aaaa e `<site>` pelo endereço do site.

> Assunto: Os termos do Clarevo mudam em <data>
>
> Olá,
>
> Os termos de uso e a política de privacidade do Clarevo mudam em <data>. O que muda, em resumo: assinatura na web por cartão ou Pix, desistência em 7 dias pelo app, registro de acesso por 6 meses e novos prazos de resposta.
>
> Você pode ler os textos novos e o resumo completo do que muda:
> Termos de uso: <site>/termos
> Política de privacidade: <site>/privacidade
> O que muda: <site>/versoes
>
> Até essa data, nada muda na sua conta. A partir dela, no seu próximo acesso, o app pede que você leia e aceite a nova versão. Se não concordar, você pode exportar os seus dados e excluir a conta, em Conta, no app.
>
> Se tiver dúvidas, é só responder este e-mail.
>
> Equipe do Clarevo

A lista de endereços (SQL Editor, só leitura: e-mail confirmado, conta não excluída e sem aceite da Versão 2; os endereços nunca vão para o chat nem para o Claude Chrome):

```sql
select u.email
  from auth.users u
  join public.persons p on p.id = u.id and p.deleted_at is null
 where u.email_confirmed_at is not null
   and not exists (select 1 from public.legal_acceptances a where a.person_id = u.id and a.version >= 2)
 order by u.email;
```

**Antes do merge, sem exceção (12af, 12ag, 12ah e 12ai).** As quatro migrações precisam estar aplicadas em produção (`clarevo-producao`), na ordem 0039, 0040, 0041 e 0042, cada uma numa consulta nova e seguida de `notify pgrst, 'reload schema';`, **antes** do merge do pull request da rodada de 17/11/2026 (D-103 a D-114). O motivo: o workflow "Atualizar o app de teste" publica o app novo pelo ar a cada merge no `main` (D-100, `docs/50_ATUALIZACOES.md`), e a web também é publicada sozinha. O app novo com o banco antigo falha ao salvar um gasto com subcategoria, ao trocar entre gasto e recebimento, ao ligar um gasto a uma conta a pagar, a uma parcela ou a uma fatura e ao registrar um recebimento como rendimento de investimento (as funções com os parâmetros novos não existem); sem a 0039, a taxa com data de fim e a descrição do investimento são ignoradas pelo banco, sem a 0041 o nível não desce, e sem a 0042 criar o espaço Negócio, a retirada e mover um lançamento falham (as funções não existem). O contrário é seguro: o app antigo funciona com o banco novo (os parâmetros novos vêm no fim, com valor padrão, `my_account_marks` sem parâmetro devolve os marcos como antes, e o app antigo nunca lê o espaço `negocio`).

12x. **Função do servidor dos índices (D-093), sem segredo.** Em Edge Functions, criar a função `indices` pelo editor, colar todo o conteúdo de `supabase/functions/indices/index.ts`, publicar e deixar a verificação de JWT do painel (**"Verify JWT with legacy secret"**) **desligada**, como nas outras funções: só quem está no app consulta, porque a própria função confere a sessão da pessoa no Supabase Auth (a verificação do painel só aceita tokens assinados com o segredo antigo e recusaria as sessões assinadas com as chaves novas). Ela busca o CDI e o IPCA no Banco Central (dados públicos) e não recebe nem guarda dado de ninguém. Não há segredo a cadastrar (`SUPABASE_URL` e a chave pública o Supabase fornece); `CLAREVO_APP_URL` é opcional (padrão `https://app.clarevo.app.br`). Publicada em 11/11/2026 e publicada de novo no mesmo dia com a versão que confere a sessão, com a verificação do painel desligada (na aba Settings da própria função). Sem a função, a aba Investir funciona e diz que não conseguiu buscar os índices.

13. A ordem importa: cada arquivo altera tabelas e funções criadas pelos anteriores (a 0006 vem depois da 0005, a 0007 depois da 0006, a 0008 depois da 0007, a 0009 depois da 0008, a 0010 depois da 0009, a 0011 depois da 0010, a 0012 depois da 0011, a 0013 depois da 0012, a 0014 depois da 0013, a 0015 depois da 0014, a 0016 depois da 0015, a 0017 depois da 0016, a 0018 depois da 0017 e a 0019 depois da 0018 a 0020 depois da 0019 e a 0021 depois da 0020). Cada arquivo roda uma única vez; se o projeto já tinha os primeiros, rode só os que faltam, na ordem dos nomes.
14. Todos devem terminar sem erro. Se aparecer erro, me envie a mensagem.
15. Para conferir as migrações novas, rode numa nova consulta:

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_series_occurrence', 'decide_return_review', 'months_overview')) as funcoes_0005,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name in ('context_activity', 'return_reviews')) as tabelas_0005,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_income_reference', 'delete_income_reference', 'month_committed')) as funcoes_0006,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name = 'income_references') as tabelas_0006,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_goal', 'update_goal', 'set_goal_status', 'delete_goal',
                  'add_goal_movement', 'update_goal_movement', 'delete_goal_movement', 'set_savings_answer')) as funcoes_0007,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name in ('goals', 'goal_movements', 'savings_checks')) as tabelas_0007,
          (select count(*) from information_schema.views
            where table_schema = 'public' and table_name = 'goal_items') as visoes_0007;
   ```

   O resultado esperado é `funcoes_0005 = 3`, `tabelas_0005 = 2`, `funcoes_0006 = 3`, `tabelas_0006 = 1`, `funcoes_0007 = 8`, `tabelas_0007 = 3` e `visoes_0007 = 1`.
16. Para conferir a 0008, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_card', 'update_card', 'set_card_status', 'delete_card',
                  'add_card_purchase', 'add_card_charge', 'add_card_refund', 'update_card_entry', 'delete_card_entry',
                  'pay_invoice', 'undo_invoice_payment')) as funcoes_0008,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name in ('cards', 'card_entries')) as tabelas_0008,
          (select count(*) from information_schema.views
            where table_schema = 'public' and table_name = 'receipt_items') as visoes_0008;
   ```

   O resultado esperado é `funcoes_0008 = 11`, `tabelas_0008 = 2` e `visoes_0008 = 1`. Essa consulta foi testada em 10/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as oito migrações, e devolveu 11, 2 e 1.
17. Para conferir a 0009, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_category_budget', 'delete_category_budget', 'month_budget',
                  'set_commitment_limit', 'delete_commitment_limit')) as funcoes_0009,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name in ('category_budgets', 'commitment_limits')) as tabelas_0009,
          (select count(*) from pg_trigger
            where tgname in ('category_budgets_guard', 'commitment_limits_guard') and not tgisinternal) as gatilhos_0009,
          (select count(*) from pg_policies
            where schemaname = 'public' and tablename in ('category_budgets', 'commitment_limits')) as regras_0009,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0009,
          (select count(*) from pg_indexes
            where schemaname = 'public' and indexname = 'card_entries_ctx_kind') as indice_0009,
          has_function_privilege('authenticated', 'public.set_category_budget(text, uuid, text, date, integer, bigint)', 'execute') as permissao_0009;
   ```

   O resultado esperado é `funcoes_0009 = 5`, `tabelas_0009 = 2`, `gatilhos_0009 = 2`, `regras_0009 = 2`, `acoes_0009 = 41`, `indice_0009 = 1` e `permissao_0009 = true`. Essa consulta foi testada em 10/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as nove migrações (apagado depois), e devolveu 5, 2, 2, 2, 41, 1 e verdadeiro.
18. Para conferir a 0010, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_account', 'update_account', 'set_default_account', 'set_account_status',
                  'delete_account')) as funcoes_0010,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'financial_accounts'
              and column_name in ('kind', 'is_default', 'version', 'updated_at', 'deleted_at', 'deleted_by')) as colunas_contas_0010,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'goal_movements' and column_name = 'account_id') as coluna_metas_0010,
          (select count(*) from pg_trigger
            where tgname in ('financial_accounts_guard', 'financial_accounts_default') and not tgisinternal) as gatilhos_0010,
          (select count(*) from pg_indexes
            where schemaname = 'public' and indexname in ('financial_accounts_one_default', 'financial_accounts_name_live')) as indices_0010,
          (select count(*) from pg_policies where schemaname = 'public' and tablename = 'financial_accounts') as regras_0010,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0010,
          (select count(*) from (select context_id from public.financial_accounts where deleted_at is null
                                  group by context_id having count(*) filter (where is_default) <> 1) x) as contextos_sem_principal_0010,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'clarevo_require_account_owner') as apoio_0010,
          has_function_privilege('authenticated', 'public.create_account(text, uuid, text, text)', 'execute') as permissao_0010;
   ```

   O resultado esperado é `funcoes_0010 = 5`, `colunas_contas_0010 = 6`, `coluna_metas_0010 = 1`, `gatilhos_0010 = 2`, `indices_0010 = 2`, `regras_0010 = 2`, `acoes_0010 = 46`, `contextos_sem_principal_0010 = 0`, `apoio_0010 = 1` e `permissao_0010 = true`. Essa consulta foi testada em 10/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as dez migrações (apagado depois), e também num banco com dados anteriores à 0010 (apagado depois), e devolveu 5, 6, 1, 2, 2, 2, 46, 0, 1 e verdadeiro. Depois da 0011, `acoes_0010` passa a 48 (a 0011 acrescenta duas ações); o número vigente está na consulta do passo 19.
19. Para conferir a 0011, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_series_subscription', 'mark_subscriptions_reviewed')) as funcoes_0011,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'commitment_series'
              and column_name in ('subscription', 'subscription_reviewed_on', 'subscription_since')) as colunas_0011,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'series_items'
              and column_name in ('subscription', 'subscription_reviewed_on', 'subscription_since')) as colunas_visao_0011,
          (select count(*) from pg_constraint
            where conrelid = 'public.commitment_series'::regclass and conname = 'commitment_series_assinatura') as regra_0011,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0011,
          (select count(*) from public.commitment_series where subscription) as assinaturas_0011,
          has_function_privilege('authenticated', 'public.set_series_subscription(text, uuid, integer, boolean)', 'execute')
            and has_function_privilege('authenticated', 'public.mark_subscriptions_reviewed(text, uuid)', 'execute') as permissao_0011;
   ```

   O resultado esperado é `funcoes_0011 = 2`, `colunas_0011 = 3`, `colunas_visao_0011 = 3`, `regra_0011 = 1`, `acoes_0011 = 48`, `assinaturas_0011 = 0` (nenhuma série ganha a marca sozinha; o número só sobe quando alguém marca uma assinatura no app) e `permissao_0011 = true`. Essa consulta foi testada em 11/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as onze migrações (apagado depois), e devolveu 2, 3, 3, 1, 48, 0 e verdadeiro.
20. Para conferir a 0012, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'import_records') as funcoes_0012,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and column_name = 'import_key'
              and table_name in ('financial_records', 'card_entries')) as colunas_0012,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'record_operations' and column_name = 'import_result') as coluna_operacoes_0012,
          (select count(*) from pg_indexes
            where schemaname = 'public' and indexname in ('financial_records_import_key', 'card_entries_import_key')) as indices_0012,
          (select count(*) from pg_constraint
            where conname in ('financial_records_import_key', 'card_entries_import_key', 'record_operations_import_check')) as regras_0012,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0012,
          (select count(*) from information_schema.views
            where table_schema = 'public' and table_name = 'import_items') as visao_0012,
          (select count(*) from public.financial_records where import_key is not null)
            + (select count(*) from public.card_entries where import_key is not null) as importadas_0012,
          has_function_privilege('authenticated', 'public.import_records(text, uuid, text, uuid, jsonb)', 'execute') as permissao_0012;
   ```

   O resultado esperado é `funcoes_0012 = 1`, `colunas_0012 = 2`, `coluna_operacoes_0012 = 1`, `indices_0012 = 2`, `regras_0012 = 3`, `acoes_0012 = 49`, `visao_0012 = 1`, `importadas_0012 = 0` (nenhuma linha ganha chave sozinha; o número só sobe quando alguém importa um arquivo no app) e `permissao_0012 = true`. Essa consulta foi testada em 11/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as doze migrações, e também num banco com um gasto e um cartão anteriores à 0012 (as onze primeiras migrações, os dados e depois a 0012): devolveu os mesmos números, e o gasto anterior continuou sem chave. Os dois bancos foram apagados em seguida. Refeita em 15/10/2026, depois da revisão do Ciclo I1 (que não mudou a 0012), num banco descartável montado do mesmo jeito: devolveu os mesmos números e o banco foi apagado.
21. Para conferir a 0013, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_family', 'create_family_invite', 'cancel_family_invite', 'preview_family_invite',
                  'accept_family_invite', 'leave_family', 'remove_family_member', 'set_member_role', 'transfer_family_ownership',
                  'end_family')) as funcoes_0013,
          (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name = 'family_invites') as tabelas_0013,
          (select count(*) from information_schema.views
            where table_schema = 'public' and table_name = 'family_member_items') as visoes_0013,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'financial_contexts' and column_name = 'ended_at') as coluna_0013,
          (select count(*) from pg_indexes
            where schemaname = 'public' and indexname in ('context_memberships_one_owner', 'family_invites_code_hash')) as indices_0013,
          (select count(*) from pg_policies where schemaname = 'public' and tablename = 'family_invites') as regras_convites_0013,
          (select count(*) from pg_policies where schemaname = 'public' and policyname = 'memberships_manage') as regra_antiga_0013,
          (select count(*) from pg_policies
            where schemaname = 'public' and tablename = 'persons' and policyname = 'persons_read'
              and qual not like '%context_memberships%') as leitura_pessoas_0013,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_first_name', 'clarevo_person_label')) as nomes_0013,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0013,
          (select count(*) from public.family_invites) as convites_0013,
          has_function_privilege('authenticated', 'public.create_family(text, text)', 'execute')
            and has_function_privilege('authenticated', 'public.accept_family_invite(text, text)', 'execute')
            and not has_function_privilege('anon', 'public.create_family(text, text)', 'execute') as permissao_0013;
   ```

   O resultado esperado é `funcoes_0013 = 10`, `tabelas_0013 = 1`, `visoes_0013 = 1`, `coluna_0013 = 1`, `indices_0013 = 2`, `regras_convites_0013 = 1`, `regra_antiga_0013 = 0` (a política `memberships_manage` deixou de existir), `leitura_pessoas_0013 = 1` (a política `persons_read` foi recriada e já não lê as outras pessoas do contexto; se vier 0, a política antiga continua e o nome inteiro de quem divide a Família seria lido), `nomes_0013 = 2` (`clarevo_first_name` e `clarevo_person_label`), `acoes_0013 = 58`, `convites_0013 = 0` (nenhum convite nasce sozinho; o número só sobe quando um titular convida pelo app) e `permissao_0013 = true`. Essa consulta foi testada em 16/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as treze migrações (apagado depois), e devolveu 10, 1, 1, 1, 2, 1, 0, 1, 2, 58, 0 e verdadeiro. Refeita em 16/10/2026, depois da revisão de segurança da Família (que acrescentou `leitura_pessoas_0013` e `nomes_0013`), num banco descartável montado do mesmo jeito: devolveu esses mesmos números e o banco foi apagado.
21b. Para conferir a 0014, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('invite_licenses', 'renew_license_invite', 'cancel_license_invite', 'end_license',
                  'preview_license_invite', 'accept_license', 'organization_usage')) as funcoes_0014,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_staff_find_admin', 'clarevo_staff_create_organization',
                  'clarevo_staff_add_org_admin', 'clarevo_staff_update_contract')) as funcoes_equipe_0014,
          (select count(*) from information_schema.views
            where table_schema = 'public' and table_name = 'my_benefit') as visao_0014,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'licenses' and column_name in ('code_hash', 'invited_at', 'cancelled_at')) as colunas_0014,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'record_operations' and column_name = 'license_result') as coluna_operacoes_0014,
          (select count(*) from pg_indexes
            where schemaname = 'public' and indexname in ('licenses_code_hash', 'licenses_one_active_per_person', 'plan_entitlements_one_per_license')) as indices_0014,
          (select count(*) from pg_policies
            where schemaname = 'public' and tablename = 'licenses' and policyname = 'licenses_admin' and cmd = 'SELECT') as regra_rh_0014,
          (select count(*) from pg_policies
            where schemaname = 'public' and tablename = 'licenses' and policyname = 'licenses_admin' and cmd <> 'SELECT') as regra_antiga_0014,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0014,
          (select count(*) from public.licenses) as licencas_0014,
          has_table_privilege('authenticated', 'public.licenses', 'insert')
            or has_table_privilege('authenticated', 'public.licenses', 'update')
            or has_table_privilege('authenticated', 'public.licenses', 'delete')
            or has_column_privilege('authenticated', 'public.licenses', 'code_hash', 'select')
            or has_column_privilege('authenticated', 'public.licenses', 'person_id', 'select') as acesso_indevido_0014,
          has_function_privilege('authenticated', 'public.invite_licenses(uuid, text[], text)', 'execute')
            and has_function_privilege('authenticated', 'public.accept_license(text, text)', 'execute')
            and has_function_privilege('authenticated', 'public.organization_usage(uuid)', 'execute')
            and not has_function_privilege('anon', 'public.accept_license(text, text)', 'execute')
            and not has_function_privilege('authenticated', 'public.clarevo_staff_create_organization(text, integer, text, date, date, text)', 'execute')
            and not has_function_privilege('authenticated', 'public.clarevo_staff_update_contract(uuid, integer, date)', 'execute') as permissao_0014,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_staff_find_admin', 'clarevo_staff_create_organization',
                  'clarevo_staff_add_org_admin', 'clarevo_staff_update_contract')
              and exists (select 1 from pg_roles r where r.rolname = 'service_role' and has_function_privilege(r.oid, p.oid, 'execute'))) as equipe_com_service_role_0014,
          (pg_get_functiondef('public.organization_usage(uuid)'::regprocedure) !~* 'auth\.users|last_sign_in_at') as uso_sem_acesso_0014,
          (position('new.person_id is null and old.person_id is not null' in pg_get_functiondef('public.licenses_guard()'::regprocedure)) > 0) as guarda_apagar_conta_0014;
   ```

   O resultado esperado é `funcoes_0014 = 7`, `funcoes_equipe_0014 = 4`, `visao_0014 = 1`, `colunas_0014 = 3`, `coluna_operacoes_0014 = 1`, `indices_0014 = 3`, `regra_rh_0014 = 1` (a política `licenses_admin` agora só lê), `regra_antiga_0014 = 0` (se vier 1, a política antiga, que também gravava, continua), `acoes_0014 = 63`, `licencas_0014 = 0` (nenhuma licença nasce sozinha; o número só sobe quando o RH convida pelo painel), `acesso_indevido_0014 = false` (ninguém pelo app grava em `licenses` nem lê o resumo do código ou a pessoa) `permissao_0014 = true` (a empresa executa as funções dela; `anon` não executa; as funções da equipe não são executáveis pelo app), `equipe_com_service_role_0014 = 0` (nenhuma função da equipe é executável por `service_role`; se o seu projeto não tiver esse papel, também dá 0), `uso_sem_acesso_0014 = true` (`organization_usage` não lê `auth.users` nem o último acesso) e `guarda_apagar_conta_0014 = true` (a guarda de `licenses` aceita `person_id` nulo numa licença encerrada, para quem já teve licença poder apagar a conta; se vier `false`, o arquivo colado é uma versão anterior à revisão de segurança de 16/10/2026). Essa consulta foi testada em 16/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` (que cria o papel `service_role` como o Supabase) e as catorze migrações (apagado depois), e devolveu 7, 4, 1, 3, 1, 3, 1, 0, 63, 0, falso, verdadeiro, 0, verdadeiro e verdadeiro; também num banco montado até a 0013, com uma licença convidada e uma ativa de antes e depois a 0014: devolveu os mesmos números, com `licencas_0014 = 2`, e as duas licenças continuaram como estavam. As catorze migrações também rodaram num banco sem o papel `service_role` (Postgres comum), sem erro.
21c. Para conferir a 0015, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'delete_my_account') as funcao_0015,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_erase_context', 'clarevo_erase_person', 'clarevo_erase_on_user_delete',
                  'persons_auth_guard', 'financial_contexts_person_guard', 'context_memberships_person_guard',
                  'record_operations_actor_guard')) as apoio_0015,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'persons' and column_name = 'deleted_at') as coluna_0015,
          (select count(*) from pg_constraint
            where conrelid = 'public.persons'::regclass and contype = 'f') as ligacao_antiga_0015,
          (select count(*) from pg_trigger
            where not tgisinternal and tgname in ('clarevo_erase_on_user_delete', 'persons_auth_guard',
                  'financial_contexts_person_guard', 'context_memberships_person_guard', 'record_operations_actor_guard')) as gatilhos_0015,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0015,
          (select count(*) from public.persons where deleted_at is not null) as pessoas_anonimas_0015,
          (select count(*) from public.persons p
            where not exists (select 1 from auth.users u where u.id = p.id) and p.deleted_at is null) as pessoas_sem_usuario_0015,
          has_function_privilege('authenticated', 'public.delete_my_account(text, text)', 'execute')
            and not has_function_privilege('anon', 'public.delete_my_account(text, text)', 'execute') as permissao_0015,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_erase_context', 'clarevo_erase_person', 'clarevo_erase_on_user_delete',
                  'persons_auth_guard', 'financial_contexts_person_guard', 'context_memberships_person_guard',
                  'record_operations_actor_guard')
              and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))) as apoio_aberto_0015,
          (select count(*) from pg_policies
            where schemaname = 'public' and tablename = 'persons' and policyname = 'persons_update_self'
              and qual like '%deleted_at IS NULL%') as regra_renomear_0015,
          (pg_get_viewdef('public.family_member_items'::regclass) like '%Pessoa que saiu%') as visao_autoria_0015,
          (has_table_privilege('auth.users', 'delete') and has_table_privilege('auth.users', 'update')) as apaga_usuario_0015,
          coalesce(pg_get_functiondef(to_regprocedure('public.persons_auth_guard()')) like '%for key share%', false) as guarda_pessoa_0015,
          (select count(*) from pg_trigger t
            where t.tgrelid = 'public.record_operations'::regclass and t.tgname = 'record_operations_actor_guard' and not t.tgisinternal and t.tgenabled = 'O'
              and coalesce(pg_get_functiondef(to_regprocedure('public.record_operations_actor_guard()')) like '%for key share%', false)) as guarda_operacoes_0015,
          coalesce((select position('familia:p:' in d) > 0 and position('familia:p:' in d) < position('from auth.users where id' in d)
                      from (select pg_get_functiondef(to_regprocedure('public.ensure_personal_space(text, text)')) as d) x), false) as trava_entrada_0015,
          coalesce((select position('familia:p:' in d) < position('familia:c:' in d) and position('familia:c:' in d) < position('for update' in d)
                           and position('for update' in d) < position('into v_owned' in d)
                      from (select pg_get_functiondef(to_regprocedure('public.clarevo_erase_person(uuid)')) as d) x), false) as ordem_exclusao_0015,
          coalesce(pg_get_functiondef(to_regprocedure('public.clarevo_materialize_series(uuid)')) like '%v_creator%', false) as geracao_0015;
   ```

   O resultado esperado é `funcao_0015 = 1`, `apoio_0015 = 7`, `coluna_0015 = 1` (`persons.deleted_at`), `ligacao_antiga_0015 = 0` (se vier 1, a chave estrangeira de `persons` para `auth.users` continua e a conta não é apagada sem perder a autoria), `gatilhos_0015 = 5` (o de `auth.users` e as quatro guardas), `acoes_0015 = 63` (a 0015 não acrescenta ação), `pessoas_anonimas_0015 = 0` (o número só sobe quando alguém exclui a conta e ainda é autora de algo numa Família que continua), `pessoas_sem_usuario_0015 = 0` (nenhuma pessoa ativa sem conta), `permissao_0015 = true` (quem entra pelo app executa `delete_my_account`; `anon` não), `apoio_aberto_0015 = 0` (nenhuma função de apoio é executável pelo app), `regra_renomear_0015 = 1` (só a pessoa ativa renomeia a própria linha), `visao_autoria_0015 = true` (a visão dos membros mostra "Pessoa que saiu") e `apaga_usuario_0015 = true` (quem roda no SQL Editor pode apagar a linha de `auth.users`, que é o que a função faz no fim, e travá-la com `for key share`, que a guarda de `persons` faz e que pede o privilégio de atualizar; se vier `false`, a exclusão pelo app falharia no último passo e desfaria tudo, sem apagar nada, e a primeira entrada de uma conta nova também: avise antes de publicar). As cinco últimas conferem as travas da revisão de segurança, e todas devem vir verdadeiras: `guarda_pessoa_0015 = true` (a guarda de `persons` trava a linha de `auth.users`), `guarda_operacoes_0015 = 1` (o gatilho que recusa gravar em nome de quem excluiu a conta está ligado), `trava_entrada_0015 = true` (`ensure_personal_space` toma a trava por pessoa da exclusão antes de ler `auth.users`), `ordem_exclusao_0015 = true` (a exclusão trava a pessoa, as Famílias e a linha da pessoa antes de calcular o que apagar) e `geracao_0015 = true` (a geração das contas de gasto fixo confere a pessoa que criou a série). Se alguma vier `false` ou `0`, o arquivo colado é uma versão anterior à revisão de segurança de 16/10/2026 (a 0015 não tinha sido colada em nenhum projeto antes dela): avise antes de publicar. Se a consulta der erro de coluna `deleted_at` que não existe, a 0015 ainda não foi colada. Essa consulta foi testada em 16/10/2026 num banco local descartável, montado com `supabase/tests/00_auth_shim.sql` e as quinze migrações (apagado depois), e devolveu 1, 7, 1, 0, 5, 63, 0, 0, verdadeiro, 0, 1, verdadeiro, verdadeiro, verdadeiro, 1, verdadeiro, verdadeiro e verdadeiro; também num banco montado até a 0014, com 13 pessoas, 176 gastos, 154 lançamentos de cartão, 3 licenças e 14 usuários de antes e depois a 0015: devolveu os mesmos números, e a soma de verificação de cada tabela conferida (pessoas, gastos, contas a pagar, lançamentos de cartão, contextos, vínculos, licenças, operações, metas e usuários) ficou igual antes e depois da migração; antes da 0015 a mesma consulta dá o erro de coluna `deleted_at`. Nesse mesmo banco, cada uma das 13 pessoas excluiu a conta (sem gravar): 10 foram apagadas e 3, titulares de Família com outras pessoas ativas, receberam `transferir_antes`, sem mudar nada. Os bancos foram apagados em seguida.
21d. Para conferir a 0016, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name = 'month_checks') as tabela_0016,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'month_checks'
              and column_name in ('id', 'context_id', 'month', 'kind', 'checked', 'updated_by', 'updated_at', 'version')) as colunas_tabela_0016,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_month_check', 'clear_month_check')) as funcoes_0016,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('month_checks_guard', 'clarevo_month_check_result', 'clarevo_month_check_validate')) as apoio_0016,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0016,
          (select count(*) from pg_proc p, unnest(p.proargmodes) m
            where p.oid = to_regprocedure('public.months_overview(uuid, date, date)') and m = 't') as colunas_leitura_0016,
          (select count(*) from public.month_checks) as marcas_0016,
          (select count(*) from pg_constraint
            where conrelid = 'public.month_checks'::regclass
              and conname in ('month_checks_unica', 'month_checks_context_id_fkey', 'month_checks_updated_by_fkey', 'month_checks_mes', 'month_checks_tipo')) as restricoes_0016,
          (select count(*) from pg_trigger
            where tgrelid = 'public.month_checks'::regclass and tgname = 'month_checks_guard' and not tgisinternal and tgenabled = 'O') as guarda_0016,
          (position('new.version <> old.version + 1' in pg_get_functiondef('public.month_checks_guard()'::regprocedure)) > 0) as guarda_versao_0016,
          (select count(*) from pg_indexes
            where schemaname = 'public' and tablename = 'card_entries' and indexname = 'card_entries_purchased_on') as indice_cartao_0016,
          has_function_privilege('authenticated', 'public.set_month_check(uuid, date, text, text, integer)', 'execute')
            and has_function_privilege('authenticated', 'public.clear_month_check(uuid, date, text, text, integer)', 'execute')
            and not has_function_privilege('anon', 'public.set_month_check(uuid, date, text, text, integer)', 'execute')
            and not has_function_privilege('anon', 'public.clear_month_check(uuid, date, text, text, integer)', 'execute') as permissao_0016,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('month_checks_guard', 'clarevo_month_check_result', 'clarevo_month_check_validate')
              and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))) as apoio_aberto_0016,
          (has_table_privilege('authenticated', 'public.month_checks', 'select')
            and not has_table_privilege('authenticated', 'public.month_checks', 'insert, update, delete, truncate')
            and not has_table_privilege('anon', 'public.month_checks', 'select')) as leitura_sem_escrita_0016,
          ((select relrowsecurity from pg_class where oid = 'public.month_checks'::regclass)
            and (select count(*) from pg_policies where schemaname = 'public' and tablename = 'month_checks' and policyname = 'month_checks_read' and cmd = 'SELECT') = 1) as rls_0016,
          (select not p.prosecdef from pg_proc p where p.oid = to_regprocedure('public.months_overview(uuid, date, date)')) as leitura_com_rls_0016,
          (pg_get_functiondef('public.clarevo_track_activity()'::regprocedure) like '%''marcar_mes_conferido'', ''desmarcar_mes_conferido''%') as atividade_0016,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as app_executa_0016,
          (select position('insert into public.month_checks' in d1) < position('insert into public.record_operations' in d1)
                  and position('update public.month_checks' in d1) < position('insert into public.record_operations' in d1)
                  and position('update public.month_checks' in d2) < position('insert into public.record_operations' in d2)
                  and position('delete from public.month_checks' in d1 || d2) = 0
             from (select pg_get_functiondef('public.set_month_check(uuid, date, text, text, integer)'::regprocedure) as d1,
                          pg_get_functiondef('public.clear_month_check(uuid, date, text, text, integer)'::regprocedure) as d2) x) as operacao_por_ultimo_0016;
   ```

   O resultado esperado é `tabela_0016 = 1`, `colunas_tabela_0016 = 8` (`id`, `context_id`, `month`, `kind`, `checked`, `updated_by`, `updated_at` e `version`), `funcoes_0016 = 2`, `apoio_0016 = 3`, `acoes_0016 = 65` (a 0016 acrescenta as duas ações de conferir o mês), `colunas_leitura_0016 = 10` (as cinco colunas de antes de `months_overview` e as cinco novas: as duas marcas, as duas versões e as compras no cartão), `marcas_0016 = 0` (nenhuma marca nasce sozinha; o número só sobe quando alguém confere um mês, e uma marca desfeita continua contando, desligada), `restricoes_0016 = 5` (a linha única por contexto, mês e tipo, o dia 1, o tipo e as duas chaves estrangeiras), `guarda_0016 = 1` (a guarda que só deixa a linha mudar de estado está ligada), `guarda_versao_0016 = true` (a guarda exige somar exatamente 1 à versão), `indice_cartao_0016 = 1` (o índice das compras no cartão pela data da compra), `permissao_0016 = true` (quem entra pelo app executa as duas funções; `anon` não), `apoio_aberto_0016 = 0` (nenhuma função de apoio é executável pelo app), `leitura_sem_escrita_0016 = true` (o app só lê a tabela: sem insert, update nem delete, e `anon` nem lê), `rls_0016 = true` (a segurança por linha está ligada e a política de leitura existe), `leitura_com_rls_0016 = true` (`months_overview` segue com as permissões de quem consulta), `atividade_0016 = true` (marcar e desmarcar não contam como anotação em "Seus últimos meses"), `app_executa_0016 = 82` (as 80 de antes e as 2 novas) e `operacao_por_ultimo_0016 = true` (marcar e desmarcar gravam a operação por último, como toda função de escrita, e nenhuma das duas apaga a linha). Se alguma vier diferente, o arquivo colado não é o desta versão: avise antes de publicar. Se a consulta der erro de relação `public.month_checks` que não existe, a 0016 ainda não foi colada. Essa consulta foi testada em 19/10/2026 em dois bancos locais descartáveis (apagados depois), montados com `supabase/tests/00_auth_shim.sql` e as migrações. **Banco novo** (as dezesseis migrações): devolveu 1, 8, 2, 3, 65, 10, 0, 5, 1, verdadeiro, 1, verdadeiro, 0, verdadeiro, verdadeiro, verdadeiro, verdadeiro, 82 e verdadeiro. **Banco com dados de antes da 0016** (montado até a 0015, com 3 pessoas, 4 contextos, 9 registros, 7 contas a pagar, 5 lançamentos de cartão, de 3 compras, e 18 operações: salário e gastos, contas pagas, um cartão com compra, parcelamento, importação e fatura paga, e uma Família com um membro): antes da 0016 a consulta dá o erro de relação `public.month_checks` que não existe; depois da 0016 devolveu os mesmos números do banco novo; a soma de verificação de cada uma das 25 tabelas de antes (linhas e conteúdo) e a da leitura `months_overview` (as cinco colunas de antes, lidas como cada uma das 3 pessoas, com a segurança por linha) ficaram iguais antes e depois da migração, e a única tabela nova foi `month_checks`, vazia (26 tabelas); as colunas novas vieram sem nenhuma marca ligada, com as versões em 0 e com as 3 compras no cartão contadas pela data da compra.
21e. Para conferir a 0017, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
              and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')) as funcoes_sem_search_path_0017,
          coalesce((select p.proconfig = array['search_path=public'] from pg_proc p where p.oid = 'public.financial_records_guard()'::regprocedure), false) as guarda_search_path_0017,
          (select count(*) from pg_policies
            where schemaname = 'public'
              and tablename || '.' || policyname in ('context_activity.context_activity_own', 'context_memberships.memberships_read', 'financial_accounts.accounts_rename',
                  'licenses.licenses_own_read', 'persons.persons_read', 'persons.persons_update_self', 'plan_entitlements.entitlements_own_read',
                  'record_operations.operations_read_own', 'return_reviews.return_reviews_own', 'savings_checks.savings_checks_own')
              and coalesce(qual, '') || coalesce(with_check, '') like '%( SELECT auth.uid() AS uid)%') as politicas_0017,
          (select count(*) from pg_policies
            where schemaname = 'public'
              and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''), '\(\s*select\s+auth\.[a-z_]+\(\)(\s+as\s+[a-z_]+)?\s*\)', '', 'gi') ~* 'auth\.[a-z_]+\(') as politicas_soltas_0017,
          (select count(*) from pg_indexes where schemaname = 'public' and indexname like '%\_fk\_idx') as indices_fk_0017,
          (select count(*) from pg_constraint c join pg_namespace n on n.oid = c.connamespace
            where c.contype = 'f' and n.nspname = 'public'
              and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indisvalid
                    and (string_to_array(i.indkey::text, ' ')::smallint[])[1:array_length(c.conkey, 1)] = c.conkey)) as chaves_sem_indice_0017,
          (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('v', 'm')) as visoes_0017,
          (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('v', 'm')
              and has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate, references, trigger')) as visoes_anon_0017,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as app_executa_0017;
   ```

   O resultado esperado é `funcoes_sem_search_path_0017 = 0` (toda função do app, fora as de extensões, tem o `search_path` fixo), `guarda_search_path_0017 = true` (o gatilho `financial_records_guard` fixa `public`), `politicas_0017 = 10` (as 10 políticas reescritas existem, com `( SELECT auth.uid() AS uid)`), `politicas_soltas_0017 = 0` (nenhuma política do app usa `auth.uid()` fora de `(select ...)`), `indices_fk_0017 = 40` (os índices novos das chaves estrangeiras), `chaves_sem_indice_0017 = 0` (nenhuma chave estrangeira do app ficou sem índice que comece por suas colunas), `visoes_0017 = 10` (as oito visões de propósito, mais `commitment_items` e `goal_items`, que usam as permissões de quem consulta), `visoes_anon_0017 = 0` (`anon` não tem nenhum privilégio em nenhuma visão) e `app_executa_0017 = 82` (igual ao da 0016: nada mudou nas funções; rodada depois da 0018, essa soma dá 83, porque a 0018 acrescenta `set_signup_source`: ver 21f). Se alguma vier diferente, o arquivo colado não é o desta versão: avise antes de publicar. Antes da 0017, a mesma consulta dá `1, false, 0, 10, 0, 40, 10, 0, 82`. Essa consulta foi testada em 21/10/2026 em três bancos locais descartáveis (apagados depois), montados com `supabase/tests/00_auth_shim.sql` e as migrações. **Banco novo** (as dezessete migrações): devolveu 0, verdadeiro, 10, 0, 40, 0, 10, 0 e 82. **Só até a 0016**: devolveu 1, falso, 0, 10, 0, 40, 10, 0 e 82. **Banco com dados de antes da 0017** (montado até a 0016, com 3 pessoas, 3 contextos, 12 registros e 12 operações, 26 tabelas): antes da 0017 devolveu os mesmos números de "só até a 0016"; depois da 0017 devolveu os mesmos do banco novo, e a soma de verificação de cada uma das 26 tabelas (linhas e conteúdo) ficou igual antes e depois. O verificador oficial (splinter), rodado no banco novo antes e depois da 0017, deixou de apontar a função (1), as 10 políticas e as 40 chaves sem índice, e não apontou nada novo além de "Unused Index" para os 40 índices novos, que é esperado (ver a seção abaixo).

21f. Para conferir a 0018, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.tables
            where table_schema = 'public' and table_name = 'signup_sources') as tabela_0018,
          (select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'signup_sources'
              and column_name in ('person_id', 'source', 'answered_at', 'updated_at', 'version')) as colunas_tabela_0018,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'set_signup_source') as funcao_0018,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('signup_sources_guard', 'clarevo_signup_source_result', 'clarevo_staff_signup_metrics')) as apoio_0018,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0018,
          (select count(*) from public.signup_sources) as respostas_0018,
          (select count(*) from pg_constraint
            where conrelid = 'public.signup_sources'::regclass
              and conname in ('signup_sources_pkey', 'signup_sources_person_id_fkey', 'signup_sources_origem', 'signup_sources_version_check')) as restricoes_0018,
          (select count(*) from pg_trigger
            where tgrelid = 'public.signup_sources'::regclass and tgname = 'signup_sources_guard' and not tgisinternal and tgenabled = 'O') as guarda_0018,
          (position('new.version <> old.version + 1' in pg_get_functiondef('public.signup_sources_guard()'::regprocedure)) > 0) as guarda_versao_0018,
          (has_function_privilege('authenticated', 'public.set_signup_source(text, text, integer)', 'execute')
            and not has_function_privilege('anon', 'public.set_signup_source(text, text, integer)', 'execute')) as permissao_0018,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('signup_sources_guard', 'clarevo_signup_source_result', 'clarevo_staff_signup_metrics')
              and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute')
                   or has_function_privilege('service_role', p.oid, 'execute'))) as apoio_aberto_0018,
          (has_table_privilege('authenticated', 'public.signup_sources', 'select')
            and not has_table_privilege('authenticated', 'public.signup_sources', 'insert, update, delete, truncate')
            and not has_table_privilege('anon', 'public.signup_sources', 'select')) as leitura_sem_escrita_0018,
          ((select relrowsecurity from pg_class where oid = 'public.signup_sources'::regclass)
            and (select count(*) from pg_policies where schemaname = 'public' and tablename = 'signup_sources' and policyname = 'signup_sources_own' and cmd = 'SELECT') = 1) as rls_0018,
          (pg_get_functiondef('public.clarevo_track_activity()'::regprocedure) like '%''responder_origem_cadastro''%') as atividade_0018,
          (pg_get_functiondef('public.clarevo_erase_person(uuid)'::regprocedure) like '%delete from public.signup_sources where person_id = p_person%') as exclusao_0018,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as app_executa_0018,
          (select position('insert into public.signup_sources' in d) < position('insert into public.record_operations' in d)
                  and position('delete from public.signup_sources' in d) = 0
             from (select pg_get_functiondef('public.set_signup_source(text, text, integer)'::regprocedure) as d) x) as operacao_por_ultimo_0018;
   ```

   O resultado esperado é `tabela_0018 = 1`, `colunas_tabela_0018 = 5` (`person_id`, `source`, `answered_at`, `updated_at` e `version`: nenhuma coluna de texto livre), `funcao_0018 = 1`, `apoio_0018 = 3` (a guarda, o resultado e a função da equipe), `acoes_0018 = 66` (a 0018 acrescenta `responder_origem_cadastro`), `respostas_0018 = 0` (nenhuma resposta nasce sozinha; o número só sobe quando alguém responde), `restricoes_0018 = 4` (a pessoa como chave, a chave estrangeira para `persons`, a lista das seis origens e a versão a partir de 1), `guarda_0018 = 1` (a guarda que só deixa a origem mudar, uma versão por vez, está ligada), `guarda_versao_0018 = true`, `permissao_0018 = true` (quem entra pelo app executa `set_signup_source`; `anon` não), `apoio_aberto_0018 = 0` (nem a guarda, nem o resultado, nem a função da equipe são executáveis pelo app, por `anon` ou pela chave de serviço), `leitura_sem_escrita_0018 = true` (o app só lê a tabela, e `anon` nem lê), `rls_0018 = true` (a segurança por linha está ligada e a política de leitura própria existe), `atividade_0018 = true` (responder não conta como anotação em "Seus últimos meses"), `exclusao_0018 = true` (a exclusão da conta apaga a resposta), `app_executa_0018 = 83` (as 82 de antes e `set_signup_source`) e `operacao_por_ultimo_0018 = true` (a função grava a operação por último, como toda função de escrita, e nunca apaga a resposta). Se alguma vier diferente, o arquivo colado não é o desta versão: avise antes de publicar. Se a consulta der erro de relação `public.signup_sources` que não existe, a 0018 ainda não foi colada. Essa consulta foi testada em 24/10/2026 em dois bancos locais descartáveis (apagados depois), montados com `supabase/tests/00_auth_shim.sql` e as migrações. **Banco novo** (as dezoito migrações): devolveu 1, 5, 1, 3, 66, 0, 4, 1, verdadeiro, verdadeiro, 0, verdadeiro, verdadeiro, verdadeiro, verdadeiro, 83 e verdadeiro. **Banco com dados de antes da 0018** (montado até a 0017, com 3 pessoas, 4 contextos, 3 registros, 4 contas a pagar, 3 lançamentos de cartão e 12 operações: salário e gastos, uma conta a pagar, um cartão com compra parcelada, uma meta, a resposta do plano de guardar, uma conferência de mês e uma Família com um membro): antes da 0018 a consulta dá o erro de relação `public.signup_sources` que não existe; depois da 0018 devolveu os mesmos números do banco novo; a soma de verificação de cada uma das 26 tabelas de antes (linhas e conteúdo) ficou igual antes e depois, e a única tabela nova foi `signup_sources`, vazia (27 tabelas). O verificador oficial (splinter), rodado num banco com todas as migrações antes e depois da 0018, não apontou nada novo além de uma função a mais em "Signed-In Users Can Execute SECURITY DEFINER Function" (`set_signup_source`, de 80 para 81, de propósito: ver a seção abaixo); a tabela nova tem a pessoa como chave, então não gera "Unindexed foreign keys" nem índice sem uso. A consulta e o verificador foram rodados de novo, no banco novo, depois da revisão da regra de esconder contagens da função da equipe (a semana em andamento sem contagem e o complemento das origens): devolveram os mesmos números e os mesmos avisos.

21g. Para conferir a 0019, rode em outra consulta (só leitura):

   ```sql
   select (not has_column_privilege('authenticated', 'public.financial_accounts', 'name', 'update')) as sem_renomear_direto_0019,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'clarevo\_%'
              and has_function_privilege('service_role', p.oid, 'execute')) as internas_chave_servico_0019,
          (position('date_trunc(''day''' in pg_get_functiondef('public.clarevo_erase_person(uuid)'::regprocedure)) > 0) as exclusao_so_dia_0019,
          has_column_privilege('authenticated', 'public.persons', 'display_name', 'update') as nome_pessoa_0019;
   ```

   O resultado esperado é `sem_renomear_direto_0019 = true` (o app não renomeia conta de origem direto na tabela), `internas_chave_servico_0019 = 0` (nenhuma função interna executável pela chave de serviço), `exclusao_so_dia_0019 = true` (a exclusão grava só o dia no fim da licença) e `nome_pessoa_0019 = true` (o nome de apresentação continua editável em Conta, como antes). Antes da 0019, a mesma consulta devolve falso, um número maior que zero, falso e verdadeiro. Testada em 29/10/2026 num banco local descartável (apagado depois), montado com `supabase/tests/00_auth_shim.sql` e as dezoito migrações: devolveu falso, 94, falso e verdadeiro; depois da 0019, verdadeiro, 0, verdadeiro e verdadeiro. Se alguma vier diferente, o arquivo colado não é o desta versão: avise antes de publicar.

21h. Para conferir a 0020 (WhatsApp, D-076), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
             and relname in ('whatsapp_links', 'whatsapp_link_codes', 'whatsapp_messages') and relrowsecurity) as tabelas_com_rls_0020,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('whatsapp_note', 'whatsapp_link', 'whatsapp_add_record', 'whatsapp_undo', 'whatsapp_unlink')
              and has_function_privilege('service_role', p.oid, 'execute')
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as so_servidor_0020,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('my_whatsapp', 'create_whatsapp_code', 'unlink_whatsapp')
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as do_app_0020,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabelas_com_rls_0020 = 3`, `so_servidor_0020 = 5` (as funções do servidor só com a chave de serviço), `do_app_0020 = 3` e `funcoes_do_app = 86` (eram 83 até a 0019). Depois da 0022, as tabelas mudam de nome e esta consulta passa a dar `tabelas_com_rls_0020 = 0`: confira pelo passo 21j.

21i. Para conferir a 0021 (imagem das metas, D-077), rode em outra consulta (só leitura):

   ```sql
   select (select relrowsecurity from pg_class where oid = 'public.goal_images'::regclass) as rls_0021,
          not has_column_privilege('authenticated', 'public.goal_images', 'photo', 'select') as foto_so_por_funcao_0021,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_goal_image', 'goal_photo')
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as do_app_0021,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `rls_0021 = true`, `foto_so_por_funcao_0021 = true` (a foto não sai pela tabela, só por `goal_photo`), `do_app_0021 = 2` e `funcoes_do_app = 88` (eram 86 depois da 0020).

21j. Para conferir a 0022 (Telegram, D-080), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
             and relname in ('chat_links', 'chat_link_codes', 'chat_messages') and relrowsecurity) as tabelas_com_rls_0022,
          (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relname like 'whatsapp\_%') as nomes_antigos_0022,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('telegram_note', 'telegram_link', 'telegram_add_record', 'telegram_undo', 'telegram_unlink',
                                                        'whatsapp_note', 'whatsapp_link', 'whatsapp_add_record', 'whatsapp_undo', 'whatsapp_unlink')
              and has_function_privilege('service_role', p.oid, 'execute')
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as so_servidor_0022,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('my_telegram', 'create_telegram_code', 'unlink_telegram')
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as do_app_0022,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'clarevo\_chat\_%'
              and (has_function_privilege('service_role', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))) as internas_abertas_0022,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabelas_com_rls_0022 = 3`, `nomes_antigos_0022 = 0` (nada ficou com o nome antigo), `so_servidor_0022 = 10` (as cinco do WhatsApp e as cinco do Telegram, só com a chave de serviço), `do_app_0022 = 3`, `internas_abertas_0022 = 0` e `funcoes_do_app = 91` (eram 88 depois da 0021). Testada em 01/11/2026 num banco local descartável (apagado depois), montado com `supabase/tests/00_auth_shim.sql` e as vinte e duas migrações: devolveu 3, 0, 10, 3, 0 e 91.


21k. Para conferir a 0023 (assinatura paga, D-083), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
             and relname in ('billing_settings', 'billing_events') and relrowsecurity) as tabelas_com_rls_0023,
          (select count(*) from public.billing_settings where enforced_from is null) as cobranca_sem_data_0023,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'billing_apply'
              and has_function_privilege('service_role', p.oid, 'execute')
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as so_servidor_0023,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'my_access'
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as do_app_0023,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_access', 'clarevo_write_free_actions', 'clarevo_staff_set_billing_start', 'clarevo_staff_grant_courtesy')
              and (has_function_privilege('service_role', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
                   or has_function_privilege('anon', p.oid, 'execute'))) as internas_abertas_0023,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabelas_com_rls_0023 = 2`, `cobranca_sem_data_0023 = 1` (a cobrança ainda sem data de início: ninguém é travado), `so_servidor_0023 = 1`, `do_app_0023 = 1`, `internas_abertas_0023 = 0` e `funcoes_do_app = 92` (eram 91 depois da 0022). Testada em 04/11/2026 num banco local descartável (apagado depois), montado com `supabase/tests/00_auth_shim.sql` e as vinte e três migrações: devolveu 2, 1, 1, 1, 0 e 92. **Aplicada em produção (`clarevo-producao`) em 05/11/2026:** a conferência devolveu 2, 1, 1, 1, 0 e 92.


21l. Para conferir a 0024 (aceite dos termos, A1), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
             and relname = 'legal_acceptances' and relrowsecurity) as tabela_com_rls_0024,
          (select count(*) from pg_trigger where tgname = 'persons_legal_from_signup' and tgrelid = 'public.persons'::regclass) as gatilho_0024,
          public.clarevo_legal_version() as versao_vigente_0024,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('my_legal_acceptance', 'accept_legal_terms')
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as do_app_0024,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_legal_version', 'clarevo_legal_from_signup', 'clarevo_legal_result')
              and (has_function_privilege('service_role', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
                   or has_function_privilege('anon', p.oid, 'execute'))) as internas_abertas_0024,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_com_rls_0024 = 1`, `gatilho_0024 = 1`, `versao_vigente_0024 = 1`, `do_app_0024 = 2`, `internas_abertas_0024 = 0` e `funcoes_do_app = 94` (eram 92 depois da 0023). Testada em 05/11/2026 num banco local descartável (apagado depois), montado com `supabase/tests/00_auth_shim.sql` e as vinte e quatro migrações: devolveu 1, 1, 1, 2, 0 e 94. **Aplicada em produção (`clarevo-producao`) em 05/11/2026:** a conferência devolveu 1, 1, 1, 2, 0 e 94.


21m. Para conferir a 0025 e o agendamento (A7), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'clarevo_purge_deleted'
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')
              and not has_function_privilege('service_role', p.oid, 'execute')) as rotina_fechada_0025,
          (select count(*) from cron.job where jobname = 'clarevo-apagar-excluidos' and schedule = '23 6 * * *') as agendada_0025,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `rotina_fechada_0025 = 1`, `agendada_0025 = 1` e `funcoes_do_app = 94` (a 0025 não cria função para o app). Se a consulta disser que `cron.job` não existe, a extensão pg_cron ainda não foi ligada. Testada em 05/11/2026 num banco local descartável, sem a parte do agendamento (que só existe no Supabase). **Aplicada em produção (`clarevo-producao`) em 05/11/2026**, com o pg_cron ligado à mão e o agendamento criado (identificador 1): a conferência devolveu 1, 1 e 94.


21n. Para conferir a 0026 (assinatura na web, D-084), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('billing_checkout_record', 'billing_checkout_person', 'billing_person_by_external_ref')
              and has_function_privilege('service_role', p.oid, 'execute')
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcoes_do_servidor_0026,
          (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'billing_checkouts') as tabela_0026,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'clarevo_access' and pg_get_functiondef(p.oid) like '%''provider''%') as provider_0026,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `funcoes_do_servidor_0026 = 3`, `tabela_0026 = 1`, `provider_0026 = 1` e `funcoes_do_app = 94` (a 0026 não cria função para o app). Testada em 06/11/2026 num banco local descartável. **Aplicada em produção (`clarevo-producao`) em 06/11/2026:** a conferência devolveu 3, 1, 1 e 94.


21o. Para conferir a 0027 (categoria "Crédito e parcelas", D-086), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_constraint where conname = 'category_budgets_categoria' and pg_get_constraintdef(oid) like '%Crédito e parcelas%') as restricao_0027,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_category_budget', 'month_budget') and pg_get_functiondef(p.oid) like '%Crédito e parcelas%') as funcoes_0027,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `restricao_0027 = 1`, `funcoes_0027 = 2` e `funcoes_do_app = 94` (a 0027 não cria função). Testada em 06/11/2026 num banco local descartável. **Aplicada em produção (`clarevo-producao`) em 06/11/2026:** a conferência devolveu 1, 2 e 94. O aviso de operação destrutiva do SQL Editor não apareceu nela (ele aparece com alguns comandos, como o `delete` da limpeza das ligações antigas dentro da 0026, e não com o `alter table ... drop constraint` da 0027); o resultado da conferência é o que vale.

21p. Para conferir a 0028 (compra no cartão pelo chat, D-089 C), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('whatsapp_add_card_purchase', 'telegram_add_card_purchase')
              and has_function_privilege('service_role', p.oid, 'execute')
              and not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcoes_do_servidor_0028,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'chat_messages' and column_name = 'entry_id') as coluna_0028,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'clarevo_chat_undo' and pg_get_functiondef(p.oid) like '%compra_desfeita%') as desfazer_0028,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `funcoes_do_servidor_0028 = 2`, `coluna_0028 = 1`, `desfazer_0028 = 1` e `funcoes_do_app = 94` (a 0028 não cria função para o app). Depois, publicar de novo as funções `telegram` e `whatsapp` e recarregar o esquema (`notify pgrst, 'reload schema';`).

21q. Para conferir a 0029 (importar a fatura com as parcelas em andamento, D-089 B), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'card_entries' and column_name = 'installment_offset') as coluna_0029,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'card_entry_items' and column_name = 'installment_offset') as visao_0029,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('import_records', 'update_card_entry') and pg_get_functiondef(p.oid) like '%installment_offset%') as funcoes_0029,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `coluna_0029 = 1`, `visao_0029 = 1`, `funcoes_0029 = 2` e `funcoes_do_app = 94` (a 0029 não cria função). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21r. Para conferir a 0030 (recebimento do fim do mês que conta no mês seguinte, D-089 A), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'financial_records' and column_name in ('next_month', 'counted_month')) as colunas_0030,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('month_totals', 'months_overview', 'set_month_check') and pg_get_functiondef(p.oid) like '%counted_month%') as totais_0030,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_record', 'update_record') and pg_get_function_arguments(p.oid) like '%p_next_month%') as funcoes_0030,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0030 = 2`, `totais_0030 = 3`, `funcoes_0030 = 2` e `funcoes_do_app = 94` (a 0030 troca as duas funções de registro pelas novas e não abre as auxiliares). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21s. Para conferir a 0031 (prioridade das metas, D-093), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name in ('goals', 'goal_items') and column_name = 'priority') as colunas_0031,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'set_goal_order' and has_function_privilege('authenticated', p.oid, 'execute')) as funcao_0031,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0031 = 2`, `funcao_0031 = 1` e `funcoes_do_app = 95` (a 0031 cria uma função para o app; 102 se a 0032 já rodou). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21t. Para conferir a 0032 (investimentos, D-093), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_tables where schemaname = 'public' and tablename in ('investments', 'investment_movements') and rowsecurity) as tabelas_0032,
          (select count(*) from pg_views where schemaname = 'public' and viewname = 'investment_items') as visao_0032,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_investment', 'update_investment', 'set_investment_status', 'delete_investment',
              'add_investment_movement', 'update_investment_movement', 'delete_investment_movement') and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_0032,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabelas_0032 = 2`, `visao_0032 = 1`, `funcoes_0032 = 7` e `funcoes_do_app = 102` (as auxiliares `clarevo_*` da 0032 não abrem para o app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).


21u. Para conferir a 0033 (Pix mês a mês, D-093), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_tables where schemaname = 'public' and tablename = 'billing_pix_payments' and rowsecurity) as tabela_0033,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('billing_pix_apply', 'billing_pix_person') and not has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_0033,
          (select count(*) from pg_constraint where conname in ('plan_entitlements_provider_check', 'billing_events_provider_check') and pg_get_constraintdef(oid) like '%pix%') as restricoes_0033,
          (select count(*) from pg_proc where proname = 'clarevo_access' and prosrc like '%provider = ''pix''%') as acesso_0033,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_0033 = 1`, `funcoes_0033 = 2` (as duas existem e o app não as executa), `restricoes_0033 = 2`, `acesso_0033 = 1` (o Pix depois do benefício, da cortesia e do Plano Família) e `funcoes_do_app = 102` (a 0033 não abre nada para o app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21v. Para conferir a 0034 (níveis de conta, D-095), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'my_account_marks' and has_function_privilege('authenticated', p.oid, 'execute')
              and not has_function_privilege('anon', p.oid, 'execute')) as funcao_0034,
          (select count(*) from pg_tables where schemaname = 'public' and tablename = 'account_marks' and rowsecurity
              and not has_table_privilege('authenticated', 'public.account_marks', 'select')) as tabela_0034,
          (select count(*) from pg_trigger where tgname = 'persons_forget_anonymous' and not tgisinternal) as gatilho_0034,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `funcao_0034 = 1`, `tabela_0034 = 1`, `gatilho_0034 = 1` e `funcoes_do_app = 103` (a 0034 abre uma função para o app; a função do gatilho não é do app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).
21w. Para conferir a 0035 (ficha ampliada dos investimentos, D-099), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investments'
            and column_name in ('subkind', 'institution', 'index_kind', 'rate_bp', 'maturity_on', 'liquidity', 'liquidity_on', 'liquidity_days')) as colunas_0035,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investment_movements' and column_name = 'income_kind') as rendimento_0035,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('create_investment', 'update_investment', 'add_investment_movement', 'update_investment_movement')
              and pg_get_function_identity_arguments(p.oid) ~ '(p_details jsonb|p_income_kind text)'
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcoes_0035,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0035 = 8`, `rendimento_0035 = 1`, `funcoes_0035 = 4` e `funcoes_do_app = 103` (as quatro funções trocadas continuam sendo quatro; a validação da ficha não é do app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).
21x. Para conferir a 0036 (plano de aportes e investimento ligado à meta, D-099 P2), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_tables where schemaname = 'public' and tablename = 'investment_plans' and rowsecurity
            and not has_table_privilege('authenticated', 'public.investment_plans', 'insert')) as tabela_0036,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investments' and column_name = 'goal_id') as coluna_0036,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investment_items' and column_name = 'goal_id') as visao_0036,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'set_investment_plan'
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcao_0036,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_0036 = 1`, `coluna_0036 = 1`, `visao_0036 = 1`, `funcao_0036 = 1` e `funcoes_do_app = 104` (eram 103 depois da 0035). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). **Aplicada em produção (`clarevo-producao`) até 14/11/2026:** rodar a migração de novo dá `relation "investment_plans" already exists` no primeiro comando (nada muda); a conferência devolveu 1, 1, 1, 1 e 104, e o esquema foi recarregado.
21y. Para conferir a 0037 (quantidade e CNPJ na ficha e origem do valor da meta, D-099), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investments'
            and column_name in ('quantity_micro', 'fund_cnpj')) as colunas_0037,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investment_items'
            and column_name in ('quantity_micro', 'fund_cnpj')) as visao_investimentos_0037,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'goal_items' and column_name = 'value_source') as visao_metas_0037,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'set_goal_value_source'
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcao_0037,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0037 = 2`, `visao_investimentos_0037 = 2`, `visao_metas_0037 = 1`, `funcao_0037 = 1` e `funcoes_do_app = 105` (eram 104 depois da 0036). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). **Aplicada em produção (`clarevo-producao`) em 16/11/2026:** a conferência devolveu 2, 2, 1, 1 e 105, o esquema foi recarregado e a função `precos` foi criada e publicada pelo editor (passo 12ad).

21z. Para conferir a 0038 (foto do perfil), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'person_photos') as tabela_0038,
          (select count(*) from pg_class where oid = 'public.person_photos'::regclass and relrowsecurity) as rls_0038,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('set_my_photo', 'my_photo')
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcoes_0038,
          (select count(*) from pg_trigger where tgname = 'persons_photo_cleanup') as gatilho_0038,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_0038 = 1`, `rls_0038 = 1`, `funcoes_0038 = 2`, `gatilho_0038 = 1` e `funcoes_do_app = 107` (eram 105 depois da 0037). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). **Aplicada em produção (`clarevo-producao`) em 16/11/2026** pelo Claude Chrome, com a confirmação do Enzo: "Success. No rows returned", a conferência devolveu 1, 1, 2, 1 e 107, e o esquema foi recarregado.

21aa. Para conferir a 0039 (taxa com data de fim e descrição dos investimentos, D-104), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investments'
            and column_name in ('rate_until', 'rate_after_bp', 'rate_condition', 'description')) as colunas_0039,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'investment_items'
            and column_name in ('rate_until', 'rate_after_bp', 'rate_condition', 'description')) as visao_0039,
          (select count(*) from pg_constraint where conrelid = 'public.investments'::regclass
            and conname in ('investments_rate_step_rule', 'investments_rate_condition_rule', 'investments_description_rule')) as restricoes_0039,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_investment_rate_step', 'clarevo_investment_description')
              and not has_function_privilege('authenticated', p.oid, 'execute')) as auxiliares_0039,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0039 = 4`, `visao_0039 = 4`, `restricoes_0039 = 3`, `auxiliares_0039 = 2` e `funcoes_do_app = 107` (como depois da 0038: as duas auxiliares não são do app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21ab. Para conferir a 0040 (gasto e recebimento ligados, subcategorias e troca de tipo, D-107), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'financial_records'
            and column_name in ('subcategory', 'linked_payment', 'investment_id', 'investment_movement_id')) as colunas_0040,
          (select count(*) from pg_constraint where conrelid = 'public.financial_records'::regclass
            and conname in ('financial_records_subcategoria', 'financial_records_vinculo_pagamento', 'financial_records_investimento')) as restricoes_0040,
          (select count(*) from unnest(array[
             'public.create_record(text, uuid, uuid, public.record_kind, bigint, date, text, text, text, boolean, text, uuid)',
             'public.update_record(text, uuid, integer, uuid, bigint, date, text, text, boolean, public.record_kind, text, uuid, boolean)',
             'public.pay_commitment(text, uuid, integer, uuid, bigint, date, text, uuid)',
             'public.undo_commitment_payment(text, uuid, integer, boolean)',
             'public.pay_invoice(text, uuid, date, integer, bigint, date, uuid, uuid)',
             'public.undo_invoice_payment(text, uuid, date, integer, boolean)']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0040,
          (select count(*) from unnest(array[
             'public.create_record(text, uuid, uuid, public.record_kind, bigint, date, text, text, text, boolean)',
             'public.update_record(text, uuid, integer, uuid, bigint, date, text, text, boolean)',
             'public.pay_commitment(text, uuid, integer, uuid, bigint, date, text)',
             'public.undo_commitment_payment(text, uuid, integer)',
             'public.pay_invoice(text, uuid, date, integer, bigint, date, uuid)',
             'public.undo_invoice_payment(text, uuid, date, integer)']) f
            where to_regprocedure(f) is not null) as assinaturas_antigas_0040,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_check_subcategory', 'clarevo_income_investment')
              and not has_function_privilege('authenticated', p.oid, 'execute')) as auxiliares_0040,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0040 = 4`, `restricoes_0040 = 3`, `funcoes_0040 = 6`, `assinaturas_antigas_0040 = 0`, `auxiliares_0040 = 2` e `funcoes_do_app = 107` (as seis funções trocadas continuam sendo seis; as auxiliares não são do app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`).

21ac. Para conferir a 0041 (níveis: queda com aviso e Esmeralda, D-111), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'my_account_marks'
              and pg_get_function_identity_arguments(p.oid) = 'p_level_state boolean'
              and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) as funcao_0041,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'my_account_marks') as versoes_0041,
          (select count(*) from pg_class c where c.oid = to_regclass('public.account_level_clock') and c.relrowsecurity
            and not has_table_privilege('authenticated', c.oid, 'select')) as tabela_0041,
          (select count(*) from pg_constraint where conrelid = 'public.account_marks'::regclass and conname = 'account_marks_mark_check'
            and pg_get_constraintdef(oid) like '%reserva_plano%') as marcos_0041,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `funcao_0041 = 1`, `versoes_0041 = 1` (a versão sem parâmetro saiu), `tabela_0041 = 1`, `marcos_0041 = 1` e `funcoes_do_app = 107` (a função trocada continua sendo uma). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). As três conferências foram rodadas num banco descartável com todas as migrações em 17/11/2026 e devolveram exatamente esses números; em produção, ainda não aplicadas.
21ad. Para conferir a 0042 (Espaço Negócio, D-113), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'context_kind' and e.enumlabel = 'negocio') as tipo_0042,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'financial_records' and column_name = 'paired_record_id') as coluna_0042,
          (select count(*) from pg_trigger where tgname in ('financial_records_pair_guard', 'goals_context_guard') and not tgisinternal) as gatilhos_0042,
          (select count(*) from unnest(array[
             'public.create_business(text, text)', 'public.rename_business(uuid, text, text)', 'public.end_business(uuid, text)',
             'public.create_business_withdrawal(text, uuid, uuid, uuid, bigint, date, text)', 'public.delete_business_withdrawal(text, uuid, integer)',
             'public.move_record(text, uuid, integer, uuid, uuid, text)']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0042,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('clarevo_is_business', 'clarevo_active_business_count', 'clarevo_budget_categories',
              'clarevo_business_json', 'clarevo_require_business_owner', 'clarevo_personal_context', 'clarevo_withdrawal_json',
              'financial_records_pair_guard', 'goals_context_guard')
              and not has_function_privilege('authenticated', p.oid, 'execute')) as auxiliares_0042,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0042,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tipo_0042 = 1`, `coluna_0042 = 1`, `gatilhos_0042 = 2`, `funcoes_0042 = 6` (as seis funções do app, só para quem entrou), `auxiliares_0042 = 9` (fechadas para o app), `acoes_0042 = 91` (as 85 ações de antes e as 6 novas) e `funcoes_do_app = 113` (107 e as 6 novas; as duas funções do WhatsApp e do Telegram recriadas pela revisão, D-113a, continuam internas e não mudam a contagem). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). A conferência foi rodada num banco descartável com todas as migrações (a 0042 numa transação só, já com as correções da revisão) em 18/11/2026 e devolveu exatamente esses números; em produção, ainda não aplicada.
21ae. Para conferir a 0043 (negócio compartilhado, D-120), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from public.plus_settings where open_from is null) as plus_fechado_0043,
          (select count(*) from pg_class where relname in ('business_invites', 'business_member_items') and relnamespace = 'public'::regnamespace) as objetos_0043,
          (select count(*) from unnest(array[
             'public.plus_status()', 'public.create_business_invite(uuid, text, text)', 'public.cancel_business_invite(uuid, text)',
             'public.preview_business_invite(text)', 'public.accept_business_invite(text, text)', 'public.leave_business(uuid, text)',
             'public.remove_business_member(uuid, uuid, text)', 'public.set_business_member_role(uuid, uuid, text, text)']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0043,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0043,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `plus_fechado_0043 = 1` (o Plus fechado), `objetos_0043 = 2`, `funcoes_0043 = 8`, `acoes_0043 = 97` (as 91 de antes e as 6 novas) e `funcoes_do_app = 121` (113 e as 8 novas).

21af. Para conferir a 0044 (movimentos do negócio, D-121), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'financial_contexts' and column_name = 'business_profile') as coluna_0044,
          (select count(*) from unnest(array['public.set_business_profile(uuid, text, text)',
             'public.create_business_contribution(text, uuid, uuid, uuid, bigint, date, text)']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0044,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0044,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `coluna_0044 = 1`, `funcoes_0044 = 2`, `acoes_0044 = 99` (as 97 de antes e as 2 novas) e `funcoes_do_app = 123` (121 e as 2 novas).

21ag. Para conferir a 0045 (a receber e marcas do negócio, D-122), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class where relname = 'business_receivables' and relnamespace = 'public'::regnamespace) as tabela_0045,
          (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'financial_records'
            and column_name in ('receivable_id', 'has_invoice', 'payer_kind')) as colunas_0045,
          (select count(*) from unnest(array['public.create_receivable(text, uuid, text, text, bigint, date, text, text)',
             'public.update_receivable(text, uuid, integer, text, text, bigint, date, text, text)', 'public.delete_receivable(text, uuid, integer)',
             'public.receive_receivable(text, uuid, integer, uuid, bigint, date)',
             'public.create_record(text, uuid, uuid, public.record_kind, bigint, date, text, text, text, boolean, text, uuid, jsonb)',
             'public.update_record(text, uuid, integer, uuid, bigint, date, text, text, boolean, public.record_kind, text, uuid, boolean, jsonb)']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0045,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0045,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_0045 = 1`, `colunas_0045 = 3`, `funcoes_0045 = 6` (as 4 novas e `create_record` e `update_record` com `p_marks`), `acoes_0045 = 103` (as 99 de antes e as 4 novas) e `funcoes_do_app = 127` (123 e as 4 novas).

21ah. Para conferir a 0046 (negócio com equipe no Plus, D-123), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public'
            and ((table_name = 'context_memberships' and column_name = 'accountant')
                 or (table_name = 'financial_contexts' and column_name = 'business_partnership'))) as colunas_0046,
          (select count(*) from pg_constraint where conname = 'business_invites_papel'
            and pg_get_constraintdef(oid) like '%contabilidade%') as papel_0046,
          (select count(*) from unnest(array['public.transfer_business_admin(uuid, uuid, text)',
             'public.set_business_partnership(uuid, boolean, text)', 'public.my_accounting_businesses()']) f
            where has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0046,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0046,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0046 = 2`, `papel_0046 = 1`, `funcoes_0046 = 3` (`transfer_business_admin`, `set_business_partnership` e `my_accounting_businesses`), `acoes_0046 = 105` (as 103 de antes e as 2 novas) e `funcoes_do_app = 130` (127 e as 3 novas).

21ai. Para conferir a 0047 (plano anual, D-127), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and column_name = 'period'
            and table_name in ('plan_entitlements', 'billing_checkouts', 'billing_pix_payments')
            and column_default = '''mensal''::text' and is_nullable = 'NO') as colunas_0047,
          (select count(*) from pg_constraint where conname in ('plan_entitlements_period_check', 'billing_checkouts_period_check', 'billing_pix_payments_period_check')
            and pg_get_constraintdef(oid) like '%anual%') as restricoes_0047,
          (select count(*) from unnest(array['public.billing_apply(text, text, uuid, text, text, timestamptz, timestamptz, text)',
             'public.billing_checkout_record(text, uuid, text, text)', 'public.billing_pix_apply(text, uuid, text, text, date, timestamptz, text)']) f
            where to_regprocedure(f) is not null and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')) as funcoes_0047,
          (select count(*) from unnest(array['public.billing_apply(text, text, uuid, text, text, timestamptz, timestamptz)',
             'public.billing_checkout_record(text, uuid, text)', 'public.billing_pix_apply(text, uuid, text, text, date, timestamptz)']) f
            where to_regprocedure(f) is not null) as antigas_0047,
          (select count(*) from pg_proc where proname = 'clarevo_access' and prosrc like '%''period''%') as acesso_0047,
          (select count(*) from public.plan_entitlements where period = 'anual') as anuais_0047,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0047,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `colunas_0047 = 3` (o período nas três tabelas, obrigatório e mensal por padrão), `restricoes_0047 = 3`, `funcoes_0047 = 3` (as três funções com `p_period` existem, o app não as executa e a chave de serviço, que as funções do servidor usam, executa), `antigas_0047 = 0` (as assinaturas antigas saíram), `acesso_0047 = 1` (`my_access` diz o período), `anuais_0047 = 0` (com a compra fechada, ninguém tem o anual; rode a conferência **antes** dos testes do anual de `docs/42`, seção 4, passo 9, e de `docs/39`, seção 4, passo 7, itens j e k, porque as compras de teste das lojas e as do sandbox do Asaas gravam o anual e passam a contar aqui), `acoes_0047 = 105` (nenhuma ação nova) e `funcoes_do_app = 130` (nenhuma função nova para o app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). A consulta foi verificada em bancos locais descartáveis montados com as migrações (apagados depois): com todas, devolveu 3, 3, 3, 0, 1, 0, 105 e 130 (e, tirado o `execute` da chave de serviço de uma das três funções, `funcoes_0047` cai para 2); montado até a 0046, com um direito da loja, um Checkout e um pagamento por Pix gravados antes de aplicar a 0047, devolveu os mesmos números, e as três linhas de antes ficaram mensais. Em produção, ainda não aplicada.

21aj. Para conferir a 0048 (assinar na web durante o teste grátis, D-129), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'billing_pix_payments'
            and column_name = 'starts_on' and data_type = 'date' and is_nullable = 'YES') as coluna_0048,
          (select count(*) from unnest(array['public.billing_apply(text, text, uuid, text, text, timestamptz, timestamptz, text, timestamptz)',
             'public.billing_pix_apply(text, uuid, text, text, date, timestamptz, text)']) f
            where to_regprocedure(f) is not null and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')) as funcoes_0048,
          (select count(*) from pg_proc where proname = 'billing_apply' and pg_get_function_identity_arguments(oid) like '%p_valid_from%') as inicio_0048,
          (select count(*) from pg_proc where proname = 'billing_pix_apply' and prosrc like '%starts_on%') as pix_0048,
          (select count(*) from to_regprocedure('public.billing_apply(text, text, uuid, text, text, timestamptz, timestamptz, text)') f where f is not null) as antiga_0048,
          (select count(*) from public.billing_pix_payments where starts_on is not null) as pix_no_teste_0048,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0048,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `coluna_0048 = 1` (o dia de começo do Pix, opcional), `funcoes_0048 = 2` (`billing_apply` com `p_valid_from` e `billing_pix_apply`, que o app não executa e a chave de serviço executa), `inicio_0048 = 1` (só a `billing_apply` nova existe), `pix_0048 = 1` (`billing_pix_apply` conta do fim do teste), `antiga_0048 = 0` (a assinatura de 8 parâmetros saiu), `pix_no_teste_0048 = 0` (com a compra fechada, ninguém pagou com Pix no teste; rode **antes** dos testes do sandbox de `docs/39`, seção 8, itens l a n, que passam a contar aqui), `acoes_0048 = 105` e `funcoes_do_app = 130`. Sem a 0048, a consulta para com "column starts_on does not exist". Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). Depois da 0048, a conferência 21ai passa a dar `funcoes_0047 = 2`, porque a `billing_apply` de 8 parâmetros que ela procura saiu (as outras sete colunas continuam iguais). A consulta foi verificada num banco local descartável montado com todas as migrações (apagado depois): devolveu 1, 2, 1, 1, 0, 0, 105 e 130; montado até a 0047, parou com o erro da coluna. **Em produção, aplicada e conferida em 26/11/2026:** devolveu 1, 2, 1, 1, 0, 0, 105 e 130.

21ak. Para conferir a 0049 (Telegram no espaço Negócio), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from unnest(array['public.telegram_add_business_record(text, text, timestamptz, public.record_kind, bigint, integer, date, text, text)',
             'public.telegram_add_business_card_purchase(text, text, timestamptz, bigint, integer, date, text, text, text)',
             'public.whatsapp_add_business_record(text, text, timestamptz, public.record_kind, bigint, integer, date, text, text)',
             'public.whatsapp_add_business_card_purchase(text, text, timestamptz, bigint, integer, date, text, text, text)']) f
            where to_regprocedure(f) is not null and has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as servidor_0049,
          (select count(*) from unnest(array['public.clarevo_own_business(uuid)', 'public.clarevo_own_business_locked(uuid)',
             'public.clarevo_chat_add_record(text, text, text, timestamptz, public.record_kind, bigint, integer, date, text, text, boolean)',
             'public.clarevo_chat_add_card_purchase(text, text, text, timestamptz, bigint, integer, date, text, text, text, boolean)']) f
            where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')) as internas_0049,
          (select count(*) from unnest(array['public.clarevo_chat_add_record(text, text, text, timestamptz, public.record_kind, bigint, integer, date, text, text)',
             'public.clarevo_chat_add_card_purchase(text, text, text, timestamptz, bigint, integer, date, text, text, text)']) f
            where to_regprocedure(f) is not null) as antigas_0049,
          (select count(*) from pg_proc where proname in ('clarevo_chat_note', 'clarevo_chat_link') and prosrc like '%''negocio''%') as ajuda_0049,
          (select count(*) from pg_constraint where conname = 'chat_messages_outcome_check' and pg_get_constraintdef(oid) like '%''sem_negocio''%') as resultado_0049,
          (select count(*) from public.chat_messages where outcome = 'sem_negocio') as sem_negocio_0049,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0049,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `servidor_0049 = 4` (as quatro funções novas do servidor existem, a chave de serviço executa e o app não), `internas_0049 = 4` (as duas do negócio da própria pessoa e as duas de anotar com `p_business` existem e nem a chave de serviço nem o app as executam), `antigas_0049 = 0` (as internas de 10 parâmetros saíram), `ajuda_0049 = 2` (a ajuda e o ligado dizem `negocio`), `resultado_0049 = 1` (o resultado `sem_negocio`), `sem_negocio_0049 = 0` (rode **antes** de publicar a função `telegram` nova: depois dela, cada "negócio ..." de quem não tem negócio passa a contar aqui, por 30 dias), `acoes_0049 = 105` (nenhuma ação nova) e `funcoes_do_app = 130` (nenhuma função nova para o app). Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). A consulta foi verificada num banco local descartável montado com todas as migrações (apagado depois), com a 0049 aplicada numa transação só, como no SQL Editor: devolveu 4, 4, 0, 2, 1, 0, 105 e 130; no mesmo banco, antes da 0049, devolveu 0, 0, 2, 0, 0, 0, 105 e 130. **Em produção, aplicada e conferida em 27/11/2026:** devolveu 4, 4, 0, 2, 1, 0, 105 e 130.

21al. Para conferir a 0050 (desistência em 7 dias pela web, D-131 F), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'billing_withdrawals') as tabela_0050,
          (select count(*) from pg_class where oid = 'public.billing_withdrawals'::regclass and relrowsecurity
             and not exists (select 1 from pg_policies where tablename = 'billing_withdrawals')) as rls_0050,
          (select count(*) from unnest(array['anon', 'authenticated', 'service_role']) r
             where has_table_privilege(r, 'public.billing_withdrawals', 'select') or has_table_privilege(r, 'public.billing_withdrawals', 'insert')) as leitura_0050,
          (select count(*) from unnest(array['public.billing_withdrawal_options(uuid)', 'public.billing_withdrawal_begin(uuid, text, text, text, text, bigint, date)',
             'public.billing_withdrawal_finish(uuid, text, text, boolean, boolean)']) f
             where to_regprocedure(f) is not null and has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
               and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
               and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as funcoes_0050,
          (select count(*) from unnest(array['public.clarevo_withdrawal_access_after(uuid, text, text)', 'public.clarevo_staff_close_withdrawal(uuid, text, text)']) f
             where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
               and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
               and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as internas_0050,
          (select count(*) from pg_proc where proname = 'clarevo_forget_anonymous' and prosrc like '%billing_withdrawals%') as anonima_0050,
          (select count(*) from public.billing_withdrawals) as pedidos_0050,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
             where c.conname = 'record_operations_action_check') as acoes_0050,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `tabela_0050 = 1`, `rls_0050 = 1` (RLS ligada e nenhuma política), `leitura_0050 = 0` (nem o app, nem a chave pública, nem a chave de serviço leem ou gravam a tabela direto), `funcoes_0050 = 3` (`billing_withdrawal_options`, `billing_withdrawal_begin` e `billing_withdrawal_finish`, esta com o parâmetro `p_unclear` da trava de 5 minutos: a chave de serviço executa, o app não), `internas_0050 = 2` (`clarevo_withdrawal_access_after` e a da equipe, `clarevo_staff_close_withdrawal`: nem a chave de serviço, nem o app, nem a chave pública executam; só o SQL Editor), `anonima_0050 = 1` (os pedidos saem quando a pessoa fica anônima na exclusão da conta), `pedidos_0050 = 0` (nenhum pedido; rode **antes** dos itens o a u do sandbox, `docs/39`, seção 8, que passam a contar aqui), `acoes_0050 = 105` (nenhuma ação nova) e `funcoes_do_app = 130` (nenhuma função nova para o app). Sem a 0050, a consulta para com `relation "public.billing_withdrawals" does not exist`. Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). A consulta foi verificada em bancos locais descartáveis (apagados depois), depois da revisão independente de 27/11/2026: montado com todas as migrações (inclusive a 0051 deste mesmo dia), devolveu 1, 1, 0, 3, 2, 1, 0, 105 e 130; montado até a 0049, parou com o erro da tabela e, depois da 0050 aplicada numa transação só, como no SQL Editor, devolveu os mesmos números; e, dado o `execute` de `billing_withdrawal_begin` ao app, a leitura da tabela à chave de serviço e o `execute` de `clarevo_staff_close_withdrawal` à chave de serviço, devolveu `leitura_0050 = 1`, `funcoes_0050 = 2`, `internas_0050 = 1` e `funcoes_do_app = 131`. **Em produção, aplicada e conferida em 29/11/2026:** devolveu 1, 1, 0, 3, 2, 1, 0, 105 e 130.

21am. Para conferir a 0051 (aviso de fim do teste por e-mail, D-131 E), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'billing_settings'
            and column_name = 'trial_notice_mode' and column_default = '''desligado''::text' and is_nullable = 'NO') as interruptor_0051,
          (select trial_notice_mode from public.billing_settings where id) as modo_0051,
          (select count(*) from pg_class c where c.oid = to_regclass('public.trial_notices') and c.relrowsecurity
            and not has_table_privilege('authenticated', c.oid, 'select') and not has_table_privilege('anon', c.oid, 'select')
            and not has_table_privilege('service_role', c.oid, 'select')) as tabela_fechada_0051,
          (select count(*) from unnest(array['public.trial_notice_claim(integer, boolean)', 'public.trial_notice_finish(uuid, text, text, text)']) f
            where to_regprocedure(f) is not null and has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as servidor_0051,
          (select count(*) from unnest(array['public.clarevo_trial_notice_prepare()', 'public.clarevo_staff_set_trial_notice_mode(text)',
             'public.clarevo_trial_notice_due(date)', 'public.clarevo_trial_notice_eligible(uuid, date)',
             'public.clarevo_trial_notice_window(timestamptz)', 'public.clarevo_trial_notice_cleanup()']) f
            where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as internas_0051,
          (select count(*) from pg_trigger where tgname = 'persons_trial_notice_cleanup' and tgrelid = 'public.persons'::regclass) as gatilho_0051,
          (select count(*) from public.trial_notices) as avisos_0051,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes_0051,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `interruptor_0051 = 1` (o interruptor existe, obrigatório e desligado por padrão), `modo_0051 = desligado`, `tabela_fechada_0051 = 1` (RLS ligada e nenhuma leitura para o app, para a chave pública nem para a chave de serviço), `servidor_0051 = 2` (`trial_notice_claim` e `trial_notice_finish`: a chave de serviço executa, o app não), `internas_0051 = 6` (a preparação, a da equipe, as três da regra e o gatilho: nem a chave de serviço nem o app executam), `gatilho_0051 = 1` (os avisos saem quando a pessoa fica anônima na exclusão da conta), `avisos_0051 = 0` (nada na fila; rode **antes** de ligar o ensaio de `docs/53`, seção 4, passo 6, que passa a contar aqui), `acoes_0051 = 105` (nenhuma ação nova) e `funcoes_do_app = 130` (nenhuma função nova para o app). Sem a 0051, a consulta para com "column trial_notice_mode does not exist". Depois, recarregar o esquema (`notify pgrst, 'reload schema';`). A consulta foi verificada em bancos locais descartáveis (apagados depois), com a 0051 aplicada numa transação só, como no SQL Editor: montado com todas as migrações (inclusive a 0050 deste mesmo dia), devolveu 1, desligado, 1, 2, 6, 1, 0, 105 e 130; montado até a 0049, sem a 0050, os mesmos números; antes da 0051, parou com o erro da coluna; e, dado o `execute` de `clarevo_trial_notice_prepare` à chave de serviço e tirado o de `trial_notice_finish`, `internas_0051` caiu para 5 e `servidor_0051` para 1. Depois da revisão independente de 27/11/2026 (a 0050 refeita; na 0051, só um comentário), conferida de novo em bancos descartáveis: com todas as migrações e com a 0049 mais a 0051, sem a 0050, os mesmos 1, desligado, 1, 2, 6, 1, 0, 105 e 130. **Em produção, aplicada e conferida em 29/11/2026:** devolveu 1, desligado, 1, 2, 6, 1, 0, 105 e 130.

21an. Para conferir a 0052, a 0053 e a 0054 (registro de acesso, aviso do início da cobrança e lista de contas excluídas, D-138), rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from pg_class c where c.oid in (to_regclass('public.access_logs'), to_regclass('public.access_log_holds')) and c.relrowsecurity
            and not has_table_privilege('authenticated', c.oid, 'select') and not has_table_privilege('authenticated', c.oid, 'insert')
            and not has_table_privilege('anon', c.oid, 'select') and not has_table_privilege('service_role', c.oid, 'select')) as registro_fechado_0052,
          (select count(*) from pg_constraint where conrelid = to_regclass('public.access_logs') and contype = 'f') as registro_sem_chave_0052,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'log_app_access' and has_function_privilege('authenticated', p.oid, 'execute')
              and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('service_role', p.oid, 'execute')) as app_0052,
          (select count(*) from unnest(array['public.clarevo_request_ip()', 'public.clarevo_staff_access_log(uuid, timestamptz, timestamptz)',
             'public.clarevo_purge_access_logs(timestamptz)', 'public.clarevo_staff_hold_access_log(uuid, text, date)',
             'public.clarevo_staff_release_access_log(bigint)', 'public.clarevo_note_deleted_account()',
             'public.clarevo_purge_deleted_accounts(timestamptz)', 'public.clarevo_staff_redo_deletions(uuid[])']) f
            where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as internas_0052_0054,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'clarevo_access' and p.prosrc like '%billing_from%') as inicio_0053,
          (select count(*) from pg_class c where c.oid = to_regclass('public.deleted_accounts') and c.relrowsecurity
            and not has_table_privilege('authenticated', c.oid, 'select') and not has_table_privilege('anon', c.oid, 'select')
            and not has_table_privilege('service_role', c.oid, 'select')) as lista_fechada_0054,
          (select count(*) from pg_trigger where tgname = 'clarevo_note_deleted_account' and tgrelid = 'auth.users'::regclass) as gatilho_0054,
          (select count(*) from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') m
            where c.conname = 'record_operations_action_check') as acoes,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `registro_fechado_0052 = 2` (as duas tabelas, o registro e as guardas, com RLS ligada e nenhuma leitura ou escrita direta para o app, a chave pública ou a chave de serviço), `registro_sem_chave_0052 = 0` (sem chave estrangeira: nada apaga em cascata), `app_0052 = 1` (só `log_app_access` para quem tem sessão), `internas_0052_0054 = 8` (o IP, a consulta da equipe, pôr e tirar a guarda, as duas limpezas, o gatilho e a de refazer as exclusões: ninguém de fora executa), `inicio_0053 = 1`, `lista_fechada_0054 = 1`, `gatilho_0054 = 1`, `acoes = 105` e `funcoes_do_app = 131` (a nova é `log_app_access`). Sem a 0052, a consulta devolve zeros e `funcoes_do_app = 130`. Os dois agendamentos, numa consulta à parte:

   ```sql
   select jobname, schedule, command from cron.job
    where jobname in ('clarevo-apagar-registros-de-acesso', 'clarevo-apagar-lista-de-excluidas') order by jobname;
   ```

   Devem vir duas linhas: `clarevo-apagar-lista-de-excluidas`, `47 6 * * *`, `select public.clarevo_purge_deleted_accounts()`; e `clarevo-apagar-registros-de-acesso`, `41 6 * * *`, `select public.clarevo_purge_access_logs()`. Sem elas (pg_cron desligado quando a migração rodou), agende à mão com essas mesmas linhas, como no passo 12o. Depois que o app novo estiver publicado e alguém abrir a versão web, confira se o IP está chegando: `select count(*) as registros, count(ip) as com_ip from public.access_logs;` deve dar `com_ip` igual a `registros`. Se `com_ip` ficar em 0, o Supabase não está passando o cabeçalho `cf-connecting-ip` e o registro sai sem IP: avise o Claude (a função `clarevo_request_ip` precisa mudar). A consulta foi verificada em bancos locais descartáveis (apagados depois), com cada migração numa transação só, como no SQL Editor: antes da 0052, zeros, 105 e 130; com a 0052, a 0053 e a 0054, 2, 0, 1, 8, 1, 1, 1, 105 e 131. Os agendamentos não foram verificados localmente (o banco local não tem o pg_cron).

21ao. Para conferir a 0055 (Versão 2 dos termos e da política), rode em outra consulta (só leitura):

   ```sql
   select (select public.clarevo_legal_version()) as vigente_0055,
          (select public.clarevo_legal_max_version()) as mais_nova_0055,
          (select count(*) from pg_class c where c.oid = to_regclass('public.legal_settings') and c.relrowsecurity
            and not has_table_privilege('authenticated', c.oid, 'select') and not has_table_privilege('anon', c.oid, 'select')
            and not has_table_privilege('service_role', c.oid, 'select')) as vigente_fechada_0055,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'accept_legal_terms' and has_function_privilege('authenticated', p.oid, 'execute')
              and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('service_role', p.oid, 'execute')) as aceitar_0055,
          (select count(*) from unnest(array['public.clarevo_legal_max_version()', 'public.clarevo_staff_set_legal_version(integer, date)',
             'public.clarevo_legal_settings_guard()']) f
            where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as internas_0055,
          (select count(*) from pg_trigger where tgrelid = to_regclass('public.legal_settings') and not tgisinternal
            and tgfoid = to_regprocedure('public.clarevo_legal_settings_guard()')) as guarda_0055,
          (select count(*) from public.legal_acceptances where version = 2) as aceites_da_versao_2,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `vigente_0055 = 1` (a Versão 2 ainda não vale para quem já tem conta; muda só com a 0057, no dia da vigência), `mais_nova_0055 = 2`, `vigente_fechada_0055 = 1`, `aceitar_0055 = 1` (só quem tem sessão aceita), `internas_0055 = 3` (a mais nova, a da equipe e a do gatilho: ninguém de fora executa), `guarda_0055 = 2` (os dois gatilhos que recusam descer a vigente ou apagar a linha, um para `update` e `delete`, outro para `truncate`), `aceites_da_versao_2 = 0` até o dia do aviso (depois dele, sobe com cada cadastro novo; antes dele, se vier maior que 0, avise o Claude) e `funcoes_do_app = 131`. Verificada em banco local descartável: antes da 0055, a consulta falha (a função `clarevo_legal_max_version` não existe); depois, 1, 2, 1, 1, 3, 2, 0 e 131. Depois da revisão independente de 04/12/2026 (o gatilho que recusa descer a vigente), conferida de novo: 1, 2, 1, 1, 3, 2, 0 e 131; com a 0057, 2, 2, 1, 1, 3, 2, 0 e 131.

21ap. Para conferir a 0056, a 0057 e o aviso de fim do teste antes da vigência da Versão 2, rode em outra consulta (só leitura):

   ```sql
   select (select count(*) from unnest(array['public.clarevo_purge_billing_events(timestamptz)']) f
            where to_regprocedure(f) is not null and not has_function_privilege('service_role', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('authenticated', to_regprocedure(f)::oid, 'execute')
              and not has_function_privilege('anon', to_regprocedure(f)::oid, 'execute')) as limpeza_0056,
          (select count(*) from public.billing_events where received_at < now() - interval '5 years') as avisos_com_mais_de_5_anos,
          (select public.clarevo_legal_version()) as vigente,
          (select s.trial_notice_mode from public.billing_settings s where s.id) as aviso_fim_do_teste,
          (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')) as funcoes_do_app;
   ```

   O resultado esperado é `limpeza_0056 = 1` (ninguém de fora executa), `avisos_com_mais_de_5_anos = 0`, `vigente = 1` até o dia da vigência e `2` depois da 0057 (passo 12ax), `aviso_fim_do_teste = ligado` **antes do dia da vigência** (a Versão 2 promete o e-mail dois dias antes do fim do teste; se vier `desligado` ou `ensaio`, ligue antes, `docs/53_AVISOS_POR_EMAIL.md`) e `funcoes_do_app = 131`. O agendamento, numa consulta à parte: `select jobname, schedule, command from cron.job where jobname = 'clarevo-apagar-avisos-de-pagamento';` deve vir `53 6 * * *` e `select public.clarevo_purge_billing_events()`; sem ela, agende à mão com essa linha (passo 12o). Verificada em banco local descartável: com a 0056 e sem a 0057, 1, 0, 1, `desligado` (o padrão local) e 131; com a 0057 de data já passada, `vigente = 2`.

22. Se o app mostrar erro ao abrir as contas a pagar, os gastos fixos, as contas do ano, as metas, os cartões, a renda comprometida, o orçamento, as contas de origem, as assinaturas, a importação de extrato, a Família, o painel da empresa, a exclusão da conta, a Evolução, a conferência de um mês ou o Resumo logo depois, a API ainda não leu o esquema novo: no SQL Editor, rode `notify pgrst, 'reload schema';`. Faça isso depois de colar a 0016, antes de abrir o app (a 0016 recria `months_overview`, e a API precisa ler a função nova), e de novo depois de colar a 0018 (função nova, `set_signup_source`). A 0019 não cria função nem tabela: não precisa. A 0020, a 0021, a 0022, a 0023 e a 0024 criam funções novas (WhatsApp, imagem das metas, Telegram, assinatura e aceite dos termos): rode depois de colar cada uma.
23. O consultor de segurança do Supabase (**Advisors**) pode apontar a visão `series_items` como visão com os privilégios de quem a criou (a migração de contas do ano a recria com as mesmas opções). É intencional: ela precisa ler as contas excluídas só em um mês, filtra a permissão de leitura de forma explícita e usa `security_barrier` (ver `docs/01_ARQUITETURA.md`). O mesmo vale para as outras sete visões e para o restante do que o verificador aponta: ver "Verificador do Supabase: o que é esperado", logo antes de "Custos".

24. **Cadastrar uma empresa (só a equipe Clarevo, pelo SQL Editor).** Não existe tela nem cadastro aberto (M-3, D-056): a organização, o contrato e a primeira pessoa administradora (o RH) são criados por funções que só quem roda no SQL Editor do Supabase executa. Nem o app, nem a chave pública, nem outra pessoa conseguem chamá-las. Antes, a pessoa administradora **precisa já ter conta**: criar a conta no app com o e-mail de trabalho, confirmar o e-mail e terminar a primeira entrada ("Sua primeira conta"). Sem isso a função recusa e diz o que fazer (`administrador_sem_conta` ou `administrador_sem_espaco`). Em uma nova consulta, com os dados do contrato assinado (o exemplo é fictício):

   ```sql
   -- nome, vagas, plano ('individual' ou 'familiar'), início, fim (null = sem fim) e e-mail da pessoa administradora
   select public.clarevo_staff_create_organization('Empresa Exemplo', 50, 'individual', '2026-11-01', null, 'rh@empresa-exemplo.com.br');
   ```

   O resultado é um JSON com `organization_id`, `contract_id` e `admin_person_id`: guarde os dois primeiros no registro do contrato. O e-mail é procurado sem diferenciar maiúsculas, e o nome da organização não pode repetir outro (`organizacao_ja_existe`, sem diferenciar maiúsculas). Para **mais uma pessoa administradora** e para **mudar as vagas e o fim do contrato**:

   ```sql
   select public.clarevo_staff_add_org_admin('<organization_id>', 'outra.pessoa@empresa-exemplo.com.br');
   -- vagas e fim novos (fim null = sem fim); as vagas nunca ficam abaixo das licenças convidadas e ativas (vagas_em_uso)
   select public.clarevo_staff_update_contract('<contract_id>', 80, '2027-10-31');
   ```

   Com fim de contrato, o acesso pleno das licenças ativas vai até 30 dias depois do fim (M-4), e `clarevo_staff_update_contract` move esse prazo junto. Depois de cadastrar, a pessoa administradora abre o app **na web**, em Conta › Painel da empresa, e convida as pessoas pelo painel: cada pessoa recebe um link de uso único que o RH envia pelo canal interno da empresa (o Clarevo não envia e-mail). A chave de serviço (`service_role`) também não executa estas funções: só o SQL Editor, que roda como dono do banco. Para conferir quem administra o quê, rode `select o.name, a.person_id from public.organizations o join public.organization_admins a on a.organization_id = o.id;` (só leitura). Nada disso lê ou mostra finanças de ninguém.

## 3. Configurar o login

Em **Authentication**:

- **Providers → Email**: ativado, com **Confirm email** ligado.
- **Password**: tamanho mínimo **8** e exigência de letras e números (o app já informa essa regra antes do envio).
- **URL Configuration**:
  - *Site URL*: o endereço da versão web quando publicada (por enquanto, `http://localhost:8081`).
  - *Redirect URLs*: adicione `clarevo://**`, `exp://**` (para testar no Expo Go) e `http://localhost:8081/**`.
- **Rate limits**: mantenha os limites padrão contra tentativas abusivas.
- **Como está no projeto real (lido no painel em 30/10/2026, D-075):** Site URL `https://app.clarevo.app.br`; Redirect URLs `clarevo://**`, `exp://**`, `http://localhost:8081/**`, `https://clarevo.pages.dev/**` e `https://app.clarevo.app.br/**`; Email com Confirm email ligado, cadastro aberto, sem vínculo manual e sem acesso anônimo; código por e-mail de 8 dígitos, válido por 3600 segundos; senha de 8 caracteres no mínimo com letras e números; Secure email change ligado (Secure password change, Require current password e Prevent leaked passwords desligados; o último só existe no Pro); SMTP do Resend como abaixo; modelos personalizados só os dois abaixo (os outros no padrão); Rate Limits: e-mails 30 por hora, renovação de sessão 150 a cada 5 minutos, verificação de código 30 a cada 5 minutos, cadastro e entrada 30 a cada 5 minutos, intervalo mínimo por pessoa de 60 segundos, encaminhamento de IP desligado.
- **Emails → SMTP**: o envio padrão do Supabase tem limite baixo e serve só para testes. No projeto da Clarevo, o SMTP próprio está ligado desde 27/10/2026: Resend, remetente `nao-responda@clarevo.app.br`, nome Clarevo, servidor `smtp.resend.com`, porta 465 (roteiro 5c de `docs/23`). Com SMTP próprio, o limite padrão é de 30 e-mails de autenticação por hora (Rate Limits).

### Textos dos e-mails (Authentication → Emails → Templates)

**Confirmar cadastro** · assunto: `Confirme seu e-mail na Clarevo`

```html
<p>Olá!</p>
<p>Para liberar sua conta na Clarevo, confirme este endereço de e-mail.</p>
<p><a href="{{ .ConfirmationURL }}">Confirmar meu e-mail</a></p>
<p>Se você não pediu esta conta, ignore esta mensagem.</p>
```

**Recuperar senha** · assunto: `Defina uma nova senha na Clarevo`

```html
<p>Recebemos um pedido para recuperar o acesso à sua conta.</p>
<p><a href="{{ .ConfirmationURL }}">Definir nova senha</a></p>
<p>O link expira em pouco tempo. Se você não fez esse pedido, ignore esta mensagem; sua senha continua a mesma.</p>
```

## 4. Conectar o app

1. Em **Project Settings → API**, copie a **Project URL** e a chave pública (**publishable** ou **anon**). Nunca use a chave `service_role` no app.
2. Na pasta `apps/app`, copie `.env.example` para `.env` e preencha:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sua-chave-publica
```

3. Rode `npm run web` (ou `npm run app`). A tela de boas-vindas deixa de mostrar o selo "Demonstração".

Se preferir, me envie só a **Project URL** e a **chave pública** (são públicas por natureza: ficam dentro do app) e eu faço o restante.

25. **Ler as contagens de cadastro, de primeiro registro e de origem (só a equipe Clarevo, pelo SQL Editor).** O Clarevo promete não rastrear ninguém: nada de ferramenta de análise, cookie, pixel ou endereço de campanha (UTM) lido (D-067). Para a equipe saber quantas pessoas chegam, quantas começam a anotar e de onde vêm, há só contagens agregadas no banco, sem identificar ninguém, e a pergunta **opcional** "Como você conheceu o Clarevo?" no app. A função `clarevo_staff_signup_metrics` só é executada por quem roda no SQL Editor do Supabase: nem o app, nem a chave pública (`anon`), nem a chave de serviço (`service_role`) a chamam, e nada no app a lê. Em uma nova consulta (o exemplo é só o formato; as datas são as que você escolher):

   ```sql
   -- de e até: duas datas; viram semanas inteiras, de segunda a domingo (fuso de São Paulo), no máximo 104 semanas
   select * from public.clarevo_staff_signup_metrics('2026-10-05', '2026-10-25');
   ```

   O resultado tem quatro colunas: `week_start` (a segunda-feira da semana), `measure` (a medida), `total` (a contagem, ou vazio quando escondida) e `mark` (a marca, quando há). Cada semana traz oito linhas, nesta ordem:

   | `measure` | O que conta |
   |---|---|
   | `contas_criadas` | Pessoas com conta viva cujo cadastro caiu na semana. "Cadastro" é a primeira entrada no app com o e-mail confirmado; quem criou a conta e nunca confirmou o e-mail ou nunca abriu o app não entra. Conta excluída não existe mais e sai da contagem. |
   | `contas_com_registro_7_dias` | Dessas pessoas, as que tiveram pelo menos um **registro** criado por elas nos 7 primeiros dias, contados da hora do cadastro. Registro é uma linha criada pela própria pessoa em uma destas tabelas: `financial_records` (gasto ou recebimento anotado, importado ou nascido do pagamento de uma conta ou fatura), `commitments` avulsas (conta a pagar anotada à mão; as contas que o app gera de uma série e as faturas não contam), `commitment_series` (gasto fixo, parcelamento ou conta do ano) e `card_entries` (compra no cartão: só a primeira parcela de cada compra). Preparação e resposta não contam: conta de origem, cartão, meta, orçamento, limite, renda de referência, plano de guardar, marcas e revisões. Registro que a pessoa excluiu depois conta (o que se mede é ter começado a anotar). |
   | `origem_instagram`, `origem_indicacao`, `origem_empresa`, `origem_busca`, `origem_outro`, `origem_prefiro_nao_dizer` | Dessas pessoas, as que responderam a pergunta e cuja resposta de agora é essa. A resposta pode chegar depois da semana e pode mudar: a contagem sempre mostra a resposta atual, na semana do cadastro. Como a pergunta é opcional, a soma das origens é menor que `contas_criadas`; o total de respostas não é publicado. |

   **Regras de privacidade, valem para tudo o que sai desta função** (a explicação completa está no cabeçalho da migração 0018). O princípio: nenhuma contagem de 1 a 4 pode ser lida, calculada por subtração de outras contagens da resposta nem estreitada (saber que vale "1 ou 2" já revela mais que "de 1 a 4"). `contas_criadas` é a soma das origens mais quem não respondeu, e quem não respondeu não é publicado, mas entra na conta.

   - **Contagem de 1 a 4 não aparece.** Sai com `total` vazio e `mark = 'menos de 5'`. Zero e 5 ou mais saem como são, salvo nos dois casos de complemento abaixo.
   - **Só semanas inteiras e já terminadas.** Nunca há contagem por dia. A **semana em andamento** (a de hoje, até o domingo, e as futuras) sai com **as oito linhas sem valor** e `mark = 'semana em andamento'`, sem total parcial: duas consultas em dias seguidos, subtraídas uma da outra, revelariam quantas contas nasceram, ou quantas respostas chegaram, em um dia. Os números da semana aparecem inteiros a partir da segunda-feira seguinte.
   - **Sem total do período e sem total de respostas.** Somar as semanas mostradas e subtrair de um total revelaria a semana escondida, por isso não existe linha de total.
   - **`contas_com_registro_7_dias` (R) também some, com `mark = 'complemento menor que 5'`, quando R ou as contas sem registro da semana (`contas_criadas` menos R) são de 1 a 4**, porque `contas_criadas` menos R revelaria a contagem pequena. As duas causas saem com a mesma marca, porque duas marcas diferentes diriam qual das duas é a pequena, e com `contas_criadas` de 6 a 8 isso bastaria para estreitar o valor (com 6 contas, "sem registro de 1 a 4 e R fora de 1 a 4" só cabe com R = 5 e 1 sem registro). Só quando `contas_criadas` é 9 ou mais e é R que está de 1 a 4 a marca é `'menos de 5'`, porque aí as contas sem registro são 5 ou mais e as duas causas não se misturam.
   - **As seis origens somem juntas, com `mark = 'complemento menor que 5'`, quando o resto limita uma origem escondida ou revela quem não respondeu.** Chame de `resto` as `contas_criadas` menos a soma das origens que aparecem (as de zero e as de 5 ou mais) e de `K` quantas origens estão escondidas por serem de 1 a 4. As origens escondidas e quem não respondeu somam o `resto`, e cada escondida vale pelo menos 1. Exemplo: 6 contas, instagram 5 e busca escondida: o `resto` é 1, então busca só poderia valer 1. Se não há origem escondida, o `resto` é exatamente quem não respondeu, e ele não pode ser de 1 a 4. A regra: se o `resto` está entre 1 e `K + 3` (entre 1 e 4 quando `K` é 0 ou 1), as seis origens da semana saem sem valor, inclusive as de zero e as de 5 ou mais e as que sozinhas seriam `'menos de 5'`, para a marca não mostrar quais são as pequenas. Uma semana com `contas_criadas` de 1 a 4 sempre cai aqui. Com o `resto` maior que isso, cada origem escondida ainda pode valer de 1 a 4 e nada é deduzido.
   - **`mark = 'janela aberta'`:** a semana terminou, mas a janela de 7 dias só fecha quando todas as contas da semana a completaram (14 dias depois da segunda-feira da semana); antes disso `contas_com_registro_7_dias` sai sem valor, porque um número parcial pareceria queda.
   - **Limite conhecido:** uma resposta que chega depois do fim da semana (ou uma conta excluída depois) muda a contagem de uma semana já terminada, então duas consultas em dias diferentes podem trazer valores diferentes para ela. A diferença é de respostas ou de contas, nunca de quem: a função não devolve quem respondeu, quem criou a conta nem quando.
   - A regra protege o que **sai** do SQL Editor (planilha, relatório, captura de tela). Não guarde nem compartilhe a lista de pessoas por trás de uma contagem: a função não devolve nenhuma, e não há consulta para isso. Não junte consultas de dias diferentes lado a lado para comparar semanas pequenas.

   Exemplos fictícios, só para mostrar o formato. Uma semana terminada com uma contagem pequena escondida (busca, de 1 a 4) e o registro escondido por complemento (20 contas, 3 sem registro):

   ```
    week_start |          measure           | total |          mark
   ------------+----------------------------+-------+-------------------------
    2026-08-17 | contas_criadas             |    20 |
    2026-08-17 | contas_com_registro_7_dias |       | complemento menor que 5
    2026-08-17 | origem_instagram           |     6 |
    2026-08-17 | origem_indicacao           |     0 |
    2026-08-17 | origem_empresa             |     8 |
    2026-08-17 | origem_busca               |       | menos de 5
    2026-08-17 | origem_outro               |     0 |
    2026-08-17 | origem_prefiro_nao_dizer   |     0 |
   ```

   Uma semana com 6 contas, em que `indicacao` seria 5 e `busca` 1: as origens saem todas escondidas (o `resto` é 1, e a busca só poderia valer 1):

   ```
    week_start |          measure           | total |          mark
   ------------+----------------------------+-------+-------------------------
    2026-08-24 | contas_criadas             |     6 |
    2026-08-24 | contas_com_registro_7_dias |       | complemento menor que 5
    2026-08-24 | origem_instagram           |       | complemento menor que 5
    2026-08-24 | origem_indicacao           |       | complemento menor que 5
    2026-08-24 | origem_empresa             |       | complemento menor que 5
    2026-08-24 | origem_busca               |       | complemento menor que 5
    2026-08-24 | origem_outro               |       | complemento menor que 5
    2026-08-24 | origem_prefiro_nao_dizer   |       | complemento menor que 5
   ```

   E a semana de hoje, que ainda não terminou (as oito linhas ficam assim, sem valor):

   ```
    week_start |          measure           | total |          mark
   ------------+----------------------------+-------+---------------------
    2026-10-05 | contas_criadas             |       | semana em andamento
    2026-10-05 | contas_com_registro_7_dias |       | semana em andamento
    2026-10-05 | origem_instagram           |       | semana em andamento
    (as outras cinco origens, do mesmo modo)
   ```

   **Contas de demonstração e de teste não entram nas contas reais.** A demonstração do app roda só na memória do aparelho e nunca grava nada no banco (nem a pergunta aparece nela); as contas de teste existem no projeto `clarevo-teste`, separado do de produção. Uma conta de teste criada **de propósito no projeto de produção** (por exemplo, a conta de teste da revisão das lojas, `docs/16`, seção 5) conta como qualquer conta: lembre-se disso ao ler as semanas em que ela nasceu. As visitas às páginas do site por canal (a entrada por canal no site, item (c) da D-067) ficam nas estatísticas de tráfego do painel da Cloudflare e não passam por aqui.

## 5. Conferir

- Criar conta com um e-mail seu → chega o e-mail de confirmação → abrir o link → "Sua primeira conta".
- "Esqueci minha senha" → chega o e-mail → abrir o link → "Nova senha".
- Anotar um gasto, fechar o app, abrir de novo: o gasto continua lá.
- Anotar uma conta a pagar e marcar como paga: o gasto aparece em Movimentações e Pago sobe; desfazer o pagamento volta tudo.
- Cadastrar um gasto fixo com primeira conta neste mês: as contas deste mês e do próximo aparecem em Contas a pagar; fechar e abrir o app de novo não cria contas repetidas.
- Cadastrar uma conta do ano que vence no mês que vem: ela aparece em Contas a pagar, em "Próximos meses", e "Ainda a pagar" deste mês não muda; fechar e abrir o app de novo não cria contas repetidas.
- Depois da 0005: anotar um gasto e conferir que o Resumo continua igual. A faixa "Seus últimos meses" só aparece depois de 45 dias sem anotar (ou de um mês inteiro sem anotação), e uma conta nova nunca a vê.
- Depois da 0006: o Resumo continua igual, e a linha "Renda comprometida" dentro do card "Ainda a pagar" convida a informar a renda de referência (a conta nova não tem referência). Informe uma renda de referência em "Renda comprometida" e confira o percentual; exclua a referência, e o percentual some em vez de virar 0%.
- Depois da 0007: a aba Metas mostra a pergunta "Você consegue guardar algum valor por mês?" (a conta nova não tem metas nem resposta). Crie a reserva para imprevistos, registre um aporte e confira que o Resumo (Recebido, Pago e Diferença) não muda; um resgate maior que o guardado em qualquer dia é recusado.
- Depois da 0009: o Resumo, Movimentos e a Renda comprometida continuam iguais, e conta nova não tem orçamento nem limite (Movimentos › Organizar mostra "Nenhum orçamento definido"). Defina o orçamento de uma categoria em "Orçamento por categoria", anote um gasto nela e confira o "usado" do mês; uma compra no cartão parcelada conta cada parcela no mês dela. Recebido, Pago, Diferença e "Ainda a pagar" não mudam. Em Renda comprometida (com a renda de referência definida), escolha um limite; o app nunca sugere um valor. Tirar o orçamento volta a mostrar a categoria em "Definir orçamento".
- Depois da 0008: conta nova não tem cartão nem lançamento de exemplo; "Cadastrar cartão" pede só o apelido, os 4 últimos dígitos, o fechamento, o vencimento e o limite opcional. Cadastre um cartão, anote uma compra no cartão e confira que Recebido, Pago e Diferença não mudam; a fatura aparece em Contas a pagar como "Fatura <apelido>", e só o pagamento dela (total ou parcial, com o saldo anterior na fatura seguinte) entra em Pago, na data do pagamento. A fatura só aceita o pagamento depois que fecha: enquanto está aberta, o app mostra quando poderá ser paga e o banco recusa com `fatura_aberta`. Desfazer o pagamento volta tudo. Em Anotar gasto, "Escanear nota fiscal" lê a nota; ler a mesma nota de novo mostra "Esta nota já foi anotada".

- Depois da 0014: conta nova não recebe benefício nem empresa de exemplo; em Conta aparece o card "Benefício pela empresa" com "Tenho um convite da empresa", e o card "Painel da empresa" **não** aparece (só para quem administra, e só na web). No projeto de teste, cadastre uma empresa com a sua conta (item 24), abra Conta › Painel da empresa no navegador, convide um segundo e-mail seu, copie o link e abra com a segunda conta: a prévia mostra só o nome da empresa e o plano; aceite, volte ao painel e confira "Ativa". Reenvie um convite (o link antigo deixa de valer), cancele outro e encerre a licença com a confirmação dos 30 dias; a segunda conta continua entrando e vendo os seus registros. O card "Uso do app" mostra só as contagens de licenças (vagas, convites, ativas e encerradas): nada de quem entrou no app nem de quando, e nada do painel mostra valores, categorias, metas, contas, cartões nem a Família de ninguém.

- Depois da 0015: em Conta, o último item é "Excluir minha conta" (sem destaque de alerta). Ele explica o que é apagado e o que fica, oferece "Exportar meus dados antes" e pede para digitar `EXCLUIR`. Teste só com contas de teste, nunca com a sua conta de verdade: crie uma conta nova, anote um gasto, exclua a conta pelo app e confira que o app sai e mostra "Sua conta foi excluída", que entrar de novo com a senha antiga é recusado e que **o mesmo e-mail cria uma conta nova que começa vazia** (sem o gasto, sem Família e sem dados de exemplo). Com uma Família de teste: quem é titular com outra pessoa ativa vê o aviso para passar a titularidade ou remover a pessoa antes (`transferir_antes`); quem é membro exclui a conta, e na Família o que anotou continua com a autoria "Pessoa que saiu". No painel do Supabase, "Delete user" num usuário de teste agora funciona e segue as mesmas regras. Os prazos de guarda e os textos finais passam por advogado antes de publicar nas lojas (D-058).

- Depois da 0016: na Evolução (Pago), um mês já terminado e sem gastos pagos mostra "Sem registros" e o botão "Conferi: não houve pagamentos em {mês}", com a nota "Não muda nenhum valor e você pode desfazer." Toque nele: o ponto vira "R$ 0,00, conferido", entra na média e na mediana como zero ("n de N meses" sobe em um) e o painel passa a dizer "Você conferiu: não houve pagamentos em {mês}." com "Desfazer a conferência"; o total dos meses exibidos não muda. Anote um gasto nesse mês: ele volta a ser um mês com registros e a frase some (a marca fica guardada, ligada); exclua o gasto, e o "conferido" volta sozinho. Compra no cartão não é gasto pago: num mês só com compras no cartão o botão aparece e vem junto "Há compras no cartão em {mês}. Elas entram no Pago quando a fatura é paga."; num mês em que só uma fatura foi paga há um pagamento, e o botão não aparece. Dois aparelhos: o segundo a marcar ou desmarcar com a tela antiga recebe o aviso de que algo mudou em outro aparelho e a tela se atualiza. Em Recebido a marca é outra (a de Pago não vale lá). O mês atual não tem o botão. O mesmo botão aparece em Pago e Recebido de um mês passado sem registros (em Movimentos, com a frase que antes dizia "Mês sem anotação não quer dizer mês sem gastos"), em Seu mês (um mês passado, vazio e conferido mostra "Você conferiu: não houve pagamentos em {mês}.") e em Seus últimos meses, em "Atualizar agora": mês conferido deixa de contar como "com algo sem registro" naquele tipo, e as contas em aberto e os números sem conta seguem como antes. Marcar ou desfazer não muda nenhum total, não cria registro e não conta como anotação (a faixa de Seus últimos meses não aparece nem some por causa disso; só o número de "meses com algo sem registro" pode baixar). Numa Família de teste, quem só vê lê a frase e não tem o botão; titular e membro marcam e desmarcam, inclusive a marca de outra pessoa. Com a conta de teste excluída, o Pessoal leva as marcas, e as da Família ficam com a autoria "Pessoa que saiu". No SQL Editor, `select * from public.month_checks` mostra as marcas (só para conferir; nunca grave direto).

- Depois da 0018: em Conta, o card "Como você conheceu o Clarevo?" aparece com a linha "Opcional. Usamos só para contar, sem identificar ninguém, de onde as pessoas chegam.", "Você ainda não respondeu." e as seis opções (Instagram, Indicação de alguém, Empresa onde trabalho, Busca na internet, Outro e Prefiro não dizer). Toque numa: o card passa a dizer "Sua resposta: ..." e "Resposta guardada."; toque em outra, e a resposta muda (inclusive para "Prefiro não dizer"). No Resumo, a pergunta **não aparece no primeiro dia de uso**: ela entra a partir do dia seguinte, só no Pessoal e no mês de hoje, só quando nem "Seus últimos meses" nem "Primeiros passos" estão na tela, e sai para sempre depois de responder (com a faixa "Resposta guardada. Você pode mudar em Conta."); "Agora não" a esconde por 30 dias, só neste aparelho. A demonstração nunca mostra a pergunta. Responder não muda nenhum valor e não mexe em "Seus últimos meses". Para ver as contagens, item 25.

Os testes de permissão do banco (`npm run test:db`) rodam em Postgres local com uma simulação do esquema de autenticação do Supabase; esses scripts não devem ser aplicados no Supabase. O mesmo vale para o gancho de teste de `supabase/tests/run_api.sh`, que muda o "hoje" de uma requisição só no banco descartável dos testes de API. Depois de criar o projeto, repetir os fluxos pelo app no `clarevo-teste`.

## Verificador do Supabase: o que é esperado

21/10/2026. No painel do Supabase, **Advisors** (o Security Advisor e o Performance Advisor) olha só o desenho do banco e aponta o que *pode* ser risco ou lentidão. Ele não conhece as regras do Clarevo, por isso alguns avisos são esperados. Em 21/10/2026 o painel mostrou 9 erros e 82 avisos de segurança. Rodei o mesmo verificador (o código oficial dele, o splinter) num banco local com todas as migrações e conferi item por item. Não consegui abrir o painel deste ambiente: os nomes dos botões e dos menus abaixo podem variar um pouco (a conferir).

**O que a migração 0017 corrige** (some do painel depois de colar a 0017 e rodar o verificador de novo):

- 1 aviso de segurança, "Function Search Path Mutable": a função `financial_records_guard` agora tem o caminho de busca fixo, como as outras funções do app.
- 10 avisos de desempenho, "Auth RLS Initialization Plan": 10 políticas passaram a pedir a pessoa logada uma vez por consulta, e não a cada linha lida. Quem pode ler ou mudar o quê continua exatamente igual.
- 40 informações de desempenho, "Unindexed foreign keys": as chaves estrangeiras sem índice ganharam um (nome terminado em `_fk_idx`).

**O que continua aparecendo de propósito.** Não é preciso agir em nenhum destes itens. Cada um foi decidido e tem teste em `supabase/tests/99v_verificador.sql`, que falha se alguma regra mudar sem aviso.

| No painel | Quantos | Por que é assim |
|---|---|---|
| Erro "Security Definer View" | 8 visões: `series_items`, `card_items`, `invoice_items`, `card_entry_items`, `receipt_items`, `import_items`, `my_benefit` e `family_member_items` | A visão lê com as permissões de quem a criou, não de quem consulta. É de propósito: ela mostra à pessoa o que a segurança por linha das tabelas esconderia (o primeiro nome de quem está na mesma Família, as contas excluídas de um mês, o próprio benefício sem o resumo do código do convite). Cada uma tem o filtro de permissão escrito na própria consulta, usa `security_barrier` (o filtro roda antes de qualquer outro) e `anon`, quem ainda não entrou, não lê nada. Mudar para as permissões de quem consulta quebraria essas telas. |
| Erro "Exposed Auth Users" | 1 (`family_member_items`) | A mesma visão toca em `auth.users` só para escolher o primeiro nome. Ela nunca devolve e-mail nem o nome inteiro de outra pessoa, e `anon` não a lê. |
| Aviso "Signed-In Users Can Execute SECURITY DEFINER Function" | 81 funções | São as funções de escrita e de apoio do app. Toda escrita passa por uma função que valida a autorização no banco, e quem entrou com sessão precisa poder executá-las; `anon` não executa nenhuma. As funções internas, os gatilhos e as da equipe Clarevo ninguém com sessão executa, por isso não aparecem. |
| Aviso "Multiple Permissive Policies" em `licenses` | 1 (desempenho) | Há duas políticas de leitura na tabela: `licenses_admin` (a empresa lê as licenças do próprio contrato) e `licenses_own_read` (a pessoa lê a própria). Juntá-las mexeria numa regra de Empresas (D-056) e, com a tabela pequena, não ganha velocidade. Fica como está. |
| Informação "Unused Index" | vários | Num banco novo todo índice aparece como "sem uso", inclusive os 40 `_fk_idx` novos: o Postgres só conta uso depois de uso real. Não apague nenhum. Os `_fk_idx` servem quando uma linha de origem é apagada (como na exclusão da conta) e em junções por aquela coluna. Reavaliar só com o app em uso há meses. |
| Aviso "Extension in Public" (`pgcrypto`) | 0 no Supabase | Só aparece no banco local dos testes. No Supabase o `pgcrypto` já fica no esquema `extensions`. Se aparecer no painel, me avise. |
| Aviso de proteção contra senhas vazadas (Auth) | 1, se aparecer | Não é do banco: é configuração do login do projeto, e o banco local não a gera. Depende do plano: a seção "Custos" abaixo lista a proteção no plano Pro (a conferir no painel qual menu a liga e se o plano em uso a oferece). Fica para quando assinar o Pro. Provavelmente é o 82º aviso que o painel mostrou (a conferir). |

**Depois de colar a 0017 e a 0018**, o esperado ao rodar o verificador de novo (**Advisors**, botão para atualizar, a conferir o nome): segurança com 9 erros e 81 avisos (82 enquanto o aviso das senhas vazadas aparecer; a 0018 acrescenta só `set_signup_source` aos avisos das funções do app, de propósito; a tabela nova tem uma única política, `signup_sources_own` (leitura da própria pessoa, com `(select auth.uid())`), que não gera aviso, e nenhuma visão nem índice novo) e desempenho com 1 aviso (`licenses`) e as informações de índices sem uso. Se vier outra coisa, me envie o nome do aviso e o objeto que ele cita. Sem o painel, as consultas 21e e 21f conferem o mesmo por dentro do banco.

**Depois de colar a 0021 (imagem das metas, D-077)**, mais 2 avisos de "Signed-In Users Can Execute SECURITY DEFINER Function" (`set_goal_image` e `goal_photo`), de propósito, como as outras funções do app.

**Depois de colar a 0020 (WhatsApp, D-076)**, o verificador passa a mostrar também: 3 avisos a mais de "Signed-In Users Can Execute SECURITY DEFINER Function" (`my_whatsapp`, `create_whatsapp_code` e `unlink_whatsapp`, as funções do app para o WhatsApp) e a informação "RLS Enabled No Policy" nas 3 tabelas do WhatsApp (`whatsapp_links`, `whatsapp_link_codes` e `whatsapp_messages`). As duas coisas são de propósito: o app não lê nem grava essas tabelas direto, só pelas funções, e as funções do servidor (`whatsapp_note`, `whatsapp_link`, `whatsapp_add_record`, `whatsapp_undo` e `whatsapp_unlink`) só a chave de serviço executa. Testes em `supabase/tests/99x_whatsapp.sql`.

## Custos (consultados em 07/10/2026 no repositório oficial do Supabase)

- **Free (US$ 0):** bom para desenvolvimento. Pausa o projeto após 1 semana sem uso, não tem backup automático e o e-mail embutido envia cerca de 2 mensagens por hora, só para a equipe do projeto. Não serve para pessoas reais.
- **Pro (a partir de US$ 25 por mês por organização):** não pausa, backup diário de 7 dias, 100 mil usuários ativos por mês incluídos e proteção contra senhas vazadas. Cada projeto a mais (por exemplo, `clarevo-teste`) soma cerca de US$ 10 por mês.
- **E-mail próprio (SMTP):** sem custo no Supabase; o custo é do provedor escolhido.
- **Recuperação para um ponto no tempo (PITR):** cerca de US$ 105 por mês a mais; pode esperar haver volume real.
