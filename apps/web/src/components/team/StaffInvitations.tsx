import { UserPlus } from "lucide-react";
import { ActionButton } from "../ui/action-button";
import type { StaffInvitation } from "../../lib/data/invitations";
import { formatDate } from "../../lib/format";
import { respondToStaffInvite } from "../../app/actions/team";

/** Invitations to join a business's team: accept to start working there, or decline. */
export function StaffInvitations({ invitations }: { invitations: StaffInvitation[] }) {
  if (invitations.length === 0) return null;
  return (
    <section className="rounded-3xl border border-primary bg-card p-6" aria-labelledby="team-invitations">
      <h2 id="team-invitations" className="flex items-center gap-2 font-semibold">
        <UserPlus size={18} aria-hidden />
        {invitations.length === 1 ? "You're invited to a team" : `You're invited to ${invitations.length} teams`}
      </h2>
      <ul className="mt-4 grid gap-3">
        {invitations.map((invite) => (
          <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{invite.businessName}</p>
              <p className="text-sm text-muted-foreground">
                {invite.product} · as {invite.role} · from {invite.invitedBy} on {formatDate(invite.invitedAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <ActionButton
                action={respondToStaffInvite.bind(null, invite.id, false)}
                pendingLabel="Declining…"
                variant="ghost"
                aria-label={`Decline the invitation from ${invite.businessName}`}
              >
                Decline
              </ActionButton>
              <ActionButton
                action={respondToStaffInvite.bind(null, invite.id, true)}
                pendingLabel="Joining…"
                variant="primary"
                aria-label={`Accept the invitation from ${invite.businessName}`}
              >
                Accept
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
