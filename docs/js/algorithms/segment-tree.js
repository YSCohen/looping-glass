import { lineActions } from '../actions.js';
import { parseRanges, randomArray, randomRange } from '../ranges.js';
import { rangesView } from '../views/ranges.js';
import { stripView } from '../views/strip.js';

const java = `
//Initialize the Nodes of the Segment tree
private void build(int v, int from, int size) { //@build
    heap[v] = new Node(); //@build.new
    heap[v].from = from; //@build.from
    heap[v].to = from + size - 1; //@build.to

    if (size == 1) { //@build.if
        heap[v].sum = array[from]; //@build.leafSum
        heap[v].min = array[from]; //@build.leafMin
    } else {
        //Build childs
        build(2 * v, from, size / 2); //@build.left
        build(2 * v + 1, from + size / 2, size - size / 2); //@build.right

        heap[v].sum = heap[2 * v].sum + heap[2 * v + 1].sum; //@build.sum
        //min = min of the children
        heap[v].min = Math.min(heap[2 * v].min, heap[2 * v + 1].min); //@build.min
    }
}

private int rsq(int v, int from, int to) { //@rsq
    Node n = heap[v]; //@rsq.n

    //If you did a range update that contained this node, you can infer the Sum without going down the tree
    if (n.pendingVal != null && contains(n.from, n.to, from, to)) { //@rsq.pendingIf
        return (to - from + 1) * n.pendingVal; //@rsq.pending
    }

    if (contains(from, to, n.from, n.to)) { //@rsq.inIf
        return heap[v].sum; //@rsq.in
    }

    if (intersects(from, to, n.from, n.to)) { //@rsq.part
        propagate(v); //@rsq.propagate
        int leftSum = rsq(2 * v, from, to); //@rsq.left
        int rightSum = rsq(2 * v + 1, from, to); //@rsq.right

        return leftSum + rightSum; //@rsq.add
    }

    return 0; //@rsq.out
}

private int rMinQ(int v, int from, int to) { //@min
    Node n = heap[v]; //@min.n


    //If you did a range update that contained this node, you can infer the Min value without going down the tree
    if (n.pendingVal != null && contains(n.from, n.to, from, to)) { //@min.pendingIf
        return n.pendingVal; //@min.pending
    }

    if (contains(from, to, n.from, n.to)) { //@min.inIf
        return heap[v].min; //@min.in
    }

    if (intersects(from, to, n.from, n.to)) { //@min.part
        propagate(v); //@min.propagate
        int leftMin = rMinQ(2 * v, from, to); //@min.left
        int rightMin = rMinQ(2 * v + 1, from, to); //@min.right

        return Math.min(leftMin, rightMin); //@min.least
    }

    return Integer.MAX_VALUE; //@min.out
}

private void update(int v, int from, int to, int value) { //@upd

    //The Node of the heap tree represents a range of the array with bounds: [n.from, n.to]
    Node n = heap[v]; //@upd.n

    if (contains(from, to, n.from, n.to)) { //@upd.inIf
        change(n, value); //@upd.change
        return; //@upd.return
    }

    if (n.size() == 1) return; //@upd.leaf

    if (intersects(from, to, n.from, n.to)) { //@upd.part
        propagate(v); //@upd.propagate

        update(2 * v, from, to, value); //@upd.left
        update(2 * v + 1, from, to, value); //@upd.right

        n.sum = heap[2 * v].sum + heap[2 * v + 1].sum; //@upd.sum
        n.min = Math.min(heap[2 * v].min, heap[2 * v + 1].min); //@upd.min
    }
}

//Propagate temporal values to children
private void propagate(int v) { //@prop
    Node n = heap[v]; //@prop.n

    if (n.pendingVal != null) { //@prop.if
        change(heap[2 * v], n.pendingVal); //@prop.left
        change(heap[2 * v + 1], n.pendingVal); //@prop.right
        n.pendingVal = null; //unset the pending propagation value //@prop.clear
    }
}

//Save the temporal values that will be propagated lazily
private void change(Node n, int value) { //@chg
    n.pendingVal = value; //@chg.pending
    n.sum = n.size() * value; //@chg.sum
    n.min = value; //@chg.min
    array[n.from] = value; //@chg.array

}
`;
const pseudo = `
// make the nodes
build(v, from, size): //@build
    heap[v] ← new node for size positions, starting at from //@build.new
    if size = 1: //@build.if
        sum and min of heap[v] ← array[from] //@build.leafSum
    otherwise:
        build(2v, from, size / 2) //@build.left
        build(2v + 1, from + size / 2, the rest of size) //@build.right
        sum of heap[v] ← sums of its two children together //@build.sum
        min of heap[v] ← smaller min of its two children //@build.min

rsq(v, from, to): //@rsq
    n ← heap[v] //@rsq.n
    if an update waits at n, and n contains the whole range: //@rsq.pendingIf
        return the length of the range times that value //@rsq.pending
    if the range contains n: return the sum of n //@rsq.in
    if they overlap: //@rsq.part
        propagate(v) //@rsq.propagate
        leftSum ← rsq(2v, from, to) //@rsq.left
        rightSum ← rsq(2v + 1, from, to) //@rsq.right
        return leftSum + rightSum //@rsq.add
    return 0 //@rsq.out

rMinQ(v, from, to): //@min
    n ← heap[v] //@min.n
    if an update waits at n, and n contains the whole range: //@min.pendingIf
        return that value //@min.pending
    if the range contains n: return the min of n //@min.in
    if they overlap: //@min.part
        propagate(v) //@min.propagate
        leftMin ← rMinQ(2v, from, to) //@min.left
        rightMin ← rMinQ(2v + 1, from, to) //@min.right
        return the smaller of leftMin and rightMin //@min.least
    return the largest possible number //@min.out

update(v, from, to, value): //@upd
    n ← heap[v] //@upd.n
    if the range contains n: //@upd.inIf
        change(n, value) //@upd.change
        stop //@upd.return
    if n has only one position: stop //@upd.leaf
    if they overlap: //@upd.part
        propagate(v) //@upd.propagate
        update(2v, from, to, value) //@upd.left
        update(2v + 1, from, to, value) //@upd.right
        sum of n ← sums of its two children together //@upd.sum
        min of n ← smaller min of its two children //@upd.min

// pass a waiting update on to the children
propagate(v): //@prop
    n ← heap[v] //@prop.n
    if an update waits at n: //@prop.if
        change(heap[2v], waiting value) //@prop.left
        change(heap[2v + 1], waiting value) //@prop.right
        nothing waits at n any more //@prop.clear

// change all the positions of n, and let the nodes below wait
change(n, value): //@chg
    waiting value of n ← value //@chg.pending
    sum of n ← number of its positions times value //@chg.sum
    min of n ← value //@chg.min
`;
const help = {
  'build': 'Makes node `v`, for `size` positions of the array starting at `from`, and everything below it.',
  'build.new': 'The nodes are kept in an array, like a binary heap.',
  'build.from': 'The first position that this node covers.',
  'build.to': 'The last position that it covers.',
  'build.if': 'One position can\'t be divided any further.',
  'build.leafSum': 'The sum of one number is the number itself.',
  'build.leafMin': 'So is the minimum.',
  'build.left': 'The left child gets the first half. Node `v` has its children at `2v` and `2v + 1`.',
  'build.right': 'The right child gets the rest.',
  'build.sum': 'The children are finished now, so add up their sums.',
  'build.min': 'The smaller of the two minimums.',
  'rsq': 'Returns the sum of those positions from `from` to `to` that are below node `v`.',
  'rsq.n': 'The node to look at.',
  'rsq.pendingIf': 'An update is still waiting here, and the whole question is about this node\'s positions.',
  'rsq.pending': 'They all have the same value, so multiply.',
  'rsq.inIf': 'Every position of this node is wanted.',
  'rsq.in': 'So its sum is all that is needed.',
  'rsq.part': 'Only some of its positions are wanted.',
  'rsq.propagate': 'If an update is waiting here, the children have to know about it first.',
  'rsq.left': 'Ask the left child.',
  'rsq.right': 'Ask the right child.',
  'rsq.add': 'Add up what the two children returned.',
  'rsq.out': 'None of its positions are wanted.',
  'min': 'Returns the smallest of those positions from `from` to `to` that are below node `v`.',
  'min.n': 'The node to look at.',
  'min.pendingIf': 'An update is still waiting here, and the whole question is about this node\'s positions.',
  'min.pending': 'They all have the same value.',
  'min.inIf': 'Every position of this node is wanted.',
  'min.in': 'So its minimum is all that is needed.',
  'min.part': 'Only some of its positions are wanted.',
  'min.propagate': 'If an update is waiting here, the children have to know about it first.',
  'min.left': 'Ask the left child.',
  'min.right': 'Ask the right child.',
  'min.least': 'The smaller of what the two children returned.',
  'min.out': 'None of its positions are wanted. The largest possible int never wins against a real number.',
  'upd': 'Changes those positions from `from` to `to` that are below node `v` to `value`.',
  'upd.n': 'The node to look at.',
  'upd.inIf': 'Every position of this node has to change.',
  'upd.change': 'Change only this node, and remember that the ones below it are out of date.',
  'upd.return': 'Nothing below has to be touched yet. This line is missing on the algs4 site, so the code there goes on to change every node below.',
  'upd.leaf': 'A single position that doesn\'t have to change.',
  'upd.part': 'Only some of its positions have to change.',
  'upd.propagate': 'If an earlier update is waiting here, the children have to know about it first.',
  'upd.left': 'Change the left child.',
  'upd.right': 'Change the right child.',
  'upd.sum': 'The children may have changed, so add up their sums again.',
  'upd.min': 'The minimum can be different too.',
  'prop': 'Passes a waiting update on to the children of node `v`.',
  'prop.n': 'The node to look at.',
  'prop.if': 'Is an update waiting?',
  'prop.left': 'Change the left child. The update waits there from now on.',
  'prop.right': 'Change the right child.',
  'prop.clear': 'Nothing is waiting at this node any more.',
  'chg': 'Gives all the positions of node `n` the same value.',
  'chg.pending': 'The nodes below don\'t know about it yet.',
  'chg.sum': 'The same value, as many times as there are positions.',
  'chg.min': 'They are all equal.',
  'chg.array': 'Only the first position is set here. Nothing reads this array after the tree has been built.',
};

