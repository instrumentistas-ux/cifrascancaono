export type UserRole =
  | 'Músico'
  | 'Líder de Equipe'
  | 'Líder de Paróquia'
  | 'Pascom'
  | 'Secretaria'
  | 'Pároco'
  | 'Admin';

export interface ChordLine {
  chords: string;
  lyrics: string;
}

export interface Song {
  id: string;
  title: string;
  author: string;
  liturgicalFunction: string;
  key: string;
  formatLabel: string;
  lines: ChordLine[];
  approved: boolean;
}

export interface PlaylistItem {
  id: string;
  songId?: string;
  fn: string;
  title: string;
  author: string;
  key: string;
}

export interface RosterMember {
  id: string;
  role: string;
  name: string;
  status: 'Confirmado' | 'Aguardando';
}

export interface MassCelebration {
  id: string;
  tabLabel: string;
  title: string;
  location: string;
  team: string;
  noticeText: string;
  playlist: PlaylistItem[];
  roster: RosterMember[];
}

export interface ReadingEntry {
  key: 'leitura1' | 'salmo' | 'evangelho';
  tabLabel: string;
  label: string;
  title: string;
  refrain?: string;
  blocks: string[];
}

export interface DailyLiturgy {
  date: string;
  dateFormatted: string;
  liturgicalDay: string;
  color: string;
  source: string;
  psalmMelodyKey: string;
  psalmRef: string;
  psalmRefrain: string;
  guideNote: string;
  readings: Record<'leitura1' | 'salmo' | 'evangelho', ReadingEntry>;
}

export interface ProjectorState {
  category: string;
  title: string;
  content: string;
  imageUrl?: string;
  pinImage?: boolean;
  fixedNotice: string;
  freeNotice: string;
  updatedAt: number;
}

export interface PendingUser {
  id: string;
  name: string;
  birthDate: string;
  email: string;
  whatsapp: string;
  requestedRole: UserRole;
  assignedRole: UserRole;
}

export interface ActiveUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: UserRole;
  team: string;
  status?: 'pending' | 'active' | 'rejected';
}

export interface ParishTeam {
  id: string;
  name: string;
  leader: string;
  membersCount: number;
  members: string[];
}

export interface Announcement {
  id: string;
  title: string;
  meta: string;
  body: string;
  tone: 'primary' | 'secondary';
}

export interface DispatchLogEntry {
  id: string;
  team: string;
  subject: string;
  channels: string[];
  message: string;
  sentAt: string;
}

export interface SiteBranding {
  parishName: string;
  portalName: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  cancaoNovaUrl: string;
  youtubePsalmUrl: string;
}
