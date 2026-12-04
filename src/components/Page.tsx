import type { ReactNode } from "react";
import { Link } from "react-router";
import { useStageMap, type StageMap } from "@/components/map/MapStage";
import TipLink from "@/components/TipLink";
import AccountButton from "@/components/AccountButton";
import Logo from "@/components/Logo";
import LanguagePicker from "@/components/LanguagePicker";
import NewsBanner from "@/components/NewsBanner";
import { cn } from "@/lib/utils";
import { openConsentSettings } from "@/lib/consent";
import { useAppHeight } from "@/lib/useAppHeight";
import { t } from "@/lib/i18n";

/** Shared page shell: header, footer; describes what the persistent background globe shows. */
export default function Page({
  children,
  map = { state: "idle" },
  center,
  wide,
  bare,
}: {
  children: ReactNode;
  /** What the background globe shows. "keep" (loading states) leaves it untouched. */
  map?: StageMap | "keep";
  center?: boolean;
  wide?: boolean;
  /** Full-screen layout without footer (chat): pinned to the visible viewport, edge-to-edge on phones. */
  bare?: boolean;
}) {
  useAppHeight(!!bare);
  useStageMap(map === "keep" ? null : map);
  return (
    <div
      className={cn(
        "relative isolate flex flex-col text-foreground",
        bare
          ? "fixed inset-x-0 top-(--app-top,0px) h-(--app-h,100dvh) overflow-hidden"
          : "min-h-dvh",
      )}
    >
      {/* Chat pages are pinned to the viewport, so the announcement skips them. */}
      {!bare && <NewsBanner />}
      {/* The glass bar spans the screen; its contents line up with the page content below. */}
      <header className="sticky top-0 z-40 bg-transparent pt-[max(1rem,env(safe-area-inset-top))] pb-2 backdrop-blur-md">
        <div
          className={cn(
            "mx-auto flex w-full items-center justify-between px-5",
            wide ? "max-w-5xl" : "max-w-lg",
          )}
        >
          <Link
            to="/"
            aria-label={t.header.home}
            className="flex items-center gap-2 font-mono text-lg font-bold tracking-tight"
          >
            <Logo />
            <span>
              audio<span className="text-primary">twin</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <AccountButton />
            <TipLink />
          </div>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto flex w-full flex-1 flex-col",
          bare ? "px-0 md:px-5" : "px-5",
          wide ? "max-w-5xl" : "max-w-lg",
          center && "items-center justify-center text-center",
          bare && "min-h-0",
        )}
      >
        {children}
      </main>

      {!bare && (
        <footer className="px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground">
          <nav className="flex flex-wrap justify-center gap-x-3.5 gap-y-2 whitespace-nowrap">
            <LanguagePicker />
            <Link to="/faq" className="hover:text-foreground">
              {t.footer.faq}
            </Link>
            <Link to="/safety" className="hover:text-foreground">
              {t.footer.safety}
            </Link>
            <Link to="/compare" className="hover:text-foreground">
              {t.footer.compare}
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              {t.footer.privacy}
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              {t.footer.terms}
            </Link>
            <button type="button" onClick={openConsentSettings} className="hover:text-foreground">
              {t.footer.cookieSettings}
            </button>
          </nav>
        </footer>
      )}
    </div>
  );
}
