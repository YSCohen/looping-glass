import { compare } from '../keys.js';
import { parseInOut } from '../ops.js';
import { heapActions, randomInOut } from '../heap.js';
import { drawTrie } from '../tries.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public void insert(Key key) { //@ins
    Node x = new Node(); //@ins.new
    x.key = key; //@ins.key
    size++; //@ins.size
    head = insert(x, head); //@ins.head
    if (min == null) min = head; //@ins.first
    else     min = (greater(min.key, key)) ? head : min; //@ins.min
}

public Key delMin() { //@del
    if (isEmpty()) throw new NoSuchElementException("Priority queue is empty"); //@del.empty
    head = cut(min, head); //@del.cut
    Node x = min.child; //@del.x
    Key key = min.key; //@del.key
    min.key = null; //@del.clear
    if (x != null) { //@del.if
        head = meld(head, x); //@del.meld
        min.child = null; //@del.child
    }
    size--; //@del.size
    if (!isEmpty()) consolidate(); //@del.con
    else    min = null; //@del.none
    return key; //@del.return
}

//Assuming root1 holds a greater key than root2, root2 becomes the new root
private void link(Node root1, Node root2) { //@link
    root2.child = insert(root1, root2.child); //@link.child
    root2.order++; //@link.order
}

//Coalesce the roots, thus reshapes the tree
private void consolidate() { //@con
    table.clear(); //@con.clear
    Node x = head; //@con.x
    int maxOrder = 0; //@con.max
    min = head; //@con.min
    Node y = null; Node z = null; //@con.yz
    do { //@con.do
        y = x; //@con.y
        x = x.next; //@con.next
        z = table.get(y.order); //@con.get
        while (z != null) { //@con.while
            table.remove(y.order); //@con.remove
            if (greater(y.key, z.key)) { //@con.if
                link(y, z); //@con.link1
                y = z; //@con.yz2
            } else {
                link(z, y); //@con.link2
            }
            z = table.get(y.order); //@con.again
        }
        table.put(y.order, y); //@con.put
        if (y.order > maxOrder) maxOrder = y.order; //@con.track
    } while (x != head); //@con.around
    head = null; //@con.empty
    for (Node n : table.values()) { //@con.for
        if (n != null) { //@con.null
            min = greater(n.key, min.key) ? min : n; //@con.newMin
            head = insert(n, head); //@con.add
        }
    }
}
`;
const pseudo = `
insert(key): //@ins
    put a new tree with just key into the list of roots //@ins.head
    if key is smaller than the key of min: min ← the new tree //@ins.min

delMin(): //@del
    take min out of the list of roots //@del.cut
    if min has children: //@del.if
        put them into the list of roots //@del.meld
    if any keys are left: consolidate() //@del.con
    return the key of min //@del.return

// root1 holds a key that is not smaller, so it goes under root2
link(root1, root2): //@link
    put root1 into the list of children of root2 //@link.child
    add 1 to the order of root2 //@link.order

// join trees until all of them have different orders
consolidate(): //@con
    table ← empty //@con.clear
    for each root y: //@con.y
        while the table has a tree z of the same order: //@con.while
            take z out of the table //@con.remove
            if the key of y is larger: //@con.if
                link(y, z), and y ← z //@con.link1
            otherwise: link(z, y) //@con.link2
        put y into the table //@con.put
    make a new list of roots from the table //@con.add
    min ← the root with the smallest key //@con.newMin
`;
const help = {
  'ins': 'Adds a key to the queue.',
  'ins.new': 'Make a node for the key. It is a tree of order 0.',
  'ins.key': 'It holds the key.',
  'ins.size': 'One more key.',
  'ins.head': 'Put it into the circular list of roots, in front of the old head. No trees are joined.',
  'ins.first': 'It is the only key.',
  'ins.min': 'Is the new key smaller than the smallest one so far?',
  'del': 'Removes the smallest key and returns it.',
  'del.empty': 'There is nothing to take from an empty queue.',
  'del.cut': '`min` leads straight to the smallest root. Take it out of the list.',
  'del.x': 'Its children, which are in a circular list too.',
  'del.key': 'The key to return.',
  'del.clear': 'The node doesn\'t need it any more.',
  'del.if': 'A root without children leaves nothing behind.',
  'del.meld': 'Connect the two circular lists. This takes only a few links, no matter how long they are.',
  'del.child': 'The node has no children any more.',
  'del.size': 'One key less.',
  'del.con': 'Now tidy up the trees, and look for the new smallest key.',
  'del.none': 'The queue is empty.',
  'del.return': 'Return the smallest key.',
  'link': 'Joins two trees of the same order. `root1` has the larger key, so it goes under `root2`.',
  'link.child': 'Put `root1` into the list of `root2`\'s children.',
  'link.order': 'The order is the number of children, so it goes up by one.',
  'con': 'Joins trees until no two of them have the same order, and finds the new smallest key.',
  'con.clear': '`table` will have at most one tree for each order.',
  'con.x': 'Start at the first root.',
  'con.max': 'The largest order so far. Nothing ever uses it.',
  'con.min': 'Any root will do for now.',
  'con.yz': '`y` is the tree that needs a place in the table, and `z` is the one that is already there.',
  'con.do': 'Go once around the list of roots.',
  'con.y': 'Take the next root.',
  'con.next': 'Move `x` on right away, because `y` may soon be in a different list.',
  'con.get': 'Is there already a tree of this order?',
  'con.while': 'Go on until the place in the table is free.',
  'con.remove': 'Take that tree out of the table, because it is about to be joined.',
  'con.if': 'The one with the larger key goes under the other.',
  'con.link1': '`y` goes under `z`.',
  'con.yz2': 'From now on, `y` is the joined tree.',
  'con.link2': '`z` goes under `y`.',
  'con.again': 'The joined tree has a larger order, so look in the table again.',
  'con.put': 'The place is free, so put the tree there.',
  'con.track': 'Remember the largest order.',
  'con.around': 'Back at the start of the list.',
  'con.empty': 'Make a new list of roots.',
  'con.for': 'Go through the trees in the table.',
  'con.null': 'Skip empty places.',
  'con.newMin': 'Find the smallest root. The algs4 site keeps the old `min` when the keys are equal. But that node may not be a root any more, and then the queue breaks.',
  'con.add': 'Put the tree in front of the others.',
};

const K = x => `\`${x.k}\``;

