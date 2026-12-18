import { notFound } from "next/navigation";
import { Building2 } from "lucide-react";
import { z } from "zod";
import { Badge } from "../../../../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../components/ui/card";
import { ActionButton } from "../../../../components/ui/action-button";
import { ActionForm } from "../../../../components/ui/action-form";
import { Input, Label, Select } from "../../../../components/ui/input";
import { EmptyState, PageHeader } from "../../../../components/ui/states";
import { Table, Td, Th } from "../../../../components/ui/table";
import { requireSuiteSession } from "../../../../lib/active-facility";
import { isPlatformAdmin } from "../../../../lib/data/support";
import { createServerSupabase } from "../../../../lib/supabase/server";
import { setBusinessPlan, setCoachPlan } from "../../../actions/admin-plans";

export const metadata = { title: "Plans" };

const querySchema = z.object({ q: z.string().trim().max(80).optional().catch(undefined) });

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireSuiteSession();
  // Anyone else gets a plain "not found": the page does not admit it exists.
  if (!(await isPlatformAdmin())) notFound();
  const { q } = querySchema.parse(await searchParams);
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("admin_list_businesses", { p_query: q ?? "" });
  if (error) throw new Error("Could not load businesses.", { cause: error });
  const businesses = data ?? [];

  return (
    <>
      <PageHeader
        title="Plans"
        description="During the beta, lift the free-plan limits by hand: community clubs stop at 19 active players and coaches at 3 active clients on the free plan. PRO has no limit."
      />

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Businesses</CardTitle>
          <form className="flex gap-2" action="/admin/plans">
            <Input name="q" defaultValue={q ?? ""} placeholder="Name or business id" aria-label="Find a business" />
          </form>
        </CardHeader>
        {businesses.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No businesses found"
            description="Try another name, or clear the search."
          />
        ) : (
          <div className="pt-3">
            <Table>
              <thead>
                <tr>
                  <Th>Business</Th>
                  <Th>Active members</Th>
                  <Th>Plan</Th>
                  <Th>
                    <span className="sr-only">Change plan</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((business) => (
                  <tr key={business.facility_id}>
                    <Td>
                      <p className="font-semibold">{business.name}</p>
                      <p className="text-muted-foreground">
                        {business.owner_name} ·{" "}
                        {business.registry_type === "COMMUNITY" ? "Community club" : "Commercial"}
                      </p>
                    </Td>
                    <Td>{business.active_members}</Td>
                    <Td>
                      <Badge tone={business.plan === "PRO" ? "success" : "neutral"}>
                        {business.plan === "PRO" ? "PRO" : "Free"}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <ActionButton
                        action={setBusinessPlan.bind(
                          null,
                          business.facility_id,
                          business.plan === "PRO" ? "FREE" : "PRO",
                        )}
                        pendingLabel="Saving…"
                        aria-label={`${business.plan === "PRO" ? "Move to the free plan" : "Move to PRO"}: ${business.name}`}
                        confirm={
                          business.plan === "PRO"
                            ? { question: "Back to the free plan? New members stop at 19.", yes: "Yes, move it" }
                            : undefined
                        }
                      >
                        {business.plan === "PRO" ? "Move to free" : "Move to PRO"}
                      </ActionButton>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>A coach&apos;s own plan</CardTitle>
        </CardHeader>
        <CardContent>
          <ActionForm action={setCoachPlan} submitLabel="Set plan" pendingLabel="Saving…">
            <Label className="min-w-48 flex-1">
              Coach&apos;s username
              <Input name="username" required minLength={3} maxLength={25} placeholder="coach_kai" />
            </Label>
            <Label className="min-w-32">
              Plan
              <Select name="plan" defaultValue="PRO">
                <option value="PRO">PRO (no client limit)</option>
                <option value="FREE">Free (3 active clients)</option>
              </Select>
            </Label>
          </ActionForm>
        </CardContent>
      </Card>
    </>
  );
}
