# Shared nicknames

A small service that keeps the nicknames players share. Without it the site works as before: no sharing, only your own names.

- A name is shared only when a player ticks the box. Only the name, the Pokémon and a random number (kept scrambled) are stored.
- `filter.ts` refuses the words the Generation V games refuse, phone numbers and web addresses.
- Nothing shows until the owner approves it at `/review`. Three reports hide a name until the owner has looked again.

## On this computer

1. `npm run names`: prints the address of the owner's page and its key.
2. `NEXT_PUBLIC_NAMES_URL=http://127.0.0.1:4192 npx next dev -p 4180 -H 127.0.0.1`

## Online

It is made for a free Cloudflare account. In this folder:

1. `npx wrangler login`
2. `npx wrangler d1 create snomnom-names`, and put the id it prints in `wrangler.jsonc`
3. `npx wrangler d1 execute snomnom-names --remote --file schema.sql`
4. `npx wrangler deploy`: prints the service's address
5. `npx wrangler secret put OWNER_KEY`: a long password of your own. Until it is set nobody can open the owner's page.
6. Build the site with `NEXT_PUBLIC_NAMES_URL` set to that address (in the deploy workflow).
