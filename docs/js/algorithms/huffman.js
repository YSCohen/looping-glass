import { minHeap } from '../heap.js';
import { plain, shown, q } from '../substring.js';
import { drawTrie } from '../tries.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';
import { tableView } from '../views/table.js';

const compressJava = `
public static void compress() { //@com
    // read the input
    String s = BinaryStdIn.readString(); //@com.read
    char[] input = s.toCharArray(); //@com.chars

    // tabulate frequency counts
    int[] freq = new int[R]; //@freq.new
    for (int i = 0; i < input.length; i++) //@freq.for
        freq[input[i]]++; //@freq

    // build Huffman trie
    Node root = buildTrie(freq); //@com.build

    // build code table
    String[] st = new String[R]; //@com.table
    buildCode(st, root, ""); //@com.code

    // print trie for decoder
    writeTrie(root); //@com.write

    // print number of bytes in original uncompressed message
    BinaryStdOut.write(input.length); //@com.length

    // use Huffman code to encode input
    for (int i = 0; i < input.length; i++) { //@enc.for
        String code = st[input[i]]; //@enc.code
        for (int j = 0; j < code.length(); j++) { //@enc.bits
            if (code.charAt(j) == '0') { //@enc.if0
                BinaryStdOut.write(false); //@enc.0
            }
            else if (code.charAt(j) == '1') { //@enc.if1
                BinaryStdOut.write(true); //@enc.1
            }
            else throw new IllegalStateException("Illegal state"); //@enc.throw
        }
    }

    // close output stream
    BinaryStdOut.close(); //@com.close
}

// build the Huffman trie given frequencies
private static Node buildTrie(int[] freq) { //@trie

    // initialize priority queue with singleton trees
    MinPQ<Node> pq = new MinPQ<Node>(); //@trie.pq
    for (char c = 0; c < R; c++) //@trie.for
        if (freq[c] > 0) //@trie.if
            pq.insert(new Node(c, freq[c], null, null)); //@trie.insert

    // merge two smallest trees
    while (pq.size() > 1) { //@trie.while
        Node left  = pq.delMin(); //@trie.left
        Node right = pq.delMin(); //@trie.right
        Node parent = new Node('\\0', left.freq + right.freq, left, right); //@trie.parent
        pq.insert(parent); //@trie.back
    }
    return pq.delMin(); //@trie.return
}

// write bitstring-encoded trie to standard output
private static void writeTrie(Node x) { //@wr
    if (x.isLeaf()) { //@wr.leaf
        BinaryStdOut.write(true); //@wr.1
        BinaryStdOut.write(x.ch, 8); //@wr.ch
        return; //@wr.return
    }
    BinaryStdOut.write(false); //@wr.0
    writeTrie(x.left); //@wr.left
    writeTrie(x.right); //@wr.right
}

// make a lookup table from symbols and their encodings
private static void buildCode(String[] st, Node x, String s) { //@code
    if (!x.isLeaf()) { //@code.if
        buildCode(st, x.left,  s + '0'); //@code.left
        buildCode(st, x.right, s + '1'); //@code.right
    }
    else {
        st[x.ch] = s; //@code.set
    }
}
`;
const expandJava = `
public static void expand() { //@exp

    // read in Huffman trie from input stream
    Node root = readTrie(); //@exp.trie

    // number of bytes to write
    int length = BinaryStdIn.readInt(); //@exp.length

    // decode using the Huffman trie
    for (int i = 0; i < length; i++) { //@exp.for
        Node x = root; //@exp.root
        while (!x.isLeaf()) { //@exp.while
            boolean bit = BinaryStdIn.readBoolean(); //@exp.bit
            if (bit) x = x.right; //@exp.right
            else     x = x.left; //@exp.left
        }
        BinaryStdOut.write(x.ch, 8); //@exp.write
    }
    BinaryStdOut.close(); //@exp.close
}

private static Node readTrie() { //@rd
    boolean isLeaf = BinaryStdIn.readBoolean(); //@rd.bit
    if (isLeaf) { //@rd.if
        return new Node(BinaryStdIn.readChar(), -1, null, null); //@rd.leaf
    }
    else {
        return new Node('\\0', -1, readTrie(), readTrie()); //@rd.node
    }
}
`;
const compressPseudo = `
compress(): //@com
    input ← all characters of the text //@com.read
    freq ← new array of R zeros //@freq.new
    for each character in input: add 1 to its freq //@freq
    root ← buildTrie(freq) //@com.build
    st ← new array of R strings //@com.table
    buildCode(st, root, "") //@com.code
    writeTrie(root) //@com.write
    write the length of input //@com.length
    for each character in input: //@enc.for
        code ← st[character] //@enc.code
        write the bits of code //@enc.bits
    done //@com.close

buildTrie(freq): //@trie
    pq ← empty minimum priority queue //@trie.pq
    for each character c that appears: //@trie.for
        insert a tree of just c into pq, with its frequency //@trie.insert
    while pq has more than one tree: //@trie.while
        left ← take the smallest out of pq //@trie.left
        right ← take the smallest out of pq //@trie.right
        parent ← new node above left and right, with the sum of their frequencies //@trie.parent
        insert parent into pq //@trie.back
    return the last tree //@trie.return

writeTrie(x): //@wr
    if x is a leaf: //@wr.leaf
        write a 1 and the character //@wr.1
        stop //@wr.return
    write a 0 //@wr.0
    writeTrie(x.left) //@wr.left
    writeTrie(x.right) //@wr.right

buildCode(st, x, s): //@code
    if x is not a leaf: //@code.if
        buildCode(st, x.left, s + '0') //@code.left
        buildCode(st, x.right, s + '1') //@code.right
    otherwise: st[x.ch] ← s //@code.set
`;
const expandPseudo = `
expand(): //@exp
    root ← readTrie() //@exp.trie
    length ← read the number of characters //@exp.length
    repeat length times: //@exp.for
        x ← root //@exp.root
        while x is not a leaf: //@exp.while
            read one bit //@exp.bit
            if it is 1: x ← x.right //@exp.right
            otherwise: x ← x.left //@exp.left
        write the character in x //@exp.write
    done //@exp.close

readTrie(): //@rd
    read one bit //@rd.bit
    if it is 1: //@rd.if
        return a leaf with the character that comes next //@rd.leaf
    otherwise: return a node with readTrie() on the left and on the right //@rd.node
`;
const compressHelp = {
  'com': 'Reads a text, and writes it with fewer bits.',
  'com.read': 'The text to compress.',
  'com.chars': 'Its characters, as an array.',
  'freq.new': 'One counter for every possible character.',
  'freq.for': 'Go through the text.',
  'freq': 'Count each character.',
  'com.build': 'The trie decides which bits stand for each character.',
  'com.table': 'One string of 0s and 1s for every character.',
  'com.code': 'Fill in the table by walking through the trie.',
  'com.write': 'Whoever expands the file needs the same trie, so it is written first.',
  'com.length': 'Write the number of characters as a 32-bit int, so that it is clear where the message ends.',
  'enc.for': 'Go through the text once more.',
  'enc.code': 'Look the character up in the table.',
  'enc.bits': 'Write its code, one bit at a time.',
  'enc.if0': 'The code is a string, so its characters have to be turned into real bits.',
  'enc.0': 'Write a single 0 bit.',
  'enc.if1': 'The other possibility.',
  'enc.1': 'Write a single 1 bit.',
  'enc.throw': 'Codes contain nothing else.',
  'com.close': 'The last byte is filled up with zeros if necessary.',
  'trie': 'Builds the trie from the bottom up.',
  'trie.pq': 'The trees that still have to be joined. The one with the lowest frequency comes out first.',
  'trie.for': 'Go through all the characters.',
  'trie.if': 'Leave out the ones that never appear.',
  'trie.insert': 'Every character starts as a tree of its own.',
  'trie.while': 'Go on until there is only one tree.',
  'trie.left': 'Take out the tree with the lowest frequency,',
  'trie.right': 'and the one with the next lowest.',
  'trie.parent': 'Join them under a new node. Its frequency is the sum.',
  'trie.back': 'The new tree waits on the queue like all the others.',
  'trie.return': 'The last tree has all the characters.',
  'wr': 'Writes the trie as bits, a node before its children.',
  'wr.leaf': 'Is this a character?',
  'wr.1': 'A 1 stands for a leaf.',
  'wr.ch': 'After it come the 8 bits of the character.',
  'wr.return': 'A leaf has no children.',
  'wr.0': 'A 0 stands for a node with two children.',
  'wr.left': 'Then comes everything on the left,',
  'wr.right': 'and then everything on the right.',
  'code': 'Fills in the table for the part of the trie below `x`. `s` is the path that leads to `x`.',
  'code.if': 'Is this a node with children?',
  'code.left': 'Going left adds a 0.',
  'code.right': 'Going right adds a 1.',
  'code.set': 'At a character, the path is its code.',
};
const expandHelp = {
  'exp': 'Reads the compressed bits, and writes the original text.',
  'exp.trie': 'The trie comes first.',
  'exp.length': 'Then the number of characters.',
  'exp.for': 'Decode one character at a time.',
  'exp.root': 'Every character starts at the root.',
  'exp.while': 'Go on until a character is reached.',
  'exp.bit': 'Read one bit.',
  'exp.right': 'A 1 leads to the right.',
  'exp.left': 'A 0 leads to the left.',
  'exp.write': 'A leaf is the end of a code, so write its character.',
  'exp.close': 'All the characters have been decoded.',
  'rd': 'Reads a trie, a node before its children.',
  'rd.bit': 'A 1 stands for a leaf, and a 0 for a node with two children.',
  'rd.if': 'Is it a character?',
  'rd.leaf': 'Read its 8 bits, and make a leaf. Frequencies are not needed any more.',
  'rd.node': 'Read everything on the left, and then everything on the right. Then join the two.',
};

