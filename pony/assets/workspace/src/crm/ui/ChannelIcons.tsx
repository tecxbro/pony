/** App-icon tiles for every channel a Keiki agent answers on, for the demo video's end card. */

const IMESSAGE = "M5.285 0A5.273 5.273 0 0 0 0 5.285v13.43A5.273 5.273 0 0 0 5.285 24h13.43A5.273 5.273 0 0 0 24 18.715V5.285A5.273 5.273 0 0 0 18.715 0ZM12 4.154a8.809 7.337 0 0 1 8.809 7.338A8.809 7.337 0 0 1 12 18.828a8.809 7.337 0 0 1-2.492-.303A8.656 7.337 0 0 1 5.93 19.93a9.929 7.337 0 0 0 1.54-2.155 8.809 7.337 0 0 1-4.279-6.283A8.809 7.337 0 0 1 12 4.154";
const BUBBLE = "M12 4.154a8.809 7.337 0 0 1 8.809 7.338A8.809 7.337 0 0 1 12 18.828a8.809 7.337 0 0 1-2.492-.303A8.656 7.337 0 0 1 5.93 19.93a9.929 7.337 0 0 0 1.54-2.155 8.809 7.337 0 0 1-4.279-6.283A8.809 7.337 0 0 1 12 4.154";
const WHATSAPP = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z";

export const CHANNEL_TILES = ["imessage", "whatsapp", "sms", "slack", "email"] as const;
const LABEL: Record<(typeof CHANNEL_TILES)[number], string> = { imessage: "iMessage", whatsapp: "WhatsApp", sms: "SMS", slack: "Slack", email: "Email" };

function Tile({ channel, size }: { channel: (typeof CHANNEL_TILES)[number]; size: number }) {
  const radius = size * 0.225;
  const box = { width: size, height: size, borderRadius: radius, overflow: "hidden", flex: "none", display: "block", boxShadow: "0 6px 18px rgba(10,20,40,0.18)" } as const;
  if (channel === "imessage") {
    return (
      <svg viewBox="0 0 24 24" style={box} aria-hidden="true">
        <defs><linearGradient id="kk-im" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5CF777" /><stop offset="1" stopColor="#0BBD29" /></linearGradient></defs>
        <rect width="24" height="24" fill="#FFFFFF" />
        <path d={IMESSAGE} fill="url(#kk-im)" />
      </svg>
    );
  }
  if (channel === "sms") {
    return (
      <svg viewBox="0 0 24 24" style={box} aria-hidden="true">
        <rect width="24" height="24" fill="#34C759" />
        <path d={BUBBLE} fill="#FFFFFF" />
        {[8.6, 12, 15.4].map((x) => <circle key={x} cx={x} cy={11.5} r={1.15} fill="#34C759" />)}
      </svg>
    );
  }
  if (channel === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" style={box} aria-hidden="true">
        <rect width="24" height="24" fill="#25D366" />
        <path d={WHATSAPP} fill="#FFFFFF" transform="translate(4.2 4.2) scale(0.65)" />
      </svg>
    );
  }
  if (channel === "slack") {
    return (
      <svg viewBox="0 0 54 54" style={box} aria-hidden="true">
        <rect width="54" height="54" fill="#FFFFFF" />
        <g transform="translate(11 11) scale(0.593)">
          <path d="M19.712.133a5.381 5.381 0 0 0-5.376 5.387 5.381 5.381 0 0 0 5.376 5.386h5.376V5.52A5.381 5.381 0 0 0 19.712.133m0 14.365H5.376A5.381 5.381 0 0 0 0 19.884a5.381 5.381 0 0 0 5.376 5.387h14.336a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386" fill="#36C5F0" />
          <path d="M53.76 19.884a5.381 5.381 0 0 0-5.376-5.386 5.381 5.381 0 0 0-5.376 5.386v5.387h5.376a5.381 5.381 0 0 0 5.376-5.387m-14.336 0V5.52A5.381 5.381 0 0 0 34.048.133a5.381 5.381 0 0 0-5.376 5.387v14.364a5.381 5.381 0 0 0 5.376 5.387 5.381 5.381 0 0 0 5.376-5.387" fill="#2EB67D" />
          <path d="M34.048 54a5.381 5.381 0 0 0 5.376-5.387 5.381 5.381 0 0 0-5.376-5.386h-5.376v5.386A5.381 5.381 0 0 0 34.048 54m0-14.365h14.336a5.381 5.381 0 0 0 5.376-5.386 5.381 5.381 0 0 0-5.376-5.387H34.048a5.381 5.381 0 0 0-5.376 5.387 5.381 5.381 0 0 0 5.376 5.386" fill="#ECB22E" />
          <path d="M0 34.249a5.381 5.381 0 0 0 5.376 5.386 5.381 5.381 0 0 0 5.376-5.386v-5.387H5.376A5.381 5.381 0 0 0 0 34.25m14.336-.001v14.364A5.381 5.381 0 0 0 19.712 54a5.381 5.381 0 0 0 5.376-5.387V34.25a5.381 5.381 0 0 0-5.376-5.387 5.381 5.381 0 0 0-5.376 5.387" fill="#E01E5A" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" style={box} aria-hidden="true">
      <defs><linearGradient id="kk-mail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1E9BFF" /><stop offset="1" stopColor="#1468F0" /></linearGradient></defs>
      <rect width="24" height="24" fill="url(#kk-mail)" />
      <rect x="4.6" y="7" width="14.8" height="10.4" rx="1.6" fill="#FFFFFF" />
      <path d="M5.4 7.9l6.6 5 6.6-5" fill="none" stroke="#1E7CF5" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A row of channel tiles with their names underneath. */
export function ChannelRow({ size = 68, color, gap = 28 }: { size?: number; color: string; gap?: number }) {
  return (
    <div style={{ display: "flex", gap, justifyContent: "center" }}>
      {CHANNEL_TILES.map((channel) => (
        <div key={channel} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: size + 16 }}>
          <Tile channel={channel} size={size} />
          <span style={{ fontSize: Math.round(size * 0.29), color, letterSpacing: "-0.01em" }}>{LABEL[channel]}</span>
        </div>
      ))}
    </div>
  );
}
