// Audio engine: sample loading, mixer graph, look-ahead scheduler and offline bounce.
import { sound } from './kit.js';

const SAMPLE_VERSION = 1;
// Where each 16th really lands, as a fraction of a step. "tipico" was measured from a live-feel güira and tambora take.
export const GROOVES = {
  straight: Array(16).fill(0),
  tipico: [-.02, .02, 0, .1, -.06, 0, .02, .15, -.06, 0, 0, .11, -.07, -.2, -.01, .17],
  bachata: [0, 0, .03, 0, -.02, 0, .05, .04, 0, 0, .03, .05, -.02, 0, .06, .04],
  salsa: [0, .02, .05, -.03, 0, .03, .04, -.02, 0, .02, .05, -.03, 0, .03, .04, -.02],
  dembow: [0, 0, 0, .04, 0, 0, .05, 0, 0, 0, 0, .04, 0, 0, .05, 0],
};
const midi = n => 440 * 2 ** ((n - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- sample cache ----------
const buffers = new Map(), loading = new Map(), userData = new Map();
let decoder;
export function setUserData(id, arrayBuffer) { userData.set(id, arrayBuffer); buffers.delete(id); loading.delete(id); }
function loadFile(name) {
  if (buffers.has(name)) return Promise.resolve(buffers.get(name));
  if (!loading.has(name)) loading.set(name, (async () => {
    // decode through an OfflineAudioContext so sounds can load before the first tap
    decoder ||= new OfflineAudioContext(1, 1, 44100);
    let data = userData.get(name);
    if (!data) {
      const r = await fetch(`samples/${name}.wav?v=${SAMPLE_VERSION}`);
      if (!r.ok) throw Error(`Sample ${name} not found`);
      data = await r.arrayBuffer();
    }
    const buf = await decoder.decodeAudioData(data.slice(0));
    buffers.set(name, buf); return buf;
  })().catch(e => { loading.delete(name); throw e; }));
  return loading.get(name);
}
export const loadSound = id => Promise.all(sound(id).files.map(loadFile));
export const bufferFor = id => buffers.get(sound(id).files[0]);

// ---------- mixer graph (shared by live playback and bounce) ----------
class Graph {
  constructor(ctx) {
    this.ctx = ctx; this.ch = []; this.choke = new Map(); this.rr = new Map();
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const bq = (type, f, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    this.bus = g(1); this.low = bq('lowshelf', 140); this.high = bq('highshelf', 5500);
    this.dry = g(1); this.wet = g(0); this.shape = ctx.createWaveShaper(); this.shape.oversample = '2x';
    this.shape.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3.2) / Math.tanh(3.2));
    this.glue = ctx.createDynamicsCompressor(); Object.entries({ threshold: -15, ratio: 3, knee: 12, attack: .012, release: .14 }).forEach(([k, v]) => { this.glue[k].value = v; });
    this.sweep = bq('lowpass', 21000, .9); this.cut = g(1); this.master = g(.8);
    this.limit = ctx.createDynamicsCompressor(); Object.entries({ threshold: -3, ratio: 20, knee: 0, attack: .001, release: .07 }).forEach(([k, v]) => { this.limit[k].value = v; });
    this.bus.connect(this.low).connect(this.high); this.high.connect(this.dry).connect(this.glue); this.high.connect(this.shape).connect(this.wet).connect(this.glue);
    this.glue.connect(this.sweep).connect(this.cut).connect(this.master).connect(this.limit); this.out = g(.89); this.limit.connect(this.out).connect(ctx.destination);
    // room
    this.room = g(1); this.roomRet = g(.9); const conv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.25), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0, seed = 9 + c * 77;
      for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; const u = i / n, w = seed / 1073741823.5 - 1; lp += (w - lp) * (.75 - .6 * u); d[i] = lp * Math.exp(-5.2 * u) * Math.min(1, i / 180); }
    }
    conv.buffer = ir; const hp = bq('highpass', 260); this.room.connect(hp).connect(conv).connect(this.roomRet).connect(this.glue);
    // ping-pong echo
    this.echo = g(1); this.dl = ctx.createDelay(2); this.dr = ctx.createDelay(2); this.fb = g(.36); const eh = bq('highpass', 420), el = bq('lowpass', 5200), m = ctx.createChannelMerger(2);
    this.echo.connect(eh).connect(el).connect(this.dl); this.dl.connect(this.dr).connect(this.fb).connect(this.dl); this.dl.connect(m, 0, 0); this.dr.connect(m, 0, 1); this.echoRet = g(.8); m.connect(this.echoRet).connect(this.glue); m.connect(this.room);
    this.throw = g(0); this.high.connect(this.throw).connect(this.echo);
  }
  set(p, v) { if (this.ctx instanceof OfflineAudioContext) p.value = v; else p.setTargetAtTime(v, this.ctx.currentTime, .012); }
  /** Push all mixer settings of a beat into the graph */
  apply(beat) {
    const m = beat.master, solo = beat.tracks.some(t => t.solo);
    while (this.ch.length < beat.tracks.length) {
      const c = this.ctx, ch = { gain: c.createGain(), pan: c.createStereoPanner(), room: c.createGain(), echo: c.createGain() };
      ch.gain.connect(ch.pan).connect(this.bus); ch.pan.connect(ch.room).connect(this.room); ch.pan.connect(ch.echo).connect(this.echo); this.ch.push(ch);
    }
    beat.tracks.forEach((t, i) => {
      const ch = this.ch[i];
      this.set(ch.gain.gain, t.mute || (solo && !t.solo) ? 0 : (t.vol / 80) ** 1.7 * .8); this.set(ch.pan.pan, t.pan / 100);
      this.set(ch.room.gain, (t.room / 100) ** 1.4 * 1.1 + m.room / 100 * .35); this.set(ch.echo.gain, (t.echo / 100) ** 1.4);
    });
    this.set(this.low.gain, m.bass); this.set(this.high.gain, m.treble); this.set(this.wet.gain, m.drive / 100 * .75); this.set(this.dry.gain, 1 - m.drive / 100 * .45);
    this.set(this.master.gain, (m.vol / 80) ** 1.6 * .95); this.set(this.dl.delayTime, 45 / beat.bpm); this.set(this.dr.delayTime, 45 / beat.bpm);
  }
  /** Start one voice. `note` is semitones above the key root for melodic sounds. */
  voice(beat, i, t, vel, note = 0, humanize = 0) {
    const tr = beat.tracks[i], s = sound(tr.snd), c = this.ctx; if (!s.files.length) return;
    let file = s.files[0], rate = s.rate * 2 ** (tr.tune / 12);
    if (s.melodic) {
      let root = s.base + beat.key; if (root - s.base > 6) root -= 12;
      const n = root + note, k = s.roots.reduce((a, r, j) => Math.abs(r - n) < Math.abs(s.roots[a] - n) ? j : a, 0);
      file = s.files[s.single ? 0 : k]; rate *= midi(n) / midi(s.roots[k]);
    } else if (s.rr) { const k = ((this.rr.get(s.id) ?? -1) + 1) % s.rr; this.rr.set(s.id, k); file = s.files[k]; }
    const buf = buffers.get(file); if (!buf) return;
    if (humanize && !s.melodic) rate *= 1 + (Math.random() - .5) * .024 * humanize;
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.playbackRate.value = rate;
    const v = clamp(vel, 0, 1) ** 1.55, start = Math.max(t, c.currentTime), dur = buf.duration / rate; g.gain.setValueAtTime(v, start);
    let end = start + dur;
    if (tr.decay < 100) { const d = Math.max(.02, dur * (tr.decay / 100) ** 1.5); g.gain.setTargetAtTime(0, start + d * .35, d * .22); end = Math.min(end, start + d * 1.7); }
    // softer hits are darker, like a real hand or stick
    const cutoff = Math.min(tr.tone >= 100 ? 21000 : 180 * 2 ** (tr.tone / 100 * 6.8), vel < .7 && !s.melodic ? 2600 + 17000 * vel : 21000);
    let node = src; if (cutoff < 20000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = .5; node = src.connect(f); }
    node.connect(g).connect(this.ch[i].gain);
    const key = s.mono ? `t${i}` : s.choke;
    if (key) {
      const list = this.choke.get(key) || []; const keep = [];
      for (const o of list) if (Math.abs(o.t - start) > .004 && o.end > start) { o.g.gain.setTargetAtTime(0, start, s.mono ? .012 : .005); o.src.stop(start + .09); o.end = start; } else if (o.end > start) keep.push(o);
      keep.push({ t: start, end, g, src }); this.choke.set(key, keep);
    }
    src.start(start); src.stop(end + .02); return src;
  }
}

