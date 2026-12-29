// Midtown Swing: touch, camera, line and loop. The swing itself is the maker's: swing/physics.js (cable),
// swing/aim.js (what to catch), swing/hit.js (walls, roofs), swing/body.js + pose.js (the figure).
'use strict'
;(async()=>{
const T=THREE,{min,max,sin,cos,atan2,hypot,abs,exp,PI}=Math,V=T.Vector3
const clamp=(v,a,b)=>max(a,min(b,v)),angle=t=>atan2(sin(t),cos(t))
const film=/film/.test(location.hash)
const canvas=document.getElementById('c'),hint=document.getElementById('hint')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:film})
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.4,6000)
scene.add(new T.HemisphereLight(0xcfe0ff,0x8a7a68,1.9))
const sunLight=new T.DirectionalLight(0xfff0d8,3.2);scene.add(sunLight)
function resize(){const w=max(1,innerWidth),h=max(1,innerHeight)
  renderer.setPixelRatio(min(devicePixelRatio||1,2,Math.sqrt(1500000/(w*h))));renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.fov=w<h?76:56;cam.updateProjectionMatrix();if(window.__swing)renderer.render(scene,cam)}
resize();addEventListener('resize',resize)

const world=await MidtownWorld(T,scene,renderer)
sunLight.position.copy(world.sun)
// ---- the maker's collision city and solver
const bytes=await (await fetch('blocks.bin')).arrayBuffer()
const k={height:world.height,T,scene,camera:cam,time:{value:0},world:null}
const city=SwingCity(k,bytes);await city.ready
const hit=SwingHit(city),aim=SwingAim(city),phys=SwingPhysics
const body=SwingBody({T});scene.add(body.root)
const pose=SwingPose(body,()=>null)

// ---- the line: a thin ribbon that always faces the camera
const lineGeo=new T.BufferGeometry(),lp=new Float32Array(2*25*3),li=[]
lineGeo.setAttribute('position',new T.BufferAttribute(lp,3));for(let i=0;i<24;i++){const a=i*2;li.push(a,a+1,a+2,a+1,a+3,a+2)}lineGeo.setIndex(li)
const line=new T.Mesh(lineGeo,new T.MeshBasicMaterial({color:0xf4f6fa,side:T.DoubleSide,toneMapped:false}));line.frustumCulled=false;scene.add(line)
const knot=new T.Mesh(new T.IcosahedronGeometry(.17,1),line.material);scene.add(knot)
const hand=new V(),A=new V(),side=new V(),p=new V(),dirv=new V(),toCam=new V()
function drawLine(){
  const a=s.anchor
  line.visible=knot.visible=!!a;if(!a)return
  pose.hand(s.side,hand)
  const u=min(1,s.swingTime/.09);A.set(a.x,a.y,a.z);A.lerpVectors(hand,A,u)
  dirv.subVectors(A,hand)
  for(let i=0;i<=24;i++){const t=i/24;p.copy(hand).addScaledVector(dirv,t);p.y-=sin(PI*t)*(1-s.tension)*.25
    toCam.subVectors(cam.position,p);const d=toCam.length();side.crossVectors(dirv,toCam).normalize().multiplyScalar(max(.011,d*.0016))
    lp[i*6]=p.x+side.x;lp[i*6+1]=p.y+side.y;lp[i*6+2]=p.z+side.z;lp[i*6+3]=p.x-side.x;lp[i*6+4]=p.y-side.y;lp[i*6+5]=p.z-side.z}
  lineGeo.attributes.position.needsUpdate=true;knot.position.copy(A)
}

