import { describe, expect, it } from "vitest";
import { EntriesModel } from "./model";

describe("EntriesModel", () => {
  it("収入更新リクエストを検証する", () => {
    expect(
      EntriesModel.UpdateRequest.parse({
        kind: "income",
        date: "2026-06-10",
        amount: 9400,
        deliveries: 9,
        onlineMinutes: 315,
        memo: "夜ピーク",
      }),
    ).toEqual({
      kind: "income",
      date: "2026-06-10",
      amount: 9400,
      deliveries: 9,
      onlineMinutes: 315,
      platform: "uber",
      memo: "夜ピーク",
    });
  });

  it("一覧Itemに編集用フィールドを含める", () => {
    expect(
      EntriesModel.Item.parse({
        id: "entry-1",
        date: "2026-06-10",
        kind: "income",
        category: "売上高",
        categoryCode: "501",
        description: "夜ピーク",
        amount: 9400,
        deliveries: 9,
        onlineMinutes: 315,
        platform: "demaecan",
        receiptKey: null,
        businessAmount: null,
        privateAmount: null,
      }),
    ).toEqual({
      id: "entry-1",
      date: "2026-06-10",
      kind: "income",
      category: "売上高",
      categoryCode: "501",
      description: "夜ピーク",
      amount: 9400,
      deliveries: 9,
      onlineMinutes: 315,
      platform: "demaecan",
      receiptKey: null,
      businessAmount: null,
      privateAmount: null,
    });
  });

  it("一覧Itemに経費の事業分と私用分を含める", () => {
    expect(
      EntriesModel.Item.parse({
        id: "entry-2",
        date: "2026-06-09",
        kind: "expense",
        category: "車両費",
        categoryCode: "601",
        description: "SOLATOガソリン",
        amount: 705,
        deliveries: null,
        onlineMinutes: null,
        platform: null,
        receiptKey: "receipt-1",
        businessAmount: 564,
        privateAmount: 141,
      }),
    ).toEqual({
      id: "entry-2",
      date: "2026-06-09",
      kind: "expense",
      category: "車両費",
      categoryCode: "601",
      description: "SOLATOガソリン",
      amount: 705,
      deliveries: null,
      onlineMinutes: null,
      platform: null,
      receiptKey: "receipt-1",
      businessAmount: 564,
      privateAmount: 141,
    });
  });
});

describe("EntriesModel.CreateRequest platform", () => {
  const income = { kind: "income", date: "2026-12-10", amount: 5000 } as const;

  it("サービスを指定しない収入はUberとして扱う", () => {
    expect(EntriesModel.CreateRequest.parse(income)).toMatchObject({
      platform: "uber",
    });
  });

  it("出前館の収入を受け付ける", () => {
    expect(
      EntriesModel.CreateRequest.parse({ ...income, platform: "demaecan" }),
    ).toMatchObject({ platform: "demaecan" });
  });

  it("知らないサービスは受け付けない", () => {
    expect(
      EntriesModel.CreateRequest.safeParse({ ...income, platform: "wolt" })
        .success,
    ).toBe(false);
  });
});
