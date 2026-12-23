#!/usr/bin/env tsx
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { shouldKeepOldTrainerArt } from "../lib/preserve";
import { fetchTrainerEntries, isRejectedTrainerCard, type TrainerEntry } from "../lib/trainerapi";

const OUT_PATH = join(import.meta.dirname, "../lib/trainer-data.json");

async function main() {
  console.log("Fetching trainer Supporter cards...");
  const { entries: trainers, incomplete } = await fetchTrainerEntries();
  console.log(`Found ${trainers.length} trainers.`);

  // A blocked or flaky image source looks the same as "no art exists", so never let it blank out or downgrade known art.
  const previous: TrainerEntry[] = existsSync(OUT_PATH) ? JSON.parse(readFileSync(OUT_PATH, "utf-8")) : [];
  const previousBySlug = new Map(previous.map((t) => [t.slug, t]));
  const kept: string[] = [];
  for (const t of trainers) {
    const old = previousBySlug.get(t.slug);
    if (!old || !shouldKeepOldTrainerArt(t, old, { lookupsFailed: incomplete.has(t.slug), isRejected: isRejectedTrainerCard })) continue;
    t.imageUrl = old.imageUrl;
    t.isFullArt = old.isFullArt;
    t.imageCredit = old.imageCredit;
    kept.push(t.name);
  }
  if (incomplete.size) console.warn(`${incomplete.size} trainers had a failed art lookup this run.`);
  if (kept.length) console.warn(`Kept ${kept.length} existing images: ${kept.join(", ")}`);

  writeFileSync(OUT_PATH, JSON.stringify(trainers, null, 2));
  console.log("done");
}

main().catch((e) => { console.error(e); process.exit(1); });
