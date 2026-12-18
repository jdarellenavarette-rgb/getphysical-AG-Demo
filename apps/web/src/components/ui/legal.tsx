import Link from "next/link";
import { LEGAL_UPDATED, LEGAL_VERSION } from "../../lib/legal/documents";
import { Notice } from "./states";

/** Shown on every legal page during the beta: these versions are in force for the beta test. */
export function BetaNotice() {
  return (
    <Notice tone="success" role="note">
      Beta version ({LEGAL_VERSION}, in force from {LEGAL_UPDATED}). GetPhysical is in a public beta: these documents
      apply now and will be updated for the full launch, with notice in the app before any change takes effect.
    </Notice>
  );
}

/** Small-print links to the documents people are agreeing to. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <p className={className ?? "text-sm text-muted-foreground"}>
      <Link href="/legal/terms" className="font-medium underline underline-offset-4">
        Terms
      </Link>
      {" · "}
      <Link href="/legal/privacy" className="font-medium underline underline-offset-4">
        Privacy
      </Link>
      {" · "}
      <Link href="/legal" className="font-medium underline underline-offset-4">
        All policies
      </Link>
    </p>
  );
}
