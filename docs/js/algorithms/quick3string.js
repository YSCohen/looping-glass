import { parseKeys } from '../keys.js';
import { stringJava, stringPseudo, stringHelp, stringTools, name } from '../string-sort.js';
import { stringsView } from '../views/strings.js';
import { tstView } from '../views/tst.js';

const java = `
public static void sort(String[] a) { //@main
    StdRandom.shuffle(a); //@main.shuffle
    sort(a, 0, a.length-1, 0); //@main.sort
    assert isSorted(a); //@main.end
}

// 3-way string quicksort a[lo..hi] starting at dth character
private static void sort(String[] a, int lo, int hi, int d) { //@sort

    // cutoff to insertion sort for small subarrays
    if (hi <= lo + CUTOFF) { //@sort.cutoff
        insertion(a, lo, hi, d); //@sort.insertion
        return; //@sort.return
    }

    int lt = lo, gt = hi; //@sort.ltgt
    int v = charAt(a[lo], d); //@sort.v
    int i = lo + 1; //@sort.i
    while (i <= gt) { //@sort.while
        int t = charAt(a[i], d); //@sort.t
        if      (t < v) exch(a, lt++, i++); //@sort.less
        else if (t > v) exch(a, i, gt--); //@sort.greater
        else              i++; //@sort.equal
    }

    // a[lo..lt-1] < v = a[lt..gt] < a[gt+1..hi].
    sort(a, lo, lt-1, d); //@sort.red
    if (v >= 0) sort(a, lt, gt, d+1); //@sort.white
    sort(a, gt+1, hi, d); //@sort.blue
}

${stringJava}`;

const pseudo = `
sort(a): //@main
    shuffle a //@main.shuffle
    sort(a, 0, length of a - 1, 0) //@main.sort
    a is sorted //@main.end

// 3-way string quicksort a[lo..hi] starting at dth character
sort(a, lo, hi, d): //@sort

    // cutoff to insertion sort for small subarrays
    if hi ≤ lo + CUTOFF: //@sort.cutoff
        insertion(a, lo, hi, d) //@sort.insertion
        stop //@sort.return

    lt ← lo, gt ← hi //@sort.ltgt
    v ← character d of a[lo], or -1 if past the end //@sort.v
    i ← lo + 1 //@sort.i
    while i ≤ gt: //@sort.while
        t ← character d of a[i], or -1 if past the end //@sort.t
        if t < v: exchange a[lt] and a[i], lt ← lt + 1, i ← i + 1 //@sort.less
        else if t > v: exchange a[i] and a[gt], gt ← gt - 1 //@sort.greater
        else: i ← i + 1 //@sort.equal

    // a[lo..lt-1] < v = a[lt..gt] < a[gt+1..hi]
    sort(a, lo, lt-1, d) //@sort.red
    if v is not -1: sort(a, lt, gt, d+1) //@sort.white
    sort(a, gt+1, hi, d) //@sort.blue

${stringPseudo}`;

const help = {
  'main': 'Sorts the array of strings in place.',
  'main.shuffle': 'A random order makes bad pivots unlikely. This page skips the shuffle, so that a run is the same every time.',
  'main.sort': 'Sort the whole array, starting from character 0.',
  'main.end': 'The array is in ascending order.',
  'sort': 'Sorts `a[lo..hi]`. All of these strings already agree on their first `d` characters.',
  'sort.cutoff': 'Partitioning a tiny subarray costs more than it saves, so small ones go to insertion sort. The real `CUTOFF` is 15, which means 16 strings or fewer.',
  'sort.insertion': 'Finish this subarray with insertion sort, comparing from character `d`.',
  'sort.return': 'This subarray is finished.',
  'sort.ltgt': 'Everything before `lt` will be less than `v`, and everything after `gt` will be greater.',
  'sort.v': 'The pivot is one character, not a whole string. It is character `d` of the first string.',
  'sort.i': '`a[lo]` is equal to the pivot by definition, so start with the next string.',
  'sort.while': 'Strings from `i` to `gt` have not been examined yet. Stop when none are left.',
  'sort.t': 'Read character `d` of the current string.',
  'sort.less': 'Less than the pivot: swap it into the red part. The string that comes back is a white one that was already examined, so `i` can move on.',
  'sort.greater': 'Greater than the pivot: swap it into the blue part. The string that comes back has not been examined, so `i` stays.',
  'sort.equal': 'Equal to the pivot: it is already in the right part.',
  'sort.red': 'The red strings only differ from the pivot at character `d`, so they still have to be sorted on character `d`.',
  'sort.white': 'The white strings all share character `d`, so move on to `d+1`. If `v` is −1 they have all ended, so they are identical and finished.',
  'sort.blue': 'The blue strings also still have to be sorted on character `d`.',
  ...stringHelp,
};


