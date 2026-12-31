// Looks at the photos that show all packs of a set. Each is looked at once: a picture never changes.
import sharp from "sharp";
import { lookAtAll, type PackFamily, type Photo } from "../lib/packFamily";
import type { PackLook } from "../lib/packLook";
import { productPicture, type TcgPrices } from "../lib/tcgPrices";

async function photo(url: string): Promise<Photo | undefined> {
  const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!res?.ok) return void console.log(`No look at ${url}`);
  const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}
export async function familiesOf(sets: TcgPrices["sets"], looks: Record<string, PackLook>, known: Record<string, PackFamily>) {
  const out: Record<string, PackFamily> = {}, all = [...new Map(Object.values(sets).flatMap((s) => (s.family && s.pack ? [[productPicture(s.family, true), productPicture(s.pack[0])] as const] : [])))];
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < all.length) {
      const [url, own] = all[next++];
      if (known[url]) { out[url] = known[url]; continue; }
      if (!looks[own]) continue;
      const [group, main] = await Promise.all([photo(url), photo(own)]), found = group && main && lookAtAll(group, main, looks[own].box);
      if (found) out[url] = found; else console.log(`No packs found in ${url}`);
    }
  }));
  return out;
}
