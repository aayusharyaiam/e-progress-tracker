# E-Progress Tracker

A study library for YouTube playlists and standalone lectures, with account-based bookmarks and a course completion dashboard.

## Local setup

Use Node.js 22 or newer. Run `npm install`, copy `.env.example` to `.env.local`, then run `npm run dev`. Next.js serves the app at http://localhost:3000.

- Copy the Firebase web API key, auth domain, project ID and app ID from the Firebase Console into the corresponding public variables.
- Set `GOOGLE_APPLICATION_CREDENTIALS` to the absolute path of a Firebase Admin service account JSON stored outside this checkout.
- Use a development Neon branch and put its pooled connection string in `DATABASE_URL`.
- Set `YOUTUBE_API_KEY` to a server-side key restricted to YouTube Data API v3. Keep credentials out of Git.

## Progress

| Stage | Status |
| --- | --- |
| Foundation | Complete. Next.js, TypeScript, Tailwind, local setup and checks. |
| Accounts and database | Pending. Google and email providers are enabled in Firebase. Facebook, phone and the Neon development connection are pending. |
| YouTube library | Pending. Use a replacement YouTube Data API key for the live check. |
| Player and bookmarks | Pending. Plan uses the official YouTube player with its standard ad behavior. |
| Course dashboard | Pending. Completion chart and remaining lessons. Derived duration estimates depend on YouTube approval. |
| UI polish and final tests | Pending. |

Stage 1 passed lint, TypeScript and a production build using matching dependencies already available in the workspace. A clean npm install could not be verified because the registry was unreachable. The Next.js configuration uses the TypeScript compiler API because the CLI configuration output could not be parsed in this environment.
