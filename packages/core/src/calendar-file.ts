import type { IsoDate, IsoMonth } from './dates';
import { addDays, addMonths, daysInMonth, dateInMonth, formatDateBR, isValidIsoDate, monthOf } from './dates';
import type { ExportDeliverable } from './export';
import type { Commitment, CommitmentSeries } from './records';
import { DEFAULT_REMINDER_HOUR } from './reminders';
import type { RecordsRepository } from './repository';
import { projectSeries } from './series';
import { sha256Hex } from './sha256';

/**
 * "Adicionar ao calendário" (D-135, item 11): um arquivo de calendário (iCalendar, RFC 5545) com as contas a pagar em aberto do espaço
 * escolhido, para quem quer o aviso no calendário do celular ou do computador sem abrir o app (a web não manda notificação). Regras puras,
 * testadas; a tela só lê, monta e entrega pelo mesmo caminho da exportação (D-047: download na web, compartilhamento no celular).
 *
 * F1. Entram as contas a pagar em aberto com vencimento de hoje até o fim do terceiro mês depois do atual (CALENDAR_FILE_MONTHS): as
 *     avulsas, as faturas de cartão e as ocorrências de gastos fixos, parcelamentos e contas do ano, as que já têm conta criada e as que
 *     ainda são previsão (`projectSeries`, a mesma regra de "Próximos meses" e do Calendário do mês). Vencidas, pagas e as de depois do
 *     horizonte ficam fora. O horizonte cobre o ciclo das faturas e das parcelas sem guardar por muito tempo uma lista que não se atualiza.
 * F2. Cada evento é de dia inteiro, no dia do vencimento, só com o título "Conta a pagar": sem valor, sem descrição, sem nome do cartão,
 *     sem categoria e sem código do Clarevo. O calendário fica sincronizado em serviços de fora e aparece na tela bloqueada.
 * F3. Identificador (UID) estável por conta: o resumo SHA-256 de "conta", "série e número" ou "cartão e mês da fatura". A mesma conta tem o
 *     mesmo UID ao adicionar de novo (também quando a previsão de um gasto fixo vira conta), e o calendário que segue o UID atualiza o evento
 *     em vez de duplicar. O resumo não deixa ver nenhum código interno.
 * F4. Um aviso simples em cada evento: às 9h do dia anterior (o horário padrão dos lembretes, "1 dia antes"), com o mesmo título. Há
 *     calendários que ignoram o aviso do arquivo e usam o aviso padrão deles.
 * F5. Texto conforme a RFC 5545: linhas terminadas em CRLF, dobradas em 75 bytes (UTF-8, sem partir um caractere) e texto escapado.
 * F6. O arquivo não se atualiza: a tela diz isso, e a pessoa adiciona de novo quando uma conta muda.
 */

/** Meses depois do atual que o arquivo cobre (F1): de hoje até o fim do terceiro mês seguinte. */
export const CALENDAR_FILE_MONTHS = 3;

/** O título de todo evento (F2). */
export const CALENDAR_FILE_EVENT_TITLE = 'Conta a pagar';

/** Hora do aviso no dia anterior (F4): a mesma dos lembretes de contas a pagar. */
export const CALENDAR_FILE_ALARM_HOUR = DEFAULT_REMINDER_HOUR;

/** Domínio do UID (RFC 5545, 3.8.4.7): o do app. */
export const CALENDAR_FILE_UID_DOMAIN = 'clarevo.app.br';

