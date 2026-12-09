"use client";

import { useMemo } from "react";
import { applyChannel, compileDemo, validateDemo } from "@/compiler";
import type { CompiledDemo, DemoChannel, DemoFlow } from "@/contracts";
import { frameAt } from "@/runtime";
import { shortName } from "../demoStyle";

/**
 * The iPhone from the Paper board (Storyboard v2 · phone-first, frame "09 · Value 1"), 1:1: the silver
 * iPhone 17 Pro frame over a 376-wide white screen, glass header pills, avatar + name capsule, flat
 * #0088FF / #E9E9EA bubbles with Paper's curled tail, and the 37-pt composer. Everything is a pure
 * function of `t`, moved by iOS-style springs, so live playback and the exported video are the same frames.
 * Units are Paper px; scale the whole thing from outside.
 */

export const PAPER = { width: 420, screenLeft: 22, screenTop: 21, screenWidth: 376, bezelBottom: 21, headerBottom: 176, composer: 67 } as const;

const BLUE = "#0088FF";
// SMS threads are green on iPhone, iMessage blue.
const GREEN = "#34C759";
// Apple Messages for Business on iOS 26, measured from real screenshots (poke.com, blooio.com): a glass back
// circle, the business's rounded-square logo over a white capsule with Apple's gray verified seal and the name,
// slate-gray sent bubbles, light gray replies, "Delivered" under your latest message, a typing pill with its
// thought-bubble dots, and a "+" · "Message <name>" composer with the dictation waveform.
const BUSINESS_SENT = "#8A97A4";
const BUSINESS_RECEIVED = "#E9E9E9";
const BIZ = { headerBottom: 150, composer: 67 };
// The business typing pill (measured): a touch smaller than iMessage's, with its thought-bubble dots.
const BIZ_TYPING = { width: 54, height: 33 };
// Apple's verified mark (SF Symbol checkmark.seal.fill), fitted to real business-chat screenshots: an
// eight-point star with rounded tips and crisp valleys.
const SEAL = "M13.49 1.24L13.92 1.80L14.38 2.28L14.87 2.68L15.40 3.00L15.96 3.23L16.56 3.38L17.19 3.45L17.85 3.44L18.55 3.34L19.15 3.34L19.65 3.44L20.05 3.65L20.35 3.95L20.56 4.35L20.66 4.85L20.66 5.45L20.56 6.15L20.55 6.81L20.62 7.44L20.77 8.04L21.00 8.60L21.32 9.13L21.72 9.62L22.20 10.08L22.76 10.51L23.18 10.93L23.46 11.36L23.60 11.79L23.60 12.21L23.46 12.64L23.18 13.07L22.76 13.49L22.20 13.92L21.72 14.38L21.32 14.87L21.00 15.40L20.77 15.96L20.62 16.56L20.55 17.19L20.56 17.85L20.66 18.55L20.66 19.15L20.56 19.65L20.35 20.05L20.05 20.35L19.65 20.56L19.15 20.66L18.55 20.66L17.85 20.56L17.19 20.55L16.56 20.62L15.96 20.77L15.40 21.00L14.87 21.32L14.38 21.72L13.92 22.20L13.49 22.76L13.07 23.18L12.64 23.46L12.21 23.60L11.79 23.60L11.36 23.46L10.93 23.18L10.51 22.76L10.08 22.20L9.62 21.72L9.13 21.32L8.60 21.00L8.04 20.77L7.44 20.62L6.81 20.55L6.15 20.56L5.45 20.66L4.85 20.66L4.35 20.56L3.95 20.35L3.65 20.05L3.44 19.65L3.34 19.15L3.34 18.55L3.44 17.85L3.45 17.19L3.38 16.56L3.23 15.96L3.00 15.40L2.68 14.87L2.28 14.38L1.80 13.92L1.24 13.49L0.82 13.07L0.54 12.64L0.40 12.21L0.40 11.79L0.54 11.36L0.82 10.93L1.24 10.51L1.80 10.08L2.28 9.62L2.68 9.13L3.00 8.60L3.23 8.04L3.38 7.44L3.45 6.81L3.44 6.15L3.34 5.45L3.34 4.85L3.44 4.35L3.65 3.95L3.95 3.65L4.35 3.44L4.85 3.34L5.45 3.34L6.15 3.44L6.81 3.45L7.44 3.38L8.04 3.23L8.60 3.00L9.13 2.68L9.62 2.28L10.08 1.80L10.51 1.24L10.93 0.82L11.36 0.54L11.79 0.40L12.21 0.40L12.64 0.54L13.07 0.82Z";
const GLASS_WHITE = "0 0 0 0.5px rgba(0, 0, 0, 0.04), 0 3px 12px -2px rgba(0, 0, 0, 0.12)";

