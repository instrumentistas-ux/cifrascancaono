'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Cast,
  CheckCircle2,
  Church,
  Headphones,
  Library,
  LogIn,
  Mail,
  MessageCircle,
  Music,
  PlaySquare,
  Shield,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useParish } from '@/components/ParishContext';
import { extractYouTubeVideoId } from '@/lib/chords';
import { sanitizeHttpUrl } from '@/lib/utils';
import type { UserRole } from '@/lib/types';

const ROLE_OPTIONS: { role: UserRole; label: string; icon: typeof Music }[] = [
  { role: 'Músico', label: 'Músico', icon: Music },
  { role: 'Pascom', label: 'Pascom', icon: Cast },
  { role: 'Secretaria', label: 'Secretaria', icon: UserCog },
  { role: 'Pároco', label: 'Pároco', icon: Church },
  { role: 'Admin', label: 'Adm', icon: Shield },
];

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'login' ? 'login' : 'register';
  const {
    branding,
    authAdminEmail,
    authConfigured,
    firebaseUser,
    addPendingUser,
    getLiturgyForDate,
    login,
    setupAdminPassword,
    signInWithGoogle,
    showToast,
  } = useParish();

  const [authTab, setAuthTab] = useState<'register' | 'login'>(initialTab);
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [selectedRole, setSelectedRole] = useState<UserRole>('Músico');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regError, setRegError] = useState('');

  // Login & initial admin setup state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const [showVideoEmbed, setShowVideoEmbed] = useState(false);

  const todayLiturgy = getLiturgyForDate('2026-12-30');
  const youtubeId = extractYouTubeVideoId(branding.youtubePsalmUrl);
  const safeCancaoNovaUrl =
    sanitizeHttpUrl(branding.cancaoNovaUrl) || 'https://liturgia.cancaonova.com/pb/';

  const handleContinueStep = () => {
    if (!fullName.trim() || !email.trim()) {
      setRegError('Preencha ao menos seu nome completo e e-mail para continuar.');
      return;
    }
    setRegError('');
    setRegStep(2);
  };

  const handleSubmitRegister = () => {
    if (password.length > 0 && password.length < 4) {
      setRegError('Use uma senha mais segura.');
      return;
    }
    setRegError('');
    addPendingUser({
      name: fullName.trim() || 'Novo Integrante',
      birthDate: birthDate.trim() || '01/01/1995',
      email: email.trim() || 'membro@paroquia.org.br',
      whatsapp: whatsapp.trim() || '(11) 99000-0000',
      requestedRole: selectedRole,
    });
    setRegStep(3);
  };

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Informe seu e-mail e senha para entrar.');
      return;
    }
    setLoginLoading(true);
    const result = await login(loginEmail, loginPassword);
    setLoginLoading(false);
    if (!result.ok) {
      setLoginError(result.error);
      if (result.needsSetup) {
        setSetupMode(true);
        if (!loginEmail.trim()) setLoginEmail(authAdminEmail);
      }
      return;
    }
    showToast(`Bem-vindo, ${result.user.name} (${result.user.role}).`);
    router.push('/painel');
  };

  const handleGoogleSignIn = async () => {
    setLoginError('');
    setLoginLoading(true);
    const result = await signInWithGoogle();
    setLoginLoading(false);
    if (!result.ok) {
      setLoginError(result.error);
      return;
    }
    showToast(`Bem-vindo, ${result.user.name} (${result.user.role}).`);
    router.push(result.user.role === 'Admin' ? '/admin' : '/painel');
  };

  const handleSetupAdmin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoginError('');
    const targetEmail = (loginEmail.trim() || authAdminEmail).toLowerCase();
    if (loginPassword.length < 8) {
      setLoginError('A senha inicial deve ter pelo menos 8 caracteres.');
      return;
    }
    if (loginPassword !== setupConfirmPassword) {
      setLoginError('As senhas digitadas não conferem.');
      return;
    }
    setLoginLoading(true);
    const result = await setupAdminPassword(targetEmail, loginPassword);
    setLoginLoading(false);
    if (!result.ok) {
      setLoginError(result.error);
      return;
    }
    setSetupConfirmPassword('');
    setSetupMode(false);
    showToast(`Acesso administrativo configurado para ${result.user.email}.`);
    router.push('/admin');
  };

  const focusAuth = (tab: 'register' | 'login') => {
    setAuthTab(tab);
    if (tab === 'register' && regStep === 3) {
      setRegStep(1);
    }
    const el = document.getElementById('auth-card');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Cabeçalho */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 text-light-on-surface">
            <span className="w-10 h-10 rounded-[6px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Music className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-headline text-[18px] sm:text-[20px] font-semibold text-light-on-surface">
                Cifra Católica - Canção Nova
              </span>
              <span className="text-[12px] text-light-on-surface-variant">
                {branding.parishName}
              </span>
            </span>
          </Link>

          <nav aria-label="Acesso rápido" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => focusAuth('login')}
              className="inline-flex items-center justify-center px-4 sm:px-6 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer transition-colors"
            >
              Iniciar sessão
            </button>
            <button
              type="button"
              onClick={() => focusAuth('register')}
              className="inline-flex items-center justify-center px-4 sm:px-6 py-2 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container whitespace-nowrap cursor-pointer transition-colors"
            >
              Inscreva-se
            </button>
          </nav>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1">
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Coluna Esquerda: Hero + Salmo do Dia + Pilares */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col gap-6"
          >
            <div className="flex flex-col gap-4">
              <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                <Church className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pastoral de Música e Pascom</span>
              </span>

              <h1 className="font-headline text-[32px] leading-[38px] sm:text-[44px] sm:leading-[52px] tracking-[-0.5px] font-semibold text-light-on-surface text-balance">
                Música, liturgia e projeção em comunhão.
              </h1>

              <p className="text-[16px] leading-[24px] text-light-on-surface-variant max-w-prose">
                Organize cifras católicas com mudança de tom e modo cantor, acompanhe a liturgia
                diária e envie letras e avisos direto para o projetor da assembleia.
              </p>
            </div>

            {/* Figura do Salmo do Dia (Imagem Padrão ou Vídeo do YouTube) */}
            <div className="rounded-[8px] overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
              <div className="relative h-56 w-full bg-dark-surface">
                {youtubeId && showVideoEmbed ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
                    title="Vídeo do Salmo do Dia"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : (
                  <>
                    <Image
                      src={
                        youtubeId
                          ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
                          : '/images/parish_music_hero.jpg'
                      }
                      alt="Salmo do Dia — Violão e hinário católico sobre banco de madeira iluminado pela luz da manhã"
                      fill
                      priority
                      unoptimized={Boolean(youtubeId)}
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15 pointer-events-none" />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant text-[12px] font-semibold text-light-on-surface">
                      <Music className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                      <span>Salmo do Dia · {todayLiturgy.psalmRef}</span>
                    </span>
                    {youtubeId ? (
                      <button
                        type="button"
                        onClick={() => setShowVideoEmbed(true)}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer hover:bg-light-primary-container transition-colors"
                      >
                        <PlaySquare className="w-4 h-4" aria-hidden="true" />
                        <span>Assistir vídeo do Salmo</span>
                      </button>
                    ) : (
                      <Link
                        href="/admin?tab=site"
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:bg-light-primary-container transition-colors"
                      >
                        <PlaySquare className="w-4 h-4" aria-hidden="true" />
                        <span>Capa do vídeo quando YouTube ativo</span>
                      </Link>
                    )}
                  </>
                )}
              </div>

              <div className="p-4 border-t border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-light-primary">
                    Salmo do Dia · {todayLiturgy.psalmRef}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                    {youtubeId ? 'Vídeo YouTube ativo' : 'Padrão: Canção Nova'}
                  </span>
                </div>
                <p className="font-headline text-[16px] font-semibold text-light-on-surface">
                  “{todayLiturgy.psalmRefrain}”
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a
                    href={safeCancaoNovaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-light-primary hover:underline"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Ler salmo na Canção Nova</span>
                  </a>
                  <span className="text-[12px] text-light-on-surface-variant">
                    Link ou vídeo do YouTube configurável no Admin
                  </span>
                </div>
              </div>
            </div>

            {/* Pilares da Paróquia */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/cifras"
                className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-2 hover:border-light-primary hover:bg-light-surface-container-low transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Library className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
                  <h2 className="text-[16px] font-semibold text-light-on-surface">
                    Cifras e Modo Cantor
                  </h2>
                </div>
                <p className="text-[12px] leading-[18px] text-light-on-surface-variant">
                  Cole músicas de qualquer lugar, altere o tom e oculte cifras para os cantores.
                </p>
              </Link>

              <Link
                href="/projetor"
                className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-2 hover:border-light-primary hover:bg-light-surface-container-low transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Cast className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
                  <h2 className="text-[16px] font-semibold text-light-on-surface">
                    Projetor 2ª Tela
                  </h2>
                </div>
                <p className="text-[12px] leading-[18px] text-light-on-surface-variant">
                  Projete letras, leituras da Canção Nova e avisos da Pascom em tela dedicada.
                </p>
              </Link>
            </div>
          </motion.div>

          {/* Coluna Direita: Cartão Central de Cadastro e Login */}
          <motion.div
            id="auth-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-6">
              <header className="flex flex-col gap-1">
                <h2 className="font-headline text-[24px] leading-[30px] font-semibold text-light-on-surface">
                  Acesse sua paróquia
                </h2>
                <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
                  Novos cadastros recebem aprovação do Administrador ou Líder de Paróquia.
                </p>
              </header>

              {/* Tabs */}
              <div className="flex flex-col gap-6">
                <div
                  role="tablist"
                  aria-label="Escolha entre cadastro ou entrada"
                  className="grid grid-cols-2 p-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant"
                >
                  <button
                    role="tab"
                    type="button"
                    aria-selected={authTab === 'register'}
                    onClick={() => setAuthTab('register')}
                    className={`py-2 px-4 rounded-[4px] text-[14px] font-semibold transition-colors cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Inscreva-se
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={authTab === 'login'}
                    onClick={() => setAuthTab('login')}
                    className={`py-2 px-4 rounded-[4px] text-[14px] font-semibold transition-colors cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Iniciar sessão
                  </button>
                </div>

                {/* Painel Cadastro em 2 Etapas */}
                {authTab === 'register' ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
                      <span className="text-[12px] font-semibold text-light-primary">
                        {regStep === 1 && 'Etapa 1 de 2 · Dados pessoais'}
                        {regStep === 2 && 'Etapa 2 de 2 · Função na paróquia'}
                        {regStep === 3 && 'Solicitação concluída'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-1.5 rounded-full bg-light-primary" />
                        <span
                          className={`w-6 h-1.5 rounded-full ${
                            regStep >= 2 ? 'bg-light-primary' : 'bg-light-outline-variant'
                          }`}
                        />
                      </div>
                    </div>

                    {regError && (
                      <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                        {regError}
                      </div>
                    )}

                    {regStep === 1 && (
                      <div className="flex flex-col gap-4">
                        <label className="flex flex-col gap-1">
                          <span className="text-[12px] font-semibold text-light-on-surface">
                            Nome completo
                          </span>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Ex.: Mariana Oliveira Santos"
                            className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                          />
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label className="flex flex-col gap-1">
                            <span className="text-[12px] font-semibold text-light-on-surface">
                              Data de nascimento
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={birthDate}
                              onChange={(e) => setBirthDate(e.target.value)}
                              placeholder="DD/MM/AAAA"
                              className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                            />
                          </label>

                          <label className="flex flex-col gap-1">
                            <span className="text-[12px] font-semibold text-light-on-surface">
                              WhatsApp
                            </span>
                            <div className="relative flex items-center">
                              <MessageCircle
                                className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                                aria-hidden="true"
                              />
                              <input
                                type="tel"
                                inputMode="tel"
                                value={whatsapp}
                                onChange={(e) => setWhatsapp(e.target.value)}
                                placeholder="(11) 99876-5432"
                                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                              />
                            </div>
                          </label>
                        </div>

                        <label className="flex flex-col gap-1">
                          <span className="text-[12px] font-semibold text-light-on-surface">
                            E-mail
                          </span>
                          <div className="relative flex items-center">
                            <Mail
                              className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              type="email"
                              inputMode="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="mariana@paroquia.org.br"
                              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                            />
                          </div>
                        </label>

                        <button
                          type="button"
                          onClick={handleContinueStep}
                          className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
                        >
                          <span>Continuar para função</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {regStep === 2 && (
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                          <span className="text-[12px] font-semibold text-light-on-surface">
                            Qual sua função na paróquia?
                          </span>
                          <div
                            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                            role="radiogroup"
                            aria-label="Função na paróquia"
                          >
                            {ROLE_OPTIONS.map(({ role, label, icon: Icon }) => {
                              const active = selectedRole === role;
                              return (
                                <button
                                  key={role}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setSelectedRole(role)}
                                  className={`px-3 py-2.5 rounded-[6px] border text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                                    active
                                      ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                                      : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
                                  }`}
                                >
                                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>{label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <label className="flex flex-col gap-1">
                          <span className="text-[12px] font-semibold text-light-on-surface">
                            Crie uma senha
                          </span>
                          <input
                            type="password"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Mínimo de 8 caracteres"
                            className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                          />
                        </label>

                        <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex items-start gap-2">
                          <ShieldCheck
                            className="w-4 h-4 text-light-secondary mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <p className="text-[12px] leading-[18px] text-light-on-surface-variant">
                            Seu acesso será liberado após aprovação do Administrador ou Líder de
                            Paróquia.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRegStep(1)}
                            className="px-4 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
                          >
                            Voltar
                          </button>
                          <button
                            type="button"
                            onClick={handleSubmitRegister}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-2 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
                          >
                            <span>Solicitar cadastro</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {regStep === 3 && (
                      <div className="p-4 rounded-[8px] bg-light-secondary-container text-light-on-secondary-container flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span className="text-[16px] font-semibold">Solicitação enviada</span>
                        </div>
                        <p className="text-[13px] leading-[19px]">
                          O líder da {branding.parishName} recebeu seus dados ({selectedRole}) e
                          confirmará seu acesso pelo WhatsApp ou e-mail.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <Link
                            href="/painel"
                            className="px-4 py-2 rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold"
                          >
                            Entrar no painel
                          </Link>
                          <Link
                            href="/admin"
                            className="text-[12px] font-semibold underline"
                          >
                            Ver fila no Admin
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                ) : setupMode ? (
                  /* Configuração inicial do Administrador */
                  <form onSubmit={handleSetupAdmin} className="flex flex-col gap-4">
                    <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                      <span className="text-[12px] font-semibold text-light-primary">
                        Configuração inicial do administrador
                      </span>
                      <p className="text-[12px] leading-[18px] text-light-on-surface-variant m-0">
                        Defina a senha inicial da conta administrativa{' '}
                        <strong className="text-light-on-surface">{authAdminEmail}</strong>. Ela
                        será protegida com hash no servidor.
                      </p>
                    </div>

                    {loginError && (
                      <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                        {loginError}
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
                          value={loginEmail || authAdminEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder={authAdminEmail}
                          className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                        />
                      </div>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[12px] font-semibold text-light-on-surface">
                        Nova senha do administrador
                      </span>
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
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
                        value={setupConfirmPassword}
                        onChange={(e) => setSetupConfirmPassword(e.target.value)}
                        placeholder="Repita a senha"
                        className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                      />
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSetupMode(false);
                          setLoginError('');
                        }}
                        className="px-4 py-2.5 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        disabled={loginLoading}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
                      >
                        <span>
                          {loginLoading ? 'Configurando...' : 'Definir senha e entrar'}
                        </span>
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Painel Login */
                  <form onSubmit={handleLogin} className="flex flex-col gap-4">
                    {loginError && (
                      <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                        {loginError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={loginLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      <LogIn className="w-4 h-4 text-light-primary" aria-hidden="true" />
                      <span>
                        {firebaseUser
                          ? `Continuar com Google (${firebaseUser.email})`
                          : 'Entrar com Google'}
                      </span>
                    </button>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-px bg-light-outline-variant" />
                      <span className="text-[12px] text-light-on-surface-variant whitespace-nowrap">
                        ou entrar com e-mail
                      </span>
                      <div className="flex-1 h-px bg-light-outline-variant" />
                    </div>

                    {authConfigured === false && (
                      <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="text-light-on-surface-variant">
                          Primeiro acesso do administrador ({authAdminEmail}) ainda não configurado.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setLoginEmail(authAdminEmail);
                            setLoginError('');
                            setSetupMode(true);
                          }}
                          className="font-semibold text-light-primary hover:underline cursor-pointer"
                        >
                          Configurar senha inicial
                        </button>
                      </div>
                    )}

                    <label className="flex flex-col gap-1">
                      <span className="text-[12px] font-semibold text-light-on-surface">
                        E-mail ou usuário
                      </span>
                      <div className="relative flex items-center">
                        <Mail
                          className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="email"
                          inputMode="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder={authAdminEmail}
                          className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                        />
                      </div>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[12px] font-semibold text-light-on-surface">
                        Senha
                      </span>
                      <input
                        type="password"
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setForgotSent(true)}
                        className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer"
                      >
                        Esqueci minha senha
                      </button>
                      <span className="text-[12px] text-light-on-surface-variant">
                        Verificação segura no servidor
                      </span>
                    </div>

                    {forgotSent && (
                      <p className="text-[12px] p-2.5 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant">
                        Para redefinir a senha administrativa, atualize a variável ADMIN_PASSWORD nas
                        configurações de ambiente.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      <span>{loginLoading ? 'Verificando...' : 'Entrar na paróquia'}</span>
                    </button>

                    <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between text-[12px] text-light-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <Headphones className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                        Acesso rápido ao repertório:
                      </span>
                      <Link href="/painel" className="font-semibold text-light-primary hover:underline">
                        Abrir Painel Principal
                      </Link>
                    </div>
                  </form>
                )}
              </div>
            </article>
          </motion.div>
        </section>
      </main>

      {/* Rodapé */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest py-4">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-[12px] text-light-on-surface-variant">
          <span>{branding.portalName} · Repertório, Liturgia Diária e Projeção</span>
          <span>
            Perfis: Administrador · Líder de Paróquia · Líder de Equipe · Pascom · Músico
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <HomeContent />
    </Suspense>
  );
}
