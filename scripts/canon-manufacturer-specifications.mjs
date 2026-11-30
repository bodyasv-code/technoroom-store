// Canon's Ukrainian specification pages expose explicit detailed list rows.
// Do not infer product facts from page prose, headings, URLs or other models.
const decode=value=>String(value).replace(/&#(x[\da-f]+|\d+);/giu,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(nbsp|amp|lt|gt|quot|apos|times|ndash|mdash|rsquo|lsquo|deg|sup2);/gu,(_,n)=>({nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",times:'×',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',deg:'°',sup2:'²'})[n]);
const text=value=>decode(String(value).replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/giu,'').replace(/<(?:br\b[^>]*|\/p)>/giu,'; ').replace(/<[^>]+>/gu,' ')).replace(/\s+/gu,' ').trim().replace(/;\s*$/u,'');
export function parseCanonManufacturerSpecifications(html,{model,url}={}){
  const address=new URL(url);
  if(address.protocol!=='https:'||!['www.canon.ua','www.canon-europe.com'].includes(address.hostname)||!/^\/printers\/[a-z0-9-]+\/specifications\/$/u.test(address.pathname))throw Error('Unexpected manufacturer source');
  const title=text(/<title\b[^>]*>([\s\S]*?)<\/title>/iu.exec(html)?.[1]||'');
  const expected=String(model||'').replace(/\s+/gu,'');
  if(!/^[a-z\d]+$/iu.test(expected)||!new RegExp('(?<![\\p{L}\\p{N}])'+expected.replace(/([a-z])(?=\d)/giu,'$1\\s*')+'(?![\\p{L}\\p{N}])','iu').test(title))throw Error('Manufacturer model mismatch');
  const rows=[];let section='';
  const records=html.match(/<h3\b[^>]*>[\s\S]*?<\/h3>|<li\b[^>]*class="product-specification-detail__list-line\b[^"]*"[^>]*>[\s\S]*?<\/li>/giu)||[];
  for(const record of records){
    if(/^<h3/iu.test(record)){section=text(record);continue;}
    const label=text(/<div\b[^>]*class="[^"\n]*product-specification-detail__list-key[^"]*"[^>]*>([\s\S]*?)<\/div>/iu.exec(record)?.[1]||'');
    const valueMatch=/<div\b[^>]*class="[^"\n]*product-specification-detail__list-value[^"]*"[^>]*>([\s\S]*)<\/div>\s*<\/div>\s*<\/li>/iu.exec(record);
    const value=text(valueMatch?.[1]||'');
    if(label&&value)rows.push({section,label,value});
  }
  if(rows.length<12)throw Error('Detailed manufacturer table missing');
  return {url,model,title,rows};
}

