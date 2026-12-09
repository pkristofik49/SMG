/* Shared game controls use the same SVG icons, labels and shortcuts everywhere. */
(function(root){
  'use strict';
  root.GameToolbar={
    props:['t','expanded','guideVisible','guideId','newClass'],emits:['new-game','fullscreen','help'],
    template:`<div class="play-topbar">
      <a class="back-link topbar-button icon-button" href="#/" :aria-label="t('game.back')" :title="t('game.back')"><svg class="back-arrow" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></a>
      <div class="topbar-actions">
        <button type="button" class="new-game-button topbar-button icon-button" :class="newClass" aria-keyshortcuts="N" :aria-label="t('game.new')" :title="t('game.new')+' (N)'" @click="$emit('new-game')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.4 6M20 4v7h-7"/></svg></button>
        <button type="button" class="fullscreen-button topbar-button icon-button" aria-keyshortcuts="F" :aria-pressed="!!expanded" :aria-label="t(expanded?'view.restore':'view.expand')" :title="t(expanded?'view.restore':'view.expand')+' (F)'" @click="$emit('fullscreen')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-if="!expanded" d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><path v-else d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/></svg></button>
        <button type="button" class="guide-toggle topbar-button icon-button" aria-keyshortcuts="H" :aria-controls="guideId" :aria-expanded="!!guideVisible" :aria-label="t(guideVisible?'guide.hide':'guide.show')" :title="t(guideVisible?'guide.hide':'guide.show')+' (H)'" @click="$emit('help')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 3H20v19H6.5A2.5 2.5 0 0 1 4 19.5v-14A2.5 2.5 0 0 1 6.5 3Z"/><path d="M8 7h8M8 11h6M8 3v14"/></svg></button>
      </div>
    </div>`
  };
})(globalThis);