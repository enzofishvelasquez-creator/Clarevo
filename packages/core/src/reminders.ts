import { STORE_APPS } from './apps-lojas';
import { addDays, formatDateBR, isValidIsoDate, type IsoDate } from './dates';
import { isBusinessDay } from './dia-util';
import type { Commitment } from './records';

/**
 * Lembretes de contas a pagar (D-025, Ciclo A2): notificação local no aparelho, um aviso por dia que tenha conta em
 * aberto do Pessoal com vencimento no dia seguinte, no horário escolhido. Sem banco: o plano sai das contas que o app
 * já lê, e o app cancela e agenda os avisos a cada abertura, volta ao app e escrita.
 *
 * D-135 (item 7): a pessoa escolhe quando o aviso chega, "No dia", "1 dia antes" e "3 dias antes", uma ou mais opções (pelo menos uma).
 * O padrão é "1 dia antes", o comportamento de antes. Cada escolha é um aviso por dia de vencimento, e os 30 avisos (REMINDER_LIMIT) são
 * preenchidos na ordem do dia e da hora em que saem: com mais opções, eles cobrem menos dias à frente, e o app repõe a cada abertura.
 *
 * Privacidade (tela bloqueada): nenhuma saída deste módulo leva valor, descrição, categoria ou identificador de conta.
 */

/** Horários oferecidos em Conta ("Horário do aviso"). */
export const REMINDER_HOURS = [8, 9, 12, 19] as const;
export type ReminderHour = (typeof REMINDER_HOURS)[number];
export const DEFAULT_REMINDER_HOUR: ReminderHour = 9;

/** O iOS guarda só as 64 notificações locais mais próximas; o Clarevo agenda no máximo 30. */
export const REMINDER_LIMIT = 30;

/** Quantos dias antes do vencimento o aviso sai (D-135, item 7): 0 é "No dia". Na ordem em que a tela mostra. */
export const REMINDER_OFFSETS = [0, 1, 3] as const;
export type ReminderOffset = (typeof REMINDER_OFFSETS)[number];
/** "1 dia antes": o aviso de sempre, na véspera. */
export const DEFAULT_REMINDER_OFFSETS: readonly ReminderOffset[] = [1];

/** Prefixo dos identificadores: o app cancela só os seus avisos ("clarevo-lembrete-AAAA-MM-DD"). */
export const REMINDER_ID_PREFIX = 'clarevo-lembrete-';

/** Tela aberta pelo toque no aviso. */
export const REMINDER_ROUTE = '/a-pagar';

const REMINDER_WEB_WITH_STORES = 'Lembretes estão disponíveis no app para celular.';
const REMINDER_WEB_ONLY =
  'Na versão web, não há lembretes. Para ter os vencimentos no calendário do celular ou do computador, use "Adicionar ao calendário", em Contas a pagar.';

export const REMINDER_TEXT = {
  section: 'Lembretes',
  toggle: 'Lembretes de contas a pagar',
  /** A legenda com o padrão ("1 dia antes"); com outra escolha, `reminderCaption`. */
  caption: 'Um aviso no dia anterior ao vencimento. Sem valores nem descrições na tela bloqueada. Os lembretes ficam neste aparelho.',
  hourLabel: 'Horário do aviso',
  /** D-135 (item 7): quando o aviso chega, uma ou mais opções. */
  offsetsLabel: 'Quando avisar',
  offsetsHint: 'Escolha uma ou mais opções.',
  offsetsMinimum: 'Pelo menos uma opção fica marcada.',
  offerTitle: 'Quer receber um aviso no dia anterior ao vencimento?',
  offerAccept: 'Ativar lembretes',
  offerDecline: 'Agora não',
  denied: 'Os avisos estão desativados nas configurações do aparelho.',
  openSettings: 'Abrir configurações',
  /**
   * Na web (Conta e os lembretes do MEI). D-136: sem os apps das lojas (`STORE_APPS`), nada de mandar a pessoa a um app que não está nas
   * lojas: a web não tem lembretes, e os vencimentos vão para o calendário do aparelho por "Adicionar ao calendário" (`CALENDAR_FILE_TEXT`,
   * que importa este arquivo; o nome do botão é conferido no teste). Com os apps das lojas, como antes (`webWithStores`).
   */
  web: STORE_APPS ? REMINDER_WEB_WITH_STORES : REMINDER_WEB_ONLY,
  webWithStores: REMINDER_WEB_WITH_STORES,
  webOnly: REMINDER_WEB_ONLY,
  demo: 'Demonstração: nenhum aviso é agendado.',
  notificationTitle: 'Contas a pagar',
  channelName: 'Lembretes de contas a pagar',
} as const;

