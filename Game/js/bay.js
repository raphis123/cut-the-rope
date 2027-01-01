// Whale Bay skin. Physics still owns hit areas and moving rope points.
const WhaleBay = (() => {
  const count = 20;
  const applies = index => index >= 0 && index < count;
  const hudStar = 'img/bay/hud-star.svg';
  const preview = new URLSearchParams(location.search).get('preview') === 'bay20';
  const images = {};
  function preload() {
    GameAssetLoader.loadImage(hudStar);
    for (const key of ['sea','pin','star','empty','reset','grid']) {
      GameAssetLoader.loadImage('img/bay/' + key + '.webp').then(img => images[key] = img);
    }
  }

  function backdrop(c, w, h) {
    // Keep the whale medallion round and absorb extra height in the lower wall.
    const scale = Math.min(w / 709, h / 1080);
    const left = (w - 709 * scale) / 2;
    const panels = Math.round(722 * scale);
    const floor = Math.round(.88 * h + 34 * scale);
    function band(y, end, top, bottom) {
      c.drawImage(images.sea, 0,y,709,end-y, left,top,709*scale,bottom-top);
      if (left > 0) {
        c.drawImage(images.sea, 0,y,5,end-y, 0,top,left+1,bottom-top);
        c.drawImage(images.sea, 704,y,5,end-y, w-left-1,top,left+1,bottom-top);
      }
    }
    band(91,813,0,panels);
    band(813,1225,panels,floor);
    band(1225,1337,floor,h);
  }

  function cord(c, segments, size, path) {
    path(segments,'#47210e',size);
    path(segments,'#e69519',size*.71);
    path(segments,'#fff29c',size*.37);
    c.strokeStyle='#a95215'; c.lineWidth=size*.12;
    c.beginPath();
    let at=0;
    for (const {p1,p2} of segments) {
      const dx=p2.x-p1.x, dy=p2.y-p1.y, len=Math.hypot(dx,dy);
      if (!len) continue;
      for (;at<len;at+=size*1.15) {
        const x=p1.x+dx*at/len, y=p1.y+dy*at/len;
        const ax=(dx+dy)*size*.32/len, ay=(dy-dx)*size*.32/len;
        c.moveTo(x-ax,y-ay); c.lineTo(x+ax,y+ay);
      }
      at-=len;
    }
    c.stroke();
  }

  function star(c, item, t) {
    if (item.collected) return;
    const size=item.radius*3.13*(1+.035*Math.sin(3*t));
    c.save(); c.shadowColor='#bdffff'; c.shadowBlur=8;
    c.drawImage(images.star,item.x-size/2,item.y-size/2,size,size);
    c.restore();
  }

  return {count, applies, hudStar, preview, preload, backdrop, cord, star,
    ready:()=>images.sea && images.star && images.pin,
    pin(c,{x,y},w,top) {
      const size=w*.068;
      // Keep high pins inside short viewports without moving the rope anchor.
      c.drawImage(images.pin,x-size/2,Math.max(top,y-size/2),size,size);
    }
  };
})();
