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
function arrange(idx){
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
function effects(){if(!ctx)return;master.gain.value=+opts.volume.value/100;delay.delayTime.value=45/tempo();send.gain.value=opts.echo.value/100;room.gain.value=opts.space.value/100;lo.gain.value=+opts.bass.value;hi.gain.value=+opts.top.value;let solo=mixers.some(m=>m.s);channels.forEach(([g,p],i)=>{let m=mixers[i];g.gain.setTargetAtTime(m.m||solo&&!m.s?0:m.level.value/100,ctx.currentTime,.008);p.pan.value=m.pan.value/100})}
async function audio(){
 if(!ctx){
 ctx=new AudioContext({latencyHint:'interactive'})
 let bus=ctx.createGain(),comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4
 master=ctx.createGain();lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=180;hi=ctx.createBiquadFilter();hi.type='highshelf';hi.frequency.value=5500
 bus.connect(lo).connect(hi).connect(comp).connect(master).connect(ctx.destination)
 delay=ctx.createDelay();send=ctx.createGain();bus.connect(delay).connect(send).connect(lo)
 let con=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.65),ctx.sampleRate)
 for(let j=0;j<2;j++){let d=ir.getChannelData(j);for(let k=0;k<d.length;k++)d[k]=(Math.random()*2-1)*(1-k/d.length)**4}
 con.buffer=ir;room=ctx.createGain();bus.connect(con).connect(room).connect(lo)
 channels=names.map(()=>{let g=ctx.createGain(),p=ctx.createStereoPanner();g.connect(p).connect(bus);return [g,p]});effects()
 ready=raw.then(arr=>Promise.all(arr.map(async(b,i)=>{kit[i]=await ctx.decodeAudioData(b.slice(0));let x=await storage(i);if(x){custom[i]=await decode(x);waveform(i,custom[i][0].getChannelData(0))}}))).then(draw)
 }
 await ctx.resume();await ready
}
async function decode(files){return Promise.all(files.map(async f=>{let b=await ctx.decodeAudioData(f.slice(0));if(b.duration>4)throw Error();return b}))}
function hit(i,t,v){
 let a=custom[i]||[kit[i]],k=Math.min(a.length-1,Math.floor(v*a.length))
 if(a.length>=4&&a.length%2===0){let group=Math.floor(a.length/2);k=Math.min(group-1,Math.floor(v*group))*2+((last[i]||0)%2);last[i]=(last[i]||0)+1}
 let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=a[k];g.gain.value=v*.8;s.connect(g).connect(channels[i][0]);voices.add(s);s.onended=()=>voices.delete(s);s.start(t)
}
function flash(i){let p=ui[i];p.classList.add('hot');clearTimeout(p.t);p.t=setTimeout(()=>p.classList.remove('hot'),80)}
function span(){return part===0||part>3?16:size}
function choose(n){part=n;if(n===0)home=1;if(n>=1&&n<=3)home=n;pending=null;step=0;page=0;draw()}
function queue(n){if(playing){pending=pending===n?null:n;draw()}else choose(n)}
function tick(){
 if(!playing)return
 if(next<ctx.currentTime-.12)next=ctx.currentTime+.02
 while(next<ctx.currentTime+.065){
 if(step%16===0&&pending!==null)choose(pending)
 if(step>=span()){
 if(part===9){let token=epoch;clearInterval(timer);setTimeout(()=>{if(token===epoch)stop(false)},Math.max(0,(next-ctx.currentTime)*1000));return}
 if(part===0||part>3)choose(home);else step=0
 }
 let t=next,j=step,token=epoch,section=part,fired=[]
 times.push({t,j,section});if(times.length>6)times.shift()
 score[part].forEach((row,i)=>{let v=row[j];if(!v)return;let f=opts.feel.value/100;hit(i,t+Math.random()*.013*f,v*(1-Math.random()*.16*f));fired.push(i)})
 setTimeout(()=>{if(token!==epoch)return;fired.forEach(flash);$('position').textContent=parts[section]+' · '+(1+Math.floor(j/16))+' / '+span()/16;cells.forEach((b,k)=>b.classList.toggle('now',j===page*16+k))},Math.max(0,(t-ctx.currentTime)*1000))
 next+=15/tempo()*(1+(j%2?-1:1)*opts.swing.value/100);step++
 }}
