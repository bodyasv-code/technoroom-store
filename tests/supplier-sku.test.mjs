import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeImportSku, ercProductImages} from '../public/supplier-sku.js';
import {auditSku, createImportAudit} from '../public/import-audit.js';
import {supplierImportBlock} from '../public/product-suppliers.js';
import {buildImportChangePlan} from '../public/import-change-plan.js';
import {writeImportProduct} from '../public/import-history.js';

const sku = 'G&G-283X/CRG-737';
const row = {sku, name:'Картридж G&G', vendor:'G&G', supplier:'ERC'};
const legacy = {id:5526, sku:'G&AMP;G-283X/CRG-737', brand:'G&G'};
const image = 'https://service-fw.erc.ua/i/goods/G%26G-283X%5ECRG-737.jpg';

test('ERC XML, workbook and catalogue resolve to the same part, preserving model distinctions', () => {
  for (const part of [sku,legacy.sku,' *g&amp;amp;g-283x/crg-737* ','G&amp;G-283X/CRG-737']) {
    assert.equal(normalizeImportSku(part), sku);
    assert.equal(auditSku(part), sku);
  }
  assert.equal(auditSku('NULL'), '');
  assert.equal(normalizeImportSku('X&AMP;Y-A/B'), 'X&AMP;Y-A/B');
  assert.notEqual(normalizeImportSku('G&G-283X^CRG-737'), sku);
  assert.notEqual(normalizeImportSku(sku + 'N'), sku);
});

test('audit finds the original ID and supplier write keeps its exact expected SKU', async () => {
  const result = createImportAudit([row],[legacy])(row,{mapped:true,category:'office-consumables-cartridges'});
  assert.equal(result.current, legacy);
  assert.equal(result.blocked, false);
  const db = {rpc: (name, params) => params};
  const args = await writeImportProduct(db,1,result.current,{price:100},{supplier:'ERC'});
  assert.equal(args.p_id,5526);
  assert.equal(args.p_expected.sku, legacy.sku);
  assert.deepEqual(args.p_patch,{price:100});
});

test('duplicates and exclusions block mixed escaped and literal codes', () => {
  for (const [rows,products,reason] of [
    [[row,{...row,sku:legacy.sku}],[], 'source-duplicate'],
    [[row],[legacy,{id:2,sku}], 'catalog-duplicate']
  ]) {
    const result = createImportAudit(rows,products)(row,{mapped:true});
    assert.ok(result.blocked && result.issues.some(issue=>issue.code===reason));
  }
  const registry = {ready:true,exclusions:[{sku:legacy.sku,is_active:true}]};
  assert.ok(supplierImportBlock(registry,row));
  assert.equal(supplierImportBlock(registry,{...row,sku:sku+'N'}),'');
});

test('ERC uses the workbook filename convention only in G&G photo URLs', () => {
  const xlsx = 'https://www.erc.ua/i/goods/G%26amp%3bG-283X%5eCRG-737.jpg';
  for (const source of ['xml','xlsx','api']) {
    assert.deepEqual(ercProductImages(legacy.sku,[],source),[image]);
    assert.deepEqual(ercProductImages(sku,[xlsx,image],source),[image]);
    assert.deepEqual(ercProductImages(sku,[xlsx.replace('283X','283A')],source),[image]);
  }
  assert.deepEqual(ercProductImages('G&G-106R02782',[],'xml'),['https://service-fw.erc.ua/i/goods/G%26G-106R02782.jpg']);
  const custom = 'https://www.erc.ua/gallery/front.jpg?v=1';
  assert.deepEqual(ercProductImages(sku,[custom],'xlsx'),[custom]);
  assert.deepEqual(ercProductImages('A/B',[custom],'xlsx'),[custom]);
  assert.deepEqual(ercProductImages('A/B',[],'api'),[]);
  assert.deepEqual(ercProductImages('A/B',[custom],'xml'),[custom,'https://www.erc.ua/i/goods/A%2FB.jpg']);
});

test('only fill empty galleries when photo import is enabled', () => {
  const plan = (fields,images) => buildImportChangePlan({...row, images:[image]}, {...legacy,...fields}, {images}).images;
  assert.equal(plan({},true),'add');
  assert.equal(plan({},false),'preserve');
  assert.equal(plan({image_path:'old.jpg'},true),'preserve');
  assert.equal(plan({image_paths:['old.jpg']},true),'preserve');
});
