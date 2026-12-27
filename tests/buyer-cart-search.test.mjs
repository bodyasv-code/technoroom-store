import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {quantityIssue, changeQuantity, restoreCart, cartRowsForDisplay} from '../public/cart-quantity.js';
import {storeSearchFilter, findSearchProducts} from '../public/store-search.js';
import {productAvailability} from '../public/product-seo.js';
import {FREE_DELIVERY_THRESHOLD} from '../public/merchant-policies.js';

const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const samsung={id:439,sku:'SP-LPF5DSAXXUA',name:'Samsung The Premiere 5',price:59999,stockQuantity:2};
const canon={id:4832,sku:'8568B001',name:'Набір Canon RP-108 для 108 фотознімків',price:1999,stockQuantity:4};

test('cart starts pending across storefront templates and resolves zero only for an empty cart',()=>{
  for(const path of ['public/index.html','public/checkout.html','server/catalog-template.html','server/product-template.html']){
    const html=readFileSync(new URL('../'+path,import.meta.url),'utf8');
    assert.match(html,/id="cartCount" aria-busy="true">…</);
    if(path.includes('checkout.html')){
      assert.match(html,/id="checkoutSummary" aria-busy="true"/);
      assert.match(html,/id="checkoutReviewTotal".*?checkout-submit" type="submit" disabled/);
    }
  }
  const start=app.indexOf('renderCart = () => {');
  const count={busy:true,removeAttribute(key){if(key==='aria-busy')this.busy=false;}};
  const ctx={cart:[{quantity:2},{quantity:1}],document:{getElementById:key=>key==='cartCount'?count:null}};
  runInNewContext(app.slice(start,app.indexOf('\n};',start)+3)+';renderCart()',ctx);
  assert.equal(count.busy,false);assert.equal(count.textContent,3);
  ctx.cart.length=0;ctx.renderCart();assert.equal(count.textContent,0);
});

test('remote candidates include compact SKU and model, then the same ranking applies locally',()=>{
  const other={name:'RP фотопапір для 108 знімків',id:4};
  for (const [q,product] of [['RP108',canon],['RP-108',canon],['Canon RP108',canon],['8568B001',canon],['splpf5dsaxxua',samsung]]) {
    const filter=storeSearchFilter(q);
    const patterns=[...filter.matchAll(/(sku|name)\.imatch\."([^"]+)"/g)];
    assert.ok(patterns.some(([,key,re])=>new RegExp(re.replaceAll('[^[:alnum:]]*','[^a-z0-9]*'),'i').test(product[key])));
    assert.equal(findSearchProducts([other,canon,samsung],q)[0].id,product.id);
  }
  assert.equal(storeSearchFilter('...'),'');
  assert.equal(storeSearchFilter('RP*)(108'),storeSearchFilter('RP 108'));
});

test('duplicate legacy entries count together, supplier stock is not double counted',()=>{
  const cart=restoreCart('[439,{"productId":"439","quantity":2},null]');
  assert.deepEqual(cart,[{productId:439,quantity:3}]);
  const product={...samsung,supplierAvailableQuantity:2};
  const rows=cartRowsForDisplay(cart,()=>product,productAvailability);
  assert.match(rows[0].issue,/Такої кількості/);
  assert.doesNotMatch(rows[0].issue,/\d/);
  assert.equal(quantityIssue({...product,stockQuantity:0},2),'');
  assert.ok(cartRowsForDisplay(cart,()=>undefined,productAvailability)[0].issue);
  assert.ok(cartRowsForDisplay(cart,()=>({...canon,price:0}),productAvailability)[0].issue);
  assert.deepEqual(restoreCart('bad'),[]);
});

test('manual input rejects excess and fractions, old quantities can be reduced in steps',()=>{
  const row={quantity:1};
  for(const q of [NaN,0,-1,1.5,3,100]) {
    assert.ok(changeQuantity(row,samsung,q));
    assert.equal(row.quantity,1);
  }
  assert.ok(quantityIssue({stockQuantity:120},100));
  row.quantity=4;
  assert.equal(changeQuantity(row,samsung,3),'');
  assert.ok(quantityIssue(samsung,row.quantity));
  assert.equal(changeQuantity(row,samsung,2),'');
  assert.equal(quantityIssue(samsung,row.quantity),'');
});

test('real add handler refuses a third unit without saving or tracking it',()=>{
  const start=app.indexOf('add = (id) => {');
  const cart=[],notices=[],events=[];
  let saves=0;
  const add=runInNewContext('('+app.slice(start+6,app.indexOf('\n};',start)+2)+')',{
    cart,get:()=>samsung,availability:productAvailability,quantityIssue,alert:x=>notices.push(x),
    save:()=>saves++,renderCart(){},document:{getElementById:()=>null},
    reportCommerce:e=>events.push(e),commerceItems:()=>[],salePrice:p=>p.price
  });
  add(439);add('439');add(439);
  assert.equal(cart[0].quantity,2);
  assert.equal(saves,2);assert.equal(events.length,2);assert.equal(notices.length,1);
});

test('real checkout summary blocks stale quantity and restores a valid total after minus',()=>{
  const cart=[{productId:439,quantity:3}],submit={},review={},cost={},delivery={value:'nova_poshta'};
  const form={querySelector:s=>s.includes('deliveryMethod')?delivery:submit};
  const plus={dataset:{checkoutPlus:'0'}},minus={dataset:{checkoutMinus:'0'}},notices=[];
  const root={removeAttribute(){},querySelectorAll:s=>s.includes('minus')?[minus]:s.includes('plus')?[plus]:[]};
  const ctx={cart,form,FREE_DELIVERY_THRESHOLD,changeQuantity,cartRowsForDisplay,
    document:{getElementById:id=>id==='checkoutReviewTotal'?review:root,querySelectorAll:()=>[cost]},
    get:()=>samsung,availability:productAvailability,imageUrl:()=>'',catalogCardEscape:x=>x,
    productMoney:(p,n=1)=>p.price*n,hasProductPrice:()=>true,salePrice:p=>p.price,money:String,
    renderCart:()=>form._renderSummary(),alert:x=>notices.push(x),save(){}};
  const start=app.indexOf("const root=document.getElementById('checkoutSummary');",app.indexOf('checkout = () =>'));
  runInNewContext(app.slice(start,app.indexOf('const trackCheckoutStart',start)),ctx);
  assert.equal(submit.disabled,true);
  assert.match(root.innerHTML,/Такої кількості/);
  assert.match(review.innerHTML,/Перевірте товари/);
  assert.doesNotMatch(review.innerHTML,/data-delivery-cost/);
  minus.onclick();assert.equal(cart[0].quantity,2);assert.equal(submit.disabled,false);
  assert.match(root.innerHTML,/119998/);
  assert.match(review.innerHTML,/Товари \(2\).*119998/);
  assert.match(cost.textContent,/Безкоштовна/);
  plus.onclick();assert.equal(cart[0].quantity,2);assert.equal(notices.length,1);
  ctx.salePrice=()=>25000;
  form._renderSummary();
  assert.match(review.innerHTML,/50000/);
  assert.match(cost.textContent,/Безкоштовна/);
  minus.onclick();
  assert.match(review.innerHTML,/Товари \(1\).*25000/);
  assert.match(cost.textContent,/тарифами/);
  delivery.value='pickup';
  runInNewContext('updateDeliveryCost()',ctx);
  assert.match(cost.textContent,/Самовивіз/);
  cart.length=0;form._renderSummary();
  assert.equal(review.hidden,true);assert.equal(review.innerHTML,'');
  assert.equal(submit.disabled,true);
});

test('submit guard stops invalid or missing items before a network request',async()=>{
  const start=app.lastIndexOf('  form.onsubmit = async (event) => {');
  for(const product of [undefined,samsung]){
    const form={},notices=[];
    const ctx={form,cart:[{productId:439,quantity:3}],cartRowsForDisplay,availability:productAvailability,
      get:()=>product,alert:x=>notices.push(x),fetch:()=>assert.fail('unexpected order')};
    runInNewContext(app.slice(start,app.indexOf('\n  };\n\n};',start)+5),ctx);
    await form.onsubmit({preventDefault(){}});
    assert.equal(notices.length,1);assert.equal(ctx.cart[0].quantity,3);
  }
});
