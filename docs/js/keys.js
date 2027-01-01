// Keys typed by the viewer. Numbers compare as numbers, words like String.compareTo.
export function parseKeys(text, { min = 2, max = 20, len = 4 } = {}) {
  const w = text.trim().split(/[\s,]+/).filter(Boolean);
  if (w.length < min) throw Error(`Enter at least ${min} keys, separated by spaces.`);
  if (w.length > max) throw Error(`Use at most ${max} keys, so that the picture stays readable. You entered ${w.length}.`);
  const long = w.find(k => k.length > len);
  if (long) throw Error(`"${long}" is too long. Keys can be up to ${len} characters.`);
  const num = w.every(k => /^-?\d+$/.test(k));
  return w.map(k => num ? Number(k) : k);
}

export const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function randomLetters(n) {
  return Array.from({ length: n }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join(' ');
}
