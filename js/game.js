window.IronCrownEngine.registerModule({
 id:'campaign',
 version:'1.0.0',
 start:function(){
'use strict';
const $=id=>document.getElementById(id);
const places=window.IronCrownWorld.places;
const discoveries=window.IronCrownWorld.discoveries;
const resourceSites=window.IronCrownWorld.resourceSites||[];
const items=window.IronCrownItems;
const byId=id=>places.find(p=>p.id===id);
let state=window.IronCrownState.createInitialState();
let selected=null,selectedResourceSite=null,drag=null,playerGroup=null,roamMode=false,campaignRecruitment=null,partyManager=null,campaignLoyaltyRuntime=null,campaignTraining=null,campaignPayment=null,campaignBattle=null,battleView=null;
const currentPoint=()=>state.freePosition||byId(state.current);
const svgNS='http://www.w3.org/2000/svg';
function node(tag,attrs,parent){let n=document.createElementNS(svgNS,tag);Object.keys(attrs||{}).forEach(k=>n.setAttribute(k,attrs[k]));(parent||$('world')).appendChild(n);return n}
function label(x,y,str,parent){let t=node('text',{x:x,y:y,fill:'#f1e6c9','font-family':'Georgia','font-size':17,'paint-order':'stroke',stroke:'#17231d','stroke-width':4,'stroke-linejoin':'round'},parent);t.textContent=str;return t}
function settlementIcon(p,g){node('circle',{cx:p.x,cy:p.y,r:24,fill:'transparent',stroke:'transparent',class:'hit'},g);node('circle',{cx:p.x,cy:p.y,r:13,fill:'#1a241e',stroke:'#dfd0a7','stroke-width':2},g);
 if(p.kind==='village'){node('path',{d:'M'+(p.x-8)+' '+(p.y+3)+'l8 -9 8 9v8h-16z',fill:'#c69a69',stroke:'#332d20','stroke-width':1.5},g)}
 else if(p.kind==='town'){node('path',{d:'M'+(p.x-9)+' '+(p.y+8)+'v-14h18v14z M'+(p.x-12)+' '+(p.y-6)+'l4 -6h16l4 6z',fill:'#d4bd83',stroke:'#332d20','stroke-width':1.5},g)}
 else{node('path',{d:'M'+(p.x-10)+' '+(p.y+9)+'v-16h20v16z M'+(p.x-12)+' '+(p.y-7)+'v-6h6v6 M'+(p.x-3)+' '+(p.y-7)+'v-6h6v6 M'+(p.x+6)+' '+(p.y-7)+'v-6h6v6',fill:'#b6c0b0',stroke:'#332d20','stroke-width':1.5},g)}
 label(p.x+20,p.y+5,p.name,g);
}
function drawSettlements(){let g=$('settlements');places.forEach(p=>{let group=node('g',{class:'settlement',tabindex:0,role:'button','aria-label':p.name},g);settlementIcon(p,group);group.addEventListener('click',e=>{e.stopPropagation();selectPlace(p)});group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPlace(p)}})})}
function filterResourceSites(){
 const filter=$('resourceFilter').value;
 let visible=0;
 document.querySelectorAll('.resource-site').forEach(group=>{
  const show=filter==='all'||group.getAttribute('data-resource-type')===filter;
  group.style.display=show?'':'none';
  if(show)visible++;
 });
 $('resourceCount').textContent=visible+' of '+resourceSites.length+' sites';
}
function resourceActionBlocked(){return !!state.target||!!(campaignBattle&&campaignBattle.active())}
function updateResourcePanel(){
 if(!selectedResourceSite)return;
 const status=window.IronCrownCampaignResources.inspect({state,sites:resourceSites,siteId:selectedResourceSite.id,position:currentPoint(),blocked:resourceActionBlocked()});
 $('resourcePanelStock').textContent=status.resource?status.stock+' / '+status.maxStock:'Not gatherable';
 $('resourcePanelOwned').textContent=status.resource?status.carried+' / '+status.capacity:'—';
 $('resourcePanelDistance').textContent=Number.isFinite(status.distance)?Math.round(status.distance)+' map units':'—';
 $('resourcePanelStatus').textContent=status.reason;
 const gather=$('resourceGather');gather.disabled=!status.canGather;gather.textContent=status.canGather?'Gather '+status.amount+' '+status.label:'Gather materials';
 const travelButton=$('resourceTravel');travelButton.disabled=!status.canTravel;travelButton.textContent=status.resource&&status.withinRange?'Within gathering range':status.canTravel?'Travel to site':'Travel unavailable';
}
function showResourcePanel(site){
 selectedResourceSite=site;
 const near=byId(site.near);
 $('resourcePanelName').textContent=site.name;
 $('resourcePanelType').textContent=site.type.charAt(0).toUpperCase()+site.type.slice(1);
 $('resourcePanelAvailability').textContent=site.availability;
 $('resourcePanelNear').textContent=near?near.name:'Unknown';
 $('resourcePanelDescription').textContent=site.description;
 $('resourcePanel').classList.add('open');
 $('resourcePanel').setAttribute('aria-hidden','false');
 $('drawer').classList.remove('open');
 $('townPanel').classList.remove('open');
 $('townPanel').setAttribute('aria-hidden','true');
 updateResourcePanel();
 $('resourcePanelClose').focus();
}
function closeResourcePanel(){
 const panel=$('resourcePanel');panel.classList.remove('open');panel.setAttribute('aria-hidden','true');
 selectedResourceSite=null;$('mapWrap').focus();
}
function travelToResourceSite(){
 if(!selectedResourceSite)return;
 const site=selectedResourceSite;
 const status=window.IronCrownCampaignResources.inspect({state,sites:resourceSites,siteId:site.id,position:currentPoint(),blocked:resourceActionBlocked()});
 if(!status.canTravel){notify(status.reason);updateResourcePanel();return;}
 closeResourcePanel();startFreeRoam(site.x,site.y);
}
function gatherResource(){
 if(!selectedResourceSite)return;
 const result=window.IronCrownCampaignResources.gather({state,sites:resourceSites,siteId:selectedResourceSite.id,position:currentPoint(),blocked:resourceActionBlocked(),advanceTime:minutes=>window.IronCrownCampaignTime.advance(state,minutes)});
 if(!result.ok){notify(result.reason);updateResourcePanel();return;}
 updateHud();const saved=save();updateResourcePanel();
 notify(saved?'Gathered '+result.amount+' '+result.label+'. '+result.remainingStock+' remain at the site. One hour passed.':'Gathered '+result.amount+' '+result.label+', but the campaign could not be saved on this device.');
}
function drawResourceSites(){
 const group=$('resourceSites');
 if(!group)return;
 group.replaceChildren();
 const styles={
  grain:{color:'#d8bd69',mark:'✦'},timber:{color:'#83a66b',mark:'♣'},
  fish:{color:'#80b9c5',mark:'≈'},stone:{color:'#b8b8a7',mark:'◆'},
  salt:{color:'#d7d5c7',mark:'✧'},reeds:{color:'#a9b86e',mark:'♧'},
  iron:{color:'#c58b72',mark:'⬟'},ore:{color:'#c2a0b6',mark:'◇'},
  wool:{color:'#d8d0ad',mark:'❖'},trade:{color:'#d6a85f',mark:'⚖'}
 };
 resourceSites.forEach(site=>{
  const style=styles[site.type]||styles.trade;
  const marker=node('g',{class:'resource-site',transform:'translate('+site.x+' '+site.y+')',tabindex:0,role:'button','aria-label':site.name+' resource site'},group);
  marker.setAttribute('data-resource-type',site.type);
  node('circle',{r:17,fill:'#17231f',stroke:style.color,'stroke-width':2.5,'stroke-dasharray':'4 3'},marker);
  const glyph=node('text',{x:0,y:6,'text-anchor':'middle',fill:style.color,'font-family':'Arial','font-size':17,'font-weight':'bold'},marker);
  glyph.textContent=style.mark;
  const title=node('title',{},marker);
  title.textContent=site.name+' · '+site.type+' · '+site.availability;
  label(21,5,site.name,marker);
  const inspect=()=>showResourcePanel(site);
  marker.addEventListener('click',event=>{event.stopPropagation();inspect()});
  marker.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();inspect()}});
 });
}

