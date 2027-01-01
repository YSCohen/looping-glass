import { parseKeys } from '../keys.js';
import { stringJava, stringPseudo, stringHelp, stringTools, name } from '../string-sort.js';
import { stringsView } from '../views/strings.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';
import { starts } from '../starts.js';

const java = `
// sort from a[lo] to a[hi], starting at the dth character
public static void sort(String[] a, int lo, int hi) { //@sort
    // one-time allocation of data structures
    Stack<Integer> st = new Stack<Integer>(); //@new.st
    int[] first = new int[R+2]; //@new.first
    int[] next  = new int[R+2]; //@new.next
    int d = 0; // character index to sort by //@new.d

    st.push(lo); //@push.lo
    st.push(hi); //@push.hi
    st.push(d); //@push.d

    while (!st.isEmpty()) { //@while
        d = st.pop(); //@pop.d
        hi = st.pop(); //@pop.hi
        lo = st.pop(); //@pop.lo

        if (hi <= lo + CUTOFF) { //@cutoff
            insertion(a, lo, hi, d); //@sort.insertion
            continue; //@continue
        }

        // compute frequency counts
        for (int i = lo; i <= hi; i++) { //@freq.for
            int c = charAt(a[i], d) + 1; // account for -1 representing end-of-string //@freq.char
            first[c+1]++; //@freq
        }

        // first[c] = location of first string whose dth character = c
        first[0] = lo; //@sum.lo
        for (int c = 0; c <= R; c++) { //@sum.for
            first[c+1] += first[c]; //@sum

            if (c > 0 && first[c+1]-1 > first[c]) { //@sub.if
                // add subproblem for character c (excludes sentinel c == 0)
                st.push(first[c]); //@sub.lo
                st.push(first[c+1] - 1); //@sub.hi
                st.push(d+1); //@sub.d
            }
        }

        // next[c] = location to place next string whose dth character = c
        for (int c = 0; c < R+2; c++) //@next.for
            next[c] = first[c]; //@next

        // permute data in place
        for (int k = lo; k <= hi; k++) { //@perm.for
            int c = charAt(a[k], d) + 1; //@perm.char
            while (first[c] > k) { //@perm.while
                exch(a, k, next[c]++); //@perm.exch
                c = charAt(a[k], d) + 1; //@perm.again
            }
            next[c]++; //@perm.stay
        }

        // clear first[] and next[] arrays
        for (int c = 0; c < R+2; c++) { //@clear.for
            first[c] = 0; //@clear.first
            next[c] = 0; //@clear.next
        }
    } //@end
}
${stringJava
    .replace('// return the dth character of s, -1 if d = length of s', '// return dth character of s, -1 if d = length of string')
    .replace('// sort from a[lo] to a[hi], starting at the dth character', '// insertion sort a[lo..hi], starting at dth character')
    .replace('    assert v.substring', '    // assert v.substring')
    .replace('i < Math.min', 'i <  Math.min')}`;