function run(ops, t) {
  let roots = [], min = null, id = 0, phase = '', table = null, taken = null, size = 0; // roots start at head
  const removed = [], greater = (a, b) => { t.count('compares'); return compare(a.k, b.k) > 0; };
  const copy = x => ({ k: x.k, order: x.order, kids: x.kids.map(copy) });
  t.snapshot = ({ ex = [], cmp = [], ptr = {}, slot = null } = {}) => {
    const all = [...taken ? [taken] : [], ...roots];
    return {
      phase, out: [...removed], forest: roots.map(copy), min: min?.k,
      trie: drawTrie(all, x => x.kids.map(node => ({ node })), x => ({ label: String(x.k), cls: x === taken ? 'dim' : (ex.includes(x) ? 'ex' : '') + (cmp.includes(x) ? ' cmp' : '') })),
      ptr: Object.fromEntries(Object.entries({ head: roots[0], ...table ? {} : { min }, ...ptr }).filter(([, x]) => x).map(([p, x]) => [p, x.id])),
      table: { cols: [0, 1, 2, 3], rows: [{ name: 'table', cells: [0, 1, 2, 3].map(o => table?.get(o)?.k ?? ''), cls: [0, 1, 2, 3].map(o => o === slot ? 'ex' : '') }] },
      strips: [{ name: 'removed', items: removed.map(label => ({ label })) }],
    };
  };
  const link = (line, under, over, why, ptr) => t.call(line, {
    helper: 'link', fn: 'link', vars: { root1: under.k, root2: over.k }, enter: why, marks: { cmp: [under, over], ptr },
    after: () => [`${why} That makes a tree of order ${over.order}.`, { ex: [over], ptr: { y: over } }],
  }, () => {
    roots.splice(roots.indexOf(under), 1);
    over.kids.unshift(under);
    t.step('link.child', `${K(under)} becomes a child of ${K(over)}.`, { ex: [under], ptr: { root2: over } });
    over.order++;
    t.step('link.order', `${K(over)} now has order ${over.order}.`, { ex: [over], ptr: { root2: over } });
  });

  function consolidate() {
    table = new Map();
    t.step('con.clear', 'Empty the table. It will have at most one tree for each order.');
    for (const root of [...roots]) {
      let y = root;
      t.set({ y: y.k, z: undefined });
      t.step('con.y', `The next root is ${K(y)}, with order ${y.order}. ${table.has(y.order) ? `The table already has a tree of that order, ${K(table.get(y.order))}.` : 'The table has no tree of that order.'}`, { cmp: [y], ptr: { y, z: table.get(y.order) } });
      while (table.has(y.order)) {
        const z = table.get(y.order), ptr = { y, z };
        t.set({ y: y.k, z: z.k });
        table.delete(y.order);
        t.step('con.remove', `Both ${K(y)} and ${K(z)} have order ${y.order}. Take ${K(z)} out of the table, and join the two.`, { cmp: [y, z], ptr });
        if (greater(y, z)) { link('con.link1', y, z, `${K(y)} is larger than ${K(z)}, so it goes under ${K(z)}.`, ptr); y = z; } else link('con.link2', z, y, `${K(y)} is not larger than ${K(z)}, so ${K(z)} goes under ${K(y)}.`, ptr);
      }
      t.set({ y: y.k, z: undefined });
      table.set(y.order, y);
      t.step('con.put', `The place for order ${y.order} is free. Put ${K(y)} there.`, { ex: [y], ptr: { y }, slot: y.order });
    }
    const left = [...table.values()].sort((a, b) => a.order - b.order);
    table = null;
    roots = [];
    min = left[0];
    for (const n of left) { roots.unshift(n); if (n !== min && !greater(n, min)) min = n; }
    t.set({ y: undefined });
    t.step('con.newMin', `Make a new list of roots from the table. The smallest of them is ${K(min)}.`, { ex: [min] });
  }

  const status = () => size ? `The queue has ${size} key${size > 1 ? 's' : ''}, and the smallest is ${K(min)}.` : 'The queue is empty.';
  for (const { item } of ops) {
    phase = item === undefined ? 'delMin()' : `insert(${item})`;
    if (item !== undefined) t.call(null, { fn: 'insert', vars: { key: item } }, () => {
      const x = { id: id++, k: item, order: 0, kids: [] }, old = min;
      size++;
      roots.unshift(x);
      t.step('ins.head', `Put ${K(x)} into the list of roots, as a tree of its own. Nothing is joined yet.`, { ex: [x] });
      if (!old || greater(old, x)) min = x;
      t.step('ins.min', !old ? `It is the only key, so it is the smallest.` : min === x ? `${K(x)} is smaller than ${K(old)}, so \`min\` leads to it now.` : `${K(x)} is not smaller than ${K(old)}, so \`min\` stays.`, { cmp: old ? [x, old] : [x] });
    });
    else t.call(null, { fn: 'delMin', vars: { key: min.k } }, () => {
      const x = min, at = roots.indexOf(x);
      t.step('del.cut', `\`min\` leads to the smallest key, ${K(x)}. Take it out of the list of roots.`, { cmp: [x] });
      roots.splice(at, 1);
      taken = x;
      min = null;
      if (x.kids.length) {
        const [first, ...rest] = x.kids;
        roots = roots.length ? [...roots, ...rest, first] : x.kids;
        const moved = x.kids;
        x.kids = [];
        t.step('del.meld', `The children of ${K(x)} become roots.`, { ex: moved });
      } else t.step('del.if', `${K(x)} has no children.`);
      taken = null;
      size--;
      if (size) t.call('del.con', {
        helper: 'consolidate', fn: 'consolidate', enter: 'Now tidy up. Join trees until all of them have different orders.', always: true,
        after: () => [`All the trees have different orders now. ${status()}`, {}],
      }, consolidate);
      removed.push(x.k);
      t.step('del.return', `Return ${K(x)}. ${status()}`);
    });
  }
}

