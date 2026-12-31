#!/usr/bin/env python3
"""Physically-inspired synthesis of the RITMO instruments that are not in the practice loops.

    python3 tools/synth_samples.py samples/

Everything here is generated from maths: no recordings are used. Needs numpy, scipy, soundfile.
"""
import sys,numpy as np
from common import write
from scipy.signal import butter,sosfilt,sosfiltfilt,lfilter
SR=44100
T=lambda s:np.arange(int(s*SR))/SR
def flt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
def peak(x,f,g,q=1.0):
    A=10**(g/40);w=2*np.pi*f/SR;a=np.sin(w)/(2*q);c=np.cos(w)
    return lfilter([1+a*A,-2*c,1-a*A],[1+a/A,-2*c,1-a/A],x)
def noise(s,seed=0): return np.random.default_rng(seed).standard_normal(int(s*SR))
def dec(s,t60,a=.0004): t=T(s); return np.exp(-6.91*t/t60)*np.minimum(1,t/a)
def modes(s,ms,bend=0,bt=.02):
    """sum of decaying partials [(freq, amp, t60)], optional downward pitch bend"""
    t=T(s); ph=t+bend*bt*(1-np.exp(-t/bt)); return sum(a*np.sin(2*np.pi*f*ph+.7*i)*np.exp(-6.91*t/d) for i,(f,a,d) in enumerate(ms))
def sat(x,d=1.6): return np.tanh(x*d)/np.tanh(d)
def fin(x,d=1.2,fade=.15):
    x=x-np.mean(x[-200:]); n=int(len(x)*fade); x=x.copy(); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; x[:22]*=np.linspace(0,1,22); x/=abs(x).max(); return sat(x,d)*.95
def pad(x,n): return np.r_[x,np.zeros(max(0,n-len(x)))][:n]

# ---------- drums ----------
def drum(f0,s,ring,slap=.25,shell=(),bend=.12,seed=1,bright=5200):
    r=[1,1.59,2.14,2.30,2.65,2.92,3.5]; a=[1,.42,.2,.22,.12,.1,.06]
    x=modes(s,[(f0*k,g,ring/(1+.9*i)) for i,(k,g) in enumerate(zip(r,a))],bend,.018)
    n=flt(noise(s,seed),700,bright)*dec(s,.035); x=x+slap*n/abs(n).max()
    return x+modes(s,shell) if shell else x
def claves(f): return fin(modes(.16,[(f,1,.075),(f*2.71,.22,.03),(f*1.5,.1,.04)])+.15*flt(noise(.16,2),3000,9000)*dec(.16,.008),1.3)
def cowbell(f,ring,seed=3):
    s=ring*1.15; x=modes(s,[(f,1,ring),(f*1.504,.8,ring*.8),(f*2.32,.4,ring*.45),(f*2.94,.36,ring*.4),(f*4.13,.25,ring*.25),(f*5.4,.18,ring*.18)])
    return fin(flt(sat(x+.35*flt(noise(s,seed),2500,9000)*dec(s,.02),2.2),320),1.4)
def shaker(s,lo,hi,att,t60,seed): 
    t=T(s); e=np.minimum(1,t/att)**1.5*np.exp(-6.91*np.maximum(0,t-att)/t60); return fin(peak(flt(noise(s,seed),lo,hi),(lo*hi)**.5,5)*e,1.1)
def guiro(s,rate,seed,down=True):
    n=int(s*SR); x=np.zeros(n); g=np.random.default_rng(seed); t=0.0
    while t<s*.92:
        u=t/s; r=rate*((.75+.5*u) if down else (1.25-.45*u)); i=int(t*SR); m=min(n-i,int(.012*SR)); k=T(.012)[:m]
        a=(.35+.65*np.sin(np.pi*min(1,u*1.02)**.7))*g.uniform(.75,1); f=g.uniform(.96,1.05)
        x[i:i+m]+=a*(np.sin(2*np.pi*2250*f*k)*np.exp(-k/.0016)+.6*np.sin(2*np.pi*4100*f*k)*np.exp(-k/.001)+.35*np.sin(2*np.pi*940*f*k)*np.exp(-k/.003)+.25*g.standard_normal(m)*np.exp(-k/.0008)); t+=1/r*g.uniform(.94,1.06)
    return fin(flt(x,500),1.4,.06)
