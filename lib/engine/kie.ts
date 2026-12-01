// kie.ai: image (and later video) generation for the Reference studio.
// KIE_API_KEY is server-only. Without it, references are still analysed and
// drafted, just not rendered.
const BASE = "https://api.kie.ai";

export const kieOn = () => Boolean(process.env.KIE_API_KEY?.trim());

async function call<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${process.env.KIE_API_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const j = (await r.json().catch(() => ({}))) as { code?: number; msg?: string; data?: T };
  if (j.code !== 200 || !j.data) throw new Error(`kie ${path}: ${j.code ?? r.status} ${j.msg ?? ""}`.trim());
  return j.data;
}

// Starts a still: the scene from the prompt, with the reference for look and
// composition and the real products so they appear as they are.
export async function startImage(prompt: string, images: string[], aspect: "4:5" | "9:16" | "1:1") {
  const d = await call<{ taskId: string }>("POST", "/api/v1/jobs/createTask", {
    model: "nano-banana-2",
    input: { prompt, image_input: images.slice(0, 6), aspect_ratio: aspect, resolution: "2K", output_format: "png" },
  });
  return d.taskId;
}

export async function taskState(taskId: string): Promise<{ state: "pending" | "done" | "failed"; url?: string; error?: string }> {
  const d = await call<{ state: string; resultJson?: string; failMsg?: string }>("GET", `/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`);
  if (d.state === "success") {
    const url = (JSON.parse(d.resultJson ?? "{}") as { resultUrls?: string[] }).resultUrls?.[0];
    return url ? { state: "done", url } : { state: "failed", error: "no image returned" };
  }
  if (d.state === "fail") return { state: "failed", error: d.failMsg ?? "generation failed" };
  return { state: "pending" };
}
