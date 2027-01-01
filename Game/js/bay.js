// Stage 1 artwork only. The game owns the hit areas and the moving rope points.
const WhaleBay = (() => {
  const images = {};
  function preload() {
    for (const key of ['sea','dog','pin','star','full','empty','reset','grid']) {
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

  function receiver(c, dog, t, w, h) {
    const r=Math.min(w*.143,h*.111);
    c.save();
    c.translate(dog.x,dog.y);
    c.fillStyle='rgba(0,57,67,.29)';
    c.beginPath(); c.ellipse(0,r*.97,.83*r,.135*r,0,0,Math.PI*2); c.fill();
    const glass=c.createRadialGradient(0,0,r*.7,0,0,r);
    glass.addColorStop(0,'rgba(188,255,255,.02)');
    glass.addColorStop(.78,'rgba(220,250,255,.21)');
    glass.addColorStop(1,'rgba(255,249,244,.57)');
    c.fillStyle=glass; c.strokeStyle='#f0ffff'; c.lineWidth=r*.021;
    c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.fill(); c.stroke();
    c.lineCap='round'; c.lineWidth=r*.065;
    c.beginPath(); c.arc(0,0,r*.89,3.97,4.46); c.stroke();
    const chew=dog.eating ? .09*Math.sin(18*dog.eatTime) : 0;
    const breath=.012*Math.sin(t*3);
    c.translate(0,.71*r);
    c.scale(1+chew,1-chew+breath);
    if (dog.sad) c.rotate(-.1);
    c.drawImage(images.dog,-.70*r,-1.38*r,1.40*r,1.46*r);
    c.restore();
  }

  function star(c, item, t) {
    if (item.collected) return;
    const size=item.radius*3.13*(1+.035*Math.sin(3*t));
    c.save(); c.shadowColor='#bdffff'; c.shadowBlur=8;
    c.drawImage(images.star,item.x-size/2,item.y-size/2,size,size);
    c.restore();
  }

  return {preload,backdrop,cord,receiver,star,
    ready:()=>images.sea && images.dog && images.star && images.pin,
    pin(c,{x,y},w) {
      const size=w*.068;
      c.drawImage(images.pin,x-size/2,y-size/2,size,size);
    }
  };
})();
