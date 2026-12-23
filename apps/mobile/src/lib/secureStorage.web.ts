/**
 * Web build of secureStorage. A browser has no keychain, so values live in the
 * site's own localStorage: private to this address, cleared when the member
 * signs out or clears site data, but not hardware-protected like the phone app.
 * If the browser refuses storage (some private windows), values last only for
 * the open tab.
 */
export interface SecureStoreOptions {
  keychainAccessible?: number;
}

export const AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY = 0;

const PREFIX = "gp.";
const memory = new Map<string, string>();

/** Read at once, for settings needed before the first screen is drawn (the theme). */
export function getItem(key: string, _options?: SecureStoreOptions): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return memory.get(key) ?? null;
  }
}

export async function getItemAsync(key: string, _options?: SecureStoreOptions): Promise<string | null> {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return memory.get(key) ?? null;
  }
}

export async function setItemAsync(key: string, value: string, _options?: SecureStoreOptions): Promise<void> {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    memory.set(key, value);
  }
}

export async function deleteItemAsync(key: string, _options?: SecureStoreOptions): Promise<void> {
  memory.delete(key);
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Storage is unavailable; the in-memory copy is already gone.
  }
}
