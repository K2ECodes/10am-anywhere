import { NextResponse } from "next/server";
import { getDraft, updateDraft } from "@/lib/engine/store";
import { berlinToUtc, callTool, schedchieAccounts, schedchieOn } from "@/lib/engine/schedchie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PRIVACY = ["PUBLIC_TO_EVERYONE", "FOLLOWER_OF_CREATOR", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"];
const PLATFORM: Record<string, string> = { tiktok: "tiktok", threads: "threads" };

// Schedules an APPROVED piece in 10am's Schedchie, only when a person presses
// Schedule and confirms. Two steps for a TikTok photo post: the browser draws
// each slide with its on-screen text and sends it here ("media"), then the post
// is scheduled with those images ("post"). dryRun returns what would be sent.
export async function POST(req: Request) {
  if (!schedchieOn()) return NextResponse.json({ error: "Scheduling is not switched on yet." }, { status: 503 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const body = (await req.json().catch(() => ({}))) as any;

  if (body.action === "media") {
    const m = String(body.data ?? "").match(/^data:(image\/jpeg|image\/png);base64,(.+)$/);
    if (!m) return NextResponse.json({ error: "Not an image." }, { status: 400 });
    const bytes = Buffer.from(m[2], "base64");
    if (bytes.length > 4_500_000) return NextResponse.json({ error: "Image too large." }, { status: 400 });
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const d = await callTool<any>("upload_media", { data: m[2], mimeType: m[1], declaredSize: bytes.length, filename: String(body.filename ?? "slide.jpg").slice(0, 80) });
      // Schedchie answers { uploaded, media: <descriptor>, next }: schedule_post wants the descriptor.
      const media = d?.media ?? d;
      if (!media?.gcsObjectName) return NextResponse.json({ error: "Upload failed: no media returned." }, { status: 502 });
      return NextResponse.json({ media });
    } catch (e) {
      return NextResponse.json({ error: `Upload failed: ${(e as Error).message}` }, { status: 502 });
    }
  }

  if (body.action !== "post") return NextResponse.json({ error: "unknown action" }, { status: 400 });
  const draft = await getDraft(String(body.draftId ?? ""));
  if (!draft) return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  if (draft.status !== "approved") return NextResponse.json({ error: "Only approved pieces can be scheduled." }, { status: 409 });
  if (!PLATFORM[draft.format]) return NextResponse.json({ error: "This format is sent from Flodesk, not scheduled." }, { status: 400 });
  if (draft.schedule) return NextResponse.json({ error: "This piece is already scheduled." }, { status: 409 });

  const accounts = (await schedchieAccounts()) ?? [];
  const account = accounts.find((a) => a.accountId === body.accountId);
  if (!account || account.platform !== PLATFORM[draft.format]) return NextResponse.json({ error: "Choose a connected account for this channel." }, { status: 400 });
  if (!account.healthy) return NextResponse.json({ error: `@${account.username} needs reconnecting in Schedchie first.` }, { status: 409 });

  const at = berlinToUtc(String(body.when ?? ""));
  const t = at ? Date.parse(at) : NaN;
  if (!at || !Number.isFinite(t)) return NextResponse.json({ error: "Choose a date and time." }, { status: 400 });
  if (t < Date.now() + 10 * 60_000) return NextResponse.json({ error: "Choose a time at least 10 minutes from now." }, { status: 400 });
  if (t > Date.now() + 90 * 86_400_000) return NextResponse.json({ error: "Choose a time within the next 90 days." }, { status: 400 });

  const c = draft.content as Record<string, unknown>;
  let text = "";
  let hashtags: string[] = [];
  let firstPostOnly = false;
  const extra: Record<string, unknown> = {};
  if (draft.format === "threads") {
    const posts = ((c.posts as string[]) ?? []).map((p) => p.trim()).filter(Boolean);
    const whole = posts.join("\n\n");
    if (whole.length <= 500) text = whole;
    else { text = posts[0] ?? ""; firstPostOnly = posts.length > 1; }
    if (!text || text.length > 500) return NextResponse.json({ error: "The first post is over Threads' 500 characters." }, { status: 400 });
  } else {
    text = String(c.caption ?? "").trim();
    hashtags = ((c.hashtags as string[]) ?? []).map((h) => h.replace(/^#/, "")).filter(Boolean).slice(0, 5);
    if (!PRIVACY.includes(body.privacy)) return NextResponse.json({ error: "Choose who can see the TikTok post." }, { status: 400 });
    const media = Array.isArray(body.media) ? body.media.slice(0, 35) : [];
    if (!media.length) return NextResponse.json({ error: "The slides didn't upload. Try again." }, { status: 400 });
    extra.media = media;
    extra.platformSpecificContent = { [account.accountId]: { tiktok_privacyStatus: body.privacy } };
  }

  const payload = { text, accountIds: [account.accountId], scheduledTime: new Date(t).toISOString(), ...(hashtags.length ? { hashtags } : {}), ...extra };
  if (body.dryRun) return NextResponse.json({ dryRun: true, payload, firstPostOnly, account: `@${account.username}` });

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await callTool<any>("schedule_post", payload);
    const postId = r?.id ?? r?.postId ?? r?.post?.id ?? null;
    const updated = await updateDraft(draft._id, {
      schedule: { postId: postId ? String(postId) : null, accountId: account.accountId, handle: account.username, platform: account.platform, at: payload.scheduledTime, firstPostOnly, by: typeof body.reviewer === "string" ? body.reviewer.slice(0, 40) : null },
    });
    return NextResponse.json({ draft: updated, firstPostOnly });
  } catch (e) {
    return NextResponse.json({ error: `Schedchie didn't accept it: ${(e as Error).message}` }, { status: 502 });
  }
}
