import { create } from "zustand";
import type { ReportKind } from "sodia-core";

/** Which screen shows the report form: each modal hosts its own, so the form opens on top of it. */
export type ReportScope = "feed" | "profile" | "story" | "comments" | "chat";

export interface ReportRequest {
  scope: ReportScope;
  kind: ReportKind;
  targetId: string;
  /** Whose it is, so the form can offer to block them too. */
  owner?: { id: string; name: string; username?: string | null; avatar?: string };
}

export const useReportStore = create<{
  request: ReportRequest | null;
  open: (request: ReportRequest) => void;
  close: () => void;
}>((set) => ({
  request: null,
  open: (request) => set({ request }),
  close: () => set({ request: null }),
}));
