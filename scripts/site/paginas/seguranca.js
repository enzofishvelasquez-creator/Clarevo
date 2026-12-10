'use strict';
/**
 * Segurança e privacidade: a página de confiança, em linguagem simples, coerente com `docs/legal/politica-de-privacidade.md`
 * (as seções citadas são as da política). O que na política ainda depende da revisão jurídica (`[PROPOSTA]` e `[A DEFINIR]`) não é afirmado
 * aqui: a página manda para a política, que faz o `--final` recusar enquanto sobrar pendência.
 *
 * Desde 19/11/2026 (pedido do Enzo: o bloco do que o Clarevo não faz "não vende", "deixar isso mais oculto"), a parte visível começa pelo
 * que é prático e positivo: o essencial, quem vê os seus dados (os quatro cartões em 2 x 2, com a tela "Quem vê estes dados?" ao lado),
 * como protegemos, como reconhecer um golpe (desde 03/12/2026, D-137, `blocoDeGolpes`) e o que guardamos. No fim, em "Mais detalhes", quatro perguntas recolhidas (`<details>` fechado, como numa lista de
 * perguntas, sem caixa), com o texto inteiro de antes: o que o Clarevo faz e não faz (D-115, que juntou "O que o Clarevo não é" da página
 * inicial e "O que o app não faz" de O app; também serve a quem revisa o app nas lojas), com o aviso de saúde; os dados que o Clarevo não
 * guarda (que espelham as seções 5 e 8 da política, palavra por palavra no parágrafo do ML Kit); este site; e como excluir a conta. Visível
 * no fim, só a linha com os links da política, dos termos e da Ajuda. Cada `<details>` leva o `id` da seção de antes (`nao-faz`,
 * `nao-guardamos`, `este-site`, `excluir`), mas nenhum link do site aponta para eles: a faixa de confiança da capa leva à página.
 *
 * Em "O que guardamos", três cartões espelham a política desde 12/11/2026: investimentos (seções 3.2 e 7), assinatura e pagamento (seção
 * 3.9, sem preço nem período de teste, que o site ainda não comunica) e anotar por mensagem (seção 3.8). Quando a política mudar, mudam juntos.
 */
const { esc } = require('../texto');
const { rel } = require('../util');
const { montarPagina, marcadoresEmHtml, bloco, celular } = require('../modelo');
const { estadoEmVigor, lojasPublicadas } = require('../estado');

const ARQUIVO = 'seguranca.html';
/**
 * O aviso de saúde, revisado no pacote do advogado (`docs/legal/resumo-para-advogado.md`, seção j, "Saúde"): o texto não muda. Desde
 * 19/11/2026 (pedido do Enzo) ele sai do fim da página inicial e de Sobre e fica aqui, dentro da pergunta recolhida "O que o Clarevo faz e
 * não faz", e na nota de ressalvas de Para empresas, depois de "Como funciona".
 */
const AVISO_DE_SAUDE = 'O Clarevo não é atendimento de saúde e não promete resultado financeiro nem efeito sobre saúde mental, sono, produtividade ou tranquilidade. A vida financeira é uma dimensão do bem-estar, entre outras, e o app não tem eficácia clínica comprovada.';

