import { q } from '../substring.js';
import { automatonView } from '../views/automaton.js';
import { textView } from '../views/text.js';
import { stripView } from '../views/strip.js';

const java = `
public NFA(String regexp) { //@nfa
    this.regexp = regexp; //@nfa.re
    m = regexp.length(); //@nfa.m
    Stack<Integer> ops = new Stack<Integer>(); //@nfa.ops
    graph = new Digraph(m+1); //@nfa.graph
    for (int i = 0; i < m; i++) { //@nfa.for
        int lp = i; //@nfa.lp
        if (regexp.charAt(i) == '(' || regexp.charAt(i) == '|') //@nfa.open
            ops.push(i); //@nfa.push
        else if (regexp.charAt(i) == ')') { //@nfa.close
            int or = ops.pop(); //@nfa.pop

            // 2-way or operator
            if (regexp.charAt(or) == '|') { //@or.if
                lp = ops.pop(); //@or.lp
                graph.addEdge(lp, or+1); //@or.in
                graph.addEdge(or, i); //@or.out
            }
            else if (regexp.charAt(or) == '(') //@or.no
                lp = or; //@or.simple
            else assert false; //@or.never
        }

        // closure operator (uses 1-character lookahead)
        if (i < m-1 && regexp.charAt(i+1) == '*') { //@star.if
            graph.addEdge(lp, i+1); //@star.skip
            graph.addEdge(i+1, lp); //@star.back
        }
        if (regexp.charAt(i) == '(' || regexp.charAt(i) == '*' || regexp.charAt(i) == ')') //@next.if
            graph.addEdge(i, i+1); //@next
    }
    if (ops.size() != 0) //@nfa.left
        throw new IllegalArgumentException("Invalid regular expression"); //@nfa.throw
}

public boolean recognizes(String txt) { //@rec
    DirectedDFS dfs = new DirectedDFS(graph, 0); //@rec.dfs
    Bag<Integer> pc = new Bag<Integer>(); //@rec.pc
    for (int v = 0; v < graph.V(); v++) //@rec.for0
        if (dfs.marked(v)) pc.add(v); //@rec.add0

    // Compute possible NFA states for txt[i+1]
    for (int i = 0; i < txt.length(); i++) { //@rec.for
        if (txt.charAt(i) == '*' || txt.charAt(i) == '|' || txt.charAt(i) == '(' || txt.charAt(i) == ')') //@rec.meta
            throw new IllegalArgumentException("text contains the metacharacter '" + txt.charAt(i) + "'"); //@rec.throw

        // match individual character (including '.')
        Bag<Integer> match = new Bag<Integer>(); //@rec.match
        for (int v : pc) { //@rec.each
            if (v == m) continue; //@rec.last
            if ((regexp.charAt(v) == txt.charAt(i)) || regexp.charAt(v) == '.') //@rec.same
                match.add(v+1); //@rec.next
        }
        if (match.isEmpty()) return false; //@rec.none

        // follow epsilon-transitions
        dfs = new DirectedDFS(graph, match); //@rec.dfs2
        pc = new Bag<Integer>(); //@rec.pc2
        for (int v = 0; v < graph.V(); v++) //@rec.for2
            if (dfs.marked(v)) pc.add(v); //@rec.add2

    }

    // check for accept state
    for (int v : pc) //@rec.end
        if (v == m) return true; //@rec.true
    return false; //@rec.false
}
`;
const pseudo = `
NFA(regexp): //@nfa
    m ← length of regexp //@nfa.m
    ops ← empty stack //@nfa.ops
    graph ← new digraph with m + 1 vertices //@nfa.graph
    for i from 0 to m - 1: //@nfa.for
        lp ← i //@nfa.lp
        if regexp[i] is ( or |: //@nfa.open
            push i onto ops //@nfa.push
        otherwise, if regexp[i] is ): //@nfa.close
            or ← pop from ops //@nfa.pop
            if regexp[or] is |: //@or.if
                lp ← pop from ops //@or.lp
                add edge lp → or + 1 //@or.in
                add edge or → i //@or.out
            otherwise: lp ← or //@or.simple
        if regexp[i+1] is *: //@star.if
            add edge lp → i + 1 //@star.skip
            add edge i + 1 → lp //@star.back
        if regexp[i] is (, * or ): //@next.if
            add edge i → i + 1 //@next

recognizes(txt): //@rec
    pc ← all states that can be reached from state 0 //@rec.add0
    for each character in txt: //@rec.for
        match ← empty set //@rec.match
        for each state v in pc: //@rec.each
            if regexp[v] is that character, or a dot: //@rec.same
                add v + 1 to match //@rec.next
        if match is empty: return false //@rec.none
        pc ← all states that can be reached from match //@rec.add2
    if m is in pc: return true //@rec.true
    return false //@rec.false
`;
const help = {
  'nfa': 'Builds the machine for a regular expression. It can then be used to test any number of texts.',
  'nfa.re': 'The states are the characters of the regular expression, and one more at the end.',
  'nfa.m': 'Its length.',
  'nfa.ops': 'The open parentheses and ORs that still wait for their closing parenthesis.',
  'nfa.graph': 'The ε-transitions: links that the machine can follow without reading a character.',
  'nfa.for': 'Go through the regular expression from left to right.',
  'nfa.lp': 'Where the part that a star would repeat begins. For an ordinary character, that is the character itself.',
  'nfa.open': 'An opening parenthesis or an OR.',
  'nfa.push': 'Remember its position until the closing parenthesis comes.',
  'nfa.close': 'A closing parenthesis.',
  'nfa.pop': 'The newest one on the stack belongs to it.',
  'or.if': 'There is an OR inside these parentheses.',
  'or.lp': 'Then the opening parenthesis is the next one on the stack.',
  'or.in': 'The machine can skip the first choice, and start with the second one.',
  'or.out': 'After the first choice, it can skip the second one.',
  'or.no': 'There is no OR inside.',
  'or.simple': 'A star would repeat everything from the opening parenthesis on.',
  'or.never': 'Nothing else is ever put on the stack.',
  'star.if': 'Look one character ahead for a star.',
  'star.skip': 'The part before the star can be skipped.',
  'star.back': 'It can also be repeated.',
  'next.if': 'Parentheses and stars don\'t have to match anything in the text.',
  'next': 'So the machine can go on to the next state for free.',
  'nfa.left': 'A parenthesis was never closed.',
  'nfa.throw': 'Then this is not a regular expression.',
  'rec': 'Tells whether the whole text matches the regular expression.',
  'rec.dfs': 'Find all the states that can be reached without reading anything.',
  'rec.pc': 'The set of states that the machine could be in.',
  'rec.for0': 'Go through all the states,',
  'rec.add0': 'and collect the ones that were reached.',
  'rec.for': 'Read one character at a time.',
  'rec.meta': 'These characters have a special meaning, so they can\'t be in the text.',
  'rec.throw': 'Throw an exception if there is one.',
  'rec.match': 'The states that can be reached by reading this character.',
  'rec.each': 'Try every state that the machine could be in.',
  'rec.last': 'The last state has nothing left to match.',
  'rec.same': 'The state matches if it has the same character, or a dot.',
  'rec.next': 'Then the machine goes on to the next state.',
  'rec.none': 'No state is left, so the text can\'t match.',
  'rec.dfs2': 'Then follow the ε-transitions from all of those states.',
  'rec.pc2': 'Start a new set of states.',
  'rec.for2': 'Go through all the states,',
  'rec.add2': 'and collect the ones that were reached.',
  'rec.end': 'The text has been read.',
  'rec.true': 'The last state can be reached, so the whole regular expression has been matched.',
  'rec.false': 'Something in the regular expression has not been matched yet.',
};

