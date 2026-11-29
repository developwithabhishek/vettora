// Shared by the upload form (client), the upload action (server) and offer pages.
export const MAX_PDF_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_LABEL = "5 MB";

export const LEVEL_LABELS: Record<string, string> = {
  unverified: "Unverified",
  consistent: "Consistent",
  flagged: "Flagged",
  issuer_confirmed: "Issuer-Confirmed",
  issuer_signed: "Issuer-Signed",
};

export const LEVEL_STYLES: Record<string, string> = {
  unverified: "border-border bg-muted text-muted-foreground",
  consistent: "border-primary/40 bg-primary/10 text-primary",
  flagged: "border-destructive/40 bg-destructive/10 text-destructive",
  issuer_confirmed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  issuer_signed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

/** The trust ladder, lowest to highest. "flagged" sits beside it, not on it. */
export const LADDER = ["unverified", "consistent", "issuer_confirmed", "issuer_signed"] as const;
