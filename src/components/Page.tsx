import type { ReactNode } from "react";
import { Link } from "react-router";
import { Share2 } from "lucide-react";
import DitherMap from "@/components/map/DitherMap";
import TipLink from "@/components/TipLink";
import AccountMenu from "@/components/AccountMenu";
import { cn } from "@/lib/utils";
import { openConsentSettings } from "@/lib/consent";
import { shareSite } from "@/lib/share";
import { useAppHeight } from "@/lib/useAppHeight";
import type { City } from "@/lib/match/schema";

type MapProps = {
  state: "idle" | "waiting" | "connected";
  self?: City;
  twin?: City;
};

const point = (c?: City) => (c ? { lat: c.lat, lng: c.lng, label: c.name } : undefined);

/** Shared page shell: dithered map background, header, footer. */
export default function Page({
  children,
  map = { state: "idle" },
  center,
  wide,
  bare,
}: {
  children: ReactNode;
  map?: MapProps;
  center?: boolean;
  wide?: boolean;
  /** Full-screen layout without footer (chat): pinned to the visible viewport, edge-to-edge on phones. */
  bare?: boolean;
}) {
  useAppHeight(!!bare);
  return (
    <div
      className={cn(
        "relative isolate flex flex-col text-foreground",
        bare
          ? "fixed inset-x-0 top-(--app-top,0px) h-(--app-h,100dvh) overflow-hidden"
          : "min-h-dvh",
      )}
    >
      <div className="fixed inset-0 -z-10 bg-background">
        <DitherMap state={map.state} self={point(map.self)} twin={point(map.twin)} />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background/90" />
      </div>

      <header className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Link to="/" className="font-mono text-lg font-bold tracking-tight">
          audio<span className="text-primary">twin</span>
        </Link>
        <div className="flex items-center gap-1">
          <TipLink />
          <AccountMenu />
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
          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2">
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
          <button
            type="button"
            onClick={() => void shareSite()}
            className="mt-3 inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <Share2 className="size-3.5" aria-hidden="true" /> Share AudioTwin
          </button>
          <p className="mt-2">Not affiliated with Spotify.</p>
        </footer>
      )}
    </div>
  );
}
