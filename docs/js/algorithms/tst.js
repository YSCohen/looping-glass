import { drawTrie, parseTrieOps, trieOps, trieInput, quote, shells, putAll, randomTrie } from '../tries.js';
import { lineActions } from '../actions.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';

const java = `
public Value get(String key) { //@get0
    if (key == null) { //@get0.check
        throw new IllegalArgumentException("calls get() with null argument"); //@get0.throw
    }
    if (key.length() == 0) throw new IllegalArgumentException("key must have length >= 1"); //@get0.empty
    Node<Value> x = get(root, key, 0); //@get0.root
    if (x == null) return null; //@get0.null
    return x.val; //@get0.return
}

// return subtrie corresponding to given key
private Node<Value> get(Node<Value> x, String key, int d) { //@get
    if (x == null) return null; //@get.null
    if (key.length() == 0) throw new IllegalArgumentException("key must have length >= 1"); //@get.empty
    char c = key.charAt(d); //@get.char
    if      (c < x.c)              return get(x.left,  key, d); //@get.left
    else if (c > x.c)              return get(x.right, key, d); //@get.right
    else if (d < key.length() - 1) return get(x.mid,   key, d+1); //@get.mid
    else                           return x; //@get.hit
}

public void put(String key, Value val) { //@put0
    if (key == null) { //@put0.check
        throw new IllegalArgumentException("calls put() with null key"); //@put0.throw
    }
    if (!contains(key)) { //@put0.has
        if (val == null) return; //@put0.skip
        n++; //@put0.n
    }

    // delete existing key
    else if (val == null) { //@put0.null
        n--; //@put0.less
    }
    root = put(root, key, val, 0); //@put0.root
}

private Node<Value> put(Node<Value> x, String key, Value val, int d) { //@put
    char c = key.charAt(d); //@put.char
    if (x == null) { //@put.if
        x = new Node<Value>(); //@put.new
        x.c = c; //@put.set
    }
    if      (c < x.c)               x.left  = put(x.left,  key, val, d); //@put.left
    else if (c > x.c)               x.right = put(x.right, key, val, d); //@put.right
    else if (d < key.length() - 1)  x.mid   = put(x.mid,   key, val, d+1); //@put.mid
    else                            x.val   = val; //@put.val
    return x; //@put.return
}

public String longestPrefixOf(String query) { //@lpo
    if (query == null) { //@lpo.check
        throw new IllegalArgumentException("calls longestPrefixOf() with null argument"); //@lpo.throw
    }
    if (query.length() == 0) return null; //@lpo.empty
    int length = 0; //@lpo.zero
    Node<Value> x = root; //@lpo.root
    int i = 0; //@lpo.i
    while (x != null && i < query.length()) { //@lpo.while
        char c = query.charAt(i); //@lpo.char
        if      (c < x.c) x = x.left; //@lpo.left
        else if (c > x.c) x = x.right; //@lpo.right
        else {
            i++; //@lpo.match
            if (x.val != null) length = i; //@lpo.val
            x = x.mid; //@lpo.mid
        }
    }
    if (length == 0) return null; //@lpo.null
    else return query.substring(0, length); //@lpo.return
}

public Iterable<String> keysWithPrefix(String prefix) { //@kwp
    if (prefix == null) { //@kwp.check
        throw new IllegalArgumentException("calls keysWithPrefix() with null argument"); //@kwp.throw
    }
    if (prefix.isEmpty()) return keys(); //@kwp.empty
    Queue<String> queue = new Queue<String>(); //@kwp.new
    Node<Value> x = get(root, prefix, 0); //@kwp.get
    if (x == null) return queue; //@kwp.none
    if (x.val != null) queue.enqueue(prefix); //@kwp.self
    collect(x.mid, new StringBuilder(prefix), queue); //@kwp.collect
    return queue; //@kwp.return
}

// all keys in subtrie rooted at x with given prefix
private void collect(Node<Value> x, StringBuilder prefix, Queue<String> queue) { //@col
    if (x == null) return; //@col.null
    collect(x.left,  prefix, queue); //@col.left
    if (x.val != null) queue.enqueue(prefix.toString() + x.c); //@col.val
    collect(x.mid,   prefix.append(x.c), queue); //@col.mid
    prefix.deleteCharAt(prefix.length() - 1); //@col.back
    collect(x.right, prefix, queue); //@col.right
}
`;
const pseudo = `
get(key): //@get0
    x ← get(root, key, 0) //@get0.root
    if x is null: return null //@get0.null
    return the value in x //@get0.return

get(x, key, d): //@get
    if x is null: return null //@get.null
    c ← character d of key //@get.char
    if c < x.c: return get(x.left, key, d) //@get.left
    if c > x.c: return get(x.right, key, d) //@get.right
    if c is not the last character: return get(x.mid, key, d+1) //@get.mid
    return x //@get.hit

put(key, val): //@put0
    if key is not in the trie: //@put0.has
        n ← n + 1 //@put0.n
    root ← put(root, key, val, 0) //@put0.root

put(x, key, val, d): //@put
    c ← character d of key //@put.char
    if x is null: //@put.if
        x ← new node for c //@put.new
    if c < x.c: x.left ← put(x.left, key, val, d) //@put.left
    otherwise, if c > x.c: x.right ← put(x.right, key, val, d) //@put.right
    otherwise, if c is not the last one: x.mid ← put(x.mid, key, val, d+1) //@put.mid
    otherwise: x.val ← val //@put.val
    return x //@put.return

longestPrefixOf(query): //@lpo
    length ← 0 //@lpo.zero
    x ← root //@lpo.root
    i ← 0 //@lpo.i
    while x is not null and i < length of query: //@lpo.while
        c ← character i of query //@lpo.char
        if c < x.c: x ← x.left //@lpo.left
        otherwise, if c > x.c: x ← x.right //@lpo.right
        otherwise:
            i ← i + 1 //@lpo.match
            if x has a value: length ← i //@lpo.val
            x ← x.mid //@lpo.mid
    if length = 0: return null //@lpo.null
    return the first length characters of query //@lpo.return

keysWithPrefix(prefix): //@kwp
    queue ← empty queue //@kwp.new
    x ← get(root, prefix, 0) //@kwp.get
    if x is null: return queue //@kwp.none
    if x has a value: add prefix to queue //@kwp.self
    collect(x.mid, prefix, queue) //@kwp.collect
    return queue //@kwp.return

collect(x, prefix, queue): //@col
    if x is null: stop //@col.null
    collect(x.left, prefix, queue) //@col.left
    if x has a value: add prefix + x.c to queue //@col.val
    collect(x.mid, prefix + x.c, queue) //@col.mid
    collect(x.right, prefix, queue) //@col.right
`;
const help = {
  'get0': 'Returns the value of the key, or null if it is not there.',
  'get0.check': 'A key can\'t be null.',
  'get0.throw': 'Throw an exception if it is.',
  'get0.empty': 'An empty key has no last character, so there is no node for it.',
  'get0.root': 'Look for the node of the key\'s last character.',
  'get0.null': 'The path ended too early.',
  'get0.return': 'The node may exist only because longer keys go through it. Then its value is null.',
  'get': 'Returns the node of the key\'s last character, starting from `x`. Character `d` is the one to look for.',
  'get.null': 'No key continues this way.',
  'get.empty': 'The same check again.',
  'get.char': 'The character to look for.',
  'get.left': 'It is smaller than the one in this node. Look for the same character on the left.',
  'get.right': 'It is larger than the one in this node. Look for the same character on the right.',
  'get.mid': 'It matches, so go down the middle and look for the next character.',
  'get.hit': 'It matches, and it was the last one.',
  'put0': 'Adds a key with a value, or changes the value of a key.',
  'put0.check': 'A key can\'t be null.',
  'put0.throw': 'Throw an exception if it is.',
  'put0.has': 'This searches the trie once more, only to keep the count right.',
  'put0.skip': 'Putting null means deleting the key, and it is not there.',
  'put0.n': 'It is a new key, so count it.',
  'put0.null': 'Putting null means deleting the key.',
  'put0.less': 'There is one key less.',
  'put0.root': 'Start at the root.',
  'put': 'Puts the key into the trie below `x`. Character `d` is the one to place.',
  'put.char': 'The character to place.',
  'put.if': 'The path ends here.',
  'put.new': 'Make a node with three null links.',
  'put.set': 'It stores the character.',
  'put.left': 'It is smaller than the one in this node, so its place is on the left.',
  'put.right': 'It is larger than the one in this node, so its place is on the right.',
  'put.mid': 'It matches, so go down the middle with the next character.',
  'put.val': 'It matches, and it was the last one. The value is stored here.',
  'put.return': 'The link that led here stays the same.',
  'lpo': 'Returns the longest key that the query begins with, or null.',
  'lpo.check': 'The query can\'t be null.',
  'lpo.throw': 'Throw an exception if it is.',
  'lpo.empty': 'No key is empty.',
  'lpo.zero': 'No key has been found yet.',
  'lpo.root': 'Start at the root.',
  'lpo.i': 'The number of characters of the query that have been used.',
  'lpo.while': 'Go on until the path ends or the query does.',
  'lpo.char': 'The next character of the query.',
  'lpo.left': 'It is smaller than the one in this node.',
  'lpo.right': 'It is larger than the one in this node.',
  'lpo.match': 'It matches, so it has been used.',
  'lpo.val': 'A key ends here, and it is longer than any before it.',
  'lpo.mid': 'Go down the middle for the next character.',
  'lpo.null': 'No key is the beginning of the query.',
  'lpo.return': 'Cut the query off where the longest key ends.',
  'kwp': 'Returns all the keys that begin with the prefix, in order.',
  'kwp.check': 'The prefix can\'t be null.',
  'kwp.throw': 'Throw an exception if it is.',
  'kwp.empty': 'Every key begins with the empty string.',
  'kwp.new': 'The keys that have been found.',
  'kwp.get': 'Find the node of the prefix\'s last character.',
  'kwp.none': 'No key begins this way.',
  'kwp.self': 'The prefix can be a key itself.',
  'kwp.collect': 'The longer keys are below the middle link. The other two links lead to different prefixes.',
  'kwp.return': 'The keys come out in alphabetical order.',
  'col': 'Collects all the keys below `x`. The characters matched on the way are in `prefix`.',
  'col.null': 'There are no keys here.',
  'col.left': 'Smaller characters come first.',
  'col.val': 'A node with a value is the end of a key.',
  'col.mid': 'Then come the longer keys that go through this character.',
  'col.back': 'Take the character off again.',
  'col.right': 'Larger characters come last.',
};

