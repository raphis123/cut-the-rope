// BITDA • Seesaw Lab. Coordinates in logical pixels, clock in seconds.
(()=>{
const {sin,cos,tan,hypot,abs,PI,sqrt}=Math;
const dt=1/180,G=850,px=180,py=448,start=.16,stop=-.36;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// title, start x/y, anchors, design landing x, bubble height, tip
const levels=[
 ['첫 타격',78,192,[[78,55]],78,0,'줄을 손가락으로 가로질러 잘라 봐'],
 ['첫 스윙',65,190,[[26,60],[108,60]],80,0,'줄 하나를 자르고, 흔들릴 때 나머지도 잘라 봐'],
 ['반대 방향',122,202,[[71,72],[182,55]],68,0,'어느 쪽 줄을 남길지 생각해 봐'],
 ['짧은 진자',52,221,[[23,63],[99,119]],93,0,'짧은 줄과 긴 줄의 흔들림을 비교해 봐'],
 ['긴 비행',114,166,[[55,45],[165,92]],54,0,'판 왼쪽 끝에 가까울수록 더 멀리 날아가'],
 ['세 갈래',125,208,[[45,81],[83,43],[184,75]],73,0,'줄 두 개를 차례로 잘라 스윙을 만들어 봐'],
 ['고정 물방울',86,188,[[86,51]],100,350,'사탕이 물방울에 들어가면 톡 눌러 봐'],
 ['물방울 아래',56,196,[[21,72],[110,49]],98,324,'물방울 아래에 착지해 사탕을 기다려 봐'],
 ['높은 물방울',133,184,[[68,58],[204,84]],64,284,'사탕이 높은 물방울에 닿도록 멀리 날려 봐'],
 ['마지막 한 줄',105,205,[[29,72],[88,41],[190,101]],74,302,'마지막에 남길 줄과 착지점을 함께 골라 봐']
];
const seat=(arm,a)=>[px-arm*cos(a),py-arm*sin(a)-30];
const cup=a=>[px+122*cos(a)+23*sin(a),py+122*sin(a)-23*cos(a)];
const [ox,oy]=cup(stop);
function arc(v,t){return [ox-v*sin(-stop)*t,oy-v*cos(stop)*t+G*t*t/2]}
function create(i){
 const [,x,y,pins,target,water]=levels[i],arm=(px-target)/cos(start);
 const [mx,my]=seat(arm,stop);
 // Only the editor layout uses a reference arc. Shots never home in on targets.
 const endY=water||my+4,d=ox-mx;
 const duration=sqrt(2*(endY-oy+d/tan(-stop))/G);
 const ref=d/(duration*sin(-stop));
 const stars=(water?[.22,.55,.78]:[.21,.49,.76]).map(f=>arc(ref,duration*f));
 return {i,x,y,vx:0,vy:0,ropes:pins.map(([u,v])=>({u,v,len:hypot(x-u,y-v)})),
  a:start,bx:cup(start)[0],by:cup(start)[1],phase:'hang',time:0,flight:0,stars,
  bubble:water?[mx,water]:null,score:0,trail:[],fx:[],msg:levels[i][6]};
}
function cut(s,k){
 if(s.phase!=='hang'||!s.ropes[k])return;
 s.ropes.splice(k,1);
 if(!s.ropes.length){s.phase='fall';s.msg='낙하 중';}
 else s.msg=s.ropes.length===1?'타이밍을 잡아 마지막 줄을 잘라 봐':'한 줄씩 더 잘라 봐';
}
function pop(s){
 if(s.phase!=='held')return;
 s.bubble=null;s.phase='drop';s.dropY=s.by;s.flight=0;s.msg='사탕이 떨어진다!';
}
function end(s,win,msg){
 s.phase=win?'win':'lose';s.msg=msg;s.done=true;
}
function tick(s){
 s.time+=dt;
 if(s.done||s.phase==='held'||(s.phase==='hang'&&s.ropes.length===levels[s.i][3].length&&s.ropes.length>1))return;
 if(s.phase==='hang'||s.phase==='fall'){
  s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
  // Tension only. Slack ropes exert no force.
  for(let j=0;j<6;j++)for(const r of s.ropes){
   let u=s.x-r.u,v=s.y-r.v,d=hypot(u,v);
   if(d<=r.len)continue;
   u/=d;v/=d;s.x-=(d-r.len)*u;s.y-=(d-r.len)*v;
   const radial=Math.max(0,s.vx*u+s.vy*v);
   s.vx-=radial*u;s.vy-=radial*v;
  }
  if(s.x<21||s.x>339){s.x=clamp(s.x,21,339);s.vx*=-.22}
  if(s.phase==='fall'&&s.y+30>=py+(s.x-px)*tan(start)){
   if(s.x<37||s.x>150)return end(s,false,s.x<37?'왼쪽 끝을 벗어났어':'회전축보다 왼쪽에 착지해 봐');
   s.arm=(px-s.x)/cos(start);
   const normal=s.vy*cos(start)-s.vx*sin(start);
   s.speed=clamp(509+1.83*(80-s.x)+.24*(normal-600),325,668);
   s.phase='strike';s.hit=s.time;s.msg='발사!';
  }
 }else if(s.phase==='strike'){
  s.a=Math.max(stop,s.a-dt*s.speed/122);
  [s.x,s.y]=seat(s.arm,s.a);[s.bx,s.by]=cup(s.a);
  if(s.a===stop)s.phase='fly';
 }else{
  s.flight+=dt;
  if(s.phase==='fly')[s.bx,s.by]=arc(s.speed,s.flight);
  else s.by=s.dropY+G*s.flight*s.flight/2;
  const dist=([x,y])=>hypot(x-s.bx,y-s.by);
  for(const p of s.stars)if(!p.collected&&dist(p)<25){p.collected=true;s.score++;s.fx.push([...p,s.time])}
  if(s.bubble&&dist(s.bubble)<27){
   [s.bx,s.by]=s.bubble;s.phase='held';s.msg='사탕이 든 물방울을 톡 눌러 봐';s.trail=[];return;
  }
  if(!s.bubble&&dist([s.x,s.y+6])<31)return end(s,true,'성공!  별 '+s.score+' / 3');
  if(s.by>s.y+42||s.bx< -15)return end(s,false,s.bubble?'물방울을 놓쳤어':s.bx<s.x?'너무 멀리 갔어 · 축에 더 가깝게!':'짧았어 · 왼쪽 끝에 더 가깝게!');
  s.trail.push([s.bx,s.by]);if(s.trail.length>24)s.trail.shift();
 }
}
const lab=document.createElement('dialog'),entry=document.querySelector('#btn-lab');
lab.id='playlab';lab.setAttribute('aria-label','시소 플레이 랩');
lab.innerHTML=`<header><button id="home">${entry?'메뉴':'소리 켬'}</button>
<div><small>BITDA STUDIO</small><strong>PLAY LAB</strong></div><button id="again">↻ 다시</button></header>
<canvas width="900" height="1400" aria-label="줄을 그어 자르고 물방울은 눌러 터뜨리세요"></canvas>
<footer><output aria-live="polite"></output><button class="action" hidden></button></footer>
<nav aria-label="스테이지 선택">${levels.map((l,i)=>'<button title="'+l[0]+'">'+(i+1)+'</button>').join('')}</nav>`;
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
function reset(i){
 s=create(i);path=[];pointer=null;last=performance.now();acc=0;next.hidden=true;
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
 let nearest=Infinity,k=-1;
 s.ropes.forEach(({u,v},i)=>{
  const dx=x-a,dy=y-b,rx=s.x-u,ry=s.y-v,det=dx*ry-dy*rx;
  if(abs(det)<.001)return;
  const t=((u-a)*ry-(v-b)*rx)/det,h=((u-a)*dy-(v-b)*dx)/det;
  if(t>=0&&t<=1&&h>.03&&h<.93&&t<nearest){nearest=t;k=i}
 });
 if(k>=0){cut(s,k);sound('cut');pointer=null}
}
canvas.onpointermove=swipe;
canvas.onpointerup=e=>{swipe(e);if(pointer===e.pointerId)pointer=null};
canvas.onpointercancel=()=>pointer=null;
function loop(now){
 if(!lab.open)return;
 acc+=clamp((now-last)/1000,0,.08);last=now;
 while(acc>=dt){
  const phase=s.phase,score=s.score;tick(s);acc-=dt;
  if(score!==s.score)sound('star');
  if(phase===s.phase)continue;
  if(s.phase==='strike')sound('bounce');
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
const ink='#272346',cream='#fff4d6',mint='#86ffdf',yellow='#ffca46';
function fill(color){c.fillStyle=color;c.fill()}
function stroke(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function dot(x,y,r,col,ry=r,rot=0){
 c.beginPath();c.ellipse(x,y,r,ry,rot,0,PI*2);fill(col)
}
function line(a,b,x,y,w,col){
 c.beginPath();c.moveTo(a,b);c.lineTo(x,y);stroke(col,w)
}
function text(str,x,y,size,col){
 c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillStyle=col;c.fillText(str,x,y)
}
function star(x,y,r,active=true){
 c.beginPath();
 for(let j=0;j<10;j++){
  const a=PI*j/5-PI/2,d=r*(j%2?.53:1);
  c.lineTo(x+cos(a)*d,y+sin(a)*d)
 }
 c.closePath();stroke(active?'#bd5b34':'#6779ab',r*.31);fill(active?yellow:'#344473');
 if(active){stroke('#fff2a4',r*.13);dot(x-2,y-2,r*.16,cream)}
}
function sky(){
 const g=c.createLinearGradient(0,0,0,560);
 ['#162251','#344b93','#816ac1','#f29e9c'].forEach((v,j)=>g.addColorStop(j/3,v));
 c.beginPath();c.roundRect(0,0,360,560,22);c.clip();c.fillStyle=g;c.fillRect(0,0,360,560);
 for(let j=1;j<91;j++){
  const x=j*83%360,y=j*j*17%456;
  dot(x,y,.4+(j%4)*.28,'#ffffff88');
  if(j%11===0)line(x,y-3,x,y+3,1,'#fff9')
 }
 dot(298,133,46,'#ffebb00c');dot(298,133,36,'#ffebb013');
 dot(298,133,26,'#ffedbc');dot(287,141,5,'#f9cf9b');dot(296,148,3,'#f9cf9b');
 for(let j=0;j<3;j++){
  const col=['#e2bbec55','#a68ed5','#695eac'][j];
  for(let i=0;i<10;i++)dot(i*43,456+39*j+34*sin(i*3.8+j*9),52,col,60);
 }
 dot(180,537,198,'#423e7c',38);dot(180,525,147,'#302e66',12);
 text(String(s.i+1).padStart(2,'0')+'   '+levels[s.i][0],180,26,15,cream);
 for(let j=0;j<3;j++)star(297+j*20,20,7,j<s.score);
}
function board(){
 c.beginPath();c.moveTo(px,438);c.lineTo(145,517);c.lineTo(215,517);c.closePath();
 stroke(ink,8);fill('#259999');stroke('#69e4ca',3);
 line(141,519,219,519,14,ink);line(141,517,219,517,9,'#4ad8be');
 c.save();c.translate(px,py);c.rotate(s.a);
 line(-145,0,145,0,23,ink);line(-145,0,145,0,16,'#148a9b');
 line(-145,-3,145,-3,10,'#49d9bd');line(-145,-7,145,-7,2,mint);
 for(let j=-135;j<=-35;j+=20)line(j,-4,j+2,1,3,'#248e93');
 line(103,-8,140,-8,6,'#ffb54d');c.restore();
 dot(px,py,16,ink);dot(px,py,11,yellow);dot(px,py,6,'#bd5c31');dot(px-2,py-3,2,cream);
 if(s.hit&&s.time-s.hit<.22){
  const a=(s.time-s.hit)/.22;
  for(let j=0;j<6;j++){let h=j*.6;dot(s.x+cos(h)*(25+22*a),s.y+24-sin(h)*34*a,4*(1-a),cream)}
 }
}
function bunny(){
 c.save();c.translate(s.x,s.y);
 if(s.hit&&s.time-s.hit<.16){const q=.13*sin(PI*(s.time-s.hit)/.16);c.translate(0,25*q);c.scale(1+q,1-q)}
 for(let j of [-1,1]){
  dot(j*11,-21,8,ink,19,j*.2);dot(j*11,-21,6,cream,17,j*.2);dot(j*11,-23,3,'#ff9c93',11,j*.2);
  dot(j*11,18,9,ink,5);dot(j*11,18,7,'#ffcc92',3)
 }
 dot(0,10,19,ink,10);dot(0,10,17,'#20d4c2',8);
 dot(0,-2,24,ink,21);dot(0,-2,22,'#ffcc91',19);dot(0,-4,21.5,cream,17);
 const happy=s.phase==='win';
 for(let j of [-1,1]){
  const x=10*j;
  if(happy){c.beginPath();c.arc(x,-4,3,PI,2*PI);stroke(ink,2)}
  else{dot(x+1,-5,2.8,ink,4);dot(x+2,-6,1,'white')}
  dot(15*j,2,4,'#ff9d91',2.5)
 }
 const wide=s.phase==='fly'||s.phase==='drop';
 dot(0,5,wide?8:4,ink,wide?7:3);dot(0,wide?8:6,wide?5:2,'#ff8183',wide?3:1.4);
 c.restore()
}
function draw(){
 c.save();c.setTransform(2.5,0,0,2.5,0,0);c.lineJoin=c.lineCap='round';
 sky();board();
 for(const [x,y,t] of s.fx){
  const f=(s.time-t)/.38;
  if(f<1)for(let j=0;j<8;j++)dot(x+cos(j*PI/4)*36*f,y+sin(j*PI/4)*36*f,4*(1-f),yellow);
 }
 for(const p of s.stars)if(!p.collected){
  dot(...p,23+sin(s.time*4),'#ffce5222');star(...p,14)
 }
 for(const [u,v] of levels[s.i][3]){dot(u,v,9,ink);dot(u,v,6,'#98b5ec');dot(u,v,3,ink)}
 for(const {u,v} of s.ropes){
  line(u,v,s.x,s.y,6,ink);line(u,v,s.x,s.y,4,'#ed9645');
  c.setLineDash([4,5]);line(u,v,s.x,s.y,3,'#ffe4a7');c.setLineDash([]);
 }
 if((s.i===0||s.i===6)&&s.phase==='hang'){
  c.setLineDash([4,6]);line(s.x-49,104,s.x+49,104,2,'#ffffffbb');c.setLineDash([]);
  dot(s.x-46*cos(s.time*3),104,6,'white');
 }
 bunny();
 if(s.phase!=='win'){
  s.trail.forEach(([x,y],j)=>{if(j%3===0)dot(x,y,1+j/4,'#fff1ba77')});
  c.save();c.translate(s.bx,s.by);c.rotate(-s.flight*7);
  dot(0,0,17,ink);dot(0,0,15,'#ff525d');
  for(let j=0;j<5;j++){c.rotate(PI*.4);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(10,1,15,0);c.arc(0,0,15,0,.62);c.quadraticCurveTo(7,7,0,0);fill(cream)}
  dot(-6,-7,3,'#ffffffba');c.restore();
 }
 if(s.bubble){
  const [x,y]=s.bubble;
  dot(x,y,31,'#52e6ff44');stroke('#a6faff',2.5);
  c.beginPath();c.arc(x,y,26,.5,1.85);stroke('#ffcafc',3);
  c.beginPath();c.arc(x,y,24,3.65,4.35);stroke('white',4);
  dot(x+18,y-16,3,cream);
  if(s.phase==='held'){c.beginPath();c.arc(x,y,37+3*sin(s.time*6),0,PI*2);stroke('#ffffffad',2)}
 }
 if(pointer!=null)path.slice(1).forEach(([x,y],j)=>line(...path[j],x,y,3,'white'));
 c.restore()
}
})();
