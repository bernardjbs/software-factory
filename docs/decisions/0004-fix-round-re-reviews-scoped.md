# 0004 · Fix-round re-reviews are scoped

- Status: proposed
- Area: Quality
- Issue: https://github.com/bernardjbs/software-factory/issues/11
- Pull request: https://github.com/bernardjbs/software-factory/pull/16

## Context
After every fix round, Review ran all three reviews on the whole pull request again. On pull request
10 the last four rounds changed only wording, in one decision file and one docs page, and the
independent reviewer still read the whole pull request each time (about 100k tokens a pass, by the
issue's estimate). A security review of pages for people to read has little to find beyond a leaked
secret, which gitleaks also checks. On the table: keep full re-reviews, scope them to the round, or
skip them after wording rounds.

## Decision
The first pass is unchanged and always covers the whole pull request. Each pass records the branch
tip it reviewed. After a fix round that follows a pass, the independent reviewer gets its usual
brief with the diff since that tip in place of the whole branch's, plus the earlier findings to
confirm fixed. `/code-review` and `/security-review` are skipped only when that diff changes at
least one path and every path, renames counted at both ends, is on Review's skip list (today
`docs/**/*.md`, except any `CLAUDE.md`). A path joins only with a stated reason it cannot hold code,
configuration or run instructions, ruled by the developer in a reviewed pull request; never because
past reviews found nothing. A secret can sit in any file, so it is left to gitleaks and the
independent reviewer, which run on every round. Each fix-round review records its reviewer, the
paths and the tokens used; a skipped one is recorded as skipped.

## Consequences
A wording round is expected to cost a fraction of a full pass. A problem the changes create
elsewhere in the pull request is now caught only by Check or the developer. The recorded tokens show
where reviews cost most, so the scope and the list are tuned on evidence; a quiet record never
counts as evidence, since a real issue can follow a hundred empty reviews.
