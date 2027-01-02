/**
 * Loading, main menu, and level select screens.
 */
(function () {
  'use strict';

  const menuLevels = LEVELS.slice(0, window.CutRope.levelCount);
  const IDLE_FPS = 6;
  const CHARACTER_OFFSETS = [0, 260, 520];
  const CHARACTER_KEYS = ['character03', 'character01', 'character02'];
  const LOADING_BG_SRC = 'img/title/meadow-hd.webp';

  const screenLoading = document.getElementById('screen-loading');
  const screenMenu = document.getElementById('screen-menu');
  const screenLevels = document.getElementById('screen-levels');
  const screenSettings = document.getElementById('screen-settings');
  const appEl = document.getElementById('app');

  const loadingStage = document.getElementById('loading-stage');
  const loadingLogo = document.getElementById('loading-logo');
  const loadingStartArt = document.getElementById('loading-start-art');
  const loadingCandy = document.getElementById('loading-candy');
  const loadingStar = document.getElementById('loading-star');
  const loadingBubble = document.getElementById('loading-bubble');
  const loadingCharacterEls = [
    document.getElementById('loading-character-1'),
    document.getElementById('loading-character-2'),
    document.getElementById('loading-character-3')
  ];

  const btnLoadingStart = document.getElementById('btn-loading-start');
  const menuStarsTotal = document.getElementById('menu-stars-total');
  const levelsProgressFill = document.getElementById('levels-progress-fill');
  const levelsProgressText = document.getElementById('levels-progress-text');
  const levelsGrid = document.getElementById('levels-screen-grid');

  let loadingDone = false;
  let loadingLaunchLocked = false;
  let loadingAnimFrame = 0;
  let loadingAnimStart = performance.now();

  const characterFramePaths = CHARACTER_KEYS.map((key) => [
    `img/characters/${key}/idle/idle01.png`,
    `img/characters/${key}/idle/idle02.png`,
    `img/characters/${key}/idle/idle03.png`
  ]);

  function sfx(name) {
    if (!window.GameSettings) return;
    GameSettings.unlockAudio();
    GameSettings.play(name);
  }

  function startMenuAudio() {
    if (!window.GameSettings) return;
    GameSettings.startMenuMusic();
    GameSettings.unlockAudio();
  }

  function startGameAudio() {
    if (!window.GameSettings) return;
    GameSettings.startGameMusic();
    GameSettings.unlockAudio();
  }

  async function unlockAudioFromGesture() {
    if (!window.GameSettings) return false;
    return GameSettings.unlockFromGesture();
  }

  function setLoadingButtonReady(ready) {
    btnLoadingStart.hidden = !ready;
    btnLoadingStart.classList.toggle('is-ready', ready);
  }

  function setLoadingProgress(state) {
    if (state && state.ready) {
      loadingDone = true;
      setLoadingButtonReady(true);
      if (window.GameSettings) GameSettings.startMenuMusic();
    } else {
      loadingDone = false;
      setLoadingButtonReady(false);
    }
  }

  function preloadLoadingImage(img) {
    if (!img) return;
    const src = img.dataset.src;
    if (!src) return;
    void GameAssetLoader.loadImage(src).then((loadedImg) => {
      if (loadedImg) img.src = src;
    });
  }

  function preloadLoadingSceneAssets() {
    void GameAssetLoader.loadImage(LOADING_BG_SRC);
    [loadingLogo, loadingStartArt, loadingCandy, loadingStar, loadingBubble, ...loadingCharacterEls].forEach(preloadLoadingImage);
    characterFramePaths.forEach((frames) => frames.forEach((src) => void GameAssetLoader.loadImage(src)));
  }

  function syncLoadingCharacterFrames() {
    const now = performance.now();
    const elapsed = now - loadingAnimStart;

    loadingCharacterEls.forEach((img, index) => {
      if (!img) return;
      const frames = characterFramePaths[index];
      if (!frames) return;
      const frameIndex = Math.floor(((elapsed + CHARACTER_OFFSETS[index]) / 1000) * IDLE_FPS) % frames.length;
      const frameSrc = frames[frameIndex];
      if (img.dataset.frame !== frameSrc) {
        img.dataset.frame = frameSrc;
        img.src = frameSrc;
      }
    });
  }

  function startLoadingAnimation() {
    const tick = () => {
      syncLoadingCharacterFrames();
      if (screenLoading.classList.contains('screen-active') && !loadingLaunchLocked) {
        loadingAnimFrame = requestAnimationFrame(tick);
      }
    };
    cancelAnimationFrame(loadingAnimFrame);
    loadingAnimFrame = requestAnimationFrame(tick);
  }

  function stopLoadingAnimation() {
    if (loadingAnimFrame) {
      cancelAnimationFrame(loadingAnimFrame);
      loadingAnimFrame = 0;
    }
  }

  function bootstrapLoadingScene() {
    preloadLoadingSceneAssets();

    if (window.GameAssetLoader) {
      GameAssetLoader.onProgress((state) => {
        setLoadingProgress(state);
      });
      const state = GameAssetLoader.getState();
      setLoadingProgress(state);
    } else {
      loadingDone = true;
      setLoadingButtonReady(true);
    }

    syncLoadingCharacterFrames();
    startLoadingAnimation();
  }

  function showScreen(screen) {
    [screenLoading, screenMenu, screenLevels, screenSettings].forEach((el) => {
      el.classList.toggle('screen-active', el === screen);
    });
  }

  function getProgress() {
    if (window.CutRope && window.CutRope.getProgress) {
      return window.CutRope.getProgress();
    }
    return loadProgress();
  }

  function totalStarsCollected(progress) {
    return Object.values(progress.stars || {}).reduce((sum, n) => sum + n, 0);
  }

  function updateMenuStats() {
    const progress = getProgress();
    menuStarsTotal.textContent = String(totalStarsCollected(progress));
  }

  // One board per chapter. A saved zero still means a successful clear.
  const chapterSize = 20;
  const chapterCount = Math.ceil(menuLevels.length / chapterSize);
  const chapterName = document.getElementById('chapter-name');
  const prevChapter = document.getElementById('btn-chapter-prev');
  const nextChapter = document.getElementById('btn-chapter-next');
  const levelsBack = document.getElementById('btn-levels-back');
  let chapter = 0;
  let returnToTitle = false;
  let settingsFromLevels = false;

  function isCleared(id, progress) {
    return Object.prototype.hasOwnProperty.call(progress.stars, id) ||
      (!WhaleBay.preview && id < progress.unlocked);
  }

  function nextPlayable(progress) {
    if (!WhaleBay.preview) return progress.unlocked;
    // The sandbox unlocks all twenty, but only played levels count as cleared.
    return menuLevels.find(level => !isCleared(level.id, progress))?.id || 1;
  }

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#bay-' + name);
    svg.setAttribute('class', 'bay-' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.appendChild(use);
    return svg;
  }

  function starRow(level, earned) {
    const row = document.createElement('span');
    row.className = 'bay-stars';
    for (let i = 0; i < level.stars.length; i++) {
      const image = document.createElement('img');
      image.src = i < earned ? WhaleBay.hudStar : 'img/bay/empty.webp';
      image.alt = '';
      row.appendChild(image);
    }
    return row;
  }

  function renderChapter(page) {
    const progress = getProgress();
    const current = nextPlayable(progress);
    chapter = Math.max(0, Math.min(page, chapterCount - 1));
    const start = chapter * chapterSize;
    const levels = menuLevels.slice(start, start + chapterSize);
    const board = document.createDocumentFragment();
    let cleared = 0;

    levels.forEach((level, offset) => {
      const id = level.id;
      const locked = id > progress.unlocked;
      const done = !locked && isCleared(id, progress);
      const earned = progress.stars[id] || 0;
      const recommended = !done && id === current;
      const finale = id % chapterSize === 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lvl-cell';
      const num = document.createElement('span');
      num.className = 'lvl-cell-num';
      num.textContent = id;
      if (id >= 100) num.dataset.digits = "3";
      btn.appendChild(num);
      let status = 'Play';
      if (locked) {
        btn.classList.add('locked');
        btn.setAttribute('aria-disabled', 'true');
        btn.appendChild(icon('lock'));
        status = 'Locked';
      } else if (done) {
        cleared++;
        btn.classList.add('completed');
        btn.appendChild(starRow(level, earned));
        status = 'Cleared, ' + earned + ' of ' + level.stars.length + ' stars';
      } else {
        btn.appendChild(icon('play'));
        if (recommended) {
          btn.classList.add('current');
          btn.setAttribute('aria-current', 'step');
          for (let i = 0; i < 4; i++) btn.appendChild(icon('glint'));
        }
      }
      if (finale) {
        btn.classList.add('finale');
        btn.appendChild(icon('whale'));
      }
      btn.setAttribute('aria-label', 'Level ' + id + ', ' + status);
      btn.addEventListener('click', () => {
        if (locked) {
          sfx('locked');
          return;
        }
        sfx('levelPick');
        startGame(start + offset);
      });
      board.appendChild(btn);
    });

    chapterName.textContent = 'Chapter ' + (chapter + 1);
    prevChapter.disabled = chapter === 0;
    nextChapter.disabled = chapter === chapterCount - 1;
    levelsProgressText.textContent = cleared + ' / ' + levels.length;
    levelsProgressFill.style.width = (cleared / levels.length * 100) + '%';
    levelsGrid.replaceChildren(board);
  }

  function changeChapter(direction) {
    sfx('levelPick');
    renderChapter(chapter + direction);
  }

  function showMenu(fromGame) {
    updateMenuStats();
    showScreen(screenMenu);
    appEl.classList.add('screen-hidden');
    startMenuAudio();
    if (!fromGame && loadingDone) sfx('menuIn');
  }

  function showSettings() {
    settingsFromLevels = screenLevels.classList.contains('screen-active');
    if (window.GameSettings) GameSettings.syncToggleUI();
    showScreen(screenSettings);
    appEl.classList.add('screen-hidden');
    startMenuAudio();
    sfx('openSettings');
  }

  function showLevelSelect(levelIndex = nextPlayable(getProgress()) - 1) {
    returnToTitle = screenLoading.classList.contains('screen-active');
    levelsBack.setAttribute('aria-label', returnToTitle ? 'Back to title' : 'Back to menu');
    renderChapter(Math.floor(levelIndex / chapterSize));
    showScreen(screenLevels);
    appEl.classList.add('screen-hidden');
    startMenuAudio();
    sfx('openLevels');
  }

  function startGame(levelIndex) {
    if (!window.CutRope || !window.CutRope.enterGame) {
      console.warn('CutRope.enterGame not ready');
      return;
    }
    if (window.GameSettings) {
      GameSettings.stopMusic();
      sfx('enterGame');
    }
    appEl.classList.remove('screen-hidden');
    [screenLoading, screenMenu, screenLevels, screenSettings].forEach((el) => el.classList.remove('screen-active'));
    startGameAudio();
    window.CutRope.enterGame(levelIndex);
  }

  function handleLoadingStart(event) {
    event.preventDefault();
    if (!loadingDone || loadingLaunchLocked) return;
    loadingLaunchLocked = true;
    btnLoadingStart.hidden = true;
    stopLoadingAnimation();
    // Start the transition on this tap even if iOS is still resuming audio.
    void unlockAudioFromGesture();
    const resultPreview = new URLSearchParams(location.search).get('results');
    if (WhaleBay.preview && (resultPreview === '1' || resultPreview === 'retry')) {
      showScreen(null);
      appEl.classList.remove('screen-hidden');
      window.CutRope.previewResults(resultPreview);
      return;
    }
    showLevelSelect();
  }

  btnLoadingStart.addEventListener('click', handleLoadingStart);

  document.getElementById('btn-menu-play').addEventListener('click', async () => {
    await unlockAudioFromGesture();
    sfx('levelPick');
    // 새 게임은 항상 첫 번째 레벨(인덱스 0 = Level 1)부터 시작
    startGame(0);
  });

  document.getElementById('btn-menu-levels').addEventListener('click', async () => {
    await unlockAudioFromGesture();
    showLevelSelect();
  });
  document.getElementById('btn-menu-settings').addEventListener('click', async () => {
    await unlockAudioFromGesture();
    showSettings();
  });

  prevChapter.addEventListener('click', () => changeChapter(-1));
  nextChapter.addEventListener('click', () => changeChapter(1));
  document.getElementById('btn-levels-settings').addEventListener('click', showSettings);
  levelsBack.addEventListener('click', () => {
    sfx('back');
    if (!returnToTitle) {
      showMenu(false);
      return;
    }
    loadingLaunchLocked = false;
    setLoadingButtonReady(loadingDone);
    showScreen(screenLoading);
    startLoadingAnimation();
  });
  document.getElementById('btn-settings-back').addEventListener('click', () => {
    sfx('back');
    if (settingsFromLevels) showScreen(screenLevels);
    else showMenu(false);
  });

  window.GameScreens = {
    showMenu,
    showLevelSelect,
    showSettings,
    isLoadingDone: () => loadingDone
  };

  bootstrapLoadingScene();
})();