const many = n => `${n} ${n === 1 ? 'number' : 'numbers'}`, part = (a, b) => a === b ? `position ${a}` : `positions ${a} to ${b}`;

function run({ start, ops }, t) {
  const heap = [], values = [...start], results = [], n = start.length;
  let phase = 'Build', used = [], out = [], wanted = null;
  const depth = v => 31 - Math.clz32(v), rows = 1 + Math.ceil(Math.log2(n)), size = x => x.to - x.from + 1;
  t.snapshot = ({ ex = null, cmp = null } = {}) => ({
    phase, results: [...results], heap: heap.map(x => x && { ...x }), values: [...values],
    ranges: { name: 'numbers', first: 0, rows, values: values.map((label, i) => ({ label, cls: wanted && i >= wanted[0] && i <= wanted[1] ? 'cmp' : '' })),
      bars: heap.flatMap((x, v) => x ? [{ id: v, row: depth(v), lo: x.from, hi: x.to, corner: v, label: x.sum ?? '?', sub: x.sum == null ? '' : x.pending != null && size(x) > 1 ? `all ${x.pending}, below too` : size(x) > 1 ? `min ${x.min}` : '',
        cls: v === ex ? 'ex' : (used.includes(v) ? 'done' : out.includes(v) ? 'dim' : x.pending != null && size(x) > 1 ? 'L' : '') + (v === cmp ? ' cmp' : '') }] : []) },
    strips: [{ name: 'returned', items: results.map(label => ({ label })) }],
  });
  const at = v => `Node ${v} has ${part(heap[v].from, heap[v].to)}`;

  function build(v, from, count) {
    const x = heap[v] = { from, to: from + count - 1, sum: null, min: null, pending: null };
    if (count === 1) {
      x.sum = x.min = values[from];
      t.step('build.leafSum', `Node ${v} covers only position ${from}, so its sum and its minimum are both ${x.sum}.`, { ex: v });
      return;
    }
    const half = count >> 1;
    t.step('build.new', `Node ${v} covers ${part(from, x.to)}. Build its two children first.`, { cmp: v });
    t.call('build.left', { fn: 'build', vars: { v: 2 * v, from, size: half } }, () => build(2 * v, from, half));
    t.call('build.right', { fn: 'build', vars: { v: 2 * v + 1, from: from + half, size: count - half } }, () => build(2 * v + 1, from + half, count - half));
    const [l, r] = [heap[2 * v], heap[2 * v + 1]];
    x.sum = l.sum + r.sum;
    x.min = Math.min(l.min, r.min);
    t.step('build.min', `Both children of node ${v} are finished. Its sum is \`${l.sum} + ${r.sum < 0 ? `(${r.sum})` : r.sum} = ${x.sum}\`, and its minimum is ${x.min}.`, { ex: v });
  }
  t.stack.push({ fn: 'SegmentTree', vars: {} });
  t.call('build', { helper: 'build', fn: 'build', vars: { v: 1, from: 0, size: n }, after: () => ['Build the tree. Every node covers a part of the array, and knows its sum and its minimum.', {}], always: true }, () => build(1, 0, n));
  t.stack.pop();

  const change = (v, value) => { const x = heap[v]; x.pending = value; x.sum = size(x) * value; x.min = value; };
  function propagate(line, v) {
    const x = heap[v], value = x.pending;
    if (value === null) return;
    t.call(line, { helper: 'propagate', fn: 'propagate', vars: { v }, enter: `An update is waiting at node ${v}. Pass it on before going down.`, marks: { cmp: v }, after: () => [`An update was waiting at node ${v}. Pass it on to nodes ${2 * v} and ${2 * v + 1}, so that they are up to date.`, { cmp: v }] }, () => {
      for (const [tag, w] of [['prop.left', 2 * v], ['prop.right', 2 * v + 1]]) {
        change(w, value);
        t.step(tag, `All the numbers of node ${w} are ${value}, so its sum is \`${size(heap[w])} · ${value} = ${heap[w].sum}\`.`, { ex: w });
      }
      x.pending = null;
      t.step('prop.clear', `Nothing is waiting at node ${v} any more.`, { cmp: v });
    });
  }

  const query = (p, fn, field, join) => function ask(v, from, to) {
    const x = heap[v], small = size(x) > 1;
    t.count('nodes visited');
    if (x.pending !== null && x.from <= from && to <= x.to) {
      const r = field === 'sum' ? (to - from + 1) * x.pending : x.pending;
      used.push(v);
      t.step(`${p}.pending`, small ? `An update is waiting at node ${v}, so all its numbers are ${x.pending}. ${field === 'sum' ? `The sum of ${many(to - from + 1)} is \`${to - from + 1} · ${x.pending} = ${r}\`.` : 'So that is the minimum.'} There is no need to go down.` : `${at(v)}, whose value is ${x.pending}.`, { ex: v });
      return r;
    }
    if (from <= x.from && x.to <= to) {
      used.push(v);
      t.step(`${p}.in`, `${at(v)}, ${size(x) > 1 ? 'and all of them are' : 'which is'} in the range. Its ${field === 'sum' ? 'sum' : 'minimum'} is ${x[field]}, so there is no need to go down.`, { ex: v });
      return x[field];
    }
    if (from > x.to || to < x.from) {
      out.push(v);
      t.step(`${p}.out`, `${at(v)}, outside the range. ${field === 'sum' ? 'It adds 0.' : 'It returns the largest possible number, which changes nothing.'}`, { cmp: v });
      return field === 'sum' ? 0 : null;
    }
    t.step(`${p}.part`, `${at(v)}, and only some of them are in the range. Ask both children.`, { cmp: v });
    propagate(`${p}.propagate`, v);
    const l = t.call(`${p}.left`, { fn, vars: { v: 2 * v, from, to } }, () => ask(2 * v, from, to));
    const r = t.call(`${p}.right`, { fn, vars: { v: 2 * v + 1, from, to } }, () => ask(2 * v + 1, from, to));
    const both = join(l, r);
    t.step(field === 'sum' ? 'rsq.add' : 'min.least', field === 'sum' ? `Back at node ${v}: \`${l} + ${r < 0 ? `(${r})` : r} = ${both}\`.` : l === null || r === null ? `Back at node ${v}: only one child had something in the range, and its minimum is ${both}.` : `Back at node ${v}: the smaller of ${l} and ${r} is ${both}.`, { cmp: v });
    return both;
  };
  const rsq = query('rsq', 'rsq', 'sum', (a, b) => a + b), rMinQ = query('min', 'rMinQ', 'min', (a, b) => a === null ? b : b === null ? a : Math.min(a, b));

  function update(v, from, to, value) {
    const x = heap[v];
    t.count('nodes visited');
    if (from <= x.from && x.to <= to) {
      change(v, value);
      t.step('upd.change', `${at(v)}, ${size(x) > 1 ? 'and all of them have' : 'which has'} to change. ${size(x) > 1 ? `The new sum is \`${size(x)} · ${value} = ${x.sum}\`. The nodes below are left as they are for now, and the update waits here.` : `Its value is now ${value}.`}`, { ex: v });
      return;
    }
    if (from > x.to || to < x.from) { out.push(v); t.step(size(x) === 1 ? 'upd.leaf' : 'upd.part', `${at(v)}, outside the range, so nothing changes.`, { cmp: v }); return; }
    t.step('upd.part', `${at(v)}, and only some of them have to change. Go to both children.`, { cmp: v });
    propagate('upd.propagate', v);
    t.call('upd.left', { fn: 'update', vars: { v: 2 * v, from, to, value } }, () => update(2 * v, from, to, value));
    t.call('upd.right', { fn: 'update', vars: { v: 2 * v + 1, from, to, value } }, () => update(2 * v + 1, from, to, value));
    const [l, r] = [heap[2 * v], heap[2 * v + 1]];
    x.sum = l.sum + r.sum;
    x.min = Math.min(l.min, r.min);
    t.step('upd.min', `Back at node ${v}: its sum is now \`${l.sum} + ${r.sum < 0 ? `(${r.sum})` : r.sum} = ${x.sum}\`, and its minimum is ${x.min}.`, { ex: v });
  }

  for (const { op, args: [from, to, value] } of ops) {
    [used, out, wanted] = [[], [], [from, to]];
    phase = `${op}(${from}, ${to}${op === 'update' ? `, ${value}` : ''})`;
    const range = part(from, to);
    if (op === 'update') {
      t.call(null, { fn: op, vars: { v: 1, from, to, value } }, () => {
        t.step('upd', `Change ${range} to ${value}. Start at the root, which is node 1.`);
        for (let i = from; i <= to; i++) values[i] = value;
        update(1, from, to, value);
        t.step('upd', `Finished. ${range[0].toUpperCase() + range.slice(1)} ${from === to ? 'is' : 'are'} ${value} now.`);
      });
      continue;
    }
    t.call(null, { fn: op, vars: { v: 1, from, to } }, () => {
      const p = op === 'rsq' ? 'rsq' : 'min', what = op === 'rsq' ? 'sum' : 'minimum';
      t.step(p, `Find the ${what} of ${range}. Start at the root, which is node 1.`);
      const r = (op === 'rsq' ? rsq : rMinQ)(1, from, to);
      results.push(r);
      t.step(p, `The ${what} of ${range} is ${r}. It came from ${used.length === 1 ? 'one node' : `${used.length} nodes`}.`);
    });
  }
}

