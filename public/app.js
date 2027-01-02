import {previewAttributes} from './storefront-images.js?v=20261230-mfp';
import {loadCheckoutCart,loadStorefrontSelection} from './storefront-selection.js?v=20261231-cart';
import {catalogSeoDetails,updateCatalogSeo,catalogPaginationMarkup} from './catalog-seo.js?v=20261227-navigation';
import {catalogCategoryScope,canonicalCategorySlug} from './catalog-category-scope.js?v=20261124-categories';
import {readableText,compactProductName,productAvailability,selectProductForPage,productSeoDetails,updateProductSeo,productBreadcrumbMarkup} from './product-seo.js?v=20261127-price-request';
import {availableStockQuantity} from './supplier-availability.js?v=20261110';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import {reportCommerce,commerceItems,ANALYTICS_READY} from './store-commerce-events.js?v=20261021-commerce';
import {reportLead,normalizeLead} from './store-lead-events.js?v=20261127-leads';
import {renderArticleContent,articleHasContent} from './article-format.js?v=20261011-article-links';
import {icecatImageCredit} from './icecat-image-credit.js?v=20261027-images-footer';
import {screenFacetDefinitions,printerKindValues} from './catalog-refinements.js?v=20261023-facets';
import {catalogPriceBounds,catalogPriceRangeMax,readCatalogFilterState,catalogFilterUrl,safeCatalogReturnUrl} from './catalog-filter-state.js?v=20261017-customer-content';
import {printerDuplexFilterValues} from './printer-duplex.js?v=20261017-customer-content';
import {printerProductFormatValues,printerMediaWidthValues} from './printer-format-filter.js?v=20261017-customer-content';
import {productWifiState} from './product-connectivity.js?v=20261017-customer-content';
import {applyCustomerProductPolicy} from './product-content-policy.js?v=20261017-customer-content';
import {sizeBannerSlides} from './banner-layout.js?v=20261011-uniform';
import {categoryIcon} from './category-icons.js?v=20261013-icons';
import {createCategoryTree,visibleCategoryRows,categoryMenuMarkup} from './category-tree.js?v=20261228';
import {mountMobileCategoryMenu} from './mobile-category-menu.js?v=20261019-drilldown';
import {recommendedProducts, catalogAlternatives} from './store-recommendations.js?v=20261227-filters';
import {FREE_DELIVERY_THRESHOLD} from './merchant-policies.js';
import {projectorDisplayEntries} from './projector-display.js?v=20261013-light-details';
import {orderSpecificationEntries} from './specification-order.js?v=20261013-printer-rules';
import {isPrinterDevice, printerDisplayEntries} from './printer-display.js?v=20261017-customer-content';
import {catalogResultState, catalogCountLabel} from './catalog-loading-state.js?v=20261227-count';
import {catalogRequestScope, catalogCacheKey, mergeCatalogRows, applyCatalogScope, cartProductIds} from './catalog-scope.js?v=20261013-cart-ids';
import {matchingPromotion,discountedPrice,hasProductPrice,formatProductPrice} from './store-pricing.js?v=20261127-price-request';
import {formatCheckoutPhone, validCheckoutPhone} from './checkout-phone.js?v=20261013-checkout-usability';
import {attachStoreSearch, rankStoreProducts, storeSearchFilter} from './store-search.js?v=20270101-report';
import {takeSearchSubmission} from './search-statistics.js';
import {restoreCart, quantityIssue, cartRowsForDisplay, changeQuantity} from './cart-quantity.js';
import {resolveProjectorSpecifications, isProjectorProduct, normalizeProjectorLightSource, projectorResolutionLabel, projectorResolutionFilterValue, compareProjectorResolutions} from './projector-specs.js?v=20261228';
import {normalizeSpecificationEntries, normalizeSpecifications} from './specification-normalization.js?v=20261228';
import {hasSpecificationCode} from './specification-values.js?v=20261228';
import {productSectionNavigation,productServiceSections,mountProductPageLayout} from './product-page-layout.js?v=20261024-groups';
import {groupProductSpecifications,renderProductSpecificationGroups,specificationCountLabel} from './product-specification-groups.js?v=20261029-help';
import {renderProductHighlights} from './product-highlights.js?v=20261024-highlights';
import {renderProductCompatibility,loadCompatibleProductRows} from './product-compatibility.js?v=20261029-projector-accessories';
import {comparisonButton,mountProjectorComparison} from './projector-comparison.js?v=20261029-help';

const supabase = createClient(window.TECHNOROOM_SUPABASE.url, window.TECHNOROOM_SUPABASE.publishableKey);
const catalogImageStyles = document.createElement('style');
catalogImageStyles.textContent = '.product-image{overflow:hidden;cursor:pointer}.product-detail-visual .product-image{cursor:zoom-in}.product-image img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:2;-webkit-user-drag:none;user-select:none}.product-image:has(img)::before{display:none}.catalog-grid .product,.product-grid .product{display:flex;flex-direction:column;min-width:0}.catalog-grid .product-image,.product-grid .product-image{position:static!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;flex:0 0 195px;width:100%!important;height:195px!important;margin:0 0 16px!important;overflow:hidden}.catalog-grid .product-image img,.product-grid .product-image img{position:static!important;display:block;width:100%!important;height:195px!important;object-fit:contain;transform:none!important}.product-detail-visual{overflow:hidden}.product-detail-visual .product-image{position:static!important;inset:auto!important;width:100%!important;height:100%!important;min-height:480px;margin:0!important;display:flex!important;align-items:center;justify-content:center}.product-detail-visual .product-image img{position:static!important;display:block;width:100%!important;height:100%!important;object-fit:contain;transform:none!important}.catalog-grid .product h3,.catalog-grid .product p,.product-grid .product h3,.product-grid .product p,.product-detail-copy h1,.product-detail-copy p,.product-detail-copy dt,.product-detail-copy dd{user-select:none}.image-lightbox{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:32px;background:rgba(8,24,22,.88)}.image-lightbox[hidden]{display:none!important}.image-lightbox img{max-width:min(100%,1200px);max-height:calc(100vh - 64px);object-fit:contain;background:#fff}.image-lightbox button{position:absolute;top:20px;right:24px;width:42px;height:42px;border:0;border-radius:50%;font-size:28px;line-height:1;background:#d8ff37;color:#0b2723;cursor:pointer}';
document.head.append(catalogImageStyles);

const saleStyle=document.createElement('style');saleStyle.textContent='.product{position:relative}.sale-badge{position:absolute;z-index:3;top:10px;left:10px;background:#e52629;color:#fff;border-radius:6px;padding:6px 9px;font-weight:800;font-size:12px}.old-price{display:block;color:#8996a8;font-size:12px;margin-bottom:2px}.product-footer .price{display:block;color:#e52629}';document.head.append(saleStyle);
// Never present demo IDs, prices or stock while the real catalog is loading.
let products = [];
const comparisonStyles=document.createElement('link');
comparisonStyles.rel='stylesheet';comparisonStyles.href='projector-comparison.css?v=20261029-help';document.head.append(comparisonStyles);
const projectorComparison=mountProjectorComparison({loadItems:async(ids)=>{
  if(!ids.length)return [];
  const {data,error}=await supabase.from('products').select('*').in('id',ids).eq('is_active',true);
  if(error)throw error;
  return (data||[]).map(storeProductFromRow).filter(isProjectorProduct).map(item=>({
    id:item.id,name:item.name,sku:item.sku,entries:displaySpecificationEntries(item),
    priceLabel:productMoney(item),stockLabel:availability(item).label
  }));
}});
let productsLoaded = false;
let productLoadFailed = false;
let productsHydrating = false;
let catalogLoadFailed = false;
const finishSearch=document.getElementById('catalogGrid')
  ? takeSearchSubmission(new URLSearchParams(location.search).get('search')) : undefined;
let catalogProductScope = 'all';
const isProductPage = Boolean(document.getElementById('productView'));
let activePromotions=[]; let promotionProductIds=new Map();
const scrollPositionKey = 'technoroom-scroll:' + location.pathname + location.search;
let scrollPositionRestored = false;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const rememberScrollPosition = () => {
  try { sessionStorage.setItem(scrollPositionKey, String(Math.max(0, Math.round(window.scrollY || 0)))); } catch {}
};
const restoreScrollPosition = () => {
  if (scrollPositionRestored) return;
  // A shared product-section link takes precedence over an old saved position.
  if (isProductPage && /^#product-(description|specifications|delivery|warranty)$/.test(location.hash)) { scrollPositionRestored = true; return; }
  let position = null;
  try { position = sessionStorage.getItem(scrollPositionKey); } catch {}
  if (position === null) { scrollPositionRestored = true; return; }
  scrollPositionRestored = true;
  const top = Number(position);
  if (!Number.isFinite(top) || top <= 0) return;
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top, left: 0, behavior: 'auto' })));
};
window.addEventListener('pagehide', rememberScrollPosition);
const cart = restoreCart(localStorage.getItem('technoroom-cart'));
const money = (value) => `${new Intl.NumberFormat('uk-UA').format(value)} ₴`;
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
// Це не категорії товару, а незалежні властивості. Тому, наприклад,
// короткофокусний лазерний проєктор одночасно має обидва фільтри без дубля SKU.
const projectorClassificationValues = (product) => {
  const specifications = Object.entries(product?.specifications || {})
    .flatMap(([key, value]) => [key, ...(Array.isArray(value) ? value : [value])]);
  const source = readableText([product?.name, product?.description, ...specifications].filter(Boolean).join(' '));
  const projectorTypes = new Set(['projector', 'projectors', 'laser-proj', 'erc-display-03', 'erc-display-11', 'erc-display-12', 'erc-display-13', 'home-projectors', 'short-throw-projectors', 'installation-projectors', 'universal-projectors']);
  if (!projectorTypes.has(product?.type) && !/^\s*(?:про[єе]ктор|projector)\b/iu.test(source)) return [];
  const values = [];
  if (product?.type === 'laser-proj' || /(?:лазер|laser)/iu.test(source)) values.push('Лазерний');
  if (product?.type === 'erc-display-03' || product?.type === 'home-projectors' || /(?:домашн|home\s*(?:cinema|theater|theatre))/iu.test(source)) values.push('Домашній');
  if (/(?:ультра\s*-?\s*короткофокус|ultra\s*-?\s*short\s*-?\s*throw)/iu.test(source)) values.push('Ультракороткофокусний');
  if (product?.type === 'erc-display-12' || product?.type === 'short-throw-projectors' || /(?:короткофокус|short\s*-?\s*throw)/iu.test(source)) values.push('Короткофокусний');
  if (product?.type === 'erc-display-11' || product?.type === 'installation-projectors' || /(?:інсталяційн|installation)/iu.test(source)) values.push('Інсталяційний');
  if (product?.type === 'erc-display-13' || product?.type === 'universal-projectors' || /(?:універсальн|universal)/iu.test(source)) values.push('Універсальний');
  return [...new Set(values)];
};
const get = (id) => products.find((product) => product.id === Number(id));
const save = () => localStorage.setItem('technoroom-cart', JSON.stringify(cart));
const imageUrl = (product) => product.image?.startsWith('http') ? `/api/product-image?id=${product.id}` : product.image ? supabase.storage.from('product-images').getPublicUrl(product.image).data.publicUrl : '';
const image = (product) => {
  if (product.image) {
    const src=imageUrl(product);
    return '<img src="'+escapeHtml(src)+'" alt="'+escapeHtml(product.name||'Фото товару')+'" loading="lazy">';
  }
  return '<div class="product-placeholder"><span>Фото товару<br>з’явиться незабаром</span></div>';
};
const lightbox = document.createElement('div');
lightbox.className = 'image-lightbox';
lightbox.hidden = true;
lightbox.innerHTML = '<button type="button" aria-label="Закрити фото">×</button><img alt="Збільшене фото товару">';
document.body.append(lightbox);
const openLightbox = (source, alt) => { const image = lightbox.querySelector('img'); image.src = source; image.alt = alt || 'Збільшене фото товару'; lightbox.hidden = false; };
const closeLightbox = () => { lightbox.hidden = true; lightbox.querySelector('img').removeAttribute('src'); };
lightbox.addEventListener('click', (event) => { if (event.target === lightbox || event.target.tagName === 'BUTTON') closeLightbox(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeLightbox(); });
document.addEventListener('contextmenu', (event) => { if (event.target.closest('.product-image,.image-lightbox,.product-detail-copy,.catalog-grid .product')) event.preventDefault(); });

function add(id) { const product = get(id); if (!product?.stock) return; cart.push(Number(id)); save(); renderCart(); }
function renderCart() { const count = document.getElementById('cartCount'); if (count) count.textContent = cart.length; const root = document.getElementById('cartItems'), total = document.getElementById('cartTotal'), checkoutButton = document.getElementById('checkoutButton'); if (!root) return; const items = cart.map((id, index) => ({ product: get(id), index })).filter((item) => item.product); root.innerHTML = items.length ? items.map(({ product, index }) => `<div class="cart-item"><b>${product.name}</b><strong>${money(salePrice(product))}</strong><span>${product.stock ? 'В наявності' : 'Немає в наявності'}</span><button class="remove" data-remove="${index}">Прибрати</button></div>`).join('') : '<p class="empty-cart">Кошик поки порожній.</p>'; if (total) total.textContent = money(items.reduce((sum, item) => sum + item.product.price, 0)); if (checkoutButton) checkoutButton.disabled = !items.length; root.querySelectorAll('[data-remove]').forEach((button) => button.onclick = () => { cart.splice(Number(button.dataset.remove), 1); save(); renderCart(); }); }
function promotionFor(product){
  return matchingPromotion(product,activePromotions,promotionProductIds);
}
function promotionByProductLink(product){for(const p of activePromotions){if(promotionProductIds.get(Number(p.id))?.has(Number(product.id)))return p}return null}
function salePrice(product){return hasProductPrice(product.price)?discountedPrice(product.price,promotionFor(product)):0;}
function productMoney(product,quantity=1){return formatProductPrice(salePrice(product)*quantity,money);}
function card(product) { const promo=promotionFor(product)||promotionByProductLink(product),price=promo?Math.max(0,promo.discount_type==='percent'?Number(product.price)*(1-Number(promo.discount_value)/100):Number(product.price)-Number(promo.discount_value)):Number(product.price),badge=promo?'<span class="sale-badge">'+(promo.discount_type==='percent'?'-'+Number(promo.discount_value)+'%':'АКЦІЯ')+'</span>':'',promoName=promo?'<div class="promotion-name">🏷 Акція: <b>'+escapeHtml(promo.name||'Спеціальна пропозиція')+'</b></div>':''; return `<article class="product">${badge}<div class="product-image ${product.type}">${image(product)}</div>${promoName}<h3><a href="/product?id=${product.id}">${product.name}</a></h3><p class="availability">${product.stock ? 'В наявності' : 'Немає в наявності'}</p><p>${product.description || ''}</p><div class="product-footer"><div>${promo?'<del class="old-price">'+money(product.price)+'</del>':''}<strong class="price">${money(price)}</strong></div><button class="add-button" data-add="${product.id}" ${product.stock ? '' : 'disabled'}>${product.stock ? 'У кошик' : 'Немає'}</button></div></article>`; }
// Card images are navigation links, not zoom controls. Detail-page zoom is
// handled separately by the delegated .product-detail-visual listener below.
function bind(root = document) { root.querySelectorAll('[data-add]').forEach((button) => button.onclick = () => add(button.dataset.add)); root.querySelectorAll('[data-inquiry]').forEach((button) => button.onclick = () => openInquiry(button.dataset.inquiry)); projectorComparison.refresh(); }
async function loadHomeSaleProducts(initialProducts) {
  const selectedIds = [...promotionProductIds.values()].flatMap((ids) => [...ids]);
  const categoryTargets = activePromotions.filter((promotion) => promotion.target_type === 'category').map((promotion) => promotion.target_value).filter(Boolean);
  const brandTargets = activePromotions.filter((promotion) => promotion.target_type === 'brand').map((promotion) => Number(promotion.target_value)).filter(Number.isFinite);
  const hasStorewidePromotion = activePromotions.some((promotion) => (promotion.target_type || 'all') === 'all');
  if (!selectedIds.length && !categoryTargets.length && !brandTargets.length && !hasStorewidePromotion) {
    return [];
  }
  const requests = [];
  if (selectedIds.length) requests.push(supabase.from('products').select('*').in('id', selectedIds).eq('is_active', true));
  if (categoryTargets.length) requests.push(supabase.from('products').select('*').in('category', categoryTargets).eq('is_active', true).order('in_stock', { ascending: false }).limit(6));
  if (brandTargets.length) requests.push(supabase.from('products').select('*').in('brand_id', brandTargets).eq('is_active', true).order('in_stock', { ascending: false }).limit(6));
  if (hasStorewidePromotion) requests.push(supabase.from('products').select('*').eq('is_active', true).order('in_stock', { ascending: false }).order('created_at', { ascending: false }).limit(6));
  const results = await Promise.all(requests);
  if (results.some((result) => result.error)) {
    console.warn('Не вдалося завантажити товари акції', results.find((result) => result.error)?.error);
    return initialProducts.filter((product) => promotionFor(product) || promotionByProductLink(product));
  }
  const saleRows=results.flatMap(result=>result.data||[]).map(storeProductFromRow);
  // Items outside the home selection must also resolve when added to the cart.
  products=mergeCatalogRows(products,saleRows.filter(row=>!get(row.id)));
  const merged = [...initialProducts,...saleRows];
  const unique = [...new Map(merged.map((product) => [Number(product.id), product])).values()];
  return unique.filter((product) => promotionFor(product) || promotionByProductLink(product));
}
async function home() {
  const root=document.getElementById('productGrid'); if(!root || !productsLoaded) return;
  if(root.dataset.homeReady==='true') return;
  root.dataset.homeReady='true';
  let homeProducts=[...products], cats=[];
  const active=activePromotions;
  if(active.length){const sale=document.querySelector('.home-tabs a[href*="promo=sale"]');if(sale)sale.textContent='Акції ('+active.length+')'}

  const saleSection=document.getElementById('homeSaleSection'),saleGrid=document.getElementById('homeSaleGrid');
  if(saleSection&&saleGrid){const saleProducts=await loadHomeSaleProducts(homeProducts);saleSection.hidden=false;if(saleProducts.length){saleGrid.innerHTML=saleProducts.slice(0,6).map(card).join('');bind(saleGrid)}else{saleGrid.innerHTML='<div class="home-sale-empty">Акційні товари з’являться тут після активації акції.</div>'}}
  const cards=document.getElementById('homeCategoryCards');
  try {
    cats=await loadStorefrontCategories();
    if(cats.length){
      const roots=createCategoryTree(cats).roots;
      if(cards) cards.innerHTML=roots.slice(0,8).map(c=>{const source=c.image_path?(String(c.image_path).startsWith('http')?c.image_path:supabase.storage.from('product-images').getPublicUrl(c.image_path).data.publicUrl):'';return `<a href="catalog.html?category=${encodeURIComponent(c.slug)}"><div class="home-cat-visual">${source?'<img src="'+escapeHtml(source)+'" alt="" loading="lazy">':categoryIcon(c)}</div><b>${escapeHtml(c.name)}</b><span>Переглянути →</span></a>`}).join('');
    }
  } catch(e){ console.warn('Категорії головної',e); }
  const q=document.getElementById('homeSideSearch'), brand=document.getElementById('homeBrand'), minI=document.getElementById('homePriceMin'), maxI=document.getElementById('homePriceMax'), minR=document.getElementById('homePriceMinRange'), maxR=document.getElementById('homePriceMaxRange'), cap=document.getElementById('homePriceCaption'), stock=document.getElementById('homeStockOnly'), sort=document.getElementById('homeSort');
  fillBrandSelect(brand,homeProducts);
  const rangeMax=Math.max(1000,Math.ceil(Math.max(0,...homeProducts.map(p=>Number(p.price)||0))/1000)*1000); [minR,maxR].forEach(x=>x.max=rangeMax); minR.value=0; maxR.value=rangeMax; minI.value=0; maxI.value=rangeMax;
  const sync=(source)=>{let lo=Math.max(0,Math.min(Number(source==='minI'?minI.value:minR.value)||0,rangeMax)), hi=Math.max(0,Math.min(Number(source==='maxI'?maxI.value:maxR.value)||rangeMax,rangeMax)); if(lo>hi){if(source.startsWith('min'))hi=lo;else lo=hi} minI.value=minR.value=lo; maxI.value=maxR.value=hi; cap.textContent=`Від ${lo.toLocaleString('uk-UA')} ₴ до ${hi.toLocaleString('uk-UA')} ₴`;};
  const render=()=>{sync('render'); const term=q.value.trim().toLowerCase(),lo=Number(minI.value||0),hi=Number(maxI.value||rangeMax); let rows=homeProducts.filter(p=>(!term||[p.name,p.brand,p.description].some(v=>String(v||'').toLowerCase().includes(term)))&&(!brand.value||p.brand===brand.value)&&p.price>=lo&&p.price<=hi&&(!stock.checked||p.stock)); if(sort.value==='price-asc')rows.sort((a,b)=>a.price-b.price);if(sort.value==='price-desc')rows.sort((a,b)=>b.price-a.price);if(sort.value==='name')rows.sort((a,b)=>a.name.localeCompare(b.name,'uk'));root.innerHTML=rows.slice(0,6).map(card).join('');bind(root);};
  minR.oninput=()=>{sync('minR');render()};maxR.oninput=()=>{sync('maxR');render()};minI.oninput=()=>{sync('minI');render()};maxI.oninput=()=>{sync('maxI');render()};
  document.querySelectorAll('.home-price-presets button').forEach(b=>b.onclick=()=>{minI.value=minR.value=Number(b.dataset.min||0);maxI.value=maxR.value=Math.min(Number(b.dataset.max||rangeMax),rangeMax);render()});
  document.getElementById('homeApplyFilters').onclick=render; document.getElementById('homeSideSearchGo').onclick=render; q.onkeydown=e=>{if(e.key==='Enter')render()}; [brand,stock,sort].forEach(x=>x.onchange=render);
  document.getElementById('homeClearFilters').onclick=()=>{q.value='';brand.value='';minI.value=minR.value=0;maxI.value=maxR.value=rangeMax;stock.checked=false;sort.value='popular';render()};
  sync('render');render();
}
const normalizeStoreSearch=(v='')=>String(v).toLowerCase().replace(/['’\-_/.,()]+/g,' ').replace(/\s+/g,' ').trim();
function categoryMatch(product, category) { return product.type === category || (categoryChildren.get(category) || []).includes(product.type); }
function catalog() {

  const root = document.getElementById('catalogGrid');
  const catalogParams=new URLSearchParams(location.search),saleOnly=catalogParams.get('promo')==='sale',promotionOnly=Number(catalogParams.get('promotion')||0);
  if (!root) return;

  document.title = saleOnly ? 'Акційні товари | TECHNOROOM' : 'Каталог товарів | TECHNOROOM';

  let metaDescription =
    document.querySelector('meta[name="description"]');

if (!metaDescription) {
  metaDescription = document.createElement('meta');
  metaDescription.name = 'description';
  document.head.appendChild(metaDescription);
}

metaDescription.content =
  'Каталог проєкторів, телевізорів, акустики та AV-рішень TECHNOROOM. Актуальні ціни, характеристики та наявність.';

let canonical =
  document.querySelector('link[rel="canonical"]');

if (!canonical) {
  canonical = document.createElement('link');
  canonical.rel = 'canonical';
  document.head.appendChild(canonical);
}

canonical.href =
  location.origin + '/catalog.html';

const oldCatalogSchema =
  document.getElementById('catalog-schema');

if (oldCatalogSchema) {
  oldCatalogSchema.remove();
}

const catalogSchema =
  document.createElement('script');

catalogSchema.type = 'application/ld+json';
catalogSchema.id = 'catalog-schema';

catalogSchema.textContent =
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Каталог TECHNOROOM",
    "description":
      "Проєктори, телевізори, акустика та AV-рішення",
    "url": canonical.href
  });

document.head.appendChild(catalogSchema);
  const buttons = document.querySelectorAll('[data-category]');
  const search = document.getElementById('catalogSearch');
  const brand = document.getElementById('brandFilter');
  const price = document.getElementById('priceFilter');
  const priceMin = document.getElementById('priceMin');
  const priceRange = document.getElementById('priceRange');
  const priceMinRange = document.getElementById('priceMinRange');
  const priceCaption = document.getElementById('priceRangeCaption');
  const stock = document.getElementById('stockFilter');
  const sort = document.getElementById('catalogSort');
  let category = new URLSearchParams(location.search).get('category') || 'all';
  const initialParams=new URLSearchParams(location.search); const initialSort=initialParams.get('sort'); if(initialSort==='new') sort.value='newest'; else if(initialSort==='popular'||initialSort==='recommended') sort.value='default';
  const initialSearch = new URLSearchParams(location.search).get('search') || '';
  if (search && initialSearch) search.value = initialSearch;
  fillBrandSelect(brand,products);
  const maxPrice = Math.max(0, ...products.map((product) => Number(product.price) || 0));
  const rangeMax = Math.max(1000, Math.ceil(maxPrice / 1000) * 1000);
  priceRange.max = rangeMax; priceRange.value = rangeMax; priceMinRange.max = rangeMax; priceMinRange.value = 0; price.value = rangeMax;
  const updatePriceCaption = () => { priceCaption.textContent = `Від ${Number(priceMin.value || 0).toLocaleString('uk-UA')} ₴ до ${Number(price.value || rangeMax).toLocaleString('uk-UA')} ₴`; }; updatePriceCaption();
  const draw = () => {
    buttons.forEach((button) => button.classList.toggle('selected', button.dataset.category === category));
    const term = (search.value || '').trim();
    let shown = products.filter((product) =>
      (!saleOnly || !!promotionFor(product)) &&
      (!promotionOnly || Number(promotionFor(product)?.id)===promotionOnly) &&
      (category === 'all' || categoryMatch(product, category)) &&
      (!term || normalizeStoreSearch(`${product.name} ${product.brand||''} ${product.sku||''} ${product.description||''}`).includes(normalizeStoreSearch(term).split(' ').join(' ')) || normalizeStoreSearch(term).split(' ').every(w=>normalizeStoreSearch(`${product.name} ${product.brand||''} ${product.sku||''} ${product.description||''}`).includes(w))) &&
      (!brand.value || product.brand === brand.value) &&
      Number(product.price) >= Number(priceMin.value || 0) &&
      (!price.value || Number(product.price) <= Number(price.value)) &&
      (!stock.checked || product.stock)
    );
    if (sort.value === 'price-asc') shown.sort((a, b) => a.price - b.price);
    if (sort.value === 'price-desc') shown.sort((a, b) => b.price - a.price);
    if (sort.value === 'name') shown.sort((a, b) => a.name.localeCompare(b.name, 'uk'));
    root.innerHTML = shown.length ? shown.map(card).join('') : '<p class="empty-cart">За цими параметрами товарів не знайдено.</p>';
    document.getElementById('resultCount').textContent = catalogCountLabel(shown.length);
    bind(root);
  };
  buttons.forEach((button) => button.onclick = () => {
    category = button.dataset.category;
    const url = new URL(location);
    if (category === 'all') url.searchParams.delete('category'); else url.searchParams.set('category', category);
    history.replaceState({}, '', url);
    draw();
  });
  const syncRanges = (source) => {
    let min = Math.max(0, Math.min(Number(priceMinRange.value), rangeMax));
    let max = Math.max(0, Math.min(Number(priceRange.value), rangeMax));
    if (min > max) { if (source === 'min') max = min; else min = max; }
    priceMinRange.value = min; priceRange.value = max; priceMin.value = min; price.value = max;
    updatePriceCaption(); draw();
  };
  priceMinRange.addEventListener('input', () => syncRanges('min'));
  priceRange.addEventListener('input', () => syncRanges('max'));
  price.addEventListener('input', () => { priceRange.value = Math.min(Math.max(Number(price.value || 0), 0), rangeMax); syncRanges('max'); });
  priceMin.addEventListener('input', () => { priceMinRange.value = Math.min(Math.max(Number(priceMin.value || 0), 0), rangeMax); syncRanges('min'); });
  document.querySelectorAll('.price-presets button').forEach((button) => button.onclick = () => {
    priceMinRange.value = Number(button.dataset.priceMin || 0);
    priceRange.value = Math.min(Number(button.dataset.priceMax || rangeMax), rangeMax);
    syncRanges('min');
  });
  [search, brand, stock, sort].forEach((field) => field.addEventListener(field === stock || field === brand || field === sort ? 'change' : 'input', draw));
  document.getElementById('clearCatalogFilters').onclick = () => {
    search.value = ''; brand.value = ''; priceMin.value = 0; price.value = rangeMax; priceMinRange.value = 0; priceRange.value = rangeMax; updatePriceCaption(); stock.checked = false; sort.value = 'popular'; draw();
  };
  draw();
}
function product() { const root = document.getElementById('productView'); if (!root) return; const item = get(new URLSearchParams(location.search).get('id')) || products[0]; if (!item) return; 
document.title = `${item.name} | TECHNOROOM`;

let metaDescription =
  document.querySelector('meta[name="description"]');

if (!metaDescription) {
  metaDescription = document.createElement('meta');
  metaDescription.name = 'description';
  document.head.appendChild(metaDescription);
}

metaDescription.content =
  (item.description || `${item.name} купити в TECHNOROOM`)
    .substring(0, 160);

let canonical =
  document.querySelector('link[rel="canonical"]');

if (!canonical) {
  canonical = document.createElement('link');
  canonical.rel = 'canonical';
  document.head.appendChild(canonical);
}

canonical.href = window.location.href; 

setMetaProperty('og:title', item.name);

setMetaProperty(
  'og:description',
  item.description || item.name
);

setMetaProperty('og:url', window.location.href);

setMetaProperty('og:type', 'product');

if (imageUrl(item)) {
  setMetaProperty(
    'og:image',
    imageUrl(item)
  );
}const setMetaProperty = (property, content) => {
  let tag = document.querySelector(
    `meta[property="${property}"]`
  );

  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('property', property);
    document.head.appendChild(tag);
  }

  tag.content = content;
};

setMetaProperty('og:title', item.name);

setMetaProperty(
  'og:description',
  item.description || item.name
);

setMetaProperty('og:url', window.location.href);

setMetaProperty('og:type', 'product');

if (imageUrl(item)) {
  setMetaProperty(
    'og:image',
    imageUrl(item)
  );
}

const oldSchema =
  document.getElementById('product-schema');

if (oldSchema) {
  oldSchema.remove();
}

const schema = document.createElement('script');
schema.type = 'application/ld+json';
schema.id = 'product-schema';

schema.textContent = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Product",
  "name": item.name,
  "description": item.description || "",
  "brand": {
    "@type": "Brand",
    "name": item.brand || "TECHNOROOM"
  },
  "offers": {
    "@type": "Offer",
    "price": item.price,
    "priceCurrency": "UAH",
    "availability": item.stock
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock"
  }
});

