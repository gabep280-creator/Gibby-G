const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [i,o] of [[process.argv[2],process.argv[3]]]){await p.goto('file://'+i);await p.waitForTimeout(1500);await p.screenshot({path:o});}
await b.close();})();
