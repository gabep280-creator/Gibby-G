// node render_chunk.js page.html outdir start end [t1,t2,... for stills]
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{const [h,o,a,b,st]=process.argv.slice(2);fs.mkdirSync(o,{recursive:true});const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>{console.error('PAGE',e.message);process.exit(1)});
await p.goto('file://'+path.resolve(h));await p.evaluate(()=>Promise.all([document.fonts.ready,document.fonts.load('40px Gochi'),...[...document.images].map(i=>i.decode())]));
const F=st?st.split(',').map(x=>Math.round(x*30)):Array.from({length:b-a},(_,i)=>+a+i);
for(const i of F){await p.evaluate(t=>window.render(t),i/30);await p.screenshot({path:path.join(o,String(i).padStart(5,'0')+'.png'),omitBackground:true})}
await br.close()})();
