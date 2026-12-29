export const AUTH_CONFIG_KEY = 'danish_printcopy_auth_config_v1';

export interface StoredAdminConfig {
  username: string;
  passwordHash: string;
  updatedAt?: string;
}

export async function hashPasswordSha256(plain: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(`danish-salt-v1:${plain}`);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple fallback if SubtleCrypto is unavailable
  let h = 2166136261;
  const s = `danish-salt-v1:${plain}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

export function loadStoredAdminConfig(): StoredAdminConfig | null {
  try {
    const raw = localStorage.getItem(AUTH_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAdminConfig;
    if (parsed && parsed.username && parsed.passwordHash) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const u = username.trim().toLowerCase();
  if (!u || !password) return false;
  const saved = loadStoredAdminConfig();
  if (!saved) {
    return u === 'admin' && password === 'danish123';
  }
  const candidateHash = await hashPasswordSha256(password);
  return u === saved.username.trim().toLowerCase() && candidateHash === saved.passwordHash;
}

export async function saveAdminCredentials(username: string, newPassword: string): Promise<StoredAdminConfig> {
  const cleanUser = username.trim() || 'admin';
  const passwordHash = await hashPasswordSha256(newPassword);
  const cfg: StoredAdminConfig = {
    username: cleanUser,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(AUTH_CONFIG_KEY, JSON.stringify(cfg));
  return cfg;
}
