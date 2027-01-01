import { parseKeys } from '../keys.js';
import { stringJava, stringPseudo, stringHelp, stringTools, name } from '../string-sort.js';
import { stringsView } from '../views/strings.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const java = `
public static void sort(String[] a) { //@main
    int n = a.length; //@main.n
    String[] aux = new String[n]; //@main.aux
    sort(a, 0, n-1, 0, aux); //@main.sort
} //@main.end

// sort from a[lo] to a[hi], starting at the dth character
private static void sort(String[] a, int lo, int hi, int d, String[] aux) { //@sort

    // cutoff to insertion sort for small subarrays
    if (hi <= lo + CUTOFF) { //@sort.cutoff
        insertion(a, lo, hi, d); //@sort.insertion
        return; //@sort.return
    }

    // compute frequency counts
    int[] count = new int[R+2]; //@freq.new
    for (int i = lo; i <= hi; i++) { //@freq.for
        int c = charAt(a[i], d); //@freq.char
        count[c+2]++; //@freq
    }

    // transform counts to indices
    for (int r = 0; r < R+1; r++) //@sum.for
        count[r+1] += count[r]; //@sum

    // distribute
    for (int i = lo; i <= hi; i++) { //@move.for
        int c = charAt(a[i], d); //@move.char
        aux[count[c+1]++] = a[i]; //@move
    }

    // copy back
    for (int i = lo; i <= hi; i++) //@copy.for
        a[i] = aux[i - lo]; //@copy


    // recursively sort for each character (excludes sentinel -1)
    for (int r = 0; r < R; r++) //@rec.for
        sort(a, lo + count[r], lo + count[r+1] - 1, d+1, aux); //@rec
}
${stringJava
    .replace('// return the dth character of s, -1 if d = length of s', '// return dth character of s, -1 if d = length of string')
    .replace('// sort from a[lo] to a[hi], starting at the dth character', '// insertion sort a[lo..hi], starting at dth character')
    .replace('    assert v.substring', '    // assert v.substring')}`;

const pseudo = `
sort(a): //@main
    n ← length of a //@main.n
    aux ← new array of n //@main.aux
    sort(a, 0, n-1, 0, aux) //@main.sort
    done //@main.end

// sort from a[lo] to a[hi], starting at the dth character
sort(a, lo, hi, d, aux): //@sort

    // cutoff to insertion sort for small subarrays
    if hi ≤ lo + CUTOFF: //@sort.cutoff
        insertion(a, lo, hi, d) //@sort.insertion
        stop //@sort.return

    // compute frequency counts
    count ← new array of R + 2 zeros //@freq.new
    for i from lo to hi: //@freq.for
        c ← character d of a[i], or -1 if past the end //@freq.char
        add 1 to count[c+2] //@freq

    // turn counts into starting positions
    for r from 0 to R: //@sum.for
        count[r+1] ← count[r+1] + count[r] //@sum

    // distribute
    for i from lo to hi: //@move.for
        c ← character d of a[i], or -1 if past the end //@move.char
        aux[count[c+1]] ← a[i], then add 1 to count[c+1] //@move

    // copy back
    for i from lo to hi: //@copy.for
        a[i] ← aux[i - lo] //@copy

    // sort the strings of each character (but not the ones that ended)
    for r from 0 to R - 1: //@rec.for
        sort(a, lo + count[r], lo + count[r+1] - 1, d+1, aux) //@rec
