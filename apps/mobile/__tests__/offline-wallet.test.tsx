/** With no connection, the Cards tab still shows the passes saved on this phone. */
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { useMemberStore } from "../src/store/memberStore";
import { useEcosystemStore } from "../src/store/ecosystemStore";
import { clearWalletCache } from "../src/lib/walletCache";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});
jest.mock("../src/lib/secureStorage", () => {
  const store = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItemAsync: async (key: string) => store.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => void store.set(key, value),
    deleteItemAsync: async (key: string) => void store.delete(key),
  };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const inAMonth = new Date(Date.now() + 30 * 86400000).toISOString();
const PASS = {
  id: "pass-1",
  owner_id: "user-1",
  facility_id: "fac_gym",
  sku_id: "sku-1",
  pass_type: "MONTHLY",
  status: "ACTIVE",
  valid_until: inAMonth,
  created_at: "2026-12-01T00:00:00Z",
};

const emptyWallet = () => useEcosystemStore.getState().setWallet({ passes: [], purchases: {}, venueNames: {} });

beforeEach(async () => {
  backend.userId = "user-1";
  backend.failing = {};
  backend.tables = { passes: [{ ...PASS }], facilities: [{ id: "fac_gym", name: "Iron Gym" }], payment_orders: [] };
  emptyWallet();
  await clearWalletCache();
});

describe("passes without a connection", () => {
  it("shows the active passes last loaded on this phone", async () => {
    await useMemberStore.getState().refreshWallet();
    await new Promise((resolve) => setTimeout(resolve, 0));

    emptyWallet();
    backend.failing.passes = "TypeError: Network request failed";
    await useMemberStore.getState().refreshWallet();

    const { passes, venueNames } = useEcosystemStore.getState();
    expect(passes.map((p) => p.id)).toEqual(["pass-1"]);
    expect(venueNames).toEqual({ fac_gym: "Iron Gym" });
    // The screen still says these may be out of date.
    expect(useMemberStore.getState().walletSync).toBe("error");
  });

  it("never shows one account's saved passes to another", async () => {
    await useMemberStore.getState().refreshWallet();
    await new Promise((resolve) => setTimeout(resolve, 0));

    emptyWallet();
    backend.userId = "user-2";
    backend.failing.passes = "TypeError: Network request failed";
    await useMemberStore.getState().refreshWallet();
    expect(useEcosystemStore.getState().passes).toEqual([]);
  });
});
