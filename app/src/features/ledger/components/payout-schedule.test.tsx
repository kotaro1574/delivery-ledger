import type { Payout } from "@server/modules/payouts/schedule";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PayoutSchedule } from "./payout-schedule";

const payouts: Payout[] = [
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
    start: "2026-11-30",
    end: "2026-12-06",
    payDate: null,
    amount: 3000,
    closed: true,
  },
];

describe("PayoutSchedule", () => {
  it("入金日・サービス・対象期間・金額を並べる", () => {
    render(<PayoutSchedule payouts={payouts} today="2026-12-19" />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const uber = within(items[0]);
    expect(uber.getByText("12/22(火)")).toBeInTheDocument();
    expect(uber.getByText("Uber")).toBeInTheDocument();
    expect(uber.getByText("12/14〜20")).toBeInTheDocument();
    expect(uber.getByText("¥16,800")).toBeInTheDocument();
    expect(uber.getByText("しゅうけい中")).toBeInTheDocument();
    const demaecan = within(items[1]);
    expect(demaecan.getByText("出前館")).toBeInTheDocument();
    expect(demaecan.getByText("12/1〜15")).toBeInTheDocument();
    expect(demaecan.queryByText("しゅうけい中")).not.toBeInTheDocument();
  });

  it("月をまたぐ期間は両方の月を書き、支払日がわからないときは みてい と出す", () => {
    render(<PayoutSchedule payouts={payouts} today="2026-12-19" />);

    const item = within(screen.getAllByRole("listitem")[2]);
    expect(item.getByText("11/30〜12/6")).toBeInTheDocument();
    expect(item.getByText("しはらい日 みてい")).toBeInTheDocument();
  });

  it("きょうが入金日なら きょう と出す", () => {
    render(<PayoutSchedule payouts={payouts} today="2026-12-22" />);

    expect(
      within(screen.getAllByRole("listitem")[0]).getByText("きょう"),
    ).toBeInTheDocument();
  });

  it("Uber の入金がずれることがあると書く", () => {
    render(<PayoutSchedule payouts={payouts} today="2026-12-19" />);

    expect(screen.getByText(/金曜/)).toBeInTheDocument();
  });

  it("予定がないときは何も出さない", () => {
    const { container } = render(
      <PayoutSchedule payouts={[]} today="2026-12-19" />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
