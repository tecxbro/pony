"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { DemoChannel } from "@/contracts";
import { Phone } from "@/studio/Phone";
import { BEATS, endCard, shortName, splitCaption, stageDuration } from "../demoStyle";
import { colourful, logoLook, readableHex, type LogoLook } from "./brandColor";
import { ChannelRow } from "./ChannelIcons";
import { PAPER, PaperPhone, paperCamera, usePaperDemo } from "./PaperPhone";

export const STAGE_W = 1080;
export const STAGE_H = 1350;
const SEAM = STAGE_H / 2;
// Close-up: the phone at 2× with a shortened screen, bleeding off the bottom edge, so the texts read on a phone.
const ZOOM = 2;
const PHONE_W = 418;
const SCREEN_PT = 600;
const PHONE_LEFT = (STAGE_W - PHONE_W * ZOOM) / 2;
const PHONE_TOP = 168;
// Apple Business retains its distinct Paper presentation. iMessage and SMS use the same
// canonical Messages player as Legacy, inside PONY's branded composition.
const PAPER_ZOOM = 2.15;
const PAPER_TOP = 112;
const PAPER_SCREEN = 817;
const PAPER_LEFT = (STAGE_W - PAPER.width * PAPER_ZOOM) / 2;
/** The phone slides under a band of their colour behind the caption. */
const SCRIM = 150;
// A beat after the last message so it settles before the phone leaves.
const PAPER_TAIL_MS = 600;
const NAVY = "#142653";

export type StageApi = {
  durationMs: number;
  posterMs: number;
  seek(timeMs: number): Promise<string>;
  state(): { timeMs: number; durationMs: number; playing: boolean };
  play(): Promise<void>;
  pause(): Promise<void>;
};
declare global {
  interface Window {
    KEIKI_STAGE?: StageApi;
  }
}

