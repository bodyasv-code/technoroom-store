import {duplicateTailScope} from './specification-duplicate-tails.js?v=20261127-cleanup';
import {isSpecificationLabel} from './supplier-specification-parser.js?v=20261127-cleanup';

const plain=value=>String(value??'').normalize('NFKC').replace(/\s+/gu,' ').trim();
const identity=value=>plain(value).toLocaleLowerCase('uk-UA').replace(/\s*[:：]+$/u,'').replace(/\s*\(інше значення \d+\)$/u,'');
// These labels have an explicit meaning even when a supplier paragraph was
// split at the wrong colon. Values, modes and units are never inferred here.
const aliases=new Map([
  ['Маса, кг)','Маса (кг)'],['Маса, кг):','Маса (кг)'],
  ['Принтер (швидкість друку','Швидкість друку'],
  ['Копір (швидкість','Швидкість копіювання'],
  ['Копsр (швидкість','Швидкість копіювання'],
  ['Копыр (швидкість','Швидкість копіювання'],
  ['Сканер (швидкість','Швидкість сканування'],
  ['Сканер (дозвіл','Роздільна здатність сканування'],
  ['Сканер кольоровий (швидкість одностороннього сканування','Швидкість одностороннього сканування'],
  ['max у копій','Максимальна кількість копій'],
  [', max у копій','Максимальна кількість копій'],
  ['"ОС','ОС'],['" Інтерфейс','Інтерфейс'],
].map(([from,to])=>[identity(from),to]));
const scalar=value=>typeof value==='string'||typeof value==='number'&&Number.isFinite(value);
// Compare colon spacing only for exact reconstruction; case is significant
// in both units and values (mW and MW must never be treated as equal).
const reconstructed=value=>plain(value).replace(/\s*[:：]\s*/gu,':');
function simpleValue(key,value){
  if(!scalar(value)||!plain(value))return false;
  const text=plain(value);
  if(key==='Маса (кг)')return /^\d+(?:[.,]\d+)?$/u.test(text);
  if(key==='Максимальна кількість копій')return /^(?:до\s+)?\d+(?:\s*[-–]\s*\d+)?(?:\s*(?:копій|копії|стор\.?))?$/iu.test(text);
  if(/швидкість|здатність/iu.test(key)){
    if(text.length>180||/https?:|див\s+інфо|(?:дозвіл|роздільна здатність|max|копій|масштаб|глибина|формат файлів)\s*:/iu.test(text))return false;
    // Qualified monochrome/colour rates remain part of the same measurement.
    return !/[\p{L})]\s*[:：]/u.test(text.replace(/(?:колір|кольоровий режим|ч\/б)\s*[:：]/giu,''));
  }
  return true;
}

export function planSpecificationLabelRepairs(product={}){
  const before=product.specifications;
  if(!before||typeof before!=='object'||Array.isArray(before))return {after:before,changes:[]};
  const after={...before},changes=[];
  if(!duplicateTailScope(product)||product.manual_overrides?.verified_specifications)return {after,changes};
  const reviewed=product.manual_overrides?.reviewed_specifications;
  const protectedKeys=new Set([...Object.keys(product.manual_overrides?.specifications||{}),...(Array.isArray(reviewed)?reviewed:[])].map(identity));
  const entries=Object.entries(before);
  // Delete a broken label only when the complete text it encodes already
  // exists in one unambiguous, well-formed sibling field.
  for(const [key,value] of entries){
    if(isSpecificationLabel(key)||protectedKeys.has(identity(key))||!scalar(value))continue;
    const matches=entries.filter(([target,expected])=>target!==key&&isSpecificationLabel(target)&&scalar(expected)
      &&plain(key).startsWith(plain(target)+' ')
      &&reconstructed(plain(key).slice(plain(target).length+1)+':'+value)===reconstructed(expected));
    if(matches.length!==1)continue;
    const [target]=matches[0];
    if(entries.filter(([other])=>identity(other)===identity(target)).length!==1)continue;
    delete after[key];changes.push({kind:'split-duplicate',key,target,before:value});
  }
  for(const [key,value] of entries){
    if(!Object.hasOwn(after,key)||protectedKeys.has(identity(key)))continue;
    const target=aliases.get(identity(key));
    if(!target||protectedKeys.has(identity(target))||!simpleValue(target,value))continue;
    const existing=Object.entries(after).filter(([other])=>other!==key&&identity(other)===identity(target));
    if(existing.some(([,other])=>!scalar(other)||plain(other)!==plain(value)))continue;
    if(!existing.length)Object.defineProperty(after,target,{value,enumerable:true,writable:true,configurable:true});
    delete after[key];changes.push({kind:'label',key,target,before:value});
  }
  return {after,changes};
}
