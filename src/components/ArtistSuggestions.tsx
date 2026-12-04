import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { suggestArtist } from "@/lib/match/suggest";
import { track } from "@/lib/analytics";
import { t } from "@/lib/i18n";

/** Reusable spelling suggestions for individual artists, including each song credit. */
export default function ArtistSuggestions<K extends string>({
  artists,
  onPick,
}: {
  artists: { id: K; value: string }[];
  onPick: (id: K, name: string) => void;
}) {
  const suggestions = useMemo(
    () => artists.map(({ id, value }) => ({ id, name: suggestArtist(value) })),
    [artists],
  );
  if (!suggestions.some(({ name }) => name)) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {suggestions.map(
        ({ id, name }) =>
          name && (
            <Button
              key={id}
              type="button"
              variant="outline"
              size="sm"
              className="h-auto min-h-11 max-w-full rounded-full border-primary text-wrap text-primary"
              onClick={() => {
                onPick(id, name);
                track("artist_suggestion");
              }}
            >
              {t.submit.didYouMean(name)}
            </Button>
          ),
      )}
    </div>
  );
}