export type StageProps = {
  look: "collab" | "brand";
  flow: Record<string, unknown>;
  /** "business" = Apple Messages for Business (an iMessage thread in the business's branded header). */
  channel: DemoChannel | "business";
  name: string;
  logo: string | null;
  brand: string | null;
  /** Their site's colour: used when the logo itself is black, white or grey. */
  siteColor?: string | null;
  caption: string;
  /** live: plays on its own clock. export: holds still and is driven frame by frame through window.KEIKI_STAGE. */
  mode: "live" | "export" | "agent";
  playKey?: number;
  /** Rendered at 1080×1350, then scaled to this width. */
  width?: number;
  /** Live only: start the clock here (ms) instead of at the opening, e.g. straight into the chat. */
  startAt?: number;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const at = (t: number, start: number, length: number) => clamp((t - start) / length);
const out = (v: number) => 1 - (1 - v) ** 3;
const inOut = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
const back = (v: number) => (v === 0 ? 0 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2);
const ease = (v: number) => v ** 2;

/** Every moving value of the stage at time t (ms), each 0→1. Pure, so any frame can be rendered exactly. */
function poses(t: number, chatMs: number) {
  const chatEnd = BEATS.chatAt + chatMs;
  const leave = chatEnd + BEATS.holdMs;
  return {
    wipe: inOut(at(t, 0, 750)),
    openIn: out(at(t, 250, 650)),
    cross: back(at(t, 550, 500)),
    openOut: ease(at(t, BEATS.openMs, 450)),
    phoneIn: out(at(t, BEATS.openMs + 100, BEATS.chatAt - BEATS.openMs - 100)),
    captionIn: out(at(t, BEATS.chatAt - 300, 500)),
    phoneOut: ease(at(t, leave, BEATS.outMs)),
    endIn: out(at(t, leave + BEATS.outMs * 0.6, 650)),
  };
}

/** The demo as a 4:5 post: the phone framed with the business's brand (collab split, or on their colour). */
export function Stage({ look, flow, channel, name: fullName, logo: logoSrc, brand, siteColor, caption, mode, playKey = 0, width = STAGE_W, startAt = 0 }: StageProps) {
  const name = shortName(fullName);
  const [logoInfo, setLogoInfo] = useState<LogoLook | null>(null);
  // A logo that doesn't load (a dead favicon link) is no logo: the initial stands in, and the export never trips on it.
  const logo = logoInfo?.loaded ? logoSrc : null;
  const [t, setT] = useState(0);
  const [chatMs, setChatMs] = useState<number | null>(null);
  const started = useRef(false);
  const clock = useRef({ timeMs: startAt, playing: mode === "live", lastAt: 0 });
  const wake = useRef(() => {});
  const paper = channel === "business";
  const paperDemo = usePaperDemo(flow, channel);

  useEffect(() => {
    let live = true;
    void logoLook(logoSrc).then((info) => live && setLogoInfo(info));
    return () => {
      live = false;
    };
  }, [logoSrc]);

  // The conversation's length: from the compiled demo, or from the player once it's up.
  useEffect(() => {
    if (paper) {
      setChatMs(paperDemo ? paperDemo.durationMs + PAPER_TAIL_MS : 8000);
      return;
    }
    let timer = 0;
    const check = () => {
      const api = window.IMESSAGE_DEMO;
      if (api) setChatMs(api.state().durationMs);
      else timer = window.setTimeout(check, 50);
    };
    check();
    return () => window.clearTimeout(timer);
  }, [flow, channel, paper, paperDemo]);

  // Live: run the stage clock, and start the chat when its beat comes.
  useEffect(() => {
    if (mode === "export" || chatMs === null) return;
    const api = window.IMESSAGE_DEMO;
    void api?.pause().then(() => api.reset());
    started.current = false;
    clock.current = { timeMs: startAt, playing: mode === "live", lastAt: performance.now() };
    let frame = 0;
    const tick = () => {
      const current = clock.current;
      const wall = performance.now();
      const now = Math.min(current.timeMs + (current.playing ? wall - current.lastAt : 0), stageDuration(chatMs));
      current.lastAt = wall;
      if (current.playing) { current.timeMs = now; setT(now); }
      // The demo page's visit tracker reads this to measure how much was watched.
      window.KEIKI_PLAYHEAD = { t: now, duration: stageDuration(chatMs) };
      if (current.playing && !started.current && now >= BEATS.chatAt) {
        started.current = true;
        void window.IMESSAGE_DEMO?.reset().then(() => window.IMESSAGE_DEMO?.play());
      }
      if (now >= stageDuration(chatMs)) current.playing = false;
      if (current.playing) frame = requestAnimationFrame(tick);
    };
    wake.current = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); };
    if (clock.current.playing) wake.current();
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [mode, chatMs, playKey, startAt]);

  // Export: let the renderer step through frames.
  useEffect(() => {
    if (chatMs === null || !logoInfo) return;
    const api: StageApi = {
      durationMs: stageDuration(chatMs),
      posterMs: BEATS.chatAt + chatMs,
      state: () => ({ timeMs: clock.current.timeMs, durationMs: stageDuration(chatMs), playing: clock.current.playing }),
      async play() {
        if (mode === "export") throw new Error("Export stages use seek; start an agent or live stage for playback.");
        clock.current.lastAt = performance.now();
        clock.current.playing = true;
        wake.current();
        if (clock.current.timeMs >= BEATS.chatAt && clock.current.timeMs < BEATS.chatAt + chatMs) await window.IMESSAGE_DEMO?.play();
      },
      async pause() {
        clock.current.playing = false;
        await window.IMESSAGE_DEMO?.pause();
      },
      async seek(timeMs) {
        const atMs = Math.min(Math.max(timeMs, 0), stageDuration(chatMs));
        clock.current.timeMs = atMs;
        clock.current.lastAt = performance.now();
        started.current = atMs >= BEATS.chatAt;
        flushSync(() => setT(atMs));
        const player = paper ? undefined : window.IMESSAGE_DEMO;
        let digest = paper ? String(Math.round(Math.min(Math.max(timeMs - BEATS.chatAt, 0), chatMs))) : "";
        if (player) {
          const seek = await player.seek(Math.min(Math.max(atMs - BEATS.chatAt, 0), chatMs));
          digest = (await player.ready(seek.revision).catch(() => null))?.digest ?? "";
        }
        const moving = Object.values(poses(atMs, chatMs)).map((v) => v.toFixed(3)).join(",");
        return `${moving}|${digest}`;
      },
    };
    window.KEIKI_STAGE = api;
    return () => {
      if (window.KEIKI_STAGE === api) delete window.KEIKI_STAGE;
    };
  }, [mode, chatMs, logoInfo, paper]);

  // A colour set by hand wins; then a colourful logo; then their site's colour; then the logo's own dark tone.
  const color = brand && colourful(brand) ? readableHex(brand) : logoInfo?.vivid ? logoInfo.color : siteColor && colourful(siteColor) ? readableHex(siteColor) : logoInfo?.color ?? NAVY;
  const p = poses(t, chatMs ?? 12000);
  const [lead, rest] = splitCaption(caption);
  const end = endCard(name, channel);
  const scale = width / STAGE_W;
  const filled = logoInfo?.filled ?? false;

  const phone = useMemo(() => (paper ? null : <Phone flow={flow} channel={channel as DemoChannel} width={PHONE_W} autoplay={false} screenHeight={SCREEN_PT} />), [flow, channel, paper]);
  const phoneY = (1 - p.phoneIn) * 1300 + p.phoneOut * 2400;

  const frame = (children: React.ReactNode) => (
    <div style={{ width: STAGE_W * scale, height: STAGE_H * scale, overflow: "hidden", flex: "none" }}>
      <div data-stage style={{ width: STAGE_W, height: STAGE_H, position: "relative", overflow: "hidden", transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: "0 0", background: "#FFFFFF", fontFamily: "var(--font-display)", letterSpacing: "-0.02em" }}>
        {children}
      </div>
    </div>
  );

  const chatT = Math.min(Math.max(t - BEATS.chatAt, 0), chatMs ?? 0);
  const camera = paper && paperDemo ? paperCamera(paperDemo, chatT, PAPER_SCREEN, (STAGE_H - SCRIM) / PAPER_ZOOM) : 0;
  const phoneLayer = paper && paperDemo ? (
    <>
      <div style={{ position: "absolute", left: PAPER_LEFT, top: PAPER_TOP, transform: `translateY(${(phoneY - camera * PAPER_ZOOM).toFixed(2)}px) scale(${PAPER_ZOOM})`, transformOrigin: "0 0", opacity: p.phoneIn > 0 ? 1 : 0, filter: "drop-shadow(0 30px 40px rgba(10, 20, 40, 0.28))" }}>
        <PaperPhone demo={paperDemo} t={chatT} name={name} photo={logo} screenHeight={PAPER_SCREEN} brand={color} />
      </div>
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCRIM, background: `linear-gradient(${color} 0%, ${color} 64%, transparent 100%)` }} />
    </>
  ) : (
    <div style={{ position: "absolute", left: PHONE_LEFT, top: PHONE_TOP, transform: `translateY(${phoneY}px) scale(${ZOOM})`, transformOrigin: "0 0", opacity: p.phoneIn > 0 ? 1 : 0 }}>{phone}</div>
  );
  // The caption sits above the phone, on their colour.
  const captionLayer = (
    <p style={{ position: "absolute", left: 60, right: 60, top: paper ? 46 : 62, margin: 0, textAlign: "center", color: "#FFFFFF", fontSize: fit(caption, 44, 40), lineHeight: 1.15, fontWeight: 500, letterSpacing: "-0.03em", opacity: p.captionIn * (1 - p.phoneOut), transform: `translateY(${(1 - p.captionIn) * 12}px)` }}>
      {lead} {rest && <span style={{ color: "rgba(255,255,255,0.78)" }}>{rest}</span>}
    </p>
  );

  if (look === "collab") {
    return frame(
      <>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: color }} />
        <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: SEAM * p.wipe, background: "#FFFFFF" }} />

        {/* Open: their logo on their colour, Keiki on white. */}
        <div style={{ position: "absolute", inset: 0, opacity: p.openIn * (1 - p.openOut), transform: `translateY(${(1 - p.openIn) * 24 - p.openOut * 30}px)` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SEAM, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, color: "#FFFFFF" }}>
            <Mark src={logo} name={name} size={170} filled={filled} color={color} />
            <span style={{ fontSize: fit(name, 60), fontWeight: 500, letterSpacing: "-0.035em" }}>{name}</span>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: SEAM, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, color: NAVY }}>
            <Horse width={150} />
            <span style={{ fontSize: 60, fontWeight: 500, letterSpacing: "-0.035em" }}>Keiki</span>
          </div>
        </div>
        <Cross size={104} scale={p.cross * (1 - p.openOut)} />

        {/* The conversation, close up, across the seam. */}
        {phoneLayer}
        {captionLayer}

        {/* End card. */}
        <div style={{ position: "absolute", inset: 0, opacity: p.endIn, transform: `translateY(${(1 - p.endIn) * 24}px)` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SEAM, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36, color: "#FFFFFF", textAlign: "center", padding: "0 96px", boxSizing: "border-box" }}>
            <Mark src={logo} name={name} size={120} filled={filled} color={color} />
            <h1 style={{ margin: 0, fontSize: fit(end.title, 84, 26), lineHeight: 1.04, fontWeight: 500, letterSpacing: "-0.04em", whiteSpace: "pre-line" }}>{end.title.replace(/ is ready\.$/, "\nis ready.")}</h1>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: SEAM, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, color: NAVY, textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: 32, lineHeight: 1.3, color: "#43557A" }}>{end.line}</p>
            <ChannelRow size={64} color="#596A88" />
            <span style={{ display: "inline-flex", alignItems: "center", height: 76, padding: "0 40px", borderRadius: 999, background: "#0742A0", color: "#FFFFFF", fontSize: 28, fontWeight: 500 }}>{end.cta}</span>
            <BuiltOn color="#596A88" size={22} white={false} />
          </div>
        </div>
        <Cross size={84} scale={p.endIn} />
      </>,
    );
  }

  // Their brand: everything on their colour, with a small "logo × Keiki" lockup.
  const lockSize = 150;
  const lockTop = SEAM - lockSize / 2 - 60 - p.openOut * 40;
  return frame(
    <>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: color }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: lockTop, display: "flex", justifyContent: "center", alignItems: "center", gap: lockSize / 4, opacity: p.openIn * (1 - p.openOut), transform: `scale(${0.9 + 0.1 * p.openIn})` }}>
        <Mark src={logo} name={name} size={lockSize} filled={filled} color={color} />
        <span aria-hidden="true" style={{ fontSize: lockSize * 0.43, color: "rgba(255,255,255,0.75)", opacity: p.cross > 0 ? 1 : 0, transform: `scale(${p.cross})` }}>×</span>
        <div style={{ width: lockSize, height: lockSize, borderRadius: lockSize * 0.27, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Horse width={lockSize * 0.64} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: SEAM + 60, textAlign: "center", color: "#FFFFFF", fontSize: fit(`${name} × Keiki`, 60), fontWeight: 500, letterSpacing: "-0.035em", opacity: p.openIn * (1 - p.openOut) }}>
        {name} <span style={{ color: "rgba(255,255,255,0.7)" }}>× Keiki</span>
      </div>

      {phoneLayer}
      {captionLayer}

      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, color: "#FFFFFF", textAlign: "center", padding: "0 96px", opacity: p.endIn, transform: `translateY(${(1 - p.endIn) * 24}px)` }}>
        <Mark src={logo} name={name} size={128} filled={filled} color={color} />
        <h1 style={{ margin: 0, fontSize: fit(end.title, 84, 26), lineHeight: 1.04, fontWeight: 500, letterSpacing: "-0.04em", whiteSpace: "pre-line" }}>{end.title.replace(/ is ready\.$/, "\nis ready.")}</h1>
        <p style={{ margin: 0, fontSize: 32, lineHeight: 1.3, color: "rgba(255,255,255,0.82)" }}>{end.line}</p>
        <ChannelRow size={64} color="rgba(255,255,255,0.85)" />
        <span style={{ display: "inline-flex", alignItems: "center", height: 76, padding: "0 40px", borderRadius: 999, background: "#FFFFFF", color, fontSize: 28, fontWeight: 500 }}>{end.cta}</span>
        <BuiltOn color="rgba(255,255,255,0.8)" size={22} white />
      </div>
    </>,
  );
}