${stringPseudo}`;

const help = {
  'main': 'Sorts the array of strings.',
  'main.n': 'The number of strings.',
  'main.aux': 'Key-indexed counting needs a second array. It is created once and reused by every call.',
  'main.sort': 'Sort the whole array, starting from character 0.',
  'main.end': 'The array is in ascending order.',
  'sort': 'Sorts `a[lo..hi]`. All of these strings already agree on their first `d` characters.',
  'sort.cutoff': 'Every call creates and scans a large count array, which is a waste for a few strings. Small subarrays go to insertion sort. The real `CUTOFF` is 15, which means 16 strings or fewer.',
  'sort.insertion': 'Finish this subarray with insertion sort, comparing from character `d`.',
  'sort.return': 'This subarray is finished.',
  'freq.new': 'One counter per possible character, one for strings that have ended, and one extra at the start. `R` is 256.',
  'freq.for': 'Look at character `d` of every string in the subarray.',
  'freq.char': 'Read character `d`. It is −1 if the string has already ended.',
  'freq': 'Count character `c` in slot `c+2`. One of the two shifts makes room for −1, and the other makes the next step come out right.',
  'sum.for': 'Go through all the counters from left to right.',
  'sum': 'Running totals. Afterward, `count[c+1]` is the number of strings whose character is smaller than `c`, which is where the first `c` belongs.',
  'move.for': 'Go through the strings from top to bottom. This order is what makes it stable.',
  'move.char': 'Read character `d` again.',
  'move': '`count[c+1]` is the next free position for a string with character `c`. Use it, then move it on by one.',
  'copy.for': 'Copy the whole subarray.',
  'copy': '`aux[]` is filled from position 0, but the subarray starts at `lo`.',
  'rec.for': 'One call for each of the 256 characters, even though most of them have no strings.',
  'rec': 'After the distribution, `count[r]` is where the strings with character `r` start, and `count[r+1]` is where they end. They share that character, so go on to `d+1`.',
  ...stringHelp,
};

function run(words, t, { cutoff }) {
  const a = words.map((k, id) => ({ id, k })), n = a.length, aux = Array(n).fill(null), fin = new Set(), len = Math.max(4, ...words.map(w => w.length));
  let now = { lo: 0, hi: n - 1, d: 0, count: new Map(), chars: [] };
  const moved = new Set(), at = i => now.count.get(i) ?? 0;
  const { W, range, charAt, insertion } = stringTools(a, t, fin);
  const label = c => c < 0 ? '−1' : String.fromCharCode(c);

  t.snapshot = ({ cur = [], ptr = {}, to = [], c = null, slot = 0 } = {}) => ({
    a: [...a], ptr, lo: now.lo, hi: now.hi, d: now.d, len, phase: now.d < 0 ? 'Sorted' : `Character ${now.d}`,
    cls: a.map((_, i) => (fin.has(i) ? 'done' : i < now.lo || i > now.hi ? '' : moved.has(i) ? 'U' : 'E') + (cur.includes(i) ? ' cur' : '')),
    aux: { a: [...aux], d: now.d, lo: 0, hi: n - 1, len, ptr: now.placed ? starts(now.chars.map(x => [label(x), at(x + 1)]), ' →') : {}, cls: aux.map((_, i) => 'E' + (to.includes(i) ? ' cur' : '')) },
    table: {
      cols: now.chars.length ? now.chars.map(label) : ['c'],
      rows: [1, 2].map(q => ({
        name: `count[c+${q}]`, cells: now.chars.length ? now.chars.map(x => at(x + q)) : [''],
        cls: now.chars.length ? now.chars.map(x => c !== null && x + q === c + slot ? 'ex' : '') : [''],
      })),
    },
  });

  function sort(line, enter, lo, hi, d) {
    t.step(line, enter, { cur: Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) });
    const outer = now;
    t.count('calls to sort');
    t.call(null, { fn: 'sort', vars: { lo, hi, d } }, () => {
      now = { lo, hi, d, count: new Map(), chars: [] };
      if (hi <= lo + cutoff) {
        t.step('sort.cutoff', lo === hi ? `${range(lo, hi)} is a single string, so it is within the cutoff.` : `${range(lo, hi)} has ${hi - lo + 1} strings, which is within the cutoff.`);
        insertion(lo, hi, d);
        return;
      }
      const { count } = now;
      now.chars = [...new Set(a.slice(lo, hi + 1).map(x => d < x.k.length ? x.k.charCodeAt(d) : -1))].sort((x, y) => x - y);
      t.step('freq.new', `Sort ${range(lo, hi)} by character ${d}. All the counters start at 0. The table shows only the characters in use.`);
      for (let i = lo; i <= hi; i++) {
        t.set({ i });
        const c = charAt('freq.char', i, d);
        t.set({ c: name(c) });
        count.set(c + 2, at(c + 2) + 1);
        t.step('freq', c < 0 ? `${W(i)} has ended, so its character counts as −1. Add 1 to \`count[−1 + 2]\`.` : `Character ${d} of ${W(i)} is ${name(c)}, so add 1 to \`count[${name(c)} + 2]\`.`, { cur: [i], ptr: { i }, c, slot: 2 });
      }
      let sum = 0;
      for (let r = 0; r <= 257; r++) { sum += at(r); count.set(r, sum); }
      now.placed = true;
      t.set({ i: undefined, c: undefined });
      const [x, y] = now.chars;
      t.step('sum', `Add up the counters, so that \`count[c+1]\` is where the first string with character \`c\` goes. ${name(x)} starts at 0${y === undefined ? '' : `, and ${name(y)} at ${at(y + 1)}`}.`);
      for (let i = lo; i <= hi; i++) {
        t.set({ i });
        const c = charAt('move.char', i, d), to = at(c + 1);
        t.set({ c: name(c) });
        aux[to] = a[i];
        count.set(c + 1, to + 1);
        t.step('move', `The next free position for ${name(c)} is ${to}. Move ${W(i)} there, and add 1 to that counter.`, { cur: [i], ptr: { i }, to: [to], c, slot: 1 });
        moved.add(i);
      }
      for (let i = lo; i <= hi; i++) a[i] = aux[i - lo];
      moved.clear();
      now.placed = false;
      t.set({ i: undefined, c: undefined });
      t.step('copy', `Copy everything back. ${range(lo, hi)} is now in order by character ${d}.`);
      aux.fill(null);
      const ended = now.chars[0] === -1 ? at(0) : 0;
      for (let i = lo; i < lo + ended; i++) fin.add(i);
      const mine = now;
      t.step('rec.for', (ended ? `${ended === 1 ? `${W(lo)} has` : `The first ${ended} strings have`} ended, so ${ended === 1 ? 'it needs' : 'they need'} no more sorting. ` : '')
        + (now.chars.some(c => c >= 0) ? 'Make one call per character. This page skips the calls for characters that no string has.' : 'Nothing is left to sort here.'));
      for (const c of mine.chars.filter(c => c >= 0)) {
        now = mine;
        const [l, h] = [lo + at(c), lo + at(c + 1) - 1];
        t.set({ r: name(c) });
        sort('rec', `${range(l, h)} ${l === h ? 'is the only string' : `are the ${h - l + 1} strings`} with ${name(c)} at character ${d}. Sort from character ${d + 1}.`, l, h, d + 1);
      }
    });
    now = outer;
  }

  t.stack.push({ fn: 'sort', vars: { n } });
  t.step('main.aux', `Create a second array with room for ${n} strings.`);
  sort('main.sort', `Sort all ${n} strings, starting from character 0.`, 0, n - 1, 0);
  now = { lo: 0, hi: n - 1, d: -1, count: new Map(), chars: [] };
  t.step('main.end', `All ${n} strings are in ascending order.`);
}

