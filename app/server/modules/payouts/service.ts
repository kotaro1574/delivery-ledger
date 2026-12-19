import { getDB } from "@server/db";
import { entryDetails, journalEntries } from "@server/db/schema";
import { and, eq, gte } from "drizzle-orm";
import { buildPayoutSchedule, type Payout } from "./schedule";

const lookbackDays = 62;

function daysBefore(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day - days))
    .toISOString()
    .slice(0, 10);
}

export const PayoutService = {
  async upcoming(userId: string, today: string): Promise<Payout[]> {
    const db = await getDB();
    const rows = await db
      .select({
        date: journalEntries.entryDate,
        platform: entryDetails.platform,
        amount: entryDetails.amount,
      })
      .from(journalEntries)
      .innerJoin(entryDetails, eq(entryDetails.entryId, journalEntries.id))
      .where(
        and(
          eq(journalEntries.userId, userId),
          gte(journalEntries.entryDate, daysBefore(today, lookbackDays)),
          eq(entryDetails.kind, "income"),
        ),
      );

    return buildPayoutSchedule(
      rows.map((row) => ({ ...row, platform: row.platform ?? "uber" })),
      today,
    );
  },
};
