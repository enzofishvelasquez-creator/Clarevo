import {
  BUDGET_NOTICE_KEEP,
  DEFAULT_CATEGORY_VIEW,
  DEFAULT_INVESTMENT_MAIN_VALUE,
  isInvestmentMainValue,
  type InvestmentMainValue,
  DEFAULT_REMINDER_HOUR,
  DEFAULT_DEPOSIT_REMINDER_DAY,
  DEFAULT_ROUTINE_REMINDER_HOUR,
  DEFAULT_WIDGET_SHOW_VALUES,
  MEMORY_LIMIT,
  NO_ROUTINE_REMINDERS,
  NO_MEI_REMINDERS,
  parseMeiReminderChoices,
  type MeiReminderChoices,
  isBudgetNoticeKey,
  isBillingNoticeKey,
  isDepositReminderDay,
  isRecurringDismissKey,
  RECURRING_DISMISS_KEEP,
  isCategoryView,
  isReminderHour,
  isRoutineReminderHour,
  parseRoutineReminderChoices,
  parseInvestmentReminderHolds,
  parseGoalReminderHolds,
  parseReminderOffsets,
  parseSubcategoryMemory,
  DEFAULT_REMINDER_OFFSETS,
  type ReminderOffset,
  parseSummaryShortcutChoices,
  parseOnceHintsSeen,
  type OnceHintsSeen,
  parseWebLockCredential,
  type CategoryView,
  type InvestmentReminderHolds,
  type GoalReminderHolds,
  type ImportMemory,
  type ReminderHour,
  type RoutineReminderChoices,
  type RoutineReminderHour,
  type DepositReminderDay,
  type SubcategoryMemory,
  type SummaryShortcutChoices,
} from '@clarevo/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Preferências do Ciclo A2 guardadas só neste aparelho, por pessoa (chave com o identificador): lembretes e horário,
 * oferta de lembretes já mostrada, ocultar valores ao abrir, biometria ao abrir e, desde a D-087, os lembretes do dia a dia. Nada vai
 * para o servidor.
 * Ler ou gravar pode falhar (navegação privada, armazenamento cheio ou bloqueado): vale o padrão (tudo desligado) e a
 * cópia em memória enquanto o app estiver aberto. Na demonstração, fica só em memória (o identificador se repete depois
 * de recarregar a página; uma conta nova nunca herda a escolha de outra).
 */
