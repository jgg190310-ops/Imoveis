(function(){
var stage=document.getElementById("stage"),cv=document.getElementById("cv"),fb=document.getElementById("fb");
if(!window.THREE){fb.style.display="grid";return}
var T=THREE,renderer;
try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){fb.style.display="grid";return}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
var scene=new T.Scene();
var camera=new T.PerspectiveCamera(38,1,.5,200);
scene.add(new T.HemisphereLight(0xcfe6f2,0x7a6a4c,.55));
var sun=new T.DirectionalLight(0xffe9c8,.8);sun.position.set(-14,24,16);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);var sc=sun.shadow.camera;sc.left=-22;sc.right=22;sc.top=22;sc.bottom=-22;sc.near=1;sc.far=70;sun.shadow.bias=-.0006;
scene.add(sun);

var mats={};
function M(c,o){var k=c+JSON.stringify(o||{});if(!mats[k])mats[k]=new T.MeshStandardMaterial(Object.assign({color:c,roughness:.9,metalness:0},o||{}));return mats[k]}
function box(g,w,h,d,x,y,z,c,o){ // y = base
  var m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==="object"&&c.isMaterial?c:M(c,o));
  m.position.set(x,y+h/2,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
function cyl(g,rt,rb,h,x,y,z,c,seg){var m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||10),M(c));m.position.set(x,y+h/2,z);m.castShadow=true;g.add(m);return m}

var root=new T.Group();scene.add(root);
var ext=new T.Group(),gnd=new T.Group(),upp=new T.Group();root.add(ext,gnd,upp);

/* terreno */
box(ext,26,.3,19.2,0,-.3,0,0xc9bf9f);
box(ext,16.4,.04,3.9,-4.4,0,7.55,0xa9a9a0);       // garagem na frente
/* muros de pedra */
var stone=0xb89c78;
box(ext,26,2.6,.4,0,0,-9.3,stone);
box(ext,.4,2.6,19,-12.8,0,0,stone);
box(ext,.4,2.6,19,12.8,0,0,stone);
box(ext,26,.7,.4,0,0,9.4,stone);
/* palmeiras */
function palm(x,z,h){cyl(ext,.14,.22,h,x,0,z,0x7a5b3a,7);for(var i=0;i<7;i++){var a=i/7*Math.PI*2;var l=new T.Mesh(new T.ConeGeometry(.38,2.2,4),M(0x2f8f4e));l.position.set(x+Math.cos(a)*.8,h+.1,z+Math.sin(a)*.8);l.rotation.z=Math.cos(a)*1.2;l.rotation.x=-Math.sin(a)*1.2;l.castShadow=true;ext.add(l)}}
palm(-11.5,-1,5.4);palm(-11.3,3,4.6);palm(11.5,7,5);palm(4.5,-8.4,4.2);
/* carros (6 vagas na frente) */
[[-10.6,0xc0392b],[-8.3,0x2c3e50],[-6,0xecf0f1],[-3.7,0x7f8c8d],[-1.4,0x2980b9],[.9,0xf1c40f]].forEach(function(c){
  box(ext,1.5,.55,3,c[0],.05,7.5,c[1]);box(ext,1.3,.45,1.5,c[0],.6,7.4,0xcfe6ef);
});
/* piscina gradeada */
box(ext,12.4,.12,6.4,-5.6,0,2.4,0xd9cfb4);                // deck
box(ext,10.2,.14,4.4,-5.6,.12,2.4,0x2a88a0);              // borda azulejo
var water=box(ext,9.8,.06,4,-5.6,.24,2.4,0x2aa8cf,{roughness:.2,metalness:.05,emissive:0x0b5d78,emissiveIntensity:.12});
water.castShadow=false;
(function(){var x0=-11.8,x1=.6,z0=-.8,z1=5.6,n;
  for(n=0;n<=12;n++){box(ext,.06,1,.06,x0+n*(x1-x0)/12,.12,z1,0xffffff);box(ext,.06,1,.06,x0+n*(x1-x0)/12,.12,z0,0xffffff)}
  for(n=1;n<6;n++){box(ext,.06,1,.06,x0,.12,z0+n*(z1-z0)/6,0xffffff);box(ext,.06,1,.06,x1,.12,z0+n*(z1-z0)/6,0xffffff)}
  box(ext,x1-x0,.05,.05,(x0+x1)/2,1.1,z1,0xffffff);box(ext,x1-x0,.05,.05,(x0+x1)/2,1.1,z0,0xffffff);
  box(ext,.05,.05,z1-z0,x0,1.1,(z0+z1)/2,0xffffff);box(ext,.05,.05,z1-z0,x1,1.1,(z0+z1)/2,0xffffff);
})();
box(ext,.3,2,.3,-3,0,5.2,0xb0b8bd);box(ext,.5,.1,.5,-3,2,5.2,0xb0b8bd);       // chuveirão

