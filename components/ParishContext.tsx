'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import { handleFirestoreError, isQuotaExceededError, OperationType } from '@/lib/firestore-errors';
import {
  approveRegistrationRequestInFirestore,
  createAnnouncementInFirestore,
  createDispatchLogInFirestore,
  createRegistrationRequestInFirestore,
  createSongInFirestore,
  deleteUserInFirestore,
  ensureUserProfileDoc,
  fetchAdminCollections,
  fetchPublicAnnouncements,
  fetchPublicMasses,
  fetchPublicSongs,
  fetchPublicTeams,
  rejectRegistrationRequestInFirestore,
  saveBrandingSettings,
  saveMassInFirestore,
  saveProjectorLive,
  saveTeamInFirestore,
  seedInitialParishData,
  updateUserInFirestore,
} from '@/lib/firestore-service';
import {
  DEFAULT_LITURGICAL_FUNCTIONS,
  INITIAL_ACTIVE_USERS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BRANDING,
  INITIAL_MASSES,
  INITIAL_PENDING_USERS,
  INITIAL_PROJECTOR_STATE,
  INITIAL_SONGS,
  INITIAL_TEAMS,
  LITURGY_BY_DATE,
} from '@/lib/seed-data';
import type {
  ActiveUser,
  Announcement,
  DailyLiturgy,
  DispatchLogEntry,
  MassCelebration,
  ParishTeam,
  PendingUser,
  ProjectorState,
  SiteBranding,
  Song,
  UserRole,
} from '@/lib/types';
import { sanitizeHttpUrl } from '@/lib/utils';

const STORAGE_KEY = 'harpa-paroquia-state-v1';
const PROJECTOR_STORAGE_KEY = 'harpa-paroquia-projector-v1';
const CHANNEL_NAME = 'harpa-paroquia-projector';
const DEFAULT_ADMIN_EMAIL = 'cantorescn@gmail.com';

interface PersistedState {
  songs: Song[];
  liturgicalFunctions: string[];
  masses: MassCelebration[];
  projector: ProjectorState;
  pendingUsers: PendingUser[];
  activeUsers: ActiveUser[];
  teams: ParishTeam[];
  announcements: Announcement[];
  dispatchLogs: DispatchLogEntry[];
  branding: SiteBranding;
  currentUser: ActiveUser;
}

type AuthActionResult =
  | { ok: true; user: ActiveUser }
  | { ok: false; error: string; needsSetup?: boolean };

interface ParishContextValue extends PersistedState {
  hydrated: boolean;
  toast: string | null;
  // Server-session admin auth (optional fallback)
  authToken: string | null;
  authAdminEmail: string;
  authConfigured: boolean | null;
  authSource: 'env' | 'claimed' | 'none';
  // Firebase Auth & Firestore live state
  firebaseUser: User | null;
  firebaseAuthReady: boolean;
  isFirebaseAdmin: boolean;
  isFirebaseActiveMember: boolean;
  firebaseSeeded: boolean | null;
  firebaseSyncActive: boolean;
  isAdminAuthenticated: boolean;
  showToast: (message: string) => void;
  clearToast: () => void;
  refreshAuthStatus: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  setupAdminPassword: (email: string, password: string) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  seedFirebaseData: () => Promise<{ ok: boolean; count?: number; error?: string }>;
  refreshPublicCollections: () => Promise<void>;
  logout: () => void;
  refreshProjector: () => Promise<void>;
  sendToProjector: (patch: Partial<ProjectorState>, toastMessage?: string) => void;
  addSong: (song: Omit<Song, 'id'>) => Song;
  updateMasses: React.Dispatch<React.SetStateAction<MassCelebration[]>>;
  addPendingUser: (user: Omit<PendingUser, 'id' | 'assignedRole'>) => void;
  approvePendingUser: (id: string, role: UserRole) => void;
  rejectPendingUser: (id: string) => void;
  refreshAdminUsers: () => Promise<void>;
  updateManagedUser: (
    id: string,
    patch: {
      name?: string;
      role?: UserRole;
      team?: string;
      status?: 'pending' | 'active' | 'rejected';
    }
  ) => Promise<void>;
  removeManagedUser: (id: string) => Promise<void>;
  addLiturgicalFunction: (fnName: string) => void;
  removeLiturgicalFunction: (fnName: string) => void;
  addTeamMember: (teamId: string, member: string) => void;
  addAnnouncement: (announcement: Omit<Announcement, 'id'>) => void;
  logDispatch: (entry: Omit<DispatchLogEntry, 'id' | 'sentAt'>) => void;
  updateBranding: (patch: Partial<SiteBranding>) => void;
  setCurrentUser: (user: ActiveUser) => void;
  getLiturgyForDate: (date: string) => DailyLiturgy;
}

const DEFAULT_MEMBER_USER =
  INITIAL_ACTIVE_USERS.find((u) => u.id === 'u-2') || INITIAL_ACTIVE_USERS[0];
