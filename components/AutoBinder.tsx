"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { autoBinder, HITS, SHOWN, SORTS, type SortId } from "@/lib/autoBinder";
import { playBook } from "@/lib/bookSounds";
import { leave } from "./leave";
import { MARKS } from "./TcgParts";
import styles from "./Collect.module.css";

const QUICK: [string, readonly SortId[]][] = [["None", []], ["The rare ones", HITS], ["Every card", SHOWN]];
/** Which pulled cards go into the binder by themselves: any rarity by itself. */
export function AutoBinderChoice() {
  const now = useSyncExternalStore(autoBinder.subscribe, autoBinder.get, autoBinder.none), set = (picked: readonly SortId[]) => { playBook("tap"); autoBinder.set(picked); };
  return (
    <fieldset className={styles.auto}>
      <legend>Cards I pull that go into my binder</legend>
      <div className={styles.quick}>{QUICK.map(([text, all]) => <button key={text} type="button" aria-pressed={all.length === now.length && all.every((s) => now.includes(s))} onClick={() => set(all)}>{text}</button>)}</div>
      {SHOWN.map((id) => {
        const sort = SORTS.find((s) => s.id === id)!, mark = "mark" in sort ? sort.mark : undefined, Mark = mark && MARKS[mark[0]];
        return (
          <label key={id}>
            <input type="checkbox" checked={now.includes(id)} onChange={(e) => set(e.target.checked ? [...now, id] : now.filter((s) => s !== id))} />
            <span>{sort.text}{Mark && <i data-ink={mark[2]} aria-hidden>{Array.from({ length: mark[1] }, (_, k) => <Mark key={k} size={17} strokeWidth={2} />)}</i>}</span>
          </label>
        );
      })}
      <p>{now.length ? "The rest goes on the pile, and waits in the pull box." : "All the cards you pull stay in the pull box until you move them."}</p>
    </fieldset>
  );
}

export default function AutoBinder({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), away = () => leave(ref.current, onClose);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`${styles.edit} ${styles.options}`} aria-label="Binder settings" onCancel={(e) => { e.preventDefault(); away(); }} onClick={(e) => { if (e.target === e.currentTarget) away(); }}>
      <div><header><h2>Settings</h2><button onClick={away} aria-label="Close"><X size={22} aria-hidden /></button></header><AutoBinderChoice /></div>
    </dialog>
  );
}
