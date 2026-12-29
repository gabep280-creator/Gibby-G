"""Original background music and richer sound effects. Everything is composed here and played with the
FluidR3 GM instruments (MIT licence, apt: fluidsynth fluid-soundfont-gm), so there is nothing to license or get claimed.
v['music'] = list of sections  (style, start, end, bpm, opts)   see TRACKS for the styles.
A section starts its bar 1 exactly at `start`, so put starts on scene cuts and the beat drops on the cut."""
import numpy as np,subprocess,wave,os,tempfile,mido
SR=48000; SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
KICK,SNARE,CLAP,HAT,OPEN,SHAKE,TAMB,SNAP,RIM,CRASH,WOOD,TOM=36,38,39,42,46,70,54,39,37,49,76,45
PC=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def chord(n,o=4):   # 'C','Am','F','G7','Dm7','Bb'
    r=PC[n[0]]; q=n[1:]
    if q[:1]=='b': r-=1; q=q[1:]
    if q[:1]=='#': r+=1; q=q[1:]
    return [12*(o+1)+r+i for i in {'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'dim':(0,3,6)}[q]]
class Song:
    def __init__(s): s.ev=[]
    def n(s,ch,note,t,d,v): s.ev.append((t,ch,int(note),d,int(max(1,min(127,v)))))
    def render(s,progs,dur,gain=.7):
        """progs {channel:(program,volume,pan,reverb)}  -> stereo array"""
        f=tempfile.mkdtemp(); m=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=500000))
        E=[]
        for c,(p,vol,pan,rv) in progs.items():
            if c!=9: E.append((0,0,mido.Message('program_change',channel=c,program=p)))
            for k,x in((7,vol),(10,pan),(91,rv)): E.append((0,0,mido.Message('control_change',channel=c,control=k,value=x)))
        for t,c,n,d,v in s.ev: t=max(0,t); E.append((t,2,mido.Message('note_on',channel=c,note=n,velocity=v))); E.append((t+d,1,mido.Message('note_off',channel=c,note=n,velocity=0)))
        E.sort(key=lambda e:(e[0],e[1])); last=0
        for t,_,x in E: k=round(t*960); x.time=k-last; last=k; tr.append(x)
        m.save(f+'/a.mid'); r=subprocess.run(['fluidsynth','-ni','-q','-g',str(gain),'-r',str(SR),'-T','raw','-O','s16','-F',f+'/a.raw',SF,f+'/a.mid'],capture_output=True)
        y=np.fromfile(f+'/a.raw',np.int16).reshape(-1,2)/32768; N=int(dur*SR); return np.vstack([y,np.zeros((max(0,N-len(y)),2))])[:N]
hum=np.random.default_rng(11)
def grid(s,ch,note,t0,b,steps,vel,d=.1,end=1e9):   # steps: 16-step string, x hit, X accent, . rest
    for i,c in enumerate(steps):
        t=t0+i*b/4
        if c!='.' and t<end-.02: s.n(ch,note,t+hum.normal(0,.003),d,(vel+18 if c=='X' else vel)+hum.normal(0,4))
