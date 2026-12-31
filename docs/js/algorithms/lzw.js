import { plain, shown, q } from '../substring.js';
import { drawTrie } from '../tries.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';
import { textView } from '../views/text.js';

const compressJava = `
public static void compress() { //@com
    String input = BinaryStdIn.readString(); //@com.read
    TST<Integer> st = new TST<Integer>(); //@com.st

    // since TST is not balanced, it would be better to insert in a different order
    for (int i = 0; i < R; i++) //@com.for
        st.put("" + (char) i, i); //@com.init

    int code = R+1;  // R is codeword for EOF //@com.code

    while (input.length() > 0) { //@com.while
        String s = st.longestPrefixOf(input);  // Find max prefix match s. //@com.prefix
        BinaryStdOut.write(st.get(s), W);      // Print s's encoding. //@com.write
        int t = s.length(); //@com.t
        if (t < input.length() && code < L)    // Add s to symbol table. //@com.if
            st.put(input.substring(0, t + 1), code++); //@com.put
        input = input.substring(t);            // Scan past s in input. //@com.scan
    }
    BinaryStdOut.write(R, W); //@com.eof
    BinaryStdOut.close(); //@com.close
}
`;
const expandJava = `
public static void expand() { //@exp
    String[] st = new String[L]; //@exp.st
    int i; // next available codeword value //@exp.i

    // initialize symbol table with all 1-character strings
    for (i = 0; i < R; i++) //@exp.for
        st[i] = "" + (char) i; //@exp.init
    st[i++] = "";                        // (unused) lookahead for EOF //@exp.eof

    int codeword = BinaryStdIn.readInt(W); //@exp.first
    if (codeword == R) return;           // expanded message is empty string //@exp.empty
    String val = st[codeword]; //@exp.val

    while (true) { //@exp.while
        BinaryStdOut.write(val); //@exp.write
        codeword = BinaryStdIn.readInt(W); //@exp.read
        if (codeword == R) break; //@exp.stop
        String s = st[codeword]; //@exp.s
        if (i == codeword) s = val + val.charAt(0);   // special case hack //@exp.hack
        if (i < L) st[i++] = val + s.charAt(0); //@exp.add
        val = s; //@exp.next
    }
    BinaryStdOut.close(); //@exp.close
}
`;
const compressPseudo = `
compress(): //@com
    input ← the text //@com.read
    st ← table with every single character and its code //@com.init
    code ← R + 1 //@com.code
    while input is not empty: //@com.while
        s ← longest string in st that input begins with //@com.prefix
        write the codeword of s //@com.write
        if input goes on after s, and there is room in st: //@com.if
            add s and the next character to st, with the next codeword //@com.put
        remove s from the start of input //@com.scan
    write R //@com.eof
    done //@com.close
`;
const expandPseudo = `
expand(): //@exp
    st ← array with every single character at its code //@exp.init
    i ← R + 1 //@exp.eof
    val ← string of the first codeword //@exp.val
    repeat: //@exp.while
        write val //@exp.write
        codeword ← read the next one //@exp.read
        if codeword is R: stop repeating //@exp.stop
        s ← st[codeword] //@exp.s
        if codeword is i: s ← val and its own first character //@exp.hack
        st[i] ← val and the first character of s, if there is room //@exp.add
        i ← i + 1
        val ← s //@exp.next
    done //@exp.close
`;
const compressHelp = {
  'com': 'Reads a text, and writes a 12-bit number for each piece of it.',
  'com.read': 'The text to compress.',
  'com.st': 'The table of strings that have a codeword, in a ternary search trie.',
  'com.for': 'Go through all 256 characters.',
  'com.init': 'Every single character has its usual code.',
  'com.code': 'The next free codeword. 256 is taken, because it marks the end of the file.',
  'com.while': 'Go on until the whole text has been used.',
  'com.prefix': 'The longest string in the table that the rest of the text begins with.',
  'com.write': 'Write its codeword, with 12 bits.',
  'com.t': 'Its length.',
  'com.if': 'Is there another character after it, and is there room in the table?',
  'com.put': 'Add the string with that character at the end. It was not in the table yet, or it would have been found.',
  'com.scan': 'Go on after the piece that was written.',
  'com.eof': 'Mark the end of the file.',
  'com.close': 'The compressed file is finished.',
};
const expandHelp = {
  'exp': 'Reads the codewords, and writes the original text.',
  'exp.st': 'The table, this time with the codeword as the index.',
  'exp.i': 'The next free codeword.',
  'exp.for': 'Go through all 256 characters.',
  'exp.init': 'Every single character has its usual code.',
  'exp.eof': '256 marks the end of the file, so it stands for no string.',
  'exp.first': 'Read the first codeword.',
  'exp.empty': 'There is nothing to expand.',
  'exp.val': 'The string that it stands for.',
  'exp.while': 'Go on until the end of the file.',
  'exp.write': 'Write the current string.',
  'exp.read': 'Read the next codeword.',
  'exp.stop': 'This is the end of the file.',
  'exp.s': 'The string that it stands for.',
  'exp.hack': 'The codeword is the one that is about to be added. Then its string has to be the current one, with its own first character at the end.',
  'exp.add': 'The compressor added the current string with the next character at the end. The next character is known only now.',
  'exp.next': 'Go on with the next string.',
  'exp.close': 'The text is complete.',
};