// ---- state
// Seventh Avenue runs a little off the grid's axis in the survey
const SL=.065,HEAD=-Math.atan(SL),ave=z=>-976+(z+3900)*SL
const s={},input={assist:1,lookAge:9,yaw:0,pitch:0,fx:0,fz:-1,dx:0,dz:0,pad:false,dive:false,reel:false,boost:false,steer:0,forward:0,swing:false,floor:0}
function reset(){
  const z=-4075,x=ave(z),y=world.height(x,z)+22
  Object.assign(s,{x,z,y,vx:0,vy:-10,vz:-38,yaw:HEAD,time:0,side:1,anchor:null,zip:null,trick:null,autoStyle:null,autoPhase:0,length:0,grounded:false,floor:world.height(x,z),wall:null,tension:0,landTime:8,launchTime:8,impact:0,swingTime:0,pattern:0,airKick:true})
  input.yaw=HEAD;input.pitch=0
}
reset()
let held=false,auto=true,arm=1,cool=0,flips=0,snap=true,snapCam=true,looked=9
const seq=['back','twist','front','flare']
const prev={}
function catchLine(){
  const a=aim.pick(s,input,arm,false,0)
  if(a&&phys.attach(s,a)){const safe=a.y-s.floor-7;if(safe>s.swingRadius)s.swingRadius=s.length=min(safe,s.swingRadius+16);s.side=a.side||arm;arm=-s.side;s.pattern=flips%4;s.autoStyle=null;s.autoPhase=0;s.lift=0;return true}
  return false
}
function letGo(){
  if(!s.anchor)return
  phys.release(s,true);cool=.16
  const h=s.y-s.floor
  if(s.vy>7&&h>14){s.autoStyle=seq[flips++%4];s.airStart=s.time;s.airSpan=min(1.25,.75+s.vy*.02);s.autoPhase=0;s.lift=.3}
}
function solve(dt){
  s.free=s.anchor?0:(s.free||0)+dt
  s.time+=dt;s.launchTime+=dt;s.landTime+=dt;looked+=dt;input.lookAge=looked
  input.floor=city.ground(s.x,s.z);cool-=dt
  // heading: the drag sets it; left alone it settles up the street
  const out=s.x<ave(s.z)-330||s.x>ave(s.z)+330||s.z<-5330||s.z>-3760
  let want=input.yaw
  if(out){const tz=s.z<-5330?-4900:s.z>-3760?-4300:s.z-140;want=atan2(ave(tz)-s.x,s.z-tz);input.yaw+=angle(want-input.yaw)*(1-exp(-dt*2.2))}
  else if(looked>1.6){const home=(s.z<-5120&&cos(input.yaw)>0?PI:s.z>-3850&&cos(input.yaw)<0?0:cos(input.yaw)>=0?0:PI)+HEAD
    const lean=clamp((ave(s.z)-s.x)*(cos(home)<0?-.012:.012),-.38,.38)
    input.yaw+=angle(home+lean-input.yaw)*(1-exp(-dt*(looked>4?1.1:.35)))}
  input.fx=sin(input.yaw);input.fz=-cos(input.yaw);input.dx=input.fx*.6;input.dz=input.fz*.6
  const want_=held||auto
  input.swing=want_
  if(auto){ // the opening swing, until a finger arrives
    if(s.anchor&&s.swingTime>.55&&s.vy>11)letGo()
    else if(!s.anchor&&cool<=0&&(s.free>.34&&s.vy<-3||s.vy<-9||s.y-s.floor<14&&s.vy<0))catchLine()
  }else if(want_){
    if(s.grounded){const r=max(22,hypot(s.vx,s.vz));s.vx=input.fx*r;s.vz=input.fz*r;s.vy=21;s.grounded=false;s.launchTime=0;cool=.12}
    else if(!s.anchor&&cool<=0&&(s.free>.34&&s.vy<-3||s.vy<-7||s.y-s.floor<16&&s.vy<2))catchLine()
  }
  if(s.wantRelease&&s.anchor){letGo();s.wantRelease=false}
  if(s.autoStyle){s.autoPhase=(s.time-s.airStart)/s.airSpan;if(s.autoPhase>=1||s.anchor||s.grounded||s.y-s.floor<6){s.autoStyle=null;s.autoPhase=0;s.lift=0}}
  prev.x=s.x;prev.y=s.y;prev.z=s.z
  phys.step(s,input,dt)
  if(s.anchor)SwingHang.pull?.(s,input,dt,0)
  hit.resolve(s,prev,input,dt)
  if(s.wall){ // never stick to glass: kick off and fly on
    const w=s.wall;input.yaw+=angle(atan2(ave(s.z-input.fz*-90)-s.x,-input.fz*90)-input.yaw)*.7;s.vx=w.x*9+sin(input.yaw)*24;s.vz=w.z*9-cos(input.yaw)*24;s.vy=max(s.vy,12);s.wall=null;s.anchor=null;cool=.1}
  if(s.grounded){s.anchor=null;if(!held){const sp=hypot(s.vx,s.vz);if(sp>9){s.vx*=9/sp;s.vz*=9/sp}s.vx+=(input.fx*7-s.vx)*dt*3;s.vz+=(input.fz*7-s.vz)*dt*3}}
  else s.floor=input.floor
  if(!Number.isFinite(s.x+s.y+s.z))reset()
  if(hypot(s.vx,s.vz)>.8)s.yaw+=angle(atan2(s.vx,-s.vz)-s.yaw)*(1-exp(-dt*14))
}