export interface DevicePrefs {
  reminders: boolean;
  reminderHour: ReminderHour;
  /**
   * Quando o aviso das contas chega (D-135, item 7): "No dia" (0), "1 dia antes" (1) e "3 dias antes" (3), uma ou mais, pelo menos uma.
   * Padrão "1 dia antes", o de antes. Só neste aparelho, como o horário; nada vai para o servidor.
   */
  reminderOffsets: ReminderOffset[];
  /** A oferta "Quer receber um aviso no dia anterior ao vencimento?" já apareceu (uma vez por pessoa e aparelho). */
  reminderOffered: boolean;
  hideOnOpen: boolean;
  biometricLock: boolean;
  /** A oferta "Entrar com a biometria?" logo depois de entrar na conta já apareceu (uma vez por pessoa e aparelho, 16/11/2026). */
  biometricOffered: boolean;
  /**
   * "Pedir biometria ao abrir" na web (D-136): o identificador (base64url) da chave de acesso criada ao ligar a trava neste navegador, no
   * autenticador do próprio aparelho (lib/web-lock.web.ts). Só o identificador, que não é segredo nem dado da pessoa; nada vai para o
   * servidor. Sem ele, a trava da web fica desligada. No celular, fica vazio.
   */
  webLockCredential: string | null;
  /**
   * Última forma de pagamento escolhida em Anotar gasto ("dinheiro" ou o identificador de um cartão), só para abrir o formulário
   * já nela. Não é dado financeiro: nada vai para o servidor, e uma escolha que já não existe (cartão arquivado) é ignorada.
   */
  lastPayment: string | null;
  /**
   * Última conta de origem escolhida (D-043: "Saiu de", "Entrou em", "Foi para"), só para abrir os formulários já nela. Não é dado
   * financeiro: nada vai para o servidor, e uma escolha que já não existe ou foi arquivada é ignorada (chooseAccountId).
   */
  lastAccount: string | null;
  /**
   * "Agora não" no aviso de assinaturas (D-046): o dia (AAAA-MM-DD) até o qual o aviso fica escondido, hoje + 30 dias. Só neste
   * aparelho; não é dado financeiro e nada vai para o servidor. Vazio ou inválido: o aviso não está escondido.
   */
  subscriptionSnoozedUntil: string | null;
  /**
   * Memória das categorias de "Importar extrato ou fatura" (D-048) e, desde a D-086, de Anotar gasto e Registrar recebimento: palavras
   * da descrição (com o tipo na frente) → categoria que a pessoa escolheu da última vez. Só neste aparelho, como a memória das notas
   * fiscais; não é dado financeiro e nada vai para o servidor. No máximo 300 entradas.
   */
  importCategories: ImportMemory;
  /**
   * "Mostrar valores no widget" (D-052): desligada de início. O widget nativo só existe com o app nas lojas; até lá a escolha fica
   * guardada aqui, só neste aparelho (não é dado financeiro e nada vai para o servidor), e é a que o app lerá ao montar o conteúdo do
   * widget (`buildWidgetSnapshot`, no core). Separada de "Ocultar valores ao abrir": uma não muda a outra.
   */
  widgetShowValues: boolean;
  /**
   * Avisos de 80% do orçamento dispensados no card (D-054, CL-10), uma chave "AAAA-MM|Categoria" para cada categoria e mês
   * (`budgetNoticeKey`). O aviso volta no mês seguinte porque a chave é outra. Só neste aparelho; não é dado financeiro e nada vai
   * para o servidor. No máximo 120, os mais novos.
   */
  budgetNoticesDismissed: string[];
  /**
   * "Barras | Bolhas" em Análises › Categorias (D-059): a forma de mostrar o Pago por categoria. Barras de início (a comparação mais
   * precisa). Só neste aparelho, por pessoa; não é dado financeiro e nada vai para o servidor. Valor desconhecido volta às barras.
   */
  categoryView: CategoryView;
  /**
   * "Guardar quando entrar um valor extra" (D-078 F): a pessoa pediu para ser lembrada no Resumo quando entrar dinheiro a mais. Só
   * neste aparelho, como os lembretes de vencimento; não é dado financeiro e nada vai para o servidor.
   */
  extraSavingsReminder: boolean;
  /** "Agora não" no lembrete de valor extra: o mês (AAAA-MM) em que ele fica escondido. */
  extraSavingsDismissedMonth: string | null;
  /** O último mês (AAAA-MM) cuja comemoração "fechou dentro do orçamento" a pessoa já fechou neste aparelho. */
  budgetCelebratedMonth: string | null;
  /**
   * Lembretes do dia a dia (D-087): um interruptor por aviso (gastos do dia, recebimentos do mês, mapa do mês, uma semana sem anotar)
   * e o horário deles, separado do horário dos lembretes de vencimento. Só neste aparelho, como os lembretes de vencimento; não é dado
   * financeiro e nada vai para o servidor.
   */
  routineReminders: RoutineReminderChoices;
  routineReminderHour: RoutineReminderHour;
  /**
   * Lembretes do MEI (D-122): "DAS do mês" e "Declaração anual do MEI", desligados por padrão, ligados em "Seu negócio" e agendados no
   * horário dos lembretes do dia a dia, só com o tipo do negócio "MEI". Só neste aparelho; nada vai para o servidor.
   */
  meiReminders: MeiReminderChoices;
  /** Dia do lembrete para guardar para as metas (D-093), só neste aparelho. */
  depositReminderDay: DepositReminderDay;
  /**
   * "Agora não" na sugestão de atualizar a reserva com os registros (D-091 F): a média dispensada, em centavos. A sugestão volta
   * quando a média muda. Só neste aparelho; nada vai para o servidor.
   */
  reserveRefreshDismissed: number | null;
  /**
   * Revisão opcional do plano de aportes (D-103, item 14): o dia (AAAA-MM-DD) em que a pessoa abriu a tela do plano por último e o dia do
   * "Agora não" no convite "Faz 3 meses que você revisou o plano". Só neste aparelho; não é dado financeiro e nada vai para o servidor.
   */
  investmentPlanReviewedOn: string | null;
  investmentPlanReviewDismissedOn: string | null;
  /**
   * Convite para rever as metas (D-105): a data (AAAA-MM-DD) a partir da qual o convite volta, hoje + 3 meses depois de "Rever metas",
   * "Agora não" ou "Concluir revisão". Só neste aparelho; nada vai para o servidor. Vazio: vale a data da meta ativa mais antiga.
   */
  goalsReviewNextOn: string | null;
  /**
   * Adiar e pausar os lembretes dos investimentos (D-104, item 6), por tipo: a data até quando cada um está adiado ou pausado. Só neste
   * aparelho, como os interruptores dos lembretes; não é dado financeiro e nada vai para o servidor. Passa sozinho na data.
   */
  investmentReminderHolds: InvestmentReminderHolds;
  /**
   * Adiar e pausar o lembrete de guardar para as metas (D-135, item 5), como os dos investimentos: a data até quando ele está adiado ou
   * pausado. Só neste aparelho; nada vai para o servidor. Passa sozinho na data.
   */
  goalReminderHolds: GoalReminderHolds;
  /**
   * Subcategorias próprias (D-107), as escritas em "Outra" em Anotar gasto, por categoria (até 8 cada): voltam como opção nas próximas
   * vezes. Só neste aparelho, como a memória das categorias; não é dado financeiro e nada vai para o servidor.
   */
  subcategories: SubcategoryMemory;
  /**
   * O número principal da aba Investir (D-135, item 12): "Como no extrato" (o padrão: para quem não escolhe, nada muda) ou "Líquido
   * estimado, se resgatar hoje". Só neste aparelho; não é dado financeiro e nada vai para o servidor. Valor desconhecido volta ao padrão.
   */
  investmentMainValue: InvestmentMainValue;
  /**
   * "Organizar atalhos" do Resumo (D-135): os atalhos do cartão e a ordem deles, um por espaço (Pessoal, Família e Negócio). Sem a
   * chave do espaço, vale o cartão de sempre (Análises do mês, Calendário do mês e, no Pessoal, Investir). Só neste aparelho; não é dado
   * financeiro e nada vai para o servidor.
   */
  summaryShortcuts: SummaryShortcutChoices;
  /**
   * "Não sugerir de novo" na sugestão de gasto fixo depois de anotar um gasto (D-135, item 9): uma chave "<espaço>|<chave da descrição>"
   * por sugestão dispensada (`recurringDismissKey`). Só neste aparelho, como a memória das categorias; nada vai para o servidor. No
   * máximo 200, as mais novas.
   */
  recurringDismissed: string[];
  /**
   * O aviso do início da cobrança no Resumo (A11, D-138) dispensado em "Entendi": a chave do aviso (`billingStartNotice`, a fase e o dia do
   * início da cobrança). Com outro dia, o aviso volta. Só neste aparelho; nada vai para o servidor.
   */
  billingNoticeDismissed: string | null;
  /**
   * Texto de ajuda das primeiras vezes (D-139): em quantas aberturas do app cada dica já apareceu (`dicas-uma-vez.ts`). Só neste
   * aparelho; não é dado financeiro, não registra leitura e nada vai para o servidor.
   */
  hintsSeen: OnceHintsSeen;
}

