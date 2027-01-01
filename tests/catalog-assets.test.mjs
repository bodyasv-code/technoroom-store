import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {previewUrl,previewAttributes} from '../public/storefront-images.js';
import {htmlEscape} from '../public/product-seo.js';
import {renderProductPage} from '../server/product-page.js';

test('built home and product pages ship first paint, local assets and independent product metadata',async t=>{
  const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
  const home=await read('dist/index.html').catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return null;
  });
  if(home===null)return t.skip('Run the storefront build first');
  assert.equal(JSON.parse(await read('vercel.json')).outputDirectory,'dist');
  const product=await read('server/product-built-template.html');
  const checkout=await read('dist/checkout.html');
  const catalog=await read('server/catalog-built-template.html');
  const bundle=html=>html.match(/src="(\/catalog-assets\/catalog-[\da-f]+\.js)"/)?.[1];
  assert.ok(bundle(product));
  assert.equal(bundle(product),bundle(catalog));
  assert.equal(bundle(home),bundle(catalog));
  assert.equal(bundle(checkout),bundle(catalog));
  assert.match(checkout,/id="checkout-initial"/);
  assert.match(checkout,/id="mobile-category-menu-style" rel="stylesheet" href="\/catalog-assets\/checkout-/);
  assert.doesNotMatch(checkout,/as="font"|src="app\.js|src="store-analytics\.js/);
  assert.match(checkout,/checkout-submit" type="submit" disabled/);
  assert.equal(checkout.match(/<form id="checkoutForm">[\s\S]*?<\/form>/)?.[0],
    (await read('public/checkout.html')).match(/<form id="checkoutForm">[\s\S]*?<\/form>/)?.[0]);
  assert.ok((await read('dist'+bundle(home))).includes('articles-section'));
  for(const [page,html,selectors] of [
    ['home',home,['.store-intro','.home-hero','.article-card']],
    ['product',product,['.product-detail-visual','.product-showcase','.product-buy-card']]
  ]){
    assert.doesNotMatch(html,/fonts\.(?:googleapis|gstatic)\.com|src="(?:articles|app|store-analytics)\.js/);
    assert.equal(html.match(/as="font"/g)?.length,2);
    assert.match(html,/src="\/catalog-assets\/startup-[^"]+"[\s\S]*src="supabase-config.js"[\s\S]*src="\/catalog-assets\/(?:catalog|home)-/);
    const critical=html.split('<style id="'+page+'-initial">')[1]?.split('</style>')[0];
    assert.ok(critical && gzipSync(critical).length<16*1024);
    for(const selector of [...selectors,'.analytics-consent','.mobile-catalog-panel']){
      assert.ok(critical.includes(selector),selector);
    }
    const style=html.match(/id="mobile-category-menu-style" rel="stylesheet" href="([^"]+)"/)?.[1];
    assert.ok(style?.startsWith('/catalog-assets/'+page+'-'));
    assert.ok(html.includes('<noscript><link rel="stylesheet" href="'+style+'"></noscript>'));
    const files=new Set([...html.matchAll(/\/catalog-assets\/[\w-]+\.(?:js|css|woff2)/g)].map(m=>m[0]));
    for(const file of files){
      const bytes=await readFile(new URL('../dist'+file,import.meta.url));
      assert.ok(file.includes(createHash('sha256').update(bytes).digest('hex').slice(0,16)));
      if(file.endsWith('.js'))assert.ok(!bytes.includes('https://cdn.jsdelivr.net/npm/@supabase/supabase-js'));
    }
  }
  const item={id:439,category:'projectors',name:'Test Product',sku:'A1',price:100,stock_quantity:2,in_stock:true,is_active:true,image_path:'products/hero.jpg'};
  const html=renderProductPage(product,{item,base:item,variants:[],categories:[],promotions:[],promotionLinks:new Map()},{storageOrigin:'https://example.test'});
  assert.match(html,/<title>[^<]*Test Product[^<]*<\/title><link rel="preload" as="image" fetchpriority="high" href="[^"]+\/products\/hero.jpg">/);
  assert.match(html,/data-server-rendered="true"/);
  assert.match(html,/content-visibility:auto/);
  assert.match(html,/class="product-specification-group"[^>]+style="--spec-rows:1"/);
  assert.match(html,/application\/ld\+json/);
});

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
  assert.doesNotMatch(html,/fonts\.(?:googleapis|gstatic)\.com/);
  const fonts=html.match(/<style id="catalog-fonts">([\s\S]+?)<\/style>/)?.[1];
  assert.ok(fonts?.includes('font-display: swap'));
  const preloaded=[...html.matchAll(/as="font" type="font\/woff2" crossorigin href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(preloaded.length,2);
  for(const subset of ['cyrillic','latin']){
    const href=preloaded.find(p=>p.startsWith('/catalog-assets/manrope-'+subset+'-'));
    assert.ok(href && fonts.includes('url('+href+')'));
  }
  assert.match(fonts,/U\+400-45F/);
  assert.match(fonts,/U\+490-491/);
  assert.equal(fonts.match(/U\+20(?:,|-7E)/g)?.length,1);
  assert.equal(fonts.match(/U\+20B4/g)?.length,1);
  for(const [,file,hash] of fonts.matchAll(/url\((\/catalog-assets\/manrope-[\w-]+-([a-f0-9]{16})\.woff2)\)/g)){
    const data=await readFile(new URL('../public'+file,import.meta.url));
    assert.equal(data.toString('ascii',0,4),'wOF2');
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash);
  }
  assert.match(await readFile(new URL('../public/catalog-assets/manrope-LICENSE.txt',import.meta.url),'utf8'),/SIL Open Font License/i);
  const assets=[...html.replace(/<noscript>[\s\S]*?<\/noscript>/g,'').matchAll(/(?:src|href)="(\/catalog-assets\/(?:catalog|startup)-([a-f0-9]{16})\.(?:css|js))"/g)];
  assert.equal(assets.length,3);
  assert.match(html,/id="mobile-category-menu-style" rel="stylesheet" href="\/catalog-assets\/catalog-[a-f0-9]+\.css"/);
  assert.match(html,/catalog-start\.js[\s\S]+src="\/catalog-assets\/startup-[\s\S]+src="supabase-config\.js"[\s\S]+src="\/catalog-assets\/catalog-/);
  assert.doesNotMatch(html,/modulepreload|src="(?:store-analytics|catalog-layout|app)\.js/);
  const critical=html.match(/<style id="catalog-initial">([\s\S]+?)<\/style>/)?.[1];
  assert.ok(critical && gzipSync(critical).length<12*1024);
  assert.doesNotMatch(critical,/\.admin-shell|<\/style/i);
  assert.match(critical,/:is\(\.home-catalog-button,\s*\.catalog-menu-toggle\)/);
  for(const selector of ['.catalog-grid','.product-card','.product-image','.mobile-catalog-panel','.catalog-filter-panel','.analytics-consent','.store-shop-header']){
    assert.ok(critical.includes(selector),selector);
  }
  for(const [,file,hash] of assets){
    const data=await readFile(new URL('../public'+file,import.meta.url),'utf8');
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash);
    if(file.endsWith('.css')){
      assert.ok(html.includes(`href="${file}" media="print" onload="this.onload=null;this.media='all'"`));
      assert.ok(html.includes(`<noscript><link rel="stylesheet" href="${file}"></noscript>`));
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
