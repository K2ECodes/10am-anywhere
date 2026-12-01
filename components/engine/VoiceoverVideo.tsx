"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_CHARS } from "@/lib/engine/voice-clone";
import Icon from "./Icons";

// Voiceover videos, made in the browser: pick a video (it never leaves the
// computer), write the script, hear it in Silke's voice over the picture, then
// download the finished clip. The video plays to the end; if the voice runs longer,
// the last frame holds until it finishes. The original sound can stay, quietly.
function pickType() {
  const types = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
  return types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

export default function VoiceoverVideo() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("");
  const [script, setScript] = useState("");
  const [voice, setVoice] = useState<{ url: string; blob: Blob } | null>(null);
  const [keepOriginal, setKeepOriginal] = useState(true);
  const [busy, setBusy] = useState<"voice" | "export" | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ url: string; ext: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = useRef<HTMLVideoElement | null>(null);
  const previewAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  async function makeVoice() {
    setBusy("voice");
    setError(null);
    setResult(null);
    try {
      const r = await fetch("/api/engine/voice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: script, delivery: "lively", voice: "silke" }),
      });
      if (!r.ok) {
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        return setError(j.error === "voice_offline" ? "The voice is not switched on yet." : j.error ?? "Something went wrong.");
      }
      const blob = await r.blob();
      setVoice({ url: URL.createObjectURL(blob), blob });
    } finally {
      setBusy(null);
    }
  }

  function playTogether() {
    const v = preview.current, a = previewAudio.current;
    if (!v || !a) return;
    v.currentTime = 0;
    a.currentTime = 0;
    v.muted = !keepOriginal;
    v.volume = 0.15;
    v.play();
    a.play();
  }

  async function exportVideo() {
    if (!videoUrl || !voice) return;
    const type = pickType();
    if (!type) return setError("This browser can't export video. Use Chrome or Safari.");
    setBusy("export");
    setError(null);
    setProgress(0);
    try {
      const v = document.createElement("video");
      v.src = videoUrl;
      v.playsInline = true;
      await new Promise((ok, fail) => { v.onloadedmetadata = ok; v.onerror = fail; });
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d")!;
      const ac = new AudioContext();
      const dest = ac.createMediaStreamDestination();
      const buf = await ac.decodeAudioData(await voice.blob.arrayBuffer());
      const vo = ac.createBufferSource();
      vo.buffer = buf;
      vo.connect(dest);
      if (keepOriginal) {
        const g = ac.createGain();
        g.gain.value = 0.15;
        ac.createMediaElementSource(v).connect(g).connect(dest);
      } else {
        v.muted = true;
      }
      const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 10_000_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const total = Math.max(v.duration, buf.duration + 0.4);
      let raf = 0;
      const t0 = performance.now();
      const draw = () => {
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        setProgress(Math.min(1, (performance.now() - t0) / 1000 / total));
        raf = requestAnimationFrame(draw);
      };
      const done = new Promise<void>((ok) => { rec.onstop = () => ok(); });
      rec.start(500);
      draw();
      await v.play();
      vo.start(ac.currentTime + 0.15);
      await new Promise((ok) => setTimeout(ok, total * 1000 + 300));
      cancelAnimationFrame(raf);
      rec.stop();
      await done;
      v.pause();
      ac.close();
      const blob = new Blob(chunks, { type: type.split(";")[0] });
      setResult({ url: URL.createObjectURL(blob), ext: type.includes("mp4") ? "mp4" : "webm" });
    } catch {
      setError("The export didn't work in this browser. Try Chrome or Safari, or download the voiceover and add it in your editor.");
    } finally {
      setBusy(null);
    }
  }

  const base = videoName.replace(/\.[^.]+$/, "") || "video";

  return (
    <div className="eng-card eng-vov">
      <div className="eng-ref-cols">
        <div>
          <div className="eng-meta">1. Your video</div>
          <label className={`eng-upload${videoName ? " has-files" : ""}`}>
            <input
              type="file"
              accept="video/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setVideoUrl(URL.createObjectURL(f));
                setVideoName(f.name);
                setResult(null);
              }}
            />
            <span className="eng-upload-icon"><Icon name="video" size={24} /></span>
            <b>{videoName ? videoName : "Choose a video"}</b>
            <span>{videoName ? "Click to choose another." : "From this computer. It stays here, nothing is uploaded."}</span>
          </label>
          {videoUrl ? <video ref={preview} src={videoUrl} className="eng-vov-video" style={{ marginTop: 12, borderRadius: 10 }} controls playsInline /> : null}
        </div>
        <div>
          <div className="eng-meta">2. The script</div>
          <textarea
            className="eng-note eng-voice-text"
            maxLength={MAX_CHARS}
            placeholder="Okay, December. The most wonderful time of the year, apparently…"
            value={script}
            onChange={(e) => setScript(e.target.value)}
          />
          <small className="eng-voice-count">About {Math.round(script.trim().split(/\s+/).filter(Boolean).length / 3)} seconds of voice</small>
          <div className="eng-btns" style={{ marginTop: 12 }}>
            <button className="eng-btn" disabled={busy !== null || !script.trim()} onClick={makeVoice}>
              {busy === "voice" ? "Speaking…" : voice ? "Make it again" : "Make the voiceover"}
            </button>
          </div>
          {voice ? (
            <>
              <audio ref={previewAudio} src={voice.url} controls style={{ width: "100%", marginTop: 14 }} />
              <label className="eng-vov-check">
                <input type="checkbox" checked={keepOriginal} onChange={(e) => setKeepOriginal(e.target.checked)} /> Keep the video&apos;s own sound, quietly underneath
              </label>
              <div className="eng-btns" style={{ marginTop: 12 }}>
                <button className="eng-btn ghost" disabled={!videoUrl} onClick={playTogether}>Play together</button>
                <button className="eng-btn" disabled={!videoUrl || busy !== null} onClick={exportVideo}>
                  {busy === "export" ? `Making the video… ${Math.round(progress * 100)}%` : "Make the video"}
                </button>
                <a className="eng-btn quiet" href={voice.url} download={`${base}-silke-voiceover.wav`}>Voiceover only</a>
              </div>
              {busy === "export" ? <p className="eng-ref-hint">This plays the video through once in the background, so it takes as long as the video. Keep this tab open.</p> : null}
            </>
          ) : null}
          {result ? (
            <div className="eng-notebox" style={{ marginTop: 16, background: "#E7F0E8" }}>
              Done. <a href={result.url} download={`${base}-silke-voiceover.${result.ext}`}>Download the video</a>
              {result.ext === "webm" ? " (this browser saves WebM; Safari or a recent Chrome saves MP4 for Instagram)" : ""}
            </div>
          ) : null}
          {error ? <div className="eng-notebox" style={{ marginTop: 16 }}>{error}</div> : null}
        </div>
      </div>
    </div>
  );
}