/** O que o corpo do aviso ganha quando o vencimento avisado não é dia útil (D-060 (3)). */
export const REMINDER_NOT_BUSINESS_DAY = ', que não é dia útil';

export function isReminderHour(value: unknown): value is ReminderHour {
  return typeof value === 'number' && (REMINDER_HOURS as readonly number[]).includes(value);
}

export function isReminderOffset(value: unknown): value is ReminderOffset {
  return typeof value === 'number' && (REMINDER_OFFSETS as readonly number[]).includes(value);
}

/**
 * O que foi guardado no aparelho vira uma escolha válida: só as opções da lista, sem repetir, na ordem da lista. Nada válido (faltando, vazio,
 * de uma versão anterior do app): o padrão, "1 dia antes".
 */
export function parseReminderOffsets(value: unknown): ReminderOffset[] {
  const list = Array.isArray(value) ? value : [];
  const out = REMINDER_OFFSETS.filter((o) => list.includes(o));
  return out.length > 0 ? out : [...DEFAULT_REMINDER_OFFSETS];
}

/** Marca ou desmarca uma opção; a última marcada não sai (pelo menos uma). */
export function toggleReminderOffset(current: readonly ReminderOffset[], offset: ReminderOffset): ReminderOffset[] {
  const valid = parseReminderOffsets(current);
  if (!valid.includes(offset)) return parseReminderOffsets([...valid, offset]);
  return valid.length === 1 ? valid : valid.filter((o) => o !== offset);
}

/** "No dia", "1 dia antes", "3 dias antes". */
export function reminderOffsetLabel(offset: ReminderOffset): string {
  return offset === 0 ? 'No dia' : offset === 1 ? '1 dia antes' : `${offset} dias antes`;
}

/**
 * "no dia anterior ao vencimento", "no dia do vencimento", "3 dias antes do vencimento" e as combinações, da opção mais cedo para a mais
 * tarde: "3 dias antes, no dia anterior e no dia do vencimento".
 */
function whenPhrase(offsets: readonly ReminderOffset[]): string {
  const list = [...parseReminderOffsets(offsets)].reverse();
  const part = (o: ReminderOffset) => (o === 0 ? 'no dia' : o === 1 ? 'no dia anterior' : `${o} dias antes`);
  const last = list[list.length - 1]!;
  const tail = last === 1 ? 'ao vencimento' : 'do vencimento';
  const parts = list.map(part);
  const joined = parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
  return `${joined} ${tail}`;
}

/**
 * Legenda do interruptor em Conta, conforme a escolha. Com o padrão, o texto de sempre: "Um aviso no dia anterior ao vencimento. Sem valores
 * nem descrições na tela bloqueada. Os lembretes ficam neste aparelho."
 */
export function reminderCaption(offsets: readonly ReminderOffset[] = DEFAULT_REMINDER_OFFSETS): string {
  const n = parseReminderOffsets(offsets).length;
  return `${n === 1 ? 'Um aviso' : 'Avisos'} ${whenPhrase(offsets)}. Sem valores nem descrições na tela bloqueada. Os lembretes ficam neste aparelho.`;
}

