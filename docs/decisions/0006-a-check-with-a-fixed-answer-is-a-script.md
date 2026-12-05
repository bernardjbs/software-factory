# 0006 · A check with a fixed answer is a script

- Status: proposed
- Area: Quality
- Issue: none (the developer's own change, after issue 19)
- Pull request: https://github.com/bernardjbs/software-factory/pull/23

## Context
Issue 19 took six fix rounds on how a plan writes its gate entries. Each rule was English that the
AI runner read and applied, and each round's wording opened a new edge case the next review found.
The question had a fixed answer (is this entry shaped right?), yet an AI judged it, differently from
one run to the next, with no test to prove the rule. On the table: keep refining the English, or
move such checks into scripts.

## Decision
A check whose answer is fixed (the same input always has one right answer) is a script, with tests
that show it refusing each bad case and passing a good one. The AI judges only what needs judgement:
whether a check proves its point, whether a case is missing, whether a design fits. Until a check's
script exists, its stage text keeps the rule. Candidates, in no order: a plan's gate entries (one
form, a result only where the form takes one, at most two blocks, closed fences, ids matching the
table); the round's audit file before Check; the round count against the cap; the pull request
description's layout; line length and em dashes; `gitleaks` before a commit.

## Consequences
A script gives one answer, costs no tokens and is proved by its tests; a check it misses shows up as
a missing test, not as a review round. It covers only what it lists, so a new kind of mistake gets
through until a rule and a test are added. Each script is a new file to keep, and a new place a run
can stop.
