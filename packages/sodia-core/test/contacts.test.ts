import { describe, expect, it } from "vitest";
import { businessContactSchema, businessTieLabel, chatSuggestionSchema } from "../src/contacts";

describe("message search", () => {
  it("reads a business contact and says how they are tied", () => {
    const row = businessContactSchema.parse({
      id: "6f1c2a3e-1111-4c4c-9a9a-000000000001",
      name: "Maria Santos",
      username: "mariaruns",
      avatar_url: null,
      tie: "BOOKING",
      last_at: "2026-12-19T10:00:00Z",
    });
    expect(businessTieLabel(row.tie)).toBe("Booked with you");
    expect(businessContactSchema.safeParse({ ...row, tie: "STRANGER" }).success).toBe(false);
  });

  it("reads people and businesses to suggest", () => {
    expect(
      chatSuggestionSchema.parse({ kind: "BUSINESS", id: "fac_a", name: "Gym A", username: null, avatar_url: null })
        .kind,
    ).toBe("BUSINESS");
  });
});
