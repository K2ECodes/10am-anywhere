import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Same-origin copy of a Sanity CDN image, so the engine can draw it on a canvas
// (Sanity's CDN refuses cross-origin reads). Only cdn.sanity.io for this project.
export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get("src") ?? "";
  let u: URL;
  try {
    u = new URL(src);
  } catch {
    return NextResponse.json({ error: "bad src" }, { status: 400 });
  }
  if (u.hostname !== "cdn.sanity.io" || !u.pathname.startsWith("/images/3fb6egil/")) return NextResponse.json({ error: "not allowed" }, { status: 400 });
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(await r.arrayBuffer(), {
    headers: { "content-type": r.headers.get("content-type") ?? "image/jpeg", "cache-control": "private, max-age=600" },
  });
}
