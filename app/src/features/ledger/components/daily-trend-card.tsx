"use client";

import { platformLabel, platforms } from "@server/lib/platforms";
import type { EntriesModel } from "@server/modules/entries/model";
import type { SummaryModel } from "@server/modules/summary/model";
import { useState } from "react";
import { GameWindow } from "@/components/game/game-window";
import { chipClass } from "@/features/ledger/utils/chip-class";
import {
  buildAmountAxis,
  buildDailyTrend,
  buildProfitSegments,
  compactAmount,
  type DailyTrendPoint,
  isActiveDay,
} from "@/features/ledger/utils/daily-trend";
import {
  entriesForView,
  monthWeeks,
  platformWork,
  type TrendHighlight,
  type TrendView,
  trendHighlights,
} from "@/features/ledger/utils/trend-filter";
import { cn } from "@/lib/utils";

const SATURDAY = 6;
const SUNDAY = 0;

function yen(value: number) {
  return `¥${Math.round(value).toLocaleString("ja-JP")}`;
}

function displayMonth(month: string) {
  const [year, rawMonth] = month.split("-");
  return `${year}年${Number(rawMonth)}月`;
}

function weekdayColor(weekday: number) {
  if (weekday === SATURDAY) {
    return "text-[var(--game-saturday)]";
  }

  if (weekday === SUNDAY) {
    return "text-[var(--game-sunday)]";
  }

  return "text-[var(--game-sub)]";
}

function centerPressedDay(node: HTMLDivElement | null) {
  const pressed = node?.querySelector<HTMLElement>('[aria-pressed="true"]');

  if (!node || !pressed) {
    return;
  }

  node.scrollLeft =
    pressed.offsetLeft - (node.clientWidth - pressed.offsetWidth) / 2;
}

function workTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}分`;
  return rest === 0 ? `${hours}時間` : `${hours}時間${rest}分`;
}

function WorkDetail({
  revenue,
  work,
}: {
  revenue: number;
  work: SummaryModel.DailyStat;
}) {
  return (
    <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-dashed border-[var(--game-line)]/25 pt-2">
      <div>
        <dt className="text-xs tracking-widest text-[var(--game-sub)]">
          じかん
        </dt>
        <dd className="font-mono text-sm font-bold">
          {work.onlineMinutes > 0 ? workTime(work.onlineMinutes) : "—"}
        </dd>
      </div>
      <div>
        <dt className="text-xs tracking-widest text-[var(--game-sub)]">
          じきゅう
        </dt>
        <dd className="font-mono text-sm font-bold text-[var(--game-gold)]">
          {work.onlineMinutes > 0
            ? yen(revenue / (work.onlineMinutes / 60))
            : "—"}
        </dd>
      </div>
      <div>
        <dt className="text-xs tracking-widest text-[var(--game-sub)]">
          けんすう
        </dt>
        <dd className="font-mono text-sm font-bold">{work.deliveries}件</dd>
      </div>
    </dl>
  );
}

function AmountCells({
  amounts,
  view,
  large = false,
}: {
  amounts: { revenue: number; expense: number; profit: number };
  view: TrendView;
  large?: boolean;
}) {
  const cells = [
    {
      label: "うりあげ",
      value: amounts.revenue,
      className: "text-[var(--game-income)]",
      shown: view !== "expense",
    },
    {
      label: "事業経費",
      value: amounts.expense,
      className: "text-[var(--game-expense)]",
      shown: view === "all" || view === "expense",
    },
    {
      label: "利益",
      value: amounts.profit,
      className: "",
      shown: view === "all",
    },
  ].filter((cell) => cell.shown);

  return (
    <dl className="mt-2 grid grid-cols-3 gap-2">
      {cells.map((cell) => (
        <div key={cell.label}>
          <dt className="text-xs tracking-widest text-[var(--game-sub)]">
            {cell.label}
          </dt>
          <dd
            className={cn(
              "font-mono font-bold",
              large ? "text-lg sm:text-xl" : "text-sm",
              cell.className,
            )}
          >
            {yen(cell.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DayDetail({
  point,
  view,
  work,
}: {
  point: DailyTrendPoint;
  view: TrendView;
  work: SummaryModel.DailyStat | undefined;
}) {
  const active = isActiveDay(point);

  return (
    <div
      aria-live="polite"
      className="border-t-2 border-dashed border-[var(--game-line)]/40 px-4 py-3"
      data-testid="daily-trend-detail"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="font-mono text-base font-bold">
          {point.label}
          <span
            className={cn(
              "ml-1 font-sans text-xs",
              weekdayColor(point.weekday),
            )}
          >
            ({point.weekdayLabel})
          </span>
        </div>
        <div className="text-xs text-[var(--game-sub)]">
          ひづけを タップで きりかえ
        </div>
      </div>
      {active ? <AmountCells amounts={point} view={view} /> : null}
      {active && work ? (
        <WorkDetail revenue={point.revenue} work={work} />
      ) : null}
      {active ? null : (
        <p className="mt-2 text-xs text-[var(--game-sub)]">
          この ひの きろくは ない
        </p>
      )}
    </div>
  );
}

const viewLabel: Record<TrendView, string> = {
  all: "ぜんぶ",
  ...platformLabel,
  expense: "経費",
};

const legendItems = [
  {
    label: "うりあげ",
    mark: "size-2 bg-[var(--game-income)]",
    views: ["all", ...platforms],
  },
  {
    label: "事業経費",
    mark: "size-2 bg-[var(--game-expense)]",
    views: ["all", "expense"],
  },
  { label: "利益", mark: "h-0.5 w-4 bg-[var(--game-gold)]", views: ["all"] },
] satisfies { label: string; mark: string; views: TrendView[] }[];

function HighlightTile({
  item,
  last,
}: {
  item: TrendHighlight;
  last: boolean;
}) {
  return (
    <div
      className={cn(
        "p-3 sm:p-4",
        !last && "border-r-2 border-dashed border-[var(--game-line)]/40",
      )}
    >
      <div className="mb-1 text-xs tracking-widest text-[var(--game-sub)]">
        {item.title}
      </div>
      <div className="font-mono text-xl font-bold sm:text-2xl">
        {item.value}
        {item.weekday ? (
          <span className="ml-0.5 text-xs text-[var(--game-sub)]">
            ({item.weekday})
          </span>
        ) : null}
      </div>
      <div className="mt-1 font-mono text-xs text-[var(--game-sub)]">
        {item.sub}
      </div>
    </div>
  );
}

export function DailyTrendCard({
  month,
  entries,
  stats,
  today,
}: {
  month: string;
  entries: EntriesModel.Item[];
  stats: SummaryModel.DailyStat[];
  today: string;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const [view, setView] = useState<TrendView>("all");
  const weeks = monthWeeks(month, today);
  const week = weeks.find((item) => item.start === weekStart);
  const incomePlatforms = platforms.filter((value) =>
    entries.some(
      (entry) =>
        entry.kind === "income" && (entry.platform ?? "uber") === value,
    ),
  );
  const views: TrendView[] = [
    "all",
    ...incomePlatforms,
    ...(entries.some((entry) => entry.kind === "expense")
      ? (["expense"] as const)
      : []),
  ];
  const visibleEntries = entriesForView(entries, view);
  const trend = buildDailyTrend(month, visibleEntries, week);
  const highlights: TrendHighlight[] =
    view === "all"
      ? [
          {
            title: "最高利益日",
            value: trend.bestProfitDay?.label ?? "-",
            weekday: trend.bestProfitDay?.weekdayLabel,
            sub: yen(trend.bestProfitDay?.profit ?? 0),
          },
          {
            title: "平均利益",
            value: yen(trend.averageProfit),
            sub: "はたらいた ひの へいきん",
          },
          {
            title: "経費率",
            value: `${trend.expenseRate}%`,
            sub: "事業経費 ÷ 売上",
          },
        ]
      : trendHighlights(view, trend.points, visibleEntries);
  const activePoints = trend.points.filter(isActiveDay);
  const periodTotal = trend.points.reduce(
    (total, point) => ({
      revenue: total.revenue + point.revenue,
      expense: total.expense + point.expense,
      profit: total.profit + point.profit,
    }),
    { revenue: 0, expense: 0, profit: 0 },
  );
  const selectedPoint =
    trend.points.find((point) => point.date === selectedDate) ??
    activePoints.at(-1) ??
    (week ? trend.points[0] : null);
  const workFor = (date: string) => {
    if (view === "all") {
      return stats.find((stat) => stat.date === date);
    }
    return view === "expense" ? undefined : platformWork(entries, date, view);
  };
  const axis = buildAmountAxis(
    trend.points.flatMap((point) => {
      if (view === "all") {
        return [point.revenue, point.expense, point.profit];
      }
      return [view === "expense" ? point.expense : point.revenue];
    }),
  );
  const range = axis.max - axis.min;
  const percent = (value: number) => ((value - axis.min) / range) * 100;
  const zeroPercent = percent(0);
  const segments = buildProfitSegments(trend.points);

  return (
    <GameWindow className="px-0 pb-0" title="ひごとの しゅうし">
      <div className="space-y-2 px-4 pb-3">
        <fieldset
          aria-label="きかん"
          className="-mx-1 m-0 flex gap-2 overflow-x-auto border-0 px-1 pb-1"
        >
          <button
            aria-pressed={week === undefined}
            className={chipClass(week === undefined)}
            onClick={() => setWeekStart(null)}
            type="button"
          >
            1ヶ月
          </button>
          {weeks.map((item) => (
            <button
              aria-pressed={week?.start === item.start}
              className={chipClass(week?.start === item.start)}
              key={item.start}
              onClick={() => setWeekStart(item.start)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        {views.length > 2 ? (
          <fieldset
            aria-label="みる もの"
            className="m-0 flex flex-wrap gap-2 border-0 p-0"
          >
            {views.map((value) => (
              <button
                aria-pressed={view === value}
                className={chipClass(view === value)}
                key={value}
                onClick={() => setView(value)}
                type="button"
              >
                {viewLabel[value]}
              </button>
            ))}
          </fieldset>
        ) : null}
      </div>

      {week ? (
        <div
          className="border-t-2 border-dashed border-[var(--game-line)]/40 px-4 pt-3 pb-3"
          data-testid="daily-trend-total"
        >
          <div className="text-xs tracking-widest text-[var(--game-sub)]">
            {week.label} の ごうけい
          </div>
          <AmountCells amounts={periodTotal} large view={view} />
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3 px-4 pb-2 text-xs text-[var(--game-sub)]">
        {legendItems
          .filter((item) => item.views.some((value) => value === view))
          .map((item) => (
            <span className="inline-flex items-center gap-1" key={item.label}>
              <span className={item.mark} />
              {item.label}
            </span>
          ))}
      </div>

      <div>
        <div className="grid grid-cols-3 border-y-2 border-dashed border-[var(--game-line)]/40">
          {highlights.map((item, index) => (
            <HighlightTile
              item={item}
              key={item.title}
              last={index === highlights.length - 1}
            />
          ))}
        </div>

        {selectedPoint ? (
          <>
            <div className="flex">
              <div aria-hidden="true" className="w-11 shrink-0 pt-4">
                <div className="relative h-48">
                  {axis.ticks.map((tick) => (
                    <span
                      className="absolute right-1.5 translate-y-1/2 font-mono text-[10px] font-bold leading-none text-[var(--game-sub)]"
                      key={tick}
                      style={{ bottom: `${percent(tick)}%` }}
                    >
                      {compactAmount(tick)}
                    </span>
                  ))}
                </div>
                <div className="pt-2 pr-1.5 text-right font-mono text-[10px] font-bold text-[var(--game-sub)]">
                  {Number(month.slice(5))}月
                </div>
              </div>

              <div
                className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain border-l-2 border-[var(--game-line)]/40 pt-4"
                data-testid="daily-trend-scroll"
                key={`${month}-${week?.start ?? "all"}`}
                ref={centerPressedDay}
              >
                <fieldset
                  aria-label={`${displayMonth(month)}の ひごとの しゅうし`}
                  className="relative m-0 flex border-0 p-0"
                  data-testid="daily-trend-chart-area"
                  style={{ minWidth: `${trend.points.length * 2}rem` }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-48"
                  >
                    {axis.ticks.map((tick) => (
                      <div
                        className={cn(
                          "absolute inset-x-0 border-t",
                          tick === 0
                            ? "border-[var(--game-line)]/60"
                            : "border-dashed border-[var(--game-line)]/20",
                        )}
                        key={tick}
                        style={{ bottom: `${percent(tick)}%` }}
                      />
                    ))}
                  </div>

                  {trend.points.map((point, index) => {
                    const selected = point.date === selectedPoint.date;
                    const weekend =
                      point.weekday === SATURDAY || point.weekday === SUNDAY;

                    return (
                      <button
                        aria-label={`${point.label}(${point.weekdayLabel})の収支詳細`}
                        aria-pressed={selected}
                        className={cn(
                          "relative min-w-8 flex-1 basis-0 cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--game-gold)]",
                          weekend && "bg-white/[0.04]",
                          selected && "bg-white/[0.12]",
                          point.weekday === 1 &&
                            index > 0 &&
                            "border-l border-[var(--game-line)]/20",
                        )}
                        key={point.date}
                        onClick={() => setSelectedDate(point.date)}
                        type="button"
                      >
                        <span className="relative block h-48">
                          <span
                            className="absolute inset-x-0 flex items-end justify-center gap-px"
                            style={{
                              bottom: `${zeroPercent}%`,
                              height: `${100 - zeroPercent}%`,
                            }}
                          >
                            {point.revenue > 0 ? (
                              <span
                                className="min-h-0.5 w-2.5 bg-[var(--game-income)]"
                                style={{
                                  height: `${(point.revenue / axis.max) * 100}%`,
                                }}
                              />
                            ) : null}
                            {point.expense > 0 ? (
                              <span
                                className="min-h-0.5 w-1.5 bg-[var(--game-expense)]"
                                style={{
                                  height: `${(point.expense / axis.max) * 100}%`,
                                }}
                              />
                            ) : null}
                          </span>
                        </span>
                        <span className="flex h-12 flex-col items-center gap-1 pt-1.5">
                          <span
                            className={cn(
                              "flex h-5 min-w-5 items-center justify-center rounded-[2px] px-0.5 font-mono text-xs font-bold leading-none",
                              selected
                                ? "bg-[var(--game-gold)] text-[var(--game-bg)]"
                                : isActiveDay(point)
                                  ? "text-foreground"
                                  : "text-[var(--game-sub)]",
                            )}
                          >
                            {point.day}
                          </span>
                          <span
                            className={cn(
                              "text-xs leading-none",
                              weekdayColor(point.weekday),
                            )}
                          >
                            {point.weekdayLabel}
                          </span>
                        </span>
                      </button>
                    );
                  })}

                  {view === "all" ? (
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-48 w-full"
                      preserveAspectRatio="none"
                      viewBox={`0 0 ${trend.points.length} 100`}
                    >
                      {segments.map((segment) => (
                        <line
                          key={segment.from}
                          opacity={segment.bridgesRestDays ? 0.4 : 1}
                          stroke="var(--game-gold)"
                          strokeDasharray={
                            segment.bridgesRestDays ? "2 4" : undefined
                          }
                          strokeLinecap="square"
                          strokeWidth={segment.bridgesRestDays ? 1.5 : 2}
                          vectorEffect="non-scaling-stroke"
                          x1={segment.from + 0.5}
                          x2={segment.to + 0.5}
                          y1={100 - percent(trend.points[segment.from].profit)}
                          y2={100 - percent(trend.points[segment.to].profit)}
                        />
                      ))}
                    </svg>
                  ) : null}

                  {view === "all" ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 flex h-48"
                    >
                      {trend.points.map((point) => (
                        <span
                          className="relative min-w-8 flex-1 basis-0"
                          key={point.date}
                        >
                          {isActiveDay(point) ? (
                            <span
                              className={cn(
                                "absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 border-2 border-[var(--game-gold)]",
                                point.date === selectedPoint.date
                                  ? "bg-[var(--game-gold)]"
                                  : "bg-[var(--game-bg)]",
                              )}
                              style={{ bottom: `${percent(point.profit)}%` }}
                            />
                          ) : null}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </fieldset>
              </div>
            </div>

            <DayDetail
              point={selectedPoint}
              view={view}
              work={workFor(selectedPoint.date)}
            />
          </>
        ) : (
          <div className="p-8 text-center text-sm text-[var(--game-sub)]">
            この つきの きろくは まだ ない
          </div>
        )}
      </div>
    </GameWindow>
  );
}
