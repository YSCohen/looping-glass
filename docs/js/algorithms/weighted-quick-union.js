import { forestView } from '../views/forest.js';
import { tableView } from '../views/table.js';
import { parse, text, random, input, actions, tinyUF } from '../union-find.js';

const java = compress => `
public ${compress ? 'WeightedQuickUnionPathCompressionUF' : 'WeightedQuickUnionUF'}(int n) { //@init
    if (n < 0) {
        throw new IllegalArgumentException("number of elements must be nonnegative");
    }

    count = n; //@init.count
    parent = new int[n]; //@init.parent
    size = new int[n]; //@init.size
    for (int i = 0; i < n; i++) { //@init.for
        parent[i] = i; //@init.self
        size[i] = 1; //@init.one
    }
}

public void union(int p, int q) { //@union
    int rootP = find(p); //@union.p
    int rootQ = find(q); //@union.q
    if (rootP == rootQ) return; //@union.same

    // make smaller root point to larger one
    if (size[rootP] < size[rootQ]) { //@union.if
        parent[rootP] = rootQ; //@union.pq
        size[rootQ] += size[rootP]; //@union.pqsize
    }
    else {
        parent[rootQ] = rootP; //@union.qp
        size[rootP] += size[rootQ]; //@union.qpsize
    }
    count--; //@union.count
} //@union.end

public int find(int p) { //@find
    validate(p); //@find.validate
${compress ? `    int root = p; //@find.root
    while (root != parent[root]) //@find.while
        root = parent[root]; //@find.up
    while (p != root) { //@find.again
        int newp = parent[p]; //@find.newp
        parent[p] = root; //@find.link
        p = newp; //@find.next
    }
    return root; //@find.return` : `    while (p != parent[p]) //@find.while
        p = parent[p]; //@find.up
    return p; //@find.return`}
}
`;

const pseudo = compress => `
create(n): //@init
    count ← n //@init.count
    parent ← new array of n //@init.parent
    size ← new array of n //@init.size
    for i from 0 to n - 1: //@init.for
        parent[i] ← i //@init.self
        size[i] ← 1 //@init.one

union(p, q): //@union
    rootP ← find(p) //@union.p
    rootQ ← find(q) //@union.q
    if rootP = rootQ: stop //@union.same

    // make smaller root point to larger one
    if size[rootP] < size[rootQ]: //@union.if
        parent[rootP] ← rootQ //@union.pq
        size[rootQ] ← size[rootQ] + size[rootP] //@union.pqsize
    else:
        parent[rootQ] ← rootP //@union.qp
        size[rootP] ← size[rootP] + size[rootQ] //@union.qpsize
    count ← count - 1 //@union.count
    done //@union.end

find(p): //@find
${compress ? `    root ← p //@find.root
    while root is not its own parent: //@find.while
        root ← parent[root] //@find.up
    while p ≠ root: //@find.again
        newp ← parent[p] //@find.newp
        parent[p] ← root //@find.link
        p ← newp //@find.next
    return root //@find.return` : `    while p is not its own parent: //@find.while
        p ← parent[p] //@find.up
    return p //@find.return`}