const pseudo = `
// sort from a[lo] to a[hi], starting at the first character
sort(a, lo, hi): //@sort
    st ← empty stack //@new.st
    first, next ← new arrays of R + 2 zeros //@new.first
    push lo, hi and d = 0 onto st //@push.lo
    while st is not empty: //@while
        take d, hi and lo from st //@pop.d
        if hi ≤ lo + CUTOFF: //@cutoff
            insertion(a, lo, hi, d) //@sort.insertion
            go on to the next subarray //@continue

        // compute frequency counts
        for i from lo to hi: //@freq.for
            c ← character d of a[i], plus 1 //@freq.char
            add 1 to first[c+1] //@freq

        // turn counts into starting positions
        first[0] ← lo //@sum.lo
        for c from 0 to R: //@sum.for
            first[c+1] ← first[c+1] + first[c] //@sum
            if group c has at least two strings, and they have not ended: //@sub.if
                push its lo and hi and d + 1 onto st //@sub.lo
        next ← copy of first //@next

        // permute in place
        for k from lo to hi: //@perm.for
            c ← character d of a[k], plus 1 //@perm.char
            while first[c] > k: //@perm.while
                exchange a[k] and a[next[c]], then add 1 to next[c] //@perm.exch
                c ← character d of a[k], plus 1 //@perm.again
            add 1 to next[c] //@perm.stay
        set first and next back to zeros //@clear.first
    done //@end
${stringPseudo}`;
const help = {
  'sort': 'Sorts `a[lo..hi]` without a second array.',
  'new.st': 'Subarrays that still have to be sorted. An explicit stack takes the place of recursive calls.',
  'new.first': 'For each character, where its strings start. There are 256 characters, one slot for strings that have ended, and one extra.',
  'new.next': 'For each character, where its next string goes.',
  'new.d': 'Start with the first character.',
  'push.lo': 'The first subarray is the whole array.',
  'push.hi': 'Its last position.',
  'push.d': 'The character to sort it by.',
  'while': 'Go on until no subarrays are left.',
  'pop.d': 'The three numbers come off in the opposite order.',
  'pop.hi': 'The end of the subarray.',
  'pop.lo': 'The start of the subarray.',
  'cutoff': 'Small subarrays go to insertion sort. The real `CUTOFF` is 15, which means 16 strings or fewer.',
  'sort.insertion': 'Finish this subarray with insertion sort, comparing from character `d`.',
  'continue': 'Go on with the next subarray.',
  'freq.for': 'Look at character `d` of every string in the subarray.',
  'freq.char': 'Read character `d`. Adding 1 turns the −1 of a string that has ended into 0.',
  'freq': 'Count it one slot further on, so that the next step comes out right.',
  'sum.lo': 'The subarray starts at `lo`, so the first group does too.',
  'sum.for': 'Go through all the counters from left to right.',
  'sum': 'Running totals. Afterward, `first[c]` is where the strings with character `c` start.',
  'sub.if': 'A group with at least two strings has to be sorted by the next character. Strings that have ended are all equal, so they don\'t.',
  'sub.lo': 'Put the group on the stack for later.',
  'sub.hi': 'Its last position.',
  'sub.d': 'It will be sorted by the next character.',
  'next.for': 'Go through all the characters.',
  'next': 'At first, the next free position of every group is its first one.',
  'perm.for': 'Go through the subarray, and make sure that every position gets a string of the right group.',
  'perm.char': 'The character of the string that is here now.',
  'perm.while': 'If the group of this string starts later, then the string does not belong here.',
  'perm.exch': 'Send it to the next position of its own group. The string that was there comes back here.',
  'perm.again': 'Look at the string that came back.',
  'perm.stay': 'This string is in its own group, so that group has one more.',
  'clear.for': 'Get both arrays ready for the next subarray.',
  'clear.first': 'Set the counters back to 0.',
  'clear.next': 'Set the positions back to 0 too.',
  'end': 'The array is in ascending order.',
  ...stringHelp,
};

