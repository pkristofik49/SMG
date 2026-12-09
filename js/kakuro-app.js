/* Kakuro keeps its state separate while sharing global language, palette and audio. */
(function(root){
  'use strict';
  const {ref,computed,nextTick,watch,onMounted,onUnmounted}=Vue;
  const KEY='little-arcade.kakuro.v1',GAMES_KEY='little-arcade.kakuro.games',LAYOUT_KEY='little-arcade.kakuro.layout',engine=KakuroRules;
  root.KakuroGame={
    components:{GameToolbar},
    props:['t','formatTile','expanded','guideVisible','guideTop'],emits:['change','effect','toggle-expanded','toggle-help','dialog-change'],
    setup(props,{emit}){
      const layoutId=ref('classic'),nextLayout=ref('classic'),layouts=engine.layouts,rules=computed(()=>engine.getLayout(layoutId.value));
      const sums=ref([]),givens=ref([]),values=ref([]),notes=ref([]),selected=ref(engine.cells[0]),noteMode=ref(false),help=computed(()=>props.guideVisible!==false),confirmNew=ref(false),victory=ref(false),history=ref([]),board=ref(null),primary=ref(null),storageAvailable=ref(true);
      const slots=Object.create(null),histories=new Map();
      const dialogOpen=computed(()=>confirmNew.value||victory.value);
      watch(dialogOpen,value=>emit('dialog-change',value),{immediate:true,flush:'sync'});
      const errors=computed(()=>engine.conflicts(sums.value,values.value,layoutId.value));
      const solved=computed(()=>engine.solved(sums.value,values.value,layoutId.value));
      const filled=computed(()=>rules.value.cells.filter(cell=>values.value[cell]).length);
      const completedRuns=computed(()=>rules.value.runs.filter((run,i)=>run.cells.every(cell=>values.value[cell])&&!errors.value.runs.has(i)).length);
      const related=computed(()=>new Set((rules.value.memberships[selected.value]||[]).flatMap(index=>rules.value.runs[index].cells)));
      const clueCells=computed(()=>Array.from({length:rules.value.length},(_,cell)=>rules.value.runs.map((run,i)=>run.clue===cell?{...run,index:i}:null).filter(Boolean)));
      function persist(){
        const state={layout:layoutId.value,sums:sums.value.slice(),givens:givens.value.slice(),values:values.value.slice(),notes:notes.value.slice()};
        slots[layoutId.value]=state;
        try{localStorage.setItem(KEY,JSON.stringify(state));localStorage.setItem(GAMES_KEY,JSON.stringify(slots));localStorage.setItem(LAYOUT_KEY,layoutId.value);storageAvailable.value=true;}catch{storageAvailable.value=false;}
        emit('change',{layout:layoutId.value,total:rules.value.cells.length,totalRuns:rules.value.runs.length,score:filled.value,best:completedRuns.value,moves:solved.value?0:rules.value.cells.filter(cell=>values.value[cell]&&!givens.value[cell]).length});
      }
      function focusCell(cell){selected.value=cell;nextTick(()=>board.value?.querySelector(`[data-cell="${cell}"]`)?.focus({preventScroll:true}));}
      function load(state){
        layoutId.value=state.layout||'classic';nextLayout.value=layoutId.value;sums.value=state.sums.slice();givens.value=state.givens.slice();values.value=state.values.slice();notes.value=state.notes.slice();
        selected.value=rules.value.cells.find(cell=>!givens.value[cell])??rules.value.cells[0];history.value=histories.get(layoutId.value)||[];noteMode.value=false;confirmNew.value=false;victory.value=engine.solved(sums.value,values.value,layoutId.value);
      }
      function fresh(id){
        if(!engine.getLayout(id))return;
        if(id!==layoutId.value&&values.value.length===rules.value.length){histories.set(layoutId.value,history.value.slice());persist();}
        const generated=engine.generate(Math.random,id);histories.set(id,[]);load({...generated,values:generated.givens.slice(),notes:Array(engine.getLayout(id).length).fill(0)});persist();focusCell(selected.value);
      }
      function switchLayout(id){
        if(id===layoutId.value||dialogOpen.value||!engine.getLayout(id))return;
        histories.set(layoutId.value,history.value.slice());persist();
        const saved=slots[id];if(saved&&(saved.layout||'classic')===id&&engine.validState(saved)){load(saved);persist();focusCell(selected.value);}else fresh(id);
      }
      let saved,preferred='classic';
      try{
        const stored=JSON.parse(localStorage.getItem(GAMES_KEY));if(stored&&typeof stored==='object'&&!Array.isArray(stored))for(const [id,state]of Object.entries(stored))if(engine.getLayout(id))slots[id]=state;
      }catch{storageAvailable.value=false;}
      try{saved=JSON.parse(localStorage.getItem(KEY));}catch{storageAvailable.value=false;}
      try{const choice=localStorage.getItem(LAYOUT_KEY);if(engine.getLayout(choice))preferred=choice;}catch{storageAvailable.value=false;}
      if(engine.validState(saved))load(saved);
      else if(slots[preferred]&&(slots[preferred].layout||'classic')===preferred&&engine.validState(slots[preferred]))load(slots[preferred]);
      else fresh(preferred);
      function enter(value){
        const cell=selected.value;if(dialogOpen.value||solved.value||givens.value[cell]||(!noteMode.value&&values.value[cell]===value&&!notes.value[cell]))return;
        if(noteMode.value&&value&&values.value[cell])return;
        history.value.push({values:values.value.slice(),notes:notes.value.slice()});if(history.value.length>100)history.value.shift();
        if(noteMode.value&&value)notes.value[cell]^=1<<(value-1);else{values.value[cell]=value;notes.value[cell]=0;}
        if(solved.value){victory.value=true;emit('effect','merge');}else emit('effect',errors.value.cells.has(cell)?'blocked':'move');
        persist();if(!victory.value)focusCell(cell);
      }
      function undo(){if(dialogOpen.value||!history.value.length)return;const previous=history.value.pop();values.value=previous.values;notes.value=previous.notes;persist();focusCell(selected.value);}
      function requestNew(){nextLayout.value=layoutId.value;confirmNew.value=true;}
      function cancelDialog(){nextLayout.value=layoutId.value;confirmNew.value=false;victory.value=false;focusCell(selected.value);}
      function key(event){
        const target=event.target;
        if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||!target.closest||target.closest('input,textarea,[contenteditable="true"],.global-controls'))return;
        const key=event.key.toLowerCase();
        if(target.closest('select')){if(dialogOpen.value&&key==='escape'){event.preventDefault();cancelDialog();}return;}
        if(key==='n'){event.preventDefault();if(!event.repeat){if(confirmNew.value)fresh(nextLayout.value);else requestNew();}return;}
        if(dialogOpen.value){if(['enter','escape','backspace'].includes(key)){event.preventDefault();if(!event.repeat){if(key==='enter')fresh(nextLayout.value);else cancelDialog();}}return;}
        if(!target.closest('.kakuro-page'))return;
        const steps={arrowleft:-1,arrowright:1,arrowup:-rules.value.columns,arrowdown:rules.value.columns};
        if(key in steps){event.preventDefault();let cell=selected.value;do{cell=(cell+steps[key]+rules.value.length)%rules.value.length;}while(!rules.value.white.has(cell));focusCell(cell);}
        else if(/^[1-9]$/.test(key)){event.preventDefault();enter(Number(key));}
        else if(['delete','backspace','0'].includes(key)){event.preventDefault();enter(0);}
        else if(key==='p'){event.preventDefault();if(!event.repeat)noteMode.value=!noteMode.value;}
      }
      function trap(event){const controls=[...event.currentTarget.querySelectorAll('button,select')];if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls[controls.length-1].focus();}else if(!event.shiftKey&&document.activeElement===controls[controls.length-1]){event.preventDefault();controls[0].focus();}}
      watch(dialogOpen,async value=>{if(value){await nextTick();primary.value?.focus();}});
      onMounted(()=>{persist();window.addEventListener('keydown',key);nextTick(()=>dialogOpen.value?primary.value?.focus():focusCell(selected.value));});
      onUnmounted(()=>{emit('dialog-change',false);window.removeEventListener('keydown',key);});
      return {layoutId,nextLayout,layouts,switchLayout,rules,sums,givens,values,notes,selected,noteMode,help,confirmNew,victory,history,board,primary,storageAvailable,dialogOpen,errors,solved,filled,completedRuns,related,clueCells,fresh,focusCell,enter,undo,requestNew,cancelDialog,trap};
    },
    template:`<main class="play-page kakuro-page unified-game-page" :style="{'--guide-top':(guideTop||76)+'px'}">
      <game-toolbar :t="t" :expanded="expanded" :guide-visible="help" guide-id="kakuro-help" new-class="kakuro-new" @new-game="requestNew" @fullscreen="$emit('toggle-expanded')" @help="$emit('toggle-help')"></game-toolbar>
      <label class="kakuro-variant-select unified-preferences">{{t('kakuro.variant')}}<select :value="layoutId" :disabled="dialogOpen" @change="switchLayout($event.target.value)"><option v-for="option in layouts" :key="option.id" :value="option.id">{{t('kakuro.variant.'+option.id)}} · {{formatTile(option.columns)}} × {{formatTile(option.rows)}}</option></select></label><div class="sudoku-layout kakuro-layout unified-game-layout" :class="{'guide-hidden':!help}"><section class="game-area unified-game-area" aria-labelledby="kakuro-title"><div class="sudoku-heading kakuro-heading unified-heading"><div><p class="eyebrow">{{t('card.category')}}</p><h1 id="kakuro-title">Kakuro</h1></div><div class="scores"><div><span>{{t('kakuro.filled')}}</span><strong>{{formatTile(filled)}}/{{formatTile(rules.cells.length)}}</strong></div><div><span>{{t('kakuro.runs')}}</span><strong>{{formatTile(completedRuns)}}/{{formatTile(rules.runs.length)}}</strong></div></div></div>
      <div class="sudoku-wrap unified-board-wrap"><div ref="board" class="kakuro-board" :style="{'--kakuro-columns':rules.columns,aspectRatio:rules.columns+'/'+rules.rows}" role="group" :aria-label="t('kakuro.board')" :inert="dialogOpen"><template v-for="(value,index) in values" :key="index">
        <button v-if="rules.cells.includes(index)" class="kakuro-cell" :data-cell="index" :class="{selected:selected===index,related:related.has(index),conflict:errors.cells.has(index),given:givens[index]}" :tabindex="selected===index?0:-1" :aria-pressed="selected===index" :aria-label="t('game.cell',{row:formatTile(Math.floor(index/rules.columns)+1),column:formatTile(index%rules.columns+1),value:value?formatTile(value):t('game.empty')})" @click="focusCell(index)" @focus="selected=index"><span v-if="value">{{formatTile(value)}}</span><span v-else class="sudoku-notes" aria-hidden="true"><span v-for="digit in 9" :key="digit">{{notes[index]&(1<<(digit-1))?formatTile(digit):''}}</span></span></button>
        <div v-else class="kakuro-clue" :class="{ 'has-clue':clueCells[index].length, 'clue-conflict':clueCells[index].some(clue=>errors.runs.has(clue.index)) }"><svg v-if="clueCells[index].length" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 100 100"/></svg><span v-for="clue in clueCells[index]" :key="clue.index" :class="'clue-'+clue.direction" role="img" :aria-label="t('kakuro.'+clue.direction,{sum:formatTile(sums[clue.index])})">{{formatTile(sums[clue.index])}}</span></div>
      </template></div><div v-if="dialogOpen" class="board-overlay sudoku-dialog kakuro-dialog" :class="{'kakuro-victory':victory&&!confirmNew}" role="dialog" aria-modal="true" :aria-label="t(victory&&!confirmNew?'kakuro.won':'dialog.restart.title')" @keydown.tab="trap"><h2>{{t(victory&&!confirmNew?'kakuro.won':'dialog.restart.title')}}</h2><p>{{t(victory&&!confirmNew?'kakuro.winText':'dialog.restart.description')}}</p><label class="kakuro-dialog-variant">{{t('kakuro.variant')}}<select v-model="nextLayout"><option v-for="option in layouts" :key="option.id" :value="option.id">{{t('kakuro.variant.'+option.id)}} · {{formatTile(option.columns)}} × {{formatTile(option.rows)}}</option></select></label><button ref="primary" class="primary-button" @click="fresh(nextLayout)">{{t('game.new')}}</button><button class="text-button" @click="cancelDialog">{{t(victory?'sudoku.viewBoard':'dialog.cancel')}}</button></div></div>
      <div class="unified-controls"><p class="sudoku-status" role="status">{{t(solved?'kakuro.won':errors.runs.size?'kakuro.conflict':'kakuro.select')}}</p><div class="sudoku-digits" :inert="dialogOpen"><button v-for="digit in 9" :key="digit" class="topbar-button" :disabled="solved||!!givens[selected]" :aria-label="t('sudoku.enter',{value:formatTile(digit)})" @click="enter(digit)">{{formatTile(digit)}}</button></div><div class="sudoku-tools" :inert="dialogOpen"><button class="topbar-button" :disabled="solved||!!givens[selected]" @click="enter(0)">{{t('sudoku.erase')}}</button><button class="topbar-button" :aria-pressed="noteMode" :title="t('sudoku.notes')+' (P)'" @click="noteMode=!noteMode">{{t('sudoku.notes')}}</button><button class="topbar-button" :disabled="!history.length" @click="undo">{{t('game.undo')}}</button></div><p v-if="!storageAvailable" class="save-note">{{t('storage.unavailable')}}</p></div></section>
      <Transition name="unified-guide"><aside v-show="help" id="kakuro-help" class="sudoku-help unified-guide" :inert="!help" :aria-hidden="!help"><button type="button" class="guide-close topbar-button icon-button" :aria-label="t('guide.hide')" :title="t('guide.hide')+' (H)'" @click="$emit('toggle-help')"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>{{t('kakuro.helpTitle')}}</h2><p>{{t('kakuro.rules')}}</p><p>{{t('kakuro.clues')}}</p><p>{{t('kakuro.controls')}}</p><p>{{t('kakuro.variantHelp')}}</p></aside></Transition></div>
    </main>`
  };
})(globalThis);