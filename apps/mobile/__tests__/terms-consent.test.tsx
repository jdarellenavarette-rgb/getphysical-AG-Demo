/**
 * Accepting the Terms of Service and Privacy Notice: at profile setup, and once more for any
 * account that has not accepted the current version. Against a stand-in backend.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { LEGAL_VERSION } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { ProfileSetupScreen } from "../src/components/auth/ProfileSetupScreen";
import { TermsUpdateScreen } from "../src/components/auth/TermsUpdateScreen";
import { pendingAccountStep } from "../src/services/authService";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const USER = "user-1";
const complete = { id: USER, username: "jdoe", dob: "1990-01-01", first_name: "Jo" };
const accepted = (version: string) => [
  { document: "terms", version, accepted_at: "2026-12-01T00:00:00Z" },
  { document: "privacy", version, accepted_at: "2026-12-01T00:00:00Z" },
];

jest.setTimeout(30000);

beforeEach(() => {
  backend.tables = { profiles: [{ id: USER, username: null }] };
  backend.rpc = { accept_legal_documents: () => ({ data: "2026-12-17T00:00:00Z", error: null }) };
  backend.userId = USER;
  backend.rpcCalls.length = 0;
});

describe("what a signed-in account still has to do", () => {
  it("asks for the terms once the profile is complete, until the current version is accepted", async () => {
    backend.rpc.get_my_profile = () => ({ data: complete, error: null });
    backend.rpc.my_legal_acceptances = () => ({ data: [], error: null });
    expect(await pendingAccountStep()).toBe("terms");
    backend.rpc.my_legal_acceptances = () => ({ data: accepted("an-older-version"), error: null });
    expect(await pendingAccountStep()).toBe("terms");
    backend.rpc.my_legal_acceptances = () => ({ data: accepted(LEGAL_VERSION), error: null });
    expect(await pendingAccountStep()).toBeNull();
  });

  it("asks for the profile first", async () => {
    backend.rpc.get_my_profile = () => ({ data: { ...complete, dob: null }, error: null });
    backend.rpc.my_legal_acceptances = () => ({ data: [], error: null });
    expect(await pendingAccountStep()).toBe("profile");
  });

  it("does not lock anyone out of a database that has no consent record yet", async () => {
    backend.rpc.get_my_profile = () => ({ data: complete, error: null });
    backend.rpc.my_legal_acceptances = () => ({
      data: null,
      error: { code: "PGRST202", message: "Could not find the function public.my_legal_acceptances" },
    });
    expect(await pendingAccountStep()).toBeNull();
  });
});

describe("profile setup", () => {
  it("requires the box to be ticked, then records the current version", async () => {
    const onDone = jest.fn();
    render(<ProfileSetupScreen onDone={onDone} />);
    fireEvent.changeText(screen.getByLabelText("First name"), "Jo");
    fireEvent.changeText(screen.getByLabelText("Last name"), "Doe");
    fireEvent.changeText(screen.getByLabelText("Username"), "jdoe");
    fireEvent.changeText(screen.getByLabelText("Date of birth"), "1990-01-01");
    fireEvent.press(screen.getByText("Continue"));
    expect(await screen.findByText("Agree to the Terms of Service and Privacy Notice to continue")).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText("I agree to the Terms of Service and Privacy Notice"));
    fireEvent.press(screen.getByText("Continue"));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(backend.rpcCalls.find((call) => call.name === "accept_legal_documents")?.args).toEqual({
      p_version: LEGAL_VERSION,
      p_source: "APP",
    });
    expect(backend.tables.profiles?.[0]?.username).toBe("jdoe");
  });
});

describe("the terms screen for existing accounts", () => {
  it("continues only once the box is ticked", async () => {
    const onDone = jest.fn();
    render(<TermsUpdateScreen onDone={onDone} />);
    fireEvent.press(screen.getByText("Continue"));
    expect(screen.getByText("Agree to the Terms of Service and Privacy Notice to continue")).toBeTruthy();
    expect(backend.rpcCalls).toHaveLength(0);

    fireEvent.press(screen.getByLabelText("I agree to the Terms of Service and Privacy Notice"));
    fireEvent.press(screen.getByText("Continue"));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("says so when the acceptance can't be saved", async () => {
    backend.rpc.accept_legal_documents = () => ({ data: null, error: { message: "Failed to fetch" } });
    const onDone = jest.fn();
    render(<TermsUpdateScreen onDone={onDone} />);
    fireEvent.press(screen.getByLabelText("I agree to the Terms of Service and Privacy Notice"));
    fireEvent.press(screen.getByText("Continue"));
    expect(await screen.findByText("We couldn't save that. Check your connection and retry.")).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });
});
