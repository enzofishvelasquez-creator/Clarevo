-- Clarevo · migração 0057 · A Versão 2 dos termos e da política passa a valer para quem já tem conta (A10, D-138, decisão D6).
-- Aplicar SÓ no dia da vigência (LEGAL_V2_EFFECTIVE_ON em packages/core/src/aceite.ts, o mesmo dia de [DATA DE VIGÊNCIA] no site), pelo
-- menos 30 dias depois do aviso, e depois da 0055. No dia do lançamento, a data entra aqui no lugar de `null`, como `date 'AAAA-MM-DD'`
-- (o teste aceite.test confere que é a mesma da constante).
--
-- É segura em qualquer ordem: sem a 0055, falha (a função não existe) e nada muda; antes da data (no dia de Brasília) ou sem a data, a
-- resposta diz 'antes_da_data' ou 'data_nao_marcada' e nada muda; depois de aplicada, de novo, diz 'ja_vigente'. Só no dia da vigência ou
-- depois a resposta é 'vigente', com versao_vigente 2: o app passa a pedir o aceite da Versão 2 a quem tem a 1 (docs/05, passo 12ax).

select public.clarevo_staff_set_legal_version(2, null);
