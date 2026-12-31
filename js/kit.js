// The sound library. `rr` = number of round-robin takes, `roots` = MIDI notes sampled for melodic sounds,
// `rate` = pitch ratio when a sound is derived from another file, `choke` = cuts other sounds in the group.
export const FAMILIES = {
  tambora: { name: 'Tambora', color: '#ff7f2a' },
  guira: { name: 'Güira & scrapers', color: '#c6f432' },
  mano: { name: 'Bongó & congas', color: '#22e0c0' },
  timbal: { name: 'Timbal & bells', color: '#ffd035' },
  palitos: { name: 'Claves & shakers', color: '#6fc3ff' },
  bateria: { name: 'Kicks & snares', color: '#ff4d7d' },
  melodia: { name: 'Bass & melody', color: '#ab7bff' },
  fx: { name: 'FX', color: '#e4dcf2' },
  mine: { name: 'My sounds', color: '#ff9fe5' },
};

const list = [
  // id, label, short label for the grid, family, options
  ['tambora_open', 'Tambora open', 'Tambora', 'tambora'],
  ['tambora_low', 'Tambora low', 'Tamb. low', 'tambora'],
  ['tambora_palo', 'Tambora palo (stick)', 'Palo', 'tambora'],
  ['tambora_mano', 'Tambora slap', 'Tamb. slap', 'tambora'],
  ['tipico_open', 'Típico tambora open', 'Típ. open', 'tambora', { rr: 3 }],
  ['tipico_slap', 'Típico tambora slap', 'Típ. slap', 'tambora', { rr: 3 }],
  ['tipico_tap', 'Típico tambora tap', 'Típ. tap', 'tambora', { rr: 3 }],

  ['guira_short', 'Güira short', 'Güira', 'guira', { rr: 4, choke: 'guira' }],
  ['guira_long', 'Güira long', 'Güira long', 'guira', { rr: 3, choke: 'guira' }],
  ['tipico_guira', 'Típico güira', 'Típ. güira', 'guira', { rr: 4, choke: 'guira' }],
  ['guira_bachata_short', 'Bachata güira short', 'Güira', 'guira', { rr: 4, choke: 'guira' }],
  ['guira_bachata_long', 'Bachata güira long', 'Güira long', 'guira', { choke: 'guira' }],
  ['guacharaca_short', 'Guacharaca short', 'Guacharaca', 'guira', { rr: 3, choke: 'guach' }],
  ['guacharaca_long', 'Guacharaca long', 'Guach. long', 'guira', { rr: 3, choke: 'guach' }],
  ['guiro_long', 'Güiro long', 'Güiro long', 'guira', { choke: 'guiro' }],
  ['guiro_short', 'Güiro short', 'Güiro', 'guira', { choke: 'guiro' }],

  ['bongo_macho', 'Bongó macho', 'Macho', 'mano'],
  ['bongo_macho_soft', 'Bongó macho soft', 'Macho soft', 'mano'],
  ['bongo_hembra', 'Bongó hembra', 'Hembra', 'mano'],
  ['bongo_slap', 'Bongó slap', 'Bongó slap', 'mano'],
  ['bongo_ring', 'Bongó accent', 'Bongó acc.', 'mano'],
  ['bongo_martillo', 'Bongó martillo', 'Martillo', 'mano'],
  ['bongo_martillo_soft', 'Bongó martillo soft', 'Mart. soft', 'mano'],
  ['conga_open', 'Conga open', 'Conga', 'mano'],
  ['conga_slap', 'Conga slap', 'Conga slap', 'mano'],
  ['conga_mute', 'Conga heel-toe', 'Heel-toe', 'mano'],
  ['tumba', 'Tumba (low conga)', 'Tumba', 'mano', { file: 'conga_open', rate: 0.79 }],
  ['quinto', 'Quinto (high conga)', 'Quinto', 'mano', { file: 'conga_open', rate: 1.36 }],
  ['barril', 'Barril de bomba', 'Barril', 'mano'],
  ['barril_slap', 'Barril slap', 'Barril slap', 'mano'],
  ['pandereta_hi', 'Pandereta requinto', 'Pand. high', 'mano'],
  ['pandereta_mid', 'Pandereta punteador', 'Pand. mid', 'mano', { file: 'pandereta_hi', rate: 0.75 }],
  ['pandereta_lo', 'Pandereta seguidor', 'Pand. low', 'mano'],

  ['campana', 'Campana', 'Campana', 'timbal'],
  ['bell_mambo', 'Mambo bell', 'Mambo bell', 'timbal'],
  ['bell_bongo', 'Bongó bell', 'Bongó bell', 'timbal'],
  ['bell_cha', 'Cha bell', 'Cha bell', 'timbal'],
  ['timbal_hi', 'Timbal high', 'Timbal hi', 'timbal'],
  ['timbal_lo', 'Timbal low', 'Timbal lo', 'timbal'],
  ['timbal_rim', 'Timbal rimshot', 'Timbal rim', 'timbal'],
  ['cascara', 'Cáscara', 'Cáscara', 'timbal'],

  ['claves', 'Claves', 'Claves', 'palitos'],
  ['cua', 'Cuá (bomba sticks)', 'Cuá', 'palitos'],
  ['maraca', 'Maracas', 'Maracas', 'palitos', { rr: 2 }],
  ['maraca_soft', 'Maracas soft', 'Maraca soft', 'palitos'],
  ['shaker', 'Shaker', 'Shaker', 'palitos'],

  ['merengue_kick', 'Merengue kick', 'Kick', 'bateria'],
  ['bachata_kick', 'Bachata kick', 'Kick', 'bateria'],
  ['cumbia_kick', 'Cumbia kick', 'Kick', 'bateria'],
  ['kick_dembow', 'Dembow kick', 'Kick', 'bateria'],
  ['kick_808', '808 kick', '808', 'bateria', { choke: '808' }],
  ['snare_dembow', 'Dembow snare', 'Snare', 'bateria'],
  ['snare_soca', 'Soca snare', 'Snare', 'bateria'],
  ['rimshot', 'Rimshot', 'Rim', 'bateria'],
  ['clap', 'Clap', 'Clap', 'bateria'],
  ['hat_closed', 'Hi-hat closed', 'Hat', 'bateria', { choke: 'hat' }],
  ['hat_open', 'Hi-hat open', 'Hat open', 'bateria', { choke: 'hat' }],
  ['crash', 'Crash', 'Crash', 'bateria'],

  // `base` is the MIDI note played for "root" when the key is C
  ['bass', 'Electric bass', 'Bass', 'melodia', { roots: [28, 35, 42], base: 36, mono: true }],
  ['babybass', 'Baby bass (salsa)', 'Baby bass', 'melodia', { roots: [31, 40], base: 36, mono: true }],
  ['requinto', 'Requinto (bachata lead)', 'Requinto', 'melodia', { roots: [55, 64, 73], base: 60 }],
  ['guitarra', 'Segunda (rhythm guitar)', 'Segunda', 'melodia', { roots: [45, 52, 59], base: 48, strum: 0.011 }],
  ['piano', 'Piano', 'Piano', 'melodia', { roots: [48, 60, 72], base: 60 }],
  ['accordion', 'Acordeón', 'Acordeón', 'melodia', { roots: [55, 64, 73], base: 60, mono: true }],
  ['steelpan', 'Steelpan', 'Steelpan', 'melodia', { roots: [60, 71], base: 60 }],
  ['brass', 'Brass & sax section', 'Brass', 'melodia', { roots: [55, 64], base: 60, mono: true }],
  ['organ', 'Organ', 'Organ', 'melodia', { roots: [55, 67], base: 60, mono: true }],
  ['marimba', 'Marimba', 'Marimba', 'melodia', { roots: [60, 72], base: 60 }],
  ['pluck', 'Synth pluck', 'Synth', 'melodia', { roots: [55, 67], base: 60 }],
  ['sub', '808 bass', '808 bass', 'melodia', { file: 'kick_808', roots: [29], base: 36, mono: true, single: true }],

  ['whistle', 'Carnival whistle', 'Whistle', 'fx'],
  ['airhorn', 'Air horn', 'Air horn', 'fx', { choke: 'horn' }],
  ['laser', 'Dub siren', 'Siren', 'fx', { choke: 'horn' }],
];

export const KIT = new Map();
for (const [id, name, short, fam, o = {}] of list) {
  const file = o.file || id;
  const files = o.roots && !o.single ? o.roots.map(n => `${file}_${n}`)
    : o.rr ? Array.from({ length: o.rr }, (_, i) => `${file}_${i + 1}`) : [file];
  KIT.set(id, { id, name, short, fam, rate: 1, ...o, files, melodic: !!o.roots });
}

/** User-supplied sounds are registered here at runtime */
export function registerUserSound({ id, name }) {
  KIT.set(id, { id, name, short: name.slice(0, 11), fam: 'mine', rate: 1, files: [id], user: true });
}
export const sound = id => KIT.get(id) || { id, name: 'Missing sound', short: 'Missing', fam: 'mine', rate: 1, files: [], missing: true };
export const color = id => FAMILIES[sound(id).fam].color;