`;

const help = compress => ({
  'init': 'Creates `n` elements, each in a set of its own.',
  'init.count': 'The number of separate sets.',
  'init.parent': '`parent[i]` is the element that `i` points to. The links form trees, one tree per set.',
  'init.size': '`size[i]` is the number of elements in the tree with root `i`. It is only meaningful while `i` is a root.',
  'init.for': 'Set up every element.',
  'init.self': 'A root is an element that points to itself. At the start, every element is a root.',
  'init.one': 'Each tree starts with one element.',
  'union': 'Merges the set containing `p` with the set containing `q`.',
  'union.p': 'The root identifies the whole set, so look up the root of `p`.',
  'union.q': 'Look up the root of `q`.',
  'union.same': 'With the same root, `p` and `q` are already in the same set. There is nothing to merge.',
  'union.if': 'The weighting. Compare tree sizes, so that the smaller tree goes under the larger one. In a tie, the `else` branch runs.',
  'union.pq': "Link `p`'s root to `q`'s root. This one change moves the whole tree.",
  'union.pqsize': 'The larger tree gains all the elements of the smaller one.',
  'union.qp': "Link `q`'s root to `p`'s root. This one change moves the whole tree.",
  'union.qpsize': "`p`'s tree gains all the elements of `q`'s tree.",
  'union.count': 'Two sets became one.',
  'union.end': '`p` and `q` now have the same root.',
  'find': 'Returns the root of the tree containing `p`. Two elements are in the same set exactly when `find` gives the same root.',
  'find.validate': 'Throws an exception if `p` is not between 0 and `n-1`.',
  'find.while': 'Only a root is its own parent, so keep climbing until that is true.',
  'find.up': 'Follow the parent link one level up.',
  ...(compress ? {
    'find.root': 'Start climbing from `p`. `p` itself is kept for the second loop.',
    'find.again': 'Path compression. Go up the same path a second time, now that the root is known.',
    'find.newp': 'Remember the next element on the path, because the next line overwrites the link to it.',
    'find.link': 'Point `p` straight at the root. Future finds from here take one step.',
    'find.next': 'Move up to the next element of the old path.',
    'find.return': 'The root.',
  } : { 'find.return': '`p` has climbed all the way to the root.' }),
});

function run({ n, pairs }, t, { compress }) {
  const parent = [], size = [];
  let phase = '', hot = [];
  const cls = (i, cmp, ex) => ex.includes(i) ? 'ex' : cmp.includes(i) ? 'cmp' : '';
  t.snapshot = ({ cmp = [], ex = [], ptr = {}, pc = [], sc = [] }) => ({
    parent: parent.map((p, i) => p ?? i), size: [...size], phase, hot: [...hot], ptr,
    cls: parent.map((_, i) => cls(i, cmp, ex)),
    table: {
      cols: [...parent.keys()],
      rows: [
        { name: 'parent[]', cells: [...parent], cls: parent.map((_, i) => pc.includes(i) ? 'ex' : hot.includes(i) ? 'cmp' : '') },
        { name: 'size[]', cells: [...size], cls: size.map((_, i) => sc.includes(i) ? 'ex' : parent[i] !== i ? 'faint' : '') },
      ],
    },
  });
  const c = x => '`' + x + '`';

  const find = (line, x, name) => t.call(line, {
    helper: 'find', fn: 'find', vars: { p: x }, always: true,
    enter: `Find the root of ${x}.`, marks: { cmp: [x], ptr: { p: x } },
    after: ([root, links]) => {
      t.set({ [name]: root });
      const m = `The root of ${x} is ${root}${links ? `, ${links} link${links > 1 ? 's' : ''} up` : '. It is a root itself'}.`;
      return [m + (compress && links > 1 ? ' Everything on the path now points straight at it.' : ''), { cmp: [root], ptr: { [name]: root } }];
    },
  }, () => {
    let p = x, links = 0;
    hot = [];
    if (compress) {
      let root = p;
      t.set({ root });
      t.step('find.root', `Start climbing from ${p}.`, { ex: [root], ptr: { p, root } });
      while (root !== parent[root]) {
        t.step('find.while', `\`parent[${root}]\` is ${parent[root]}, so ${root} is not a root.`, { ex: [root], ptr: { p, root } });
        hot.push(root);
        root = parent[root];
        links++;
        t.count('links followed');
        t.set({ root });
        t.step('find.up', `Follow the link up to ${root}.`, { ex: [root], ptr: { p, root } });
      }
      t.step('find.while', `\`parent[${root}]\` is ${root} itself, so ${root} is the root.`, { cmp: [root], ptr: { p, root } });
      while (p !== root) {
        t.step('find.again', `${p} is not the root, so make it point there directly.`, { ex: [p], cmp: [root], ptr: { p, root } });
        const newp = parent[p];
        t.set({ newp });
        t.step('find.newp', `Remember that ${newp} is next on the path.`, { ex: [p], cmp: [root], ptr: { p, newp, root } });
        parent[p] = root;
        t.step('find.link', newp === root ? `${p} already pointed at the root, so nothing changes.` : `${p} now points straight at the root, ${root}, instead of ${newp}.`,
          { ex: [p], cmp: [root], pc: [p], ptr: { p, newp, root } });
        hot = hot.filter(h => h !== p);
        p = newp;
        t.set({ p, newp: undefined });
        t.step('find.next', `Move on to ${p}.`, { ex: [p], cmp: [root], ptr: { p, root } });
      }
      t.step('find.again', `\`p\` has reached the root, so the path is compressed.`, { cmp: [root], ptr: { p, root } });
    } else {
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
    }
    t.step('find.return', `Return ${p}.`, { cmp: [p], ptr: { p } });
    hot = [];
    return [p, links];
  })[0];

  t.stack.push({ fn: compress ? 'WeightedQuickUnionPathCompressionUF' : 'WeightedQuickUnionUF', vars: { n } });
  t.counts.sets = n;
  for (let i = 0; i < n; i++) { parent.push(i); size.push(1); }
  t.step('init.for', `Start with ${n} elements. Each one is its own root, in a tree of size 1.`);
  t.stack.pop();

  pairs.forEach(([p, q], at) => {
    phase = `union(${p}, ${q})`;
    const last = at === pairs.length - 1;
    t.call(null, { fn: 'union', vars: { p, q } }, () => {
      t.step('union', `Union ${at + 1} of ${pairs.length}: merge the sets containing ${p} and ${q}.`, { cmp: [p, q], ptr: p === q ? { 'p,q': p } : { p, q } });
      const rootP = find('union.p', p, 'rootP'), rootQ = find('union.q', q, 'rootQ');
      const ptr = rootP === rootQ ? { 'rootP,rootQ': rootP } : { rootP, rootQ };
      if (rootP === rootQ) t.step('union.same', `Both have root ${rootP}, so ${p} and ${q} are already in the same set. Nothing changes.`, { cmp: [rootP], ptr });
      else {
        const a = size[rootP], b = size[rootQ], less = a < b;
        t.step('union.if', less ? `${rootP}'s tree has ${a} and ${rootQ}'s has ${b}. ${rootP}'s is smaller, so it goes underneath.`
          : a === b ? `Both trees have size ${a}. \`${a} < ${b}\` is false, so the \`else\` branch puts ${rootQ} under ${rootP}.`
            : `${rootP}'s tree has ${a} and ${rootQ}'s has ${b}. ${rootQ}'s is smaller, so it goes underneath.`, { cmp: [rootP, rootQ], ptr });
        const [child, root, tag] = less ? [rootP, rootQ, 'union.pq'] : [rootQ, rootP, 'union.qp'];
        parent[child] = root;
        hot = [child];
        t.step(tag, `Point ${child} at ${root}. One link moves the whole tree.`, { ex: [child], cmp: [root], pc: [child], ptr });
        const was = size[root];
        size[root] += size[child];
        t.step(tag + 'size', `${root}'s tree now has \`${was} + ${size[child]} = ${size[root]}\` elements.`, { cmp: [root], sc: [root], ptr });
        hot = [];
        t.counts.sets--;
        t.step('union.count', t.counts.sets === 1 ? 'Everything is now in one set.' : `${t.counts.sets} sets are left.`, { cmp: [root] });
      }
      if (last) {
        phase = 'Finished';
        const depth = i => parent[i] === i ? 0 : 1 + depth(parent[i]);
        const h = Math.max(...parent.map((_, i) => depth(i))), k = t.counts.sets;
        t.step('union.end', `All ${pairs.length} unions are done. There ${k === 1 ? 'is 1 set' : `are ${k} sets`}, and no element is more than ${h} link${h === 1 ? '' : 's'} from its root.`);
      }
    });
  });
}