def timbal(f,ring): 
    s=ring*1.05; shell=[(f*4.7,.12,.12),(f*7.3,.08,.09),(3150,.05,.07)]
    return fin(peak(drum(f,s,ring,.35,shell,.1,5,8000),f*2,3),1.5)
def timbal_rim(f): s=.4; return fin(.8*drum(f,s,.3,.5,[(1710,.5,.09),(2890,.4,.07),(4320,.3,.05)],.1,6,9000)+.5*flt(noise(s,7),1800,9000)*dec(s,.03),2)
def cascara(): return fin(modes(.13,[(2140,1,.05),(3370,.8,.045),(5230,.5,.03),(6900,.3,.02),(1180,.3,.03)])+.35*flt(noise(.13,8),2500)*dec(.13,.012),1.4)
def kick(f,s,click,drive,sweep=5,sub=0):
    t=T(s); ph=f*(t+sweep*.009*(1-np.exp(-t/.009))+.6*.04*(1-np.exp(-t/.04))); x=np.sin(2*np.pi*ph)*np.exp(-6.91*t/s*(.75 if sub else 1.05))
    return fin(sat(x,drive)+click*flt(noise(s,9),1500,7000)*dec(s,.009),1.2,.25)
def snare(f,s,nz,lo,seed,t60): x=modes(s,[(f,1,.11),(f*1.62,.55,.08),(f*2.4,.25,.05)],.5,.012); return fin(sat(x*.9+nz*flt(noise(s,seed),lo,11000)*dec(s,t60),1.9),1.3)
def clap():
    s=.3; n=flt(noise(s,11),900,7500); t=T(s); e=sum(np.where(t>=d,np.exp(-(t-d)/.0045),0) for d in (0,.011,.021))+np.where(t>=.031,np.exp(-(t-.031)/.05),0)*.8; return fin(peak(n,1500,6)*e,1.8)
def hat(s,t60,seed):
    t=T(s); x=sum(np.sign(np.sin(2*np.pi*f*t+i)) for i,f in enumerate((3170,4260,5390,6120,7340,8210))); return fin(flt(x/4+.9*noise(s,seed),7200,15500)*dec(s,t60),1.1)
def crash(): s=1.5; t=T(s); r=np.random.default_rng(4); x=sum(np.sin(2*np.pi*f*t+i)*np.exp(-t/(.5*(3000/f)**.6)) for i,f in enumerate(r.uniform(900,13000,90))); return fin(flt(x/8+noise(s,5)*np.exp(-t/.33),700),1.2,.4)
def pandereta(f): s=.42; return fin(drum(f,s,.3,.4,[],.16,12,4200)+.12*flt(noise(s,13),2500,6000)*dec(s,.06),1.5)
def whistle(): 
    s=.42; t=T(s); f=2750+110*np.sign(np.sin(2*np.pi*34*t)); x=np.sin(2*np.pi*np.cumsum(f)/SR)*(.72+.28*np.sin(2*np.pi*34*t)); e=np.minimum(1,t/.012)*np.minimum(1,(s-t)/.04); return fin((x+.1*flt(noise(s,14),2000,6000))*e,1.6,.05)
def airhorn():
    s=.75; t=T(s); e=np.minimum(1,t/.012)*np.minimum(1,(s-t)/.12); g=1+.02*np.exp(-t/.05); x=sum(((np.cumsum(f*g)/SR)%1*2-1) for f in (466,470,587,592,698)); return fin(peak(flt(sat(x/3,2.5),350,6500),1400,6)*e,1.8,.1)
def riser(): s=.5; t=T(s); f=900*np.exp(-t*5)+180; return fin(sat(np.sin(2*np.pi*np.cumsum(f*(1+.5*np.sin(2*np.pi*22*t)))/SR),2.5)*np.minimum(1,(s-t)/.1),1.3)

