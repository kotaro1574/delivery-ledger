import type { EntriesModel } from "@server/modules/entries/model";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DailyTrendCard } from "./daily-trend-card";

const baseEntry = {
  category: "売上高",
  categoryCode: "501",
  description: "Uber売上",
  deliveries: null,
  onlineMinutes: null,
  platform: null,
  receiptKey: null,
  privateAmount: null,
} satisfies Omit<
  EntriesModel.Item,
  "id" | "date" | "kind" | "amount" | "businessAmount"
>;

const entries: EntriesModel.Item[] = [
  {
    ...baseEntry,
    id: "income-1",
    date: "2026-06-09",
    kind: "income",
    amount: 7000,
    businessAmount: null,
  },
  {
    ...baseEntry,
    id: "expense-1",
    date: "2026-06-09",
    kind: "expense",
    category: "車両費",
    categoryCode: "601",
    description: "ガソリン",
    amount: 705,
    businessAmount: 564,
    privateAmount: 141,
  },
  {
    ...baseEntry,
    id: "income-2",
    date: "2026-06-12",
    kind: "income",
    amount: 3400,
    businessAmount: null,
  },
];

const stats = [{ date: "2026-06-12", deliveries: 5, onlineMinutes: 150 }];

describe("DailyTrendCard", () => {
  it("選んだ日のはたらいた時間・時給・配達件数を表示する", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("2時間30分")).toBeInTheDocument();
    expect(within(detail).getByText("¥1,360")).toBeInTheDocument();
    expect(within(detail).getByText("5件")).toBeInTheDocument();
  });

  it("はたらいた記録がない日は時間・時給・件数を出さない", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "6/9(火)の収支詳細" }),
    );

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).queryByText("じきゅう")).not.toBeInTheDocument();
  });

  it("最後の稼働日の内訳を最初から表示する", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("6/12")).toBeInTheDocument();
    expect(within(detail).getByText("(金)")).toBeInTheDocument();
    expect(within(detail).getAllByText("¥3,400")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "6/12(金)の収支詳細" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("日付をタップするとその日の売上・事業経費・利益を表示する", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "6/9(火)の収支詳細" }),
    );

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("6/9")).toBeInTheDocument();
    expect(within(detail).getByText("(火)")).toBeInTheDocument();
    expect(within(detail).getByText("¥7,000")).toBeInTheDocument();
    expect(within(detail).getByText("¥564")).toBeInTheDocument();
    expect(within(detail).getByText("¥6,436")).toBeInTheDocument();
  });

  it("稼働していない日をタップすると記録なしと表示する", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "6/10(水)の収支詳細" }),
    );

    expect(
      within(screen.getByTestId("daily-trend-detail")).getByText(
        "この ひの きろくは ない",
      ),
    ).toBeInTheDocument();
  });

  it("全日分の日付と曜日を2段で並べ、横スクロールできる", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const chart = screen.getByTestId("daily-trend-chart-area");
    const days = within(chart).getAllByRole("button");

    expect(days).toHaveLength(30);
    expect(days[0]).toHaveTextContent("1月");
    expect(days[5]).toHaveTextContent("6土");
    expect(days[6]).toHaveTextContent("7日");
    expect(chart).toHaveStyle({ minWidth: "60rem" });
    expect(screen.getByTestId("daily-trend-scroll")).toHaveClass(
      "overflow-x-auto",
    );
  });

  it("きかん のボタンは画面からはみ出さないように折り返す", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const period = screen.getByRole("group", { name: "きかん" });
    expect(period).toHaveClass("flex-wrap");
    expect(period).not.toHaveClass("overflow-x-auto");
  });

  it("金額の目盛りを表示する", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    expect(screen.getByText("8,000")).toBeInTheDocument();
    expect(screen.getByText("4,000")).toBeInTheDocument();
  });

  it("記録が無い月は空表示にする", () => {
    render(
      <DailyTrendCard
        entries={[]}
        month="2026-06"
        stats={[]}
        today="2026-06-30"
      />,
    );

    expect(
      screen.getByText("この つきの きろくは まだ ない"),
    ).toBeInTheDocument();
  });

  it("記録のない日の日付も紺の背景で読める濃さで表示する", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const day = within(
      screen.getByRole("button", { name: "6/10(水)の収支詳細" }),
    ).getByText("10");
    expect(day.className).not.toMatch(/game-sub\)\]\/\d+/);
  });

  it("週を選ぶとその週の7日だけを表示して、数字もその週で計算する", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const period = screen.getByRole("group", { name: "きかん" });
    expect(
      within(period).getByRole("button", { name: "1ヶ月" }),
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      within(period).getByRole("button", { name: "6/8〜14" }),
    );

    const chart = screen.getByTestId("daily-trend-chart-area");
    const days = within(chart)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("6/8(月)の収支詳細");
    expect(screen.getByText("最高利益日").parentElement).toHaveTextContent(
      "6/9",
    );
  });

  it("記録のない週を選んでも表を出し、その週の初日を選ぶ", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "6/22〜28" }));

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("6/22")).toBeInTheDocument();
    expect(
      within(detail).getByText("この ひの きろくは ない"),
    ).toBeInTheDocument();
  });

  it("サービスを選ぶとそのサービスの売上だけを出し、経費と利益は出さない", async () => {
    const mixed: EntriesModel.Item[] = [
      ...entries,
      {
        ...baseEntry,
        id: "demaecan-1",
        date: "2026-06-12",
        kind: "income",
        description: "出前館売上",
        amount: 3000,
        deliveries: 2,
        onlineMinutes: 120,
        platform: "demaecan",
        businessAmount: null,
      },
    ];
    render(
      <DailyTrendCard
        entries={mixed}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const views = screen.getByRole("group", { name: "みる もの" });
    await userEvent.click(
      within(views).getByRole("button", { name: "出前館" }),
    );

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("6/12")).toBeInTheDocument();
    expect(within(detail).getByText("¥3,000")).toBeInTheDocument();
    expect(within(detail).getByText("2時間")).toBeInTheDocument();
    expect(within(detail).getByText("¥1,500")).toBeInTheDocument();
    expect(within(detail).queryByText("事業経費")).not.toBeInTheDocument();
    expect(within(detail).queryByText("利益")).not.toBeInTheDocument();
    expect(screen.getByText("最高うりあげ日")).toBeInTheDocument();
    expect(screen.queryByText("事業経費 ÷ 売上")).not.toBeInTheDocument();
  });

  it("経費 を選ぶと経費だけを出す", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const views = screen.getByRole("group", { name: "みる もの" });
    await userEvent.click(within(views).getByRole("button", { name: "経費" }));

    const detail = screen.getByTestId("daily-trend-detail");
    expect(within(detail).getByText("6/9")).toBeInTheDocument();
    expect(within(detail).getByText("¥564")).toBeInTheDocument();
    expect(within(detail).queryByText("うりあげ")).not.toBeInTheDocument();
    expect(within(detail).queryByText("じきゅう")).not.toBeInTheDocument();
    expect(screen.getByText("最高経費日")).toBeInTheDocument();
    expect(screen.queryByText(/^-/)).not.toBeInTheDocument();
  });

  it("まだ来ていない週のボタンは出さない", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-16"
      />,
    );

    const period = screen.getByRole("group", { name: "きかん" });
    expect(
      within(period)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["1ヶ月", "6/1〜7", "6/8〜14", "6/15〜21"]);
  });

  it("記録がある種類のボタンだけを出す", () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    const views = screen.getByRole("group", { name: "みる もの" });
    expect(
      within(views)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["ぜんぶ", "Uber", "経費"]);
  });

  it("週を選ぶとその週のうりあげ・事業経費・利益の合計を出す", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    expect(screen.queryByTestId("daily-trend-total")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "6/8〜14" }));

    const total = screen.getByTestId("daily-trend-total");
    expect(total).toHaveTextContent("6/8〜14 の ごうけい");
    expect(within(total).getByText("¥10,400")).toBeInTheDocument();
    expect(within(total).getByText("¥564")).toBeInTheDocument();
    expect(within(total).getByText("¥9,836")).toBeInTheDocument();
  });

  it("週とサービスを選ぶとそのサービスのうりあげ合計だけを出す", async () => {
    render(
      <DailyTrendCard
        entries={entries}
        month="2026-06"
        stats={stats}
        today="2026-06-30"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "6/8〜14" }));
    const views = screen.getByRole("group", { name: "みる もの" });
    await userEvent.click(within(views).getByRole("button", { name: "Uber" }));

    const total = screen.getByTestId("daily-trend-total");
    expect(within(total).getByText("¥10,400")).toBeInTheDocument();
    expect(within(total).queryByText("事業経費")).not.toBeInTheDocument();
    expect(within(total).queryByText("利益")).not.toBeInTheDocument();
  });
});
