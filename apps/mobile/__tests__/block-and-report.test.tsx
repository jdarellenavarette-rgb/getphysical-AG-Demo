/** Blocking people, and reporting people, posts, stories, comments and messages. */
import React from "react";
import { Alert } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { SodiaPostRow } from "sodia-core";
import type * as FakeSupabase from "./helpers/fakeSupabase";
import { ReportSheetHost } from "../src/components/safety/ReportSheet";
import { AthleteProfileModal } from "../src/components/profile/AthleteProfileModal";
import { DMChatView } from "../src/components/sodia/DMChatView";
import type { DMThread } from "../src/components/sodia/InboxView";
import { useBlockStore } from "../src/store/blockStore";
import { useReportStore } from "../src/store/reportStore";
import { useFeedStore } from "../src/store/feedStore";
import { useStoriesStore } from "../src/store/storiesStore";
import { useCrmMessagingStore } from "../src/store/crmMessagingStore";
import { reportContent } from "../src/services/safetyService";

jest.mock("../src/lib/supabase", () => {
  const fake = require("./helpers/fakeSupabase") as typeof FakeSupabase;
  const backend = fake.createFakeBackend();
  const client = fake.createFakeClient(backend);
  return { __backend: backend, getSupabase: () => client, getSessionUserId: async () => backend.userId };
});

const backend = (jest.requireMock("../src/lib/supabase") as { __backend: FakeSupabase.FakeBackend }).__backend;
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const TOM = "6f1c2a3e-3333-4c4c-9a9a-000000000002";
const POST = "6f1c2a3e-3333-4c4c-9a9a-0000000000a1";
const CHAT = "6f1c2a3e-3333-4c4c-9a9a-0000000000c1";
const ok = () => ({ data: null, error: null });
const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);
const tom = { id: TOM, name: "Troll Tom", username: "troll_tom", avatar: "" };
const post = (id: string, userId: string) => ({ id, user_id: userId, content: "hi" }) as SodiaPostRow;
const thread: DMThread = {
  id: CHAT,
  name: "Troll Tom",
  avatar: "",
  lastMessage: "",
  timeAgo: "",
  unreadCount: 0,
  type: "direct",
  otherUserId: TOM,
};

beforeEach(() => {
  backend.userId = "user-1";
  backend.rpcCalls.length = 0;
  backend.rpc = {
    report_content: () => ({ data: 1, error: null }),
    block_user: ok,
    unblock_user: ok,
    my_blocked_people: () => ({ data: [], error: null }),
  };
  useBlockStore.setState({ blocked: [], loaded: true });
  useReportStore.setState({ request: null });
  useFeedStore.setState({ posts: [post(POST, TOM), post("p2", "someone-else")], followedUserIds: { [TOM]: true } });
  useStoriesStore.setState({
    stories: [
      { id: "s1", userId: TOM, name: "Tom", avatar: "", mediaUrl: "", caption: "", createdAt: "", expiresAt: "" },
    ],
  });
});

