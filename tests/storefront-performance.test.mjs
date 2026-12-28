import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {loadStorefrontSelection} from '../public/storefront-selection.js';
import {previewMap} from '../public/storefront-preview-map.js';
import {previewUrl,previewAttributes,restoreOriginal} from '../public/storefront-images.js';
import {htmlEscape} from '../public/product-seo.js';

const prefix='https://yioxzymgswewjphkuxjs.supabase.co/storage/v1/object/public/product-images/';
const read=file=>readFile(new URL('../public/'+file,import.meta.url));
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
