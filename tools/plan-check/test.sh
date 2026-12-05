#!/bin/bash
# Tests the plan checker: bash tools/plan-check/test.sh <empty work folder>
# Writes each plan into the folder and runs check.mjs on it: plans that must pass (the plan template
# among them), one plan for each fault the checker refuses, with the line it must print, and bad use.
set -uo pipefail
src=$(cd "$(dirname "$0")/../.." && pwd)
work=${1:?usage: tools/plan-check/test.sh <empty work folder>}
mkdir -p "$work" && [ -z "$(ls -A "$work")" ] || { echo "work folder must be empty: $work" >&2; exit 2; }
checker=$src/tools/plan-check/check.mjs
out=$work/out.txt

fails=0
ok()  { echo "  ok   $1"; }
bad() { echo "  FAIL $1"; fails=$((fails + 1)); }
run() { node "$checker" "$@" > "$out" 2>&1; }
passes() { local label=$1; shift; if run "$@"; then ok "$label"; else bad "$label"; cat "$out"; fi; }
refuses() {   # $1 label, $2 the line's text after "<file>: ", $3 plan
  local label=$1 want="$3: $2"; run "$3"; local code=$?
  if [ $code -ne 1 ]; then bad "$label (exit $code)"; cat "$out"
  elif grep -qxF -- "$want" "$out"; then ok "$label"
  else bad "$label (said: $(head -1 "$out"))"; fi
}
misused() {   # $1 label, rest: arguments
  local label=$1; shift; run "$@"; local code=$?
  if [ $code -eq 2 ]; then ok "$label"; else bad "$label (exit $code)"; fi
}
plan() {   # $1 name; the Gates part on stdin
  local f=$work/$1.md
  { printf '# Plan: issue 0\n\n## Summary\n\nA few plain sentences.\n\n## Gates\n\n'; cat
    printf '\n## Protected files\n\nNone.\n'; } > "$f"
  echo "$f"
}
one() {   # a one-gate plan: $1 name, $2 the entry and its blocks
  plan "$1" <<EOF
| Point | Check |
|---|---|
| A point | G1: what it shows |

$2
EOF
}

echo "1. plans that pass"
passes "the plan template" "$src/stages/plan-template.md"
f=$(plan every-form <<'EOF'
| Point | Check |
|---|---|
| One check | G1: it prints ok |
| Two checks | G2: the page says so; G3: the file is gone |
| Output over several lines | G4: two lines; G5: a line among timings |
| Output that must be empty | G6: a clean tree; G7: a line holding backticks |

G1 must print `ok`:

```
echo ok
```

G2 must show: the page names the checker
and how a run calls it.

```
docs/factory-cycle.md
```

G3 must exit `1`:

```
test -e no-such-file
```

G4 must print:

```
a
b
```

```
printf 'a\nb\n'
```

G5 must contain:

```
3 passed
```

```
bash run-tests.sh
```

G6 must print nothing:

```
git status --porcelain
```

G7 must print `three backticks`:

````
echo '```'
````
EOF
)
passes "every form, a fenced result, a longer fence" "$f"
f=$(plan headings-in-a-result <<'EOF'
| Point | Check |
|---|---|
| The template parts | G1: their headings; G2: it exits 0 |

G1 must print:

```
## Summary
## Issue
## Gates
```

```
grep '^## ' stages/plan-template.md
```

G2 must exit `0`:

```
true
```
EOF
)
passes "a result holding ## headings" "$f"
f=$work/gates-in-a-block-before.md
{ printf '# Plan: issue 0\n\n## Summary\n\n```\n## Gates\n| not | the table |\n```\n\n'
  sed -n '/^## Gates/,$p' "$work/every-form.md"; } > "$f"
passes "## Gates and a | line in a block before the Gates part" "$f"
f=$work/table-after-entries.md
cat > "$f" <<'EOF'
# Plan: issue 0

## Gates

G1 must print:

```
| a | b |
```

```
cat t
```

