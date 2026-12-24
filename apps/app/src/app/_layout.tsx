// Manrope em subconjunto Latin (português do Brasil), gerado de @expo-google-fonts/manrope por `scripts/gerar-fontes.js`: cinco
// arquivos de 34 KB no lugar de cinco de 97 KB (D-063 item 2, docs/19). O pacote continua instalado, mas não é importado. Só os
// pesos usados (`fonts` em theme/tokens.ts). `packages/core/test/fontes.test.ts` confere que todo caractere dos textos está neles.
import { pathFromAppLink, sessionEndAfterDeletion, signupEntryFrom } from '@clarevo/core';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Appearance, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccessLog } from '@/components/access-log';
import { DeviceFeatures } from '@/components/device-features';
import { DesktopNav } from '@/components/desktop-nav';
import { FormPanel, NavScrim, isPanelPath, isPanelRoute } from '@/components/form-panel';
import { BrowseTabBar } from '@/components/tab-bar';
import { LegalGate } from '@/components/legal-gate';
import { StoreWarmup } from '@/components/store-warmup';
import { rememberChosenPlanFromLocation } from '@/lib/chosen-plan';
import { initCrashReport } from '@/lib/crash-report';
import { useWideLayout } from '@/lib/layout';
import { forgetDevice } from '@/lib/device-forget';
import { afterLogin, deletedAccountIntent, firstStepTarget, restoreTarget, signOutIntent, signupEntryTarget } from '@/lib/nav';
import { installWebLeave } from '@/lib/web-leave';
import { SessionProvider, takeInitialLink, useSession } from '@/state/session';
import { SpaceStatusContext, type SpaceStatus } from '@/state/space-status';
import { ViewProvider } from '@/state/view';
import { colors, colorScheme, fonts } from '@/theme/tokens';

// Relatório de falhas (D-093): só no celular e só com o endereço do projeto nas variáveis do EAS; antes de tudo, para pegar falhas do começo.
initCrashReport();

// Rede de segurança (teste com pessoas, 16/11/2026): uma falha ao desenhar qualquer tela mostra "Algo deu errado nesta tela." com "Tentar
// de novo", "Voltar ao Resumo" e "Enviar um problema", e vai para o relatório de falhas (components/route-error.tsx).
export { RouteError as ErrorBoundary } from '@/components/route-error';

SplashScreen.preventAutoHideAsync();

// Na web, o "voltar" do navegador com um formulário preenchido pergunta antes de descartar (QA de 04/12/2026, lib/web-leave.ts): o ouvinte
// precisa estar ligado antes do roteador ligar o dele.
installWebLeave();

// Modo escuro (D-096): as cores do app foram escolhidas ao abrir (theme/tokens.ts) e só trocam na próxima abertura. No celular, o tema do
// processo fica preso ao mesmo, para teclado, seletores e alertas nativos combinarem com o app mesmo se o aparelho trocar de tema agora.
if (Platform.OS !== 'web') Appearance.setColorScheme(colorScheme);

/** Tema da navegação: no escuro, o fundo atrás das telas (o que aparece numa transição) é o azul-marinho do app, e não o cinza claro padrão. */
const NAV_THEME =
  colorScheme === 'dark'
    ? { ...DarkTheme, colors: { ...DarkTheme.colors, primary: colors.brandText, background: colors.background, card: colors.surface, text: colors.text, border: colors.border, notification: colors.error } }
    : DefaultTheme;

/**
 * Telas do app que podem ser abertas direto pelo endereço (atalhos do ícone na versão web instalada, link salvo ou
 * página recarregada). As telas de entrada, de confirmação e de nova senha ficam fora.
 */
