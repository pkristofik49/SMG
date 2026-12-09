/* Kakuro sums and distinct-digit constraints for independent board variants. */
(function(root){
  'use strict';
  function build(id,pattern,fallback=null){
    const rows=pattern.length,columns=pattern[0].length,length=rows*columns;
    const cells=[];pattern.forEach((row,y)=>[...row].forEach((value,x)=>{if(value==='.')cells.push(y*columns+x);}));
    const white=new Set(cells),runs=[];
    for(const direction of ['across','down'])for(const cell of cells){
      const step=direction==='across'?1:columns;if(white.has(cell-step))continue;
      const members=[];let current=cell;while(white.has(current)){members.push(current);current+=step;}
      if(members.length<2||members.length>9)throw new Error('Invalid Kakuro run in '+id+': '+direction+' '+cell+' length '+members.length);
      runs.push({direction,clue:cell-step,cells:members});
    }
    const memberships=Array.from({length},(_,cell)=>runs.map((run,i)=>run.cells.includes(cell)?i:-1).filter(i=>i>=0));
    return {id,rows,columns,length,cells,runs,memberships,white,fallback};
  }
  function blocks(id,points){
    const rows=Math.max(...points.map(p=>p[0]))+3,columns=Math.max(...points.map(p=>p[1]))+3;
    const pattern=Array.from({length:rows},()=>Array(columns).fill('#'));
    for(const [y,x] of points)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pattern[y+dy][x+dx]='.';
    return build(id,pattern.map(row=>row.join('')));
  }
  const original=build('classic',['#######','#..#..#','#.....#','##..###','#.....#','#..#..#','#######'],[0,0,0,0,0,0,0,0,2,6,0,5,8,0,0,7,9,2,1,3,0,0,0,7,5,0,0,0,0,6,8,3,2,1,0,0,3,4,0,9,5,0,0,0,0,0,0,0,0]);
  const layouts=[original,
    blocks('mini',[[1,1]]),
    blocks('stairs',[[1,1],[2,2],[3,3]]),
    blocks('ribbon',[[1,1],[3,2],[5,1]]),
    blocks('cross',[[1,2],[2,1],[2,3],[3,2]]),
    blocks('bridge',[[1,1],[2,2],[3,3],[3,4],[4,5],[5,4]]),
    build('butterfly',['#########','#..###..#','#...#...#','##..#..##','#########','##..#..##','#...#...#','#..###..#','#########']),
    blocks('diamond',[[1,3],[3,1],[3,5],[5,3]]),
    build('towers',['#########','#..###..#','#..###..#','#..###..#','#########','###..####','###..####','#########']),
    build('mosaic',['#########','#...#...#','#...#...#','#...#...#','#########','#...#...#','#...#...#','#...#...#','#########'])
  ];
  const verifiedSeeds={"classic":[2,6,5,8,7,9,2,1,3,7,5,6,8,3,2,1,3,4,9,5],"mini":[6,1,9,6],"stairs":[3,1,4,2,1,4,3,1,8,6],"cross":[7,2,9,5,1,7,6,8,5,9,9,7],"bridge":[1,4,8,9,3,8,4,9,5,6,7,9,8,2,1,9,8,3],"mosaic":[9,8,6,3,6,1,5,3,1,6,9,4,7,9,3,1,8,2,8,9,4,9,6,8,2,4,1,5,3,1,9,7,6,2,1,4],"ribbon":[8,1,9,7,8,6,9,4,7,3,4,2],"butterfly":[9,5,2,3,5,2,1,2,4,1,9,5,1,6,2,4,7,9,7,4,9,2,5,3,8,1,7,9],"diamond":[9,4,4,1,9,8,6,2,5,7,8,4,8,9,1,5],"towers":[3,7,2,6,1,2,1,9,7,9,4,8,1,3,2,7]};
  for(const layout of layouts){
    const seed=verifiedSeeds[layout.id];if(!seed||seed.length!==layout.cells.length)throw new Error('Missing Kakuro seed');
    layout.fallback=Array(layout.length).fill(0);layout.cells.forEach((cell,i)=>layout.fallback[cell]=seed[i]);
  }
  const partsByLayout=new Map(layouts.map(layout=>{
    const remaining=new Set(layout.cells),parts=[];
    while(remaining.size){
      const component=new Set([remaining.values().next().value]);
      for(const cell of component)for(const index of layout.memberships[cell])for(const peer of layout.runs[index].cells)component.add(peer);
      component.forEach(cell=>remaining.delete(cell));
      const cells=[...component].sort((a,b)=>a-b),runs=layout.runs.filter(run=>component.has(run.cells[0]));
      parts.push({...layout,cells,runs,white:component,memberships:Array.from({length:layout.length},(_,cell)=>runs.map((run,i)=>run.cells.includes(cell)?i:-1).filter(i=>i>=0))});
    }
    return [layout.id,parts];
  }));
  const getLayout=(id='classic')=>layouts.find(layout=>layout.id===id)||null;
  const combinationCache=new Map();
  function combinations(count,sum){
    if(!Number.isInteger(count)||count<1||count>9||!Number.isInteger(sum)||sum<1||sum>45)return [];
    const key=`${count}:${sum}`;if(combinationCache.has(key))return combinationCache.get(key);
    const result=[];
    function visit(next,left,total,mask){if(!left){if(!total)result.push(mask);return;}for(let value=next;value<=9;value++){if(value>total)break;visit(value+1,left-1,total-value,mask|(1<<value));}}
    visit(1,count,sum,0);combinationCache.set(key,result);return result;
  }
  function validBoard(values,layout){return !!layout&&Array.isArray(values)&&values.length===layout.length&&values.every((value,i)=>Number.isInteger(value)&&value>=0&&value<=9&&(layout.white.has(i)||value===0));}
  function validValues(values,layoutId='classic'){return validBoard(values,getLayout(layoutId));}
  function runOptions(run,sum,values){
    let used=0;for(const cell of run.cells)if(values[cell]){const bit=1<<values[cell];if(used&bit)return [];used|=bit;}
    return combinations(run.cells.length,sum).filter(mask=>(mask&used)===used).map(mask=>mask&~used);
  }
  function searchLayout(layout,sums,givens,limit=2,nodeLimit=50000){
    if(!layout)return {count:0,solution:null,complete:true};
    const {runs,cells,memberships,length}=layout;if(givens===undefined)givens=Array(length).fill(0);
    if(!Array.isArray(sums)||sums.length!==runs.length||!sums.every((sum,i)=>Number.isInteger(sum)&&combinations(runs[i].cells.length,sum).length)||!validBoard(givens,layout))return {count:0,solution:null,complete:true};
    const values=givens.slice();let count=0,solution=null,nodes=0,complete=true;
    function visit(){
      if(count>=limit||!complete)return;if(++nodes>nodeLimit){complete=false;return;}
      const available=runs.map((run,i)=>runOptions(run,sums[i],values));if(available.some(options=>!options.length))return;
      let chosen=-1,choices=null;
      for(const cell of cells)if(!values[cell]){
        let mask=1022;for(const index of memberships[cell])mask&=available[index].reduce((union,option)=>union|option,0);
        const options=[];for(let value=1;value<=9;value++)if(mask&(1<<value))options.push(value);
        if(!options.length)return;if(!choices||options.length<choices.length){chosen=cell;choices=options;if(choices.length===1)break;}
      }
      if(chosen<0){count++;if(!solution)solution=values.slice();return;}
      for(const value of choices){values[chosen]=value;visit();if(count>=limit||!complete)break;}values[chosen]=0;
    }
    visit();return {count,solution,complete};
  }
  function search(sums,givens,limit=2,layoutId='classic',nodeLimit=50000){return searchLayout(getLayout(layoutId),sums,givens,limit,nodeLimit);}
  function shuffle(items,random){const result=items.slice();for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
  function sumsFor(solution,layoutId='classic'){return getLayout(layoutId).runs.map(run=>run.cells.reduce((sum,cell)=>sum+solution[cell],0));}
  function fillSolution(random,layout){
    const values=Array(layout.length).fill(0);let nodes=0;
    function visit(){
      if(++nodes>5000)return false;
      let chosen=-1,choices=null;
      for(const cell of layout.cells)if(!values[cell]){
        let used=0;for(const index of layout.memberships[cell])for(const peer of layout.runs[index].cells)if(values[peer])used|=1<<values[peer];
        const options=[];for(let value=1;value<=9;value++)if(!(used&(1<<value)))options.push(value);
        if(!options.length)return false;if(!choices||options.length<choices.length){chosen=cell;choices=options;if(choices.length===1)break;}
      }
      if(chosen<0)return true;
      for(const value of shuffle(choices,random)){values[chosen]=value;if(visit())return true;}values[chosen]=0;return false;
    }
    if(visit())return values;
    layout.cells.forEach(cell=>values[cell]=layout.fallback[cell]);return values;
  }
  function randomSolution(random=Math.random,layoutId='classic'){const layout=getLayout(layoutId);if(!layout)throw new Error('Unknown Kakuro layout');return fillSolution(random,layout);}
  function fallbackSolution(random,part){
    const rows=part.cells.map(cell=>Math.floor(cell/part.columns)),columns=part.cells.map(cell=>cell%part.columns);
    const top=Math.min(...rows),bottom=Math.max(...rows),left=Math.min(...columns),right=Math.max(...columns),maps=[];
    for(const transpose of [false,true])for(const mirrorX of [false,true])for(const mirrorY of [false,true]){
      if(transpose&&bottom-top!==right-left)continue;
      const mapping=part.cells.map(cell=>{
        let y=Math.floor(cell/part.columns)-top,x=cell%part.columns-left;if(transpose)[x,y]=[y,x];
        if(mirrorX)x=right-left-x;if(mirrorY)y=bottom-top-y;return (top+y)*part.columns+left+x;
      });
      if(mapping.every(cell=>part.white.has(cell)))maps.push(mapping);
    }
    const mapping=maps[Math.floor(random()*maps.length)],complement=random()<.5,values=Array(part.length).fill(0);
    part.cells.forEach((cell,i)=>values[cell]=complement?10-part.fallback[mapping[i]]:part.fallback[mapping[i]]);return values;
  }
  function generate(random=Math.random,layoutId='classic'){
    const layout=getLayout(layoutId);if(!layout)throw new Error('Unknown Kakuro layout');
    const solution=Array(layout.length).fill(0);
    // Solve independent regions separately so large mosaics stay quick to generate.
    for(const part of partsByLayout.get(layoutId)){
      let selected=null;
      for(let attempt=0;attempt<96&&!selected;attempt++){
        const values=fillSolution(random,part),sums=part.runs.map(run=>run.cells.reduce((sum,cell)=>sum+values[cell],0));
        const result=searchLayout(part,sums,undefined,2,5000);if(result.count===1&&result.complete)selected=values;
      }
      if(!selected)selected=fallbackSolution(random,part);
      part.cells.forEach(cell=>solution[cell]=selected[cell]);
    }
    return {layout:layoutId,sums:sumsFor(solution,layoutId),givens:Array(layout.length).fill(0),solution};
  }  function conflicts(sums,values,layoutId='classic'){
    const badRuns=new Set(),badCells=new Set();
    getLayout(layoutId).runs.forEach((run,i)=>{if(!runOptions(run,sums[i],values).length){badRuns.add(i);run.cells.forEach(cell=>{if(values[cell])badCells.add(cell);});}});
    return {runs:badRuns,cells:badCells};
  }
  function solved(sums,values,layoutId='classic'){const layout=getLayout(layoutId);return !!layout&&validValues(values,layoutId)&&layout.cells.every(cell=>values[cell])&&conflicts(sums,values,layoutId).runs.size===0;}
  function validState(state){
    if(!state)return false;const layoutId=state.layout===undefined?'classic':state.layout,layout=getLayout(layoutId);
    if(!layout||!validValues(state.values,layoutId)||!validValues(state.givens,layoutId)||!state.givens.every((value,i)=>!value||state.values[i]===value)||!Array.isArray(state.notes)||state.notes.length!==layout.length||!state.notes.every((mask,i)=>Number.isInteger(mask)&&mask>=0&&mask<=511&&(layout.white.has(i)||mask===0)))return false;
    const result=search(state.sums,state.givens,2,layoutId);return result.count===1&&result.complete;
  }
  root.KakuroRules={size:original.columns,cells:original.cells,runs:original.runs,memberships:original.memberships,layouts,getLayout,combinations,validValues,runOptions,search,sumsFor,randomSolution,generate,conflicts,solved,validState};
})(globalThis);