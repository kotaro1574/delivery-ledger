import type { WeatherKind } from "@server/modules/weather/analysis";
import { weatherKindInfo } from "@/features/weather/utils/weather-kind";
import { cn } from "@/lib/utils";

export function WeatherIcon({
  kind,
  className,
}: {
  kind: WeatherKind;
  className?: string;
}) {
  const { label, icon: Icon, color } = weatherKindInfo[kind];

  return (
    <span aria-label={label} className="inline-flex" role="img">
      <Icon aria-hidden="true" className={cn("size-4", color, className)} />
    </span>
  );
}
