import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

function load(file,mocks={}){
 const exports={};
 const raw=fs.readFileSync(file,'utf8').replaceAll('import.meta.env','testEnv');
 const code=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports,testEnv:{},console,localStorage:{getItem:()=>null},require:name=>name in mocks?mocks[name]:load(path.resolve(path.dirname(file),name)+'.ts')},{filename:file});
 return exports;
}
const context=load('src/utils/cookingActionContext.ts');
assert.equal(context.hasAffirmativeBrowning('Cocina 4 minutos sin que llegue a dorarse.'),false);
assert.equal(context.prohibitsBrowning('Deben confitarse lentamente, sin tomar color tostado.'),true);
assert.equal(context.hasAffirmativeBrowning('No dores la cebolla; dora el pollo aparte.'),true);
const tips=load('src/data/cookingTips.ts');
const catalog=JSON.parse(fs.readFileSync('public/cooking-tips-v2.json','utf8'));
tips.cookingTips.push(...catalog);
const tortilla={id:'context-tortilla',title:'Tortilla de patatas',ingredients:[{name:'cebolla'},{name:'patata'},{name:'huevo'},{name:'aceite de oliva'}],criticalPoints:[],substitutions:[],miseEnPlace:[],steps:[
 {number:1,instruction:'Calienta el aceite, incorpora la cebolla y cocina 4 minutos sin que llegue a dorarse.'},
 {number:2,instruction:'Añade las patatas y cocina a fuego medio-bajo.',cue:'Deben confitarse lentamente, sin tomar color tostado.'},
 {number:3,instruction:'Cocina el segundo lado. Retira la tortilla y deja reposar antes de cortar.'}
]};
for(const [i,step]of tortilla.steps.entries()){
 const tip=tips.selectContextualCookingTip(tortilla,step,i);
 assert.equal(Boolean(tip&&/dora|tosta|costra|maillard|arroz/i.test(tip.title+' '+tip.shortTip)),false,tip?.title);
}
// With only an unrelated rice tip available, no sequential fallback is allowed.
const original=[...tips.cookingTips];
tips.cookingTips.splice(0,tips.cookingTips.length,catalog.find(t=>t.title==='Deja reposar arroz seco'));
assert.equal(tips.selectContextualCookingTip(tortilla,tortilla.steps[2],2),undefined);
const rice={...tortilla,title:'Arroz seco con pollo',ingredients:[{name:'arroz seco'},{name:'pollo'}]};
assert.equal(tips.selectContextualCookingTip(rice,{number:3,instruction:'Apaga el arroz y deja reposar el arroz seco antes de servir.'},2)?.title,'Deja reposar arroz seco');
tips.cookingTips.splice(0,tips.cookingTips.length,...original);
const steak={...tortilla,title:'Filete de ternera',ingredients:[{name:'filete de ternera'}],steps:[{number:1,instruction:'Seca el filete y dora la carne en sartén caliente hasta formar costra.'}]};
assert.ok(tips.selectContextualCookingTip(steak,steak.steps[0],0),'Affirmative searing must retain a useful tip');
const master=JSON.parse(fs.readFileSync('src/data/theChefTechniquesMaster.json','utf8')).tecnicas.map(t=>({id:t.id,title:t.nombre,aliases:t.alias??[],criticalPoints:[],successSignals:[]}));
const dorarId=master.find(t=>t.title==='Dorar').id;
const resolver=load('src/services/techniqueResolver.ts',{'../data/techniqueMaster':{techniqueMaster:master,techniqueMasterById:new Map(master.map(t=>[t.id,t]))}});
assert.equal(resolver.inferTechniquesFromText(tortilla.steps[0].instruction).some(t=>t.id===dorarId),false);
assert.equal(resolver.getTechniquesForStep({...tortilla.steps[0],techniqueIds:[dorarId]}).some(t=>t.id===dorarId),false);
assert.equal(resolver.getTechniquesForStep({...tortilla.steps[1],techniqueIds:[dorarId]}).some(t=>t.id===dorarId),false);
assert.equal(resolver.inferTechniquesFromText('Dora la carne por ambos lados.').some(t=>t.id===dorarId),true);
assert.equal(resolver.inferTechniquesFromText('No dores la cebolla; dora el pollo aparte.').some(t=>t.id===dorarId),true);
const cremarId=master.find(t=>t.title==='Cremar').id;
const immersionId=master.find(t=>t.title==='Freír por inmersión').id;
const tortillaId=master.find(t=>t.title==='Tortilla').id;
const followupSteps=[
 {number:3,instruction:'Dejar reposar la mezcla para que la patata absorba parte del huevo.',cue:'La mezcla quedará uniforme antes de cuajar.'},
 {number:5,instruction:'Cubrir la sartén con un plato, girar con decisión y deslizar la tortilla para cocinar la segunda cara.',techniqueIds:[tortillaId,immersionId]},
 {number:6,instruction:'Cocina la segunda cara a fuego suave.',cue:'La tortilla quedará dorada y con el centro jugoso.'},
 {number:7,instruction:'Pasar la tortilla a un plato y dejarla reposar para que se asiente el cuajado.',cue:'El interior debe quedar cremoso.',techniqueIds:[tortillaId,cremarId]}
];
for(const step of followupSteps){
 const tip=tips.selectContextualCookingTip({...tortilla,steps:followupSteps},step,step.number-1);
 assert.equal(Boolean(tip&&/revueltos|dora|tosta|costra|maillard|arroz/i.test(tip.title+' '+tip.shortTip)),false,tip?.title);
 const selected=resolver.getTechniquesForStep(step);
 assert.equal(selected.some(t=>t.id===cremarId||t.id===immersionId),false);
 if(step.techniqueIds?.includes(tortillaId))assert.equal(selected.some(t=>t.id===tortillaId),true);
}
assert.equal(resolver.inferTechniquesFromText('El interior debe quedar cremoso y el cuajado se asienta.').some(t=>t.id===cremarId),false);
assert.equal(resolver.getTechniquesForStep({number:1,instruction:'Bate la mantequilla con el azúcar hasta que esté esponjosa.',techniqueIds:[cremarId]}).some(t=>t.id===cremarId),true);
assert.equal(resolver.inferTechniquesFromText('Cremar la mantequilla con azúcar hasta esponjar.').some(t=>t.id===cremarId),true);
assert.equal(resolver.inferTechniquesFromText('Fríe las patatas sumergidas en abundante aceite caliente.').some(t=>t.id===immersionId),true);
const scrambled={...tortilla,title:'Huevos revueltos',ingredients:[{name:'huevos'}]};
const scrambledTip=catalog.find(t=>t.title==='Huevos revueltos: fuego moderado');
tips.cookingTips.splice(0,tips.cookingTips.length,scrambledTip);
assert.equal(tips.selectContextualCookingTip(scrambled,{number:1,instruction:'Cuajar los huevos revueltos a fuego moderado, removiendo para formar cuajos tiernos.'},0)?.id,scrambledTip.id);
console.log('PASS: negative cues, food/method affinity, no cooking tip during rest, no future cue as active verb, explicit Cremar/inmersion rejected for tortilla, positive creaming/deep frying/scrambled eggs/searing/rice preserved.');
