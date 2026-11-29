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
  const [fileName, setFileName] = useState<string | null>(null);
  // React resets the form (and the file input) after the action returns; mirror that here.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setFileName(null);
  }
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
        {/* The real file input is stretched invisibly over the card, so click and drag-and-drop both work natively. */}
        <div className="vt-dropzone relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/20 bg-white/[0.03] px-4 py-8 text-center">
          <span aria-hidden className="vt-bounce text-3xl">📎</span>
          {fileName ? (
            <p className="mt-3 max-w-full truncate text-sm font-medium text-[#2DD4BF]">
              {fileName}
            </p>
          ) : (
            <p className="mt-3 text-sm font-medium">Drop your PDF here or click to browse</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {fileName ? "Click or drop to choose a different file" : `PDF only, up to ${MAX_PDF_LABEL}`}
          </p>
          <input
            id="file"
            name="file"
            type="file"
            accept="application/pdf"
            required
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              setFileName(file?.name ?? null);
              setClientError(file ? checkFile(file) : null);
            }}
          />
        </div>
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
