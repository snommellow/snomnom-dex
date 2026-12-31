// The colours a Pokémon is made of, read from its own picture. Light enough to show on the dimmed shelf.
const known = new Map<string, Promise<string[]>>();

export function colorsFrom(pixels: ArrayLike<number>): string[] {
  // Weigh every colour by how vivid it is, in 18 hues; greys go together.
  const hues = Array.from({ length: 18 }, () => ({ weight: 0, h: 0, s: 0, l: 0 }));
  let grey = 0, vivid = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const [r, g, b] = [pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255];
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (d < 0.14 || l < 0.12) { if (l > 0.45) grey++; continue; }
    vivid++;
    const h = (60 * (max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
    const s = d / (1 - Math.abs(2 * l - 1)), hue = hues[Math.floor(h / 20) % 18];
    hue.weight += d; hue.h += h * d; hue.s += s * d; hue.l += l * d;
  }
  const total = hues.reduce((sum, h) => sum + h.weight, 0);
  const found = hues.filter((h) => h.weight > total * 0.08).sort((a, b) => b.weight - a.weight).slice(0, 3)
    .map((h) => `hsl(${Math.round(h.h / h.weight)} ${Math.round(Math.min(0.95, Math.max(0.55, (h.s / h.weight) * 1.15)) * 100)}% ${Math.round(Math.min(0.78, Math.max(0.6, h.l / h.weight + 0.08)) * 100)}%)`);
  if (grey > vivid) found.push("hsl(0 0% 96%)");
  return found;
}

export function pictureColors(url: string): Promise<string[]> {
  let colors = known.get(url);
  if (!colors) {
    colors = new Promise<string[]>((done) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const c = Object.assign(document.createElement("canvas"), { width: 56, height: 56 }).getContext("2d", { willReadFrequently: true })!;
        c.drawImage(img, 0, 0, 56, 56);
        try { done(colorsFrom(c.getImageData(0, 0, 56, 56).data)); } catch { done([]); }
      };
      img.onerror = () => { known.delete(url); done([]); };
      img.src = url;
    });
    known.set(url, colors);
  }
  return colors;
}
