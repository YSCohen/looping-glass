import { lineActions } from '../actions.js';
import { chain, drawList } from '../lists.js';
import { linkedView } from '../views/linked.js';
import { stripView } from '../views/strip.js';

const java = `
private Node first;    // beginning of the list

private class Node {
    private Item item;
    private Node next;
}

// add item at the beginning
public void addFirst(Item item) { //@af
    Node node = new Node(); //@af.node
    node.item = item;
    node.next = first; //@af.next
    first = node; //@af.first
}

// add item at the end
public void addLast(Item item) { //@al
    Node node = new Node(); //@al.node
    node.item = item;
    if (first == null) { //@al.empty
        first = node; //@al.first
        return;
    }
    Node current = first; //@al.start
    while (current.next != null) //@al.while
        current = current.next; //@al.step
    current.next = node; //@al.link
}

// add item right after x
public void addAfter(Item x, Item item) { //@aa
    Node current = find(x); //@aa.find
    if (current == null) return; //@aa.none
    Node node = new Node(); //@aa.node
    node.item = item;
    node.next = current.next; //@aa.next
    current.next = node; //@aa.link
}

// remove and return the first item
public Item removeFirst() { //@rf
    if (first == null) throw new NoSuchElementException();
    Item item = first.item; //@rf.item
    first = first.next; //@rf.first
    return item; //@rf.return
}

// remove and return the last item
public Item removeLast() { //@rl
    if (first == null) throw new NoSuchElementException();
    if (first.next == null) return removeFirst(); //@rl.one
    Node current = first; //@rl.start
    while (current.next.next != null) //@rl.while
        current = current.next; //@rl.step
    Item item = current.next.item; //@rl.item
    current.next = null; //@rl.cut
    return item; //@rl.return
}

// remove item, if it is in the list
public void remove(Item item) { //@rm
    if (first == null) return; //@rm.empty
    if (first.item.equals(item)) { //@rm.if
        first = first.next; //@rm.first
        return; //@rm.done
    }
    Node current = first; //@rm.start
    while (current.next != null && !current.next.item.equals(item)) //@rm.while
        current = current.next; //@rm.step
    if (current.next != null) //@rm.found
        current.next = current.next.next; //@rm.link
} //@rm.end

// is item in the list?
public boolean contains(Item item) { //@ct
    return find(item) != null; //@ct.find
}

// the first node that holds item, or null
private Node find(Item item) { //@find
    Node current = first; //@find.start
    while (current != null && !current.item.equals(item)) //@find.while
        current = current.next; //@find.step
    return current; //@find.return
}
`;

const pseudo = `
addFirst(item): //@af
    node ← new node with item //@af.node
    next of node ← first //@af.next
    first ← node //@af.first

addLast(item): //@al
    node ← new node with item //@al.node
    if the list is empty: //@al.empty
        first ← node, and stop //@al.first
    current ← first //@al.start
    while current has a next node: //@al.while
        current ← next of current //@al.step
    next of current ← node //@al.link

addAfter(x, item): //@aa
    current ← find(x) //@aa.find
    if there is no such node: stop //@aa.none
    node ← new node with item //@aa.node
    next of node ← next of current //@aa.next
    next of current ← node //@aa.link

removeFirst(): //@rf
    item ← item of first //@rf.item
    first ← next of first //@rf.first
    return item //@rf.return

removeLast(): //@rl
    if there is only one node: return removeFirst() //@rl.one
    current ← first //@rl.start
    while there are at least two nodes after current: //@rl.while
        current ← next of current //@rl.step
    item ← item of the node after current //@rl.item
    next of current ← nothing //@rl.cut
    return item //@rl.return

remove(item): //@rm
    if the list is empty: stop //@rm.empty
    if first holds item: //@rm.if
        first ← next of first //@rm.first
        stop //@rm.done
    current ← first //@rm.start
    while the node after current exists and does not hold item: //@rm.while
        current ← next of current //@rm.step
    if there is a node after current: //@rm.found
        next of current ← the node after that one //@rm.link
    done //@rm.end

contains(item): //@ct
    return whether find(item) finds a node //@ct.find

find(item): //@find
    current ← first //@find.start
    while current exists and does not hold item: //@find.while
        current ← next of current //@find.step
    return current //@find.return
`;

