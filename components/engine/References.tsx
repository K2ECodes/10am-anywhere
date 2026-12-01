"use client";

import { useEffect, useState } from "react";
import type { Reference, RefKind, Status } from "@/lib/engine/store";
import Icon from "./Icons";

type Edit = { slug: string; title: string };
type Slide = { text?: string; visual?: string };
type Scene = { seconds?: number; visual?: string; onScreen?: string };
type Prod = { slug: string; brand: string; name: string; price: number; image: string | null };

const KIND_LABEL: Record<RefKind, string> = { image: "Image post", carousel: "Carousel", video: "Video / reel" };
const STATUS_LABEL: Record<Status, { t: string; tone: string }> = {
  review: { t: "Waiting for review", tone: "info" },
  changes: { t: "Changes requested", tone: "warn" },
  approved: { t: "Approved", tone: "ok" },
  rejected: { t: "Rejected", tone: "bad" },
  published: { t: "Posted", tone: "ok" },
};

// Shrinks an image in the browser before upload (long side 1400px, JPEG), so a
// phone screenshot stays well under the upload limit.
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1400 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.86));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default function References({ initial, edits, defaultEdit, generatorOn }: {
  initial: Reference[];
  edits: Edit[];
  defaultEdit: string | null;
  generatorOn: boolean;
}) {
  const [refs, setRefs] = useState(initial);
  const [links, setLinks] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [kind, setKind] = useState<RefKind>("image");
  const [edit, setEdit] = useState(defaultEdit ?? edits[0]?.slug ?? "");
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Poll renders still in progress.
  useEffect(() => {
    const pending = refs.filter((r) => r.gen?.state === "pending").map((r) => r._id);
    if (!pending.length) return;
    const t = setTimeout(async () => {
      const fresh = await Promise.all(pending.map((id) => fetch(`/api/engine/references/${encodeURIComponent(id)}`).then((r) => r.json()).catch(() => null)));
      setRefs((cur) => cur.map((r) => fresh.find((f) => f?.reference?._id === r._id)?.reference ?? r));
    }, 6000);
    return () => clearTimeout(t);
  }, [refs]);

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 4 - images.length);
    const shrunk = await Promise.all(picked.map(shrink));
    setImages((cur) => [...cur, ...shrunk].slice(0, 4));
  }

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/engine/references", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ links: links.split(/\s+/).filter(Boolean), images, kind, brief, editSlug: edit || undefined }),
      });
      const j = (await r.json()) as { reference?: Reference; error?: string };
      if (!r.ok || !j.reference) return setError(j.error ?? "Something went wrong.");
      setRefs((cur) => [j.reference!, ...cur]);
      setLinks("");
      setImages([]);
      setBrief("");
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="eng-card eng-ref-form">
        <div className="eng-ref-cols">
          <div>
            <div className="eng-meta">1. The reference</div>
            <label
              className={`eng-upload${images.length ? " has-files" : ""}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
            >
              <input type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
              <span className="eng-upload-icon"><Icon name="upload" size={24} /></span>
              <b>Upload screenshots</b>
              <span>Drag them here or click to choose. Up to 4 images: a post, or frames from a reel.</span>
            </label>
            {images.length ? (
              <div className="eng-ref-thumbs">
                {images.map((src, i) => (
                  <button key={i} type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} title="Remove">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    <span>Remove</span>
                  </button>
                ))}
              </div>
            ) : null}
            <div className="eng-or"><span>or paste a link</span></div>
            <textarea
              className="eng-note eng-links"
              placeholder="https://www.tiktok.com/… or https://www.instagram.com/p/… (one per line)"
              value={links}
              onChange={(e) => setLinks(e.target.value)}
            />
          </div>
          <div>
            <div className="eng-meta">2. What to make</div>
            <div className="eng-voice-delivery" role="radiogroup" aria-label="Format" style={{ marginBottom: 14, display: "inline-flex" }}>
              {(Object.keys(KIND_LABEL) as RefKind[]).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? "on" : undefined} onClick={() => setKind(k)}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
            <div className="eng-meta">3. With products from</div>
            <select className="eng-input" value={edit} onChange={(e) => setEdit(e.target.value)} style={{ width: "100%", marginBottom: 14 }}>
              {edits.map((e) => <option key={e.slug} value={e.slug}>{e.title}</option>)}
            </select>
            <div className="eng-meta">4. Anything to keep or change (optional)</div>
            <textarea className="eng-note" placeholder="e.g. same framing and pace, but for the gifting edit, autumn light" value={brief} onChange={(e) => setBrief(e.target.value)} />
            <button className="eng-btn" disabled={busy || (!links.trim() && !images.length)} onClick={create} style={{ width: "100%" }}>
              {busy ? "Studying the reference…" : "Make our version"}
            </button>
            {!generatorOn ? <p className="eng-ref-hint">Image generation is switched on at setup. Until then you get the full draft and the image brief.</p> : null}
          </div>
        </div>
        {error ? <div className="eng-notebox" style={{ marginTop: 16, marginBottom: 0 }}>{error}</div> : null}
      </div>

      {refs.length ? (
        <div className="eng-ref-list">
          {refs.map((r) => <RefCard key={r._id} r={r} onChange={(n) => setRefs((cur) => cur.map((x) => (x._id === n._id ? n : x)))} />)}
        </div>
      ) : (
        <div className="eng-empty" style={{ marginTop: 24 }}>Your first reference will appear here.</div>
      )}
    </>
  );
}

function RefCard({ r, onChange }: { r: Reference; onChange: (r: Reference) => void }) {
  const c = r.content as Record<string, unknown>;
  const a = (c.analysis ?? {}) as Record<string, string>;
  const slides = (c.slides ?? []) as Slide[];
  const scenes = (c.scenes ?? []) as Scene[];
  const prods = (c.productsDetail ?? []) as Prod[];
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState<string | null>(null);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const st = STATUS_LABEL[r.status] ?? STATUS_LABEL.review;

  async function decide(status: Status) {
    setBusy(true);
    const res = await fetch(`/api/engine/references/${encodeURIComponent(r._id)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status, note }),
    });
    const j = await res.json().catch(() => ({}));
    if (j.reference) onChange(j.reference);
    setBusy(false);
  }

  async function voiceIt() {
    setVoiceBusy(true);
    const res = await fetch("/api/engine/voice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: String(c.voiceover ?? ""), delivery: "lively", voice: "silke" }),
    });
    if (res.ok) setVoice(URL.createObjectURL(await res.blob()));
    setVoiceBusy(false);
  }

  return (
    <article className="eng-card eng-ref">
      <div className="eng-ref-head">
        <div>
          <div className="eng-meta">{KIND_LABEL[r.kind]} · {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div>
          <h3>{String(c.title ?? "Our version")}</h3>
        </div>
        <span className={`eng-pill ${st.tone}`}>{st.t}</span>
      </div>

      <div className="eng-ref-body">
        <div className="eng-ref-visuals">
          <figure>
            <figcaption>The reference</figcaption>
            {r.refImages?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.refImages[0]} alt="" />
            ) : <div className="eng-ref-ph">{r.links?.[0] ? <a href={r.links[0]} target="_blank" rel="noopener noreferrer">Open the link</a> : "No preview"}</div>}
          </figure>
          <figure>
            <figcaption>Our version</figcaption>
            {r.gen?.state === "done" && r.gen.image ? (
              <a href={r.gen.image} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.gen.image} alt="" />
              </a>
            ) : (
              <div className="eng-ref-ph">
                {r.gen?.state === "pending" ? "Rendering…" : r.gen?.state === "failed" ? "The render failed. The brief is below." : "Image brief below"}
              </div>
            )}
          </figure>
        </div>

        <div className="eng-ref-text">
          <p className="eng-ref-idea">{String(c.idea ?? "")}</p>
          {a.whyItWorks ? <p className="eng-ref-why"><b>Why the reference works.</b> {a.whyItWorks}</p> : null}
          {slides.length ? (
            <ol className="eng-ref-steps">{slides.map((s, i) => <li key={i}><b>{s.text}</b>{s.visual ? <small>{s.visual}</small> : null}</li>)}</ol>
          ) : null}
          {scenes.length ? (
            <ol className="eng-ref-steps">{scenes.map((s, i) => <li key={i}><b>{s.onScreen || "No text"}</b><small>{s.seconds ? `${s.seconds}s · ` : ""}{s.visual}</small></li>)}</ol>
          ) : null}
          {c.onImageText ? <p><b>On the image:</b> {String(c.onImageText)}</p> : null}
          {c.voiceover ? (
            <div className="eng-ref-vo">
              <div className="eng-meta">Voiceover, Silke&apos;s voice</div>
              <p>{String(c.voiceover)}</p>
              {voice ? <audio src={voice} controls /> : (
                <button className="eng-btn ghost" disabled={voiceBusy} onClick={voiceIt}>{voiceBusy ? "Speaking…" : "Hear it in Silke's voice"}</button>
              )}
            </div>
          ) : null}
          <div className="eng-meta" style={{ marginTop: 14 }}>Caption</div>
          <p className="eng-caption">{String(c.caption ?? "")}{Array.isArray(c.hashtags) && c.hashtags.length ? `\n\n${(c.hashtags as string[]).map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}` : ""}</p>
          {prods.length ? (
            <div className="eng-ref-prods">
              {prods.map((p) => (
                <span key={p.slug}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? <img src={`${p.image}${p.image.includes("?") ? "&" : "?"}w=120`} alt="" /> : null}
                  {p.brand} · €{p.price}
                </span>
              ))}
            </div>
          ) : null}
          <details className="eng-ref-brief">
            <summary>Image brief</summary>
            <p>{String(c.imagePrompt ?? "")}</p>
          </details>
        </div>
      </div>

      <div className="eng-draft-actions">
        {r.note ? <div className="eng-notebox">Note: {r.note}</div> : null}
        <textarea className="eng-note" placeholder="A note for the team (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="eng-btns">
          <button className="eng-btn" disabled={busy} onClick={() => decide("approved")}>Approve</button>
          <button className="eng-btn ghost" disabled={busy} onClick={() => decide("changes")}>Ask for changes</button>
          <button className="eng-btn quiet" disabled={busy} onClick={() => decide("rejected")}>Reject</button>
        </div>
      </div>
    </article>
  );
}
