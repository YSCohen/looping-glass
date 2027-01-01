import { drawTrie, parseTrieOps, trieOps, trieInput, quote, shells, putAll, randomTrie } from '../tries.js';
import { lineActions } from '../actions.js';
import { trieView } from '../views/trie.js';
import { stripView } from '../views/strip.js';

const java = `
public Value get(String key) { //@get0
    if (key == null) throw new IllegalArgumentException("argument to get() is null"); //@get0.check
    Node x = get(root, key, 0); //@get0.root
    if (x == null) return null; //@get0.null
    return (Value) x.val; //@get0.return
}

private Node get(Node x, String key, int d) { //@get
    if (x == null) return null; //@get.null
    if (d == key.length()) return x; //@get.hit
    char c = key.charAt(d); //@get.char
    return get(x.next[c], key, d+1); //@get.next
}

public void put(String key, Value val) { //@put0
    if (key == null) throw new IllegalArgumentException("first argument to put() is null"); //@put0.check
    if (val == null) delete(key); //@put0.null
    else root = put(root, key, val, 0); //@put0.root
}

private Node put(Node x, String key, Value val, int d) { //@put
    if (x == null) x = new Node(); //@put.new
    if (d == key.length()) { //@put.end
        if (x.val == null) n++; //@put.n
        x.val = val; //@put.val
        return x; //@put.done
    }
    char c = key.charAt(d); //@put.char
    x.next[c] = put(x.next[c], key, val, d+1); //@put.next
    return x; //@put.return
}

public Iterable<String> keysWithPrefix(String prefix) { //@kwp
    Queue<String> results = new Queue<String>(); //@kwp.new
    Node x = get(root, prefix, 0); //@kwp.get
    collect(x, new StringBuilder(prefix), results); //@kwp.collect
    return results; //@kwp.return
}

private void collect(Node x, StringBuilder prefix, Queue<String> results) { //@col
    if (x == null) return; //@col.null
    if (x.val != null) results.enqueue(prefix.toString()); //@col.val
    for (char c = 0; c < R; c++) { //@col.for
        prefix.append(c); //@col.char
        collect(x.next[c], prefix, results); //@col.next
        prefix.deleteCharAt(prefix.length() - 1); //@col.back
    }
}

public String longestPrefixOf(String query) { //@lpo
    if (query == null) throw new IllegalArgumentException("argument to longestPrefixOf() is null"); //@lpo.check
    int length = longestPrefixOf(root, query, 0, -1); //@lpo.root
    if (length == -1) return null; //@lpo.null
    else return query.substring(0, length); //@lpo.return
}

// returns the length of the longest string key in the subtrie
// rooted at x that is a prefix of the query string,
// assuming the first d character match and we have already
// found a prefix match of given length (-1 if no such match)
private int longestPrefixOf(Node x, String query, int d, int length) { //@lp
    if (x == null) return length; //@lp.null
    if (x.val != null) length = d; //@lp.val
    if (d == query.length()) return length; //@lp.end
    char c = query.charAt(d); //@lp.char
    return longestPrefixOf(x.next[c], query, d+1, length); //@lp.next
}

public void delete(String key) { //@del0
    if (key == null) throw new IllegalArgumentException("argument to delete() is null"); //@del0.check
    root = delete(root, key, 0); //@del0.root
}

private Node delete(Node x, String key, int d) { //@del
    if (x == null) return null; //@del.null
    if (d == key.length()) { //@del.end
        if (x.val != null) n--; //@del.n
        x.val = null; //@del.val
    }
    else {
        char c = key.charAt(d); //@del.char
        x.next[c] = delete(x.next[c], key, d+1); //@del.next
    }

    // remove subtrie rooted at x if it is completely empty
    if (x.val != null) return x; //@del.keep
    for (int c = 0; c < R; c++) //@del.for
        if (x.next[c] != null) //@del.link
            return x; //@del.has
    return null; //@del.gone
}
`;
const pseudo = `
get(key): //@get0
    x ← get(root, key, 0) //@get0.root
    if x is null: return null //@get0.null
    return the value in x //@get0.return

get(x, key, d): //@get
    if x is null: return null //@get.null
    if d = length of key: return x //@get.hit
    c ← character d of key //@get.char
    return get(x.next[c], key, d+1) //@get.next

put(key, val): //@put0
    root ← put(root, key, val, 0) //@put0.root

put(x, key, val, d): //@put
    if x is null: x ← new node //@put.new
    if d = length of key: //@put.end
        x.val ← val //@put.val
        return x //@put.done
    c ← character d of key //@put.char
    x.next[c] ← put(x.next[c], key, val, d+1) //@put.next
    return x //@put.return

keysWithPrefix(prefix): //@kwp
    results ← empty queue //@kwp.new
    x ← get(root, prefix, 0) //@kwp.get
    collect(x, prefix, results) //@kwp.collect
    return results //@kwp.return

collect(x, prefix, results): //@col
    if x is null: stop //@col.null
    if x has a value: add prefix to results //@col.val
    for each character c: //@col.for
        collect(x.next[c], prefix + c, results) //@col.next

longestPrefixOf(query): //@lpo
    length ← longestPrefixOf(root, query, 0, -1) //@lpo.root
    if length = -1: return null //@lpo.null
    return the first length characters of query //@lpo.return

longestPrefixOf(x, query, d, length): //@lp
    if x is null: return length //@lp.null
    if x has a value: length ← d //@lp.val
    if d = length of query: return length //@lp.end
    c ← character d of query //@lp.char
    return longestPrefixOf(x.next[c], query, d+1, length) //@lp.next

delete(key): //@del0
    root ← delete(root, key, 0) //@del0.root

delete(x, key, d): //@del
    if x is null: return null //@del.null
    if d = length of key: //@del.end
        x.val ← null //@del.val
    otherwise:
        c ← character d of key //@del.char
        x.next[c] ← delete(x.next[c], key, d+1) //@del.next
    if x has a value: return x //@del.keep
    if x has a link that is not null: return x //@del.has
    return null //@del.gone
`;
const help = {
  'get0': 'Returns the value of the key, or null if it is not there.',
  'get0.check': 'A key can\'t be null.',
  'get0.root': 'Look for the node that the key leads to.',
  'get0.null': 'The path ended too early.',
  'get0.return': 'The node may exist only because longer keys go through it. Then its value is null.',
  'get': 'Returns the node that the key leads to, starting from `x`. The first `d` characters have been used.',
  'get.null': 'No key continues this way.',
  'get.hit': 'All the characters have been used, so this is the node.',
  'get.char': 'The next character of the key.',
  'get.next': 'Follow the link of that character.',
  'put0': 'Adds a key with a value, or changes the value of a key.',
  'put0.check': 'A key can\'t be null.',
  'put0.null': 'Putting null means deleting the key.',
  'put0.root': 'Start at the root.',
  'put': 'Puts the key into the trie below `x`. The first `d` characters have been used.',
  'put.new': 'The path ends here, so make a node. It starts with 256 null links.',
  'put.end': 'All the characters have been used.',
  'put.n': 'It is a new key, so count it.',
  'put.val': 'The value is stored in the node where the key ends.',
  'put.done': 'Give this node back to the caller.',
  'put.char': 'The next character of the key.',
  'put.next': 'Follow the link of that character. The link is set again, because there may be a new node.',
  'put.return': 'The link that led here stays the same.',
  'kwp': 'Returns all the keys that begin with the prefix, in order. This is what autocomplete needs.',
  'kwp.new': 'The keys that have been found.',
  'kwp.get': 'Find the node that the prefix leads to.',
  'kwp.collect': 'Every key that begins with the prefix is in the trie below that node.',
  'kwp.return': 'The keys come out in alphabetical order.',
  'col': 'Collects all the keys in the trie below `x`. The characters on the way to `x` are in `prefix`.',
  'col.null': 'There are no keys here.',
  'col.val': 'A node with a value is the end of a key.',
  'col.for': 'Try all 256 characters in order.',
  'col.char': 'Add the character to the prefix.',
  'col.next': 'Collect everything below that link.',
  'col.back': 'Take the character off again.',
  'lpo': 'Returns the longest key that the query begins with, or null.',
  'lpo.check': 'The query can\'t be null.',
  'lpo.root': 'Start at the root. −1 means that no key has been found yet.',
  'lpo.null': 'No key is the beginning of the query.',
  'lpo.return': 'Cut the query off where the longest key ends.',
  'lp': 'Follows the query down from `x`, and remembers how long the last key was.',
  'lp.null': 'The path ends here, so the last key found is the longest.',
  'lp.val': 'A key ends here, and it is longer than any before it.',
  'lp.end': 'The whole query has been used.',
  'lp.char': 'The next character of the query.',
  'lp.next': 'Follow the link of that character.',
  'del0': 'Deletes a key and its value.',
  'del0.check': 'A key can\'t be null.',
  'del0.root': 'Start at the root.',
  'del': 'Deletes the key from the trie below `x`. The first `d` characters have been used.',
  'del.null': 'The key is not in the trie.',
  'del.end': 'All the characters have been used.',
  'del.n': 'If it was a key, there is one less.',
  'del.val': 'Without a value, this is no longer the end of a key.',
  'del.char': 'The next character of the key.',
  'del.next': 'Follow the link of that character. The link becomes null if the node below is removed.',
  'del.keep': 'Another key ends here, so the node has to stay.',
  'del.for': 'Look at all 256 links.',
  'del.link': 'A link that is not null means that a longer key goes through here.',
  'del.has': 'The node has to stay.',
  'del.gone': 'The node has no value and no links, so nothing needs it any more.',
};