/* casa: 2 pavimentos */
var Z0=-7.2,Z1=-2.4,ZC=(Z0+Z1)/2,D=Z1-Z0;
var X0=-11.5,X1=5.5,W=X1-X0,XC=(X0+X1)/2;
var H1=3.1,H2=2.9,SL=.3;
var wall=0xf1e2b0,part=0xf6ecd0;
function room(g,x0,x1,y,c){box(g,x1-x0,.12,D,(x0+x1)/2,y,ZC,c)}
room(gnd,X0,-5.5,0,0xe5d8bd);       // sala
room(gnd,-5.5,-2,0,0xd9c9a8);       // copa
room(gnd,-2,1.5,0,0xdfe6e3);        // cozinha
room(gnd,1.5,4,0,0xe3d3b8);         // quarto
room(gnd,4,X1,0,0xdce3e2);          // banheiro
box(gnd,W,H1,.3,XC,0,Z0-.1,wall);
box(gnd,.3,H1,D,X0,0,ZC,wall);
box(gnd,.3,1.25,D,X1,0,ZC,part);
[-5.5,-2,1.5,4].forEach(function(p){box(gnd,.22,1.25,D,p,0,ZC,part)});
[-9,-3.7,.3,2.7].forEach(function(p){box(gnd,1.3,1.2,.05,p,1.3,Z0+.07,0x8fc7dc,{roughness:.2})});
// sala: sofás + tv
box(gnd,3.6,.55,1.1,-8.8,.12,-3.4,0x7b6aa0);box(gnd,1.1,.55,2.4,-10.7,.12,-4.8,0x7b6aa0);
box(gnd,1.8,.12,.8,-8.3,.45,-4.5,0x6d4e36);box(gnd,.5,.9,1.5,-6.3,0,-6.6,0x2a2a2a);
// copa: mesa com 6 cadeiras
box(gnd,2,.1,1.1,-3.75,.75,-5,0x6d4a2f);cyl(gnd,.08,.08,.7,-3.75,.05,-5,0x5a3a22);
[-4.4,-3.75,-3.1].forEach(function(x){box(gnd,.42,.5,.42,x,0,-4.15,0x5a3a22);box(gnd,.42,.5,.42,x,0,-5.85,0x5a3a22)});
// cozinha: bancada + geladeira + fogão
box(gnd,3,.95,.75,-.6,0,-6.7,0xffffff);box(gnd,3,.1,.8,-.6,.95,-6.7,0x3a3a3a);box(gnd,.9,.05,.6,-1.2,1.05,-6.7,0x222222);
box(gnd,.9,2.1,.9,-1.7,0,-4.2,0xdadada);
// quarto: cama de casal + armário
box(gnd,2,.45,2.1,2.7,.12,-5.3,0xd8c79a);box(gnd,1.8,.22,.55,2.7,.55,-6.3,0xffffff);box(gnd,.6,2,1.4,3.6,0,-3.2,0x8a5a36);
// banheiro
box(gnd,.7,.4,.7,4.8,.12,-6.4,0xffffff);box(gnd,.9,.1,.9,4.8,.12,-3.5,0xb8dfe8);

