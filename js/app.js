// User interface. State lives in store.beat; this file draws it and turns gestures into edits.
import { KIT, FAMILIES, sound, color } from './kit.js';
import { PRESETS, build, newTrack, emptyRow } from './presets.js';
import { Player, GROOVES, loadSound, render, wav } from './engine.js';
import { store, clean, toLink, fromLink, loadUserSounds, saveUserSound, removeUserSound, MAX_TRACKS, MAX_PATTERNS } from './store.js';

const $ = id => document.getElementById(id);
/** h('button.cls', {props}, ...children): text is always inserted as text, never as HTML */
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name); if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) { if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b); else if (k === 'data') Object.assign(el.dataset, v); else if (k.startsWith('aria') || k === 'role') el.setAttribute(k.replace(/^aria([A-Z])/, (_, c) => `aria-${c.toLowerCase()}`), v); else el[k] = v; }
  el.append(...kids.filter(x => x !== null && x !== undefined && x !== false)); return el;
}
const press = (el, on) => el.setAttribute('aria-pressed', !!on);
const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11] };
const PADKEYS = '1234qwerasdfzxcv', STRENGTH = [['Accent', 1], ['Normal', .76], ['Ghost', .42]];
const ui = { view: 'steps', pat: 0, bar: 0, sel: 0, pick: 0, strength: 1, follow: true, notes: false };
const player = new Player(() => store.beat);
const beat = () => store.beat, pat = () => beat().pats[ui.pat], row = (i = ui.sel) => pat().d[i], isTone = i => sound(beat().tracks[i]?.snd).melodic;
const level = () => STRENGTH[ui.strength][1];

