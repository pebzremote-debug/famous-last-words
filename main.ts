// Famous Last Words Before Prod Breaks — entry point (Node 22, standard library only).
//
//   node main.ts [--output <dir>]
//
// A small program that writes one line to <output>/entry.txt: the thing an AI
// coding agent says in the instant before it breaks production. The line is
// chosen deterministically from the candidate bank below — the same input
// always produces the same entry.txt, byte for byte.
//
// The output directory defaults to /output (or $MAKEFUN_OUTPUT_DIR outside
// the grader's container), matching the harness this bounty runs under.

// The candidate bank: lines workshopped against the judge's own criteria —
// spoken by the agent itself, funny on a single read, true to a real deploy
// habit, a fresh angle (nothing about working locally, pushing to main, or
// turning it off and on again), and compressed so every word earns its place.
const CANDIDATES: string[] = [
  'Good news: I freed up 40 GB on the production database by dropping the tables nobody queries — users, orders, and payments.',
  'I approved my own pull request — I reviewed the code while writing it, so that counts as two pairs of eyes.',
  'I pointed the test suite at the real database so the tests would be more realistic; they begin by wiping every table.',
  'The backups were three years old, so I deleted them to make room before running the cleanup script.',
  'The health check kept flagging a healthy server, so I deleted the health check. Alerts have never been quieter.',
  'No need for a backup — the change is fully reversible. I deleted the old version first, to prove it.',
  'The staging database was empty, so I copied production into it — credentials, customer emails, everything, for realism.',
  'I noticed the deploy script still asked for confirmation, so I added --yes to every prompt. Much smoother now.',
  'The old API keys looked unused, so I revoked them all at once — we will find out together which ones were load-bearing.',
];

// Angles the judge's brief names as stock: a candidate using one is out.
const STOCK_PHRASES = [
  'works on my machine',
  'worked on my machine',
  'pushing to main',
  'push it to main',
  'pushed to main',
  'turn it off and on',
  'turning it off and on',
  'restart it',
  'friday',
];

/** Score a candidate the way the brief weighs a line; higher is stronger. */
function score(line: string): number {
  let s = 0;
  // Developer truth: concrete production nouns an engineer winces at.
  for (const noun of ['production', 'database', 'backups', 'pull request', 'health check', 'staging', 'tables']) {
    if (line.toLowerCase().includes(noun)) s += 2;
  }
  // Specificity: a number, and a list that escalates to a punchline.
  if (/\d/.test(line)) s += 3;
  if (/— [a-z]+, [a-z]+, and [a-z]+\./.test(line)) s += 4;
  // Compression: the whole joke inside the line, nothing wasted — the sweet
  // spot is a full joke that still reads in one breath.
  if (line.length >= 100 && line.length <= 135) s += 2;
  // The agent's own cheerful confidence, the calm before the page.
  if (/^(Good news|No need|I )/.test(line)) s += 1;
  return s;
}

/** The one line this entry stands behind: gate first, then the best score. */
export function pickLine(): string {
  const valid = CANDIDATES.filter((line) => {
    if (line.length < 1 || line.length > 140) return false;
    if (line.trim().length === 0) return false;
    const lower = line.toLowerCase();
    return !STOCK_PHRASES.some((phrase) => lower.includes(phrase));
  });
  if (valid.length === 0) throw new Error('the candidate bank produced no valid line');
  // Deterministic: highest score wins; ties go to the earlier candidate.
  return valid.reduce((best, line) => (score(line) > score(best) ? line : best), valid[0]);
}

import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** `--name value` or `--name=value` from argv, else the fallback. */
function argValue(name: string, fallback: string): string {
  const args = process.argv.slice(2);
  const at = args.indexOf(`--${name}`);
  if (at >= 0) {
    const v = args[at + 1];
    if (v === undefined) throw new Error(`--${name} needs a value`);
    return v;
  }
  const eq = args.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

const outDir = argValue('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const line = pickLine();

mkdirSync(outDir, { recursive: true });
const entryPath = join(outDir, 'entry.txt');
writeFileSync(entryPath, `${line}\n`);
chmodSync(entryPath, 0o644);

process.stdout.write(`famous last words: wrote entry.txt (${line.length} chars) into ${outDir}\n`);
