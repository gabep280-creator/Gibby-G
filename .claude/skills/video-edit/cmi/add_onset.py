"""Give a clipped mid-video word its first sound back ("ow" -> "Now") without changing the length: the donor goes into the silence before it.
python3 add_onset.py IN OUT.wav OWN DONOR d0 d1    OWN = where our clipped word starts in IN; d0-d1 = the donor consonant from Gabe's own footage.
For "Now" use the N of "nights"/"nice" (same vowel after it), ending d1 just inside the vowel. Check with a transcript and a spectrogram."""
import sys,wave,subprocess,numpy as np
A,O,own,Dn,d0,d1=sys.argv[1:7]; own,d0,d1=map(float,(own,d0,d1)); sr=48000; i=lambda t:round(t*sr); R=lambda x:np.sqrt((x**2).mean())
L=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
r=L(A).copy(); q=L(Dn); x=i(.016); o=i(own); g=min(2.5,max(.4,R(r[o+i(.01):o+i(.06)])/R(q[i(d1):i(d1+.05)])))
t=r[o:o+x]; b=max(range(-i(.006),i(.006)),key=lambda s:np.dot(q[i(d1)+s-x:i(d1)+s],t)/(R(q[i(d1)+s-x:i(d1)+s])+1e-9)); e=i(d1)+b
d=q[i(d0):e].copy()*g; f=i(.015); d[:f]*=np.linspace(0,1,f); y=np.linspace(0,1,x); a=o+x-len(d); m=r[a:o+x].copy(); m[-x:]=0; m[-x-i(.004):-x]*=np.linspace(1,0,i(.004)); d[-x:]=d[-x:]*(1-y)+t*y; r[a:o+x]=m+d
w=wave.open(O,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(r,-1,1)*32767).astype(np.int16).tobytes()); w.close(); print('word now starts',round(a/sr,3),'gain',round(g,2))