/* área gourmet externa (coberta) */
var GX0=5.5,GX1=12.4,GZ0=-7.2,GZ1=-.2,GC=(GZ0+GZ1)/2;
box(gnd,GX1-GX0,.12,GZ1-GZ0,(GX0+GX1)/2,0,GC,0xc66f4b);
box(gnd,GX1-GX0,H1,.3,(GX0+GX1)/2,0,GZ0-.1,wall);
[[GX0+.2,GZ1-.2],[GX1-.3,GZ1-.2],[GX0+.2,-3.7],[GX1-.3,-3.7]].forEach(function(p){box(gnd,.25,H1,.25,p[0],0,p[1],0xf3ead0)});
var roof=box(gnd,GX1-GX0,.18,GZ1-GZ0+.8,(GX0+GX1)/2,H1,GC+.2,0x9aa9ae,{transparent:true,opacity:.28});roof.castShadow=false;
box(gnd,GX1-GX0,.14,.6,(GX0+GX1)/2,H1-.15,GZ1+.55,0x2a6fd0);            // toldo azul
// bancada: geladeira, pia, fogão
box(gnd,.9,2,.9,6.2,0,-6.7,0xdadada);
box(gnd,3.2,.95,.75,8.4,0,-6.7,0xffffff);box(gnd,3.2,.1,.8,8.4,.95,-6.7,0x3a3a3a);box(gnd,.9,.06,.6,9.2,1.05,-6.7,0x222222);box(gnd,.6,.08,.45,7.4,1.05,-6.7,0x9fb4bd);
// churrasqueira de tijolo
box(gnd,1.4,.9,1,11.5,0,-6.5,0xb04d2c);box(gnd,1.4,.5,.8,11.5,.9,-6.5,0x9c4023);box(gnd,.6,2.3,.6,11.5,1.4,-6.75,0xa04526);
// mesa de 10 lugares
box(gnd,4.4,.12,1,8.6,.8,-4.6,0x7a4a2a);[-1.8,1.8].forEach(function(x){box(gnd,.15,.8,.9,8.6+x,0,-4.6,0x7a4a2a)});
box(gnd,4.4,.4,.35,8.6,0,-5.5,0x6a3f22);box(gnd,4.4,.4,.35,8.6,0,-3.7,0x6a3f22);
// sinuca
box(gnd,2.8,.75,1.4,8.2,0,-1.6,0x5a3a22);box(gnd,2.5,.1,1.1,8.2,.75,-1.6,0x1f7a4a);
// dois banheiros
box(gnd,1.2,1.25,1.2,11.6,0,-3.4,0xf6ecd0);box(gnd,1.2,1.25,1.2,11.6,0,-1.5,0xf6ecd0);
/* laje + varanda da casa */
box(upp,W,SL,D+1.8,XC,H1,ZC+.9,0xe8dfc6);
var yu=H1+SL;
for(var i=0;i<=17;i++){box(upp,.07,.95,.07,X0+.2+i*(W-.4)/17,yu,Z1+1.55,0xffffff)}
box(upp,W,.07,.08,XC,yu+.95,Z1+1.55,0xffffff);box(upp,W,.07,.08,XC,yu+.15,Z1+1.55,0xffffff);
/* 2º pavimento: suíte + salão em 3 ambientes */
box(upp,-5-X0,.1,D,(X0-5)/2,yu,ZC,0xe3d3b8);       // suíte
box(upp,X1+5,.1,D,(X1-5)/2,yu,ZC,0xd9c9a8);        // salão
box(upp,W,H2,.3,XC,yu,Z0-.1,wall);
box(upp,.3,H2,D,X0,yu,ZC,wall);box(upp,.3,H2,D,X1,yu,ZC,wall);
box(upp,.22,1.25,D,-5,yu,ZC,part);
[-9,-3,1.5,4.2].forEach(function(p){box(upp,1.4,1.2,.05,p,yu+1.2,Z0+.07,0x8fc7dc,{roughness:.2})});
// suíte: casal, beliche, solteiro, armário
box(upp,1.9,.45,2.1,-9.6,yu+.1,-5.2,0xd8c79a);box(upp,1.8,.22,.55,-9.6,yu+.5,-6.2,0xffffff);
box(upp,.95,.5,2,-7.2,yu+.1,-5.9,0xcfd6d9);box(upp,.95,.5,2,-7.2,yu+1.3,-5.9,0xcfd6d9);
box(upp,.9,.4,1.9,-6.2,yu+.1,-3.6,0xd8c79a);box(upp,.7,2.1,1.6,-10.8,yu,-3.1,0x8a5a36);
// salão: (1) cama box, (2) tv + sofás, (3) estar com mesa 4 cadeiras + sofá-cama
box(upp,1.9,.5,2.1,-3.9,yu+.1,-5.3,0xd8c79a);box(upp,1.7,.22,.5,-3.9,yu+.6,-6.3,0xffffff);
box(upp,.5,.9,1.4,-1.7,yu,-6.7,0x2a2a2a);box(upp,3,.5,1,-.4,yu+.1,-4.2,0x7b6aa0);box(upp,1,.5,1.6,1,yu+.1,-5.4,0x7b6aa0);
box(upp,1.6,.1,1,3.4,yu+.75,-6.1,0x6d4a2f);cyl(upp,.07,.07,.7,3.4,yu+.05,-6.1,0x5a3a22);
[2.8,4].forEach(function(x){box(upp,.4,.5,.4,x,yu,-5.1,0x5a3a22);box(upp,.4,.5,.4,x,yu,-7,0x5a3a22)});
box(upp,1.9,.45,.9,4.3,yu+.1,-3.3,0xd0c1a4);

