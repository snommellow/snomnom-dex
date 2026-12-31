// Lookups that gave up during this run. A failed lookup otherwise looks exactly like "nothing
// exists", so the refresh scripts read this to decide when a new pick can't be trusted.
// Keys: "tcg:<query>", "pocket:<name>", "pocketdb:all", "promo:<name>", "species:<id>", "chain:<url>", "form:<slug>".
export const lookupFailures = new Set<string>();

export function recordLookupFailure(key: string): void {
  lookupFailures.add(key);
}
