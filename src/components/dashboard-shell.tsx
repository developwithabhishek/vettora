import Link from "next/link";
import { Suspense } from "react";
import { FileText, LayoutDashboard, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { requireRole } from "@/lib/auth";
import { ROLE_LABELS, dashboardPath, type Role } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DemoFooter } from "@/components/demo-footer";

export function DashboardShell({ role }: { role: Role }) {
  return (
    <div className="flex min-h-screen flex-1">
      <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="px-6 py-5 text-lg font-semibold tracking-tight">
          Vett<span className="text-primary">ora</span>
        </div>

        <nav className="flex-1 px-3">
          <Link
            href={dashboardPath(role)}
            aria-current="page"
            className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2 text-sm font-medium text-sidebar-accent-foreground"
          >
            <LayoutDashboard className="size-4" />
            Dashboard
          </Link>
          {role === "candidate" ? (
            <Link
              href="/candidate/offers"
              className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <FileText className="size-4" />
              Offers
            </Link>
          ) : null}
        </nav>

        <form action={logout} className="border-t border-sidebar-border p-3">
          <Button type="submit" variant="ghost" className="w-full justify-start gap-2">
            <LogOut className="size-4" />
            Log out
          </Button>
        </form>
      </aside>

      <main className="flex-1 px-8 py-8">
        {/* Reads the session, so it streams in behind a Suspense boundary. */}
        <Suspense fallback={<HeadingSkeleton />}>
          <DashboardHeading role={role} />
        </Suspense>

        {role === "candidate" ? (
          <>
            <p className="mt-3 text-muted-foreground">
              Welcome back. Let&apos;s put some proof behind that offer. 🔍
            </p>
            <div className="mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
              <Link
                href="/candidate/offers/new"
                className="vt-tilt block rounded-xl border border-primary/30 bg-gradient-to-br from-[#14B8A6]/25 via-[#14B8A6]/10 to-[#8B5CF6]/15 p-6"
              >
                <span aria-hidden className="text-3xl">📤</span>
                <p className="mt-3 text-lg font-semibold">Upload an offer</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add a PDF and we&apos;ll run the checks.
                </p>
              </Link>
              <Link
                href="/candidate/offers"
                className="vt-tilt block rounded-xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/25 via-[#8B5CF6]/10 to-[#F59E0B]/15 p-6"
              >
                <span aria-hidden className="text-3xl">📂</span>
                <p className="mt-3 text-lg font-semibold">My offers</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  See verification levels and indicators.
                </p>
              </Link>
            </div>
          </>
        ) : (
          <Card className="mt-8 max-w-2xl">
            <CardHeader>
              <CardTitle>Getting started</CardTitle>
              <CardDescription>
                Your {ROLE_LABELS[role]} dashboard is ready. Content will appear here.
              </CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        )}
        <DemoFooter />
      </main>
    </div>
  );
}

async function DashboardHeading({ role }: { role: Role }) {
  // Redirects to /login or to the user's own dashboard if this isn't their section.
  const profile = await requireRole(role);

  return (
    <header>
      <p className="text-sm font-medium uppercase tracking-wider text-primary">
        {ROLE_LABELS[role]} dashboard
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">
        {profile.fullName || "Welcome"}
      </h1>
    </header>
  );
}

function HeadingSkeleton() {
  return (
    <header aria-hidden className="animate-pulse">
      <div className="h-4 w-36 rounded bg-muted" />
      <div className="mt-2 h-8 w-64 rounded bg-muted" />
    </header>
  );
}
