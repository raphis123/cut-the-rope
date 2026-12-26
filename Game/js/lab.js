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
 {name:'하늘 한 바퀴',bg:6,lever:1,pivot:220,arm:92,weightY:302,reach:8,len:82,bubble:[196,212],shuttle:[24,3.6],wind:[193,96,-1],pads:[[65,341,7,0,1,43]],goal:[208,339],stars:[[258,272],[67,63],[92,183,17,3.8]],tip:'물방울이 왼쪽 판 위에 오면 톡 눌러 봐'},
 {name:'탄성 그물',bg:4,start:[93,135],pins:[[93,38]],swing:.26,net:[96,394,1],goal:[295,415],stars:[[93,256],[174,281],[251,322]],tip:'그물 한가운데로 떨어뜨려 오른쪽으로 튕겨 봐'},
 {name:'벽에서 돌아와',bg:5,start:[259,132],pins:[[259,36]],swing:.28,net:[259,381,-1],pads:[[55,283,90,0,1,78]],goal:[165,471],stars:[[259,238],[162,283],[74,289]],tip:'그물 왼쪽을 밟아 벽에 튕겨 봐'},
 {name:'곡선 활주',bg:3,start:[76,134],pins:[[76,39]],swing:.30,rail:[28,185,235,103,150],goal:[298,391],stars:[[90,247],[148,337],[252,334,15,3]],tip:'레일 높은 곳에 착지하면 더 멀리 날아가'},
 {name:'미끄럼 반사',bg:2,start:[283,134],pins:[[283,39]],swing:.30,rail:[333,204,201,86,92],pads:[[79,431,31]],goal:[273,467],stars:[[285,250],[155,308],[180,366]],tip:'레일을 타고 왼쪽 판에 사탕을 실어 봐'},
 {name:'고무줄 새총',bg:1,start:[95,133],pins:[[95,38]],swing:.24,sling:[90,375,-52],goal:[298,412],stars:[[95,239],[166,322],[247,347]],tip:'고무줄이 늘어나면 화면을 톡! 길수록 멀리 날아가'},
 {name:'새총 뱅크샷',bg:6,start:[264,133],pins:[[264,38]],swing:.26,sling:[264,367,-143],pads:[[54,351,90,0,1,80]],goal:[160,478],stars:[[264,225],[167,350],[79,357]],tip:'왼쪽 벽까지 닿을 만큼 고무줄을 당겨 봐'},
 {name:'고개 드는 포',bg:5,start:[74,138],pins:[[74,37]],swing:.26,jet:[75,365,-52,463,16,3.6],goal:[296,408],stars:[[74,251],[161,243],[253,281]],tip:'사탕이 들어갈 때 포신이 향할 곳을 예상해 봐'},
 {name:'시소와 대포',bg:1,lever:1,pivot:176,arm:72,weightY:280,reach:16,len:86,jet:[194,237,-121,515,17,3.5],goal:[52,96],stars:[[236,322],[138,167],[116,121]],tip:'추가 닿을 곳과 포신이 기우는 순간을 함께 봐'},
 {name:'한 끗 차이',bg:4,start:[103,135],pins:[[103,38]],swing:.10,bumps:[[95,407]],goal:[295,435],stars:[[103,259],[176,230],[258,304]],tip:'범퍼의 노란 부분을 스치듯 맞혀 봐'},
 {name:'별빛 릴레이',bg:6,start:[95,131],pins:[[95,35]],swing:.24,sling:[95,289,-38],jet:[267,337,165,525,13,4],goal:[61,481],stars:[[177,260],[184,377],[138,408]],tip:'고무줄 길이와 대포의 각도를 함께 살펴봐'},
 {name:'몸으로 퐁!',drop:true,bg:4,start:[90,160],pins:[[90,30]],swing:.24,goal:[80,420],stars:[[239,340],[181,277],[121,332]],tip:'줄을 잘라 민트색에 착지해 봐'},
 {name:'물방울 바람',drop:true,bg:2,start:[172,140],pins:[[172,25]],swing:.22,bubble:[175,306],wind:[290,118,-1],goal:[80,420],stars:[[234,316],[175,280],[115,337]],tip:'물방울을 타고 민트색 위에서 톡 터뜨려 봐'},
 {name:'움직이는 시소',drop:true,bg:3,start:[89,145],pins:[[89,32]],swing:.13,slide:28,goal:[80,420],stars:[[252,329],[191,281],[132,342]],tip:'시소가 이동해! 착지하면 그 자리에 멈춰'},
 {name:'두 줄 진자',drop:true,bg:1,start:[153,166],pins:[[101,36],[212,36]],swing:0,goal:[80,420],stars:[[240,323],[183,280],[120,333]],tip:'오른쪽 줄부터 자르고 왼쪽으로 흔들어 봐'},
 {name:'한 번 더 퐁!',drop:true,bg:4,start:[86,151],pins:[[86,25]],swing:.23,pads:[[184,318,0,0,1,31]],goal:[80,420],stars:[[250,318],[197,284],[125,266]],tip:'사탕이 발판에 한 번 튕겨야 해!'},
 {name:'첫 착지',drop:true,polish:true,bg:4,start:[87,166],pins:[[87,29]],swing:.11,goal:[80,420],stars:[[240,318],[182,266],[119,316]],tip:'민트색에 착지한 뒤 눈동자를 봐!'},
 {name:'지렛대의 힘',drop:true,polish:true,bg:1,start:[105,184],pins:[[105,26]],swing:.41,goal:[80,420],stars:[[240,318],[182,266],[119,316]],tip:'끝에 가까이 착지할수록 사탕이 멀리 날아가'},
 {name:'높이에서 퐁',mark:true,drop:true,polish:true,bg:3,start:[108,100],pins:[[108,16]],swing:.24,goal:[80,420],stars:[[240,318],[182,266],[119,316]],tip:'높이서 떨어질 땐 축에 조금 더 가까이!'},
 {name:'움직이는 과녁',drop:true,polish:true,bg:2,start:[92,155],pins:[[92,27]],swing:.15,slide:36,goal:[80,420],stars:[[240,318],[182,266],[119,316]],tip:'내려오는 동안 시소가 어디에 있을까?'},
 {name:'두 번째 도약',drop:true,polish:true,bg:4,start:[86,152],pins:[[86,25]],swing:.205,pads:[[184,318,0,0,1,24]],goal:[80,420],stars:[[250,318],[197,284],[125,266]],tip:'시소로 사탕을 띄워 쿠션판에 한 번 튕겨 봐'}
];
const weightHalf=13.5;
function create(i){
 const l=levels[i].drop?{...levels[i]}:levels[i],d=l.lever||0,[x,y]=l.start||[l.pivot+88*d,464];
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
 if(s.done||s.exit)return false;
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
 if(hit&&s.l.drop&&s.pins.length===1){
  const r=s.pins[0];
  s.angle=Math.atan2(s.x-r.u,s.y-r.v);s.omega=0;
  s.msg='시소 쪽으로 움직일 때 남은 줄을 잘라 봐';
 }
 if(hit&&s.l.drop&&!s.pins.length){s.phase='drop';s.release=s.time;s.msg=s.bubble?'물방울 속으로!':'시소를 향해 낙하 중!'}
 if(hit)cue(s,'cut');
 return hit;
}
function tap(s,x,y){
 if(s.done||s.exit)return;
 if(s.phase==='float'&&hypot(s.x-x,s.y-y)<60){popActor(s);return}
 if(s.phase==='aim'){
  const a=s.l.sling[2]*PI/180,v=288+215*s.pull;
  s.phase='free';s.released=true;s.vx=v*cos(a);s.vy=v*sin(a);
  s.msg='고무줄을 '+Math.round(s.pull*100)+'% 당겼어';cue(s,'bounce');return;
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
 const rebound=s.l.drop?1.04:.75; // Extra spring travel in the relay stages.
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
// Rail coordinates run from the high end (0) to the lip (1).
function railY([a,b,y,drop,bow],u){return y+drop*u+bow*u*(1-u)}
function slope([a,b,y,drop,bow],u){return (drop+bow*(1-2*u))/abs(b-a)}
function devices(s,oldX,oldY){
 const {rail,net,sling,jet,bumps}=s.l;
 if(net&&!s.landed&&s.vy>0){
  const [x,y,d]=net,h=y+(s.x-x)*d*.21;
  if(abs(s.x-x)<66&&oldY<h&&s.y>=h){
   s.landed=s.time;s.phase='stretch';s.y=h;s.touchY=h;
   s.depth=clamp(s.vy*.069,22,52);return;
  }
 }
 if(rail&&!s.onRail){
  const [a,b]=rail,u=(s.x-a)/(b-a);
  if(u>=0&&u<=1&&oldY<railY(rail,(oldX-a)/(b-a))&&s.y>=railY(rail,u)){
   const m=slope(rail,u);
   s.speed=Math.max(0,(Math.sign(b-a)*s.vx+s.vy*m)/hypot(1,m))*.77;
   s.onRail=true;s.phase='roll';s.y=railY(rail,u);cue(s,'click');return;
  }
 }
 if(sling&&!s.released&&hypot(s.x-sling[0],s.y-sling[1])<=39){
  s.grab=s.time;s.phase='aim';s.pull=0;s.vx=s.vy=0;s.x=sling[0];s.y=sling[1];s.trail=[];
  s.msg='길게 늘어날수록 멀리 날아가. 화면을 톡!';cue(s,'click');return;
 }
 if(jet&&!s.fired&&hypot(s.x-jet[0],s.y-jet[1])<=32){
  const a=jetAngle(jet,s.time);
  s.fired=s.time;s.vx=jet[3]*cos(a);s.vy=jet[3]*sin(a);
  s.x=jet[0]+39*cos(a);s.y=jet[1]+39*sin(a);burst(s,s.x,s.y,'#81fffa');cue(s,'bounce');s.msg='대포 발사!';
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
// Stages 31–40. Before impact x/y tracks the swinging actor; after takeoff it tracks the candy.
const actorSize=111,bodyHeight=actorSize*144/200,dropScale=bodyHeight/102;
const pivotY=468,restAngle=.145;
function onBeam(s,arm,above,a){
 return [(s.pivotX??180)+arm*cos(a)+above*sin(a),pivotY+arm*sin(a)-above*cos(a)];
}
function tilt(age){
 if(age<=0)return restAngle;
 if(age<.16)return restAngle-.37*sin(age*PI/.32);
 const t=age-.16;
 return -.13-.095*cos(19*t)*Math.exp(-6*t);
}
// Keep misses in world coordinates until the whole sprite clears the viewport.
function leave(s,kind,x,y,vx,vy,msg,spin=0){
 s.exit={kind,x,y,vx,vy,msg,spin,r:kind==='actor'?45:21};
 s.msg='';
}
function advanceExit(s){
 const e=s.exit;
 e.vy+=G*dt*(e.kind==='actor'?1.3**2:1);
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=e.vx*dt/21;
 if(e.y-e.r>(s.floorY??560)||e.x+e.r<(s.leftEdge??0)||e.x-e.r>(s.rightEdge??360))
  finish(s,false,e.msg);
}
// The first 35 stages retain their original timing and impulse curve.
function beamAngle(s,age){
 if(!s.l.polish)return tilt(age);
 if(s.contact===undefined)return restAngle+.025*cos(13*s.time)*Math.exp(-3*s.time);
 // Ramp the angular speed to its peak over the landing animation.
 const duration=.1,peak=s.peak,stop=s.atImpact-peak*duration*.5;
 if(age<duration){
  const u=age/duration;
  return s.atImpact-peak*duration*(u*.5-sin(PI*u)/(2*PI));
 }
 // Match velocity at release, then damp around the loaded equilibrium.
 const t=age-duration,rest=-.095-.00055*s.arm,d=stop-rest;
 return rest+Math.exp(-10*t)*(d*cos(20*t)+(10*d-peak)/20*sin(20*t));
}
function launchSweet(s){
 [s.x,s.y]=onBeam(s,106,27,s.a);
 const power=s.l.polish?s.peak*106/520:clamp((s.arm/94)**.53*s.vy/847,.54,1.32);
 s.vx=-(s.pads.length?108:164)*power;
 if(s.l.polish){
  s.vx+=s.drift;
  s.spin=s.a;s.spinRate=-s.vx/27;
 }
 s.vy=-520*power;s.phase='free';
 s.msg=s.pads.length?'발판을 타고 한 번 더!':'사탕을 받아먹을 수 있을까?';
}
function floatActor(s){
 const [lo,hi,dir]=s.l.wind;
 const speed=s.y<lo&&s.y>hi?dir*92:0;
 s.vx+=(speed-s.vx)*.08;
 s.x=clamp(s.x+s.vx*dt,39,321);s.y-=94*dt;
 if(s.y<38){s.y=38;popActor(s)}
}
function popActor(s){
 s.phase='drop';s.release=s.time;s.vx*=.10;s.vy=15;
 burst(s,s.x,s.y,'#bfffff');cue(s,'pop');s.msg='이제 시소로!';
}
function stepDrop(s){
 if(s.exit)return advanceExit(s);
 const age=s.time-(s.contact??s.time);
 s.a=beamAngle(s,age);
 if(s.phase==='float')return floatActor(s);
 if(s.l.slide&&s.contact===undefined)s.pivotX=180-s.l.slide*sin(s.time*2.15);
 if(s.phase==='rope'){
  if(s.pins.length===1){
   const pin=s.pins[0];
   swing(s,pin.u,pin.v,pin.length,0);
  }
  return;
 }
 if(s.phase==='drop'){
  s.vy+=G*1.3**2*dt;
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.bubble&&hypot(s.x-s.bubble[0],s.y-s.bubble[1])<=33){
   s.floatStart=s.time;s.bubble=null;s.phase='float';s.vx=0;s.vy=0;s.angle=0;
   cue(s,'click');burst(s,s.x,s.y,'#e5fbff');s.msg='시소 위에서 물방울을 톡!';
   return;
  }
  if(s.bubble&&s.y>s.bubble[1]+45){
   return leave(s,'actor',s.x,s.y,s.vx,s.vy,'물방울을 놓쳤어! 그 안에 떨어져 봐');
  }
  const arm=((s.pivotX??180)-s.x+7*sin(s.a))/cos(s.a);
  if(s.y+56*dropScale<onBeam(s,-arm,7,s.a)[1])return;
  if(arm<29||arm>150)return leave(s,'actor',s.x,s.y,s.vx,s.vy,'시소 왼쪽의 민트색 부분을 노려 봐');
  if(s.l.polish){
   const track=s.l.slide?-2.15*s.l.slide*cos(2.15*s.time):0;
   const lateral=s.vx-track;
   const normal=s.vy*cos(s.a)-lateral*sin(s.a)*.45;
   s.peak=clamp((arm/94)**.59*normal/847,.4,1.28)*520/106;
   s.atImpact=s.a;s.drift=clamp(lateral*.055,-10,10);
  }
  s.arm=arm;s.contact=s.time;s.phase='press';
  cue(s,'bounce');burst(s,s.x,s.y+56*dropScale,'#befdf4');
  return;
 }
 if(s.phase==='press'){
  if(age<(s.l.polish ? .10-1e-9 : .10))return;
  launchSweet(s);
 }
 if(s.l.polish)s.spin+=s.spinRate*dt;
 const oldX=s.x,oldY=s.y;
 s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
 for(const pad of s.pads){
  reflect(s,pad,oldX,oldY);
  if(s.l.polish&&pad.hit===s.time)s.spinRate*=-.72;
 }
 for(const p of s.stars)if(!p.got&&hypot(p.x-s.x,p.y-s.y)<29){
  p.got=true;s.score++;cue(s,'star');burst(s,p.x,p.y,'#ffe45a');
 }
 const [x,y]=onBeam(s,-s.arm,49,s.a);
 if(s.vy>0&&hypot(s.x-x,s.y-y)<29&&s.pads.every(p=>p.hit)){
  s.l.goal=[x,y];finish(s,true,(s.score===3?'완벽해!':'성공!')+'  ★ '+s.score+' / 3');
 }else if((s.y>525&&s.vy>0)||(s.x<25&&s.vx<0)||(s.x>335&&s.vx>0)){
  leave(s,'candy',s.x,s.y,s.vx,s.vy,s.pads.length&&!s.pads[0].hit?'발판 위로 떨어지게 각도를 맞춰 봐':s.x<x?'멀리 갔어! 조금 더 중심 쪽으로':'짧았어! 조금 더 왼쪽 끝으로',-s.x/29);
 }
}
// Eye centres in the original idle frames and the four open-eyed recovery cells.
const eyes=[[61,73,141,71],[61,72,141,70],[61,71,141,69]];
const recoveryEyes=[[57,56,142,54],[69,48,130,48],[47,65,152,65],[48,62,152,62]];
function lookAtCandy(pair,unit,left,top,x,y,rot){
 const target=s.exit??s,dx=target.x-x,dy=target.y-y;
 const tx=dx*cos(rot)+dy*sin(rot),ty=dy*cos(rot)-dx*sin(rot);
 for(let j=0;j<4;j+=2){
  const ex=left+pair[j]*unit,ey=top+pair[j+1]*unit;
  const dir=Math.atan2(ty-ey,tx-ex);
  // Paint only inside the sclera. Preserve the hand-drawn rims.
  dot(ex,ey,unit*12,'#fff');
  dot(ex+cos(dir)*unit*7,ey+sin(dir)*unit*7,unit*3.7,'#151119');
 }
}
function landingPose(age,force){
 const keys=[[0,8,109],[.045,9,89],[.10,10,69-17*force],[.145,10,66-17*force],
  [.205,11,78],[.265,12,101],[.33,13,109+12*force],[.39,13,111],
  [.45,12,101],[.54,14,96-11*force],[.63,15,104],[.75,0,102]];
 const i=keys.findLastIndex(k=>k[0]<=age),p=keys[i],n=keys[i+1];
 const u=n?clamp((age-p[0])/(n[0]-p[0]),0,1):0;
 return [p[1],n?p[2]+(n[2]-p[2])*u*u*(3-2*u):p[2]];
}
let dropSheet;
function drawDrop(){
 const age=s.time-(s.contact??s.time),a=s.l.polish?s.a:tilt(age),end=s.time-(s.ended??s.time);
 if(s.l.slide){
  line(151,536,209,536,10,ink);line(151,536,209,536,5,'#5ae8de');
  line(s.pivotX,517,s.pivotX,536,7,ink);dot(s.pivotX,536,6,yellow);
 }
 c.save();c.translate(s.pivotX??180,pivotY);
 c.beginPath();c.moveTo(-28,49);c.lineTo(0,-6);c.lineTo(28,49);c.closePath();fill('#ffaf3c');stroke(ink,3);
 box(-34,44,68,10,5,'#198c9b');
 c.rotate(a);box(-150,-8,300,16,8,'#ffac35');
 line(-141,-4,141,-4,3,'#fff0ab');
 line(s.l.mark?-92:s.l.pads?-96:-111,-5,s.l.mark?-72:s.l.pads?-79:-77,-5,6,'#43e7bf');
 for(let i=0;i<5;i++)line(82+i*11,3,86+i*11,-3,3,'#d66027');
 dot(0,0,12,ink);dot(0,0,9,'#1b95a1');dot(0,0,5,ink);dot(-2,-3,1.7,'white');c.restore();
 const airborne=s.contact===undefined,won=s.phase==='win';
 let frame=0,h=102,rot=-s.angle*.45,x=s.x,y=s.y+bodyHeight/2;
 if(s.phase==='drop'){
  const q=clamp((s.time-s.release)/.57,0,1);
  frame=Math.min(7,Math.floor(8*q));h=[102,100,92,90,97,105,118,112][frame];
  rot*=1-q;y=s.y+h*dropScale/2;
  if(s.l.polish){
   const gap=pivotY+(s.x-(s.pivotX??180))*Math.tan(a)-7/cos(a)-s.y-56*dropScale;
   if(gap<s.vy*.055){frame=8;h=109;y=s.y+56*dropScale;rot=a*clamp(1-gap/45,0,1)}
  }
 }else if(!airborne){
  [x,y]=onBeam(s,-s.arm,6,a);rot=a;
  if(s.l.polish){
   const force=clamp((s.peak-2)/4.25,0,1);
   [frame,h]=landingPose(age,force);
   const u=clamp((age-.26)/.28,0,1),lift=4*u*(1-u);
   const hop=lift*(5+14*force);
   y-=hop;rot=a*(1-lift)+.09*force*lift*sin(2*PI*u);
   // Counter-lean into the rebound. Feet stay on the beam after settling.
   rot+=.12*force*Math.exp(-5*age)*sin(22*age);
  }else{
  const hop=Math.max(0,(age-.30)*(.54-age)*1080);
  y-=hop;rot*=1-hop/16;
  const beats=[[0,8,112],[.04,9,85],[.1,10,56],[.15,10,53],[.2,11,75],[.26,12,100],[.32,13,119],[.39,13,111],[.44,12,101],[.56,14,86],[.60,14,82],[.68,15,103],[.77,0,102]];
  let i=beats.findLastIndex(b=>age>=b[0]),p=beats[i],n=beats[i+1];
  frame=p[1];h=n?p[2]+(n[2]-p[2])*(age-p[0])/(n[0]-p[0]):102;
  }
 }
 h*=dropScale;
 c.save();c.translate(x,y);c.rotate(rot);
 const near=s.phase==='free'&&s.vy>0&&hypot(s.x-x,s.y-y+43)<120&&(!s.l.polish||!s.exit&&s.pads.every(p=>p.hit));
 if(s.exit?.kind==='actor'){ /* drawn over the HUD */ }
 else if(s.phase==='lose')sprite(sad[Math.floor(s.time*5)%3],0,-41,actorSize);
 else if(won||near){
  const k=won?Math.min(4,2+Math.floor(end*8)):s.y<y-100?0:1;
  if(eat[k].naturalWidth)c.drawImage(eat[k],0,0,200,178,-actorSize/2,-96,actorSize,actorSize*.89);
 }else if(frame===0||!dropSheet?.naturalWidth){
  const idx=Math.floor(s.time*5)%3;
  sprite(idle[idx],0,-41,actorSize);
  if(s.l.polish&&!airborne&&idle[idx].naturalWidth)
   lookAtCandy(eyes[idx],actorSize/200,-actorSize/2,-41-actorSize/2,x,y,rot);
 }else{
  const ratio=[.74,.75,.85,1.085,1.15,.98,.714,.744,.75,1.293,2.28,1.39,.81,.515,.855,.79][frame];
  const w=h*ratio,side=s.l.polish&&frame>=8?[91,105,119,111,96,110,89,87][frame-8]:Math.max(w,h)*1.025;
  if(s.l.polish&&frame>=8){
   // Crop padding varies by cel. Scale relative to the painted feet, not the square atlas.
   const painted=[183,142,80,133,182,182,181,181][frame-8];
   const height=h*192/painted, width=frame===10?106+(69-h)*.75:side;
   const top=-height*(.5+painted/384);
   c.drawImage(dropSheet,frame%4*200+4,Math.floor(frame/4)*200+4,192,192,-width/2,top,width,height);
   if(frame>=12){
    c.save();c.scale(width/192,height/192);
    const pupils=[[66,46,133,45],[75,42,125,42],[55,54,143,54],[54,55,145,55]][frame-12];
    for(let j=0;j<4;j+=2)dot(pupils[j]-100,top*192/height+pupils[j+1]-4,5.6,'#fff');
    lookAtCandy(recoveryEyes[frame-12],1,-100,top*192/height-4,x,y,rot);c.restore();
   }
  }else
  c.drawImage(dropSheet,frame%4*200+4,Math.floor(frame/4)*200+4,192,192,-side/2,-(side+h)/2,side,side);
 }
 c.restore();
 if(s.exit?.kind!=='candy'&&(!s.done||won&&end<.12)){
  const [cx,cy]=s.phase==='free'||won?[s.x,s.y]:onBeam(s,106,27,a);
  const f=won?end/.12:0;
  c.save();c.translate(cx+(x-cx)*f,cy+(y-43-cy)*f);
  const agePad=s.time-(s.pads[0]?.hit??-1);
  if(agePad<.14){
   const scale=1+.24*cos(agePad*32)*(1-agePad/.14);
   c.scale(scale,1/scale);
  }
  c.rotate(s.l.polish?(s.spin??a):-cx/29);
  sprite(candy,0,0,42*(1-f));c.restore();
 }
}
function step(s){
 s.time+=dt;
 if(s.done)return;
 if(s.l.drop)return stepDrop(s);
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
   // Keep later timing windows available while the player studies the devices.
   swing(s,u,v,length,s.i>=20&&s.time>3?0:.37);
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
   if(l.net||l.rail||l.sling||l.jet||l.bumps)devices(s,oldX,oldY);
   if(s.bubble&&hypot(s.x-s.bubble[0],s.y-s.bubble[1])<=31){
    [s.x,s.y]=s.bubble;s.bubble=s.second;s.second=null;s.phase='lift';s.vy=-84*(l.liftRate||1);s.vx=0;s.trail=[];
    s.msg=s.bubble?'두 번째 물방울 위에서 톡 눌러 봐':'원하는 위치에서 물방울을 톡 눌러 봐';cue(s,'click');
   }
  }
 }else if(s.phase==='stretch'){
  const [x,y,d]=l.net,u=(s.time-s.landed)/.22;
  s.y=s.touchY+s.depth*sin(PI*Math.min(1,u));
  if(u>=1){
   s.phase='free';s.vx=d*(.32*s.vy+.93*d*(s.x-x))+.56*s.vx;
   s.vy*=-.65;burst(s,s.x,s.y+18,'#ffd895');cue(s,'bounce');s.msg='그물에서 튕겨 나왔어!';
  }
 }else if(s.phase==='roll'){
  const r=l.rail,[a,b]=r,d=Math.sign(b-a),m=slope(r,(s.x-a)/(b-a));
  s.speed+=G*m/hypot(1,m)*dt;
  s.vx=d*s.speed/hypot(1,m);s.vy=d*s.vx*m;
  s.x+=s.vx*dt;s.y=railY(r,(s.x-a)/(b-a));
  if((s.x-b)*d>=0||(s.x-a)*d<0){s.phase='free';s.msg='레일 끝에서 출발!'}
 }else if(s.phase==='aim'){
  const [x,y,degrees]=l.sling,a=degrees*PI/180;
  s.pull=.5-.5*cos((s.time-s.grab)*PI/.85);
  s.x=x-54*s.pull*cos(a);s.y=y-54*s.pull*sin(a);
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
 if(s.y>(s.floorY??560)+candySize/2+6){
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
<div class="chapter"><b></b><span></span><button id="test31" type="button">31–40</button><button id="pick" type="button" aria-pressed="false">♡ 후보</button></div>
<canvas width="900" height="1400" aria-label="줄을 그어 자르고 물방울을 눌러 터뜨리세요"></canvas>
<footer><button id="stages" aria-expanded="false" aria-controls="stageGrid">단계 선택</button><output aria-live="polite"></output><button class="action" hidden></button></footer>
<nav id="stageGrid" aria-label="스테이지 선택">${levels.map((l,i)=>'<button class="lvl-cell" title="'+l.name+'">'+(i+1)+'</button>').join('')}
${['1–10','11–20','21–30'].map(n=>'<button class="group">'+n+'</button>').join('')}<button type="button" id="filter"  aria-pressed="false" aria-label="후보만 보기">♥ 0</button></nav>`;
document.body.append(lab);
const find=q=>lab.querySelector(q),canvas=find('canvas'),c=canvas.getContext('2d'),next=find('.action'),info=find('output'),buttons=[...lab.querySelectorAll('nav .lvl-cell')];
let s,frame,last,acc,pointer,path,audio,muted=false;

// Import only unchanged scores and favorites. Previous experiments remain archived.
const key='bitda.beam.v1',records=Array(levels.length).fill(-1);
try{
 const scores=JSON.parse(localStorage.getItem(key))??JSON.parse(localStorage.getItem('bitda.arc.v1'))?.slice(0,35);
 records.forEach((_,i)=>{if(Number.isInteger(scores?.[i]))records[i]=clamp(scores[i],-1,3)});
}catch{}
const pick=find('#pick'),filter=find('#filter'),pickKey='bitda.beam.picks';
const picks=new Set();
let onlyPicks=false;
try{
 for(const i of JSON.parse(localStorage.getItem(pickKey))??JSON.parse(localStorage.getItem('bitda.arc.picks')||'[]').filter(i=>i<35))
  if(Number.isInteger(i)&&levels[i])picks.add(i);
}catch{}
find('#test31').onclick=()=>{
 const first=buttons.findIndex((_,n)=>n>=30&&picks.has(n));
 if(onlyPicks&&picks.size>10&&first>=0)reset(first);
 else{onlyPicks=false;reset(30)}
};
const groups=[...lab.querySelectorAll('.group')];
groups.forEach((b,i)=>b.onclick=()=>{
 const first=buttons.findIndex((_,n)=>Math.floor(n/10)===i&&picks.has(n));
 if(onlyPicks&&picks.size>10&&first>=0)reset(first);
 else{onlyPicks=false;reset(i*10)}
});
function showPicks(){
 const group=Math.floor(s.i/10);
 find('#test31').hidden=s.i>=30;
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
 find('.level-badge').textContent='VIII · '+(s.i+1);
 slots.forEach((el,j)=>el.src=(j<s.score?star:empty).src);
}
const lastStrike=[];
const stageToggle=find('#stages');
function menu(open){
 lab.classList.toggle('choosing',open);
 stageToggle.setAttribute('aria-expanded',String(open));
 stageToggle.textContent=open?'닫기':'단계 선택';
 pointer=null;path=[];
}
stageToggle.onclick=()=>menu(!lab.classList.contains('choosing'));
function reset(i){
 menu(false);
 if(s?.spent)lastStrike[s.i]=s.weight.arm;
 if(levels[i].drop)dropSheet??=image('characters/character02/drop31.webp');
 falling.style.display='none';escaping.hidden=true;s=create(i);hud();path=[];pointer=null;last=performance.now();acc=0;next.hidden=true;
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
// In a landscape phone viewport counter-rotate the portrait play surface.
let turn=0;
function orientLab(){
 const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
 const angle=window.orientation??screen.orientation?.angle??90;
 const nextTurn=mobile&&innerWidth>innerHeight?(angle===-90||angle===270?1:-1):0;
 if(turn!==nextTurn){pointer=null;path=[]}
 turn=nextTurn;
 lab.dataset.turn=String(turn);
 if(s&&lab.open)layoutField();
}
window.addEventListener('resize',orientLab);
window.addEventListener('orientationchange',orientLab);
screen.orientation?.addEventListener?.('change',orientLab);
function openLab(){if(lab.open)return;onlyPicks=false;const n=Number(new URLSearchParams(location.search).get('stage'));
 reset(Number.isInteger(n)&&n>=1&&n<=levels.length?n-1:0);lab.showModal();orientLab();
 if(navigator.maxTouchPoints)screen.orientation?.lock?.('portrait')?.catch(()=>{});
 frame=requestAnimationFrame(loop)}
lab.onclose=()=>cancelAnimationFrame(frame);
lab.oncancel=e=>{if(!entry)e.preventDefault()};
if(entry)entry.onclick=openLab;
if(!entry||['relay10','slope10','pendulum10','arc10','arc15','arc20','lab30','arc31','drop31','drop35','mix40','roll40','beam40','feel40'].includes(new URLSearchParams(location.search).get('v')))queueMicrotask(openLab);
function point(e){
 if(!s.field)layoutField();
 const {left,top,k}=s.field;
 const b=lab.getBoundingClientRect();
 const px=turn===1?e.clientY-b.top:turn===-1?b.bottom-e.clientY:e.clientX-b.left;
 const py=turn===1?b.right-e.clientX:turn===-1?e.clientX-b.left:e.clientY-b.top;
 return [(px-left)/k,(py-top)/k];
}

canvas.onpointerdown=e=>{
 if(lab.classList.contains("choosing"))return menu(false);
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
// The canvas is letterboxed. Continue an escaping candy over the HUD to the viewport edge.
const escapeLayer=document.createElement('div'),escaping=document.createElement('img');
escapeLayer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9999';
escaping.style.cssText='position:absolute;left:0;top:0;pointer-events:none';
escaping.alt='';escaping.src='img/ui/common/loading_low_candy01.webp';
escapeLayer.append(escaping);lab.append(escapeLayer);escaping.hidden=true;
const falling=document.createElement('canvas');
falling.width=falling.height=192;falling.style.cssText=escaping.style.cssText;
escapeLayer.append(falling);falling.style.display='none';
function drawExit(){
 const e=s.exit;
 if(!e)return;
 const actor=e.kind==='actor',el=actor?falling:escaping;
 if(actor)falling.style.display=s.done?'none':'block';else escaping.hidden=s.done;
 if(s.done)return;
 const {left,top,k}=s.field;
 if(actor){
  const ctx=falling.getContext('2d');
  ctx.clearRect(0,0,192,192);
  if(dropSheet?.naturalWidth)ctx.drawImage(dropSheet,604,204,192,192,0,0,192,192);
  else if(idle[0].naturalWidth)ctx.drawImage(idle[0],0,0,192,192);
 }else escaping.width=escaping.height=Math.round(42*k);
 el.style.width=el.style.height=(2*e.r*k)+'px';
 el.style.transform='translate('+(left+e.x*k)+'px,'+(top+e.y*k)+'px) translate(-50%,-50%) rotate('+(actor?0:e.spin)+'rad)';
}
function layoutField(){
 const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(w/360,h/560);
 if(!k)return;
 const bottom=getComputedStyle(canvas).objectPosition.endsWith('100%');
 const top=canvas.offsetTop+(h-560*k)*(bottom?1:.5);
 s.field={left:canvas.offsetLeft+w/2-180*k,top,k};
 s.floorY=(lab.clientHeight-top)/k;
 s.leftEdge=-s.field.left/k;s.rightEdge=(lab.clientWidth-s.field.left)/k;
 escaping.style.width=escaping.style.height='';
 escaping.width=escaping.height=Math.round(candySize*k);
}
new ResizeObserver(()=>{if(lab.open&&s)layoutField()}).observe(canvas);
function loop(now){
 if(!lab.open)return;
 if(!s.field)layoutField();
 if(lab.classList.contains('choosing')){
  if(stageToggle.offsetWidth){last=now;draw();frame=requestAnimationFrame(loop);return}
  menu(false);
 }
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
 const t=s.time-(p.hit??-1),press=s.l.drop?
  (t<.28?11*sin(t*PI/.14)*Math.exp(-6*t):0):(t<.22?7*sin(t*PI/.22):0);
 if(s.l.drop&&t<.25){
  c.save();c.globalAlpha=1-t/.25;
  for(let j=0;j<5;j++){
   const a=PI*(.16+j*.17),r=22+130*t;
   line(p.x+r*cos(a),p.y+16-r*sin(a),p.x+(r+9)*cos(a),p.y+16-(r+9)*sin(a),3,cream);
  }
  c.restore();
 }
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
  c.beginPath();c.arc(x,y,r,-1.63,-1.17);stroke(yellow,6);
  for(let i=0;i<8;i++)dot(x+26*cos(i*PI/4),y+26*sin(i*PI/4),2.5,cream);
 }
 if(l.net){
  const [x,y,d]=l.net,u=s.phase==='stretch'?s.x:x;
  const ax=x-68,bx=x+68,ay=y+18-14*d,by=y+18+14*d;
  const v=s.phase==='stretch'?s.y+18:y+18;
  for(const [a,b] of [[ax,ay],[bx,by]]){
   for(const h of [0,14]){
    line(a,b+h,u,v+h,7,ink);line(a,b+h,u,v+h,3,h?'#1fa69d':'#afffe5');
   }
   for(let i=0;i<6;i++){
    const f=i/6,g=(i+1)/6;
    line(a+(u-a)*f,b+(v-b)*f+(i%2)*14,a+(u-a)*g,b+(v-b)*g+(1-i%2)*14,2,ink);
   }
   box(a-7,b-5,14,32,6,'#ffb348');dot(a,b+4,3,cream);
  }
  arrow(x,v+28,d,-.55,ink);
 }
 if(l.rail){
  const r=l.rail,[a,b]=r;
  for(const [dy,w,col] of [[23,20,ink],[23,14,'#a65420'],[19,6,'#ffdc6c']]){
   c.beginPath();
   for(let n=0;n<=40;n++)c.lineTo(a+(b-a)*n/40,railY(r,n/40)+dy);
   stroke(col,w);
  }
  for(const u of [.1,.35,.6,.85]){
   dot(a+(b-a)*u,railY(r,u)+26,3,ink);
  }
  arrow(b,railY(r,1)+45,Math.sign(b-a),Math.atan(slope(r,1)),ink);
 }
 if(l.sling){
  const [x,y,deg]=l.sling,a=deg*PI/180,p=s.phase==='aim'?s.pull:0;
  c.save();c.translate(x,y);c.rotate(a);
  const h=-54*p;
  for(const d of [-1,1]){
   line(-27,d*29,0,d*43,16,ink);line(-27,d*29,0,d*43,10,'#dd8454');
   line(0,d*43,h,0,9,ink);line(0,d*43,h,0,4,p>.77?'#ffcf43':'#ed75ba');
   dot(0,d*43,10,ink);dot(0,d*43,7,'#ffc94c');dot(0,d*43,3,cream);
  }
  dot(h,0,19,ink);dot(h,0,16,'#a057a9');
  for(let i=0;i<3;i++)arrow(28+i*15,0,1,0,p>(i+1)*.25?yellow:ink);
  c.restore();
 }
 if(l.jet){
  const j=l.jet,[x,y]=j;
  c.save();c.translate(x,y);c.rotate(jetAngle(j,s.fired||t));
  dot(0,0,31,ink);dot(0,0,28,'#5aebec');dot(0,0,21,'#194868');
  c.translate(-Math.max(0,1-(t-(s.fired??-1))/.15)*7,0);
  c.beginPath();c.moveTo(12,-21);c.lineTo(48,-12);c.lineTo(48,12);c.lineTo(12,21);c.closePath();
  fill('#1da6ce');stroke(ink,3);line(19,-12,39,-8,4,'#9ff6ff');
  box(40,-17,10,34,4,'#ffc739');
  if(!s.fired){
   for(let k=-1;k<=1;k++){
    const start=54+(t*48+12*abs(k))%15;
    line(start,k*7,start+10,k*8,2.5,'#fffefa');
   }
  }
  c.restore();
 }

}
function draw(){
 const {l,time:t}=s,[gx,gy]=l.goal,age=t-(s.ended??t);
 c.save();c.setTransform(2.5,0,0,2.5,0,0);c.clearRect(0,0,360,560);
 c.lineJoin=c.lineCap='round';
 if(l.wind&&(s.bubble||s.phase==='lift'||s.phase==='float'))wind();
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
  c.shadowColor='#fff6ac';c.shadowBlur=9;
  sprite(star,p.x,p.y,36+wave*2);c.shadowBlur=0;
 }
 if(s.second)sprite(bubble,...s.second,70+2*sin(t*3));
 if(s.bubble)sprite(bubble,...s.bubble,(l.drop?92:70)+2*sin(t*3));
 if(l.drop){
  for(const [x,y,when] of s.trail){
   const f=1-(t-when)/.29;if(f>0)dot(x,y,4*f,'#fffbe5bf');
  }
  drawDrop();drawExit();
  if(s.phase==='float'){c.save();c.globalAlpha=.76;sprite(bubble,s.x,s.y,113+2*sin(t*5)+10*Math.exp(-10*(t-s.floatStart))*sin(26*(t-s.floatStart)));c.restore()}
 }else{
 dot(gx,gy+41,37,'#27234645',6);
 const won=s.phase==='win',framesNow=s.phase==='lose'?sad:idle;
 const pic=won?eat[Math.min(4,Math.floor(age*14))]:framesNow[Math.floor(t*5)%framesNow.length];
 sprite(pic,gx,gy,111);
 for(const [x,y,when] of s.trail){
  const f=1-(t-when)/.31;if(f>0)dot(x,y,4*f,'#fffbeaaf');
 }
 const outside=s.field&&(s.phase==='free'||s.phase==='fall')&&(s.y>526||s.x<32||s.x>328);
 escaping.hidden=!outside;
 if(outside){
  const {left,top,k}=s.field;
  escaping.style.transform='translate('+(left+s.x*k)+'px,'+(top+s.y*k)+'px) translate(-50%,-50%) rotate('+(-s.x/30)+'rad)';
 }else if(!s.done||won&&age<.13){
  const f=won?age/.13:0;
  c.save();c.translate(s.x+(gx-s.x)*f,s.y+(gy+7-s.y)*f);c.rotate(-s.x/30);
  sprite(candy,0,0,candySize*(1-f));c.restore();
 }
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
