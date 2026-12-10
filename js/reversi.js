/* Pure Reversi rules and a bounded, local computer opponent. */
(function(root){
  'use strict';
  const directions=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  function initial(){const board=Array(64).fill(0);board[27]=board[36]=-1;board[28]=board[35]=1;return board;}
  function flips(board,cell,player){
    if(!Number.isInteger(cell)||cell<0||cell>=64||board[cell]!==0||![1,-1].includes(player))return [];
    const result=[],row=Math.floor(cell/8),column=cell%8;
    for(const [dy,dx]of directions){
      let y=row+dy,x=column+dx;const line=[];
      while(y>=0&&y<8&&x>=0&&x<8&&board[y*8+x]===-player){line.push(y*8+x);y+=dy;x+=dx;}
      if(line.length&&y>=0&&y<8&&x>=0&&x<8&&board[y*8+x]===player)result.push(...line);
    }
    return result;
  }
  const moves=(board,player)=>board.flatMap((value,cell)=>!value&&flips(board,cell,player).length?[cell]:[]);
  function score(board){return {black:board.filter(value=>value===1).length,white:board.filter(value=>value===-1).length};}
  function result(board){
    const counts=score(board),over=!moves(board,1).length&&!moves(board,-1).length;
    return {...counts,over,winner:over?Math.sign(counts.black-counts.white):null};
  }
  function play(board,cell,player){
    const captured=flips(board,cell,player);if(!captured.length)return null;
    const next=board.slice();next[cell]=player;captured.forEach(index=>{next[index]=player;});
    const opponentMoves=moves(next,-player),ownMoves=opponentMoves.length?[]:moves(next,player);
    return {board:next,turn:opponentMoves.length?-player:player,flipped:captured,passed:!opponentMoves.length&&ownMoves.length?-player:0,over:!opponentMoves.length&&!ownMoves.length};
  }
  function validPosition(state){
    return !!state&&Array.isArray(state.board)&&state.board.length===64&&state.board.every(value=>[0,1,-1].includes(value))&&
      state.board.filter(Boolean).length>=4&&[1,-1].includes(state.turn)&&
      (moves(state.board,state.turn).length>0||result(state.board).over)&&
      (state.last===undefined||state.last===null||(Number.isInteger(state.last)&&state.last>=0&&state.last<64&&state.board[state.last]!==0))&&
      (state.passed===undefined||[0,1,-1].includes(state.passed));
  }
  function validState(state){
    return validPosition(state)&&['computer','local'].includes(state.mode)&&Array.isArray(state.history)&&state.history.length<=60&&state.history.every(validPosition);
  }
  const weights=[
    100,-25,12,8,8,12,-25,100,-25,-40,-4,-4,-4,-4,-40,-25,
    12,-4,6,2,2,6,-4,12,8,-4,2,1,1,2,-4,8,
    8,-4,2,1,1,2,-4,8,12,-4,6,2,2,6,-4,12,
    -25,-40,-4,-4,-4,-4,-40,-25,100,-25,12,8,8,12,-25,100
  ];
  function chooseMove(board,player){
    let nodes=0;
    function evaluate(position){
      const state=result(position);
      if(state.over)return (state.black-state.white)*player*10000;
      return position.reduce((sum,value,index)=>sum+value*player*weights[index],0)+
        8*(moves(position,player).length-moves(position,-player).length);
    }
    function search(position,turn,depth,alpha,beta){
      if(++nodes>3500||depth===0)return evaluate(position);
      const legal=moves(position,turn).sort((a,b)=>weights[b]-weights[a]);
      if(!legal.length)return moves(position,-turn).length?search(position,-turn,depth-1,alpha,beta):evaluate(position);
      let best=turn===player?-Infinity:Infinity;
      for(const cell of legal){
        const next=play(position,cell,turn),value=search(next.board,next.turn,depth-1,alpha,beta);
        if(turn===player){best=Math.max(best,value);alpha=Math.max(alpha,best);}else{best=Math.min(best,value);beta=Math.min(beta,best);}
        if(beta<=alpha||nodes>3500)break;
      }
      return best;
    }
    const legal=moves(board,player).sort((a,b)=>weights[b]-weights[a]);let choice=null,best=-Infinity;
    for(const cell of legal){const next=play(board,cell,player),value=search(next.board,next.turn,2,-Infinity,Infinity);if(value>best){best=value;choice=cell;}}
    return choice;
  }
  root.ReversiRules={initial,flips,moves,score,result,play,validState,chooseMove};
})(globalThis);
