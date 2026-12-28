'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
function createServer(){
 return http.createServer((request,response)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname)}catch(_){response.writeHead(400);response.end('Bad request');return;}
  if(pathname==='/')pathname='/index.html';
  const filename=path.resolve(ROOT,'.'+pathname);
  if(filename!==ROOT&&!filename.startsWith(ROOT+path.sep)){response.writeHead(403);response.end('Forbidden');return;}
  fs.readFile(filename,(error,data)=>{
   if(error){response.writeHead(404);response.end('Not found');return;}
   response.writeHead(200,{'content-type':mime[path.extname(filename)]||'application/octet-stream','cache-control':'no-store'});
   response.end(data);
  });
 });
}
async function run(){
 const seed={
  version:11,
  state:{
   current:'kingsbridge',freePosition:null,gold:85,troops:12,health:100,day:1,minutes:480,camped:false,supplies:5,lastCompanionPayDay:0,
   inventory:['worn-blade','travel-cloak'],equipment:{weapon:'worn-blade',armour:'travel-cloak',offhand:null},
   discoveries:[],defeatedParties:[],metCaravans:[],houseStanding:{alder:0,veyne:0,rowan:0},audiences:[],
   activePartyIds:[],activeBattle:null,resolvedBattleIds:[],resolvedCampaignEventIds:[],
   characterRoster:{version:2,campaignId:'browser-smoke',nextCharacterSequence:1,nextEventSequence:1,characters:[]}
  }
 };
 const server=createServer();
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const address=server.address(),url='http://127.0.0.1:'+address.port+'/';
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(value=>{if(!sessionStorage.getItem('ironCrownBrowserSeeded')){localStorage.setItem('ironCrownSave',value);sessionStorage.setItem('ironCrownBrowserSeeded','1')}},JSON.stringify(seed));
  await page.goto(url,{waitUntil:'load'});
  const viewportContent=await page.locator('meta[name="viewport"]').getAttribute('content');
  assert.match(viewportContent,/width=device-width/,'the campaign viewport follows the device width');
  assert.doesNotMatch(viewportContent,/maximum-scale\s*=\s*1/i,'mobile zoom is not capped');
  assert.doesNotMatch(viewportContent,/user-scalable\s*=\s*no/i,'user zoom remains available');
  await page.locator('.settlement[aria-label="Kingsbridge"]').waitFor();
  const legend=page.locator('.legend');
  assert.equal(await legend.getAttribute('role'),'group','the map legend is exposed as a named group');
  assert.equal(await legend.getAttribute('aria-label'),'Map marker legend');
  const legendLabels=(await legend.locator('span').allTextContents()).map(value=>value.trim());
  assert.deepEqual(legendLabels,['◉ Your party','⌂ Settlements','◇ Resource sites','? Unexplored landmarks','● Hostile parties','● Neutral caravans','┄ Travel route','Faint labels · Regions']);
  const layerOrder=await page.evaluate(()=>['resourceSites','settlements','roadParties','discoveries','route','player'].map(id=>Array.from(document.querySelector('#world').children).findIndex(node=>node.id===id)));
  assert.ok(layerOrder.every(index=>index>=0),'all map marker layers are mounted');
  assert.deepEqual(layerOrder.slice().sort((a,b)=>a-b),layerOrder,'interactive layers render in the declared visual priority');
  await page.setViewportSize({width:320,height:720});
  const mobileLegend=await page.evaluate(()=>{
   const legend=document.querySelector('.legend'),map=document.querySelector('#mapWrap'),style=getComputedStyle(legend),rect=legend.getBoundingClientRect(),mapRect=map.getBoundingClientRect();
   return {display:style.display,overflowX:style.overflowX,left:rect.left,right:rect.right,bottom:rect.bottom,mapBottom:mapRect.bottom,documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth};
  });
  assert.equal(mobileLegend.display,'flex','the marker legend remains visible on mobile');
  assert.equal(mobileLegend.overflowX,'auto','the mobile legend scrolls rather than hiding marker categories');
  assert.ok(mobileLegend.left>=0&&mobileLegend.right<=mobileLegend.viewportWidth,'the mobile legend stays inside the viewport');
  assert.ok(mobileLegend.bottom<=mobileLegend.mapBottom,'the mobile legend stays inside the map viewport');
  assert.ok(mobileLegend.documentWidth<=mobileLegend.viewportWidth,'the legend does not create page-level horizontal overflow');
  await page.setViewportSize({width:1280,height:900});
  assert.equal(await page.locator('#clock').textContent(),'DAY 1 · 08:00','the seeded campaign save loads');
  await page.locator('.settlement[aria-label="Kingsbridge"]').click();
  await page.locator('#visit').click();
  const townDesktop=await page.locator('#townPanel').evaluate(el=>{const r=el.getBoundingClientRect();return {display:getComputedStyle(el).display,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight}});
  assert.equal(townDesktop.display,'block','settlement activities panel opens on desktop');
  assert.ok(townDesktop.left>=0&&townDesktop.right<=townDesktop.width&&townDesktop.top>=0&&townDesktop.bottom<=townDesktop.height,'desktop settlement panel remains inside the viewport');
  await page.setViewportSize({width:320,height:720});
  const townMobile=await page.locator('#townPanel').evaluate(el=>{const r=el.getBoundingClientRect(),close=el.querySelector('#townClose').getBoundingClientRect();return {display:getComputedStyle(el).display,overflowY:getComputedStyle(el).overflowY,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,closeLeft:close.left,closeRight:close.right,closeTop:close.top,closeBottom:close.bottom,documentWidth:document.documentElement.scrollWidth}});
  assert.equal(townMobile.display,'block','settlement activities panel remains open at 320px');
  assert.equal(townMobile.overflowY,'auto','narrow settlement content remains scrollable');
  assert.ok(townMobile.left>=0&&townMobile.right<=townMobile.width&&townMobile.top>=0&&townMobile.bottom<=townMobile.height,'narrow settlement panel stays within the viewport');
  assert.ok(townMobile.closeLeft>=townMobile.left&&townMobile.closeRight<=townMobile.right&&townMobile.closeTop>=townMobile.top&&townMobile.closeBottom<=townMobile.bottom,'settlement close control stays inside its panel');
  assert.ok(townMobile.documentWidth<=townMobile.width,'settlement panel does not create page-level horizontal overflow');
  await page.setViewportSize({width:1280,height:900});
  await page.locator('#namedRecruitList button').first().waitFor();
  assert.match(await page.locator('#namedRecruitList').textContent(),/Mara Venn/,'Kingsbridge exposes its named candidate');
  await page.locator('#namedRecruitList button').first().click();
  assert.match(await page.locator('#townNote').textContent(),/Mara Venn joined your company/,'the candidate is recruited through the settlement UI');
  await page.locator('#townClose').click();

  await page.locator('#companyButton').click();
  await page.locator('#availablePartyList button').first().waitFor();
  await page.locator('#availablePartyList button').filter({hasText:'Add to party'}).first().click();
  assert.equal(await page.locator('#activePartyCount').textContent(),'1/4','the recruited character joins the active party');
  const goldBeforePay=Number(await page.locator('#gold').textContent());
  const pay=page.locator('#payCompanions');
  assert.equal(await pay.isDisabled(),false,'daily pay is available for the active named party');
  assert.match(await pay.textContent(),/5 gold/);
  await pay.click();
  assert.equal(Number(await page.locator('#gold').textContent()),goldBeforePay-5,'daily pay deducts exactly five gold for one active companion');
  assert.equal(await pay.isDisabled(),true,'the party cannot be paid twice on the same campaign day');
  assert.match(await page.locator('#companyNote').textContent(),/Daily wages paid/);

  await page.locator('#companyClose').click();
  await page.locator('#camp').click();
  await page.locator('#companyButton').click();
  assert.equal(await page.locator('#trainCompanions').isDisabled(),false,'camp training becomes available after establishing camp');
  await page.locator('#trainCompanions').click();
  assert.match(await page.locator('#companyNote').textContent(),/Camp training complete/);
  assert.equal(await page.locator('#clock').textContent(),'DAY 1 · 09:00','training advances one campaign hour');

  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(saved.version,14);
  assert.equal(saved.state.resourceStock['greyhaven-grain'],24);
  assert.equal(saved.state.rawMaterials.grain,0);
  assert.equal(saved.state.lastCompanionPayDay,1);
  assert.equal(saved.state.supplies,3);
  assert.equal(saved.state.minutes,540);
  assert.equal(saved.state.activePartyIds.length,1);
  assert.equal(saved.state.characterRoster.characters[0].name,'Mara Venn');
  const expectedGold=Number(await page.locator('#gold').textContent());
  await page.reload({waitUntil:'load'});
  assert.equal(await page.locator('#clock').textContent(),'DAY 1 · 09:00','campaign time survives browser reload');
  await page.locator('#companyButton').click();
  assert.equal(await page.locator('#activePartyCount').textContent(),'1/4','active-party membership survives browser reload');
  assert.match(await page.locator('#activePartyList').textContent(),/Mara Venn/);
  assert.equal(await page.locator('#payCompanions').isDisabled(),true,'the daily payment guard survives browser reload');
  assert.equal(await page.locator('#trainCompanions').isDisabled(),false,'camp state and remaining supplies survive browser reload');
  assert.equal(Number(await page.locator('#gold').textContent()),expectedGold);
  const standing=await page.locator('#activePartyList .named-recruit-card p').first().textContent();
  assert.doesNotMatch(standing,/Trust 68\/100 · Morale 60\/100/,'payment and training loyalty effects persist with the character');
  await page.locator('#companyClose').click();
  await page.locator('#camp').click();
  await page.locator('#speed').click();
  await page.locator('#speed').click();
  assert.match(await page.locator('#speed').textContent(),/4×/,'travel speed can be raised for the browser route');
  await page.locator('.settlement[aria-label="Oakrest"]').click();
  await page.locator('#travel').click();
  const visibleRoute=page.locator('#route path');
  await visibleRoute.waitFor();
  const routePresentation=await visibleRoute.evaluate(path=>({
   d:path.getAttribute('d'),
   stroke:path.getAttribute('stroke'),
   strokeDasharray:path.getAttribute('stroke-dasharray'),
   strokeWidth:path.getAttribute('stroke-width'),
   fill:path.getAttribute('fill')
  }));
  assert.equal(routePresentation.d,'M650 220 L430 300','the plotted route connects the current settlement to the selected destination');
  assert.equal(routePresentation.stroke,'#f1d58e','the settlement route uses the visible route colour');
  assert.equal(routePresentation.strokeDasharray,'10 8','the active route is visibly distinguished with a dashed line');
  assert.equal(routePresentation.strokeWidth,'4','the active route has a readable map stroke');
  assert.equal(routePresentation.fill,'none','the route is a line rather than a filled shape');
  assert.equal(await page.locator('#camp').isDisabled(),true,'camp is disabled immediately when settlement travel starts');
  assert.equal(await page.locator('#cancel').isDisabled(),false,'the active journey can be cancelled');
  await page.locator('#cancel').click();
  assert.equal(await page.locator('#route path').count(),0,'cancelling travel clears the plotted route');
  assert.equal(await page.locator('#camp').isDisabled(),false,'cancelling travel restores camp controls');
  await page.locator('.settlement[aria-label="Oakrest"]').click();
  await page.locator('#travel').click();
  await page.waitForFunction(()=>document.querySelector('#travelTitle').textContent.includes('arrived at Oakrest'),null,{timeout:15000});
  assert.equal(await page.locator('#route path').count(),0,'arrival clears the completed route line');
  assert.equal(await page.locator('#camp').isDisabled(),false,'arrival restores camp controls');
  await page.locator('#center').click();
  await page.locator('#roamMode').click();
  await page.locator('.roaming-party[aria-label="Redvale Raiders"] circle').click();
  await page.waitForFunction(()=>document.querySelector('#travelSub').textContent.includes('Off-road travel'),null,{timeout:5000});
  assert.equal(await page.locator('#camp').isDisabled(),true,'camp is disabled during off-road travel');
  assert.equal(await page.locator('#payCompanions').isDisabled(),true,'daily payment is disabled during travel');
  await page.locator('#battleOverlay').waitFor({state:'visible',timeout:20000});
  assert.match(await page.locator('#battleTitle').textContent(),/Redvale Raiders/,'reaching the hostile map party opens its campaign battle');
  assert.equal(await page.locator('#payCompanions').isDisabled(),true,'daily payment is disabled during battle');
  assert.equal(await page.locator('#trainCompanions').isDisabled(),true,'camp training is disabled during battle');
  await page.locator('#battlePause').click();
  assert.equal(await page.locator('#battlePause').getAttribute('aria-pressed'),'true','battle pause is exposed accessibly');
  assert.equal(await page.locator('#battleAttack').isDisabled(),true,'combat input is disabled while paused');
  assert.equal(await page.locator('#battleRetreat').isDisabled(),false,'retreat remains available while paused');
  const checkpoint=await page.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.ok(checkpoint.state.activeBattle&&checkpoint.state.activeBattle.pending,'pausing persists an active campaign battle checkpoint');
  await page.reload({waitUntil:'load'});
  await page.locator('#battleOverlay').waitFor({state:'visible',timeout:10000});
  assert.match(await page.locator('#battleTitle').textContent(),/Redvale Raiders/,'the same hostile encounter resumes after browser reload');
  assert.equal(await page.locator('#battlePause').getAttribute('aria-pressed'),'false','a restored battle opens in its active state');
  await page.locator('#battlePause').click();
  assert.equal(await page.locator('#battlePause').getAttribute('aria-pressed'),'true');
  await page.locator('#battlePause').click();
  await page.locator('[data-battle-order="hold"]').click();
  assert.equal(await page.locator('#battleOrder').textContent(),'Hold','the restored battle accepts a player order');
  await page.locator('#battlePause').click();
  await page.locator('#battleRetreat').click();
  await page.locator('#battleResult').waitFor({state:'visible'});
  assert.equal(await page.locator('#battleResultTitle').textContent(),'Retreat','retreat resolves through the campaign battle result path');
  await page.locator('#battleContinue').click();
  await page.locator('#battleOverlay').waitFor({state:'hidden'});
  const battleSaved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(battleSaved.state.activeBattle,null,'resolved battle checkpoint is cleared');
  assert.equal(battleSaved.state.resolvedBattleIds.length,1,'retreat result is recorded exactly once');
  assert.ok(!battleSaved.state.defeatedParties.includes('red-bandits'),'retreat does not mark the hostile party defeated');
  assert.equal(await page.locator('.roaming-party[aria-label="Redvale Raiders"]').count(),1,'the retreated enemy remains on the campaign map');

  const recoverySave=JSON.parse(JSON.stringify(saved));
  recoverySave.state.camped=true;
  recoverySave.state.activePartyIds=[];
  recoverySave.state.activeBattle=null;
  recoverySave.state.characterRoster.characters[0].status='recovering';
  const recoveryContext=await browser.newContext({viewport:{width:900,height:760},serviceWorkers:'block'});
  const recoveryPage=await recoveryContext.newPage(),recoveryErrors=[];
  recoveryPage.setDefaultTimeout(10000);
  recoveryPage.on('pageerror',error=>recoveryErrors.push(error.message));
  await recoveryPage.addInitScript(value=>localStorage.setItem('ironCrownSave',value),JSON.stringify(recoverySave));
  await recoveryPage.goto(url,{waitUntil:'load'});
  await recoveryPage.locator('#rest').waitFor({state:'visible'});
  await recoveryPage.locator('#rest').click();
  assert.equal(await recoveryPage.locator('#clock').textContent(),'DAY 1 · 11:00','two-hour camp rest advances campaign time');
  await recoveryPage.locator('#companyButton').click();
  assert.match(await recoveryPage.locator('#availablePartyList').textContent(),/Mara Venn/,'a recovered companion returns to the available roster');
  await recoveryPage.locator('#availablePartyList button').filter({hasText:'Add to party'}).first().click();
  assert.equal(await recoveryPage.locator('#activePartyCount').textContent(),'1/4','a recovered companion can be reassigned');
  const recoveryResult=await recoveryPage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(recoveryResult.state.characterRoster.characters[0].status,'available','camp recovery persists the available status');
  assert.deepEqual(recoveryErrors,[],'camp recovery browser session has no uncaught page errors');
  await recoveryContext.close();

  const casualtyContext=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const casualtyPage=await casualtyContext.newPage(),casualtyErrors=[];
  casualtyPage.setDefaultTimeout(10000);casualtyPage.on('pageerror',error=>casualtyErrors.push(error.message));
  await casualtyPage.goto(url+'.github/test-fixtures/campaign-battle-casualty.html',{waitUntil:'load'});
  await casualtyPage.locator('#status').waitFor();
  const casualty=await casualtyPage.evaluate(()=>window.casualtyHarness);
  assert.ok(casualty&&casualty.result,'the Chromium fixture executes the actual campaign battle modules');
  assert.ok(casualty.steps<1000,'the real-browser battle simulation reaches a terminal result');
  assert.equal(casualty.result.outcome,'defeat');
  assert.equal(casualty.result.reason,'warband-routed');
  assert.deepEqual(casualty.result.characterOutcomes,[{characterId:casualty.characterId,alive:false,hp:0,maxHp:46}],'the simulation reports the exact named companion casualty');
  assert.equal(casualty.duplicate.duplicate,true,'replaying the same result is rejected as a duplicate');
  assert.equal(casualty.saves,2,'battle start and result each save once; duplicate replay does not save again');
  assert.equal(casualty.save.version,14);
  assert.equal(casualty.save.state.characterRoster.characters[0].status,'recovering','the casualty is persisted as recovering');
  assert.deepEqual(casualty.save.state.activePartyIds,[],'the casualty is removed from the persisted active party');
  assert.equal(casualty.save.state.resolvedBattleIds.length,1,'the battle result is persisted exactly once');
  assert.equal(casualty.save.state.activeBattle,null,'the completed battle checkpoint is cleared');
  await casualtyPage.reload({waitUntil:'load'});
  const reloaded=await casualtyPage.evaluate(()=>window.casualtyHarness);
  assert.equal(reloaded.reloaded,true,'the casualty fixture confirms the browser reload occurred');
  assert.equal(reloaded.save.state.characterRoster.characters[0].status,'recovering','the casualty status survives real browser reload');
  assert.deepEqual(reloaded.save.state.activePartyIds,[],'the active-party removal survives real browser reload');
  await casualtyPage.goto(url,{waitUntil:'load'});
  assert.equal(await casualtyPage.locator('#clock').textContent(),'DAY 1 · 08:00','the persisted casualty save loads into the real campaign UI');
  await casualtyPage.locator('#camp').click();
  await casualtyPage.locator('#rest').click();
  assert.equal(await casualtyPage.locator('#clock').textContent(),'DAY 1 · 10:00','two-hour camp recovery advances campaign time');
  await casualtyPage.locator('#companyButton').click();
  assert.match(await casualtyPage.locator('#availablePartyList').textContent(),/Mara Venn/,'the recovered companion returns to the available roster');
  await casualtyPage.locator('#availablePartyList button').filter({hasText:'Add to party'}).first().click();
  assert.equal(await casualtyPage.locator('#activePartyCount').textContent(),'1/4','the recovered companion can be reassigned through the campaign UI');
  const casualtyAfterRecovery=await casualtyPage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(casualtyAfterRecovery.state.characterRoster.characters[0].status,'available');
  assert.deepEqual(casualtyAfterRecovery.state.activePartyIds,[casualty.characterId]);
  assert.equal(casualtyAfterRecovery.state.resolvedBattleIds.length,1,'the result ledger survives reload and recovery');
  assert.deepEqual(casualtyErrors,[],'live battle casualty and recovery browser session has no uncaught page errors');
  await casualtyContext.close();

  const storeContext=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const storePage=await storeContext.newPage(),storeErrors=[];
  storePage.setDefaultTimeout(10000);storePage.on('pageerror',error=>storeErrors.push(error.message));
  const storeSeed={version:12,state:{current:'kingsbridge',freePosition:null,gold:85,troops:12,health:100,day:1,minutes:480,camped:false,supplies:5,lastCompanionPayDay:0,inventory:['worn-blade','travel-cloak'],equipment:{weapon:'worn-blade',armour:'travel-cloak',offhand:null},discoveries:[],defeatedParties:[],metCaravans:[],houseStanding:{alder:0,veyne:0,rowan:0},audiences:[],resourceStock:{'greyhaven-grain':24},rawMaterials:{grain:10},activePartyIds:[],activeBattle:null,resolvedBattleIds:[],resolvedCampaignEventIds:[],characterRoster:{version:2,campaignId:'storehouse-browser',nextCharacterSequence:1,nextEventSequence:1,characters:[]}}};
  await storePage.addInitScript(value=>{if(!sessionStorage.getItem('storehouseBrowserSeeded')){localStorage.setItem('ironCrownSave',value);sessionStorage.setItem('storehouseBrowserSeeded','1')}},JSON.stringify(storeSeed));
  await storePage.goto(url,{waitUntil:'load'});
  assert.equal(await storePage.locator('#clock').textContent(),'DAY 1 · 08:00','v12 campaign loads before storehouse migration');
  await storePage.locator('.settlement[aria-label="Kingsbridge"]').click();
  await storePage.locator('#visit').click();
  assert.equal(await storePage.locator('#storehouseSection').isVisible(),true,'towns expose the storehouse panel');
  assert.equal(await storePage.locator('#storehouseCapacity').textContent(),'0 / 120');
  await storePage.locator('#storehouseMaterial').selectOption('grain');
  await storePage.locator('#storehouseAmount').fill('5');
  assert.equal(await storePage.locator('#storehouseDeposit').isDisabled(),false,'a valid deposit is enabled when carried material exists');
  await storePage.locator('#storehouseDeposit').click();
  assert.equal(await storePage.locator('#clock').textContent(),'DAY 1 · 08:30','deposit advances exactly 30 campaign minutes');
  let storeSaved=await storePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(storeSaved.version,14,'the storehouse action writes save v14');
  assert.equal(storeSaved.state.rawMaterials.grain,5);
  assert.equal(storeSaved.state.settlementStores.kingsbridge.grain,5);
  assert.equal(storeSaved.state.minutes,510);
  await storePage.locator('#storehouseAmount').fill('2');
  assert.equal(await storePage.locator('#storehouseWithdraw').isDisabled(),false,'withdrawal is enabled when stored stock exists');
  await storePage.locator('#storehouseWithdraw').click();
  assert.equal(await storePage.locator('#clock').textContent(),'DAY 1 · 09:00','withdrawal advances another 30 campaign minutes');
  storeSaved=await storePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(storeSaved.state.rawMaterials.grain,7);
  assert.equal(storeSaved.state.settlementStores.kingsbridge.grain,3);
  assert.equal(storeSaved.state.minutes,540);
  await storePage.locator('#storehouseAmount').fill('11');
  assert.equal(await storePage.locator('#storehouseDeposit').isDisabled(),true,'transfers above ten units are rejected in the UI');
  await storePage.locator('#storehouseAmount').fill('4');
  assert.equal(await storePage.locator('#storehouseWithdraw').isDisabled(),true,'withdrawals cannot exceed stored stock');
  const rejectedStore=await storePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')).state);
  assert.equal(rejectedStore.minutes,540,'rejected transfers do not consume campaign time');
  assert.equal(rejectedStore.rawMaterials.grain,7,'rejected transfers do not change carried materials');
  assert.equal(rejectedStore.settlementStores.kingsbridge.grain,3,'rejected transfers do not change stored materials');
  await storePage.locator('#townClose').click();
  await storePage.reload({waitUntil:'load'});
  await storePage.locator('.settlement[aria-label="Kingsbridge"]').click();
  await storePage.locator('#visit').click();
  assert.equal(await storePage.locator('#clock').textContent(),'DAY 1 · 09:00','campaign time survives storehouse reload');
  assert.match(await storePage.locator('#storehouseInventory').textContent(),/Grain · Carried 7 \/ 99 · Stored 3/,'carried and stored material counts survive reload');
  assert.equal(await storePage.locator('#storehouseCapacity').textContent(),'3 / 120');
  assert.deepEqual(storeErrors,[],'storehouse browser session has no uncaught page errors');
  await storeContext.close();

  const objectiveContext=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const objectivePage=await objectiveContext.newPage(),objectiveErrors=[];
  objectivePage.setDefaultTimeout(10000);objectivePage.on('pageerror',error=>objectiveErrors.push(error.message));
  const objectiveSeed={version:13,state:{current:'kingsbridge',freePosition:null,gold:85,troops:12,health:100,day:1,minutes:480,camped:false,supplies:5,lastCompanionPayDay:0,inventory:['worn-blade','travel-cloak'],equipment:{weapon:'worn-blade',armour:'travel-cloak',offhand:null},discoveries:[],defeatedParties:[],metCaravans:[],houseStanding:{alder:0,veyne:0,rowan:0},audiences:[],resourceStock:{},rawMaterials:{},settlementStores:{kingsbridge:{grain:4,fish:2}},activePartyIds:[],activeBattle:null,resolvedBattleIds:[],resolvedCampaignEventIds:[],characterRoster:{version:2,campaignId:'objective-browser',nextCharacterSequence:1,nextEventSequence:1,characters:[]}}};
  await objectivePage.addInitScript(value=>{if(!sessionStorage.getItem('objectiveBrowserSeeded')){localStorage.setItem('ironCrownSave',value);sessionStorage.setItem('objectiveBrowserSeeded','1')}},JSON.stringify(objectiveSeed));
  await objectivePage.goto(url,{waitUntil:'load'});
  assert.equal(await objectivePage.locator('#clock').textContent(),'DAY 1 · 08:00','v13 campaign loads before objective migration');
  await objectivePage.locator('.settlement[aria-label="Kingsbridge"]').click();
  await objectivePage.locator('#visit').click();
  assert.equal(await objectivePage.locator('#campaignObjectiveSection').isVisible(),true,'Kingsbridge exposes its provisioning contract');
  assert.equal(await objectivePage.locator('#campaignObjectiveComplete').isDisabled(),false,'the contract is available with its required stored materials');
  await objectivePage.locator('#campaignObjectiveComplete').click();
  assert.equal(await objectivePage.locator('#clock').textContent(),'DAY 1 · 09:00','successful provisioning advances exactly one hour');
  assert.equal(await objectivePage.locator('#townSupplies').textContent(),'10','the contract awards five supplies');
  let objectiveSaved=await objectivePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(objectiveSaved.version,14,'the objective writes save v14');
  assert.deepEqual(objectiveSaved.state.completedCampaignObjectives,['kingsbridge-patrol-provisions']);
  assert.equal(objectiveSaved.state.settlementStores.kingsbridge.grain,0);
  assert.equal(objectiveSaved.state.settlementStores.kingsbridge.fish,0);
  assert.equal(objectiveSaved.state.supplies,10);
  await objectivePage.locator('#townClose').click();
  await objectivePage.reload({waitUntil:'load'});
  await objectivePage.locator('.settlement[aria-label="Kingsbridge"]').click();
  await objectivePage.locator('#visit').click();
  assert.equal(await objectivePage.locator('#campaignObjectiveComplete').isDisabled(),true,'a completed objective cannot be repeated after reload');
  assert.match(await objectivePage.locator('#campaignObjectiveStatus').textContent(),/patrol is provisioned/);
  objectiveSaved=await objectivePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(objectiveSaved.state.supplies,10,'reload does not duplicate the reward');
  assert.equal(objectiveSaved.state.minutes,540,'reload does not duplicate the time cost');
  assert.deepEqual(objectiveErrors,[],'provisioning browser session has no uncaught page errors');
  await objectiveContext.close();

  const resourceContext=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const resourcePage=await resourceContext.newPage(),resourceErrors=[];
  resourcePage.setDefaultTimeout(10000);resourcePage.on('pageerror',error=>resourceErrors.push(error.message));
  const resourceSeed={version:11,state:{current:'kingsbridge',freePosition:null,gold:85,troops:12,health:100,day:1,minutes:480,camped:false,supplies:5,lastCompanionPayDay:0,inventory:['worn-blade','travel-cloak'],equipment:{weapon:'worn-blade',armour:'travel-cloak',offhand:null},discoveries:[],defeatedParties:[],metCaravans:[],houseStanding:{alder:0,veyne:0,rowan:0},audiences:[],activePartyIds:[],activeBattle:null,resolvedBattleIds:[],resolvedCampaignEventIds:[],characterRoster:{version:2,campaignId:'resource-browser',nextCharacterSequence:1,nextEventSequence:1,characters:[]}}};
  await resourcePage.addInitScript(value=>{if(!sessionStorage.getItem('resourceBrowserSeeded')){localStorage.setItem('ironCrownSave',value);sessionStorage.setItem('resourceBrowserSeeded','1')}},JSON.stringify(resourceSeed));
  await resourcePage.goto(url,{waitUntil:'load'});
  const fishMarker=resourcePage.locator('.resource-site[aria-label="Kingsbridge Fishery resource site"]');
  await fishMarker.waitFor();await fishMarker.locator('circle').click();
  const resourceDesktop=await resourcePage.locator('#resourcePanel').evaluate(el=>{const r=el.getBoundingClientRect();return {display:getComputedStyle(el).display,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight}});
  assert.equal(resourceDesktop.display,'block','resource information panel opens on desktop');
  assert.ok(resourceDesktop.left>=0&&resourceDesktop.right<=resourceDesktop.width&&resourceDesktop.top>=0&&resourceDesktop.bottom<=resourceDesktop.height,'desktop resource panel remains inside the viewport');
  await resourcePage.setViewportSize({width:320,height:720});
  const resourceMobile=await resourcePage.locator('#resourcePanel').evaluate(el=>{const r=el.getBoundingClientRect(),close=el.querySelector('#resourcePanelClose').getBoundingClientRect();return {display:getComputedStyle(el).display,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,closeLeft:close.left,closeRight:close.right,closeTop:close.top,closeBottom:close.bottom,documentWidth:document.documentElement.scrollWidth}});
  assert.equal(resourceMobile.display,'block','resource information remains open at 320px');
  assert.ok(resourceMobile.left>=0&&resourceMobile.right<=resourceMobile.width&&resourceMobile.top>=0&&resourceMobile.bottom<=resourceMobile.height,'narrow resource panel stays within the viewport');
  assert.ok(resourceMobile.closeLeft>=resourceMobile.left&&resourceMobile.closeRight<=resourceMobile.right&&resourceMobile.closeTop>=resourceMobile.top&&resourceMobile.closeBottom<=resourceMobile.bottom,'resource close control stays inside its panel');
  assert.ok(resourceMobile.documentWidth<=resourceMobile.width,'resource panel does not create page-level horizontal overflow');
  await resourcePage.setViewportSize({width:1280,height:900});
  assert.equal(await resourcePage.locator('#resourcePanelStock').textContent(),'12 / 12');
  assert.equal(await resourcePage.locator('#resourceGather').isDisabled(),true);
  assert.equal(await resourcePage.locator('#resourceTravel').isDisabled(),false);
  await resourcePage.locator('#speed').click();await resourcePage.locator('#speed').click();
  await resourcePage.locator('#resourceTravel').click();
  await resourcePage.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('ironCrownSave')||'null');const p=s&&s.state&&s.state.freePosition;return !!p&&Math.abs(p.x-700)<0.01&&Math.abs(p.y-300)<0.01;},null,{timeout:20000});
  await fishMarker.focus();
  await resourcePage.keyboard.press('Enter');
  assert.equal(await resourcePage.locator('#resourceGather').isDisabled(),false);
  assert.equal(await resourcePage.locator('#resourcePanelDistance').textContent(),'0 map units');
  const before=await resourcePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')).state);
  await resourcePage.locator('#resourceGather').click();
  const after=await resourcePage.evaluate(()=>JSON.parse(localStorage.getItem('ironCrownSave')));
  assert.equal(after.version,14);assert.equal(after.state.resourceStock['kingsbridge-fish'],9);assert.equal(after.state.rawMaterials.fish,3);
  assert.ok(Math.abs((after.state.day*1440+after.state.minutes)-(before.day*1440+before.minutes)-60)<0.001);
  await resourcePage.reload({waitUntil:'load'});
  await fishMarker.focus();
  await resourcePage.keyboard.press('Enter');
  assert.equal(await resourcePage.locator('#resourcePanelStock').textContent(),'9 / 12');
  assert.equal(await resourcePage.locator('#resourcePanelOwned').textContent(),'3 / 99');
  assert.deepEqual(resourceErrors,[]);
  await resourceContext.close();

  const offlineContext=await browser.newContext({viewport:{width:900,height:760},serviceWorkers:'allow'});
  const offlinePage=await offlineContext.newPage(),offlineErrors=[];
  offlinePage.setDefaultTimeout(15000);
  offlinePage.on('pageerror',error=>offlineErrors.push(error.message));
  await offlinePage.goto(url,{waitUntil:'load'});
  await offlinePage.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await offlinePage.reload({waitUntil:'load'});
  await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:15000});
  const controlled=await offlinePage.evaluate(()=>({
   active:!!navigator.serviceWorker.controller,
   scriptURL:navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL
  }));
  assert.equal(controlled.active,true,'the active service worker controls the online campaign page');
  assert.ok(controlled.scriptURL.endsWith('/sw.js'),'the expected campaign service worker controls the page');
  await offlineContext.setOffline(true);
  await offlinePage.reload({waitUntil:'load'});
  await offlinePage.locator('.settlement[aria-label="Kingsbridge"]').waitFor();
  assert.equal(await offlinePage.locator('#clock').textContent(),'DAY 1 · 08:00','the cached campaign shell opens without network access');
  assert.equal(await offlinePage.evaluate(()=>!!navigator.serviceWorker.controller),true,'the cached page remains service-worker controlled offline');
  assert.deepEqual(offlineErrors,[],'offline launch has no uncaught page errors');
  await offlineContext.close();

  assert.deepEqual(errors,[],'the complete travel and battle browser session has no uncaught page errors');
  await context.close();
  console.log('Iron Crown Chromium smoke test passed: recruitment, party, pay, training, travel, battle checkpoint/reload, retreat, recovery, resource gathering and persistence.');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
}
run().catch(error=>{console.error(error);process.exitCode=1});
