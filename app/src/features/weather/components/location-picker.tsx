"use client";

import type { Place } from "@server/modules/weather/open-meteo";
import { Loader2, MapPin, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LocationPicker() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = name.trim();
    if (!query || busy) {
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(
        `/api/weather/places?name=${encodeURIComponent(query)}`,
        { credentials: "include" },
      );
      if (!response.ok) {
        throw new Error();
      }
      const body: { places: Place[] } = await response.json();
      setPlaces(body.places);
    } catch {
      toast.error("ちめいを さがせなかった…");
    } finally {
      setBusy(false);
    }
  };

  const handleSelect = async (place: Place) => {
    if (busy) {
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/weather/location", {
        method: "PUT",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: place.name,
          latitude: place.latitude,
          longitude: place.longitude,
        }),
      });
      if (!response.ok) {
        throw new Error();
      }
      toast.success(`${place.name}を エリアに した！`);
      setPlaces(null);
      setName("");
      router.refresh();
    } catch {
      toast.error("エリアを セーブできなかった…");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <form className="flex gap-2" onSubmit={handleSearch}>
        <Input
          aria-label="ちめい"
          className="h-11"
          maxLength={50}
          onChange={(event) => setName(event.target.value)}
          placeholder="れい：しぶや、うめだ"
          value={name}
        />
        <Button
          aria-label="さがす"
          className="h-11 shrink-0"
          disabled={busy}
          type="submit"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
        </Button>
      </form>
      {places ? (
        places.length > 0 ? (
          <div className="space-y-1">
            {places.map((place) => (
              <button
                className="flex w-full items-center gap-2 rounded-[4px] border-2 border-[var(--game-line)]/40 px-3 py-2 text-left text-sm transition hover:border-[var(--game-gold)] hover:text-[var(--game-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--game-gold)] disabled:opacity-50"
                disabled={busy}
                key={`${place.latitude},${place.longitude}`}
                onClick={() => handleSelect(place)}
                type="button"
              >
                <MapPin className="size-4 shrink-0" />
                <span>{place.name}</span>
                <span className="text-xs text-[var(--game-sub)]">
                  {place.label}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-sm text-[var(--game-sub)]">
            みつからなかった…
          </div>
        )
      ) : null}
    </div>
  );
}
