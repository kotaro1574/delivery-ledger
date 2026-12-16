import type { EntriesModel } from "@server/modules/entries/model";
import { describe, expect, it } from "vitest";
import { entriesForPlatform, monthWeeks, platformWork } from "./trend-filter";

const base = {
  category: "売上高",
  categoryCode: "501",
  description: "売上",
  deliveries: null,
  onlineMinutes: null,
  platform: null,
  receiptKey: null,
  businessAmount: null,
  privateAmount: null,
} as const;

const entries: EntriesModel.Item[] = [
  {
    ...base,
    id: "u1",
    date: "2026-12-10",
    kind: "income",
    amount: 9800,
    deliveries: 8,
    onlineMinutes: 300,
    platform: "uber",
  },
  {
    ...base,
    id: "d1",
    date: "2026-12-10",
    kind: "income",
    amount: 4500,
    deliveries: 3,
    onlineMinutes: 120,
    platform: "demaecan",
  },
  {
    ...base,
    id: "old",
    date: "2026-12-09",
    kind: "income",
    amount: 7000,
    deliveries: 6,
    onlineMinutes: 240,
  },
  {
    ...base,
    id: "e1",
    date: "2026-12-10",
    kind: "expense",
    category: "車両費",
    categoryCode: "601",
    amount: 1000,
    businessAmount: 800,
    privateAmount: 200,
  },
];

describe("monthWeeks", () => {
  it("月曜はじまりで、月の中だけの週を返す", () => {
    expect(monthWeeks("2026-12")).toEqual([
      { start: "2026-12-01", end: "2026-12-06", label: "12/1〜6" },
      { start: "2026-12-07", end: "2026-12-13", label: "12/7〜13" },
      { start: "2026-12-14", end: "2026-12-20", label: "12/14〜20" },
      { start: "2026-12-21", end: "2026-12-27", label: "12/21〜27" },
      { start: "2026-12-28", end: "2026-12-31", label: "12/28〜31" },
    ]);
  });

  it("1日だけの週は日付ひとつのラベルにする", () => {
    expect(monthWeeks("2026-11").at(-1)).toEqual({
      start: "2026-11-30",
      end: "2026-11-30",
      label: "11/30",
    });
  });
});

describe("entriesForPlatform", () => {
  it("サービスを選ぶとそのサービスの収入と、すべての経費を残す", () => {
    expect(
      entriesForPlatform(entries, "uber").map((entry) => entry.id),
    ).toEqual(["u1", "old", "e1"]);
    expect(
      entriesForPlatform(entries, "demaecan").map((entry) => entry.id),
    ).toEqual(["d1", "e1"]);
  });

  it("サービスを選ばなければそのまま返す", () => {
    expect(entriesForPlatform(entries, null)).toBe(entries);
  });
});

describe("platformWork", () => {
  it("その日のそのサービスの件数と稼働時間を足す", () => {
    expect(platformWork(entries, "2026-12-10", "demaecan")).toEqual({
      date: "2026-12-10",
      deliveries: 3,
      onlineMinutes: 120,
    });
  });

  it("記録がなければ undefined", () => {
    expect(platformWork(entries, "2026-12-09", "demaecan")).toBeUndefined();
  });
});
