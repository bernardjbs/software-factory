# Check

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

Read `plan.md`, `build.md` (for the branch) and `rounds.md` (absent on the first pass: no rounds
yet) from the run folder (its path is given to you) and check the branch.

Run the commands `plan.md` names; record one the plan marks "none in this project" as none, not as
a pass or a failure:

- First, read the gates table and the entries under it. A gate Check cannot run or judge as
  written (a row naming no id, an id missing from the table or from the entries, an id with two
  entries, or an entry with no result or no block) is a fault in the plan: stop for the developer,
  not a fix round.
- Each of the plan's gates: run or read each id's check as written and compare it with the result
  next to that id: for a command, its whole output, error text included, unless the plan asks only
  that it contains the result or names an exit code; for a reading, what it shows. A point holds
  only when every check its row names passes.
- The full test suite, not only the new tests.
- The real path, with the result read back from the backend, not the screen. Where there is no
  backend (a docs or skill change), the real path is using it the way its reader or user would; the
  plan names how.
- Each new test broken on purpose to prove it can fail, then restored. Confirm the break landed and
  the restore landed.
- Types and lint.

A failed check goes back to Build as a fix round: append one line to `rounds.md` in the run folder
(round number, `check`, the reason). Failed checks and change requests share one
cap of 3 fix rounds; before sending a fourth round back, stop and come to the developer with
`rounds.md`.

## Produces

`check.md` in the run folder: each gate and whether its point held, each check under its id, the
command run, and its result (exit code, counts), the real-path evidence read back, and for each new
test the break made and the failure it gave.

## Factory gate

None.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> check start`
- At the end: `runlog <issue> check end --verdict accepted|rejected --reason "..."`: `accepted` means
  every check passed (a check marked none is not run), `rejected` that it stopped or sent a fix
  round back.
- For every fix round it sends back: `runlog <issue> check round <n> --reason "..."`
