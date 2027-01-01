import { parseKeys, randomLetters } from '../keys.js';
import { sorter, sortViews, lessJava, exchJava, lessPseudo, exchPseudo, lessHelp, exchHelp, assertHelp } from '../sorting.js';

const java = `
public static void sort(Comparable[] a) { //@sort
    int n = a.length; //@sort.n

    // 3x+1 increment sequence:  1, 4, 13, 40, 121, 364, 1093, ...
    int h = 1; //@sort.h
    while (h < n/3) h = 3*h + 1; //@sort.grow

    while (h >= 1) { //@sort.while
        // h-sort the array
        for (int i = h; i < n; i++) { //@sort.for
            for (int j = i; j >= h && less(a[j], a[j-h]); j -= h) { //@sort.inner
                exch(a, j, j-h); //@sort.exch
            }
        }
        assert isHsorted(a, h); //@assert
        h /= 3; //@sort.shrink
    }
    assert isSorted(a); //@sort.end
}
${lessJava}${exchJava}`;

const pseudo = `
sort(a): //@sort
    n ← length of a //@sort.n

    // step sizes 1, 4, 13, 40, 121, 364, 1093, ...
    h ← 1 //@sort.h
    while h < n/3: h ← 3h + 1 //@sort.grow

    while h ≥ 1: //@sort.while
        // h-sort the array
        for i from h to n - 1: //@sort.for
            for j from i down by h, while j ≥ h and a[j] < a[j-h]: //@sort.inner
                exchange a[j] and a[j-h] //@sort.exch
        h ← h / 3, rounded down //@sort.shrink
    done //@sort.end
${lessPseudo}${exchPseudo}`;

const help = {
  'sort': 'Sorts the array in place.',
  'sort.n': 'The number of keys.',
  'sort.h': '`h` is the distance between keys that are compared.',
  'sort.grow': 'Find the first step size to use. `n/3` is rounded down.',
  'sort.while': 'Sort with step `h`, then with smaller steps, ending with 1.',
  'sort.for': 'This is insertion sort, except that the neighbors of a key are `h` positions away.',
  'sort.inner': 'Move the key left in jumps of `h` while it is smaller than the key `h` positions before it.',
  'sort.exch': 'Swap with the key `h` positions to the left.',
  'sort.shrink': 'Integer division gives the previous step size: 13, 4, 1, and then 0, which ends the loop.',
  'sort.end': 'The last pass had `h = 1`, which is plain insertion sort. So the array is sorted.',
  ...assertHelp, ...lessHelp, ...exchHelp,
};

function run(keys, t) {
  const n = keys.length;
  let h = 1, at = null; // slots h apart from `at`, up to `at`, are the group being worked on
  const s = sorter(keys, t, i => at === null || i <= at && (at - i) % h === 0 ? '' : 'dim'), { a, K } = s;
  t.stack.push({ fn: 'sort', vars: { n } });
  let row = 0;
  s.show(null, { row, lo: 0, hi: n - 1, label: 'input' });
  t.step('sort.n', `There are ${n} keys, in positions 0 to ${n - 1}.`);
  while (h < Math.floor(n / 3)) h = 3 * h + 1;
  t.set({ h });
  t.step('sort.grow', `Start with a step of \`h\` = ${h}.`);
  while (h >= 1) {
    s.phase = `h = ${h}`;
    at = null;
    t.set({ i: undefined, j: undefined });
    t.step('sort.while', h === 1 ? 'The last pass has `h` = 1, so it is plain insertion sort. The earlier passes left little to do.' : `${h}-sort the array: put every ${h}th key in order.`);
    for (let i = h; i < n; i++) {
      at = i;
      const key = K(i);
      t.set({ i });
      for (let j = i; ; j -= h) {
        t.set({ j });
        if (j < h) { t.step('sort.inner', `No key is ${h} position${h > 1 ? 's' : ''} before ${key}, so it stops at position ${j}.`, { cmp: [j], ptr: { j } }); break; }
        const left = K(j - h);
        if (!s.less('sort.inner', a[j], a[j - h], {
          marks: { cmp: [j, j - h], ptr: h === 1 ? { j } : { j, 'j-h': j - h } },
          after: r => r ? `${key} is smaller than ${left}, so it has to move left.` : `${key} is not smaller than ${left}, so it stays at position ${j}.`,
        })) break;
        s.exch('sort.exch', j, j - h, { after: () => `${key} jumps from position ${j} to position ${j - h}.` });
      }
    }
    at = null;
    s.box = s.show(null, { row: ++row, lo: 0, hi: n - 1, label: `h=${h}` });
    const was = h;
    h = Math.floor(h / 3);
    t.set({ h, i: undefined, j: undefined });
    t.step('sort.shrink', `The array is ${was}-sorted. ${h ? `The next step size is ${h}.` : 'There are no smaller step sizes, so stop.'}`);
  }
  s.phase = 'Sorted';
  t.step('sort.end', `All ${n} keys are in ascending order.`);
}

export default {
  title: 'Shellsort',
  source: 'https://algs4.cs.princeton.edu/21elementary/Shell.java.html',
  section: 'https://algs4.cs.princeton.edu/21elementary/',
  file: '21elementary/Shell.java',
  java, pseudo, help, run,
  helpers: { less: false, exch: false },
  views: sortViews,
  legend: [['', 'in this group'], ['dim', 'other keys'], ['cmp', 'being compared'], ['ex', 'moving']],
  parse: text => parseKeys(text),
  input: { label: 'Keys to sort', hint: '2 to 20 words or numbers, separated by spaces. The first step size is 4 from 6 keys on, and 13 from 15.' },
  demos: [
    { name: 'Textbook', text: 'S H E L L S O R T E X A M P L E' },
    { name: 'Numbers (starts at h = 4)', text: '42 7 93 18 65 3 71 56 29 84' },
    { name: 'Smallest keys at the end', text: 'M N O P Q R S T U V W X A B C D' },
    { name: 'Already sorted', text: 'A B C D E F G H I J K L' },
    { name: 'Reverse order', text: 'P O N M L K J I H G F E D C B A' },
    { name: 'Random letters', text: () => randomLetters(16) },
  ],
  notes: {
    about: 'Puts an array in order by running insertion sort several times. The first passes compare keys that are far apart, and the last one compares neighbors.',
    facts: [
      ['Time', 'At most O(n^1.5) compares with these step sizes. Usually far fewer.'],
      ['Extra memory', 'O(1). It sorts in place.'],
      ['Stable', 'No. Long jumps can carry a key past others equal to it.'],
    ],
    watch: [
      'Insertion sort moves keys one position at a time. The big steps let a small key at the end travel to the front in a few jumps.',
      'An array that is 4-sorted stays 4-sorted while it is being 1-sorted, so earlier passes are never undone.',
      'Each pass is insertion sort, which is fast on arrays that are nearly in order. By the time `h` is 1, the array nearly is.',
    ],
  },
};