const W = s => '`' + s + '`';

function run({ start, ops }, t) {
  let id = 0, root = null, n = 0, phase = '', path = [], queue = null;
  const results = [], make = ch => ({ id: id++, ch, val: null, next: new Map() });
  const kids = x => [...x.next.values()].sort((a, b) => a.ch < b.ch ? -1 : 1);
  start.forEach((key, i) => {
    let x = root ??= make('');
    for (const c of key) { if (!x.next.has(c)) x.next.set(c, make(c)); x = x.next.get(c); }
    if (x.val === null) n++;
    x.val = String(i);
  });
  t.snapshot = ({ ex } = {}) => ({
    phase, results: [...results],
    trie: drawTrie(root ? [root] : [], x => kids(x).map(k => ({ node: k, cls: path.includes(k) ? 'hot' : '' })),
      x => ({ label: x.ch, sub: x.val ?? '', cls: x === ex ? 'ex' : path.includes(x) ? 'cmp' : '' })),
    strips: [{ name: 'results', items: (queue ?? []).map(label => ({ label })) }, { name: 'returned', items: results.map(label => ({ label })) }],
  });
  const count = () => `The trie has ${n} ${n === 1 ? 'key' : 'keys'}.`;
  const here = () => path.at(-1), enter = x => { path.push(x); };
  const down = (key, d) => `Character ${d} is ${quote(key[d])}. ${here().next.has(key[d]) ? 'Follow its link.' : 'It has no link here.'}`;

  function get(x, key, d) {
    if (!x) { t.step('get.null', 'There is no node here, so no key goes this way.'); return null; }
    enter(x);
    if (d === key.length) { t.step('get.hit', `All the characters of ${W(key)} have been used, so this is its node.`, { ex: x }); return x; }
    return t.call('get.next', { fn: 'get', vars: { key, d: d + 1 }, enter: down(key, d) }, () => get(x.next.get(key[d]), key, d + 1));
  }

  function put(x, ch, key, val, d, link) {
    if (!x) {
      x = make(ch);
      link(x);
      enter(x);
      t.step('put.new', d ? `There is no node here, so make one. The link that leads to it stands for ${quote(ch)}.` : 'The trie is empty, so make a root.', { ex: x });
    } else enter(x);
    if (d === key.length) {
      const old = x.val;
      if (old === null) n++;
      x.val = val;
      t.step('put.val', `All the characters of ${W(key)} have been used, so its value, ${val}, goes here.${old === null ? '' : ` It replaces ${old}.`}`, { ex: x });
      return;
    }
    t.call('put.next', { fn: 'put', vars: { key, val, d: d + 1 }, enter: down(key, d) }, () => put(x.next.get(key[d]), key[d], key, val, d + 1, y => x.next.set(key[d], y)));
  }

  function collect(x, prefix) {
    if (!x) { t.step('col.null', 'There is no such node, so there is nothing to collect.'); return; }
    if (!path.includes(x)) enter(x);
    t.count('nodes visited');
    if (x.val !== null) queue.push(prefix);
    const below = kids(x);
    t.step('col.val', `${x.val !== null ? `${W(prefix)} is a key, so add it to the results.` : prefix ? `No key ends here. ${W(prefix)} is only the start of longer ones.` : 'No key ends here.'}${below.length ? '' : ' There are no links to follow, so go back.'}`, { ex: x });
    for (const y of below) {
      t.call('col.next', { fn: 'collect', vars: { prefix: prefix + y.ch }, enter: `Follow the link for ${quote(y.ch)}. (This page skips the empty links.)` }, () => collect(y, prefix + y.ch));
      path.pop();
    }
  }

  function longest(x, query, d, length) {
    if (!x) { t.step('lp.null', `There is no node here. ${length < 0 ? 'No key has been found on the way.' : `The last key on the way had length ${length}.`}`); return length; }
    enter(x);
    if (x.val !== null) {
      length = d;
      t.set({ length });
      t.step('lp.val', `${W(query.slice(0, d))} is a key, so the longest one so far has length ${d}.`, { ex: x });
    }
    if (d === query.length) { t.step('lp.end', 'The whole query has been used.', { ex: x }); return length; }
    return t.call('lp.next', { fn: 'longestPrefixOf', vars: { query, d: d + 1, length }, enter: down(query, d) }, () => longest(x.next.get(query[d]), query, d + 1, length));
  }

  function del(x, key, d) {
    if (!x) { t.step('del.null', `There is no node here, so ${W(key)} is not in the trie.`); return null; }
    enter(x);
    if (d === key.length) {
      const old = x.val;
      if (old !== null) n--;
      x.val = null;
      t.step('del.val', old === null ? `This is where ${W(key)} would end, but it has no value, so it is not a key.` : `All the characters of ${W(key)} have been used. Remove its value.`, { ex: x });
    } else {
      const c = key[d], before = x.next.get(c);
      const y = t.call('del.next', { fn: 'delete', vars: { key, d: d + 1 }, enter: down(key, d) }, () => del(before, key, d + 1));
      if (before) path.pop();
      if (!y) x.next.delete(c);
    }
    if (x.val !== null) { t.step('del.keep', 'Another key ends at this node, so it stays.', { ex: x }); return x; }
    if (x.next.size) { t.step('del.has', `This node has a link for ${quote(kids(x)[0].ch)}, so it stays.`, { ex: x }); return x; }
    t.step('del.gone', 'This node has no value and no links left, so remove it.', { ex: x });
    return null;
  }

  for (const { op, args: [key, val] } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    path = [];
    queue = null;
    t.call(null, { fn: op, vars: op === 'put' ? { key, val } : { [{ keysWithPrefix: 'prefix', longestPrefixOf: 'query' }[op] ?? 'key']: key } }, () => {
      if (op === 'put') {
        t.call('put0.root', { fn: 'put', vars: { key, val, d: 0 }, enter: `Put ${W(key)} into the trie, with value ${val}. Start at the root.`, after: () => [count(), {}] }, () => put(root, '', key, val, 0, x => { root = x; }));
      } else if (op === 'get') {
        const x = t.call('get0.root', { fn: 'get', vars: { key, d: 0 }, enter: `Look for ${W(key)}. Start at the root.` }, () => get(root, key, 0));
        results.push(x?.val ?? 'null');
        t.step(x ? 'get0.return' : 'get0.null', !x ? `${W(key)} is not in the trie.` : x.val === null ? `There is a node, but it has no value. ${W(key)} is only the start of longer keys.` : `The value of ${W(key)} is ${x.val}.`, { ex: x });
      } else if (op === 'delete') {
        root = t.call('del0.root', { fn: 'delete', vars: { key, d: 0 }, enter: `Delete ${W(key)}. Start at the root.` }, () => del(root, key, 0));
        path = [];
        t.step('del0.root', count());
      } else if (op === 'keysWithPrefix') {
        queue = [];
        const x = t.call('kwp.get', { fn: 'get', vars: { key, d: 0 }, enter: `Find the node that ${W(key)} leads to.` }, () => get(root, key, 0));
        t.call('kwp.collect', { helper: 'collect', fn: 'collect', vars: { prefix: key }, enter: `Collect every key ${x ? 'from there on down' : 'below it'}.` }, () => collect(x, key));
        results.push(queue.length ? queue.join(' ') : 'none');
        t.step('kwp.return', queue.length ? `${queue.length} ${queue.length === 1 ? 'key begins' : 'keys begin'} with ${W(key)}: ${queue.join(', ')}.` : `No key begins with ${W(key)}.`);
      } else {
        const length = t.call('lpo.root', { fn: 'longestPrefixOf', vars: { query: key, d: 0, length: -1 }, enter: `Look for the longest key that ${W(key)} begins with. Start at the root.` }, () => longest(root, key, 0, -1));
        t.set({ length });
        results.push(length < 0 ? 'null' : key.slice(0, length));
        t.step(length < 0 ? 'lpo.null' : 'lpo.return', length < 0 ? `No key is the beginning of ${W(key)}.` : `The longest key at the start of ${W(key)} is ${W(key.slice(0, length))}.`);
      }
    });
  }
}

