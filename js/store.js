// Beat model: current beat, undo history, saved beats, share links, user sounds and migration from RITMO 2/3.
import { KIT, registerUserSound } from './kit.js';
import { build, newTrack, emptyRow } from './presets.js';
import { setUserData, GROOVES } from './engine.js';

const DRAFT = 'ritmo4:draft', BEAT = 'ritmo4:beat:';
export const MAX_TRACKS = 16, MAX_PATTERNS = 12;
const num = (x, a, b, d) => Number.isFinite(+x) ? Math.max(a, Math.min(b, +x)) : d;

/** Validate and repair anything coming from storage, files or links */
export function clean(b) {
  if (!b || !Array.isArray(b.tracks) || !Array.isArray(b.pats) || !b.pats.length) throw Error('Not a RITMO beat');
  const tracks = b.tracks.slice(0, MAX_TRACKS).map(t => newTrack(String(t.snd), { vol: num(t.vol, 0, 120, 80), pan: num(t.pan, -100, 100, 0), mute: !!t.mute, solo: !!t.solo, tune: num(t.tune, -12, 12, 0), tone: num(t.tone, 0, 100, 100), decay: num(t.decay, 2, 100, 100), room: num(t.room, 0, 100, 0), echo: num(t.echo, 0, 100, 0) }));
  const pats = b.pats.slice(0, MAX_PATTERNS).map((p, k) => {
    const bars = [1, 2, 4].includes(p.bars) ? p.bars : 1, n = bars * 16;
    return { name: String(p.name || `Pattern ${k + 1}`).slice(0, 24), bars, fill: !!p.fill, d: tracks.map((_, i) => {
      const src = p.d?.[i], row = emptyRow(bars); if (!src) return row;
      for (let j = 0; j < n; j++) {
        row.s[j] = num(src.s?.[j], 0, 1, 0); if (!row.s[j]) continue; const r = Math.round(num(src.r?.[j], 1, 4, 1)); if (r > 1) row.r[j] = r;
        if (Array.isArray(src.n?.[j])) { const ns = src.n[j].map(x => Math.round(num(x, -24, 36, 0))).slice(0, 6); if (ns.length) row.n[j] = ns; }
      } return row;
    }) };
  });
  const m = b.master || {};
  return { v: 4, name: String(b.name || 'Untitled').slice(0, 40), preset: b.preset ? String(b.preset).slice(0, 24) : null, bpm: Math.round(num(b.bpm, 50, 230, 120)), swing: num(b.swing, 0, 70, 0), sabor: num(b.sabor, 0, 100, 20), groove: Object.hasOwn(GROOVES, b.groove) ? b.groove : 'straight', key: Math.round(num(b.key, 0, 11, 9)), scale: b.scale === 'major' ? 'major' : 'minor',
    master: { vol: num(m.vol, 0, 100, 80), bass: num(m.bass, -12, 12, 0), treble: num(m.treble, -12, 12, 0), drive: num(m.drive, 0, 100, 18), room: num(m.room, 0, 100, 6) }, tracks, pats,
    song: (Array.isArray(b.song) ? b.song : []).filter(x => Array.isArray(x) && pats[x[0]]).slice(0, 64).map(([p, r]) => [Math.round(p), Math.round(num(r, 1, 16, 1))]) };
}