const help = {
  'af': 'Adds an item at the beginning. This takes the same time however long the list is.',
  'af.node': 'The new node is not part of the list yet.',
  'af.next': 'This has to come before the next line. Otherwise nothing would lead to the old first node, and the list would be lost.',
  'af.first': 'The list now begins with the new node.',
  'al': 'Adds an item at the end.',
  'al.node': 'Its link stays null, because it is going to be the last node.',
  'al.empty': 'An empty list has no last node to attach to.',
  'al.first': 'The new node is the whole list.',
  'al.start': 'Only the first node can be reached directly.',
  'al.while': 'The last node is the one whose link is null.',
  'al.step': 'Follow the link.',
  'al.link': 'The old last node now leads to the new one.',
  'aa': 'Adds an item in the middle. No other item has to move, as it would in an array.',
  'aa.find': 'Finding the place is the slow part.',
  'aa.none': '`x` is not in the list, so there is no place to add the item.',
  'aa.node': 'The new node is not part of the list yet.',
  'aa.next': 'Attach the rest of the list to the new node first, while `current` still leads to it.',
  'aa.link': 'Now `current` can let go of the rest.',
  'rf': 'Removes the first item. This takes the same time however long the list is.',
  'rf.item': 'Save the item before losing the node.',
  'rf.first': 'Skipping the node is enough to remove it. Java reclaims objects that nothing leads to.',
  'rf.return': 'Hand back the saved item.',
  'rl': 'Removes the last item.',
  'rl.one': 'There is no node before the last one, so this case is handled separately.',
  'rl.start': 'Look for the node before the last one, because that is the one that has to change.',
  'rl.while': 'Stop one node early. Links only go forward, so there is no way back from the last node.',
  'rl.step': 'Follow the link.',
  'rl.item': 'Save the item before losing the node.',
  'rl.cut': 'This is now the last node.',
  'rl.return': 'Hand back the saved item.',
  'rm': 'Removes the first node that holds `item`.',
  'rm.empty': 'Nothing to remove.',
  'rm.if': 'No node comes before the first one, so `first` itself has to change.',
  'rm.first': 'The list now begins with the second node.',
  'rm.done': 'Only one node is removed.',
  'rm.start': 'Look for the node before the one to remove.',
  'rm.while': 'Always look one node ahead, because the node before it is the one that has to change.',
  'rm.step': 'Follow the link.',
  'rm.found': 'If the loop ran to the end, `item` is not in the list.',
  'rm.link': 'Lead around the node. Nothing else has to move.',
  'rm.end': 'Java reclaims a node once nothing leads to it.',
  'ct': 'Tells whether `item` is in the list.',
  'ct.find': 'A linked list has no shortcut, even if it is in order. The nodes have to be visited one by one.',
  'find': 'Looks for the first node that holds `item`.',
  'find.start': 'Only the first node can be reached directly.',
  'find.while': 'Stop at the item or after the last node.',
  'find.step': 'Follow the link.',
  'find.return': 'This is null if the loop ran off the end.',
};

const K = x => `\`${x.k}\``;

