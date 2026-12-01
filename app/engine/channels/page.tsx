import { getChannels, getSource } from "@/lib/engine/store";
import Channels from "@/components/engine/Channels";

export const dynamic = "force-dynamic";

// The engine's connections. Social accounts are connected through Schedchie
// (each owner signs in on the platform itself), and the services the engine runs
// on are listed by whether they are switched on, never by their keys.
export default async function ChannelsPage() {
  const [accounts, source] = await Promise.all([getChannels(), getSource()]);
  const on = (v?: string) => Boolean(v && v.trim());
  const services = [
    { h: "Drafting assistant", p: "Writes every TikTok, Threads, newsletter and reference draft in the 10am voice.", ok: on(process.env.ANTHROPIC_API_KEY) },
    { h: "Voice", p: "Speaks voiceovers in Silke's AI voice, and in Alexandra's and Corinna's once they are added.", ok: on(process.env.HEYGEN_API_KEY) },
    { h: "Image and video generation", p: "Turns a reference into a finished 10am image or video keyframe, with your real products.", ok: on(process.env.KIE_API_KEY) },
    {
      h: "Instagram source",
      p: source ? `Reads @${source.handle}. Last read ${new Date(source.syncedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.` : "Reads your newest Instagram post each week.",
      ok: Boolean(source),
    },
  ];
  const connected = accounts.filter((a) => a.status === "connected").length;

  return (
    <>
      <div className="eng-kicker">Setup · Channels and connections</div>
      <h1 className="eng-h1">Your accounts, connected once.</h1>
      <p className="eng-lede">
        The engine schedules approved pieces straight to your accounts through Schedchie. Each account is connected by
        whoever owns it, by signing in on the platform itself. Nobody shares a password, and nothing goes out until one of
        you has approved it.
      </p>

      <section className="eng-section">
        <h2 className="eng-h2">Social accounts</h2>
        <p className="eng-h2-sub">
          {connected} of {accounts.length} connected. To connect one: open its link while logged in to that account, approve
          access, done. Add any further accounts below, then connect them the same way.
        </p>
        <Channels initial={accounts} />
      </section>

      <section className="eng-section">
        <h2 className="eng-h2">How a piece gets posted</h2>
        <div className="eng-gates">
          <div><b>1. Drafted</b>The engine drafts it from your post, an edit or a reference.</div>
          <div><b>2. Approved</b>One of you approves it, or sends it back with a note.</div>
          <div><b>3. Scheduled</b>Approved pieces go into Schedchie for the right account and time.</div>
          <div><b>4. Posted</b>Schedchie posts it. You can still pull it before it goes out.</div>
        </div>
      </section>

      <section className="eng-section">
        <h2 className="eng-h2">The engine&apos;s connections</h2>
        <p className="eng-h2-sub">
          The services the engine runs on. They can run on your own accounts, so usage is billed to 10am directly and stays
          yours. Keys are held on the server and never shown here.
        </p>
        <div className="eng-grid2">
          {services.map((s) => (
            <div key={s.h} className="eng-card eng-svc">
              <span className={`eng-pill ${s.ok ? "ok" : "warn"}`}>{s.ok ? "Switched on" : "To switch on"}</span>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
