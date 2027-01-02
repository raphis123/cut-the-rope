// Play over the stopped board. Let the result animation start after the film fades.
const WhaleEvent = (() => {
  'use strict';

  const level = 20;
  const source = 'video/whale-v16b.mp4';
  const fadeMs = 720;
  const stage = document.getElementById('whale-event');
  const app = document.getElementById('app');
  const video = stage.querySelector('video');
  const skip = document.getElementById('whale-skip');
  const resume = document.getElementById('whale-resume');
  let preparation = null;
  let running = false;

  // Fetch the MP4 only when entering this puzzle. A local blob lets WebKit
  // seek without sending partial-content requests through the offline cache.
  function prepare() {
    if (preparation) return preparation;
    const request = new AbortController();
    const item = { request, url: null };
    preparation = item;
    item.ready = fetch(source, { signal: request.signal }).then(response => {
      if (!response.ok) throw new Error('Video unavailable');
      return response.blob();
    }).then(blob => {
      if (preparation === item && blob.size) item.url = URL.createObjectURL(blob);
    }).catch(() => {
      // Retry on the win if the background download failed.
      if (preparation === item) preparation = null;
    });
    return item;
  }

  function release() {
    if (!preparation) return;
    preparation.request.abort();
    if (preparation.url) URL.revokeObjectURL(preparation.url);
    preparation = null;
  }

  function play(onComplete) {
    if (running) return;
    running = true;
    const item = prepare();
    let leaving = false;
    let deadline, dismiss;
    const events = new AbortController();
    const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: events.signal });
    app.inert = true;
    stage.hidden = false;
    resume.hidden = true;
    skip.hidden = true;
    stage.focus({ preventScroll: true });

    function finish() {
      if (leaving) return;
      leaving = true;
      events.abort();
      clearTimeout(deadline);
      clearTimeout(dismiss);
      const fade = stage.classList.contains('show-film') ? fadeMs : 0;
      video.pause();
      stage.classList.add('handoff');
      setTimeout(() => {
        video.removeAttribute('src');
        video.load();
        release();
        stage.hidden = true;
        stage.classList.remove('show-film', 'handoff', 'waiting');
        app.inert = false;
        running = false;
        onComplete();
      }, fade);
    }

    function waitForPlayback() {
      clearTimeout(deadline);
      if (document.hidden || leaving) return;
      stage.classList.add('waiting');
      deadline = setTimeout(finish, 9000);
    }

    function promptResume() {
      if (leaving || document.hidden) return;
      clearTimeout(deadline);
      stage.classList.remove('waiting');
      resume.hidden = false;
      skip.hidden = false;
    }

    function start() {
      if (leaving || document.hidden) return;
      if (!item.url) return finish();
      if (!video.hasAttribute('src')) video.src = item.url;
      resume.hidden = true;
      skip.hidden = true;
      waitForPlayback();
      // A win is not a tap. If the browser blocks sound, keep the story moving.
      video.play().catch(error => {
        if (leaving || document.hidden) return;
        if (error.name === 'NotAllowedError' && !video.muted) {
          video.muted = true;
          return start();
        }
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') promptResume();
        else finish();
      });
    }

    listen(video, 'playing', () => {
      clearTimeout(deadline);
      stage.classList.remove('waiting');
      stage.classList.add('show-film');
      resume.hidden = true;
    });
    listen(video, 'waiting', waitForPlayback);
    listen(video, 'pause', () => { if (!video.ended) promptResume(); });
    listen(video, 'ended', finish);
    listen(video, 'error', finish);
    listen(resume, 'click', () => {
      video.muted = !GameSettings.get('music');
      start();
    });
    listen(skip, 'click', finish);
    listen(stage, 'click', event => {
      if (event.target !== stage && event.target !== video) return;
      if (video.muted && GameSettings.get('music')) video.muted = false;
      skip.hidden = false;
      clearTimeout(dismiss);
      dismiss = setTimeout(() => { if (resume.hidden) skip.hidden = true; }, 3000);
    });
    listen(document, 'visibilitychange', () => {
      if (document.hidden) {
        clearTimeout(deadline);
        video.pause();
      } else if (item.url) start();
      else waitForPlayback();
    });
    listen(window, 'keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        finish();
      }
    });

    video.muted = !GameSettings.get('music');
    if (item.url) start();
    else {
      waitForPlayback();
      item.ready.then(start);
    }
  }

  return { level, prepare, release, play };
})();
