import {reportableTerm} from '../public/search-term.js';

const sites=new Set(['https://technoroom.com.ua','https://www.technoroom.com.ua']);
let minute=-1,received=0;

export async function collectSearch(request,response,db){
  response.setHeader('Cache-Control','no-store');
  const {origin,'content-type':type,'sec-fetch-site':site}=request.headers;
  if(!sites.has(origin)||(site&&site!=='same-origin')||!/^application\/json(?:;|$)/i.test(type||'')){
    return response.status(403).end();
  }
  const {term:raw,outcome}=request.body??{};
  const term=reportableTerm(raw);
  if(!term||!['match','empty','similar'].includes(outcome))return response.status(400).end();
  // Bound writes per warm instance without identifying or tracking visitors.
  const current=Math.floor(Date.now()/60000);
  if(minute!==current){minute=current;received=0;}
  if(++received>120)return response.status(429).end();
  try{
    const {error}=await db.rpc('record_store_search',{p_term:term,p_outcome:outcome});
    return response.status(error?503:204).end();
  }catch{return response.status(503).end();}
}
