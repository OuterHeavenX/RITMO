// Preset beats, written as text so the rhythms can be read and edited.
//   drum rows   X accent · x normal · o ghost · . rest · 2 3 4 = double, triple, quad roll. Rows repeat to fill the pattern.
//   melody rows start with @ and list step:notes (semitones above the key, joined by +), bars split by |
//   "= Name bars < Parent" inherits the parent's rows; "!" after the name marks a fill that plays once and returns.
const VEL = { X: 1, x: .76, o: .42 };

const SRC = [
{ id: 'merengue', name: 'Merengue', from: 'Santo Domingo', bpm: 150, vol: 63, sabor: 30, groove: 'straight', key: 9, scale: 'minor', fam: 'tambora', src: `
kick merengue_kick 84 0
mano tambora_mano 66 -8
palo tambora_palo 94 14
open tambora_open 82 -14
low tambora_low 84 -10
guira guira_short 84 28
gl guira_long 70 28
bell campana 56 -30
bass bass 80 0
piano piano 60 -18 room=12
sax brass 64 18 room=16
= Base 4
kick X...x...X...x...
mano o...o...X...o...
palo ...x.......x....
open ox....X.........
low ..............X.
guira x.Xxx.Xxx.Xxx.Xx
bass @ 0:0 8:7 12:0 | 0:0 8:7 14:-1 | 0:-5 8:2 12:-5 | 0:-5 8:2 12:-1
piano @ 2:0+3+7 6:0+3+7 10:0+3+7 14:0+3+7 | 2:0+3+7 6:0+3+7 10:0+3+7 14:0+3+7 | 2:-1+2+7 6:-1+2+7 10:-1+2+7 14:-1+5+7 | 2:-1+2+7 6:-1+5+7 10:-1+2+7 14:-1+2+7
= Mambo 4 < Base
bell X...x.x.X...x.x.
open xx....X...o.....
low ......o.......X.
sax @ 0:12! 2:7 3:3 5:7 6:12! 8:15 10:12 11:7 13:3 14:7 | 0:12! 2:7 3:3 5:7 6:12! 8:15 10:12 11:7 13:3 14:7 | 0:11! 2:7 3:5 5:7 6:11! 8:14 10:11 11:7 13:5 14:7 | 0:11! 2:7 3:5 5:7 6:11! 8:14 10:11 11:7 13:8 14:11
= Intro 2 < Base
kick X.......X.......
mano ................
palo ................
open ..............xx
low ................ ............X.X.
gl ..............X.
bass @
piano @
= Fill 1! < Base
palo ...x....xxxx2.2.
open ox....X.....x.x.
low ..............XX
guira x.Xxx.XxX.......
gl ............X...
bass @ 0:0 8:7 12:-1
= Corte 1! < Base
kick X..X..X.........
mano X..X..X.........
palo ............x.xx
open ................
low X..X..X.......X.
guira x..x..x.........
gl ........X.......
bass @ 0:0! 3:0! 6:0!
piano @ 0:0+3+7! 3:0+3+7! 6:0+3+7!
` },
{ id: 'tipico', name: 'Típico', from: 'Cibao', bpm: 150, vol: 77, sabor: 100, groove: 'tipico', key: 7, scale: 'major', fam: 'guira', src: `
kick merengue_kick 58 0
slap tipico_slap 90 -10
tap tipico_tap 72 -14
open tipico_open 98 -12
guira tipico_guira 68 26
gl guira_long 60 26
bass bass 78 0
acc accordion 66 8 room=10
= Paseo 4
kick x...x...x...x...
slap ....X...X...X...
tap xx...o...o...o..
open ......x.......X.
guira X.oxx..xX.oxx..x
bass @ 0:0 8:7 12:0 | 0:0 8:7 12:4 | 0:7 8:2 12:7 | 0:7 8:2 12:-1
acc @ 0:4+7 4:4+7 7:7+12 10:4+7 | 2:4+7 4:7+12 8:4+7 | 0:5+11 4:5+11 7:7+14 10:5+11 | 2:5+11 4:7+11 8:5+7 12:4+7
= Mambo 4 < Paseo
open ......X...x...X.
tap xx...x...o.x.x..
guira X.xxX.xxX.xxX.xx
acc @ 0:12! 1:11 2:12 4:16 5:12 6:7 8:12! 10:16 11:14 12:12 14:7 | 0:12! 1:11 2:12 4:16 5:12 6:7 8:4 10:7 12:12 14:16 | 0:14! 1:12 2:11 4:17 5:14 6:11 8:14! 10:17 11:16 12:14 14:11 | 0:14! 1:12 2:11 4:7 5:11 6:14 8:17 10:14 12:11 14:7
= Redoble 1! < Paseo
slap X...X...X.......
tap xx.xx.xxx2x2x3x3
open ......x.......XX
guira X.xxX.xxX.......
gl ............X...
acc @
= Corte 1! < Paseo
kick X..X..X.........
slap X..X..X.....X...
tap .............xx.
open X..X..X.......X.
guira X..X..X.........
gl ........X.......
bass @ 0:0! 3:0! 6:0!
acc @ 0:0+4+7! 3:0+4+7! 6:0+4+7!
` },
{ id: 'bachata', name: 'Bachata', from: 'República Dominicana', bpm: 130, vol: 88, sabor: 40, groove: 'bachata', key: 9, scale: 'minor', fam: 'mano', src: `
kick bachata_kick 48 0
hembra bongo_hembra 85 -10
macho bongo_macho 102 -14
slap bongo_slap 71 -12
mart bongo_martillo 50 -12
msoft bongo_martillo_soft 36 -12
guira guira_bachata_short 46 26
gl guira_bachata_long 74 26
bass bass 84 0
seg guitarra 64 20 room=8
req requinto 72 -20 room=16 echo=14
= Verso 4
kick X...x...X...x...
hembra X...........X... ............X... X...........X... ........X...X...
macho ..o.o........... ..............x. ..x.x........... ..........3...x.
slap ........X....... X.......X....... ........X....... X...............
mart ..........x..... ..x.x.....x..... ..........x..... ..x.x...........
msoft ......x.......x. ......x......... ......x.......x. ......x.........
guira X.o.x.o.X.o.x.o. X.o.x.o.X.o.x.2x X.o.x.o.X.o.x... X.o.x.o.X.o.x.o.
gl ................ ................ ..............o. ................
bass @ 0:0 8:7 12:12 | 0:5 8:12 12:5 | 0:-5 8:2 12:-5 | 0:0 8:7 12:0
seg @ 4:0+3+7 6:0+3+7~ 12:0+3+7 14:0+3+7~ | 4:0+5+8 6:0+5+8~ 12:0+5+8 14:0+5+8~ | 4:-1+2+7 6:-1+2+7~ 12:-1+5+7 14:-1+5+7~ | 4:0+3+7 6:0+3+7~ 12:0+3+7 14:0+3+7~
req @ 0:12 2:7 4:15 6:7 8:12 10:7 12:15 14:19 | 0:17 2:12 4:20 6:12 8:17 10:12 12:20 14:17 | 0:14 2:11 4:19 6:11 8:14 10:11 12:17 14:14 | 0:15 2:12 4:7 6:12 8:15 10:12 12:19 14:15
= Mambo 4 < Verso
macho ..x.x.....x...x. ..x.x.....x...2. ..x.x.....x...x. ..x.x.....3.x.2x
hembra X...........X...
guira X.xxX.xxX.xxX.xx
bass @ 0:0 6:0 8:7 12:12 14:7 | 0:5 6:5 8:12 12:5 14:0 | 0:-5 6:-5 8:2 12:7 14:2 | 0:0 6:0 8:7 12:0 14:-1
req @ 0:19! 1:17 2:15 4:12 6:15 8:19! 9:17 10:15 12:12 14:15 | 0:20! 1:19 2:17 4:12 6:17 8:20! 9:19 10:17 12:12 14:17 | 0:19! 1:17 2:14 4:11 6:14 8:19! 9:17 10:14 12:11 14:14 | 0:15! 2:12 4:7 6:12 8:15 10:19 12:24!
= Intro 2 < Verso
kick ................
hembra ................ ............X...
macho ................ ..........3...x.
mart ................
msoft ................
slap ................
bass @
seg @
= Repique 1! < Verso
hembra X...........X...
macho ....2.3.x2x2..3x
slap ........X.......
mart ..x.............
guira X.o.x.o.X.......
gl ............X...
req @ 0:12! 2:15 4:19 6:24!
= Corte 1! < Verso
kick X.....X.........
hembra X.....X.....X...
macho ..............3x
mart ................
msoft ................
slap X.....X.........
guira X.....X.........
gl ........x.......
bass @ 0:0! 6:0!
seg @ 0:0+3+7! 6:0+3+7!
req @ 0:12! 6:12!
` },
{ id: 'bachata-moderna', name: 'Bachata moderna', from: 'Bronx, NY', bpm: 122, vol: 96, sabor: 25, groove: 'bachata', key: 4, scale: 'minor', fam: 'melodia', src: `
kick kick_dembow 62 0
snare snare_dembow 44 0 room=20
hembra bongo_hembra 80 -10
macho bongo_macho 94 -14
mart bongo_martillo 56 -12
guira guira_bachata_short 50 26
hat hat_closed 40 -20
bass bass 84 0
seg guitarra 58 20 room=14
req requinto 70 -18 room=22 echo=26
syn pluck 46 12 room=28 echo=20
= Verso 4
hembra X...........X...
macho ..o.o.........x. ..o.o.....x...2.
mart ......x.x.x..... ..x...x.x.......
guira X.o.x.o.X.o.x.o.
kick X...........X...
bass @ 0:0 8:7 12:12 | 0:-4 8:3 12:8 | 0:3 8:10 12:3 | 0:-2 8:5 12:-2
seg @ 4:0+3+7 12:0+3+7 | 4:-4+0+3 12:-4+0+3 | 4:3+7+10 12:3+7+10 | 4:-2+2+5 12:-2+2+5
req @ 0:12 2:7 4:15 6:7 8:14 10:7 12:15 14:19 | 0:12 2:8 4:15 6:8 8:14 10:8 12:15 14:20 | 0:15 2:10 4:19 6:10 8:17 10:10 12:15 14:19 | 0:14 2:10 4:17 6:10 8:14 10:10 12:17 14:22
= Coro 4 < Verso
kick X...x...X...x...
snare ....X.......X...
hat x.xxx.xxx.xxx.x2
guira X.xxX.xxX.xxX.xx
syn @ 0:19 3:15 6:12 10:14 12:15 | 0:20 3:15 6:12 10:14 12:15 | 0:19 3:15 6:10 10:14 12:15 | 0:17 3:14 6:10 10:12 12:14
= Pausa 2 < Verso
kick ................
hembra ............X...
macho ................
mart ................
guira ................
syn @ 0:12 6:15 12:19 | 0:20 6:15 12:12
= Fill 1! < Coro
macho ....2.3.x2x2..3x
snare ........X.X.X2X3
hat ................
kick X.....X.........
syn @
` },
{ id: 'cumbia', name: 'Cumbia', from: 'Colombia · México', bpm: 112, vol: 70, sabor: 20, groove: 'straight', key: 2, scale: 'minor', fam: 'timbal', src: `
bell campana 84 -16
kick cumbia_kick 58 0
slap conga_slap 95 10
open conga_open 92 12
gl guacharaca_long 94 -26
gs guacharaca_short 80 -26
rim timbal_rim 60 20
mar maraca 56 30
bass bass 84 0
acc accordion 66 14 room=12
= Base 4
bell X...x...X...x...
kick X...x...X...x...
slap ..X.......X.....
open ......X.......X.
gl ..x...x...x...x.
gs ...X...X...X...X
bass @ 0:0 8:7 12:12 | 0:0 8:7 12:3 | 0:-5 8:2 12:-5 | 0:-5 8:2 12:-1
acc @ 2:12+15 6:12+15 10:12+15 14:12+15 | 2:12+15 6:12+15 10:12+15 14:12+15 | 2:11+14 6:11+14 10:11+14 14:11+17 | 2:11+14 6:11+17 10:11+14 14:11+14
= Melodía 4 < Base
mar x.xxx.xxx.xxx.xx
acc @ 0:12! 3:15 4:19 6:19 8:17 10:15 12:14 14:15 | 0:12! 3:15 4:19 8:24! 12:22 14:19 | 0:17! 3:14 4:11 6:14 8:17 10:19 12:17 14:14 | 0:14! 3:11 4:7 8:11 10:14 12:12!
= Sonidera 2 < Melodía
bell ................
slap ..X..x....X..x..
open ......X..x....XX
rim ....x.......x..2
= Fill 1! < Base
rim ........xxX.2.3X
open ......X.....x.X.
slap ..X......x..x...
gl ..x...x.........
gs ...X...X........
acc @
= Corte 1! < Base
kick X..X..X.........
bell X..X..X.....x.x.
slap ................
open X..X..X.......X.
gl ........X.......
gs ................
bass @ 0:0! 3:0! 6:0!
acc @ 0:0+3+7+12! 3:0+3+7+12! 6:0+3+7+12!
` },
{ id: 'dembow', name: 'Dembow', from: 'Capotillo, RD', bpm: 118, vol: 73, sabor: 15, groove: 'dembow', key: 5, scale: 'minor', fam: 'bateria', src: `
kick kick_dembow 86 0
snare snare_dembow 76 0
rim timbal_rim 58 16
hat hat_closed 46 -18
guira guira_short 56 28
palo tambora_palo 64 -22
sub sub 74 0
syn pluck 50 -10 room=14 echo=18
horn airhorn 38 0 room=18
siren laser 32 0 echo=30
= Base 2
kick X...X...X...X...
snare ...X..X....X..X.
hat x.x.x.x.x.x.x.x2
rim ...x..x....x..x. ...x..x....x..22
sub @ 0:0 8:0 14:3 | 0:-4 8:-4 14:-2
= Perreo 2 < Base
guira x.xxx.xxx.xxx.xx
palo ..x..x....x..x.x
syn @ 0:12! 3:12 6:15 8:12! 11:12 14:10 | 0:8! 3:8 6:12 8:8! 11:10 14:11
= Chopeo 2 < Perreo
snare ...X..X.2..X..X2 ...X..X.3.3X..33
kick X...X...X...X.X.
siren ................ ........x.......
= Fill 1! < Base
kick X.....X.....X...
snare ...X..X.2.2.3.4X
horn x...............
sub @ 0:0!
= Corte 1! < Base
kick X..X..X.........
snare X..X..X.......22
hat ................
rim ................
horn ........X.......
sub @ 0:0! 3:0! 6:0!
` },
{ id: 'reggaeton', name: 'Reggaetón', from: 'Puerto Rico', bpm: 94, vol: 72, sabor: 15, groove: 'dembow', key: 11, scale: 'minor', fam: 'bateria', src: `
kick kick_dembow 86 0
snare snare_dembow 72 0
clap clap 50 0 room=14
rim timbal_rim 48 18
hat hat_closed 44 -18
ho hat_open 34 -18
shk shaker 40 26
sub sub 78 0
syn pluck 52 -12 room=20 echo=24
gtr guitarra 44 20 room=16
= Verso 4
kick X...X...X...X...
snare ...X..X....X..X.
hat x.x.x.x.x.x.x.x.
sub @ 0:0 6:0 8:0 14:0 | 0:-4 6:-4 8:-4 14:-4 | 0:3 6:3 8:3 14:3 | 0:-2 6:-2 8:-2 14:-2
gtr @ 0:0+3+7 | 0:-4+0+3 | 0:3+7+10 | 0:-2+2+5
= Coro 4 < Verso
clap ....X.......X...
hat x.xxx.x2x.xxx.x3
ho ..............o.
shk xoxoxoxoxoxoxoxo
syn @ 0:12! 3:15 6:19 8:17 11:15 14:14 | 0:12! 3:15 6:20 8:19 11:15 14:12 | 0:15! 3:19 6:22 8:19 11:17 14:15 | 0:14! 3:17 6:22 8:17 11:14 14:10
= Pared 2 < Coro
rim ...x..x....x..x. ...x..x....x.x22
hat ................
shk ................
= Fill 1! < Verso
snare ...X..X.x.x.2.3X
kick X...X...........
sub @ 0:0!
gtr @
= Corte 1! < Verso
kick X...............
snare ............X.XX
hat ................
sub @ 0:0!
gtr @
syn @ 0:12! 2:12 4:12
` },
{ id: 'calle', name: 'Mambo de calle', from: 'Dominican NYC', bpm: 162, vol: 64, sabor: 20, groove: 'straight', key: 0, scale: 'minor', fam: 'tambora', src: `
kick kick_dembow 74 0
mk merengue_kick 60 0
clap clap 44 0
palo tambora_palo 90 14
open tambora_open 82 -14
low tambora_low 84 -10
guira guira_short 82 26
bell bell_mambo 56 -28
sub sub 64 0
pno piano 60 -14 room=10
sax brass 66 16 room=14
horn airhorn 34 0
= Base 4
kick X...X...X...X...
mk X...x...X...x...
palo ...x.......x..x.
open ox....X...o.....
low ..............X.
guira X.xxX.xxX.xxX.xx
sub @ 0:0 8:0 12:7 | 0:-4 8:-4 12:3 | 0:3 8:3 12:-2 | 0:-5 8:-5 12:-1
pno @ 0:0+12 2:3+15 3:7+19 6:0+12 8:3+15 10:7+19 11:3+15 14:0+12 | 0:0+12 2:3+15 3:8+20 6:0+12 8:3+15 10:8+20 11:3+15 14:0+12 | 0:3+15 2:7+19 3:10+22 6:3+15 8:7+19 10:10+22 11:7+19 14:3+15 | 0:2+14 2:7+19 3:11+23 6:2+14 8:7+19 10:11+23 11:7+19 14:2+14
= Mambo 4 < Base
clap ....X.......X...
bell X.x.X.xxX.x.X.xx
sax @ 0:12! 2:12 3:15! 6:12 8:19! 10:15 11:12! 14:15 | 0:12! 2:12 3:15! 6:12 8:20! 10:15 11:12! 14:15 | 0:15! 2:15 3:19! 6:15 8:22! 10:19 11:15! 14:19 | 0:14! 2:14 3:19! 6:14 8:23! 10:19 11:14! 14:11
= A palo limpio 2 < Mambo
kick ................
mk X...x...X...x...
sub @
pno @
= Fill 1! < Base
palo x.x.xxxx2.2.3.3.
open ....X...X...x.x.
low ..............XX
kick X.......X.......
pno @
= Corte 1! < Base
kick X..X..X.........
mk X..X..X.........
palo ............x.xx
open ................
low X..X..X.......X.
guira X..X..X.........
horn ........x.......
sub @ 0:0! 3:0! 6:0!
pno @ 0:0+3+7+12! 3:0+3+7+12! 6:0+3+7+12!
` },
{ id: 'pambiche', name: 'Pambiche', from: 'Palm Beach merengue', bpm: 124, vol: 66, sabor: 60, groove: 'tipico', key: 2, scale: 'major', fam: 'tambora', src: `
kick merengue_kick 62 0
slap tipico_slap 86 -10
palo tambora_palo 86 14
open tipico_open 94 -12
guira guira_short 76 26
gl guira_long 64 26
bass babybass 84 0
acc accordion 64 8 room=12
= Base 4
kick X.......X.......
slap X...x...X...x...
palo ..xx.x....xx.x..
open ......XX......XX
guira ..xx..xx..xx..xx
gl X...X...X...X...
bass @ 0:0 6:0 8:7 14:4 | 0:0 6:0 8:7 14:2 | 0:7 6:7 8:2 14:5 | 0:7 6:7 8:2 14:-1
acc @ 0:7+12 3:7+12 6:4+7 10:7+12 14:7+16 | 0:7+12 3:4+7 6:4+7 10:7+12 | 0:5+11 3:5+11 6:7+14 10:5+11 14:5+14 | 0:5+11 3:7+11 6:5+7 10:4+7
= Jaleo 4 < Base
slap X...X...X...X...
palo ..xx.xx...xx.xx.
acc @ 0:12! 2:16 4:19 6:16 8:12! 10:7 12:12 14:16 | 0:12! 2:16 4:19 6:24 8:19! 10:16 12:12 14:14 | 0:14! 2:17 4:11 6:14 8:17! 10:14 12:11 14:7 | 0:14! 2:11 4:7 6:11 8:14! 10:17 12:14 14:11
= Fill 1! < Base
palo ..xx.x..2x2x3x3x
open ......XX......XX
gl X...X...X.......
guira ..xx..xx........
acc @
` },
{ id: 'salsa', name: 'Salsa', from: 'Nueva York · Cali', bpm: 96, vol: 74, sabor: 45, groove: 'salsa', key: 0, scale: 'minor', fam: 'timbal', src: `
clave claves 62 -10
casc cascara 48 28
slap conga_slap 88 -14
open conga_open 84 -14
tumba tumba 80 -20
heel conga_mute 46 -14
mart bongo_martillo 54 18
hemb bongo_hembra 58 18
bell bell_mambo 44 30
bb bell_bongo 42 22
gl guiro_long 38 -30
gs guiro_short 36 -30
tim timbal_hi 62 22 room=10
tlo timbal_lo 62 26 room=10
bass babybass 88 0
pno piano 68 8 room=10
= Verso 2
clave ..X.X...X..X..X.
casc X.x.Xx.xX.xX.x.x
slap ..X.......X.....
open ......xX......xX
heel oo.oo...oo.oo...
mart XoxoxoXoXoxoxo.o
hemb ......x.......x.
gl X...X...X...X...
gs ..xx..xx..xx..xx
bass @ 3:7 6:5 11:12 14:7 | 3:2 6:7 11:2 14:0
pno @ 0:0+12 2:3+15 3:7+19 5:0+12 7:5+17 9:8+20 11:0+12 13:5+17 15:7+19 | 0:7+19 2:11+23 3:2+14 5:7+19 7:5+17 9:11+23 11:2+14 13:7+19 15:0+12
= Montuno 2 < Verso
casc ................
mart ................
hemb ................
bell X.x.Xx.xX.xXxx.x
bb X...x.x.X...x.x.
tumba ...........xx... ................
= Mambo 2 < Montuno
bass @ 0:0! 3:7 6:5 11:12 14:7 | 3:2 6:7 11:2 14:0
tim ..............x. .............x2.
= Abanico 1! < Verso
tim ........X.3333X.
tlo x.....x.........
casc ................
= Cierre 1! < Verso
clave ..X.X...X..X..X.
slap ................
open ..X.X...X..X..X.
heel ................
mart ................
casc ................
gl ................
gs ................
tim ..X.X...X..X..X.
tlo ..X.X...X..X..X.
bass @ 2:0! 4:0! 8:7! 11:7! 14:0!
pno @ 2:0+3+7+12! 4:0+3+7+12! 8:-1+2+7+11! 11:-1+2+7+11! 14:0+3+7+12!
` },
{ id: 'soca', name: 'Soca', from: 'Trinidad & Tobago', bpm: 158, vol: 71, sabor: 15, groove: 'straight', key: 7, scale: 'major', fam: 'fx', src: `
kick kick_dembow 86 0
snare snare_soca 68 0
clap clap 48 0
hat hat_closed 46 -16
ho hat_open 42 -16
bell bell_cha 42 26
tim timbal_hi 56 20
wh whistle 34 -20 room=14
bass bass 78 0
pan steelpan 62 10 room=18
brs brass 50 -12 room=14
= Jump 4
kick X...X...X...X...
snare ...x..x....x..x.
hat x.xxx.xxx.xxx.xx
ho ..x...x...x...x.
bass @ 0:0 3:0 6:7 8:0 11:0 14:7 | 0:5 3:5 6:12 8:5 11:5 14:0 | 0:7 3:7 6:2 8:7 11:7 14:2 | 0:0 3:0 6:7 8:0 11:4 14:2
pan @ 0:12 3:16 6:19 8:16 11:12 14:16 | 0:17 3:21 6:24 8:21 11:17 14:21 | 0:14 3:19 6:23 8:19 11:14 14:19 | 0:12 3:16 6:19 8:24!
= Wine 4 < Jump
clap ....X.......X...
bell x.xx.x.xx.xx.x.x
wh ................ ................ ................ x.x.x...........
brs @ 0:12+16! 3:12+16 6:12+16! | 0:12+17! 3:12+17 6:12+17! | 0:11+14! 3:11+14 6:11+14! | 0:12+16! 6:12+19!
= Fill 1! < Jump
snare X.x.X.x.2222X3X3
tim ........x.x.X.X.
kick X...X...........
pan @
= Corte 1! < Jump
kick X.....X.........
snare X.....X.....xxxx
hat ................
ho ................
wh ........x.x.....
bass @ 0:0! 6:0!
pan @ 0:12+16+19! 6:12+16+19!
` },
{ id: 'dancehall', name: 'Dancehall', from: 'Kingston', bpm: 100, vol: 75, sabor: 20, groove: 'dembow', key: 6, scale: 'minor', fam: 'bateria', src: `
kick kick_dembow 86 0
rim rimshot 66 8
snare snare_dembow 56 0
hat hat_closed 44 -16
shk shaker 38 26
cga quinto 52 -20
sub sub 82 0
org organ 40 12 room=16
syn pluck 46 -14 echo=26 room=16
siren laser 30 0 echo=34
= Riddim 2
kick X..x..x.X..x....
rim ...X..X....X..X.
hat ..x...x...x...x.
shk xoxoxoxoxoxoxoxo
sub @ 0:0 3:0 6:0 8:0 11:-2 | 0:-4 3:-4 6:-4 8:-2 11:-2
org @ 2:0+3+7 6:0+3+7 10:0+3+7 14:0+3+7 | 2:-4+0+3 6:-4+0+3 10:-2+2+5 14:-2+2+5
= Drop 2 < Riddim
snare ............X...
cga ..x..x....x..xx.
syn @ 0:12! 3:15 6:14 10:12 12:10 | 0:12! 3:8 6:12 10:14 12:17
= Fill 1! < Riddim
kick X...............
rim ...X..X.2.2.3.3X
siren ........x.......
sub @ 0:0!
org @
` },
{ id: 'reggae', name: 'Reggae one drop', from: 'Jamaica', bpm: 76, vol: 100, swing: 14, sabor: 40, groove: 'straight', key: 9, scale: 'minor', fam: 'guira', src: `
kick kick_dembow 80 0
rim rimshot 72 0 room=16
hat hat_closed 50 -14
ho hat_open 34 -14
tim timbal_hi 56 16 echo=20
bongo bongo_hembra 48 -24
bass bass 90 0
org organ 46 16 room=12
gtr guitarra 54 -16 echo=16
mel marimba 44 10 echo=26
= One drop 4
kick ........X.......
rim ........X.......
hat x.x.X.x.x.x.X.x.
org @ 2:12+15 3:12+15~ 6:12+15 7:12+15~ 10:12+15 11:12+15~ 14:12+15 15:12+15~ | 2:12+17 3:12+17~ 6:12+17 7:12+17~ 10:12+17 11:12+17~ 14:12+17 15:12+17~ | 2:14+19 3:14+19~ 6:14+19 7:14+19~ 10:14+19 11:14+19~ 14:14+19 15:14+19~ | 2:12+15 3:12+15~ 6:12+15 7:12+15~ 10:12+15 11:12+15~ 14:12+15 15:12+15~
gtr @ 4:12+15+19 12:12+15+19 | 4:12+17+20 12:12+17+20 | 4:10+14+19 12:10+14+19 | 4:12+15+19 12:12+15+19
bass @ 0:0 3:0 6:3 8:7 12:3 | 0:5 3:5 6:8 8:12 12:8 | 0:-5 3:-5 6:-2 8:2 12:-2 | 0:0 6:7 8:0
= Steppers 4 < One drop
kick X...X...X...X...
bongo ..x..x....x..x.x
ho ..............x.
mel @ 0:12 4:15 6:19 | 0:17 4:20 6:17 | 0:14 4:19 6:22 | 0:19 4:15 6:12
= Fill 1! < One drop
tim ....x.x.xxxx2.3.
kick X...............
rim ............X...
org @
gtr @
` },
{ id: 'plena', name: 'Plena', from: 'Ponce, PR', bpm: 104, vol: 76, sabor: 45, groove: 'salsa', key: 7, scale: 'major', fam: 'mano', src: `
seg pandereta_lo 84 -16
pun pandereta_mid 76 14
req pandereta_hi 70 26
gl guiro_long 46 -28
gs guiro_short 44 -28
con conga_open 60 -8
bass babybass 82 0
acc accordion 64 6 room=12
= Base 4
seg X.....x.X.....x.
pun ..x.x.....x.x...
req X..x..x...x.x... X..x..x.x..x..x.
gl X...X...X...X...
gs ..xx..xx..xx..xx
bass @ 0:0 6:7 8:0 14:4 | 0:0 6:7 8:0 14:2 | 0:7 6:2 8:7 14:2 | 0:7 6:2 8:7 14:-1
acc @ 0:7+12 4:7+16 6:7+12 10:4+7 | 2:4+7 4:7+12 8:4+7 | 0:5+11 4:5+14 6:5+11 10:5+7 | 2:5+7 4:5+11 8:4+7
= Coro 4 < Base
con ......xx......xx
req X.x2..x.x.x2..x. X.x2..x.3.3...X.
acc @ 0:12! 2:12 4:16 6:19 8:16 10:12 12:14 14:16 | 0:12! 4:7 8:4 12:7 | 0:14! 2:14 4:17 6:14 8:11 10:14 12:17 14:14 | 0:12! 4:16 8:12
= Repique 1! < Base
req X.2.X.2.3.3.4.X.
pun ..x.x...........
acc @
` },
{ id: 'bomba', name: 'Bomba sicá', from: 'Loíza, PR', bpm: 98, vol: 81, sabor: 60, groove: 'salsa', key: 0, scale: 'minor', fam: 'mano', src: `
bul barril 92 -8
bsl barril_slap 72 -8
pri quinto 68 20
pris conga_slap 76 20
cua cua 60 30
mar maraca 56 -28
low tumba 62 -18
= Sicá 2
bul X.....x.X.....xx
bsl ...x.......x....
cua x..xx.x.x..xx.x.
mar x.x.x.x.x.x.x.x.
= Piquete 2 < Sicá
pri ..x..xx...x.xxx. x.xx..2.x.xx.33.
pris X.......X....... ....X.......X..X
low ....x.......x...
= Llamada 1! < Sicá
bul X.....X.........
pri ........2.2.3.4X
pris X.....X.........
` },
{ id: 'kompa', name: 'Kompa', from: 'Haïti', bpm: 112, vol: 77, sabor: 30, groove: 'salsa', key: 4, scale: 'minor', fam: 'timbal', src: `
kick cumbia_kick 64 0
bell bell_cha 54 22
flo timbal_lo 48 -20
cslap conga_slap 82 -12
copen conga_open 80 -12
hat hat_closed 42 -18
snare rimshot 52 0
bass bass 82 0
gtr guitarra 60 18 echo=14
lead requinto 60 -18 room=18 echo=22
key organ 34 10 room=14
= Kompa 4
kick X...X...X...X...
bell X..x..x...x.x...
cslap ..x.......x.....
copen ......xx......xx
hat ..x...x...x...x.
bass @ 0:0 6:7 8:0 12:3 | 0:-4 6:3 8:-4 12:0 | 0:-2 6:5 8:-2 12:2 | 0:0 6:7 8:0 12:-2
gtr @ 2:12+15 3:12+15 6:12+15 10:12+15 11:12+15 14:12+15 | 2:12+15 3:12+15 6:12+15 10:12+15 11:12+15 14:12+15 | 2:10+14 3:10+14 6:10+14 10:10+14 11:10+14 14:10+14 | 2:12+15 3:12+15 6:12+15 10:12+15 11:12+15 14:12+15
= Zouk love 4 < Kompa
snare ...x..x...x.....
key @ 0:0+3+7 | 0:-4+0+3 | 0:-2+2+5 | 0:0+3+7
lead @ 0:19 3:15 6:12 8:15 12:14 | 0:15 3:12 6:8 8:12 12:15 | 0:17 3:14 6:10 8:14 12:17 | 0:15 4:12 8:7
= Fill 1! < Kompa
flo ........x.x.2.3X
snare ....x...x...x.x.
gtr @
` },
{ id: 'calypso', name: 'Calypso', from: 'Port of Spain', bpm: 118, vol: 83, sabor: 30, groove: 'salsa', key: 5, scale: 'major', fam: 'palitos', src: `
kick cumbia_kick 62 0
rim rimshot 50 0
shk shaker 58 26
cga conga_open 76 -16
csl conga_slap 78 -16
bell bell_cha 40 28
bass babybass 84 0
pan steelpan 72 -8 room=16
pan2 steelpan 50 20 room=20
= Road 4
kick X.......X.......
rim ...x..x....x..x.
shk xoXoxoXoxoXoxoXo
cga ......xx......xx
csl ..x.......x.....
bass @ 0:0 6:4 8:7 14:4 | 0:5 6:9 8:12 14:9 | 0:7 6:11 8:14 14:11 | 0:0 6:4 8:7 14:0
pan @ 0:12 3:16 6:19 8:21 11:19 14:16 | 0:17 3:21 6:24 8:21 11:17 14:21 | 0:23 3:19 6:17 8:14 11:17 14:19 | 0:16 3:19 6:16 8:12!
= Fête 4 < Road
bell x.xx.x.xx.xx.x.x
pan2 @ 2:7+12 6:7+12 10:7+12 14:7+12 | 2:9+12 6:9+12 10:9+12 14:9+12 | 2:7+11 6:7+11 10:7+11 14:7+11 | 2:7+12 6:7+12 10:7+12 14:7+12
= Fill 1! < Road
csl ..x.x.x.2.2.3.X.
cga ........x.x...XX
pan @ 0:12 2:16 4:19 6:24!
` },
{ id: 'blank', name: 'Blank', from: 'Start from zero', bpm: 120, sabor: 10, groove: 'straight', key: 9, scale: 'minor', fam: 'mine', src: `
kick merengue_kick 80 0
snare snare_dembow 70 0
palo tambora_palo 72 14
open tambora_open 80 -14
guira guira_short 60 26
hem bongo_hembra 78 -10
mac bongo_macho 72 -12
bell campana 54 -24
bass bass 76 0
= A 2
kick ................
= B 2
kick ................
` },
];

