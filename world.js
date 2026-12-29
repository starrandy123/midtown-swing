// Midtown Swing: the phone city. Everything it draws comes from the maker's survey, baked into city.bin.
'use strict'
window.MidtownWorld=async function(T,scene,renderer){
const {min,max,floor,round,hypot,sin,cos,PI,abs}=Math
const unzip=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);let b=new Uint8Array(await r.arrayBuffer());
  if(b[0]===31&&b[1]===139)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return b}
const [cityBytes,reliefBytes,shadowBytes]=await Promise.all([unzip('city.bin'),unzip('relief.bin'),unzip('shadow.bin')])
const city=JSON.parse(new TextDecoder().decode(cityBytes))
// ground height: the maker's 16 m survey grid
const hb=reliefBytes.slice().buffer,[,HX,HZ,HW,HH,HD]=new Int32Array(hb,0,6),hv=new Int16Array(hb,24,HW*HH)
function height(x,z){const u=(x-HX)/HD,v=(z-HZ)/HD,i=floor(u),j=floor(v);if(i<0||j<0||i>=HW-1||j>=HH-1)return 12;const q=j*HW+i,s=u-i,t=v-j
  return .01*(s+t<=1?hv[q]*(1-s-t)+hv[q+1]*s+hv[q+HW]*t:hv[q+HW+1]*(s+t-1)+hv[q+HW]*(1-s)+hv[q+1]*(1-t))}
let seed=1234;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const hash=n=>{const v=sin(n*12.9898)*43758.5453;return v-floor(v)}

