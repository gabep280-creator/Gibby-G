import numpy as np,subprocess,wave,json,re
from faster_whisper import WhisperModel
sr=48000; S='/tmp/claude-0/s/797899934698/scratchpad/v4/vo/a_A3.wav'
L=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
r=L('u1b/raw_cut.mov'); v=L(S); i=lambda t:round(t*sr)
rms=lambda x:np.array([np.sqrt((x[k:k+480]**2).mean()) for k in range(0,len(x)-480,480)]); lev=lambda x:(lambda e:np.sqrt((e[e>e.max()*.15]**2).mean()))(rms(x))
e=rms(v); k=np.where(e>e.max()*.02)[0]; v=v[max(0,k[0]*480-1200):min(len(v),k[-1]*480+3840)].copy()
def ltas(x): w=np.hanning(4096); return np.mean([np.abs(np.fft.rfft(x[a:a+4096]*w))**2 for a in range(0,len(x)-4096,2048)],0)
real=r[i(1.5):i(9.7)]; fr=np.fft.rfftfreq(4096,1/sr); d=10*np.log10((ltas(real)+1e-12)/(ltas(v)+1e-12)); lf=np.log2(np.maximum(fr,20))
sm=np.array([np.average(d,weights=np.exp(-((lf-l)/.35)**2)) for l in lf]); sm-=sm[(fr>200)&(fr<3000)].mean(); g=np.clip(sm,-5,5); g[(fr<80)|(fr>9000)]=0
X=np.fft.rfft(v); v=np.fft.irfft(X*10**(np.interp(np.fft.rfftfreq(len(v),1/sr),fr,g)/20),len(v)); v*=lev(real)/lev(v); n=480; v[:n]*=np.linspace(0,1,n); v[-1920:]*=np.linspace(1,0,1920)
A=4.25; gap=.36; B=5.337; a=r[:i(A)].copy(); a[-n:]*=np.linspace(1,0,n); b=r[i(B):].copy(); b[:384]*=np.linspace(0,1,384)
p1=i(A); p2=p1+len(v)+i(gap)-1920; y=np.zeros(p2+len(b)); room=r[i(9.72):i(9.9)]; rr=np.concatenate([room,room[::-1]]); y[p1-n:p2+n]+=np.resize(rr,p2-p1+2*n); y[:len(a)]+=a; y[p1:p1+len(v)]+=v; y[p2:]+=b
w=wave.open('u1b/raw.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes()); w.close(); subprocess.run('ffmpeg -v error -y -i u1b/raw.wav -c copy u1b/raw.mov',shell=True,check=True)
D=p2/sr-B; m=WhisperModel('small.en',device='cpu',compute_type='int8'); q,_=m.transcribe(np.pad(v[::3].astype(np.float32),4800),word_timestamps=True); H=[z for s in q for z in s.words]
W=json.load(open('u1b/words_cut.json')); N=[dict(w=z.word.strip(),s=round(A+max(0,z.start-.3),2),e=round(A+z.end-.3,2)) for z in H]
T=[dict(w,s=round(w['s']+D,2),e=round(w['e']+D,2)) for w in W[14:]]; W=W[:8]+N+[dict(w='Upgrade',s=round(p2/sr,2),e=round(p2/sr+.45,2))]+T
json.dump(W,open('u1b/words.json','w')); print('shift',round(D,3),'len',len(y)/sr); print([(z['w'],z['s']) for z in W])
g,_=m.transcribe(y[i(4):i(10.5)][::3].astype(np.float32),word_timestamps=True); print([(z.word,round(4+z.start,2),round(z.probability,2)) for s in g for z in s.words])
