import { platformLabel } from "@server/lib/platforms";
import type { PlatformSummary } from "@server/modules/summary/platforms";
import { GameWindow } from "@/components/game/game-window";
import { yen } from "@/features/motivation/utils/yen";

export function PlatformComparison({
  platforms,
}: {
  platforms: PlatformSummary[];
}) {
  if (platforms.every((item) => item.revenue === 0)) {
    return null;
  }

  const maxRevenue = Math.max(1, ...platforms.map((item) => item.revenue));

  return (
    <GameWindow className="px-0 pb-1" title="サービスべつ">
      <ul>
        {platforms.map((item) => {
          const label = platformLabel[item.platform];

          return (
            <li
              aria-label={label}
              className="space-y-2 border-b-2 border-dashed border-[var(--game-line)]/25 px-4 py-3 last:border-b-0"
              key={item.platform}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-base">{label}</span>
                {item.revenue > 0 ? (
                  <span className="font-mono text-2xl font-bold text-[var(--game-income)]">
                    {yen(item.revenue)}
                  </span>
                ) : (
                  <span className="text-sm text-[var(--game-sub)]">
                    きろく なし
                  </span>
                )}
              </div>
              {item.revenue > 0 ? (
                <>
                  <div className="relative h-2.5 overflow-hidden border border-[var(--game-line)]/60 bg-[var(--game-panel)]">
                    <span
                      className="absolute inset-y-0 left-0 bg-[var(--game-income)]"
                      style={{
                        width: `${(item.revenue / maxRevenue) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs text-[var(--game-sub)] sm:grid-cols-4">
                    <span>じきゅう {yen(item.hourlyRate)}</span>
                    <span>1けん {yen(item.perDelivery)}</span>
                    <span>{item.deliveries}件</span>
                    <span>{item.days}日</span>
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </GameWindow>
  );
}
