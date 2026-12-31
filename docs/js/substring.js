// Shared by the pages that search for a pattern in a text, and by others that show a text.
export const shown = c => c === ' ' ? '␣' : c;
export const q = c => `'${shown(c)}'`;

export function plain(s, what) {
  const odd = [...s].find(c => c < ' ' || c > '~');
  if (odd) throw Error(`The ${what} has "${odd}" in it, which is not in the alphabet used here. Use plain letters, digits, spaces and punctuation.`);
  return s;
}

// The text on the first line, and the pattern on the second.
export function parseSearch(text) {
  const lines = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n');
  if (lines.length !== 2 || !lines[0] || !lines[1]) throw Error('Enter two lines: first the text, then the pattern to look for.');
  const [txt, pat] = [plain(lines[0], 'text'), plain(lines[1], 'pattern')];
  if (txt.length > 40) throw Error(`The text can have up to 40 characters. This one has ${txt.length}.`);
  if (pat.length > 10) throw Error(`The pattern can have up to 10 characters. This one has ${pat.length}.`);
  if (new Set(pat).size > 7) throw Error('The pattern can have up to 7 different characters, so that the table fits on the screen.');
  return { txt, pat };
}

export const searchInput = { label: 'The text, then the pattern on a second line', hint: 'A text of up to 40 characters, and a pattern of up to 10. Spaces count, and so does the difference between capital and small letters.', rows: 2 };

export function randomSearch() {
  const some = n => Array.from({ length: n }, () => 'AB'[Math.floor(Math.random() * 2)]).join('');
  return `${some(24)}\n${some(5)}`;
}
