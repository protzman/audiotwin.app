import type { ReactNode } from "react";
import { Link } from "react-router";
import { Share2 } from "lucide-react";
import { useStageMap, type StageMap } from "@/components/map/MapStage";
import TipLink from "@/components/TipLink";
import { Button } from "@/components/ui/button";
import AccountButton from "@/components/AccountButton";
import Logo from "@/components/Logo";
import { cn } from "@/lib/utils";
import { openConsentSettings } from "@/lib/consent";
import { shareSite } from "@/lib/share";
import { useAppHeight } from "@/lib/useAppHeight";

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
            className="flex items-center gap-2 font-mono text-lg font-bold tracking-tight"
          >
            <Logo />
            <span>
              audio<span className="text-primary">twin</span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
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
          <Button
            type="button"
            onClick={() => void shareSite()}
            className="mb-5 h-11 rounded-full px-6 font-bold"
          >
            <Share2 aria-hidden="true" /> Share AudioTwin
          </Button>
          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link to="/faq" className="hover:text-foreground">
              FAQ
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <button type="button" onClick={openConsentSettings} className="hover:text-foreground">
              Cookie settings
            </button>
            <TipLink variant="text" />
          </nav>
        </footer>
      )}
    </div>
  );
}