const R = 256, W = s => '`' + [...s].map(shown).join('') + '`', word = s => [...s].map(shown).join('');

// The strings in the table as a trie. Single characters are shown only if they are in use.
const draw = (table, path = '', fresh = '') => {
  const nodes = new Map();
  for (const [s, code] of table) nodes.set(s, { id: s, s, code });
  const roots = [...nodes.values()].filter(x => x.s.length === 1);
  return drawTrie(roots, x => [...nodes.values()].filter(y => y.s.length === x.s.length + 1 && y.s.startsWith(x.s)).sort((a, b) => a.s < b.s ? -1 : 1).map(node => ({ node, cls: path.startsWith(node.s) ? 'hot' : '' })),
    x => ({ label: shown(x.s.at(-1)), sub: String(x.code), cls: x.s === fresh ? 'ex' : path && path.startsWith(x.s) ? 'cmp' : '' }));
};
const added = table => [...table].filter(([, c]) => c > R);

function compress(text, t, collect) {
  const st = new Map([...new Set(text)].sort().map(c => [c, c.charCodeAt(0)])), out = [];
  let at = 0, code = R + 1, phase = '';
  t.snapshot = ({ s = '', fresh = '', last = false } = {}) => ({
    phase, out: [...out], table: added(st),
    trie: draw(st, s, fresh),
    text: { cols: text.length, ptr: {}, rows: [{ id: 't', name: 'input', s: text, at: 0, cls: [...text].map((_, k) => k < at ? 'done' : k < at + s.length ? 'ex' : '') }] },
    strips: [
      { name: 'output', lines: 2, items: out.map((c, k) => ({ label: c, cls: last && k === out.length - 1 ? 'ex' : '' })) },
      { name: 'added', lines: 2, items: added(st).map(([s, c]) => ({ label: `${c} ${word(s)}`, cls: s === fresh ? 'ex' : '' })) },
    ],
  });
  t.stack.push({ fn: 'compress', vars: { code } });
  phase = 'Start';
  t.step('com.init', 'At first, the table has only single characters, with their usual codes. The picture leaves out the ones that are not in the text.');
  for (let k = 1; at < text.length; k++) {
    let s = text[at];
    while (at + s.length < text.length && st.has(s + text[at + s.length])) s += text[at + s.length];
    const next = text[at + s.length];
    phase = `Piece ${k}`;
    t.set({ s });
    t.step('com.prefix', `${W(s)} is the longest string in the table that the rest of the text begins with.${next ? ` ${W(s + next)} is not there.` : ''}`, { s });
    out.push(st.get(s));
    t.count('codewords');
    t.step('com.write', `Write its codeword, ${st.get(s)}.`, { s, last: true });
    if (next && code < 4096) {
      st.set(s + next, code++);
      t.set({ code });
      t.step('com.put', `The next character is ${q(next)}. Add ${W(s + next)} to the table, with codeword ${code - 1}.`, { s, fresh: s + next });
    }
    at += s.length;
  }
  out.push(R);
  phase = 'Finished';
  t.set({ s: undefined });
  t.step('com.eof', `The text has been used up, so write 256, the end of the file. That makes ${out.length} codewords of 12 bits, or ${12 * out.length} bits. The text had ${8 * text.length}.`, { last: true });
}

// The same as compress, without recording anything.
function encode(text) {
  const st = new Map([...text].map(c => [c, c.charCodeAt(0)])), out = [];
  for (let at = 0, code = R + 1; at < text.length;) {
    let s = text[at];
    while (at + s.length < text.length && st.has(s + text[at + s.length])) s += text[at + s.length];
    out.push(st.get(s));
    if (at + s.length < text.length) st.set(s + text[at + s.length], code++);
    at += s.length;
  }
  return [...out, R];
}

