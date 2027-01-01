import { stacksView } from '../views/stacks.js';

const loop = {
  java: `
// sort the stack, with the largest item on top
public static void sort(Stack<Integer> stack) { //@sort
    Stack<Integer> helper = new Stack<Integer>(); //@sort.helper
    while (!stack.isEmpty()) { //@sort.while
        int item = stack.pop(); //@sort.pop
        while (!helper.isEmpty() && helper.peek() < item) //@sort.inner
            stack.push(helper.pop()); //@sort.back
        helper.push(item); //@sort.push
    }
    while (!helper.isEmpty()) //@sort.dump
        stack.push(helper.pop()); //@sort.move
} //@sort.end
`,
  pseudo: `
sort(stack): //@sort
    helper ← empty stack //@sort.helper
    while stack is not empty: //@sort.while
        item ← pop from stack //@sort.pop
        while the top of helper is smaller than item: //@sort.inner
            pop from helper, and push that onto stack //@sort.back
        push item onto helper //@sort.push
    while helper is not empty: //@sort.dump
        pop from helper, and push that onto stack //@sort.move
    done //@sort.end
`,
  help: {
    'sort': 'Sorts a stack with one more stack and one variable.',
    'sort.helper': 'This one is always in order, with its smallest item on top.',
    'sort.while': 'Every round puts one more item in its place in `helper`.',
    'sort.pop': 'Hold on to one item.',
    'sort.inner': 'Smaller items are in the way. They have to end up above `item`, not below it.',
    'sort.back': 'Put them back on the stack for now. They will return soon.',
    'sort.push': 'Everything below is at least as large, so `helper` stays in order.',
    'sort.dump': '`helper` is in order, but upside down.',
    'sort.move': 'Moving a stack item by item turns it over.',
    'sort.end': 'The largest item is on top.',
  },
};
const recursive = {
  java: `
// sort the stack, with the largest item on top
public static void sort(Stack<Integer> stack) { //@sort
    if (stack.isEmpty()) return; //@sort.base
    int item = stack.pop(); //@sort.pop
    sort(stack); //@sort.call
    insert(stack, item); //@sort.insert
}

// put item in its place in a stack that is already in order
private static void insert(Stack<Integer> stack, int item) { //@ins
    if (stack.isEmpty() || stack.peek() <= item) { //@ins.if
        stack.push(item); //@ins.push
        return;
    }
    int top = stack.pop(); //@ins.pop
    insert(stack, item); //@ins.call
    stack.push(top); //@ins.back
}
`,
  pseudo: `
sort(stack): //@sort
    if stack is empty: stop //@sort.base
    item ← pop from stack //@sort.pop
    sort(stack) //@sort.call
    insert(stack, item) //@sort.insert

insert(stack, item): //@ins
    if stack is empty, or its top is not larger than item: //@ins.if
        push item onto stack, and stop //@ins.push
    top ← pop from stack //@ins.pop
    insert(stack, item) //@ins.call
    push top onto stack //@ins.back
`,
  help: {
    'sort': 'Sorts a stack without a second one. The items wait in the variables of the calls instead.',
    'sort.base': 'An empty stack is in order.',
    'sort.pop': 'This call holds on to one item.',
    'sort.call': 'Sort everything below it.',
    'sort.insert': 'The rest is in order, so only this item still needs a place.',
    'ins': 'Puts one item into a stack that is in order.',
    'ins.if': 'Nothing larger is on top, so `item` belongs here.',
    'ins.push': 'The stack stays in order.',
    'ins.pop': 'The top is larger, so it has to end up above `item`. This call holds on to it.',
    'ins.call': 'Try again one item lower.',
    'ins.back': '`item` is somewhere below, so the larger one can go back on top.',
  },
};