function run(words, t, { cutoff }) {
  const a = words.map((k, id) => ({ id, k })), n = a.length, calls = [], fin = new Set();
  let now = { lo: 0, hi: n - 1, d: 0, call: -1 }; // the running sort call and its pointers
  const { W, range, charAt, exch, insertion } = stringTools(a, t, fin);
  const pointers = () => now.lt == null ? {} : { lt: now.lt, i: now.i, gt: now.gt };

  t.snapshot = ({ cur = [], ptr = pointers() }) => ({
    a: [...a], ptr, lo: now.lo, hi: now.hi, d: now.d, calls, call: now.call, now: t.steps.length, fin: [...fin],
    phase: now.call < 0 ? '' : `Character ${now.d}`,
    cls: a.map((_, k) => (k < now.lo || k > now.hi || fin.has(k) ? fin.has(k) ? 'done' : ''
      : now.lt == null ? 'U' : k < now.lt ? 'L' : k > now.gt ? 'G' : k < now.i ? 'E' : 'U') + (cur.includes(k) ? ' cur' : '')),
  });

  function sort(line, enter, lo, hi, d, kind, par) {
    const outer = now;
    t.step(line, enter);
    if (lo > hi) return; // the caller's message says that this call returns at once
    const call = { id: calls.length, kind, par, d, v: null, words: a.slice(lo, hi + 1).map(x => x.k), step: t.steps.length };
    calls.push(call);
    t.count('calls to sort');
    t.call(null, { fn: 'sort', vars: { lo, hi, d } }, () => {
      now = { lo, hi, d, call: call.id };
      if (hi <= lo + cutoff) {
        t.step('sort.cutoff', lo === hi ? `${range(lo, hi)} is a single string, so it is within the cutoff.` : `${range(lo, hi)} has ${hi - lo + 1} strings, which is within the cutoff.`);
        insertion(lo, hi, d);
        return;
      }
      t.step('sort.cutoff', `${range(lo, hi)} has ${hi - lo + 1} strings, which is more than the cutoff. Partition it on character ${d}.`);
      let lt = lo, gt = hi, i, v;
      const sync = () => { Object.assign(now, { lt, i, gt }); t.set({ lt, i, gt }); };
      t.set({ lt, gt });
      Object.assign(now, { lt, gt });
      t.step('sort.ltgt', `Start with \`lt\` at ${lt} and \`gt\` at ${gt}. The red and blue parts are empty.`);
      charAt('sort.v', lo, d, r => `The pivot is ${name(r)}, character ${d} of ${W(lo)}.`, r => { v = call.v = r; t.set({ v: name(r) }); });
      i = lo + 1;
      sync();
      t.step('sort.i', `${W(lo)} is equal to the pivot, so start examining at position ${i}.`);
      while (i <= gt) {
        let c;
        charAt('sort.t', i, d, r => `${name(r)} is ${r < v ? 'less than' : r > v ? 'greater than' : 'equal to'} the pivot, ${name(v)}.`, r => { c = r; t.set({ t: name(r) }); });
        const w = W(i);
        if (c < v) exch('sort.less', lt, i, `${w} is less, so exchange it with ${W(lt)}, the first white string.`, () => {
          lt++; i++; sync();
          return [`${w} goes into the red part. Both \`lt\` and \`i\` advance.`, { cur: [lt - 1] }];
        });
        else if (c > v) exch('sort.greater', i, gt, `${w} is greater, so exchange it with ${W(gt)}, the last unexamined string.`, () => {
          const same = i === gt;
          gt--; sync();
          return [same ? `${w} was already at \`gt\`, so it stays put and turns blue. \`gt\` moves up a row.`
            : `${w} goes into the blue part and \`gt\` moves up a row. \`i\` stays, to examine the string that came back.`, { cur: [gt + 1] }];
        });
        else { i++; sync(); t.step('sort.equal', `${w} is equal, so it stays in the white part. \`i\` advances.`, { cur: [i - 1] }); }
        t.set({ t: undefined });
      }
      t.step('sort.while', `\`i\` has passed \`gt\`, so every string has been examined.`);
      const mine = now;
      sort('sort.red', lt === lo ? `Nothing is less than ${name(v)}, so the red call returns at once.`
        : `Sort the red part, ${range(lo, lt - 1)}, still on character ${d}.`, lo, lt - 1, d, 'L', call.id);
      now = mine;
      if (v >= 0) sort('sort.white', `The white part, ${range(lt, gt)}, shares ${name(v)}. Sort it on character ${d + 1}.`, lt, gt, d + 1, 'E', call.id);
      else {
        for (let k = lt; k <= gt; k++) fin.add(k);
        t.step('sort.white', lt === gt ? `${W(lt)} has ended, so it is in its final place. No call is needed.`
          : `The white strings have all ended, so they are identical and finished. No call is needed.`);
      }
      now = mine;
      sort('sort.blue', gt === hi ? `Nothing is greater than ${name(v)}, so the blue call returns at once.`
        : `Sort the blue part, ${range(gt + 1, hi)}, still on character ${d}.`, gt + 1, hi, d, 'G', call.id);
    });
    now = outer;
  }

  t.stack.push({ fn: 'sort', vars: {} });
  t.step('main.shuffle', 'The real code shuffles the array here. This page keeps your order, so that a run is the same every time.');
  sort('main.sort', `Sort all ${n} strings, starting from character 0.`, 0, n - 1, 0, 'R', -1);
  now = { lo: 0, hi: n - 1, d: -1, call: -1 };
  t.step('main.end', `All ${n} strings are in ascending order.`);
}

