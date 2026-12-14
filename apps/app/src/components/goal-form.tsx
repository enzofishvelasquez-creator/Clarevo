import {
  MORE_DETAILS_TEXT,
  GOALS_TEXT,
  GOAL_DEADLINE_SHORTCUTS,
  GOAL_ERROR_TEXT,
  GOAL_FIELD_ORDER,
  GOAL_NAME_MAX,
  GOAL_PRESETS,
  GOAL_PRESET_TEXT,
  MAX_RECORD_CENTS,
  UNCERTAIN_TEXT,
  centsToInput,
  charCount,
  deadlineShortcutMonth,
  formatBRL,
  formatMonthInputBR,
  goalErrorText,
  goalPresetById,
  goalPreview,
  maskMonthBR,
  organizeGoals,
  parseBRL,
  suggestGoalImage,
  validateGoalDraft,
  type Goal,
  type GoalDraft,
  type GoalField,
  type GoalFieldErrors,
  type GoalInput,
  type GoalMovement,
  type GoalType,
} from '@clarevo/core';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { CircleAlert } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View, type TextInput } from 'react-native';

import { formatMoneyText } from '@/components/calc/parts';
import { FormFooter } from '@/components/form-footer';
import { SuggestedImage } from '@/components/goal-image';
import { GoalPresetGrid, GoalPresetHint, GoalPresetReserve, type PresetChoice } from '@/components/goal-presets';
import { ContextPill, SubHeader } from '@/components/header';
import { useLeaveGuard } from '@/components/leave-guard';
import { MoneyTxt } from '@/components/money-text';
import { MoreDetails } from '@/components/more-details';
import { useSavedBefore } from '@/components/saved-before';
import { ChoiceGroup } from '@/components/series-parts';
import { Banner, Button, Card, Chip, LinkButton, Screen, TextField, Txt } from '@/components/ui';
import { flash } from '@/lib/flash';
import { guardedWrite } from '@/lib/guarded-write';
import { KEYBOARD_BEHAVIOR } from '@/lib/keyboard';
import { useCreateGoal, useGoalOperationKey, useGoals, useUpdateGoal } from '@/state/data';
import { useSession } from '@/state/session';
import { colors, fonts, radius, space } from '@/theme/tokens';

/** O que a rota /meta/nova pode trazer pronto (simulador, atalhos): tudo opcional, já em texto de campo. */
export interface GoalPrefill {
  goalType?: Extract<GoalType, 'objetivo' | 'oportunidade'>;
  /** Meta pronta escolhida antes de abrir (Metas vazio, D-092): marca a opção e mostra a dica. */
  preset?: Exclude<PresetChoice, null | 'outra' | 'reserva'>;
  name?: string;
  targetText?: string;
  targetMonthText?: string;
  initialText?: string;
  plannedText?: string;
}

export type GoalPrefillParams = Partial<
  Record<'tipo' | 'goalType' | 'modelo' | 'nome' | 'name' | 'valor' | 'targetText' | 'prazo' | 'targetMonthText' | 'inicial' | 'initialText' | 'mensal' | 'plannedText', string | string[]>
>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Centavos inteiros (como nos outros links) viram o texto do campo; texto de campo ("22.500,00") passa como está. */
function amountText(cents: string | undefined, text: string | undefined): string {
  if (cents !== undefined && /^\d{1,10}$/.test(cents)) {
    const n = Number(cents);
    if (n >= 1 && n <= MAX_RECORD_CENTS) return centsToInput(n);
  }
  const parsed = text === undefined ? null : parseBRL(text);
  return parsed !== null && parsed >= 1 && parsed <= MAX_RECORD_CENTS ? centsToInput(parsed) : '';
}

/**
 * Parâmetros de /meta/nova (todos opcionais, conferidos um a um; inválidos são ignorados, nada lança):
 * tipo=objetivo|oportunidade, modelo (uma meta pronta, como "moto"), nome, valor (centavos), prazo (MM/AAAA), inicial e mensal (centavos). Os nomes do rascunho do
 * core (goalType, name, targetText, targetMonthText, initialText, plannedText) também valem, com o valor em texto de campo,
 * para quem passa direto o resultado de simulationGoalPrefill.
 */
