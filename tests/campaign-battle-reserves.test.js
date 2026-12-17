'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const context={window:{crypto:{randomUUID:()=> 'reserve-accounting-test'}}};
vm.createContext(context);
for(const file of [
  'js/characters/campaign-roster.js',
  'js/characters/party.js',
  'js/characters/loyalty.js',
  'js/characters/campaign-loyalty-adapter.js',
  'js/battle/battle-simulation.js'
]){
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
}
vm.runInContext(
  fs.readFileSync('js/characters/campaign-battle.js','utf8'),
  context,
  {filename:'js/characters/campaign-battle.js'}
);

const state={
  troops:20,
  health:100,
  gold:0,
  defeatedParties:[],
  resolvedBattleIds:[],
  activePartyIds:[]
};
const roster=context.window.IronCrownCharacters.create({campaignId:'reserve-accounting'});
const party=context.window.IronCrownParty.create({
  roster,
  getActiveIds:()=>state.activePartyIds,
  setActiveIds:ids=>{state.activePartyIds=ids}
});
let saves=0;
const campaign=context.window.IronCrownCampaignBattle.create({
  simulation:context.window.IronCrownBattleSimulation.create(),
  roster,
  party,
  getState:()=>state,
  save:()=>{saves++}
});

const started=campaign.start(
  {id:'single-raider',name:'Single Raider',power:1},
  {id:'hero',name:'Commander',hp:100,maxHp:100,attack:100,defence:10,speed:200}
);
assert.equal(started.ok,true);
assert.equal(state.troops,20,'starting a battle must not remove unfielded reserves');
assert.equal(saves,1,'the pending encounter is checkpointed once');

const resolved=campaign.autoResolve();
assert.equal(resolved.ok,true);
const result=resolved.result;
assert.ok(result,'the simulation returns a terminal result');
assert.equal(result.reserves.friendly.foot,8,'eight foot soldiers remain unfielded behind the twelve-unit cap');
assert.equal(
  result.survivors.friendly.foot,
  result.fieldedSurvivors.friendly.foot+result.reserves.friendly.foot,
  'total survivors include fielded survivors plus untouched reserves exactly once'
);
assert.equal(
  state.troops,
  result.survivors.friendly.foot,
  'campaign aggregate troop count adopts the simulation total without dropping or double-counting reserves'
);
assert.ok(state.troops>=8&&state.troops<=20);
assert.ok(state.resolvedBattleIds.includes(started.battleId));
assert.equal(saves,2,'the resolved campaign result is persisted once');

const before=state.troops;
const replay=campaign.applyResult(result);
assert.equal(replay.ok,true);
assert.equal(replay.duplicate,true);
assert.equal(state.troops,before,'replaying a result cannot apply troop losses or reserves twice');
assert.equal(saves,2,'duplicate result application does not save again');

console.log('Campaign battle reserve accounting checks passed');
