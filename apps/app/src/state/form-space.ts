import { formSpaceParam, type CreatableSpace } from '@clarevo/core';
import { useEffect, useState } from 'react';

import { useBusiness } from '@/state/business';
import { useView, useWorkOf, type SpaceKind, type WorkSpace } from '@/state/data';
import { useFamily } from '@/state/family';

/** O espaço de um formulário que cria um registro novo e a troca dele, para a pílula "Salvando em ..." (decisão de 27/11/2026). */
export interface FormSpaceControl {
  /** O espaço do formulário agora. */
  current: SpaceKind;
  /** Passa o formulário para outro espaço: as categorias, as contas e os cartões mudam; o que foi digitado fica. */
  choose: (kind: SpaceKind) => void;
  /** "Criar um espaço" pela folha: ao voltar com o espaço criado, o formulário passa para ele. */
  create: (kind: CreatableSpace) => void;
  /** O formulário anota no espaço de agora (fora de só ver e exportar e de quem só vê): sem isso, a pílula fica fixa. */
  canWrite: boolean;
  /** A troca não deu certo (as contas do espaço escolhido não chegaram): o formulário continua no espaço de antes. */
  failed: boolean;
}

/**
 * O espaço de um formulário que cria um registro novo (Anotar gasto, Registrar recebimento, Anotar conta a pagar e os gastos fixos;
 * decisão de 27/11/2026, retorno da Elis). Começa no espaço pedido pelo endereço (`?espaco=negocio`, do atalho "Anotar no negócio" ou de
 * outro formulário que leva o que foi digitado) ou no espaço das telas, e muda só neste formulário pela pílula: as telas de trás continuam
 * no espaço delas. Enquanto o espaço escolhido carrega (as contas dele), o formulário continua no anterior, sem desmontar, para nada do que
 * foi digitado sumir; se a leitura falhar, ele fica no anterior e `failed` avisa. Um espaço pedido que a pessoa não tem (um negócio
 * encerrado) vira o Pessoal. "Criar um espaço" pela folha espera o espaço novo aparecer (a pessoa volta da criação) e passa para ele.
 */
export function useFormSpace(param: unknown): { space: WorkSpace | undefined; control: FormSpaceControl | undefined } {
  const { space: viewKind } = useView();
  const family = useFamily();
  const business = useBusiness();
  const [wanted, setWanted] = useState<SpaceKind>(() => formSpaceParam(param) ?? viewKind);
  const [waiting, setWaiting] = useState<CreatableSpace | null>(null);
  const [failed, setFailed] = useState(false);
  const hasFamily = Boolean(family.data);
  const hasBusiness = Boolean(business.data);
  const has = (k: SpaceKind) => k === 'pessoal' || (k === 'familia' ? hasFamily : hasBusiness);
  // Enquanto a leitura da Família ou do negócio não chegou, o pedido espera (sem cair no Pessoal antes da hora).
  const known = (k: SpaceKind) =>
    k === 'pessoal' || (k === 'familia' ? !family.isPending || family.fetchStatus === 'idle' : !business.isPending || business.fetchStatus === 'idle');
  const kind: SpaceKind = has(wanted) ? wanted : known(wanted) ? 'pessoal' : wanted;
  const target = useWorkOf(kind);
  // useWorkOf devolve o Pessoal enquanto a Família ou o negócio não chegou: só vale o espaço do tipo pedido.
  const ready = target.data && target.data.contextKind === kind ? target.data : undefined;
  const [shown, setShown] = useState<WorkSpace | undefined>(ready);
  useEffect(() => {
    if (ready) setShown(ready);
  }, [ready]);
  const space = ready ?? shown;

  // As contas do espaço escolhido não chegaram: volta ao espaço que está na tela, com o aviso.
  const stuck = target.isError && !ready && shown !== undefined && shown.contextKind !== kind;
  useEffect(() => {
    if (!stuck || !shown) return;
    setWanted(shown.contextKind);
    setFailed(true);
  }, [stuck, shown]);

  // O espaço criado pela folha apareceu (a pessoa voltou da criação): o formulário passa para ele.
  const created = waiting !== null && (waiting === 'familia' ? hasFamily : hasBusiness);
  useEffect(() => {
    if (!created || !waiting) return;
    setWanted(waiting);
    setWaiting(null);
    setFailed(false);
  }, [created, waiting]);

  const control: FormSpaceControl | undefined = space
    ? {
        current: space.contextKind,
        choose: (k) => {
          setWaiting(null);
          setFailed(false);
          setWanted(k);
        },
        create: (k) => setWaiting(k),
        canWrite: space.canWrite,
        failed,
      }
    : undefined;
  return { space, control };
}
