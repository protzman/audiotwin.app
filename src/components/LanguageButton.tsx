import type { ComponentProps } from "react";
import { Globe } from "lucide-react";
import { LOCALE_NAMES, locale, t } from "@/lib/i18n";

/**
 * The footer language link: a globe and the current language ("Español"), styled like the
 * other footer links. Used by LanguageMenu and by LanguagePicker's stand-in while it loads.
 */
export default function LanguageButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      title={t.header.language}
      className="inline-flex items-center gap-1 hover:text-foreground data-[state=open]:text-foreground"
      {...props}
    >
      <Globe className="size-3" aria-hidden="true" />
      {LOCALE_NAMES[locale]}
    </button>
  );
}