/**
 * Como reconhecer um golpe (D-137, 03/12/2026, revisto no mesmo dia pela revisão independente): o que o Clarevo faz e nunca faz, em palavras
 * simples, e o que fazer se alguém pedir em nome dele. O parágrafo da marca, no rodapé de todas as páginas, tem uma frase com o link para cá
 * (`#golpes`, `rodapeHtml` em `modelo.js`). Cada frase precisa ser verdadeira em qualquer caso, inclusive se o serviço de pagamento mandar
 * avisos de cobrança (com link de pagamento) por e-mail ou SMS: isso é uma configuração da conta de pagamento, não decidida aqui. Onde cada
 * frase foi conferida:
 *   - não há atendimento por telefone: os canais são o e-mail e a Ajuda (Suporte e Sobre, `paginas/outras.js`);
 *   - o app não pede senha de banco nem código de SMS: não se conecta a bancos (D-128) e não usa SMS em lugar nenhum (`apps/app/src`, o
 *     servidor e o núcleo não têm envio nem leitura de SMS); o código que a pessoa manda ao bot do Telegram é o de ligação, gerado no app;
 *   - a senha da conta só é digitada no app (`entrar.tsx`, `criar-conta.tsx`, `nova-senha.tsx`, inclusive na versão web); a trava por
 *     biometria fica no aparelho (D-136);
 *   - os dados do cartão e o CPF só vão na página de pagamento que a tela Assinatura do app abre (`conta/assinatura.tsx`, `docs/39_ASAAS.md`,
 *     item 2: "nome, CPF, e-mail e o cartão"; o app não tem campo de CPF nem de número de cartão para a assinatura) e, com loja publicada, na compra pela loja (D-090); nos
 *     cartões do app vão só o apelido e, se a pessoa quiser, os 4 últimos dígitos (D-037);
 *   - o bot do Telegram só responde: a função do servidor não tem o token do bot e não consegue mandar mensagem por iniciativa própria
 *     (D-080, `docs/35_TELEGRAM.md`);
 *   - a tela Assinatura fica em Conta (o cartão "Assinatura", `ACCESS_TEXT.cardTitle`, e "abra Conta e toque em Assinatura" do núcleo).
 * Por isso nada de "nunca pede Pix" nem "nunca pede o número do cartão": a página de pagamento pede, e um aviso de cobrança pode trazer o link.
 * Sem alarme: o mesmo desenho da lista do essencial, sem cor de alerta. O estado do produto escolhe a frase do cartão, como "Posso cancelar
 * quando quiser?" do início.
 */
function blocoDeGolpes(estado = estadoEmVigor()) {
  const cartoesDoApp = 'Nos cartões que você cadastra para organizar as contas, você nunca digita o número completo: só um apelido e, se quiser, os 4 últimos dígitos.';
  const ondeVaiOCartao = lojasPublicadas(estado).length
    ? 'Os dados do cartão e o CPF só são digitados na página de pagamento que abre a partir da tela Assinatura do app ou na compra pela loja de aplicativos do celular.'
    : 'Os dados do cartão e o CPF só são digitados na página de pagamento que abre a partir da tela Assinatura do app.';
  return `<h2 id="golpes">Como reconhecer um golpe</h2>
<p class="lead-bloco">Alguém pode usar o nome do Clarevo para pedir dados ou dinheiro. Para você reconhecer, veja o que o Clarevo faz e o que ele nunca faz.</p>
<ul class="nao-e">
<li>O Clarevo nunca liga para você.</li>
<li>Nunca pede a senha do seu banco nem um código recebido por SMS.</li>
<li>A senha da sua conta do Clarevo só é digitada no app. Ninguém do Clarevo pede essa senha por mensagem, ligação ou e-mail.</li>
<li>${ondeVaiOCartao} ${cartoesDoApp}</li>
<li>O bot do Clarevo no Telegram só responde às mensagens que você manda e nunca começa uma conversa.</li>
<li>Recebeu uma cobrança em nome do Clarevo e ficou com dúvida? Não pague pelo link da mensagem: entre no app, em Conta e depois em Assinatura, e confira a sua assinatura.</li>
</ul>
<p>Se alguém pedir senha ou código em nome do Clarevo, não responda e escreva para o suporte: [E-MAIL DE SUPORTE].</p>`;
}

/** Uma pergunta recolhida do fim da página: `<details>` fechado, com o `id` da seção que ela substituiu. */
const duvida = (id, resumo, corpo) => `<details class="duvida" id="${id}">
<summary>${resumo}</summary>
<div class="duvida-corpo">
${corpo}
</div>
</details>`;