export const CALENDAR_FILE_TEXT = {
  button: 'Adicionar ao calendário',
  preparing: 'Preparando…',
  /** "Contas em aberto e faturas até 31/01/2027, cada uma em um evento de dia inteiro só com o título "Conta a pagar"..." */
  intro: (until: IsoDate) =>
    `Contas em aberto e faturas até ${formatDateBR(until)}, cada uma em um evento de dia inteiro só com o título "${CALENDAR_FILE_EVENT_TITLE}", sem valor e sem descrição, com um aviso às ${CALENDAR_FILE_ALARM_HOUR}h do dia anterior.`,
  notUpdated: 'O arquivo não se atualiza: se uma conta mudar, adicione de novo. Conta paga ou excluída continua no calendário até você apagar o evento.',
  hint: {
    web: 'O arquivo baixa no navegador. Abra-o, ou importe-o no seu app de calendário.',
    native: 'Abre o compartilhamento do aparelho: escolha o app de calendário, ou salve o arquivo e abra-o pelo calendário.',
  },
  /** "Arquivo pronto, com 9 contas até 31/01/2027." */
  done: (count: number, until: IsoDate) => `Arquivo pronto, com ${count === 1 ? '1 conta' : `${count} contas`} até ${formatDateBR(until)}.`,
  empty: (until: IsoDate) => `Nenhuma conta em aberto até ${formatDateBR(until)}. Nada para adicionar.`,
  loadFailed: 'Não foi possível ler as contas agora. Tente de novo.',
  shareFailed: 'Não foi possível entregar o arquivo agora. Tente de novo.',
  shareUnavailable: 'O compartilhamento não está disponível neste aparelho.',
  dialogTitle: 'Adicionar ao calendário',
} as const;

/** Uma conta do arquivo: a chave estável (F3) e o vencimento. Nada mais sai daqui. */
export interface CalendarFileItem {
  key: string;
  dueOn: IsoDate;
}

/** De hoje ao último dia do terceiro mês seguinte (F1). */
export function calendarFileRange(today: IsoDate): { from: IsoDate; to: IsoDate; fromMonth: IsoMonth; toMonth: IsoMonth } {
  const fromMonth = monthOf(today);
  const toMonth = addMonths(fromMonth, CALENDAR_FILE_MONTHS);
  const [y, m] = toMonth.split('-').map(Number) as [number, number];
  return { from: today, to: dateInMonth(toMonth, daysInMonth(y, m)), fromMonth, toMonth };
}

/** A chave estável de uma conta (F3): a fatura pelo cartão e pelo mês, a ocorrência pela série e pelo número, a avulsa pela conta. */
export function calendarFileKey(c: Pick<Commitment, 'id' | 'series' | 'invoice'>): string {
  if (c.invoice) return `fatura:${c.invoice.cardId}:${c.invoice.month}`;
  if (c.series) return `serie:${c.series.id}:${c.series.number}`;
  return `conta:${c.id}`;
}

/**
 * As contas do arquivo (F1), na ordem do vencimento: as em aberto de `commitments` (leitura de `listCommitmentsDueBetween` do mês de hoje
 * ao último do horizonte, abertas e pagas: as pagas contam para a previsão não repetir um número) e a previsão das séries sem conta criada.
 */
