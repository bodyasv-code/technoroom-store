import {build,transform} from 'esbuild';
import postcss from 'postcss';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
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

let html=await readFile('server/catalog-template.html','utf8');
const [startup,app]=await Promise.all([
  bundle('startup',['store-analytics.js','catalog-layout.js']),
  bundle('catalog',['app.js'])
]);
// Combine the local styles in their original cascade order. Keep the external font separate.
const styles=[];
html=html.replace(/<link rel="stylesheet" href="([\w-]+\.css)\?[^"]*">|<style>([\s\S]*?)<\/style>/g,
  (_,file,inline)=>{
    styles.push(file?readFile(resolve(root,file),'utf8'):inline);
    return styles.length===1?'<!--catalog-style-->':'';
  });
if(styles.length!==6)throw Error('Unexpected catalog styles');
// The menu otherwise requests its CSS relative to the JS bundle via import.meta.url.
styles.push(readFile(resolve(root,'mobile-category-menu.css'),'utf8'));
const css=(await Promise.all(styles)).join('\n').replaceAll("url('technoroom-logo.svg')","url('/technoroom-logo.svg')");
const style=await asset('catalog','css',css);

// Keep the server-rendered catalog and its interactive controls styled while the
// complete sheet is in flight. Never remove rules from the cacheable stylesheet.
// Repair a missing opening brace only in the parsed copy of the legacy admin rules.
const initial=postcss.parse(css.replace('@media(max-width:800px).admin-nav','@media(max-width:800px){.admin-nav'));
const names=new Set(html.match(/[\w-]+/g));
const extra=/^(?:catalog-|product-card|product-image|product-footer|product-variants|product-placeholder|promotion-|mobile-catalog-|is-|analytics-|store-search|price|old-price|availability|add-button|empty-cart|product$|button$)/;
initial.walkRules(rule=>{
  const possible=rule.selectors.some(selector=>{
    // Alternatives inside :is() and :where() need not all appear on this page.
    if(/:(?:is|where|has|not)\(/.test(selector))return true;
    const tokens=selector.matchAll(/[.#]([a-zA-Z_][\w-]*)/g);
    return Array.from(tokens,match=>match[1]).every(name=>names.has(name)||extra.test(name));
  });
  if(!possible)rule.remove();
});
initial.walkAtRules(rule=>{if(rule.nodes?.length===0)rule.remove();});
const {code:critical}=await transform(initial.toString(),{loader:'css',minify:true,charset:'utf8',target:'es2020'});
if(/<\/style/i.test(critical))throw Error('Invalid inline catalog CSS');
const firstPaint='<style id="catalog-initial">'+critical+'</style>'+
  '<link id="mobile-category-menu-style" rel="stylesheet" href="'+style+'" media="print" onload="this.onload=null;this.media=\'all\'">'+
  '<noscript><link rel="stylesheet" href="'+style+'"></noscript>';
html=html.replace('<!--catalog-style-->',()=>firstPaint)
  .replace(/<link rel="modulepreload" href="[^"]+">/g,'')
  .replace(/<script type="module" src="store-analytics\.js[^"]*"><\/script>/,'<script type="module" src="'+startup+'"></script>')
  .replace(/<script type="module" src="catalog-layout\.js[^"]*"><\/script>/,'')
  .replace(/src="app\.js\?[^"]*"/,'src="'+app+'"');
if(!html.includes(startup)||!html.includes(app)||!html.includes(style)||
   !html.includes('src="supabase-config.js"')||html.indexOf('src="supabase-config.js"')>html.indexOf(app)){
  throw Error('Catalog template changed, check script order');
}
await writeFile('server/catalog-built-template.html',html);
