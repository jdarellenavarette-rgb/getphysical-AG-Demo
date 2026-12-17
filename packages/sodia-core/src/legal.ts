import { z } from "zod";

/**
 * The version of the platform's legal documents now in force, shared by the app and the Business
 * Suite. The suite publishes the documents under this version; the app asks everyone who has not
 * accepted it to accept it. Change it whenever the meaning of a document changes.
 */
export const LEGAL_VERSION = "draft-0.1";
export const LEGAL_UPDATED = "23 November 2026";

/** One row of `my_legal_acceptances()`: the latest version of a document the person accepted. */
export const legalAcceptanceRowSchema = z.object({
  document: z.enum(["terms", "privacy", "business-terms"]),
  version: z.string(),
  accepted_at: z.string(),
});
export type LegalAcceptanceRow = z.infer<typeof legalAcceptanceRowSchema>;

/** Whether this person has accepted both the Terms of Service and the Privacy Notice at the current version. */
export function hasAcceptedCurrentTerms(rows: readonly LegalAcceptanceRow[], version: string = LEGAL_VERSION): boolean {
  const accepted = (document: LegalAcceptanceRow["document"]) =>
    rows.some((row) => row.document === document && row.version === version);
  return accepted("terms") && accepted("privacy");
}

/** Ticking the box is required: there is no way to use an account without accepting. */
export const acceptTermsSchema = z
  .boolean()
  .refine((accepted) => accepted, "Agree to the Terms of Service and Privacy Notice to continue");
