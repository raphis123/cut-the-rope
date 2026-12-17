// Standalone tuning playground. No campaign state or persistent scores.
(() => {
  const lab = document.createElement('dialog');
  lab.id = 'playlab';
  lab.setAttribute('aria-label','PLAY LAB 03 시소 발사');
  lab.innerHTML = `
    <header><button id="lab-close">메뉴</button>
      <div><strong>PLAY LAB</strong><small>03 · 시소 발사</small></div>
      <button id="lab-reset">다시</button></header>
    <canvas width="720" height="1120" aria-label="왼쪽 추의 줄을 가로질러 잘라 별 맞히기"></canvas>
    <footer><output></output><nav aria-label="발사 각도">
      <button>가까이</button><button>중간</button><button>멀리</button>
    </nav><button class="action" hidden></button></footer>`;
  document.body.append(lab);
  const find = q => lab.querySelector(q);
  const canvas = find('canvas'), ctx = canvas.getContext('2d');
  const action = find('.action'), info = find('output'), nav = find('nav');
  const angles = [.12,.205,.30];
  const sound = name => window.GameSettings?.play(name);
  const img = path => { const i = new Image(); i.src = 'img/'+path; return i; };
  const candy = img('ui/common/loading_low_candy01.webp'), star = img('props/star.png');
  const {sin,cos,sqrt,PI} = Math;
  const gravity = 820, weightStart = 218, startAngle = .19;
  const hitY = a => 454 - 112*Math.tan(a) - 30;
  const fall = sqrt(2*(hitY(startAngle)-weightStart)/gravity);
  // Fixed lever arm and mass ratio. Stop angle directs the tangential release.
  const speed = gravity*fall*1.25;
  const arm = a => [180+114*cos(a)+24*sin(a),454+114*sin(a)-24*cos(a)];
  function flight(a,t) {
    const [x,y] = arm(-a);
    return [x-speed*sin(a)*t,y-speed*cos(a)*t+gravity*t*t/2];
  }
  let stage, choice, time, cut, outcome, frame, last, pointer, trail, impact, released;
  function target() {
    return [stage===0 ? 223 : stage===1 ? 115 : 172+62*sin(time*1.85),130];
  }
  function select(i) {
    choice=i;
    [...nav.children].forEach((button,k)=>button.setAttribute('aria-pressed',String(i===k)));
  }
  function reset(next=stage,angle=choice) {
    stage=next; time=0; cut=null; outcome=null; pointer=null; trail=[];
    impact=false; released=false;
    select(angle);
    action.hidden=true;
    nav.hidden=false;
    nav.style.visibility=stage===0?"hidden":"visible";
    info.textContent=['왼쪽 줄을 그어 사탕으로 별을 맞혀 봐','발사 거리를 고르고 줄을 그어 봐','움직이는 별을 보고 줄을 끊을 때를 골라 봐'][stage];
  }
  function finish(win) {
    outcome={win,at:time};
    sound(win?'win':'lose');
    info.textContent=win?['첫 발사 성공!','거리 조절 성공!','시소 미션 3개 완료!'][stage]:
      stage===2?'별이 어디로 갈지 미리 생각해 봐':'조금 더 멀리 날려 봐';
    nav.hidden=true;
    action.textContent=win?(stage===2?'처음부터 다시':'다음 미션'):'다시 도전';
    action.hidden=false;
  }
  nav.onclick=e=>{
    const i=[...nav.children].indexOf(e.target);
    if(i>=0 && cut===null) select(i);
  };
  action.onclick=()=>outcome.win?reset((stage+1)%3,stage===1?1:0):reset();
  find('#lab-reset').onclick=()=>reset();
  find('#lab-close').onclick=()=>lab.close();
  document.getElementById('btn-lab').onclick=()=>{
    reset(0,0);
    lab.showModal();
    last=performance.now();
    frame=requestAnimationFrame(draw);
  };
  lab.onclose=()=>cancelAnimationFrame(frame);
  function point(e) {
    const b=canvas.getBoundingClientRect(), s=Math.min(b.width/360,b.height/560);
    return [(e.clientX-b.left-b.width/2)/s+180,(e.clientY-b.top-b.height/2)/s+280];
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || cut!==null) return;
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    trail=[point(e)];
  };
  function swipe(e) {
    if(pointer!==e.pointerId || cut!==null) return;
    const [x,y]=point(e), [u,v]=trail[0];
    trail.push([x,y]);
    if(Math.abs(x-u)<12) return;
    const h=v+(y-v)*Math.max(0,Math.min(1,(68-u)/(x-u)));
    if(Math.min(x,u)<=74 && Math.max(x,u)>=62 && h>42 && h<201) {
      cut=time; sound('cut'); pointer=null;
      // Preserve the canvas size while a shot is in flight.
      nav.style.visibility="hidden";
      info.textContent='발사 준비!';
    }
  }
  canvas.onpointermove=swipe;
  canvas.onpointerup=e=>{ swipe(e); if(pointer===e.pointerId) pointer=null; };
  canvas.onpointercancel=e=>{if(pointer===e.pointerId) pointer=null;};
  const gold='#ffce56', aqua='#69e4d2', dark='#09213a', white='#fff9e8';
  function circle(x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=color;ctx.fill();
  }
  function line(points,width,color) {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function label(str,x,y,size,color) {
    ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillText(str,x,y);
  }
  function sprite(i,x,y,r,color) {
    if(i.naturalWidth)ctx.drawImage(i,x-r,y-r,2*r,2*r);
    else circle(x,y,r,color);
  }
  function draw(now) {
    if(!lab.open) return;
    frame=requestAnimationFrame(draw);
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));
    last=now; time+=dt;
    const a=angles[choice], elapsed=cut===null?0:time-cut;
    const rotation=(a+startAngle)*114/speed;
    const t=elapsed-fall-rotation;
    const angle=startAngle-(startAngle+a)*Math.max(0,Math.min(1,(elapsed-fall)/rotation));
    const weightY=elapsed<fall?weightStart+gravity*elapsed*elapsed/2:hitY(angle);
    if(elapsed>=fall && !impact){impact=true;sound('bounce');}
    if(t>=0 && !released){released=true;info.textContent='발사!';}


    const [tx,ty]=outcome?.pos || target();
    const [bx,by]=t<0?arm(angle):flight(a,t);
    if(!outcome && t>0 && (Math.hypot(bx-tx,by-ty)<29 || (t>0.8 && by>340) || bx<0)) {
      finish(Math.hypot(bx-tx,by-ty)<29);
      outcome.pos=[tx,ty];
    }
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,360,560);
    ctx.lineCap='round';
    for(let i=12;i<360;i+=24)for(let j=48;j<545;j+=24)circle(i,j,1,'#ffffff17');
    label(['01    첫 발사','02    거리 조절','03    타이밍'][stage],180,25,16,white);
    for(let j=0;j<3;j++)line([[156+j*19,38],[166+j*19,38]],4,j<=stage?aqua:'#37556d');
    if(stage===2)line([[110,130],[234,130]],2,'#ffcf5555');
    const age=outcome?time-outcome.at:0;
    circle(tx,ty,29+2*sin(time*4),'#ffce5622');
    sprite(star,tx,ty,20,gold);
    if(outcome?.win)for(let i=0;i<14;i++){
      const d=25+Math.min(1,age*2)*47;
      circle(tx+cos(i*PI/7)*d,ty+sin(i*PI/7)*d,Math.max(0,4-age*4),i%2?aqua:gold);
    }
    if(cut===null){
      line([[68,58],[68,218]],6,'#a46d35');
      line([[68,58],[68,218]],3,'#ffdb8c');
      ctx.setLineDash([4,5]);line([[20,163],[116,163]],2,white);ctx.setLineDash([]);
      circle(68-44*cos(time*3),163,7,white);
      for(let i=1;i<=6;i++)circle(...flight(a,.05*i),2.5,aqua);
    }
    circle(68,58,8,'#698ba1');circle(68,58,4,dark);
    line([[68,weightY-2],[68,weightY+2]],46,'#a7c5d6');
    circle(68,weightY,17,'#365570');label('↓',68,weightY+6,20,white);
    line([[24,524],[336,524]],2,'#54788d');
    line([[68,515],[68,hitY(-a)+41]],16,'#50758b');
    line([[56,hitY(-a)+39],[80,hitY(-a)+39]],6,aqua);
    ctx.fillStyle='#508297';ctx.beginPath();ctx.moveTo(180,437);
    ctx.lineTo(140,523);ctx.lineTo(220,523);ctx.fill();
    ctx.save();ctx.translate(180,454);ctx.rotate(angle);
    line([[-140,0],[140,0]],15,aqua);
    line([[-138,-4],[138,-4]],3,'#c9fff1');
    ctx.restore();circle(180,454,14,dark);circle(180,454,7,gold);
    if(!outcome?.win){
      if(t>0)for(let i=1;i<=8 && t>.025*i;i++)circle(...flight(a,t-.025*i),5-i*.5,'#fff4d684');
      sprite(candy,bx,by,18,'#fa7954');
    }
    if(pointer!==null)line(trail,3,white);
  }
})();
