"""Rebuild a first word the trim cut into, using the same sound from a clean copy elsewhere in Gabe's footage.
python3 fix_opener.py DIR DONOR.mov d0 d1 own LEAD_FRAMES r0 r1 [voiced]   -> DIR/fix.wav (LEAD_FRAMES longer at the front)
d0-d1 = donor sound (end it where the voicing starts, so no pitch mismatch); own = where our own word takes over; r0-r1 = real silence in this take.
'voiced' lines the splice up on the pitch period and crossfades longer. Then smooth_cuts.py --stretch 14,14+LEAD_FRAMES and shift the words."""
import sys,wave,subprocess,numpy as np
D,dn=sys.argv[1:3]; d0,d1,own=map(float,sys.argv[3:6]); LF=int(sys.argv[6]); r0,r1=map(float,sys.argv[7:9]); vo=len(sys.argv)>9; sr=48000
L=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
r=L(D+'/raw.mov'); q=L(dn); i=lambda t:round(t*sr); R=lambda x:np.sqrt((x**2).mean())
x=i(.02 if vo else .006); g=R(r[i(own+.01):i(own+.06)])/R(q[i(d1-.05):i(d1)] if vo else q[i(d1+.01):i(d1+.06)]); g=min(g,2)
if vo:  # best phase match within one pitch period
    t=r[i(own):i(own)+x]; b=max(range(-i(.006),i(.006)),key=lambda s:np.dot(q[i(d1)+s-x:i(d1)+s],t)/(R(q[i(d1)+s-x:i(d1)+s])+1e-9)); e=i(d1)+b
else: e=i(d1)
d=q[i(d0):e].copy()*g; f=i(.008); d[:f]*=np.linspace(0,1,f); y=np.linspace(0,1,x)
o=np.concatenate([d[:-x],d[-x:]*(np.cos(y*np.pi/2) if not vo else 1-y)+r[i(own):i(own)+x]*(np.sin(y*np.pi/2) if not vo else y),r[i(own)+x:]])
T=len(r)+LF*1600; n=T-len(o); room=r[i(r0):i(r1)]; room=np.resize(np.concatenate([room,room[::-1]]),n+f); out=np.concatenate([room[:n],o]); k=room[n:n+f]*np.linspace(1,0,f); out[n:n+f]+=k
w=wave.open(D+'/fix.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close(); print(D,'word starts at',round(n/sr,3),'gain',round(g,2))