const letters = () => Array.from({ length: 13 }, () =>
  Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => 'abcd'[Math.floor(Math.random() * 4)]).join('')).join(' ');
const a = stringsView({ name: 'a[]' }), aux = stringsView({ name: 'aux[]', from: s => s.aux }), table = tableView();
const shells = 'she sells seashells by the sea shore the shells she sells are surely seashells';

export default {
  title: 'MSD string sort',
  source: 'https://algs4.cs.princeton.edu/51radix/MSD.java.html',
  section: 'https://algs4.cs.princeton.edu/51radix/',
  file: '51radix/MSD.java',
  java, pseudo, help, run,
  options: [{ key: 'cutoff', label: 'CUTOFF', choices: [[0, '0'], [3, '3'], [15, '15 (real code)']] }],
  helpers: { insertion: true, charAt: false, less: false, exch: false },
  sideBySide: true,
  views: { Both: [a, aux, table], Strings: [a, aux] },
  legend: [['', 'current subarray'], ['U', 'already moved'], ['cmp', 'current'], ['done', 'final place']],
  parse: text => parseKeys(text, { max: 16, len: 12 }).map(String),
  input: { label: 'Strings to sort', hint: '2 to 16 strings of up to 12 characters, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: shells },
    { name: 'Insertion sort at the end (CUTOFF 3)', text: shells, opts: { cutoff: 3 } },
    { name: 'Different first letters', text: 'kiwi plum fig date apple lime mango grape' },
    { name: 'Long shared prefixes', text: 'internet interval interim internal interior interest' },
    { name: 'Each string starts the one before it', text: 'abcde abcd abc ab a' },
    { name: 'All strings equal (worst case)', text: 'aaaa aaaa aaaa aaaa aaaa' },
    { name: 'Random strings', text: letters },
  ],
  notes: {
    title: 'Most-significant-digit-first (MSD) string sort',
    about: 'Puts strings in order without comparing them as a whole. It groups them by their first character, and then sorts each group by the next one.',
    facts: [
      ['Time', 'Between 8n + 3R and about 7wn + 3wR array accesses, for n strings of average length w. For random strings, it reads only about n log n / log R characters.'],
      ['Extra memory', 'O(n + R × depth), because every level of the recursion has its own count array.'],
      ['Stable', 'Yes, because key-indexed counting and this insertion sort both are.'],
    ],
    watch: [
      'It reads only as many characters as it needs. Once a group has a single string, the rest of that string is never read.',
      'The letters beside `aux[]` are the counters. Each one points to where the next string with that character goes, and then moves down by one.',
      'A string that ends counts as −1, which sorts before every character. That puts `sea` before `seashells`.',
      'Every call scans 258 counters, even to sort two strings. That is why the cutoff matters so much here.',
      'Equal strings are the slow case, because every character of them has to be read.',
      'This page starts with `CUTOFF` at 0 so that you can see the counting. With the real value of 15, every demo here would go straight to insertion sort.',
      'LSD string sort starts from the other end. It is simpler, but the strings need the same length, and it always reads all of them. 3-way string quicksort also starts from the front, but needs no counters and no second array.',
    ],
  },
};
