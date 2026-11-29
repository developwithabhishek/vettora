import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LevelBadge } from "@/components/level-badge";
import { DemoFooter } from "@/components/demo-footer";

export const metadata: Metadata = { title: "My offers · Vettora" };

export default function OffersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">My offers</h1>
        <Link href="/candidate/offers/new" className={buttonVariants()}>
          Upload offer
        </Link>
      </div>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-lg bg-muted" />}>
        <OffersTable />
      </Suspense>
      <DemoFooter />
    </main>
  );
}

type OfferRow = {
  id: string;
  role_title: string | null;
  status: string | null;
  verification_level: string | null;
  doc_sha256: string | null;
  extracted: { company?: unknown } | null;
};

async function OffersTable() {
  const profile = await requireRole("candidate");
  const supabase = await createClient();

  // RLS already limits reads to the candidate's own offers; the filter makes it explicit.
  const { data, error } = await supabase
    .from("offers")
    .select("id, role_title, status, verification_level, doc_sha256, extracted")
    .eq("candidate_id", profile.id)
    .order("created_at", { ascending: false })
    .overrideTypes<OfferRow[], { merge: false }>();

  if (error) {
    return <p className="mt-6 text-sm text-destructive">Could not load your offers.</p>;
  }
  if (!data.length) {
    return (
      <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-14 text-center">
        <span aria-hidden className="vt-float text-5xl">📄</span>
        <p className="mt-4 text-muted-foreground">
          No offers yet. Your inbox is suspiciously quiet. 👀
        </p>
        <Link href="/candidate/offers/new" className={cn(buttonVariants({ size: "lg" }), "vt-lift mt-6 px-5")}>
          Upload your first offer
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Company</th>
            <th className="px-4 py-2 font-medium">Role</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">Level</th>
            <th className="px-4 py-2 font-medium">Hash</th>
          </tr>
        </thead>
        <tbody>
          {data.map((offer) => (
            <tr key={offer.id} className="vt-row-glow border-t">
              <td className="px-4 py-2">
                <Link
                  href={`/candidate/offers/${offer.id}`}
                  className="font-medium hover:underline"
                >
                  {typeof offer.extracted?.company === "string"
                    ? offer.extracted.company
                    : "—"}
                </Link>
              </td>
              <td className="px-4 py-2">{offer.role_title ?? "—"}</td>
              <td className="px-4 py-2">{offer.status ?? "—"}</td>
              <td className="px-4 py-2"><LevelBadge level={offer.verification_level} /></td>
              <td className="px-4 py-2 font-mono">{offer.doc_sha256?.slice(0, 8) ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
