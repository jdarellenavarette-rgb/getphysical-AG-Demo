"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "../../components/ui/button";

/**
 * Shown when one section of the Business Suite fails to load. The rest of the suite (the menu,
 * other sections) keeps working. `digest` is the reference support can match to server logs.
 */
export default function SectionError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <section role="alert" className="mx-auto max-w-md py-16 text-center">
      <h1 className="mb-2 text-xl font-bold">This page didn&apos;t load</h1>
      <p className="mb-6 text-muted-foreground">
        This is a problem on our side, not something you did. Your data has not changed. Retry, or open another section
        from the menu.
      </p>
      <div className="flex justify-center gap-3">
        <Button onClick={reset}>Retry</Button>
        <Link href="/" className="inline-flex items-center px-3 text-sm font-semibold underline underline-offset-4">
          Go to the overview
        </Link>
      </div>
      {error.digest && <p className="mt-4 text-sm text-muted-foreground">Reference: {error.digest}</p>}
    </section>
  );
}
