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
  unverified: "border-slate-500/40 bg-slate-500/10 text-slate-300",
  consistent: "border-[#14B8A6]/50 bg-[#14B8A6]/15 text-[#2DD4BF]",
  flagged: "border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#FBBF24]",
  issuer_confirmed: "border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#A78BFA]",
  issuer_signed: "border-[#8B5CF6]/60 bg-[#8B5CF6]/25 text-[#C4B5FD]",
};

export const LEVEL_ICONS: Record<string, string> = {
  consistent: "✅",
  flagged: "🚩",
  issuer_confirmed: "🔐",
  issuer_signed: "✍️",
};

/** The trust ladder, lowest to highest. "flagged" sits beside it, not on it. */
export const LADDER = ["unverified", "consistent", "issuer_confirmed", "issuer_signed"] as const;
