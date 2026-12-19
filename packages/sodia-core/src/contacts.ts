import { z } from "zod";

/** How a person is tied to a business, which is what lets the business message them. */
export const BUSINESS_TIES = ["MEMBER", "CLIENT", "BOOKING", "EVENT", "CONVERSATION"] as const;
export type BusinessTie = (typeof BUSINESS_TIES)[number];

export function businessTieLabel(tie: BusinessTie): string {
  return {
    MEMBER: "Member",
    CLIENT: "Client",
    BOOKING: "Booked with you",
    EVENT: "Signed up to an event",
    CONVERSATION: "Messaged you",
  }[tie];
}

/** One row of `business_contact_search(...)`: someone the business may message. */
export const businessContactSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
  tie: z.enum(BUSINESS_TIES),
  last_at: z.string().nullable(),
});
export type BusinessContact = z.infer<typeof businessContactSchema>;

/** One row of `chat_suggestions()`: someone a member follows (or who follows them), or one of their businesses. */
export const chatSuggestionSchema = z.object({
  kind: z.enum(["PERSON", "BUSINESS"]),
  id: z.string(),
  name: z.string(),
  username: z.string().nullable(),
  avatar_url: z.string().nullable(),
});
export type ChatSuggestion = z.infer<typeof chatSuggestionSchema>;