export function curateCanonManufacturerContent(source,{english}={}){
  if(!source?.rows?.length||!source.model)throw Error('Verified manufacturer rows required');
  if(!/^(?:GX\d+|GM\d+|G\d+|E\d+|MG\d+S?|TS\d+i?)$/iu.test(source.model))throw Error('Unsupported printer family');
  if(english&&english.model!==source.model)throw Error('Supplementary model mismatch');
  const warnings=[],specifications={};
  const get=(...labels)=>{
    const matches=source.rows.filter(row=>labels.includes(row.label));
    if(matches.length>1&&new Set(matches.map(row=>row.value)).size>1)throw Error('Conflicting manufacturer rows: '+labels.join('/'));
    return matches[0]?.value||'';
  };
  const englishValue=label=>english?.rows?.find(row=>row.label===label)?.value||'';
  if(!/FINE|чорнильн|друкуюч|друкувальн/iu.test(get('Технологія друку'))||/лазер/iu.test(get('Технологія друку')))throw Error('Inkjet technology not established');
  const put=(key,value)=>{if(value)specifications[key]=value.replace(/\s*\{foot\}\s*/gu,' ').trim();};
  const resolution=value=>value.replace(/\s*[xх×]\s*/gu,' × ').replace(/точок(?:\s+на\s+дюйм|\/дюйм)/giu,'dpi');
  const rate=(label,enLabel)=>{
    const value=get(label),number=/(\d+(?:[.,]\d+)?)/u.exec(value)?.[1];
    if(!number)return '';
    const supplemental=englishValue(enLabel),other=/(\d+(?:[.,]\d+)?)/u.exec(supplemental)?.[1];
    if(other&&Number(other.replace(',','.'))!==Number(number.replace(',','.'))){warnings.push({label,reason:'Manufacturer rate disagreement',value,supplemental});return '';}
    if(/(?:зобр(?:ажень)?\.?|зображень)\s*\/\s*хв/iu.test(value))return 'Приблизно '+number+' зобр./хв';
    if(/\bipm\b/iu.test(supplemental)&&Number(other?.replace(',','.'))===Number(number.replace(',','.')))return 'Приблизно '+number+' зобр./хв';
    warnings.push({label,reason:'Unconfirmed rate unit',value});return '';
  };
  const scanner=Boolean(get('Тип сканера')),mono=/^GM4040$/iu.test(source.model);
  put('Тип пристрою',scanner?'БФП':'Принтер');
  put('Технологія друку','Струменева');
  put('Тип друку',mono?'Монохромний':'Кольоровий');
  const formats=get('Формати паперу');
  if(/(?<![\p{L}\p{N}])[AА]4(?![\p{L}\p{N}])/u.test(formats)&&!/(?<![\p{L}\p{N}])[AА][0-3](?![\p{L}\p{N}])/u.test(formats))put('Формат','A4');
  put('Роздільна здатність друку',resolution(get('Роздільна здатність друку')));
  put('Швидкість монохромного друку',rate('Швидкість монохромного друку','Mono Print Speed'));
  const colour=rate('Швидкість кольорового друку','Colour Print Speed');
  put('Швидкість кольорового друку',colour+(colour&&mono?' (із додатковим кольоровим картриджем)':''));
  put('Швидкість фотодруку',get('Швидкість друку фотографій'));
  const duplex=get('Двосторонній друк');
  if(/автоматичн/iu.test(duplex))put('Двосторонній друк','Автоматичний');
  else if(/вручну|ручн/iu.test(duplex))put('Двосторонній друк','Ручний');
  else if(duplex){put('Двосторонній друк','Режим уточнюється');put('Папір для двостороннього друку',duplex);warnings.push({label:'Двосторонній друк',reason:'Paper formats do not establish duplex mode',value:duplex});}
  put('Роздільна здатність сканування, оптична',resolution(get('Роздільна здатність сканера (оптична)')));
  const copies=get('Кілька копій');
  if(copies){const n=/^(?:макс\.?\s*)?(\d+)\s*коп(?:ій|ії)(?:\s*\(макс\.?\))?$/iu.exec(copies)?.[1];if(!n)throw Error('Invalid copy count');put('Максимальна кількість копій',n);}
  put('Масштаб копіювання',get('Масштаб копіювання'));
  const wireless=get('Безпроводова локальна мережа');
  const connectivity=[get('Стандартний інтерфейс','Інтерфейс'),get('Дротова локальна мережа'),wireless].join(' ');
  // Some exact-model pages miss one "1" in IEEE802.11. Require both their
  // explicit Wi-Fi function and a separate WLAN/WPA row in that case.
  const wifi=/Wi.?Fi|802\.11/iu.test(connectivity)||Boolean(wireless&&/WPA/iu.test(wireless)&&/Wi.?Fi/iu.test(get('Функції')));
  const interfaces=[/\bUSB\b/iu.test(connectivity)?'USB':'',/ethernet|10BASE|100BASE/iu.test(connectivity)?'Ethernet':'',wifi?'Wi-Fi':''].filter(Boolean);
  if(!interfaces.length)warnings.push({label:'Інтерфейси',reason:'No explicit manufacturer connectivity row'});
  put('Інтерфейси',interfaces.join(', '));
  const ink=get('Стандартні чорнильниці','Стандартні чорнильні картриджі');
  // Preserve the complete standard/optional distinction; no yield or package
  // quantity is inferred from a consumable code.
  put('Стандартні чорнильниці / картриджі',ink.replace(/<([A-Z]+)>/gu,'($1)'));
  if(mono)put('Кольоровий друк','З додатковим картриджем '+get('Додаткові чорнильні картриджі XL').replace(/;\s*/gu,' / '));
  put('Картридж для технічного обслуговування',get('Картридж для технічного обслуговування'));
  put('Дисплей',get('Тип і розмір дисплея'));
  put('Місткість подавання паперу',get('Максимальна кількість паперу для завантаження'));
  put('Габарити (Ш × Г × В)',get('Габаритні розміри (Ш × Г × В)'));
  put('Маса',get('Вага'));
  const family=/^GX/iu.test(source.model)?'MAXIFY':'PIXMA';
  const description='Canon '+family+' '+source.model+' — струменевий '+(scanner?'багатофункціональний пристрій для друку, сканування та копіювання':'принтер')+'. '+
    (mono?'Основний режим — чорно-білий друк; кольоровий доступний із додатковим картриджем. ':'')+
    (interfaces.length?'Підключення: '+interfaces.join(', ')+'. ':'')+
    (/багаторазовими чорнильницями/iu.test(get('Технологія друку'))?'Має чорнильні ємності для повторного заправлення.':'Використовує картриджі Canon FINE.');
  // Keep concise factual content; lengthy unsupported prose is never copied.
  const words=()=>[description,...Object.entries(specifications).flat()].join(' ').split(/\s+/u).filter(Boolean).length;
  for(const key of ['Габарити (Ш × Г × В)','Маса','Масштаб копіювання','Місткість подавання паперу','Дисплей','Швидкість фотодруку']){if(words()<=195)break;delete specifications[key];}
  if(words()>200||Object.keys(specifications).length<10)throw Error('Manufacturer content needs manual curation');
  return {specifications,description,warnings,words:words()};
}
