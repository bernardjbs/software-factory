# Review

- [Does](#does)
- [Skip list](#skip-list)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `plan.md`, `build.md` (for the branch and Build's notes), `check.md`, `rounds.md` (absent
if there were no rounds) and `review.md` (absent before the first pass) from the run folder (its
path is given to you), then:

- Before every push, stop at the factory gate (below). Write the developer's word to `review.md`.
- Check that the decision files (in the decisions folder the project's `CLAUDE.md` names) and the
  docs page `plan.md` names are on the branch; a missing one is a fix round.
- Open a draft pull request (on a later pass, update it, correcting what the notes in `build.md` of
  every round since the last review pass list as stale in its description) whose top follows the
  fixed layout in `stages/pr-template.md`: flags (protected files with reason and impact, changed
  existing tests with why, new packages), what the issue asked and what changed, what was checked,
  decisions this change makes that the issue did not ask for, what the reviewers found and how each
  was resolved; then the full diff. Add the pull request's link, if absent, to the `Pull request:`
  line of each decision file the change adds or amends (a status change included), run `gitleaks git
  --staged` before that commit, and list the commit in `review.md`; it is pushed like any other. A
  file listed in `stages/protected-files.md` that the change touches is audited by the independent
  reviewer in the review pass and named under Flags, negative impact first.
- A leak `gitleaks` reports stops the commit and the run, as `stages/build.md` says.
- Run the reviews on the draft, in parallel: both are read-only and need nothing from each other.
  The first review pass runs both on the whole pull request, whatever rounds came before it: 1. the
  independent reviewer (`.claude/agents/independent-reviewer.md`; cannot edit what it judges; "break
  it, don't confirm it"); 2. Claude's review (`/code-review`).
- Once they pass, run a security review (`/security-review`) on the whole pull request, on every
  pull request, so it sees exactly what will merge. Its findings go back as a fix round like any
  other. After any later fix round (a reviewer's, the security review's or the developer's), it runs
  again on the whole pull request once the other two pass (a skipped `/code-review` counts as
  passed). The reviews pass only when it has run on the pull request as it stands and found nothing.
- `/code-review` and `/security-review` each run in a fresh agent given only its target and the
  labelling rule below, never a fork of the runner's session, which would carry the whole session's
  tokens.
- The independent reviewer's brief is the issue, `plan.md`, the branch's diff from the commit in
  `stages-commit` and a scratch folder in the run folder; it also works from the project reviewer's
  checklist for production-grade code once that exists.
- A pass that runs the reviews is a review pass; it records in `review.md` the branch tip they
  reviewed. A pass that ends before running them records none.
- After a fix round that follows a review pass, the independent reviewer and `/code-review` look at
  the changes since the last review pass: the diff from the tip it recorded to the branch, its paths
  listed by `git diff --no-renames --name-only`.
  - If that list is empty, or that tip is no longer in the branch's history (a rebase), both run
    on the whole pull request. Otherwise the independent reviewer gets the first review pass's
    brief with that diff in place of the whole branch's, and `/code-review` is skipped only when
    every path on the list is on the skip list (below); when it runs, it is given the diff's range
    as its target, or runs on the whole pull request if it takes none.
  - Either way, the independent reviewer is also given the change requests sent back by the last
    review pass and since, to confirm fixed, and asked to look for any leaked secret.
  - Record each review in `review.md` as Produces lists, and a skipped one in the pull request's
    "What the reviewers found" too.
- Each reviewer is asked to label each finding: **likely case** (it changes what the change does, or
  what a check or test proves, in a case shown to happen), **event** (real only once something
  happens; name it) or **cosmetic**. A finding is a likely case only when the reviewer, or the
  runner raising it, shows the change handling a real input wrongly, with a test, a command or a
  reproduction against the branch (for a stage file's wording, see below). A real input is one the
  project has (its code, data or examples, or a past or current run's plan) or one a real caller's
  code lets in. A stage file's wording is not code: a form it allows counts only when a stage file,
  the plan template or a plan uses it. A wording fault in a stage file is shown by a run record
  where a run misread it, or by two stage texts that say opposite things, both quoted; a possible
  misreading alone is an event. One argued only from an input written for the review is an event,
  and applying that test is not lowering a label. A finding that fits two labels takes the higher,
  and every `/security-review` finding is a likely case, shown or not. The runner labels any finding
  left unlabelled and may raise a label, never lower one. Only likely-case findings go back as a
  change request, and the reviews pass when none is left and the security review has run as above
  and found nothing, or at the cap as below. The others do not hold the pull request: record each,
  labelled, as "not fixed: for the developer", in `review.md` and the pull request's "What the
  reviewers found".
- Failed checks and reviewer change requests share one cap of 3 fix rounds, counted across Build,
  Check and Review. Each round goes back to Build: first check the whole of each file a likely-case
  finding touches, and the pull request's description, for the same kind of problem, and put every
  instance in the change request; then write the change request to `review.md` and put a ready pull
  request back to draft, then append one line to `rounds.md` in the run folder (round number,
  `review`, the reason). When `rounds.md` holds 3 rounds, every point in `check.md` held and no
  `/security-review` finding is left: send one last round for the likely-case findings whose fix is
  known, its `rounds.md` reason starting "last round", and record the rest as "not fixed: for the
  developer"; if none has a known fix, record them all and run the security review; the reviews pass
  unless it finds something. The pass after the last round records what the independent reviewer and
  `/code-review` find the same way, then runs the security review; the reviews pass unless it finds
  something. Otherwise, before sending back a round past the third, stop and come to the developer
  with `rounds.md`, who decides: more rounds, a changed issue, or the run dropped. Write the ruling
  to `rounds.md`, with the rounds it allows; send those without stopping again.
- When the reviews pass, mark the pull request ready and stop at the factory gate (below).

## Skip list

After a fix round that follows a review pass, changes to these paths alone skip `/code-review`.
Paths are matched from the repo root, and `**` matches any number of folders, including none.

| Path | Why it cannot hold code, configuration or run instructions |
|---|---|
| `docs/**/*.md`, except as below | Pages for people to read; nothing runs them or loads them as instructions. |

Left out of every path: any file whose name starts with `claude`, and anything under a `.claude`
folder, both in any case. Claude Code loads a `CLAUDE.md` as instructions and may load a `.claude`
folder's skills and commands. A path joins only with that reason stated, ruled by the developer in a
reviewed pull request; never because past reviews found nothing there. A secret can sit in any file:
gitleaks and the independent reviewer, which run on every round, are there to catch it.

## Produces

`review.md` in the run folder: the issue number, the developer's word on each push, the pull request
link, each reviewer's findings with their labels and how each was resolved, each change request sent
back, the fix rounds used, the branch tip each review pass reviewed, for each fix-round review the
reviewer (or that it was skipped, with the paths), what it covered (the paths, or the whole pull
request) and the tokens used as the runner reports them ("not reported" where it gives none),
whether the security review ran in each pass (where it did not, why: the other two had not passed,
or the pass ended before the reviews ran), the decisions proposed, and Build's notes for the
developer from `build.md`. The same findings go in the pull request's "What the reviewers found".

## Factory gate

Two stops for the developer:

1. Before every push, fix-round pushes included (until the push script exists): the developer's
   word to push, or no. On a no, stop for the developer; the pass ends `rejected` (see Run log).
2. After the reviews pass: the pull request is marked ready and the developer reviews it: a go
   moves the run to Merge; a change request is written to `review.md` and is a fix round, sent back
   to Build like a reviewer's. The pass ends after this second stop (see Run log).

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it).
Once per pass:

- When the pass starts: `runlog <issue> review start`
- When it ends: after the developer's second stop (a go or a change request; the pull request is
  marked ready before it, so the developer's review of it falls inside the pass), or earlier when
  the pass stops (a refused push, a reviewer's fix round, the cap, a leak):
  - a go: `runlog <issue> review end --verdict accepted`
  - a change request:
    `runlog <issue> review end --verdict rejected --reason "..." --cause stage|rule|widened`, then
    `runlog <issue> review round <n> --reason "..."` as for any fix round
  - a refused push:
    `runlog <issue> review end --verdict rejected --reason "..." --cause stage|rule|widened`
  - the stage's own rejections (a fix round sent back by a reviewer, the cap, a leak `gitleaks`
    reports) are `review end --verdict rejected --reason "..."` with no cause.
  The word on a push goes in `review.md`, not the run log. The session suggests the cause and the
  developer confirms it.
- For every fix round it sends back: `runlog <issue> review round <n> --reason "..."`