describe("reporting", () => {
  it("sends what was reported, why, and any note", async () => {
    expect(await reportContent({ kind: "POST", targetId: POST, reason: "SPAM", details: "fake pills" })).toEqual({
      ok: true,
      data: null,
    });
    expect(backend.rpcCalls).toContainEqual({
      name: "report_content",
      args: { p_kind: "POST", p_target_id: POST, p_reason: "SPAM", p_details: "fake pills" },
    });
  });

  it("explains when too many reports were sent", async () => {
    backend.rpc.report_content = () => ({ data: null, error: { message: "RATE_LIMITED" } });
    const result = await reportContent({ kind: "USER", targetId: TOM, reason: "SPAM" });
    expect(result.ok === false && result.message).toMatch(/a lot of reports/);
  });

  it("the form needs a reason, can block too, and thanks the person", async () => {
    wrap(<ReportSheetHost scope="feed" />);
    act(() => useReportStore.getState().open({ scope: "feed", kind: "POST", targetId: POST, owner: tom }));
    expect(screen.getByText("Report post")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Send report" }).props.accessibilityState.disabled).toBe(true);
    fireEvent.press(screen.getByText("Harassment or bullying"));
    fireEvent(screen.getByLabelText("Also block Troll Tom"), "valueChange", true);
    await act(async () => fireEvent.press(screen.getByText("Send report")));
    expect(await screen.findByText("Thanks for telling us")).toBeTruthy();
    expect(backend.rpcCalls.map((c) => c.name)).toEqual(["report_content", "block_user"]);
    expect(useBlockStore.getState().blocked.map((p) => p.id)).toEqual([TOM]);
  });

  it("shows crisis lines for self-harm", () => {
    wrap(<ReportSheetHost scope="chat" />);
    act(() => useReportStore.getState().open({ scope: "chat", kind: "MESSAGE", targetId: POST }));
    fireEvent.press(screen.getByText("Suicide or self-harm"));
    expect(screen.getByText(/1553/)).toBeTruthy();
  });

  it("only opens on the screen it was asked from", () => {
    wrap(<ReportSheetHost scope="story" />);
    act(() => useReportStore.getState().open({ scope: "feed", kind: "POST", targetId: POST }));
    expect(screen.queryByText("Report post")).toBeNull();
  });
});

describe("blocking", () => {
  it("takes their posts and stories off the screen and unfollows", async () => {
    expect(await useBlockStore.getState().block(tom)).toBeNull();
    expect(useFeedStore.getState().posts.map((p) => p.id)).toEqual(["p2"]);
    expect(useStoriesStore.getState().stories).toEqual([]);
    expect(useFeedStore.getState().followedUserIds[TOM]).toBe(false);
  });

  it("puts things back when blocking fails", async () => {
    backend.rpc.block_user = () => ({ data: null, error: { message: "Failed to fetch" } });
    expect(await useBlockStore.getState().block(tom)).toMatch(/offline/);
    expect(useBlockStore.getState().blocked).toEqual([]);
    expect(useFeedStore.getState().posts).toHaveLength(2);
  });

  it("from a profile: the menu offers report and block, after a confirmation", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === "destructive")?.onPress?.();
    });
    const athlete = {
      userId: TOM,
      name: "Troll Tom",
      username: "troll_tom",
      avatar: "",
      bio: "",
      specialty: "",
      followersCount: "0",
      workoutsCount: "0",
      photos: [],
    };
    wrap(<AthleteProfileModal visible athlete={athlete} onClose={jest.fn()} />);
    fireEvent.press(screen.getByLabelText("More options"));
    expect(screen.getByText("Report Troll Tom")).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText("Block Troll Tom")));
    expect(alert).toHaveBeenCalledWith("Block Troll Tom?", expect.any(String), expect.any(Array));
    expect(await screen.findByText("You blocked Troll Tom.")).toBeTruthy();
    expect(screen.queryByText("Message")).toBeNull();
    alert.mockRestore();
  });

  it("in a chat: no message box, and Unblock brings it back", async () => {
    useBlockStore.setState({ blocked: [tom] });
    useCrmMessagingStore.setState({ threads: [thread], threadMessages: { [CHAT]: [] } });
    wrap(<DMChatView thread={thread} onBack={jest.fn()} />);
    await act(async () => undefined);
    expect(screen.getByText(/You blocked Troll Tom/)).toBeTruthy();
    expect(screen.queryByLabelText("Message")).toBeNull();
    await act(async () => fireEvent.press(screen.getByText("Unblock")));
    expect(screen.getByLabelText("Message")).toBeTruthy();
    expect(backend.rpcCalls).toContainEqual({ name: "unblock_user", args: { p_user_id: TOM } });
  });

  it("a message from them can be reported with a long press", async () => {
    useCrmMessagingStore.setState({
      threads: [thread],
      threadMessages: {
        [CHAT]: [
          {
            id: "m1",
            threadId: CHAT,
            senderId: TOM,
            senderName: "Troll Tom",
            text: "you again",
            createdAt: new Date().toISOString(),
            time: "",
          },
        ],
      },
    });
    wrap(<DMChatView thread={thread} onBack={jest.fn()} />);
    await act(async () => undefined);
    fireEvent(screen.getByText("you again"), "longPress");
    fireEvent.press(screen.getByText("Report"));
    await waitFor(() => expect(screen.getByText("Report message")).toBeTruthy());
  });
});
