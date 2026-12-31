import PokedexGrid from "@/components/PokedexGrid";
import { bookFont, gameFont } from "@/lib/bookFont";

export default function PokedexPage() {
  return (
    // No Suspense: the page is prerendered, and a boundary would hide the finished cards until scripts run.
    <div className={`${bookFont.variable} ${gameFont.variable}`}>
      <PokedexGrid />
    </div>
  );
}
