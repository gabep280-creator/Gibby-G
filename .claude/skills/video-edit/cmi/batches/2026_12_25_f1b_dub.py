"""Fri 1 v2 voice track: real "Tax pros." + real brand line, cloned lines between. Args: footage dir, dir with cloned takes."""
import sys,json,wave,subprocess,re,numpy as np
from faster_whisper import WhisperModel
F,VO=sys.argv[1:3]; sr=48000
def L(f,*a): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000',*a,'-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
src=L(F+'/f1/raw_src.mov'); pat=L(F+'/f1/raw.mov'); room=src[int(20.5*sr):int(20.85*sr)]
PICK=dict(a='a_A3',b='b_A1',c='c_B2',d='d_A1',f='f_A3')
SAY=dict(a='People call, ask your price, and never book.',b='Next time, give them a reason to book before they hang up.',c='Book your appointment on this call and get a $100 Hotel Savings Card.',d='Same fee. More booked calls.',e='Creative Marketing Incentives.',f='CMI has been trusted by 18,000+ businesses for over 20 years.')
rms=lambda x:np.array([np.sqrt((x[i:i+480]**2).mean()) for i in range(0,len(x)-480,480)])
def trim(x):
    e=rms(x); k=np.where(e>e.max()*.02)[0]; a=max(0,k[0]*480-1440); b=min(len(x),k[-1]*480+4800); y=x[a:b].copy(); n=480; y[:n]*=np.linspace(0,1,n); y[-n*4:]*=np.linspace(1,0,n*4); return y
def lev(x): e=rms(x); return np.sqrt((e[e>e.max()*.15]**2).mean())
def ltas(x):
    n=4096; w=np.hanning(n); P=np.mean([np.abs(np.fft.rfft(x[i:i+n]*w))**2 for i in range(0,len(x)-n,n//2)],0); return P
real=src[int(7.7*sr):int(20.4*sr)]; T=lev(real)
seg={k:trim(L(f'{VO}/{v}.wav')) for k,v in PICK.items()}
seg['e']=trim(src[int(14.40*sr):int(15.96*sr)])
# match the clone's tone to the real mic: smoothed spectrum difference, limited to +-5 dB, 80 Hz to 9 kHz
allc=np.concatenate([seg[k] for k in PICK]); fr=np.fft.rfftfreq(4096,1/sr); d=10*np.log10((ltas(real)+1e-12)/(ltas(allc)+1e-12))
lf=np.log2(np.maximum(fr,20)); sm=np.array([np.average(d,weights=np.exp(-((lf-l)/.35)**2)) for l in lf]); sm-=sm[(fr>200)&(fr<3000)].mean(); g=np.clip(sm,-5,5); g[(fr<80)|(fr>9000)]=0
print('eq dB',{int(f):round(float(np.interp(f,fr,g)),1) for f in(100,200,400,800,1600,3200,6400)})
for k in seg:
    if k!='e': X=np.fft.rfft(seg[k]); seg[k]=np.fft.irfft(X*10**(np.interp(np.fft.rfftfreq(len(seg[k]),1/sr),fr,g)/20),len(seg[k]))
    seg[k]*=T/lev(seg[k])
GAP=dict(a=.22,b=.34,c=.3,d=.34,e=.34,f=.3)
o=pat[:int(1.0*sr)].copy(); o[-2400:]*=np.linspace(1,0,2400); lines={}; pos=len(o)-int(.05*sr); out=[(0,o)]
for k in 'abcdef': pos+=int(GAP[k]*sr); out.append((pos,seg[k])); lines[k]=[pos/sr,(pos+len(seg[k]))/sr-.08]; pos+=len(seg[k])-int(.08*sr)
N=pos+int(2.6*sr); y=np.zeros(N); r2=np.concatenate([room,room[::-1]]); r2=np.tile(r2,N//len(r2)+1)[:N].copy(); r2[:len(o)]*=np.linspace(0,1,len(o))**4
y+=r2
for p,s in out: y[p:p+len(s)]+=s
w=wave.open(F+'/f1b/vo.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes()); w.close()
subprocess.run(f'ffmpeg -v error -y -i {F}/f1/smooth.mov -i {F}/f1b/vo.wav -map 0:v -map 1:a -c:v copy -c:a pcm_s16le {F}/f1b/raw.mov && ffmpeg -v error -y -t 1.3 -i {F}/f1/smooth.mov -an -c copy {F}/f1b/smooth.mov',shell=True,check=True)
m=WhisperModel('small.en',device='cpu',compute_type='int8'); W=[dict(w='Tax',s=.12,e=.33),dict(w='pros.',s=.38,e=.87)]
SPOKEN={'$100':'one hundred dollar','18,000+':'eighteen thousand plus','20':'twenty','CMI':'c m i'}
for k in 'abcdef':
    a,b=lines[k]; x=y[int(a*sr):int(b*sr)][::3].astype(np.float32); q,_=m.transcribe(np.pad(x,4000),word_timestamps=True,initial_prompt=SAY[k]); H=[(re.sub(r'\W','',z.word).lower(),z.start-.25,z.end-.25) for s in q for z in s.words]; H=[h for h in H if h[0]]
    ws=SAY[k].split(); norm=[re.sub(r'\W','',z).lower() for z in ws]; i=0; P=[]
    for z,n in zip(ws,norm):
        j=next((j for j in range(i,min(i+4,len(H))) if H[j][0]==n or H[j][0].startswith(n[:4]) or n.startswith(H[j][0])),None); P.append(None if j is None else H[j]); i=i if j is None else j+1
    miss=[ws[u] for u,p in enumerate(P) if p is None]; print(k,[round(v,2) for v in lines[k]],'missing',miss)
    for u,z in enumerate(ws):
        s=P[u][1] if P[u] else (P[u-1][2] if u and P[u-1] else 0); e=P[u][2] if P[u] else s+.25; W.append(dict(w=z,s=round(a+max(0,s),2),e=round(a+e,2)))
json.dump(W,open(F+'/f1b/words.json','w')); at=lambda w,n=0:[x['s'] for x in W if x['w'].strip('.,').lower()==w][n]
json.dump(dict(lines,cut=.88,cue=dict(call=at('call'),ask=at('ask'),never=at('never'),get=at('get'),num=at('18,000+'))),open(F+'/f1b/lines.json','w')); print([(x['w'],x['s']) for x in W])
