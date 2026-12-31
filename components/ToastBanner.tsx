'use client';

import Link from 'next/link';
import { Cast, CheckCircle2 } from 'lucide-react';
import { useParish } from './ParishContext';

interface ToastBannerProps {
  message?: string | null;
  onClose?: () => void;
  showProjectorLink?: boolean;
}

export function ToastBanner({
  message,
  onClose,
  showProjectorLink = true,
}: ToastBannerProps) {
  const { toast, clearToast } = useParish();
  const display = message !== undefined ? message : toast;
  const handleClose = onClose || clearToast;

  if (!display) return null;

  const isProjector = /projetor|2ª tela|tela/i.test(display);

  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 rounded-md bg-light-secondary-container text-light-on-secondary-container flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-2 min-w-0">
        {isProjector ? (
          <Cast className="w-5 h-5 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
        )}
        <span className="text-[14px] font-semibold leading-5">{display}</span>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        {showProjectorLink && isProjector && (
          <Link
            href="/projetor/tela"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] font-semibold underline whitespace-nowrap"
          >
            Ver 2ª tela
          </Link>
        )}
        <button
          type="button"
          onClick={handleClose}
          className="text-[12px] font-semibold underline whitespace-nowrap cursor-pointer"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}
