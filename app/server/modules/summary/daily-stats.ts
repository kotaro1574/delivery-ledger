import type { Platform } from "@server/lib/platforms";

type StatRow = {
  date: string;
  platform?: Platform | null;
  deliveries: number | null;
  onlineMinutes: number | null;
};

export type DailyStat = {
  date: string;
  deliveries: number;
  onlineMinutes: number;
};

function sumByDate(rows: StatRow[]) {
  const days = new Map<
    string,
    { deliveries: number; minutesByPlatform: Map<string, number> }
  >();
  for (const row of rows) {
    const day = days.get(row.date) ?? {
      deliveries: 0,
      minutesByPlatform: new Map<string, number>(),
    };
    const platform = row.platform ?? "uber";
    day.deliveries += row.deliveries ?? 0;
    day.minutesByPlatform.set(
      platform,
      (day.minutesByPlatform.get(platform) ?? 0) + (row.onlineMinutes ?? 0),
    );
    days.set(row.date, day);
  }
  return new Map<string, DailyStat>(
    [...days].map(([date, day]) => [
      date,
      {
        date,
        deliveries: day.deliveries,
        onlineMinutes: Math.max(0, ...day.minutesByPlatform.values()),
      },
    ]),
  );
}

function hasWork(stat: DailyStat) {
  return stat.deliveries > 0 || stat.onlineMinutes > 0;
}

export function buildDailyStats(input: {
  detailRows: StatRow[];
  legacyRows: StatRow[];
}): DailyStat[] {
  const detail = [...sumByDate(input.detailRows).values()].filter(hasWork);
  const detailDates = new Set(detail.map((stat) => stat.date));
  const legacy = [...sumByDate(input.legacyRows).values()].filter(
    (stat) => hasWork(stat) && !detailDates.has(stat.date),
  );

  return [...detail, ...legacy].sort((a, b) => a.date.localeCompare(b.date));
}