function expand(text, t) {
  const input = encode(text), st = new Map([...new Set(text)].sort().map(c => [c, c.charCodeAt(0)]));
  const find = code => [...st].find(([, c]) => c === code)?.[0];
  let k = 0, i = R + 1, output = '', phase = 'Start';
  t.snapshot = ({ s = '', fresh = '' } = {}) => ({
    phase, output, table: added(st), trie: draw(st, s, fresh),
    text: { cols: text.length, ptr: {}, rows: [{ id: 'o', name: 'output', s: output, at: 0, cls: [...output].map((_, j) => s && j >= output.length - s.length ? 'ex' : 'done') }] },
    strips: [
      { name: 'input', lines: 2, items: input.map((c, j) => ({ label: c, cls: j === k - 1 ? 'ex' : j < k ? 'done' : '' })) },
      { name: 'added', lines: 2, items: added(st).map(([s, c]) => ({ label: `${c} ${word(s)}`, cls: s === fresh ? 'ex' : '' })) },
    ],
  });
  t.stack.push({ fn: 'expand', vars: { i } });
  t.step('exp.eof', 'At first, the table has only single characters, with their usual codes. The picture leaves out the ones that are not in the text.');
  let val = find(input[k++]);
  t.set({ codeword: input[0], val });
  phase = 'Codeword 1';
  t.step('exp.val', `The first codeword, ${input[0]}, stands for ${W(val)}.`);
  while (true) {
    output += val;
    t.step('exp.write', `Write ${W(val)}.`, { s: val });
    const codeword = input[k++];
    phase = `Codeword ${k}`;
    t.set({ codeword });
    if (codeword === R) { t.step('exp.stop', 'The next codeword is 256, which is the end of the file.'); break; }
    let s = find(codeword);
    if (i === codeword) {
      s = val + val[0];
      t.set({ s });
      t.step('exp.hack', `The next codeword, ${codeword}, is not in the table yet. It is the one that is about to be added, so it stands for ${W(val)} with its own first character at the end: ${W(s)}.`);
    } else {
      t.set({ s });
      t.step('exp.s', `The next codeword, ${codeword}, stands for ${W(s)}.`);
    }
    st.set(val + s[0], i++);
    t.set({ i });
    t.step('exp.add', `Now the character after ${W(val)} is known: ${q(s[0])}. Add ${W(val + s[0])} to the table, with codeword ${i - 1}.`, { fresh: val + s[0] });
    val = s;
    t.set({ val, s: undefined });
  }
  phase = 'Finished';
  t.step('exp.close', 'The text is complete. The table was built along the way, and did not have to be sent.');
}

function parse(input) {
  const text = plain(input.replace(/[\r\n]+$/, ''), 'text');
  if (!text) throw Error('Enter a text to compress.');
  if (text.length > 30) throw Error(`The text can have up to 30 characters. This one has ${text.length}.`);
  if (new Set(text).size > 10) throw Error(`The text can have up to 10 different characters, so that the table fits on the screen. This one has ${new Set(text).size}.`);
  return text;
}

const random = () => Array.from({ length: 24 }, () => 'AAB'[Math.floor(Math.random() * 3)]).join('');

export default {
  title: 'LZW compression',
  source: 'https://algs4.cs.princeton.edu/55compression/LZW.java.html',
  section: 'https://algs4.cs.princeton.edu/55compression/',
  file: '55compression/LZW.java',
  java: o => o.mode === 'expand' ? expandJava : compressJava, pseudo: o => o.mode === 'expand' ? expandPseudo : compressPseudo, help: o => o.mode === 'expand' ? expandHelp : compressHelp,
  run: (text, t, { mode }) => (mode === 'expand' ? expand : compress)(text, t),
  parse,
  options: [{ key: 'mode', label: 'Do', choices: [['compress', 'Compress'], ['expand', 'Expand']] }],
  helpers: {},
  views: { Both: [textView(), trieView({ name: 'The strings in the table, as a trie' }), stripView()] },
  legend: [['', 'string in the table, with its codeword'], ['cmp', 'longest match'], ['ex', 'current or new'], ['done', 'finished']],
  input: { label: 'Text to compress', hint: 'Up to 30 characters, with up to 10 different ones. To expand, the page compresses the text first, and then starts from the codewords.', rows: 2 },
  demos: [
    { name: 'Textbook', text: 'ABRACADABRABRABRA', opts: { mode: 'compress' } },
    { name: 'Expanding it again', text: 'ABRACADABRABRABRA', opts: { mode: 'expand' } },
    { name: 'A codeword that is not in the table yet', text: 'ABABABA', opts: { mode: 'expand' } },
    { name: 'One letter, over and over', text: 'AAAAAAAAAAAAAAAAAAAAA', opts: { mode: 'compress' } },
    { name: 'Nothing repeats', text: 'ABCDEFGH', opts: { mode: 'compress' } },
    { name: 'Words', text: 'she sells sea shells', opts: { mode: 'compress' } },
    { name: 'Random text', text: random, opts: { mode: 'compress' } },
  ],
  notes: {
    title: 'Lempel–Ziv–Welch (LZW) compression',
    about: 'Makes a text shorter without losing anything. It gives numbers to strings that have already appeared, and writes those numbers when the strings appear again.',
    facts: [
      ['Codewords', '12 bits each, so there is room for 4096 of them. After that, no new strings are added.'],
      ['Extra memory', 'The table, which has at most 4096 strings.'],
    ],
    watch: [
      'Every string in the table is one that was there before, with one more character. So all its beginnings are in the table too, and the table can be a trie.',
      'The table is not sent along. Whoever expands the file can build the same one from the codewords.',
      'While expanding, the table is always one step behind. That is how a codeword can arrive before its string is in the table.',
      'Short texts like these can become longer, because each codeword takes 12 bits and a character only 8.',
      'Huffman compression gives a code to each single character, and has to go through the text twice. LZW goes through it once, and works best when longer strings repeat.',
    ],
  },
};
