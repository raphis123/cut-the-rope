const prefix='bitda:'+self.registration.scope+':';
const version=prefix+'20270102.whale16b';
const assets=[
  './js/whale-event.js', './css/whale-event.css',
  './img/bay/menu.webp', './css/menu.css',
  './img/bay/results.webp', './css/results.css', './js/results.js',
  './css/bay.css', './js/bay.js',
  './img/bay/hud-star.svg',
  ...['sea','star','pin','empty','grid','reset'].map(name=>'./img/bay/'+name+'.webp'),
  './img/ui/common/guide-hand.webp',
  './img/props/cushion-pad.webp',
  './img/characters/character02/drop31.webp', './js/lab.js', './css/lab.css',
  './audio/cut-swipe-air.wav',
  './audio/cut-swipe-hit.wav',
  './bitda-180.png',
  './bitda-192.png',
  './bitda-512.png',
  './bitda.js',
  './js/portrait.js',
  './bitda.webmanifest',
  './css/background.css',
  './css/fonts.css',
  './css/game.css',
  './css/screens.css',
  './css/typography.css',
  './fonts/bay-cards.ttf',
  './fonts/fredoka-500.ttf',
  './fonts/fredoka-600.ttf',
  './fonts/fredoka-700.ttf',
  './fonts/luckiest-guy.ttf',
  './img/backgrounds/ingame_bg01.webp',
  './img/backgrounds/ingame_bg02.webp',
  './img/backgrounds/ingame_bg03.webp',
  './img/backgrounds/ingame_bg04.webp',
  './img/backgrounds/ingame_bg05.webp',
  './img/backgrounds/ingame_bg06.webp',
  './img/backgrounds/title_bg01.webp',
  './img/title/meadow-hd.webp',
  './img/title/logo-hd.webp',
  './img/title/start.webp',
  './img/title/candy.webp',
  './img/title/star.webp',
  './img/title/bubble.webp',
  './img/characters/character01/eat/eat01.png',
  './img/characters/character01/eat/eat02.png',
  './img/characters/character01/eat/eat03.png',
  './img/characters/character01/eat/eat04.png',
  './img/characters/character01/eat/eat05.png',
  './img/characters/character01/eat_no/eat_no01.png',
  './img/characters/character01/eat_no/eat_no02.png',
  './img/characters/character01/eat_no/eat_no03.png',
  './img/characters/character01/idle/idle01.png',
  './img/characters/character01/idle/idle02.png',
  './img/characters/character01/idle/idle03.png',
  './img/characters/character02/eat/eat01.png',
  './img/characters/character02/eat/eat02.png',
  './img/characters/character02/eat/eat03.png',
  './img/characters/character02/eat/eat04.png',
  './img/characters/character02/eat/eat05.png',
  './img/characters/character02/eat_no/eat_no01.png',
  './img/characters/character02/eat_no/eat_no02.png',
  './img/characters/character02/eat_no/eat_no03.png',
  './img/characters/character02/idle/idle01.png',
  './img/characters/character02/idle/idle02.png',
  './img/characters/character02/idle/idle03.png',
  './img/characters/character03/eat/eat01.png',
  './img/characters/character03/eat/eat02.png',
  './img/characters/character03/eat/eat03.png',
  './img/characters/character03/eat/eat04.png',
  './img/characters/character03/eat/eat05.png',
  './img/characters/character03/eat_no/eat_no01.png',
  './img/characters/character03/eat_no/eat_no02.png',
  './img/characters/character03/eat_no/eat_no03.png',
  './img/characters/character03/idle/idle01.png',
  './img/characters/character03/idle/idle02.png',
  './img/characters/character03/idle/idle03.png',
  './img/effects/star_fx_01.png',
  './img/effects/star_fx_02.png',
  './img/effects/star_fx_03.png',
  './img/effects/star_fx_04.png',
  './img/effects/star_fx_05.png',
  './img/effects/star_fx_06.png',
  './img/effects/star_fx_07.png',
  './img/effects/star_fx_08.png',
  './img/effects/star_fx_09.png',
  './img/effects/star_fx_10.png',
  './img/effects/star_fx_11.png',
  './img/effects/star_fx_12.png',
  './img/props/star.png',
  './img/ui/common/loading_low_bubble01.webp',
  './img/ui/common/loading_low_candy01.webp',
  './img/ui/common/loading_low_star01.webp',
  './img/ui/common/main_logo01.webp',
  './img/bay/retry.webp',
  './img/ui/menu/level_star.png',
  './img/ui/menu/level_star_back.png',
  './index.html',
  './portrait.html',
  './js/game.js',
  './js/levels.js',
  './js/physics.js',
  './js/renderer.js',
  './js/screens.js',
  './js/settings.js',
];
const base=self.registration.scope;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version);
    await cache.addAll(assets.map(path=>new Request(new URL(path,base),{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version);
    await Promise.all(old.map(k=>caches.delete(k)));
    await self.clients.claim();
    // Navigation fetches need an active worker. Do not await them during activation.
    // Refresh only explicitly requested Relay test sessions still running the old app.
    for(const client of await self.clients.matchAll({type:"window"})){
      const url=new URL(client.url);
      if(old.length && client.frameType !== "nested" && url.href.startsWith(base) && ["relay10","slope10","pendulum10","arc10","arc15","arc20","lab30","arc31","drop31","drop35","mix40","roll40","beam40","feel40","main20","main20r2","main20r3","main20r4","main20r5","main20r6","dtTitle1","dtTitle2","dtPortrait1","dtPortrait2","bay1","bay2","bay20r1","select1","clear1","retry1","menu1","whale1","wave1","whale2","whale16b"].includes(url.searchParams.get("v")))
        void client.navigate(client.url).catch(()=>{});
    }
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base)) return;
  const url=new URL(req.url);
  url.search='';
  if(url.href===base) url.pathname+='index.html';
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const hit=await cache.match(url.href);
    if(hit) return hit;
    if(url.href!==base+'video/whale-v16b.mp4') return fetch(req);
    // Cache the complete movie on first use, never on initial PWA install.
    const response=await fetch(req);
    if(response.status===200 && response.headers.get('content-type')?.startsWith('video/mp4')) {
      await cache.put(url.href,response.clone()).catch(()=>{});
    }
    return response;
  })());
});
