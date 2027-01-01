import { lineActions } from '../actions.js';
import { parseRanges, randomArray, randomRange } from '../ranges.js';
import { rangesView } from '../views/ranges.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public int rsq(int ind) { //@rsq
    assert ind > 0; //@rsq.assert
    int sum = 0; //@rsq.sum
    while (ind > 0) { //@rsq.while
        sum += array[ind]; //@rsq.add
        //Extracting the portion up to the first significant one of the binary representation of 'ind' and decrementing ind by that number
        ind -= ind & (-ind); //@rsq.ind
    }

    return sum; //@rsq.return
}

public int rsq(int a, int b) { //@range
    assert b >= a && a > 0 && b > 0; //@range.assert

    return rsq(b) - rsq(a - 1); //@range.return
}

public void update(int ind, int value) { //@upd
    assert ind > 0; //@upd.assert
    while (ind < array.length) { //@upd.while
        array[ind] += value; //@upd.add
        //Extracting the portion up to the first significant one of the binary representation of 'ind' and incrementing ind by that number
        ind += ind & (-ind); //@upd.ind
    }
}
`;
const pseudo = `
rsq(ind): //@rsq
    sum ← 0 //@rsq.sum
    while ind > 0: //@rsq.while
        add array[ind] to sum //@rsq.add
        subtract the last 1 bit of ind from ind //@rsq.ind
    return sum //@rsq.return

rsq(a, b): //@range
    return rsq(b) - rsq(a - 1) //@range.return

update(ind, value): //@upd
    while ind is in the array: //@upd.while
        add value to array[ind] //@upd.add
        add the last 1 bit of ind to ind //@upd.ind
`;
const help = {
  'rsq': 'Returns the sum of positions 1 to `ind`. The name stands for range sum query.',
  'rsq.assert': 'A sanity check. Positions start at 1.',
  'rsq.sum': 'Nothing has been added yet.',
  'rsq.while': 'Go on until there is nothing left to cover.',
  'rsq.add': '`array[ind]` is the sum of the positions that end at `ind`. Its length is the last 1 bit of `ind`.',
  'rsq.ind': '`ind & (-ind)` is the last 1 bit of `ind`. Taking it away leads to the position just before this range.',
  'rsq.return': 'The ranges covered everything from 1 to `ind`.',
  'range': 'Returns the sum of positions `a` to `b`.',
  'range.assert': 'A sanity check on the two positions.',
  'range.return': 'Everything up to `b`, without everything before `a`.',
  'upd': 'Adds `value` to position `ind`.',
  'upd.assert': 'A sanity check. Positions start at 1.',
  'upd.while': 'Go on until the end of the array.',
  'upd.add': 'This range contains the position, so its sum changes too.',
  'upd.ind': 'Adding the last 1 bit leads to the next larger range that contains this one.',
};

const low = i => i & -i;

function run({ start, ops }, t) {
  const n = start.length, array = Array(n + 1).fill(0), values = [0, ...start], results = [], bin = i => i.toString(2).padStart(n.toString(2).length, '0');
  const top = Math.floor(Math.log2(n)), span = i => low(i) === 1 ? `position ${i}` : `positions ${i - low(i) + 1} to ${i}`;
  let phase = '', plus = [], minus = [];
  for (let i = 1; i <= n; i++) for (let k = i; k <= n; k += low(k)) array[k] += start[i - 1];
  t.snapshot = ({ ex = null, cmp = null, slot = null } = {}) => {
    const cls = i => i === ex ? 'ex' : (plus.includes(i) ? minus.includes(i) ? 'dim' : 'done' : minus.includes(i) ? 'L' : '') + (i === cmp ? ' cmp' : '');
    const covered = i => { const on = l => l.some(k => k - low(k) < i && i <= k); return on(plus) && !on(minus); };
    return {
      phase, results: [...results], array: [...array],
      ranges: { name: 'numbers', first: 1, rows: top + 1, values: values.slice(1).map((label, k) => ({ label, cls: k + 1 === slot ? 'ex' : covered(k + 1) ? 'cmp' : '' })),
        bars: array.slice(1).map((label, k) => ({ id: k + 1, row: top - Math.log2(low(k + 1)), lo: k + 1 - low(k + 1), hi: k, label, sub: '', corner: k + 1, cls: cls(k + 1) })) },
      table: { cols: array.slice(1).map((_, k) => k + 1), rows: [
        { name: 'in binary', cells: array.slice(1).map((_, k) => bin(k + 1)), cls: array.slice(1).map((_, k) => k + 1 === ex || k + 1 === cmp ? 'bits cmp' : 'bits faint') },
        { name: 'array[]', cells: array.slice(1), cls: array.slice(1).map((_, k) => k + 1 === ex ? 'ex' : '') },
      ] },
      strips: [{ name: 'returned', items: results.map(label => ({ label })) }],
    };
  };

  function rsq(ind, used) {
    let sum = 0;
    if (!ind) { t.step('rsq.return', 'There is nothing before position 1, so the sum is 0.'); return 0; }
    while (ind > 0) {
      used.push(ind);
      sum += array[ind];
      t.count('ranges used');
      t.set({ ind, sum });
      t.step('rsq.add', `\`array[${ind}]\` is the sum of ${span(ind)}. Add ${array[ind]}, which makes ${sum}.`, { ex: ind });
      const next = ind - low(ind);
      t.set({ ind: next });
      t.step('rsq.ind', `${ind} is ${bin(ind)} in binary. Take away its last 1 bit, ${low(ind)}, which leaves ${next}. ${next ? `So positions 1 to ${next} are still missing.` : 'Nothing is missing any more.'}`, { cmp: next });
      ind = next;
    }
    t.step('rsq.return', `Return ${sum}.`);
    return sum;
  }

  for (const { op, args: [a, b] } of ops) {
    plus = [];
    minus = [];
    phase = `${op}(${a}, ${b})`;
    if (op === 'rsq') t.call(null, { fn: 'rsq', vars: { a, b } }, () => {
      const x = t.call('range.return', { fn: 'rsq', vars: { ind: b }, enter: `First add up everything from 1 to ${b}.` }, () => rsq(b, plus));
      const y = t.call('range.return', { fn: 'rsq', vars: { ind: a - 1 }, enter: `Then add up everything before ${a}, to take it away again.` }, () => rsq(a - 1, minus));
      results.push(x - y);
      t.step('range.return', `The sum of ${a === b ? `position ${a}` : `positions ${a} to ${b}`} is \`${x} − ${y < 0 ? `(${y})` : y} = ${x - y}\`.`);
    });
    else t.call(null, { fn: 'update', vars: { ind: a, value: b } }, () => {
      values[a] += b;
      let ind = a;
      while (ind <= n) {
        array[ind] += b;
        t.count('ranges changed');
        t.set({ ind });
        t.step('upd.add', `\`array[${ind}]\` is the sum of ${span(ind)}, and that includes ${a}. Add ${b}, which makes ${array[ind]}.`, { ex: ind, slot: a });
        const next = ind + low(ind);
        t.set({ ind: next });
        t.step('upd.ind', `${ind} is ${bin(ind)} in binary. Add its last 1 bit, ${low(ind)}, which makes ${next}. ${next <= n ? 'That is the next range with this position in it.' : 'That is past the end.'}`, { cmp: next, slot: a });
        ind = next;
      }
      t.step('upd.while', `Every sum that includes position ${a} has been changed.`, { slot: a });
    });
  }
}

