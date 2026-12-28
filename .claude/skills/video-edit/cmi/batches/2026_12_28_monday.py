"""Monday 2026-12-28: first batch with original music, richer sound effects and the fun layer (confetti, shakes, camera moves)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib; FR=importlib.import_module('2026_12_25_friday').V; lv=importlib.import_module('2026_12_27_sunday').lv
V={}; SH=dict(share='share21'); D='2026-12-28_'
ROW='.row{background:#fff;border-radius:34px;padding:26px 34px;margin-bottom:26px;display:flex;align-items:center;gap:30px;box-shadow:0 18px 44px rgba(0,0,0,.4);color:#101521}.row .ic{font-size:96px;line-height:1}.row b{display:block;font-size:58px;font-weight:900;letter-spacing:-1px;line-height:1.1}.row small{font-size:31px;font-weight:900;letter-spacing:1px;color:#d92d20}'
SAY='#say{left:90px;top:290px;width:900px;background:#fff;color:#101521;border-radius:40px;padding:40px 46px;box-sizing:border-box;box-shadow:0 22px 60px rgba(0,0,0,.45)}#say small{display:block;font-size:32px;font-weight:900;letter-spacing:4px;color:#1FB35B;margin-bottom:16px}#say div{font-size:72px;font-weight:900;line-height:1.14;letter-spacing:-1px}#say span{color:#5b3fe0}'
# ---- 1. STANDARD ----
V['m1']=dict(SH,out=D+'InsuranceAgents_KidsMovingOut',base='face',F=1.1,speech=17.3,fix={},zones=[[0,1478],[1.35,1050]],end=('One family.<br>Two generations of clients.',T35),zoom=[(0,2,1,1.14)],
 music=[('pop',1.1,17.3,118.5,dict(end=1))],
 css=ROW+SAY+'''#own{left:110px;top:450px;width:860px}#ttl{left:60px;width:960px;top:300px;text-align:center;font-size:76px;font-weight:900;line-height:1.08;color:#fff;letter-spacing:-1px}#ttl span{color:#FFAE3B}#gt1{left:60px;width:960px;top:300px;text-align:center;font-size:76px;font-weight:900;color:#fff;letter-spacing:-1px;line-height:1.08}#gt1 span{color:#FFAE3B}
#tree{left:0;top:300px;width:1080px;height:420px}.nd{position:absolute;width:330px;height:330px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:190px;box-shadow:0 18px 50px rgba(0,0,0,.45)}#tl{position:absolute;left:400px;top:155px;height:18px;border-radius:9px;background:#FFAE3B}#tt{left:60px;width:960px;top:690px;text-align:center;font-size:66px;white-space:nowrap;font-weight:900;line-height:1.15;color:#fff;letter-spacing:-1px}#tt span{color:#FFAE3B}''',
 html=f'''<div id="gt1" class="abs">Your client's kids<br><span id="g2x">are growing up</span></div>
<div id="ttl" class="abs">They need</div><div id="own" class="abs"><div class="row" id="r1"><div class="ic">🏠</div><div><small>NEEDS A QUOTE</small><b>Their first place</b></div></div><div class="row" id="r2"><div class="ic">🚗</div><div><small>NEEDS A QUOTE</small><b>Their own car</b></div></div></div>
<div id="say" class="abs"><small>💬 SAY THIS</small><div>"Get your <span>first policy</span> with us"</div></div>{cert('c1','hotel','left:240px;top:680px;width:600px')}
<div id="tree" class="abs"><div id="tl"></div><div class="nd" id="n1" style="left:90px;top:0;font-size:120px;white-space:nowrap">👨👩</div><div class="nd" id="n2" style="left:660px;top:0">🧑</div></div><div id="tt" class="abs">One family.<br><span id="tt2">Two generations of clients.</span></div>{WM}''',
 js='''flash(t,1.1);shake(t,1.1);drift(t,1.2,4.8,["🎒","🎈","🧸","⚽"]);show("gt1",t,1.2,4.75);$("g2x").textContent=t<3.72?"are growing up":"and moving out";
 [["👶",1.95,210,150],["🧒",2.45,480,215],["🧑",2.9,790,290]].forEach(([e,a,x,s])=>{const k=P(t,a,.3),o=1-P(t,3.62,.2);if(k>0&&o>0)emo(FXC,e,x,940-s/2-Math.abs(Math.sin((t-a)*5))*16,s*(.4+.6*ob(k)),0,o)});
 if(t>3.6&&t<5){const x=1300-(t-3.6)*1250;emo(FXC,"🚚",x,790+Math.sin(t*40)*4,300);emo(FXC,"📦",x+250,860-Math.abs(Math.sin(t*9))*70,110,t*3);emo(FXC,"🛋️",x+400,850-Math.abs(Math.sin(t*8+1))*60,130,-t*2)}
 show("ttl",t,4.85,6.9);$("ttl").innerHTML="They need <span>insurance<br>quotes</span> of their own";$("own").style.top="520px";show("own",t,4.85,6.9);show("r1",t,5.05,40,"left");show("r2",t,5.45,40,"right");
 drift(t,6.9,11.98,["🏨","🧳","⭐"]);show("say",t,6.9,11.98);show("c1",t,8.2,11.98,"pop",-3);count("c1a",t,8.3,100);confetti(t,10.62,540,800);shake(t,8.25,8);
 show("tree",t,11.98,15.72);show("tt",t,11.98,15.72);$("tl").style.width=290*oc(P(t,12.88,.35))+"px";const k=P(t,13.15,.35);$("n2").style.transform=`scale(${k?ob(k):0})`;$("tt2").style.opacity=P(t,13.3,.2);confetti(t,13.3,825,480,50,.7);
 show("wm",t,15.72,17.4,"pop");shake(t,15.75,10);flash(t,15.72,.35)''',
 sfx=[('riser',1.1),('boom',1.1),('pop',3.57),('honk',4.42),('whoosh',4.9),('whoosh',6.92),('pop',8.2),('chaching',10.61),('confetti',11.67),('whoosh',12.0),('sparkle',12.88),('boom',15.72)])
# ---- 2. SKIT ---- old-movie phone call, then the beat drops on the color switch
YR=lambda i,x:f'<div id="y{i}" class="abs yr" style="left:{x}px"><i>YEAR {i}</i><b id="yb{i}">✕</b><small id="ys{i}">NOT FILED</small></div>'
V['m2']=dict(SH,out=D+'TaxPros_NervousTaxClient_Skit',base='skit',SW=13.5,F=19.15,speech=23.0,fix={39:'Tax',40:('pros.',13.85),41:('Some',14.35)},zones=[[0,1478],[19.4,1050]],hide=[[0,13.55]],end=('Make it easy<br>to start.',TRUST),
 zoom=[(0,3.75,1,1.05),(3.75,6.4,1.07,1.1),(6.4,13.5,1,1.09),(17.2,19.6,1.12,1.16)],proj=(0,13.5),music=[('sneak',0,13.5,106.667,dict(hit=0)),('funk',13.5,23.0,101.05,dict(end=1,crash=80))],
 css=FR['f2']['css']+'''#sub{text-wrap:balance}.yr{top:275px;width:150px;height:176px;background:#fff;border-radius:22px;overflow:hidden;text-align:center;box-shadow:0 14px 36px rgba(0,0,0,.45)}.yr i{display:block;font-style:normal;background:#2b2b2b;color:#fff;font-size:27px;font-weight:900;padding:8px 0}.yr b{display:block;font-size:84px;line-height:1;font-weight:900;color:#111;margin-top:6px}.yr small{font-size:21px;font-weight:900;color:#444}
#ph{left:44px;top:275px;background:#fff;color:#1d2330;border-radius:34px;padding:22px 30px;font-size:42px;font-weight:800;line-height:1.2;width:600px;box-sizing:border-box;box-shadow:0 14px 36px rgba(0,0,0,.4)}#ph small{display:block;font-size:26px;letter-spacing:3px;color:#8a93a3;margin-bottom:6px}''',
 html=f'''<div id="ph" class="abs"><small>📞 TAX CLIENT ON THE LINE</small>"I've been putting off this call."</div>{YR(1,720)}{YR(2,890)}{strip('c1','dining')}<div id="sub"></div>
<div id="lt" class="abs hook" style="text-align:left;width:800px;left:140px;top:1288px;padding:16px 28px"><div class="k">🧾 TAX PROS</div><div class="h" style="font-size:44px;white-space:nowrap"><i>😬 Nervous tax clients</i></div></div>
{WM}{hero('h4','⚙️','Set it and','forget it')}<div id="lbT"></div><div id="lbB"></div>''',
 pre='''const SUBS=[[0,1.72,"You haven't filed in two years"],[1.75,3.75,"and you've been putting off this call?"],[3.88,6.4,"Hey, it happens. I'm glad you called."],[6.55,8.42,"Book your first appointment this week"],[8.45,11.45,"and you'll get a $100 dining certificate."],[11.6,13.45,"And we'll get you caught up."]];''',
 js='''const s=SUBS.find(x=>t>=x[0]&&t<x[1]);$("sub").textContent=s?s[2]:"";const o=P(t,13.5,.3);$("lbT").style.transform=`translateY(${-o*100}%)`;$("lbB").style.transform=`translateY(${o*100}%)`;
 show("ph",t,3.5,6.4,"left");const f=t>11;for(const i of[1,2]){const a=f?11.28:i==1?.05:2.22;show("y"+i,t,a,f?13.45:6.4,"pop",i==1?-5:5);const g=f&&t>=(i==1?12.09:13.1);$("yb"+i).textContent=g?"✓":"✕";$("ys"+i).textContent=g?"CAUGHT UP":"NOT FILED";shake(t,f?(i==1?12.09:13.1):a,7)}
 show("c1",t,8.95,11.5,"pop",-2);count("c1a",t,9.06,100);flash(t,13.5,.85);shake(t,13.5,22);confetti(t,13.5,120,1500,45,1.1);confetti(t,13.5,960,1500,45,1.1);
 show("lt",t,13.75,19.2);drift(t,19.3,23,["🧾","💡","📞"]);show("wm",t,19.3,20.98,"pop");shake(t,19.35,10);show("h4",t,20.98,23.1);const e=document.querySelector("#h4 .em");e.style.transform=`rotate(${t*90}deg)`''',
 sfx=[('stamp',.03),('stamp',2.22),('pop',3.5),('chaching',9.99),('pop',11.28),('ding',12.09),('ding',13.1),('riser',13.5),('boom',13.5),('camera',17.18),('boom',19.3),('whoosh',21.0),('sparkle',21.58)])
# ---- 3. SAY THIS, NOT THAT (text messages) ----
V['m3']=dict(SH,out=D+'MarketingAgencies_LeadsNeverAnswer_SayThisNotThat',base='pip',speech=24.5,fix={0:'Marketing'},zones=[[0,1042]],hide=[[6.92,8.75],[10.36,15.55]],typing=[(7.0,8.2),(10.45,15.2)],end=('Same leads.<br>More conversations.',TRUST),
 zoom=[(0,5.7,1,1.05),(5.7,8.95,1.12,1.18),(8.95,15.8,1,1.06),(15.8,20.4,1.1,1.14),(20.4,26,1,1.04)],
 music=[('play',0,6.76,106.5,dict(hit=0,fill=0,stop=7.06)),('tense',7.06,8.8,90,dict(hit=0)),('play',8.85,24.5,107.35,dict(end=1))],
 css=FR['f3']['css']+'''#mail{background:#f7f8fb}.bb{max-width:690px;box-sizing:border-box;border-radius:40px;padding:26px 34px;font-size:46px;font-weight:700;line-height:1.24}#in{left:34px;top:130px;width:auto;background:#e4e7ee;border:0;border-radius:40px 40px 40px 10px;padding:26px 34px;font-size:46px;font-weight:700;color:#1d2330}
#dots{left:34px;top:130px;background:#e4e7ee;border-radius:40px;padding:32px 36px;display:flex;gap:16px}#dots i{width:24px;height:24px;border-radius:50%;background:#7c8596}
#bad,#good{right:34px;top:330px;background:#1f7cf6;color:#fff;border-radius:40px 40px 10px 40px}#bad span,#good span{color:#fff}#good b{background:#ffb02e;color:#3a2200;border-radius:10px;padding:0 8px;font-weight:900}#x{left:40px;top:330px}
#pay{top:300px;left:140px;width:800px;font-size:66px;white-space:nowrap}.hero{top:250px}.hero .em{font-size:200px}#rec{left:155px;top:690px;width:770px;background:#fff;border-radius:30px;padding:20px 32px;box-sizing:border-box;box-shadow:0 18px 48px rgba(0,0,0,.45)}#rec div{font-size:38px;font-weight:900;color:#101521;padding:8px 0;display:flex;gap:18px;align-items:center}#rec b{background:#1FB35B;color:#fff;border-radius:50%;width:48px;height:48px;display:inline-flex;align-items:center;justify-content:center;font-size:30px}''',
 html=f'''<div id="lab" class="abs"><span>📣 AGENCIES · CLIENT TEXTS</span></div>
<div id="mail" class="abs"><div id="mh"><b>💬 Your client</b></div><div id="dots" class="abs"><i></i><i></i><i></i></div><div id="in" class="abs bb">These leads never answer the phone. 😤</div>
<div id="bad" class="abs bb"><span id="bt"></span></div><div id="x" class="abs">✕</div><div id="dn" class="abs tag" style="top:500px;left:auto;right:34px;background:#fdecec;color:#c62828">✕ DON'T SEND THIS</div>
<div id="good" class="abs bb" style="width:690px"><span id="gt"></span></div><div id="ok" class="abs tag" style="top:675px;left:auto;right:34px;background:#e7f8ee;color:#127a3e">✓ SEND THIS</div></div>
<div id="pay" class="abs">Same leads.<br><span>More conversations.</span></div>{hero('h1','🦸','You look like','the hero')}{hero('h6','🗂️','One account','covers all your clients')}<div id="rec" class="abs"><div id="r1"><b>✓</b>Client one</div><div id="r2"><b>✓</b>Client two</div><div id="r3"><b>✓</b>Client three</div></div>{hero('h7','🏷️','White label','is available')}''',
 pre='''const BW=[["We'll",7.0,7.3],["send",7.3,7.48],["you",7.48,7.66],["more",7.66,7.84],["leads.",7.84,8.2]],GW=[["Text",10.42,10.56],["them",10.56,10.8],["this:",10.8,11.05],["\\"Pick",11.4,11.6],["up",11.6,11.8],["when",11.8,11.98],["we",11.98,12.16],["call,",12.16,12.45],["and",12.5,13.06],["you'll",13.06,13.26],["get",13.26,13.36],["a",13.36,13.48],["$100",13.48,13.88],["Dining",13.88,14.6],["Certificate.\\"",14.6,15.2]];''',
 js='''show("lab",t,.2,24.4);show("mail",t,.3,15.9);show("dots",t,1.22,2.0,"pop");[...$("dots").children].forEach((e,i)=>e.style.transform=`translateY(${-10*Math.max(0,Math.sin(t*9-i*.9))}px)`);show("in",t,2.02,40,"pop");if(t>4.2&&t<5.4)$("in").style.transform=`rotate(${Math.sin(t*50)*1.2*(1-P(t,4.2,1.2))}deg)`;
 show("bad",t,6.98,8.85,"pop");$("bt").innerHTML=esc(typed(BW,t));$("bt").style.cssText=`background:linear-gradient(#ff3b30,#ff3b30) no-repeat 0 55%/${P(t,8.35,.25)*100}% 7px`;show("x",t,8.4,8.85,"pop");show("dn",t,8.42,8.85);shake(t,8.4,18);
 show("good",t,10.02,40,"pop");$("gt").innerHTML=esc(typed(GW,t)).replace(/\\$1?0?0?( Dining| D[a-z]*)?( C[a-z]*)?/,m=>"<b>"+m+"</b>");show("ok",t,15.46,40,"pop");
 show("pay",t,15.9,18.3);confetti(t,16.85,540,620);
 show("h1",t,18.3,20.35);const k=P(t,18.35,.55),e=document.querySelector("#h1 .em");e.style.transform=`translate(${(1-oc(k))*-700}px,${(1-oc(k))*500-Math.sin(t*5)*12}px) rotate(${(1-oc(k))*-40+Math.sin(t*5)*5}deg)`;
 show("h6",t,20.35,22.95);show("rec",t,20.6,22.95);["r1","r2","r3"].forEach((x,i)=>$(x).style.opacity=P(t,21.0+i*.23,.15));wig("h6",t);show("h7",t,22.95,24.6);wig("h7",t,9)''',
 sfx=[('flick',1.2),('text',2.01),('rscratch',6.74),('buzz',8.4),('boom',8.4),('whoosh',8.85),('text',10.0),('ding',15.47),('whoosh',15.87),('confetti',16.84),('flick',18.25),('sparkle',19.49),('whoosh',20.4),('ding',21.46),('whoosh',23.05)])
# ---- 4. DO THE MATH ----
toon=open(CMI+'/cartoon.svg').read(); CH=lambda i,x,y,z,s,c='',e='':f'<div id="{i}" class="ch {c}" style="left:{x}px;top:{y}px;font-size:{z}px;{e}">{s}</div>'
LN=lambda i,y:f'<div id="{i}" class="ch" style="left:76px;top:{y}px;width:860px;height:8px;background:#f4f1e8;border-radius:4px"></div>'
V['m4']=dict(SH,maxc=15,mlev=-24,out=D+'TravelAdvisors_30HoursGone_DoTheMath',base='teacher',speech=24.85,fix={12:'three'},zones=[[0,1500],[2.77,1478,24,610]],end=('Get the deposit<br>this week.',TRUST),
 music=[('school',0,2.77,116,dict(hit=0)),('school',2.77,10.46,124.8,dict(fill=0,stop=11.2)),('school',11.2,24.85,123.1,dict(end=1))],css=FR['f4']['css'],
 html=f'''<div id="t0" class="ch" style="left:0;width:1080px;text-align:center;top:278px;font-size:78px;line-height:1.08">TRAVEL ADVISORS:<br>LET'S DO THE MATH</div>
<div id="cl"><div id="bd"></div><div id="fl"></div><div class="ch" style="left:250px;top:184px;font-size:54px;color:#ffd86b">TRAVEL ADVISORS: DO THE MATH</div>
<div id="g1">{CH('k1',80,300,88,'1 travel quote = 3 hours')}{CH('k3',80,415,77,'× 10 quotes that never book')}<div id="pp"></div>{LN('k7',640)}{CH('k4',84,675,120,'= <span id="hh">0</span> hours GONE','r')}
<svg id="ck" style="position:absolute;left:90px;top:870px;opacity:0" width="330" height="330" viewBox="-165 -165 330 330"><circle r="150" fill="#f4f1e8" stroke="#ffd86b" stroke-width="16"/><g stroke="#24372d" stroke-width="9">{''.join(f'<line x1="0" y1="-128" x2="0" y2="-108" transform="rotate({i*30})"/>' for i in range(12))}</g><line id="hA" y2="-68" stroke="#24372d" stroke-width="15" stroke-linecap="round"/><line id="hB" y2="-106" stroke="#d92d20" stroke-width="10" stroke-linecap="round"/><circle r="13" fill="#24372d"/></svg></div>
<div id="g2">{CH('f1',80,300,96,'"Put your deposit')}{CH('f2',80,405,96,'down this week"')}{cert('c1','dining','left:80px;top:560px;width:560px')}</div>
<div id="g3">{CH('m1',80,305,86,'10 → 100 → 100,000')}{CH('m2',80,435,78,'certificates for your clients')}{LN('m3',555)}{CH('m4',80,590,84,'you still pay only')}{CH('m5',80,700,68,'the membership fee ✓','','color:#7be38f;border:6px solid #7be38f;border-radius:18px;padding:4px 26px')}</div>{toon}</div>''',
 js='''chalk("t0",t,.2,1.7);$("cl").style.visibility=t>=2.75?"visible":"hidden";if(t>=2.75){shake(t,2.77,14);
 chalk("k1",t,3.35,2.1);chalk("k3",t,6.5,1.3);chalk("k7",t,8.4,.2);chalk("k4",t,8.65,.5);$("hh").textContent=Math.round(30*oc(P(t,8.9,1.1)));if(!$("cl").contains($("cfx")))$("cl").insertBefore($("cfx"),$("g1"));shake(t,10.46,20);if(t>10.46&&t<11.3)$("k4").style.transform=`translateY(${ob(P(t,10.4,.3))*10}px) rotate(${2.5*P(t,10.4,.3)}deg)`;else $("k4").style.transform="none";
 if(t>6.5&&t<11.25)for(let i=0;i<10;i++){const a=6.6+i*.07,p=P(t,a,.2);if(p){emo(FXC,"📄",125+i*86,570,74*ob(p),0,1);const q=P(t,7.6+i*.045,.15);if(q)emo(FXC,"❌",125+i*86,570,58*ob(q))}}
 $("ck").style.opacity=P(t,3.9,.25);const H=3*oc(P(t,5.1,1.4))+30*oc(P(t,8.3,1.9));$("hA").setAttribute("transform",`rotate(${H*30})`);$("hB").setAttribute("transform",`rotate(${H*360})`);
 $("g1").style.opacity=1-P(t,11.15,.12);chalk("f1",t,11.35,.75);chalk("f2",t,12.1,.95);show("c1",t,13.5,16.35,"pop",-3);count("c1a",t,13.65,100);confetti(t,14.68,360,760,80);
 $("g2").style.opacity=1-P(t,16.25,.15);chalk("m1",t,16.45,2.8);chalk("m2",t,19.45,1.5);chalk("m3",t,21.3,.3);chalk("m4",t,21.75,1.4);chalk("m5",t,23.4,.9);confetti(t,24.34,340,1080,50,.8);
 const l=LV[Math.min(LV.length-1,Math.round(t*30))]||0;$("mouth").setAttribute("d",`M258 336 Q280 ${340+l*34} 302 336 Z`);const b=(t%3.1)<.12?.12:1;for(const e of["eL","eR"])$(e).setAttribute("ry",14*b);
 $("arm").setAttribute("transform",`rotate(${Math.sin(t*2.6)*3+Math.sin(t*7)*1.2} 190 450)`);$("toon").style.transform=`translateY(${-Math.abs(Math.sin(t*6.5))*9}px) rotate(${Math.sin(t*3.25)*.8}deg)`}''',
 sfx=[('chalk',.3),('chalk',1.1),('bell',2.78),('chalk',3.4),('chalk',4.6),('ticking',6.13),('chalk',6.6),('buzz',8.32),('ticking',8.45),('chalk',8.65),('ticking',9.18),('boom',10.46),('sad',10.5),('chalk',11.4),('chalk',12.2),('chaching',14.68),('chalk',16.5),('chalk',18.2),('chalk',19.6),('chalk',21.8),('chalk',23.5),('ding',24.35)])
# ---- 5. 3 WAYS ---- the week fills up as he counts
N=lambda i,h:f'<div id="n{i}" class="abs num">{i}</div><div id="w{i}" class="abs way">{h}</div>'
V['m5']=dict(SH,out=D+'BusinessOwners_FillASlowWeek_3Ways',base='face',F=19.7,speech=24.95,fix={33:'card.','one,':'one'},zones=[[0,1478],[19.95,1050]],end=('Fill up your<br>slow week.',TRUST),
 zoom=[(0,4.1,1,1.06),(4.1,8.95,1.11,1.15),(8.95,13.9,1,1.05),(13.9,20.4,1.11,1.16)],music=[('hype',.76,4.1,125.7,dict(hit=0)),('hype',4.1,19.7,123.1,dict(crash=80)),('hype',19.7,24.95,125.7,dict(end=1))],
 css=FR['f5']['css']+'''#wk{left:0;width:1080px;top:56px;display:flex;justify-content:center;gap:14px}#wk div{width:172px;height:84px;border-radius:20px;border:4px dashed rgba(255,255,255,.65);box-sizing:border-box;background:rgba(0,0,0,.4);color:#fff;font-size:34px;font-weight:900;display:flex;align-items:center;justify-content:center}#wk .on{background:#1FB35B;border:4px solid #fff}''',
 html=f'''<div id="wk" class="abs"><div>MON</div><div>TUE</div><div>WED</div><div>THU</div><div>FRI</div></div><div id="hk" class="abs hook"><div class="k">💼 BUSINESS OWNERS</div><div class="h">3 ways to fill<br><span>a slow week</span></div></div>
{N(1,'Book a weekday<br>appointment')}{N(2,'Bring a friend<br>with you')}{N(3,'Move your spring<br>project up to now')}
{strip('c1','dining')}{strip('c2','hotel')}<div id="c3" class="abs cert strip cruise"><div class="nm" style="font-size:52px;margin:0">🚢 4 Night Cruise<br>Certificate</div></div>{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}''',
 js='''show("wk",t,.9,19.7,"none");const DAY=[18.34,13.51,7.66,13.51,18.34],D=["MON","TUE","WED","THU","FRI"];[...$("wk").children].forEach((e,i)=>{const on=t>=DAY[i],k=P(t,DAY[i],.3);e.className=on?"on":"";e.textContent=on?D[i]+" ✓":D[i];e.style.transform=on?`scale(${.7+.3*ob(k)})`:t<4.05?`rotate(${Math.sin(t*6+i)*2}deg)`:"none"});
 show("hk",t,.95,4.05);[4.1,8.95,13.9].forEach(a=>{shake(t,a+.02,16);flash(t,a,.35)});
 show("n1",t,4.1,8.95,"left");show("w1",t,4.8,8.95,"right");show("c1",t,6.6,8.95,"pop",-2);count("c1a",t,6.72,100);confetti(t,7.66,540,1330,50,.8);
 show("n2",t,8.95,13.9,"left");show("w2",t,9.58,13.9,"right");show("c2",t,11.2,13.9,"pop",-2);count("c2a",t,11.3,100);confetti(t,13.51,540,1330,50,.8);
 show("n3",t,13.9,19.7,"left");show("w3",t,14.38,19.7,"right");show("c3",t,17.04,19.7,"pop",-2);confetti(t,19.41,200,1400,60,1.1);confetti(t,19.41,880,1400,60,1.1);
 drift(t,20,24.95,["🎁","✨","⭐"]);show("wm",t,19.7,21.4,"pop");shake(t,19.72,12);show("h4",t,21.4,25.05);wig("h4",t,8,16);show("stat",t,21.85,25.05);count("num",t,21.95,35,"")''',
 sfx=[('riser',4.1),('boom',4.1),('whoosh',4.88),('chaching',7.65),('boom',8.95),('whoosh',9.7),('chaching',13.51),('boom',13.9),('whoosh',14.52),('pop',17.04),('ding',18.34),('applause',19.41),('confetti',19.41),('boom',19.7),('whoosh',21.52),('pop',21.7),('sparkle',24.04)])
if __name__=='__main__':
    k=sys.argv[2]
    if k=='m4':
        V[k]['pre']=lv(k)
        if sys.argv[1]=='build':
            for n in('wall','desk'): run(f'node {CMI}/render_chunk.js {CMI}/teacher_{n}.html {FT}/m4/{n}_ 0 1 && cp {FT}/m4/{n}_/00000.png {FT}/m4/{n}.png')
    main(V)