function run(keys, t, { how }) {
  const stack = keys.map((k, id) => ({ id, k })), side = [], held = [], top = l => l.at(-1), count = () => t.count('moves');
  let phase = '', done = false;
  t.snapshot = ({ ex, cmp } = {}) => ({
    phase, n: keys.length, a: [...stack],
    stacks: [{ name: 'stack', items: [...stack] }, { name: 'item', items: [...held], loose: true }, { name: how === 'loop' ? 'helper' : 'waiting in calls', items: [...side] }],
    cls: Object.fromEntries([...stack, ...side, ...held].map(x => [x.id, (x === ex ? 'ex' : done ? 'done' : '') + (x === cmp ? ' cmp' : '')])),
  });
  if (how === 'loop') {
    t.stack.push({ fn: 'sort', vars: {} });
    t.step('sort.helper', 'Start with an empty second stack, called `helper`.');
    while (stack.length) {
      const item = stack.pop();
      held.push(item);
      count();
      phase = `Place ${item.k}`;
      t.set({ item: item.k });
      t.step('sort.pop', `Take ${item.k} from the stack.`, { ex: item });
      while (side.length) {
        const h = top(side);
        t.count('compares');
        t.step('sort.inner', h.k < item.k ? `${h.k}, on top of \`helper\`, is smaller than ${item.k}, so it is in the way.` : `${h.k}, on top of \`helper\`, is not smaller than ${item.k}, so this is the right place.`, { ex: item, cmp: h });
        if (h.k >= item.k) break;
        stack.push(side.pop());
        count();
        t.step('sort.back', `Put ${h.k} back on the stack for now.`, { ex: h });
      }
      side.push(held.pop());
      count();
      t.step('sort.push', `Put ${item.k} on \`helper\`${side.length === 1 ? ', which was empty' : ''}.`, { ex: item });
    }
    t.set({ item: undefined });
    phase = 'Turn it over';
    t.step('sort.dump', 'The stack is empty, and `helper` is in order, with the smallest item on top.');
    while (side.length) {
      const x = side.pop();
      stack.push(x);
      count();
      t.step('sort.move', `Move ${x.k} to the stack.`, { ex: x });
    }
    done = true;
    phase = 'Sorted';
    t.step('sort.end', 'The stack is in order, with the largest item on top.');
    return;
  }
  const insert = item => {
    const x = top(stack);
    if (x) t.count('compares');
    if (!x || x.k <= item.k) {
      t.step('ins.if', x ? `${x.k} is not larger than ${item.k}, so ${item.k} belongs right above it.` : `The stack is empty, so ${item.k} goes at the bottom.`, { ex: item, cmp: x });
      stack.push(held.pop());
      count();
      t.step('ins.push', `Put ${item.k} on the stack.`, { ex: item });
      return;
    }
    t.step('ins.if', `${x.k} is larger than ${item.k}, so ${item.k} belongs somewhere below it.`, { ex: item, cmp: x });
    side.push(stack.pop());
    count();
    t.set({ top: x.k });
    t.step('ins.pop', `Take ${x.k} off. This call holds on to it.`, { ex: x });
    t.call('ins.call', { fn: 'insert', vars: { item: item.k }, enter: `Insert ${item.k} into what is left of the stack.`, marks: { ex: item } }, () => insert(item));
    stack.push(side.pop());
    count();
    t.step('ins.back', `Back in the call that holds ${x.k}. Put it back on top.`, { ex: x });
  };
  const sort = () => {
    if (!stack.length) { t.step('sort.base', 'The stack is empty, so it is in order. Now the calls return one by one.'); return; }
    const item = stack.pop();
    side.push(item);
    count();
    t.set({ item: item.k });
    t.step('sort.pop', `Take ${item.k} from the stack. This call holds on to it.`, { ex: item });
    t.call('sort.call', { fn: 'sort' }, sort);
    held.push(side.pop());
    phase = `Insert ${item.k}`;
    t.call('sort.insert', {
      helper: 'insert', fn: 'insert', vars: { item: item.k }, always: true, enter: `Everything in the stack is in order. Put ${item.k} in its place.`, marks: { ex: item },
      after: () => [`${item.k} is in its place, and the stack is in order: ${stack.map(x => x.k).join(', ')} from the bottom up.`, { ex: item }],
    }, () => insert(item));
  };
  t.stack.push({ fn: 'sort', vars: {} });
  phase = 'Take everything off';
  sort();
  done = true;
  phase = 'Sorted';
  t.step('sort.insert', 'The first call is finished. The stack is in order, with the largest item on top.');
}

function parse(text) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean), bad = w.find(x => !/^\d{1,4}$/.test(x));
  if (bad) throw Error(`"${bad}" is not a whole number from 0 to 9999.`);
  if (w.length < 2) throw Error('Enter at least 2 numbers, separated by spaces.');
  if (w.length > 8) throw Error('Use at most 8 numbers, so that the picture stays readable.');
  return w.map(Number);
}

const part = key => o => (o.how === 'loop' ? loop : recursive)[key];
export default {
  title: 'Sort a stack',
  source: null, file: null,
  java: part('java'), pseudo: part('pseudo'), help: part('help'), run, parse,
  options: [{ key: 'how', label: 'With', choices: [['loop', 'A loop and a second stack'], ['recursion', 'Recursion']] }],
  helpers: { insert: true },
  views: { Stacks: [stacksView()] },
  legend: [['', 'item'], ['ex', 'moving'], ['cmp', 'being compared'], ['done', 'in order']],
  input: { label: 'Numbers in the stack, from the bottom up', hint: '2 to 8 whole numbers, separated by spaces. The last one is on top.' },
  demos: [
    { name: 'Six numbers', text: '14 3 27 8 19 11', opts: { how: 'loop' } },
    { name: 'Six numbers, with recursion', text: '14 3 27 8 19 11', opts: { how: 'recursion' } },
    { name: 'Smallest on top (most moves)', text: '23 17 12 9 4', opts: { how: 'loop' } },
    { name: 'Already in order (fewest moves)', text: '4 9 12 17 23', opts: { how: 'loop' } },
    { name: 'Equal numbers', text: '7 2 7 5 2', opts: { how: 'loop' } },
    { name: 'Random numbers', text: () => Array.from({ length: 7 }, () => Math.floor(Math.random() * 100)).join(' ') },
  ],
  notes: {
    about: 'Puts the items of a stack in order, using only what a stack allows: adding an item on top, and looking at or removing the top one.',
    facts: [
      ['Time', 'O(n²) in the worst case, because every item may have to pass all the others.'],
      ['Extra memory', 'O(n): a second stack, or as many waiting calls.'],
    ],
    watch: [
      'Both versions are insertion sort. One item at a time goes into a part that is already in order, and larger or smaller items have to move out of its way.',
      'The two versions need the same extra space. With recursion, the second stack is the stack of calls that Java keeps anyway.',
      'With a loop, `helper` comes out upside down, so moving everything back at the end puts the largest item on top.',
      'A stack that is already in order takes the fewest moves. The worst case is one with the smallest item on top.',
    ],
  },
};
