#!/usr/bin/env tsx
import { writeFileSync } from "fs";
import { join } from "path";

const BULBAPEDIA_API = "https://bulbapedia.bulbagarden.net/w/api.php";
// Wikimedia's API etiquette asks for a descriptive User-Agent; omitting one can also trigger a
// WAF block page (HTML, not JSON) under load, which is what broke the previous uncredited run.
const USER_AGENT = "snomnom-dex-roster-check/1.0 (https://github.com/snommellow/snomnom-dex)";

async function fetchJsonWithRetry(url: string, attempts = 5): Promise<{ query?: { categorymembers?: { title: string }[] }; continue?: { cmcontinue?: string } }> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
      const text = await res.text();
      return JSON.parse(text);
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw lastErr;
}

async function fetchCategoryMembers(category: string): Promise<string[]> {
  const titles: string[] = [];
  let cmcontinue: string | undefined;
  do {
    const url = new URL(BULBAPEDIA_API);
    url.searchParams.set("action", "query");
    url.searchParams.set("list", "categorymembers");
    url.searchParams.set("cmtitle", `Category:${category}`);
    url.searchParams.set("cmlimit", "500");
    url.searchParams.set("format", "json");
    if (cmcontinue) url.searchParams.set("cmcontinue", cmcontinue);
    const json = await fetchJsonWithRetry(url.toString());
    const members = json?.query?.categorymembers ?? [];
    for (const m of members) titles.push(m.title);
    cmcontinue = json?.continue?.cmcontinue;
  } while (cmcontinue);
  return titles;
}

async function main() {
  const results: Record<string, string[]> = {};
  for (const cat of [
    "Team Aqua",
    "Team Magma",
    "Team Snagem",
    "Team Star",
    "Rust Syndicate",
    "Team Captain",
    "Clan Leader",
    "Ultra Recon Squad",
    "Subway Boss",
    "Aether Foundation",
  ]) {
    console.log(`Fetching Category:${cat}...`);
    try {
      results[cat] = await fetchCategoryMembers(cat);
    } catch (e) {
      results[cat] = [`ERROR: ${e}`];
    }
  }
  writeFileSync(join(import.meta.dirname, "../lib/debug-team-members.json"), JSON.stringify(results, null, 2));
  console.log("done");
}

main();
