import { z } from "zod";

/** One row of `search_people()`: what anyone may see of a profile, and where the searcher stands with it. */
export const personResultSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  is_private: z.boolean(),
  /** NONE, PENDING (a request is waiting) or ACCEPTED (following). */
  follow_status: z.enum(["NONE", "PENDING", "ACCEPTED"]),
});
export type PersonResult = z.infer<typeof personResultSchema>;

/** Searches start at two characters; a leading @ is ignored. */
export const PEOPLE_SEARCH_MIN_CHARS = 2;
export const peopleSearchReady = (query: string) => query.trim().replace(/^@/, "").length >= PEOPLE_SEARCH_MIN_CHARS;
