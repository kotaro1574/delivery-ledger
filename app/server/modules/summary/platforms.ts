import { type Platform, platforms } from "@server/lib/platforms";

export type PlatformIncomeRow = {
  date: string;
  platform: Platform;
  amount: number;
  deliveries: number | null;
  onlineMinutes: number | null;
};

export type PlatformSummary = {
  platform: Platform;
  revenue: number;
  days: number;
  deliveries: number;
  onlineMinutes: number;
  hourlyRate: number;
  perDelivery: number;
};

function ratio(numerator: number, denominator: number) {
  return denominator > 0 ? Math.round(numerator / denominator) : 0;
}

function sum(
  rows: PlatformIncomeRow[],
  pick: (row: PlatformIncomeRow) => number,
) {
  return rows.reduce((total, row) => total + pick(row), 0);
}

export function summarizeByPlatform(
  rows: PlatformIncomeRow[],
): PlatformSummary[] {
  return platforms.map((platform) => {
    const own = rows.filter((row) => row.platform === platform);
    const timed = own.filter((row) => (row.onlineMinutes ?? 0) > 0);
    const counted = own.filter((row) => (row.deliveries ?? 0) > 0);
    const onlineMinutes = sum(timed, (row) => row.onlineMinutes ?? 0);
    const deliveries = sum(counted, (row) => row.deliveries ?? 0);

    return {
      platform,
      revenue: sum(own, (row) => row.amount),
      days: new Set(own.map((row) => row.date)).size,
      deliveries,
      onlineMinutes,
      hourlyRate: ratio(sum(timed, (row) => row.amount) * 60, onlineMinutes),
      perDelivery: ratio(
        sum(counted, (row) => row.amount),
        deliveries,
      ),
    };
  });
}
