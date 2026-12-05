# Check

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `plan.md`, `build.md` (for the branch) and `rounds.md` (absent on the first pass: no rounds
yet) from the run folder (its path is given to you) and check the branch.

On a pass after a fix round, first check the run folder holds that round's `audit-round<n>.md`;
with none, send it back to Build as the same round, with no new line in `rounds.md` and no run-log
round; a second miss stops for the developer.

Run the commands `plan.md` names; record one the plan marks "none in this project" as none, not as
a pass or a failure:

- Before anything runs, read the gates table and the entries under it. A row naming no id, a row
  with a `|` in a cell, an id missing from the table or from the entries, an id with two entries, an
  entry without one of the forms below and its result ("must print nothing" holds both), an entry
  with no block to run or read or with more than two, or a block that does not close is a fault in
  the plan: stop for the developer, not a fix round.
- Each of the plan's gates: run or read each id's check as written (the last fenced block under the
  id; a block before it is the result) and compare it with the result next to that id, as its entry
  says: "must print", the whole output, warnings and errors included, and none at all for "must
  print nothing"; "must contain", that the output holds the result; "must exit", the exit code;
  "must show", what the reading shows. A check that could not run as written, or a result Check is
  unsure of, stops for the developer, not a fix round. A point holds only when every check its row
  names passes.
- The full test suite, not only the new tests.
- The real path, with the result read back from the backend, not the screen. Where there is no
  backend (a docs or skill change), the real path is using it the way its reader or user would; the
  plan names how.
- Each new test broken on purpose to prove it can fail, then restored. Confirm the break landed and
  the restore landed.
- Types and lint.

A failed check goes back to Build as a fix round: append one line to `rounds.md` in the run folder
(round number, `check`, the reason). Failed checks and change requests share one
cap of 3 fix rounds; before sending back a round past the third that `rounds.md` does not show the
developer allowing, stop and come to the developer with `rounds.md`, who decides: more rounds, a
changed issue, or the run dropped.

## Produces

`check.md` in the run folder: each gate and whether its point held, each check under its id, the
command run, and its result (exit code, counts), the real-path evidence read back, and for each new
test the break made and the failure it gave. If Check stopped for the developer, why.

## Factory gate

None.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> check start`
- At the end: `runlog <issue> check end --verdict accepted|rejected --reason "..."`: `accepted` means
  every check passed (a check marked none is not run), `rejected` that it stopped or sent a fix
  round back.
- For every fix round it sends back: `runlog <issue> check round <n> --reason "..."`
