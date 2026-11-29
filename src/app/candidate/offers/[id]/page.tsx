import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { LADDER, LEVEL_LABELS } from "@/lib/offer-upload";
import { cn } from "@/lib/utils";
import { LevelBadge } from "@/components/level-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Offer · Vettora" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CHECK_LABELS: Record<string, string> = {
  exact_duplicate: "Exact duplicate document",
  ctc_sum: "Fixed + variable equals CTC",
};

type OfferRow = {
  id: string;
  offer_code: string | null;
  role_title: string | null;
  ctc: number | null;
  fixed: number | null;
  variable: number | null;
  status: string | null;
  verification_level: string | null;
  doc_sha256: string | null;
  extracted: { company?: unknown } | null;
  created_at: string;
};

type CheckRow = {
  id: string;
  check_type: string | null;
  result: string | null;
  detail: Record<string, unknown> | null;
};

export default function OfferPage({ params }: PageProps<"/candidate/offers/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href="/candidate/offers" className="text-sm text-muted-foreground hover:underline">
        ← My offers
      </Link>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-lg bg-muted" />}>
        {params.then(({ id }) => (
          <OfferDetails id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function OfferDetails({ id }: { id: string }) {
  const profile = await requireRole("candidate");
  if (!UUID_RE.test(id)) notFound();

  // User client: RLS + the explicit filter guarantee the candidate owns this offer.
  const supabase = await createClient();
  const { data: offer } = await supabase
    .from("offers")
    .select(
      "id, offer_code, role_title, ctc, fixed, variable, status, verification_level, doc_sha256, extracted, created_at"
    )
    .eq("id", id)
    .eq("candidate_id", profile.id)
    .maybeSingle()
    .overrideTypes<OfferRow, { merge: false }>();
  if (!offer) notFound();

  // verification_checks has no RLS read policy; ownership was confirmed above.
  const { data: checks } = await createAdminClient()
    .from("verification_checks")
    .select("id, check_type, result, detail")
    .eq("offer_id", offer.id)
    .order("created_at")
    .overrideTypes<CheckRow[], { merge: false }>();

  const company = typeof offer.extracted?.company === "string" ? offer.extracted.company : "—";
  const level = offer.verification_level ?? "unverified";
  const rung = LADDER.indexOf(level as (typeof LADDER)[number]);

  return (
    <div className="mt-4 grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{company}</h1>
          <p className="text-muted-foreground">{offer.role_title ?? "—"}</p>
        </div>
        <LevelBadge level={level} />
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
            <Detail label="Offer code" value={offer.offer_code} mono />
            <Detail label="Status" value={offer.status} />
            <Detail label="CTC" value={fmt(offer.ctc)} />
            <Detail label="Fixed" value={fmt(offer.fixed)} />
            <Detail label="Variable" value={fmt(offer.variable)} />
            <Detail label="Uploaded" value={new Date(offer.created_at).toLocaleDateString()} />
            <Detail label="SHA-256" value={offer.doc_sha256} mono />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verification level</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <ol className="grid gap-2 sm:grid-cols-4">
            {LADDER.map((step, i) => {
              const reached = rung >= i;
              return (
                <li
                  key={step}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                    reached
                      ? "border-primary/40 bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs",
                      reached && "border-primary bg-primary text-primary-foreground"
                    )}
                  >
                    {reached ? <Check className="size-3" /> : i + 1}
                  </span>
                  {LEVEL_LABELS[step]}
                </li>
              );
            })}
          </ol>
          {level === "flagged" ? (
            <p className="text-sm text-destructive">
              One or more indicators need review, so this offer is flagged.
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Consistent means no inconsistencies found, not authenticated.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Indicators for review</CardTitle>
        </CardHeader>
        <CardContent>
          {checks?.length ? (
            <ul className="grid gap-2">
              {checks.map((c) => (
                <li
                  key={c.id}
                  className="flex items-start justify-between gap-4 rounded-lg border px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {CHECK_LABELS[c.check_type ?? ""] ?? c.check_type}
                    </p>
                    <p className="text-muted-foreground">{describe(c)}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-xs font-medium",
                      c.result === "fail"
                        ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : c.result === "pass"
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {c.result === "fail" ? "Review" : c.result === "pass" ? "OK" : "Note"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No checks have run yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("break-all", mono && "font-mono")}>{value ?? "—"}</dd>
    </>
  );
}

function fmt(n: number | null) {
  return n == null ? null : Number(n).toLocaleString();
}

function describe(c: CheckRow) {
  const d = c.detail ?? {};
  if (c.check_type === "exact_duplicate") {
    const n = Number(d.other_offers_with_same_hash ?? 0);
    return n
      ? `The same file was uploaded on ${n} other offer${n === 1 ? "" : "s"}.`
      : "No other offer uses this exact file.";
  }
  if (c.check_type === "ctc_sum") {
    return `Fixed ${fmt(Number(d.fixed))} + variable ${fmt(Number(d.variable))} = ${fmt(
      Number(d.fixed_plus_variable)
    )}; CTC ${fmt(Number(d.ctc))}.`;
  }
  return "";
}
