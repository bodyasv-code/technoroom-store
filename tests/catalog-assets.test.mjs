import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {previewUrl,previewAttributes} from '../public/storefront-images.js';
import {htmlEscape} from '../public/product-seo.js';

test('MFP card thumbnails keep the original URL for full size and fallback',()=>{
  const source='https://yioxzymgswewjphkuxjs.supabase.co/storage/v1/object/public/product-images/products/import-4755-1791491225191-0.jpg';
  const preview=previewUrl(source,'card');
  assert.match(preview,/^\/previews\/[a-f0-9]{20}\.webp$/);
  assert.equal(previewAttributes(source,'card',htmlEscape),'src="'+preview+'" data-original-image="'+source+'"');
  assert.equal(previewUrl(source,'zoom'),source);
  const replacement=source.replace('1791491225191','1791491225192');
  assert.equal(previewUrl(replacement,'card'),replacement);
});

test('built catalog loads the complete menu, consent, settings and app in order',async t=>{
  const path=new URL('../server/catalog-built-template.html',import.meta.url);
  const html=await readFile(path,'utf8').catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return null;
  });
  if(html===null)return t.skip('Run the catalog build first');
  const assets=[...html.matchAll(/(?:src|href)="(\/catalog-assets\/(?:catalog|startup)-([a-f0-9]{16})\.(?:css|js))"/g)];
  assert.equal(assets.length,3);
  assert.match(html,/id="mobile-category-menu-style" rel="stylesheet" href="\/catalog-assets\/catalog-[a-f0-9]+\.css"/);
  assert.match(html,/catalog-start\.js[\s\S]+src="\/catalog-assets\/startup-[\s\S]+src="supabase-config\.js"[\s\S]+src="\/catalog-assets\/catalog-/);
  assert.doesNotMatch(html,/modulepreload|src="(?:store-analytics|catalog-layout|app)\.js/);
  for(const [,file,hash] of assets){
    const data=await readFile(new URL('../public'+file,import.meta.url),'utf8');
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash);
    if(file.endsWith('.css')){
      assert.ok(data.includes('.mobile-catalog-panel[hidden]'));
      assert.ok(data.includes("url('/technoroom-logo.svg')"));
    }else if(file.includes('startup-')){
      assert.ok(data.includes('technoroom-analytics-consent'));
    }else{
      assert.ok(data.includes('catalogGrid'));
      assert.ok(!data.includes('https://cdn.jsdelivr.net/npm/@supabase/supabase-js'));
    }
  }
});