/* caixa para centralizar: foco de câmera */
var TARGET=new T.Vector3(0,1.4,.2);
function homeR(){var w=stage.clientWidth||1,h=stage.clientHeight||1,a=w/h;return a<.8?50:a<1.3?44:37}
var view={th:.55,ph:1.0,r:homeR(),tx:TARGET.x,ty:TARGET.y,tz:TARGET.z};
var goal=Object.assign({},view);
var spin=false;
function applyCam(){
  camera.position.set(view.tx+view.r*Math.sin(view.ph)*Math.sin(view.th),view.ty+view.r*Math.cos(view.ph),view.tz+view.r*Math.sin(view.ph)*Math.cos(view.th));
  camera.lookAt(view.tx,view.ty,view.tz);
}
function size(){
  var w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  var base=w/h<.8?58:w/h<1.3?46:38;camera.fov=base;camera.updateProjectionMatrix();
}
new ResizeObserver(function(){size()}).observe(stage);size();(function(){var h=HOMEf();Object.assign(view,h);Object.assign(goal,h)})();

/* pontos clicáveis */
var PINS=[
 {n:"Piscina",p:[-5.6,.9,2.4],img:"piscina-1",t:"Piscina gradeada",d:"Piscina cercada por grade, com chuveirão por perto.",g:{th:.2,ph:1.0,r:19,tx:-5,ty:.5,tz:2.4},lvl:"g"},
 {n:"Área gourmet",p:[8.6,2.2,-4.6],img:"area-gourmet",t:"Área gourmet",d:"Mesa de 10 lugares, churrasqueira, fogão, geladeira, pia, sinuca e dois banheiros.",g:{th:-.2,ph:.95,r:17,tx:8.4,ty:.8,tz:-3.7},lvl:"g"},
 {n:"Sala",p:[-8.5,1.9,-4.4],img:"sala-2",t:"Sala de estar",d:"Sala com TV e jogo de sofá no andar térreo.",g:{th:.1,ph:.95,r:16,tx:-8.5,ty:.8,tz:-4.5},lvl:"g"},
 {n:"Cozinha",p:[-.6,2.2,-5.6],img:"cozinha",t:"Cozinha completa",d:"Utensílios, micro-ondas, geladeira, filtro e fogão. Ao lado, a copa com mesa de 6 cadeiras.",g:{th:.05,ph:.95,r:15,tx:-2,ty:.8,tz:-5},lvl:"g"},
 {n:"Quarto",p:[2.7,1.9,-5.2],img:"quarto-1",t:"Quarto do térreo",d:"Quarto com cama de casal e banheiro.",g:{th:.05,ph:.95,r:14,tx:2.7,ty:.8,tz:-5},lvl:"g"},
 {n:"Suíte",p:[-8.2,H1+SL+2.1,-5.2],img:"quarto-2",t:"Suíte do andar superior",d:"Cama de casal, beliche, cama de solteiro e armário. Vista pra piscina.",g:{th:.1,ph:.9,r:18,tx:-8,ty:H1+1.2,tz:-4.8},lvl:"u"},
 {n:"Salão",p:[.5,H1+SL+2.1,-5.2],img:"sala-1",t:"Salão em três ambientes",d:"Cama box de casal, espaço de TV com sofás e estar com mesa de 4 cadeiras e sofá-cama.",g:{th:.1,ph:.9,r:18,tx:0,ty:H1+1.2,tz:-4.8},lvl:"u"}
];
var pinEls=[],infoEl=document.getElementById("info");
PINS.forEach(function(p,i){
  var b=document.createElement("button");b.className="pin";b.innerHTML="<i></i><span>"+p.n+"</span>";b.setAttribute("aria-label",p.n);
  b.addEventListener("pointerdown",function(e){e.stopPropagation()});
  b.addEventListener("click",function(e){e.stopPropagation();openInfo(p)});
  stage.appendChild(b);pinEls.push(b);p.v=new T.Vector3(p.p[0],p.p[1],p.p[2]);
});
function openInfo(p){
  document.getElementById("infoImg").src="img/"+p.img+".jpg";
  document.getElementById("infoImg").alt=p.t;
  document.getElementById("infoT").textContent=p.t;
  document.getElementById("infoP").textContent=p.d;
  infoEl.classList.add("on");
  if(p.lvl==="u"&&mode==="ground")setMode("all");
  spin=false;spinBtn.classList.remove("on");
  goal=Object.assign({},view,p.g);
}
document.getElementById("infoX").onclick=function(){infoEl.classList.remove("on")};

