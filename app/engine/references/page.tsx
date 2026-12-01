import { getSource, listEditsWithProducts, listReferences } from "@/lib/engine/store";
import { kieOn } from "@/lib/engine/kie";
import References from "@/components/engine/References";

export const dynamic = "force-dynamic";

export default async function ReferencesPage() {
  const [refs, edits, source] = await Promise.all([listReferences(), listEditsWithProducts(8), getSource()]);
  return (
    <>
      <div className="eng-kicker">Deliverable 02 · Content Engine · Reference studio</div>
      <h1 className="eng-h1">Seen something you love? Make it yours.</h1>
      <p className="eng-lede">
        Paste a link or drop a screenshot of any post or reel. The engine works out why it works, the format, the pacing,
        the framing, and makes a 10am version of it with your real products: the image, the slides or the scenes, the
        caption and, for video, a voiceover in Silke&apos;s voice. Every piece waits for your approval.
      </p>
      <section className="eng-section" style={{ marginTop: 40 }}>
        <References
          initial={refs}
          edits={edits.map((e) => ({ slug: e.slug, title: e.title }))}
          defaultEdit={source?.edit?.slug ?? null}
          generatorOn={kieOn()}
        />
      </section>
    </>
  );
}
