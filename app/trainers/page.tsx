import fs from "fs";
import path from "path";
import TrainersClient from "@/components/TrainersClient";
import { bookFont, gameFont } from "@/lib/bookFont";
import { toShelf } from "@/lib/trainerShelf";

const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", file), "utf-8"));

export default function TrainersPage() {
  return (
    <div className={`${bookFont.variable} ${gameFont.variable}`}>
      <TrainersClient trainers={toShelf(readJson("trainer-data.json"), readJson("trainer-facts.json"))} />
    </div>
  );
}
