import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Rejects loopback, private, link-local and metadata addresses so the site reader can't be pointed inward. */
export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    const a = address.toLowerCase();
    if (a === "::1" || a === "::" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe80")) return true;
    const mapped = a.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPrivateAddress(mapped[1]) : false;
  }
  const [a, b] = address.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

async function assertPublicHost(url: URL): Promise<void> {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedError("only http and https sites can be read");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new BlockedError("that address isn't a public website");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((entry) => entry.address);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) throw new BlockedError("that address isn't a public website");
}

export class BlockedError extends Error {}

/**
 * Fetch an HTTP(S) resource after checking its destination and each manual redirect hop.
 * @param input Resource URL or request input; network options are supplied separately through init.
 * @param init Fetch options; redirect handling is forced to manual.
 * @returns The first non-redirect response, including non-2xx statuses for the caller to handle.
 * @throws For a blocked destination, exhausted redirect loop, DNS error, abort, or fetch failure.
 */
export const safeFetch: typeof fetch = async (input, init) => {
  let url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  for (let hop = 0; hop < 5; hop += 1) {
    await assertPublicHost(url);
    const response = await fetch(url, { ...init, redirect: "manual" });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    return response;
  }
  throw new BlockedError("too many redirects");
};

