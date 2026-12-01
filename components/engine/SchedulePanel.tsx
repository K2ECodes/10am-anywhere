"use client";

import { useState } from "react";
import type { Draft } from "@/lib/engine/store";
import type { SchedAccount } from "@/lib/engine/schedchie";

const PRIVACY: [string, string][] = [
  ["PUBLIC_TO_EVERYONE", "Everyone"],
  ["FOLLOWER_OF_CREATOR", "Followers"],
  ["MUTUAL_FOLLOW_FRIENDS", "Friends"],
  ["SELF_ONLY", "Only me (test)"],
];

// Tomorrow at 18:00, Berlin time, as a datetime-local value.
function defaultWhen() {
  const d = new Date(Date.now() + 86_400_000);
  const day = d.toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" });
  return `${day}T18:00`;
}

const fmtBerlin = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }) + " Berlin";

// Draws one TikTok slide: the Instagram image with its on-screen text, in TikTok's
// own style (white, bold, soft shadow), as the preview shows it. TikTok's API can't
// add text to photo posts, so the text is drawn into the image.
async function renderSlide(src: string, text: string): Promise<string> {
  const u = new URL(src);
  u.searchParams.set("w", "1080");
  u.searchParams.set("fm", "jpg");
  const img = new Image();
  // Through the engine's own image route: Sanity's CDN refuses cross-origin reads.
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = `/api/engine/image?src=${encodeURIComponent(u.toString())}`; });
  const W = 1080, H = Math.round((img.height / img.width) * 1080);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, W, H);
  if (text.trim()) {
    const size = 58;
    ctx.font = `700 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = text.trim().split(/\s+/), lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > W * 0.82 && line) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    const lh = size * 1.22, top = H * 0.38 - ((lines.length - 1) * lh) / 2;
    ctx.shadowColor = "rgba(0,0,0,0.75)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#fff";
    lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lh));
  }
  return c.toDataURL("image/jpeg", 0.9);
}

export default function SchedulePanel({ d, accounts, slides, reviewer, onDone }: {
  d: Draft;
  accounts: SchedAccount[];
  slides: string[];
  reviewer: string;
  onDone: (d: Draft) => void;
}) {
  const options = accounts.filter((a) => a.platform === d.format);
  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState(options[0]?.accountId ?? "");
  const [when, setWhen] = useState(defaultWhen());
  const [privacy, setPrivacy] = useState("PUBLIC_TO_EVERYONE");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (d.schedule) {
    return (
      <div className="eng-sched-done">
        <b>Scheduled</b> for {fmtBerlin(d.schedule.at)} on @{d.schedule.handle}.
        {d.schedule.firstPostOnly ? <span> Only the first post of the thread goes out; add the others as replies in Threads once it&apos;s live.</span> : null}
      </div>
    );
  }
  if (!options.length) return null;

  async function schedule() {
    const acc = options.find((a) => a.accountId === accountId);
    if (!acc) return;
    const label = new Date(when).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    if (!confirm(`Schedule this to post on @${acc.username} on ${label} (Berlin time)?`)) return;
    setError(null);
    try {
      let media: unknown[] = [];
      if (d.format === "tiktok") {
        const list = ((d.content.slides as { image: number; onScreen?: string }[]) ?? []).filter((s) => slides[s.image - 1]);
        for (let i = 0; i < list.length; i++) {
          setBusy(`Preparing slide ${i + 1} of ${list.length}…`);
          const data = await renderSlide(slides[list[i].image - 1], list[i].onScreen ?? "");
          const r = await fetch("/api/engine/schedule", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "media", data, filename: `slide-${i + 1}.jpg` }) });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error ?? "Upload failed");
          media.push(j.media);
        }
      }
      setBusy("Scheduling…");
      const r = await fetch("/api/engine/schedule", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "post", draftId: d._id, accountId, when, privacy, media, reviewer }),
      });
      const j = await r.json();
      if (!r.ok || !j.draft) throw new Error(j.error ?? "Scheduling failed");
      onDone(j.draft);
      media = [];
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!open) {
    return <button className="eng-btn" onClick={() => setOpen(true)}>Schedule</button>;
  }
  return (
    <div className="eng-sched">
      <div className="eng-sched-row">
        <label>Account
          <select className="eng-input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {options.map((a) => <option key={a.accountId} value={a.accountId}>@{a.username}{a.healthy ? "" : " (reconnect)"}</option>)}
          </select>
        </label>
        <label>When (Berlin time)
          <input className="eng-input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        {d.format === "tiktok" ? (
          <label>Who can see it
            <select className="eng-input" value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
              {PRIVACY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      {d.format === "threads" && ((d.content.posts as string[]) ?? []).join("\n\n").length > 500 ? (
        <p className="eng-sched-note">This thread is longer than one Threads post, so the first post is scheduled. Add the others as replies in Threads once it&apos;s live.</p>
      ) : null}
      <div className="eng-btns">
        <button className="eng-btn" disabled={busy !== null || !accountId} onClick={schedule}>{busy ?? "Schedule it"}</button>
        <button className="eng-btn quiet" disabled={busy !== null} onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {error ? <div className="eng-notebox" style={{ marginTop: 10 }}>{error}</div> : null}
    </div>
  );
}
