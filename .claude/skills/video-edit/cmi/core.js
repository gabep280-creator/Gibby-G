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
  e.innerHTML=c.w.map(([w,s],i)=>`<span class="${t>=s&&t<(c.w[i+1]?c.w[i+1][1]:c.e)?"a":""}">${esc(w)}</span>`).join(" ")}
function common(t){$("bug").style.opacity=Math.min(P(t,0,.2),1-P(t,SPEECH-.05,.2));captions(t);
  $("scrim").style.opacity=P(t,SPEECH,.25);const a=P(t,SPEECH,.35);$("end").style.opacity=a;$("end").style.transform=`scale(${.8+.2*ob(a)})`}