function run(words, t, { cutoff }) {
  const a = words.map((k, id) => ({ id, k })), n = a.length, fin = new Set(), len = Math.max(4, ...words.map(w => w.length)), stack = [];
  let now = { lo: 0, hi: n - 1, d: -1 }, first = new Map(), next = null, chars = [], placed = new Set(), phase = 'Start';
  const { W, range, charAt, exch, insertion } = stringTools(a, t, fin);
  const label = c => c < 0 ? '−1' : String.fromCharCode(c), at = c => first.get(c) ?? 0;

  t.snapshot = ({ cur = [], ptr = {}, f = null, nx = null } = {}) => ({
    a: [...a], lo: now.lo, hi: now.hi, d: now.d, len, phase,
    ptr: next ? { ...starts(chars.map(x => [label(x), next.get(x + 1)]), ' →'), ...ptr } : ptr,
    cls: a.map((_, i) => (fin.has(i) ? 'done' : i < now.lo || i > now.hi ? '' : placed.has(i) ? 'U' : 'E') + (cur.includes(i) ? ' cur' : '')),
    strips: [{ name: 'st', items: stack.map(s => ({ label: s.join(', ') })) }],
    table: {
      cols: chars.length ? chars.map(label) : ['c'],
      rows: [
        { name: now.counting ? 'first[c+1]' : 'first[c]', cells: chars.length ? chars.map(x => at(x + 1 + (now.counting ? 1 : 0))) : [''], cls: chars.length ? chars.map(x => x === f ? 'ex' : '') : [''] },
        { name: 'next[c]', cells: chars.length ? chars.map(x => next ? next.get(x + 1) : 0) : [''], cls: chars.length ? chars.map(x => x === nx ? 'ex' : next ? '' : 'faint') : [''] },
      ],
    },
  });

  t.stack.push({ fn: 'sort', vars: { lo: 0, hi: n - 1, d: 0 } });
  stack.push([0, n - 1, 0]);
  t.step('push.lo', `Put the whole array on the stack: from 0 to ${n - 1}, by character 0.`);
  while (stack.length) {
    const [lo, hi, d] = stack.pop();
    now = { lo, hi, d };
    chars = [];
    phase = `Character ${d}`;
    t.set({ lo, hi, d });
    t.count('subarrays');
    t.step('pop.d', `Take the next subarray from the stack: ${range(lo, hi)}, by character ${d}.`);
    if (hi <= lo + cutoff) {
      t.step('cutoff', `${range(lo, hi)} has ${hi - lo + 1} strings, which is within the cutoff.`);
      insertion(lo, hi, d);
      continue;
    }
    first = new Map();
    now.counting = true;
    chars = [...new Set(a.slice(lo, hi + 1).map(x => d < x.k.length ? x.k.charCodeAt(d) : -1))].sort((x, y) => x - y);
    for (let i = lo; i <= hi; i++) {
      t.set({ i });
      const c = charAt('freq.char', i, d);
      first.set(c + 2, at(c + 2) + 1);
      t.step('freq', c < 0 ? `${W(i)} has ended, so count it as −1.` : `Character ${d} of ${W(i)} is ${name(c)}. Count it.`, { cur: [i], ptr: { i }, f: c });
    }
    let sum = lo;
    first.set(0, lo);
    for (let c = 1; c <= 257; c++) { sum += at(c); first.set(c, sum); }
    now.counting = false;
    t.set({ i: undefined });
    t.step('sum', `Add up the counters, so that \`first[c]\` is where the strings with character \`c\` start. ${name(chars[0])} starts at ${lo}${chars.length > 1 ? `, and ${name(chars[1])} at ${at(chars[1] + 1)}` : ''}.`);
    const groups = chars.map(c => [c, at(c + 1), at(c + 2) - 1]);
    for (const [c, l, h] of groups) if (c >= 0 && h > l) {
      stack.push([l, h, d + 1]);
      t.step('sub.lo', `${h - l + 1} strings have ${name(c)}, and they will fill ${range(l, h)}. Put that on the stack, to be sorted by character ${d + 1}.`, { f: c });
    }
    next = new Map(chars.map(c => [c + 1, at(c + 1)]));
    t.step('next', 'Copy `first[]` to `next[]`. The arrows beside the array show where the next string with each character goes.');
    for (let k = lo; k <= hi; k++) {
      t.set({ k });
      let c = charAt('perm.char', k, d);
      while (at(c + 1) > k) {
        const to = next.get(c + 1), [x, y] = [W(k), W(to)], old = c;
        exch('perm.exch', k, to, `${x} has ${name(c)}, and that group starts later, at ${at(c + 1)}. Send it to position ${to}.`, () => {
          next.set(old + 1, to + 1);
          placed.add(to);
          return [`${x} has ${name(old)}, and that group starts later, at ${at(old + 1)}. So it goes to position ${to}, and ${y} comes back.`, { cur: [k, to], ptr: { k }, nx: old }];
        });
        c = charAt('perm.again', k, d);
      }
      const already = placed.has(k);
      next.set(c + 1, next.get(c + 1) + 1);
      placed.add(k);
      t.step('perm.stay', `${W(k)} has ${name(c)}, so position ${k} is in the right group.${already ? ' An exchange has already put it here.' : ''}`, { cur: [k], ptr: { k }, nx: c });
    }
    for (const [c, l, h] of groups) if (c < 0 || l === h) for (let i = l; i <= h; i++) fin.add(i);
    placed = new Set();
    next = null;
    first = new Map();
    t.set({ k: undefined });
    t.step('clear.first', `${range(lo, hi)} is now in order by character ${d}. Set both arrays back to 0.`);
  }
  now = { lo: 0, hi: n - 1, d: -1 };
  chars = [];
  phase = 'Sorted';
  t.set({ lo: 0, hi: n - 1, d: undefined });
  t.step('end', 'The stack is empty, so the array is in ascending order.');
}

