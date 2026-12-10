import { describe, expect, it } from "vitest";
import { defaultIncomeDescription, platformLabel } from "./platforms";

describe("platform", () => {
  it("サービスの表示名を返す", () => {
    expect(platformLabel.uber).toBe("Uber");
    expect(platformLabel.demaecan).toBe("出前館");
  });

  it("メモがないときの収入の説明はサービス名つきの売上", () => {
    expect(defaultIncomeDescription("uber")).toBe("Uber売上");
    expect(defaultIncomeDescription("demaecan")).toBe("出前館売上");
  });
});
