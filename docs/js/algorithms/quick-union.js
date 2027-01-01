import { forestView } from '../views/forest.js';
import { tableView } from '../views/table.js';
import { parse, text, random, input, actions, tinyUF } from '../union-find.js';

const java = `
public QuickUnionUF(int n) { //@init
    if (n < 0) {
        throw new IllegalArgumentException("number of elements must be nonnegative");
    }

    parent = new int[n]; //@init.parent
    count = n; //@init.count
    for (int i = 0; i < n; i++) { //@init.for
        parent[i] = i; //@init.self
    }
}

public void union(int p, int q) { //@union
    int rootP = find(p); //@union.p
    int rootQ = find(q); //@union.q
    if (rootP == rootQ) return; //@union.same
    parent[rootP] = rootQ; //@union.link
    count--; //@union.count
} //@union.end

public int find(int p) { //@find
    validate(p); //@find.validate
    while (p != parent[p]) //@find.while
        p = parent[p]; //@find.up
    return p; //@find.return
}
`;

const pseudo = `
create(n): //@init
    parent ← new array of n //@init.parent
    count ← n //@init.count
    for i from 0 to n - 1: //@init.for
        parent[i] ← i //@init.self

union(p, q): //@union
    rootP ← find(p) //@union.p
    rootQ ← find(q) //@union.q
    if rootP = rootQ: stop //@union.same
    parent[rootP] ← rootQ //@union.link
    count ← count - 1 //@union.count
    done //@union.end

find(p): //@find
    while p is not its own parent: //@find.while
        p ← parent[p] //@find.up
    return p //@find.return
`;

const help = {
  'init': 'Creates `n` elements, each in a set of its own.',
  'init.parent': '`parent[i]` is the element that `i` points to. The links form trees, one tree per set.',
  'init.count': 'The number of separate sets.',
  'init.for': 'Set up every element.',
  'init.self': 'A root is an element that points to itself. At the start, every element is a root.',
  'union': 'Merges the set containing `p` with the set containing `q`.',
  'union.p': 'The root identifies the whole set, so look up the root of `p`.',
  'union.q': 'Look up the root of `q`.',
  'union.same': 'With the same root, `p` and `q` are already in the same set.',
  'union.link': "Point `p`'s root at `q`'s root. One change moves the whole tree, but the trees can get tall.",
  'union.count': 'Two sets became one.',
  'union.end': '`p` and `q` now have the same root.',
  'find': 'Returns the root of the tree containing `p`.',
  'find.validate': 'Throws an exception if `p` is not between 0 and `n-1`.',
  'find.while': 'Only a root is its own parent, so keep climbing until that is true.',
  'find.up': 'Follow the parent link one level up.',
  'find.return': '`p` has climbed all the way to the root.',
};

