'use strict';
const assert=require('node:assert/strict');
const game=require('./game-state.js');
assert.equal(game.LEVEL_COUNT,4);
assert.equal(game.levelName(0),'Broken Nave');
assert.equal(game.levelName(1),'Flooded Archive');
assert.equal(game.levelName(2),'Ashen Gallery');
assert.equal(game.levelName(3),'Gilded Observatory');
let s=game.initial();
assert.deepStrictEqual({x:s.x,y:s.y,light:s.light,ended:s.ended},{x:0,y:4,light:12,ended:false});
assert.strictEqual(game.move(s,'left'),s,'blocked movement must preserve the same state object');
assert.strictEqual(game.cellKind(4,0),'goal');
assert.strictEqual(game.cellLabel(4,0),'Exit');
assert.strictEqual(game.cellKind(1,3,0),'trap');
assert.strictEqual(game.cellLabel(1,3,0),'Ruin hazard');
assert.strictEqual(game.cellKind(2,4,1),'trap');
assert.strictEqual(game.cellKind(1,4,2),'trap');
assert.strictEqual(game.cellKind(2,3,3),'trap');
assert.strictEqual(game.cellKind(1,3,3),'floor');
assert.strictEqual(game.cellKind(0,0,2),'floor');
assert.strictEqual(game.cellKind(-1,0,2),null);
const routes=[
 ['up','up','right','right','right','up','up','right'],
 ['up','right','up','right','up','up','right','right'],
 ['up','right','right','right','up','up','right','up'],
 ['up','right','up','right','up','right','up','right']
];
routes.forEach((route,level)=>{
 let run=game.initial(level);
 route.forEach(direction=>{run=game.move(run,direction)});
 assert.equal(run.ended,true,'level '+(level+1)+' route should end');
 assert.equal(run.outcome,'escaped','level '+(level+1)+' route should reach the exit');
 assert.equal(run.light,4,'all layouts should be solvable within the lantern budget');
 assert.equal(run.moves,8);
});
s=game.initial();s=game.move(s,'right');s=game.move(s,'up');
assert.strictEqual(s.light,10);assert.strictEqual(s.ended,true);assert.strictEqual(s.outcome,'trapped');
const darkness={...game.initial(),moves:11,light:1};
assert.equal(game.move(darkness,'right').outcome,'darkness','a safe move that uses the final light ends the run');
[0,1,2,3].forEach(level=>{
 const start=game.initial(level),before={...start};
 const direction=game.hint(start);
 assert.ok(['up','right','down','left'].includes(direction),'each ruin should provide a safe first hint');
 const hintedMove=game.move(start,direction);
 assert.equal(hintedMove.ended,false,'a hint must point to a safe next cell');
 assert.deepStrictEqual(start,before,'hint calculation must not mutate campaign state');
 assert.equal(start.light,12,'asking for a hint must not consume lantern light');
});
assert.equal(game.hint({...game.initial(),light:1}),null,'no hint is shown when the remaining light cannot reach the exit');
assert.equal(game.hint({...game.initial(),ended:true,outcome:'trapped'}),null,'ended runs do not offer hints');
const frozen=game.move(s,'left');assert.deepStrictEqual(frozen,s,'ended games must be stable');
const invalidState=game.initial();
const exhaustedState={...game.initial(),light:0};
assert.strictEqual(game.move(exhaustedState,'right'),exhaustedState,'exhausted runs must not accept another move');
const negativeLightState={...game.initial(),light:-1};
assert.strictEqual(game.move(negativeLightState,'right'),negativeLightState,'negative-light states fail closed');
const outsideBoardState={...game.initial(),x:-1};
assert.strictEqual(game.move(outsideBoardState,'right'),outsideBoardState,'out-of-board positions must not be normalized by movement');
assert.strictEqual(game.move(invalidState,'invalid'),invalidState,'invalid directions must preserve state');
assert.equal(game.initial(99).level,0,'invalid level indexes fall back safely');
const hintStart=game.initial(0);
const hinted=game.useHint(hintStart);
assert.notStrictEqual(hinted,hintStart,'using a hint records a new run state');
assert.equal(hinted.hintsUsed,1);
assert.equal(hinted.light,hintStart.light,'hint use does not consume lantern light');
assert.equal(hinted.moves,hintStart.moves,'hint use does not increment movement');
assert.equal(hintStart.hintsUsed,0,'hint accounting does not mutate the previous state');
assert.equal(game.useHint({...hintStart,ended:true,outcome:'trapped'}).hintsUsed,0,'ended runs cannot consume hints');
let cleanScore=game.initial(0);
['up','up','right','right','right','up','up','right'].forEach(direction=>{cleanScore=game.move(cleanScore,direction)});
assert.equal(game.score(cleanScore),720,'a clean eight-move escape receives the expected score');
let assistedScore=game.useHint(game.initial(0));
['up','up','right','right','right','up','up','right'].forEach(direction=>{assistedScore=game.move(assistedScore,direction)});
assert.equal(game.score(assistedScore),620,'each hint reduces the final score without changing the route');
assert.equal(game.score({...assistedScore,outcome:'trapped'}),null,'failed runs do not receive a score');
console.log('Lantern Run state checks passed');


