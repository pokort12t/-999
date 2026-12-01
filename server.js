const express = require("express");
const path = require("node:path");
const crypto = require("node:crypto");
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const regions = [
  ["vald","Вальден",12000,["wood","food"]],["elm","Ельмарк",9500,["iron","wood"]],
  ["rav","Равенгард",15000,["stone","food"]],["nord","Нордвік",8000,["horses","iron"]],
  ["grey","Сірі Землі",7000,["wood","stone"]],["lorn","Лорнія",18000,["food","horses"]],
  ["crown","Коронні Долини",22000,["food","gold"]],["arden","Арден",11000,["iron","stone"]],
  ["south","Південний Берег",14000,["food","wood"]],["sea","Морська Марка",9000,["gold","horses"]],
  ["tarn","Тарнія",13000,["stone","iron"]],["east","Східні Межі",6500,["wood","iron"]]
];
const world = {
 regions: regions.map(([id,name,population,resources])=>({id,name,population,resources,owner:null,level:1})),
 kingdoms: [],
 events: [{id:crypto.randomUUID(),text:"Світ REVENOR відкрито для перших поселенців.",at:Date.now()}]
};
const resourceNames = {gold:"Золото",food:"Їжа",wood:"Деревина",stone:"Камінь",iron:"Залізо",horses:"Коні"};

app.get("/api/world",(_req,res)=>res.json(world));
app.post("/api/found",(req,res)=>{
 const {regionId,name,playerId,flag} = req.body || {};
 if(!regionId || !name || !playerId) return res.status(400).json({error:"Заповни назву держави та обери регіон."});
 if(String(name).trim().length<2 || String(name).trim().length>24) return res.status(400).json({error:"Назва має містити 2–24 символи."});
 if(world.kingdoms.some(k=>k.playerId===String(playerId))) return res.status(409).json({error:"Ти вже заснував державу."});
 const region = world.regions.find(r=>r.id===regionId);
 if(!region) return res.status(404).json({error:"Регіон не знайдено."});
 if(region.owner) return res.status(409).json({error:"Цей регіон уже зайнятий."});
 const kingdom={id:crypto.randomUUID(),name:String(name).trim(),playerId:String(playerId),flag:flag||"👑",capital:region.id,
 resources:{gold:500,food:300,wood:200,stone:150,iron:100,horses:20},createdAt:Date.now()};
 region.owner=kingdom.id;
 world.kingdoms.push(kingdom);
 world.events.unshift({id:crypto.randomUUID(),text:kingdom.flag+" "+kingdom.name+" заснувала державу в регіоні "+region.name+".",at:Date.now()});
 res.status(201).json({kingdom,world});
});
app.post("/api/build",(req,res)=>{
 const {kingdomId,building}=req.body||{};
 const costs={farm:{wood:40,stone:10},lumber:{wood:30,stone:10},mine:{wood:50,stone:40},barracks:{wood:60,stone:50,iron:20}};
 const cost=costs[building]; const kingdom=world.kingdoms.find(k=>k.id===kingdomId);
 if(!kingdom||!cost) return res.status(400).json({error:"Невідома споруда або держава."});
 for(const [r,n] of Object.entries(cost)) if(kingdom.resources[r]<n) return res.status(400).json({error:"Недостатньо ресурсів."});
 for(const [r,n] of Object.entries(cost)) kingdom.resources[r]-=n;
 const region=world.regions.find(r=>r.owner===kingdom.id);
 region.buildings=region.buildings||[]; region.buildings.push(building);
 world.events.unshift({id:crypto.randomUUID(),text=kingdom.name+" збудувала: "+building+".",at:Date.now()});
 res.json({kingdom,world});
});
app.get("/api/health",(_req,res)=>res.json({ok:true,game:"REVENOR"}));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log("REVENOR running on "+port));
