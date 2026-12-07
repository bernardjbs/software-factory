// Checks how a plan writes its gates (decision 0006): the table under `## Gates` and one entry for each id.
//
//   node tools/plan-check/check.mjs <plan.md>
//   git -C <repo root> show <commit>:tools/plan-check/check.mjs > <run folder>/plan-check.mjs &&
//     node <run folder>/plan-check.mjs <run folder>/plan.md          (as a run calls it, from the pin)
//
// An entry opens `G<n> must print`, `must contain`, `must exit` or `must show`, then its result: words or a
// code span on that line, or a fenced block after it ("must print nothing" takes none). Then one fenced block
// to run or read; a fenced result comes before it. What a check proves is not judged here, except by
// the silent-command rule below, its one judgement.
// Exit 0 and no output when every entry passes, 1 with one line per fault, 2 on bad use.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: check.mjs <plan.md>'); process.exit(2); }
let text;
try { text = readFileSync(file, 'utf8'); } catch (e) { console.error(`cannot read ${file}: ${e.code}`); process.exit(2); }

const faults = [];
const fault = (where, what) => faults.push(where ? `${file}: ${where}: ${what}` : `${file}: ${what}`);

// Fenced blocks: a fence opens on three or more backticks or tildes, and closes on a line of the same
// character at least as long. Every scan below skips what is inside one.
const opens = l => l.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
const closes = (l, mark) => l.match(/^ {0,3}(`{3,}|~{3,})\s*$/)?.[1].startsWith(mark);

// The Gates part: from its heading to the next `## ` heading, both outside a block.
const lines = text.split('\n');
let start = -1, end = lines.length, mark = null;
for (let i = 0; i < lines.length && end === lines.length; i++) {
  if (mark) { if (closes(lines[i], mark)) mark = null; continue; }
  mark = opens(lines[i]) || null;
  if (mark) continue;
  if (start < 0 && /^## Gates\s*$/.test(lines[i])) start = i;
  else if (start >= 0 && /^## /.test(lines[i])) end = i;
}
const part = start < 0 ? [] : lines.slice(start + 1, end);
const fenced = [];   // fenced[i]: part[i] is a fence line or inside a block
mark = null;
for (const l of part) {
  if (mark) { fenced.push(true); if (closes(l, mark)) mark = null; continue; }
  mark = opens(l) || null;
  fenced.push(Boolean(mark));
}

// The table: the first run of lines starting `|`; its first two lines are the header and the rule.
const tableAt = part.findIndex((l, i) => !fenced[i] && l.startsWith('|'));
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
// The one rule that reads a command, not the layout: "must print nothing" cannot fail over a command
// that prints nothing whether it passes or fails. It refuses only a block that is one simple command
// (comments dropped; with its quoted text blanked, no `;`, `&`, `|`, `\`, backtick, parenthesis or brace)
// starting with one of the commands below, after any `VAR=value`, `!` or path. Anything compound is
// left to the AI and the reviewers.
const SILENT = new RegExp('^(\\w+=\\S*\\s+)*(!\\s*)?(\\S*/)?(' + [
  '(test|\\[\\[?)\\s',
  'grep\\s+(-\\S+\\s+)*(-[A-Za-z]*q[A-Za-z]*|--quiet|--silent)\\b',
  'cmp\\s+(-\\S+\\s+)*(-s|--quiet|--silent)\\b',
  'git\\s+(-C\\s+\\S+\\s+|--no-pager\\s+)*diff\\b.*\\s--quiet\\b',
].join('|') + ')');
const silentBlock = body => {
  const cmds = body.map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  if (cmds.length !== 1) return false;
  const bare = cmds[0].replace(/'[^']*'|"(\\.|[^"\\])*"/g, "''").replace(/(^|\s)#.*$/, '').trim();
  return !/[;&|\\`(){}]/.test(bare) && SILENT.test(bare);
};

const entries = [];
let fence = null;   // the open block: { mark, body }
for (const line of part) {
  if (fence) {
    if (closes(line, fence.mark)) fence = null;
    else fence.body.push(line);
    continue;
  }
  const open = opens(line);
  if (open) {
    fence = { mark: open, body: [] };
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
    if (silentBlock(blocks[0].body)) fault(id, '"must print nothing" over a command that is silent either way; use must exit');
  }
}
for (const id of tableIds) {
  if (!seen.has(id)) fault(id, 'no entry');
  else if (seen.get(id) > 1) fault(id, 'two entries');
}
if (tableAt >= 0) for (const id of seen.keys()) if (!tableIds.has(id)) fault(id, 'not in the table');

if (faults.length) { console.log(faults.join('\n')); process.exit(1); }
