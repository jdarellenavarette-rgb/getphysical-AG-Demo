import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ClipboardList, Dumbbell, Trophy } from "lucide-react";
import { BrandMark } from "../../components/shell/BrandMark";
import { Notice } from "../../components/ui/states";
import { createServerSupabase } from "../../lib/supabase/server";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

const WORKSPACES = [
  { icon: Dumbbell, title: "GymDash", text: "Members, check-in at the door, plans and sales." },
  { icon: CalendarDays, title: "Clubdash", text: "Courts, bookings, players and open play." },
  { icon: ClipboardList, title: "CoachDash", text: "Your clients and who needs a check-in today." },
  { icon: Trophy, title: "Organizer Pro", text: "Events, sign-ups and arrivals on the day." },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/");
  const params = await searchParams;

  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel, from a laptop up. Sizes are in rem and the headline is fluid, so the panel
          keeps its proportions from a 1024px laptop to a 4K monitor without a ladder of breakpoints. */}
      <section className="relative hidden overflow-hidden bg-zinc-950 text-white lg:block">
        <div aria-hidden className="absolute -top-40 -right-40 size-[34rem] rounded-full bg-rose-600/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-rose-500/15 blur-3xl" />
        <div className="relative mx-auto flex h-full w-full max-w-[44rem] flex-col justify-between gap-10 px-10 py-10 xl:px-14 xl:py-12">
          <BrandMark size="xl" className="[&_.text-muted-foreground]:text-zinc-300" tagline />
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-rose-300 uppercase xl:text-[0.8125rem]">
              For gyms, clubs, coaches and organizers
            </p>
            <h2 className="font-display mt-4 text-[clamp(2.25rem,1rem+2.9vw,3.75rem)] leading-[1.04] text-balance">
              Run your fitness business from one place.
            </h2>
            <ul className="mt-9 grid gap-x-8 gap-y-6 xl:mt-10 xl:grid-cols-2">
              {WORKSPACES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <Icon size={20} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[0.9375rem] font-semibold">{title}</span>
                    <span className="mt-0.5 block text-sm text-pretty text-zinc-300">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[0.8125rem] text-zinc-400">
            Connected to the Sodia app your members, players and clients already use.
          </p>
        </div>
      </section>

      <section className="flex flex-col items-center justify-center px-5 py-10 sm:px-8" aria-labelledby="login-title">
        <div className="w-full max-w-[23rem]">
          <BrandMark size="lg" className="mb-10 lg:hidden" tagline />
          <h1 id="login-title" className="text-[1.75rem] leading-tight">
            Sign in
          </h1>
          <p className="mt-1.5 mb-6 text-[0.9375rem] text-muted-foreground">
            Use the same account you use in the Sodia app.
          </p>
          {params.error === "link_expired" && (
            <div className="mb-5">
              <Notice tone="danger" role="alert">
                That sign-in link has expired. Request a new one below.
              </Notice>
            </div>
          )}
          {params.error === "oauth_failed" && (
            <div className="mb-5">
              <Notice tone="danger" role="alert">
                Sign-in with Google didn&apos;t complete. Please try again.
              </Notice>
            </div>
          )}
          <LoginForm next={params.next ?? "/"} />
          <p className="mt-6 text-[0.8125rem] leading-relaxed text-pretty text-muted-foreground">
            By continuing you agree to the{" "}
            <Link href="/legal/terms" className="font-medium text-foreground underline underline-offset-4">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/legal/privacy" className="font-medium text-foreground underline underline-offset-4">
              Privacy Notice
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
