/** Editing your profile, and deleting your account, against a stand-in backend. */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { EditProfileModal } from "../src/components/profile/EditProfileModal";
import { deleteMyAccount } from "../src/services/accountService";
import { takeSignOutRequested } from "../src/lib/signOutIntent";
import { GUEST_PROFILE, useEcosystemStore } from "../src/store/ecosystemStore";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>;

jest.setTimeout(30000);

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpc = {};
  backend.tables = {
    profiles: [{ id: "user-1", first_name: "Lea", last_name: "Santos", username: "lea", bio: null }],
  };
  useEcosystemStore.setState({
    isGuest: false,
    profile: { ...GUEST_PROFILE, id: "user-1", first_name: "Lea", last_name: "Santos", username: "lea", bio: null },
  });
});

describe("edit profile", () => {
  it("saves a new name, username and bio", async () => {
    const onClose = jest.fn();
    render(wrap(<EditProfileModal visible onClose={onClose} />));
    fireEvent.changeText(await screen.findByLabelText("Last name"), "Reyes");
    fireEvent.changeText(screen.getByLabelText("Username"), "lea.runs");
    fireEvent.changeText(screen.getByLabelText("Bio"), "Runs at dawn");
    fireEvent.press(screen.getByText("Save"));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(backend.tables.profiles?.[0]).toEqual(
      expect.objectContaining({ last_name: "Reyes", name: "Lea Reyes", username: "lea.runs", bio: "Runs at dawn" }),
    );
    expect(useEcosystemStore.getState().profile.username).toBe("lea.runs");
  });

  it("checks the username before saving", async () => {
    render(wrap(<EditProfileModal visible onClose={jest.fn()} />));
    fireEvent.changeText(await screen.findByLabelText("Username"), "no spaces");
    fireEvent.press(screen.getByText("Save"));
    expect(await screen.findByText(/letters, numbers, underscores, and periods/)).toBeTruthy();
    expect(backend.tables.profiles?.[0]?.username).toBe("lea");
  });
});

describe("delete account", () => {
  it("closes the account and signs out on this phone", async () => {
    backend.rpc.delete_my_account = () => ({ data: null, error: null });
    expect(await deleteMyAccount()).toEqual({ ok: true, data: null });
    expect(backend.rpcCalls.at(-1)?.name).toBe("delete_my_account");
    // Counted as a chosen sign-out, so nothing of the account stays on the phone.
    expect(takeSignOutRequested()).toBe(true);
  });

  it("asks a business owner to hand the business over first", async () => {
    backend.rpc.delete_my_account = () => ({ data: null, error: { message: "OWNS_BUSINESS" } });
    const result = await deleteMyAccount();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/Transfer it to someone else/);
  });
});
