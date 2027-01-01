import { compare } from '../keys.js';
import { parseInOut } from '../ops.js';
import { heapActions, randomInOut } from '../heap.js';
import { drawTrie } from '../tries.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';

const java = `
public void insert(Key key) { //@ins
    Node x = new Node(); //@ins.new
    x.key = key; //@ins.key
    x.order = 0; //@ins.order
    BinomialMinPQ<Key> H = new BinomialMinPQ<Key>(); //The Comparator oh the H heap is not used //@ins.H
    H.head = x; //@ins.head
    this.head = this.union(H).head; //@ins.union
}

public Key delMin() { //@del
    if(isEmpty()) throw new NoSuchElementException("Priority queue is empty"); //@del.empty
    Node min = eraseMin(); //@del.erase
    Node x = (min.child == null) ? min : min.child; //@del.x
    if (min.child != null) { //@del.if
        min.child = null; //@del.cut
        Node prevx = null, nextx = x.sibling; //@del.start
        while (nextx != null) { //@del.while
            x.sibling = prevx; //@del.turn
            prevx = x; //@del.prev
            x = nextx;nextx = nextx.sibling; //@del.on
        }
        x.sibling = prevx; //@del.last
        BinomialMinPQ<Key> H = new BinomialMinPQ<Key>(); //@del.H
        H.head = x; //@del.H2
        head = union(H).head; //@del.union
    }
    return min.key; //@del.return
}

public BinomialMinPQ<Key> union(BinomialMinPQ<Key> heap) { //@uni
    if (heap == null) throw new IllegalArgumentException("Cannot merge a Binomial Heap with null"); //@uni.check
    this.head = merge(new Node(), this.head, heap.head).sibling; //@uni.merge
    Node x = this.head; //@uni.x
    Node prevx = null, nextx = x.sibling; //@uni.next
    while (nextx != null) { //@uni.while
        if (x.order < nextx.order || //@uni.skip
           (nextx.sibling != null && nextx.sibling.order == x.order)) { //@uni.three
            prevx = x; x = nextx; //@uni.on
        } else if (greater(nextx.key, x.key)) { //@uni.smaller
            x.sibling = nextx.sibling; //@uni.out1
            link(nextx, x); //@uni.link1
        } else {
            if (prevx == null) { this.head = nextx; } //@uni.first
            else { prevx.sibling = nextx; } //@uni.out2
            link(x, nextx); //@uni.link2
            x = nextx; //@uni.stay
        }
        nextx = x.sibling; //@uni.more
    }
    return this; //@uni.return
}

//Assuming root1 holds a greater key than root2, root2 becomes the new root
private void link(Node root1, Node root2) { //@link
    root1.sibling = root2.child; //@link.sibling
    root2.child = root1; //@link.child
    root2.order++; //@link.order
}

//Deletes and return the node containing the minimum key
private Node eraseMin() { //@er
    Node min = head; //@er.min
    Node previous = null; //@er.previous
    Node current = head; //@er.current
    while (current.sibling != null) { //@er.while
        if (greater(min.key, current.sibling.key)) { //@er.if
            previous = current; //@er.prev
            min = current.sibling; //@er.found
        }
        current = current.sibling; //@er.on
    }
    if (previous != null) previous.sibling = min.sibling; //@er.out
    if (min == head) head = min.sibling; //@er.head
    return min; //@er.return
}

//Merges two root lists into one, there can be up to 2 Binomial Trees of same order
private Node merge(Node h, Node x, Node y) { //@mg
    if (x == null && y == null) return h; //@mg.done
    else if (x == null) h.sibling = merge(y, null, y.sibling); //@mg.y
    else if (y == null) h.sibling = merge(x, x.sibling, null); //@mg.x
    else if (x.order < y.order) h.sibling = merge(x, x.sibling, y); //@mg.less
    else                        h.sibling = merge(y, x, y.sibling); //@mg.else
    return h; //@mg.return
}
`;
const pseudo = `
insert(key): //@ins
    H ← new heap with a tree of just this key //@ins.new
    union(H) //@ins.union

delMin(): //@del
    min ← eraseMin() //@del.erase
    if min has children: //@del.if
        turn the list of its children around //@del.turn
        H ← new heap with these trees //@del.H
        union(H) //@del.union
    return the key of min //@del.return

union(heap): //@uni
    make one list of the roots of both heaps, sorted by order //@uni.merge
    x ← first root //@uni.x
    while there is a root nextx after x: //@uni.while
        if nextx has a larger order, or the one after it has the same order too: //@uni.skip
            x ← nextx //@uni.on
        otherwise, if the key of nextx is larger than the key of x:
            take nextx out of the list //@uni.out1
            link(nextx, x) //@uni.link1
        otherwise:
            take x out of the list //@uni.out2
            link(x, nextx) //@uni.link2
            x ← nextx //@uni.stay
    done //@uni.return

// root1 holds a key that is not smaller, so it goes under root2
link(root1, root2): //@link
    make root1 the first child of root2 //@link.child
    add 1 to the order of root2 //@link.order

// take out the root with the smallest key
eraseMin(): //@er
    min ← first root //@er.min
    for each other root: //@er.while
        if its key is smaller than the key of min: //@er.if
            min ← that root //@er.found
    take min out of the list //@er.out
    return min //@er.return

// merge two lists of roots, sorted by order
merge(h, x, y): //@mg
    if x and y are both empty: stop //@mg.done
    if x is empty: put the first tree of y after h, and go on //@mg.y
    if y is empty: put the first tree of x after h, and go on //@mg.x
    if the first tree of x is smaller: put it after h, and go on //@mg.less
    otherwise: put the first tree of y after h, and go on //@mg.else
`;
const help = {
  'ins': 'Adds a key to the queue.',
  'ins.new': 'Make a node for the key.',
  'ins.key': 'It holds the key.',
  'ins.order': 'One node by itself is a tree of order 0.',
  'ins.H': 'A new, empty heap.',
  'ins.head': 'The node is its only tree.',
  'ins.union': 'Combine the two heaps.',
  'del': 'Removes the smallest key and returns it.',
  'del.empty': 'There is nothing to take from an empty queue.',
  'del.erase': 'The smallest key is always at one of the roots. Take that tree out of the list.',
  'del.x': 'Its children are trees too.',
  'del.if': 'A root without children leaves nothing behind.',
  'del.cut': 'Cut the children off.',
  'del.start': 'Get ready to go through the children.',
  'del.while': 'The children are listed from the largest tree to the smallest, but a list of roots goes the other way.',
  'del.turn': 'So turn every link around.',
  'del.prev': 'This child is finished.',
  'del.on': 'Go on to the next one.',
  'del.last': 'The last child becomes the first root.',
  'del.H': 'The children make up a heap of their own.',
  'del.H2': 'It starts with the smallest of the trees.',
  'del.union': 'Combine it with the trees that are left.',
  'del.return': 'Return the smallest key.',
  'uni': 'Combines this heap with another one.',
  'uni.check': 'The other heap can\'t be null.',
  'uni.merge': 'First make one list of roots, sorted by order. There can be two trees of the same order, one from each heap.',
  'uni.x': 'Start at the first root.',
  'uni.next': '`x` and `nextx` are the two trees that are compared now.',
  'uni.while': 'Go on until the end of the list.',
  'uni.skip': 'Nothing to join here if the orders are different.',
  'uni.three': 'If three trees in a row have the same order, leave the first one and join the other two.',
  'uni.on': 'Go on to the next tree.',
  'uni.smaller': 'Both have the same order, and the key of `x` is the smaller one.',
  'uni.out1': 'Take `nextx` out of the list of roots.',
  'uni.link1': 'It goes under `x`.',
  'uni.first': 'The key of `nextx` is not larger, so `x` goes under it. If `x` was the first root, `nextx` is now the first.',
  'uni.out2': 'Otherwise, the tree before `x` leads to `nextx` now.',
  'uni.link2': '`x` goes under `nextx`.',
  'uni.stay': 'The joined tree may have to be joined again.',
  'uni.more': 'The tree after `x`.',
  'uni.return': 'No two trees have the same order any more.',
  'link': 'Joins two trees of the same order. `root1` has the larger key, so it goes under `root2`.',
  'link.sibling': '`root1` becomes the first of the children.',
  'link.child': '`root2` leads to it.',
  'link.order': 'The order is the number of children, so it goes up by one.',
  'er': 'Takes the tree with the smallest key out of the list of roots.',
  'er.min': 'The smallest root so far.',
  'er.previous': 'The root before it, which will have to skip it.',
  'er.current': 'Start at the first root.',
  'er.while': 'Go through all the roots.',
  'er.if': 'Is the next one smaller than the smallest so far?',
  'er.prev': 'Remember the root before it.',
  'er.found': 'This is the smallest so far.',
  'er.on': 'Go on to the next root.',
  'er.out': 'The list now skips the smallest root. The algs4 site leaves out the check for null, so its code stops with an error whenever the smallest root is the first one.',
  'er.head': 'If the smallest root was the first one, the list starts with the next.',
  'er.return': 'The tree is not in the list any more.',
  'mg': 'Merges two lists of roots into one, sorted by order. `h` is the last node of the list so far.',
  'mg.done': 'Nothing is left in either list.',
  'mg.y': 'Only `y` is left.',
  'mg.x': 'Only `x` is left.',
  'mg.less': 'The first tree of `x` is smaller.',
  'mg.else': 'Otherwise, take the first tree of `y`.',
  'mg.return': 'The list that starts at `h` is finished.',
};

