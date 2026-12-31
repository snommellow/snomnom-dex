// A flat Poké Ball mark, drawn in the current text colour.
export default function PokeBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden fill="currentColor">
      <path d="M2 46a48 48 0 0 1 96 0H70a20 20 0 0 0-40 0z" />
      <path d="M2 54a48 48 0 0 0 96 0H70a20 20 0 0 1-40 0z" />
      <circle cx="50" cy="50" r="12" />
    </svg>
  );
}