def section(s,style,a,z,bpm,o):
    b=60/bpm; bar=4*b; k=0; E=z
    P=o.get('prog') or dict(pop=['C','G','Am','F'],funk=['Am7','Dm7','Am7','G7'],sneak=['Am','Am','Dm','E7'],play=['F','C','Dm','Bb'],school=['C','F','G7','C'],hype=['Dm','Bb','F','C'],tense=['Am'])[style.split('-')[0]]
    while a+k*bar<z-.05:
        t=a+k*bar; c=P[k%len(P)]; N=chord(c); r=N[0]-24; last=t+bar>=z-.05
        N_=lambda ch,n,x,d,v:(s.n(ch,n,t+x*b,d*b,v) if t+x*b<z-.03 else None)
        G=lambda n,st,v:grid(s,9,n,t,b,st,v,.1,E)
        if style=='pop':   # bright pop-funk: Rhodes stabs, plucky lead, round bass
            G(KICK,'X..x..x.X..x....',92); G(CLAP,'....X.......X...',74); G(HAT,'x.x.x.x.x.x.x.x.',44); G(SHAKE,'xxxxxxxxxxxxxxxx',26)
            for x in(0,.75,1.5,2.5,3.25): [N_(1,n,x,.22,58) for n in N]
            for x,q in((0,0),(.75,0),(1.5,12),(2,0),(2.75,7),(3.5,12)): N_(2,r+q,x,.4,88)
            for x,q in((0,2),(.5,1),(1,2),(1.75,0),(2.5,1),(3,2),(3.5,1)) if k%2==0 else ((0,0),(1,1),(1.5,2),(2.5,1),(3.25,0)): N_(3,N[q]+12,x,.3,60)
        elif style=='funk':   # skit color half: feel-good funk
            G(KICK,'X..x..x...x..x..',94); G(SNARE,'....X..x....X...',74); G(HAT,'xxXxxxXxxxXxxxXx',40); G(TAMB,'..x...x...x...x.',34)
            for x in(.5,1.5,1.75,2.5,3.5): [N_(1,n,x,.18,60) for n in N]
            for x,q in((0,0),(.75,0),(1.25,10),(1.5,12),(2.5,0),(3,7),(3.5,10)): N_(2,r+q,x,.3,92)
            if k%2: [N_(4,n+12,x,.2,66) for n in N[:3] for x in(3,3.5)]
        elif style=='sneak':   # tiptoe pizzicato, upright bass, finger snaps: the black-and-white scene
            G(SNAP,'....x.......x...',52); G(HAT,'x..xx..xx..xx..x',22)
            for x,q in((0,0),(1,7),(2,12),(3,7)): N_(2,r+q,x,.5,82)
            for x,q in((0,0),(.5,1),(1,2),(1.5,1),(2.5,2),(3,1),(3.5,0)) if k%2==0 else ((.5,2),(1,1),(1.5,0),(3,0),(3.25,1),(3.5,2)): N_(5,N[q]+12,x,.2,70)
        elif style=='play':   # marimba + pizzicato bounce
            G(KICK,'X.....x.X.......',78); G(SNAP,'....X.......X...',60); G(SHAKE,'x.xxx.xxx.xxx.xx',30)
            for x,q in((0,0),(1.5,7),(2,0),(3,7)): N_(2,r+q,x,.4,84)
            for x,q in((0,0),(.5,1),(.75,2),(1.5,1),(2,2),(2.5,1),(3,0),(3.5,1)): N_(6,N[q]+12,x,.2,66)
            for x in(1,3): [N_(5,n,x,.15,52) for n in N]
        elif style=='school':   # ukulele strum, glockenspiel, piano bounce
            G(KICK,'X.......X.......',72); G(RIM,'....x.......x...',52); G(SHAKE,'x.x.x.x.x.x.x.x.',30)
            for x in(0,1,1.5,2.5,3,3.5): [N_(7,n+i%2*0,x+i*.02,.3,56) for i,n in enumerate(N)]
            for x,q in((0,0),(1,7),(2,0),(3,7)): N_(2,r+q,x,.45,80)
            for x,q in((0,2),(1,1),(1.5,0),(2,1)) if k%2==0 else ((0,0),(.5,1),(1,2),(2.5,2),(3,1)): N_(8,N[q]+24,x,.3,48)
        elif style=='hype':   # claps, synth bass, brass answers
            G(KICK,'X...X...X...X...',94); G(CLAP,'....X.......X..x',76); G(HAT,'..X...X...X...X.',48); G(SHAKE,'xxxxxxxxxxxxxxxx',26)
            for i in range(8): N_(10,r+(12 if i%2 else 0),i*.5,.3,84)
            for x in(0,.75,1.5): [N_(1,n,x,.2,56) for n in N]
            if k%2: [N_(4,n+12,x,.22,68) for n in N[:3] for x in(2.5,3,3.25)]
        elif style=='tense':   # low pulse while the wrong answer is on screen
            for i in range(8): N_(2,33,i*.5,.2,60)
            N_(5,57,0,.2,50); N_(5,58,2,.2,50)
        if last and o.get('fill',1) and style!='tense':   # snare run into the cut
            for i in range(6):
                x=z-b*(6-i)/4
                if x>t: s.n(9,SNARE if i%2 else TOM,x,.08,46+i*8)
        k+=1
    if o.get('hit',1): s.n(9,KICK,a,.1,112); s.n(9,CRASH,a,1.5,o.get('crash',62))
    if o.get('end'):   # button: final chord rings out under the end card
        for n in chord(P[0]): s.n(1,n,z,1.8,78); s.n(8,n+24,z,1.5,52)
        s.n(2,chord(P[0])[0]-24,z,1.6,92); s.n(9,KICK,z,.1,110); s.n(9,CRASH,z,1.6,66)