/** Pergunta da oferta depois do primeiro gasto fixo, conforme a escolha guardada (padrão: "Quer receber um aviso no dia anterior ao vencimento?"). */
export function reminderOfferTitle(offsets: readonly ReminderOffset[] = DEFAULT_REMINDER_OFFSETS): string {
  const n = parseReminderOffsets(offsets).length;
  return `Quer receber ${n === 1 ? 'um aviso' : 'avisos'} ${whenPhrase(offsets)}?`;
}

/** "8h", "9h", "12h", "19h". */
export function reminderHourLabel(hour: number): string {
  return `${hour}h`;
}

/**
 * Texto da oferta depois do primeiro gasto fixo: o horário é o guardado em Conta (padrão 9h), nunca fixo no texto.
 * Hora fora da lista cai no horário padrão. Com mais de uma opção de quando avisar (D-135), "Os avisos chegam às 9h".
 */
export function offerCaption(hour: ReminderHour = DEFAULT_REMINDER_HOUR, offsets: readonly ReminderOffset[] = DEFAULT_REMINDER_OFFSETS): string {
  const h = isReminderHour(hour) ? hour : DEFAULT_REMINDER_HOUR;
  const many = parseReminderOffsets(offsets).length > 1;
  return `${many ? 'Os avisos chegam' : 'O aviso chega'} às ${reminderHourLabel(h)}, sem valores nem descrições na tela bloqueada. O horário pode ser mudado em Conta.`;
}

/** Leitor de tela: "8 horas", "12 horas". */
export function reminderHourA11y(hour: number): string {
  return `${hour} horas`;
}

/**
 * "Você tem 1 conta com vencimento amanhã." / "Você tem 3 contas com vencimento amanhã."
 *
 * D-060 (3): com `dueOn` em sábado, domingo ou feriado nacional, o aviso diz só isso a mais: "Você tem 1 conta com vencimento
 * amanhã, que não é dia útil." Cabe sem valor nem descrição (D-025(3)), não promete nada sobre encargos e não muda quando o
 * aviso é agendado nem a data de vencimento. Sem `dueOn`, o texto é o de sempre.
 *
 * D-135 (item 7): no dia, "Você tem 1 conta com vencimento hoje."; 3 dias antes, com a data, "Você tem 2 contas com vencimento em 3 dias, em
 * 15/10/2026." (a data não é valor nem descrição).
 */
export function reminderBody(count: number, dueOn?: IsoDate, offset: ReminderOffset = 1): string {
  const valid = dueOn !== undefined && isValidIsoDate(dueOn);
  const tail = valid && !isBusinessDay(dueOn) ? REMINDER_NOT_BUSINESS_DAY : '';
  const when = offset === 0 ? 'hoje' : offset === 1 ? 'amanhã' : valid ? `em ${offset} dias, em ${formatDateBR(dueOn)}` : `em ${offset} dias`;
  return count === 1 ? `Você tem 1 conta com vencimento ${when}${tail}.` : `Você tem ${count} contas com vencimento ${when}${tail}.`;
}

export interface ReminderItem {
  /**
   * "clarevo-lembrete-AAAA-MM-DD", com o dia do aviso, para o de 1 dia antes (o mesmo de antes da D-135: um aviso já agendado continua);
   * "clarevo-lembrete-AAAA-MM-DD-no-dia" e "clarevo-lembrete-AAAA-MM-DD-3-dias" para as outras opções.
   */
  id: string;
  /** Dia do aviso (o vencimento menos `offset` dias). */
  date: IsoDate;
  /** Hora local do aparelho: "AAAA-MM-DDTHH:00". */
  fireAt: string;
  hour: ReminderHour;
  /** Vencimento das contas avisadas. */
  dueOn: IsoDate;
  /** Contas em aberto que vencem em dueOn. */
  count: number;
  /** Dias antes do vencimento (0 = no dia). */
  offset: ReminderOffset;
  title: string;
  body: string;
}

