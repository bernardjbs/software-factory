# 0003 · Factory gate and gate

- Status: proposed
- Area: Workflow
- Issue: https://github.com/bernardjbs/software-factory/issues/9
- Pull request: https://github.com/bernardjbs/software-factory/pull/10

## Context
The stage files called each stop where the developer decides a "gate" (`## Gate`). In the
developer's other projects, a plan's "gate" is the check that proves a task done, and the plan
template that https://github.com/bernardjbs/software-factory/issues/8 proposes will add those checks
to every plan. One word would have named two different things, next to each other in the same run.

## Decision
A stop where the developer decides is a **factory gate**: each stage's section is
`## Factory gate`, and the runner opens it with **Factory gate · <stage>:**. Plain **gate** means
only a plan's check that proves a task done. The `factory-cycle` skill's section naming both kinds of
stop is `## Stops`. The stage files, the skill, its help page and the docs always write the full
name, never a bare "gate" for a stop.

## Consequences
"Gate" means the same in this repo as in the developer's other projects, and a plan's gates cannot
be mistaken for a stop. The section name is a contract: the skill stops a run whose stage files lack
`## Factory gate` or `## Run log`, and the glue will need the same names (how it learns them is not
designed yet). A run pinned before this change (see [0002](0002-stage-files-pinned-per-run.md))
still has `## Gate`, so it stops on resume until the developer deletes its `stages-commit`. A later
rename of either required heading stops in-flight runs the same way.
