import { type Platform, platforms } from "@server/lib/platforms";
import { demaecanPayDates } from "./demaecan-calendar";

export type PayoutIncomeRow = {
  date: string;
  platform: Platform;
  amount: number;
};

export type PayoutPeriod = {
  start: string;
  end: string;
  payDate: string | null;
};

export type Payout = {
  platform: Platform;
  start: string;
  end: string;
  payDate: string | null;
  amount: number;
  closed: boolean;
};

function toUtc(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtc(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: string, days: number) {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return fromUtc(value);
}

export function uberPeriod(date: string): PayoutPeriod {
  const daysFromMonday = (toUtc(date).getUTCDay() + 6) % 7;
  const start = addDays(date, -daysFromMonday);
  return { start, end: addDays(start, 6), payDate: addDays(start, 8) };
}

export function demaecanPeriod(date: string): PayoutPeriod {
  const [year, month, day] = date.split("-").map(Number);
  const prefix = date.slice(0, 7);
  const firstHalf = day <= 15;
  const start = `${prefix}-${firstHalf ? "01" : "16"}`;
  const end = firstHalf
    ? `${prefix}-15`
    : fromUtc(new Date(Date.UTC(year, month, 0)));
  return { start, end, payDate: demaecanPayDates[end] ?? null };
}

const periodOf: Record<Platform, (date: string) => PayoutPeriod> = {
  uber: uberPeriod,
  demaecan: demaecanPeriod,
};

export function buildPayoutSchedule(
  rows: PayoutIncomeRow[],
  today: string,
): Payout[] {
  const payouts = new Map<string, Payout>();

  for (const row of rows) {
    const period = periodOf[row.platform](row.date);
    const key = `${row.platform}:${period.start}`;
    const payout = payouts.get(key) ?? {
      platform: row.platform,
      ...period,
      amount: 0,
      closed: period.end < today,
    };
    payout.amount += row.amount;
    payouts.set(key, payout);
  }

  return [...payouts.values()]
    .filter(
      (payout) =>
        payout.amount > 0 &&
        (payout.payDate === null || payout.payDate >= today),
    )
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}

function sortKey(payout: Payout) {
  return `${payout.payDate ?? "9999-99-99"}:${platforms.indexOf(payout.platform)}:${payout.start}`;
}
