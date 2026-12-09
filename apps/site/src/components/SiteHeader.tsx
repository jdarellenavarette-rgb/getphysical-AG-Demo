import Link from "next/link";
import { LINKS } from "@/lib/site";
import { BrandMark } from "./BrandMark";
import { ButtonLink } from "./Button";
import { MobileMenu } from "./MobileMenu";

const NAV = [
  { href: "/#businesses", label: "For businesses" },
  { href: "/#members", label: "For members" },
  { href: "/#how-it-works", label: "How it works" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-card/90 text-foreground backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Link href="/" aria-label="GetPhysical home" className="shrink-0 rounded-sm">
          <BrandMark className="h-[20px] w-[127px] sm:h-[24px] sm:w-[153px]" />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ButtonLink href={LINKS.signIn} variant="ghost" className="hidden px-4 min-[420px]:inline-flex">
            Sign in
          </ButtonLink>
          <ButtonLink href="/contact" className="px-4 sm:px-5">
            Get in touch
          </ButtonLink>
          <MobileMenu items={[...NAV, { href: LINKS.signIn, label: "Sign in" }]} />
        </div>
      </div>
      <div aria-hidden className="scroll-progress bg-brand absolute inset-x-0 bottom-0 h-0.5 origin-left" />
    </header>
  );
}
