import { NextResponse } from "next/server";
import { getReference, updateReference, storeImage, type Status } from "@/lib/engine/store";
import { kieOn, taskState } from "@/lib/engine/kie";
import { fetchImage } from "@/lib/engine/preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// GET: the reference, finishing its render if the generator is done (the result is
// copied into the engine so it outlives the generator's link).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  let ref = await getReference(params.id);
  if (!ref) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (ref.gen?.state === "pending" && ref.gen.taskId && kieOn()) {
    try {
      const s = await taskState(ref.gen.taskId);
      if (s.state === "done" && s.url) {
        const img = await fetchImage(s.url);
        const url = img ? await storeImage(img.data, `reference-result-${ref._id.split(".")[1]}.png`) : s.url;
        ref = await updateReference(ref._id, { gen: { state: "done", taskId: ref.gen.taskId, image: url } });
      } else if (s.state === "failed") {
        ref = await updateReference(ref._id, { gen: { state: "failed", taskId: ref.gen.taskId, error: s.error } });
      }
    } catch {
      /* still pending; try again on the next poll */
    }
  }
  return NextResponse.json({ reference: ref });
}

const DECISIONS: Status[] = ["approved", "changes", "rejected", "review"];

// POST: a reviewer's decision.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { status, note } = (await req.json().catch(() => ({}))) as { status?: Status; note?: string };
  if (!status || !DECISIONS.includes(status)) return NextResponse.json({ error: "unknown decision" }, { status: 400 });
  const ref = await updateReference(params.id, { status, note: note?.trim().slice(0, 600) || null });
  return NextResponse.json({ reference: ref });
}
