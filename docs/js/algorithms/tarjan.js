import { parseGraph } from '../graphs.js';
import { explorer, row } from '../explore.js';
import { sccDemos, sccInput } from './kosaraju.js';
import { graphView } from '../views/graph.js';
import { adjView } from '../views/adj.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const java = `
public TarjanSCC(Digraph digraph) { //@init
    marked = new boolean[digraph.V()]; //@init.marked
    stack = new Stack<Integer>(); //@init.stack
    id = new int[digraph.V()]; //@init.id
    low = new int[digraph.V()]; //@init.low
    for (int v = 0; v < digraph.V(); v++) { //@init.for
        if (!marked[v]) dfs(digraph, v); //@init.dfs
    }

    // check that id[] gives strong components
    assert check(digraph);
} //@init.end

private void dfs(Digraph digraph, int v) { //@dfs
    marked[v] = true; //@dfs.mark
    low[v] = pre++; //@dfs.low
    int min = low[v]; //@dfs.min
    stack.push(v); //@dfs.push
    for (int w : digraph.adj(v)) { //@dfs.for
        if (!marked[w]) dfs(digraph, w); //@dfs.call
        if (low[w] < min) min = low[w]; //@dfs.if
    }
    if (min < low[v]) { //@dfs.back
        low[v] = min; //@dfs.set
        return; //@dfs.return
    }
    int w; //@pop.w
    do { //@pop.do
        w = stack.pop(); //@pop
        id[w] = count; //@pop.id
        low[w] = digraph.V(); //@pop.low
    } while (w != v); //@pop.while
    count++; //@pop.count
}
`;
const pseudo = `
TarjanSCC(digraph): //@init
    marked, id, low ← new arrays of V //@init.marked
    stack ← empty stack //@init.stack
    for each vertex v: //@init.for
        if v is not marked: dfs(digraph, v) //@init.dfs
    done //@init.end

dfs(digraph, v): //@dfs
    marked[v] ← true //@dfs.mark
    low[v] ← next number //@dfs.low
    min ← low[v] //@dfs.min
    push v onto stack //@dfs.push
    for each vertex w that v points to: //@dfs.for
        if w is not marked: dfs(digraph, w) //@dfs.call
        if low[w] < min: min ← low[w] //@dfs.if
    if min < low[v]: //@dfs.back
        low[v] ← min //@dfs.set
        go back to the caller //@dfs.return
    repeat: //@pop.do
        w ← pop from stack //@pop
        id[w] ← count //@pop.id
        low[w] ← V //@pop.low
    until w is v //@pop.while
    count ← count + 1 //@pop.count
