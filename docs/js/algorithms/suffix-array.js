import { plain, shown, q } from '../substring.js';
import { suffixesView } from '../views/suffixes.js';
import { textView } from '../views/text.js';

const java = `
public static String lrs(String text) { //@lrs
    int n = text.length(); //@lrs.n
    SuffixArray sa = new SuffixArray(text); //@lrs.sa
    String lrs = ""; //@lrs.empty
    for (int i = 1; i < n; i++) { //@lrs.for
        int length = sa.lcp(i); //@lrs.lcp
        if (length > lrs.length()) { //@lrs.if
            // lrs = sa.select(i).substring(0, length);
            lrs = text.substring(sa.index(i), sa.index(i) + length); //@lrs.set
        }
    }
    return lrs; //@lrs.return
}

// SuffixArray.java

public SuffixArray(String text) { //@sa
    int n = text.length(); //@sa.n
    this.suffixes = new Suffix[n]; //@sa.new
    for (int i = 0; i < n; i++) //@sa.for
        suffixes[i] = new Suffix(text, i); //@sa.suffix
    Arrays.sort(suffixes); //@sa.sort
}

public int index(int i) { //@index
    if (i < 0 || i >= suffixes.length) throw new IllegalArgumentException(); //@index.check
    return suffixes[i].index; //@index.return
}

public int lcp(int i) { //@lcp
    if (i < 1 || i >= suffixes.length) throw new IllegalArgumentException(); //@lcp.check
    return lcpSuffix(suffixes[i], suffixes[i-1]); //@lcp.return
}

// longest common prefix of s and t
private static int lcpSuffix(Suffix s, Suffix t) { //@lcs
    int n = Math.min(s.length(), t.length()); //@lcs.n
    for (int i = 0; i < n; i++) { //@lcs.for
        if (s.charAt(i) != t.charAt(i)) return i; //@lcs.if
    }
    return n; //@lcs.return
}
`;
const pseudo = `
lrs(text): //@lrs
    n ← length of text //@lrs.n
    sa ← SuffixArray(text) //@lrs.sa
    lrs ← empty string //@lrs.empty
    for i from 1 to n - 1: //@lrs.for
        length ← sa.lcp(i) //@lrs.lcp
        if length > length of lrs: //@lrs.if
            lrs ← first length characters of suffix i //@lrs.set
    return lrs //@lrs.return

// SuffixArray

SuffixArray(text): //@sa
    suffixes ← one suffix for every position in text //@sa.suffix
    sort suffixes //@sa.sort

lcp(i): //@lcp
    return lcpSuffix(suffixes[i], suffixes[i-1]) //@lcp.return

lcpSuffix(s, t): //@lcs
    n ← length of the shorter one //@lcs.n
    for i from 0 to n - 1: //@lcs.for
        if s[i] ≠ t[i]: return i //@lcs.if
    return n //@lcs.return
`;
const help = {
  'lrs': 'Returns the longest string that appears at least twice in the text. The two places can overlap.',
  'lrs.n': 'The length of the text.',
  'lrs.sa': 'Sort all the suffixes of the text.',
  'lrs.empty': 'The longest one so far.',
  'lrs.for': 'Go through the sorted suffixes, starting with the second.',
  'lrs.lcp': 'How many characters does this suffix share with the one before it?',
  'lrs.if': 'Is that longer than the best so far?',
  'lrs.set': 'Remember the shared part.',
  'lrs.return': 'The longest shared start is the longest repeated string.',
  'sa': 'Sorts all the suffixes of the text.',
  'sa.n': 'There is one suffix for every position.',
  'sa.new': 'An array with room for all of them.',
  'sa.for': 'Go through all the positions.',
  'sa.suffix': 'A suffix stores only where it starts. All of them share one copy of the text.',
  'sa.sort': 'Java\'s own sort, which is a kind of mergesort. It compares the suffixes character by character. This page shows it as one step.',
  'index': 'Returns where the suffix in place `i` starts in the text.',
  'index.check': '`i` has to be one of the places.',
  'index.return': 'The suffix knows its own position.',
  'lcp': 'Returns how many characters the suffixes in places `i` and `i-1` share at the start.',
  'lcp.check': 'The first suffix has none before it.',
  'lcp.return': 'Compare the two.',
  'lcs': 'Counts how many characters two suffixes share at the start.',
  'lcs.n': 'The shorter one sets the limit.',
  'lcs.for': 'Go through both from the start.',
  'lcs.if': 'Stop at the first difference.',
  'lcs.return': 'The shorter one is the start of the other.',
};

const W = s => '`' + [...s].map(shown).join('') + '`';

