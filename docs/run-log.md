# The run log

- [What it is](#what-it-is)
- [What it records, and what it never records](#what-it-records-and-what-it-never-records)
- [Where the data lives](#where-the-data-lives)
- [Commands](#commands)
- [Causes](#causes)
- [The cost report](#the-cost-report)
- [Install](#install)

## What it is

`runlog` is a small command that the stage files call to record when each stage of a run started
and ended, how it ended, and when a Review fix round began. `runlog <issue> cost` then reads the
session transcripts and works out what each stage cost in tokens, dollars and time. It answers
"where did this run spend its effort?" without anyone keeping notes by hand.

Recording never blocks a run: whatever goes wrong, `runlog` prints a one-line `runlog: ...` message
to stderr and exits 0.

Decision: [0010](decisions/0010-run-log-outside-the-repo-installed-from-main.md).

## What it records, and what it never records

It records counts, times, ids, verdicts and one-line reasons: the issue number, the stage, the
event, its time, the session id, the verdict, a reason of at most 200 characters (first line only),
the cause, the lane and size from Intake, and the stage files' commit.

It never records content: no prompts, replies, code, diffs or transcript text. The cost step reads
timestamps, token counts, model names, message ids and message types from transcripts, and records
none of their content.

## Where the data lives

One SQLite file, `runlog.sqlite`, in the folder named by `FACTORY_RUN_DIR`, beside the run folders.
It is never inside the repo. The project is taken from the `origin` remote, which must be a GitHub
remote.

Transcripts are read from `CLAUDE_CONFIG_DIR`, or the `.claude` folder in the home folder when that
is unset: `projects/*/<session>.jsonl` and `projects/*/<session>/subagents/*.jsonl`. Each event
stores `CLAUDE_CODE_SESSION_ID`, which says which transcripts belong to the run.

## Commands

```
runlog <issue> <stage> start
runlog <issue> <stage> end --verdict accepted|rejected --reason "text" [--cause stage|rule|widened]
runlog <issue> intake end ... --lane small|ambiguous|high-risk --size small|medium|large
runlog <issue> <stage> round <n> --reason "text"
runlog <issue> cost [--attempt <n>]
```

- **Stages:** `intake`, `plan`, `build`, `check`, `review`, `merge`.
- **`start`:** `intake start` opens a new attempt for the issue (and notes the stage files' commit
  when exactly one run folder for the issue, under the project's own folder
  `$FACTORY_RUN_DIR/<owner>/<name>/`, holds a `stages-commit` file). Every other stage's
  `start` opens a window.
- **`end`:** closes the stage's window. `--verdict` and `--reason` say how it ended. Intake adds
  `--lane small|ambiguous|high-risk` and `--size small|medium|large`.
- **`round <n>`:** a fix round (Check or Review) has begun. Events after it, and their windows, carry that round.
- **`cost`:** `runlog cost <issue>` works too. `--attempt <n>` picks an earlier attempt; the default
  is the latest.
- No arguments, `--help` or `-h` print the usage and exit 0.

## Causes

`--cause stage|rule|widened` goes on the developer's rejections: a rejected `plan end` or `merge end`, a
refused push or a change request at Review's `end`, and an `intake end` where the developer disagrees
with Intake's answer or changes its lane. The stage's own rejections at Review (a fix round sent back
by a reviewer, the cap, a leak `gitleaks` reports) carry no cause.

- `stage`: the stage did its work badly.
- `rule`: the stage files lacked a rule.
- `widened`: the developer widened the issue.

`stage` and `rule` count against the stage; `widened` does not. The session suggests the cause and
the developer confirms it. Only a rejected `plan end` or `merge end` without a cause is warned about;
it is still recorded, never blocked. Elsewhere a missing cause is recorded without a warning.

## The cost report

`runlog <issue> cost` rebuilds the windows from the events every time, so it can be re-run after a
price change. It writes windows, tokens and dollars per model, agent and waiting time, and the run's
size, into the database, and prints a report with one line per window:

```
plan pass 1 round 0: agent 15m0s, waiting 15m0s, 3300 tokens, $0.03
```

- **Window:** from a stage's `start` to its next `end`. A stage that runs again (a fix round) has a
  higher pass, and carries the round it ran in. A window that never ended is marked `open`, shows the time it was counted
  to, and carries a warning. It closes at the run's next event (any stage or kind) if there is one,
  else at the last reply in the run's sessions, else (no reply after its start) at its own start:
  `<stage> pass <n> has no end: counted to <time>, the run's next event`, `..., the last reply in
  the run's sessions` or `..., its own start (nothing came after it)`.
- **Tokens:** each reply in a window is counted once, including the replies of subagents. Replies
  outside every window are left out.
- **Waiting time:** the gap from the agent's last reply to the developer's next message. The rest of
  the window is agent time.
- **Prices:** from `prices.json`, which carries the date it was checked. A model with no price is
  reported as unpriced, never guessed.
- **Run size:** replies, developer messages, compactions and the peak context, counted inside the
  windows.

## Install

`runlog` runs from an installed copy of `main`, never from a branch, so a run cannot log with code
it is changing. It is built with `bun`, which must be installed. From inside the repo:

```
bash tools/runlog/install.sh
```

It refuses (exit 1, one line saying why) unless the branch is `main`, the tree is clean and `HEAD`
equals `origin/main` after a `git fetch`. It installs to `$HOME/.local/bin`, or to `RUNLOG_BIN_DIR`
when that is set, creating the folder, and warns when the folder is not on `PATH`. Run it again after
`main` changes.
