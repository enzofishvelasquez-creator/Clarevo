import {
  isChoosableExpenseCategory,
  DESCRIPTION_MAX,
  INSTALLMENT_NATURES,
  MAX_RECORD_CENTS,
  charCount,
  isValidIsoDate,
  isValidIsoMonth,
  monthOf,
} from '@clarevo/core';
import { useLocalSearchParams } from 'expo-router';

import { FormSpaceWaiting } from '@/components/form-space-parts';
import { SeriesForm, type SeriesPrefill } from '@/components/series-form';
import { useFormSpace } from '@/state/form-space';

/**
 * Parâmetros da rota (todos opcionais): tipo=mensal|parcelada|anual, descricao, valor (centavos), categoria,
 * dia (1 a 31), inicio (AAAA-MM), vencimento (AAAA-MM-DD, vira dia e primeiro mês quando dia e inicio faltam)
 * gasto (AAAA-MM-DD, data do gasto anotado em "Tornar gasto fixo") e origem=digitado (o preenchimento veio do que a
 * pessoa digitou em "Anotar conta a pagar": sair sem salvar pede confirmação) ou origem=registro (veio de "Cadastrar parcelamento" em
 * Anotar gasto, D-107: depois de salvar, volta para lá). espaco=pessoal|familia|negocio: o espaço do formulário de onde a pessoa veio
 * (D-133, 30/11/2026; sem ele, o das telas).
 * Conta do ano: parcelas (1 a 12; 1 = cota única), mes (1 a 12), ano (primeiro ano, AAAA), modo=fixo|variavel,
 * apos (rótulo do último ano da conta do ano encerrada em "Mudar a forma de pagamento") e inicio-minimo (AAAA-MM, o mês
 * seguinte ao último vencimento dela: a nova não começa antes).
 * Parcelamento (tipo=parcelada, como em "Anotar como parcelamento" da calculadora): parcelas (total de parcelas, 2 a
 * 480) e natureza=compra_parcelada|financiamento|outro_parcelamento (o tipo do parcelamento).
 */
type Params = {
  tipo?: string;
  parcelas?: string;
  mes?: string;
  ano?: string;
  modo?: string;
  apos?: string;
  'inicio-minimo'?: string;
  descricao?: string;
  valor?: string;
  categoria?: string;
  dia?: string;
  inicio?: string;
  vencimento?: string;
  gasto?: string;
  origem?: string;
  natureza?: string;
  espaco?: string;
};

/**
 * Só entram valores válidos, campo a campo. installmentTotal (total de parcelas) e nature (tipo do parcelamento) só
 * valem no parcelamento.
 */
function prefillFrom(p: Params): SeriesPrefill | undefined {
  const out: SeriesPrefill = {};
  const description = typeof p.descricao === 'string' ? p.descricao.trim() : '';
  if (description && charCount(description) <= DESCRIPTION_MAX) out.description = description;
  if (typeof p.valor === 'string' && /^\d{1,9}$/.test(p.valor)) {
    const cents = Number(p.valor);
    if (cents >= 1 && cents <= MAX_RECORD_CENTS) out.amountCents = cents;
  }
  if (isChoosableExpenseCategory(p.categoria)) out.category = p.categoria;
  if (typeof p.vencimento === 'string' && isValidIsoDate(p.vencimento)) {
    out.dueDay = Number(p.vencimento.slice(8, 10));
    out.firstMonth = monthOf(p.vencimento);
  }
  if (typeof p.dia === 'string' && /^\d{1,2}$/.test(p.dia) && Number(p.dia) >= 1 && Number(p.dia) <= 31) out.dueDay = Number(p.dia);
  if (typeof p.inicio === 'string' && isValidIsoMonth(p.inicio)) out.firstMonth = p.inicio;
  if (typeof p.gasto === 'string' && isValidIsoDate(p.gasto)) out.basedOn = p.gasto;
  const int = (v: string | undefined, min: number, max: number) =>
    typeof v === 'string' && /^\d{1,4}$/.test(v) && Number(v) >= min && Number(v) <= max ? Number(v) : undefined;
  if (p.tipo === 'parcelada') {
    const total = int(p.parcelas, 2, 480);
    if (total !== undefined) out.installmentTotal = total;
    const nature = INSTALLMENT_NATURES.find((n) => n === p.natureza);
    if (nature !== undefined) out.nature = nature;
  } else {
    const parts = int(p.parcelas, 1, 12);
    if (parts !== undefined) out.partsPerYear = parts;
  }
  const month = int(p.mes, 1, 12);
  if (month !== undefined) out.month = month;
  const year = int(p.ano, 2000, 2200);
  if (year !== undefined) out.startYear = year;
  if (p.modo === 'fixo' || p.modo === 'variavel') out.amountMode = p.modo;
  if (typeof p.apos === 'string' && /^\d{4}(\/\d{4})?$/.test(p.apos)) out.endedYear = p.apos;
  const notBefore = p['inicio-minimo'];
  if (typeof notBefore === 'string' && isValidIsoMonth(notBefore)) out.notBefore = notBefore;
  return Object.keys(out).length > 0 ? out : undefined;
}

export default function NovoGastoFixo() {
  const params = useLocalSearchParams<Params>();
  // A pílula troca só este formulário (D-133, 30/11/2026).
  const { space, control, loadFailed, retry } = useFormSpace(params.espaco);
  if (!space) {
    const title = params.tipo === 'parcelada' ? 'Novo parcelamento' : params.tipo === 'anual' ? 'Nova conta do ano' : 'Novo gasto fixo';
    return <FormSpaceWaiting title={title} failed={loadFailed} onRetry={retry} />;
  }
  const prefill = prefillFrom(params);
  return (
    <SeriesForm
      kind={params.tipo === 'parcelada' ? 'parcelada' : params.tipo === 'anual' ? 'anual' : 'mensal'}
      prefill={prefill}
      typed={(params.origem === 'digitado' || params.origem === 'registro') && prefill !== undefined}
      backToRecord={params.origem === 'registro'}
      space={space}
      spaceControl={control}
    />
  );
}
