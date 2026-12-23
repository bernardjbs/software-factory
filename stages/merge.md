# Merge

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `review.md` from the run folder (its path is given to you), then:

- Wait: the developer merges. Never automatic; never merge it yourself.
- Then wrap-up and the next-session note, in a hand run only, through the wrap-up the project's
  `CLAUDE.md` names; if it names none, say so.
- An unattended run never writes memory or the handover: it writes only its run note, `run-note.md`.

## Produces

In an unattended run, `run-note.md` in the run folder: the issue, the pull request, whether it
merged, and anything left open, including Build's notes carried in `review.md`. Nothing else. In a
hand run, what that wrap-up writes, or nothing if `CLAUDE.md` names none.

## Factory gate

The developer merges, or does not. Never automatic.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> merge start`
- At the factory gate, with the developer's verdict and reason:
  `runlog <issue> merge end --verdict accepted --reason "..."`, or on a rejection
  `runlog <issue> merge end --verdict rejected --reason "..." --cause stage|rule|widened`
- The session suggests the cause and the developer confirms it.
