import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { GameFactsData } from "@/lib/gameFacts";
import type { MoveClips } from "@/lib/moveClips";
import { gamesOf, learnBook, learnersOf } from "@/lib/moveDex";
import type { MoveTexts } from "@/lib/moves";
import type { PokemonSummary } from "@/lib/pokeapi";

// Written out as static files (move-details/thunderbolt.json) by `next build`.
export const dynamic = "force-static";
export const dynamicParams = false;

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
let all: { facts: GameFactsData; texts: Record<string, MoveTexts>; clips: MoveClips; learn: ReturnType<typeof learnBook> } | undefined;
const book = () => { if (!all) { const facts = read("game-facts.json") as GameFactsData; all = { facts, texts: read("move-texts.json"), clips: read("move-clips.json"), learn: learnBook(facts, learnersOf(read("pokemon-data.json") as PokemonSummary[])) }; } return all; };

export const generateStaticParams = () => Object.keys(book().facts.moves).map((move) => ({ file: `${move}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const move = (await params).file.replace(/\.json$/, ""), { facts, texts, clips, learn } = book();
  return Response.json(gamesOf(move, facts, texts[move], clips[move], learn.get(move)));
}
