# 0003 · Factory gate and gate

- Status: proposed
- Area: Workflow
- Issue: https://github.com/bernardjbs/software-factory/issues/9
- Pull request: https://github.com/bernardjbs/software-factory/pull/10

## Context
The stage files called each stage's stop where the developer decides a "gate" (`## Gate`). In the
developer's other projects, a "gate" is the check that proves a task done, and the plan template
that https://github.com/bernardjbs/software-factory/issues/8 proposes adds the same kind of check
to every plan here, one for each of the issue's "Done when" points. One word would have named two
different things in the same run. On the table: keep "gate" for the stop and call the plan's checks
"done checks", or rename the stop. Renaming the stop won, so "gate" means the same here as in the
developer's other projects.

## Decision
A stage's stop where the developer decides is a **factory gate**: each stage's section is
`## Factory gate`, and the `factory-cycle` skill opens it with **Factory gate · <stage>:**. Any
other stop or question from the run opens with **Factory cycle stopped:**; the skill's section
naming both is `## Stops`. Which label the exception stops inside a `## Factory gate` section carry
(a plan Build cannot follow, the fix-round cap) is not settled here. Plain **gate** means only a
plan's check that proves one of the issue's "Done when" points. The stage files, the skill, its
help page and the docs always write the full name, never a bare "gate" for a stop.

## Consequences
A plan's gates cannot be mistaken for a stage's stop. The section name is a contract: the skill
stops a run whose stage files lack `## Factory gate` or `## Run log`. A run pinned before this
change (see [0002](0002-stage-files-pinned-per-run.md)) still has `## Gate`, so it stops on resume
until the developer deletes its `stages-commit`. Renaming either required heading again, with the
skill's check, stops in-flight runs the same way.
