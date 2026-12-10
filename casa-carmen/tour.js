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
box(ext,26,.3,19,0,-.3,0,0xc9bf9f);
box(ext,26,.04,3.2,0,0,6.6,0xb9c79a);          // gramado frente
/* muros de pedra */
var stone=0xb89c78;
box(ext,26,2.6,.4,0,0,-9.3,stone);
box(ext,.4,2.6,19,-12.8,0,0,stone);
box(ext,.4,2.6,19,12.8,0,0,stone);
box(ext,26,.7,.4,0,0,9.3,stone);
/* palmeiras */
function palm(x,z,h){cyl(ext,.14,.22,h,x,0,z,0x7a5b3a,7);for(var i=0;i<7;i++){var a=i/7*Math.PI*2;var l=new T.Mesh(new T.ConeGeometry(.38,2.2,4),M(0x2f8f4e));l.position.set(x+Math.cos(a)*.8,h+.1,z+Math.sin(a)*.8);l.rotation.z=Math.cos(a)*1.2;l.rotation.x=-Math.sin(a)*1.2;l.castShadow=true;ext.add(l)}}
palm(-11.3,-3,5.4);palm(-11.2,3.5,4.6);palm(11.3,6.5,5);palm(-3,-8.4,4.2);
/* piscina */
box(ext,12.4,.12,6.8,-5.6,0,2.6,0xd9cfb4);                // deck
box(ext,10.2,.14,4.6,-5.6,.12,2.6,0x2a88a0);              // borda azulejo
var water=box(ext,9.8,.06,4.2,-5.6,.24,2.6,0x2aa8cf,{roughness:.2,metalness:.05,emissive:0x0b5d78,emissiveIntensity:.12});
water.castShadow=false;
box(ext,.5,.5,.5,2.2,0,4.6,0xffffff);                     // cadeira/espreguiçadeira hint
box(ext,1.7,.28,.7,-9.6,.12,5.4,0xffffff);box(ext,1.7,.28,.7,-7.6,.12,5.4,0xffffff);