function run({ re, txt }, t) {
  const m = re.length, edges = [], ops = [], letter = c => /[^()|*]/.test(c);
  let pc = null, i = null, phase = 'Build the machine', match = null, answer = null, read = 0;
  t.snapshot = ({ fresh = [], at = null, from = [] } = {}) => ({
    phase, answer,
    auto: {
      states: Array.from({ length: m + 1 }, (_, v) => ({ label: re[v] ?? '', sub: v, cls: match?.includes(v) ? 'ex' : pc?.includes(v) ? 'done' : v === at ? 'cmp' : '' })),
      links: [
        ...[...re].flatMap((c, v) => letter(c) ? [{ a: v, b: v + 1, cls: 'tree' + (from.includes(v) ? ' hot' : '') }] : []),
        ...edges.map(([a, b], k) => ({ a, b, cls: 'red' + (fresh.includes(k) ? ' hot' : ''), arc: b === a + 1 && letter(re[a]) })),
      ],
    },
    text: pc && txt ? { cols: txt.length, ptr: { i }, rows: [{ id: 't', name: 'txt', s: txt, at: 0, cls: [...txt].map((_, k) => k < read ? 'done' : k === i ? 'ex' : '') }] } : null,
    strips: pc ? [{ name: 'pc', items: pc.map(v => ({ label: v, cls: 'done' })) }, { name: 'match', items: (match ?? []).map(v => ({ label: v, cls: 'ex' })) }] : [{ name: 'ops', items: ops.map(v => ({ label: `${v} ${re[v]}` })) }],
  });
  const add = (a, b) => edges.push([a, b]) - 1;
  const closure = from => { const seen = new Set(from), todo = [...from]; for (const v of todo) for (const [a, b] of edges) if (a === v && !seen.has(b)) { seen.add(b); todo.push(b); } return [...seen].sort((a, b) => a - b); };
  const states = l => l.length === 1 ? `state ${l[0]}` : `states ${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;

  t.call(null, { fn: 'NFA', vars: { m } }, () => {
    t.step('nfa.graph', `There is one state for each of the ${m} characters, and one more at the end. The black links read a character. Now add the red ones, which don't.`);
    for (let i = 0; i < m; i++) {
      let lp = i;
      const c = re[i], star = re[i + 1] === '*', free = '(*)'.includes(c);
      t.set({ i, lp, or: undefined });
      if (c === '(' || c === '|') { ops.push(i); t.step('nfa.push', `${c === '(' ? 'A parenthesis opens' : 'There is an OR'} at ${i}. Put it on the stack.`, { at: i }); } else if (c === ')') {
        const or = ops.pop();
        t.set({ or });
        if (re[or] === '|') {
          lp = ops.pop();
          t.set({ lp });
          t.step('or.lp', `The parenthesis closes. The stack has the OR at ${or}, and then the opening parenthesis at ${lp}.`, { at: i });
          t.step('or.in', `From ${lp}, the machine can go straight to the second choice, which starts at ${or + 1}.`, { at: i, fresh: [add(lp, or + 1)] });
          t.step('or.out', `At the end of the first choice, it can go straight to the closing parenthesis at ${i}.`, { at: i, fresh: [add(or, i)] });
        } else {
          lp = or;
          t.set({ lp });
          t.step('or.simple', `The parenthesis closes. It belongs to the one at ${or}.`, { at: i });
        }
      } else if (!star && !free) t.step('nfa.lp', `${q(c)} has to be read from the text, so it adds no red links.`, { at: i });
      if (star) {
        const fresh = [add(lp, i + 1), add(i + 1, lp)], what = lp === i ? q(c) : `everything from ${lp} to ${i}`;
        t.step('star.back', `A star comes next. So ${what} can be skipped, with a link from ${lp} to ${i + 1}, or repeated, with a link back.`, { at: i, fresh });
      }
      if (free) t.step('next', `${c === '*' ? 'A star' : 'A parenthesis'} matches nothing in the text, so the machine can go on from ${i} to ${i + 1}.`, { at: i, fresh: [add(i, i + 1)] });
    }
  });
  t.call(null, { fn: 'recognizes', vars: { m } }, () => {
    phase = 'Start';
    pc = closure([0]);
    t.step('rec.add0', `Before reading anything, the machine can be in ${states(pc)}.`);
    for (i = 0; i < txt.length; i++) {
      phase = `Character ${i}`;
      t.set({ i });
      t.count('characters read');
      const from = pc.filter(v => v < m && (re[v] === txt[i] || re[v] === '.'));
      match = from.map(v => v + 1);
      read = i;
      if (!from.length) {
        answer = false;
        t.step('rec.none', `Read ${q(txt[i])}. None of the states the machine could be in matches it, so the text doesn't match.`);
        phase = 'No match';
        t.step('rec.none', `Return false. The machine got stuck at character ${i}.`);
        return;
      }
      t.step('rec.next', `Read ${q(txt[i])}. It matches ${states(from)}, so the machine goes on to ${states(match)}.`, { from });
      pc = closure(match);
      const more = pc.length - match.length;
      read = i + 1;
      t.step('rec.add2', more ? `Follow the red links from there. The machine can now be in ${states(pc)}.` : `No red links lead anywhere new, so the machine is in ${states(pc)}.`);
      match = null;
    }
    i = null;
    t.set({ i: undefined });
    answer = pc.includes(m);
    phase = answer ? 'Match' : 'No match';
    t.step(answer ? 'rec.true' : 'rec.false', answer ? `The text has ended, and the machine can be in the last state, ${m}. So the text matches.` : `The text has ended, but the machine can't be in the last state, ${m}. So the text doesn't match.`);
  });
}

