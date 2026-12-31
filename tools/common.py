"""Shared by extract_samples.py and synth_samples.py: level-match and write a sample."""
import numpy as np,soundfile as sf
SR=44100
def loudness(x):
    """A-weighted level (dB) of the first 60 ms, which is what makes a hit feel loud"""
    n=int(.06*SR); X=abs(np.fft.rfft(x[:n],8192))**2; f=np.arange(len(X))*SR/8192+1e-6
    A=(12194**2*f**4/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2)))**2*1.58
    return 10*np.log10((X*A).sum()/8192/n*2+1e-12)
def write(path,x,target=-19):
    """Kicks and other lows keep full peak (their A-level is already under target)"""
    x=x/abs(x).max()*.95; sf.write(path,x*10**(min(0,target-loudness(x))/20),SR,subtype='PCM_16')
