import { parseSearch, searchInput, randomSearch, q as quote } from '../substring.js';
import { textView } from '../views/text.js';
import { stripView } from '../views/strip.js';

const java = `
public RabinKarp(String pat) { //@rk
    this.pat = pat;      // save pattern (needed only for Las Vegas) //@rk.pat
    R = 256; //@rk.R
    m = pat.length(); //@rk.m
    q = longRandomPrime(); //@rk.q

    // precompute R^(m-1) % q for use in removing leading digit
    RM = 1; //@rk.RM
    for (int i = 1; i <= m-1; i++) //@rk.for
        RM = (R * RM) % q; //@rk.mod
    patHash = hash(pat, m); //@rk.hash
}

// Compute hash for key[0..m-1].
private long hash(String key, int m) { //@hash
    long h = 0; //@hash.zero
    for (int j = 0; j < m; j++) //@hash.for
        h = (R * h + key.charAt(j)) % q; //@hash.step
    return h; //@hash.return
}

// Las Vegas version: does pat[] match txt[i..i-m+1] ?
private boolean check(String txt, int i) { //@chk
    for (int j = 0; j < m; j++) //@chk.for
        if (pat.charAt(j) != txt.charAt(i + j)) //@chk.if
            return false; //@chk.false
    return true; //@chk.true
}

public int search(String txt) { //@sea
    int n = txt.length(); //@sea.n
    if (n < m) return n; //@sea.short
    long txtHash = hash(txt, m); //@sea.hash

    // check for match at offset 0
    if ((patHash == txtHash) && check(txt, 0)) //@sea.first
        return 0; //@sea.zero

    // check for hash match; if hash match, check for exact match
    for (int i = m; i < n; i++) { //@sea.for
        // Remove leading digit, add trailing digit, check for match.
        txtHash = (txtHash + q - RM*txt.charAt(i-m) % q) % q; //@roll.out
        txtHash = (txtHash*R + txt.charAt(i)) % q; //@roll.in

        // match
        int offset = i - m + 1; //@sea.offset
        if ((patHash == txtHash) && check(txt, offset)) //@sea.if
            return offset; //@sea.found
    }

    // no match
    return n; //@sea.none
}
`;
const pseudo = `
RabinKarp(pat): //@rk
    m ← length of pat //@rk.m
    q ← a large prime //@rk.q
    RM ← R^(m-1) mod q //@rk.mod
    patHash ← hash(pat, m) //@rk.hash

hash(key, m): //@hash
    h ← 0 //@hash.zero
    for j from 0 to m - 1: //@hash.for
        h ← (R * h + key[j]) mod q //@hash.step
    return h //@hash.return

check(txt, i): //@chk
    for j from 0 to m - 1: //@chk.for
        if pat[j] ≠ txt[i+j]: //@chk.if
            return false //@chk.false
    return true //@chk.true

search(txt): //@sea
    if the text is shorter than the pattern: return n //@sea.short
    txtHash ← hash(txt, m) //@sea.hash
    if patHash = txtHash and check(txt, 0): //@sea.first
        return 0 //@sea.zero
    for i from m to n - 1: //@sea.for
        // remove the first character, and add the next one
        txtHash ← (txtHash + q - RM * txt[i-m] mod q) mod q //@roll.out
        txtHash ← (txtHash * R + txt[i]) mod q //@roll.in
        offset ← i - m + 1 //@sea.offset
        if patHash = txtHash and check(txt, offset): //@sea.if
            return offset //@sea.found
    return n //@sea.none
`;
const help = {
  'rk': 'Works out the hash of the pattern. It can then be used to search any number of texts.',
  'rk.pat': 'The pattern is needed again only to make sure that a match is real.',
  'rk.R': 'A string is treated as a number in base 256, with one digit for every character.',
  'rk.m': 'The length of the pattern.',
  'rk.q': 'Hashes are remainders after dividing by `q`. The real code picks a random prime of 31 bits. This page uses a fixed one, which you can change at the top.',
  'rk.RM': '`RM` is what the first digit of an `m`-digit number is worth.',
  'rk.for': 'Multiply by `R`, `m-1` times.',
  'rk.mod': 'Take the remainder each time, so that the number stays small.',
  'rk.hash': 'The number that windows of the text are compared with.',
  'hash': 'Works out the hash of the first `m` characters.',
  'hash.zero': 'Start with 0.',
  'hash.for': 'Go through the characters from left to right.',
  'hash.step': 'Move the digits so far one place to the left, add the new one, and take the remainder.',
  'hash.return': 'The result is less than `q`.',
  'chk': 'Tells whether the pattern really is at position `i` of the text.',
  'chk.for': 'Compare every character.',
  'chk.if': 'One difference is enough.',
  'chk.false': 'The hashes were equal by accident.',
  'chk.true': 'All the characters are the same.',
  'sea': 'Returns the position of the first match, or `n` if there is none.',
  'sea.n': 'The length of the text.',
  'sea.short': 'The pattern is longer than the text.',
  'sea.hash': 'The hash of the first window.',
  'sea.first': 'Compare the hashes, and check the characters only if they are equal.',
  'sea.zero': 'The pattern is at the very beginning.',
  'sea.for': '`i` is the next character that comes into the window.',
  'roll.out': 'Take away what the first character of the window adds. Adding `q` keeps the result from being negative.',
  'roll.in': 'Move the other digits one place to the left, and add the new character.',
  'sea.offset': 'Where the window starts now.',
  'sea.if': 'Compare the hashes, and check the characters only if they are equal.',
  'sea.found': 'This is a real match.',
  'sea.none': 'No window matched.',
};

