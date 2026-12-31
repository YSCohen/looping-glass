// Operations that the viewer adds to a run. A page lists them as
//   actions: { ops: { put: ['key', 'value'], ... }, split, join, write }
// split(text) gives { head, ops }, lists of strings; join puts them back together, and
// write(op, args) is the text of one operation. `ops` can depend on the page's options.
export const lineActions = ops => ({
  ops,
  split: text => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    return { head: /^(tree|list|trie|array)\b/i.test(lines[0] ?? '') ? [lines.shift()] : [], ops: lines };
  },
  join: '\n',
  write: (op, args) => [op, ...args].join(' '),
});

const list = input => input.pairs ?? input.ops ?? input;

// The text for a run that keeps the first `keep` operations of `text` and then does one more.
export function extend(alg, text, keep, names, op, args) {
  const { split, join, write } = alg.actions, { head, ops } = split(text);
  args.forEach((x, i) => {
    if (!x) throw Error(`Fill in the box for ${names[i]}.`);
    if (/[\s,()]/.test(x) || x === '-') throw Error(`"${x}" can't be used as ${names[i]}.`);
  });
  const longer = [...head, ...ops.slice(0, keep), write(op, args)].join(join);
  const before = alg.parse(text), after = alg.parse(longer), old = x => JSON.stringify([x.start, list(x).slice(0, keep)]);
  if (old(before) !== old(after)) throw Error('Keys are either all numbers or all words, and this would change how the earlier ones compare.');
  return longer;
}
