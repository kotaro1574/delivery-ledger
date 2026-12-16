import { cn } from "@/lib/utils";

export function chipClass(active: boolean) {
  return cn(
    "inline-flex h-9 shrink-0 items-center gap-1 rounded-[4px] border-2 px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--game-gold)]",
    active
      ? "border-[var(--game-gold)] text-[var(--game-gold)]"
      : "border-[var(--game-line)]/60 text-[var(--game-line)] hover:text-[var(--game-gold)]",
  );
}
