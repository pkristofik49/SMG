/* Kakuro keeps its state separate while sharing global language, palette and audio. */
(function(root){
  'use strict';
  const {ref,computed,nextTick,watch,onMounted,onUnmounted}=Vue;
  const KEY='little-arcade.kakuro.v1',rules=KakuroRules;
  root.KakuroGame={
    props:['t','formatTile'],emits:['change','effect'],
    setup(props,{emit}){
      const sums=ref([]),givens=ref([]),values=ref([]),notes=ref([]),selected=ref(rules.cells[0]),noteMode=ref(false),help=ref(true),confirmNew=ref(false),victory=ref(false),history=ref([]),board=ref(null),primary=ref(null),storageAvailable=ref(true);
      const dialogOpen=computed(()=>confirmNew.value||victory.value);
      const errors=computed(()=>rules.conflicts(sums.value,values.value));
      const solved=computed(()=>rules.solved(sums.value,values.value));
      const filled=computed(()=>rules.cells.filter(cell=>values.value[cell]).length);
      const completedRuns=computed(()=>rules.runs.filter((run,i)=>run.cells.every(cell=>values.value[cell])&&!errors.value.runs.has(i)).length);
      const related=computed(()=>new Set(rules.memberships[selected.value].flatMap(index=>rules.runs[index].cells)));
      const clueCells=Array.from({length:49},(_,cell)=>rules.runs.map((run,i)=>run.clue===cell?{...run,index:i}:null).filter(Boolean));
      function persist(){
        try{localStorage.setItem(KEY,JSON.stringify({sums:sums.value,givens:givens.value,values:values.value,notes:notes.value}));storageAvailable.value=true;}catch{storageAvailable.value=false;}
        emit('change',{score:filled.value,best:completedRuns.value,moves:solved.value?0:rules.cells.filter(cell=>values.value[cell]&&!givens.value[cell]).length});
      }
      function focusCell(cell){selected.value=cell;nextTick(()=>board.value?.querySelector(`[data-cell="${cell}"]`)?.focus({preventScroll:true}));}
      function fresh(){const generated=rules.generate();sums.value=generated.sums;givens.value=generated.givens;values.value=generated.givens.slice();notes.value=Array(49).fill(0);history.value=[];noteMode.value=false;confirmNew.value=false;victory.value=false;persist();focusCell(rules.cells[0]);}
      let saved;
      try{saved=JSON.parse(localStorage.getItem(KEY));}catch{storageAvailable.value=false;}
      if(rules.validState(saved)){sums.value=saved.sums;givens.value=saved.givens;values.value=saved.values;notes.value=saved.notes;}else fresh();
      function enter(value){
        const cell=selected.value;
        if(dialogOpen.value||solved.value||givens.value[cell]||(!noteMode.value&&values.value[cell]===value&&!notes.value[cell]))return;
        if(noteMode.value&&value&&values.value[cell])return;
        history.value.push({values:values.value.slice(),notes:notes.value.slice()});if(history.value.length>100)history.value.shift();
        if(noteMode.value&&value)notes.value[cell]^=1<<(value-1);else{values.value[cell]=value;notes.value[cell]=0;}
        if(solved.value){victory.value=true;emit('effect','merge');}else emit('effect',errors.value.cells.has(cell)?'blocked':'move');
        persist();if(!victory.value)focusCell(cell);
      }
      function undo(){if(dialogOpen.value||!history.value.length)return;const previous=history.value.pop();values.value=previous.values;notes.value=previous.notes;persist();focusCell(selected.value);}
      function requestNew(){confirmNew.value=true;}
      function cancelDialog(){confirmNew.value=false;victory.value=false;focusCell(selected.value);}
      function key(event){
        const target=event.target;
        if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||!target.closest||target.closest('input,select,textarea,[contenteditable="true"],.global-controls'))return;
        const key=event.key.toLowerCase();
        if(key==='n'){event.preventDefault();if(!event.repeat){if(confirmNew.value)fresh();else requestNew();}return;}
        if(dialogOpen.value){if(['enter','escape','backspace'].includes(key)){event.preventDefault();if(!event.repeat){if(key==='enter')fresh();else cancelDialog();}}return;}
        if(key==='h'){event.preventDefault();if(!event.repeat)help.value=!help.value;return;}
        if(!target.closest('.kakuro-page'))return;
        const steps={arrowleft:-1,arrowright:1,arrowup:-7,arrowdown:7};
        if(key in steps){event.preventDefault();let cell=selected.value;do{cell=(cell+steps[key]+49)%49;}while(!rules.cells.includes(cell));focusCell(cell);}
        else if(/^[1-9]$/.test(key)){event.preventDefault();enter(Number(key));}
        else if(['delete','backspace','0'].includes(key)){event.preventDefault();enter(0);}
        else if(key==='p'){event.preventDefault();if(!event.repeat)noteMode.value=!noteMode.value;}
      }
      function trap(event){const controls=[...event.currentTarget.querySelectorAll('button')];if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls[controls.length-1].focus();}else if(!event.shiftKey&&document.activeElement===controls[controls.length-1]){event.preventDefault();controls[0].focus();}}
      watch(dialogOpen,async value=>{if(value){await nextTick();primary.value?.focus();}});
      onMounted(()=>{persist();window.addEventListener('keydown',key);if(solved.value)victory.value=true;else focusCell(selected.value);});
      onUnmounted(()=>window.removeEventListener('keydown',key));
      return {rules,sums,givens,values,notes,selected,noteMode,help,confirmNew,victory,history,board,primary,storageAvailable,dialogOpen,errors,solved,filled,completedRuns,related,clueCells,fresh,focusCell,enter,undo,requestNew,cancelDialog,trap};
    },
    template:`<main class="play-page kakuro-page">
      <div class="play-topbar"><a class="topbar-button icon-button" href="#/" :title="t('game.back')" :aria-label="t('game.back')">←</a><div class="topbar-actions"><button class="topbar-button icon-button kakuro-new" @click="requestNew" :title="t('game.new')+' (N)'" :aria-label="t('game.new')" aria-keyshortcuts="N">↻</button><button class="topbar-button icon-button" @click="help=!help" :title="t(help?'guide.hide':'guide.show')+' (H)'" :aria-label="t(help?'guide.hide':'guide.show')" :aria-expanded="help" aria-controls="kakuro-help" aria-keyshortcuts="H"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/></svg></button></div></div>
      <div class="sudoku-layout kakuro-layout"><section aria-labelledby="kakuro-title"><div class="sudoku-heading kakuro-heading"><div><p class="eyebrow">{{t('card.category')}}</p><h1 id="kakuro-title">Kakuro</h1></div><div class="scores"><div><span>{{t('kakuro.filled')}}</span><strong>{{formatTile(filled)}}/{{formatTile(rules.cells.length)}}</strong></div><div><span>{{t('kakuro.runs')}}</span><strong>{{formatTile(completedRuns)}}/{{formatTile(rules.runs.length)}}</strong></div></div></div>
      <div class="sudoku-wrap"><div ref="board" class="kakuro-board" role="group" :aria-label="t('kakuro.board')" :inert="dialogOpen"><template v-for="(value,index) in values" :key="index">
        <button v-if="rules.cells.includes(index)" class="kakuro-cell" :data-cell="index" :class="{selected:selected===index,related:related.has(index),conflict:errors.cells.has(index),given:givens[index]}" :tabindex="selected===index?0:-1" :aria-pressed="selected===index" :aria-label="t('game.cell',{row:formatTile(Math.floor(index/7)+1),column:formatTile(index%7+1),value:value?formatTile(value):t('game.empty')})" @click="focusCell(index)" @focus="selected=index"><span v-if="value">{{formatTile(value)}}</span><span v-else class="sudoku-notes" aria-hidden="true"><span v-for="digit in 9" :key="digit">{{notes[index]&(1<<(digit-1))?formatTile(digit):''}}</span></span></button>
        <div v-else class="kakuro-clue" :class="{ 'has-clue':clueCells[index].length, 'clue-conflict':clueCells[index].some(clue=>errors.runs.has(clue.index)) }"><svg v-if="clueCells[index].length" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 100 100"/></svg><span v-for="clue in clueCells[index]" :key="clue.index" :class="'clue-'+clue.direction" role="img" :aria-label="t('kakuro.'+clue.direction,{sum:formatTile(sums[clue.index])})">{{formatTile(sums[clue.index])}}</span></div>
      </template></div><div v-if="dialogOpen" class="board-overlay sudoku-dialog kakuro-dialog" :class="{'kakuro-victory':victory&&!confirmNew}" role="dialog" aria-modal="true" :aria-label="t(victory&&!confirmNew?'kakuro.won':'dialog.restart.title')" @keydown.tab="trap"><h2>{{t(victory&&!confirmNew?'kakuro.won':'dialog.restart.title')}}</h2><p>{{t(victory&&!confirmNew?'kakuro.winText':'dialog.restart.description')}}</p><button ref="primary" class="primary-button" @click="fresh">{{t('game.new')}}</button><button class="text-button" @click="cancelDialog">{{t(victory?'sudoku.viewBoard':'dialog.cancel')}}</button></div></div>
      <p class="sudoku-status" role="status">{{t(solved?'kakuro.won':errors.runs.size?'kakuro.conflict':'kakuro.select')}}</p><div class="sudoku-digits" :inert="dialogOpen"><button v-for="digit in 9" :key="digit" class="topbar-button" :disabled="solved||!!givens[selected]" :aria-label="t('sudoku.enter',{value:formatTile(digit)})" @click="enter(digit)">{{formatTile(digit)}}</button></div><div class="sudoku-tools" :inert="dialogOpen"><button class="topbar-button" :disabled="solved||!!givens[selected]" @click="enter(0)">{{t('sudoku.erase')}}</button><button class="topbar-button" :aria-pressed="noteMode" :title="t('sudoku.notes')+' (P)'" @click="noteMode=!noteMode">{{t('sudoku.notes')}}</button><button class="topbar-button" :disabled="!history.length" @click="undo">{{t('game.undo')}}</button></div><p v-if="!storageAvailable" class="save-note">{{t('storage.unavailable')}}</p></section>
      <aside v-show="help" id="kakuro-help" class="sudoku-help"><h2>{{t('kakuro.helpTitle')}}</h2><p>{{t('kakuro.rules')}}</p><p>{{t('kakuro.clues')}}</p><p>{{t('kakuro.controls')}}</p></aside></div>
    </main>`
  };
})(globalThis);