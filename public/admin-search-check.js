import {readableText,compactProductName} from './product-seo.js?v=20261127-price-request';
import {normalizeSearch,rankStoreProducts} from './store-search.js?v=20270101-report';

// Rank each group independently so a hidden exact match cannot suppress the
// similar results that a customer would actually see.
export function checkCatalogSearch(products,query){
  if(normalizeSearch(query).replaceAll(' ','').length<2)return [];
  const groups=[
    {label:'У каталозі',items:[]},
    {label:'Приховані товари',items:[]},
    {label:'Модифікації',items:[]},
  ];
  for(const row of products){
    const group=groups[row.parent_product_id?2:row.is_active?0:1];
    group.items.push({
      row,sku:readableText(row.sku??''),brand:readableText(row.brand??''),
      name:compactProductName(row.name,row.sku,row.brand),
      get description(){return readableText(String(row.description||'').replace(/<!--technoroom-rich-text:v1-->/g,'').replace(/<[^>]*>/g,' '));},
    });
  }
  return groups.map(({label,items})=>{
    const {scores,approximate}=rankStoreProducts(items,query);
    const matches=[...scores].sort((a,b)=>b[1]-a[1]).map(([item,score])=>({
      product:item.row,descriptionOnly:score===0
    }));
    return {label,approximate,matches};
  });
}

const stockLabels={in_stock:'В наявності',limited_stock:'Закінчується',under_order:'Під замовлення',
  needs_confirmation:'Наявність уточнюється',out_of_stock:'Немає в наявності'};

export function renderSearchCheck(host,products,query,{edit,inventory}){
  const element=(tag,text)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    return node;
  };
  const groups=checkCatalogSearch(products,query);
  const heading=element('h4','Результати перевірки «'+query+'»');
  const columns=element('div','');
  columns.className='owner-report-details';
  host.replaceChildren(heading,columns);
  if(!groups.length){host.textContent='Введіть щонайменше дві літери або цифри.';return;}
  for(const {label,approximate,matches} of groups){
    const article=element('article','');
    article.append(element('h3',label+' · '+matches.length));
    columns.append(article);
    if(approximate)article.append(element('strong','Лише схожі збіги'));
    if(!matches.length){article.append(element('span','Збігів немає'));continue;}
    const more=element('button','Показати ще');
    more.type='button';
    article.append(more);
    let offset=0;
    const next=()=>{
      for(const {product,descriptionOnly} of matches.slice(offset,offset+5)){
        const entry=element('div','');
        const button=element('button',product.name);
        button.type='button';
        button.title='Відкрити картку товару';
        button.onclick=()=>edit(product.id);
        const info=[product.sku||'Без SKU',stockLabels[inventory(product)]];
        if(product.parent_product_id)info.push(product.is_active?'Активний варіант':'Прихований варіант','Основний товар №'+product.parent_product_id);
        if(descriptionOnly)info.push('Збіг за описом');
        entry.append(button,element('small',info.filter(Boolean).join(' · ')));
        article.insertBefore(entry,more);
      }
      offset+=5;
      if(offset>=matches.length)more.remove();
    };
    more.onclick=next;
    next();
  }
}
