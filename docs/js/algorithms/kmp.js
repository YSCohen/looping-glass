import { parseSearch, searchInput, randomSearch, q } from '../substring.js';
import { automatonView } from '../views/automaton.js';
import { textView } from '../views/text.js';
import { tableView } from '../views/table.js';

const java = `
public KMP(String pat) { //@kmp
    this.R = 256; //@kmp.R
    this.m = pat.length(); //@kmp.m

    // build DFA from pattern
    dfa = new int[R][m]; //@dfa.new
    if (m == 0) return; //@dfa.empty
    dfa[pat.charAt(0)][0] = 1; //@dfa.first
    for (int x = 0, j = 1; j < m; j++) { //@dfa.for
        for (int c = 0; c < R; c++) //@dfa.chars
            dfa[c][j] = dfa[c][x];     // Copy mismatch cases. //@dfa.copy
        dfa[pat.charAt(j)][j] = j+1;   // Set match case. //@dfa.match
        x = dfa[pat.charAt(j)][x];     // Update restart state. //@dfa.x
    }
}

public int search(String txt) { //@sea

    // simulate operation of DFA on text
    int n = txt.length(); //@sea.n
    int i, j; //@sea.vars
    for (i = 0, j = 0; i < n && j < m; i++) { //@sea.for
        j = dfa[txt.charAt(i)][j]; //@sea.step
    }
    if (j == m) return i - m;    // found //@sea.found
    return n;                    // not found //@sea.none
}
`;
const pseudo = `
KMP(pat): //@kmp
    m ← length of pat //@kmp.m
    dfa ← new R-by-m array of zeros //@dfa.new
    dfa[pat[0]][0] ← 1, and x ← 0 //@dfa.first
    for j from 1 to m - 1: //@dfa.for
        for each character c: //@dfa.chars
            dfa[c][j] ← dfa[c][x] //@dfa.copy
        dfa[pat[j]][j] ← j + 1 //@dfa.match
        x ← dfa[pat[j]][x] //@dfa.x

search(txt): //@sea
    n ← length of txt //@sea.n
    j ← 0 //@sea.vars
    for i from 0 to n - 1, while j < m: //@sea.for
        j ← dfa[txt[i]][j] //@sea.step
    if j = m: return the position where the match started //@sea.found
    otherwise: return n //@sea.none
`;
const help = {
  'kmp': 'Builds the table for a pattern. It can then be used to search any number of texts.',
  'kmp.R': 'The number of possible characters.',
  'kmp.m': 'The length of the pattern.',
  'dfa.new': '`dfa[c][j]` will say where to go from state `j` after reading `c`. State `j` means that the last `j` characters read match the first `j` of the pattern.',
  'dfa.empty': 'An empty pattern needs no table.',
  'dfa.first': 'In state 0, only the first character of the pattern leads anywhere. All the others stay in state 0.',
  'dfa.for': 'Fill in one column for every position in the pattern. State `x` is where the machine would be after reading the pattern without its first character.',
  'dfa.chars': 'Go through all 256 characters.',
  'dfa.copy': 'On a mismatch, act as if the search had started one place later. That is exactly what state `x` does.',
  'dfa.match': 'On a match, go on to the next state.',
  'dfa.x': 'Move `x` along, by reading the same character from there.',
  'sea': 'Returns the position of the first match, or `n` if there is none.',
  'sea.n': 'The length of the text.',
  'sea.vars': '`i` is the position in the text, and `j` is the state.',
  'sea.for': 'Read one character at a time. `i` never moves back. Stop when the last state is reached.',
  'sea.step': 'One table lookup gives the next state.',
  'sea.found': 'The last state means that all `m` characters match. The match started `m` characters ago.',
  'sea.none': 'The text ended before the last state was reached.',
};