// ---------------- painted facade tiles (4 bays x 4 floors, 12 m x 14.4 m); alpha = glass
const N=512,LAYERS=10,atlas=new Uint8Array(N*N*4*LAYERS)
const cv=document.createElement('canvas'),mk=document.createElement('canvas');cv.width=cv.height=mk.width=mk.height=N
const g=cv.getContext('2d',{willReadFrequently:true}),m=mk.getContext('2d',{willReadFrequently:true})
const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
const glass=(x,y,w,h,a=255)=>{m.fillStyle=`rgb(${a},0,0)`;m.fillRect(x,y,w,h)}
function grain(n,a){for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(0,0,0,${a*rnd()})`:`rgba(255,255,255,${a*rnd()})`;g.fillRect(rnd()*N,rnd()*N,1+rnd()*3,1+rnd()*2)}}
function pane(x,y,w,h,opt={}){
  const tones=opt.tones||['#1d2b36','#243442','#2e4252','#172029','#35505f']
  const gr=g.createLinearGradient(x,y,x+w*.4,y+h);gr.addColorStop(0,tones[(rnd()*tones.length)|0]);gr.addColorStop(1,tones[(rnd()*tones.length)|0])
  box(gr,x,y,w,h);glass(x,y,w,h)
  const r=rnd()
  if(r<.3){const bh=h*(.15+rnd()*.5);box(['#cfc6b4','#b9b4a8','#d8d3c4','#8f8a80'][(rnd()*4)|0],x,y,w,bh);glass(x,y,w,bh,90)}
  else if(r<.36){box('#e8c98a',x,y,w,h);glass(x,y,w,h,40);box('#00000055',x+w*rnd()*.5,y+h*.4,w*.4,h*.6)}
  box('#ffffff14',x+w*.12,y,w*.14,h)
}
function punched(wall,joint,frame,sill,o){
  box(wall,0,0,N,N)
  if(o.brick)for(let y=0;y<N;y+=8){box(joint,0,y,N,1);for(let x=(y/8%2)*9;x<N;x+=18){box(joint,x,y,1,8);if(rnd()<.35){box(rnd()<.5?'#0000001c':'#ffffff18',x+1,y+1,16,7)}}}
  else for(let y=0;y<N;y+=32){box(joint,0,y,N,2);for(let x=(y/32%2)*32;x<N;x+=64)box(joint,x,y,2,32)}
  for(let f=0;f<4;f++){const y=f*128
    for(let b=0;b<4;b++){const x=b*128,wx=x+o.x,wy=y+o.y,w=o.w,h=o.h
      box(sill,wx-7,wy-13,w+14,9);box('#00000050',wx-7,wy-4,w+14,4)
      box(frame,wx-4,wy,w+8,h+4)
      pane(wx,wy+4,w/2-2,h-4);pane(wx+w/2+2,wy+4,w/2-2,h-4)
      box(frame,wx,wy+h*.45,w,4);box('#00000066',wx,wy+4,w,6);box('#00000040',wx,wy+4,5,h-4)
      box(sill,wx-9,wy+h+4,w+18,8);box('#00000055',wx-6,wy+h+12,w+12,6)
      if(o.ac&&rnd()<.22){box('#aaa9a4',wx+10,wy+h-20,42,24);box('#77766f',wx+14,wy+h-14,34,4);glass(wx+10,wy+h-20,42,24,0)}
    }
    if(o.pier)for(let b=0;b<=4;b++){box('#ffffff20',b*128-9,y,9,128);box('#00000030',b*128,y,8,128)}
  }
  if(o.course)box('#00000035',0,500,N,12),box(sill,0,490,N,10)
  grain(5000,.12)
}
function curtain(o){
  box(o.base,0,0,N,N);glass(0,0,N,N)
  for(let f=0;f<4;f++){const y=f*128
    for(let c=0;c<8;c++){const x=c*64;const gr=g.createLinearGradient(x,y,x+50,y+128);const t=o.tones;gr.addColorStop(0,t[(rnd()*t.length)|0]);gr.addColorStop(1,t[(rnd()*t.length)|0]);box(gr,x,y,64,128)
      if(rnd()<.18){box('#d5d8d266',x+3,y+28,58,8+rnd()*40)}
      if(rnd()<.08){box('#f3d79a99',x+3,y+28,58,92)}
    }
    box(o.spandrel,0,y,N,o.sh);glass(0,y,N,o.sh,120);box('#ffffff30',0,y+o.sh,N,3);box('#00000040',0,y,N,4)
  }
  for(let c=0;c<=8;c++){box(o.mullion,c*64-2,0,4,N);glass(c*64-2,0,4,N,40)}
  grain(1500,.06)
}
function shops(){
  box('#2a2826',0,0,N,N)
  // 16 m x 5.2 m: four shop fronts, canvas top = 5.2 m
  const names=['DELI','PIZZA','COFFEE','PHARMACY','OPTICAL','FLOWERS','BOOKS','DINER','BAKERY','SHOES','CAMERAS','NOODLES'],cols=['#8e1f22','#0f5a44','#17315e','#c58a1c','#222222','#6d2a5c','#e9e2d0']
  for(let s=0;s<4;s++){const x=s*128,c=cols[(rnd()*cols.length)|0]
    box('#b7ab97',x,0,128,120);for(let y=14;y<120;y+=30)box('#0000002a',x,y,128,2)
    box(c,x+5,128,118,74);g.fillStyle=c==='#e9e2d0'?'#222':'#fff8e8';g.font='900 '+(s%2?30:34)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(names[(s+((rnd()*8)|0))%12],x+64,166,108)
    const gr=g.createLinearGradient(0,205,0,512);gr.addColorStop(0,'#5a3f22');gr.addColorStop(.5,'#c99a55');gr.addColorStop(1,'#4a3b2a');box(gr,x+8,208,112,292);glass(x+8,208,112,292,150)
    for(let k=0;k<26;k++){box(['#e8d9b5','#7a2f25','#2f5d4b','#d7a23c','#30363f','#efefe8'][(rnd()*6)|0],x+14+rnd()*88,330+rnd()*140,6+rnd()*16,8+rnd()*26)}
    if(rnd()<.6){for(let k=0;k<8;k++){box(k%2?'#f1ece0':c,x+6+k*14.5,202,14.5,56)};box('#00000050',x+6,258,116,10)}
    box('#1c1b1a',x+62,230,4,270);box('#1c1b1a',x+8,208,112,6);box('#d9d4c8',x,200,7,312);box('#1c1b1a',x+8,492,112,20)
  }
}
function roof(){box('#6f6b64',0,0,N,N);grain(7000,.14);for(let i=0;i<22;i++){const w=20+rnd()*90,h=16+rnd()*70,x=rnd()*(N-w),y=rnd()*(N-h);box('#00000055',x+7,y+7,w,h);box(['#a9aaa6','#5d5b57','#8d8a82','#c2c0b8'][(rnd()*4)|0],x,y,w,h);for(let k=6;k<h;k+=9)box('#00000030',x+3,y+k,w-6,3)}for(let x=0;x<N;x+=128){box('#00000025',x,0,3,N);box('#00000025',0,x,N,3)}}
function trim(){box('#cfc5ae',0,0,N,N);box('#ffffff55',0,0,N,70);box('#00000025',0,180,N,30);for(let x=0;x<N;x+=43){box('#00000055',x,230,20,170);box('#ffffff35',x+20,230,5,170)}box('#00000070',0,420,N,92);grain(5000,.1)}
const paint=[
  ()=>punched('#cabd9f','#a89b7e','#4a443a','#ded3b8',{x:30,y:28,w:68,h:80,pier:true,course:true}),
  ()=>punched('#8b4436','#b9937f','#e6dfd0','#c9bda6',{brick:true,x:34,y:30,w:60,h:78,ac:true,course:true}),
  ()=>punched('#b28c62','#d3bd9b','#3a332b','#d8c6a2',{brick:true,x:26,y:28,w:76,h:80,pier:true,ac:true}),
  ()=>curtain({base:'#22444f',tones:['#2c5a6b','#3d7182','#1f4452','#547f8c','#22505e'],spandrel:'#24434c',mullion:'#9fb2b8',sh:26}),
  ()=>curtain({base:'#171a1e',tones:['#1a2027','#252c33','#11151a','#313a41','#20262c'],spandrel:'#15171a',mullion:'#4b4a47',sh:34}),
  ()=>curtain({base:'#c9cdcc',tones:['#263845','#34495a','#1d2b36','#425a69'],spandrel:'#d5d6d2',mullion:'#b8bcbb',sh:58}),
  ()=>punched('#8f9092','#6f7074','#26282b','#aeb0b2',{x:18,y:20,w:92,h:96,pier:true}),
  shops,roof,trim]
paint.forEach((fn,l)=>{m.fillStyle='#000';m.fillRect(0,0,N,N);fn()
  const c=g.getImageData(0,0,N,N).data,a=m.getImageData(0,0,N,N).data,o=l*N*N*4
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const s=((N-1-y)*N+x)*4,d=o+(y*N+x)*4;atlas[d]=c[s];atlas[d+1]=c[s+1];atlas[d+2]=c[s+2];atlas[d+3]=a[s]}
})
cv.width=cv.height=mk.width=mk.height=1
const tex=new T.DataArrayTexture(atlas,N,N,LAYERS)
tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true
tex.onUpdate=()=>{tex.image.data=null}

// ---------------- shared light: sun, sky, the baked street shadows, haze
const S=city.shadow
const shTex=new T.DataTexture(shadowBytes,S.w,S.h,T.RedFormat);shTex.magFilter=shTex.minFilter=T.LinearFilter;shTex.unpackAlignment=1;shTex.needsUpdate=true
const sun=new T.Vector3(...city.sun)
const U={shade:{value:shTex},box:{value:new T.Vector4(S.x0,S.z0,1/S.w,1/S.h)},sun:{value:sun},atlas:{value:tex},time:{value:0}}
const COMMON=`
uniform sampler2D shade; uniform vec4 box; uniform vec3 sun; uniform float time;
float lit(vec3 p){vec2 q=(p.xz-box.xy)*box.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.; float H=texture2D(shade,q).r*${(S.step*255).toFixed(1)}; return smoothstep(H-1.6,H+.4,p.y);}
vec3 skyCol(vec3 v){float y=max(0.,v.y);vec3 c=mix(vec3(.66,.74,.84),vec3(.11,.29,.68),pow(smoothstep(0.,.8,y),.55));float a=max(0.,dot(v,sun));return c+vec3(1.,.82,.55)*(.22*pow(a,6.)+1.5*pow(a,300.));}
vec3 lightOn(vec3 n,float l,float ao){vec3 amb=mix(vec3(.26,.22,.19),vec3(.44,.49,.58),n.y*.5+.5);return vec3(2.0,1.66,1.22)*max(0.,dot(n,sun))*l+amb*ao;}
vec3 haze(vec3 c,vec3 p){vec3 d=p-cameraPosition;float t=length(d);float f=1.-exp(-t*.00034);f=max(f,smoothstep(2600.,4300.,t));return mix(c,skyCol(normalize(vec3(d.x,max(.0,d.y)*.3+.015*t,d.z)/t))*1.02,f);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`
const OUT=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
const cityMat=new T.ShaderMaterial({uniforms:U,glslVersion:T.GLSL3,
  vertexShader:`attribute vec3 nrm; attribute vec4 tint; varying vec3 P,N,Tn; varying vec2 V; flat varying float L; varying float base;
  void main(){P=position;N=normalize(nrm);Tn=tint.rgb;L=floor(tint.a*255.+.5);V=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`precision highp sampler2DArray; uniform sampler2DArray atlas; varying vec3 P,N,Tn; varying vec2 V; flat varying float L; out vec4 O;
  ${COMMON}
  void main(){
    vec4 s=texture(atlas,vec3(V,L)); vec3 n=normalize(N); vec3 v=normalize(P-cameraPosition); float gl=s.a; vec3 c=s.rgb*Tn*2.;
    float l=lit(P+n*1.1); if(L==8.) l=lit(P+vec3(0,1.5,0));
    float ao=L==8.?1.:mix(.62,1.,smoothstep(0.,45.,P.y-14.));
    vec3 col=c*lightOn(n,l,ao);
    if(gl>.05){ vec3 r=reflect(v,n); vec2 cell=floor(vec2(V.x*4.,V.y*4.));
      vec3 sk=skyCol(vec3(r.x,abs(r.y),r.z));
      // the street opposite, as glass sees it: blocks of darker building against the sky
      vec2 q=vec2(atan(r.x,r.z)*9.+dot(P.xz,vec2(.021,.013)),r.y*7.+P.y*.035);
      float bh=h21(vec2(floor(q.x),3.))*4.2+P.y*-.012+1.4; float city=step(q.y,bh);
      vec3 town=mix(vec3(.10,.12,.14),vec3(.34,.31,.27),h21(floor(q*vec2(1.,3.))))*(.55+.6*step(.5,fract(q.y*3.)));
      sk=mix(sk,town,city*.85);
      float fr=.16+.55*pow(1.-max(0.,dot(-v,n)),3.);
      col=mix(col,sk*(.8+.4*h21(cell+L*7.))*mix(.75,1.,l),clamp(fr*gl*(L==7.?.45:1.2),0.,.85));
    }
    if(L==7.) col+=s.rgb*gl*.22;
    O=vec4(haze(col,P),1.);
    ${OUT.replace(/gl_FragColor/g,'O')}
  }`.replace('#include <tonemapping_fragment>','O.rgb=toneMapping(O.rgb);').replace('#include <colorspace_fragment>','O=linearToOutputTexel(O);')})

// ---------------- buildings
function builder(){return {p:[],n:[],u:[],t:[],i:[],v:0}}
const chunks=new Map()
const chunk=(x,z,far)=>{const k=(far?'f':'n')+floor(x/(far?800:240))+','+floor(z/(far?800:240));let c=chunks.get(k);if(!c){c=builder();c.far=far;chunks.set(k,c)}return c}
function vert(c,x,y,z,nx,ny,nz,u,v,tint,layer){c.p.push(x,y,z);c.n.push(round(nx*127),round(ny*127),round(nz*127));c.u.push(u,v);c.t.push(tint[0],tint[1],tint[2],layer);return c.v++}
function quad(c,a,b,y0,y1,nx,nz,u0,u1,v0,v1,tint,layer){
  const i=vert(c,a[0],y0,a[1],nx,0,nz,u0,v0,tint,layer);vert(c,b[0],y0,b[1],nx,0,nz,u1,v0,tint,layer);vert(c,b[0],y1,b[1],nx,0,nz,u1,v1,tint,layer);vert(c,a[0],y1,a[1],nx,0,nz,u0,v1,tint,layer)
  c.i.push(i,i+1,i+2,i,i+2,i+3)}
const area=r=>{let s=0;for(let i=0,k=r.length-1;i<r.length;k=i++)s+=(r[k][0]-r[i][0])*(r[k][1]+r[i][1]);return s/2}
const tintOf=(k,a=.14)=>{const l=1-a+hash(k)*a*2,w=(hash(k+7)-.5)*.1;return [round(128*l*(1+w)),round(128*l),round(128*l*(1-w))]}
function styleOf(id,look,h){
  if(look){const mat=look[2];if(/Red Brick|Brownstone|^Brick|Orange/.test(mat))return hash(id)<.65?1:2
    if(/Limestone|Stone|Marble|Stucco|Sandstone/.test(mat))return hash(id)<.85?0:2
    if(/Terra|Beige|Buff|Tan|Yellow|White/.test(mat))return hash(id)<.6?2:0
    if(/Glass|Steel/.test(mat))return 3+((hash(id)*2)|0)
    if(/Granite|Black/.test(mat))return 6}
  const year=look?look[1]:1960,r=hash(id*3+1)
  if(year&&year<1940)return r<.38?0:r<.62?2:r<.85?1:6
  if(h>70)return r<.34?3:r<.62?4:r<.8?5:r<.92?6:0
  return r<.22?0:r<.4?2:r<.58?1:r<.7?5:r<.82?6:r<.92?3:4
}
const streetWalls=[],towers=[]
function prism(c,id,base,top,found,rings,style,far){
  const groundY=height(rings[0][0][0],rings[0][0][1])
  const onStreet=found&&base<groundY+4
  if(found)base=min(base,groundY-1.5)
  const tint=tintOf(id,.16),shopTint=tintOf(id+3,.1),masonry=style<3
  rings.forEach((r,ri)=>{
    const s=(area(r)>0)!==(ri>0)?1:-1
    for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz);if(len<.2)continue
      // outward normal
      let nx=dz/len*s,nz=-dx/len*s;const A=s>0?b:a,B=s>0?a:b
      const bays=max(.25,round(len/3)/4),u0=hash(id+i)*4|0
      let y0=base
      const front=onStreet&&!far&&len>3.5&&top-groundY>7
      if(front){const gy=height((a[0]+b[0])/2,(a[1]+b[1])/2);const stall=max(.25,round(len/4)/4)
        quad(c,A,B,gy-.4,gy+4.8,nx,nz,u0*.25,u0*.25+stall,-.02,.98,shopTint,7);y0=gy+4.8
        quad(c,A,B,base,gy-.4,nx,nz,0,1,.9,1,tint,9)
        if(len>7)streetWalls.push({a:A,b:B,nx,nz,len,y:gy,top,id})}
      if(top>y0){const vtop=round((top-y0)/3.6)/4||(top-y0)/14.4
        quad(c,A,B,y0,top,nx,nz,u0*.25,u0*.25+bays,0,vtop,tint,style)}
      if(!far&&len>2.5&&top-base>8){ // cornice or parapet
        const o=masonry?.45:.12,h=masonry?1.1:.7,A2=[A[0]+nx*o,A[1]+nz*o],B2=[B[0]+nx*o,B[1]+nz*o]
        const t=masonry?tintOf(id+11,.12):[60,64,70]
        quad(c,A2,B2,top-h*.7,top+h*.45,nx,nz,0,len/6,0,1,t,9)
        if(front)quad(c,A2,B2,y0-.1,y0+.6,nx,nz,0,len/6,.1,.5,t,9)
      }
    }
  })
  const contour=rings[0].map(p=>new T.Vector2(p[0],p[1])),holes=rings.slice(1).map(r=>r.map(p=>new T.Vector2(p[0],p[1])))
  const tris=T.ShapeUtils.triangulateShape(contour,holes),pts=contour.concat(...holes),start=c.v,rt=tintOf(id+5,.22)
  for(const p of pts)vert(c,p.x,top,p.y,0,1,0,p.x/34,p.y/34,rt,8)
  for(const f of tris){const [p,q,r]=f.map(i=>pts[i]);const up=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)<0;c.i.push(start+f[0],start+f[up?1:2],start+f[up?2:1])}
  if(!far&&top-groundY>18&&hash(id*13+top)<(masonry?.3:.08)){const x=rings[0].reduce((q,p)=>q+p[0],0)/rings[0].length,z=rings[0].reduce((q,p)=>q+p[1],0)/rings[0].length;towers.push([x,top,z])}
}
for(const [id,base,top,found,rings,look] of city.near){
  if(!rings.length||rings[0].length<3)continue
  const style=styleOf(id,look,top-height(rings[0][0][0],rings[0][0][1]))
  prism(chunk(rings[0][0][0],rings[0][0][1],false),id,base,top,found,rings,style,false)
}
city.far.forEach(([base,top,found,ring],k)=>{if(ring.length>=3)prism(chunk(ring[0][0],ring[0][1],true),k+9e6,base,top,found,[ring],styleOf(k,null,top-base),true)})
// beyond the survey: a loose far town so no edge is ever seen
{const boxes=builder();boxes.far=true;chunks.set('town',boxes)
 for(let i=0;i<1700;i++){const a=rnd()*PI*2,d=2250+rnd()*rnd()*1900,x=-920+cos(a)*d,z=-4500+sin(a)*d
   if(z<-5200&&x>-1750&&x<300)continue
   const w=18+rnd()*40,dd=18+rnd()*40,top=25+rnd()*rnd()*rnd()*190+(rnd()<.06?90:0)
   const r=[[x,z],[x+w,z],[x+w,z+dd],[x,z+dd]];prism(boxes,i+5e6,0,top,false,[r],styleOf(i,null,top),true)}}
