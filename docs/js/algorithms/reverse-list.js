import { chain, drawList, parseItems, randomItems } from '../lists.js';
import { linkedView } from '../views/linked.js';

const loop = {
  java: `
// reverse the list and return its new first node
public static Node reverse(Node first) { //@rev
    Node previous = null; //@rev.previous
    Node current = first; //@rev.current
    while (current != null) { //@rev.while
        Node next = current.next; //@rev.next
        current.next = previous; //@rev.turn
        previous = current; //@rev.movePrev
        current = next; //@rev.moveCur
    }
    return previous; //@rev.return
}
`,
  pseudo: `
reverse(first): //@rev
    previous ← nothing //@rev.previous
    current ← first //@rev.current
    while there is a current node: //@rev.while
        next ← next of current //@rev.next
        next of current ← previous //@rev.turn
        previous ← current //@rev.movePrev
        current ← next //@rev.moveCur
    return previous //@rev.return
`,
  help: {
    'rev': 'Turns every link around. No node moves, and no new nodes are made.',
    'rev.previous': 'Nothing comes before the first node, so its link will be null in the end.',
    'rev.current': 'The node whose link is turned next.',
    'rev.while': '`current` is null after the last node.',
    'rev.next': 'The next line overwrites this link, and it is the only way to the rest of the list. So save it first.',
    'rev.turn': 'The node now leads back to the one before it.',
    'rev.movePrev': 'Everything up to this node is already reversed.',
    'rev.moveCur': 'Go on with the rest of the list.',
    'rev.return': '`current` has run off the end, so `previous` is the old last node.',
  },
};
const recursive = {
  java: `
// reverse the list and return its new first node
public static Node reverse(Node first) { //@rev
    if (first == null || first.next == null) return first; //@rev.base
    Node second = first.next; //@rev.second
    Node last = reverse(second); //@rev.call
    second.next = first; //@rev.turn
    first.next = null; //@rev.cut
    return last; //@rev.return
}
`,
  pseudo: `
reverse(first): //@rev
    if there are fewer than two nodes: return first //@rev.base
    second ← next of first //@rev.second
    last ← reverse(second) //@rev.call
    next of second ← first //@rev.turn
    next of first ← nothing //@rev.cut
    return last //@rev.return
`,
  help: {
    'rev': 'Reverses the list that begins at `first`.',
    'rev.base': 'A list with one node is its own reverse.',
    'rev.second': 'After the call, this will be the last node of the reversed part.',
    'rev.call': 'Reverse everything after `first`. Trust the call to do it, and then only `first` is left to attach.',
    'rev.turn': '`first` still leads to `second`, so `second` can be reached even though it is now at the end.',
    'rev.cut': '`first` is the last node now. Without this line, `first` and `second` would lead to each other forever.',
    'rev.return': 'The old last node is the new first one. Every call hands back the same node.',
  },
};

const K = x => `\`${x.k}\``;

