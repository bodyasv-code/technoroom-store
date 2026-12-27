import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogSeoDetails,catalogPaginationMarkup} from '../public/catalog-seo.js';

const load=file=>readFile(new URL('../public/'+file,import.meta.url),'utf8');
const category={slug:'projectors',name:'Проєктори'};
const seo=query=>catalogSeoDetails({category,params:new URLSearchParams(query)});

test('category navigation links survive rendering and contain only canonical state',()=>{
  const middle=catalogPaginationMarkup(seo('page=2&size=20&utm_source=external&private=x'),2,4);
  assert.match(middle,/href="\/catalog\?category=projectors&amp;size=20" data-catalog-page="prev"/);
  assert.match(middle,/href="\/catalog\?category=projectors&amp;page=3&amp;size=20" data-catalog-page="next"/);
  assert.doesNotMatch(middle,/private|external/);
  assert.doesNotMatch(catalogPaginationMarkup(seo(''),1,3),/data-catalog-page="prev"/);
  assert.doesNotMatch(catalogPaginationMarkup(seo('page=3'),3,3),/data-catalog-page="next"/);
  assert.equal(catalogPaginationMarkup(seo(''),1,1),'');
});
test('filters stay local and do not expose customer searches as links',()=>{
  for(const q of ['stock=1','search=secret','min=50000','brand=Epson']){
    const markup=catalogPaginationMarkup(seo(q),1,3);
    assert.match(markup,/button type="button" data-catalog-page="next"/);
    assert.doesNotMatch(markup,/href=|secret/);
  }
});
test('home and article listing declare one canonical and the homepage has permanent navigation',async()=>{
  for(const [file,path] of [['index.html','/'],['articles.html','/articles']]){
    const html=await load(file);
    assert.equal(html.match(/rel="canonical"/g)?.length,1);
    assert.ok(html.includes('rel="canonical" href="https://www.technoroom.com.ua'+path+'"'));
    if(path==='/'){
      assert.equal(html.match(/<h1\b/g)?.length,1);
      assert.ok(html.includes('href="/catalog?category=projectors"'));
      for(const id of [36,439,167,169])assert.ok(html.includes('href="/product?id='+id+'"'));
    }
  }
});
