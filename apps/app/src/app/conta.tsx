import {
  ACCOUNTING_TEXT,
  ACCOUNT_INLINE_LINES,
  ACCOUNT_LINES_TEXT,
  ACCOUNT_SECTIONS,
  BUSINESS_TEXT,
  COMPANY_TEXT,
  DELETE_TEXT,
  EXPORT_TEXT,
  FAMILY_TEXT,
  FEEDBACK_TEXT,
  LEGAL_TEXT,
  SUPPORT_TEXT,
  TELEGRAM_BOT,
  TELEGRAM_IN_ACCOUNT,
  TELEGRAM_TEXT,
  WHATSAPP_IN_ACCOUNT,
  WHATSAPP_NUMBER,
  WHATSAPP_TEXT,
  accountLineForSection,
  appVersionLine,
  channelLineStatus,
  toggleAccountLine,
  type AccountInlineLine,
  type ChatChannel,
  type SitePage,
} from '@clarevo/core';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpenCheck,
  Building2,
  Check,
  FileDown,
  FileText,
  CircleQuestionMark,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  MonitorSmartphone,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { createRef, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { AccessLine } from '@/components/access-parts';
import { AccountLine, LineGroup, LineHint, useLineClosed } from '@/components/account-line';
import { AccountsLine } from '@/components/accounts-line';
import { BenefitLine } from '@/components/benefit-line';
import { ConfirmDialog } from '@/components/dialog';
import { FeedbackButton } from '@/components/feedback-button';
import { PrivacyLine, RemindersLine, WidgetLine } from '@/components/device-settings';
import { FlashBanner, useFlash } from '@/components/flash';
import { HomeScreenLine } from '@/components/home-screen';
import { SubHeader } from '@/components/header';
import { ProfileAvatar, ProfilePhotoActions } from '@/components/profile-photo';
import { LevelBadge, LevelLine } from '@/components/level-parts';
import { SignupSourceAccountLine } from '@/components/signup-source';
import { ThemeLine } from '@/components/theme-line';
import { TopicLink } from '@/components/topic-link';
import { Banner, Button, Card, LinkButton, Screen, Txt } from '@/components/ui';
import { useWideLayout } from '@/lib/layout';
import { APP_INFO } from '@/lib/app-info';
import { useBarInset } from '@/lib/bar-inset';
import { AuthError, RESEND_INTERVAL_SECONDS } from '@/lib/auth';
import { DEVICE_FEATURES } from '@/lib/device';
import { signOutIntent } from '@/lib/nav';
import { SITE_URL, openLicensesPage, openSitePage, openSupportEmail } from '@/lib/site';
import { useCompanies } from '@/state/company';
import { useWork } from '@/state/data';
import { useAccounting, useBusiness } from '@/state/business';
import { useFamily } from '@/state/family';
import { useSession } from '@/state/session';
import { useAccountLevel } from '@/state/access';
import { colors, fonts, space } from '@/theme/tokens';

/** Título curto de uma seção de Conta, acima do grupo de linhas dela (D-141: é o título de nível 2 da seção; as linhas são botões). */
function SectionTitle({ children }: { children: string }) {
  return (
    <Txt
      variant="label"
      color={colors.textSecondary}
      accessibilityRole="header"
      aria-level={2}
      style={{ fontFamily: fonts.bold, marginTop: space[3], marginBottom: -space[1], marginLeft: space[1], letterSpacing: 0.3 }}>
      {children}
    </Txt>
  );
}

/** Computador: as notas pequenas do perfil param em 560 px (revisão visual de 23/11/2026: com 680 px, a linha passava de 110 letras). */
const NOTE_WIDE = { maxWidth: 560 } as const;

/** O botão da página de licenças (D5). O texto fica aqui, e não em LEGAL_TEXT, porque core/legal.ts vai nas funções do servidor. */
const LICENSES_LABEL = 'Licenças de código aberto';

/** O link de uma página do site, dentro de "Privacidade e termos": alinhado com a frase de cima. */
const SITE_LINK = { alignSelf: 'flex-start', paddingHorizontal: 0 } as const;

type Msg = { tone: 'erro' | 'sucesso' | 'info'; text: string } | null;

function Message({ msg }: { msg: Msg }) {
  if (!msg) return null;
  const color = msg.tone === 'erro' ? colors.error : msg.tone === 'sucesso' ? colors.successText : colors.text;
  return (
    <Banner tone={msg.tone} icon={msg.tone === 'erro' ? AlertCircle : Check}>
      <Txt variant="label" color={color}>
        {msg.text}
      </Txt>
    </Banner>
  );
}

/** Onde um elemento está na tela (a distância do alto da janela) e a altura dele, ou nulo se ele não está desenhado. */
function pageBox(ref: RefObject<View | null>): Promise<{ y: number; height: number } | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node || typeof node.measure !== 'function') return resolve(null);
    node.measure((_x, _y, _w, h, _px, py) => resolve(typeof py === 'number' && Number.isFinite(py) && Number.isFinite(h) ? { y: py, height: h } : null));
  });
}

