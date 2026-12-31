import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(process.cwd());
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg'};
const server=createServer((req,res)=>{try{const url=new URL(req.url,'http://localhost');let file=resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+sep))throw Error();if(statSync(file).isDirectory())file=resolve(file,'index.html');res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');createReadStream(file).pipe(res);}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});try{
for(const pref of ['','de/']){
 const page=await browser.newPage({viewport:{width:1366,height:1000},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(origin+'/'+pref+'museum/arpanet/');await page.locator('#send').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#send').disabled);
 assert.equal(await page.locator('.net-node').count(),6);
 await page.locator('#drop').check();await page.locator('#send').click();await page.waitForFunction(()=>document.querySelector('#retries').textContent==='1'&&!document.querySelector('#send').disabled);
 assert.equal(await page.locator('#received').innerText(),pref?'HALLO INTERNET':'HELLO INTERNET');
 await page.locator('#protocol').selectOption('IP');await page.locator('#send').click();await page.waitForFunction(()=>document.querySelector('#lost').textContent==='1'&&!document.querySelector('#send').disabled&&document.querySelector('#received').textContent==='TERNET');
 await page.locator('#reset').click();assert.equal(await page.locator('#protocol').inputValue(),'TCP');
 await page.locator('#controls details summary').click();await page.locator('[data-link="UCLA-SRI"]').uncheck();assert.match(await page.locator('#route').innerText(),/UCSB/);
 await page.locator('#stage').selectOption('transition');await page.locator('#from').selectOption('UCSB');assert.equal(await page.locator('#send').isDisabled(),true);
 await page.setViewportSize({width:390,height:844});await page.locator('#reset').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.goto(origin+'/'+pref+'blog/arpanet-tcp-ip-1983/');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);await page.close();console.log((pref||'en')+' browser simulation and article passed');
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
