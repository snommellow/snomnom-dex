// The names service on this computer only: npm run names
import { createServer } from "node:http";
import { localDatabase } from "./database";
import worker, { type Env } from "./worker";

// Only for this computer: nobody else can reach it. The real one is a secret at Cloudflare.
const PORT = 4192, OWNER_KEY = process.env.OWNER_KEY ?? "let-me-in";
const tries = new Map<string, number[]>();
const env: Env = {
  DB: localDatabase(process.env.NAMES_FILE),
  WRITES: { async limit({ key }) { const now = Date.now(), recent = [...(tries.get(key) ?? []).filter((t) => now - t < 60_000), now]; tries.set(key, recent); return { success: recent.length <= 30 }; } },
  SITES: "http://127.0.0.1:4180,http://localhost:3000",
  OWNER_KEY,
};
createServer(async (req, res) => {
  const body: Buffer[] = [];
  for await (const part of req) body.push(part as Buffer);
  const answer = await worker.fetch(new Request(`http://127.0.0.1:${PORT}${req.url}`, { method: req.method, headers: req.headers as Record<string, string>, ...(body.length ? { body: Buffer.concat(body) } : {}) }), env);
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  res.end(Buffer.from(await answer.arrayBuffer()));
}).listen(PORT, "127.0.0.1", () => console.log(`Names: http://127.0.0.1:${PORT}/names?of=25\nYour page: http://127.0.0.1:${PORT}/review\nYour key: ${OWNER_KEY}`));
