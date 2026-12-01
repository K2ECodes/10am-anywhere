import { NextResponse } from "next/server";
import { createReference, getSource, listEditsWithProducts, storeImage, updateReference, type RefKind } from "@/lib/engine/store";
import { VOICE_GUIDE, DISCLOSURE, houseStyle } from "@/lib/engine/voice";
import { linkPreview, fetchImage } from "@/lib/engine/preview";
import { kieOn, startImage } from "@/lib/engine/kie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const KINDS: RefKind[] = ["image", "carousel", "video"];

const SHAPE: Record<RefKind, string> = {
  image: `{"analysis": {"format": string, "whyItWorks": string, "look": string}, "title": string, "idea": string, "imagePrompt": string, "onImageText": string, "caption": string, "hashtags": string[], "products": string[]}`,
  carousel: `{"analysis": {"format": string, "whyItWorks": string, "look": string}, "title": string, "idea": string, "imagePrompt": string, "slides": [{"text": string, "visual": string}], "caption": string, "hashtags": string[], "products": string[]}`,
  video: `{"analysis": {"format": string, "whyItWorks": string, "look": string}, "title": string, "idea": string, "imagePrompt": string, "scenes": [{"seconds": number, "visual": string, "onScreen": string}], "voiceover": string, "caption": string, "hashtags": string[], "products": string[]}`,
};

const BRIEF: Record<RefKind, string> = {
  image: "Recreate it as one 10am image post (4:5).",
  carousel: "Recreate it as a 10am carousel of 5 to 8 slides (4:5).",
  video: "Recreate it as a 10am vertical video of 15 to 35 seconds (9:16), faceless unless the reference depends on a person. The voiceover is read by Silke's AI voice: chatty and quick, like talking to a friend, wit as throwaway asides, no staged one-word beats.",
};

