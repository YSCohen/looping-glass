import { stringsView } from '../views/strings.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const java = `
public static void sort(String[] a, int w) { //@sort
    int n = a.length; //@sort.n
    int R = 256;   // extend ASCII alphabet size //@sort.R
    String[] aux = new String[n]; //@sort.aux

    for (int d = w-1; d >= 0; d--) { //@sort.for
        // sort by key-indexed counting on dth character

        // compute frequency counts
        int[] count = new int[R+1]; //@freq.new
        for (int i = 0; i < n; i++) //@freq.for
            count[a[i].charAt(d) + 1]++; //@freq

        // compute cumulates
        for (int r = 0; r < R; r++) //@sum.for
            count[r+1] += count[r]; //@sum

        // move data
        for (int i = 0; i < n; i++) //@move.for
            aux[count[a[i].charAt(d)]++] = a[i]; //@move

        // copy back
        for (int i = 0; i < n; i++) //@copy.for
            a[i] = aux[i]; //@copy
    }
} //@sort.end
`;
const pseudo = `
sort(a, w): //@sort
    n ← length of a //@sort.n
    R ← 256 //@sort.R
    aux ← new array of n //@sort.aux

    for d from w - 1 down to 0: //@sort.for
        // sort by key-indexed counting on character d

        // compute frequency counts
        count ← new array of R + 1 zeros //@freq.new
        for i from 0 to n - 1: //@freq.for
            add 1 to count[character d of a[i], plus 1] //@freq

        // compute running totals
        for r from 0 to R - 1: //@sum.for
            count[r+1] ← count[r+1] + count[r] //@sum

        // move the strings
        for i from 0 to n - 1: //@move.for
            c ← character d of a[i]; aux[count[c]] ← a[i]; add 1 to count[c] //@move

        // copy back
        for i from 0 to n - 1: //@copy.for
            a[i] ← aux[i] //@copy
    done //@sort.end
`;
const help = {
  'sort': 'Sorts strings that all have the same length, `w`.',
  'sort.n': 'The number of strings.',
  'sort.R': 'The number of possible characters.',
  'sort.aux': 'Key-indexed counting needs a second array. It is created once and reused in every pass.',
  'sort.for': 'One pass per character, from the last one to the first.',
  'freq.new': 'One counter per possible character, plus one extra at the start.',
  'freq.for': 'Look at character `d` of every string.',
  'freq': 'Count character `c` in slot `c+1`, not in slot `c`. The shift makes the next step come out right.',
  'sum.for': 'Go through all the counters from left to right.',
  'sum': 'Running totals. Afterward, `count[c]` is the number of strings whose character is smaller than `c`, which is where the first `c` belongs.',
  'move.for': 'Go through the strings from top to bottom. This order is what makes the pass stable.',
  'move': '`count[c]` is the next free position for a string with character `c`. Use it, then move it on by one.',
  'copy.for': 'Every position of `a[]` is overwritten.',
  'copy': 'The strings are now sorted from character `d` on.',
  'sort.end': 'Every character has been used, so the array is in ascending order.',
};

function run(words, t) {
  const n = words.length, w = words[0].length, a = words.map((k, id) => ({ id, k })), aux = Array(n).fill(null), moved = new Set();
  let phase = '', d = -1, placed = false, count = new Map(), chars = [];
  const at = c => count.get(c) ?? 0;
  t.snapshot = ({ cur = [], to = [], c = null, next = false } = {}) => ({
    a: [...a], phase, d, lo: 0, hi: n - 1, len: w, ptr: cur.length ? { i: cur[0] } : {},
    cls: a.map((_, i) => (moved.has(i) ? 'U' : 'E') + (cur.includes(i) ? ' cur' : '')),
    aux: { a: [...aux], d, lo: 0, hi: n - 1, len: w, ptr: placed ? starts(chars.map(x => [String.fromCharCode(x), at(x)]), ' →') : {}, cls: aux.map((_, i) => 'E' + (to.includes(i) ? ' cur' : '')) },
    table: !chars.length ? { cols: ['c'], rows: ['count[c]', 'count[c+1]'].map(name => ({ name, cells: [''], cls: [''] })) } : {
      cols: chars.map(x => String.fromCharCode(x)),
      rows: [
        { name: 'count[c]', cells: chars.map(at), cls: chars.map(x => x === c && !next ? 'ex' : '') },
        { name: 'count[c+1]', cells: chars.map(x => at(x + 1)), cls: chars.map(x => x === c && next || x + 1 === c && !next ? 'ex' : '') },
      ],
    },
  });
  t.stack.push({ fn: 'sort', vars: { n, w } });
  t.step('sort.aux', `There are ${n} strings of length ${w}, so there will be ${w} pass${w > 1 ? 'es' : ''}.`);
  for (d = w - 1; d >= 0; d--) {
    const code = i => a[i].k.charCodeAt(d), ch = i => `'${a[i].k[d]}'`;
    phase = `Character ${d}`;
    count = new Map();
    chars = [...new Set(a.map((_, i) => code(i)))].sort((x, y) => x - y);
    t.set({ d, i: undefined });
    t.step('freq.new', `Pass ${w - d} of ${w}: sort by character ${d}. All the counters start at 0. The table shows only the characters in use.`);
    for (let i = 0; i < n; i++) {
      count.set(code(i) + 1, at(code(i) + 1) + 1);
      t.set({ i });
      t.step('freq', `Character ${d} of \`${a[i].k}\` is ${ch(i)}, so add 1 to \`count[${ch(i)} + 1]\`.`, { cur: [i], c: code(i), next: true });
    }
    const total = new Map();
    let sum = 0;
    for (let r = 0; r <= 256; r++) { sum += at(r); total.set(r, sum); }
    count = total;
    placed = true;
    t.set({ i: undefined });
    t.step('sum', `Add up the counters, so that \`count[c]\` is where the first string with character \`c\` goes. '${String.fromCharCode(chars[0])}' starts at 0${chars.length > 1 ? `, and '${String.fromCharCode(chars[1])}' at ${at(chars[1])}` : ''}.`);
    for (let i = 0; i < n; i++) {
      const c = code(i), to = at(c);
      aux[to] = a[i];
      count.set(c, to + 1);
      t.set({ i });
      t.step('move', `The next free position for ${ch(i)} is ${to}. Move \`${a[i].k}\` there, and add 1 to \`count[${ch(i)}]\`.`, { cur: [i], to: [to], c });
      moved.add(i);
    }
    for (let i = 0; i < n; i++) a[i] = aux[i];
    moved.clear();
    placed = false;
    t.set({ i: undefined });
    t.step('copy', d ? `Copy everything back. The strings are now in order from character ${d} on.` : 'Copy everything back.');
    aux.fill(null);
  }
  d = -1;
  phase = 'Sorted';
  t.set({ d: undefined });
  t.step('sort.end', `All ${n} strings are in ascending order.`);
}

