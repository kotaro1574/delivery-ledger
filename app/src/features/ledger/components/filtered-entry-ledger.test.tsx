import type { EntriesModel } from "@server/modules/entries/model";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilteredEntryLedger } from "./filtered-entry-ledger";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const base = {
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
    id: "i1",
    date: "2026-06-10",
    kind: "income",
    category: "売上高",
    categoryCode: "501",
    description: "夜ピーク",
    amount: 8200,
  },
  {
    ...base,
    id: "e1",
    date: "2026-06-09",
    kind: "expense",
    category: "車両費",
    categoryCode: "601",
    description: "ガソリン",
    amount: 3200,
  },
  {
    ...base,
    id: "e2",
    date: "2026-06-08",
    kind: "expense",
    category: "通信費",
    categoryCode: "603",
    description: "スマホ代",
    amount: 4000,
  },
];

function rows() {
  return screen
    .getAllByRole("button", { name: /^なおす / })
    .map((button) => button.getAttribute("aria-label")?.replace("なおす ", ""));
}

describe("FilteredEntryLedger", () => {
  it("はじめは すべて を表示し、件数つきのタブを出す", () => {
    render(<FilteredEntryLedger entries={entries} weather={{}} />);

    expect(rows()).toEqual(["夜ピーク", "ガソリン", "スマホ代"]);
    const tabs = screen.getByRole("group", { name: "しぼりこみ" });
    expect(
      within(tabs).getByRole("button", { name: "すべて 3" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(tabs).getByRole("button", { name: "しゅうにゅう 1" }),
    ).toBeInTheDocument();
    expect(
      within(tabs).getByRole("button", { name: "けいひ 2" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "かもく" }),
    ).not.toBeInTheDocument();
  });

  it("しゅうにゅう を選ぶと収入だけになる", async () => {
    render(<FilteredEntryLedger entries={entries} weather={{}} />);

    await userEvent.click(
      screen.getByRole("button", { name: "しゅうにゅう 1" }),
    );

    expect(rows()).toEqual(["夜ピーク"]);
  });

  it("かもく と サービス のボタンの列は親の幅まで縮んで、列の中だけスクロールする", async () => {
    render(
      <FilteredEntryLedger
        entries={[
          { ...entries[0], platform: "uber" },
          { ...entries[0], id: "i2", platform: "demaecan" },
          ...entries.slice(1),
        ]}
        weather={{}}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "けいひ 2" }));
    expect(screen.getByRole("group", { name: "かもく" })).toHaveClass(
      "min-w-0",
      "overflow-x-auto",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "しゅうにゅう 2" }),
    );
    expect(screen.getByRole("group", { name: "サービス" })).toHaveClass(
      "min-w-0",
      "overflow-x-auto",
    );
  });

  it("けいひ を選ぶとその月にある かもく のボタンが出て、かもくで絞り込める", async () => {
    render(<FilteredEntryLedger entries={entries} weather={{}} />);

    await userEvent.click(screen.getByRole("button", { name: "けいひ 2" }));
    expect(rows()).toEqual(["ガソリン", "スマホ代"]);

    const categories = screen.getByRole("group", { name: "かもく" });
    expect(
      within(categories)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["ぜんぶ", "車両費", "通信費"]);

    await userEvent.click(
      within(categories).getByRole("button", { name: "通信費" }),
    );
    expect(rows()).toEqual(["スマホ代"]);

    await userEvent.click(screen.getByRole("button", { name: "すべて 3" }));
    expect(rows()).toEqual(["夜ピーク", "ガソリン", "スマホ代"]);
    expect(
      screen.queryByRole("group", { name: "かもく" }),
    ).not.toBeInTheDocument();
  });

  it("しゅうにゅう を選ぶとサービスのボタンが出て、出前館だけに絞り込める", async () => {
    render(
      <FilteredEntryLedger
        entries={[
          { ...entries[0], platform: "uber" },
          {
            ...entries[0],
            id: "i2",
            description: "出前館売上",
            platform: "demaecan",
          },
          entries[1],
        ]}
        weather={{}}
      />,
    );

    expect(
      screen.queryByRole("group", { name: "サービス" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /^しゅうにゅう/ }),
    );
    const services = screen.getByRole("group", { name: "サービス" });
    await userEvent.click(
      within(services).getByRole("button", { name: "出前館" }),
    );

    expect(rows()).toEqual(["出前館売上"]);
    expect(screen.getByText("売上高 · 出前館")).toBeInTheDocument();
  });

  it("絞り込んだ結果がなければ専用の文言を出す", async () => {
    render(<FilteredEntryLedger entries={entries.slice(0, 1)} weather={{}} />);

    await userEvent.click(screen.getByRole("button", { name: "けいひ 0" }));

    expect(
      screen.getByText("この つきの けいひは まだ ない"),
    ).toBeInTheDocument();
  });
});
