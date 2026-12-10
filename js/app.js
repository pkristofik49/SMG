/* Vue is the only external dependency. Navigation uses native hash history. */
(function () {
  'use strict';
  const { createApp, ref, computed, onMounted, onUnmounted, nextTick, watch } = Vue;
  const rules = Game2048;
  const SAVE_KEY = 'little-arcade.2048.v1';
  const BEST_KEY = 'little-arcade.2048.best';
  const LANGUAGE_KEY = 'little-arcade.language';
  const PALETTE_KEY = 'little-arcade.palette';
  const VIEWS_KEY = 'little-arcade.views';
  const SOUND_KEY = 'little-arcade.sound';
  const GAMES = [
    { id: 'classic', size: 4, hash: '#/2048', saveKey: SAVE_KEY, bestKey: BEST_KEY },
    { id: 'speedy', size: 4, hash: '#/2048-speedy', saveKey: 'little-arcade.2048-speedy.v1', bestKey: 'little-arcade.2048-speedy.best' },
    { id: 'extended', size: 5, hash: '#/2048-extended', saveKey: 'little-arcade.2048-extended.v1', bestKey: 'little-arcade.2048-extended.best' },
    { id: 'sudoku', size: 9, hash: '#/sudoku', saveKey: 'little-arcade.sudoku.v1', bestKey: 'little-arcade.sudoku.completed' },
    { id: 'mahjong', hash: '#/mahjong', saveKey: 'little-arcade.mahjong.v1' },
    { id: 'kakuro', hash: '#/kakuro', saveKey: 'little-arcade.kakuro.v1' },
    { id: 'reversi', hash: '#/reversi', saveKey: 'little-arcade.reversi.v1' }
  ];
  const routeGame = () => GAMES.find(game => game.hash === location.hash);
  const translations = ArcadeTranslations;
  function readStored(key, legacyKey) {
    const current = localStorage.getItem(key);
    if (current !== null) return current;
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) {
      try { localStorage.setItem(key, legacy); } catch { /* Keep reading the original if storage is full. */ }
    }
    return legacy;
  }
  createApp({
    components: { GameToolbar, SudokuGame, MahjongGame, MahjongArt, MahjongTileFrame, KakuroGame, ReversiGame },
    setup() {
      const appVersion = ArcadeVersion;
      const appCommit = ref('');
      async function loadCommitId() {
        try {
          const response = await fetch(new URL('commit.json', document.baseURI));
          if (!response.ok) return;
          const text = await response.text();
          const metadata = JSON.parse(text.replace(/^---[\s\S]*?---\s*/, ''));
          if (metadata.version === appVersion && /^[0-9a-f]{40}$/.test(metadata.commit)) appCommit.value = metadata.commit.slice(0, 7);
        } catch { /* Keep the version visible when deployment metadata is unavailable. */ }
      }
      const page = ref(['sudoku','mahjong','kakuro','reversi'].includes(routeGame()?.id) ? routeGame().id : routeGame() ? 'game' : 'menu');
      const games = GAMES;
      const activeGame = ref(routeGame()?.id || 'classic');
      const currentGame = computed(() => games.find(game => game.id === activeGame.value));
      const isSpeedy = computed(() => activeGame.value === 'speedy');
      const boardSize = computed(() => currentGame.value.size || 4);
      const speedyClock = createSpeedyClock();
      const remainingMs = ref(2000), timeBudgetMs = ref(2000);
      const timerStarted = ref(false);
      let clockInterval;
      const gameStates = ref({});
      const sudokuBestTimes = ref({});
      const languages = translations.languages;
      const language = ref('cs');
      const languageMenuOpen = ref(false), languagePicker = ref(null), languageMenuButton = ref(null);
      const narrowViewportQuery = window.matchMedia('(max-width: 680px)');
      const menuAnimations = new Map();
      function cancelOptionsMenuAnimation(element) {
        for (const [target, state] of menuAnimations) {
          if (element && target !== element) continue;
          clearTimeout(state.timer); state.animation.cancel(); menuAnimations.delete(target);
        }
      }
      function animateOptionsMenu(element, done, entering) {
        cancelOptionsMenuAnimation(element);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) { done(); return; }
        const hidden = { opacity: 0, transform: 'translateY(-8px)' };
        const shown = { opacity: 1, transform: 'translateY(0)' };
        const animation = element.animate(entering ? [hidden, shown] : [shown, hidden], {
          duration: 180, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both'
        });
        const timer = setTimeout(() => { cancelOptionsMenuAnimation(element); done(); }, 180);
        menuAnimations.set(element, { animation, timer });
      }
      const enterOptionsMenu = (element, done) => animateOptionsMenu(element, done, true);
      const leaveOptionsMenu = (element, done) => animateOptionsMenu(element, done, false);
      function closeLanguageMenu(restoreFocus = false) {
        languageMenuOpen.value = false;
        if (restoreFocus) nextTick(() => languageMenuButton.value?.focus({ preventScroll: true }));
      }
      async function toggleLanguageMenu() {
        closePaletteMenu();
        languageMenuOpen.value = !languageMenuOpen.value;
        if (languageMenuOpen.value) {
          await nextTick();
          languagePicker.value?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        }
      }
      function onLanguageOutside(event) {
        if (languageMenuOpen.value && !languagePicker.value?.contains(event.target)) closeLanguageMenu();
        if (paletteMenuOpen.value && !palettePicker.value?.contains(event.target)) closePaletteMenu();
      }
      function onLanguageMenuKey(event) {
        if (!languageMenuOpen.value || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
        const options = Array.from(languagePicker.value?.querySelectorAll('[data-language]') || []);
        const current = options.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          const index = current < 0 ? (step > 0 ? 0 : options.length - 1) : (current + step + options.length) % options.length;
          options[index]?.focus({ preventScroll: true });
          options[index]?.scrollIntoView({ block: 'nearest' });
        } else if (event.key === 'Enter' && current >= 0) {
          event.preventDefault();
          if (!event.repeat) options[current].click();
        } else if (event.key === 'Escape') {
          event.preventDefault(); closeLanguageMenu(true);
        }
      }
      function onLanguagePickerBlur(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) closeLanguageMenu();
      }
      const palettes = ['light', 'dark', 'green', 'red', 'blue'];
      const palette = ref('green'), paletteMenuOpen = ref(false), palettePicker = ref(null), paletteMenuButton = ref(null);
      try {
        const stored = localStorage.getItem(PALETTE_KEY);
        if (palettes.includes(stored)) palette.value = stored;
      } catch { /* Palette selection works without browser storage. */ }
      watch(palette, value => {
        document.documentElement.dataset.palette = value;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).backgroundColor);
      }, { immediate: true });
      function closePaletteMenu(restoreFocus = false) {
        paletteMenuOpen.value = false;
        if (restoreFocus) nextTick(() => paletteMenuButton.value?.focus({ preventScroll: true }));
      }
      async function togglePaletteMenu() {
        closeLanguageMenu();
        paletteMenuOpen.value = !paletteMenuOpen.value;
        if (paletteMenuOpen.value) {
          await nextTick();
          palettePicker.value?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        }
      }
      function setPalette(value) {
        if (!palettes.includes(value)) return;
        palette.value = value;
        closePaletteMenu(true);
        try { localStorage.setItem(PALETTE_KEY, value); } catch { /* Retain the palette for the current page session. */ }
      }
      function onPalettePickerBlur(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) closePaletteMenu();
      }
      function onPaletteMenuKey(event) {
        if (!paletteMenuOpen.value || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
        const options = Array.from(palettePicker.value?.querySelectorAll('[data-palette-option]') || []);
        const current = options.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          const index = current < 0 ? (step > 0 ? 0 : options.length - 1) : (current + step + options.length) % options.length;
          options[index]?.focus({ preventScroll: true });
        } else if (event.key === 'Enter' && current >= 0) {
          event.preventDefault(); if (!event.repeat) options[current].click();
        } else if (event.key === 'Escape') {
          event.preventDefault(); closePaletteMenu(true);
        }
      }
      try {
        const savedLanguage = readStored(LANGUAGE_KEY, translations.legacyStorageKeys.language);
        if (languages.some(option => option.code === savedLanguage)) language.value = savedLanguage;
      } catch { /* Language switching also works without browser storage. */ }
      const locale = computed(() => languages.find(option => option.code === language.value).locale);
      const numberFormatter = computed(() => new Intl.NumberFormat(locale.value));
      const tileFormatter = computed(() => new Intl.NumberFormat(locale.value, { useGrouping: false }));
      const pluralRules = computed(() => new Intl.PluralRules(locale.value));
      const secondsFormatter = computed(() => new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
      const timeLabel = computed(() => t('speedy.remaining', { time: secondsFormatter.value.format(remainingMs.value / 1000) }));
      const timeFraction = computed(() => Math.min(1, remainingMs.value / timeBudgetMs.value));
      function t(key, parameters = {}) {
        const text = translations[language.value][key] ?? translations.cs[key] ?? key;
        return text.replace(/\{(\w+)\}/g, (placeholder, name) => parameters[name] ?? placeholder);
      }
      const format = number => numberFormatter.value.format(number);
      const shortcutTitle = (key, shortcut) => `${t(key)} (${shortcut})`;
      const formatTile = number => tileFormatter.value.format(number);
      const formatDuration = ms => formatSudokuTime(ms, formatTile);
      function plural(key, count) {
        const selectedKey = `${key}.${pluralRules.value.select(count)}`;
        return t(Object.hasOwn(translations[language.value], selectedKey) ? selectedKey : `${key}.other`, { count: format(count) });
      }
      function setLanguage(code) {
        if (!languages.some(option => option.code === code)) return;
        closeLanguageMenu(languageMenuOpen.value);
        language.value = code;
        announcement.value = '';
        try { localStorage.setItem(LANGUAGE_KEY, code); } catch { /* Keep the in-memory choice. */ }
      }
      watch([language, page, activeGame], () => {
        document.documentElement.lang = language.value;
        document.documentElement.dir = languages.find(option => option.code === language.value).direction || 'ltr';
        document.title = page.value === 'reversi' ? t('meta.gameTitle', { game: 'Reversi' }) : page.value === 'kakuro' ? t('meta.gameTitle', { game: 'Kakuro' }) : page.value === 'mahjong' ? t('meta.gameTitle', { game: 'Mahjong' }) : page.value === 'sudoku' ? t('meta.gameTitle', { game: 'Sudoku' }) : page.value === 'game' ? t('meta.gameTitle', {
          game: `${formatTile(2048)} ${t(`game.variant.${activeGame.value}`)}`
        }) : t('meta.menuTitle');
        document.querySelector('meta[name="description"]').content = t('meta.description');
      }, { immediate: true });
      const board = ref(Array(boardSize.value * boardSize.value).fill(0));
      const guideVisible = ref(true), childDialogOpen = ref(false);
      const expanded = ref(false), expandedBoardSize = ref(500), playPage = ref(null);
      const guidePanelTop = ref(76);
      function activePlayPage() { return playPage.value || document.querySelector('main.play-page'); }
      function updateGuidePosition() {
        const button = activePlayPage()?.querySelector('.guide-toggle');
        if (!button) return;
        guidePanelTop.value = Math.max(12, Math.min(button.getBoundingClientRect().bottom + 12, window.innerHeight - 180));
      }
      const guideLeaveStyle = ref({});
      let expandedAnimations = [], expandedAnimationTimer = null, expandedAnimationVersion = 0;
      let animationViewportWidth = window.innerWidth, animationViewportHeight = window.innerHeight;
      function rememberAnimationViewport() {
        animationViewportWidth = window.innerWidth; animationViewportHeight = window.innerHeight;
      }
      function onAnimationViewportResize() {
        // Scrollbars changing during a layout transition are not a window resize.
        if (window.innerWidth !== animationViewportWidth || window.innerHeight !== animationViewportHeight) {
          cancelExpandedAnimation(); cancelGuideLayoutAnimation();
        }
        rememberAnimationViewport();
        updateGuidePosition();
      }
      function cancelExpandedAnimation() {
        expandedAnimationVersion++;
        clearTimeout(expandedAnimationTimer);
        expandedAnimations.forEach(animation => animation.cancel());
        expandedAnimations = [];
      }
      let guideLayoutAnimation = null, guideLayoutTimer = null, guideLayoutVersion = 0;
      let guidePanelAnimation = null, guidePanelTimer = null;
      function cancelGuidePanelAnimation() {
        clearTimeout(guidePanelTimer);
        guidePanelAnimation?.cancel(); guidePanelAnimation = null;
      }
      function animateGuidePanel(element, done, entering) {
        cancelGuidePanelAnimation();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) { done(); return; }
        const offset = narrowViewportQuery.matches ? 'translateY(12px)' : `translateX(${getComputedStyle(element).direction === 'rtl' ? -18 : 18}px)`;
        const hidden = { opacity: 0, transform: offset }, shown = { opacity: 1, transform: 'translate(0, 0)' };
        guidePanelAnimation = element.animate(entering ? [hidden, shown] : [shown, hidden], {
          duration: 280, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both'
        });
        guidePanelTimer = setTimeout(() => { cancelGuidePanelAnimation(); done(); }, 280);
      }
      const enterGuide = (element, done) => animateGuidePanel(element, done, true);
      const leaveGuide = (element, done) => animateGuidePanel(element, done, false);
      watch(guideVisible, visible => {
        if (visible) return;
        const bounds = playPage.value?.querySelector('.game-guide')?.getBoundingClientRect();
        if (bounds) guideLeaveStyle.value = {
          position: 'fixed', left: `${bounds.left}px`, top: `${bounds.top}px`,
          width: `${bounds.width}px`, margin: '0', pointerEvents: 'none', zIndex: 2
        };
      }, { flush: 'sync' });
      function cancelGuideLayoutAnimation() {
        guideLayoutVersion++;
        clearTimeout(guideLayoutTimer);
        guideLayoutAnimation?.cancel(); guideLayoutAnimation = null;
      }
      async function toggleGuide() {
        updateGuidePosition();
        rememberAnimationViewport();
        cancelExpandedAnimation();
        const area = activePlayPage()?.querySelector('.game-area');
        const before = area?.getBoundingClientRect();
        cancelGuideLayoutAnimation();
        const version = guideLayoutVersion;
        guideVisible.value = !guideVisible.value;
        rememberGameView();
        await nextTick();
        if (version !== guideLayoutVersion || !area?.isConnected || !before || expanded.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !area.animate) return;
        const after = area.getBoundingClientRect();
        const dx = before.left - after.left, dy = before.top - after.top;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
        guideLayoutAnimation = area.animate([
          { transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }
        ], { duration: 280, easing: 'cubic-bezier(.22,.61,.36,1)' });
        guideLayoutTimer = setTimeout(() => {
          if (version === guideLayoutVersion) cancelGuideLayoutAnimation();
        }, 280);
      }
      let previousGuideVisible = true, expandedObserver;
      const gameViews = Object.create(null);
      let viewReady = false;
      try {
        const saved = JSON.parse(localStorage.getItem(VIEWS_KEY));
        for (const game of games) {
          const view = saved?.[game.id];
          if (view && typeof view.expanded === 'boolean' && typeof view.guideVisible === 'boolean' && typeof view.previousGuideVisible === 'boolean') {
            gameViews[game.id] = { expanded: view.expanded, guideVisible: view.guideVisible, previousGuideVisible: view.previousGuideVisible };
          }
        }
      } catch { /* Invalid or unavailable settings use the default view. */ }
      function rememberGameView() {
        if (!viewReady || page.value === 'menu') return;
        gameViews[activeGame.value] = { expanded: expanded.value, guideVisible: guideVisible.value, previousGuideVisible };
        try { localStorage.setItem(VIEWS_KEY, JSON.stringify(gameViews)); } catch { /* Keep view settings for the current page session. */ }
      }
      function sizeUnifiedBoard(main) {
        const layout=main.querySelector('.unified-game-layout'),area=main.querySelector('.unified-game-area');
        const board=area?.querySelector('.sudoku-board,.kakuro-board,.mahjong-board,.reversi-board');
        if(!layout||!area||!board)return;
        const number=value=>parseFloat(value)||0,style=getComputedStyle(main);
        const children=[...main.children].filter(child=>getComputedStyle(child).display!=='none');
        const otherHeight=children.filter(child=>child!==layout).reduce((total,child)=>{const cs=getComputedStyle(child);return total+child.getBoundingClientRect().height+number(cs.marginTop)+number(cs.marginBottom);},0);
        const width=Math.max(1,main.clientWidth-number(style.paddingLeft)-number(style.paddingRight));
        const height=Math.max(1,main.clientHeight-number(style.paddingTop)-number(style.paddingBottom)-otherHeight-number(style.rowGap)*Math.max(0,children.length-1));
        const ratio=getComputedStyle(board).aspectRatio.split('/').map(number),aspect=ratio[0]/(ratio[1]||1)||1;
        let boardWidth,areaWidth,sidebar=0;
        if(window.innerWidth>window.innerHeight){
          sidebar=Math.max(180,Math.min(280,width*.25));
          boardWidth=Math.max(1,Math.floor(Math.min(width-sidebar-16,height*aspect)));areaWidth=boardWidth+sidebar+16;
        }else{
          const reserved=[...area.children].filter(child=>!child.classList.contains('unified-board-wrap')).reduce((total,child)=>{const cs=getComputedStyle(child);return cs.display==='none'?total:total+child.getBoundingClientRect().height+number(cs.marginTop)+number(cs.marginBottom);},0);
          boardWidth=Math.max(1,Math.floor(Math.min(width,(height-reserved-24)*aspect)));areaWidth=width;
        }
        for(const [key,value]of Object.entries({'--unified-board-width':boardWidth,'--unified-area-width':areaWidth,'--unified-area-height':height,'--unified-sidebar-width':sidebar})){
          const next=Math.round(value)+'px';if(main.style.getPropertyValue(key)!==next)main.style.setProperty(key,next);
        }
      }
      function sizeExpandedBoard() {
        const main = activePlayPage();
        if (!expanded.value || !main) return;
        if (page.value !== 'game') { sizeUnifiedBoard(main); return; }
        const area = main.querySelector('.game-area');
        const topbar = main.querySelector('.play-topbar');
        if (!area || !topbar) return;
        const style = getComputedStyle(main);
        const number = value => parseFloat(value) || 0;
        const otherHeight = Array.from(area.children).filter(child => !child.classList.contains('board-wrap')).reduce((total, child) => {
          const childStyle = getComputedStyle(child);
          return childStyle.display === 'none' ? total : total + child.getBoundingClientRect().height + number(childStyle.marginTop) + number(childStyle.marginBottom);
        }, 0);
        const width = main.clientWidth - number(style.paddingLeft) - number(style.paddingRight);
        const height = main.clientHeight - number(style.paddingTop) - number(style.paddingBottom) - topbar.getBoundingClientRect().height - number(style.rowGap) - otherHeight;
        expandedBoardSize.value = Math.max(1, Math.floor(Math.min(width, height)));
      }
      async function toggleExpanded() {
        rememberAnimationViewport();
        const main = activePlayPage();
        const boardWrap = main?.querySelector('.board-wrap,.unified-board-wrap');
        const before = boardWrap?.getBoundingClientRect();
        cancelExpandedAnimation();
        const version = expandedAnimationVersion;
        cancelGuideLayoutAnimation();
        if (page.value === 'game') { stopAnimation(); if (!overlay.value) checkEnd(); }
        expanded.value = !expanded.value;
        if (expanded.value) { previousGuideVisible = guideVisible.value; guideVisible.value = false; }
        else guideVisible.value = previousGuideVisible;
        rememberGameView();
        // Let responsive dimensions settle before inverting the new board position.
        for (let step = 0; step < 3; step++) {
          await nextTick();
          if (version !== expandedAnimationVersion) return;
          sizeExpandedBoard();
        }
        await nextTick();
        if (version !== expandedAnimationVersion || !boardWrap?.isConnected) return;
        updateGuidePosition();
        if (before && boardWrap.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const after = boardWrap.getBoundingClientRect();
          if (before.width > 0 && after.width > 0) {
            const scale = before.width / after.width;
            expandedAnimations.push(boardWrap.animate([
              { transformOrigin: '0 0', transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${scale})` },
              { transformOrigin: '0 0', transform: 'translate(0, 0) scale(1)' }
            ], { duration: 280, easing: 'cubic-bezier(.22,.61,.36,1)' }));
            const heading = main.querySelector('.game-heading,.unified-heading');
            if (heading) expandedAnimations.push(heading.animate([
              { opacity: 0.45, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }
            ], { duration: 280, easing: 'ease-out' }));
            expandedAnimationTimer = setTimeout(() => {
              if (version === expandedAnimationVersion) cancelExpandedAnimation();
            }, 280);
          }
        }
        focusBoard();
      }
      watch([expanded, isSpeedy, language, page, activeGame], async () => {
        document.getElementById('app').classList.toggle('expanded-mode', expanded.value);
        await nextTick();
        expandedObserver?.disconnect();
        if (!expanded.value || !activePlayPage() || !expandedObserver) return;
        const main = activePlayPage();
        expandedObserver.observe(main);
        const observed=page.value === 'game' ? '.play-topbar, .game-area > :not(.board-wrap)' : '.play-topbar,.unified-preferences,.unified-heading,.unified-controls,.unified-board-wrap';
        main.querySelectorAll(observed).forEach(element => expandedObserver.observe(element));
        sizeExpandedBoard();
      }, { flush: 'post' });
      const sound = createArcadeAudio();
      const soundEnabled = ref(false);
      const audioAvailable = Boolean(window.AudioContext || window.webkitAudioContext);
      try { soundEnabled.value = audioAvailable && localStorage.getItem(SOUND_KEY) === 'true'; }
      catch { /* Sound remains off when no preference can be read. */ }
      async function toggleSound() {
        soundEnabled.value = !soundEnabled.value;
        try { localStorage.setItem(SOUND_KEY, String(soundEnabled.value)); } catch { /* Retain the choice for the current page session. */ }
        await sound.setEnabled(soundEnabled.value);
      }
      function onSoundInteraction(event) {
        if (soundEnabled.value && !event.repeat) sound.setEnabled(true);
      }
      function onVisibilityChange() { if (document.hidden) sound.stop(); }
      const score = ref(0), best = ref(0), moves = ref(0);
      const won = ref(false), continued = ref(false), previous = ref(null);
      const spawned = ref(-1), overlay = ref(null), announcement = ref('');
      const animating = ref(false), motionTiles = ref([]), merged = ref([]), motionLayer = ref(null);
      const MOVE_DURATION = 160;
      let activeAnimations = [], animationTimer = null, animationId = 0, queuedDirection = null, resizeObserver;
      let animationBoardSize = null;
      const hasSavedGame = ref(false), storageAvailable = ref(true);
      const boardElement = ref(null), dialogPrimary = ref(null), pointerStart = ref(null);
      const overlayTitle = computed(() => overlay.value ? t(`dialog.${overlay.value}.title`) : '');
      function snapshot() {
        return { board: board.value.slice(), score: score.value, moves: moves.value, won: won.value, continued: continued.value,
          ...(isSpeedy.value ? { remainingMs: speedyClock.remaining(), timeBudgetMs: timeBudgetMs.value, timerStarted: timerStarted.value } : {}) };
      }
      function syncSpeedyTime() {
        if (!isSpeedy.value) return;
        remainingMs.value = speedyClock.remaining();
        if (remainingMs.value <= 0 && page.value === 'game' && overlay.value !== 'timeout') {
          speedyClock.pause(); stopAnimation(); overlay.value = 'timeout';
          announcement.value = t('dialog.timeout.title'); persist();
        }
      }
      function pauseSpeedyTime() {
        if (!isSpeedy.value || !speedyClock.isRunning()) return;
        remainingMs.value = speedyClock.pause();
        persist();
      }
      function resumeSpeedyTime() {
        if (isSpeedy.value && timerStarted.value && page.value === 'game' && !overlay.value) {
          speedyClock.start(); syncSpeedyTime();
        }
      }
      function validState(state, size = boardSize.value) {
        return state && rules.validBoard(state.board, size) && state.board.filter(Boolean).length >= 2 &&
          Number.isSafeInteger(state.score) && state.score >= 0 && Number.isSafeInteger(state.moves) && state.moves >= 0 &&
          typeof state.won === 'boolean' && typeof state.continued === 'boolean' &&
          state.won === state.board.some(value => value >= 2048) && (!state.continued || state.won);
      }
      function persist() {
        gameStates.value[activeGame.value] = { ...snapshot(), previous: previous.value, best: best.value };
        try {
          localStorage.setItem(currentGame.value.saveKey, JSON.stringify({ ...snapshot(), previous: previous.value }));
          localStorage.setItem(currentGame.value.bestKey, String(best.value));
          hasSavedGame.value = moves.value > 0;
        } catch { storageAvailable.value = false; }
      }
      function restore(state) {
        board.value = state.board.slice(); score.value = state.score; moves.value = state.moves;
        won.value = state.won; continued.value = state.continued;
        if (isSpeedy.value) {
          timerStarted.value = typeof state.timerStarted === 'boolean' ? state.timerStarted : state.moves > 0;
          const storedTime = Number.isFinite(state.remainingMs) && state.remainingMs >= 0 ? state.remainingMs : 2000;
          speedyClock.reset(storedTime); remainingMs.value = storedTime;
          timeBudgetMs.value = Number.isFinite(state.timeBudgetMs) && state.timeBudgetMs >= storedTime && state.timeBudgetMs > 0 ? state.timeBudgetMs : Math.max(2000, storedTime);
        }
      }
      function refreshSudoku(summary) {
        let times = summary?.bestTimes;
        if (!times) { try { times = JSON.parse(localStorage.getItem('little-arcade.sudoku.best-times')); } catch {} }
        sudokuBestTimes.value = Object.fromEntries(['easy','medium','hard'].filter(level => Number.isSafeInteger(times?.[level]) && times[level] > 0).map(level => [level, times[level]]));
        if (summary) { gameStates.value.sudoku = summary; return; }
        let state = null, completed = 0;
        try { state = JSON.parse(localStorage.getItem('little-arcade.sudoku.v1')); completed = Number(localStorage.getItem('little-arcade.sudoku.completed')) || 0; } catch {}
        gameStates.value.sudoku = SudokuRules.validState(state) ? { score: state.values.filter(Boolean).length, best: completed, moves: state.values.filter((value, index) => value && !state.puzzle[index]).length } : { score: 0, best: completed, moves: 0 };
      }
      function refreshReversi(summary) {
        if(summary){gameStates.value.reversi=summary;return;}
        let saved;try{saved=JSON.parse(localStorage.getItem('little-arcade.reversi.v1'));}catch{}
        const valid=ReversiRules.validState(saved),board=valid?saved.board:ReversiRules.initial();
        gameStates.value.reversi={...ReversiRules.result(board),moves:valid?saved.history.length:0};
      }
      function refreshMahjong(summary) {
        if (summary) { gameStates.value.mahjong = summary; return; }
        let saved;
        try { saved = JSON.parse(localStorage.getItem('little-arcade.mahjong.v1')); } catch {}
        const valid = MahjongRules.validState(saved), count = valid ? saved.history.length : 0;
        const layout = MahjongRules.getLayout(valid ? saved.layout : 'classic',valid ? MahjongRules.rulesVersion(saved) : 2) || MahjongRules.getLayout();
        gameStates.value.mahjong = { layout:layout.id, score:count, remaining:layout.tiles.length-count*2, moves:count === layout.tiles.length/2 ? 0 : count };
      }
      function refreshKakuro(summary) {
        if (summary) { gameStates.value.kakuro = summary; return; }
        let saved;
        try { saved = JSON.parse(localStorage.getItem('little-arcade.kakuro.v1')); } catch {}
        const valid = KakuroRules.validState(saved), layout = KakuroRules.getLayout(valid ? saved.layout : 'classic') || KakuroRules.getLayout();
        const score = valid ? layout.cells.filter(cell => saved.values[cell]).length : 0;
        const errors = valid ? KakuroRules.conflicts(saved.sums,saved.values,layout.id).runs : new Set();
        gameStates.value.kakuro = { layout:layout.id,total:layout.cells.length,totalRuns:layout.runs.length,score,best:valid ? layout.runs.filter((run,i) => run.cells.every(cell => saved.values[cell]) && !errors.has(i)).length : 0,moves:valid && !KakuroRules.solved(saved.sums,saved.values,layout.id) ? score : 0 };
      }
      function sudokuEffect(effect) { sound[effect]?.(); }
      function activateGame(id) {
        activeGame.value = id;
        if (['sudoku','mahjong','kakuro','reversi'].includes(id)) return;
        const state = gameStates.value[id];
        best.value = state.best;
        previous.value = state.previous;
        spawned.value = -1;
        if (validState(state)) restore(state); else newGame();
      }
      function checkEnd() {
        overlay.value = isSpeedy.value && speedyClock.remaining() <= 0 ? 'timeout' : won.value && !continued.value ? 'won' : !rules.canMove(board.value) ? 'over' : null;
      }
      async function focusBoard() { await nextTick(); boardElement.value?.focus({ preventScroll: true }); }
      function stopAnimation() {
        sound.stop();
        animationId++;
        clearTimeout(animationTimer);
        activeAnimations.forEach(animation => animation.cancel());
        activeAnimations = [];
        animating.value = false;
        animationBoardSize = null;
        motionTiles.value = [];
        merged.value = [];
        spawned.value = -1;
        queuedDirection = null;
      }
      function finishAnimation(id, result, newIndex) {
        if (id !== animationId) return;
        const pending = queuedDirection;
        stopAnimation();
        spawned.value = newIndex;
        merged.value = result.merges;
        if (result.merges.length) sound.merge();
        checkEnd();
        // Commit the landing effect before starting another queued movement.
        if (pending && !overlay.value) nextTick(() => move(pending));
      }
      async function animateMove(result, newIndex) {
        const cells = boardElement.value?.children;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!cells || reducedMotion || !Element.prototype.animate) {
          if (result.merges.length) sound.merge();
          spawned.value = newIndex; merged.value = result.merges; checkEnd(); return;
        }
        const bounds = boardElement.value.getBoundingClientRect();
        animationBoardSize = { width: bounds.width, height: bounds.height };
        const positions = Array.from(cells, cell => cell.getBoundingClientRect());
        const id = ++animationId;
        motionTiles.value = result.movements.map(tile => {
          const from = positions[tile.from], to = positions[tile.to];
          return { ...tile, dx: to.left - from.left, dy: to.top - from.top, style: {
            left: `${from.left - bounds.left}px`, top: `${from.top - bounds.top}px`,
            width: `${from.width}px`, height: `${from.height}px`
          } };
        });
        animating.value = true;
        await nextTick();
        if (id !== animationId) return;
        activeAnimations = Array.from(motionLayer.value.children, (element, index) => {
          const tile = motionTiles.value[index];
          return element.animate([
            { transform: 'translate(0, 0)' },
            { transform: `translate(${tile.dx}px, ${tile.dy}px)` }
          ], { duration: MOVE_DURATION, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' });
        });
        // A timer also completes the move if the browser suspends animation frames.
        animationTimer = setTimeout(() => finishAnimation(id, result, newIndex), MOVE_DURATION);
      }
      function newGame() {
        stopAnimation();
        speedyClock.reset(); remainingMs.value = 2000; timeBudgetMs.value = 2000;
        timerStarted.value = false;
        board.value = rules.spawn(rules.spawn(Array(boardSize.value * boardSize.value).fill(0)).board).board;
        score.value = 0; moves.value = 0; won.value = false; continued.value = false;
        previous.value = null; overlay.value = null; spawned.value = -1;
        announcement.value = t('announcement.new');
        persist(); focusBoard();
        resumeSpeedyTime();
      }
      function requestNew() {
        syncSpeedyTime();
        stopAnimation();
        if (moves.value) overlay.value = 'restart'; else newGame();
      }
      function move(direction) {
        // Read tile coordinates only after a view transition has been settled.
        cancelExpandedAnimation();
        syncSpeedyTime();
        if (overlay.value || page.value !== 'game') return;
        if (animating.value) { queuedDirection = direction; return; }
        const result = rules.move(board.value, direction);
        if (!result.changed) { sound.blocked(); checkEnd(); return; }
        const beforeMove = snapshot();
        if (isSpeedy.value) {
          if (!speedyClock.reward()) { syncSpeedyTime(); return; }
          timerStarted.value = true;
          speedyClock.start();
          remainingMs.value = speedyClock.remaining();
          timeBudgetMs.value = Math.max(1000, remainingMs.value);
        }
        previous.value = beforeMove;
        sound.move();
        merged.value = []; spawned.value = -1;
        const next = rules.spawn(result.board);
        board.value = next.board;
        score.value += result.points; moves.value++;
        best.value = Math.max(best.value, score.value);
        won.value = board.value.some(value => value >= 2048);
        persist();
        animateMove(result, next.index);
        announcement.value = t('announcement.move', { count: format(moves.value), score: format(score.value) }) +
          (result.points ? ` ${plural('announcement.points', result.points)}` : '');
      }
      function undo() {
        syncSpeedyTime();
        if (overlay.value === 'timeout') return;
        if (!previous.value) return;
        const timeAfterUndo = isSpeedy.value ? Math.max(0, speedyClock.remaining() - 1000) : null;
        const wasTimerStarted = timerStarted.value;
        stopAnimation();
        restore(previous.value); previous.value = null; spawned.value = -1;
        if (isSpeedy.value) {
          timerStarted.value = wasTimerStarted;
          speedyClock.reset(timeAfterUndo); remainingMs.value = timeAfterUndo;
          timeBudgetMs.value = Math.max(1000, timeAfterUndo);
        }
        checkEnd(); persist(); announcement.value = t('announcement.undo'); focusBoard();
        resumeSpeedyTime();
      }
      function continueGame() { continued.value = true; checkEnd(); persist(); if (!overlay.value) focusBoard(); }
      function dismissOverlay() { if (overlay.value === 'restart') { overlay.value = null; focusBoard(); } }
      function trapDialogFocus(event) {
        const controls = Array.from(event.currentTarget.querySelectorAll('button, a[href]'));
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      const directions = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
      function onKey(event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing || event.defaultPrevented) return;
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
        onLanguageMenuKey(event);
        onPaletteMenuKey(event);
        if (event.defaultPrevented) return;
        const key = event.key.toLowerCase();
        if (key === 'l') {
          event.preventDefault();
          if (!event.repeat) {
            if (languageMenuOpen.value) closeLanguageMenu(true); else toggleLanguageMenu();
          }
          return;
        }
        if (key === 'z') {
          event.preventDefault();
          if (!event.repeat && audioAvailable) toggleSound();
          return;
        }
        if (page.value !== 'game') {
          if (page.value === 'menu') return;
          if (key === 'f') { event.preventDefault(); if (!event.repeat) toggleExpanded(); }
          else if (key === 'h') { event.preventDefault(); if (!event.repeat) toggleGuide(); }
          else if (key === 'escape' && expanded.value && !childDialogOpen.value) { event.preventDefault(); toggleExpanded(); }
          return;
        }
        if (key === 'h') {
          event.preventDefault();
          if (!event.repeat) toggleGuide();
          return;
        }
        if (key === 'f') {
          event.preventDefault();
          if (!event.repeat) toggleExpanded();
          return;
        }
        if (key === 'escape' && expanded.value && !overlay.value) {
          event.preventDefault(); toggleExpanded(); return;
        }
        if (key === 'n') {
          event.preventDefault();
          if (!event.repeat) {
            if (overlay.value === 'restart') newGame(); else requestNew();
          }
          return;
        }
        if (overlay.value === 'restart' && (key === 'enter' || key === 'backspace')) {
          event.preventDefault();
          if (!event.repeat) {
            if (key === 'enter') newGame(); else dismissOverlay();
          }
          return;
        }
        if (target?.closest('button, a')) return;
        const direction = directions[event.key] || directions[key];
        if (direction && !overlay.value) { event.preventDefault(); move(direction); }
      }
      function onBoardKey(event) { onKey(event); }
      function onPointerDown(event) {
        const target = event.target;
        if (page.value !== 'game' || overlay.value || languageMenuOpen.value || paletteMenuOpen.value ||
            !event.isPrimary || event.button !== 0 || pointerStart.value ||
            target.closest('button, a, input, select, textarea, [role="dialog"], .game-guide, .global-controls')) return;
        if (event.pointerType === 'mouse' && !target.closest('.board')) return;
        pointerStart.value = { x: event.clientX, y: event.clientY, id: event.pointerId };
        // Capture the original target so a tap cannot be retargeted to a control.
        if (event.isTrusted) target.setPointerCapture(event.pointerId);
        focusBoard();
      }
      function onPointerCancel(event) {
        if (pointerStart.value?.id === event.pointerId) pointerStart.value = null;
      }
      function onPointerUp(event) {
        const start = pointerStart.value;
        if (!start || start.id !== event.pointerId) return;
        pointerStart.value = null;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        move(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
      }
      async function navigate() {
        cancelExpandedAnimation();
        cancelGuideLayoutAnimation();
        closeLanguageMenu();
        pauseSpeedyTime();
        closePaletteMenu();
        stopAnimation();
        const selectedGame = routeGame();
        rememberGameView();
        viewReady = false;
        page.value = ['sudoku','mahjong','kakuro','reversi'].includes(selectedGame?.id) ? selectedGame.id : selectedGame ? 'game' : 'menu';
        if (!selectedGame) expanded.value = false;
        if (selectedGame && selectedGame.id !== activeGame.value) activateGame(selectedGame.id);
        if (selectedGame) {
          const view = gameViews[selectedGame.id];
          expanded.value = view?.expanded ?? false;
          guideVisible.value = view?.guideVisible ?? true;
          previousGuideVisible = view?.previousGuideVisible ?? true;
        }
        pointerStart.value = null;
        if (page.value === 'game') checkEnd(); else overlay.value = null;
        await nextTick();
        window.scrollTo(0, 0);
        updateGuidePosition();
        viewReady = true;
        if (page.value === 'game') { if (overlay.value) dialogPrimary.value?.focus(); else focusBoard(); }
        else document.getElementById('menu-title')?.focus({ preventScroll: true });
        resumeSpeedyTime();
      }
      watch(overlay, value => { if (value) pauseSpeedyTime(); else resumeSpeedyTime(); }, { flush: 'sync' });
      watch(overlay, async value => { if (value) { await nextTick(); dialogPrimary.value?.focus({ preventScroll: true }); } });
      onMounted(() => {
        loadCommitId();
        for (const game of games) {
          if (game.id === 'sudoku') { refreshSudoku(); continue; }
          if (game.id === 'mahjong') { refreshMahjong(); continue; }
          if (game.id === 'kakuro') { refreshKakuro(); continue; }
          if (game.id === 'reversi') { refreshReversi(); continue; }
          let saved = null, record = 0;
          try {
            const storedBest = Number(game.id === 'classic' ? readStored(game.bestKey, translations.legacyStorageKeys.best) : localStorage.getItem(game.bestKey));
            if (Number.isSafeInteger(storedBest) && storedBest >= 0) record = storedBest;
            saved = JSON.parse(game.id === 'classic' ? readStored(game.saveKey, translations.legacyStorageKeys.save) : localStorage.getItem(game.saveKey));
          } catch { storageAvailable.value = false; }
          gameStates.value[game.id] = validState(saved, game.size)
            ? { ...saved, best: Math.max(record, saved.score), previous: validState(saved.previous, game.size) ? saved.previous : null }
            : { best: record, previous: null, score: 0, moves: 0 };
        }
        activateGame(activeGame.value);
        expandedObserver = new ResizeObserver(sizeExpandedBoard);
        window.addEventListener('resize', sizeExpandedBoard);
        window.addEventListener('resize', onAnimationViewportResize);
        window.visualViewport?.addEventListener('resize', sizeExpandedBoard);
        window.visualViewport?.addEventListener('resize', onAnimationViewportResize);
        window.addEventListener('hashchange', navigate);
        window.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onLanguageOutside);
        document.addEventListener('pointerdown', onSoundInteraction, true);
        document.addEventListener('keydown', onSoundInteraction, true);
        document.addEventListener('keydown', onLanguageMenuKey);
        document.addEventListener('scroll', updateGuidePosition, { passive: true });
        document.addEventListener('visibilitychange', onVisibilityChange);
        navigate();
        clockInterval = setInterval(syncSpeedyTime, 25);
        window.addEventListener('pagehide', pauseSpeedyTime);
        window.addEventListener('pageshow', resumeSpeedyTime);
        // Fixed pixel trajectories are discarded if the responsive layout changes.
        resizeObserver = new ResizeObserver(() => {
          const bounds = boardElement.value?.getBoundingClientRect();
          if (animating.value && animationBoardSize && (!bounds ||
            Math.abs(bounds.width - animationBoardSize.width) > 0.5 ||
            Math.abs(bounds.height - animationBoardSize.height) > 0.5)) {
            stopAnimation(); checkEnd();
          }
        });
        watch(boardElement, element => {
          resizeObserver.disconnect();
          if (element) resizeObserver.observe(element);
        }, { flush: 'post', immediate: true });
      });
      onUnmounted(() => {
        cancelOptionsMenuAnimation();
        cancelExpandedAnimation();
        cancelGuidePanelAnimation();
        cancelGuideLayoutAnimation();
        pauseSpeedyTime(); clearInterval(clockInterval);
        window.removeEventListener('pagehide', pauseSpeedyTime);
        window.removeEventListener('pageshow', resumeSpeedyTime);
        stopAnimation(); resizeObserver?.disconnect();
        sound.dispose();
        expandedObserver?.disconnect();
        window.removeEventListener('resize', sizeExpandedBoard);
        window.removeEventListener('resize', onAnimationViewportResize);
        window.visualViewport?.removeEventListener('resize', sizeExpandedBoard);
        window.visualViewport?.removeEventListener('resize', onAnimationViewportResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        document.removeEventListener('pointerdown', onLanguageOutside);
        document.removeEventListener('pointerdown', onSoundInteraction, true);
        document.removeEventListener('keydown', onSoundInteraction, true);
        document.removeEventListener('keydown', onLanguageMenuKey);
        document.removeEventListener('scroll', updateGuidePosition);
        window.removeEventListener('hashchange', navigate); window.removeEventListener('keydown', onKey);
      });
      function tileClass(value) { return value ? `tile-${Math.min(value, 2048)}` : 'tile-empty'; }
      return { childDialogOpen, kakuroCells: KakuroRules.cells, refreshKakuro, refreshMahjong, sudokuBestTimes, formatDuration, refreshSudoku, sudokuEffect, boardSize, appVersion, appCommit, palettes, palette, paletteMenuOpen, palettePicker, paletteMenuButton, togglePaletteMenu, setPalette, onPalettePickerBlur, enterOptionsMenu, leaveOptionsMenu, cancelOptionsMenuAnimation, guidePanelTop, enterGuide, leaveGuide, cancelGuidePanelAnimation, toggleGuide, guideLeaveStyle, languageMenuOpen, languagePicker, languageMenuButton, toggleLanguageMenu, onLanguagePickerBlur, shortcutTitle, expanded, expandedBoardSize, playPage, toggleExpanded, isSpeedy, remainingMs, timeBudgetMs, timeLabel, timeFraction, games, activeGame, gameStates, formatTile, guideVisible, soundEnabled, audioAvailable, toggleSound, language, languages, setLanguage, t, plural, page, board, score, best, moves, previous, spawned, animating, motionTiles, merged, motionLayer, overlay, overlayTitle, announcement, hasSavedGame,
        storageAvailable, boardElement, dialogPrimary, pointerStart, format, tileClass, move, undo, newGame,
        requestNew, continueGame, dismissOverlay, trapDialogFocus, onBoardKey, onPointerDown, onPointerUp, onPointerCancel };
    }
  }).mount('#app');
})();
