# 0003 · Factory gate and gate

- Status: proposed
- Area: Workflow
- Issue: https://github.com/bernardjbs/software-factory/issues/9, https://github.com/bernardjbs/software-factory/issues/12
- Pull request: https://github.com/bernardjbs/software-factory/pull/10, https://github.com/bernardjbs/software-factory/pull/13, https://github.com/bernardjbs/software-factory/pull/23, https://github.com/bernardjbs/software-factory/pull/28

## Context
The stage files named each stage's section on stopping for the developer `## Gate`. In the
developer's other projects, a "gate" is the check that proves a task done, and the plan template
that https://github.com/bernardjbs/software-factory/issues/8 proposes adds that kind of check to
every plan here, one for each of the issue's "Done when" points. One word would have named two
different things in the same run. On the table: keep "gate" for the stop and call the plan's checks
"done checks", or rename the stop. Renaming the stop won.

## Decision
Each stage's `## Gate` section is now `## Factory gate`, and the stage files, the `factory-cycle`
skill, its help page and the docs write "factory gate" wherever they wrote "gate" for a stage's
stop. The skill's section naming its two labels (**Factory gate · `<stage>`:** and **Factory cycle
stopped:**) is `## Stops`. Plain "gate" is left for a plan's check that proves one of the issue's
"Done when" points. Each `## Factory gate` section holds only its stage's planned decision for the
developer. Exception stops (such as work that cannot follow the plan, or a fix round past the last
one allowed) are not factory gates: each is written once in its stage's `## Does` and opens with
**Factory cycle stopped:**, as decided in https://github.com/bernardjbs/software-factory/issues/12.

## Consequences
The developer can tell a stage's planned decision from anything else the run needs by the label
alone. The section name is a contract: the skill stops a run whose stage files lack
`## Factory gate` or `## Run log`. A run pinned before this change (see
[0002](0002-stage-files-pinned-per-run.md)) still has `## Gate`, so it stops when resumed with this
skill until the developer deletes its `stages-commit`. Renaming either required heading again, with
the skill's check, stops in-flight runs the same way.
