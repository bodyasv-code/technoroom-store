import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {recommendedProducts,catalogAlternatives} from '../public/store-recommendations.js';
import {productAvailability} from '../public/product-seo.js';
import {previewAttributes} from '../public/storefront-images.js';
import {formatProductPrice} from '../public/store-pricing.js';
const product=(id,extra={})=>({id,name:'Live product '+id,type:'printers',price:100,stock:true,image:'photo.jpg',...extra});
const rows=[product(20),product(21),product(22,{image:null}),product(23,{type:'audio'}),product(24,{parentProductId:20}),product(25,{stock:false}),product(26,{price:0}),product(27,{price:-1})];
assert.deepEqual(recommendedProducts(rows,{currentId:20}).map(row=>row.id),[21,22]);
assert.deepEqual(recommendedProducts(rows,{allowedCategories:new Set(['audio'])}).map(row=>row.id),[23]);
assert.deepEqual(recommendedProducts([product(1),product(2,{stock:undefined})]).map(row=>row.id),[1]); // Real database ID 1 is not a forbidden demo ID.
assert.deepEqual(recommendedProducts([product(20),product(24,{parentProductId:20})],{currentId:24}),[]);
const filtered=[product(41,{price:60000}),product(42,{price:50000}),product(43,{price:60000}),
  product(44,{price:55000,stock:false}),product(45,{price:70000}),product(46,{price:59000})];
const discounted=p=>p.id===43?49000:p.price;
const alternatives=catalogAlternatives(filtered,[filtered[0]],'50000','60000',discounted);
assert.deepEqual(alternatives.map(p=>p.id),[42,46]);
assert.deepEqual(catalogAlternatives(filtered,filtered,'','',discounted),[]);
assert.deepEqual(catalogAlternatives(filtered,[],'70000','',discounted).map(p=>p.id),[45]);
const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
assert.ok(!source.includes('fallbackProducts'));assert.ok(source.includes('let products = [];'));
assert.ok(!source.includes('<h2>Популярні товари</h2>'));
assert.ok(source.includes('checkout(); refreshStorefrontRecommendations();'));
assert.ok(!source.includes('[0, 700, 1800]'));
const block=source.slice(source.indexOf('const recommendationEscape'),source.indexOf('/* Каталог будується за реальним деревом'));
const events=new Map(),storage=new Map();let root=null;
const main={append(node){root=node;}};
const context={productAvailability,formatProductPrice,previewAttributes,products:[],productsLoaded:false,isProductPage:true,catalogProductScope:'all',location:{search:'?id=20'},URLSearchParams,
 recommendedProducts,get:id=>context.products.find(row=>Number(row.id)===Number(id)),imageUrl:row=>row.image||'',salePrice:row=>row.price,money:String,
 localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
 document:{querySelector:selector=>selector==='main'?main:root,createElement:()=>({innerHTML:'',remove(){root=null;}}),addEventListener:(name,callback)=>events.set(name,callback)}};
const availabilityBlock=source.slice(source.indexOf('function productMoney('),source.indexOf('function card(product)'))+
  source.slice(source.indexOf('function availability(product)'),source.indexOf('function openInquiry(id)'));
vm.createContext(context);vm.runInContext(availabilityBlock+block+';this.refresh=refreshStorefrontRecommendations;',context);
context.refresh();assert.equal(root,null);assert.equal(storage.size,0);
// Simulate a slow response after any old fixed timer would have expired.
context.products=rows;context.productsLoaded=true;
vm.runInContext('checkoutSuggestionsPending=true',context);
context.refresh();assert.equal(root,null,'Do not briefly show the cart itself as suggestions');
vm.runInContext('checkoutSuggestionsPending=false',context);
context.refresh();
assert.ok(root.innerHTML.includes('<h2>Рекомендуємо</h2>'));assert.ok(root.innerHTML.includes('Live product 21'));
assert.ok(!root.innerHTML.includes('Live product 23'));assert.ok(!root.innerHTML.includes('Live product 25'));
assert.equal(JSON.parse(storage.get('technoroom-recently-viewed'))[0],20);
// Full hydration replaces the first screen and updates recommendations again.
context.products=[product(20),product(30)];events.get('technoroom:catalog-ready')();
assert.ok(root.innerHTML.includes('Live product 30'));assert.ok(!root.innerHTML.includes('Live product 21'));
const pictured=vm.runInContext("recommendationImage({name:'БФП',image:'https://yioxzymgswewjphkuxjs.supabase.co/storage/v1/object/public/product-images/products/import-4755-1791491225191-0.jpg'})",context);
assert.match(pictured,/src="\/previews\/[a-f0-9]{20}\.webp" data-original-image="https:/);
assert.match(pictured,/loading="lazy".*fetchpriority="low"/);
context.products=[product(20,{stock:false,stockQuantity:0,supplierStockUncertain:true})];context.refresh();
assert.ok(root.innerHTML.includes('Наявність уточнюється'));assert.ok(!root.innerHTML.includes('Немає в наявності'));
context.products=[product(20,{stock:true,stockQuantity:2,supplierStockUncertain:true})];context.refresh();
assert.ok(!root.innerHTML.includes('Наявність уточнюється'));assert.ok(root.innerHTML.includes('Закінчується'));
context.products=[product(20,{stock:true,stockQuantity:3,supplierStockUncertain:true})];context.refresh();
assert.ok(!root.innerHTML.includes('Наявність уточнюється'));assert.ok(root.innerHTML.includes('В наявності'));
context.products=[];context.refresh();assert.equal(root,null);
context.products=[...rows,...filtered];context.isProductPage=false;context.location.search='';
context.pool=alternatives;
vm.runInContext('catalogRecommendationPool=pool;refreshStorefrontRecommendations()',context);
assert.match(root.innerHTML,/Live product 42/);
assert.doesNotMatch(root.innerHTML,/Live product (21|41|43|44|45)/);
vm.runInContext('catalogRecommendationPool=[];refreshStorefrontRecommendations()',context);
assert.doesNotMatch(root.innerHTML,/Рекомендуємо/);
assert.match(root.innerHTML,/Нещодавно переглянуті/);
assert.match(source,/catalogAlternatives\(shown,visible,priceMin\?\.value,price\.value,salePrice\)/);
console.log('No demo cards or timed races, late data/hydration, genuine catalog IDs, category scope, stock/price, variants and recent-history guards: OK');
