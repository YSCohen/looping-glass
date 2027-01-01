import { record, visible, listing, choices, pick } from './trace.js';
import { extend } from './actions.js';

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const rich = s => esc(s).replace(/`([^`]*)`/g, '<code>$1</code>'); // `x` marks code

// Colors one line of Java. The listings have no comments that span lines.
const JAVA = /(\/\/.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d[\w.]*|\b(?:true|false|null)\b)|\b(abstract|assert|boolean|break|case|char|class|continue|do|double|else|extends|final|float|for|if|implements|import|instanceof|int|interface|long|new|private|protected|public|return|short|static|super|switch|this|throw|throws|void|while)\b|\b(UF\b|CC\b|[A-Z]\w*[a-z]\w*)|[^\w"'\/]+|\w+|./g;
const java = text => text.replace(JAVA, (all, comment, literal, keyword, type) => {
  const kind = comment ? 'com' : literal ? 'lit' : keyword ? 'key' : type ? 'type' : '';
  return kind ? `<i class="${kind}">${esc(all)}</i>` : esc(all);
});

// Playback symbols, as paths in a 16 by 16 box.
const ICONS = {
  first: 'M2 2h2.5v12H2zM14 2v12L5.5 8z',
  prevOp: 'M7.5 2L9 3.5 4.5 8 9 12.5 7.5 14l-6-6zM13 2l1.5 1.5L10 8l4.5 4.5L13 14 7 8z',
  prev: 'M10.5 2L12 3.5 7.5 8l4.5 4.5-1.5 1.5-6-6z',
  play: 'M4 2v12l9.5-6z',
  pause: 'M3.5 2H7v12H3.5zM9 2h3.5v12H9z',
  next: 'M5.5 2L4 3.5 8.5 8 4 12.5 5.5 14l6-6z',
  nextOp: 'M8.5 2L7 3.5 11.5 8 7 12.5 8.5 14l6-6zM3 2L1.5 3.5 6 8l-4.5 4.5L3 14l6-6z',
  last: 'M11.5 2H14v12h-2.5zM2 2v12l8.5-6z',
};
const control = (id, name) => `<button id="${id}" title="${name}" aria-label="${name}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[id]}"/></svg></button>`;

export function mount(alg) {
  const options = alg.options ?? [];
  document.title = `${alg.title} · Through the Looping-Glass`;
  document.body.innerHTML = `
