import type { WeatherKind } from "@server/modules/weather/analysis";
import type { WeatherModel } from "@server/modules/weather/model";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudRain,
  type LucideIcon,
  Snowflake,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { GameWindow } from "@/components/game/game-window";
import { yen } from "@/features/motivation/utils/yen";
import { LocationPicker } from "@/features/weather/components/location-picker";
import { cn } from "@/lib/utils";

const YEAR_LINK =
  "grid size-9 place-items-center rounded-[4px] border-2 border-[var(--game-line)] transition hover:text-[var(--game-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--game-gold)]";

const FEW_DAYS = 3;

const kindInfo: Record<
  WeatherKind,
  { label: string; icon: LucideIcon; color: string }
> = {
  sunny: { label: "はれ", icon: Sun, color: "text-[var(--game-gold)]" },
  cloudy: { label: "くもり", icon: Cloud, color: "text-[var(--game-sub)]" },
  rain: { label: "あめ", icon: CloudRain, color: "text-sky-300" },
  snow: { label: "ゆき", icon: Snowflake, color: "text-white" },
};

function GroupRow({
  group,
  best,
  maxRate,
}: {
  group: WeatherModel.Group;
  best: boolean;
  maxRate: number;
}) {
  const { label, icon: Icon, color } = kindInfo[group.kind];

  return (
    <li
      aria-label={label}
      className="space-y-2 border-b-2 border-dashed border-[var(--game-line)]/25 px-4 py-3 last:border-b-0"
    >
      <div className="flex items-center gap-2">
        <Icon className={cn("size-5", color)} />
        <span className="text-base">{label}</span>
        <span className="font-mono text-xs text-[var(--game-sub)]">
          {group.days}日
        </span>
        {best ? (
          <span className="ml-auto rounded-[4px] border-2 border-[var(--game-gold)] px-1.5 text-xs text-[var(--game-gold)]">
            いちばん
          </span>
        ) : null}
      </div>
      {group.days > 0 ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs tracking-widest text-[var(--game-sub)]">
              じきゅう
            </span>
            <span className="font-mono text-2xl font-bold text-[var(--game-income)]">
              {yen(group.hourlyRate)}
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden border border-[var(--game-line)]/60 bg-[var(--game-panel)]">
            <span
              className="absolute inset-y-0 left-0 bg-[var(--game-income)]"
              style={{ width: `${(group.hourlyRate / maxRate) * 100}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-x-4 font-mono text-xs text-[var(--game-sub)]">
            <span>1日 {yen(group.revenuePerDay)}</span>
            <span>1けん {yen(group.perDelivery)}</span>
          </div>
          {group.days < FEW_DAYS ? (
            <div className="text-right text-xs text-[var(--game-sub)]">
              まだ すくないので さんこう ていど
            </div>
          ) : null}
        </>
      ) : (
        <div className="text-sm text-[var(--game-sub)]">きろく なし</div>
      )}
    </li>
  );
}

export function WeatherYear({
  year,
  result,
}: {
  year: string;
  result: WeatherModel.YearlyResponse;
}) {
  const maxRate = Math.max(1, ...result.groups.map((g) => g.hourlyRate));
  const bestKind = result.groups.find(
    (group) =>
      group.days >= FEW_DAYS &&
      group.hourlyRate > 0 &&
      group.hourlyRate === maxRate,
  )?.kind;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="text-lg tracking-widest">{year}年の てんき</div>
        <div className="flex items-center gap-3">
          <Link
            aria-label="まえの とし"
            className={YEAR_LINK}
            href={`/year/weather?year=${Number(year) - 1}`}
          >
            <ChevronLeft className="size-4" />
          </Link>
          <Link
            aria-label="つぎの とし"
            className={YEAR_LINK}
            href={`/year/weather?year=${Number(year) + 1}`}
          >
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>

      {result.location ? (
        <>
          {result.fetchFailed ? (
            <div
              className="rounded-[4px] border-2 border-[var(--game-expense)] px-3 py-2 text-sm text-[var(--game-expense)]"
              role="alert"
            >
              てんきが とれなかった… すこし たってから ひらきなおしてね
            </div>
          ) : null}
          <GameWindow className="px-0 pb-1" title="てんきべつ の かせぎ">
            <ul>
              {result.groups.map((group) => (
                <GroupRow
                  best={group.kind === bestKind}
                  group={group}
                  key={group.kind}
                  maxRate={maxRate}
                />
              ))}
            </ul>
          </GameWindow>
          <div className="space-y-1 text-xs text-[var(--game-sub)]">
            <p>
              {`てんきは ${result.location.name}の 1日の きろく（降水1mm以上で あめ）`}
            </p>
            <p>けんすうか かどう時間を いれた日だけで ぶんせき</p>
            {result.unknownDays > 0 ? (
              <p>{`てんきが わからない日 ${result.unknownDays}日（きょうの ぶんは あした いこうに はんえい）`}</p>
            ) : null}
          </div>
          <GameWindow title="エリアを かえる">
            <LocationPicker />
          </GameWindow>
        </>
      ) : (
        <GameWindow title="はじめに">
          <p className="mb-3 text-sm">
            はいたつ エリアを えらんでね。その ばしょの てんきで ぶんせき するよ
          </p>
          <LocationPicker />
        </GameWindow>
      )}
    </div>
  );
}
