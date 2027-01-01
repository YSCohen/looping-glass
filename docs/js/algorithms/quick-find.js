import { forestView } from '../views/forest.js';
import { tableView } from '../views/table.js';
import { parse, text, random, input, actions, tinyUF } from '../union-find.js';

const java = `
public QuickFindUF(int n) { //@init
    if (n < 0) {
        throw new IllegalArgumentException("number of elements must be nonnegative");
    }
    count = n; //@init.count
    id = new int[n]; //@init.id
    for (int i = 0; i < n; i++) //@init.for
        id[i] = i; //@init.self
}

public int find(int p) { //@find
    validate(p); //@validate
    return id[p]; //@find.return
}

public void union(int p, int q) { //@union
    validate(p); //@validate
    validate(q); //@validate
    int pID = id[p];   // needed for correctness //@union.p
    int qID = id[q];   // to reduce the number of array accesses //@union.q

    // p and q are already in the same component
    if (pID == qID) return; //@union.same

    for (int i = 0; i < id.length; i++) //@union.for
        if (id[i] == pID) id[i] = qID; //@union.if
    count--; //@union.count
} //@union.end
`;

const pseudo = `
create(n): //@init
    count ← n //@init.count
    id ← new array of n //@init.id
    for i from 0 to n - 1: //@init.for
        id[i] ← i //@init.self

find(p): //@find
    return id[p] //@find.return

union(p, q): //@union
    pID ← id[p] //@union.p
    qID ← id[q] //@union.q

    // p and q are already in the same component
    if pID = qID: stop //@union.same

    for i from 0 to n - 1: //@union.for
        if id[i] = pID: id[i] ← qID //@union.if
    count ← count - 1 //@union.count
    done //@union.end
`;

const help = {
  'init': 'Creates `n` elements, each in a set of its own.',
  'init.count': 'The number of separate sets.',
  'init.id': '`id[i]` names the set that `i` belongs to. Two elements are in the same set exactly when their ids match.',
  'init.for': 'Set up every element.',
  'init.self': 'At first, each element has its own number as its id.',
  'validate': 'Throws an exception if the element is not between 0 and `n-1`.',
  'find': 'Returns the id of the set containing `p`.',
  'find.return': 'One array access. This is why it is called quick-find.',
  'union': 'Merges the set containing `p` with the set containing `q`.',
  'union.p': 'Save `id[p]` first, because the loop changes it partway through.',
  'union.q': 'The id that the merged set will have.',
  'union.same': 'With equal ids, `p` and `q` are already in the same set.',
  'union.for': 'Nothing records which elements are in a set, so every element has to be checked.',
  'union.if': 'Give everything in the first set the id of the second.',
  'union.count': 'Two sets became one.',
  'union.end': 'All elements of both sets now have the same id.',
};

function run({ n, pairs }, t) {
  const id = Array.from({ length: n }, (_, i) => i);
  let phase = '';
  t.snapshot = ({ cmp = [], ex = [], ptr = {} } = {}) => {
    const cls = id.map((_, i) => ex.includes(i) ? 'ex' : cmp.includes(i) ? 'cmp' : '');
    return { parent: [...id], hot: ex.filter(i => id[i] !== i), ptr, cls, phase, table: { cols: [...id.keys()], rows: [{ name: 'id[]', cells: [...id], cls }] } };
  };
  t.stack.push({ fn: 'QuickFindUF', vars: { n } });
  t.counts.sets = n;
  t.step('init.self', `Start with ${n} elements. Each one is alone in its set, with its own number as the id.`);
  t.stack.pop();
  pairs.forEach(([p, q], at) => {
    phase = `union(${p}, ${q})`;
    t.call(null, { fn: 'union', vars: { p, q } }, () => {
      const ptr = p === q ? { 'p,q': p } : { p, q };
      t.step('union', `Union ${at + 1} of ${pairs.length}: merge the sets containing ${p} and ${q}.`, { cmp: [p, q], ptr });
      const pID = id[p], qID = id[q];
      t.set({ pID });
      t.step('union.p', `\`id[${p}]\` is ${pID}.`, { cmp: [p], ptr });
      t.set({ qID });
      t.step('union.q', `\`id[${q}]\` is ${qID}.`, { cmp: [q], ptr });
      if (pID === qID) t.step('union.same', `Both ids are ${pID}, so ${p} and ${q} are already in the same set. Nothing changes.`, { cmp: [p, q], ptr });
      else {
        for (let i = 0; i < n; i++) {
          t.set({ i });
          t.count('elements checked');
          if (id[i] === pID) {
            id[i] = qID;
            t.count('ids changed');
            t.step('union.if', `\`id[${i}]\` is ${pID}, so change it to ${qID}.`, { ex: [i], ptr: { i } });
          } else t.step('union.if', `\`id[${i}]\` is ${id[i]}, not ${pID}, so leave it alone.`, { cmp: [i], ptr: { i } });
        }
        t.counts.sets--;
        t.set({ i: undefined });
        t.step('union.count', t.counts.sets === 1 ? 'Everything is now in one set.' : `${t.counts.sets} sets are left.`);
      }
      if (at === pairs.length - 1) {
        phase = 'Finished';
        t.step('union.end', `All ${pairs.length} unions are done, and ${t.counts.sets === 1 ? '1 set is' : `${t.counts.sets} sets are`} left.`);
      }
    });
  });
}

const forest = forestView(), table = tableView();

export default {
  title: 'Quick-find',
  source: 'https://algs4.cs.princeton.edu/15uf/QuickFindUF.java.html',
  section: 'https://algs4.cs.princeton.edu/15uf/',
  file: '15uf/QuickFindUF.java',
  java, pseudo, help, run, parse, actions, input,
  helpers: {},
  views: { Both: [forest, table], Sets: [forest], Array: [table] },
  legend: [['', 'element'], ['cmp', 'being looked at'], ['ex', 'changing']],
  demos: [
    { name: 'Textbook (tinyUF)', text: tinyUF },
    { name: 'Most ids changed', text: text(8, Array.from({ length: 7 }, (_, i) => [i, i + 1])) },
    { name: 'Fewest ids changed', text: text(8, Array.from({ length: 7 }, (_, i) => [i + 1, 0])) },
    { name: 'Random unions', text: random },
  ],
  notes: {
    about: 'Keeps track of elements that are joined into sets, and tells whether two of them are in the same set. Every element stores the id of its set, so looking it up takes one step, but joining two sets means changing many ids.',
    facts: [
      ['find', 'O(1). One array access.'],
      ['union', 'O(n), because it checks every element.'],
      ['Extra memory', 'One array of length n.'],
    ],
    watch: [
      'Each set is drawn as an element with the others attached to it. The one on top is the element whose number the set uses as its id.',
      'Joining n elements into one set takes n − 1 unions that each check n elements, so about n² steps in total.',
      '`union` changes the ids of `p`\'s set, even when that is the larger set. Compare the two demos with the most and fewest changes.',
      'Quick-union does the opposite: `union` changes only one entry once the two roots are known, but `find` may have to climb a long way.',
    ],
  },
};
