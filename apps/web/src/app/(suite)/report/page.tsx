import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { PROBLEM_TOPICS } from "sodia-core";
import { Card, CardContent } from "../../../components/ui/card";
import { ActionForm } from "../../../components/ui/action-form";
import { Label, Select } from "../../../components/ui/input";
import { PageHeader } from "../../../components/ui/states";
import { requireSuiteSession } from "../../../lib/active-facility";
import { submitProblemReport } from "../../actions/support";

export const metadata = { title: "Report a problem" };

/** Tell the GetPhysical team about a problem, an idea or a question. Open to every role. */
export default async function ReportPage() {
  const { active } = await requireSuiteSession();
  return (
    <>
      <PageHeader
        title="Report a problem"
        description={`Something not working, or an idea? Tell the GetPhysical team. It is sent on behalf of ${active.name}.`}
      />
      <Card className="max-w-2xl">
        <CardContent className="p-5">
          <ActionForm
            action={submitProblemReport}
            submitLabel="Send to GetPhysical"
            pendingLabel="Sending…"
            icon={<LifeBuoy size={16} aria-hidden />}
          >
            <input type="hidden" name="page" value="/report" />
            <Label className="w-full">
              What is it about?
              <Select name="topic" required defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {PROBLEM_TOPICS.map((topic) => (
                  <option key={topic.value} value={topic.value}>
                    {topic.label}
                  </option>
                ))}
              </Select>
            </Label>
            <Label className="w-full">
              What happened?
              <textarea
                name="message"
                required
                minLength={5}
                maxLength={2000}
                rows={6}
                placeholder="What you were doing, what you expected, and what happened instead."
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground"
              />
            </Label>
            <label className="flex w-full items-center gap-2 text-sm">
              <input type="checkbox" name="mayContact" defaultChecked className="size-4" />
              You may email me about this
            </label>
          </ActionForm>
          <p className="mt-2 text-sm text-muted-foreground">
            Please don't include passwords or card numbers. For how we handle what you send, see the{" "}
            <Link href="/legal/privacy" className="underline underline-offset-4">
              Privacy Notice
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </>
  );
}
