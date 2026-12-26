"""Friday 2026-12-25: one video per style. Copy an entry as the starting template for that style."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from lib import *
V={}
# ---- 1. STANDARD (Signature) ----
V['f1']=dict(css='''.cal{display:inline-block;width:250px;height:225px;border-radius:34px;background:#fff;overflow:hidden;vertical-align:bottom}.cal i{display:block;font-style:normal;background:#d92d20;color:#fff;font-size:40px;font-weight:900;letter-spacing:2px;padding:14px 0;line-height:1.1}.cal b{display:block;font-size:138px;font-weight:900;line-height:1.08;color:#101521}''',share='share18',out='2026-12-25_TaxProfessionals_FirstOneTheyBook',base='face',F=5.6,speech=22.25,
 fix={0:'Tax'},zones=[[0,1478],[5.65,1050]],end=('Earlier bookings.<br>Calmer April.',T35),
 html=f'''<div id="hk" class="abs hook"><div class="k">🧾 TAX PROS</div><div class="h">Your tax clients start thinking<br>about taxes in <span>January</span></div></div>
{hero('h1','🥇','Be the first one','they book')}{hero('h2','<div class="cal"><i>JANUARY</i><b>1</b></div>','Book your appointment','in January','<div class="pill">BOOK IN JANUARY</div>')}
{cert('c1','dining','left:260px;top:1200px')}{hero('h3','🌤️','Earlier bookings.','Calmer April.')}{WM}
{hero('h4','🤝','Trusted by','18,000+ businesses')}<div id="stat" class="abs stat"><div class="k">TRUSTED BY</div><div class="n" id="num">0</div><div class="s">businesses for over 20 years</div></div>''',
 js='''show("hk",t,1.35,5.55);show("h1",t,5.65,7.71);show("h2",t,7.71,12.36);show("c1",t,9.66,12.36,"pop",-3);count("c1a",t,9.76,100);
 show("h3",t,12.36,15.36);show("wm",t,15.36,17.06,"pop");show("h4",t,17.06,22.3);show("stat",t,17.46,22.3);count("num",t,17.66,18000,"","+")''',
 sfx=[('whoosh',1.25),('whoosh',5.5),('whoosh',7.05),('pop',9.61),('ding',10.36),('whoosh',12.26),('whoosh',15.16),('whoosh',16.96)])
# Fri 1 v2: new script dubbed in Gabe's own voice; face for "Tax pros." only, then graphics
def f1b():
    import json; T=json.load(open(f'{FT}/f1b/lines.json'))  # line starts/ends + word cues written by the dub step
    a,b,c,d,e,f=[T[k][0] for k in 'abcdef']; q=T['cue']; end=T['f'][1]
    return dict(share='share18',out='2026-12-25_TaxProfessionals_BookOnThisCall',base='face',F=T['cut'],speech=round(end+.45,2),fix={},zones=[[0,1478],[T['cut']+.05,1050]],
 end=('Same fee.<br>More booked calls.',T35),
 css='''#calls{left:110px;top:300px;width:860px}.row{background:#fff;border-radius:34px;padding:26px 34px;margin-bottom:26px;display:flex;align-items:center;gap:28px;box-shadow:0 18px 44px rgba(0,0,0,.4);color:#101521}
.row .ic{font-size:84px;line-height:1}.row b{display:block;font-size:58px;font-weight:900;letter-spacing:-1px;line-height:1.1}.row small{font-size:32px;font-weight:700;color:#6b7380}.row.bad{background:#d92d20;color:#fff}.row.bad small{color:#ffd9d5}
#say{left:90px;top:290px;width:900px;background:#fff;color:#101521;border-radius:40px;padding:40px 46px;box-sizing:border-box;box-shadow:0 22px 60px rgba(0,0,0,.45)}#say small{display:block;font-size:32px;font-weight:900;letter-spacing:4px;color:#1FB35B;margin-bottom:16px}
#say div{font-size:66px;font-weight:900;line-height:1.14;letter-spacing:-1px}#say span{color:#5b3fe0}''',
 html=f'''<div id="calls" class="abs" style="background:none;box-shadow:none">
<div class="row" id="r1"><div class="ic">📞</div><div><small>INCOMING CALL</small><b>People call</b></div></div>
<div class="row" id="r2"><div class="ic">💬</div><div><small>FIRST QUESTION</small><b>"What's your price?"</b></div></div>
<div class="row bad" id="r3"><div class="ic">❌</div><div><small>CALL ENDED</small><b>Never booked</b></div></div></div>
{hero('h1','🎁','Give them a reason to book','before they hang up')}
<div id="say" class="abs"><small>📞 SAY THIS</small><div>"Book your appointment <span>on this call</span>"</div></div>{cert('c1','hotel','left:240px;top:640px;width:600px')}
{hero('h3','📈','Same fee.','More booked calls.')}{WM}
{hero('h4','🤝','Trusted by','18,000+ businesses')}<div id="stat" class="abs stat"><div class="k">TRUSTED BY</div><div class="n" id="num">0</div><div class="s">businesses for over 20 years</div></div>''',
 js=f'''show("calls",t,{a-.1},{b-.12});show("r1",t,{q['call']-.05},{b+9},"left");show("r2",t,{q['ask']-.05},{b+9},"left");show("r3",t,{q['never']-.05},{b+9},"pop");
 show("h1",t,{b-.12},{c-.12});show("say",t,{c-.12},{d-.12});show("c1",t,{q['get']},{d-.12},"pop",-3);count("c1a",t,{q['get']+.12},100);
 show("h3",t,{d-.12},{e-.12});show("wm",t,{e-.12},{f-.12},"pop");show("h4",t,{f-.12},{end+.45});show("stat",t,{q['num']-.1},{end+.45});count("num",t,{q['num']},18000,"","+")''',
 sfx=[('whoosh',T['cut']),('pop',q['ask']-.05),('buzz',q['never']),('whoosh',b-.15),('whoosh',c-.15),('pop',q['get']),('ding',q['get']+.7),('whoosh',d-.15),('whoosh',e-.15),('whoosh',f-.15)])
if os.path.exists(f'{FT}/f1b/lines.json'): V['f1b']=f1b()
# ---- 2. SKIT ----
V['f2']=dict(share='share18',out='2026-12-25_InsuranceAgents_HappyWithMyAgent_Skit',base='skit',SW=12.1,punch=(59/30,142/30),F=16.85,speech=21.75,
 fix={0:"You're",'one,':'one'},zones=[[0,1478],[17.3,1050]],hide=[[0,12.18]],end=('Give them a reason<br>to compare.',TRUST),
 css='''#lbT,#lbB{position:absolute;left:0;width:1080px;height:120px;background:#000;z-index:40}#lbT{top:0}#lbB{bottom:0}
#bub{left:44px;top:275px;max-width:640px;background:#fff;color:#1d2330;border-radius:34px;padding:24px 32px;font-size:44px;font-weight:800;line-height:1.2;box-shadow:0 14px 36px rgba(0,0,0,.4)}
#bub:after{content:"";position:absolute;left:-22px;bottom:26px;border:22px solid transparent;border-right-color:#fff;border-left:0}#bub small{display:block;font-size:26px;letter-spacing:3px;color:#8a93a3;margin-bottom:6px}
#sub{position:absolute;left:70px;width:940px;top:1462px;text-align:center;color:#fff;font-size:48px;font-weight:700;line-height:1.22;text-shadow:0 3px 10px rgba(0,0,0,.9),0 0 3px #000}''',
 html=f'''<div id="bub" class="abs"><small>💬 THE CLIENT</small>"I'm happy with my current agent."</div>{strip('c1','dining')}<div id="sub"></div>
<div id="lt" class="abs hook" style="text-align:left;width:800px;left:140px;top:1288px;padding:16px 28px"><div class="k">🛡️ INSURANCE AGENTS</div><div class="h" style="font-size:44px"><i>😌 "Happy with my agent"</i></div></div>
{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}<div id="lbT"></div><div id="lbB"></div>''',
 pre='''const SUBS=[[0,1.95,"You're happy with your current agent?"],[1.98,4.6,"That's great, I'm not asking you to switch today."],[4.7,7.05,"Just let me run some insurance quotes for you."],[7.08,9.2,"Come in for a quote review this week,"],[9.2,11.95,"and you'll get a $100 dining certificate."]];''',
 js='''const s=SUBS.find(x=>t>=x[0]&&t<x[1]);$("sub").textContent=s?s[2]:"";const o=P(t,12.1,.3);$("lbT").style.transform=`translateY(${-o*100}%)`;$("lbB").style.transform=`translateY(${o*100}%)`;
 show("bub",t,.4,4.3,"left");show("c1",t,9.6,11.95,"pop",-2);count("c1a",t,9.75,100);show("lt",t,12.2,17.2);show("wm",t,17.25,18.6,"pop");show("h4",t,18.6,21.8);show("stat",t,18.9,21.8);count("num",t,19,35,"")''',
 sfx=[('pop',.35),('pop',9.55),('ding',10.35),('whoosh',12.05),('whoosh',16.8),('whoosh',18.5)])
# ---- 3. SAY THIS, NOT THAT (email) ----
BAD=(7.06,8.66); GOOD=(11.7,18.02)
V['f3']=dict(share='share18',out='2026-12-25_BusinessOwners_IllThinkAboutIt_SayThisNotThat',base='pip',speech=23.85,
 fix={0:'Business','Creative':('Creative',22.45)},zones=[[0,1042]],hide=[[7.0,8.8],[11.6,18.1]],typing=[BAD,GOOD],end=('Same price. A stronger<br>reason to decide.',T35),
 css='''#lab{left:0;width:1080px;top:64px;text-align:center}#lab span{display:inline-block;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.18);color:#e8edf5;font-size:33px;font-weight:900;letter-spacing:4px;border-radius:999px;padding:14px 30px}
#bug{top:20px;left:24px;transform:scale(.86)}#lab{top:124px}
#mail{left:90px;top:225px;width:900px;height:785px;background:#fff;border-radius:36px;box-shadow:0 30px 80px rgba(0,0,0,.5);overflow:hidden}
#mh{background:#eef1f6;padding:22px 34px;font-size:30px;font-weight:800;color:#4a5568;border-bottom:2px solid #dde3ec}#mh b{color:#101521;font-weight:900}
#in{left:34px;top:142px;width:832px;box-sizing:border-box;background:#f3f5f9;border-left:8px solid #b6c0cf;border-radius:12px;padding:20px 26px;font-size:38px;font-weight:700;line-height:1.25;color:#1d2330}#in small{display:block;font-size:25px;color:#8a93a3;font-weight:800;margin-bottom:4px}
.rep{left:34px;top:330px;width:832px;box-sizing:border-box;border:3px solid #3BAEFF;border-radius:18px;padding:20px 28px;font-size:44px;font-weight:800;line-height:1.28;color:#101521;background:#fff}.rep small{display:block;font-size:25px;color:#8a93a3;font-weight:800;margin-bottom:4px}
.rep b{font-weight:900;color:#5b21b6;background:rgba(124,58,237,.16);border-radius:8px;padding:0 6px}
#x{left:760px;top:290px;width:120px;height:120px;border-radius:50%;background:#e5322d;color:#fff;font-size:82px;font-weight:900;display:flex;align-items:center;justify-content:center}
.tag{left:34px;font-size:34px;font-weight:900;letter-spacing:3px;border-radius:999px;padding:14px 28px}
#pay{left:70px;top:330px;width:560px;background:#fff;border-radius:34px;padding:34px;box-sizing:border-box;font-size:56px;font-weight:900;line-height:1.12;color:#1d2330;box-shadow:0 24px 60px rgba(0,0,0,.45)}#pay span{color:#1FB35B}''',
 html=f'''<div id="lab" class="abs"><span>💼 BUSINESS OWNERS · CUSTOMER EMAILS</span></div>
<div id="mail" class="abs"><div id="mh"><b>✉️ Customer</b> &nbsp;·&nbsp; Re: Your quote</div><div id="in" class="abs"><small>CUSTOMER WROTE</small>I'll think about it and get back to you.</div>
<div id="bad" class="abs rep"><small>YOUR REPLY</small><span id="bt"></span></div><div id="x" class="abs">✕</div><div id="dn" class="abs tag" style="top:510px;background:#fdecec;color:#c62828">✕ DON'T SEND THIS</div>
<div id="good" class="abs rep"><small>YOUR REPLY</small><span id="gt"></span></div><div id="ok" class="abs tag" style="top:670px;background:#e7f8ee;color:#127a3e">✓ SEND THIS</div><div id="dl" class="abs" style="right:40px;top:690px;font-size:28px;font-weight:800;color:#8a93a3">Delivered</div></div>
<div id="pay" class="abs">Same price.<br><span>A stronger reason to decide.</span></div>{cert('c1','hotel','left:470px;top:650px')}{WM.replace('class="abs wm"','class="abs wm" style="top:430px"')}''',
 pre='const BW=[["No",7.06,7.28],["problem,",7.28,7.7],["take",7.98,8.16],["your",8.16,8.32],["time.",8.32,8.66]],GW=[["Take",11.7,11.92],["your",11.92,12.08],["time,",12.08,12.44],["and",12.44,12.96],["if",12.96,13.32],["you",13.32,13.46],["sign",13.46,13.82],["by",13.82,14.12],["Friday,",14.12,14.68],["you\'ll",15.24,15.42],["get",15.42,15.52],["a",15.52,15.66],["$500",15.66,16.12],["hotel",16.12,16.94],["savings",16.94,17.46],["card.",17.46,18.02]];',
 js='''show("lab",t,.2,22.3);show("mail",t,.3,18.3);show("in",t,2.75,40,"left");
 show("bad",t,6.95,9.3,"none");$("bt").innerHTML=esc(typed(BW,t))+(t<8.66&&Math.floor(t*3)%2?"|":"");$("bt").style.cssText=`background:linear-gradient(#e5322d,#e5322d) no-repeat 0 55%/${P(t,8.75,.3)*100}% 6px`;
 if(t>8.7&&t<9.1)$("bad").style.transform=`translateX(${Math.sin(t*90)*9}px)`;show("x",t,8.75,9.3,"pop");show("dn",t,8.85,9.3);
 show("good",t,9.5,40,"none");$("gt").innerHTML=esc(typed(GW,t)).replace(/\\$[\\s\\S]*$/,m=>"<b>"+m+"</b>")+(t<18.02&&Math.floor(t*3)%2?"|":"");show("ok",t,18.02,40,"pop");show("dl",t,18.1,40,"none");
 show("pay",t,18.45,22.35);show("c1",t,18.8,22.35,"pop",5);count("c1a",t,18.9,500);show("wm",t,22.35,23.9,"pop")''',
 sfx=[('whoosh',.2),('pop',2.7),('buzz',8.75),('whoosh',9.4),('ding',18.1),('whoosh',18.4),('whoosh',22.3)])
# ---- 4. DO THE MATH ----
toon=open(CMI+'/cartoon.svg').read()
V['f4']=dict(maxc=15,share='share18',out='2026-12-25_MarketingAgencies_AClientWhoStays_DoTheMath',base='teacher',speech=26.4,
 fix={0:'Marketing','agencies.':'agencies,'},zones=[[0,1500],[2.65,1478,24,610]],end=('Better results.<br>A client who stays.',TRUST),
 css='''#cl{position:absolute;inset:0;background:#e4d3b2}#bd{position:absolute;left:-30px;top:120px;width:1140px;height:1300px;background:#24372d;border:26px solid #9a6a3a;box-sizing:border-box;box-shadow:inset 0 0 120px rgba(0,0,0,.5)}
#fl{position:absolute;left:0;top:1420px;width:1080px;height:500px;background:#c7a070}.r{color:#ff6b5e}.g{color:#7be38f}#bug{z-index:46}''',
 html=f'''<div id="t0" class="ch" style="left:0;width:1080px;text-align:center;top:285px;font-size:66px">AGENCIES: LET'S DO THE MATH</div>
<div id="cl"><div id="bd"></div><div id="fl"></div><div class="ch" style="left:260px;top:182px;font-size:62px;color:#ffd86b">AGENCIES: LET'S DO THE MATH</div>
<div id="g1"><div id="k1" class="ch" style="left:80px;top:300px;font-size:104px">$2,000 a month client</div><div id="k2" class="ch r" style="left:80px;top:425px;font-size:74px">leaves: ads aren't converting</div>
<div id="k3" class="ch" style="left:76px;top:530px;width:860px;height:8px;background:#f4f1e8;border-radius:4px"></div><div id="k4" class="ch r" style="left:84px;top:580px;font-size:94px">= $24,000 a year GONE</div>
<svg style="position:absolute;left:30px;top:540px" width="1020" height="180"><ellipse id="ring" cx="505" cy="90" rx="490" ry="80" fill="none" stroke="#ff6b5e" stroke-width="8" stroke-dasharray="2100" transform="rotate(-1.5 505 90)"/></svg>
<div id="k5" class="ch" style="left:80px;top:745px;font-size:56px;opacity:.75">— instead, in their ads —</div>{cert('c1','dining','left:76px;top:850px;width:500px')}<div id="k6" class="ch g" style="left:80px;top:1130px;font-size:76px">Leads get a<br>reason to act ✓</div></div>
<div id="g2"><div id="m1" class="ch g" style="left:80px;top:300px;font-size:112px">Better results ✓</div><div id="m2" class="ch g" style="left:80px;top:440px;font-size:112px">A client who stays ✓</div>
<div id="m3" class="ch" style="left:76px;top:590px;width:860px;height:8px;background:#f4f1e8;border-radius:4px"></div><div id="m4" class="ch" style="left:80px;top:615px;font-size:84px">1 account = all your clients</div><div id="m5" class="ch" style="left:80px;top:735px;font-size:66px;color:#ffd86b;border:6px solid #ffd86b;border-radius:18px;padding:4px 26px">White label available ✓</div></div>{toon}</div>''',
 js='''chalk("t0",t,.3,1.6);$("cl").style.visibility=t>=2.65?"visible":"hidden";if(t>=2.65){
 chalk("k1",t,3.9,1.2);chalk("k2",t,5.6,1.6);chalk("k3",t,9.3,.3);chalk("k4",t,9.7,1.6);$("ring").style.strokeDashoffset=2100*(1-oc(P(t,11.9,.7)));chalk("k5",t,13.05,.5);show("c1",t,13.45,18.8,"pop",-3);count("c1a",t,13.5,100);chalk("k6",t,16.1,1.2);
 $("g1").style.opacity=1-P(t,18.7,.15);chalk("m1",t,18.85,.6);chalk("m2",t,20.05,.9);chalk("m3",t,22,.3);chalk("m4",t,22.15,1.3);chalk("m5",t,24.6,.9);
 const l=LV[Math.min(LV.length-1,Math.round(t*30))]||0;$("mouth").setAttribute("d",`M258 336 Q280 ${340+l*34} 302 336 Z`);const b=(t%3.1)<.12?.12:1;for(const e of["eL","eR"])$(e).setAttribute("ry",14*b);
 $("arm").setAttribute("transform",`rotate(${Math.sin(t*2.6)*3+Math.sin(t*7)*1.2} 190 450)`);$("toon").style.transform=`translateY(${Math.sin(t*2)*3}px)`}''',
 sfx=[('chalk',.4),('chalk',1.0),('whoosh',2.65),('chalk',4.0),('chalk',5.7),('chalk',9.8),('thud',11.9),('pop',13.4),('ding',14.1),('chalk',16.2),('chalk',18.9),('chalk',20.1),('chalk',22.3),('chalk',24.7)])
# ---- 5. 3 WAYS ----
N=lambda i,h:f'<div id="n{i}" class="abs num">{i}</div><div id="w{i}" class="abs way">{h}</div>'
V['f5']=dict(share='share18',out='2026-12-25_TravelAdvisors_RepeatClients_3Ways',base='face',F=28.05,speech=31.3,
 fix={1:'Advisors,',2:'here','1.':'One,','2.':'Two,','3.':'Three,','2':'two','1':'one','Dining':'dining','Certificate.':'certificate.','Creative':('Creative',26.7)},
 zones=[[0,1478],[28.1,1050]],end=('One-time travelers.<br>Repeat clients.',TRUST),
 css='''#prog{left:0;width:1080px;top:60px;display:flex;justify-content:center;gap:16px}#prog div{width:150px;height:60px;border-radius:999px;border:3px solid rgba(255,255,255,.55);box-sizing:border-box;background:rgba(0,0,0,.35);color:rgba(255,255,255,.6);font-size:30px;font-weight:900;display:flex;align-items:center;justify-content:center}
#prog .on{background:#0072BC;color:#fff;border-color:#fff}.num{left:44px;top:255px;font-size:270px;font-weight:900;line-height:1;color:#fff;-webkit-text-stroke:14px #0072BC;paint-order:stroke fill;text-shadow:0 14px 34px rgba(0,0,0,.5)}
.way{left:262px;top:215px;width:760px;font-size:64px;font-weight:900;line-height:1.1;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.85),0 0 4px rgba(0,0,0,.7)}
#rec{left:250px;top:170px;width:770px;background:#fff;border-radius:30px;padding:24px 32px;box-sizing:border-box;box-shadow:0 18px 48px rgba(0,0,0,.45)}#rec div{font-size:38px;font-weight:900;color:#101521;padding:9px 0;display:flex;gap:18px;align-items:center}#rec b{background:#1FB35B;color:#fff;border-radius:50%;width:48px;height:48px;display:inline-flex;align-items:center;justify-content:center;font-size:30px}''',
 html=f'''<div id="hk" class="abs hook"><div class="k">🧳 TRAVEL ADVISORS</div><div class="h">3 ways to turn one-time travelers<br>into <span>repeat travel clients</span></div></div>
<div id="prog" class="abs"><div id="p1">1/3</div><div id="p2">2/3</div><div id="p3">3/3</div></div>{N(1,'Book your next trip within 30 days')}{N(2,'Book your anniversary trip')}{N(3,'Bring another couple')}
{strip('c1','dining')}{strip('c2','hotel')}<div id="c3" class="abs cert strip air"><div class="nm" style="font-size:46px;margin:0">✈️ Airfare Plus Hotel<br>for Two Certificate</div></div>
<div id="rec" class="abs"><div id="r1"><b>✓</b>Next trip within 30 days</div><div id="r2"><b>✓</b>Anniversary trip</div><div id="r3"><b>✓</b>Bring another couple</div></div>
<div id="wl" class="abs wm" style="left:200px;width:680px;top:1262px;padding:30px 40px;border-radius:30px"><img src="{BR}/cmi-wordmark.png"></div>{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}''',
 js='''show("hk",t,.95,6.45);show("prog",t,6.5,26.2,"none");[6.5,13.1,19.6].forEach((a,i)=>$("p"+(i+1)).className=t>=a?"on":"");
 show("n1",t,6.55,13.05,"left");show("w1",t,7.4,13.05,"right");show("c1",t,10.95,13.05,"pop",-2);count("c1a",t,11.05,100);
 show("n2",t,13.15,19.5,"left");show("w2",t,14.3,19.5,"right");show("c2",t,16.8,19.5,"pop",-2);count("c2a",t,16.95,500);
 show("n3",t,19.6,26.2,"left");show("w3",t,20.5,26.2,"right");show("c3",t,23.75,26.2,"pop",-2);
 show("rec",t,26.2,28.1,"right");["r1","r2","r3"].forEach((x,i)=>$(x).style.opacity=P(t,26.35+i*.2,.15));show("wl",t,26.65,28.1,"pop");show("h4",t,28.15,31.4);show("stat",t,28.4,31.4);count("num",t,28.5,35,"")''',
 sfx=[('whoosh',.9),('thud',6.5),('pop',10.9),('ding',11.7),('thud',13.1),('pop',16.75),('ding',17.6),('thud',19.55),('pop',23.7),('whoosh',26.15),('whoosh',28.05)])
if __name__=='__main__':
    if sys.argv[2]=='f4':
        d=FT+'/f4'; a=np.frombuffer(subprocess.run(f'ffmpeg -v error -i {d}/raw.mov -ac 1 -ar 48000 -f s16le -',shell=True,capture_output=True).stdout,np.int16)/32768
        r=[float(np.sqrt((a[i:i+1600]**2).mean())) for i in range(0,len(a)-1600,1600)]; m=np.percentile(r,95); V['f4']['pre']='const LV='+json.dumps([round(min(1,max(0,x/m-.08)),2) for x in r])+';'
        if sys.argv[1]=='build':
            for n in('wall','desk'): run(f'node {CMI}/render_chunk.js {CMI}/teacher_{n}.html {d}/{n}_ 0 1 && cp {d}/{n}_/00000.png {d}/{n}.png')
    main(V)