export interface ReminderPlanOptions {
  /**
   * Minutos desde a meia-noite de `today` (hora local do aparelho). O aviso de hoje só entra se o horário ainda não
   * passou. Sem o valor, o aviso de hoje entra.
   */
  nowMinutes?: number;
  /** Só as contas deste contexto (o Pessoal de quem usa o aparelho). */
  contextId?: string;
  /** Quando avisar (D-135, item 7): dias antes do vencimento. Sem o valor, ou sem nenhuma opção válida, "1 dia antes". */
  offsets?: readonly ReminderOffset[];
}

/** O fim do identificador de cada opção: o de 1 dia antes não muda (um aviso agendado antes da D-135 continua o mesmo). */
const OFFSET_ID_SUFFIX: Readonly<Record<ReminderOffset, string>> = { 0: '-no-dia', 1: '', 3: '-3-dias' };

/**
 * Plano de avisos: para cada opção escolhida (`options.offsets`, padrão "1 dia antes"), um item por dia de vencimento com conta em aberto,
 * agrupando as contas do dia, no dia do vencimento menos a opção. Em ordem do dia e da hora em que o aviso sai (no mesmo momento, o vencimento
 * mais próximo primeiro) e cortado em `limit`. Ficam fora as contas pagas e todo aviso cujo dia já passou, ou que seria hoje com o horário já
 * passado (com "1 dia antes": as vencidas, as que vencem hoje e as de amanhã depois do horário).
 */
export function reminderPlan(
  commitments: readonly Commitment[],
  today: IsoDate,
  hour: ReminderHour,
  limit: number = REMINDER_LIMIT,
  options: ReminderPlanOptions = {},
): ReminderItem[] {
  if (!isValidIsoDate(today) || !isReminderHour(hour) || !(limit > 0)) return [];
  const todayPassed = options.nowMinutes !== undefined && options.nowMinutes >= hour * 60;
  /** O primeiro dia em que um aviso ainda pode sair. */
  const firstFire = todayPassed ? addDays(today, 1) : today;
  const offsets = parseReminderOffsets(options.offsets ?? DEFAULT_REMINDER_OFFSETS);

  const byDue = new Map<IsoDate, number>();
  for (const c of commitments) {
    if (c.status !== 'aberto') continue;
    if (options.contextId !== undefined && c.contextId !== options.contextId) continue;
    if (!isValidIsoDate(c.dueOn) || c.dueOn < firstFire) continue;
    byDue.set(c.dueOn, (byDue.get(c.dueOn) ?? 0) + 1);
  }

  const hh = String(hour).padStart(2, '0');
  const items: ReminderItem[] = [];
  for (const [dueOn, count] of byDue) {
    for (const offset of offsets) {
      const date = addDays(dueOn, -offset);
      if (date < firstFire) continue;
      items.push({
        id: `${REMINDER_ID_PREFIX}${date}${OFFSET_ID_SUFFIX[offset]}`,
        date,
        fireAt: `${date}T${hh}:00`,
        hour,
        dueOn,
        count,
        offset,
        title: REMINDER_TEXT.notificationTitle,
        body: reminderBody(count, dueOn, offset),
      });
    }
  }
  return items.sort((a, b) => (a.fireAt < b.fireAt ? -1 : a.fireAt > b.fireAt ? 1 : a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : 0)).slice(0, Math.floor(limit));
}

/**
 * Assinatura de um aviso agendado: muda quando o dia, a hora, a contagem ou o texto muda, e só então o aparelho cancela e agenda de
 * novo. O corpo entra para que um lembrete já agendado com o texto antigo (sem ", que não é dia útil", D-060 item 3) seja trocado.
 */
export function reminderSignature(item: Pick<ReminderItem, 'fireAt' | 'count' | 'body'>): string {
  return `${item.fireAt}|${item.count}|${item.body}`;
}

/** O identificador é de um aviso do Clarevo? (O app nunca cancela notificações de outra origem.) */
export function isReminderId(id: string): boolean {
  return id.startsWith(REMINDER_ID_PREFIX);
}