function run({ start, ops }, t) {
  const nodes = chain(start), results = []; // nodes in the order they are drawn
  let first = nodes[0] ?? null, id = nodes.length, phase = '';
  t.snapshot = ({ ptr = {}, ...marks } = {}) => ({
    list: drawList(nodes, { ...marks, ptr: { first, ...ptr } }), phase, results: [...results],
    strips: [{ name: 'returned', items: results.map(r => ({ label: r })) }],
  });
  const make = (k, at) => { const x = { id: id++, k, next: null }; nodes.splice(at, 0, x); return x; };
  const drop = x => nodes.splice(nodes.indexOf(x), 1);
  const move = (x, line, msg) => {
    t.count('links followed');
    t.set({ current: x.next.k });
    t.step(line, msg, { cmp: x.next, ptr: { current: x.next } });
    return x.next;
  };

  const find = item => {
    let x = first;
    t.set({ current: x ? x.k : 'null' });
    t.step('find.start', x ? 'Start at the first node.' : 'The list is empty, so there is no node to start at.', { cmp: x, ptr: { current: x } });
    while (x && x.k !== item) {
      if (x.next) x = move(x, 'find.step', `${K(x)} is not \`${item}\`, so go on to the next node.`);
      else {
        t.set({ current: 'null' });
        t.step('find.step', `${K(x)} is not \`${item}\`, and it is the last node.`, { ptr: { current: null } });
        x = null;
      }
    }
    t.step('find.return', x ? `Found \`${item}\`.` : `\`${item}\` is not in the list.`, { ex: x, ptr: { current: x } });
    return x;
  };
  const search = (line, item, after) => t.call(line, {
    helper: 'find', fn: 'find', vars: { item }, enter: `Look for \`${item}\`.`, after, always: true,
  }, () => find(item));

  const code = {
    addFirst(item) {
      const node = make(item, 0);
      t.step('af.node', `Make a new node for \`${item}\`.`, { ex: node, ptr: { node } });
      node.next = first;
      t.step('af.next', first ? `Its link leads to the old first node, ${K(first)}.` : 'The list is empty, so its link stays empty too.', { ex: node, hot: node, ptr: { node } });
      first = node;
      t.step('af.first', `${K(node)} is now the first node.`, { ex: node });
    },
    addLast(item) {
      const node = make(item, nodes.length);
      t.step('al.node', `Make a new node for \`${item}\`.`, { ex: node, ptr: { node } });
      if (!first) {
        first = node;
        t.step('al.first', `The list is empty, so ${K(node)} becomes the first node.`, { ex: node });
        return;
      }
      let x = first;
      t.set({ current: x.k });
      t.step('al.start', 'Start at the first node and look for the last one.', { cmp: x, ex: node, ptr: { node, current: x } });
      while (x.next) x = move(x, 'al.step', `${K(x)} is not the last node, so go on to the next one.`);
      t.step('al.while', `${K(x)} has no next node, so it is the last one.`, { cmp: x, ex: node, ptr: { node, current: x } });
      x.next = node;
      t.step('al.link', `${K(x)} now leads to ${K(node)}.`, { ex: node, hot: x, ptr: { current: x } });
    },
    addAfter(x, item) {
      const at = search('aa.find', x, r => [r ? `The new node goes after \`${x}\`.` : `\`${x}\` was not found.`, { cmp: r, ptr: { current: r } }]);
      t.set({ current: at ? x : 'null' });
      if (!at) { t.step('aa.none', `There is no \`${x}\` to add \`${item}\` after, so nothing changes.`); return; }
      const node = make(item, nodes.indexOf(at) + 1);
      t.step('aa.node', `Make a new node for \`${item}\`.`, { ex: node, cmp: at, ptr: { node, current: at } });
      node.next = at.next;
      t.step('aa.next', node.next ? `The new node leads to ${K(node.next)}, the node after ${K(at)}.` : `${K(at)} is the last node, so the new node's link stays empty.`, { ex: node, cmp: at, hot: node, ptr: { node, current: at } });
      at.next = node;
      t.step('aa.link', `${K(at)} now leads to the new node, and \`${item}\` is in the list.`, { ex: node, hot: at, ptr: { current: at } });
    },
    removeFirst() {
      const x = first;
      t.set({ item: x.k });
      t.step('rf.item', `Save the first item, \`${x.k}\`.`, { ex: x });
      first = x.next;
      t.step('rf.first', first ? `The list now begins at ${K(first)}.` : 'There is no second node, so the list is now empty.', { dim: x });
      drop(x);
      results.push(x.k);
      t.step('rf.return', `Nothing leads to the node of \`${x.k}\` any more. Return \`${x.k}\`.`);
    },
    removeLast() {
      if (!first.next) {
        t.call('rl.one', { fn: 'removeFirst', enter: `${K(first)} is the only node, so this is the same as removing the first one.`, marks: { cmp: first } }, code.removeFirst);
        return;
      }
      let x = first;
      t.set({ current: x.k });
      t.step('rl.start', 'Start at the first node and look for the one before the last.', { cmp: x, ptr: { current: x } });
      while (x.next.next) x = move(x, 'rl.step', `At least two nodes come after ${K(x)}, so go on to the next one.`);
      const last = x.next;
      t.step('rl.while', `Only ${K(last)} comes after ${K(x)}.`, { cmp: x, ptr: { current: x } });
      t.set({ item: last.k });
      t.step('rl.item', `Save the last item, \`${last.k}\`.`, { ex: last, cmp: x, ptr: { current: x } });
      x.next = null;
      t.step('rl.cut', `${K(x)} no longer leads anywhere, so it is now the last node.`, { dim: last, cmp: x, hot: x, ptr: { current: x } });
      drop(last);
      results.push(last.k);
      t.step('rl.return', `Nothing leads to the node of \`${last.k}\` any more. Return \`${last.k}\`.`);
    },
    remove(item) {
      if (!first) { t.step('rm.empty', 'The list is empty, so there is nothing to remove.'); return; }
      if (first.k === item) {
        const x = first;
        t.step('rm.if', `\`${item}\` is in the first node.`, { ex: x });
        first = x.next;
        t.step('rm.first', first ? `The list now begins at ${K(first)}.` : 'There is no second node, so the list is now empty.', { dim: x });
        drop(x);
        t.step('rm.done', `Nothing leads to the node of \`${item}\` any more, so it is gone.`);
        return;
      }
      let x = first;
      t.set({ current: x.k });
      t.step('rm.start', `The first node does not hold \`${item}\`. Look at the node after it, and so on.`, { cmp: x, ptr: { current: x } });
      while (x.next && x.next.k !== item) x = move(x, 'rm.step', `The node after ${K(x)} holds ${K(x.next)}, not \`${item}\`, so go on.`);
      const out = x.next;
      if (!out) { t.step('rm.found', `No node comes after ${K(x)}, so \`${item}\` is not in the list. Nothing changes.`, { cmp: x, ptr: { current: x } }); return; }
      t.step('rm.while', `The node after ${K(x)} holds \`${item}\`.`, { cmp: x, ex: out, ptr: { current: x } });
      x.next = out.next;
      t.step('rm.link', x.next ? `${K(x)} now leads around it, to ${K(x.next)}.` : `Nothing comes after \`${item}\`, so ${K(x)} is now the last node.`, { cmp: x, dim: out, hot: x, ptr: { current: x } });
      drop(out);
      t.step('rm.end', `Nothing leads to the node of \`${item}\` any more, so it is gone.`);
    },
    contains(item) {
      const x = search('ct.find', item);
      results.push(String(!!x));
      t.step('ct.find', x ? `\`${item}\` is in the list, so return true.` : `\`${item}\` is not in the list, so return false.`, { ex: x });
    },
  };

  for (const { op, args } of ops) {
    phase = `${op}(${args.join(', ')})`;
    t.call(null, { fn: op, vars: Object.fromEntries(args.map((x, i) => [args.length === 2 && !i ? 'x' : 'item', x])) }, () => code[op](...args));
  }
}

