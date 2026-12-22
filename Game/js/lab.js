// PLAY LAB • logical pixels, seconds. Level targets are only used to place props.
(()=>{
const {sin,cos,tan,hypot,abs,PI,sqrt}=Math;
const dt=1/180,G=850,px=200,py=479,start=.16,stop=-.18;
const half=127.6,thick=7,foot=45;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Title, suspended centre, anchors, intended impact x, bubble height, hint
const levels=[
 ['첫 타격',140,202,[[140,58]],140,0,'줄을 잘라 캐릭터로 사탕을 날려 봐'],
 ['작은 진자',155,204,[[131,63],[183,63]],144,0,'오른쪽 줄을 먼저 자르고 왼쪽으로 움직여 봐'],
 ['돌아오는 길',181,166,[[146,53],[214,76]],135,0,'왼쪽으로 돌아올 때 마지막 줄을 잘라 봐'],
 ['짧은 스윙',134,201,[[96,58],[166,111]],153,0,'짧은 줄로 오른쪽을 향해 살짝 움직여 봐'],
 ['높은 포물선',192,130,[[136,46],[242,47]],116,0,'왼쪽 끝 가까이 착지해 높은 별을 모아 봐'],
 ['세 갈래',179,170,[[112,85],[153,45],[232,91]],144,0,'두 줄을 잘라 흔들림을 만들어 봐'],
 ['떠오르는 물방울',139,204,[[139,62]],140,340,'물방울이 별까지 올라오면 톡 눌러 봐'],
 ['별을 따라',163,193,[[139,88],[210,46]],146,324,'물방울 아래로 착지하고 위쪽 별을 기다려 봐'],
 ['긴 낙하',185,144,[[144,54],[237,66]],126,311,'높은 궤적으로 물방울을 맞혀 봐'],
 ['마지막 한 줄',208,148,[[137,68],[168,48],[251,70]],131,295,'세 줄의 순서를 정하고 물방울 위 별까지 모아 봐']
];
const seat=(arm,a)=>[px-arm*cos(a),py-arm*sin(a)-foot];
const cup=a=>[px+96*cos(a)+26*sin(a),py+96*sin(a)-26*cos(a)];
const [ox,oy]=cup(stop);
function arc(v,t){return [ox-v*sin(-stop)*t,oy-v*cos(stop)*t+G*t*t/2]}
function create(i){
 const [,x,y,pins,target,water]=levels[i],arm=(px-target)/cos(start);
 // Preserve existing stage layouts independently of the new launch sprite.
 const mx=px-arm*cos(stop),my=py-arm*sin(stop)-24;
 const layoutX=px+96*cos(stop)+45*sin(stop),layoutY=py+96*sin(stop)-45*cos(stop);
 const d=layoutX-mx;
 const duration=sqrt(2*(my-layoutY+d/tan(-stop))/G),ref=d/(duration*sin(-stop));
 const cross=water?(ref*cos(stop)+sqrt((ref*cos(stop))**2-2*G*(layoutY-water)))/G:0;
 const layoutPoint=t=>[layoutX-ref*sin(-stop)*t,layoutY-ref*cos(stop)*t+G*t*t/2];
 const bubble=water?layoutPoint(cross):null;
 const fractions=[[.18,.48,.78],[.28,.52,.8],[.15,.39,.67],[.34,.58,.85],[.2,.47,.72],[.27,.56,.81],
 [.21,.47],[.26,.68],[.2,.51],[.28]][i];
 const stars=fractions.map(f=>layoutPoint(duration*f));
 if(water){
  if(i===9)stars.push([bubble[0],203]);
  stars.push([bubble[0]-(i>=8?21:0),[115,105,118,129][i-6]]);
 }
 // Use the campaign's rope solver up to release, then switch to seesaw physics.
 const world=Physics.createWorld({id:i+1,candy:{x:x/360,y:y/560},
  anchors:pins.map(([u,v])=>({x:u/360,y:v/560})),
  ropes:pins.map((_,anchorIndex)=>({anchorIndex})),omNom:{x:.82,y:.85}},360,560);
 return {i,x:world.candy.x,y:world.candy.y,vx:0,vy:0,world,steps:0,
 a:start,bx:cup(start)[0],by:cup(start)[1],phase:'hang',time:0,flight:0,stars,
 bubble,score:0,trail:[],fx:[],msg:levels[i][6]};
}
function sliceRope(s,a,b,x,y){
 if(s.phase!=='hang'||!Physics.processCut(s.world,a,b,x,y,1/60))return false;
 const candy=s.world.candy;
 if(candy.falling){
  s.phase='fall';s.msg='낙하 중';s.vx=candy.vx;s.vy=candy.vy;
 }else s.msg='타이밍을 잡아 남은 줄을 잘라 봐';
 return true;
}
function pop(s){
 if(s.phase!=='held')return;
 s.bubble=null;s.phase='drop';s.dropY=s.by;s.flight=0;s.msg='사탕이 내려온다!';
}
function end(s,win,msg){
 s.phase=win?'win':'lose';s.msg=msg;s.done=true;s.ended=s.time;
}
function gravity(s){
 s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
}
function swing(s){
 if(++s.steps%3)return;
 Physics.updateWorld(s.world,1/60);
 s.x=s.world.candy.x;s.y=s.world.candy.y;
}
// Circle against the finite oriented rectangle, including both end faces.
function contact(s){
 const C=cos(start),S=sin(start),x=s.x-px,y=s.y+7-py;
 const u=x*C+y*S,v=y*C-x*S;
 const du=u-clamp(u,-half,half),dv=v-clamp(v,-thick,thick),dist=hypot(du,dv);
 if(dist>31||!dist)return;
 const nx=(du*C-dv*S)/dist,ny=(du*S+dv*C)/dist;
 const impact=-(s.vx*nx+s.vy*ny);
 if(impact<=0)return;
 s.hit=s.time;s.arm=clamp(-u,-half,half);
 const tangent=s.vx*C+s.vy*S;
 s.edge=abs(u)>half-9||abs(u+tangent*.055)>half;
 if(s.x<px){
  s.speed=clamp(599+2.16*(s.arm-60)+.24*(impact-583),255,775);
  if(s.arm<32)s.speed*=.45+.55*s.arm/32;
  if(s.edge)s.speed*=clamp(-ny,.32,1);
  s.phase='strike';s.msg='발사!';
  if(s.edge){s.vx=clamp(s.vx+nx*impact*1.1,-225,-96);s.vy=Math.min(-65,s.vy+ny*impact*1.1)}
 }else{
  s.phase='spill';s.msg='사탕이 떨어졌어 · 왼쪽 판을 노려 봐';
  s.entry=Math.max(0,u);s.roll=clamp(146+tangent*.4,118,215);
  s.vx=clamp(s.vx+nx*impact,52,88);s.vy=-78;
 }
}
function spill(s){
 const t=s.time-s.hit;
 s.bx=cup(start)[0]+172*t;s.by=cup(start)[1]-78*t+G*t*t/2;
 if(!s.edge){
  const h=Math.max(0,t-.22),u=s.entry+s.roll*h+235*h*h;
  [s.x,s.y]=seat(-u,start);s.y-=6*Math.max(0,sin(PI*Math.min(1,t/.19)));
  if(u>=half){s.edge=true;s.vx=95+90*h;s.vy=s.vx*tan(start)}
 }else gravity(s);
 if(s.y>618&&s.by>580)end(s,false,'오른쪽에 닿았어 · 왼쪽을 노려 봐');
}
function tick(s){
 s.time+=dt;
 if(s.done)return;
 if(s.phase==='hang')return swing(s);
 if(s.phase==='fall'){
  gravity(s);contact(s);
  if(s.y>618)end(s,false,'시소를 벗어났어');
  return;
 }
 if(s.phase==='spill')return spill(s);
 if(s.edge){gravity(s);if(s.y>618&&(s.by>581||s.phase==="held"))return end(s,false,'끝에 걸쳤어 · 안쪽에 착지해 봐')}
 if(s.phase==='strike'){
  s.a=Math.max(stop,s.a-dt*s.speed/96);
  if(!s.edge)[s.x,s.y]=seat(s.arm,s.a);
  [s.bx,s.by]=cup(s.a);
  if(s.a===stop)s.phase='fly';
  return;
 }
 s.flight+=dt;
 if(s.phase==='fly')[s.bx,s.by]=arc(s.speed,s.flight);
 if(s.phase==='drop')s.by=s.dropY+G*s.flight*s.flight/2;
 if(s.phase==='held'){
  s.bubble[1]-=77*dt;s.by=s.bubble[1];
  if(s.by< -34)return end(s,false,'물방울이 떠났어 · 조금 일찍 눌러 봐');
 }
 const dist=([x,y])=>hypot(x-s.bx,y-s.by);
 for(const p of s.stars)if(!p.collected&&dist(p)<25){p.collected=true;s.score++;s.fx.push([...p,s.time])}
 if(!s.edge&&s.phase==="fly"&&s.bubble&&dist(s.bubble)<29){
  [s.bx,s.by]=s.bubble;s.phase='held';s.msg='별을 모은 뒤 물방울을 톡 눌러 봐';s.trail=[];return;
 }
 if(!s.edge&&!s.bubble&&dist([s.x,s.y+3])<32)return end(s,true,'성공!  별 '+s.score+' / 3');
 if(s.by>583&&!s.edge)return end(s,false,s.bubble?'물방울을 놓쳤어':s.bx<s.x-26?'너무 멀리 갔어 · 축에 더 가깝게!':'짧았어 · 왼쪽 끝에 더 가깝게!');
 s.trail.push([s.bx,s.by]);if(s.trail.length>24)s.trail.shift();
}
const lab=document.createElement('dialog'),entry=document.querySelector('#btn-lab');
lab.id='playlab';lab.setAttribute('aria-label','시소 플레이 랩');
lab.innerHTML=`<header class="hud"><div class="hud-left"><span class="level-badge"></span></div>
<div class="hud-center"><div class="stars-display">${'<img alt="" class="hud-star-slot">'.repeat(3)}</div></div>
<div class="hud-right"><div class="hud-buttons"><button class="btn-icon" aria-label="다시 시작" id="again">↺</button>
<button class="btn-icon" aria-label="메뉴" id="home">☰</button></div></div></header>
<canvas width="900" height="1400" aria-label="줄을 그어 자르고 물방울은 눌러 터뜨리세요"></canvas>
<footer><output aria-live="polite"></output><button class="action" hidden></button></footer>
<nav aria-label="스테이지 선택">${levels.map((l,i)=>'<button class="lvl-cell" title="'+l[0]+'">'+(i+1)+'</button>').join('')}</nav>`;
document.body.append(lab);
const find=q=>lab.querySelector(q),canvas=find('canvas'),c=canvas.getContext('2d'),next=find('.action'),info=find('output'),buttons=[...lab.querySelectorAll('nav button')];
let s,frame,last,acc,pointer,path,audio,muted=false;
const records=[];
function sound(name){
 if(muted)return;
 if(window.GameSettings){window.GameSettings.play(name);return}
 if(!audio)return;
 const hz={cut:840,bounce:158,pop:540,star:920,win:660,lose:256}[name];
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.connect(g);g.connect(audio.destination);o.frequency.value=hz;
 o.frequency.exponentialRampToValueAtTime(hz*(['star','win','pop'].includes(name)?2:.36),t+.14);
 g.gain.value=name==='bounce'?.26:.074;g.gain.exponentialRampToValueAtTime(.0001,t+.27);
 o.start();o.stop(t+.29);
}
const slots=[...lab.querySelectorAll('.hud-star-slot')];
function hud(){
 find('.level-badge').textContent='A · '+(s.i+1);
 slots.forEach((el,j)=>el.src=(j<s.score?star:empty).src);
}
function reset(i){
 s=create(i);hud();path=[];pointer=null;last=performance.now();acc=0;next.hidden=true;
 buttons.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
 info.textContent=s.msg;
}
buttons.forEach((b,i)=>b.onclick=()=>reset(i));
next.onclick=()=>reset(s.phase==='win'?(s.i+1)%10:s.i);
find('#again').onclick=()=>reset(s.i);
find('#home').onclick=()=>{
 if(entry)return lab.close();
 muted=!muted;find('#home').textContent=muted?'소리 끔':'소리 켬';
};
function openLab(){reset(0);lab.showModal();frame=requestAnimationFrame(loop)}
lab.onclose=()=>cancelAnimationFrame(frame);
lab.oncancel=e=>{if(!entry)e.preventDefault()};
if(entry)entry.onclick=openLab;else openLab();
function point(e){
 const b=canvas.getBoundingClientRect(),k=Math.min(b.width/360,b.height/560);
 return [(e.clientX-b.left-b.width/2)/k+180,(e.clientY-b.top-b.height/2)/k+280];
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 if(!entry&&window.AudioContext){audio??=new AudioContext();audio.resume()}
 let [x,y]=point(e);
 if(s.phase==='held'&&hypot(x-s.bx,y-s.by)<42){pop(s);sound('pop');return}
 if(s.phase!=='hang')return;
 pointer=e.pointerId;canvas.setPointerCapture(pointer);path=[[x,y]];
};
function swipe(e){
 if(pointer!==e.pointerId)return;
 const [x,y]=point(e),[a,b]=path.at(-1);
 path.push([x,y]);if(path.length>12)path.shift();
 if(sliceRope(s,a,b,x,y)){sound('cut');pointer=null}
}
canvas.onpointermove=swipe;
canvas.onpointerup=e=>{swipe(e);if(pointer===e.pointerId)pointer=null};
canvas.onpointercancel=()=>pointer=null;
function loop(now){
 if(!lab.open)return;
 acc+=clamp((now-last)/1000,0,.08);last=now;
 while(acc>=dt){
  const phase=s.phase,score=s.score;tick(s);acc-=dt;
  if(score!==s.score){hud();sound('star')}
  if(phase===s.phase)continue;
  if(s.phase==='strike'||s.phase==='spill')sound('bounce');
  if(s.phase==='held')sound('pop');
  if(s.done){
   const win=s.phase==='win';sound(s.phase);
   if(win){records[s.i]=Math.max(records[s.i]||0,s.score);buttons[s.i].dataset.stars='★'.repeat(records[s.i])||'✓'}
   next.hidden=false;next.textContent=win?(s.i===9?'처음부터':'다음 단계 ›'):'다시 도전';
  }
 }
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
function board(){
 const t=s.time-(s.hit??-10),wave=t<.5?Math.sin(t*45)*Math.exp(-8*t):0;
 const bend=wave*clamp((s.arm||0)/half,-1,1)*5;
 c.save();c.translate(px,py);c.rotate(s.a);
 c.beginPath();c.moveTo(-half+thick,bend);c.quadraticCurveTo(0,-bend,half-thick,-bend);
 c.lineCap='round';stroke('#2d3436',thick*2);stroke('#ffb640',thick*2-4);
 dot(0,0,10,'#2d3436');dot(0,0,6,'#fffdef');c.restore();
}
function draw(){
 c.save();c.setTransform(2.5,0,0,2.5,0,0);c.clearRect(0,0,360,560);
 c.lineJoin=c.lineCap='round';
 for(const [x,y,t] of s.fx){
  const f=(s.time-t)/.38;
  if(f<1)for(let j=0;j<8;j++)dot(x+cos(j*PI/4)*36*f,y+sin(j*PI/4)*36*f,4*(1-f),yellow);
 }
 for(const p of s.stars)if(!p.collected)sprite(star,...p,36);
 board();
 for(const [u,v] of levels[s.i][3]){
  dot(u,v+5,9,'#78909C');stroke('#2d3436',2.5);
  const g=c.createRadialGradient(u-2,v-10,1,u,v-8,7.5);
  g.addColorStop(0,'#CFD8DC');g.addColorStop(.55,'#90A4AE');g.addColorStop(1,'#607D8B');
  dot(u,v-8,7.5,g);stroke('#2d3436',2.5);dot(u,v-8,3.5,'#37474F');
 }
 if(s.phase==='hang')for(const r of s.world.ropes){
  if(!r.active||!r.attachedToCandy)continue;
  c.beginPath();for(const p of r.points)c.lineTo(p.x,p.y);
  stroke('#2d3436',9);stroke('#D4A055',4.5);stroke('#F0C878',2);
 }
 if((s.i===0||s.i===6)&&s.phase==='hang'){
  c.setLineDash([4,6]);line(s.x-49,143,s.x+49,143,2,'#fff');c.setLineDash([]);
  dot(s.x-46*cos(s.time*3),143,6,'white');
 }
 const won=s.phase==='win',failed=s.phase==='lose'||s.phase==='spill'||s.edge;
 const pic=won?eat[Math.min(4,Math.floor((s.time-s.ended)*16))]:(failed?sad:idle)[Math.floor(s.time*6)%3];
 sprite(pic,s.x,s.y,111);
 if(!won){
  s.trail.forEach(([x,y],j)=>{if(j%3===0)dot(x,y,1+j/4,'#fffdf6bf')});
  // Match the campaign renderer at the same logical playfield width.
  const candySize=s.world.candy.radius*2*1.648;
  c.save();c.translate(s.bx,s.by);c.rotate(-s.flight*7);
  sprite(candy,0,0,candySize);c.restore();
 }
 if(s.bubble){
  sprite(bubble,...s.bubble,72);
  if(s.phase==='held'){c.beginPath();c.arc(...s.bubble,37+3*sin(s.time*6),0,PI*2);stroke('#ffffffad',2)}
 }
 if(pointer!=null)path.slice(1).forEach(([x,y],j)=>line(...path[j],x,y,3,'white'));
 c.restore();
}
})();