/** Channels the Paper phone draws: iMessage, SMS, and Apple Messages for Business (an iMessage thread underneath). */
export type PaperChannel = "imessage" | "sms" | "business";
const GRAY = "#E9E9EA";
const SECONDARY = "rgba(60, 60, 67, 0.6)";
const GLASS = "rgba(247, 247, 247, 0.95)";
const GLASS_SHADOW = "rgba(0, 0, 0, 0.04) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.05) 0px 2px 6px -1px";
const FONT = "system-ui, -apple-system, sans-serif";
const BUBBLE = { maxWidth: 261, padY: 8, padX: 11, radius: 19, font: 16, line: 21 };
const THREAD = { left: 15, width: 346, gap: 4, stamp: 31 };
const TYPING = { width: 64, height: 32 };
const LINK = { width: 250, art: 104, footer: 53 };
const TAIL_ME = "M1.8 11C2.79 11 3.44 11.31 4.77 12.24C5.48 12.74 8.22 14.84 10.49 16.09C12.45 17.17 14.13 17.91 14.55 17.94C15.81 18.04 15.97 16.85 15.48 16.21C14.99 15.57 14.43 14.74 14.21 14.29C13.73 13.28 13.58 12.75 13.58 11.24C13.58 9.38 14.9 8 15.94 7.08C16.03 7 16.15 6.9 16.29 6.79C16.53 6.6 16.76 6.41 16.99 6.22V0H0V11H1.8Z";
const TAIL_THEM = "M15.2 11C14.21 11 13.56 11.31 12.23 12.24C11.52 12.74 8.78 14.84 6.51 16.09C4.55 17.17 2.87 17.91 2.45 17.94C1.19 18.04 1.03 16.85 1.52 16.21C2.01 15.57 2.57 14.74 2.79 14.29C3.27 13.28 3.42 12.75 3.42 11.24C3.42 9.38 2.1 8 1.06 7.08C0.97 7 0.85 6.9 0.71 6.79C0.47 6.6 0.24 6.41 0.01 6.22V0H17V11H15.2Z";

/**
 * A damped spring released from rest, the way UIKit animates (response = period in ms, damping ratio < 1
 * gives the small iOS overshoot). 0 at t ≤ 0, settles to 1.
 */
export function spring(t: number, response = 420, damping = 0.82): number {
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / (response / 1000);
  const s = t / 1000;
  if (s * w > 40) return 1;
  const wd = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * s) * (Math.cos(wd * s) + ((damping * w) / wd) * Math.sin(wd * s));
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));

/** Text is measured by the browser in the bubble's exact type, so slots are exact, never estimated. */
const measured = new Map<string, { width: number; height: number }>();
let ruler: HTMLDivElement | null = null;
function measure(text: string, maxWidth = BUBBLE.maxWidth - 2 * BUBBLE.padX): { width: number; height: number } {
  const key = `${maxWidth}|${text}`;
  const hit = measured.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return { width: maxWidth, height: BUBBLE.line };
  if (!ruler) {
    ruler = document.createElement("div");
    Object.assign(ruler.style, { position: "absolute", left: "-9999px", top: "0", visibility: "hidden", width: "max-content", fontFamily: FONT, fontSize: `${BUBBLE.font}px`, lineHeight: `${BUBBLE.line}px`, letterSpacing: "-0.005em", whiteSpace: "pre-wrap", overflowWrap: "break-word" });
    document.body.appendChild(ruler);
  }
  ruler.style.maxWidth = `${maxWidth}px`;
  ruler.textContent = text;
  const rect = ruler.getBoundingClientRect();
  const size = { width: Math.ceil(rect.width), height: Math.max(BUBBLE.line, Math.round(rect.height / BUBBLE.line) * BUBBLE.line) };
  if (document.fonts?.status !== "loading") measured.set(key, size);
  return size;
}

type Item = {
  id: string; me: boolean; kind: "text" | "link" | "image" | "audio"; text: string; atMs: number; typed: boolean;
  link?: { url: string; title?: string; host?: string };
  image?: { src: string; width?: number; height?: number };
  audio?: { duration: number; peaks?: number[] };
};

/** Compiles the flow once: the messages with their send times and whether "typing…" came before each reply. */
export function usePaperDemo(flow: Record<string, unknown>, channel: DemoChannel | "business") {
  return useMemo(() => {
    const { targets: _t, checkpoints: _c, ...demo } = flow;
    const result = validateDemo(demo as DemoFlow);
    if (!result.ok) return null;
    const compiled = applyChannel(compileDemo(result.demo), channel === "business" ? "imessage" : channel);
    const items: Item[] = [];
    let typing = false;
    for (const event of [...compiled.events].sort((a, b) => a.atMs - b.atMs)) {
      if (event.type === "typing") typing = event.typing;
      if (event.type !== "message") continue;
      const message = event.message;
      const me = message.direction === "outgoing";
      const kind = message.kind === "link" ? "link" : message.kind === "image" && message.images?.[0] ? "image" : message.kind === "audio" && message.audio ? "audio" : "text";
      items.push({ id: message.id, me, kind, text: message.text, link: message.link, image: message.images?.[0], audio: message.audio, atMs: event.atMs, typed: !me && typing });
      if (!me) typing = false;
    }
    return { compiled, items, durationMs: compiled.durationMs, sms: channel === "sms", business: channel === "business" };
  }, [flow, channel]);
}

