import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from './localStore';
import type { LocalAdminAccount, LocalSessionUser } from './types';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const combined = `${salt}::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const encoded = new TextEncoder().encode(combined);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  // Pure JS FNV-1a fallback only when Web Crypto is unavailable
  let h1 = 0xdeadbeef ^ combined.length;
  let h2 = 0x41c6ce57 ^ combined.length;
  for (let i = 0; i < combined.length; i++) {
    const ch = combined.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function toSessionUser(account: LocalAdminAccount): LocalSessionUser {
  return {
    uid: account.id,
    displayName: account.displayName,
    email: account.email,
    provider: 'local_admin',
  };
}

export function getStoredAdminAccount(): LocalAdminAccount | null {
  const acc = readStorage<LocalAdminAccount | null>(STORAGE_KEYS.adminAccount, null);
  if (!acc || !acc.email || !acc.passwordHash || !acc.salt) return null;
  return acc;
}

export function hasAdminAccount(): boolean {
  return getStoredAdminAccount() !== null;
}

export function getCurrentSession(): LocalSessionUser | null {
  const session = readStorage<LocalSessionUser | null>(STORAGE_KEYS.session, null);
  if (!session || !session.uid || !session.email) return null;
  return session;
}

export function saveSession(user: LocalSessionUser): void {
  writeStorage(STORAGE_KEYS.session, user);
}

export function clearSession(): void {
  removeStorage(STORAGE_KEYS.session);
}

export async function registerAdminAccount(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<LocalSessionUser> {
  const displayName = params.displayName.trim().slice(0, 80);
  const email = params.email.trim().toLowerCase().slice(0, 120);
  const password = params.password;

  if (!displayName) throw new Error('Nama admin wajib diisi.');
  if (!email) throw new Error('Email atau username admin wajib diisi.');
  if (password.length < 4) throw new Error('Password minimal 4 karakter.');

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const account: LocalAdminAccount = {
    id: 'local-admin',
    displayName,
    email,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  writeStorage(STORAGE_KEYS.adminAccount, account);
  const session = toSessionUser(account);
  saveSession(session);
  return session;
}

export async function loginAdminAccount(params: {
  email: string;
  password: string;
}): Promise<LocalSessionUser> {
  const account = getStoredAdminAccount();
  if (!account) {
    throw new Error('Belum ada akun admin terdaftar. Silakan buat akun admin terlebih dahulu.');
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  if (!normalizedEmail || !params.password) {
    throw new Error('Email/username dan password wajib diisi.');
  }

  if (normalizedEmail !== account.email.toLowerCase()) {
    throw new Error('Email/username atau password tidak sesuai.');
  }

  const candidateHash = await hashPassword(params.password, account.salt);
  if (candidateHash !== account.passwordHash) {
    throw new Error('Email/username atau password tidak sesuai.');
  }

  const session = toSessionUser(account);
  saveSession(session);
  return session;
}

export function updateAdminProfile(params: {
  displayName: string;
  email: string;
}): LocalSessionUser {
  const account = getStoredAdminAccount();
  if (!account) {
    throw new Error('Akun admin tidak ditemukan.');
  }
  const displayName = params.displayName.trim().slice(0, 80);
  const email = params.email.trim().toLowerCase().slice(0, 120);
  if (!displayName) throw new Error('Nama admin wajib diisi.');
  if (!email) throw new Error('Email atau username admin wajib diisi.');

  const nextAccount: LocalAdminAccount = {
    ...account,
    displayName,
    email,
  };
  writeStorage(STORAGE_KEYS.adminAccount, nextAccount);
  const session = toSessionUser(nextAccount);
  saveSession(session);
  return session;
}

export async function changeAdminPassword(params: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const account = getStoredAdminAccount();
  if (!account) {
    throw new Error('Akun admin tidak ditemukan.');
  }
  const currentHash = await hashPassword(params.currentPassword, account.salt);
  if (currentHash !== account.passwordHash) {
    throw new Error('Password saat ini tidak sesuai.');
  }
  if (params.newPassword.length < 4) {
    throw new Error('Password baru minimal 4 karakter.');
  }
  const newSalt = generateSalt();
  const newHash = await hashPassword(params.newPassword, newSalt);
  writeStorage(STORAGE_KEYS.adminAccount, {
    ...account,
    salt: newSalt,
    passwordHash: newHash,
  });
}

export function resetAdminAndLogout(): void {
  removeStorage(STORAGE_KEYS.adminAccount);
  removeStorage(STORAGE_KEYS.session);
}
