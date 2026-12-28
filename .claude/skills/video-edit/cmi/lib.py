"""Shared pipeline for CMI edits. A batch file (see batches/) describes each video; this renders it.
usage: python3 batches/NAME.py build|stills|render|remux KEY [t1,t2,...]
Raw footage: content/footage/KEY/raw.mov, words: content/footage/KEY/words.json (scripts/transcribe.py)."""
import json,os,re,subprocess,sys,wave,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import music as M
CMI=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(CMI+'/../../../..'); FT=ROOT+'/content/footage'; BR=ROOT+'/content/brand/cmi'
SR=48000
def run(c):
    r=subprocess.run(c,shell=True,capture_output=True,text=True)
    if r.returncode: sys.exit(c[:400]+'\n'+r.stderr[-1500:])
    return r.stdout
def words(key,fix):
    """fix: {index or word: new text | None to merge into previous | (text,start)}"""
    o=[]
    for i,w in enumerate(json.load(open(f'{FT}/{key}/words.json'))):
        w=dict(w); f=fix.get(i,fix.get(w['w'],w['w']))
        if w['w'].startswith((',','-')) or f is None:
            if f is None: o[-1]['e']=w['e']
            else: o[-1]['w']+=w['w']; o[-1]['e']=w['e']
            continue
        if str(f).lower()=='plus' and o and o[-1]['w'] in('35','18,000'):  # on screen: 35, never 35+; proof line is 18,000+
            f=None if o[-1]['w']=='35' else '+'
            if f is None: o[-1]['e']=w['e']; continue
        if f=='+': o[-1]['w']+='+'; o[-1]['e']=w['e']; continue
        if isinstance(f,tuple): f,w['s']=f
        w['w']=f; o.append(w)
    return o
def caplines(W,maxc=20):
    L=[];cur=[]
    for w in W:
        if cur and len(' '.join(x['w'] for x in cur+[w]))>maxc: L.append(cur);cur=[]
        cur.append(w)
        if len(cur)==3 or w['w'][-1] in '.,?!': L.append(cur);cur=[]
    if cur: L.append(cur)
    return [dict(s=round(l[0]['s']-.03,2),e=round(min(L[i+1][0]['s']-.03,l[-1]['e']+.6) if i+1<len(L) else l[-1]['e']+.3,2),w=[[x['w'].upper().rstrip('.,'),x['s']] for x in l]) for i,l in enumerate(L)]
CERT={'dining':('dining','🍽️ DINING CERTIFICATE'),'hotel':('hotel','🏨 HOTEL SAVINGS CARD')}
def cert(id,kind,style=''):   # dollar certificate, counts up via count(id+"a",...)
    c,l=CERT[kind]; return f'<div id="{id}" class="abs cert {c}" style="{style}"><div class="tp">{l}</div><div class="am" id="{id}a">$0</div></div>'
def strip(id,kind):
    c,l=CERT[kind]; return f'<div id="{id}" class="abs cert strip {c}"><div class="tp">{l.replace(" ","<br>",2).replace("<br>"," ",1)}</div><div class="am" id="{id}a">$0</div></div>'
def hero(id,em,a,b,extra=''): return f'<div id="{id}" class="abs hero"><div class="em">{em}</div><div class="hd">{a}<br><span>{b}</span></div>{extra}</div>'
WM=f'<div id="wm" class="abs wm"><img src="{BR}/cmi-wordmark.png"></div>'
STAT35='<div id="stat" class="abs stat"><div class="k">🎁 ONE MEMBERSHIP</div><div class="n" id="num">0</div><div class="s">incentives</div></div>'
TRUST='Trusted by 18,000+ businesses<br>for over 20 years'; T35='35 incentives, one membership'
def page(v,W):
    cap=caplines(W,v.get('maxc',20)); css=open(CMI+'/style.css').read().replace('CMI_DIR','file://'+CMI)
    h=f'''<!doctype html><html><head><meta charset="utf-8"><style>{css}{v.get('css','')}</style></head><body><canvas id="bgx" width="1080" height="1920"></canvas><canvas id="cfx" width="1080" height="1920"></canvas>
{v['html']}
<canvas id="fx" width="1080" height="1920"></canvas><div id="flash"></div>
<div id="bug" class="abs"><img src="{BR}/cmi-icon.png"></div><div id="cap"></div><div id="scrim" class="abs"></div>
<div id="end" class="abs"><img src="{BR}/cmi-wordmark.png"><div id="endT">{v['end'][0]}</div><div id="endS">{v['end'][1]}</div></div>
<script>const SPEECH={v['speech']},CAP={json.dumps(cap)},HIDE={json.dumps(v.get('hide',[]))},ZONES={json.dumps(v['zones'])};
{open(CMI+'/core.js').read()}
{v.get('pre','')}
window.render=t=>{{common(t);{v['js']};fxend(t)}};render(0);</script></body></html>'''
    open(f"{FT}/{v['key']}/page.html",'w').write(h)
