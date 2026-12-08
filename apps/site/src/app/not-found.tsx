import { ButtonLink } from "@/components/Button";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center sm:px-8">
      <p className="text-sm font-semibold tracking-[0.18em] text-accent uppercase">Page not found</p>
      <h1 className="mt-4 text-4xl">That page isn&apos;t here.</h1>
      <p className="mt-4 text-muted-foreground">The address may be mistyped, or the page may have moved.</p>
      <ButtonLink href="/" className="mt-8">
        Back to the home page
      </ButtonLink>
    </section>
  );
}