/** Dois quadros de espera: o tempo de a rolagem pedida valer antes de a tela ser medida de novo. */
const settled = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

/** A linha que um atalho abriu, onde ela estava no conteúdo e quanto a tela tinha rolado, na última vez que a tela a levou para o alto. */
type Follow = { line: AccountInlineLine; y: number | null; scrolled: number | null };

/** Uma âncora por linha que abre ali mesmo: a tela mede onde a linha está para rolar até ela. */
function makeAnchors(): Record<AccountInlineLine, RefObject<View | null>> {
  return Object.fromEntries(ACCOUNT_INLINE_LINES.map((line) => [line, createRef<View>()])) as Record<AccountInlineLine, RefObject<View | null>>;
}

/**
 * Se o canal (Telegram ou WhatsApp) está ligado, para a situação da linha: a mesma leitura da tela do canal (`chat-link-screen.tsx`),
 * com a mesma chave, de modo que ligar ou desligar lá já aparece aqui. Nulo enquanto a leitura não chegou ou se falhou.
 */
function useChannelLinked(channel: ChatChannel, shown: boolean): boolean | null {
  const { repo, user } = useSession();
  const state = useQuery({
    queryKey: ['chat-link', channel, user?.id ?? null],
    queryFn: () => repo!.getChatLink(channel),
    enabled: shown && Boolean(repo && user),
  });
  return state.data ? state.data.linked : null;
}

/**
 * Conta (em linhas desde a D-141, `docs/55_CONTA_MAIS_CURTA.md`): o perfil num card e, embaixo, cada assunto numa linha, nas mesmas seções
 * e na mesma ordem de antes. As linhas com tela própria abrem a tela; as pequenas abrem ali mesmo, uma por vez (`open`).
 */
