import { useEffect, useId, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { loadChunkFor, searchCities, type CityHit } from "@/lib/cities";
import type { City } from "@/lib/match/schema";
import { t } from "@/lib/i18n";

function flag(cc: string) {
  return /^[a-z]{2}$/i.test(cc)
    ? String.fromCodePoint(
        cc.toUpperCase().charCodeAt(0) + 127397,
        cc.toUpperCase().charCodeAt(1) + 127397,
      )
    : "";
}

type Status = "idle" | "short" | "loading" | "ready" | "error";

/** Debounced, prefix-chunked city search. Only the file for the typed prefix is downloaded. */
function useCitySearch(query: string) {
  const [state, setState] = useState<{ q: string; status: Status; results: CityHit[] }>({
    q: "",
    status: "idle",
    results: [],
  });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!query.trim()) return;
    let cancelled = false;
    const t = setTimeout(() => {
      setState((s) => ({ ...s, q: query, status: "loading" }));
      loadChunkFor(query)
        .then((entries) => {
          if (cancelled) return;
          if (!entries) setState({ q: query, status: "short", results: [] });
          else setState({ q: query, status: "ready", results: searchCities(query, entries) });
        })
        .catch(() => !cancelled && setState({ q: query, status: "error", results: [] }));
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, retry]);

  if (!query.trim()) return { status: "idle" as Status, results: [], retry: () => {} };
  // Keep showing the previous results while the next chunk loads.
  return { ...state, retry: () => setRetry((n) => n + 1) };
}

export default function CityPicker({
  value,
  onChange,
  placeholder = t.cityPicker.placeholder,
  label = t.cityPicker.label,
}: {
  value?: City;
  onChange: (c: City) => void;
  placeholder?: string;
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { status, results, retry } = useCitySearch(query);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  const message =
    status === "idle"
      ? t.cityPicker.startTyping
      : status === "short"
        ? t.cityPicker.keepTyping
        : status === "loading" && !results.length
          ? t.cityPicker.searching
          : status === "ready" && !results.length
            ? t.cityPicker.noMatch
            : null;

  return (
    <div className="grid gap-2">
      <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-labelledby={`${id}-label ${id}`}
            variant="outline"
            className="min-h-12 w-full justify-between text-left"
          >
            <span className="truncate">
              {value ? `${value.name} ${flag(value.cc)} ${value.cc}` : placeholder}
            </span>
            <ChevronsUpDown className="shrink-0 opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] p-0"
        >
          <Command shouldFilter={false}>
            <CommandInput
              aria-label={t.cityPicker.search(label)}
              placeholder={t.cityPicker.searchPlaceholder}
              value={query}
              onValueChange={setQuery}
            />
            <CommandList id={`${id}-list`}>
              {status === "error" ? (
                <div className="p-4 text-sm">
                  <p role="alert">{t.cityPicker.loadFailed}</p>
                  <Button className="mt-2 min-h-11" onClick={retry}>
                    {t.common.tryAgain}
                  </Button>
                </div>
              ) : message ? (
                <p role="status" className="p-4 text-sm text-muted-foreground">
                  {message}
                </p>
              ) : (
                results.map((city) => (
                  <CommandItem
                    key={city.id}
                    value={String(city.id)}
                    data-checked={value?.id === city.id}
                    className="min-h-12 cursor-pointer"
                    onSelect={() => {
                      const { id: cityId, name, cc, lat, lng } = city;
                      onChange({ id: cityId, name, cc, lat, lng });
                      changeOpen(false);
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {city.name}
                      {city.matched && (
                        <span className="text-muted-foreground"> ({city.matched})</span>
                      )}
                      {city.region && (
                        <span className="text-muted-foreground">, {city.region}</span>
                      )}
                    </span>
                    <span className="text-muted-foreground">
                      {flag(city.cc)} {city.cc}
                    </span>
                  </CommandItem>
                ))
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