function run({ txt, pat }, t) {
  const m = pat.length, n = txt.length, chars = [...new Set(pat)].sort(), dfa = chars.map(() => Array(m).fill(0)), row = c => chars.indexOf(c);
  const go = (c, j) => row(c) < 0 ? 0 : dfa[row(c)][j];
  let done = 0, state = null, i = 0, at = null, phase = 'Build the table', answer = null;
  t.snapshot = ({ cell = [], cls = 'ex', x = null, j = null, hot = null } = {}) => {
    const on = (r, c) => cell.some(([a, b]) => a === r && b === c) ? cls : '';
    const links = chars.flatMap((c, r) => dfa[r].flatMap((to, from) => to ? [{ a: from, b: to, label: c, cls: hot && hot[0] === c && hot[1] === from ? 'hot' : '' }] : []));
    return {
      phase, answer, dfa: dfa.map(r => [...r]),
      auto: { states: Array.from({ length: m + 1 }, (_, s) => ({ label: String(s), cls: s === state ? 'ex' : s === m ? 'done' : s >= done && state === null ? 'dim' : '' })), links, ptr: { x, j } },
      table: { cols: [...pat].map((c, k) => `${k} ${c === ' ' ? '␣' : c}`), rows: [
        ...chars.map((c, r) => ({ name: `dfa[${q(c)}]`, cells: dfa[r].map((v, k) => k < done ? v : ''), cls: dfa[r].map((_, k) => on(r, k)) })),
        { name: 'others', cells: dfa[0].map((_, k) => k < done ? 0 : ''), cls: dfa[0].map((_, k) => on(-1, k)) },
      ] },
      text: state === null ? null : { cols: Math.max(n, i - state + m), ptr: { i: at }, rows: [
        { id: 't', name: 'txt', s: txt, at: 0, cls: [...txt].map((_, k) => k >= i - state && k < i ? 'done' : k < i ? 'dim' : '') },
        { id: 'p', name: 'pat', s: pat, at: i - state, cls: [...pat].map((_, k) => k < state ? 'done' : '') },
      ] },
    };
  };
  const all = k => [...chars.map((_, r) => [r, k]), [-1, k]];
  t.call(null, { fn: 'KMP', vars: { m } }, () => {
    dfa[row(pat[0])][0] = 1;
    done = 1;
    t.step('dfa.first', `From state 0, ${q(pat[0])} leads to state 1. Every other character stays in state 0.`, { cell: [[row(pat[0]), 0]], hot: [pat[0], 0] });
    for (let x = 0, j = 1; j < m; j++) {
      const c = pat[j], old = x;
      for (const r of dfa) r[j] = r[x];
      done = j + 1;
      t.set({ x, j });
      t.step('dfa.copy', `Column ${j}: for the mismatches, copy column \`x\` = ${x}. After a mismatch, the search does what it would do in state ${x}.`, { cell: all(j), cls: 'cmp', x, j });
      dfa[row(c)][j] = j + 1;
      t.step('dfa.match', `The pattern has ${q(c)} at position ${j}, so from state ${j}, ${q(c)} leads to state ${j + 1}.`, { cell: [[row(c), j]], x, j, hot: [c, j] });
      x = go(c, x);
      t.set({ x });
      t.step('dfa.x', `Read ${q(c)} from state ${old} too. That moves \`x\` ${x === old ? `nowhere: it stays ${x}` : `to state ${x}`}.`, { x, j, hot: [c, old] });
    }
  });
  t.call(null, { fn: 'search', vars: { i: 0, j: 0 } }, () => {
    phase = 'Search';
    state = 0;
    at = 0;
    t.step('sea.for', 'Start in state 0, at the beginning of the text.');
    while (i < n && state < m) {
      const c = txt[i], from = state, to = go(c, from);
      t.set({ i });
      state = to;
      at = i++;
      t.count('characters read');
      t.set({ j: to });
      const why = to === from + 1 ? `It matches position ${from} of the pattern.`
        : to ? `It is not what the pattern has at position ${from}, but the last ${to === 1 ? 'character read still matches' : `${to} characters read still match`} the start of the pattern.`
          : from ? `It is not what the pattern has at position ${from}, and nothing read so far can be the start of a match.` : 'A match can\'t start here.';
      t.step('sea.step', `Read ${q(c)} in state ${from}: go to state ${to}. ${why}`, { cell: [[row(c), from]], hot: [c, from] });
    }
    t.set({ i });
    at = null;
    answer = state === m ? i - m : n;
    phase = state === m ? 'Found' : 'Not found';
    t.step(state === m ? 'sea.found' : 'sea.none', state === m ? `State ${m} means that the whole pattern matches. The match starts at position \`${i} − ${m} = ${answer}\`.` : `The text has ended in state ${state}, so the pattern is not in it. Return \`n\`, which is ${n}.`);
  });
}

export default {
  title: 'Knuth–Morris–Pratt algorithm',
  source: 'https://algs4.cs.princeton.edu/53substring/KMP.java.html',
  section: 'https://algs4.cs.princeton.edu/53substring/',
  file: '53substring/KMP.java',
  java, pseudo, help, run, parse: parseSearch,
  helpers: {},
  views: { Both: [automatonView(), textView(), tableView()], Automaton: [automatonView(), textView()], Table: [textView(), tableView()] },
  legend: [['', 'state, or character not read'], ['ex', 'current state, or new entry'], ['cmp', 'copied'], ['done', 'last state, or matched']],
  input: searchInput,
  demos: [
    { name: 'Textbook', text: 'BCBAABACAABABACAA\nABABAC' },
    { name: 'A repeated letter', text: 'AAABAAABAAAABAA\nAAAAB' },
    { name: 'Words', text: 'she sells sea shells\nshell' },
    { name: 'A near miss inside the match', text: 'ABABABABCA\nABABC' },
    { name: 'No match', text: 'ABCABDABCABD\nABCABC' },
    { name: 'Random text', text: randomSearch },
  ],
  notes: {
    title: 'Knuth–Morris–Pratt (KMP) substring search',
    about: 'Finds the first place where a pattern appears in a text. It first turns the pattern into a small machine, whose state says how much of the pattern matches so far. Then it reads the text once, without ever going back.',
    facts: [
      ['Search', 'At most n character reads, for a text of length n.'],
      ['Building the table', 'O(Rm), for a pattern of length m and R possible characters.'],
      ['Extra memory', 'O(Rm), for the table.'],
    ],
    watch: [
      'After a mismatch, the characters just read are already known, because they matched the pattern. So everything there is to learn from them can be worked out in advance.',
      '`x` follows `j` through the pattern, one character late. It is always behind, so its column is already filled in when it is needed.',
      'The links that lead to state 0 are left out of the picture. Every character without a link of its own goes there.',
      'It never looks back at the text, so it can also search data that arrives as a stream. The Boyer–Moore algorithm can\'t.',
      'Boyer–Moore usually skips most of the text and is much faster in practice, but its worst case is worse.',
    ],
  },
};
