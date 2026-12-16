import type { EntriesModel } from "@server/modules/entries/model";
import { describe, expect, it } from "vitest";
import { buildDailyTrend } from "./daily-trend";
import {
  entriesForView,
  monthWeeks,
  platformWork,
  trendHighlights,
} from "./trend-filter";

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

describe("entriesForView", () => {
  it("ぜんぶ はそのまま返す", () => {
    expect(entriesForView(entries, "all")).toBe(entries);
  });

  it("サービスを選ぶとそのサービスの収入だけにする", () => {
    expect(entriesForView(entries, "uber").map((entry) => entry.id)).toEqual([
      "u1",
      "old",
    ]);
    expect(
      entriesForView(entries, "demaecan").map((entry) => entry.id),
    ).toEqual(["d1"]);
  });

  it("経費 を選ぶと経費だけにする", () => {
    expect(entriesForView(entries, "expense").map((entry) => entry.id)).toEqual(
      ["e1"],
    );
  });
});

describe("monthWeeks with today", () => {
  it("今日より先に始まる週は返さない", () => {
    expect(
      monthWeeks("2026-12", "2026-12-16").map((week) => week.label),
    ).toEqual(["12/1〜6", "12/7〜13", "12/14〜20"]);
  });
});

describe("trendHighlights", () => {
  const trendOf = (view: Parameters<typeof entriesForView>[1]) =>
    buildDailyTrend("2026-12", entriesForView(entries, view)).points;

  it("サービスを選ぶと 最高うりあげ日・平均うりあげ・じきゅう を出す", () => {
    expect(
      trendHighlights("uber", trendOf("uber"), entriesForView(entries, "uber")),
    ).toEqual([
      {
        title: "最高うりあげ日",
        value: "12/10",
        weekday: "木",
        sub: "¥9,800",
      },
      {
        title: "平均うりあげ",
        value: "¥8,400",
        sub: "はたらいた ひの へいきん",
      },
      { title: "じきゅう", value: "¥1,867", sub: "うりあげ ÷ かどう時間" },
    ]);
  });

  it("経費 を選ぶと 最高経費日・経費の合計・経費の日数 を出す", () => {
    expect(
      trendHighlights(
        "expense",
        trendOf("expense"),
        entriesForView(entries, "expense"),
      ),
    ).toEqual([
      { title: "最高経費日", value: "12/10", weekday: "木", sub: "¥800" },
      { title: "経費の合計", value: "¥800", sub: "事業分" },
      { title: "経費の日数", value: "1日", sub: "経費が あった ひ" },
    ]);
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
