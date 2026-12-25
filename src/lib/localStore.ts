export const STORAGE_KEYS = {
  orders: 'dp_orders',
  cashflow: 'dp_cashflow',
  hppBahan: 'dp_hpp_bahan',
  hppAtk: 'dp_hpp_atk',
  assets: 'dp_assets',
  fixedCosts: 'dp_fixed_costs',
  products: 'dp_products',
  inventory: 'dp_inventory',
  dailyClosings: 'dp_daily_closings',
  settings: 'dp_settings',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeLocalStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyLocalStore(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Gagal menyimpan ke localStorage (${key}):`, err);
    throw new Error(
      'Penyimpanan lokal browser penuh atau tidak tersedia. Unduh backup JSON terlebih dahulu.'
    );
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted contexts
  }
}

export function hasStorageKey(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}
