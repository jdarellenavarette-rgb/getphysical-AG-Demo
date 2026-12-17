/** "Report a problem" in the app, against a stand-in backend. */
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { ReportProblemModal } from "../src/components/common/ReportProblemModal";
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
  backend.rpc = {};
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  useEcosystemStore.setState({ isGuest: false, profile: { ...GUEST_PROFILE, id: "user-1" } });
});

describe("report a problem", () => {
  it("asks for a topic and a few words, then sends the report", async () => {
    backend.rpc.submit_problem_report = () => ({ data: 1, error: null });
    render(wrap(<ReportProblemModal visible onClose={jest.fn()} />));

    fireEvent.press(screen.getByText("Send to GetPhysical"));
    expect(await screen.findByText("Choose what it's about")).toBeTruthy();
    expect(backend.rpcCalls).toHaveLength(0);

    fireEvent.press(screen.getByText("Something isn't working"));
    fireEvent.changeText(screen.getByLabelText("What happened?"), "The map stays blank");
    fireEvent(screen.getByLabelText("You may email me about this"), "valueChange", false);
    fireEvent.press(screen.getByText("Send to GetPhysical"));

    expect(await screen.findByText("Sent. Thank you.")).toBeTruthy();
    expect(backend.rpcCalls[0]).toEqual({
      name: "submit_problem_report",
      args: {
        p_source: "APP",
        p_topic: "BUG",
        p_message: "The map stays blank",
        p_may_contact: false,
        p_context: { platform: "ios" },
      },
    });
  });

  it("keeps what was typed and says why when sending fails", async () => {
    backend.rpc.submit_problem_report = () => ({ data: null, error: { message: "RATE_LIMITED" } });
    render(wrap(<ReportProblemModal visible onClose={jest.fn()} />));
    fireEvent.press(screen.getByText("An idea or a request"));
    fireEvent.changeText(screen.getByLabelText("What happened?"), "Dark mode for the map");
    fireEvent.press(screen.getByText("Send to GetPhysical"));
    expect(await screen.findByText("You have sent 10 reports in the last hour. Try again later.")).toBeTruthy();
    expect(screen.getByDisplayValue("Dark mode for the map")).toBeTruthy();
  });

  it("asks a guest to sign in", () => {
    useEcosystemStore.setState({ isGuest: true });
    render(wrap(<ReportProblemModal visible onClose={jest.fn()} />));
    expect(screen.getByText("Sign in to send a report")).toBeTruthy();
  });
});
