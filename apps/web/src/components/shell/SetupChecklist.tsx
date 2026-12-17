import Link from "next/link";
import { Check } from "lucide-react";
import type { SetupProgress } from "../../lib/data/setup";
import { hideSetupGuide, skipSetupStep } from "../../app/actions/setup";
import { cn } from "../../lib/utils";
import { ActionButton } from "../ui/action-button";
import { buttonClasses } from "../ui/button";

/**
 * First-run guide on the home screen. A step that can wait has "Skip for now", and the whole guide
 * can be hidden; it disappears once every step is done or set aside. Settings brings it back.
 */
export function SetupChecklist({
  progress,
  venueName,
  audience = "members",
}: {
  progress: SetupProgress;
  venueName: string;
  /** What this business calls the people it serves. */
  audience?: string;
}) {
  const next = progress.steps.find((step) => !step.done && !step.skipped);
  const percent = Math.round((progress.doneCount / progress.steps.length) * 100);
  return (
    <section
      aria-labelledby="setup-title"
      className="mb-8 overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 bg-foreground px-6 py-6 text-background lg:px-8">
        <div>
          <p className="text-sm font-semibold tracking-wide uppercase opacity-80">Getting started</p>
          <h2 id="setup-title" className="mt-1 text-2xl font-bold tracking-tight">
            Get {venueName} ready for {audience}
          </h2>
        </div>
        <div className="min-w-48">
          <p className="text-sm font-semibold">
            {progress.doneCount} of {progress.steps.length} done
            {progress.skippedCount > 0 && ` · ${progress.skippedCount} skipped`}
          </p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-background/25"
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={0}
            aria-valuemax={progress.steps.length}
            aria-valuenow={progress.doneCount}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
      <ol className="divide-y divide-border">
        {progress.steps.map((step, index) => (
          <li key={step.id} className="flex flex-wrap items-center gap-4 px-6 py-4 lg:px-8">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                step.done
                  ? "bg-success-muted text-success"
                  : step === next
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {step.done ? <Check size={18} /> : index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("font-semibold", step.done && "text-muted-foreground line-through")}>
                {step.title}
                <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
              </p>
              {!step.done && (
                <p className="text-sm text-muted-foreground">
                  {step.skipped ? "Skipped for now. You can still do it whenever you like." : step.description}
                </p>
              )}
            </div>
            {!step.done && (
              <div className="flex flex-wrap items-center gap-2">
                {step.optional && !step.skipped && (
                  <ActionButton
                    action={skipSetupStep.bind(null, step.id)}
                    pendingLabel="Skipping…"
                    variant="ghost"
                    aria-label={`Skip for now: ${step.title}`}
                  >
                    Skip for now
                  </ActionButton>
                )}
                <Link href={step.href} className={buttonClasses(step === next ? "primary" : "secondary", "sm")}>
                  {step.action}
                </Link>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 lg:px-8">
        <p className="text-sm text-muted-foreground">
          Nothing here is final. You can change or add to all of it later, and bring this guide back from Settings.
        </p>
        <ActionButton action={hideSetupGuide} pendingLabel="Hiding…" variant="ghost">
          Hide this guide
        </ActionButton>
      </div>
    </section>
  );
}
