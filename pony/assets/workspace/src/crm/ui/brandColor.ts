"use client";

/** What the stage needs to know about a logo: its main colour (dark enough for white type) and whether it fills its square. */
export type LogoLook = { color: string; filled: boolean; vivid: boolean; loaded: boolean };

const FALLBACK: LogoLook = { color: "#142653", filled: false, vivid: false, loaded: false };
const cache = new Map<string, Promise<LogoLook>>();

export function logoLook(src: string | null): Promise<LogoLook> {
  if (!src) return Promise.resolve(FALLBACK);
  const hit = cache.get(src);
  if (hit) return hit;
  const job = new Promise<LogoLook>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        resolve({ ...read(image), loaded: true });
      } catch {
        resolve({ ...FALLBACK, loaded: true });
      }
    };
    image.onerror = () => resolve(FALLBACK);
    image.src = src;
  });
  cache.set(src, job);
  return job;
}

function read(image: HTMLImageElement): Omit<LogoLook, "loaded"> {
  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const alpha = (x: number, y: number) => data[(y * size + x) * 4 + 3];
  const filled = [alpha(1, 1), alpha(size - 2, 1), alpha(1, size - 2), alpha(size - 2, size - 2)].every((a) => a > 200);

  // Bucket the visible pixels; the winner is the most common colour, nudged toward saturated ones.
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200 || Math.min(r, g, b) > 232) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bucket.n += 1;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
  }
  let best: { score: number; rgb: [number, number, number] } | null = null;
  for (const bucket of buckets.values()) {
    if (bucket.n < 6) continue;
    const rgb: [number, number, number] = [bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n];
    const score = bucket.n * (0.4 + saturation(rgb));
    if (!best || score > best.score) best = { score, rgb };
  }
  if (!best) return { ...FALLBACK, filled };
  return { color: hex(readable(best.rgb)), filled, vivid: saturation(best.rgb) > 0.3 };
}

function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Darkens a colour until white text on it reads (contrast 4:1). */
function readable(rgb: [number, number, number]): [number, number, number] {
  let out = rgb;
  for (let i = 0; i < 30 && 1.05 / (luminance(out) + 0.05) < 4; i += 1) out = [out[0] * 0.92, out[1] * 0.92, out[2] * 0.92];
  return out;
}

const hex = (rgb: [number, number, number]) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** A stored brand colour, darkened if needed so white type on it reads. */
export function readableHex(color: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return FALLBACK.color;
  const n = parseInt(match[1], 16);
  return hex(readable([(n >> 16) & 255, (n >> 8) & 255, n & 255]));
}

// WordPress's default palette shows up as "brand colour" on half the small-business sites out there.
const PRESETS = new Set(["#ABB8C3", "#00D084", "#0693E3", "#9B51E0", "#CF2E2E", "#FF6900", "#FCB900", "#7BDCB5", "#8ED1FC", "#F78DA7", "#EB144C", "#313131"]);

/** False for whites, greys, blacks and theme presets (a site's theme-color is often just white). */
export function colourful(color: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!match || PRESETS.has(`#${match[1].toUpperCase()}`)) return false;
  const n = parseInt(match[1], 16);
  return saturation([(n >> 16) & 255, (n >> 8) & 255, n & 255]) > 0.25;
}
