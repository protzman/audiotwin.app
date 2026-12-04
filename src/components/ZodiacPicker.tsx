import { useId, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandItem, CommandList } from "@/components/ui/command";
import { ZODIAC, ZODIAC_SYMBOL, type Zodiac } from "@/lib/match/fields";
import { t } from "@/lib/i18n";

/** Star-sign dropdown built like CityPicker (Popover + Command) so both pickers match. */
export default function ZodiacPicker({
  label,
  value,
  invalid,
  onChange,
}: {
  label: string;
  value?: string;
  invalid?: boolean;
  onChange: (v: Zodiac) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const current = ZODIAC.find((z) => z === value);
  return (
    <div className="grid gap-2">
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-controls={`${id}-list`}
              aria-labelledby={`${id}-label ${id}`}
              aria-invalid={invalid || undefined}
              variant="outline"
              className="min-h-12 w-full justify-between text-left"
            />
          }
        >
          <span className={current ? "truncate" : "truncate text-muted-foreground"}>
            {current ? `${ZODIAC_SYMBOL[current]} ${t.zodiac[current]}` : t.zodiacPicker.pick}
          </span>
          <ChevronsUpDown className="shrink-0 opacity-50" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--anchor-width) min-w-48 max-w-[calc(100vw-2rem)] p-0"
        >
          <Command>
            <CommandList id={`${id}-list`} className="max-h-72">
              {ZODIAC.map((z) => (
                <CommandItem
                  key={z}
                  value={z}
                  data-checked={value === z}
                  className="min-h-11 cursor-pointer"
                  onSelect={() => {
                    onChange(z);
                    setOpen(false);
                  }}
                >
                  <span className="w-5 text-center">{ZODIAC_SYMBOL[z]}</span>
                  {t.zodiac[z]}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
