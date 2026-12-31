import fs from "fs";
import path from "path";
import Menu from "@/components/Menu";
import { gameFont } from "@/lib/bookFont";
import { formatName } from "@/lib/pokemonNames";
import { toShelf } from "@/lib/trainerShelf";

const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", file), "utf-8"));

export default function Home() {
  const names = (readJson("pokemon-data.json") as { id: number; name: string }[]).sort((a, b) => a.id - b.id).map((p) => formatName(p.name));
  return (
    <div className={gameFont.variable}>
      <Menu names={names} trainers={toShelf(readJson("trainer-data.json"), readJson("trainer-facts.json")).length} sets={readJson("tcg-sets.json").sets.length} />
    </div>
  );
}
