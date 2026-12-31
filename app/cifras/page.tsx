'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Cast,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Eye,
  EyeOff,
  ListMusic,
  Search,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';
import {
  extractLyricsOnly,
  keyDelta,
  parseChordSheetInput,
  transposeChordLine,
  transposeKeyName,
} from '@/lib/chords';

function CifrasContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { songs, masses, liturgicalFunctions, addSong, sendToProjector, showToast } = useParish();

  const initialSongParam = searchParams.get('song');
  const initialNewParam = searchParams.get('new');
  const playlistParam = searchParams.get('playlist');
  const idxParam = searchParams.get('idx');

  const activePlaylistMass = useMemo(() => {
    if (!playlistParam) return null;
    return masses.find((m) => m.id === playlistParam) || null;
  }, [masses, playlistParam]);

  const parsedIdx = idxParam !== null ? Number.parseInt(idxParam, 10) : 0;
  const playlistIndex = useMemo(() => {
    if (!activePlaylistMass || activePlaylistMass.playlist.length === 0) return -1;
    if (Number.isNaN(parsedIdx)) return 0;
    return Math.min(Math.max(parsedIdx, 0), activePlaylistMass.playlist.length - 1);
  }, [activePlaylistMass, parsedIdx]);

  const activePlaylistItem =
    activePlaylistMass && playlistIndex >= 0
      ? activePlaylistMass.playlist[playlistIndex]
      : null;

  const isPlaylistMode = Boolean(activePlaylistMass && activePlaylistItem);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFn, setSelectedFn] = useState('Todas');
  const [selectedSongId, setSelectedSongId] = useState<string>(
    initialSongParam && songs.some((s) => s.id === initialSongParam)
      ? initialSongParam
      : songs[0]?.id || ''
  );
  // Store manual transpose overrides per context key so playlist changes reset cleanly
  const [manualTranspose, setManualTranspose] = useState<{
    contextKey: string;
    offset: number;
  } | null>(null);
  const [singerMode, setSingerMode] = useState(false);
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playlistMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPlaylistMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPlaylistMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [playlistMenuOpen]);

  // Import modal state
  const [importOpen, setImportOpen] = useState(initialNewParam === '1');
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newKey, setNewKey] = useState('G');
  const [newFn, setNewFn] = useState('Entrada');
  const [newRawText, setNewRawText] = useState('');
  const [formError, setFormError] = useState('');

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return songs.filter((song) => {
      const matchFn = selectedFn === 'Todas' || song.liturgicalFunction === selectedFn;
      if (!matchFn) return false;
      if (!q) return true;
      const lyrics = extractLyricsOnly(song.lines).toLowerCase();
      return (
        song.title.toLowerCase().includes(q) ||
        song.author.toLowerCase().includes(q) ||
        song.liturgicalFunction.toLowerCase().includes(q) ||
        lyrics.includes(q)
      );
    });
  }, [songs, searchQuery, selectedFn]);

  const playlistMatchedSong = useMemo(() => {
    if (!activePlaylistItem) return null;
    if (activePlaylistItem.songId) {
      const byId = songs.find((s) => s.id === activePlaylistItem.songId);
      if (byId) return byId;
    }
    const targetTitle = activePlaylistItem.title.trim().toLowerCase();
    return songs.find((s) => s.title.trim().toLowerCase() === targetTitle) || null;
  }, [activePlaylistItem, songs]);

  const activeSong = isPlaylistMode
    ? playlistMatchedSong
    : songs.find((s) => s.id === selectedSongId) || filteredSongs[0] || songs[0];

  const defaultTransposeOffset = useMemo(() => {
    if (!isPlaylistMode || !activePlaylistItem || !playlistMatchedSong) return 0;
    const rawDelta = keyDelta(playlistMatchedSong.key, activePlaylistItem.key);
    return rawDelta > 6 ? rawDelta - 12 : rawDelta;
  }, [isPlaylistMode, activePlaylistItem, playlistMatchedSong]);

  const transposeContextKey = isPlaylistMode
    ? `pl:${activePlaylistMass?.id}:${playlistIndex}:${activePlaylistItem?.id}`
    : `lib:${activeSong?.id || ''}`;

  const transposeOffset =
    manualTranspose && manualTranspose.contextKey === transposeContextKey
      ? manualTranspose.offset
      : defaultTransposeOffset;

  const setTransposeOffset = (updater: (prev: number) => number) => {
    setManualTranspose({
      contextKey: transposeContextKey,
      offset: updater(transposeOffset),
    });
  };

  const handleSelectSong = (id: string) => {
    setSelectedSongId(id);
    setManualTranspose(null);
  };

  const goToPlaylistIndex = (nextIdx: number) => {
    if (!activePlaylistMass) return;
    if (nextIdx < 0 || nextIdx >= activePlaylistMass.playlist.length) return;
    setPlaylistMenuOpen(false);
    setManualTranspose(null);
    router.replace(
      `/cifras?playlist=${encodeURIComponent(activePlaylistMass.id)}&idx=${nextIdx}`,
      { scroll: true }
    );
  };

  const prevPlaylistItem =
    activePlaylistMass && playlistIndex > 0
      ? activePlaylistMass.playlist[playlistIndex - 1]
      : null;
  const nextPlaylistItem =
    activePlaylistMass &&
    playlistIndex >= 0 &&
    playlistIndex < activePlaylistMass.playlist.length - 1
      ? activePlaylistMass.playlist[playlistIndex + 1]
      : null;

  const handleProjectSong = () => {
    if (!activeSong) return;
    const lyrics = extractLyricsOnly(activeSong.lines);
    sendToProjector(
      {
        category: `Música · ${activeSong.liturgicalFunction}`,
        title: activeSong.title,
        content: lyrics,
      },
      `Somente a letra de ${activeSong.title} enviada ao projetor.`
    );
  };

  const handleSaveSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newRawText.trim()) {
      setFormError('Informe o nome da música e cole a cifra ou letra.');
      return;
    }
    const parsed = parseChordSheetInput(newRawText);
    const created = addSong({
      title: newTitle.trim(),
      author: newAuthor.trim() || 'Acervo Paroquial',
      liturgicalFunction: newFn,
      key: newKey.trim() || 'C',
      formatLabel: parsed.formatLabel.replace('Formato: ', ''),
      lines: parsed.lines,
      approved: true,
    });
    setSelectedSongId(created.id);
    setManualTranspose(null);
    setImportOpen(false);
    setNewTitle('');
    setNewAuthor('');
    setNewKey('G');
    setNewRawText('');
    setFormError('');
    showToast(`Cifra "${created.title}" salva e adicionada ao repertório aprovado.`);
  };

  return (
    <AppShell rightBadge="projector-button">
      <ToastBanner />

      {/* Barra da Playlist (canto superior esquerdo: menu suspenso + navegação) */}
      {isPlaylistMode && activePlaylistMass && activePlaylistItem ? (
        <section className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Menu suspenso da Playlist no canto superior esquerdo */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setPlaylistMenuOpen((v) => !v)}
                aria-expanded={playlistMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2.5 px-4 py-2.5 min-h-[44px] rounded-[8px] border border-light-primary/40 bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors max-w-[320px] sm:max-w-[400px]"
              >
                <ListMusic className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span className="truncate">{activePlaylistMass.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[12px] font-semibold tabular-nums shrink-0">
                  {playlistIndex + 1}/{activePlaylistMass.playlist.length}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-light-on-surface-variant shrink-0 transition-transform ${
                    playlistMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {playlistMenuOpen && (
                <div
                  role="menu"
                  aria-label="Músicas da playlist"
                  className="absolute left-0 top-full mt-2 z-30 w-[300px] sm:w-[360px] max-h-[65vh] overflow-y-auto rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest shadow-lg p-2 flex flex-col gap-1"
                >
                  <div className="px-2.5 py-1.5 border-b border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant truncate">
                      {activePlaylistMass.title}
                    </span>
                    <span className="text-[11px] font-semibold text-light-secondary shrink-0">
                      {activePlaylistMass.playlist.length}{' '}
                      {activePlaylistMass.playlist.length === 1 ? 'canto' : 'cantos'}
                    </span>
                  </div>

                  {activePlaylistMass.playlist.map((item, idx) => {
                    const isCurrent = idx === playlistIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => goToPlaylistIndex(idx)}
                        className={`w-full text-left px-3 py-2.5 rounded-[6px] flex items-center gap-2.5 cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-light-surface-container-low border border-light-primary/40 text-light-primary'
                            : 'hover:bg-light-surface-container-low border border-transparent text-light-on-surface'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full bg-light-surface-container text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {isCurrent ? (
                            <Check className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-[11px] font-semibold text-light-secondary truncate">
                            {item.fn}
                          </span>
                          <span className="text-[14px] font-semibold truncate">{item.title}</span>
                        </div>
                        <span className="font-mono text-[12px] font-semibold text-light-on-surface-variant shrink-0 tabular-nums">
                          {item.key}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Link
              href="/playlists"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-[6px] text-[13px] font-semibold text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Voltar à playlist</span>
            </Link>
          </div>

          {/* Botões Anterior / Próxima no topo */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToPlaylistIndex(playlistIndex - 1)}
              disabled={!prevPlaylistItem}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[13px] font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Anterior</span>
            </button>
            <button
              type="button"
              onClick={() => goToPlaylistIndex(playlistIndex + 1)}
              disabled={!nextPlaylistItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:bg-light-primary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span className="hidden sm:inline">Próxima</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : (
        /* Cabeçalho + Busca (modo Biblioteca) */
        <section className="flex flex-col gap-4 border-b border-light-outline-variant pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface">
                Cifras Católicas
              </h1>
              <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
                Busque pelas {liturgicalFunctions.length} funções litúrgicas, transponha o tom na
                hora ou oculte as cifras para os cantores.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
            >
              <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              <span>Adicionar nova cifra</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-7">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Buscar música, autor ou trecho
                </span>
                <div className="relative flex items-center">
                  <Search
                    className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ex.: Eis-me aqui, Pe. Zezinho, Ofertório..."
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="md:col-span-5">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Função na missa ({liturgicalFunctions.length} momentos)
                </span>
                <select
                  value={selectedFn}
                  onChange={(e) => setSelectedFn(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  <option value="Todas">Todas as funções ({liturgicalFunctions.length})</option>
                  {liturgicalFunctions.map((fn) => (
                    <option key={fn} value={fn}>
                      {fn}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>
      )}

      {/* Área Principal: Lista (4 col) + Leitor (8 col) ou Leitor em largura total no modo Playlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {!isPlaylistMode && (
          <aside className="lg:col-span-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-light-on-surface-variant">
                Repertório aprovado
              </span>
              <span className="font-mono text-[13px] font-semibold text-light-on-surface-variant tabular-nums">
                {filteredSongs.length} {filteredSongs.length === 1 ? 'cifra' : 'cifras'}
              </span>
            </div>

            {filteredSongs.length === 0 ? (
              <div className="p-5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2 text-center">
                <p className="text-[14px] font-semibold text-light-on-surface">
                  Nenhuma cifra encontrada
                </p>
                <p className="text-[12px] text-light-on-surface-variant">
                  Limpe a busca ou cole uma nova música para o repertório da paróquia.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedFn('Todas');
                  }}
                  className="mt-1 text-[12px] font-semibold text-light-primary underline cursor-pointer"
                >
                  Mostrar todas
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
                {filteredSongs.map((song) => {
                  const isSelected = activeSong?.id === song.id;
                  return (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() => handleSelectSong(song.id)}
                      className={`text-left rounded-[8px] border p-4 flex flex-col gap-1 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-light-primary bg-light-surface-container-low'
                          : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[12px] font-semibold ${
                            isSelected ? 'text-light-primary' : 'text-light-secondary'
                          }`}
                        >
                          {song.liturgicalFunction}
                        </span>
                        <span
                          className={`font-mono text-[13px] font-semibold tabular-nums ${
                            isSelected ? 'text-light-primary' : 'text-light-on-surface-variant'
                          }`}
                        >
                          Tom: {song.key}
                        </span>
                      </div>
                      <span className="text-[16px] font-semibold text-light-on-surface">
                        {song.title}
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant">
                        {song.author}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        )}

        {/* Leitor de Cifra */}
        <section className={isPlaylistMode ? 'lg:col-span-12' : 'lg:col-span-8'}>
          {isPlaylistMode && !activeSong && activePlaylistItem && (
            <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-4 items-center text-center">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                {activePlaylistItem.fn}
              </span>
              <h2 className="font-headline text-[24px] font-semibold text-light-on-surface">
                {activePlaylistItem.title}
              </h2>
              <p className="text-[14px] text-light-on-surface-variant max-w-md m-0">
                A cifra completa desta música ainda não está na biblioteca. Você pode cadastrá-la
                agora ou avançar para a próxima música da playlist.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewTitle(activePlaylistItem.title);
                  setNewAuthor(activePlaylistItem.author);
                  setNewKey(activePlaylistItem.key);
                  setNewFn(activePlaylistItem.fn);
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
                <span>Adicionar cifra desta música</span>
              </button>
            </article>
          )}
          {activeSong && (
            <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-8 flex flex-col gap-6">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
                <div className="flex flex-col gap-1.5">
                  <span className="inline-flex self-start px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold">
                    {isPlaylistMode && activePlaylistItem
                      ? `${playlistIndex + 1}. ${activePlaylistItem.fn}`
                      : activeSong.liturgicalFunction}
                  </span>
                  <h2 className="font-headline text-[24px] leading-[30px] font-semibold text-light-on-surface">
                    {activeSong.title}
                  </h2>
                  <span className="text-[14px] text-light-on-surface-variant">
                    {activeSong.author} · Formato: {activeSong.formatLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Transposição */}
                  <div className="inline-flex items-center rounded-[6px] border border-light-outline-variant bg-light-surface-container-low">
                    <button
                      type="button"
                      onClick={() => setTransposeOffset((v) => v - 1)}
                      aria-label="Diminuir meio tom"
                      className="px-3 py-1.5 min-h-[40px] text-light-on-surface hover:bg-light-surface-container text-[14px] font-semibold cursor-pointer rounded-l-[6px]"
                    >
                      -½
                    </button>
                    <span className="px-3.5 py-1.5 font-mono text-[14px] font-semibold text-light-primary border-x border-light-outline-variant tabular-nums">
                      Tom: {transposeKeyName(activeSong.key, transposeOffset)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTransposeOffset((v) => v + 1)}
                      aria-label="Aumentar meio tom"
                      className="px-3 py-1.5 min-h-[40px] text-light-on-surface hover:bg-light-surface-container text-[14px] font-semibold cursor-pointer rounded-r-[6px]"
                    >
                      +½
                    </button>
                  </div>

                  {/* Modo Cantor */}
                  <button
                    type="button"
                    onClick={() => setSingerMode((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[6px] border text-[12px] font-semibold cursor-pointer transition-colors ${
                      singerMode
                        ? 'border-light-primary text-light-primary bg-light-surface-container-low'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    {singerMode ? (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{singerMode ? 'Mostrar cifras' : 'Modo cantor'}</span>
                  </button>

                  {/* Projeção */}
                  <button
                    type="button"
                    onClick={handleProjectSong}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
                  >
                    <Cast className="w-4 h-4" aria-hidden="true" />
                    <span>Projeção</span>
                  </button>
                </div>
              </header>

              {/* Corpo da Cifra */}
              <div className="flex flex-col gap-5 leading-relaxed py-2">
                {activeSong.lines.map((line, idx) => (
                  <div key={idx} className="flex flex-col gap-1">
                    {!singerMode && line.chords && (
                      <pre className="font-mono text-[14px] leading-[20px] font-semibold text-light-primary whitespace-pre-wrap m-0 overflow-x-auto">
                        {transposeChordLine(line.chords, transposeOffset)}
                      </pre>
                    )}
                    <p className="text-[16px] sm:text-[17px] leading-[26px] text-light-on-surface m-0">
                      {line.lyrics}
                    </p>
                  </div>
                ))}
              </div>

              {isPlaylistMode ? (
                <footer className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => goToPlaylistIndex(playlistIndex - 1)}
                    disabled={!prevPlaylistItem}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors max-w-full"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="flex flex-col items-start text-left leading-tight">
                      <span className="text-[11px] font-normal text-light-on-surface-variant">
                        Música anterior
                      </span>
                      <span className="truncate max-w-[180px] sm:max-w-[260px]">
                        {prevPlaylistItem ? prevPlaylistItem.title : 'Início da playlist'}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToPlaylistIndex(playlistIndex + 1)}
                    disabled={!nextPlaylistItem}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors max-w-full ml-auto"
                  >
                    <span className="flex flex-col items-end text-right leading-tight">
                      <span className="text-[11px] font-normal text-light-on-primary/80">
                        Próxima música
                      </span>
                      <span className="truncate max-w-[180px] sm:max-w-[260px]">
                        {nextPlaylistItem ? nextPlaylistItem.title : 'Fim da playlist'}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </footer>
              ) : (
                <footer className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-light-on-surface-variant">
                    Reconhecimento automático de acordes acima da linha ou entre | |
                  </span>
                  <span className="text-[12px] font-semibold text-light-secondary">
                    Aprovada pela Pascom
                  </span>
                </footer>
              )}
            </article>
          )}
        </section>
      </div>

      {/* Modal: Adicionar Nova Cifra */}
      {importOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setImportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            className="w-full max-w-2xl rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between gap-4 border-b border-light-outline-variant pb-3">
              <h2
                id="import-modal-title"
                className="font-headline text-[22px] sm:text-[24px] font-semibold text-light-on-surface"
              >
                Adicionar cifra por copiar e colar
              </h2>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setImportOpen(false)}
                className="w-9 h-9 rounded-[6px] border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            {formError && (
              <div className="p-3 rounded-[6px] bg-light-error-container text-light-on-error-container text-[13px] font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveSong} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Nome da música
                  </span>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex.: Noite Feliz"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">Autor</span>
                  <input
                    type="text"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="Ex.: Pe. Zezinho"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Tom original
                  </span>
                  <input
                    type="text"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="Ex.: G"
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest font-mono text-[14px] font-semibold text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface">
                    Função na missa
                  </span>
                  <select
                    value={newFn}
                    onChange={(e) => setNewFn(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    {liturgicalFunctions.map((fn) => (
                      <option key={fn} value={fn}>
                        {fn}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Cole a cifra (acordes acima da linha ou entre | |)
                </span>
                <textarea
                  rows={6}
                  value={newRawText}
                  onChange={(e) => setNewRawText(e.target.value)}
                  placeholder={`|G| Eis-me aqui, |D/F#| Senhor\n|Em| Para fazer |C| tua vontade...`}
                  className="w-full p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest font-mono text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <footer className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant text-light-on-surface text-[14px] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  Salvar cifra
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CifrasPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <CifrasContent />
    </Suspense>
  );
}
