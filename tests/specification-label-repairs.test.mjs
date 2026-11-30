import test from 'node:test';
import assert from 'node:assert/strict';
import {planSpecificationLabelRepairs as plan} from '../public/specification-label-repairs.js';
import {normalizeImportedProductSpecifications} from '../public/import-specification-rules.js';
import {supplierProductContent} from '../public/supplier-product-content.js';
import {buildImportChangePlan} from '../public/import-change-plan.js';
const product=specifications=>({category:'office-mfp-mono',specifications});
test('repairs explicit labels without changing values, modes, types or units',()=>{
  const source=product({'Принтер (швидкість друку':'колір: 33 стор/хв, ч/б: 33 стор/хв','Сканер (дозвіл':'600х600 т/д','max у копій':99,'Маса, кг)':'2.95','Маса, кг):':'2.95'});
  const snapshot=structuredClone(source),result=plan(source);
  assert.deepEqual(result.after,{'Швидкість друку':'колір: 33 стор/хв, ч/б: 33 стор/хв','Роздільна здатність сканування':'600х600 т/д','Максимальна кількість копій':99,'Маса (кг)':'2.95'});
  assert.deepEqual(source,snapshot);assert.equal(result.changes.length,5);
  assert.deepEqual(plan({...source,specifications:result.after}).changes,[]);
});
test('preserves ambiguous fragments, flattened paragraphs and conflicting destination labels',()=>{
  const source=product({'кол.':'46 стор/хв','ч/б':'25 стор/хв','Сканер (швидкість':'див інфо за посиланням, дозвіл: 600 dpi','Копір (швидкість':'9 зобр/хв, max копій: 99','max у копій':'999 Процесор: ARM','Маса, кг)':'2.95','Маса (кг)':'3.1'});
  assert.deepEqual(plan(source).changes,[]);
});
test('removes only a complete exact split-label duplicate; retains ratios and optional equipment',()=>{
  const source={category:'projectors',specifications:{'Чіп DLP | Розмір панелі':'16.5 мм (0.65 in) diagonal (16:9 aspect ratio)','Чіп DLP | Розмір панелі 16.5 мм (0.65 in) diagonal (16':'9 aspect ratio)','Об’єктив':'1,2-кратне збільшення (коефіцієнт фокусування: 1,47–1,77:1), F 1,61','Об’єктив 1,2-кратне збільшення (коефіцієнт фокусування':'1,47–1,77:1), F 1,61'}};
  const result=plan(source);assert.equal(result.changes.length,2);assert.equal(Object.keys(result.after).length,2);
  for(const key of Object.keys(result.after))assert.equal(result.after[key],source.specifications[key]);
  for(const value of ['9 aspect ratio) extra','9 ASPECT ratio)'])assert.equal(plan({...source,specifications:{'Чіп DLP | Розмір панелі':source.specifications['Чіп DLP | Розмір панелі'],'Чіп DLP | Розмір панелі 16.5 мм (0.65 in) diagonal (16':value}}).changes.length,0);
  assert.equal(plan({category:'projectors',specifications:{Потужність:'4 mW','Потужність 4 MW (режим':'eco)'}}).changes.length,0);
});
test('respects manual and reviewed source and destination keys, verified tables and category scope',()=>{
  const source=product({'Сканер (дозвіл':'1200 т/д'});
  for(const manual_overrides of [{specifications:{'Сканер (дозвіл':true}},{reviewed_specifications:['Роздільна здатність сканування']},{verified_specifications:true}])assert.deepEqual(plan({...source,manual_overrides}).changes,[]);
  assert.deepEqual(plan({...source,category:'cat-power'}).changes,[]);
  assert.doesNotThrow(()=>plan({...source,manual_overrides:{reviewed_specifications:true}}));
});
test('future imports use the same safe label repair',()=>{
  const specs=normalizeImportedProductSpecifications(product({'Принтер (швидкість друку':'34 стор/хв','max у копій':'99'}));
  assert.equal(specs['Швидкість друку'],'34 стор/хв');assert.equal(specs['Максимальна кількість копій'],'99');assert.equal(specs['max у копій'],undefined);
  for(const supplier of ['ERC','MTI','ASBIS']){
    const row={supplier,sku:'MODEL',vendor:'Brother',name:'БФП',price:1234,stock:2,specifications:{'Принтер (швидкість друку':'34 стор/хв'}};
    const content=supplierProductContent(row,'office-mfp-mono');
    const preview=buildImportChangePlan(row,null,{},'office-mfp-mono');
    assert.equal(content.specifications['Швидкість друку'],'34 стор/хв');
    assert.deepEqual(preview.changes.find(c=>c.key==='specifications').after,content.specifications);
    assert.equal(row.price,1234);assert.equal(row.stock,2);
  }
});
