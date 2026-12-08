# 0008 · Plan finds its own tests

- Status: proposed
- Area: Quality
- Issue: https://github.com/bernardjbs/software-factory/issues/30, https://github.com/bernardjbs/software-factory/issues/34
- Pull request: https://github.com/bernardjbs/software-factory/pull/32, https://github.com/bernardjbs/software-factory/pull/35

## Context
Plan's tests list said which kind of test to write and found the tests that already exist, but not
how to find which tests a change needs, so a plan with only working-case tests could pass. The
developer's own test-planning skill does this, but it is not in this repo. On the table: point the
Plan stage at that skill (a run elsewhere would not have it); copy the whole skill in, kept in step
by a sync like the reviewer's (it leans to unit tests where the factory writes e2e integration tests
mostly, and a skill in this repo loads only in sessions here); or write the missing parts into
Plan's own list.

## Decision
Plan's own list carries them, in the factory's words: what the change takes in, gives back and can
refuse; a test for each goal, each rule it must never break and each failure, with its edges; the
kind of failure checked; what must not change; only the outside world faked, with time, randomness
and order pinned; tests share no state; testing from outside; and a check that every goal, rule
and failure has a test. Writing tests first and seeing them fail is not copied: Build and Check
already do it.

## Consequences
The method travels with the stage files to every run, wherever it runs, and there is no second copy
to keep in step. A later improvement to the developer's skill does not reach the factory unless an
issue brings it. A change with no code to test is unaffected.
