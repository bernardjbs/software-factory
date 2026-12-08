# 0007 · Protected-file edits follow the plan's list

- Status: proposed
- Area: Security
- Issue: https://github.com/bernardjbs/software-factory/issues/17, https://github.com/bernardjbs/software-factory/issues/34
- Pull request: https://github.com/bernardjbs/software-factory/pull/18, https://github.com/bernardjbs/software-factory/pull/31, https://github.com/bernardjbs/software-factory/pull/35

## Context
The protected files (`stages/protected-files.md`) are the runner's own instructions, checks and
settings; a run that changed one by accident would change every later run. Build's stage file let it
edit a protected file whenever the run's `plan.md` named it anywhere, so a file mentioned in passing,
say in the Approach, was unlocked. On the table: keep any mention, tie edits to one part of the plan,
or forbid Build from editing protected files at all (which would stop an issue that asks for such a
change).

## Decision
Build may edit a protected file only when the plan's Protected files part lists it. Plan lists one
there only when the issue asks to change it. A mention anywhere else in the plan unlocks nothing.
Review has the independent reviewer audit every protected-file edit and names it under the pull
request's Flags, and the developer reads every line of one before merging.

## Consequences
An unlock now needs two deliberate steps, the issue's ask and the plan's list, both seen by the
developer at the Plan factory gate. Issues that do need a protected change still go through. The
Protected files part is prose and the protected list names whole folders, so a loose entry can still
unlock more than meant, and Review does not yet check an edit against the plan's list; both are
open follow-ups.
