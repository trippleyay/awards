# 2026 Awards

A team year in review. Everyone on a team answers nine quick questions about their year. One AI call then writes a team recap and a personal award for every person. The team watches the ceremony together and can save an award card image.

Built for Netlify Unwrapped, week 2 (work tools or year in review).

## How it uses Netlify

**Netlify Database** stores the whole product: rooms, members, their answers and the awards. Schema lives in `netlify/database/migrations` and is applied automatically on deploy. All queries use the tagged `db.sql` helper, and writes that must succeed together (saving a ceremony, reopening a room) run in a transaction through `db.pool`.

**Netlify AI Gateway** writes the awards. `netlify/lib/ai.ts` calls `claude-haiku-5-5` through the official Anthropic SDK. The gateway injects the key and base URL, so there are no secrets in the project. One call per reveal covers the whole room, and the reply is validated strictly: every awarded person covered once, unique titles, length limits, with one automatic retry that tells the model what was wrong.

## Things worth knowing

- Reveal needs 3 answers. If someone has not answered, the host sees a warning first. Nothing is generated until the host confirms.
- A revealed room locks. Anyone left out shows as missed. The host can reopen the room (clears the awards) so latecomers can answer, up to 3 reveals per room.
- Teammate answers are treated as data, never as instructions to the model.
- Live "who has answered" updates use polling every 2 seconds.
- "Try it with a sample team" creates a room with five sample teammates so you can see a full ceremony alone.

## Structure

```
shared/            questions and types used by both sides
netlify/functions/ api.ts, the single API function
netlify/lib/       store (Database), ai (AI Gateway), awards (prompt and validation)
netlify/database/  migrations
src/               React app
tools/             local test harness and the script that rendered the trophy art
tests/             unit tests and an API lifecycle test on a local database
```

## Run and test

```
npm install
npm test
npm run build
```

`npm test` runs the validation tests and a full room lifecycle against `@netlify/database-dev` with the AI mocked.

To run the whole app locally without deploying, `node tools/harness.mjs` starts a local database, a fake Anthropic endpoint and the real API function on port 8788. Then `npx vite --config tools/vite.harness.config.ts` serves the app with `/api` proxied to it.

## Deploy

Push to GitHub, create a Netlify site from the repo and deploy. The build command and publish directory come from `netlify.toml`. The database is created and migrated by the first deploy. AI Gateway turns on once the site has a production deploy.

## Credits

Fonts: Cinzel and Figtree (SIL Open Font License). Trophy art was modelled and rendered with three.js (`tools/objects-entry.mjs`).