for(const c of chunks.values()){
  if(!c.v)continue
  const geo=new T.BufferGeometry()
  const attr=(name,arr,n,norm)=>{const a=new T.BufferAttribute(arr,n,norm);a.onUpload(function(){this.array=null});geo.setAttribute(name,a)}
  attr('position',new Float32Array(c.p),3);attr('nrm',new Int8Array(c.n),3,true);attr('uv',new Float32Array(c.u),2);attr('tint',new Uint8Array(c.t),4,true)
  geo.setIndex(new T.BufferAttribute(c.v>65535?new Uint32Array(c.i):new Uint16Array(c.i),1))
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=0;i<c.p.length;i+=3){x0=min(x0,c.p[i]);x1=max(x1,c.p[i]);y0=min(y0,c.p[i+1]);y1=max(y1,c.p[i+1]);z0=min(z0,c.p[i+2]);z1=max(z1,c.p[i+2])}
  geo.boundingSphere=new T.Sphere(new T.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),hypot(x1-x0,y1-y0,z1-z0)/2)
  geo.index.onUpload(function(){this.array=null})
  const mesh=new T.Mesh(geo,cityMat);mesh.matrixAutoUpdate=false;scene.add(mesh)
  c.p=c.n=c.u=c.t=c.i=null
}

// ---------------- streets
const LEVEL=[-.145,0,-.19,-.173,-.158,.007,-.135,.012,.017,.019,-.107,.014]
const COL=[0x66625d,0xa29b8f,0x57534f,0x55763a,0x6a6862,0xa29c8f,0x3f6475,0x5d8040,0x99958c,0x8a867e,0x4a4a4c,0x9a968d]
const groundMat=new T.ShaderMaterial({uniforms:U,
  vertexShader:`attribute vec4 tint; varying vec3 P; varying vec4 C; void main(){P=position;C=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 P; varying vec4 C; ${COMMON}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
  void main(){vec3 c=C.rgb;float k=floor(C.a*255.+.5);float dist=length(P-cameraPosition);float fine=1.-smoothstep(25.,110.,dist);
    if(k==1.){vec2 q=abs(fract(P.xz/1.6)-.5);float j=step(.485,max(q.x,q.y));c*=1.-j*.28*fine;c*=.9+.2*n2(P.xz*.45)+(h21(floor(P.xz*9.))-.5)*.18*fine;}
    else if((k==3.||k==7.)&&P.z<-5180.){c*=.7+.55*n2(P.xz*.16)+.25*n2(P.xz*1.3)-.12;c=mix(c,vec3(.19,.17,.07),smoothstep(.62,.85,n2(P.xz*.05))*.6);}
    else {if(k==3.)c=vec3(.085,.082,.078); if(k==7.)c=vec3(.2,.19,.17); c*=.9+.14*n2(P.xz*.35)+.1*n2(P.xz*1.7)*fine+(h21(floor(P.xz*7.))-.5)*.14*fine;}
    float sl=lit(P+vec3(0,.3,0)); vec3 col=c*(vec3(2.0,1.66,1.22)*sun.y*sl+vec3(.56,.54,.52));
    gl_FragColor=vec4(haze(col,P),1.);
    ${OUT}}`})
