(() => {
const navy='#03182F',gold='#FFD056',mint='#65E1D9',ivory='#FFF3E4'
const star='M326 108 C331 93 351 93 356 108 C371 150 381 160 423 174 C439 179 439 201 423 206 C381 220 371 230 356 272 C351 287 331 287 326 272 C311 230 301 220 259 206 C243 201 243 179 259 174 C301 160 311 150 326 108Z'
const shine='M344 151 C341 141 354 138 357 147 Q362 160 376 166 C385 170 380 183 370 179 Q351 172 344 151Z'
const letters=[
'M134 386 Q131 366 151 363 C183 355 219 356 219 385 Q219 397 208 404 C235 408 241 454 190 462 C149 469 142 464 139 441Z M167 389 Q166 384 174 384 C190 382 191 399 173 400 Q168 401 168 396Z M171 424 Q170 418 182 418 C199 418 197 436 178 437 Q172 438 172 432Z',
'M232 385 C230 358 264 357 266 382 L271 437 C274 464 240 466 237 441Z',
'M289 360 Q315 358 343 360 C365 361 365 392 343 392 L332 392 L334 437 C335 464 298 464 299 437 L300 393 H289 C266 393 266 362 289 360Z',
'M369 384 Q371 361 394 362 C476 362 456 466 383 457 Q359 455 362 431Z M399 397 Q399 392 405 393 C430 396 420 430 398 429 Q394 429 395 424Z',
'M448 432 Q469 376 478 370 C489 359 506 361 515 377 Q532 409 542 435 C550 458 517 469 511 446 Q510 443 507 443 H482 Q479 443 478 447 C472 469 437 462 448 432Z M485 417 Q494 389 498 405 L503 417 Q504 420 500 420 H488 Q484 420 485 417Z']
const small='M224 479 C222 484 213 477 211 481 C210 484 226 482 226 493 C226 506 202 505 202 497 C202 490 214 498 216 494 C217 490 202 493 202 481 C202 468 228 470 224 479Z M254 481 H250 C244 481 244 472 250 472 H268 C274 472 274 481 268 481 H264 V498 C264 504 254 504 254 498Z M300 477 C300 470 310 470 310 477 V490 C310 496 318 496 318 490 V477 C318 470 328 470 328 477 V490 C328 508 300 508 300 490Z M358 478 Q358 472 364 472 H369 C390 472 390 502 369 502 H364 Q358 502 358 496Z M368 481 V493 C378 494 378 480 368 481Z M412 477 C412 470 422 470 422 477 V497 C422 504 412 504 412 497Z M450 487 A16 16 0 1 1 482 487 A16 16 0 1 1 450 487Z M460 487 A6 7 0 1 1 472 487 A6 7 0 1 1 460 487Z'
function art(type,mode,t=3){
const mono={black:'#000000',white:'#FFFFFF'}[mode]
const p=(d,c)=>'<path fill-rule="evenodd" fill="'+(mono||c)+'" d="'+d+'"/>'
const g=(s,tr,a=1)=>'<g opacity="'+a+'" transform="'+tr+'">'+s+'</g>'
const ramp=(start,len)=>Math.min(1,Math.max(0,(t-start)/len)),ease=x=>1-(1-x)**3
const spark=(x,y,size,angle,light=1)=>g(p(star+(mono?shine:''),gold)+(mono?'':g(p(shine,ivory),'translate(0 0)',light)),'translate('+x+' '+y+') rotate('+angle+') scale('+size+') translate(-341 -190)')
const smooth=(t,d)=>.5-.5*Math.cos(Math.PI*ramp(t,d)),fade=(s,a)=>g(s,'translate(0 0)',a), title=letters.map(d=>p(d,ivory)).join(''),sub=small.split(/ (?=M(?:254|300|358|412|450) )/).map((d,i)=>g(p(d,gold),"translate("+[177,207.5,239,273,299,328.5][i]+" 310) scale(.77) translate(-"+[214,259,314,371,417,466][i]+" -487)")).join("")
const pi=Math.PI,arc=x=>Math.sin(pi*x)
const u=smooth(0,1.055),a=(1-u)*1.33*pi,rad=1+.67*arc(u),dx=rad*(27.5*Math.cos(a)-16.75*Math.sin(a)),dy=rad*(-27.5*Math.sin(a)-16.75*Math.cos(a)),k=.61+.39*ease(u)
return fade(spark(210.5+dx,167.25+dy,.50*k,85*(1-u))+spark(210.5-dx,167.25-dy,.25*k,-8+85*(1-u)),smooth(0,.5))+g(title,"translate(258 211) scale(.771) translate(-339 -359)",smooth(.8,.37/.7))+g(sub,"translate(0 0)",smooth(.87,.36/.7))
}
const splash=document.getElementById('bitda-intro');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const start=performance.now();
function draw(now) {
  if(!splash.isConnected) return;
  const t=(now-start)/1000;
  if(t>=(reduced ? .75 : 2)) return splash.remove();
  splash.firstElementChild.innerHTML=art('main','color',reduced ? 2 : t);
  requestAnimationFrame(draw);
}
splash.addEventListener('click',()=>splash.remove(),{once:true});
requestAnimationFrame(draw);
const state=document.getElementById('bitda-state');
let timer;
function status(message,delay) {
  clearTimeout(timer);
  state.textContent=message;
  state.hidden=false;
  if(delay) timer=setTimeout(()=>state.remove(),delay);
}
if('serviceWorker' in navigator) {
  status('오프라인 플레이 준비 중…',20000);
  navigator.serviceWorker.register('./bitda-sw.js',{updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready)
    .then(()=>status('✓ 오프라인 플레이 준비 완료',5200))
    .catch(()=>status('온라인으로 실행 중 · 오프라인 저장 실패',6400));
} else status('온라인으로 실행 중',5000);
})();
