# E-Progress Tracker

<p>
  <a href="https://ko-fi.com/M7W22C5JNI"><img src="https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white" alt="Support me on Ko-fi" height="36"></a>
  <a href="https://buymeacoffee.com/aayusharyaiam"><img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee" height="36"></a>
  <a href="https://github.com/sponsors/aayusharyaiam"><img src="https://img.shields.io/badge/Sponsor-24292F?style=for-the-badge&logo=githubsponsors&logoColor=EA4AAA" alt="Sponsor on GitHub" height="36"></a>
</p>

A study library for YouTube playlists and standalone lectures, with account-based bookmarks and a course completion dashboard.

## Local setup

Use Node.js 22.18 or newer. Run `npm install`. If `.env.local` does not exist, create it from `.env.example` and fill it in. Apply the migrations with `npm run db:migrate`, then run `npm run dev`. Next.js serves the app at http://localhost:3000.

- Copy the Firebase web API key, auth domain, project ID and app ID from the Firebase Console into the corresponding public variables.
- Set `GOOGLE_APPLICATION_CREDENTIALS` to the absolute path of a Firebase Admin service account JSON stored outside this checkout.
- Use a development Neon branch and put its pooled connection string in `DATABASE_URL`.
- Set `YOUTUBE_API_KEY` to a server-side key restricted to YouTube Data API v3. Keep credentials out of Git.

## Progress

| Stage | Status |
| --- | --- |
| Foundation | Complete. Next.js, TypeScript, Tailwind, local setup and checks. |
| Accounts and database | Implemented. The production build, Firebase browser sign-in and Neon profile schema passed verification. Profile reload and the optional storage round trip remain open. |
| YouTube library | Implemented. Authenticated imports support single videos and multi-page playlists. Parser and import fixtures passed. All four migrations applied successfully to Neon. The browser import still needs a live check. |
| Player and bookmarks | Implemented. Official YouTube playback, account-based bookmarks, and manual or automatic lesson completion. Resume and progress fixtures passed. Live browser verification is pending. |
| Course dashboard | Implemented. Completed-versus-remaining pie chart and a thumbnail lesson list. Total, average, and speed-adjusted estimates are gated on YouTube approval. |
| UI polish and final tests | Implemented. Responsive sign-in and study workspace, reduced-motion-aware GSAP transitions and smooth navigation. |

Stage 1 passed lint, TypeScript and a production build. Stage 2 also passed a production build after the dependencies were installed from the host terminal, and the built server started on port 3000.

## Accounts

The profile API verifies Firebase ID tokens and uses the verified UID for all database access. Sign-in is available through Google and email/password. Both providers are enabled in Firebase. After starting the app, sign in, complete display-name onboarding if prompted, and refresh to verify that Neon returns the saved profile. The sign-in page allows cross-origin OAuth popups and serves a favicon. The original console log did not identify the failed request URL.

## Neon provisioning and verification

This checkout is linked to Neon project `morning-smoke-67588503` on branch `production`. The initial deploy configured Postgres. The live Postgres probe passed `SELECT 1`, applied `db/001_accounts.sql`, and confirmed that the profile schema is accessible. The initial storage probe returned `NoSuchBucket`. The project policy now declares a private `assets` bucket, pending deployment.

From a network-enabled terminal with an authenticated Neon CLI, review and apply that policy with:

```sh
npx --yes neon@latest config plan --branch production
npx --yes neon@latest deploy --branch production --no-env-pull
npm run test:neon
```

The deploy flag preserves the local credentials. The storage check uploads a temporary file to `assets`, verifies its bytes through a signed URL, and deletes it. For a fresh database, use `npm run test:neon -- --migrate` to apply the profile migration via `DATABASE_URL_UNPOOLED`. App queries and the schema probe use the pooled `DATABASE_URL`.

## Course library

Run `npm run db:migrate` against the intended Neon branch before opening the library. The app accepts YouTube video and playlist URLs, preserves playlist order and repeat entries, and adds a given source once per account. YouTube metadata is fetched with the server-side `YOUTUBE_API_KEY` and cached briefly in memory. Neon stores the saved source and learner progress.

## Playback and bookmarks

The player uses the official YouTube embed, with its standard ads and controls. While a supported lesson plays, the app saves its position every five seconds and on pause. It also attempts a final save when switching lessons or hiding the page. Progress belongs to the authenticated account. Completion can be changed manually, and the end of a trackable video marks it complete. Live, unavailable, and Made for Kids videos have no automatic tracking.

## Course dashboard

Completion reflects the learner’s own records. Once YouTube approves the derived duration metrics for this API project, set `YOUTUBE_DERIVED_METRICS_APPROVED=true` before rebuilding to show total runtime, average lesson duration, and full and remaining time at 1×, 1.25×, 1.5×, 1.75×, and 2×. Estimates exclude lessons with unknown durations.

## Final verification

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. The automated fixtures cover video links, multi-page playlists, duplicate entries, unavailable and restricted lessons, bookmark validation, resume selection, and dashboard calculations.

For a live browser check, apply all migrations to the intended Neon branch using `npm run db:migrate` and start the new build with `npm run start`. Sign in, add a public playlist and a standalone lecture, play part of a lesson, and verify the bookmark resumes after clearing browser data and signing in again. Mark a lesson complete and check that it leaves the remaining list. With another account, verify that the first account’s courses and progress are absent.

