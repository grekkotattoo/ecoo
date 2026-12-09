const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.goto('file://'+path.resolve(__dirname,'portada.html'));await p.waitForSelector('body[data-ready]');
await p.screenshot({path:process.argv[2]||path.resolve(__dirname,'../portada.png')});await b.close();})();
