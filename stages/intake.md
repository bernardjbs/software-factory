# Intake

- [Does](#does)
- [Produces](#produces)
- [Factory gate](#factory-gate)
- [Run log](#run-log)

## Does

- Take only issues the developer wrote or labelled `ready`. Any other issue: stop and say why.
- Answer one of:
  - **go**;
  - **needs info**: draft an issue comment asking the author what is missing; it is posted only at
    the factory gate, on the developer's word;
  - **reject**: say why;
  - **too big**: propose a split into smaller issues.
- Guess the size: small, medium or large.
- Suggest a lane:
  - **High risk** if it touches login, money, personal data or deleting data;
  - **Small** if it is clear what done is;
  - otherwise **Ambiguous**.

## Produces

`intake.md` in the run folder (its path is given to you): the issue number and title, the answer
(go, needs info, reject or too big) with its reason, the size, the suggested lane with its reason,
and the lane the developer confirmed.

## Factory gate

Stop and show the developer the answer, the size, the suggested lane and any drafted comment.
On a go, the developer confirms the lane by giving the issue its lane label (`lane: small`,
`lane: ambiguous` or `lane: high risk`), changing it if need be. Read the label back
(`gh issue view <issue> --json labels`) and write the confirmed lane to `intake.md`; with no lane
label or more than one, stop and ask.
On any other answer the run ends at this factory gate, with no lane. Post a drafted comment only on the
developer's word; a proposed split is the developer's to make.

If the confirmed lane is High risk, the issue keeps its `lane: high risk` label and the run ends: it
is done in the developer's own session until Check and Review both reach level 3 on that project.
Only a "go" with a lane other than High risk goes on to Plan.

## Run log

Only if the project's `CLAUDE.md` names a run-log command (`runlog` below stands for it):

- At the start: `runlog <issue> intake start`
- At the factory gate, once. `accepted` when the run goes on to Plan (a go in a lane other than High risk,
  whether the developer kept Intake's lane or changed it), with the confirmed lane and Intake's
  size:
  `runlog <issue> intake end --verdict accepted --lane small|ambiguous|high-risk --size small|medium|large`
- `rejected` when the run stops here (not taken, since the developer neither wrote nor labelled it
  `ready`; needs info; reject; too big; or a High risk lane), with the answer in `--reason`:
  `runlog <issue> intake end --verdict rejected --reason "..."`
- `--cause stage|rule|widened` is added to `intake end` when the developer disagrees with Intake's answer
  or changes its lane. The session suggests the cause and the developer confirms it.
