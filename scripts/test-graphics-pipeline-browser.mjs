import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,extname,join} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?pathToFileURL(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright/index.mjs')):'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
const server=createServer(async(req,res)=>{try{
 let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/'))throw Error('path');
 if((await stat(p)).isDirectory())p+='/index.html';
 res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png'})[extname(p)]||'application/octet-stream');res.end(await readFile(p));
}catch{res.statusCode=404;res.end('404');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const path='/museum/graphics-pipeline-lab/';
const launch=async args=>chromium.launch({headless:true,args,executablePath:process.env.GRAPHICS_LAB_BROWSER||undefined});
const ready=page=>page.waitForFunction(()=>document.querySelector('#status').textContent.match(/Rendered locally|Lokal berechnet/));
let browser;
try{
 browser=await launch(['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['en','de']){
  await page.goto(origin+(lang==='de'?'/de':'')+path);await ready(page);assert.equal(await page.locator('html').getAttribute('lang'),lang);
  assert.equal(await page.locator('#backend').innerText(),'WebGL 2');assert.ok(await page.locator('#gpu-view').isVisible());
  const gpuImage=await page.locator('#gpu-view').evaluate(c=>c.toDataURL());await page.locator('#filter').selectOption('nearest');await ready(page);assert.notEqual(await page.locator('#gpu-view').evaluate(c=>c.toDataURL()),gpuImage);
  for(const station of [0,1,2,4,5]){await page.locator('[data-mode="'+station+'"]').click();await ready(page);assert.equal(await page.locator('#station-number').innerText(),String(station+1).padStart(2,'0')+' / 06');}
  assert.ok(await page.locator('#comparison').isVisible());const ray=await page.locator('#cpu-view').evaluate(c=>c.toDataURL());await page.locator('#reflections').uncheck();await ready(page);assert.notEqual(await page.locator('#cpu-view').evaluate(c=>c.toDataURL()),ray);
  for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+width+' '+lang);}
  await page.setViewportSize({width:1440,height:1000});
  assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete&&!i.naturalWidth).length),0);
 }
 assert.deepEqual(errors,[]);
 await browser.close();browser=await launch(['--no-sandbox','--disable-webgl']);
 const fallback=await browser.newPage();await fallback.goto(origin+path);await ready(fallback);assert.match(await fallback.locator('#backend').innerText(),/CPU fallback/);assert.ok(await fallback.locator('#cpu-view').isVisible());
 const nojs=await browser.newPage({javaScriptEnabled:false});await nojs.goto(origin+path);assert.ok(await nojs.locator('#still').isVisible());assert.equal(await nojs.locator('.station-card').count(),6);assert.ok(await nojs.locator('#controls').isHidden());
 console.log('PASS: WebGL 2 shaders, palettes, all six stations, real ray reflection toggle, DE/EN, mobile sizes, CPU fallback, no-JS content');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
