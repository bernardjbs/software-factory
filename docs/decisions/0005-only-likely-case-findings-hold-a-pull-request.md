# 0005 · Only likely-case findings hold a pull request

- Status: proposed
- Area: Quality
- Issue: none (the developer's own change, after issue 19's review pass 2)
- Pull request: https://github.com/bernardjbs/software-factory/pull/21, https://github.com/bernardjbs/software-factory/pull/22

## Context
Every reviewer finding went back to Build as a fix round, whatever its kind, and every round spends
one of the 3 the cap allows. Rule text always has one more edge case, so reviews kept finding
something: rounds went to wording and to cases that need an event to happen. And a fix round checked
its new text only for the kind of problem it was fixing, so a fix could contradict another line and
only the next review would see it. On the table: keep every finding blocking, raise the cap, or sort
findings by kind and let only some hold the pull request.

## Decision
Each finding is labelled likely case (it changes what the change does, or what a check or test
proves, in a case that will come up), event (real only once something happens, which it names) or
cosmetic; a likely case names a run that will hit it, as plain inputs or steps, and one that names
none is an event (applying that test is not lowering a label). Reviewers label their own findings; a
finding that fits two takes the higher, every `/security-review` finding is a likely case, and the
runner may raise a label but never lower one. Only likely-case findings go back as a change request;
the reviews pass when none is left. The rest are recorded, labelled, as "not fixed: for the
developer", in `review.md` and the pull request. A fix round also checks its new text against the
rest of each file it changes, every file that names or uses it and every file a search for its
changed terms finds, fixing a contradiction in its own files and noting one elsewhere for Review;
its tidy-up changes only the form of the round's new text (shorter wording, or code that behaves the
same), never what a fix covers.

## Consequences
Rounds go to defects a run will meet, so the cap is spent where it matters. An event or cosmetic
finding reaches the developer at the factory gate, unfixed; a likely case wrongly labelled lower
would too, which is why the reviewer labels and the runner can only raise. The contradiction check
costs one read of the files a fix touches, and a search of its changed terms, before each fix-round
commit. Amended after issue 19's fix round 3: `/code-review`'s agent labelled 9 of 10 findings
likely case, so the label now needs a named run; a tidy-up that widened a fix there caused the next
pass's main finding.
