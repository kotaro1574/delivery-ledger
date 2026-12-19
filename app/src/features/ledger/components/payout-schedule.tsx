import { platformLabel } from "@server/lib/platforms";
import type { Payout } from "@server/modules/payouts/schedule";
import { GameWindow } from "@/components/game/game-window";
import { yen } from "@/features/motivation/utils/yen";
import { parseDateString } from "@/lib/date";

const weekdayLabels = ["日", "月", "火", "水", "木", "金", "土"];

function monthDay(date: string) {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
}

function payDateLabel(date: string) {
  return `${monthDay(date)}(${weekdayLabels[parseDateString(date).getDay()]})`;
}

function periodLabel(start: string, end: string) {
  const endLabel =
    start.slice(0, 7) === end.slice(0, 7)
      ? String(Number(end.slice(8, 10)))
      : monthDay(end);
  return `${monthDay(start)}〜${endLabel}`;
}

export function PayoutSchedule({
  payouts,
  today,
}: {
  payouts: Payout[];
  today: string;
}) {
  if (payouts.length === 0) {
    return null;
  }

  const hasUber = payouts.some((payout) => payout.platform === "uber");

  return (
    <GameWindow className="px-0 pb-1" title="にゅうきん よてい">
      <ul>
        {payouts.map((payout) => (
          <li
            className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 border-b-2 border-dashed border-[var(--game-line)]/25 px-4 py-3 last:border-b-0"
            key={`${payout.platform}:${payout.start}`}
          >
            <div className="font-mono text-sm font-bold">
              {payout.payDate ? (
                <>
                  <div>{payDateLabel(payout.payDate)}</div>
                  {payout.payDate === today ? (
                    <div className="text-xs text-[var(--game-gold)]">
                      きょう
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="text-xs text-[var(--game-sub)]">
                  しはらい日 みてい
                </div>
              )}
            </div>
            <div>
              <div className="text-base">{platformLabel[payout.platform]}</div>
              <div className="font-mono text-xs text-[var(--game-sub)]">
                {periodLabel(payout.start, payout.end)}
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-lg font-bold text-[var(--game-income)]">
                {yen(payout.amount)}
              </div>
              {payout.closed ? null : (
                <div className="text-xs text-[var(--game-sub)]">
                  しゅうけい中
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {hasUber ? (
        <p className="px-4 pt-2 pb-2 text-xs text-[var(--game-sub)]">
          ※ Uber は銀行によって金曜までずれることがあるよ
        </p>
      ) : null}
    </GameWindow>
  );
}
