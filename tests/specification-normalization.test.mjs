import assert from 'node:assert/strict';
import {normalizeSpecificationEntries, normalizeSpecifications, cleanSpecificationValue} from '../public/specification-normalization.js';
const source = {'Вхід:':'HDMI x2','Вхід':'HDMI x2','Маса (кг):':'2.4','Маса (кг)':'2.4','Технологія:':'3LCD','Технологія':'3LCD','Технологія проекції':'3LCD','Роздільна здатність:':'1024 x 768','Роздільна здатність':'1024 × 768','Світловий потік (лм):':'3600','Яскравість':'3600 лм','Джерело світла (тип, термін роботи):':'UHP 210W, 6000/12000','Джерело світла':'UHP 210W, 6000/12000'};
const before = JSON.stringify(source);
assert.deepEqual(normalizeSpecificationEntries({
  'Brightness':'3550 lm', 'Вага':'3 кг', 'Технологія':'DLP',
  'ЯСКРАВІСТЬ:':'3500 лм','Технологія проекції':'3LCD','Яскравість, лм':'3500'
},{projector:true}),[
  ['Яскравість','3500 лм'],['Технологія проекції','3LCD'],
  ['Яскравість','3550 lm'],['Вага','3 кг'],['Технологія проекції','DLP']
]);
const result = normalizeSpecifications(source, {projector:true});
assert.equal(Object.keys(result).length,6);
assert.equal(result['Технологія проекції'],'3LCD');
assert.equal(JSON.stringify(source),before);
assert.equal(normalizeSpecificationEntries({'Технологія':'Laser','Технологія проекції':'DLP'}).length,2);
const conflict = normalizeSpecifications({'Контраст':'15000:1','Контраст:':'20000:1'});
assert.equal(Object.keys(conflict).length,2);
assert.deepEqual(Object.values(conflict),['15000:1','20000:1']);
assert.deepEqual(normalizeSpecifications(conflict),conflict);
assert.equal(normalizeSpecificationEntries({'Яскравість':'3600','Яскравість ANSI':'3000'}, {projector:true}).length,2);
assert.equal(normalizeSpecificationEntries({'Габарити (мм)':'302 x 249 x 92','Габарити (мм):':'302 × 249 × 92'}).length,1);
assert.equal(normalizeSpecificationEntries({'Динамік (Вт):':2,'Динамік (Вт)':'2'}).length,1);
assert.equal(normalizeSpecificationEntries({'':'none','Вхід:':''}).length,0);
console.log('Specification deduplication: checks passed');
assert.equal(normalizeSpecifications({'Технологія':'3LCD','Технологія проекції':'DLP'},{projector:true})['Технологія проекції'],'DLP');
const separators = {'Маса (кг)':':2.4','Контраст':' : 350:1','Вхід':': HDMI, USB Type A (5V 2A)','Шум (дБ)':'： 38/29','Ресурс':': : 6000/12000','Інтерфейси':[': HDMI','： USB'], 'Кількість':2};
const separatorsBefore = JSON.stringify(separators);
const cleaned = normalizeSpecifications(separators);
assert.equal(cleaned['Маса (кг)'],'2.4');
assert.equal(cleaned['Контраст'],'350:1');
assert.equal(cleaned['Вхід'],'HDMI, USB Type A (5V 2A)');
assert.equal(cleaned['Шум (дБ)'],'38/29');
assert.equal(cleaned['Ресурс'],'6000/12000');
assert.deepEqual(cleaned['Інтерфейси'],['HDMI','USB']);
assert.equal(cleaned['Кількість'],2);
assert.equal(JSON.stringify(separators),separatorsBefore);
assert.deepEqual(normalizeSpecifications(cleaned),cleaned);
assert.equal(cleanSpecificationValue('https://example.com/a:b'),'https://example.com/a:b');
assert.equal(cleanSpecificationValue('12:30'),'12:30');
assert.equal(normalizeSpecificationEntries({'Контраст':': 350:1','Контраст:':'350:1'}).length,1);
