(function(root){
'use strict';
const MATERIALS=Object.freeze({grain:'Grain',timber:'Timber',fish:'Fish',stone:'Stone',salt:'Salt',reeds:'Reeds',iron:'Iron',ore:'Ore',wool:'Wool'});
const STOCK_BY_AVAILABILITY=Object.freeze({Abundant:24,Steady:18,Seasonal:12,Valuable:15,Limited:6,Busy:0});
const CAPACITY=99,BATCH_SIZE=3,GATHER_MINUTES=60,MAX_DISTANCE=45;
const STOREHOUSE_CAPACITY=120,TRANSFER_LIMIT=10,TRANSFER_MINUTES=30;
const materialKeys=Object.keys(MATERIALS);
const eligibleSettlement=settlement=>!!settlement&&['town','castle'].includes(settlement.kind)&&typeof settlement.id==='string';
const quantity=(value,maximum)=>Number.isFinite(value)?Math.max(0,Math.min(maximum,Math.floor(value))):0;
function stockFor(site){
 if(!site||!Object.prototype.hasOwnProperty.call(MATERIALS,site.type))return 0;
 return STOCK_BY_AVAILABILITY[site.availability]||0;
}
function emptyStore(){const store={};materialKeys.forEach(type=>{store[type]=0});return store}
function createInitialState(sites,settlements){
 const resourceStock={};
 (Array.isArray(sites)?sites:[]).forEach(site=>{if(site&&typeof site.id==='string')resourceStock[site.id]=stockFor(site)});
 const rawMaterials={};
 materialKeys.forEach(type=>{rawMaterials[type]=0});
 const settlementStores={};
 (Array.isArray(settlements)?settlements:[]).forEach(settlement=>{if(eligibleSettlement(settlement))settlementStores[settlement.id]=emptyStore()});
 return {resourceStock,rawMaterials,settlementStores};
}
function restore(snapshot,sites,settlements){
 const restored=createInitialState(sites,settlements);
 const source=snapshot&&typeof snapshot==='object'?snapshot:{};
 const sourceStock=source.resourceStock&&typeof source.resourceStock==='object'?source.resourceStock:{};
 const sourceMaterials=source.rawMaterials&&typeof source.rawMaterials==='object'?source.rawMaterials:{};
 (Array.isArray(sites)?sites:[]).forEach(site=>{
  if(!site||typeof site.id!=='string')return;
  const value=sourceStock[site.id],maximum=stockFor(site);
  restored.resourceStock[site.id]=Number.isFinite(value)?Math.max(0,Math.min(maximum,Math.floor(value))):maximum;
 });
 materialKeys.forEach(type=>{restored.rawMaterials[type]=quantity(sourceMaterials[type],CAPACITY)});
 const sourceStores=source.settlementStores&&typeof source.settlementStores==='object'?source.settlementStores:{};
 (Array.isArray(settlements)?settlements:[]).forEach(settlement=>{
  if(!eligibleSettlement(settlement))return;
  const sourceStore=sourceStores[settlement.id]&&typeof sourceStores[settlement.id]==='object'?sourceStores[settlement.id]:{};
  let remaining=STOREHOUSE_CAPACITY;
  materialKeys.forEach(type=>{
   const amount=Math.min(remaining,quantity(sourceStore[type],STOREHOUSE_CAPACITY));
   restored.settlementStores[settlement.id][type]=amount;
   remaining-=amount;
  });
 });
 return restored;
}
function snapshot(state,sites,settlements){
 return restore({resourceStock:state&&state.resourceStock,rawMaterials:state&&state.rawMaterials,settlementStores:state&&state.settlementStores},sites,settlements);
}
function inspect(options){
 options=options||{};
 const state=options.state,sites=Array.isArray(options.sites)?options.sites:[];
 const site=sites.find(item=>item&&item.id===options.siteId)||null;
 if(!site)return {ok:false,canGather:false,canTravel:false,reason:'Unknown resource site.'};
 const resource=Object.prototype.hasOwnProperty.call(MATERIALS,site.type)?site.type:null;
 const position=options.position,validPosition=position&&Number.isFinite(position.x)&&Number.isFinite(position.y);
 const distance=validPosition?Math.hypot(site.x-position.x,site.y-position.y):Infinity;
 const withinRange=distance<=MAX_DISTANCE,blocked=!!options.blocked;
 const stockValue=state&&state.resourceStock&&state.resourceStock[site.id];
 const carriedValue=resource&&state&&state.rawMaterials&&state.rawMaterials[resource];
 const stock=Number.isFinite(stockValue)?Math.max(0,Math.floor(stockValue)):stockFor(site);
 const carried=Number.isFinite(carriedValue)?Math.max(0,Math.min(CAPACITY,Math.floor(carriedValue))):0;
 const amount=resource?Math.max(0,Math.min(BATCH_SIZE,stock,CAPACITY-carried)):0;
 const canGather=!!resource&&!blocked&&withinRange&&stock>0&&carried<CAPACITY&&amount>0;
 const canTravel=!!resource&&!blocked&&!!validPosition&&!withinRange&&stock>0&&carried<CAPACITY;
 let reason='Ready to gather '+amount+' '+MATERIALS[resource]+'. Takes one hour.';
 if(!resource)reason='This trade yard is not gatherable.';
 else if(blocked)reason='Gathering and travel are unavailable during travel or battle.';
 else if(!validPosition)reason='Current campaign position is unavailable.';
 else if(!withinRange)reason='Move within '+MAX_DISTANCE+' map units to gather.';
 else if(stock<=0)reason='This site is depleted.';
 else if(carried>=CAPACITY)reason='Your '+MATERIALS[resource]+' carrying capacity is full.';
 return {ok:canGather,canGather,canTravel,siteId:site.id,resource,label:resource?MATERIALS[resource]:null,stock,maxStock:stockFor(site),carried,capacity:CAPACITY,distance,withinRange,amount,reason};
}
function gather(options){
 options=options||{};
 const state=options.state,sites=Array.isArray(options.sites)?options.sites:[];
 if(!state||typeof state!=='object')return {ok:false,reason:'Campaign state is unavailable.'};
 if(!state.resourceStock||typeof state.resourceStock!=='object')state.resourceStock=createInitialState(sites).resourceStock;
 if(!state.rawMaterials||typeof state.rawMaterials!=='object')state.rawMaterials=createInitialState(sites).rawMaterials;
 const ready=inspect(options);
 if(!ready.canGather)return {ok:false,reason:ready.reason};
 if(typeof options.advanceTime!=='function')return {ok:false,reason:'Campaign time service is unavailable.'};
 const elapsed=options.advanceTime(GATHER_MINUTES);
 if(elapsed===false||(elapsed&&elapsed.ok===false))return {ok:false,reason:elapsed&&elapsed.reason?elapsed.reason:'Campaign time could not advance.'};
 state.resourceStock[ready.siteId]=ready.stock-ready.amount;
 state.rawMaterials[ready.resource]=ready.carried+ready.amount;
 return {ok:true,siteId:ready.siteId,resource:ready.resource,label:ready.label,amount:ready.amount,remainingStock:state.resourceStock[ready.siteId],carried:state.rawMaterials[ready.resource],capacity:CAPACITY,day:state.day,minutes:state.minutes,minutesSpent:GATHER_MINUTES};
}
function inspectStorehouse(options){
 options=options||{};
 const state=options.state,settlements=Array.isArray(options.settlements)?options.settlements:[];
 const settlement=settlements.find(item=>item&&item.id===options.settlementId)||null;
 if(!eligibleSettlement(settlement))return {ok:false,canTransfer:false,reason:'This settlement has no storehouse.'};
 if(!state||typeof state!=='object')return {ok:false,canTransfer:false,reason:'Campaign state is unavailable.'};
 if(state.current!==settlement.id||state.freePosition||state.target)return {ok:false,canTransfer:false,settlementId:settlement.id,reason:'You must be at this settlement and not travelling to use its storehouse.'};
 if(options.blocked)return {ok:false,canTransfer:false,settlementId:settlement.id,reason:'Storehouse transfers are unavailable during battle.'};
 const store=state.settlementStores&&state.settlementStores[settlement.id];
 if(!store||typeof store!=='object')return {ok:false,canTransfer:false,settlementId:settlement.id,reason:'Storehouse state is unavailable.'};
 const stored=materialKeys.reduce((sum,type)=>sum+quantity(store[type],STOREHOUSE_CAPACITY),0);
 return {ok:true,canTransfer:true,settlementId:settlement.id,name:settlement.name||settlement.id,stored,capacity:STOREHOUSE_CAPACITY,remaining:STOREHOUSE_CAPACITY-stored};
}
function inspectTransfer(options){
 options=options||{};
 const base=inspectStorehouse(options);
 if(!base.ok)return Object.assign({},base,{canTransfer:false});
 const state=options.state,material=options.material,direction=options.direction,amount=options.amount;
 if(!Object.prototype.hasOwnProperty.call(MATERIALS,material))return Object.assign({},base,{canTransfer:false,reason:'Choose a known raw material.'});
 if(direction!=='deposit'&&direction!=='withdraw')return Object.assign({},base,{canTransfer:false,reason:'Choose deposit or withdrawal.'});
 if(!Number.isInteger(amount)||amount<1||amount>TRANSFER_LIMIT)return Object.assign({},base,{canTransfer:false,reason:'Transfer a whole number from 1 to '+TRANSFER_LIMIT+' units.'});
 const carried=quantity(state.rawMaterials&&state.rawMaterials[material],CAPACITY);
 const stored=quantity(state.settlementStores[base.settlementId][material],STOREHOUSE_CAPACITY);
 if(direction==='deposit'){
  if(carried<amount)return Object.assign({},base,{canTransfer:false,reason:'You do not carry enough '+MATERIALS[material]+'.',material,carried,stored});
  if(base.stored+amount>STOREHOUSE_CAPACITY)return Object.assign({},base,{canTransfer:false,reason:'The storehouse does not have enough free capacity.',material,carried,stored});
 }else{
  if(stored<amount)return Object.assign({},base,{canTransfer:false,reason:'The storehouse does not contain enough '+MATERIALS[material]+'.',material,carried,stored});
  if(carried+amount>CAPACITY)return Object.assign({},base,{canTransfer:false,reason:'Your carrying capacity would be exceeded.',material,carried,stored});
 }
 return Object.assign({},base,{canTransfer:true,material,label:MATERIALS[material],direction,amount,carried,stored,minutes:TRANSFER_MINUTES,reason:'Ready to '+direction+' '+amount+' '+MATERIALS[material]+'. Takes 30 minutes.'});
}
function transfer(options){
 options=options||{};
 const ready=inspectTransfer(options);
 if(!ready.canTransfer)return {ok:false,reason:ready.reason};
 if(typeof options.advanceTime!=='function')return {ok:false,reason:'Campaign time service is unavailable.'};
 let elapsed;
 try{elapsed=options.advanceTime(TRANSFER_MINUTES)}catch(_){return {ok:false,reason:'Campaign time could not advance.'}}
 if(!elapsed||elapsed.ok!==true)return {ok:false,reason:elapsed&&elapsed.reason?elapsed.reason:'Campaign time could not advance.'};
 const state=options.state,store=state.settlementStores[ready.settlementId];
 if(ready.direction==='deposit'){
  state.rawMaterials[ready.material]=ready.carried-ready.amount;
  store[ready.material]=ready.stored+ready.amount;
 }else{
  state.rawMaterials[ready.material]=ready.carried+ready.amount;
  store[ready.material]=ready.stored-ready.amount;
 }
 return {ok:true,settlementId:ready.settlementId,material:ready.material,label:ready.label,direction:ready.direction,amount:ready.amount,carried:state.rawMaterials[ready.material],stored:store[ready.material],storehouseTotal:ready.direction==='deposit'?ready.stored+ready.amount:ready.stored-ready.amount,day:state.day,minutes:state.minutes,minutesSpent:TRANSFER_MINUTES};
}
function inspectStorehouseConsumption(options){
 options=options||{};
 const base=inspectStorehouse(options);
 if(!base.ok)return Object.assign({},base,{canConsume:false});
 const costs=options.costs;
 if(!costs||typeof costs!=='object'||Array.isArray(costs))return Object.assign({},base,{canConsume:false,reason:'A valid material cost is required.'});
 const entries=Object.keys(costs);
 if(!entries.length)return Object.assign({},base,{canConsume:false,reason:'At least one material is required.'});
 const minutes=options.minutes;
 if(!Number.isInteger(minutes)||minutes<1||minutes>1440)return Object.assign({},base,{canConsume:false,reason:'The campaign-time cost is invalid.'});
 const store=options.state.settlementStores[base.settlementId],normalized={};
 for(const material of entries){
  const amount=costs[material];
  if(!Object.prototype.hasOwnProperty.call(MATERIALS,material)||!Number.isInteger(amount)||amount<1||amount>STOREHOUSE_CAPACITY)
   return Object.assign({},base,{canConsume:false,reason:'The material cost is invalid.'});
  const available=quantity(store[material],STOREHOUSE_CAPACITY);
  if(available<amount)return Object.assign({},base,{canConsume:false,reason:'The storehouse needs '+amount+' '+MATERIALS[material]+'; only '+available+' available.',material,required:amount,available});
  normalized[material]=amount;
 }
 return Object.assign({},base,{canConsume:true,costs:normalized,minutes,reason:'Ready to consume the required stored materials.'});
}
function consumeStorehouse(options){
 options=options||{};
 const ready=inspectStorehouseConsumption(options);
 if(!ready.canConsume)return {ok:false,reason:ready.reason};
 if(typeof options.advanceTime!=='function')return {ok:false,reason:'Campaign time service is unavailable.'};
 let elapsed;
 try{elapsed=options.advanceTime(ready.minutes)}catch(_){return {ok:false,reason:'Campaign time could not advance.'}}
 if(!elapsed||elapsed.ok!==true)return {ok:false,reason:elapsed&&elapsed.reason?elapsed.reason:'Campaign time could not advance.'};
 const store=options.state.settlementStores[ready.settlementId],remaining={};
 Object.keys(ready.costs).forEach(material=>{
  store[material]-=ready.costs[material];
  remaining[material]=store[material];
 });
 return {ok:true,settlementId:ready.settlementId,costs:Object.assign({},ready.costs),remaining,day:options.state.day,minutes:options.state.minutes,minutesSpent:ready.minutes};
}
root.IronCrownCampaignResources=Object.freeze({MATERIALS,STOCK_BY_AVAILABILITY,CAPACITY,BATCH_SIZE,GATHER_MINUTES,MAX_DISTANCE,STOREHOUSE_CAPACITY,TRANSFER_LIMIT,TRANSFER_MINUTES,createInitialState,restore,snapshot,inspect,gather,inspectStorehouse,inspectTransfer,transfer,inspectStorehouseConsumption,consumeStorehouse});
})(window);