type Slot = { item: Item; top: number; height: number; padTop: number; tail: boolean; size: { width: number; height: number }; receipt?: boolean };

// A photo is shown like Messages does: up to 220 wide or 280 tall, its own aspect, no tail.
const PHOTO = { maxWidth: 220, maxHeight: 280 };
// A voice note: play button, waveform, duration, on a 40-high bubble.
const VOICE = { height: 40, bar: 3, gap: 2, bars: 28 };

function bubbleSize(item: Item) {
  if (item.kind === "link") return { width: LINK.width, height: LINK.art + LINK.footer };
  if (item.kind === "image") {
    const w = item.image?.width || 4;
    const h = item.image?.height || 3;
    const scale = Math.min(PHOTO.maxWidth / w, PHOTO.maxHeight / h);
    return { width: Math.round(w * scale), height: Math.round(h * scale) };
  }
  if (item.kind === "audio") return { width: 12 + 26 + 10 + VOICE.bars * (VOICE.bar + VOICE.gap) + 10 + 34 + 12, height: VOICE.height };
  const text = measure(item.text);
  return { width: Math.min(BUBBLE.maxWidth, text.width + 2 * BUBBLE.padX + 1), height: text.height + 2 * BUBBLE.padY };
}

/** Lays out the thread with every slot at its settled height (used for scroll targets) or at time t. */
function layout(items: Item[], t: number | null, typingSince: number | null, receipts = false) {
  const slots: Slot[] = [];
  let y = THREAD.stamp + THREAD.gap;
  // Business chats mark the latest message you sent "Delivered", and the note keeps its own line.
  const lastSent = receipts ? items.map((item) => item.me).lastIndexOf(true) : -1;
  items.forEach((item, index) => {
    const prev = items[index - 1];
    const next = items[index + 1];
    const nextShown = next && (t === null || next.atMs <= t);
    const tail = (item.kind === "text" || item.kind === "audio") && (!nextShown || next.me !== item.me);
    const padTop = prev && prev.me !== item.me ? 8 : 0;
    const size = bubbleSize(item);
    let height = size.height;
    // A reply after "typing…" opens out of the pill: its slot grows from the pill's height.
    if (t !== null && item.typed) height = mix((receipts ? BIZ_TYPING : TYPING).height, size.height, clamp01(spring(t - item.atMs, 420, 0.86)));
    const receipt = index === lastSent;
    const full = padTop + height + (tail ? 6 : 0) + (receipt ? 16 : 0);
    slots.push({ item, top: y, height: full, padTop, tail, size, receipt });
    y += full + THREAD.gap;
  });
  let typingTop: number | null = null;
  if (typingSince !== null) {
    const padTop = items.length && items[items.length - 1].me ? 8 : 0;
    typingTop = y + padTop;
    y += padTop + (receipts ? BIZ_TYPING : TYPING).height + 6 + THREAD.gap;
  }
  return { slots, typingTop, height: y };
}