const W = s => '`' + s + '`', SIDES = [['left', 'L', 'red'], ['mid', 'M', ''], ['right', 'R', 'blue']];

function run({ start, ops }, t) {
  let id = 0, root = null, n = 0, phase = '', path = [], queue = null;
  const results = [], make = ch => ({ id: id++, ch, val: null, left: null, mid: null, right: null });
  const link = side => x => x[side];
  const plainPut = (x, key, val, d) => {
    const c = key[d];
    x ??= make(c);
    if (c < x.ch) x.left = plainPut(x.left, key, val, d);
    else if (c > x.ch) x.right = plainPut(x.right, key, val, d);
    else if (d < key.length - 1) x.mid = plainPut(x.mid, key, val, d + 1);
    else { if (x.val === null) n++; x.val = val; }
    return x;
  };
  start.forEach((key, i) => { root = plainPut(root, key, String(i), 0); });
  t.snapshot = ({ ex } = {}) => ({
    phase, results: [...results],
    trie: drawTrie(root ? [root] : [], x => SIDES.flatMap(([f, side, cls]) => x[f] ? [{ node: x[f], side, cls: cls + (path.includes(x[f]) ? ' hot' : '') }] : []),
      x => ({ label: x.ch, sub: x.val ?? '', cls: x === ex ? 'ex' : path.includes(x) ? 'cmp' : '' })),
    strips: [{ name: 'queue', items: (queue ?? []).map(label => ({ label })) }, { name: 'returned', items: results.map(label => ({ label })) }],
  });
  const count = () => `The trie has ${n} ${n === 1 ? 'key' : 'keys'}.`;
  const turn = (c, x) => { t.count('characters compared'); return c < x.ch ? 'left' : c > x.ch ? 'right' : 'mid'; };
  const say = (c, x, side) => side === 'mid' ? `${quote(c)} matches, so go down the middle.` : `${quote(c)} is ${side === 'left' ? 'less' : 'greater'} than ${quote(x.ch)}, so go ${side}.`;
  const has = key => { let x = root, d = 0; while (x) { if (key[d] < x.ch) x = x.left; else if (key[d] > x.ch) x = x.right; else if (d < key.length - 1) { x = x.mid; d++; } else return x.val !== null; } return false; };

  function get(x, key, d) {
    if (!x) { t.step('get.null', 'There is no node here, so no key goes this way.'); return null; }
    path.push(x);
    const c = key[d], side = turn(c, x);
    if (side === 'mid' && d === key.length - 1) { t.step('get.hit', `${quote(c)} matches, and it is the last character of ${W(key)}. This is its node.`, { ex: x }); return x; }
    const e = side === 'mid' ? d + 1 : d;
    return t.call('get.' + side, { fn: 'get', vars: { key, d: e }, enter: say(c, x, side) }, () => get(link(side)(x), key, e));
  }

  function put(x, key, val, d, set) {
    const c = key[d];
    if (!x) {
      x = make(c);
      set(x);
      path.push(x);
      t.step('put.new', `There is no node here, so make one for ${quote(c)}.`, { ex: x });
    } else path.push(x);
    const side = turn(c, x);
    if (side === 'mid' && d === key.length - 1) {
      const old = x.val;
      x.val = val;
      t.step('put.val', `${quote(c)} is the last character of ${W(key)}, so its value, ${val}, goes here.${old === null ? '' : ` It replaces ${old}.`}`, { ex: x });
      return;
    }
    const e = side === 'mid' ? d + 1 : d;
    t.call('put.' + side, { fn: 'put', vars: { key, val, d: e }, enter: say(c, x, side) }, () => put(x[side], key, val, e, y => { x[side] = y; }));
  }

  function collect(x, prefix) { // x is not null: this page skips the other calls
    path.push(x);
    t.count('nodes visited');
    const go = (side, p) => { if (x[side]) { t.call('col.' + side, { fn: 'collect', vars: { prefix: p }, enter: side === 'mid' ? `Go down the middle, with ${W(p)} as the prefix.` : `Go ${side}, where the ${side === 'left' ? 'smaller' : 'larger'} characters are.` }, () => collect(x[side], p)); path.pop(); } };
    go('left', prefix);
    if (x.val !== null) queue.push(prefix + x.ch);
    t.step('col.val', x.val === null ? `No key ends here. ${W(prefix + x.ch)} is only the start of longer ones.` : `${W(prefix + x.ch)} is a key, so add it to the queue.`, { ex: x });
    go('mid', prefix + x.ch);
    go('right', prefix);
  }

  for (const { op, args: [key, val] } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    path = [];
    queue = null;
    t.call(null, { fn: op, vars: op === 'put' ? { key, val } : { [{ keysWithPrefix: 'prefix', longestPrefixOf: 'query' }[op] ?? 'key']: key } }, () => {
      if (op === 'put') {
        const old = has(key);
        if (!old) n++;
        t.step(old ? 'put0.has' : 'put0.n', old ? `${W(key)} is already in the trie, so only its value will change.` : `${W(key)} is a new key, so count it. That makes ${n}.`);
        t.call('put0.root', { fn: 'put', vars: { key, val, d: 0 }, enter: `Put ${W(key)} into the trie, with value ${val}. Start at the root.`, after: () => [count(), {}] }, () => put(root, key, val, 0, x => { root = x; }));
      } else if (op === 'get') {
        const x = t.call('get0.root', { fn: 'get', vars: { key, d: 0 }, enter: `Look for ${W(key)}. Start at the root.` }, () => get(root, key, 0));
        results.push(x?.val ?? 'null');
        t.step(x ? 'get0.return' : 'get0.null', !x ? `${W(key)} is not in the trie.` : x.val === null ? `There is a node, but it has no value. ${W(key)} is only the start of longer keys.` : `The value of ${W(key)} is ${x.val}.`, { ex: x });
      } else if (op === 'keysWithPrefix') {
        queue = [];
        const x = t.call('kwp.get', { fn: 'get', vars: { key, d: 0 }, enter: `Find the node that ${W(key)} leads to.` }, () => get(root, key, 0));
        if (x) {
          if (x.val !== null) queue.push(key);
          t.step('kwp.self', x.val !== null ? `${W(key)} is a key itself, so add it to the queue.` : `${W(key)} is not a key itself.`, { ex: x });
          if (x.mid) {
            t.call('kwp.collect', { helper: 'collect', fn: 'collect', vars: { prefix: key }, enter: 'Collect every key below its middle link.' }, () => collect(x.mid, key));
            path.pop();
          }
        }
        results.push(queue.length ? queue.join(' ') : 'none');
        t.step(x ? 'kwp.return' : 'kwp.none', queue.length ? `${queue.length} ${queue.length === 1 ? 'key begins' : 'keys begin'} with ${W(key)}: ${queue.join(', ')}.` : `No key begins with ${W(key)}.`);
      } else {
        let length = 0, i = 0, x = root;
        t.set({ length, i });
        t.step('lpo.root', `Look for the longest key that ${W(key)} begins with. Start at the root.`);
        while (x && i < key.length) {
          const c = key[i], side = turn(c, x), hit = side === 'mid' && x.val !== null;
          path.push(x);
          if (side === 'mid') i++;
          if (hit) length = i;
          t.set({ length, i });
          t.step(hit ? 'lpo.val' : 'lpo.' + side, hit ? `${quote(c)} matches, and ${W(key.slice(0, i))} is a key. The longest one so far has length ${i}. Then go down the middle.` : say(c, x, side), { ex: x });
          x = x[side];
        }
        t.step('lpo.while', x ? 'The whole query has been used.' : 'There is no node here, so no key goes on this way.');
        results.push(length ? key.slice(0, length) : 'null');
        t.step(length ? 'lpo.return' : 'lpo.null', length ? `The longest key at the start of ${W(key)} is ${W(key.slice(0, length))}.` : `No key is the beginning of ${W(key)}.`);
      }
    });
  }
}

