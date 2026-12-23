# 0001 · Hand-run folder

- Status: proposed
- Area: Security
- Issue: none: built from the factory-cycle design
- Pull request: https://github.com/bernardjbs/software-factory/pull/4, https://github.com/bernardjbs/software-factory/pull/<this pull request>

## Context
Each stage of the [factory cycle](../factory-cycle.md) writes its output to a file the next stage
reads. Those outputs, plans especially, can hold detail that must not go public, and this repo is
public. Kept inside the repo, one careless commit would publish them.

## Decision
A run's outputs go in a folder outside the repo: `<owner>/<name>/<issue>-<slug>/` under the folder
named by the `FACTORY_RUN_DIR` setting, `<owner>/<name>` being the project's GitHub remote. Projects
sharing one setting never collide, and one run log covers them all. When the setting is unset, the
skill asks for one at the start of the run.
The skill resolves the folder's real path and refuses one that is the repo root or inside the repo.

## Consequences
Stage outputs cannot be committed by accident, since they never sit in the working tree. Each
machine sets the variable once, in a settings file that is not committed, or the developer names a
folder on every run.
