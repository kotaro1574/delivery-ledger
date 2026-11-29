export const weatherKinds = ["sunny", "cloudy", "rain", "snow"] as const;
export type WeatherKind = (typeof weatherKinds)[number];

export type WorkDay = {
  date: string;
  revenue: number;
  deliveries: number;
  onlineMinutes: number;
};

export type WeatherGroup = {
  kind: WeatherKind;
  days: number;
  revenuePerDay: number;
  hourlyRate: number;
  perDelivery: number;
};

const RAIN_THRESHOLD_MM = 1;
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

export function classifyWeather({
  weatherCode,
  precipitation,
}: {
  weatherCode: number;
  precipitation: number;
}): WeatherKind {
  if (precipitation >= RAIN_THRESHOLD_MM) {
    return SNOW_CODES.has(weatherCode) ? "snow" : "rain";
  }
  return weatherCode <= 1 ? "sunny" : "cloudy";
}

function ratio(numerator: number, denominator: number) {
  return denominator > 0 ? Math.round(numerator / denominator) : 0;
}

function summarize(kind: WeatherKind, days: WorkDay[]): WeatherGroup {
  const timed = days.filter((day) => day.onlineMinutes > 0);
  const counted = days.filter((day) => day.deliveries > 0);
  const sum = (rows: WorkDay[], pick: (day: WorkDay) => number) =>
    rows.reduce((total, day) => total + pick(day), 0);

  return {
    kind,
    days: days.length,
    revenuePerDay: ratio(
      sum(days, (day) => day.revenue),
      days.length,
    ),
    hourlyRate: ratio(
      sum(timed, (day) => day.revenue) * 60,
      sum(timed, (day) => day.onlineMinutes),
    ),
    perDelivery: ratio(
      sum(counted, (day) => day.revenue),
      sum(counted, (day) => day.deliveries),
    ),
  };
}

export function analyzeWeather(
  days: WorkDay[],
  weatherByDate: Map<string, WeatherKind>,
) {
  return {
    groups: weatherKinds.map((kind) =>
      summarize(
        kind,
        days.filter((day) => weatherByDate.get(day.date) === kind),
      ),
    ),
    unknownDays: days.filter((day) => !weatherByDate.has(day.date)).length,
  };
}

export function mergeWorkDays(
  revenues: { date: string; revenue: number }[],
  stats: { date: string; deliveries: number; onlineMinutes: number }[],
): WorkDay[] {
  const days = new Map<string, WorkDay>();
  const dayFor = (date: string) =>
    days.get(date) ?? { date, revenue: 0, deliveries: 0, onlineMinutes: 0 };

  for (const { date, revenue } of revenues) {
    days.set(date, { ...dayFor(date), revenue });
  }
  for (const { date, deliveries, onlineMinutes } of stats) {
    days.set(date, { ...dayFor(date), deliveries, onlineMinutes });
  }

  return [...days.values()]
    .filter((day) => day.deliveries > 0 || day.onlineMinutes > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function missingWeatherRange(
  dates: string[],
  cached: Set<string>,
  today: string,
) {
  const missing = dates
    .filter((date) => date < today && !cached.has(date))
    .sort();
  if (missing.length === 0) {
    return null;
  }
  return { startDate: missing[0], endDate: missing[missing.length - 1] };
}
