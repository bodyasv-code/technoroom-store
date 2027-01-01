import {build,transform} from 'esbuild';
import postcss from 'postcss';
import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve('public');
const directory=resolve(root,'catalog-assets');
await mkdir(directory,{recursive:true});
async function asset(name,ext,bytes){
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
  const file=name+'-'+hash+'.'+ext;
  await writeFile(resolve(directory,file),bytes);
  return '/catalog-assets/'+file;
}

// Use only the public browser entry points. No environment variables or server modules.
async function bundle(name,entries){
  const result=await build({
    stdin:{contents:entries.map(file=>'import "./'+file+'";').join('\n'),resolveDir:root},
    bundle:true,format:'esm',platform:'browser',target:'es2020',minify:true,
    charset:'utf8',write:false,metafile:true,legalComments:'inline',
    plugins:[{name:'local-supabase',setup(ctx){
      ctx.onResolve({filter:/^https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\/\+esm$/},
        ()=>ctx.resolve('@supabase/supabase-js',{resolveDir:root,kind:'import-statement'}));
    }}]
  });
  const outputs=Object.values(result.metafile.outputs);
  if(outputs.length!==1||outputs[0].imports.length)throw Error('Unexpected dependencies in '+name);
  return asset(name,'js',result.outputFiles[0].contents);
}

// Keep Fontsource's Unicode ranges so browsers only request the glyph sets in use.
async function catalogFonts(){
  const base=new URL('./',import.meta.resolve('@fontsource-variable/manrope'));
  const faces=postcss.parse(await readFile(new URL('index.css',base),'utf8'));
  await writeFile(resolve(directory,'manrope-LICENSE.txt'),await readFile(new URL('LICENSE',base)));
  const preloads=[];
  for(const face of faces.nodes){
    if(face.name!=='font-face')continue;
    const src=face.nodes.find(node=>node.prop==='src');
    const [,path,subset]=src.value.match(/url\((\.\/files\/manrope-([a-z-]+)-wght-normal\.woff2)\)/);
    const href=await asset('manrope-'+subset,'woff2',await readFile(new URL(path,base)));
    src.value='url('+href+') format("woff2")';
    face.walkDecls('font-family',rule=>{rule.value='Manrope';});
    face.walkDecls('unicode-range',rule=>{
      // Spaces are in the preloaded Latin file, and ₴ is in the small Cyrillic extension.
      rule.value=rule.value.split(/,\s*/).filter(code=>{
        if(subset!=='latin' && ['U+D','U+20','U+A0'].includes(code))return false;
        return subset!=='latin-ext'||code!=='U+20B4';
      }).join(', ');
    });
    if(subset==='latin'||subset==='cyrillic'){
      preloads.push('<link rel="preload" as="font" type="font/woff2" crossorigin href="'+href+'">');
    }
  }
  if(preloads.length!==2)throw Error('Missing catalog font subsets');
  return preloads.join('')+'<style id="catalog-fonts">'+faces.toString()+'</style>';
}

// Reuse the same cached application when navigating home → catalog → product.
const [fonts,startup,app]=await Promise.all([
  catalogFonts(),
  bundle('startup',['store-analytics.js','catalog-layout.js']),
  bundle('catalog',['app.js','articles.js'])
]);

