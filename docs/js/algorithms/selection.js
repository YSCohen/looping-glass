import { parseKeys, randomLetters } from '../keys.js';
import { sorter, sortViews, lessJava, exchJava, lessPseudo, exchPseudo, lessHelp, exchHelp, assertHelp } from '../sorting.js';

const java = `
public static void sort(Comparable[] a) { //@sort
    int n = a.length; //@sort.n
    for (int i = 0; i < n; i++) { //@sort.for
        int min = i; //@sort.min
        for (int j = i+1; j < n; j++) { //@sort.inner
            if (less(a[j], a[min])) min = j; //@sort.less
        }
        exch(a, i, min); //@sort.exch
        assert isSorted(a, 0, i); //@assert
    }
    assert isSorted(a); //@sort.end
}
${lessJava}${exchJava}`;

const pseudo = `
sort(a): //@sort
    n ← length of a //@sort.n
    for i from 0 to n - 1: //@sort.for
        min ← i //@sort.min
        for j from i + 1 to n - 1: //@sort.inner
            if a[j] < a[min]: min ← j //@sort.less
        exchange a[i] and a[min] //@sort.exch
    done //@sort.end
${lessPseudo}${exchPseudo}`;

const help = {
  'sort': 'Sorts the array in place.',
  'sort.n': 'The number of keys.',
  'sort.for': 'Everything before `i` is in its final place. Fill position `i` next.',
  'sort.min': '`min` is the position of the smallest key seen so far in this pass.',
  'sort.inner': 'Look at every remaining key.',
  'sort.less': 'Remember this position if its key is smaller than the smallest so far.',
  'sort.exch': 'Put the smallest remaining key at position `i`. This is the only exchange in the pass.',
  'sort.end': 'The array is in ascending order.',
  ...assertHelp, ...lessHelp, ...exchHelp,
};

function run(keys, t) {
  const n = keys.length;
  let sorted = 0;
  const s = sorter(keys, t, i => i < sorted ? 'done' : ''), { a, K } = s;
  t.stack.push({ fn: 'sort', vars: { n } });
  s.show(null, { row: 0, lo: 0, hi: n - 1, label: 'input' });
  t.step('sort.n', `There are ${n} keys, in positions 0 to ${n - 1}.`);
  for (let i = 0; i < n; i++) {
    let min = i;
    t.set({ i, min, j: undefined });
    s.phase = `i = ${i}`;
    t.step('sort.min', i === n - 1 ? `Only ${K(i)} is left, so it is the smallest.` : `Find the smallest key from position ${i} on. Start with ${K(i)}.`, { cmp: [i], ptr: { 'i,min': i } });
    for (let j = i + 1; j < n; j++) {
      t.set({ j });
      const old = min, x = K(j), y = K(min);
      s.less('sort.less', a[j], a[min], {
        marks: { cmp: [min, j], ptr: old === i ? { 'i,min': i, j } : { i, min: old, j } },
        after: r => {
          if (r) { min = j; t.set({ min }); return `${x} is smaller than ${y}, so \`min\` moves to position ${j}.`; }
          return `${x} is not smaller than ${y}, so \`min\` stays.`;
        },
      });
    }
    const k = K(min);
    s.exch('sort.exch', i, min, {
      enter: `Exchange ${K(i)} with the smallest key, ${k}.`,
      after: () => { sorted = i + 1; return min === i ? `${k} is already at position ${i}, so the exchange changes nothing.` : `${k} is the smallest of the rest. It goes to position ${i}, its final place.`; },
    });
    sorted = i + 1;
    s.box = s.show(null, { row: i + 1, lo: 0, hi: n - 1, label: `i=${i}`, cls: a.map((_, q) => q === i ? 'ex' : q < i ? 'done' : '') });
  }
  s.phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

export default {
  title: 'Selection sort',
  source: 'https://algs4.cs.princeton.edu/21elementary/Selection.java.html',
  section: 'https://algs4.cs.princeton.edu/21elementary/',
  file: '21elementary/Selection.java',
  java, pseudo, help, run,
  helpers: { less: false, exch: false },
  views: sortViews,
  legend: [['', 'not sorted yet'], ['cmp', 'being compared'], ['ex', 'moving'], ['done', 'final place']],
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to sort', hint: '2 to 16 words or numbers, separated by spaces.' },
  demos: [
    { name: 'Textbook', text: 'S O R T E X A M P L E' },
    { name: 'Numbers', text: '42 7 93 18 65 3 71 56 29 84' },
    { name: 'Already sorted', text: 'A B C D E F G H I J' },
    { name: 'Reverse order', text: 'J I H G F E D C B A' },
    { name: 'All keys equal', text: 'A A A A A A A A' },
    { name: 'Random letters', text: () => randomLetters(12) },
  ],
  notes: {
    about: 'Puts an array in order. It finds the smallest key and moves it to the front, then finds the smallest of the rest, and so on.',
    facts: [
      ['Time', 'Always about n²/2 compares, even if the array is already sorted.'],
      ['Exchanges', 'Exactly n. That is the fewest of the elementary sorts.'],
      ['Extra memory', 'O(1). It sorts in place.'],
      ['Stable', 'No. An exchange can carry a key past others equal to it.'],
    ],
    watch: [
      'Each pass learns only which key is smallest. The next pass starts over and repeats most of the compares.',
      'The number of compares does not depend on the input at all. Compare the counts for the sorted and reversed demos.',
      'Insertion sort does about half as many compares on average, and far fewer on an array that is almost in order. Selection sort makes fewer exchanges: at most one for each key.',
    ],
  },
};
