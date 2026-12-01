import { getVoiceShowcase } from "@/lib/engine/store";
import { VOICE_TIPS, VOICE_ROSTER } from "@/lib/engine/voice-clone";
import VoiceStudio from "@/components/engine/VoiceStudio";
import VoiceoverVideo from "@/components/engine/VoiceoverVideo";

export const dynamic = "force-dynamic";

export default async function VoicePage() {
  const show = await getVoiceShowcase();

  return (
    <>
      <div className="eng-kicker">Deliverable 02 · Content Engine · Voice Studio</div>
      <h1 className="eng-h1">Your voice on every reel, without a recording session.</h1>
      <p className="eng-lede">
        AI voices trained on your own recordings. Write the script, hear it in your voice in a few seconds, lay it over
        any video and download the finished clip. No studio, no retakes, and nothing is used without your approval.
      </p>

      <section className="eng-section">
        <h2 className="eng-h2">The voices</h2>
        <p className="eng-h2-sub">Silke&apos;s voice is live. Alexandra&apos;s and Corinna&apos;s are added the same way, from about two minutes of natural speech each.</p>
        <div className="eng-grid3">
          {VOICE_ROSTER.map((v) => (
            <div key={v.name} className="eng-card eng-feature">
              <span className={`eng-pill ${v.ready ? "ok" : "warn"}`}>{v.ready ? "Live" : "To add"}</span>
              <h3>{v.name}</h3>
              <p>{v.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="eng-section">
        <h2 className="eng-h2">Make a voiceover video</h2>
        <p className="eng-h2-sub">Choose a video, write what Silke should say, then play it back over the picture and download the finished clip.</p>
        <VoiceoverVideo />
      </section>

      {show.email ? (
        <section className="eng-section">
          <h2 className="eng-h2">Made with it: How to stay sane in December</h2>
          <p className="eng-h2-sub">Pepa&apos;s edit, voiced in one easy, conversational take in Silke&apos;s AI voice.</p>
          <div className="eng-voice-reels">
            <figure className="eng-card">
              <video src={show.email} poster={show.poster ?? undefined} controls playsInline preload="metadata" />
              <figcaption>
                <b>In Silke&apos;s voice</b>
                <small>Chatty and quick. About 33 seconds.</small>
                <a className="eng-btn ghost" href={show.email + "?dl=december-reel-silke-voice.mp4"}>Download</a>
              </figcaption>
            </figure>
          </div>
        </section>
      ) : null}

      <section className="eng-section">
        <h2 className="eng-h2">Try a single line</h2>
        <p className="eng-h2-sub">Type a line, choose how it should sound, then play it back and download the audio.</p>
        <div className="eng-voice-grid">
          <VoiceStudio />
          <div className="eng-card">
            <div className="eng-meta">Getting the best read</div>
            <ul style={{ paddingLeft: 18, fontSize: 15, lineHeight: 1.6, margin: 0 }}>
              {VOICE_TIPS.map((t) => <li key={t} style={{ marginBottom: 8 }}>{t}</li>)}
            </ul>
            <div className="eng-meta" style={{ marginTop: 24 }}>Whose voice this is</div>
            <p style={{ fontSize: 15, lineHeight: 1.55, margin: 0 }}>
              Each voice is cloned from that person&apos;s own recordings, with their permission, and used only for 10am. It
              lives in this private workspace behind your team password.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