const names = ['put', 'get', 'delete', 'keysWithPrefix', 'longestPrefixOf'];
export default {
  title: 'R-way trie',
  source: 'https://algs4.cs.princeton.edu/52trie/TrieST.java.html',
  section: 'https://algs4.cs.princeton.edu/52trie/',
  file: '52trie/TrieST.java',
  java, pseudo, help, run,
  parse: text => parseTrieOps(text, names),
  actions: lineActions(trieOps(names)),
  helpers: { collect: true },
  views: { Trie: [trieView(), stripView()] },
  legend: [['', 'character of the link above, and value'], ['cmp', 'on the path'], ['ex', 'current']],
  input: trieInput('delete with a key, '),
  demos: [
    { name: 'Textbook', text: putAll(shells) },
    { name: 'Autocomplete', text: `trie ${shells}\nkeysWithPrefix sh\nkeysWithPrefix se\nkeysWithPrefix t\nkeysWithPrefix x` },
    { name: 'Search hits and misses', text: `trie ${shells}\nget shells\nget shell\nget shoot\nget sea` },
    { name: 'Longest key at the start of a string', text: `trie ${shells}\nlongestPrefixOf shellsort\nlongestPrefixOf seabed\nlongestPrefixOf shelter\nlongestPrefixOf quick` },
    { name: 'Deleting', text: 'trie she shells shore sea\ndelete shells\ndelete she\ndelete sh\ndelete sea' },
    { name: 'One key inside another', text: 'put a 1\nput ab 2\nput abc 3\nput abcd 4\ndelete ab\nkeysWithPrefix a' },
    { name: 'Random operations', text: () => randomTrie(['keysWithPrefix', 'longestPrefixOf', 'delete']) },
  ],
  notes: {
    title: 'R-way trie symbol table',
    about: 'Stores strings with values. Every link stands for one character, so a key is spelled out by the path that leads to its value. Keys that begin the same way share the start of their path.',
    facts: [
      ['get, put', 'O(L) for a key of length L, no matter how many keys there are. A search for a missing key usually ends after a few characters.'],
      ['Extra memory', 'Every node has 256 links, and most of them are null. That can be far too much for long keys.'],
    ],
    watch: [
      'The nodes don\'t store any characters. Which link was followed is what tells the character. The picture writes it in the node below.',
      'Having a node is not enough. A string is a key only if its node has a value.',
      'All the keys with the same prefix are in one part of the trie. That is why autocomplete doesn\'t have to look at the others.',
      'A hash table finds a key about as fast, but it can\'t list the keys with a prefix or find the longest one at the start of a string.',
      'A ternary search trie has only three links in each node. It takes a few more steps, but much less memory.',
    ],
  },
};
