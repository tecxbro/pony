import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import { DemoPlayer } from "@/player/DemoPlayer";
import { Stage } from "@/crm/ui/Stage";
import type { PreparedDemo } from "../request";
import "./style.css";

export type RenderApi = {
  state(): { timeMs: number; durationMs: number; playing: boolean };
  seek(at: number): Promise<void>;
  ready(): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
};
declare global { interface Window { PONY_DEMO?: RenderApi; PONY_RENDER?: PreparedDemo; } }

function Viewer({ demo }: { demo: PreparedDemo }) {
  const branded = demo.choices.presentation === "new";
  useEffect(() => {
    const api: RenderApi = {
      state: () => branded ? window.KEIKI_STAGE!.state() : window.IMESSAGE_DEMO!.state(),
      async seek(at) {
        if (branded) await window.KEIKI_STAGE!.seek(at);
        else { const receipt = await window.IMESSAGE_DEMO!.seek(at); await window.IMESSAGE_DEMO!.ready(receipt.revision); }
      },
      async ready() {
        await document.fonts.ready;
        if (branded && !window.KEIKI_STAGE) throw new Error("Branded stage is not ready.");
        await window.IMESSAGE_DEMO!.ready();
      },
      async play() { if (branded) await window.KEIKI_STAGE!.play(); else await window.IMESSAGE_DEMO!.play(); },
      async pause() { if (branded) await window.KEIKI_STAGE!.pause(); else await window.IMESSAGE_DEMO!.pause(); },
    };
    const timer = window.setInterval(() => {
      if (!window.IMESSAGE_DEMO || (branded && !window.KEIKI_STAGE)) return;
      window.PONY_DEMO = api;
      window.PONY_RENDER = demo;
      window.clearInterval(timer);
    }, 25);
    return () => { window.clearInterval(timer); delete window.PONY_DEMO; delete window.PONY_RENDER; };
  }, [demo, branded]);
  return <div data-pony-frame style={{ width: branded ? 1080 : 402, height: branded ? 1350 : 874 }}>
    {branded ? <Stage look={demo.choices.style === "brand" ? "brand" : "collab"} flow={demo.flow} channel={demo.choices.channel} name={demo.name} logo={demo.logo} brand={demo.brand} siteColor={demo.siteColor} caption={demo.caption} mode="agent" /> : <DemoPlayer compiled={demo.compiled} capture />}
  </div>;
}

async function main() {
  const endpoint = new URLSearchParams(location.search).get("data");
  if (!endpoint?.startsWith("/__pony/")) throw new Error("Open the exact preview URL returned by the agent command.");
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error("The demo is no longer available. Restart its preview command.");
  createRoot(document.getElementById("root")!).render(<Viewer demo={await response.json()} />);
}
void main().catch((error) => { document.getElementById("root")!.textContent = error.message; });
