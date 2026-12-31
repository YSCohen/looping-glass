// The counters of key-indexed counting, as pointers beside the array that they lead to.
// pairs = [[label, slot], ...]. Labels that share a slot share a pointer.
export function starts(pairs, arrow) {
  const at = Map.groupBy(pairs, ([, slot]) => slot);
  return Object.fromEntries([...at].map(([slot, p]) => [p.map(([label]) => label).join(',') + arrow, slot]));
}
