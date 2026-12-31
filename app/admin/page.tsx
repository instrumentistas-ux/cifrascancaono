'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, CloudUpload, Lock, LogIn, LogOut, Mail, Plus, ShieldCheck, UserPlus, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';
import { sanitizeHttpUrl } from '@/lib/utils';
import type { UserRole } from '@/lib/types';

const ASSIGNABLE_ROLES: UserRole[] = [
  'Músico',
  'Líder de Equipe',
  'Líder de Paróquia',
  'Pascom',
  'Admin',
];

function AdminContent() {
  const searchParams = useSearchParams();
  const {
    pendingUsers,
    activeUsers,
    teams,
    liturgicalFunctions,
    branding,
    dispatchLogs,
    currentUser,
    authAdminEmail,
    authConfigured,
    firebaseUser,
    firebaseAuthReady,
    isFirebaseAdmin,
    firebaseSeeded,
    isAdminAuthenticated,
    login,
    setupAdminPassword,
    signInWithGoogle,
    seedFirebaseData,
    logout,
    approvePendingUser,
    rejectPendingUser,
    addLiturgicalFunction,
    removeLiturgicalFunction,
    addTeamMember,
    addAnnouncement,
    logDispatch,
    updateBranding,
    showToast,
  } = useParish();

  const initialTabParam = searchParams.get('tab');
  const [tab, setTab] = useState<'usuarios' | 'mensagens' | 'site'>(
    initialTabParam === 'mensagens' || initialTabParam === 'site' ? initialTabParam : 'usuarios'
  );
  const [roleSelections, setRoleSelections] = useState<Record<string, UserRole>>({});

  // Admin auth gate state
  const [authEmailDraft, setAuthEmailDraft] = useState<string | null>(null);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState('');

  const authEmail = authEmailDraft ?? authAdminEmail;

  // Mensagens state
  const [msgTeam, setMsgTeam] = useState(teams[0]?.name || 'Equipe Santa Cecília');
  const [msgSubject, setMsgSubject] = useState('Playlist da próxima missa');
  const [msgBody, setMsgBody] = useState(
    'Paz e bem! Segue a playlist confirmada para a Missa das 19h00 de domingo. Nosso ensaio será quinta-feira às 20h00 na Matriz.'
  );
  const [sendWhatsapp, setSendWhatsapp] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [managedTeamId, setManagedTeamId] = useState<string | null>(null);
  const [newMemberName, setNewMemberName] = useState('');

  // Visual & Functions state (draft overrides fall back to live branding)
  const [parishNameDraft, setParishNameDraft] = useState<string | null>(null);
  const [logoUrlDraft, setLogoUrlDraft] = useState<string | null>(null);
  const [primaryColorDraft, setPrimaryColorDraft] = useState<string | null>(null);
  const [secondaryColorDraft, setSecondaryColorDraft] = useState<string | null>(null);
  const [cancaoNovaUrlDraft, setCancaoNovaUrlDraft] = useState<string | null>(null);
  const [youtubePsalmUrlDraft, setYoutubePsalmUrlDraft] = useState<string | null>(null);
  const [newFnModalOpen, setNewFnModalOpen] = useState(false);
  const [newFnName, setNewFnName] = useState('');

  const parishName = parishNameDraft ?? branding.parishName;
  const logoUrl = logoUrlDraft ?? branding.logoUrl;
  const primaryColor = primaryColorDraft ?? branding.primaryColor;
  const secondaryColor = secondaryColorDraft ?? branding.secondaryColor;
  const cancaoNovaUrl = cancaoNovaUrlDraft ?? branding.cancaoNovaUrl;
  const youtubePsalmUrl = youtubePsalmUrlDraft ?? branding.youtubePsalmUrl;

  const setParishName = (v: string) => setParishNameDraft(v);
  const setLogoUrl = (v: string) => setLogoUrlDraft(v);
  const setPrimaryColor = (v: string) => setPrimaryColorDraft(v);
  const setSecondaryColor = (v: string) => setSecondaryColorDraft(v);
  const setCancaoNovaUrl = (v: string) => setCancaoNovaUrlDraft(v);
  const setYoutubePsalmUrl = (v: string) => setYoutubePsalmUrlDraft(v);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Informe o e-mail e a senha de administrador.');
      return;
    }
    setAuthSubmitting(true);
    const res = await login(authEmail, authPassword);
    setAuthSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthPassword('');
    showToast(`Acesso liberado para ${res.user.name}.`);
  };

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authPassword.length < 8) {
      setAuthError('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      setAuthError('As senhas digitadas não conferem.');
      return;
    }
    setAuthSubmitting(true);
    const res = await setupAdminPassword(authEmail, authPassword);
    setAuthSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthPassword('');
    setAuthConfirmPassword('');
    showToast(`Administrador configurado com sucesso (${res.user.email}).`);
  };

  const handleGoogleLogin = async () => {
    setGoogleError('');
    setAuthError('');
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    setGoogleLoading(false);
    if (!res.ok) {
      setGoogleError(res.error);
      return;
    }
    if (res.user.role === 'Admin') {
      showToast(`Acesso administrativo liberado para ${res.user.email}.`);
    } else {
      setGoogleError(
        `A conta ${res.user.email} está conectada, mas não possui permissão de administrador.`
      );
    }
  };

  const handleSeedFirebase = async () => {
    setSeedError('');
    setSeeding(true);
    const res = await seedFirebaseData();
    setSeeding(false);
    if (!res.ok) {
      setSeedError(res.error || 'Não foi possível inicializar os dados no Firebase.');
      return;
    }
    showToast(`Banco Firebase inicializado com sucesso (${res.count ?? 0} registros).`);
  };

  const handleCopyInvite = () => {
    const inviteUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/?convite=paroquia` : '';
    if (inviteUrl && navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
    showToast('Link de convite copiado para enviar ao novo membro.');
  };

  const handleSendTeamMessage = () => {
    const channels: string[] = [];
    if (sendWhatsapp) channels.push('WhatsApp');
    if (sendEmail) channels.push('E-mail');
    if (channels.length === 0) {
      showToast('Selecione ao menos um canal (WhatsApp ou E-mail).');
      return;
    }
    logDispatch({
      team: msgTeam,
      subject: msgSubject,
      channels,
      message: msgBody,
    });
    addAnnouncement({
      title: `${msgSubject} · ${msgTeam}`,
      meta: 'Agora',
      body: msgBody,
      tone: 'primary',
    });
    showToast(`Comunicado enviado via ${channels.join(' e ')} para ${msgTeam}.`);
  };

  const handleSaveBranding = () => {
    const rawLogo = logoUrl.trim();
    const safeLogo = sanitizeHttpUrl(rawLogo);
    if (rawLogo && !safeLogo) {
      showToast('Informe um link de logotipo válido começando com http:// ou https://.');
      return;
    }
    updateBranding({
      parishName: parishName.trim() || 'Paróquia Santo Antônio',
      logoUrl: safeLogo,
      primaryColor,
      secondaryColor,
    });
    showToast('Cores e logotipo atualizados em todo o site.');
  };

  const handleSavePsalmConfig = () => {
    const rawCn = cancaoNovaUrl.trim();
    const safeCn = sanitizeHttpUrl(rawCn);
    if (rawCn && !safeCn) {
      showToast('Use um link válido (http:// ou https://) para a Liturgia Canção Nova.');
      return;
    }
    const rawYt = youtubePsalmUrl.trim();
    const safeYt = sanitizeHttpUrl(rawYt);
    if (rawYt && !safeYt) {
      showToast('Use um link válido (http:// ou https://) para o vídeo do YouTube.');
      return;
    }
    updateBranding({
      cancaoNovaUrl: safeCn || 'https://liturgia.cancaonova.com/pb/',
      youtubePsalmUrl: safeYt,
    });
    showToast('Configuração do Salmo do Dia salva (Canção Nova / YouTube).');
  };

  const handleAddFunction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFnName.trim()) return;
    addLiturgicalFunction(newFnName.trim());
    setNewFnName('');
    setNewFnModalOpen(false);
    showToast(`Função "${newFnName.trim()}" adicionada à lista de missa.`);
  };

  if (!isAdminAuthenticated) {
    return (
      <AppShell rightBadge="admin-protected">
        <ToastBanner />

        <div className="max-w-md w-full mx-auto py-8 sm:py-12">
          <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-5">
            <header className="flex flex-col gap-2">
              <span className="w-11 h-11 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant text-light-primary flex items-center justify-center">
                {authConfigured === false ? (
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5" aria-hidden="true" />
                )}
              </span>
              <h1 className="font-headline text-[24px] leading-[30px] font-semibold text-light-on-surface">
                {authConfigured === null
                  ? 'Verificando acesso...'
                  : authConfigured === false
                    ? 'Configurar acesso do administrador'
                    : 'Acesso Administrativo'}
              </h1>
              <p className="text-[14px] leading-[21px] text-light-on-surface-variant m-0">
                {authConfigured === false
                  ? 'Defina a senha inicial da conta de administrador. Ela é protegida com hash seguro no servidor e solicitada apenas neste primeiro acesso.'
                  : 'Área restrita à coordenação da paróquia. Entre com a conta de administrador verificada no servidor.'}
              </p>
            </header>

            {/* Login principal via Google (Firebase) */}
            <div className="flex flex-col gap-3">
              {firebaseUser && !isFirebaseAdmin && (
                <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] flex flex-col gap-2">
                  <span>
                    A conta Google <strong>{firebaseUser.email}</strong> não possui permissão de
                    administrador. Apenas <strong>cantorescn@gmail.com</strong> ou contas
                    autorizadas em <strong>/admins</strong> podem acessar este painel.
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="self-start text-[12px] font-semibold underline cursor-pointer"
                  >
                    Sair desta conta Google
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading || !firebaseAuthReady}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>
                  {googleLoading ? 'Conectando ao Google...' : 'Entrar com Google (Firebase)'}
                </span>
              </button>

              <p className="text-[12px] leading-[18px] text-light-on-surface-variant text-center m-0">
                Recomendado: use sua conta Google <strong>cantorescn@gmail.com</strong> (não usa
                senha do site).
              </p>

              {googleError && (
                <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                  {googleError}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-light-outline-variant" />
              <span className="text-[12px] text-light-on-surface-variant whitespace-nowrap">
                ou acesso alternativo local (sem Firebase)
              </span>
              <div className="flex-1 h-px bg-light-outline-variant" />
            </div>

            {authConfigured === null ? (
              <div className="py-4 text-center text-[14px] text-light-on-surface-variant">
                Consultando estado da autenticação...
              </div>
            ) : authConfigured === false ? (
              <form onSubmit={handleAdminSetup} className="flex flex-col gap-4">
                {authError && (
                  <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                    {authError}
                  </div>
                )}

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    E-mail do administrador
                  </span>
                  <div className="relative flex items-center">
                    <Mail
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="email"
                      inputMode="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmailDraft(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Defina a senha inicial
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Mínimo de 8 caracteres"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Confirmar senha
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {authSubmitting ? 'Salvando...' : 'Configurar e acessar Admin'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminLogin} className="flex flex-col gap-4">
                {authError && (
                  <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                    {authError}
                  </div>
                )}

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    E-mail do administrador
                  </span>
                  <div className="relative flex items-center">
                    <Mail
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="email"
                      inputMode="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmailDraft(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">Senha</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Digite a senha do administrador"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {authSubmitting ? 'Verificando...' : 'Entrar no Admin'}
                </button>
              </form>
            )}
          </article>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      rightBadge="admin-protected"
      avatarOverride={{
        initials: currentUser.initials,
        name: currentUser.name,
        roleLabel: 'Administrador',
      }}
    >
      <ToastBanner />

      {/* Cabeçalho */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-light-outline-variant pb-5">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface">
            Administração e Equipes
          </h1>
          <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
            Gerencie aprovações de usuários, paróquias, identidade visual do site, funções da
            missa e comunicados por WhatsApp ou e-mail.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isFirebaseAdmin && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Firebase sincronizado</span>
            </span>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sair</span>
          </button>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Enviar convite</span>
          </button>
        </div>
      </section>

      {/* Banner de inicialização única do Firestore */}
      {isFirebaseAdmin && firebaseSeeded === false && (
        <section className="rounded-[8px] border border-light-primary/30 bg-light-surface-container-low p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <span className="w-9 h-9 rounded-[6px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[15px] font-semibold text-light-on-surface">
                Banco de dados Firebase ainda vazio
              </h2>
              <p className="text-[13px] leading-[19px] text-light-on-surface-variant m-0">
                Clique no botão ao lado para gravar as cifras iniciais, missas, equipes,
                identidade visual e o estado do projetor no Firestore.
              </p>
              {seedError && (
                <p className="text-[12px] font-semibold text-light-error mt-1 m-0">{seedError}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedFirebase}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors shrink-0"
          >
            <CloudUpload className="w-4 h-4" aria-hidden="true" />
            <span>{seeding ? 'Inicializando...' : 'Inicializar dados no Firebase'}</span>
          </button>
        </section>
      )}

      {/* Abas de Gestão */}
      <div className="flex flex-col gap-6">
        <div
          role="tablist"
          aria-label="Seções administrativas"
          className="grid grid-cols-3 p-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant max-w-2xl"
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'usuarios'}
            onClick={() => setTab('usuarios')}
            className={`py-2 px-3 rounded-[4px] text-[12px] font-semibold cursor-pointer transition-colors ${
              tab === 'usuarios'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Usuários ({pendingUsers.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'mensagens'}
            onClick={() => setTab('mensagens')}
            className={`py-2 px-3 rounded-[4px] text-[12px] font-semibold cursor-pointer transition-colors ${
              tab === 'mensagens'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Mensagens e Equipes
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'site'}
            onClick={() => setTab('site')}
            className={`py-2 px-3 rounded-[4px] text-[12px] font-semibold cursor-pointer transition-colors ${
              tab === 'site'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Visual e Funções
          </button>
        </div>

        {/* Painel 1: Usuários */}
        {tab === 'usuarios' && (
          <section className="flex flex-col gap-6">
            <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                    Aprovações Pendentes
                  </h2>
                  <span className="text-[12px] text-light-on-surface-variant">
                    Defina o nível de acesso antes de liberar a conta.
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-primary text-[12px] font-semibold tabular-nums">
                  {pendingUsers.length}{' '}
                  {pendingUsers.length === 1 ? 'solicitação' : 'solicitações'}
                </span>
              </header>

              {pendingUsers.length === 0 ? (
                <p className="text-[14px] text-light-on-surface-variant py-4 text-center">
                  Nenhuma solicitação pendente no momento.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {pendingUsers.map((req) => {
                    const selectedRole = roleSelections[req.id] || req.requestedRole;
                    return (
                      <div
                        key={req.id}
                        className="py-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[16px] font-semibold text-light-on-surface">
                              {req.name}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                              {req.requestedRole}
                            </span>
                          </div>
                          <span className="text-[12px] text-light-on-surface-variant tabular-nums">
                            Nasc.: {req.birthDate} · {req.email} · WhatsApp: {req.whatsapp}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Função de acesso para ${req.name}`}
                            value={selectedRole}
                            onChange={(e) =>
                              setRoleSelections((prev) => ({
                                ...prev,
                                [req.id]: e.target.value as UserRole,
                              }))
                            }
                            className="min-h-[40px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] text-light-on-surface"
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => approvePendingUser(req.id, selectedRole)}
                            className="px-4 py-1.5 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer hover:bg-light-primary-container"
                          >
                            Aprovar
                          </button>

                          <button
                            type="button"
                            onClick={() => rejectPendingUser(req.id)}
                            className="px-4 py-1.5 min-h-[40px] rounded-[6px] border border-light-outline-variant text-light-on-surface text-[12px] font-semibold cursor-pointer hover:bg-light-surface-container-low"
                          >
                            Recusar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Membros Ativos */}
            <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface border-b border-light-outline-variant pb-3">
                Membros Ativos ({activeUsers.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activeUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-[6px] border border-light-outline-variant bg-light-surface flex items-center gap-3"
                  >
                    <span className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary text-[12px] font-semibold flex items-center justify-center shrink-0">
                      {u.initials}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-semibold text-light-on-surface truncate">
                        {u.name}
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant truncate">
                        {u.role} · {u.team}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}

        {/* Painel 2: Mensagens e Equipes */}
        {tab === 'mensagens' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <article className="lg:col-span-7 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <header className="border-b border-light-outline-variant pb-3">
                <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                  Enviar Comunicado para Equipe
                </h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Cada membro recebe a mensagem identificada com o nome da sua equipe via WhatsApp
                  ou e-mail.
                </p>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Equipe destinatária
                  </span>
                  <select
                    value={msgTeam}
                    onChange={(e) => setMsgTeam(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.membersCount} membros)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">Assunto</span>
                  <select
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                  >
                    <option>Playlist da próxima missa</option>
                    <option>Aviso de ensaio</option>
                    <option>Escala mensal</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Mensagem para os membros
                </span>
                <textarea
                  rows={4}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  className="w-full p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-light-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendWhatsapp}
                      onChange={(e) => setSendWhatsapp(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span>WhatsApp</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-light-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span>E-mail</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleSendTeamMessage}
                  className="px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  Enviar comunicado
                </button>
              </div>

              {dispatchLogs.length > 0 && (
                <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-2">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant">
                    Envios recentes
                  </span>
                  {dispatchLogs.slice(0, 3).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-light-on-surface">
                        <span>
                          {log.subject} · {log.team}
                        </span>
                        <span className="text-light-on-surface-variant tabular-nums">
                          {log.sentAt}
                        </span>
                      </div>
                      <p className="text-light-on-surface-variant mt-0.5">
                        Canais: {log.channels.join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <aside className="lg:col-span-5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface border-b border-light-outline-variant pb-3">
                Equipes da Paróquia
              </h2>

              <div className="flex flex-col divide-y divide-light-outline-variant">
                {teams.map((team) => {
                  const isExpanded = managedTeamId === team.id;
                  return (
                    <div key={team.id} className="py-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="text-[16px] font-semibold text-light-on-surface">
                            {team.name}
                          </span>
                          <span className="text-[12px] text-light-on-surface-variant">
                            Líder: {team.leader} · {team.membersCount} membros
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setManagedTeamId(isExpanded ? null : team.id)}
                          className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer"
                        >
                          {isExpanded ? 'Fechar' : 'Gerenciar'}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                          <ul className="text-[12px] text-light-on-surface-variant space-y-1">
                            {team.members.map((m, i) => (
                              <li key={i}>· {m}</li>
                            ))}
                          </ul>
                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              value={newMemberName}
                              onChange={(e) => setNewMemberName(e.target.value)}
                              placeholder="Nome (instrumento)"
                              className="flex-1 min-h-[36px] px-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newMemberName.trim()) return;
                                addTeamMember(team.id, newMemberName.trim());
                                setNewMemberName('');
                                showToast(`Integrante adicionado à ${team.name}.`);
                              }}
                              className="px-3 min-h-[36px] rounded-[6px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold cursor-pointer"
                            >
                              Incluir
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          </section>
        )}

        {/* Painel 3: Visual e Funções */}
        {tab === 'site' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Identidade Visual */}
            <article className="lg:col-span-6 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface border-b border-light-outline-variant pb-3">
                Identidade Visual do Site
              </h2>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Nome da Paróquia / Portal
                </span>
                <input
                  type="text"
                  value={parishName}
                  onChange={(e) => setParishName(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Link do logotipo da paróquia
                </span>
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://paroquia.org.br/logo.png"
                  className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                />
              </label>

              <div className="flex flex-wrap items-center gap-6">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Cor principal
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-16 h-10 rounded-[6px] border border-light-outline-variant cursor-pointer"
                    />
                    <span className="font-mono text-[12px] text-light-on-surface-variant">
                      {primaryColor}
                    </span>
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Cor de destaque
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-16 h-10 rounded-[6px] border border-light-outline-variant cursor-pointer"
                    />
                    <span className="font-mono text-[12px] text-light-on-surface-variant">
                      {secondaryColor}
                    </span>
                  </div>
                </label>
              </div>

              <button
                type="button"
                onClick={handleSaveBranding}
                className="self-start px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                Salvar identidade
              </button>
            </article>

            {/* Funções das Cifras (16) */}
            <article className="lg:col-span-6 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
                <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                  Funções das Cifras ({liturgicalFunctions.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setNewFnModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nova função</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {liturgicalFunctions.map((fn) => (
                  <span
                    key={fn}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low text-[12px] font-semibold text-light-on-surface"
                  >
                    <span>{fn}</span>
                    {liturgicalFunctions.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remover função ${fn}`}
                        onClick={() => {
                          removeLiturgicalFunction(fn);
                          showToast(`Função "${fn}" removida.`);
                        }}
                        className="text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </article>

            {/* Salmo do Dia e Liturgia (Página Inicial) */}
            <article className="lg:col-span-12 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                    Salmo do Dia e Liturgia (Página Inicial)
                  </h2>
                  <p className="text-[12px] text-light-on-surface-variant m-0">
                    Por padrão, o Salmo do dia é carregado da Liturgia Canção Nova. Informe um link
                    do YouTube caso deseje exibir um vídeo de ensaio ou melodia.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                  {youtubePsalmUrl.trim() ? 'YouTube configurado' : 'Padrão ativo: Canção Nova'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Link da Liturgia Canção Nova (padrão)
                  </span>
                  <input
                    type="url"
                    value={cancaoNovaUrl}
                    onChange={(e) => setCancaoNovaUrl(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Link do YouTube para vídeo do Salmo (opcional)
                  </span>
                  <input
                    type="url"
                    value={youtubePsalmUrl}
                    onChange={(e) => setYoutubePsalmUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <span className="text-[12px] text-light-on-surface-variant">
                  Se o campo do YouTube ficar em branco, a página inicial exibirá o Salmo da
                  Liturgia Canção Nova.
                </span>
                <button
                  type="button"
                  onClick={handleSavePsalmConfig}
                  className="px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  Salvar link do Salmo
                </button>
              </div>
            </article>
          </section>
        )}
      </div>

      {/* Modal: Nova Função Litúrgica */}
      {newFnModalOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setNewFnModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
              Adicionar nova função
            </h2>
            <form onSubmit={handleAddFunction} className="flex flex-col gap-3">
              <input
                type="text"
                value={newFnName}
                onChange={(e) => setNewFnName(e.target.value)}
                placeholder="Ex.: Ação de Graças"
                className="min-h-[44px] px-3 rounded-[6px] border border-light-outline-variant text-[14px]"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewFnModalOpen(false)}
                  className="px-4 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <AdminContent />
    </Suspense>
  );
}
