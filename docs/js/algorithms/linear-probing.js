import { lineActions } from '../actions.js';
import { arrayView } from '../views/array.js';
import { tableView } from '../views/table.js';

const java = `
// hash function for keys - returns value between 0 and m-1
// uses the bit-mixing function from Java 7's HashMap
private int hash(Key key) { //@hash
    int h = key.hashCode(); //@hash.code
    h ^= (h >>> 20) ^ (h >>> 12); //@hash.mix1
    h ^= (h >>> 7) ^ (h >>> 4); //@hash.mix2
    return Math.floorMod(h, m); //@hash.ret
}

public void put(Key key, Value val) { //@put
    if (key == null) throw new IllegalArgumentException("first argument to put() is null");

    if (val == null) { //@put.null
        delete(key); //@put.delete
        return;
    }

    // double the table size if inserting a new key would exceed 50% occupancy
    if (n >= m/2 && !contains(key)) resize(2*m); //@put.resize

    // insert the key-value pair
    int i; //@put.i
    for (i = hash(key); keys[i] != null; i = (i + 1) % m) { //@put.for
        if (keys[i].equals(key)) { //@put.if
            vals[i] = val; //@put.update
            return; //@put.return
        }
    }
    keys[i] = key; //@put.key
    vals[i] = val; //@put.val
    n++; //@put.n
}

public Value get(Key key) { //@get
    if (key == null) throw new IllegalArgumentException("argument to get() is null");
    for (int i = hash(key); keys[i] != null; i = (i + 1) % m) //@get.for
        if (keys[i].equals(key)) //@get.if
            return vals[i]; //@get.hit
    return null; //@get.miss
}

public boolean contains(Key key) { //@has
    if (key == null) throw new IllegalArgumentException("argument to contains() is null");
    return get(key) != null; //@has.ret
}

public void delete(Key key) { //@del
    if (key == null) throw new IllegalArgumentException("argument to delete() is null");
    if (!contains(key)) return; //@del.has

    // find position i of key
    int i = hash(key); //@del.hash
    while (!key.equals(keys[i])) { //@del.find
        i = (i + 1) % m; //@del.next
    }

    // delete key and associated value
    keys[i] = null; //@del.key
    vals[i] = null; //@del.val

    // rehash all keys in same cluster
    i = (i + 1) % m; //@del.after
    while (keys[i] != null) { //@del.while
        // delete keys[i] and vals[i] and reinsert
        Key   keyToRehash = keys[i]; //@del.saveKey
        Value valToRehash = vals[i]; //@del.saveVal
        keys[i] = null; //@del.outKey
        vals[i] = null; //@del.outVal
        n--; //@del.outN
        put(keyToRehash, valToRehash); //@del.put
        i = (i + 1) % m; //@del.step
    }

    n--; //@del.n

    // halves size of array if it's 12.5% full or less
    if (n > 0 && n <= m/8) resize(m/2); //@del.resize

    assert check(); //@del.end
}

// resizes the hash table to the given capacity by re-hashing all of the keys
private void resize(int capacity) { //@resize
    LinearProbingHashST<Key, Value> temp = new LinearProbingHashST<Key, Value>(capacity); //@resize.temp
    for (int i = 0; i < m; i++) { //@resize.for
        if (keys[i] != null) { //@resize.if
            temp.put(keys[i], vals[i]); //@resize.put
        }
    }
    keys = temp.keys; //@resize.keys
    vals = temp.vals; //@resize.vals
    m    = temp.m; //@resize.m
}
`;