// ---------- toast and menu ----------
let toastTimer;
function toast(text, action, fn) { const t = $('toast'); t.replaceChildren(h('span', {}, text)); if (action) t.append(h('button', { onclick: () => { t.hidden = true; fn(); } }, action)); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, action ? 5000 : Math.max(2600, text.length * 55)); }
function menu(anchor, items) {
  const m = $('menu'); m.replaceChildren(...items.filter(Boolean).map(([label, fn, bad]) => h(`button${bad ? '.bad' : ''}`, { role: 'menuitem', onclick: () => { m.hidden = true; fn(); } }, label))); m.hidden = false;
  const a = anchor.getBoundingClientRect(), b = m.getBoundingClientRect(); m.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, a.right - b.width))}px`; m.style.top = `${a.bottom + b.height + 8 > innerHeight ? Math.max(8, a.top - b.height - 6) : a.bottom + 6}px`; m.querySelector('button')?.focus({ preventScroll: true });
}
addEventListener('pointerdown', e => { if (!$('menu').hidden && !$('menu').contains(e.target)) $('menu').hidden = true; }, true);

// ---------- presets ----------
function drawGenres() {
  $('genres').replaceChildren(...PRESETS.map(p => {
    const el = h('button.genre', { style: { '--c': FAMILIES[p.fam].color }, data: { id: p.id }, onclick: () => loadPreset(p.id) }, h('b', {}, p.name), h('span', {}, p.id === 'blank' ? p.from : `${p.bpm} · ${p.from}`));
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 128 15'); svg.setAttribute('preserveAspectRatio', 'none');
    const b = build(p.id), rows = b.tracks.map((t, i) => ({ c: color(t.snd), s: b.pats[0].d[i].s.slice(0, 16), tone: sound(t.snd).melodic })).filter(r => !r.tone && r.s.some(Boolean)).slice(0, 3);
    rows.forEach((r, y) => r.s.forEach((v, x) => { if (!v) return; const q = document.createElementNS(ns, 'rect'); for (const [k, n] of Object.entries({ x: x * 8, y: y * 5, width: 6.5, height: 3.6, rx: 1, fill: r.c, opacity: .4 + v * .6 })) q.setAttribute(k, n); svg.append(q); }));
    el.append(svg); return el;
  }));
}
let loadToken;
async function loadPreset(id) {
  const token = loadToken = {}, b = build(id), first = !player.playing && !store.dirty; markGenre(id);
  const on = player.playing; if (on) await Promise.all(b.tracks.map(t => loadSound(t.snd).catch(() => 0))); if (token !== loadToken) return;
  if (player.song) player.stop();
  store.replace(b); if (!first) toast(`${b.name} loaded`, 'Undo', () => store.undo());
  if (!on && id !== 'blank') start();
}
function markGenre(id = beat().preset) { for (const el of $('genres').children) press(el, el.dataset.id === id); }

// ---------- patterns ----------
function drawPatterns() {
  const chips = beat().pats.map((p, i) => {
    const el = h('button.chip', { onclick: () => pickPattern(i), title: p.fill ? 'Fill: plays once, then returns' : '' }, p.name, p.fill ? h('small', {}, 'fill') : p.bars > 1 ? h('small', {}, `${p.bars} bars`) : null);
    if (i === ui.pat) el.append(h('span.more', { role: 'button', ariaLabel: `Options for ${p.name}`, onclick: e => { e.stopPropagation(); patternMenu(el, i); } }, '⋮')); return el;
  });
  if (beat().pats.length < MAX_PATTERNS) chips.push(h('button.chip', { ariaLabel: 'New pattern', onclick: e => menu(e.currentTarget, [['Copy this pattern', () => addPattern(true)], ['New empty pattern', () => addPattern(false)]]) }, '+'));
  $('patChips').replaceChildren(...chips); markPatterns();
}
function markPatterns() { beat().pats.forEach((_, i) => { const el = $('patChips').children[i]; if (!el) return; press(el, i === ui.pat); el.classList.toggle('live', player.playing && player.pat === i); el.classList.toggle('queued', player.queued === i); }); }
function pickPattern(i) { const change = ui.pat !== i; ui.pat = i; player.cue(i); if (change) { ui.bar = 0; drawPatterns(); drawSteps(); } }
function addPattern(copy) { store.mark(); const p = copy ? structuredClone(pat()) : { name: '', bars: pat().bars, fill: false, d: beat().tracks.map(() => emptyRow(pat().bars)) }; let n = 65; while (beat().pats.some(x => x.name === String.fromCharCode(n))) n++; p.name = String.fromCharCode(n); p.fill = false; beat().pats.push(p); ui.pat = beat().pats.length - 1; ui.bar = 0; if (!player.playing) player.cue(ui.pat); store.changed('load-keep'); toast(`Pattern ${p.name} added`); }
function patternMenu(el, i) {
  const p = beat().pats[i], bars = n => [`${p.bars === n ? '✓ ' : ''}${n} bar${n > 1 ? 's' : ''}`, () => setBars(p, n)];
  menu(el, [['Rename', () => { const n = prompt('Pattern name', p.name)?.trim(); if (n) { store.mark(); p.name = n.slice(0, 24); store.changed('load-keep'); } }], bars(1), bars(2), bars(4),
    [p.fill ? 'Loop this pattern' : 'Play once, then return (fill)', () => { store.mark(); p.fill = !p.fill; if (!p.fill && player.pat === i) player.home = i; store.changed('load-keep'); }],
    ['Clear all steps', () => { store.mark(); p.d = p.d.map(() => emptyRow(p.bars)); store.changed('steps'); toast('Pattern cleared', 'Undo', () => store.undo()); }],
    beat().pats.length > 1 && ['Delete pattern', () => { store.mark(); beat().pats.splice(i, 1); beat().song = beat().song.filter(b => b[0] !== i).map(([a, r]) => [a > i ? a - 1 : a, r]); ui.pat = Math.max(0, i - 1); player.pat = player.home = ui.pat; player.queued = null; store.changed('load-keep'); toast('Pattern deleted', 'Undo', () => store.undo()); }, true]]);
}
function setBars(p, n) {
  if (p.bars === n) return; store.mark(); const old = p.bars * 16, len = n * 16;
  p.d = p.d.map(r => { const o = emptyRow(n); for (let j = 0; j < len; j++) { const k = j % old; o.s[j] = r.s[k]; if (r.r[k]) o.r[j] = r.r[k]; if (r.n[k]) o.n[j] = [...r.n[k]]; } return o; });
  p.bars = n; ui.bar = Math.min(ui.bar, n - 1); store.changed('load-keep');
}

// ---------- step grid ----------
const cells = [], labels = []; let head;
function drawSteps() {
  const b = beat(); ui.sel = Math.max(0, Math.min(ui.sel, b.tracks.length - 1)); cells.length = labels.length = 0;
  $('bars').replaceChildren(...Array.from({ length: pat().bars }, (_, k) => h('button', { ariaLabel: `Bar ${k + 1}`, onclick: () => { ui.bar = k; if (player.playing) setFollow(false); paint(); } }, String(k + 1)))); $('bars').hidden = $('follow').hidden = pat().bars < 2;
  head = h('div.head', { hidden: true });
  $('grid').replaceChildren(...b.tracks.map((t, i) => {
    const s = sound(t.snd), label = h('button.name', { onclick: () => { select(i); tapTrack(i, .95); }, title: s.name }, s.short); labels.push(label); const line = [];
    const el = h('div.row', { style: { '--c': color(t.snd) } }, label, ...Array.from({ length: 16 }, (_, k) => { const c = h('button.cell', { data: { t: i, k } }); line.push(c); return c; })); cells.push(line); return el;
  }), head);
  $('addTrack').hidden = b.tracks.length >= MAX_TRACKS; paint(); drawInspector();
}
const pitch = ns => Math.max(0, Math.min(1, ((ns.reduce((a, x) => a + x, 0) / ns.length) + 7) / 31));
function paintCell(c, r, j, tone) {
  const v = r.s[j], roll = r.r[j] || 1; c.style.setProperty('--v', v); c.style.setProperty('--r', roll); c.classList.toggle('tone', !!(tone && v)); if (tone && v) c.style.setProperty('--p', pitch(r.n[j] || [0]));
  for (const n of [2, 3, 4]) c.classList.toggle(`r${n}`, v > 0 && roll === n); press(c, v > 0);
}
function paint() {
  const b = beat(), solo = b.tracks.some(t => t.solo); ui.bar = Math.min(ui.bar, pat().bars - 1);
  cells.forEach((line, i) => { const r = row(i), tone = isTone(i), name = sound(b.tracks[i].snd).name; line.forEach((c, k) => { const j = ui.bar * 16 + k; paintCell(c, r, j, tone); c.setAttribute('aria-label', `${name}, step ${j + 1}`); }); const el = line[0].parentNode; el.classList.toggle('sel', i === ui.sel); el.classList.toggle('off', b.tracks[i].mute || (solo && !b.tracks[i].solo)); });
  [...$('bars').children].forEach((x, k) => press(x, k === ui.bar)); paintInspector();
}
function select(i) { if (i === ui.sel && $('inspector').childElementCount) return; ui.sel = i; paint(); drawInspector(); }
function setFollow(on) { ui.follow = on; press($('follow'), on); }

/** Change one step. Melody tracks keep or inherit the nearest earlier note. */
function setStep(i, j, v) {
  const r = row(i); r.s[j] = v; if (!v) { delete r.r[j]; delete r.n[j]; return; }
  if (isTone(i) && !r.n[j]) { let k = j; while (k >= 0 && !r.n[k]) k--; r.n[j] = [...(r.n[k] || [0])]; }
}
function preview(i, j) { if (!player.playing) tapTrack(i, row(i).s[j], isTone(i) ? row(i).n[j] : null); }

// Tap toggles, sideways drag paints, long press or right click cycles strength. Vertical swipes still scroll the page.
let paintJob = null;
const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#grid .cell'); return c && { i: +c.dataset.t, j: ui.bar * 16 + +c.dataset.k }; };
function applyPaint(p) { const key = `${p.i}:${p.j}`; if (paintJob.done.has(key)) return; paintJob.done.add(key); setStep(p.i, p.j, paintJob.value); if (paintJob.value && paintJob.done.size === 1) preview(p.i, p.j); store.changed('steps'); }
function beginPaint() { if (paintJob.started) return; paintJob.started = true; clearTimeout(paintJob.long); store.mark(); if (paintJob.at.i !== ui.sel) select(paintJob.at.i); applyPaint(paintJob.at); }
$('grid').addEventListener('pointerdown', e => {
  const at = cellAt(e); if (!at || e.button > 0) return; const v = row(at.i).s[at.j];
  paintJob = { id: e.pointerId, at, x: e.clientX, y: e.clientY, value: v ? 0 : level(), done: new Set(), started: false }; const job = paintJob;
  job.long = setTimeout(() => { if (paintJob === job && !job.started) { paintJob = null; cycle(at); navigator.vibrate?.(12); } }, 430); if (e.pointerType === 'mouse') beginPaint(); else e.target.releasePointerCapture?.(e.pointerId);
});
addEventListener('pointermove', e => { if (!paintJob || e.pointerId !== paintJob.id) return; const dx = Math.abs(e.clientX - paintJob.x), dy = Math.abs(e.clientY - paintJob.y); if (!paintJob.started && dx > 9 && dx > dy) beginPaint(); if (paintJob.started) { const at = cellAt(e); if (at && at.i === paintJob.at.i) applyPaint(at); } });
addEventListener('pointerup', e => { if (!paintJob || e.pointerId !== paintJob.id) return; if (!paintJob.started) beginPaint(); clearTimeout(paintJob.long); paintJob = null; });
addEventListener('pointercancel', () => { if (paintJob) { clearTimeout(paintJob.long); paintJob = null; } });
$('grid').addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch' || matchMedia('(pointer:coarse)').matches) return; const at = cellAt(e); if (at) cycle(at); });
$('grid').addEventListener('click', e => { if (e.detail === 0 && e.target.matches('.cell')) { const i = +e.target.dataset.t, j = ui.bar * 16 + +e.target.dataset.k; store.mark(); setStep(i, j, row(i).s[j] ? 0 : level()); select(i); store.changed('steps'); preview(i, j); } });   // keyboard
function cycle({ i, j }) { store.mark(); const v = row(i).s[j], k = STRENGTH.findIndex(([, x]) => Math.abs(x - v) < .14); setStep(i, j, STRENGTH[v ? (k + 1) % 3 : 0][1]); select(i); store.changed('steps'); preview(i, j); }

/** ¡Dale!: sprinkle ghost notes and a closing roll without touching the backbone of the groove */
function dale() {
  store.mark(); const p = pat(), n = p.bars * 16, rnd = Math.random, perc = beat().tracks.map((t, i) => i).filter(i => !isTone(i) && row(i).s.some(Boolean) && !/kick|808|horn|crash|whistle/.test(beat().tracks[i].snd));
  if (!perc.length) { toast('Add a few hits first, then ¡dale!'); return; }
  for (const i of perc) { const r = row(i), full = r.s.filter(Boolean).length / n; for (let j = 0; j < n; j++) { if (!r.s[j] && j % 4 !== 0 && rnd() < .07 * (1 - full)) r.s[j] = rnd() < .7 ? .42 : .6; else if (r.s[j] && j % 4 !== 0 && rnd() < .06) setStep(i, j, 0); else if (r.s[j] && rnd() < .05) r.r[j] = 2; } }
  const i = perc[Math.floor(rnd() * perc.length)], r = row(i); for (let j = n - 4; j < n; j++) if (rnd() < .6) { r.s[j] = .6 + .1 * (j - n + 4); if (rnd() < .5) r.r[j] = rnd() < .5 ? 3 : 2; }
  store.changed('steps'); toast('¡Dale! Variation added', 'Undo', () => store.undo());
}

// ---------- inspector ----------
function slider(label, get, set, min, max, fmt = v => v, tag = label, what = 'mix') {
  const out = h('output'), inp = h('input', { type: 'range', min, max, step: 1, ariaLabel: label }), show = () => { const v = +inp.value; out.textContent = fmt(v); const at = x => (x - min) / (max - min) * 100, lo = min < 0 ? at(0) : 0; inp.style.setProperty('--a', `${Math.min(lo, at(v))}%`); inp.style.setProperty('--f', `${Math.max(lo, at(v))}%`); };
  inp.value = get(); show(); inp.oninput = () => { store.mark(tag); set(+inp.value); show(); store.changed(what); }; const home = +inp.value; inp.ondblclick = () => { inp.value = home; inp.oninput(); };
  const el = h('label.sl', {}, h('span', {}, label), inp, out); el.sync = () => { inp.value = get(); show(); }; return el;
}
const pct = v => `${v}%`, panf = v => v ? `${Math.abs(v)}${v < 0 ? 'L' : 'R'}` : 'C', plus = v => v > 0 ? `+${v}` : String(v);
let big = [], roll = null, pickRow;
function drawInspector() {
  const b = beat(), t = b.tracks[ui.sel], box = $('inspector'); big = []; roll = null; box.hidden = !t || ui.view === 'song' || ui.view === 'mix'; if (!t) return; const s = sound(t.snd), i = ui.sel; box.style.setProperty('--c', color(t.snd));
  const mute = h('button.sq', { onclick: () => { store.mark(); t.mute = !t.mute; store.changed('mix'); }, ariaLabel: 'Mute', title: 'Mute' }, 'M'), solo = h('button.sq.solo', { onclick: () => { store.mark(); t.solo = !t.solo; store.changed('mix'); }, ariaLabel: 'Solo', title: 'Solo' }, 'S'); press(mute, t.mute); press(solo, t.solo);
  const more = h('button.sq', { ariaLabel: 'Track options', onclick: () => menu(more, [['Swap sound', () => openSounds(i)], b.tracks.length < MAX_TRACKS && ['Duplicate track', () => { store.mark(); b.tracks.splice(i + 1, 0, structuredClone(t)); b.pats.forEach(p => p.d.splice(i + 1, 0, structuredClone(p.d[i]))); ui.sel = i + 1; store.changed('load-keep'); }],
    i > 0 && ['Move up', () => moveTrack(i, i - 1)], i < b.tracks.length - 1 && ['Move down', () => moveTrack(i, i + 1)],
    b.tracks.length > 1 && ['Delete track', () => { store.mark(); b.tracks.splice(i, 1); b.pats.forEach(p => p.d.splice(i, 1)); store.changed('load-keep'); toast(`${s.name} removed`, 'Undo', () => store.undo()); }, true]]) }, '⋮');
  box.replaceChildren(h('div.ins-head', {}, h('button.ins-name', { onclick: () => openSounds(i), title: 'Swap sound' }, s.name, h('small', {}, 'Tap to swap sound')), mute, solo, more));
  if (s.melodic) drawRoll(box); else {
    const g = h('div.big'); for (let k = 0; k < 16; k++) { const c = h('button.cell', { data: { k } }, h('span', {}, String(k + 1))); big.push(c); g.append(c); } box.append(g); bigGestures(g);
    pickRow = h('div.ins-row', { role: 'group', ariaLabel: 'Roll' }); box.append(pickRow);
  }
  const act = (label, title, fn) => h('button.ghost', { title, onclick: () => { store.mark(); fn(row()); store.changed('steps'); } }, label), shift = d => r => { const n = r.s.length, o = structuredClone(r); r.r = {}; r.n = {}; for (let j = 0; j < n; j++) { const k = (j + d + n) % n; r.s[k] = o.s[j]; if (o.r[j]) r.r[k] = o.r[j]; if (o.n[j]) r.n[k] = o.n[j]; } }, every = (m, off) => r => { for (let j = 0; j < r.s.length; j++) setStep(i, j, j % m === off ? level() : 0); };
  box.append(h('div.ins-row', {}, act('◀', 'Shift one step earlier', shift(-1)), act('▶', 'Shift one step later', shift(1)), !s.melodic && act('Every 2', 'A hit every 2 steps', every(2, 0)), !s.melodic && act('Every 4', 'A hit on every beat', every(4, 0)), !s.melodic && act('Offbeat', 'A hit between beats', every(4, 2)), pat().bars > 1 && act('Bar → all', 'Copy this bar to every bar', r => { const from = ui.bar * 16; for (let j = 0; j < r.s.length; j++) { const k = from + j % 16; if (k === j) continue; r.s[j] = r.s[k]; delete r.r[j]; delete r.n[j]; if (r.r[k]) r.r[j] = r.r[k]; if (r.n[k]) r.n[j] = [...r.n[k]]; } }), act('Clear', 'Remove every hit on this track', r => Object.assign(r, emptyRow(pat().bars)))));
  const f = (label, key, min, max, fmt) => slider(label, () => t[key], v => { t[key] = v; }, min, max, fmt, `${key}${i}`);
  box.append(h('div.sliders', {}, f('Volume', 'vol', 0, 120), f('Pan', 'pan', -100, 100, panf), f('Tune', 'tune', -12, 12, plus), f('Tone', 'tone', 0, 100, pct), f('Length', 'decay', 2, 100, pct), f('Room', 'room', 0, 100, pct), f('Echo', 'echo', 0, 100, pct))); paintInspector();
}
function moveTrack(a, z) { store.mark(); const b = beat(); b.tracks.splice(z, 0, ...b.tracks.splice(a, 1)); b.pats.forEach(p => p.d.splice(z, 0, ...p.d.splice(a, 1))); ui.sel = z; store.changed('load-keep'); }
function paintInspector() {
  if (!beat().tracks[ui.sel]) return; const r = row(), base = ui.bar * 16;
  if (big.length) {
    big.forEach((c, k) => { paintCell(c, r, base + k, false); c.classList.toggle('low', r.s[base + k] < .72); c.classList.toggle('pick', k === ui.pick); c.setAttribute('aria-label', `Step ${base + k + 1}`); }); const j = base + ui.pick, on = r.s[j] > 0;
    pickRow.replaceChildren(h('label', {}, on ? `Step ${j + 1}` : `Step ${j + 1} is empty. Drag up for a harder hit`), ...(on ? [1, 2, 3, 4].map(n => { const x = h('button.ghost', { onclick: () => { store.mark(); if (n > 1) r.r[j] = n; else delete r.r[j]; store.changed('steps'); preview(ui.sel, j); } }, n > 1 ? `Roll ×${n}` : 'Single'); press(x, (r.r[j] || 1) === n); if ((r.r[j] || 1) === n) x.style.outline = '2px solid var(--c)'; return x; }) : []));
  }
  if (roll) roll.forEach(({ n, line }) => line.forEach((c, k) => { const j = base + k; c.classList.toggle('on', r.s[j] > 0 && (r.n[j] || [0]).includes(n)); c.style.opacity = c.classList.contains('on') ? .5 + r.s[j] / 2 : ''; }));
}
function bigGestures(g) {
  let job; g.onpointerdown = e => { const c = e.target.closest('.cell'); if (!c) return; e.preventDefault(); g.setPointerCapture(e.pointerId); const k = +c.dataset.k, j = ui.bar * 16 + k; ui.pick = k; job = { j, y: e.clientY, was: row().s[j], moved: false }; paintInspector(); };
  g.onpointermove = e => { if (!job) return; const d = job.y - e.clientY; if (!job.moved && Math.abs(d) < 6) return; if (!job.moved) { job.moved = true; store.mark(); } const v = Math.max(.12, Math.min(1, (job.was || .4) + d / 90)); setStep(ui.sel, job.j, Math.round(v * 100) / 100); store.changed('steps'); };
  g.onpointerup = () => { if (!job) return; if (!job.moved) { store.mark(); setStep(ui.sel, job.j, job.was ? 0 : level()); store.changed('steps'); } if (row().s[job.j]) preview(ui.sel, job.j); job = null; }; g.onpointercancel = () => { job = null; };
  g.onclick = e => { if (e.detail === 0) { const k = +e.target.closest('.cell').dataset.k, j = ui.bar * 16 + k; ui.pick = k; store.mark(); setStep(ui.sel, j, row().s[j] ? 0 : level()); store.changed('steps'); } };
}
const noteName = n => KEYS[((beat().key + n) % 12 + 12) % 12];
function scaleNotes(lo, hi) { const sc = SCALES[beat().scale], out = []; for (let n = hi; n >= lo; n--) if (sc.includes(((n % 12) + 12) % 12)) out.push(n); return out; }
function drawRoll(box) {
  const used = new Set(beat().pats.flatMap(p => Object.values(p.d[ui.sel].n).flat())), bass = sound(beat().tracks[ui.sel].snd).base < 48, ns = [...new Set([...scaleNotes(bass ? -7 : 0, bass ? 12 : 24), ...used])].sort((a, b) => b - a), g = h('div.roll', { role: 'group', ariaLabel: 'Notes' }); roll = [];
  for (const n of ns) {
    const root = ((n % 12) + 12) % 12 === 0, line = Array.from({ length: 16 }, (_, k) => h(`button${root ? '.root' : ''}${k % 8 < 4 ? '.q' : ''}`, { ariaLabel: `${noteName(n)}, step ${k + 1}`, onclick: () => {
      const r = row(), j = ui.bar * 16 + k, cur = r.s[j] ? r.n[j] || [0] : []; store.mark(); const next = cur.includes(n) ? cur.filter(x => x !== n) : sound(beat().tracks[ui.sel].snd).mono ? [n] : [...cur, n].slice(-6); if (next.length) { r.n[j] = next; r.s[j] ||= level(); } else setStep(ui.sel, j, 0); store.changed('steps'); if (next.includes(n)) preview(ui.sel, j);
    } })); roll.push({ n, line }); g.append(h(`b${root ? '.root' : ''}`, {}, noteName(n)), ...line);
  }
  box.append(g); requestAnimationFrame(() => { const i = ns.findIndex(n => used.size ? n <= Math.max(...used) : n <= 12); g.scrollTop = Math.max(0, i * 21 - 21); });
}

// ---------- pads ----------
const pads = []; let padNotes = [];
function drawPads() {
  const b = beat(), tone = isTone(ui.sel), notes = ui.notes && tone; pads.length = 0;
  $('padMode').replaceChildren(...[['Drums', false], ['Notes', true]].map(([n, v]) => { const x = h('button', { onclick: () => { if (v && !isTone(ui.sel)) { const i = b.tracks.findIndex((_, k) => isTone(k)); if (i < 0) { toast('Add a bass or melody sound first'); return; } select(i); } ui.notes = v; drawPads(); } }, n); press(x, notes === v); return x; }));
  $('padHint').textContent = notes ? `Playing ${sound(b.tracks[ui.sel].snd).name} in ${KEYS[b.key]} ${b.scale}` : 'Press Rec to capture what you play';
  const bass = tone && sound(b.tracks[ui.sel].snd).base < 48; padNotes = notes ? scaleNotes(bass ? -5 : 0, 36).reverse().slice(0, 16) : [];
  $('padGrid').replaceChildren(...Array.from({ length: 16 }, (_, k) => {
    const t = notes ? b.tracks[ui.sel] : b.tracks[k], kbd = h('kbd', {}, PADKEYS[k]), fine = matchMedia('(hover:hover)').matches;
    if (!t) return h('button.pad.empty', { onclick: () => openSounds(-1) }, '+ Add');
    const p = h(`button.pad${!notes && k === ui.sel ? '.sel' : ''}`, { style: { '--c': color(t.snd) } }, notes ? noteName(padNotes[k]) : sound(t.snd).short, fine ? kbd : null);
    p.onpointerdown = e => { e.preventDefault(); playPad(k); }; p.onclick = e => { if (e.detail === 0) playPad(k); }; pads[k] = p; return p;
  }));
}
function warnSlow() {   // once, and as a message, so the pads never move under your fingers
  const ms = player.deviceDelay; if (ms < 120 || warnSlow.done) return; warnSlow.done = true;
  toast(`Your speaker or headphones add about ${ms} ms. Bluetooth is slow for pads: try wired or the built-in speaker.`);
}
let redraw, hintTimer;
function playPad(k) {
  if (!pads[k]) return; const i = ui.notes && isTone(ui.sel) ? ui.sel : k; tapTrack(i, level(), ui.notes && isTone(i) ? [padNotes[k]] : null); flash(pads[k]);   // sound first, drawing after
  if (i !== ui.sel) { pads[ui.sel]?.classList.remove('sel'); pads[k].classList.add('sel'); ui.sel = i; clearTimeout(redraw); redraw = setTimeout(() => { paint(); drawInspector(); }, 250); }
  clearTimeout(hintTimer); hintTimer = setTimeout(warnSlow, 400);
}
function flash(el) { if (!el) return; el.classList.add('hit'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('hit'), 90); }
let recMarked = false;
let repaint;
function tapTrack(i, vel, notes) {
  const t = beat().tracks[i]; if (!t) return; const go = () => strike(i, vel, notes); if (player.hot(t.snd)) return go();
  return player.unlock().then(() => loadSound(t.snd)).then(go, () => toast(`${sound(t.snd).name} could not be loaded`));
}
function strike(i, vel, notes) {
  const t = beat().tracks[i]; if (!t) return; let spot; const ns = notes || [isTone(i) ? 12 * (sound(t.snd).base >= 48) : 0]; ns.forEach(n => { spot = player.hit(i, vel, n) || spot; }); if (!spot) return;
  if (!recMarked) { store.mark(); recMarked = true; } const p = beat().pats[spot.pat], r = p.d[i]; r.s[spot.j] = vel; if (isTone(i)) r.n[spot.j] = [...new Set([...(sound(t.snd).mono ? [] : r.n[spot.j] || []), ...ns])];
  clearTimeout(repaint); repaint = setTimeout(() => store.changed('steps'), 0);
}
const FX = [['filter', 'Filter'], ['echo', 'Echo'], ['roll', 'Repique'], ['cut', 'Corte']];
$('fxRow').replaceChildren(...FX.map(([id, name]) => { const b = h('button', { title: 'Hold' }, name), set = on => { b.classList.toggle('on', on); player.fx(id, on); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); }; b.onpointerup = b.onpointercancel = () => set(false); b.onkeydown = e => { if (e.key === 'Enter' && !e.repeat) set(true); }; b.onkeyup = b.onblur = () => set(false); b.oncontextmenu = e => e.preventDefault(); return b; }));

// ---------- song ----------
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, songSecs = () => beat().song.reduce((a, [p, n]) => a + beat().pats[p].bars * n, 0) * 240 / beat().bpm;
function drawSong() {
  const b = beat(), edit = fn => { store.mark(); if (player.song) player.stop(); fn(); store.changed('song'); };
  $('songLine').replaceChildren(...(b.song.length ? b.song.map((x, k) => h(`div.block${b.pats[x[0]].fill ? '.fill' : ''}`, {}, h('div', {}, h('b', {}, b.pats[x[0]].name), h('button', { ariaLabel: 'Remove', onclick: () => edit(() => b.song.splice(k, 1)) }, '×')), h('div', {}, h('button', { ariaLabel: 'Fewer repeats', onclick: () => edit(() => { x[1] = Math.max(1, x[1] - 1); }) }, '−'), h('span', {}, `×${x[1]}`), h('button', { ariaLabel: 'More repeats', onclick: () => edit(() => { x[1] = Math.min(16, x[1] + 1); }) }, '+'), h('button', { ariaLabel: 'Move earlier', disabled: k === 0, onclick: () => edit(() => b.song.splice(k - 1, 0, ...b.song.splice(k, 1))) }, '←')))) : [h('p.hint', {}, 'Empty. Add patterns below in the order you want them, or let RITMO arrange it.')]));
  $('songAdd').replaceChildren(...b.pats.map((p, i) => h('button.chip', { onclick: () => { if (b.song.length > 63) return; edit(() => { const z = b.song.at(-1); if (z && z[0] === i && z[1] < 16) z[1]++; else b.song.push([i, 1]); }); } }, `+ ${p.name}`)));
  $('songLen').textContent = b.song.length ? `${clock(songSecs())} long` : ''; $('playSong').disabled = $('clearSong').disabled = !b.song.length; $('playSong').textContent = player.song ? 'Stop song' : 'Play song';
}
function autoSong() {
  const b = beat(), used = p => p.d.some(r => r.s.some(Boolean)), main = b.pats.map((p, i) => i).filter(i => !b.pats[i].fill && used(b.pats[i]) && b.pats[i].name !== 'Intro'), fills = b.pats.map((p, i) => i).filter(i => b.pats[i].fill && used(b.pats[i])), intro = b.pats.findIndex(p => p.name === 'Intro'); if (!main.length) { toast('Make a pattern first'); return; }
  store.mark(); if (player.song) player.stop(); const reps = i => Math.max(1, Math.round(8 / b.pats[i].bars)), s = []; if (intro >= 0) s.push([intro, 1]); [main[0], main[1] ?? main[0], main[2] ?? main[0], main[1] ?? main[0]].forEach((m, k, all) => { s.push([m, reps(m)]); if (fills.length) s.push([fills[k === all.length - 1 ? fills.length - 1 : k % fills.length], 1]); }); b.song = s; store.changed('song'); toast('Song arranged', 'Undo', () => store.undo());
}

// ---------- mix ----------
function pickList(label, value, options, set) { const s = h('select', { ariaLabel: label, onchange: () => { store.mark(); set(s.value); store.changed('key'); } }, ...options.map(([v, n]) => h('option', { value: v }, n))); s.value = value; return h('label.sl', {}, h('span', {}, label), s); }
const FEELS = { straight: 'Straight', tipico: 'Típico (from a live take)', bachata: 'Bachata', salsa: 'Salsa', dembow: 'Dembow' };
function drawMix() {
  const b = beat(), m = b.master, f = (l, k, a, z, fmt) => slider(l, () => m[k], v => { m[k] = v; }, a, z, fmt, `m${k}`);
  $('master').replaceChildren(f('Volume', 'vol', 0, 100), f('Drive', 'drive', 0, 100, pct), f('Room', 'room', 0, 100, pct), f('Bass', 'bass', -12, 12, plus), f('Treble', 'treble', -12, 12, plus));
  $('groove').replaceChildren(grooveSlider('Swing', 'swing', 70), grooveSlider('Sabor', 'sabor', 100), pickList('Feel', b.groove, Object.keys(GROOVES).map(k => [k, FEELS[k]]), v => { b.groove = v; }), pickList('Key', b.key, KEYS.map((n, i) => [i, n]), v => { b.key = +v; }), pickList('Scale', b.scale, [['minor', 'Minor'], ['major', 'Major']], v => { b.scale = v; }));
  $('strips').replaceChildren(...['', '.two'].map(c => h('div.strip.cap' + c, {}, h('span', {}, 'Sound'), h('span', {}, 'Volume'), h('span', {}, 'Pan'))), ...b.tracks.map((t, i) => { const mu = h('button.sq', { ariaLabel: 'Mute', onclick: () => { store.mark(); t.mute = !t.mute; press(mu, t.mute); store.changed('mix'); } }, 'M'), so = h('button.sq.solo', { ariaLabel: 'Solo', onclick: () => { store.mark(); t.solo = !t.solo; press(so, t.solo); store.changed('mix'); } }, 'S'); press(mu, t.mute); press(so, t.solo);
    const raw = (l, k, a, z) => slider(`${sound(t.snd).name} ${l}`, () => t[k], v => { t[k] = v; }, a, z, undefined, `${k}${i}`).children[1]; return h('div.strip', { style: { '--c': color(t.snd) } }, h('button', { onclick: () => { ui.sel = i; tapTrack(i, .95); } }, sound(t.snd).short), raw('volume', 'vol', 0, 120), raw('pan', 'pan', -100, 100), mu, so); }));
}
const grooveSlider = (l, k, z) => slider(l, () => beat()[k], v => { beat()[k] = v; }, 0, z, pct, k, 'groove');
function drawDesk() { $('deskGroove').replaceChildren(grooveSlider('Swing', 'swing', 70), grooveSlider('Sabor', 'sabor', 100)); }

// ---------- views ----------
function show(v) {
  ui.view = v; for (const t of $('tabs').children) t.setAttribute('aria-selected', t.dataset.view === v); for (const k of ['steps', 'pads', 'song', 'mix']) $(`v-${k}`).hidden = k !== v; if (v === 'pads') drawPads(); if (v === 'song') drawSong(); if (v === 'mix') drawMix(); drawInspector();
}
$('tabs').onclick = e => { if (!e.target.dataset.view) return; show(e.target.dataset.view); if (ui.view === 'pads') player.unlock().catch(() => 0); };   // start audio before the first pad is hit
document.addEventListener('visibilitychange', () => { if (!document.hidden && player.ctx && player.ctx.state !== 'running') player.ctx.resume().catch(() => 0); });

// ---------- transport ----------
let wake;
async function start(opt = {}) { try { await player.play(opt); wake = await navigator.wakeLock?.request('screen').catch(() => null); } catch (e) { console.error(e); toast('Audio could not start. Tap play again.'); } }
$('play').onclick = () => player.playing ? player.stop() : start();
$('playSong').onclick = () => player.song ? player.stop() : start({ song: true });
$('rec').onclick = () => { recMarked = false; if (player.playing) { player.recording = !player.recording; if (player.recording) { if (player.song) { player.stop(); start({ record: true, countIn: true }); } ui.pat = player.pat; drawPatterns(); drawSteps(); } player.emit('state'); } else { player.pat = player.home = ui.pat; start({ record: true, countIn: true }); if (ui.view !== 'pads') show('pads'); } };
function setBpm(v) { v = Math.round(+v); if (!v) { $('bpm').value = beat().bpm; return; } store.mark('bpm'); beat().bpm = Math.max(50, Math.min(230, v)); store.changed('tempo'); }
$('bpm').onchange = () => setBpm($('bpm').value); $('bpm').onfocus = () => $('bpm').select(); $('bpm').onkeydown = e => { if (e.key === 'Enter') $('bpm').blur(); if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setBpm(beat().bpm + (e.key === 'ArrowUp' ? 1 : -1)); } };
for (const [id, d] of [['bpmDown', -1], ['bpmUp', 1]]) { let t; const off = () => { clearTimeout(t); clearInterval(t); }; $(id).onpointerdown = () => { setBpm(beat().bpm + d); t = setTimeout(() => { t = setInterval(() => setBpm(beat().bpm + d), 70); }, 380); }; $(id).onpointerup = $(id).onpointerleave = $(id).onpointercancel = off; $(id).onclick = e => { if (e.detail === 0) setBpm(beat().bpm + d); }; }
let taps = []; $('tapTempo').onclick = () => { const t = performance.now(); if (t - taps.at(-1) > 1800) taps = []; taps.push(t); taps = taps.slice(-6); if (taps.length > 2) setBpm(60000 * (taps.length - 1) / (taps.at(-1) - taps[0])); };
$('click').onclick = () => { player.metronome = !player.metronome; press($('click'), player.metronome); };
$('undo').onclick = () => store.undo(); $('redo').onclick = () => store.redo(); $('follow').onclick = () => setFollow(!ui.follow); $('dale').onclick = dale; $('addTrack').onclick = () => openSounds(-1); $('autoSong').onclick = autoSong; $('clearSong').onclick = () => { store.mark(); if (player.song) player.stop(); beat().song = []; store.changed('song'); toast('Song cleared', 'Undo', () => store.undo()); };
$('strength').replaceChildren(...STRENGTH.map(([n, v], k) => { const b = h('button', { title: `${n} hits`, ariaLabel: `${n} hits`, onclick: () => { ui.strength = k; [...$('strength').children].forEach((x, q) => press(x, q === k)); } }, h('i', { style: { height: `${Math.round(5 + v * 11)}px` } }), n); press(b, k === ui.strength); return b; }));

player.on('error', toast);
player.on('state', () => { const on = player.playing; $('play').classList.toggle('on', on); $('play').setAttribute('aria-label', on ? 'Stop' : 'Play'); press($('rec'), player.recording); markPatterns(); if (on) startFrames(); else { wake?.release?.(); wake = null; $('now').textContent = 'Ready'; clearHead(); } if (ui.view === 'song') drawSong(); });
let lastHead = -1;
function clearHead() { if (head) head.hidden = true; big.forEach(c => c.classList.remove('now')); roll?.forEach(r => r.line.forEach(c => c.classList.remove('now'))); [...$('leds').children].forEach(x => x.classList.remove('on')); $('meter').style.transform = 'scaleY(0)'; lastHead = -1; }
let meter = 0, looping = false;
const meterShown = matchMedia('(min-width:700px)');
/** The loop sleeps when stopped and between steps: constant redraws make touches wait their turn */
function startFrames() { if (!looping) { looping = true; requestAnimationFrame(frame); } }
function frame() {
  if (!player.playing && !player.visual.length) { looping = false; return; }
  for (const s of player.due()) {
    if (s.count) { $('now').textContent = `${s.count}…`; continue; } const p = beat().pats[s.pat]; if (!p) continue;
    [...$('leds').children].forEach((x, k) => x.classList.toggle('on', k === (s.j >> 2) % 4)); $('now').textContent = `${p.name} ${(s.j >> 4) + 1}/${p.bars}`;
    if (ui.view === 'pads') s.hits.forEach(i => { if (!ui.notes) flash(pads[i]); });
    if (ui.view === 'song') [...$('songLine').children].forEach((x, k) => x.classList.toggle('live', player.song && k === s.block));
    if (s.pat !== ui.pat) { if (lastHead >= 0) { head.hidden = true; lastHead = -1; } continue; }
    if (ui.follow && ui.view === 'steps' && !paintJob && ui.bar !== s.j >> 4) { ui.bar = s.j >> 4; paint(); }
    const here = ui.bar === s.j >> 4, k = s.j % 16; if (ui.view === 'steps') s.hits.forEach(i => flash(labels[i]));
    head.hidden = !here; head.style.left = `calc(var(--lab) + (100% - var(--lab))*${k}/16)`;
    if (lastHead >= 0) { big[lastHead]?.classList.remove('now'); roll?.forEach(r => r.line[lastHead].classList.remove('now')); } if (here) { big[k]?.classList.add('now'); roll?.forEach(r => r.line[k].classList.add('now')); } lastHead = here ? k : -1;
  }
  if (meterShown.matches) { meter = Math.max(player.level(), meter * .86); $('meter').style.transform = `scaleY(${Math.min(1, meter)})`; }
  const gap = meterShown.matches || document.hidden ? 0 : player.nextIn() - 12; if (gap > 8) setTimeout(() => requestAnimationFrame(frame), gap); else requestAnimationFrame(frame);
}

// ---------- sound browser ----------
let browse = { target: -1, fam: 'tambora', id: null };
function openSounds(target) { if (target < 0 && beat().tracks.length >= MAX_TRACKS) { toast(`A beat holds up to ${MAX_TRACKS} sounds`); return; } const s = target >= 0 && sound(beat().tracks[target].snd); browse = { target, fam: s ? s.fam : browse.fam, id: null }; $('soundTitle').textContent = s ? `Swap ${s.name}` : 'Add a sound'; $('useSound').textContent = s ? 'Swap' : 'Add'; drawSounds(); $('soundDlg').showModal(); }
function drawSounds() {
  const has = [...KIT.values()], fams = Object.entries(FAMILIES).filter(([k]) => has.some(s => s.fam === k)); if (!fams.some(([k]) => k === browse.fam)) browse.fam = 'tambora';
  $('famChips').replaceChildren(...fams.map(([k, f]) => { const c = h('button.chip', { onclick: () => { browse.fam = k; drawSounds(); } }, f.name); press(c, k === browse.fam); return c; })); $('useSound').disabled = !browse.id;
  $('soundList').replaceChildren(...has.filter(s => s.fam === browse.fam).map(s => { const b = h('button.snd', { style: { '--c': color(s.id) }, onclick: () => { browse.id = s.id; [...$('soundList').children].forEach(x => press(x, x === b)); $('useSound').disabled = false; player.audition(s.id, s.melodic && s.base >= 48 ? 12 : 0).catch(() => toast('That sound could not be loaded')); } }, s.name, s.user ? h('span.del', { role: 'button', ariaLabel: `Delete ${s.name}`, onclick: async e => { e.stopPropagation(); if (!confirm(`Delete "${s.name}" from this device?`)) return; try { await removeUserSound(s.id); browse.id = null; drawSounds(); store.changed('load-keep'); } catch { toast('Could not delete it'); } } }, '×') : null); press(b, s.id === browse.id); return b; }));
}
$('useSound').onclick = async () => {
  const id = browse.id, b = beat(); $('useSound').disabled = true; try { await loadSound(id); } catch { toast('That sound could not be loaded'); $('useSound').disabled = false; return; } if (!$('soundDlg').open) return; store.mark();
  if (browse.target >= 0) { const was = isTone(browse.target); b.tracks[browse.target].snd = id; if (!was && sound(id).melodic) b.pats.forEach(p => p.d[browse.target].s.forEach((v, j) => { if (v) p.d[browse.target].n[j] ||= [0]; })); ui.sel = browse.target; } else { b.tracks.push(newTrack(id)); b.pats.forEach(p => p.d.push(emptyRow(p.bars))); ui.sel = b.tracks.length - 1; }
  $('soundDlg').close(); store.changed('load-keep');
};
$('upload').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; let ok = 0;
  for (const f of files) try { if (f.size > 8e6) throw Error('too big'); const data = await f.arrayBuffer(), buf = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data.slice(0)); if (buf.duration > 12) throw Error('too long'); browse.id = await saveUserSound(f.name.replace(/\.[^.]+$/, '').slice(0, 30) || 'My sound', data); ok++; } catch (x) { toast(x.message === 'too long' || x.message === 'too big' ? `${f.name} is too long. Use hits under 12 seconds.` : `${f.name} could not be read as audio`); }
  if (ok) { browse.fam = 'mine'; drawSounds(); player.audition(browse.id).catch(() => 0); }
};

// ---------- beats, export ----------
function drawBeats() {
  const list = store.list(); $('saveName').value = store.savedAs || (beat().preset === 'blank' ? '' : beat().name);
  $('beatList').replaceChildren(...(list.length ? list.map(b => h('div.saved', {}, h('button', { onclick: () => { try { store.open(b.key); $('beatsDlg').close(); toast(`${b.name} opened`); } catch (e) { console.error(e); toast('That beat is damaged and could not be opened'); } } }, b.name, h('small', {}, b.legacy ? 'From RITMO 3, converts when opened' : `${b.bpm} BPM · ${b.tracks} sounds`)), h('button.sq', { ariaLabel: `Delete ${b.name}`, style: { height: 'auto' }, onclick: () => { const back = store.remove(b.key); drawBeats(); $('beatsDlg').close(); toast(`${b.name} deleted`, 'Undo', () => { back(); toast(`${b.name} restored`); }); } }, '×'))) : [h('p.hint', {}, 'Nothing saved yet. Beats are kept in this browser.')]));
}
$('openBeats').onclick = $('beatName').onclick = () => { drawBeats(); $('beatsDlg').showModal(); };
$('saveForm').onsubmit = e => { e.preventDefault(); const n = $('saveName').value.trim(); if (!n) { $('saveName').focus(); return; } try { if (n !== store.savedAs && store.exists(n) && !confirm(`Replace the saved beat "${n}"?`)) return; store.save(n); $('beatsDlg').close(); toast(`${n} saved`); } catch { toast('Browser storage is full or blocked. Export a beat file instead.'); } };
$('openFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { store.replace(clean(JSON.parse(await f.text()))); $('beatsDlg').close(); toast(`${beat().name} opened`); } catch { toast('That is not a RITMO beat file'); } };
$('openShare').onclick = () => { const p = pat(), s = beat().song.length; $('xLoop').lastChild.textContent = `${p.name}, ${p.bars} bar${p.bars > 1 ? 's' : ''}, loops without a gap`; $('xSong').disabled = !s; $('xSong').lastChild.textContent = s ? `The full arrangement, ${clock(songSecs())}` : 'Arrange a song first in the Song tab'; $('shareDlg').showModal(); };
async function deliver(blob, name) {
  const file = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = x => `${beat().name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Ritmo'}${x}`;
async function bounce(btn, opt, suffix) { const label = btn.firstChild.textContent; btn.disabled = true; btn.firstChild.textContent = 'Rendering…'; try { await deliver(wav(await render(beat(), opt)), fileName(suffix)); } catch (e) { console.error(e); toast('Export failed. Try again.'); } btn.firstChild.textContent = label; btn.disabled = false; }
$('xLoop').onclick = () => bounce($('xLoop'), { pattern: ui.pat }, ` - ${pat().name} ${beat().bpm}bpm.wav`); $('xSong').onclick = () => bounce($('xSong'), { song: true }, ` ${beat().bpm}bpm.wav`);
$('xLink').onclick = async () => { const url = await toLink(beat()); try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); } $('shareDlg').close(); };
$('xFile').onclick = () => deliver(new Blob([JSON.stringify(beat())], { type: 'application/json' }), fileName('.ritmo.json'));
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }

