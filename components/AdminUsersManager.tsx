'use client';

import { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type { ActiveUser, ParishTeam, UserRole } from '@/lib/types';

const ALL_ROLES: UserRole[] = [
  'Músico',
  'Líder de Equipe',
  'Líder de Paróquia',
  'Pascom',
  'Secretaria',
  'Pároco',
  'Admin',
];

const STATUS_META: Record<
  'active' | 'pending' | 'rejected',
  { label: string; className: string }
> = {
  active: {
    label: 'Ativo',
    className: 'bg-light-secondary-container text-light-on-secondary-container',
  },
  pending: {
    label: 'Pendente',
    className: 'bg-light-surface-container text-light-primary',
  },
  rejected: {
    label: 'Bloqueado',
    className: 'bg-light-error-container text-light-on-error-container',
  },
};

interface AdminUsersManagerProps {
  users: ActiveUser[];
  teams: ParishTeam[];
  currentAdminUid?: string | null;
  currentAdminEmail?: string | null;
  isFirebaseAdmin: boolean;
  onRefresh: () => Promise<void>;
  onUpdateUser: (
    id: string,
    patch: {
      role?: UserRole;
      team?: string;
      status?: 'pending' | 'active' | 'rejected';
    }
  ) => Promise<void>;
  onRemoveUser: (id: string) => Promise<void>;
}

export function AdminUsersManager({
  users,
  teams,
  currentAdminUid,
  currentAdminEmail,
  isFirebaseAdmin,
  onRefresh,
  onUpdateUser,
  onRemoveUser,
}: AdminUsersManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'rejected'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const teamOptions = useMemo(() => {
    const names = new Set<string>(['Coordenação Paroquial', 'Sem equipe']);
    teams.forEach((t) => {
      if (t.name.trim()) names.add(t.name.trim());
    });
    users.forEach((u) => {
      if (u.team.trim()) names.add(u.team.trim());
    });
    return Array.from(names);
  }, [teams, users]);

  const counts = useMemo(() => {
    let active = 0;
    let pending = 0;
    let rejected = 0;
    let admins = 0;
    for (const u of users) {
      const s = u.status ?? 'active';
      if (s === 'active') active++;
      else if (s === 'pending') pending++;
      else rejected++;
      if (u.role === 'Admin' && s === 'active') admins++;
    }
    return { total: users.length, active, pending, rejected, admins };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const s = u.status ?? 'active';
      if (statusFilter !== 'all' && s !== statusFilter) return false;
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.team.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter, roleFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  const handleUpdate = async (
    id: string,
    patch: {
      role?: UserRole;
      team?: string;
      status?: 'pending' | 'active' | 'rejected';
    }
  ) => {
    setBusyId(id);
    await onUpdateUser(id, patch);
    setBusyId(null);
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyId(id);
    await onRemoveUser(id);
    setConfirmDeleteId(null);
    setBusyId(null);
  };

  return (
    <article className="rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant pb-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
              Todos os Usuários Cadastrados ({counts.total})
            </h2>
          </div>
          <span className="text-[12px] text-light-on-surface-variant">
            Gerencie funções, equipes, aprovações, bloqueios e permissões de administrador.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[12px] font-semibold tabular-nums">
            {counts.active} ativos
          </span>
          {counts.pending > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-primary text-[12px] font-semibold tabular-nums">
              {counts.pending} pendentes
            </span>
          )}
          <span className="px-2.5 py-1 rounded-full border border-light-outline-variant text-light-on-surface text-[12px] font-semibold tabular-nums inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            {counts.admins} admin
          </span>

          {isFirebaseAdmin && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-60 cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{refreshing ? 'Atualizando...' : 'Atualizar'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Filtros e Busca */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative flex items-center">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, e-mail ou equipe..."
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[13px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrar por status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'active' | 'pending' | 'rejected')
          }
          className="md:col-span-3 min-h-[40px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[13px] text-light-on-surface"
        >
          <option value="all">Todos os status ({counts.total})</option>
          <option value="active">Ativos ({counts.active})</option>
          <option value="pending">Pendentes ({counts.pending})</option>
          <option value="rejected">Bloqueados ({counts.rejected})</option>
        </select>

        <select
          aria-label="Filtrar por função"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          className="md:col-span-3 min-h-[40px] px-3 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[13px] text-light-on-surface"
        >
          <option value="all">Todas as funções</option>
          {ALL_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de Usuários */}
      {filteredUsers.length === 0 ? (
        <div className="py-8 text-center text-[14px] text-light-on-surface-variant">
          Nenhum usuário encontrado com os filtros aplicados.
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-light-outline-variant">
          {filteredUsers.map((u) => {
            const status = u.status ?? 'active';
            const badge = STATUS_META[status];
            const isSelf =
              (Boolean(currentAdminUid) && u.id === currentAdminUid) ||
              (Boolean(currentAdminEmail) &&
                u.email.trim().toLowerCase() === currentAdminEmail?.trim().toLowerCase());
            const isBusy = busyId === u.id;
            const confirmingDelete = confirmDeleteId === u.id;

            return (
              <div
                key={u.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
              >
                {/* Identidade */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary text-[12px] font-semibold flex items-center justify-center shrink-0">
                    {u.initials}
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-light-on-surface truncate">
                        {u.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-full border border-light-outline-variant text-[11px] font-semibold text-light-on-surface-variant shrink-0">
                          Você
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-light-on-surface-variant truncate">
                      {u.email}
                    </span>
                  </div>
                </div>

                {/* Controles de Gestão */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Função de ${u.name}`}
                    value={u.role}
                    disabled={isBusy || isSelf}
                    onChange={(e) =>
                      void handleUpdate(u.id, { role: e.target.value as UserRole })
                    }
                    className="min-h-[38px] px-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-semibold text-light-on-surface disabled:opacity-60"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Equipe de ${u.name}`}
                    value={u.team || 'Sem equipe'}
                    disabled={isBusy}
                    onChange={(e) => void handleUpdate(u.id, { team: e.target.value })}
                    className="min-h-[38px] px-2.5 rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] text-light-on-surface disabled:opacity-60 max-w-[190px]"
                  >
                    {teamOptions.map((teamName) => (
                      <option key={teamName} value={teamName}>
                        {teamName}
                      </option>
                    ))}
                  </select>

                  {status !== 'active' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleUpdate(u.id, { status: 'active' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:bg-light-primary-container disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ativar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy || isSelf}
                      onClick={() => void handleUpdate(u.id, { status: 'rejected' })}
                      title={
                        isSelf
                          ? 'Você não pode bloquear a própria conta'
                          : 'Bloquear acesso deste usuário'
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest text-[12px] font-semibold text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Bloquear</span>
                    </button>
                  )}

                  {!isSelf && (
                    confirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleConfirmDelete(u.id)}
                          className="px-2.5 py-1.5 min-h-[38px] rounded-[6px] bg-light-error text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 min-h-[38px] rounded-[6px] border border-light-outline-variant text-[12px] font-semibold text-light-on-surface cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(u.id)}
                        aria-label={`Remover ${u.name}`}
                        title="Remover usuário"
                        className="p-2 min-h-[38px] min-w-[38px] rounded-[6px] border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error/50 flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
