import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createScene,camera,rasterize,raytrace} from '../assets/graphics-pipeline-lab/engine.js';
const dir='assets/graphics-pipeline-lab',tmp=mkdtempSync(join(tmpdir(),'graphics-lab-')),scene=createScene(8),cam=camera(28);
const magick=(...args)=>execFileSync('magick',args,{stdio:'inherit'});
try{
 for(const [name,w,h,options] of [['preview',640,360,{filter:'linear',fog:true}],['vector',480,270,{stage:'wire'}],['pixels',160,90,{palette:'cga',stage:'flat'}],['depth',480,270,{stage:'depth'}],['ray',320,180,{filter:'linear',fog:true,shadows:true,reflections:true}]]){
 const r=name==='ray'?raytrace(scene,cam,w,h,options):rasterize(scene,cam,w,h,options),rgb=Buffer.alloc(w*h*3),ppm=join(tmp,name+'.ppm');for(let i=0,j=0;i<r.data.length;i+=4,j+=3){rgb[j]=r.data[i];rgb[j+1]=r.data[i+1];rgb[j+2]=r.data[i+2];}
 writeFileSync(ppm,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]));magick(ppm,'-define','webp:lossless=true',dir+'/'+name+'.webp');
 }
 for(const [lang,title,subtitle,labels] of [['en','GRAPHICS LAB','From pixels to polygons',['WIREFRAME','4-COLOR PALETTE','RAY TRACING']],['de','GRAFIK-LABOR','Vom Pixel zum Polygon',['DRAHTGITTER','4-FARB-PALETTE','RAYTRACING']]]){
 const args=['-size','1200x630','xc:#0a131c','-fill','#102835','-draw','rectangle 0,0 1200,12','-font','DejaVu-Sans-Mono','-pointsize','22','-fill','#8de3d5','-annotate','+48+62','DENNIS HILK / COMPUTER MUSEUM','-font','DejaVu-Sans-Bold','-pointsize','66','-fill','#e3edf0','-annotate','+44+144',title,'-font','DejaVu-Sans','-pointsize','39','-fill','#a6bbc4','-annotate','+48+199',subtitle];
 ['vector','pixels','ray'].forEach((n,i)=>{const x=48+i*373;args.push('(',dir+'/'+n+'.webp','-filter','point','-resize','358x202!',')','-gravity','northwest','-geometry','+'+x+'+245','-composite','-font','DejaVu-Sans-Mono','-pointsize','20','-fill','#8de3d5','-annotate','+'+x+'+457',labels[i]);});
 args.push('-fill','#283c48','-draw','rectangle 48,535 1152,536','-font','DejaVu-Sans-Mono','-pointsize','22','-fill','#a6bbc4','-annotate','+48+578','CGA / EGA / VGA  ·  CPU  ·  WebGL 2  ·  BVH','-strip',dir+'/social-'+lang+'.png');magick(...args);
 }
}finally{rmSync(tmp,{recursive:true,force:true});}