const ENTRY_PATH =
  /^\/(registro\/(novo|[^/]+(\/(editar|mover))?)|a-pagar(\/[^/]+(\/(editar|pagar))?)?|gastos-fixos(\/[^/]+(\/(editar|encerrar|informar))?)?|calcular(\/[a-z0-9-]+)?|retomar(\/(atualizar|pagar))?|composicao|renda-comprometida(\/(referencia|limite))?|orcamento(\/[^/]+)?|contas\/(nova|[^/]+\/editar)|cartoes(\/(novo|[^/]+(\/(editar|fatura\/\d{4}-\d{2}(\/(pagar|encargo|estorno|compra))?))?))?|reserva|meta\/(nova|[^/]+(\/(editar|movimento|imagem))?)|investimento\/(novo|[^/]+(\/(editar|movimento))?)|guardar(\/minima)?|simular|conta(\/(exportar|whatsapp|telegram|assinatura|nivel))?|familia(\/(nova|convidar))?|negocio(\/(novo|retirada|trazer|ano|nome|convidar|a-receber(\/(novo|[^/]+(\/(editar|receber))?))?))?|contabilidade(\/[^/]+)?|quem-ve|explicacao\/[a-z0-9-]+|movimentacoes(\/buscar)?|seu-mes|evolucao|analises|metas|investimentos|calendario|empresa|aprender(\/guia(\/[a-z0-9-]+)?)?)\/?$/;

/**
 * Endereço pedido ao abrir a versão web. Sem sessão (ou enquanto a sessão é conferida), as rotas protegidas levam à
 * entrada ou à tela de carregamento, e o endereço se perderia. Ele fica só em memória (nunca no aparelho) e é retomado
 * quando o espaço da pessoa estiver pronto. Parâmetros de links de e-mail (código, token) nunca entram.
 */
function readEntryTarget(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location) return null;
  const { pathname, search } = window.location;
  return entryFrom(pathname, search);
}

/** O destino que pode ser retomado: só as telas de `ENTRY_PATH`, sem parâmetros de links de e-mail. */
function entryFrom(pathname: string, search: string): string | null {
  if (!ENTRY_PATH.test(pathname)) return null;
  const params = new URLSearchParams(search);
  for (const key of [...params.keys()]) if (/token|code|type|error/i.test(key)) params.delete(key);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * No celular, o endereço `clarevo://` que abriu o app fechado (o widget "Anotar gasto", item 16 do teste em aparelho de 16/11/2026).
 * Como na web, enquanto a sessão é conferida as rotas protegidas levam à tela de carregamento e o destino se perderia.
 */
function entryFromAppLink(url: string | null): string | null {
  const path = url ? pathFromAppLink(url) : null;
  if (!path) return null;
  const at = path.indexOf('?');
  return at < 0 ? entryFrom(path, '') : entryFrom(path.slice(0, at), path.slice(at));
}

/** Lido uma vez, ao carregar o app, antes de a navegação trocar o endereço. */
let entryTarget = readEntryTarget();
// O plano escolhido no site (jornada de compra de 27/11/2026): do endereço da primeira carga, também para quem já está na conta e não passa
// por Criar conta nem por Entrar. Fica só no aparelho, para a tela Assinatura.
rememberChosenPlanFromLocation();
// O link de cadastro do site (27/11/2026): sem sessão, a página aberta em `/criar-conta` vai direto a Criar conta (a tela de carregamento
// decide), em vez de passar pelas boas-vindas.
signupEntryTarget.set(readSignupEntry());

/** Na web, o endereço da primeira carga, se for o de Criar conta (`signupEntryFrom`); no celular, nada (os links do site abrem a web). */
function readSignupEntry(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location) return null;
  try {
    return signupEntryFrom(window.location.pathname, window.location.search);
  } catch {
    return null;
  }
}

/**
 * Devolve o endereço guardado uma única vez. Fica fora dos componentes de propósito: o React Compiler trata variáveis
 * do módulo como constantes dentro de componentes e efeitos, e leria o valor já apagado.
 */
function takeEntryTarget(): string | null {
  const target = entryTarget;
  entryTarget = null;
  return target;
}
const hasEntryTarget = () => entryTarget !== null;

