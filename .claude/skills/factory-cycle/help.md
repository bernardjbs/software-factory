# factory-cycle

Runs one GitHub issue through the factory's cycle by hand: Intake, Plan, Build, Check, Review,
Merge. Each stage is a file in `stages/`, read from one `origin/main` commit recorded in the run
folder; the skill follows them in order and stops wherever a stage's `## Factory gate` says, and
at any exception a stage names in its `## Does`.

## Usage

```
/factory-cycle <issue number>
/factory-cycle --help
```

## Before the first run

Set `FACTORY_RUN_DIR` to a folder outside the repo, where each run's stage outputs go (a folder
per project, named after its GitHub `<owner>/<name>`, then one subfolder per issue). Several
projects can share it. In this repo, put it in `.claude/settings.local.json`, which is not
committed:

```json
{ "env": { "FACTORY_RUN_DIR": "/path/outside/the/repo/runs" } }
```

Start a new session after setting it. Unset, the skill asks for a folder at the start of each run.

## Where the run stops for you

- Intake's factory gate.
- Plan's factory gate.
- Review's two factory gates: before each push, and the ready pull request.
- Merge's factory gate.
- Any exception a stage names in its `## Does`.
- The skill's own stops, in its [What it does](SKILL.md#what-it-does) and [Stops](SKILL.md#stops).

What each factory gate asks of you is in that stage file's `## Factory gate`, each exception is in
its `## Does`, and the skill's own stops are in its sections; this list only names where they are.

Every stop opens with **Factory gate · <stage>:** (a stage's factory gate) or **Factory cycle stopped:**
(anything else the run needs from you), so you can tell it from other questions in the session.

To pick up a stage file fixed on `main` mid-run, delete `stages-commit` in the run folder.

## Where things land

- Stage outputs: `$FACTORY_RUN_DIR/<owner>/<name>/<issue>-<slug>/`.
- Code: a branch and a pull request, as the stage files say.