const leaf = x => !x.left, C = c => q(c), chars = s => [...new Set(s)].sort(), bits = n => `${n} ${n === 1 ? 'bit' : 'bits'}`;

// The trie as the real code builds it, with ties settled by the same heap.
function buildTrie(text, make, on = {}) {
  const pq = minHeap(), forest = () => pq.sorted();
  for (const c of chars(text)) pq.set(make({ ch: c, freq: [...text].filter(x => x === c).length }), [...text].filter(x => x === c).length);
  on.start?.(forest());
  while (pq.size > 1) {
    const before = forest(), left = pq.delMin(), right = pq.delMin(), parent = make({ ch: '', freq: left.freq + right.freq, left, right });
    on.take?.(before, left, right);
    pq.set(parent, parent.freq);
    on.join?.(forest(), parent, left, right);
  }
  return pq.delMin();
}
const codes = (x, s = '', st = {}) => { if (leaf(x)) st[x.ch] = s; else { codes(x.left, s + '0', st); codes(x.right, s + '1', st); } return st; };

function compress(text, t) {
  let id = 0, roots = [], phase = '', st = null, at = null, seen = 0, trieBits = 0;
  const make = x => ({ id: id++, ...x }), all = chars(text), freq = c => [...text].filter(x => x === c).length, out = [];
  t.snapshot = ({ ex = [], cmp = [], path = [], c = null, now = null } = {}) => ({
    phase, st: { ...st }, out: out.map(x => x.label).join(''),
    trie: drawTrie(roots, x => leaf(x) ? [] : [{ node: x.left, label: '0', cls: path.includes(x.left) ? 'hot' : '' }, { node: x.right, label: '1', cls: path.includes(x.right) ? 'hot' : '' }],
      x => ({ label: leaf(x) ? shown(x.ch) : '', sub: String(x.freq), cls: ex.includes(x) ? 'ex' : cmp.includes(x) || path.includes(x) ? 'cmp' : '' })),
    table: { cols: all.map(shown), rows: [
      { name: 'freq[]', cells: all.map(freq), cls: all.map(x => x === c && !st ? 'ex' : '') },
      { name: 'st[]', cells: all.map(x => st?.[x] === '' ? '""' : st?.[x] ?? ''), cls: all.map(x => x === c && st ? 'ex' : '') },
    ] },
    strips: [
      { name: 'input', items: [...text].map((x, k) => ({ label: shown(x), cls: 'bit ' + (k === now ? 'ex' : k < seen ? 'done' : '') })) },
      { name: 'output', lines: 3, items: out.map((x, k) => ({ label: x.label, cls: 'bit' + (k === out.length - 1 && now !== null ? ' ex' : '') })) },
    ],
  });
  t.stack.push({ fn: 'compress', vars: {} });
  phase = 'Count';
  t.step('freq', `Count how often each character appears. There ${all.length === 1 ? 'is only one' : `are ${all.length} different ones`}.`);
  phase = 'Build the trie';
  const root = t.call('com.build', { helper: 'buildTrie', fn: 'buildTrie', enter: 'Build the trie from the frequencies.', always: true, after: x => { roots = [x]; return ['The trie is finished. Characters that appear often are near the top.', {}]; } }, () => buildTrie(text, make, {
    start: f => { roots = f; t.step('trie.insert', 'Every character starts as a tree of its own, with its frequency. The queue is drawn in sorted order.'); },
    take: (f, left, right) => { roots = f; t.step('trie.right', `Take out the two trees with the lowest frequencies, ${left.freq} and ${right.freq}.`, { cmp: [left, right] }); },
    join: (f, parent, left, right) => { roots = f; t.count('trees joined'); t.step('trie.back', `Join them under a new node with frequency \`${left.freq} + ${right.freq} = ${parent.freq}\`, and put it back on the queue.`, { ex: [parent] }); },
  }));
  phase = 'Make the codes';
  st = {};
  const path = [];
  const build = (x, s) => {
    path.push(x);
    if (leaf(x)) {
      st[x.ch] = s;
      t.step('code.set', s ? `The path to ${C(x.ch)} is ${s}, so that is its code.` : `${C(x.ch)} is the only character, so its code is empty. The length says it all.`, { path: [...path], ex: [x], c: x.ch });
    } else for (const [side, b] of [['left', '0'], ['right', '1']]) t.call('code.' + side, { fn: 'buildCode', vars: { s: s + b }, enter: `Go ${side}, and add a ${b} to the path.`, marks: { path: [...path] } }, () => build(x[side], s + b));
    path.pop();
  };
  t.call('com.code', { helper: 'buildCode', fn: 'buildCode', vars: { s: '' }, enter: 'Walk through the trie to find the code of each character.', always: true, after: () => ['Every character has a code now. No code is the start of another one.', {}] }, () => build(root, ''));
  phase = 'Write the trie';
  const write = x => {
    if (leaf(x)) {
      out.push({ label: '1' }, { label: shown(x.ch) });
      trieBits += 9;
      t.step('wr.1', `This is a leaf, so write a 1, and then the 8 bits of ${C(x.ch)}.`, { ex: [x] });
      return;
    }
    out.push({ label: '0' });
    trieBits++;
    t.step('wr.0', 'This node has children, so write a 0.', { ex: [x] });
    for (const side of ['left', 'right']) t.call('wr.' + side, { fn: 'writeTrie' }, () => write(x[side]));
  };
  t.call('com.write', { helper: 'writeTrie', fn: 'writeTrie', enter: 'Write the trie, so that the text can be expanded again.', always: true, after: () => [`The trie takes ${bits(trieBits)}.`, {}] }, () => write(root));
  phase = 'Write the text';
  out.push({ label: String(text.length) });
  t.step('com.length', `Write the length of the text, ${text.length}, as a number of 32 bits.`);
  let sum = 0;
  [...text].forEach((c, k) => {
    out.push({ label: st[c] || '–' });
    sum += st[c].length;
    t.set({ i: k, code: st[c] || '""' });
    const way = [root];
    for (const b of st[c]) way.push(b === '0' ? way.at(-1).left : way.at(-1).right);
    t.step('enc.bits', st[c] ? `The code of ${C(c)} is ${st[c]}. Write ${bits(st[c].length)}.` : `The code of ${C(c)} is empty, so there is nothing to write.`, { path: way, c, now: k });
    seen = k + 1;
  });
  t.set({ i: undefined, code: undefined });
  phase = 'Finished';
  t.step('com.close', `The text takes ${bits(sum)} instead of ${8 * text.length}. The trie and the length add ${trieBits + 32}, ${sum + trieBits + 32 < 8 * text.length ? 'and it is still shorter' : 'which only pays off for a longer text'}.`);
}