// Property-style coverage: every non-hazard cell that offers a hint must
// lead to a safe, bounded route to the exit without mutating the input state.
for(let level=0;level<game.LEVEL_COUNT;level++){
 for(let y=0;y<game.SIZE;y++){
  for(let x=0;x<game.SIZE;x++){
   if(game.cellKind(x,y,level)!=='floor')continue;
   const start={...game.initial(level),x,y};
   const before={...start};
   const first=game.hint(start);
   assert.deepStrictEqual(start,before,'hint lookup must not mutate level '+level+' position '+x+','+y);
   if(first===null)continue;
   assert.ok(['up','right','down','left'].includes(first),'hint direction must be valid');
   let run=game.move(start,first);
   assert.notEqual(run.outcome,'trapped','hint must avoid hazards');
   assert.notEqual(run.outcome,'darkness','hint must not exhaust lantern light');
   let steps=1;
   while(!run.ended&&steps<game.SIZE*game.SIZE){
    const direction=game.hint(run);
    assert.ok(direction,'a hinted route must remain available until the exit');
    const next=game.move(run,direction);
    assert.notStrictEqual(next,run,'hinted movement must make progress');
    assert.notEqual(next.outcome,'trapped','continued hints must avoid hazards');
    assert.notEqual(next.outcome,'darkness','continued hints must preserve the light budget');
    run=next;steps++;
   }
   assert.equal(run.outcome,'escaped','every offered hint must complete a safe route');
   assert.ok(steps<=12,'hinted route must fit the lantern budget');
  }
 }
}
console.log('Lantern Run all-cell hint checks passed');


[0,1,2,3].forEach(level=>{
 const invalidLevels=[-1,game.LEVEL_COUNT,1.5,NaN];
 invalidLevels.forEach(invalidLevel=>{
  const malformed={...game.initial(level),level:invalidLevel};
  assert.strictEqual(game.move(malformed,'up'),malformed,'movement must reject invalid level '+invalidLevel);
  assert.equal(game.hint(malformed),null,'hints must reject invalid level '+invalidLevel);
  assert.strictEqual(game.useHint(malformed),malformed,'hint use must preserve invalid-level state');
 });
});

// Lantern light is an integer budget in the inclusive range 1–12 for
// every active run. Malformed values must not produce a playable move or hint.
[0.5,8.5,13,NaN,Infinity].forEach(light=>{
 const malformed={...game.initial(),light};
 assert.strictEqual(game.move(malformed,'up'),malformed,'movement rejects malformed light '+light);
 assert.equal(game.hint(malformed),null,'hint lookup rejects malformed light '+light);
 assert.strictEqual(game.useHint(malformed),malformed,'hint use preserves malformed-light state '+light);
});



// Only a structurally valid, reachable escape may receive a score.
const malformedScoreStates=[
 {...cleanScore,level:-1},
 {...cleanScore,level:game.LEVEL_COUNT},
 {...cleanScore,x:3},
 {...cleanScore,y:1},
 {...cleanScore,moves:0},
 {...cleanScore,moves:1,light:11},
 {...cleanScore,moves:7,light:5},
 {...cleanScore,moves:13},
 {...cleanScore,moves:8.5},
 {...cleanScore,light:-1},
 {...cleanScore,light:13},
 {...cleanScore,light:3.5},
 {...cleanScore,light:5},
 {...cleanScore,hintsUsed:-1},
 {...cleanScore,hintsUsed:101},
 {...cleanScore,hintsUsed:0.5}
];
malformedScoreStates.forEach((malformed,index)=>{
 assert.equal(game.score(malformed),null,'malformed escaped state '+index+' must not receive a score');
});
assert.equal(cleanScore.moves,8,'the shortest start-to-exit route requires eight moves');
assert.equal(game.score(cleanScore),720,'a valid reachable escape retains its established score');


// Active states must preserve the 12-light accounting invariant and bounded
// integer counters. Movement, hints and hint-use all fail closed together.
[
 {...game.initial(),moves:-1},
 {...game.initial(),moves:0.5},
 {...game.initial(),moves:12},
 {...game.initial(),moves:1},
 {...game.initial(),hintsUsed:-1},
 {...game.initial(),hintsUsed:101},
 {...game.initial(),hintsUsed:0.5}
].forEach((malformed,index)=>{
 assert.strictEqual(game.move(malformed,'up'),malformed,'movement rejects malformed counters '+index);
 assert.equal(game.hint(malformed),null,'hint lookup rejects malformed counters '+index);
 assert.strictEqual(game.useHint(malformed),malformed,'hint use preserves malformed counters '+index);
});


// An active run must have the exact non-terminal markers produced by initial()
// and move(). Falsy/missing ended flags or stale outcomes are malformed.
[
 {...game.initial(),ended:0},
 {...game.initial(),ended:undefined},
 {...game.initial(),ended:null},
 {...game.initial(),outcome:'escaped'},
 {...game.initial(),outcome:'trapped'},
 {...game.initial(),outcome:undefined}
].forEach((malformed,index)=>{
 assert.strictEqual(game.move(malformed,'up'),malformed,'movement rejects malformed terminal markers '+index);
 assert.equal(game.hint(malformed),null,'hint lookup rejects malformed terminal markers '+index);
 assert.strictEqual(game.useHint(malformed),malformed,'hint use preserves malformed terminal markers '+index);
});
console.log('Lantern Run active/terminal marker checks passed');


// Active states cannot occupy terminal cells. A malformed unfinished run
// on an exit or hazard must fail closed for every state action.
for(let level=0;level<game.LEVEL_COUNT;level++){
 for(let y=0;y<game.SIZE;y++){
  for(let x=0;x<game.SIZE;x++){
   const kind=game.cellKind(x,y,level);
   if(kind!=='goal'&&kind!=='trap')continue;
   const malformed={...game.initial(level),x,y};
   assert.strictEqual(game.move(malformed,'up'),malformed,'movement rejects active run on '+kind+' at '+level+':'+x+','+y);
   assert.equal(game.hint(malformed),null,'hint rejects active run on '+kind+' at '+level+':'+x+','+y);
   assert.strictEqual(game.useHint(malformed),malformed,'hint use preserves active run on '+kind+' at '+level+':'+x+','+y);
  }
 }
}
console.log('Lantern Run terminal-cell active-state checks passed');

