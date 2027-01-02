/**
 * Main game loop, input handling, UI, and state management.
 */
(function () {
  'use strict';

  const HUD_STAR_FRONT_SRC = 'img/ui/menu/level_star.png';
  const HUD_STAR_BACK_SRC = 'img/ui/menu/level_star_back.png';

  const canvas = document.getElementById('game-canvas');
  const levelNumEl = document.getElementById('level-num');
  const starsDisplay = document.getElementById('stars-display');
  const overlayWin = document.getElementById('overlay-win');
  const overlayLose = document.getElementById('overlay-lose');

  let world = null;
  let currentLevel = 0;
  // The review link is session-only. Never unlock or overwrite campaign saves.
  const levelCount = WhaleBay.preview ? Math.min(WhaleBay.count * 2, LEVELS.length) : LEVELS.length;
  const progress = WhaleBay.preview ? { unlocked: WhaleBay.count, stars: {} } : loadProgress();
  let gameState = 'menu';
  let lastTime = 0;
  let physicsRemainder = 0;
  const MAIN_BOARD_STEP = 1 / 60;
  let cutPoints = [];
  let isCutting = false;
  let animFrameId = null;
  let collectedThisLevel = 0;
  let winCelebrating = false;
  let loseCelebrating = false;
  let winTimeoutId = null;
  let loseTimeoutId = null;
  const RETRY_DELAY_MS = 950;
  let hudStarFlightLayer = null;
  let hudDisplayedStars = 0;
  let hudPendingStars = 0;
  let lastCutSoundAt = 0;
  let cutSoundStartAt = 0;

  const CUT_SOUND_INTERVAL_MS = 42;
  const CUT_SOUND_FADE_START_MS = 100;
  const CUT_SOUND_MAX_DURATION_MS = 300;

  const btnRestart = document.getElementById('btn-restart');
  const btnMenu = document.getElementById('btn-menu');

  Renderer.init(canvas);
  void GameAssetLoader.loadImage('img/bay/retry.webp').then(img => {
    if (img) overlayLose.classList.add('retry-ready');
  });

  function ensureHudStarFlightLayer() {
    if (hudStarFlightLayer && document.body.contains(hudStarFlightLayer)) return hudStarFlightLayer;
    hudStarFlightLayer = document.createElement('div');
    hudStarFlightLayer.className = 'hud-star-flight-layer';
    document.body.appendChild(hudStarFlightLayer);
    return hudStarFlightLayer;
  }

  function clearHudStarFlights() {
    if (hudStarFlightLayer) hudStarFlightLayer.innerHTML = '';
  }

  function animateCollectedStarToHUD(worldX, worldY, slotIndex, onLanded) {
    const targetSlot = starsDisplay.querySelectorAll('.hud-star-slot')[slotIndex];
    if (!targetSlot) {
      if (typeof onLanded === 'function') onLanded();
      return;
    }

    const canvasRect = Renderer.getBoardRect();
    const targetRect = PortraitView.rect(targetSlot);
    const startCenterX = canvasRect.left + (worldX / Renderer.width) * canvasRect.width;
    const startCenterY = canvasRect.top + (worldY / Renderer.height) * canvasRect.height;
    const startSize = Math.max(18, targetRect.width * 0.85);
    const targetCenterX = targetRect.left + targetRect.width * 0.5;
    const targetCenterY = targetRect.top + targetRect.height * 0.5;
    const controlX = startCenterX + (targetCenterX - startCenterX) * 0.55;
    const controlY = Math.min(startCenterY, targetCenterY) - Math.max(30, Math.abs(targetCenterY - startCenterY) * 0.18);

    const flyer = document.createElement('img');
    flyer.className = 'hud-star-flight';
    const bay = WhaleBay.applies(currentLevel);
    flyer.src = targetSlot.querySelector('.hud-star-front').src;
    if (bay) flyer.classList.add('bay-flight');
    flyer.alt = '';
    flyer.setAttribute('aria-hidden', 'true');
    flyer.style.left = startCenterX - startSize * 0.5 + 'px';
    flyer.style.top = startCenterY - startSize * 0.5 + 'px';
    flyer.style.width = startSize + 'px';
    flyer.style.height = startSize + 'px';

    ensureHudStarFlightLayer().appendChild(flyer);

    const durationMs = 560;
    const startAt = performance.now();

    function tick(now) {
      // A restart removes the flight. Its callback must not award a new HUD slot.
      if (!flyer.isConnected) return;
      const rawT = Math.min(1, (now - startAt) / durationMs);
      const easeT = 1 - Math.pow(1 - rawT, 3);
      const invT = 1 - easeT;
      const x = invT * invT * startCenterX + 2 * invT * easeT * controlX + easeT * easeT * targetCenterX;
      const y = invT * invT * startCenterY + 2 * invT * easeT * controlY + easeT * easeT * targetCenterY;
      const size = startSize + (targetRect.width - startSize) * easeT;
      const angle = (1 - easeT) * -10;

      flyer.style.left = x - size * 0.5 + 'px';
      flyer.style.top = y - size * 0.5 + 'px';
      flyer.style.width = size + 'px';
      flyer.style.height = size + 'px';
      flyer.style.transform = 'rotate(' + angle + 'deg)';
      if (!bay) flyer.style.opacity = String(0.94 - easeT * 0.08);

      if (rawT < 1) {
        requestAnimationFrame(tick);
        return;
      }

      flyer.remove();
      if (typeof onLanded === 'function') onLanded();
    }

    requestAnimationFrame(tick);
  }

  function revealHudStar(slotIndex) {
    const slot = starsDisplay.querySelectorAll('.hud-star-slot')[slotIndex];
    if (!slot) return;
    const front = slot.querySelector('.hud-star-front');
    if (front) front.classList.add('collected');
    hudDisplayedStars = Math.max(hudDisplayedStars, slotIndex + 1);
  }

  function getCanvasPoint(clientX, clientY) {
    const rect = Renderer.getBoardRect();
    const local = PortraitView.point(clientX, clientY);
    return {
      x: (local.x - rect.left) * (Renderer.width / rect.width),
      y: (local.y - rect.top) * (Renderer.height / rect.height)
    };
  }

  function clearPendingOverlays() {
    if (winTimeoutId !== null) {
      clearTimeout(winTimeoutId);
      winTimeoutId = null;
    }
    if (loseTimeoutId !== null) {
      clearTimeout(loseTimeoutId);
      loseTimeoutId = null;
    }
  }

  function updateHudButtons() {
    const active = gameState === 'playing';
    btnRestart.disabled = !active;
    btnMenu.disabled = !active;
  }

  function hideAllGameOverlays() {
    hideOverlay(overlayWin);
    hideOverlay(overlayLose);
  }

  function openPauseMenu() {
    if (gameState !== 'playing') return;
    endCut();
    gameState = 'paused';
    stopGameLoop();
    updateHudButtons();
    Renderer.drawWorld(world, null);
    GameSettings.play('pause');
    GameScreens.showMenu(true);
  }

  function resumeFromPause() {
    if (gameState !== 'paused') return;
    gameState = 'playing';
    GameSettings.play('click');
    updateHudButtons();
    ensureGameRunning();
  }

  function getViewport(level) {
    const wrap = canvas.parentElement;
    return { width: wrap.clientWidth, height: wrap.clientHeight, baseline: level.omNom.y };
  }

  function loadLevel(index) {
    if (index < 0 || index >= levelCount) return;
    clearPendingOverlays();
    clearHudStarFlights();
    currentLevel = index;
    const level = LEVELS[index];
    if (level.id === WhaleEvent.level) WhaleEvent.prepare();
    else WhaleEvent.release();
    const app = document.getElementById('app');
    const bay = WhaleBay.applies(index);
    levelNumEl.textContent = level.id;
    updateStarsHUD(0, level.stars.length);

    // Stages 2–10 used the old HUD height to compute rope lengths and gravity.
    // Measure their original board once, then fit it into the new visible area.
    const legacyFit = bay && index > 0 && !level.fixedBoard;
    app.classList.toggle('whale-bay', bay && !legacyFit);
    const original = legacyFit ? getViewport(level) : null;
    if (legacyFit) app.classList.add('whale-bay');
    const viewport = getViewport(level);
    const board = original || viewport;
    const w = level.fixedBoard ? 390 : board.width;
    const h = level.fixedBoard ? 690 : board.height;
    Renderer.resize(canvas, w, h, viewport);

    world = Physics.createWorld(level, w, h);
    physicsRemainder = 0;
    // 🎭 현재 레벨 인덱스를 world에 저장 (렌더러에서 캐릭터 선택 시 사용)
    world.levelIndex = index;
    // Every attempt gets one demonstration, including a restart or a retry.
    world.guide = index === 0 || index === 1;
    // 이전 레벨 이펙트 완전 제거
    world.effects = [];
    endCut();
    collectedThisLevel = 0;
    hudDisplayedStars = 0;
    hudPendingStars = 0;
    winCelebrating = false;
    loseCelebrating = false;
    gameState = 'playing';
    hideAllGameOverlays();
    updateHudButtons();
    ensureGameRunning();
  }

  function updateStarsHUD(count, total) {
    const bay = WhaleBay.applies(currentLevel);
    starsDisplay.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const slot = document.createElement('span');
      slot.className = 'hud-star-slot';

      const back = document.createElement('img');
      back.className = 'hud-star-img hud-star-back';
      back.src = bay ? 'img/bay/empty.webp' : HUD_STAR_BACK_SRC;
      back.alt = '';
      back.setAttribute('aria-hidden', 'true');
      slot.appendChild(back);

      const front = document.createElement('img');
      front.className = 'hud-star-img hud-star-front' + (i < count ? ' collected' : '');
      front.src = bay ? WhaleBay.hudStar : HUD_STAR_FRONT_SRC;
      front.alt = '';
      front.setAttribute('aria-hidden', 'true');
      slot.appendChild(front);

      starsDisplay.appendChild(slot);
    }
  }

  function hideOverlay(el) {
    el.classList.add('hidden');
  }

  function showOverlay(el) {
    if (gameState === 'playing') return;
    el.classList.remove('hidden');
  }

  function leaveToLevelSelect(levelIndex) {
    WhaleEvent.release();
    hideAllGameOverlays();
    gameState = 'menu';
    stopGameLoop();
    clearHudStarFlights();
    world = null;
    updateHudButtons();
    if (window.GameSettings) {
      GameSettings.stopMusic();
      GameSettings.play('exitGame');
    }
    if (window.GameScreens) GameScreens.showLevelSelect(levelIndex);
  }

  function nextAfterClear() {
    if (gameState !== 'won') return;
    const next = currentLevel + 1;
    if (LEVELS[currentLevel].id === WhaleEvent.level) leaveToLevelSelect(next);
    else loadLevel(next);
  }

  function showClear(level, total, earned) {
    function reveal() {
      gameState = 'won';
      ClearResults.show({
        level, total, earned,
        retry: () => loadLevel(currentLevel),
        next: currentLevel + 1 < levelCount ? nextAfterClear : null,
        levels: () => leaveToLevelSelect(currentLevel)
      });
    }

    // Every successful run of 20 gets the film, even when the best score stands.
    if (level !== WhaleEvent.level) return reveal();
    gameState = 'event';
    GameSettings.stopMusic();
    WhaleEvent.play(() => {
      if (gameState !== 'event') return;
      reveal();
      GameSettings.startGameMusic();
    });
  }

  function onWin(starsCollected) {
    if (winCelebrating) return;
    winCelebrating = true;
    gameState = 'celebrating';

    const levelId = LEVELS[currentLevel].id;
    const totalStars = LEVELS[currentLevel].stars.length;
    const earnedForDisplay = Math.max(0, Math.min(totalStars, Math.max(collectedThisLevel, starsCollected || 0)));
    const prev = progress.stars[levelId] || 0;
    progress.stars[levelId] = Math.max(prev, earnedForDisplay);
    if (levelId >= progress.unlocked && currentLevel + 1 < levelCount) {
      progress.unlocked = levelId + 1;
    }
    if (!WhaleBay.preview) saveProgress(progress);

    if (window.GameSettings) {
      GameSettings.play('win');
      GameSettings.vibrate(80);
    }

    updateHudButtons();
    winTimeoutId = setTimeout(() => {
      winTimeoutId = null;
      if (gameState !== 'celebrating') return;
      stopGameLoop();
      showClear(levelId, totalStars, earnedForDisplay);
    }, 950); // Allow the bite and final HUD flight to finish before the reveal.
  }

  function onLose() {
    if (loseCelebrating || winCelebrating) return;
    loseCelebrating = true;
    gameState = 'losing';

    if (window.GameSettings) {
      GameSettings.play('lose');
      GameSettings.vibrate(120);
    }

    updateHudButtons();
    loseTimeoutId = setTimeout(() => {
      loseTimeoutId = null;
      if (gameState !== 'losing') return;
      gameState = 'lost';
      showOverlay(overlayLose);
      updateHudButtons();
      stopGameLoop();
    }, RETRY_DELAY_MS); // Let the candy disappear before offering a retry.
  }

  function shouldRunGameLoop() {
    return world !== null && (
      gameState === 'playing' ||
      gameState === 'celebrating' ||
      gameState === 'losing'
    );
  }

  function stopGameLoop() {
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function advanceWorld(dt) {
    // Simulate every campaign stage on the same clock, independent of display Hz.
    physicsRemainder += dt;
    let result = { won: false, lost: false };
    const collected = [];
    while (physicsRemainder + 1e-9 >= MAIN_BOARD_STEP) {
      result = Physics.updateWorld(world, MAIN_BOARD_STEP);
      collected.push(...world.collectedStarsThisFrame);
      physicsRemainder -= MAIN_BOARD_STEP;
    }
    world.collectedStarsThisFrame = collected;
    return result;
  }

  function gameLoop(timestamp) {
    animFrameId = null;
    const dt = Math.max(0, Math.min((timestamp - lastTime) / 1000, 4 * MAIN_BOARD_STEP));
    lastTime = timestamp;

    if ((gameState === 'playing' || gameState === 'celebrating' || gameState === 'losing') && world) {
      const result = advanceWorld(dt);
      const starCount = world.stars.filter(s => s.collected).length;
      if (starCount > collectedThisLevel) {
        const gained = starCount - collectedThisLevel;
        collectedThisLevel = starCount;
        const collectedNow = world.collectedStarsThisFrame || [];
        const animatedCount = Math.min(gained, collectedNow.length);
        const firstReservedSlot = hudDisplayedStars + hudPendingStars;
        hudPendingStars += animatedCount;

        for (let i = 0; i < animatedCount; i++) {
          const star = collectedNow[i];
          const slotIndex = firstReservedSlot + i;
          animateCollectedStarToHUD(star.x, star.y, slotIndex, () => {
            revealHudStar(slotIndex);
            hudPendingStars = Math.max(0, hudPendingStars - 1);
          });
        }

        // Fallback for unexpected cases where collected stars have no source point.
        for (let i = animatedCount; i < gained; i++) {
          revealHudStar(hudDisplayedStars + hudPendingStars);
        }

        if (window.GameSettings) {
          GameSettings.play('star');
          GameSettings.vibrate(30);
        }
      }

      if (result.won && gameState === 'playing') onWin(result.starsCollected);
      else if (result.lost && gameState === 'playing') onLose();
    }

    if (world && shouldRunGameLoop()) {
      Renderer.drawWorld(world, isCutting ? cutPoints : null);
    }

    if (shouldRunGameLoop()) {
      animFrameId = requestAnimationFrame(gameLoop);
    }
  }

  function startCut(x, y) {
    if (gameState !== 'playing') return;
    if (tryPopBubble(x, y)) return;
    if (window.GameSettings) {
      GameSettings.unlockAudio();
    }
    isCutting = true;
    cutPoints = [{ x, y, ts: performance.now() }];
    cutSoundStartAt = performance.now();
  }

  function tryPopBubble(x, y) {
    if (!world || gameState !== 'playing') return false;
    const { candy } = world;
    if (!candy.inBubble) return false;
    const bubbleR = candy.radius * 2;
    const dx = x - candy.x;
    const dy = y - candy.y;
    if (dx * dx + dy * dy < bubbleR * bubbleR) {
      Physics.popBubble(candy);
      if (window.GameSettings) GameSettings.play('pop');
      return true;
    }
    return false;
  }

  function moveCut(x, y) {
    if (!isCutting || gameState !== 'playing') return;
    const last = cutPoints[cutPoints.length - 1];
    const dx = x - last.x;
    const dy = y - last.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > GamePerf.cutMoveThresholdSq()) {
      const segmentDistance = Math.sqrt(distSq);
      cutPoints.push({ x, y, ts: performance.now() });
      // Consume each segment once, before a moving rope can sweep into an old swipe.
      const didCut = Physics.processCut(world, last.x, last.y, x, y);
      if (didCut) world.guide = false;
      if (window.GameSettings) {
        const dt = Math.max((performance.now() - last.ts) / 1000, 0.008);
        const nowMs = performance.now();
        const cutSoundElapsed = nowMs - cutSoundStartAt;
        const fadeT = cutSoundElapsed <= CUT_SOUND_FADE_START_MS
          ? 0
          : Math.min(1, (cutSoundElapsed - CUT_SOUND_FADE_START_MS) / (CUT_SOUND_MAX_DURATION_MS - CUT_SOUND_FADE_START_MS));
        const fadeFactor = 1 - (fadeT * fadeT * (3 - 2 * fadeT));
        if (cutSoundElapsed <= CUT_SOUND_MAX_DURATION_MS && (didCut || nowMs - lastCutSoundAt >= CUT_SOUND_INTERVAL_MS)) {
          lastCutSoundAt = nowMs;
          GameSettings.play('cut', {
            distance: segmentDistance,
            speed: segmentDistance / dt,
            hit: didCut,
            fade: fadeFactor
          });
        }
      }
    }
  }

  function endCut() {
    isCutting = false;
    cutPoints = [];
    cutSoundStartAt = 0;
  }

  canvas.addEventListener('mousedown', e => {
    e.preventDefault();
    const p = getCanvasPoint(e.clientX, e.clientY);
    startCut(p.x, p.y);
  });

  window.addEventListener('mousemove', e => {
    if (!isCutting) return;
    const p = getCanvasPoint(e.clientX, e.clientY);
    moveCut(p.x, p.y);
  });

  window.addEventListener('mouseup', e => {
    if (isCutting) {
      const p = getCanvasPoint(e.clientX, e.clientY);
      moveCut(p.x, p.y);
      if (cutPoints.length <= 1) tryPopBubble(p.x, p.y);
    }
    endCut();
  });

  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    const p = getCanvasPoint(t.clientX, t.clientY);
    startCut(p.x, p.y);
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0];
    const p = getCanvasPoint(t.clientX, t.clientY);
    moveCut(p.x, p.y);
  }, { passive: false });

  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    if (isCutting && e.changedTouches[0]) {
      const t = e.changedTouches[0];
      const p = getCanvasPoint(t.clientX, t.clientY);
      moveCut(p.x, p.y);
      if (cutPoints.length <= 1) tryPopBubble(p.x, p.y);
    }
    endCut();
  }, { passive: false });

  canvas.addEventListener('touchcancel', endCut);

  function handleResize() {
    if (!world) return;
    // Resizing is visual only. Preserve ropes, in-flight objects, timers and progress.
    endCut();
    const viewport = getViewport(LEVELS[currentLevel]);
    if (!viewport.width || !viewport.height) return;
    Renderer.resize(canvas, world.w, world.h, viewport);
    Renderer.drawWorld(world, null);
  }

  window.addEventListener('portraitviewchange', endCut);
  window.addEventListener('resize', handleResize);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopGameLoop();
      return;
    }
    if (shouldRunGameLoop()) ensureGameRunning();
  });

  function ensureGameRunning() {
    if (!animFrameId) {
      lastTime = performance.now();
      animFrameId = requestAnimationFrame(gameLoop);
    }
  }

  function enterGame(index) {
    if (window.GameSettings) {
      GameSettings.unlockAudio();
      GameSettings.startGameMusic();
    }
    ensureGameRunning();
    loadLevel(index);
  }

  function exitToMenu() {
    WhaleEvent.release();
    clearPendingOverlays();
    gameState = 'menu';
    winCelebrating = false;
    loseCelebrating = false;
    stopGameLoop();
    clearHudStarFlights();
    world = null;
    hideAllGameOverlays();
    updateHudButtons();
    if (window.GameSettings) {
      GameSettings.stopMusic();
      GameSettings.play('exitGame');
    }
    if (window.GameScreens) {
      window.GameScreens.showMenu(true);
    }
  }

  btnMenu.addEventListener('click', openPauseMenu);

  document.getElementById('btn-restart').addEventListener('click', () => {
    if (gameState !== 'playing') return;
    loadLevel(currentLevel);
  });

  document.getElementById('btn-lose-menu').addEventListener('click', () => {
    if (gameState !== 'lost') return;
    hideOverlay(overlayLose);
    GameScreens.showMenu(true);
  });

  document.getElementById('btn-retry-lose').addEventListener('click', () => {
    if (gameState === 'lost') enterGame(currentLevel);
  });

  /**
   * Public API for loading custom sprites later.
  * Usage: CutRope.loadSprites({ omNom: 'img/characters/character01/idle/idle01.png', candy: '...', star: 'img/props/star.png' })
   */
  window.CutRope = {
    loadSprites(paths) {
      const load = (name, src) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => { Renderer.setAsset(name, img); resolve(); };
        img.onerror = reject;
        img.src = src;
      });
      const tasks = [];
      if (paths.omNom) tasks.push(load('omNom', paths.omNom));
      if (paths.candy) tasks.push(load('candy', paths.candy));
      if (paths.star) tasks.push(load('star', paths.star));
      
      // ✨ 별 획득 이펙트 이미지 로드
      if (paths.starFx && typeof paths.starFx === 'object') {
        for (let i = 1; i <= 12; i++) {
          const key = `starFx_${i}`;
          if (paths.starFx[key]) {
            tasks.push(load(key, paths.starFx[key]));
          }
        }
      }
      
      return Promise.all(tasks);
    },
    loadLevel(index) {
      enterGame(index);
    },
    enterGame(index) {
      enterGame(index);
    },
    // Review-only route: keep real levels, progress and victory detection untouched.
    previewResults(mode) {
      if (!WhaleBay.preview) return;
      loadLevel(mode === 'whale' ? WhaleEvent.level - 1 : 4);
      stopGameLoop();
      gameState = mode === 'retry' ? 'lost' : mode === 'whale' ? 'event' : 'won';
      // Present the finished board with the same character pose as the actual result.
      world.candy.collected = true;
      world.stars = [];
      world.ropes = [];
      if (mode === 'retry') {
        Object.assign(world.omNom, { sad: true, sadTime: RETRY_DELAY_MS / 1000, sadAmount: 1, slouch: 1 });
      }
      updateHudButtons();
      Renderer.drawWorld(world, null);
      if (mode === 'retry') {
        showOverlay(overlayLose);
        return;
      }
      if (mode === 'whale') {
        const level = LEVELS[currentLevel];
        const total = level.stars.length;
        progress.unlocked = currentLevel + 2;
        progress.stars[level.id] = total;
        updateStarsHUD(total, total);
        showClear(level.id, total, total);
        return;
      }
      const examples = [[2, 3], [3, 3], [3, 5], [5, 5], [1, 1], [1, 2], [4, 4]];
      function play(i) {
        const [earned, total] = examples[i];
        updateStarsHUD(earned, total);
        ClearResults.show({
          level: LEVELS[currentLevel].id, earned, total,
          retry: () => play(i), next: () => play((i + 1) % examples.length),
          levels: () => leaveToLevelSelect(currentLevel)
        });
      }
      play(0);
    },
    exitToMenu() {
      exitToMenu();
    },
    // A paused board can resume. A failed board can only be retried.
    getSession: () => ({ state: gameState, index: currentLevel }),
    openPauseMenu,
    returnFromMenu() {
      if (gameState === 'lost') showOverlay(overlayLose);
      else resumeFromPause();
    },
    levelCount,
    getProgress: () => ({ ...progress, stars: { ...progress.stars } })
  };

  handleResize();
  updateHudButtons();
})();
