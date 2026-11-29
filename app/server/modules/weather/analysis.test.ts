import { describe, expect, it } from "vitest";
import {
  analyzeWeather,
  classifyWeather,
  mergeWorkDays,
  missingWeatherRange,
} from "./analysis";

describe("classifyWeather", () => {
  it("降水が1mm未満で快晴〜晴れならはれ", () => {
    expect(classifyWeather({ weatherCode: 0, precipitation: 0 })).toBe("sunny");
    expect(classifyWeather({ weatherCode: 1, precipitation: 0.5 })).toBe(
      "sunny",
    );
  });

  it("降水が1mm未満で雲が多ければくもり", () => {
    expect(classifyWeather({ weatherCode: 3, precipitation: 0 })).toBe(
      "cloudy",
    );
    expect(classifyWeather({ weatherCode: 51, precipitation: 0.3 })).toBe(
      "cloudy",
    );
  });

  it("降水が1mm以上ならあめ", () => {
    expect(classifyWeather({ weatherCode: 61, precipitation: 1 })).toBe("rain");
    expect(classifyWeather({ weatherCode: 3, precipitation: 8.6 })).toBe(
      "rain",
    );
  });

  it("雪のコードで降水が1mm以上ならゆき", () => {
    expect(classifyWeather({ weatherCode: 73, precipitation: 4 })).toBe("snow");
    expect(classifyWeather({ weatherCode: 85, precipitation: 1.2 })).toBe(
      "snow",
    );
  });
});

describe("analyzeWeather", () => {
  const days = [
    { date: "2026-06-01", revenue: 12000, deliveries: 10, onlineMinutes: 300 },
    { date: "2026-06-02", revenue: 8000, deliveries: 6, onlineMinutes: 300 },
    { date: "2026-06-03", revenue: 9000, deliveries: 6, onlineMinutes: 180 },
    { date: "2026-06-04", revenue: 5000, deliveries: 4, onlineMinutes: 120 },
  ];

  it("天気ごとに日数・1日の売上・時給・1件単価を集計する", () => {
    const result = analyzeWeather(
      days,
      new Map([
        ["2026-06-01", "sunny"],
        ["2026-06-02", "sunny"],
        ["2026-06-03", "rain"],
      ]),
    );

    expect(result.groups).toEqual([
      {
        kind: "sunny",
        days: 2,
        revenuePerDay: 10000,
        hourlyRate: 2000,
        perDelivery: 1250,
      },
      {
        kind: "cloudy",
        days: 0,
        revenuePerDay: 0,
        hourlyRate: 0,
        perDelivery: 0,
      },
      {
        kind: "rain",
        days: 1,
        revenuePerDay: 9000,
        hourlyRate: 3000,
        perDelivery: 1500,
      },
      {
        kind: "snow",
        days: 0,
        revenuePerDay: 0,
        hourlyRate: 0,
        perDelivery: 0,
      },
    ]);
    expect(result.unknownDays).toBe(1);
  });

  it("稼働時間や件数がない日は時給・単価を0にする", () => {
    const result = analyzeWeather(
      [{ date: "2026-06-05", revenue: 3000, deliveries: 0, onlineMinutes: 0 }],
      new Map([["2026-06-05", "cloudy"]]),
    );

    expect(result.groups[1]).toEqual({
      kind: "cloudy",
      days: 1,
      revenuePerDay: 3000,
      hourlyRate: 0,
      perDelivery: 0,
    });
  });
});

describe("mergeWorkDays", () => {
  it("売上と件数・稼働時間を日付でまとめ、件数も稼働時間もない日は外す", () => {
    expect(
      mergeWorkDays(
        [
          { date: "2026-06-02", revenue: 8000 },
          { date: "2026-06-01", revenue: 12000 },
        ],
        [
          { date: "2026-06-01", deliveries: 10, onlineMinutes: 300 },
          { date: "2026-06-03", deliveries: 2, onlineMinutes: 60 },
        ],
      ),
    ).toEqual([
      {
        date: "2026-06-01",
        revenue: 12000,
        deliveries: 10,
        onlineMinutes: 300,
      },
      { date: "2026-06-03", revenue: 0, deliveries: 2, onlineMinutes: 60 },
    ]);
  });
});

describe("missingWeatherRange", () => {
  it("天気がまだない日のうち今日より前の範囲を返す", () => {
    expect(
      missingWeatherRange(
        ["2026-06-01", "2026-06-05", "2026-06-09", "2026-06-12"],
        new Set(["2026-06-01"]),
        "2026-06-12",
      ),
    ).toEqual({ startDate: "2026-06-05", endDate: "2026-06-09" });
  });

  it("全部そろっていればnull", () => {
    expect(
      missingWeatherRange(
        ["2026-06-01"],
        new Set(["2026-06-01"]),
        "2026-06-12",
      ),
    ).toBeNull();
  });
});
