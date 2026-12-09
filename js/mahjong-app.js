/* Native SVG tile art keeps all three sets available offline without dependencies. */
(function (root) {
  'use strict';
  const { ref, computed, nextTick, watch, onMounted, onUnmounted } = Vue;
  const KEY = 'little-arcade.mahjong.v1', SET_KEY = 'little-arcade.mahjong.set', LAYOUT_KEY = 'little-arcade.mahjong.layout';
  const art = {
    props:['type','set','formatTile'],
    computed: {
      rank() { return this.type<27?this.type%9+1:this.type<31?this.type-26:this.type<34?this.type-30:this.type<38?this.type-33:this.type-37; },
      suit() { return this.type<27?Math.floor(this.type/9):this.type<31?3:this.type<34?4:this.type<38?5:6; },
      positions() { return Array.from({length:this.rank},(_,n)=>this.rank>6?{x:14+n%3*16,y:14+Math.floor(n/3)*20}:{x:18+n%2*24,y:17+Math.floor(n/2)*18}); },
      numeral() {
        return [
          'M17 19H43',
          'M20 13H40M16 24H44',
          'M19 10H41M21 19H39M16 28H44',
          'M15 10H45V29H15ZM25 11V20L21 24M35 11V23H40',
          'M17 10H43M28 10L24 28M19 18H39V28M15 29H45',
          'M28 7L32 12M15 16H45M24 21L17 30M36 21L43 30',
          'M15 18H45M30 7V27Q30 31 43 29',
          'M25 10Q25 23 14 30M35 10Q35 23 46 30',
          'M17 16H40L37 29Q44 32 46 26M28 7Q28 24 17 31'
        ][this.rank-1];
      }
    },
    template:`<svg class="mahjong-art" viewBox="0 0 60 78" aria-hidden="true" :class="'mahjong-suit-'+suit">
      <g v-if="suit===5" class="mahjong-bonus mahjong-flower" stroke-linejoin="round">
        <path d="M30 43v20m0-7c-16 0-17-13-3-7m4 10c13 0 17-11 3-8" fill="#74a37a" stroke="#286747" stroke-width="1.7"/>
        <g v-if="rank===4" fill="#368759" stroke="#1c6544" stroke-width="1.6"><path d="M30 43V12M25 20h10M25 31h10" fill="none" stroke-width="3"/><path d="M28 25Q9 9 14 27Q18 34 28 33M32 32Q53 13 47 34Q43 41 32 40"/></g>
        <g v-else :fill="rank===1?'#e6a3b2':rank===2?'#b4a1d1':'#e9c35e'" :stroke="rank===1?'#a93053':rank===2?'#735091':'#a47b28'" stroke-width="1.3"><ellipse v-for="n in rank===1?5:rank===2?3:12" :key="n" cx="30" :cy="rank===3?21:20" :rx="rank===3?3:6" :ry="rank===3?12:11" :transform="'rotate('+n*360/(rank===1?5:rank===2?3:12)+' 30 31)'"/><circle cx="30" cy="31" r="4" fill="#f2d164"/></g>
      </g>
      <g v-else-if="suit===6" class="mahjong-bonus mahjong-season" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g v-if="rank===1"><path d="M21 60Q36 41 29 13M28 33 14 25M31 43 45 30" stroke="#397149"/><g v-for="(p,n) in [{x:29,y:16},{x:14,y:25},{x:45,y:30}]" :key="n" :transform="'translate('+p.x+' '+p.y+')'" fill="#efb6c4" stroke="#b24165"><circle v-for="i in 5" :key="i" cx="0" cy="-4" r="3" :transform="'rotate('+i*72+')'"/><circle r="2" fill="#eac55f"/></g></g>
        <g v-else-if="rank===2" stroke="#c79825"><circle cx="30" cy="32" r="12" fill="#efcb58"/><path v-for="n in 8" :key="n" d="M30 10V5" :transform="'rotate('+n*45+' 30 32)'"/></g>
        <g v-else-if="rank===3" stroke="#a7542a"><path d="M30 9 35 23 44 17 41 30 52 33 40 42 43 51 31 48 19 53 21 43 9 34 21 30 18 18 26 23Z" fill="#d68b3c"/><path d="M30 23V62M30 40 21 34M30 44 39 36"/></g>
        <g v-else stroke="#367d9e"><path v-for="n in 6" :key="n" d="M30 32V9M30 18 23 12M30 18 37 12M30 26 23 20M30 26 37 20" :transform="'rotate('+n*60+' 30 32)'"/></g>
      </g>
      <g v-else-if="suit===3" class="mahjong-wind" fill="none" stroke="#294d83" stroke-width="2" stroke-linejoin="round"><circle cx="30" cy="32" r="19" stroke-width="1"/><path d="M30 9 38 38 30 33 22 38Z" fill="#294d83" :transform="'rotate('+[90,180,270,0][rank-1]+' 30 32)'"/><path d="M30 52v4M7 32h4M49 32h4" stroke-width="1"/></g>
      <g v-else-if="suit===4" class="mahjong-dragon" fill="none" :stroke="rank===1?'#b42c37':rank===2?'#1c7549':'#305c91'" stroke-width="3" stroke-linejoin="round"><path v-if="rank===1" d="M30 8V62M13 21H47V46H13Z"/><path v-else-if="rank===2" d="M13 12H28L20 26 10 32M36 10 28 22 43 32M12 37H26L22 48H11M17 48V61H28M35 35H49L42 49 32 61M34 47 49 61"/><g v-else><rect x="12" y="10" width="36" height="50" rx="3"/><rect x="17" y="15" width="26" height="40" rx="2" stroke-width="1"/></g></g>
      <g v-else-if="set==='classic' && suit===0">
        <g v-if="rank===1" class="mahjong-ink-green" fill="none" stroke="currentColor"><circle cx="30" cy="32" r="18" stroke-width="2.5"/><circle cx="30" cy="32" r="13" stroke-width="1.5"/><circle cx="30" cy="32" r="8" stroke-width="3"/><circle cx="30" cy="32" r="3" fill="currentColor"/><circle v-for="n in 8" :key="n" cx="30" cy="17" r="1.5" fill="currentColor" :transform="'rotate('+n*45+' 30 32)'"/></g>
        <g v-else v-for="(p,n) in positions" :key="n" :class="n%3===2?'mahjong-ink-red':n%3===0?'mahjong-ink-blue':'mahjong-ink-green'" :transform="'translate('+p.x+' '+p.y+')'" fill="none" stroke="currentColor"><circle :r="rank>6?6:7" stroke-width="2"/><circle r="3.8" stroke-width="1.6"/><circle r="1.3" fill="currentColor"/></g>
      </g>
      <g v-else-if="set==='classic' && suit===1">
        <g v-if="rank===1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 49C8 36 15 24 31 27L39 18 45 22 39 27C43 44 31 51 18 50Z" fill="#287c58" stroke="#145a3c" stroke-width="1.5"/><path d="M19 45C18 33 25 29 32 32L29 43Z" fill="#f7edce"/><path d="m17 48-5 9m9-7-2 9M24 34l-2 9m7-8-3 10m8-12-4 11" fill="none" stroke="#244e86" stroke-width="2"/><path d="m44 21 7 3-9 2" fill="#b63034"/><circle cx="40" cy="21" r="1.2" fill="#fff"/><circle cx="40" cy="21" r=".6" fill="#202d3d"/><path d="M13 44 9 36m7 4L12 29m9 8-3-12" stroke="#32734b" stroke-width="2.5"/></g>
        <g v-else v-for="(p,n) in positions" :key="n" :transform="'translate('+p.x+' '+(p.y-7)+')'" stroke-linecap="round"><path d="M0 0v13" stroke="#1c6544" stroke-width="5"/><path d="M-1 1v10" stroke="#60a570" stroke-width="1.4"/><path d="M-4 0h8M-4 7h8M-4 14h8" :stroke="n===2?'#ae3338':'#1c6544'" stroke-width="2"/></g>
      </g>
      <g v-else-if="set==='classic'" fill="none" stroke-linecap="square" stroke-linejoin="round"><path :d="numeral" stroke="#233e73" stroke-width="2.8"/><path d="M15 38h30m-21-3v7m12-7v7M18 45h24v13H18Zm3 6h18m-9-6v15M15 63h30m-29-3-2 10m31-10 2 10M30 59v10m-9-2 18-2" stroke="#b42c37" stroke-width="2.2"/></g>
      <g v-else-if="set==='symbols'" fill="currentColor" fill-opacity=".10" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"><circle v-if="rank===1" cx="30" cy="31" r="18"/><path v-else-if="rank===2" d="M30 10 51 49H9Z"/><path v-else-if="rank===3" d="M12 12h36v36H12Z"/><path v-else-if="rank===4" d="m30 7 22 23-22 23L8 30Z"/><path v-else-if="rank===5" d="m30 7 6 16 17 1-13 11 4 17-14-9-14 9 4-17L7 24l17-1Z"/><path v-else d="M22 9h16v13h13v16H38v13H22V38H9V22h13Z"/><circle cx="30" cy="31" r="4" stroke-width="1.5"/><path v-for="n in suit+1" :key="n" :d="'M'+(20+(n-1)*10)+' 58v5'" stroke-width="2"/></g>
      <g v-else stroke-linejoin="round"><path d="M30 48v16m0-7c-15 0-19-13-3-8Zm1 3c15 0 19-13 3-8Z" fill="#74a37a" stroke="#286747" stroke-width="1.5"/><ellipse v-for="n in rank+3" :key="n" cx="30" cy="20" rx="6" ry="13" :transform="'rotate('+n*360/(rank+3)+' 30 32)'" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.7"/><circle cx="30" cy="32" :r="4+suit*2" fill="#e2b64b" stroke="#987431" stroke-width="1.4"/><circle cx="28" cy="30" r="1.5" fill="#fff2bd"/></g>
      <text class="mahjong-tile-code" x="30" y="75" text-anchor="middle" font-size="7" font-weight="600" fill="#526358">{{formatTile(suit+1)}} · {{formatTile(rank)}}</text>
    </svg>`
  };
  root.MahjongArt = art;
  // All faces share the same extrusion vector: ten units right, eighteen down.
  // Rounded cross-sections roll the face into the sides along a quarter circle.
  // Geometry is shared by all tiles; only the gradient IDs are instance-specific.
  const frameLayers = Array.from({length:61}, (_, index) => {
    const depth = 1 - index / 60;
    const curved = depth <= 5 / 18;
    const blend = curved ? Math.sqrt(1 - Math.pow(1 - depth * 18 / 5, 2)) : 1;
    const inset = curved ? 5 * (1 - blend) : 0;
    return {
      x:10 * depth + inset, y:18 * depth + inset,
      width:90 - 2 * inset, height:122 - 2 * inset, radius:12 - inset,
      curved, band:depth > .5 ? 'green' : 'ivory',
      shade:'color-mix(in srgb, var(--mahjong-face) ' + ((1 - blend) * 100) + '%, #c4bb9b)'
    };
  });
  const tileFrame = {
    setup() { return { id:'mahjong-frame-' + Vue.useId(), layers:frameLayers }; },
    template:`<svg class="mahjong-tile-frame" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient :id="id+'-ivory'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"><stop stop-color="#d7cfaf"/><stop offset=".8" stop-color="#d0c8aa"/><stop offset="1" stop-color="#bcb69b"/></linearGradient>
        <linearGradient :id="id+'-green'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"><stop stop-color="#397653"/><stop offset=".8" stop-color="#34714e"/><stop offset="1" stop-color="#20543b"/></linearGradient>
      </defs>
      <rect class="mahjong-base" x="10" y="18" width="90" height="122" rx="12"/>
      <rect v-for="(layer,index) in layers" :key="index" :x="layer.x" :y="layer.y" :width="layer.width" :height="layer.height" :rx="layer.radius" :fill="layer.curved ? layer.shade : 'url(#'+id+'-'+layer.band+')'"/>
      <rect class="mahjong-face" x="5" y="5" width="80" height="112" rx="7"/>
    </svg>`
  };
  root.MahjongTileFrame = tileFrame;
  root.MahjongGame = {
    props:['t','formatTile','expanded','guideVisible','guideTop'], emits:['change','effect','toggle-expanded','toggle-help','dialog-change'], components:{ GameToolbar, MahjongArt:art, MahjongTileFrame:tileFrame },
    setup(props,{emit}) {
      const types=ref([]), history=ref([]), tileSet=ref('classic'), rulesVersion=ref(2), selected=ref(null), hinted=ref([]), help=computed(()=>props.guideVisible!==false), confirmNew=ref(false), primary=ref(null), gameBoard=ref(null), storageAvailable=ref(true), message=ref('');
      watch(confirmNew,value=>emit('dialog-change',value),{immediate:true,flush:'sync'});
      const layoutId=ref('classic'),nextLayout=ref('classic'),layouts=MahjongRules.layouts;
      const boardKey=ref(0);
      const tileRemovals=new Map();
      const activeLayout=computed(()=>MahjongRules.getLayout(layoutId.value,rulesVersion.value));
      const geometry=computed(()=>{
        const positions=activeLayout.value.tiles.map(tile=>({x:tile.x*108-tile.z*10,y:tile.y*147-tile.z*18}));
        const minX=Math.min(...positions.map(p=>p.x)),minY=Math.min(...positions.map(p=>p.y));
        return {minX,minY,width:Math.max(...positions.map(p=>p.x+100))-minX+28,height:Math.max(...positions.map(p=>p.y+140))-minY+28};
      });
      const removed=computed(()=>new Set(history.value.flat()));
      const tiles=computed(()=>activeLayout.value.tiles.filter(tile=>!removed.value.has(tile.id)));
      const pairs=computed(()=>MahjongRules.pairs(types.value,removed.value,layoutId.value,rulesVersion.value));
      const won=computed(()=>removed.value.size===activeLayout.value.tiles.length);
      const free=id=>MahjongRules.free(id,removed.value,layoutId.value,rulesVersion.value);
      function tileStyle(tile) {
        const bounds=geometry.value;
        // Fit the complete layout without changing the shared SVG projection.
        return {
          width:(100/bounds.width*100)+'%',height:(140/bounds.height*100)+'%',
          left:((tile.x*108-tile.z*10-bounds.minX+14)/bounds.width*100)+'%',
          top:((tile.y*147-tile.z*18-bounds.minY+14)/bounds.height*100)+'%',
          zIndex:tile.z*10000+tile.y*100+tile.x+1
        };
      }
      function persist() {
        try { localStorage.setItem(KEY,JSON.stringify({rulesVersion:rulesVersion.value,layout:layoutId.value,types:types.value,history:history.value,set:tileSet.value})); localStorage.setItem(SET_KEY,tileSet.value); localStorage.setItem(LAYOUT_KEY,layoutId.value); storageAvailable.value=true; } catch { storageAvailable.value=false; }
        emit('change',{layout:layoutId.value,score:history.value.length, moves:won.value?0:history.value.length, remaining:tiles.value.length});
      }
      function focusTile() { nextTick(()=>gameBoard.value?.querySelector('button:not(:disabled)')?.focus({preventScroll:true})); }
      function fresh() { for(const removal of tileRemovals.values())removal.finish(); boardKey.value++; layoutId.value=nextLayout.value; const deal=MahjongRules.generate(Math.random,layoutId.value); types.value=deal.types; rulesVersion.value=deal.rulesVersion; history.value=[]; selected.value=null; hinted.value=[]; confirmNew.value=false; message.value=''; persist(); focusTile(); }
      function beforeTileLeave(element) {
        element.disabled=true;
        element.inert=true;
        element.setAttribute('aria-hidden','true');
        element.classList.add('mahjong-match-leave-active');
      }
      function leaveTile(element,done) {
        if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!element.animate) { done(); return; }
        const animation=element.animate([
          {opacity:1,transform:'scale(1)'},
          {opacity:0,transform:'translateY(-6%) scale(.78)'}
        ],{duration:220,easing:'ease-out',fill:'forwards'});
        let finished=false;
        const cleanup=()=>{finished=true;clearTimeout(timer);tileRemovals.delete(element);animation.cancel();};
        const finish=()=>{if(!finished){cleanup();done();}};
        // Keep cleanup deterministic when animation frames are throttled in a background tab.
        const timer=setTimeout(finish,220);
        tileRemovals.set(element,{finish,cancel:()=>{if(!finished)cleanup();}});
        animation.finished.then(finish,()=>{});
      }
      function cancelTileLeave(element) {
        tileRemovals.get(element)?.cancel();
        element.classList.remove('mahjong-match-leave-active');
        element.disabled=!free(Number(element.dataset.tile))||won.value;
        element.inert=false;
        element.removeAttribute('aria-hidden');
      }
      let saved;
      try { saved=JSON.parse(localStorage.getItem(KEY)); const preferred=localStorage.getItem(SET_KEY); if(['classic','symbols','garden'].includes(preferred)) tileSet.value=preferred; const preferredLayout=localStorage.getItem(LAYOUT_KEY); if(MahjongRules.getLayout(preferredLayout)) nextLayout.value=preferredLayout; } catch { storageAvailable.value=false; }
      if(MahjongRules.validState(saved)) { layoutId.value=saved.layout||'classic'; nextLayout.value=layoutId.value; types.value=saved.types; history.value=saved.history; tileSet.value=saved.set; rulesVersion.value=MahjongRules.rulesVersion(saved); } else fresh();
      const artworkType=type=>rulesVersion.value===1?Math.floor(type/6)*9+type%6:type;
      function pick(id) {
        if(confirmNew.value || won.value) return;
        if(!free(id)) { message.value='mahjong.blocked'; emit('effect','blocked'); return; }
        hinted.value=[]; message.value='';
        if(selected.value===id) { selected.value=null; return; }
        if(selected.value!==null && MahjongRules.matches(types.value[selected.value],types.value[id])) {
          history.value.push([selected.value,id]); selected.value=null; emit('effect','merge'); persist(); focusTile();
        } else { if(selected.value!==null) message.value='mahjong.mismatch'; selected.value=id; emit('effect','move'); }
      }
      function undo() { if(!history.value.length || confirmNew.value) return; history.value.pop(); selected.value=null; hinted.value=[]; message.value=''; persist(); focusTile(); }
      function hint() { if(confirmNew.value || !pairs.value.length) return; selected.value=null; hinted.value=pairs.value[0]; message.value='mahjong.hintMessage'; nextTick(()=>gameBoard.value?.querySelector(`[data-tile="${hinted.value[0]}"]`)?.focus({preventScroll:true})); }
      function requestNew() { nextLayout.value=layoutId.value; selected.value=null; confirmNew.value=true; }
      function requestLayout() { if(nextLayout.value!==layoutId.value) { selected.value=null; confirmNew.value=true; } }
      function cancelNew() { nextLayout.value=layoutId.value; confirmNew.value=false; focusTile(); }
      function onKey(event) {
        if(event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || !event.target.closest || event.target.closest('input,textarea,[contenteditable="true"],.global-controls')) return;
        const key=event.key.toLowerCase();
        if(event.target.closest('select')) { if(confirmNew.value && key==='escape') { event.preventDefault(); cancelNew(); } return; }
        if(key==='n') { event.preventDefault(); if(!event.repeat) { if(confirmNew.value) fresh(); else requestNew(); } }
        else if(confirmNew.value && ['enter','escape','backspace'].includes(key)) { event.preventDefault(); if(!event.repeat) { if(key==='enter') fresh(); else cancelNew(); } }
      }
      function trap(event) {
        const buttons=[...event.currentTarget.querySelectorAll('button,select')];
        if(event.shiftKey && document.activeElement===buttons[0]) { event.preventDefault(); buttons[buttons.length-1].focus(); }
        else if(!event.shiftKey && document.activeElement===buttons[buttons.length-1]) { event.preventDefault(); buttons[0].focus(); }
      }
      watch(confirmNew,async value=>{ if(value) { await nextTick(); primary.value?.focus(); } });
      watch(tileSet,persist);
      onMounted(()=>{ persist(); window.addEventListener('keydown',onKey); focusTile(); });
      onUnmounted(()=>{for(const removal of tileRemovals.values())removal.cancel();emit('dialog-change',false);window.removeEventListener('keydown',onKey);});
      return {layoutId,nextLayout,layouts,activeLayout,geometry,requestLayout,tileStyle,boardKey,beforeTileLeave,leaveTile,cancelTileLeave,types,history,tileSet,rulesVersion,artworkType,selected,hinted,help,confirmNew,primary,gameBoard,storageAvailable,message,tiles,pairs,won,free,fresh,pick,undo,hint,requestNew,cancelNew,trap};
    },
    template:`<main class="play-page mahjong-page unified-game-page" :style="{'--guide-top':(guideTop||76)+'px'}">
      <game-toolbar :t="t" :expanded="expanded" :guide-visible="help" guide-id="mahjong-help" new-class="" @new-game="requestNew" @fullscreen="$emit('toggle-expanded')" @help="$emit('toggle-help')"></game-toolbar>
      <div class="mahjong-preferences unified-preferences"><label class="mahjong-layout-select">{{t('mahjong.layout')}}<select v-model="nextLayout" :disabled="confirmNew" @change="requestLayout"><option v-for="option in layouts" :key="option.id" :value="option.id">{{t('mahjong.layout.'+option.id)}} · {{formatTile(option.tiles.length)}}</option></select></label><label class="mahjong-set">{{t('mahjong.set')}}<select v-model="tileSet" :disabled="confirmNew"><option v-for="set in ['classic','symbols','garden']" :key="set" :value="set">{{t('mahjong.set.'+set)}}</option></select></label></div>
      <p v-if="rulesVersion===1" class="save-note" role="status">{{t('mahjong.legacyRules')}}</p>
      <div class="unified-game-layout" :class="{'guide-hidden':!help}"><section class="game-area unified-game-area">      <div class="mahjong-heading unified-heading"><h1>Mahjong</h1><div class="scores"><div><span>{{t('mahjong.remaining')}}</span><strong>{{formatTile(tiles.length)}}</strong></div><div><span>{{t('mahjong.pairs')}}</span><strong>{{formatTile(pairs.length)}}</strong></div></div></div>
      <div ref="gameBoard" class="mahjong-wrap unified-board-wrap">
        <TransitionGroup :key="boardKey" tag="div" :css="false" class="mahjong-board" :style="{aspectRatio:geometry.width+'/'+geometry.height}" role="group" :aria-label="t('mahjong.board')+' · '+t('mahjong.layout.'+layoutId)" :inert="confirmNew" @before-leave="beforeTileLeave" @leave="leaveTile" @leave-cancelled="cancelTileLeave">
          <button v-for="tile in tiles" :key="tile.id" class="mahjong-tile" :class="{ 'is-free':free(tile.id), 'is-selected':selected===tile.id, 'is-hinted':hinted.includes(tile.id) }" :data-tile="tile.id" :style="tileStyle(tile)" :disabled="!free(tile.id)||won" :aria-pressed="selected===tile.id" :aria-label="t('mahjong.tile',{value:formatTile(types[tile.id]+1)})" @click="pick(tile.id)"><mahjong-tile-frame/><mahjong-art :type="artworkType(types[tile.id])" :set="tileSet" :format-tile="formatTile"/></button>
        </TransitionGroup>
        <div v-if="confirmNew" class="board-overlay mahjong-dialog" role="dialog" aria-modal="true" :aria-label="t('mahjong.restartTitle')" @keydown.tab="trap"><h2>{{t('mahjong.restartTitle')}}</h2><p>{{t('mahjong.restartText')}}</p><label class="mahjong-dialog-layout">{{t('mahjong.layout')}}<select v-model="nextLayout"><option v-for="option in layouts" :key="option.id" :value="option.id">{{t('mahjong.layout.'+option.id)}} · {{formatTile(option.tiles.length)}}</option></select></label><button ref="primary" class="primary-button" @click="fresh">{{t('dialog.start')}}</button><button class="text-button" @click="cancelNew">{{t('dialog.cancel')}}</button></div>
      </div>
      <div class="unified-controls"><p class="mahjong-status" role="status">{{t(won?'mahjong.won':!pairs.length?'mahjong.stuck':message||'mahjong.choose')}}</p>
      <div class="mahjong-actions"><button class="topbar-button" @click="hint" :disabled="!pairs.length||confirmNew">{{t('mahjong.hint')}}</button><button class="topbar-button" @click="undo" :disabled="!history.length||confirmNew">{{t('game.undo')}}</button><button v-if="won||!pairs.length" class="primary-button" @click="requestNew">{{t('game.new')}}</button></div>
      </div></section><Transition name="unified-guide"><aside v-show="help" id="mahjong-help" class="mahjong-help unified-guide" :inert="!help" :aria-hidden="!help"><button type="button" class="guide-close topbar-button icon-button" :aria-label="t('guide.hide')" :title="t('guide.hide')+' (H)'" @click="$emit('toggle-help')"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>{{t('mahjong.helpTitle')}}</h2><p>{{t('mahjong.rules',{count:formatTile(activeLayout.tiles.length),layers:formatTile(activeLayout.layers)})}}</p><p>{{t('mahjong.setHelp')}}</p><p>{{t('mahjong.layoutHelp')}}</p></aside></Transition><p v-if="!storageAvailable" class="save-note">{{t('storage.unavailable')}}</p>
      </div></main>`
  };
})(globalThis);