/** `brand` is the Apple Messages for Business header colour. */
export function PaperPhone({ demo, t, name, photo, screenHeight = 817, brand = "#142653" }: { demo: NonNullable<ReturnType<typeof usePaperDemo>>; t: number; name: string; photo: string | null; screenHeight?: number; brand?: string }) {
  const frame = frameAt(demo.compiled as CompiledDemo, Math.max(0, t));
  const shown = demo.items.filter((item) => item.atMs <= t);
  const typingSince = frame.typing ? typingStart(demo.compiled, t) : null;
  const headerBottom = demo.business ? BIZ.headerBottom : PAPER.headerBottom;
  const threadHeight = screenHeight - headerBottom - (demo.business ? BIZ.composer : PAPER.composer) - 8;
  const now = layout(shown, t, typingSince, demo.business);

  // Scroll: each new row moves the settled scroll position; the thread follows each move on its own spring.
  const steps: { at: number; target: number }[] = [];
  const marks = new Set<number>([...demo.items.map((item) => item.atMs), ...typingMarks(demo.compiled)]);
  for (const at of [...marks].sort((a, b) => a - b)) {
    if (at > t) break;
    const items = demo.items.filter((item) => item.atMs <= at);
    const typing = frameAt(demo.compiled as CompiledDemo, at).typing ? at : null;
    steps.push({ at, target: Math.max(0, layout(items, null, typing, demo.business).height - threadHeight) });
  }
  let scroll = 0;
  let previous = 0;
  for (const step of steps) {
    scroll += (step.target - previous) * spring(t - step.at, 520, 0.92);
    previous = step.target;
  }

  const draft = frame.draft;
  const draftSize = draft ? measure(draft, 376 - 26 * 2 - 37 - 11 - 17 - 9 - 21 - 6) : null;
  const fieldHeight = draftSize ? Math.max(37, draftSize.height + 16) : 37;

  return (
    <div style={{ position: "relative", width: PAPER.width, height: screenHeight + PAPER.screenTop + PAPER.bezelBottom }}>
      <div style={{ position: "absolute", left: PAPER.screenLeft, top: PAPER.screenTop, width: PAPER.screenWidth, height: screenHeight, borderRadius: 60, overflow: "hidden", background: "#FFFFFF", fontFamily: FONT }}>
        {/* The thread, clipped under the header and above the composer. */}
        {/* Clipped to the full screen width so the typing bubble's thought dots can sit outside the column. */}
        <div style={{ position: "absolute", left: 0, top: headerBottom, width: PAPER.screenWidth, height: threadHeight, overflow: "hidden", WebkitMaskImage: "linear-gradient(transparent 0, #000 10px)", maskImage: "linear-gradient(transparent 0, #000 10px)" }}>
          <div style={{ position: "absolute", left: THREAD.left, width: THREAD.width, top: 0, transform: `translateY(${(-scroll).toFixed(2)}px)` }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 4, textAlign: "center", fontSize: 12, lineHeight: "15px", fontWeight: 500, color: SECONDARY }}>{demo.business ? "Today at 9:41 AM" : "Today 9:41 AM"}</div>
            {now.slots.map((slot) => <Row key={slot.item.id} slot={slot} t={t} threadBottom={scroll + threadHeight} sent={demo.business ? BUSINESS_SENT : demo.sms ? GREEN : BLUE} received={demo.business ? BUSINESS_RECEIVED : GRAY} pill={demo.business ? BIZ_TYPING : TYPING} />)}
            {now.typingTop !== null && typingSince !== null && <TypingPill top={now.typingTop} age={t - typingSince} t={t} business={demo.business} />}
          </div>
        </div>

        {demo.business ? (
          <>
            <StatusBar bars />
            <BusinessHeader name={shortName(name)} photo={photo} color={brand} />
            <BusinessComposer name={shortName(name)} draft={draft} />
          </>
        ) : (
          <>
            <StatusBar />
            <Header name={shortName(name)} photo={photo} />
            <Composer draft={draft} fieldHeight={fieldHeight} sent={demo.sms ? GREEN : BLUE} placeholder={demo.sms ? "Text Message" : "iMessage"} />
          </>
        )}
      </div>
      <Frame height={screenHeight + PAPER.screenTop + PAPER.bezelBottom} />
    </div>
  );
}

/** When the current "typing…" run started. */
function typingStart(compiled: CompiledDemo, t: number): number | null {
  let since: number | null = null;
  for (const event of [...compiled.events].filter((e) => e.type === "typing" && e.atMs <= t).sort((a, b) => a.atMs - b.atMs)) {
    if (event.type !== "typing") continue;
    since = event.typing ? (since ?? event.atMs) : null;
  }
  return since;
}
function typingMarks(compiled: CompiledDemo): number[] {
  return compiled.events.filter((event) => event.type === "typing" && event.typing).map((event) => event.atMs);
}

function Row({ slot, t, threadBottom, sent, received = GRAY, pill = TYPING }: { slot: Slot; t: number; threadBottom: number; sent: string; received?: string; pill?: { width: number; height: number } }) {
  const { item, size } = slot;
  const age = t - item.atMs;
  const me = item.me;
  const bg = me ? sent : received;
  let transform = "";
  let opacity = 1;
  let width = size.width;
  let height = size.height;
  let textOpacity = 1;
  if (me) {
    // Sent: the text leaves the field and the bubble rides up from the composer into its slot.
    const s = spring(age, 380, 0.86);
    const from = Math.max(0, threadBottom + 30 - (slot.top + slot.padTop + size.height));
    transform = `translateY(${((1 - s) * from).toFixed(2)}px)`;
  } else if (item.typed && item.kind === "text") {
    // The typing pill itself opens into the reply; the words fade in as it grows.
    const s = clamp01(spring(age, 420, 0.86));
    width = mix(pill.width, size.width, s);
    height = mix(pill.height, size.height, s);
    // The dots go first; the words then reveal with the opening bubble (never an empty bubble, never a pop).
    textOpacity = ramp(s, 0.38, 0.8);
  } else {
    // Other arrivals pop out of their corner.
    const s = spring(age, 380, 0.78);
    transform = `scale(${mix(0.7, 1, s).toFixed(4)})`;
    opacity = clamp01(age / 120);
  }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: slot.top, paddingTop: slot.padTop, display: "flex", justifyContent: me ? "flex-end" : "flex-start" }}>
      <div style={{ position: "relative", width, height, transform, transformOrigin: me ? "100% 100%" : "0% 100%", opacity }}>
        {item.kind === "link" ? (
          <LinkCard item={item} />
        ) : item.kind === "image" && item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image.src} alt="" crossOrigin="anonymous" width={size.width} height={size.height} style={{ display: "block", width: size.width, height: size.height, objectFit: "cover", borderRadius: 18, background: GRAY }} />
        ) : item.kind === "audio" && item.audio ? (
          <VoiceNote audio={item.audio} me={me} bg={bg} age={age} />
        ) : (
          <div style={{ position: "absolute", inset: 0, borderRadius: BUBBLE.radius, background: bg, overflow: "hidden" }}>
            {item.typed && age < 600 && <div style={{ position: "absolute", left: 15, top: 12, opacity: 1 - ramp(clamp01(spring(age, 420, 0.86)), 0, 0.3) }}><Dots t={t} /></div>}
            <div style={{ position: "absolute", left: BUBBLE.padX, top: BUBBLE.padY, width: size.width - 2 * BUBBLE.padX, fontSize: BUBBLE.font, lineHeight: `${BUBBLE.line}px`, letterSpacing: "-0.005em", whiteSpace: "pre-wrap", overflowWrap: "break-word", color: me ? "#FFFFFF" : "#000000", opacity: textOpacity }}>{item.text}</div>
          </div>
        )}
        {item.typed && pill === BIZ_TYPING && age < 600 && (
          // The typing pill's thought dots fade as it opens into the reply.
          <>
            <span style={{ position: "absolute", left: -4, bottom: -3, width: 14, height: 14, borderRadius: "50%", background: bg, opacity: 1 - ramp(clamp01(spring(age, 420, 0.86)), 0, 0.35) }} />
            <span style={{ position: "absolute", left: -6.5, bottom: -8.5, width: 5, height: 5, borderRadius: "50%", background: bg, opacity: 1 - ramp(clamp01(spring(age, 420, 0.86)), 0, 0.25) }} />
          </>
        )}
        {slot.tail && (
          <svg width={16} height={17} viewBox="0 0 17 18" preserveAspectRatio="none" style={{ position: "absolute", bottom: -6, [me ? "right" : "left"]: 6, opacity: item.typed ? ramp(textOpacity, 0.4, 1) : 1 }}>
            <path d={me ? TAIL_ME : TAIL_THEM} fill={bg} />
          </svg>
        )}
      </div>
      {slot.receipt && (
        <div style={{ position: "absolute", right: 18, top: slot.padTop + size.height + (slot.tail ? 6 : 0) + 1, fontSize: 11.5, lineHeight: "14px", fontWeight: 600, color: "#8E8E93", opacity: ramp(age, 250, 450) }}>Delivered</div>
      )}
    </div>
  );
}