const forms = { addFirst: ['item'], addLast: ['item'], addAfter: ['old item', 'new item'], removeFirst: [], removeLast: [], remove: ['item'], contains: ['item'] };
const MAX = 10;

function parse(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), names = Object.keys(forms), words = l => l.split(/[\s,()]+/).filter(Boolean);
  const start = /^list\b/i.test(lines[0] ?? '') ? words(lines.shift()).slice(1) : [];
  const ops = lines.map(line => {
    const [name, ...args] = words(line), op = names.find(x => x.toLowerCase() === name?.toLowerCase());
    if (!op) throw Error(/^list$/i.test(name) ? 'The list line has to come first.' : `Can't read the line "${line}". Start it with ${names.join(', ')}.`);
    if (args.length !== forms[op].length) throw Error(`Can't read the line "${line}". ${op} needs ${['no item', 'one item', 'two items'][forms[op].length]}.`);
    return { op, args };
  });
  if (!ops.length) throw Error('Enter at least one operation, such as: addFirst A');
  if (ops.length > 100) throw Error('Use at most 100 operations.');
  const long = [...start, ...ops.flatMap(o => o.args)].find(x => x.length > 5);
  if (long) throw Error(`"${long}" is too long to draw. Use at most 5 characters.`);
  replay({ start, ops }, l => { if (l.length > MAX) throw Error(`The list can hold at most ${MAX} items here, so that the picture stays readable.`); });
  return { start, ops };
}