export function readGoalPrefill(params: GoalPrefillParams): GoalPrefill {
  const type = first(params.tipo) ?? first(params.goalType);
  const name = (first(params.nome) ?? first(params.name) ?? '').trim();
  const month = first(params.prazo) ?? first(params.targetMonthText) ?? '';
  // modelo: uma meta pronta (D-092); a reserva para imprevistos não, porque tem tela própria.
  const found = goalPresetById(first(params.modelo));
  const preset = found && found.id !== 'reserva' ? { id: found.id, name: found.name } : null;
  return {
    goalType: type === 'oportunidade' ? 'oportunidade' : type === 'objetivo' ? 'objetivo' : undefined,
    // Com nome no endereço, vale o nome: a meta pronta não é marcada (a dica poderia ser de outra meta).
    preset: preset && name === '' ? (preset.id as NonNullable<GoalPrefill['preset']>) : undefined,
    name: name !== '' && charCount(name) <= GOAL_NAME_MAX ? name : preset?.name,
    targetText: amountText(first(params.valor), first(params.targetText)),
    targetMonthText: /^\d{2}\/\d{4}$/.test(month) ? month : '',
    initialText: amountText(first(params.inicial), first(params.initialText)),
    plannedText: amountText(first(params.mensal), first(params.plannedText)),
  };
}

type Mode = { type: 'nova'; prefill: GoalPrefill } | { type: 'editar'; goal: Goal; movements: readonly GoalMovement[] };

/** A ordem dos campos nesta tela, para o foco ir ao primeiro erro: o valor já guardado fica em "Mais detalhes (opcional)", depois do plano
 * por mês (D-140). A reserva (reserve-form) tem outra ordem e usa a do núcleo. */
const FORM_FIELD_ORDER: GoalField[] = [...GOAL_FIELD_ORDER.filter((f) => f !== 'initialText'), 'initialText'];

const FIELD_OF_CODE: Partial<Record<string, GoalField>> = {
  nome_da_meta_invalido: 'name',
  valor_invalido: 'targetText',
  alvo_acima_do_limite: 'targetText',
  prazo_invalido: 'targetMonthText',
  plano_invalido: 'plannedText',
  saldo_inicial_invalido: 'initialText',
  data_invalida: 'initialText',
  data_futura: 'initialText',
};

/**
 * Nova meta e Editar meta (objetivo e reserva de oportunidade; a reserva para imprevistos usa /reserva): em "Nova meta", as
 * metas prontas (D-092) e a imagem que o nome puxa; tipo, nome, valor, prazo (opcional), quanto já tem guardado (só ao criar, vira o "já guardado ao criar") e quanto pretende
 * guardar por mês (opcional), com a prévia sem rendimento. Rascunho preservado em qualquer erro; a chave de operação
 * reconcilia um resultado incerto; nada de aviso ou animação antes de o servidor confirmar.
 */
