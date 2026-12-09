/* Layered Mahjong Solitaire rules, independent of Vue, layout and tile artwork. */
(function(root){
  'use strict';
  function build(id,rowsByLayer){
    const tiles=[];
    rowsByLayer.forEach((rows,z)=>rows.forEach(({y,xs})=>xs.forEach(x=>tiles.push(Object.freeze({id:tiles.length,x,y,z})))));
    return Object.freeze({id,tiles:Object.freeze(tiles),columns:Math.max(...tiles.map(t=>t.x))+1,rows:Math.max(...tiles.map(t=>t.y))+1,layers:rowsByLayer.length});
  }
  const range=(start,count)=>Array.from({length:count},(_,i)=>start+i);
  const centered=(lengths,width,firstY=0)=>lengths.map((length,i)=>({y:firstY+i,xs:range((width-length)/2,length)}));
  const classic=build('classic',[centered(Array(6).fill(8),8),centered(Array(4).fill(6),8,1),centered([4,4],8,2)]);
  const mountain=build('big-mountain',[centered([2,4,6,8,10,8,6,4,2],10),centered([2,4,6,4,2],10,2),centered([2,4,2],10,3),centered([2],10,4)]);
  const butterflyBase=[
    [0,1,2,3,8,9,10,11],[0,1,2,3,4,7,8,9,10,11],range(1,10),range(2,8),
    range(2,8),range(1,10),[0,1,2,3,4,7,8,9,10,11],[0,1,2,3,8,9,10,11]
  ].map((xs,y)=>({y,xs}));
  const butterflyUpper=[
    {y:1,xs:[1,2,9,10]},{y:2,xs:[2,3,5,6,8,9]},{y:3,xs:range(3,6)},
    {y:4,xs:range(3,6)},{y:5,xs:[2,3,5,6,8,9]},{y:6,xs:[1,2,9,10]}
  ];
  const butterfly=build('butterfly',[butterflyBase,butterflyUpper,[{y:2,xs:[2,3,8,9]},{y:3,xs:[5,6]},{y:4,xs:[5,6]},{y:5,xs:[2,3,8,9]}]]);
  const castle=build('castle',[
    Array.from({length:8},(_,y)=>({y,xs:[0,3,4,7].includes(y)?[0,1,4,5,8,9]:range(0,10)})),
    [0,1,2,5,6,7].map(y=>({y,xs:[0,1,6,7].includes(y)?[0,1,8,9]:[4,5]})).map(row=>[1,6].includes(row.y)?{y:row.y,xs:[0,1,4,5,8,9]}:row),
    [0,7].map(y=>({y,xs:[0,1,8,9]}))
  ]);
  const piles=[[0,0],[6,0],[3,3],[0,6],[6,6]];
  const pyramidRows=z=>{
    const rows=new Map();
    for(const [x,y] of piles)for(let dy=0;dy<2;dy++){
      if(!rows.has(y+dy))rows.set(y+dy,[]);
      rows.get(y+dy).push(...range(x+z,z?2:4));
    }
    return [...rows].sort((a,b)=>a[0]-b[0]).map(([y,xs])=>({y,xs:xs.sort((a,b)=>a-b)}));
  };
  const pyramids=build('five-pyramids',[pyramidRows(0),pyramidRows(1)]);
  const pagoda=build('pagoda',[
    centered([14,10,12,8,10,6,8,4],14),
    centered([8,6,6,4,4,2],14,1),centered([4,2],14,2)
  ]);
  const temple=build('temple',[
    centered(Array(8).fill(10),10),centered(Array(4).fill(8),10,2),centered([4,4],10,3)
  ]);
  const diamond=build('diamond',[
    centered([2,4,6,8,10,12,10,8,6,4,2],12),
    centered([2,4,6,8,6,4,2],12,2),centered([2,4,2],12,4)
  ]);
  const bridge=build('bridge',[
    Array.from({length:8},(_,y)=>({y,xs:y<2||y>5?range(0,12):[0,1,2,3,8,9,10,11]})),
    Array.from({length:8},(_,y)=>({y,xs:[0,1,10,11]})),
    [0,7].map(y=>({y,xs:[0,1,10,11]}))
  ]);
  const fortress=build('fortress',[
    centered(Array(10).fill(12),12),
    Array.from({length:10},(_,y)=>({y,xs:y<2||y>7?range(0,12):[0,1,10,11]})),
    [0,1,8,9].map(y=>({y,xs:[0,1,10,11]}))
  ]);
  const turtle=build('turtle',[
    centered([4,8,10,12,12,12,12,10,8,4],12),
    centered([6,8,8,8,8,6],12,2),centered([4,4],12,4)
  ]);
  const twinPeaks=build('twin-peaks',[
    centered(Array(8).fill(12),12),
    range(1,6).map(y=>({y,xs:[1,2,3,4,7,8,9,10]})),
    range(2,4).map(y=>({y,xs:[2,3,8,9]})),
    [3,4].map(y=>({y,xs:[2,3,8,9]}))
  ]);
  const cross=build('cross',[
    centered([4,4,4,12,12,12,12,4,4,4],12),
    centered([2,2,8,8,8,8,2,2],12,1),centered([4,4],12,4)
  ]);
  const labyrinth=build('labyrinth',[
    Array.from({length:10},(_,y)=>({y,xs:y<2||y>7?range(0,12):y<4?[0,1,10,11]:y<6?[0,1,4,5,6,7,10,11]:[0,1,4,5,10,11]})),
    [0,1,8,9].map(y=>({y,xs:range(2,8)}))
  ]);
  const terraces=build('terraces',[
    centered(Array(8).fill(14),14),centered(Array(6).fill(12),14,1),
    centered(Array(4).fill(10),14,2),centered([8,8],14,3)
  ]);
  const legacyLayouts=Object.freeze([
    classic,mountain,butterfly,castle,pyramids,pagoda,temple,diamond,bridge,
    fortress,turtle,twinPeaks,cross,labyrinth,terraces
  ]);
  const standardFortress=build('fortress',[
    centered(Array(10).fill(12),12),
    [0,1,8,9].map(y=>({y,xs:[0,1,10,11]})),[0,9].map(y=>({y,xs:[0,1,10,11]}))
  ]);
  const standardTwinPeaks=build('twin-peaks',[
    centered(Array(8).fill(12),12),range(1,6).map(y=>({y,xs:[1,2,3,4,7,8,9,10]}))
  ]);
  const standardTerraces=build('terraces',[
    centered(Array(8).fill(12),12),centered(Array(4).fill(8),12,2),centered([8,8],12,3)
  ]);
  const layouts=Object.freeze([
    classic,mountain,butterfly,castle,pyramids,pagoda,temple,diamond,bridge,
    standardFortress,turtle,standardTwinPeaks,cross,labyrinth,standardTerraces
  ].sort((a,b)=>a.tiles.length-b.tiles.length));
  const getLayout=(id='classic',version=2)=>(version===1?legacyLayouts:layouts).find(layout=>layout.id===id)||null;
  const constraints=new Map([...layouts.map(layout=>[layout,2]),...legacyLayouts.map(layout=>[layout,1])].map(([layout,version])=>{
    const position=new Map(layout.tiles.map(tile=>[`${tile.z}:${tile.y}:${tile.x}`,tile.id]));
    return [version+':'+layout.id,layout.tiles.map(tile=>({
      above:layout.tiles.filter(other=>other.z>tile.z&&other.x===tile.x&&other.y===tile.y).map(other=>other.id),
      left:position.get(`${tile.z}:${tile.y}:${tile.x-1}`),right:position.get(`${tile.z}:${tile.y}:${tile.x+1}`)
    }))];
  }));
  function free(id,removed,layoutId='classic',version=2){
    const blocks=constraints.get(version+':'+layoutId)?.[id];
    return !!blocks&&!removed.has(id)&&!blocks.above.some(other=>!removed.has(other))&&
      (blocks.left===undefined||removed.has(blocks.left)||blocks.right===undefined||removed.has(blocks.right));
  }
  function matches(first,second){
    return Number.isInteger(first)&&Number.isInteger(second)&&first>=0&&second>=0&&first<42&&second<42&&
      (first===second||(first>=34&&first<38&&second>=34&&second<38)||(first>=38&&second>=38));
  }
  function pairs(types,removed,layoutId='classic',version=2){
    const available=(getLayout(layoutId,version)?.tiles||[]).filter(tile=>free(tile.id,removed,layoutId,version)),result=[];
    for(let i=0;i<available.length;i++)for(let j=i+1;j<available.length;j++)if(matches(types[available[i].id],types[available[j].id]))result.push([available[i].id,available[j].id]);
    return result;
  }
  function generate(random=Math.random,layoutId='classic'){
    const layout=getLayout(layoutId);
    if(!layout)throw new Error('Unknown Mahjong layout');
    if(layout.tiles.length>144)throw new Error('A standard Mahjong set contains at most 144 tiles');
    const take=items=>items.splice(Math.floor(random()*items.length),1)[0];
    const regular=Array.from({length:68},(_,i)=>[Math.floor(i/2),Math.floor(i/2)]);
    const tilePairs=[];
    for(const start of [34,38]){
      const bonus=range(start,4);
      tilePairs.push([take(bonus),take(bonus)],[take(bonus),take(bonus)]);
    }
    while(tilePairs.length<layout.tiles.length/2)tilePairs.push(take(regular));
    const removed=new Set(),types=Array(layout.tiles.length),solution=[];
    // Remove two tiles per chosen row to preserve a complete legal removal order.
    while(removed.size<layout.tiles.length){
      const rows=new Map();
      for(const tile of layout.tiles)if(free(tile.id,removed,layoutId)){
        const key=`${tile.z}:${tile.y}`;if(!rows.has(key))rows.set(key,[]);rows.get(key).push(tile.id);
      }
      const options=[...rows.values()].filter(row=>row.length>=2);
      if(!options.length)throw new Error('Mahjong layout has no complete removal order');
      function assign(pair){
        const values=take(tilePairs);
        pair.forEach((id,index)=>{types[id]=values[index];removed.add(id);});solution.push(pair);
      }
      const first=take(options),firstTile=take(first),secondTile=take(first);
      if(options.length){
        const second=take(options),thirdTile=take(second),fourthTile=take(second);
        // Cross-pair two rows instead of mirroring equal symbols within each row.
        // All four tiles are already free; both pairs are legal in either order.
        assign([firstTile,thirdTile]);assign([secondTile,fourthTile]);
      }else assign([firstTile,secondTile]);
    }
    return {rulesVersion:2,layout:layoutId,types,solution};
  }
  function validState(state){
    if(!state)return false;
    if(state.rulesVersion!==undefined&&state.rulesVersion!==1&&state.rulesVersion!==2)return false;
    const version=rulesVersion(state),layoutId=state.layout===undefined?'classic':state.layout,layout=getLayout(layoutId,version);
    if(!layout||!Array.isArray(state.types)||state.types.length!==layout.tiles.length||!state.types.every(type=>Number.isInteger(type)&&type>=0&&type<42)||
       !['classic','symbols','garden'].includes(state.set)||!Array.isArray(state.history)||state.history.length>layout.tiles.length/2)return false;
    const removed=new Set();
    for(const pair of state.history){
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isInteger)||pair[0]===pair[1]||!pair.every(id=>free(id,removed,layoutId,version))||!matches(state.types[pair[0]],state.types[pair[1]]))return false;
      pair.forEach(id=>removed.add(id));
    }
    const counts=Array.from({length:42},(_,type)=>state.types.filter(value=>value===type).length);
    if(rulesVersion(state)===1)return counts.slice(18).every(count=>count===0)&&counts.slice(0,18).every(count=>count%2===0);
    return counts.slice(0,34).every(count=>count<=4&&count%2===0)&&counts.slice(34).every(count=>count===1);
  }
  function rulesVersion(state){
    if(state?.rulesVersion===1||state?.rulesVersion===2)return state.rulesVersion;
    return Array.isArray(state?.types)&&state.types.some(type=>type>=18)?2:1;
  }
  // Preserve the original geometry and API defaults for existing saves and callers.
  root.MahjongRules={layout:classic.tiles,layouts,getLayout,free,pairs,matches,generate,validState,rulesVersion};
})(globalThis);
