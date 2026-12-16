import type { Platform } from "@server/lib/platforms";
import type { EntriesModel } from "@server/modules/entries/model";
import type { SummaryModel } from "@server/modules/summary/model";
import type { DailyTrendPoint } from "@/features/ledger/utils/daily-trend";
import { parseDateString } from "@/lib/date";

export type DateRange = { start: string; end: string };

export type MonthWeek = DateRange & { label: string };

const MONDAY = 1;

export function monthWeeks(month: string, today?: string): MonthWeek[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const date = (day: number) => `${month}-${String(day).padStart(2, "0")}`;
  const weeks: MonthWeek[] = [];

  for (let day = 1; day <= lastDay; ) {
    let end = day;
    while (
      end < lastDay &&
      parseDateString(date(end + 1)).getDay() !== MONDAY
    ) {
      end += 1;
    }
    weeks.push({
      start: date(day),
      end: date(end),
      label:
        day === end ? `${monthNumber}/${day}` : `${monthNumber}/${day}〜${end}`,
    });
    day = end + 1;
  }

  return today ? weeks.filter((week) => week.start <= today) : weeks;
}

function platformOf(entry: EntriesModel.Item) {
  return entry.platform ?? "uber";
}

export type TrendView = "all" | Platform | "expense";

export function entriesForView(entries: EntriesModel.Item[], view: TrendView) {
  if (view === "all") {
    return entries;
  }

  if (view === "expense") {
    return entries.filter((entry) => entry.kind === "expense");
  }

  return entries.filter(
    (entry) => entry.kind === "income" && platformOf(entry) === view,
  );
}

export type TrendHighlight = {
  title: string;
  value: string;
  weekday?: string;
  sub: string;
};

function yen(value: number) {
  return `¥${Math.round(value).toLocaleString("ja-JP")}`;
}

function bestBy(
  points: DailyTrendPoint[],
  pick: (point: DailyTrendPoint) => number,
) {
  return points.reduce<DailyTrendPoint | null>(
    (best, point) =>
      pick(point) > 0 && (best === null || pick(point) > pick(best))
        ? point
        : best,
    null,
  );
}

function bestDay(
  title: string,
  point: DailyTrendPoint | null,
  amount: number,
): TrendHighlight {
  return point
    ? {
        title,
        value: point.label,
        weekday: point.weekdayLabel,
        sub: yen(amount),
      }
    : { title, value: "-", sub: yen(0) };
}

export function trendHighlights(
  view: Exclude<TrendView, "all">,
  points: DailyTrendPoint[],
  entries: EntriesModel.Item[],
): TrendHighlight[] {
  if (view === "expense") {
    const days = points.filter((point) => point.expense > 0);
    const best = bestBy(points, (point) => point.expense);
    return [
      bestDay("最高経費日", best, best?.expense ?? 0),
      {
        title: "経費の合計",
        value: yen(days.reduce((total, point) => total + point.expense, 0)),
        sub: "事業分",
      },
      {
        title: "経費の日数",
        value: `${days.length}日`,
        sub: "経費が あった ひ",
      },
    ];
  }

  const days = points.filter((point) => point.revenue > 0);
  const best = bestBy(points, (point) => point.revenue);
  const dates = new Set(points.map((point) => point.date));
  const timed = entries.filter(
    (entry) => dates.has(entry.date) && (entry.onlineMinutes ?? 0) > 0,
  );
  const minutes = timed.reduce(
    (total, entry) => total + (entry.onlineMinutes ?? 0),
    0,
  );
  const timedRevenue = timed.reduce((total, entry) => total + entry.amount, 0);
  const revenue = days.reduce((total, point) => total + point.revenue, 0);

  return [
    bestDay("最高うりあげ日", best, best?.revenue ?? 0),
    {
      title: "平均うりあげ",
      value: yen(days.length > 0 ? revenue / days.length : 0),
      sub: "はたらいた ひの へいきん",
    },
    {
      title: "じきゅう",
      value: minutes > 0 ? yen((timedRevenue * 60) / minutes) : "-",
      sub: "うりあげ ÷ かどう時間",
    },
  ];
}

export function platformWork(
  entries: EntriesModel.Item[],
  date: string,
  platform: Platform,
): SummaryModel.DailyStat | undefined {
  const own = entries.filter(
    (entry) =>
      entry.kind === "income" &&
      entry.date === date &&
      platformOf(entry) === platform,
  );

  if (own.length === 0) {
    return undefined;
  }

  return {
    date,
    deliveries: own.reduce(
      (total, entry) => total + (entry.deliveries ?? 0),
      0,
    ),
    onlineMinutes: own.reduce(
      (total, entry) => total + (entry.onlineMinutes ?? 0),
      0,
    ),
  };
}