const SEED_ADMIN_USER =
  INITIAL_ACTIVE_USERS.find((u) => u.id === 'u-admin-cn') || INITIAL_ACTIVE_USERS[0];

const DEFAULT_STATE: PersistedState = {
  songs: INITIAL_SONGS,
  liturgicalFunctions: DEFAULT_LITURGICAL_FUNCTIONS,
  masses: INITIAL_MASSES,
  projector: INITIAL_PROJECTOR_STATE,
  pendingUsers: INITIAL_PENDING_USERS,
  activeUsers: INITIAL_ACTIVE_USERS,
  teams: INITIAL_TEAMS,
  announcements: INITIAL_ANNOUNCEMENTS,
  dispatchLogs: [],
  branding: INITIAL_BRANDING,
  currentUser: DEFAULT_MEMBER_USER,
};

const ParishContext = createContext<ParishContextValue | null>(null);

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function ensureAdminUser(users: ActiveUser[] | undefined): ActiveUser[] {
  const list = Array.isArray(users) && users.length > 0 ? users : INITIAL_ACTIVE_USERS;
  const hasAdmin = list.some(
    (u) =>
      u.id === SEED_ADMIN_USER.id ||
      u.email.toLowerCase() === SEED_ADMIN_USER.email.toLowerCase()
  );
  if (hasAdmin) return list;
  return [{ ...SEED_ADMIN_USER, status: 'active' }, ...list];
}

function normalizePortalName(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  const low = trimmed.toLowerCase();
  if (
    !trimmed ||
    low === 'harpa da paróquia' ||
    low === 'harpa da paroquia' ||
    low === 'harpa católica' ||
    low === 'harpa catolica'
  ) {
    return INITIAL_BRANDING.portalName;
  }
  return trimmed;
}