`;
const help = {
  'init': 'Finds the strong components with a single depth-first search.',
  'init.marked': '`marked[v]` says whether `v` has been visited.',
  'init.stack': 'Vertices that have been visited but have no component yet.',
  'init.id': '`id[v]` is the number of the component that `v` is in.',
  'init.low': '`low[v]` is the number of the earliest vertex that `v` is known to reach among those on the stack.',
  'init.for': 'Some vertices may not be reachable from the first one, so try them all.',
  'init.dfs': 'Skip vertices that have already been visited.',
  'init.end': 'Every vertex has a component.',
  'dfs': 'Visits `v` and everything that can be reached from it.',
  'dfs.mark': 'Mark `v`, so that no later call visits it again.',
  'dfs.low': 'Vertices are numbered in the order in which their calls start. At first, `v` only knows about itself.',
  'dfs.min': 'The earliest number seen from `v` so far.',
  'dfs.push': '`v` stays on the stack until its whole component is known.',
  'dfs.for': 'Go through the vertices that `v` points to.',
  'dfs.call': 'Visit `w` first if it is new. Then its low value is ready.',
  'dfs.if': 'If `w` can get back to an earlier vertex, then so can `v`.',
  'dfs.back': '`v` can get back to a vertex that was visited before it, so it isn\'t the first one of its component.',
  'dfs.set': 'Record this, so that the caller sees it too.',
  'dfs.return': '`v` stays on the stack.',
  'pop.w': 'Otherwise `v` is the first vertex of its component, and everything above it on the stack belongs to it.',
  'pop.do': 'Take the whole component off the stack.',
  'pop': 'The newest vertex comes off first.',
  'pop.id': 'It gets the number of this component.',
  'pop.low': '`V` is larger than any low value, so finished vertices never count again.',
  'pop.while': '`v` itself is the last one.',
  'pop.count': 'The next component gets the next number.',
};

function run(graph, t) {
  const { V } = graph, x = explorer(graph), id = Array(V).fill(0), low = Array(V).fill(0), stack = [], known = new Set();
  let pre = 0, count = 0, phase = '';
  t.snapshot = (m = {}) => {
    const s = x.state(m), cols = [...id.keys()];
    return {
      ...s, phase, id: [...id], count,
      cls: s.cls.map((c, v) => m.off === v ? 'ex' : c === 'done' && !known.has(v) ? '' : c),
      under: cols.map(v => known.has(v) ? `#${id[v]}` : x.marked.has(v) ? low[v] : ''),
      strips: [{ name: 'stack', items: stack.map(v => ({ label: v, cls: v === x.cur ? 'ex' : '' })) }],
      table: { cols, rows: [
        row('marked[]', cols.map(v => x.marked.has(v)), m.mc),
        row('low[]', [...low], m.lc, v => !x.marked.has(v)),
        row('id[]', [...id], m.ic, v => !known.has(v)),
      ] },
    };
  };
  t.stack.push({ fn: 'TarjanSCC', vars: {} });
  t.step('init.marked', 'Nothing has been visited, and the stack is empty.');
  const dfs = (v, from) => t.call(null, { fn: `dfs(${v})`, vars: { v } }, () => {
    const back = from === null ? '' : ` Go back to ${from}.`;
    x.cur = v;
    phase = `Visit ${v}`;
    x.marked.add(v);
    let min = low[v] = pre++;
    stack.push(v);
    t.set({ min });
    t.step('dfs.low', `Mark ${v} and give it the next number, ${min}. It goes on the stack.`, { mc: [v], lc: [v] });
    x.scan(v, (w, i) => {
      t.set({ w });
      const fresh = !x.marked.has(w);
      if (fresh) {
        x.tree.add(i);
        t.step('dfs.call', `${w} is not marked, so visit it.`, { e: i, cmp: [w] });
        dfs(w, v);
        x.cur = v;
        phase = `Visit ${v}`;
      }
      const m = { e: i, cmp: [w], lc: [w] }, start = fresh ? `Back from ${w}: ` : `${w} is already marked, and `;
      if (low[w] < min) {
        const old = min;
        min = low[w];
        t.set({ min });
        t.step('dfs.if', `${start}\`low[${w}]\` is ${min}, which is less than ${old}. So ${v} can get back to the vertex numbered ${min}.`, m);
      } else t.step('dfs.if', known.has(w) ? `${start}it is in component ${id[w]}, which is finished. Its low value is ${V}, so it doesn't count.` : `${start}\`low[${w}]\` is ${low[w]}, which is not less than ${min}. Nothing changes.`, m);
    });
    t.set({ w: undefined });
    x.done.add(v);
    if (min < low[v]) {
      const old = low[v];
      low[v] = min;
      t.step('dfs.set', `${v} has number ${old}, but it can get back to ${min}. It isn't the first vertex of its component, so it stays on the stack.${back}`, { lc: [v] });
      return;
    }
    phase = `Component ${count}`;
    t.step('dfs.back', `${v} can't get back to anything earlier than itself, so it is the first vertex of its component. The rest of the component is above it on the stack.`, { lc: [v] });
    let w;
    do {
      w = stack.pop();
      id[w] = count;
      low[w] = V;
      known.add(w);
      t.set({ w });
      t.step('pop.id', `Take ${w} off the stack. It is in component ${count}.`, { off: w, ic: [w], lc: [w] });
    } while (w !== v);
    t.set({ w: undefined });
    const found = id.flatMap((c, u) => known.has(u) && c === count ? [u] : []);
    t.step('pop.count', `${v} itself came off, so component ${count} is complete: ${found.join(', ')}.${back}`, { ic: found });
    count++;
  });
  for (let v = 0; v < V; v++) {
    x.cur = null;
    phase = '';
    t.set({ v });
    if (x.marked.has(v)) { t.step('init.dfs', `${v} is already marked, so skip it.`, { cmp: [v] }); continue; }
    t.step('init.dfs', `${v} is not marked, so search from it.`, { cmp: [v] });
    dfs(v, null);
  }
  x.cur = null;
  phase = 'Finished';
  t.set({ v: undefined });
  t.step('init.end', count === 1 ? 'There is only one strong component. Every vertex can be reached from every other.' : `There are ${count} strong components. Two vertices are in the same one exactly when their ids match.`);
}

const view = graphView(), adj = adjView(), strip = stripView(), table = tableView();
export default {
  title: 'Tarjan\'s algorithm',
  source: 'https://algs4.cs.princeton.edu/42digraph/TarjanSCC.java.html',
  section: 'https://algs4.cs.princeton.edu/42digraph/',
  file: '42digraph/TarjanSCC.java',
  java, pseudo, help, run,
  parse: text => parseGraph(text, { weighted: false }),
  helpers: {},
  sideBySide: true,
  views: { Both: [view, adj, strip, table], Graph: [view, strip], 'Lists and arrays': [adj, strip, table] },
  legend: [['dim', 'not visited'], ['ex', 'current'], ['', 'on the stack, with its low value'], ['cmp', 'being looked at'], ['done', 'finished, with its component #']],
  input: sccInput, demos: sccDemos,
  notes: {
    title: 'Tarjan\'s strong components algorithm',
    about: 'Splits a digraph into strong components. Two vertices are in the same one if each can be reached from the other. It does this with one depth-first search.',
    facts: [
      ['Time', 'O(V + E), with a single depth-first search.'],
      ['Extra memory', 'O(V).'],
    ],
    watch: [
      'It finds the same components as the Kosaraju–Sharir algorithm, but needs only one search and no reversed digraph.',
      'A vertex stays on the stack after its call ends, for as long as an earlier vertex on the stack might be in its component.',
      'Each component comes off the stack in one go, when the search leaves its first vertex.',
      '`low[v]` doesn\'t always say how far back `v` can really get. It only has to be right about whether `v` can get back at all.',
      'Components are numbered so that every edge between two of them leads to a smaller number.',
    ],
  },
};
