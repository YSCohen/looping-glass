import { shown } from './substring.js';

// Turns linked nodes with ids into plain data for the trie view. Several roots are drawn side by side.
//   kids(x) = [{ node, side, cls, label }], with side 'L', 'M' or 'R' in a ternary search trie
//   item(x) = { label, sub, cls }
export function drawTrie(roots, kids, item) {
  const items = [], links = [];
  let cols = 0, rows = 0;
  const place = (x, row) => {
    const mine = { id: x.id, sub: '', cls: '', row, ...item(x) }, below = kids(x);
    rows = Math.max(rows, row + 1);
    items.push(mine);
    const put = k => { links.push({ a: x.id, b: k.node.id, cls: k.cls ?? '', label: k.label }); return place(k.node, row + 1); };
    if (below.some(k => k.side)) { // the middle link goes straight down
      const by = s => below.find(k => k.side === s);
      if (by('L')) put(by('L'));
      mine.col = by('M') ? put(by('M')) : cols++;
      if (by('R')) put(by('R'));
    } else {
      const at = below.map(put);
      mine.col = at.length ? (at[0] + at.at(-1)) / 2 : cols++;
    }
    return mine.col;
  };
  roots.forEach(x => place(x, 0));
  return { items, links, cols, rows };
}

const KINDS = { put: ['key', 'value'], get: ['key'], delete: ['key'], keysWithPrefix: ['prefix'], longestPrefixOf: ['query'] };
export const trieOps = names => Object.fromEntries(names.map(n => [n, KINDS[n]]));

// One operation per line. A first line "trie she sells" fills the trie before the run.
export function parseTrieOps(text, names) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), start = [], ops = [];
  if (/^trie\b/i.test(lines[0] ?? '')) start.push(...lines.shift().split(/\s+/).slice(1));
  for (const line of lines) {
    const [name, ...args] = line.split(/\s+/), op = names.find(x => x.toLowerCase() === name.toLowerCase());
    if (!op) throw Error(/^trie$/i.test(name) ? 'The trie line has to come first.' : `Can't read the line "${line}". Start it with ${names.join(', ')}.`);
    if (args.length !== KINDS[op].length) throw Error(`Can't read the line "${line}". Write it like this: ${op} ${KINDS[op].map(k => k === 'value' ? '10' : 'shell').join(' ')}`);
    ops.push({ op, args });
  }
  if (!ops.length) throw Error('Enter at least one operation, such as: put shell 10');
  if (ops.length > 40) throw Error('Use at most 40 operations.');
  const keys = [...start, ...ops.filter(o => o.op === 'put').map(o => o.args[0])];
  const odd = [...start, ...ops.flatMap(o => o.args)].find(w => /[^!-~]/.test(w));
  if (odd) throw Error(`"${odd}" has a character that is not in the alphabet used here. Use plain letters, digits and punctuation.`);
  const long = keys.find(k => k.length > 8) ?? ops.find(o => o.args[0].length > 14)?.args[0];
  if (long) throw Error(`"${long}" is too long to draw. Keys can have up to 8 characters.`);
  if (ops.some(o => o.args[1]?.length > 4)) throw Error('Values can have up to 4 characters.');
  if (new Set(keys).size > 10) throw Error('Use at most 10 different keys, so that the trie fits on the screen.');
  return { start, ops };
}

export const quote = c => `'${shown(c)}'`;
export const shells = 'she sells sea shells by the sea shore';
export const putAll = keys => keys.split(' ').map((k, i) => `put ${k} ${i}`).join('\n');
const pickOne = xs => xs[Math.floor(Math.random() * xs.length)];
export function randomTrie(ops) {
  const word = () => Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => pickOne('abcd')).join('');
  const keys = Array.from({ length: 8 }, word);
  return [`trie ${keys.slice(0, 6).join(' ')}`, `put ${keys[6]} 6`, `put ${keys[7]} 7`, `get ${pickOne(keys)}`, ...ops.map(o => `${o} ${o === 'keysWithPrefix' ? pickOne(keys)[0] : o === 'delete' ? pickOne(keys) : pickOne(keys) + word()}`)].join('\n');
}
export const trieInput = extra => ({
  label: 'One operation per line',
  hint: `put with a key and a value, get with a key, ${extra}keysWithPrefix with the start of a key, or longestPrefixOf with any string. A first line such as "trie she sells sea" fills the trie before the run starts. Up to 10 different keys of at most 8 characters.`, rows: 8,
});
