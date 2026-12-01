import {specificationContentProblems} from '../public/supplier-specification-parser.js';

const decode=value=>String(value).replace(/&#(x[\da-f]+|\d+);/giu,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(nbsp|amp|lt|gt|quot|apos|times|ndash|mdash|rsquo|sup2);/gu,(_,n)=>({nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",times:'×',ndash:'–',mdash:'—',rsquo:'’',sup2:'²'})[n]);
const text=value=>decode(String(value).replace(/<[^>]*>/gu,' ')).replace(/\s+/gu,' ').trim();
export function parseEpsonRepairSource(html,{url,sku}={}){
  const address=new URL(url);
  if(address.protocol!=='https:'||address.hostname!=='www.epson.ua'||!/^\/(printers|scanners)\//u.test(address.pathname)||!address.pathname.endsWith('-'+String(sku).toLowerCase()))throw Error('Unexpected exact-SKU manufacturer URL');
  const products=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/giu)].flatMap(m=>{try{const parsed=JSON.parse(m[1]);return Array.isArray(parsed)?parsed:[parsed];}catch{return [];}}).filter(p=>p['@type']==='Product');
  const product=products.find(p=>p.sku===sku);
  if(!product)throw Error('Manufacturer SKU mismatch');
  const visible=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu,'');
  const title=text(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu.exec(visible)?.[1]||'');
  if(!title||title!==text(product.name))throw Error('Manufacturer model title mismatch');
  const rows=[...visible.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/giu)].map(m=>({label:text(m[1]),value:text(m[2])}));
  if(rows.length<10)throw Error('Detailed manufacturer rows missing');
  const body=text(visible),start=body.indexOf('Де купити'),end=body.indexOf('Технічні характеристики');
  return {url,sku,title,rows,features:start>=0&&end>start?body.slice(start,end):''};
}