// Takes links and/or uploaded images of a post the team likes, works out why it
// works, and drafts a 10am version of it with real products from an edit. The
// result lands in review: nothing is posted from here.
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "The drafting assistant is not switched on yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { links?: string[]; images?: string[]; kind?: RefKind; brief?: string; editSlug?: string };
  const kind: RefKind = KINDS.includes(body.kind as RefKind) ? (body.kind as RefKind) : "image";
  const links = (body.links ?? []).map((l) => l.trim()).filter((l) => /^https?:\/\//i.test(l)).slice(0, 5);
  const uploads = (body.images ?? []).filter((d) => /^data:image\/(jpeg|png|webp);base64,/.test(d)).slice(0, 4);
  if (!links.length && !uploads.length) return NextResponse.json({ error: "Add a link or an image of the reference." }, { status: 400 });

  // 1. The reference itself: uploads first (most reliable), then link previews.
  const seen: { data: Buffer; type: string }[] = [];
  const refImages: string[] = [];
  for (let i = 0; i < uploads.length; i++) {
    const d = uploads[i];
    const [, type, b64] = d.match(/^data:(image\/\w+);base64,(.*)$/) ?? [];
    const data = Buffer.from(b64 ?? "", "base64");
    if (!data.length) continue;
    seen.push({ data, type });
    refImages.push(await storeImage(data, `reference-upload-${Date.now()}-${i}.${type.split("/")[1]}`));
  }
  const titles: string[] = [];
  for (const link of links) {
    const p = await linkPreview(link);
    if (p.title) titles.push(p.title.slice(0, 300));
    if (!p.image) continue;
    const img = await fetchImage(p.image);
    if (!img) continue;
    seen.push(img);
    refImages.push(await storeImage(img.data, `reference-link-${Date.now()}.${img.type.split("/")[1]}`));
  }
  if (!seen.length && !body.brief?.trim()) {
    return NextResponse.json({ error: "Couldn't load a preview from that link (Instagram often hides it). Upload a screenshot of the post instead, or describe it in the brief." }, { status: 422 });
  }

  // 2. The products it can feature: the chosen edit, or the one behind the latest post.
  const [edits, source] = await Promise.all([listEditsWithProducts(6), getSource()]);
  const edit = edits.find((e) => e.slug === body.editSlug) ?? edits.find((e) => e.slug === source?.edit?.slug) ?? edits[0] ?? null;
  const products = (edit?.products ?? []).filter((p) => p.image).slice(0, 14);

  const system = [
    `You are the creative assistant for 10am (10amanywhere.com), a Berlin lifestyle publication run by three friends: Silke, Alexandra and Corinna.`,
    `Voice: ${VOICE_GUIDE.summary}`,
    `Principles:\n${VOICE_GUIDE.principles.map((p) => `- ${p}`).join("\n")}`,
    `Never use these words: ${VOICE_GUIDE.avoid.join(", ")}.`,
    `House rules: never use em dashes or en dashes; no exclamation marks; anything that shows or links products carries "${DISCLOSURE}" at the start of the caption.`,
    `You adapt references: keep what makes the reference work (format, pacing, framing, hook, composition, mood) and make it unmistakably 10am, featuring only the real products listed. Never copy the reference's text, logos, people or watermark.`,
    `imagePrompt describes one finished still (for a video: its opening frame) for an image model: scene, light, framing and styling, matching the reference's look, with the chosen products placed exactly as they are. No text in the image.`,
    `"products" lists the slugs you feature (1 to 4). Reply with JSON only, no commentary, no code fences.`,
  ].join("\n\n");

  const user = [
    seen.length ? `The reference is shown above (${seen.length} image${seen.length > 1 ? "s" : ""}).` : "",
    links.length ? `Reference link${links.length > 1 ? "s" : ""}: ${links.join(", ")}` : "",
    titles.length ? `Text from the link: ${titles.join(" | ")}` : "",
    body.brief?.trim() ? `The team's note: "${body.brief.trim().slice(0, 600)}"` : "",
    edit ? `Feature products from the edit "${edit.title}" (${edit.slug}):\n${products.map((p) => `- ${p.brand}, ${p.name}, ${p.price} ${p.currency} [slug: ${p.slug}]`).join("\n")}` : "No edit is published yet: suggest the kind of piece to feature instead of naming products.",
    `Task: ${BRIEF[kind]}`,
    `Return JSON in exactly this shape: ${SHAPE[kind]}`,
  ].filter(Boolean).join("\n\n");

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ENGINE_MODEL || "claude-sonnet-5-5",
      max_tokens: 8000,
      system,
      messages: [{
        role: "user",
        content: [
          ...seen.map((s) => ({ type: "image", source: { type: "base64", media_type: s.type, data: s.data.toString("base64") } })),
          { type: "text", text: user },
        ],
      }],
    }),
  });
  if (!r.ok) return NextResponse.json({ error: "The drafting assistant couldn't read that reference. Try again.", detail: (await r.text()).slice(0, 300) }, { status: 502 });
  const out = await r.json();
  const text: string = (out.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
  let content: Record<string, unknown>;
  try {
    content = houseStyle(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
  } catch {
    return NextResponse.json({ error: "The draft came back unreadable. Try again." }, { status: 502 });
  }
  const chosen = products.filter((p) => ((content.products as string[]) ?? []).includes(p.slug));
  content.productsDetail = chosen.map((p) => ({ slug: p.slug, brand: p.brand, name: p.name, price: p.price, image: p.image }));

  let ref = await createReference({ kind, links, refImages, editSlug: edit?.slug ?? null, brief: body.brief?.trim() || null, content, gen: { state: "off" } });

  // 3. Render the still when image generation is switched on.
  if (kieOn() && typeof content.imagePrompt === "string") {
    try {
      const prompt = `${content.imagePrompt} Editorial, natural and premium, no text, no logos, no watermark.${chosen.length ? ` The products in the reference images must appear exactly as they are: ${chosen.map((p) => `${p.brand} ${p.name}`).join(", ")}.` : ""}`;
      const taskId = await startImage(prompt, [...refImages.slice(0, 2), ...chosen.map((p) => p.image as string)], kind === "video" ? "9:16" : "4:5");
      ref = await updateReference(ref._id, { gen: { state: "pending", taskId } });
    } catch (e) {
      ref = await updateReference(ref._id, { gen: { state: "failed", error: (e as Error).message.slice(0, 200) } });
    }
  }
  return NextResponse.json({ reference: ref });
}
