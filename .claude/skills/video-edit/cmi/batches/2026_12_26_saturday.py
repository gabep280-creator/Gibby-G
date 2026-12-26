"""Saturday 2026-12-26: Standard, Skit, Say This Not That (email), Do the Math, 3 Ways (3 places)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib; FR=importlib.import_module('2026_12_25_friday').V   # shared per-style css
V={}; SH=dict(share='share19'); D='2026-12-26_'

# ---- 1. STANDARD ---- graphics right after the opener (Gabe's note on Fri 1)
V['s1']=dict(SH,out=D+'InsuranceAgents_NewHomeowners',base='face',F=1.3,speech=21.2,fix={36:'35','one,':'one'},zones=[[0,1478],[1.62,1050]],end=('More new homeowners.<br>More policies.',TRUST),
 html=f'''{hero('h1','🏡','Every new<br>homeowner needs','insurance quotes fast')}{hero('h2','📱','Be the agent','they call first')}
{hero('h5','📝','Get your home','insurance quote with us','<div class="pill">GET YOUR QUOTE</div>')}{cert('c1','dining','left:260px;top:1200px')}{hero('h3','🔑','More new homeowners.','More policies.')}{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}''',
 js='''show("h1",t,1.45,5.3);show("h2",t,5.3,7.72);show("h5",t,7.72,12.82);show("c1",t,9.9,12.82,"pop",-3);count("c1a",t,10.1,100);show("h3",t,12.82,16.38);show("wm",t,16.38,18.2,"pop");show("h4",t,18.2,21.3);show("stat",t,18.4,21.3);count("num",t,18.5,35,"")''',
 sfx=[('whoosh',1.35),('whoosh',5.2),('whoosh',7.65),('pop',9.85),('ding',10.7),('whoosh',12.75),('whoosh',16.3),('whoosh',18.1)])
# Sat 1 v2: new script dubbed in Gabe's own voice; face for "Insurance agents." only
def s1b():
    T=json.load(open(f'{FT}/s1b/lines.json')); a,b,c,d,e,f=[T[k][0] for k in 'abcdef']; q=T['cue']; end=T['f'][1]; cut=T['cut']
    return dict(SH,out=D+'InsuranceAgents_BoatsAndRVs',base='face',F=cut,speech=round(end+.45,2),fix={},zones=[[0,1478],[a-.04,1050]],end=('Same clients.<br>More policies.',TRUST),
 css='''#own{left:110px;top:300px;width:860px}.row{background:#fff;border-radius:34px;padding:24px 34px;margin-bottom:26px;display:flex;align-items:center;gap:30px;box-shadow:0 18px 44px rgba(0,0,0,.4);color:#101521}.row .ic{font-size:96px;line-height:1}.row b{display:block;font-size:58px;font-weight:900;letter-spacing:-1px;line-height:1.1}.row small{font-size:32px;font-weight:800;color:#1a9a4c}.row.q small{color:#d92d20}
#say{left:90px;top:290px;width:900px;background:#fff;color:#101521;border-radius:40px;padding:40px 46px;box-sizing:border-box;box-shadow:0 22px 60px rgba(0,0,0,.45)}#say small{display:block;font-size:32px;font-weight:900;letter-spacing:4px;color:#1FB35B;margin-bottom:16px}#say div{font-size:64px;font-weight:900;line-height:1.14;letter-spacing:-1px}#say span{color:#c26a05}''',
 html=f'''<div id="own" class="abs"><div class="row" id="r1"><div class="ic">🚗</div><div><small>ALREADY INSURED WITH YOU</small><b>Your auto clients</b></div></div>
<div class="row q" id="r2"><div class="ic">🚤</div><div><small>THEY ALSO OWN</small><b>Boats</b></div></div><div class="row q" id="r3"><div class="ic">🚐</div><div><small>THEY ALSO OWN</small><b>RVs</b></div></div></div>
{hero('h1','🙋','Own a boat or RV?','Ask them.')}
<div id="say" class="abs"><small>💬 SAY THIS</small><div>"Get insurance quotes<br>on your <span>boat or RV</span><br>this month"</div></div>{cert('c1','dining','left:240px;top:700px;width:600px')}
{hero('h3','📋','Same clients.','More policies.')}{WM}{hero('h4','🎁','<span>35</span> incentives,','one membership')}{STAT35}''',
 js=f'''show("own",t,{cut},{b-.12});show("r1",t,{cut+.1},{b+9},"left");show("r2",t,{q['boats']-.05},{b+9},"left");show("r3",t,{q['rvs']-.05},{b+9},"left");
 show("h1",t,{b-.12},{c-.12});show("say",t,{c-.12},{d-.12});show("c1",t,{q['get']},{d-.12},"pop",-3);count("c1a",t,{q['get']+.12},100);
 show("h3",t,{d-.12},{e-.12});show("wm",t,{e-.12},{f-.12},"pop");show("h4",t,{f-.12},{end+.45});show("stat",t,{f},{end+.45});count("num",t,{f+.1},35,"")''',
 sfx=[('whoosh',cut),('pop',q['boats']-.05),('pop',q['rvs']-.05),('whoosh',b-.15),('whoosh',c-.15),('pop',q['get']),('ding',q['get']+.7),('whoosh',d-.15),('whoosh',e-.15),('whoosh',f-.15)])
if os.path.exists(f'{FT}/s1b/lines.json'): V['s1b']=s1b()
# ---- 2. SKIT ----
V['s2']=dict(SH,out=D+'TravelAdvisors_CheckWithMySpouse_Skit',base='skit',SW=10.66,F=16.6,speech=20.4,fix={},zones=[[0,1478],[16.9,1050]],hide=[[0,10.72]],end=('Give them a reason<br>to call back.',T35),css=FR['f2']['css']+'#sub{text-wrap:balance}',
 html=f'''<div id="bub" class="abs"><small>💬 THE CLIENT</small>"Let me check<br>with my wife first."</div>{strip('c1','dining')}<div id="sub"></div>
<div id="lt" class="abs hook" style="text-align:left;width:800px;left:140px;top:1288px;padding:16px 28px"><div class="k">✈️ TRAVEL ADVISORS</div><div class="h" style="font-size:42px;white-space:nowrap"><i>💬 "Let me check with my spouse"</i></div></div>
{WM}{hero('h4','⚙️','Set it and','forget it')}<div id="lbT"></div><div id="lbB"></div>''',
 pre='''const SUBS=[[0,1.98,"So you want to check with your wife first?"],[2,4.25,"Of course, talk it over tonight."],[4.27,7.1,"But if you lock in the trip by Friday,"],[7.12,10.55,"you'll get a $100 dining certificate."]];''',
 js='''const s=SUBS.find(x=>t>=x[0]&&t<x[1]);$("sub").textContent=s?s[2]:"";const o=P(t,10.66,.3);$("lbT").style.transform=`translateY(${-o*100}%)`;$("lbB").style.transform=`translateY(${o*100}%)`;
 show("bub",t,.4,4.2,"left");show("c1",t,7.7,10.6,"pop",-2);count("c1a",t,7.85,100);show("lt",t,10.8,16.9);show("wm",t,16.95,18.6,"pop");show("h4",t,18.6,20.5)''',
 sfx=[('pop',.35),('pop',7.65),('ding',8.4),('whoosh',10.6),('whoosh',16.7),('whoosh',18.5)])
# ---- 3. SAY THIS, NOT THAT (email) ----
V['s3']=dict(SH,out=D+'TaxPros_WholeFamilyDiscount_SayThisNotThat',base='pip',speech=24.45,fix={25:'10%',26:None},zones=[[0,1042]],hide=[[8.98,11.37],[13.3,19.73]],typing=[(9.03,10.93),(13.37,19.25)],end=('More returns.<br>Full fees.',TRUST),
 css=FR['f3']['css'].replace('#5b21b6','#0b5563').replace('rgba(124,58,237,.16)','rgba(14,124,134,.18)')+'#dots{left:34px;top:142px;background:#f3f5f9;border-radius:40px;padding:26px 34px;display:flex;gap:16px}#dots i{width:24px;height:24px;border-radius:50%;background:#8a93a3}',
 html=f'''<div id="lab" class="abs"><span>🧾 TAX PROS · TAX CLIENT EMAILS</span></div>
<div id="mail" class="abs"><div id="mh"><b>✉️ Tax client</b> &nbsp;·&nbsp; Re: This year's return</div><div id="in" class="abs"><small>CLIENT WROTE</small>If I bring my whole family, can you give us a discount?</div>
<div id="dots" class="abs"><i></i><i></i><i></i></div><div id="bad" class="abs rep"><small>YOUR REPLY</small><span id="bt"></span></div><div id="x" class="abs">✕</div><div id="dn" class="abs tag" style="top:510px;background:#fdecec;color:#c62828">✕ DON'T SEND THIS</div>
<div id="good" class="abs rep"><small>YOUR REPLY</small><span id="gt"></span></div><div id="ok" class="abs tag" style="top:680px;background:#e7f8ee;color:#127a3e">✓ SEND THIS</div><div id="dl" class="abs" style="right:40px;top:700px;font-size:28px;font-weight:800;color:#8a93a3">Delivered</div></div>
<div id="pay" class="abs">More returns.<br><span>Full fees.</span></div><div id="c1" class="abs cert cruise" style="left:440px;top:600px"><div class="tp">🚢 CERTIFICATE</div><div class="nm">4 Night Cruise<br>Certificate</div></div>{WM.replace('class="abs wm"','class="abs wm" style="top:430px"')}''',
 pre='const BW=[["Sure,",9.03,9.29],["10%",9.69,10.1],["off",10.11,10.28],["each",10.29,10.48],["return.",10.49,10.93]],GW=[["Your",13.37,13.54],["fees",13.55,13.78],["stay",13.79,14.1],["the",14.11,14.32],["same,",14.33,14.74],["but",14.89,15.2],["bring",15.21,15.74],["the",15.75,15.9],["whole",15.91,16.1],["family",16.11,16.5],["and",16.51,16.9],["you\'ll",16.91,17.06],["get",17.07,17.2],["a",17.21,17.4],["4",17.41,17.68],["Night",17.69,18.08],["Cruise",18.09,18.68],["Certificate.",18.69,19.25]];',
 js='''show("lab",t,.2,23.1);show("mail",t,.3,19.6);show("dots",t,.45,3.0,"none");[...$("dots").children].forEach((e,i)=>e.style.opacity=.35+.65*Math.max(0,Math.sin(t*7-i*.9)));show("in",t,3.1,40,"left");
 show("bad",t,8.95,11.35,"none");$("bt").innerHTML=esc(typed(BW,t))+(t<10.93&&Math.floor(t*3)%2?"|":"");$("bt").style.cssText=`background:linear-gradient(#e5322d,#e5322d) no-repeat 0 55%/${P(t,10.95,.25)*100}% 6px`;
 if(t>10.92&&t<11.3)$("bad").style.transform=`translateX(${Math.sin(t*90)*9}px)`;show("x",t,10.98,12.5,"pop");show("dn",t,11.05,12.5);if(t>11.35&&t<12.6)$("bad").style.opacity=1-P(t,12.4,.2);
 show("good",t,12.75,40,"none");$("gt").innerHTML=esc(typed(GW,t)).replace(/\\b4[\\s\\S]*$/,m=>"<b>"+m+"</b>")+(t<19.25&&Math.floor(t*3)%2?"|":"");show("ok",t,19.22,40,"pop");show("dl",t,19.25,40,"none");
 show("pay",t,19.75,23.05);show("c1",t,20.1,23.05,"pop",4);show("wm",t,23.05,24.5,"pop")''',
 sfx=[('whoosh',.25),('pop',3.05),('buzz',11.0),('whoosh',12.6),('ding',19.25),('whoosh',19.65),('whoosh',23.0)])
# ---- 4. DO THE MATH ----
toon=open(CMI+'/cartoon.svg').read(); CH=lambda i,x,y,z,s,c='',e='':f'<div id="{i}" class="ch {c}" style="left:{x}px;top:{y}px;font-size:{z}px;{e}">{s}</div>'
LN=lambda i,y:f'<div id="{i}" class="ch" style="left:76px;top:{y}px;width:860px;height:8px;background:#f4f1e8;border-radius:4px"></div>'
V['s4']=dict(SH,maxc=15,out=D+'BusinessOwners_CloseFiveMore_DoTheMath',base='teacher',speech=26.35,fix={},zones=[[0,1500],[2.65,1478,24,610]],end=('Give your leads<br>a reason to say yes.',T35),css=FR['f4']['css'],
 html=f'''<div id="t0" class="ch" style="left:0;width:1080px;text-align:center;top:278px;font-size:78px;line-height:1.08">BUSINESS OWNERS:<br>LET'S DO THE MATH</div>
<div id="cl"><div id="bd"></div><div id="fl"></div><div class="ch" style="left:250px;top:186px;font-size:54px;color:#ffd86b">BUSINESS OWNERS: DO THE MATH</div>
<div id="g1">{CH('k1',80,290,104,'100 leads a month')}{CH('k2',80,410,80,'you close 10')}{CH('k5',80,530,56,'if a certificate helps you close','','opacity:.8')}{CH('k3',80,595,88,'5 more × $1,000 each')}{LN('k7',705)}{CH('k4',84,735,88,'= $5,000 more a month','g')}
<svg style="position:absolute;left:30px;top:700px" width="1020" height="170"><ellipse id="ring" cx="505" cy="88" rx="480" ry="74" fill="none" stroke="#7be38f" stroke-width="8" stroke-dasharray="2100" transform="rotate(-1.5 505 88)"/></svg>{cert('c1','dining','left:70px;top:930px;width:470px')}</div>
<div id="g2">{CH('m1',80,305,86,'10 → 100 → 100,000')}{CH('m2',80,435,78,'certificates for your clients')}{CH('m6',80,530,78,'each month')}{LN('m3',645)}{CH('m4',80,670,84,'you still pay only')}{CH('m5',80,768,64,'the membership fee ✓','','color:#7be38f;border:6px solid #7be38f;border-radius:18px;padding:4px 26px')}</div>{toon}</div>''',
 js='''chalk("t0",t,.3,1.6);$("cl").style.visibility=t>=2.65?"visible":"hidden";if(t>=2.65){
 chalk("k1",t,2.75,1.2);chalk("k2",t,4.4,.8);show("c1",t,6.6,17.2,"pop",-3);count("c1a",t,6.75,100);chalk("k5",t,9.55,1);chalk("k3",t,10.95,2.3);chalk("k7",t,14,.25);chalk("k4",t,14.25,1.8);$("ring").style.strokeDashoffset=2100*(1-oc(P(t,16.2,.7)));
 $("g1").style.opacity=1-P(t,17.2,.15);chalk("m1",t,17.4,2.6);chalk("m2",t,20.4,1.5);chalk("m6",t,22.2,.5);chalk("m3",t,22.85,.3);chalk("m4",t,23.4,1.2);chalk("m5",t,25,.9);
 const l=LV[Math.min(LV.length-1,Math.round(t*30))]||0;$("mouth").setAttribute("d",`M258 336 Q280 ${340+l*34} 302 336 Z`);const b=(t%3.1)<.12?.12:1;for(const e of["eL","eR"])$(e).setAttribute("ry",14*b);
 $("arm").setAttribute("transform",`rotate(${Math.sin(t*2.6)*3+Math.sin(t*7)*1.2} 190 450)`);$("toon").style.transform=`translateY(${Math.sin(t*2)*3}px)`}''',
 sfx=[('chalk',.4),('chalk',1.0),('whoosh',2.65),('chalk',2.85),('chalk',4.5),('pop',6.55),('ding',7.4),('chalk',9.6),('chalk',11.1),('chalk',14.4),('thud',16.25),('chalk',17.5),('chalk',18.7),('chalk',20.5),('chalk',23.5),('chalk',25.1)])
# ---- 5. 3 WAYS (3 places) ----
N=lambda i,h,s:f'<div id="n{i}" class="abs num">{i}</div><div id="w{i}" class="abs way">{h}<br><span style="font-size:46px;color:#FFAE3B">"{s}"</span></div>'
V['s5']=dict(SH,out=D+'MarketingAgencies_IncentivesInFunnels_3Ways',base='face',F=24.5,speech=28.65,fix={13:'One,',25:'Two,',40:'Three,'},zones=[[0,1478],[24.55,1050]],end=('One account.<br>All your clients.',TRUST),
 css=FR['f5']['css']+'#rec{left:155px;top:1150px}',
 html=f'''<div id="hk" class="abs hook"><div class="k">📣 MARKETING AGENCIES</div><div class="h">3 places to put incentives<br>in your <span>clients' funnels</span></div></div>
<div id="prog" class="abs"><div id="p1">1/3</div><div id="p2">2/3</div><div id="p3">3/3</div></div>{N(1,'The landing page','Request a quote')}{N(2,'The missed call<br>text back','Book today')}{N(3,'The sales call','Sign today')}
{strip('c1','dining')}{strip('c2','hotel')}<div id="c3" class="abs cert strip cruise"><div class="nm" style="font-size:52px;margin:0">🚢 4 Night Cruise<br>Certificate</div></div>
{hero('h6','🗂️','One account','covers all your clients')}<div id="rec" class="abs"><div id="r1"><b>✓</b>Landing page</div><div id="r2"><b>✓</b>Missed call text back</div><div id="r3"><b>✓</b>Sales call</div></div>{hero('h7','🏷️','White label','is available')}''',
 js='''show("hk",t,1.2,5.9);show("prog",t,5.95,24.5,"none");[5.95,11.5,18.75].forEach((a,i)=>$("p"+(i+1)).className=t>=a?"on":"");
 show("n1",t,6,11.4,"left");show("w1",t,6.55,11.4,"right");show("c1",t,9.2,11.4,"pop",-2);count("c1a",t,9.3,100);
 show("n2",t,11.6,18.65,"left");show("w2",t,12.4,18.65,"right");show("c2",t,16,18.65,"pop",-2);count("c2a",t,16.1,100);
 show("n3",t,18.8,24.5,"left");show("w3",t,19.6,24.5,"right");show("c3",t,22.4,24.5,"pop",-2);
 show("h6",t,24.65,27.05);show("rec",t,24.9,27.05);["r1","r2","r3"].forEach((x,i)=>$(x).style.opacity=P(t,25.05+i*.25,.15));show("h7",t,27.05,28.75)''',
 sfx=[('whoosh',1.1),('thud',5.95),('pop',9.15),('ding',9.95),('thud',11.55),('pop',15.95),('ding',16.8),('thud',18.75),('pop',22.35),('whoosh',24.55),('whoosh',26.95)])
if __name__=='__main__':
    if sys.argv[2]=='s4':
        d=FT+'/s4'; a=np.frombuffer(subprocess.run(f'ffmpeg -v error -i {d}/raw.mov -ac 1 -ar 48000 -f s16le -',shell=True,capture_output=True).stdout,np.int16)/32768
        r=[float(np.sqrt((a[i:i+1600]**2).mean())) for i in range(0,len(a)-1600,1600)]; m=np.percentile(r,95); V['s4']['pre']='const LV='+json.dumps([round(min(1,max(0,x/m-.08)),2) for x in r])+';'
        if sys.argv[1]=='build':
            for n in('wall','desk'): run(f'node {CMI}/render_chunk.js {CMI}/teacher_{n}.html {d}/{n}_ 0 1 && cp {d}/{n}_/00000.png {d}/{n}.png')
    main(V)
