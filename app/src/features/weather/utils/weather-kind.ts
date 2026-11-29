import type { WeatherKind } from "@server/modules/weather/analysis";
import {
  Cloud,
  CloudRain,
  type LucideIcon,
  Snowflake,
  Sun,
} from "lucide-react";

export const weatherKindInfo: Record<
  WeatherKind,
  { label: string; icon: LucideIcon; color: string }
> = {
  sunny: { label: "はれ", icon: Sun, color: "text-[var(--game-gold)]" },
  cloudy: { label: "くもり", icon: Cloud, color: "text-[var(--game-sub)]" },
  rain: { label: "あめ", icon: CloudRain, color: "text-sky-300" },
  snow: { label: "ゆき", icon: Snowflake, color: "text-white" },
};
