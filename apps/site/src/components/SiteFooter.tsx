import Link from "next/link";
import { LINKS } from "@/lib/site";
import { BrandMark } from "./BrandMark";

const COLUMNS = [
  {
    heading: "For businesses",
    links: [
      { href: "/#businesses", label: "Business Suite" },
      { href: LINKS.signIn, label: "Sign in" },
      { href: "/contact", label: "Talk to us" },
    ],
  },
  {
    heading: "For members",
    links: [
      { href: "/#members", label: "The GetPhysical app" },
      { href: "/contact?role=member", label: "Join the waitlist" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { href: LINKS.terms, label: "Terms of Service" },
      { href: LINKS.privacy, label: "Privacy Notice" },
      { href: LINKS.legal, label: "All documents" },
    ],
  },
] as const;

const LINK_CLASS = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="ink border-t border-border bg-background text-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <BrandMark />
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">
            Software for the places people train, and the app that gets their members through the door.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-foreground uppercase">{column.heading}</h2>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("http") ? (
                    <a href={link.href} className={LINK_CLASS}>
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className={LINK_CLASS}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-muted-foreground sm:px-8">
          © {new Date().getFullYear()} GetPhysical. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
