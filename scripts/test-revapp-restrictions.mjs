import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/services/restrictionGuard.ts', 'utf8');
const exports = {};
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports });
const { recipeViolatesRestrictions: violation, assertRecipeRestrictions } = exports;
const recipe = (...names) => ({ title: 'Control de ingredientes', description: 'Una receta sin etiquetas inferidas.', ingredients: names.map(name => ({ name, quantity: 1, unit: 'g' })) });
const catalog = JSON.parse(fs.readFileSync('src/data/library/selected40.json', 'utf8'));
const carrotCake = catalog.find(item => item.title === 'Carrot cake');
assert(carrotCake.ingredients.some(item => item.name === 'Nueces peladas' && item.quantity === 80));
assert.equal(violation(carrotCake, ['Sin frutos secos']), 'Sin frutos secos');
assert.throws(() => assertRecipeRestrictions(carrotCake, ['Sin frutos secos']), /Sin frutos secos/);

const blocked = [
  ['Burrata', 'Sin lácteos'], ['Ricotta', 'Sin leche'], ['Leche sin lactosa', 'Sin lácteos'],
  ['Nueces peladas', 'Sin nuez'], ['Nuez pelada', 'Sin nueces'], ['Piñones', 'Sin frutos secos'],
  ['Almendras tostadas', 'Sin frutos de cáscara'], ['Mantequilla de cacahuete', 'Sin frutos secos'],
  ['Leche de almendras', 'Sin frutos secos'], ['Queso vegano de anacardos', 'Sin frutos secos'],
  ['Claras pasteurizadas', 'Sin huevo'], ['Huevos', 'sin leche, huevo'], ['Burrata', 'sin huevo y leche'],
  ['Merluza', 'Sin pescado'], ['Chipirones', 'Sin marisco'], ['Zamburiñas', 'Sin marisco'],
  ['Salsa de soja', 'Sin soja'], ['Ajonjolí', 'Sin sésamo'], ['Gambas', 'Vegetariana'], ['Burrata', 'Vegana'],
  ['Leche de coco y nata', 'Sin lácteos'], ['Pan sin gluten con harina de trigo', 'Sin gluten'],
  ['Nuez moscada y nueces', 'Sin frutos secos'], ['Cacahuetes', 'sin cacahuete'],
  ['NUECES PELADAS', 'SIN FRUTOS SECOS'], ['Macarrones', 'Sin gluten']
];
for (const [ingredient, restriction] of blocked) assert.equal(violation(recipe(ingredient), [restriction]), restriction, `${ingredient}: debe excluirse para ${restriction}`);
const allowed = [
  ['Aceite de oliva', 'Sin lácteos'], ['Leche de coco', 'Sin lácteos'], ['Leche de almendras', 'Sin lácteos'],
  ['Mantequilla de cacahuetes', 'Sin lácteos'], ['Queso vegano de anacardos', 'Sin lácteos'],
  ['Harina de arroz', 'Sin gluten'], ['Harina de trigo sarraceno', 'Sin gluten'], ['Pan sin gluten', 'Sin gluten'],
  ['Nuez moscada', 'Sin frutos secos'], ['Nuez de coco', 'Sin frutos secos'],
  ['Mayonesa sin huevo', 'Sin huevo'], ['Mayonesa vegana', 'Sin huevo'],
  ['Repollo', 'Sin pollo'], ['Tomate', 'Sin tomate seco'], ['Burrata', 'Sin pescado']
];
for (const [ingredient, restriction] of allowed) assert.equal(violation(recipe(ingredient), [restriction]), undefined, `${ingredient}: falsa coincidencia para ${restriction}`);
assert.equal(violation({ ...recipe('Aceite'), title: 'Salsa sin leche', description: 'Sin huevos ni nueces.' }, ['Sin lácteos', 'Sin huevo', 'Sin frutos secos']), undefined);
assert.equal(violation(carrotCake, []), undefined);
console.log(`PASS REV-D24-001: Carrot cake real, ${blocked.length} exclusiones y ${allowed.length + 2} controles de falsas coincidencias; el guard compartido rechaza también la generación incompatible.`);