const kinds = { rsq: ['from', 'to'], update: ['index', 'value'] };
export default {
  title: 'Fenwick tree',
  source: 'https://algs4.cs.princeton.edu/99misc/FenwickTree.java.html',
  section: 'https://algs4.cs.princeton.edu/99misc/',
  file: '99misc/FenwickTree.java',
  java, pseudo, help, run,
  parse: text => parseRanges(text, kinds, 1),
  actions: lineActions({ rsq: ['a', 'b'], update: ['ind', 'value'] }),
  helpers: {},
  views: { Both: [rangesView(), tableView(), stripView()], Ranges: [rangesView(), stripView()] },
  legend: [['', 'sum of the positions below it'], ['ex', 'current'], ['done', 'added'], ['L', 'taken away'], ['dim', 'both, so it cancels out']],
  input: { label: 'The numbers, then one operation per line', hint: 'Start with a line such as "array 3 1 4 1 5", with 2 to 16 whole numbers. Then rsq with two positions, or update with a position and the amount to add. Positions start at 1.', rows: 6 },
  demos: [
    { name: 'Sums', text: 'array 3 2 5 1 4 7 0 6 2 8 1 3\nrsq 1 7\nrsq 4 11\nrsq 5 5' },
    { name: 'Changing a number', text: 'array 3 2 5 1 4 7 0 6 2 8 1 3\nupdate 5 10\nrsq 4 11' },
    { name: 'Building it from zeros', text: 'array 0 0 0 0 0 0 0 0\nupdate 1 3\nupdate 2 2\nupdate 3 5\nupdate 4 1\nupdate 5 4\nupdate 6 7' },
    { name: 'The most and the fewest steps', text: `array ${Array(16).fill(1).join(' ')}\nrsq 1 15\nrsq 1 16\nupdate 1 5\nupdate 16 5` },
    { name: 'Random operations', text: () => `${randomArray(12)}\nrsq ${randomRange(1, 12)}\nupdate ${1 + Math.floor(Math.random() * 12)} ${1 + Math.floor(Math.random() * 20)}\nrsq ${randomRange(1, 12)}` },
  ],
  notes: {
    title: 'Fenwick tree (binary indexed tree)',
    about: 'Keeps an array of numbers whose values can change, and quickly adds up any part of it. It stores sums of some ranges, chosen so that every sum from the start can be put together from a few of them.',
    facts: [
      ['rsq, update', 'O(log n). At most one range for every bit of the position.'],
      ['Extra memory', 'None. It needs one number for each position, just like an ordinary array.'],
    ],
    watch: [
      'The range that ends at a position has the length of its last 1 bit. Position 12 is 1100 in binary, so its range has 4 numbers.',
      'The row of numbers at the bottom is not stored anywhere. The page shows it only to make the sums easy to check.',
      'With an ordinary array, changing a number is quick and adding many up is slow. With an array of running totals, it is the other way around. This is fast at both.',
      'A segment tree can also find the smallest number in a range, and change many numbers at once. It needs more memory, and more code.',
      'It works for sums because they can be taken away again. The smallest number up to `b` and the smallest before `a` don\'t tell the smallest in between.',
    ],
  },
};
