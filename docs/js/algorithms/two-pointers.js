import { chain, drawList, parseItems, randomItems } from '../lists.js';
import { linkedView } from '../views/linked.js';

const middle = {
  java: `
// the middle node, or the left one of the two middle nodes
public static Node middle(Node first) { //@mid
    Node slow = first; //@mid.slow
    Node fast = first; //@mid.fast
    while (fast.next != null && fast.next.next != null) { //@mid.while
        slow = slow.next; //@mid.one
        fast = fast.next.next; //@mid.two
    }
    return slow; //@mid.return
}
`,
  pseudo: `
middle(first): //@mid
    slow ← first //@mid.slow
    fast ← first //@mid.fast
    while there are at least two nodes after fast: //@mid.while
        move slow one node along //@mid.one
        move fast two nodes along //@mid.two
    return slow //@mid.return
`,
  help: {
    'mid': 'Finds the middle in one pass, without knowing how long the list is.',
    'mid.slow': 'This one will end up in the middle.',
    'mid.fast': 'This one will end up at the end.',
    'mid.while': 'Both checks are needed. If `fast.next` is null, there is no `fast.next.next` to look at.',
    'mid.one': 'One node per round.',
    'mid.two': 'Two nodes per round, so `fast` is always twice as far along as `slow`.',
    'mid.return': '`fast` has covered the whole list, so `slow` has covered half of it.',
  },
};
const nth = {
  java: `
// the node that has n nodes after it, or null
public static Node fromLast(Node first, int n) { //@nth
    Node ahead = first; //@nth.ahead
    for (int i = 0; i < n; i++) { //@nth.for
        ahead = ahead.next; //@nth.gap
        if (ahead == null) return null; //@nth.none
    }
    Node behind = first; //@nth.behind
    while (ahead.next != null) { //@nth.while
        ahead = ahead.next; //@nth.moveAhead
        behind = behind.next; //@nth.moveBehind
    }
    return behind; //@nth.return
}
`,
  pseudo: `
fromLast(first, n): //@nth
    ahead ← first //@nth.ahead
    repeat n times: //@nth.for
        move ahead one node along //@nth.gap
        if it runs off the list: return nothing //@nth.none
    behind ← first //@nth.behind
    while there is a node after ahead: //@nth.while
        move ahead one node along //@nth.moveAhead
        move behind one node along //@nth.moveBehind
    return behind //@nth.return
`,
  help: {
    'nth': 'Finds the nth node from the end in one pass. With `n = 0`, that is the last node.',
    'nth.ahead': 'This one gets a head start.',
    'nth.for': 'Open a gap of `n` nodes.',
    'nth.gap': 'Follow the link.',
    'nth.none': 'The list has `n` nodes or fewer, so no node has `n` nodes after it.',
    'nth.behind': 'This one starts only now, `n` nodes behind.',
    'nth.while': 'Go on until `ahead` is at the last node.',
    'nth.moveAhead': 'Both move together, so the gap stays the same.',
    'nth.moveBehind': 'Both move together, so the gap stays the same.',
    'nth.return': '`ahead` is at the last node, and `behind` is `n` nodes before it.',
  },
};

const K = x => `\`${x.k}\``, times = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;

