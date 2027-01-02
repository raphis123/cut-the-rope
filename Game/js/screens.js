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

  // Base screens and modal dialogs are independent. Swapping dialogs never
  // recreates a level or advances the simulation.
  const confirmDialog = document.getElementById('overlay-confirm');
  const menuPlay = document.getElementById('btn-menu-play');
  let activeDialog = null;
  let pendingLevel = null;

  function setDialog(next) {
    if (activeDialog) activeDialog.classList.remove('screen-active');
    activeDialog = next;
    if (next !== confirmDialog) pendingLevel = null;
    if (next) next.classList.add('screen-active');
    const selecting = screenLevels.classList.contains('screen-active');
    screenLevels.inert = !!next;
    appEl.inert = !!next || selecting;
    if (next) next.querySelector('button').focus({ preventScroll: true });
  }

  function showScreen(screen) {
    screenLoading.classList.toggle('screen-active', screen === screenLoading);
    screenLevels.classList.toggle('screen-active', screen === screenLevels);
    setDialog(null);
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
    if (!WhaleBay.preview || progress.unlocked > WhaleBay.count) return progress.unlocked;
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
    const session = CutRope.getSession();
    const current = session.state === 'paused' ? menuLevels[session.index].id : nextPlayable(progress);
    // Expand the sandbox only after its first chapter ending.
    const chapterCount = WhaleBay.preview && progress.unlocked <= WhaleBay.count
      ? 1 : Math.ceil(menuLevels.length / chapterSize);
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
      const recommended = id === current && (!done || session.state === 'paused');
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
      }
      if (recommended) {
        btn.classList.add('current');
        btn.setAttribute('aria-current', 'step');
        for (let i = 0; i < 4; i++) btn.appendChild(icon('glint'));
        if (session.state === 'paused') status = 'Resume';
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
        chooseLevel(start + offset);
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
    const { state } = CutRope.getSession();
    const paused = state === 'paused';
    if (paused || state === 'lost') showScreen(null);
    menuPlay.textContent = paused ? 'Resume' : 'Play';
    menuPlay.classList.toggle('start', !paused);
    // Keep the existing development shortcut out of an active puzzle.
    document.getElementById('btn-lab').hidden = paused;
    updateMenuStats();
    setDialog(screenMenu);
    if (!paused) startMenuAudio();
    if (!fromGame && loadingDone) sfx('menuIn');
  }

  function closeMenu() {
    const { state } = CutRope.getSession();
    setDialog(null);
    if (state === 'paused' || state === 'lost') {
      showScreen(null);
      if (state === 'lost') startGameAudio();
      CutRope.returnFromMenu();
    } else if (!screenLevels.classList.contains('screen-active')) {
      showTitle();
    }
  }

  function showSettings() {
    settingsFromLevels = activeDialog !== screenMenu;
    GameSettings.syncToggleUI();
    setDialog(screenSettings);
    sfx('openSettings');
  }

  function closeSettings() {
    sfx('back');
    setDialog(settingsFromLevels ? null : screenMenu);
  }

  function showLevelSelect(levelIndex = nextPlayable(getProgress()) - 1, { silent = false } = {}) {
    returnToTitle = screenLoading.classList.contains('screen-active');
    levelsBack.setAttribute('aria-label', returnToTitle ? 'Back to title' : 'Back to menu');
    const { state } = CutRope.getSession();
    renderChapter(Math.floor(levelIndex / chapterSize));
    showScreen(screenLevels);
    // Keep the canvas at its live size under the opaque chapter screen.
    appEl.classList.toggle('screen-hidden', state !== 'paused' && state !== 'lost');
    if (!silent) {
      if (state !== 'paused') startMenuAudio();
      sfx('openLevels');
    }
  }

  function chooseLevel(index) {
    const { state, index: current } = CutRope.getSession();
    if (state !== 'paused') return startGame(index);
    if (index === current) return closeMenu();

    pendingLevel = index;
    for (const [id, value] of [['switch-from', current], ['switch-to', index]]) {
      const el = document.getElementById(id);
      el.textContent = menuLevels[value].id;
      el.classList.toggle('three-digits', el.textContent.length >= 3);
    }
    confirmDialog.setAttribute('aria-label', 'Switch from level ' + menuLevels[current].id +
      ' to level ' + menuLevels[index].id + '?');
    setDialog(confirmDialog);
  }

  function cancelSwitch() {
    sfx('back');
    setDialog(null);
  }

  function showTitle() {
    loadingLaunchLocked = false;
    setLoadingButtonReady(loadingDone);
    showScreen(screenLoading);
    appEl.classList.add('screen-hidden');
    startLoadingAnimation();
  }

  function backFromLevels() {
    sfx('back');
    if (returnToTitle) showTitle();
    else showMenu(false);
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
    showScreen(null);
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
    const params = new URLSearchParams(location.search);
    const panel = params.get('panel');
    if (WhaleBay.preview && (panel === 'menu' || panel === 'setting')) {
      startGame(4);
      CutRope.openPauseMenu();
      if (panel === 'setting') showSettings();
      return;
    }
    const resultPreview = params.get('results');
    if (WhaleBay.preview && ['1', 'retry', 'whale'].includes(resultPreview)) {
      showScreen(null);
      appEl.classList.remove('screen-hidden');
      window.CutRope.previewResults(resultPreview);
      return;
    }
    showLevelSelect();
  }

  btnLoadingStart.addEventListener('click', handleLoadingStart);

  menuPlay.addEventListener('click', () => {
    const { state, index } = CutRope.getSession();
    if (state === 'paused') return closeMenu();
    startGame(state === 'lost' ? index : nextPlayable(getProgress()) - 1);
  });
  document.getElementById('btn-menu-close').addEventListener('click', closeMenu);
  document.getElementById('btn-menu-levels').addEventListener('click', () => {
    const { state, index } = CutRope.getSession();
    showLevelSelect(state === 'paused' || state === 'lost' ? index : undefined);
  });
  document.getElementById('btn-menu-settings').addEventListener('click', showSettings);
  document.getElementById('btn-levels-settings').addEventListener('click', showSettings);
  document.getElementById('btn-settings-back').addEventListener('click', closeSettings);
  document.getElementById('btn-confirm-no').addEventListener('click', cancelSwitch);
  document.getElementById('btn-switch-close').addEventListener('click', cancelSwitch);
  document.getElementById('btn-confirm-yes').addEventListener('click', () => {
    if (activeDialog === confirmDialog && pendingLevel !== null) startGame(pendingLevel);
  });

  prevChapter.addEventListener('click', () => changeChapter(-1));
  nextChapter.addEventListener('click', () => changeChapter(1));
  levelsBack.addEventListener('click', backFromLevels);
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.repeat || document.querySelector('dialog[open], #whale-event:not([hidden])')) return;
    if (activeDialog === confirmDialog) cancelSwitch();
    else if (activeDialog === screenSettings) closeSettings();
    else if (activeDialog === screenMenu) closeMenu();
    else if (screenLevels.classList.contains('screen-active')) backFromLevels();
    else return;
    event.preventDefault();
  });

  window.GameScreens = {
    showMenu,
    showLevelSelect,
    showSettings,
    isLoadingDone: () => loadingDone
  };

  void GameAssetLoader.loadImage('img/bay/menu.webp').then(image => {
    if (image) document.documentElement.classList.add('menu-art');
  });
  bootstrapLoadingScene();
})();