const R = 256;

function run({ txt, pat }, t, { q }) {
  const m = pat.length, n = txt.length, code = c => c.charCodeAt(0), hashes = [];
  let phase = 'Hash the pattern', patHash = null, answer = null, w = null, marks = [];
  t.snapshot = ({ on = null, own = null } = {}) => ({
    phase, answer,
    text: { cols: Math.max(n, m), ptr: {}, rows: [
      { id: 't', name: 'txt', s: txt, at: 0, cls: [...txt].map((_, k) => k === on ? 'ex' : w !== null && k >= w && k < w + m ? '' : 'dim') },
      { id: 'p', name: 'pat', s: pat, at: w ?? 0, cls: [...pat].map((_, k) => k === own ? 'ex' : marks[k] ?? '') },
    ] },
    strips: [
      { name: 'patHash', items: patHash === null ? [] : [{ label: patHash, cls: 'done' }] },
      { name: 'txtHash', lines: 3, items: hashes.slice(q > 1e5 ? -12 : 0).map((h, k, l) => ({ label: h, cls: k === l.length - 1 ? h === patHash ? 'done' : 'ex' : h === patHash ? 'faint' : '' })) },
    ],
  });
  const hash = (line, s, enter, after, mark) => t.call(line, { helper: 'hash', fn: 'hash', vars: { h: 0 }, enter, after }, () => {
    let h = 0;
    for (let j = 0; j < m; j++) {
      const old = h;
      h = (R * h + code(s[j])) % q;
      t.set({ h, j });
      t.step('hash.step', `The code of ${quote(s[j])} is ${code(s[j])}, so the hash is \`(256 · ${old} + ${code(s[j])}) mod ${q} = ${h}\`.`, mark(j));
    }
    return h;
  });
  // Compares the hashes, and then the characters if needed.
  const same = (line, h) => {
    if (h !== patHash) { t.step(line, `${h} is not ${patHash}, so the pattern can't be at position ${w}. There is no need to look at the characters.`); return false; }
    const ok = t.call(line, {
      helper: 'check', fn: 'check', vars: { i: w }, enter: `The hashes are both ${h}. Check whether the characters are really the same.`,
      after: r => [r ? `The hashes are both ${h}, and the characters are the same too.` : `The hashes are both ${h}, but the characters are different. It was an accident.`, {}],
    }, () => {
      for (let j = 0; j < m; j++) {
        t.set({ j });
        t.count('characters checked');
        if (pat[j] !== txt[w + j]) { marks[j] = 'L'; t.step('chk.false', `The pattern has ${quote(pat[j])}, but the text has ${quote(txt[w + j])}. The hashes were equal by accident.`, { on: w + j }); return false; }
        marks[j] = 'done';
        t.step('chk.if', `Both have ${quote(pat[j])}.`, { on: w + j });
      }
      t.step('chk.true', `All ${m} characters are the same.`);
      return true;
    });
    return ok;
  };

  let RM = 1;
  t.call(null, { fn: 'RabinKarp', vars: { m, q } }, () => {
    for (let i = 1; i < m; i++) RM = R * RM % q;
    t.set({ RM });
    t.step('rk.mod', `The first of ${m} digits is worth \`256^${m - 1}\`. Its remainder after dividing by ${q} is ${RM}.`);
    patHash = hash('rk.hash', pat, 'Work out the hash of the pattern.', h => [`The hash of the pattern is ${h}.`, {}], j => ({ own: j }));
    t.set({ patHash });
    t.step('rk.hash', `\`patHash\` is ${patHash}. Now look for a part of the text with the same hash.`);
  });
  t.call(null, { fn: 'search', vars: { n, m, q, RM, patHash } }, () => {
    const end = (tag, msg, a) => { answer = a; phase = a === n ? 'Not found' : 'Found'; t.step(tag, msg); };
    if (n < m) { end('sea.short', `The text is shorter than the pattern, so it can't contain it. Return \`n\`, which is ${n}.`, n); return; }
    phase = 'Position 0';
    w = 0;
    let h = hash('sea.hash', txt, `Work out the hash of the first ${m} characters.`, h => [`The hash of the first ${m} characters is ${h}.`, {}], j => ({ on: j }));
    hashes.push(h);
    t.set({ txtHash: h });
    if (same('sea.first', h)) { end('sea.zero', 'The pattern is at position 0.', 0); return; }
    for (let i = m; i < n; i++) {
      const out = txt[i - m], old = h;
      marks = [];
      h = (h + q - RM * code(out) % q) % q;
      t.set({ i, txtHash: h });
      t.step('roll.out', `Take ${quote(out)} out: \`(${old} + ${q} − ${RM} · ${code(out)} mod ${q}) mod ${q} = ${h}\`.`, { on: i - m });
      const mid = h;
      h = (h * R + code(txt[i])) % q;
      w = i - m + 1;
      phase = `Position ${w}`;
      hashes.push(h);
      t.set({ txtHash: h, offset: w });
      t.step('roll.in', `Bring ${quote(txt[i])} in: \`(${mid} · 256 + ${code(txt[i])}) mod ${q} = ${h}\`.`, { on: i });
      if (same('sea.if', h)) { end('sea.found', `The pattern is at position ${w}.`, w); return; }
      t.set({ offset: undefined });
    }
    end('sea.none', `The text has ended without a match. Return \`n\`, which is ${n}.`, n);
  });
}

