import { useNavigation, usePathname } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { guardWebLeave, type WebLeaveGuard } from '@/lib/web-leave';

/**
 * Sair de um formulário com alterações não salvas pede confirmação, por qualquer caminho: o "Voltar" do cabeçalho, o gesto e o botão do
 * sistema no celular (`usePreventRemove`) e, na web (QA de 04/12/2026, D-138), também o "voltar" do navegador e o gesto de voltar do
 * Android (`guardWebLeave`), com a mesma pergunta; fechar a aba ou recarregar pede a confirmação do navegador. Todos os formulários com
 * "Descartar o preenchimento?" passam por aqui (`useLeaveGuard` e os que montam o próprio diálogo).
 *
 * `active`: há alterações e a saída ainda não foi confirmada (`dirty && !leaveTo`). `ask(go)`: mostra a pergunta; `go` sai do jeito que a
 * pessoa pediu (a ação do roteador, ou uma entrada para trás no histórico do navegador), depois que ela confirma e a guarda sai.
 */
export function useDiscardGuard(active: boolean, ask: (go: () => void) => void) {
  const navigation = useNavigation();
  const askRef = useRef(ask);
  askRef.current = ask;
  // O endereço do formulário pelo roteador, guardado só com ele à vista (com outra tela por cima, `usePathname` é o dela).
  const pathname = usePathname();
  const formPath = useRef<string | null>(null);
  if (navigation.isFocused()) formPath.current = pathname;

  usePreventRemove(active, ({ data }) => {
    ask(() => navigation.dispatch(data.action));
  });

  const web = useRef<WebLeaveGuard | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !active) return;
    const guard = guardWebLeave({
      isFocused: () => navigation.isFocused(),
      path: () => formPath.current,
      onBack: (go) => askRef.current(go),
    });
    if (!guard) return;
    web.current = guard;
    // De volta à vista (a tela de cima fechou), a guarda se arma, se ainda não se armou, quando o navegador chegar ao endereço dele.
    const off = navigation.addListener('focus', () => guard.refresh());
    return () => {
      off();
      guard.release();
      if (web.current === guard) web.current = null;
    };
  }, [active, navigation]);

  // Depois de cada desenho: arma a guarda ou guarda o endereço da entrada do formulário (os parâmetros mudam, como o espaço da pílula
  // "Salvando em").
  useEffect(() => {
    web.current?.refresh();
  });
}