const letters = () => Array.from({ length: 14 }, () =>
  Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => 'abcd'[Math.floor(Math.random() * 4)]).join('')).join(' ');
const strings = stringsView(), trie = tstView();

export default {
  title: '3-way string quicksort',
  source: 'https://algs4.cs.princeton.edu/51radix/Quick3string.java.html',
  section: 'https://algs4.cs.princeton.edu/51radix/',
  file: '51radix/Quick3string.java',
  java, pseudo, help, run,
  options: [{ key: 'cutoff', label: 'CUTOFF', choices: [[0, '0'], [3, '3'], [15, '15 (real code)']] }],
  helpers: { insertion: true, charAt: false, less: false, exch: false },
  sideBySide: true,
  views: { Both: [strings, trie], Strings: [strings], 'Search trie': [trie] },
  legend: [['L', 'less'], ['', 'equal'], ['G', 'greater'], ['U', 'not examined'], ['cmp', 'current'], ['done', 'final place']],
  parse: text => parseKeys(text, { len: 12 }).map(String),
  input: { label: 'Strings to sort', hint: '2 to 20 strings of up to 12 characters, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: 'she sells seashells by the sea shore the shells she sells are surely seashells' },
    { name: 'Long shared prefixes', text: 'interval internet interact interim internal interior interest interface intercept interlude' },
    { name: 'Few distinct strings', text: 'white red blue blue white red red blue white white red blue' },
    { name: 'One letter, many lengths', text: 'aaaa a aaaaaa aa aaa a aaaaa aa aaaa' },
    { name: 'Already sorted', text: 'ant bee cat dog eel fox gnu hen ibis jay kite lion' },
    { name: 'Reverse order (bad pivots)', text: 'lion kite jay ibis hen gnu fox eel dog cat bee ant' },
    { name: 'Insertion sort at the end (CUTOFF 3)', text: 'she sells seashells by the sea shore the shells she sells are surely seashells', opts: { cutoff: 3 } },
    { name: 'Random strings', text: letters },
  ],
  notes: {
    about: 'Puts strings in order. It splits them into three groups by one character: smaller than the pivot\'s, equal, and larger. Only the group in the middle moves on to the next character.',
    facts: [
      ['Time', 'About 1.39 n lg n + (W + 1) n characters read on average, for n strings of length up to W.'],
      ['Extra memory', 'O(log n + W) on average, for the call stack.'],
      ['Stable', 'No. Exchanges can reorder equal strings.'],
    ],
    watch: [
      'Characters that a group is known to share are never read again. The next call on the white part starts past them, and they appear faded.',
      '`i` does not move after a swap into blue, because the string that came back has not been examined.',
      'A string that ends counts as −1, which sorts before every character. That puts `sea` before `seashells`.',
      'Each partition is a node of a ternary search trie. Red links go to smaller characters, blue links to larger ones, and middle links to the next character. A heavy ring ends a string, and a dashed node is a character the sort never had to partition on.',
      'This page starts with `CUTOFF` at 0 so that you can see the partitioning. With the real value of 15, every demo here would go straight to insertion sort.',
      'MSD string sort splits into one group for every possible character, which takes a second array and many counters. Ordinary quicksort compares whole strings, so it reads the characters they share again and again.',
    ],
  },
};