function parse(input) {
  const lines = input.replace(/\r/g, '').split('\n').map(l => l.trim());
  while (lines.length > 2 && !lines.at(-1)) lines.pop();
  const [re, txt = ''] = lines;
  if (!re) throw Error('Enter a regular expression, and a text to test on the second line.');
  if (lines.length > 2) throw Error('Enter two lines: first the regular expression, then the text to test.');
  const odd = [...re].find(c => !/[A-Za-z0-9.()|*]/.test(c));
  if (odd) throw Error(`"${odd}" can't be used here. This class understands only letters, digits, a dot, parentheses, | and *.`);
  if (/[^A-Za-z0-9]/.test(txt)) throw Error('The text can have only letters and digits.');
  if (re.length > 16) throw Error(`The regular expression can have up to 16 characters. This one has ${re.length}.`);
  if (txt.length > 20) throw Error(`The text can have up to 20 characters. This one has ${txt.length}.`);
  const full = `(${re})`, ors = [];
  for (let i = 0; i < full.length; i++) {
    const c = full[i];
    if (c === '(') ors.push(0);
    if (c === '|' && ors.length && ++ors[ors.length - 1] > 1) throw Error('This class allows only one | in each pair of parentheses. Write A|(B|C) instead of A|B|C.');
    if (c === '*' && '(|*'.includes(full[i - 1])) throw Error('A * has to come right after a character or a closing parenthesis.');
    if (c === ')' && (!ors.length || ors.length === 1 && i < full.length - 1)) throw Error('There is a closing parenthesis without an opening one.');
    if (c === ')') ors.pop();
  }
  if (ors.length) throw Error('A parenthesis is never closed.');
  return { re: full, txt };
}