<div class="screen">
  <header>
    <a class="home" href="../">Looping-Glass</a>
    <h1>${esc(alg.title)}</h1>
    <label>Demo <select id="demo">${alg.demos.map((d, i) => `<option value="${i}">${esc(d.name)}</option>`).join('')}<option value="own" hidden>Your input</option></select></label>
    ${alg.actions ? '<form id="act" title="Finishes the current operation, then does this one"><select id="op" aria-label="Operation to do next"></select><span id="args"></span><button>Go</button><span id="refused" role="alert"></span></form>' : ''}
    ${options.map(o => `<label>${esc(o.label)} <select data-o="${o.key}"></select></label>`).join('')}
    <a class="github" href="https://github.com/YSCohen/looping-glass" target="_blank" rel="noopener" title="Source on GitHub" aria-label="Source on GitHub"></a>
  </header>
  <main>
    <section class="visual" aria-label="Visualization">
      <div class="bar">
        <div class="seg" id="views" role="group" aria-label="View"${Object.keys(alg.views).length > 1 ? '' : ' hidden'}>${Object.keys(alg.views).map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>
        <ul class="legend">${alg.legend.map(([c, t]) => `<li><i class="${c}"></i>${esc(t)}</li>`).join('')}</ul>
      </div>
      <div id="stage"></div>
    </section>
    <section class="code" aria-label="Code">
      <div class="bar">
        <div class="seg" id="lang" role="group" aria-label="Code language"><button data-l="java">Java</button><button data-l="pseudo">Pseudocode</button></div>
        <div class="follow" role="group"${Object.keys(alg.helpers).length ? '' : ' hidden'} aria-label="Methods to follow into"><span title="When off, a call runs as a single step">Follow into</span>${Object.keys(alg.helpers).map(h => `<button data-h="${h}">${h}</button>`).join('')}<button class="link" data-all="1">All</button><button class="link" data-all="">None</button></div>
      </div>
      <div id="code"></div>
      <div id="vars"></div>
    </section>
  </main>
  <footer class="play">
    <p id="msg" aria-live="polite"></p>
    <div class="controls">
      ${control('first', 'Skip to start')}${alg.actions ? control('prevOp', 'Previous operation (Shift+←)') : ''}${control('prev', 'Previous step (←)')}${control('play', 'Play (Space)')}${control('next', 'Next step (→)')}${alg.actions ? control('nextOp', 'Next operation (Shift+→)') : ''}${control('last', 'Skip to end')}
      <span id="track"><input type="range" id="pos" min="0" aria-label="Position in the run"><span id="marks"></span><span id="opname" hidden></span></span><span id="count"></span>
      <label>Speed <select id="speed"><option value="1600">Slow</option><option value="800" selected>Normal</option><option value="280">Fast</option></select></label>
    </div>
  </footer>
</div>
<div class="below">
  <form id="own">
    <h2>Your own input</h2>
    <label for="text">${esc(alg.input.label)}</label>
    <textarea id="text" rows="${alg.input.rows ?? 2}" spellcheck="false" autocapitalize="off"></textarea>
    <p class="hint">${esc(alg.input.hint)}</p>
    <button>Run this input</button>
    <p id="error" role="alert"></p>
  </form>
  <section>
    <h2>${esc(alg.notes.title ?? alg.title)}</h2>
    <p class="source">${alg.source ? '<a target="_blank" rel="noopener"></a>' : 'Not from algs4'}</p>
    <p class="about">${rich(alg.notes.about)}</p>
    <dl>${alg.notes.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${rich(v)}</dd>`).join('')}</dl>
    <ul>${alg.notes.watch.map(w => `<li>${rich(w)}</li>`).join('')}</ul>
  </section>
  <p class="credit">${alg.source ? '' : 'This algorithm is not on the algs4 site. The code on this page was written for it, in the same style. Other pages use '}Java code from <a href="${alg.section ?? 'https://algs4.cs.princeton.edu/'}">algs4.cs.princeton.edu</a> by Robert Sedgewick and Kevin Wayne, used under the <a href="https://www.gnu.org/licenses/gpl-3.0.html">GPLv3</a>.${alg.source ? ' Unused methods and long comments are left out.' : ''} <a href="https://github.com/YSCohen/looping-glass">Source on GitHub</a>.</p>
</div>`;

  const $ = id => document.getElementById(id);
  const all = q => [...document.querySelectorAll(q)];
  const followed = new Set(Object.keys(alg.helpers).filter(h => alg.helpers[h]));
  const opts = {};
  let input, source = '', steps = [], shown = [], starts = [], at = 0, timer = 0;
  let lang = localStorage.getItem('lang') ?? 'java', view = Object.keys(alg.views)[0], draws = [], pinned = null;

  // ---- drawing ----
  // A view can also change size on its own, when another one next to it grows.
  const resized = new ResizeObserver(() => { for (const d of draws) d(steps[shown[at]].state); });
  function render() {
    const s = steps[shown[at]];
    for (const d of draws) d(s.state);
    $('msg').innerHTML = (s.state.phase ? `<b>${esc(s.state.phase)}</b> ` : '') + rich(s.msg);

    let active = null;
    for (const e of $('code').querySelectorAll('.line')) {
      const on = e.dataset.tag === s.line;
      e.classList.toggle('on', on);
      if (on) active ??= e;
    }
    if (active) {
      const box = $('code'), y = active.offsetTop, h = active.offsetHeight;
      if (y < box.scrollTop + h || y + 2 * h > box.scrollTop + box.clientHeight) box.scrollTop = y - box.clientHeight / 3;
    }

    const f = s.stack.at(-1);
    $('vars').innerHTML = `<p>${Object.entries(f.vars).map(([k, v]) => `<span>${esc(k)} = <b>${esc(v)}</b></span>`).join('')}</p>
      <p class="faint"><span>${s.stack.map(x => esc(x.fn)).join(' › ')}</span>${Object.entries(s.counts).map(([k, v]) => `<span>${v} ${esc(v === 1 ? k.replace(/^(\w+)s\b/, '$1') : k)}</span>`).join('')}</p>`;

    $('pos').max = shown.length - 1;
    $('pos').value = at;
    $('count').textContent = `${at + 1} / ${shown.length}`;
    $('first').disabled = $('prev').disabled = at === 0;
    $('next').disabled = $('last').disabled = at === shown.length - 1;
    if (alg.actions) {
      $('prevOp').disabled = at === 0;
      $('nextOp').disabled = at === shown.length - 1;
    }
    $('play').title = $('play').ariaLabel = timer ? 'Pause (Space)' : 'Play (Space)';
    $('play').querySelector('path').setAttribute('d', timer ? ICONS.pause : ICONS.play);
  }

  function drawView() {
    $('stage').className = alg.sideBySide && alg.views[view].length > 1 ? 'side' : '';
    all('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
    $('stage').replaceChildren();
    draws = alg.views[view].map(make => {
      const host = document.createElement('div');
      $('stage').append(host);
      return make(host);
    });
    resized.disconnect();
    for (const host of $('stage').children) resized.observe(host);
  }

  function drawCode() {
    all('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
    pinned = null;
    const file = pick(alg.source, opts), link = document.querySelector('.source a');
    if (file) {
      link.href = file;
      link.textContent = `${file.split('/').pop().replace('.html', '')} on algs4 ↗`;
    }
    $('code').innerHTML = listing(pick(alg[lang], opts)).map(({ text, tag }) =>
      `<div class="line${/^\s*\/\//.test(text) ? ' comment' : ''}"${tag ? ` data-tag="${tag}" tabindex="0"` : ''}>${(lang === 'java' ? java : esc)(text) || ' '}</div>`).join('') +
      '<div id="tip" role="tooltip" hidden></div>';
  }

  // ---- line help ----
  function tip(line) {
    const t = $('tip'), text = line && pick(alg.help, opts)[line.dataset.tag];
    t.hidden = !text;
    if (!text) return;
    t.innerHTML = rich(text);
    const box = $('code'), below = line.offsetTop + line.offsetHeight + 2;
    const fits = below + t.offsetHeight < box.scrollTop + box.clientHeight;
    t.style.top = (fits ? below : line.offsetTop - t.offsetHeight - 2) + 'px';
  }
  const lineOf = e => e.target.closest?.('.line[data-tag]');
  $('code').onmouseover = e => { if (!pinned) tip(lineOf(e)); };
  $('code').onmouseleave = () => { if (!pinned) tip(null); };
  $('code').onclick = e => { const l = lineOf(e); pinned = l === pinned ? null : l; tip(pinned); };

  // ---- moving through the run ----
  function stop() { clearTimeout(timer); timer = 0; }
  function go(i) { at = Math.max(0, Math.min(shown.length - 1, i)); render(); }
  function manual(i) { stop(); go(i); }
  // To the start of this operation, or of the one before if already there.
  // Forward from the last operation goes to the end of the run.
  const prevOp = () => manual(starts.findLast(i => i < at) ?? 0);
  const nextOp = () => manual(starts.find(i => i > at) ?? shown.length - 1);
  // Name the operation under the pointer. On the row of marks that is the nearest mark, which
  // lights up, and a click goes there. On the slider a click goes to the exact step instead.
  function nameOp(e) {
    const box = $('marks').getBoundingClientRect(), last = Math.max(1, shown.length - 1);
    const x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)), far = i => Math.abs(i / last - x);
    const onMarks = !e.buttons && $('marks').contains(e.target);
    const start = onMarks ? starts.reduce((a, b) => far(b) < far(a) ? b : a) : starts.findLast(i => i <= Math.round(x * last));
    const left = 100 * (onMarks ? start / last : x);
    light(onMarks ? start : null);
    $('opname').hidden = false;
    $('opname').textContent = steps[shown[start]].state.phase || 'start';
    $('opname').style.left = left + '%';
    $('opname').style.transform = `translateX(-${left}%)`; // stays inside the timeline
    return start;
  }
  function light(start) {
    [...$('marks').children].forEach((m, i) => m.classList.toggle('on', starts[i] === start));
  }
  function tick() {
    timer = at < shown.length - 1 ? setTimeout(() => {
      at++;
      tick();
      render();
    }, +$('speed').value) : 0;
  }
  function toggle() {
    if (timer) stop();
    else { if (at === shown.length - 1) at = 0; tick(); }
    render();
  }

  function whyDisabled(h) {
    // The methods to turn on, for the call that needs the fewest.
    const [off] = steps.filter(s => s.on.at(-1) === h)
      .map(s => [...new Set(s.on.slice(0, -1))].filter(x => !followed.has(x)))
      .sort((a, b) => a.length - b.length);
    if (!off) return 'Not called in this run';
    return `Called inside ${off.join(' and ')}. Follow into ${off.length > 1 ? 'those' : 'that'} first.`;
  }

  // Refilter the steps, staying at the same point of the run.
  function filter() {
    const here = shown[at] ?? 0;
    shown = visible(steps, followed);
    at = Math.max(0, shown.findLastIndex(i => i <= here));
    if (alg.actions) {
      starts = shown.flatMap((s, i) => i === 0 || steps[s].op !== steps[shown[i - 1]].op ? [i] : []);
      $('marks').innerHTML = starts.map(i => `<i style="left:${100 * i / Math.max(1, shown.length - 1)}%"></i>`).join('');
    }
    const reachable = new Set(steps.filter(s => s.on.slice(0, -1).every(h => followed.has(h))).map(s => s.on.at(-1)));
    all('.follow [data-h]').forEach(b => {
      b.setAttribute('aria-pressed', followed.has(b.dataset.h));
      b.disabled = !reachable.has(b.dataset.h);
      b.title = b.disabled ? whyDisabled(b.dataset.h) : '';
    });
    render();
  }

  // `wanted` holds option values that go with this input.
  function load(text, wanted) {
    input = alg.parse(text); // throws a readable message
    Object.assign(opts, wanted);
    $('text').value = source = text;
    $('error').textContent = '';
    if (alg.actions) $('refused').textContent = '';
    start();
  }

  function start() {
    stop();
    for (const o of options) {
      const c = choices(o, input), box = document.querySelector(`[data-o="${o.key}"]`);
      if (!c.some(([v]) => v === opts[o.key])) opts[o.key] = c[0][0];
      box.innerHTML = c.map(([v, l]) => `<option${v === opts[o.key] ? ' selected' : ''}>${esc(l)}</option>`).join('');
      box.onchange = () => { opts[o.key] = c[box.selectedIndex][0]; start(); };
    }
    if (alg.actions) fillActions();
    steps = record(alg, input, opts);
    shown = [];
    at = 0;
    drawCode();
    drawView(); // new items should not fly in from the old run
    filter();
  }

  // ---- the viewer's own operations ----
  const fields = () => pick(alg.actions.ops, opts);
  function fillActions() {
    const names = Object.keys(fields()), i = Math.max(0, $('op').selectedIndex);
    $('op').innerHTML = names.map(x => `<option>${x}</option>`).join('');
    $('op').selectedIndex = i;
    if (!$('args').children.length) fillArgs();
  }
  function fillArgs() {
    $('args').innerHTML = fields()[$('op').value].map(x => `<input placeholder="${x}" aria-label="${x}" autocomplete="off" autocapitalize="off" spellcheck="false">`).join('');
  }
  // Finish the operation that is running, drop the ones after it, and do this one.
  function act() {
    const boxes = all('#args input'), op = $('op').value, keep = steps[shown[at]].op;
    try { load(extend(alg, source, keep, fields()[op], op, boxes.map(b => b.value.trim()))); } catch (x) { $('refused').textContent = x.message; return; }
    boxes.forEach(b => { b.value = ''; });
    $('demo').value = 'own';
    at = shown.findIndex(i => steps[i].op > keep);
    tick();
    render();
  }
  if (alg.actions) {
    $('op').onchange = () => { fillArgs(); $('refused').textContent = ''; };
    $('track').onpointermove = nameOp;
    $('track').onpointerleave = $('track').onpointercancel = () => { light(null); $('opname').hidden = true; };
    $('marks').onclick = e => manual(nameOp(e));
    $('prevOp').onclick = prevOp;
    $('nextOp').onclick = nextOp;
    $('act').onsubmit = e => { e.preventDefault(); act(); };
  }

  // ---- controls ----
  $('first').onclick = () => manual(0);
  $('prev').onclick = () => manual(at - 1);
  $('next').onclick = () => manual(at + 1);
  $('last').onclick = () => manual(shown.length - 1);
  $('play').onclick = toggle;
  $('pos').oninput = e => manual(+e.target.value);
  $('speed').value = localStorage.getItem('speed') ?? '800';
  $('speed').onchange = () => { localStorage.setItem('speed', $('speed').value); if (timer) { stop(); tick(); } };
  $('demo').onchange = e => { const d = alg.demos[e.target.value]; load(pick(d.text), d.opts); };
  $('views').onclick = e => { const v = e.target.dataset.v; if (v) { view = v; drawView(); render(); } };
  $('lang').onclick = e => { const l = e.target.dataset.l; if (l) { lang = l; localStorage.setItem('lang', l); drawCode(); render(); } };
  document.querySelector('.follow').onclick = e => {
    const { h, all: every } = e.target.dataset;
    if (h) followed.has(h) ? followed.delete(h) : followed.add(h);
    else if (every) Object.keys(alg.helpers).forEach(x => followed.add(x));
    else if (every === '') followed.clear();
    else return;
    filter();
  };
  $('own').onsubmit = e => {
    e.preventDefault();
    try { load($('text').value); } catch (x) { $('error').textContent = x.message; return; }
    $('demo').value = 'own';
    scrollTo({ top: 0 });
  };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { pinned = null; tip(null); }
    const arrow = { ArrowLeft: prevOp, ArrowRight: nextOp }[e.key];
    if (alg.actions && e.shiftKey && arrow && (e.target.id === 'pos' || !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); arrow(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') manual(at + 1);
    else if (e.key === 'ArrowLeft') manual(at - 1);
    else if (e.key === 'Enter' && lineOf(e)) e.target.click();
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
  });

  load(alg.demos[0].text, alg.demos[0].opts);
}