function expand(text, t) {
  let ids = 0, id = 0, at = 0, phase = 'Read the trie', root = null, output = '', cur = null;
  const st = codes(buildTrie(text, x => ({ id: ids++, ...x }))), items = [];
  const flat = x => { if (leaf(x)) items.push('1', x.ch); else { items.push('0'); flat(x.left); flat(x.right); } };
  ids = 0;
  flat(buildTrie(text, x => ({ id: ids++, ...x })));
  items.push(String(text.length), ...[...text].flatMap(c => [...st[c]]));
  t.snapshot = ({ ex = null, path = [] } = {}) => ({
    phase, output,
    trie: drawTrie(root ? [root] : [], x => [['left', '0'], ['right', '1']].flatMap(([s, label]) => x[s] ? [{ node: x[s], label, cls: path.includes(x[s]) ? 'hot' : '' }] : []),
      x => ({ label: shown(x.ch), cls: x === ex ? 'ex' : path.includes(x) ? 'cmp' : x.open ? 'dim' : '' })),
    table: null,
    strips: [
      { name: 'input', lines: 3, items: items.map((label, k) => ({ label: shown(label), cls: 'bit ' + (k === cur ? 'ex' : k < at ? 'done' : '') })) },
      { name: 'output', items: [...output].map(c => ({ label: shown(c), cls: 'bit' })) },
    ],
  });
  const next = () => { cur = at; return items[at++]; };
  t.stack.push({ fn: 'expand', vars: {} });
  const read = put => {
    const bit = next(), x = { id: id++, ch: '', open: bit === '0' };
    put(x);
    if (bit === '1') {
      x.ch = next();
      t.step('rd.leaf', `Read a 1, so this is a leaf. The next 8 bits are its character, ${C(x.ch)}.`, { ex: x });
      return;
    }
    t.step('rd.bit', 'Read a 0, so this node has two children. Read the left one first.', { ex: x });
    for (const side of ['left', 'right']) t.call('rd.node', { fn: 'readTrie' }, () => read(y => { x[side] = y; }));
    x.open = false;
  };
  t.call('exp.trie', { helper: 'readTrie', fn: 'readTrie', enter: 'Read the trie from the start of the input.', always: true, after: () => { cur = null; return ['The trie is the same one that was used to compress the text.', {}]; } }, () => read(x => { root = x; }));
  const length = Number(next());
  phase = 'Decode';
  t.set({ length });
  t.step('exp.length', `The next 32 bits say that the text has ${length} ${length === 1 ? 'character' : 'characters'}.`);
  for (let i = 0; i < length; i++) {
    let x = root;
    const path = [root];
    t.set({ i });
    cur = null;
    while (!leaf(x)) {
      const bit = next();
      x = bit === '1' ? x.right : x.left;
      path.push(x);
      t.count('bits read');
      t.step(bit === '1' ? 'exp.right' : 'exp.left', `Read a ${bit}, so go ${bit === '1' ? 'right' : 'left'}.`, { ex: x, path: [...path] });
    }
    output += x.ch;
    t.step('exp.write', `This is a leaf, so write ${C(x.ch)} and go back to the root.`, { ex: x, path });
  }
  cur = null;
  phase = 'Finished';
  t.set({ i: undefined });
  t.step('exp.close', 'All the characters have been decoded.');
}

