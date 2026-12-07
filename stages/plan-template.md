# Plan template

The fixed layout for the run's `plan.md`, in the run folder. Plan fills it in; what goes in each
part is in `stages/plan.md`. Replace each `<…>` with its text. The backticks round a placeholder are
there so GitHub shows it: keep them only round text that must match exactly (a command, its
output, an exit code).

- [Summary](#summary)
- [Issue](#issue)
- [Gates](#gates)
- [Protected files](#protected-files)
- [Approach](#approach)
- [Tests](#tests)
- [Commands](#commands)
- [Decisions and docs](#decisions-and-docs)
- [Proof on the real path](#proof-on-the-real-path)
- [Verdict](#verdict)

## Summary

A few plain sentences.

## Issue

`#<issue>`, `<title>`. Lane: `<the confirmed lane, from intake.md>`.

## Gates

| Point | Check that proves it |
|---|---|
| `<a "Done when" point>` | G1: `<what the check shows>` |
| `<a point with two checks>` | G2: `<what the first shows>`; G3: `<what the second shows>` |
| `<a point whose check prints several lines>` | G4: `<what the check shows>` |

G1 must print `<the result>`:

```
<the command to run>
```

G2 must show `<what the reading shows>`:

```
<what to read>
```

G3 must exit `<the exit code>`:

```
<the command to run>
```

G4 must print:

```
<the result, over several lines>
```

```
<the command to run>
```

One entry for each id. Where the output changes between runs, such as timings, write "must contain"
in place of "must print"; where the command prints nothing, write "must print nothing", with no
result. A command that prints nothing whether it passes or fails (`test`, `grep -q`,
`git diff --quiet`) proves nothing there: write "must exit" instead.

## Protected files

Each file from `stages/protected-files.md` the issue asks to change.

## Approach

The approach, the files it touches and the existing code it reuses.

## Tests

The tests that already cover the changed files, then each test to write: e2e integration tests
mostly, unit tests only for pure logic, as `stages/plan.md` describes.

## Commands

Full test suite: `<command>`. Types: `<command>`. Lint: `<command>`.

## Decisions and docs

Each decision file proposed, and the docs page updated.

## Proof on the real path

How the work is proved on the real path.

## Verdict

The developer's verdict and its reason.
