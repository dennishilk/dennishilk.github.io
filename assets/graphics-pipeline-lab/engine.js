// Original teaching renderer: shared world-space triangles, no external assets or libraries.
export const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const norm=a=>mul(a,1/(Math.hypot(...a)||1)), clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)), mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
export const sun=norm([-0.65,0.85,0.45]), sky=[0.35,0.57,0.69], fogColor=[0.60,0.74,0.76], F=1.65;
const mat=(color,texture=0,reflect=0)=>({color,texture,reflect});
export function createScene(detail=8){
 const ts=[],materials={grass:mat([.27,.46,.39],.55),path:mat([.74,.61,.43],.5),wall:mat([.84,.77,.58],.6),roof:mat([.69,.24,.14]),dark:mat([.15,.22,.25]),window:mat([.20,.69,.78]),pine:mat([.13,.37,.31]),trunk:mat([.36,.23,.15]),rock:mat([.42,.51,.54]),snow:mat([.85,.9,.86]),water:mat([.13,.4,.51],.15,.55),metal:mat([.70,.77,.79],.1,.35)};
 const tri=(a,b,c,m,uv=[[0,0],[1,0],[1,1]])=>{const e1=sub(b,a),e2=sub(c,a);ts.push({v:[a,b,c],uv,m,n:norm(cross(e1,e2)),e1,e2});};
 const quad=(a,b,c,d,m,s=1)=>{tri(a,b,c,m,[[0,0],[s,0],[s,s]]);tri(a,c,d,m,[[0,0],[s,s],[0,s]]);};
 const box=(x,y,z,w,h,d,m)=>{const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],up=p=>add(p,[0,h,0]);quad(a,up(a),up(b),b,m);quad(b,up(b),up(c),c,m);quad(c,up(c),up(e),e,m);quad(e,up(e),up(a),a,m);quad(up(a),up(e),up(c),up(b),m);};
 const cone=(x,y,z,r,h,m,sides=8)=>{for(let i=0;i<sides;i++){const p=j=>[x+Math.cos(j/sides*2*Math.PI)*r,y,z+Math.sin(j/sides*2*Math.PI)*r];tri(p(i+1),p(i),[x,y+h,z],m);}};
 const dome=(x,y,z,r,m,n=12)=>{for(let i=0;i<4;i++){const p=(j,k)=>[x+r*Math.cos(k*Math.PI/8)*Math.cos(j*2*Math.PI/n),y+r*Math.sin(k*Math.PI/8),z+r*Math.cos(k*Math.PI/8)*Math.sin(j*2*Math.PI/n)];for(let j=0;j<n;j++){tri(p(j,i),p(j,i+1),p(j+1,i),m);if(i<3)tri(p(j+1,i),p(j,i+1),p(j+1,i+1),m);}}};
 // Ground subdivisions remain strictly coplanar: useful geometry-load comparison.
 detail=Math.max(2,Math.min(24,Math.round(detail)));
 for(let j=0;j<detail;j++)for(let i=0;i<detail;i++){const x=-10+i*20/detail,z=-10+j*20/detail,s=20/detail;quad([x,0,z],[x,0,z+s],[x+s,0,z+s],[x+s,0,z],materials.grass,s/2);}
 quad([-1,.015,1],[-1,.015,8],[1,.015,8],[1,.015,1],materials.path,3);
 quad([2.4,.025,1],[2.4,.025,6],[7,.025,6],[7,.025,1],materials.water,3);
 // Observatory on an island: white plaster, copper roof, glass and a reflecting dome.
 box(-.5,0,-.8,3.8,1.9,3.0,materials.wall);
 const a=[-2.65,1.9,-2.5],b=[1.65,1.9,-2.5],c=[1.65,1.9,.9],d=[-2.65,1.9,.9],ridge1=[-.5,3,-2.5],ridge2=[-.5,3,.9];
 quad(a,d,ridge2,ridge1,materials.roof);quad(b,ridge1,ridge2,c,materials.roof);tri(a,ridge1,b,materials.wall);tri(d,c,ridge2,materials.wall);
 box(-.5,0,.72,.72,1.32,.08,materials.dark);for(const x of [-1.65,.65]){box(x,.7,.74,.72,.73,.11,materials.dark);box(x,.78,.81,.56,.52,.06,materials.window);}
 box(2.1,0,-1.7,1.8,2.4,1.8,materials.wall);dome(2.1,2.4,-1.7,1.08,materials.metal);
 box(2.1,2.36,-.76,.72,.16,.12,materials.dark);
 for(const [x,z,r,h] of [[-5,-2,1.1,3.1],[-4.8,2.4,.72,2.5],[4.4,-3,.9,3],[6.5,-1,1,2.5],[-7,-5,1.1,3.4],[5.7,7,.6,1.9],[-3.4,5.4,.62,2.4]]){box(x,0,z,.23,.85,.23,materials.trunk);cone(x,.5,z,r,h*.75,materials.pine);cone(x,h*.43,z,r*.73,h*.6,materials.pine);}
 for(const [x,z,r,h] of [[-7,-7,4.2,6],[-1,-9,4.8,7.2],[6,-8,4,5.7]]){cone(x,0,z,r,h,materials.rock,5);cone(x,h*.62,z,r*.38+.035,h*.38+.035,materials.snow,5);}
 return ts;
}
export function camera(angle=28,aspect=16/9){const a=angle*Math.PI/180,eye=[Math.sin(a)*16,8.3,Math.cos(a)*16],forward=norm(sub([0,1.25,0],eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);return {eye,forward,right,up,aspect};}
export function project(p,cam,w,h){const d=sub(p,cam.eye),z=dot(d,cam.forward);return [w/2+dot(d,cam.right)*F*h/2/z,h/2-dot(d,cam.up)*F*h/2/z,z];}
const texel=(x,y)=>((x^y)&1)? .70:1;
export function texture(u,v,linear){const x=u*8-.5,y=v*8-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;if(!linear)return texel(Math.round(x),Math.round(y));return (texel(i,j)*(1-a)+texel(i+1,j)*a)*(1-b)+(texel(i,j+1)*(1-a)+texel(i+1,j+1)*a)*b;}
export function shade(t,u,v,z,opt={}){const stage=opt.stage||'lit';if(stage==='depth')return Array(3).fill(clamp(1-(z-5)/26));const light=stage==='lit'&&opt.light!==false?.38+.62*Math.max(0,dot(t.n,sun)):1;const tex=stage==='flat'?1:1-t.m.texture*(1-texture(u,v,opt.filter==='linear'));const col=mul(t.m.color,light*tex);return opt.fog&&stage==='lit'?mix(col,fogColor,clamp((z-10)/22)*.8):col;}
export const CGA=[[0,0,0],[0,.67,.67],[.67,0,.67],[.92,.92,.92]];
export const EGA=Array.from({length:16},(_,i)=>{const q=(i&8)?1:0;return [4,2,1].map(b=> (i&b)?(q?1:2/3):(q?1/3:0));});
EGA[6]=[2/3,1/3,0];
export function quantize(c,p){if(p==='vga')return c.map((v,i)=>Math.round(clamp(v)*(i===2?3:7))/(i===2?3:7));const pal=p==='cga'?CGA:p==='ega'?EGA:null;return pal?pal.reduce((best,n)=>dot(sub(c,n),sub(c,n))<dot(sub(c,best),sub(c,best))?n:best,pal[0]):c;}
const pixel=(out,i,c)=>{out[i]=Math.round(clamp(c[0])*255);out[i+1]=Math.round(clamp(c[1])*255);out[i+2]=Math.round(clamp(c[2])*255);out[i+3]=255;};
const edge=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0]);
export function rasterize(scene,cam,w,h,opt={}){
 const data=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h);depth.fill(Infinity);let covered=0;
 const wire=opt.stage==='wire',bg=wire?[.025,.06,.073]:opt.stage==='depth'?[0,0,0]:opt.palette==='cga'?[0,0,0]:quantize(sky,opt.palette);
 for(let i=0;i<w*h;i++)pixel(data,i*4,bg);
 const line=(a,b)=>{const n=Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])));for(let i=0;i<=n;i++){const f=i/(n||1),x=Math.round(a[0]+(b[0]-a[0])*f),y=Math.round(a[1]+(b[1]-a[1])*f);if(x>=0&&x<w&&y>=0&&y<h)pixel(data,(y*w+x)*4,[.38,.95,.83]);}};
 for(const t of scene){const p=t.v.map(v=>project(v,cam,w,h));if(p.some(v=>v[2]<=.1))continue;if(wire){line(p[0],p[1]);line(p[1],p[2]);line(p[2],p[0]);continue;}
 const area=edge(p[0],p[1],p[2][0],p[2][1]);if(Math.abs(area)<1e-8)continue;
 const minX=Math.max(0,Math.floor(Math.min(...p.map(v=>v[0])))),maxX=Math.min(w-1,Math.ceil(Math.max(...p.map(v=>v[0])))),minY=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1])))),maxY=Math.min(h-1,Math.ceil(Math.max(...p.map(v=>v[1]))));
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const a=edge(p[1],p[2],x+.5,y+.5)/area,b=edge(p[2],p[0],x+.5,y+.5)/area,c=1-a-b;if(Math.min(a,b,c)<-1e-6)continue;const weights=[a/p[0][2],b/p[1][2],c/p[2][2]],z=1/(weights[0]+weights[1]+weights[2]),i=y*w+x;if(opt.depth!==false&&z>=depth[i])continue;if(depth[i]===Infinity)covered++;depth[i]=z;const u=z*weights.reduce((s,v,j)=>s+v*t.uv[j][0],0),v=z*weights.reduce((s,v,j)=>s+v*t.uv[j][1],0);pixel(data,i*4,quantize(shade(t,u,v,z,opt),opt.palette));}
 }
 return {data,depth,covered};
}
function bounds(ts){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const t of ts)for(const v of t.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}return {lo,hi};}
export function buildBVH(ts){const box=bounds(ts);if(ts.length<=8)return {...box,ts};const span=sub(box.hi,box.lo),axis=span.indexOf(Math.max(...span)),sorted=[...ts].sort((a,b)=>a.v.reduce((s,p)=>s+p[axis],0)-b.v.reduce((s,p)=>s+p[axis],0)),half=sorted.length>>1;return {...box,left:buildBVH(sorted.slice(0,half)),right:buildBVH(sorted.slice(half))};}
function boxHit(b,o,d,max){let lo=0,hi=max;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<b.lo[i]||o[i]>b.hi[i])return false;continue;}let a=(b.lo[i]-o[i])/d[i],z=(b.hi[i]-o[i])/d[i];if(a>z)[a,z]=[z,a];lo=Math.max(lo,a);hi=Math.min(hi,z);if(lo>hi)return false;}return true;}
export function intersect(t,o,d){const p=cross(d,t.e2),det=dot(t.e1,p);if(Math.abs(det)<1e-8)return null;const q=sub(o,t.v[0]),u=dot(q,p)/det;if(u<0||u>1)return null;const r=cross(q,t.e1),v=dot(d,r)/det;if(v<0||u+v>1)return null;const distance=dot(t.e2,r)/det;return distance>.001?{t,distance,u,v}:null;}
export function trace(b,o,d,max=Infinity){if(!boxHit(b,o,d,max))return null;if(b.ts){let best=null;for(const t of b.ts){const h=intersect(t,o,d);if(h&&h.distance<max){max=h.distance;best=h;}}return best;}const a=trace(b.left,o,d,max);return trace(b.right,o,d,a?a.distance:max)||a;}
export function raytrace(scene,cam,w,h,opt={}){
 const tree=buildBVH(scene),data=new Uint8ClampedArray(w*h*4);let rays=0,covered=0;
 function cast(o,d,bounce=0){rays++;const hit=trace(tree,o,d);if(!hit)return sky;const {t,distance,u,v}=hit,p=add(o,mul(d,distance)),n=dot(t.n,d)>0?mul(t.n,-1):t.n,origin=add(p,mul(n,.003)),z=dot(sub(p,cam.eye),cam.forward);if(!bounce)covered++;
 const uv=[0,1].map(i=>t.uv[0][i]*(1-u-v)+t.uv[1][i]*u+t.uv[2][i]*v);let c=shade({...t,n},uv[0],uv[1],z,{...opt,stage:'lit',fog:false});
 if(opt.shadows!==false&&opt.light!==false&&dot(n,sun)>0){rays++;if(trace(tree,origin,sun))c=mul(c,.46);}
 if(opt.reflections!==false&&t.m.reflect&&!bounce)c=mix(c,cast(origin,norm(sub(d,mul(n,2*dot(d,n)))),1),t.m.reflect);
 return opt.fog?mix(c,fogColor,clamp((z-10)/22)*.8):c;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(2*(x+.5)/w-1)*cam.aspect/F,dy=(1-2*(y+.5)/h)/F,d=norm(add(cam.forward,add(mul(cam.right,dx),mul(cam.up,dy))));pixel(data,(y*w+x)*4,cast(cam.eye,d));}
 return {data,rays,covered};
}
export function framebufferBytes(w,h,bpp){return Math.ceil(w*h*bpp/8);}
