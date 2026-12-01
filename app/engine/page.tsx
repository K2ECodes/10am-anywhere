import Link from "next/link";
import { getChannels, getSource, listDrafts, listReferences } from "@/lib/engine/store";
import { schedchieAccounts } from "@/lib/engine/schedchie";
import { FORMATS } from "@/lib/engine/voice";
import Icon, { type IconName } from "@/components/engine/Icons";

export const dynamic = "force-dynamic";

const PLATFORM: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", threads: "Threads", pinterest: "Pinterest", youtube: "YouTube", facebook: "Facebook" };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/Berlin" });

const ACTIONS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/engine/references", icon: "upload", title: "Upload a reference", text: "Drop a post or reel you love. Get a 10am version of it." },
  { href: "/engine/content", icon: "drafts", title: "Draft from your latest post", text: "TikTok, Threads and newsletter versions in one click." },
  { href: "/engine/voice", icon: "video", title: "Make a voiceover video", text: "Write a script, hear it in Silke's voice over any video." },
  { href: "/engine/channels", icon: "link", title: "Connect an account", text: "Link Instagram, TikTok, Threads and more for posting." },
];

export default async function EngineHome() {
  const [source, drafts, refs, manual, live] = await Promise.all([getSource(), listDrafts(), listReferences(), getChannels(), schedchieAccounts()]);
  // Accounts as Schedchie reports them when it's connected; otherwise the manual list.
  const channels = live
    ? live.map((a) => ({ _key: a.accountId, platform: a.platform, handle: a.username, status: a.healthy ? "connected" : "ready" }))
    : manual.map((c) => ({ _key: c._key, platform: c.platform as string, handle: c.handle, status: c.status as string }));
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/Berlin" }));
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const waiting = [
    ...drafts
      .filter((d) => d.status === "review" && (!source || d.sourceCode === source.code))
      .map((d) => ({ key: d._id, href: "/engine/content", kind: FORMATS[d.format].label, title: source?.edit?.title ?? "Latest post", at: d.createdAt })),
    ...refs
      .filter((r) => r.status === "review")
      .map((r) => ({ key: r._id, href: "/engine/references", kind: "Reference", title: String((r.content as { title?: string }).title ?? "Our version"), at: r.createdAt })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const connected = channels.filter((c) => c.status === "connected").length;

  return (
    <>
      <header className="eng-pagehead eng-home-head">
        <div>
          <h1>{hello}.</h1>
          <p>What would you like to make today?</p>
        </div>
      </header>

      <div className="eng-actions">
        {ACTIONS.map((a) => (
          <Link key={a.href} href={a.href} className="eng-action">
            <span className="eng-action-icon"><Icon name={a.icon} size={22} /></span>
            <b>{a.title}</b>
            <span>{a.text}</span>
            <span className="eng-action-go"><Icon name="arrow" size={18} /></span>
          </Link>
        ))}
      </div>

      <div className="eng-home-grid">
        <section className="eng-panel">
          <div className="eng-panel-head">
            <h2>Waiting for your review</h2>
            <span className="eng-count">{waiting.length}</span>
          </div>
          {waiting.length ? (
            <ul className="eng-list">
              {waiting.slice(0, 8).map((w) => (
                <li key={w.key}>
                  <Link href={w.href}>
                    <span className="eng-list-kind">{w.kind}</span>
                    <span className="eng-list-title">{w.title}</span>
                    <span className="eng-list-date">{fmtDate(w.at)}</span>
                    <Icon name="arrow" size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="eng-panel-empty">
              <Icon name="check" size={22} />
              <p>All caught up. New drafts and references will appear here for you to approve.</p>
            </div>
          )}
        </section>

        <div className="eng-home-side">
          {source ? (
            <section className="eng-panel">
              <div className="eng-panel-head"><h2>Your latest post</h2></div>
              <div className="eng-latest">
                {source.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={source.image} alt="" />
                ) : null}
                <div>
                  <div className="eng-small">Instagram · {fmtDate(source.postedAt)}</div>
                  <p>{source.caption.split("\n")[0]}</p>
                  {source.edit ? <div className="eng-small">Linked to <b>{source.edit.title}</b>{source.keyword ? ` · keyword ${source.keyword}` : ""}</div> : null}
                </div>
              </div>
              <Link href="/engine/content" className="eng-btn eng-btn-block">Draft from this post</Link>
            </section>
          ) : null}

          <section className="eng-panel">
            <div className="eng-panel-head"><h2>Accounts</h2><span className="eng-count">{connected}/{channels.length}</span></div>
            <ul className="eng-mini-accounts">
              {channels.map((c) => (
                <li key={c._key}>
                  <span className={`eng-dot ${c.status === "connected" ? "on" : ""}`} />
                  <span>{PLATFORM[c.platform] ?? c.platform}</span>
                  <span className="eng-small">@{c.handle}</span>
                </li>
              ))}
            </ul>
            <Link href="/engine/channels" className="eng-btn ghost eng-btn-block">{connected === channels.length && channels.length ? "Manage accounts" : "Connect accounts"}</Link>
          </section>
        </div>
      </div>

      <section className="eng-projects">
        <h2>Your projects</h2>
        <div className="eng-projects-grid">
          <Link href="/engine/aeo" className="eng-project"><span className="eng-pill ok">Live</span><b>AI search (AEO)</b><span>How ChatGPT, Perplexity and Google&apos;s AI read and cite 10am.</span></Link>
          <Link href="/engine/content" className="eng-project"><span className="eng-pill ok">Live</span><b>Content Engine</b><span>Your posts adapted for TikTok, Threads and email, with approval on every piece.</span></Link>
          <Link href="/engine/growth" className="eng-project"><span className="eng-pill warn">Next</span><b>Phase Three</b><span>Reels, carousels and posting at volume, plus 10am Kids.</span></Link>
        </div>
      </section>
    </>
  );
}