document.head.appendChild(schema); const specs = item.specifications ? Object.entries(item.specifications).map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('') : `<div><dt>Характеристики</dt><dd>${item.details || 'Уточнюйте у менеджера'}</dd></div>`; root.innerHTML = `<div class="product-detail-visual ${item.type}"><div class="product-image ${item.type}">${image(item)}</div></div><div class="product-detail-copy"><p class="eyebrow">${item.brand || ''}</p><h1>${item.name}</h1><p class="product-description">${item.description || ''}</p><p class="availability">${item.stock ? 'В наявності' : 'Немає в наявності'}</p><strong class="detail-price">${money(salePrice(item))}</strong><div class="detail-actions"><button class="button primary" data-add="${item.id}" ${item.stock ? '' : 'disabled'}>${item.stock ? 'Додати в кошик' : 'Немає в наявності'}</button><a class="button outline" href="catalog.html">До каталогу</a></div><dl class="specs"><div><dt>Виробник</dt><dd>${item.brand || '—'}</dd></div>${specs}</dl></div>`; bind(root); }
function checkout() { const form = document.getElementById('checkoutForm'); if (!form) return; const items = cart.map(get).filter(Boolean), total = items.reduce((sum, item) => sum + item.price, 0), root = document.getElementById('checkoutSummary'); root.innerHTML = items.length ? items.map((item) => `<div><span>${item.name}</span><strong>${money(salePrice(item))}</strong></div>`).join('') + `<div class="checkout-total"><span>Разом</span><strong>${money(total)}</strong></div>` : '<p>Ваш кошик порожній. <a href="catalog.html">Перейти до каталогу</a></p>'; form.onsubmit = async (event) => { event.preventDefault(); if (items.some((item) => !item.stock)) return alert('У кошику є недоступний товар.'); const data = Object.fromEntries(new FormData(form)), button = form.querySelector('button'); button.disabled = true; try { const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer: { name: data.name, phone: data.phone, email: data.email }, delivery: { city: data.city, address: data.address, comment: data.comment }, items: cart.map((productId) => ({ productId, quantity: 1 })) }) }); if (!response.ok) throw new Error(); localStorage.removeItem('technoroom-cart'); cart.length = 0; renderCart(); document.getElementById('checkoutNotice').hidden = false; button.textContent = 'Замовлення прийнято'; } catch { button.disabled = false; alert('Не вдалося створити замовлення. Спробуйте ще раз.'); } }; }
function mount() { renderCart(); home(); catalog(); product(); checkout(); refreshStorefrontRecommendations(); restoreScrollPosition(); const drawer = document.getElementById('cartDrawer'), overlay = document.getElementById('overlay'), close = () => { drawer?.classList.remove('open'); if (overlay) overlay.hidden = true; }; document.getElementById('cartButton')?.addEventListener('click', () => { drawer?.classList.add('open'); if (overlay) overlay.hidden = false; }); document.getElementById('closeCart')?.addEventListener('click', close); overlay?.addEventListener('click', close); document.getElementById('checkoutButton')?.addEventListener('click', () => location.href = '/checkout'); }
const storeProductFromRow = (rawItem) => {
  const item=applyCustomerProductPolicy(rawItem);
  const quantity=availableStockQuantity(item);
  let specifications, description;
  return {
    id:item.id, sku:readableText(item.sku), name:compactProductName(item.name,item.sku,item.brand),
    descriptionContent:item.description,
    get description(){
      return description ??= readableText(String(item.description||'').replace(/<!--technoroom-rich-text:v1-->/g,'').replace(/<[^>]*>/g,' '));
    },
    price:Number(item.price), type:item.category, brand:readableText(item.brand), brand_id:item.brand_id,
    parentProductId:item.parent_product_id, variantLabel:readableText(item.variant_label),
    get specifications(){
      return specifications ??= isProjectorProduct(item) ? resolveProjectorSpecifications(item) : normalizeSpecifications(item.specifications);
    },
    availabilityStatus:item.availability_status, supplierStockUncertain:item.supplier_stock_uncertain,
    stockQuantity:quantity, stock:quantity>0, image:item.image_path, imagePaths:item.image_paths, createdAt:item.created_at
  };
};

async function lookupStoreSearch(query,similarFilter) {
  if (document.getElementById('catalogGrid') && productsLoaded && !productsHydrating && !catalogLoadFailed && catalogProductScope==='all') return null;
  const fields='id,sku,name,brand,price,category,image_path,in_stock,stock_quantity,availability_status,supplier_available_quantity,supplier_stock_uncertain';
  let request = supabase.from('products')
    .select(similarFilter?fields:fields+',description')
    .eq('is_active', true).is('parent_product_id', null);
  const filter = similarFilter || storeSearchFilter(query);
  if (!filter) return [];
  request = request.or(filter);
  const {data,error} = await request.limit(100);
  if (error) throw error;
  return (data || []).map(storeProductFromRow);
}
const storefrontProductCacheTtl = 60 * 1000;
const readStorefrontProductCache = (scope='all') => new Promise((resolve) => {
  if (!('indexedDB' in window)) return resolve(null);
  let databaseRequest;
  try { databaseRequest = window.indexedDB.open('technoroom-storefront-cache', 1); } catch { return resolve(null); }
  databaseRequest.onupgradeneeded = () => {
    const database = databaseRequest.result;
    if (!database.objectStoreNames.contains('entries')) database.createObjectStore('entries');
  };
  databaseRequest.onerror = () => resolve(null);
  databaseRequest.onsuccess = () => {
    const database = databaseRequest.result;
    const request = database.transaction('entries', 'readonly').objectStore('entries').get(catalogCacheKey(scope));
    request.onerror = () => { database.close(); resolve(null); };
    request.onsuccess = () => {
      const cached = request.result;
      database.close();
      resolve(cached && Date.now() - Number(cached.savedAt || 0) < storefrontProductCacheTtl && Array.isArray(cached.rows) ? cached.rows : null);
    };
  };
});
const saveStorefrontProductCache = (rows, scope='all') => {
  if (!Array.isArray(rows) || !('indexedDB' in window)) return;
  try {
    const databaseRequest = window.indexedDB.open('technoroom-storefront-cache', 1);
    databaseRequest.onupgradeneeded = () => {
      const database = databaseRequest.result;
      if (!database.objectStoreNames.contains('entries')) database.createObjectStore('entries');
    };
    databaseRequest.onsuccess = () => {
      const database = databaseRequest.result;
      database.transaction('entries', 'readwrite').objectStore('entries').put({ savedAt: Date.now(), rows }, catalogCacheKey(scope));
      database.close();
    };
  } catch {}
};

async function loadProductPageProducts() {
  const id = Number(new URLSearchParams(location.search).get('id'));
  if (!id) { products = []; return; }
  const { data: requested, error } = await supabase.from('products').select('*').eq('id', id).eq('is_active', true).maybeSingle();
  if (error) throw error;
  if (!requested) { products = []; return; }
  let base = requested;
  if (requested.parent_product_id) {
    const { data: parent, error: parentError } = await supabase.from('products').select('*').eq('id', requested.parent_product_id).eq('is_active', true).maybeSingle();
    if (parentError) throw parentError;
    if (parent) base = parent;
  }
  // На картці товару раніше були тільки сама позиція та її варіанти.
  // Тому блоки «Популярні» й «Нещодавно переглянуті» не мали з чого
  // побудуватися. Довантажуємо невелику добірку з цієї ж категорії та
  // товари, які відвідувач вже відкривав у цьому браузері.
  const [variantResult, categoryResult, recentResult, compatibleRows] = await Promise.all([
    supabase.from('products').select('*').eq('parent_product_id', base.id).eq('is_active', true).order('id'),
    supabase.from('products').select('*').eq('category', base.category).eq('is_active', true)
      .order('in_stock', { ascending: false }).order('created_at', { ascending: false }).limit(8),
    (() => {
      const recentIds = readRecentlyViewed();
      return recentIds.length
        ? supabase.from('products').select('*').in('id', recentIds).eq('is_active', true)
        : Promise.resolve({ data: [], error: null });
    })(),
    loadCompatibleProductRows(supabase, requested).catch(error => {
      console.warn('Не вдалося завантажити сумісні товари', error);
      return [];
    })
  ]);
  if (variantResult.error) throw variantResult.error;
  const rows = [base, ...(variantResult.data || []), ...(categoryResult.data || []), ...(recentResult.data || []), ...compatibleRows];
  if (!rows.some((row) => Number(row.id) === Number(requested.id))) rows.push(requested);
  products = [...new Map(rows.map((row) => [Number(row.id), row])).values()].map(storeProductFromRow);
}

async function loadActivePromotions() {
  const now = Date.now();
  const result = await supabase.from('promotions').select('*').eq('is_active', true);
  if (result.error) {
    console.warn('Акції:', result.error);
    return;
  }
  activePromotions = (result.data || []).filter((promotion) =>
    (!promotion.starts_at || new Date(promotion.starts_at).getTime() <= now)
    && (!promotion.ends_at || new Date(promotion.ends_at).getTime() >= now)
  );
  promotionProductIds.clear();
  const targeted = activePromotions.filter((promotion) => promotion.target_type === 'products').map((promotion) => promotion.id);
  if (!targeted.length) return;
  const linked = await supabase.from('promotion_products').select('promotion_id,product_id').in('promotion_id', targeted);
  if (linked.error) {
    console.warn('Товари акцій:', linked.error);
    return;
  }
  (linked.data || []).forEach((row) => {
    const promotionId = Number(row.promotion_id);
    if (!promotionProductIds.has(promotionId)) promotionProductIds.set(promotionId, new Set());
    promotionProductIds.get(promotionId).add(Number(row.product_id));
  });
}

