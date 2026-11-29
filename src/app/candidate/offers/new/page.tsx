import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DemoFooter } from "@/components/demo-footer";
import { UploadOfferForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload offer · Vettora" };

export default function NewOfferPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Upload an offer letter</CardTitle>
          <CardDescription>Add a PDF of your offer and who it&apos;s from.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* requireRole reads the session, so it streams in behind Suspense. */}
          <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-muted" />}>
            <GuardedForm />
          </Suspense>
        </CardContent>
      </Card>
      <DemoFooter />
    </main>
  );
}

async function GuardedForm() {
  await requireRole("candidate");
  return <UploadOfferForm />;
}
