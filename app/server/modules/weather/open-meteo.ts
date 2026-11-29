import { z } from "zod";

export type Coordinates = { latitude: number; longitude: number };

export type DailyWeather = {
  date: string;
  weatherCode: number;
  precipitation: number;
  temperatureMax: number | null;
};

export type Place = Coordinates & { name: string; label: string };

const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

const ArchiveResponse = z.object({
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().nullable()),
    precipitation_sum: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
  }),
});

const GeocodingResponse = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        admin2: z.string().optional(),
      }),
    )
    .default([]),
});

async function getJson(url: URL) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed: ${response.status}`);
  }
  return response.json();
}

export async function fetchDailyWeather(
  { latitude, longitude }: Coordinates,
  startDate: string,
  endDate: string,
): Promise<DailyWeather[]> {
  const url = new URL(ARCHIVE_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    start_date: startDate,
    end_date: endDate,
    daily: "weather_code,precipitation_sum,temperature_2m_max",
    timezone: "Asia/Tokyo",
  }).toString();

  const { daily } = ArchiveResponse.parse(await getJson(url));

  return daily.time.flatMap((date, index) => {
    const weatherCode = daily.weather_code[index];
    const precipitation = daily.precipitation_sum[index];
    if (weatherCode == null || precipitation == null) {
      return [];
    }
    return [
      {
        date,
        weatherCode,
        precipitation,
        temperatureMax: daily.temperature_2m_max[index] ?? null,
      },
    ];
  });
}

export async function searchPlaces(name: string): Promise<Place[]> {
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name,
    count: "5",
    language: "ja",
    countryCode: "JP",
  }).toString();

  const { results } = GeocodingResponse.parse(await getJson(url));

  return results.map((result) => ({
    name: result.name,
    label: [result.admin1, result.admin2].filter(Boolean).join(" "),
    latitude: result.latitude,
    longitude: result.longitude,
  }));
}