export const DEFAULT_PREFS: DevicePrefs = {
  reminders: false,
  reminderHour: DEFAULT_REMINDER_HOUR,
  reminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
  reminderOffered: false,
  hideOnOpen: false,
  biometricLock: false,
  biometricOffered: false,
  webLockCredential: null,
  lastPayment: null,
  lastAccount: null,
  subscriptionSnoozedUntil: null,
  importCategories: {},
  widgetShowValues: DEFAULT_WIDGET_SHOW_VALUES,
  budgetNoticesDismissed: [],
  categoryView: DEFAULT_CATEGORY_VIEW,
  extraSavingsReminder: false,
  extraSavingsDismissedMonth: null,
  budgetCelebratedMonth: null,
  routineReminders: NO_ROUTINE_REMINDERS,
  routineReminderHour: DEFAULT_ROUTINE_REMINDER_HOUR,
  meiReminders: NO_MEI_REMINDERS,
  depositReminderDay: DEFAULT_DEPOSIT_REMINDER_DAY,
  reserveRefreshDismissed: null,
  investmentPlanReviewedOn: null,
  investmentPlanReviewDismissedOn: null,
  goalsReviewNextOn: null,
  investmentReminderHolds: {},
  goalReminderHolds: {},
  subcategories: {},
  investmentMainValue: DEFAULT_INVESTMENT_MAIN_VALUE,
  summaryShortcuts: {},
  recurringDismissed: [],
  billingNoticeDismissed: null,
  hintsSeen: {},
};