const K = x => `\`${x.k}\``, trees = l => l.length === 1 ? `one tree, of order ${l[0].order}` : `trees of orders ${l.slice(0, -1).map(x => x.order).join(', ')} and ${l.at(-1).order}`;

function run(ops, t) {
  let roots = [], other = [], merged = null, id = 0, phase = '', taken = null;
  const removed = [];
  t.snapshot = ({ ex = [], cmp = [], ptr = {} } = {}) => {
    const all = [...merged ?? [], ...roots, ...taken ? [taken] : [], ...other];
    return {
      phase, out: [...removed], forest: all.map(copy),
      trie: drawTrie(all, x => x.kids.map(node => ({ node })), x => ({ label: String(x.k), cls: x === taken ? 'dim' : (ex.includes(x) ? 'ex' : other.includes(x) ? 'G' : '') + (cmp.includes(x) ? ' cmp' : '') })),
      ptr: Object.fromEntries(Object.entries({ head: (merged ?? roots)[0], 'H.head': other[0], ...ptr }).filter(([, x]) => x).map(([p, x]) => [p, x.id])),
      strips: [{ name: 'removed', items: removed.map(label => ({ label })) }],
    };
  };
  const copy = x => ({ k: x.k, order: x.order, kids: x.kids.map(copy) });
  const greater = (a, b) => { t.count('compares'); return compare(a.k, b.k) > 0; };
  const count = x => 1 + x.kids.reduce((s, y) => s + count(y), 0);

  function link(line, under, over, why) {
    t.call(line, {
      helper: 'link', fn: 'link', vars: { root1: under.k, root2: over.k }, enter: why, marks: { cmp: [under, over], ptr: { root1: under, root2: over } },
      after: () => [`${why} That makes a tree of order ${over.order}, with ${2 ** over.order} keys.`, { ex: [over] }],
    }, () => {
      roots.splice(roots.indexOf(under), 1);
      over.kids.unshift(under);
      t.step('link.child', `${K(under)} becomes the first child of ${K(over)}.`, { ex: [under], ptr: { root1: under, root2: over } });
      over.order++;
      t.step('link.order', `${K(over)} now has order ${over.order}.`, { ex: [over], ptr: { root2: over } });
    });
  }

  function union() {
    t.call('uni.merge', {
      helper: 'merge', fn: 'merge', enter: 'Make one list of all the roots, sorted by order.',
      after: () => [`Make one list of all the roots, sorted by order: ${trees(roots)}.`, {}], always: true,
    }, () => {
      merged = [];
      for (;;) {
        const [x] = roots, [y] = other;
        if (!x && !y) break;
        const [line, from, why] = !x ? ['mg.y', other, 'The first list is empty.'] : !y ? ['mg.x', roots, 'The second list is empty.'] : x.order < y.order ? ['mg.less', roots, `Order ${x.order} is less than order ${y.order}.`] : ['mg.else', other, `Order ${y.order} is not greater than order ${x.order}.`];
        const z = from.shift();
        merged.push(z);
        t.step(line, `${why} Take ${K(z)} next.`, { ex: [z] });
      }
      t.step('mg.done', 'Both lists are empty, so the new one is finished.');
      roots = merged;
      merged = null;
    });
    let i = 0;
    while (i + 1 < roots.length) {
      const x = roots[i], next = roots[i + 1], third = roots[i + 2], ptr = { x, nextx: next };
      if (x.order < next.order || third?.order === x.order) {
        t.step('uni.skip', x.order < next.order ? `The orders are ${x.order} and ${next.order}, so there is nothing to join here.` : `Three trees in a row have order ${x.order}. Leave ${K(x)}, and join the other two.`, { cmp: [x, next], ptr });
        i++;
      } else if (greater(next, x)) link('uni.link1', next, x, `Both have order ${x.order}, and ${K(next)} is larger than ${K(x)}. So ${K(next)} goes under ${K(x)}.`);
      else link('uni.link2', x, next, `Both have order ${x.order}, and ${K(next)} is not larger than ${K(x)}. So ${K(x)} goes under ${K(next)}.`);
    }
    t.step('uni.return', `No two trees have the same order: ${trees(roots)}.`);
  }

  function eraseMin() {
    let min = roots[0];
    t.set({ min: min.k });
    t.step('er.min', `Start with the first root, ${K(min)}.`, { cmp: [min], ptr: { min } });
    for (const next of roots.slice(1)) {
      const old = min, less = greater(min, next);
      if (less) { min = next; t.set({ min: min.k }); }
      t.step(less ? 'er.found' : 'er.if', less ? `${K(next)} is smaller than ${K(old)}, so it is the smallest so far.` : `${K(next)} is not smaller than ${K(old)}.`, { cmp: [next], ptr: { min } });
    }
    taken = roots.splice(roots.indexOf(min), 1)[0];
    t.step('er.out', `${K(min)} is the smallest root. Take its tree out of the list.`, { ptr: { min } });
    return min;
  }

  const size = () => roots.reduce((s, x) => s + count(x), 0);
  const status = () => size() ? `The queue has ${size()} key${size() > 1 ? 's' : ''}.` : 'The queue is empty.';
  for (const { item } of ops) {
    phase = item === undefined ? 'delMin()' : `insert(${item})`;
    if (item !== undefined) t.call(null, { fn: 'insert', vars: { key: item } }, () => {
      const x = { id: id++, k: item, order: 0, kids: [] };
      other = [x];
      t.step('ins.new', `Make a new heap with just ${K(x)}, a tree of order 0.`, { ex: [x] });
      if (!roots.length) { roots = other; other = []; t.step('ins.union', `The queue was empty, so this is its only tree.`, { ex: [x] }); return; }
      t.call('ins.union', { helper: 'union', fn: 'union', enter: 'Combine it with the heap that is already there.', after: () => [`Combine the two heaps. ${status()}`, {}], always: true }, union);
    });
    else t.call(null, { fn: 'delMin' }, () => {
      const min = t.call('del.erase', {
        helper: 'eraseMin', fn: 'eraseMin', enter: 'Look for the smallest key among the roots.', always: true,
        after: m => [`${K(m)} is the smallest of the roots, so it is the smallest key. Its tree is out of the list now.`, { ptr: { min: m } }],
      }, eraseMin);
      t.set({ min: min.k });
      if (min.kids.length) {
        [other, min.kids] = [min.kids.reverse(), []];
        t.step('del.turn', `The children of ${K(min)} go from the largest tree to the smallest. Turn the list around, and it is a heap too, with ${trees(other)}.`, { ptr: { min } });
        taken = null;
        if (roots.length) t.call('del.union', { helper: 'union', fn: 'union', enter: 'Combine it with the trees that are left.', after: () => [`Combine the two heaps. The result has ${trees(roots)}.`, {}], always: true }, union);
        else { [roots, other] = [other, []]; t.step('del.union', 'No other trees are left, so these are all.'); }
      } else t.step('del.if', `${K(min)} has no children, so nothing else has to be done.`, { ptr: { min } });
      taken = null;
      removed.push(min.k);
      t.step('del.return', `Return ${K(min)}. ${status()}`);
    });
  }
}

