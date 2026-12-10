/* Reversi shares the arcade toolbar, preferences and offline storage. */
(function(root){
  'use strict';
  const {ref,computed,watch,nextTick,onMounted,onUnmounted}=Vue,engine=ReversiRules,KEY='little-arcade.reversi.v1';
  root.ReversiGame={
    components:{GameToolbar},props:['t','formatTile','expanded','guideVisible','guideTop'],
    emits:['change','effect','toggle-expanded','toggle-help','dialog-change'],
    setup(props,{emit}){
      const board=ref(engine.initial()),turn=ref(1),mode=ref('computer'),nextMode=ref('computer'),history=ref([]),last=ref(null),passed=ref(0);
      const confirmNew=ref(false),victory=ref(false),focused=ref(19),boardElement=ref(null),primary=ref(null),storageAvailable=ref(true),visible=ref(!document.hidden);
      const flipped=ref([]),help=computed(()=>props.guideVisible!==false),outcome=computed(()=>engine.result(board.value)),legal=computed(()=>engine.moves(board.value,turn.value));
      const dialogOpen=computed(()=>confirmNew.value||victory.value),computerTurn=computed(()=>mode.value==='computer'&&turn.value===-1&&!outcome.value.over);
      let computerTimer=null,flipTimer=null,disposed=false;
      const playerName=player=>props.t(player===1?'reversi.black':'reversi.white');
      const status=computed(()=>outcome.value.over?props.t(outcome.value.winner===0?'reversi.draw':'reversi.winner',{player:playerName(outcome.value.winner)}):computerTurn.value?props.t('reversi.thinking'):passed.value?props.t('reversi.pass',{player:playerName(passed.value),next:playerName(turn.value)}):props.t('reversi.turn',{player:playerName(turn.value)}));
      function snapshot(){return {board:board.value.slice(),turn:turn.value,last:last.value,passed:passed.value};}
      function persist(){
        try{localStorage.setItem(KEY,JSON.stringify({...snapshot(),mode:mode.value,history:history.value}));storageAvailable.value=true;}catch{storageAvailable.value=false;}
        emit('change',{...outcome.value,moves:outcome.value.over?0:board.value.filter(Boolean).length-4});
      }
      function stopComputer(){clearTimeout(computerTimer);computerTimer=null;}
      function clearFlips(){clearTimeout(flipTimer);flipped.value=[];}
      function focusCell(cell){focused.value=cell;nextTick(()=>boardElement.value?.querySelector(`[data-cell="${cell}"]`)?.focus({preventScroll:true}));}
      function apply(cell){
        const next=engine.play(board.value,cell,turn.value);if(!next)return false;
        history.value.push(snapshot());board.value=next.board;turn.value=next.turn;last.value=cell;passed.value=next.passed;
        clearFlips();flipped.value=next.flipped;flipTimer=setTimeout(()=>{flipped.value=[];},280);
        if(next.over)victory.value=true;
        emit('effect','merge');persist();return true;
      }
      function schedule(){
        stopComputer();if(disposed||!visible.value||dialogOpen.value||!computerTurn.value)return;
        computerTimer=setTimeout(()=>{computerTimer=null;if(!disposed&&!dialogOpen.value&&visible.value&&computerTurn.value){const cell=engine.chooseMove(board.value,-1);if(cell!==null)apply(cell);}},320);
      }
      function pick(cell){if(dialogOpen.value||outcome.value.over||computerTurn.value)return;if(!apply(cell))emit('effect','blocked');}
      function fresh(){
        stopComputer();clearFlips();board.value=engine.initial();turn.value=1;mode.value=nextMode.value;history.value=[];last.value=null;passed.value=0;confirmNew.value=false;victory.value=false;persist();focusCell(19);
      }
      function requestNew(){nextMode.value=mode.value;confirmNew.value=true;}
      function requestMode(){if(nextMode.value!==mode.value)confirmNew.value=true;}
      function cancelDialog(){nextMode.value=mode.value;confirmNew.value=false;victory.value=false;focusCell(last.value??19);}
      function undo(){
        if(dialogOpen.value||!history.value.length)return;
        stopComputer();clearFlips();let previous;
        do{previous=history.value.pop();}while(mode.value==='computer'&&previous.turn!==1&&history.value.length);
        board.value=previous.board;turn.value=previous.turn;last.value=previous.last??null;passed.value=previous.passed||0;victory.value=false;persist();focusCell(last.value??19);
      }
      let saved;
      try{saved=JSON.parse(localStorage.getItem(KEY));}catch{storageAvailable.value=false;}
      if(engine.validState(saved)){board.value=saved.board;turn.value=saved.turn;mode.value=nextMode.value=saved.mode;history.value=saved.history;last.value=saved.last??null;passed.value=saved.passed||0;victory.value=engine.result(saved.board).over;}
      function cellLabel(cell){return props.t('reversi.cell',{row:props.formatTile(Math.floor(cell/8)+1),column:props.formatTile(cell%8+1),value:board.value[cell]?playerName(board.value[cell]):props.t(legal.value.includes(cell)?'reversi.legal':'reversi.empty')});}
      function boardKey(event){
        const delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[event.key];if(!delta)return;
        event.preventDefault();const row=Math.max(0,Math.min(7,Math.floor(focused.value/8)+delta[0])),column=Math.max(0,Math.min(7,focused.value%8+delta[1]));focusCell(row*8+column);
      }
      function key(event){
        if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||!event.target.closest||event.target.closest('input,textarea,[contenteditable="true"],.global-controls'))return;
        const name=event.key.toLowerCase();if(event.target.closest('select')&&name!=='escape')return;
        if(name==='n'){event.preventDefault();if(!event.repeat){if(confirmNew.value)fresh();else requestNew();}}
        else if(dialogOpen.value&&['enter','escape','backspace'].includes(name)){event.preventDefault();if(!event.repeat){if(name==='enter'&&confirmNew.value)fresh();else cancelDialog();}}
      }
      function trap(event){const buttons=[...event.currentTarget.querySelectorAll('button,select')];if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus();}else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus();}}
      function visibility(){visible.value=!document.hidden;}
      watch(dialogOpen,async value=>{emit('dialog-change',value);if(value){await nextTick();primary.value?.focus();}},{immediate:true,flush:'sync'});
      watch([board,turn,mode,dialogOpen,visible],schedule);
      onMounted(()=>{persist();schedule();window.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);});
      onUnmounted(()=>{disposed=true;stopComputer();clearTimeout(flipTimer);window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);emit('dialog-change',false);});
      return {board,turn,mode,nextMode,history,last,flipped,confirmNew,victory,focused,boardElement,primary,storageAvailable,help,outcome,legal,dialogOpen,computerTurn,status,playerName,cellLabel,pick,fresh,requestNew,requestMode,cancelDialog,undo,boardKey,trap};
    },
    template:`<main class="play-page reversi-page unified-game-page" :style="{'--guide-top':(guideTop||76)+'px'}">
      <game-toolbar :t="t" :expanded="expanded" :guide-visible="help" guide-id="reversi-help" @new-game="requestNew" @fullscreen="$emit('toggle-expanded')" @help="$emit('toggle-help')"/>
      <div class="reversi-preferences unified-preferences"><label>{{t('reversi.mode')}} <select v-model="nextMode" :disabled="dialogOpen" @change="requestMode"><option value="computer">{{t('reversi.computer')}}</option><option value="local">{{t('reversi.local')}}</option></select></label></div>
      <div class="unified-game-layout" :class="{'guide-hidden':!help}"><section class="game-area unified-game-area">
        <div class="reversi-heading unified-heading"><h1>Reversi</h1><div class="scores"><div :class="{'reversi-turn':turn===1&&!outcome.over}"><span><i class="reversi-score-disc black" aria-hidden="true"></i>{{t('reversi.black')}}</span><strong>{{formatTile(outcome.black)}}</strong></div><div :class="{'reversi-turn':turn===-1&&!outcome.over}"><span><i class="reversi-score-disc white" aria-hidden="true"></i>{{t('reversi.white')}}</span><strong>{{formatTile(outcome.white)}}</strong></div></div></div>
        <div class="reversi-wrap unified-board-wrap">
          <div ref="boardElement" class="reversi-board" role="group" :aria-label="t('reversi.board')" :inert="dialogOpen" @keydown="boardKey">
            <button v-for="(value,cell) in board" :key="cell" type="button" class="reversi-cell" :class="{'is-legal':legal.includes(cell)&&!computerTurn&&!outcome.over,'is-last':last===cell}" :data-cell="cell" :tabindex="focused===cell?0:-1" :aria-label="cellLabel(cell)" :aria-disabled="!legal.includes(cell)||computerTurn||outcome.over" @focus="focused=cell" @click="pick(cell)"><span v-if="value" class="reversi-disc" :class="[value===1?'black':'white',{'is-flipping':flipped.includes(cell)}]" aria-hidden="true"></span><span v-else-if="legal.includes(cell)&&!computerTurn&&!outcome.over" class="reversi-move-dot" aria-hidden="true"></span></button>
          </div>
          <div v-if="dialogOpen" class="board-overlay reversi-dialog" role="dialog" aria-modal="true" :aria-label="confirmNew?t('reversi.restartTitle'):status" @keydown.tab="trap"><h2>{{confirmNew?t('reversi.restartTitle'):status}}</h2><p>{{confirmNew?t('reversi.restartText'):t('reversi.finalScore',{black:formatTile(outcome.black),white:formatTile(outcome.white)})}}</p><label>{{t('reversi.mode')}} <select v-model="nextMode"><option value="computer">{{t('reversi.computer')}}</option><option value="local">{{t('reversi.local')}}</option></select></label><button ref="primary" class="primary-button" @click="fresh">{{t(confirmNew?'dialog.start':'game.new')}}</button><button class="text-button" @click="cancelDialog">{{t(confirmNew?'dialog.cancel':'reversi.viewBoard')}}</button></div>
        </div>
        <div class="unified-controls"><p class="reversi-status" role="status" aria-live="polite">{{status}}</p><button class="topbar-button" :disabled="!history.length||dialogOpen" @click="undo">{{t('game.undo')}}</button><button v-if="outcome.over" class="primary-button" @click="requestNew">{{t('game.new')}}</button></div>
      </section><Transition name="unified-guide"><aside v-show="help" id="reversi-help" class="unified-guide reversi-help" :inert="!help" :aria-hidden="!help"><button class="guide-close topbar-button icon-button" :aria-label="t('guide.hide')" :title="t('guide.hide')+' (H)'" @click="$emit('toggle-help')"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>{{t('reversi.helpTitle')}}</h2><p>{{t('reversi.rules')}}</p><p>{{t('reversi.controls')}}</p><p>{{t('reversi.tip')}}</p></aside></Transition></div><p v-if="!storageAvailable" class="save-note">{{t('storage.unavailable')}}</p>
    </main>`
  };
})(globalThis);