export default {
  title: 'Rabin–Karp algorithm',
  source: 'https://algs4.cs.princeton.edu/53substring/RabinKarp.java.html',
  section: 'https://algs4.cs.princeton.edu/53substring/',
  file: '53substring/RabinKarp.java',
  java, pseudo, help, run, parse: parseSearch,
  options: [{ key: 'q', label: 'Prime q', choices: [[997, '997'], [11, '11 (many accidents)'], [2147483647, '2147483647 (31 bits)']] }],
  helpers: { hash: false, check: true },
  views: { Both: [textView(), stripView()] },
  legend: [['', 'in the window'], ['ex', 'current'], ['done', 'the same'], ['L', 'different']],
  input: searchInput,
  demos: [
    { name: 'Digits', text: '3141592653589793\n26535', opts: { q: 997 } },
    { name: 'Words', text: 'she sells sea shells\nshell', opts: { q: 997 } },
    { name: 'Equal hashes, different characters', text: '3141592653589793\n26535', opts: { q: 11 } },
    { name: 'No match', text: 'ABCABDABCABD\nABCABC', opts: { q: 997 } },
    { name: 'A prime as large as in the real code', text: 'FINDINAHAYSTACKNEEDLEINA\nNEEDLE', opts: { q: 2147483647 } },
    { name: 'Random text', text: randomSearch, opts: { q: 997 } },
  ],
  notes: {
    title: 'Rabin–Karp substring search',
    about: 'Finds the first place where a pattern appears in a text. It turns the pattern and every part of the text of the same length into numbers, called hashes, and compares those instead of the characters.',
    facts: [
      ['Search', 'O(n + m) in typical cases, for a text of length n and a pattern of length m. O(nm) if every hash is equal, which is extremely unlikely with a random prime.'],
      ['Extra memory', 'O(1).'],
    ],
    watch: [
      'Going to the next window takes the same few steps for any length of pattern. The hash is updated, not worked out again.',
      'Equal strings always have equal hashes. Different strings sometimes do too, and that is why the characters are checked.',
      'The real code picks a random prime of about 2 billion. This page uses a small fixed one, so that the numbers are easy to read and every run is the same.',
      'Without the check, the search would never take longer than O(n), but it could return a wrong position. With it, the answer is always right.',
      'Knuth–Morris–Pratt and Boyer–Moore compare characters and need a table. This needs no table, and it is easy to extend to several patterns at once.',
    ],
  },
};