function run(items, t, { find }) {
  const nodes = chain(items), first = nodes[0], n = nodes.length;
  t.snapshot = ({ answer, ...marks } = {}) => ({ list: drawList(nodes, { ...marks, done: answer }), answer: answer?.k ?? null });
  if (find === 'middle') {
    let slow = 0, fast = 0;
    const ptr = () => ({ slow: nodes[slow], fast: nodes[fast] });
    t.stack.push({ fn: 'middle', vars: { first: first.k, slow: first.k, fast: first.k } });
    t.step('mid.fast', 'Both variables start at the first node.', { cmp: first, ptr: ptr() });
    while (fast + 2 < n) {
      slow++;
      fast += 2;
      t.count('rounds');
      t.set({ slow: nodes[slow].k, fast: nodes[fast].k });
      t.step('mid.two', `At least two more nodes were left. So \`slow\` moves one along, to ${K(nodes[slow])}, and \`fast\` moves two, to ${K(nodes[fast])}.`, { ex: nodes[slow], cmp: nodes[fast], ptr: ptr() });
    }
    t.step('mid.while', fast === n - 1 ? `${K(nodes[fast])} is the last node, so stop.` : `Only one node comes after ${K(nodes[fast])}, so \`fast\` can't move two along. Stop.`, { ex: nodes[slow], cmp: nodes[fast], ptr: ptr() });
    t.step('mid.return', n % 2 ? `${K(nodes[slow])} is the middle, with ${times(slow, 'node')} on each side.` : `The list has two middle nodes. ${K(nodes[slow])} is the left one.`, { answer: nodes[slow], ptr: ptr() });
    return;
  }
  let ahead = 0;
  t.stack.push({ fn: 'fromLast', vars: { first: first.k, n: find, ahead: first.k } });
  t.step('nth.ahead', find ? `Look for the node with ${times(find, 'node')} after it. First, give \`ahead\` a head start.` : 'With `n` = 0, look for the last node. No head start is needed.', { cmp: first, ptr: { ahead: first } });
  for (let i = 0; i < find; i++) {
    ahead++;
    t.count('links followed');
    t.set({ i, ahead: nodes[ahead]?.k ?? 'null' });
    if (ahead === n) { t.step('nth.none', `\`ahead\` has run off the list. It has only ${times(n, 'node')}, so none of them has ${find} after it.`, { ptr: { ahead: null } }); return; }
    t.step('nth.gap', `Move \`ahead\` to ${K(nodes[ahead])}. It is ${times(i + 1, 'node')} from the start.`, { cmp: nodes[ahead], ptr: { ahead: nodes[ahead] } });
  }
  let behind = 0;
  const ptr = () => ({ behind: nodes[behind], ahead: nodes[ahead] });
  t.set({ i: undefined, behind: first.k });
  t.step('nth.behind', `Now \`behind\` starts at the first node, ${times(find, 'node')} behind.`, { ex: first, cmp: nodes[ahead], ptr: ptr() });
  while (ahead < n - 1) {
    ahead++;
    behind++;
    t.count('links followed');
    t.count('links followed');
    t.set({ ahead: nodes[ahead].k, behind: nodes[behind].k });
    t.step('nth.moveBehind', 'Move both one node along. The gap stays the same.', { ex: nodes[behind], cmp: nodes[ahead], ptr: ptr() });
  }
  t.step('nth.while', `${K(nodes[ahead])} is the last node, so stop.`, { ex: nodes[behind], cmp: nodes[ahead], ptr: ptr() });
  t.step('nth.return', find ? `${K(nodes[behind])} has ${times(find, 'node')} after it.` : `${K(nodes[behind])} is the last node.`, { answer: nodes[behind], ptr: ptr() });
}

const part = key => o => (o.find === 'middle' ? middle : nth)[key];
export default {
  title: 'Middle and nth from last',
  source: null, file: null,
  java: part('java'), pseudo: part('pseudo'), help: part('help'), run,
  parse: text => parseItems(text),
  options: [{ key: 'find', label: 'Find', choices: items => [['middle', 'The middle'], ...Array.from({ length: items.length + 1 }, (_, n) => [n, n === 0 ? 'n = 0, the last' : n === items.length ? `n = ${n}, too far` : `n = ${n}`])] }],
  helpers: {},
  views: { List: [linkedView()] },
  legend: [['', 'node, with its link on the right'], ['ex', 'slower variable'], ['cmp', 'faster variable'], ['done', 'answer']],
  input: { label: 'Items of the list', hint: '1 to 10 items, separated by spaces. At most 5 characters each.' },
  demos: [
    { name: 'Middle of 7 nodes', text: 'plum pear lime fig kiwi date nut', opts: { find: 'middle' } },
    { name: 'Middle of 8 nodes', text: 'plum pear lime fig kiwi date nut mango', opts: { find: 'middle' } },
    { name: '2nd from last', text: 'plum pear lime fig kiwi date nut', opts: { find: 2 } },
    { name: 'The last node (n = 0)', text: 'plum pear lime fig kiwi', opts: { find: 0 } },
    { name: 'All the way back to the first', text: 'plum pear lime fig kiwi', opts: { find: 4 } },
    { name: 'n is too big', text: 'plum pear lime fig', opts: { find: 4 } },
    { name: 'Random items', text: () => randomItems(9), opts: { find: 'middle' } },
  ],
  notes: {
    title: 'Middle and nth from last node of a linked list',
    about: 'Finds the middle node of a linked list, or the nth one from the end, in one pass and without counting the nodes first.',
    facts: [
      ['Time', 'O(n), in a single pass.'],
      ['Extra memory', 'O(1). The list does not have to be counted or copied.'],
    ],
    watch: [
      'Neither method knows how long the list is. The distance between the two variables carries that information.',
      'For the middle, one variable is twice as fast as the other. For the nth from last, both are equally fast, but one starts later.',
      'With an even number of nodes, `fast` stops one node before the end.',
      'If the list also had links going backward, two variables could start at both ends and meet in the middle.',
    ],
  },
};
