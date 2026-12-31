'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  HeartHandshake,
  ListPlus,
  Mail,
  Megaphone,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';
import { transposeKeyName } from '@/lib/chords';
import { EXTRA_ROSTER_CANDIDATES } from '@/lib/seed-data';

const PICKER_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'Bb', 'Am', 'Dm', 'Em'];

export default function PlaylistsPage() {
  const {
    songs,
    liturgicalFunctions,
    masses,
    teams,
    updateMasses,
    logDispatch,
    showToast,
  } = useParish();

  const [activeMassId, setActiveMassId] = useState(masses[0]?.id || 'domingo');
  const [singerMode, setSingerMode] = useState(false);

  // Modals state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [pickerFn, setPickerFn] = useState('Entrada');
  const [pickerKey, setPickerKey] = useState('G');
  const [pickerSongId, setPickerSongId] = useState(songs[0]?.id || '');

  const [newMassOpen, setNewMassOpen] = useState(false);
  const [newMassName, setNewMassName] = useState('');
  const [newMassTeam, setNewMassTeam] = useState(teams[0]?.name || 'Equipe Santa Cecília');

  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [rosterCandidate, setRosterCandidate] = useState(EXTRA_ROSTER_CANDIDATES[0]);

  const activeMass = masses.find((m) => m.id === activeMassId) || masses[0];

  const moveItem = (idx: number, dir: -1 | 1) => {
    updateMasses((prev) =>
      prev.map((m) => {
        if (m.id !== activeMass.id) return m;
        const target = idx + dir;
        if (target < 0 || target >= m.playlist.length) return m;
        const copy = [...m.playlist];
        [copy[idx], copy[target]] = [copy[target], copy[idx]];
        return { ...m, playlist: copy };
      })
    );
  };

  const transposeItem = (idx: number, delta: number) => {
    updateMasses((prev) =>
      prev.map((m) => {
        if (m.id !== activeMass.id) return m;
        const copy = m.playlist.map((item, i) =>
          i === idx ? { ...item, key: transposeKeyName(item.key, delta) } : item
        );
        return { ...m, playlist: copy };
      })
    );
  };

  const removeItem = (idx: number) => {
    updateMasses((prev) =>
      prev.map((m) =>
        m.id === activeMass.id
          ? { ...m, playlist: m.playlist.filter((_, i) => i !== idx) }
          : m
      )
    );
  };

  const openPicker = (idx: number | null) => {
    setSwapIndex(idx);
    if (idx !== null) {
      const current = activeMass.playlist[idx];
      setPickerFn(current.fn);
      setPickerKey(current.key);
      if (current.songId) setPickerSongId(current.songId);
    } else {
      setPickerFn('Entrada');
      setPickerKey('G');
      if (songs[0]) setPickerSongId(songs[0].id);
    }
    setPickerOpen(true);
  };

  const confirmPicker = () => {
    const selectedSong = songs.find((s) => s.id === pickerSongId) || songs[0];
    if (!selectedSong) return;
    const entry = {
      id: `pl-${Date.now()}`,
      songId: selectedSong.id,
      fn: pickerFn,
      title: selectedSong.title,
      author: selectedSong.author,
      key: pickerKey,
    };
    updateMasses((prev) =>
      prev.map((m) => {
        if (m.id !== activeMass.id) return m;
        if (swapIndex !== null) {
          const copy = [...m.playlist];
          copy[swapIndex] = { ...entry, id: copy[swapIndex].id };
          return { ...m, playlist: copy };
        }
        return { ...m, playlist: [...m.playlist, entry] };
      })
    );
    setPickerOpen(false);
    showToast(`Playlist atualizada com "${selectedSong.title}" (${pickerFn}).`);
  };

  const createNewMass = () => {
    const name = newMassName.trim() || 'Missa Especial · 19h30';
    const newId = `mass-${Date.now()}`;
    updateMasses((prev) => [
      ...prev,
      {
        id: newId,
        tabLabel: name,
        title: name,
        location: 'Paróquia Santo Antônio',
        team: newMassTeam,
        noticeText: `Ensaio 45 min antes da celebração (${name}).`,
        playlist: [
          {
            id: `pl-${Date.now()}-1`,
            songId: songs[0]?.id,
            fn: 'Entrada',
            title: songs[0]?.title || 'Eis-me aqui, Senhor',
            author: songs[0]?.author || 'Pe. Zezinho',
            key: songs[0]?.key || 'G',
          },
        ],
        roster: [
          {
            id: `r-${Date.now()}`,
            role: 'Voz principal',
            name: 'Mariana Oliveira',
            status: 'Confirmado',
          },
        ],
      },
    ]);
    setActiveMassId(newId);
    setNewMassName('');
    setNewMassOpen(false);
    showToast(`Nova celebração "${name}" criada.`);
  };

  const addRosterMember = () => {
    const [name, role] = rosterCandidate.split(' · ');
    updateMasses((prev) =>
      prev.map((m) =>
        m.id === activeMass.id
          ? {
              ...m,
              roster: [
                ...m.roster,
                {
                  id: `r-${Date.now()}`,
                  name,
                  role: role || 'Músico',
                  status: 'Aguardando',
                },
              ],
            }
          : m
      )
    );
    showToast(`${name} adicionado(a) à escala da missa.`);
  };

  const toggleRosterStatus = (rosterId: string) => {
    updateMasses((prev) =>
      prev.map((m) =>
        m.id === activeMass.id
          ? {
              ...m,
              roster: m.roster.map((r) =>
                r.id === rosterId
                  ? {
                      ...r,
                      status: r.status === 'Confirmado' ? 'Aguardando' : 'Confirmado',
                    }
                  : r
              ),
            }
          : m
      )
    );
  };

  const removeRoster = (rosterId: string) => {
    updateMasses((prev) =>
      prev.map((m) =>
        m.id === activeMass.id
          ? { ...m, roster: m.roster.filter((r) => r.id !== rosterId) }
          : m
      )
    );
  };

  const updateNoticeText = (text: string) => {
    updateMasses((prev) =>
      prev.map((m) => (m.id === activeMass.id ? { ...m, noticeText: text } : m))
    );
  };

  const buildDispatchPreview = () => {
    const lines = [
      `*${activeMass.team} — ${activeMass.title}*`,
      '',
      `Escala: ${activeMass.roster.map((r) => `${r.name} (${r.role})`).join(', ')}`,
      '',
      'Playlist:',
      ...activeMass.playlist.map(
        (p, i) => `${i + 1}. ${p.fn}: ${p.title} [Tom: ${p.key}]`
      ),
      '',
      `Aviso: ${activeMass.noticeText}`,
    ];
    return lines.join('\n');
  };

  const handleDispatch = (channel: 'WhatsApp' | 'E-mail') => {
    logDispatch({
      team: activeMass.team,
      subject: `Playlist · ${activeMass.title}`,
      channels: [channel],
      message: activeMass.noticeText,
    });
    setDispatchOpen(false);
    showToast(`Playlist e escala enviadas via ${channel} para ${activeMass.team}.`);
  };

  const copyPreview = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(buildDispatchPreview()).catch(() => {});
    }
    showToast('Mensagem da playlist copiada para a área de transferência.');
  };

  return (
    <AppShell rightBadge="projector-button">
      <ToastBanner />

      {/* Cabeçalho + Seletor de Celebrações */}
      <section className="flex flex-col gap-4 border-b border-light-outline-variant pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-secondary">
              6º Dia na Oitava de Natal · Cor Litúrgica: Branco
            </span>
            <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface">
              Playlists e Escala da Missa
            </h1>
            <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
              Monte a sequência dos 16 momentos litúrgicos, defina os tons da celebração e escale
              os músicos da equipe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDispatchOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span>Enviar para equipe</span>
            </button>

            <button
              type="button"
              onClick={() => setNewMassOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nova missa</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Celebrações programadas"
          className="flex flex-wrap items-center gap-2"
        >
          {masses.map((m) => {
            const active = m.id === activeMass.id;
            const isAdoration = /adora/i.test(m.title);
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveMassId(m.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-[6px] border text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isAdoration ? (
                  <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{m.tabLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Grade Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda: Montagem da Playlist */}
        <section className="lg:col-span-8">
          <div className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[22px] sm:text-[24px] leading-[30px] font-semibold text-light-on-surface">
                  {activeMass.title}
                </h2>
                <span className="text-[12px] text-light-on-surface-variant tabular-nums">
                  {activeMass.location} · {activeMass.team} · {activeMass.playlist.length} cantos
                  selecionados
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSingerMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
                >
                  {singerMode ? (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{singerMode ? 'Mostrar tons' : 'Modo cantor'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openPicker(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:bg-light-primary-container cursor-pointer"
                >
                  <ListPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar canto</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {activeMass.playlist.map((item, idx) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-[220px] flex-1">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Subir canto"
                        className="text-light-on-surface-variant hover:text-light-primary disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === activeMass.playlist.length - 1}
                        aria-label="Descer canto"
                        className="text-light-on-surface-variant hover:text-light-primary disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold shrink-0">
                      {item.fn}
                    </span>

                    <Link
                      href={`/cifras?playlist=${encodeURIComponent(activeMass.id)}&idx=${idx}`}
                      title={`Abrir cifra de ${item.title}`}
                      className="flex flex-col min-w-0 flex-1 group rounded-[6px] px-2 py-1 -mx-2 hover:bg-light-surface-container-low transition-colors"
                    >
                      <span className="font-headline text-[16px] font-semibold text-light-on-surface group-hover:text-light-primary truncate flex items-center gap-1.5 transition-colors">
                        <span className="truncate">{item.title}</span>
                        <BookOpen
                          className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100 text-light-primary"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant truncate">
                        {item.author} · Clique para abrir a cifra
                      </span>
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!singerMode && (
                      <div className="inline-flex items-center rounded-[6px] border border-light-outline-variant bg-light-surface-container-low">
                        <button
                          type="button"
                          onClick={() => transposeItem(idx, -1)}
                          className="px-2 py-1 min-h-[36px] text-[12px] font-semibold text-light-on-surface hover:bg-light-surface-container cursor-pointer rounded-l-[6px]"
                        >
                          -½
                        </button>
                        <span className="px-2.5 py-1 font-mono text-[13px] font-semibold text-light-primary tabular-nums border-x border-light-outline-variant">
                          Tom: {item.key}
                        </span>
                        <button
                          type="button"
                          onClick={() => transposeItem(idx, 1)}
                          className="px-2 py-1 min-h-[36px] text-[12px] font-semibold text-light-on-surface hover:bg-light-surface-container cursor-pointer rounded-r-[6px]"
                        >
                          +½
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => openPicker(idx)}
                      className="px-3 py-1 min-h-[36px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
                    >
                      Trocar
                    </button>

                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      aria-label="Remover canto"
                      className="p-2 min-h-[36px] rounded-[6px] text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-light-on-surface-variant">
                Momentos disponíveis nas 16 funções: Sinal da Cruz, Entrada da Bíblia, Amém, Paz,
                Pós-comunhão, Padroeiro, Extra.
              </span>
              <button
                type="button"
                onClick={() => openPicker(null)}
                className="text-[12px] font-semibold text-light-primary underline cursor-pointer"
              >
                + Incluir momento
              </button>
            </div>
          </div>
        </section>

        {/* Coluna Direita: Escala e Comunicado */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {/* Escala da Missa */}
          <section className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
              <div className="flex flex-col">
                <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                  Escala da Missa
                </h2>
                <span className="text-[12px] text-light-on-surface-variant">
                  {activeMass.team}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold tabular-nums">
                {activeMass.roster.length} escalados
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {activeMass.roster.map((member) => (
                <div
                  key={member.id}
                  className="p-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-2"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] font-semibold text-light-on-surface truncate">
                      {member.name}
                    </span>
                    <span className="text-[12px] text-light-on-surface-variant truncate">
                      {member.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleRosterStatus(member.id)}
                      title="Clique para alternar confirmação"
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                        member.status === 'Confirmado'
                          ? 'bg-light-secondary-container text-light-on-secondary-container'
                          : 'bg-light-surface-container text-light-primary'
                      }`}
                    >
                      {member.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRoster(member.id)}
                      aria-label="Remover da escala"
                      className="text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Escalar mais um integrante
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={rosterCandidate}
                  onChange={(e) => setRosterCandidate(e.target.value)}
                  aria-label="Selecionar integrante"
                  className="flex-1 min-w-0 min-h-[40px] px-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] text-light-on-surface"
                >
                  {EXTRA_ROSTER_CANDIDATES.map((cand) => (
                    <option key={cand} value={cand}>
                      {cand}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addRosterMember}
                  className="px-3.5 min-h-[40px] rounded-[6px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold cursor-pointer shrink-0"
                >
                  Escalar
                </button>
              </div>
            </div>
          </section>

          {/* Comunicado da Equipe */}
          <section className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-low p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Comunicado da Equipe
              </h2>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Aviso de ensaio ou orientação
              </span>
              <textarea
                rows={3}
                value={activeMass.noticeText}
                onChange={(e) => updateNoticeText(e.target.value)}
                className="w-full p-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDispatch('WhatsApp')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:bg-light-primary-container cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => handleDispatch('E-mail')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container cursor-pointer"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>E-mail</span>
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* Modal: Escolher / Trocar Canto */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[600px] rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Escolher canto da biblioteca
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-[12px] font-semibold text-light-primary cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Função na missa ({liturgicalFunctions.length})
                </span>
                <select
                  value={pickerFn}
                  onChange={(e) => setPickerFn(e.target.value)}
                  className="min-h-[40px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
                >
                  {liturgicalFunctions.map((fn) => (
                    <option key={fn} value={fn}>
                      {fn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-on-surface">
                  Tom inicial
                </span>
                <select
                  value={pickerKey}
                  onChange={(e) => setPickerKey(e.target.value)}
                  className="min-h-[40px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest font-mono text-[14px] font-semibold text-light-on-surface"
                >
                  {PICKER_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Selecionar música cifrada
              </span>
              <select
                value={pickerSongId}
                onChange={(e) => {
                  setPickerSongId(e.target.value);
                  const found = songs.find((s) => s.id === e.target.value);
                  if (found) setPickerKey(found.key);
                }}
                className="min-h-[44px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
              >
                {songs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} — {s.author} ({s.liturgicalFunction})
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmPicker}
                className="px-5 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
              >
                Confirmar na playlist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nova Missa */}
      {newMassOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setNewMassOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[520px] rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Nova Celebração / Playlist
              </h2>
              <button
                type="button"
                onClick={() => setNewMassOpen(false)}
                className="text-[12px] font-semibold text-light-primary cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Nome da celebração e horário
              </span>
              <input
                type="text"
                value={newMassName}
                onChange={(e) => setNewMassName(e.target.value)}
                placeholder="Ex.: Missa da Padroeira · Qua 19h30"
                className="min-h-[44px] px-4 rounded-[6px] border border-light-outline-variant text-[14px] text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Equipe escalada
              </span>
              <select
                value={newMassTeam}
                onChange={(e) => setNewMassTeam(e.target.value)}
                className="min-h-[44px] px-4 rounded-[6px] border border-light-outline-variant text-[14px] text-light-on-surface"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewMassOpen(false)}
                className="px-4 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={createNewMass}
                className="px-5 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
              >
                Criar playlist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Enviar Playlist e Escala */}
      {dispatchOpen && (
        <div
          className="fixed inset-0 z-30 bg-light-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setDispatchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[540px] rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Enviar Playlist e Escala
              </h2>
              <button
                type="button"
                onClick={() => setDispatchOpen(false)}
                className="text-[12px] font-semibold text-light-primary cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <p className="text-[14px] text-light-on-surface-variant">
              A mensagem identifica automaticamente a equipe escalada, os músicos por função, os
              tons definidos e o link das cifras.
            </p>

            <pre className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-low text-[12px] leading-[18px] text-light-on-surface whitespace-pre-wrap m-0 max-h-64 overflow-y-auto">
              {buildDispatchPreview()}
            </pre>

            <div className="flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={copyPreview}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar texto</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDispatch('E-mail')}
                  className="px-4 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface cursor-pointer"
                >
                  Enviar por E-mail
                </button>
                <button
                  type="button"
                  onClick={() => handleDispatch('WhatsApp')}
                  className="px-5 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
                >
                  Enviar no WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
