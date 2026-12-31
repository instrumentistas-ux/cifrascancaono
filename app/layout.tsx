import type { Metadata } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ParishProvider } from '@/components/ParishContext';
import { FirebaseErrorBoundary } from '@/components/FirebaseErrorBoundary';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-fraunces',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Cifra Católica - Canção Nova — Cifras, Liturgia e Projeção',
  description:
    'Plataforma paroquial para cifras católicas com transposição de tom e modo cantor, playlists e escalas de missa, liturgia diária e projeção em segunda tela para a assembleia.',
  openGraph: {
    title: 'Cifra Católica - Canção Nova — Cifras, Liturgia e Projeção',
    description:
      'Organize cifras católicas com mudança de tom e modo cantor, acompanhe a liturgia diária e envie letras e avisos direto para o projetor da assembleia.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cifra Católica - Canção Nova — Cifras, Liturgia e Projeção',
    description:
      'Organize cifras católicas, acompanhe a liturgia diária e projete letras e avisos em comunhão.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${fraunces.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-light-surface text-light-on-surface font-body antialiased"
      >
        <FirebaseErrorBoundary>
          <ParishProvider>{children}</ParishProvider>
        </FirebaseErrorBoundary>
      </body>
    </html>
  );
}
