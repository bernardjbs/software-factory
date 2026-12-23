# software-factory

An AI software factory for a solo developer: it will take a GitHub issue labelled `ready` to a
reviewed pull request.

- **The project plan is not here.** It lives outside this repo. Read it there and never copy it in,
  so there is one project plan.
- **This repo is public.** The docs describe the design, never my machine: no home-folder paths,
  usernames, local set-up, client names, session records, handovers or backlogs; those stay outside
  this repo.
- **Docs:** one Markdown page per topic in `docs/`, listed in `docs/documentation.md`, each opening
  with its own contents list. A feature's page is written or updated in the PR that builds it.
- **Decisions:** one file for each decision that shapes this repo's code, wherever it was made, in
  `docs/decisions/`, listed in its index and proposed in the PR that makes it. Every other decision goes
  to the project plan. Each is written once; anything else links to it.
- **`main` is protected:** every change goes through a pull request, mine included.
- **Terms:** "e2e integration test", never "scenario test".
- **Run-log command:** `runlog` (installed from `main` by `tools/runlog/install.sh`; see `docs/run-log.md`).
