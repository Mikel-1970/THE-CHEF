import {test,expect} from '@playwright/test';
import {chefLibrary} from '../src/data/library';
import {dishCategory,matchesDishCategory,DISH_CATEGORIES,canonicalDishCategory} from '../src/utils/dishCategories';
test('new categories classify titles without treating ingredient bread as a bread recipe',()=>{
 const base=chefLibrary[0];
 for(const title of ['Pan integral','Panecillos de leche','Focaccia'])expect(dishCategory({...base,title})).toBe('Panes');
 for(const title of ['Bizcocho de limón','Muffins de chocolate','Donuts glaseados'])expect(dishCategory({...base,title,recipeKind:'dessert',libraryCategory:'Postres'})).toBe('Bizcochos, muffins y donuts');
 expect(dishCategory({...base,title:'Merluza',libraryCategory:'Pescados'})).toBe('Pescados y mariscos');
 expect(dishCategory({...base,title:'Ensalada',libraryCategory:'Verduras'})).toBe('Verduras y ensaladas');
 expect(dishCategory({...base,title:'Sopa de ajo con pan',libraryCategory:'Sopas y cremas'})).toBe('Sopas, cremas y salsas');
 expect(matchesDishCategory({...base,style:'Alta cocina'},'Alta cocina')).toBe(true);
 expect(matchesDishCategory({...base,style:'Tradicional'},'Alta cocina')).toBe(false);
});

test('merged soups and sauces preserve old category links and include both kinds',()=>{
 const base=chefLibrary[0];
 expect(DISH_CATEGORIES.filter(c=>c==='Sopas, cremas y salsas')).toHaveLength(1);
 expect(DISH_CATEGORIES).not.toContain('Salsas');expect(DISH_CATEGORIES).not.toContain('Sopas y cremas');
 for(const old of ['Salsas','Sopas y cremas'])expect(canonicalDishCategory(old)).toBe('Sopas, cremas y salsas');
 for(const title of ['Salsa boloñesa','Pesto rosso'])expect(matchesDishCategory({...base,title},'Sopas, cremas y salsas')).toBe(true);
 expect(matchesDishCategory({...base,title:'Sopa de ajo',libraryCategory:'Sopas y cremas'},'Salsas')).toBe(true);
});
