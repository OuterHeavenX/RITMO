'use strict';
const $=id=>document.getElementById(id),btn=(el,title,fn)=>{let b=document.createElement('button');b.textContent=title;b.onclick=fn;el.append(b);return b}
const names=['Tumba','Stick','Slap','Güiro ↓','Bongó rim','Bongó','Quinto','Güiro ↑','Cowbell','Claves','Maracas','Timbal','Kick','Snare','Hi-hat','Rimshot']
const ids=[74,93,76,68,78,77,75,67,80,66,70,72,90,85,84,73]
const hues=['#ff9968','#c6a0ff','#67e1dd','#d1fa76']
const parts=['Intro','Verse','Chorus','Mambo','Fill 1','Fill 2','Fill 3','Fill 4','Break','Ending']
// Hex characters mark sixteenth notes within a bar. Each row maps pad numbers to accents.
const styles=[
['Merengue típico',154,{0:'08a',1:'247ace',2:'6e',3:'048c',7:'26ae',6:'7f',8:'08'}],
['Bachata tradicional',126,{4:'0268a',5:'4ce',3:'048c',7:'26ae',6:'7f',10:'159d'}],
['Perico ripiao',168,{0:'038b',1:'2469ce',2:'7f',3:'048c',7:'2367abef',8:'048c'}],
['Merengue derecho',146,{0:'08',1:'26ae',2:'4c',3:'048c',7:'2367abef',6:'7e'}],
['Merengue de orquesta',136,{0:'078f',1:'26ae',2:'4c',3:'048c',7:'26ae',8:'048c',12:'08',11:'e'}],
['Pambiche',112,{0:'03a',1:'2579df',2:'6c',3:'0368be',7:'25ad',6:'7e'}],
['Merengue urbano',132,{0:'06a',1:'2ae',2:'4c',3:'048c',7:'26ae',12:'038b',13:'4c'}],
['Mambo',150,{0:'038b',2:'6e',1:'247acf',8:'0268ac',11:'7f',3:'048c',7:'26ae'}],
['Bachata moderna',128,{4:'02689a',5:'4cf',6:'7e',3:'048c',7:'26ae',12:'08',10:'159d'}],
['Bachata romántica',112,{4:'028a',5:'4ce',3:'08',7:'4c',10:'26ae',6:'f'}],
['Bachata sensual',104,{4:'268ab',5:'4ce',3:'08',7:'26ae',12:'07a',13:'c'}],
['Bachata rápida',146,{4:'023689ab',5:'4ce',3:'048c',7:'26ae',6:'7f',10:'159d'}],
['Bachata de amargue',118,{4:'02368ab',5:'4ce',3:'048c',7:'26a',6:'7f',9:'c'}],
['Salsa',102,{0:'7f',2:'4c',6:'6e',4:'028a',5:'4c',9:'036',8:'048c'}],
['Bolero',82,{4:'028a',5:'46ce',10:'02468ace',6:'7f',9:'036'}],
['Dembow',116,{12:'048c',13:'36be',14:'0268ae',11:'7f',3:'08'}],
['Cumbia',94,{0:'078f',6:'4c',3:'048c',7:'26ae',10:'159d',8:'26ae'}],
['Reggaeton',96,{12:'048c',13:'36be',14:'02468ace',9:'7f',10:'1a'}],
['Blank loop',120,{}]]
const maps=[],refs=[],chunks=[],sliceNames={0:'Low drum',1:'Knock',2:'Slap',3:'Scrape A',7:'Scrape B',12:'Kick'}
styles[0]=['Merengue · studio',150,{0:'6e',1:'37bf',2:'09',3:'048c',7:'26ae',12:'048c'}]
let chain=[],cursor=-1,follow=false,strength=1,mode='grid',gridCells=[],tracks=[],refStyle=-1
function arrange(idx){
 if(idx>=19){
 let a=arrange(0),map=maps[idx-19]
 a.forEach((section,p)=>{if(p>=8)return
 section.forEach((row,i)=>{for(let j=0;j<64;j++){
 if(p>=4&&j%16>=16-[4,6,8,8][p-4])continue
 let v=map[i][j%map[i].length]
 if(p===0&&i!==3&&i!==7)v=0
 if(p===2&&i===8&&j%4===0)v=.72
 if(p===3&&i===11&&[3,7,10,14].includes(j%16))v=.78
 if(p===3&&i===8&&j%4===2)v=.66
 row[j]=v
 }})});return a
 }

 const base=styles[idx][2]
 return parts.map((_,part)=>{
 let a=names.map(()=>Array(64).fill(0))
 if(idx===18)return a
 for(let bar=0;bar<4;bar++){
 const put=(i,str,g=1)=>{for(const h of str){let j=parseInt(h,16);a[i][16*bar+j]=g*(j%4===0?1:j%2?.55:.79)}}
 for(let [n,s] of Object.entries(base)){
 let i=+n
 if((idx===13||idx===14)&&i===9&&bar%2)s='4a'
 if(part===0&&![1,3,4,7,9,10,14].includes(i))continue
 if(part===8||part===9)continue
 put(i,s,[3,7,10,14].includes(i)?.69:1)
 }
 if(part===1&&bar%2)put(idx===1||idx>=8&&idx<=12?4:6,bar===1?'b':'9d',.58)
 if(part===0)put(11,'ce')
 if(part===2){put(8,'048c',.82);put(6,'37bf');put(11,bar%2?'ae':'e')}
 if(part===3){put(8,'0268ac');put(15,'37bf');put(11,'4ae');put(2,'6e')}
 if(part>=4&&part<=7){
 let line=[[4,5,4,6],[0,2,1,2,0,1],[11,15,11,15,11,11,15,11],[6,4,5,2,6,5,0,8]][part-4]
 for(let row of a)row.fill(0,bar*16+16-line.length,bar*16+16)
 line.forEach((i,j)=>a[i][16*bar+16-line.length+j]=.56+.44*j/line.length)
 }
 if(part===8){put(0,'03');put(2,'6');put(1,'e')}
 if(part===9){put(0,'0368');put(11,'368');put(8,'8')}
 }
 return a})
}
let dirty=false,style=0,score=arrange(0),part=1,home=1,pending=null,size=64,page=0,pad=0,playing=false,recording=false,timer,next,step,epoch=0,times=[],undoStack=[],voices=new Set()
let ctx,master,send,delay,room,lo,hi,ready,kit=[],custom={},channels=[],last=[],ui=[],cells=[],tabs=[],pages=[],mixers=[],opts={},quick=[]
const raw=Promise.all(ids.map(async id=>{let r=await fetch(id+'.wav');if(!r.ok)throw Error('Sample missing');return r.arrayBuffer()}))
const db=new Promise((res,rej)=>{let r=indexedDB.open('ritmo-custom',1);r.onupgradeneeded=()=>r.result.createObjectStore('pads');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}).catch(()=>null)
async function storage(i,data){let d=await db;if(!d){if(data!==undefined)throw Error();return}return new Promise((res,rej)=>{let tx=d.transaction('pads',data===undefined?'readonly':'readwrite'),s=tx.objectStore('pads'),r=data===undefined?s.get(i):data===null?s.delete(i):s.put(data,i);tx.oncomplete=()=>res(r.result);tx.onabort=()=>rej(tx.error)})}
const note=t=>$('notice').textContent=t
function param(name,label,value,max=100,min=0){let l=document.createElement('label');l.textContent=label;let r=document.createElement('input');r.type='range';r.min=min;r.max=max;r.value=value;r.oninput=effects;l.append(r);document.querySelector('footer').append(l);opts[name]=r}
param('swing','Swing',0,40);param('feel','Feel',26);param('echo','Echo',0,55);param('space','Room',8,60);param('bass','Bass',0,10,-10);param('top','Treble',0,10,-10);param('volume','Output',72)
function tempo(){return Math.max(50,Math.min(230,+$('bpm').value||120))}
function effects(){if(!ctx)return;master.gain.value=+opts.volume.value/100;delay.delayTime.value=45/tempo();send.gain.value=opts.echo.value/100;room.gain.value=opts.space.value/100;lo.gain.value=+opts.bass.value;hi.gain.value=+opts.top.value;let solo=mixers.some(m=>m.s);channels.forEach(([g,p,eq,wet],i)=>{let m=mixers[i];eq.gain.value=+m.eq.value;wet.gain.value=m.room.value/100;g.gain.setTargetAtTime(m.m||solo&&!m.s?0:m.level.value/100,ctx.currentTime,.008);p.pan.value=m.pan.value/100})}
async function audio(){
 if(!ctx){
 ctx=new AudioContext({latencyHint:'interactive'})
 buildMixer()
 ready=Promise.all([loadSlices(),raw.then(arr=>Promise.all(arr.map(async(b,i)=>{kit[i]=await ctx.decodeAudioData(b.slice(0));let x=await storage(i);if(x){custom[i]=await decode(x);waveform(i,custom[i][0].getChannelData(0))}})))]).then(draw)
 }
 await ctx.resume();await ready
}
async function decode(files){return Promise.all(files.map(async f=>{let b=await ctx.decodeAudioData(f.slice(0));if(b.duration>4)throw Error();return b}))}
function bytes(str){return Uint8Array.from(atob(str),c=>c.charCodeAt(0))}
let packData=[]
function loadSlices(){
 packData.forEach(({audio,grid},r)=>{
 let pair=audio.map(str=>new Int16Array(bytes(str).buffer,44))
 chunks[r]={}
 for(let key of [0,1,2,3,7,12]){
 let row=grid[key],data=pair[key===12?2:key===3||key===7?1:0]
 if(!data||!row.some(Boolean))continue
 let n=row.length,w=Math.floor(data.length/n),extra=data.length%n,fallback=row.indexOf(Math.max(...row))
 chunks[r][key]=row.map((v,j)=>{let k=v?j:fallback,start=k*w+Math.min(k,extra),len=Math.min(data.length-start,(w+(k<extra?1:0))*(key===12?4:1)),b=ctx.createBuffer(1,len,24000),d=b.getChannelData(0);for(let q=0;q<len;q++)d[q]=data[start+q]/32768/Math.max(.25,row[k]);return b})
 }
 })
}
function install(pack){
 if(!Array.isArray(pack)||!pack.length||pack.length>12)throw Error()
 for(let {name,tempo,grid,audio,ref} of pack){
 if(typeof name!=='string'||name.length>48||!Number.isFinite(tempo)||tempo<50||tempo>230||!Array.isArray(grid)||grid.length!==16||!Array.isArray(audio)||![2,3].includes(audio.length))throw Error()
 let len=grid[0].length
 if(![32,64].includes(len)||grid.some(row=>!Array.isArray(row)||row.length!==len||row.some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error()
 for(let raw of [...audio,ref]){let a=bytes(raw);if(a.length<100||a.length%2||!raw.startsWith('UklGR')||new DataView(a.buffer).getUint32(24,true)!==24000)throw Error()}
 }
 stop();styles.length=19;refs.forEach(x=>URL.revokeObjectURL(x));maps.length=refs.length=chunks.length=quick.length=0;refStyle=-1
 $('preset').length=19;$('quick').replaceChildren();packData=pack
 pack.forEach(({name,tempo,grid,ref},i)=>{
 styles.push([name,tempo]);maps.push(grid);refs.push(URL.createObjectURL(new Blob([bytes(ref)],{type:'audio/wav'})));$('preset').add(new Option(name,19+i));if(i<3)shortcut(19+i)
 })
 btn($('quick'),'Blank',()=>loadStyle(18,false))
 if(ctx)loadSlices()
 dirty=false;loadStyle(19,false);$('source').textContent='Local kit · '+pack.length+' loops'
}
$('importKit').onclick=()=>$('pack').click()
$('pack').onchange=async e=>{
 let file=e.target.files[0];e.target.value='';if(!file||dirty&&!confirm('Replace unsaved edits?'))return
 try{if(file.size>25000000)throw Error();let pack=JSON.parse(await file.text());install(pack)
 try{await storage('pack31',pack);note('Kit saved here. Tap Play.')}catch{note('Kit active for this session only.')}
 }catch{note('Choose the RITMO-31.json kit file.')}
}
function hit(i,t,v,j=-1){
 if(chunks[style-19]?.[i]&&!custom[i]){
 let row=maps[style-19][i],k=j<0?row.indexOf(Math.max(...row)):j%row.length
 let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=chunks[style-19][i][k];g.gain.value=v;s.connect(g).connect(channels[i][0]);voices.add(s);s.onended=()=>voices.delete(s);s.start(t);return
 }

 let a=custom[i]||[kit[i]],k=Math.min(a.length-1,Math.floor(v*a.length))
 if(a.length>=4&&a.length%2===0){let group=Math.floor(a.length/2);k=Math.min(group-1,Math.floor(v*group))*2+((last[i]||0)%2);last[i]=(last[i]||0)+1}
 let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=a[k];g.gain.value=v*.8;s.connect(g).connect(channels[i][0]);voices.add(s);s.onended=()=>voices.delete(s);s.start(t)
}
function flash(i){let p=ui[i];p.classList.add('hot');clearTimeout(p.t);p.t=setTimeout(()=>p.classList.remove('hot'),80)}
function span(){return part===0||part>3?16:size}
function choose(n){part=n;if(n===0)home=1;if(n>=1&&n<=3)home=n;pending=null;step=0;page=0;draw()}
function queue(n){cursor=-1;showChain();if(playing){pending=pending===n?null:n;draw()}else choose(n)}
function tick(){
 if(!playing)return
 if(next<ctx.currentTime-.12)next=ctx.currentTime+.02
 while(next<ctx.currentTime+.065){
 if(step%16===0&&pending!==null)choose(pending)
 if(step>=span()&&cursor>=0){
 if(cursor+1>=chain.length){let e=epoch;clearInterval(timer);setTimeout(()=>{if(e===epoch)stop(false)},Math.max(0,(next-ctx.currentTime)*1000));return}
 choose(chain[++cursor]);showChain()
 }
 if(step>=span()){
 if(part===9){let token=epoch;clearInterval(timer);setTimeout(()=>{if(token===epoch)stop(false)},Math.max(0,(next-ctx.currentTime)*1000));return}
 if(part===0||part>3)choose(home);else step=0
 }
 let t=next,j=step,token=epoch,section=part,fired=[]
 times.push({t,j,section});if(times.length>6)times.shift()
 score[part].forEach((row,i)=>{let v=row[j];if(!v)return;let f=opts.feel.value/100;hit(i,t+Math.random()*.013*f,v*(1-Math.random()*.16*f),j);fired.push(i)})
 setTimeout(()=>{if(token!==epoch)return;if(follow&&page!==Math.floor(j/16)){page=Math.floor(j/16);draw()}gridCells.forEach((b,k)=>b.classList.toggle('now',page*16+k%16===j));fired.forEach(flash);$('position').textContent=parts[section]+' · '+(1+Math.floor(j/16))+' / '+span()/16;cells.forEach((b,k)=>b.classList.toggle('now',j===page*16+k))},Math.max(0,(t-ctx.currentTime)*1000))
 next+=15/tempo()*(1+(j%2?-1:1)*opts.swing.value/100);step++
 }}
function stop(cut=true){cursor=-1;showChain();gridCells.forEach(b=>b.classList.remove("now"));epoch++;clearInterval(timer);playing=recording=false;pending=null;times=[];if(cut)voices.forEach(s=>s.stop());cells.forEach(b=>b.classList.remove('now'));draw()}
async function start(record=false){$('ref').pause();let token=++epoch;try{await audio();if(token!==epoch)return;playing=true;recording=record;step=0;times=[];next=ctx.currentTime+.045;draw();tick();timer=setInterval(tick,18)}catch(e){note('Kit unavailable. Reload with a connection.');console.error(e)}}
function remember(){dirty=true;undoStack.push([part,pad,score[part][pad].slice()]);if(undoStack.length>60)undoStack.shift()}
async function tap(i,v){pad=i;draw();flash(i);try{await audio();hit(i,ctx.currentTime,v);if(recording){dirty=true;let now=ctx.currentTime,e=times.concat({t:next,j:step%span(),section:part}).reduce((a,b)=>Math.abs(now-a.t)<Math.abs(now-b.t)?a:b);let row=score[e.section][i];undoStack.push([e.section,i,row.slice()]);if(undoStack.length>60)undoStack.shift();row[e.j]=v;page=Math.floor(e.j/16);draw()}}catch{note('Could not play kit. Reload the page.')}}
function draw(){paint();
 $('play').textContent=playing?'■ Stop':'▶ Play';$('rec').textContent=recording?'● Recording':'● Record';$('rec').classList.toggle('on',recording)
 $('position').textContent=parts[part]+' · '+span()+' steps';$('msg').textContent=pending!==null?'Next bar · '+parts[pending]:playing?'Tap section to cue':'Tap a style to play'
 tabs.forEach((b,i)=>{b.classList.toggle('active',part===i);b.classList.toggle('queued',pending===i)})
 quick.forEach((b,i)=>b.classList.toggle('active',style===+b.dataset.style))
 let c=hues[pad>>2];$('track').style.color=c;$('track').textContent=label(pad)+' · 1/16';$('steps').style.setProperty('--c',c)
 $('target').textContent='Selected · '+label(pad);$('preset').selectedIndex=style;$('lengthMenu').value=size;$('lengthMenu').disabled=span()===16
 pages.forEach((b,k)=>{b.hidden=k*16>=span();b.classList.toggle('active',page===k)})
 cells.forEach((b,k)=>{let v=score[part][pad][page*16+k];b.classList.toggle('on',!!v);b.style.opacity=v?.52+.48*v:1;b.setAttribute('aria-pressed',!!v)})
 ui.forEach((b,i)=>{b.style.outline=pad===i?'2px solid '+c:'';b.lastChild.textContent=label(i);mixers[i].title.textContent=label(i)})
}
function label(i){return custom[i]?'User '+(i+1)+' ×'+custom[i].length:style>=19&&sliceNames[i]||names[i]}
function loadStyle(i,go){if(dirty&&!confirm('Replace unsaved pad edits with the preset?')){draw();return}dirty=false;stop();undoStack=[];style=i;size=i>=19?maps[i-19][0].length:64;score=arrange(i);$('bpm').value=styles[i][1];effects();pad=i===1?4:0;choose(1);note('');if(go)start()}
styles.forEach(([name],i)=>{$('preset').add(new Option(name,i));if(i<2)shortcut(i)})
function shortcut(i){let b=btn($('quick'),'▶ '+styles[i][0],()=>loadStyle(i,true));b.dataset.style=i;quick.push(b)}
btn($('quick'),'Blank',()=>loadStyle(18,false))
$('preset').onchange=()=>{let i=$('preset').selectedIndex;loadStyle(i,i!==18)}
$('bpm').onchange=()=>{$('bpm').value=tempo();effects()}
parts.forEach((p,i)=>tabs.push(btn($('sections'),p,()=>queue(i))))
names.forEach((name,i)=>{
 let p=btn(document.querySelector('main'),'',e=>{if(!e.detail)tap(i,1)});p.onpointerdown=e=>{e.preventDefault();tap(i,e.pressure&&e.pressure!==.5?Math.max(.25,e.pressure):1)}
 p.style.setProperty('--c',hues[i>>2]);p.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><svg viewBox="0 0 160 40" preserveAspectRatio="none" stroke="currentColor"></svg><span></span>';ui.push(p)
 cells.push(btn($('steps'),i+1,()=>{remember();let r=score[part][pad],k=page*16+i;r[k]=r[k]?0:1;draw()}))
 let box=document.createElement('article'),title=document.createElement('span');box.append(title);$('mix').append(box)
 let m={title,m:false,s:false};mixers.push(m)
 for(let key of ['level','pan']){let r=document.createElement('input');r.type='range';r.min=key==='pan'?-100:0;r.max=key==='pan'?100:150;r.value=key==='pan'?0:[68,107,91,94,110,88,85,108,51,76,80,77,54,78,72,62][i];r.setAttribute('aria-label',name+' '+key);r.oninput=effects;box.append(r);m[key]=r}
 for(let key of ['m','s'])m[key+'Btn']=btn(box,key.toUpperCase(),()=>{m[key]=!m[key];m[key+'Btn'].classList.toggle('active',m[key]);effects()})
 for(let k of ['eq','room']){let l=document.createElement('label'),r=document.createElement('input');l.textContent=k==='eq'?'High EQ':'Reverb';r.type='range';r.min=k==='eq'?-12:0;r.max=k==='eq'?12:80;r.value=0;r.oninput=effects;m[k]=r;l.append(r);box.append(l)}
})
function waveform(i,d){let peak=.001,bars=[];for(let j=0;j<65;j++){let h=0;for(let k=Math.floor(j*d.length/65);k<(j+1)*d.length/65;k++)h=Math.max(h,Math.abs(d[k]||0));peak=Math.max(peak,h);bars.push(h)}
ui[i].querySelector('svg').innerHTML=bars.map((a,j)=>{let h=1+18*a/peak;return '<path stroke-width="1.6" d="M'+(2.4*j+2)+' '+(20-h)+'v'+2*h+'"/>'}).join('')}
raw.then(arr=>arr.forEach((b,i)=>waveform(i,new Int16Array(b,44)))).catch(()=>note('Samples missing. Reload when online.'))
for(let j=0;j<4;j++){let b=btn($('pages'),'Bar '+(j+1),()=>{page=j;draw()});$('pages').insertBefore(b,$('lengthMenu'));pages.push(b)}
$('lengthMenu').onchange=()=>{size=+$('lengthMenu').value;page=0;draw()}
$('play').onclick=()=>playing?stop():start()
$('rec').onclick=()=>{if(!playing)return start(true);recording=!recording;draw()}
$('clearPad').onclick=()=>{remember();score[part][pad].fill(0,0,span());draw()}
$('undo').onclick=()=>{let u=undoStack.pop();if(!u)return note('No pad edits to undo');score[u[0]][u[1]]=u[2];pad=u[1];if(!playing)choose(u[0]);draw()}
document.onvisibilitychange=()=>{if(document.hidden)stop()}
$('upload').onchange=async e=>{
 let i=pad,files=[...e.target.files];e.target.value='';if(!files.length)return
 try{if(files.length>6||files.some(f=>f.size>3000000))throw Error();await audio();let a=await Promise.all(files.map(f=>f.arrayBuffer())),b=await decode(a);await storage(i,a);custom[i]=b;waveform(i,b[0].getChannelData(0));draw();note('Custom pad saved locally.')}catch{note('Use 1–6 audio files under 4 seconds and 3 MB each. Check browser storage.')}}
$('reset').onclick=async()=>{let i=pad;try{await storage(i,null);delete custom[i];waveform(i,new Int16Array((await raw)[i],44));draw();note('Included sample restored.')}catch{note('Storage unavailable.')}}
const prefix='ritmo3:'
function library(){let bank=$('bank');bank.replaceChildren();try{for(let k of Object.keys(localStorage).filter(k=>k.startsWith(prefix)||k.startsWith('ritmo:')))btn(bank,k.slice(k.indexOf(':')+1),()=>{
 if(dirty&&!confirm('Replace unsaved pad edits?'))return;dirty=false;let a=JSON.parse(localStorage[k]);if(Array.isArray(a)){stop();let [g,bpm,sw,echo,room,volume]=a;loadStyle(18,false);score[1]=g.map(row=>Array.from({length:64},(_,j)=>+row[j%16]));$('bpm').value=bpm;opts.swing.value=sw;opts.echo.value=echo;opts.space.value=room;opts.volume.value=volume;effects();draw();$('dlg').close();return}if(!styles[a.style])return alert('Import the matching kit first.');stop();undoStack=[];chain=a.chain||[];showChain();style=a.style;score=a.score;size=a.size;$('bpm').value=a.bpm;Object.keys(opts).forEach(k=>opts[k].value=a.fx[k]);a.mix.forEach(([v,p,m,s,eq,room],i)=>{let r=mixers[i];r.eq.value=eq;r.room.value=room;r.level.value=v;r.pan.value=p;r.m=m;r.s=s;r.mBtn.classList.toggle('active',m);r.sBtn.classList.toggle('active',s)});effects();home=a.home;choose(a.part);$('dlg').close()})
 $('dlg').showModal()}catch{note('Browser storage unavailable.')}}
$('save').onclick=$('library').onclick=library;$('closeDlg').onclick=()=>$('dlg').close()
$('keep').onclick=()=>{let n=$('newName').value.trim();if(!n)return $('newName').focus()
 try{if(localStorage[prefix+n]&&!confirm('Replace saved beat?'))return;localStorage[prefix+n]=JSON.stringify({chain,style,score,size,bpm:tempo(),part,home,fx:Object.fromEntries(Object.entries(opts).map(([k,v])=>[k,v.value])),mix:mixers.map(m=>[m.level.value,m.pan.value,m.m,m.s,m.eq.value,m.room.value])});$('dlg').close();dirty=false;note('Saved · '+n)}catch{alert('Browser storage full or unavailable.')}}
function showChain(){
 $('line').replaceChildren();chain.forEach((p,j)=>{let b=btn($('line'),(j+1)+' '+parts[p],()=>{stop();chain.splice(j,1);dirty=true;showChain()});b.classList.toggle('active',cursor===j)})
}
parts.forEach((p,i)=>btn($('add'),p,()=>{if(cursor>=0)stop();chain.push(i);dirty=true;showChain()}))
$('run').onclick=()=>{if(!chain.length)return note('Add a section first');stop();cursor=0;choose(chain[0]);showChain();start()}
$('wipe').onclick=()=>{stop();chain=[];showChain();dirty=true}
$('ref').onplay=()=>stop()
function paint(){
 if(chunks[style-19])for(let i of [0,1,2,3,7,12])if(!custom[i]&&chunks[style-19][i]){
 let row=maps[style-19][i];waveform(i,chunks[style-19][i][row.indexOf(Math.max(...row))].getChannelData(0))
 }

 if(style<19)for(let i of [0,1,2,3,7])if(kit[i]&&!custom[i])waveform(i,kit[i].getChannelData(0))

 $('comparison').hidden=style<19;let r=style-19
 if(r>=0&&refStyle!==r){refStyle=r;$('ref').src=refs[r];$('refname').textContent=styles[19+r][0]+' · '+styles[19+r][1]+' BPM · extracted loop'}
 tracks.forEach((b,i)=>{b.textContent=label(i);b.classList.toggle('chosen',i===pad)})
 gridCells.forEach((b,k)=>{let i=k>>4,j=page*16+k%16,v=score[part][i][j];b.classList.toggle('lit',!!v);b.style.setProperty('--a',(25+75*v)+'%');b.setAttribute('aria-label',label(i)+' '+(j+1));b.setAttribute('aria-pressed',!!v)})
}
let grid=$('grid')
for(let k=0;k<=16;k++){let s=document.createElement('small');s.textContent=k||'Track';grid.append(s)}
names.forEach((n,i)=>{
 let t=btn(grid,n,()=>{pad=i;draw();audio().then(()=>{hit(i,ctx.currentTime,1);flash(i)})});tracks.push(t);t.style.setProperty('--c',hues[i>>2])
 for(let k=0;k<16;k++){
 let b=btn(grid,'',()=>{pad=i;remember();let row=score[part][i],j=page*16+k;row[j]=row[j]?0:strength;draw();if(row[j]&&!playing)audio().then(()=>hit(i,ctx.currentTime,row[j],j))})
 b.style.setProperty('--c',hues[i>>2]);gridCells.push(b)
 }
})
function switchView(p){document.querySelector('main').hidden=!p;grid.hidden=p;$('sequence').classList.toggle('active',!p);$('pads').classList.toggle('active',p);$('steps').style.display=p?'grid':'none'}
$('sequence').onclick=()=>switchView(false);$('pads').onclick=()=>switchView(true)
$('strength').onclick=()=>{strength=strength===1?.65:strength===.65?.35:1;$('strength').textContent='Hit · '+Math.round(strength*100)+'%'}
$('follow').onclick=()=>{follow=!follow;$('follow').classList.toggle('active',follow)}
$('bpm').value=150;opts.feel.value=0;opts.space.value=0;mixers.slice(0,4).concat(mixers[7]).forEach(m=>m.level.value=100)
draw()

function buildMixer(){
 let bus=ctx.createGain(),comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4
 master=ctx.createGain();lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=180;hi=ctx.createBiquadFilter();hi.type='highshelf';hi.frequency.value=5500
 bus.connect(lo).connect(hi).connect(comp).connect(master).connect(ctx.destination)
 delay=ctx.createDelay();send=ctx.createGain();bus.connect(delay).connect(send).connect(lo)
 let con=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.65),ctx.sampleRate)
 for(let j=0;j<2;j++){let d=ir.getChannelData(j);for(let k=0;k<d.length;k++)d[k]=(Math.random()*2-1)*(1-k/d.length)**4}
 con.buffer=ir;room=ctx.createGain();bus.connect(con).connect(room).connect(lo)
 channels=names.map(()=>{let g=ctx.createGain(),p=ctx.createStereoPanner();let eq=ctx.createBiquadFilter(),wet=ctx.createGain();eq.type='highshelf';eq.frequency.value=2500;g.connect(eq).connect(p).connect(bus);p.connect(wet).connect(con);return [g,p,eq,wet]});effects()
}
$('bounce').onclick=async()=>{
 $('bounce').disabled=true
 try{
 stop();await audio()
 const rate=44100,unit=15/tempo(),count=span(),frames=Math.round(unit*count*rate),off=new OfflineAudioContext(2,frames*3,rate)
 const old=[ctx,channels,lo,hi,master,room,send,delay,voices,last]
 try{
 ctx=off;voices=new Set();last=[];buildMixer()
 for(let j=0;j<count*3;j++){
 let k=j%count,t=unit*(j+(j%2)*opts.swing.value/100)
 score[part].forEach((row,i)=>{if(row[k])hit(i,t,row[k],k)})
 }
 }finally{[ctx,channels,lo,hi,master,room,send,delay,voices,last]=old}
 let rendered=await off.startRendering(),a=new ArrayBuffer(44+4*frames),v=new DataView(a)
 for(let [pos,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])Array.from(str).forEach((x,j)=>v.setUint8(pos+j,x.charCodeAt(0)))
 for(let [pos,x] of [[4,a.byteLength-8],[16,16],[20,131073],[24,rate],[28,rate*4],[32,1048580],[40,a.byteLength-44]])v.setUint32(pos,x,true)
 for(let k=0;k<2;k++){let d=rendered.getChannelData(k);for(let j=0;j<frames;j++)v.setInt16(44+j*4+k*2,32767*Math.max(-1,Math.min(1,d[frames+j+Math.round(.006*rate)])),true)}
 let b=$('result');if(b.href)URL.revokeObjectURL(b.href);b.href=URL.createObjectURL(new Blob([a],{type:'audio/wav'}));b.download='Ritmo-loop.wav';b.hidden=false;b.click()
 }catch(e){note('Could not export this loop.');console.error(e)}finally{$('bounce').disabled=false}
}

storage('pack31').then(p=>{if(p&&!dirty&&!playing&&!ctx)install(p)}).catch(()=>note('Reimport kit to restore local loops.'))
