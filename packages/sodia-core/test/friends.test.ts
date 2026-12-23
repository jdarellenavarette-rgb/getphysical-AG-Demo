import { describe, expect, it } from "vitest";
import { countLabel, displayLink, profileSummarySchema } from "../src/friends";
import { profileEditSchema, withScheme } from "../src/validation";

describe("profiles", () => {
  it("accepts details and adds https:// to a bare website", () => {
    const parsed = profileEditSchema.parse({
      firstName: "Ana",
      lastName: "Reyes",
      username: "anaruns",
      bio: "",
      city: " Quezon City ",
      website: "ana.run",
      sports: ["Running"],
    });
    expect(parsed.city).toBe("Quezon City");
    expect(withScheme(parsed.website)).toBe("https://ana.run");
    expect(
      profileEditSchema.safeParse({
        firstName: "A",
        lastName: "R",
        username: "anaruns",
        bio: "",
        website: "not a link",
      }).success,
    ).toBe(false);
  });

  it("labels counts and links like a profile shows them", () => {
    expect(countLabel(1, "friend")).toBe("1 friend");
    expect(countLabel(1200, "follower")).toBe("1,200 followers");
    expect(displayLink("https://ana.run/")).toBe("ana.run");
    expect(
      profileSummarySchema.safeParse({
        id: "6f1c2a3e-1111-4c4c-9a9a-000000000001",
        name: "Ana",
        username: null,
        avatar_url: null,
        cover_url: null,
        bio: null,
        city: null,
        website_url: null,
        sports: null,
        is_private: false,
        can_view: true,
        friends: 0,
        followers: 0,
        following: 0,
        posts: 0,
        mutual_friends: 0,
        friendship: "STRANGERS",
        follow_status: "NONE",
      }).success,
    ).toBe(false);
  });
});
