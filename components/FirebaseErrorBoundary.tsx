'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FIREBASE_DATABASE_ID, FIREBASE_PROJECT_ID } from '@/lib/firebase';

interface State {
  hasError: boolean;
  errorMessage: string;
  isQuota: boolean;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '', isQuota: false };
  }

  static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || '';
    const isQuota = raw.includes('Quota exceeded') || raw.includes('resource-exhausted');
    return {
      hasError: true,
      errorMessage: raw,
      isQuota,
    };
  }

  componentDidCatch(error: Error) {
    console.error('FirebaseErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data?openUpgradeDialog=true`;
      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-light-primary">
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h1 className="font-headline text-[20px] font-semibold">
                {this.state.isQuota
                  ? 'Limite diário do banco atingido'
                  : 'Não foi possível concluir a operação'}
              </h1>
            </div>
            <p className="text-[14px] leading-[21px] text-light-on-surface-variant m-0">
              {this.state.isQuota
                ? 'O limite gratuito diário do Firestore foi atingido. A cota é renovada automaticamente à meia-noite (horário do Pacífico).'
                : 'Ocorreu um erro de comunicação ou permissão com o Firebase Firestore. Verifique sua conexão e tente novamente.'}
            </p>
            {this.state.isQuota && (
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] font-semibold text-light-primary hover:underline"
              >
                Abrir painel de cota no Firebase Console
              </a>
            )}
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '', isQuota: false })}
              className="self-start inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-[6px] bg-light-primary text-light-on-primary text-[13px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