function parse(input) {
  const text = plain(input.replace(/[\r\n]+$/, ''), 'text');
  if (!text) throw Error('Enter a text to compress.');
  if (text.length > 30) throw Error(`The text can have up to 30 characters. This one has ${text.length}.`);
  if (new Set(text).size > 10) throw Error(`The text can have up to 10 different characters, so that the trie fits on the screen. This one has ${new Set(text).size}.`);
  return text;
}

const random = () => Array.from({ length: 22 }, () => 'AAAAABBBCCDEF'[Math.floor(Math.random() * 13)]).join('');

export default {
  title: 'Huffman compression',
  source: 'https://algs4.cs.princeton.edu/55compression/Huffman.java.html',
  section: 'https://algs4.cs.princeton.edu/55compression/',
  file: '55compression/Huffman.java',
  java: o => o.mode === 'expand' ? expandJava : compressJava, pseudo: o => o.mode === 'expand' ? expandPseudo : compressPseudo, help: o => o.mode === 'expand' ? expandHelp : compressHelp,
  run: (text, t, { mode }) => (mode === 'expand' ? expand : compress)(text, t),
  parse,
  options: [{ key: 'mode', label: 'Do', choices: [['compress', 'Compress'], ['expand', 'Expand']] }],
  helpers: { buildTrie: true, buildCode: true, writeTrie: true, readTrie: true },
  views: { Both: [trieView(), tableView(), stripView()], Trie: [trieView()] },
  legend: [['', 'character and frequency'], ['cmp', 'taken out, or on the path'], ['ex', 'current']],
  input: { label: 'Text to compress', hint: 'Up to 30 characters, with up to 10 different ones. To expand, the page compresses the text first, and then starts from the result.', rows: 2 },
  demos: [
    { name: 'Textbook', text: 'ABRACADABRA!', opts: { mode: 'compress' } },
    { name: 'Expanding it again', text: 'ABRACADABRA!', opts: { mode: 'expand' } },
    { name: 'One very common letter', text: 'AAAAAAAAAAAAAAAABBBBCCDE', opts: { mode: 'compress' } },
    { name: 'All equally common', text: 'ABCDEFGH', opts: { mode: 'compress' } },
    { name: 'Words', text: 'she sells sea shells', opts: { mode: 'compress' } },
    { name: 'Only one character', text: 'AAAAAAAA', opts: { mode: 'compress' } },
    { name: 'Random text', text: random, opts: { mode: 'compress' } },
  ],
  notes: {
    about: 'Makes a text shorter without losing anything. Characters that appear often get short codes, and rare ones get longer codes.',
    facts: [
      ['Time', 'O(n + R log R), for n characters and an alphabet of size R.'],
      ['Best possible', 'No other way of giving each character its own code, where no code is the start of another, needs fewer bits for the text.'],
    ],
    watch: [
      'All the characters are leaves, so no code can be the start of another one. That is why the codes need no separators.',
      'The two rarest characters are joined first, so they end up at the bottom, with the longest codes.',
      'When frequencies are equal, there can be several different tries. They all give the same total length.',
      'The trie has to be sent along. For a text as short as these, that costs more than it saves.',
      'Huffman codes work on single characters. LZW gives codes to longer strings that repeat, and doesn\'t have to send its table.',
    ],
  },
};
