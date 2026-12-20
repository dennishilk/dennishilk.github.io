import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createScene,camera,project,rasterize,raytrace,buildBVH,trace,norm,sub,intersect,quantize,texture,framebufferBytes} from '../assets/graphics-pipeline-lab/engine.js';
const scene=createScene(),cam=camera(),root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),file=p=>existsSync(new URL(p,root));
const options={stage:'lit',filter:'linear',light:true,fog:true};
test('shared mesh geometry is finite and controlled by subdivisions',()=>{
 assert.ok(scene.length>400);assert.equal(createScene(24).length-createScene(2).length,2*(24**2-2**2));
 for(const angle of [-180,-90,0,28,90,180])for(const t of scene)for(const p of t.v){const projected=project(p,camera(angle),160,90);assert.ok(projected.every(Number.isFinite));assert.ok(projected[2]>.1);}
});
test('CPU produces real deterministic pixel and depth output; modes differ',()=>{
 const a=rasterize(scene,cam,160,90,options),b=rasterize(scene,cam,160,90,options);assert.deepEqual(a.data,b.data);assert.ok(a.covered>4000);assert.ok(a.depth.some(Number.isFinite));assert.equal(a.data.length,160*90*4);
 for(const stage of ['wire','depth','texture','flat'])assert.notDeepEqual(rasterize(scene,cam,160,90,{...options,stage}).data,a.data);
 for(const opt of [{depth:false},{filter:'nearest'},{fog:false},{light:false}])assert.notDeepEqual(rasterize(scene,cam,160,90,{...options,...opt}).data,a.data);
 assert.notDeepEqual(rasterize(scene,camera(-45),160,90,options).data,a.data);
});
test('CGA/EGA/VGA are bounded palettes; ideal buffer memory and filtering are actual calculations',()=>{
 for(const [palette,max] of [['cga',4],['ega',16],['vga',256]]){const {data}=rasterize(scene,cam,160,90,{...options,palette});const colors=new Set();for(let i=0;i<data.length;i+=4)colors.add(data.slice(i,i+3).join(','));assert.ok(colors.size<=max&&colors.size>1);}
 assert.equal(framebufferBytes(320,200,2),16000);assert.equal(framebufferBytes(320,200,4),32000);assert.equal(framebufferBytes(320,200,8),64000);assert.equal(framebufferBytes(3,3,2),3);
 assert.deepEqual(quantize([0,0,0],'cga'),[0,0,0]);assert.notEqual(texture(.125,.0625,true),texture(.125,.0625,false));
});
test('BVH closest hit agrees with direct triangle intersection',()=>{
 const tree=buildBVH(scene);
 for(const target of [[0,0,0],[2.2,2.4,-1.7],[5,0,4],[-5,1,-2],[0,9,0]]){
  const direction=norm(sub(target,cam.eye)),actual=trace(tree,cam.eye,direction),expected=scene.map(t=>intersect(t,cam.eye,direction)).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
  if(expected)assert.ok(Math.abs(actual.distance-expected.distance)<1e-8);else assert.equal(actual,null);
 }
});
test('ray tracer calculates primary, shadow and reflected rays; switches change actual pixels',()=>{
 const base=raytrace(scene,cam,96,54,{...options,shadows:false,reflections:false});assert.equal(base.rays,96*54);
 const full=raytrace(scene,cam,96,54,{...options,shadows:true,reflections:true}),shadows=raytrace(scene,cam,96,54,{...options,shadows:true,reflections:false});
 assert.ok(full.rays>shadows.rays&&shadows.rays>base.rays);assert.ok(full.covered>1000);
 assert.notDeepEqual(full.data,shadows.data);assert.notDeepEqual(shadows.data,base.data);
 assert.notDeepEqual(full.data,rasterize(scene,cam,96,54,options).data);
});
test('both language pages expose crawlable content, correct links, unique IDs, metadata and local assets',()=>{
 const en='https://www.dennishilk.com/museum/graphics-pipeline-lab/',de='https://www.dennishilk.com/de/museum/graphics-pipeline-lab/';
 for(const [lang,p,url,sitemap] of [['en','museum/graphics-pipeline-lab/index.html',en,'sitemap.xml'],['de','de/museum/graphics-pipeline-lab/index.html',de,'sitemap-de.xml']]){
 const html=read(p);assert.ok(html.includes('<html lang="'+lang+'">'));assert.ok(html.includes('rel="canonical" href="'+url+'"'));assert.ok(html.includes('hreflang="en" href="'+en+'"'));assert.ok(html.includes('hreflang="de" href="'+de+'"'));assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/class="station-card"/g)||[]).length,6);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const [,ref] of html.matchAll(/\b(?:src|href)="(\/[^"]+)"/g)){const path=ref.split('?')[0];assert.ok(file(path.slice(1)+(path.endsWith('/')?'index.html':'')),path);}
 for(const [,ref] of html.matchAll(/\bhref="#([^"]+)"/g))assert.ok(ids.includes(ref),ref);
 const json=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.equal(json['@graph'][1]['@type'],'LearningResource');assert.equal(json['@graph'][1].inLanguage,lang);
 const xml=read(sitemap);assert.equal(xml.split('<loc>'+url+'</loc>').length,2);const entry=xml.split('<loc>'+url+'</loc>')[1].split('</url>')[0];assert.ok(entry.includes(en)&&entry.includes(de));assert.equal((entry.match(/<image:image>/g)||[]).length,8);
 assert.ok(file('assets/graphics-pipeline-lab/social-'+lang+'.png'));
 }
});
test('museum catalog has exactly one graphics card and correct native routes',()=>{
 const html=read('museum/index.html');const card=html.match(/<a class="catalog-card museum-card-graphics-pipeline"[^]*?<\/a>/)[0];assert.ok(card.includes('data-category="hardware"'));assert.ok(card.includes('data-native-de="/de/museum/graphics-pipeline-lab/"'));assert.ok(card.includes('>15</span>'));assert.equal((html.match(/class="catalog-card museum-card-/g)||[]).length,27);
});
