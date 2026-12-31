// Points in the plane, one per line as "x y". A first line with only their number is fine too.
export function parsePoints(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (/^\d+$/.test(lines[0] ?? '') && +lines[0] === lines.length - 1) lines.shift();
  const pts = lines.map(line => {
    const p = line.split(/[\s,()]+/).filter(Boolean);
    if (p.length !== 2 || !p.every(w => /^-?\d+(\.\d+)?$/.test(w))) throw Error(`Can't read the line "${line}". Write two numbers, such as: 3 5`);
    if (p.some(w => Math.abs(w) > 1000)) throw Error(`The point "${line}" is too far away. Use numbers from -1000 to 1000.`);
    return { x: +p[0], y: +p[1] };
  });
  if (pts.length < 2 || pts.length > 16) throw Error('Enter 2 to 16 points, one per line.');
  return pts;
}
export const pointsText = s => s.trim().split(/\s*,\s*/).join('\n');
export function randomPoints(n) {
  const seen = new Set();
  while (seen.size < n) seen.add(`${Math.floor(Math.random() * 60)} ${Math.floor(Math.random() * 40)}`);
  return [...seen].join('\n');
}
export const pointsInput = { label: 'One point per line, as x and y', hint: 'Two numbers from -1000 to 1000 on each line. 2 to 16 points.', rows: 8 };
