"""Tuesday 2026-12-29: one per style, with music and the fun layer. New tunes (prog/band) and new gags, not Monday's again."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib; FR=importlib.import_module('2026_12_25_friday').V; lv=importlib.import_module('2026_12_27_sunday').lv
MO=importlib.import_module('2026_12_28_monday'); SAY,CH,LN,N=MO.SAY,MO.CH,MO.LN,MO.N
V={}; SH=dict(share='share22'); D='2026-12-29_'
STAT18='<div id="stat" class="abs stat"><div class="k">TRUSTED BY</div><div class="n" id="num">0</div><div class="s">businesses for over 20 years</div></div>'
# ---- 1. STANDARD ----
V['t1']=dict(SH,mlev=-24,out=D+'TaxPros_SoldAHomeThisYear',base='face',F=1.0,speech=22.3,fix={36:'One question.'},zones=[[0,1478],[1.2,1050]],end=('One question.<br>A new tax client.',T35),zoom=[(0,2,1,1.12)],
 music=[('pop',1.0,22.3,112.7,dict(end=1,prog=['F','G','Em','Am'],band={3:(80,58,86,45),1:(16,70,54,35)}))],
 css=SAY+'''.tt{left:60px;width:960px;top:300px;text-align:center;font-size:76px;font-weight:900;line-height:1.08;color:#fff;letter-spacing:-1px}.tt span{color:#FFAE3B}#s1{font-size:68px;white-space:nowrap}
#bz{left:290px;top:640px;zoom:1;width:500px;height:400px}#bz div{position:absolute}#bb{left:30px;top:185px;width:440px;height:150px;border-radius:50%;background:linear-gradient(#dfe5ee,#8a95a6);box-shadow:0 26px 50px rgba(0,0,0,.5)}#bt{left:90px;width:320px;height:210px;border-radius:50% 50% 46% 46%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 25%,#ff8d86,#e5322d 45%,#a81512)}
#bub1,#bub2{top:320px;width:340px;height:340px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:190px;box-shadow:0 18px 50px rgba(0,0,0,.45)}#bub1{left:90px}#bub2{left:650px}#ln{left:430px;top:480px;height:18px;border-radius:9px;background:#FFAE3B}#q2{top:720px;font-size:72px}''',
 html=f'''<div id="s1" class="abs tt">Everyone who <span>sold a home</span><br><b id="s1b" style="font-weight:900">this year</b></div><div id="s2" class="abs tt">Be the first one<br><span>to answer it</span></div><div id="bz" class="abs"><div id="bb"></div><div id="bt"></div></div>
<div id="say" class="abs"><small>💬 SAY THIS</small><div>"Sold a home<br>this year?<br><span>File with us</span>"</div></div>{cert('c1','hotel','left:240px;top:735px;width:600px')}
<div id="ln" class="abs"></div><div id="bub1" class="abs">❓</div><div id="bub2" class="abs">🤝</div><div id="q2" class="abs tt">One question.<br><span id="q2b">A new tax client.</span></div>{WM}{hero('h4','🤝','Trusted by','18,000+ businesses')}{STAT18}''',
 js='''flash(t,1.0);shake(t,1.0);drift(t,1.1,4.75,["🔑","🏡","📦"]);show("s1",t,1.1,4.75);$("s1b").innerHTML=t<3.3?"this year":"has a <span>tax question</span>";
 if(t>1.2&&t<4.95){const o=1-P(t,4.7,.2);for(let i=0;i<3;i++){const k=P(t,1.35+i*.16,.3),x=230+i*310;if(k)emo(FXC,["🏠","🏡","🏘️"][i],x,820-Math.abs(Math.sin(t*4+i))*8,230*ob(k),0,o);
  const s=P(t,1.95+i*.14,.16);if(s){FXC.save();FXC.globalAlpha=o;FXC.translate(x,905);FXC.rotate(-.12);FXC.scale(2.2-1.2*s,2.2-1.2*s);FXC.fillStyle="#d92d20";FXC.fillRect(-92,-34,184,68);FXC.strokeStyle="#fff";FXC.lineWidth=6;FXC.strokeRect(-92,-34,184,68);FXC.fillStyle="#fff";FXC.font="900 48px Inter,sans-serif";FXC.textAlign="center";FXC.textBaseline="middle";FXC.fillText("SOLD",0,3);FXC.restore()}
  const q=P(t,3.92+i*.07,.25);if(q)emo(FXC,"❓",x+20,625-Math.abs(Math.sin(t*6+i))*22,120*ob(q),Math.sin(t*5+i)*.15,o)}}
 show("s2",t,4.75,7.05);show("bz",t,4.75,7.05,"pop");const pr=t>=6.72?1-P(t,6.86,.14):P(t,6.62,.1);$("bt").style.top=pr*52+"px";shake(t,6.72,16);confetti(t,6.72,540,760,60);
 if(t>5.4&&t<7.05){const k=oc(P(t,5.4,.35)),h=P(t,6.6,.12);emo(FXC,"👇",540,500+k*40+h*62+Math.sin(t*9)*7*(1-h),150,0,k*(1-P(t,6.98,.05)))}
 drift(t,7.05,12.7,["🏨","🧳","⭐"]);show("say",t,7.05,12.72);show("c1",t,9.83,12.72,"pop",-3);count("c1a",t,9.93,500);shake(t,9.85,8);confetti(t,12.5,540,850);
 show("bub1",t,12.76,15.75,"pop");show("q2",t,12.76,15.75);$("ln").style.width=220*oc(P(t,14.0,.45))+"px";$("ln").style.opacity=t<15.72?1:0;show("bub2",t,14.46,15.75,"pop");$("q2b").style.opacity=P(t,13.85,.2);confetti(t,14.5,820,480,50,.7);
 show("wm",t,15.75,17.56,"pop");shake(t,15.78,10);flash(t,15.75,.35);drift(t,17.55,22.3,["⭐","🤝","✨"]);show("h4",t,17.56,22.4);wig("h4",t,5,10);show("stat",t,18.2,22.4);count("num",t,18.48,18000,"","+")''',
 sfx=[('riser',1.0),('boom',1.0),('pop',3.91),('whoosh',4.8),('buzzer',6.72),('whoosh',7.08),('pop',9.83),('chaching',12.5),('whoosh',12.78),('sparkle',14.46),('boom',15.75),('whoosh',17.6),('sparkle',21.27)])
# ---- 2. SKIT ---- the price chart does the arguing
V['t2']=dict(SH,mlev=-24,out=D+'TravelAdvisors_WaitForThePriceToDrop_Skit',base='skit',SW=14.833,F=21.05,speech=26.2,fix={40:'Travel',41:'advisors.'},zones=[[0,1478],[21.3,1050]],hide=[[0,14.86]],end=('Waiting for a deal?<br>Give them one.',TRUST),
 zoom=[(0,3.8,1,1.04),(3.8,7.2,1.07,1.1),(7.2,9.2,1.02,1.05),(9.2,14.833,1.08,1.13),(16.1,21.4,1.12,1.16)],proj=(0,14.8),
 music=[('sneak',0,14.833,105.2,dict(hit=0,prog=['Dm','Dm','Gm','A7'],band={5:(71,84,46,55)})),('funk',14.833,26.2,105.57,dict(end=1,crash=80,prog=['Dm7','G7','Dm7','C7'],band={1:(7,78,54,35)}))],
 css=FR['f2']['css']+'''#sub{text-wrap:balance}#ph{left:44px;top:275px;background:#fff;color:#1d2330;border-radius:34px;padding:22px 30px;font-size:42px;font-weight:800;line-height:1.2;width:560px;box-sizing:border-box;box-shadow:0 14px 36px rgba(0,0,0,.4)}#ph small{display:block;font-size:26px;letter-spacing:3px;color:#8a93a3;margin-bottom:6px}
#ch{left:650px;top:275px;width:386px;height:290px;background:#fff;border-radius:26px;box-shadow:0 14px 36px rgba(0,0,0,.45);color:#111}#ch small{position:absolute;left:24px;top:18px;font-size:25px;font-weight:900;letter-spacing:2px}#ch svg{position:absolute;left:0;top:0}
#fri{left:790px;top:275px;width:246px;height:250px;background:#fff;border-radius:26px;overflow:hidden;text-align:center;color:#111;box-shadow:0 14px 36px rgba(0,0,0,.45)}#fri i{display:block;font-style:normal;background:#2b2b2b;color:#fff;font-size:34px;font-weight:900;padding:12px 0}#fri b{font-size:96px;font-weight:900;line-height:1.25;display:block}#fri small{font-size:28px;font-weight:900;color:#444}
#qt{left:560px;top:270px;width:470px;background:#fff;border-radius:28px;padding:24px 30px;box-sizing:border-box;color:#101521;box-shadow:0 18px 48px rgba(0,0,0,.45)}#qt small{font-size:27px;font-weight:900;letter-spacing:3px;color:#6b7380}#qt b{display:block;font-size:50px;font-weight:900;margin-top:6px}''',
 html=f'''<div id="ph" class="abs"><small>💬 THE CLIENT</small>"I'll wait and see if the price drops."</div>
<div id="ch" class="abs"><small>PRICE</small><svg width="386" height="290"><path id="cp" d="M30 150 L75 138 L110 165 L150 150 L190 188 L225 178 L262 128 L300 110 L340 48" fill="none" stroke="#111" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" pathLength="100"/><path d="M28 250 H358" stroke="#999" stroke-width="5"/></svg></div>
<div id="fri" class="abs"><i>BOOK BY</i><b>FRI</b><small>THIS WEEK</small></div>{strip('c1','hotel')}<div id="sub"></div>
<div id="lt" class="abs hook" style="text-align:left;width:800px;left:140px;top:1288px;padding:16px 28px"><div class="k">✈️ TRAVEL ADVISORS</div><div class="h" style="font-size:44px;white-space:nowrap"><i>⏳ Clients waiting for a deal</i></div></div>
<div id="qt" class="abs"><small>📄 TRAVEL QUOTE</small><b id="qs">Waiting…</b></div>{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}<div id="lbT"></div><div id="lbB"></div>''',
 pre='''const SUBS=[[.1,2.3,"You want to wait and see if the price drops?"],[3.1,4.38,"I get it."],[4.42,6.95,"But it might also go up."],[7.28,9.2,"So I'll tell you what, here's what I can do."],[9.32,10.58,"Book by Friday"],[10.6,14.8,"and you'll get a $500 hotel savings card."]];''',
 js='''const s=SUBS.find(x=>t>=x[0]&&t<x[1]);$("sub").textContent=s?s[2]:"";const o=P(t,14.833,.3);$("lbT").style.transform=`translateY(${-o*100}%)`;$("lbB").style.transform=`translateY(${o*100}%)`;
 show("ph",t,2.3,6.9,"left");show("ch",t,3.55,7.15,"pop",3);$("cp").style.strokeDasharray="100 100";$("cp").style.strokeDashoffset=100-(t<4.95?58*oc(P(t,3.65,1.1)):58+42*oc(P(t,4.99,.45)));shake(t,5.05,12);
 show("fri",t,10.42,14.75,"pop",5);shake(t,10.44,8);show("c1",t,11.2,14.8,"pop",-2);count("c1a",t,11.3,500);
 flash(t,14.833,.85);shake(t,14.833,22);confetti(t,14.833,120,1500,45,1.1);confetti(t,14.833,960,1500,45,1.1);show("lt",t,15.1,21.05);
 const bk=t>=20.9;show("qt",t,16.12,21.05,"right");$("qs").innerHTML=bk?'<span style="color:#1FB35B">Reason to book ✓</span>':"Waiting"+".".repeat(1+Math.floor(t*2.5)%3);$("qs").style.fontSize=bk?"44px":"50px";
 if(t>16.5&&t<20.9)for(let i=0;i<3;i++){const u=(t*.55+i/3)%1;emo(FXC,"💤",960+Math.sin(u*6+i)*20,300-u*170,50+u*46,0,Math.min(1,P(t,16.5,.3))*Math.sin(Math.PI*u))}
 if(t>19.65&&t<21.1)emo(FXC,"🎁",870,640,165*ob(P(t,19.65,.35)),Math.sin(t*7)*.14,1-P(t,21.0,.1));
 drift(t,21.1,26.2,["✈️","🌴","🧳"]);show("wm",t,21.05,22.75,"pop");shake(t,21.1,10);show("h4",t,22.75,26.3);wig("h4",t,8,16);show("stat",t,22.95,26.3);count("num",t,23.1,35,"")''',
 sfx=[('pop',2.3),('pop',3.55),('slideup',4.98),('stamp',10.42),('pop',11.2),('chaching',12.34),('ding',14.46),('riser',14.833),('boom',14.833),('camera',16.1),('pop',19.65),('ding',20.9),('boom',21.08),('whoosh',22.82),('sparkle',25.17)])
# ---- 3. SAY THIS, NOT THAT (social post) ----
MN=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
V['t3']=dict(SH,out=D+'InsuranceAgents_CommentYourRenewalMonth_SayThisNotThat',base='pip',speech=20.15,fix={0:'Insurance'},zones=[[0,1042]],hide=[[3.36,6.3],[7.86,15.05]],typing=[(3.42,5.6),(7.95,14.7)],end=('Know their month.<br>Call right on time.',TRUST),
 zoom=[(0,3.4,1,1.04),(3.4,6.25,1.12,1.17),(6.25,7.9,1,1.03),(7.9,12.47,1.1,1.14),(12.47,15.45,1.1,1.14),(15.45,21,1,1.06)],
 music=[('play',0,3.1,116.1,dict(hit=0,fill=0,stop=3.4,prog=['G','D','Em','C'],band={6:(13,92,80,45)})),('tense',3.4,5.82,99.2,dict(hit=0,stop=6.88)),('play',6.88,20.15,117.6,dict(end=1,prog=['G','D','Em','C']))],
 css=FR['f3']['css']+'''#mail{background:#fff}#av{left:34px;top:112px;display:flex;gap:20px;align-items:center;color:#1d2330;font-size:36px;font-weight:900;line-height:1.15}#av i{font-style:normal;width:84px;height:84px;border-radius:50%;background:#e4eefb;display:flex;align-items:center;justify-content:center;font-size:48px}#av small{display:block;font-size:26px;font-weight:700;color:#8a93a3}
.post{left:34px;top:222px;width:832px;box-sizing:border-box;font-size:54px;font-weight:800;line-height:1.24;color:#101521}.post b{color:#7a3c00;background:rgba(255,174,59,.4);border-radius:10px;padding:0 8px;font-weight:900}#cc{left:34px;top:470px;font-size:36px;font-weight:800;color:#8a93a3}
#x{left:740px;top:240px}.cm{background:#eef2f8;border-radius:26px;padding:12px 24px;font-size:36px;font-weight:800;color:#1d2330;top:640px}
#kt{left:60px;width:960px;top:240px;text-align:center;font-size:70px;font-weight:900;line-height:1.1;color:#fff;letter-spacing:-1px}#kt span{color:#FFAE3B}#yr{left:110px;top:430px;width:860px;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}#yr div{height:160px;border-radius:24px;background:#fff;color:#1d2330;font-size:42px;font-weight:900;text-align:center;padding-top:16px;box-sizing:border-box;position:relative}#yr div i{position:absolute;left:0;width:100%;top:68px;font-style:normal;font-size:66px}#yr .on{background:#1FB35B;color:#fff}''',
 html=f'''<div id="lab" class="abs"><span>🛡️ INSURANCE AGENTS · YOUR POSTS</span></div>
<div id="mail" class="abs"><div id="mh"><b>📱 New post</b></div><div id="av" class="abs"><i>🛡️</i><div>Your office<small>Insurance quotes</small></div></div>
<div id="bad" class="abs post"><span id="bt"></span></div><div id="x" class="abs">✕</div><div id="cc" class="abs">💬 No comments 🦗</div><div id="dn" class="abs tag" style="top:560px;left:34px;background:#fdecec;color:#c62828">✕ DON'T POST THIS</div>
<div id="good" class="abs post"><span id="gt"></span></div><div id="ok" class="abs tag" style="top:560px;left:34px;background:#e7f8ee;color:#127a3e">✓ POST THIS</div><div id="m1" class="abs cm" style="left:380px;top:560px">💬 March!</div><div id="m2" class="abs cm" style="left:600px;top:560px">💬 June</div></div>
<div id="kt" class="abs">Now you know exactly<br><span>when to call</span></div><div id="yr" class="abs">{''.join(f'<div id="y{i}">{m}<i></i></div>' for i,m in enumerate(MN))}</div>{WM}''',
 pre='''const BW=[["Need",3.4,3.64],["insurance?",3.64,4.06],["Call",4.6,4.8],["our",4.8,5.0],["office",5.0,5.32],["today.",5.32,5.7]],GW=[["Comment",7.92,8.18],["your",8.18,8.48],["renewal",8.48,8.82],["month,",8.82,9.2],["get",9.95,10.4],["a",10.4,10.56],["quote",10.56,10.78],["from",10.78,10.98],["us",10.98,11.2],["before",11.26,11.66],["then,",11.66,12.0],["and",12.4,12.6],["you'll",12.6,12.76],["get",12.76,12.88],["a",12.88,13.0],["$100",13.0,13.4],["Dining",13.4,14.1],["Certificate.",14.1,14.8]];''',
 js='''show("lab",t,.2,20.05);show("mail",t,.3,15.35);show("av",t,.5,40);show("bad",t,3.38,6.75,"none");const m=document.createElement("i");$("bt").innerHTML=esc(typed(BW,t))+(t<5.8&&t%.6<.3?"|":"");const sk=P(t,5.84,.25);$("bt").style.cssText=`background:linear-gradient(#ff3b30,#ff3b30) no-repeat 0 55%/${sk*100}% 8px`;if(t>5.82&&t<6.2)$("bad").style.transform=`rotate(${Math.sin(t*60)*1.4*(1-P(t,5.82,.38))}deg)`;else $("bad").style.transform="none";
 show("x",t,5.82,6.75,"pop");show("cc",t,5.86,6.75);show("dn",t,5.86,6.75);shake(t,5.82,18);
 show("good",t,6.9,40,"none");$("gt").innerHTML=(t<7.95?(t%.6<.3?"|":"&nbsp;"):esc(typed(GW,t)).replace(/\\$1?0?0?( Dining| D[a-z]*)?( C[a-z]*)?/,m=>"<b>"+m+"</b>"));show("ok",t,15.02,40,"pop");
 show("m1",t,9.22,40,"pop");show("m2",t,9.7,40,"pop");$("m1").style.top=$("m2").style.top="560px";
 show("kt",t,15.35,18.45);show("yr",t,15.35,18.45);const HIT={2:16.84,5:17.46,9:17.7,0:18.17,7:18.17,11:18.17};for(let i=0;i<12;i++){const e=$("y"+i),h=HIT[i],on=h&&t>=h,k=on?P(t,h,.3):0;e.className=on?"on":"";e.lastChild.textContent=on?"📞":"";e.style.transform=on?`scale(${.8+.2*ob(k)}) rotate(${Math.sin(t*30)*4*(1-P(t,h,.6))}deg)`:`scale(${ob(P(t,15.4+i*.03,.25))})`}
 confetti(t,18.2,540,640,70);show("wm",t,18.45,20.3,"pop");shake(t,18.48,10);flash(t,18.45,.3)''',
 sfx=[('rscratch',3.05),('buzz',5.82),('boom',5.82),('whoosh',6.9),('text',9.21),('text',9.68),('ding',15.03),('whoosh',15.2),('pop',16.84),('pop',17.46),('pop',17.7),('confetti',18.17),('boom',18.45)])
# ---- 4. DO THE MATH ----
toon=open(CMI+'/cartoon.svg').read()
V['t4']=dict(SH,maxc=15,mlev=-24,out=D+'BusinessOwners_AverageSale_DoTheMath',base='teacher',speech=19.65,fix={},zones=[[0,1500],[2.52,1478,24,610]],hide=[[18.0,18.3]],end=('Same customers.<br>Bigger sales.',TRUST),
 music=[('school',0,2.5,120,dict(hit=0,band={8:(78,62,84,60),7:(105,72,48,35)})),('school',2.5,17.68,118.6,dict(prog=['G','C','D7','G'])),('school',17.68,19.65,121.8,dict(end=1,prog=['G','C','D7','G']))],css=FR['f4']['css'],
 html=f'''<div id="t0" class="ch" style="left:0;width:1080px;text-align:center;top:278px;font-size:78px;line-height:1.08">BUSINESS OWNERS:<br>LET'S DO THE MATH</div>
<div id="cl"><div id="bd"></div><div id="fl"></div><div class="ch" style="left:250px;top:184px;font-size:52px;color:#ffd86b">BUSINESS OWNERS: DO THE MATH</div>
<div id="g1">{CH('k1',80,300,92,'Average sale = $40')}{CH('k2',80,430,80,'Offer them this:')}{cert('c1','dining','left:80px;top:545px;width:560px')}{CH('k3',80,790,80,'when they')}{CH('k4',80,885,98,'spend $60','r','color:#7be38f')}</div>
<div id="g2">{CH('m1',80,300,92,'100 customers')}{CH('m2',80,410,80,'a month go for it')}{LN('m3',800)}{CH('m4',76,825,128,'= <span id="hh">$0</span>','','color:#7be38f')}{CH('m5',80,985,92,'MORE ✓','','color:#7be38f')}</div>{toon}</div>{WM}''',
 js='''chalk("t0",t,.15,1.7);document.documentElement.style.background=t>=2.5?"#9a6a3a":"transparent";$("cl").style.visibility=t>=2.5?"visible":"hidden";if(!$("cl").contains($("cfx")))$("cl").insertBefore($("cfx"),$("g1"));if(t>=2.5){shake(t,2.52,14);
 chalk("k1",t,3.95,1.9);chalk("k2",t,7.0,.9);show("c1",t,7.6,12.6,"pop",-3);count("c1a",t,7.75,100);chalk("k3",t,9.85,.65);chalk("k4",t,10.55,.8);
 const o=1-P(t,12.45,.15);$("g1").style.opacity=o;const y0=t<7?600:1180;if(t<12.6){for(let i=0;i<6;i++){const at=i<4?5.5+i*.05:11.06+(i-4)*.1,k=P(t,at,.25);if(!k||(t>6.9&&t<10.9))continue;const j=t>10.9&&i<4?1:ob(k);emo(FXC,"💵",t<7?170+i*125:120+(i%3)*150,(t<7?560:1130+Math.floor(i/3)*110)-(1-Math.min(1,k))*200+Math.sin(t*5+i)*5,104*j,Math.sin(i*2)*.12,o)}}
 $("g2").style.opacity=P(t,12.5,.12);chalk("m1",t,12.65,1.0);chalk("m2",t,13.85,1.1);
 if(t>12.8&&t<18.05)for(let i=0;i<100;i++){const k=P(t,12.85+i*.0125,.15);if(!k)continue;const x=98+(i%20)*43,y=548+Math.floor(i/20)*50,g=P(t,14.55+(i%20)*.012+Math.floor(i/20)*.02,.15);emo(FXC,g?"💵":"🧑",x,y-(g?Math.sin(Math.PI*g)*14:0)-Math.abs(Math.sin(t*4+i))*2,40*ob(k),0,1-P(t,17.95,.1))}
 chalk("m3",t,15.05,.3);chalk("m4",t,15.5,.5);$("hh").textContent="$"+Math.round(2000*oc(P(t,15.55,1.2))).toLocaleString();chalk("m5",t,16.8,.5);shake(t,17.68,22);confetti(t,17.68,330,900,110,1.1);
 const l=LV[Math.min(LV.length-1,Math.round(t*30))]||0;$("mouth").setAttribute("d",`M258 336 Q280 ${340+l*34} 302 336 Z`);const b=(t%3.1)<.12?.12:1;for(const e of["eL","eR"])$(e).setAttribute("ry",14*b);
 $("arm").setAttribute("transform",`rotate(${Math.sin(t*2.6)*3+Math.sin(t*7)*1.2} 190 450)`);const hop=t>17.68&&t<18.6?Math.abs(Math.sin((t-17.68)*10))*50:0;$("toon").style.transform=`translateY(${-Math.abs(Math.sin(t*6.2))*9-hop}px) rotate(${Math.sin(t*3.1)*.8}deg)`}
 show("wm",t,18.1,19.75,"pop");if(t>=18.1)$("g2").style.opacity=1-P(t,18.05,.12)''',
 sfx=[('chalk',.3),('chalk',1.35),('bell',2.52),('chalk',4.0),('chalk',5.0),('pop',5.51),('chalk',7.05),('pop',7.5),('chalk',9.9),('chalk',10.6),('flick',11.06),('chaching',12.33),('chalk',12.7),('chalk',13.9),('flick',14.58),('ding',15.0),('chalk',15.5),('boom',17.68),('confetti',17.7),('whoosh',18.1)])
# ---- 5. 3 WAYS ---- three client ads, each one launches
AD=['🏋️ Gym ad','💇 Salon ad','📚 Tutoring ad']
V['t5']=dict(SH,out=D+'MarketingAgencies_3ClientAdsForJanuary_3Ways',base='face',F=24.7,speech=29.4,fix={0:'Marketing'},zones=[[0,1478],[24.95,1050]],end=('Three client ads.<br>One account.',T35),
 zoom=[(0,5.5,1,1.06),(5.5,7.67,1.11,1.13),(7.67,11.1,1.13,1.16),(11.1,17.1,1,1.06),(17.1,19.3,1.11,1.14),(19.3,25,1.14,1.18)],
 music=[('hype',1.1,5.5,122.7,dict(hit=0,prog=['Em','C','G','D'],band={4:(62,84,76,45),10:(39,84,64,10)})),('hype',5.5,24.7,125,dict(crash=80,prog=['Em','C','G','D'])),('hype',24.7,29.4,127.7,dict(end=1,prog=['Em','C','G','D']))],
 css=FR['f5']['css']+'''#ads{left:0;width:1080px;top:56px;display:flex;justify-content:center;gap:16px}#ads div{width:300px;height:84px;border-radius:20px;border:4px dashed rgba(255,255,255,.65);box-sizing:border-box;background:rgba(0,0,0,.45);color:#fff;font-size:33px;font-weight:900;display:flex;align-items:center;justify-content:center}#ads .on{background:#1FB35B;border:4px solid #fff}#ads .now{border:4px solid #FFAE3B;background:rgba(0,0,0,.65)}
.way span{display:block;color:#FFCE7A}.resort .nm{white-space:nowrap}#rec{left:155px;top:1215px}''',
 html=f'''<div id="ads" class="abs">{''.join(f'<div>{a}</div>' for a in AD)}</div><div id="hk" class="abs hook"><div class="k">📣 MARKETING AGENCIES</div><div class="h">3 client ads to launch<br><span>this January</span></div></div>
{N(1,'<span>Gyms</span>Join this month')}{N(2,'<span>Salons</span>Book your first visit')}{N(3,'<span>Tutoring centers</span>Enroll this month')}
{strip('c1','dining')}{strip('c2','hotel')}<div id="c3" class="abs cert strip resort"><div class="nm" style="font-size:42px;margin:0;line-height:1.2">🏝️ 2-Night All-Inclusive<br>Resort Getaway Certificate</div></div>
{hero('h1','🔑','One account','covers all your clients')}<div id="rec" class="abs"><div id="r1"><b>✓</b>The gym</div><div id="r2"><b>✓</b>The salon</div><div id="r3"><b>✓</b>The tutoring center</div></div>{hero('h7','🎨','White label','is available')}''',
 js='''show("ads",t,1.12,24.7,"none");const GO=[10.84,16.78,24.45],ST=[5.5,11.1,17.1],EN=[11.1,17.1,24.7],LT=["Gym","Salon","Tutoring"];[...$("ads").children].forEach((e,i)=>{const on=t>=GO[i],k=P(t,GO[i],.25),nw=!on&&t>=ST[i]&&t<EN[i];e.className=on?"on":nw?"now":"";e.textContent=on?LT[i]+" LIVE ✓":["🏋️ Gym ad","💇 Salon ad","📚 Tutoring ad"][i];e.style.fontSize=on&&i==2?"29px":"33px";e.style.transform=on?`scale(${.75+.25*ob(k)})`:t<5.4?`scale(${ob(P(t,1.15+i*.12,.3))})`:nw?`scale(${1+.03*Math.sin(t*8)})`:"none"});
 GO.forEach((g,i)=>{const u=t-g+.55;if(u>0&&u<1.05){const k=Math.pow(Math.max(0,u-.3)/.75,2),y=1180-k*1500,x0=[130,950,950][i],x=x0+(230+i*310-x0)*Math.min(1,Math.max(0,(700-y)/550)),j=u<.3?Math.sin(u*120)*7:0;for(let q=0;q<7;q++)emo(FXC,"💨",x+Math.sin(q*3+u*9)*28,y+150+q*48*k*2,(70-q*6),0,.5*(1-q/8)*Math.min(1,u*4));emo(FXC,"🚀",x+j,y,190,-Math.PI/4,Math.min(1,u*6))}});
 show("hk",t,1.12,5.45);ST.forEach(a=>{shake(t,a+.02,16);flash(t,a,.35)});
 show("n1",t,5.5,11.05,"left");show("w1",t,6.06,11.05,"right");show("c1",t,8.56,11.05,"pop",-2);count("c1a",t,8.85,100);confetti(t,9.75,540,1330,50,.8);
 show("n2",t,11.1,17.05,"left");show("w2",t,11.55,17.05,"right");show("c2",t,14.1,17.05,"pop",-2);count("c2a",t,14.4,100);confetti(t,16.78,540,1330,50,.8);
 show("n3",t,17.1,24.65,"left");show("w3",t,17.66,24.65,"right");show("c3",t,20.62,24.65,"pop",-2);confetti(t,23.22,200,1400,60,1.1);confetti(t,23.22,880,1400,60,1.1);
 drift(t,24.8,29.4,["📣","⭐","✨"]);flash(t,24.7,.35);show("h1",t,24.7,26.98);wig("h1",t,9,14);show("rec",t,24.85,26.98);["r1","r2","r3"].forEach((x,i)=>$(x).style.opacity=P(t,24.98+i*.41,.12));show("h7",t,26.98,29.5);wig("h7",t,8,14)''',
 sfx=[('flick',1.12),('riser',5.5),('boom',5.5),('whoosh',6.12),('flick',8.55),('chaching',9.75),('launch',10.83),('boom',11.1),('whoosh',11.6),('ding',12.77),('launch',16.77),('boom',17.1),('whoosh',17.7),('pop',20.62),('sparkle',23.21),('launch',24.44),('boom',24.72),('ding',25.8),('whoosh',27.02)])
if __name__=='__main__':
    k=sys.argv[2]
    if k=='t4':
        V[k]['pre']=lv(k)
        if sys.argv[1]=='build':
            for n in('wall','desk'): run(f'node {CMI}/render_chunk.js {CMI}/teacher_{n}.html {FT}/{k}/{n}_ 0 1 && cp {FT}/{k}/{n}_/00000.png {FT}/{k}/{n}.png')
    main(V)
