'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';
import { extractLyricsOnly } from '@/lib/chords';
import { sanitizeHttpUrl } from '@/lib/utils';

export default function ProjetorControlPage() {
  const {
    songs,
    projector,
    firebaseSyncActive,
    sendToProjector,
    refreshProjector,
    getLiturgyForDate,
  } = useParish();
  const [tab, setTab] = useState<'letras' | 'liturgia' | 'avisos'>('letras');

  const [imageUrl, setImageUrl] = useState(projector.imageUrl || '');
  const [pinImage, setPinImage] = useState(projector.pinImage ?? true);
  const [fixedNotice, setFixedNotice] = useState(projector.fixedNotice);
  const [freeNotice, setFreeNotice] = useState(projector.freeNotice);
  const safeProjectorImageUrl = sanitizeHttpUrl(projector.imageUrl || '');

  useEffect(() => {
    if (firebaseSyncActive) return;
    void refreshProjector();
    const interval = window.setInterval(() => {
      void refreshProjector();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [firebaseSyncActive, refreshProjector]);

  const liturgy = getLiturgyForDate('2026-12-30');

  const projectSong = (title: string, fn: string, content: string) => {
    sendToProjector(
      {
        category: `Música · ${fn}`,
        title,
        content,
        imageUrl: pinImage ? imageUrl : '',
      },
      `Letra de "${title}" projetada na 2ª tela.`
    );
  };

  const projectReading = (title: string, content: string) => {
    sendToProjector(
      {
        category: 'Liturgia Diária',
        title,
        content,
      },
      `${title} enviado para a 2ª tela.`
    );
  };

  const handleProjectFreeNotice = () => {
    sendToProjector(
      {
        category: 'Comunicado Pascom',
        title: 'Aviso Paroquial',
        content: freeNotice.trim() || 'Paróquia Santo Antônio · Sejam bem-vindos',
        imageUrl: imageUrl.trim(),
        pinImage,
        fixedNotice,
        freeNotice,
      },
      'Aviso da Pascom projetado na 2ª tela.'
    );
  };

  const handleProjectFixedNotice = () => {
    sendToProjector(
      {
        category: 'Fundo alternado',
        title: 'Aviso Fixo',
        content: fixedNotice.trim() || 'Paróquia Santo Antônio · Sejam bem-vindos',
        imageUrl: pinImage ? imageUrl.trim() : '',
        pinImage,
        fixedNotice,
        freeNotice,
      },
      'Aviso fixo alternado na 2ª tela.'
    );
  };

  const handleClear = () => {
    sendToProjector(
      {
        category: 'Em espera',
        title: 'Tela em repouso',
        content: 'Paróquia Santo Antônio · Sejam bem-vindos',
        imageUrl: '',
      },
      '2ª tela em modo de espera.'
    );
  };

  return (
    <AppShell
      rightBadge="projector-active"
      avatarOverride={{
        initials: 'MO',
        name: 'Mariana Oliveira',
        roleLabel: 'Pascom · Líder',
      }}
    >
      <ToastBanner />

      {/* Cabeçalho */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-light-outline-variant pb-5">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface">
            Controle do Projetor
          </h1>
          <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
            Envie somente as letras das músicas, leituras da Canção Nova ou avisos da Pascom para
            a segunda tela da assembleia.
          </p>
        </div>

        <Link
          href="/projetor/tela"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container transition-colors"
        >
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
          <span>Abrir 2ª tela</span>
        </Link>
      </section>

      {/* Grade: Controles (7 col) + Prévia Ao Vivo (5 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div
            role="tablist"
            aria-label="Fontes do projetor"
            className="grid grid-cols-3 p-1 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant"
          >
            {(
              [
                { id: 'letras', label: 'Letras' },
                { id: 'liturgia', label: 'Liturgia' },
                { id: 'avisos', label: 'Comunicados' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`py-2 px-3 rounded-[4px] text-[12px] sm:text-[13px] font-semibold cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Painel Letras */}
          {tab === 'letras' && (
            <div className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col border-b border-light-outline-variant pb-3">
                <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                  Letras do Banco de Cifras
                </h2>
                <span className="text-[12px] text-light-on-surface-variant">
                  As cifras são removidas automaticamente na 2ª tela.
                </span>
              </div>

              <div className="flex flex-col divide-y divide-light-outline-variant max-h-[460px] overflow-y-auto pr-1">
                {songs.slice(0, 8).map((song) => {
                  const lyrics = extractLyricsOnly(song.lines);
                  const isLive = projector.title === song.title;
                  return (
                    <div
                      key={song.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-[12px] font-semibold text-light-primary">
                          {song.liturgicalFunction}
                        </span>
                        <span className="text-[16px] font-semibold text-light-on-surface truncate">
                          {song.title}
                        </span>
                        <span className="text-[12px] text-light-on-surface-variant truncate">
                          {lyrics}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => projectSong(song.title, song.liturgicalFunction, lyrics)}
                        className={`px-4 py-2 min-h-[40px] rounded-[6px] text-[12px] font-semibold shrink-0 cursor-pointer transition-colors ${
                          isLive
                            ? 'bg-light-primary text-light-on-primary'
                            : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                        }`}
                      >
                        Projeção
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Painel Liturgia */}
          {tab === 'liturgia' && (
            <div className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col border-b border-light-outline-variant pb-3">
                <span className="text-[12px] font-semibold text-light-secondary">
                  {liturgy.source}
                </span>
                <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                  {liturgy.liturgicalDay} · {liturgy.color}
                </h2>
              </div>

              <div className="flex flex-col gap-3">
                {(['leitura1', 'salmo', 'evangelho'] as const).map((key) => {
                  const r = liturgy.readings[key];
                  const preview = r.refrain || r.blocks[r.blocks.length - 1];
                  return (
                    <div
                      key={key}
                      className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2"
                    >
                      <span className="text-[15px] font-semibold text-light-on-surface">
                        {r.label}
                      </span>
                      <p className="text-[13px] leading-[19px] text-light-on-surface-variant m-0">
                        {preview}
                      </p>
                      <button
                        type="button"
                        onClick={() => projectReading(r.label, preview)}
                        className="self-start px-4 py-1.5 min-h-[36px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
                      >
                        Projeção
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Painel Comunicados */}
          {tab === 'avisos' && (
            <div className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface border-b border-light-outline-variant pb-3">
                Comunicados da Pascom
              </h2>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Link da imagem para projeção
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://paroquia.org.br/aviso-natal.jpg"
                    className="flex-1 min-w-[200px] min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                  />
                  <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-light-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pinImage}
                      onChange={(e) => setPinImage(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span>Fixar imagem</span>
                  </label>
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Aviso fixo (pano de fundo alternado)
                </span>
                <input
                  type="text"
                  value={fixedNotice}
                  onChange={(e) => setFixedNotice(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Aviso livre para projetar agora
                </span>
                <textarea
                  rows={3}
                  value={freeNotice}
                  onChange={(e) => setFreeNotice(e.target.value)}
                  placeholder="Escreva o aviso para a assembleia..."
                  className="w-full p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleProjectFreeNotice}
                  className="px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  Projetar aviso
                </button>
                <button
                  type="button"
                  onClick={handleProjectFixedNotice}
                  className="px-4 py-2.5 min-h-[44px] rounded-[6px] border border-light-outline-variant text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
                >
                  Alternar com aviso fixo
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Coluna Direita: Prévia Ao Vivo */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <span className="text-[16px] font-semibold text-light-on-surface">
                Prévia da 2ª Tela
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                {projector.category}
              </span>
            </header>

            <div className="relative aspect-video rounded-[6px] bg-dark-surface text-dark-on-surface p-6 flex flex-col items-center justify-center text-center gap-2 border border-dark-outline-variant overflow-hidden">
              {safeProjectorImageUrl && (
                <>
                  <img
                    src={safeProjectorImageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-black/50 pointer-events-none" />
                </>
              )}
              <span className="relative z-10 text-[12px] font-semibold text-dark-secondary">
                {projector.title}
              </span>
              <p className="relative z-10 font-headline text-[18px] sm:text-[20px] leading-[26px] text-dark-on-surface text-balance m-0">
                {projector.content}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
              <span className="text-[12px] text-light-on-surface-variant">
                Sem cifras visíveis para a assembleia
              </span>
              <div className="flex items-center gap-3">
                <Link
                  href="/projetor/tela"
                  className="text-[12px] font-semibold text-light-secondary hover:underline"
                >
                  Tela cheia
                </Link>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[12px] font-semibold text-light-primary hover:underline cursor-pointer"
                >
                  Limpar tela
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
