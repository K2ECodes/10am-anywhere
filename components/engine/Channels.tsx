"use client";

import { useState } from "react";
import type { Channel, Platform } from "@/lib/engine/store";

const LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  threads: "Threads",
  pinterest: "Pinterest",
  youtube: "YouTube Shorts",
  facebook: "Facebook",
};
const STATUS: Record<Channel["status"], { text: string; tone: string }> = {
  "to-add": { text: "Connect link to come", tone: "warn" },
  ready: { text: "Ready to connect", tone: "info" },
  connected: { text: "Connected", tone: "ok" },
};

export default function Channels({ initial }: { initial: Channel[] }) {
  const [accounts, setAccounts] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ platform: "tiktok" as Platform, handle: "", note: "" });

  async function send(body: object, tag: string) {
    setBusy(tag);
    setError(null);
    try {
      const r = await fetch("/api/engine/channels", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = (await r.json()) as { accounts?: Channel[]; error?: string };
      if (!r.ok || !j.accounts) setError(j.error ?? "Something went wrong.");
      else setAccounts(j.accounts);
      return r.ok;
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="eng-chan-grid">
        {accounts.map((a) => (
          <div key={a._key} className={`eng-card eng-chan${a.status === "connected" ? " is-on" : ""}`}>
            <div className="eng-chan-head">
              <span className={`eng-chan-mark ${a.platform}`}>{LABEL[a.platform].slice(0, 2)}</span>
              <div>
                <div className="eng-chan-name">{LABEL[a.platform]}</div>
                <div className="eng-chan-handle">@{a.handle}</div>
              </div>
              <span className={`eng-pill ${STATUS[a.status].tone}`}>{STATUS[a.status].text}</span>
            </div>
            <div className="eng-meta" style={{ marginTop: 14 }}>
              {a.kind === "main" ? "Main account" : "Additional account"}
              {a.note ? ` · ${a.note}` : ""}
            </div>
            {a.status === "connected" ? (
              <p className="eng-chan-copy">
                Connected{a.connectedAt ? ` on ${new Date(a.connectedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}` : ""}.
                Approved pieces for {LABEL[a.platform]} are scheduled here.
              </p>
            ) : a.connectUrl ? (
              <>
                <p className="eng-chan-copy">Open the link while logged in to @{a.handle}, then approve access. It takes a minute.</p>
                <div className="eng-btns">
                  <a className="eng-btn" href={a.connectUrl} target="_blank" rel="noopener noreferrer">Connect in Schedchie</a>
                  <button className="eng-btn quiet" disabled={busy === a._key} onClick={() => send({ action: "update", key: a._key, status: "connected" }, a._key)}>
                    Mark as connected
                  </button>
                </div>
              </>
            ) : (
              <div className="eng-chan-link">
                <input
                  className="eng-input"
                  placeholder="Paste the Schedchie connect link"
                  value={linkDraft[a._key] ?? ""}
                  onChange={(e) => setLinkDraft({ ...linkDraft, [a._key]: e.target.value })}
                />
                <button
                  className="eng-btn ghost"
                  disabled={busy === a._key || !(linkDraft[a._key] ?? "").trim()}
                  onClick={() => send({ action: "update", key: a._key, connectUrl: linkDraft[a._key] }, a._key)}
                >
                  Save link
                </button>
              </div>
            )}
            <div className="eng-chan-foot">
              {a.status === "connected" ? (
                <button className="eng-linkbtn" onClick={() => send({ action: "update", key: a._key, status: a.connectUrl ? "ready" : "to-add" }, a._key)}>Mark as not connected</button>
              ) : null}
              {a.kind === "additional" ? (
                <button className="eng-linkbtn" onClick={() => confirm(`Remove @${a.handle}?`) && send({ action: "remove", key: a._key }, a._key)}>Remove</button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <div className="eng-card eng-chan-add">
        <div className="eng-meta">Add an account</div>
        <div className="eng-chan-addrow">
          <select className="eng-input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as Platform })}>
            {(Object.keys(LABEL) as Platform[]).map((p) => <option key={p} value={p}>{LABEL[p]}</option>)}
          </select>
          <input className="eng-input" placeholder="@handle" value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} />
          <input className="eng-input" placeholder="Note (optional), e.g. second TikTok for gifting" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button
            className="eng-btn"
            disabled={busy === "add" || !form.handle.trim()}
            onClick={async () => {
              if (await send({ action: "add", ...form }, "add")) setForm({ ...form, handle: "", note: "" });
            }}
          >
            Add
          </button>
        </div>
        <p className="eng-chan-copy" style={{ marginBottom: 0 }}>Never type a password here. Each account is connected by signing in to the platform itself, through the Schedchie link.</p>
      </div>
      {error ? <div className="eng-notebox" style={{ marginTop: 16 }}>{error}</div> : null}
    </>
  );
}
