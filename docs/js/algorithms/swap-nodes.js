import { shuffled } from './bst.js';
import { chain, drawList, parseItems } from '../lists.js';
import { linkedView } from '../views/linked.js';

const java = `
// swap the nodes x and y, and return the first node of the list
public static Node swap(Node first, Node x, Node y) { //@swap
    Node dummy = new Node(); //@swap.dummy
    dummy.next = first; //@swap.first

    Node beforeX = dummy; //@x.start
    while (beforeX.next != x) //@x.while
        beforeX = beforeX.next; //@x.step

    Node beforeY = dummy; //@y.start
    while (beforeY.next != y) //@y.while
        beforeY = beforeY.next; //@y.step

    // swap the links that lead to x and y
    beforeX.next = y; //@swap.toY
    beforeY.next = x; //@swap.toX

    // swap the links that lead on from x and y
    Node temp = x.next; //@swap.temp
    x.next = y.next; //@swap.fromX
    y.next = temp; //@swap.fromY

    return dummy.next; //@swap.return
}
`;
const pseudo = `
swap(first, x, y): //@swap
    dummy ← new node //@swap.dummy
    next of dummy ← first //@swap.first

    beforeX ← dummy //@x.start
    while next of beforeX is not x: //@x.while
        beforeX ← next of beforeX //@x.step

    beforeY ← dummy //@y.start
    while next of beforeY is not y: //@y.while
        beforeY ← next of beforeY //@y.step

    // swap the links that lead to x and y
    next of beforeX ← y //@swap.toY
    next of beforeY ← x //@swap.toX

    // swap the links that lead on from x and y
    temp ← next of x //@swap.temp
    next of x ← next of y //@swap.fromX
    next of y ← temp //@swap.fromY

    return next of dummy //@swap.return
`;
const help = {
  'swap': 'Swaps the nodes themselves by changing links. The items stay in their nodes.',
  'swap.dummy': 'A node without an item. With it, even the first node has a node before it, so it needs no special case.',
  'swap.first': 'Put it in front of the list.',
  'x.start': 'Links only go forward, so the node before `x` has to be searched for from the beginning.',
  'x.while': 'Look one node ahead.',
  'x.step': 'Follow the link.',
  'y.start': 'The same again for `y`.',
  'y.while': 'Look one node ahead.',
  'y.step': 'Follow the link.',
  'swap.toY': 'The link that led to `x` now leads to `y`.',
  'swap.toX': 'The link that led to `y` now leads to `x`. If `x` is right before `y`, this is the link of `x` itself, so `x` leads to itself for a moment.',
  'swap.temp': 'Save one of the links, as in any swap.',
  'swap.fromX': '`x` now leads to what came after `y`.',
  'swap.fromY': '`y` now leads to what came after `x`. If the two are neighbors, one of the lines above has already changed a link so that this still comes out right.',
  'swap.return': 'This is a different node than before if `x` or `y` was the first one.',
};

const K = x => x.dummy ? 'the dummy node' : `\`${x.k}\``, cap = s => s[0].toUpperCase() + s.slice(1);

