"use client";

import { buttonClass } from "@/components/Button";

/** Shown when a page fails to render. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center sm:px-8">
      <p className="text-sm font-semibold tracking-[0.18em] text-accent uppercase">Something went wrong</p>
      <h1 className="mt-4 text-4xl">This page did not load.</h1>
      <p className="mt-4 text-muted-foreground">The problem is on our side. Trying again usually fixes it.</p>
      {error.digest && <p className="mt-2 text-sm text-muted-foreground">Reference: {error.digest}</p>}
      <button type="button" onClick={reset} className={buttonClass("primary", "mt-8")}>
        Try again
      </button>
    </section>
  );
}
