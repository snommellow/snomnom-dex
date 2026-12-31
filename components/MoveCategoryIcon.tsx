import type { MoveCategory } from "@/lib/moves";

export const CATEGORY_LABEL: Record<MoveCategory, string> = { physical: "Physical", special: "Special", status: "Status" };

const BURST = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 3.4 : 7.6, a = (i * Math.PI) / 8;
  return `${(15 + r * Math.cos(a) * 1.25).toFixed(1)},${(10 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

// The games' symbols: a red impact, blue rings, and a grey swirl.
export default function MoveCategoryIcon({ category }: { category: MoveCategory }) {
  return (
    <svg viewBox="0 0 30 20" width={30} height={20} role="img" aria-label={CATEGORY_LABEL[category]}>
      <title>{CATEGORY_LABEL[category]}</title>
      <rect width="30" height="20" rx="5" fill={{ physical: "#c92112", special: "#3f5276", status: "#7d7a80" }[category]} />
      {category === "physical" && <polygon points={BURST} fill="#ffd62e" />}
      {category === "special" && (
        <g fill="none" stroke="#fff" strokeWidth="1.7">
          <ellipse cx="15" cy="10" rx="10.4" ry="7.4" /><ellipse cx="15" cy="10" rx="6" ry="4.2" /><ellipse cx="15" cy="10" rx="1.6" ry="1.1" fill="#fff" />
        </g>
      )}
      {category === "status" && (
        <>
          <circle cx="15" cy="10" r="7.2" fill="#fff" />
          <path d="M15 2.8a7.2 7.2 0 0 1 0 14.4 3.6 3.6 0 0 1 0-7.2 3.6 3.6 0 0 0 0-7.2z" fill="#7d7a80" />
        </>
      )}
    </svg>
  );
}
