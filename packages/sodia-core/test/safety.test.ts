import { describe, expect, it } from "vitest";
import { canTakeDown, contentReportInputSchema, reportReasonLabel } from "../src/safety";

describe("reports", () => {
  it("accepts a report with a listed reason and short details", () => {
    const ok = contentReportInputSchema.safeParse({
      kind: "POST",
      targetId: "6f1c2a3e-1111-4c4c-9a9a-0000000000c1",
      reason: "SPAM",
      details: "  selling fake supplements ",
    });
    expect(ok.success && ok.data.details).toBe("selling fake supplements");
    expect(contentReportInputSchema.safeParse({ kind: "POST", targetId: "x", reason: "SPAM" }).success).toBe(false);
    expect(
      contentReportInputSchema.safeParse({
        kind: "USER",
        targetId: "6f1c2a3e-1111-4c4c-9a9a-0000000000c1",
        reason: "BORED",
      }).success,
    ).toBe(false);
  });

  it("labels reasons and knows what can be taken down", () => {
    expect(reportReasonLabel("SELF_HARM")).toBe("Suicide or self-harm");
    expect(canTakeDown("POST")).toBe(true);
    expect(canTakeDown("MESSAGE")).toBe(false);
  });
});