#      program (GM), volume, pan, reverb
BAND={1:(4,88,54,40),2:(33,104,64,8),3:(27,70,86,45),4:(61,80,76,50),5:(45,104,46,55),6:(12,100,80,40),7:(24,92,48,35),8:(9,80,84,60),9:(0,96,64,22),10:(38,84,64,10)}
def music(secs,dur):
    s=Song()
    for style,a,z,bpm,o in secs: section(s,style,a,z,bpm,o)
    B=dict(BAND)
    for x in secs: B.update(x[4].get('band',{}))   # swap instruments so back-to-back days do not sound the same
    if any(x[0]=='sneak' for x in secs): B[2]=(32,112,64,15)
    y=s.render(B,dur)
    for x in secs:   # hard stop where a section ends in silence
        if x[4].get('stop'): i=int(x[2]*SR); j=int(x[4]['stop']*SR); f=int(.04*SR); y[i:i+f]*=np.linspace(1,0,f)[:,None]; y[i+f:j]=0
    return y/np.abs(y).max()*.8
# ---------- sound effects ----------
R=np.random.default_rng(5); T=lambda d:np.arange(int(d*SR))/SR; env=lambda t,a,r:np.minimum(1,t/a)*np.exp(-t/r)
def bp(x,f,w):
    F=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F*np.exp(-(np.log((fr+1)/f)/w)**2),len(x))
nz=lambda d:R.standard_normal(int(d*SR)); norm=lambda x:x/(np.abs(x).max()+1e-9)
def gm(prog,notes,d,vol=110,drum=False):   # one-shot from the sound font: notes = [(note,start,length,velocity)]
    s=Song(); c=9 if drum else 0; [s.n(c,n,a,l,v) for n,a,l,v in notes]; return norm(s.render({c:(prog,vol,64,50)},d).mean(1))
def riser(d=.55): t=T(d); x=sum(bp(nz(d),f,.35)*np.exp(-((t/d-c)/.22)**2) for f,c in((500,.2),(1200,.45),(2600,.7),(5200,.95))); return norm(x*(t/d)**1.6+.15*np.sin(2*np.pi*np.cumsum(180+900*(t/d)**2)/SR)*(t/d)**2)
def boom(d=.9): t=T(d); return norm(np.sin(2*np.pi*np.cumsum(38+110*np.exp(-t*18))/SR)*env(t,.002,.28)+.25*bp(nz(d),900,.8)*env(t,.001,.05))
def rscratch(d=.36): t=T(d); f=900+1500*np.abs(np.sin(2*np.pi*2.6*t+.4)); return norm(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.25*np.abs(np.sin(2*np.pi*5.2*t))+bp(nz(d),2200,.6)*np.abs(np.sin(2*np.pi*5.2*t))*3)*np.minimum(1,(d-t)/.08)
def chaching(): t=T(1.0); y=bp(nz(1.0),3500,.5)*env(t,.001,.03)*4; [y.__iadd__(np.where(t>a,np.sin(2*np.pi*f*(t-a))*np.exp(-np.maximum(t-a,0)/.28),0)*g) for f,a,g in((2093,.09,.6),(2637,.09,.5),(4186,.11,.35),(3136,.17,.5),(5274,.17,.25))]; return norm(y)
def sparkle(): return gm(9,[(84+i,k*.055,.4,70+k*4) for k,i in enumerate((0,4,7,12,16,19,24))],1.3)
def boing(): t=T(.5); return norm(np.sin(2*np.pi*np.cumsum(180+260*t/.5+60*np.sin(2*np.pi*17*t)*np.exp(-t*5))/SR)*env(t,.003,.18))
def camera(): t=T(.22); y=bp(nz(.22),4200,.7)*(env(t,.001,.012)+np.where(t>.075,env(np.maximum(t-.075,0),.001,.018),0)); return norm(y)
def text_in(): t=T(.5); return norm(np.sin(2*np.pi*1046*t)*env(t,.002,.07)+np.where(t>.11,np.sin(2*np.pi*1568*t)*env(np.maximum(t-.11,0),.002,.12),0))
def bell(): t=T(.55); return norm(sum(np.sin(2*np.pi*f*t)*g for f,g in((1850,1),(2790,.6),(4310,.4)))*(.55+.45*np.sign(np.sin(2*np.pi*24*t)))*np.minimum(1,(.55-t)/.2)*np.minimum(1,t/.01))
def sadtrombone(): return gm(57,[(58,0,.12,100),(57,.14,.12,98),(56,.28,.12,96),(55,.42,.34,106)],1.0)
def ticking(d=.45):
    y=np.zeros(int((d+.1)*SR)); a=0.; i=0
    while a<d: t=T(.05); s=np.sin(2*np.pi*(2300 if i%2 else 1800)*t)*env(t,.0005,.006)+.5*bp(nz(.05),5000,.5)*env(t,.0005,.004); k=int(a*SR); y[k:k+len(s)]+=s; a+=.22*(1-a/d)+.055; i+=1
    return norm(y)
