# Plan

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `intake.md` from the run folder (its path is given to you). Then write a plan that reads
plainly on the surface, with technical depth only where a step needs it, holding:

- A summary: in a few plain sentences, what the issue asks, what will change, and how it is proved.
- The gates, as a table in plain words: each of the issue's "Done when" points (never narrower than
  the issue's point), then the check that proves it, with an id (G1, G2 and so on); a point may need
  more than one, named in the same row. Each row is one line with no `|` in either cell; it holds a
  command only where the issue's point does, naming one that holds `|` in words. Under the table,
  one entry for each id, opening with how Check compares and the result: "must print" and the whole
  output, warnings and errors included ("must print nothing" where it prints none, never over a
  command that prints nothing whether it passes or fails, which takes "must exit"); "must contain"
  and what the output holds, which suits output that changes between runs, such as timings; "must
  exit" and the exit code; or "must show" and what the reading shows. A result over several lines,
  or holding a backtick, goes in a fenced block of its own. Then a fenced block holding only the
  whole command to run, or what to read. Every fence is longer than any run of backticks inside it
  (four round three). A command that searches prose for a phrase joins its lines and ignores case
  first (`tr -s ' \n' ' ' < <file> | grep -io '<phrase>'`): a wrapped line or a capital at the
  start of a sentence hides an exact match. Check runs each one.
- The protected files: each file in `stages/protected-files.md` the issue asks to change.
- The approach, which files it touches, and which existing code it reuses (found by searching
  first).
- The tests:
  - e2e integration tests, run as plain scripts: mostly at the API level, a few through the
    browser for key flows; unit tests only for pure logic;
  - the tests that already cover each file being changed (found by what imports it), listed
    before any new test;
  - what the change takes in, gives back and can refuse; from that, a test for each goal it
    delivers (a case that works) and for each rule it must never break;
  - a test for each failure it can give, and for its edges: empty, zero, one, many, at the limit,
    just past it;
  - a failure test checks the kind of failure (the exact error, or the status and the body), not
    only that it failed;
  - every test also checks what must not change, not only what changes;
  - only the outside world is faked (network, database, third-party services, AI calls); time,
    randomness and order are pinned, and tests share no state;
  - each test checks what the code does from outside, never its private parts;
  - each test to write, marked "extend `<existing file>`" or
    "new, because nothing covers this";
  - each test names the breakage that must make it fail;
  - two tests naming the same breakage means one goes;
  - the test list ends with a check that every goal, rule and failure has a test;
  - a refactor needs no new tests: the existing ones should pass unchanged, and if they cannot, the
    plan says the behaviour changes;
  - a change with no code to test (docs, a skill, settings) names no new tests and says why, since
    the lines from what the change takes in to the check that ends the test list apply only where
    there is code; the real path proves it.
- The command for the full test suite, for types and for lint; "none in this project" for any the
  project does not have.
- Any decision the change makes (proposed as a file in the decisions folder the project's
  `CLAUDE.md` names, after checking its index for one it replaces) and the docs page it updates.
- How the work will be proved on the real path, read back from the backend. Where there is no
  backend (a docs or skill change), name how it will be used the way its reader or user would.

Then run the plan checker on the plan, read from the commit in `stages-commit` into the run folder
first, so the command fails if that read fails, from whatever folder it runs in:

```
git -C <repo root> show <commit>:tools/plan-check/check.mjs > <run folder>/plan-check.mjs && node <run folder>/plan-check.mjs <run folder>/plan.md
```

Fix what it refuses, and run it again after each revision, until it exits 0.

## Produces

The run's `plan.md`, in the run folder, laid out as `stages/plan-template.md` with every heading
kept ("None" where a part is empty, except the Verdict, filled at the factory gate): the issue
number and title and the confirmed lane (from `intake.md`), the plan above, and the developer's
verdict with its reason. Plans can hold detail that must not go public, so it stays in the run
folder, never in the repo.

## Factory gate

Stop and show the developer the plan. The developer approves the plan, or sends
it back with why; sent back, revise it and stop again.

Which plans the developer must approve depends on the lane in `intake.md`:

- **Small:** follows the ladder. The developer approves its plans while Plan is at level 2, then
  samples them.
- **Ambiguous:** the developer approves every plan, whatever Plan's level.
- **High risk:** never reaches Plan; Intake ended the run, and it is done in the developer's own
  session until Check and Review both reach level 3 on that project.

During the hand runs every plan is approved, so the lane is recorded and changes nothing yet.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> plan start`
- At the factory gate, with the developer's verdict and reason:
  `runlog <issue> plan end --verdict accepted --reason "..."`, or on a rejection
  `runlog <issue> plan end --verdict rejected --reason "..." --cause stage|rule|widened`
- The session suggests the cause and the developer confirms it.
- Sent back: `runlog <issue> plan start` again when the revision begins, so the revision is a pass
  of its own.