/** Everything that sounds on one step of a pattern: shared by the live scheduler and the bounce */
function emitStep(graph, beat, pat, j, t, live) {
  const step = 15 / beat.bpm, sabor = beat.sabor / 100, groove = GROOVES[beat.groove] || GROOVES.straight, hits = [];
  const base = t + (j % 2 ? beat.swing / 100 * .5 * step : 0) + groove[j % 16] * sabor * step;
  pat.d.forEach((row, i) => {
    const v = row.s[j]; if (!v || !beat.tracks[i]) return;
    const s = sound(beat.tracks[i].snd), rolls = row.r[j] || 1, notes = s.melodic ? row.n[j] || [0] : [0];
    for (let k = 0; k < rolls; k++) {
      let at = base + k * step / rolls + (Math.random() - .5) * .007 * sabor; if (j === 0 && !live) at = Math.max(at, t);   // keeps bounced loops seamless
      const vel = v * (1 - Math.random() * .14 * sabor) * (rolls > 1 ? .72 + .28 * (k + 1) / rolls : 1);
      notes.forEach((n, q) => { const src = graph.voice(beat, i, at + q * (s.strum || 0), vel, n, sabor); if (src && live) live.add(src); });
    }
    hits.push(i);
  });
  return hits;
}

// ---------- live player ----------
export class Player {
  constructor(getBeat) {
    this.beat = getBeat; this.ctx = null; this.graph = null; this.playing = false; this.recording = false; this.metronome = false;
    this.pat = 0; this.home = 0; this.queued = null; this.song = false; this.block = 0; this.rep = 0; this.visual = []; this.voices = new Set(); this.stutter = null; this.listeners = {};
    const blob = new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),e.data)}'], { type: 'text/javascript' });
    this.clock = new Worker(URL.createObjectURL(blob)); this.clock.onmessage = () => this.tick();   // worker timers keep running in background tabs
  }
  on(name, fn) { this.listeners[name] = fn; }
  emit(name, ...a) { this.listeners[name]?.(...a); }
  /** Must be called from a user gesture the first time */
  async unlock() {
    if (!this.ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';   // iOS: play even with the ringer switch off
      this.ctx = new AudioContext({ latencyHint: 'interactive' }); this.graph = new Graph(this.ctx);
      this.meter = this.ctx.createAnalyser(); this.meter.fftSize = 1024; this.graph.out.connect(this.meter); this.apply();
    }
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }
  apply() { this.graph?.apply(this.beat()); }
  async ready() { await Promise.all([...new Set(this.beat().tracks.map(t => t.snd))].map(id => loadSound(id).catch(() => this.emit('error', `${sound(id).name} could not be loaded`)))); }
  async play({ song = false, countIn = false, record = false } = {}) {
    const token = this.token = {}; await this.unlock(); await this.ready(); if (this.token !== token) return;
    this.halt(); this.apply(); this.playing = true; this.recording = record; this.song = song && this.beat().song.length > 0; this.step = 0; this.queued = null; this.visual = []; this.grid = [];
    if (this.song) { this.block = 0; this.rep = 0; this.pat = this.beat().song[0][0]; }
    this.count = countIn ? 16 : 0; this.next = this.ctx.currentTime + .09; this.clock.postMessage(25); this.tick(); this.emit('state');
  }
  halt() { this.clock.postMessage(0); this.playing = false; for (const s of this.voices) try { s.stop(); } catch { /* already ended */ } this.voices.clear(); this.graph?.choke.clear(); }
  stop() { this.token = {}; const was = this.playing; this.halt(); this.recording = false; this.song = false; this.queued = null; this.stutter = null; this.emit('state'); if (was) this.emit('step', -1, this.pat, []); }
  /** Switch pattern: at the next bar while playing, immediately when stopped */
  cue(i) { if (this.playing && !this.song) this.queued = this.queued === i ? null : i; else if (!this.song) { this.pat = i; if (!this.beat().pats[i].fill) this.home = i; } this.emit('state'); }
  click(t, hi) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = hi ? 1900 : 1250; g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + .045); o.connect(g).connect(this.graph.out); o.start(t); o.stop(t + .05); }
  tick() {
    if (!this.playing) return;
    const c = this.ctx, ahead = document.hidden ? 1.2 : .13; if (this.next < c.currentTime - .2) this.next = c.currentTime + .03;   // recover after a stall
    while (this.playing && this.next < c.currentTime + ahead) {
      const beat = this.beat(), step = 15 / beat.bpm;
      if (this.count > 0) { if (this.count % 4 === 0) this.click(this.next, this.count === 16); this.visual.push({ t: this.next, count: Math.ceil(this.count / 4) }); this.count--; this.next += step; continue; }
      let pat = beat.pats[this.pat]; if (!pat) { this.pat = this.home = 0; pat = beat.pats[0]; }
      const len = pat.bars * 16;
      if (this.step % 16 === 0 && this.queued !== null && beat.pats[this.queued]) { this.go(this.queued); this.queued = null; pat = beat.pats[this.pat]; }
      else if (this.step >= len) {
        this.step = 0;
        if (this.song) { if (!this.advance(beat)) return; pat = beat.pats[this.pat]; } else if (pat.fill && beat.pats[this.home] && this.home !== this.pat) { this.go(this.home); pat = beat.pats[this.pat]; }
      }
      let j = this.step; if (this.stutter) { this.stutter.from ??= Math.floor(j / 2) * 2; j = (this.stutter.from + this.stutter.n++ % this.stutter.len) % (pat.bars * 16); }
      const hits = emitStep(this.graph, beat, pat, j, this.next, this.voices); if (this.metronome && this.step % 4 === 0) this.click(this.next, this.step % 16 === 0);
      this.visual.push({ t: this.next, j, pat: this.pat, hits, block: this.block, rep: this.rep }); this.grid.push({ t: this.next, j, pat: this.pat }); if (this.grid.length > 24) this.grid.shift();
      this.step++; this.next += step;
    }
    if (this.voices.size > 220) this.voices = new Set([...this.voices].slice(-120));
  }
  go(i) { this.pat = i; this.step = 0; if (!this.beat().pats[i].fill) this.home = i; this.emit('state'); }
  advance(beat) {
    if (++this.rep >= (beat.song[this.block]?.[1] ?? 1)) { this.rep = 0; this.block++; }
    if (this.block >= beat.song.length) { const wait = (this.next - this.ctx.currentTime) * 1000, k = this.token; this.clock.postMessage(0); this.playing = false; setTimeout(() => { if (this.token === k) this.stop(); }, wait + 400); return false; }
    this.pat = beat.song[this.block][0]; return true;
  }
  /** Steps whose sound is reaching the speakers now */
  due() { if (!this.ctx) return []; const now = this.ctx.currentTime - (this.ctx.outputLatency || 0), out = []; while (this.visual.length && this.visual[0].t <= now) out.push(this.visual.shift()); return out; }
  /** Play a track by hand; returns the step it lands on when recording */
  hit(i, vel, note) {
    if (!this.ctx) return null; const c = this.ctx; this.graph.voice(this.beat(), i, c.currentTime, vel, note ?? 0);
    if (!this.playing || !this.recording || this.count > 0 || !this.grid.length) return null;
    const heard = c.currentTime - (c.outputLatency || 0) - .005; return this.grid.reduce((a, b) => Math.abs(b.t - heard) < Math.abs(a.t - heard) ? b : a);
  }
  async audition(id, note = 0) {
    await this.unlock(); await loadSound(id); const b = this.beat(), t = { snd: id, vol: 80, pan: 0, tune: 0, tone: 100, decay: 100, room: 0, echo: 0 };
    this.graph.preview ||= (() => { const g = this.ctx.createGain(); g.gain.value = .8; g.connect(this.graph.bus); return g; })();
    const fake = { ctx: this.ctx, ch: [{ gain: this.graph.preview }], choke: this.graph.choke, rr: this.graph.rr }; Graph.prototype.voice.call(fake, { ...b, tracks: [t] }, 0, this.ctx.currentTime, .9, note);
  }
  // performance effects, held with a finger
  fx(name, on) {
    if (!this.graph) return; const g = this.graph, t = this.ctx.currentTime;
    if (name === 'filter') g.sweep.frequency.cancelScheduledValues(t), g.sweep.frequency.setTargetAtTime(on ? 260 : 21000, t, on ? .5 : .06);
    if (name === 'echo') g.throw.gain.setTargetAtTime(on ? .7 : 0, t, .02), g.fb.gain.setTargetAtTime(on ? .62 : .36, t, .05);
    if (name === 'cut') g.cut.gain.setTargetAtTime(on ? 0 : 1, t, .006);
    if (name === 'roll') this.stutter = on ? { n: 0, len: 2 } : null;
  }
  level() { if (!this.meter || !this.playing) return 0; const d = this.meterBuf ||= new Float32Array(1024); this.meter.getFloatTimeDomainData(d); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); return p; }
}

