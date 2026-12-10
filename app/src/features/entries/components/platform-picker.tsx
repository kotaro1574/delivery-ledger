import { type Platform, platformLabel, platforms } from "@server/lib/platforms";
import { cn } from "@/lib/utils";

export function PlatformPicker({
  value,
  onChange,
  className,
}: {
  value: Platform;
  onChange: (platform: Platform) => void;
  className?: string;
}) {
  return (
    <fieldset
      aria-label="サービス"
      className={cn("m-0 grid grid-cols-2 gap-2 border-0 p-0", className)}
    >
      {platforms.map((platform) => (
        <button
          aria-pressed={value === platform}
          className={cn(
            "h-10 rounded-[4px] border-2 border-[var(--game-line)] text-sm transition hover:text-[var(--game-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--game-gold)]",
            value === platform &&
              "border-[var(--game-gold)] text-[var(--game-gold)]",
          )}
          key={platform}
          onClick={() => onChange(platform)}
          type="button"
        >
          {platformLabel[platform]}
        </button>
      ))}
    </fieldset>
  );
}
