# TimGM6mb percussion subset, modified 2026-12-30: extracted PCM as individual WAV files.
import struct,wave,pathlib
b=open('/usr/share/sounds/sf2/TimGM6mb.sf2','rb').read();p=b.rfind(b'shdr')+8;o=b.index(b'smpl')+8
for i in range(66,95):
 n,s,e,l,r,h,k=struct.unpack_from('<20s5IB',b,p+i*46)
 print(i,n.split(bytes(1))[0],e-s)
 if i in [74,93,76,68,78,77,75,67,80,66,70,72,90,85,84,73]:
  with wave.open('dist/%d.wav'%i,'wb') as w:
   w.setparams((1,2,h,0,'NONE','NONE'));w.writeframes(b[o+s*2:o+e*2])
