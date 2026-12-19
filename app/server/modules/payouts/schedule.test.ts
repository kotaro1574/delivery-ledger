import { describe, expect, it } from "vitest";
import { buildPayoutSchedule, demaecanPeriod, uberPeriod } from "./schedule";

describe("uberPeriod", () => {
  it("月曜〜日曜をまとめて、次の火曜に入金する", () => {
    expect(uberPeriod("2026-12-16")).toEqual({
      start: "2026-12-14",
      end: "2026-12-20",
      payDate: "2026-12-22",
    });
  });

  it("日曜の売上はその週の月曜はじまりに入る", () => {
    expect(uberPeriod("2026-12-20").start).toBe("2026-12-14");
  });

  it("月をまたぐ週も1つの期間にする", () => {
    expect(uberPeriod("2026-12-01")).toEqual({
      start: "2026-11-30",
      end: "2026-12-06",
      payDate: "2026-12-08",
    });
  });
});

describe("demaecanPeriod", () => {
  it("1〜15日は前半として公式の支払日に入る", () => {
    expect(demaecanPeriod("2026-12-10")).toEqual({
      start: "2026-12-01",
      end: "2026-12-15",
      payDate: "2026-12-22",
    });
  });

  it("16日〜末日は後半として公式の支払日に入る", () => {
    expect(demaecanPeriod("2026-11-30")).toEqual({
      start: "2026-11-16",
      end: "2026-11-30",
      payDate: "2026-12-07",
    });
  });

  it("年末の後半は公式カレンダーどおり 1/12 に入る", () => {
    expect(demaecanPeriod("2026-12-31").payDate).toBe("2027-01-12");
  });

  it("2月の後半は28日で締める", () => {
    expect(demaecanPeriod("2027-02-20")).toEqual({
      start: "2027-02-16",
      end: "2027-02-28",
      payDate: "2027-03-05",
    });
  });

  it("公式カレンダーにない期間は支払日を null にする", () => {
    expect(demaecanPeriod("2027-12-20").payDate).toBeNull();
  });
});

describe("buildPayoutSchedule", () => {
  it("サービスと期間ごとに売上をまとめて、支払日の近い順に並べる", () => {
    const result = buildPayoutSchedule(
      [
        { date: "2026-12-10", platform: "demaecan", amount: 4500 },
        { date: "2026-12-14", platform: "uber", amount: 7000 },
        { date: "2026-12-16", platform: "uber", amount: 9800 },
        { date: "2026-12-17", platform: "demaecan", amount: 3000 },
      ],
      "2026-12-19",
    );

    expect(result).toEqual([
      {
        platform: "uber",
        start: "2026-12-14",
        end: "2026-12-20",
        payDate: "2026-12-22",
        amount: 16800,
        closed: false,
      },
      {
        platform: "demaecan",
        start: "2026-12-01",
        end: "2026-12-15",
        payDate: "2026-12-22",
        amount: 4500,
        closed: true,
      },
      {
        platform: "demaecan",
        start: "2026-12-16",
        end: "2026-12-31",
        payDate: "2027-01-12",
        amount: 3000,
        closed: false,
      },
    ]);
  });

  it("支払日が過ぎた期間は出さず、きょう入金の期間は出す", () => {
    const result = buildPayoutSchedule(
      [
        { date: "2026-12-08", platform: "uber", amount: 5000 },
        { date: "2026-12-03", platform: "uber", amount: 2000 },
      ],
      "2026-12-15",
    );

    expect(result.map((payout) => payout.payDate)).toEqual(["2026-12-15"]);
  });

  it("金額が0の期間は出さない", () => {
    expect(
      buildPayoutSchedule(
        [{ date: "2026-12-16", platform: "uber", amount: 0 }],
        "2026-12-19",
      ),
    ).toEqual([]);
  });

  it("支払日がわからない期間は最後に並べる", () => {
    const result = buildPayoutSchedule(
      [
        { date: "2027-12-20", platform: "demaecan", amount: 3000 },
        { date: "2027-12-21", platform: "uber", amount: 5000 },
      ],
      "2027-12-21",
    );

    expect(result.map((payout) => payout.platform)).toEqual([
      "uber",
      "demaecan",
    ]);
    expect(result[1].payDate).toBeNull();
  });
});
