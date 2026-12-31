// The names service: keeps the nicknames players share, shows the approved ones and lets the owner look at the rest.
// Runs as a Cloudflare Worker with a D1 database (README.md), or on this computer with local.ts.
import { refusal, sameName, tidy } from "./filter";
import { REVIEW_PAGE } from "./review";

interface Result<T> { results: T[] }
interface Statement { bind(...values: unknown[]): Statement; all<T>(): Promise<Result<T>>; first<T>(): Promise<T | null> }
export interface Env {
  DB: { prepare(sql: string): Statement; batch<T>(statements: Statement[]): Promise<Result<T>[]> };
  // Tries for each address: a few names a minute.
  WRITES: { limit(options: { key: string }): Promise<{ success: boolean }> };
  // The sites it answers to, with commas between them.
  SITES: string;
  // The owner's key, a secret.
  OWNER_KEY: string;
}

const MOST = 40, HIDES_AT = 3, QUEUE = 5000;
const text = new TextEncoder();
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", text.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url), origin = request.headers.get("Origin") ?? "";
    const allowed = env.SITES.split(",").map((s) => s.trim()).includes(origin);
    const headers: Record<string, string> = { "Vary": "Origin", "X-Content-Type-Options": "nosniff", ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}) };
    const say = (body: unknown, status = 200, more: Record<string, string> = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers, ...more } });
    const tooMany = async (what: string) => !(await env.WRITES.limit({ key: `${what} ${request.headers.get("CF-Connecting-IP") ?? "here"}` })).success;
    try {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });

      if (url.pathname === "/names" && request.method === "GET") {
        const ids = [...new Set((url.searchParams.get("of") ?? "").split(",").map(Number))].filter(isPokemon).slice(0, 12);
        if (!ids.length) return say({ why: "nobody" }, 400);
        const { results } = await env.DB.prepare(`SELECT id, pokemon, name, givers FROM names WHERE state = 'yes' AND pokemon IN (${ids.map(() => "?").join()}) ORDER BY givers DESC, id LIMIT ${MOST}`).bind(...ids).all();
        return say(results);
      }

      if (["/share", "/take-back", "/report"].includes(url.pathname) && request.method === "POST") {
        if (!allowed) return say({ why: "site" }, 403);
        if (await tooMany("write")) return say({ why: "slow" }, 429);
        const body = await read(request);
        if (!body || typeof body.who !== "string" || !/^[\w-]{16,64}$/.test(body.who)) return say({ why: "form" }, 400);
        const who = await hash(body.who);

        if (url.pathname === "/report") {
          if (!Number.isInteger(body.id)) return say({ why: "form" }, 400);
          await env.DB.batch([
            env.DB.prepare("INSERT OR IGNORE INTO hands (name_id, who, did) SELECT id, ?, 'reported' FROM names WHERE id = ? AND state = 'yes'").bind(who, body.id),
            env.DB.prepare("UPDATE names SET reports = (SELECT COUNT(*) FROM hands WHERE name_id = names.id AND did = 'reported') WHERE id = ?").bind(body.id),
            env.DB.prepare(`UPDATE names SET state = 'waiting' WHERE id = ? AND state = 'yes' AND reports >= ${HIDES_AT}`).bind(body.id),
          ]);
          return say({ ok: true });
        }

        if (!isPokemon(body.pokemon) || typeof body.name !== "string") return say({ why: "form" }, 400);
        const name = tidy(body.name), same = sameName(name), here = [body.pokemon, same];
        const count = env.DB.prepare("UPDATE names SET givers = (SELECT COUNT(*) FROM hands WHERE name_id = names.id AND did = 'gave') WHERE pokemon = ? AND same = ?").bind(...here);
        if (url.pathname === "/take-back") {
          await env.DB.batch([
            env.DB.prepare("DELETE FROM hands WHERE did = 'gave' AND who = ? AND name_id = (SELECT id FROM names WHERE pokemon = ? AND same = ?)").bind(who, ...here),
            count,
            // One that was turned down is remembered, so that it doesn't come back.
            env.DB.prepare("DELETE FROM hands WHERE name_id IN (SELECT id FROM names WHERE pokemon = ? AND same = ? AND givers = 0 AND state <> 'no')").bind(...here),
            env.DB.prepare("DELETE FROM names WHERE pokemon = ? AND same = ? AND givers = 0 AND state <> 'no'").bind(...here),
          ]);
          return say({ ok: true });
        }
        const why = refusal(name);
        if (why) return say({ why }, 422);
        const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM names WHERE state = 'waiting'").first<{ n: number }>();
        if ((waiting?.n ?? 0) >= QUEUE) return say({ why: "full" }, 503);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO names (pokemon, name, same) VALUES (?, ?, ?) ON CONFLICT (pokemon, same) DO NOTHING").bind(body.pokemon, name, same),
          env.DB.prepare("INSERT OR IGNORE INTO hands (name_id, who, did) SELECT id, ?, 'gave' FROM names WHERE pokemon = ? AND same = ?").bind(who, ...here),
          count,
        ]);
        return say({ ok: true });
      }

      if (url.pathname === "/review" && request.method === "GET") {
        return new Response(REVIEW_PAGE, { headers: {
          "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https://raw.githubusercontent.com; connect-src 'self'; form-action 'none'; base-uri 'none'",
        } });
      }
      if (url.pathname.startsWith("/review/")) {
        if (await tooMany("review")) return say({ why: "slow" }, 429);
        // Compared scrambled, so that the time it takes gives nothing away. Without a key set, nobody gets in.
        const given = /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
        if (!env.OWNER_KEY || !given || await hash(given) !== await hash(env.OWNER_KEY)) return say({ why: "key" }, 401);
        if (url.pathname === "/review/list" && request.method === "GET") {
          const state = ["waiting", "yes", "no"].find((s) => s === url.searchParams.get("state")) ?? "waiting";
          const [names, counts] = await env.DB.batch<Record<string, unknown>>([
            env.DB.prepare("SELECT id, pokemon, name, givers, reports, made FROM names WHERE state = ? ORDER BY reports DESC, givers DESC, id LIMIT 100").bind(state),
            env.DB.prepare("SELECT state, COUNT(*) AS n FROM names GROUP BY state"),
          ]);
          return say({ names: names.results, counts: Object.fromEntries(counts.results.map((c) => [c.state, c.n])) });
        }
        if (url.pathname === "/review/decide" && request.method === "POST") {
          const body = await read(request), ids = Array.isArray(body?.ids) ? body.ids.filter(Number.isInteger).slice(0, 50) : [];
          if (!ids.length || (body!.state !== "yes" && body!.state !== "no")) return say({ why: "form" }, 400);
          const some = ids.map(() => "?").join();
          await env.DB.batch([
            env.DB.prepare(`DELETE FROM hands WHERE did = 'reported' AND name_id IN (${some})`).bind(...ids),
            env.DB.prepare(`UPDATE names SET state = ?, reports = 0 WHERE id IN (${some})`).bind(body!.state, ...ids),
          ]);
          return say({ ok: true });
        }
      }
      return say({ why: "nothing here" }, 404);
    } catch (e) {
      console.error(e);
      return say({ why: "broken" }, 500);
    }
  },
};
export default worker;

const isPokemon = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 3000;

/** A small form, or null. */
async function read(request: Request): Promise<Record<string, unknown> | null> {
  const said = await request.text();
  if (said.length > 2000) return null;
  try { const body: unknown = JSON.parse(said); return body && typeof body === "object" ? body as Record<string, unknown> : null; } catch { return null; }
}