// ---------- bounce ----------
export async function render(beat, { pattern = 0, song = false } = {}) {
  await Promise.all(beat.tracks.map(t => loadSound(t.snd).catch(() => 0)));
  const rate = 44100, step = 15 / beat.bpm, seq = song ? beat.song.flatMap(([p, n]) => Array(n).fill(p)) : [pattern, pattern], lead = .05;   // a loop is rendered twice so tails wrap around
  const steps = seq.reduce((a, p) => a + beat.pats[p].bars * 16, 0), total = steps * step, off = new OfflineAudioContext(2, Math.ceil((total + lead + (song ? 2 : 0)) * rate), rate), g = new Graph(off); g.apply(beat);
  let t = lead; for (const p of seq) for (let j = 0; j < beat.pats[p].bars * 16; j++) { emitStep(g, beat, beat.pats[p], j, t); t += step; }
  const buf = await off.startRendering(); if (song) return buf;
  const n = Math.round(total / 2 * rate), from = Math.round((lead + total / 2) * rate) - 24, out = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: rate });
  for (let c = 0; c < 2; c++) out.copyToChannel(buf.getChannelData(c).subarray(from, from + n), c); return out;
}
export function wav(buf) {
  const n = buf.length, a = new ArrayBuffer(44 + n * 4), v = new DataView(a), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true);
  const L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(a, 44); for (let i = 0; i < n; i++) { pcm[i * 2] = clamp(L[i], -1, 1) * 32767; pcm[i * 2 + 1] = clamp(R[i], -1, 1) * 32767; }
  return new Blob([a], { type: 'audio/wav' });
}
