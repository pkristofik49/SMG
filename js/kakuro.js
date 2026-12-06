/* Kakuro sums and distinct-digit constraints, independent of Vue. */
(function (root) {
  'use strict';
  const size=7, length=size*size;
  const cells=[8,9,11,12,15,16,17,18,19,23,24,29,30,31,32,33,36,37,39,40];
  const white=new Set(cells), runs=[];
  for(const direction of ['across','down']) for(const cell of cells){
    const step=direction==='across'?1:size;
    if(white.has(cell-step)) continue;
    const members=[]; let current=cell;
    while(white.has(current)){members.push(current);current+=step;}
    runs.push({direction,clue:cell-step,cells:members});
  }
  const memberships=Array.from({length},(_,cell)=>runs.map((run,i)=>run.cells.includes(cell)?i:-1).filter(i=>i>=0));
  const combinationCache=new Map();
  function combinations(count,sum){
    const key=`${count}:${sum}`;
    if(combinationCache.has(key)) return combinationCache.get(key);
    const result=[];
    function visit(next,left,total,mask){
      if(!left){if(!total) result.push(mask);return;}
      for(let value=next;value<=9;value++){if(value>total)break;visit(value+1,left-1,total-value,mask|(1<<value));}
    }
    visit(1,count,sum,0); combinationCache.set(key,result); return result;
  }
  function validValues(values){return Array.isArray(values)&&values.length===length&&values.every((value,i)=>Number.isInteger(value)&&value>=0&&value<=9&&(white.has(i)||value===0));}
  function runOptions(run,sum,values){
    let used=0;
    for(const cell of run.cells) if(values[cell]){const bit=1<<values[cell];if(used&bit)return [];used|=bit;}
    return combinations(run.cells.length,sum).filter(mask=>(mask&used)===used).map(mask=>mask&~used);
  }
  function search(sums,givens=Array(length).fill(0),limit=2){
    if(!Array.isArray(sums)||sums.length!==runs.length||!sums.every((sum,i)=>Number.isInteger(sum)&&combinations(runs[i].cells.length,sum).length)||!validValues(givens))return {count:0,solution:null,complete:true};
    const values=givens.slice();let count=0,solution=null,nodes=0,complete=true;
    function visit(){
      if(count>=limit||!complete)return;
      if(++nodes>50000){complete=false;return;}
      const available=runs.map((run,i)=>runOptions(run,sums[i],values));
      if(available.some(options=>!options.length))return;
      let chosen=-1,choices=null;
      for(const cell of cells)if(!values[cell]){
        let mask=1022;
        for(const index of memberships[cell])mask&=available[index].reduce((union,option)=>union|option,0);
        const options=Array.from({length:9},(_,i)=>i+1).filter(value=>mask&(1<<value));
        if(!options.length)return;
        if(!choices||options.length<choices.length){chosen=cell;choices=options;if(choices.length===1)break;}
      }
      if(chosen<0){count++;if(!solution)solution=values.slice();return;}
      for(const value of choices){values[chosen]=value;visit();if(count>=limit||!complete)break;}
      values[chosen]=0;
    }
    visit();return {count,solution,complete};
  }
  function shuffle(items,random){const result=items.slice();for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
  function generate(random=Math.random){
    let sums,solution;
    for(let attempt=0;attempt<512;attempt++){
      solution=Array(length).fill(0);
      // A shuffled Latin pattern supplies distinct values in every run.
      const digits=shuffle([1,2,3,4,5,6,7,8,9],random),rows=shuffle([0,1,2,3,4,5,6],random),columns=shuffle([0,1,2,3,4,5,6],random);
      for(const cell of cells)solution[cell]=digits[(rows[Math.floor(cell/size)]+columns[cell%size])%9];
      sums=runs.map(run=>run.cells.reduce((sum,cell)=>sum+solution[cell],0));
      const result=search(sums);
      if(result.count===1&&result.complete)return {sums,givens:Array(length).fill(0),solution};
    }
    // A verified, clue-only fallback bounds generation even on slow devices.
    const base=[0,0,0,0,0,0,0,0,2,6,0,5,8,0,0,7,9,2,1,3,0,0,0,7,5,0,0,0,0,6,8,3,2,1,0,0,3,4,0,9,5,0,0,0,0,0,0,0,0];
    const reflect=random()<.5,complement=random()<.5;
    solution=Array(length).fill(0);
    for(const cell of cells){const source=reflect?(6-Math.floor(cell/size))*size+cell%size:cell;solution[cell]=complement?10-base[source]:base[source];}
    sums=runs.map(run=>run.cells.reduce((sum,cell)=>sum+solution[cell],0));
    return {sums,givens:Array(length).fill(0),solution};
  }  function conflicts(sums,values){
    const badRuns=new Set(),badCells=new Set();
    runs.forEach((run,i)=>{if(!runOptions(run,sums[i],values).length){badRuns.add(i);run.cells.forEach(cell=>{if(values[cell])badCells.add(cell);});}});
    return {runs:badRuns,cells:badCells};
  }
  function solved(sums,values){return validValues(values)&&cells.every(cell=>values[cell])&&conflicts(sums,values).runs.size===0;}
  function validState(state){
    if(!state||!validValues(state.values)||!validValues(state.givens)||!state.givens.every((value,i)=>!value||state.values[i]===value)||!Array.isArray(state.notes)||state.notes.length!==length||!state.notes.every((mask,i)=>Number.isInteger(mask)&&mask>=0&&mask<=511&&(white.has(i)||mask===0)))return false;
    const result=search(state.sums,state.givens);return result.count===1&&result.complete;
  }
  root.KakuroRules={size,cells,runs,memberships,combinations,validValues,runOptions,search,generate,conflicts,solved,validState};
})(globalThis);