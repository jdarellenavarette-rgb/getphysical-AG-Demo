import Link from "next/link";
import { UserPlus } from "lucide-react";
import { ActionButton } from "../../../components/ui/action-button";
import { ActionForm } from "../../../components/ui/action-form";
import { Badge } from "../../../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Input, Label, Select } from "../../../components/ui/input";
import type { TeamInvite, TeamMember } from "../../../lib/data/team";
import { Disclosure } from "../../../components/ui/disclosure";
import { addTeamMember, cancelTeamInvite, changeTeamRole, makeOwner, removeTeamMember } from "../../actions/team";

const ROLE_LABELS = { OWNER: "Owner", ADMIN: "Admin", STAFF: "Front desk", COACH: "Coach" } as const;

/** Who can sign in to the suite for this venue, and what each role can do. */
export function TeamCard({
  team,
  invites,
  canManage,
  isOwner,
  currentUserId,
}: {
  team: TeamMember[];
  /** Invitations by email still waiting for the person to create an account. */
  invites: TeamInvite[];
  canManage: boolean;
  /** Only the owner can hand the business to someone else. */
  isOwner: boolean;
  currentUserId: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Team</CardTitle>
        <Badge>
          {team.length} {team.length === 1 ? "person" : "people"}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-5">
        <ul className="grid gap-2">
          {team.map((member) => (
            <li
              key={member.userId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {member.name}
                  {member.userId === currentUserId && <span className="font-normal text-muted-foreground"> (you)</span>}
                </span>
                {member.username && <span className="block text-sm text-muted-foreground">@{member.username}</span>}
              </span>
              <span className="flex flex-wrap items-center justify-end gap-3">
                <Badge tone={member.role === "OWNER" ? "success" : "neutral"}>{ROLE_LABELS[member.role]}</Badge>
                {isOwner && member.role !== "OWNER" && (
                  <ActionButton
                    action={makeOwner.bind(null, member.userId)}
                    pendingLabel="Handing over…"
                    variant="ghost"
                    aria-label={`Make ${member.name} the owner`}
                    confirm={{
                      question: `Hand the business to ${member.name}? You stay on as an admin.`,
                      yes: "Yes, hand over",
                    }}
                  >
                    Make owner
                  </ActionButton>
                )}
                {canManage && member.role !== "OWNER" && member.userId !== currentUserId && (
                  <Disclosure
                    label="Change role"
                    ariaLabel={`Change the role of ${member.name}`}
                    className="order-last"
                  >
                    <ActionForm
                      action={changeTeamRole.bind(null, member.userId)}
                      submitLabel="Save"
                      pendingLabel="Saving…"
                      keepValues
                    >
                      <Label className="min-w-40 flex-1">
                        Role
                        <Select name="role" defaultValue={member.role}>
                          <option value="STAFF">Front desk</option>
                          <option value="COACH">Coach</option>
                          <option value="ADMIN">Admin</option>
                        </Select>
                      </Label>
                    </ActionForm>
                  </Disclosure>
                )}
                {canManage && member.role !== "OWNER" && member.userId !== currentUserId && (
                  <ActionButton
                    action={removeTeamMember.bind(null, member.userId)}
                    pendingLabel="Removing…"
                    variant="ghost"
                    aria-label={`Remove ${member.name} from the team`}
                    confirm={{ question: `Remove ${member.name}?`, yes: "Yes, remove" }}
                  >
                    Remove
                  </ActionButton>
                )}
              </span>
            </li>
          ))}
        </ul>

        {canManage && invites.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold">Invited, not joined yet</h3>
            <ul className="mt-2 grid gap-2">
              {invites.map((invite) => (
                <li
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border px-4 py-3"
                >
                  <span className="min-w-0 truncate">{invite.who}</span>
                  <span className="flex flex-wrap items-center justify-end gap-3">
                    <Badge>{ROLE_LABELS[invite.role]}</Badge>
                    <ActionButton
                      action={cancelTeamInvite.bind(null, invite.id)}
                      pendingLabel="Withdrawing…"
                      variant="ghost"
                      aria-label={`Withdraw the invitation for ${invite.who}`}
                      confirm={{ question: `Withdraw the invitation for ${invite.who}?`, yes: "Yes, withdraw" }}
                    >
                      Withdraw
                    </ActionButton>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              They join automatically when they create a GetPhysical account with that email and confirm it.
            </p>
          </div>
        )}

        {canManage ? (
          <div className="border-t border-border pt-5">
            <ActionForm
              action={addTeamMember}
              submitLabel="Add to team"
              pendingLabel="Adding…"
              icon={<UserPlus size={16} aria-hidden />}
            >
              <Label className="min-w-48 flex-1">
                Email or GetPhysical username
                <Input
                  name="who"
                  placeholder="name@example.com or @username"
                  autoComplete="off"
                  autoCapitalize="none"
                  required
                />
              </Label>
              <Label className="min-w-40">
                Role
                <Select name="role" defaultValue="STAFF">
                  <option value="STAFF">Front desk</option>
                  <option value="COACH">Coach</option>
                  <option value="ADMIN">Admin</option>
                </Select>
              </Label>
            </ActionForm>
            <p className="text-sm text-muted-foreground">
              Front desk and coaches run check-in, members, schedule and the inbox. Admins also see prices, payouts and
              sales, and can manage the team. Everyone you add is sent an invitation and joins once they accept it when
              they sign in here. Someone invited by email who has no account yet joins when they create one.
            </p>
            <p className="text-sm">
              <Link href="/settings/activity" className="font-semibold underline underline-offset-4">
                See what the team has changed
              </Link>
              <span className="text-muted-foreground"> — prices, passes, payments, members and the team itself.</span>
            </p>
          </div>
        ) : (
          <p className="border-t border-border pt-5 text-sm text-muted-foreground">
            Only the owner or an admin can add or remove team members.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