The feature build passed lint, TypeScript, six fixture tests, and the production build. All six built API handlers rejected unauthenticated requests with HTTP 401. The four Neon migrations and production server startup passed in the host terminal. The browser import, playback, and resume flow still needs a live run.

## Workspace navigation

Visitors see the landing page, a sample workspace preview, and Google and email sign-in. Signed-in users can navigate between All Courses, Add Course, and How It Works using the desktop sidebar or the mobile menu. Add Course lists the three most recently imported items. Course and lesson pages have their own URLs.

## Playlist and lesson screens

A course overview shows a completed-versus-remaining pie chart and a thumbnail list of each lesson. Approved total and average duration and speed estimates appear below Course progress when enabled. Course pages link back to All Courses, and lesson pages link back to their course. Lesson pages show the YouTube creator, public likes and views, a YouTube link, previous and next lesson navigation, and the completion toggle. YouTube makes the dislike count available only to the video owner, so the app displays it as private.

The redesign uses the existing schema and credentials. The landing page and signed-in guide share an illustrative workspace preview. Browser capture was unavailable in the execution sandbox.

Redesign verification passed lint, TypeScript, seven automated cases, and the production build. Built HTML and route manifests were checked for the landing page, workspace pages, and lesson deep links. All six private API handlers returned HTTP 401 for unauthenticated requests.

## About and navigation

The public About the Developer page is available at `/about`. The public header and footer link to it, and signed-in users can open it from the workspace sidebar or footer. On narrow screens, both hamburger buttons open full-screen menus and keep the page behind them inert. On larger screens, the top bar can hide or restore the entire sidebar. The preference is saved on the device. Choosing a destination closes the menu. Escape closes it and returns focus to the toggle.

The About route, mobile toggle markup, and public footers were verified in the production HTML. Lint, TypeScript, seven automated cases, and the production build passed.

## Visual palette and typography

| Color | Hex | Use |
| --- | --- | --- |
| Midnight | `#0B1426` | Public page background |
| Ink | `#172B43` | Body text and headings |
| Blue mist | `#F1F5FA` | Workspace background |
| Porcelain | `#FFFFFF` | Cards and forms |
| Cobalt | `#2456A6` | Primary controls and chart fills |
| Apricot | `#FFBC96` | Scroll indicator accent |
| Mint | `#A9EDD6` | Brand and public primary action |

Outfit is the display font for headings and the wordmark. DM Sans is the interface and body font. Both are served locally, with their open font licenses in `app/fonts`. Shared colors are defined in `app/theme.css`.

The top-edge progress bar measures page scrolling across the public site and workspace. It updates when the viewport or content height changes and hides on non-scrollable pages.

## Developer profile and contact

The About page links to [Aayush's work portfolio](https://work.aayusharya.tech/) and uses the name, role, and location from the local portfolio source. The public Message Me form validates submissions on the server, limits repeat submissions, and forwards the message to the same inbox used by the portfolio through FormSubmit. The form retains the draft on failure and provides a direct email link.

Contact tests use a mocked FormSubmit response. For a newly hosted form, confirm the activation email if [FormSubmit](https://formsubmit.co/help) sends one, then verify the first message in the inbox.

[CourseIt's creator announcement](https://www.reddit.com/r/buildinpublic/comments/1xmkmjp/i_built_courseit_paste_a_youtube_playlist_get_a/) served as a reference for the link-to-course flow. The hosted CourseIt interface was unavailable during this review.

The palette, navigation, playlist, and contact updates passed lint, TypeScript, 12 automated cases, and a production build. Built HTML and CSS were checked for the portfolio, contact form, mobile and desktop menu states, and global scroll indicator.


## Workspace refinements

Course and lesson pages have explicit Back links, including loading and unavailable states. The desktop sidebar can be hidden completely and restored from the top bar. Full-screen mobile navigation has its own toggle. The library supports title search and retry controls, and page and lesson-list scrollbars use the theme colors.

The sample lesson uses [color-study-preview.webp](app/assets/color-study-preview.webp), generated with the built-in ImageGen tool and compressed for the web.

> Generate one landscape 16:9 photographic thumbnail for a fictional online design lesson titled Working with color, used as a quiet visual inside a real coded web app preview, no rendered lettering, no labels, no people, no device screens, no UI. Premium editorial still life photographed close from above at a shallow angle: tactile overlapping matte color swatches on a midnight navy tabletop, one bright cobalt card, mint paper and a single warm apricot swatch, dramatic soft daylight with elegant hard-edge shadows. Geometric composition, plausible real paper, modern design journal photography. Keep the center and right visually legible behind a faint dark overlay and centered play button added by the website. Edge to edge 16:9 crop, no border, no watermark.

The palette revision passed contrast checks for body text, primary actions, and both scrollbar color pairs. Lint, TypeScript, 12 automated tests, and the production build passed. The generated preview and navigation styles were checked in built output. Interactive desktop and mobile browser checks remain open in this environment.

## Voroa sign-in configuration

Set all four `NEXT_PUBLIC_FIREBASE_*` variables on the Voroa web service. They can be marked Build-time to configure the browser bundle. If they are supplied only at runtime, the browser loads the public Firebase settings from `/api/firebase-config`. On a running app, that route returns HTTP 503 and the missing variable names if a setting is absent. The production hostname also needs to be in Firebase Authentication’s Authorized domains.
