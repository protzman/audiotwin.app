import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { t } from "@/lib/i18n";

/** Bump when the announcement changes, so people who closed the old one see the new one. */
const KEY = "audiotwin-banner:taste-v1";

const noop = () => () => {};

/** Thin, dismissible announcement above the header. */
export default function NewsBanner() {
  // Prerendered pages have no localStorage: the server snapshot hides the banner, and the
  // browser shows it after hydration unless it was closed.
  const stored = useSyncExternalStore(
    noop,
    () => localStorage.getItem(KEY),
    () => "closed",
  );
  const [closed, setClosed] = useState(false);
  if (closed || stored === "closed") return null;
  return (
    <div className="relative z-50 bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground">
      <p className="mx-auto flex max-w-5xl items-center justify-center gap-x-2 py-1.5 pr-10 pl-4 text-center text-xs font-semibold sm:text-sm">
        <span>
          {t.banner.taste}{" "}
          {/* Phones: one line only, so the second sentence waits for wider screens. */}
          <span className="hidden sm:inline">{t.banner.tasteMore} </span>
          <Link to="/taste" className="whitespace-nowrap underline underline-offset-2">
            {t.banner.try}
          </Link>
        </span>
      </p>
      <button
        type="button"
        aria-label={t.banner.dismiss}
        className="absolute right-1 bottom-0 flex size-8 items-center justify-center rounded-full hover:bg-black/10"
        onClick={() => {
          localStorage.setItem(KEY, "closed");
          setClosed(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