const pseudo = `
// a slot between 0 and m-1 for the key
hash(key): //@hash
    h ← hash code of key //@hash.code
    mix the high bits of h into the low bits //@hash.mix1
    mix them once more //@hash.mix2
    return the remainder of h divided by m //@hash.ret

put(key, val): //@put
    // double the table if a new key would fill more than half
    if n ≥ m/2 and not contains(key): resize(2m) //@put.resize

    // insert the key-value pair
    for i from hash(key), wrapping around, while keys[i] is not empty: //@put.for
        if keys[i] = key: //@put.if
            vals[i] ← val //@put.update
            stop //@put.return
    keys[i] ← key //@put.key
    vals[i] ← val //@put.val
    n ← n + 1 //@put.n

get(key): //@get
    for i from hash(key), wrapping around, while keys[i] is not empty: //@get.for
        if keys[i] = key: //@get.if
            return vals[i] //@get.hit
    return nothing //@get.miss

contains(key): //@has
    return whether get(key) finds something //@has.ret

delete(key): //@del
    if not contains(key): stop //@del.has

    // find position i of key
    i ← hash(key) //@del.hash
    while keys[i] is not key: //@del.find
        i ← next slot //@del.next

    // delete the key and its value
    empty slot i //@del.key

    // put back all the keys after it in the same cluster
    i ← next slot //@del.after
    while keys[i] is not empty: //@del.while
        take the key and value out of slot i //@del.outKey
        n ← n - 1 //@del.outN
        put them back in //@del.put
        i ← next slot //@del.step

    n ← n - 1 //@del.n

    // halve the table if it is at most 1/8 full
    if n > 0 and n ≤ m/8: resize(m/2) //@del.resize
    done //@del.end

resize(capacity): //@resize
    temp ← new empty table with that many slots //@resize.temp
    for i from 0 to m - 1: //@resize.for
        if keys[i] is not empty: //@resize.if
            temp.put(keys[i], vals[i]) //@resize.put
    use the arrays of temp from now on //@resize.keys
    m ← capacity //@resize.m
`;

const help = {
  'hash': 'Turns a key into a slot number.',
  'hash.code': "Java's own hash code for the key. It can be any int, even a negative one.",
  'hash.mix1': 'Only the lowest bits decide the slot when `m` is a power of 2, so mix the high bits into them.',
  'hash.mix2': 'Mix a second time, with smaller shifts.',
  'hash.ret': '`floorMod` gives a result from 0 to `m-1` even when `h` is negative. The `%` operator would not.',
  'put': 'Stores a value for a key. An old value is replaced.',
  'put.null': 'Storing null means deleting the key. This page always stores a value.',
  'put.delete': 'Not used on this page.',
  'put.resize': 'Keeping the table at most half full keeps the clusters short.',
  'put.i': '`i` is declared outside the loop because it is needed afterward.',
  'put.for': 'Start at the slot that the hash gives. While a slot is taken, try the next one. `% m` wraps around to 0 after the last slot.',
  'put.if': 'Is this the same key?',
  'put.update': 'The key is already in the table, so replace its value.',
  'put.return': 'Nothing was added, so `n` stays the same.',
  'put.key': 'The loop stopped at an empty slot, so the key goes here.',
  'put.val': 'The value goes in the same slot of the other array.',
  'put.n': 'There is one more key.',
  'get': 'Returns the value for a key, or null if it is not in the table.',
  'get.for': 'Search in the same order in which put would have tried the slots.',
  'get.if': 'Is this the key?',
  'get.hit': 'Search hit. The value is in the same slot of `vals[]`.',
  'get.miss': 'An empty slot means that the key is not in the table. If it were, `put` would have used this slot.',
  'has': 'Is the key in the table?',
  'has.ret': 'null means that the search failed.',
  'del': 'Removes a key and its value.',
  'del.has': 'There is nothing to do if the key is not there.',
  'del.hash': 'Find the key, starting where the hash says.',
  'del.find': 'The key is known to be in the table, so this loop always ends.',
  'del.next': 'Try the next slot, wrapping around at the end.',
  'del.key': 'Empty the slot. That leaves a hole, which would cut off later keys of the same cluster from a search.',
  'del.val': 'Clear the value too.',
  'del.after': 'Move on to the slot after the hole.',
  'del.while': 'The cluster ends at the next empty slot.',
  'del.saveKey': 'Remember the key.',
  'del.saveVal': 'Remember its value.',
  'del.outKey': 'Take it out of the table.',
  'del.outVal': 'Clear the value too.',
  'del.outN': '`put` will add 1 again.',
  'del.put': 'Insert it again. It may move into the hole, or go back to the same slot.',
  'del.step': 'Go on to the next slot of the cluster.',
  'del.n': 'Now count the deleted key itself.',
  'del.resize': 'Don\'t waste memory on a table that is almost empty.',
  'del.end': 'A sanity check, which only runs when Java assertions are turned on.',
  'resize': 'Moves everything to a table of a different size.',
  'resize.temp': 'A second, empty table.',
  'resize.for': 'Go through all the slots of the old table.',
  'resize.if': 'Skip the empty ones.',
  'resize.put': 'Every key has to be hashed again, because the slot depends on `m`. This page shows each of these calls as one step.',
  'resize.keys': 'Take over the arrays of the new table.',
  'resize.vals': 'The values too.',
  'resize.m': 'From now on, `hash` uses the new size.',
};

