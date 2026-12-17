import { z } from "zod";
import type { PassRow } from "sodia-core";
import * as SecureStore from "./secureStorage";

/**
 * The member's active passes, kept on the phone so the Cards tab still shows
 * them with no connection (the pass codes themselves are kept by
 * passCredentialService). One copy, for the account that saved it; cleared
 * when that person signs out.
 */
const KEY = "wallet_cache";
const MAX_PASSES = 10;
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

const cachedPassSchema = z.object({
  id: z.string(),
  owner_id: z.string().nullable(),
  facility_id: z.string().nullable(),
  sku_id: z.string(),
  pass_type: z.string(),
  status: z.enum(["ACTIVE", "EXPIRED", "REVOKED"]),
  valid_until: z.string(),
  created_at: z.string().nullable(),
});
const cacheSchema = z.object({
  userId: z.string(),
  passes: z.array(cachedPassSchema).max(MAX_PASSES),
  venueNames: z.record(z.string(), z.string()),
});

export interface CachedWallet {
  passes: PassRow[];
  venueNames: Record<string, string>;
}

export async function saveWalletCache(userId: string, wallet: CachedWallet): Promise<void> {
  const now = Date.now();
  const passes = wallet.passes
    .filter((p) => p.status === "ACTIVE" && Date.parse(p.valid_until) > now)
    .slice(0, MAX_PASSES)
    .map(({ id, owner_id, facility_id, sku_id, pass_type, status, valid_until, created_at }) => ({
      id,
      owner_id,
      facility_id,
      sku_id,
      pass_type,
      status,
      valid_until,
      created_at,
    }));
  const venueNames = Object.fromEntries(
    passes.flatMap((p) =>
      p.facility_id && wallet.venueNames[p.facility_id] ? [[p.facility_id, wallet.venueNames[p.facility_id]]] : [],
    ),
  );
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify({ userId, passes, venueNames }), OPTIONS);
  } catch {
    // A phone that refuses to store it just has no offline copy.
  }
}

/** The saved passes still valid now, if they belong to this account. */
export async function readWalletCache(userId: string): Promise<CachedWallet | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY, OPTIONS);
    const parsed = cacheSchema.safeParse(raw ? JSON.parse(raw) : null);
    if (!parsed.success || parsed.data.userId !== userId) return null;
    const now = Date.now();
    const passes = parsed.data.passes
      .filter((p) => Date.parse(p.valid_until) > now)
      .map((p): PassRow => ({ ...p, gifted_by_user_id: null, payment_order_id: null }));
    return { passes, venueNames: parsed.data.venueNames };
  } catch {
    return null;
  }
}

export async function clearWalletCache(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY, OPTIONS);
  } catch {
    // Nothing saved.
  }
}
