'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  EyeOff,
  Library,
  Megaphone,
  Plus,
  Send,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';
import { extractLyricsOnly } from '@/lib/chords';

export default function PainelPage() {
  const {
    songs,
    masses,
    pendingUsers,
    teams,
    announcements,
    currentUser,
    sendToProjector,
    addAnnouncement,
    getLiturgyForDate,
    showToast,
  } = useParish();

  const [singerMode, setSingerMode] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [alsoProject, setAlsoProject] = useState(true);

  const primaryMass = masses[0];
  const massSongs = primaryMass.playlist.slice(0, 5);
  const todayLiturgy = getLiturgyForDate('2026-12-30');
  const firstName = currentUser.name.split(' ')[0];

  const handleProjectSong = (title: string, fn: string, songId?: string) => {
    const matched = songs.find((s) => s.id === songId || s.title === title);
    const lyrics = matched
      ? extractLyricsOnly(matched.lines)
      : `${title} — letra enviada para acompanhamento da assembleia.`;
    sendToProjector(
      {
        category: `Música · ${fn}`,
        title,
        content: lyrics,
      },
      `Letra de ${fn} enviada ao projetor`
    );
  };

  const handleProjectReading = (label: string, content: string, toastText: string) => {
    sendToProjector(
      {
        category: 'Liturgia Diária · Canção Nova',
        title: label,
        content,
      },
      toastText
    );
  };

  const handleSendNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeBody.trim()) return;
    const title = noticeTitle.trim() || 'Aviso Paroquial';
    addAnnouncement({
      title,
      meta: 'Agora',
      body: noticeBody.trim(),
      tone: 'primary',
    });
    if (alsoProject) {
      sendToProjector(
        {
          category: 'Comunicado Pascom',
          title,
          content: noticeBody.trim(),
          freeNotice: noticeBody.trim(),
        },
        'Aviso publicado e enviado para a 2ª tela do projetor.'
      );
    } else {
      showToast('Aviso publicado nos comunicados da equipe.');
    }
    setNoticeTitle('');
    setNoticeBody('');
    setNoticeModalOpen(false);
  };

  return (
    <AppShell rightBadge="projector-button">
      <ToastBanner />

      {/* Boas-vindas e Ações Rápidas */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-wrap items-end justify-between gap-6 border-b border-light-outline-variant pb-6"
      >
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-secondary">
            Quarta-feira · 30 de Dezembro · {currentUser.team}
          </span>
          <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface text-balance">
            Paz e bem, {firstName}
          </h1>
          <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
            Repertório da próxima missa, leituras do dia e avisos da paróquia em um só lugar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNoticeModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <span>Enviar aviso</span>
          </button>

          <Link
            href="/cifras?new=1"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nova cifra</span>
          </Link>
        </div>
      </motion.section>

      {/* Grade Principal 12 Colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Coluna Principal (8 col) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Playlist da Próxima Missa */}
          <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-[22px] sm:text-[24px] leading-[30px] font-semibold text-light-on-surface">
                    Missa das 19h00 · Matriz
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold tabular-nums">
                    {massSongs.length} cantos
                  </span>
                </div>
                <p className="text-[12px] text-light-on-surface-variant">
                  Toque em qualquer música para abrir a cifra, ocultar acordes ou enviar letra ao
                  projetor.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSingerMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[6px] border text-[12px] font-semibold cursor-pointer transition-colors ${
                  singerMode
                    ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                    : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                }`}
              >
                {singerMode ? (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{singerMode ? 'Mostrar cifras' : 'Modo cantor'}</span>
              </button>
            </header>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {massSongs.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <Link
                    href={item.songId ? `/cifras?song=${item.songId}` : '/cifras'}
                    className="flex items-center gap-4 min-w-0 flex-1 group"
                  >
                    <span className="w-28 shrink-0 text-[12px] font-semibold text-light-primary">
                      {item.fn}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[16px] font-semibold text-light-on-surface group-hover:text-light-primary truncate transition-colors">
                        {item.title}
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant truncate">
                        {item.author}
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    {!singerMode && (
                      <span className="font-mono text-[13px] font-semibold text-light-primary bg-light-surface-container-low px-2.5 py-1 rounded-[6px] border border-light-outline-variant tabular-nums">
                        Tom: {item.key}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleProjectSong(item.title, item.fn, item.songId)}
                      className="px-3 py-1.5 min-h-[36px] rounded-[6px] border border-light-outline-variant text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
                    >
                      Projetar
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <footer className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12px] text-light-on-surface-variant">
                Última edição por {firstName} · hoje às 14:20
              </span>
              <Link
                href="/playlists"
                className="text-[14px] font-semibold text-light-primary hover:underline"
              >
                Editar playlist completa
              </Link>
            </footer>
          </article>

          {/* Atalhos de Gestão Paroquial */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
            <Link
              href="/cifras"
              className="h-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col justify-between gap-3 hover:border-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <Library className="w-5 h-5 text-light-primary" aria-hidden="true" />
                <span className="font-mono text-[14px] font-semibold text-light-on-surface-variant tabular-nums">
                  {songs.length}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[16px] font-semibold text-light-on-surface">
                  Banco de Cifras
                </h3>
                <p className="text-[12px] text-light-on-surface-variant">
                  Buscar por 16 momentos da missa.
                </p>
              </div>
            </Link>

            <Link
              href="/admin"
              className="h-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col justify-between gap-3 hover:border-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <UserCheck className="w-5 h-5 text-light-secondary" aria-hidden="true" />
                <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-primary text-[12px] font-semibold tabular-nums">
                  {pendingUsers.length} pendentes
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[16px] font-semibold text-light-on-surface">Aprovações</h3>
                <p className="text-[12px] text-light-on-surface-variant">
                  Novos músicos e cifras da Pascom.
                </p>
              </div>
            </Link>

            <Link
              href="/admin?tab=mensagens"
              className="h-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col justify-between gap-3 hover:border-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <Users className="w-5 h-5 text-light-primary" aria-hidden="true" />
                <span className="font-mono text-[14px] font-semibold text-light-on-surface-variant tabular-nums">
                  {teams.length}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[16px] font-semibold text-light-on-surface">
                  Equipes de Canto
                </h3>
                <p className="text-[12px] text-light-on-surface-variant">
                  Escalas e mensagens via WhatsApp.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Coluna Lateral (4 col) */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          {/* Liturgia Diária */}
          <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-secondary">
                  {todayLiturgy.source}
                </span>
                <h2 className="font-headline text-[20px] leading-[28px] font-semibold text-light-on-surface">
                  {todayLiturgy.liturgicalDay}
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface text-[12px] font-semibold shrink-0">
                {todayLiturgy.color}
              </span>
            </header>

            <div className="flex flex-col gap-2">
              <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    1ª Leitura
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant truncate">
                    1Jo 2,12-17
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleProjectReading(
                      todayLiturgy.readings.leitura1.label,
                      todayLiturgy.readings.leitura1.blocks[2],
                      '1ª Leitura enviada ao projetor'
                    )
                  }
                  className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer shrink-0"
                >
                  Projetar
                </button>
              </div>

              <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Salmo Responsorial
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant truncate">
                    {todayLiturgy.psalmRef} · O céu se rejubile
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleProjectReading(
                      todayLiturgy.readings.salmo.label,
                      todayLiturgy.psalmRefrain,
                      'Salmo enviado ao projetor'
                    )
                  }
                  className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer shrink-0"
                >
                  Projetar
                </button>
              </div>

              <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Evangelho
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant truncate">
                    Lc 2,36-40
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleProjectReading(
                      todayLiturgy.readings.evangelho.label,
                      todayLiturgy.readings.evangelho.blocks[2],
                      'Evangelho enviado ao projetor'
                    )
                  }
                  className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer shrink-0"
                >
                  Projetar
                </button>
              </div>
            </div>

            <footer className="pt-3 border-t border-light-outline-variant">
              <Link
                href="/liturgia"
                className="text-[12px] font-semibold text-light-primary hover:underline"
              >
                Ler liturgia completa
              </Link>
            </footer>
          </article>

          {/* Comunicados */}
          <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[20px] leading-[28px] font-semibold text-light-on-surface">
                Comunicados
              </h2>
              <Megaphone className="w-5 h-5 text-light-primary" aria-hidden="true" />
            </header>

            <div className="flex flex-col gap-3">
              {announcements.slice(0, 4).map((ann, idx) => (
                <div
                  key={ann.id}
                  className={`flex flex-col gap-1 ${
                    idx < Math.min(announcements.length, 4) - 1
                      ? 'border-b border-light-outline-variant pb-3'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[12px] font-semibold ${
                        ann.tone === 'secondary' ? 'text-light-secondary' : 'text-light-primary'
                      }`}
                    >
                      {ann.title}
                    </span>
                    <span className="text-[12px] text-light-on-surface-variant tabular-nums">
                      {ann.meta}
                    </span>
                  </div>
                  <p className="text-[12px] leading-[18px] text-light-on-surface-variant">
                    {ann.body}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </aside>
      </div>

      {/* Modal: Enviar Aviso */}
      {noticeModalOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setNoticeModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-modal-title"
            className="w-full max-w-md rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2
                id="notice-modal-title"
                className="font-headline text-[20px] font-semibold text-light-on-surface"
              >
                Enviar aviso à paróquia
              </h2>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setNoticeModalOpen(false)}
                className="w-9 h-9 rounded-[6px] border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <form onSubmit={handleSendNotice} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">Título</span>
                <input
                  type="text"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="Ex.: Ensaio da Equipe Santa Cecília"
                  className="min-h-[44px] px-3 rounded-[6px] border border-light-outline-variant text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">Mensagem</span>
                <textarea
                  rows={3}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Escreva o comunicado para a equipe ou assembleia..."
                  className="p-3 rounded-[6px] border border-light-outline-variant text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  required
                />
              </label>

              <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-light-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoProject}
                  onChange={(e) => setAlsoProject(e.target.checked)}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span>Projetar imediatamente na 2ª tela</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setNoticeModalOpen(false)}
                  className="px-4 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[14px] font-semibold text-light-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  Publicar aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