# ---------- sfx ----------
rng=np.random.default_rng(7)
def env(n,a,r): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/r)
def whoosh(d=.4):
    n=int(d*SR); t=np.arange(n)/SR; f=np.fft.rfft(rng.standard_normal(n)); fr=np.fft.rfftfreq(n,1/SR); y=np.fft.irfft(f*np.exp(-(np.log((fr+1)/1400)/.9)**2),n); return y/np.abs(y).max()*np.sin(np.pi*t/d)**2
def pop(a=1200,b=500,d=.1): n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(b+(a-b)*np.exp(-t*40))/SR)*env(n,.002,.03)
def ding(f=1318,d=.6): n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.01*t))*env(n,.002,.15)
def thud(d=.3): n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(120*np.exp(-t*8)+45)/SR)*env(n,.002,.08)
def click(): n=int(.025*SR); return rng.standard_normal(n)*np.exp(-np.arange(n)/SR*260)
def buzz(d=.28): n=int(d*SR); return np.sign(np.sin(2*np.pi*140*np.arange(n)/SR))*env(n,.005,.12)*.6
def scratch(d=.35): n=int(d*SR); x=np.diff(rng.standard_normal(n+1)); return x*(.5+.5*np.sin(np.arange(n)/SR*70))*np.sin(np.pi*np.arange(n)/n)*.3
def sfx(v,dur):
    out=np.zeros(int(SR*(dur+1)))
    S=dict(whoosh=(whoosh,.28),pop=(pop,.3),ding=(lambda:ding(1760),.18),thud=(thud,.6),click=(click,.05),buzz=(buzz,.16),chalk=(scratch,.22))
    ev=list(v['sfx'])+[('whoosh',v['speech']-.05),('ding',v['speech']+.3)]
    for a,b in v.get('typing',[]):
        while a<b: ev.append(('click',a)); a+=.085+.03*np.sin(a*17)
    if v.get('proj'): a,b=v['proj']; q=M.projector(b-a)*.09; q[-4800:]*=np.linspace(1,0,4800); out[int(a*SR):int(a*SR)+len(q)]+=q   # film projector bed
    for n,t in ev:
        if n in M.SFX:   # richer effects; a riser ENDS at its time, the rest start there
            f,g,lead=M.SFX[n]; s=f()*g; i=int((t-lead)*SR); s=s[max(0,-i):]; i=max(0,i); out[i:i+len(s)]+=s[:len(out)-i]; continue
        f,g=S[n]; s=f()*g; t-=.15 if n=='whoosh' else 0; i=int(max(0,t)*SR); out[i:i+len(s)]+=s[:len(out)-i]
    w=wave.open(f"{FT}/{v['key']}/sfx.wav",'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close()
def musicbed(v,dur):
    y=M.music(v['music'],dur); w=wave.open(f"{FT}/{v['key']}/music.wav",'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes()); w.close()
def lufs(f): return float(re.findall(r'I:\s+(-[\d.]+) LUFS',subprocess.run(f'ffmpeg -hide_banner -i {f} -af ebur128 -f null -',shell=True,capture_output=True,text=True).stderr)[-1])
def zoom(v):
    """camera moves: v['zoom']=[(start,end,z0,z1),...] slow push inside each span, snap between spans. Centre = v['zc'] (face)."""
    import cv2; d=f"{FT}/{v['key']}"; c=cv2.VideoCapture(d+'/smooth.mov'); cx,cy=v.get('zc',(540,820)); n=0
    p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 30 -i - -c:v libx264 -crf 12 -preset veryfast -pix_fmt yuv420p {d}/zoom.mov'.split(),stdin=subprocess.PIPE)
    while True:
        ok,x=c.read()
        if not ok: break
        t=n/30; n+=1; z=1
        for a,b,z0,z1 in v['zoom']:
            if a<=t<b: z=z0+(z1-z0)*(t-a)/(b-a)
        if z>1.0005: x=cv2.warpAffine(x,np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]),(1080,1920),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        p.stdin.write(x.tobytes())
    p.stdin.close(); p.wait()
# ---------- base video (picture only) ----------
def base(v,dur):
    d=f"{FT}/{v['key']}"; k=v['base']; F=v.get('F'); src=f'-i {d}/smooth.mov'; zoom(v) if v.get('zoom') else None; src=f'-i {d}/zoom.mov' if v.get('zoom') else src; bg=f'-loop 1 -framerate 30 -i {BR}/vo-bg.png'
    fadeout=f"format=yuva420p,fade=t=out:st={F}:d=0.3:alpha=1[fg];[0:v]scale=1080:1920,setsar=1,format=yuv420p[bg];[bg][fg]overlay=eof_action=pass,format=yuv420p[v]" if F else ''
    if k=='face': fc=f"[1:v]setsar=1,{fadeout}"; ins=f'{bg} {src}'
    elif k=='skit':
        SW=v['SW']; Z=1.12; w,h=int(1080*Z)//2*2,int(1920*Z)//2*2
        P=v.get('punch'); pw,ph=1232,2190  # closer shot between two take joins (seconds) so a pose change reads as a shot change
        pz=f"split[a0][a1];[a1]scale={pw}:{ph},crop=1080:1920:{(pw-1080)//2}:{int((ph-1920)*.45)},setsar=1[a2];[a0][a2]overlay=enable='between(t,{P[0]-.01},{P[1]-.02})'," if P else ''
        fc=(f"[1:v]setsar=1,split[a][b];[a]trim=0:{SW},setpts=PTS-STARTPTS,{pz}hue=s=0,eq=contrast=1.12:brightness=0.01,eq=brightness='0.012*sin(n*2.1)':eval=frame,noise=alls=22:allf=t+u,drawgrid=w=1080:h=4:t=1:c=black@0.18,vignette=PI/5,setsar=1[s];"
            f"[b]trim=start={SW},setpts=PTS-STARTPTS,scale={w}:{h},crop=1080:1920:{(w-1080)//2}:{int((h-1920)*.32)},setsar=1[c];[s][c]concat=n=2:v=1:a=0,{fadeout}"); ins=f'{bg} {src}'
    elif k=='pip':
        from PIL import Image,ImageDraw
        g=Image.new('RGB',(1080,1920)); q=ImageDraw.Draw(g)
        for y in range(1920): z=y/1919; q.line([(0,y),(1080,y)],fill=(int(42-20*z),int(49-22*z),int(66-28*z)))
        g.save(d+'/bg.png'); m=Image.new('L',(720,704),0); ImageDraw.Draw(m).rounded_rectangle([0,0,719,703],44,fill=255); m.save(d+'/mask.png')
        fc="[1:v]tpad=stop_mode=clone:stop_duration=5,crop=900:880:90:500,scale=720:704,setsar=1,format=rgba[p];[2:v]format=gray[m];[p][m]alphamerge[q];[0:v]format=yuv420p[b];[b][q]overlay=180:1160,format=yuv420p[v]"
        ins=f'-loop 1 -framerate 30 -i {d}/bg.png {src} -loop 1 -framerate 30 -i {d}/mask.png'
    elif k=='teacher':  # classroom behind the matte cutout, desk in front; the page covers it from CUT on
        fc="[1:v][2:v]alphamerge[g];[0:v]scale=1080:1920,setsar=1[w];[w][g]overlay=eof_action=pass[x];[x][3:v]overlay,format=yuv420p[v]"
        ins=f"-loop 1 -framerate 30 -i {d}/wall.png -t 2.8 {src} -i {d}/matte.mkv -loop 1 -framerate 30 -i {d}/desk.png"
    run(f'ffmpeg -v error -y {ins} -filter_complex "{fc}" -map "[v]" -t {dur} -r 30 -c:v libx264 -crf 14 -preset veryfast {d}/base.mp4')
def audio(v,dur):
    d=f"{FT}/{v['key']}"; ln='loudnorm=I=-14:TP=-1.5:LRA=11'
    r=subprocess.run(f'ffmpeg -hide_banner -i {d}/raw.mov -vn -af {ln}:print_format=json -f null -',shell=True,capture_output=True,text=True).stderr
    j=json.loads(r[r.rindex('{'):r.rindex('}')+1]); m=f"{ln}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    if v.get('music'):   # music sits well under the voice: -22 LUFS in the gaps, ducked about 8 dB more while he talks, dip where speech lives
        g=v.get('mlev',-22)-lufs(d+'/music.wav'); st='aformat=channel_layouts=stereo'
        run(f'ffmpeg -v error -y -i {d}/raw.mov -i {d}/sfx.wav -i {d}/music.wav -filter_complex "[0:a]{m},aresample=48000,aformat=channel_layouts=mono,apad,asplit=3[v][k][k2];[1:a]volume=0.4[s];[s][k]sidechaincompress=threshold=0.03:ratio=5:attack=5:release=200,{st}[d];'
            f'[2:a]volume={g:.2f}dB,highpass=f=45,equalizer=f=2200:t=o:w=1.8:g=-5[b];[k2]{st}[k3];[b][k3]sidechaincompress=threshold=0.02:ratio=1.75:attack=25:release=320[e];[v]{st}[vs];[vs][d][e]amix=inputs=3:normalize=0,alimiter=limit=0.9:level=disabled[o]" -map "[o]" -t {dur} -ac 2 {d}/mix0.wav')
    else:
        run(f'ffmpeg -v error -y -i {d}/raw.mov -i {d}/sfx.wav -filter_complex "[0:a]{m},aresample=48000,aformat=channel_layouts=mono,apad,asplit[v][k];[1:a]volume=0.4[s];[s][k]sidechaincompress=threshold=0.03:ratio=8:attack=5:release=200[d];[v][d]amix=inputs=2:normalize=0,alimiter=limit=0.9:level=disabled[o]" -map "[o]" -t {dur} -ac 2 {d}/mix0.wav')
    # loudnorm can undershoot when peaks limit it: lift the finished mix to -13.8 through a limiter
    e=subprocess.run(f'ffmpeg -hide_banner -i {d}/mix0.wav -af ebur128 -f null -',shell=True,capture_output=True,text=True).stderr; g=-13.8-float(re.findall(r'I:\s+(-[\d.]+) LUFS',e)[-1])
    run(f'ffmpeg -v error -y -i {d}/mix0.wav -af volume={g:.2f}dB,alimiter=limit=0.9:attack=3:release=60:level=disabled -ar 48000 {d}/mix.wav')
def main(V):
    cmd,key=sys.argv[1:3]; v=V[key]; v['key']=key; d=f'{FT}/{key}'; dur=round(v['speech']+2.0,2); W=words(key,v['fix'])
    if cmd in('build','stills'): page(v,W)
    if cmd=='build':
        print(' '.join(x['w'] for x in W)); base(v,dur); sfx(v,dur); musicbed(v,dur) if v.get('music') else None; audio(v,dur)
    if cmd=='remux':  # new audio on an already rendered file
        sfx(v,dur); musicbed(v,dur) if v.get('music') else None; audio(v,dur); out=f"{ROOT}/content/{v['share']}/{v['out']}.mp4"
        run(f'ffmpeg -v error -y -i {out} -i {d}/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart {d}/o.mp4 && mv {d}/o.mp4 {out}')
    if cmd=='stills':
        T=sys.argv[3]; run(f'rm -rf {d}/st; node {CMI}/render_chunk.js {d}/page.html {d}/st 0 0 {T}'); fr=[int(float(x)*30+.5) for x in T.split(',')]
        for i in fr: run(f'ffmpeg -v error -y -ss {i/30} -i {d}/base.mp4 -i {d}/st/{i:05d}.png -filter_complex "[0][1]overlay,scale=300:-1" -frames:v 1 {d}/st/c{i:05d}.png')
        run(f"ffmpeg -v error -y {' '.join(f'-i {d}/st/c{i:05d}.png' for i in fr)} -filter_complex hstack=inputs={len(fr)} {d}/sheet.png")
    if cmd=='render':
        N=int(dur*30); n=int(sys.argv[3]) if len(sys.argv)>3 else 1; run(f'rm -rf {d}/fr')
        ps=[subprocess.Popen(['node',CMI+'/render_chunk.js',d+'/page.html',d+'/fr',str(N*i//n),str(N*(i+1)//n)]) for i in range(n)]
        if any(p.wait() for p in ps): sys.exit('render failed')
        out=f"{ROOT}/content/{v['share']}/{v['out']}.mp4"; os.makedirs(os.path.dirname(out),exist_ok=True)
        run(f'ffmpeg -v error -y -i {d}/base.mp4 -framerate 30 -i {d}/fr/%05d.png -i {d}/mix.wav -filter_complex "[0:v][1:v]overlay,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -crf 19 -maxrate 8M -bufsize 16M -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart {out}')
        run(f'rm -rf {d}/fr'); print('done',out)