const PREFIX = 'clarevo.aparelho.v1.';

/** undefined: ainda lendo do aparelho. */
const memory = new Map<string, DevicePrefs>();
const loading = new Map<string, Promise<DevicePrefs>>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function parse(raw: string | null | undefined): DevicePrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof DevicePrefs, unknown>>;
    return {
      reminders: v.reminders === true,
      reminderHour: isReminderHour(v.reminderHour) ? v.reminderHour : DEFAULT_REMINDER_HOUR,
      reminderOffsets: parseReminderOffsets(v.reminderOffsets),
      reminderOffered: v.reminderOffered === true,
      hideOnOpen: v.hideOnOpen === true,
      biometricLock: v.biometricLock === true,
      biometricOffered: v.biometricOffered === true,
      webLockCredential: parseWebLockCredential(v.webLockCredential),
      lastPayment: typeof v.lastPayment === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v.lastPayment) ? v.lastPayment : null,
      lastAccount: typeof v.lastAccount === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v.lastAccount) ? v.lastAccount : null,
      subscriptionSnoozedUntil:
        typeof v.subscriptionSnoozedUntil === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.subscriptionSnoozedUntil) ? v.subscriptionSnoozedUntil : null,
      importCategories: parseMemory(v.importCategories),
      widgetShowValues: v.widgetShowValues === true,
      budgetNoticesDismissed: Array.isArray(v.budgetNoticesDismissed) ? v.budgetNoticesDismissed.filter(isBudgetNoticeKey).slice(-BUDGET_NOTICE_KEEP) : [],
      categoryView: isCategoryView(v.categoryView) ? v.categoryView : DEFAULT_CATEGORY_VIEW,
      extraSavingsReminder: v.extraSavingsReminder === true,
      extraSavingsDismissedMonth:
        typeof v.extraSavingsDismissedMonth === 'string' && /^\d{4}-\d{2}$/.test(v.extraSavingsDismissedMonth) ? v.extraSavingsDismissedMonth : null,
      budgetCelebratedMonth:
        typeof v.budgetCelebratedMonth === 'string' && /^\d{4}-\d{2}$/.test(v.budgetCelebratedMonth) ? v.budgetCelebratedMonth : null,
      routineReminders: parseRoutineReminderChoices(v.routineReminders),
      routineReminderHour: isRoutineReminderHour(v.routineReminderHour) ? v.routineReminderHour : DEFAULT_ROUTINE_REMINDER_HOUR,
      meiReminders: parseMeiReminderChoices(v.meiReminders),
      depositReminderDay: isDepositReminderDay(v.depositReminderDay) ? v.depositReminderDay : DEFAULT_DEPOSIT_REMINDER_DAY,
      reserveRefreshDismissed:
        typeof v.reserveRefreshDismissed === 'number' && Number.isSafeInteger(v.reserveRefreshDismissed) && v.reserveRefreshDismissed > 0 ? v.reserveRefreshDismissed : null,
      investmentPlanReviewedOn: isDay(v.investmentPlanReviewedOn) ? v.investmentPlanReviewedOn : null,
      investmentPlanReviewDismissedOn: isDay(v.investmentPlanReviewDismissedOn) ? v.investmentPlanReviewDismissedOn : null,
      goalsReviewNextOn: typeof v.goalsReviewNextOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.goalsReviewNextOn) ? v.goalsReviewNextOn : null,
      investmentReminderHolds: parseInvestmentReminderHolds(v.investmentReminderHolds),
      goalReminderHolds: parseGoalReminderHolds(v.goalReminderHolds),
      subcategories: parseSubcategoryMemory(v.subcategories),
      investmentMainValue: isInvestmentMainValue(v.investmentMainValue) ? v.investmentMainValue : DEFAULT_INVESTMENT_MAIN_VALUE,
      summaryShortcuts: parseSummaryShortcutChoices(v.summaryShortcuts),
      recurringDismissed: Array.isArray(v.recurringDismissed) ? v.recurringDismissed.filter(isRecurringDismissKey).slice(-RECURRING_DISMISS_KEEP) : [],
      billingNoticeDismissed: isBillingNoticeKey(v.billingNoticeDismissed) ? v.billingNoticeDismissed : null,
      hintsSeen: parseOnceHintsSeen(v.hintsSeen),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Um dia "AAAA-MM-DD" guardado pelo app. */
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A memória de categorias guardada: só texto curto para texto curto, no máximo 300 entradas. */
function parseMemory(value: unknown): ImportMemory {
  const out: ImportMemory = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [k, c] of Object.entries(value as Record<string, unknown>).slice(0, MEMORY_LIMIT)) {
    if (k.length > 0 && k.length <= 60 && typeof c === 'string' && c.length > 0 && c.length <= 40) out[k] = c;
  }
  return out;
}

