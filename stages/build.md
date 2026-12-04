# Build

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `plan.md` from the run folder (its path is given to you), then:

- Name the branch the same as the run folder, `<issue number>-<short-slug>`, cut from the commit in
  the run folder's `stages-commit`.
- Write the tests the plan names first and show each failing for the breakage it names; then the
  code.
  Write the decision files and docs page `plan.md` names on the same branch.
  Keep to one concern only: anything else the work turns up becomes a note for the developer, in
  `build.md`.
- Never edit a file listed in `stages/protected-files.md` unless `plan.md` names it (Plan names one
  only when the issue asks for it); Review flags it.
- No per-change approval: the developer saw the plan and will read the PR.
- Stop for the developer only if the work cannot follow the plan; say what differs and why.
- End with a tidy-up pass (`/simplify`), so the checks and every reviewer see the code in its final
  shape.
- Run `gitleaks git --staged` before each commit. A reported leak stops the commit and the run: stop
  for the developer with the report. Never remove the secret and retry; only the developer can tell
  whether it must be rotated.

A fix round (a failed check or a reviewer's change request) comes back here. It goes Build, then
Check, then Review again. Also read `build.md` for the branch, `rounds.md`, and the round's cause:
`check.md` for a failed check, `review.md` for a change request. Make the fix, then run the tidy-up
again, so it also runs on the fixes. Then, before the round's commit, check the whole of each file a
finding touches for the same kind of problem and fix every instance in that round. If a pull request
is open, check its description against the branch the same way and note what is stale in `build.md`
for Review to correct. Add the round's commits and notes to `build.md`, keeping the earlier ones.
Failed checks and change requests share one cap of 3 fix rounds, counted in `rounds.md`; the stage
that sends a round back logs it.

## Produces

Commits on the branch, and `build.md` in the run folder: the branch name, the commits, each new
test's failing run (the command and the failure), and the notes for the developer (what "one
concern" set aside). Check and Review read `build.md` for the branch.

## Factory gate

None: the plan was approved.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> build start`
- At the end: `runlog <issue> build end --verdict accepted|rejected --reason "..."`: `accepted` means
  the stage finished, `rejected` that it stopped.
