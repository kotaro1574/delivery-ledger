import type { WeatherModel } from "@server/modules/weather/model";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WeatherYear } from "./weather-year";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  refresh.mockReset();
});

const empty = { days: 0, revenuePerDay: 0, hourlyRate: 0, perDelivery: 0 };

const result: WeatherModel.YearlyResponse = {
  location: { name: "渋谷", latitude: 35.66, longitude: 139.71 },
  groups: [
    {
      kind: "sunny",
      days: 20,
      revenuePerDay: 10000,
      hourlyRate: 1800,
      perDelivery: 600,
    },
    { kind: "cloudy", ...empty },
    {
      kind: "rain",
      days: 5,
      revenuePerDay: 12000,
      hourlyRate: 2400,
      perDelivery: 750,
    },
    { kind: "snow", ...empty },
  ],
  unknownDays: 1,
  fetchFailed: false,
};

describe("WeatherYear", () => {
  it("天気ごとの時給と日数を表示して、いちばん時給が高い天気に印をつける", () => {
    render(<WeatherYear result={result} year="2026" />);

    const rain = screen.getByRole("listitem", { name: /あめ/ });
    expect(rain).toHaveTextContent("5日");
    expect(rain).toHaveTextContent("¥2,400");
    expect(rain).toHaveTextContent("¥12,000");
    expect(rain).toHaveTextContent("¥750");
    expect(rain).toHaveTextContent("いちばん");
    expect(
      screen.getByRole("listitem", { name: /はれ/ }),
    ).not.toHaveTextContent("いちばん");
    expect(screen.getByRole("listitem", { name: /ゆき/ })).toHaveTextContent(
      "きろく なし",
    );
    expect(screen.getByText(/渋谷/)).toBeInTheDocument();
    expect(screen.getByText(/てんきが わからない日 1日/)).toBeInTheDocument();
  });

  it("エリア未設定なら設定をうながす", () => {
    render(<WeatherYear result={{ ...result, location: null }} year="2026" />);

    expect(
      screen.getByText(/はいたつ エリアを えらんでね/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("天気の取得に失敗したら知らせる", () => {
    render(
      <WeatherYear result={{ ...result, fetchFailed: true }} year="2026" />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("とれなかった");
  });

  it("地名を検索してえらぶとエリアを保存して再読み込みする", async () => {
    const fetchMock = vi.fn(async (input: string, _init?: RequestInit) =>
      input.startsWith("/api/weather/places")
        ? Response.json({
            places: [
              {
                name: "梅田",
                label: "大阪府 大阪市",
                latitude: 34.7,
                longitude: 135.5,
              },
            ],
          })
        : Response.json({}),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<WeatherYear result={{ ...result, location: null }} year="2026" />);

    fireEvent.change(screen.getByLabelText("ちめい"), {
      target: { value: "梅田" },
    });
    fireEvent.click(screen.getByRole("button", { name: "さがす" }));
    fireEvent.click(await screen.findByRole("button", { name: /梅田/ }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/weather/places?name=${encodeURIComponent("梅田")}`,
      expect.objectContaining({ credentials: "include" }),
    );
    const [, init] = fetchMock.mock.calls[1];
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "梅田",
      latitude: 34.7,
      longitude: 135.5,
    });
  });
});