class Store {
  constructor() { this.beat = build('merengue'); this.undoStack = []; this.redoStack = []; this.savedAs = null; this.dirty = false; this.fn = () => {}; }
  onChange(fn) { this.fn = fn; }
  snapshot() { return JSON.stringify({ b: this.beat, s: this.savedAs }); }
  /** Call before a change. Repeated calls with the same tag within 700 ms are one undo step. */
  mark(tag = '') { const now = Date.now(); if (tag && tag === this.tag && now - this.tagAt < 700) { this.tagAt = now; return; } this.tag = tag; this.tagAt = now; this.undoStack.push(this.snapshot()); if (this.undoStack.length > 80) this.undoStack.shift(); this.redoStack = []; }
  changed(what = 'beat') { this.dirty = true; clearTimeout(this.timer); this.timer = setTimeout(() => this.draft(), 400); this.fn(what); }
  draft() { try { localStorage[DRAFT] = JSON.stringify({ b: this.beat, s: this.savedAs, d: this.dirty }); } catch { /* storage full or blocked: the beat still works in memory */ } }
  restoreDraft() { try { const x = JSON.parse(localStorage[DRAFT] || 'null'); if (!x) return false; this.beat = clean(x.b); this.savedAs = x.s; this.dirty = !!x.d; return true; } catch { return false; } }
  replace(beat, savedAs = null) { this.mark(); this.beat = beat; this.savedAs = savedAs; this.dirty = false; this.draft(); this.fn('load'); }
  swap(from, to) { if (!from.length) return false; to.push(this.snapshot()); const x = JSON.parse(from.pop()); this.beat = x.b; this.savedAs = x.s; this.tag = ''; this.changed('load'); return true; }
  undo() { return this.swap(this.undoStack, this.redoStack); }
  redo() { return this.swap(this.redoStack, this.undoStack); }

  // ---- saved beats ----
  list() {
    const out = []; let keys = []; try { keys = Object.keys(localStorage); } catch { return out; }
    for (const k of keys) {
      if (k.startsWith(BEAT)) try { const b = JSON.parse(localStorage[k]); out.push({ key: k, name: b.name, bpm: b.bpm, at: b.at || 0, tracks: b.tracks.length }); } catch { /* skip damaged entry */ }
      else if (/^ritmo3?:/.test(k)) out.push({ key: k, name: k.slice(k.indexOf(':') + 1), legacy: true, at: 0 });
    }
    return out.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
  }
  exists(name) { return localStorage[BEAT + name] !== undefined; }
  save(name) { this.beat.name = name; localStorage[BEAT + name] = JSON.stringify({ ...this.beat, at: Date.now() }); this.savedAs = name; this.dirty = false; this.draft(); this.fn('meta'); }
  open(key) { const raw = JSON.parse(localStorage[key]); const old = !key.startsWith(BEAT); this.replace(old ? legacy(raw, key.slice(key.indexOf(':') + 1)) : clean(raw), old ? null : key.slice(BEAT.length)); }
  remove(key) { const v = localStorage[key]; localStorage.removeItem(key); if (key === BEAT + this.savedAs) this.savedAs = null; return () => { localStorage[key] = v; }; }
}
export const store = new Store();

// ---- RITMO 2 / 3 beats: 16 fixed pads, ten sections ----
const PADS = ['conga_open', 'tambora_palo', 'tambora_mano', 'guira_short', 'bongo_martillo', 'bongo_hembra', 'quinto', 'guira_short', 'campana', 'claves', 'maraca', 'timbal_hi', 'merengue_kick', 'snare_dembow', 'hat_closed', 'rimshot'];
const PARTS = ['Intro', 'Verse', 'Chorus', 'Mambo', 'Fill 1', 'Fill 2', 'Fill 3', 'Fill 4', 'Break', 'Ending'];
export function legacy(a, name) {
  const v2 = Array.isArray(a), score = v2 ? [a[0]] : a.score, size = v2 ? 16 : a.size;
  const used = PADS.map((_, i) => i).filter(i => score.some(p => p[i]?.some(Boolean)));
  const mix = i => v2 ? {} : { vol: Math.min(120, +a.mix[i][0] * .8), pan: +a.mix[i][1], mute: !!a.mix[i][2], solo: !!a.mix[i][3], room: +a.mix[i][5] || 0 };
  const ids = used.length ? used : [0, 1, 2, 3], where = new Map();
  const pats = score.map((p, k) => ({ p, k })).filter(({ p }) => p.some(r => r?.some(Boolean))).map(({ p, k }) => {
    const n = v2 ? 16 : k === 0 || k > 3 ? 16 : size; where.set(k, where.size);
    return { name: v2 ? 'A' : PARTS[k], bars: n / 16, fill: !v2 && k > 3, d: ids.map(i => ({ s: p[i].slice(0, n).map(Number), r: {}, n: {} })) };
  });
  const user = i => KIT.has(`old-pad-${i}`) ? `old-pad-${i}` : PADS[i], fx = v2 ? { swing: a[2], volume: a[5] } : a.fx;
  return clean({ name, bpm: v2 ? a[1] : a.bpm, swing: Math.min(70, 2 * (+fx.swing || 0)), sabor: +fx.feel || 0, groove: 'straight', key: 9, scale: 'minor', master: { vol: Math.min(100, +fx.volume + 8 || 80), bass: +fx.bass || 0, treble: +fx.top || 0, drive: 0, room: +fx.space || 0 }, tracks: ids.map(i => ({ snd: user(i), ...mix(i) })), pats: pats.length ? pats : [{ name: 'A', bars: 1, d: [] }], song: v2 ? [] : (a.chain || []).filter(k => where.has(k)).map(k => [where.get(k), 1]) });
}

