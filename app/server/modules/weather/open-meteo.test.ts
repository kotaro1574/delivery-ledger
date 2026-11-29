import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDailyWeather, searchPlaces } from "./open-meteo";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn(async (_input: URL) =>
    Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("fetchDailyWeather", () => {
  it("アーカイブAPIを日本時間で呼んで日ごとの天気に変換する", async () => {
    const fetchMock = stubFetch({
      daily: {
        time: ["2026-11-24", "2026-11-25", "2026-11-26"],
        weather_code: [61, null, 3],
        precipitation_sum: [3.7, 0, 0],
        temperature_2m_max: [17.9, 13.9, 13.4],
      },
    });

    const result = await fetchDailyWeather(
      { latitude: 35.68, longitude: 139.76 },
      "2026-11-24",
      "2026-11-26",
    );

    expect(result).toEqual([
      {
        date: "2026-11-24",
        weatherCode: 61,
        precipitation: 3.7,
        temperatureMax: 17.9,
      },
      {
        date: "2026-11-26",
        weatherCode: 3,
        precipitation: 0,
        temperatureMax: 13.4,
      },
    ]);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe(
      "https://archive-api.open-meteo.com/v1/archive",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: "35.68",
      longitude: "139.76",
      start_date: "2026-11-24",
      end_date: "2026-11-26",
      daily: "weather_code,precipitation_sum,temperature_2m_max",
      timezone: "Asia/Tokyo",
    });
  });

  it("APIがエラーを返したら例外にする", async () => {
    stubFetch({ error: true, reason: "bad" }, 400);

    await expect(
      fetchDailyWeather(
        { latitude: 35.68, longitude: 139.76 },
        "2026-11-24",
        "2026-11-26",
      ),
    ).rejects.toThrow();
  });
});

describe("searchPlaces", () => {
  it("日本の地名を日本語で検索して表示用ラベルをつける", async () => {
    const fetchMock = stubFetch({
      results: [
        {
          name: "渋谷",
          latitude: 35.6589,
          longitude: 139.70665,
          admin1: "東京都",
          admin2: "渋谷区",
        },
        { name: "札幌", latitude: 43.06, longitude: 141.35, admin1: "北海道" },
      ],
    });

    const result = await searchPlaces("渋谷");

    expect(result).toEqual([
      {
        name: "渋谷",
        label: "東京都 渋谷区",
        latitude: 35.6589,
        longitude: 139.70665,
      },
      { name: "札幌", label: "北海道", latitude: 43.06, longitude: 141.35 },
    ]);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: "渋谷",
      count: "5",
      language: "ja",
      countryCode: "JP",
    });
  });

  it("見つからなければ空配列", async () => {
    stubFetch({});

    await expect(searchPlaces("zzz")).resolves.toEqual([]);
  });
});
