"""Fri 1: the recording started mid-"Tax" and the second "book" was swallowed. Rebuild both from the same take.
Run in content/footage/f1. Lead +0.20 s; +0.56 s after the inserted "Book"."""
import numpy as np,subprocess,wave,json,os
sr=48000
if not os.path.exists('raw_src.mov'): os.rename('raw.mov','raw_src.mov'); os.rename('smooth.mov','smooth_src.mov'); os.rename('words.json','words_src.json')
r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','raw_src.mov','-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
c=lambda a,b:r[round(a*sr):round(b*sr)].copy()
def join(P,x=.006):  # short crossfades, all joins sit in near-silence
    n=int(x*sr); o=P[0]
    for p in P[1:]:
        f=np.linspace(0,1,n); m=o[-n:]*(1-f)+p[:n]*f; o=np.concatenate([o[:-n],m,p[n:]])
    return o
o=join([c(5.0,5.137),c(1.40,1.735),c(.26,7.07),c(5.05,5.312),c(6.76,len(r)/sr)])
w=wave.open('fix.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(o,-1,1)*32767).astype(np.int16).tobytes()); w.close()
print('added',len(o)/sr-len(r)/sr)
# picture: 6 reversed frames lead in; the picture after 6 s is under graphics
subprocess.run('ffmpeg -v error -y -i smooth_src.mov -i fix.wav -filter_complex "[0:v]split[a][b];[a]trim=start_frame=1:end_frame=7,reverse,setpts=PTS-STARTPTS[x];[b]setpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=1,fps=30[v]" -map "[v]" -map 1:a -c:v libx264 -crf 12 -preset fast -c:a pcm_s16le smooth.mov && cp smooth.mov raw.mov',shell=True,check=True)
W=[]
for x in json.load(open('words_src.json')):
    d=.2 if x['s']<7.0 and x['w']!='your' or x['s']<6 else .76
    W.append(dict(w=x['w'],s=round(x['s']+d,2),e=round(x['e']+d,2)))
    if x['w']=='book': W[-1]['w']='book.'; W.append(dict(w='Book',s=7.62,e=7.80))
W[0]['s']=.12; json.dump(W,open('words.json','w'))
