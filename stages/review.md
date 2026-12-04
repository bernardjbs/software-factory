# Review

- [Does](#does)
- [Skip list](#skip-list)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `plan.md`, `build.md` (for the branch and Build's notes), `check.md` and `rounds.md` (absent
if there were no rounds) from the run folder (its path is given to you), then:

- Before every push, stop at the factory gate (below). Write the developer's word to `review.md`.
- Check that the decision files (in the decisions folder the project's `CLAUDE.md` names) and the
  docs page `plan.md` names are on the branch; a missing one is a fix round.
- Open a draft pull request (on a later pass, update it) whose top follows the fixed layout in
  `stages/pr-template.md`: flags (protected files with reason and impact, changed existing tests
  with why, new packages), what the issue asked and what changed, what was checked, decisions this
  change makes that the issue did not ask for, what the reviewers found and how each was resolved;
  then the full diff. Fill each new decision file's `Pull request:` line with the pull request's
  link, run `gitleaks git --staged` before that commit, and list the commit in `review.md`; it is
  pushed like any other. A file listed in `stages/protected-files.md` that the change touches is
  audited first by the independent reviewer and named under Flags, negative impact first.
- A leak `gitleaks` reports stops the commit and the run: stop for the developer with the report.
  Never remove the secret and retry; only the developer can tell whether it must be rotated.
- Run the reviews on the draft. The first pass runs all three, in this order, on the whole pull
  request, whatever rounds Check sent back before it:
  1. the independent reviewer (`.claude/agents/independent-reviewer.md`; cannot edit what it judges;
     "break it, don't confirm it");
  2. Claude's review (`/code-review`);
  3. a security review (`/security-review`), on every pull request.
- The independent reviewer's brief is the issue, `plan.md`, the branch's diff from the commit in
  `stages-commit` and a scratch folder in the run folder; it also works from the project reviewer's
  checklist for production-grade code once that exists.
- Each pass records in `review.md` the branch tip it reviewed.
- After a fix round that follows a pass, the reviews look at the changes since that pass: the diff
  from the tip it recorded to the branch, its paths listed by `git diff --no-renames --name-only`:
  - the independent reviewer gets the first pass's brief with that diff in place of the whole
    branch's, plus the earlier findings to confirm fixed;
  - `/code-review` and `/security-review` are skipped only when that list is not empty and every
    path on it is on the skip list (below); otherwise both run;
  - for each review, `review.md` records the reviewer, the paths and the tokens used, as the runner
    reports them ("not reported" where it gives none); a skipped review is recorded as skipped,
    with the paths, there and in the pull request's "What the reviewers found".
- Failed checks and reviewer change requests share one cap of 3 fix rounds, counted across Build,
  Check and Review. Each round goes back to Build: first write the change request to `review.md`
  and put a ready pull request back to draft, then append one line to `rounds.md` in the run folder
  (round number, `review`, the reason). Before sending a fourth round back, stop and come to the
  developer with `rounds.md`.
- When the reviews pass, mark the pull request ready and stop at the factory gate (below).

## Skip list

After a fix round that follows a pass, changes to these paths alone skip `/code-review` and
`/security-review`. Paths are matched from the repo root.

| Path | Why it cannot hold code, configuration or run instructions |
|---|---|
| `docs/**/*.md`, except any `CLAUDE.md` | Pages for people to read; nothing runs or loads them. |

A `CLAUDE.md` is left out because Claude Code loads it as instructions. A path joins only with that
reason stated, ruled by the developer in a reviewed pull request; never because past reviews found
nothing there. A secret can sit in any file: gitleaks and the independent reviewer, which run on
every round, are there to catch it.

## Produces

`review.md` in the run folder: the issue number, the developer's word on each push, the pull request
link, each reviewer's findings and how each was resolved, each change request sent back, the fix
rounds used, the branch tip each pass reviewed, for each fix-round review the reviewer (or that it
was skipped), the paths and the tokens used, the decisions proposed, and Build's notes from
`build.md`. The same findings go in the pull request's "What the reviewers found".

## Factory gate

Two stops for the developer:

1. Before every push, fix-round pushes included (until the push script exists): the developer's
   word to push, or no. On a no, stop for the developer; the pass ends `rejected` (see Run log).
2. After the reviews pass: the pull request is marked ready and the developer reviews it: a go
   moves the run to Merge; a change request is a fix round, sent back to Build like a reviewer's.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it).
Once per pass:

- When the pass starts: `runlog <issue> review start`
- When it ends: `runlog <issue> review end --verdict accepted|rejected --reason "..."`: `accepted`
  when the pull request is marked ready, `rejected` when it sends a fix round back or stops (the
  cap, the developer says no to a push, or a leak `gitleaks` reports). The word on a push goes in
  `review.md`, not the run log.
- For every fix round it sends back: `runlog <issue> review round <n> --reason "..."`
