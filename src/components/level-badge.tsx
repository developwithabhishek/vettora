import { cn } from "@/lib/utils";
import { LEVEL_ICONS, LEVEL_LABELS, LEVEL_STYLES } from "@/lib/offer-upload";

export function LevelBadge({ level }: { level: string | null }) {
  const key = level ?? "unverified";
  const icon = LEVEL_ICONS[key];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        LEVEL_STYLES[key] ?? LEVEL_STYLES.unverified
      )}
    >
      {icon ? <span aria-hidden>{icon}</span> : null}
      {LEVEL_LABELS[key] ?? key}
    </span>
  );
}