function run({ n, pairs }, t) {
  const parent = Array.from({ length: n }, (_, i) => i);
  let phase = '', hot = [];
  t.snapshot = ({ cmp = [], ex = [], ptr = {}, pc = [] } = {}) => ({
    parent: [...parent], hot: [...hot], ptr, phase,
    cls: parent.map((_, i) => ex.includes(i) ? 'ex' : cmp.includes(i) ? 'cmp' : ''),
    table: { cols: [...parent.keys()], rows: [{ name: 'parent[]', cells: [...parent], cls: parent.map((_, i) => pc.includes(i) ? 'ex' : hot.includes(i) ? 'cmp' : '') }] },
  });
  const find = (line, x, name) => t.call(line, {
    helper: 'find', fn: 'find', vars: { p: x }, always: true, enter: `Find the root of ${x}.`, marks: { cmp: [x], ptr: { p: x } },
    after: ([root, links]) => {
      t.set({ [name]: root });
      return [`The root of ${x} is ${root}${links ? `, ${links} link${links > 1 ? 's' : ''} up` : '. It is a root itself'}.`, { cmp: [root], ptr: { [name]: root } }];
    },
  }, () => {
    let p = x, links = 0;
    while (p !== parent[p]) {
      t.step('find.while', `\`parent[${p}]\` is ${parent[p]}, so ${p} is not a root.`, { ex: [p], ptr: { p } });
      hot.push(p);
      p = parent[p];
      links++;
      t.count('links followed');
      t.set({ p });
      t.step('find.up', `Follow the link up to ${p}.`, { ex: [p], ptr: { p } });
    }
    t.step('find.while', `\`parent[${p}]\` is ${p} itself, so ${p} is the root.`, { cmp: [p], ptr: { p } });
    t.step('find.return', `Return ${p}.`, { cmp: [p], ptr: { p } });
    hot = [];
    return [p, links];
  })[0];

  t.stack.push({ fn: 'QuickUnionUF', vars: { n } });
  t.counts.sets = n;
  t.step('init.self', `Start with ${n} elements. Each one is its own root.`);
  t.stack.pop();
  pairs.forEach(([p, q], at) => {
    phase = `union(${p}, ${q})`;
    t.call(null, { fn: 'union', vars: { p, q } }, () => {
      t.step('union', `Union ${at + 1} of ${pairs.length}: merge the sets containing ${p} and ${q}.`, { cmp: [p, q], ptr: p === q ? { 'p,q': p } : { p, q } });
      const rootP = find('union.p', p, 'rootP'), rootQ = find('union.q', q, 'rootQ');
      if (rootP === rootQ) t.step('union.same', `Both have root ${rootP}, so ${p} and ${q} are already in the same set. Nothing changes.`, { cmp: [rootP], ptr: { 'rootP,rootQ': rootP } });
      else {
        parent[rootP] = rootQ;
        hot = [rootP];
        t.step('union.link', `Point ${rootP} at ${rootQ}. One link moves the whole tree.`, { ex: [rootP], cmp: [rootQ], pc: [rootP], ptr: { rootP, rootQ } });
        hot = [];
        t.counts.sets--;
        t.step('union.count', t.counts.sets === 1 ? 'Everything is now in one set.' : `${t.counts.sets} sets are left.`);
      }
      if (at === pairs.length - 1) {
        phase = 'Finished';
        const depth = i => parent[i] === i ? 0 : 1 + depth(parent[i]), h = Math.max(...parent.map((_, i) => depth(i)));
        t.step('union.end', `All ${pairs.length} unions are done. The deepest element is ${h} link${h === 1 ? '' : 's'} from its root.`);
      }
    });
  });
}

const forest = forestView(), table = tableView();

export default {
  title: 'Quick-union',
  source: 'https://algs4.cs.princeton.edu/15uf/QuickUnionUF.java.html',
  section: 'https://algs4.cs.princeton.edu/15uf/',
  file: '15uf/QuickUnionUF.java',
  java, pseudo, help, run, parse, actions, input,
  helpers: { find: true },
  views: { Both: [forest, table], Trees: [forest], Array: [table] },
  legend: [['', 'element'], ['ex', 'current or changing'], ['cmp', 'being looked at']],
  demos: [
    { name: 'Textbook (tinyUF)', text: tinyUF },
    { name: 'One long chain (worst case)', text: text(10, Array.from({ length: 9 }, (_, i) => [0, i + 1])) },
    { name: 'A flat tree', text: text(10, Array.from({ length: 9 }, (_, i) => [i + 1, 0])) },
    { name: 'Random unions', text: random },
  ],
  notes: {
    about: 'Keeps track of elements that are joined into sets, and tells whether two of them are in the same set. Each set is a tree, and the root of the tree stands for the set. Joining two sets puts one root under the other.',
    facts: [
      ['find, union', 'Up to O(n), because a tree can be a single long chain.'],
      ['Changing links', '`union` changes only one array entry. The time goes into finding the two roots.'],
      ['Extra memory', 'One array of length n.'],
    ],
    watch: [
      "`p`'s root always goes under `q`'s root, whichever tree is larger. That is what lets trees get tall.",
      'Unioning 0 with 1, 2, 3 and so on puts the growing tree under a single element every time. Each `find` then climbs the whole chain.',
      'Weighted quick-union fixes this by always putting the smaller tree under the larger one. Try the same demo there.',
    ],
  },
};