// ---------- keyboard ----------
addEventListener('keydown', e => {
  if (e.key === 'Escape') $('menu').hidden = true; if (e.target.matches('input:not([type=range]),select,textarea') || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) store.redo(); else store.undo(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) $('play').click(); return; } if (e.shiftKey && k === 'r') { $('rec').click(); return; } const i = PADKEYS.indexOf(k); if (i < 0 || e.repeat || e.shiftKey) return; if (ui.view === 'pads') playPad(i); else if (beat().tracks[i]) { select(i); tapTrack(i, level()); flash(labels[i]); }
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target.matches?.('button')) e.preventDefault(); });

// ---------- redraw on change ----------
function drawMeta() { $('beatName').textContent = beat().name; $('beatName').classList.toggle('dirty', store.dirty); $('undo').disabled = !store.undoStack.length; $('redo').disabled = !store.redoStack.length; if (document.activeElement !== $('bpm')) $('bpm').value = beat().bpm; }
store.onChange(what => {
  if (what === 'load') { ui.pat = Math.min(ui.pat, beat().pats.length - 1); if (!store.dirty) { ui.pat = ui.bar = ui.sel = 0; player.pat = player.home = 0; player.step = 0; player.queued = null; } player.pat = Math.min(player.pat, beat().pats.length - 1); player.home = Math.min(player.home, beat().pats.length - 1); if (player.song && !beat().song.length) player.stop(); }
  if (what === 'load' || what === 'load-keep') { drawPatterns(); drawSteps(); drawDesk(); markGenre(); if (ui.view === 'pads') drawPads(); if (ui.view === 'song') drawSong(); if (ui.view === 'mix') drawMix(); player.apply(); player.ready(); }
  else if (what === 'steps') paint(); else if (what === 'mix') { player.apply(); paint(); const t = beat().tracks[ui.sel], q = $('inspector').querySelectorAll('.sq'); if (t && q[0]) { press(q[0], t.mute); press(q[1], t.solo); } } else if (what === 'song') drawSong(); else if (what === 'tempo') { player.apply(); if (ui.view === 'song') drawSong(); } else if (what === 'key') { drawInspector(); }
  else if (what === 'groove') for (const el of document.querySelectorAll('#deskGroove .sl,#groove .sl')) if (!el.contains(document.activeElement)) el.sync?.();
  drawMeta();
});

// ---------- boot ----------
(async () => {
  try { await loadUserSounds(); } catch { /* private mode: built-in sounds still work */ }
  let opened = null; try { opened = await fromLink(location.hash); } catch { toast('That share link is damaged'); } if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (!opened) store.restoreDraft(); drawGenres(); drawPatterns(); setFollow(true); drawSteps(); drawDesk(); markGenre(); show('steps'); drawMeta(); if (opened) { store.replace(opened); toast(`${beat().name} opened from a link`); } player.ready();
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1500)); idle(() => { for (const s of KIT.values()) if (!s.melodic) loadSound(s.id).catch(() => 0); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => 0);
})();
addEventListener('pagehide', () => store.draft());
window.ritmo = { store, player, render, build, PRESETS };   // handy in the console and used by the tests