function flatMesh(pos,col,mat,order){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('tint',new T.Uint8BufferAttribute(col,4,true));geo.computeBoundingSphere()
  const o=new T.Mesh(geo,mat);o.matrixAutoUpdate=false;o.renderOrder=order||0;scene.add(o);return o}
const lin=h=>new T.Color(h).toArray().map(v=>round(v*255))
const tris=[]   // for asking what lies where
{const layers=new Map()
 for(const [s,p,I] of city.ground){let L=layers.get(s);if(!L)layers.set(s,L={p:[],c:[]})
   const col=lin(COL[s])
   for(let k=0;k<I.length;k+=3){const q=[I[k],I[k+1],I[k+2]].map(i=>[p[2*i],p[2*i+1]])
     const cross=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(cross>0){const t=q[1];q[1]=q[2];q[2]=t}
     const split=(a,b,c,depth)=>{const e=[hypot(a[0]-b[0],a[1]-b[1]),hypot(b[0]-c[0],b[1]-c[1]),hypot(c[0]-a[0],c[1]-a[1])],big=max(...e)
       if(big>24&&depth<7){const i=e.indexOf(big),v=[a,b,c],A=v[i],B=v[(i+1)%3],C=v[(i+2)%3],M=[(A[0]+B[0])/2,(A[1]+B[1])/2];split(A,M,C,depth+1);split(M,B,C,depth+1);return}
       for(const v of [a,b,c]){L.p.push(v[0],height(v[0],v[1])+LEVEL[s],v[1]);L.c.push(col[0],col[1],col[2],s)}}
     split(q[0],q[1],q[2],0)
     tris.push([q[0],q[1],q[2],s,LEVEL[s]])
   }}
 for(const [s,L] of [...layers].sort((a,b)=>LEVEL[a[0]]-LEVEL[b[0]])){const mat=groundMat.clone();mat.uniforms=U;mat.polygonOffset=true
   const rank=[...layers.keys()].sort((a,b)=>LEVEL[a]-LEVEL[b]).indexOf(s);mat.polygonOffsetFactor=-rank*.6;mat.polygonOffsetUnits=-rank*3;flatMesh(L.p,L.c,mat,-20+rank)}
}
// a base under everything, out to the horizon
{const p=[],c=[],col=lin(0x56585a),n=60,w=11000
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=-920-w/2+i*w/n,z=-4500-w/2+j*w/n,d=w/n
   for(const [a,b] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const X=x+a*d,Z=z+b*d;const park=Z<-5250&&X>-1650&&X<200
     p.push(X,min(height(X,Z),18)-2.2,Z);c.push(...(park?lin(0x4e6c36):col),park?3:2)}}
 flatMesh(p,c,groundMat,-30)}
