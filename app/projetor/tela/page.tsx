'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Maximize2, Music } from 'lucide-react';
import { useParish } from '@/components/ParishContext';
import { sanitizeHttpUrl } from '@/lib/utils';

export default function ProjetorTelaPage() {
  const { branding, projector, firebaseSyncActive, sendToProjector, refreshProjector } = useParish();
  const safeImageUrl = sanitizeHttpUrl(projector.imageUrl || '');

  useEffect(() => {
    if (firebaseSyncActive) return;
    void refreshProjector();
    const interval = window.setInterval(() => {
      void refreshProjector();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [firebaseSyncActive, refreshProjector]);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 sm:p-10 bg-dark-surface text-dark-on-surface relative overflow-hidden">
      {/* Optional pinned background image */}
      {safeImageUrl && (
        <>
          <img
            src={safeImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark-surface via-dark-surface/75 to-dark-surface/80 pointer-events-none" />
        </>
      )}

      {/* Topo Discreto da Paróquia */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-dark-outline-variant pb-4">
        <Link href="/projetor" className="flex items-center gap-2.5 text-dark-on-surface">
          <span className="w-8 h-8 rounded-[6px] bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center shrink-0">
            <Music className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-[16px] font-semibold">{branding.parishName}</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="px-4 py-1 rounded-full bg-dark-surface-container-high text-dark-secondary text-[12px] font-semibold">
            {projector.category}
          </span>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Tela cheia"
            className="p-2 rounded-[6px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Área Central de Projeção para a Assembleia */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-4xl mx-auto py-12 gap-6">
        <h1 className="font-headline text-[26px] sm:text-[34px] leading-[42px] font-semibold text-dark-secondary">
          {projector.title}
        </h1>

        <p className="font-headline text-[28px] leading-[36px] sm:text-[44px] sm:leading-[54px] tracking-[-0.5px] font-semibold text-dark-on-surface text-balance m-0">
          {projector.content}
        </p>
      </main>

      {/* Rodapé Discreto + Alternância de Demonstração */}
      <footer className="relative z-10 border-t border-dark-outline-variant pt-4 flex flex-wrap items-center justify-between gap-4">
        <span className="text-[13px] text-dark-on-surface-variant">
          2ª Tela da Assembleia · Projeção sem cifras
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              sendToProjector({
                category: 'Entrada · Somente letra',
                title: 'Eis-me aqui, Senhor',
                content:
                  'Eis-me aqui, Senhor, para fazer a Tua vontade, para viver no Teu amor e caminhar com o Teu povo em comunhão.',
              })
            }
            className="px-3 py-1.5 rounded-[6px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface text-[12px] font-semibold hover:bg-dark-surface-container-high cursor-pointer"
          >
            Letra
          </button>
          <button
            type="button"
            onClick={() =>
              sendToProjector({
                category: 'Liturgia Diária · Canção Nova',
                title: 'Salmo Responsorial · Sl 95(96)',
                content: 'O céu se rejubile e exulte a terra!',
              })
            }
            className="px-3 py-1.5 rounded-[6px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface text-[12px] font-semibold hover:bg-dark-surface-container-high cursor-pointer"
          >
            Salmo
          </button>
          <button
            type="button"
            onClick={() =>
              sendToProjector({
                category: 'Comunicado Pascom · Aviso Fixo',
                title: 'Aviso Paroquial',
                content:
                  'Inscrições abertas para a catequese de adultos na secretaria paroquial após a missa.',
              })
            }
            className="px-3 py-1.5 rounded-[6px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface text-[12px] font-semibold hover:bg-dark-surface-container-high cursor-pointer"
          >
            Aviso
          </button>
          <Link
            href="/projetor"
            className="px-3 py-1.5 rounded-[6px] text-dark-secondary text-[12px] font-semibold hover:underline"
          >
            Controle
          </Link>
        </div>
      </footer>
    </div>
  );
}
