// @ts-nocheck
// GERADO por scripts/gerar-funcoes.js a partir de packages/core/src/telegram. Não editar à mão: mude o núcleo e rode `npm run telegram`.
// Clarevo · função do servidor "telegram" (Edge Function do Supabase, D-080): recebe as mensagens do bot do Clarevo no Telegram,
// confere o segredo do endereço, lê o texto (as mesmas regras do WhatsApp, sem IA), chama as funções telegram_* do banco com a chave de
// serviço e RESPONDE só a quem escreveu, em texto simples, no corpo da resposta à entrega. Não tem o token do bot: nunca inicia
// conversa. Segredos no painel do Supabase (Edge Functions, Secrets): TELEGRAM_WEBHOOK_SECRET e TELEGRAM_ID_KEY.
// SUPABASE_URL e a chave de serviço (SUPABASE_SECRET_KEYS ou, sem ela, SUPABASE_SERVICE_ROLE_KEY) o próprio Supabase fornece.
// Publicar com "Verify JWT" desligado (o Telegram não manda login; manda o segredo no cabeçalho).

const __mods = [
  // packages/core/src/telegram/servidor.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TELEGRAM_ID_KEY_MIN = exports.TELEGRAM_SECRET_PATTERN = exports.TELEGRAM_MAX_BODY_BYTES = void 0;
    exports.telegramSenderHash = telegramSenderHash;
    exports.telegramInbound = telegramInbound;
    exports.telegramCommandText = telegramCommandText;
    exports.handleTelegramMessage = handleTelegramMessage;
    exports.telegramConfigFrom = telegramConfigFrom;
    exports.telegramReplyBody = telegramReplyBody;
    exports.createTelegramHandler = createTelegramHandler;
    const sha256_1 = __req(1);
    const respostas_1 = __req(2);
    const servidor_1 = __req(8);
    exports.TELEGRAM_MAX_BODY_BYTES = 64 * 1024;
    exports.TELEGRAM_SECRET_PATTERN = /^[A-Za-z0-9_-]{32,256}$/;
    exports.TELEGRAM_ID_KEY_MIN = 32;
    function telegramSenderHash(userId, idKey) {
        return (0, servidor_1.hmacSha256Hex)((0, sha256_1.utf8Bytes)(idKey), (0, sha256_1.utf8Bytes)(`telegram:${userId}`));
    }
    const MEDIA_KEYS = [
        'photo', 'voice', 'audio', 'video', 'video_note', 'sticker', 'document', 'animation', 'contact', 'location', 'venue', 'poll', 'dice', 'story',
    ];
    const isId = (v) => typeof v === 'number' && Number.isSafeInteger(v);
    function telegramInbound(payload) {
        const msg = (0, servidor_1.obj)((0, servidor_1.obj)(payload)?.message);
        if (!msg)
            return null;
        const chat = (0, servidor_1.obj)(msg.chat);
        const from = (0, servidor_1.obj)(msg.from);
        if (!chat || !from || chat.type !== 'private' || from.is_bot === true)
            return null;
        const chatId = chat.id;
        const fromId = from.id;
        const messageId = msg.message_id;
        const date = msg.date;
        if (!isId(chatId) || !isId(fromId) || chatId !== fromId || !isId(messageId) || messageId <= 0 || !isId(date) || date <= 0)
            return null;
        const base = { chatId, messageId, fromId, timestamp: date };
        if (typeof msg.text === 'string')
            return { ...base, kind: 'texto', text: msg.text };
        if (MEDIA_KEYS.some((k) => k in msg))
            return { ...base, kind: 'midia', text: null };
        return null;
    }
    function telegramCommandText(text) {
        const m = /^\/([A-Za-z_]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(text.trim());
        if (!m)
            return text;
        const arg = (m[2] ?? '').trim();
        switch (m[1].toLowerCase()) {
            case 'start':
                return arg === '' ? 'ajuda' : `ativar ${arg}`;
            case 'desfazer':
                return 'desfazer';
            case 'desligar':
            case 'parar':
            case 'stop':
                return 'desligar';
            default:
                return 'ajuda';
        }
    }
    async function handleTelegramMessage(msg, rpc, idKey) {
        const base = { p_message_id: (0, servidor_1.chatMessageKey)('telegram', `${msg.chatId}:${msg.messageId}`, idKey), p_sender_hash: telegramSenderHash(msg.fromId, idKey) };
        return (0, servidor_1.answerChatMessage)({ channel: 'telegram', kind: msg.kind, text: msg.text === null ? null : telegramCommandText(msg.text), timestamp: msg.timestamp }, (op, args) => rpc(`telegram_${op}`, { ...base, ...args }));
    }
    function telegramConfigFrom(env) {
        const v = (name) => (env(name) ?? '').trim();
        const webhookSecret = v('TELEGRAM_WEBHOOK_SECRET');
        const idKey = v('TELEGRAM_ID_KEY');
        const supabaseUrl = v('SUPABASE_URL').replace(/\/+$/, '');
        const serviceKey = (0, servidor_1.serviceKeyFrom)(v);
        if (!exports.TELEGRAM_SECRET_PATTERN.test(webhookSecret) || idKey.length < exports.TELEGRAM_ID_KEY_MIN || supabaseUrl === '' || serviceKey === '')
            return null;
        return { webhookSecret, idKey, supabaseUrl, serviceKey };
    }
    const plain = (status, body) => ({ status, body, contentType: 'text/plain; charset=utf-8' });
    function telegramReplyBody(msg, text) {
        return JSON.stringify({
            method: 'sendMessage',
            chat_id: msg.chatId,
            text,
            reply_parameters: { message_id: msg.messageId, allow_sending_without_reply: true },
            link_preview_options: { is_disabled: true },
        });
    }
    function createTelegramHandler(deps) {
        const log = deps.log ?? (() => { });
        return async (req) => {
            const config = deps.config;
            if (!config) {
                log('configuração incompleta: faltam segredos da função');
                return plain(503, 'indisponível');
            }
            if (req.method !== 'POST')
                return plain(405, 'método não aceito');
            if (!(0, servidor_1.sameText)(req.header('x-telegram-bot-api-secret-token') ?? '', config.webhookSecret))
                return plain(401, 'recusado');
            if (Number(req.header('content-length') ?? 0) > exports.TELEGRAM_MAX_BODY_BYTES)
                return plain(413, 'grande demais');
            const text = await req.body();
            if ((0, sha256_1.utf8Bytes)(text).length > exports.TELEGRAM_MAX_BODY_BYTES)
                return plain(413, 'grande demais');
            let payload;
            try {
                payload = JSON.parse(text);
            }
            catch {
                return plain(400, 'corpo inválido');
            }
            const msg = telegramInbound(payload);
            if (!msg)
                return plain(200, 'ok');
            let reply;
            try {
                reply = await handleTelegramMessage(msg, (0, servidor_1.supabaseChatRpc)(config, deps.fetch), config.idKey);
            }
            catch (e) {
                log(`falha ao tratar uma mensagem: ${e instanceof Error ? e.message : 'erro'}`);
                if (!(e instanceof servidor_1.WhatsAppFinalError))
                    return plain(500, 'tente de novo');
                reply = respostas_1.TELEGRAM_REPLY.erro;
            }
            if (reply === null)
                return plain(200, 'ok');
            return { status: 200, body: telegramReplyBody(msg, reply), contentType: 'application/json' };
        };
    }
  },
  // packages/core/src/sha256.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.utf8Bytes = utf8Bytes;
    exports.sha256HexOfBytes = sha256HexOfBytes;
    exports.sha256Hex = sha256Hex;
    const K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be,
        0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa,
        0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85,
        0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
        0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
        0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    function utf8Bytes(text) {
        const bytes = [];
        for (let i = 0; i < text.length; i++) {
            let code = text.charCodeAt(i);
            if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
                const low = text.charCodeAt(i + 1);
                if (low >= 0xdc00 && low <= 0xdfff) {
                    code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
                    i++;
                }
            }
            if (code >= 0xd800 && code <= 0xdfff)
                code = 0xfffd;
            if (code < 0x80)
                bytes.push(code);
            else if (code < 0x800)
                bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
            else if (code < 0x10000)
                bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
            else
                bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        }
        return bytes;
    }
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    function sha256HexOfBytes(input) {
        const bytes = input.slice();
        const bitLength = bytes.length * 8;
        bytes.push(0x80);
        while (bytes.length % 64 !== 56)
            bytes.push(0);
        const high = Math.floor(bitLength / 0x100000000);
        const low = bitLength >>> 0;
        for (const word of [high, low])
            bytes.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
        const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
        const w = new Array(64).fill(0);
        for (let offset = 0; offset < bytes.length; offset += 64) {
            for (let i = 0; i < 16; i++) {
                const j = offset + i * 4;
                w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
            }
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
                const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let [a, b, c, d, e, f, g, hh] = h;
            for (let i = 0; i < 64; i++) {
                const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
                const ch = (e & f) ^ (~e & g);
                const t1 = (hh + s1 + ch + K[i] + w[i]) >>> 0;
                const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const t2 = (s0 + maj) >>> 0;
                hh = g;
                g = f;
                f = e;
                e = (d + t1) >>> 0;
                d = c;
                c = b;
                b = a;
                a = (t1 + t2) >>> 0;
            }
            h[0] = (h[0] + a) >>> 0;
            h[1] = (h[1] + b) >>> 0;
            h[2] = (h[2] + c) >>> 0;
            h[3] = (h[3] + d) >>> 0;
            h[4] = (h[4] + e) >>> 0;
            h[5] = (h[5] + f) >>> 0;
            h[6] = (h[6] + g) >>> 0;
            h[7] = (h[7] + hh) >>> 0;
        }
        return h.map((x) => x.toString(16).padStart(8, '0')).join('');
    }
    function sha256Hex(text) {
        return sha256HexOfBytes(utf8Bytes(text));
    }
  },
  // packages/core/src/whatsapp/respostas.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TELEGRAM_REPLY = exports.WHATSAPP_REPLY = exports.WHATSAPP_CODE_MINUTES = void 0;
    exports.chatReply = chatReply;
    exports.whatsappParseReply = whatsappParseReply;
    exports.whatsappOutcomeReply = whatsappOutcomeReply;
    const dates_1 = __req(3);
    const legal_1 = __req(4);
    const money_1 = __req(5);
    const records_1 = __req(6);
    const canais_1 = __req(7);
    exports.WHATSAPP_CODE_MINUTES = 15;
    function withoutCardWord(nickname) {
        const rest = nickname.replace(/^\s*cart[aã]o\s+/i, '');
        return rest === '' ? nickname : rest;
    }
    function cardLabel(nickname) {
        return /^\s*cart[aã]o(\s|$)/i.test(nickname) ? nickname.trim() : `cartão ${nickname}`;
    }
    function spaceLabel(space) {
        return space.kind === 'pessoal' ? 'espaço Pessoal' : `espaço ${space.name}`;
    }
    function dayLabel(date, today) {
        const shown = (0, dates_1.formatListDate)(date, today);
        if (date === today)
            return `hoje, ${shown}`;
        if (date === (0, dates_1.addDays)(today, -1))
            return `ontem, ${shown}`;
        return shown;
    }
    function invoiceLabel(invoiceMonth, today) {
        const month = invoiceMonth.slice(0, 7);
        return month.slice(0, 4) === today.slice(0, 4) ? (0, dates_1.formatMonthName)(month) : (0, dates_1.formatMonthYearBR)(month);
    }
    function purchaseLines(p, today) {
        return [
            `Compra no ${cardLabel(p.card_nickname)}: ${p.description}, ${(0, money_1.formatBRL)(p.amount_cents)}`,
            `Categoria: ${p.category ?? records_1.NO_CATEGORY_LABEL}`,
            `Data da compra: ${dayLabel(p.purchased_on, today)}`,
            `Fatura de ${invoiceLabel(p.invoice_month, today)}`,
        ].join('\n');
    }
    function listNames(names) {
        if (names.length <= 1)
            return names[0] ?? '';
        return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
    }
    function recordLines(r, today, business = false) {
        const what = business ? (r.kind === 'despesa' ? 'Saída' : 'Entrada') : r.kind === 'despesa' ? 'Gasto' : 'Recebimento';
        const account = r.kind === 'despesa' ? 'Saiu de' : 'Entrou em';
        return [
            `${what}: ${r.description}, ${(0, money_1.formatBRL)(r.amount_cents)}`,
            `Categoria: ${r.category ?? records_1.NO_CATEGORY_LABEL}`,
            `Data: ${dayLabel(r.occurred_on, today)}`,
            `${account}: ${r.account_name}`,
        ].join('\n');
    }
    const EXAMPLES = [
        'Para anotar um gasto, escreva o que foi e o valor:',
        'mercado 52,30',
        '',
        'Para um recebimento:',
        'recebi 1500 salário',
        '',
        'A data é hoje, se você não disser outra: "farmácia 38 ontem" ou "luz 180 12/10".',
        '',
        'Para uma compra no cartão de crédito, acrescente a palavra cartão no fim:',
        'farmácia 41 cartão',
        'Com mais de um cartão, o nome dele depois: "farmácia 41 cartão azul".',
    ].join('\n');
    const BUSINESS_EXAMPLES = [
        'Para anotar no seu negócio, comece com a palavra negócio:',
        'negócio material 120',
        'negócio recebi 300 conserto',
    ].join('\n');
    const examplesFor = (business) => (business ? `${EXAMPLES}\n\n${BUSINESS_EXAMPLES}` : EXAMPLES);
    const CHANNEL_WORDS = {
        whatsapp: { name: 'WhatsApp', who: 'este número', whoLinked: 'este WhatsApp', inAccount: canais_1.WHATSAPP_IN_ACCOUNT },
        telegram: { name: 'Telegram', who: 'este Telegram', whoLinked: 'este Telegram', inAccount: canais_1.TELEGRAM_IN_ACCOUNT },
    };
    function whereTo(channel) {
        const w = CHANNEL_WORDS[channel];
        if (w.inAccount) {
            return {
                link: `No app do Clarevo, abra Conta, toque em ${w.name} e siga os passos.`,
                newCode: `No app, abra Conta, toque em ${w.name} e gere outro.`,
                relink: `No app, abra Conta, toque em ${w.name} e ligue de novo, escolhendo o espaço.`,
            };
        }
        const page = `app.clarevo.app.br/conta/${channel}`;
        return {
            link: `Abra ${page} e siga os passos.`,
            newCode: `Gere outro em ${page}.`,
            relink: `Ligue de novo em ${page}, escolhendo o espaço.`,
        };
    }
    const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    function chatReplies(channel) {
        const w = CHANNEL_WORDS[channel];
        const where = whereTo(channel);
        const words = `DESFAZER apaga a última anotação feita por aqui, AJUDA mostra os exemplos e DESLIGAR desliga ${w.who} do Clarevo.`;
        const howToLink = where.link;
        const help = (business) => `Oi! Por aqui você anota gastos e recebimentos no Clarevo.\n\n${examplesFor(business)}\n\n${words}\n\nSe ${w.who} ainda não está ligado: ${howToLink}`;
        return {
            words,
            ajuda: help(false),
            ajuda_negocio: help(true),
            midia: 'Por enquanto, o Clarevo entende só mensagens escritas. Dica: o microfone do teclado do celular transforma a sua fala em texto antes de enviar.',
            nao_ligado: `${upperFirst(w.who)} ainda não está ligado a uma conta do Clarevo. ${howToLink}`,
            codigo_invalido: `Este código não vale mais ou não existe. ${where.newCode} Cada código vale por ${exports.WHATSAPP_CODE_MINUTES} minutos.`,
            ja_ligado: `${upperFirst(w.who)} já está ligado a outra conta do Clarevo. Se for seu, mande DESLIGAR e depois mande o código de novo.`,
            sem_assinatura: 'A sua conta do Clarevo está só para ver e exportar: o teste grátis acabou ou a assinatura não está ativa. Para voltar a anotar, abra Conta no app e toque em Assinatura.',
            muitas_tentativas: 'Muitas tentativas com códigos que não valem. Espere uma hora e gere um código novo no app.',
            muitas_mensagens: 'Muitas mensagens em pouco tempo. Espere alguns minutos e mande de novo.',
            nada_para_desfazer: 'Não há anotação recente feita por aqui para desfazer. Para mudar algo mais antigo, use o app.',
            pagamento_de_fatura: 'A última anotação feita por aqui virou o pagamento de uma fatura no app e não sai por aqui. No app, abra o gasto e toque em Desligar da fatura; depois, se quiser, exclua o gasto.',
            desligado: `Pronto, ${w.whoLinked} foi desligado do Clarevo e nada mais será anotado por aqui. Para ligar de novo, use o app.`,
            sem_negocio: 'Nada foi anotado. Para anotar no negócio por aqui, crie antes o espaço Negócio no app: abra Conta e toque em Criar o espaço Negócio. Sem a palavra negócio no começo, a mensagem anota como sempre.',
            data_futura: 'A data fica no futuro. Para uma conta que ainda vai vencer, use Contas a pagar no app.',
            valor_invalido: 'O valor precisa ser maior que zero. Por exemplo: mercado 52,30',
            valor_acima_do_limite: `O valor passa do limite de ${(0, money_1.formatBRL)(money_1.MAX_RECORD_CENTS)} por registro.`,
            descricao_invalida: 'A descrição ficou longa demais. Escreva em poucas palavras o que foi e o valor, por exemplo: mercado 52,30',
            erro: `Não foi possível anotar agora. Tente de novo em alguns minutos. Se continuar, escreva para ${legal_1.SUPPORT_EMAIL}.`,
            ligado: (space, name, business = false) => `Pronto, ${w.whoLinked} está ligado ${name ? `à conta de ${name} no ` : 'ao '}Clarevo, no ${spaceLabel(space)}.\n\n${examplesFor(business)}\n\n${words}`,
            sem_permissao: (space) => space.kind === 'negocio' ? `Você não anota mais no ${spaceLabel(space)}.` : `Você não anota mais no ${spaceLabel(space)}. ${where.relink}`,
        };
    }
    const REPLIES = { whatsapp: chatReplies('whatsapp'), telegram: chatReplies('telegram') };
    function fixedReplies(channel) {
        const { words: _w, ligado: _l, sem_permissao: _s, ...fixed } = REPLIES[channel];
        return fixed;
    }
    exports.WHATSAPP_REPLY = fixedReplies('whatsapp');
    exports.TELEGRAM_REPLY = fixedReplies('telegram');
    function chatReply(channel) {
        return channel === 'telegram' ? exports.TELEGRAM_REPLY : exports.WHATSAPP_REPLY;
    }
    function parseReplies(r) {
        return {
            sem_valor: 'Não encontrei o valor. Escreva o que foi e o valor, por exemplo: mercado 52,30',
            valor_ambiguo: 'Encontrei mais de um valor. Mande uma anotação por mensagem, por exemplo: mercado 52,30',
            valor_invalido: r.valor_invalido,
            valor_acima_do_limite: r.valor_acima_do_limite,
            sem_descricao: 'Faltou dizer o que foi. Por exemplo: mercado 52,30',
            data_invalida: 'Não entendi a data. Use hoje, ontem, anteontem ou dia/mês, por exemplo: mercado 52,30 ontem',
            data_futura: r.data_futura,
            codigo_invalido: r.codigo_invalido,
        };
    }
    const PARSE_REPLY = {
        whatsapp: parseReplies(exports.WHATSAPP_REPLY),
        telegram: parseReplies(exports.TELEGRAM_REPLY),
    };
    function whatsappParseReply(reason, channel = 'whatsapp') {
        return PARSE_REPLY[channel][reason];
    }
    function whatsappOutcomeReply(outcome, messageDay, channel = 'whatsapp') {
        const today = outcome.today ?? messageDay;
        const r = REPLIES[channel];
        switch (outcome.result) {
            case 'repetida':
            case 'silencio':
            case 'registrada':
                return null;
            case 'ligado':
                return r.ligado(outcome.space, outcome.name, outcome.negocio === true);
            case 'anotado':
                return `Anotado no ${spaceLabel(outcome.space)}:\n${recordLines(outcome.record, today, outcome.space.kind === 'negocio')}\n\nSe algo ficou errado, responda DESFAZER.`;
            case 'desfeito':
                return `Desfeito. Saiu do ${spaceLabel(outcome.space)}:\n${recordLines(outcome.record, today, outcome.space.kind === 'negocio')}`;
            case 'sem_permissao':
                return r.sem_permissao(outcome.space);
            case 'sem_conta':
                return outcome.space.kind === 'negocio'
                    ? `O ${spaceLabel(outcome.space)} está sem banco ou carteira principal. No app, escolha o negócio no topo, abra Conta e escolha a opção principal em Bancos e carteira.`
                    : `O ${spaceLabel(outcome.space)} está sem banco ou carteira principal. No app, abra Conta e escolha a opção principal em Bancos e carteira.`;
            case 'compra_anotada':
                return `Anotado no ${spaceLabel(outcome.space)}:\n${purchaseLines(outcome.purchase, today)}\n\nSe algo ficou errado, responda DESFAZER.`;
            case 'compra_desfeita':
                return `Desfeito. Saiu do ${spaceLabel(outcome.space)}:\n${purchaseLines(outcome.purchase, today)}`;
            case 'sem_cartao':
                if (outcome.space.kind === 'negocio') {
                    return `O ${spaceLabel(outcome.space)} não tem cartão de crédito cadastrado. Para anotar no cartão, cadastre um no app, com o negócio escolhido no topo, em Movimentos, Cartões. Para anotar como saída já paga, mande de novo sem a palavra cartão.`;
                }
                return outcome.space.kind === 'pessoal'
                    ? 'O espaço Pessoal não tem cartão de crédito cadastrado. Para anotar no cartão, cadastre um no app, em Movimentos, Cartões. Para anotar como gasto já pago, mande sem a palavra cartão.'
                    : `Compras no cartão entram só no espaço Pessoal, e ${CHANNEL_WORDS[channel].whoLinked} está ligado ao ${spaceLabel(outcome.space)}. Mande sem a palavra cartão para anotar como gasto, ou ligue de novo escolhendo o Pessoal.`;
            case 'qual_cartao': {
                const name = withoutCardWord(outcome.cards[0] ?? 'azul').toLowerCase();
                const example = outcome.space.kind === 'negocio' ? `negócio material 120 cartão ${name}` : `farmácia 41 cartão ${name}`;
                return `Qual cartão? Você tem: ${listNames(outcome.cards)}. Mande de novo com o nome depois da palavra cartão, como "${example}".`;
            }
            case 'fatura_paga':
                return 'A fatura desse mês já está marcada como paga no app, então a compra não pode entrar nem sair por aqui. Confira a data ou anote no app.';
            case 'limite_do_cartao':
                return 'Este cartão chegou a 5.000 lançamentos guardados. Para anotar outros, exclua no app os lançamentos que não usa mais.';
            default:
                return chatReply(channel)[outcome.result];
        }
    }
  },
  // packages/core/src/dates.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isValidIsoDate = isValidIsoDate;
    exports.daysInMonth = daysInMonth;
    exports.parseDateBR = parseDateBR;
    exports.formatDateBR = formatDateBR;
    exports.formatDayMonth = formatDayMonth;
    exports.formatListDate = formatListDate;
    exports.formatShortDate = formatShortDate;
    exports.deviceTimeZone = deviceTimeZone;
    exports.todayIn = todayIn;
    exports.addDays = addDays;
    exports.maskDateBR = maskDateBR;
    exports.monthOf = monthOf;
    exports.isValidIsoMonth = isValidIsoMonth;
    exports.monthsBetween = monthsBetween;
    exports.dateInMonth = dateInMonth;
    exports.parseMonthBR = parseMonthBR;
    exports.formatMonthInputBR = formatMonthInputBR;
    exports.maskMonthBR = maskMonthBR;
    exports.addMonths = addMonths;
    exports.addMonthsToDate = addMonthsToDate;
    exports.addYearsClamped = addYearsClamped;
    exports.daysBetween = daysBetween;
    exports.monthRange = monthRange;
    exports.formatDateTimeBR = formatDateTimeBR;
    exports.formatDayHeader = formatDayHeader;
    exports.formatMonthName = formatMonthName;
    exports.formatMonthBR = formatMonthBR;
    exports.formatMonthYearBR = formatMonthYearBR;
    exports.formatMonthSpanBR = formatMonthSpanBR;
    const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    function isValidIsoDate(value) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        if (!m)
            return false;
        const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
        if (mo < 1 || mo > 12 || d < 1)
            return false;
        return d <= daysInMonth(y, mo);
    }
    function daysInMonth(y, mo) {
        return new Date(Date.UTC(y, mo, 0)).getUTCDate();
    }
    function parseDateBR(input) {
        const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(input);
        if (!m)
            return null;
        const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        return isValidIsoDate(iso) ? iso : null;
    }
    function formatDateBR(iso) {
        const [y, m, d] = iso.split('-');
        return `${d}/${m}/${y}`;
    }
    function formatDayMonth(iso) {
        const [, m, d] = iso.split('-');
        return `${d}/${m}`;
    }
    function formatListDate(iso, today) {
        return iso.slice(0, 4) === today.slice(0, 4) ? formatDayMonth(iso) : formatDateBR(iso);
    }
    function formatShortDate(iso) {
        const [, m, d] = iso.split('-');
        return `${Number(d)} ${(MONTHS[Number(m) - 1] ?? '').slice(0, 3)}`;
    }
    function deviceTimeZone() {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
        }
        catch {
            return 'America/Sao_Paulo';
        }
    }
    function todayIn(timeZone, now = new Date()) {
        try {
            const parts = new Intl.DateTimeFormat('en-CA', {
                timeZone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                calendar: 'gregory',
                numberingSystem: 'latn',
            }).formatToParts(now);
            const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
            const iso = `${get('year')}-${get('month').padStart(2, '0')}-${get('day').padStart(2, '0')}`;
            if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && isValidIsoDate(iso))
                return iso;
        }
        catch {
        }
        return localIsoDate(now);
    }
    function localIsoDate(now) {
        return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
    function addDays(date, delta) {
        const [y, m, d] = date.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
    }
    function maskDateBR(text) {
        const d = text.replace(/\D/g, '').slice(0, 8);
        return d.slice(0, 2) + (d.length > 2 ? `/${d.slice(2, 4)}` : '') + (d.length > 4 ? `/${d.slice(4)}` : '');
    }
    function monthOf(date) {
        return date.slice(0, 7);
    }
    function isValidIsoMonth(value) {
        return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
    }
    function monthsBetween(from, to) {
        const [y1, m1] = from.split('-').map(Number);
        const [y2, m2] = to.split('-').map(Number);
        return y2 * 12 + m2 - (y1 * 12 + m1);
    }
    function dateInMonth(month, day) {
        const [y, m] = month.split('-').map(Number);
        return `${month}-${String(Math.min(day, daysInMonth(y, m))).padStart(2, '0')}`;
    }
    function parseMonthBR(input) {
        const m = /^\s*(\d{1,2})\/(\d{4})\s*$/.exec(input);
        if (!m)
            return null;
        const month = `${m[2]}-${m[1].padStart(2, '0')}`;
        return isValidIsoMonth(month) ? month : null;
    }
    function formatMonthInputBR(month) {
        const [y, m] = month.split('-');
        return `${m}/${y}`;
    }
    function maskMonthBR(text) {
        const d = text.replace(/\D/g, '').slice(0, 6);
        return d.slice(0, 2) + (d.length > 2 ? `/${d.slice(2)}` : '');
    }
    function addMonths(month, delta) {
        const [y, m] = month.split('-').map(Number);
        const total = y * 12 + (m - 1) + delta;
        return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
    }
    function addMonthsToDate(date, delta) {
        const month = addMonths(monthOf(date), delta);
        const [y, m] = month.split('-').map(Number);
        const d = Math.min(Number(date.slice(8, 10)), daysInMonth(y, m));
        return `${month}-${String(d).padStart(2, '0')}`;
    }
    function addYearsClamped(date, delta) {
        return addMonthsToDate(date, delta * 12);
    }
    function daysBetween(from, to) {
        const utc = (iso) => {
            const [y, m, d] = iso.split('-').map(Number);
            return Date.UTC(y, m - 1, d);
        };
        return Math.round((utc(to) - utc(from)) / 86_400_000);
    }
    function monthRange(month) {
        return { start: `${month}-01`, endExclusive: `${addMonths(month, 1)}-01` };
    }
    function formatDateTimeBR(isoInstant, timeZone) {
        const parts = new Intl.DateTimeFormat('pt-BR', {
            timeZone,
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        }).formatToParts(new Date(isoInstant));
        const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
        return `${get('day')}/${get('month')}/${get('year')} às ${get('hour')}:${get('minute')}`;
    }
    function formatDayHeader(date, today) {
        if (date === today)
            return 'Hoje';
        if (date === addDays(today, -1))
            return 'Ontem';
        const [, m, d] = date.split('-');
        return `${Number(d)} de ${MONTHS[Number(m) - 1] ?? ''}`;
    }
    function formatMonthName(month) {
        return MONTHS[Number(month.slice(5, 7)) - 1] ?? '';
    }
    function formatMonthBR(month) {
        const [y, m] = month.split('-');
        const name = MONTHS[Number(m) - 1] ?? '';
        return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${y}`;
    }
    function formatMonthYearBR(month) {
        return `${formatMonthName(month)} de ${month.slice(0, 4)}`;
    }
    function formatMonthSpanBR(from, to) {
        if (from === to)
            return `em ${formatMonthYearBR(from)}`;
        if (from.slice(0, 4) === to.slice(0, 4))
            return `de ${formatMonthName(from)} a ${formatMonthYearBR(to)}`;
        return `de ${formatMonthYearBR(from)} a ${formatMonthYearBR(to)}`;
    }
  },
  // packages/core/src/legal.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SIGNUP_CONSENT_TEXT = exports.LEGAL_TEXT = exports.SITE_PAGES = exports.SUPPORT_TEXT = exports.CONTACT_EMAIL = exports.PRIVACY_EMAIL = exports.SUPPORT_EMAIL = void 0;
    exports.normalizeSiteUrl = normalizeSiteUrl;
    exports.sitePageUrl = sitePageUrl;
    exports.signupConsentParts = signupConsentParts;
    exports.SUPPORT_EMAIL = 'suporte@clarevo.app.br';
    exports.PRIVACY_EMAIL = 'privacidade@clarevo.app.br';
    exports.CONTACT_EMAIL = 'contato@clarevo.app.br';
    exports.SUPPORT_TEXT = {
        title: 'Ajuda e contato',
        hint: `Dúvidas sobre o app ou um problema: escreva para ${exports.SUPPORT_EMAIL}. Pedidos sobre os seus dados: ${exports.PRIVACY_EMAIL}.`,
        write: 'Escrever para o suporte',
        writeFailed: `Não foi possível abrir o e-mail neste aparelho. Escreva para ${exports.SUPPORT_EMAIL}.`,
    };
    exports.SITE_PAGES = {
        privacidade: 'privacidade.html',
        termos: 'termos.html',
        exclusao: 'excluir-conta.html',
        suporte: 'suporte.html',
    };
    const SITE_URL_RE = /^(https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?|http:\/\/localhost(:\d{1,5})?)(\/[^\s?#]*)?$/i;
    function normalizeSiteUrl(raw) {
        const texto = (raw ?? '').trim();
        if (!texto || !SITE_URL_RE.test(texto))
            return null;
        return texto.replace(/\/+$/, '');
    }
    function sitePageUrl(siteUrl, page) {
        const base = normalizeSiteUrl(siteUrl);
        return base ? `${base}/${exports.SITE_PAGES[page]}` : null;
    }
    exports.LEGAL_TEXT = {
        signup: {
            before: 'Ao criar a conta, você confirma que tem 18 anos ou mais e concorda com os ',
            terms: 'Termos de uso',
            between: ' e a ',
            privacy: 'Política de privacidade',
            after: '.',
        },
        account: {
            title: 'Privacidade e termos',
            hint: 'Abrem o site do Clarevo no navegador.',
            privacy: 'Política de privacidade',
            terms: 'Termos de uso',
            deletion: 'Excluir conta: como funciona',
            openFailed: 'Não foi possível abrir a página agora. Tente de novo em instantes.',
        },
        whoSees: {
            personal: 'Única pessoa do app que vê, anota, edita e exclui registros em Pessoal.',
            team: 'A equipe do Clarevo não olha os seus dados no dia a dia. Só acessa o mínimo necessário quando você pede ajuda com um problema, quando a lei ou uma ordem judicial exige, para investigar um incidente de segurança ou um uso que ponha outras pessoas em risco, ou para corrigir uma falha técnica que não dá para corrigir de outro jeito.',
            security: 'Seus registros ficam protegidos por permissões no servidor: entre as pessoas do app, só você vê o espaço Pessoal. Na Família, cada pessoa vê o que o papel dela permite.',
        },
    };
    function signupConsentParts() {
        const t = exports.LEGAL_TEXT.signup;
        return [{ text: t.before }, { text: t.terms, page: 'termos' }, { text: t.between }, { text: t.privacy, page: 'privacidade' }, { text: t.after }];
    }
    exports.SIGNUP_CONSENT_TEXT = signupConsentParts()
        .map((p) => p.text)
        .join('');
  },
  // packages/core/src/money.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MAX_RECORD_CENTS = void 0;
    exports.formatBRL = formatBRL;
    exports.centsToInput = centsToInput;
    exports.parseBRL = parseBRL;
    exports.roundDiv = roundDiv;
    exports.ceilDiv = ceilDiv;
    exports.MAX_RECORD_CENTS = 999_999_999;
    const BRL = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    function formatBRL(cents) {
        return BRL.format(cents / 100).replace(/ /g, ' ');
    }
    function centsToInput(cents) {
        return formatBRL(cents).replace(/^-?R\$\s?/, '');
    }
    function parseBRL(input) {
        const raw = input.trim().replace(/^R\$\s*/i, '');
        if (raw === '')
            return null;
        let intPart;
        let decPart = '';
        const brl = /^([1-9]\d{0,2}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(raw);
        const dotDecimal = /^(\d+)\.(\d{1,2})$/.exec(raw);
        if (brl) {
            intPart = brl[1].replace(/\./g, '');
            decPart = brl[2] ?? '';
        }
        else if (dotDecimal) {
            intPart = dotDecimal[1];
            decPart = dotDecimal[2];
        }
        else {
            return null;
        }
        const intDigits = intPart.replace(/^0+(?=\d)/, '');
        if (intDigits.length > 13)
            return exports.MAX_RECORD_CENTS + 1;
        return Number(intDigits) * 100 + Number(decPart.padEnd(2, '0'));
    }
    function roundDiv(a, b) {
        return Math.floor((2 * a + b) / (2 * b));
    }
    function ceilDiv(a, b) {
        return Math.floor((a + b - 1) / b);
    }
  },
  // packages/core/src/records.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CATEGORIES = exports.NO_CATEGORY_LABEL = exports.MONTH_CHECK_KINDS = exports.INSTALLMENT_NATURES = exports.DEBT_NATURES = exports.PARTS_PER_YEAR_MAX = exports.ANNUAL_LEAD_MONTHS = exports.RECORD_TEXT = exports.NEXT_MONTH_TEXT = exports.NEXT_MONTH_WINDOW_DAYS = void 0;
    exports.nextMonthAllowed = nextMonthAllowed;
    exports.recordMonth = recordMonth;
    const dates_1 = __req(3);
    exports.NEXT_MONTH_WINDOW_DAYS = 7;
    function nextMonthAllowed(date) {
        const [y, m, d] = date.split('-').map(Number);
        return d > (0, dates_1.daysInMonth)(y, m) - exports.NEXT_MONTH_WINDOW_DAYS;
    }
    function recordMonth(record) {
        const month = (0, dates_1.monthOf)(record.occurredOn);
        return record.nextMonth === true ? (0, dates_1.addMonths)(month, 1) : month;
    }
    function firstDayLine(month) {
        const name = (0, dates_1.formatMonthYearBR)(month).replace(/ de \d{4}$/, '');
        return `${name.charAt(0).toUpperCase()}${name.slice(1)} aparece no Resumo a partir de 01/${month.slice(5, 7)}/${month.slice(0, 4)}.`;
    }
    exports.NEXT_MONTH_TEXT = {
        toggle: 'Este valor é do mês seguinte',
        caption: (date, today) => {
            const own = (0, dates_1.monthOf)(date);
            const next = (0, dates_1.addMonths)(own, 1);
            const base = `Entra no Recebido de ${(0, dates_1.formatMonthYearBR)(next)}, não no de ${(0, dates_1.formatMonthYearBR)(own)}.`;
            return today !== undefined && own === (0, dates_1.monthOf)(today) ? `${base} ${firstDayLine(next)}` : base;
        },
        futureNotice: (month) => `Entra no Recebido de ${(0, dates_1.formatMonthYearBR)(month)}, que aparece no Resumo a partir de 01/${month.slice(5, 7)}/${month.slice(0, 4)}.`,
        rowNote: (month) => `entra em ${(0, dates_1.formatMonthYearBR)(month).replace(/ de \d{4}$/, '')}`,
        detailSuffix: ' (mês seguinte)',
    };
    exports.RECORD_TEXT = {
        saved: (kind) => (kind === 'despesa' ? 'Gasto salvo.' : 'Recebimento salvo.'),
        updated: 'Alterações salvas.',
        edit: (kind) => (kind === 'despesa' ? 'Editar gasto' : 'Editar recebimento'),
        remove: (kind) => (kind === 'despesa' ? 'Excluir gasto' : 'Excluir recebimento'),
        removeTitle: (kind) => (kind === 'despesa' ? 'Excluir gasto?' : 'Excluir recebimento?'),
        removed: (kind) => (kind === 'despesa' ? 'Gasto excluído.' : 'Recebimento excluído.'),
        removedReopened: 'Gasto excluído. A conta a pagar voltou para Ainda a pagar.',
        linkedTo: 'Ligado a',
        monthRow: 'Entra no mês',
    };
    exports.ANNUAL_LEAD_MONTHS = 2;
    exports.PARTS_PER_YEAR_MAX = 12;
    exports.DEBT_NATURES = ['financiamento', 'compra_parcelada'];
    exports.INSTALLMENT_NATURES = ['financiamento', 'compra_parcelada', 'outro_parcelamento'];
    exports.MONTH_CHECK_KINDS = ['recebimentos', 'pagamentos'];
    exports.NO_CATEGORY_LABEL = 'Sem categoria';
    exports.CATEGORIES = {
        despesa: ['Moradia', 'Mercado', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Crédito e parcelas'],
        receita: ['Salário', 'Renda extra', 'Reembolso'],
    };
  },
  // packages/core/src/whatsapp/canais.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TELEGRAM_IN_ACCOUNT = exports.WHATSAPP_IN_ACCOUNT = void 0;
    exports.WHATSAPP_IN_ACCOUNT = false;
    exports.TELEGRAM_IN_ACCOUNT = true;
  },
  // packages/core/src/whatsapp/servidor.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WhatsAppFinalError = exports.WHATSAPP_MAX_BODY_BYTES = exports.WHATSAPP_MAX_MESSAGES = exports.WHATSAPP_GRAPH_VERSION = exports.WHATSAPP_TIME_ZONE = exports.serviceKeyFrom = exports.sameText = exports.obj = void 0;
    exports.hmacSha256Hex = hmacSha256Hex;
    exports.verifyMetaSignature = verifyMetaSignature;
    exports.whatsappPhoneHash = whatsappPhoneHash;
    exports.chatMessageKey = chatMessageKey;
    exports.whatsappInbound = whatsappInbound;
    exports.answerChatMessage = answerChatMessage;
    exports.handleWhatsAppMessage = handleWhatsAppMessage;
    exports.whatsappConfigFrom = whatsappConfigFrom;
    exports.supabaseChatRpc = supabaseChatRpc;
    exports.supabaseWhatsAppRpc = supabaseWhatsAppRpc;
    exports.sendWhatsAppReply = sendWhatsAppReply;
    exports.createWhatsAppHandler = createWhatsAppHandler;
    const dates_1 = __req(3);
    const sha256_1 = __req(1);
    const servidor_comum_1 = __req(9);
    Object.defineProperty(exports, "obj", { enumerable: true, get: function () { return servidor_comum_1.obj; } });
    Object.defineProperty(exports, "sameText", { enumerable: true, get: function () { return servidor_comum_1.sameText; } });
    Object.defineProperty(exports, "serviceKeyFrom", { enumerable: true, get: function () { return servidor_comum_1.serviceKeyFrom; } });
    const mensagem_1 = __req(10);
    const respostas_1 = __req(2);
    exports.WHATSAPP_TIME_ZONE = 'America/Sao_Paulo';
    exports.WHATSAPP_GRAPH_VERSION = 'v23.0';
    exports.WHATSAPP_MAX_MESSAGES = 100;
    exports.WHATSAPP_MAX_BODY_BYTES = 256 * 1024;
    function hexToBytes(hex) {
        const out = [];
        for (let i = 0; i < hex.length; i += 2)
            out.push(parseInt(hex.slice(i, i + 2), 16));
        return out;
    }
    function hmacSha256Hex(key, message) {
        const block = key.length > 64 ? hexToBytes((0, sha256_1.sha256HexOfBytes)(key)) : key.slice();
        while (block.length < 64)
            block.push(0);
        const inner = (0, sha256_1.sha256HexOfBytes)([...block.map((b) => b ^ 0x36), ...message]);
        return (0, sha256_1.sha256HexOfBytes)([...block.map((b) => b ^ 0x5c), ...hexToBytes(inner)]);
    }
    function verifyMetaSignature(body, header, appSecret) {
        if (appSecret === '' || header === null || !/^sha256=[0-9a-fA-F]{64}$/.test(header))
            return false;
        return (0, servidor_comum_1.sameText)(hmacSha256Hex((0, sha256_1.utf8Bytes)(appSecret), body), header.slice(7).toLowerCase());
    }
    function whatsappPhoneHash(waId, phoneKey) {
        return hmacSha256Hex((0, sha256_1.utf8Bytes)(phoneKey), (0, sha256_1.utf8Bytes)(waId.replace(/\D/g, '')));
    }
    function chatMessageKey(channel, rawId, key) {
        return `${channel}:${hmacSha256Hex((0, sha256_1.utf8Bytes)(key), (0, sha256_1.utf8Bytes)(`${channel}-mensagem:${rawId}`))}`;
    }
    function list(v) {
        return Array.isArray(v) ? v : [];
    }
    function whatsappInbound(payload, phoneNumberId) {
        const root = (0, servidor_comum_1.obj)(payload);
        if (!root || root.object !== 'whatsapp_business_account')
            return [];
        const out = [];
        for (const entry of list(root.entry)) {
            for (const change of list((0, servidor_comum_1.obj)(entry)?.changes)) {
                const c = (0, servidor_comum_1.obj)(change);
                const value = (0, servidor_comum_1.obj)(c?.value);
                if (c?.field !== 'messages' || !value || (0, servidor_comum_1.obj)(value.metadata)?.phone_number_id !== phoneNumberId)
                    continue;
                for (const m of list(value.messages)) {
                    const msg = (0, servidor_comum_1.obj)(m);
                    const id = msg?.id;
                    const from = msg?.from;
                    const ts = Number(msg?.timestamp);
                    if (typeof id !== 'string' || id === '' || id.length > 200)
                        continue;
                    if (typeof from !== 'string' || !/^\d{8,15}$/.test(from) || !Number.isFinite(ts))
                        continue;
                    const type = typeof msg?.type === 'string' ? msg.type : 'unsupported';
                    const body = (0, servidor_comum_1.obj)(msg?.text)?.body;
                    const system = (0, servidor_comum_1.obj)(msg?.system)?.type;
                    out.push({
                        id,
                        from,
                        timestamp: ts,
                        type,
                        text: type === 'text' && typeof body === 'string' ? body : null,
                        ...(type === 'system' ? { systemType: typeof system === 'string' ? system : null } : {}),
                    });
                }
            }
        }
        return out;
    }
    async function answerChatMessage(msg, call) {
        const replies = (0, respostas_1.chatReply)(msg.channel);
        const today = (0, dates_1.todayIn)(exports.WHATSAPP_TIME_ZONE, new Date(msg.timestamp * 1000));
        const sentAt = new Date(msg.timestamp * 1000).toISOString();
        const noted = async (outcome, reply) => {
            const r = await call('note', { p_outcome: outcome });
            if (r.result !== 'registrada')
                return (0, respostas_1.whatsappOutcomeReply)(r, today, msg.channel);
            return outcome === 'ajuda' && r.negocio === true ? replies.ajuda_negocio : reply;
        };
        if (msg.kind === 'boas_vindas')
            return noted('ajuda', replies.ajuda);
        if (msg.kind !== 'texto' || msg.text === null)
            return noted('midia', replies.midia);
        const cmd = (0, mensagem_1.readWhatsAppMessage)(msg.text, today);
        let outcome;
        switch (cmd.type) {
            case 'ajuda':
                return noted('ajuda', replies.ajuda);
            case 'erro':
                return noted('nao_entendi', (0, respostas_1.whatsappParseReply)(cmd.reason, msg.channel));
            case 'ligar':
                outcome = await call('link', { p_code: cmd.code });
                break;
            case 'desfazer':
                outcome = await call('undo', { p_sent_at: sentAt });
                break;
            case 'desligar':
                outcome = await call('unlink', {});
                break;
            case 'anotar':
                outcome = cmd.card
                    ? await call(cmd.business ? 'add_business_card_purchase' : 'add_card_purchase', {
                        p_sent_at: sentAt,
                        p_amount_cents: cmd.amountCents,
                        p_days_ago: cmd.daysAgo,
                        p_occurred_on: cmd.daysAgo === null ? cmd.occurredOn : null,
                        p_description: cmd.description,
                        p_category: cmd.category,
                        p_card_hint: cmd.card.hint,
                    })
                    : await call(cmd.business ? 'add_business_record' : 'add_record', {
                        p_sent_at: sentAt,
                        p_kind: cmd.kind,
                        p_amount_cents: cmd.amountCents,
                        p_days_ago: cmd.daysAgo,
                        p_occurred_on: cmd.daysAgo === null ? cmd.occurredOn : null,
                        p_description: cmd.description,
                        p_category: cmd.category,
                    });
                break;
        }
        return (0, respostas_1.whatsappOutcomeReply)(outcome, today, msg.channel);
    }
    const SILENT_TYPES = new Set(['reaction', 'system', 'unsupported', 'errors']);
    async function handleWhatsAppMessage(msg, rpc, phoneKey) {
        const base = { p_message_id: chatMessageKey('whatsapp', msg.id, phoneKey), p_phone_hash: whatsappPhoneHash(msg.from, phoneKey) };
        if (msg.type === 'system' && msg.systemType === 'user_changed_number') {
            await rpc('whatsapp_unlink', base);
            return null;
        }
        if (SILENT_TYPES.has(msg.type))
            return null;
        const kind = msg.type === 'request_welcome' ? 'boas_vindas' : msg.type === 'text' && msg.text !== null ? 'texto' : 'midia';
        return answerChatMessage({ channel: 'whatsapp', kind, text: msg.text, timestamp: msg.timestamp }, (op, args) => rpc(`whatsapp_${op}`, { ...base, ...args }));
    }
    const REQUIRED_ENV = [
        'WHATSAPP_VERIFY_TOKEN',
        'WHATSAPP_APP_SECRET',
        'WHATSAPP_PHONE_KEY',
        'WHATSAPP_ACCESS_TOKEN',
        'WHATSAPP_PHONE_NUMBER_ID',
        'SUPABASE_URL',
    ];
    function whatsappConfigFrom(env) {
        const v = (name) => (env(name) ?? '').trim();
        const serviceKey = (0, servidor_comum_1.serviceKeyFrom)(v);
        if (REQUIRED_ENV.some((name) => v(name) === '') || serviceKey === '')
            return null;
        return {
            verifyToken: v('WHATSAPP_VERIFY_TOKEN'),
            appSecret: v('WHATSAPP_APP_SECRET'),
            phoneKey: v('WHATSAPP_PHONE_KEY'),
            accessToken: v('WHATSAPP_ACCESS_TOKEN'),
            phoneNumberId: v('WHATSAPP_PHONE_NUMBER_ID'),
            supabaseUrl: v('SUPABASE_URL').replace(/\/+$/, ''),
            serviceKey,
            graphVersion: v('WHATSAPP_GRAPH_VERSION') || exports.WHATSAPP_GRAPH_VERSION,
        };
    }
    const RESULTS = new Set([
        'ligado', 'anotado', 'desfeito', 'sem_permissao', 'sem_conta', 'nada_para_desfazer', 'desligado', 'nao_ligado', 'codigo_invalido', 'ja_ligado',
        'sem_assinatura', 'muitas_tentativas', 'muitas_mensagens', 'data_futura', 'valor_invalido', 'valor_acima_do_limite', 'descricao_invalida',
        'repetida', 'silencio', 'registrada', 'compra_anotada', 'compra_desfeita', 'sem_cartao', 'qual_cartao', 'fatura_paga', 'limite_do_cartao',
        'pagamento_de_fatura', 'sem_negocio',
    ]);
    class WhatsAppFinalError extends Error {
    }
    exports.WhatsAppFinalError = WhatsAppFinalError;
    function supabaseChatRpc(config, fetcher) {
        return async (fn, args) => {
            const res = await fetcher(`${config.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: (0, servidor_comum_1.serviceHeaders)(config.serviceKey), body: JSON.stringify(args) });
            const text = await res.text();
            if (res.status >= 400 && res.status < 500)
                throw new WhatsAppFinalError(`banco recusou (${res.status}) em ${fn}`);
            if (res.status !== 200)
                throw new Error(`banco respondeu ${res.status} em ${fn}`);
            const outcome = (0, servidor_comum_1.obj)(JSON.parse(text));
            if (!outcome || typeof outcome.result !== 'string' || !RESULTS.has(outcome.result))
                throw new Error(`resposta inesperada de ${fn}`);
            return outcome;
        };
    }
    function supabaseWhatsAppRpc(config, fetcher) {
        return supabaseChatRpc(config, fetcher);
    }
    async function sendWhatsAppReply(config, fetcher, to, replyTo, body) {
        const res = await fetcher(`https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${config.accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to,
                context: { message_id: replyTo },
                type: 'text',
                text: { preview_url: false, body },
            }),
        });
        if (res.status !== 200)
            throw new Error(`a Meta respondeu ${res.status} ao envio`);
    }
    function queryParam(url, name) {
        const q = url.indexOf('?');
        if (q < 0)
            return null;
        for (const pair of url.slice(q + 1).split('#')[0].split('&')) {
            const eq = pair.indexOf('=');
            const key = eq < 0 ? pair : pair.slice(0, eq);
            try {
                if (decodeURIComponent(key.replace(/\+/g, ' ')) === name)
                    return decodeURIComponent((eq < 0 ? '' : pair.slice(eq + 1)).replace(/\+/g, ' '));
            }
            catch {
                return null;
            }
        }
        return null;
    }
    function createWhatsAppHandler(deps) {
        const log = deps.log ?? (() => { });
        return async (req) => {
            const config = deps.config;
            if (!config) {
                log('configuração incompleta: faltam segredos da função');
                return { status: 503, body: 'indisponível' };
            }
            if (req.method === 'GET') {
                const ok = queryParam(req.url, 'hub.mode') === 'subscribe' && (0, servidor_comum_1.sameText)(queryParam(req.url, 'hub.verify_token') ?? '', config.verifyToken);
                const challenge = queryParam(req.url, 'hub.challenge');
                return ok && challenge !== null ? { status: 200, body: challenge } : { status: 403, body: 'recusado' };
            }
            if (req.method !== 'POST')
                return { status: 405, body: 'método não aceito' };
            if (Number(req.header('content-length') ?? 0) > exports.WHATSAPP_MAX_BODY_BYTES)
                return { status: 413, body: 'grande demais' };
            const { bytes, text } = await req.body();
            if (bytes.length > exports.WHATSAPP_MAX_BODY_BYTES)
                return { status: 413, body: 'grande demais' };
            if (!verifyMetaSignature(bytes, req.header('x-hub-signature-256'), config.appSecret))
                return { status: 401, body: 'assinatura inválida' };
            let payload;
            try {
                payload = JSON.parse(text);
            }
            catch {
                return { status: 400, body: 'corpo inválido' };
            }
            const rpc = supabaseWhatsAppRpc(config, deps.fetch);
            const messages = whatsappInbound(payload, config.phoneNumberId);
            if (messages.length > exports.WHATSAPP_MAX_MESSAGES)
                log(`entrega com ${messages.length} mensagens: só as primeiras ${exports.WHATSAPP_MAX_MESSAGES} tratadas`);
            for (const msg of messages.slice(0, exports.WHATSAPP_MAX_MESSAGES)) {
                let reply;
                try {
                    reply = await handleWhatsAppMessage(msg, rpc, config.phoneKey);
                }
                catch (e) {
                    log(`falha ao tratar uma mensagem: ${e instanceof Error ? e.message : 'erro'}`);
                    if (!(e instanceof WhatsAppFinalError))
                        return { status: 500, body: 'tente de novo' };
                    reply = (0, respostas_1.chatReply)('whatsapp').erro;
                }
                if (reply === null)
                    continue;
                try {
                    await sendWhatsAppReply(config, deps.fetch, msg.from, msg.id, reply);
                }
                catch (e) {
                    log(`falha ao responder: ${e instanceof Error ? e.message : 'erro'}`);
                }
            }
            return { status: 200, body: 'ok' };
        };
    }
  },
  // packages/core/src/servidor-comum.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.sameText = sameText;
    exports.obj = obj;
    exports.serviceKeyFrom = serviceKeyFrom;
    exports.serviceHeaders = serviceHeaders;
    function sameText(a, b) {
        if (a.length !== b.length)
            return false;
        let diff = 0;
        for (let i = 0; i < a.length; i++)
            diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
        return diff === 0;
    }
    function obj(v) {
        return typeof v === 'object' && v !== null && !Array.isArray(v) ? v : null;
    }
    function serviceKeyFrom(v) {
        const keys = v('SUPABASE_SECRET_KEYS');
        if (keys !== '') {
            try {
                const parsed = JSON.parse(keys);
                if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
                    const values = parsed;
                    const chosen = typeof values.default === 'string' ? values.default : Object.values(values).find((x) => typeof x === 'string');
                    if (typeof chosen === 'string' && chosen.trim() !== '')
                        return chosen.trim();
                }
            }
            catch {
            }
        }
        return v('SUPABASE_SERVICE_ROLE_KEY');
    }
    function serviceHeaders(serviceKey) {
        const headers = { apikey: serviceKey, 'Content-Type': 'application/json' };
        if (serviceKey.startsWith('eyJ'))
            headers.Authorization = `Bearer ${serviceKey}`;
        return headers;
    }
  },
  // packages/core/src/whatsapp/mensagem.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WHATSAPP_BUSINESS_RULES = exports.WHATSAPP_DESCRIPTION_MAX = exports.WHATSAPP_CODE_LENGTH = exports.WHATSAPP_CODE_ALPHABET = void 0;
    exports.normalizeWhatsAppCode = normalizeWhatsAppCode;
    exports.formatWhatsAppCode = formatWhatsAppCode;
    exports.whatsappCategory = whatsappCategory;
    exports.businessMessageRest = businessMessageRest;
    exports.readWhatsAppMessage = readWhatsAppMessage;
    const business_categories_1 = __req(11);
    const dates_1 = __req(3);
    const categorias_1 = __req(12);
    const dedupe_1 = __req(13);
    const money_1 = __req(5);
    const records_1 = __req(6);
    exports.WHATSAPP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    exports.WHATSAPP_CODE_LENGTH = 8;
    exports.WHATSAPP_DESCRIPTION_MAX = 80;
    function fold(text) {
        return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    }
    const EDGE_PUNCT = /^[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+|[\s"'“”‘’«»()[\]{}.,;:!?¿¡…*_~]+$/gu;
    function trimPunct(word) {
        return word.replace(EDGE_PUNCT, '');
    }
    function commandForm(text) {
        return fold(text)
            .replace(/[^a-z0-9\s-]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    const UNDO = new Set(['desfazer', 'desfaz', 'desfaca', 'desfazer ultimo', 'desfazer ultima', 'desfazer o ultimo', 'desfazer a ultima']);
    const UNLINK = new Set(['desligar', 'parar', 'sair', 'stop', 'descadastrar', 'desligar whatsapp']);
    const HELP = new Set([
        '', 'ajuda', 'oi', 'oie', 'ola', 'menu', 'inicio', 'comandos', 'help', 'exemplos', 'como funciona',
        'bom dia', 'boa tarde', 'boa noite',
    ]);
    const LINK_WORDS = new Set(['ativar', 'ligar', 'codigo']);
    const QUESTION = /\?\s*$|^(?:o que|como|qual|quais|onde|pode|posso|consigo)\b|\bajuda\b/;
    function normalizeWhatsAppCode(text) {
        const code = text.toUpperCase().replace(/[\s-]+/g, '');
        if (code.length !== exports.WHATSAPP_CODE_LENGTH)
            return null;
        for (const ch of code)
            if (!exports.WHATSAPP_CODE_ALPHABET.includes(ch))
                return null;
        return code;
    }
    function formatWhatsAppCode(code) {
        return `${code.slice(0, 4)}-${code.slice(4)}`;
    }
    function readLink(text) {
        const words = commandForm(text).split(' ');
        if (words.length >= 2 && LINK_WORDS.has(words[0])) {
            const code = normalizeWhatsAppCode(words.slice(1).join(''));
            return code === null ? { type: 'erro', reason: 'codigo_invalido' } : { type: 'ligar', code };
        }
        const only = text.trim().replace(EDGE_PUNCT, '');
        if (/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/.test(only)) {
            const code = normalizeWhatsAppCode(only);
            if (code !== null)
                return { type: 'ligar', code };
        }
        return undefined;
    }
    const CARD_WORD = 'cartao';
    const CARD_PREPOSITIONS = new Set(['no', 'com', 'pelo', 'via']);
    const NOT_CARD_BEFORE = new Set(['do', 'da', 'de', 'dos', 'das']);
    const NOT_CARD_WORDS = new Set(['estorno', 'reembolso', 'devolucao', 'fatura', 'pagamento', 'pagto', 'pgto', 'recarga', 'anuidade']);
    const AMOUNT_MARK = '\u0000valor';
    const INCOME_WORDS = new Set(['recebi', 'recebido', 'recebimento', 'ganhei', 'entrou', 'entrada', 'caiu', 'receita']);
    const EXPENSE_WORDS = new Set(['gastei', 'gasto', 'paguei', 'pago', 'comprei', 'compra', 'despesa']);
    const BUSINESS_SALE_WORDS = new Set(['vendi']);
    const EDGE_STOP = new Set([
        'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'com', 'pra', 'pro', 'para', 'por', 'o', 'a', 'os', 'as', 'um',
        'uma', 'e', 'reais', 'real', 'r$', 'rs', 'foi',
    ]);
    const isEdgeStop = (folded) => EDGE_STOP.has(folded) || /^[-+=\u2013\u2014]+$/.test(folded);
    function dasAt(words, k) {
        if (words[k] !== 'das')
            return false;
        const link = (w) => w === 'do' || w === 'de' || w === 'da';
        if (words[k + 1] === 'mei' || (link(words[k + 1]) && words[k + 2] === 'mei'))
            return true;
        if (words[k - 1] === 'guia' || (link(words[k - 1]) && words[k - 2] === 'guia'))
            return true;
        if (words.slice(k + 1).every(isEdgeStop))
            return true;
        return words.slice(0, k).every(isEdgeStop) && isEdgeStop(words[k + 1]);
    }
    function moneyOf(folded) {
        const t = folded.replace(/[.,]+$/, '');
        if (!/^(r\$)?\d[\d.,]*$/.test(t))
            return null;
        const cents = (0, money_1.parseBRL)(t);
        if (cents === null)
            return null;
        return { cents, strong: t.startsWith('r$') || /,\d{1,2}$/.test(t) };
    }
    function dateOf(word, today) {
        const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(word);
        if (!m)
            return undefined;
        const year = m[3] === undefined ? today.slice(0, 4) : m[3].length === 2 ? `20${m[3]}` : m[3];
        const iso = `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        return (0, dates_1.isValidIsoDate)(iso) ? iso : null;
    }
    const BUSINESS_EXPENSE_RULES = [
        { category: 'Juros e multas', words: ['juros', 'multa'] },
        { category: 'Parcela de empréstimo', words: ['emprestimo', 'financiamento'] },
        { category: 'Impostos e DAS', words: ['imposto', 'tributo', 'das do mei', 'guia do das', 'guia das', 'simples nacional'], das: true },
        { category: 'Taxas e maquininha', words: ['maquininha', 'maquina de cartao', 'taxa', 'tarifa'] },
        { category: 'Material e mercadoria', words: ['material', 'materiais', 'mercadoria', 'estoque', 'insumo', 'embalagem', 'materia prima'] },
        { category: 'Peças e ferramentas', words: ['peca', 'ferramenta'] },
        {
            category: 'Combustível e transporte',
            words: ['combustivel', 'gasolina', 'etanol', 'diesel', 'posto', 'frete', 'pedagio', 'estacionamento', 'passagem', 'onibus', 'corrida'],
        },
        { category: 'Funcionários e ajudantes', words: ['funcionario', 'funcionaria', 'ajudante', 'diarista', 'diaria'] },
        { category: 'Aluguel do ponto', words: ['aluguel'] },
        { category: 'Contas do ponto', words: ['luz', 'energia', 'agua', 'internet', 'telefone', 'gas'] },
        { category: 'Divulgação', words: ['divulgacao', 'anuncio', 'propaganda', 'panfleto', 'impulsionamento'] },
        { category: 'Contabilidade e sistemas', words: ['contador', 'contadora', 'contabilidade', 'sistema'] },
        { category: 'Equipamento', words: ['equipamento', 'maquina'] },
    ];
    const BUSINESS_INCOME_RULES = [
        { category: 'Empréstimo recebido', words: ['emprestimo'] },
        { category: 'Vendas', words: ['venda', 'vendi', 'vendido', 'vendida'] },
        { category: 'Serviços', words: ['servico', 'conserto', 'instalacao', 'mao de obra'] },
    ];
    exports.WHATSAPP_BUSINESS_RULES = {
        despesa: BUSINESS_EXPENSE_RULES,
        receita: BUSINESS_INCOME_RULES,
    };
    function whatsappCategory(description, kind, space = 'ligado', forKind = false) {
        const padded = ` ${(0, dedupe_1.normalizeDescription)(description)} `;
        for (const category of space === 'negocio' ? business_categories_1.BUSINESS_CATEGORIES[kind] : records_1.CATEGORIES[kind]) {
            if (padded.includes(` ${(0, dedupe_1.normalizeDescription)(category)} `))
                return category;
        }
        if (space === 'ligado')
            return (0, categorias_1.categoryByRules)(description, kind, forKind);
        if (padded.trim() === '')
            return null;
        const words = padded.trim().split(' ');
        const das = words.some((_, k) => dasAt(words, k));
        const rule = exports.WHATSAPP_BUSINESS_RULES[kind].find((r) => (r.das === true && das) || r.words.some((w) => padded.includes(` ${w} `) || padded.includes(` ${w}s `)));
        return rule?.category ?? null;
    }
    function businessMessageRest(text) {
        const m = /^\s*([^\s:,.]+)\s*[:,.]?/u.exec(text);
        if (!m || fold(m[1]) !== 'negocio')
            return null;
        return text.slice(m[0].length);
    }
    function describe(all, space) {
        let tokens = all.filter((t) => t.folded !== AMOUNT_MARK);
        const business = space === 'negocio';
        const das = (k) => business && dasAt(tokens.map((t) => t.folded), k);
        while (tokens.length > 0 && isEdgeStop(tokens[0].folded) && !das(0))
            tokens = tokens.slice(1);
        while (tokens.length > 0 && isEdgeStop(tokens[tokens.length - 1].folded) && !das(tokens.length - 1))
            tokens = tokens.slice(0, -1);
        const joined = tokens
            .map((t, k) => (das(k) ? 'DAS' : business && t.folded === 'mei' ? 'MEI' : t.word))
            .filter((w) => w !== '')
            .join(' ');
        return joined === '' ? '' : clip(joined.charAt(0).toUpperCase() + joined.slice(1));
    }
    function clip(text) {
        if (text.length <= exports.WHATSAPP_DESCRIPTION_MAX)
            return text;
        const cut = text.slice(0, exports.WHATSAPP_DESCRIPTION_MAX);
        const space = cut.lastIndexOf(' ');
        return (space >= 20 ? cut.slice(0, space) : cut).trim();
    }
    function readWhatsAppMessage(text, today) {
        const rest = businessMessageRest(text);
        if (rest === null)
            return readCommand(text, today, 'ligado');
        const cmd = readCommand(rest, today, 'negocio');
        if (cmd.type === 'anotar')
            return { ...cmd, business: true };
        if (cmd.type === 'desfazer' || (cmd.type === 'erro' && cmd.reason !== 'codigo_invalido'))
            return cmd;
        return { type: 'ajuda' };
    }
    function readCommand(text, today, space) {
        const form = commandForm(text);
        if (UNDO.has(form))
            return { type: 'desfazer' };
        if (UNLINK.has(form))
            return { type: 'desligar' };
        if (HELP.has(form))
            return { type: 'ajuda' };
        const link = readLink(text);
        if (link)
            return link;
        let tokens = text
            .split(/\s+/)
            .filter((w) => w !== '')
            .map((raw) => {
            const word = trimPunct(raw);
            return { raw, word, folded: fold(word) };
        })
            .filter((t) => t.word !== '' || t.raw.startsWith('+') || t.raw.startsWith('-'));
        let kind = null;
        const first = tokens[0];
        if (first && (first.raw.startsWith('+') || first.raw.startsWith('-'))) {
            kind = first.raw.startsWith('+') ? 'receita' : 'despesa';
            const rest = first.raw.slice(1);
            const word = trimPunct(rest);
            tokens = word === '' ? tokens.slice(1) : [{ raw: rest, word, folded: fold(word) }, ...tokens.slice(1)];
        }
        const business = space === 'negocio';
        const income = (folded) => INCOME_WORDS.has(folded) || (business && BUSINESS_SALE_WORDS.has(folded));
        const verb = tokens.findIndex((t) => income(t.folded) || EXPENSE_WORDS.has(t.folded));
        let sale = false;
        if (verb >= 0) {
            if (kind === null)
                kind = income(tokens[verb].folded) ? 'receita' : 'despesa';
            sale = business && BUSINESS_SALE_WORDS.has(tokens[verb].folded);
            tokens = tokens.filter((_, i) => i !== verb);
        }
        let occurredOn = null;
        let daysAgo = null;
        const dateIdx = new Set();
        const setDate = (d, rel) => {
            if (occurredOn !== null && occurredOn !== d)
                return false;
            occurredOn = d;
            daysAgo = rel;
            return true;
        };
        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            const rel = t.folded === 'hoje' ? 0 : t.folded === 'ontem' ? 1 : t.folded === 'anteontem' ? 2 : null;
            let d;
            if (rel !== null)
                d = (0, dates_1.addDays)(today, -rel);
            else if (t.folded === 'dia' && /^\d{1,2}$/.test(tokens[i + 1]?.folded ?? '')) {
                const day = tokens[i + 1].folded.padStart(2, '0');
                const iso = `${today.slice(0, 8)}${day}`;
                d = (0, dates_1.isValidIsoDate)(iso) ? iso : null;
                dateIdx.add(i);
                i++;
            }
            else
                d = dateOf(t.folded, today);
            if (d === undefined)
                continue;
            if (d === null || !setDate(d, rel))
                return { type: 'erro', reason: 'data_invalida' };
            dateIdx.add(i);
        }
        tokens = tokens.filter((_, i) => !dateIdx.has(i));
        const date = occurredOn ?? today;
        if (date > today)
            return { type: 'erro', reason: 'data_futura' };
        const candidates = [];
        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            if ((t.folded === 'r$' || t.folded === 'rs') && tokens[i + 1]) {
                const m = moneyOf(`r$${tokens[i + 1].folded}`);
                if (m) {
                    candidates.push({ idx: [i, i + 1], ...m });
                    i++;
                    continue;
                }
            }
            const m = moneyOf(t.folded);
            if (m)
                candidates.push({ idx: [i], ...m });
        }
        if (candidates.length === 0)
            return QUESTION.test(fold(text.trim())) ? { type: 'ajuda' } : { type: 'erro', reason: 'sem_valor' };
        let chosen = candidates[0];
        if (candidates.length > 1) {
            const strong = candidates.filter((c) => c.strong);
            if (strong.length !== 1)
                return { type: 'erro', reason: 'valor_ambiguo' };
            chosen = strong[0];
        }
        if (chosen.cents < 1)
            return { type: 'erro', reason: 'valor_invalido' };
        if (chosen.cents > money_1.MAX_RECORD_CENTS)
            return { type: 'erro', reason: 'valor_acima_do_limite' };
        const at = chosen.idx[0];
        tokens = tokens.flatMap((t, i) => (i === at ? [{ ...t, folded: AMOUNT_MARK, word: '' }] : chosen.idx.includes(i) ? [] : [t]));
        const beforeCard = tokens;
        let card = null;
        let cardOnly = false;
        if ((kind !== 'receita' || business) && !tokens.some((t) => NOT_CARD_WORDS.has(t.folded))) {
            const i = tokens.findIndex((t, k) => (t.folded === CARD_WORD && !NOT_CARD_BEFORE.has(tokens[k - 1]?.folded ?? '')) ||
                (t.folded === 'credito' && CARD_PREPOSITIONS.has(tokens[k - 1]?.folded ?? '')));
            if (i >= 0) {
                const prep = i > 0 && CARD_PREPOSITIONS.has(tokens[i - 1].folded);
                let j = i + 1;
                if (tokens[j]?.folded === 'de' && tokens[j + 1]?.folded === 'credito')
                    j += 2;
                else if (tokens[j]?.folded === 'credito')
                    j += 1;
                const amountAt = tokens.findIndex((t) => t.folded === AMOUNT_MARK);
                const end = amountAt > i ? amountAt : tokens.length;
                const rest = [...tokens.slice(0, prep ? i - 1 : i), ...tokens.slice(end)];
                const hasDescription = rest.some((t) => t.folded !== AMOUNT_MARK && t.word !== '' && !isEdgeStop(t.folded));
                let name = hasDescription ? tokens.slice(j, end).filter((t) => t.folded !== AMOUNT_MARK) : [];
                const loose = (t) => isEdgeStop(t.folded) || t.folded === 'dia';
                while (name.length > 0 && loose(name[0]))
                    name = name.slice(1);
                while (name.length > 0 && loose(name[name.length - 1]))
                    name = name.slice(0, -1);
                const hint = name.map((t) => t.word).join(' ').trim();
                card = { hint: hint === '' ? null : clip(hint) };
                cardOnly = !hasDescription;
                tokens = hasDescription ? rest : [...tokens.slice(0, prep ? i - 1 : i), ...tokens.slice(j)];
            }
        }
        const incomeByWords = (d) => whatsappCategory(d, 'receita', space) !== null && whatsappCategory(d, 'despesa', space, true) === null;
        let description = describe(tokens, space);
        if (card !== null && business && (kind === 'receita' || (kind === null && description !== '' && incomeByWords(description)))) {
            if (cardOnly)
                description = sale ? '' : kind === 'receita' ? describe(beforeCard, space) : description;
            kind = 'receita';
            card = null;
        }
        if (card !== null)
            kind = 'despesa';
        if (description === '' && sale && kind === 'receita')
            description = 'Vendas';
        if (description === '')
            return { type: 'erro', reason: 'sem_descricao' };
        if (kind === null)
            kind = incomeByWords(description) ? 'receita' : 'despesa';
        const category = whatsappCategory(description, kind, space) ?? (sale && kind === 'receita' ? 'Vendas' : null);
        return {
            type: 'anotar',
            kind,
            amountCents: chosen.cents,
            occurredOn: date,
            daysAgo: occurredOn === null ? 0 : daysAgo,
            description,
            category: card && space === 'negocio' && category !== null && business_categories_1.BUSINESS_NOT_ON_CARD.includes(category) ? null : category,
            card,
        };
    }
  },
  // packages/core/src/business-categories.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BUSINESS_NOT_ON_CARD = exports.BUSINESS_CATEGORIES = void 0;
    exports.BUSINESS_CATEGORIES = {
        receita: ['Vendas', 'Serviços', 'Outras entradas', 'Empréstimo recebido'],
        despesa: [
            'Material e mercadoria',
            'Peças e ferramentas',
            'Combustível e transporte',
            'Funcionários e ajudantes',
            'Impostos e DAS',
            'Aluguel do ponto',
            'Contas do ponto',
            'Taxas e maquininha',
            'Divulgação',
            'Contabilidade e sistemas',
            'Juros e multas',
            'Outras saídas',
            'Parcela de empréstimo',
            'Equipamento',
        ],
    };
    exports.BUSINESS_NOT_ON_CARD = ['Parcela de empréstimo', 'Equipamento'];
  },
  // packages/core/src/importar/categorias.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MEMORY_LIMIT = void 0;
    exports.memoryKey = memoryKey;
    exports.categoryByRules = categoryByRules;
    exports.categorySuggestionLabel = categorySuggestionLabel;
    exports.suggestCategory = suggestCategory;
    exports.rememberCategories = rememberCategories;
    const records_1 = __req(6);
    const dedupe_1 = __req(13);
    exports.MEMORY_LIMIT = 300;
    function memoryKey(description, kind) {
        const words = (0, dedupe_1.descriptionTokens)(description).slice(0, 3);
        if (words.length === 0)
            return null;
        const base = words.join(' ');
        return kind ? `${kind}:${base}` : base;
    }
    const EXPENSE_RULES = [
        {
            category: 'Crédito e parcelas',
            words: [
                'emprestimo', 'financiamento', 'refinanciamento', 'consignado', 'crediario', 'cdc', 'credito pessoal', 'cheque especial',
                'consorcio do carro', 'consorcio da casa', 'consorcio do imovel', 'consorcio da moto', 'consorcio da van', 'parcela do consorcio',
                'prestacao do carro', 'prestacao da casa', 'prestacao do apartamento', 'prestacao da moto', 'prestacao da van', 'prestacao do emprestimo', 'prestacao do financiamento',
                'parcela do carro', 'parcela da casa', 'parcela do apartamento', 'parcela da moto', 'parcela da van', 'parcela do emprestimo', 'parcela do financiamento',
                'quitacao', 'amortizacao', 'juros do emprestimo',
            ],
        },
        { category: 'Saúde', words: ['farmacia', 'drogaria', 'clinica', 'consulta', 'laboratorio', 'exame', 'hospital', 'dentista', 'odontologia', 'medico', 'plano de saude', 'otica', 'psicologo', 'fisioterapia'] },
        { category: 'Educação', words: ['escola', 'faculdade', 'universidade', 'colegio', 'curso', 'matricula', 'livraria', 'papelaria', 'creche', 'mensalidade escolar'] },
        { category: 'Moradia', words: ['aluguel', 'condominio', 'iptu', 'energia', 'energia eletrica', 'luz', 'agua', 'esgoto', 'gas', 'internet', 'reforma', 'material de construcao', 'imobiliaria'] },
        { category: 'Moradia', local: true, words: ['botijao', 'botijoes', 'diarista', 'faxina'] },
        { category: 'Transporte', words: ['combustivel', 'gasolina', 'etanol', 'posto', 'estacionamento', 'pedagio', 'onibus', 'metro', 'passagem', 'taxi', 'corrida', 'bilhete unico', 'oficina', 'mecanica', 'ipva', 'lavagem'] },
        { category: 'Transporte', local: true, words: ['busao', 'lotacao', 'mototaxi', 'brt'] },
        { category: 'Mercado', words: ['mercado', 'supermercado', 'hipermercado', 'padaria', 'hortifruti', 'sacolao', 'acougue', 'feira', 'quitanda', 'mercearia', 'peixaria', 'emporio'] },
        { category: 'Mercado', local: true, words: ['compras do mes', 'compra do mes'] },
        { category: 'Lazer', words: ['restaurante', 'lanchonete', 'pizzaria', 'hamburgueria', 'churrascaria', 'sorveteria', 'cafeteria', 'cafe', 'bar', 'cinema', 'teatro', 'show', 'ingresso', 'viagem', 'hotel', 'pousada', 'lanche'] },
        { category: 'Lazer', local: true, words: ['pastel', 'pasteis', 'pastelaria', 'acai', 'boteco', 'buteco'] },
        { category: 'Transporte', local: true, typed: true, words: ['van', 'balsa'] },
    ];
    const INCOME_RULES = [
        { category: 'Salário', words: ['salario', 'folha de pagamento', 'proventos', 'decimo terceiro', '13 salario', 'ferias'] },
        { category: 'Reembolso', words: ['reembolso', 'estorno', 'devolucao', 'ressarcimento'] },
        { category: 'Renda extra', words: ['freelance', 'comissao', 'bonus', 'venda', 'aluguel recebido'] },
    ];
    function ruleMatches(padded, word) {
        return padded.includes(` ${word} `) || padded.includes(` ${word}s `);
    }
    const TYPED_BEFORE = ['de', 'da', 'na', 'pra', 'para'];
    function typedMatches(padded, word) {
        return padded.startsWith(` ${word} `) || TYPED_BEFORE.some((before) => padded.includes(` ${before} ${word} `));
    }
    function categoryByRules(description, kind, forKind = false) {
        const padded = ` ${(0, dedupe_1.normalizeDescription)(description)} `;
        if (padded.trim() === '')
            return null;
        for (const rule of kind === 'despesa' ? EXPENSE_RULES : INCOME_RULES) {
            if (forKind && rule.local)
                continue;
            if (rule.words.some((w) => (rule.typed ? typedMatches(padded, w) : ruleMatches(padded, w))))
                return rule.category;
        }
        return null;
    }
    function categorySuggestionLabel(category) {
        return { label: `Sugestão: ${category}`, a11y: `Usar a categoria sugerida, ${category}` };
    }
    function suggestCategory(description, kind, memory) {
        const typed = memoryKey(description, kind);
        const legacy = memoryKey(description);
        const remembered = (typed !== null ? memory[typed] : undefined) ?? (legacy !== null ? memory[legacy] : undefined);
        if (remembered !== undefined && records_1.CATEGORIES[kind].includes(remembered))
            return { category: remembered, source: 'memoria' };
        const byRule = categoryByRules(description, kind);
        return byRule !== null ? { category: byRule, source: 'regra' } : { category: null, source: null };
    }
    function rememberCategories(memory, lines) {
        const next = { ...memory };
        for (const l of lines) {
            const key = memoryKey(l.description, l.kind);
            if (key === null)
                continue;
            delete next[key];
            const legacy = l.kind ? memoryKey(l.description) : null;
            if (legacy !== null)
                delete next[legacy];
            if (l.category !== null)
                next[key] = l.category;
        }
        const keys = Object.keys(next);
        for (const k of keys.slice(0, Math.max(0, keys.length - exports.MEMORY_LIMIT)))
            delete next[k];
        return next;
    }
  },
  // packages/core/src/importar/dedupe.ts
  function (module, exports, __req) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DUPLICATE_WINDOW_DAYS = void 0;
    exports.normalizeDescription = normalizeDescription;
    exports.descriptionTokens = descriptionTokens;
    exports.similarDescriptions = similarDescriptions;
    exports.occurrences = occurrences;
    exports.importKeys = importKeys;
    exports.importKey = importKey;
    exports.installmentMark = installmentMark;
    exports.findLookalikes = findLookalikes;
    const dates_1 = __req(3);
    const sha256_1 = __req(1);
    function normalizeDescription(text) {
        return text
            .normalize('NFD')
            .replace(/\p{M}/gu, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }
    const FILLER = new Set([
        'compra', 'compras', 'debito', 'credito', 'pagamento', 'pagto', 'pgto', 'pix', 'transferencia', 'transf', 'recebida', 'recebido',
        'enviada', 'enviado', 'cartao', 'online', 'line', 'em', 'de', 'da', 'do', 'das', 'dos', 'no', 'na', 'com', 'por', 'para', 'ltda',
        'sa', 'epp', 'cia', 'ted', 'doc', 'saque', 'tarifa', 'parcela', 'lancamento', 'deb', 'cred', 'aut', 'automatico', 'conta',
    ]);
    function descriptionTokens(text) {
        return normalizeDescription(text)
            .split(' ')
            .filter((w) => w.length >= 3 && /^[a-z]+$/.test(w) && !FILLER.has(w));
    }
    function sameToken(a, b) {
        return a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
    }
    function similarDescriptions(a, b) {
        const na = normalizeDescription(a);
        const nb = normalizeDescription(b);
        if (na === '' || nb === '')
            return false;
        if (na === nb)
            return true;
        const ta = descriptionTokens(a);
        const tb = descriptionTokens(b);
        if (ta.length === 0 || tb.length === 0)
            return false;
        if ((na.length >= 4 && nb.includes(na)) || (nb.length >= 4 && na.includes(nb)))
            return true;
        const [small, big] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
        const shared = small.filter((w) => big.some((x) => sameToken(w, x))).length;
        return shared / small.length >= 0.5;
    }
    function occurrences(lines) {
        const seen = new Map();
        return lines.map((l) => {
            const id = l.fitId ? `f|${l.fitId}|${l.date}|${l.amountCents}` : `d|${l.date}|${l.amountCents}|${normalizeDescription(l.description)}`;
            const n = seen.get(id) ?? 0;
            seen.set(id, n + 1);
            return n;
        });
    }
    function importKeys(targetId, lines) {
        const occ = occurrences(lines);
        return lines.map((l, i) => importKey(targetId, l, occ[i]));
    }
    function importKey(targetId, line, occurrence) {
        const base = line.fitId
            ? `imp1|${targetId}|f|${line.fitId}|${line.date}|${line.amountCents}|${occurrence}`
            : `imp1|${targetId}|d|${line.date}|${line.amountCents}|${normalizeDescription(line.description)}|${occurrence}`;
        return (0, sha256_1.sha256Hex)(base);
    }
    function installmentMark(description, date) {
        const re = /(?:^|[^\d/])(\d{1,2})\/(\d{1,2})(?![\d/])/g;
        const day = date ? Number(date.slice(8, 10)) : null;
        const month = date ? Number(date.slice(5, 7)) : null;
        for (let m = re.exec(description); m !== null; m = re.exec(description)) {
            const number = Number(m[1]);
            const count = Number(m[2]);
            const numberStart = m.index + m[0].length - (m[1].length + 1 + m[2].length);
            const marked = /PARC(?:ELA)?\.?\s*$/i.test(description.slice(0, numberStart));
            if (!marked && number === day && count === month)
                continue;
            if (count >= 2 && count <= 48 && number >= 1 && number <= count)
                return { number, count };
        }
        return null;
    }
    exports.DUPLICATE_WINDOW_DAYS = 3;
    function findLookalikes(lines, existing) {
        const pairs = [];
        lines.forEach((l, i) => {
            existing.forEach((e, j) => {
                if (e.kind !== l.kind || e.amountCents !== l.amountCents)
                    return;
                const gap = Math.abs((0, dates_1.daysBetween)(e.date, l.date));
                const mark = l.installment ?? null;
                const sameInstallment = mark !== null && e.installmentCount === mark.count && e.installmentNumber === mark.number;
                const sameInvoice = mark !== null && e.invoiceMonth !== undefined && e.invoiceMonth === l.invoiceMonth;
                if ((gap > exports.DUPLICATE_WINDOW_DAYS && !sameInstallment && !sameInvoice) || !similarDescriptions(e.description, l.description))
                    return;
                pairs.push({ line: i, entry: j, gap: sameInstallment || sameInvoice ? Math.min(gap, exports.DUPLICATE_WINDOW_DAYS) : gap });
            });
        });
        pairs.sort((a, b) => a.gap - b.gap || a.line - b.line || a.entry - b.entry);
        const flagged = lines.map(() => false);
        const used = new Set();
        for (const p of pairs) {
            if (flagged[p.line] || used.has(p.entry))
                continue;
            flagged[p.line] = true;
            used.add(p.entry);
        }
        return flagged;
    }
  },
];
const __cache = [];
function __req(i) {
  if (__cache[i]) return __cache[i].exports;
  const module = { exports: {} };
  __cache[i] = module;
  __mods[i](module, module.exports, __req);
  return module.exports;
}

const telegram = __req(0);
const handler = telegram.createTelegramHandler({
  config: telegram.telegramConfigFrom((name) => Deno.env.get(name)),
  fetch: (url, init) => fetch(url, init),
  log: (message) => console.error(message),
});

Deno.serve(async (req) => {
  const res = await handler({
    method: req.method,
    header: (name) => req.headers.get(name),
    body: () => req.text(),
  });
  return new Response(res.body, { status: res.status, headers: { 'Content-Type': res.contentType } });
});