const cells=new Map()
tris.forEach(t=>{const x0=floor(min(t[0][0],t[1][0],t[2][0])/20),x1=floor(max(t[0][0],t[1][0],t[2][0])/20),z0=floor(min(t[0][1],t[1][1],t[2][1])/20),z1=floor(max(t[0][1],t[1][1],t[2][1])/20)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=i*10000+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(t)}})
function surface(x,z){let s=-1,best=-9;for(const t of cells.get(floor(x/20)*10000+floor(z/20))||[]){if(t[4]<=best)continue;const [a,b,c]=t
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(z-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(z-c[1]))/d
  if(u>=-1e-4&&v>=-1e-4&&u+v<=1.0001){s=t[3];best=t[4]}}return s}
const isRoad=(x,z)=>{const s=surface(x,z);return s===2||s===0}
// paint: crosswalks and stop lines from the survey, lane lines down the avenues
{const p=[],c=[],white=lin(0xd9d8d2),yellow=lin(0xd8a62c)
 const rect=(x,z,ax,az,len,wid,col)=>{const bx=-az,bz=ax,v=[[-1,-1],[-1,1],[1,-1],[1,-1],[-1,1],[1,1]]
   for(const [i,j] of v){const X=x+ax*len/2*i+bx*wid/2*j,Z=z+az*len/2*i+bz*wid/2*j;p.push(X,height(X,Z)-.19+.035,Z);c.push(col[0],col[1],col[2],2)}}
 const roads=[]
 for(const [x,z,type,ang,w,len] of city.marks){const a=ang*1e-4,L=len/100,W=w/100
   if(L<2||L>40)continue
   const ax=cos(a),az=sin(a)
   if(type===0){for(let t=-L/2+.3;t<L/2;t+=1.2)rect(x+ax*t,z+az*t,-az,ax,min(W,4),.55,white)}
   else rect(x,z,ax,az,L,.4,white)}
 for(let z=-5180;z<-3700;z+=9){let start=null
   const sh=(z+4400)*.065
   for(let x=-1400;x<=-430;x+=.8){const r=isRoad(x+sh,z)&&isRoad(x+sh+.3,z+4.5)&&isRoad(x+sh-.3,z-4.5)
     if(r&&start===null)start=x
     if(!r&&start!==null){const w=x-start;if(w>8&&w<26){const lanes=round(w/3.4);for(let i=1;i<lanes;i++)rect(start+sh+i*w/lanes,z,.065,1,3.6,.16,white)}start=null}}}
 const mat=groundMat.clone();mat.uniforms=U;mat.polygonOffset=true;mat.polygonOffsetFactor=-8;mat.polygonOffsetUnits=-30;flatMesh(p,c,mat,-2)
}

// ---------------- things on the street, all instanced
const propMat=new T.ShaderMaterial({uniforms:U,vertexColors:true,
  vertexShader:`attribute float part; varying vec3 P,N,C; void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(instanceMatrix)*normal);C=color;
   #ifdef USE_INSTANCING_COLOR
   if(part>.5)C*=instanceColor;
   #endif
   gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 P,N,C; ${COMMON} void main(){vec3 n=normalize(N);float l=lit(P+vec3(0,.6,0));vec3 col=C*lightOn(n,l,.9);
   float gl=step(C.b,.09)*step(C.r,.03); vec3 vr=reflect(normalize(P-cameraPosition),n); col+=C*vec3(.34,.33,.31); col+=vec3(1.,.93,.8)*pow(max(0.,dot(vr,sun)),28.)*.5*l+skyCol(vec3(vr.x,abs(vr.y),vr.z))*(gl>0.?.22:.05);
   gl_FragColor=vec4(haze(col,P),1.); ${OUT}}`})
