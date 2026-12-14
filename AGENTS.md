# Project instructions

On the [About page](src/pages/AboutPage.tsx), record major app updates under Changelog and every change to the workout program under Program changes.

Push completed, verified app changes to `main` without waiting for a separate request or permission. While actively collaborating with the user on a change, wait until the work is complete and stable, then push it.

Before pushing changes to `main`, increment the app version and include the updated `package.json` and `package-lock.json` in the push. Use `npm version patch --no-git-tag-version` unless a minor or major bump is specified. The sidebar reads its version from `package.json`.
