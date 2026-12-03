import { useEffect, useRef } from "react";
import { geoDistance, geoEqualEarth, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import countries from "world-atlas/countries-110m.json";
import { cn } from "@/lib/utils";
import { ditherToTwoTone, greatCirclePoints } from "./dither";

type Location = { lat: number; lng: number; label?: string };
export type DitherMapProps = {
  self?: Location;
  twin?: Location;
  state: "idle" | "waiting" | "connected";
  className?: string;
};

const topology = countries as unknown as Parameters<typeof feature>[0];
const land = feature(topology, "countries");
const coordinate = (point: Location): [number, number] => [point.lng, point.lat];

export default function DitherMap({ self, twin, state, className }: DitherMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selfLat = self?.lat;
  const selfLng = self?.lng;
  const selfLabel = self?.label;
  const twinLat = twin?.lat;
  const twinLng = twin?.lng;
  const twinLabel = twin?.label;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const buffer = document.createElement("canvas");
    const low = buffer.getContext("2d", { willReadFrequently: true });
    if (!low) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const a: Location | undefined =
      selfLat !== undefined && selfLng !== undefined
        ? { lat: selfLat, lng: selfLng, label: selfLabel }
        : undefined;
    const b: Location | undefined =
      twinLat !== undefined && twinLng !== undefined
        ? { lat: twinLat, lng: twinLng, label: twinLabel }
        : undefined;
    const center =
      a && b
        ? geoInterpolate(coordinate(a), coordinate(b))(0.5)
        : a
          ? coordinate(a)
          : b
            ? coordinate(b)
            : [0, 15];
    const route = a && b ? greatCirclePoints(coordinate(a), coordinate(b), 129) : [];
    let width = 0;
    let height = 0;
    let headerBottom = 0;
    let frame = 0;
    let elapsed = 0;
    let previous: number | undefined;
    let cachedStep = NaN;
    const green = state === "connected";
    const accent = green ? "#b5ff63" : "#c6a0ff";

    function draw() {
      if (!canvas || !ctx || !low || !width || !height) return;
      // Always a globe. On phones it sits at the top (under the header) so page text
      // can flow beneath it instead of covering it; see Landing's top padding.
      const globe = true;
      const mobile = width < 640;
      const drift = motion.matches
        ? 0
        : a || b
          ? Math.sin(elapsed / 18000) * 5
          : (elapsed / 1000) * 2.5;
      const step = Math.round(drift / 0.75) * 0.75;
      // On phones the page text covers the lower half of the globe, so look a little south of the
      // route: that raises both cities and the arc into the visible top part.
      const tilt = mobile && a && b ? 20 : 0;
      const projection = (globe ? geoOrthographic() : geoEqualEarth()).rotate([
        -center[0] + step,
        globe ? -(center[1] - tilt) : 0,
      ]);
      if (mobile) {
        // Big globe (wider than the screen, like desktop) whose top half shows above the text.
        // Keep in sync with the landing page's top padding.
        const d = Math.min(width * 1.25, height * 0.7);
        // Just below the sticky header (its height includes the phone's safe area).
        const top = Math.max(56, headerBottom + 8);
        projection.fitExtent(
          [
            [(width - d) / 2, top],
            [(width + d) / 2, top + d],
          ],
          { type: "Sphere" },
        );
      } else
        projection.fitExtent(
          [
            [width * 0.07, height * 0.12],
            [width * 0.93, height * 0.88],
          ],
          { type: "Sphere" },
        );
      if (step !== cachedStep) {
        const ratio = buffer.width / width;
        low.setTransform(ratio, 0, 0, ratio, 0, 0);
        low.clearRect(0, 0, width, height);
        low.fillStyle = "#686868";
        low.beginPath();
        geoPath(projection, low)(land);
        low.fill();
        low.setTransform(1, 0, 0, 1, 0, 0);
        const pixels = low.getImageData(0, 0, buffer.width, buffer.height);
        pixels.data.set(
          ditherToTwoTone(
            pixels.data,
            buffer.width,
            buffer.height,
            green ? [38, 74, 40] : [62, 43, 87],
            [5, 7, 10],
            1,
          ),
        );
        low.putImageData(pixels, 0, 0);
        cachedStep = step;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#05070a";
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buffer, 0, 0, width, height);
      const visible = (point: [number, number]) =>
        !globe ||
        geoDistance(point, [-projection.rotate()[0], -projection.rotate()[1]]) <
          Math.PI / 2 - 0.005;
      // Globe outline: a faint green light travelling slowly around the rim.
      if (globe) {
        const [gx, gy] = projection.translate();
        const radius = projection.scale();
        ctx.save();
        const outline = () => {
          ctx.beginPath();
          ctx.arc(gx, gy, radius, 0, Math.PI * 2);
          ctx.stroke();
        };
        if (motion.matches || !("createConicGradient" in ctx)) {
          ctx.lineWidth = 1;
          ctx.strokeStyle = "rgba(181, 255, 63, 0.25)";
          outline();
        } else {
          // One slow lap every 14s: a wide, soft glow pass, then a 1px core on top.
          const turn = ((elapsed % 14000) / 14000) * Math.PI * 2;
          const ring = (peak: number) => {
            const g = ctx.createConicGradient(turn - Math.PI / 2, gx, gy);
            g.addColorStop(0, "rgba(181, 255, 63, 0)");
            g.addColorStop(200 / 360, "rgba(181, 255, 63, 0)");
            g.addColorStop(290 / 360, `rgba(181, 255, 63, ${peak * 0.35})`);
            g.addColorStop(350 / 360, `rgba(181, 255, 63, ${peak})`);
            g.addColorStop(1, "rgba(181, 255, 63, 0)");
            return g;
          };
          // Halo like the header Tip button's: a blurred copy of the light, about half strength.
          ctx.lineWidth = 6;
          ctx.strokeStyle = ring(0.4);
          ctx.shadowColor = "#b5ff3f";
          ctx.shadowBlur = 22;
          outline();
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1;
          ctx.strokeStyle = ring(0.55);
          outline();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      ctx.lineWidth = 1;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10;
      if (state !== "idle" && route.length) {
        // Bow the route upward on screen so it reads as an arc even when the two cities sit near
        // the middle of the globe (where a real 3D lift would barely show). Height scales with the
        // on-screen distance between the cities.
        const ends = [route[0], route[route.length - 1]].map((pt) => projection(pt) ?? [0, 0]);
        const dx = ends[1][0] - ends[0][0];
        const dy = ends[1][1] - ends[0][1];
        const chord = Math.hypot(dx, dy) || 1;
        let nx = -dy / chord;
        let ny = dx / chord;
        if (ny > 0) [nx, ny] = [-nx, -ny]; // always bow upward
        const bow = Math.min(Math.max(chord * 0.2, 18), Math.min(width, height) * 0.16);
        const view: [number, number] = [-projection.rotate()[0], -projection.rotate()[1]];
        const lifted = route.map((pt, i) => {
          const lift = bow * Math.sin((Math.PI * i) / (route.length - 1));
          const [px, py] = projection(pt) ?? [0, 0];
          return {
            x: px + nx * lift,
            y: py + ny * lift,
            show: geoDistance(pt, view) < Math.PI / 2 - 0.005,
          };
        });
        /** Stroke the arc from 0 to `until` (0..1) as one path, breaking where it's hidden. */
        const strokeArc = (until: number) => {
          const last = Math.max(1, Math.round(until * (lifted.length - 1)));
          ctx.beginPath();
          let pen = false;
          for (let i = 0; i <= last; i++) {
            const q = lifted[i];
            if (!q.show) {
              pen = false;
              continue;
            }
            if (pen) ctx.lineTo(q.x, q.y);
            else ctx.moveTo(q.x, q.y);
            pen = true;
          }
          ctx.stroke();
        };
        const dot = (q: { x: number; y: number; show: boolean }) => {
          if (!q.show) return;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 3, 0, Math.PI * 2);
          ctx.fill();
        };
        if (state === "waiting") {
          // The whole arc, dashes flowing toward the twin. Nothing resets, so nothing jumps.
          ctx.setLineDash([6, 8]);
          ctx.lineDashOffset = motion.matches ? 0 : -elapsed / 90;
          ctx.globalAlpha = 0.9;
          strokeArc(1);
        } else {
          const progress = motion.matches ? 1 : Math.min(elapsed / 1600, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          strokeArc(eased);
          if (progress < 1) dot(lifted[Math.round(eased * (lifted.length - 1))]);
          else if (!motion.matches) {
            const loop = (elapsed % 2600) / 2600;
            const along = loop < 0.5 ? 2 * loop * loop : 1 - Math.pow(-2 * loop + 2, 2) / 2;
            dot(lifted[Math.round(along * (lifted.length - 1))]);
          }
        }
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (state !== "idle") {
        [a, b].forEach((point, index) => {
          if (!point || !visible(coordinate(point))) return;
          const p = projection(coordinate(point));
          if (!p) return;
          const [x, y] = p;
          // The city itself: a small, still dot in the arc's colour.
          ctx.fillStyle = accent;
          ctx.shadowColor = accent;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          if (point.label) {
            // A badge beside the city with a status dot: green when that person is here (me,
            // always; my twin once matched), red when they're not yet.
            const online = index === 0 || state === "connected";
            const text = point.label.slice(0, 40);
            ctx.font = "500 11px system-ui, sans-serif";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            const padX = 8;
            const dotSize = 6;
            const gap = 6;
            const h = 22;
            const w = padX + dotSize + gap + ctx.measureText(text).width + padX;
            // Directly right of the dot, centred on it; flip to the left only if it would run off.
            const fits = x + 10 + w <= width - 8;
            const bx = Math.max(8, fits ? x + 10 : x - 10 - w);
            const by = Math.max(8, Math.min(height - h - 8, y - h / 2));
            ctx.beginPath();
            ctx.roundRect(bx + 0.5, by + 0.5, w - 1, h - 1, (h - 1) / 2);
            ctx.fillStyle = "rgba(5, 7, 10, 0.75)";
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = accent;
            ctx.globalAlpha = 0.3;
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.fillStyle = online ? "#4ade80" : "#f87171";
            ctx.beginPath();
            ctx.arc(bx + padX + dotSize / 2, by + h / 2, dotSize / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = accent;
            ctx.fillText(text, bx + padX + dotSize + gap, by + h / 2 + 0.5);
          }
        });
      }
      ctx.restore();
    }

    function tick(time: number) {
      if (previous !== undefined) elapsed += Math.min(time - previous, 64);
      previous = time;
      draw();
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame);
      previous = undefined;
      draw();
      if (!document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
    }
    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      buffer.width = Math.max(1, Math.round(width / 3));
      buffer.height = Math.max(1, Math.round(height / 3));
      cachedStep = NaN;
      resume();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
    };
  }, [selfLat, selfLng, selfLabel, twinLat, twinLng, twinLabel, state]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
