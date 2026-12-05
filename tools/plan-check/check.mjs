// Checks how a plan writes its gates (decision 0006): the table under `## Gates` and one entry for each id.
//
//   node tools/plan-check/check.mjs <plan.md>
//   git show <commit>:tools/plan-check/check.mjs | node --input-type=module - <plan.md>   (as a run calls it)
//
// An entry opens `G<n> must print`, `must contain`, `must exit` or `must show`, then its result: words or a
// code span on that line, or a fenced block after it ("must print nothing" takes none). Then one fenced block
// to run or read; a fenced result comes before it. What a check proves is not judged here.
// Exit 0 and no output when every entry passes, 1 with one line per fault, 2 on bad use.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: check.mjs <plan.md>'); process.exit(2); }
let text;
try { text = readFileSync(file, 'utf8'); } catch (e) { console.error(`cannot read ${file}: ${e.code}`); process.exit(2); }

const faults = [];
const fault = (where, what) => faults.push(where ? `${file}: ${where}: ${what}` : `${file}: ${what}`);

// The Gates part: from its heading to the next `## ` heading, whatever is open.
const lines = text.split('\n');
const start = lines.findIndex(l => /^## Gates\s*$/.test(l));
let part = [];
if (start >= 0) {
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  part = lines.slice(start + 1, end < 0 ? lines.length : end);
}

// The table: the first run of lines starting `|`; its first two lines are the header and the rule.
const tableAt = part.findIndex(l => l.startsWith('|'));
const tableIds = new Set();
if (tableAt < 0) {
  fault('', 'no gates table');
} else {
  let n = tableAt;
  while (n < part.length && part[n].startsWith('|')) n++;
  part.slice(tableAt + 2, n).forEach((row, i) => {
    const cells = row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');
    if (row.includes('\\|') || cells.length !== 2) return fault(`row ${i + 1}`, 'a | in a cell');
    const ids = cells[1].match(/\bG\d+\b/g);
    if (!ids) return fault(`row ${i + 1}`, 'names no id');
    ids.forEach(id => tableIds.add(id));
  });
}

// The entries and their fenced blocks. Only the last block can be left open: a fence takes every line
// until it closes.
const FORMS = ['print', 'contain', 'exit', 'show'];
const FORM = new RegExp(`^must (${FORMS.join('|')})\\b\\s*(.*)$`);
// The one rule that reads a command, not the layout: a command that prints nothing whether it passes
// or fails cannot prove "must print nothing". It covers only the commands listed here.
const SILENT = [/^\s*(test|\[)\s/m, /\bgrep\s+(-\w*q\w*|--silent)\b/, /\bcmp\s+-s\b/, /--quiet\b/];

const entries = [];
let fence = null;   // the open block: { mark, body }
for (const line of part) {
  if (fence) {
    const close = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
    if (close && close[1].startsWith(fence.mark)) fence = null;
    else fence.body.push(line);
    continue;
  }
  const open = line.match(/^ {0,3}(`{3,}|~{3,})/);
  if (open) {
    fence = { mark: open[1], body: [] };
    if (entries.length) entries.at(-1).blocks.push(fence);
    else fault('', 'a block under no id');
    continue;
  }
  const entry = line.match(/^(G\d+)\s+(.*)$/);
  if (entry) entries.push({ id: entry[1], rest: entry[2], blocks: [] });
}

const seen = new Map();
for (const { id, rest, blocks } of entries) {
  seen.set(id, (seen.get(id) || 0) + 1);
  const form = rest.match(FORM);
  if (!form) { fault(id, `does not open with ${FORMS.map(f => `must ${f}`).join(', ').replace(/, (?=[^,]*$)/, ' or ')}`); continue; }
  const [, kind, tail] = form;
  const result = tail.replace(/^:\s*/, '').replace(/:\s*$/, '').trim();
  if (kind === 'print' && result === '`nothing`') fault(id, '"must print nothing" is backticked');

  if (blocks.includes(fence)) fault(id, 'a block that does not close');
  for (const b of blocks) {
    if (b.mark[0] === '`' && b.body.some(l => l.includes(b.mark))) fault(id, 'a fence no longer than a run of backticks inside it');
  }

  if (blocks.length > 2) fault(id, 'more than two blocks');
  else if (!blocks.length) fault(id, 'no block to run or read');
  else if (result && blocks.length === 2) fault(id, 'result given twice');
  else if (!result && blocks.length === 1) fault(id, 'no result');

  if (kind === 'print' && result === 'nothing' && blocks.length === 1) {
    const cmd = blocks[0].body.join('\n');
    if (SILENT.some(re => re.test(cmd))) fault(id, '"must print nothing" over a command that is silent either way; use must exit');
  }
}
for (const id of tableIds) {
  if (!seen.has(id)) fault(id, 'no entry');
  else if (seen.get(id) > 1) fault(id, 'two entries');
}
if (tableAt >= 0) for (const id of seen.keys()) if (!tableIds.has(id)) fault(id, 'not in the table');

if (faults.length) { console.log(faults.join('\n')); process.exit(1); }
