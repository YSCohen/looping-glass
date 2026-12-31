// Pages about sums over parts of an array. The first line, "array 3 1 4", gives the numbers.
//   kinds: { rsq: ['from', 'to'] }, where a kind is from, to, index or value
export function parseRanges(text, kinds, first) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), names = Object.keys(kinds), whole = w => /^-?\d+$/.test(w);
  if (!/^array\b/i.test(lines[0] ?? '')) throw Error('Start with a line such as: array 3 1 4 1 5');
  const start = lines.shift().split(/[\s,]+/).slice(1).filter(Boolean), odd = start.find(w => !whole(w) || Math.abs(w) > 99);
  if (odd) throw Error(`"${odd}" can't be used here. The array holds whole numbers from -99 to 99.`);
  if (start.length < 2 || start.length > 16) throw Error('The array can have 2 to 16 numbers.');
  const last = start.length - 1 + first;
  const ops = lines.map(line => {
    const [name, ...args] = line.split(/[\s,()]+/).filter(Boolean), op = names.find(x => x.toLowerCase() === name?.toLowerCase());
    if (!op) throw Error(/^array$/i.test(name) ? 'The array line has to come first.' : `Can't read the line "${line}". Start it with ${names.join(', ')}.`);
    if (args.length !== kinds[op].length || !args.every(whole)) throw Error(`Can't read the line "${line}". Write it like this: ${op} ${kinds[op].map(k => ({ from: first, to: last, index: first, value: 7 })[k]).join(' ')}`);
    const nums = args.map(Number), at = k => nums[kinds[op].indexOf(k)];
    kinds[op].forEach((k, i) => {
      if (k === 'value' ? Math.abs(nums[i]) > 99 : nums[i] < first || nums[i] > last) throw Error(k === 'value' ? 'Values go from -99 to 99.' : `The line "${line}" uses position ${nums[i]}, but the array goes from ${first} to ${last}.`);
    });
    if (at('from') > at('to')) throw Error(`In the line "${line}", the first position comes after the second.`);
    return { op, args: nums };
  });
  if (!ops.length) throw Error(`Enter at least one operation, such as: ${names[0]} ${kinds[names[0]].map((k, i) => first + i).join(' ')}`);
  if (ops.length > 40) throw Error('Use at most 40 operations.');
  return { start: start.map(Number), ops };
}
export const randomArray = n => 'array ' + Array.from({ length: n }, () => Math.floor(Math.random() * 20)).join(' ');
export const randomRange = (lo, hi) => { const [a, b] = [0, 0].map(() => lo + Math.floor(Math.random() * (hi - lo + 1))).sort((x, y) => x - y); return `${a} ${b}`; };