/** Font size that keeps long names on the frame. */
function fit(text: string, base: number, comfortable = 18): number {
  return text.length <= comfortable ? base : Math.max(base * 0.55, Math.round(base * (comfortable / text.length) ** 0.6));
}

/** The business's logo: full-bleed with a white ring when it fills its square, otherwise on a white tile. */
function Mark({ src, name, size, filled, color }: { src: string | null; name: string; size: number; filled: boolean; color: string }) {
  const radius = size * 0.27;
  if (src && filled) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} width={size} height={size} style={{ width: size, height: size, borderRadius: radius, objectFit: "cover", boxShadow: `0 0 0 ${Math.max(2, size / 40)}px rgba(255,255,255,0.9)`, flex: "none" }} />;
  }
  return (
    <div style={{ width: size, height: size, borderRadius: radius, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", flex: "none", overflow: "hidden" }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} style={{ width: size * 0.74, height: size * 0.74, objectFit: "contain" }} />
      ) : (
        <span style={{ color, fontSize: size * 0.5, fontWeight: 600 }}>{name.trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function Horse({ width, white = false }: { width: number; white?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={white ? "/brand/horse-white.svg" : "/brand/horse.svg"} alt="" width={width} height={(width * 456) / 512} style={{ width, height: (width * 456) / 512 }} />;
}

function Cross({ size, scale }: { size: number; scale: number }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: STAGE_W / 2 - size / 2, top: SEAM - size / 2, width: size, height: size, borderRadius: size / 2, background: "#FFFFFF", boxShadow: "0 10px 40px rgba(20,38,83,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.45, color: NAVY, transform: `scale(${scale})`, opacity: scale > 0.01 ? 1 : 0 }}>
      ×
    </div>
  );
}

function BuiltOn({ color, size, white }: { color: string; size: number; white: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.5, fontSize: size, color }}>
      <Horse width={size * 1.3} white={white} />
      Built on Keiki
    </div>
  );
}
