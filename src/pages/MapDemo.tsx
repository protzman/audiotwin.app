import { useState } from "react";
import DitherMap, { type DitherMapProps } from "@/components/map/DitherMap";

export default function MapDemo() {
  const [state, setState] = useState<DitherMapProps["state"]>("idle");
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-[#05070a] text-white">
      <DitherMap
        self={{ lat: 30.27, lng: -97.74, label: "Austin" }}
        twin={{ lat: 38.72, lng: -9.14, label: "Lisbon" }}
        state={state}
      />
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-5xl flex-col justify-between gap-8 p-6 sm:p-10">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-lime-300">
            AudioTwin / Map lab
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">
            Same sound.
            <br />
            Another world.
          </h1>
          <p className="mt-4 max-w-sm text-sm text-white/60">
            Austin ↔ Lisbon · Your connection, across the noise.
          </p>
        </header>
        <section
          aria-label="Map preview controls"
          className="rounded-2xl border border-white/15 bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="flex flex-wrap gap-2">
            {(["idle", "waiting", "connected"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={state === value}
                onClick={() => setState(value)}
                className={`min-h-12 flex-1 rounded-xl border px-4 text-sm capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300 ${state === value ? "border-lime-300 bg-lime-300 text-black" : "border-white/20 text-white hover:bg-white/10"}`}
              >
                {value}
              </button>
            ))}
          </div>
          <p role="status" className="mt-3 text-xs text-white/60">
            {state === "idle"
              ? "The world is listening."
              : state === "waiting"
                ? "Searching for your twin…"
                : "Your audio twin is connected."}
          </p>
        </section>
      </div>
    </main>
  );
}
