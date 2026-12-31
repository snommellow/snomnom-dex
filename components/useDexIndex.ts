import { useEffect, useState } from "react";
import { loadDexIndex, loadStandins } from "@/lib/pokedexDetails";

// A list that loads when it is first needed, or "failed". Null while it loads.
function useList<T>(get: () => Promise<T[]>): [T[] | "failed" | null, () => void] {
  const [list, setList] = useState<T[] | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let gone = false;
    get().then((all) => { if (!gone) setList(all); }, () => { if (!gone) setList("failed"); });
    return () => { gone = true; };
  }, [get, attempt]);
  return [list, () => { setList(null); setAttempt((n) => n + 1); }];
}

// Every Pokémon in short.
export const useDexIndex = () => useList(loadDexIndex);
// Every trainer who can stand in for you.
export const useStandins = () => useList(loadStandins);