export function ParishProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // In-memory only server-session admin auth state (never persisted in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authAdminEmail, setAuthAdminEmail] = useState<string>(DEFAULT_ADMIN_EMAIL);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [authSource, setAuthSource] = useState<'env' | 'claimed' | 'none'>('none');
  const [isServerAdminAuth, setIsServerAdminAuth] = useState(false);
  const authTokenRef = useRef<string | null>(null);

  // Firebase Auth & Firestore state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [isFirebaseActiveMember, setIsFirebaseActiveMember] = useState(false);
  const [firebaseSeeded, setFirebaseSeeded] = useState<boolean | null>(null);
  const [firebaseSyncActive, setFirebaseSyncActive] = useState(false);

  const firebaseUserRef = useRef<User | null>(null);
  const isFirebaseAdminRef = useRef(false);
  const isFirebaseActiveMemberRef = useRef(false);
  const stateRef = useRef<PersistedState>(DEFAULT_STATE);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const projectorRef = useRef<ProjectorState>(INITIAL_PROJECTOR_STATE);
  const latestProjectorUpdatedAtRef = useRef<number>(INITIAL_PROJECTOR_STATE.updatedAt);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    firebaseUserRef.current = firebaseUser;
    isFirebaseAdminRef.current = isFirebaseAdmin;
    isFirebaseActiveMemberRef.current = isFirebaseActiveMember;
  }, [firebaseUser, isFirebaseAdmin, isFirebaseActiveMember]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const handleCloudError = useCallback(
    (err: unknown, fallbackMsg: string) => {
      if (isQuotaExceededError(err)) {
        showToast('Limite diário do Firebase atingido. A cota renova à meia-noite (Pacífico).');
      } else {
        console.error(fallbackMsg, err);
        showToast(fallbackMsg);
      }
    },
    [showToast]
  );

  const applyIncomingProjector = useCallback((incoming: Partial<ProjectorState>) => {
    if (!incoming || typeof incoming !== 'object') return;
    const incomingTs =
      typeof incoming.updatedAt === 'number' && Number.isFinite(incoming.updatedAt)
        ? incoming.updatedAt
        : 0;
    if (incomingTs <= 0 || incomingTs <= latestProjectorUpdatedAtRef.current) return;

    const merged: ProjectorState = {
      ...projectorRef.current,
      ...incoming,
      imageUrl:
        'imageUrl' in incoming
          ? sanitizeHttpUrl(incoming.imageUrl || '')
          : projectorRef.current.imageUrl,
      updatedAt: incomingTs,
    };
    latestProjectorUpdatedAtRef.current = incomingTs;
    projectorRef.current = merged;

    setState((prev) => ({
      ...prev,
      projector: merged,
    }));
  }, []);

  const refreshPublicCollections = useCallback(async () => {
    try {
      const [songs, masses, announcements, teams] = await Promise.all([
        fetchPublicSongs(),
        fetchPublicMasses(),
        fetchPublicAnnouncements(),
        fetchPublicTeams(),
      ]);
      setState((prev) => ({
        ...prev,
        songs: songs.length > 0 ? songs : prev.songs,
        masses: masses.length > 0 ? masses : prev.masses,
        announcements: announcements.length > 0 ? announcements : prev.announcements,
        teams: teams.length > 0 ? teams : prev.teams,
      }));
    } catch {
      // Keep current local view if public read fails (e.g., offline or unseeded)
    }
  }, []);

  // 1) Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsFirebaseAdmin(false);
        setIsFirebaseActiveMember(false);
        setFirebaseAuthReady(true);
        return;
      }

      try {
        const result = await ensureUserProfileDoc({
          uid: user.uid,
          name: user.displayName || '',
          email: user.email || '',
          emailVerified: user.emailVerified,
        });
        setIsFirebaseAdmin(result.isAdmin);
        setIsFirebaseActiveMember(result.isActive || result.isAdmin);
        setState((prev) => ({
          ...prev,
          currentUser: result.profile,
        }));
      } catch (err) {
        console.error('Erro ao carregar perfil Firebase:', err);
        setIsFirebaseAdmin(false);
        setIsFirebaseActiveMember(false);
      } finally {
        setFirebaseAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2) Real-time Firestore listener for LIVE projector screen (works publicly on /projetor/tela)
  useEffect(() => {
    const path = 'projector/live';
    const unsubscribe = onSnapshot(
      doc(db, 'projector', 'live'),
      (snap) => {
        setFirebaseSyncActive(true);
        if (!snap.exists()) return;
        const data = snap.data();
        const ts =
          typeof data.clientUpdatedAt === 'number' && Number.isFinite(data.clientUpdatedAt)
            ? data.clientUpdatedAt
            : 0;
        if (ts <= 0) return;
        applyIncomingProjector({
          category: String(data.category || ''),
          title: String(data.title || ''),
          content: String(data.content || ''),
          imageUrl: sanitizeHttpUrl(String(data.imageUrl || '')),
          pinImage: Boolean(data.pinImage ?? true),
          fixedNotice: String(data.fixedNotice || ''),
          freeNotice: String(data.freeNotice || ''),
          updatedAt: ts,
        });
      },
      (error) => {
        setFirebaseSyncActive(false);
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Logged structurally via handleFirestoreError; avoid crashing UI on transient disconnect
        }
      }
    );
    return () => unsubscribe();
  }, [applyIncomingProjector]);

  // 3) Real-time Firestore listener for portal branding & liturgical functions
  useEffect(() => {
    const path = 'settings/branding';
    const unsubscribe = onSnapshot(
      doc(db, 'settings', 'branding'),
      (snap) => {
        if (!snap.exists()) {
          setFirebaseSeeded(false);
          return;
        }
        const data = snap.data();
        setFirebaseSeeded(Boolean(data.seeded ?? true));
        const nextBranding: SiteBranding = {
          parishName: String(data.parishName || INITIAL_BRANDING.parishName),
          portalName: normalizePortalName(String(data.portalName || '')),
          logoUrl: sanitizeHttpUrl(String(data.logoUrl || '')),
          primaryColor: String(data.primaryColor || INITIAL_BRANDING.primaryColor),
          secondaryColor: String(data.secondaryColor || INITIAL_BRANDING.secondaryColor),
          cancaoNovaUrl:
            sanitizeHttpUrl(String(data.cancaoNovaUrl || '')) || INITIAL_BRANDING.cancaoNovaUrl,
          youtubePsalmUrl: sanitizeHttpUrl(String(data.youtubePsalmUrl || '')),
        };
        const fns = Array.isArray(data.liturgicalFunctions)
          ? data.liturgicalFunctions.map(String).filter(Boolean)
          : [];
        setState((prev) => ({
          ...prev,
          branding: nextBranding,
          liturgicalFunctions: fns.length > 0 ? fns : prev.liturgicalFunctions,
        }));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Keep current branding fallback
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // 4) Load bounded public collections once on mount
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [songs, masses, announcements, teams] = await Promise.all([
          fetchPublicSongs(),
          fetchPublicMasses(),
          fetchPublicAnnouncements(),
          fetchPublicTeams(),
        ]);
        if (!active) return;
        setState((prev) => ({
          ...prev,
          songs: songs.length > 0 ? songs : prev.songs,
          masses: masses.length > 0 ? masses : prev.masses,
          announcements: announcements.length > 0 ? announcements : prev.announcements,
          teams: teams.length > 0 ? teams : prev.teams,
        }));
      } catch {
        // Fallback to local starter seed data cleanly
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // 5) Load admin-only PII collections ONLY when Firebase Auth confirms verified Admin
  const firebaseUid = firebaseUser?.uid || '';
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUid || !isFirebaseAdmin) return;
    let active = true;
    const loadAdmin = async () => {
      try {
        const adminData = await fetchAdminCollections();
        if (!active) return;
        setState((prev) => ({
          ...prev,
          pendingUsers: adminData.pendingUsers,
          activeUsers:
            adminData.activeUsers.length > 0
              ? ensureAdminUser(adminData.activeUsers)
              : prev.activeUsers,
          dispatchLogs: adminData.dispatchLogs,
        }));
      } catch (err) {
        console.error('Erro ao carregar dados administrativos:', err);
      }
    };
    void loadAdmin();
    return () => {
      active = false;
    };
  }, [firebaseAuthReady, firebaseUid, isFirebaseAdmin]);

  // Server-session admin auth fallback status
  const refreshAuthStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (authTokenRef.current) {
        headers.Authorization = `Bearer ${authTokenRef.current}`;
      }
      const res = await fetch('/api/auth/status', {
        method: 'GET',
        headers,
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        adminEmail?: string;
        isConfigured?: boolean;
        source?: 'env' | 'claimed' | 'none';
        user?: ActiveUser | null;
      };
      if (typeof data.adminEmail === 'string' && data.adminEmail) {
        setAuthAdminEmail(data.adminEmail);
      }
      setAuthConfigured(Boolean(data.isConfigured));
      setAuthSource(data.source || 'none');
      if (data.user) {
        setIsServerAdminAuth(true);
        setState((prev) => ({
          ...prev,
          activeUsers: ensureAdminUser(prev.activeUsers),
          currentUser: data.user!,
        }));
      } else {
        setIsServerAdminAuth(false);
        if (authTokenRef.current) {
          authTokenRef.current = null;
          setAuthToken(null);
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/auth/status', {
          method: 'GET',
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          adminEmail?: string;
          isConfigured?: boolean;
          source?: 'env' | 'claimed' | 'none';
        };
        if (cancelled) return;
        if (typeof data.adminEmail === 'string' && data.adminEmail) {
          setAuthAdminEmail(data.adminEmail);
        }
        setAuthConfigured(Boolean(data.isConfigured));
        setAuthSource(data.source || 'none');
      } catch {
        if (!cancelled) setAuthConfigured(false);
      }
    };
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const result = await ensureUserProfileDoc({
        uid: user.uid,
        name: user.displayName || '',
        email: user.email || '',
        emailVerified: user.emailVerified,
      });
      setFirebaseUser(user);
      setIsFirebaseAdmin(result.isAdmin);
      setIsFirebaseActiveMember(result.isActive || result.isAdmin);
      setState((prev) => ({
        ...prev,
        activeUsers: ensureAdminUser(prev.activeUsers),
        currentUser: result.profile,
      }));
      return { ok: true, user: result.profile };
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Janela de login do Google fechada antes de concluir.'
          : 'Não foi possível entrar com sua conta Google. Verifique se pop-ups estão permitidos.';
      return { ok: false, error: message };
    }
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: ActiveUser;
        error?: string;
        needsSetup?: boolean;
      };
      if (!res.ok || !data.token || !data.user) {
        if (data.needsSetup) {
          setAuthConfigured(false);
          setAuthSource('none');
        }
        return {
          ok: false,
          error: data.error || 'E-mail ou senha inválidos.',
          needsSetup: Boolean(data.needsSetup),
        };
      }
      authTokenRef.current = data.token;
      setAuthToken(data.token);
      setIsServerAdminAuth(true);
      setAuthConfigured(true);
      setState((prev) => ({
        ...prev,
        activeUsers: ensureAdminUser(prev.activeUsers),
        currentUser: data.user!,
      }));
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: 'Não foi possível conectar ao servidor de autenticação.' };
    }
  }, []);

  const setupAdminPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: ActiveUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          return {
            ok: false,
            error: data.error || 'Não foi possível configurar a senha inicial.',
          };
        }
        authTokenRef.current = data.token;
        setAuthToken(data.token);
        setAuthConfigured(true);
        setAuthSource('claimed');
        setIsServerAdminAuth(true);
        setState((prev) => ({
          ...prev,
          activeUsers: ensureAdminUser(prev.activeUsers),
          currentUser: data.user!,
        }));
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Não foi possível conectar ao servidor.' };
      }
    },
    []
  );

  const logout = useCallback(() => {
    authTokenRef.current = null;
    setAuthToken(null);
    setIsServerAdminAuth(false);
    setIsFirebaseAdmin(false);
    setIsFirebaseActiveMember(false);
    if (firebaseUserRef.current) {
      void signOut(auth).catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      currentUser: DEFAULT_MEMBER_USER,
    }));
    showToast('Sessão encerrada com segurança.');
  }, [showToast]);

  const seedFirebaseData = useCallback(async () => {
    const user = firebaseUserRef.current;
    if (!user || !isFirebaseAdminRef.current) {
      return {
        ok: false,
        error: 'Entre com uma conta Google administradora para inicializar o banco Firebase.',
      };
    }
    try {
      const { seededCount } = await seedInitialParishData(user.uid);
      setFirebaseSeeded(true);
      await refreshPublicCollections();
      showToast(`Banco Firebase inicializado com ${seededCount} registros!`);
      return { ok: true, count: seededCount };
    } catch (err) {
      handleCloudError(err, 'Erro ao inicializar os dados iniciais no Firebase.');
      return { ok: false, error: 'Falha ao gravar os dados iniciais no Firebase.' };
    }
  }, [handleCloudError, refreshPublicCollections, showToast]);

  const refreshProjector = useCallback(async () => {
    try {
      const since = latestProjectorUpdatedAtRef.current;
      const url = since > 0 ? `/api/projector?since=${since}` : '/api/projector';
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        unchanged?: boolean;
        projector?: ProjectorState;
      };
      if (data.unchanged || !data.projector) return;
      applyIncomingProjector(data.projector);
    } catch {
      // Ignore transient network errors during sync fallback
    }
  }, [applyIncomingProjector]);

  // Hydrate fallback state from localStorage on client mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const rawProjector = window.localStorage.getItem(PROJECTOR_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as Partial<PersistedState>) : null;
        const parsedProjector = rawProjector
          ? (JSON.parse(rawProjector) as Partial<ProjectorState>)
          : null;

        if (parsed) {
          setState((prev) => {
            const mergedBranding: SiteBranding = {
              ...prev.branding,
              ...(parsed.branding || {}),
            };
            mergedBranding.portalName = normalizePortalName(mergedBranding.portalName);
            mergedBranding.logoUrl = sanitizeHttpUrl(mergedBranding.logoUrl || '');
            mergedBranding.cancaoNovaUrl =
              sanitizeHttpUrl(mergedBranding.cancaoNovaUrl || '') || INITIAL_BRANDING.cancaoNovaUrl;
            mergedBranding.youtubePsalmUrl = sanitizeHttpUrl(mergedBranding.youtubePsalmUrl || '');

            let bestProjector = projectorRef.current;
            const candidates: Partial<ProjectorState>[] = [];
            if (parsed.projector) candidates.push(parsed.projector);
            if (parsedProjector) candidates.push(parsedProjector);

            for (const cand of candidates) {
              const candTs =
                typeof cand.updatedAt === 'number' && Number.isFinite(cand.updatedAt)
                  ? cand.updatedAt
                  : 0;
              if (candTs > bestProjector.updatedAt) {
                bestProjector = {
                  ...bestProjector,
                  ...cand,
                  imageUrl:
                    'imageUrl' in cand
                      ? sanitizeHttpUrl(cand.imageUrl || '')
                      : bestProjector.imageUrl,
                  updatedAt: candTs,
                };
              }
            }

            if (bestProjector.updatedAt > latestProjectorUpdatedAtRef.current) {
              latestProjectorUpdatedAtRef.current = bestProjector.updatedAt;
              projectorRef.current = bestProjector;
            }

            return {
              ...prev,
              ...parsed,
              activeUsers: ensureAdminUser(parsed.activeUsers),
              branding: mergedBranding,
              projector: projectorRef.current,
            };
          });
        } else if (parsedProjector) {
          applyIncomingProjector(parsedProjector);
        }
      } catch {
        // Ignore storage access errors
      } finally {
        setHydrated(true);
      }
    }, 0);

    void refreshProjector();
    return () => window.clearTimeout(timer);
  }, [applyIncomingProjector, refreshProjector]);

  // Persist local fallback cache (excludes authToken/session)
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  // Apply dynamic brand colors live
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', state.branding.primaryColor);
    root.style.setProperty('--brand-primary-container', state.branding.primaryColor);
    root.style.setProperty('--brand-secondary', state.branding.secondaryColor);
  }, [state.branding.primaryColor, state.branding.secondaryColor]);

  // Cross-tab instant local sync via BroadcastChannel + storage events
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent<ProjectorState>) => {
        if (event.data && typeof event.data === 'object' && 'updatedAt' in event.data) {
          applyIncomingProjector(event.data);
        }
      };
    }

    const handleStorage = (event: StorageEvent) => {
      if (!event.newValue) return;
      try {
        if (event.key === PROJECTOR_STORAGE_KEY) {
          const parsed = JSON.parse(event.newValue) as Partial<ProjectorState>;
          applyIncomingProjector(parsed);
        } else if (event.key === STORAGE_KEY) {
          const parsed = JSON.parse(event.newValue) as Partial<PersistedState>;
          if (parsed.projector) {
            applyIncomingProjector(parsed.projector);
          }
        }
      } catch {
        // Ignore malformed storage events
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, [applyIncomingProjector]);

  const sendToProjector = useCallback(
    (patch: Partial<ProjectorState>, toastMessage?: string) => {
      const sanitizedPatch: Partial<ProjectorState> = { ...patch };
      if ('imageUrl' in sanitizedPatch) {
        sanitizedPatch.imageUrl = sanitizeHttpUrl(sanitizedPatch.imageUrl || '');
      }
      const nextUpdatedAt = Math.max(Date.now(), latestProjectorUpdatedAtRef.current + 1);
      const nextProjector: ProjectorState = {
        ...projectorRef.current,
        ...sanitizedPatch,
        updatedAt: nextUpdatedAt,
      };

      // Update local state synchronously for instant UI feedback
      latestProjectorUpdatedAtRef.current = nextUpdatedAt;
      projectorRef.current = nextProjector;
      setState((prev) => ({ ...prev, projector: nextProjector }));

      // 1) Instant same-browser sync
      try {
        window.localStorage.setItem(PROJECTOR_STORAGE_KEY, JSON.stringify(nextProjector));
      } catch {
        // Ignore storage errors
      }
      try {
        channelRef.current?.postMessage(nextProjector);
      } catch {
        // Ignore broadcast errors
      }

      // 2) Server sync fallback for preview iframe / unauthenticated demo tabs
      void fetch('/api/projector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextProjector),
        cache: 'no-store',
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { projector?: ProjectorState };
          if (data.projector) applyIncomingProjector(data.projector);
        })
        .catch(() => {});

      // 3) Real-time Firebase Firestore sync (pushes via onSnapshot to every device!)
      const fbUser = firebaseUserRef.current;
      if (fbUser && (isFirebaseAdminRef.current || isFirebaseActiveMemberRef.current)) {
        void saveProjectorLive(nextProjector, fbUser.uid).catch((err) => {
          handleCloudError(err, 'Erro ao sincronizar projeção com o Firebase.');
        });
      }

      if (toastMessage) showToast(toastMessage);
    },
    [applyIncomingProjector, handleCloudError, showToast]
  );

  const addSong = useCallback(
    (songData: Omit<Song, 'id'>): Song => {
      const created: Song = {
        ...songData,
        id: `song-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        songs: [created, ...prev.songs],
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser && (isFirebaseAdminRef.current || isFirebaseActiveMemberRef.current)) {
        void createSongInFirestore(created, fbUser.uid).catch((err) => {
          handleCloudError(err, 'Música salva localmente, mas falhou ao gravar no Firebase.');
        });
      }
      return created;
    },
    [handleCloudError]
  );

  const updateMasses: React.Dispatch<React.SetStateAction<MassCelebration[]>> = useCallback(
    (updater) => {
      const prevMasses = stateRef.current.masses;
      const nextMasses = typeof updater === 'function' ? updater(prevMasses) : updater;
      setState((prev) => ({ ...prev, masses: nextMasses }));

      const fbUser = firebaseUserRef.current;
      if (fbUser && (isFirebaseAdminRef.current || isFirebaseActiveMemberRef.current)) {
        for (const nextMass of nextMasses) {
          const prevMass = prevMasses.find((m) => m.id === nextMass.id);
          if (!prevMass || JSON.stringify(prevMass) !== JSON.stringify(nextMass)) {
            void saveMassInFirestore(nextMass, fbUser.uid).catch((err) => {
              handleCloudError(err, 'Erro ao salvar playlist da missa no Firebase.');
            });
          }
        }
      }
    },
    [handleCloudError]
  );

  const addPendingUser = useCallback(
    (user: Omit<PendingUser, 'id' | 'assignedRole'>) => {
      const created: PendingUser = {
        ...user,
        id: `req-${Date.now()}`,
        assignedRole: user.requestedRole,
      };
      setState((prev) => ({
        ...prev,
        pendingUsers: [created, ...prev.pendingUsers],
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        void createRegistrationRequestInFirestore(created, fbUser.uid).catch((err) => {
          handleCloudError(err, 'Solicitação salva localmente; entre com Google para enviar à nuvem.');
        });
      }
    },
    [handleCloudError]
  );

  const approvePendingUser = useCallback(
    (id: string, role: UserRole) => {
      const target = stateRef.current.pendingUsers.find((u) => u.id === id);
      if (!target) return;

      const optimisticId = `approved-${id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100)}`;
      const optimisticUser: ActiveUser = {
        id: optimisticId,
        name: target.name,
        initials: makeInitials(target.name),
        email: target.email,
        role,
        team: role === 'Pascom' ? 'Pascom Matriz' : 'Equipe Santa Cecília',
        status: 'active',
      };

      setState((prev) => ({
        ...prev,
        pendingUsers: prev.pendingUsers.filter((u) => u.id !== id),
        activeUsers: [
          ...prev.activeUsers.filter(
            (u) =>
              u.id !== optimisticUser.id &&
              u.email.trim().toLowerCase() !== optimisticUser.email.trim().toLowerCase()
          ),
          optimisticUser,
        ],
      }));

      const fbUser = firebaseUserRef.current;
      if (fbUser && isFirebaseAdminRef.current) {
        void approveRegistrationRequestInFirestore(id, role, fbUser.uid, target)
          .then((persisted) => {
            if (!persisted) return;
            setState((prev) => ({
              ...prev,
              activeUsers: [
                ...prev.activeUsers.filter(
                  (u) =>
                    u.id !== optimisticId &&
                    u.id !== persisted.id &&
                    u.email.trim().toLowerCase() !== persisted.email.trim().toLowerCase()
                ),
                persisted,
              ],
            }));
          })
          .catch((err) => {
            handleCloudError(err, 'Erro ao aprovar usuário no Firebase.');
          });
      }
      showToast(`${target.name} aprovado(a) e adicionado(a) à lista de usuários.`);
    },
    [handleCloudError, showToast]
  );

  const rejectPendingUser = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        pendingUsers: prev.pendingUsers.filter((u) => u.id !== id),
      }));
      if (isFirebaseAdminRef.current) {
        void rejectRegistrationRequestInFirestore(id).catch((err) => {
          handleCloudError(err, 'Erro ao recusar solicitação no Firebase.');
        });
      }
      showToast('Solicitação recusada.');
    },
    [handleCloudError, showToast]
  );

  const refreshAdminUsers = useCallback(async () => {
    if (!isFirebaseAdminRef.current) return;
    try {
      const adminData = await fetchAdminCollections();
      setState((prev) => ({
        ...prev,
        pendingUsers: adminData.pendingUsers,
        activeUsers:
          adminData.activeUsers.length > 0
            ? ensureAdminUser(adminData.activeUsers)
            : prev.activeUsers,
        dispatchLogs: adminData.dispatchLogs,
      }));
      showToast('Lista de usuários atualizada do Firebase.');
    } catch (err) {
      handleCloudError(err, 'Erro ao atualizar usuários do Firebase.');
    }
  }, [handleCloudError, showToast]);

  const updateManagedUser = useCallback(
    async (
      id: string,
      patch: {
        name?: string;
        role?: UserRole;
        team?: string;
        status?: 'pending' | 'active' | 'rejected';
      }
    ) => {
      const fbUser = firebaseUserRef.current;
      if (fbUser && id === fbUser.uid && patch.status && patch.status !== 'active') {
        showToast('Você não pode bloquear a própria conta de administrador.');
        return;
      }
      if (fbUser && id === fbUser.uid && patch.role && patch.role !== 'Admin') {
        showToast('Você não pode remover a própria permissão de administrador.');
        return;
      }
      setState((prev) => ({
        ...prev,
        activeUsers: prev.activeUsers.map((u) =>
          u.id === id
            ? {
                ...u,
                name: patch.name ?? u.name,
                initials: patch.name ? makeInitials(patch.name) : u.initials,
                role: patch.role ?? u.role,
                team: patch.team ?? u.team,
                status: patch.status ?? u.status ?? 'active',
              }
            : u
        ),
      }));
      if (fbUser && isFirebaseAdminRef.current) {
        try {
          await updateUserInFirestore(id, patch, fbUser.uid);
          showToast('Dados do usuário atualizados no Firebase.');
        } catch (err) {
          handleCloudError(err, 'Erro ao atualizar usuário no Firebase.');
        }
      } else {
        showToast('Dados do usuário atualizados.');
      }
    },
    [handleCloudError, showToast]
  );

  const removeManagedUser = useCallback(
    async (id: string) => {
      const fbUser = firebaseUserRef.current;
      if (fbUser && id === fbUser.uid) {
        showToast('Você não pode remover a própria conta de administrador.');
        return;
      }
      setState((prev) => ({
        ...prev,
        activeUsers: prev.activeUsers.filter((u) => u.id !== id),
      }));
      if (fbUser && isFirebaseAdminRef.current) {
        try {
          await deleteUserInFirestore(id, fbUser.uid);
          showToast('Usuário removido do Firebase.');
        } catch (err) {
          handleCloudError(err, 'Erro ao remover usuário no Firebase.');
        }
      } else {
        showToast('Usuário removido da lista.');
      }
    },
    [handleCloudError, showToast]
  );

  const addLiturgicalFunction = useCallback(
    (fnName: string) => {
      const clean = fnName.trim();
      if (!clean) return;
      const prevFns = stateRef.current.liturgicalFunctions;
      if (prevFns.includes(clean)) return;
      const nextFns = [...prevFns, clean].slice(0, 40);
      setState((prev) => ({ ...prev, liturgicalFunctions: nextFns }));

      if (isFirebaseAdminRef.current) {
        void saveBrandingSettings(stateRef.current.branding, nextFns).catch((err) => {
          handleCloudError(err, 'Erro ao salvar funções litúrgicas no Firebase.');
        });
      }
    },
    [handleCloudError]
  );

  const removeLiturgicalFunction = useCallback(
    (fnName: string) => {
      const nextFns = stateRef.current.liturgicalFunctions.filter((f) => f !== fnName);
      if (nextFns.length === 0) return;
      setState((prev) => ({ ...prev, liturgicalFunctions: nextFns }));

      if (isFirebaseAdminRef.current) {
        void saveBrandingSettings(stateRef.current.branding, nextFns).catch((err) => {
          handleCloudError(err, 'Erro ao remover função litúrgica no Firebase.');
        });
      }
    },
    [handleCloudError]
  );

  const addTeamMember = useCallback(
    (teamId: string, member: string) => {
      const clean = member.trim();
      if (!clean) return;
      const prevTeam = stateRef.current.teams.find((t) => t.id === teamId);
      if (!prevTeam) return;
      const nextMembers = [...prevTeam.members, clean].slice(0, 40);
      const updatedTeam: ParishTeam = {
        ...prevTeam,
        members: nextMembers,
        membersCount: nextMembers.length,
      };
      setState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => (t.id === teamId ? updatedTeam : t)),
      }));
      if (isFirebaseAdminRef.current) {
        void saveTeamInFirestore(updatedTeam).catch((err) => {
          handleCloudError(err, 'Erro ao atualizar equipe no Firebase.');
        });
      }
    },
    [handleCloudError]
  );

  const addAnnouncement = useCallback(
    (announcement: Omit<Announcement, 'id'>) => {
      const created: Announcement = {
        ...announcement,
        id: `ann-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        announcements: [created, ...prev.announcements],
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser && isFirebaseAdminRef.current) {
        void createAnnouncementInFirestore(created, fbUser.uid).catch((err) => {
          handleCloudError(err, 'Erro ao publicar aviso no Firebase.');
        });
      }
    },
    [handleCloudError]
  );

  const logDispatch = useCallback(
    (entry: Omit<DispatchLogEntry, 'id' | 'sentAt'>) => {
      const now = new Date();
      const sentAt = `Hoje às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      const created: DispatchLogEntry = {
        ...entry,
        id: `disp-${Date.now()}`,
        sentAt,
      };
      setState((prev) => ({
        ...prev,
        dispatchLogs: [created, ...prev.dispatchLogs],
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser && isFirebaseAdminRef.current) {
        void createDispatchLogInFirestore(created, fbUser.uid).catch((err) => {
          handleCloudError(err, 'Erro ao registrar envio no Firebase.');
        });
      }
    },
    [handleCloudError]
  );

  const updateBranding = useCallback(
    (patch: Partial<SiteBranding>) => {
      const sanitizedPatch: Partial<SiteBranding> = { ...patch };
      if ('logoUrl' in sanitizedPatch) {
        sanitizedPatch.logoUrl = sanitizeHttpUrl(sanitizedPatch.logoUrl || '');
      }
      if ('cancaoNovaUrl' in sanitizedPatch) {
        sanitizedPatch.cancaoNovaUrl =
          sanitizeHttpUrl(sanitizedPatch.cancaoNovaUrl || '') || INITIAL_BRANDING.cancaoNovaUrl;
      }
      if ('youtubePsalmUrl' in sanitizedPatch) {
        sanitizedPatch.youtubePsalmUrl = sanitizeHttpUrl(sanitizedPatch.youtubePsalmUrl || '');
      }
      const nextBranding: SiteBranding = {
        ...stateRef.current.branding,
        ...sanitizedPatch,
      };
      setState((prev) => ({
        ...prev,
        branding: nextBranding,
      }));
      if (isFirebaseAdminRef.current) {
        void saveBrandingSettings(nextBranding, stateRef.current.liturgicalFunctions).catch(
          (err) => {
            handleCloudError(err, 'Erro ao salvar identidade visual no Firebase.');
          }
        );
      }
    },
    [handleCloudError]
  );

  const setCurrentUser = useCallback((user: ActiveUser) => {
    setState((prev) => ({ ...prev, currentUser: user }));
  }, []);

  const getLiturgyForDate = useCallback((date: string): DailyLiturgy => {
    return LITURGY_BY_DATE[date] || LITURGY_BY_DATE['2026-12-30'];
  }, []);

  const isAdminAuthenticated = isFirebaseAdmin || isServerAdminAuth;

  return (
    <ParishContext.Provider
      value={{
        ...state,
        hydrated,
        toast,
        authToken,
        authAdminEmail,
        authConfigured,
        authSource,
        firebaseUser,
        firebaseAuthReady,
        isFirebaseAdmin,
        isFirebaseActiveMember,
        firebaseSeeded,
        firebaseSyncActive,
        isAdminAuthenticated,
        showToast,
        clearToast,
        refreshAuthStatus,
        login,
        setupAdminPassword,
        signInWithGoogle,
        seedFirebaseData,
        refreshPublicCollections,
        logout,
        refreshProjector,
        sendToProjector,
        addSong,
        updateMasses,
        addPendingUser,
        approvePendingUser,
        rejectPendingUser,
        refreshAdminUsers,
        updateManagedUser,
        removeManagedUser,
        addLiturgicalFunction,
        removeLiturgicalFunction,
        addTeamMember,
        addAnnouncement,
        logDispatch,
        updateBranding,
        setCurrentUser,
        getLiturgyForDate,
      }}
    >
      {children}
    </ParishContext.Provider>
  );
}

export function useParish() {
  const ctx = useContext(ParishContext);
  if (!ctx) throw new Error('useParish must be used within ParishProvider');
  return ctx;
}
