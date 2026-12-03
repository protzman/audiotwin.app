import LanguageButton from "@/components/LanguageButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LOCALES, LOCALE_NAMES, locale, setLocale, type Locale } from "@/lib/i18n";

/** Globe button with a menu of languages; picking one reloads the app in it. */
export default function LanguageMenu({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <LanguageButton />
      </DropdownMenuTrigger>
      {/* Frosted glass over the page behind it. */}
      <DropdownMenuContent
        side="top"
        align="center"
        className="w-40 bg-zinc-950/55 ring-white/10 shadow-xl shadow-black/30 backdrop-blur-xl backdrop-saturate-150"
      >
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(next) => next !== locale && setLocale(next as Locale)}
        >
          {LOCALES.map((l) => (
            <DropdownMenuRadioItem key={l} value={l} lang={l}>
              {LOCALE_NAMES[l]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