// ---- share links: compact JSON, deflated, in the URL hash ----
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
function pack(b) { return { ...b, pats: b.pats.map(p => ({ ...p, d: p.d.map(r => { let e = r.s.length; while (e && !r.s[e - 1]) e--; const o = { s: r.s.slice(0, e).map(x => Math.round(x * 100) / 100) }; if (Object.keys(r.r).length) o.r = r.r; if (Object.keys(r.n).length) o.n = r.n; return o; }) })) }; }
export async function toLink(beat) {
  const json = new TextEncoder().encode(JSON.stringify(pack(beat))), zip = typeof CompressionStream !== 'undefined';
  return `${location.origin}${location.pathname}#${zip ? 'z' : 'j'}=${b64(zip ? await pipe(json, new CompressionStream('deflate-raw')) : json)}`;
}
export async function fromLink(hash) {
  const m = hash.match(/^#([zj])=([\w-]+)$/); if (!m) return null;
  let u8 = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === 'z') u8 = await pipe(u8, new DecompressionStream('deflate-raw'));
  return clean(JSON.parse(new TextDecoder().decode(u8)));
}

// ---- user sounds (IndexedDB). Version 2 of the database RITMO 3 used, so old custom pads carry over ----
let dbp;
const db = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('ritmo-custom', 2);
  r.onupgradeneeded = () => { for (const s of ['pads', 'sounds']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); r.onblocked = () => rej(Error('Close other RITMO tabs first'));
});
const tx = async (name, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => res(r?.result); t.onabort = t.onerror = () => rej(t.error); }); };
function add(id, name, data) { setUserData(id, data); registerUserSound({ id, name }); }
export async function loadUserSounds() {
  const keys = await tx('sounds', 'readonly', s => s.getAllKeys()), vals = await tx('sounds', 'readonly', s => s.getAll()); keys.forEach((k, i) => add(k, vals[i].name, vals[i].data));
  const ok = await tx('pads', 'readonly', s => s.getAllKeys()), ov = await tx('pads', 'readonly', s => s.getAll());
  ok.forEach((k, i) => { if (typeof k === 'number' && Array.isArray(ov[i]) && ov[i].length) add(`old-pad-${k}`, `Old pad ${k + 1}`, ov[i].at(-1)); });
}
export async function saveUserSound(name, data) { const id = `user-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; await tx('sounds', 'readwrite', s => s.put({ name, data }, id)); add(id, name, data); return id; }
export async function removeUserSound(id) { if (id.startsWith('old-pad-')) await tx('pads', 'readwrite', s => s.delete(+id.slice(8))); else await tx('sounds', 'readwrite', s => s.delete(id)); KIT.delete(id); }
