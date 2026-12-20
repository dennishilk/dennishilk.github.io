import {F,sun,sky,fogColor} from './engine.js';
export function makeGPU(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL 2 unavailable');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 color; layout(location=3) in vec2 uv; layout(location=4) in float amount;
 uniform vec3 eye,right,up,forward; uniform float aspect,focal;
 out vec3 vNormal,vColor; out vec2 vUV; out float vAmount,vZ;
 void main(){vec3 p=position-eye;float z=dot(p,forward);gl_Position=vec4(dot(p,right)*focal/aspect,dot(p,up)*focal,z*1.004-0.2004,z);vNormal=normal;vColor=color;vUV=uv;vAmount=amount;vZ=z;}`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float; in vec3 vNormal,vColor; in vec2 vUV;in float vAmount,vZ;
 uniform sampler2D checker; uniform vec3 sun,fogColor;uniform bool lighting,fog;uniform int stage;out vec4 outColor;
 void main(){if(stage==0){outColor=vec4(vColor,1.);return;}if(stage==1){outColor=vec4(vec3(clamp(1.-(vZ-5.)/26.,0.,1.)),1.);return;}
 float l=stage==3&&lighting?.38+.62*max(0.,dot(normalize(vNormal),sun)):1.;
 vec3 c=vColor*l*mix(1.,texture(checker,vUV).r,vAmount);
 if(fog&&stage==3)c=mix(c,fogColor,clamp((vZ-10.)/22.,0.,1.)*.8);
 outColor=vec4(c,1.);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const loc=n=>gl.getUniformLocation(program,n),vec=(n,v)=>gl.uniform3fv(loc(n),v),int=(n,v)=>gl.uniform1i(loc(n),v),float=(n,v)=>gl.uniform1f(loc(n),v);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let offset=0;[3,3,3,2,1].forEach((size,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,48,offset*4);offset+=size;});
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);const texels=new Uint8Array(8*8*4);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=((x^y)&1)?179:255;texels.set([v,v,v,255],(y*8+x)*4);}
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,8,8,0,gl.RGBA,gl.UNSIGNED_BYTE,texels);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);int('checker',0);
 return (scene,cam,w,h,opt)=>{if(gl.isContextLost())throw Error('WebGL context lost');canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 const vertices=new Float32Array(scene.length*3*12);let i=0;for(const t of scene)for(let j=0;j<3;j++){vertices.set([...t.v[j],...t.n,...t.m.color,...t.uv[j],t.m.texture],i);i+=12;}
 gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STREAM_DRAW);for(const n of ['eye','right','up','forward'])vec(n,cam[n]);vec('sun',sun);vec('fogColor',fogColor);float('aspect',cam.aspect);float('focal',F);int('lighting',opt.light!==false);int('fog',!!opt.fog);int('stage',({flat:0,depth:1,texture:2,lit:3})[opt.stage]??3);
 gl.bindTexture(gl.TEXTURE_2D,tex);for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,opt.filter==='linear'?gl.LINEAR:gl.NEAREST);
 if(opt.depth!==false)gl.enable(gl.DEPTH_TEST);else gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(...(opt.stage==='depth'?[0,0,0]:sky),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,scene.length*3);
 if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw error');
 };
}
