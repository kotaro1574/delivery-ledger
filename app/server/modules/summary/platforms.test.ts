import { describe, expect, it } from "vitest";
import { summarizeByPlatform } from "./platforms";

describe("summarizeByPlatform", () => {
  it("サービスごとに売上・日数・件数・稼働時間・時給・1件単価を集計する", () => {
    const result = summarizeByPlatform([
      {
        date: "2026-12-01",
        platform: "uber",
        amount: 12000,
        deliveries: 10,
        onlineMinutes: 300,
      },
      {
        date: "2026-12-02",
        platform: "uber",
        amount: 6000,
        deliveries: 5,
        onlineMinutes: 240,
      },
      {
        date: "2026-12-02",
        platform: "demaecan",
        amount: 4500,
        deliveries: 3,
        onlineMinutes: 90,
      },
    ]);

    expect(result).toEqual([
      {
        platform: "uber",
        revenue: 18000,
        days: 2,
        deliveries: 15,
        onlineMinutes: 540,
        hourlyRate: 2000,
        perDelivery: 1200,
      },
      {
        platform: "demaecan",
        revenue: 4500,
        days: 1,
        deliveries: 3,
        onlineMinutes: 90,
        hourlyRate: 3000,
        perDelivery: 1500,
      },
    ]);
  });

  it("時給は稼働時間を入れた分、単価は件数を入れた分だけで計算する", () => {
    const [uber] = summarizeByPlatform([
      {
        date: "2026-12-01",
        platform: "uber",
        amount: 10000,
        deliveries: 8,
        onlineMinutes: null,
      },
      {
        date: "2026-12-03",
        platform: "uber",
        amount: 3000,
        deliveries: null,
        onlineMinutes: 60,
      },
    ]);

    expect(uber).toMatchObject({
      revenue: 13000,
      days: 2,
      hourlyRate: 3000,
      perDelivery: 1250,
    });
  });

  it("記録がないサービスは0で返す", () => {
    expect(summarizeByPlatform([])).toEqual([
      {
        platform: "uber",
        revenue: 0,
        days: 0,
        deliveries: 0,
        onlineMinutes: 0,
        hourlyRate: 0,
        perDelivery: 0,
      },
      {
        platform: "demaecan",
        revenue: 0,
        days: 0,
        deliveries: 0,
        onlineMinutes: 0,
        hourlyRate: 0,
        perDelivery: 0,
      },
    ]);
  });
});
