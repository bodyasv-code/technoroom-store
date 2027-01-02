// Reject the entire input instead of keeping fragments of contact details.
export function reportableTerm(raw) {
  if(typeof raw!=='string'||raw.length>96)return '';
  const term=raw.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
  if(term.length<2||term.length>64||term.split(' ').length>8||
    !/^[a-zа-яіїєґ0-9 ./'’_-]+$/u.test(term)||!/[a-zа-яіїєґ0-9]{2}/u.test(term)||
    /\d{7}/.test(term.replace(/[\s./_-]/g,''))||
    /(?:https?|www\.|\.{2}|[.][a-zа-яіїєґ]{2,}(?:$|[ /])|телефон|зателефон|viber|telegram|whatsapp|gmail|вулиця|адреса)/u.test(term))return '';
  return term;
}
