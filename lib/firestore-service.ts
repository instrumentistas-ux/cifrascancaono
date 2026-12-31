'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import {
  DEFAULT_LITURGICAL_FUNCTIONS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BRANDING,
  INITIAL_MASSES,
  INITIAL_PROJECTOR_STATE,
  INITIAL_SONGS,
  INITIAL_TEAMS,
} from './seed-data';
import type {
  ActiveUser,
  Announcement,
  DispatchLogEntry,
  MassCelebration,
  ParishTeam,
  PendingUser,
  ProjectorState,
  SiteBranding,
  Song,
  UserRole,
} from './types';
import { sanitizeHttpUrl } from './utils';

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'cantorescn@gmail.com',
];

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return BOOTSTRAPPED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

function safeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function clamp(value: string, max: number): string {
  return value.slice(0, max);
}

function safeColor(color: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase().slice(0, 4);
}

export async function checkIsAdminInFirestore(uid: string, email?: string | null): Promise<boolean> {
  if (isBootstrappedAdminEmail(email)) return true;
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', safeId(uid, 'u')));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfileDoc(params: {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
}): Promise<{ profile: ActiveUser; isAdmin: boolean; isActive: boolean }> {
  const { uid, name, email, emailVerified } = params;
  const safeUid = safeId(uid, 'u');
  const isBootAdmin = emailVerified && isBootstrappedAdminEmail(email);
  const path = `users/${safeUid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'users', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  let isAdmin = isBootAdmin;
  if (!isAdmin && emailVerified) {
    try {
      const adminDoc = await getDoc(doc(db, 'admins', safeUid));
      isAdmin = adminDoc.exists();
    } catch {
      isAdmin = false;
    }
  }

  if (existingSnap.exists()) {
    const d = existingSnap.data();
    const role = (isAdmin ? 'Admin' : (d.role as UserRole)) || 'Músico';
    const status = isAdmin ? 'active' : String(d.status || 'pending');
    return {
      profile: {
        id: safeUid,
        name: clamp(String(d.name || name || 'Integrante'), 120),
        initials: clamp(String(d.initials || makeInitials(name || email)), 4),
        email: clamp(String(d.email || email), 200),
        role,
        team: clamp(String(d.team || 'Equipe Santa Cecília'), 120),
      },
      isAdmin,
      isActive: status === 'active',
    };
  }

  const displayName = clamp(name.trim() || email.split('@')[0] || 'Integrante', 120);
  const payload = {
    uid: safeUid,
    name: displayName,
    initials: makeInitials(displayName),
    email: clamp(email.trim().toLowerCase(), 200),
    role: (isBootAdmin ? 'Admin' : 'Músico') as UserRole,
    team: isBootAdmin ? 'Coordenação Paroquial' : 'Aguardando equipe',
    status: isBootAdmin ? 'active' : 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', safeUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    profile: {
      id: safeUid,
      name: payload.name,
      initials: payload.initials,
      email: payload.email,
      role: payload.role,
      team: payload.team,
    },
    isAdmin,
    isActive: payload.status === 'active',
  };
}

export async function fetchPublicSongs(): Promise<Song[]> {
  const path = 'songs';
  try {
    const q = query(collection(db, path), where('approved', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        author: String(data.author || ''),
        liturgicalFunction: String(data.liturgicalFunction || 'Extra'),
        key: String(data.key || 'C'),
        formatLabel: String(data.formatLabel || 'cifras acima da letra'),
        lines: Array.isArray(data.lines) ? data.lines : [],
        approved: Boolean(data.approved),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicMasses(): Promise<MassCelebration[]> {
  const path = 'masses';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        tabLabel: String(data.tabLabel || ''),
        title: String(data.title || ''),
        location: String(data.location || ''),
        team: String(data.team || ''),
        noticeText: String(data.noticeText || ''),
        playlist: Array.isArray(data.playlist) ? data.playlist : [],
        roster: Array.isArray(data.roster) ? data.roster : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicAnnouncements(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        meta: String(data.meta || ''),
        body: String(data.body || ''),
        tone: data.tone === 'secondary' ? 'secondary' : 'primary',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicTeams(): Promise<ParishTeam[]> {
  const path = 'teams';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const members = Array.isArray(data.members)
        ? data.members.map((m) => String(m)).slice(0, 40)
        : [];
      return {
        id: d.id,
        name: String(data.name || ''),
        leader: String(data.leader || ''),
        membersCount: typeof data.membersCount === 'number' ? data.membersCount : members.length,
        members,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminCollections(): Promise<{
  pendingUsers: PendingUser[];
  activeUsers: ActiveUser[];
  dispatchLogs: DispatchLogEntry[];
}> {
  try {
    const [reqSnap, usersSnap, logSnap] = await Promise.all([
      getDocs(query(collection(db, 'registrationRequests'), limit(50))),
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'dispatchLogs'), limit(30))),
    ]);

    const pendingUsers: PendingUser[] = reqSnap.docs
      .filter((d) => d.data().status === 'pending')
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          birthDate: String(data.birthDate || ''),
          email: String(data.email || ''),
          whatsapp: String(data.whatsapp || ''),
          requestedRole: (data.requestedRole as UserRole) || 'Músico',
          assignedRole: (data.assignedRole as UserRole) || 'Músico',
        };
      });

    const activeUsers: ActiveUser[] = usersSnap.docs.map((d) => {
      const data = d.data();
      const rawStatus = data.status;
      const status: 'pending' | 'active' | 'rejected' =
        rawStatus === 'pending' || rawStatus === 'rejected' ? rawStatus : 'active';
      return {
        id: d.id,
        name: String(data.name || ''),
        initials: String(data.initials || 'CN'),
        email: String(data.email || ''),
        role: (data.role as UserRole) || 'Músico',
        team: String(data.team || ''),
        status,
      };
    });

    const dispatchLogs: DispatchLogEntry[] = logSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        team: String(data.team || ''),
        subject: String(data.subject || ''),
        channels: Array.isArray(data.channels) ? data.channels.map(String) : [],
        message: String(data.message || ''),
        sentAt: String(data.sentAt || ''),
      };
    });

    return { pendingUsers, activeUsers, dispatchLogs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-collections');
  }
}

export async function saveProjectorLive(
  projector: ProjectorState,
  uid: string
): Promise<void> {
  const path = 'projector/live';
  const payload = {
    category: clamp(projector.category || '', 120),
    title: clamp(projector.title || '', 200),
    content: clamp(projector.content || '', 4000),
    imageUrl: sanitizeHttpUrl(projector.imageUrl || '').slice(0, 1000),
    pinImage: Boolean(projector.pinImage ?? true),
    fixedNotice: clamp(projector.fixedNotice || '', 1000),
    freeNotice: clamp(projector.freeNotice || '', 2000),
    isPublic: true,
    updatedBy: safeId(uid, 'u'),
    updatedAt: serverTimestamp(),
    clientUpdatedAt: projector.updatedAt > 0 ? projector.updatedAt : Date.now(),
  };
  try {
    await setDoc(doc(db, 'projector', 'live'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBrandingSettings(
  branding: SiteBranding,
  liturgicalFunctions: string[],
  seeded = true
): Promise<void> {
  const path = 'settings/branding';
  const cleanFns = liturgicalFunctions
    .map((f) => clamp(f.trim(), 60))
    .filter(Boolean)
    .slice(0, 40);
  const payload = {
    parishName: clamp(branding.parishName.trim() || 'Paróquia Santo Antônio', 120),
    portalName: clamp(branding.portalName.trim() || 'Cifra Católica - Canção Nova', 120),
    logoUrl: sanitizeHttpUrl(branding.logoUrl || '').slice(0, 1000),
    primaryColor: safeColor(branding.primaryColor, '#5F030A'),
    secondaryColor: safeColor(branding.secondaryColor, '#006A61'),
    cancaoNovaUrl:
      sanitizeHttpUrl(branding.cancaoNovaUrl || '').slice(0, 1000) ||
      'https://liturgia.cancaonova.com/pb/',
    youtubePsalmUrl: sanitizeHttpUrl(branding.youtubePsalmUrl || '').slice(0, 1000),
    liturgicalFunctions: cleanFns.length > 0 ? cleanFns : ['Entrada'],
    seeded,
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'branding'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSongInFirestore(song: Song, ownerId: string): Promise<void> {
  const id = safeId(song.id, 'song');
  const path = `songs/${id}`;
  const cleanLines = song.lines.slice(0, 150).map((line) => ({
    chords: clamp(String(line.chords || ''), 240),
    lyrics: clamp(String(line.lyrics || ''), 400),
  }));
  const payload = {
    title: clamp(song.title.trim() || 'Nova música', 160),
    author: clamp(song.author.trim(), 120),
    liturgicalFunction: clamp(song.liturgicalFunction.trim() || 'Extra', 80),
    key: clamp(song.key.trim() || 'C', 12),
    formatLabel: clamp(song.formatLabel.trim() || 'cifras acima da letra', 60),
    lines: cleanLines.length > 0 ? cleanLines : [{ chords: '', lyrics: song.title }],
    approved: Boolean(song.approved),
    ownerId: safeId(ownerId, 'u'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'songs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveMassInFirestore(mass: MassCelebration, uid: string): Promise<void> {
  const id = safeId(mass.id, 'mass');
  const path = `masses/${id}`;
  const ref = doc(db, 'masses', id);
  const cleanPlaylist = mass.playlist.slice(0, 30).map((item) => ({
    id: safeId(item.id, 'p'),
    songId: item.songId ? safeId(item.songId, 'song') : '',
    fn: clamp(item.fn, 80),
    title: clamp(item.title, 160),
    author: clamp(item.author, 120),
    key: clamp(item.key, 12),
  }));
  const cleanRoster = mass.roster.slice(0, 40).map((member) => ({
    id: safeId(member.id, 'r'),
    role: clamp(member.role, 80),
    name: clamp(member.name, 120),
    status: member.status === 'Aguardando' ? 'Aguardando' : 'Confirmado',
  }));
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        playlist: cleanPlaylist,
        roster: cleanRoster,
        noticeText: clamp(mass.noticeText, 1000),
        updatedBy: safeId(uid, 'u'),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        tabLabel: clamp(mass.tabLabel, 80),
        title: clamp(mass.title, 160),
        location: clamp(mass.location, 160),
        team: clamp(mass.team, 120),
        noticeText: clamp(mass.noticeText, 1000),
        playlist: cleanPlaylist,
        roster: cleanRoster,
        isPublic: true,
        updatedBy: safeId(uid, 'u'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createAnnouncementInFirestore(
  announcement: Announcement,
  authorId: string
): Promise<void> {
  const id = safeId(announcement.id, 'ann');
  const path = `announcements/${id}`;
  try {
    await setDoc(doc(db, 'announcements', id), {
      title: clamp(announcement.title.trim() || 'Aviso', 160),
      meta: clamp(announcement.meta.trim() || 'Agora', 60),
      body: clamp(announcement.body.trim(), 1500),
      tone: announcement.tone === 'secondary' ? 'secondary' : 'primary',
      isPublic: true,
      authorId: safeId(authorId, 'u'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveTeamInFirestore(team: ParishTeam): Promise<void> {
  const id = safeId(team.id, 'team');
  const path = `teams/${id}`;
  const cleanMembers = team.members.slice(0, 40).map((m) => clamp(m, 120));
  try {
    await setDoc(doc(db, 'teams', id), {
      name: clamp(team.name, 120),
      leader: clamp(team.leader, 120),
      membersCount: Math.min(40, Math.max(0, cleanMembers.length)),
      members: cleanMembers,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createDispatchLogInFirestore(
  entry: DispatchLogEntry,
  authorId: string
): Promise<void> {
  const id = safeId(entry.id, 'disp');
  const path = `dispatchLogs/${id}`;
  try {
    await setDoc(doc(db, 'dispatchLogs', id), {
      team: clamp(entry.team, 120),
      subject: clamp(entry.subject, 160),
      channels: entry.channels.slice(0, 5).map((c) => clamp(c, 40)),
      message: clamp(entry.message, 2000),
      sentAt: clamp(entry.sentAt, 60),
      authorId: safeId(authorId, 'u'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createRegistrationRequestInFirestore(
  req: PendingUser,
  ownerId: string
): Promise<void> {
  const id = safeId(req.id, 'req');
  const path = `registrationRequests/${id}`;
  const safeRequestedRole: UserRole =
    req.requestedRole === 'Admin' ? 'Músico' : req.requestedRole;
  try {
    await setDoc(doc(db, 'registrationRequests', id), {
      ownerId: safeId(ownerId, 'u'),
      name: clamp(req.name.trim(), 120),
      birthDate: clamp(req.birthDate.trim(), 20),
      email: clamp(req.email.trim().toLowerCase(), 200),
      whatsapp: clamp(req.whatsapp.trim(), 32),
      requestedRole: safeRequestedRole,
      assignedRole: safeRequestedRole,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveRegistrationRequestInFirestore(
  requestId: string,
  role: UserRole,
  actorUid: string,
  fallbackPending?: PendingUser
): Promise<ActiveUser | null> {
  const id = safeId(requestId, 'req');
  const actor = safeId(actorUid, 'u');
  const path = `registrationRequests/${id}`;
  try {
    const reqRef = doc(db, 'registrationRequests', id);
    const snap = await getDoc(reqRef);
    const data = snap.exists() ? (snap.data() as DocumentData) : null;

    if (snap.exists()) {
      await updateDoc(reqRef, {
        assignedRole: role,
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
    }

    const name = clamp(
      String(data?.name || fallbackPending?.name || 'Novo Integrante').trim() || 'Novo Integrante',
      120
    );
    const email = clamp(
      String(data?.email || fallbackPending?.email || '').trim().toLowerCase(),
      200
    );
    const team = clamp(
      role === 'Pascom' ? 'Pascom Matriz' : 'Equipe Santa Cecília',
      120
    );
    const rawOwnerId = typeof data?.ownerId === 'string' && data.ownerId.trim() ? data.ownerId : '';
    const targetUserId = rawOwnerId
      ? safeId(rawOwnerId, 'u')
      : safeId(`approved-${id}`, 'u');

    const userRef = doc(db, 'users', targetUserId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      await updateDoc(userRef, {
        name,
        initials: makeInitials(name),
        role,
        team,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } else if (email) {
      await setDoc(userRef, {
        uid: targetUserId,
        name,
        initials: makeInitials(name),
        email,
        role,
        team,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (role === 'Admin' && email) {
      const adminRef = doc(db, 'admins', targetUserId);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          email,
          role: 'Admin',
          grantedBy: actor,
          createdAt: serverTimestamp(),
        });
      }
    }

    return {
      id: targetUserId,
      name,
      initials: makeInitials(name),
      email,
      role,
      team,
      status: 'active',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectRegistrationRequestInFirestore(requestId: string): Promise<void> {
  const id = safeId(requestId, 'req');
  const path = `registrationRequests/${id}`;
  try {
    await deleteDoc(doc(db, 'registrationRequests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateUserInFirestore(
  userId: string,
  patch: {
    name?: string;
    role?: UserRole;
    team?: string;
    status?: 'pending' | 'active' | 'rejected';
  },
  actorUid: string
): Promise<void> {
  const id = safeId(userId, 'u');
  const actor = safeId(actorUid, 'u');
  const path = `users/${id}`;
  try {
    const userRef = doc(db, 'users', id);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const existing = snap.data() as DocumentData;

    const nextName =
      patch.name !== undefined ? clamp(patch.name.trim() || String(existing.name || 'Usuário'), 120) : String(existing.name || 'Usuário');
    const nextRole: UserRole = patch.role ?? ((existing.role as UserRole) || 'Músico');
    const nextTeam =
      patch.team !== undefined ? clamp(patch.team.trim(), 120) : String(existing.team || '');
    const nextStatus: 'pending' | 'active' | 'rejected' =
      patch.status ??
      (existing.status === 'pending' || existing.status === 'rejected' ? existing.status : 'active');

    await updateDoc(userRef, {
      name: nextName,
      initials: makeInitials(nextName),
      role: nextRole,
      team: nextTeam,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    // Keep /admins allowlist synchronized when promoting/demoting Admin role
    const adminRef = doc(db, 'admins', id);
    const email = clamp(String(existing.email || '').trim().toLowerCase(), 200);
    if (nextRole === 'Admin' && nextStatus === 'active' && email) {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          email,
          role: 'Admin',
          grantedBy: actor,
          createdAt: serverTimestamp(),
        });
      }
    } else if (id !== actor && (nextRole !== 'Admin' || nextStatus !== 'active')) {
      const adminSnap = await getDoc(adminRef);
      if (adminSnap.exists()) {
        await deleteDoc(adminRef);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserInFirestore(userId: string, actorUid: string): Promise<void> {
  const id = safeId(userId, 'u');
  const actor = safeId(actorUid, 'u');
  if (id === actor) return;
  const path = `users/${id}`;
  try {
    const adminRef = doc(db, 'admins', id);
    const adminSnap = await getDoc(adminRef);
    if (adminSnap.exists()) {
      await deleteDoc(adminRef);
    }
    await deleteDoc(doc(db, 'users', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicit admin-triggered seed helper (runs once guarded by settings/branding.seeded flag).
 * Seeds <= 10 essential documents per batch cleanly.
 */
export async function seedInitialParishData(adminUid: string): Promise<{ seededCount: number }> {
  const uid = safeId(adminUid, 'u');
  const batch = writeBatch(db);
  let count = 0;

  // 1) Branding & liturgical functions
  batch.set(doc(db, 'settings', 'branding'), {
    parishName: INITIAL_BRANDING.parishName,
    portalName: INITIAL_BRANDING.portalName,
    logoUrl: INITIAL_BRANDING.logoUrl,
    primaryColor: INITIAL_BRANDING.primaryColor,
    secondaryColor: INITIAL_BRANDING.secondaryColor,
    cancaoNovaUrl: INITIAL_BRANDING.cancaoNovaUrl,
    youtubePsalmUrl: INITIAL_BRANDING.youtubePsalmUrl,
    liturgicalFunctions: DEFAULT_LITURGICAL_FUNCTIONS.slice(0, 40),
    seeded: true,
    isPublic: true,
    updatedAt: serverTimestamp(),
  });
  count++;

  // 2) Live projector
  batch.set(doc(db, 'projector', 'live'), {
    category: INITIAL_PROJECTOR_STATE.category,
    title: INITIAL_PROJECTOR_STATE.title,
    content: INITIAL_PROJECTOR_STATE.content,
    imageUrl: INITIAL_PROJECTOR_STATE.imageUrl || '',
    pinImage: Boolean(INITIAL_PROJECTOR_STATE.pinImage ?? true),
    fixedNotice: INITIAL_PROJECTOR_STATE.fixedNotice,
    freeNotice: INITIAL_PROJECTOR_STATE.freeNotice,
    isPublic: true,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
    clientUpdatedAt: Date.now(),
  });
  count++;

  // 3) Up to 4 starter songs (keep initial write small & fast)
  for (const song of INITIAL_SONGS.slice(0, 4)) {
    batch.set(doc(db, 'songs', safeId(song.id, 'song')), {
      title: clamp(song.title, 160),
      author: clamp(song.author, 120),
      liturgicalFunction: clamp(song.liturgicalFunction, 80),
      key: clamp(song.key, 12),
      formatLabel: clamp(song.formatLabel, 60),
      lines: song.lines.slice(0, 150),
      approved: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  // 4) Celebrations (3)
  for (const mass of INITIAL_MASSES.slice(0, 3)) {
    batch.set(doc(db, 'masses', safeId(mass.id, 'mass')), {
      tabLabel: clamp(mass.tabLabel, 80),
      title: clamp(mass.title, 160),
      location: clamp(mass.location, 160),
      team: clamp(mass.team, 120),
      noticeText: clamp(mass.noticeText, 1000),
      playlist: mass.playlist.slice(0, 30),
      roster: mass.roster.slice(0, 40),
      isPublic: true,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  // 5) First announcement
  if (INITIAL_ANNOUNCEMENTS[0]) {
    const ann = INITIAL_ANNOUNCEMENTS[0];
    batch.set(doc(db, 'announcements', safeId(ann.id, 'ann')), {
      title: clamp(ann.title, 160),
      meta: clamp(ann.meta, 60),
      body: clamp(ann.body, 1500),
      tone: ann.tone,
      isPublic: true,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed-batch');
  }

  // Save teams and remaining songs/announcements in a quick second batch
  const batch2 = writeBatch(db);
  for (const song of INITIAL_SONGS.slice(4)) {
    batch2.set(doc(db, 'songs', safeId(song.id, 'song')), {
      title: clamp(song.title, 160),
      author: clamp(song.author, 120),
      liturgicalFunction: clamp(song.liturgicalFunction, 80),
      key: clamp(song.key, 12),
      formatLabel: clamp(song.formatLabel, 60),
      lines: song.lines.slice(0, 150),
      approved: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }
  for (const team of INITIAL_TEAMS) {
    batch2.set(doc(db, 'teams', safeId(team.id, 'team')), {
      name: clamp(team.name, 120),
      leader: clamp(team.leader, 120),
      membersCount: team.members.length,
      members: team.members.slice(0, 40),
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
    count++;
  }
  for (const ann of INITIAL_ANNOUNCEMENTS.slice(1)) {
    batch2.set(doc(db, 'announcements', safeId(ann.id, 'ann')), {
      title: clamp(ann.title, 160),
      meta: clamp(ann.meta, 60),
      body: clamp(ann.body, 1500),
      tone: ann.tone,
      isPublic: true,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }
  try {
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed-batch-2');
  }

  return { seededCount: count };
}