/* modos */
var mode="all",btns=[].slice.call(stage.querySelectorAll("[data-view]")),spinBtn=document.getElementById("spin");
function setMode(m){
  mode=m;gnd.visible=m!=="upper";upp.visible=m!=="ground";
  upp.position.y=(m==="upper")?-(H1+SL):0;
  btns.forEach(function(b){b.classList.toggle("on",b.dataset.view===m)});
}
function HOMEf(){var n=(stage.clientWidth/stage.clientHeight)<.8;return {th:n?.4:.55,ph:n?.85:1.0,r:homeR(),tx:TARGET.x,ty:TARGET.y,tz:TARGET.z}}
btns.forEach(function(b){b.onclick=function(e){e.stopPropagation();setMode(b.dataset.view);infoEl.classList.remove('on');goal=HOMEf();}});
spinBtn.onclick=function(e){e.stopPropagation();spin=!spin;spinBtn.classList.toggle("on",spin)};
document.getElementById("top").onclick=function(e){e.stopPropagation();spin=false;spinBtn.classList.remove("on");goal=Object.assign({},view,{ph:.18,th:0,r:homeR()*.92,tx:TARGET.x,ty:TARGET.y,tz:TARGET.z})};

/* controle por arrasto/pinça/roda */
var ptrs={},lastD=0,drag=null;
stage.addEventListener("pointerdown",function(e){
  if(e.target.closest&&(e.target.closest(".ctrl")||e.target.closest(".info")||e.target.closest(".pin")))return;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};drag={x:e.clientX,y:e.clientY};spin=false;spinBtn.classList.remove("on");
  try{stage.setPointerCapture(e.pointerId)}catch(_){}
});
stage.addEventListener("pointermove",function(e){
  var p=ptrs[e.pointerId];if(!p)return;
  var ids=Object.keys(ptrs);
  if(ids.length===2){
    ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
    var a=ptrs[ids[0]],b=ptrs[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
    if(lastD){goal.r=Math.min(70,Math.max(7,goal.r*(lastD/d)));}
    lastD=d;return;
  }
  var dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  goal.th-=dx*.0075;
  if(e.pointerType==="mouse")goal.ph=Math.min(1.45,Math.max(.15,goal.ph-dy*.006));
  view.th=goal.th;view.ph=goal.ph;
});
function up(e){delete ptrs[e.pointerId];lastD=0}
stage.addEventListener("pointerup",up);stage.addEventListener("pointercancel",up);stage.addEventListener("lostpointercapture",up);
stage.addEventListener("wheel",function(e){e.preventDefault();goal.r=Math.min(70,Math.max(7,goal.r*(1+e.deltaY*.0012)))},{passive:false});

/* laço */
var tmp=new T.Vector3(),vis=true;
new IntersectionObserver(function(es){vis=es[0].isIntersecting;document.body.classList.toggle('in-tour',vis)}).observe(stage);
function lerp(a,b,t){return a+(b-a)*t}
function frame(){
  requestAnimationFrame(frame);
  if(!vis)return;
  if(spin)goal.th+=.0035;
  var k=.12;
  view.th=lerp(view.th,goal.th,k);view.ph=lerp(view.ph,goal.ph,k);view.r=lerp(view.r,goal.r,k);
  view.tx=lerp(view.tx,goal.tx,k);view.ty=lerp(view.ty,goal.ty,k);view.tz=lerp(view.tz,goal.tz,k);
  applyCam();renderer.render(scene,camera);stage.classList.toggle('zoomed',view.r<30);
  var w=stage.clientWidth,h=stage.clientHeight;
  PINS.forEach(function(p,i){
    var el=pinEls[i];
    var lvlHide=(p.lvl==="u"&&mode==="ground")||(p.lvl==="g"&&mode==="upper");
    tmp.copy(p.v);
    if(p.lvl==="u"&&mode==="upper")tmp.y-=(H1+SL);
    tmp.project(camera);
    var off=tmp.z>1||Math.abs(tmp.x)>1.1||Math.abs(tmp.y)>1.1;
    el.classList.toggle("hide",lvlHide||off);
    if(!lvlHide&&!off){el.style.left=((tmp.x*.5+.5)*w).toFixed(1)+"px";el.style.top=((-tmp.y*.5+.5)*h).toFixed(1)+"px"}
  });
}
setMode("all");applyCam();frame();
window.__tour={setMode:setMode,openPin:function(i){openInfo(PINS[i])},goal:function(){return goal},view:view,pins:PINS};
})();
