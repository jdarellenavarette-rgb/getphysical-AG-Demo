import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { cleanSource, isRole } from "@/lib/contact";
import { contactFormConfigured } from "@/lib/mail";
import { LINKS } from "@/lib/site";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Get in touch",
  description:
    "Bring your gym, club, coaching business or events onto GetPhysical, or join the waitlist for the GetPhysical app.",
  alternates: { canonical: "/contact" },
};

// The form depends on settings read when the page is requested, not when the site is built.
export const dynamic = "force-dynamic";

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[]; from?: string | string[] }>;
}) {
  const { role, from } = await searchParams;
  const initialRole = isRole(role) ? role : undefined;

  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:py-24">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Get in touch</p>
        <h1 className="mt-4 text-4xl leading-[1.05] sm:text-5xl">Tell us who you are.</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          Whether you run a venue or train at one, leave your details and we will write back. Businesses can also start
          straight away in the Business Suite.
        </p>
        <ul className="mt-8 space-y-5">
          <li className="flex gap-4">
            <Mail className="mt-0.5 size-5 shrink-0 text-accent" />
            <p className="text-sm leading-6 text-muted-foreground">
              <span className="font-semibold text-foreground">We reply by email.</span> Your message goes to the
              GetPhysical team, not to a mailing list.
            </p>
          </li>
          <li className="flex gap-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent" />
            <p className="text-sm leading-6 text-muted-foreground">
              <span className="font-semibold text-foreground">Your details stay with us.</span> We use them only to
              answer you. See the{" "}
              <a href={LINKS.privacy} className="font-medium text-foreground underline underline-offset-4">
                Privacy Notice
              </a>
              .
            </p>
          </li>
        </ul>
      </div>
      <ContactForm initialRole={initialRole} source={cleanSource(from)} enabled={contactFormConfigured()} />
    </section>
  );
}
