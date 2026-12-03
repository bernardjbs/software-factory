# 0003 · Factory gate and gate

- Status: proposed
- Area: Workflow
- Issue: https://github.com/bernardjbs/software-factory/issues/9
- Pull request: https://github.com/bernardjbs/software-factory/pull/10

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
stop. The skill's section naming its two labels (**Factory gate · <stage>:** and
**Factory cycle stopped:**) is `## Stops`. Plain "gate" is left for a plan's check that proves one
of the issue's "Done when" points. What each section holds is unchanged: whether the exception
stops some of them also hold are factory gates, and which label they carry, is not settled here.

## Consequences
The section name is a contract: the skill stops a run whose stage files lack `## Factory gate` or
`## Run log`. A run pinned before this change (see [0002](0002-stage-files-pinned-per-run.md))
still has `## Gate`, so it stops when resumed with this skill until the developer deletes its
`stages-commit`. Renaming either required heading again, with the skill's check, stops in-flight
runs the same way.