function run(text, t) {
  const n = text.length;
  let order = [...text].map((_, i) => i), sorted = false, best = '', bestAt = [], phase = 'Sort the suffixes';
  const lcp = Array(n).fill(null), S = i => text.slice(order[i]);
  t.snapshot = ({ pair = null, mark = 0, set = false, ex = [], end = false } = {}) => ({
    phase, best, order: [...order], lcp: [...lcp],
    text: { cols: n, ptr: {}, rows: [{ id: 't', name: 'text', s: text, at: 0, cls: [...text].map((_, k) => (end || set ? bestAt : pair ? [order[pair], order[pair - 1]] : []).some(s => k >= s && k < s + (end || set ? best.length : mark)) ? 'done' : ex.includes(k) ? 'ex' : '') }] },
    suffixes: { sorted, mark: order.map((_, i) => pair && (i === pair || i === pair - 1) ? mark : end && bestAt.includes(order[i]) ? best.length : 0),
      rows: order.map((index, i) => ({ index, lcp: lcp[i], s: S(i), cls: end ? bestAt.includes(index) ? 'ex' : '' : pair && (i === pair || i === pair - 1) ? set ? 'ex' : 'cmp' : '' })) },
  });
  t.stack.push({ fn: 'lrs', vars: { n } });
  t.call('lrs.sa', { fn: 'SuffixArray', vars: { n } }, () => {
    t.step('sa.suffix', `Make one suffix for each of the ${n} positions. A suffix is everything from that position to the end.`);
    order.sort((a, b) => text.slice(a) < text.slice(b) ? -1 : 1);
    sorted = true;
    t.step('sa.sort', 'Sort them. Suffixes that begin the same way are next to each other now.');
  });
  phase = 'Compare neighbors';
  for (let i = 1; i < n; i++) {
    t.set({ i, length: undefined });
    const length = t.call('lrs.lcp', {
      helper: 'lcp', fn: 'lcp', vars: { i }, enter: `Compare the suffixes in places ${i - 1} and ${i}.`, marks: { pair: i }, always: true,
      after: r => { lcp[i] = r; return [r ? `The suffixes in places ${i - 1} and ${i} share ${r} ${r === 1 ? 'character' : 'characters'}: ${W(S(i).slice(0, r))}.` : `The suffixes in places ${i - 1} and ${i} already differ at the first character.`, { pair: i, mark: r }]; },
    }, () => t.call('lcp.return', { fn: 'lcpSuffix', vars: {} }, () => {
      const [s, u] = [S(i), S(i - 1)], m = Math.min(s.length, u.length);
      for (let k = 0; k < m; k++) {
        const ex = [order[i] + k, order[i - 1] + k];
        t.set({ n: m, i: k });
        t.count('characters compared');
        if (s[k] !== u[k]) { t.step('lcs.if', `Character ${k} is ${q(u[k])} in one and ${q(s[k])} in the other, so they share ${k}.`, { pair: i, mark: k, ex }); return k; }
        t.step('lcs.for', `Character ${k} is ${q(s[k])} in both.`, { pair: i, mark: k + 1 });
      }
      t.step('lcs.return', `The shorter one has ended, so they share all ${m} of its characters.`, { pair: i, mark: m });
      return m;
    }));
    t.set({ length });
    if (length > best.length) {
      best = S(i).slice(0, length);
      bestAt = [order[i], order[i - 1]];
      t.set({ lrs: best });
      t.step('lrs.set', `That is the longest so far. ${W(best)} appears at positions ${Math.min(...bestAt)} and ${Math.max(...bestAt)}.`, { pair: i, mark: length, set: true });
    }
  }
  phase = 'Finished';
  t.set({ i: undefined, length: undefined });
  t.step('lrs.return', best ? `The longest repeated string is ${W(best)}.` : 'No character appears twice, so the longest repeated string is empty.', { end: true });
}

function parse(input) {
  const text = plain(input.replace(/[\r\n]+$/, ''), 'text');
  if (!text) throw Error('Enter a text.');
  if (text.length > 16) throw Error(`The text can have up to 16 characters, so that all its suffixes fit on the screen. This one has ${text.length}.`);
  return text;
}

export default {
  title: 'Suffix array',
  source: 'https://algs4.cs.princeton.edu/63suffix/LongestRepeatedSubstring.java.html',
  section: 'https://algs4.cs.princeton.edu/63suffix/',
  file: ['63suffix/LongestRepeatedSubstring.java', '63suffix/SuffixArray.java'],
  java, pseudo, help, run, parse,
  helpers: { lcp: false },
  views: { Both: [textView(), suffixesView()] },
  legend: [['cmp', 'being compared'], ['ex', 'longest so far'], ['done', 'shared part, in the text']],
  input: { label: 'Text', hint: 'Up to 16 characters. Spaces count too.', rows: 2 },
  demos: [
    { name: 'Textbook', text: 'AACAAGTTTACAAGC' },
    { name: 'banana (the two places overlap)', text: 'banana' },
    { name: 'mississippi', text: 'mississippi' },
    { name: 'Words', text: 'to be or to be' },
    { name: 'One letter, over and over (worst case)', text: 'AAAAAAAAAA' },
    { name: 'Nothing repeats', text: 'ABCDEFG' },
    { name: 'Random text', text: () => Array.from({ length: 14 }, () => 'ACGT'[Math.floor(Math.random() * 4)]).join('') },
  ],
  notes: {
    title: 'Longest repeated substring with a suffix array',
    about: 'Finds the longest string that appears more than once in a text. It sorts all the suffixes of the text, so that the ones that begin the same way end up next to each other.',
    facts: [
      ['Time', 'O(n log n) suffix compares for the sort. Each one is short for ordinary texts, but can take n steps when very long parts repeat.'],
      ['Extra memory', 'O(n). The suffixes only store positions.'],
    ],
    watch: [
      'If a string appears twice, then two suffixes begin with it. After sorting, nothing can come between them that does not begin with it too.',
      'So it is enough to compare each suffix with its neighbor. Comparing every pair of positions would take about n²/2 compares.',
      'The sorted suffixes are useful for more. A binary search in them finds any pattern in the text.',
      'Substring search, such as Knuth–Morris–Pratt, looks for one pattern that is known in advance. Here nobody says what to look for.',
      '3-way string quicksort is a better way to sort the suffixes, because it doesn\'t compare the shared parts again and again.',
    ],
  },
};
