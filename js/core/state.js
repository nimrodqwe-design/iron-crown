(function(){
'use strict';
const initialState=()=>{
 const resources=window.IronCrownCampaignResources.createInitialState(window.IronCrownWorld.resourceSites,window.IronCrownWorld.places);
 return {
  current:'greyhaven',freePosition:null,gold:85,troops:12,health:100,supplies:5,
  inventory:['worn-blade','travel-cloak'],equipment:{weapon:'worn-blade',armour:'travel-cloak',offhand:null},
  discoveries:[],defeatedParties:[],metCaravans:[],houseStanding:{alder:0,veyne:0,rowan:0},audiences:[],
  characterRoster:window.IronCrownCharacters.create(),activePartyIds:[],activeBattle:null,resolvedBattleIds:[],
  resolvedCampaignEventIds:[],lastCompanionPayDay:0,completedCampaignObjectives:[],
  resourceStock:resources.resourceStock,rawMaterials:resources.rawMaterials,settlementStores:resources.settlementStores,
  day:1,minutes:480,target:null,progress:0,from:null,to:null,paused:false,camped:false,speed:1,zoom:1,panX:0,panY:0,last:0
 };
};
window.IronCrownState=Object.freeze({createInitialState:initialState,saveVersion:14});
})();