export default {
  title: 'Binomial heap',
  source: 'https://algs4.cs.princeton.edu/code/edu/princeton/cs/algs4/BinomialMinPQ.java.html',
  section: 'https://algs4.cs.princeton.edu/code/',
  file: 'code/edu/princeton/cs/algs4/BinomialMinPQ.java',
  fixes: [['if (previous != null) previous.sibling = min.sibling;', 'previous.sibling = min.sibling;']],
  java, pseudo, help, run,
  parse: text => parseInOut(text, { max: 15, what: 'queue', numbers: true }),
  actions: heapActions,
  helpers: { union: true, merge: false, link: false, eraseMin: false },
  views: { Trees: [trieView({ name: 'The trees' }), stripView()] },
  legend: [['', 'key'], ['G', 'in the other heap, H'], ['cmp', 'being looked at'], ['ex', 'new or joined'], ['dim', 'being removed']],
  input: { label: 'Keys to insert, and - to remove the smallest', hint: 'Separate them with spaces. Keys are words or numbers. Up to 100 operations, 15 keys at once, and 5 characters per key.' },
  demos: [
    { name: 'Adding and removing', text: 'P Q E - X A M - P L E -' },
    { name: 'Joining all the way up', text: '8 7 6 5 4 3 2 1' },
    { name: 'Removing the root of a large tree', text: '1 2 3 4 5 6 7 8 9 - -' },
    { name: 'Three trees of the same order', text: '1 5 6 2 7 8 9 - 10 -' },
    { name: 'Coming out in order', text: 'S O R T E X A - - - - - - -' },
    { name: 'Equal keys', text: 'B B A B B A - - -' },
    { name: 'Random operations', text: randomInOut },
  ],
  notes: {
    title: 'Binomial heap priority queue',
    about: 'Holds a collection of keys, and removes the smallest one at any time. It keeps the keys in several trees with 1, 2, 4, 8 and so on keys, and never has two trees of the same size. Two whole queues can be combined quickly.',
    facts: [
      ['insert', 'O(log n) in the worst case, but O(1) on average over many insertions.'],
      ['delMin', 'O(log n).'],
      ['union', 'O(log n), for two queues with n keys together.'],
    ],
    watch: [
      'The trees are like the 1 bits of the number of keys. With 13 keys, which is 1101 in binary, there are trees of 8, 4 and 1.',
      'Combining two heaps works like adding two binary numbers. Two trees of the same size are joined, and carried on to the next place.',
      'The order of a tree is the number of children of its root. A tree of order k has 2 to the k keys.',
      'Every key is at least as large as its parent. So the smallest key is always at one of the roots.',
      'One line here is different from the algs4 site. There, `eraseMin` stops with an error if the smallest root is the first one, because it doesn\'t check for null.',
      'A binary heap is simpler and usually faster, because it is just an array. But combining two of them takes O(n). A Fibonacci heap puts off the joining until it has to remove a key.',
    ],
  },
};
