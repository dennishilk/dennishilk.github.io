import {createScene,camera,rasterize,raytrace,framebufferBytes} from './engine.js';
import {makeGPU} from './gpu.js';
const $=id=>document.getElementById(id),de=document.documentElement.lang==='de',tr=(en,ger)=>de?ger:en;
const presets=[
 {stage:'wire',size:'480',palette:'full',filter:'nearest',depth:true,light:false,fog:false},
 {stage:'flat',size:'160',palette:'cga',filter:'nearest',depth:true,light:false,fog:false},
 {stage:'lit',size:'320',palette:'full',filter:'nearest',depth:true,light:true,fog:false},
 {stage:'lit',size:'480',palette:'full',filter:'linear',depth:true,light:true,fog:true},
 {stage:'depth',size:'480',palette:'full',filter:'linear',depth:true,light:true,fog:true},
 {stage:'lit',size:'160',palette:'full',filter:'linear',depth:true,light:true,fog:true}
];
let station=0,gpu=null,gpuFailed=false,queued=0,scene=null,lastDetail=0;
const opts=()=>({stage:$('stage').value,palette:$('palette').value,filter:$('filter').value,light:$('light').checked,fog:$('fog').checked,depth:$('depth-test').checked,shadows:$('shadows').checked,reflections:$('reflections').checked});
const number=n=>new Intl.NumberFormat(de?'de-DE':'en-US',{maximumFractionDigits:1}).format(n);
function put(canvas,{data},w,h){canvas.width=w;canvas.height=h;canvas.getContext('2d').putImageData(new ImageData(data,w,h),0,0);}
function sync(){
 const wire=station===0,pix=station===1,ray=station===5,advanced=station>=2;
 $('stage').disabled=station!==4&&station!==2; $('palette').disabled=!pix; $('filter').disabled=!advanced;
 $('depth-test').disabled=wire||ray; $('light').disabled=!advanced; $('fog').disabled=!advanced;
 $('shadows').disabled=!ray;$('reflections').disabled=!ray;$('compare').disabled=!ray;
 for(const o of $('resolution').options)o.disabled=ray&&Number(o.value)>240;
 if(ray&&Number($('resolution').value)>240)$('resolution').value='160';
 if(station<=1)$('stage').value=wire?'wire':'flat';
 if(station===3||ray)$('stage').value='lit';
 const stage=$('stage').value;
 if(stage==='wire'||stage==='depth'||stage==='flat'){
  $('light').disabled=true;$('fog').disabled=true;
 }
 if(stage==='wire'||stage==='depth'||stage==='flat')$('filter').disabled=true;
 if(stage==='wire')$('depth-test').disabled=true;
 $('mode-description').textContent=document.querySelector('[data-station-description="'+station+'"]').textContent;
 $('station-number').textContent=String(station+1).padStart(2,'0')+' / 06';
 $('angle-value').textContent=$('angle').value+'°';$('detail-value').textContent=$('detail').value;
}
function render(){
 queued=0;sync();
 const ray=station===5,opt=opts(),w=Number($('resolution').value),h=Math.round(w*9/16),detail=Number($('detail').value),cam=camera(Number($('angle').value),w/h);
 if(detail!==lastDetail){scene=createScene(detail);lastDetail=detail;}
 if(opt.stage==='wire')opt.depth=false;
 const wantsGPU=(station===3||station===4)&&opt.stage!=='wire';let backend=tr('CPU rasterizer','CPU-Rasterizer'),measurement=tr('CPU render','CPU-Berechnung'),result=null,useGPU=false;
 const start=performance.now();
 if(wantsGPU&&!gpuFailed){try{gpu??=makeGPU($('gpu-view'));gpu(scene,cam,w,h,opt);useGPU=true;backend='WebGL 2';measurement=tr('CPU setup + WebGL submission','CPU-Vorbereitung + WebGL-Aufruf');}catch(e){gpuFailed=true;console.warn('Graphics Lab: WebGL fallback',e);}}
 if(!useGPU){result=ray?raytrace(scene,cam,w,h,opt):rasterize(scene,cam,w,h,opt);put($('cpu-view'),result,w,h);if(ray){backend=tr('CPU ray tracer','CPU-Raytracer');}else if(wantsGPU){backend=tr('CPU fallback · WebGL 2 unavailable','CPU-Ersatz · WebGL 2 nicht verfügbar');}}
 const elapsed=performance.now()-start;
 $('cpu-view').hidden=useGPU;$('gpu-view').hidden=!useGPU;$('still').hidden=true;$('backend').textContent=backend;
 $('metric-geometry').textContent=number(scene.length);$('metric-resolution').textContent=w+' × '+h;
 $('metric-time').textContent=number(elapsed)+' ms';$('timing-label').textContent=measurement;
 const bits=opt.palette==='cga'?2:opt.palette==='ega'?4:opt.palette==='vga'?8:32;
 $('metric-memory').textContent=number(framebufferBytes(w,h,bits)/1024)+' KiB';$('memory-label').textContent=tr('Ideal color buffer','Idealer Farbpuffer')+' · '+bits+' bpp';
 $('metric-rays').textContent=ray?number(result.rays):'—';
 $('render-note').textContent=useGPU?tr('Submission time does not measure GPU execution or FPS.','Aufrufzeit ist weder GPU-Ausführungszeit noch FPS.'):tr('Includes rendering and copying to the canvas; not a hardware benchmark.','Enthält Berechnung und Kopieren auf die Zeichenfläche; kein Hardwarebenchmark.');
 const compare=ray&&$('compare').checked;$('comparison').hidden=!compare;$('views').classList.toggle('comparing',compare);
 if(compare){const t=performance.now();put($('compare-view'),rasterize(scene,cam,w,h,{...opt,stage:'lit',palette:'full',depth:true}),w,h);$('compare-time').textContent=number(performance.now()-t)+' ms · '+tr('CPU rasterization','CPU-Rasterisierung');}
 $('status').textContent=tr('Rendered locally.','Lokal berechnet.')+' '+backend;
}
function schedule(){sync();$('status').textContent=tr('Rendering…','Berechne…');if(queued)cancelAnimationFrame(queued);queued=requestAnimationFrame(()=>{try{render();}catch(e){console.error(e);$('status').textContent=tr('Rendering failed. Reset the station to try again.','Berechnung fehlgeschlagen. Setze die Station zurück.');}});}
function selectStation(index){station=index;const p=presets[index];$('stage').value=p.stage;$('resolution').value=p.size;$('palette').value=p.palette;$('filter').value=p.filter;$('depth-test').checked=p.depth;$('light').checked=p.light;$('fog').checked=p.fog;$('shadows').checked=true;$('reflections').checked=true;$('compare').checked=true;document.querySelectorAll('[data-mode]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));schedule();}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>selectStation(Number(b.dataset.mode))));
$('controls').addEventListener('input',schedule);
$('render').addEventListener('click',schedule);$('reset').addEventListener('click',()=>{$('angle').value=28;$('detail').value=8;selectStation(station);});
$('gpu-view').addEventListener('webglcontextlost',event=>{event.preventDefault();gpuFailed=true;gpu=null;schedule();});$('gpu-view').addEventListener('webglcontextrestored',()=>{gpuFailed=false;schedule();});
for(const id of ['interactive','controls','actions','metrics'])$(id).hidden=false;$('static-label').hidden=true;selectStation(3);