/** Abas: substituem a pilha. As demais telas abrem por cima do Resumo, para que voltar, cancelar ou descartar cheguem a ele. */


export default function RootLayout() {
  const [loaded, error] = useFonts({
    Manrope_400Regular: require('../../assets/fonts/Manrope_400Regular.ttf'),
    Manrope_500Medium: require('../../assets/fonts/Manrope_500Medium.ttf'),
    Manrope_600SemiBold: require('../../assets/fonts/Manrope_600SemiBold.ttf'),
    Manrope_700Bold: require('../../assets/fonts/Manrope_700Bold.ttf'),
    Manrope_800ExtraBold: require('../../assets/fonts/Manrope_800ExtraBold.ttf'),
  });
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 }, mutations: { retry: 0 } } }),
  );

  useEffect(() => {
    // Leitores de tela na web precisam do idioma da página.
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = 'pt-BR';
      // O anel de foco aparece ao navegar pelo teclado e some no toque ou clique.
      const style = document.createElement('style');
      style.textContent = '*:focus:not(:focus-visible) { outline: none !important; }';
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    // Se a fonte falhar, segue com a fonte do sistema (alternativa prevista no CL-V001).
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <ViewProvider>
            {/* Texto claro na barra de estado nos dois temas: o alto de toda tela é o azul da marca (cabeçalho, topo ou carregamento). */}
            <StatusBar style="light" />
            <ThemeProvider value={NAV_THEME}>
              <Navigation />
            </ThemeProvider>
          </ViewProvider>
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/**
 * Rotas protegidas: sem sessão só a entrada existe; com sessão sem conta, só "Sua primeira conta";
 * com conta, o app. A autorização dos dados acontece no banco; aqui só organizamos a navegação.
 */
function Navigation() {
  const { ready, user, recovery, repo } = useSession();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const lastPath = useRef(pathname);
  const prevUser = useRef(user);

  const space = useQuery({
    queryKey: ['space', user?.id],
    queryFn: () => repo!.getSpace(),
    enabled: Boolean(user && repo && !recovery),
  });

  // Sessão encerrada sem a pessoa pedir (expirou): voltar à entrada e retomar o destino depois,
  // só se a mesma pessoa entrar de novo.
  useEffect(() => {
    if (prevUser.current && !user) {
      const manual = signOutIntent.consume();
      const deletion = sessionEndAfterDeletion(deletedAccountIntent.consume(), manual);
      if (deletion) {
        // Conta excluída (D-058): nada a retomar depois. Confirmada: a entrada diz "Sua conta foi excluída". Sem a resposta do servidor
        // (a resposta se perdeu e a sessão caiu): o aparelho esquece a pessoa e a entrada diz que não foi possível confirmar.
        if (deletion.forgetDevice) void forgetDevice(prevUser.current.id);
        const target = deletion.screen === 'excluida' ? '/conta-excluida' : '/conta-excluida?estado=nao-confirmada';
        setTimeout(() => router.replace(target), 0);
      } else if (!manual) {
        afterLogin.set(lastPath.current, prevUser.current.id);
        // As rotas protegidas já saíram da pilha; levar a pessoa direto para Entrar.
        setTimeout(() => router.replace('/entrar'), 0);
      }
    }
    prevUser.current = user;
  }, [user]);
  useEffect(() => {
    if (!user) return;
    const query = new URLSearchParams(
      Object.entries(params).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])),
    ).toString();
    lastPath.current = query ? `${pathname}?${query}` : pathname;
  }, [pathname, params, user]);

  // Navegação entre telas respeita "reduzir movimento".
  const reduceMotion = useReducedMotion();
  // Versão para computador (pedido do Enzo em 12/11/2026): a partir de 1024 px, a barra lateral fica ao lado de todas as telas da conta pronta.
  const wide = useWideLayout();

  // Dados já carregados prevalecem: uma falha de atualização em segundo plano não tira a pessoa da tela.
  const status: SpaceStatus = !ready
    ? 'pendente'
    : !user
      ? 'sem-sessao'
      : space.data
        ? 'pronto'
        : space.isPending
          ? 'pendente'
          : space.isError
            ? 'erro'
            : 'sem-conta';

  const signedOut = ready && !user;
  const inRecovery = Boolean(user && recovery);

  // No celular, o link que abriu o app fechado (widget): lido uma vez e retomado como o endereço da web.
  const [appLinkTarget, setAppLinkTarget] = useState<string | null>(null);
  useEffect(() => {
    // Uma vez por abertura: "Tentar de novo" na tela de erro desenha o layout de novo, e o Android ainda devolveria o link do widget.
    if (Platform.OS === 'web' || !takeInitialLink('layout')) return;
    let alive = true;
    Linking.getInitialURL()
      .then((url) => {
        const target = entryFromAppLink(url);
        if (alive && target) setAppLinkTarget(target);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Sem sessão, o link do widget não espera um login futuro (o widget sem sessão abre Entrar, que não é retomado).
  useEffect(() => {
    if (ready && !user && appLinkTarget) setAppLinkTarget(null);
  }, [ready, user, appLinkTarget]);

  // Endereço pedido ao abrir a versão web (ou o link que abriu o app no celular): depois de entrar (ou de conferir a sessão), a pessoa
  // chega à tela pedida. Roda depois de "carregando" decidir o destino (efeitos do pai rodam depois dos do filho), então prevalece.
  useEffect(() => {
    if (!user || inRecovery || status !== 'pronto') return;
    if (appLinkTarget) {
      setAppLinkTarget(null);
      restoreTarget(appLinkTarget);
      return;
    }
    if (hasEntryTarget()) {
      const target = takeEntryTarget();
      if (target) {
        firstStepTarget.take();
        restoreTarget(target);
        return;
      }
    }
    // O atalho escolhido em "Sua primeira conta" (importar ou o Telegram, D-125): com o espaço pronto, a tela pedida abre por cima do Resumo.
    // O endereço pedido ao abrir o app, se houver, tem a vez.
    const firstStep = firstStepTarget.take();
    if (firstStep) restoreTarget(firstStep);
  }, [status, user, inRecovery, appLinkTarget]);

  return (
    <SpaceStatusContext value={{ status, retry: () => space.refetch() }}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Aceite dos termos e da política (A1): uma vez, por cima do app, para quem ainda não aceitou a versão vigente. */}
      <LegalGate active={!inRecovery && status === 'pronto' && !/^\/conta\/(exportar|excluir)\/?$/.test(pathname)} />
      <View style={{ flex: 1, flexDirection: 'row' }}>
      {wide && status === 'pronto' && !inRecovery ? <DesktopNav /> : null}
      {/* Com um painel aberto, a barra lateral escurece junto com o fundo; tocar nela fecha o painel, como tocar no fundo. */}
      {wide && status === 'pronto' && !inRecovery && isPanelPath(pathname) ? <NavScrim /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
      <Stack
        screenOptions={({ route }) => {
          // Versão para computador: os formulários abrem num painel à direita, por cima da tela de onde vieram (`FormPanel`).
          const panel = wide && status === 'pronto' && !inRecovery && isPanelRoute(route.name, route.params as Record<string, unknown> | undefined);
          return {
            headerShown: false,
            headerTintColor: colors.brandText,
            headerTitleStyle: { fontFamily: fonts.bold, color: colors.text },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: panel ? 'transparent' : colors.background },
            animation: reduceMotion ? 'none' : panel ? 'fade' : 'default',
            ...(panel ? { presentation: 'transparentModal' as const } : null),
          };
        }}
        screenLayout={({ children, route }) =>
          wide && status === 'pronto' && !inRecovery && isPanelRoute(route.name, route.params as Record<string, unknown> | undefined) ? <FormPanel>{children}</FormPanel> : children
        }>
        <Stack.Protected guard={signedOut}>
          <Stack.Screen name="boas-vindas" />
          <Stack.Screen name="criar-conta" />
          <Stack.Screen name="confirmar-email" />
          <Stack.Screen name="entrar" />
          <Stack.Screen name="recuperar-acesso" />
        </Stack.Protected>
        <Stack.Protected guard={!inRecovery && status === 'sem-conta'}>
          <Stack.Screen name="primeira-conta" />
        </Stack.Protected>
        <Stack.Protected guard={!inRecovery && status === 'pronto'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="registro/novo" />
          <Stack.Screen name="registro/[id]/index" />
          <Stack.Screen name="registro/[id]/editar" />
          {/* Mover para o espaço Negócio ou para o Pessoal (D-113). */}
          <Stack.Screen name="registro/[id]/mover" />
          {/* Buscar em Movimentos (D-045): tela de consulta, com a barra inferior. */}
          <Stack.Screen name="movimentacoes/buscar" />
          {/* Seu mês em 30 segundos (D-052): cartões curtos do mês; tela de consulta, com a barra inferior. */}
          <Stack.Screen name="seu-mes" />
          {/* Evolução (D-057): Recebido e Pago mês a mês, com média e mediana; tela de consulta, com a barra inferior. */}
          <Stack.Screen name="evolucao" />
          {/* Análises (D-059): Categorias (barras ou bolhas), Evolução, Próximos meses e Orçamento; tela de consulta, com a barra inferior. */}
          <Stack.Screen name="analises" />
          {/* Calendário financeiro (D-105): contas, faturas, vencimentos e datas do mês, só leitura; tela de consulta, com a barra inferior. */}
          <Stack.Screen name="calendario" />
          {/* Importar extrato ou fatura (D-048): escolher, revisar e importar, com rodapé fixo e sem barra. */}
          <Stack.Screen name="importar/index" />
          <Stack.Screen name="a-pagar/index" />
          <Stack.Screen name="a-pagar/nova" />
          {/* Rota estática: tem precedência sobre a-pagar/[id]. */}
          <Stack.Screen name="a-pagar/vencidas" />
          <Stack.Screen name="a-pagar/[id]/index" />
          <Stack.Screen name="a-pagar/[id]/editar" />
          <Stack.Screen name="a-pagar/[id]/pagar" />
          <Stack.Screen name="gastos-fixos/index" />
          <Stack.Screen name="gastos-fixos/novo" />
          {/* Revisar assinaturas (D-046): rota estática, tem precedência sobre gastos-fixos/[id]. */}
          <Stack.Screen name="gastos-fixos/assinaturas" />
          <Stack.Screen name="gastos-fixos/[id]/index" />
          <Stack.Screen name="gastos-fixos/[id]/editar" />
          <Stack.Screen name="gastos-fixos/[id]/encerrar" />
          <Stack.Screen name="gastos-fixos/[id]/informar" />
          <Stack.Screen name="composicao" />
          <Stack.Screen name="quem-ve" />
          <Stack.Screen name="conta" />
          {/* Família (D-055). /familia/nova e /familia/convidar são rotas estáticas; a tela de consulta tem a barra inferior. */}
          <Stack.Screen name="familia/index" />
          <Stack.Screen name="familia/nova" />
          <Stack.Screen name="familia/convidar" />
          {/* Espaço Negócio (D-113, D-121): Seu negócio, criar, a retirada para o Pessoal, trazer dinheiro do Pessoal, o resumo do ano e o nome. */}
          <Stack.Screen name="negocio/index" />
          <Stack.Screen name="negocio/novo" />
          <Stack.Screen name="negocio/retirada" />
          <Stack.Screen name="negocio/trazer" />
          <Stack.Screen name="negocio/ano" />
          <Stack.Screen name="negocio/nome" />
          {/* Negócio compartilhado (D-116, D-120): convidar, só para quem administra e com o Plus aberto. */}
          <Stack.Screen name="negocio/convidar" />
          {/* A receber (D-122): a lista, anotar (rota estática, tem precedência sobre o detalhe), o detalhe, editar e "Recebi". */}
          <Stack.Screen name="negocio/a-receber/index" />
          <Stack.Screen name="negocio/a-receber/novo" />
          <Stack.Screen name="negocio/a-receber/[id]/index" />
          <Stack.Screen name="negocio/a-receber/[id]/editar" />
          <Stack.Screen name="negocio/a-receber/[id]/receber" />
          {/* Negócios que você acompanha (D-123): a área da Contabilidade, fora dos espaços; só com o Plus aberto mostra algo. */}
          <Stack.Screen name="contabilidade/index" />
          <Stack.Screen name="contabilidade/[id]" />
          {/* Painel da empresa (D-056): só na web, para quem administra o benefício; a tela de consulta tem a barra inferior. */}
          <Stack.Screen name="empresa/index" />
          {/* Exportar meus dados (D-047): planilha (CSV) ou resumo em PDF, montado no aparelho. */}
          <Stack.Screen name="conta/exportar" />
          {/* WhatsApp (D-076): ligar o número com um código e desligar; a linha em Conta só aparece com o número do Clarevo. */}
          <Stack.Screen name="conta/whatsapp" />
          {/* Telegram (D-080): a mesma tela do WhatsApp, para o bot do Clarevo; a linha em Conta só aparece com o bot. */}
          <Stack.Screen name="conta/telegram" />
          {/* Assinatura (D-083): a situação do acesso e os planos. */}
          <Stack.Screen name="conta/assinatura" />
          <Stack.Screen name="conta/nivel" />
          {/* Excluir minha conta (D-058): o que é apagado e o que continua, exportar antes e digitar EXCLUIR; sem barra. */}
          <Stack.Screen name="conta/excluir" />
          {/* Contas de origem do dinheiro (D-043). /contas/nova é rota estática e tem precedência sobre /contas/[id]/editar. */}
          <Stack.Screen name="contas/nova" />
          <Stack.Screen name="contas/[id]/editar" />
          <Stack.Screen name="explicacao/[tema]" />
          {/* Como usar o Clarevo (D-049): a lista do guia e uma entrada, abertas por cima de Aprender (tela de consulta, com a barra). */}
          <Stack.Screen name="aprender/guia/index" />
          <Stack.Screen name="aprender/guia/[id]" />
          <Stack.Screen name="calcular/index" />
          <Stack.Screen name="calcular/[slug]" />
          {/* Renda comprometida (D-026) e renda de referência. */}
          <Stack.Screen name="renda-comprometida/index" />
          <Stack.Screen name="renda-comprometida/referencia" />
          <Stack.Screen name="renda-comprometida/limite" />
          {/* Orçamento por categoria (D-039): a lista e uma categoria. */}
          <Stack.Screen name="orcamento/index" />
          <Stack.Screen name="orcamento/[categoria]" />
          {/* Metas e reserva para imprevistos (D-027). /meta/nova é rota estática e tem precedência sobre /meta/[id]. */}
          <Stack.Screen name="reserva" />
          <Stack.Screen name="meta/nova" />
          <Stack.Screen name="meta/ordenar" />
          {/* Rever metas (D-105): o convite trimestral leva a esta lista, só leitura; cada meta abre o próprio detalhe. */}
          <Stack.Screen name="meta/rever" />
          {/* Lembrete das metas (D-135, item 5): aberto pelo aviso "Guardar para as metas", com adiar e pausar; rota estática, como a revisão. */}
          <Stack.Screen name="meta/lembrete" />
          <Stack.Screen name="investimento/novo" />
          {/* Resumo para a declaração (D-099): rota estática, com precedência sobre /investimento/[id]. */}
          <Stack.Screen name="investimento/declaracao" />
          {/* Lembrete dos investimentos (D-104, item 6): aberto pelo aviso do celular; rota estática, como a declaração. */}
          <Stack.Screen name="investimento/lembrete" />
          <Stack.Screen name="investimento/comparar" />
          {/* Desempenho (D-103): aberto pelo card azul da aba Investir. */}
          <Stack.Screen name="investimento/desempenho" />
          <Stack.Screen name="investimento/plano" />
          <Stack.Screen name="investimento/[id]/index" />
          <Stack.Screen name="investimento/[id]/editar" />
          <Stack.Screen name="investimento/[id]/movimento" />
          <Stack.Screen name="meta/[id]/index" />
          {/* Imagem da meta (D-077): sugeridas, automática ou foto da galeria. */}
          <Stack.Screen name="meta/[id]/imagem" />
          <Stack.Screen name="meta/[id]/editar" />
          <Stack.Screen name="meta/[id]/movimento" />
          {/* Plano de guardar (D-036): "Sim, consigo" e a reserva mínima de "Agora não". */}
          <Stack.Screen name="guardar/index" />
          <Stack.Screen name="guardar/minima" />
          {/* Simulador (D-028): só conta, nada é gravado. */}
          <Stack.Screen name="simular" />
          {/* Cartões de crédito (D-037). /cartoes/novo é rota estática e tem precedência sobre /cartoes/[id]. */}
          <Stack.Screen name="cartoes/index" />
          <Stack.Screen name="cartoes/novo" />
          <Stack.Screen name="cartoes/[id]/index" />
          <Stack.Screen name="cartoes/[id]/editar" />
          <Stack.Screen name="cartoes/[id]/fatura/[mes]/index" />
          <Stack.Screen name="cartoes/[id]/fatura/[mes]/pagar" />
          <Stack.Screen name="cartoes/[id]/fatura/[mes]/encargo" />
          <Stack.Screen name="cartoes/[id]/fatura/[mes]/estorno" />
          {/* Seus últimos meses (D-030): resumo, passo a passo e registrar e pagar uma conta sem registro. */}
          <Stack.Screen name="retomar/index" />
          <Stack.Screen name="retomar/atualizar" />
          <Stack.Screen name="retomar/pagar" />
          {/* Editar uma compra no cartão (D-037), pela linha da compra na fatura. */}
          <Stack.Screen name="cartoes/[id]/fatura/[mes]/compra" />
        </Stack.Protected>
        <Stack.Screen name="carregando" />
        <Stack.Screen name="confirmado" />
        {/* Convite para a Família (D-055): aberto pelo link, com ou sem conta; a tela decide o que mostrar. */}
        <Stack.Screen name="convite/[codigo]" />
        {/* Convite para um negócio (D-116, D-120): /convite/negocio/<código>, aberto pelo link, com ou sem conta, como o da Família. */}
        <Stack.Screen name="convite/negocio/[codigo]" />
        {/* Convite da empresa (D-056): o mesmo caminho do convite da Família, aberto pelo link do RH, com ou sem conta. */}
        <Stack.Screen name="beneficio/[codigo]" />
        {/* Depois de excluir a conta (D-058): a entrada que diz "Sua conta foi excluída". Fora da proteção, como os convites: o roteador a abre
            logo que a sessão termina, sem esperar o grupo de entrada. Com sessão aberta, a tela volta ao início. */}
        <Stack.Screen name="conta-excluida" />
        <Stack.Protected guard={signedOut || inRecovery}>
          <Stack.Screen name="nova-senha" />
        </Stack.Protected>
      </Stack>
      </View>
      </View>
      {/* Barra das telas de consulta (D-039): só com a conta pronta; formulários e telas de entrada ficam sem barra. */}
      {status === 'pronto' && !inRecovery ? <BrowseTabBar /> : null}
      </View>
      {/* Lembretes, ocultar valores e biometria ao abrir (A2). */}
      <DeviceFeatures />
      {/* Registro de acesso do Marco Civil (A5): na web, em silêncio, ao abrir e ao voltar para o app. */}
      <AccessLog />
      {Platform.OS !== 'web' ? <StoreWarmup /> : null}
    </SpaceStatusContext>
  );
}