// Slot numbers that the textbook's trace gives for a table with 16 slots.
const given = { S: 6, E: 10, A: 4, R: 14, C: 5, H: 4, X: 15, M: 1, P: 14, L: 6 };

function hashCode(s) {
  let h = 0;
  for (const c of s) h = Math.imul(31, h) + c.charCodeAt(0) | 0;
  return h;
}
function mixed(s) {
  let h = hashCode(s), one;
  h ^= (h >>> 20) ^ (h >>> 12);
  one = h;
  h ^= (h >>> 7) ^ (h >>> 4);
  return [one, h];
}

function run(ops, t, { fixed }) {
  let m = fixed ? 16 : 4, n = 0, id = 0, keys = Array(m).fill(null), vals = Array(m).fill(null), temp = null, phase = '';
  const result = [], met = [];
  const slot = (key, size) => fixed && key in given ? given[key] : ((mixed(key)[1] % size) + size) % size;
  t.snapshot = ({ cmp = [], ex = [], ptr = {}, tex = [], key = null } = {}) => {
    const cls = keys.map((_, i) => ex.includes(i) ? 'ex' : cmp.includes(i) ? 'cmp' : '');
    return {
      a: [...keys], cls, ptr, phase, m, n, result: [...result],
      vals: { a: [...vals], cls, ptr: {} },
      temp: temp && { a: [...temp], cls: temp.map((_, i) => tex.includes(i) ? 'ex' : ''), ptr: {} },
      table: { cols: met.length ? [...met] : ['key'], rows: [{ name: 'hash', cells: met.length ? met.map(k => slot(k, m)) : [''], cls: met.map(k => k === key ? 'ex' : '') }] },
    };
  };
  const K = i => '`' + keys[i].k + '`';

  const hash = (line, key) => {
    if (!met.includes(key)) met.push(key);
    return t.call(line, {
      helper: 'hash', fn: 'hash', vars: { key }, always: true, enter: `Find the slot for \`${key}\`.`, marks: { key },
      after: i => { t.set({ i }); return [`\`${key}\` hashes to slot ${i}${fixed && key in given ? ', as in the textbook' : ''}.`, { cmp: [i], ptr: { i }, key }]; },
    }, () => {
      const i = slot(key, m), [one, two] = mixed(key);
      if (fixed && key in given) { t.step('hash.ret', `This demo uses the slot from the textbook, ${i}. The real code would compute one.`, { key }); return i; }
      t.set({ h: hashCode(key) });
      t.step('hash.code', `The hash code of \`${key}\` is ${hashCode(key)}.`, { key });
      t.set({ h: one });
      t.step('hash.mix1', `After the first mix, \`h\` is ${one}.`, { key });
      t.set({ h: two });
      t.step('hash.mix2', `After the second mix, \`h\` is ${two}.`, { key });
      t.step('hash.ret', `The remainder of ${two} divided by ${m} is ${i}.`, { key });
      return i;
    });
  };
  // Goes from slot to slot until it finds the key or an empty slot.
  const probe = (line, test, key) => {
    let i = hash(line, key);
    for (; keys[i]; i = (i + 1) % m) {
      t.set({ i });
      t.count('slots checked');
      if (keys[i].k === key) return [i, true];
      t.step(test, `Slot ${i} holds ${K(i)}, not \`${key}\`. Try the next slot${i === m - 1 ? ', which is slot 0 again' : ''}.`, { cmp: [i], ptr: { i }, key });
    }
    t.set({ i });
    t.count('slots checked');
    return [i, false];
  };
  const find = (key, asked) => {
    const [i, hit] = probe('get.for', 'get.if', key), marks = { cmp: [i], ptr: { i }, key };
    const v = hit ? vals[i].k : null;
    if (asked) result.push(v);
    t.step(hit ? 'get.hit' : 'get.miss', hit ? `Slot ${i} holds \`${key}\`, so return its value, ${v}.` : `Slot ${i} is empty, so \`${key}\` is not in the table.`, marks);
    return v;
  };
  const contains = (line, key, after) => t.call(line, {
    helper: 'contains', fn: 'contains', vars: { key }, always: true, enter: `Is \`${key}\` in the table?`, marks: { key },
    after: r => [after(r), { key }],
  }, () => {
    const v = t.call('has.ret', { fn: 'get', vars: { key } }, () => find(key));
    t.step('has.ret', `Return ${v !== null}.`, { key });
    return v !== null;
  });
  const resize = (line, capacity, why) => t.call(line, {
    helper: 'resize', fn: 'resize', vars: { capacity }, enter: `${why} Resize it to ${capacity} slots.`,
    after: () => [`${why} Resize it to ${capacity} slots, and put every key in again.`, { ex: [...keys.keys()].filter(i => keys[i]) }],
  }, () => {
    temp = Array(capacity).fill(null);
    const tempVals = Array(capacity).fill(null);
    t.step('resize.temp', `Create an empty table with ${capacity} slots.`);
    for (let i = 0; i < m; i++) if (keys[i]) {
      const home = slot(keys[i].k, capacity);
      let j = home;
      while (temp[j]) j = (j + 1) % capacity;
      temp[j] = keys[i];
      tempVals[j] = vals[i];
      t.set({ i });
      t.step('resize.put', `With ${capacity} slots, ${K(i)} hashes to ${home}${j === home ? '' : `, which is taken, so it ends up in slot ${j}`}.`, { cmp: [i], ptr: { i }, tex: [j] });
    }
    [keys, vals, m, temp] = [temp, tempVals, capacity, null];
    t.set({ i: undefined });
    t.step('resize.m', `The new table takes over. \`m\` is now ${m}.`);
  });

  function insert(it, val) {
    const key = it.k;
    if (n >= m >> 1) {
      if (fixed) t.step('put.resize', 'The table is at least half full. The real code would double it here if the key is new, but the textbook\'s example keeps 16 slots, and so does this version.');
      else if (!contains('put.resize', key, r => r ? `The table is half full, but \`${key}\` is already in it, so it does not have to grow.` : `The table is half full, and \`${key}\` is new, so the table has to grow.`)) resize('put.resize', 2 * m, `${n} of ${m} slots are taken.`);
    }
    const [i, hit] = probe('put.for', 'put.if', key), marks = { ex: [i], ptr: { i }, key };
    if (hit) {
      const old = vals[i].k;
      vals[i] = val;
      t.step('put.update', `Slot ${i} already holds \`${key}\`, so change its value from ${old} to ${val.k}.`, marks);
      t.step('put.return', `No key was added, so ${n} of ${m} slots are still taken.`);
      return i;
    }
    keys[i] = it;
    vals[i] = val;
    n++;
    t.step('put.key', `Slot ${i} is empty, so put \`${key}\` there, with value ${val.k}.`, marks);
    t.step('put.n', `${n} of ${m} slots are taken.`);
    return i;
  }

  const ops1 = {
    put: (key, val) => {
      insert({ id: id++, k: key }, { id: id++, k: val });
    },
    get: key => find(key, true),
    delete: key => {
      if (!contains('del.has', key, r => r ? `\`${key}\` is in the table, so go on.` : `\`${key}\` is not in the table, so there is nothing to delete.`)) { t.step('del.has', 'Nothing changes.'); return; }
      let i = hash('del.hash', key);
      while (keys[i].k !== key) {
        t.step('del.find', `Slot ${i} holds ${K(i)}, so try the next one.`, { cmp: [i], ptr: { i }, key });
        i = (i + 1) % m;
        t.set({ i });
      }
      keys[i] = vals[i] = null;
      t.step('del.key', `\`${key}\` is in slot ${i}. Remove it, which leaves a hole.`, { cmp: [i], ptr: { i } });
      const hole = i;
      for (i = (i + 1) % m; keys[i]; i = (i + 1) % m) {
        const it = keys[i], val = vals[i];
        t.set({ i });
        keys[i] = vals[i] = null;
        n--;
        t.set({ keyToRehash: it.k, valToRehash: val.k });
        t.step('del.outKey', `\`${it.k}\` is next in the cluster. Take it out of slot ${i}.`, { cmp: [i], ptr: { i } });
        t.call('del.put', {
          helper: 'put', fn: 'put', vars: { key: it.k, val: val.k },
          after: j => [`Put \`${it.k}\` back in. ${j === i ? `It goes back to slot ${i}.` : `It moves from slot ${i} to slot ${j}.`}`, { ex: [j], ptr: { i } }],
        }, () => insert(it, val));
      }
      t.set({ i, keyToRehash: undefined, valToRehash: undefined });
      t.step('del.while', `Slot ${i} is empty, so this is the end of the cluster.${(hole + 1) % m === i ? ' No other key was affected.' : ''}`, { cmp: [i], ptr: { i } });
      n--;
      if (!fixed && n > 0 && n <= m >> 3) resize('del.resize', m >> 1, `Only ${n} of ${m} slots ${n === 1 ? 'is' : 'are'} taken.`);
      t.step('del.end', `\`${key}\` is gone. ${n} of ${m} slots ${n === 1 ? 'is' : 'are'} taken.`);
    },
  };
  for (const { op, key, val } of ops) {
    phase = `${op}(${key}${op === 'put' ? `, ${val}` : ''})`;
    t.call(null, { fn: op, vars: op === 'put' ? { key, val } : { key } }, () => ops1[op](key, val));
  }
}

