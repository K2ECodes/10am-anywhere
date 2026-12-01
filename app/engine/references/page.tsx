import { getSource, listEditsWithProducts, listReferences } from "@/lib/engine/store";
import { kieOn } from "@/lib/engine/kie";
import References from "@/components/engine/References";
import PageHead from "@/components/engine/PageHead";

export const dynamic = "force-dynamic";

export default async function ReferencesPage() {
  const [refs, edits, source] = await Promise.all([listReferences(), listEditsWithProducts(8), getSource()]);
  return (
    <>
      <PageHead
        title="References"
        desc="Upload a screenshot or paste a link to any post or reel you love. The engine makes a 10am version with your real products, ready for your approval."
      />
      <section>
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