const BLANK_TRACK = { vol: 80, pan: 0, mute: false, solo: false, tune: 0, tone: 100, decay: 100, room: 0, echo: 0 };
export const newTrack = (snd, o = {}) => ({ snd, ...BLANK_TRACK, ...o });
export const emptyRow = bars => ({ s: Array(bars * 16).fill(0), r: {}, n: {} });

function parseRow(text, bars) {
  const row = emptyRow(bars), n = bars * 16;
  if (text.startsWith('@')) {
    const cells = text.slice(1).split('|');
    for (let b = 0; b < bars; b++) for (const tok of (cells[b % cells.length] || '').trim().split(/\s+/).filter(Boolean)) {
      const [, step, notes, mark] = tok.match(/^(\d+):([-+\d]+?)([!~]?)$/), j = b * 16 + +step;
      row.s[j] = mark === '!' ? 1 : mark === '~' ? .42 : .76; row.n[j] = notes.split('+').map(Number);
    }
    return row;
  }
  const chars = text.replace(/\s/g, '');
  for (let j = 0; j < n; j++) { const c = chars[j % chars.length]; if (VEL[c]) row.s[j] = VEL[c]; else if (c > '1' && c < '5') { row.s[j] = .8; row.r[j] = +c; } }
  return row;
}

export function build(id) {
  const p = SRC.find(x => x.id === id), tracks = [], alias = [], pats = [], texts = {}; let cur;
  for (const line of p.src.trim().split('\n')) {
    if (line.startsWith('=')) {
      const [, name, bars, bang, parent] = line.match(/^= (.+?) (\d)(!?)(?: < (.+))?$/);
      cur = { name, bars: +bars, fill: !!bang, rows: parent ? { ...texts[parent] } : {} }; texts[name] = cur.rows; pats.push(cur);
    } else if (!cur) {
      const [a, snd, vol, pan, ...rest] = line.split(' '); alias.push(a); tracks.push(newTrack(snd, { vol: +vol, pan: +pan, ...Object.fromEntries(rest.map(r => { const [k, v] = r.split('='); return [k, +v]; })) }));
    } else { const i = line.indexOf(' '); cur.rows[line.slice(0, i)] = line.slice(i + 1); }
  }
  const out = pats.map(({ name, bars, fill, rows }) => ({ name, bars, fill, d: alias.map(a => rows[a] ? parseRow(rows[a], bars) : emptyRow(bars)) }));
  const at = n => out.findIndex(x => x.name === n), fills = out.map((x, i) => x.fill ? i : -1).filter(i => i >= 0), main = out.map((x, i) => x.fill || x.name === 'Intro' ? -1 : i).filter(i => i >= 0), song = [];
  if (at('Intro') >= 0) song.push([at('Intro'), 1]);
  if (id !== 'blank') { song.push([main[0], 2]); if (fills.length) song.push([fills[0], 1]); song.push([main[1] ?? main[0], 2]); if (main[2] !== undefined) song.push([main[2], 2]); if (fills.length) song.push([fills[0], 1]); song.push([main[1] ?? main[0], 2]); if (fills.length) song.push([fills.at(-1), 1]); }
  return { v: 4, name: id === 'blank' ? 'New beat' : p.name, preset: id, bpm: p.bpm, swing: p.swing || 0, sabor: p.sabor, groove: p.groove, key: p.key, scale: p.scale, master: { vol: p.vol || 80, bass: 0, treble: 0, drive: 18, room: 6 }, tracks, pats: out, song };
}
export const PRESETS = SRC.map(({ id, name, from, bpm, fam }) => ({ id, name, from, bpm, fam }));
