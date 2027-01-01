import assert from 'node:assert/strict';
import {searchScore, findSearchProducts, normalizeSearch, rankStoreProducts, similarSearchFilter} from '../public/store-search.js';
const products = [
  {id:1,name:'БФП Canon i-SENSYS MF664Cdw',sku:'6928C008',brand:'Canon'},
  {id:2,name:'Проєктор Epson EH-TW9400',sku:'V11H928040',brand:'Epson'},
  {id:3,name:'Картридж для Epson EH-TW9400',sku:'OTHER',brand:'Epson',description:'6928C008'},
  {id:4,name:'Прихована модифікація',sku:'6928C008',parentProductId:1},
];
assert.equal(findSearchProducts(products,'6928 C008')[0].id,1);
assert.equal(findSearchProducts(products,'eh tw9400')[0].id,2);
assert.equal(findSearchProducts(products,'MF-664Cdw')[0].id,1);
assert.equal(findSearchProducts(products,'CANON mf664cdw')[0].id,1);
assert.equal(findSearchProducts(products,'проектор epson')[0].id,2);
assert.equal(findSearchProducts(products,'немає такого товару').length,0);
assert.equal(findSearchProducts(products,'6928C008').some(p=>p.id===4),false);
assert.equal(searchScore(products[0],''),0);
assert.equal(searchScore(products[1],'canon'),-1);
assert.equal(normalizeSearch('  EH—TW9400  '),'eh tw9400');

const printer={id:4331,name:'БФП А4 кол. Canon i-SENSYS MF667Cdw з Wi-Fi (6928C001)',sku:'6928C001',brand:'Canon'};
const toner={id:4903,name:'Картридж Canon 075 MF664Cdw/MF667Cdw',sku:'075',brand:'Canon'};
const paper={id:4832,name:'Набір Canon RP-108 для 108 фотознімків',sku:'8568B001',brand:'Canon'};
const tips={id:1149,name:'Наконечники для стилусів до проеткорів Epson',brand:'Epson'};
const rows=[toner,tips,printer,paper,...products];
for(const q of ['Canon MF667Cdw','MF667','MF-667Cdw','6928 C001','Canon 6928C001','i-sensys mf667']){
  assert.equal(findSearchProducts(rows,q)[0]?.id,4331,q);
  assert.equal(rankStoreProducts(rows,q).approximate,false);
}
for(const [q,id] of [
  ['Cnaon MF667Cdw',4331],['Canonn MF667',4331],['Cnon MF667',4331],
  ['Canqn MF667',4331],['MF667Dcw',4331],['Сanon RP108',4832],['8568В001',4832],
  ['сфтщт кз108',4832],['Epsno EH-TW9400',2],['проеткор Epson',2],['ghjtrnjh Epson',2]
]){
  const result=rankStoreProducts(rows,q);
  assert.ok(result.approximate,q);
  assert.equal(findSearchProducts(rows,q)[0]?.id,id,q);
  assert.ok(similarSearchFilter(q),q);
}
assert.deepEqual(findSearchProducts(rows,'Epsno').map(p=>p.id).sort(),[1149,2,3]);
assert.deepEqual(findSearchProducts(rows,'6928C009'),[]);
assert.deepEqual(findSearchProducts([printer],'MF676Cdw'),[]);
assert.deepEqual(findSearchProducts([printer],'MF67Cdw'),[]);
assert.deepEqual(findSearchProducts([printer],'Cnaon MF667Dcw'),[]);
assert.deepEqual(findSearchProducts([{name:'HP'},{name:'AA'}],'HB'),[]);
assert.deepEqual(findSearchProducts([{name:'Epson',parentProductId:4}],'Epsno'),[]);
assert.equal(rankStoreProducts(rows,'Cnaon',{allowSimilar:false}).scores.size,0);
assert.equal(rankStoreProducts(rows,'проеткор Epson').scores.has(tips),false);
assert.equal(findSearchProducts([tips],'проеткор Epson')[0],tips);
assert.deepEqual(findSearchProducts([printer,{name:'Cnaon'}],'Cnaon'),[{name:'Cnaon'}]);
assert.equal(similarSearchFilter('123456'),'');
assert.equal(similarSearchFilter('...'),'');
assert.equal(similarSearchFilter('Canon*)(MF667'),similarSearchFilter('Canon MF667'));
assert.equal(similarSearchFilter('a'.repeat(300)),'');
assert.equal(normalizeSearch(null),'');
console.log('Store search: models before accessories, exact SKU, keyboard layout, letter edits and unchanged digits passed');