export function GoalForm({ mode, contextId }: { mode: Mode; contextId: string }) {
  const { today } = useSession();
  const qc = useQueryClient();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  // Meta nova: a tentativa incerta fica na memória do app, para sair e voltar não duplicar (CL-03 e CL-19).
  const keys = useGoalOperationKey(mode.type === 'editar' ? undefined : 'meta:nova');
  const goal = mode.type === 'editar' ? mode.goal : null;
  const T = GOALS_TEXT.form;

  const [initial] = useState(() => {
    if (mode.type === 'editar') {
      const g = mode.goal;
      return {
        goalType: (g.goalType === 'oportunidade' ? 'oportunidade' : 'objetivo') as GoalType,
        name: g.name,
        targetText: centsToInput(g.targetCents),
        targetMonthText: g.targetMonth ? formatMonthInputBR(g.targetMonth) : '',
        initialText: '',
        plannedText: g.plannedMonthlyCents !== null ? centsToInput(g.plannedMonthlyCents) : '',
      };
    }
    const p = mode.prefill;
    return {
      goalType: (p.goalType ?? 'objetivo') as GoalType,
      name: p.name ?? '',
      targetText: p.targetText ?? '',
      targetMonthText: p.targetMonthText ?? '',
      initialText: p.initialText ?? '',
      plannedText: p.plannedText ?? '',
    };
  });
  const [goalType, setGoalType] = useState<GoalType>(initial.goalType);
  const [name, setName] = useState(initial.name);
  // Meta pronta escolhida na grade (D-092): só em "Nova meta". "outra" é o nome livre.
  const [presetChoice, setPresetChoice] = useState<PresetChoice>(mode.type === 'nova' ? (mode.prefill.preset ?? null) : null);
  const chosenPreset = presetChoice && presetChoice !== 'outra' ? goalPresetById(presetChoice) : null;
  // A reserva para imprevistos tem tela própria: fica fora da grade, como um caminho até ela, só para quem ainda não tem uma (e só depois
  // de carregar as metas, abaixo da grade, sem mexer nas opções).
  const goals = useGoals(mode.type === 'nova' ? contextId : undefined);
  const reservePreset = goals.data && organizeGoals(goals.data).reserve === null ? goalPresetById('reserva') : null;
  const presets = GOAL_PRESETS.filter((p) => p.id !== 'reserva');
  const [targetText, setTargetText] = useState(initial.targetText);
  const [targetMonthText, setTargetMonthText] = useState(initial.targetMonthText);
  const [typeHelpOpen, setTypeHelpOpen] = useState(false);
  const [initialText, setInitialText] = useState(initial.initialText);
  const [plannedText, setPlannedText] = useState(initial.plannedText);
  const [errors, setErrors] = useState<GoalFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const refs: Record<GoalField, React.RefObject<TextInput | null>> = {
    name: useRef<TextInput>(null),
    targetText: useRef<TextInput>(null),
    essentialBaseText: useRef<TextInput>(null),
    essentialMonthsText: useRef<TextInput>(null),
    targetMonthText: useRef<TextInput>(null),
    initialText: useRef<TextInput>(null),
    plannedText: useRef<TextInput>(null),
  };

  const dirty =
    goalType !== initial.goalType ||
    name !== initial.name ||
    targetText !== initial.targetText ||
    targetMonthText !== initial.targetMonthText ||
    initialText !== initial.initialText ||
    plannedText !== initial.plannedText;
  const guard = useLeaveGuard(dirty && !busy, goal ? `/meta/${goal.id}` : '/metas');

  const draft: GoalDraft = {
    goalType,
    name,
    targetText,
    essentialBaseText: '',
    essentialMonthsText: '',
    essentialBaseSource: 'informado',
    targetMonthText,
    initialText: goal ? '' : initialText,
    plannedText,
  };
  const checked = validateGoalDraft(draft, today, { mode: goal ? 'editar' : 'criar', originalTargetMonth: goal?.targetMonth ?? null });
  const preview =
    checked.ok && checked.input.targetCents !== null
      ? goalPreview(
          {
            targetCents: checked.input.targetCents,
            savedCents: goal ? goal.savedCents : (checked.input.initialCents ?? 0),
            targetMonth: checked.input.targetMonth,
            plannedMonthlyCents: checked.input.plannedMonthlyCents,
          },
          today,
          mode.type === 'editar' ? mode.movements : [],
        )
      : null;

  // "Esta meta já tinha sido salva. Criar outra igual?" (CL-03 e CL-19): uma tentativa de visita anterior achada gravada não conclui
  // sozinha. O aviso sai da tela quando o preenchimento muda.
  const watchKey = JSON.stringify(draft);
  const savedBefore = useSavedBefore<{ key: string; snapshot: string; goalId: string }>(
    'meta',
    watchKey,
    {
      onView: (saved) => {
        keys.settled();
        guard.leave(() => router.replace(`/meta/${saved.goalId}`));
      },
      onAnother: (saved) => {
        keys.release(saved);
        submit();
      },
    },
    busy,
  );

  const clear = (field: GoalField) => {
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function submit() {
    if (busy) return;
    const v = validateGoalDraft(draft, today, { mode: goal ? 'editar' : 'criar', originalTargetMonth: goal?.targetMonth ?? null });
    if (!v.ok) {
      setErrors(v.errors);
      setError(null);
      const firstField = FORM_FIELD_ORDER.find((f) => v.errors[f]);
      if (firstField) refs[firstField].current?.focus();
      return;
    }
    setErrors({});
    setError(null);
    setConflict(false);
    setBusy(true);
    try {
      const { initialCents: _initialCents, initialOn: _initialOn, ...rest } = v.input;
      const changes: GoalInput = rest;
      const r = await guardedWrite(
        keys,
        JSON.stringify([goal?.id ?? null, goal?.version ?? 0, v.input]),
        (key) => (goal ? update.mutateAsync({ key, id: goal.id, version: goal.version, input: changes }) : create.mutateAsync({ key, contextId, input: v.input })),
        (s) => (goal ? s.action === 'alterar_meta' && s.goalId === goal.id : s.action === 'criar_meta'),
      );
      if (r.status === 'ok') {
        flash.set(goal ? T.saved : T.created);
        const id = r.value.goal.id;
        guard.leave(() => (goal ? (router.canGoBack() ? router.back() : router.replace(`/meta/${id}`)) : router.replace(`/meta/${id}`)));
        return;
      }
      if (r.status === 'saved_before') {
        // Uma meta de visita anterior foi gravada: a pessoa escolhe entre ver a meta e criar outra igual.
        savedBefore.show(r.saved, watchKey);
        return;
      }
      if (r.status === 'reconciled') {
        // A tentativa anterior tinha sido gravada: os dados já foram recarregados. Mostrar como concluído.
        flash.set(goal ? T.saved : T.created);
        const id = r.saved.goalId || goal?.id;
        guard.leave(() => (id ? router.replace(`/meta/${id}`) : router.dismissTo('/metas')));
        return;
      }
      if (r.status === 'refused') {
        if (r.code === 'versao_desatualizada' && goal) {
          // Recarrega a meta e mostra o que mudou, sem perder o preenchimento.
          await qc.refetchQueries({ queryKey: ['goals', 'one', goal.id] });
          setConflict(true);
          return;
        }
        const field = FIELD_OF_CODE[r.code];
        if (field) {
          setErrors({ [field]: goalErrorText(r.code) });
          refs[field].current?.focus();
          return;
        }
        if (r.code === 'nao_encontrado') qc.invalidateQueries({ queryKey: ['goals'] });
        setError(goalErrorText(r.code));
        return;
      }
      setError(UNCERTAIN_TEXT.metas);
    } finally {
      setBusy(false);
    }
  }

  const choosePreset = (choice: Exclude<PresetChoice, null>) => {
    clear('name');
    setPresetChoice(choice);
    if (choice === 'outra') {
      setName('');
      refs.name.current?.focus();
      return;
    }
    const p = goalPresetById(choice);
    if (p) {
      setName(p.name);
      setGoalType('objetivo');
    }
  };
  const previewKey = mode.type === 'nova' && name.trim() !== '' ? suggestGoalImage(name, goalType) : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={KEYBOARD_BEHAVIOR}>
      <SubHeader title={goal ? T.editTitle : T.newTitle} onBack={guard.requestCancel} right={<ContextPill label="Salvando em Pessoal" />} />
      <Screen contentStyle={styles.body}>
        {savedBefore.banner}
        {conflict && goal ? (
          <Banner tone="erro" icon={CircleAlert}>
            <Txt variant="label" color={colors.error}>
              {GOAL_ERROR_TEXT.versao_desatualizada}
            </Txt>
            <MoneyTxt variant="caption">{`Como está agora: ${goal.name} · ${formatBRL(goal.targetCents)}`}</MoneyTxt>
            <Txt variant="caption">Seu preenchimento foi mantido abaixo.</Txt>
            <Button label="Usar o que preenchi" tone="soft" onPress={submit} />
            <Button label="Descartar minhas alterações" tone="ghost" onPress={() => guard.leave(() => (router.canGoBack() ? router.back() : router.replace(`/meta/${goal.id}`)))} />
          </Banner>
        ) : null}

        {mode.type === 'nova' ? (
          <Card style={{ gap: space[3] }}>
            <Txt variant="title" accessibilityRole="header" aria-level={2}>
              {GOAL_PRESET_TEXT.title}
            </Txt>
            <GoalPresetGrid presets={presets} choice={presetChoice} onChoose={choosePreset} />
            {reservePreset ? <GoalPresetReserve preset={reservePreset} /> : null}
          </Card>
        ) : null}

        <Card style={{ gap: space[4] }}>
          {previewKey ? (
            <View style={{ gap: space[1] }}>
              <SuggestedImage imageKey={previewKey} style={styles.preview} />
              <Txt variant="caption" color={colors.textSecondary}>
                {GOAL_PRESET_TEXT.imageCaption}
              </Txt>
            </View>
          ) : null}

          <TextField
            ref={refs.name}
            label={T.nameLabel}
            hint={T.nameHint}
            value={name}
            onChangeText={(t) => {
              setName(t);
              clear('name');
              // A meta pronta deixa de valer quando o nome passa a falar de outra coisa (a dica seria de outra meta).
              if (chosenPreset && (t.trim() === '' || suggestGoalImage(t, goalType) !== chosenPreset.image)) setPresetChoice(null);
            }}
            maxLength={GOAL_NAME_MAX}
            error={errors.name}
            returnKeyType="next"
            onSubmitEditing={() => refs.targetText.current?.focus()}
          />

          {chosenPreset ? <GoalPresetHint preset={chosenPreset} /> : null}

          <TextField
            ref={refs.targetText}
            label={T.targetLabel}
            prefix="R$"
            large
            placeholder="0,00"
            keyboardType="decimal-pad"
            inputMode="decimal"
            value={targetText}
            onChangeText={(t) => {
              setTargetText(t);
              clear('targetText');
            }}
            onBlur={() => setTargetText(formatMoneyText(targetText))}
            error={errors.targetText}
          />

          <TextField
            ref={refs.targetMonthText}
            label={T.deadlineLabel}
            placeholder="MM/AAAA"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={7}
            value={targetMonthText}
            onChangeText={(t) => {
              setTargetMonthText(maskMonthBR(t));
              clear('targetMonthText');
            }}
            error={errors.targetMonthText}
          />
          {/* Atalhos de prazo (D-093): o mês de hoje mais 6, 12, 24 ou 60 meses, editável no campo. */}
          <View style={styles.shortcuts} accessibilityRole="radiogroup" accessibilityLabel={T.deadlineShortcuts}>
            {GOAL_DEADLINE_SHORTCUTS.map((s) => {
              const text = formatMonthInputBR(deadlineShortcutMonth(today, s.months));
              return (
                <Chip
                  key={s.months}
                  compact
                  label={s.label}
                  selected={targetMonthText === text}
                  accessibilityLabel={`${s.label}: até ${text}`}
                  onPress={() => {
                    setTargetMonthText(text);
                    clear('targetMonthText');
                  }}
                />
              );
            })}
          </View>

          <TextField
            ref={refs.plannedText}
            label={T.plannedLabel}
            prefix="R$"
            placeholder="0,00"
            keyboardType="decimal-pad"
            inputMode="decimal"
            value={plannedText}
            onChangeText={(t) => {
              setPlannedText(t);
              clear('plannedText');
            }}
            onBlur={() => setPlannedText(formatMoneyText(plannedText))}
            error={errors.plannedText}
          />

          {preview ? (
            <MoneyTxt variant="label" style={{ fontFamily: fonts.bold }} accessibilityLiveRegion="polite">
              {preview}
            </MoneyTxt>
          ) : null}

          {/* D-140 (princípio 7 do estudo docs/54): o tipo de meta ("Reserva de oportunidade" é pouco conhecido, D-093) e o valor já guardado
              ficam em "Mais detalhes (opcional)". Abre sozinho com outro tipo, com valor já guardado preenchido ou com erro nele. */}
          <MoreDetails
            contents={goal ? MORE_DETAILS_TEXT.goalEdit : MORE_DETAILS_TEXT.goalNew}
            forceOpen={goalType !== 'objetivo' || initialText.trim() !== '' || Boolean(errors.initialText)}
            errorTarget={errors.initialText ? refs.initialText : null}>
            <View style={{ gap: space[1] }}>
              <ChoiceGroup label={T.typeLabel} hint={goalType === 'oportunidade' ? T.opportunityHint : undefined}>
                <Chip label={T.typeObjective} selected={goalType === 'objetivo'} onPress={() => setGoalType('objetivo')} />
                <Chip label={T.typeOpportunity} selected={goalType === 'oportunidade'} onPress={() => setGoalType('oportunidade')} />
              </ChoiceGroup>
              <LinkButton
                label={T.typeHelp}
                style={styles.inlineLink}
                accessibilityState={{ expanded: typeHelpOpen }}
                aria-expanded={typeHelpOpen}
                onPress={() => setTypeHelpOpen((o) => !o)}
              />
              {typeHelpOpen ? (
                <Txt variant="label" color={colors.textSecondary}>
                  {T.typeHelpBody}
                </Txt>
              ) : null}
            </View>
            {goal ? null : (
              <TextField
                ref={refs.initialText}
                label={T.initialLabel}
                prefix="R$"
                placeholder="0,00"
                keyboardType="decimal-pad"
                inputMode="decimal"
                value={initialText}
                onChangeText={(t) => {
                  setInitialText(t);
                  clear('initialText');
                }}
                onBlur={() => setInitialText(formatMoneyText(initialText))}
                error={errors.initialText}
              />
            )}
          </MoreDetails>
        </Card>
      </Screen>

      <FormFooter error={error} onCancel={guard.requestCancel} submitLabel={goal ? T.save : T.create} busy={busy} onSubmit={submit} />
      {guard.dialog}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: space[5], gap: space[4], paddingBottom: space[6] },
  preview: { height: 120, width: '100%', borderRadius: radius.md },
  inlineLink: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: -space[2] },
});
