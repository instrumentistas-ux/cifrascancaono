import crypto from 'node:crypto';
import type { ActiveUser } from './types';

export const DEFAULT_ADMIN_EMAIL = 'cantorescn@gmail.com';

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
}

interface GlobalAuthState {
  claimedCredential: StoredAdminCredential | null;
  sessionSecret: string;
}

const g = globalThis as typeof globalThis & { __harpaAuthState?: GlobalAuthState };

function getGlobalAuthState(): GlobalAuthState {
  if (!g.__harpaAuthState) {
    g.__harpaAuthState = {
      claimedCredential: null,
      sessionSecret:
        process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex'),
    };
  }
  return g.__harpaAuthState;
}

export function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL).toLowerCase();
}

export function isEnvPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
}

export function isAdminCredentialConfigured(): boolean {
  return isEnvPasswordConfigured() || getGlobalAuthState().claimedCredential !== null;
}

export function getAdminUserProfile(email?: string): ActiveUser {
  const adminEmail = (email || getConfiguredAdminEmail()).toLowerCase();
  return {
    id: 'u-admin-cn',
    name: 'Instrumentistas Canção Nova',
    initials: 'CN',
    email: adminEmail,
    role: 'Admin',
    team: 'Coordenação Paroquial',
  };
}

function hashPasswordScrypt(password: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, Buffer.from(saltHex, 'hex'), 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey.toString('hex'));
    });
  });
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare against dummy buffer to avoid fast-fail length timing differences
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function claimInitialAdminCredential(
  email: string,
  password: string
): Promise<{ ok: true; user: ActiveUser } | { ok: false; status: number; error: string }> {
  if (isAdminCredentialConfigured()) {
    return {
      ok: false,
      status: 409,
      error: 'A senha do administrador já foi configurada.',
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const expectedEmail = getConfiguredAdminEmail();
  if (normalizedEmail !== expectedEmail) {
    return {
      ok: false,
      status: 400,
      error: `Use o e-mail de administrador autorizado: ${expectedEmail}.`,
    };
  }

  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: 'A senha deve ter pelo menos 8 caracteres.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await hashPasswordScrypt(password, salt);

  const state = getGlobalAuthState();
  // Atomic check immediately before writing
  if (state.claimedCredential !== null || isEnvPasswordConfigured()) {
    return {
      ok: false,
      status: 409,
      error: 'A senha do administrador já foi configurada.',
    };
  }
  state.claimedCredential = {
    email: expectedEmail,
    salt,
    hash,
  };

  return { ok: true, user: getAdminUserProfile(expectedEmail) };
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<ActiveUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const expectedEmail = getConfiguredAdminEmail();
  if (!safeEqualStrings(normalizedEmail, expectedEmail)) {
    return null;
  }

  const envPassword = process.env.ADMIN_PASSWORD;
  if (envPassword && envPassword.length > 0) {
    // Environment secret always overrides any claimed fallback hash
    return safeEqualStrings(password, envPassword)
      ? getAdminUserProfile(expectedEmail)
      : null;
  }

  const claimed = getGlobalAuthState().claimedCredential;
  if (!claimed) {
    return null;
  }

  const computedHash = await hashPasswordScrypt(password, claimed.salt);
  const hashA = Buffer.from(computedHash, 'hex');
  const hashB = Buffer.from(claimed.hash, 'hex');
  if (hashA.length !== hashB.length) return null;
  if (!crypto.timingSafeEqual(hashA, hashB)) return null;

  return getAdminUserProfile(claimed.email);
}

interface TokenPayload {
  sub: string;
  email: string;
  role: 'Admin';
  exp: number;
}

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export function issueBearerToken(user: ActiveUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    role: 'Admin',
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getGlobalAuthState().sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyBearerHeader(authHeader: string | null): ActiveUser | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  const expectedSig = crypto
    .createHmac('sha256', getGlobalAuthState().sessionSecret)
    .update(encoded)
    .digest('base64url');

  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!decoded || decoded.role !== 'Admin' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (Date.now() > decoded.exp) return null;
    if (!safeEqualStrings(decoded.email.toLowerCase(), getConfiguredAdminEmail())) {
      return null;
    }
    return getAdminUserProfile(decoded.email);
  } catch {
    return null;
  }
}
