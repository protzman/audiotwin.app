import { useId, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { loadCities, searchCities } from "@/lib/cities";
import type { City } from "@/lib/match/schema";

function flag(cc: string) {
  return /^[a-z]{2}$/i.test(cc)
    ? String.fromCodePoint(
        cc.toUpperCase().charCodeAt(0) + 127397,
        cc.toUpperCase().charCodeAt(1) + 127397,
      )
    : "";
}
export default function CityPicker({
  value,
  onChange,
  placeholder = "Choose a city",
  label = "City",
}: {
  value?: City;
  onChange: (c: City) => void;
  placeholder?: string;
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function load() {
    setLoading(true);
    setError(false);
    try {
      setCities(await loadCities());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  function changeOpen(next: boolean) {
    setOpen(next);
    if (next && !cities.length && !loading) void load();
    if (!next) setQuery("");
  }
  const results = searchCities(query, cities);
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
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder="City or city, country"
              value={query}
              onValueChange={setQuery}
            />
            <CommandList id={`${id}-list`}>
              {loading ? (
                <p role="status" className="p-4 text-sm text-muted-foreground">
                  Loading cities…
                </p>
              ) : error ? (
                <div className="p-4 text-sm">
                  <p role="alert">Couldn't load cities.</p>
                  <Button className="mt-2 min-h-11" onClick={() => void load()}>
                    Try again
                  </Button>
                </div>
              ) : !query.trim() ? (
                <p role="status" className="p-4 text-sm text-muted-foreground">
                  Start typing a city
                </p>
              ) : !results.length ? (
                <p role="status" className="p-4 text-sm text-muted-foreground">
                  No match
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
                    <span className="min-w-0 flex-1 truncate">{city.name}</span>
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
