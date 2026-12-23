# The factory cycle

- [What it is](#what-it-is)
- [Why](#why)
- [Goals, non-goals, anti-goals](#goals-non-goals-anti-goals)
- [Approaches considered](#approaches-considered)
- [The stages](#the-stages)
- [How the stages hand over](#how-the-stages-hand-over)
- [Lanes](#lanes)
- [Where things live](#where-things-live)
- [The hand-run setting](#the-hand-run-setting)

## What it is

The factory's own development cycle: the steps one issue goes through, from a `ready` issue to a
merged pull request. It is written once, as one Markdown file per stage, and followed by two
runners:

- **A hand run:** a Claude Code session with the developer, using the `factory-cycle` skill. Claude
  does each stage; the developer decides at the factory gates.
- **The glue, later:** the factory's main program starts Claude headless in a sandbox, once per
  stage, and hands it that stage's file. It is not built yet.

## Why

- **Hand runs must prove the factory's own recipe.** If the hand runs and the glue read two copies
  of the instructions, the copies drift and the run log proves the wrong one.
- **Quality first.** For now the priority is output quality: the process, production-grade code
  and security. Time and throughput are measured in the run log and tuned later.

## Goals, non-goals, anti-goals

**Goals**

- Every issue goes through the same six stages, with the same quality rules.
- One copy of each stage's instructions, read by both runners.
- Each stage's start, end and the developer's verdict can be written to the run log.

**Non-goals (separate pieces of work)**

- The run log itself, the glue and the push script.
- Big multi-task work: that keeps its own flow (spec, plan, subagents), and each task of such a
  plan becomes its own issue that goes through this cycle.

**Anti-goals (a failure even if it works)**

- The builder approving its own work.
- Duplicate tests: a new test file for code that already has one.
- A second copy of the recipe anywhere.
- A run able to change its own stage files without the developer seeing it.

## Approaches considered

For how much process each issue gets:

| Approach | Trade-off | Picked |
|---|---|---|
| A. The full multi-task flow on every issue | Top quality, mostly overhead on a small issue | No |
| **B. Quality-first, sized to the issue** | Keeps what catches defects, drops the rest | **Yes** |
| C. Build, then Claude's review only | Fast, but the builder effectively approves itself | No |

Option B keeps the independent review, tests proven able to fail, whole-suite checks and checks on
the real path. It drops the machinery for splitting work into many delegated tasks.

For where the instructions live:

| Approach | Trade-off | Picked |
|---|---|---|
| **Stage files in this repo, read by both runners** | One copy, tested by hand runs | **Yes** |
| Everything inside a general dev-cycle skill | Less today, but the recipe must move later | No |

## The stages

Each stage file says what the stage does (including any exception that stops it), what it
produces, where a factory gate stops it for the developer, and what it writes to the run log. The
rules live there, not here. Why `## Gate` became `## Factory gate`, plain "gate" is left for a
plan's check, and exceptions are not factory gates:
[decision 0003](decisions/0003-factory-gate-and-gate.md).

1. [Intake](../stages/intake.md): whether the issue can be taken, its size and a suggested lane.
2. [Plan](../stages/plan.md): a plain summary, the gates, the approach, the tests and how the work is
   proved, for approval.
3. [Build](../stages/build.md): a branch, the tests first, then the code, then a tidy-up pass.
4. [Check](../stages/check.md): the plan's gates, the full suite, the real path, new tests proved
   able to fail.
5. [Review](../stages/review.md): a draft pull request and its reviews, then ready to review.
6. [Merge](../stages/merge.md): the developer merges; in a hand run, then the wrap-up.

Three more files in `stages/` are read by the stages: the
[plan template](../stages/plan-template.md), the
[pull request template](../stages/pr-template.md) and the
[protected-files list](../stages/protected-files.md).

A run reads its stage files from one commit of `main`, pinned when the run starts, so it cannot
change the stage files it follows: [decision 0002](decisions/0002-stage-files-pinned-per-run.md).

A run edits a protected file only when its plan's Protected files part lists it: [decision
0007](decisions/0007-protected-file-edits-follow-the-plans-list.md). Plan works out the tests a
change needs from its own list: [decision 0008](decisions/0008-plan-finds-its-own-tests.md).

After a fix round, Review re-reviews what changed since its last review pass, and skips
`/code-review` when the list of changed paths is not empty and every path on it is on the skip
list, and the tip it last reviewed is still in the branch's history (not lost to a rebase):
[decision 0004](decisions/0004-fix-round-re-reviews-scoped.md). The security review runs on the
whole pull request after the other two pass, and again after any later fix round: [decision
0009](decisions/0009-the-security-review-runs-once-on-the-final-pull-request.md). Only likely-case
reviewer findings hold the pull request: [decision
0005](decisions/0005-only-likely-case-findings-hold-a-pull-request.md). A check with a fixed answer
is a script, and the AI judges the rest: [decision
0006](decisions/0006-a-check-with-a-fixed-answer-is-a-script.md).

The first is the plan checker, `tools/plan-check/check.mjs`: it refuses a plan whose gates are
written wrong (no gates table; a row with no id or a `|` in a cell; an id not in the table, or
without exactly one entry; a block under no id; an entry with no form, no result, a result given
twice or "nothing" backticked; no block, or more than two; a fence that does not close, or no longer
than a run of backticks inside it; "must print nothing" over a command silent either way) and passes
one written right. Plan runs it before its factory gate, and Check before anything runs, each from
the run's pinned commit, read into the run folder first so that a failed read stops the command:

```
git -C <repo root> show <commit>:tools/plan-check/check.mjs > <run folder>/plan-check.mjs && node <run folder>/plan-check.mjs <run folder>/plan.md
```

Its tests: `bash tools/plan-check/test.sh <empty folder>`.

## How the stages hand over

In a hand run the session carries everything. The glue will start a fresh Claude for each stage, so
each stage writes what it produced to a file in the run's own folder, and the next stage reads it:
`intake.md`, `plan.md`, `build.md`, `check.md`, `rounds.md` (fix rounds), `audit-round<n>.md` (each
fix round's audit, written before the fix), `review.md` and
`run-note.md` (unattended runs only). The folder also holds `stages-commit`, the pinned commit.

The runner passes the folder's path to each stage. It sits outside the repo, since plans and other
outputs can hold detail that must not go public:
[decision 0001](decisions/0001-hand-run-folder.md). The stage files name these outputs, so both
runners use the same words.

## Lanes

Intake suggests a lane (Small, Ambiguous or High risk) and the developer confirms it. What each
lane means is in [Intake](../stages/intake.md); what it changes is in
[Plan's factory gate](../stages/plan.md#factory-gate).

## Where things live

| What | Where |
|---|---|
| Stage files | [`stages/`](../stages/intake.md), one file per stage, listed above |
| Plan template | [`stages/plan-template.md`](../stages/plan-template.md) |
| Pull request template | [`stages/pr-template.md`](../stages/pr-template.md) |
| Protected-files list | [`stages/protected-files.md`](../stages/protected-files.md) |
| The hand-run skill | [`.claude/skills/factory-cycle/`](../.claude/skills/factory-cycle/SKILL.md) |
| Independent reviewer | [`independent-reviewer.md`](../.claude/agents/independent-reviewer.md) |
| Decisions this cycle makes | [`docs/decisions/`](decisions/README.md) |
| Each run's stage outputs | The run folder, outside the repo |

The skill is a thin runner: it reads the stage files in order, runs them in the session and stops
at each factory gate. It holds no stage rules of its own. Runs see only their own clone and the run folder
the runner passes in, so whatever else they need is in the repo. The stage files and the skill are
themselves [protected files](../stages/protected-files.md).

## The hand-run setting

A hand run needs one setting: `FACTORY_RUN_DIR`, a folder outside the repo where each run's
outputs go, in `<owner>/<name>/<issue>-<slug>/` under it (one folder per project, named after its GitHub
remote, then one per issue): [decision 0001](decisions/0001-hand-run-folder.md) says how the
skill uses it. The [skill's help](../.claude/skills/factory-cycle/help.md) shows how to set it.
