import { parseSearch, searchInput, randomSearch, q } from '../substring.js';
import { textView } from '../views/text.js';
import { tableView } from '../views/table.js';

const java = `
public BoyerMoore(String pat) { //@bm0
    this(pat.toCharArray(), 256); //@bm0.this
}

public BoyerMoore(char[] pattern, int R) { //@bm
    this.R = R; //@bm.R
    this.pattern = new char[pattern.length]; //@bm.new
    for (int j = 0; j < pattern.length; j++) //@bm.copyFor
        this.pattern[j] = pattern[j]; //@bm.copy

    // position of rightmost occurrence of c in the pattern
    right = new int[R]; //@bm.right
    for (int c = 0; c < R; c++) //@bm.chars
        right[c] = -1; //@bm.none
    for (int j = 0; j < pattern.length; j++) //@bm.for
        right[pattern[j]] = j; //@bm.set
}

public int search(String txt) { //@sea
    int m = pattern.length; //@sea.m
    int n = txt.length(); //@sea.n
    int skip; //@sea.skip
    for (int i = 0; i <= n - m; i += skip) { //@sea.for
        skip = 0; //@sea.zero
        for (int j = m-1; j >= 0; j--) { //@sea.back
            if (pattern[j] != txt.charAt(i+j)) { //@sea.if
                skip = Math.max(1, j - right[txt.charAt(i+j)]); //@sea.move
                break; //@sea.break
            }
        }
        if (skip == 0) return i;    // found //@sea.found
    }
    return n;                       // not found //@sea.none
}
`;
const pseudo = `
BoyerMoore(pattern): //@bm
    right ← new array of R, all -1 //@bm.none
    for each position j in pattern: //@bm.for
        right[pattern[j]] ← j //@bm.set

search(txt): //@sea
    m, n ← length of pattern, length of txt //@sea.m
    i ← 0
    while i ≤ n - m: //@sea.for
        skip ← 0 //@sea.zero
        for j from m - 1 down to 0: //@sea.back
            if pattern[j] ≠ txt[i+j]: //@sea.if
                skip ← j - right[txt[i+j]], but at least 1 //@sea.move
                leave the inner loop //@sea.break
        if skip = 0: return i //@sea.found
        i ← i + skip
    return n //@sea.none
`;
const help = {
  'bm0': 'Takes the pattern as a string.',
  'bm0.this': 'Calls the other constructor, for an alphabet of 256 characters.',
  'bm': 'Builds the table for a pattern. It can then be used to search any number of texts.',
  'bm.R': 'The number of possible characters.',
  'bm.new': 'A copy of the pattern.',
  'bm.copyFor': 'Go through the pattern.',
  'bm.copy': 'Copy each character.',
  'bm.right': '`right[c]` will be the last position of `c` in the pattern.',
  'bm.chars': 'Go through all 256 characters.',
  'bm.none': '−1 means that `c` is not in the pattern.',
  'bm.for': 'Go through the pattern from left to right.',
  'bm.set': 'A later position replaces an earlier one, so the last one stays.',
  'sea': 'Returns the position of the first match, or `n` if there is none.',
  'sea.m': 'The length of the pattern.',
  'sea.n': 'The length of the text.',
  'sea.skip': 'How far to move the pattern.',
  'sea.for': 'The pattern is lined up with position `i` of the text.',
  'sea.zero': 'It stays 0 if all the characters match.',
  'sea.back': 'Compare from right to left.',
  'sea.if': 'Compare one character of the pattern with the one above it.',
  'sea.move': 'Move the pattern so that the last place where it has this text character lines up with it. If that would move the pattern back or nowhere, move it by 1.',
  'sea.break': 'This position is settled, so go on to the next one.',
  'sea.found': 'No mismatch was found.',
  'sea.none': 'The pattern has moved past the end of the text.',
};

