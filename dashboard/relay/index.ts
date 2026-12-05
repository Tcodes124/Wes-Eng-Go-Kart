// Git wall relay (Supabase Edge Function "git-wall").
//  POST /webhook      GitHub repo webhook in -> Realtime broadcast "github" on topic "git-wall".
//  GET  /health       what the wall needs to connect: realtime URL, publishable key, topic, proxy on/off.
//  GET  /gh/repos/... read-only GitHub REST proxy for this one repo (only when the GITHUB_TOKEN secret is set).
//  GET  /board        the repo's Projects board through one fixed GraphQL query (GITHUB_TOKEN needed).
// Secrets (Edge Functions > Secrets): GITHUB_TOKEN (optional, read-only), GITHUB_WEBHOOK_SECRET (optional).
// Deploy with verify_jwt = false: GitHub and the wall don't send Supabase JWTs.

const REPO = (Deno.env.get("WALL_REPO") ?? "Tcodes124/Wes-Eng-Go-Kart").toLowerCase();
const TOPIC = "git-wall";
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const RELEVANT = new Set(["push", "create", "delete", "pull_request", "pull_request_review", "check_run", "check_suite", "status", "issues", "repository_ruleset", "branch_protection_rule"]);
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, if-none-match",
  "Access-Control-Expose-Headers": "etag, x-ratelimit-limit, x-ratelimit-remaining, x-ratelimit-reset",
  "Access-Control-Max-Age": "86400",
};

function key(kind: "SECRET" | "PUBLISHABLE"): string {
  try {
    const k = JSON.parse(Deno.env.get(`SUPABASE_${kind}_KEYS`) ?? "{}");
    if (k.default) return k.default;
  } catch { /* fall through to legacy keys */ }
  return Deno.env.get(kind === "SECRET" ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_ANON_KEY") ?? "";
}

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });

async function signatureOk(body: string, header: string | null, secret: string): Promise<boolean> {
  if (!header?.startsWith("sha256=")) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body)));
  const want = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  const got = header.slice(7);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

async function webhook(req: Request): Promise<Response> {
  const body = await req.text();
  const secret = Deno.env.get("GITHUB_WEBHOOK_SECRET");
  if (secret && !(await signatureOk(body, req.headers.get("x-hub-signature-256"), secret))) return json({ error: "bad signature" }, 401);
  const event = req.headers.get("x-github-event") ?? "";
  if (event === "ping") return json({ ok: true, pong: true });
  let p: { action?: string; repository?: { full_name?: string } };
  try { p = JSON.parse(body); } catch { return json({ error: "not json" }, 400); }
  if ((p.repository?.full_name ?? "").toLowerCase() !== REPO) return json({ ok: true, ignored: "other repo" }, 202);
  if (!RELEVANT.has(event)) return json({ ok: true, ignored: event }, 202);
  // The wall only uses this as a "something changed" signal and re-reads GitHub itself,
  // so nothing from the payload is shown on screen.
  const r = await fetch(`${SB_URL}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { apikey: key("SECRET"), "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ topic: TOPIC, event: "github", payload: { e: event, a: p.action ?? "", at: Date.now() } }] }),
  });
  return json({ ok: r.ok, broadcast: r.status }, r.ok ? 202 : 502);
}

type Cached = { at: number; etag: string; status: number; body: string; rl: Record<string, string> };
const cache = new Map<string, Cached>();

async function github(path: string, init: RequestInit = {}): Promise<Response> {
  const token = Deno.env.get("GITHUB_TOKEN") ?? "";
  return fetch(`https://api.github.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "wes-eng-git-wall", ...(init.headers ?? {}) },
  });
}

function rateHeaders(h: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ["x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset"]) { const v = h.get(k); if (v) out[k] = v; }
  return out;
}

async function proxy(req: Request, path: string): Promise<Response> {
  if (!Deno.env.get("GITHUB_TOKEN")) return json({ error: "relay has no GITHUB_TOKEN" }, 503);
  const m = path.match(/^\/repos\/([\w.-]+)\/([\w.-]+)(\/[^?]*)?(\?.*)?$/);
  if (!m || `${m[1]}/${m[2]}`.toLowerCase() !== REPO || /(^|\/)\.\.(\/|$)/.test(path)) return json({ error: "only this repo" }, 403);
  let c = cache.get(path);
  if (!c || Date.now() - c.at > 3000) {
    const r = await github(path, { headers: c?.etag ? { "If-None-Match": c.etag } : {} });
    if (r.status === 304 && c) c = { ...c, at: Date.now(), rl: rateHeaders(r.headers) };
    else c = { at: Date.now(), etag: r.headers.get("etag") ?? "", status: r.status, body: await r.text(), rl: rateHeaders(r.headers) };
    if (c.status === 200) cache.set(path, c);
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
  }
  const extra: Record<string, string> = { ...c.rl };
  if (c.etag) extra.etag = c.etag;
  if (c.etag && req.headers.get("if-none-match") === c.etag) return new Response(null, { status: 304, headers: { ...CORS, ...extra } });
  return new Response(c.body, { status: c.status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });
}

const BOARD_Q = `query($o:String!,$n:String!){repository(owner:$o,name:$n){projectsV2(first:5){nodes{title url closed items(first:100){nodes{fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}} content{__typename ... on Issue{title number url state assignees(first:1){nodes{login avatarUrl}}} ... on PullRequest{title number url state} ... on DraftIssue{title}}}}}}}}`;
let boardCache: { at: number; body: string } | null = null;

async function board(): Promise<Response> {
  if (!Deno.env.get("GITHUB_TOKEN")) return json({ error: "relay has no GITHUB_TOKEN" }, 503);
  if (!boardCache || Date.now() - boardCache.at > 15000) {
    const [o, n] = REPO.split("/");
    const r = await github("/graphql", { method: "POST", body: JSON.stringify({ query: BOARD_Q, variables: { o, n } }), headers: { "Content-Type": "application/json" } });
    boardCache = { at: Date.now(), body: await r.text() };
  }
  return new Response(boardCache.body, { headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?\/git-wall(?=\/|$)/, "") || "/";
  try {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (req.method === "POST" && (path === "/webhook" || path === "/")) return await webhook(req);
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      return json({ ok: true, repo: REPO, topic: TOPIC, event: "github", realtime: { url: SB_URL, key: key("PUBLISHABLE") }, proxy: !!Deno.env.get("GITHUB_TOKEN"), signed: !!Deno.env.get("GITHUB_WEBHOOK_SECRET") });
    }
    if (req.method === "GET" && path.startsWith("/gh/")) return await proxy(req, path.slice(3) + url.search);
    if (req.method === "GET" && path === "/board") return await board();
    return json({ error: "not found" }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: "relay error" }, 500);
  }
});
