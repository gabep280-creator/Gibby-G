"""Sunday 2026-12-27: Standard, Skit, Say This Not That (voicemail greeting), Do the Math, 3 Ways."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib; FR=importlib.import_module('2026_12_25_friday').V   # shared per-style css
V={}; SH=dict(share='share20'); D='2026-12-27_'
def lv(key):   # voice level per frame: mouth and waveform movement
    a=np.frombuffer(subprocess.run(f'ffmpeg -v error -i {FT}/{key}/raw.mov -ac 1 -ar 48000 -f s16le -',shell=True,capture_output=True).stdout,np.int16)/32768
    r=[float(np.sqrt((a[i:i+1600]**2).mean())) for i in range(0,len(a)-1600,1600)]; m=np.percentile(r,95); return 'const LV='+json.dumps([round(min(1,max(0,x/m-.08)),2) for x in r])+';'

# ---- 1. STANDARD ---- graphics right after "Travel advisors."
V['u1']=dict(SH,out=D+'TravelAdvisors_BalconyUpgrade',base='face',F=1.25,speech=17.25,fix={1:'advisors.','one,':'one'},zones=[[0,1478],[1.55,1050]],end=('Same client.<br>Bigger booking.',TRUST),
 css='''#cab{left:110px;top:330px;width:860px}.row{background:#fff;border-radius:34px;padding:30px 36px;margin-bottom:28px;display:flex;align-items:center;gap:30px;box-shadow:0 18px 44px rgba(0,0,0,.4);color:#101521}.row .ic{font-size:104px;line-height:1}.row b{display:block;font-size:60px;font-weight:900;letter-spacing:-1px;line-height:1.1}.row small{font-size:32px;font-weight:800;color:#6b7380;letter-spacing:2px}
#say{left:90px;top:300px;width:900px;background:#fff;color:#101521;border-radius:40px;padding:40px 46px;box-sizing:border-box;box-shadow:0 22px 60px rgba(0,0,0,.45)}#say small{display:block;font-size:32px;font-weight:900;letter-spacing:4px;color:#1FB35B;margin-bottom:16px}#say div{font-size:72px;font-weight:900;line-height:1.14;letter-spacing:-1px}#say span{color:#0072BC}''',
 html=f'''<div id="cab" class="abs"><div class="row" id="r1"><div class="ic">🛳️</div><div><small>YOUR CRUISE CLIENT</small><b>Booked the trip</b></div></div><div class="row" id="r2"><div class="ic">🚪</div><div><small>THEIR ROOM</small><b>Inside cabin</b></div></div></div>
{hero('h1','🌅','Give them a','reason to upgrade')}<div id="say" class="abs"><small>💬 SAY THIS</small><div>"Upgrade to a<br><span>balcony</span> this week"</div></div>{cert('c1','dining','left:240px;top:680px;width:600px')}
{hero('h3','📈','Same client.','Bigger booking.')}{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}''',
 js='''show("cab",t,1.25,4.2);show("r1",t,1.35,40,"left");show("r2",t,2.5,40,"left");show("h1",t,4.2,5.72);show("say",t,5.72,10);show("c1",t,7.5,10,"pop",-3);count("c1a",t,7.65,100);
 show("h3",t,10,12.42);show("wm",t,12.42,14.1,"pop");show("h4",t,14.1,17.35);show("stat",t,14.3,17.35);count("num",t,14.4,35,"")''',
 sfx=[('whoosh',1.25),('pop',2.45),('whoosh',4.15),('whoosh',5.65),('pop',7.45),('ding',8.25),('whoosh',9.95),('whoosh',12.35),('whoosh',14.05)])
# Sun 1 v2 (Gabe's note): "Same client, bigger booking." cut out (2.3 s, 9.935-12.225 of u1/raw.mov), certificate straight to the logo, new end card
# plus the line the take join swallowed, voiced to Gabe's wording: "Give your client a reason to upgrade." (2026_12_27_sun1_insert_line.py, +1.58 s)
V['u1b']=dict(V['u1'],speech=16.5,end=('Better trip.<br>Bigger booking.',TRUST),html=V['u1']['html'].replace(hero('h3','📈','Same client.','Bigger booking.'),'').replace('Give them a<','Give your client a<'),
 js='''show("cab",t,1.25,4.15);show("r1",t,1.35,40,"left");show("r2",t,2.5,40,"left");show("h1",t,4.15,6.8);show("say",t,6.8,11.53);show("c1",t,9.08,11.53,"pop",-3);count("c1a",t,9.23,100);
 show("wm",t,11.53,13.38,"pop");show("h4",t,13.38,16.6);show("stat",t,13.58,16.6);count("num",t,13.68,35,"")''',
 sfx=[('whoosh',1.25),('pop',2.45),('whoosh',4.1),('whoosh',6.75),('pop',9.03),('ding',9.83),('whoosh',11.48),('whoosh',13.33)])
# ---- 2. SKIT ----
V['u2']=dict(SH,out=D+'BusinessOwners_ShoppingAround_Skit',base='skit',SW=10.8,F=17.0,speech=22.0,fix={'one,':'one'},zones=[[0,1478],[17.3,1050]],hide=[[0,10.85]],end=('Give them a strong<br>reason to come back.',TRUST),css=FR['f2']['css']+'#sub{text-wrap:balance}',
 html=f'''<div id="bub" class="abs"><small>💬 THE CUSTOMER</small>"I want to get a few<br>more quotes first."</div>{strip('c1','hotel')}<div id="sub"></div>
<div id="lt" class="abs hook" style="text-align:left;width:800px;left:140px;top:1288px;padding:16px 28px"><div class="k">💼 BUSINESS OWNERS</div><div class="h" style="font-size:46px;white-space:nowrap"><i>💬 "I'm shopping around"</i></div></div>
{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}<div id="lbT"></div><div id="lbB"></div>''',
 pre='''const SUBS=[[0,2.4,"You want to get a few more quotes first?"],[2.6,4.6,"Totally fair, and you should."],[4.65,7.4,"But if we're the one you pick this week,"],[7.42,10.7,"you'll get a $500 Hotel Savings Card."]];''',
 js='''const s=SUBS.find(x=>t>=x[0]&&t<x[1]);$("sub").textContent=s?s[2]:"";const o=P(t,10.8,.3);$("lbT").style.transform=`translateY(${-o*100}%)`;$("lbB").style.transform=`translateY(${o*100}%)`;
 show("bub",t,.4,4.5,"left");show("c1",t,8.0,10.75,"pop",-2);count("c1a",t,8.15,500);show("lt",t,10.95,17.2);show("wm",t,17.25,19.0,"pop");show("h4",t,19.0,22.1);show("stat",t,19.2,22.1);count("num",t,19.3,35,"")''',
 sfx=[('pop',.35),('pop',7.95),('ding',8.75),('whoosh',10.75),('whoosh',17.1),('whoosh',18.9)])
# ---- 3. SAY THIS, NOT THAT (voicemail greeting) ----
V['u3']=dict(SH,out=D+'InsuranceAgents_VoicemailGreeting_SayThisNotThat',base='pip',speech=20.3,fix={},zones=[[0,1042]],hide=[[3.72,6.15],[9.24,15.45]],end=('Same voicemail.<br>More callbacks.',T35),
 css=FR['f3']['css'].replace('#5b21b6','#8a4b00').replace('rgba(124,58,237,.16)','rgba(245,158,11,.22)')+'''#good{font-size:42px}#good #gt{display:block;width:700px}#wv{left:34px;top:130px;width:832px;height:150px;box-sizing:border-box;background:#101a2b;border-radius:24px;display:flex;align-items:center;gap:7px;padding:0 28px}
#pb{width:84px;height:84px;border-radius:50%;background:#1FB35B;color:#fff;font-size:40px;display:flex;align-items:center;justify-content:center;margin-right:16px;flex:none}#wv i{flex:1;border-radius:9px;background:#3BAEFF}#tm{color:#cfd8e6;font-size:32px;font-weight:800;margin-left:16px;width:84px;text-align:right}
#ms{left:34px;top:330px;width:832px;box-sizing:border-box;background:#f3f5f9;border-left:8px solid #d92d20;border-radius:12px;padding:26px 30px;font-size:46px;font-weight:800;line-height:1.25;color:#1d2330}#ms small{display:block;font-size:27px;color:#d92d20;font-weight:900;letter-spacing:2px;margin-bottom:6px}''',
 html=f'''<div id="lab" class="abs"><span>🛡️ INSURANCE AGENTS · VOICEMAIL</span></div>
<div id="mail" class="abs"><div id="mh"><b>📞 Your voicemail greeting</b></div><div id="wv" class="abs"><div id="pb">▶</div>{'<i></i>'*30}<div id="tm">0:00</div></div>
<div id="ms" class="abs"><small>MISSED CALL</small>Someone wants insurance quotes. This is what they hear:</div>
<div id="bad" class="abs rep"><small>THEY HEAR</small><span id="bt"></span></div><div id="x" class="abs">✕</div><div id="dn" class="abs tag" style="top:560px;background:#fdecec;color:#c62828">✕ DON'T USE THIS</div>
<div id="good" class="abs rep"><small>THEY HEAR</small><span id="gt"></span></div><div id="ok" class="abs tag" style="top:660px;background:#e7f8ee;color:#127a3e">✓ USE THIS</div></div>
<div id="pay" class="abs">Same voicemail.<br><span>More callbacks.</span></div>{cert('c1','dining','left:470px;top:590px')}{WM.replace('class="abs wm"','class="abs wm" style="top:430px"')}''',
 pre='''const BW=[["Leave",3.82,3.96],["a",3.96,4.12],["message",4.12,4.44],["and",4.44,4.74],["we'll",4.74,4.96],["get",4.96,5.06],["back",5.06,5.28],["to",5.28,5.5],["you.",5.5,5.78]],GW=[["Leave",9.34,9.64],["your",9.64,9.84],["name",9.84,10.06],["and",10.06,10.24],["number",10.24,10.48],["for",10.48,10.76],["insurance",10.76,11.22],["quotes,",11.22,11.62],["and",11.62,12.2],["you'll",12.2,12.38],["get",12.38,12.48],["a",12.48,12.58],["$100",12.58,13],["Dining",13,13.62],["Certificate",13.62,14.24],["when",14.24,14.68],["we",14.68,14.86],["talk.",14.86,15.18]];''',
 js='''show("lab",t,.2,18.7);show("mail",t,.3,15.5);$("wv").style.opacity=1;show("ms",t,1.3,3.72,"left");
 const on=t>=3.75&&t<5.85||t>=9.27&&t<15.3,p0=t<8?3.75:9.27,len=t<8?2.1:6.0,pr=on?(t-p0)/len:(t>=5.85&&t<8||t>=15.3?1:0);$("pb").textContent=on?"❚❚":"▶";$("tm").textContent="0:0"+Math.max(0,Math.floor(pr*len));
 [...document.querySelectorAll("#wv i")].forEach((e,i)=>{const b=.22+.5*Math.abs(Math.sin(i*1.7)*Math.cos(i*.63)),l=on?(LV[Math.round(t*30)]||0):0;e.style.height=(b+(on?l*.5*Math.abs(Math.sin(i*2.3+t*14)):0))*100+"px";e.style.background=i/30<pr?"#3BAEFF":"#4a5a75"});
 show("bad",t,3.72,8.9,"none");$("bt").innerHTML=esc(typed(BW,t));$("bt").style.cssText=`background:linear-gradient(#e5322d,#e5322d) no-repeat 0 55%/${P(t,6.0,.3)*100}% 6px`;
 if(t>5.95&&t<6.35)$("bad").style.transform=`translateX(${Math.sin(t*90)*9}px)`;show("x",t,6.0,8.9,"pop");show("dn",t,6.1,8.9);
 show("good",t,8.95,40,"none");$("gt").innerHTML=esc(typed(GW,t)).replace(/\\$1?0?0?0?( Dining| D[a-z]*)?( C[a-z]*)?/,m=>"<b>"+m+"</b>").replace("</b> w","</b><br>w");show("ok",t,15.2,40,"pop");
 show("pay",t,15.5,18.7);show("c1",t,15.8,18.7,"pop",4);count("c1a",t,15.9,100);show("wm",t,18.7,20.35,"pop")''',
 sfx=[('whoosh',.25),('pop',1.25),('click',3.7),('buzz',6.0),('whoosh',8.85),('click',9.2),('ding',15.2),('whoosh',15.45),('whoosh',18.65)])
# ---- 4. DO THE MATH ----
toon=open(CMI+'/cartoon.svg').read(); CH=lambda i,x,y,z,s,c='',e='':f'<div id="{i}" class="ch {c}" style="left:{x}px;top:{y}px;font-size:{z}px;{e}">{s}</div>'
LN=lambda i,y:f'<div id="{i}" class="ch" style="left:76px;top:{y}px;width:860px;height:8px;background:#f4f1e8;border-radius:4px"></div>'
V['u4']=dict(SH,maxc=15,out=D+'TaxPros_EmptyFebruarySlots_DoTheMath',base='teacher',speech=25.75,fix={0:'Tax',15:'a'},zones=[[0,1500],[2.3,1478,24,610]],end=('Fill your empty<br>February slots.',T35),css=FR['f4']['css'],
 html=f'''<div id="t0" class="ch" style="left:0;width:1080px;text-align:center;top:278px;font-size:78px;line-height:1.08">TAX PROS:<br>LET'S DO THE MATH</div>
<div id="cl"><div id="bd"></div><div id="fl"></div><div class="ch" style="left:250px;top:180px;font-size:62px;color:#ffd86b">TAX PROS: DO THE MATH</div>
<div id="g1">{CH('k1',80,300,82,'10 empty appointment slots')}{CH('k2',80,408,60,'(early February)','','opacity:.85')}{CH('k3',80,500,104,'× $300 a return')}{LN('k7',630)}{CH('k4',84,665,124,'= $3,000','r')}{CH('k5',84,815,70,"you're never getting back",'r')}
<svg style="position:absolute;left:50px;top:645px" width="560" height="170"><ellipse id="ring" cx="265" cy="85" rx="245" ry="74" fill="none" stroke="#ff6b5e" stroke-width="8" stroke-dasharray="1200" transform="rotate(-1.5 265 85)"/></svg></div>
<div id="g2">{CH('f1',80,300,100,'Fill them with')}{cert('c1','hotel','left:80px;top:440px;width:560px')}{CH('f2',80,700,78,'for tax clients who')}{CH('f3',80,795,78,'book those slots ✓','g')}</div>
<div id="g3">{CH('m1',80,305,86,'10 → 100 → 100,000')}{CH('m2',80,435,78,'certificates for your clients')}{LN('m3',555)}{CH('m4',80,590,84,'you still pay only')}{CH('m5',80,700,68,'the membership fee ✓','','color:#7be38f;border:6px solid #7be38f;border-radius:18px;padding:4px 26px')}</div>{toon}</div>''',
 js='''chalk("t0",t,.2,1.5);$("cl").style.visibility=t>=2.3?"visible":"hidden";if(t>=2.3){
 chalk("k1",t,2.4,1.5);chalk("k2",t,4.2,.9);chalk("k3",t,5.95,1.2);chalk("k7",t,7.5,.25);chalk("k4",t,8.05,.8);$("ring").style.strokeDashoffset=1200*(1-oc(P(t,8.95,.6)));chalk("k5",t,9.4,1.2);
 $("g1").style.opacity=1-P(t,11.25,.15);chalk("f1",t,11.4,.6);show("c1",t,11.95,17.4,"pop",-3);count("c1a",t,12.1,100);chalk("f2",t,14.1,1.2);chalk("f3",t,15.7,.9);
 $("g2").style.opacity=1-P(t,17.3,.15);chalk("m1",t,17.5,2.8);chalk("m2",t,20.5,1.5);chalk("m3",t,22.3,.3);chalk("m4",t,22.7,1.2);chalk("m5",t,24.3,.9);
 const l=LV[Math.min(LV.length-1,Math.round(t*30))]||0;$("mouth").setAttribute("d",`M258 336 Q280 ${340+l*34} 302 336 Z`);const b=(t%3.1)<.12?.12:1;for(const e of["eL","eR"])$(e).setAttribute("ry",14*b);
 $("arm").setAttribute("transform",`rotate(${Math.sin(t*2.6)*3+Math.sin(t*7)*1.2} 190 450)`);$("toon").style.transform=`translateY(${Math.sin(t*2)*3}px)`}''',
 sfx=[('chalk',.3),('chalk',.9),('whoosh',2.3),('chalk',2.5),('chalk',3.3),('chalk',4.3),('chalk',6.05),('chalk',8.15),('thud',8.95),('chalk',9.5),('chalk',11.5),('pop',11.9),('ding',12.7),('chalk',14.2),('chalk',15.8),('chalk',17.6),('chalk',19),('chalk',20.6),('chalk',22.8),('chalk',24.4)])
# ---- 5. 3 WAYS ----
N=lambda i,h:f'<div id="n{i}" class="abs num">{i}</div><div id="w{i}" class="abs way">{h}</div>'
V['u5']=dict(SH,out=D+'BusinessOwners_EarnMoreFromCustomers_3Ways',base='face',F=22.45,speech=29.05,fix={39:'12-month',40:None},zones=[[0,1478],[22.7,1050]],end=('Earn more from customers<br>you already have.',T35),css=FR['f5']['css'],
 html=f'''<div id="hk" class="abs hook"><div class="k">💼 BUSINESS OWNERS</div><div class="h">3 ways to earn more from<br><span>customers you already have</span></div></div>
<div id="prog" class="abs"><div id="p1">1/3</div><div id="p2">2/3</div><div id="p3">3/3</div></div>{N(1,'Add a second<br>service today')}{N(2,'Renew early')}{N(3,'Sign a 12-month<br>agreement')}
{strip('c1','dining')}{strip('c2','hotel')}<div id="c3" class="abs cert strip mexico"><div class="nm" style="font-size:50px;margin:0">🌴 4-Night Mexico<br>Getaway Certificate</div></div>
{WM}{hero('h4','🤝','Trusted by','18,000+ businesses')}<div id="stat" class="abs stat"><div class="k">TRUSTED BY</div><div class="n" id="num">0</div><div class="s">businesses for over 20 years</div></div>''',
 js='''show("hk",t,1.0,5.85);show("prog",t,5.9,22.45,"none");[5.9,11.0,16.0].forEach((a,i)=>$("p"+(i+1)).className=t>=a?"on":"");
 show("n1",t,5.95,10.95,"left");show("w1",t,6.5,10.95,"right");show("c1",t,8.6,10.95,"pop",-2);count("c1a",t,8.7,100);
 show("n2",t,11.05,15.95,"left");show("w2",t,11.75,15.95,"right");show("c2",t,13.4,15.95,"pop",-2);count("c2a",t,13.5,500);
 show("n3",t,16.05,22.45,"left");show("w3",t,16.75,22.45,"right");show("c3",t,19.45,22.45,"pop",-2);
 show("wm",t,22.55,24.1,"pop");show("h4",t,24.1,29.15);show("stat",t,24.9,29.15);count("num",t,25.0,18000,"","+")''',
 sfx=[('whoosh',.95),('thud',5.9),('pop',8.55),('ding',9.35),('thud',11.0),('pop',13.35),('ding',14.2),('thud',16.0),('pop',19.4),('whoosh',22.5),('whoosh',24.05)])
if __name__=='__main__':
    k=sys.argv[2]
    if k in('u3','u4'): V[k]['pre']=V[k].get('pre','')+lv(k)
    if k=='u4' and sys.argv[1]=='build':
        for n in('wall','desk'): run(f'node {CMI}/render_chunk.js {CMI}/teacher_{n}.html {FT}/u4/{n}_ 0 1 && cp {FT}/u4/{n}_/00000.png {FT}/u4/{n}.png')
    main(V)
