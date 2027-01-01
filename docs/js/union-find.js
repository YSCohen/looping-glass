// Input for the union-find pages: the number of elements, then pairs to union.
export function parse(text) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean);
  const bad = w.find(x => !/^\d+$/.test(x));
  if (bad) throw Error(`"${bad}" is not a whole number.`);
  const [n, ...rest] = w.map(Number);
  if (!rest.length || rest.length % 2) throw Error('Enter the number of elements first, and then the pairs to union.');
  if (n < 2 || n > 16) throw Error('Use 2 to 16 elements, so that the picture stays readable.');
  if (rest.length > 200) throw Error('Use at most 100 unions.');
  const out = rest.find(x => x >= n);
  if (out != null) throw Error(`${out} is too big. With ${n} elements, they are numbered 0 to ${n - 1}.`);
  return { n, pairs: Array.from({ length: rest.length / 2 }, (_, i) => [rest[2 * i], rest[2 * i + 1]]) };
}

export const text = (n, pairs) => n + '\n' + pairs.map(p => p.join(' ')).join('\n');
export const random = () => text(12, Array.from({ length: 12 }, () => {
  const p = Math.floor(Math.random() * 12);
  return [p, (p + 1 + Math.floor(Math.random() * 11)) % 12];
}));

export const actions = {
  ops: { union: ['p', 'q'] },
  split: text => { const { n, pairs } = parse(text); return { head: [String(n)], ops: pairs.map(p => p.join(' ')) }; },
  join: '\n',
  write: (op, args) => args.join(' '),
};

export const tinyUF = '10\n4 3\n3 8\n6 5\n9 4\n2 1\n8 9\n5 0\n7 2\n6 1\n1 0\n6 7';
export const input = { label: 'Number of elements, then the pairs to union', hint: '2 to 16 elements, numbered from 0. One pair per line, as in the algs4 data files.', rows: 6 };