function run({ txt, pat }, t) {
  const m = pat.length, n = txt.length, chars = [...new Set(pat)].sort(), right = new Map(chars.map(c => [c, -1])), at = c => right.get(c) ?? -1;
  const rows = [];
  let phase = 'Build the table', searching = false, answer = null;
  t.snapshot = ({ c = null, ptr = {}, cols = {} } = {}) => ({
    phase, answer, right: [...right],
    text: { cols: Math.max(n, m), ptr, rows: searching ? [{ id: 't', name: 'txt', s: txt, at: 0, cls: [...txt].map((_, k) => cols[k] ?? '') }, ...rows.map(r => ({ ...r, cls: [...r.cls] }))] : [{ id: 'p', name: 'pattern', s: pat, at: 0, cls: [...pat].map((_, k) => cols[k] ?? '') }] },
    table: { cols: [...chars.map(x => x === ' ' ? '␣' : x), 'all others'], rows: [{ name: 'right[]', cells: [...chars.map(at), -1], cls: [...chars.map(x => x === c ? 'ex' : ''), c !== null && !right.has(c) ? 'ex' : ''] }] },
  });
  t.call(null, { fn: 'BoyerMoore', vars: { pattern: pat } }, () => {
    t.step('bm.none', 'At first, every character counts as not being in the pattern.');
    [...pat].forEach((c, j) => {
      const old = at(c);
      right.set(c, j);
      t.set({ j });
      t.step('bm.set', `Position ${j} has ${q(c)}, so \`right[${q(c)}]\` is ${j}${old < 0 ? '' : ` now, instead of ${old}`}.`, { c, ptr: { j }, cols: { [j]: 'ex' } });
    });
  });
  searching = true;
  t.call(null, { fn: 'search', vars: { m, n } }, () => {
    let i = 0, skip = 0;
    for (; i <= n - m; i += skip) {
      skip = 0;
      const row = { id: 'at' + i, name: rows.length ? '' : 'pattern', s: pat, at: i, cls: Array(m).fill('') };
      rows.push(row);
      phase = `Position ${i}`;
      t.set({ i, j: undefined, skip });
      t.count('positions tried');
      t.step('sea.for', `Line the pattern up with position ${i} of the text, and compare from right to left.`, { ptr: { i } });
      for (let j = m - 1; j >= 0; j--) {
        const c = txt[i + j], ptr = { i, 'i+j': i + j }, cols = { [i + j]: 'ex' };
        t.set({ j });
        t.count('characters compared');
        if (pat[j] === c) { row.cls[j] = 'done'; t.step('sea.if', `Both have ${q(c)}, so go on to the left.`, { ptr, cols }); continue; }
        row.cls[j] = 'L';
        const r = at(c);
        skip = Math.max(1, j - r);
        t.step('sea.if', `The text has ${q(c)}, but the pattern has ${q(pat[j])}.`, { ptr, cols });
        t.set({ skip });
        t.step('sea.move', r < 0 ? `${q(c)} is not in the pattern at all, so move the whole pattern past it. That is \`${j} − (−1) = ${skip}\` places.`
          : r < j ? `The last ${q(c)} in the pattern is at position ${r}. Move by \`${j} − ${r} = ${skip}\`, so that it lines up with the one in the text.`
            : `The last ${q(c)} in the pattern is at position ${r}, which is to the right of ${j}. Lining it up would move the pattern back, so move it by 1 instead.`, { c, ptr, cols });
        break;
      }
      if (!skip) {
        answer = i;
        phase = 'Found';
        t.set({ j: undefined });
        t.step('sea.found', `All ${m} characters match, so the pattern is at position ${i}.`, { ptr: { i } });
        return;
      }
    }
    answer = n;
    phase = 'Not found';
    t.set({ i, j: undefined });
    t.step('sea.none', `The pattern no longer fits in the rest of the text, so it is not there. Return \`n\`, which is ${n}.`);
  });
}

export default {
  title: 'Boyer–Moore algorithm',
  source: 'https://algs4.cs.princeton.edu/53substring/BoyerMoore.java.html',
  section: 'https://algs4.cs.princeton.edu/53substring/',
  file: '53substring/BoyerMoore.java',
  java, pseudo, help, run, parse: parseSearch,
  helpers: {},
  views: { Both: [textView({ tall: true }), tableView()] },
  legend: [['', 'not compared'], ['ex', 'current'], ['done', 'match'], ['L', 'mismatch']],
  input: searchInput,
  demos: [
    { name: 'Textbook', text: 'FINDINAHAYSTACKNEEDLEINA\nNEEDLE' },
    { name: 'Characters that are not in the pattern', text: 'now is the time for all good people\npeople' },
    { name: 'The last one is too far right', text: 'ACBBCABCABCB\nABCB' },
    { name: 'Nearly every character compared (worst case)', text: 'AAAAAAAAAAAA\nBAAA' },
    { name: 'No match', text: 'she sells sea shells\nshore' },
    { name: 'Random text', text: randomSearch },
  ],
  notes: {
    title: 'Boyer–Moore substring search',
    about: 'Finds the first place where a pattern appears in a text. It compares the pattern from right to left, and uses the text character at a mismatch to decide how far the pattern can move.',
    facts: [
      ['Search', 'About n/m character compares in typical cases, for a text of length n and a pattern of length m. O(nm) in the worst case.'],
      ['Extra memory', 'O(R), for the table, with R possible characters.'],
    ],
    watch: [
      'A long pattern makes it faster, because it can move further at a time. Most characters of the text are never looked at.',
      'It has to compare from right to left. Then a mismatch near the end of the pattern rules out many positions at once.',
      'This version uses only the rule about the mismatched character. The full algorithm has a second rule, which avoids the slow worst case.',
      'Knuth–Morris–Pratt never compares more than n characters, but it also looks at every one of them up to the match.',
      'It has to look at the text out of order, so the text needs to be in memory.',
    ],
  },
};
