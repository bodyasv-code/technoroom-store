import {formatProductPrice} from './store-pricing.js?v=20261127-price-request';
import {previewAttributes} from './storefront-images.js?v=20261230-mfp';
import {rememberSearch,selectedSuggestion} from './search-statistics.js';

export const normalizeSearch = (value = '') => String(value ?? '').normalize('NFKC')
  .toLocaleLowerCase('uk-UA').replace(/є/g, 'е')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');

// Product pages and scoped catalogues only have a subset of the inventory.
// Keep the database prefilter permissive enough for the same compact model
// and SKU matches that searchScore accepts locally.
export function storeSearchFilter(query) {
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  if (!words.length) return '';
  const loose = word => {
    // Only normalized letters and numbers enter the regex. Bound its size.
    if (word.length < 2 || word.length > 64) return null;
    return Array.from(word, ch => ch === 'е' ? '[еє]' : ch).join('[^[:alnum:]]*');
  };
  const alternatives = word => {
    const list = ['name','sku','brand','description'].map(field => field + '.ilike.%' + word + '%');
    const pattern = loose(word);
    if (pattern) {
      for (const field of ['sku','name']) list.push(field + '.imatch."' + pattern + '"');
    }
    return list.join(',');
  };
  if (words.length === 1) return alternatives(words[0]);
  const clauses = words.map(word => 'or(' + alternatives(word) + ')');
  return 'and(' + clauses.join(',') + ')';
}

