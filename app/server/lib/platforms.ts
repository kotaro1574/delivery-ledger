export const platforms = ["uber", "demaecan"] as const;
export type Platform = (typeof platforms)[number];

export const platformLabel: Record<Platform, string> = {
  uber: "Uber",
  demaecan: "出前館",
};

export function defaultIncomeDescription(platform: Platform) {
  return `${platformLabel[platform]}売上`;
}
