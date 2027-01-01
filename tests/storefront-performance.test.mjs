import {test} from 'node:test';
import vm from 'node:vm';
import {applyCustomerProductPolicy} from '../public/product-content-policy.js';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {loadCheckoutCart,loadStorefrontSelection} from '../public/storefront-selection.js';
import {previewMap} from '../public/storefront-preview-map.js';
import {previewUrl,previewAttributes,restoreOriginal} from '../public/storefront-images.js';
import {htmlEscape} from '../public/product-seo.js';

const prefix='https://yioxzymgswewjphkuxjs.supabase.co/storage/v1/object/public/product-images/';
const read=file=>readFile(new URL('../public/'+file,import.meta.url));
test('catalog cards defer detail work, keep clean content and isolate refreshed rows',async()=>{
  const source=(await read('app.js')).toString();
  const code=source.slice(source.indexOf('const storeProductFromRow ='),source.indexOf('async function lookupStoreSearch'));
  let calls=0;
  const convert=vm.runInNewContext(code+';storeProductFromRow',{
    applyCustomerProductPolicy,readableText:v=>String(v??'').trim(),compactProductName:n=>n,
    availableStockQuantity:item=>item.stock_quantity,isProjectorProduct:item=>item.category==='projectors',
    resolveProjectorSpecifications:item=>{calls++;return item.specifications},
    normalizeSpecifications:values=>{calls++;return values}
  });
  const row={id:10,category:'projectors',stock_quantity:2,description:'<p>Текст</p>',specifications:{Brightness:'4000'}};
  const first=convert(row);
  assert.equal(first.stock,true);
  assert.equal(first.description,'Текст');
  assert.equal(calls,0);
  assert.equal(first.specifications,first.specifications);
  assert.equal(calls,1);
  const updated=convert({...row,category:'office-mfp-color',specifications:{Color:'Black'}});
  assert.equal(updated.specifications.Color,'Black');
  assert.equal(first.specifications.Brightness,'4000');
  assert.equal(calls,2);
});
test('each preview resolves to a shipped WebP and no thumbnail can replace an original',async()=>{
  const assets=new Set();
  for(const [file,roles] of Object.entries(previewMap)){
    assert.equal(previewUrl(prefix+file,'zoom'),prefix+file);
    for(const [role,id] of Object.entries(roles)){
      assert.match(id,/^[a-f0-9]{20}$/);
      const source=file.startsWith('https://')?'/api/product-image?id=1':prefix+file;
      assert.equal(previewUrl(source,role,file),'/previews/'+id+'.webp');
      assets.add(id+'.webp');
    }
  }
  assert.deepEqual(new Set(await readdir(new URL('../public/previews/',import.meta.url))),assets);
  for(const asset of assets){
    const image=await read('previews/'+asset);
    assert.equal(image.toString('ascii',0,4),'RIFF');
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.equal(image.readUInt32LE(4)+8,image.length);
  }
});
test('catalog previews are keyed by the actual image behind the product proxy',()=>{
  const file='https://www.technoroom.com.ua/product-content/epson-247-1-20261122.png';
  for(const prefix of ['','https://www.technoroom.com.ua']){
    const url=prefix+'/api/product-image?id=247';
    assert.match(previewUrl(url,'card',file),/^\/previews\//);
    assert.equal(previewUrl(url,'card',file+'?v=2'),url);
    assert.equal(previewUrl(url,'card'),url);
    assert.equal(previewUrl(url,'zoom',file),url);
    assert.ok(previewAttributes(url,'card',htmlEscape,file).includes('data-original-image="'+url+'"'));
  }
});
test('the matching banner and article share bytes, other paths and sources are preserved',()=>{
  const banner=prefix+'banners/1792607232870-9iqpjh.png';
  const article=prefix+'articles/1792607133182-wwazt7.png';
  assert.equal(previewUrl(banner,'banner'),previewUrl(article,'article'));
  assert.match(previewAttributes(banner,'banner',htmlEscape),/data-original-image=/);
  for(const src of [banner+'?v=2',banner.replace('supabase.co','example.org'),prefix+'products/new.jpg','/api/product-image?id=7']){
    assert.equal(previewUrl(src,'banner'),src);
  }
  const img={dataset:{originalImage:article},src:'bad'};
  restoreOriginal(img);
  assert.equal(img.src,article);
  img.src='another';restoreOriginal(img);
  assert.equal(img.src,'another');
});
function client({selectionError=false,extrasError=false}={}){
  const calls=[];
  return {calls,from(table){
    assert.equal(table,'products');
    return {
      select(fields){assert.equal(fields,'id,price');return this},
      eq(k,v){assert.equal(k,'is_active');assert.equal(v,true);return this},
      order(){return this},
      limit(n){calls.push(n);return selectionError?{error:new Error('recommendations')}:{data:[{id:1},{id:2,price:10},{id:3}]}},
      in(k,ids){assert.equal(k,'id');calls.push(ids);return extrasError?{error:new Error('cart')}:{data:[{id:2,price:12},{id:99}]}}
    };
  }};
}
const options={columns:'id,price',cart:[],recentIds:[],checkout:false};
test('checkout can render before optional requests and missing rows cannot reappear',async()=>{
  const db=client(),cart=[{productId:2,quantity:2},{productId:3}];
  const panel=await loadCheckoutCart(db,{...options,cart,recentIds:[3,2,99]});
  assert.deepEqual(db.calls,[[2,3]]);
  assert.equal(panel.rows[0].price,12);
  cart.length=0;
  assert.deepEqual(await panel.suggestions(),[{id:1},{id:99}]);
  assert.deepEqual(db.calls,[[2,3],12,[99]]);
  assert.equal(panel.rows[0].price,12);
});
test('an empty cart is immediate and an unavailable cart lookup never uses recommendations',async()=>{
  const db=client({selectionError:true});
  const empty=await loadCheckoutCart(db,options);
  assert.deepEqual(db.calls,[]);
  assert.deepEqual(empty.rows,[]);
  assert.deepEqual(await empty.suggestions(),[]);
  const broken=client({extrasError:true});
  await assert.rejects(loadCheckoutCart(broken,{...options,cart:[439]}),/cart/);
  assert.deepEqual(broken.calls,[[439]]);
});
test('fresh homepage skips a full sweep, including on an empty cart',async()=>{
  const db=client();await loadStorefrontSelection(db,options);
  assert.deepEqual(db.calls,[60]);
});
test('checkout prioritizes fresh cart rows, drops inactive records, deduplicates history',async()=>{
  const db=client(),rows=await loadStorefrontSelection(db,{...options,cart:[{productId:2},{productId:3}],recentIds:[99,2],checkout:true});
  assert.deepEqual(db.calls,[12,[2,3,99]]);
  assert.deepEqual(rows,[{id:1},{id:2,price:12},{id:99}]);
});
test('checkout does not fall back to stale prices when cart lookup fails',async()=>{
  const config={...options,checkout:true,cart:[{productId:2}]};
  await assert.rejects(loadStorefrontSelection(client({extrasError:true}),config),/cart/);
  const rows=await loadStorefrontSelection(client({selectionError:true}),config);
  assert.equal(rows[0].price,12);
});