function LinkCard({ item }: { item: Item }) {
  const host = item.link?.host ?? (() => { try { return new URL(item.link?.url ?? item.text).hostname.replace(/^www\./, ""); } catch { return item.text; } })();
  const title = item.link?.title && item.link.title !== host ? item.link.title : host;
  return (
    <div style={{ width: LINK.width, height: LINK.art + LINK.footer, borderRadius: BUBBLE.radius, overflow: "hidden", background: GRAY }}>
      <div style={{ height: LINK.art, background: "#F7F7F8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, color: SECONDARY, letterSpacing: "-0.01em" }}>{host}</div>
      <div style={{ height: LINK.footer, boxSizing: "border-box", padding: "8px 12px 10px", display: "flex", flexDirection: "column", gap: 1 }}>
        <div style={{ fontSize: 14, lineHeight: "18px", fontWeight: 600, color: "#000", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        <div style={{ fontSize: 13, lineHeight: "16px", color: SECONDARY }}>{host}</div>
      </div>
    </div>
  );
}

function Dots({ t }: { t: number }) {
  return (
    <div style={{ display: "flex", gap: 5 }}>
      {[0, 1, 2].map((dot) => {
        const k = 0.5 + 0.5 * Math.sin((t / 1000) * Math.PI * 2 * 1.25 - dot * 0.9);
        return <div key={dot} style={{ width: 8, height: 8, borderRadius: "50%", background: `rgba(60, 60, 67, ${(0.2 + 0.3 * k).toFixed(3)})`, transform: `scale(${(0.9 + 0.12 * k).toFixed(3)})` }} />;
      })}
    </div>
  );
}

function TypingPill({ top, age, t, business = false }: { top: number; age: number; t: number; business?: boolean }) {
  const s = spring(age, 380, 0.8);
  const bg = business ? BUSINESS_RECEIVED : GRAY;
  return (
    <div style={{ position: "absolute", left: 0, top, width: business ? BIZ_TYPING.width : TYPING.width, height: business ? BIZ_TYPING.height : TYPING.height, borderRadius: BUBBLE.radius, background: bg, display: "grid", placeItems: "center", transform: `scale(${mix(0.5, 1, s).toFixed(4)})`, transformOrigin: "0% 100%", opacity: clamp01(age / 100) }}>
      <Dots t={t} />
      {business && (
        // iOS draws the typing bubble as a thought: a small circle and a dot off its lower-left corner.
        <>
          <span style={{ position: "absolute", left: -4, top: 22, width: 14, height: 14, borderRadius: "50%", background: bg }} />
          <span style={{ position: "absolute", left: -6.5, top: 36.5, width: 5, height: 5, borderRadius: "50%", background: bg }} />
        </>
      )}
    </div>
  );
}

/** `bars` adds the cellular signal, as real business-chat screenshots show it. */
function StatusBar({ light = false, bars = false }: { light?: boolean; bars?: boolean }) {
  const ink = light ? "#FFFFFF" : "#000000";
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 376, display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 23, paddingInline: 45, boxSizing: "border-box" }}>
      <div style={{ fontSize: 16, lineHeight: "16px", fontWeight: 600, color: ink }}>9:41</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6.5 }}>
        {bars && (
          <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="0.9" fill={ink} /><rect x="5" y="5.5" width="3" height="6.5" rx="0.9" fill={ink} /><rect x="10" y="3" width="3" height="9" rx="0.9" fill={ink} /><rect x="15" y="0" width="3" height="12" rx="0.9" fill={ink} /></svg>
        )}
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 1 C4 1 1.4 2.6 0 4.2 L1.6 5.8 C2.6 4.5 4.7 3.4 8 3.4 C11.3 3.4 13.4 4.5 14.4 5.8 L16 4.2 C14.6 2.6 12 1 8 1 Z" fill={ink} /><path d="M8 5 C5.6 5 3.8 6 2.8 7 L4.4 8.6 C5 7.9 6.3 7.2 8 7.2 C9.7 7.2 11 7.9 11.6 8.6 L13.2 7 C12.2 6 10.4 5 8 5 Z" fill={ink} /><circle cx="8" cy="10.4" r="1.4" fill={ink} /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="22" height="11" rx="2.4" fill="none" stroke={light ? "#FFFFFF99" : "#00000066"} /><rect x="2" y="2" width="19" height="8" rx="1.4" fill={ink} /><rect x="23.4" y="4" width="1.6" height="4" rx="0.6" fill={light ? "#FFFFFF99" : "#00000066"} /></svg>
      </div>
    </div>
  );
}