function paginaSeguranca({ valores, img, estado = estadoEmVigor() }) {
  const u = (d) => rel(ARQUIVO, d);
  // QA de 04/12/2026 (D-136): sem loja com endereço, toda assinatura é na web, e o cartão diz o que a Política (seção 3.9) diz: o período e a
  // forma de pagamento (cartão ou Pix), não "por onde foi assinado"; os dados de pagamento ficam só com o serviço de pagamento. Com loja,
  // como antes.
  const comLoja = lojasPublicadas(estado).length > 0;
  const situacaoDoAcesso = comLoja ? 'até quando ele vale, por onde foi assinado' : 'o período (mensal ou anual), até quando ele vale, a forma de pagamento (cartão ou Pix)';
  const ondeFicamOsDadosDePagamento = comLoja
    ? 'esses dados ficam com a loja ou com o serviço de pagamento, pelas regras de cada um.'
    : 'esses dados ficam com o serviço de pagamento, pelas regras dele.';
  const capa = `<h1>Segurança e privacidade</h1>
<p class="lead">Quem vê os seus dados, como protegemos e o que guardamos, em linguagem simples. O texto completo e com valor de regra é a <a href="${u('privacidade.html')}">Política de privacidade</a>.</p>`;

  const brutas = [
    bloco(
      `<h2 id="essencial">O essencial</h2>
<ul class="nao-e">
<li>Você decide o que entra: guardamos só o que você, ou as pessoas da sua Família, anotam, mandam por mensagem ou escolhem importar.</li>
<li>Não guardamos número completo de cartão, código de segurança, validade, CPF de nota fiscal nem imagens de notas ou comprovantes.</li>
<li>Se a sua empresa oferecer o Clarevo como benefício, ela nunca vê as suas finanças, nem somadas às de outras pessoas.</li>
<li>Sem anúncios, sem venda de dados e sem rastreamento para publicidade.</li>
<li>Você leva os seus gastos e recebimentos para uma planilha ou um resumo em PDF quando quiser, e pode excluir a sua conta dentro do app.</li>
</ul>`,
      { rotulo: 'essencial' },
    ),
    bloco(
      `<h2 id="quem-ve">Quem vê os seus dados</h2>
<div class="com-celular">
<div class="grade grade-2x2">
<article class="cartao">
<h3>Você</h3>
<p>Entre as pessoas que usam o app, só você vê, anota, edita e exclui o que está no seu Pessoal. A tela "Quem vê estes dados?" mostra quem tem acesso em cada espaço (Pessoal ou Família).</p>
</article>
<article class="cartao">
<h3>As pessoas da sua Família</h3>
<p>Na Família, cada pessoa vê o que o papel permite, e vê o primeiro nome de quem anotou, nunca o e-mail nem o nome inteiro. Entrar numa Família não mostra nem copia o seu Pessoal.</p>
</article>
<article class="cartao">
<h3>A sua empresa</h3>
<p>Se ela oferecer o benefício, vê só os e-mails que convidou, a situação de cada licença, as datas e as contagens. Nunca vê valores, categorias, metas, investimentos, contas, cartões, a Família de ninguém, nem números somados, e também não vê quando você abre o app nem o que você anota. <a href="${u('empresas/index.html')}">Veja Para empresas</a>.</p>
</article>
<article class="cartao">
<h3>A equipe do Clarevo</h3>
<p>O Clarevo não consulta o conteúdo financeiro de ninguém no dia a dia. Tecnicamente, pessoas da equipe com acesso ao banco de dados conseguem chegar aos dados guardados. As regras sobre isso estão na seção "Quem vê os seus dados" da <a href="${u('privacidade.html')}">Política de privacidade</a>.</p>
</article>
</div>
${celular(img['quem-ve'], ARQUIVO)}
</div>
<p class="nota">O Clarevo não vende dados e não compartilha dados para publicidade.</p>`,
      { variante: 'alt', rotulo: 'quem-ve' },
    ),
    bloco(
      `<h2 id="protecao">Como protegemos</h2>
<ul>
<li>Quem pode ver ou gravar cada dado é decidido no banco de dados, a cada leitura e a cada gravação, e não só escondido na tela.</li>
<li>Os registros só são gravados por funções do banco que conferem permissão, autoria e repetição de pedidos.</li>
<li>A senha precisa ter pelo menos 8 caracteres, com letras e números, o e-mail precisa ser confirmado e você pode encerrar a sessão em todos os aparelhos.</li>
<li>Toda a comunicação com o servidor usa conexão protegida (HTTPS).</li>
<li>Você pode pedir biometria para abrir o app e ocultar valores na tela. Esses dois recursos protegem a tela do aparelho; quem pode ver os dados é decidido pelo servidor.</li>
<li>Códigos de convite e chaves de nota são guardados só como resumo matemático.</li>
</ul>
<p class="nota">Nenhum sistema é totalmente seguro. Se houver um incidente de segurança que possa trazer risco ou dano relevante, comunicaremos a Autoridade Nacional de Proteção de Dados e as pessoas afetadas, dizendo o que aconteceu, quais dados foram atingidos e o que você pode fazer.</p>`,
      { rotulo: 'protecao' },
    ),
    // D-137 (03/12/2026, do estudo com Nubank, PicPay, Seox e Pierre): como reconhecer um golpe em nome do Clarevo, com o link de todo rodapé.
    bloco(blocoDeGolpes(estado), { variante: 'alt', rotulo: 'golpes' }),
    bloco(
      `<h2 id="guardamos">O que guardamos</h2>
<p class="lead-bloco">Tudo o que está na lista é digitado, importado ou confirmado por você ou pelas pessoas da sua Família. O Clarevo não busca esses dados em bancos.</p>
<div class="grade">
<article class="cartao">
<h3>Cadastro e login</h3>
<p>E-mail (que precisa ser confirmado), senha (tratada pelo serviço de autenticação), nome de apresentação, fuso horário e idioma.</p>
</article>
<article class="cartao">
<h3>O que você anota</h3>
<p>Gastos, recebimentos, contas a pagar, gastos fixos, parcelamentos, contas do ano, metas, cartões e o resto do que você registra. Em cartões, só o apelido e, se você quiser, os 4 últimos dígitos.</p>
</article>
<article class="cartao">
<h3>Resumos matemáticos</h3>
<p>Da chave da nota fiscal e de cada linha de extrato ou fatura importada, guardamos só um resumo (SHA-256), que serve para avisar quando a mesma nota ou linha aparece de novo. Do código de um convite também.</p>
</article>
<article class="cartao">
<h3>Família e benefício</h3>
<p>O nome da Família, o seu papel e o que cada pessoa anota nela. No benefício pela empresa, o e-mail que a empresa informou no convite, a situação da licença e as datas.</p>
</article>
<article class="cartao">
<h3>Investimentos, só no seu Pessoal</h3>
<p>Dos investimentos que você registra, o nome que você escolhe, o tipo e, se você preencher, o tipo exato, uma descrição livre, o nome da instituição, como rende, a taxa e a condição dela, a data em que a taxa muda e a taxa de depois, como em "120% do CDI até 31/03/2027, depois 100%", o vencimento e quando pode resgatar; os aportes, os resgates, os rendimentos recebidos com o tipo de cada um e os valores do extrato. Eles ficam só no seu Pessoal: ninguém da Família vê, nem a empresa que oferece o benefício.</p>
</article>
<article class="cartao">
<h3>Assinatura e pagamento</h3>
<p>A situação do seu acesso: o plano, ${situacaoDoAcesso} e um resumo matemático que identifica a assinatura. Nunca guardamos número de cartão, código de segurança, validade, dados do Pix, CPF nem endereço de cobrança: ${ondeFicamOsDadosDePagamento}</p>
</article>
<article class="cartao">
<h3>Anotar por mensagem (opcional)</h3>
<p>Quem liga a conta do Telegram ao Clarevo pode anotar por mensagem escrita. O que vira registro é guardado como qualquer anotação. Da conta do Telegram, fica só um resumo do identificador, feito com uma chave secreta. De cada mensagem tratada, por 30 dias, ficam um resumo do identificador dela, o resultado e o registro criado, para não anotar duas vezes a mesma mensagem e para você poder desfazer. Não guardamos o texto das mensagens, o seu nome nem o seu usuário. Ao desligar, o vínculo é apagado na hora.</p>
</article>
<article class="cartao">
<h3>Dados técnicos</h3>
<p>O rastro técnico das operações, para evitar gravar duas vezes a mesma operação e para investigar problemas de segurança. Quando você exclui a conta, o rastro técnico dela é apagado junto. Como manda o Marco Civil da Internet, quando você abre o app, no máximo uma vez por hora em cada endereço IP, registramos o identificador da conta, o endereço IP e a data e a hora, só para cumprir a lei e atender ordem judicial; esse registro fica guardado por 6 meses, mesmo se você excluir a conta antes, e depois é apagado, salvo se uma autoridade pedir que ele seja guardado por mais tempo.</p>
</article>
</div>`,
      { rotulo: 'guardamos' },
    ),
    bloco(
      `<h2 id="detalhes">Mais detalhes</h2>
<div class="duvidas">
${duvida('nao-faz', 'O que o Clarevo faz e não faz', `<ul>
<li>Não se conecta ao seu banco e não pede senha bancária: tudo o que aparece no app foi anotado ou importado por você ou pelas pessoas da sua Família.</li>
<li>Não é banco e não guarda o seu dinheiro.</li>
<li>Não movimenta dinheiro: não faz pagamentos nem transferências.</li>
<li>Não oferece crédito e não recomenda produtos financeiros.</li>
<li>Não é atendimento de saúde e não substitui o acompanhamento de profissionais.</li>
</ul>
<p>O Clarevo é uma ferramenta de organização e de educação financeira. Ele não promete resultado financeiro nem de saúde, e as simulações são exemplos feitos com os números que você digita. Os dados de cartão e de notas que nunca ficam guardados estão em "Dados que o Clarevo não guarda", logo abaixo, e a resposta completa está na <a href="${u('ajuda/comecar.html')}#tema-o-que-a-clarevo-nao-faz">Ajuda</a>.</p>
<p>${esc(AVISO_DE_SAUDE)}</p>`)}
${duvida('nao-guardamos', 'Dados que o Clarevo não guarda', `<h3>Nunca fica guardado</h3>
<ul>
<li>número completo de cartão, código de segurança (CVV) e validade;</li>
<li>senha ou qualquer dado de acesso a banco;</li>
<li>CPF da nota fiscal: ele é descartado na leitura, e da chave da nota fica só o resumo;</li>
<li>dados do comprovante de Pix ou de pagamento, como CPF, CNPJ, chave Pix, banco, agência, conta, identificador da transação, código de autenticação e número de cartão;</li>
<li>o saldo de cada conta.</li>
</ul>
<h3>Não chega ao Clarevo</h3>
<ul>
<li>fotos e imagens da câmera: ela só lê o código da nota;</li>
<li>os arquivos que você escolhe ler: PDF de nota, PDF de comprovante, extrato e fatura;</li>
<li>o código de um boleto: se você colar um, o app avisa e não o guarda;</li>
<li>biometria, localização, contatos, fotos da galeria, microfone e identificador de publicidade.</li>
</ul>
<p>A leitura de nota, de comprovante e de extrato acontece no seu aparelho: o Clarevo não tem servidor que receba esses arquivos. O app só preenche o formulário, e nada é gravado sem você tocar em "Salvar".</p>
<p>No Android, a leitura do QR Code usa um componente do Google (ML Kit) incluído no app. A imagem é lida no aparelho, mas o componente pode enviar ao Google dados técnicos de uso e do aparelho. Os detalhes estão nas seções 5 e 8 da <a href="${u('privacidade.html')}">Política de privacidade</a>.</p>`)}
${duvida('este-site', 'Sobre este site', `<p>O site não usa cookies próprios, não tem análise de acesso, não tem anúncios e não carrega fontes, imagens, scripts nem estilos de outros endereços. Os links para fontes oficiais em Aprender são só links de texto. A busca da Ajuda roda no seu navegador e não envia o que você digita. O site guarda no navegador só o tema que você escolher no rodapé (claro ou escuro), se escolher um: essa escolha nunca sai do seu aparelho e serve só para mostrar o tema escolhido. Como em qualquer site, a hospedagem recebe o endereço da página que você abre e o seu IP. Os detalhes estão na <a href="${u('privacidade.html')}">Política de privacidade</a>.</p>`)}
${duvida('excluir', 'Como excluir a conta', `<p>No app, abra Conta e, no último item, toque em "Excluir minha conta". Você digita EXCLUIR e o seu Pessoal é apagado de verdade, na hora. O que você anotou numa Família de outras pessoas continua como histórico da casa, com a autoria "Pessoa que saiu", sem o seu nome e sem e-mail. Se você tem uma licença de empresa, ela termina na hora. Quem não consegue entrar no app pede pela página <a href="${u('excluir-conta.html')}">Excluir conta</a>.</p>`)}
</div>
<p>Leia também a <a href="${u('privacidade.html')}">Política de privacidade</a>, os <a href="${u('termos.html')}">Termos de uso</a> e as respostas da <a href="${u('ajuda/privacidade.html')}">Ajuda sobre privacidade e segurança</a>. Dúvidas sobre os seus dados: [E-MAIL DE PRIVACIDADE].</p>`,
      { variante: 'alt', rotulo: 'detalhes' },
    ),
  ];
  return montarPagina({
    arquivo: ARQUIVO,
    titulo: 'Segurança e privacidade',
    descricao: 'Quem vê os seus dados no Clarevo, como protegemos, o que guardamos e o que não guardamos e como excluir a conta, em linguagem simples.',
    capa,
    corpo: brutas.map((b) => marcadoresEmHtml(b, valores)).join('\n'),
    fonte: brutas.join('\n') + capa,
    valores,
    classeCapa: 'capa-simples',
  });
}

module.exports = { paginaSeguranca, AVISO_DE_SAUDE, duvida, blocoDeGolpes };
