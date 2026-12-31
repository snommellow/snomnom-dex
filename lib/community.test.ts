import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { localDatabase } from "../community/database";
import { refusal } from "../community/filter";
import words from "../community/words.json";
import worker, { type Env } from "../community/worker";
import type { FamousData } from "./nicknames";

const SITE = "https://site.example", KEY = "the-owner";
function service(most = Infinity) {
  let n = 0;
  const env: Env = { DB: localDatabase(), WRITES: { limit: async () => ({ success: ++n <= most }) }, SITES: SITE, OWNER_KEY: KEY };
  const call = async (path: string, body?: unknown, headers: Record<string, string> = { Origin: SITE }) => {
    const res = await worker.fetch(new Request(`https://names.example${path}`, { method: body ? "POST" : "GET", headers, ...(body ? { body: JSON.stringify(body) } : {}) }), env);
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  const owner = { Authorization: `Bearer ${KEY}` };
  return { env, call, who: (i: number) => `somebody-number-${i}`, names: async (of: string) => (await call(`/names?of=${of}`)).body.map((x: { name: string; givers: number }) => [x.name, x.givers]),
    list: async (state = "waiting") => (await call(`/review/list?state=${state}`, undefined, owner)).body.names, decide: (ids: number[], state: string) => call("/review/decide", { ids, state }, owner) };
}

test("the words the games refuse are refused, also in disguise", () => {
  const long = words.filter((w) => /^[a-z]{5,}$/i.test(w));
  assert.ok(words.length > 350 && long.length > 100);
  for (const w of words.filter((x) => [...x].length <= 12 && /^\p{L}{2,}$/u.test(x))) assert.equal(refusal(w), "word");
  for (const w of long.filter((x) => x.length < 7)) assert.equal(refusal([...w].join(".")) ?? "", refusal([...w].join(".")) === "long" ? "long" : "word");
  assert.equal(refusal(long.find((w) => /e/i.test(w) && w.length < 12)!.replace(/e/i, "3")), "word");
});

test("good names are not", () => {
  const famous = Object.values(JSON.parse(readFileSync(join(import.meta.dirname, "nicknames.json"), "utf-8")) as FamousData).flat().map((f) => f.name).filter((n) => [...n].length <= 12);
  assert.deepEqual(famous.filter((n) => refusal(n)), []);
  for (const n of ["Sparky", "Mr. Fluff", "ピカ", "Zoë", "Ace 2", "Bolt!"]) assert.equal(refusal(n), null, n);
  assert.deepEqual(["", "  ", "Abcdefghijklm", "<b>hi</b>", "5551234567", "my.site.com"].map(refusal), ["empty", "empty", "long", "letters", "contact", "contact"]);
});

test("a shared name shows after the owner says so, and counts everyone once", async () => {
  const s = service();
  assert.equal((await s.call("/share", { pokemon: 25, name: " Sparky ", who: s.who(1) })).status, 200);
  await s.call("/share", { pokemon: 25, name: "sparky", who: s.who(1) });
  await s.call("/share", { pokemon: 25, name: "SPARKY", who: s.who(2) });
  assert.deepEqual(await s.names("25"), []);
  const [one] = await s.list();
  assert.deepEqual([one.name, one.givers], ["Sparky", 2]);
  assert.equal((await s.decide([one.id], "yes")).status, 200);
  assert.deepEqual(await s.names("172,25,26"), [["Sparky", 2]]);
  assert.deepEqual(await s.names("26"), []);
});

test("it can be taken back, only by who gave it", async () => {
  const s = service(), give = { pokemon: 25, name: "Sparky" };
  await s.call("/share", { ...give, who: s.who(1) });
  await s.call("/take-back", { ...give, who: s.who(2) });
  assert.equal((await s.list()).length, 1);
  await s.call("/take-back", { ...give, who: s.who(1) });
  assert.equal((await s.list()).length, 0);
});

test("three reports hide a name until the owner has looked again; one person can't do it alone", async () => {
  const s = service();
  await s.call("/share", { pokemon: 25, name: "Sparky", who: s.who(1) });
  const [{ id }] = await s.list();
  await s.decide([id], "yes");
  for (let i = 0; i < 5; i++) await s.call("/report", { id, who: s.who(1) });
  await s.call("/report", { id, who: s.who(2) });
  assert.equal((await s.names("25")).length, 1);
  await s.call("/report", { id, who: s.who(3) });
  assert.equal((await s.names("25")).length, 0);
  assert.equal((await s.list())[0].reports, 3);
  await s.decide([id], "yes");
  await s.call("/report", { id, who: s.who(4) });
  assert.equal((await s.names("25")).length, 1);
});

test("a name that was turned down stays down", async () => {
  const s = service(), give = { pokemon: 25, name: "Meanie", who: s.who(1) };
  await s.call("/share", give);
  await s.decide([(await s.list())[0].id], "no");
  await s.call("/take-back", give);
  await s.call("/share", { ...give, who: s.who(2) });
  assert.deepEqual([(await s.list()).length, (await s.list("no")).length, (await s.names("25")).length], [0, 1, 0]);
});

test("strangers can't get in, and nobody can flood it", async () => {
  const s = service(), give = { pokemon: 25, name: "Sparky", who: s.who(1) };
  assert.equal((await s.call("/share", give, { Origin: "https://other.example" })).status, 403);
  assert.equal((await s.call("/share", give, {})).status, 403);
  for (const headers of [{}, { Authorization: "Bearer nope" }, { Authorization: "Bearer " }]) assert.equal((await s.call("/review/list", undefined, headers as Record<string, string>)).status, 401);
  s.env.OWNER_KEY = "";
  assert.equal((await s.call("/review/list", undefined, { Authorization: "Bearer " })).status, 401);
  for (const bad of [{ ...give, who: "x" }, { ...give, pokemon: "25" }, { ...give, pokemon: -1 }, { ...give, name: 7 }, { ...give, name: "x".repeat(3000) }, []]) assert.equal((await s.call("/share", bad)).status, 400);
  assert.equal((await s.call("/share", { ...give, name: "'; DROP TABLE" })).status, 422);
  const busy = service(2);
  assert.deepEqual([(await busy.call("/share", give)).status, (await busy.call("/share", give)).status, (await busy.call("/share", give)).status], [200, 200, 429]);
});
