'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Cast,
  Home,
  Library,
  ListMusic,
  Lock,
  Music,
  Shield,
} from 'lucide-react';
import { useParish } from './ParishContext';
import { sanitizeHttpUrl } from '@/lib/utils';

interface AppShellProps {
  children: React.ReactNode;
  rightBadge?: 'projector-button' | 'projector-active' | 'admin-protected';
  avatarOverride?: {
    initials: string;
    name: string;
    roleLabel: string;
  };
}

const NAV_ITEMS = [
  { href: '/painel', label: 'Início', icon: Home },
  { href: '/cifras', label: 'Cifras', icon: Library },
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/liturgia', label: 'Liturgia', icon: BookOpen },
  { href: '/projetor', label: 'Projetor', icon: Cast },
  { href: '/admin', label: 'Admin', icon: Shield },
];

const MOBILE_NAV_ITEMS = [
  { href: '/painel', label: 'Início', icon: Home },
  { href: '/cifras', label: 'Cifras', icon: Library },
  { href: '/liturgia', label: 'Liturgia', icon: BookOpen },
  { href: '/projetor', label: 'Projetor', icon: Cast },
];

export function AppShell({
  children,
  rightBadge = 'projector-button',
  avatarOverride,
}: AppShellProps) {
  const pathname = usePathname();
  const { branding, currentUser } = useParish();
  const safeLogoUrl = sanitizeHttpUrl(branding.logoUrl);

  const avatar = avatarOverride || {
    initials: currentUser.initials,
    name: currentUser.name,
    roleLabel: currentUser.role,
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Header Desktop + Mobile */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest sticky top-0 z-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-light-on-surface min-w-0 shrink"
            >
              {safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={branding.parishName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-[6px] object-cover border border-light-outline-variant shrink-0"
                />
              ) : (
                <span className="w-9 h-9 rounded-[6px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5" aria-hidden="true" />
                </span>
              )}
              <span className="flex flex-col leading-tight min-w-0">
                <span className="font-headline text-[14px] sm:text-[15px] font-semibold text-light-on-surface truncate">
                  {branding.portalName}
                </span>
                <span className="text-[12px] text-light-on-surface-variant truncate">
                  {branding.parishName}
                </span>
              </span>
            </Link>

            <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-0.5 shrink-0">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/painel' && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3 py-2 rounded-[6px] text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-light-surface-container-low text-light-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {rightBadge === 'projector-button' && (
              <Link
                href="/projetor/tela"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-semibold hover:bg-light-surface-container-low whitespace-nowrap shrink-0 transition-colors"
              >
                <Cast className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                <span>Abrir projetor</span>
              </Link>
            )}

            {rightBadge === 'projector-active' && (
              <Link
                href="/projetor/tela"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold whitespace-nowrap shrink-0"
              >
                <Cast className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2ª Tela Ativa</span>
              </Link>
            )}

            {rightBadge === 'admin-protected' && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary text-[12px] font-semibold whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Área Protegida</span>
              </span>
            )}

            <div className="flex items-center gap-2.5 pl-3 border-l border-light-outline-variant">
              <span className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary text-[12px] font-semibold flex items-center justify-center shrink-0">
                {avatar.initials}
              </span>
              <div className="hidden lg:flex flex-col leading-tight">
                <span className="text-[12px] font-semibold text-light-on-surface whitespace-nowrap">
                  {avatar.name}
                </span>
                <span className="text-[12px] text-light-on-surface-variant whitespace-nowrap">
                  {avatar.roleLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10 flex flex-col gap-6 sm:gap-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 border-t border-light-outline-variant bg-light-surface-container-lowest"
      >
        <div className="grid grid-cols-4 py-1">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/painel' && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 min-h-[44px] ${
                  isActive ? 'text-light-primary' : 'text-light-on-surface-variant'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