function stop(cut=true){epoch++;clearInterval(timer);playing=recording=false;pending=null;times=[];if(cut)voices.forEach(s=>s.stop());cells.forEach(b=>b.classList.remove('now'));draw()}
async function start(record=false){let token=++epoch;try{await audio();if(token!==epoch)return;playing=true;recording=record;step=0;times=[];next=ctx.currentTime+.045;draw();tick();timer=setInterval(tick,18)}catch(e){note('Kit unavailable. Reload with a connection.');console.error(e)}}
function remember(){dirty=true;undoStack.push([part,pad,score[part][pad].slice()]);if(undoStack.length>60)undoStack.shift()}
async function tap(i,v){pad=i;draw();flash(i);try{await audio();hit(i,ctx.currentTime,v);if(recording){dirty=true;let now=ctx.currentTime,e=times.concat({t:next,j:step%span(),section:part}).reduce((a,b)=>Math.abs(now-a.t)<Math.abs(now-b.t)?a:b);let row=score[e.section][i];undoStack.push([e.section,i,row.slice()]);if(undoStack.length>60)undoStack.shift();row[e.j]=v;page=Math.floor(e.j/16);draw()}}catch{note('Could not play kit. Reload the page.')}}
function draw(){
 $('play').textContent=playing?'■ Stop':'▶ Play';$('rec').textContent=recording?'● Recording':'● Record';$('rec').classList.toggle('on',recording)
 $('position').textContent=parts[part]+' · '+span()+' steps';$('msg').textContent=pending!==null?'Next bar · '+parts[pending]:playing?'Tap section to cue':'Tap a style to play'
 tabs.forEach((b,i)=>{b.classList.toggle('active',part===i);b.classList.toggle('queued',pending===i)})
 quick.forEach((b,i)=>b.classList.toggle('active',style===i))
 let c=hues[pad>>2];$('track').style.color=c;$('track').textContent=label(pad)+' · 1/16';$('steps').style.setProperty('--c',c)
 $('target').textContent='Selected · '+label(pad);$('preset').selectedIndex=style;$('lengthMenu').value=size;$('lengthMenu').disabled=span()===16
 pages.forEach((b,k)=>{b.hidden=k*16>=span();b.classList.toggle('active',page===k)})
 cells.forEach((b,k)=>{let v=score[part][pad][page*16+k];b.classList.toggle('on',!!v);b.style.opacity=v?.52+.48*v:1;b.setAttribute('aria-pressed',!!v)})
 ui.forEach((b,i)=>{b.style.outline=pad===i?'2px solid '+c:'';b.lastChild.textContent=label(i);mixers[i].title.textContent=label(i)})
}
function label(i){return custom[i]?'User '+(i+1)+' ×'+custom[i].length:names[i]}
function loadStyle(i,go){if(dirty&&!confirm('Replace unsaved pad edits with the preset?')){draw();return}dirty=false;stop();undoStack=[];style=i;score=arrange(i);$('bpm').value=styles[i][1];effects();pad=i===1?4:0;choose(1);note('');if(go)start()}
styles.forEach(([name],i)=>{$('preset').add(new Option(name,i));if(i<2)quick.push(btn($('quick'),'▶ '+name,()=>loadStyle(i,true)))})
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
const prefix='ritmo2:'
function library(){let bank=$('bank');bank.replaceChildren();try{for(let k of Object.keys(localStorage).filter(k=>k.startsWith(prefix)))btn(bank,k.slice(prefix.length),()=>{
 if(dirty&&!confirm('Replace unsaved pad edits?'))return;dirty=false;let a=JSON.parse(localStorage[k]);stop();undoStack=[];style=a.style;score=a.score;size=a.size;$('bpm').value=a.bpm;Object.keys(opts).forEach(k=>opts[k].value=a.fx[k]);a.mix.forEach(([v,p,m,s],i)=>{let r=mixers[i];r.level.value=v;r.pan.value=p;r.m=m;r.s=s;r.mBtn.classList.toggle('active',m);r.sBtn.classList.toggle('active',s)});effects();home=a.home;choose(a.part);$('dlg').close()})
 $('dlg').showModal()}catch{note('Browser storage unavailable.')}}
$('save').onclick=$('library').onclick=library;$('closeDlg').onclick=()=>$('dlg').close()
$('keep').onclick=()=>{let n=$('newName').value.trim();if(!n)return $('newName').focus()
 try{if(localStorage[prefix+n]&&!confirm('Replace saved beat?'))return;localStorage[prefix+n]=JSON.stringify({style,score,size,bpm:tempo(),part,home,fx:Object.fromEntries(Object.entries(opts).map(([k,v])=>[k,v.value])),mix:mixers.map(m=>[m.level.value,m.pan.value,m.m,m.s])});$('dlg').close();dirty=false;note('Saved · '+n)}catch{alert('Browser storage full or unavailable.')}}
draw()