function merge(parts){const p=[],n=[],c=[],t=[]
  for(const [g0,color,m4,part] of parts){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m4)g.applyMatrix4(m4)
    const col=new T.Color(color),P=g.attributes.position,N=g.attributes.normal
    for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));c.push(col.r,col.g,col.b);t.push(part?1:0)}}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('normal',new T.Float32BufferAttribute(n,3));out.setAttribute('color',new T.Float32BufferAttribute(c,3));out.setAttribute('part',new T.Float32BufferAttribute(t,1));return out}
const at=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z)
const lie=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationZ(PI/2))
const dummy=new T.Object3D()
function instanced(geo,list,fn,mat=propMat){const o=new T.InstancedMesh(geo,mat,list.length);list.forEach((q,i)=>{dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);fn(q,dummy,i,o);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)});o.computeBoundingSphere();scene.add(o);return o}
// cars: a side profile pushed out to width (length along -z)
function profile(pts,w,bevel){const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new T.ExtrudeGeometry(s,{depth:w-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:2});g.translate(0,0,-(w-2*bevel)/2);g.rotateY(PI/2);return g}
const wheel=new T.CylinderGeometry(.34,.34,.24,12),hubc=new T.CylinderGeometry(.18,.18,.26,8)
const carParts=[[profile([[-2.3,.36],[2.25,.36],[2.34,.62],[2.28,.86],[1.55,1.0],[-1.6,1.02],[-2.28,.94],[-2.36,.6]],1.9,.1),0xffffff,null,true],
  [profile([[-1.62,1.0],[1.3,.99],[.62,1.52],[.2,1.58],[-.85,1.57],[-1.28,1.44]],1.66,.07),0x0d1418],
  [profile([[-1.08,1.54],[.34,1.54],[.28,1.62],[-.98,1.62]],1.62,.05),0xffffff,null,true],
  [new T.BoxGeometry(1.7,.16,.08),0xfff3d0,at(0,.72,-2.32)],[new T.BoxGeometry(1.7,.14,.08),0xc01810,at(0,.76,2.3)]]
for(const [x,z] of [[-.86,-1.45],[.86,-1.45],[-.86,1.45],[.86,1.45]])carParts.push([wheel,0x141414,lie(x,.34,z)],[hubc,0x9a9c9e,lie(x,.34,z)])
const taxiSign=[new T.BoxGeometry(.62,.2,.28),0xfdf2c8,at(0,1.73,.15)]
const taxiGeo=merge(carParts.concat([taxiSign])),carGeo=merge(carParts)
// where can a car drive: runs of road along each avenue
const lanes=[]
const SL=.065,at_=(x,z)=>x+(z+4400)*SL
for(let x=-1400;x<-430;x+=1.7){let z0=null
  for(let z=-3660;z>=-5210;z-=4){const xx=at_(x,z),ok=isRoad(xx,z)&&isRoad(xx-1.6,z)&&isRoad(xx+1.6,z)
    if(ok&&z0===null)z0=z
    if((!ok||z<=-5206)&&z0!==null){if(z0-z>220&&!lanes.some(l=>abs(l.x-x)<3.3&&l.z1<z0&&l.z0>z))lanes.push({x,z0,z1:z});z0=null}}}
const cars=[]
for(const l of lanes){const dir=floor((l.x+2000)/140)%2?1:-1;let z=l.z1+rnd()*30
  while(z<l.z0){const taxi=rnd()<.62;cars.push({bx:l.x,x:at_(l.x,z),z,z0:l.z0,z1:l.z1,dir,speed:6+rnd()*3,taxi,color:taxi?0xffc61e:[0xe9e9e6,0x17181a,0x8d9094,0x22304a,0x7a1d1a][(rnd()*5)|0]});z+=17+rnd()*60}}
for(let z=-3720;z>-5180;z-=6.4){const cx=-976+(z+3900)*.065;if(!isRoad(cx,z))continue
  for(const d of [-1,1]){let e=0;while(e<22&&isRoad(cx+d*(e+1),z))e++
    if(e>5&&e<22&&rnd()<.42){const x=cx+d*(e-.7);cars.push({bx:x-(z+4400)*.065,x,z,z0:z+1,z1:z-1,dir:d<0?1:-1,speed:0,taxi:rnd()<.2,color:[0xe9e9e6,0x17181a,0x8d9094,0x22304a,0x7a1d1a][(rnd()*5)|0]});if(cars[cars.length-1].taxi)cars[cars.length-1].color=0xffc61e}}}
const taxis=cars.filter(c=>c.taxi),others=cars.filter(c=>!c.taxi)
const moving=[]
for(const [list,geo] of [[taxis,taxiGeo],[others,carGeo]]){const o=instanced(geo,list,(q,d,i,o)=>{d.position.set(q.x,height(q.x,q.z)-.19,q.z);d.rotation.y=(q.dir<0?0:PI)+Math.atan(SL);o.setColorAt(i,new T.Color(q.color))});o.frustumCulled=false;moving.push({o,list})}
// lamps, signals, water towers
const pole=new T.CylinderGeometry(.09,.13,8,6)
instanced(merge([[pole,0x33383a,at(0,4,0)],[new T.BoxGeometry(2,.09,.09),0x33383a,at(1,7.9,0)],[new T.BoxGeometry(.6,.18,.3),0xd8d4c4,at(1.9,7.8,0)]]),city.lamps,(q,d)=>{d.position.set(q[0],height(q[0],q[1]),q[1]);d.rotation.y=-q[2]})
instanced(merge([[new T.CylinderGeometry(.11,.14,5.6,6),0x2e3234,at(0,2.8,0)],[new T.BoxGeometry(5,.12,.12),0x2e3234,at(2.5,5.5,0)],[new T.BoxGeometry(.36,1,.36),0xc99a12,at(4.6,5,0)],[new T.BoxGeometry(.2,.2,.4),0xc01810,at(4.6,5.3,0)]]),city.signals,(q,d)=>{d.position.set(q[0],height(q[0],q[1]),q[1]);d.rotation.y=-q[2]})
{const legs=[];for(const [x,z] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])legs.push([new T.BoxGeometry(.2,3,.2),0x37302a,at(x,1.5,z)])
 instanced(merge(legs.concat([[new T.CylinderGeometry(2,2,3.6,12),0x7a5636,at(0,4.8,0)],[new T.CylinderGeometry(2.08,2.08,.14,12),0x2b2723,at(0,4,0)],[new T.CylinderGeometry(2.08,2.08,.14,12),0x2b2723,at(0,5.8,0)],[new T.ConeGeometry(2.25,1.5,12),0x54463a,at(0,7.3,0)]])),towers.slice(0,300),(q,d)=>{d.position.set(q[0],q[1],q[2])})}
