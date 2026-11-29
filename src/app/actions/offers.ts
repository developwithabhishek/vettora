"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_PDF_BYTES, MAX_PDF_LABEL } from "@/lib/offer-upload";

type OfferFields = {
  company: string;
  role_title: string;
  ctc: string;
  fixed: string;
  variable: string;
};

export type UploadOfferState = { error?: string; fields?: OfferFields } | undefined;

const BUCKET = "offer-docs";
// 32 symbols, so `byte & 31` picks one without modulo bias. No 0/O/1/I.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const amount = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .transform(Number)
    .refine((n) => Number.isFinite(n) && n >= 0, `${label[0].toUpperCase()}${label.slice(1)} must be a non-negative number.`)
    .refine((n) => n <= 1e12, `${label[0].toUpperCase()}${label.slice(1)} is too large.`);

const fieldsSchema = z.object({
  company: z.string().trim().min(1, "Enter the company name.").max(200, "Company name is too long."),
  role_title: z.string().trim().min(1, "Enter the role title.").max(200, "Role title is too long."),
  ctc: amount("CTC"),
  fixed: amount("fixed pay"),
  variable: amount("variable pay"),
});

function newOfferCode() {
  let code = "VTR-";
  for (const b of randomBytes(10)) code += CODE_ALPHABET[b & 31];
  return code;
}

/** Checks the "%PDF" magic bytes. */
function isPdf(bytes: Uint8Array) {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

export async function uploadOffer(
  _prev: UploadOfferState,
  formData: FormData
): Promise<UploadOfferState> {
  const fields: OfferFields = {
    company: String(formData.get("company") ?? ""),
    role_title: String(formData.get("role_title") ?? ""),
    ctc: String(formData.get("ctc") ?? ""),
    fixed: String(formData.get("fixed") ?? ""),
    variable: String(formData.get("variable") ?? ""),
  };

  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "candidate") return { error: "Only candidates can upload offers.", fields };

  const parsed = fieldsSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const { company, role_title, ctc, fixed, variable } = parsed.data;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF file.", fields };
  const tooBig = { error: `The PDF must be ${MAX_PDF_LABEL} or smaller.`, fields };
  if (file.size > MAX_PDF_BYTES) return tooBig;

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > MAX_PDF_BYTES) return tooBig;
  if (!isPdf(bytes)) return { error: "That file is not a valid PDF.", fields };

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const docPath = `${profile.id}/${randomUUID()}.pdf`;
  const admin = createAdminClient();

  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(docPath, bytes, { contentType: "application/pdf", upsert: false });
  if (uploadError) {
    console.error("uploadOffer: storage upload failed", uploadError);
    return { error: "Could not store the file. Please try again.", fields };
  }

  let offerId: string | null = null;
  // Retry only on an offer_code unique-violation (vanishingly unlikely).
  for (let attempt = 0; attempt < 3 && !offerId; attempt++) {
    const { data, error } = await admin
      .from("offers")
      .insert({
        offer_code: newOfferCode(),
        candidate_id: profile.id,
        source: "uploaded",
        status: "offered",
        verification_level: "unverified",
        role_title,
        ctc,
        fixed,
        variable,
        doc_path: docPath,
        doc_sha256: sha256,
        // offers has no company column; keep the candidate-entered name here.
        extracted: { company },
      })
      .select("id")
      .single();
    if (data) {
      offerId = data.id;
    } else if (error?.code !== "23505") {
      console.error("uploadOffer: offers insert failed", error);
      break;
    }
  }

  if (!offerId) {
    await admin.storage.from(BUCKET).remove([docPath]);
    return { error: "Could not save the offer. Please try again.", fields };
  }

  const { error: eventError } = await admin
    .from("offer_events")
    .insert({ offer_id: offerId, from_status: null, to_status: "offered" });
  if (eventError) {
    console.error("uploadOffer: offer_events insert failed", eventError);
    await admin.from("offers").delete().eq("id", offerId);
    await admin.storage.from(BUCKET).remove([docPath]);
    return { error: "Could not save the offer. Please try again.", fields };
  }

  await runChecks(admin, offerId, { sha256, ctc, fixed, variable });

  redirect("/candidate/offers");
}

/**
 * Consistency checks. Failures are indicators for review, not proof of fraud.
 * The offer is already saved, so errors here are logged and leave it "unverified".
 */
async function runChecks(
  admin: ReturnType<typeof createAdminClient>,
  offerId: string,
  o: { sha256: string; ctc: number; fixed: number; variable: number }
) {
  const { count, error: dupError } = await admin
    .from("offers")
    .select("id", { count: "exact", head: true })
    .eq("doc_sha256", o.sha256)
    .neq("id", offerId);
  if (dupError) {
    console.error("uploadOffer: duplicate check failed", dupError);
    return;
  }

  const sum = o.fixed + o.variable;
  // Compare to the cent to avoid float noise.
  const sumMatches = Math.round(sum * 100) === Math.round(o.ctc * 100);

  const checks = [
    {
      offer_id: offerId,
      check_type: "exact_duplicate",
      result: count ? "fail" : "pass",
      // Only a count: never reveal other users' offer ids.
      detail: { other_offers_with_same_hash: count ?? 0 },
    },
    {
      offer_id: offerId,
      check_type: "ctc_sum",
      result: sumMatches ? "pass" : "fail",
      detail: { ctc: o.ctc, fixed: o.fixed, variable: o.variable, fixed_plus_variable: sum },
    },
  ];

  const { error: insertError } = await admin.from("verification_checks").insert(checks);
  if (insertError) {
    console.error("uploadOffer: verification_checks insert failed", insertError);
    return;
  }

  const level = checks.some((c) => c.result === "fail") ? "flagged" : "consistent";
  const { error: levelError } = await admin
    .from("offers")
    .update({ verification_level: level })
    .eq("id", offerId);
  if (levelError) console.error("uploadOffer: level update failed", levelError);
}