// The same operations on an array.
export function replay({ start, ops }, each = () => {}) {
  const l = [...start], out = [];
  each(l);
  for (const { op, args: [x, y] } of ops) {
    const at = l.indexOf(x);
    if (/^remove./.test(op) && op !== 'remove' && !l.length) throw Error('The list is already empty, so nothing can be removed.');
    if (op === 'addFirst') l.unshift(x);
    else if (op === 'addLast') l.push(x);
    else if (op === 'addAfter') { if (at >= 0) l.splice(at + 1, 0, y); }
    else if (op === 'removeFirst') out.push(l.shift());
    else if (op === 'removeLast') out.push(l.pop());
    else if (op === 'remove') { if (at >= 0) l.splice(at, 1); }
    else out.push(String(at >= 0));
    each(l);
  }
  return { l, out };
}

export default {
  title: 'Linked list',
  source: null, file: null,
  java, pseudo, help, run, parse,
  actions: lineActions(forms),
  helpers: { find: true },
  views: { List: [linkedView(), stripView()] },
  legend: [['', 'node, with its link on the right'], ['cmp', 'being looked at'], ['ex', 'new or found'], ['dim', 'being removed']],
  input: { label: 'One operation per line', hint: 'addFirst, addLast, remove or contains with an item, addAfter with the old item and the new one, removeFirst, or removeLast. A first line such as "list A B C" makes a list before the run starts. Up to 10 items at once, with at most 5 characters each.', rows: 8 },
  demos: [
    { name: 'Adding', text: 'list pear fig\naddFirst plum\naddLast kiwi\naddAfter pear lime' },
    { name: 'Removing', text: 'list plum pear lime fig kiwi\nremove lime\nremoveFirst\nremoveLast' },
    { name: 'Searching', text: 'list plum pear lime fig kiwi\ncontains lime\ncontains date' },
    { name: 'Starting from an empty list', text: 'addLast plum\nremoveLast\naddFirst pear\nremove pear\ncontains pear' },
    { name: 'Items that are not there', text: 'list plum pear fig\naddAfter date kiwi\nremove date' },
    { name: 'Equal items (only the first counts)', text: 'list fig pear fig plum fig\nremove fig\naddAfter fig kiwi\nremove fig' },
    { name: 'Random operations', text: () => {
      const n = () => Math.floor(Math.random() * 100), l = Array.from({ length: 6 }, n), any = () => l[Math.floor(Math.random() * 6)];
      return `list ${l.join(' ')}\naddLast ${n()}\naddAfter ${any()} ${n()}\nremove ${any()}\ncontains ${any()}\nremoveLast`;
    } },
  ],
  notes: {
    about: 'Stores items in a chain of nodes, where each node holds an item and a link to the next node. The page shows how items are added, removed and found.',
    facts: [
      ['addFirst, removeFirst', 'O(1).'],
      ['Everything else', 'O(n), because the only way to reach a node is to follow the links from the beginning.'],
      ['Extra memory', 'One link per item.'],
    ],
    watch: [
      'Adding or removing a node only changes one or two links. In an array, everything after it would have to move.',
      'Removing a node means changing the one before it. That is why the search looks one node ahead.',
      'A new node gets its own link first. In the opposite order, the rest of the list would be lost.',
      'Keeping a second variable for the last node would make `addLast` fast. `removeLast` would still be slow, because links only go forward.',
    ],
  },
};
