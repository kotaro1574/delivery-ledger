import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LedgerDashboard } from "./ledger-dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

const summary = {
  revenue: 8200,
  expense: 0,
  paidExpense: 0,
  profit: 8200,
  kingMonths: 0,
  goal: null,
  byCategory: [],
  metrics: {
    wagePerHour: 1822,
    perDelivery: 1025,
    deliveries: 8,
    onlineHours: 4.5,
    workDays: 12,
  },
  dailyStats: [],
};

describe("LedgerDashboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("天気がわかる日の収入にだけ天気アイコンを出し、経費には出さない", () => {
    const entry = {
      kind: "income",
      category: "売上高",
      categoryCode: "501",
      amount: 8200,
      deliveries: 8,
      onlineMinutes: 270,
      platform: null,
      receiptKey: null,
      businessAmount: null,
      privateAmount: null,
    } as const;

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        weather={{ "2026-06-10": "rain" }}
        entries={[
          { ...entry, id: "a", date: "2026-06-10", description: "雨の夜" },
          { ...entry, id: "b", date: "2026-06-11", description: "ふつうの日" },
          {
            ...entry,
            id: "c",
            date: "2026-06-10",
            kind: "expense",
            category: "車両費",
            categoryCode: "601",
            description: "ガソリン",
            deliveries: null,
            onlineMinutes: null,
          },
        ]}
      />,
    );

    expect(screen.getAllByRole("img", { name: "あめ" })).toHaveLength(1);
    expect(
      screen.queryByRole("img", { name: /はれ|くもり|ゆき/ }),
    ).not.toBeInTheDocument();
  });

  it("収入取引をサービスごと編集できる", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "entry-1" }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[
          {
            id: "entry-1",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 8200,
            deliveries: 8,
            onlineMinutes: 270,
            platform: "uber",
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "なおす 夜ピーク" }),
    );
    fireEvent.change(screen.getByLabelText("うりあげ"), {
      target: { value: "9400" },
    });
    fireEvent.change(screen.getByLabelText("時間"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("分"), {
      target: { value: "15" },
    });
    const picker = screen.getByRole("group", { name: "サービス" });
    expect(
      within(picker).getByRole("button", { name: "Uber" }),
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      within(picker).getByRole("button", { name: "出前館" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "かきかえる" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/entries/entry-1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          kind: "income",
          date: "2026-06-10",
          amount: 9400,
          deliveries: 8,
          onlineMinutes: 315,
          platform: "demaecan",
          memo: "夜ピーク",
        }),
      }),
    );
  });

  it("取引を削除できる", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "entry-1" }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[
          {
            id: "entry-1",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 8200,
            deliveries: 8,
            onlineMinutes: 270,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("6/10(水)")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "けす 夜ピーク" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "けす" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/entries/entry-1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("経費の事業分と私用分を区別して表示する", async () => {
    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={{
          ...summary,
          revenue: 65559,
          expense: 564,
          paidExpense: 705,
          profit: 64995,
          kingMonths: 0,
          goal: null,
          byCategory: [{ code: "601", name: "車両費", amount: 564 }],
        }}
        entries={[
          {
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
          },
        ]}
      />,
    );

    expect(screen.getByText("経費（事業分）")).toBeInTheDocument();
    expect(screen.getByText("支払総額 ¥705")).toBeInTheDocument();
    expect(screen.getByText("私用分 ¥141")).toBeInTheDocument();
    expect(screen.getByText("事業分 ¥564 / 私用分 ¥141")).toBeInTheDocument();
    expect(screen.getByText("経費内訳（事業分）")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "なおす SOLATOガソリン" }),
    );

    const receiptImage = screen.getByRole("img", {
      name: "SOLATOガソリンのレシート画像",
    });

    expect(screen.getByText("レシート画像")).toBeInTheDocument();
    expect(receiptImage).toHaveAttribute(
      "src",
      "/api/receipts/view?key=receipt-1",
    );
  });

  it("入金予定を渡すと にゅうきん よてい を出す", () => {
    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[]}
        payouts={[
          {
            platform: "uber",
            start: "2026-06-15",
            end: "2026-06-21",
            payDate: "2026-06-23",
            amount: 8200,
            closed: false,
          },
        ]}
      />,
    );

    expect(screen.getByText("にゅうきん よてい")).toBeInTheDocument();
    expect(screen.getByText("6/23(火)")).toBeInTheDocument();
  });

  it("日別収支トレンドを表示する", () => {
    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={{
          ...summary,
          revenue: 10400,
          expense: 564,
          paidExpense: 705,
          profit: 9836,
          kingMonths: 0,
          goal: null,
        }}
        entries={[
          {
            id: "income-1",
            date: "2026-06-09",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "昼ピーク",
            amount: 5200,
            deliveries: 6,
            onlineMinutes: 180,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
          {
            id: "income-2",
            date: "2026-06-09",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 1800,
            deliveries: 2,
            onlineMinutes: 90,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
          {
            id: "expense-1",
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
          },
          {
            id: "income-3",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "朝ピーク",
            amount: 3400,
            deliveries: 4,
            onlineMinutes: 120,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("ひごとの しゅうし")).toBeInTheDocument();
    expect(screen.getByText("最高利益日")).toBeInTheDocument();
    expect(screen.getByText("6/9")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "6/9(火)の収支詳細" }),
    ).toBeInTheDocument();
    expect(screen.getByText("平均利益")).toBeInTheDocument();
    expect(screen.getByText("¥4,918")).toBeInTheDocument();
    expect(screen.getByText("経費率")).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
    expect(
      screen.getByLabelText("2026年6月の ひごとの しゅうし"),
    ).toBeInTheDocument();
  });

  it("編集ダイアログのカレンダーで稼働日を変更してPATCHに送信する", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 5, 15));
    const fetchMock = vi.fn(async () => Response.json({ id: "entry-1" }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[
          {
            id: "entry-1",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 8200,
            deliveries: 8,
            onlineMinutes: 270,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "なおす 夜ピーク" }),
    );
    await userEvent.click(screen.getByLabelText("はたらいた ひ"));
    const dayButton = screen
      .getAllByRole("button")
      .filter(
        (button): button is HTMLButtonElement =>
          button instanceof HTMLButtonElement,
      )
      .find((button) => button.textContent === "4" && !button.disabled);
    expect(dayButton).toBeDefined();
    await userEvent.click(dayButton as HTMLButtonElement);
    expect(screen.getByLabelText("はたらいた ひ")).toHaveTextContent(
      "2026/06/04",
    );
    await userEvent.click(screen.getByRole("button", { name: "かきかえる" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/entries/entry-1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          kind: "income",
          date: "2026-06-04",
          amount: 8200,
          deliveries: 8,
          onlineMinutes: 270,
          platform: "uber",
          memo: "夜ピーク",
        }),
      }),
    );
  });

  it("編集ダイアログの金額をカンマ区切りで表示する", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "entry-1" }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[
          {
            id: "entry-1",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 8200,
            deliveries: 8,
            onlineMinutes: 270,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "なおす 夜ピーク" }),
    );

    expect(screen.getByLabelText("うりあげ")).toHaveValue("8,200");

    fireEvent.change(screen.getByLabelText("うりあげ"), {
      target: { value: "9400" },
    });

    expect(screen.getByLabelText("うりあげ")).toHaveValue("9,400");
  });

  it("編集ダイアログの件数とオンライン時間の入力枠を同じ高さで表示する", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "entry-1" }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LedgerDashboard
        today="2026-06-15"
        month="2026-06"
        summary={summary}
        entries={[
          {
            id: "entry-1",
            date: "2026-06-10",
            kind: "income",
            category: "売上高",
            categoryCode: "501",
            description: "夜ピーク",
            amount: 8200,
            deliveries: 8,
            onlineMinutes: 270,
            platform: null,
            receiptKey: null,
            businessAmount: null,
            privateAmount: null,
          },
        ]}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "なおす 夜ピーク" }),
    );

    expect(screen.getByLabelText("けんすう").parentElement).toHaveClass("h-12");
    expect(screen.getByLabelText("時間").parentElement).toHaveClass("h-12");
    expect(screen.getByLabelText("分").parentElement).toHaveClass("h-12");
    expect(screen.getByText("時間")).toHaveClass("whitespace-nowrap");
    expect(screen.getByText("分")).toHaveClass("whitespace-nowrap");
  });

  it("稼働日数と稼働時間を表示する", () => {
    render(
      <LedgerDashboard
        entries={[]}
        month="2026-06"
        summary={summary}
        today="2026-06-15"
      />,
    );

    expect(screen.getByText("はたらいた ひかず")).toBeInTheDocument();
    expect(screen.getByText("12日")).toBeInTheDocument();
    expect(screen.getByText("はたらいた じかん")).toBeInTheDocument();
    expect(screen.getByText("4.5時間")).toBeInTheDocument();
    expect(screen.queryByText("オンライン 4.5時間")).not.toBeInTheDocument();
  });
});