const letters = () => Array.from({ length: 13 }, () =>
  Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => 'abcd'[Math.floor(Math.random() * 4)]).join('')).join(' ');
const shells = 'she sells seashells by the sea shore the shells she sells are surely seashells';

export default {
  title: 'American flag sort',
  source: 'https://algs4.cs.princeton.edu/51radix/AmericanFlag.java.html',
  section: 'https://algs4.cs.princeton.edu/51radix/',
  file: '51radix/AmericanFlag.java',
  java, pseudo, help, run,
  options: [{ key: 'cutoff', label: 'CUTOFF', choices: [[0, '0'], [3, '3'], [15, '15 (real code)']] }],
  helpers: { insertion: true, charAt: false, less: false, exch: false },
  views: { Both: [stringsView({ name: 'a[]' }), stripView(), tableView()], Strings: [stringsView({ name: 'a[]' })] },
  legend: [['', 'current subarray'], ['U', 'in the right group'], ['cmp', 'current'], ['done', 'final place']],
  parse: text => parseKeys(text, { max: 16, len: 12 }).map(String),
  input: { label: 'Strings to sort', hint: '2 to 16 strings of up to 12 characters, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: shells },
    { name: 'One long chain of exchanges', text: 'g a b c d e f' },
    { name: 'Insertion sort at the end (CUTOFF 3)', text: shells, opts: { cutoff: 3 } },
    { name: 'Three groups', text: 'c2 a1 b1 c1 b2 a2 a3 c3 b3' },
    { name: 'All strings equal (worst case)', text: 'aaaa aaaa aaaa aaaa aaaa' },
    { name: 'Random strings', text: letters },
  ],
  notes: {
    about: 'Puts strings in order without comparing them as a whole. It works like MSD string sort, but moves the strings to their groups by exchanging them inside the array, so it needs no second one.',
    facts: [
      ['Time', 'The same as MSD string sort, up to a constant factor. It reads only as many characters as it needs.'],
      ['Extra memory', 'O(R) for the two arrays, and a small stack.'],
      ['Stable', 'No, because an exchange can move a string past an equal one.'],
    ],
    watch: [
      'Each exchange puts at least one string into its group for good. So the inner loop runs at most once for each string.',
      'The name comes from the case with three groups, which are like the red, white and blue parts of a flag.',
      'MSD string sort copies the strings to `aux[]` and back. That is simpler, and keeps equal strings in order, but needs a second array.',
      'Recursive MSD needs a new count array for every level. With a stack, two arrays are enough for the whole run.',
      'This page starts with `CUTOFF` at 0 so that you can see the exchanges. With the real value of 15, every demo here would go straight to insertion sort.',
    ],
  },
};
