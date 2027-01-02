import test from 'node:test';
import assert from 'node:assert/strict';
import {checkCatalogSearch} from '../public/admin-search-check.js';

const products=[
  {id:1,name:'БФП Canon MF667Cdw',sku:'6928C008',is_active:true},
  {id:2,name:'Принтер Canon MF667Dcw',sku:'6928C009',is_active:false},
  {id:3,name:'Варіант Canon MF667Dcw',sku:'6928C010',is_active:true,parent_product_id:1},
  {id:4,name:'Варіант Canon MF667Dcw',sku:'6928C011',is_active:false,parent_product_id:2},
  {id:5,name:'Екран',description:'<p data-test="ignore">Проєктор&nbsp;Epson</p>',is_active:true},
];

test('hidden exact matches and variants never suppress the public suggestions',()=>{
  const before=structuredClone(products);
  const groups=checkCatalogSearch(products,'MF667Dcw');
  assert.deepEqual(groups.map(g=>g.matches.map(m=>m.product.id)),[[1],[2],[3,4]]);
  assert.deepEqual(groups.map(g=>g.approximate),[true,false,false]);
  assert.equal(groups[1].matches[0].product,products[1]);
  assert.deepEqual(products,before);
});
test('a compact SKU opens only the matching group and preserves digits',()=>{
  const matches=query=>checkCatalogSearch(products,query).map(g=>g.matches.map(m=>m.product.id));
  assert.deepEqual(matches('6928-C009'),[[],[2],[]]);
  assert.deepEqual(matches('6928c010'),[[],[],[3]]);
  assert.deepEqual(matches('6928C019'),[[],[],[]]);
});
test('uses readable descriptions and does not match markup or blank queries',()=>{
  assert.equal(checkCatalogSearch(products,'проектор epson')[0].matches[0].descriptionOnly,true);
  assert.deepEqual(checkCatalogSearch(products,'ignore')[0].matches,[]);
  for(const q of ['','  ','-', 'a'])assert.deepEqual(checkCatalogSearch(products,q),[]);
});
