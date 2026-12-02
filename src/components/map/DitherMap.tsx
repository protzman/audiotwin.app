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
      const projection = (globe ? geoOrthographic() : geoEqualEarth()).rotate([
        -center[0] + step,
        globe ? -center[1] : 0,
      ]);
      if (mobile) {
        // Big globe (wider than the screen, like desktop) whose top half shows above the text.
        // Keep in sync with the landing page's top padding.
        const d = Math.min(width * 1.25, height * 0.7);
        const top = 56;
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
      const path = geoPath(projection, ctx);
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
      const pulse = motion.matches ? 0.5 : (Math.sin(elapsed / 450) + 1) / 2;
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10;
      if (state !== "idle" && route.length) {
        const progress = motion.matches ? 1 : Math.min(elapsed / 1800, 1);
        const end =
          state === "waiting" ? 0.84 * (motion.matches ? 1 : (elapsed % 3200) / 3200) : progress;
        // Let d3 clip the spherical route at the horizon and antimeridian.
        const drawRoute = (points: [number, number][]) => {
          if (points.length < 2) return;
          ctx.beginPath();
          path({ type: "LineString", coordinates: points });
          ctx.stroke();
        };
        if (state === "waiting") {
          ctx.setLineDash([5, 7]);
          ctx.lineDashOffset = motion.matches ? 0 : -elapsed / 70;
          for (let i = 1; i < Math.floor(end * 128); i++) {
            ctx.globalAlpha = 0.65 * (1 - i / (end * 128));
            drawRoute(route.slice(i - 1, i + 1));
          }
        } else {
          drawRoute(route.slice(0, Math.max(2, Math.ceil(progress * 129))));
          const traveling = route[Math.floor(((elapsed % 2600) / 2600) * 128)];
          if (progress === 1 && !motion.matches && visible(traveling)) {
            const p = projection(traveling);
            if (p) {
              ctx.beginPath();
              ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
              ctx.fill();
            }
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
          ctx.beginPath();
          ctx.arc(x, y, index === 0 && state === "waiting" ? 7 + pulse * 7 : 9, 0, Math.PI * 2);
          ctx.globalAlpha = 0.25 + pulse * 0.25;
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.font = "600 12px system-ui, sans-serif";
          ctx.textAlign = x > width * 0.7 ? "right" : "left";
          ctx.textBaseline = "bottom";
          const label = index === 1 && state === "waiting" ? "?" : point.label;
          if (label) {
            const text = label.slice(0, 40);
            const tx = Math.max(
              12,
              Math.min(width - 12, x + (ctx.textAlign === "right" ? -12 : 12)),
            );
            const ty = Math.max(24, Math.min(height - 12, y - 10));
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#05070a";
            ctx.strokeText(text, tx, ty, width - 40);
            ctx.fillText(text, tx, ty, width - 40);
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.6;
          }
          ctx.shadowBlur = 10;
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