# ---------- melodic (note = MIDI) ----------
hz=lambda n:440*2**((n-69)/12)
def string(f,s,t60,bright,pick=.18,seed=1,stiff=0):
    """Karplus-Strong string with fractional tuning"""
    n=int(s*SR); w=(1-bright)*.5; per=SR/f-w; N=int(per); fr=per-N; g=10**(-3/(f*t60)); e=np.random.default_rng(seed).uniform(-1,1,N+1); e=flt(np.r_[e,np.zeros(8)],None,min(16000,f*30*bright+1500),1)
    ex=np.zeros(n); ex[:len(e)]=e; p=max(1,int(pick*per)); ex[p:]-=.9*ex[:-p].copy()
    h=np.convolve([1-w,w],[1-fr,fr])*g; a=np.zeros(N+4); a[0]=1; a[N:N+3]-=h; return lfilter([1],a,ex)
def bass(n,s=1.5):
    f=hz(n); x=string(f,s,2.6,.35,.13,n); x=flt(x,30,2600); t=T(s); x=x/abs(x).max()+.55*np.sin(2*np.pi*f*t)*np.exp(-t/.6); return fin(sat(peak(x,900,4),1.7),1.2,.3)
def babybass(n,s=1.1):
    f=hz(n); x=modes(s,[(f,1,1.1),(2*f,.55,.7),(3*f,.28,.4),(4*f,.12,.25),(5*f,.07,.15)],.06,.02)+.3*flt(noise(s,15),80,900)*dec(s,.03); return fin(peak(x,240,4),1.6,.3)
def requinto(n,s=1.2):
    f=hz(n); a=string(f,s,1.5,.8,.09,n); b=string(f*1.0035,s,1.4,.8,.12,n+50); t=T(s); d=(.0016+.0007*np.sin(2*np.pi*1.4*t))*SR; i=np.arange(len(t)); wet=np.interp(i-d,i,b); x=a+.75*wet
    return fin(sat(peak(peak(flt(x,140),2600,6),420,-3),1.4),1.2,.3)
def guitarra(n,s=1.0): return fin(peak(flt(string(hz(n),s,1.0,.72,.15,n),110),2900,4),1.3,.35)
def piano(n,s=1.5):
    f=hz(n); t=T(s); B=.00035; x=np.zeros(len(t))
    for d,g in ((-.0006,.8),(0,1),(.0007,.8)):
        for k in range(1,15):
            fk=k*f*(1+d)*np.sqrt(1+B*k*k)
            if fk>14000: break
            x+=g/k**1.05*(1+.4*np.cos(k*2.2))*np.sin(2*np.pi*fk*t+k)*(.75*np.exp(-t*(1.8+.5*k))+.25*np.exp(-t*(.6+.15*k)))
    return fin(peak(x+.3*flt(noise(s,n),250,3500)*dec(s,.018),2400,5),1.4,.3)
def accordion(n,s=.62):
    f=hz(n); t=T(s); x=np.zeros(len(t))
    for d,g in ((1,1),(1.0062,.85),(.9945,.7),(2.004,.35)):
        ph=2*np.pi*f*d*t
        for k in range(1,18):
            if k*f*d<13000: x+=g*np.sin(k*ph+.3*k*k)/k**.75*(1.25 if k%2 else .8)
    e=np.minimum(1,t/.014)*np.minimum(1,(s-t)/.07); return fin(peak(peak(x,1500,5),3200,3)*e*(1+.04*np.sin(2*np.pi*5.5*t)),1.3,.08)
def steelpan(n,s=1.3):
    f=hz(n); t=T(s); bloom=1-.7*np.exp(-t/.025); m=[(1,1,1.3),(2,.75,.9),(3.01,.32,.5),(4.02,.22,.35),(5.05,.1,.2),(6.1,.07,.14)]
    x=sum(a*np.sin(2*np.pi*f*k*t+i)*np.exp(-6.91*t/d)*(bloom if i in(1,2) else 1) for i,(k,a,d) in enumerate(m))*(1+.05*np.sin(2*np.pi*6*t)); return fin(x+.16*flt(noise(s,17),1500,6000)*dec(s,.012),1.4,.35)
def brass(n,s=.5):
    f=hz(n); t=T(s); g=1-.03*np.exp(-t/.022); x=sum(a*(((np.cumsum(f*d*g)/SR+p)%1)*2-1) for d,a,p in ((1,1,0),(1.004,.8,.3),(.9955,.8,.6),(2.001,.45,.1)))
    env=np.minimum(1,t/.02)*np.minimum(1,(s-t)/.06); lo=flt(x,None,1400);hi=flt(x,None,5200); m=np.clip(1.15*np.exp(-t/.16),.25,1); return fin(peak(flt(sat(lo*(1-m)+hi*m,1.6),150),1250,4)*env,1.4,.06)
