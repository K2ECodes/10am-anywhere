import { getChannels, getSource } from "@/lib/engine/store";
import { schedchieAccounts } from "@/lib/engine/schedchie";
import Channels from "@/components/engine/Channels";
import PageHead from "@/components/engine/PageHead";

export const dynamic = "force-dynamic";

const PLATFORM: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", threads: "Threads", facebook: "Facebook", pinterest: "Pinterest", youtube: "YouTube" };

// The engine's connections. Social accounts are connected through Schedchie
// (each owner signs in on the platform itself), and the services the engine runs
// on are listed by whether they are switched on, never by their keys.
export default async function ChannelsPage() {
  const [accounts, source, live] = await Promise.all([getChannels(), getSource(), schedchieAccounts()]);
  const on = (v?: string) => Boolean(v && v.trim());
  const services = [
    { h: "Drafting assistant", p: "Writes every TikTok, Threads, newsletter and reference draft in the 10am voice.", ok: on(process.env.ANTHROPIC_API_KEY) },
    { h: "Voice", p: "Speaks voiceovers in Silke's AI voice, and in Alexandra's and Corinna's once they are added.", ok: on(process.env.HEYGEN_API_KEY) },
    { h: "Scheduling (Schedchie)", p: live ? `${live.filter((a) => a.healthy).length} accounts ready to schedule to.` : "Schedules approved pieces to your accounts.", ok: Boolean(live) },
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
      <PageHead
        title="Channels"
        desc="Connect each account once by signing in on the platform itself. Nobody shares a password, and nothing is posted until one of you approves it."
      />
      {live ? (
        <section>
          <h2 className="eng-h2">Connected through Schedchie</h2>
          <p className="eng-h2-sub">
            Live from your Schedchie workspace. Approved pieces can be scheduled to any of these from the review board. To add
            an account, connect it in Schedchie and it appears here by itself.
          </p>
          <div className="eng-chan-grid">
            {live.map((a) => (
              <div key={a.accountId} className={`eng-card eng-chan${a.healthy ? " is-on" : ""}`}>
                <div className="eng-chan-head">
                  {a.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.avatarUrl} alt="" className="eng-chan-avatar" />
                  ) : <span className={`eng-chan-mark ${a.platform}`}>{a.platform.slice(0, 2)}</span>}
                  <div>
                    <div className="eng-chan-name">{PLATFORM[a.platform] ?? a.platform}</div>
                    <div className="eng-chan-handle">@{a.username}</div>
                  </div>
                  <span className={`eng-pill ${a.healthy ? "ok" : "bad"}`}>{a.healthy ? "Connected" : "Needs reconnecting"}</span>
                </div>
                <p className="eng-chan-copy" style={{ marginTop: 14, marginBottom: 0 }}>
                  {a.healthy ? "Ready to schedule." : a.reason ?? "Reconnect it in Schedchie."}
                  {a.expiresAt ? ` Access ${a.expiryKind === "renews" ? "renews by itself" : "runs until"} ${new Date(a.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <h2 className="eng-h2">Social accounts</h2>
          <p className="eng-h2-sub">
            {connected} of {accounts.length} connected. To connect one: open its link while logged in to that account, approve
            access, done. Add any further accounts below, then connect them the same way.
          </p>
          <Channels initial={accounts} />
        </section>
      )}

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
