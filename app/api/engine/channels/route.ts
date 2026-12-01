import { NextResponse } from "next/server";
import { getChannels, saveChannels, type Platform, type ChannelStatus } from "@/lib/engine/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLATFORMS: Platform[] = ["instagram", "tiktok", "threads", "pinterest", "youtube", "facebook"];
const STATUSES: ChannelStatus[] = ["to-add", "ready", "connected"];
const clean = (s: unknown, max = 200) => (typeof s === "string" ? s.trim().slice(0, max) : "");

// Add, update or remove an account row. Behind the engine password (middleware).
// Only Schedchie connect links are accepted as links, and nothing secret is stored.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: "add" | "update" | "remove";
    key?: string;
    platform?: string;
    handle?: string;
    kind?: string;
    status?: string;
    connectUrl?: string;
    note?: string;
  };
  const accounts = await getChannels();
  const url = clean(body.connectUrl, 600);
  if (url && !/^https:\/\/([a-z0-9-]+\.)*schedchie\.com\//i.test(url)) {
    return NextResponse.json({ error: "Paste the connect link from Schedchie (it starts with https://…schedchie.com/)." }, { status: 400 });
  }

  if (body.action === "add") {
    const platform = body.platform as Platform;
    const handle = clean(body.handle, 60).replace(/^@/, "");
    if (!PLATFORMS.includes(platform) || !handle) return NextResponse.json({ error: "Choose a platform and enter the handle." }, { status: 400 });
    accounts.push({
      _key: Math.random().toString(36).slice(2, 10),
      platform,
      handle,
      kind: body.kind === "main" ? "main" : "additional",
      status: url ? "ready" : "to-add",
      connectUrl: url || null,
      note: clean(body.note, 200) || null,
      connectedAt: null,
    });
  } else if (body.action === "update" || body.action === "remove") {
    const i = accounts.findIndex((a) => a._key === body.key);
    if (i < 0) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    if (body.action === "remove") accounts.splice(i, 1);
    else {
      const a = accounts[i];
      if (body.connectUrl !== undefined) {
        a.connectUrl = url || null;
        if (a.status === "to-add" && url) a.status = "ready";
      }
      if (body.status !== undefined && STATUSES.includes(body.status as ChannelStatus)) {
        a.status = body.status as ChannelStatus;
        a.connectedAt = a.status === "connected" ? new Date().toISOString() : null;
      }
      if (body.note !== undefined) a.note = clean(body.note, 200) || null;
      if (body.handle !== undefined && clean(body.handle, 60)) a.handle = clean(body.handle, 60).replace(/^@/, "");
    }
  } else {
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }
  await saveChannels(accounts);
  return NextResponse.json({ accounts });
}
