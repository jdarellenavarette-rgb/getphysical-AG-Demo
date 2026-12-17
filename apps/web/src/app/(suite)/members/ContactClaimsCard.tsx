import { UserCheck } from "lucide-react";
import type { ContactClaimRow } from "sodia-core";
import { ActionButton } from "../../../components/ui/action-button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { formatDateTime } from "../../../lib/format";
import { decideContactClaim } from "../../actions/contacts";

/**
 * People in the app who say one of your records is them. Check the record's details against the
 * person before confirming: confirming joins the record, its bookings and plan to their account.
 */
export function ContactClaimsCard({ claims }: { claims: ContactClaimRow[] }) {
  if (claims.length === 0) return null;
  return (
    <Card className="mb-6 border-warning">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCheck size={18} aria-hidden />
          {claims.length === 1 ? "1 person says a record is them" : `${claims.length} people say a record is them`}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Confirm only if it is the same person: their record, bookings and plan then show under their account.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {claims.map((claim) => (
            <li key={claim.claim_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold">
                  {claim.account_name}
                  {claim.account_username && (
                    <span className="font-normal text-muted-foreground"> @{claim.account_username}</span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  Says they are your record &ldquo;{claim.record_name}&rdquo;
                  {[claim.record_phone, claim.record_email].filter(Boolean).length > 0 &&
                    ` (${[claim.record_phone, claim.record_email].filter(Boolean).join(", ")})`}{" "}
                  · {formatDateTime(claim.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ActionButton
                  action={decideContactClaim.bind(null, claim.claim_id, false)}
                  pendingLabel="Saving…"
                  variant="ghost"
                  aria-label={`${claim.account_name} is not ${claim.record_name}`}
                >
                  Not them
                </ActionButton>
                <ActionButton
                  action={decideContactClaim.bind(null, claim.claim_id, true)}
                  pendingLabel="Linking…"
                  variant="primary"
                  aria-label={`Confirm ${claim.account_name} is ${claim.record_name}`}
                >
                  Confirm
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
