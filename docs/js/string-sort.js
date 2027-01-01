// The helper methods that MSD.java and Quick3string.java share.
export const stringJava = `
// return the dth character of s, -1 if d = length of s
private static int charAt(String s, int d) { //@charAt
    assert d >= 0 && d <= s.length(); //@charAt.assert
    if (d == s.length()) return -1; //@charAt.end
    return s.charAt(d); //@charAt.ret
}

// sort from a[lo] to a[hi], starting at the dth character
private static void insertion(String[] a, int lo, int hi, int d) { //@ins
    for (int i = lo; i <= hi; i++) //@ins.for
        for (int j = i; j > lo && less(a[j], a[j-1], d); j--) //@ins.inner
            exch(a, j, j-1); //@ins.exch
}

// exchange a[i] and a[j]
private static void exch(String[] a, int i, int j) { //@exch
    String temp = a[i]; //@exch.save
    a[i] = a[j]; //@exch.first
    a[j] = temp; //@exch.second
}

// is v less than w, starting at character d
private static boolean less(String v, String w, int d) { //@less
    assert v.substring(0, d).equals(w.substring(0, d)); //@less.assert
    for (int i = d; i < Math.min(v.length(), w.length()); i++) { //@less.for
        if (v.charAt(i) < w.charAt(i)) return true; //@less.true
        if (v.charAt(i) > w.charAt(i)) return false; //@less.false
    }
    return v.length() < w.length(); //@less.length
}
`;

export const stringPseudo = `
charAt(s, d): //@charAt
    if d = length of s: return -1 //@charAt.end
    return character d of s //@charAt.ret

insertion(a, lo, hi, d): //@ins
    for i from lo to hi: //@ins.for
        for j from i down, while j > lo and a[j] < a[j-1]: //@ins.inner
            exchange a[j] and a[j-1] //@ins.exch

exch(a, i, j): //@exch
    temp ← a[i] //@exch.save
    a[i] ← a[j] //@exch.first
    a[j] ← temp //@exch.second

// is v less than w, starting at character d
less(v, w, d): //@less
    for i from d while both strings have a character i: //@less.for
        if v[i] < w[i]: return true //@less.true
        if v[i] > w[i]: return false //@less.false
    return whether v is shorter than w //@less.length
`;

export const stringHelp = {
  'charAt': 'Character `d` of the string, or −1 past its end.',
  'charAt.assert': 'A sanity check, which only runs when Java assertions are turned on.',
  'charAt.end': '−1 is less than every real character, so a string sorts before any longer string that begins with it.',
  'charAt.ret': 'The character, as a number.',
  'ins': 'Ordinary insertion sort, except that compares skip the first `d` characters.',
  'ins.for': 'Everything before `i` is sorted. Insert `a[i]` into it.',
  'ins.inner': 'Move the string left for as long as it is smaller than its neighbor.',
  'ins.exch': 'Swap it with the neighbor on its left.',
  'exch': 'Swaps two strings.',
  'exch.save': 'Save the first string, because the next line overwrites it.',
  'exch.first': 'Copy the second string over the first. For a moment it is in both places.',
  'exch.second': 'Put the saved string in the second place.',
  'less': 'Compares two strings that are known to share their first `d` characters.',
  'less.assert': 'A sanity check, which only runs when Java assertions are turned on.',
  'less.for': 'Compare one character at a time, starting from `d`.',
  'less.true': 'The first difference decides it: `v` is smaller.',
  'less.false': 'The first difference decides it: `v` is larger.',
  'less.length': 'One string is the beginning of the other, or they are equal. The shorter one is smaller.',
};

export const name = c => c < 0 ? '−1 (end of string)' : `'${String.fromCharCode(c)}'`;

