// Schedchie, 10am's own workspace: the engine reads which accounts are connected
// and schedules approved pieces. SCHEDCHIE_TOKEN (server only) is a Schedchie MCP
// token, so this speaks MCP over HTTP: initialise a session, then call one tool.
const URL = "https://mcp.schedchie.com/mcp";

export const schedchieOn = () => Boolean(process.env.SCHEDCHIE_TOKEN?.trim());

type Rpc = { result?: { content?: { type: string; text?: string }[]; isError?: boolean }; error?: { message?: string } };

async function post(body: object, session: string | null) {
  const r = await fetch(URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SCHEDCHIE_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(session ? { "mcp-session-id": session } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
    cache: "no-store",
  });
  const text = await r.text();
  const line = text.split("\n").find((l) => l.startsWith("data: "));
  const json = (line ? JSON.parse(line.slice(6)) : text ? JSON.parse(text) : null) as Rpc | null;
  return { session: r.headers.get("mcp-session-id") ?? session, json, status: r.status };
}

export async function callTool<T = unknown>(name: string, args: object): Promise<T> {
  const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "10am-engine", version: "1" } } }, null);
  if (init.status === 401 || init.status === 403) throw new Error("Schedchie token was refused (it may have expired)");
  await post({ jsonrpc: "2.0", method: "notifications/initialized" }, init.session);
  const res = await post({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }, init.session);
  if (res.json?.error) throw new Error(res.json.error.message ?? "Schedchie error");
  const text = (res.json?.result?.content ?? []).map((c) => c.text ?? "").join("\n");
  if (res.json?.result?.isError) throw new Error(text.slice(0, 400) || "Schedchie refused the request");
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export type SchedAccount = {
  accountId: string;
  platform: string;
  username: string;
  avatarUrl: string | null;
  connected: boolean;
  healthy: boolean;
  reason: string | null;
  expiresAt: string | null;
  expiryKind: string | null;
};

export async function schedchieAccounts(): Promise<SchedAccount[] | null> {
  if (!schedchieOn()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const groups = await callTool<any[]>("list_accounts", {});
    return (Array.isArray(groups) ? groups : []).flatMap((g) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (g.accounts ?? []).map((a: any) => ({
        accountId: String(a.accountId),
        platform: String(a.platform),
        username: String(a.username ?? ""),
        avatarUrl: a.avatarUrl ?? null,
        connected: Boolean(a.connected),
        healthy: a.health?.status === "active" && !a.publishBlocked,
        reason: a.health?.reason ?? null,
        expiresAt: a.tokenExpiry?.expiresAt ?? null,
        expiryKind: a.tokenExpiry?.kind ?? null,
      }))
    );
  } catch (e) {
    console.error("schedchie accounts failed:", (e as Error).message);
    return null;
  }
}

// A Berlin wall-clock time ("2026-12-01T18:30") as a UTC ISO string.
export function berlinToUtc(local: string): string | null {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const asBerlin = new Date(new Date(guess).toLocaleString("en-US", { timeZone: "Europe/Berlin" }));
  const asUtc = new Date(new Date(guess).toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess - (asBerlin.getTime() - asUtc.getTime())).toISOString();
}
