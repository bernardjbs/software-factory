# 0010 · The run log lives outside the repo and runs from an installed copy of main

- Status: proposed
- Area: Workflow
- Issue: none (built from the run log design)
- Pull request: https://github.com/bernardjbs/software-factory/pull/38

## Context
The factory needs a record of each run: when every stage started and ended, how it ended, and what it
cost. The stage files have to call something to write it. Two things were open: where the data lives,
and which copy of the code the stage files run.

The data could sit in the repo or beside the run folders. The code could run from the working tree or
from an installed copy. A run that builds `runlog` itself would then be logging with the code it is
changing.

## Decision
The data lives outside the repo, in `runlog.sqlite` in `FACTORY_RUN_DIR`, beside the run folders. The
repo holds the code and the docs, never a run's records.

`runlog` runs from an installed copy of `main`, built by `tools/runlog/install.sh`, which refuses unless
the branch is `main`, the tree is clean and `HEAD` equals `origin/main`. A run therefore logs with code
that has already been reviewed and merged.

## Consequences
Run records stay private and out of the history, and one database serves every run on the machine. A
change to `runlog` reaches runs only after it merges and the install is run again. Until then the
installed copy is the old one, and a run that needs the change has to wait for it. The installed copy
is a compiled binary, so it needs `bun` to build and the folder it lands in on `PATH`.
