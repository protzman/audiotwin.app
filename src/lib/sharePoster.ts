/**
 * A "missing twin" poster to post on a story or send to friends. Drawn on a canvas on the
 * device, so nothing is uploaded. It only shows what's on my own slide about my twin (the city
 * Spotify gave) and the two shared artists, never anything about me.
 */
export const SITE_URL = "https://audiotwin.app";

export type PosterInput = {
  twinCity: string;
  twinCountry: string; // ISO code, e.g. "BE"
  artistA: string;
  artistB: string;
  listeningDecade: number;
};

const W = 1080;
const H = 1350;
const LIME = "#B5FF3F";
const PURPLE = "#C6A0FF";
const FONT = '"Nunito Variable", ui-rounded, system-ui, sans-serif';

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

/** "Gent, Belgium" */
export function placeLabel(city: string, cc: string) {
  const country = countryNames.of(cc.toUpperCase());
  return country ? `${city}, ${country}` : city;
}

/** The main share: an invite for friends to find their own twin. */
export const INVITE_TEXT =
  "Spotify Wrapped gave you an Audio Twin too. I just put mine on AudioTwin to find who it is. Find yours:";

export function shareText(p: PosterInput) {
  return `Looking for my Spotify Audio Twin near ${placeLabel(p.twinCity, p.twinCountry)}. We both hop between ${p.artistA} and ${p.artistB}. Is it you? Find yours at ${SITE_URL}`;
}

/** Break text into at most `maxLines` lines that fit `width`, ending with "…" if cut short. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

/** Draws the poster and returns it as a PNG. */
export async function drawPoster(p: PosterInput): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`900 100px ${FONT}`),
    document.fonts.load(`700 40px ${FONT}`),
  ]).catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const pad = 96;
  const inner = W - pad * 2;

  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.8, H * 0.15, 0, W * 0.8, H * 0.15, W);
  glow.addColorStop(0, "rgba(180, 140, 255, 0.28)");
  glow.addColorStop(1, "rgba(180, 140, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Logo: mirrored sound wave, lime then purple.
  const bars = [14, 30, 48, 48, 30, 14];
  bars.forEach((h, i) => {
    ctx.fillStyle = i < 3 ? LIME : "#B48CFF";
    ctx.beginPath();
    ctx.roundRect(pad + i * 15, 120 - h / 2, 10, h, 5);
    ctx.fill();
  });
  ctx.textBaseline = "middle";
  ctx.font = `800 44px ${FONT}`;
  ctx.fillStyle = "#fff";
  ctx.fillText("audio", pad + 104, 122);
  ctx.fillStyle = LIME;
  ctx.fillText("twin", pad + 104 + ctx.measureText("audio").width, 122);

  ctx.textBaseline = "alphabetic";
  let y = 380;
  ctx.fillStyle = LIME;
  ctx.font = `900 180px ${FONT}`;
  ctx.fillText("Missing", pad, y, inner);
  y += 90;
  ctx.fillStyle = "#fff";
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText("my Spotify Audio Twin", pad, y, inner);

  const label = (text: string) => {
    y += 110;
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(text.toUpperCase(), pad, y);
  };
  const value = (text: string, color: string, size: number, maxLines: number) => {
    ctx.fillStyle = color;
    ctx.font = `800 ${size}px ${FONT}`;
    for (const line of wrap(ctx, text, inner, maxLines)) {
      y += size * 1.15;
      ctx.fillText(line, pad, y);
    }
  };

  label("Last seen near");
  value(placeLabel(p.twinCity, p.twinCountry), "#fff", 72, 2);
  label("We both hop between");
  value(`${p.artistA} & ${p.artistB}`, PURPLE, 60, 3);
  label("Listening age");
  value(`${p.listeningDecade}s`, "#fff", 60, 1);

  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText("Is it you? Find your twin at", pad, H - 150);
  ctx.fillStyle = LIME;
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(SITE_URL.replace("https://", ""), pad, H - 80);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("poster"))), "image/png"),
  );
}