async function loadProducts() { let renderedFromCache = false, renderedFirstScreen = false; try {
  if (isProductPage) {
    await Promise.all([loadProductPageProducts(),loadActivePromotions()]);
    return;
  }
  catalogProductScope=catalogRequestScope(location.search,Boolean(document.getElementById('catalogGrid')));
  const catalogColumns = 'id,sku,name,description,price,category,brand,brand_id,parent_product_id,variant_label,specifications,availability_status,supplier_available_quantity,supplier_stock_uncertain,stock_quantity,in_stock,image_path,created_at';
  const catalogGrid=document.getElementById('catalogGrid');
  if(!catalogGrid && document.getElementById('checkoutForm')){
    const [current]=await Promise.all([
      loadCheckoutCart(supabase,{columns:catalogColumns,cart,recentIds:readRecentlyViewed()}),
      loadActivePromotions()
    ]);
    products=current.rows.map(storeProductFromRow);
    checkoutSuggestionsPending=true;
    // The finally block mounts the form once. Only refresh the optional section
    // when suggestions arrive, preserving form inputs and cart edits.
    current.suggestions().then(rows=>{
      products=[...rows.map(storeProductFromRow),...products];
      checkoutSuggestionsPending=false;
      refreshStorefrontRecommendations();
    }).catch(error=>{
      checkoutSuggestionsPending=false;
      console.warn('Рекомендації:',error);
    });
    return;
  }
  if(!catalogGrid && document.getElementById('productGrid')){
    const [selection]=await Promise.all([
      loadStorefrontSelection(supabase,{columns:catalogColumns,cart,recentIds:readRecentlyViewed(),checkout:false}),
      loadActivePromotions()
    ]);
    products=selection.map(storeProductFromRow);
    return;
  }
  const cartIds=cartProductIds(cart);
  const cartRowsPromise=cartIds.length ? supabase.from('products').select(catalogColumns).in('id',cartIds).eq('is_active',true) : Promise.resolve({data:[],error:null});
  // Keep the old list intact until the entire next batch, including cart rows, is ready.
  const convertRows = async (rows,convert) => {
    const converted=[];
    const clock=globalThis.performance;
    let start=clock?.now();
    for(const row of rows){
      converted.push(convert(row));
      if(clock && clock.now()-start>=7 && converted.length<rows.length){
        if(globalThis.scheduler?.yield) await globalThis.scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        start=clock.now();
      }
    }
    return converted;
  };
  const cachedRows = await readStorefrontProductCache(catalogProductScope);
  if (cachedRows) {
    const cartResult=await cartRowsPromise;if(cartResult.error)throw cartResult.error;
    products = await convertRows(mergeCatalogRows(cachedRows.filter(row=>!cartIds.includes(Number(row.id))),cartResult.data||[]),storeProductFromRow);
    await loadActivePromotions();
    productsLoaded = true;
    renderedFromCache = true;
    mount();
    return;
  }
  // Перший екран отримуємо швидко, а повний набір для локальних фільтрів
  // догружаємо у фоні великими паралельними сторінками.
  // Дані меню та акцій не залежать від списку товарів, тож отримуємо їх одночасно.
  const promotionsPromise = loadActivePromotions();
  const pageSize = 1000;
  const firstScreenSize = 60;
  // Для карток, пошуку та фільтрів не потрібні додаткові фото й службові поля.
  // Повний запис, включно з галереєю, завантажується окремо лише на сторінці товару.
  const categoriesPromise = loadStorefrontCategories();
  if(catalogProductScope!=='all')await categoriesPromise;
  const branch=catalogProductScope==='all'?null:storefrontCategoryBranch(catalogProductScope);
  const request = (from, withCount = false, size = pageSize) => applyCatalogScope(supabase.from('products')
    .select(catalogColumns, withCount ? { count: 'exact' } : {})
    .eq('is_active', true),catalogProductScope,branch)
    .order('in_stock', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + size - 1);
  const first = await request(0, true, firstScreenSize);
  if (first.error) throw first.error;
  // Після першого асинхронного запиту модуль категорій уже ініціалізовано.
  const total = Number(first.count || first.data?.length || 0);
  const initialRows = first.data || [];
  const cartResult=await cartRowsPromise;if(cartResult.error)throw cartResult.error;
  const cartRows=cartResult.data||[];
  // Reuse only the exact same source row. A later row with the same ID may have changed.
  const converted = new WeakMap();
  const convert = row => {
    if (!converted.has(row)) converted.set(row,storeProductFromRow(row));
    return converted.get(row);
  };
  products = await convertRows(mergeCatalogRows(initialRows,cartRows),convert);
  productsHydrating = total > initialRows.length;
  await Promise.all([categoriesPromise, promotionsPromise]);
  productsLoaded = true;
  renderedFirstScreen = true;
  mount();
  const offsets = Array.from({ length: Math.max(0, Math.ceil(Math.max(0, total - initialRows.length) / pageSize)) }, (_, index) => firstScreenSize + index * pageSize);
  const following = await Promise.all(offsets.map(async (from) => {
    const result = await request(from);
    if (result.error) throw result.error;
    return result.data || [];
  }));
  const all = mergeCatalogRows(initialRows,following.flat());
  if (offsets.length) products = await convertRows(mergeCatalogRows(all,cartRows),convert);
  saveStorefrontProductCache(all,catalogProductScope);
  productsHydrating = false;
  if (offsets.length) document.getElementById('catalogGrid')?._catalogDraw?.();
  document.dispatchEvent(new Event('technoroom:catalog-ready'));
} catch (error) {
  console.warn('Не вдалося завантажити каталог із Supabase', error);
  if(isProductPage)productLoadFailed=true;
  if(!isProductPage){
    catalogLoadFailed=true;productsHydrating=false;
    if(!renderedFromCache&&!renderedFirstScreen)products=[];
    if(renderedFirstScreen)document.getElementById('catalogGrid')?._catalogDraw?.();
  }
} finally { if (!renderedFromCache && !renderedFirstScreen) { productsLoaded = true; productsHydrating = false; mount(); } } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadProducts, { once: true });
else queueMicrotask(loadProducts);

async function mountHomeBanners() {
  if (!document.querySelector('.home-hero')) return;
  try {
    const {data:banners,error:bannerError}=await supabase.from('banners').select('*').eq('is_active',true).order('sort_order').order('created_at',{ascending:false});
    if(bannerError) throw bannerError;
    const activeBanners=(banners||[]), hero=document.querySelector('.home-hero');
    if(activeBanners.length&&hero){
      const copy=hero.querySelector('.home-hero-copy'), art=hero.querySelector('.home-projector-art');
      const renderBannerCopy=banner=>{
        const title=escapeHtml(banner.title||'TECHNOROOM'),subtitle=escapeHtml(banner.subtitle||''),button=escapeHtml(banner.button_text||'Переглянути');
        return '<small>TECHNOROOM</small><h2>'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'<a href="'+escapeHtml(banner.link_url||'catalog.html')+'">'+button+' →</a>';
      };
      const refreshBannerSize=sizeBannerSlides(hero,copy,activeBanners,renderBannerCopy);
      let bannerIndex=0;
      const applyBanner=(index)=>{
        bannerIndex=(index+activeBanners.length)%activeBanners.length;
        const banner=activeBanners[bannerIndex];
        hero.classList.toggle('has-long-banner-title',Array.from(banner.title||'').length>90);
        if(copy){
          copy.classList.toggle('has-long-banner-title',Array.from(banner.title||'').length>90);
          copy.innerHTML=renderBannerCopy(banner);
        }
        hero.style.backgroundImage='';
        hero.style.backgroundSize=''; hero.style.backgroundPosition='';
        hero.classList.toggle('has-banner-image',Boolean(banner.image_url));
        hero.querySelector('.hero-benefits').hidden=true;
        let bannerVisual=hero.querySelector('.home-banner-visual');
        if(!bannerVisual){bannerVisual=document.createElement('a');bannerVisual.className='home-banner-visual';hero.append(bannerVisual)}
        bannerVisual.hidden=!banner.image_url;
        bannerVisual.href=banner.link_url||'catalog.html';
        bannerVisual.innerHTML=banner.image_url?'<img '+previewAttributes(banner.image_url,'banner',escapeHtml)+' fetchpriority="high" alt="'+escapeHtml(banner.title||'Банер TECHNOROOM')+'">':'';
        if(art) art.style.display=banner.image_url?'none':'';
        refreshBannerSize();
        hero.querySelectorAll('[data-banner-dot]').forEach((dot,position)=>dot.classList.toggle('is-active',position===bannerIndex));
      };
      if(activeBanners.length>1){
        const controls=document.createElement('div');
        controls.className='home-banner-controls';
        controls.innerHTML='<button type="button" data-banner-prev aria-label="Попередній банер">←</button><div>'+activeBanners.map((_,index)=>'<button type="button" data-banner-dot aria-label="Банер '+(index+1)+'"></button>').join('')+'</div><button type="button" data-banner-next aria-label="Наступний банер">→</button>';
        hero.append(controls);
        controls.querySelector('[data-banner-prev]').onclick=()=>applyBanner(bannerIndex-1);
        controls.querySelector('[data-banner-next]').onclick=()=>applyBanner(bannerIndex+1);
        controls.querySelectorAll('[data-banner-dot]').forEach((dot,index)=>dot.onclick=()=>applyBanner(index));
        window.setInterval(()=>applyBanner(bannerIndex+1),6500);
      }
      applyBanner(0);
      hero.setAttribute('aria-busy', 'false');
    } else if (hero) {
      hero.hidden = true;
    }
  } catch(e){console.warn('Промоблоки головної',e); const hero=document.querySelector('.home-hero'); if(hero)hero.hidden=true;}
}
mountHomeBanners();


async function mountMegaCatalog() {
  const mega=document.getElementById('catalogMega')||document.getElementById('homeCatalogMega'), rootsEl=document.getElementById('megaRoots')||document.getElementById('homeMegaRoots'), childrenEl=document.getElementById('megaChildren')||document.getElementById('homeMegaChildren');
  if(!mega||!rootsEl||!childrenEl) return;
  const cats=await loadStorefrontCategories();
  if(!cats?.length) return;
  if(mega.id==='homeCatalogMega'&&!mega.querySelector('.catalog-mega-inner')){
    const inner=document.createElement('div');inner.className='home-wide catalog-mega-inner';inner.append(rootsEl,childrenEl);mega.append(inner);
  }
  const roots=createCategoryTree(cats).roots;
  const compactMenu=()=>window.matchMedia('(max-width:700px)').matches;
  const renderRoots=()=>{
    rootsEl.hidden=false;
    childrenEl.hidden=true;
    rootsEl.innerHTML=roots.map(r=>`<button type="button" data-slug="${escapeHtml(r.slug)}">${categoryIcon(r)}<span>${escapeHtml(r.name)}</span><b>›</b></button>`).join('');
    rootsEl.querySelectorAll('button').forEach(button=>{
      const root=roots.find(item=>item.slug===button.dataset.slug);
      button.onmouseenter=()=>{if(!compactMenu()) show(root)};
      button.onclick=()=>show(root);
    });
  };
  const show=(root)=>{
    rootsEl.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.slug===root.slug));
    const back=compactMenu()?'<button type="button" class="mega-back" data-mega-back>← Усі категорії</button>':'';
    childrenEl.innerHTML=`${back}<div class="mega-title"><h2>${escapeHtml(root.name)}</h2><a href="catalog.html?category=${encodeURIComponent(root.slug)}">Усі товари →</a></div><div class="mega-grid">${categoryMenuMarkup(cats,root,escapeHtml)}</div>`;
    if(compactMenu()){
      rootsEl.hidden=true;
      childrenEl.hidden=false;
      childrenEl.querySelector('[data-mega-back]').onclick=renderRoots;
    }else childrenEl.hidden=false;
  };
  renderRoots();
  if(roots[0]&&!compactMenu()) show(roots[0]);
  const toggle=document.getElementById('catalogMenuToggle')||document.getElementById('homeCatalogToggle');
  toggle.setAttribute('aria-controls',mega.id);
  toggle.setAttribute('role','button');
  toggle.onkeydown=event=>{if(event.key===' '){event.preventDefault();if(!event.repeat)toggle.click();}};
  toggle.onclick=(event)=>{ if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return; event.preventDefault(); mega.hidden=!mega.hidden;if(!mega.hidden&&compactMenu())renderRoots();toggle.setAttribute('aria-expanded',String(!mega.hidden)); };
  mountMobileCategoryMenu({menu:mega,toggle,categories:cats,escape:escapeHtml,icon:categoryIcon,restoreDesktop:()=>{renderRoots();if(roots[0]&&!compactMenu())show(roots[0]);}});
  document.querySelectorAll('[data-open-catalog]').forEach(link=>link.onclick=event=>{event.preventDefault();if(mega.hidden) toggle.click();toggle.scrollIntoView({block:'nearest'});rootsEl.querySelector('button')?.focus({preventScroll:true})});
  toggle.setAttribute('aria-expanded','false');
  document.addEventListener('pointerdown',(event)=>{
    if(!mega.hidden&&!mega.contains(event.target)&&!toggle.contains(event.target)){mega.hidden=true;toggle.setAttribute('aria-expanded','false');}
  });
  attachStoreSearch(document.getElementById('headerCatalogSearch'), document.getElementById('headerCatalogSearchGo'), {
    products:()=>products, escape:escapeHtml, image:imageUrl, price:money, availability, text:readableText,
    categories:()=>cats, lookup:lookupStoreSearch,
  });
}
/* Єдині статуси для серверної сторінки й інтерактивної картки. */
function availability(product) { return productAvailability(product,salePrice(product)); }

