# Decisions

- [What goes here](#what-goes-here)
- [Writing a decision](#writing-a-decision)
- [Replacing a decision](#replacing-a-decision)
- [Amending a decision](#amending-a-decision)
- [Index](#index)

## What goes here

One short Markdown file for each decision that shapes this repo's code, wherever it was made, added in
the pull request that makes it. Every other decision lives in the project plan, outside this
repo. The issue says what was wanted, the pull request says what changed, and the decision file says
what was decided and why it still holds.

A run never decides for me. It proposes a decision in its pull request, with status `proposed`,
flagged at the top of the pull request. Merging the pull request accepts it.

## Writing a decision

Name the file with the next number and a short slug: `<number>-<slug>.md`. Start it with this
header, then three short sections:

```markdown
# <number> · <title>

- Status: proposed | accepted | replaced by [0009](0009-....md)
- Area: <area>
- Issue: https://github.com/bernardjbs/software-factory/issues/<issue>
- Pull request: https://github.com/bernardjbs/software-factory/pull/<pull request>
- Replaces: [0004](0004-....md) (only if it does)

## Context
What forced a choice, and what was on the table.

## Decision
What was chosen.

## Consequences
What this makes easier, and what it makes harder.
```

Write issue and pull request links in full. GitHub links `#12` in issues, pull requests and
comments, but not inside a file in the repo.

Add a line for it to the [index](#index), and link the decision from the docs page of the feature
it is about.

## Replacing a decision

Before proposing a decision, read the index for lines in the same area, and open any that look
related. If the new decision replaces one:

- the new file says `Replaces:` with a link to the old one;
- the old file's status becomes `replaced by` with a link to the new one;
- both index lines are updated.

The old file is never deleted, so the history stays readable.

## Amending a decision

When a later issue changes a decision without replacing it, edit the file and add that issue and its
pull request to the header, after the ones already there, comma-separated:

```markdown
- Issue: https://github.com/bernardjbs/software-factory/issues/<first>, https://github.com/bernardjbs/software-factory/issues/<amending>
- Pull request: https://github.com/bernardjbs/software-factory/pull/<first>, https://github.com/bernardjbs/software-factory/pull/<amending>
```

## Index

Areas: Workflow, Quality, Runtime, Security, Goals. One folder, no subfolders: each file carries its
area, and the index lists the decisions in number order, each with its area. Add an area when a
decision fits none; a decision spanning two carries both.

| # | Decision | Area | Status |
|---|---|---|---|
| [0001](0001-hand-run-folder.md) | Hand-run folder | Security | proposed |
| [0002](0002-stage-files-pinned-per-run.md) | Stage files pinned per run | Security | proposed |
| [0003](0003-factory-gate-and-gate.md) | Factory gate and gate | Workflow | proposed |
| [0004](0004-fix-round-re-reviews-scoped.md) | Fix-round re-reviews are scoped | Quality | proposed |
| [0005](0005-only-likely-case-findings-hold-a-pull-request.md) | Only likely-case findings hold a pull request | Quality | proposed |
| [0006](0006-a-check-with-a-fixed-answer-is-a-script.md) | A check with a fixed answer is a script | Quality | proposed |
| [0007](0007-protected-file-edits-follow-the-plans-list.md) | Protected-file edits follow the plan's list | Security | proposed |
| [0008](0008-plan-finds-its-own-tests.md) | Plan finds its own tests | Quality | proposed |
| [0009](0009-the-security-review-runs-once-on-the-final-pull-request.md) | The security review runs after the other reviews pass | Security | proposed |
| [0010](0010-run-log-outside-the-repo-installed-from-main.md) | The run log lives outside the repo and runs from an installed copy of main | Workflow | proposed |
