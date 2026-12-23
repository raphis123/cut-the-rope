// BITDA • Relay Lab. All positions use a 360 x 560 playfield.
(()=>{
'use strict';
const {sin,cos,hypot,abs,PI,sqrt}=Math;
const dt=1/180,G=850,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const candySize=360*Physics.CANDY_RADIUS_NORM*2*1.648;
// Pads [x,y,angle in degrees,travel,period] use screen-space clockwise angles.
// The centre of the contact plane is one candy radius above the visible rubber.
const levels=[
 {name:'첫 반사',swing:.29,bg:4,start:[72,144],pins:[[72,39]],pads:[[72,403,12]],goal:[291,427],stars:[[72,291],[163,278],[237,314]],tip:'사탕이 판 위로 돌아올 때 줄을 잘라 봐'},
 {name:'바람 타기',swing:.33,bg:2,start:[65,134],pins:[[65,36]],bubble:[65,398],wind:[313,157,1],goal:[282,492],stars:[[65,311],[168,239],[278,104]],tip:'흔들리는 사탕을 물방울 안에 떨어뜨려 봐'},
 {name:'추와 별',bg:1,lever:1,pivot:209,arm:63,weightY:267,reach:12,goal:[48,376],stars:[[263,288],[207,213,47,3.5],[78,310]],tip:'추를 축에서 멀리 떨어뜨릴수록 높이 날아가'},
 {name:'두 번의 반동',swing:0.19,bg:4,start:[69,152],pins:[[69,48]],pads:[[69,353,16],[275,441,-30]],goal:[85,493],stars:[[155,268],[265,380],[190,371,46,3.2]],tip:'두 판의 기울기와 움직이는 별의 높이를 살펴봐'},
 {name:'돌아오는 길',swing:0.115,bg:3,start:[110,161],pins:[[42,45],[173,45]],pads:[[269,424,-21]],goal:[49,466],stars:[[181,196],[260,345],[159,319]],tip:'왼쪽 줄을 자르고 오른쪽 판에 사탕을 떨어뜨려 봐'},
 {name:'역풍',swing:0.245,bg:2,start:[291,136],pins:[[291,42]],bubble:[291,346],wind:[286,136,-1],pads:[[87,427,7]],goal:[243,440],stars:[[232,240],[90,83],[174,263]],tip:'물방울을 터뜨리는 높이에 따라 반동이 달라져'},
 {name:'움직이는 발판',swing:0.15,bg:5,start:[118,141],pins:[[118,38]],pads:[[143,397,12,77,3.8]],goal:[309,419],stars:[[118,260],[194,276],[266,316]],tip:'레일을 따라 움직이는 판이 도착하기 전에 줄을 잘라 봐'},
 {name:'두 번째 비행',swing:0.23,liftRate:1.35,bg:2,start:[61,139],pins:[[61,43]],bubble:[61,399],second:[180,429],wind:[299,211,1],goal:[300,491],stars:[[116,254],[180,349],[297,119]],tip:'첫 물방울에서 내려와 두 번째 물방울로 갈아타 봐'},
 {name:'긴 포물선',bg:1,lever:1,pivot:180,arm:81,weightY:303,reach:21,len:110,goal:[50,132],stars:[[215,275],[166,159],[113,114]],tip:'추를 왼쪽 끝 가까이 떨어뜨려 높이 날려 봐'},
 {name:'기류 릴레이',bg:6,lever:-1,pivot:140,arm:86,weightY:302,reach:12,len:82,bubble:[179,212],wind:[193,96,1],pads:[[311,341,-7,0,1,34]],goal:[128,346],stars:[[102,272],[310,63],[262,220,17,3.8]],tip:'추의 착지점을 조절해 물방울에 사탕을 넣어 봐'},
 {name:'벽을 맞혀라',swing:.34,bg:4,start:[68,129],pins:[[68,36]],pads:[[68,391,26],[284,354,-90,0,1,73]],goal:[151,491],stars:[[68,261],[183,332],[247,401]],tip:'첫 반동으로 오른쪽 벽을 맞혀 사탕을 돌려보내 봐'},
 {name:'별의 궤도',bg:5,lever:-1,pivot:151,arm:63,weightY:267,reach:12,goal:[312,376],stars:[[97,288],[151,202,29,3.4,1],[282,310]],tip:'빙글도는 별과 사탕이 꼭대기에서 만나게 해 봐'},
 {name:'고개를 드는 판',swing:.16,bg:3,start:[278,146],pins:[[278,43]],pads:[[278,410,-12,0,1,54,9,3.6]],goal:[62,439],stars:[[278,295],[202,288],[123,288]],tip:'사탕이 닿을 때 판이 얼마나 기울어질지 생각해 봐'},
 {name:'갈아타는 진자',swing:.115,bg:2,start:[110,161],pins:[[42,45],[173,45]],bubble:[293,379],wind:[316,170,-1],pads:[[94,411,5]],goal:[229,480],stars:[[182,197],[99,96],[165,255]],tip:'두 줄을 차례로 잘라 오른쪽 물방울에 올라타 봐'},
 {name:'공중에서 만나기',bg:6,lever:1,pivot:142,arm:79,reach:16,weightY:294,len:116,bubble:[158,205],shuttle:[39,3.7],wind:[192,75,1],goal:[305,360],stars:[[199,327],[298,59],[233,132]],tip:'움직이는 물방울과 사탕이 만날 곳을 예상해 봐'},
 {name:'이동 뱅크',swing:.24,bg:5,start:[283,129],pins:[[283,36]],pads:[[245,391,-26,47,3.1],[74,354,90,0,1,73]],goal:[185,491],stars:[[283,261],[177,332],[113,401]],tip:'움직이는 판에서 왼쪽 벽으로 튕겨 봐'},
 {name:'돌아온 포물선',bg:1,lever:1,pivot:180,arm:99,weightY:303,reach:11,len:110,pads:[[58,127,86,0,1,55]],goal:[166,335],stars:[[215,275],[149,117],[99,245]],tip:'추를 판 끝에 떨어뜨려 왼쪽 벽까지 날려 봐'},
 {name:'공중 환승',swing:.22,bg:2,start:[65,133],pins:[[65,36]],pads:[[65,414,14]],bubble:[219,292],shuttle:[45,3.4],wind:[257,182,1],goal:[306,207],stars:[[65,251],[143,273],[302,93]],tip:'반동으로 물방울에 올라탄 뒤 바람을 타 봐'},
 {name:'엇갈린 반동',swing:.19,bg:3,start:[69,152],pins:[[69,48]],pads:[[77,353,16,20,3.1],[268,441,-30,0,1,57,10,3.7]],goal:[85,493],stars:[[155,268],[265,380],[190,371,26,3.2,1]],tip:'두 번째 판이 기울어지는 박자를 살펴봐'},
 {name:'하늘 한 바퀴',bg:6,lever:1,pivot:220,arm:92,weightY:302,reach:8,len:82,bubble:[196,212],shuttle:[24,3.6],wind:[193,96,-1],pads:[[65,341,7,0,1,34]],goal:[208,339],stars:[[258,272],[67,63],[92,183,17,3.8]],tip:'날아오는 물방울에 올라타 왼쪽 판까지 건너가 봐'},
 {name:'핀볼 한 방',bg:4,start:[103,135],pins:[[103,38]],swing:.08,bumps:[[95,407]],goal:[295,435],stars:[[103,259],[176,230],[258,304]],tip:'범퍼의 오른쪽 어깨를 맞혀 봐'},
 {name:'벽 타고 복귀',bg:5,start:[256,132],pins:[[256,36]],swing:.14,bumps:[[278,400]],pads:[[55,304,90,0,1,85]],goal:[153,466],stars:[[256,246],[162,263],[69,292]],tip:'둥근 범퍼에서 왼쪽 벽으로 튕겨 봐'},
 {name:'달리는 벨트',bg:3,start:[74,134],pins:[[74,39]],swing:.34,belt:[40,186,290,175],goal:[299,464],stars:[[78,220],[152,285],[243,335,20,3]],tip:'오른쪽으로 흔들릴 때 놓으면 벨트 끝에서 더 멀리 날아가'},
 {name:'벨트 역주행',bg:2,start:[286,134],pins:[[286,39]],swing:.32,belt:[173,323,242,-157],pads:[[72,432,27]],goal:[266,463],stars:[[223,242],[103,328],[174,352]],tip:'왼쪽으로 달려 판을 밟고 반대편으로 건너가 봐'},
 {name:'회전 투수',bg:1,start:[102,133],pins:[[102,38]],swing:.23,rotor:[112,324,1],goal:[303,428],stars:[[101,207],[173,291],[242,338]],tip:'보라색 원에 잡히면 화면을 톡 눌러 던져 봐'},
 {name:'회전과 반사',bg:6,start:[251,133],pins:[[251,38]],swing:.25,rotor:[247,279,-1],pads:[[73,403,26]],goal:[272,449],stars:[[178,230],[76,322],[164,302]],tip:'회전 중 왼쪽 판을 향할 때 화면을 톡 눌러 봐'},
 {name:'가속 링',bg:5,start:[74,138],pins:[[74,37]],swing:.26,jet:[75,365,-52,463,16,3.6],goal:[296,408],stars:[[74,251],[161,287],[253,326]],tip:'링의 화살표가 가리키는 각도로 발사돼'},
 {name:'시소와 링',bg:1,lever:1,pivot:176,arm:72,weightY:280,reach:16,len:86,jet:[194,237,-121,515,17,3.5],goal:[52,96],stars:[[236,322],[146,174],[116,121]],tip:'추의 착지점과 링이 기우는 순간을 함께 봐'},
 {name:'벨트 핀볼',bg:4,start:[80,139],pins:[[80,41]],swing:.13,belt:[36,158,254,178],bumps:[[282,450]],goal:[63,462],stars:[[128,254],[219,308],[160,366]],tip:'벨트 끝에서 날아가 범퍼의 왼쪽을 맞혀 봐'},
 {name:'궤도 탈출',bg:6,start:[93,131],pins:[[93,35]],swing:.24,rotor:[96,288,1],jet:[267,337,165,525,13,4],goal:[61,481],stars:[[169,244],[209,357],[138,408]],tip:'회전 팔에서 링으로 던져 왼쪽 아래로 돌아와 봐'}
];
const weightHalf=13.5;
function create(i){
 const l=levels[i],d=l.lever||0,[x,y]=l.start||[l.pivot+88*d,464];
 const pins=(l.pins||[]).map(([u,v])=>({u,v,length:hypot(x-u,y-v)}));
 const len=l.len||142;
 const weight=d?{u:l.pivot-d*l.arm,x:l.pivot-d*l.arm,y:l.weightY,
  v:l.weightY-len,length:len,angle:0,omega:-d*l.reach*sqrt(G/len)/len,
  vx:-d*l.reach*sqrt(G/len),vy:0,cut:false}:null;
 return {l,i,x,y,pins,weight,spent:false,a:.116*d,
  angle:0,omega:l.swing?l.swing*sqrt(G/pins[0].length):0,vx:l.swing?l.swing*sqrt(G*pins[0].length):0,vy:0,phase:pins.length?'rope':'rest',time:0,score:0,msg:l.tip,
  stars:l.stars.map(([x,y,amp,period,orbit])=>({x,y,base:y,cx:x,amp,period,orbit})),
  pads:(l.pads||[]).map(([x,y,degrees,travel=0,period=1,half=52,tilt=0,cycle=1])=>({
   x,y,half,base:x,travel,period,a:degrees*PI/180,rest:degrees*PI/180,tilt:tilt*PI/180,cycle,rate:0,vx:0})),
  bubble:l.bubble?.slice(),second:l.second?.slice(),trail:[],fx:[],events:[],snips:[]};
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
 if(w&&!w.cut&&crosses(w.u,w.v,w.x,w.y)){
  w.cut=true;s.msg='추가 떨어지는 중이야';
 }
 if(s.phase==='rope'){
  s.pins=s.pins.filter(r=>!crosses(r.u,r.v,s.x,s.y));
  if(!s.pins.length){s.phase='free';s.msg=s.l.bubble?'물방울을 만나면 위로 떠올라':'사탕의 움직임을 따라가 봐'}
  else if(hit)s.msg='원하는 방향으로 움직일 때 남은 줄을 잘라 봐';
 }
 if(hit)cue(s,'cut');
 return hit;
}
function tap(s,x,y){
 if(s.done)return;
 if(s.phase==='spin'){
  const d=s.l.rotor[2];s.vx=-d*330*sin(s.theta);s.vy=d*330*cos(s.theta);
  s.phase='free';s.released=true;s.msg='접선 방향으로 출발!';cue(s,'cut');return;
 }
 if(s.phase==='lift'&&hypot(s.x-x,s.y-y)<47){
  s.phase='free';s.vx*=.12;s.vy=25;s.trail=[];s.msg='물방울이 터졌어!';
  cue(s,'pop');burst(s,s.x,s.y,'#bfffff');return;
 }
}
function reflect(s,p,oldX,oldY){
 // Sweep the candy against the finite top face, in the moving platform frame.
 const tx=cos(p.a),ty=sin(p.a),nx=ty,ny=-tx;
 const prev=p.a-p.rate*dt;
 const x0=oldX-p.x+p.vx*dt,y0=oldY-p.y,x1=s.x-p.x,y1=s.y-p.y;
 const before=x0*sin(prev)-y0*cos(prev),after=x1*nx+y1*ny;
 if(before<0||after>0||before<=after)return;
 const f=before/(before-after);
 const along=(x0+(x1-x0)*f)*tx+(y0+(y1-y0)*f)*ty;
 if(abs(along)>p.half)return;
 // Include the tangential speed of a rotating pad at its contact point.
 const ux=p.vx-ty*along*p.rate,uy=tx*along*p.rate;
 const vx=s.vx-ux,vy=s.vy-uy,normal=vx*nx+vy*ny;
 if(normal>=0)return;
 const rebound=.75;
 s.vx=ux+rebound*(vx-2*normal*nx);
 s.vy=uy+rebound*(vy-2*normal*ny);
 s.x=oldX+(s.x-oldX)*f+s.vx*dt*(1-f);
 s.y=oldY+(s.y-oldY)*f+s.vy*dt*(1-f);
 p.hit=s.time;cue(s,'bounce');burst(s,s.x-17*nx,s.y-17*ny,'#b0ffef');
 s.msg='탄성판에 맞았어!';
}
// The same pendulum drives free weights and single ropes. Keep weight swings
// periodic so a missed release window returns at the same place next cycle.
function swing(obj,u,v,len,damping){
 obj.omega-=dt*(G/len*sin(obj.angle)+damping*obj.omega);
 obj.angle+=obj.omega*dt;
 const dx=len*sin(obj.angle),dy=len*cos(obj.angle);
 obj.x=u+dx;obj.y=v+dy;obj.vx=dy*obj.omega;obj.vy=-dx*obj.omega;
}
function seat(s){
 const d=s.l.lever;
 s.x=s.l.pivot+d*88*cos(s.a)+26*sin(s.a);
 s.y=480+d*88*sin(s.a)-26*cos(s.a);
}
function lever(s){
 const w=s.weight,d=s.l.lever;
 if(!w||s.phase==='fall')return;
 if(!s.spent){
  // A small damped rock keeps the candy seated without sliding down the beam.
  s.a=d*(.116+.043*sin(6*s.time)*Math.exp(-1.25*s.time));seat(s);
  if(!w.cut){swing(w,w.u,w.v,w.length,0);return}
  w.vy+=G*dt;w.x+=w.vx*dt;w.y+=w.vy*dt;
  const dx=w.x-s.l.pivot,dy=w.y-480;
  const normal=w.vy*cos(s.a)-w.vx*sin(s.a);
  // Project the narrow flat sole onto the finite beam. Use the centre of
  // the overlapping patch for torque instead of a point at the body's centre.
  const depth=(dy+30)*cos(s.a)-dx*sin(s.a)+7+weightHalf*abs(sin(s.a));
  if(depth<0)return;
  const centre=-d*(dx*cos(s.a)+(dy+30)*sin(s.a));
  const half=weightHalf*cos(s.a);
  const inner=Math.max(0,centre-half),outer=Math.min(127.6,centre+half);
  w.arm=(inner+outer)/2;
  if(w.missed||outer<=inner||w.arm<24){
   w.missed=true;
   if(w.y>597&&s.phase==='rest'){
    s.phase='fall';s.vx=d*134;s.vy=134*d*Math.tan(s.a);
    s.miss=centre>127.6?'판을 벗어났어. 조금 더 안쪽으로!':'축에서 더 멀리 떨어뜨려 봐';
   }
   return;
  }
  // Approximate energy transfer: tip speed grows with the moment arm, then
  // saturates as the weight contributes more rotational inertia.
  s.speed=2.23*normal*w.arm/hypot(105,w.arm);
  s.hit=s.time;s.initialAngle=s.a;s.spent=true;s.phase='launch';
  cue(s,'bounce');burst(s,w.x,w.y+30,'#fff6a2');
 }
 const t=s.time-s.hit;
 if(s.phase==='launch'){
  s.a=d*Math.max(-.235,d*s.initialAngle-t*s.speed/88);
  seat(s);
  if(s.a*d<=-.235){
   s.phase='free';s.vx=-d*sin(.235)*s.speed;s.vy=-cos(.235)*s.speed;
   s.msg='축에서 '+Math.round(w.arm/127.6*100)+'% 지점에 착지';
  }
 }else s.a=d*(-.235+.055*sin((t-.05)*22)*Math.exp(-6*t));
 w.x=s.l.pivot-d*w.arm*cos(s.a)+37*sin(s.a);
 w.y=480-d*w.arm*sin(s.a)-37*cos(s.a);
}
// Each device uses the same fixed step as the pendulum.
function devices(s,oldY){
 const {belt,rotor,jet,bumps}=s.l;
 if(belt&&oldY<belt[2]&&s.y>=belt[2]&&s.x>=belt[0]&&s.x<=belt[1]){
  s.phase='ride';s.y=belt[2];s.vy=0;s.vx=belt[3]+s.vx*.68;
  cue(s,'click');s.msg='벨트 끝까지 속도를 실어 봐';return;
 }
 if(rotor&&!s.released&&hypot(s.x-rotor[0],s.y-rotor[1])<=68){
  s.phase='spin';s.theta=Math.atan2(s.y-rotor[1],s.x-rotor[0]);
  s.msg='화살표 방향으로 던지려면 화면을 톡!';cue(s,'click');return;
 }
 if(jet&&!s.fired&&hypot(s.x-jet[0],s.y-jet[1])<=32){
  const a=jetAngle(jet,s.time);
  s.fired=s.time;s.vx=jet[3]*cos(a);s.vy=jet[3]*sin(a);
  s.x=jet[0];s.y=jet[1];burst(s,s.x,s.y,'#81fffa');cue(s,'bounce');s.msg='링을 통과했어!';
 }
 for(const [x,y] of bumps||[]){
  const dx=s.x-x,dy=s.y-y,r=hypot(dx,dy);
  if(r>51||!r)continue;
  const nx=dx/r,ny=dy/r,v=s.vx*nx+s.vy*ny;
  if(v>=0)continue;
  const kick=Math.max(310,-v*.84);
  s.vx+=(kick-v)*nx;s.vy+=(kick-v)*ny;
  s.x=x+nx*51;s.y=y+ny*51;s.bump=s.time;
  cue(s,'bounce');burst(s,s.x,s.y,'#ffafab');s.msg='범퍼에 맞았어!';
 }
}
function jetAngle(j,t){return (j[2]+j[4]*sin(2*PI*t/j[5]))*PI/180}
function step(s){
 s.time+=dt;
 if(s.done)return;
 lever(s);if(s.done)return;
 const {l}=s;
 for(const p of s.pads)if(p.travel){
  const x=p.base+p.travel*sin(2*PI*s.time/p.period);
  p.vx=(x-p.x)/dt;p.x=x;
 }
 for(const p of s.pads)if(p.tilt){
  const a=p.rest+p.tilt*sin(2*PI*s.time/p.cycle);
  p.rate=(a-p.a)/dt;p.a=a;
 }
 for(const star of s.stars)if(star.amp&&!star.got){
  const angle=2*PI*s.time/star.period;
  star.y=star.base+star.amp*sin(angle);
  if(star.orbit)star.x=star.cx+star.amp*cos(angle);
 }
 if(l.shuttle&&s.bubble)s.bubble[0]=l.bubble[0]+l.shuttle[0]*sin(2*PI*s.time/l.shuttle[1]);
 if(s.phase==='rope'&&s.pins.length===l.pins.length){
  if(s.pins.length===1){
   const {u,v,length}=s.pins[0];
   swing(s,u,v,length,.37);
  }else{
   // A pair of elastic ropes shares a short lateral sway at spawn.
   const a=14*Math.exp(-1.2*s.time),q=4*s.time;
   s.x=l.start[0]+a*sin(q);s.y=l.start[1]-a*.4*cos(q*2);
   s.vx=a*(4*cos(q)-1.2*sin(q));s.vy=a*.4*(8*sin(q*2)+1.2*cos(q*2));
  }
 }else if(s.phase==='free'||s.phase==='rope'){
  const oldX=s.x,oldY=s.y;
  s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
  for(const {u,v,length} of s.pins){
   const dx=s.x-u,dy=s.y-v,r=hypot(dx,dy);
   if(r<=length)continue;
   const nx=dx/r,ny=dy/r,out=Math.max(0,nx*s.vx+ny*s.vy);
   s.x=u+nx*length;s.y=v+ny*length;s.vx-=out*nx;s.vy-=out*ny;
  }
  if(s.phase==='free'){
   for(const p of s.pads)reflect(s,p,oldX,oldY);
   if(l.belt||l.rotor||l.jet||l.bumps)devices(s,oldY);
   if(s.bubble&&hypot(s.x-s.bubble[0],s.y-s.bubble[1])<=31){
    [s.x,s.y]=s.bubble;s.bubble=s.second;s.second=null;s.phase='lift';s.vy=-84*(l.liftRate||1);s.vx=0;s.trail=[];
    s.msg=s.bubble?'두 번째 물방울 위에서 톡 눌러 봐':'원하는 위치에서 물방울을 톡 눌러 봐';cue(s,'click');
   }
  }
 }else if(s.phase==='ride'){
  s.x+=s.vx*dt;
  if(s.x<l.belt[0]||s.x>l.belt[1])s.phase='free';
 }else if(s.phase==='spin'){
  const [x,y,d]=l.rotor;
  s.theta+=d*3.5*dt;
  s.x=x+68*cos(s.theta);s.y=y+68*sin(s.theta);
  s.vx=-d*330*sin(s.theta);s.vy=d*330*cos(s.theta);
 }else if(s.phase==='fall'){
  if(!s.weight?.missed||abs(s.x-l.pivot)>128)s.vy+=G*dt;
  s.x+=s.vx*dt;s.y+=s.vy*dt;
 }else if(s.phase==='lift'){
  const zone=l.wind;
  const drift=zone&&s.y<zone[0]&&s.y>zone[1]?zone[2]*114*(l.liftRate||1):0;
  s.vx+=(drift-s.vx)*.10;s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.x<32||s.x>328){s.x=clamp(s.x,32,328);s.vx=0}
 }
 for(const star of s.stars)if(s.phase!=='fall'&&!star.got&&hypot(star.x-s.x,star.y-s.y)<29){
  star.got=true;s.score++;cue(s,'star');burst(s,star.x,star.y,'#ffe45a');
 }
 const [gx,gy]=l.goal;
 if(s.phase==='free'&&hypot(s.x-gx,s.y-gy-5)<38)
  return finish(s,true,(s.score===3?'완벽해!':'성공!')+'  ★ '+s.score+' / 3');
 // A missed target is only a hint. Keep simulating the entire descent.
 if(s.phase==='free'&&s.spent&&!l.jet&&(!l.bubble||s.bubble)){
  const [tx,ty]=l.shuttle?[l.bubble[0]-l.shuttle[0]*l.lever,l.bubble[1]]:(s.bubble||l.goal);
  if((tx-s.x)*l.lever>38)s.miss='너무 높아! 직전보다 축 쪽으로';
  else if(s.vy>0&&s.y>ty+45&&!s.miss)s.miss='짧았어! 직전보다 판 끝 쪽으로';
 }
 if(s.phase==='lift'&&s.y< -39){
  s.phase='fall';s.vx=s.vy=0;s.miss='물방울을 조금 일찍 터뜨려 봐';
 }
 if(s.y>560+candySize/2+6){
  s.goneAt??=s.time;
  if(s.time-s.goneAt>=.10)finish(s,false,s.miss||(l.pads?'판에 닿는 위치와 타이밍을 살펴봐':'줄을 자르는 순간을 바꿔 봐'));
 }
}
const lab=document.createElement('dialog'),entry=document.querySelector('#btn-lab');
lab.id='playlab';lab.setAttribute('aria-label','릴레이 플레이 랩');
lab.innerHTML=`<header class="hud"><div class="hud-left"><span class="level-badge"></span></div>
<div class="hud-center"><div class="stars-display">${'<img alt="" class="hud-star-slot">'.repeat(3)}</div></div>
<div class="hud-right"><div class="hud-buttons"><button class="btn-icon" aria-label="다시 시작" id="again">↺</button>
<button class="btn-icon" aria-label="메뉴" id="home">☰</button></div></div></header>
<div class="chapter"><b></b><span></span><button id="pick" type="button" aria-pressed="false">♡ 후보</button></div>
<canvas width="900" height="1400" aria-label="줄을 그어 자르고 물방울을 눌러 터뜨리세요"></canvas>
<footer><output aria-live="polite"></output><button class="action" hidden></button></footer>
<nav aria-label="스테이지 선택">${levels.map((l,i)=>'<button class="lvl-cell" title="'+l.name+'">'+(i+1)+'</button>').join('')}
${['1–10','11–20','21–30'].map(n=>'<button class="group">'+n+'</button>').join('')}<button type="button" id="filter"  aria-pressed="false" aria-label="후보만 보기">♥ 0</button></nav>`;
document.body.append(lab);
const find=q=>lab.querySelector(q),canvas=find('canvas'),c=canvas.getContext('2d'),next=find('.action'),info=find('output'),buttons=[...lab.querySelectorAll('nav .lvl-cell')];
let s,frame,last,acc,pointer,path,audio,muted=false;

const key='bitda.arc.v1',records=Array(levels.length).fill(-1);
try{
 const scores=JSON.parse(localStorage.getItem(key));
 records.forEach((_,i)=>{if(Number.isInteger(scores?.[i]))records[i]=clamp(scores[i],-1,3)});
}catch{}
const pick=find('#pick'),filter=find('#filter'),pickKey='bitda.arc.picks';
const picks=new Set();
let onlyPicks=false;
try{
 for(const i of JSON.parse(localStorage.getItem(pickKey)||'[]'))
  if(Number.isInteger(i)&&levels[i])picks.add(i);
}catch{}
const groups=[...lab.querySelectorAll('.group')];
groups.forEach((b,i)=>b.onclick=()=>{
 const first=buttons.findIndex((_,n)=>Math.floor(n/10)===i&&picks.has(n));
 if(onlyPicks&&picks.size>10&&first>=0)reset(first);
 else{onlyPicks=false;reset(i*10)}
});
function showPicks(){
 const group=Math.floor(s.i/10);
 groups.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));

 const chosen=picks.has(s.i);
 pick.setAttribute('aria-pressed',String(chosen));
 pick.textContent=chosen?'♥ 후보':'♡ 후보';
 filter.textContent=onlyPicks?'전체':'♥ '+picks.size;
 filter.disabled=!picks.size;
 filter.setAttribute('aria-label',onlyPicks?'전체 보기':'후보 '+picks.size+'개만 보기');
 filter.setAttribute('aria-pressed',String(onlyPicks));
 buttons.forEach((b,i)=>{
  b.hidden=onlyPicks&&!picks.has(i)||(!onlyPicks||picks.size>10)&&Math.floor(i/10)!==group;
  b.classList.toggle('favorite',picks.has(i));
  b.setAttribute('aria-label',(i+1)+'단계 '+levels[i].name+(picks.has(i)?' 후보':''));
 });
 if(s.done&&s.phase==='win')next.textContent=onlyPicks?(picks.size===1?'다시 하기':'다음 후보 ›'):(s.i===levels.length-1?'처음부터':'다음 단계 ›');
}
pick.onclick=()=>{
 if(picks.has(s.i))picks.delete(s.i);else picks.add(s.i);
 try{localStorage.setItem(pickKey,JSON.stringify([...picks]))}catch{}
 if(!picks.size)onlyPicks=false;
 if(onlyPicks&&!picks.has(s.i))reset(Math.min(...picks));else showPicks();
};
filter.onclick=()=>{
 onlyPicks=!onlyPicks;
 if(onlyPicks&&!picks.has(s.i))reset(Math.min(...picks));else showPicks();
};
function progress(){
 showPicks();
 records.forEach((n,i)=>{if(n>=0)buttons[i].dataset.stars='★'.repeat(n)||'✓'});
 find('.chapter span').textContent='★ '+records.reduce((n,x)=>n+Math.max(0,x),0)+' / '+(levels.length*3);
}
function sound(n){window.GameSettings?.play(n,{hit:true,distance:65,speed:700})}
const slots=[...lab.querySelectorAll('.hud-star-slot')];
function hud(){
 find('.level-badge').textContent='VII · '+(s.i+1);
 slots.forEach((el,j)=>el.src=(j<s.score?star:empty).src);
}
const lastStrike=[];
function reset(i){
 if(s?.spent)lastStrike[s.i]=s.weight.arm;
 s=create(i);hud();path=[];pointer=null;last=performance.now();acc=0;next.hidden=true;
 buttons.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
 if(lastStrike[i])s.msg='흰 삼각형은 직전에 추가 닿은 곳이야';
 info.textContent=s.msg;
 find('.chapter b').textContent=s.l.name;
 lab.style.backgroundImage='linear-gradient(#ffffff12,#ffffff12),url(img/backgrounds/ingame_bg0'+s.l.bg+'.webp)';
 progress();
}
buttons.forEach((b,i)=>{b.onpointerdown=e=>{if(e.isPrimary&&e.button===0)reset(i)};b.onclick=e=>{if(e.detail===0)reset(i)}});
function advance(){
 if(!s.done)return;
 let i=s.i;
 if(s.phase==='win')do{i=(i+1)%levels.length}while(onlyPicks&&!picks.has(i));
 reset(i);
}
next.onpointerdown=e=>{if(e.isPrimary&&e.button===0)advance()};
next.onclick=e=>{if(e.detail===0)advance()};
find('#again').onclick=()=>reset(s.i);
find('#home').onclick=()=>{
 if(entry)return lab.close();
 muted=!muted;find('#home').textContent=muted?'소리 끔':'소리 켬';
};
function openLab(){if(lab.open)return;onlyPicks=false;const n=Number(new URLSearchParams(location.search).get('stage'));
 reset(Number.isInteger(n)&&n>=1&&n<=levels.length?n-1:0);lab.showModal();frame=requestAnimationFrame(loop)}