/* casa: dimensões */
var Z0=-7.2,Z1=-2.4,ZC=(Z0+Z1)/2,D=Z1-Z0;     // profundidade
var X0=-11.5,X1=11.5;
var H1=3.1,H2=2.9,SL=.3;                       // pé-direito térreo, 2º, laje
var wall=0xf1e2b0,part=0xf6ecd0;
/* piso térreo por cômodo */
function room(g,x0,x1,y,c){box(g,x1-x0,.12,D,(x0+x1)/2,y,ZC,c)}
var gy=.0;
room(gnd,-11.5,-3,gy,0xe5d8bd);       // sala
room(gnd,-3,1,gy,0xdfe6e3);           // cozinha
room(gnd,1,4.5,gy,0xc99a73);          // bar
room(gnd,4.5,11.5,gy,0xc66f4b);       // gourmet (piso queimado)
/* parede de fundo */
box(gnd,X1-X0,H1,.3,0,0,Z0-.1,wall);
/* paredes laterais */
box(gnd,.3,H1,D,X0,0,ZC,wall);
box(gnd,.3,1.3,D,X1,0,ZC,stone);
/* divisórias baixas (dollhouse) */
[[-3],[1],[4.5]].forEach(function(p){box(gnd,.22,1.25,D,p[0],0,ZC,part)});
/* janelas na parede de fundo (decor) */
[[-8],[-6],[-1],[7]].forEach(function(p){box(gnd,1.4,1.2,.05,p[0],1.3,Z0+.07,0x8fc7dc,{roughness:.2})});
/* mobília térreo */
// sala: sofá em L + mesa de centro + tv
box(gnd,4.4,.55,1.2,-8.5,.12,-3.4,0x7b6aa0);box(gnd,1.2,.55,3,-10.7,.12,-4.8,0x7b6aa0);
box(gnd,2.4,.12,.9,-7.7,.45,-4.5,0x6d4e36);
box(gnd,.5,.9,1.6,-6,0,-6.8,0x2a2a2a);
// jantar (parede de trás, junto à sala)
box(gnd,1.8,.1,1.2,-5,.75,-6.1,0x6d4a2f);[[-5.7],[-4.3]].forEach(function(p){box(gnd,.45,.5,.45,p[0],0,-5.1,0x5a3a22);box(gnd,.45,.5,.45,p[0],0,-7,0x5a3a22)});
cyl(gnd,.08,.08,.7,-5,.05,-6.1,0x5a3a22);
// cozinha: bancada em L + geladeira
box(gnd,3.6,.95,.8,-1,0,-6.7,0xffffff);box(gnd,.8,.95,2.6,-2.55,0,-5.5,0xffffff);
box(gnd,.95,2.1,.95,.2,0,-6.6,0xdadada);box(gnd,3.6,.12,.85,-1,.95,-6.7,0x3a3a3a);
// bar
box(gnd,.7,1.15,3.4,3.9,0,-4.9,0x7a3f22);[[-3.4],[-4.9],[-6.4]].forEach(function(p){cyl(gnd,.22,.22,.9,3.1,0,p[0],0xe6e0d0,10)});
// gourmet: mesa com bancos + churrasqueira
box(gnd,3.2,.12,1,7.5,.8,-4.5,0x7a4a2a);box(gnd,3.2,.4,.4,7.5,0,-3.6,0x7a4a2a);box(gnd,3.2,.4,.4,7.5,0,-5.4,0x7a4a2a);
box(gnd,.3,.8,1,6,0,-4.5,0x7a4a2a);box(gnd,.3,.8,1,9,0,-4.5,0x7a4a2a);
box(gnd,1.5,.9,1.1,9.5,0,-6.4,0xb04d2c);box(gnd,1.5,.5,.8,9.5,.9,-6.4,0x9c4023);box(gnd,.6,2.3,.6,9.5,1.4,-6.6,0xa04526);
box(gnd,.9,1.9,.9,5.3,0,-6.6,0xeeeeee);
/* laje */
box(upp,X1-X0,SL,D+1.8,0,H1,ZC+.9,0xe8dfc6);
/* varanda com guarda-corpo e toldo (frente do 2º andar) */
var yu=H1+SL;
for(var i=0;i<=24;i++){box(upp,.07,.95,.07,X0+.2+i*(X1-X0-.4)/24,yu,Z1+1.55,0xffffff)}
box(upp,X1-X0,.07,.08,0,yu+.95,Z1+1.55,0xffffff);
box(upp,X1-X0,.07,.08,0,yu+.15,Z1+1.55,0xffffff);
box(upp,10,.14,1.9,6.2,yu+2.7,Z1+.7,0x2a6fd0);        // toldo azul (hint das fotos)
/* 2º pavimento: pisos */
function roomU(x0,x1,c){box(upp,x1-x0,.1,D,(x0+x1)/2,yu,ZC,c)}
roomU(-11.5,-4,0xe3d3b8);roomU(-4,-1.8,0xdce3e2);roomU(-1.8,6,0xe3d3b8);roomU(6,8.2,0xdce3e2);roomU(8.2,11.5,0xe3d3b8);
box(upp,X1-X0,H2,.3,0,yu,Z0-.1,wall);
box(upp,.3,H2,D,X0,yu,ZC,wall);box(upp,.3,H2,D,X1,yu,ZC,wall);
[[-4],[-1.8],[6],[8.2]].forEach(function(p){box(upp,.22,1.25,D,p[0],yu,ZC,part)});
[[-8],[2],[9.8]].forEach(function(p){box(upp,1.4,1.2,.05,p[0],yu+1.2,Z0+.07,0x8fc7dc,{roughness:.2})});
// camas
box(upp,2,.45,2.2,-7.8,yu+.1,-5.2,0xd8c79a);box(upp,2,.22,.6,-7.8,yu+.5,-6.2,0xffffff);       // quarto 1 casal
box(upp,1.9,.45,2.1,.8,yu+.1,-5.2,0xd8c79a);box(upp,1.9,.22,.6,.8,yu+.5,-6.1,0xffffff);       // quarto 2 casal
box(upp,1,.5,2,3.9,yu+.1,-5.1,0xcfd6d9);box(upp,1,.5,2,3.9,yu+1.3,-5.1,0xcfd6d9);box(upp,.08,1.5,.08,3.4,yu,-4.2,0x8c969a);box(upp,.08,1.5,.08,4.4,yu,-6.1,0x8c969a); // beliche
box(upp,.9,.4,.9,-3,yu+.1,-6.4,0xffffff);box(upp,.9,.4,.9,7,yu+.1,-6.4,0xffffff);               // sanitários
box(upp,3,.15,.2,-8,yu+.05,-3,0xc9b896);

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
 {n:"Piscina",p:[-5.6,.9,2.6],img:"piscina-1",t:"Piscina",d:"Piscina comprida, cercada por muro de pedra e palmeiras.",g:{th:.2,ph:1.0,r:19,tx:-5,ty:.5,tz:2.5},lvl:"g"},
 {n:"Área gourmet",p:[7.5,1.9,-4.5],img:"area-gourmet",t:"Área gourmet",d:"Churrasqueira de tijolo, mesa com bancos e área coberta.",g:{th:-.15,ph:.95,r:16,tx:7.2,ty:.8,tz:-4.5},lvl:"g"},
 {n:"Sala",p:[-7.5,1.9,-4.4],img:"sala-1",t:"Sala de estar",d:"Sofás confortáveis, mesa de jantar e ventiladores de teto.",g:{th:.1,ph:.95,r:17,tx:-7,ty:.8,tz:-4.5},lvl:"g"},
 {n:"Cozinha",p:[-1,2.2,-5.6],img:"cozinha",t:"Cozinha",d:"Geladeira, micro-ondas e bastante bancada.",g:{th:.05,ph:.95,r:15,tx:-1,ty:.8,tz:-5},lvl:"g"},
 {n:"Bar",p:[3.7,1.9,-4.9],img:"bar",t:"Cantinho do bar",d:"Bar em madeira com banquetas.",g:{th:-.1,ph:.95,r:14,tx:3.5,ty:.8,tz:-5},lvl:"g"},
 {n:"Quartos",p:[-3,H1+SL+2,-5.2],img:"quarto-2",t:"Quartos",d:"Cama de casal, beliche e cama extra pra todo mundo.",g:{th:.1,ph:.9,r:20,tx:-1,ty:H1+1.2,tz:-5},lvl:"u"}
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