export default {
  title: 'Fibonacci heap',
  source: 'https://algs4.cs.princeton.edu/code/edu/princeton/cs/algs4/FibonacciMinPQ.java.html',
  section: 'https://algs4.cs.princeton.edu/code/',
  file: 'code/edu/princeton/cs/algs4/FibonacciMinPQ.java',
  fixes: [['min = greater(n.key, min.key) ? min : n;', 'min = greater(min.key, n.key) ? n : min;']],
  java, pseudo, help, run,
  parse: text => parseInOut(text, { max: 15, what: 'queue', numbers: true }),
  actions: heapActions,
  helpers: { consolidate: true, link: false },
  views: { Both: [trieView({ name: 'The trees' }), tableView(), stripView()], Trees: [trieView({ name: 'The trees' }), stripView()] },
  legend: [['', 'key'], ['cmp', 'being looked at'], ['ex', 'new or joined'], ['dim', 'being removed']],
  input: { label: 'Keys to insert, and - to remove the smallest', hint: 'Separate them with spaces. Keys are words or numbers. Up to 100 operations, 15 keys at once, and 5 characters per key.' },
  demos: [
    { name: 'Adding and removing', text: 'P Q E - X A M - P L E -' },
    { name: 'All the work comes at once', text: '9 8 7 6 5 4 3 2 1 -' },
    { name: 'The second removal is easier', text: '4 7 1 9 3 8 2 6 5 - -' },
    { name: 'Coming out in order', text: 'S O R T E X A - - - - - - -' },
    { name: 'Equal keys', text: 'B B A B B A - - -' },
    { name: 'Random operations', text: randomInOut },
  ],
  notes: {
    title: 'Fibonacci heap priority queue',
    about: 'Holds a collection of keys, and removes the smallest one at any time. Adding a key takes almost no work. The keys are only put in order, a little, when the smallest one is removed.',
    facts: [
      ['insert, union', 'O(1).'],
      ['delMin', 'O(log n) on average over many operations. A single one can take O(n).'],
    ],
    watch: [
      'New keys just pile up as separate trees. The first removal after that has to go through all of them.',
      'That is not wasteful. Joining two trees means that one root less is left for the next time, so every key pays for the joining only once.',
      'The table works as in a binomial heap: two trees of the same order are joined, until all the orders are different.',
      'The list of roots is circular, so two lists can be connected by changing four links. The picture shows it starting at `head`.',
      'One line here is different from the algs4 site. The code there can lose track of the smallest key when two keys are equal.',
      'The best-known use of Fibonacci heaps is in Dijkstra\'s and Prim\'s algorithms, because a key can also be made smaller in O(1). This class doesn\'t have that operation. algs4 has it in `IndexFibonacciMinPQ`.',
    ],
  },
};
