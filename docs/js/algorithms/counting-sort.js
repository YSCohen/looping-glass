import { arrayView } from '../views/array.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const stable = `
// sort a[] of keys between 0 and R-1
public static void sort(int[] a, int R) { //@sort
    int n = a.length; //@sort.n
    int[] count = new int[R+1]; //@sort.count
    int[] aux = new int[n]; //@sort.aux

    // compute frequency counts
    for (int i = 0; i < n; i++) //@freq.for
        count[a[i] + 1]++; //@freq

    // turn counts into starting positions
    for (int r = 0; r < R; r++) //@sum.for
        count[r+1] += count[r]; //@sum

    // move the keys
    for (int i = 0; i < n; i++) //@move.for
        aux[count[a[i]]++] = a[i]; //@move

    // copy back
    for (int i = 0; i < n; i++) //@copy.for
        a[i] = aux[i]; //@copy
} //@sort.end
`;
const bare = `
// sort a[] of keys between 0 and R-1
public static void sort(int[] a, int R) { //@sort
    int n = a.length; //@sort.n
    int[] count = new int[R]; //@sort.count

    // count how often each key appears
    for (int i = 0; i < n; i++) //@freq.for
        count[a[i]]++; //@freq

    // write each key as many times as it appeared
    int i = 0; //@out.i
    for (int r = 0; r < R; r++) //@out.for
        for (int c = 0; c < count[r]; c++) //@out.inner
            a[i++] = r; //@out
} //@sort.end
`;
const stablePseudo = `
sort(a, R): //@sort
    n ← length of a //@sort.n
    count ← new array of R + 1 zeros //@sort.count
    aux ← new array of n //@sort.aux

    // compute frequency counts
    for i from 0 to n - 1: //@freq.for
        add 1 to count[a[i] + 1] //@freq

    // turn counts into starting positions
    for r from 0 to R - 1: //@sum.for
        count[r+1] ← count[r+1] + count[r] //@sum

    // move the keys
    for i from 0 to n - 1: //@move.for
        aux[count[a[i]]] ← a[i], then add 1 to count[a[i]] //@move

    // copy back
    for i from 0 to n - 1: //@copy.for
        a[i] ← aux[i] //@copy
    done //@sort.end
`;
const barePseudo = `
sort(a, R): //@sort
    n ← length of a //@sort.n
    count ← new array of R zeros //@sort.count

    // count how often each key appears
    for i from 0 to n - 1: //@freq.for
        add 1 to count[a[i]] //@freq

    // write each key as many times as it appeared
    i ← 0 //@out.i
    for r from 0 to R - 1: //@out.for
        repeat count[r] times: //@out.inner
            a[i] ← r, i ← i + 1 //@out
    done //@sort.end
