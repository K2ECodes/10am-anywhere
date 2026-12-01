// Finds a preview image for a social link, without logging in anywhere: TikTok and
// Pinterest have public oEmbed endpoints; anything else falls back to the page's
// og:image. Instagram often hides its preview from servers, so uploads are the
// reliable way to share an Instagram reference.
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

async function get(url: string, ms = 6000) {
  return fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/json" }, redirect: "follow", signal: AbortSignal.timeout(ms) });
}

export async function linkPreview(link: string): Promise<{ image: string | null; title: string | null }> {
  try {
    const u = new URL(link);
    const host = u.hostname.replace(/^www\./, "");
    let oembed: string | null = null;
    if (host.endsWith("tiktok.com")) oembed = `https://www.tiktok.com/oembed?url=${encodeURIComponent(link)}`;
    if (host.endsWith("pinterest.com") || host === "pin.it") oembed = `https://www.pinterest.com/oembed.json?url=${encodeURIComponent(link)}`;
    if (oembed) {
      const r = await get(oembed);
      if (r.ok) {
        const j = (await r.json()) as { thumbnail_url?: string; title?: string };
        if (j.thumbnail_url) return { image: j.thumbnail_url, title: j.title ?? null };
      }
    }
    const r = await get(link);
    if (!r.ok) return { image: null, title: null };
    const html = (await r.text()).slice(0, 400_000);
    const meta = (p: string) =>
      html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']+)["']`, "i"))?.[1] ??
      html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${p}["']`, "i"))?.[1] ??
      null;
    const img = meta("og:image") ?? meta("twitter:image");
    return { image: img ? img.replace(/&amp;/g, "&") : null, title: meta("og:title") ?? meta("og:description") };
  } catch {
    return { image: null, title: null };
  }
}

// Downloads an image for the drafting assistant and for storage. Caps the size.
export async function fetchImage(url: string): Promise<{ data: Buffer; type: string } | null> {
  try {
    const r = await get(url, 8000);
    const type = (r.headers.get("content-type") ?? "").split(";")[0];
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
    const data = Buffer.from(await r.arrayBuffer());
    return data.length > 4_500_000 ? null : { data, type };
  } catch {
    return null;
  }
}
