import { cn } from "@/lib/utils";
import { LEVEL_LABELS, LEVEL_STYLES } from "@/lib/offer-upload";

export function LevelBadge({ level }: { level: string | null }) {
  const key = level ?? "unverified";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        LEVEL_STYLES[key] ?? LEVEL_STYLES.unverified
      )}
    >
      {LEVEL_LABELS[key] ?? key}
    </span>
  );
}