const doubling = n => {
  const r = [];
  for (let s = 1; s < n; s *= 2) for (let i = 0; i < n; i += 2 * s) r.push([i, i + s]);
  return r;
};
const forest = forestView(), table = tableView();

export default {
  title: 'Weighted quick-union',
  source: o => `https://algs4.cs.princeton.edu/15uf/${o.compress ? 'WeightedQuickUnionPathCompressionUF' : 'WeightedQuickUnionUF'}.java.html`,
  section: 'https://algs4.cs.princeton.edu/15uf/',
  file: o => `15uf/${o.compress ? 'WeightedQuickUnionPathCompressionUF' : 'WeightedQuickUnionUF'}.java`,
  java: o => java(o.compress), pseudo: o => pseudo(o.compress), help: o => help(o.compress), run, parse, actions,
  options: [{ key: 'compress', label: 'Path compression', choices: [[false, 'Off'], [true, 'On']] }],
  helpers: { find: true },
  views: { Both: [forest, table], Trees: [forest], Arrays: [table] },
  legend: [['', 'element'], ['ex', 'current or changing'], ['cmp', 'being looked at']],
  input,
  demos: [
    { name: 'Textbook (tinyUF)', text: tinyUF },
    { name: 'Tallest possible tree', text: text(16, doubling(16)) },
    { name: 'Path compression on a tall tree', text: text(16, [...doubling(16), [15, 13], [11, 7], [14, 15]]), opts: { compress: true } },
    { name: 'A chain in plain quick-union', text: text(10, Array.from({ length: 9 }, (_, i) => [0, i + 1])) },
    { name: 'Random unions', text: random },
  ],
  notes: {
    about: 'Keeps track of elements that are joined into sets, and tells whether two of them are in the same set. Each set is a tree, and the smaller tree always goes under the larger one, so that the trees stay short.',
    facts: [
      ['find, union', 'O(log n) in the worst case. No element is ever more than lg n links from its root.'],
      ['With path compression', 'Nearly constant per operation, averaged over a whole run of operations.'],
      ['Extra memory', 'Two arrays of length n.'],
    ],
    watch: [
      'An element gets one link deeper only when its tree goes under one at least as large. Its tree at least doubles each time, which is why the depth stays at lg n or less.',
      'The tallest tree comes from always merging trees of equal size.',
      'Unioning 0 with 1, 2, 3 and so on makes one long chain in plain quick-union. With weighting, every new element attaches directly to the root.',
      'Path compression changes `parent[]` but not `size[]`. The sizes of non-root elements go out of date, but they are never read again.',
    ],
  },
};