async function buildPage(page,source){
  let html=await readFile(source,'utf8');
  if(html.includes('https://fonts.googleapis.com')){
    html=html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">[\s\S]*?<\/noscript>/,'')
      .replace('</title>',()=>'</title>'+fonts);
  }
  // Combine the local styles in their original cascade order.
  const styles=[];
  html=html.replace(/<link rel="stylesheet" href="([\w-]+\.css)\?[^"]*">|<style>([\s\S]*?)<\/style>/g,
    (_,file,inline)=>{
      styles.push(file?readFile(resolve(root,file),'utf8'):inline);
      return styles.length===1?'<!--page-style-->':'';
    });
  const expectedStyles={home:5,product:6,catalog:6,checkout:3};
  if(styles.length!==expectedStyles[page])throw Error('Unexpected styles in '+page);
  // The menu otherwise requests its CSS relative to the JS bundle via import.meta.url.
  styles.push(readFile(resolve(root,'mobile-category-menu.css'),'utf8'));
  const css=(await Promise.all(styles)).join('\n').replaceAll("url('technoroom-logo.svg')","url('/technoroom-logo.svg')");
  const style=await asset(page,'css',css);

  // Keep the first screen and its interactive controls styled while the
  // complete sheet is in flight. Never remove rules from the cacheable stylesheet.
  // Repair a missing opening brace only in the parsed copy of the legacy admin rules.
  const initial=postcss.parse(css.replace('@media(max-width:800px).admin-nav','@media(max-width:800px){.admin-nav'));
  const names=new Set(html.match(/[\w-]+/g));
  const extra=/^(?:catalog-|product-card|product-image|product-footer|product-variants|product-placeholder|promotion-|mobile-catalog-|is-|analytics-|store-search|price|old-price|availability|add-button|empty-cart|product$|button$)/;
  const dynamic={
    home:/^(?:home-|hero-|article-|articles-|store-intro)/,
    product:/^(?:product-|detail-|gallery-|spec-|section-kicker|image-lightbox)/,
    checkout:/^(?:checkout-|cart-|payment-|active$|storefront-recommendation)/,
  }[page];
  initial.walkRules(rule=>{
    const possible=rule.selectors.some(selector=>{
      // Alternatives inside :is() and :where() need not all appear on this page.
      if(/:(?:is|where|has|not)\(/.test(selector))return true;
      const tokens=selector.matchAll(/[.#]([a-zA-Z_][\w-]*)/g);
      return Array.from(tokens,match=>match[1]).every(name=>names.has(name)||extra.test(name)||dynamic?.test(name));
    });
    if(!possible)rule.remove();
  });
  initial.walkAtRules(rule=>{if(rule.nodes?.length===0)rule.remove();});
  const {code:critical}=await transform(initial.toString(),{loader:'css',minify:true,charset:'utf8',target:'es2020'});
  if(/<\/style/i.test(critical))throw Error('Invalid inline CSS');
  const firstPaint='<style id="'+page+'-initial">'+critical+'</style>'+
    '<link id="mobile-category-menu-style" rel="stylesheet" href="'+style+'" media="print" onload="this.onload=null;this.media=\'all\'">'+
    '<noscript><link rel="stylesheet" href="'+style+'"></noscript>';
  html=html.replace('<!--page-style-->',()=>firstPaint)
    .replace(/<link rel="modulepreload" href="[^"]+">/g,'')
    .replace(/<script type="module" src="store-analytics\.js[^"]*"><\/script>/,'')
    .replace(/<script type="module" src="articles\.js[^"]*"><\/script>/,'')
    .replace(/<script (?:defer )?src="supabase-config\.js"><\/script>/,
      '<script type="module" src="'+startup+'"></script><script defer src="supabase-config.js"></script>')
    .replace(/<script type="module" src="catalog-layout\.js[^"]*"><\/script>/,'')
    .replace(/src="app\.js\?[^"]*"/,'src="'+app+'"');
  if(!html.includes(startup)||!html.includes(app)||!html.includes(style)||
     html.indexOf(startup)>html.indexOf('src="supabase-config.js"')||html.indexOf('src="supabase-config.js"')>html.indexOf(app)){
    throw Error('Unexpected script order in '+page);
  }
  return html;
}

const [catalog,product,home,checkout]=await Promise.all([
  buildPage('catalog','server/catalog-template.html'),
  buildPage('product','server/product-template.html'),
  buildPage('home','public/index.html'),
  buildPage('checkout','public/checkout.html')
]);
// Preserve the unbundled homepage for local development and repeated builds.
await cp(root,resolve('dist'),{recursive:true});
await Promise.all([
  writeFile('dist/index.html',home),
  writeFile('dist/checkout.html',checkout),
  writeFile('server/catalog-built-template.html',catalog),
  writeFile('server/product-built-template.html',product)
]);
