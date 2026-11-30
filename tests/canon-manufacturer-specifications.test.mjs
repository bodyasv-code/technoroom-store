import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCanonManufacturerSpecifications as parse,curateCanonManufacturerContent as curate} from '../scripts/canon-manufacturer-specifications.mjs';
const options={model:'G2410',url:'https://www.canon.ua/printers/pixma-g2410/specifications/'};
const data=[['Технологія друку','Два картриджі FINE; Принтер із багаторазовими чорнильницями'],['Формати паперу','A4, A5'],['Роздільна здатність друку','До 4800 x 1200 точок на дюйм'],['Швидкість монохромного друку','Прибл. 8,8 зобр/хв'],['Швидкість кольорового друку','Прибл. 5,0 дюйма/хв'],['Тип сканера','Планшетний CIS'],['Роздільна здатність сканера (оптична)','600 x 1200 точок/дюйм'],['Кілька копій','20 копій (макс.)'],['Стандартний інтерфейс','Hi-Speed USB'],['Стандартні чорнильниці','GI-490 &lt;PGBK&gt;'],['Двосторонній друк','A4, Letter — звичайний папір'],['Масштаб копіювання','Підгонка до сторінки']];
const html='<title>Технічні характеристики Canon PIXMA G2410</title><h3>Характеристики</h3>'+data.map(([key,value])=>'<li class="product-specification-detail__list-line canon-mb-xxs"><div class="product-specification-detail__list-key\n canon-paragraph--big">'+key+'</div><div class="product-specification-detail__value-wrapper"><div class="product-specification-detail__list-value\n canon-paragraph--big">'+value+'<sup><a>17</a></sup></div></div></li>').join('');
const source=parse(html,options);
test('reads only explicit manufacturer rows and keeps optical/print contexts and escaped consumable identifiers',()=>{
  assert.equal(source.rows.length,data.length);assert.equal(source.rows[0].section,'Характеристики');
  assert.equal(source.rows.find(r=>r.label==='Роздільна здатність друку').value,'До 4800 x 1200 точок на дюйм');
  assert.equal(source.rows.find(r=>r.label==='Стандартні чорнильниці').value,'GI-490 <PGBK>');
  const result=curate(source);
  assert.equal(result.specifications['Роздільна здатність друку'],'До 4800 × 1200 dpi');
  assert.equal(result.specifications['Роздільна здатність сканування, оптична'],'600 × 1200 dpi');
  assert.equal(result.specifications['Максимальна кількість копій'],'20');assert(result.words<=200);
});
test('rejects another model, prefix lookalikes, missing tables and non-manufacturer URLs',()=>{
  assert.throws(()=>parse(html,{...options,model:'G3410'}),/mismatch/);
  assert.throws(()=>parse(html.replaceAll('G2410','G24100'),options),/mismatch/);
  assert.throws(()=>parse('<title>Canon G2410</title>',options),/table missing/);
  assert.throws(()=>parse(html,{...options,url:'https://www.canon.ua.attacker.example/printers/pixma-g2410/specifications/'}),/source/);
  assert.throws(()=>curate({...source,model:'LBP6030'}),/family/);
});
test('does not turn translated inches/minute into images/minute without exact-model corroboration',()=>{
  const result=curate(source);assert.equal(result.specifications['Швидкість кольорового друку'],undefined);assert(result.warnings.some(w=>w.reason==='Unconfirmed rate unit'));
  const english={model:'G2410',rows:[{label:'Colour Print Speed',value:'Approx. 5.0 ipm'}]};
  assert.equal(curate(source,{english}).specifications['Швидкість кольорового друку'],'Приблизно 5,0 зобр./хв');
  assert.throws(()=>curate(source,{english:{...english,model:'G2416'}}),/model mismatch/);
  assert.equal(curate(source,{english:{...english,rows:[{label:'Colour Print Speed',value:'Approx. 8.0 ipm'}]}}).specifications['Швидкість кольорового друку'],undefined);
});
test('does not infer automatic duplex from paper sizes or USB support from unrelated power prose',()=>{
  const result=curate(source);assert.equal(result.specifications['Двосторонній друк'],'Режим уточнюється');assert.equal(result.specifications['Папір для двостороннього друку'],'A4, Letter — звичайний папір');
  const missing=curate({...source,rows:source.rows.filter(r=>r.label!=='Стандартний інтерфейс').concat({label:'Споживання електроенергії',value:'USB connection: 1 W'})});
  assert.equal(missing.specifications['Інтерфейси'],undefined);assert(!missing.description.includes('USB'));assert(missing.warnings.some(w=>w.label==='Інтерфейси'));
});
test('retains GM4040 optional colour configuration instead of advertising colour as standard',()=>{
  const result=curate({...source,model:'GM4040',rows:source.rows.concat({label:'Додаткові чорнильні картриджі XL',value:'CL-441; CL-441XL'})},{english:{model:'GM4040',rows:[{label:'Colour Print Speed',value:'5.0 ipm'}]}});
  assert.equal(result.specifications['Тип друку'],'Монохромний');assert.match(result.specifications['Швидкість кольорового друку'],/додатковим/);assert.match(result.description,/додатковим/);
});
test('combines explicit wired and wireless rows instead of losing separately listed Wi-Fi',()=>{
  const result=curate({...source,rows:source.rows.concat({label:'Безпроводова локальна мережа',value:'Wi-Fi: IEEE802.11 b/g/n'},{label:'Дротова локальна мережа',value:'Ethernet: 10/100 Мбіт/с'})});
  assert.equal(result.specifications['Інтерфейси'],'USB, Ethernet, Wi-Fi');assert.match(result.description,/USB, Ethernet, Wi-Fi/);
  const split=curate({...source,rows:source.rows.concat({label:'Функції',value:'Підключення через Wi-Fi, друк, сканування, копіювання'},{label:'Безпроводова локальна мережа',value:'IEEE802.1 b/g/n; WPA2-PSK; 2,4 ГГц'})});
  assert.equal(split.specifications['Інтерфейси'],'USB, Wi-Fi');
});
test('rejects an ambiguous copy range instead of using its first number as the maximum',()=>{
  assert.throws(()=>curate({...source,rows:source.rows.map(r=>r.label==='Кілька копій'?{...r,value:'від 1 до 99 копій'}:r)}),/Invalid copy count/);
});
