---
name: factory-cycle
description: Run one GitHub issue through the factory's six-stage cycle by hand, in this session, stopping at every factory gate for the developer. Reads the stage files in `stages/` in order and follows them; adds no stage rules of its own. Use when the developer says "/factory-cycle <issue>", "run issue <n> through the cycle", "hand run issue <n>" or "take issue <n> to a PR".
user-invocable: true
---

# factory-cycle

Take one issue from Intake to Merge by following the stage files, stopping at every factory gate.

## Usage

```
/factory-cycle <issue number>
/factory-cycle --help
```

If `--help` appears anywhere in the user's invocation, read and display [help.md](help.md) and stop.

## What it does

1. **Set the run folder.** The repo root is `git rev-parse --show-toplevel`. If `FACTORY_RUN_DIR`
   is unset, ask the developer for a folder. The project folder is `$FACTORY_RUN_DIR/<owner>/<name>/`,
   `<owner>/<name>` read from the `origin` remote's GitHub URL (the project `runlog` records); if
   `origin` is not a GitHub remote, stop and say so. Reuse an existing `<project folder>/<issue>-*/`
   (if several, ask which); otherwise use `<project folder>/<issue>-<slug>/`, the slug from the issue
   title. Resolve the folder's real path (its nearest existing parent's, if it does not exist yet)
   and refuse it if it is the repo root or inside the repo: stage outputs can hold detail that must
   not go public. Compare both real paths with a trailing `/`: a sibling such as `<repo>-research`
   starts with `<repo>` but is not inside it. Only then create it. If the folder already holds stage
   outputs, say which and ask where to resume.
2. **Pin the stage files.** If the run folder holds `stages-commit`, use the commit in it.
   Otherwise run `git fetch origin main` (if it fails, stop and say so); if `origin/main` has no
   `stages/`, stop and say so; else write `git rev-parse origin/main` to `stages-commit` in the run
   folder. Read every file under `stages/` from that commit, including the ones a stage names (such
   as `stages/protected-files.md`): `git show <commit>:stages/<file>`, never the working tree, the
   run's branch or a later fetch. To pick up a fixed stage file, the developer deletes
   `stages-commit`; then say which stage outputs predate the new commit, and ask where to resume.
3. **Run the stages in this order**, reading each in full when it starts and following it as
   written:
   - `stages/intake.md`
   - `stages/plan.md`
   - `stages/build.md`
   - `stages/check.md`
   - `stages/review.md`
   - `stages/merge.md`

   Give each stage the issue number and the run folder's path. If a stage has no `## Factory gate` or no
   `## Run log` section, stop and say so. When a stage sends work back, go where it says.
4. **Stop at each stage's `## Factory gate`**, labelled as in Stops, until the developer decides; write the
   decision and its reason where the stage says.
5. **Follow each stage's `## Run log`.** If the project's `CLAUDE.md` names no run-log command, say
   so once at the start and go on.

## Stops

- The developer decides at the stages' own `## Factory gate` sections; this skill skips none. Its only own
  stops are the ones in What it does and below.
- Label every stop, so it stands apart from any other question in the session: open a stage's factory gate
  with **Factory gate · <stage>:** and what the developer decides; open any other stop or question
  from this run with **Factory cycle stopped:** and why.
- Refuse a run folder inside the repo.
- Never edit `stages/`, this skill, or a file listed in `stages/protected-files.md`, except as
  `stages/build.md` allows. A stage file that is wrong is a new issue: say what is wrong, and stop
  now.

## Operating principles

- The stage files are the recipe; this skill only runs them. Never restate or reword a stage rule
  here, so there is one copy.
- Later, the glue runs the same stage files without this skill and repeats steps 1 and 2 itself;
  every other rule a run needs belongs in the stage files, not here.