| Point | Check |
|---|---|
| A point | G1: a table row |
EOF
passes "a | line in a block inside the Gates part, before the table" "$f"
f=$(one nested-fence 'G1 must print:

````
```
inner
```
````

```
cat f
```')
passes "a shorter fence inside a longer one" "$f"
i=0
for cmd in 'test -e docs/new.md || echo missing' 'git diff --quiet || echo changed' "grep -q 'x' f && printf 'found\n'" \
  'test ! -e old.md || ls old.md' "grep -n '&& test -e' stages/plan.md" $'# not git diff --quiet: it prints nothing either way\ngit status --porcelain' \
  'npm run --silent lint'; do
  i=$((i + 1))
  f=$(one "prints-on-failure-$i" "G1 must print nothing:

\`\`\`
$cmd
\`\`\`")
  passes "\"must print nothing\" over a block that prints: $cmd" "$f"
done

i=0
for cmd in 'cd stages && test ! -e old.md' 'test ! -e a && test ! -e b' $'grep -q x a || echo missing\ntest ! -e old.md' \
  'if ! grep -q x f; then echo missing; fi' $'test -e docs/new.md \\\n  || echo missing' $'test ! -e old.md\necho checked' \
  'test -e x; echo done' 'test -e `cat name`' 'test -e $(cat name)' 'test -e ${DIR}/x' "grep -q it\\'s f"; do
  i=$((i + 1))
  f=$(one "compound-$i" "G1 must print nothing:

\`\`\`
$cmd
\`\`\`")
  passes "\"must print nothing\" over a compound block, left to the AI: $cmd" "$f"
done

echo "2. faults the checker refuses"
f=$(plan no-table <<'EOF'
No table here.
EOF
)
refuses "no gates table" "no gates table" "$f"
for cell in 'grep x | wc -l' 'grep x \| wc -l'; do
  f=$(plan "pipe-${#cell}" <<EOF
| Point | Check |
|---|---|
| A point | G1: $cell |

G1 must print \`1\`:

\`\`\`
grep x f | wc -l
\`\`\`
EOF
)
  refuses "a | in a cell: $cell" "row 1: a | in a cell" "$f"
done
f=$(plan no-id <<'EOF'
| Point | Check |
|---|---|
| A point | G1: it prints ok |
| Another point | it prints ok too |

G1 must print `ok`:

```
echo ok
```
EOF
)
refuses "a row naming no id" "row 2: names no id" "$f"
f=$(plan no-entry <<'EOF'
| Point | Check |
|---|---|
| A point | G1: it prints ok; G2: it exits 0 |

G1 must print `ok`:

```
echo ok
```
EOF
)
refuses "an id with no entry" "G2: no entry" "$f"
f=$(one two-entries 'G1 must print `ok`:

```
echo ok
```

G1 must exit `0`:

```
true
```')
refuses "an id with two entries" "G1: two entries" "$f"
f=$(one not-in-table 'G1 must print `ok`:

```
echo ok
```

G9 must print `ok`:

```
echo ok
```')
refuses "an entry not in the table" "G9: not in the table" "$f"
f=$(one must-give 'G1 must give `ok`:

```
echo ok
```')
refuses "an entry with no form" "G1: does not open with must print, must contain, must exit or must show" "$f"
f=$(one no-result 'G1 must print:

```
echo ok
```')
refuses "no result" "G1: no result" "$f"
f=$(one nothing-backticked 'G1 must print `nothing`:

```
git status --porcelain
```')
refuses "\"must print nothing\" backticked" "G1: \"must print nothing\" is backticked" "$f"
f=$(one inline-and-block 'G1 must print `ok`:

```
ok
```

```
echo ok
```')
refuses "a result inline and in a block" "G1: result given twice" "$f"
f=$(one block-after-nothing 'G1 must print nothing:

```
(no output)
```

```
git status --porcelain
```')
refuses "a result block after \"must print nothing\"" "G1: result given twice" "$f"
f=$(one no-block 'G1 must print `ok`, from echo ok.')
refuses "no block" "G1: no block to run or read" "$f"
f=$(one three-blocks 'G1 must print:

```
input
```

```
ok
```

```
echo ok
```')
refuses "three blocks" "G1: more than two blocks" "$f"
f=$(one unclosed 'G1 must print `ok`:

```
echo ok')
refuses "a block that does not close" "G1: a block that does not close" "$f"
f=$(one short-fence 'G1 must print `three backticks`:

```
echo x ``` y
```')
refuses "a fence no longer than a run inside it" "G1: a fence no longer than a run of backticks inside it" "$f"
i=0
for cmd in 'test ! -e docs/old.md' '[ -e docs/new.md ]' '[[ -e docs/new.md ]]' '! test -e x' \
  "grep -q 'phrase' stages/check.md" "grep -F -q 'phrase' f" 'cmp -s a b' 'cmp --silent a b' 'git diff --quiet' \
  "grep -q 'echo' docs/x.md" "grep -q 'a|b' f" $'# the old page is gone\ntest ! -e docs/old.md' \
  "grep -qF 'phrase' f" "grep -qxF -- 'x' out" "! grep -q 'phrase' f" '! cmp -s a b' '! git diff --quiet' \
  'git -C dir diff --quiet' 'git --no-pager diff --quiet' 'LC_ALL=C grep -q x f' '/usr/bin/test -e x' \
  'test ! -e old.md # gone; really' 'grep --quiet x f' 'grep --silent x f' 'cmp --quiet a b'; do
  i=$((i + 1))
  f=$(one "silent-$i" "G1 must print nothing:

\`\`\`
$cmd
\`\`\`")
  refuses "\"must print nothing\" over: $cmd" "G1: \"must print nothing\" over a command that is silent either way; use must exit" "$f"
done
f=$(one block-under-no-id '```
echo stray
```

G1 must print `ok`:

```
echo ok
```')
refuses "a block under no id" "a block under no id" "$f"

echo "3. bad use"
misused "no plan named"
misused "a plan that does not exist" "$work/no-such-plan.md"

echo
if [ $fails -eq 0 ]; then echo "all passed"; else echo "$fails failed"; exit 1; fi