function Header({ name, photo, verified = false }: { name: string; photo: string | null; verified?: boolean }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <div style={{ position: "absolute", left: 15, top: 74, width: 346, height: 90 }}>
      <div style={{ position: "absolute", left: 0, top: 0, height: 41, display: "flex", alignItems: "center", paddingInline: 8, borderRadius: 999, gap: 4, boxShadow: GLASS_SHADOW, background: GLASS }}>
        <svg width="16" height="16" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" fill="none" stroke="#404040" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: "#000" }}>
          <span style={{ fontSize: 11, lineHeight: "11px", fontWeight: 600, color: "#fff" }}>2</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 346, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(rgb(43, 58, 85), rgb(15, 22, 38))", flex: "none" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: "cover", background: "#fff" }} />
          ) : (
            <span style={{ fontSize: 26, fontWeight: 700, color: "#fff", fontFamily: "Geist, system-ui, sans-serif" }}>{initial}</span>
          )}
        </div>
        <div style={{ height: 30, display: "flex", alignItems: "center", paddingRight: 7, paddingLeft: 13, borderRadius: 999, gap: 4, marginTop: -5, boxShadow: GLASS_SHADOW, background: GLASS, maxWidth: 240 }}>
          <span style={{ fontSize: 16, lineHeight: "16px", fontWeight: 700, color: "#000", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
          {verified && (
            // A registered business shows Apple's verified mark beside its name.
            <svg width="15" height="15" viewBox="0 0 24 24" aria-label="Verified business" style={{ flex: "none" }}>
              <path d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-1 3.1 1 3-2.7 1.8-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.7-1.8 1-3-1-3.1L5.2 6l1-3 3.2.2z" fill={BLUE} />
              <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <span style={{ fontSize: 16, lineHeight: "16px", fontWeight: 400, color: SECONDARY }}>›</span>
        </div>
      </div>
      <div style={{ position: "absolute", right: 0, top: 0, width: 41, height: 41, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", boxShadow: GLASS_SHADOW, background: GLASS }}>
        <svg width="19" height="19" viewBox="0 0 24 24"><path d="M3.4 6.6c-1 0-1.7.7-1.7 1.7v7.4c0 1 .7 1.7 1.7 1.7h9.4c1 0 1.7-.7 1.7-1.7v-1.4l4.3 2.7c.7.4 1.5-.1 1.5-.9V7.9c0-.8-.8-1.3-1.5-.9l-4.3 2.7V8.3c0-1-.7-1.7-1.7-1.7z" fill="#404040" /></svg>
      </div>
    </div>
  );
}

function Composer({ draft, fieldHeight, sent, placeholder }: { draft: string; fieldHeight: number; sent: string; placeholder: string }) {
  return (
    <div style={{ position: "absolute", left: 0, bottom: 0, width: 376, minHeight: 67, display: "flex", alignItems: "flex-end", paddingTop: 4, paddingBottom: 26, gap: 11, paddingInline: 26, boxSizing: "border-box", background: draft ? "linear-gradient(rgba(255,255,255,0), #fff 14px)" : undefined }}>
      <div style={{ width: 37, height: 37, display: "flex", alignItems: "center", justifyContent: "center", flex: "none", borderRadius: "50%", boxShadow: "rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.06) 0px 2px 6px -1px", background: GLASS }}>
        <svg width="19" height="19" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="#404040" strokeWidth="2.2" strokeLinecap="round" /></svg>
      </div>
      <div style={{ flex: 1, minHeight: 37, height: fieldHeight, display: "flex", alignItems: "flex-end", justifyContent: "space-between", paddingRight: 9, paddingLeft: 17, paddingBlock: 8, boxSizing: "border-box", borderRadius: 19, boxShadow: "rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.06) 0px 2px 6px -1px", background: GLASS, gap: 6 }}>
        {draft ? (
          <div style={{ flex: 1, fontSize: 16, lineHeight: "21px", letterSpacing: "-0.005em", color: "#000", whiteSpace: "pre-wrap", overflowWrap: "break-word" }}>{draft}</div>
        ) : (
          <div style={{ fontSize: 16, lineHeight: "21px", fontWeight: 500, color: "rgb(199, 199, 199)" }}>{placeholder}</div>
        )}
        <div style={{ width: 21, height: 21, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", flex: "none", background: draft ? sent : "rgba(0, 0, 0, 0.05)" }}>
          <svg width="11" height="11" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke={draft ? "#fff" : "#404040"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </div>
  );
}

/**
 * The silver iPhone 17 Pro frame (675×1380 art, transparent screen). A shorter screen keeps the top and
 * bottom of the frame intact and stretches only its straight middle, so a close-up still reads as the real phone.
 */
const ART = { height: (PAPER.width * 1380) / 675, cap: (PAPER.width * 200) / 675 };
function Frame({ height }: { height: number }) {
  const middle = Math.max(0, height - 2 * ART.cap);
  const stretch = middle / (ART.height - 2 * ART.cap);
  const art = "url(/brand/iphone-17-pro.webp)";
  const base = { position: "absolute", left: 0, width: PAPER.width, backgroundImage: art, backgroundRepeat: "no-repeat", pointerEvents: "none" } as const;
  return (
    <div aria-hidden="true">
      <div style={{ ...base, top: 0, height: ART.cap, backgroundSize: `${PAPER.width}px ${ART.height}px`, backgroundPosition: "0 0" }} />
      <div style={{ ...base, top: ART.cap, height: middle, backgroundSize: `${PAPER.width}px ${(ART.height * stretch).toFixed(3)}px`, backgroundPosition: `0 ${(-ART.cap * stretch).toFixed(3)}px` }} />
      <div style={{ ...base, top: ART.cap + middle, height: ART.cap, backgroundSize: `${PAPER.width}px ${ART.height}px`, backgroundPosition: `0 ${(-(ART.height - ART.cap)).toFixed(3)}px` }} />
    </div>
  );
}

/**
 * The close-up camera: how far down the phone (Paper px) the frame is looking at time t. It starts on the
 * header, slides down to the composer while the customer types, and follows the newest message after;
 * each move is its own spring, like a hand-held screen recording that settles.
 * `visible` = how many Paper px of the phone fit in the frame.
 */
export function paperCamera(demo: NonNullable<ReturnType<typeof usePaperDemo>>, t: number, screenHeight: number, visible: number): number {
  const phone = screenHeight + PAPER.screenTop + PAPER.bezelBottom;
  const max = Math.max(0, phone - visible);
  const headerBottom = demo.business ? BIZ.headerBottom : PAPER.headerBottom;
  const threadHeight = screenHeight - headerBottom - (demo.business ? BIZ.composer : PAPER.composer) - 8;
  const target = (at: number) => {
    const frame = frameAt(demo.compiled as CompiledDemo, at);
    if (frame.draft) return max;
    const items = demo.items.filter((item) => item.atMs <= at);
    const content = layout(items, null, frame.typing ? at : null, demo.business).height;
    const focus = PAPER.screenTop + headerBottom + Math.min(content, threadHeight) + 36;
    return Math.min(max, Math.max(0, focus - visible));
  };
  const marks = new Set<number>([0, ...demo.items.map((item) => item.atMs), ...typingMarks(demo.compiled)]);
  let drafting = false;
  for (const event of [...demo.compiled.events].sort((a, b) => a.atMs - b.atMs)) {
    if (event.type !== "draft") continue;
    const now = event.value.length > 0;
    if (now && !drafting) marks.add(event.atMs);
    drafting = now;
  }
  let camera = 0;
  let previous = 0;
  for (const at of [...marks].sort((a, b) => a - b)) {
    if (at > t) break;
    const next = target(at);
    camera += (next - previous) * spring(t - at, 700, 0.9);
    previous = next;
  }
  return camera;
}

/** A voice-note bubble: play button, waveform and length, as Messages draws it (visual only, no sound). */
function VoiceNote({ audio, me, bg, age }: { audio: NonNullable<Item["audio"]>; me: boolean; bg: string; age: number }) {
  const ink = me ? "#FFFFFF" : "#000000";
  const peaks = audio.peaks?.length ? audio.peaks : Array.from({ length: VOICE.bars }, (_, i) => 0.35 + 0.45 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)));
  const bars = Array.from({ length: VOICE.bars }, (_, i) => peaks[Math.floor((i / VOICE.bars) * peaks.length)] ?? 0.4);
  const seconds = Math.max(1, Math.round(audio.duration));
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: BUBBLE.radius, background: bg, display: "flex", alignItems: "center", padding: "0 12px", gap: 10, boxSizing: "border-box", opacity: clamp01(age / 80) }}>
      <svg width="26" height="26" viewBox="0 0 26 26" style={{ flex: "none" }}>
        <circle cx="13" cy="13" r="13" fill={me ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.08)"} />
        <path d="M10.5 8.6v8.8l7-4.4z" fill={ink} />
      </svg>
      <div style={{ display: "flex", alignItems: "center", gap: VOICE.gap, height: 26, flex: "none" }}>
        {bars.map((peak, i) => <div key={i} style={{ width: VOICE.bar, height: Math.max(3, Math.round(peak * 22)), borderRadius: 2, background: ink, opacity: me ? 0.9 : 0.55 }} />)}
      </div>
      <span style={{ marginLeft: "auto", fontSize: 13, lineHeight: "16px", fontWeight: 500, color: ink, opacity: 0.8 }}>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</span>
    </div>
  );
}


/**
 * The Apple Messages for Business header on iOS 26 (measured from poke.com / blooio.com): a white glass back
 * circle, the business's rounded-square logo, and under it a white capsule with Apple's gray verified seal,
 * the name and a light chevron. No brand bar, no call buttons.
 */
function BusinessHeader({ name, photo, color }: { name: string; photo: string | null; color: string }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 376, height: BIZ.headerBottom }}>
      <div style={{ position: "absolute", left: 14, top: 56, width: 45, height: 45, borderRadius: "50%", background: "#FFFFFF", boxShadow: GLASS_WHITE, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="13" height="22" viewBox="0 0 13 22"><path d="M10.5 2.5L2.5 11l8 8.5" fill="none" stroke="#000" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 58, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ position: "relative", zIndex: 1, width: 56, height: 56, borderRadius: 13, overflow: "hidden", background: photo ? "#FFFFFF" : color, boxShadow: "0 0 0 0.5px rgba(0,0,0,0.06), 0 2px 8px -2px rgba(0,0,0,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: "cover" }} />
          ) : (
            <span style={{ fontSize: 26, fontWeight: 700, color: "#FFFFFF" }}>{name.trim().charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div style={{ height: 29, marginTop: -3, display: "flex", alignItems: "center", gap: 5, paddingLeft: 9, paddingRight: 9, borderRadius: 999, background: "#FFFFFF", boxShadow: GLASS_WHITE, maxWidth: 260 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" aria-label="Verified business" style={{ flex: "none" }}>
            <path d={SEAL} fill="#727272" />
            <path d="M7.7 12.5L10.6 15.4L16.2 8.7" fill="none" stroke="#FFFFFF" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 15, lineHeight: "18px", fontWeight: 700, color: "#000", letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
          <svg width="6" height="11" viewBox="0 0 6 11" style={{ flex: "none" }}><path d="M1 1l4 4.5L1 10" fill="none" stroke="#C4C4C8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </div>
  );
}

/** The iOS 26 composer in a business chat: a white "+" circle and a "Message <name>" field with the waveform. */
function BusinessComposer({ name, draft }: { name: string; draft: string }) {
  return (
    <div style={{ position: "absolute", left: 0, bottom: 0, width: 376, display: "flex", alignItems: "flex-end", gap: 13, padding: "6px 27px 26px 26px", boxSizing: "border-box", background: draft ? "linear-gradient(rgba(255,255,255,0), #fff 14px)" : undefined }}>
      <div style={{ width: 37, height: 37, flex: "none", borderRadius: "50%", background: "#FFFFFF", boxShadow: GLASS_WHITE, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="17" height="17" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" /></svg>
      </div>
      <div style={{ flex: 1, minWidth: 0, minHeight: 37, display: "flex", alignItems: "flex-end", gap: 6, padding: "8px 12px 8px 16px", boxSizing: "border-box", borderRadius: 19, background: "#FFFFFF", boxShadow: GLASS_WHITE }}>
        {draft ? (
          <div style={{ flex: 1, fontSize: 16, lineHeight: "21px", letterSpacing: "-0.005em", color: "#000", whiteSpace: "pre-wrap", overflowWrap: "break-word" }}>{draft}</div>
        ) : (
          <div style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: "21px", color: "#C4C4C8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Message {name}</div>
        )}
        {draft ? (
          <div style={{ width: 23, height: 23, flex: "none", marginBottom: -1, borderRadius: "50%", background: BUSINESS_SENT, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="11" height="11" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        ) : (
          <svg width="20" height="20" viewBox="0 0 20 20" style={{ flex: "none", marginBottom: 1 }}>
            {[[3, 7, 13], [6.5, 4, 16], [10, 2, 18], [13.5, 5, 15], [17, 8, 12]].map(([x, y1, y2]) => <path key={x} d={`M${x} ${y1}V${y2}`} stroke="#B6B6BA" strokeWidth="1.8" strokeLinecap="round" />)}
          </svg>
        )}
      </div>
    </div>
  );
}