function run({ items, x: a, y: b }, t) {
  const list = chain(items), x = list[items.indexOf(a)], y = list[items.indexOf(b)], dummy = { id: items.length, k: '', next: null, dummy: true };
  let nodes = [dummy, ...list], phase = '', first = list[0], ptr = {};
  t.snapshot = ({ ptr: more = {}, ...marks } = {}) => ({ list: drawList(nodes, { done: [x, y], ...marks, ptr: { x, y, ...ptr, ...more } }), phase });
  t.stack.push({ fn: 'swap', vars: { first: first.k, x: a, y: b } });
  dummy.next = first;
  ptr = { dummy };
  t.step('swap.first', `Swap ${K(x)} and ${K(y)}. First, put a dummy node in front of the list.`, { hot: dummy });

  const before = (node, name, tag) => {
    let p = dummy;
    ptr[name] = p;
    t.set({ [name]: 'dummy' });
    t.step(`${tag}.start`, `Look for the node before ${K(node)}, starting at the dummy node.`, { cmp: p });
    while (p.next !== node) {
      const skip = p.next;
      p = ptr[name] = skip;
      t.count('links followed');
      t.set({ [name]: p.k });
      t.step(`${tag}.step`, `The next node is ${K(skip)}, not ${K(node)}, so go on.`, { cmp: p });
    }
    t.step(`${tag}.while`, `${cap(K(p))} is right before ${K(node)}.`, { cmp: p });
    return p;
  };
  phase = 'Find the nodes before';
  const bx = before(x, 'beforeX', 'x'), by = before(y, 'beforeY', 'y');
  phase = 'Change the links';
  const near = by === x ? 'xy' : bx === y ? 'yx' : '';
  bx.next = y;
  t.step('swap.toY', `The link that led to ${K(x)} now leads to ${K(y)}.${near === 'yx' ? ` ${K(y)} comes right before ${K(x)}, so for a moment it leads to itself.` : ''}`, { hot: bx });
  by.next = x;
  t.step('swap.toX', `The link that led to ${K(y)} now leads to ${K(x)}.${near === 'xy' ? ` ${K(x)} came right before ${K(y)}, so for a moment it leads to itself.` : ''}`, { hot: by });
  const temp = x.next, to = n => n ? K(n) : 'nothing';
  t.set({ temp: temp ? temp.k : 'null' });
  t.step('swap.temp', `Save where ${K(x)} leads: ${temp === x ? 'to itself' : to(temp)}.`, { cmp: x, ptr: { temp } });
  x.next = y.next;
  t.step('swap.fromX', x.next ? `${K(x)} now leads to where ${K(y)} does: ${x.next === y ? 'to ' + K(y) + ' itself' : K(x.next)}.` : `${K(y)} was the last node, so now ${K(x)} is.`, { hot: x, ptr: { temp } });
  y.next = temp;
  t.step('swap.fromY', temp ? `${K(y)} now leads to the saved node, ${K(temp)}.` : `${K(x)} was the last node, so now ${K(y)} is.`, { hot: y, ptr: { temp } });
  t.set({ temp: undefined });
  first = dummy.next;
  phase = 'Finished';
  ptr = { first };
  nodes = [];
  for (let n = first; n; n = n.next) nodes.push(n);
  t.step('swap.return', `Here is the same list, drawn in its new order. Its first node is ${K(first)}, and the dummy node is no longer needed.`);
}

function parse(text) {
  const [one = '', two = '', ...more] = text.split('\n').map(l => l.trim()).filter(Boolean);
  const items = parseItems(one, { min: 2, max: 9 }), pair = two.split(/[\s,]+/).filter(Boolean);
  if (more.length || pair.length !== 2) throw Error('Enter the list on the first line, and the two items to swap on the second.');
  if (new Set(items).size < items.length) throw Error('Use different items, so that it is clear which two to swap.');
  const none = pair.find(p => !items.includes(p));
  if (none) throw Error(`"${none}" is not in the list.`);
  if (pair[0] === pair[1]) throw Error('Choose two different items to swap.');
  return { items, x: pair[0], y: pair[1] };
}

export default {
  title: 'Swap two nodes',
  source: null, file: null,
  java, pseudo, help, run, parse,
  helpers: {},
  views: { List: [linkedView()] },
  legend: [['', 'node, with its link on the right'], ['done', 'node to swap'], ['cmp', 'being looked at'], ['hot', 'changed link']],
  input: { label: 'The list, then the two items to swap', hint: '2 to 9 different items on the first line, and two of them on the second. At most 5 characters each.' },
  demos: [
    { name: 'Two nodes in the middle', text: 'plum pear lime fig kiwi date\npear kiwi' },
    { name: 'Neighbors', text: 'plum pear lime fig kiwi date\nlime fig' },
    { name: 'Neighbors, given the other way around', text: 'plum pear lime fig kiwi date\nfig lime' },
    { name: 'First and last', text: 'plum pear lime fig kiwi\nplum kiwi' },
    { name: 'A list of two', text: 'plum pear\nplum pear' },
    { name: 'Random items', text: () => {
      const n = shuffled(Array.from({ length: 90 }, (_, i) => i + 10)).slice(0, 8);
      return `${n.join(' ')}\n${shuffled(n).slice(0, 2).join(' ')}`;
    } },
  ],
  notes: {
    title: 'Swap two nodes of a linked list',
    about: 'Exchanges two nodes in a linked list by changing the links that lead to them and from them. The items stay in their nodes.',
    facts: [
      ['Time', 'O(n), all of it for finding the two nodes before. The swap itself changes four links.'],
      ['Extra memory', 'O(1).'],
    ],
    watch: [
      'Four links are involved: the ones that lead to `x` and `y`, and the ones that lead on from them. If the nodes are neighbors, one link plays two parts, so only three change.',
      'The code has no special case for neighbors. Watch how one node leads to itself for a moment, and how the last two lines put that right.',
      'The dummy node does away with the special case for the first node.',
      'Swapping the items instead would be easier. Swapping the nodes matters when something else holds on to them.',
    ],
  },
};
