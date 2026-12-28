const $=id=>document.getElementById(id), cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), P=(t,s,d)=>cl((t-s)/d);
const oc=x=>1-Math.pow(1-x,3), ob=x=>{const c=1.7;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
// visible from a to b; the exit runs AFTER b so the next scene overlaps it (no blank frames)
function show(id,t,a,b,mode="up",rot=0){const e=$(id),i=P(t,a-.1,.3),o=P(t,b-.1,.2),v=Math.min(i>0?Math.max(i,.01):0,1-o);e.style.opacity=v;
  const r=rot?` rotate(${rot}deg)`:"";
  e.style.transform=mode==="up"?`translateY(${(1-oc(i))*110-o*50}px) scale(${.92+.08*ob(i)-.05*o})${r}`:mode==="pop"?`scale(${.5+.5*ob(i)-.1*o})${r}`:mode==="left"?`translateX(${(1-oc(i))*-420-o*120}px)${r}`:mode==="right"?`translateX(${(1-oc(i))*420+o*120}px)${r}`:"none";return v}
const count=(id,t,at,to,pre="$",suf="")=>{$(id).textContent=pre+Math.round(to*oc(P(t,at,.6))).toLocaleString("en-US")+suf};
const chalk=(id,t,at,d=.5)=>{const e=$(id),p=P(t,at,d);e.style.opacity=p>0?1:0;e.style.clipPath=`inset(-20% ${100-p*104}% -20% -4%)`};
function typed(L,t){let s="";for(const [w,a,b] of L){if(t<a)break;const f=Math.min(1,(t-a)/Math.max(.05,b-a));s+=(s?" ":"")+w.slice(0,Math.max(1,Math.round(w.length*f)))}return s}
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
function captions(t){const c=CAP.find(x=>t>=x.s&&t<x.e),e=$("cap");if(!c||t>=SPEECH||HIDE.some(h=>t>=h[0]&&t<h[1])){e.innerHTML="";return}
  const z=ZONES.filter(z=>t>=z[0]).pop();e.style.top=z[1]+"px";e.style.left=(z[2]??40)+"px";e.style.width=(z[3]??1000)+"px";
  const len=c.w.map(x=>x[0]).join(" ").length;const W=z[3]??1000;e.style.fontSize=Math.min(76,Math.floor(W*.94/(len*.68)))+"px";
  e.innerHTML=c.w.map(([w,s],i)=>{const on=t>=s&&t<(c.w[i+1]?c.w[i+1][1]:c.e),z=on?1+.07*Math.min(1,5/w.length)*Math.sin(Math.PI*P(t,s,.18)):1;return `<span class="${on?"a":""}" style="display:inline-block;margin:0 .06em;transform:scale(${z.toFixed(3)})">${esc(w)}</span>`}).join(" ")}
// ---- fun layer: canvas particles, impacts, loops. All deterministic in t, so frames can render in any order ----
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};let SHK=[0,0],FXC,BGC,CFX;
function confetti(t,at,x=540,y=700,n=90,pw=1){const u=t-at;if(u<0||u>2)return;const C=["#3BAEFF","#FFAE3B","#1FB35B","#ff5d73","#ffffff","#a78bfa"];for(let i=0;i<n;i++){const a=-Math.PI/2+(rnd(i+at*7)-.5)*2.6,v=(700+rnd(i+50)*1100)*pw,k=1-Math.exp(-u*2.2),px=x+Math.cos(a)*v*k/2.2,py=y+Math.sin(a)*v*k/2.2+620*u*u,w=14+rnd(i+9)*16;
  CFX.save();CFX.globalAlpha=Math.max(0,Math.min(1,(2-u)/.6));CFX.translate(px,py);CFX.rotate(rnd(i)*6+u*(rnd(i+3)-.5)*16);CFX.scale(1,Math.cos(u*9+i));CFX.fillStyle=C[i%6];CFX.fillRect(-w/2,-w/3,w,w*.66);CFX.restore()}}
function emo(c,e,x,y,s,r=0,a=1){c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(r);c.font=`${s}px "Noto Color Emoji"`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,0,0);c.restore()}
function drift(t,a,b,L,n=12){const v=Math.min(P(t,a,.4),1-P(t,b-.1,.2));if(v<=0)return;for(let i=0;i<n;i++){const y=1980-((rnd(i+a)*2100+t*(60+rnd(i+4)*70))%2100);emo(BGC,L[i%L.length],60+rnd(i+20)*960+Math.sin(t*1.2+i)*26,y,64+rnd(i+7)*52,Math.sin(t+i)*.3,.2*v)}}
function shake(t,at,amp=16){const u=t-at;if(u>=0&&u<.4){const k=amp*Math.exp(-u*9);SHK[0]+=Math.sin(u*95)*k;SHK[1]+=Math.cos(u*78)*k}}
function flash(t,at,o=.6){const u=t-at;if(u>=0&&u<.22)$("flash").style.opacity=Math.max(+$("flash").style.opacity,o*(1-u/.22))}
const wig=(id,t,r=5,b=10)=>{const e=document.querySelector("#"+id+" .em");if(e)e.style.transform=`translateY(${-Math.abs(Math.sin(t*4.4))*b}px) rotate(${Math.sin(t*4.4)*r}deg)`};
const fxend=t=>{document.body.style.transform=SHK[0]||SHK[1]?`translate(${SHK[0].toFixed(1)}px,${SHK[1].toFixed(1)}px)`:"none"};
function common(t){SHK=[0,0];$("flash").style.opacity=0;FXC=$("fx").getContext("2d");BGC=$("bgx").getContext("2d");CFX=$("cfx").getContext("2d");CFX.clearRect(0,0,1080,1920);FXC.clearRect(0,0,1080,1920);BGC.clearRect(0,0,1080,1920);$("bug").style.opacity=Math.min(P(t,0,.2),1-P(t,SPEECH-.05,.2));captions(t);
  $("scrim").style.opacity=P(t,SPEECH,.25);const a=P(t,SPEECH,.35);$("end").style.opacity=a;$("end").style.transform=`scale(${.8+.2*ob(a)})`}