const kinds = { rsq: ['from', 'to'], rMinQ: ['from', 'to'], update: ['from', 'to', 'value'] };
export default {
  title: 'Segment tree',
  source: 'https://algs4.cs.princeton.edu/99misc/SegmentTree.java.html',
  section: 'https://algs4.cs.princeton.edu/99misc/',
  file: '99misc/SegmentTree.java',
  fixes: [['        change(n, value);\n        return;\n', '        change(n, value);\n']],
  java, pseudo, help, run,
  parse: text => parseRanges(text, kinds, 0),
  actions: lineActions({ rsq: ['from', 'to'], rMinQ: ['from', 'to'], update: ['from', 'to', 'value'] }),
  helpers: { build: false, propagate: false },
  views: { Tree: [rangesView(), stripView()] },
  legend: [['', 'sum, with the minimum below'], ['cmp', 'being looked at'], ['done', 'used'], ['dim', 'outside the range'], ['L', 'the nodes below don\'t know yet']],
  input: { label: 'The numbers, then one operation per line', hint: 'Start with a line such as "array 3 1 4 1 5", with 2 to 16 whole numbers. Then rsq or rMinQ with two positions, or update with two positions and the new value. Positions start at 0.', rows: 6 },
  demos: [
    { name: 'Sum and minimum', text: 'array 5 3 8 6 2 7 4 9\nrsq 2 6\nrMinQ 1 6' },
    { name: 'Changing a whole range', text: 'array 5 3 8 6 2 7 4 9\nupdate 0 3 1\nrsq 0 7\nrsq 1 2' },
    { name: 'A waiting update is passed on', text: 'array 5 3 8 6 2 7 4 9\nupdate 0 7 5\nupdate 2 2 1\nrMinQ 0 3' },
    { name: 'Building it', text: 'array 5 3 8 6 2 7\nrsq 0 5' },
    { name: '16 numbers', text: 'array 3 1 4 1 5 9 2 6 5 3 5 8 9 7 9 3\nrsq 1 14\nrMinQ 4 11\nupdate 3 12 2\nrsq 0 15' },
    { name: 'Random operations', text: () => `${randomArray(8)}\nrsq ${randomRange(0, 7)}\nupdate ${randomRange(0, 7)} ${Math.floor(Math.random() * 20)}\nrMinQ ${randomRange(0, 7)}\nrsq ${randomRange(0, 7)}` },
  ],
  notes: {
    about: 'Keeps an array of numbers, and quickly finds the sum or the minimum of any part of it. It can also change a whole part at once. Each node of the tree covers a range, and its two children cover the halves.',
    facts: [
      ['rsq, rMinQ, update', 'O(log n). A search stops at every node that is completely inside or completely outside the range.'],
      ['Extra memory', 'About 2n nodes, in an array of up to 4n slots.'],
    ],
    watch: [
      'The small number in a corner is the node\'s position in the array, as in a binary heap. The children of node `v` are at `2v` and `2v + 1`.',
      'Changing a large range touches only a few nodes. The ones below find out later, when an operation has to go past the node where the update waits. This is called lazy propagation.',
      'One line here is not on the algs4 site: the `return` after `change(n, value)`. Without it, the results are the same, but an update visits every node below the range, and never waits.',
      'To watch the tree being built, turn on "build" next to "Follow into".',
      'A Fenwick tree needs less memory and code, but it is made for sums. It can\'t find the minimum of any range, or change many numbers at once.',
    ],
  },
};