function webStorage(): Storage | null {
  if (Platform.OS !== 'web') return null;
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Lê uma vez por pessoa; as leituras seguintes vêm da memória. */
export function loadPrefs(userId: string, persist: boolean): Promise<DevicePrefs> {
  const cached = memory.get(userId);
  if (cached) return Promise.resolve(cached);
  const pending = loading.get(userId);
  if (pending) return pending;
  const key = PREFIX + userId;
  const p = (async () => {
    let prefs = DEFAULT_PREFS;
    if (persist) {
      try {
        prefs = parse(Platform.OS === 'web' ? webStorage()?.getItem(key) : await AsyncStorage.getItem(key));
      } catch {
        prefs = DEFAULT_PREFS;
      }
    }
    // Uma escolha feita durante a leitura prevalece.
    const now = memory.get(userId) ?? prefs;
    memory.set(userId, now);
    loading.delete(userId);
    emit();
    return now;
  })();
  loading.set(userId, p);
  return p;
}

export function getPrefs(userId: string): DevicePrefs | undefined {
  return memory.get(userId);
}

/**
 * Na web, o que outra aba já gravou: duas abas abertas não podem desfazer a escolha uma da outra (revisão independente da D-136: a aba
 * aberta antes de ligar a trava gravava o objeto inteiro de quando abriu e desligava a trava sem aviso). Sem nada gravado, a memória.
 */
function storedOnWeb(userId: string): DevicePrefs | null {
  const raw = webStorage()?.getItem(PREFIX + userId);
  return raw ? parse(raw) : null;
}

export function updatePrefs(userId: string, patch: Partial<DevicePrefs>, persist: boolean): DevicePrefs {
  let base = memory.get(userId) ?? DEFAULT_PREFS;
  if (persist && Platform.OS === 'web') {
    try {
      base = storedOnWeb(userId) ?? base;
    } catch {
      // Sem armazenamento: vale a memória.
    }
  }
  const next = { ...base, ...patch };
  memory.set(userId, next);
  emit();
  if (persist) {
    const key = PREFIX + userId;
    const raw = JSON.stringify(next);
    try {
      if (Platform.OS === 'web') webStorage()?.setItem(key, raw);
      else AsyncStorage.setItem(key, raw).catch(() => {});
    } catch {
      // Sem armazenamento: vale enquanto o app estiver aberto.
    }
  }
  return next;
}

/** Esquece, neste aparelho, as preferências da pessoa (excluir a conta, D-058): a memória e o que foi gravado. */
export function forgetPrefs(userId: string): void {
  memory.delete(userId);
  loading.delete(userId);
  emit();
  const key = PREFIX + userId;
  try {
    if (Platform.OS === 'web') webStorage()?.removeItem(key);
    else AsyncStorage.removeItem(key).catch(() => {});
  } catch {
    // Sem armazenamento: nada a apagar.
  }
}

/**
 * Na web, a escolha feita em outra aba chega a esta (o evento `storage` só dispara nas outras abas): a memória acompanha, e a trava, os
 * lembretes e o resto leem o mesmo que foi gravado. Apagado em outra aba (sair ou excluir a conta), volta ao padrão.
 */
if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (e: StorageEvent) => {
    if (!e.key || !e.key.startsWith(PREFIX)) return;
    const userId = e.key.slice(PREFIX.length);
    if (!memory.has(userId)) return;
    memory.set(userId, e.newValue ? parse(e.newValue) : DEFAULT_PREFS);
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Preferências da pessoa; undefined enquanto a leitura do aparelho não terminou. */
export function useDevicePrefs(userId: string | undefined): DevicePrefs | undefined {
  return useSyncExternalStore(
    subscribe,
    () => (userId ? memory.get(userId) : undefined),
    () => (userId ? memory.get(userId) : undefined),
  );
}