// people on the sidewalks
const person=merge([[new T.CylinderGeometry(.1,.09,.8,6),0x20242c,at(-.12,.4,0)],[new T.CylinderGeometry(.1,.09,.8,6),0x20242c,at(.12,.4,0)],[new T.CylinderGeometry(.23,.19,.68,8),0xffffff,at(0,1.14,0),true],[new T.SphereGeometry(.14,8,6),0x9b6a4c,at(0,1.64,0)]])
const people=[]
for(let tries=0;people.length<380&&tries<60000;tries++){const z=-5200+rnd()*1450,x=-976+(z+3900)*.065+(rnd()<.5?-1:1)*(6+rnd()*22);const s=surface(x,z);if(s===1||s===5||s===11||s===8)people.push({x,z,dir:rnd()<.5?0:PI,v:.7+rnd()*.7,color:[0x2b3a55,0x8c2f28,0xd9d5c8,0x2f4a36,0x111215,0xc48a2c,0x5a6b7d][(rnd()*7)|0]})}
const crowd=instanced(person,people,(q,d,i,o)=>{d.position.set(q.x,height(q.x,q.z),q.z);d.rotation.y=q.dir;o.setColorAt(i,new T.Color(q.color))});crowd.frustumCulled=false
// trees: leaf cards
{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')
 for(let i=0;i<1500;i++){const a=rnd()*PI*2,r=Math.sqrt(rnd())*112,px=128+cos(a)*r,py=128+sin(a)*r*.92;const l=26+rnd()*26+(128-py)*.12;x.fillStyle=`hsl(${80+rnd()*30},${38+rnd()*20}%,${l}%)`;x.beginPath();x.ellipse(px,py,4+rnd()*8,3+rnd()*5,rnd()*3,0,7);x.fill()}
 const lt=new T.CanvasTexture(c);lt.colorSpace=T.SRGBColorSpace
 const leaf=new T.ShaderMaterial({uniforms:{...U,map:{value:lt}},side:T.DoubleSide,
   vertexShader:`varying vec3 P; varying vec2 V; void main(){vec4 w=instanceMatrix*vec4(position,1.);P=w.xyz;V=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D map; varying vec3 P; varying vec2 V; ${COMMON} void main(){vec4 t=texture2D(map,V);if(t.a<.42)discard;vec3 col=t.rgb*(vec3(1.5,1.3,1.)*.95*lit(P+vec3(0,1,0))+vec3(.45,.56,.66));gl_FragColor=vec4(haze(col,P),1.);${OUT}}`})
 const cards=[];for(let i=0;i<3;i++){const g=new T.PlaneGeometry(1,1);g.applyMatrix4(new T.Matrix4().makeRotationY(i*PI/3).setPosition(0,.62,0));cards.push(g)}
 {const g=new T.PlaneGeometry(1,1);g.applyMatrix4(new T.Matrix4().makeRotationX(-PI/2).setPosition(0,.72,0));cards.push(g)}
 const geo=new T.BufferGeometry(),p=[],u=[],ix=[];cards.forEach((g,k)=>{p.push(...g.attributes.position.array);u.push(...g.attributes.uv.array);ix.push(...[...g.index.array].map(i=>i+k*4))});geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(ix)
 const trunk=new T.CylinderGeometry(.04,.06,.5,5);trunk.translate(0,.25,0)
 const groups=new Map()
 const add=(x,z,h)=>{const k=floor(x/400)+','+floor(z/400);if(!groups.has(k))groups.set(k,[]);groups.get(k).push([x,z,h])}
 for(const [x,z] of city.trees){const park=z<-5200;add(x,z,park?8+hash(x*z)*7:4.5+hash(x+z)*3)}
 for(let i=0;i<2600;i++){const x=-1600+rnd()*1700,z=-5270-rnd()*rnd()*2600;const s=surface(x,z);if(s<0||s===3||s===7)add(x,z,9+rnd()*8)}
 for(const list of groups.values()){instanced(geo,list,(q,d)=>{const h=q[2];d.position.set(q[0],height(q[0],q[1]),q[1]);d.scale.set(h*.82,h,h*.82);d.rotation.y=hash(q[0])*6},leaf)
   if(list[0][1]>-5500)instanced(merge([[trunk,0x4a3a2a]]),list,(q,d)=>{const h=q[2];d.position.set(q[0],height(q[0],q[1]),q[1]);d.scale.set(h*.6,h,h*.6)})}
}

