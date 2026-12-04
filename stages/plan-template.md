# Plan template

The fixed layout for `plan.md` in the run folder. Plan fills it in; what goes in each part is in
[`plan.md`](plan.md).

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

In a few plain sentences: what is wrong, what will change, and how it is proved.

## Issue

#<issue>, <title>. Lane: <the confirmed lane, from `intake.md`>.

## Gates

| Point, in plain words | Check that proves it |
|---|---|
| <a "Done when" point> | <the check> |

## Protected files

Each file from `stages/protected-files.md` the issue asks to change.

## Approach

The approach, the files it touches and the existing code it reuses.

## Tests

The tests that already cover the changed files, then each test to write.

## Commands

Full test suite: <command>. Types: <command>. Lint: <command>.

## Decisions and docs

Each decision file proposed, and the docs page updated.

## Proof on the real path

How the work is proved on the real path.

## Verdict

The developer's verdict and its reason.
