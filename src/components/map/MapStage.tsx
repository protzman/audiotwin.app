import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { Outlet } from "react-router";
import type { City } from "@/lib/match/schema";
import { RouteSeo } from "@/lib/seo";

/**
 * One persistent background globe for the whole app. Pages describe the map they want and the
 * single canvas updates in place, so route changes and loading states don't tear down and
 * rebuild the globe (which caused flashing/jumping between pages).
 */
export type StageMap = { state: "idle" | "waiting" | "connected"; self?: City; twin?: City };

let current: StageMap = { state: "idle" };
let currentKey = keyOf(current);
const listeners = new Set<() => void>();

function keyOf(m: StageMap) {
  const p = (c?: City) => (c ? `${c.lat},${c.lng},${c.name}` : "");
  return `${m.state}|${p(m.self)}|${p(m.twin)}`;
}

/** Ask the background globe to show this state. Pass null to leave it as it is. */
export function useStageMap(map: StageMap | null) {
  const key = map ? keyOf(map) : null;
  useEffect(() => {
    if (!map || key === currentKey) return;
    current = map;
    currentKey = key!;
    listeners.forEach((l) => l());
    // map is captured by key; re-run only when the described map actually changes
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// The globe (d3-geo, topojson, the world map data and the dithering) is decorative, so it loads
// after the page has painted instead of holding up the headline.
const loadMap = () => import("@/components/map/DitherMap");
const DitherMap = lazy(loadMap);

function useAfterFirstPaint() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const go = () => void loadMap().then(() => setReady(true));
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(go, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(go, 300);
    return () => clearTimeout(id);
  }, []);
  return ready;
}

const point = (c?: City) => (c ? { lat: c.lat, lng: c.lng, label: c.name } : undefined);

function BackgroundMap() {
  const map = useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );
  const ready = useAfterFirstPaint();
  return (
    <div className="fixed inset-0 -z-10 bg-background">
      {ready && (
        <Suspense>
          <div className="absolute inset-0 animate-in duration-700 fade-in">
            <DitherMap state={map.state} self={point(map.self)} twin={point(map.twin)} />
          </div>
        </Suspense>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background/90" />
    </div>
  );
}

/** Root layout route: the persistent globe behind every page. */
export function MapStageLayout() {
  return (
    <>
      <RouteSeo />
      <BackgroundMap />
      <Outlet />
    </>
  );
}