export function calendarFileItems(commitments: readonly Commitment[], series: readonly CommitmentSeries[], today: IsoDate): CalendarFileItem[] {
  if (!isValidIsoDate(today)) return [];
  const { from, to, fromMonth, toMonth } = calendarFileRange(today);
  const inRange = (d: IsoDate) => isValidIsoDate(d) && d >= from && d <= to;
  const byKey = new Map<string, CalendarFileItem>();
  for (const c of commitments) {
    if (c.status !== 'aberto' || !inRange(c.dueOn)) continue;
    const key = calendarFileKey(c);
    if (!byKey.has(key)) byKey.set(key, { key, dueOn: c.dueOn });
  }
  for (const s of series) {
    for (const p of projectSeries(s, commitments, fromMonth, toMonth)) {
      if (!inRange(p.dueOn)) continue;
      const key = `serie:${s.id}:${p.number}`;
      if (!byKey.has(key)) byKey.set(key, { key, dueOn: p.dueOn });
    }
  }
  return [...byKey.values()].sort((a, b) => (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// ---------------------------------------------------------------------------
// iCalendar (RFC 5545)
// ---------------------------------------------------------------------------

export const ICS_EOL = '\r\n';
/** Uma linha tem no máximo 75 bytes, sem contar o CRLF (RFC 5545, 3.1). */
export const ICS_LINE_OCTETS = 75;

/** Texto escapado (RFC 5545, 3.3.11): barra invertida, ponto e vírgula, vírgula e quebra de linha. */
export function icsEscapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

const octets = (cp: number): number => (cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4);

/**
 * Dobra uma linha em pedaços de até 75 bytes UTF-8 (RFC 5545, 3.1): cada continuação começa com um espaço, que conta nos 75. Um caractere
 * nunca é partido. Devolve as linhas já unidas por CRLF, sem o CRLF final.
 */
export function icsFoldLine(line: string): string {
  const out: string[] = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const n = octets(ch.codePointAt(0)!);
    if (size + n > ICS_LINE_OCTETS) {
      out.push(current);
      current = ' ';
      size = 1;
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join(ICS_EOL);
}

/** Data de dia inteiro: "20261015". */
export function icsDate(day: IsoDate): string {
  return day.replace(/-/g, '');
}

/** Instante em UTC: "20261007T153000Z" (DTSTAMP). */
export function icsUtcStamp(instant: Date): string {
  return instant.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '');
}

/** UID estável e sem código interno (F3): 32 hexadecimais do SHA-256 da chave, com o domínio do app. */
export function calendarFileUid(key: string): string {
  return `${sha256Hex(`clarevo-conta-a-pagar:${key}`).slice(0, 32)}@${CALENDAR_FILE_UID_DOMAIN}`;
}

/**
 * O arquivo .ics (F2 a F5): um VCALENDAR com um VEVENT de dia inteiro por conta (DTSTART e DTEND com VALUE=DATE, o fim no dia seguinte,
 * TRANSP:TRANSPARENT para não ocupar a agenda) e um VALARM às 9h do dia anterior. `now` é o DTSTAMP de todos os eventos.
 */
export function buildBillsIcs(items: readonly CalendarFileItem[], now: Date): string {
  const stamp = icsUtcStamp(now);
  const title = icsEscapeText(CALENDAR_FILE_EVENT_TITLE);
  const lines: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clarevo//Contas a pagar//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const item of items) {
    if (!isValidIsoDate(item.dueOn)) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${calendarFileUid(item.key)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(item.dueOn)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(item.dueOn, 1))}`,
      `SUMMARY:${title}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${title}`,
      // Do início do dia do vencimento, 24 - 9 = 15 horas antes: 9h do dia anterior, na hora local de quem vê.
      `TRIGGER:-PT${24 - CALENDAR_FILE_ALARM_HOUR}H`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(icsFoldLine).join(ICS_EOL) + ICS_EOL;
}

/** "clarevo-contas-a-pagar-2026-10-07.ics" */
export function calendarFileName(today: IsoDate): string {
  return `clarevo-contas-a-pagar-${today}.ics`;
}

export interface CalendarFileResult {
  count: number;
  /** Último dia do horizonte. */
  until: IsoDate;
  /** null sem nenhuma conta (nada a entregar). */
  file: ExportDeliverable | null;
}

/** O arquivo pronto para a entrega (`deliverExportFile`), a partir das contas já lidas. */
export function buildCalendarFile(commitments: readonly Commitment[], series: readonly CommitmentSeries[], today: IsoDate, now: Date): CalendarFileResult {
  const items = calendarFileItems(commitments, series, today);
  const { to } = calendarFileRange(today);
  if (items.length === 0) return { count: 0, until: to, file: null };
  return { count: items.length, until: to, file: { fileName: calendarFileName(today), mime: 'text/calendar;charset=utf-8', kind: 'ics', content: buildBillsIcs(items, now) } };
}

/**
 * Lê só o que o app já lê (RLS no banco): as contas com vencimento do mês de hoje ao fim do horizonte e as séries do espaço, e monta o
 * arquivo. Erros do repositório seguem para quem chamou.
 */
export async function loadCalendarFile(repo: Pick<RecordsRepository, 'listCommitmentsDueBetween' | 'listSeries'>, contextId: string, today: IsoDate, now: Date): Promise<CalendarFileResult> {
  const { fromMonth, toMonth } = calendarFileRange(today);
  const [commitments, series] = await Promise.all([repo.listCommitmentsDueBetween(contextId, fromMonth, toMonth), repo.listSeries(contextId)]);
  return buildCalendarFile(commitments, series, today, now);
}
