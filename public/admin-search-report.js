export function mountSearchReport(host,db,catalog){
  const period=host.querySelector('select'),refresh=host.querySelector('button');
  const status=host.querySelector('[role=status]'),lists=host.querySelector('[data-search-lists]');
  let owner=null,sequence=0;
  const form=host.querySelector('[data-search-check]');
  const input=form.querySelector('input'),result=host.querySelector('[data-check-result]');
  let checked='',revision=0;
  function clearCheck(){
    revision++;
    checked='';
    result.hidden=true;
    result.replaceChildren();
    form.querySelector('[data-clear]').hidden=true;
  }
  async function check(term){
    if(!owner||location.hash!=='#reports')return;
    const current=++revision;
    checked=input.value=term.trim();
    result.hidden=false;
    form.querySelector('[data-clear]').hidden=false;
    const {catalogReady,catalogError,products}=catalog.state();
    if(!catalogReady){
      result.textContent=catalogError?'Не вдалося завантажити каталог. Повторіть завантаження у розділі «Товари».':'Завантажуємо каталог…';
      return;
    }
    result.textContent='Перевіряємо товари…';
    try{
      const {renderSearchCheck}=await import('./admin-search-check.js');
      if(current===revision)renderSearchCheck(result,products,checked,catalog);
    }catch{
      if(current===revision)result.textContent='Не вдалося перевірити запит. Спробуйте ще раз.';
    }
  }
  form.onsubmit=event=>{event.preventDefault();check(input.value);};
  form.onreset=clearCheck;
  input.oninput=clearCheck;
  const element=(tag,text,style)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if(style)node.className=style;
    return node;
  };
  function column(title,rows){
    const article=document.createElement('article');
    article.append(element('h3',title));
    if(!rows.length)article.append(element('p','Таких запитів немає.','owner-report-empty'));
    const list=element('ol','','owner-report-list');
    for(const [term,count] of rows){
      const item=document.createElement('li'),link=element('a',term);
      link.href='/catalog?search='+encodeURIComponent(term);
      link.target='_blank';
      link.rel='noopener noreferrer';
      const inspect=element('button','Перевірити');
      inspect.type='button';
      inspect.setAttribute('aria-label','Перевірити «'+term+'» в адмінці');
      inspect.onclick=()=>{
        check(term);
        input.focus({preventScroll:true});
        form.scrollIntoView({block:'center'});
      };
      item.append(link,element('b',count),inspect);
      list.append(item);
    }
    article.append(list);
    return article;
  }
  async function load(){
    const current=++sequence;
    lists.replaceChildren();
    status.textContent='';
    if(!owner||location.hash!=='#reports'){form.reset();return;}
    refresh.disabled=true;
    status.textContent='Завантажуємо статистику пошуку…';
    try{
      const {data,error}=await db.rpc('store_search_report',{p_days:Number(period.value)});
      if(current!==sequence)return;
      if(error)throw error;
      if(!data.total){status.textContent='За цей період ще немає запитів.';return;}
      const share=(100*data.empty/data.total).toLocaleString('uk-UA',{maximumFractionDigits:1});
      status.textContent='Усього запитів — '+data.total+' · Без результатів — '+data.empty+' ('+share+'%) · Лише схожі — '+data.similar;
      lists.append(column('Популярні запити',data.popular),column('Без результатів',data.misses),
        column('Лише схожі товари',data.alternatives));
    }catch(error){
      if(current===sequence)status.textContent=['PGRST202','42883'].includes(error?.code)
        ?'Для звіту потрібне оновлення бази даних.':'Не вдалося завантажити звіт. Спробуйте оновити його.';
    }finally{if(current===sequence)refresh.disabled=false;}
  }
  window.addEventListener('hashchange',load);
  period.onchange=refresh.onclick=load;
  function setOwner(id){
    owner=id;
    host.hidden=!owner;
    load();
  }
  setOwner.checkSession=id=>{if(owner&&owner!==id)setOwner(null);};
  setOwner.catalogChanged=()=>{if(checked)check(checked);};
  return setOwner;
}
