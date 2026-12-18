const express=require("express"),path=require("node:path"),crypto=require("node:crypto");
const app=express();app.use(express.json({limit:"256kb"}));app.use(express.static(path.join(__dirname,"public")));
const defs=[["vald","Вальден",12000],["elm","Ельмарк",9500],["rav","Равенгард",15000],["nord","Нордвік",8000],["grey","Сірі Землі",7000],["lorn","Лорнія",18000],["crown","Коронні Долини",22000],["arden","Арден",11000],["south","Південний Берег",14000],["sea","Морська Марка",9000],["tarn","Тарнія",13000],["east","Східні Межі",6500],["eld","Сніговерх",10000]];
const cityRegion={vald:"vald",vald2:"vald",vald3:"vald",elm:"elm",elm2:"elm",elm3:"elm",rav:"rav",rav2:"rav",rav3:"rav",nord:"nord",nord2:"nord",nord3:"nord",grey:"grey",grey2:"grey",grey3:"grey",lorn:"lorn",lorn2:"lorn",lorn3:"lorn",crown:"crown",crown2:"crown",crown3:"crown",arden:"arden",arden2:"arden",arden3:"arden",south:"south",south2:"south",south3:"south",sea:"sea",sea2:"sea",sea3:"sea",tarn:"tarn",tarn2:"tarn",tarn3:"tarn",east:"east",east2:"east",east3:"east",eld:"eld",eld2:"eld",eld3:"eld"};
const costs={farm:{wood:50,stone:50,gold:50},livestock:{wood:45,stone:15},well:{wood:25,stone:15},lumber:{wood:30,stone:10},smithy:{wood:45,stone:30,iron:10},barracks:{wood:60,stone:50,iron:15},stable:{wood:55,stone:25}};
const buildingNames={farm:"Ферма рослинництва",livestock:"Тваринницька ферма",well:"Колодязь",lumber:"Лісопилка",smithy:"Кузня",barracks:"Казарми",stable:"Кінниця"};
const DAY_MS=3000;
const MINE_REGIONS=["vald","elm","rav","nord","grey","lorn","crown","arden","south","sea","tarn","east","eld"];
const mineCoordinates={
 // Гірські регіони: Равенгард, Нордвік і Східний Замок — по три шахти.
 // В усіх інших регіонах — по дві. Координати фіксовані.
 vald:[[96.3,271.2],[140.2,228.6]],
 elm:[[48.4,145.7],[110.3,110.4]],
 rav:[[132.1,86.8],[196.3,111.6],[213.6,71]],
 nord:[[228.7,141.7],[269.5,109.5],[283.8,168.6]],
 grey:[[87.7,302.6],[124.4,346.1]],
 lorn:[[183,302.1],[223,273.4]],
 crown:[[272.4,285.1],[277.3,260.9]],
 arden:[[216.2,230.5],[276.2,202.5]],
 south:[[60.6,179.1],[100.9,197.9]],
 sea:[[319.3,210.6],[355.1,187.1]],
 tarn:[[157,192.3],[183.8,151.6]],
 east:[[324.4,108.6],[328.3,144.2],[365.1,144.8]],
 eld:[[391.5,206],[410.5,155.7]]
};
function mineStorageCapacity(level){return level===1?500:level===2?750:1000;}
function createMines(){return MINE_REGIONS.flatMap(regionId=>mineCoordinates[regionId].map(([x,y],index)=>({id:regionId+"-mine-"+(index+1),regionId,x,y,owner:null,level:1,working:index<4,resources:{stone:0,ironOre:0,goldOre:0}})));}
const INFINITE_RESOURCES=false;
const INFINITE_TROOPS=true;
const INFINITE_AMOUNT=999999999;
function refillInfiniteResources(k){if(!INFINITE_RESOURCES)return;for(const state of Object.values(k.cityStates||{})){state.resources=state.resources||{};for(const key of Object.keys(defaultResources))state.resources[key]=INFINITE_AMOUNT;}if(k.cityStates?.[k.capital])k.resources=k.cityStates[k.capital].resources;}
const defaultResources={gold:500,food:300,bread:300,water:500,wood:200,stone:150,iron:100,ironOre:0,goldOre:0,horses:0,wheat:0,barley:0,vegetables:0,milk:0,wool:0,meat:0,swords:0,helmets:0,armor:0,spears:0,shields:0,bows:0,arrows:0};
function ensureCityState(k,cityId){if(!k.cityStates)k.cityStates={};if(!k.cityStates[cityId])k.cityStates[cityId]={buildings:[],construction:[],garrison:{infantry:0,cavalry:0,archer:0},resources:Object.fromEntries(Object.keys(defaultResources).map(key=>[key,0]))};const state=k.cityStates[cityId];state.buildings=state.buildings||[];if(cityId===k.capital&&!state.buildings.includes("farm"))state.buildings.push("farm");if(cityId===k.capital&&!state.buildings.includes("livestock"))state.buildings.push("livestock");if(!state.buildings.includes("well"))state.buildings.push("well");state.construction=state.construction||[];state.garrison=state.garrison||{infantry:0,cavalry:0,archer:0};state.resources=state.resources||Object.fromEntries(Object.keys(defaultResources).map(key=>[key,0]));state.farmFields=Array.isArray(state.farmFields)?state.farmFields:[{id:"initial",crop:null,remainingDays:0}];state.farmFieldConstruction=Array.isArray(state.farmFieldConstruction)?state.farmFieldConstruction:[];state.animalPens=Array.isArray(state.animalPens)?state.animalPens:[{id:"animal-initial",species:null,animals:0,remainingDays:0}];state.animalPenConstruction=Array.isArray(state.animalPenConstruction)?state.animalPenConstruction:[];state.farmSellPercent=Number.isInteger(state.farmSellPercent)?Math.max(0,Math.min(100,state.farmSellPercent)):0;state.waterSellPercent=Number.isInteger(state.waterSellPercent)?Math.max(0,Math.min(100,state.waterSellPercent)):0;for(const key of Object.keys(defaultResources))if(!Number.isFinite(state.resources[key]))state.resources[key]=0;return state;}
const buildingDays={farm:3,livestock:10,well:2,lumber:3,smithy:5,barracks:4,stable:4};
const cropRules={wheat:{days:10,yield:40,price:2},barley:{days:10,yield:40,price:2},vegetables:{days:8,yield:40,price:2}};
const cropNames={wheat:"пшениця",barley:"ячмінь",vegetables:"овочі"};
const animalRules={cow:{name:"корова",capacity:10,days:7,output:"milk",yield:2,food:2,water:2},sheep:{name:"вівця",capacity:15,days:10,output:"wool",yield:5,food:1,water:1},pig:{name:"свиня",capacity:15,days:14,output:"meat",yield:200,food:2,water:1},horse:{name:"кінь",capacity:10,days:30,output:null,yield:0,food:3,water:3}};
const animalPenCost={gold:50,wood:20,stone:20};
const smithyRecipes={swords:{name:'Меч',iron:3,wood:1,days:1,output:'swords',yield:1},helmets:{name:'Шолом',iron:2,wood:0,days:1,output:'helmets',yield:1},armor:{name:'Броня',iron:5,wood:0,days:2,output:'armor',yield:1},spears:{name:'Спис',iron:2,wood:1,days:1,output:'spears',yield:1},shields:{name:'Щит',iron:2,wood:2,days:1,output:'shields',yield:1},bows:{name:'Лук',iron:1,wood:3,days:2,output:'bows',yield:1},arrows:{name:'Стріли (10)',iron:1,wood:1,days:1,output:'arrows',yield:10}};
function createWorld(serverId){return {serverId,day:1,armies:[],mines:createMines(),wars:[],regions:defs.map(([id,name,population])=>({id,name,population,owner:null,buildings:[]})),kingdoms:[],events:[{id:crypto.randomUUID(),text:"Світ REVENOR — сервер "+serverId+" відкрито для перших поселенців.",at:Date.now()}],lastTick:Date.now()};}
const worlds={"1":createWorld("1"),"2":createWorld("2"),"3":createWorld("3")};
function getWorld(id){return worlds[String(id)]||null;}
app.use("/api",(req,res,next)=>{
 if(req.method!=="POST")return next();
 if(!req.body?.playerId)return res.status(401).json({error:"Не передано ідентифікатор гравця."});
 if(req.path!=="/found"&&req.body?.kingdomId){
  const w=getWorld(req.body.serverId),kingdom=w?.kingdoms.find(k=>k.id===req.body.kingdomId);
  if(!kingdom||kingdom.playerId!==String(req.body.playerId))return res.status(403).json({error:"Немає прав керувати цією державою."});
 }
 next();
});
function event(w,text){w.events.unshift({id:crypto.randomUUID(),text,at:Date.now(),day:w.day});w.events=w.events.slice(0,100);}
function tick(w){
 const now=Date.now(),elapsed=Math.floor((now-w.lastTick)/DAY_MS);
 if(elapsed<1)return;
 w.lastTick+=elapsed*DAY_MS;
 for(let d=0;d<elapsed;d++){
  w.day++;
  for(const k of w.kingdoms){
   k.taxRate=Number.isFinite(k.taxRate)?k.taxRate:10;
   k.happiness=Number.isFinite(k.happiness)?k.happiness:70;
   k.population=Math.max(100,Number(k.population)||0);
   k.smithyQueue=Array.isArray(k.smithyQueue)?k.smithyQueue:[];
   k.recruitQueue=Array.isArray(k.recruitQueue)?k.recruitQueue:[];
   const region=w.regions.find(x=>x.owner===k.id);
   const cityIds=Object.keys(cityRegion).filter(id=>cityRegion[id]===region?.id);
   for(const cityId of cityIds)ensureCityState(k,cityId);
   for(const [cityId,state] of Object.entries(k.cityStates||{})){
    state.construction=state.construction||[];
    for(const job of state.construction){
     job.remainingDays=Math.max(0,(Number(job.remainingDays)||1)-1);
     if(job.remainingDays===0&&!job.done){state.buildings.push(job.building);job.done=true;event(w,"🏗️ "+buildingNames[job.building]+" завершено у місті "+cityId+".");}
    }
    state.construction=state.construction.filter(job=>!job.done);
    state.farmFieldConstruction=state.farmFieldConstruction||[];
    for(const job of state.farmFieldConstruction){
     job.remainingDays=Math.max(0,(Number(job.remainingDays)||0)-1);
     if(job.remainingDays===0&&!job.done){state.farmFields.push({id:crypto.randomUUID(),crop:null,remainingDays:0});job.done=true;event(w,"🌾 Нове поле готове у місті "+cityId+".");}
    }
    state.farmFieldConstruction=state.farmFieldConstruction.filter(job=>!job.done);
    state.animalPenConstruction=state.animalPenConstruction||[];
    for(const job of state.animalPenConstruction){
     job.remainingDays=Math.max(0,(Number(job.remainingDays)||0)-1);
     if(job.remainingDays===0&&!job.done){state.animalPens.push({id:crypto.randomUUID(),species:null,animals:0,remainingDays:0,breedingRemainingDays:14});job.done=true;event(w,"🐾 Новий порожній загін готовий у місті "+cityId+". Обери тварин, яких поселити.");}
    }
    state.animalPenConstruction=state.animalPenConstruction.filter(job=>!job.done);
   }
   for(const task of k.recruitQueue){
    if(task.remainingDays>0){task.remainingDays--;if(task.remainingDays===0){const state=ensureCityState(k,task.cityId);state.garrison[task.type]=(state.garrison[task.type]||0)+1;k.army[task.type]=(k.army[task.type]||0)+1;task.done=true;event(w,"⚔️ Навчання завершено: "+({infantry:"піхотинець",cavalry:"вершник",archer:"лучник"}[task.type])+" у місті "+task.cityId+".");}}
   }
   k.recruitQueue=k.recruitQueue.filter(task=>!task.done);
   const capitalStock=ensureCityState(k,k.capital).resources;
   capitalStock.gold+=5+Math.floor(k.population/1000*k.taxRate*0.2);
   k.lastTaxIncome=Math.floor(k.population/1000*k.taxRate*0.2);
   for(const cityId of cityIds){
    const state=ensureCityState(k,cityId),stock=state.resources;
    const counts={farm:0,livestock:0,well:0,lumber:0,smithy:0,barracks:0,stable:0};
    for(const building of state.buildings)counts[building]=(counts[building]||0)+1;
    for(const pen of state.animalPens||[]){
     if(!pen.species||!animalRules[pen.species]||pen.animals<=0)continue;
     const rule=animalRules[pen.species];
     const fed=stock.food>=pen.animals*rule.food&&stock.water>=pen.animals*rule.water;
     if(fed){
      stock.food-=pen.animals*rule.food;
      stock.water-=pen.animals*rule.water;
      pen.remainingDays=Math.max(0,(Number(pen.remainingDays)||rule.days)-1);
      if(pen.remainingDays===0){
       if(rule.output){stock[rule.output]=(stock[rule.output]||0)+pen.animals*rule.yield;event(w,"🐄 У місті "+cityId+" тварини дали продукцію: "+(pen.animals*rule.yield)+" од. "+rule.output+".");}
       pen.remainingDays=rule.days;
      }
     }
     pen.breedingRemainingDays=Math.max(0,(Number.isFinite(pen.breedingRemainingDays)?pen.breedingRemainingDays:14)-1);
     if(pen.breedingRemainingDays===0){
      const pairs=Math.floor(pen.animals/2),room=Math.max(0,rule.capacity-pen.animals),born=Math.min(pairs,room);
      if(born>0){
       pen.animals+=born;
       if(pen.species==="horse")stock.horses=(stock.horses||0)+born;
       event(w,"🐾 У місті "+cityId+" народилося "+born+" тварин виду "+rule.name+". Тепер у загоні: "+pen.animals+".");
      }
      pen.breedingRemainingDays=14;
     }
    }
    if(counts.farm>0){
     for(const field of state.farmFields){
      if(!field.crop)continue;
      const rule=cropRules[field.crop];if(!rule)continue;
      field.remainingDays=Math.max(0,(Number(field.remainingDays)||rule.days)-1);
      if(field.remainingDays===0){
       const total=rule.yield,sold=Math.floor(total*state.farmSellPercent/100),kept=total-sold;
       stock[field.crop]=(stock[field.crop]||0)+kept;stock.gold+=sold*rule.price;field.remainingDays=rule.days;
       event(w,"🌾 У місті "+cityId+" зібрано "+total+" од. "+cropNames[field.crop]+". Продано: "+sold+", залишено на складі: "+kept+".");
      }
     }
    }
    stock.food+=(counts.livestock||0)*8;
    const waterProduced=(counts.well||0)*5000,waterSold=Math.round(waterProduced*state.waterSellPercent/100/5)*5,waterKept=waterProduced-waterSold;stock.water+=waterKept;if(waterSold>0){stock.gold+=waterSold/5;event(w,"💧 У місті "+cityId+" продано "+waterSold+" л води за "+(waterSold/5)+" золотих. На склад додано "+waterKept+" л.");}
    stock.wood+=(counts.lumber||0)*8;
    const soldiers=(state.garrison.infantry||0)+(state.garrison.cavalry||0)+(state.garrison.archer||0);
    stock.bread=Math.max(0,stock.bread-soldiers*3);
    stock.water=Math.max(0,stock.water-soldiers*2);
    let slots=counts.smithy;
    for(const task of k.smithyQueue){
     if(task.cityId!==cityId||slots<=0)continue;
     if(task.remainingDays>0){task.remainingDays--;slots--;if(task.remainingDays===0){stock[task.output]=(stock[task.output]||0)+task.yield;task.done=true;event(w,"⚒️ Кузня завершила: "+task.name+" у місті "+cityId+".");}}
    }
   }
   k.smithyQueue=k.smithyQueue.filter(task=>!task.done);
   for(const mine of (w.mines||[]).filter(m=>m.owner===k.id&&m.working)){
    const workers=mine.level*6,wage=workers;
    mine.resources=mine.resources||{stone:0,ironOre:0,goldOre:0};
    const capacity=mineStorageCapacity(mine.level),stored=mine.resources.stone+mine.resources.ironOre+mine.resources.goldOre;
    if(stored>=capacity){mine.pausedForCapacity=true;continue;}
    if(capitalStock.gold<wage){mine.pausedForWages=true;continue;}
    capitalStock.gold-=wage;mine.pausedForWages=false;mine.pausedForCapacity=false;
    for(let worker=0;worker<workers;worker++){
     const total=mine.resources.stone+mine.resources.ironOre+mine.resources.goldOre;
     if(total>=capacity)break;
     if(Math.random()<0.70)mine.resources.stone++;
     else mine.resources.ironOre++;
     if(mine.resources.stone+mine.resources.ironOre+mine.resources.goldOre<capacity&&Math.random()<0.05)mine.resources.goldOre++;
    }
    mine.lastProductionDay=w.day;mine.lastWorkers=workers;mine.lastWage=wage;
   }
   const foodAvailable=capitalStock.food>0;
   const taxPenalty=k.taxRate<=5?1:k.taxRate<=15?0:k.taxRate<=25?-1:-2;
   capitalStock.food=Math.max(0,capitalStock.food-Math.max(1,Math.ceil(k.population/1000))*2);
   k.happiness=Math.max(0,Math.min(100,k.happiness+taxPenalty+(foodAvailable?0:-3)));
   if(foodAvailable&&k.happiness>=60)k.population+=Math.max(1,Math.floor(k.population*0.0001));
   else if(!foodAvailable||k.happiness<35)k.population=Math.max(100,k.population-Math.max(1,Math.floor(k.population*0.00005)));
   for(const state of Object.values(k.cityStates||{}))for(const key of Object.keys(defaultResources))state.resources[key]=Math.max(0,Math.floor(Number(state.resources[key])||0));
   k.resources=capitalStock;
  }
  for(const k of w.kingdoms)event(w,"📅 День "+w.day+": держава "+k.name+" — населення "+k.population+".");
 }
}
app.get("/api/health",(_,r)=>r.json({ok:true,game:"REVENOR",servers:Object.keys(worlds)}));
app.get("/api/world",(q,r)=>{const w=getWorld(q.query.serverId);if(!w)return r.status(400).json({error:"Обери сервер 1, 2 або 3."});tick(w);r.json(w);});
app.post("/api/found",(q,r)=>{const {serverId,regionId,name,playerId,playerName}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер 1, 2 або 3."});if(!regionId||!name||!playerId)return r.status(400).json({error:"Заповни всі поля."});if(String(name).trim().length<2||String(name).trim().length>24)return r.status(400).json({error:"Назва має містити 2–24 символи."});if(w.kingdoms.some(k=>k.playerId===String(playerId)))return r.status(409).json({error:"Ти вже заснував державу на цьому сервері."});const region=w.regions.find(x=>x.id===regionId);if(!region)return r.status(404).json({error:"Регіон не знайдено."});if(region.owner)return r.status(409).json({error:"Регіон уже зайнятий."});const kingdom={id:crypto.randomUUID(),name:String(name).trim(),playerId:String(playerId),playerName:String(playerName||"Гравець").trim().slice(0,40),flag:"👑",capital:region.id,population:region.population,taxRate:10,happiness:70,lastTaxIncome:0,resources:{...defaultResources},army:{infantry:0,cavalry:0,archer:0},smithyQueue:[],recruitQueue:[],cityStates:Object.fromEntries(Object.keys(cityRegion).filter(id=>cityRegion[id]===region.id).map(id=>[id,{buildings:id===region.id?["farm","livestock","well"]:["well"],construction:[],garrison:{infantry:0,cavalry:0,archer:0},resources:Object.fromEntries(Object.keys(defaultResources).map(key=>[key,id===region.id?defaultResources[key]:0]))}]))};kingdom.resources=kingdom.cityStates[region.id].resources;refillInfiniteResources(kingdom);region.owner=kingdom.id;for(const mine of (w.mines||[]))if(mine.regionId===region.id)mine.owner=kingdom.id;w.kingdoms.push(kingdom);event(w,"👑 "+kingdom.name+" заснувала державу в регіоні "+region.name+".");r.status(201).json({kingdom,world:w});});
app.post("/api/farm/animal-pen",(q,r)=>{const {serverId,kingdomId,cityId,action,penId,species}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("livestock"))return r.status(400).json({error:"Спочатку побудуй тваринницьку ферму в цьому місті."});if(action==="build"){const limit=cityId===k.capital?20:15;if(state.animalPens.length+(state.animalPenConstruction||[]).length>=limit)return r.status(409).json({error:"Досягнуто ліміт загонів: "+limit+"."});for(const [key,n] of Object.entries(animalPenCost))if((state.resources[key]||0)<n)return r.status(400).json({error:"Недостатньо ресурсів для нового загону."});if(!INFINITE_RESOURCES)for(const [key,n] of Object.entries(animalPenCost))state.resources[key]-=n;state.animalPenConstruction=state.animalPenConstruction||[];state.animalPenConstruction.push({id:crypto.randomUUID(),remainingDays:10,done:false});event(w,"🚧 У місті "+cityId+" розпочато будівництво порожнього загону (10 днів). Вид тварин можна буде обрати після завершення.");}else if(action==="select"){const pen=state.animalPens.find(x=>x.id===penId);if(!pen)return r.status(404).json({error:"Загін не знайдено."});if(!animalRules[species])return r.status(400).json({error:"Обери вид тварин."});if(pen.species&&pen.species!==species)return r.status(409).json({error:"Вид тварин у загоні вже визначено."});if(!pen.species){pen.species=species;pen.animals=2;pen.remainingDays=animalRules[species].days;pen.breedingRemainingDays=14;event(w,"🐾 У місті "+cityId+" відкрито загін для: "+animalRules[species].name+". Початкове поголів’я — 2.");}}else return r.status(400).json({error:"Невідома дія."});r.json({kingdom:k,world:w});});
app.post("/api/farm/field/buy",(q,r)=>{const {serverId,kingdomId,cityId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("farm"))return r.status(400).json({error:"Спочатку побудуй ферму рослинництва в цьому місті."});const limit=cityId===k.capital?25:20;state.farmFieldConstruction=state.farmFieldConstruction||[];if(state.farmFields.length+state.farmFieldConstruction.length>=limit)return r.status(409).json({error:"Досягнуто ліміт полів: "+limit+"."});if(!INFINITE_RESOURCES&&(state.resources.gold||0)<30)return r.status(400).json({error:"Потрібно 30 золота для нового поля."});if(!INFINITE_RESOURCES)state.resources.gold-=30;state.farmFieldConstruction.push({id:crypto.randomUUID(),remainingDays:3,done:false});event(w,"🚧 У місті "+cityId+" розпочато будівництво нового поля (3 дні).");r.json({kingdom:k,world:w});});
app.post("/api/farm/field", (q,r)=>{const {serverId,kingdomId,cityId,crop}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("farm"))return r.status(400).json({error:"Спочатку побудуй ферму рослинництва в цьому місті."});if(!cropRules[crop])return r.status(400).json({error:"Обери культуру."});const field=state.farmFields.find(x=>x.id===q.body.fieldId);if(!field)return r.status(404).json({error:"Поле не знайдено."});field.crop=crop;field.remainingDays=cropRules[crop].days;event(w,"🌱 У місті "+cityId+" на полі розпочато вирощування: "+cropNames[crop]+".");r.json({kingdom:k,world:w});});
app.post("/api/farm/sell", (q,r)=>{const {serverId,kingdomId,cityId,percent}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id);const n=Number(percent);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі."});if(!Number.isInteger(n)||n<0||n>100)return r.status(400).json({error:"Відсоток має бути від 0 до 100."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("farm"))return r.status(400).json({error:"Спочатку побудуй ферму рослинництва в цьому місті."});state.farmSellPercent=n;event(w,"📦 У місті "+cityId+" встановлено продаж урожаю: "+n+"%.");r.json({kingdom:k,world:w});});
app.post("/api/well/sell",(q,r)=>{const {serverId,kingdomId,cityId,percent}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id),n=Number(percent);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі."});if(!Number.isInteger(n)||n<0||n>100)return r.status(400).json({error:"Відсоток має бути від 0 до 100."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("well"))return r.status(400).json({error:"Спочатку побудуй колодязь у цьому місті."});state.waterSellPercent=n;event(w,"💧 У місті "+cityId+" встановлено продаж води: "+n+"%.");r.json({kingdom:k,world:w});});
app.post("/api/tax",(q,r)=>{const {serverId,kingdomId,rate}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});const k=w.kingdoms.find(x=>x.id===kingdomId);const n=Number(rate);if(!k||!Number.isInteger(n)||n<0||n>30)return r.status(400).json({error:"Податок має бути цілим числом від 0 до 30%."});k.taxRate=n;event(w,"📜 "+k.name+" встановила податок на рівні "+n+"%.");r.json({kingdom:k,world:w});});
app.post("/api/build",(q,r)=>{const {serverId,kingdomId,playerId,cityId,building}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const cost=costs[building],k=w.kingdoms.find(x=>x.id===kingdomId)||w.kingdoms.find(x=>x.playerId===playerId),region=k&&w.regions.find(x=>x.owner===k.id);if(!cost)return r.status(400).json({error:"Невідома споруда: "+String(building)+". Онови гру та спробуй ще раз."});if(!k)return r.status(404).json({error:"Державу не знайдено на цьому сервері. Перезайди на сервер."});if(!cityId||!cityRegion[cityId])return r.status(400).json({error:"Місто не розпізнано. Закрий вікно міста та відкрий його знову."});if(!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Це місто не належить твоїй державі. Будувати можна лише у власних містах."});if(!k.cityStates)k.cityStates={};if(!k.cityStates[cityId])k.cityStates[cityId]={buildings:[],construction:[],garrison:{infantry:0,cavalry:0,archer:0}};const state=ensureCityState(k,cityId),stock=state.resources;if(building==="barracks"||building==="stable"){const limit=cityId===k.capital?6:3,total=state.buildings.filter(x=>x===building).length+state.construction.filter(job=>job.building===building).length;if(total>=limit)return r.status(409).json({error:"Досягнуто ліміт: "+limit+" споруд цього типу для міста."});}if(building==="well"){const total=state.buildings.filter(x=>x==="well").length+state.construction.filter(job=>job.building==="well").length;if(total>=5)return r.status(409).json({error:"У місті можна мати не більше 5 колодязів."});}if(building==="smithy"&&(state.buildings.includes("smithy")||state.construction.some(job=>job.building==="smithy")))return r.status(409).json({error:"У цьому місті вже є кузня або вона будується."});if((building==="farm"||building==="livestock")&&(state.buildings.includes(building)||state.construction.some(job=>job.building===building)))return r.status(409).json({error:"Ця ферма вже побудована або будується в цьому місті."});if(state.buildings.length+state.construction.length>=12)return r.status(409).json({error:"У місті вже немає місця для нових споруд."});for(const [key,n] of Object.entries(cost))if((stock[key]||0)<n)return r.status(400).json({error:"На складі цього міста недостатньо ресурсів для будівництва."});if(!INFINITE_RESOURCES)for(const [key,n] of Object.entries(cost))stock[key]-=n;const days=buildingDays[building];state.construction.push({id:crypto.randomUUID(),building,remainingDays:days,totalDays:days,startedDay:w.day});event(w,"🚧 "+k.name+" розпочала будівництво: "+buildingNames[building]+" ("+days+" дн.) у місті "+cityId+".");r.json({kingdom:k,world:w});});
app.post("/api/mines/upgrade",(q,r)=>{const {serverId,kingdomId,playerId,mineId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId&&x.playerId===String(playerId)),mine=(w.mines||[]).find(x=>x.id===mineId);if(!k||!mine||mine.owner!==k.id)return r.status(403).json({error:"Ця шахта не належить твоїй державі."});if(mine.level>=3)return r.status(409).json({error:"Шахта вже має максимальний III рівень."});mine.level++;event(w,"⛏️ Шахту "+mine.id+" розвинуто до рівня "+mine.level+".");r.json({mine,world:w});});
app.post("/api/mines/transport",(q,r)=>{const {serverId,kingdomId,playerId,mineId,cityId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId&&x.playerId===String(playerId)),mine=(w.mines||[]).find(x=>x.id===mineId);if(!k||!mine||mine.owner!==k.id)return r.status(403).json({error:"Ця шахта не належить твоїй державі."});const region=w.regions.find(x=>x.owner===k.id);if(!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Обери місто своєї держави."});mine.resources=mine.resources||{stone:0,ironOre:0,goldOre:0};const cargo={stone:mine.resources.stone||0,ironOre:mine.resources.ironOre||0,goldOre:mine.resources.goldOre||0};if(Object.values(cargo).every(v=>v===0))return r.status(400).json({error:"На складі шахти поки немає ресурсів для перевезення."});const target=armyCityPoints[cityId];if(!target)return r.status(400).json({error:"Не вдалося визначити координати міста."});w.carts=w.carts||[];const cart={id:crypto.randomUUID(),kingdomId:k.id,playerId:k.playerId,mineId,cityId,x:mine.x,y:mine.y,targetX:target[0],targetY:target[1],cargo,createdAt:Date.now()};w.carts.push(cart);for(const key of Object.keys(cargo))mine.resources[key]=0;event(w,"🚚 Вантажний віз вирушив із шахти до міста "+cityId+".");r.json({cart,world:w});});
app.post("/api/war/declare",(q,r)=>{const {serverId,kingdomId,playerId,targetKingdomId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});const attacker=w.kingdoms.find(x=>x.id===kingdomId&&x.playerId===String(playerId)),defender=w.kingdoms.find(x=>x.id===targetKingdomId);if(!attacker||!defender||attacker.id===defender.id)return r.status(403).json({error:"Не вдалося визначити держави для оголошення війни."});w.wars=w.wars||[];if(w.wars.some(x=>x.active&&((x.attackerId===attacker.id&&x.defenderId===defender.id)||(x.attackerId===defender.id&&x.defenderId===attacker.id))))return r.status(409).json({error:"Між цими державами вже триває війна."});const war={id:crypto.randomUUID(),attackerId:attacker.id,defenderId:defender.id,startedDay:w.day,active:true};w.wars.push(war);event(w,"⚔️ ДЕРЖАВА "+attacker.name+" ОФІЦІЙНО ОГОЛОСИЛА ВІЙНУ ДЕРЖАВІ "+defender.name+".");r.json({war,world:w});});
app.post("/api/mines/capture",(q,r)=>{const {serverId,kingdomId,playerId,mineId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});const k=w.kingdoms.find(x=>x.id===kingdomId&&x.playerId===String(playerId)),mine=(w.mines||[]).find(x=>x.id===mineId),defender=mine&&w.kingdoms.find(x=>x.id===mine.owner);if(!k||!mine||!defender||mine.owner===k.id)return r.status(403).json({error:"Шахту не знайдено або вона вже твоя."});const atWar=(w.wars||[]).some(x=>x.active&&((x.attackerId===k.id&&x.defenderId===defender.id)||(x.attackerId===defender.id&&x.defenderId===k.id)));if(!atWar)return r.status(403).json({error:"Захопити шахту можна лише під час офіційно оголошеної війни."});mine.owner=k.id;mine.pausedForWages=false;event(w,"🏴 "+k.name+" захопила шахту "+mine.id+" у держави "+defender.name+". Шахта перейшла новому власнику.");r.json({mine,world:w});});
app.post("/api/horse/buy",(q,r)=>{const {serverId,kingdomId,cityId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Купувати коней можна лише у своєму місті."});const state=ensureCityState(k,cityId);if(!state.buildings.includes("stable"))return r.status(400).json({error:"Спочатку побудуй кінницю у цьому місті."});if((state.resources.gold||0)<15)return r.status(400).json({error:"Для купівлі коня потрібно 15 золотих."});state.resources.gold-=15;state.resources.horses=(state.resources.horses||0)+1;event(w,"🐎 "+k.name+" придбала коня за 15 золотих у місті "+cityId+".");r.json({kingdom:k,world:w});});
app.post("/api/smithy/queue",(q,r)=>{const {serverId,kingdomId,cityId,item,amount}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),region=k&&w.regions.find(x=>x.owner===k.id),state=k?.cityStates?.[cityId],recipe=smithyRecipes[item],n=Math.floor(Number(amount));if(!k||!region||cityRegion[cityId]!==region.id||!state?.buildings?.includes("smithy"))return r.status(403).json({error:"Спочатку побудуй кузню у цьому місті."});if(!recipe||!Number.isInteger(n)||n<1||n>100)return r.status(400).json({error:"Обери виріб і кількість від 1 до 100."});const stock=ensureCityState(k,cityId).resources,iron=recipe.iron*n,wood=recipe.wood*n;if((stock.iron||0)<iron||(stock.wood||0)<wood)return r.status(400).json({error:"На складі цього міста недостатньо заліза або деревини."});if(!INFINITE_RESOURCES){stock.iron-=iron;stock.wood-=wood;}k.smithyQueue=k.smithyQueue||[];for(let i=0;i<n;i++)k.smithyQueue.push({id:crypto.randomUUID(),cityId,item,name:recipe.name,output:recipe.output,yield:recipe.yield,remainingDays:recipe.days});event(w,"⚒️ "+k.name+" поставила в чергу кузні: "+recipe.name+" ×"+n+".");r.json({kingdom:k,world:w});});
app.post("/api/recruit",(q,r)=>{const {serverId,kingdomId,cityId,type,amount}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});tick(w);const k=w.kingdoms.find(x=>x.id===kingdomId),n=Math.floor(Number(amount)),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id||!["infantry","cavalry","archer"].includes(type)||!Number.isFinite(n)||n<1||n>(INFINITE_TROOPS?999999999:100))return r.status(400).json({error:"Наймати військо можна лише у своєму місті. Перевір кількість."});if(!k.cityStates)k.cityStates={};if(!k.cityStates[cityId])k.cityStates[cityId]={buildings:[],garrison:{infantry:0,cavalry:0,archer:0}};const state=ensureCityState(k,cityId),stock=state.resources,buildings=state.buildings||[],garrison=state.garrison||(state.garrison={infantry:0,cavalry:0,archer:0});garrison.archer=garrison.archer||0;const barracks=buildings.filter(x=>x==="barracks").length,stables=buildings.filter(x=>x==="stable").length;if(INFINITE_TROOPS){garrison[type]=(garrison[type]||0)+n;k.army[type]=(k.army[type]||0)+n;event(w,"⚔️ Миттєво додано "+n+" "+({infantry:"піхотинців",cavalry:"вершників",archer:"лучників"}[type])+" до гарнізону міста "+cityId+".");r.json({kingdom:k,world:w});return;}if(type==="infantry"&&(!barracks||garrison.infantry+n>barracks*30))return r.status(400).json({error:"Потрібні казарми. Одна казарма вміщує 30 піхотинців."});if(type==="archer"&&(!barracks||garrison.archer+n>barracks*30))return r.status(400).json({error:"Для лучників потрібні казарми. Одна казарма вміщує 30 лучників."});if(type==="cavalry"&&(!stables||garrison.cavalry+n>stables*10))return r.status(400).json({error:"Потрібна кінниця. Одна кінниця вміщує 10 вершників."});const pending=k.recruitQueue||[],trainingDays={infantry:2,cavalry:4,archer:3};const pendingCount=pending.filter(t=>t.cityId===cityId&&t.type===type).length;if(type==="infantry"&&garrison.infantry+pendingCount+n>barracks*30)return r.status(400).json({error:"Перевищено місткість казарм з урахуванням навчання."});if(type==="archer"&&garrison.archer+pendingCount+n>barracks*30)return r.status(400).json({error:"Перевищено місткість казарм з урахуванням навчання."});if(type==="cavalry"&&garrison.cavalry+pendingCount+n>stables*10)return r.status(400).json({error:"Перевищено місткість кінниці з урахуванням навчання."});const costs={infantry:{gold:20,bread:10,iron:5,swords:1,helmets:1,armor:1},cavalry:{gold:50,bread:20,iron:10,horses:1,spears:1,shields:1,helmets:1,armor:1},archer:{gold:30,bread:10,iron:3,bows:1,arrows:10,helmets:1}};const cost=costs[type];for(const [key,v] of Object.entries(cost))if((stock[key]||0)<v*n)return r.status(400).json({error:"На складі цього міста недостатньо ресурсів для найму."});if(!INFINITE_RESOURCES)for(const [key,v] of Object.entries(cost))stock[key]-=v*n;k.recruitQueue=k.recruitQueue||[];for(let i=0;i<n;i++)k.recruitQueue.push({id:crypto.randomUUID(),cityId,type,remainingDays:trainingDays[type]});event(w,"🎓 "+k.name+" розпочала навчання "+n+" "+({infantry:"піхотинців",cavalry:"вершників",archer:"лучників"}[type])+" ("+trainingDays[type]+" дн.) у місті "+cityId+".");r.json({kingdom:k,world:w});});

app.post("/api/army/deploy",(q,r)=>{const {serverId,kingdomId,playerId,cityId}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});const k=w.kingdoms.find(x=>x.id===kingdomId&&x.playerId===String(playerId)),region=k&&w.regions.find(x=>x.owner===k.id);if(!k||!region||cityRegion[cityId]!==region.id)return r.status(403).json({error:"Виводити військо можна лише зі свого міста."});const state=ensureCityState(k,cityId),g=state.garrison||{},available={infantry:g.infantry||0,cavalry:g.cavalry||0,archer:g.archer||0},requested=q.body?.troops||{},troops={infantry:Math.floor(Number(requested.infantry)),cavalry:Math.floor(Number(requested.cavalry)),archer:Math.floor(Number(requested.archer))};if(Object.values(troops).some(n=>!Number.isInteger(n)||n<0)||Object.values(troops).every(n=>n===0))return r.status(400).json({error:"Вкажи кількість хоча б одного типу воїнів."});for(const type of Object.keys(troops))if(troops[type]>available[type])return r.status(400).json({error:"У гарнізоні недостатньо "+({infantry:"піхоти",cavalry:"кінноти",archer:"лучників"}[type])+"."});for(const type of Object.keys(troops))g[type]=available[type]-troops[type];const total=troops.infantry+troops.cavalry+troops.archer;const cityPoints={vald:[115,260],vald2:[83,255],vald3:[138,267],elm:[85,140],elm2:[52,115],elm3:[110,140],rav:[174,108],rav2:[145,80],rav3:[210,105],nord:[258,145],nord2:[250,118],nord3:[295,154],grey:[115,322],grey2:[78,292],grey3:[145,322],lorn:[210,275],lorn2:[181,268],lorn3:[235,279],crown:[306,255],crown2:[283,245],crown3:[303,280],arden:[239,220],arden2:[214,200],arden3:[255,230],south:[75,205],south2:[42,195],south3:[70,233],sea:[335,190],sea2:[309,190],sea3:[353,205],tarn:[145,170],tarn2:[118,175],tarn3:[180,205],east:[350,110],east2:[323,128],east3:[370,150]};const [cityX,cityY]=cityPoints[cityId]||[256,256];const x=cityX+8,y=cityY+3;w.armies=w.armies||[];const army={id:crypto.randomUUID(),kingdomId:k.id,playerId:k.playerId,cityId,name:"Загін "+(w.armies.length+1),x,y,troops,createdAt:Date.now()};w.armies.push(army);event(w,"⚔️ "+k.name+" вивела польовий загін із міста "+cityId+".");r.json({army,world:w});});
const armyCityPoints={vald:[115,260],vald2:[83,255],vald3:[138,267],elm:[85,140],elm2:[52,115],elm3:[110,140],rav:[174,108],rav2:[145,80],rav3:[210,105],nord:[258,145],nord2:[250,118],nord3:[295,154],grey:[115,322],grey2:[78,292],grey3:[145,322],lorn:[210,275],lorn2:[181,268],lorn3:[235,279],crown:[306,255],crown2:[283,245],crown3:[303,280],arden:[239,220],arden2:[214,200],arden3:[255,230],south:[75,205],south2:[42,195],south3:[70,233],sea:[335,190],sea2:[309,190],sea3:[353,205],tarn:[145,170],tarn2:[118,175],tarn3:[180,205],east:[350,110],east2:[323,128],east3:[370,150]};
function advanceCarts(w){for(const cart of [...(w.carts||[])]){const dx=cart.targetX-cart.x,dy=cart.targetY-cart.y,distance=Math.hypot(dx,dy);if(distance>1/12){cart.x+=dx/distance/12;cart.y+=dy/distance/12;continue;}cart.x=cart.targetX;cart.y=cart.targetY;const kingdom=w.kingdoms.find(k=>k.id===cart.kingdomId);if(kingdom&&cityRegion[cart.cityId]===w.regions.find(region=>region.owner===kingdom.id)?.id){const stock=ensureCityState(kingdom,cart.cityId).resources;for(const [key,value] of Object.entries(cart.cargo||{}))stock[key]=(stock[key]||0)+value;event(w,"📦 Віз доставив ресурси із шахти до міста "+cart.cityId+": камінь "+(cart.cargo.stone||0)+", залізна руда "+(cart.cargo.ironOre||0)+", золота руда "+(cart.cargo.goldOre||0)+".");}w.carts=w.carts.filter(c=>c.id!==cart.id);}}
function advanceArmies(w){for(const army of [...(w.armies||[])]){if(!Number.isFinite(army.targetX)||!Number.isFinite(army.targetY))continue;const dx=army.targetX-army.x,dy=army.targetY-army.y,distance=Math.hypot(dx,dy);if(distance>1/12){army.x+=dx/distance/12;army.y+=dy/distance/12;continue;}army.x=army.targetX;army.y=army.targetY;delete army.targetX;delete army.targetY;const cityId=Object.keys(armyCityPoints).find(id=>Math.hypot(armyCityPoints[id][0]-army.x,armyCityPoints[id][1]-army.y)<=1);const kingdom=w.kingdoms.find(k=>k.id===army.kingdomId);if(cityId&&kingdom&&cityRegion[cityId]===w.regions.find(region=>region.owner===kingdom.id)?.id){const g=ensureCityState(kingdom,cityId).garrison;for(const type of ["infantry","cavalry","archer"])g[type]=(g[type]||0)+(army.troops?.[type]||0);w.armies=w.armies.filter(a=>a.id!==army.id);event(w,"🏰 "+army.name+" увійшов до міста "+cityId+". Воїнів додано до гарнізону.");}}}
setInterval(()=>{for(const w of Object.values(worlds)){advanceArmies(w);advanceCarts(w);}},250);
app.post("/api/army/move",(q,r)=>{const {serverId,kingdomId,playerId,armyId,x,y}=q.body||{},w=getWorld(serverId);if(!w)return r.status(400).json({error:"Обери сервер."});const army=(w.armies||[]).find(a=>a.id===armyId&&a.kingdomId===kingdomId&&a.playerId===String(playerId));if(!army)return r.status(404).json({error:"Загін не знайдено або він тобі не належить."});const nx=Number(x),ny=Number(y);if(!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>512||ny<0||ny>512)return r.status(400).json({error:"Неправильна точка призначення."});army.targetX=nx;army.targetY=ny;event(w,"🧭 "+army.name+" вирушив у похід.");r.json({army,world:w});});
app.get("*",(_,r)=>r.sendFile(path.join(__dirname,"public","index.html")));
app.listen(process.env.PORT||3000,()=>console.log("REVENOR server started"));