export default function ContaScreen() {
  const { user, auth, signOut } = useSession();
  const level = useAccountLevel();
  const personal = useWork().data;
  const family = useFamily();
  const business = useBusiness();
  // Negócios que a pessoa acompanha como Contabilidade (D-123): a linha só com o Plus aberto e ao menos um negócio (com ele fechado, a
  // lista vem vazia e nada aparece).
  const accounting = useAccounting();
  const followed = accounting.data?.plusOpen ? accounting.data.businesses : [];
  const companies = useCompanies();
  const real = auth.mode !== 'demo';
  // Telegram (D-080) e WhatsApp (D-076): só em conta real, com o bot ou o número, e só depois do piloto fechado (no piloto, a tela abre
  // pelo link /conta/telegram ou /conta/whatsapp).
  const telegramShown = real && TELEGRAM_BOT !== null && TELEGRAM_IN_ACCOUNT;
  const whatsappShown = real && WHATSAPP_NUMBER !== null && WHATSAPP_IN_ACCOUNT;
  const telegramLinked = useChannelLinked('telegram', telegramShown);
  const whatsappLinked = useChannelLinked('whatsapp', whatsappShown);
  // Avisos das telas de contas ("Conta adicionada.", "Conta salva."): lidos quando esta tela recebe o foco.
  const [notice] = useFlash();
  const [securityMsg, setSecurityMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState<'senha' | 'sessoes' | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [confirmAll, setConfirmAll] = useState(false);
  const [siteFailed, setSiteFailed] = useState(false);
  const [supportFailed, setSupportFailed] = useState(false);
  const note = useWideLayout() ? NOTE_WIDE : undefined;

  // A linha aberta (só uma por vez). Um atalho abre a linha certa ao chegar: ?secao=lembretes (de Contas a pagar; só no app de celular,
  // onde a linha existe) e ?secao=contas ("Gerenciar bancos e carteira" nos formulários, a busca e o guia).
  const { secao } = useLocalSearchParams<{ secao?: string }>();
  const fromLink = accountLineForSection(secao, { reminders: DEVICE_FEATURES });
  const [open, setOpen] = useState<AccountInlineLine | null>(fromLink);
  const [seenSecao, setSeenSecao] = useState(secao);
  if (secao !== seenSecao) {
    setSeenSecao(secao);
    if (fromLink) setOpen(fromLink);
  }
  const scroll = useRef<ScrollView>(null);
  const viewport = useRef<View>(null);
  const content = useRef<View>(null);
  const [anchors] = useState(makeAnchors);
  // A barra flutuante de baixo cobre o fim da tela: o que abre precisa ficar acima dela.
  const barInset = useBarInset();
  /** Onde a linha está no conteúdo que rola, a altura dela (com o que abriu), quanto a tela já rolou e a altura do que está à vista. */
  const measureLine = useCallback(
    async (line: AccountInlineLine) => {
      const [top, first, at] = await Promise.all([pageBox(viewport), pageBox(content), pageBox(anchors[line])]);
      if (!top || !first || !at) return null;
      // `first` é o começo do conteúdo que rola: a distância até ele diz onde a linha está no conteúdo e quanto a tela já rolou.
      return { y: at.y - first.y + space[5], height: at.height, scrolled: top.y - first.y + space[5], viewport: top.height };
    },
    [anchors],
  );
  /**
   * Depois de um toque numa linha: se ela ficou acima do que está à vista (a linha de cima fechou e a tocada subiu para fora da tela),
   * volta para o alto; se o que abriu passou do fim da tela (uma linha tocada perto da borda de baixo), a tela sobe só o que falta para
   * ele aparecer, sem esconder a linha. Com tudo à vista, nada rola.
   */
  const reveal = useCallback(
    async (line: AccountInlineLine) => {
      const m = await measureLine(line);
      if (!m) return;
      const lineTop = Math.max(0, m.y - space[4]);
      const overflow = m.y + m.height + space[4] - (m.scrolled + m.viewport - barInset);
      if (m.y < m.scrolled) scroll.current?.scrollTo({ y: lineTop, animated: false });
      else if (overflow > 0) scroll.current?.scrollTo({ y: Math.min(lineTop, m.scrolled + overflow), animated: false });
    },
    [measureLine, barInset],
  );
  // A linha que um atalho abriu: a tela a leva para o alto e a acompanha enquanto as linhas de cima chegam (o nível, o benefício).
  // Deixa de acompanhar no primeiro toque numa linha e quando a pessoa rola a tela; e só rola de novo se a linha saiu do lugar (algo
  // chegou acima dela), nunca porque o que está dentro ou abaixo dela mudou de altura (um interruptor, uma explicação que abriu).
  const follow = useRef<Follow | null>(fromLink ? { line: fromLink, y: null, scrolled: null } : null);
  const following = useRef(false);
  const followAgain = useRef(false);
  const followLine = useCallback(async () => {
    if (following.current) {
      followAgain.current = true;
      return;
    }
    following.current = true;
    try {
      do {
        followAgain.current = false;
        const f = follow.current;
        if (!f) return;
        const m = await measureLine(f.line);
        if (!m || follow.current !== f) continue;
        if (f.y !== null && f.scrolled !== null) {
          const moved = m.y - f.y;
          const rolled = m.scrolled - f.scrolled;
          if (Math.abs(moved) <= 1) {
            // A linha está onde estava no conteúdo (nada chegou acima dela). Se a tela não está mais onde foi deixada, a pessoa rolou,
            // e a linha deixa de ser acompanhada; senão, nada a fazer.
            if (Math.abs(rolled) > 2) follow.current = null;
            continue;
          }
          if (Math.abs(rolled - moved) <= 2) {
            // Algo chegou acima e o próprio navegador já rolou a mesma distância: a linha continua no mesmo lugar da tela.
            f.y = m.y;
            f.scrolled = m.scrolled;
            continue;
          }
          if (Math.abs(rolled) > 2) {
            follow.current = null;
            continue;
          }
        }
        // A primeira vez, ou algo chegou acima da linha sem a pessoa ter rolado: a linha vai para o alto.
        scroll.current?.scrollTo({ y: Math.max(0, m.y - space[4]), animated: false });
        await settled();
        const after = await measureLine(f.line);
        if (after && follow.current === f) {
          f.y = after.y;
          f.scrolled = after.scrolled;
        }
      } while (followAgain.current);
    } finally {
      following.current = false;
    }
  }, [measureLine]);
  useEffect(() => {
    if (!open) return;
    const linked = follow.current?.line === open;
    const frame = requestAnimationFrame(() => void (linked ? followLine() : reveal(open)));
    return () => cancelAnimationFrame(frame);
  }, [open, reveal, followLine]);
  const toggle = (line: AccountInlineLine) => {
    follow.current = null;
    setOpen((o) => toggleAccountLine(o, line));
  };
  // Os avisos de dentro de uma linha ("O Clarevo enviou um link...", "Não foi possível...") saem quando ela fecha.
  useLineClosed(open === 'seguranca', () => setSecurityMsg(null));
  useLineClosed(open === 'ajuda', () => setSupportFailed(false));
  useLineClosed(open === 'termos', () => setSiteFailed(false));
  // "Conta adicionada." e "Conta salva.": com "Bancos e carteira" aberta (é assim que a pessoa volta do formulário), o aviso fica dentro
  // da linha, à vista; no alto da tela ele ficaria acima do que a pessoa está vendo.
  const noticeInLine = open === 'bancos';
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  /** Alterar a senha pelo mesmo caminho seguro da recuperação: link no e-mail da conta. */
  const changePassword = async () => {
    if (!user || busy || cooldown > 0) return;
    setBusy('senha');
    setSecurityMsg(null);
    try {
      await auth.requestPasswordReset(user.email);
      setCooldown(RESEND_INTERVAL_SECONDS);
      setSecurityMsg({
        tone: 'info',
        text: auth.mode === 'demo' ? 'Demonstração: nenhum e-mail é enviado.' : `O Clarevo enviou um link para ${user.email}. Abra o link para definir a nova senha.`,
      });
    } catch (e) {
      if (e instanceof AuthError && e.code === 'aguarde' && e.retryAfterSeconds) setCooldown(e.retryAfterSeconds);
      else setSecurityMsg({ tone: 'erro', text: 'Não foi possível enviar agora. Tente de novo em instantes.' });
    } finally {
      setBusy(null);
    }
  };

  /** "Privacidade e termos" (D-064): abre a página do site no navegador; se não abrir, avisa na própria linha. */
  const openSite = async (page: SitePage) => {
    setSiteFailed(false);
    if (!(await openSitePage(page))) setSiteFailed(true);
  };

  /** "Ajuda e contato": abre o e-mail com o endereço do suporte; se não abrir, avisa na própria linha (o endereço já está escrito nela). */
  const writeSupport = async () => {
    setSupportFailed(false);
    if (!(await openSupportEmail())) setSupportFailed(true);
  };

  const signOutEverywhere = async () => {
    setBusy('sessoes');
    signOutIntent.mark();
    try {
      await signOut('global');
    } catch {
      // A saída não aconteceu: a marca de "saída pedida" não pode valer para um fim de sessão futuro.
      signOutIntent.consume();
      setBusy(null);
      setConfirmAll(false);
      setSecurityMsg({ tone: 'erro', text: 'Não foi possível sair em todos os aparelhos agora. Confira a internet e tente de novo.' });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SubHeader title="Conta" />
      <View ref={viewport} collapsable={false} style={{ flex: 1 }}>
        <Screen scrollRef={scroll} contentStyle={{ padding: space[5] }}>
          {/* O conteúdo num bloco só, para a tela medir onde cada linha está. Quando ele muda de altura, a tela confere se a linha que
              um atalho abriu saiu do lugar (uma linha de cima chegou) e, só nesse caso, a leva de volta para o alto. */}
          <View
            ref={content}
            collapsable={false}
            style={{ gap: space[4] }}
            onLayout={() => {
              if (follow.current) void followLine();
            }}>
            <FlashBanner message={noticeInLine ? null : notice} />
            {/* O perfil, com as iniciais no círculo e, no canto, o selo pequeno do nível da conta (D-095), como no gov.br. */}
            <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space[4] }}>
              <View style={{ width: 56, height: 56 }} aria-hidden>
                <ProfileAvatar size={56} />
                {level ? (
                  <View style={{ position: 'absolute', right: -4, bottom: -4, borderRadius: 12, borderWidth: 2, borderColor: colors.surface }}>
                    <LevelBadge level={level} size={20} />
                  </View>
                ) : null}
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: space[1] }}>
                <Txt variant="title">{user?.displayName}</Txt>
                <Txt color={colors.textSecondary}>{user?.email}</Txt>
                <ProfilePhotoActions />
                {auth.mode === 'demo' ? (
                  <>
                    <Txt variant="caption" color={colors.textSecondary} style={note}>
                      Demonstração: acesso simulado e dados fictícios, guardados só neste aparelho enquanto o app está aberto.
                    </Txt>
                    <TopicLink slug="demonstracao" label="O que é a demonstração?" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
                  </>
                ) : null}
              </View>
            </Card>

            {/* Logo abaixo do perfil: o nível da conta (abre a tela do nível) e "Sugestão ou problema" (teste com pessoas, 16/11/2026:
                no alto, para quem testa achar sem procurar). O e-mail vai com a versão do app e o aparelho, sem nada da conta
                (FEEDBACK_TEXT, lib/feedback.ts); a frase que diz isso fica dentro da linha aberta. */}
            <LineGroup>
              <LevelLine />
              <AccountLine icon={MessageSquare} label={FEEDBACK_TEXT.title} kind="aqui" open={open === 'sugestao'} onPress={() => toggle('sugestao')} anchorRef={anchors.sugestao}>
                <LineHint>{FEEDBACK_TEXT.hint}</LineHint>
                <FeedbackButton label={FEEDBACK_TEXT.button} screen="/conta" />
              </AccountLine>
            </LineGroup>

            {/* Ordem de Conta (docs/10 A23; D-141), em seções com títulos curtos: o perfil, o nível e "Sugestão ou problema"; "Plano e
                espaços" (a assinatura e, logo depois dela, o Espaço Negócio e a Família, D-113b, o benefício e o painel da empresa);
                "Este aparelho" (lembretes, privacidade, tema e, só no celular, o widget); "Dados e segurança" (segurança, Telegram e
                WhatsApp, bancos e carteira, exportar e a origem do cadastro); e "Ajuda e conta" (ajuda, termos, sair e excluir). */}
            <SectionTitle>{ACCOUNT_SECTIONS.plan}</SectionTitle>
            <LineGroup>
              {/* Assinatura (D-083): a situação do acesso (teste, só ver e exportar, plano, benefício ou Família) e a tela com os planos. */}
              <AccessLine />
              {/* Espaço Negócio (D-113): para quem tem CNPJ ou trabalha por conta; criar, ou ver o negócio (Seu negócio). A situação é o
                  nome do negócio; "Criar" só depois de a leitura dizer que não há negócio. */}
              <AccountLine
                icon={Store}
                label={BUSINESS_TEXT.accountTitle}
                status={business.data ? business.data.name : business.isSuccess ? ACCOUNT_LINES_TEXT.create : null}
                kind="tela"
                onPress={() => router.push(business.data ? '/negocio' : '/negocio/novo')}
              />
              {/* Negócios que você acompanha (D-123): a área da Contabilidade, fora dos espaços da pessoa. */}
              {followed.length > 0 ? (
                <AccountLine
                  icon={BookOpenCheck}
                  label={ACCOUNTING_TEXT.accountTitle}
                  status={ACCOUNT_LINES_TEXT.followed(followed.length)}
                  statusA11y={ACCOUNT_LINES_TEXT.followedA11y(followed.length)}
                  kind="tela"
                  onPress={() => router.push('/contabilidade')}
                />
              ) : null}
              {/* Família (D-055): criar, convidar e administrar; abre a tela Família. */}
              <AccountLine
                icon={Users}
                label={FAMILY_TEXT.accountTitle}
                status={family.data ? family.data.context.name : family.isSuccess ? ACCOUNT_LINES_TEXT.create : null}
                kind="tela"
                onPress={() => router.push('/familia')}
              />
              {/* Benefício pela empresa (D-056): o que a empresa oferece, ou onde colar o link do convite. */}
              <BenefitLine open={open === 'beneficio'} onToggle={() => toggle('beneficio')} anchorRef={anchors.beneficio} />
              {/* Painel da empresa (D-056): só na web e só para quem administra uma organização; no celular nada aparece. */}
              {Platform.OS === 'web' && (companies.data?.length ?? 0) > 0 ? (
                <AccountLine icon={Building2} label={COMPANY_TEXT.accountTitle} kind="tela" onPress={() => router.push('/empresa')} />
              ) : null}
            </LineGroup>

            <SectionTitle>{ACCOUNT_SECTIONS.device}</SectionTitle>
            <LineGroup>
              {/* Lembretes: só no app de celular. A versão web não tem lembretes, e lá a linha não aparece (D-141). */}
              {DEVICE_FEATURES ? <RemindersLine open={open === 'lembretes'} onToggle={() => toggle('lembretes')} anchorRef={anchors.lembretes} /> : null}
              <PrivacyLine open={open === 'privacidade'} onToggle={() => toggle('privacidade')} anchorRef={anchors.privacidade} />
              {/* Tema (D-112): Igual ao aparelho, Claro ou Escuro, só neste aparelho. */}
              <ThemeLine open={open === 'tema'} onToggle={() => toggle('tema')} anchorRef={anchors.tema} />
              {/* Sem widget no navegador: a linha só aparece no app para celular (auditoria de 18/11/2026). Na versão web do celular, no
                  lugar dela, "Pôr o Clarevo na tela inicial" (D-136), que some no computador e aberto pela tela inicial. */}
              {Platform.OS === 'web' ? <HomeScreenLine /> : <WidgetLine open={open === 'widget'} onToggle={() => toggle('widget')} anchorRef={anchors.widget} />}
            </LineGroup>

            <SectionTitle>{ACCOUNT_SECTIONS.data}</SectionTitle>
            <LineGroup>
              <AccountLine icon={ShieldCheck} label={ACCOUNT_LINES_TEXT.security} kind="aqui" open={open === 'seguranca'} onPress={() => toggle('seguranca')} anchorRef={anchors.seguranca}>
                <LineHint>{LEGAL_TEXT.whoSees.security}</LineHint>
                <Message msg={securityMsg} />
                <Button
                  label={cooldown > 0 ? `Alterar senha (novo envio em ${cooldown} s)` : 'Alterar senha'}
                  icon={KeyRound}
                  tone="soft"
                  disabled={cooldown > 0}
                  busy={busy === 'senha'}
                  busyLabel="Enviando…"
                  onPress={changePassword}
                />
                <Button label="Sair em todos os aparelhos" icon={MonitorSmartphone} tone="soft" onPress={() => setConfirmAll(true)} />
              </AccountLine>
              {/* Telegram (D-080) e WhatsApp (D-076): anotar por mensagem escrita. Cada canal é uma linha, com "Ligado" ou "Desligado". */}
              {telegramShown ? (
                <AccountLine icon={MessageCircle} label={TELEGRAM_TEXT.cardTitle} status={channelLineStatus(telegramLinked)} kind="tela" onPress={() => router.push('/conta/telegram')} />
              ) : null}
              {whatsappShown ? (
                <AccountLine icon={MessageCircle} label={WHATSAPP_TEXT.cardTitle} status={channelLineStatus(whatsappLinked)} kind="tela" onPress={() => router.push('/conta/whatsapp')} />
              ) : null}
              <AccountsLine
                contextId={personal?.contextId}
                canWrite={personal?.canWrite ?? true}
                open={open === 'bancos'}
                onToggle={() => toggle('bancos')}
                anchorRef={anchors.bancos}
                notice={noticeInLine ? notice : null}
              />
              <AccountLine icon={FileDown} label={EXPORT_TEXT.entry} kind="tela" onPress={() => router.push('/conta/exportar')} />
              {/* "Como você conheceu o Clarevo?" (D-067): opcional, só em conta real; a pessoa vê e muda a resposta. */}
              <SignupSourceAccountLine open={open === 'origem'} onToggle={() => toggle('origem')} anchorRef={anchors.origem} />
            </LineGroup>

            <SectionTitle>{ACCOUNT_SECTIONS.help}</SectionTitle>
            <LineGroup>
              {/* Ajuda e contato: o canal para dúvidas, problemas e pedidos sobre os dados, com ou sem o site publicado. */}
              <AccountLine icon={CircleQuestionMark} label={SUPPORT_TEXT.title} kind="aqui" open={open === 'ajuda'} onPress={() => toggle('ajuda')} anchorRef={anchors.ajuda}>
                <LineHint>{SUPPORT_TEXT.hint}</LineHint>
                {supportFailed ? (
                  <Banner tone="erro" icon={AlertCircle}>
                    <Txt variant="label" color={colors.error}>
                      {SUPPORT_TEXT.writeFailed}
                    </Txt>
                  </Banner>
                ) : null}
                <Button label={SUPPORT_TEXT.write} icon={Mail} tone="soft" onPress={writeSupport} />
              </AccountLine>
              {/* Privacidade e termos (D-064): só quando `EXPO_PUBLIC_SITE_URL` aponta para o site publicado; sem endereço, nada é desenhado. */}
              {SITE_URL ? (
                <AccountLine icon={FileText} label={LEGAL_TEXT.account.title} kind="aqui" open={open === 'termos'} onPress={() => toggle('termos')} anchorRef={anchors.termos}>
                  <LineHint>{LEGAL_TEXT.account.hint}</LineHint>
                  {siteFailed ? (
                    <Banner tone="erro" icon={AlertCircle}>
                      <Txt variant="label" color={colors.error}>
                        {LEGAL_TEXT.account.openFailed}
                      </Txt>
                    </Banner>
                  ) : null}
                  <View>
                    <LinkButton label={LEGAL_TEXT.account.privacy} style={SITE_LINK} onPress={() => openSite('privacidade')} />
                    <LinkButton label={LEGAL_TEXT.account.terms} style={SITE_LINK} onPress={() => openSite('termos')} />
                    <LinkButton label={LEGAL_TEXT.account.deletion} style={SITE_LINK} onPress={() => openSite('exclusao')} />
                    {/* Licenças de código aberto (D5): a página do site com a lista dos pacotes do app. */}
                    <LinkButton
                      label={LICENSES_LABEL}
                      style={SITE_LINK}
                      onPress={async () => {
                        setSiteFailed(false);
                        if (!(await openLicensesPage())) setSiteFailed(true);
                      }}
                    />
                  </View>
                </AccountLine>
              ) : null}
              {/* Sair da conta: o toque sai, só neste aparelho; a frase que diz isso fica embaixo do nome. */}
              <AccountLine
                icon={LogOut}
                label={ACCOUNT_LINES_TEXT.signOut}
                caption={ACCOUNT_LINES_TEXT.signOutCaption}
                kind="acao"
                onPress={() => {
                  signOutIntent.mark();
                  signOut();
                }}
              />
              {/* Excluir minha conta (D-058): o último item de Conta, sem destaque de alerta. A tela seguinte explica o que é apagado. */}
              <AccountLine icon={Trash2} label={DELETE_TEXT.entry} caption={DELETE_TEXT.entryCaption} kind="tela" onPress={() => router.push('/conta/excluir')} />
            </LineGroup>

            {/* A versão do app, para quem testa dizer qual está usando (docs/50_ATUALIZACOES.md): no celular, com o build e a atualização. */}
            <Txt variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }} selectable>
              {appVersionLine(APP_INFO, APP_INFO.native)}
            </Txt>
          </View>
        </Screen>
      </View>

      <ConfirmDialog
        visible={confirmAll}
        title="Sair em todos os aparelhos?"
        cancelLabel="Cancelar"
        confirmLabel="Sair de todos"
        confirmTone="brand"
        busy={busy === 'sessoes'}
        onCancel={() => setConfirmAll(false)}
        onConfirm={signOutEverywhere}>
        <Txt color={colors.textSecondary}>Você vai precisar entrar de novo em todos os aparelhos, inclusive neste. Seus registros continuam guardados.</Txt>
      </ConfirmDialog>
    </View>
  );
}