def ring(): t=T(1.15); return norm((np.sin(2*np.pi*440*t)+np.sin(2*np.pi*480*t))*(np.sin(2*np.pi*20*t)>-.2)*np.minimum(1,t/.01)*np.where(t<.95,1,np.maximum(0,1-(t-.95)/.2)))
def honk(): t=T(.62); g=((t<.18)|((t>.27)&(t<.58))).astype(float); g=np.convolve(g,np.ones(400)/400,'same'); return norm(sum(np.sign(np.sin(2*np.pi*f*t)) for f in(392,494))*g)*.6
def applause(d=.5): y=gm(126,[(60,0,d,110),(67,.05,d,90)],d+.4); return y
def cork(): t=T(.25); return norm(np.sin(2*np.pi*np.cumsum(300+700*np.exp(-t*60))/SR)*env(t,.001,.03)+.4*bp(nz(.25),2500,.6)*env(t,.001,.02))
def confetti(): y=np.zeros(int(.9*SR)); c=cork(); y[:len(c)]+=c; t=T(.8); y[int(.04*SR):int(.04*SR)+len(t)]+=bp(nz(.8),6000,.5)*env(t,.01,.2)*.9; return norm(y)
def projector(d): y=np.zeros(int(d*SR)); t=T(.03); [y.__setitem__(slice(int(a*SR),int(a*SR)+len(t)),y[int(a*SR):int(a*SR)+len(t)]+bp(nz(.03),1700,.7)*env(t,.001,.006)*(1+.3*(i%2))) for i,a in enumerate(np.arange(0,d-.05,1/18))]; cr=(R.random(len(y))>.99985)*R.standard_normal(len(y)); return norm(norm(y)+.6*norm(bp(cr,3000,.8))+.12*norm(bp(nz(d),1000,1)[:len(y)]))
def stamp(): t=T(.35); return norm(np.sin(2*np.pi*np.cumsum(70+150*np.exp(-t*40))/SR)*env(t,.001,.07)+.6*bp(nz(.35),1500,.7)*env(t,.001,.03))
def flick(): t=T(.09); return norm(bp(nz(.09),3200,.5)*env(t,.004,.018))
def buzzer(): t=T(.42); return norm(sum(np.sign(np.sin(2*np.pi*f*t)) for f in(660,880))*np.minimum(1,t/.004)*np.minimum(1,(.42-t)/.06)+.6*np.sin(2*np.pi*1320*t))   # game show "first to answer"
def slideup(): t=T(.42); f=320*2**(t/.42*1.9); return norm(np.sin(2*np.pi*np.cumsum(f*(1+.012*np.sin(2*np.pi*6*t)))/SR)*np.minimum(1,t/.02)*np.minimum(1,(.42-t)/.06))   # price going up
def launch(): t=T(.6); return norm(bp(nz(.6),700,.8)*np.minimum(1,t/.12)*np.minimum(1,(.6-t)/.25)*1.0+.25*np.sin(2*np.pi*np.cumsum(140+900*(t/.6)**2)/SR)*np.minimum(1,(.6-t)/.2))
SFX=dict(buzzer=(buzzer,.13,0),slideup=(slideup,.2,0),launch=(launch,.36,0),riser=(riser,.34,.55),boom=(boom,.75,0),rscratch=(rscratch,.34,0),chaching=(chaching,.36,0),sparkle=(sparkle,.34,0),boing=(boing,.36,0),camera=(camera,.36,0),text=(text_in,.3,0),bell=(bell,.17,0),sad=(sadtrombone,.42,0),ticking=(ticking,.32,0),ring=(ring,.2,0),honk=(honk,.17,0),applause=(applause,.3,0),confetti=(confetti,.42,0),stamp=(stamp,.6,0),flick=(flick,.34,0))
if __name__=='__main__':   # demo: python3 music.py out.wav style bpm
    import sys; y=music([(sys.argv[2],0,16,float(sys.argv[3]),dict(end=1))],18); w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype(np.int16).tobytes()); w.close()
