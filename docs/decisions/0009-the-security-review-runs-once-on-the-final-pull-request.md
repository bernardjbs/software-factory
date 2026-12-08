# 0009 · The security review runs once, on the final pull request

- Status: proposed
- Area: Security
- Issue: none (the developer's own change, after issue 30's review)
- Pull request: https://github.com/bernardjbs/software-factory/pull/<pull request>

## Context
Review ran `/security-review` in the first review pass and again after every fix round whose paths
were not all on the skip list. Most of its cost is fixed: on issues 27 and 30 each pass cost
79k to 87k tokens, and a fix round's pass cost no less than the first (issue 30: 79,053 for the whole
pull request, 80,579 for a two-line round), since it reviews the whole branch whatever range it is
given. Across those four passes it found nothing. Skipping it on fix rounds that change only Markdown
was considered and set aside: here Markdown holds run instructions (the stage files, `CLAUDE.md`,
skills), and a fix round is where a safety rule could be loosened. On the table: keep a pass per
round, skip it on Markdown-only rounds, or run it once on the final pull request.

## Decision
The independent reviewer and `/code-review` review the draft, scoped after a fix round as decision
[0004](0004-fix-round-re-reviews-scoped.md) says. Once they pass, `/security-review` runs once, on
the whole pull request, before it is marked ready, on every pull request. Its findings go back as a
fix round, as before, and every one is a likely case; after that round's reviews pass, it runs
again on the whole pull request. The reviews pass only when it has found nothing.

## Consequences
One security pass per pull request when it finds nothing, where there was one per review pass, and it
sees exactly what merges, fixes included. A security finding now arrives after the other reviews
have passed, so it costs one more round late in the run. Between the first pass and the end, a leaked
secret is still caught each round by `gitleaks` and the independent reviewer.
