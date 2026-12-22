// BITDA • Relay Lab. All positions use a 360 x 560 playfield.
(()=>{
'use strict';
const {sin,cos,hypot,abs,PI,sqrt}=Math;
const dt=1/180,G=850,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const candySize=360*Physics.CANDY_RADIUS_NORM*2*1.648;
// Pad coordinates denote the centre of the candy on impact. The sign points along the launch.
// Wind acts on the light bubble. The heavy candy keeps only a little horizontal motion.
const levels=[
 {name:'첫 한입',bg:3,start:[180,137],pins:[[180,40]],goal:[180,491],stars:[[180,217],[180,309],[180,401]],tip:'줄을 손가락으로 가로질러 잘라 봐'},
 {name:'놓는 순간',bg:3,start:[92,185],pins:[[45,59],[180,59]],goal:[292,476],stars:[[136,203],[198,231],[253,325]],tip:'왼쪽 줄부터 자르고 오른쪽으로 흔들릴 때 놓아 봐'},
 {name:'탄성판',bg:4,start:[72,144],pins:[[72,39]],pads:[[72,403,-1]],goal:[291,427],stars:[[72,291],[163,292],[237,317]],tip:'민트색 판을 톡 눌러 화살표를 오른쪽으로 돌려 봐'},
 {name:'바람 타기',bg:2,start:[65,134],pins:[[65,36]],bubble:[65,398],wind:[313,157,1],goal:[282,492],stars:[[65,311],[168,239],[278,129]],tip:'사탕이 물방울에 들어가면 바람을 타고 올라가'},
 {name:'작은 지렛대',bg:1,lever:1,goal:[62,355],stars:[[234,288],[155,201],[83,279]],tip:'무거운 추의 줄을 잘라 사탕을 날려 봐'},
 {name:'두 번의 반동',bg:4,start:[69,152],pins:[[69,48]],pads:[[69,353,1],[282,453,1]],goal:[88,496],stars:[[155,256],[265,380],[190,371]],tip:'첫 번째 판에서 튄 사탕을 두 번째 판으로 받아 봐'},
 {name:'역풍',bg:2,start:[291,136],pins:[[291,42]],bubble:[291,346],wind:[286,136,1],pads:[[87,427,1]],goal:[293,474],stars:[[204,222],[90,83],[174,317]],tip:'선풍기를 눌러 바람을 왼쪽으로 바꿔 봐'},
 {name:'돌아오는 길',bg:3,start:[94,161],pins:[[42,45],[184,45]],pads:[[275,424,-1]],goal:[49,466],stars:[[181,196],[260,345],[159,319]],tip:'왼쪽 줄을 자르고 사탕을 오른쪽 판에 떨어뜨려 봐'},
 {name:'먼저 올리기',bg:1,start:[268,137],pins:[[268,40]],lever:1,bubble:[87,269],wind:[192,118,1],goal:[187,353],stars:[[268,349],[159,203],[187,73]],tip:'먼저 사탕을 시소 오른쪽에 올린 뒤 추를 떨어뜨려 봐'},
 {name:'마지막 릴레이',bg:6,start:[92,145],pins:[[92,44]],lever:-1,bubble:[273,269],wind:[211,128,1],pads:[[160,342,1]],goal:[49,217],stars:[[192,204],[160,64],[106,249]],tip:'시소로 물방울을 맞히고 바람과 탄성판을 연결해 봐'}
];
function create(i){
 const l=levels[i],d=l.lever||0,[x,y]=l.start||[180+88*d,464];
 const pins=(l.pins||[]).map(([u,v])=>({u,v,length:hypot(x-u,y-v)}));
 const weight=d?{x:180-d*88,y:206,v:82,speed:0,cut:false}:null;
 return {l,i,x,y,pins,weight,loaded:!!d&&!pins.length,spent:false,a:.116*d,
  vx:0,vy:0,phase:pins.length?'rope':'rest',time:0,score:0,msg:l.tip,
  stars:l.stars.map(([x,y])=>({x,y})),pads:(l.pads||[]).map(([x,y,dir])=>({x,y,dir})),
  bubble:l.bubble?.slice(),wind:l.wind?.[2],trail:[],fx:[],events:[],snips:[]};
}
function burst(s,x,y,col){s.fx.push({x,y,col,t:s.time})}
function cue(s,key){s.events.push(key)}
function finish(s,ok,msg){
 s.done=true;s.ended=s.time;s.phase=ok?'win':'lose';s.msg=msg;
 cue(s,s.phase);
 if(ok)burst(s,...s.l.goal,'#fff46e');
}
function snip(s,x1,y1,x2,y2){
 if(s.done)return false;
 let hit=false;
 function crosses(u,v,x,y){
  const a=x2-x1,b=y2-y1,m=x-u,n=y-v,D=a*n-b*m;
  if(abs(D)<.0001)return false;
  const t=((u-x1)*n-(v-y1)*m)/D,h=((u-x1)*b-(v-y1)*a)/D;
  if(t<0||t>1||h<0||h>1)return false;
  s.snips.push({u,v,x:x1+t*a,y:y1+t*b,t:s.time});
  hit=true;return true;
 }
 const w=s.weight;
 if(w&&!w.cut&&crosses(w.x,w.v,w.x,w.y))w.cut=true;
 if(s.phase==='rope'){
  s.pins=s.pins.filter(r=>!crosses(r.u,r.v,s.x,s.y));
  if(!s.pins.length){s.phase='free';s.msg=s.l.lever?'사탕이 시소에 닿으면 추를 떨어뜨려 봐':s.l.bubble?'물방울을 만나면 위로 떠올라':'사탕의 움직임을 따라가 봐'}
  else if(hit)s.msg='원하는 방향으로 움직일 때 남은 줄을 잘라 봐';
 }
 if(hit)cue(s,'cut');
 return hit;
}
function fan(s){if(s.i===9)return [328,153];return [32,(s.l.wind[0]+s.l.wind[1])/2]}
function tap(s,x,y){
 if(s.done)return;
 if(s.phase==='lift'&&hypot(s.x-x,s.y-y)<47){
  s.phase='free';s.vx*=.12;s.vy=25;s.trail=[];s.msg='물방울이 터졌어!';
  cue(s,'pop');burst(s,s.x,s.y,'#bfffff');return;
 }
 for(const p of s.pads)if(abs(x-p.x)<59&&abs(y-p.y-30)<32){
  p.dir*=-1;p.flip=s.time;cue(s,'click');
  s.msg=p.dir>0?'오른쪽으로 튀어 올라':'왼쪽으로 튀어 올라';return;
 }
 if(s.wind){
  const [u,v]=fan(s);
  if(hypot(x-u,y-v)<37){s.wind*=-1;cue(s,'click');s.msg=s.wind>0?'바람이 오른쪽으로 불어':'바람이 왼쪽으로 불어'}
 }
}
function lever(s){
 const w=s.weight,d=s.l.lever;
 if(!w||!w.cut)return;
 if(!s.spent){
  w.speed+=G*dt;w.y+=w.speed*dt;
  if(w.y<429)return;
  if(!s.loaded)return finish(s,false,'추를 너무 일찍 놓았어. 사탕부터 올려 봐');
  s.spent=true;s.hit=s.time;s.phase='launch';s.loaded=false;
  s.speed=1.06*w.speed;cue(s,'bounce');burst(s,w.x,447,'#fff6a2');
 }
 const t=s.time-s.hit;
 if(s.phase==='launch'){
  s.a=d*Math.max(-.235,.116-t*s.speed/88);
  s.x=180+d*88*cos(s.a)+26*sin(s.a);s.y=480+d*88*sin(s.a)-26*cos(s.a);
  w.y=480-d*88*sin(s.a)-40;
  if(s.a*d<=-.235){
   s.phase='free';s.vx=-d*sin(.235)*s.speed;s.vy=-cos(.235)*s.speed;
   s.msg=s.bubble?'사탕이 물방울에 닿을 때까지 기다려 봐':'별을 따라 날아간다!';
  }
 }else{
  s.a=d*(-.235+.095*sin((t-.048)*22)*Math.exp(-5*t));
  w.x-=d*dt*140;w.y+=dt*280;
 }
}
function step(s){
 s.time+=dt;
 if(s.done)return;
 lever(s);if(s.done)return;
 const {l}=s;
 if(s.phase==='rope'&&s.pins.length===l.pins.length){
  // Small damped stretch on entry, no random initial velocities.
  s.y=l.start[1]-9*cos(15*s.time)*Math.exp(-5*s.time);
 }else if(s.phase==='free'||s.phase==='rope'){
  const oldY=s.y;
  s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
  for(const {u,v,length} of s.pins){
   const dx=s.x-u,dy=s.y-v,r=hypot(dx,dy);
   if(r<=length)continue;
   const nx=dx/r,ny=dy/r,out=Math.max(0,nx*s.vx+ny*s.vy);
   s.x=u+nx*length;s.y=v+ny*length;s.vx-=out*nx;s.vy-=out*ny;
  }
  if(s.phase==='free'){
   if(l.lever&&!s.spent&&s.y>=464&&abs(s.x-180-l.lever*88)<32){
    s.y=464;s.loaded=true;s.phase='rest';s.vx=s.vy=0;s.msg='준비 완료! 이제 추의 줄을 잘라 봐';cue(s,'click');
   }
   for(const p of s.pads)if(oldY<=p.y&&s.y>=p.y&&s.vy>0&&abs(s.x-p.x)<=54){
    s.y=p.y;s.vx=p.dir*201+s.vx*.045;s.vy=-clamp(s.vy*.66,385,448);
    p.hit=s.time;cue(s,'bounce');burst(s,s.x,s.y+16,'#b0ffef');s.msg='탄성판에 맞았어!';
   }
   if(s.bubble&&hypot(s.x-s.bubble[0],s.y-s.bubble[1])<=31){
    [s.x,s.y]=s.bubble;s.bubble=null;s.phase='lift';s.vy=-84;s.vx=0;s.trail=[];
    s.msg='원하는 위치에서 물방울을 톡 눌러 봐';cue(s,'click');
   }
  }
 }else if(s.phase==='lift'){
  const zone=l.wind;
  const drift=zone&&s.y<zone[0]&&s.y>zone[1]?s.wind*114:0;
  s.vx+=(drift-s.vx)*.10;s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.x<32||s.x>328){s.x=clamp(s.x,32,328);s.vx=0}
 }
 for(const star of s.stars)if(!star.got&&hypot(star.x-s.x,star.y-s.y)<29){
  star.got=true;s.score++;cue(s,'star');burst(s,star.x,star.y,'#ffe45a');
 }
 const [gx,gy]=l.goal;
 if(s.phase==='free'&&hypot(s.x-gx,s.y-gy-5)<38)
  return finish(s,true,(s.score===3?'완벽해!':'성공!')+'  ★ '+s.score+' / 3');
 if(s.phase==='free'&&s.y>gy+35&&s.vy>0&&s.x>-18&&s.x<378&&!s.bubble&&!s.pads.some(p=>p.y>s.y)&&!l.lever)
  return finish(s,false,'조금 빗나갔어. 방향과 타이밍을 바꿔 봐');
 if(s.x< -22||s.x>382||s.y>590||s.y< -39)
  finish(s,false,s.phase==='lift'?'물방울을 조금 일찍 터뜨려 봐':l.pads?'판의 화살표와 착지점을 확인해 봐':'줄을 자르는 순간을 바꿔 봐');
}
const lab=document.createElement('dialog'),entry=document.querySelector('#btn-lab');
lab.id='playlab';lab.setAttribute('aria-label','릴레이 플레이 랩');
lab.innerHTML=`<header class="hud"><div class="hud-left"><span class="level-badge"></span></div>
<div class="hud-center"><div class="stars-display">${'<img alt="" class="hud-star-slot">'.repeat(3)}</div></div>
<div class="hud-right"><div class="hud-buttons"><button class="btn-icon" aria-label="다시 시작" id="again">↺</button>
<button class="btn-icon" aria-label="메뉴" id="home">☰</button></div></div></header>
<div class="chapter"><b></b><span></span></div>
<canvas width="900" height="1400" aria-label="줄을 그어 자르고 탄성판과 선풍기, 물방울은 탭하세요"></canvas>
<footer><output aria-live="polite"></output><button class="action" hidden></button></footer>
<nav aria-label="스테이지 선택">${levels.map((l,i)=>'<button class="lvl-cell" title="'+l.name+'">'+(i+1)+'</button>').join('')}</nav>`;
document.body.append(lab);
const find=q=>lab.querySelector(q),canvas=find('canvas'),c=canvas.getContext('2d'),next=find('.action'),info=find('output'),buttons=[...lab.querySelectorAll('nav button')];
let s,frame,last,acc,pointer,path,audio,muted=false;

const key='bitda.relay10.v1',records=Array(10).fill(-1);
try{
 const scores=JSON.parse(localStorage.getItem(key));
 records.forEach((_,i)=>{if(Number.isInteger(scores?.[i]))records[i]=clamp(scores[i],-1,3)});
}catch{}
function progress(){
 records.forEach((n,i)=>{if(n>=0)buttons[i].dataset.stars='★'.repeat(n)||'✓'});
 find('.chapter span').textContent='★ '+records.reduce((n,x)=>n+Math.max(0,x),0)+' / 30';
}
function sound(n){window.GameSettings?.play(n,{hit:true,distance:65,speed:700})}
const slots=[...lab.querySelectorAll('.hud-star-slot')];
function hud(){
 find('.level-badge').textContent='R · '+(s.i+1);
 slots.forEach((el,j)=>el.src=(j<s.score?star:empty).src);
}
function reset(i){
 s=create(i);hud();path=[];pointer=null;last=performance.now();acc=0;next.hidden=true;
 buttons.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
 info.textContent=s.msg;
 find('.chapter b').textContent=s.l.name;
 lab.style.backgroundImage='linear-gradient(#ffffff12,#ffffff12),url(img/backgrounds/ingame_bg0'+s.l.bg+'.webp)';
 progress();
}
buttons.forEach((b,i)=>{b.onpointerdown=e=>{if(e.isPrimary&&e.button===0)reset(i)};b.onclick=e=>{if(e.detail===0)reset(i)}});
next.onclick=()=>reset(s.phase==='win'?(s.i+1)%10:s.i);
find('#again').onclick=()=>reset(s.i);
find('#home').onclick=()=>{
 if(entry)return lab.close();
 muted=!muted;find('#home').textContent=muted?'소리 끔':'소리 켬';
};
function openLab(){if(lab.open)return;reset(0);lab.showModal();frame=requestAnimationFrame(loop)}
lab.onclose=()=>cancelAnimationFrame(frame);
lab.oncancel=e=>{if(!entry)e.preventDefault()};
if(entry)entry.onclick=openLab;
if(!entry||new URLSearchParams(location.search).get('v')==='relay10')queueMicrotask(openLab);
function point(e){
 const b=canvas.getBoundingClientRect(),k=Math.min(b.width/360,b.height/560);
 return [(e.clientX-b.left-b.width/2)/k+180,(e.clientY-b.top-b.height/2)/k+280];
}

canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||s.done)return;
 window.GameSettings?.unlockAudio();
 const [x,y]=point(e);
 pointer=e.pointerId;canvas.setPointerCapture(pointer);path=[[x,y]];tap(s,x,y);
};
function swipe(e){
 if(pointer!==e.pointerId)return;
 const [x,y]=point(e),[a,b]=path.at(-1);
 path.push([x,y]);if(path.length>10)path.shift();
 snip(s,a,b,x,y);
}
canvas.onpointermove=swipe;
canvas.onpointerup=e=>{swipe(e);if(pointer===e.pointerId)pointer=null};
canvas.onpointercancel=()=>pointer=null;
function loop(now){
 if(!lab.open)return;
 acc+=clamp((now-last)/1000,0,.08);last=now;
 while(acc>=dt){
  step(s);acc-=dt;
  if(s.phase==='free'&&s.time-(s.traceAt||0)>.023){
   s.traceAt=s.time;s.trail.push([s.x,s.y,s.time]);if(s.trail.length>15)s.trail.shift();
  }
 }
 for(const event of s.events){
  sound(event);
  if(event==='star')hud();
  if(event==='win'||event==='lose'){
   const win=event==='win';
   if(win){
    records[s.i]=Math.max(records[s.i],s.score);
    try{localStorage.setItem(key,JSON.stringify(records))}catch{}
    progress();
   }
   next.hidden=false;
   next.textContent=win?(s.i===9?'처음부터':'다음 단계 ›'):'다시 도전';
  }
 }
 s.events.length=0;
 if(info.textContent!==s.msg)info.textContent=s.msg;
 draw();frame=requestAnimationFrame(loop);
}
const ink='#272346',cream='#fff4d6',yellow='#ffca46';
function fill(color){c.fillStyle=color;c.fill()}
function stroke(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function dot(x,y,r,col,ry=r,rot=0){
 c.beginPath();c.ellipse(x,y,r,ry,rot,0,PI*2);fill(col)
}
function line(a,b,x,y,w,col){
 c.beginPath();c.moveTo(a,b);c.lineTo(x,y);stroke(col,w)
}
function image(path){const im=new Image();im.src='img/'+path;return im}
const candy=image('ui/common/loading_low_candy01.webp'),bubble=image('ui/common/loading_low_bubble01.webp');
const star=image('props/star.png'),empty=image('ui/menu/level_star_back.png');
const frames=(key,n)=>Array.from({length:n},(_,j)=>image('characters/character02/'+key+'/'+key+'0'+(j+1)+'.png'));
const idle=frames('idle',3),eat=frames('eat',5),sad=frames('eat_no',3);
function sprite(im,x,y,w){
 if(im.naturalWidth)c.drawImage(im,x-w/2,y-w/2,w,w);
}
function box(x,y,w,h,r,color,border=ink,weight=2.6){
 c.beginPath();c.roundRect(x,y,w,h,r);fill(color);if(border)stroke(border,weight);
}
function arrow(x,y,dir,angle=0,color=cream){
 c.save();c.translate(x,y);c.scale(dir,1);c.rotate(angle);
 line(-9,0,9,0,3.6,color);line(2,-7,9,0,3.6,color);line(2,7,9,0,3.6,color);c.restore();
}
function cord(u,v,x,y){
 line(u,v,x,y,9,ink);line(u,v,x,y,5,'#cf8134');line(u-1,v,x-1,y,2,'#ffe09b');
}
function anchor(u,v){
 dot(u,v+3,10,ink);dot(u,v,10,'#afc6d6');stroke(ink,2.5);
 dot(u,v,5,ink);dot(u-3,v-6,2,'#fff');
}
function pad(p){
 const t=s.time-(p.hit??-1),press=t<.28?9*sin(t*PI/.28):0;
 c.save();c.translate(p.x,p.y);
 box(-41,42,82,11,5,'#65809b');
 for(const dx of [-30,30]){
  line(dx,31,dx,45,11,ink);line(dx,31,dx,45,6,'#ffc440');
 }
 c.translate(0,press);
 box(-51,19,102,22,10,'#116678');
 box(-51,17,102,20,9,'#56ecd0');line(-40,21,40,21,2,'#cafff3');
 for(const dx of [-35,35]){dot(dx,28,4,ink);dot(dx,27,2,'#fff')}
 const f=s.time-(p.flip??-1);
 dot(0,28,17,ink);dot(0,28,14,f<.22?yellow:'#087885');
 arrow(0,28,p.dir,-.93);
 c.restore();
}
function wind(){
 const [lo,hi]=s.l.wind,[x,y]=fan(s);
 c.save();c.beginPath();c.rect(0,hi,360,lo-hi);c.clip();
 c.fillStyle='#aaffff38';c.fillRect(0,hi,360,lo-hi);
 for(let j=0;j<3;j++)for(let k=0;k<4;k++){
  const u=(k*117+j*47+s.time*86)%468-50,v=hi+(j+.5)*(lo-hi)/3;
  const dx=s.wind>0?u:360-u;
  line(dx-s.wind*24,v,dx,v,3,'#ffffffa8');
  line(dx-s.wind*5,v-4,dx,v,2,'#ffffffc2');line(dx-s.wind*5,v+4,dx,v,2,'#ffffffc2');
 }
 c.restore();
 c.save();c.translate(x,y);
 dot(0,0,26,ink);dot(0,0,23,'#e2fcff');dot(0,0,20,'#146083');
 c.save();c.rotate(s.time*s.wind*4);
 for(let j=0;j<4;j++){c.rotate(PI/2);dot(4,-11,5,'#71f7e6',8,.5)}
 c.restore();dot(0,0,6,ink);dot(0,0,4,yellow);
 box(-17,18,34,21,9,'#ffca42');arrow(0,28,s.wind,0,ink);c.restore();
}
function board(){
 const w=s.weight;
 c.save();c.translate(180,480);
 c.beginPath();c.moveTo(-34,54);c.lineTo(0,-7);c.lineTo(34,54);c.closePath();
 fill('#ffb134');stroke(ink,3);box(-42,48,84,10,5,'#137987');
 c.rotate(s.a);box(-127.6,-7,255.2,14,7,'#ffb341');
 line(-119,-3,119,-3,2.6,'#ffeb91');
 for(const d of [-1,1]){
  line(68*d,-6,109*d,-6,4,d===s.l.lever?'#60e9c7':'#ee6857');
  dot(118*d,0,2.5,ink);
 }
 dot(0,0,12,ink);dot(0,0,8,'#64e4d1');dot(0,0,4,'#146479');c.restore();
 if(!w.cut)cord(w.x,w.v,w.x,w.y);
 anchor(180-s.l.lever*88,w.v);
 if(w.y<605){
  c.save();c.translate(w.x,w.y);if(s.spent)c.rotate(-s.l.lever*(s.time-s.hit)*6);
  box(-13,-33,26,20,9,'#7794ae');box(-7,-28,14,10,4,ink,null);
  box(-27,-23,54,53,13,'#34435b');box(-26,-23,52,44,12,'#68809e');
  line(-14,-17,13,-17,3,'#b3ccdb');arrow(0,2,1,PI/2,yellow);c.restore();
 }
}
function draw(){
 const {l,time:t}=s,[gx,gy]=l.goal,age=t-(s.ended??t);
 c.save();c.setTransform(2.5,0,0,2.5,0,0);c.clearRect(0,0,360,560);
 c.lineJoin=c.lineCap='round';
 if(l.wind)wind();
 if(s.weight)board();
 for(const p of s.pads)pad(p);
 for(const r of s.pins)cord(r.u,r.v,s.x,s.y);
 for(const [x,y] of l.pins||[])anchor(x,y);
 for(const q of s.snips){
  const f=(t-q.t)/.26;if(f>1)continue;
  c.save();c.globalAlpha=1-f;cord(q.u,q.v,q.u+(q.x-q.u)*(1-f)+sin(f*PI)*12,q.v+(q.y-q.v)*(1-f));c.restore();
 }
 for(const [i,p] of s.stars.entries())if(!p.got){
  const wave=sin(t*3+i*2);
  dot(p.x,p.y,21+wave*2,'#fff9ba54');sprite(star,p.x,p.y,36+wave*2);
 }
 if(s.bubble){
  if(s.weight&&!s.spent){
   c.save();c.setLineDash([4,5]);dot(...s.bubble,29,"#b7fbff47");stroke("#fff",2);c.restore();
  }else sprite(bubble,...s.bubble,(70+2*sin(t*3))*Math.min(1,(t-(s.hit??-1))*5));
 }
 if(s.i===0&&s.phase==='rope'){
  c.save();c.setLineDash([4,6]);line(125,85,235,85,3,ink);c.restore();
  dot(180-53*cos(t*3),85,8,ink);dot(180-53*cos(t*3),85,6,'white');
 }
 dot(gx,gy+41,37,'#27234645',6);
 const won=s.phase==='win',framesNow=s.phase==='lose'?sad:idle;
 const pic=won?eat[Math.min(4,Math.floor(age*14))]:framesNow[Math.floor(t*5)%framesNow.length];
 sprite(pic,gx,gy,111);
 for(const [x,y,when] of s.trail){
  const f=1-(t-when)/.31;if(f>0)dot(x,y,4*f,'#fffbeaaf');
 }
 if(!won||age<.13){
  const f=won?age/.13:0;
  c.save();c.translate(s.x+(gx-s.x)*f,s.y+(gy+7-s.y)*f);c.rotate(-s.x/30);
  sprite(candy,0,0,candySize*(1-f));c.restore();
 }
 if(s.phase==='lift')sprite(bubble,s.x,s.y,73+2*sin(t*5));
 for(const p of s.fx){
  const f=(t-p.t)/.43;if(f>1)continue;
  for(let j=0;j<11;j++){
   const r=(j%2?42:29)*sqrt(f);
   dot(p.x+r*cos(j*2.4),p.y+r*sin(j*2.4)+22*f*f,4*(1-f),j%2?p.col:'#fff');
  }
 }
 if(pointer!=null)path.slice(1).forEach(([x,y],j)=>line(...path[j],x,y,3,'white'));
 c.restore();
}
})();
