"use client";

import { type Platform, platformLabel, platforms } from "@server/lib/platforms";
import type { EntriesModel } from "@server/modules/entries/model";
import type { WeatherKind } from "@server/modules/weather/analysis";
import { useState } from "react";
import { EntryLedger } from "@/features/ledger/components/entry-ledger";
import { cn } from "@/lib/utils";

type KindFilter = "all" | EntriesModel.Item["kind"];

const kindTabs: { value: KindFilter; label: string; empty: string }[] = [
  { value: "all", label: "すべて", empty: "この つきの とりひきは まだ ない" },
  {
    value: "income",
    label: "しゅうにゅう",
    empty: "この つきの しゅうにゅうは まだ ない",
  },
  {
    value: "expense",
    label: "けいひ",
    empty: "この つきの けいひは まだ ない",
  },
];

function chipClass(active: boolean) {
  return cn(
    "inline-flex h-9 shrink-0 items-center gap-1 rounded-[4px] border-2 px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--game-gold)]",
    active
      ? "border-[var(--game-gold)] text-[var(--game-gold)]"
      : "border-[var(--game-line)]/60 text-[var(--game-line)] hover:text-[var(--game-gold)]",
  );
}

export function FilteredEntryLedger({
  entries,
  weather,
}: {
  entries: EntriesModel.Item[];
  weather: Record<string, WeatherKind>;
}) {
  const [kind, setKind] = useState<KindFilter>("all");
  const [categoryCode, setCategoryCode] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);

  const countOf = (value: KindFilter) =>
    value === "all"
      ? entries.length
      : entries.filter((entry) => entry.kind === value).length;
  const categories = [
    ...new Map(
      entries
        .filter((entry) => entry.kind === "expense")
        .map((entry) => [entry.categoryCode, entry.category]),
    ),
  ].sort(([a], [b]) => a.localeCompare(b));
  const incomePlatforms = platforms.filter((value) =>
    entries.some(
      (entry) =>
        entry.kind === "income" && (entry.platform ?? "uber") === value,
    ),
  );
  const visible = entries.filter(
    (entry) =>
      (kind === "all" || entry.kind === kind) &&
      (categoryCode === null || entry.categoryCode === categoryCode) &&
      (platform === null || (entry.platform ?? "uber") === platform),
  );
  const selectKind = (value: KindFilter) => {
    setKind(value);
    setCategoryCode(null);
    setPlatform(null);
  };
  const emptyText =
    kindTabs.find((tab) => tab.value === kind)?.empty ?? kindTabs[0].empty;

  return (
    <div className="space-y-3">
      <fieldset aria-label="しぼりこみ" className="m-0 flex gap-2 border-0 p-0">
        {kindTabs.map((tab) => (
          <button
            aria-label={`${tab.label} ${countOf(tab.value)}`}
            aria-pressed={kind === tab.value}
            className={chipClass(kind === tab.value)}
            key={tab.value}
            onClick={() => selectKind(tab.value)}
            type="button"
          >
            {tab.label}
            <span className="font-mono text-xs opacity-70">
              {countOf(tab.value)}
            </span>
          </button>
        ))}
      </fieldset>

      {kind === "expense" && categories.length > 0 ? (
        <fieldset
          aria-label="かもく"
          className="-mx-1 m-0 flex gap-2 overflow-x-auto border-0 px-1 pb-1"
        >
          <button
            aria-pressed={categoryCode === null}
            className={chipClass(categoryCode === null)}
            onClick={() => setCategoryCode(null)}
            type="button"
          >
            ぜんぶ
          </button>
          {categories.map(([code, name]) => (
            <button
              aria-pressed={categoryCode === code}
              className={chipClass(categoryCode === code)}
              key={code}
              onClick={() => setCategoryCode(code)}
              type="button"
            >
              {name}
            </button>
          ))}
        </fieldset>
      ) : null}

      {kind === "income" && incomePlatforms.length > 1 ? (
        <fieldset
          aria-label="サービス"
          className="-mx-1 m-0 flex gap-2 overflow-x-auto border-0 px-1 pb-1"
        >
          <button
            aria-pressed={platform === null}
            className={chipClass(platform === null)}
            onClick={() => setPlatform(null)}
            type="button"
          >
            ぜんぶ
          </button>
          {incomePlatforms.map((value) => (
            <button
              aria-pressed={platform === value}
              className={chipClass(platform === value)}
              key={value}
              onClick={() => setPlatform(value)}
              type="button"
            >
              {platformLabel[value]}
            </button>
          ))}
        </fieldset>
      ) : null}

      <EntryLedger
        emptyText={emptyText}
        entries={visible}
        title="まいにちの とりひき"
        weather={weather}
      />
    </div>
  );
}
