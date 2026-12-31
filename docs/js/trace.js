// Records a run once, in full. The "follow into" switches only choose which
// recorded steps are shown.
export class Trace {
  steps = [];
  stack = [];
  counts = {};
  op = 0; // number of operations started so far, on pages that run several
  snapshot = () => ({});

  // Set variables of the running method. undefined removes one that went out of scope.
  set(vars) {
    const now = this.stack.at(-1).vars;
    for (const k in vars) if (vars[k] === undefined) delete now[k]; else now[k] = vars[k];
  }

  count(name) { this.counts[name] = (this.counts[name] || 0) + 1; }

  // One executed line. `on` and `off` are helpers that must be followed / not followed.
  step(line, msg, marks = {}, on = [], off = []) {
    this.steps.push({
      line, msg, off, op: this.op,
      on: [...this.stack.flatMap(f => f.helper || []), ...on],
      state: this.snapshot(marks),
      stack: this.stack.map(f => ({ fn: f.fn, vars: { ...f.vars } })),
      counts: { ...this.counts },
    });
  }

  // Run `body` as a method call made from `line`.
  //   helper  name of its switch, or null if it is always followed
  //   enter   message on the calling line before following the call
  //   after   r => [message, marks], shown on the calling line once it returns
  //   always  show `after` even when the call was followed
  call(line, { helper = null, fn, vars = {}, enter, marks, after, always }, body) {
    if (!this.stack.length) this.op++;
    if (enter) this.step(line, enter, marks, helper ? [helper] : []);
    this.stack.push({ helper, fn, vars: { ...vars } });
    const r = body();
    this.stack.pop();
    if (after) {
      const [msg, m] = after(r);
      this.step(line, msg, m, [], helper && !always ? [helper] : []);
    }
    return r;
  }
}

// opts holds the values of the page's own options, such as the source vertex.
export function record(alg, input, opts = {}) {
  const t = new Trace();
  alg.run(input, t, opts);
  return t.steps;
}

// Indices of the steps to show when the helpers in the set `followed` are on.
export function visible(steps, followed) {
  return steps.flatMap((s, i) =>
    s.on.every(h => followed.has(h)) && !s.off.some(h => followed.has(h)) ? [i] : []);
}

// The choices of one option as [value, label] pairs. They can depend on the input.
export const choices = (option, input) =>
  typeof option.choices === 'function' ? option.choices(input) : option.choices;

// A listing or source file can depend on the options too.
export const pick = (x, opts) => typeof x === 'function' ? x(opts) : x;

// "code //@tag" lines -> [{text, tag}]
export function listing(src) {
  return src.replace(/^\n|\s+$/g, '').split('\n').map(l => {
    const m = /^(.*?)\s*\/\/@(\S+)$/.exec(l);
    return m ? { text: m[1], tag: m[2] } : { text: l, tag: null };
  });
}