// a is the array being sorted, and fin collects the slots that are finished.
export function stringTools(a, t, fin) {
  const W = i => '`' + a[i].k + '`';
  const range = (l, h) => l === h ? `\`a[${l}]\`` : `\`a[${l}..${h}]\``;

  const charAt = (line, k, d, after, set) => t.call(line, {
    helper: 'charAt', fn: 'charAt', vars: { s: a[k].k, d }, always: true,
    enter: `Read character ${d} of ${W(k)}.`, marks: { cur: [k] },
    after: after && (r => { set(r); return [after(r), { cur: [k] }]; }),
  }, () => {
    const s = a[k].k, r = d === s.length ? -1 : s.charCodeAt(d);
    t.count('characters read');
    if (r < 0) t.step('charAt.end', `${W(k)} has only ${d} character${d === 1 ? '' : 's'}, so return −1.`, { cur: [k] });
    else t.step('charAt.ret', `Return ${name(r)}.`, { cur: [k] });
    return r;
  });

  const exch = (line, i, j, enter, after) => t.call(line, {
    helper: 'exch', fn: 'exch', vars: { i, j }, enter, marks: { cur: [i, j] }, after,
  }, () => {
    const temp = a[i], m = { cur: [i, j] };
    t.count('exchanges');
    t.set({ temp: temp.k });
    t.step('exch.save', `Save ${W(i)} in \`temp\`.`, m);
    a[i] = a[j];
    t.step('exch.first', i === j ? 'Both positions are the same, so nothing changes.' : `Copy ${W(j)} into position ${i}.`, m);
    a[j] = temp;
    t.step('exch.second', `Put \`${temp.k}\` into position ${j}.`, m);
  });

  const less = (line, j, d, enter, after) => t.call(line, {
    helper: 'less', fn: 'less', vars: { v: a[j].k, w: a[j - 1].k, d }, always: true,
    enter, marks: { cur: [j, j - 1], ptr: { j } }, after: r => [after(r), { cur: [j, j - 1], ptr: { j } }],
  }, () => {
    const v = a[j].k, w = a[j - 1].k, m = { cur: [j, j - 1], ptr: { j } };
    for (let i = d; i < Math.min(v.length, w.length); i++) {
      t.set({ i });
      t.count('characters read');
      t.count('characters read');
      if (v[i] < w[i]) { t.step('less.true', `At character ${i}, '${v[i]}' is less than '${w[i]}', so return true.`, m); return true; }
      if (v[i] > w[i]) { t.step('less.false', `At character ${i}, '${v[i]}' is greater than '${w[i]}', so return false.`, m); return false; }
      t.step('less.false', `Both strings have '${v[i]}' at character ${i}, so look at the next one.`, m);
    }
    const r = v.length < w.length;
    t.set({ i: undefined });
    t.step('less.length', `No more characters to compare. \`${v}\` is ${r ? '' : 'not '}shorter than \`${w}\`, so return ${r}.`, m);
    return r;
  });

  const insertion = (lo, hi, d) => t.call('sort.insertion', {
    helper: 'insertion', fn: 'insertion', vars: { lo, hi, d }, always: true,
    enter: lo === hi ? undefined : `Finish ${range(lo, hi)} with insertion sort, comparing from character ${d}.`,
    after: () => {
      for (let k = lo; k <= hi; k++) fin.add(k);
      return [lo === hi ? `Insertion sort has nothing to do with one string. ${W(lo)} is in its final place.` : `${range(lo, hi)} is sorted.`, { ptr: {} }];
    },
  }, () => {
    if (lo === hi) return;
    for (let i = lo; i <= hi; i++) {
      t.set({ i, j: undefined });
      t.step('ins.for', i === lo ? `Start with ${W(i)}. One string is sorted by itself.` : `Insert ${W(i)} among the strings before it.`, { cur: [i], ptr: { i } });
      for (let j = i; ; j--) {
        t.set({ j });
        if (j === lo) { if (i > lo) t.step('ins.inner', `${W(j)} has reached the start of the subarray.`, { cur: [j], ptr: { j } }); break; }
        const [x, y] = [W(j), W(j - 1)];
        if (!less('ins.inner', j, d, `Is ${x} smaller than ${y}?`, r => r ? `${x} is smaller than ${y}, so it has to move left.` : `${x} is not smaller than ${y}, so it stays here.`)) break;
        exch('ins.exch', j, j - 1, `Exchange ${x} with ${y}.`, () => [`${x} moves ahead of ${y}.`, { cur: [j - 1], ptr: { j } }]);
      }
    }
  });

  return { W, range, charAt, exch, insertion };
}
