# 0004 · Fix-round re-reviews are scoped

- Status: proposed
- Area: Quality
- Issue: https://github.com/bernardjbs/software-factory/issues/11
- Pull request: https://github.com/bernardjbs/software-factory/pull/16

## Context
After every fix round, Review ran all three reviews on the whole pull request again. On pull request
10 the last two rounds changed only wording in one decision file, and the independent reviewer still
used about 100k tokens a pass; a security review of pages for people to read cannot find a
vulnerability. On the table: keep full re-reviews, scope them to the round, or skip them after
wording rounds.

## Decision
The first pass is unchanged. After a fix round, the independent reviewer's brief is the round's
commits plus the earlier findings to confirm fixed. `/code-review` and `/security-review` are
skipped only when every file the round changed is on Review's skip list (today `docs/**`). A path
joins only with a stated reason it cannot hold code, configuration, secrets or run instructions,
ruled by the developer in a reviewed pull request; never because past reviews found nothing. Each
fix-round review records its reviewer, the paths the round changed and the tokens used.

## Consequences
A wording round costs a fraction of a full pass. A problem a round creates outside its own commits
is now caught only by the first pass or the developer. The recorded tokens show where reviews cost
most, so the scope and the list are tuned on evidence; a quiet record never counts as evidence,
since a real issue can follow a hundred empty reviews.
