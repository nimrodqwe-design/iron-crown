(function(root){
'use strict';
const ID='kingsbridge-patrol-provisions';
const OBJECTIVE=Object.freeze({
 id:ID,
 title:"Provision the King's Road patrol",
 settlementId:'kingsbridge',
 costs:Object.freeze({grain:4,fish:2}),
 minutes:60,
 reward:Object.freeze({supplies:5}),
 description:'The Kingsbridge garrison needs food before the next patrol leaves. Use its storehouse to provide 4 Grain and 2 Fish.'
});
function completed(state){return !!state&&Array.isArray(state.completedCampaignObjectives)&&state.completedCampaignObjectives.includes(ID)}
function inspect(options){
 options=options||{};
 const state=options.state,settlementId=options.settlementId;
 if(!state||typeof state!=='object')return {ok:false,canComplete:false,reason:'Campaign state is unavailable.'};
 if(settlementId!==OBJECTIVE.settlementId)return {ok:false,canComplete:false,reason:'This contract is only available at Kingsbridge.'};
 if(completed(state))return {ok:true,canComplete:false,completed:true,objectiveId:ID,reason:'The patrol has already been provisioned.'};
 const api=options.resourceApi||root.IronCrownCampaignResources;
 if(!api||typeof api.inspectStorehouseConsumption!=='function')return {ok:false,canComplete:false,reason:'The resource service is unavailable.'};
 const resources=api.inspectStorehouseConsumption(Object.assign({},options,{costs:OBJECTIVE.costs,minutes:OBJECTIVE.minutes}));
 if(!resources.canConsume)return Object.assign({},resources,{ok:false,canComplete:false,objectiveId:ID});
 if(!Number.isFinite(state.supplies)||state.supplies<0||state.supplies>999999-OBJECTIVE.reward.supplies)
  return {ok:false,canComplete:false,objectiveId:ID,reason:'There is no room to receive the supply reward.'};
 return {ok:true,canComplete:true,completed:false,objectiveId:ID,title:OBJECTIVE.title,costs:Object.assign({},OBJECTIVE.costs),minutes:OBJECTIVE.minutes,reward:Object.assign({},OBJECTIVE.reward),reason:'Ready to provision the patrol. Takes one campaign hour.'};
}
function complete(options){
 options=options||{};
 const ready=inspect(options);
 if(!ready.canComplete)return {ok:false,reason:ready.reason,completed:!!ready.completed};
 const state=options.state,api=options.resourceApi||root.IronCrownCampaignResources;
 const completedIds=Array.isArray(state.completedCampaignObjectives)?state.completedCampaignObjectives.filter(id=>typeof id==='string'):[];
 if(completedIds.includes(ID))return {ok:false,reason:'The patrol has already been provisioned.',completed:true};
 const consumed=api.consumeStorehouse(Object.assign({},options,{costs:OBJECTIVE.costs,minutes:OBJECTIVE.minutes}));
 if(!consumed.ok)return {ok:false,reason:consumed.reason};
 state.completedCampaignObjectives=[...new Set(completedIds.concat(ID))].slice(-100);
 state.supplies+=OBJECTIVE.reward.supplies;
 return {ok:true,objectiveId:ID,title:OBJECTIVE.title,costs:Object.assign({},OBJECTIVE.costs),reward:Object.assign({},OBJECTIVE.reward),supplies:state.supplies,minutesSpent:consumed.minutesSpent,day:state.day,minutes:state.minutes};
}
root.IronCrownCampaignObjectives=Object.freeze({ID,OBJECTIVE,inspect,complete});
})(window);
