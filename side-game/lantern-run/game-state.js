(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.LanternRunState=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SIZE=5;
  const START=Object.freeze({x:0,y:4});
  const GOAL=Object.freeze({x:4,y:0});
  const MIN_ESCAPE_MOVES=Math.abs(GOAL.x-START.x)+Math.abs(GOAL.y-START.y);
  const LEVELS=Object.freeze([
    Object.freeze({name:'Broken Nave',traps:new Set(['1,3','3,3','2,1','4,2'])}),
    Object.freeze({name:'Flooded Archive',traps:new Set(['2,4','2,3','1,1','3,1'])}),
    Object.freeze({name:'Ashen Gallery',traps:new Set(['1,4','2,2','4,2','0,1'])}),
    Object.freeze({name:'Gilded Observatory',traps:new Set(['2,4','1,4','0,2','2,3','3,3','4,2','0,1','3,2'])})
  ]);
  const key=(x,y)=>x+','+y;
  const normaliseLevel=level=>Number.isInteger(level)&&level>=0&&level<LEVELS.length?level:0;
  const validLevel=level=>Number.isInteger(level)&&level>=0&&level<LEVELS.length;
  function validActiveState(state){
    return !!state&&typeof state==='object'&&state.ended===false&&state.outcome===null&&validLevel(state.level)&&
      Number.isInteger(state.x)&&Number.isInteger(state.y)&&state.x>=0&&state.y>=0&&state.x<SIZE&&state.y<SIZE&&
      !(state.x===GOAL.x&&state.y===GOAL.y)&&
      !LEVELS[state.level].traps.has(state.x+','+state.y)&&
      Number.isInteger(state.light)&&state.light>=1&&state.light<=12&&
      Number.isInteger(state.moves)&&state.moves>=0&&state.moves<12&&state.moves+state.light===12&&
      Number.isInteger(state.hintsUsed)&&state.hintsUsed>=0&&state.hintsUsed<=100;
  }
  function initial(level=0){
    const selected=normaliseLevel(level);
    return {level:selected,x:START.x,y:START.y,light:12,moves:0,hintsUsed:0,ended:false,outcome:null};
  }
  function levelName(level){return LEVELS[normaliseLevel(level)].name}
  function cellKind(x,y,level=0){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=SIZE||y>=SIZE)return null;
    if(x===GOAL.x&&y===GOAL.y)return 'goal';
    if(LEVELS[normaliseLevel(level)].traps.has(key(x,y)))return 'trap';
    return 'floor';
  }
  function cellLabel(x,y,level=0){
    const kind=cellKind(x,y,level);
    return kind==='goal'?'Exit':kind==='trap'?'Ruin hazard':kind==='floor'?'Stone floor':null;
  }
  function move(state,dir){
    if(!state||typeof state!=='object'||state.ended)return state;
    if(!validActiveState(state))return state;
    const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];
    if(!delta)return state;
    const x=state.x+delta[0],y=state.y+delta[1];
    if(x<0||y<0||x>=SIZE||y>=SIZE)return state;
    const next={...state,x,y,light:state.light-1,moves:(Number.isInteger(state.moves)?state.moves:0)+1};
    if(x===GOAL.x&&y===GOAL.y)return {...next,ended:true,outcome:'escaped'};
    if(cellKind(x,y,state.level)==='trap')return {...next,ended:true,outcome:'trapped'};
    if(next.light<=0)return {...next,ended:true,outcome:'darkness'};
    return next;
  }
  function useHint(state){
    if(!state||typeof state!=='object'||state.ended||!hint(state))return state;
    const used=Number.isInteger(state.hintsUsed)&&state.hintsUsed>=0?state.hintsUsed:0;
    return {...state,hintsUsed:Math.min(100,used+1)};
  }
  function score(state){
    if(!state||state.ended!==true||state.outcome!=='escaped')return null;
    // A valid escape must be a reachable terminal state from the 12-light run.
    // Do not award a score for fabricated coordinates or malformed counters.
    if(!validLevel(state.level)||state.x!==GOAL.x||state.y!==GOAL.y||
      !Number.isInteger(state.moves)||state.moves<MIN_ESCAPE_MOVES||state.moves>12||
      !Number.isInteger(state.light)||state.light<0||state.light>12||
      state.moves+state.light!==12||
      !Number.isInteger(state.hintsUsed)||state.hintsUsed<0||state.hintsUsed>100)return null;
    return Math.max(0,1000-state.moves*40-state.hintsUsed*100+Math.round(state.light*10));
  }
  function hint(state){
    if(!state||typeof state!=='object'||state.ended)return null;
    if(!validActiveState(state))return null;
    if(!cellKind(state.x,state.y,state.level))return null;
    const directions=[['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];
    const queue=[{x:state.x,y:state.y,first:null,distance:0}],visited=new Set([key(state.x,state.y)]);
    for(let index=0;index<queue.length;index++){
      const current=queue[index];
      if(current.x===GOAL.x&&current.y===GOAL.y)return current.first;
      directions.forEach(([name,dx,dy])=>{
        const x=current.x+dx,y=current.y+dy,distance=current.distance+1;
        if(x<0||y<0||x>=SIZE||y>=SIZE||distance>state.light||cellKind(x,y,state.level)==='trap')return;
        const cell=key(x,y);if(visited.has(cell))return;
        const first=current.first||name;
        if(x===GOAL.x&&y===GOAL.y){queue.push({x,y,first,distance});return;}
        visited.add(cell);queue.push({x,y,first,distance});
      });
    }
    return null;
  }
  return Object.freeze({SIZE,START,GOAL,LEVEL_COUNT:LEVELS.length,initial,move,cellKind,cellLabel,levelName,hint,useHint,score});
});
