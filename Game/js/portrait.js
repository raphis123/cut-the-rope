// Keep the game's coordinate system aligned with the phone, including in a browser tab.
const PortraitView = (() => {
  'use strict';
  // The portrait host rotates the whole frame. Applying a second transform
  // during an intermediate WebKit resize would invert the controls.
  if (window.frameElement?.id === 'portrait-game') {
    return {turn: 0, point: (x, y) => ({x, y}), rect: element => element.getBoundingClientRect()};
  }
  const root = document.documentElement;
  const orientation = window.screen?.orientation;
  const phone = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && (typeof window.orientation === 'number' || matchMedia('(hover: none)').matches));
  let turn = 0;

  function update() {
    // On iOS the legacy angle is also available in older Safari versions.
    const angle = window.orientation ?? orientation?.angle ?? 90;
    const sideways = phone && innerWidth > innerHeight;
    const next = sideways ? (angle === -90 || angle === 270 ? 1 : -1) : 0;
    if (sideways) {
      root.style.setProperty('--pw', innerHeight / 100 + 'px');
      root.style.setProperty('--ph', innerWidth / 100 + 'px');
    } else if (turn) {
      root.style.removeProperty('--pw');
      root.style.removeProperty('--ph');
    }
    if (next === turn) return;
    turn = next;
    if (turn) root.dataset.turn = String(turn);
    else delete root.dataset.turn;
    window.dispatchEvent(new Event('portraitviewchange'));
  }

  function requestLock() {
    if (!phone || !orientation?.lock) return;
    // Some engines require fullscreen or do not implement lock. Keep the CSS fallback active.
    try { orientation.lock('portrait-primary').catch(() => {}); } catch {}
  }

  function point(x, y) {
    if (turn === -1) return { x: innerHeight - y, y: x };
    if (turn === 1) return { x: y, y: innerWidth - x };
    return { x, y };
  }

  function rect(element) {
    const r = element.getBoundingClientRect();
    if (!turn) return r;
    const p = turn === -1 ? point(r.left, r.bottom) : point(r.right, r.top);
    return new DOMRect(p.x, p.y, r.height, r.width);
  }

  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);
  window.addEventListener('pageshow', update);
  orientation?.addEventListener?.('change', update);
  update();
  if (phone) {
    requestLock();
    document.addEventListener('click', requestLock, { once: true, capture: true });
    document.addEventListener('fullscreenchange', requestLock);
  }
  return { point, rect, get turn() { return turn; } };
})();