// ---- camera: behind and a little above, low when the swing is low
const view={dist:0,side:0,dy:0,free:null},camAt=new V(),look=new V(),want=new V(),smooth={vy:0,side:0}
function camera(dt){
  if(view.free){cam.position.set(...view.free.pos);cam.lookAt(...view.free.look);return}
  const a=snapCam?1:1-exp(-dt*7)
  smooth.vy+=(s.vy-smooth.vy)*(snapCam?1:1-exp(-dt*3))
  const yaw=input.yaw+view.side,pitch=clamp(input.pitch+smooth.vy*.006,-.7,.75)
  const tall=cam.aspect<1,dist=view.dist||(tall?4.7:5.4)
  const fx=sin(yaw),fz=-cos(yaw)
  want.set(s.x-fx*dist*cos(pitch),s.y+1.15-sin(pitch)*dist*.9,s.z-fz*dist*cos(pitch))
  want.y+=view.dy;want.y=max(want.y,city.ground(want.x,want.z)+1.2)
  const c=hit.clipCamera({x:s.x,y:s.y+.5,z:s.z},want,1.15);want.set(c.x,c.y,c.z)
  camAt.set(want.x-s.x,want.y-s.y,want.z-s.z)
  if(snapCam){smooth.ox=camAt.x;smooth.oy=camAt.y;smooth.oz=camAt.z}
  smooth.ox+=(camAt.x-smooth.ox)*a;smooth.oy+=(camAt.y-smooth.oy)*a;smooth.oz+=(camAt.z-smooth.oz)*a
  cam.position.set(s.x+smooth.ox,s.y+smooth.oy,s.z+smooth.oz)
  const up=s.anchor?clamp((s.anchor.y-s.y-6)*.1,0,tall?1.4:1.4):0;smooth.up=snapCam?up:(smooth.up||0)+(up-(smooth.up||0))*(1-exp(-dt*4));look.set(s.x+fx*7,s.y+.75+sin(pitch)*7+(tall?.6:.2)+smooth.up,s.z+fz*7);cam.lookAt(look)
  snapCam=false
}
let acc=0,time=0
function advance(dt){
  acc+=dt;while(acc>=1/120){solve(1/120);acc-=1/120}
  time+=dt;k.time.value=time
  pose.update(s,input,dt,snap);snap=false
  body.root.updateMatrixWorld(true)
  camera(dt);world.update(dt,time);drawLine()
}
const draw=()=>renderer.render(scene,cam)

// ---- touch: hold anywhere to swing, let go to fly, drag to look and steer
let pid=null,lx=0,ly=0
function first(){if(auto){auto=false;hint.style.display='none';document.getElementById('credit').style.display='none'}}
canvas.addEventListener('pointerdown',e=>{e.preventDefault();first();pid=e.pointerId;lx=e.clientX;ly=e.clientY
  try{canvas.setPointerCapture(pid)}catch(_){}
  held=true;cool=min(cool,0)})
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return
  const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY
  if(abs(dx)+abs(dy)<.5)return
  input.yaw=angle(input.yaw+dx*.0065);input.pitch=clamp(input.pitch-dy*.004,-.75,.7);looked=0})
const up=e=>{if(e.pointerId!==pid)return;pid=null;held=false;letGo()}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
canvas.addEventListener('contextmenu',e=>e.preventDefault())
for(const t of ['touchstart','touchmove','gesturestart'])document.addEventListener(t,e=>e.preventDefault(),{passive:false})
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){first();held=true}if(e.code==='ArrowLeft'){input.yaw-=.12;looked=0}if(e.code==='ArrowRight'){input.yaw+=.12;looked=0}if(e.code==='KeyR')reset()})
addEventListener('keyup',e=>{if(e.code==='Space'){held=false;letGo()}})
window.__MOSA_CONTROLS={actions:[{id:'swing',touch:'#c',keys:['Space']}]}
window.__MOSA_TOUR=[[-4050,HEAD],[-4500,HEAD],[-4950,HEAD],[-4700,PI+HEAD],[-4200,PI+HEAD]].map(([z,yaw],i)=>({name:'midtown '+i,go(){const x=ave(z);Object.assign(s,{x,z,y:world.height(x,z)+45,vx:sin(yaw)*24,vz:-cos(yaw)*24,vy:-3,anchor:null,autoStyle:null,grounded:false});input.yaw=yaw;snap=snapCam=true}}))

// ---- run
advance(1/60);draw()
if(window.__MOSA_BOOT)window.__MOSA_BOOT.ok=true
window.__swing={s,input,advance,draw,reset,body,city,idle(dt){time+=dt;k.time.value=time;world.update(dt,time);camera(dt);draw()},renderer,world,scene,cam,
  get held(){return held},get auto(){return auto},view,snapCamera(){snapCam=true},still(){snapCam=true;body.root.updateMatrixWorld(true);camera(1/30);drawLine();draw()},
  press(x,y){canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,clientX:x,clientY:y,bubbles:true}))},
  move(x,y){canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:x,clientY:y,bubbles:true}))},
  release(){canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true}))}}
if(!film){let last=performance.now()
  renderer.setAnimationLoop(now=>{const dt=clamp((now-last)/1000,0,.05);last=now;if(dt>0){advance(dt);draw()}})}
})().catch(e=>{console.error(e&&e.stack||String(e));const h=document.getElementById('hint');if(h){h.style.display='';h.textContent='Could not start: '+(e&&e.message||e)}})