// A narrow repair pass: existing unreviewed sibling fields remain unreviewed.
// Corrupted supplier paragraphs are backed up by the maintenance transaction.
export function prepareEpsonManufacturerRepair(product,source){
  if(product.sku!==source.sku||!/epson/iu.test(product.brand))throw Error('Product identity mismatch');
  const before=product.specifications,after={...before},evidence=[],warnings=[];
  const protectedKeys=new Set([...Object.keys(product.manual_overrides?.specifications||{}),...(product.manual_overrides?.reviewed_specifications||[])]);
  if(product.manual_overrides?.verified_specifications)throw Error('Already reviewed table');
  const get=label=>{const rows=source.rows.filter(r=>r.label===label);if(new Set(rows.map(r=>r.value)).size>1)throw Error('Conflicting manufacturer field: '+label);return rows[0]?.value||'';};
  const put=(key,value,proof)=>{if(protectedKeys.has(key)){if(before[key]!==value)warnings.push({key,reason:'Existing manual protection preserved'});return;}after[key]=value;evidence.push({key,source:proof});};
  const remove=key=>{if(protectedKeys.has(key))throw Error('Suspicious field is manually protected');delete after[key];};
  const problems=specificationContentProblems(before);
  if(!problems.length)throw Error('No suspicious rows to repair');
  for(const problem of problems)remove(problem.key);

  const formats=[...get('Формати паперу').matchAll(/(?<![\p{L}\p{N}])A[0-8]\+?(?![\p{L}\p{N}])/gu)].map(m=>m[0]);
  if(formats.length)put('Формати паперу',[...new Set(formats)].join(', '),'Формати паперу');
  const printing=get('Метод друку')||get('Метод друку (ColorWorks)');
  const technology=/Impact dot matrix/iu.test(printing)?'Матрична':/Thermal line printing/iu.test(printing)?'Прямий термодрук':/PrecisionCore|Micro Piezo|inkjet|Piezo electric/iu.test(printing)?'Струменева':get('Технологія друку')==='Thermal transfer'?'Термотрансферна':'';
  if(technology)put('Технологія друку',technology,'Метод друку / Технологія друку');
  const scanner=get('Тип сканера'),sensor=get('Оптичний датчик');
  const scannerType=/Sheetfed Scanner/iu.test(scanner)?'Протяжний':/Mobile Scanner/iu.test(scanner)?'Мобільний':/Flatbed Scanner/iu.test(scanner)?'Планшетний':/Contact image sensor \(CIS\)/iu.test(scanner)?'CIS':'';
  if(scannerType)put('Тип сканера',scannerType,'Тип сканера');
  if(/\bCIS\b/iu.test(sensor))put('Тип матриці','CIS','Оптичний датчик');
  const resolution=(xLabel,yLabel,key)=>{
    const x=get(xLabel),y=get(yLabel);
    if(/^\d{2,4}$/u.test(x)&&/^\d{2,4}$/u.test(y)&&Number(x)>=75&&Number(y)>=75&&Number(x)<=9600&&Number(y)<=9600){put(key,x+' × '+y+' dpi',xLabel+' + '+yLabel);return true;}
    return false;
  };
  const hasPrint=resolution('Роздільна здатність друку - (горизонтальна) dpi','Роздільна здатність друку - (вертикальна) dpi','Роздільна здатність друку');
  const hasAdf=Boolean(get('Оптична роздільна здатність АПД - Горизонтальна'));
  const scanKey=scannerType==='Планшетний'&&hasAdf?'Роздільна здатність сканування (планшет), оптична':'Роздільна здатність сканування, оптична';
  const hasScan=resolution('Оптична роздільна здатність 2 - (Горизонтальна)','Оптична роздільна здатність 2 - (Вертикальна)',scanKey);
  const hasAdfScan=hasAdf&&resolution('Оптична роздільна здатність АПД - Горизонтальна','Оптична роздільна здатність АПД - Вертикальна',hasScan?'Роздільна здатність сканування (АПД), оптична':'Роздільна здатність сканування, оптична');
  if((hasPrint||hasScan||hasAdfScan)&&Object.hasOwn(before,'Роздільна здатність'))remove('Роздільна здатність');
  const standalone=/\/scanners\//u.test(new URL(source.url).pathname);
  const duplex=get('Дуплексне сканування')||get('Двостороннє сканування');
  if(standalone&&/^(Yes|No)$/iu.test(duplex)){
    put('Двостороннє сканування',/^Yes$/iu.test(duplex)?'Так':'Ні','Дуплексне сканування');
    for(const key of ['Дуплексний друк','Двосторонній друк'])if(Object.hasOwn(before,key))remove(key);
  }
  const thermalSpeed=/Швидкість друку\s+(\d+(?:[.,]\d+)?)\s*мм\/с/iu.exec(source.features)?.[1];
  const labelSpeed=get('Швидкість друку ColorWorks - Макс. мм/с')||/^(\d+(?:[.,]\d+)?) mm\/sec$/u.exec(get('Швидкість друку'))?.[1];
  if(thermalSpeed||labelSpeed)put('Швидкість друку',(thermalSpeed||labelSpeed)+' мм/с','Explicit mm/s source row or feature');
  if(source.title.startsWith('Epson WorkForce DS-80W')&&/до 4 секунд на сторінку/iu.test(source.features))put('Швидкість сканування','До 4 с/стор.','Висока швидкість сканування');
  // Do not publish this supplier's pages/second as lines/second by guesswork.
  if(source.title.startsWith('TM-U220A')&&/стор\/сек/iu.test(String(before['Швидкість друку']||''))){remove('Швидкість друку');warnings.push({key:'Швидкість друку',reason:'Supplier uses pages/second; exact line-rate evidence still required'});}
  if(source.title.startsWith('TM-U220A')){
    for(const key of Object.keys(after))if(/^інтерфейс$/iu.test(key)&&String(after[key]).length>60)remove(key);
    if(/Serial/u.test(source.title))put('Інтерфейси','Послідовний (Serial)','Exact SKU title');
  }
  if(!evidence.length)throw Error('No explicit manufacturer facts for repair');
  const remaining=specificationContentProblems(after);if(remaining.length)throw Error('Unresolved malformed rows');
  const name='Epson '+source.title.replace(/^Epson\s+/u,'').replace(/EcoTank (?:Home\+?|Business\+) /u,'EcoTank ').replace(/\s*\((?:Continental|incl\.|with stand).*$/u,'').replace(/:\s.*$/u,'');
  const functions=get('Багатофункціональність');
  const kind=standalone?(scannerType==='Мобільний'?'мобільний сканер':scannerType==='Протяжний'?'протяжний сканер документів':'планшетний сканер'):technology==='Термотрансферна'?'термотрансферний принтер етикеток':/Print, Scan, Copy/iu.test(functions)?'струменевий багатофункціональний пристрій для друку, сканування та копіювання':technology==='Матрична'?'матричний принтер':/TM-/u.test(source.title)?'принтер чеків':technology==='Струменева'?'струменевий принтер':'принтер';
  let description=name+' — '+kind+'.';
  if(formats.length)description+=' Підтримувані формати паперу: '+[...new Set(formats)].join(', ')+'.';
  if(thermalSpeed||labelSpeed)description+=' Швидкість друку — до '+(thermalSpeed||labelSpeed)+' мм/с.';
  if(product.manual_overrides?.description||product.manual_overrides?.reviewed_description)throw Error('Description is manually protected');
  const changed=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(key=>JSON.stringify(before[key])!==JSON.stringify(after[key]));
  const reviewedKeys=[...new Set([...changed,...evidence.map(e=>e.key)])];
  const manual_overrides={...product.manual_overrides,reviewed_specifications:reviewedKeys,reviewed_description:true};
  const words=[description,...reviewedKeys.filter(k=>Object.hasOwn(after,k)).flatMap(k=>[k,after[k]])].join(' ').split(/\s+/u).length;
  if(words>190)throw Error('Concise source budget exceeded');
  return{id:product.id,sku:product.sku,brand:product.brand,name:product.name,category:product.category,before:{specifications:before,description:product.description,manual_overrides:product.manual_overrides},after:{specifications:after,description,manual_overrides},reviewed:{source:source.url,keys:reviewedKeys,protectDescription:true},evidence:{title:source.title,fields:evidence,warnings,words,changedKeys:changed,removedFragments:problems.map(p=>p.key)}};
}
