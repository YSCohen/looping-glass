// Operations typed by the viewer.
const numeric = w => /^-?\d+$/.test(w);

// "to be or - not -": a word goes in, and - takes one out. Returns [{ item }] with item undefined for -.
export function parseInOut(text, { max, what, numbers = false }) {
  const words = text.trim().split(/[\s,]+/).filter(Boolean);
  if (!words.length) throw Error('Enter some words separated by spaces, with - to take one out.');
  if (words.length > 100) throw Error(`Use at most 100 operations. You entered ${words.length}.`);
  const items = words.filter(w => w !== '-'), long = items.find(w => w.length > 5);
  if (long) throw Error(`"${long}" is too long to draw. Use at most 5 characters.`);
  let n = 0;
  for (const w of words) {
    n += w === '-' ? -1 : 1;
    if (n < 0) throw Error(`The ${what} is already empty, so nothing can be removed.`);
    if (n > max) throw Error(`The ${what} can hold at most ${max} items here, so that the picture stays readable.`);
  }
  const num = numbers && items.every(numeric);
  return words.map(w => ({ item: w === '-' ? undefined : num ? Number(w) : w }));
}

// One operation per line, such as "put K 10". `forms` gives an example for each operation, and the
// kind of each argument: key, value or rank. A first line "tree S E A R" is built before the run.
export function parseTreeOps(text, forms) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), ops = [], names = Object.keys(forms);
  const words = l => l.split(/[\s,()]+/).filter(Boolean);
  let start = [];
  if (/^tree\b/i.test(lines[0] ?? '')) start = words(lines.shift()).slice(1);
  for (const line of lines) {
    const [name, ...args] = words(line), op = names.find(x => x.toLowerCase() === name?.toLowerCase());
    if (!op) throw Error(/^tree$/i.test(name) ? 'The tree line has to come first.' : `Can't read the line "${line}". Start it with ${names.join(', ')}.`);
    const { kinds, example } = forms[op];
    if (args.length !== kinds.length) throw Error(`Can't read the line "${line}". Write it like this: ${example}`);
    kinds.forEach((kind, i) => { if (kind === 'rank' && !/^\d{1,3}$/.test(args[i])) throw Error(`"${args[i]}" can't be a rank. Use a whole number, starting from 0.`); });
    ops.push({ op, args });
  }
  if (!ops.length) throw Error(`Enter at least one operation, such as: ${forms[names[0]].example}`);
  if (ops.length > 100) throw Error('Use at most 100 operations.');
  const isKey = (op, i) => forms[op].kinds[i] === 'key';
  const keys = [...start, ...ops.flatMap(({ op, args }) => args.filter((_, i) => isKey(op, i)))];
  const long = [...keys, ...ops.flatMap(o => o.args)].find(k => k.length > 4);
  if (long) throw Error(`"${long}" is too long to draw. Use at most 4 characters.`);
  if (new Set(keys).size > 16) throw Error('Use at most 16 different keys, so that the tree fits on the screen.');
  const num = keys.length > 0 && keys.every(numeric), read = k => num ? Number(k) : k;
  return {
    start: start.map(read),
    ops: ops.map(({ op, args }) => ({ op, args: args.map((x, i) => isKey(op, i) ? read(x) : forms[op].kinds[i] === 'rank' ? Number(x) : x) })),
  };
}