function parse(text) {
  const ops = [];
  for (const raw of text.split('\n')) {
    const [name, ...args] = raw.trim().split(/[\s,()]+/).filter(Boolean);
    if (!name) continue;
    const op = name.toLowerCase();
    if (!['put', 'get', 'delete'].includes(op)) throw Error(`Can't read the line "${raw.trim()}". Start it with put, get or delete.`);
    if (args.length !== (op === 'put' ? 2 : 1)) throw Error(`Can't read the line "${raw.trim()}". Write it like this: ${{ put: 'put K 10', get: 'get K', delete: 'delete K' }[op]}`);
    const long = args.find(x => x.length > 5);
    if (long) throw Error(`"${long}" is too long to draw. Use at most 5 characters.`);
    ops.push({ op, key: args[0], ...(op === 'put' ? { val: args[1] } : {}) });
  }
  if (!ops.length) throw Error('Enter at least one line, such as: put S 0');
  if (ops.length > 100) throw Error('Use at most 100 lines.');
  if (new Set(ops.filter(o => o.op === 'put').map(o => o.key)).size > 15) throw Error('Use at most 15 different keys, so that the table fits on the screen.');
  return ops;
}

const puts = letters => [...letters].map((c, i) => `put ${c} ${i}`).join('\n');
const random = () => {
  const c = () => String.fromCharCode(65 + Math.floor(Math.random() * 14)), some = Array.from({ length: 11 }, c).join('');
  return `${puts(some)}\ndelete ${some[2]}\nget ${c()}\ndelete ${some[5]}`;
};
const keys = arrayView({ name: 'keys[]', above: i => i }), vals = arrayView({ name: 'vals[]', from: s => s.vals });
const temp = arrayView({ name: 'temp', above: i => i, from: s => s.temp }), table = tableView();

