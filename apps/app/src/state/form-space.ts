import { SPACE_TEXT, contextName, formSpaceCreatedSwitches, formSpaceFor, formSpaceParam, type CreatableSpace } from '@clarevo/core';
import { useEffect, useState } from 'react';

import { useAccessCanWrite } from '@/state/access';
import { useBusiness } from '@/state/business';
import { useView, useWorkOf, type SpaceKind, type WorkSpace } from '@/state/data';
import { useFamily } from '@/state/family';

/** O espaço de um formulário que cria um registro novo e a troca dele, para a pílula "Salvando em ..." (D-133, 30/11/2026). */
export interface FormSpaceControl {
  /** O espaço do formulário agora (o que está na tela; com uma troca em andamento, ainda o de antes). */
  current: SpaceKind;
  /** Passa o formulário para outro espaço: as categorias, as contas e os cartões mudam; o que foi digitado fica. O espaço de agora cancela uma troca em andamento. */
  choose: (kind: SpaceKind) => void;
  /** "Criar um espaço" pela folha: ao voltar com o espaço criado, o formulário passa para ele (só se a pessoa anota nele). */
  create: (kind: CreatableSpace) => void;
  /**
   * O acesso da conta (fora de só ver e exportar), e não o papel no espaço de agora: a folha "Onde salvar" já oferece só os espaços em
   * que a pessoa anota. Sem isso, a pílula fica fixa.
   */
  canWrite: boolean;
  /** A troca não deu certo (as contas do espaço escolhido não chegaram): o formulário continua no espaço de antes e a pílula tenta de novo. */
  failed: boolean;
  /** O espaço escolhido que ainda carrega ("Abrindo Sacolé da Maria…"): o formulário continua no de antes, e "Salvar" espera. */
  pending: { kind: SpaceKind; name: string } | null;
  /** O espaço criado pela folha já está no formulário: o aviso fica aqui, e não em outra tela depois. */
  createdNotice: string | null;
}

export interface FormSpace {
  space: WorkSpace | undefined;
  control: FormSpaceControl | undefined;
  /** No primeiro carregamento, o espaço pedido não abriu (as contas dele ou a leitura do negócio e da Família falharam): erro com "Tentar de novo". */
  loadFailed: boolean;
  retry: () => void;
}

/** A leitura do negócio ou da Família ainda não chegou (ou falhou): o espaço pedido espera, sem cair no Pessoal antes da hora. */
type Pendable = { isPending: boolean; isError: boolean; fetchStatus: string };
const unknown = (q: Pendable) => q.isError || (q.isPending && q.fetchStatus !== 'idle');

/**
 * O espaço de um formulário que cria um registro novo (Anotar gasto, Registrar recebimento, Anotar conta a pagar e os gastos fixos;
 * D-133, retorno da Elis). Começa no espaço pedido pelo endereço (`?espaco=negocio`, do atalho "Anotar no negócio" ou de outro formulário
 * que leva o que foi digitado) ou no espaço das telas, e muda só neste formulário pela pílula: as telas de trás continuam no espaço delas.
 * - Só num espaço em que a pessoa anota (`formSpaceFor`): um espaço que ela não tem (um negócio encerrado) ou em que só vê (leitor) vira o
 *   Pessoal, também quando as telas estão numa Família só para ver e um atalho abre o formulário.
 * - Enquanto o espaço escolhido carrega (as contas dele), o formulário continua no anterior, sem desmontar, para nada do que foi digitado
 *   sumir; `pending` faz a pílula dizer "Abrindo ..." e o "Salvar" esperar. Escolher o espaço de agora cancela a troca.
 * - Se a leitura falhar, ele fica no anterior e `failed` avisa; escolher de novo lê de novo. No primeiro carregamento, sem espaço anterior,
 *   `loadFailed` e `retry` mostram o erro com "Tentar de novo" (nunca o carregando sem fim).
 * - "Criar um espaço" pela folha espera o espaço novo aparecer (a pessoa volta da criação) e passa para ele, com o aviso no formulário.
 */
export function useFormSpace(param: unknown): FormSpace {
  const { space: viewKind } = useView();
  const family = useFamily();
  const business = useBusiness();
  const accessCanWrite = useAccessCanWrite();
  const [wanted, setWanted] = useState<SpaceKind>(() => formSpaceParam(param) ?? viewKind);
  const [waiting, setWaiting] = useState<CreatableSpace | null>(null);
  const [failed, setFailed] = useState(false);
  const [created, setCreated] = useState<CreatableSpace | null>(null);
  const famState = family.data ?? (unknown(family) ? undefined : null);
  const bizState = business.data ?? (unknown(business) ? undefined : null);
  const resolved = formSpaceFor(wanted, famState, bizState);
  const kind: SpaceKind = resolved ?? wanted;
  const target = useWorkOf(kind);
  // useWorkOf devolve o Pessoal enquanto a Família ou o negócio não chegou: só vale o espaço do tipo pedido.
  const ready = resolved !== null && target.data && target.data.contextKind === kind ? target.data : undefined;
  const [shown, setShown] = useState<WorkSpace | undefined>(ready);
  useEffect(() => {
    if (ready) setShown(ready);
  }, [ready]);
  const space = ready ?? shown;

  // As contas do espaço escolhido não chegaram: volta ao espaço que está na tela, com o aviso. Enquanto a leitura repete (pedir o mesmo
  // espaço de novo pela pílula), espera o resultado.
  const stuck = target.isError && !target.isFetching && !ready && shown !== undefined && shown.contextKind !== kind;
  useEffect(() => {
    if (!stuck || !shown) return;
    setWanted(shown.contextKind);
    setFailed(true);
    setCreated(null);
  }, [stuck, shown]);

  // O espaço criado pela folha apareceu (a pessoa voltou da criação): o formulário passa para ele, se a pessoa anota nele.
  const appeared = waiting !== null && (waiting === 'familia' ? Boolean(family.data) : Boolean(business.data));
  useEffect(() => {
    if (!appeared || !waiting) return;
    setWaiting(null);
    if (!formSpaceCreatedSwitches(waiting, famState, bizState)) return;
    setWanted(waiting);
    setFailed(false);
    setCreated(waiting);
  }, [appeared, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (k: SpaceKind) => (k === 'negocio' ? contextName('negocio', business.data?.name) : contextName(k));
  const pending = space && kind !== space.contextKind ? { kind, name: nameOf(kind) } : null;
  const createdNotice = created && space?.contextKind === created ? SPACE_TEXT.createdHere(created, business.data?.name ?? '') : null;

  const control: FormSpaceControl | undefined = space
    ? {
        current: space.contextKind,
        choose: (k) => {
          setWaiting(null);
          setFailed(false);
          setCreated(null);
          setWanted(k);
        },
        create: (k) => setWaiting(k),
        canWrite: accessCanWrite,
        failed,
        pending,
        createdNotice,
      }
    : undefined;
  // Sem espaço na tela ainda: a leitura do negócio ou da Família falhou (o espaço pedido não se resolve) ou as contas dele falharam.
  const otherQuery = wanted === 'familia' ? family : wanted === 'negocio' ? business : null;
  const otherFailed = resolved === null && otherQuery !== null && otherQuery.isError;
  const loadFailed = !space && (otherFailed || (target.isError && !target.isFetching));
  const retry = () => {
    if (otherFailed && otherQuery) void otherQuery.refetch();
    else void target.refetch();
  };
  return { space, control, loadFailed, retry };
}