// ---------------- the billboards of the square
{const W=1536,c=document.createElement('canvas');c.width=W;c.height=1536;const x=c.getContext('2d')
 const img=new Image();img.src='times-campaigns.webp';try{await img.decode()}catch(e){}
 if(img.width)x.drawImage(img,0,0,1536,1024)
 const word=(t,px,py,size,col,maxw,align='center')=>{x.font='900 '+size+'px "Helvetica Neue",Arial';x.fillStyle=col;x.textAlign=align;x.textBaseline='middle';x.fillText(t,px,py,maxw)}
 ;[['GLOW',20,470,'left'],['AMBRE',768,470,'center'],['RUN IT',1052,470,'left'],['ON TIME',20,982,'left'],['STACKED',768,560,'center'],['STEP UP',1052,560,'left']].forEach(([t,px,py,al])=>word(t,px,py,82,'#fff',470,al))
 const cards=[['#10214a','#fff','FIND YOUR','ANGLE.'],['#c8131f','#fff','BROADWAY','TONIGHT'],['#0f6b46','#fdf6dc','JUICY','CLUB'],['#6b1d8f','#ffd9f5','MIDNIGHT','MARKET'],['#f2b50c','#111','HOT','SLICE  24H'],['#0b0d12','#41e6ff','MIDTOWN','LIVE']]
 cards.forEach(([bg,fg,a,b],i)=>{const px=(i%3)*512,py=1024+floor(i/3)*256;x.fillStyle=bg;x.fillRect(px,py,512,256);x.strokeStyle=fg;x.lineWidth=8;x.strokeRect(px+14,py+14,484,228);word(a,px+256,py+92,86,fg,440);word(b,px+256,py+180,86,fg,440)})
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.onUpdate=()=>{c.width=c.height=1}
 const pos=[],uv=[],ix=[],frame=[],fix=[];let n=0,fn=0,k=0
 const near=city.near.filter(b=>{const p=b[4][0][0];return p[0]>-1180&&p[0]<-800&&p[1]>-4520&&p[1]<-3820})
 const inside=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))c=!c}return c}
 const blocked=(w,off,bw,y,ux,uz)=>{for(const f of [.05,.5,.95])for(const out of [.9,2.5,5]){const x=w.a[0]+ux*(off+bw*f)+w.nx*out,z=w.a[1]+uz*(off+bw*f)+w.nz*out
   for(const b of near)if(b[2]>y+.5&&b[1]<y+6&&inside(b[4][0],x,z))return true}return false}
 const walls=streetWalls.filter(w=>{const mx=(w.a[0]+w.b[0])/2,mz=(w.a[1]+w.b[1])/2;return mx>-1085&&mx<-890&&mz>-4440&&mz<-3700&&w.len>8&&surface(mx+w.nx*7,mz+w.nz*7)>=0})
 for(const w of walls){const ux=(w.b[0]-w.a[0])/w.len,uz=(w.b[1]-w.a[1])/w.len
   let y=w.y+5.6,tiers=0;const maxY=min(w.top-1,w.y+46)
   while(y<maxY-4&&tiers<4){const h=min(maxY-y,6+hash(w.id+tiers*3)*7);let off=.6
     while(off<w.len-5){const photo=hash(w.id*7+k)<.6,cell=(hash(k*31+w.id)*6)|0
       const bw=min(w.len-off-.5,photo?h:h*2);if(bw<4)break
       if(blocked(w,off,bw,y,ux,uz)){off+=bw+.6;k++;continue}
       const u0=photo?(cell%3)/3:(cell%3)/3,v0=photo?1-(floor(cell/3)+1)/3:(1-floor(cell/3))/6,du=1/3,dv=photo?1/3:1/6
       // crop to the board's shape
       const want=bw/h,have=photo?1:2;let cu=du,cvv=dv;if(want>have)cvv=dv*have/want;else cu=du*want/have
       const U0=u0+(du-cu)/2,V0=v0+(dv-cvv)/2
       const A=[w.a[0]+ux*off+w.nx*.7,w.a[1]+uz*off+w.nz*.7],B=[w.a[0]+ux*(off+bw)+w.nx*.7,w.a[1]+uz*(off+bw)+w.nz*.7]
       // viewer faces the wall: the walls run so that a->b reads left to right from outside
       pos.push(A[0],y,A[1],B[0],y,B[1],B[0],y+h,B[1],A[0],y+h,A[1]);uv.push(U0,V0,U0+cu,V0,U0+cu,V0+cvv,U0,V0+cvv);ix.push(n,n+2,n+1,n,n+3,n+2);n+=4
       const A2=[A[0]-ux*.25-w.nx*.08,A[1]-uz*.25-w.nz*.08],B2=[B[0]+ux*.25-w.nx*.08,B[1]+uz*.25-w.nz*.08]
       frame.push(A2[0],y-.25,A2[1],B2[0],y-.25,B2[1],B2[0],y+h+.25,B2[1],A2[0],y+h+.25,A2[1]);fix.push(fn,fn+2,fn+1,fn,fn+3,fn+2);fn+=4
       off+=bw+.6;k++}
     y+=h+.7;tiers++}
 }
 const mk2=(p,i,u,mat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(u)g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeBoundingSphere();scene.add(new T.Mesh(g,mat))}
 const glow=new T.ShaderMaterial({uniforms:{...U,map:{value:t}},side:T.DoubleSide,
   vertexShader:`varying vec3 P; varying vec2 V; void main(){P=position;V=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D map; varying vec3 P; varying vec2 V; ${COMMON} void main(){vec3 c=texture2D(map,V).rgb;c*=1.45;gl_FragColor=vec4(haze(c,P),1.);
   #include <colorspace_fragment>
   }`})
 mk2(pos,ix,uv,glow);mk2(frame,fix,null,new T.MeshBasicMaterial({color:0x14161a,side:T.DoubleSide}))
 window.__boards=k
}

// ---------------- sky
{const sky=new T.Mesh(new T.SphereGeometry(4800,32,16),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`varying vec3 d; ${COMMON}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
  void main(){vec3 v=normalize(d);vec3 c=skyCol(v);if(v.y>.02){vec2 w=v.xz/(v.y+.12)*1.7+vec2(time*.004,3.);float a=.55,s=0.;for(int i=0;i<5;i++){s+=a*n2(w);w=w*2.13+7.3;a*=.52;}
    float cl=smoothstep(.5,.78,s)*smoothstep(.02,.2,v.y);c=mix(c,vec3(1.05,1.05,1.07)-.22*smoothstep(.62,.9,s),cl*.85);}
   gl_FragColor=vec4(c,1.);${OUT}}`}))
 sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky)}

const q=new T.Object3D()
function update(dt,t){
  U.time.value=t
  for(const {o,list} of moving){list.forEach((c,i)=>{if(c.speed){c.z+=c.dir*c.speed*dt;if(c.z>c.z0)c.z=c.z1;if(c.z<c.z1)c.z=c.z0}c.x=at_(c.bx,c.z);q.position.set(c.x,height(c.x,c.z)-.19,c.z);q.rotation.y=(c.dir<0?0:PI)+Math.atan(SL);q.updateMatrix();o.setMatrixAt(i,q.matrix)});o.instanceMatrix.needsUpdate=true}
  people.forEach((p,i)=>{p.z+=(p.dir?1:-1)*p.v*dt;q.position.set(p.x,height(p.x,p.z)+abs(sin(t*6+i))*.05,p.z);q.rotation.y=p.dir;q.updateMatrix();crowd.setMatrixAt(i,q.matrix)});crowd.instanceMatrix.needsUpdate=true
}
return {height,surface,update,sun,counts:{cars:cars.length,taxis:taxis.length,lanes:lanes.length,walls:streetWalls.length}}
}