function run(items, t, { how }) {
  const nodes = chain(items);
  let order = nodes, phase = '';
  t.snapshot = marks => ({ list: drawList(order, marks), phase });
  t.counts['links turned'] = 0;
  const end = first => {
    order = [...nodes].reverse();
    t.step('rev.return', `The list is reversed. This is the same list, drawn from its new first node, ${K(first)}.`, { done: nodes, ptr: { first } });
  };
  if (how === 'loop') {
    let prev = null, cur = nodes[0];
    const old = () => nodes.slice(0, cur ? nodes.indexOf(cur) : nodes.length), ptr = x => ({ previous: prev, current: cur, ...x });
    t.stack.push({ fn: 'reverse', vars: { first: cur.k } });
    t.set({ previous: 'null', current: cur.k });
    t.step('rev.current', 'Start at the first node. Nothing comes before it.', { cmp: cur, ptr: ptr() });
    while (cur) {
      const next = cur.next;
      t.set({ next: next ? next.k : 'null' });
      t.step('rev.next', next ? `Save the way to the rest of the list, which starts at ${K(next)}.` : `Nothing comes after ${K(cur)}, so this is the last round.`, { done: old(), cmp: cur, ptr: ptr({ next }) });
      cur.next = prev;
      t.count('links turned');
      t.step('rev.turn', prev ? `Turn the link of ${K(cur)} around. It now leads back to ${K(prev)}.` : `${K(cur)} will be the last node, so its link becomes empty.`, { done: old(), ex: cur, hot: cur, ptr: ptr({ next }) });
      prev = cur;
      cur = next;
      t.set({ previous: prev.k, current: cur ? cur.k : 'null', next: undefined });
      t.step('rev.moveCur', cur ? `Move both variables one node along. Everything up to ${K(prev)} is reversed.` : 'Move both variables along. Now there is no current node.', { done: old(), cmp: cur, ptr: ptr() });
    }
    t.step('rev.return', `Every link is turned around, and \`previous\` is the new first node, ${K(prev)}.`, { done: nodes, ptr: { previous: prev } });
    end(prev);
    return;
  }
  const reverse = i => {
    const first = nodes[i], second = nodes[i + 1], back = nodes.slice(i + 1);
    if (!second) { t.step('rev.base', `Only ${K(first)} is left. One node is already in reverse order, so return it.`, { done: first, ptr: { first } }); return first; }
    t.set({ second: second.k });
    const last = t.call('rev.call', { fn: 'reverse', vars: { first: second.k }, enter: `Before doing anything with ${K(first)}, reverse the list that starts at ${K(second)}.`, marks: { cmp: first, ptr: { first, second } } }, () => reverse(i + 1));
    t.set({ last: last.k });
    t.step('rev.call', `Everything after ${K(first)} is reversed. It now begins with ${K(last)}${second === last ? '' : ` and ends with ${K(second)}`}.`, { done: back, cmp: first, ptr: { first, second, last } });
    second.next = first;
    t.count('links turned');
    t.step('rev.turn', `Attach ${K(first)} at the end, after ${K(second)}. For a moment, the two lead to each other.`, { done: back, ex: first, hot: second, ptr: { first, second, last } });
    first.next = null;
    t.step('rev.cut', `${K(first)} is now the last node, so its link becomes empty.`, { done: back, ex: first, hot: first, ptr: { first, second, last } });
    return last;
  };
  t.stack.push({ fn: 'reverse', vars: { first: nodes[0].k } });
  end(reverse(0));
}

const pickHow = part => o => (o.how === 'loop' ? loop : recursive)[part];
export default {
  title: 'Reverse a linked list',
  source: null, file: null,
  java: pickHow('java'), pseudo: pickHow('pseudo'), help: pickHow('help'), run,
  parse: text => parseItems(text),
  options: [{ key: 'how', label: 'With', choices: [['loop', 'A loop'], ['recursion', 'Recursion']] }],
  helpers: {},
  views: { List: [linkedView()] },
  legend: [['', 'node, with its link on the right'], ['cmp', 'current node'], ['ex', 'changing'], ['done', 'reversed']],
  input: { label: 'Items of the list', hint: '1 to 10 items, separated by spaces. At most 5 characters each.' },
  demos: [
    { name: 'Six nodes', text: 'plum pear lime fig kiwi date', opts: { how: 'loop' } },
    { name: 'Six nodes, with recursion', text: 'plum pear lime fig kiwi date', opts: { how: 'recursion' } },
    { name: 'Two nodes', text: 'plum pear' },
    { name: 'One node', text: 'plum' },
    { name: 'Random items', text: () => randomItems(8) },
  ],
  notes: {
    about: 'Turns a linked list around, so that the last node comes first. It changes the links, and makes no new nodes.',
    facts: [
      ['Time', 'O(n). Every link is turned around once.'],
      ['Extra memory', 'O(1) with a loop. O(n) with recursion, because every node has a call that is waiting.'],
    ],
    watch: [
      'No node moves in memory. Only the links change, and the last step just draws the list the other way around.',
      'The loop turns links around on the way forward. Recursion first goes all the way to the end, and turns them on the way back.',
      'In the middle of the loop there are two separate lists: the reversed part, and the rest. `next` is the only thing that still leads to the rest.',
      'Reversing twice gives back the original list. That makes it possible to visit a list forward and then backward, although its links only go one way.',
    ],
  },
};
