import {analyticsChoice} from './analytics-choice.js';
import {reportableTerm} from './search-term.js';

const pending='technoroom-search-submit';
const allowed=win=>['www.technoroom.com.ua','technoroom.com.ua'].includes(win.location.hostname)
  && analyticsChoice(win)==='granted';

export function rememberSearch(raw,win=window) {
  try {
    win.sessionStorage.removeItem(pending);
    const term=reportableTerm(raw);
    if(term&&allowed(win))win.sessionStorage.setItem(pending,JSON.stringify({term,at:Date.now()}));
  }catch{} // Storage restrictions must never interrupt navigation.
}

function send(win,term,outcome) {
  if(!term||!allowed(win))return;
  try {
    win.fetch('/api/inquiries?kind=search',{method:'POST',credentials:'omit',referrerPolicy:'origin',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({term,outcome}),keepalive:true}).catch(()=>{});
  }catch{}
}

export function selectedSuggestion(raw,similar,win=window) {
  send(win,reportableTerm(raw),similar?'similar':'match');
}

// Consume on arrival, even if loading fails. Subsequent redraws, shared links
// and reloads cannot turn into extra searches.
export function takeSearchSubmission(raw,win=window) {
  try {
    const saved=win.sessionStorage.getItem(pending);
    if(!saved)return;
    win.sessionStorage.removeItem(pending);
    const navigation=win.performance?.getEntriesByType?.('navigation')?.[0];
    if(navigation&&navigation.type!=='navigate')return;
    const {term,at}=JSON.parse(saved);
    if(!term||term!==reportableTerm(raw)||!allowed(win)||!Number.isFinite(at)||at>Date.now()||Date.now()-at>60000)return;
    let finished=false;
    return (query,ranking)=>{
      if(finished)return;
      finished=true;
      if(!ranking||reportableTerm(query)!==term||Date.now()-at>60000)return;
      send(win,term,!ranking.scores.size?'empty':ranking.approximate?'similar':'match');
    };
  }catch{}
}