const roamingParties=[
{id:'red-bandits',name:'Redvale Raiders',kind:'hostile',faction:'Bandits',x:980,y:650,power:8,color:'#d45c50'},
{id:'ashen-patrol',name:'Ashen Patrol',kind:'hostile',faction:'Ashen League',x:1110,y:350,power:13,color:'#668fd0'},
{id:'marcher-patrol',name:'Marcher Outriders',kind:'hostile',faction:'Free Marches',x:1450,y:800,power:17,color:'#a77bd0'},
{id:'west-caravan',name:'Westroad Merchants',kind:'neutral',faction:'Independent',x:340,y:720,power:0,color:'#6fb58a'},
{id:'river-caravan',name:'River Traders',kind:'neutral',faction:'Independent',x:500,y:870,power:0,color:'#6fb58a'}
];
function drawParties(){let g=$('roadParties');g.innerHTML='';roamingParties.forEach(p=>{if(state.defeatedParties.includes(p.id)||state.metCaravans.includes(p.id))return;let group=node('g',{transform:'translate('+p.x+' '+p.y+')',class:'roaming-party',role:'button',tabindex:0,'aria-label':p.name},g);node('circle',{r:19,fill:'#17231f',stroke:p.color,'stroke-width':4},group);if(p.kind==='neutral'){node('rect',{x:-8,y:-6,width:16,height:12,rx:3,fill:p.color,stroke:'#17231f','stroke-width':1.5},group);node('circle',{cx:-5,cy:8,r:2.5,fill:'#17231f'},group);node('circle',{cx:5,cy:8,r:2.5,fill:'#17231f'},group)}else{node('path',{d:'M0 -11L10 8H-10Z',fill:p.color,stroke:'#17231f','stroke-width':2},group);node('path',{d:'M-4 1L4 1',stroke:'#17231f','stroke-width':2},group)}label(23,5,p.name,group);const inspect=()=>notify(p.name+' · '+(p.kind==='neutral'?'Neutral traders — they will not attack.':'Hostile '+p.faction+' force — avoid or meet them with a strong party.'));group.addEventListener('click',inspect);group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}})})}
function processEncounters(x,y){
 let messages=[];
 for(const p of roamingParties){
  if(Math.hypot(p.x-x,p.y-y)>58)continue;
  if(p.kind==='neutral'){
   if(!state.metCaravans.includes(p.id)){
    state.metCaravans.push(p.id);state.supplies+=3;
    messages.push('Met '+p.name+'. The traders shared 3 supplies and continued peacefully.');
   }
   continue;
  }
  if(state.defeatedParties.includes(p.id))continue;
  if(!campaignBattle||!battleView){messages.push('Battle services are unavailable. Your company avoids the encounter.');break;}
  const equipment=equipmentStats();
  const started=campaignBattle.start(p,{
   id:'campaign-hero',name:'Commander',hp:state.health,maxHp:100,
   attack:12+equipment.attack*2,defence:2+equipment.defence,speed:170
  });
  if(!started.ok){messages.push('Could not begin the encounter with '+p.name+': '+started.reason+'.');break;}
  if(!battleView.open({enemyName:p.name,faction:p.faction})){
   const withdrawn=campaignBattle.retreat();
   messages.push(withdrawn.ok?'Battlefield could not be opened. Your company withdrew safely.':'Battlefield could not be opened and the encounter needs recovery.');
  }else{
   $('travelSub').textContent='Battle in progress · '+p.name;
  }
  break;
 }
 if(messages.length){updateHud();updateCampControls();messages.forEach(notify);save();}
}
function drawPlayer(){if(!playerGroup){playerGroup=node('g',{},$('player'));node('circle',{cx:0,cy:5,r:17,fill:'#101712',opacity:.5},playerGroup);node('circle',{r:13,fill:'#e0c37e',stroke:'#201e17','stroke-width':3},playerGroup);node('circle',{r:7,fill:'#e7dfc8',stroke:'#1a241e','stroke-width':2},playerGroup);node('path',{d:'M0 -23L-5 -13H5Z',fill:'#e0c37e',stroke:'#1b211a','stroke-width':1.5},playerGroup);label(-33,-25,'YOU',playerGroup)}let p=currentPoint(),x=p.x,y=p.y;if(state.target&&state.from&&state.to){x=state.from.x+(state.to.x-state.from.x)*state.progress;y=state.from.y+(state.to.y-state.from.y)*state.progress}playerGroup.setAttribute('transform','translate('+x+' '+y+')')}
function drawRoute(){let g=$('route');g.innerHTML='';if(state.target)node('path',{d:'M'+state.from.x+' '+state.from.y+' L'+state.to.x+' '+state.to.y,fill:'none',stroke:state.target==='__free__'?'#9bd0b0':'#f1d58e','stroke-width':4,'stroke-dasharray':'10 8'},g)}
function selectPlace(p){selected=p;$('drawer').classList.add('open');$('kindLabel').textContent=p.kind==='castle'?'Fortification':p.kind==='town'?'Settlement':'Rural holding';$('placeName').textContent=p.name;$('placeTag').textContent=p.kind;$('description').textContent=p.desc;$('faction').textContent=p.faction;$('prosperity').textContent=p.prosperity;$('garrison').textContent=p.garrison+' soldiers';let here=currentPoint(),d=Math.round(Math.hypot(p.x-here.x,p.y-here.y)/10);$('distance').textContent=p.id===state.current?'You are here':d+' leagues (approx.)';$('travel').textContent=p.id===state.current?'Already here':'Travel here';$('travel').disabled=(!state.freePosition&&p.id===state.current)||!!state.target;$('visit').disabled=p.id!==state.current;updateAudiencePanel(p)}
function updateAudiencePanel(p){const houses={kingsbridge:{id:'alder',name:'House Alder',proof:'watchtower'},dunmar:{id:'veyne',name:'House Veyne',proof:'cache'},silverkeep:{id:'rowan',name:'House Rowan',proof:'shrine'}};const h=houses[p.id],btn=$('audience');if(!h){$('houseStanding').textContent='No noble house based here';btn.style.display='none';return}const score=state.houseStanding[h.id]||0;$('houseStanding').textContent=h.name+' · '+score+'/100';btn.style.display=p.id===state.current?'block':'none';btn.disabled=state.audiences.includes(h.id)||!state.discoveries.includes(h.proof);btn.textContent=state.audiences.includes(h.id)?'Audience already held':state.discoveries.includes(h.proof)?'Present evidence to '+h.name:'Find the house evidence first'}
function requestAudience(){if(!selected||selected.id!==state.current)return;const houses={kingsbridge:{id:'alder',name:'House Alder',proof:'watchtower'},dunmar:{id:'veyne',name:'House Veyne',proof:'cache'},silverkeep:{id:'rowan',name:'House Rowan',proof:'shrine'}};const h=houses[selected.id];if(!h||state.audiences.includes(h.id)||!state.discoveries.includes(h.proof)){notify('The house is not ready to hear your petition.');return}state.audiences.push(h.id);state.houseStanding[h.id]=Math.min(100,(state.houseStanding[h.id]||0)+25);$('description').textContent=selected.desc+' The house has examined your evidence and agreed to hear your claim.';updateAudiencePanel(selected);save();notify(h.name+' grants you an audience. Standing +25.')}
function startFreeRoam(x,y){if(state.target){notify('Wait until your current journey ends.');return}state.camped=false;state.target='__free__';updateCampControls();state.from={x:currentPoint().x,y:currentPoint().y};state.to={x,y};state.progress=0;state.last=performance.now();drawRoute();$('drawer').classList.remove('open');$('travelTitle').textContent='Exploring the countryside';$('travelSub').textContent='Off-road travel · terrain affects your pace';$('cancel').disabled=false;roamMode=false;$('roamMode').style.borderColor='#697253';notify('Off-road destination set.');requestAnimationFrame(tick)}
function travel(){if(!selected||(!state.freePosition&&selected.id===state.current)||state.target)return;state.camped=false;state.target=selected.id;updateCampControls();state.from={x:currentPoint().x,y:currentPoint().y};state.freePosition=null;state.to={x:selected.x,y:selected.y};state.progress=0;state.last=performance.now();drawRoute();$('drawer').classList.remove('open');$('travelTitle').textContent='Travelling to '+selected.name;$('travelSub').textContent='Your party is on the road · estimated '+Math.max(8,Math.round(Math.hypot(state.to.x-state.from.x,state.to.y-state.from.y)/28))+' seconds';$('cancel').disabled=false;notify('Route plotted to '+selected.name);requestAnimationFrame(tick)}
function drawDiscoveries(){
 let g=$('discoveries');g.innerHTML='';let here=currentPoint();
 discoveries.forEach(d=>{
  let found=state.discoveries.includes(d.id),near=Math.hypot(d.x-here.x,d.y-here.y)<150;
  if(!found&&!near)return;
  let group=node('g',{transform:'translate('+d.x+' '+d.y+')'},g);
  node('circle',{r:found?15:12,fill:found?'#263b2b':'#17231f',stroke:found?'#d9bd7d':'#d7c58f','stroke-width':2,'stroke-dasharray':found?'none':'3 3'},group);
  label(19,5,found?d.name:'? Unexplored',group);
 });
}
function updateExplorationControls(){
 let here=currentPoint(),available=!!state.freePosition&&!state.target&&discoveries.some(d=>!state.discoveries.includes(d.id)&&Math.hypot(d.x-here.x,d.y-here.y)<=85);
 $('explore').classList.toggle('visible',available);$('explore').disabled=!available;
}
function explore(){
 if(!state.freePosition||state.target){notify('Explore the countryside on foot to search nearby sites.');return}
 let here=currentPoint(),site=discoveries.filter(d=>!state.discoveries.includes(d.id)).map(d=>({site:d,distance:Math.hypot(d.x-here.x,d.y-here.y)})).filter(x=>x.distance<=85).sort((a,b)=>a.distance-b.distance)[0];
 if(!site){notify('There is nothing nearby to investigate.');return}
 let d=site.site;state.discoveries.push(d.id);state.supplies+=3;state.gold+=d.gold;
 const participants=partyManager?partyManager.active().map(character=>character.id):[];
 const loyaltyResult=campaignLoyaltyRuntime&&participants.length?campaignLoyaltyRuntime.record('troops:discovery',participants):null;
 drawDiscoveries();updateExplorationControls();updateHud();renderCompanyPanel();save();
 const companionNote=loyaltyResult&&loyaltyResult.ok?' Active companions learned from the discovery.':'';
 notify((state.discoveries.length===3?'The three proofs are united. Your claim to the Iron Crown can now be heard!':'Discovered '+d.name+'! Found '+d.relic+', 3 supplies and '+d.gold+' gold.')+companionNote);
}
function terrainFactor(x,y){if(x>980&&y<250)return .55;if((x<330&&y>390&&y<640)||(x>790&&y>760)||(x>1400&&y>520))return .72;return 1}
function tick(now){if(!state.target||state.paused)return;let dt=Math.min(80,now-state.last||16);let factor=state.target==='__free__'?terrainFactor(state.to.x,state.to.y):1;state.progress=Math.min(1,state.progress+dt/1000/(Math.max(8,Math.hypot(state.to.x-state.from.x,state.to.y-state.from.y)/28)/state.speed/factor));window.IronCrownCampaignTime.advance(state,dt/1000*1.7*state.speed);if(state.progress>=1){if(state.target==='__free__'){state.freePosition={x:state.to.x,y:state.to.y}}else{state.current=state.target;state.freePosition=null}state.target=null;state.from=state.to=null;state.progress=0;processEncounters(currentPoint().x,currentPoint().y);drawDiscoveries();updateExplorationControls();updateCampControls();$('travelTitle').textContent=state.freePosition?'Your party is exploring the wilderness':'Your party has arrived at '+byId(state.current).name;$('travelSub').textContent='Tap Roam, then choose another point on the map.';$('cancel').disabled=true;save();notify(state.freePosition?'Reached the wilderness.':'Arrived at '+byId(state.current).name);updateHud();drawPlayer();drawRoute();return}state.last=now;drawPlayer();updateHud();requestAnimationFrame(tick)}
function renderNamedRecruitment(){
 const section=$('namedRecruitSection'),list=$('namedRecruitList');
 if(!section||!list)return;
 list.replaceChildren();
 const entries=campaignRecruitment&&selected?campaignRecruitment.listForSettlement(selected.id):[];
 section.style.display=entries.length?'block':'none';
 entries.forEach(entry=>{
  const card=document.createElement('div');card.className='named-recruit-card';
  const details=document.createElement('div');
  const heading=document.createElement('strong');heading.textContent=entry.name+' · '+entry.role;
  const background=document.createElement('p');background.textContent=entry.background+' Motivation: '+entry.motivation+'.';
  details.append(heading,background);
  const button=document.createElement('button');button.className='action';
  if(entry.recruited){button.textContent='Joined';button.disabled=true}
  else if(!entry.quote.ok){button.textContent=entry.quote.reason;button.disabled=true}
  else{button.textContent=entry.quote.cost===0?'Recruit · Free':'Recruit · '+entry.quote.cost+' gold';button.disabled=state.gold<entry.quote.cost;button.addEventListener('click',()=>recruitNamed(entry.id))}
  card.append(details,button);list.append(card);
 });
}
function visit(){if(!selected||selected.id!==state.current)return;$('townTitle').textContent=selected.name;$('townDescription').textContent=selected.desc;$('townPanel').classList.add('open');$('townPanel').setAttribute('aria-hidden','false');$('drawer').classList.remove('open');const hasSmith=['town','castle'].includes(selected.kind);$('recruitSection').style.display=hasSmith?'block':'none';$('blacksmithSection').style.display=hasSmith?'block':'none';$('storehouseSection').style.display=hasSmith?'block':'none';updateTownPanel();$('townNote').textContent='You are visiting '+selected.name+'. Prices are fixed in this first market build.'}
function updateTownPanel(){$('townGold').textContent=state.gold;$('townSupplies').textContent=state.supplies;$('townTroops').textContent=state.troops;$('buySupplies').disabled=state.gold<10||state.supplies>999994;$('sellSupplies').disabled=state.supplies<5;$('recruitSoldier').disabled=state.gold<10||state.troops>=9999;$('tavernRest').disabled=state.gold<5||state.health>=100;updateStorehousePanel();updateCampaignObjectivePanel();renderEquipment();renderNamedRecruitment()}
function updateStorehousePanel(){
 const section=$('storehouseSection'),eligible=!!selected&&selected.id===state.current&&['town','castle'].includes(selected.kind);
 section.style.display=eligible?'block':'none';
 if(!eligible)return;
 const api=window.IronCrownCampaignResources,options={state,settlements:places,settlementId:selected.id,blocked:!!(campaignBattle&&campaignBattle.active())};
 const status=api.inspectStorehouse(options),store=state.settlementStores&&state.settlementStores[selected.id]||{};
 $('storehouseCapacity').textContent=(status.stored||0)+' / '+api.STOREHOUSE_CAPACITY;
 $('storehouseRemaining').textContent=(status.remaining===undefined?api.STOREHOUSE_CAPACITY:status.remaining)+' units';
 const list=$('storehouseInventory');list.textContent='';
 Object.keys(api.MATERIALS).forEach(type=>{
  const row=document.createElement('div');row.className='inventory-row';
  const info=document.createElement('span');
  const carried=Number.isFinite(state.rawMaterials&&state.rawMaterials[type])?state.rawMaterials[type]:0;
  const stored=Number.isFinite(store[type])?store[type]:0;
  info.textContent=api.MATERIALS[type]+' · Carried '+carried+' / '+api.CAPACITY+' · Stored '+stored;
  row.append(info);list.appendChild(row);
 });
 const material=$('storehouseMaterial').value,amount=Number($('storehouseAmount').value);
 const deposit=api.inspectTransfer(Object.assign({},options,{material,amount,direction:'deposit'}));
 const withdraw=api.inspectTransfer(Object.assign({},options,{material,amount,direction:'withdraw'}));
 $('storehouseDeposit').disabled=!deposit.canTransfer;
 $('storehouseWithdraw').disabled=!withdraw.canTransfer;
 $('storehouseDeposit').title=deposit.reason;
 $('storehouseWithdraw').title=withdraw.reason;
 $('storehouseStatus').textContent=!status.ok?status.reason:!Number.isInteger(amount)||amount<1||amount>api.TRANSFER_LIMIT?'Enter a whole number from 1 to '+api.TRANSFER_LIMIT+'.':'Successful transfers take 30 campaign minutes. Rejected transfers cost no time or materials.';
}
function updateCampaignObjectivePanel(){
 const section=$('campaignObjectiveSection'),eligible=!!selected&&selected.id===state.current&&selected.id==='kingsbridge';
 section.style.display=eligible?'block':'none';
 if(!eligible)return;
 const status=window.IronCrownCampaignObjectives.inspect({state,settlements:places,settlementId:selected.id,blocked:!!(campaignBattle&&campaignBattle.active()),resourceApi:window.IronCrownCampaignResources});
 $('campaignObjectiveComplete').disabled=!status.canComplete;
 $('campaignObjectiveComplete').textContent=status.completed?'Patrol provisioned':'Provision patrol · 4 Grain + 2 Fish';
 $('campaignObjectiveStatus').textContent=status.completed?'The patrol is provisioned. Five supplies were added.':status.reason;
}
function completeCampaignObjective(){
 if(!selected)return;
 const result=window.IronCrownCampaignObjectives.complete({state,settlements:places,settlementId:selected.id,blocked:!!(campaignBattle&&campaignBattle.active()),resourceApi:window.IronCrownCampaignResources,advanceTime:minutes=>window.IronCrownCampaignTime.advance(state,minutes)});
 if(!result.ok){updateCampaignObjectivePanel();$('campaignObjectiveStatus').textContent=result.reason;return;}
 updateHud();updateTownPanel();
 const saved=save();
 $('campaignObjectiveStatus').textContent='Patrol provisioned. Five supplies added. One campaign hour passed.'+(saved?'':' The campaign could not be saved on this device.');
}
function transferStorehouse(direction){
 if(!selected)return;
 const result=window.IronCrownCampaignResources.transfer({state,settlements:places,settlementId:selected.id,material:$('storehouseMaterial').value,amount:Number($('storehouseAmount').value),direction,blocked:!!(campaignBattle&&campaignBattle.active()),advanceTime:minutes=>window.IronCrownCampaignTime.advance(state,minutes)});
 if(!result.ok){updateStorehousePanel();$('storehouseStatus').textContent=result.reason;return;}
 updateHud();updateTownPanel();
 const saved=save();
 $('storehouseStatus').textContent=(direction==='deposit'?'Deposited ':'Withdrew ')+result.amount+' '+result.label.toLowerCase()+'. Thirty campaign minutes passed.'+(saved?'':' The campaign could not be saved on this device.');
}
function recruitNamed(candidateId){
 if(!campaignRecruitment||!selected||selected.id!==state.current)return;
 const result=campaignRecruitment.recruit(candidateId,selected.id);
 if(!result.ok){$('townNote').textContent=result.reason;notify(result.reason);updateTownPanel();return}
 updateHud();updateTownPanel();renderCompanyPanel();save();
 $('townNote').textContent=result.character.name+' joined your company for '+result.cost+' gold.';
}
function updateCompanyButton(){
 const button=$('companyButton');if(!button)return;
 const active=partyManager?partyManager.active().length:0,total=state.characterRoster.list().length,limit=partyManager?partyManager.maxSize:4;
 button.setAttribute('aria-label','Open company roster. '+active+' of '+limit+' active; '+total+' named recruits.');
 button.title='Company · '+active+'/'+limit+' active';
}
function updateTrainingControl(){
 const button=$('trainCompanions');if(!button)return;
 const availability=campaignTraining?campaignTraining.availability():{ok:false,reason:'Training is not ready.'};
 button.disabled=!availability.ok;
 button.title=availability.ok?'Costs 2 supplies and advances campaign time by one hour.':availability.reason;
 button.setAttribute('aria-label',availability.ok?'Train active companions; costs 2 supplies and one hour.':'Training unavailable. '+availability.reason);
}
function updatePaymentControl(){
 const button=$('payCompanions');if(!button)return;
 const availability=campaignPayment?campaignPayment.availability():{ok:false,reason:'Payment is not ready.'};
 button.disabled=!availability.ok;
 button.textContent=availability.ok?'Pay active companions · '+availability.cost+' gold':'Pay active companions';
 button.title=availability.ok?'Daily wages: '+availability.cost+' gold for '+availability.participantIds.length+' active companions.':availability.reason;
 button.setAttribute('aria-label',availability.ok?'Pay daily wages to active companions; costs '+availability.cost+' gold.':'Payment unavailable. '+availability.reason);
}
function createPartyCard(character,isActive){
 const card=document.createElement('div');card.className='named-recruit-card';
 const details=document.createElement('div'),heading=document.createElement('strong'),summary=document.createElement('p');
 heading.textContent=character.name+' · '+character.role;
 summary.textContent='Motivation: '+character.motivation+' · Trust '+character.trust+'/100 · Morale '+character.morale+'/100';
 details.append(heading,summary);
 const button=document.createElement('button');button.className='action';
 if(isActive){button.textContent='Remove from party';button.addEventListener('click',()=>changeParty('remove',character.id))}
 else if(character.status==='recovering'){button.textContent='Recovering';button.disabled=true;button.title='This character must recover before rejoining the active party'}
 else{
  button.textContent='Add to party';
  button.disabled=partyManager.active().length>=partyManager.maxSize;
  if(button.disabled)button.title='The active party is full';
  button.addEventListener('click',()=>changeParty('assign',character.id));
 }
 card.append(details,button);return card;
}
function renderCompanyPanel(){
 if(!partyManager)return;
 const entries=partyManager.list(),active=partyManager.active(),activeIds=new Set(active.map(character=>character.id));
 $('activePartyCount').textContent=active.length+'/'+partyManager.maxSize;
 $('rosterCount').textContent=entries.length;
 $('companyTroops').textContent=state.troops;
 const activeList=$('activePartyList'),availableList=$('availablePartyList');
 activeList.replaceChildren();availableList.replaceChildren();
 if(!active.length){const empty=document.createElement('p');empty.className='company-empty';empty.textContent='No named characters are assigned yet. Recruit someone at a settlement, then add them here.';activeList.append(empty)}
 active.forEach(character=>activeList.append(createPartyCard(character,true)));
 const available=entries.filter(character=>!activeIds.has(character.id));
 if(!available.length){const empty=document.createElement('p');empty.className='company-empty';empty.textContent='No unassigned named recruits.';availableList.append(empty)}
 available.forEach(character=>availableList.append(createPartyCard(character,false)));
 updateCompanyButton();updateTrainingControl();updatePaymentControl();
}
function changeParty(action,id){
 if(!partyManager)return;
 const result=action==='assign'?partyManager.assign(id):partyManager.remove(id);
 $('companyNote').textContent=result.ok?(action==='assign'?result.character.name+' joined the active party.':result.character.name+' left the active party.'):result.reason;
 if(result.ok)save();
 renderCompanyPanel();updateCompanyButton();
}
function openCompanyPanel(){
 $('drawer').classList.remove('open');
 $('resourcePanel').classList.remove('open');$('resourcePanel').setAttribute('aria-hidden','true');
 $('townPanel').classList.remove('open');$('townPanel').setAttribute('aria-hidden','true');
 renderCompanyPanel();
 $('companyPanel').classList.add('open');$('companyPanel').setAttribute('aria-hidden','false');
 $('companyClose').focus();
}
function closeCompanyPanel(){
 $('companyPanel').classList.remove('open');$('companyPanel').setAttribute('aria-hidden','true');
 $('companyButton').focus();
}
function equipmentStats(){return Object.values(state.equipment).reduce((sum,id)=>{const item=items[id];if(item){sum.attack+=item.attack;sum.defence+=item.defence}return sum},{attack:0,defence:0})}
function renderEquipment(){const stats=equipmentStats();$('equipmentStats').textContent='Equipment bonuses · Attack +'+stats.attack+' · Defence +'+stats.defence;const list=$('inventoryList');list.textContent='';state.inventory.forEach(id=>{const item=items[id];if(!item)return;const row=document.createElement('div');row.className='inventory-row';const info=document.createElement('span');const slot=Object.keys(state.equipment).find(key=>state.equipment[key]===id);info.textContent=item.name+' · '+item.slot+(slot?' · Equipped':'');const button=document.createElement('button');button.className='action';button.textContent=slot?'Equipped':'Equip';button.disabled=!!slot;button.addEventListener('click',()=>equipItem(id));row.append(info,button);list.appendChild(row)});Object.keys(items).filter(id=>items[id].shop).forEach(id=>{const item=items[id],button=$('buy-'+id);if(button)button.disabled=state.gold<item.price||state.inventory.includes(id)})}
function buyEquipment(id){const item=items[id];if(!item||!item.shop||!selected||selected.id!==state.current||!['town','castle'].includes(selected.kind)||state.inventory.includes(id)||state.gold<item.price)return;state.gold-=item.price;state.inventory.push(id);updateHud();updateTownPanel();save();$('townNote').textContent='Purchased '+item.name+' for '+item.price+' gold. Equip it from your inventory.'}
function equipItem(id){const item=items[id];if(!item||!state.inventory.includes(id)||!Object.prototype.hasOwnProperty.call(state.equipment,item.slot))return;state.equipment[item.slot]=id;updateTownPanel();save();$('townNote').textContent=item.name+' equipped. '+item.slot+' slot updated.'}
function closeTown(){$('townPanel').classList.remove('open');$('townPanel').setAttribute('aria-hidden','true')}
function buySupplies(){if(state.gold<10)return;state.gold-=10;state.supplies+=5;updateHud();updateTownPanel();save();$('townNote').textContent='Bought 5 supplies for 10 gold.'}
function sellSupplies(){if(state.supplies<5)return;state.supplies-=5;state.gold+=5;updateHud();updateTownPanel();save();$('townNote').textContent='Sold 5 supplies for 5 gold.'}
function recruitSoldier(){if(!selected||selected.id!==state.current||!['town','castle'].includes(selected.kind)||state.gold<10||state.troops>=9999)return;state.gold-=10;state.troops++;updateHud();updateTownPanel();save();$('townNote').textContent='One soldier has joined your company.'}
function tavernRest(){if(state.gold<5||state.health>=100)return;const elapsed=window.IronCrownCampaignTime.advance(state,60);if(!elapsed.ok){notify(elapsed.reason);return}state.gold-=5;state.health=Math.min(100,state.health+15);updateHud();updateTownPanel();save();$('townNote').textContent='You rested for an hour. Health restored by 15.'}
function cancel(){if(!state.target)return;state.target=null;state.from=state.to=null;state.progress=0;$('cancel').disabled=true;$('travelTitle').textContent=state.freePosition?'Your party is in the wilderness':'Your party is at '+byId(state.current).name;$('travelSub').textContent='Journey cancelled.';drawPlayer();drawRoute();updateCampControls();save();updateHud();notify('Journey cancelled')}
function updateCampControls(){$('camp').textContent=state.camped?'Break camp':'Camp';$('camp').disabled=!!state.target;$('rest').classList.toggle('visible',state.camped);$('rest').disabled=!!state.target||!state.camped;updateTrainingControl();updatePaymentControl()}
function camp(){if(state.target){notify('You cannot make camp while travelling.');return}state.camped=!state.camped;updateCampControls();save();notify(state.camped?'Camp established. Your party can rest here.':'Camp broken. Ready to travel.')}
function rest(){if(!state.camped||state.target)return;const elapsed=window.IronCrownCampaignTime.advance(state,120);if(!elapsed.ok){notify(elapsed.reason);return}state.health=Math.min(100,state.health+5);const recovered=campaignBattle?campaignBattle.recoverAtCamp():[];updateHud();renderCompanyPanel();save();notify(recovered.length?'Two hours pass. '+recovered.map(character=>character.name).join(', ')+' recovered and can rejoin your active party.':'Two hours pass. Your party has rested.')}
function trainCompanions(){
 if(!campaignTraining)return;
 const result=campaignTraining.train();
 if(!result.ok){$('companyNote').textContent=result.reason;updateTrainingControl();return}
 $('companyNote').textContent='Camp training complete. Active companions improved their trust and morale; 2 supplies and one hour were spent.';
 updateHud();renderCompanyPanel();updateCampControls();save();
 notify('Training complete for '+result.participantIds.length+' active companion(s).');
}
function payCompanions(){
 if(!campaignPayment)return;
 const result=campaignPayment.pay();
 if(!result.ok){$('companyNote').textContent=result.reason;updatePaymentControl();return}
 $('companyNote').textContent='Daily wages paid. '+result.goldSpent+' gold paid to '+result.participantIds.length+' active named companion(s).';
 updateHud();renderCompanyPanel();updateCampControls();save();
 notify('Daily companion wages paid: '+result.goldSpent+' gold.');
}
function updateHud(){let p=currentPoint();const values={crownProgress:state.discoveries.length+'/3',gold:state.gold,troops:state.troops,health:state.health,currentName:state.target?'On the move':state.freePosition?'The Wilderness':p.name,currentSub:(state.target?'Travelling party · '+(state.target==='__free__'?'open country':state.to.name):state.freePosition?'Unclaimed countryside':p.faction+' · '+(p.kind==='town'?'Market town':p.kind==='castle'?'Fortress':'Village'))+' · Supplies '+state.supplies,clock:'DAY '+state.day+' · '+String(Math.floor(state.minutes/60)).padStart(2,'0')+':'+String(Math.floor(state.minutes%60)).padStart(2,'0')};Object.keys(values).forEach(id=>{const el=$(id),value=String(values[id]);if(el.textContent!==value)el.textContent=value});updateCompanyButton();if(selectedResourceSite)updateResourcePanel()}
const saveSystem=window.IronCrownSave.create({getState:()=>state,getPlace:byId,getDiscoveryIds:()=>discoveries.map(site=>site.id),getItemIds:slot=>Object.keys(items).filter(id=>!slot||items[id].slot===slot),resourceApi:window.IronCrownCampaignResources,getResourceSites:()=>resourceSites,getSettlements:()=>places,getCharacterRoster:()=>state.characterRoster.snapshot(),setCharacterRoster:snapshot=>{state.characterRoster=window.IronCrownCharacters.restore(snapshot,{onWarning:message=>notify(message)})},createCharacterRoster:()=>window.IronCrownCharacters.create(),notify,version:window.IronCrownState.saveVersion});
function save(){state.activeBattle=campaignBattle&&typeof campaignBattle.serialize==='function'?campaignBattle.serialize():null;return saveSystem.save()}
function load(){return saveSystem.load()}
function notify(s){let t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2100)}
const wrap=$('mapWrap'),world=$('world');
function applyView(){let minX=1600-1600*state.zoom,minY=1000-1000*state.zoom;state.panX=Math.max(minX,Math.min(0,state.panX));state.panY=Math.max(minY,Math.min(0,state.panY));world.setAttribute('transform','translate('+state.panX+' '+state.panY+') scale('+state.zoom+')')}
function zoom(f){let old=state.zoom;state.zoom=Math.max(.7,Math.min(1.8,state.zoom*f));let cx=800,cy=500;state.panX=cx-(cx-state.panX)*state.zoom/old;state.panY=cy-(cy-state.panY)*state.zoom/old;applyView()}
function center(){let p=currentPoint();state.panX=800-p.x*state.zoom;state.panY=500-p.y*state.zoom;applyView()}
wrap.addEventListener('pointerdown',e=>{if(e.target.closest('.settlement,.resource-site'))return;let r=wrap.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,px:state.panX,py:state.panY,sx:1600/r.width,sy:1000/r.height,moved:false};wrap.classList.add('drag');wrap.setPointerCapture(e.pointerId)});
let panFrame=0,pendingPointer=null;wrap.addEventListener('pointermove',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;pendingPointer={x:e.clientX,y:e.clientY};if(panFrame)return;panFrame=requestAnimationFrame(()=>{panFrame=0;if(!drag||!pendingPointer)return;state.panX=drag.px+(pendingPointer.x-drag.x)*drag.sx;state.panY=drag.py+(pendingPointer.y-drag.y)*drag.sy;pendingPointer=null;applyView()})});
wrap.addEventListener('pointerup',e=>{if(drag&&!drag.moved&&roamMode&&!e.target.closest('.settlement,.resource-site')){let pt=$('map').createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;let q=pt.matrixTransform($('map').getScreenCTM().inverse());let x=(q.x-state.panX)/state.zoom,y=(q.y-state.panY)/state.zoom;if(x>20&&x<1580&&y>20&&y<980)startFreeRoam(x,y)}drag=null;wrap.classList.remove('drag')});['pointercancel','lostpointercapture'].forEach(k=>wrap.addEventListener(k,()=>{drag=null;wrap.classList.remove('drag')}));
wrap.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.08:.92)},{passive:false});
$('resourcePanelClose').onclick=closeResourcePanel;
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;if($('companyPanel').classList.contains('open')){event.preventDefault();closeCompanyPanel();return}if($('resourcePanel').classList.contains('open')){event.preventDefault();closeResourcePanel()}});
$('resourceFilter').addEventListener('change',filterResourceSites);$('resourcePanelClose').onclick=closeResourcePanel;$('resourceTravel').onclick=travelToResourceSite;$('resourceGather').onclick=gatherResource;$('storehouseMaterial').addEventListener('change',updateStorehousePanel);$('storehouseAmount').addEventListener('input',updateStorehousePanel);$('storehouseDeposit').onclick=()=>transferStorehouse('deposit');$('storehouseWithdraw').onclick=()=>transferStorehouse('withdraw');$('campaignObjectiveComplete').onclick=completeCampaignObjective;
$('companyButton').onclick=openCompanyPanel;$('companyClose').onclick=closeCompanyPanel;$('townClose').onclick=closeTown;$('buy-worn-sword').onclick=()=>buyEquipment('worn-sword');$('buy-iron-sword').onclick=()=>buyEquipment('iron-sword');$('buy-padded-armour').onclick=()=>buyEquipment('padded-armour');$('buy-round-shield').onclick=()=>buyEquipment('round-shield');$('buySupplies').onclick=buySupplies;$('sellSupplies').onclick=sellSupplies;$('recruitSoldier').onclick=recruitSoldier;$('tavernRest').onclick=tavernRest;$('audience').onclick=requestAudience;$('explore').onclick=explore;$('roamMode').onclick=()=>{roamMode=!roamMode;$('roamMode').style.borderColor=roamMode?'#e0c37e':'#697253';notify(roamMode?'Roam mode: tap open ground to set a destination.':'Roam mode off.')};$('zoomIn').onclick=()=>zoom(1.18);$('zoomOut').onclick=()=>zoom(.85);$('center').onclick=center;$('travel').onclick=travel;$('camp').onclick=camp;$('rest').onclick=rest;$('trainCompanions').onclick=trainCompanions;$('payCompanions').onclick=payCompanions;$('visit').onclick=visit;$('close').onclick=()=>$('drawer').classList.remove('open');$('cancel').onclick=cancel;
$('pause').onclick=()=>{state.paused=!state.paused;$('pause').textContent=state.paused?'▶ Resume':'Ⅱ Pause';if(state.target){state.last=performance.now();if(!state.paused)requestAnimationFrame(tick)}};
$('speed').onclick=()=>{state.speed=state.speed===1?2:state.speed===2?4:1;$('speed').textContent='▶▶ '+state.speed+'×'};
load();partyManager=window.IronCrownParty.create({roster:state.characterRoster,getActiveIds:()=>state.activePartyIds,setActiveIds:ids=>{state.activePartyIds=ids},maxSize:4});campaignLoyaltyRuntime=window.IronCrownCampaignLoyaltyRuntime.create({roster:state.characterRoster,getResolvedEventIds:()=>state.resolvedCampaignEventIds,setResolvedEventIds:ids=>{state.resolvedCampaignEventIds=ids}});campaignRecruitment=window.IronCrownCampaignRecruitment.create({roster:state.characterRoster,candidates:window.IronCrownRecruitCandidates,getGold:()=>state.gold,setGold:value=>{state.gold=value},getReputation:()=>50});campaignBattle=window.IronCrownCampaignBattle.create({simulation:window.IronCrownBattleSimulation.create(),roster:state.characterRoster,party:partyManager,getState:()=>state,save});campaignTraining=window.IronCrownCampaignTraining.create({getState:()=>state,party:partyManager,loyalty:campaignLoyaltyRuntime,isBattleActive:()=>campaignBattle&&campaignBattle.active()});campaignPayment=window.IronCrownCampaignPayment.create({getState:()=>state,party:partyManager,loyalty:campaignLoyaltyRuntime,isBattleActive:()=>campaignBattle&&campaignBattle.active()});battleView=window.IronCrownBattleView.create({controller:campaignBattle,document,returnFocus:$('mapWrap'),elements:{root:$('battleOverlay'),canvas:$('battleCanvas'),title:$('battleTitle'),subtitle:$('battleSubtitle'),heroHealth:$('battleHeroHealth'),friendlyCount:$('battleFriendlyCount'),enemyCount:$('battleEnemyCount'),order:$('battleOrder'),message:$('battleMessage'),result:$('battleResult'),resultTitle:$('battleResultTitle'),resultText:$('battleResultText'),continueButton:$('battleContinue'),retreatButton:$('battleRetreat'),attackButton:$('battleAttack'),pauseButton:$('battlePause'),moveButtons:Array.from(document.querySelectorAll('[data-battle-move]')),orderButtons:Array.from(document.querySelectorAll('[data-battle-order]'))},onCheckpoint:save,onComplete:result=>{drawParties();renderCompanyPanel();updateCompanyButton();updateHud();updateCampControls();$('travelSub').textContent=result.outcome==='victory'?'The road is clear. The hostile party has been defeated.':'Your company has returned from the battlefield.'}});drawSettlements();drawResourceSites();filterResourceSites();drawParties();drawPlayer();drawDiscoveries();updateExplorationControls();updateHud();updateCampControls();$('travelTitle').textContent=state.freePosition?'Your party is in the wilderness':'Your party is at '+byId(state.current).name;applyView();center();window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});window.addEventListener('resize',applyView);
if(state.activeBattle){
 const restored=campaignBattle.restore(state.activeBattle);
 if(restored){
  const pending=campaignBattle.getPending();
  if(battleView.open({enemyName:pending.enemyName}))notify('Resumed your unfinished battle at '+pending.enemyName+'.');
  else notify('The saved battle is restored but this browser cannot run its animation loop. The checkpoint remains saved for a supported browser.');
 }else{state.activeBattle=null;save();notify('An unfinished battle checkpoint was invalid or no longer matched your party. The campaign was preserved; the encounter can be started again.');}
}
if(typeof window.setInterval==='function')window.setInterval(()=>{if(campaignBattle&&campaignBattle.active())save()},5000);
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }
});
window.IronCrownEngine.start();
