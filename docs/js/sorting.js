// What the array sorts have in common: less, exch, and drawing a[] with its history.
import { compare } from './keys.js';
import { arrayView } from './views/array.js';
import { traceView } from './views/trace.js';

export const lessJava = `
// is v < w ?
private static boolean less(Comparable v, Comparable w) { //@less
    return v.compareTo(w) < 0; //@less.ret
}
`;
export const exchJava = `
// exchange a[i] and a[j]
private static void exch(Object[] a, int i, int j) { //@exch
    Object swap = a[i]; //@exch.save
    a[i] = a[j]; //@exch.first
    a[j] = swap; //@exch.second
}
`;
export const lessPseudo = `
less(v, w): //@less
    return whether v < w //@less.ret
`;
export const exchPseudo = `
exch(a, i, j): //@exch
    swap ← a[i] //@exch.save
    a[i] ← a[j] //@exch.first
    a[j] ← swap //@exch.second
`;
export const lessHelp = {
  'less': 'Is `v` smaller than `w`?',
  'less.ret': '`compareTo` is negative when the first key is smaller.',
};
export const exchHelp = {
  'exch': 'Swaps the keys at positions `i` and `j`.',
  'exch.save': 'Save the first key, because the next line overwrites it.',
  'exch.first': 'Copy the second key over the first. For a moment it is in both places.',
  'exch.second': 'Put the saved key in the second place.',
};
export const assertHelp = { 'assert': 'A sanity check, which only runs when Java assertions are turned on.' };

export const array = arrayView({ name: 'a[]', above: i => i });
export const trace = traceView();
export const sortViews = { Both: [array, trace], Array: [array], Trace: [trace] };

// base(i) gives the class of a slot that is not being compared or moved.
export function sorter(keys, t, base) {
  const a = keys.map((k, id) => ({ id, k })), boxes = [];
  const s = { a, boxes, phase: '', box: -1 };
  s.K = i => '`' + a[i].k + '`';
  s.range = (l, h) => l === h ? `\`a[${l}]\`` : `\`a[${l}..${h}]\``;
  s.marks = ({ cmp = [], ex = [], ptr = {} } = {}) => ({
    a: [...a], n: a.length, phase: s.phase, ptr, boxes, box: s.box, now: t.steps.length,
    cls: a.map((_, i) => ex.includes(i) ? 'ex' : base(i) + (cmp.includes(i) ? ' cmp' : '')),
  });
  t.snapshot = s.marks;
  // Add a box to the trace, or a new version of an existing one. It appears with the next step.
  s.show = (box, { row, lo, hi, label, cls }) => {
    if (box === null) box = boxes.push({ row, lo, hi, label, versions: [] }) - 1;
    const b = boxes[box];
    b.versions.push({ step: t.steps.length, keys: a.slice(b.lo, b.hi + 1).map(x => x.k), cls });
    return box;
  };
  // less(v, w) called from `line`. after(r) gives the message shown on that line, if there is one.
  s.less = (line, v, w, { enter, after, marks } = {}) => t.call(line, {
    helper: 'less', fn: 'less', vars: { v: v.k, w: w.k }, always: true,
    enter: enter ?? `Is \`${v.k}\` smaller than \`${w.k}\`?`, marks, after: after && (r => [after(r), marks]),
  }, () => {
    const r = compare(v.k, w.k) < 0;
    t.count('compares');
    t.step('less.ret', `\`${v.k}\` is ${r ? '' : 'not '}smaller than \`${w.k}\`, so return ${r}.`, marks);
    return r;
  });
  s.exch = (line, i, j, { enter, after, marks } = {}) => t.call(line, {
    helper: 'exch', fn: 'exch', vars: { i, j }, enter: enter ?? `Exchange ${s.K(i)} and ${s.K(j)}.`, marks: { ex: [i, j] },
    after: () => [after(), { ex: [i, j], ...marks }],
  }, () => {
    const m = { ex: [i, j], ptr: { i, j } }, swap = a[i];
    t.count('exchanges');
    t.set({ swap: swap.k });
    t.step('exch.save', `Save ${s.K(i)} in \`swap\`.`, m);
    a[i] = a[j];
    t.step('exch.first', i === j ? 'Both positions are the same, so nothing changes.' : `Copy ${s.K(j)} into position ${i}.`, m);
    a[j] = swap;
    t.step('exch.second', `Put \`${swap.k}\` into position ${j}.`, m);
  });
  return s;
}