export default {
  title: 'Linear probing',
  source: 'https://algs4.cs.princeton.edu/34hash/LinearProbingHashST.java.html',
  section: 'https://algs4.cs.princeton.edu/34hash/',
  file: '34hash/LinearProbingHashST.java',
  java, pseudo, help, run, parse,
  options: [{ key: 'fixed', label: 'Table', choices: [[true, '16 slots, no resizing (textbook)'], [false, 'Starts at 4, resizes (real code)']] }],
  actions: lineActions({ put: ['key', 'value'], get: ['key'], delete: ['key'] }),
  helpers: { hash: false, contains: false, put: true, resize: true },
  views: { All: [keys, vals, temp, table], Table: [keys, temp] },
  legend: [['', 'key'], ['cmp', 'being looked at'], ['ex', 'changing']],
  input: { label: 'One operation per line', hint: 'put with a key and a value, get with a key, or delete with a key. Up to 15 different keys of at most 5 characters.', rows: 8 },
  demos: [
    { name: 'Textbook', text: puts('SEARCHEXAMPLE'), opts: { fixed: true } },
    { name: 'Hits and misses', text: puts('SEARCHEXAMPLE') + '\nget S\nget L\nget Q\nget F', opts: { fixed: true } },
    { name: 'Deleting from a cluster', text: puts('SEARCHEXAMPLE') + '\ndelete S\nget H\ndelete P', opts: { fixed: true } },
    { name: 'Keys with the same hash code', text: 'put AaAa 0\nput AaBB 1\nput BBAa 2\nput BBBB 3\nget BBBB', opts: { fixed: false } },
    { name: 'Growing the table', text: puts('SEARCHEXAMPLE'), opts: { fixed: false } },
    { name: 'Growing and shrinking', text: puts('ABCDE') + '\n' + [...'ABCD'].map(c => `delete ${c}`).join('\n'), opts: { fixed: false } },
    { name: 'Replacing values', text: 'put A 1\nput B 2\nput A 3\nput B 4\nget A', opts: { fixed: false } },
    { name: 'Random operations', text: random, opts: { fixed: false } },
  ],
  notes: {
    title: 'Hash table with linear probing',
    about: 'Stores keys with values in an array. A hash function turns each key into a position. If that slot is taken, the key goes into the next free one.',
    facts: [
      ['put, get, delete', 'O(1) on average, if the hash function spreads the keys evenly and the table is at most half full. O(n) in the worst case.'],
      ['Half full', 'About 1.5 slots checked for a search hit, and 2.5 for a miss or an insertion.'],
      ['Extra memory', 'Between 2n and 8n slots in each of the two arrays.'],
    ],
    watch: [
      'Taken slots form clusters. A key that hashes anywhere into a cluster ends up at its end, so long clusters get longer faster.',
      'A search stops at the first empty slot. That is why `delete` can\'t just leave a hole: the keys after it would become unreachable.',
      'When the table is resized, keys land in different places, because the slot depends on `m`.',
      'With 16 slots, the letters in SEARCHEXAMPLE use the slots given in the textbook. All other keys use the real hash function.',
      'A search tree compares keys to find its way, and keeps them in order. A hash table goes almost straight to the right place, but can\'t easily give the smallest key or a range.',
    ],
  },
};
