import { getVoiceShowcase } from "@/lib/engine/store";
import { VOICE_TIPS, VOICE_ROSTER } from "@/lib/engine/voice-clone";
import VoiceStudio from "@/components/engine/VoiceStudio";
import VoiceoverVideo from "@/components/engine/VoiceoverVideo";
import PageHead, { HowItWorks } from "@/components/engine/PageHead";

export const dynamic = "force-dynamic";

export default async function VoicePage() {
  const show = await getVoiceShowcase();

  return (
    <>
      <PageHead
        title="Voice Studio"
        desc="Write a script, hear it in Silke's AI voice in seconds, and lay it over any video. Alexandra's and Corinna's voices are added the same way."
      />

      <section id="video">
        <h2 className="eng-h2">Make a voiceover video</h2>
        <p className="eng-h2-sub">Choose a video, write what Silke should say, play it back over the picture, then download the finished clip.</p>
        <VoiceoverVideo />
      </section>

      <section className="eng-section">
        <h2 className="eng-h2">Just the voice</h2>
        <p className="eng-h2-sub">Type a line, choose how it should sound, then play it back and download the audio.</p>
        <div className="eng-voice-grid">
          <VoiceStudio />
          <div className="eng-card">
            <div className="eng-meta">Getting the best read</div>
            <ul style={{ paddingLeft: 18, fontSize: 15, lineHeight: 1.6, margin: 0 }}>
              {VOICE_TIPS.map((t) => <li key={t} style={{ marginBottom: 8 }}>{t}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="eng-section">
        <h2 className="eng-h2">The voices</h2>
        <p className="eng-h2-sub">Each voice is cloned from that person&apos;s own recordings, with their permission, and used only for 10am.</p>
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

      {show.email ? (
        <HowItWorks title="See an example: How to stay sane in December">
          <div className="eng-voice-reels">
            <figure className="eng-card">
              <video src={show.email} poster={show.poster ?? undefined} controls playsInline preload="metadata" />
              <figcaption>
                <b>In Silke&apos;s voice</b>
                <small>Pepa&apos;s edit, voiced in one easy take. About 33 seconds.</small>
                <a className="eng-btn ghost" href={show.email + "?dl=december-reel-silke-voice.mp4"}>Download</a>
              </figcaption>
            </figure>
          </div>
        </HowItWorks>
      ) : null}
    </>
  );
}