function parse(text) {
  const w = text.trim().split(/\s+/).filter(Boolean);
  if (w.length < 2 || w.length > 16) throw Error('Enter 2 to 16 strings, separated by spaces.');
  const odd = w.find(x => x.length !== w[0].length);
  if (odd) throw Error(`All the strings need the same length. "${odd}" has ${odd.length}, but "${w[0]}" has ${w[0].length}.`);
  if (w[0].length > 8) throw Error('Use strings of at most 8 characters.');
  if (w.some(x => /[^!-~]/.test(x))) throw Error('Use only plain letters, digits and symbols.');
  return w;
}

const a = stringsView({ name: 'a[]' }), aux = stringsView({ name: 'aux[]', from: s => s.aux }), table = tableView();
export default {
  title: 'LSD string sort',
  source: 'https://algs4.cs.princeton.edu/51radix/LSD.java.html',
  section: 'https://algs4.cs.princeton.edu/51radix/',
  file: '51radix/LSD.java',
  java, pseudo, help, run, parse,
  helpers: {},
  sideBySide: true,
  views: { Both: [a, aux, table], Strings: [a, aux] },
  legend: [['', 'string'], ['U', 'already moved'], ['cmp', 'current']],
  input: { label: 'Strings to sort', hint: '2 to 16 strings of the same length, up to 8 characters, separated by spaces.' },
  demos: [
    { name: 'Three-letter words', text: 'cot tap bat tub cab rat bag cub rag tag cat rub' },
    { name: 'Textbook: license plates', text: '4PGC938 2IYE230 3CIO720 1ICK750 1OHV845 4JZY524 1ICK750 3CIO720 1OHV845 1OHV845 2RLA629 2RLA629 3ATW723' },
    { name: 'Dates', text: '20240131 20231205 20240102 20231225 20240115 20231201' },
    { name: 'Differ only in the first letter', text: 'eat bat hat cat rat mat' },
    { name: 'Random words', text: () => Array.from({ length: 12 }, () => Array.from({ length: 4 }, () => 'abcde'[Math.floor(Math.random() * 5)]).join('')).join(' ') },
  ],
  notes: {
    title: 'Least-significant-digit-first (LSD) string sort',
    about: 'Puts strings of the same length in order without comparing them. It sorts them by their last character, then by the one before it, and so on up to the first.',
    facts: [
      ['Time', 'O(w (n + R)) for n strings of length w over R characters. It is the same for every input of that size.'],
      ['Extra memory', 'O(n + R).'],
      ['Stable', 'Yes, because key-indexed counting is.'],
    ],
    watch: [
      'The letters beside `aux[]` are the counters. Each one points to where the next string with that character goes, and then moves down by one.',
      'Characters before `d` appear faded, because they have not been looked at yet. The strings are in order by the rest.',
      'Each pass has to be stable. When two strings have the same character `d`, the earlier passes already put them in the right order.',
      'It reads every character of every string, even when the first character would settle the order.',
      'All strings need the same length. MSD string sort and 3-way string quicksort don\'t have that limit.',
    ],
  },
};
