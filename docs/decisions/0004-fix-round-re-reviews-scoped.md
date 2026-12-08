# 0004 · Fix-round re-reviews are scoped

- Status: proposed
- Area: Quality
- Issue: https://github.com/bernardjbs/software-factory/issues/11, https://github.com/bernardjbs/software-factory/issues/17, none (the developer's own change, decision 0009)
- Pull request: https://github.com/bernardjbs/software-factory/pull/16, https://github.com/bernardjbs/software-factory/pull/18, https://github.com/bernardjbs/software-factory/pull/<pull request>

## Context
Review's stage file had all three reviews run on the whole pull request again after every fix round.
On pull request 10 the last four rounds changed only wording, in one decision file and one docs
page; the developer ruled the two Claude reviews skipped for them, and the independent reviewer
still read the whole pull request each time (about 100k tokens a pass, by the issue's estimate). A
security review of pages for people to read has little to find beyond a leaked secret, which
gitleaks also checks. On the table: keep full re-reviews, scope them to the round, or skip them
after wording rounds.

## Decision
The first review pass is unchanged and always covers the whole pull request. Each review pass
records the branch tip it reviewed. After a fix round that follows one, the independent reviewer and
`/code-review` cover the diff since the last review pass's tip: the independent reviewer gets its
usual brief with that diff in place of the whole branch's. `/code-review` is skipped only when every
changed path, renames counted at both ends, is on Review's skip list; when it runs and cannot be
given the range, it runs on the whole pull request. `/security-review` runs on the whole pull
request after the other two pass, as decision
[0009](0009-the-security-review-runs-once-on-the-final-pull-request.md) says. An empty diff, or a
tip lost to a rebase, means a full pass. Either way, the independent reviewer also confirms that the
change requests sent back by the last review pass and since are fixed. A path joins only with a
stated reason it cannot hold code, configuration or run instructions, ruled by the developer in a
reviewed pull request; never because past reviews found nothing. A secret can sit in any file, so it
is left to gitleaks and the independent reviewer, which run on every round. Each fix-round review
records its reviewer, what it covered and the tokens used; a skipped one is recorded as skipped.

## Consequences
A wording round is expected to cost a fraction of a full pass. A problem the changes create
elsewhere in the pull request is now caught only by Check or the developer. The recorded tokens show
where reviews cost most, so the scope and the list are tuned on evidence; a quiet record never
counts as evidence, since a real issue can follow a hundred empty reviews.