`;

const help = records => ({
  'sort': 'Sorts keys that are small whole numbers. Letters work too, because each one stands for a number: a is 0, b is 1, and so on.',
  'sort.n': 'The number of keys.',
  'freq.for': 'Look at every key once.',
  'sort.end': 'The array is in ascending order. No two keys were ever compared.',
  ...(records ? {
    'sort.count': 'One counter per possible key, plus one extra at the start.',
    'sort.aux': 'The keys are sorted into a second array.',
    'freq': 'Count key `r` in slot `r+1`, not in slot `r`. The shift makes the next step come out right.',
    'sum.for': 'Go through the counters from left to right.',
    'sum': 'Running totals. Afterward, `count[r]` is the number of keys smaller than `r`, which is where the first `r` belongs.',
    'move.for': 'Go through the keys from left to right. This order is what makes the sort stable.',
    'move': '`count[a[i]]` is the next free position for this key. Use it, then move it on by one.',
    'copy.for': 'Every position of `a[]` is overwritten.',
    'copy': 'Put the sorted keys back into the original array.',
  } : {
    'sort.count': 'One counter per possible key.',
    'freq': 'The key itself says which counter to use.',
    'out.i': 'The next position to fill.',
    'out.for': 'Go through the possible keys in ascending order.',
    'out.inner': 'A key that never appeared is written zero times.',
    'out': 'Write a new copy of the key. The original items are lost, so this works only for bare numbers with no data attached.',
  }),
});

function run({ keys, R, letters }, t, { records }) {
  const name = r => letters ? String.fromCharCode(97 + r) : String(r), seen = {};
  const a = keys.map((k, id) => {
    seen[k] = (seen[k] ?? 0) + 1;
    return { id, k, label: name(k) + (records ? String(seen[k]).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]) : '') };
  });
  const n = a.length, aux = Array(n).fill(null), count = Array(records ? R + 1 : R).fill(0), moved = new Set(), used = [...new Set(keys)].sort((x, y) => x - y);
  let phase = '', fin = 0, placed = false;
  // The counters of the keys in use, as pointers above aux[]. One of them can lead just past the end.
  const next = past => placed ? starts(used.filter(r => count[r] === n === past).map(r => [name(r), count[r]]), '↓') : {};
  t.snapshot = ({ cur = [], ptr = {}, c = [], cc = [], at = [] } = {}) => ({
    a: [...a], ptr, phase, records,
    cls: a.map((_, i) => cur.includes(i) ? 'ex' : i < fin ? 'done' : moved.has(i) ? 'dim' : ''),
    aux: records && { a: [...aux], ptr: next(false), end: Object.keys(next(true))[0], cls: aux.map((_, i) => at.includes(i) ? 'ex' : '') },
    table: {
      cols: count.map((_, r) => r === R ? 'end' : letters ? `${r} (${name(r)})` : r),
      rows: [{ name: 'count[]', cells: [...count], cls: count.map((_, r) => c.includes(r) ? 'ex' : cc.includes(r) ? 'cmp' : '') }],
    },
  });
  const L = i => '`' + a[i].label + '`';
  t.stack.push({ fn: 'sort', vars: { R, n } });
  t.step('sort.count', `There are ${n} keys, each one of ${R} possible values. Create ${count.length} counters.`);
  phase = 'Count';
  for (let i = 0; i < n; i++) {
    const r = a[i].k, slot = records ? r + 1 : r;
    count[slot]++;
    t.set({ i });
    t.step('freq', records ? `${L(i)} has key ${r}, so add 1 to \`count[${r} + 1]\`.` : `The key is ${name(r)}, so add 1 to \`count[${r}]\`.`, { cur: [i], ptr: { i }, c: [slot] });
  }
  t.set({ i: undefined });
  if (records) {
    phase = 'Add up';
    for (let r = 0; r < R; r++) {
      const was = count[r + 1];
      count[r + 1] += count[r];
      placed = r === R - 1;
      t.set({ r });
      t.step('sum', `\`count[${r + 1}]\` becomes \`${was} + ${count[r]} = ${count[r + 1]}\`. ${r + 1 < R ? `Key ${name(r + 1)} starts at position ${count[r + 1]}.` : 'That is the total number of keys.'}`, { c: [r + 1], cc: [r] });
    }
    t.set({ r: undefined });
    phase = 'Move';
    for (let i = 0; i < n; i++) {
      const r = a[i].k, to = count[r]++;
      aux[to] = a[i];
      t.set({ i });
      t.step('move', `The next free position for ${name(r)} is ${to}. Move ${L(i)} there, and add 1 to \`count[${r}]\`.`, { cur: [i], ptr: { i }, c: [r], at: [to] });
      moved.add(i);
    }
    moved.clear();
    placed = false;
    for (let i = 0; i < n; i++) a[i] = aux[i];
    fin = n;
    phase = 'Copy back';
    t.set({ i: undefined });
    t.step('copy', 'Copy all the keys back into `a[]`.');
  } else {
    phase = 'Write out';
    a.forEach((x, i) => moved.add(i));
    let i = 0;
    for (let r = 0; r < R; r++) {
      t.set({ r, i });
      if (!count[r]) t.step('out.inner', `Key ${name(r)} never appeared, so write nothing.`, { cc: [r] });
      for (let c = 0; c < count[r]; c++) {
        a[i] = { id: n + i, k: r, label: name(r) };
        fin = i + 1;
        t.set({ i: i + 1 });
        t.step('out', `Write ${name(r)} at position ${i}. That is copy ${c + 1} of ${count[r]}.`, { cur: [i], ptr: { i }, cc: [r] });
        i++;
      }
    }
  }
  phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order, without a single compare.${records ? ' Equal keys kept their order: the small numbers still go up.' : ''}`);
}

function parse(text) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean);
  if (w.length < 2 || w.length > 20) throw Error('Enter 2 to 20 keys, separated by spaces.');
  const letters = w.every(x => /^[a-j]$/.test(x));
  if (!letters && !w.every(x => /^\d+$/.test(x) && +x <= 11)) throw Error('Use either letters from a to j, or whole numbers from 0 to 11.');
  const keys = w.map(x => letters ? x.charCodeAt(0) - 97 : +x);
  return { keys, letters, R: Math.max(...keys) + 1 };
}

const a = arrayView({ name: 'a[]', above: i => i }), table = tableView();
const aux = arrayView({ name: 'aux[]', above: i => i, from: s => s.aux });

export default {
  title: 'Counting sort',
  source: null, file: null,
  java: o => o.records ? stable : bare, pseudo: o => o.records ? stablePseudo : barePseudo, help: o => help(o.records), run, parse,
  options: [{ key: 'records', label: 'Version', choices: [[true, 'Key-indexed counting'], [false, 'Bare numbers']] }],
  helpers: {},
  views: { Arrays: [a, table, aux] },
  legend: [['', 'key'], ['ex', 'current'], ['dim', 'already used'], ['cmp', 'counter being read'], ['done', 'final place']],
  input: { label: 'Keys to sort', hint: '2 to 20 keys: letters from a to j, or whole numbers from 0 to 11.' },
  demos: [
    { name: 'Letters', text: 'b e a c b a e b d a c b', opts: { records: true } },
    { name: 'Bare numbers, one value unused', text: '4 1 0 4 2 1 4 0 1', opts: { records: false } },
    { name: 'Two different keys', text: '1 0 1 1 0 0 1 0 1 0', opts: { records: true } },
    { name: 'Mostly unused values', text: '11 0 11 5 0 11', opts: { records: true } },
    { name: 'Random letters', text: () => Array.from({ length: 14 }, () => 'abcdef'[Math.floor(Math.random() * 6)]).join(' '), opts: { records: true } },
  ],
  notes: {
    about: 'Puts keys in order when there are only a few possible values. It counts how often each value appears, and works out from the counts where every key has to go.',
    facts: [
      ['Time', 'O(n + R) for n keys with R possible values. It is the same for every input of that size.'],
      ['Extra memory', 'O(n + R). The bare-numbers version needs only O(R).'],
      ['Stable', 'Key-indexed counting is. The bare-numbers version has no items to keep in order.'],
    ],
    watch: [
      'It never compares two keys, so the n log n lower bound for comparison sorts does not apply.',
      'The pointers above `aux[]` are the counters. Each one leads to where the next copy of that key goes, and then moves on by one.',
      'The small numbers tell equal keys apart. They still go up at the end, which is what stable means.',
      'It is only a good idea when R is not much larger than n. Every possible value costs a counter, even if it never appears.',
      'This is the building block of LSD and MSD string sort.',
    ],
  },
};
