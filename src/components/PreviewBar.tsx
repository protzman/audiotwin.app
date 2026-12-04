import {
  PREVIEW,
  previewConflict,
  previewDemoMatch,
  previewReset,
  previewSignOut,
  previewTwinJoins,
} from "@/lib/preview";
import { SCENARIOS, previewScenario, type Scenario } from "@/lib/previewScenarios";

// `?state=full` (or any scenario id) loads that scenario and opens the given path, e.g.
// /chat?preview&state=full — a direct link to a filled-out inbox.
// `?bar=off` hides this bar for the rest of the tab (clean screenshots); `?bar=on` brings it back.
if (PREVIEW) {
  const bar = new URLSearchParams(location.search).get("bar");
  if (bar) sessionStorage.setItem("preview-bar", bar);
}

if (PREVIEW) {
  const params = new URLSearchParams(location.search);
  const s = params.get("state") as Scenario | null;
  if (s && s in SCENARIOS) void previewScenario(s).then(() => location.replace(location.pathname));
}

/** DEV-only floating controls for preview mode. */
export default function PreviewBar() {
  if (!PREVIEW || sessionStorage.getItem("preview-bar") === "off") return null;
  const btn = "rounded-full px-2.5 py-1 hover:bg-white/10 active:bg-white/20 whitespace-nowrap";
  return (
    <div className="fixed top-2 left-1/2 z-50 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-amber-400/40 bg-black/85 px-2 py-1 font-mono text-[11px] text-amber-200 shadow-lg backdrop-blur">
      <span className="px-1.5 font-bold text-amber-400">PREVIEW</span>
      <button
        className={btn}
        onClick={() => void previewDemoMatch().then((k) => location.assign(`/twin/${k}`))}
      >
        demo match
      </button>
      <select
        aria-label="Preview scenario"
        className="max-w-28 rounded-full bg-transparent px-1.5 py-1 hover:bg-white/10"
        value=""
        onChange={(e) => {
          const s = e.target.value as Scenario;
          if (s) void previewScenario(s).then(() => location.assign("/me"));
        }}
      >
        <option value="">states…</option>
        {Object.entries(SCENARIOS).map(([id, label]) => (
          <option key={id} value={id} className="bg-zinc-900">
            {label}
          </option>
        ))}
      </select>
      <button className={btn} onClick={previewTwinJoins}>
        twin joins
      </button>
      <button className={btn} onClick={previewConflict}>
        conflict
      </button>
      <button
        className={btn}
        onClick={() => {
          previewReset();
          location.assign("/submit");
        }}
      >
        reset
      </button>
      <button
        className={btn}
        onClick={() => {
          previewSignOut();
          location.assign("/?preview=off");
        }}
      >
        exit
      </button>
    </div>
  );
}
