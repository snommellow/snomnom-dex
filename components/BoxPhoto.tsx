import type { CSSProperties } from "react";
import type { BoxFace } from "@/lib/bundles";
import { PackPhoto } from "./TcgParts";
import styles from "./BoxPhoto.module.css";

/** A box as it is sold, cut out of its photo, in the shape it has. */
export default function BoxPhoto({ box, eager }: { box: Pick<BoxFace, "picture" | "look">; eager?: boolean }) {
  return <span className={styles.box} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties}><PackPhoto src={box.picture} look={box.look} eager={eager} /></span>;
}