function openInquiry(id) {
  const item = get(Number(id));
  if (!item) return;
  let dialog = document.getElementById('productInquiryDialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'productInquiryDialog';
    dialog.className = 'inquiry-dialog';
    document.body.append(dialog);
  }
  const name = catalogCardEscape(compactProductName(item.name, item.sku, item.brand));
  dialog.innerHTML = '<form method="dialog" class="inquiry-form">'
    + '<button class="inquiry-close" type="button" aria-label="Закрити">×</button>'
    + '<p class="section-kicker">Запит щодо товару</p><h2>' + availability(item).button + '</h2>'
    + '<p class="inquiry-product"><b>' + name + '</b><span>SKU: ' + catalogCardEscape(item.sku || '—') + '</span></p>'
    + '<p>Залиште контакти — менеджер уточнить наявність, строк постачання та підтвердить ціну.</p>'
    + '<label>Ім’я<input name="name" required autocomplete="name" placeholder="Ваше ім’я"></label>'
    + '<label>Телефон<input name="phone" required autocomplete="tel" inputmode="tel" placeholder="+380 …"></label>'
    + '<label>Email <small>(необов’язково)</small><input name="email" type="email" autocomplete="email" placeholder="name@email.com"></label>'
    + '<label>Коментар <small>(необов’язково)</small><textarea name="comment" rows="3" placeholder="Наприклад, потрібна кількість або зручний час для дзвінка"></textarea></label>'
    + '<p class="inquiry-message" aria-live="polite"></p><button class="button product-buy" type="submit">Надіслати запит</button>'
    + '</form>';
  const form = dialog.querySelector('form');
  form.querySelector('.inquiry-close').onclick = () => dialog.close();
  let pending = false, completed = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending || completed) return;
    pending = true;
    const button = form.querySelector('[type="submit"]');
    const message = form.querySelector('.inquiry-message');
    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    message.textContent = 'Надсилаємо запит…';
    try {
      const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: item.id, customer: data }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error || 'Не вдалося надіслати запит');
      completed = true;
      const lead = normalizeLead({ productId: item.id, inquiryId: result?.orderId });
      if (lead) reportLead({ productId: item.id, inquiryId: lead.inquiryId });
      message.textContent = lead
        ? 'Запит №' + lead.inquiryId + ' надіслано. Менеджер зв’яжеться з вами для уточнення ціни та постачання.'
        : 'Не отримали номер запиту. Перед повторним надсиланням зв’яжіться з нами для перевірки.';
      form.querySelectorAll('input, textarea, button:not(.inquiry-close)').forEach((control) => { control.disabled = true; });
    } catch (error) {
      message.textContent = error.message || 'Не вдалося надіслати запит. Спробуйте ще раз.';
      button.disabled = false;
    } finally {
      pending = false;
    }
  });
  dialog.showModal();
}
add = (id) => {
  const item = get(id);

  if (!item || !availability(item).orderable) return;
  if (document.getElementById('checkoutForm')?._submitting) return;

  const existing = cart.find(
    entry => Number(entry.productId) === Number(id)
  );

  const issue = quantityIssue(item, (existing?.quantity ?? 0) + 1);
  if (issue) return alert(issue);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      productId: Number(id),
      quantity: 1
    });
  }

  save();
  reportCommerce('add_to_cart',{items:commerceItems([{product:item,quantity:1}],salePrice)});
  renderCart();
};
renderCart = () => {
  document.getElementById('checkoutForm')?._renderSummary?.();
  const count=document.getElementById('cartCount'),root=document.getElementById('cartItems'),total=document.getElementById('cartTotal'),checkoutButton=document.getElementById('checkoutButton');
  const quantityTotal=cart.reduce((sum,e)=>sum+Number(e.quantity||1),0);
  if(count) {
    count.textContent=quantityTotal;
    count.removeAttribute('aria-busy');
  }
  if(!root)return;
  const items=cartRowsForDisplay(cart,get,availability);
  root.innerHTML=items.length?items.map(({product,quantity,index,issue})=>{
    if (!product) return `<div class="cart-item"><span role="alert">${issue}</span><button type="button" data-cart-remove="${index}">Видалити</button></div>`;
    const state=availability(product),src=imageUrl(product);return `
    <div class="cart-item cart-item-rich">
      <a class="cart-thumb" href="/product?id=${product.id}">${src?`<img ${previewAttributes(src,'card',catalogCardEscape,product.image)} alt="${catalogCardEscape(product.name)}" decoding="async">`:'<span>Фото</span>'}</a>
      <div class="cart-item-main"><a href="/product?id=${product.id}" class="cart-item-name">${catalogCardEscape(product.name)}</a><span class="cart-item-stock">${state.label}</span><div class="cart-qty"><button type="button" data-cart-minus="${index}" aria-label="Зменшити" ${quantity<=1?'disabled':''}>−</button><input type="number" min="1" max="99" value="${quantity}" data-cart-qty="${index}" aria-label="Кількість"><button type="button" data-cart-plus="${index}" aria-label="Збільшити">+</button></div>${issue?'<strong role="alert">'+issue+'</strong>':''}</div>
      <div class="cart-item-side"><strong>${productMoney(product,quantity)}</strong><small>${productMoney(product)}${hasProductPrice(salePrice(product))?' / шт.':''}</small><button type="button" class="cart-remove" data-cart-remove="${index}">Видалити</button></div>
    </div>`}).join(''):'<div class="cart-empty-state"><b>Кошик порожній</b><span>Додайте товари з каталогу</span><a href="catalog.html">Перейти до каталогу →</a></div>';
  const sum=items.reduce((acc,x)=>acc+(x.product?salePrice(x.product)*x.quantity:0),0);
  if(total)total.textContent=items.some(x=>x.issue)?'Перевірте кошик':money(sum);
  if(checkoutButton)checkoutButton.disabled=!items.length||items.some(x=>x.issue);
  const updateQty=(i,q)=>{
    if(!cart[i])return;
    const issue=changeQuantity(cart[i],items[i].product,Number(q));
    if(issue) alert(issue);
    else save();
    renderCart();
  };
  root.querySelectorAll('[data-cart-minus]').forEach(b=>b.onclick=()=>updateQty(Number(b.dataset.cartMinus),Number(cart[Number(b.dataset.cartMinus)]?.quantity||1)-1));
  root.querySelectorAll('[data-cart-plus]').forEach(b=>b.onclick=()=>updateQty(Number(b.dataset.cartPlus),Number(cart[Number(b.dataset.cartPlus)]?.quantity||1)+1));
  root.querySelectorAll('[data-cart-qty]').forEach(input=>input.onchange=()=>updateQty(Number(input.dataset.cartQty),input.value));
  root.querySelectorAll('[data-cart-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.cartRemove),1);save();renderCart()});
  let tools=root.parentElement?.querySelector('.cart-tools'); if(items.length&&!tools){tools=document.createElement('div');tools.className='cart-tools';tools.innerHTML='<button type="button" id="cartClear">Очистити кошик</button><a href="catalog.html">+ Продовжити покупки</a>';root.after(tools);tools.querySelector('#cartClear').onclick=()=>{cart.length=0;save();renderCart();tools.remove()}} else if(!items.length&&tools)tools.remove();
};
const cleanBrand = (value) => {
  let text=String(value??'').trim();
  try { if(/%u[0-9a-f]{4}|%[0-9a-f]{2}/i.test(text)) text=unescape(text); } catch {}
  try { if(/%[0-9a-f]{2}/i.test(text)) text=decodeURIComponent(text); } catch {}
  text=text.replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').replace(/%20/gi,' ').replace(/\s+/g,' ').trim();
  const suffixes=/\s+(monitors?|accessories|displays?|energy(?:\s*ups)?|gaming|mounts?|multimedia|screens?|tv)$/i;
  text=text.replace(suffixes,'').trim();
  return text;
};
// Дані постачальників іноді містять HTML-посилання або <br> замість звичайного
// тексту. У картці товару показуємо лише безпечний і читабельний вміст.
const specificationDisplayText = (value = '') => {
  let text = readableText(Array.isArray(value) ? value.join(', ') : value)
    .replace(/<br\s*\/?\s*>/gi, ' · ');
  const holder = document.createElement('div');
  holder.innerHTML = text;
  text = holder.textContent || holder.innerText || '';
  text = readableText(text).replace(/\s*·\s*(?:·\s*)+/g, ' · ');
  // У деяких XML у поле характеристики помилково потрапляє CSS або код віджета.
  if (hasSpecificationCode(text)) return '';
  return text;
};
const fillBrandSelect = (select, source) => {
  if(!select)return;
  const map=new Map();
  source.map(p=>cleanBrand(p.brand)).filter(Boolean).forEach(v=>{const key=v.toLocaleLowerCase('uk-UA');if(!map.has(key))map.set(key,v)});
  const brands=[...map.values()].sort((a,b)=>a.localeCompare(b,'uk'));
  select.replaceChildren(new Option('Усі бренди',''),...brands.map(v=>new Option(v,v)));
};
const catalogCardEscape = (value) => String(value ?? '').replace(/[&<>\"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]);
const productVariantsFor = (product) => products.filter((entry) => Number(entry.parentProductId) === Number(product?.id));
const variantDisplayLabel = (product) => {
  const supplied = readableText(product?.variantLabel);
  const sku = readableText(product?.sku);
  if (supplied && !/^(?:варіант|null|undefined|none)$/iu.test(supplied) && supplied.toLocaleLowerCase('uk-UA') !== sku.toLocaleLowerCase('uk-UA')) {
    return supplied
      .replace(/(\d)\s*GB\b/giu, '$1 ГБ')
      .replace(/(\d)\s*TB\b/giu, '$1 ТБ')
      .replace(/\s*[·•]\s*/gu, ' - ')
      .replace(/\s{2,}/gu, ' ')
      .trim();
  }
  const source = readableText(product?.name);
  const memory = source.match(/\b(\d{1,4})\s*(GB|TB|ГБ|ТБ)\b/iu);
  const color = source.match(/\b(Black|White|Blue|Silver|Gold|Green|Pink|Purple|Orange|Sage|Navy|Teal|Yellow|Natural|Titanium|чорн\w*|бі[л]?[а-яіїє]*|син\w*|сріб\w*|золот\w*|зелен\w*|рожев\w*|фіолет\w*)\b/iu);
  const parts = [];
  if (memory) parts.push(memory[1] + ' ' + memory[2].toUpperCase().replace('ГБ', 'ГБ').replace('ТБ', 'ТБ'));
  if (color) parts.push(color[1].replace(/^./u, (letter) => letter.toUpperCase()));
  return parts.join(' · ');
};
const preferredVariantFor = (product) => {
  const variants = productVariantsFor(product);
  return variants.find((entry) => availability(entry).orderable)
    || variants.find((entry) => availability(entry).inquiry)
    || variants[0]
    || product;
};
const hoverCards = window.matchMedia('(hover:hover)');
card = (product, position = -1) => {
  const variants = productVariantsFor(product);
  const displayProduct = variants.length ? preferredVariantFor(product) : product;
  const state = availability(displayProduct);
  const promotion = hasProductPrice(displayProduct.price)&&hasProductPrice(salePrice(displayProduct))?promotionFor(displayProduct):null;
  const name = catalogCardEscape(compactProductName(product.name, product.sku, product.brand));
  const brand = catalogCardEscape(product.brand || 'TECHNOROOM');
  const picturedProduct = product.image ? product : displayProduct;
  const source = imageUrl(picturedProduct);
  const inCatalog = Boolean(document.getElementById('catalogGrid'));
  const priority = inCatalog && position >= 0 && position < 2;
  const loading = priority ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" decoding="async"';
  const preview = source
    ? `<img ${previewAttributes(source,"card",catalogCardEscape,picturedProduct.image)} alt="${name}" ${loading} draggable="false">`
    : '<div class="product-placeholder"><span>Фото товару<br>з’явиться незабаром</span></div>';

  const currentPrice = salePrice(displayProduct);
  const promotionBadge = promotion ? '<span class="sale-badge">' + (promotion.discount_type === 'percent' ? '-' + Number(promotion.discount_value) + '%' : 'АКЦІЯ') + '</span>' : '';
  const variantsCount = variants.length;
  const variantsNote = variantsCount ? '<span class="product-variants-note">Варіантів: ' + variantsCount + '</span>' : '';
  const showPreview = hoverCards.matches || !inCatalog;
  const previewSpecs = showPreview ? displaySpecificationEntries(displayProduct)
    .slice(0, 4)
    .map(([key, value]) => '<li><span>' + catalogCardEscape(key) + '</span><b>' + catalogCardEscape(value) + '</b></li>')
    .join('') : '';
  const hoverAction = state.inquiry
    ? '<button type="button" class="product-card-hover-buy" data-inquiry="' + displayProduct.id + '">' + state.button + '</button>'
    : '<button type="button" class="product-card-hover-buy" data-add="' + displayProduct.id + '" ' + (state.orderable ? '' : 'disabled') + '>' + (state.orderable ? '🛒 Купити' : state.button) + '</button>';
  const hoverPreview = !showPreview ? '' : `<aside class="product-card-hover-preview" aria-label="Швидкий перегляд товару">
    <span class="product-card-hover-code">Код товару: ${catalogCardEscape(displayProduct.sku || product.sku || '—')}</span>
    <a class="product-card-hover-image" href="/product?id=${product.id}" aria-label="Переглянути ${name}">${preview}</a>
    <a class="product-card-hover-title" href="/product?id=${product.id}">${name}</a>
    <span class="product-card-hover-payment">▣ <span>Безпечна<br>оплата</span></span>
    <span class="product-card-hover-review">◯ &nbsp; залишити відгук</span>
    <span class="product-card-hover-bottom"><span>${promotion ? '<del>' + money(displayProduct.price) + '</del>' : ''}<b>${formatProductPrice(currentPrice,money)}</b></span>${hoverAction}</span>
    ${previewSpecs ? '<ul>' + previewSpecs + '</ul>' : ''}
  </aside>`;
  return `<article class="product product-card">
    ${promotionBadge}<a class="product-image ${product.type}" href="/product?id=${product.id}" aria-label="Відкрити товар ${name}">${preview}</a>
    <div class="product-card-content">
      <div class="product-card-meta"><span>${brand}</span><span class="availability">${state.label}</span></div>
      <h3><a href="/product?id=${product.id}">${name}</a></h3>${variantsNote}
      ${promotion ? '<div class="promotion-name">🏷 Акція: <b>' + catalogCardEscape(promotion.name || 'Спеціальна пропозиція') + '</b></div>' : ''}
      <div class="product-footer"><div>${promotion ? '<del class="old-price">' + money(displayProduct.price) + '</del>' : ''}<strong class="price">${formatProductPrice(currentPrice,money)}</strong></div>${state.inquiry ? '<button class="add-button" data-inquiry="' + displayProduct.id + '">' + state.button + '</button>' : '<button class="add-button" data-add="' + displayProduct.id + '" ' + (state.orderable ? '' : 'disabled') + '>' + state.button + '</button>'}</div>
      ${isProjectorProduct(product)?comparisonButton(product):''}
    </div>${hoverPreview}
  </article>`;
};
// Для проекційних екранів частина постачальників передає параметри лише в назві
// або описі. Витягуємо тільки однозначні значення й не змінюємо збережені дані.
const inferredScreenSpecifications = (product) => {
  if (product.type !== 'erc-display-06') return {};
  const source = readableText([product.name, product.description].filter(Boolean).join(' '));
  const result = {};
  const diagonal = source.match(/(?:^|\s)(\d{2,3}(?:[.,]\d+)?)\s*(?:["″]|дюйм(?:ів|и|а)?\b)/iu)?.[1];
  const format = source.match(/\b(1:1|4:3|16:9|16:10|21:9)\b/u)?.[1];
  const construction = source.match(/\b(настінн\w*|стельов\w*|підлогов\w*|на\s+тринозі|рамн\w*|рулонн\w*|натяжн\w*|переносн\w*)\b/iu)?.[1];
  const drive = source.match(/\b(моторизован\w*|ручн\w*)\b/iu)?.[1];
  if (diagonal) result['Діагональ'] = diagonal.replace(',', '.') + '″';
  if (format) result['Співвідношення сторін'] = format;
  if (construction) result['Тип екрану'] = construction;
  if (construction) result['Монтаж'] = construction;
  if (drive) result['Привід'] = /^моторизован/iu.test(drive) ? 'Моторизований' : 'Ручний';
  return result;
};
const isPhoneProduct = (product) => /(?:iphone|смартфон|smartphone|мобільн\w*\s+телефон)/iu.test(readableText([product.name, product.type, product.description].join(' ')));
const displaySpecificationEntries = (product) => {
  const stored = normalizeSpecificationEntries(product.specifications, {projector:isProjectorProduct(product)})
    .map(([key, value]) => [readableText(key), isProjectorProduct(product)&&key==='Роздільна здатність'?projectorResolutionLabel(specificationDisplayText(value)):specificationDisplayText(value)])
    .filter(([key, value]) => key && value);
  const projector = isProjectorProduct(product);
  const entries = stored.length ? (projector ? projectorDisplayEntries(stored, product.description) : isPrinterDevice(product) ? printerDisplayEntries(stored, product.description) : stored) : Object.entries(inferredScreenSpecifications(product));
  return orderSpecificationEntries(entries, {projector});
};

product = () => {
  const root=document.getElementById('productView'); if(!root)return;
  const item=get(new URLSearchParams(location.search).get('id'))||products[0]; if(!item)return;
  const state=availability(item);
  const safeName=catalogCardEscape(item.name), safeBrand=catalogCardEscape(item.brand||'TECHNOROOM');
  const specEntries=displaySpecificationEntries(item);
  const specs=specEntries.length?specEntries.map(([key,value])=>`<div><dt>${catalogCardEscape(key)}</dt><dd>${catalogCardEscape(Array.isArray(value)?value.join(', '):value)}</dd></div>`).join(''):`<div><dt>Характеристики</dt><dd>${catalogCardEscape(item.details||'Уточнюйте у менеджера')}</dd></div>`;
  const related=products.filter(p=>p.id!==item.id&&p.type===item.type).slice(0,4);
  root.innerHTML=`
    <section class="product-main-card">
      <div class="product-detail-visual ${item.type}">
        <div class="product-image ${item.type}">${image(item)}</div>
        <span class="product-photo-hint">Натисніть на фото, щоб збільшити</span>
      </div>
      <div class="product-detail-copy">
        <div class="product-brand-row"><span>${safeBrand}</span><span class="product-code">Код: ${item.id}</span></div>
        <h1>${safeName}</h1>
        <p class="product-description">${catalogCardEscape(item.description||'')}</p>
        <div class="product-status ${state.orderable?'ok':'no'}"><i></i>${state.label}</div>
        <strong class="detail-price">${money(salePrice(item))}</strong>
        <div class="detail-actions"><button class="button product-buy" data-add="${item.id}" ${state.orderable?'':'disabled'}>🛒 ${state.orderable?(item.availabilityStatus==='under_order'?'Замовити':'У кошик'):'Немає в наявності'}</button><a class="button product-back" href="catalog.html">← До каталогу</a></div>
        <div class="product-benefits"><div><b>✓ Швидка доставка</b><span>По всій Україні</span></div><div><b>◇ Гарантія</b><span>Офіційна техніка</span></div><div><b>↺ Підтримка</b><span>Допоможемо з вибором</span></div></div>
      </div>
    </section>
    <section class="product-info-card"><h2>Характеристики</h2><dl class="specs"><div><dt>Виробник</dt><dd>${safeBrand}</dd></div>${specs}</dl></section>
    ${related.length?`<section class="related-products"><div class="related-heading"><h2>Схожі товари</h2><a href="catalog.html?category=${encodeURIComponent(item.type)}">Переглянути всі →</a></div><div class="product-grid">${related.map(card).join('')}</div></section>`:''}`;
  bind(root);
};
checkout = () => {

  const form =
    document.getElementById('checkoutForm');

  if (!form) return;

  const root=document.getElementById('checkoutSummary');
  const submit=form.querySelector('button[type="submit"]');
  const reviewTotal=document.getElementById('checkoutReviewTotal');
  let subtotal=0;
  const updateDeliveryCost=()=>{
    const pickup=form.querySelector('[name="deliveryMethod"]:checked')?.value==='pickup';
    const note=pickup?'Самовивіз за домовленістю':subtotal>=FREE_DELIVERY_THRESHOLD
      ?'Безкоштовна доставка':'Доставка окремо за тарифами перевізника';
    for(const label of document.querySelectorAll('[data-delivery-cost]')) label.textContent=note;
  };
  const renderSummary=()=>{
    if(form._submitting)return;
    const items=cartRowsForDisplay(cart,get,availability);
    const blocked=items.some(x=>x.issue);
    submit.disabled=!items.length||blocked;
    const count=items.reduce((n,x)=>n+x.quantity,0);
    subtotal=blocked?0:items.reduce((sum,x)=>sum+salePrice(x.product)*x.quantity,0);
    const totalLabel=blocked?'Перевірте кошик':money(subtotal);
    reviewTotal.hidden=!items.length;
    reviewTotal.innerHTML=!items.length?'':blocked
      ?'<a href="#checkoutSummary">Перевірте товари в кошику ↑</a>'
      :`<span>Товари (${count})</span><strong>${totalLabel}</strong><small data-delivery-cost></small>`;
    root.innerHTML=items.length?items.map(({product,quantity,index,issue})=>{
      if(!product)return `<div class="checkout-item"><span role="alert">${issue}</span><button type="button" data-checkout-remove="${index}">Видалити</button></div>`;
      const src=imageUrl(product);return `<div class="checkout-item checkout-item-editable">
      <a class="checkout-item-thumb" href="/product?id=${product.id}">${src?`<img ${previewAttributes(src,'card',catalogCardEscape,product.image)} alt="${catalogCardEscape(product.name)}" decoding="async">`:'<span>Фото</span>'}</a>
      <div class="checkout-item-info"><a href="/product?id=${product.id}">${catalogCardEscape(product.name)}</a><small>${productMoney(product)}${hasProductPrice(salePrice(product))?' / шт.':''}</small><div class="checkout-mini-qty"><button type="button" data-checkout-minus="${index}" aria-label="Зменшити" ${quantity<=1?'disabled':''}>−</button><b>${quantity}</b><button type="button" data-checkout-plus="${index}" aria-label="Збільшити">+</button></div>${issue?'<strong role="alert">'+issue+'</strong>':''}</div>
      <div class="checkout-item-price"><strong>${productMoney(product,quantity)}</strong><button type="button" data-checkout-remove="${index}" aria-label="Видалити">✕</button></div>
    </div>`}).join('')+`<div class="checkout-total"><span>Товари (${count})</span><strong>${totalLabel}</strong></div>${blocked?'':'<p class="checkout-delivery-cost" data-delivery-cost></p>'}`:'<div class="checkout-empty"><b>Кошик порожній</b><a href="catalog.html">Перейти до каталогу →</a></div>';
    updateDeliveryCost();
    root.removeAttribute('aria-busy');
    const setQty=(i,q)=>{
      if(!cart[i]||form._submitting)return;
      const issue=changeQuantity(cart[i],items[i].product,q);
      if(issue)return alert(issue);
      save();
      renderCart();
    };
    root.querySelectorAll('[data-checkout-minus]').forEach(b=>b.onclick=()=>setQty(+b.dataset.checkoutMinus,Number(cart[+b.dataset.checkoutMinus].quantity||1)-1));
    root.querySelectorAll('[data-checkout-plus]').forEach(b=>b.onclick=()=>setQty(+b.dataset.checkoutPlus,Number(cart[+b.dataset.checkoutPlus].quantity||1)+1));
    root.querySelectorAll('[data-checkout-remove]').forEach(b=>b.onclick=()=>{if(!form._submitting){cart.splice(+b.dataset.checkoutRemove,1);save();renderCart()}});
  };
  form._renderSummary=renderSummary;
  renderSummary();
  const trackCheckoutStart=()=>{
    const rows=cartRowsForDisplay(cart,get,availability);
    if(rows.length&&rows.every(row=>!row.issue))reportCommerce('begin_checkout',{items:commerceItems(rows,salePrice)});
  };
  trackCheckoutStart();
  // Hydration may call checkout again; retain only the newest callback.
  if(form._analyticsCheckoutReady)document.removeEventListener(ANALYTICS_READY,form._analyticsCheckoutReady);
  form._analyticsCheckoutReady=trackCheckoutStart;
  document.addEventListener(ANALYTICS_READY,trackCheckoutStart);

  const deliveryRadios=form.querySelectorAll('[name="deliveryMethod"]'), addressLabel=document.getElementById('deliveryAddressLabel'), companyToggle=document.getElementById('companyOrder'), companyFields=document.getElementById('companyFields');

  const phone=form.querySelector('[name="phone"]'), deliveryHelp=document.getElementById('deliveryHelp');
  if(phone) {
    const validatePhone=()=>phone.setCustomValidity(validCheckoutPhone(phone.value)?'':'Вкажіть повний номер телефону: +380 та 9 цифр.');
    phone.addEventListener('input',()=>{phone.value=formatCheckoutPhone(phone.value);validatePhone();});
    validatePhone();
  }
  const updateDelivery=()=>{const method=form.querySelector('[name="deliveryMethod"]:checked')?.value; const input=addressLabel?.querySelector('input'); if(!addressLabel||!input)return; if(method==='nova_poshta'){addressLabel.firstChild.textContent='Відділення / поштомат *';input.placeholder='№ відділення або поштомату';input.required=true;if(deliveryHelp)deliveryHelp.textContent='Вкажіть номер відділення або поштомату Нової пошти.'}else if(method==='courier'){addressLabel.firstChild.textContent='Адреса доставки *';input.placeholder='Вулиця, будинок, квартира';input.required=true;if(deliveryHelp)deliveryHelp.textContent='Вкажіть повну адресу для кур’єрської доставки.'}else{addressLabel.firstChild.textContent='Деталі самовивозу';input.placeholder='Необов’язково';input.required=false;if(deliveryHelp)deliveryHelp.textContent='Менеджер погодить місце та час самовивозу після замовлення.'}};
  deliveryRadios.forEach(r=>r.onchange=()=>{updateDelivery();updateDeliveryCost();}); updateDelivery();
  if(companyToggle)companyToggle.onchange=()=>{companyFields.hidden=!companyToggle.checked;companyFields.querySelectorAll('input').forEach(i=>i.required=companyToggle.checked)};
  const unavailablePayment=form.querySelector('[name="paymentMethod"][value="card"]');
  if(unavailablePayment){unavailablePayment.disabled=true;unavailablePayment.checked=false;}
  if(!form.querySelector('[name="paymentMethod"]:checked:not(:disabled)')){
    const fallback=form.querySelector('[name="paymentMethod"][value="cod"]');if(fallback)fallback.checked=true;
  }
  const paymentLabels={cod:'При отриманні',invoice:'За рахунком'},deliveryLabels={nova_poshta:'Нова пошта',courier:'Кур’єр',pickup:'Самовивіз'},paymentNote=document.getElementById('paymentNote');
  const updateReview=()=>{const name=[form.elements.name?.value,form.elements.lastName?.value].filter(Boolean).join(' ')||'Заповніть контактні дані';const dm=form.querySelector('[name="deliveryMethod"]:checked')?.value,pm=form.querySelector('[name="paymentMethod"]:checked')?.value;const city=form.elements.city?.value.trim(),address=form.elements.address?.value.trim();document.getElementById('reviewCustomer').textContent=name+(form.elements.phone?.value?' · '+form.elements.phone.value:'');document.getElementById('reviewDelivery').textContent=[deliveryLabels[dm],city,address].filter(Boolean).join(' · ')||'Оберіть спосіб доставки';document.getElementById('reviewPayment').textContent=paymentLabels[pm]||'—';if(paymentNote){const notes={cod:['Оплата при отриманні','Сплатите замовлення після огляду товару.'],invoice:['Оплата за рахунком','Менеджер перевірить реквізити та надішле рахунок.'],card:['Оплата карткою онлайн','Онлайн-оплату підключимо після інтеграції платіжного сервісу.']};const n=notes[pm]||notes.cod;paymentNote.innerHTML='<b>'+n[0]+'</b><span>'+n[1]+'</span>'}};
  form.querySelectorAll('input,textarea').forEach(el=>{el.addEventListener('input',updateReview);el.addEventListener('change',updateReview)});updateReview();

  form.onsubmit = async (event) => {

    event.preventDefault();

    if(form._submitting)return;
    const currentItems=cartRowsForDisplay(cart,get,availability);
    if (!currentItems.length) return alert('Кошик порожній.');
    const invalid=currentItems.find(item=>item.issue);
    if(invalid)return alert(invalid.issue);
    const analyticsItems=commerceItems(currentItems,salePrice);

    const data =
      Object.fromEntries(
        new FormData(form)
      );

    if(data.paymentMethod==='card')return alert('Онлайн-оплата тимчасово недоступна. Оберіть оплату при отриманні або за рахунком.');

    const button =
      form.querySelector('button[type="submit"]');

    form._submitting=true;
    button.disabled = true;

    try {

      const response =
        await fetch('/api/orders', {

          method: 'POST',

          headers: {
            'Content-Type':
              'application/json'
          },

          body: JSON.stringify({

            customer: {
              name: data.name,
              lastName: data.lastName,
              phone: data.phone,
              email: data.email || null,
              newsletter: Boolean(data.newsletter)
            },

            delivery: {
              method: data.deliveryMethod,
              city: data.city,
              address: data.address,
              comment: data.comment
            },
            payment: { method: data.paymentMethod },
            consent: Boolean(data.consent),
            company: data.companyOrder ? { name: data.companyName, code: data.companyCode, contact: data.companyContact, invoiceEmail: data.invoiceEmail } : null,

            items: cart.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              expectedUnitPrice: salePrice(get(Number(item.productId)))
            }))

          })

        });

      if (!response.ok) {
        const result=await response.json().catch(()=>({}));
        if (result.code==='STOCK_CHANGED') {
          const row=currentItems.find(x=>Number(x.product.id)===Number(result.productId));
          if(row) throw new Error(row.product.name + ' — ' + result.error);
        }
        throw new Error(result.error||'Не вдалося створити замовлення. Спробуйте ще раз.');
      }

      const savedOrder=await response.json().catch(()=>({}));
      reportCommerce('purchase',{orderId:savedOrder.orderId,items:analyticsItems});

      localStorage.removeItem(
        'technoroom-cart'
      );

      cart.length = 0;

      renderCart();

      document.getElementById(
        'checkoutNotice'
      ).hidden = false;

      button.textContent =
        'Замовлення прийнято';
      form.querySelectorAll('input,textarea,button').forEach(el=>el.disabled=true);
      document.getElementById('checkoutNotice').hidden=false;
      document.getElementById('checkoutNotice').scrollIntoView({behavior:'smooth',block:'center'});

    } catch (error) {

      form._submitting=false;
      button.disabled = false;
      alert(error.message || 'Не вдалося створити замовлення. Спробуйте ще раз.');

    }

  };

};
// Категорії визначаються за прив’язкою товару, а не за словами в описі.
categoryMatch = function (product, category) {
  const categoryTree = { projector: ['projector', 'laser-proj'] };
  return (categoryTree[category] || [category]).includes(product.type);
};


/* Галерея зображень у картці товару. */
const productGalleryStyle = document.createElement('style');
productGalleryStyle.textContent =   '.product-gallery-thumbs{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.product-gallery-thumb{width:76px;height:64px;padding:3px;border:1px solid var(--line);background:#fff;cursor:pointer}.product-gallery-thumb.is-active{outline:2px solid var(--acid);outline-offset:2px}.product-gallery-thumb img{display:block;width:100%;height:100%;object-fit:contain}';
document.head.append(productGalleryStyle);

let galleryByProductId = new Map();
const galleryEntriesFor = (item) => {
  const row = galleryByProductId.get(Number(item.id));
  const primary = row?.image_path || item.image;
  const extra = Array.isArray(row?.image_paths) ? row.image_paths : (Array.isArray(item.imagePaths) ? item.imagePaths : []);
  return [...new Set([primary, ...extra].filter(Boolean))];
};
const galleryImageUrl = (item, path) => {
  if (!path) return '';
  if (path === item.image) return imageUrl(item);
  return String(path).startsWith('http')
    ? path
    : supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
};

product = function () {
  const root = document.getElementById('productView');
  if (!root) return;
  const id = Number(new URLSearchParams(location.search).get('id'));
  const item = products.find((entry) => entry.id === id);
  if (!item) {
    root.innerHTML = '<p>Товар не знайдено.</p>';
    return;
  }
  const paths = galleryEntriesFor(item);
  const renderProductGallery = (activePath = paths[0]) => {
    const source = galleryImageUrl(item, activePath);
    const thumbs = paths.length > 1
      ? '<div class="product-gallery-thumbs" aria-label="Інші фото товару">' + paths.map((path, index) =>           '<button class="product-gallery-thumb ' + (path === activePath ? 'is-active' : '') + '" type="button" data-gallery-path="' + encodeURIComponent(path) + '" aria-label="Фото ' + (index + 1) + '">' +             '<img ' + previewAttributes(galleryImageUrl(item, path),'thumbnail',catalogCardEscape) + ' loading="lazy" decoding="async" alt="' + item.name + ' — фото ' + (index + 1) + '" draggable="false">' +           '</button>').join('') + '</div>'
      : '';
    root.innerHTML =       '<div class="product-detail-visual ' + item.type + '"><div class="product-image ' + item.type + '">' + (source ? '<img src="' + source + '" alt="' + item.name + '" draggable="false">' : '') + '</div>' + thumbs + '</div>' +       '<div class="product-detail-copy"><p class="eyebrow">' + item.brand + '</p><h1>' + item.name + '</h1><p class="product-detail-description">' + item.description + '</p><p class="stock ' + (item.inStock ? '' : 'out') + '">' + (item.inStock ? 'В наявності' : 'Під замовлення') + '</p><p class="product-price">' + money(salePrice(item)) + '</p><div class="product-actions"><button class="btn btn-primary" data-add="' + item.id + '">Додати в кошик</button><a class="btn btn-outline" href="catalog.html">До каталогу</a></div><dl class="specs">' + Object.entries(item.specs || {}).map(([key, value]) => '<div><dt>' + key + '</dt><dd>' + value + '</dd></div>').join('') + '</dl></div>';
    bind(root);
    root.querySelectorAll('[data-gallery-path]').forEach((button) => {
      button.addEventListener('click', () => renderProductGallery(decodeURIComponent(button.dataset.galleryPath)));
    });
  };
  renderProductGallery();
};

const productVariantsStyle = document.createElement('style');
productVariantsStyle.textContent = '.product-variants{margin:18px 0 0}.product-variants>b{display:block;margin-bottom:8px;color:#334e68;font-size:12px}.product-variants>div{display:flex;flex-wrap:wrap;gap:8px}.product-variant{border:1px solid #cfd9e6;border-radius:7px;padding:9px 11px;background:#fff;color:#29425c;font-size:12px;font-weight:800}.product-variant:hover{border-color:#0875e9}.product-variant.is-selected{border-color:#0875e9;background:#eaf4ff;color:#075fbe}.product-variants-note{display:inline-block;margin:0 0 9px;color:#526b86;font-size:11px;font-weight:700}@media(max-width:560px){.product-variant{padding:8px 10px}}';
document.head.append(productVariantsStyle);

/* Сумісна версія галереї з актуальними статусами та характеристиками. */
product = function () {
  const root = document.getElementById('productView');
  if (!root) return;
  if (!productsLoaded) {
    if(root.dataset.serverRendered!=='true')root.innerHTML = '<p class="empty-cart">Завантажуємо товар…</p>';
    return;
  }
  const query = new URLSearchParams(location.search);
  const requestedId = Number(query.get('id'));
  const requestedItem = requestedId ? get(requestedId) : products[0];
  const selection = selectProductForPage(requestedItem,products,query.get('variant'));
  const baseItem = selection?.base, variants = selection?.variants || [], item = selection?.item;
  if(productLoadFailed && root.dataset.serverRendered==='true')return;
  if (!item) {
    root.innerHTML = productsLoaded
      ? '<div class="empty-cart"><b>Товар не знайдено або його приховано.</b><br><a href="catalog.html">Повернутися до каталогу →</a></div>'
      : '<p class="empty-cart">Завантажуємо товар…</p>';
    return;
  }
  updateProductSeo(document,productSeoDetails({base:baseItem,item,storageOrigin:window.TECHNOROOM_SUPABASE.url,promotions:activePromotions,promotionLinks:promotionProductIds}));
  let catalogReturnUrl = 'catalog.html';
  try {
    const savedCatalog = sessionStorage.getItem('technoroom-last-catalog-url');
    catalogReturnUrl = safeCatalogReturnUrl(savedCatalog);
  } catch {}
  const state = availability(item);
  const paths = galleryEntriesFor(item);
  const safe = (value) => catalogCardEscape(specificationDisplayText(value));
  const titleItem = variants.length ? baseItem : item;
  const safeName = safe(compactProductName(titleItem.name, titleItem.sku));
  const safeBrand = safe(titleItem.brand || item.brand || 'TECHNOROOM');
  const specEntries = displaySpecificationEntries(item);
  const hasDescription = articleHasContent(item.descriptionContent||item.description);
  const highlights = renderProductHighlights(specEntries,{projector:isProjectorProduct(item),printer:isPrinterDevice(item),screen:!isProjectorProduct(item)&&(/екран|screen/iu.test(item.type||'')||item.type==='erc-display-06')});
  const specGroups = groupProductSpecifications([['Виробник',titleItem.brand || item.brand || 'TECHNOROOM'],...specEntries],{projector:isProjectorProduct(item),printer:isPrinterDevice(item)});
  const specs = renderProductSpecificationGroups(specGroups,{projector:isProjectorProduct(item)});
  const specCount = specGroups.reduce((count,group)=>count+group.entries.length,0);
  const variantChoices = [];
  const labels = new Map();
  variants.forEach((entry) => {
    const label = variantDisplayLabel(entry);
    if (!label) return;
    const key = label.toLocaleLowerCase('uk-UA');
    const current = labels.get(key);
    if (!current || (availability(entry).orderable && !availability(current.entry).orderable)) labels.set(key, { entry, label });
  });
  labels.forEach((choice) => variantChoices.push(choice));
  const variantMarkup = variantChoices.length ? '<div class="product-variants"><b>Оберіть варіант</b><div>'+variantChoices.map(({entry,label}) => '<a class="product-variant'+(Number(entry.id) === Number(item.id) ? ' is-selected' : '')+'" href="/product?id='+baseItem.id+'&variant='+entry.id+'">'+safe(label)+'</a>').join('')+'</div></div>' : '';
  const related = products.filter((product) => !product.parentProductId && product.id !== baseItem.id && product.type === item.type).slice(0, 4);
  const renderProductGallery = (activePath = paths[0]) => {
    const source = galleryImageUrl(item, activePath);
    const thumbs = paths.length > 1
      ? '<div class="product-gallery-thumbs" aria-label="Інші фото товару">' + paths.map((path, index) => '<button class="product-gallery-thumb ' + (path === activePath ? 'is-active' : '') + '" type="button" data-gallery-path="' + encodeURIComponent(path) + '" aria-label="Фото ' + (index + 1) + '"><img ' + previewAttributes(galleryImageUrl(item, path),'thumbnail',catalogCardEscape) + ' loading="lazy" decoding="async" alt="' + safeName + ' — фото ' + (index + 1) + '" draggable="false"></button>').join('') + '</div>'
      : '';
    root.innerHTML = '<section class="product-showcase">'
      + '<div class="product-gallery-panel"><div class="product-detail-visual ' + safe(item.type) + '"><div class="product-image ' + safe(item.type) + '">' + (source ? '<img src="' + source + '" alt="' + safeName + '" draggable="false">' : '<div class="product-placeholder"><span>Фото товару<br>з’явиться незабаром</span></div>') + '</div><span class="product-photo-hint">Натисніть на фото, щоб збільшити</span></div>' + thumbs + '</div>'
      + '<div class="product-overview"><div class="product-topline"><span class="product-category-path"><a href="catalog.html?category=' + encodeURIComponent(item.type || '') + '" class="product-category-link">Каталог</a></span><span class="product-code">SKU: ' + safe(item.sku || '—') + ' · Код: ' + item.id + '</span></div>'
      + '<p class="product-brand">' + safeBrand + '</p><h1>' + safeName + '</h1>' + variantMarkup
      + '<div class="product-buy-card"><div class="product-availability ' + (state.orderable || state.inquiry ? 'is-available' : 'is-unavailable') + '"><i></i><span>' + state.label + '</span></div>'
      + '<strong class="detail-price">' + productMoney(item) + '</strong>' + (hasProductPrice(salePrice(item))?'<p class="product-price-note">Ціна вказана за 1 одиницю товару</p>':'')
      + '<div class="detail-actions">' + (state.inquiry ? '<button class="button product-buy" data-inquiry="' + item.id + '">' + state.button + '</button>' : '<button class="button product-buy" data-add="' + item.id + '" ' + (state.orderable ? '' : 'disabled') + '>' + (state.orderable ? 'Додати в кошик' : 'Немає в наявності') + '</button>') + '<a class="button product-back" href="' + catalogCardEscape(catalogReturnUrl) + '">До каталогу</a></div>'
      + (isProjectorProduct(item)?comparisonButton(item):'')
      + highlights
      + '<div class="product-service-grid"><div><b>Доставка</b><span>Підберемо зручний спосіб</span></div><div><b>Гарантія</b><span>Офіційна техніка</span></div><div><b>Консультація</b><span>Допоможемо з вибором</span></div></div></div></div></section>'
      + productSectionNavigation(hasDescription)
      + '<section class="product-content-grid">' + (hasDescription ? '<article class="product-description-card" id="product-description" tabindex="-1" aria-labelledby="product-description-title"><p class="section-kicker">Про товар</p><h2 id="product-description-title">Опис</h2><div class="product-description-rich">' + renderArticleContent(item.descriptionContent||item.description) + '</div></article>' : '') + '<article class="product-specs-card" id="product-specifications" tabindex="-1" aria-labelledby="product-specifications-title"><div class="product-section-heading"><div><p class="section-kicker">Технічні дані</p><h2 id="product-specifications-title">Характеристики</h2></div><span>' + specificationCountLabel(specCount) + '</span></div>' + specs + (specEntries.length ? '' : '<p class="product-specification-notice">Повні характеристики уточнюйте у менеджера.</p>') + '</article></section>'
      + productServiceSections()
      + icecatImageCredit(paths)
      + renderProductCompatibility(item, products, card)
      + (related.length ? '<section class="related-products"><div class="related-heading"><div><p class="section-kicker">Добірка</p><h2>Схожі товари</h2></div><a href="catalog.html?category=' + encodeURIComponent(item.type || '') + '">Переглянути всі →</a></div><div class="product-grid">' + related.map(card).join('') + '</div></section>' : '');
    bind(root);
    root.querySelectorAll('[data-gallery-path]').forEach((button) => button.addEventListener('click', () => renderProductGallery(decodeURIComponent(button.dataset.galleryPath))));
    mountProductPageLayout(root);
  };
  renderProductGallery();
  updateProductCategoryPath(titleItem);
};


// Product gallery lightbox navigation
const productGalleryLightboxStyle = document.createElement('style');
productGalleryLightboxStyle.textContent = '.image-lightbox .lightbox-close{top:20px;right:24px}.image-lightbox .lightbox-prev,.image-lightbox .lightbox-next{top:50%;right:auto;transform:translateY(-50%);width:52px;height:52px;font-size:32px}.image-lightbox .lightbox-prev{left:24px}.image-lightbox .lightbox-next{right:24px}.image-lightbox .lightbox-counter{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);margin:0;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.92);color:#0b2723;font:600 14px/1.2 Arial,sans-serif}.image-lightbox .lightbox-prev[disabled],.image-lightbox .lightbox-next[disabled]{opacity:.38;cursor:default}@media(max-width:640px){.image-lightbox{padding:16px}.image-lightbox .lightbox-prev{left:10px}.image-lightbox .lightbox-next{right:10px}.image-lightbox .lightbox-prev,.image-lightbox .lightbox-next{width:44px;height:44px}}';
document.head.append(productGalleryLightboxStyle);

const productGalleryLightbox = { sources: [], index: 0, alt: '' };
lightbox.innerHTML = '<button type="button" class="lightbox-close" aria-label="Закрити фото">×</button><button type="button" class="lightbox-prev" aria-label="Попереднє фото">←</button><img alt="Збільшене фото товару"><button type="button" class="lightbox-next" aria-label="Наступне фото">→</button><p class="lightbox-counter" aria-live="polite"></p>';
const renderProductGalleryLightbox = () => {
  const image = lightbox.querySelector('img');
  const total = productGalleryLightbox.sources.length;
  if (!total) return;
  productGalleryLightbox.index = (productGalleryLightbox.index + total) % total;
  image.src = productGalleryLightbox.sources[productGalleryLightbox.index];
  image.alt = productGalleryLightbox.alt || 'Збільшене фото товару';
  lightbox.querySelector('.lightbox-counter').textContent = total > 1 ? String(productGalleryLightbox.index + 1) + ' / ' + String(total) : '';
  lightbox.querySelector('.lightbox-prev').disabled = total < 2;
  lightbox.querySelector('.lightbox-next').disabled = total < 2;
};
const openProductGalleryLightbox = (sources, index, alt) => {
  productGalleryLightbox.sources = sources.filter(Boolean);
  productGalleryLightbox.index = Math.max(0, index || 0);
  productGalleryLightbox.alt = alt;
  renderProductGalleryLightbox();
  lightbox.hidden = false;
};
const closeProductGalleryLightbox = () => {
  lightbox.hidden = true;
  lightbox.querySelector('img').removeAttribute('src');
};
const changeProductGalleryLightbox = (step) => {
  if (productGalleryLightbox.sources.length < 2) return;
  productGalleryLightbox.index += step;
  renderProductGalleryLightbox();
};
lightbox.addEventListener('click', (event) => {
  const control = event.target.closest('.lightbox-close,.lightbox-prev,.lightbox-next');
  if (!control) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (control.classList.contains('lightbox-close')) closeProductGalleryLightbox();
  if (control.classList.contains('lightbox-prev')) changeProductGalleryLightbox(-1);
  if (control.classList.contains('lightbox-next')) changeProductGalleryLightbox(1);
}, true);
document.addEventListener('keydown', (event) => {
  if (lightbox.hidden) return;
  if (event.key === 'ArrowLeft') changeProductGalleryLightbox(-1);
  if (event.key === 'ArrowRight') changeProductGalleryLightbox(1);
});
document.addEventListener('click', (event) => {
  const image = event.target.closest('.product-detail-visual .product-image img');
  if (!image) return;
  const product = get(new URLSearchParams(location.search).get('id'));
  const paths = product ? galleryEntriesFor(product) : [];
  const sources = paths.map((path) => galleryImageUrl(product, path));
  if (!sources.length) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const selected = sources.findIndex((source) => source === (image.currentSrc || image.src));
  openProductGalleryLightbox(sources, selected < 0 ? 0 : selected, product.name);
}, true);


// Добірки товарів: популярне та нещодавно переглянуте у цьому браузері.
const storefrontRecommendationStyles = document.createElement('style');
storefrontRecommendationStyles.textContent = '.storefront-recommendations{max-width:1240px;margin:72px auto 0;padding:0 24px 72px}.storefront-recommendation-section{border-top:1px solid #d8ddd7;padding-top:28px;margin-top:48px}.storefront-recommendation-heading{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:22px}.storefront-recommendation-heading h2{margin:0;font-size:clamp(28px,3vw,44px);line-height:1;color:#102b28}.storefront-recommendation-heading p{margin:0;color:#647470;max-width:420px;text-align:right}.storefront-recommendation-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.storefront-recommendation-card{display:flex;flex-direction:column;min-width:0;background:#fff;border:1px solid #e1e5df;transition:transform .2s ease,box-shadow .2s ease}.storefront-recommendation-card:hover{transform:translateY(-4px);box-shadow:0 12px 28px rgba(16,43,40,.12)}.storefront-recommendation-image{display:grid;place-items:center;height:210px;padding:18px;background:#f1f3ed;overflow:hidden}.storefront-recommendation-image img{width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none}.storefront-recommendation-image span{color:#71807b;font-size:14px;text-align:center}.storefront-recommendation-content{padding:18px}.storefront-recommendation-brand{margin:0 0 8px;color:#72817d;font-size:12px;text-transform:uppercase;letter-spacing:.08em}.storefront-recommendation-name{display:inline-block;margin:0 0 16px;color:#102b28;font-size:19px;line-height:1.15;font-weight:700;text-decoration:none}.storefront-recommendation-name:hover{text-decoration:underline}.storefront-recommendation-meta{display:flex;align-items:center;justify-content:space-between;gap:10px}.storefront-recommendation-price{color:#102b28;font-size:20px;font-weight:700}.storefront-recommendation-stock{color:#718e16;font-size:13px;font-weight:700}.storefront-recommendation-empty{margin:0;padding:22px;background:#f1f3ed;color:#61716c}@media(max-width:900px){.storefront-recommendation-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.storefront-recommendations{padding:0 16px 48px;margin-top:48px}.storefront-recommendation-heading{align-items:start;flex-direction:column}.storefront-recommendation-heading p{text-align:left}.storefront-recommendation-grid{grid-template-columns:1fr}.storefront-recommendation-image{height:230px}}';
document.head.append(storefrontRecommendationStyles);

const recommendationEscape = value => String(value ?? '').replace(/[&<>\"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' })[char]);
const recentlyViewedKey = 'technoroom-recently-viewed';
// null denotes a page without catalog filters. An empty selection must stay empty.
let catalogRecommendationPool = null;
let checkoutSuggestionsPending = false;
const readRecentlyViewed = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(recentlyViewedKey) || '[]');
    return Array.isArray(saved) ? saved.map(Number).filter(Number.isFinite) : [];
  } catch (_) {
    return [];
  }
};
const saveRecentlyViewed = ids => {
  try { localStorage.setItem(recentlyViewedKey, JSON.stringify(ids.slice(0, 8))); } catch (_) {}
};
const currentStoreProductId = () => Number(new URLSearchParams(location.search).get('id')) || null;
const rememberCurrentProduct = () => {
  const id = currentStoreProductId();
  if (!productsLoaded || !id || !get(id)) return false;
  saveRecentlyViewed([id, ...readRecentlyViewed().filter(savedId => savedId !== id)]);
  return true;
};
const recommendationImage = product => {
  const source = imageUrl(product);
  return source
    ? '<img ' + previewAttributes(source,'card',recommendationEscape,product.image) + ' alt="' + recommendationEscape(product.name) + '" loading="lazy" decoding="async" fetchpriority="low" draggable="false">'
    : '<span>Фото товару<br>з’явиться незабаром</span>';
};
const recommendationCard = product => {
  const id = Number(product.id);
  const name = recommendationEscape(product.name);
  const brand = recommendationEscape(product.brand || 'TECHNOROOM');
  const availabilityLabel = availability(product).label;
  return '<article class="storefront-recommendation-card">'
    + '<a class="storefront-recommendation-image" href="/product?id=' + id + '" aria-label="Відкрити ' + name + '">' + recommendationImage(product) + '</a>'
    + '<div class="storefront-recommendation-content">'
    + '<p class="storefront-recommendation-brand">' + brand + '</p>'
    + '<a class="storefront-recommendation-name" href="/product?id=' + id + '">' + name + '</a>'
    + '<div class="storefront-recommendation-meta"><span class="storefront-recommendation-price">' + productMoney(product) + '</span><span class="storefront-recommendation-stock">' + availabilityLabel + '</span></div>'
    + '</div></article>';
};
const renderStorefrontRecommendations = () => {
  const main = document.querySelector('main');
  if (!main) return;
  let root = document.querySelector('#storefront-recommendations');
  if(!productsLoaded||!products.length){root?.remove();return;}
  if (!root) {
    root = document.createElement('section');
    root.id = 'storefront-recommendations';
    root.className = 'storefront-recommendations';
    main.append(root);
  }
  const currentId = currentStoreProductId();
  const allowedCategories=!isProductPage&&catalogProductScope!=='all'?storefrontCategoryBranch(catalogProductScope):null;
  const recommended = recommendedProducts(catalogRecommendationPool ?? products,{currentId,allowedCategories});
  // Поточний товар теж показуємо: він щойно переглянутий і це дає
  // зрозумілий результат вже під час першого відкриття картки.
  const recent = readRecentlyViewed().map(id => get(id)).filter(Boolean).slice(0, 4);
  root.innerHTML = (recommended.length?'<section class="storefront-recommendation-section">'
    + '<div class="storefront-recommendation-heading"><h2>Рекомендуємо</h2><p>' + (catalogRecommendationPool ? 'Інші товари в наявності за вашими фільтрами.' : 'Доступні товари з каталогу, які можуть вас зацікавити.') + '</p></div>'
    + '<div class="storefront-recommendation-grid">' + recommended.map(recommendationCard).join('') + '</div></section>':'')
    + '<section class="storefront-recommendation-section">'
    + '<div class="storefront-recommendation-heading"><h2>Нещодавно переглянуті</h2><p>Зберігаємо цю добірку лише у вашому браузері — щоб швидко повернутися до товарів.</p></div>'
    + (recent.length ? '<div class="storefront-recommendation-grid">' + recent.map(recommendationCard).join('') + '</div>' : '<p class="storefront-recommendation-empty">Перегляньте будь-який товар — він одразу з’явиться у цій добірці.</p>')
    + '</section>';
};

function refreshStorefrontRecommendations(){
  if(!productsLoaded||checkoutSuggestionsPending)return;
  rememberCurrentProduct();
  renderStorefrontRecommendations();
}
document.addEventListener('technoroom:catalog-ready',refreshStorefrontRecommendations);


/* Каталог будується за реальним деревом категорій, а не за статичним списком у розмітці. */
let storefrontCategories = [];
let storefrontTree = createCategoryTree();
let storefrontCategoriesRequest = null;
const loadStorefrontCategories = async () => {
  if (storefrontCategoriesRequest) return storefrontCategoriesRequest;
  storefrontCategoriesRequest = supabase
    .from('categories')
    .select('id,name,slug,parent_id,sort_order,image_path,is_active')
    .order('sort_order')
    .order('name')
    .then(({ data, error }) => {
      storefrontCategories = error ? [] : visibleCategoryRows(data || []).map((category) => ({ ...category, name: readableText(category.name) }));
      storefrontTree = createCategoryTree(storefrontCategories);
      return storefrontCategories;
    })
    .catch(() => []);
  return storefrontCategoriesRequest;
};

attachStoreSearch(document.getElementById('homeSearch'), document.getElementById('homeSearchGo'), {
    products:()=>products, escape:escapeHtml, image:imageUrl, price:money, availability, text:readableText,
    categories:()=>storefrontCategories, lookup:lookupStoreSearch,
  });

// Start navigation independently of products, promotions and cart hydration.
mountMegaCatalog()
  .catch(error => console.warn('Не вдалося підготувати меню категорій', error))
  .finally(() => {
    const toggle = document.getElementById('catalogMenuToggle') || document.getElementById('homeCatalogToggle');
    toggle?.dispatchEvent(new Event('catalog-initialized'));
  });

const storefrontCategoryBranch = slug => catalogCategoryScope(storefrontTree,slug);

const storefrontCategoryMatches = (product, slug) => storefrontCategoryBranch(slug).has(product.type);

// На картці показуємо повний шлях товару, а не лише загальне слово «Каталог».
// Дані беруться з єдиного дерева категорій, тому перейменування в адмінці
// автоматично відображається і тут.
const updateProductCategoryPath = async (product) => {
  const crumbs=document.querySelector('.breadcrumbs');
  const name=compactProductName(product?.name,product?.sku,product?.brand);
  if(crumbs)crumbs.innerHTML=productBreadcrumbMarkup([],name);
  const categories=await loadStorefrontCategories();
  const leaf=categories.find(category=>category.slug===product?.type);
  const path=leaf?storefrontTree.path(leaf.slug):[];
  if(crumbs)crumbs.innerHTML=productBreadcrumbMarkup(path,name);
  const categoryPath=document.querySelector('.product-category-path');
  if(categoryPath)categoryPath.innerHTML=path.map(category=>'<a href="/catalog?category='+encodeURIComponent(category.slug)+'">'+escapeHtml(category.name)+'</a>').join('<span aria-hidden="true"> › </span>');
};

const storefrontCategoryStyle = document.createElement('style');
storefrontCategoryStyle.textContent = '.catalog-taxonomy{margin:0 0 16px}.catalog-taxonomy__root{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left}.catalog-taxonomy__root b,.catalog-taxonomy__child b{color:#6d8c00;font-size:11px}.catalog-taxonomy__root.is-selected{color:#587900}.catalog-taxonomy__group{margin:0 0 3px}.catalog-taxonomy__root-row{display:grid;grid-template-columns:minmax(0,1fr) 32px;align-items:stretch}.catalog-taxonomy__toggle{border:0;border-left:1px solid #e3e8e5;background:transparent;color:#60706d;font-size:17px;cursor:pointer}.catalog-taxonomy__toggle:hover{background:#f1f5ef;color:#587900}.catalog-taxonomy__children{display:none;margin:1px 0 7px 15px;padding:3px 0 4px 14px;border-left:1px solid #d8ff37}.catalog-taxonomy__group.is-open .catalog-taxonomy__children{display:block}.catalog-taxonomy__group.is-open .catalog-taxonomy__toggle{color:#587900}.catalog-taxonomy__child{display:flex!important;align-items:center;justify-content:space-between;gap:8px;padding:8px 0!important;color:#60706d!important;font-size:12px!important}.catalog-taxonomy__child.is-selected{color:#587900!important}.catalog-taxonomy__child span:first-child{padding-right:8px}.catalog-taxonomy__empty{display:none}@media(max-width:780px){.catalog-taxonomy{display:flex;gap:8px;min-width:max-content}.catalog-taxonomy__group{display:contents}.catalog-taxonomy__root-row{display:flex}.catalog-taxonomy__children{display:none!important;position:absolute;z-index:5;margin:42px 0 0;padding:8px;border:1px solid var(--line);background:#fff}.catalog-taxonomy__group.is-open .catalog-taxonomy__children{display:block!important}.catalog-taxonomy__root,.catalog-taxonomy__child{min-width:max-content;width:auto!important;padding:8px 10px!important;border:1px solid var(--line)!important;background:#fff!important}.catalog-taxonomy__root b,.catalog-taxonomy__child b{display:none}.catalog-taxonomy__toggle{width:32px;border:1px solid var(--line);border-left:0}}';
storefrontCategoryStyle.textContent += `
.mega-grid{align-items:start}.mega-children{max-height:65vh;overflow:auto}
.mega-category-branch{min-width:0;border:1px solid var(--line,#dfe7f1);border-radius:10px;padding:8px}
.mega-grid .mega-category-branch>a{border:0;font-weight:700;padding:8px}
.mega-category-branch ul{list-style:none;margin:0;padding:0 0 0 14px;border-left:1px solid #e1e8f1}
.mega-grid .mega-category-branch li>a{display:block;border:0;border-radius:5px;padding:7px 8px;font-size:13px;overflow-wrap:anywhere}
.catalog-subcategories{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;margin:20px 0 28px}
.catalog-subcategories[hidden]{display:none}.catalog-subcategories>a{display:flex;align-items:center;gap:12px;border:1px solid var(--line,#dfe7f1);padding:16px;border-radius:12px;background:#fff;color:inherit;text-decoration:none}
.catalog-subcategories>a:hover{border-color:#0875e9}.catalog-subcategories>a>span:last-child{margin-left:auto}.catalog-subcategories svg{width:30px;height:30px;flex-shrink:0}
.catalog-taxonomy__group>.catalog-taxonomy__children{display:none!important}
.catalog-taxonomy__group.is-open>.catalog-taxonomy__children{display:block!important}
@media(max-width:780px){.catalog-taxonomy{display:block;min-width:0}.catalog-taxonomy__group{display:block}.catalog-taxonomy__children{position:static!important;margin:0 0 4px 8px!important;padding:2px 0 2px 8px!important}.catalog-taxonomy__root-row{display:grid}.catalog-taxonomy__root,.catalog-taxonomy__child{min-width:0;width:100%!important;text-align:left}.catalog-taxonomy__toggle{width:32px}.mega-category-branch{padding:4px}}
`;
document.head.append(storefrontCategoryStyle);

const renderStorefrontCategoryNavigation = (filters, selectedCategory) => {
  const refine = filters.querySelector('.catalog-refine');
  if (!refine || !storefrontCategories.length) return;
  filters.querySelectorAll('[data-category],.category-nest,.category-constellation,.catalog-taxonomy').forEach((node) => node.remove());

  const quantity = (slug) => products.filter((product) => !product.parentProductId && storefrontCategoryMatches(product, slug)).length;
  const roots = storefrontTree.roots.filter((category) => quantity(category.slug));
  const navigation = document.createElement('div');
  navigation.className = 'catalog-taxonomy';
  const button = (category, child = false) => '<button type="button" class="' + (child ? 'catalog-taxonomy__child' : 'catalog-taxonomy__root') + (selectedCategory === category.slug ? ' is-selected' : '') + '" data-catalog-taxonomy="' + escapeHtml(category.slug) + '"><span>' + escapeHtml(category.name) + '</span><b>' + quantity(category.slug) + '</b></button>';
  const group = (category,depth=0,seen=new Set()) => {
    if(seen.has(String(category.id)))return '';const next=new Set([...seen,String(category.id)]);
    const nested = storefrontTree.children(category.id).filter(child=>quantity(child.slug)).map(child=>group(child,depth+1,next)).join('');
    const selectedInside = storefrontCategoryBranch(category.slug).has(selectedCategory);
    if (!nested) return button(category,depth>0);
    return '<div class="catalog-taxonomy__group' + (selectedInside ? ' is-open' : '') + '"><div class="catalog-taxonomy__root-row">' + button(category,depth>0) + '<button type="button" class="catalog-taxonomy__toggle" data-taxonomy-toggle aria-label="Показати підкатегорії '+escapeHtml(category.name)+'" aria-expanded="' + (selectedInside ? 'true' : 'false') + '">' + (selectedInside ? '−' : '+') + '</button></div><div class="catalog-taxonomy__children">' + nested + '</div></div>';
  };
  navigation.innerHTML = '<button type="button" class="catalog-taxonomy__root' + (selectedCategory === 'all' ? ' is-selected' : '') + '" data-catalog-taxonomy="all"><span>Усі товари</span><b>' + products.filter((product) => !product.parentProductId).length + '</b></button>' + roots.map(row=>group(row)).join('');
  refine.before(navigation);
};

catalog = function () {
  const root = document.getElementById('catalogGrid');
  const filters = document.querySelector('.filters');
  if(catalogLoadFailed&&root?.dataset.serverRendered==='true'&&!products.length)return;
  if (root) {
    try { sessionStorage.setItem('technoroom-last-catalog-url', location.pathname + location.search); } catch {}
  }
  if (!root || !filters || root.dataset.catalogBound === 'true') {
    root?._catalogDraw?.();
    return;
  }

  root.dataset.catalogBound = 'true';
  const params = new URLSearchParams(location.search);
  const saleOnly = params.get('promo') === 'sale';
  const promotionOnly = Number(params.get('promotion') || 0);
  document.title = saleOnly ? 'Акційні товари | TECHNOROOM' : 'Каталог товарів | TECHNOROOM';
  const search = document.getElementById('catalogSearch') || { value: '' };
  const brand = document.getElementById('brandFilter');
  const price = document.getElementById('priceFilter');
  const stock = document.getElementById('stockFilter');
  const sort = document.getElementById('catalogSort');
  const pageSize = document.getElementById('catalogPageSize');
  const pagination = document.getElementById('catalogPagination');
  const priceMin = document.getElementById('priceMin');
  const screenSpecificationFilters = document.getElementById('screenSpecificationFilters');
  const activeCatalogFilters = document.getElementById('activeCatalogFilters');
  const screenCategory = 'erc-display-06';
  const selectedScreenSpecifications = new Map();
  const selectedLuminousFlux = { min: '', max: '' };
  const priceRangeControl=document.getElementById('priceRange'),priceMinRangeControl=document.getElementById('priceMinRange'),priceCaptionControl=document.getElementById('priceRangeCaption');
  const savedFilters=readCatalogFilterState(params);
  let restoredBrand=savedFilters.brand;
  const restoreFilters=saved=>{
    restoredBrand=saved.brand;search.value=saved.search;stock.checked=saved.stock;sort.value=saved.sort;if(pageSize)pageSize.value=String(saved.size);
    if(priceMin)priceMin.value=saved.min;price.value=saved.max;
    selectedScreenSpecifications.clear();for(const [id,values] of saved.specs)selectedScreenSpecifications.set(id,new Set(values));
    selectedLuminousFlux.min=saved.fluxMin;selectedLuminousFlux.max=saved.fluxMax;
  };
  restoreFilters(savedFilters);
  [price,priceMin,priceRangeControl,priceMinRangeControl].filter(Boolean).forEach(control=>control.step='0.01');
  priceRangeControl?.setAttribute('aria-label','Максимальна ціна');priceMinRangeControl?.setAttribute('aria-label','Мінімальна ціна');
  const syncPriceControls=categoryProducts=>{
    const max=catalogPriceRangeMax(categoryProducts,priceMin?.value,price.value);
    if(priceRangeControl){priceRangeControl.max=String(max);priceRangeControl.value=price.value===''?String(max):price.value}
    if(priceMinRangeControl){priceMinRangeControl.max=String(max);priceMinRangeControl.value=priceMin?.value||'0'}
    if(priceCaptionControl)priceCaptionControl.textContent='Від '+Number(priceMin?.value||0).toLocaleString('uk-UA')+' ₴'+(price.value!==''?' до '+Number(price.value).toLocaleString('uk-UA')+' ₴':' · верхню межу не задано');
  };
  const normaliseSpecificationKey = (value) => readableText(value)
    .toLowerCase()
    .replace(/[\s:]+$/g, '')
    .replace(/\s+/g, ' ');
  const screenSpecificationDefinitions = [
    { id: 'diagonal', label: 'Діагональ', keys: ['діагональ'], sort: (left, right) => Number.parseFloat(left) - Number.parseFloat(right) },
    { id: 'format', label: 'Формат екрана', keys: ['співвідношення сторін'] },
    { id: 'construction', label: 'Тип конструкції', keys: ['тип екрану'] },
    { id: 'mounting', label: 'Монтаж', keys: ['установка', 'встановлення', 'монтаж'] },
    {
      id: 'drive',
      label: 'Привід',
      keys: ['тип екрану'],
      values: (product) => {
        const type = specificationValues(product, ['тип екрану', 'привід']).join(' ').toLocaleLowerCase('uk-UA');
        return [
          ...(type.includes('моторизован') ? ['Моторизований'] : []),
          ...(type.includes('ручн') ? ['Ручний'] : [])
        ];
      }
    }
  ];
  let activeSpecificationDefinitions = [];
  const filterEntries = new WeakMap();
  const specificationValues = (product, keys) => {
    if (!filterEntries.has(product)) {
      filterEntries.set(product,Object.entries(product.specifications || {})
        .map(([key,value]) => [normaliseSpecificationKey(key),value]));
    }
    const stored = filterEntries.get(product)
      .filter(([key]) => keys.includes(key))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value])
      .map((value) => specificationDisplayText(value))
      .filter(Boolean);
    if (stored.length) return stored;
    const inferred = inferredScreenSpecifications(product);
    return Object.entries(inferred)
      .filter(([key]) => keys.includes(normaliseSpecificationKey(key)))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value])
      .map((value) => specificationDisplayText(value))
      .filter(Boolean);
  };
  const valuesForScreenFilter = (product, definition) => definition.values
    ? definition.values(product)
    : specificationValues(product, definition.keys);
  const normaliseSpecificationValue = (value) => readableText(value)
    .replace(/(\d)\s*[хx×]\s*(\d)/giu, '$1 × $2')
    .replace(/\s+/gu, ' ')
    .trim();
  const normaliseLightSource = (value) => {
    return normalizeProjectorLightSource(normaliseSpecificationValue(value));
  };
  // Results belong to the current product object, not to a persistent SKU.
  const perProduct = compute => {
    const cache = new WeakMap();
    return product => {
      if (!cache.has(product)) cache.set(product,compute(product));
      return cache.get(product);
    };
  };
  const cacheFilterValues = definition => ({...definition,values:perProduct(definition.values)});
  const luminousFluxFor = perProduct(product => {
    const values = Object.entries(product.specifications || {})
      .filter(([key]) => /(?:світлов\w*\s+потік|яскравість|brightness)/iu.test(readableText(key)))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value]);
    const source = values.length ? values.join(' ') : readableText([product.name, product.description].join(' '));
    const match = String(source).match(values.length ? /\b(\d{2,5})\b/u : /\b(\d{2,5})\s*(?:лм|lm)\b/iu);
    return match ? Number(match[1]) : null;
  });
  const luminousFluxRange = (categoryProducts) => {
    const values = categoryProducts.map(luminousFluxFor).filter(Number.isFinite);
    const min = Math.min(...values), max = Math.max(...values);
    return values.length >= 2 && min !== max ? { min, max } : null;
  };
  const genericSpecificationDefinitions = (categoryProducts) => {
    const byKey = new Map();
    const mainSpecificationPriority = (key) => {
      if (/роздільн/u.test(key)) return 1;
      if (/(?:джерел\w*\s+світла|тип\s+джерела)/u.test(key)) return 2;
      if (/тип\s*(?:екрана|матриці|конструкції|підключення)?|формат/u.test(key)) return 3;
      if (/потужність|ємність|автономн/u.test(key)) return 4;
      if (/колір/u.test(key)) return 5;
      return 0;
    };
    categoryProducts.forEach((product) => {
      const entries = [
        ...Object.entries(product.specifications || {}),
        ...(product.type === screenCategory ? Object.entries(inferredScreenSpecifications(product)) : [])
      ];
      const seen = new Set();
      entries.forEach(([rawKey, rawValue]) => {
        const key = normaliseSpecificationKey(rawKey);
        const label = readableText(rawKey);
        const invalidLabel = !/[\p{L}]/u.test(label) || /^[\d\s.,:×x-]+$/u.test(label);
        const excludedKey = /(?:sku|артикул|код|модель|id|ean|epr|energy|label|nfc|wi-?fi|bluetooth|інтерфейс|підключенн|з'єднан|бездротов|сері[яї]|вага|висота|ширина|довжина|глибина|проекційн\w*\s*(?:віднош|коеф)|технолог\w*\s*(?:проекц|display)|світлов\w*\s+потік|яскравість|brightness)/iu.test(key);
        const priority = mainSpecificationPriority(key);
        if (!key || !label || invalidLabel || excludedKey || !priority || seen.has(key)) return;
        seen.add(key);
        const isLightSource = /(?:джерел\w*\s+світла|тип\s+джерела)/iu.test(key);
        const values = (Array.isArray(rawValue) ? rawValue : [rawValue]).map(isLightSource ? normaliseLightSource : normaliseSpecificationValue).filter((value) => value && value.length <= 48 && !/[<>]|https?:\/\/|href\s*=/iu.test(value) && !/^(?:-|—|–|n\/?a|немає)$/iu.test(value));
        if (!values.length) return;
        const group = byKey.get(key) || { id: 'spec-' + key, label, keys: [key], priority, normaliseValue: isLightSource ? normaliseLightSource : normaliseSpecificationValue, values: new Map(), products: new Set() };
        values.forEach((value) => group.values.set(value.toLocaleLowerCase('uk-UA'), value));
        group.products.add(product.id);
        byKey.set(key, group);
      });
    });
    return [...byKey.values()]
      .filter((group) => group.products.size >= 3 && group.values.size >= 2 && group.values.size <= 10)
      .sort((left, right) => left.priority - right.priority || right.products.size - left.products.size || left.label.localeCompare(right.label, 'uk'))
      .slice(0, 3)
      .map((group) => ({ ...group, options: [...group.values.values()].sort((left, right) => left.localeCompare(right, 'uk')) }));
  };
  const projectorTechnologyValues = (product) => {
    const source = specificationValues(product, ['технологія', 'технологія проекції', 'projection technology']).join(' ');
    return [
      ...( /\b3lcd\b/iu.test(source) ? ['3LCD'] : []),
      ...( /\bdlp\b/iu.test(source) ? ['DLP'] : []),
      ...( /\blcos\b/iu.test(source) ? ['LCoS'] : []),
      ...( /\blcd\b/iu.test(source) && !/\b3lcd\b/iu.test(source) ? ['LCD'] : [])
    ];
  };
  const projectorResolutionValues = (product) => {
    return [...new Set(specificationValues(product, ['роздільна здатність', 'resolution','native resolution']).map(projectorResolutionFilterValue).filter(Boolean))];
  };
  const projectorThrowRatioValues = (product) => {
    const stored = specificationValues(product, ['проекційне співвідношення', 'проекційне відношення', 'projection ratio', 'throw ratio']).join(' ');
    const source = readableText(stored);
    // Не читаємо назву або опис: там часто є контрастність 100000:1,
    // яка не є проекційним співвідношенням. Межі проєктора — 0–10 : 1.
    const ratio = source.match(/(?:^|[^\d])(\d(?:[.,]\d+)?\s*(?:[-–—]\s*\d(?:[.,]\d+)?)?\s*:\s*1)(?!\d)/u)?.[1];
    return ratio ? [ratio.replace(',', '.').replace(/\s+/g, ' ').replace(/\s*:\s*/, ' : ')] : [];
  };
  const projectorDefinitions = [
      { id: 'projector-classification', label: 'Тип і призначення', values: projectorClassificationValues, normaliseValue: normaliseSpecificationValue },
      { id: 'projector-technology', label: 'Технологія', values: projectorTechnologyValues, normaliseValue: normaliseSpecificationValue },
      { id: 'projector-resolution', label: 'Роздільна здатність', values: projectorResolutionValues, normaliseValue: projectorResolutionFilterValue },
      { id: 'projector-light-source', label: 'Джерело світла', keys: ['джерело світла', 'тип джерела'], values: (product) => specificationValues(product, ['джерело світла', 'тип джерела']).map(normaliseLightSource), normaliseValue: normaliseLightSource }
  ].map(cacheFilterValues);
  const projectorFilterOptions = (categoryProducts) => {
    return projectorDefinitions.map((definition) => {
      const values = new Set();
      categoryProducts.forEach((product) => valuesForScreenFilter(product, definition).filter(Boolean).forEach((value) => values.add((definition.normaliseValue || normaliseSpecificationValue)(value))));
      const options = [...values].filter(Boolean).sort(definition.id==='projector-resolution'?compareProjectorResolutions:(left, right) => left.localeCompare(right, 'uk'));
      return options.length >= 2 ? { ...definition, options } : null;
    }).filter(Boolean);
  };
  const televisionSource = (product, keys = []) => {
    const stored = keys.length ? specificationValues(product, keys).join(' ') : '';
    return readableText([stored, product.name, product.description].filter(Boolean).join(' '));
  };
  const televisionDiagonalValues = (product) => {
    const source = televisionSource(product, ['діагональ']);
    const value = source.match(/\b(\d{2,3}(?:[.,]\d+)?)\s*(?:["″]|дюйм(?:ів|и|а)?\b)/iu)?.[1];
    return value ? [value.replace(',', '.') + '"'] : [];
  };
  const televisionResolutionValues = (product) => {
    const source = televisionSource(product, ['роздільна здатність', 'resolution']);
    const match = source.match(/\b(?:\d{3,4}\s*[×xх]\s*\d{3,4}|8k|4k|uhd|full\s*hd|fhd|hd)\b/iu)?.[0];
    if (!match) return [];
    const normalized = normaliseSpecificationValue(match).toUpperCase().replace(/\s+/g, '');
    if (/^(?:3840×2160|4K|UHD|4KUHD)$/.test(normalized)) return ['4K UHD'];
    if (/^(?:7680×4320|8K|8KUHD)$/.test(normalized)) return ['8K UHD'];
    if (/^(?:1920×1080|FHD|FULLHD)$/.test(normalized)) return ['Full HD'];
    if (/^(?:1366×768|1280×720|HD)$/.test(normalized)) return ['HD'];
    return [normaliseSpecificationValue(match)];
  };
  const televisionPanelValues = (product) => {
    const source = televisionSource(product, ['тип матриці', 'матриця', 'технологія дисплею', 'тип екрану']);
    if (/mini\s*-?\s*led/iu.test(source)) return ['miniLED'];
    if (/oled/iu.test(source)) return ['OLED'];
    if (/qled/iu.test(source)) return ['QLED'];
    if (/\bled\b/iu.test(source)) return ['LED'];
    if (/\blcd\b/iu.test(source)) return ['LCD'];
    return [];
  };
  const televisionRefreshValues = (product) => {
    const source = televisionSource(product, ['частота оновлення', 'частота', 'refresh rate']);
    const value = source.match(/\b(\d{2,3})\s*(?:гц|hz)\b/iu)?.[1];
    return value ? [value + ' Гц'] : [];
  };
  const televisionSmartValues = (product) => /(?:smart\s*tv|google\s*tv|android\s*tv|webos|tizen|vidaa)/iu.test(televisionSource(product)) ? ['Є Smart TV'] : [];
  const televisionFilterOptions = (categoryProducts) => {
    const definitions = [
      { id: 'tv-diagonal', label: 'Діагональ екрана', values: televisionDiagonalValues, normaliseValue: normaliseSpecificationValue },
      { id: 'tv-resolution', label: 'Роздільна здатність', values: televisionResolutionValues, normaliseValue: normaliseSpecificationValue },
      { id: 'tv-panel', label: 'Тип матриці', values: televisionPanelValues, normaliseValue: normaliseSpecificationValue },
      { id: 'tv-refresh', label: 'Частота оновлення', values: televisionRefreshValues, normaliseValue: normaliseSpecificationValue },
      { id: 'tv-smart', label: 'Smart TV', values: televisionSmartValues, normaliseValue: normaliseSpecificationValue, allowSingle: true }
    ];
    return definitions.map((definition) => {
      const values = new Set();
      categoryProducts.forEach((product) => definition.values(product).filter(Boolean).forEach((value) => values.add((definition.normaliseValue || normaliseSpecificationValue)(value))));
      const options = [...values].filter(Boolean).sort((left, right) => left.localeCompare(right, 'uk', { numeric: true }));
      return options.length && (definition.allowSingle || options.length >= 2) ? { ...definition, options } : null;
    }).filter(Boolean);
  };
  const phoneSource = (product, keyPattern, includeName = false) => [
    ...Object.entries(product.specifications || {})
      .filter(([key]) => keyPattern.test(readableText(key)))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value]),
    ...(includeName ? [product.name] : [])
  ].map(specificationDisplayText).filter(Boolean).join(' ');
  const phoneDiagonalValues = (product) => {
    const source = phoneSource(product, /(?:діагональ|розмір).*(?:екран|диспле)|(?:екран|диспле).*(?:діагональ|розмір)/iu, true);
    const match = source.match(/\b(\d(?:[.,]\d{1,2})?)\s*(?:["″]|дюйм)/iu);
    return match ? [match[1].replace(',', '.') + '″'] : [];
  };
  const phoneStorageValues = (product) => {
    const source = phoneSource(product, /(?:вбудован|внутрішн|загальн).*(?:пам.?ят|storage)|(?:пам.?ят|storage).*(?:вбудован|внутрішн|загальн)/iu, true);
    const match = source.match(/\b(\d+(?:[.,]\d+)?)\s*(gb|гб|tb|тб)\b/iu);
    if (!match) return [];
    return [match[1].replace(',', '.') + ' ' + (/tb|тб/iu.test(match[2]) ? 'ТБ' : 'ГБ')];
  };
  const phoneRamValues = (product) => {
    const source = phoneSource(product, /(?:оперативн.*пам.?ят|\bram\b)/iu);
    const match = source.match(/\b(\d+(?:[.,]\d+)?)\s*(gb|гб)\b/iu);
    return match ? [match[1].replace(',', '.') + ' ГБ'] : [];
  };
  const phoneDisplayValues = (product) => {
    const source = phoneSource(product, /(?:технолог.*диспле|тип.*диспле|матриц)/iu);
    const matched = /(super\s*amoled|amoled|oled|ips|lcd)/iu.exec(source)?.[1];
    return matched ? [matched.replace(/\s+/g, ' ').toUpperCase()] : [];
  };
  const phoneColorValues = (product) => {
    const source = phoneSource(product, /(?:колір|color)/iu);
    return source && source.length <= 42 ? [source] : [];
  };
  const phoneFilterOptions = (categoryProducts) => {
    const definitions = [
      { id: 'phone-diagonal', label: 'Діагональ екрана', values: phoneDiagonalValues },
      { id: 'phone-storage', label: 'Вбудована пам’ять', values: phoneStorageValues },
      { id: 'phone-ram', label: 'Оперативна пам’ять', values: phoneRamValues },
      { id: 'phone-display', label: 'Тип дисплея', values: phoneDisplayValues },
      { id: 'phone-color', label: 'Колір', values: phoneColorValues }
    ];
    return definitions.map((definition) => {
      const values = new Set();
      categoryProducts.forEach((product) => definition.values(product).filter(Boolean).forEach((value) => values.add(normaliseSpecificationValue(value))));
      const options = [...values].filter(Boolean).sort((left, right) => left.localeCompare(right, 'uk', { numeric: true }));
      return options.length >= 2 ? { ...definition, options, normaliseValue: normaliseSpecificationValue } : null;
    }).filter(Boolean);
  };
  // Для великих категорій показуємо лише параметри, за якими покупці зазвичай
  // обирають техніку. Службові поля постачальника сюди не потрапляють.
  const compactFilterOptions = (categoryProducts, definitions) => definitions.map((definition) => {
    const values = new Set();
    categoryProducts.forEach((product) => definition.values(product).filter(Boolean).forEach((value) => values.add(normaliseSpecificationValue(value))));
    const options = [...values].filter(Boolean).sort((left, right) => left.localeCompare(right, 'uk', { numeric: true }));
    return options.length >= (definition.minOptions || 2) ? { ...definition, options, normaliseValue: normaliseSpecificationValue } : null;
  }).filter(Boolean);
  const deviceSource = (product, keyPattern, includeName = false) => [
    ...Object.entries(product.specifications || {})
      .filter(([key]) => keyPattern.test(readableText(key)))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value]),
    ...(includeName ? [product.name, product.description] : [])
  ].map(specificationDisplayText).filter(Boolean).join(' ');
  const deviceDiagonalValues = (product) => {
    const source = deviceSource(product, /(?:діагональ|розмір).*(?:екран|диспле)|(?:екран|диспле).*(?:діагональ|розмір)/iu, true);
    const match = source.match(/\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:["″]|дюйм)/iu);
    return match ? [match[1].replace(',', '.') + '″'] : [];
  };
  const deviceStorageValues = (product) => {
    const source = deviceSource(product, /(?:вбудован|внутрішн|накопичувач|ssd|storage|пам.?ят)/iu, true);
    const values = [...source.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(gb|гб|tb|тб)\b/giu)]
      .map((match) => ({ amount: Number(match[1].replace(',', '.')), unit: match[2] }));
    const largest = values.sort((left, right) => right.amount * (/tb|тб/iu.test(right.unit) ? 1024 : 1) - left.amount * (/tb|тб/iu.test(left.unit) ? 1024 : 1))[0];
    return largest && largest.amount >= 32 ? [largest.amount + ' ' + (/tb|тб/iu.test(largest.unit) ? 'ТБ' : 'ГБ')] : [];
  };
  const deviceRamValues = (product) => {
    const source = deviceSource(product, /(?:оперативн.*пам.?ят|\bram\b)/iu);
    const match = source.match(/\b(\d+(?:[.,]\d+)?)\s*(gb|гб)\b/iu);
    return match ? [match[1].replace(',', '.') + ' ГБ'] : [];
  };
  const deviceResolutionValues = (product) => {
    const source = deviceSource(product, /(?:роздільн.*здатн|resolution)/iu, true);
    const match = source.match(/\b\d{3,4}\s*[×xх]\s*\d{3,4}\b/iu)?.[0];
    return match ? [normaliseSpecificationValue(match)] : [];
  };
  const deviceRefreshValues = (product) => {
    const source = deviceSource(product, /(?:частота.*(?:оновлення|розгорт)|refresh)/iu, true);
    const match = source.match(/\b(\d{2,3})\s*(?:гц|hz)\b/iu)?.[1];
    return match ? [match + ' Гц'] : [];
  };
  const devicePanelValues = (product) => {
    const source = deviceSource(product, /(?:тип.*(?:матриц|екран|диспле)|технолог.*диспле|panel)/iu, true);
    const value = /mini\s*-?\s*led|oled|ips|va|tn|amoled|lcd/iu.exec(source)?.[0];
    return value ? [value.replace(/\s+/g, ' ').toUpperCase()] : [];
  };
  const deviceProcessorValues = (product) => {
    const source = deviceSource(product, /(?:процесор|processor|cpu|чип)/iu, true);
    const value = /(apple\s+m\d(?:\s+(?:pro|max|ultra))?|intel\s+core\s+i[3-9]|intel\s+core\s+ultra|amd\s+ryzen\s+\d|snapdragon\s+\d+)/iu.exec(source)?.[0];
    return value ? [value.replace(/\s+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())] : [];
  };
  const laptopFilterOptions = (categoryProducts) => compactFilterOptions(categoryProducts, [
    { id: 'laptop-diagonal', label: 'Діагональ екрана', values: deviceDiagonalValues },
    { id: 'laptop-processor', label: 'Процесор', values: deviceProcessorValues },
    { id: 'laptop-ram', label: 'Оперативна пам’ять', values: deviceRamValues },
    { id: 'laptop-storage', label: 'Накопичувач', values: deviceStorageValues }
  ]);
  const tabletFilterOptions = (categoryProducts) => compactFilterOptions(categoryProducts, [
    { id: 'tablet-diagonal', label: 'Діагональ екрана', values: deviceDiagonalValues },
    { id: 'tablet-storage', label: 'Вбудована пам’ять', values: deviceStorageValues },
    { id: 'tablet-ram', label: 'Оперативна пам’ять', values: deviceRamValues },
    { id: 'tablet-panel', label: 'Тип дисплея', values: devicePanelValues }
  ]);
  const monitorFilterOptions = (categoryProducts) => compactFilterOptions(categoryProducts, [
    { id: 'monitor-diagonal', label: 'Діагональ екрана', values: deviceDiagonalValues },
    { id: 'monitor-resolution', label: 'Роздільна здатність', values: deviceResolutionValues },
    { id: 'monitor-panel', label: 'Тип матриці', values: devicePanelValues },
    { id: 'monitor-refresh', label: 'Частота оновлення', values: deviceRefreshValues }
  ]);
  // Для принтерів і БФП частина даних постачальника може бути в назві,
  // а частина — у характеристиках. Об'єднуємо обидва джерела, щоб фільтр
  // однаково працював для ERC, ASBIS і вручну створених позицій.
  const printerSource = (product, keyPattern) => [
    ...Object.entries(product.specifications || {})
      .filter(([key]) => keyPattern.test(readableText(key)))
      .flatMap(([, value]) => Array.isArray(value) ? value : [value]),
    product.name,
    product.description
  ].map(specificationDisplayText).filter(Boolean).join(' ');
  const printerColorValues = (product) => {
    const title = readableText(product.name).toLocaleLowerCase('uk-UA');
    if (/(?:\bcolor\b|\bcolour\b|кольоров)/iu.test(title)) return ['Кольоровий'];
    if (/(?:монохром|чорно[ -]?білий|black[ -]?and[ -]?white|\bmono\b|\blaserjet\b)/iu.test(title)) return ['Монохромний'];
    if (/\bpixma\b/iu.test(title)) return ['Кольоровий'];
    const source = printerSource(product, /(?:тип\s+друку|технолог.*друку|print\s*(?:type|mode|technolog)|color\s*mode|кольоровість)/iu);
    if (/(?:монохром|чорно[ -]?білий|black[ -]?and[ -]?white|\bmono\b)/iu.test(source)) return ['Монохромний'];
    if (/(?:кольоров|\bcolor\b|\bcolour\b)/iu.test(source)) return ['Кольоровий'];
    return [];
  };
  const printerTechnologyValues = (product) => {
    const source = printerSource(product, /(?:технолог.*друк|тип\s+друку|print.*(?:technolog|type)|технологія|ink|струмен|струйн|лазер|laser)/iu);
    if (/(?:струмен|струйн|\bink\b|inkjet)/iu.test(source)) return ['Струменевий'];
    if (/(?:лазер|laser)/iu.test(source)) return ['Лазерний'];
    return [];
  };
  const printerFormatValues = printerProductFormatValues;
  const printerInterfaceValues = (product) => {
    const source = printerSource(product, /(?:інтерфейс|interface|підключ|connection|мереж|network|ethernet|\blan\b|\busb\b|wi[ -]?fi|wireless|wlan|bluetooth)/iu);
    return [
      ...( productWifiState(product)==='present' ? ['Wi‑Fi'] : []),
      ...( /(?:ethernet|\blan\b|rj[ -]?45)/iu.test(source) ? ['Ethernet'] : []),
      ...( /\busb(?:\s|$|[0-9])?/iu.test(source) ? ['USB'] : []),
      ...( /bluetooth/iu.test(source) ? ['Bluetooth'] : [])
    ];
  };
  const printerDuplexValues = printerDuplexFilterValues;
  const printerDefinitions = [
    { id: 'printer-kind', label: 'Пристрій', values: printerKindValues },
    { id: 'printer-color', label: 'Кольоровість', values: printerColorValues },
    { id: 'printer-technology', label: 'Технологія друку', values: printerTechnologyValues },
    { id: 'printer-format', label: 'Формат', values: printerFormatValues },
    { id: 'printer-media-width', label: 'Максимальна ширина носія', values: printerMediaWidthValues, minOptions: 1 },
    { id: 'printer-interface', label: 'Інтерфейси', values: printerInterfaceValues },
    { id: 'printer-duplex', label: 'Двосторонній друк', values: printerDuplexValues, minOptions: 1 }
  ].map(cacheFilterValues);
  const printerFilterOptions = (categoryProducts) => compactFilterOptions(categoryProducts,
    printerDefinitions.filter(definition => category !== 'office-wide-format' || definition.id !== 'printer-duplex'));
  const printConsumableTechnologyValues = (product) => {
    const category = readableText(product.type);
    // Для спеціалізованих підкатегорій не покладаємось на слова в сумісних
    // моделях: «Inkjet paper» або назва принтера не мають змінити тип самого
    // витратника.
    if (category === 'office-consumables-ink') return ['Струменевий'];
    if (/^office-consumables-(?:toner|drums)$/iu.test(category)) return ['Лазерний'];
    if (category === 'office-consumables-ribbons') return ['Термотрансферний / матричний'];
    const source = readableText([product.name, product.description, ...Object.values(product.specifications || {})].join(' '));
    if (/(?:стрічк[аи]|ribbon|термотрансферн)/iu.test(source)) return ['Термотрансферний / матричний'];
    if (/(?:тонер|\btoner\b|фотобарабан|photo\s*conductor|\bdrum\s*(?:unit|kit)?\b|imaging\s*drum)/iu.test(source)) return ['Лазерний'];
    if (/(?:чорнил|\bink\b|inkjet|ink\s*(?:tank|bottle|container|cartridge)|контейнер\w*\s+(?:з\s+)?чорнил)/iu.test(source)) return ['Струменевий'];
    return [];
  };
  const printConsumableFilterOptions = (categoryProducts) => compactFilterOptions(categoryProducts, [
    { id: 'consumable-technology', label: 'Тип друку', values: printConsumableTechnologyValues }
  ]);
  const screenFilterOptions = (categoryProducts) => {
    if (!categoryProducts.length) return [];
    if (category === screenCategory) {
      return screenFacetDefinitions.map((definition) => {
        const values = new Set();
        categoryProducts.forEach((product) => valuesForScreenFilter(product, definition).forEach((value) => values.add(value)));
        const options = [...values].sort(definition.sort || ((left, right) => left.localeCompare(right, 'uk')));
        return options.length ? { ...definition, options } : null;
      }).filter(Boolean);
    }
    if (/^office-(?:printers|mfp)(?:-|$)|^office-wide-format$/iu.test(category)) return printerFilterOptions(categoryProducts);
    if(category==='office-equipment')return printerFilterOptions(categoryProducts.filter(product=>printerKindValues(product).length));
    if (/^office-consumables(?:-|$)/iu.test(category)) return printConsumableFilterOptions(categoryProducts);
    const phoneProducts = categoryProducts.filter((product) => isPhoneProduct(product));
    if (/(?:смартфон|телефон|phone)/iu.test(category) || phoneProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return phoneFilterOptions(phoneProducts.length ? phoneProducts : categoryProducts);
    const projectorProducts = categoryProducts.filter((product) => /(?:про[єе]ктор|projector)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    if (/(?:про[єе]ктор|projector)/iu.test(category) || projectorProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return projectorFilterOptions(projectorProducts.length ? projectorProducts : categoryProducts);
    const televisionProducts = categoryProducts.filter((product) => /(?:телевізор|\btv\b)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    if (/(?:телевізор|\btv\b)/iu.test(category) || televisionProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return televisionFilterOptions(televisionProducts.length ? televisionProducts : categoryProducts);
    const monitorProducts = categoryProducts.filter((product) => /(?:монітор|monitor)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    if (/(?:монітор|monitor)/iu.test(category) || monitorProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return monitorFilterOptions(monitorProducts.length ? monitorProducts : categoryProducts);
    const tabletProducts = categoryProducts.filter((product) => /(?:планшет|tablet|ipad)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    if (/(?:планшет|tablet|ipad)/iu.test(category) || tabletProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return tabletFilterOptions(tabletProducts.length ? tabletProducts : categoryProducts);
    const laptopProducts = categoryProducts.filter((product) => /(?:ноутбук|laptop|macbook)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    if (/(?:ноутбук|laptop|macbook)/iu.test(category) || laptopProducts.length >= Math.max(2, categoryProducts.length * 0.7)) return laptopFilterOptions(laptopProducts.length ? laptopProducts : categoryProducts);
    // Never expose a scanner's sensor or raw device description in a mixed category.
    return genericSpecificationDefinitions(categoryProducts).filter(definition=>!/(?:тип\s+(?:пристрою|матриці))/iu.test(definition.label));
  };
  let facetCache;
  const categoryFacets = (rows) => {
    if (facetCache && facetCache.products === products && facetCache.category === category && facetCache.tree === storefrontTree) return facetCache;
    const categoryProducts = category === 'all' ? [] : rows;
    const projectorProducts = categoryProducts.filter((product) => /(?:про[єе]ктор|projector)/iu.test(readableText(product.name) + ' ' + readableText(product.type)));
    const fluxRange = projectorProducts.length >= Math.max(2, categoryProducts.length * 0.7) ? luminousFluxRange(projectorProducts) : null;
    facetCache = {products,category,tree:storefrontTree,groups:screenFilterOptions(categoryProducts),fluxRange};
    return facetCache;
  };
  const renderScreenSpecificationFilters = (rows) => {
    if (!screenSpecificationFilters) return;
    const {groups,fluxRange} = categoryFacets(rows);
    activeSpecificationDefinitions = groups;
    if (!groups.length && !fluxRange) {
      if(!productsHydrating){selectedScreenSpecifications.clear();selectedLuminousFlux.min = ''; selectedLuminousFlux.max = '';}
      screenSpecificationFilters.hidden = true;
      screenSpecificationFilters.replaceChildren();
      return;
    }
    const available = new Map(groups.map((group) => [group.id, new Set(group.options)]));
    if(!productsHydrating)selectedScreenSpecifications.forEach((values, id) => {
      const valid = new Set([...values].filter((value) => available.get(id)?.has(value)));
      if (valid.size) selectedScreenSpecifications.set(id, valid); else selectedScreenSpecifications.delete(id);
    });
    screenSpecificationFilters.hidden = false;
    const selectedFluxPreset = [['', ''], ['0', '1999'], ['2000', '2999'], ['3000', '4999'], ['5000', '']].find(([min, max]) => min === String(selectedLuminousFlux.min) && max === String(selectedLuminousFlux.max))?.join(':') || '';
    const fluxMarkup = fluxRange
      ? '<fieldset class="screen-specification-filter luminous-flux-filter"><legend>Яскравість, лм</legend><label><select data-luminous-preset><option value="">Будь-яка яскравість</option><option value="0:1999"' + (selectedFluxPreset === '0:1999' ? ' selected' : '') + '>До 2 000 лм</option><option value="2000:2999"' + (selectedFluxPreset === '2000:2999' ? ' selected' : '') + '>2 000–2 999 лм</option><option value="3000:4999"' + (selectedFluxPreset === '3000:4999' ? ' selected' : '') + '>3 000–4 999 лм</option><option value="5000:"' + (selectedFluxPreset === '5000:' ? ' selected' : '') + '>Від 5 000 лм</option></select></label><div class="price-values"><input type="number" min="' + fluxRange.min + '" max="' + fluxRange.max + '" placeholder="Від ' + fluxRange.min + '" value="' + selectedLuminousFlux.min + '" data-luminous-flux="min"><input type="number" min="' + fluxRange.min + '" max="' + fluxRange.max + '" placeholder="До ' + fluxRange.max + '" value="' + selectedLuminousFlux.max + '" data-luminous-flux="max"></div></fieldset>'
      : '';
    screenSpecificationFilters.innerHTML = fluxMarkup + groups.map((group) => {
      const selected = selectedScreenSpecifications.get(group.id) || new Set();
      return '<fieldset class="screen-specification-filter"><legend>' + escapeHtml(group.label) + '</legend><div class="screen-specification-filter__options">'
        + group.options.map((value) => '<label><input type="checkbox" data-screen-specification="' + escapeHtml(group.id) + '" value="' + escapeHtml(value) + '"' + (selected.has(value) ? ' checked' : '') + '> <span>' + escapeHtml(group.id==='projector-resolution'?projectorResolutionLabel(value):value) + '</span></label>').join('')
        + '</div></fieldset>';
    }).join('');
  };
  const matchesSelectedScreenSpecifications = (product) => [...selectedScreenSpecifications].every(([id, selected]) => {
    const definition = activeSpecificationDefinitions.find((item) => item.id === id);
    return !definition || valuesForScreenFilter(product, definition).some((value) => selected.has(value) || selected.has((definition.normaliseValue || normaliseSpecificationValue)(value)));
  });
  const matchesLuminousFlux = (product) => {
    if (!selectedLuminousFlux.min && !selectedLuminousFlux.max) return true;
    const value = luminousFluxFor(product);
    return Number.isFinite(value) && (!selectedLuminousFlux.min || value >= Number(selectedLuminousFlux.min)) && (!selectedLuminousFlux.max || value <= Number(selectedLuminousFlux.max));
  };
  let page = savedFilters.page;
  let category = canonicalCategorySlug(params.get('category') || 'all');
  if (params.get('search')) search.value = params.get('search');
  const projectorCollection = params.get('projector');
  const projectorCollectionLabels = { laser: 'Лазерний', short: 'Короткофокусний', ultra: 'Ультракороткофокусний' };
  let projectorCollectionPending = Boolean(projectorCollectionLabels[projectorCollection]);
  const applyProjectorCollection = () => {
    const label = projectorCollectionLabels[projectorCollection];
    if (!projectorCollectionPending || !label) return;
    if(!products.some((product) => projectorClassificationValues(product).includes(label))){if(!productsHydrating)projectorCollectionPending=false;return;}
    selectedScreenSpecifications.set('projector-classification', new Set([label]));
    projectorCollectionPending = false;
  };
  const renderActiveCatalogFilters = () => {
    if (!activeCatalogFilters) return;
    const chips = [];
    const add = (kind, label, value = '') => chips.push({ kind, label, value });
    const phrase = readableText(search.value);
    if (phrase) add('search', 'Пошук', phrase);
    if (brand.value) add('brand', 'Бренд', brand.value);
    if (stock.checked) add('stock', 'Наявність', 'В наявності');
    const minimum = Number(priceMin?.value || 0), maximum = Number(price?.value || 0);
    if (minimum > 0 || price.value!=='') add('price', 'Ціна', (minimum > 0 ? 'від ' + minimum.toLocaleString('uk-UA') + ' ₴' : '') + (minimum > 0 && price.value!=='' ? ' · ' : '') + (price.value!=='' ? 'до ' + maximum.toLocaleString('uk-UA') + ' ₴' : ''));
    if (selectedLuminousFlux.min || selectedLuminousFlux.max) add('luminous', 'Яскравість', (selectedLuminousFlux.min ? 'від ' + selectedLuminousFlux.min : '') + (selectedLuminousFlux.min && selectedLuminousFlux.max ? ' · ' : '') + (selectedLuminousFlux.max ? 'до ' + selectedLuminousFlux.max : '') + ' лм');
    selectedScreenSpecifications.forEach((values, id) => {
      const label = activeSpecificationDefinitions.find((definition) => definition.id === id)?.label || 'Параметр';
      values.forEach((value) => add('spec', label, value + '::' + id));
    });
    activeCatalogFilters.hidden = !chips.length;
    activeCatalogFilters.innerHTML = chips.length
      ? '<span class="active-catalog-filters__title">Вибрано:</span>' + chips.map((chip) => {
        let [displayValue] = chip.kind === 'spec' ? chip.value.split('::') : [chip.value];
        if(chip.kind==='spec'&&chip.value.endsWith('::projector-resolution'))displayValue=projectorResolutionLabel(displayValue);
        const dataValue = encodeURIComponent(chip.value);
        return '<button type="button" class="active-catalog-filter" data-clear-catalog-filter="' + chip.kind + '" data-filter-value="' + dataValue + '"><span>' + escapeHtml(chip.label) + ': <b>' + escapeHtml(displayValue) + '</b></span><i aria-hidden="true">×</i></button>';
      }).join('') + '<button type="button" class="active-catalog-filters__clear" data-clear-catalog-filter="all">Скинути все</button>'
      : '';
  };
  const renderCatalogHeading = () => {
    const heading = document.getElementById('catalogTitle');
    const breadcrumbs = document.getElementById('catalogBreadcrumbs');
    if (!heading || !breadcrumbs) return;
    const current = storefrontCategories.find((item) => item.slug === canonicalCategorySlug(category));
    let subcategories=document.getElementById('catalogSubcategories');
    if(!subcategories){subcategories=document.createElement('nav');subcategories.id='catalogSubcategories';subcategories.className='catalog-subcategories';subcategories.setAttribute('aria-label','Підкатегорії');heading.after(subcategories);}
    const children=current?storefrontTree.children(current.id):[];
    subcategories.hidden=!children.length;
    subcategories.innerHTML=children.map(child=>'<a href="catalog.html?category='+encodeURIComponent(child.slug)+'">'+categoryIcon(child)+'<span>'+escapeHtml(child.name)+'</span><span aria-hidden="true">→</span></a>').join('');
    const fallbackTitle = saleOnly ? 'Акційні товари' : 'Каталог техніки';
    if (!current) {
      heading.textContent = fallbackTitle;
      breadcrumbs.innerHTML = '<a href="index.html">Головна</a> / ' + (saleOnly ? '<a href="catalog.html">Каталог</a> / Акційні товари' : 'Каталог');
      return;
    }
    const path = storefrontTree.path(current.slug);
    heading.textContent = current.name;
    const crumbs = ['<a href="index.html">Головна</a>', '<a href="catalog.html">Каталог</a>'];
    path.forEach((entry, index) => {
      const isCurrent = index === path.length - 1;
      crumbs.push(isCurrent ? escapeHtml(entry.name) : '<a href="catalog.html?category=' + encodeURIComponent(entry.slug) + '">' + escapeHtml(entry.name) + '</a>');
    });
    breadcrumbs.innerHTML = crumbs.join(' / ');
  };

  const filterPanel = document.getElementById('catalogFilterPanel');
  let lastCards = '';
  let currentRows = [];
  let pendingFilters;
  const prepareCollapsedFilters = rows => {
    if (productsHydrating || catalogLoadFailed || !rows.length) return;
    const current = cache => cache?.products === products && cache.category === category && cache.tree === storefrontTree;
    if (current(facetCache) || current(pendingFilters)) return;
    const definitions = category === 'projectors' ? projectorDefinitions
      : /^office-(?:printers|mfp)(?:-|$)/u.test(category) ? printerDefinitions : null;
    if (!definitions) return;
    const job = pendingFilters = {products,category,tree:storefrontTree};
    let index = 0;
    const schedule = () => {
      if (globalThis.scheduler?.postTask) scheduler.postTask(step,{priority:'background'});
      else if (globalThis.requestIdleCallback) requestIdleCallback(step);
      else setTimeout(step,16);
    };
    const step = () => {
      if (pendingFilters !== job) return;
      if (!current(job) || filterPanel.open || current(facetCache)) {
        pendingFilters = null;
        return;
      }
      const stop = performance.now()+5;
      while (index < rows.length && performance.now()<stop) {
        const product = rows[index++];
        for (const definition of definitions) definition.values(product);
        if (definitions === projectorDefinitions) luminousFluxFor(product);
      }
      if (index < rows.length) return schedule();
      pendingFilters = null;
      categoryFacets(rows);
    };
    schedule();
  };
  const draw = () => {
    applyProjectorCollection();
    const branch = category === 'all' ? null : storefrontCategoryBranch(category);
    const categoryProducts = products.filter(product => !product.parentProductId && (!branch || branch.has(product.type)));
    currentRows = categoryProducts;
    // Shared links and history must apply their filters even with the panel collapsed.
    if (!filterPanel || filterPanel.open || selectedScreenSpecifications.size || selectedLuminousFlux.min || selectedLuminousFlux.max) {
      renderScreenSpecificationFilters(categoryProducts);
    } else {
      prepareCollapsedFilters(categoryProducts);
    }
    renderCatalogHeading();
    const brands = [...new Map(categoryProducts.map((product) => cleanBrand(product.brand)).filter(Boolean).map((value) => [value.toLocaleLowerCase('uk-UA'), value])).values()].sort((left, right) => left.localeCompare(right, 'uk'));
    syncPriceControls(categoryProducts);
    const selectedBrand = restoredBrand ?? brand.value;
    brand.innerHTML = '<option value="">Усі бренди</option>' + brands.map((value) => '<option value="' + escapeHtml(value) + '">' + escapeHtml(readableText(value)) + '</option>').join('');
    if (brands.includes(selectedBrand)){brand.value = selectedBrand;restoredBrand=null;}else if(!productsHydrating)restoredBrand=null;
    renderActiveCatalogFilters();
    const searchQuery = readableText(search.value);
    let shown = categoryProducts.filter((product) => {
      const promotion = (saleOnly || promotionOnly) && (promotionFor(product) || promotionByProductLink(product));
      return (!saleOnly || Boolean(promotion))
        && (!promotionOnly || Number(promotion?.id) === promotionOnly)
        && (!(restoredBrand||brand.value) || cleanBrand(product.brand) === (restoredBrand||brand.value))
        && (!priceMin?.value || Number(product.price) >= Number(priceMin.value))
        && (!price.value || Number(product.price) <= Number(price.value))
        && (!stock.checked || product.stock)
        && matchesSelectedScreenSpecifications(product)
        && matchesLuminousFlux(product);
    });
    const ranking=searchQuery ? rankStoreProducts(shown,searchQuery,{allowSimilar:!productsHydrating&&!catalogLoadFailed}) : null;
    if(finishSearch&&productsLoaded&&!productsHydrating&&!catalogLoadFailed){
      // Filters changed during loading should not produce a false catalog miss.
      finishSearch(search.value,!branch&&shown.length===categoryProducts.length?ranking:null);
    }
    if(ranking) shown=[...ranking.scores.keys()];
    // Товари, які можна купити зараз, завжди мають бути над недоступними.
    // Вибране сортування працює вже всередині кожної групи наявності.
    const availabilityRank = (product) => {
      if (product.availabilityStatus === 'limited_stock') return 1;
      if (!product.stock && product.availabilityStatus === 'under_order') return 2;
      if (product.stock) return 0;
      return 3;
    };
    const secondarySort = (left, right) => {
      if (sort.value === 'newest') return new Date(right.createdAt || 0) - new Date(left.createdAt || 0);
      if (sort.value === 'price-asc') return left.price - right.price;
      if (sort.value === 'price-desc') return right.price - left.price;
      if (sort.value === 'name') return left.name.localeCompare(right.name, 'uk');
      return 0;
    };
    shown.sort((left, right) => (searchQuery && !['newest','price-asc','price-desc','name'].includes(sort.value)
      ? ranking.scores.get(right) - ranking.scores.get(left) : 0)
      || availabilityRank(left) - availabilityRank(right) || secondarySort(left, right));
    const size = Number(pageSize?.value || 12);
    const pages = Math.max(1, Math.ceil(shown.length / size));
    if(!productsHydrating)page = Math.min(page, pages);
    const visible = shown.slice((page - 1) * size, page * size);
    catalogRecommendationPool = productsHydrating || catalogLoadFailed || projectorCollectionPending
      ? [] : catalogAlternatives(shown,visible,priceMin?.value,price.value,salePrice);
    if (document.getElementById('storefront-recommendations')) renderStorefrontRecommendations();
    const resultState=catalogResultState({count:shown.length,loading:productsHydrating,error:catalogLoadFailed});
    root.setAttribute('aria-busy',String(productsHydrating));
    const cards = visible.length ? visible.map(card).join('') : '';
    if (cards !== lastCards || !cards) root.innerHTML = cards ? cards : resultState==='loading'
      ? '<div class="catalog-search-empty catalog-loading" role="status"><h3>Завантажуємо товари категорії…</h3><p>Зачекайте, будь ласка. Перевіряємо товари за обраними фільтрами.</p></div>'
      : resultState==='error'
      ? '<div class="catalog-search-empty" role="alert"><h3>Не вдалося завантажити товари</h3><p>Це помилка завантаження, а не порожня категорія. Спробуйте ще раз.</p><button type="button" data-retry-catalog>Повторити завантаження</button></div>'
      : '<div class="catalog-search-empty"><h3>'
      + (searchQuery ? 'Не знайшли «' + escapeHtml(searchQuery) + '»' : 'За цими фільтрами товарів немає')
      + '</h3><p>Спробуйте коротшу назву, модель або артикул. Також перевірте обрані фільтри — вони можуть обмежувати результати.</p><button type="button" data-reset-empty-search>Скинути пошук і фільтри</button></div>';
    lastCards = cards;
    root.querySelector('[data-reset-empty-search]')?.addEventListener('click', () => document.getElementById('clearCatalogFilters').click());
    root.querySelector('[data-retry-catalog]')?.addEventListener('click',()=>location.reload());
    document.getElementById('resultCount').textContent = productsHydrating
      ? (catalogProductScope==='all'?'Завантажуємо решту каталогу…':'Завантажуємо решту товарів категорії…')
      : catalogLoadFailed ? 'Каталог завантажено не повністю. Оновіть сторінку для повторної спроби.'
      : (ranking?.approximate?'Можливі збіги · перевірте модель · ':'')+catalogCountLabel(shown.length);
    bind(root);
    if(!projectorCollectionPending){
      const url=catalogFilterUrl(location.href,{min:priceMin?.value||'0',max:price.value,brand:restoredBrand??brand.value,search:search.value,stock:stock.checked,sort:sort.value,size,page,specs:[...selectedScreenSpecifications].map(([id,values])=>[id,[...values]]),fluxMin:selectedLuminousFlux.min,fluxMax:selectedLuminousFlux.max});
      if(url.href!==location.href)history.replaceState(history.state,'',url);
      try{sessionStorage.setItem('technoroom-last-catalog-url',url.pathname+url.search)}catch{}
    }
    const seoCategory=storefrontCategories.find(entry=>entry.slug===canonicalCategorySlug(category));
    const details=catalogSeoDetails({category:seoCategory,params:new URLSearchParams(location.search),items:visible});
    updateCatalogSeo(document,details);
    if (pagination) {
      pagination.hidden = productsHydrating || catalogLoadFailed || pages <= 1;
      pagination.innerHTML = pagination.hidden ? '' : catalogPaginationMarkup(details,page,pages);
    }
  };

  root._catalogDraw = draw;
  hoverCards.addEventListener('change',draw);
  filterPanel?.addEventListener('toggle',()=>{
    if(filterPanel.open) renderScreenSpecificationFilters(currentRows);
  });
  activeCatalogFilters?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-clear-catalog-filter]');
    if (!button) return;
    const kind = button.dataset.clearCatalogFilter;
    const value = decodeURIComponent(button.dataset.filterValue || '');
    if (kind === 'search') search.value = '';
    if (kind === 'brand') {brand.value = '';restoredBrand=null;}
    if (kind === 'stock') stock.checked = false;
    if (kind === 'price') { price.value = ''; if (priceMin) priceMin.value = '0'; }
    if (kind === 'luminous') { selectedLuminousFlux.min = ''; selectedLuminousFlux.max = ''; }
    if (kind === 'spec') {
      const [selectedValue, id] = value.split('::');
      const selected = selectedScreenSpecifications.get(id);
      if (selected) { selected.delete(selectedValue); if (!selected.size) selectedScreenSpecifications.delete(id); }
    }
    if (kind === 'all') {
      restoredBrand=null;projectorCollectionPending=false;
      search.value = ''; brand.value = ''; price.value = ''; if (priceMin) priceMin.value = '0'; stock.checked = false;
      selectedScreenSpecifications.clear(); selectedLuminousFlux.min = ''; selectedLuminousFlux.max = '';
    }
    page = 1;
    draw();
  });
  screenSpecificationFilters?.addEventListener('change', (event) => {
    const luminousPreset = event.target.closest('[data-luminous-preset]');
    if (luminousPreset) {
      const [min, max] = luminousPreset.value.split(':');
      selectedLuminousFlux.min = min || ''; selectedLuminousFlux.max = max || '';
      page = 1;
      draw();
      return;
    }
    const luminous = event.target.closest('[data-luminous-flux]');
    if (luminous) {
      selectedLuminousFlux[luminous.dataset.luminousFlux] = luminous.value;
      page = 1;
      draw();
      return;
    }
    const input = event.target.closest('[data-screen-specification]');
    if (!input) return;
    const selected = selectedScreenSpecifications.get(input.dataset.screenSpecification) || new Set();
    if (input.checked) selected.add(input.value); else selected.delete(input.value);
    if (selected.size) selectedScreenSpecifications.set(input.dataset.screenSpecification, selected); else selectedScreenSpecifications.delete(input.dataset.screenSpecification);
    page = 1;
    draw();
  });
  filters.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-taxonomy-toggle]');
    if (toggle) {
      const group = toggle.closest('.catalog-taxonomy__group');
      const opened = group.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(opened));
      toggle.textContent = opened ? '−' : '+';
      return;
    }
    const button = event.target.closest('[data-catalog-taxonomy]');
    if (!button) return;
    category = button.dataset.catalogTaxonomy;
    restoredBrand=null;brand.value='';projectorCollectionPending=false;
    selectedScreenSpecifications.clear();
    selectedLuminousFlux.min = ''; selectedLuminousFlux.max = '';
    page = 1;
    const url = new URL(location.href);
    url.searchParams.delete('projector');
    for(const key of ['brand','specs','fluxMin','fluxMax','page'])url.searchParams.delete(key);
    if (category === 'all') url.searchParams.delete('category'); else url.searchParams.set('category', category);
    if(catalogProductScope!=='all'&&category!==catalogProductScope){location.href=url.href;return;}
    history.replaceState(history.state, '', url);
    draw();
  });
  const changePrice=changed=>{
    const bounds=catalogPriceBounds(priceMin?.value,price.value,changed);if(priceMin)priceMin.value=bounds.min;price.value=bounds.max;page=1;draw();
  };
  // Do not move the opposite bound while someone is still typing a multi-digit price.
  priceMin?.addEventListener('input',()=>{page=1;draw()});price.addEventListener('input',()=>{page=1;draw()});
  priceMin?.addEventListener('change',()=>changePrice('min'));price.addEventListener('change',()=>changePrice('max'));
  priceMinRangeControl?.addEventListener('input',()=>{if(priceMin)priceMin.value=priceMinRangeControl.value;changePrice('min')});
  priceRangeControl?.addEventListener('input',()=>{price.value=Number(priceRangeControl.value)===Number(priceRangeControl.max)?'':priceRangeControl.value;changePrice('max')});
  filters.querySelectorAll('[data-price-min],[data-price-max]').forEach(button=>button.addEventListener('click',()=>{
    if(priceMin)priceMin.value=button.dataset.priceMin||'0';price.value=button.dataset.priceMax??'';changePrice('max');
  }));
  [search, brand, stock, sort, pageSize].filter(Boolean).forEach((field) => field.addEventListener(field === stock || field === brand || field === sort || field === pageSize ? 'change' : 'input', () => { if(field===brand)restoredBrand=null;page = 1; draw(); }));
  pagination?.addEventListener('click', (event) => {
    const control = event.target.closest('[data-catalog-page]');
    if (!control || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    page += control.dataset.catalogPage === 'next' ? 1 : -1;
    draw();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('clearCatalogFilters').addEventListener('click', () => {
    restoredBrand=null;projectorCollectionPending=false;
    search.value = ''; brand.value = ''; price.value = ''; if(priceMin) priceMin.value = '0'; stock.checked = false; sort.value = 'popular'; selectedScreenSpecifications.clear(); selectedLuminousFlux.min = ''; selectedLuminousFlux.max = ''; page = 1; draw();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted){const saved=readCatalogFilterState(new URL(location.href).searchParams);restoreFilters(saved);page=saved.page;draw();}});
  draw();
  const initialTree = storefrontTree;
  loadStorefrontCategories().then(() => { if (initialTree !== storefrontTree) draw(); });
};


