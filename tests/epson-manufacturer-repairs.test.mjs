import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEpsonRepairSource,prepareEpsonManufacturerRepair} from '../scripts/epson-manufacturer-repairs.mjs';
const product={id:1,sku:'B11TEST401',brand:'Epson',name:'Сканер DS-TEST',category:'office-scanners',description:'Старий опис',manual_overrides:{},specifications:{Тип:'Протяжний сканер; Формат: А4; Інтерфейс: USB',Інтерфейси:'USB','Роздільна здатність':'600 т/д','Дуплексний друк':'Є',Незалежне:'Залишити'}};
const source={url:'https://www.epson.ua/scanners/document/sheetfed/ds-test-b11test401',sku:product.sku,title:'DS-TEST',features:'',rows:[{label:'Тип сканера',value:'Sheetfed Scanner'},{label:'Формати паперу',value:'A4, A5, A6'},{label:'Оптична роздільна здатність АПД - Горизонтальна',value:'600'},{label:'Оптична роздільна здатність АПД - Вертикальна',value:'600'},{label:'Дуплексне сканування',value:'Yes'}]};
test('exact-SKU source requires agreement between URL, structured product and visible title',()=>{
  const html='<script type="application/ld+json">'+JSON.stringify({'@type':'Product',sku:product.sku,name:'DS-TEST'})+'</script><h1>DS-TEST</h1>'+Array.from({length:10},(_,i)=>'<dt>Label '+i+'</dt><dd>Value</dd>').join('');
  assert.equal(parseEpsonRepairSource(html,{url:source.url,sku:product.sku}).title,'DS-TEST');
  assert.throws(()=>parseEpsonRepairSource(html,{url:source.url+'A0',sku:product.sku}),/exact-SKU/);
  assert.throws(()=>parseEpsonRepairSource(html.replace('<h1>DS-TEST','<h1>DS-OTHER'),{url:source.url,sku:product.sku}),/model title/);
  assert.throws(()=>parseEpsonRepairSource(html.replace('"sku":"B11TEST401"','"sku":"OTHER"'),{url:source.url,sku:product.sku}),/SKU mismatch/);
  assert.throws(()=>parseEpsonRepairSource(html,{url:source.url.replace('www.epson.ua','untrusted.example'),sku:product.sku}),/exact-SKU/);
});
test('scanner repairs keep ADF context, remove printing duplex labels and retain unrelated siblings',()=>{
 const p=prepareEpsonManufacturerRepair(product,source);
 assert.equal(p.after.specifications['Роздільна здатність сканування, оптична'],'600 × 600 dpi');
 assert.equal(p.after.specifications['Двостороннє сканування'],'Так');
 assert(!Object.hasOwn(p.after.specifications,'Дуплексний друк'));assert(!Object.hasOwn(p.after.specifications,'Тип'));
 assert.equal(p.after.specifications.Незалежне,'Залишити');assert.equal(p.after.specifications.Інтерфейси,'USB');
 assert(!p.reviewed.keys.includes('Інтерфейси'));assert(p.reviewed.keys.includes('Тип'));
 assert(!p.after.manual_overrides.verified_specifications);assert(p.after.manual_overrides.reviewed_description);
});
test('flatbed and ADF optical resolutions remain separate and zero placeholders are not capacities',()=>{
 const p=prepareEpsonManufacturerRepair(product,{...source,rows:source.rows.filter(r=>r.label!=='Тип сканера').concat([{label:'Тип сканера',value:'Flatbed Scanner'},{label:'Оптична роздільна здатність 2 - (Горизонтальна)',value:'1200'},{label:'Оптична роздільна здатність 2 - (Вертикальна)',value:'1200'},{label:'Автоматична подача документів - Ємність',value:'0 Pages'}])});
 assert.equal(p.after.specifications['Роздільна здатність сканування (планшет), оптична'],'1200 × 1200 dpi');
 assert.equal(p.after.specifications['Роздільна здатність сканування (АПД), оптична'],'600 × 600 dpi');
 assert(!Object.hasOwn(p.after.specifications,'Автоподатчик'));
});
test('manual content is preserved or blocks repair and conflicting manufacturer rows fail closed',()=>{
 const p=prepareEpsonManufacturerRepair({...product,manual_overrides:{specifications:{Незалежне:true}}},source);
 assert.equal(p.after.manual_overrides.specifications.Незалежне,true);
 assert.throws(()=>prepareEpsonManufacturerRepair({...product,manual_overrides:{specifications:{Тип:true}}},source),/manually protected/);
 assert.throws(()=>prepareEpsonManufacturerRepair({...product,manual_overrides:{description:true}},source),/Description/);
 assert.throws(()=>prepareEpsonManufacturerRepair(product,{...source,rows:[...source.rows,{label:'Тип сканера',value:'Mobile Scanner'}]}),/Conflicting manufacturer/);
});
test('printer and scanner optical measurements cannot be substituted for each other',()=>{
 const p=prepareEpsonManufacturerRepair(product,{...source,url:source.url.replace('/scanners/','/printers/'),rows:[{label:'Метод друку',value:'Epson Micro Piezo™ print head'},{label:'Роздільна здатність друку - (горизонтальна) dpi',value:'4800'},{label:'Роздільна здатність друку - (вертикальна) dpi',value:'1200'}]});
 assert.equal(p.after.specifications['Роздільна здатність друку'],'4800 × 1200 dpi');
 assert(!Object.hasOwn(p.after.specifications,'Роздільна здатність сканування, оптична'));
});
test('a pages/second supplier rate is omitted rather than relabelled as an unsupported line rate',()=>{
 const input={...product,specifications:{'Швидкість друку':'6 стор/сек (30 симв/стр)','Матричний принтер (9 голок). Швидкість друку':'6 стор/сек; Буфер: н/д; Інтерфейс: RS-232'}};
 const p=prepareEpsonManufacturerRepair(input,{...source,title:'TM-U220A (057): Serial, PS, EDG',url:source.url.replace('/scanners/','/printers/')});
 assert(!Object.hasOwn(p.after.specifications,'Швидкість друку'));assert.equal(p.after.specifications.Інтерфейси,'Послідовний (Serial)');assert.equal(p.evidence.warnings.length,1);
});
