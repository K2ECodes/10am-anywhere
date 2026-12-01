import type { Metadata } from "next";
import "./engine.css";
import EngineShell, { type Badges } from "@/components/engine/EngineShell";
import { getChannels, getSource, listDrafts, listReferences } from "@/lib/engine/store";

export const metadata: Metadata = {
  title: "10am Engine",
  robots: { index: false, follow: false },
};


async function badges(): Promise<Badges> {
  try {
    const [source, drafts, refs, channels] = await Promise.all([getSource(), listDrafts(), listReferences(), getChannels()]);
    return {
      drafts: drafts.filter((d) => d.status === "review" && (!source || d.sourceCode === source.code)).length,
      references: refs.filter((r) => r.status === "review").length,
      channels: channels.length ? `${channels.filter((c) => c.status === "connected").length}/${channels.length}` : "",
    };
  } catch {
    return { drafts: 0, references: 0, channels: "" };
  }
}

export default async function EngineLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="eng">
      <EngineShell badges={await badges()}>{children}</EngineShell>
    </div>
  );
}
