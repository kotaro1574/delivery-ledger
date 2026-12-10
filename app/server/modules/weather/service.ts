import { getDB } from "@server/db";
import {
  accounts,
  dailyStats,
  dailyWeather,
  entryDetails,
  journalEntries,
  journalLines,
  weatherLocations,
} from "@server/db/schema";
import { and, eq, like, sql } from "drizzle-orm";
import { buildDailyStats } from "../summary/daily-stats";
import {
  analyzeWeather,
  classifyWeather,
  mergeWorkDays,
  missingWeatherRange,
  type WeatherKind,
} from "./analysis";
import type { WeatherModel } from "./model";
import { fetchDailyWeather, searchPlaces } from "./open-meteo";

const D1_ROWS_PER_INSERT = 15;

const tokyoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

async function loadWorkDays(userId: string, year: string) {
  const db = await getDB();
  const yearLike = `${year}-%`;

  const [revenues, detailRows, legacyRows] = await Promise.all([
    db
      .select({
        date: journalEntries.entryDate,
        revenue: sql<number>`coalesce(sum(${journalLines.amount}), 0)`,
      })
      .from(journalEntries)
      .innerJoin(journalLines, eq(journalLines.entryId, journalEntries.id))
      .innerJoin(accounts, eq(accounts.id, journalLines.accountId))
      .where(
        and(
          eq(journalEntries.userId, userId),
          like(journalEntries.entryDate, yearLike),
          eq(accounts.category, "revenue"),
          eq(journalLines.side, "credit"),
        ),
      )
      .groupBy(journalEntries.entryDate),
    db
      .select({
        date: journalEntries.entryDate,
        platform: entryDetails.platform,
        deliveries: entryDetails.deliveries,
        onlineMinutes: entryDetails.onlineMinutes,
      })
      .from(journalEntries)
      .innerJoin(entryDetails, eq(entryDetails.entryId, journalEntries.id))
      .where(
        and(
          eq(journalEntries.userId, userId),
          like(journalEntries.entryDate, yearLike),
          eq(entryDetails.kind, "income"),
        ),
      ),
    db
      .select({
        date: dailyStats.statDate,
        deliveries: dailyStats.deliveries,
        onlineMinutes: dailyStats.onlineMinutes,
      })
      .from(dailyStats)
      .where(
        and(eq(dailyStats.userId, userId), like(dailyStats.statDate, yearLike)),
      ),
  ]);

  return mergeWorkDays(revenues, buildDailyStats({ detailRows, legacyRows }));
}

async function loadWeather(userId: string, period: string) {
  const db = await getDB();
  const rows = await db
    .select({
      date: dailyWeather.date,
      weatherCode: dailyWeather.weatherCode,
      precipitation: dailyWeather.precipitation,
    })
    .from(dailyWeather)
    .where(
      and(
        eq(dailyWeather.userId, userId),
        like(dailyWeather.date, `${period}-%`),
      ),
    );

  return new Map<string, WeatherKind>(
    rows.map((row) => [row.date, classifyWeather(row)]),
  );
}

async function fillMissingWeather(
  userId: string,
  location: WeatherModel.Location,
  dates: string[],
  cached: Set<string>,
) {
  const range = missingWeatherRange(
    dates,
    cached,
    tokyoDate.format(new Date()),
  );
  if (!range) {
    return false;
  }

  const fetched = await fetchDailyWeather(
    location,
    range.startDate,
    range.endDate,
  );
  const wanted = new Set(dates);
  const rows = fetched
    .filter((day) => wanted.has(day.date))
    .map((day) => ({ userId, ...day }));

  const db = await getDB();
  const [first, ...rest] = Array.from(
    { length: Math.ceil(rows.length / D1_ROWS_PER_INSERT) },
    (_, index) =>
      db
        .insert(dailyWeather)
        .values(
          rows.slice(
            index * D1_ROWS_PER_INSERT,
            (index + 1) * D1_ROWS_PER_INSERT,
          ),
        )
        .onConflictDoNothing({
          target: [dailyWeather.userId, dailyWeather.date],
        }),
  );
  if (!first) {
    return false;
  }
  await db.batch([first, ...rest]);
  return true;
}

async function weatherFor(
  userId: string,
  location: WeatherModel.Location,
  period: string,
  dates: string[],
) {
  const cached = await loadWeather(userId, period);
  try {
    const filled = await fillMissingWeather(
      userId,
      location,
      dates,
      new Set(cached.keys()),
    );
    return {
      weather: filled ? await loadWeather(userId, period) : cached,
      fetchFailed: false,
    };
  } catch (error) {
    console.error("weather fetch failed", error);
    return { weather: cached, fetchFailed: true };
  }
}

export const WeatherService = {
  searchPlaces,

  async getLocation(userId: string) {
    const db = await getDB();
    const [location] = await db
      .select({
        name: weatherLocations.name,
        latitude: weatherLocations.latitude,
        longitude: weatherLocations.longitude,
      })
      .from(weatherLocations)
      .where(eq(weatherLocations.userId, userId));
    return location ?? null;
  },

  async setLocation(userId: string, location: WeatherModel.Location) {
    const db = await getDB();
    await db.batch([
      db
        .insert(weatherLocations)
        .values({ userId, ...location })
        .onConflictDoUpdate({ target: weatherLocations.userId, set: location }),
      db.delete(dailyWeather).where(eq(dailyWeather.userId, userId)),
    ]);
    return location;
  },

  async yearly(
    userId: string,
    year: string,
  ): Promise<WeatherModel.YearlyResponse> {
    const location = await WeatherService.getLocation(userId);
    if (!location) {
      return {
        location: null,
        groups: analyzeWeather([], new Map()).groups,
        unknownDays: 0,
        fetchFailed: false,
      };
    }

    const days = await loadWorkDays(userId, year);
    const { weather, fetchFailed } = await weatherFor(
      userId,
      location,
      year,
      days.map((day) => day.date),
    );
    return { location, fetchFailed, ...analyzeWeather(days, weather) };
  },

  async monthly(
    userId: string,
    month: string,
    dates: string[],
  ): Promise<Record<string, WeatherKind>> {
    const location = await WeatherService.getLocation(userId);
    if (!location) {
      return {};
    }
    const { weather } = await weatherFor(userId, location, month, dates);
    return Object.fromEntries(weather);
  },
};