def organ(n,s=.45): f=hz(n); t=T(s); return fin(sat(sum(a*np.sin(2*np.pi*f*k*t+k) for k,a in ((.5,.5),(1,1),(1.5,.35),(2,.7),(3,.4),(4,.3),(8,.1)))+.0,1.5)*np.minimum(1,t/.004)*np.minimum(1,(s-t)/.05)*(1+.06*np.sin(2*np.pi*6.6*t)),1.2,.08)
def marimba(n,s=.7): f=hz(n); return fin(modes(s,[(f,1,.65),(f*3.93,.35,.16),(f*9.2,.12,.06)])+.14*flt(noise(s,18),400,2500)*dec(s,.012),1.2,.3)
def pluck(n,s=.7):
    f=hz(n); t=T(s); x=sum((((f*d*t+p)%1)*2-1) for d,p in ((1,0),(1.007,.4),(.993,.7),(2,.2))); m=np.exp(-t/.09); return fin(sat((flt(x,None,900)*(1-m)+flt(x,None,6500)*m)*np.exp(-t/.2),1.3),1.2,.3)

R={ 'claves':(claves,2480),'cua':(claves,1420),'bell_mambo':(cowbell,548,.42),'bell_bongo':(cowbell,418,.6),'bell_cha':(cowbell,980,.26),
 'maraca_1':(shaker,.085,4200,15000,.012,.05,21),'maraca_2':(shaker,.085,4200,15000,.012,.05,22),'maraca_soft':(shaker,.07,5200,15000,.02,.035,23),'shaker':(shaker,.13,5000,16000,.04,.07,24),
 'guiro_long':(guiro,.3,150,31),'guiro_short':(guiro,.085,210,32,False),
 'conga_mute':(lambda:fin(drum(188,.14,.09,.5,[],.1,34,3000),1.5),),
 'timbal_hi':(timbal,322,.42),'timbal_lo':(timbal,226,.55),'timbal_rim':(timbal_rim,335),'cascara':(cascara,),
 'barril':(lambda:fin(drum(96,.6,.5,.3,[],.2,35,2200),1.8),),'barril_slap':(lambda:fin(drum(310,.22,.12,.9,[],.1,36,5000),1.8),),
 'pandereta_hi':(pandereta,298),'pandereta_lo':(pandereta,172),
 'kick_dembow':(kick,52,.3,.35,2.2,6),'kick_808':(kick,43,.85,.12,1.9,5,1),'snare_dembow':(snare,232,.2,.75,1500,41,.13),'snare_soca':(snare,196,.24,1.0,2200,42,.19),'rimshot':(lambda:fin(modes(.09,[(1720,1,.035),(480,.8,.04),(2900,.5,.02)])+.3*flt(noise(.09,43),1500)*dec(.09,.01),2),),
 'clap':(clap,),'hat_closed':(hat,.075,.05,44),'hat_open':(hat,.36,.34,45),'crash':(crash,),'whistle':(whistle,),'airhorn':(airhorn,),'laser':(riser,)}
for nm,fn,notes in (('bass',bass,(28,35,42)),('babybass',babybass,(31,40)),('requinto',requinto,(55,64,73)),('guitarra',guitarra,(45,52,59)),('piano',piano,(48,60,72)),('accordion',accordion,(55,64,73)),('steelpan',steelpan,(60,71)),('brass',brass,(55,64)),('organ',organ,(55,67)),('marimba',marimba,(60,72)),('pluck',pluck,(55,67))):
    for n in notes: R[f'{nm}_{n}']=(fn,n)
def one(k): f,*a=R[k]; return k,f(*a)
if __name__=='__main__':
    for k in R:   # sequential: every sound is quick
        k,x=one(k); write(f'{sys.argv[1]}/{k}.wav',x,-20 if k[-1].isdigit() and int(k.split('_')[-1])>9 else -19)
        if not np.isfinite(x).all(): raise SystemExit('bad '+k)
    print(len(R),'synthesised')
