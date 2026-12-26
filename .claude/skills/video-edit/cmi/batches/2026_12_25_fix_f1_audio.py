"""Fri 1: the recording started mid-"Tax", and a CapCut cut between takes dropped the first "book".
Rebuild both from the same take. Run in content/footage/f1. Lead +0.20 s; +0.56 s after the inserted "book"."""
import numpy as np,subprocess,wave,json,os
sr=48000
r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','raw_src.mov','-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
c=lambda a,b:r[round(a*sr):round(b*sr)].copy()
def join(P,x=.012):
    n=int(x*sr); o=P[0]
    for p in P[1:]:
        f=np.linspace(0,1,n); m=o[-n:]*np.sqrt(1-f)+p[:n]*np.sqrt(f); o=np.concatenate([o[:-n],m,p[n:]])
    return o
room=c(20.49,20.86)  # real silence: no breath, no word tail
b=c(6.77,7.075); k=1.05; b=np.interp(np.arange(0,len(b)-1,1/k),np.arange(len(b)),b)*.85  # sentence-final "book": lower, longer, softer
f=int(.03*sr); b[-f:]*=np.linspace(1,0,f)**.7
start=c(6.76,len(r)/sr); lead=c(20.52,20.66)
tax=c(1.395,1.735); rest=c(.255,6.765)
total=len(r)+round(.76*sr); x=int(.012*sr)
L=round(.2*sr)+round(.255*sr)-len(tax)+x; lead=room[:L+x] if L+x<=len(room) else room
o=join([lead[:L],tax,rest,b]); gap=total-len(start)-len(o)+2*x
o=join([o,np.resize(np.concatenate([room,room[::-1]]),gap),start])
i=round((11.46+.76)*sr); 
w=wave.open('fix.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(o,-1,1)*32767).astype(np.int16).tobytes()); w.close()
print('added',(len(o)-len(r))/sr,'lead',L/sr,'gap',gap/sr)
# sc.mov = smooth_cuts.py smooth_src.mov sc.mov 38 --stretch 12,18 (gives the 6 lead frames without a freeze or rewind)
subprocess.run('ffmpeg -v error -y -i sc.mov -i fix.wav -map 0:v -map 1:a -c:v copy -c:a pcm_s16le smooth.mov && cp smooth.mov raw.mov',shell=True,check=True)
W=[]
for q in json.load(open('words_src.json')):
    d=.2 if q['s']<7.0 and q['w']!='your' or q['s']<6 else .76
    W.append(dict(w=q['w'],s=round(q['s']+d,2),e=round(q['e']+d,2)))
    if q['w']=='book': W[-1]['w']='book.'; W.append(dict(w='Book',s=7.62,e=7.80))
W[0]['s']=.12; json.dump(W,open('words.json','w'))
