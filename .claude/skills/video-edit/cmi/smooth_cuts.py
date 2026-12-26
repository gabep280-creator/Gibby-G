"""Hide the head snaps where takes were joined: blend across each join with optical flow.
python3 smooth_cuts.py IN.mov OUT.mov j1,j2,...  [--stretch N,M]   j = first frame of the new take; stretch first N frames to M.
Find joins with a frame strip around every big frame difference; leave joins hidden under graphics alone.
Joins where the hands change pose do not blend: change the framing there instead (lib.py `punch`)."""
import cv2,sys,subprocess,numpy as np
A=[a for a in sys.argv[1:]]; st=None
if '--stretch' in A: i=A.index('--stretch'); st=[int(x) for x in A[i+1].split(',')]; del A[i:i+2]
inp,out=A[:2]; BACK,FWD=5,4; Q=[[int(y) for y in x.split(':')] for x in A[2].split(',')]; J=[q[0] for q in Q]; FW={q[0]:q[1] for q in Q if len(q)>1}; BK={q[0]:q[2] for q in Q if len(q)>2}  # j:f = end the blend f frames in, e.g. before a hand appears; j:f:b also sets the frames before (1:2 for a dropped-frame skip)
D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def flow(a,b):
    g=[cv2.cvtColor(cv2.resize(x,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY) for x in(a,b)]
    f=cv2.resize(D.calc(g[0],g[1],None),(a.shape[1],a.shape[0]))*2; return cv2.GaussianBlur(f,(0,0),5)
def mid(a,b,T):
    h,w=a.shape[:2]; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); f,g=flow(a,b),flow(b,a)
    for t in T:
        p=cv2.remap(a,X-t*f[...,0],Y-t*f[...,1],1,borderMode=cv2.BORDER_REPLICATE); q=cv2.remap(b,X-(1-t)*g[...,0],Y-(1-t)*g[...,1],1,borderMode=cv2.BORDER_REPLICATE)
        k=np.clip((t-.25)/.5,0,1); yield cv2.addWeighted(p,1-k,q,k,0)
c=cv2.VideoCapture(inp); W,H=int(c.get(3)),int(c.get(4))
p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r 30 -i - -i {inp} -map 0:v -map 1:a -c:v libx264 -crf 11 -preset veryfast -pix_fmt yuv420p -c:a copy {out}'.split(),stdin=subprocess.PIPE)
w=lambda x:p.stdin.write(x.tobytes())
buf=[]; n=0
if st:
    F=[c.read()[1] for _ in range(st[0]+1)]
    for i in range(st[1]):
        u=i*st[0]/st[1]; k=int(u); w(F[k] if u-k<.02 else next(mid(F[k],F[k+1],[u-k])))
    buf=[F[st[0]]]; n=st[0]+1
jobs={max(j-BK.get(j,BACK+FWD-FW.get(j,FWD)),0):j for j in J}
def nxt():
    global n
    if buf: return buf.pop(0)
    ok,x=c.read(); n+=1; return x if ok else None
idx=st[0] if st else 0
while (x:=nxt()) is not None:
    w(x)
    if idx in jobs:
        e=jobs[idx]+FW.get(jobs[idx],FWD); m=e-idx-1; S=[nxt() for _ in range(m+1)]; T=[(i+1)/(m+1) for i in range(m)]
        for y in mid(x,S[-1],[t*t*(3-2*t) for t in T]): w(y)
        w(S[-1]); idx=e
    idx+=1
p.stdin.close(); p.wait()