lab.onclose=()=>cancelAnimationFrame(frame);
lab.oncancel=e=>{if(!entry)e.preventDefault()};
if(entry)entry.onclick=openLab;
if(!entry||['relay10','slope10','pendulum10','arc10','arc15','arc20','lab30'].includes(new URLSearchParams(location.search).get('v')))queueMicrotask(openLab);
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
   if(!win)next.textContent='다시 도전';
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
 if(p.tilt){
  line(p.x,p.y+10,p.x,p.y+61,9,ink);line(p.x,p.y+10,p.x,p.y+61,4,'#ffac3e');
  box(p.x-19,p.y+59,38,7,3,'#65869d');
 }
 const t=s.time-(p.hit??-1),press=t<.22?7*sin(t*PI/.22):0;
 if(p.travel){
  const left=p.base-p.travel,right=p.base+p.travel;
  line(left,p.y+49,right,p.y+49,11,ink);
  line(left,p.y+49,right,p.y+49,5,'#91b2cc');
  for(const x of [left,right]){dot(x,p.y+49,8,ink);dot(x,p.y+49,4,yellow)}
  line(p.x,p.y+49,p.x,p.y+27,14,ink);
 }
 c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(p.half/52,1);
 for(const x of [-31,31]){
  c.beginPath();c.moveTo(x,46);
  for(let j=0;j<=4;j++)c.lineTo(x+(j%2?5:-5),44-j*(16-press)/4);
  stroke(ink,6);stroke('#ffd35e',2.6);
 }
 box(-44,44,88,8,4,'#62839a');
 c.translate(0,press);box(-52,17,104,14,5,'#108b85');
 box(-52,17,104,9,4,'#66f5cb');line(-46,20,46,20,2,'#e2fff5');
 c.restore();
}
function wind(){
 const [lo,hi,dir]=s.l.wind;
 c.save();c.beginPath();c.rect(0,hi,360,lo-hi);c.clip();
 const g=c.createLinearGradient(0,hi,0,lo);
 g.addColorStop(0,'#aaffff00');g.addColorStop(.3,'#aaffff53');g.addColorStop(.7,'#aaffff53');g.addColorStop(1,'#aaffff00');
 c.fillStyle=g;c.fillRect(0,hi,360,lo-hi);
 for(let j=0;j<3;j++)for(let k=0;k<4;k++){
  const u=(k*117+j*47+s.time*114*(s.l.liftRate||1))%468-50,v=hi+(j+.5)*(lo-hi)/3;
  const x=dir>0?u:360-u;
  const w=24+8*j;
  line(x-dir*w,v,x,v,4,'#257591a8');line(x-dir*w,v,x,v,2.4,'#ffffffdd');
  line(x-dir*6,v-5,x,v,2.6,'#ffffffeb');line(x-dir*6,v+5,x,v,2.6,'#ffffffeb');
 }
 c.restore();
}
function board(){
 const w=s.weight;
 c.save();c.translate(s.l.pivot,480);
 c.beginPath();c.moveTo(-34,54);c.lineTo(0,-7);c.lineTo(34,54);c.closePath();
 fill('#ffb134');stroke(ink,3);box(-42,48,84,10,5,'#137987');
 c.rotate(s.a);box(-127.6,-7,255.2,14,7,'#ffb341');
 line(-119,-3,119,-3,2.6,'#ffeb91');
 for(const d of [-1,1]){
  if(d===s.l.lever)line(67*d,-6,109*d,-6,4,'#60e9c7');
  else{
   for(let j=0;j<5;j++){
    const r=21+20*j;
    line(r*d,-5,(r+16)*d,-5,4,['#ffdc7e','#ffb556','#ff8d50','#fa6250','#df4047'][j]);
    line(r*d,0,r*d,4,2,ink);
   }
  }
  dot(118*d,0,2.5,ink);
 }
 if(!s.spent&&lastStrike[s.i]){
  const x=-s.l.lever*lastStrike[s.i];
  c.beginPath();c.moveTo(x,-9);c.lineTo(x-7,-21);c.lineTo(x+7,-21);c.closePath();
  fill('#fff');stroke(ink,2);
 }
 dot(0,0,12,ink);dot(0,0,8,'#64e4d1');dot(0,0,4,'#146479');c.restore();
 if(!w.cut)cord(w.u,w.v,w.x,w.y);
 anchor(w.u,w.v);
 if(w.y<605){
  c.save();c.translate(w.x,w.y);if(s.spent)c.rotate(s.a);else if(!w.cut)c.rotate(-w.angle);
  box(-8,-33,16,19,7,'#7794ae');box(-4,-29,8,9,3,ink,null);
  box(-weightHalf,-23,2*weightHalf,53,[7,7,2,2],'#34435b');box(-weightHalf+1,-23,2*weightHalf-2,44,6,'#68809e');
  line(-7,-17,7,-17,2,'#b3ccdb');arrow(0,2,1,PI/2,yellow);
  line(-9,26,9,26,2,'#ffcd4f');c.restore();
 }
}
function drawDevices(l,t){
 for(const [x,y] of l.bumps||[]){
  const age=t-(s.bump??-1),r=33-(age<.19?5*sin(PI*age/.19):0);
  dot(x,y+3,r+3,ink);dot(x,y,r,'#e13a65');dot(x,y-2,r-4,'#ff8882');
  dot(x,y,21,ink);dot(x,y,18,'#ffcf4c');dot(x,y,12,'#fff1ae');
  for(let i=0;i<8;i++)dot(x+26*cos(i*PI/4),y+26*sin(i*PI/4),2.5,cream);
 }
 if(l.belt){
  const [a,b,y,v]=l.belt;
  box(a-7,y+18,b-a+14,26,13,'#136b77');
  for(const x of [a+6,b-6]){
   dot(x,y+31,9,ink);dot(x,y+31,6,'#9af5e3');
   line(x,y+31,x+5*cos(t*v/13),y+31+5*sin(t*v/13),2,ink);
  }
  c.save();c.beginPath();c.rect(a+18,y+20,b-a-36,22);c.clip();
  for(let x=a+(v*t)%27;x<b+27;x+=27)arrow(x,y+31,Math.sign(v),0,'#bafffa');
  c.restore();
 }
 if(l.rotor){
  const [x,y,d]=l.rotor,held=s.phase==='spin',a=held?s.theta:-PI/2;
  const u=x+68*cos(a),v=y+68*sin(a);
  dot(x,y,68,"#9e61fa25");c.beginPath();c.arc(x,y,68,0,2*PI);stroke('#33267555',6);stroke('#fbf2ffbb',2);
  for(const q of [0,PI])arrow(x+68*cos(q),y,1,q+d*PI/2,'#703bd7');
  line(x,y,u,v,15,ink);line(x,y,u,v,10,'#b08aff');
  dot(x,y,17,ink);dot(x,y,13,'#7743cc');dot(x,y,6,cream);
  dot(u,v,23,ink);dot(u,v,20,'#c5a2ff');dot(u,v,15,'#703cb6');
  if(held){
   const q=a+d*PI/2;
   c.save();c.translate(u,v);c.rotate(q);
   line(24,0,55,0,7,ink);line(24,0,55,0,4,yellow);arrow(48,0,1,0,yellow);c.restore();
  }
 }
 if(l.jet){
  const j=l.jet,[x,y]=j;
  c.save();c.translate(x,y);c.rotate(jetAngle(j,t));
  c.globalAlpha=s.fired ? .48 : 1;
  dot(0,0,35,ink);dot(0,0,32,'#33dfeb');dot(0,0,26,'#195285');
  for(const x of [-9,3,15]){
   line(x-5,-10,x+3,0,4,cream);line(x-5,10,x+3,0,4,cream);
  }
  line(29,-9,42,0,6,ink);line(29,9,42,0,6,ink);
  line(29,-9,42,0,3,yellow);line(29,9,42,0,3,yellow);c.restore();
 }
}
function draw(){
 const {l,time:t}=s,[gx,gy]=l.goal,age=t-(s.ended??t);
 c.save();c.setTransform(2.5,0,0,2.5,0,0);c.clearRect(0,0,360,560);
 c.lineJoin=c.lineCap='round';
 if(l.wind)wind();
 drawDevices(l,t);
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
  if(p.amp)sprite(bubble,p.x,p.y,55+2*wave);
  else dot(p.x,p.y,21+wave*2,'#fff9ba54');
  sprite(star,p.x,p.y,36+wave*2);
 }
 if(s.second)sprite(bubble,...s.second,70+2*sin(t*3));
 if(s.bubble)sprite(bubble,...s.bubble,70+2*sin(t*3));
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
