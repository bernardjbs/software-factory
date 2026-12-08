# 0009 · The security review runs once, on the final pull request

- Status: proposed
- Area: Security
- Issue: none (the developer's own change, after issue 30's review)
- Pull request: https://github.com/bernardjbs/software-factory/pull/<pull request>

## Context
Review ran `/security-review` in the first review pass and again after every fix round whose paths
were not all on the skip list. Most of its cost is fixed: on issues 27 and 30 each pass cost 79k to
87k tokens, and a fix round's pass cost no less than the first (issue 30: 79,053 for the whole pull
request, 80,579 for a fix round that changed two rule lines, given a range that the merge of `main`
widened to three files). In the one pass given a range (issue 30's), it reviewed the whole branch.
Across those four passes it found nothing. Skipping it on fix rounds that change only Markdown was
considered and set aside: here Markdown holds run instructions (the stage files, `CLAUDE.md`,
skills), and a fix round is where a safety rule could be loosened. On the table: keep a pass per
round, skip it on Markdown-only rounds, or run it once on the final pull request.

## Decision
The independent reviewer and `/code-review` review the draft, scoped after a fix round as decision
[0004](0004-fix-round-re-reviews-scoped.md) says. Once they pass, `/security-review` runs on the
whole pull request, on every pull request, before it is marked ready. Its findings go back as a fix
round, as before, and every one is a likely case. After any later fix round, a reviewer's, its own
or the developer's, it runs again on the whole pull request once the other two pass. The reviews
pass only when it has run on the pull request as it stands and found nothing, at the 3-round cap
too.

## Consequences
One security pass per pull request when nothing sends a round back after it, where there was one per
review pass not skipped by path, and it sees exactly what merges, fixes included. A security problem
added early stays on the branch until the other reviews pass, and a finding costs one more round
late in the run; in a run whose other reviews reach the cap first, a security finding stops the run
for the developer. The first pass takes longer, since the security review follows the other two
rather than running beside them. A leaked secret is still caught each round by `gitleaks` and the
independent reviewer.
