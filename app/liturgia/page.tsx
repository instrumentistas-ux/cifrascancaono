'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Cast, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useParish } from '@/components/ParishContext';
import { ToastBanner } from '@/components/ToastBanner';

export default function LiturgiaPage() {
  const { projector, sendToProjector, getLiturgyForDate, showToast } = useParish();
  const [selectedDate, setSelectedDate] = useState('2026-12-30');
  const [activeTab, setActiveTab] = useState<'leitura1' | 'salmo' | 'evangelho'>('leitura1');

  const liturgy = getLiturgyForDate(selectedDate);
  const currentReading = liturgy.readings[activeTab];

  const handleSync = () => {
    showToast(`Leituras sincronizadas com a Canção Nova (${liturgy.dateFormatted}).`);
  };

  const handleProjectBlock = (text: string) => {
    sendToProjector(
      {
        category: currentReading.label,
        title: currentReading.title,
        content: text,
      },
      `Enviado para a 2ª tela: ${currentReading.label}`
    );
  };

  const handleClearScreen = () => {
    sendToProjector(
      {
        category: 'Paróquia Santo Antônio',
        title: 'Silêncio orante',
        content: 'Silêncio orante · Aguardando próximo slide',
        imageUrl: '',
      },
      '2ª tela colocada em modo de espera.'
    );
  };

  return (
    <AppShell rightBadge="projector-button">
      <ToastBanner />

      {/* Cabeçalho da Página */}
      <section className="flex flex-col gap-4 border-b border-light-outline-variant pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-semibold text-light-on-surface">
                Cor Litúrgica: {liturgy.color}
              </span>
              <span className="text-[12px] font-semibold text-light-secondary">
                Fonte: {liturgy.source}
              </span>
            </div>

            <h1 className="font-headline text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-semibold text-light-on-surface">
              Liturgia Diária
            </h1>

            <p className="text-[14px] leading-[21px] text-light-on-surface-variant">
              {liturgy.dateFormatted} · {liturgy.liturgicalDay}. Leia e projete as leituras direto
              na 2ª tela.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center">
              <span className="sr-only">Data da liturgia</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  showToast('Liturgia sincronizada com a Canção Nova para a data selecionada.');
                }}
                className="min-h-[44px] px-3 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest font-mono text-[13px] font-semibold text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={handleSync}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[14px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span>Sincronizar</span>
            </button>
          </div>
        </div>

        {/* Abas das Leituras */}
        <div
          role="tablist"
          aria-label="Leituras do dia"
          className="flex flex-wrap items-center gap-2"
        >
          {(['leitura1', 'salmo', 'evangelho'] as const).map((key) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(key)}
                className={`px-4 py-2 min-h-[40px] rounded-[6px] border text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {liturgy.readings[key].tabLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Grade Principal: Leitura (8 col) + Prévia (4 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 flex flex-col gap-5">
          <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-5">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-light-secondary">
                  {currentReading.label}
                </span>
                <h2 className="font-headline text-[22px] sm:text-[24px] leading-[30px] font-semibold text-light-on-surface">
                  {currentReading.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => handleProjectBlock(currentReading.blocks[0])}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[6px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-primary-container cursor-pointer transition-colors"
              >
                <Cast className="w-4 h-4" aria-hidden="true" />
                <span>Projetar leitura</span>
              </button>
            </header>

            {currentReading.refrain && (
              <div className="p-4 rounded-[6px] border border-light-secondary bg-light-secondary-container/40 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-secondary">
                    Refrão do Salmo (para a assembleia)
                  </span>
                  <p className="font-headline text-[20px] font-semibold text-light-on-surface m-0">
                    {currentReading.refrain}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    sendToProjector(
                      {
                        category: 'Liturgia Diária · Canção Nova',
                        title: currentReading.label,
                        content: currentReading.refrain || '',
                      },
                      'Refrão do Salmo enviado ao projetor!'
                    )
                  }
                  className="px-4 py-2 min-h-[40px] rounded-[6px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold cursor-pointer"
                >
                  Projetar refrão
                </button>
              </div>
            )}

            <div className="flex flex-col gap-4">
              {currentReading.blocks.map((block, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface flex flex-col gap-3"
                >
                  <p className="text-[16px] leading-[26px] text-light-on-surface m-0">{block}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleProjectBlock(block)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low cursor-pointer transition-colors"
                    >
                      <Cast className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                      <span>Projetar este trecho</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Sugestões de Cantos */}
          <section className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-low p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
                Sugestões de cantos para esta liturgia
              </h2>
              <Link
                href="/cifras"
                className="text-[12px] font-semibold text-light-primary underline"
              >
                Ver na biblioteca
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/cifras?song=song-12"
                className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1 hover:border-light-primary transition-colors"
              >
                <span className="text-[12px] font-semibold text-light-secondary">Aclamação</span>
                <span className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Aleluia, A Minha Alma Abrirei
                </span>
                <span className="font-mono text-[13px] font-semibold text-light-primary">
                  Tom: C
                </span>
              </Link>

              <Link
                href="/cifras?song=song-9"
                className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1 hover:border-light-primary transition-colors"
              >
                <span className="text-[12px] font-semibold text-light-secondary">Comunhão</span>
                <span className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Sacramento da Comunhão
                </span>
                <span className="font-mono text-[13px] font-semibold text-light-primary">
                  Tom: D
                </span>
              </Link>

              <Link
                href="/cifras?song=song-10"
                className="p-4 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1 hover:border-light-primary transition-colors"
              >
                <span className="text-[12px] font-semibold text-light-secondary">Final</span>
                <span className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Ide por Todo o Universo
                </span>
                <span className="font-mono text-[13px] font-semibold text-light-primary">
                  Tom: G
                </span>
              </Link>
            </div>
          </section>
        </section>

        {/* Coluna Direita: Prévia Ao Vivo da 2ª Tela */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <section className="rounded-[8px] border border-dark-outline-variant bg-dark-surface text-dark-on-surface p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 border-b border-dark-outline-variant pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-dark-secondary inline-block" />
                <span className="text-[12px] font-semibold text-dark-secondary">
                  2ª Tela · Ao Vivo
                </span>
              </div>
              <span className="text-[12px] text-dark-on-surface/70">Assembleia</span>
            </div>

            <div className="min-h-[220px] flex flex-col justify-center gap-2 py-4">
              <span className="text-[12px] font-semibold text-dark-secondary">
                {projector.title}
              </span>
              <p className="font-headline text-[20px] leading-[28px] text-dark-on-surface m-0">
                {projector.content}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-dark-outline-variant">
              <button
                type="button"
                onClick={handleClearScreen}
                className="px-3 py-1.5 min-h-[36px] rounded-[6px] border border-dark-outline-variant text-[12px] font-semibold text-dark-on-surface hover:bg-dark-primary-container cursor-pointer transition-colors"
              >
                Limpar tela
              </button>
              <Link
                href="/projetor/tela"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-1.5 min-h-[36px] inline-flex items-center rounded-[6px] bg-dark-primary-container text-dark-on-primary-container text-[12px] font-semibold"
              >
                Abrir 2ª tela
              </Link>
            </div>
          </section>

          <section className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
            <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
              Guia rápido da celebração
            </h2>
            <p className="text-[14px] leading-[21px] text-light-on-surface-variant m-0">
              {liturgy.guideNote}
            </p>
            <div className="p-3 rounded-[6px] bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between">
              <span className="text-[12px] font-semibold text-light-on-surface">
                Melodia do Salmo
              </span>
              <span className="font-mono text-[14px] font-semibold text-light-primary">
                Tom: {liturgy.psalmMelodyKey}
              </span>
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
