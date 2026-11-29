import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { dashboardPath } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const PILLARS = [
  { icon: "🪪", title: "Every offer has an identity" },
  { icon: "🔍", title: "Every verification has evidence" },
  { icon: "🤝", title: "Every disclosure requires consent" },
];

// Signed-out visitors see the landing page; signed-in users go to their dashboard.
export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0B1020] via-[#0e1530] to-[#0B1020] px-6 py-20">
      <Suspense>
        <RedirectSignedIn />
      </Suspense>

      <div aria-hidden className="vt-blob vt-blob-teal -top-24 -left-24 size-96" />
      <div aria-hidden className="vt-blob vt-blob-violet -right-24 -bottom-24 size-[28rem]" />

      <div className="relative z-10 flex max-w-3xl flex-col items-center text-center">
        <p className="text-5xl font-semibold tracking-tight sm:text-6xl">
          Vett<span className="text-primary">ora</span>
        </p>
        <h1 className="mt-6 bg-gradient-to-r from-[#14B8A6] via-[#8B5CF6] to-[#F59E0B] bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
          Proof behind every offer.
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Verify recruitment offers with evidence, not trust.
        </p>

        <div className="mt-8 flex gap-3">
          <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "vt-lift px-6")}>
            Login
          </Link>
          <Link
            href="/signup"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "vt-lift border-primary/60 px-6 text-primary"
            )}
          >
            Sign up
          </Link>
        </div>

        <ul className="mt-14 grid w-full gap-4 sm:grid-cols-3">
          {PILLARS.map((p, i) => (
            <li
              key={p.title}
              style={{ animationDelay: `${0.2 + i * 0.2}s` }}
              className="vt-fade-up vt-wiggle-parent rounded-xl border border-white/10 bg-white/5 p-5 text-left backdrop-blur-sm"
            >
              <span aria-hidden className="vt-wiggle text-3xl">
                {p.icon}
              </span>
              <p className="mt-3 font-medium">{p.title}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

async function RedirectSignedIn(): Promise<null> {
  const profile = await getCurrentProfile();
  if (profile) redirect(dashboardPath(profile.role));
  return null;
}
