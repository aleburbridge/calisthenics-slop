# Calisthenics Slop (web)

Source for the Calisthenics Slop web app, served at
[stuffbyalex.net/calisthenics-slop](https://stuffbyalex.net/calisthenics-slop/).

It's a Vite + React + TypeScript SPA backed by Supabase. Routing uses
`HashRouter` so deep links work on GitHub Pages without server rewrites.

## Develop

```bash
npm install
npm run dev
```

## Build & deploy

```bash
npm run build
```

This builds the static site into `dist/`. The GitHub Actions workflow builds
and deploys the site to GitHub Pages on pushes to `main`.

The project site inherits `stuffbyalex.net` from
[`aleburbridge.github.io`](https://github.com/aleburbridge/aleburbridge.github.io).
The repository name and Vite base path keep the app at `/calisthenics-slop/`.

## Supabase

Schema and migrations live in [`supabase/`](./supabase). The app connects with
the project's **publishable** (anon) key, hardcoded in `src/supabase.ts` — safe
for a public client. Never commit the service-role key.

Apply [the leaderboard username migration](./supabase/migration_leaderboard_usernames.sql)
in the Supabase SQL editor to enable profile usernames and leaderboard entries.
Then apply [the leaderboard streak migration](./supabase/migration_leaderboard_streaks.sql)
to make current streaks available to the app. Reapply it on existing databases
to use the viewer’s local 3 a.m. cutoff for leaderboard streaks and Monday’s
weekly set reset. For Alex workouts count toward weekly sets only.
Apply [the leaderboard beginner standards migration](./supabase/migration_leaderboard_beginner_standards.sql)
after the beginner gates and leaderboard migrations. Reapply it on existing databases
before deploying version 1.0.11. It adds the logged_beginner_standards view and counts
out-of-order beginner standards once per exercise on the leaderboard.

For an existing database, apply [the squat progression migration](./supabase/migration_squat_progression.sql)
in the Supabase SQL editor before publishing the updated app. It preserves existing squat workout logs.
