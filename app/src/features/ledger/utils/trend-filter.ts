import type { Platform } from "@server/lib/platforms";
import type { EntriesModel } from "@server/modules/entries/model";
import type { SummaryModel } from "@server/modules/summary/model";
import { parseDateString } from "@/lib/date";

export type DateRange = { start: string; end: string };

export type MonthWeek = DateRange & { label: string };

const MONDAY = 1;

export function monthWeeks(month: string): MonthWeek[] {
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

  return weeks;
}

function platformOf(entry: EntriesModel.Item) {
  return entry.platform ?? "uber";
}

export function entriesForPlatform(
  entries: EntriesModel.Item[],
  platform: Platform | null,
) {
  if (platform === null) {
    return entries;
  }

  return entries.filter(
    (entry) => entry.kind === "expense" || platformOf(entry) === platform,
  );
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
