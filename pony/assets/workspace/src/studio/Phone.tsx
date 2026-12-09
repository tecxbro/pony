import { useEffect, useMemo } from "react";
import { applyChannel, compileDemo, validateDemo } from "@/compiler";
import type { DemoChannel, DemoFlow } from "@/contracts";
import { DemoPlayer } from "@/player/DemoPlayer";
import { IosScreenHeight } from "@/renderers/ios/screen";
import { shortName } from "@/crm/demoStyle";

const SCREEN_W = 402;
const SCREEN_H = 874;

/** A scaled iPhone running the real demo player. `playKey` restarts playback from the top. */
/** `screenHeight` (points) shortens the screen for close-up crops; the width stays the real 402. */
export function Phone({ flow, channel, width = 280, playKey = 0, autoplay = true, screenHeight = SCREEN_H }: { flow: Record<string, unknown>; channel: DemoChannel; width?: number; playKey?: number; autoplay?: boolean; screenHeight?: number }) {
  const compiled = useMemo(() => {
    const { targets: _targets, checkpoints: _checkpoints, ...demo } = flow;
    // Long business names never spill out of the contact header.
    const contact = demo.contact as { name?: string } | undefined;
    if (contact?.name) demo.contact = { ...contact, name: shortName(contact.name) };
    const result = validateDemo({ ...demo, channel } as DemoFlow);
    if (!result.ok) return null;
    return applyChannel(compileDemo(result.demo), channel);
  }, [flow, channel]);

  useEffect(() => {
    if (!compiled || !autoplay) return;
    const timer = window.setTimeout(() => {
      const api = window.IMESSAGE_DEMO;
      if (api) void api.reset().then(() => api.play());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [compiled, playKey, autoplay]);

  const scale = (width - 16) / SCREEN_W;
  return (
    <div className="st-phone" style={{ width, height: screenHeight * scale + 16 }}>
      <div className="st-phone-glass" style={{ width: SCREEN_W * scale, height: screenHeight * scale }}>
        {compiled ? (
          <div style={{ width: SCREEN_W, height: screenHeight, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
            <IosScreenHeight.Provider value={screenHeight}>
              <DemoPlayer key={`${compiled.id}-${channel}`} compiled={compiled} clean />
            </IosScreenHeight.Provider>
          </div>
        ) : (
          <div className="st-phone-empty">This conversation couldn't be played.</div>
        )}
      </div>
    </div>
  );
}
