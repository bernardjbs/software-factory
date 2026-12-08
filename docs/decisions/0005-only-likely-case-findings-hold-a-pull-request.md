# 0005 · Only likely-case findings hold a pull request

- Status: proposed
- Area: Quality
- Issue: none (the developer's own change, after issue 19's review pass 2), https://github.com/bernardjbs/software-factory/issues/34
- Pull request: https://github.com/bernardjbs/software-factory/pull/21, https://github.com/bernardjbs/software-factory/pull/22, https://github.com/bernardjbs/software-factory/pull/23, https://github.com/bernardjbs/software-factory/pull/26, https://github.com/bernardjbs/software-factory/pull/28, https://github.com/bernardjbs/software-factory/pull/33, https://github.com/bernardjbs/software-factory/pull/35

## Context
Every reviewer finding went back to Build as a fix round, whatever its kind, and every round spends
one of the 3 the cap allows. Rule text always has one more edge case, so reviews kept finding
something: rounds went to wording and to cases that need an event to happen. And a fix round checked
its new text only for the kind of problem it was fixing, so a fix could contradict another line and
only the next review would see it. On the table: keep every finding blocking, raise the cap, or sort
findings by kind and let only some hold the pull request.

## Decision
Each finding is labelled likely case (it changes what the change does, or what a check or test
proves, in a case shown to happen), event (real only once something happens, which it names) or
cosmetic; a likely case is shown: the reviewer, or the runner raising it, runs a test, a command or
a reproduction against the branch with a real input (one the project has, such as its code, data,
examples or a run's plan, or one a real caller's code lets in; a form a stage file's wording allows
counts only when a stage file, the plan template or a plan uses it), and one argued only from an
input written for the review is an event (applying that test is not lowering a label). A wording
fault in a stage file is shown by a run record where a run misread it, or by two stage texts that
say opposite things, both quoted; a possible misreading alone is an event. Reviewers label their own
findings; a finding that fits two takes the higher, every `/security-review` finding is a likely
case, and the runner may raise a label but never lower one. Only likely-case findings go back as a
change request; the reviews pass when none is left and the security review has run and found
nothing, or as the cap path below says. The rest are recorded, labelled, as "not fixed: for the
developer", in `review.md` and the pull request. A fix round also checks its new text against the
rest of each file it changes, every file that names or uses it and every file a search for its
changed terms finds, fixing a contradiction in its own files and noting one elsewhere for Review; it
runs no tidy-up, only a re-wrap of text. After 3 rounds, if every point Check proves held and no
`/security-review` finding is left, one last round fixes the likely cases whose fix is known and the
rest are recorded, or, if none has a known fix, all are recorded and no last round is sent; after a
last round the other reviews record what they find. Either way the security review then runs, as
decision [0009](0009-the-security-review-runs-once-on-the-final-pull-request.md) says, and the
reviews pass unless it finds something. Otherwise the developer decides at the cap: more rounds, a
changed issue, or the run dropped.

## Consequences
Rounds go to defects a run will meet, so the cap is spent where it matters. An event or cosmetic
finding reaches the developer at the factory gate, unfixed; a likely case wrongly labelled lower
would too, which is why the reviewer labels and the runner can only raise. The contradiction check
costs one read of the files a fix touches, and a search of its changed terms, before each fix-round
commit. Amended after issue 19's fix round 3: `/code-review`'s agent labelled 9 of 10 findings
likely case, so the label now needs a named run; a tidy-up that widened a fix there caused the next
pass's main finding. Amended after issue 19 merged (six rounds): tidy-up edits caused 6 of its 21
likely-case findings, 5 of them on fix rounds, at about 190k tokens a round, so fix rounds run none;
and each round past the cap found new edge cases in rule text, so 3 rounds are followed by one last
round for known fixes. Amended after issue 24 merged: in issues 19 and 24 every acceptance point
held at the first Check, yet 9 of their 10 rounds came from review findings, because a named run
could be made up; of issue 24's 15 likely-case findings, 7 used an input written for the review and
4 a real one. A likely case is now shown on a real input, as hosted AI review (a verification step,
evidence for each claim) and human review (optional nits) both do; issue 24 would have taken 2
rounds, not 4. Amended after issue 30: the security review runs after the other reviews pass, as
decision 0009 says, so the pass condition and the cap path name it.
