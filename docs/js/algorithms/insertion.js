import { parseKeys, randomLetters } from '../keys.js';
import { sorter, sortViews, lessJava, exchJava, lessPseudo, exchPseudo, lessHelp, exchHelp, assertHelp } from '../sorting.js';

const java = `
public static void sort(Comparable[] a) { //@sort
    int n = a.length; //@sort.n
    for (int i = 1; i < n; i++) { //@sort.for
        for (int j = i; j > 0 && less(a[j], a[j-1]); j--) { //@sort.inner
            exch(a, j, j-1); //@sort.exch
        }
        assert isSorted(a, 0, i+1); //@assert
    }
    assert isSorted(a); //@sort.end
}
${lessJava}${exchJava}`;

const pseudo = `
sort(a): //@sort
    n ← length of a //@sort.n
    for i from 1 to n - 1: //@sort.for
        for j from i down, while j > 0 and a[j] < a[j-1]: //@sort.inner
            exchange a[j] and a[j-1] //@sort.exch
    done //@sort.end
${lessPseudo}${exchPseudo}`;

const help = {
  'sort': 'Sorts the array in place.',
  'sort.n': 'The number of keys.',
  'sort.for': 'Everything before i is in order. Insert a[i] into it. A single key is already in order, so i starts at 1.',
  'sort.inner': 'Keep moving the key left while it is smaller than its neighbor. The check j > 0 comes first, because position 0 has no neighbor on its left.',
  'sort.exch': 'Swap the key with its larger neighbor.',
  'sort.end': 'The array is in ascending order.',
  ...assertHelp, ...lessHelp, ...exchHelp,
};

function run(keys, t) {
  const n = keys.length;
  let upTo = 0;
  const s = sorter(keys, t, i => i <= upTo ? '' : 'dim'), { a, K } = s;
  t.stack.push({ fn: 'sort', vars: { n } });
  s.show(null, { row: 0, lo: 0, hi: n - 1, label: 'input' });
  t.step('sort.n', `There are ${n} keys. The first one is in order by itself.`);
  for (let i = 1; i < n; i++) {
    upTo = i;
    s.phase = `i = ${i}`;
    t.set({ i, j: undefined });
    const key = K(i);
    t.step('sort.for', `Insert ${key} among the ${i === 1 ? 'key' : `${i} keys`} to its left.`, { cmp: [i], ptr: { i } });
    let j = i;
    for (; ; j--) {
      t.set({ j });
      if (j === 0) { t.step('sort.inner', `${key} has reached the start of the array.`, { cmp: [0], ptr: { j } }); break; }
      const left = K(j - 1);
      if (!s.less('sort.inner', a[j], a[j - 1], {
        marks: { cmp: [j, j - 1], ptr: { j } },
        after: r => r ? `${key} is smaller than ${left}, so it has to move left.` : `${key} is not smaller than ${left}, so it stays at position ${j}.`,
      })) break;
      s.exch('sort.exch', j, j - 1, { after: () => `${key} moves to position ${j - 1}.` });
    }
    s.box = s.show(null, { row: i, lo: 0, hi: n - 1, label: `i=${i}`, cls: a.map((_, q) => q === j ? 'ex' : q > i ? 'dim' : '') });
  }
  s.phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

export default {
  title: 'Insertion sort',
  source: 'https://algs4.cs.princeton.edu/21elementary/Insertion.java.html',
  section: 'https://algs4.cs.princeton.edu/21elementary/',
  file: '21elementary/Insertion.java',
  java, pseudo, help, run,
  helpers: { less: false, exch: false },
  views: sortViews,
  legend: [['', 'in order so far'], ['dim', 'not reached yet'], ['cmp', 'being compared'], ['ex', 'moving']],
  parse: text => parseKeys(text, { max: 16 }),
  input: { label: 'Keys to sort', hint: '2 to 16 words or numbers, separated by spaces' },
  demos: [
    { name: 'Textbook', text: 'S O R T E X A M P L E' },
    { name: 'Numbers', text: '42 7 93 18 65 3 71 56 29 84' },
    { name: 'Already sorted (best case)', text: 'A B C D E F G H I J' },
    { name: 'Reverse order (worst case)', text: 'J I H G F E D C B A' },
    { name: 'Almost sorted', text: 'A B D C E F G I H J K L' },
    { name: 'Only the last key is out of place', text: 'B C D E F G H I J A' },
    { name: 'All keys equal', text: 'A A A A A A A A' },
    { name: 'Random letters', text: () => randomLetters(12) },
  ],
  notes: {
    about: 'Puts an array in order, the way many people sort a hand of cards. It takes the keys one at a time and moves each one left until it fits among the ones before it.',
    facts: [
      ['Time', 'O(n²). About n²/4 compares on average, and n − 1 if the array is already sorted.'],
      ['Extra memory', 'O(1). It sorts in place.'],
      ['Stable', 'Yes. A key never moves past one equal to it.'],
    ],
    watch: [
      'Each exchange fixes exactly one pair of keys that is out of order. The number of exchanges is the number of such pairs.',
      'The keys on the left are in order, but not in their final places. A smaller key can still arrive.',
      'It is fast on tiny or almost sorted arrays. That is why other sorts switch to it for small subarrays.',
      'Selection sort always does the same number of compares. Insertion sort stops early when a key is already in place, but it can need many more exchanges.',
    ],
  },
};
