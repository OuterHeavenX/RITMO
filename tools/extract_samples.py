#!/usr/bin/env python3
"""Un-mix percussion practice loops into one-shot samples for RITMO.

    python3 tools/extract_samples.py WORKDIR samples/

WORKDIR/audio must hold four decoded 44.1 kHz WAVs of the source recordings:
bach.wav, mer1.wav, mer2.wav, cumb.wav (the recordings are not in this repo).

How it works
 1. the loops are sequenced to an exact grid, so repeats are averaged to cancel MP3 noise
 2. matched filters find every hit of every instrument
 3. convolutive NMF with those known hit times learns one spectrogram per instrument
 4. Wiener masks split the mix into stems; aligned hits are averaged into one-shots
Needs numpy, scipy, soundfile.
"""
import os,sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np,soundfile as sf
from common import write
from scipy.signal import butter,sosfiltfilt
from numpy.fft import rfft,irfft
SR=44100
def bp(y,lo,hi):
    if lo and hi: s=butter(4,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(4,lo,'high',fs=SR,output='sos')
    else: s=butter(4,hi,'low',fs=SR,output='sos')
    return sosfiltfilt(s,y,axis=0)
def avgloop(path,first,bars,bpm,maxn=99,skip=0):
    x,sr=sf.read(path,dtype='float32'); T=bars*240/bpm*SR; pre=441; L=int(T)+20000
    st=[first-pre+int(round(k*T)) for k in range(skip,200)]; st=[s for s in st if s>=0 and s+L<len(x)-4*SR][:maxn]
    a=np.array([x[s:s+L] for s in st]); m=a.mean(0); c=np.array([np.vdot(q,m)/np.linalg.norm(q)/np.linalg.norm(m) for q in a])
    g=c>np.median(c)-.02; return a[g].mean(0),c
def ncc(y,seed,L,pre=130,thr=.6):
    """matched filter: returns onset samples, gain, corr. y already band limited"""
    t=y[seed-pre:seed-pre+L]; t=t*np.hanning(2*L)[L:]**.5; N=2**int(np.ceil(np.log2(len(y)+L)))
    c=irfft(rfft(y,N)*np.conj(rfft(t,N)),N)[:len(y)]; w=(np.hanning(2*L)[L:]**.5)**2
    e=irfft(rfft(y*y,N)*np.conj(rfft(w,N)),N)[:len(y)]; r=c/np.sqrt(np.maximum(e,1e-9)*np.dot(t,t)+1e-12); g=c/np.dot(t,t)
    out=[];q=r.copy(); q[g<.08]=0
    while True:
        i=int(q.argmax())
        if q[i]<thr: break
        out.append((i+pre,float(g[i]),float(q[i]))); q[max(0,i-1300):i+1300]=0
    return sorted(out)
from scipy.signal import stft,istft

NF,H=1024,128
TRACKS={ # name: (seedslot, lo, hi, corrlen, thr, mingain, template sec, prior lo, prior hi)
'bach':dict(bpm=130,first=47195,bars=8,avg=1,steps=128,ins=dict(kick=(20,None,140,.12,.9,.8,.26,0,900),hembra=(12,260,800,.12,.95,.7,.42,120,3500),macho=(95,600,1700,.07,.75,.35,.24,300,9000),tac=(8,1300,3500,.03,.8,.7,.2,350,9000),mart=(6,350,1300,.05,.9,.7,.16,150,5000)),glong=(46,),gband=1800),
'mer1':dict(bpm=150,first=5207+16*8*4410,bars=8,avg=0,steps=128,ins=dict(kick=(4,None,120,.12,.9,.8,.3,0,420),slap=(4,None,120,.12,.9,.8,.17,420,6500),hi=(6,250,1000,.14,.7,.6,.42,120,6000),lo=(14,150,235,.18,.95,.8,.6,100,3500),palo=(11,600,2400,.04,.75,.6,.17,150,9000)),glong=(),gband=2300),
'mer2':dict(bpm=150,first=36463,bars=48,avg=1,steps=256,ins=dict(kick=(8,None,120,.12,.95,.8,.25,0,300),slap=(8,650,2200,.07,.8,.4,.32,200,9000),open=(22,150,330,.2,.9,.65,.85,100,5000),tap=(13,300,1500,.06,.7,.8,.3,200,6000)),glong=(),gband=2600),
'cumb':dict(bpm=112,first=4298,bars=8,avg=0,steps=128,ins=dict(kick=(20,None,130,.12,.95,.8,.3,0,700),bell=(4,700,1500,.1,.9,.8,.42,300,16000),slap=(18,400,1000,.1,.9,.8,.36,200,9000),open=(22,150,350,.2,.95,.8,.6,100,4500)),glong=(),gband=1500)}

def separate(S,n):
    C=TRACKS[n]
    step=15/C['bpm']*SR
    y,_=avgloop(f'{S}/audio/{n}.wav',C['first'],C['bars'],C['bpm'],maxn=99 if C['avg'] else 1,skip=1 if C['avg'] else 0)
    m=y.mean(1)[:int(441+C['steps']*step)+4000]; m=np.r_[np.zeros(2048),m]; O=441+2048
    on={}
    for k,(s,lo,hi,L,thr,mg,tl,pl,ph) in C['ins'].items():
        b=bp(m,lo,hi); s0=O+int(s*step); ee=np.sqrt(np.convolve(b*b,np.ones(60)/60,'same')); w=ee[s0-700:s0+2200]; s1=s0-700+int(np.argmax(w>.35*w.max()))
        o=[q for q in ncc(b,s1,int(L*SR),thr=thr) if q[1]>=mg]; keep=[]
        for q in o:
            if keep and q[0]-keep[-1][0]<.3*step: 
                if q[1]>keep[-1][1]: keep[-1]=q
            else: keep.append(q)
        on[k]=[(p-88,g) for p,g,r in keep]
    # güira onsets
    hf=bp(m,6500,None); e=np.sqrt(np.convolve(hf**2,np.ones(130)/130,'same')); h=22; le=e[::h]; M=np.percentile(le,99.5); d=le[12:]/(le[:-12]+.03*M)
    gs,gl=[],[]
    for i in range(20,len(d)-20):
        if d[i]==d[i-20:i+21].max() and d[i]>2.2 and le[i+6:i+30].max()>.06*M:
            s=(i+6)*h; pk=e[s:s+1500].max(); t=np.where(e[s+300:s+int(3*step)]<.25*pk)[0]; dur=(t[0]+300)/step if len(t) else 3
            (gl if dur>.9 else gs).append((s-140,pk/M))
    short=.62 if n=='cumb' else .55
    if n=='cumb': # alternate long/short by slot
        q=[(p,g,int(round((p-O)/step))) for p,g in gs+gl]; gl=[(p,g) for p,g,s in q if s%4==2]; gs=[(p,g) for p,g,s in q if s%4==3]
    on['gshort']=gs
    if gl: on['glong']=gl
    tl={k:v[6] for k,v in C['ins'].items()}; tl['gshort']=.13 if n!='cumb' else .11; tl['glong']=.27 if n!='cumb' else .125
    pr={k:v[7:9] for k,v in C['ins'].items()}; pr['gshort']=pr['glong']=(C['gband'],22050)
    f,_,Z=stft(m,SR,nperseg=NF,noverlap=NF-H,boundary=None,padded=False); V=np.abs(Z).astype(np.float64)+1e-7; F,Tn=V.shape
    fr={k:[(int(round((p-NF/2)/H)),g) for p,g in v] for k,v in on.items()}
    W={};G={}
    rng=np.random.default_rng(0)
    for k,v in fr.items():
        L=int(tl[k]*SR/H)+6; a=[V[:,t:t+L] for t,_ in v if t>=0 and t+L<=Tn]; w=np.percentile(np.array(a),25,axis=0)+1e-6
        lo,hi=pr[k]; tp=1/(1+(np.maximum(lo,1)/np.maximum(f,1))**12)*1/(1+(np.maximum(f,1)/hi)**12) if lo else 1/(1+(f/hi)**8)
        W[k]=w*tp[:,None]; G[k]=np.array([1.0 for _ in v])
    def recon(k,X):
        w=W[k]; L=w.shape[1]
        for (t,_),g in zip(fr[k],G[k]):
            a=max(t,0); b=min(t+L,Tn); X[:,a:b]+=g*w[:,a-t:b-t]
    for it in range(36):
        X=np.full_like(V,1e-7); [recon(k,X) for k in W]; R=V/X   # KL updates
        for k in W:
            w=W[k];L=w.shape[1]; num=np.zeros_like(w);den=np.zeros(L)+1e-9
            for (t,_),g in zip(fr[k],G[k]):
                a=max(t,0);b=min(t+L,Tn); num[:,a-t:b-t]+=g*R[:,a:b]; den[a-t:b-t]+=g
            nw=w*num/den
            if it>4:
                for j,(t,_) in enumerate(fr[k]):
                    a=max(t,0);b=min(t+L,Tn); q=w[:,a-t:b-t]; G[k][j]*=(q*R[:,a:b]).sum()/q.sum()
                s=np.median(G[k]); G[k]/=s; nw*=s
            W[k]=nw
    X=np.zeros_like(V); P={}
    for k in W: x=np.zeros_like(V); recon(k,x); P[k]=x**2; X+=P[k]
    X+=1e-9; stems={}
    for k in W:
        _,s=istft(Z*P[k]/X,SR,nperseg=NF,noverlap=NF-H,boundary=False); stems[k]=np.r_[s,np.zeros(max(0,len(m)-len(s)))][:len(m)]
    res=m-sum(stems.values()); print(n,'residual dB',round(20*np.log10(res.std()/m.std()),1)); 
    return dict(m=m,stems=stems,O=O,step=step)

def cut(d,stems,slots,ms,avg=True,hp=None,minus=None,search=.35,fade=.35,tail=None):
    """Slice hits at grid slots out of the stems (or out of mix minus other stems)."""
    y=d['m']-sum((d['stems'][k] for k in minus),np.zeros_like(d['m'])) if minus is not None else sum(d['stems'][k] for k in stems)
    if hp: y=bp(y,hp,None)
    narrow=bp(y,*tail[1:]) if tail else None      # ringing drums: after tail[0] ms keep only their own pitch band
    L=int(ms/1000*SR); out=[]
    for s in slots:
        c=int(d['O']+s*d['step']); w=int(search*d['step']); q=y[c-w:c+w]; e=np.sqrt(np.convolve(q*q,np.ones(44)/44,'same')); a=int(np.argmax(e>.8*e.max()))
        while a>0 and e[a]>.06*e.max(): a-=1
        i=c-w+a-60; o=y[i:i+L].copy()
        if tail:
            t=int(tail[0]/1000*SR); x=np.clip((np.arange(L)-t+900)/900,0,1); o=o*(1-x)+narrow[i:i+L]*x
        out.append(o)
    if avg and len(out)>1:
        ref=out[int(np.argmax([o.std() for o in out]))]; N=2**17; R=np.conj(rfft(ref,N)); acc=[]
        for o in out:
            c=irfft(rfft(o,N)*R,N); j=int(np.r_[c[-400:],c[:401]].argmax())-400; o=np.r_[np.zeros(400),o,np.zeros(400)][400+j:400+j+L]
            acc.append((float(np.dot(o,ref)/np.linalg.norm(o)/np.linalg.norm(ref)),o))
        med=np.median([r for r,_ in acc]); out=[np.mean([o for r,o in acc if r>=max(.6,med-.05)],0)]
    F=int(L*fade)
    for o in out: o[-F:]*=np.cos(np.linspace(0,np.pi/2,F))**2; o[:40]*=np.linspace(0,1,40)
    return out

R=lambda a,b,s:list(range(a,b,s))
SHOTS=[ # track, sample name, stems, grid slots, ms, options
('cumb','campana',0,[4],520,dict(minus=[])),
('cumb','cumbia_kick',['kick'],R(16,120,4),240,{}),
('cumb','conga_slap',['slap'],R(18,120,8),260,dict(tail=(105,450,1300))),
('cumb','conga_open',['open'],R(22,120,8),520,dict(tail=(120,120,330))),
('cumb','guacharaca_short',['gshort'],[19,35,51],115,dict(avg=False,fade=.3)),
('cumb','guacharaca_long',['glong'],[22,38,62],135,dict(avg=False,fade=.2)),
('bach','bongo_macho',['macho'],[33.99,61.99,97.99,99.99],215,{}),
('bach','bongo_macho_soft',['macho'],[1.99,3.99],210,{}),
('bach','bongo_ring',0,[86.05],215,dict(minus=[],search=.6)),
('bach','bongo_hembra',['hembra'],[32,44,56,64,76,88,108],225,dict(fade=.3)),
('bach','bongo_slap',['tac'],[8,16,24,40,72,80,104,112],190,{}),
('bach','bongo_martillo',['mart'],[10,18,26,42,66,74,82],140,{}),
('bach','bongo_martillo_soft',['mart'],[6,14,22,38,54,70],130,{}),
('bach','guira_bachata_short',['gshort'],[30,62,34,98],95,dict(avg=False,hp=2500,fade=.3)),
('bach','guira_bachata_long',0,[45.9],228,dict(minus=[],hp=2600,fade=.12,search=.25)),
('bach','bachata_kick',['kick'],[20,36,68,84,100,116],215,{}),
('mer1','merengue_kick',['kick'],R(4,120,4),240,{}),
('mer1','tambora_mano',['slap'],R(0,48,4),120,{}),
('mer1','tambora_open',['hi'],[6,22,38,54,70,86,102],360,dict(tail=(92,200,420))),
('mer1','tambora_low',['lo'],[14,30,46,78,94,110],560,dict(tail=(92,140,300))),
('mer1','tambora_palo',['palo'],[3,11,19,27,35,43,51,59],98,dict(fade=.25)),
('mer1','guira_short',['gshort'],[2,10,18,34],92,dict(avg=False,fade=.25)),
('mer1','guira_long',['glong'],[60,62,120],196,dict(avg=False,fade=.12)),
('mer2','tipico_slap',['slap'],[8,24,40],190,dict(avg=False)),
('mer2','tipico_open',0,[14,22,30],720,dict(avg=False,minus=['gshort','kick'],tail=(105,150,300))),
('mer2','tipico_tap',0,[13,17,29],112,dict(avg=False,minus=['gshort','kick'],fade=.25)),
('mer2','tipico_guira',['gshort'],[7.1,39.15,16,11.07],80,dict(avg=False,fade=.25)),
]

if __name__=='__main__':
    work,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
    with ProcessPoolExecutor(4) as ex: D=dict(zip(TRACKS,ex.map(separate,[work]*4,TRACKS)))
    for n,name,stems,slots,ms,opt in SHOTS:
        out=cut(D[n],stems,slots,ms,**opt)
        for i,o in enumerate(out):
            nm=name+(f'_{i+1}' if len(out)>1 else ''); pk=abs(o).max(); o=o/pk; k='kick' in name
            if k: o=np.tanh(o*3.2)+.16*bp(np.random.default_rng(1).standard_normal(len(o)),1200,5200)*np.exp(-np.arange(len(o))/(.0035*SR))   # beater click + harmonics so small speakers can hear it
            o=np.tanh(o/abs(o).max()*1.15); write(f'{dst}/{nm}.wav',o); print(f'{nm:24s} level in mix {pk:.3f}')
