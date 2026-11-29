"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { uploadOffer } from "@/app/actions/offers";
import { MAX_PDF_BYTES, MAX_PDF_LABEL } from "@/lib/offer-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormAlert } from "@/components/form-alert";

function checkFile(file: File | undefined): string | null {
  if (!file) return "Choose a PDF file.";
  if (file.type && file.type !== "application/pdf") return "The file must be a PDF.";
  if (file.size > MAX_PDF_BYTES) return `The PDF must be ${MAX_PDF_LABEL} or smaller.`;
  return null;
}

export function UploadOfferForm() {
  const [state, action, pending] = useActionState(uploadOffer, undefined);
  const [clientError, setClientError] = useState<string | null>(null);
  const error = clientError ?? state?.error;

  return (
    <form
      action={action}
      onSubmit={(e) => {
        const input = e.currentTarget.elements.namedItem("file") as HTMLInputElement | null;
        const message = checkFile(input?.files?.[0]);
        setClientError(message);
        if (message) e.preventDefault();
      }}
      className="grid gap-4"
    >
      {error ? <FormAlert kind="error">{error}</FormAlert> : null}

      <div className="grid gap-2">
        <Label htmlFor="file">Offer letter (PDF, max {MAX_PDF_LABEL})</Label>
        <Input
          id="file"
          name="file"
          type="file"
          accept="application/pdf"
          required
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            setClientError(file ? checkFile(file) : null);
          }}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="company">Company name</Label>
        <Input
          id="company"
          name="company"
          required
          maxLength={200}
          defaultValue={state?.fields?.company}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="role_title">Role title</Label>
        <Input
          id="role_title"
          name="role_title"
          required
          maxLength={200}
          defaultValue={state?.fields?.role_title}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["ctc", "CTC"],
            ["fixed", "Fixed"],
            ["variable", "Variable"],
          ] as const
        ).map(([name, label]) => (
          <div key={name} className="grid gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              required
              defaultValue={state?.fields?.[name]}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload offer"}
        </Button>
        <Link href="/candidate/offers" className="text-sm text-muted-foreground hover:underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