// Compare only complete words for typos. Never change a digit, even in a
// mixed letter/number model, and do not guess very short abbreviations.
function oneLetterOff(a,b) {
  if (Math.min(a.length,b.length)<4 || Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length) {
    const [longer,shorter]=a.length>b.length?[a,b]:[b,a];
    return !/\d/.test(longer[i]) && longer.slice(i+1)===shorter.slice(i);
  }
  if (i===a.length || /\d/.test(a[i]+b[i])) return false;
  return a.slice(i+1)===b.slice(i+1)
    || (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}

const latinKeys='qwertyuiopasdfghjklzxcvbnm', ukrainianKeys='йцукенгшщзфівапролдячсмить';
const lookalikes={а:'a',в:'b',е:'e',і:'i',к:'k',м:'m',н:'h',о:'o',р:'p',с:'c',т:'t',у:'y',х:'x'};
function spellings(word) {
  const variants=new Set([word]);
  if (/[a-z0-9]/.test(word)) {
    variants.add(word.replace(/[авеікмнорстух]/g,c=>lookalikes[c]));
  }
  if (word.length>=3 && /^[а-яії0-9]+$/.test(word)) {
    variants.add(word.replace(/[а-яіїы]/g,c=>latinKeys[ukrainianKeys.indexOf(c==='ы'?'і':c)]||c));
  }
  if (/^[a-z]{4,}$/.test(word)) variants.add(word.replace(/[a-z]/g,c=>ukrainianKeys[latinKeys.indexOf(c)]));
  return [...variants];
}

const canGuess = word => word.length>=4 && word.length<=32 && /\p{L}/u.test(word);
function alternativesFor(term) {
  const words=term.split(' ');
  if (!term || term.length>64 || words.length>6) return [];
  const parts=words.map(spellings);
  return parts.some(([word,...others])=>others.length || canGuess(word)) ? parts : [];
}

// Fetch candidates only on a miss. The local check below is authoritative.
// User input is normalized to letters and numbers before building a pattern.
export function similarSearchFilter(query) {
  const parts=alternativesFor(normalizeSearch(query));
  if (!parts.length) return '';
  const clauses=parts.map(([word,...variants])=>{
    const pieces=[word,...variants];
    if (canGuess(word)) {
      const digits=word.match(/\d+/g)?.sort((a,b)=>b.length-a.length)[0];
      if (digits?.length>=2) pieces.push(digits);
      else if (word.length<=10) {
        for(let i=0;i<word.length;i++){
          pieces.push(word.slice(0,i)+'.{0,2}'+word.slice(i+1));
          if (i+1<word.length) pieces.push(word.slice(0,i)+word[i+1]+word[i]+word.slice(i+2));
        }
      } else pieces.push(word.slice(0,4),word.slice(-4));
    }
    const pattern='('+pieces.join('|').replaceAll('е','[еє]')+')';
    const fields=/\d/.test(word)?['name','sku']:['name','brand','sku'];
    return 'or('+fields.map(f=>f+'.imatch."'+pattern+'"').join(',')+')';
  });
  const filter='and('+clauses.join(',')+')';
  return encodeURIComponent(filter).length<=7000 ? filter : '';
}

function identity(product) {
  const name=normalizeSearch(product.name), sku=normalizeSearch(product.sku), brand=normalizeSearch(product.brand);
  return {name,sku,brand,model:name.replaceAll(' ',''),code:sku.replaceAll(' ',''),compactBrand:brand.replaceAll(' ','')};
}
const contains=(info,word)=>info.model.includes(word)||info.code.includes(word)||info.compactBrand.includes(word);
const accessory=/^(?:картридж|тонер|лампа|чохол|кріплення|фільтр|акумулятор|кабель|барабан|фотобарабан|чорнило|чорнила)(?: |$)/u;
function identityScore(info,term,words) {
  const {name,sku,brand,model,code,compactBrand}=info;
  const wanted=words.join('');
  const unbranded=compactBrand && wanted.startsWith(compactBrand)?wanted.slice(compactBrand.length):wanted;
  if (code && (code===wanted || code===unbranded)) return 2000;
  if (name===term) return 1500;
  const modelWord=words.find(word=>word.length>=4 && /\d/.test(word));
  const reference=modelWord && (accessory.test(name)||name.split(' для ')[1]?.includes(modelWord));
  // A word mentioned only in a compatibility suffix is a weak hit, like a
  // description. It should not prevent finding a misspelled device name.
  const primary=name.split(/ (?:для|до) /u,1)[0];
  if(primary!==name && words.some(word=>word.length>=4 && !/\d/.test(word)
    && !primary.includes(word) && !code.includes(word) && !compactBrand.includes(word))) return 0;
  return 1 + (code && code.startsWith(wanted) ? 200 : 0)
    + (name.startsWith(term) ? 100 : 0)
    + (unbranded.length>=4 && /\d/.test(unbranded) && model.includes(unbranded) && !reference ? 400 : 0)
    + (modelWord && name.split(' ').includes(modelWord) && !reference ? 200 : 0)
    + words.reduce((score,word)=>score+(name.includes(word)?30:0)+(brand===word?20:0)+(sku.includes(word)?40:0),0);
}

function directScore(product,info,term,words) {
  if (!term) return 0;
  const missing=words.filter(word=>!contains(info,word));
  if (!missing.length) return identityScore(info,term,words);
  const description=normalizeSearch(product.description);
  return missing.every(word=>description.includes(word)) ? 0 : -1;
}

export function searchScore(product,query) {
  const term=normalizeSearch(query);
  return directScore(product,identity(product),term,term.split(' '));
}

function correctedScore(info,parts) {
  let edits=0;
  const corrected=[];
  const tokens=info.name.split(' ');
  const candidates=[...tokens,info.code,info.compactBrand];
  for(let i=1;i<tokens.length;i++) {
    const joined=tokens[i-1]+tokens[i];
    if (/\d/.test(joined)) candidates.push(joined);
  }
  for(const variants of parts) {
    const word=variants[0];
    let match=variants.find(v=>contains(info,v));
    if(!match && canGuess(word) && !edits) {
      match=candidates.find(v=>oneLetterOff(word,v));
      edits++;
    }
    if(!match)return -1;
    corrected.push(match);
  }
  const score=identityScore(info,corrected.join(' '),corrected);
  return score>0 && !edits?score+100:score;
}

// Return ranks once per draw, shared by the header and the filtered catalog.
export function rankStoreProducts(products,query,{allowSimilar=true}={}) {
  const term=normalizeSearch(query), words=term.split(' '), scores=new Map();
  const parts=allowSimilar?alternativesFor(term):[];
  const candidates=[];
  let direct=false;
  for(const product of products) {
    if(product.parentProductId)continue;
    const info=identity(product);
    const score=directScore(product,info,term,words);
    if(score>=0)scores.set(product,score);
    if(score>0)direct=true;
    if(!direct && parts.length)candidates.push([product,info]);
  }
  if(!direct && parts.length) {
    const similar=new Map();
    for(const [product,info] of candidates) {
      const score=correctedScore(info,parts);
      if(score>0)similar.set(product,score);
    }
    if(similar.size)return {scores:similar,approximate:true};
  }
  return {scores,approximate:false};
}
function ordered(scores) {
  return [...scores.keys()].sort((left,right)=>scores.get(right)-scores.get(left));
}
export function findSearchProducts(products,query) {
  return ordered(rankStoreProducts(products,query).scores);
}

const instances = new WeakMap();
export function attachStoreSearch(input, button, options) {
  if (!input) return;
  if (instances.has(input)) {
    const existing = instances.get(input); existing.options = options;
    if (document.activeElement === input) existing.refresh();
    return;
  }
  const state = {options, active:-1, sequence:0};
  instances.set(input, state);
  const wrapper = input.parentElement;
  wrapper.classList.add('store-search-wrap');
  const panel = document.createElement('div');
  panel.className = 'store-search-panel'; panel.hidden = true;
  panel.id = input.id + '-suggestions';
  const status = document.createElement('span');
  status.className = 'store-search-status'; status.setAttribute('role', 'status');
  wrapper.append(panel, status);
  input.setAttribute('aria-label', 'Пошук товарів за назвою, моделлю або артикулом');
  input.setAttribute('aria-controls', panel.id);
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('autocomplete', 'off');
  const initialQuery = new URLSearchParams(location.search).get('search');
  if (initialQuery && !input.value) input.value = initialQuery;
  if (button) button.setAttribute('aria-label', 'Знайти товари');
  const close = () => {state.sequence += 1; panel.hidden = true; input.setAttribute('aria-expanded', 'false'); state.active = -1;};
  const run = () => {
    const url = new URL('/catalog', location.href);
    const query = input.value.trim(); if (query) url.searchParams.set('search', query);
    rememberSearch(query);
    location.href = url.href;
  };
  const render = async () => {
    const sequence = ++state.sequence;
    const query = input.value.trim();
    if (normalizeSearch(query).length < 2) {close(); status.textContent = ''; return;}
    const {products, escape, image, price, availability, text, categories, lookup} = state.options;
    let sourceProducts = products(), remote = false;
    if (lookup) {
      try {
        const request = lookup(query);
        panel.innerHTML = '<div class="store-search-empty">Шукаємо товари…</div>';
        panel.hidden = false; input.setAttribute('aria-expanded', 'true'); state.active = -1;
        const rows = await request;
        if (sequence !== state.sequence) return;
        if (rows) {
          sourceProducts = rows; remote = true;
          if (!rows.some(product=>searchScore(product,query)>0)) {
            const filter=similarSearchFilter(query);
            if(filter){
              const more=await lookup(query,filter).catch(error=>{
                if(!rows.length)throw error;
                return [];
              });
              if(sequence!==state.sequence)return;
              sourceProducts=[...new Map([...rows,...(more||[])].map(p=>[p.id,p])).values()];
            }
          }
        }
      } catch {
        if (sequence !== state.sequence) return;
        panel.innerHTML = '<div class="store-search-empty">Не вдалося завантажити підказки. Натисніть Enter, щоб відкрити пошук у каталозі.</div>';
        return;
      }
    }
    const {scores,approximate}=rankStoreProducts(sourceProducts,query);
    const all=ordered(scores);
    const matches = all.slice(0, 6);
    const categoryMatches = (categories?.() || []).filter(category => normalizeSearch(query).split(' ')
      .every(word => normalizeSearch(text(category.name) + ' ' + category.slug).includes(word))).slice(0, 4);
    panel.innerHTML = '<div class="store-search-heading"><b>' + (approximate ? 'Можливі збіги · перевірте модель' : all.length ? (remote ? 'Підказки пошуку' : 'Знайдено товарів: ' + all.length) : 'Товарів не знайдено')
      + '</b><small>Назва · модель · артикул</small></div>'
      + (categoryMatches.length ? '<div class="store-search-categories">' + categoryMatches.map(category =>
        '<a href="/catalog?category=' + encodeURIComponent(category.slug) + '">' + escape(text(category.name)) + '</a>').join('') + '</div>' : '')
      + (matches.length ? matches.map(product => {
        const source = image(product), stock = availability(product);
        return '<a class="store-search-item" href="/product?id=' + encodeURIComponent(product.id) + '">'
          + '<span class="store-search-image">' + (source ? '<img ' + previewAttributes(source,'card',escape,product.image) + ' alt="" loading="lazy" decoding="async">' : 'TR') + '</span>'
          + '<span class="store-search-copy"><b>' + escape(product.name) + '</b><small>'
          + escape(text(product.brand) || 'TECHNOROOM') + (product.sku ? ' · Арт. ' + escape(product.sku) : '')
          + '</small><span class="store-search-stock' + (!stock.orderable ? ' is-unavailable' : '') + '">' + escape(stock.label) + '</span></span>'
          + '<strong class="store-search-price">' + escape(formatProductPrice(product.price,price)) + '</strong></a>';
      }).join('') : '<div class="store-search-empty"><b>Не знайшли «' + escape(query) + '»</b><p>Спробуйте коротшу назву, модель або артикул з упаковки. Наприклад: Epson, MF664Cdw чи 6928C008.</p></div>')
      + '<button class="store-search-all" type="button">' + (all.length ? 'Усі результати пошуку →' : 'Відкрити пошук у каталозі →') + '</button>';
    panel.querySelector('button').addEventListener('click', run);
    for(const link of panel.querySelectorAll('.store-search-item')){
      link.addEventListener('click',()=>selectedSuggestion(query,approximate));
    }
    panel.hidden = false; input.setAttribute('aria-expanded', 'true'); state.active = -1;
    status.textContent = all.length ? (approximate?'Можливі збіги, перевірте модель. ':'Знайдено товарів: ') + all.length + '. Стрілка вниз — вибрати підказку.' : 'Товарів не знайдено. Спробуйте модель або артикул.';
  };
  state.refresh = render;
  document.addEventListener('technoroom:catalog-ready', () => {if (document.activeElement === input) render();});
  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    close();
    debounce = setTimeout(render, 160);
  });
  input.addEventListener('focus', render);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {clearTimeout(debounce); close(); return;}
    if (event.key === 'ArrowDown' && panel.hidden) render();
    const links = [...panel.querySelectorAll('.store-search-item')];
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !panel.hidden && links.length) {
      event.preventDefault();
      state.active = event.key === 'ArrowDown' ? (state.active + 1) % links.length : (state.active <= 0 ? links.length - 1 : state.active - 1);
      links.forEach((link, index) => link.classList.toggle('is-active', index === state.active));
      links[state.active].scrollIntoView({block:'nearest'});
      status.textContent = links[state.active].textContent;
    }
    if (event.key === 'Enter') {
      clearTimeout(debounce);
      event.preventDefault();
      if (!panel.hidden && state.active >= 0 && links[state.active]) links[state.active].click();
      else run();
    }
  });
  wrapper.addEventListener('focusout', event => {if (!wrapper.contains(event.relatedTarget)) {clearTimeout(debounce); close();}});
  document.addEventListener('pointerdown', event => {if (!wrapper.contains(event.target)) {clearTimeout(debounce); close();}});
  if (button) button.onclick = run;
}
