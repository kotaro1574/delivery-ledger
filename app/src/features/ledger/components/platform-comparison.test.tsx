import type { PlatformSummary } from "@server/modules/summary/platforms";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlatformComparison } from "./platform-comparison";

const empty = {
  revenue: 0,
  days: 0,
  deliveries: 0,
  onlineMinutes: 0,
  hourlyRate: 0,
  perDelivery: 0,
};

const platforms: PlatformSummary[] = [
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
];

describe("PlatformComparison", () => {
  it("サービスごとの売上・時給・1件単価・日数を並べる", () => {
    render(<PlatformComparison platforms={platforms} />);

    const uber = screen.getByRole("listitem", { name: "Uber" });
    expect(uber).toHaveTextContent("¥18,000");
    expect(uber).toHaveTextContent("¥2,000");
    expect(uber).toHaveTextContent("¥1,200");
    expect(uber).toHaveTextContent("2日");
    expect(uber).toHaveTextContent("15件");
    const demaecan = screen.getByRole("listitem", { name: "出前館" });
    expect(demaecan).toHaveTextContent("¥4,500");
    expect(demaecan).toHaveTextContent("¥3,000");
    expect(demaecan).toHaveTextContent("¥1,500");
  });

  it("記録がないサービスは きろく なし と出す", () => {
    render(
      <PlatformComparison
        platforms={[platforms[0], { platform: "demaecan", ...empty }]}
      />,
    );

    expect(screen.getByRole("listitem", { name: "出前館" })).toHaveTextContent(
      "きろく なし",
    );
  });

  it("どのサービスにも売上がなければ何も出さない", () => {
    const { container } = render(
      <PlatformComparison
        platforms={[
          { platform: "uber", ...empty },
          { platform: "demaecan", ...empty },
        ]}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
