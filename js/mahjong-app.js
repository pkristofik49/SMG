/* Native SVG tile art keeps all three sets available offline without dependencies. */
(function (root) {
  'use strict';
  const { ref, computed, nextTick, watch, onMounted, onUnmounted } = Vue;
  const KEY = 'little-arcade.mahjong.v1', SET_KEY = 'little-arcade.mahjong.set';
  const art = {
    props:['type','set','formatTile'],
    computed: { rank() { return this.type%6+1; }, suit() { return Math.floor(this.type/6); } },
    template:`<svg class="mahjong-art" viewBox="0 0 60 78" aria-hidden="true" :class="'mahjong-suit-'+suit">
      <g v-if="set==='classic' && suit===0" fill="none" stroke="currentColor" stroke-width="3"><circle v-for="n in rank" :key="n" :cx="rank===1?30:18+((n-1)%2)*24" :cy="rank===1?31:16+Math.floor((n-1)/2)*17" r="6"/></g>
      <g v-else-if="set==='classic' && suit===1" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path v-for="n in rank" :key="n" :d="'M'+(rank===1?30:18+((n-1)%2)*24)+' '+(rank===1?20:10+Math.floor((n-1)/2)*19)+'v12'"/></g>
      <g v-else-if="set==='classic'" fill="currentColor"><text x="30" y="42" text-anchor="middle" font-size="34" font-weight="700">{{formatTile(rank)}}</text><path d="M16 49h28v3H16zm7 6h14v3H23z"/></g>
      <g v-else-if="set==='symbols'" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><circle v-if="rank===1" cx="30" cy="30" r="17"/><path v-else-if="rank===2" d="M30 10 51 49H9Z"/><path v-else-if="rank===3" d="M12 12h36v36H12Z"/><path v-else-if="rank===4" d="m30 7 22 23-22 23L8 30Z"/><path v-else-if="rank===5" d="m30 7 6 16 17 1-13 11 4 17-14-9-14 9 4-17L7 24l17-1Z"/><path v-else d="M22 9h16v13h13v16H38v13H22V38H9V22h13Z"/><path v-for="n in suit+1" :key="n" :d="'M'+(20+(n-1)*10)+' 58v5'"/></g>
      <g v-else fill="none" stroke="currentColor" stroke-width="2"><path d="M30 51v12m0-4c-17 0-17-12 0-4m0 1c17 0 17-12 0-4"/><ellipse v-for="n in rank+3" :key="n" cx="30" cy="18" rx="6" ry="13" :transform="'rotate('+n*360/(rank+3)+' 30 31)'"/><circle cx="30" cy="31" :r="4+suit*2" fill="currentColor"/></g>
      <text x="30" y="74" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">{{formatTile(suit+1)}} · {{formatTile(rank)}}</text>
    </svg>`
  };
  root.MahjongGame = {
    props:['t','formatTile'], emits:['change','effect'], components:{ MahjongArt:art },
    setup(props,{emit}) {
      const types=ref([]), history=ref([]), tileSet=ref('classic'), selected=ref(null), hinted=ref([]), help=ref(true), confirmNew=ref(false), primary=ref(null), gameBoard=ref(null), storageAvailable=ref(true), message=ref('');
      const removed=computed(()=>new Set(history.value.flat()));
      const tiles=computed(()=>MahjongRules.layout.filter(tile=>!removed.value.has(tile.id)));
      const pairs=computed(()=>MahjongRules.pairs(types.value,removed.value));
      const won=computed(()=>removed.value.size===MahjongRules.layout.length);
      const free=id=>MahjongRules.free(id,removed.value);
      function persist() {
        try { localStorage.setItem(KEY,JSON.stringify({types:types.value,history:history.value,set:tileSet.value})); localStorage.setItem(SET_KEY,tileSet.value); storageAvailable.value=true; } catch { storageAvailable.value=false; }
        emit('change',{score:history.value.length, moves:won.value?0:history.value.length, remaining:tiles.value.length});
      }
      function focusTile() { nextTick(()=>gameBoard.value?.querySelector('button:not(:disabled)')?.focus({preventScroll:true})); }
      function fresh() { types.value=MahjongRules.generate().types; history.value=[]; selected.value=null; hinted.value=[]; confirmNew.value=false; message.value=''; persist(); focusTile(); }
      let saved;
      try { saved=JSON.parse(localStorage.getItem(KEY)); const preferred=localStorage.getItem(SET_KEY); if(['classic','symbols','garden'].includes(preferred)) tileSet.value=preferred; } catch { storageAvailable.value=false; }
      if(MahjongRules.validState(saved)) { types.value=saved.types; history.value=saved.history; tileSet.value=saved.set; } else fresh();
      function pick(id) {
        if(confirmNew.value || won.value) return;
        if(!free(id)) { message.value='mahjong.blocked'; emit('effect','blocked'); return; }
        hinted.value=[]; message.value='';
        if(selected.value===id) { selected.value=null; return; }
        if(selected.value!==null && types.value[selected.value]===types.value[id]) {
          history.value.push([selected.value,id]); selected.value=null; emit('effect','merge'); persist(); focusTile();
        } else { if(selected.value!==null) message.value='mahjong.mismatch'; selected.value=id; emit('effect','move'); }
      }
      function undo() { if(!history.value.length || confirmNew.value) return; history.value.pop(); selected.value=null; hinted.value=[]; message.value=''; persist(); focusTile(); }
      function hint() { if(confirmNew.value || !pairs.value.length) return; selected.value=null; hinted.value=pairs.value[0]; message.value='mahjong.hintMessage'; nextTick(()=>gameBoard.value?.querySelector(`[data-tile="${hinted.value[0]}"]`)?.focus({preventScroll:true})); }
      function requestNew() { selected.value=null; confirmNew.value=true; }
      function cancelNew() { confirmNew.value=false; focusTile(); }
      function onKey(event) {
        if(event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.target.closest('input,select,textarea,[contenteditable="true"],.global-controls')) return;
        const key=event.key.toLowerCase();
        if(key==='n') { event.preventDefault(); if(!event.repeat) { if(confirmNew.value) fresh(); else requestNew(); } }
        else if(confirmNew.value && ['enter','escape','backspace'].includes(key)) { event.preventDefault(); if(!event.repeat) { if(key==='enter') fresh(); else cancelNew(); } }
        else if(!confirmNew.value && key==='h') { event.preventDefault(); if(!event.repeat) help.value=!help.value; }
      }
      function trap(event) {
        const buttons=[...event.currentTarget.querySelectorAll('button')];
        if(event.shiftKey && document.activeElement===buttons[0]) { event.preventDefault(); buttons[buttons.length-1].focus(); }
        else if(!event.shiftKey && document.activeElement===buttons[buttons.length-1]) { event.preventDefault(); buttons[0].focus(); }
      }
      watch(confirmNew,async value=>{ if(value) { await nextTick(); primary.value?.focus(); } });
      watch(tileSet,persist);
      onMounted(()=>{ persist(); window.addEventListener('keydown',onKey); focusTile(); });
      onUnmounted(()=>window.removeEventListener('keydown',onKey));
      return {types,history,tileSet,selected,hinted,help,confirmNew,primary,gameBoard,storageAvailable,message,tiles,pairs,won,free,fresh,pick,undo,hint,requestNew,cancelNew,trap};
    },
    template:`<main class="play-page mahjong-page">
      <div class="play-topbar"><a class="topbar-button icon-button" href="#/" :title="t('game.back')" :aria-label="t('game.back')">←</a><div class="topbar-actions"><button class="topbar-button icon-button" @click="requestNew" :title="t('game.new')+' (N)'" :aria-label="t('game.new')" aria-keyshortcuts="N">↻</button><button class="topbar-button icon-button" @click="help=!help" :title="t(help?'guide.hide':'guide.show')+' (H)'" :aria-label="t(help?'guide.hide':'guide.show')" :aria-pressed="help" aria-keyshortcuts="H"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/></svg></button></div></div>
      <div class="mahjong-heading"><h1>Mahjong</h1><div class="scores"><div><span>{{t('mahjong.remaining')}}</span><strong>{{formatTile(tiles.length)}}</strong></div><div><span>{{t('mahjong.pairs')}}</span><strong>{{formatTile(pairs.length)}}</strong></div></div></div>
      <label class="mahjong-set">{{t('mahjong.set')}}<select v-model="tileSet" :disabled="confirmNew"><option v-for="set in ['classic','symbols','garden']" :key="set" :value="set">{{t('mahjong.set.'+set)}}</option></select></label>
      <div class="mahjong-wrap">
        <div ref="gameBoard" class="mahjong-board" role="group" :aria-label="t('mahjong.board')" :inert="confirmNew">
          <button v-for="tile in tiles" :key="tile.id" class="mahjong-tile" :class="{ 'is-free':free(tile.id), 'is-selected':selected===tile.id, 'is-hinted':hinted.includes(tile.id) }" :data-tile="tile.id" :style="{left:(tile.x*12+tile.z*.8)+'%',top:(tile.y*15+tile.z*.9)+'%',zIndex:tile.z+1}" :disabled="!free(tile.id)||won" :aria-pressed="selected===tile.id" :aria-label="t('mahjong.tile',{value:formatTile(types[tile.id]+1)})" @click="pick(tile.id)"><mahjong-art :type="types[tile.id]" :set="tileSet" :format-tile="formatTile"/></button>
        </div>
        <div v-if="confirmNew" class="board-overlay mahjong-dialog" role="dialog" aria-modal="true" :aria-label="t('mahjong.restartTitle')" @keydown.tab="trap"><h2>{{t('mahjong.restartTitle')}}</h2><p>{{t('mahjong.restartText')}}</p><button ref="primary" class="primary-button" @click="fresh">{{t('dialog.start')}}</button><button class="text-button" @click="cancelNew">{{t('dialog.cancel')}}</button></div>
      </div>
      <p class="mahjong-status" role="status">{{t(won?'mahjong.won':!pairs.length?'mahjong.stuck':message||'mahjong.choose')}}</p>
      <div class="mahjong-actions"><button class="topbar-button" @click="hint" :disabled="!pairs.length||confirmNew">{{t('mahjong.hint')}}</button><button class="topbar-button" @click="undo" :disabled="!history.length||confirmNew">{{t('game.undo')}}</button><button v-if="won||!pairs.length" class="primary-button" @click="requestNew">{{t('game.new')}}</button></div>
      <aside v-if="help" class="mahjong-help"><h2>{{t('mahjong.helpTitle')}}</h2><p>{{t('mahjong.rules')}}</p><p>{{t('mahjong.setHelp')}}</p></aside><p v-if="!storageAvailable" class="save-note">{{t('storage.unavailable')}}</p>
    </main>`
  };
})(globalThis);