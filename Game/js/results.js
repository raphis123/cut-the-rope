// Results use the original 709 × 1337 Photoshop coordinates. The level number,
// slots and actions remain live elements, even during the reveal.
const ClearResults = (() => {
  'use strict';
  const overlay = document.getElementById('overlay-win');
  const atlas = 'img/bay/results.webp';
  const sheet = [1120, 1016];
  // Atlas x, y, width, height. Only the two soft light layers are downsampled.
  const art = {
    paper: [4, 4, 632, 695],
    perfect: [644, 4, 471, 141], nice: [644, 153, 331, 107],
    retry: [985, 153, 106, 93], next: [644, 268, 263, 95], grid: [915, 268, 99, 92],
    socket: [644, 370, 133, 128], star: [785, 370, 121, 119],
    glow: [644, 506, 237, 182], rays: [644, 696, 374, 155],
    waveL: [4, 708, 146, 300], waveR: [158, 708, 122, 283],
    crestL: [288, 708, 177, 218], crestR: [472, 708, 161, 216],
    foamL: [288, 936, 44, 46], foamR: [340, 936, 47, 47],
    bubble1: [395, 936, 46, 48], bubble2: [450, 936, 66, 66],
    bubble3: [524, 936, 55, 56], bubble4: [914, 370, 102, 104]
  };
  const px = n => 'calc(' + n + ' * var(--result-unit))';
  const asset = GameAssetLoader.loadImage(atlas);

  function place(parent, el, x, y) {
    el.style.left = px(x);
    el.style.top = px(y);
    parent.appendChild(el);
    return el;
  }

  function sprite(parent, name, x, y, width, height) {
    const [sx, sy, w, h] = art[name];
    const el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');
    el.className = 'clear-sprite clear-' + name;
    el.style.width = px(width || w);
    el.style.height = px(height || h);
    el.style.backgroundSize = (sheet[0] * 100 / w) + '% ' + (sheet[1] * 100 / h) + '%';
    el.style.backgroundPosition = (sx * 100 / (sheet[0] - w)) + '% ' + (sy * 100 / (sheet[1] - h)) + '%';
    return place(parent, el, x, y);
  }

  function addStars(scene, total, earned, perfect) {
    const rows = total <= 3 ? [total] : [3, total - 3];
    const stars = document.createElement('div');
    stars.id = 'win-stars';
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', earned + ' of ' + total + ' stars');
    scene.appendChild(stars);
    let index = 0;
    rows.forEach((count, row) => {
      const y = total <= 3 ? 613 : row === 1 ? 675 : perfect ? 547 : 553;
      const step = row === 1 ? 158 : 149;
      const firstX = Math.floor(289 - (count - 1) * step / 2);
      for (let col = 0; col < count; col++, index++) {
        const x = firstX + col * step;
        sprite(stars, 'socket', x, y);
        if (index < earned) {
          const star = sprite(stars, 'star', x + 6, y + 5);
          star.style.setProperty('--land', (350 + index * 190) + 'ms');
        }
      }
    });
  }

  function addWaves(scene) {
    // Paint the foreground foam last so it covers the cut ends of both crests.
    const waves = [
      ['crestL', 35, 286], ['crestR', 516, 310],
      ['waveL', 0, 472], ['waveR', 586, 494],
      ['foamL', 11, 450], ['foamR', 653, 466],
      ['bubble1', 89, 260], ['bubble2', 125, 226],
      ['bubble3', 454, 298], ['bubble4', 507, 219]
    ];
    for (const spec of waves) sprite(scene, ...spec);
  }

  function action(scene, id, name, label, x, y, handler) {
    const button = document.createElement('button');
    button.id = id;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.className = 'clear-action';
    const [, , w, h] = art[name];
    button.style.width = px(w);
    button.style.height = px(h);
    sprite(button, name, 0, 0);
    button.addEventListener('click', handler);
    place(scene, button, x, y);
  }

  function show({ level, total, earned, retry, next, levels }) {
    const perfect = total > 0 && earned === total;
    const title = perfect ? 'PERFECT!' : 'NICE!';
    const scene = document.createElement('div');
    scene.className = 'clear-scene';
    if (perfect) {
      scene.style.setProperty('--splash', (560 + (earned - 1) * 190) + 'ms');
      sprite(scene, 'glow', 0, 129, 709, 544);
      sprite(scene, 'rays', 111, 193, 468, 194);
    }
    sprite(scene, 'paper', 38, 308);
    const lv = document.createElement('span');
    lv.className = 'clear-level';
    lv.textContent = level;
    place(scene, lv, 97, 368);
    const offset = total <= 3 ? 40 : 0;
    if (perfect) sprite(scene, 'perfect', 125, 400 + offset);
    else sprite(scene, 'nice', 200, 420 + offset);
    addStars(scene, total, earned, perfect);
    if (perfect) addWaves(scene);
    action(scene, 'btn-retry-win', 'retry', 'Retry', next ? 118 : 204, 842, retry);
    if (next) action(scene, 'btn-next', 'next', 'Next level', 224, 844, next);
    action(scene, 'btn-win-menu', 'grid', 'Select level', next ? 487 : 406, 843, levels);

    overlay.setAttribute('aria-label', 'Level ' + level + '. ' + title + ' ' + earned + ' of ' + total + ' stars.');
    overlay.replaceChildren(scene);
    overlay.classList.remove('hidden');
    // Keep the game navigable even if the sprite download failed.
    asset.then(img => {
      if (img || !scene.isConnected) return;
      scene.classList.add('clear-fallback');
      scene.querySelector(perfect ? '.clear-perfect' : '.clear-nice').textContent = title;
      for (const btn of scene.querySelectorAll('button')) btn.textContent = btn.getAttribute('aria-label');
    });
  }

  return { show };
})();
