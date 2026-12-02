import {
  PREVIEW,
  previewConflict,
  previewDemoMatch,
  previewReset,
  previewSignOut,
  previewTwinJoins,
} from "@/lib/preview";

/** DEV-only floating controls for preview mode. */
export default function PreviewBar() {
  if (!PREVIEW) return null;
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