const names = ['put', 'get', 'keysWithPrefix', 'longestPrefixOf'];
export default {
  title: 'Ternary search trie',
  source: 'https://algs4.cs.princeton.edu/52trie/TST.java.html',
  section: 'https://algs4.cs.princeton.edu/52trie/',
  file: '52trie/TST.java',
  java, pseudo, help, run,
  parse: text => parseTrieOps(text, names),
  actions: lineActions(trieOps(names)),
  helpers: { collect: true },
  views: { Trie: [trieView(), stripView()] },
  legend: [['', 'character, and value'], ['cmp', 'on the path'], ['ex', 'current'], ['red', 'smaller'], ['blue', 'larger']],
  input: trieInput(''),
  demos: [
    { name: 'Textbook', text: putAll(shells) },
    { name: 'Autocomplete', text: `trie ${shells}\nkeysWithPrefix sh\nkeysWithPrefix se\nkeysWithPrefix t\nkeysWithPrefix x` },
    { name: 'Search hits and misses', text: `trie ${shells}\nget shells\nget shell\nget shoot\nget sea` },
    { name: 'Longest key at the start of a string', text: `trie ${shells}\nlongestPrefixOf shellsort\nlongestPrefixOf seabed\nlongestPrefixOf quick` },
    { name: 'Keys in order (tall)', text: putAll('ant bee cat dog elk fox') },
    { name: 'The same keys, middle ones first', text: putAll('dog bee fox ant cat elk') },
    { name: 'Random operations', text: () => randomTrie(['keysWithPrefix', 'longestPrefixOf']) },
  ],
  notes: {
    title: 'Ternary search trie (TST) symbol table',
    about: 'Stores strings with values. Each node has one character and three links: to smaller characters, to larger ones, and to the next position in the key. Keys that begin the same way share nodes.',
    facts: [
      ['get, put', 'About L + ln n character compares for a key of length L among n keys, if they were added in random order.'],
      ['Extra memory', 'Three links for every node.'],
    ],
    watch: [
      'Only a middle link uses up a character of the key. After going left or right, the search still looks for the same one.',
      'The middle links make it a trie. The left and right links are a small binary search tree for each position.',
      'As in any binary search tree, the shape depends on the order in which the keys were added. Compare the two demos with the same keys.',
      'An R-way trie finds each character in one step, but needs 256 links in every node. This one needs only three.',
      'A binary search tree compares whole keys at every node. Here each compare looks at one character.',
      '3-way string quicksort makes the same choices: its smaller, equal and larger parts are the three links.',
    ],
  },
};
