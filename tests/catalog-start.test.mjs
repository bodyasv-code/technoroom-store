import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url),'utf8');
const startup = read('public/catalog-start.js');
const app = read('public/app.js');

test('Each header has a native catalog destination and starts before app.js', () => {
  for (const page of ['public/index.html','public/checkout.html','server/catalog-template.html','server/product-template.html']) {
    const html = read(page);
    assert.match(html, /<a [^>]*id="(?:catalogMenuToggle|homeCatalogToggle)"[^>]*href="\/catalog"/);
    assert.match(html, /<script defer src="catalog-start.js[\s\S]+src="app.js[^"]+menu=20261218/);
  }
  assert.equal(app.match(/\bmountMegaCatalog\(\)/g).length,2);
  assert.ok(app.indexOf('\nmountMegaCatalog()') > app.indexOf('const loadStorefrontCategories ='));
  assert.match(app,/dispatchEvent\(new Event\('catalog-initialized'\)\)/);
});

class Link extends EventTarget {
  attrs = new Map();
  textContent = 'Каталог';
  href = '/catalog';
  hasAttribute(k) {return this.attrs.has(k)}
  setAttribute(k,v) {this.attrs.set(k,v)}
  removeAttribute(k) {this.attrs.delete(k)}
  contains(x) {return x===this}
  click() {return this.dispatchEvent(new Event('click',{cancelable:true}))}
}
function setup(){
  const toggle=new Link(), intro=new Link(), document=new EventTarget(), window=new EventTarget();
  document.getElementById=()=>toggle;
  document.querySelectorAll=()=>[intro];
  const actions=[];
  let tick;
  vm.runInNewContext(startup,{document,window,location:{assign:u=>actions.push(u)},
    setTimeout(cb,ms){assert.equal(ms,3000);tick=cb},clearTimeout(){tick=null}});
  return {toggle,intro,document,actions,timeout(){tick?.()},finish(success=true){
    if(success){
      toggle.setAttribute('aria-expanded','false');
      for(const link of [toggle,intro]) link.addEventListener('click',e=>{e.preventDefault();actions.push(link===toggle?'menu':'intro')});
    }
    toggle.dispatchEvent(new Event('catalog-initialized'));
  }};
}
for (const id of ['toggle','intro']) test('Replays only one early '+id+' click',()=>{
  const f=setup();
  assert.equal(f[id].click(),false);
  assert.ok(f.toggle.hasAttribute('aria-busy'));
  f.finish();f.timeout();
  assert.deepEqual(f.actions,[id==='toggle'?'menu':'intro']);
  assert.equal(f.toggle.textContent,'Каталог');
  assert.ok(!f.toggle.hasAttribute('aria-busy'));
});
test('Cancellation prevents late opening or redirect',()=>{
  for(const action of ['second','pointerdown','focusin','Escape']){
    const f=setup();f.toggle.click();
    if(action==='second')f.toggle.click();
    else f.document.dispatchEvent(action==='Escape'?Object.assign(new Event('keydown'),{key:action}):new Event(action));
    f.timeout();f.finish();assert.deepEqual(f.actions,[]);
  }
});
test('Unavailable categories or timeout use the catalog link once, never redirect on idle',()=>{
  for (const timeout of [true,false]){
    const f=setup();f.toggle.click();
    if(timeout)f.timeout();
    f.finish(false);f.timeout();
    assert.deepEqual(f.actions,['/catalog']);
    assert.equal(f.toggle.click(),true);
  }
  const f=setup();f.finish(false);
  assert.deepEqual(f.actions,[]);assert.equal(f.toggle.click(),true);
});