const random = () => {
  const r = xs => xs[Math.floor(Math.random() * xs.length)], some = n => Array.from({ length: n }, () => r('AB')).join('');
  return `${r(['(A*B|AC)D', '(A|B)*AB', 'A*(B|AB)*', '(AB|B)*A', '.*AB.', '(A*B*)*B'])}\n${some(3 + Math.floor(Math.random() * 5))}`;
};

export default {
  title: 'Regular expression matching',
  source: 'https://algs4.cs.princeton.edu/54regexp/NFA.java.html',
  section: 'https://algs4.cs.princeton.edu/54regexp/',
  file: '54regexp/NFA.java',
  java, pseudo, help, run, parse,
  helpers: {},
  views: { Both: [automatonView(), textView(), stripView()] },
  legend: [['done', 'the machine can be here'], ['ex', 'just reached by reading'], ['cmp', 'being looked at'], ['red', 'ε-transition: reads nothing']],
  input: { label: 'The regular expression, then the text on a second line', hint: 'The regular expression can have letters, digits, a dot for any character, parentheses, | and *, and up to 16 characters. The page puts parentheses around it, as the algs4 test program does. The text can have up to 20 letters and digits, or none.', rows: 2 },
  demos: [
    { name: 'Textbook', text: '(A*B|AC)D\nAABD' },
    { name: 'Stuck in the middle', text: '(A*B|AC)D\nAAAC' },
    { name: 'The text ends too early', text: '(A*B|AC)D\nAAB' },
    { name: 'Many ways to match', text: '(A|B)*AB\nABBAAB' },
    { name: 'Dots', text: '.*N.T.*\nSENATE' },
    { name: 'Three choices', text: 'A|(B|C)\nC' },
    { name: 'A star that matches nothing', text: 'AB*C\nAC' },
    { name: 'Random text', text: random },
  ],
  notes: {
    title: 'Regular expression matching with a nondeterministic finite automaton (NFA)',
    about: 'Tells whether a text matches a regular expression, which is a pattern with choices and repeated parts. It turns the expression into a machine that can be in several states at once, and lets it read the text.',
    facts: [
      ['Time', 'O(nm) in the worst case, for a text of length n and a regular expression of length m. Building the machine takes O(m).'],
      ['Extra memory', 'O(m).'],
    ],
    watch: [
      'The machine doesn\'t guess which way to go. It keeps track of every state that it could be in, and takes all the ways at once.',
      'Finding the states that can be reached through red links is a depth-first search in a digraph.',
      'The whole text has to match. To look for a match inside a longer text, put `.*` at both ends.',
      'Knuth–Morris–Pratt also reads the text with a machine, but that one is always in exactly one state. That works because its pattern has no choices.',
      'Many programming languages try one way at a time and go back when it fails. For some expressions, that takes exponential time. This method never does.',
    ],
  },
};
