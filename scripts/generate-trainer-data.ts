#!/usr/bin/env tsx
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { fetchTrainerEntries, type TrainerEntry } from "../lib/trainerapi";

const OUT_PATH = join(import.meta.dirname, "../lib/trainer-data.json");

async function main() {
  console.log("Fetching trainer Supporter cards...");
  const trainers = await fetchTrainerEntries();
  console.log(`Found ${trainers.length} trainers.`);

  // A blocked or flaky image source looks the same as "no art exists", so never let it blank out known art.
  const previous: TrainerEntry[] = existsSync(OUT_PATH) ? JSON.parse(readFileSync(OUT_PATH, "utf-8")) : [];
  const previousBySlug = new Map(previous.map((t) => [t.slug, t]));
  let kept = 0;
  for (const t of trainers) {
    const old = previousBySlug.get(t.slug);
    if (t.imageUrl || !old?.imageUrl) continue;
    t.imageUrl = old.imageUrl;
    t.isFullArt = old.isFullArt;
    kept++;
  }
  if (kept) console.warn(`Kept ${kept} existing images whose lookup returned nothing this run.`);

  writeFileSync(OUT_PATH, JSON.stringify(trainers, null, 2));
  console.log("done");
}

main();
