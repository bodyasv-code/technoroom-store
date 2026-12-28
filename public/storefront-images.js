import {previewMap} from './storefront-preview-map.js?v=20261228-cards';

const origin='https://yioxzymgswewjphkuxjs.supabase.co';
const prefix='/storage/v1/object/public/product-images/';
export function previewUrl(source,role,imagePath){
  if(typeof source!=='string')return source;
  // The proxy URL is stable across uploads. Only the underlying path identifies the photo.
  const proxied=role==='card' && /^(?:https:\/\/www\.technoroom\.com\.ua)?\/api\/product-image\?id=\d+$/.test(source);
  const file=proxied && imagePath?.startsWith('https://') ? imagePath :
    source.startsWith(origin+prefix) ? source.slice((origin+prefix).length) : null;
  if(!file)return source;
  if(!Object.hasOwn(previewMap,file)||!Object.hasOwn(previewMap[file],role))return source;
  return '/previews/'+previewMap[file][role]+'.webp';
}

export function previewAttributes(source,role,escape,imagePath){
  const preview=previewUrl(source,role,imagePath);
  return 'src="'+escape(preview)+'"'+(preview===source?'':' data-original-image="'+escape(source)+'"');
}

export function restoreOriginal(image){
  const original=image?.dataset?.originalImage;
  if(!original)return;
  delete image.dataset.originalImage;
  image.src=original;
}

if(typeof document!=='undefined'){
  document.addEventListener('error',event=>restoreOriginal(event.target),true);
  for(const img of document.querySelectorAll('img[data-original-image]')){
    if(img.complete&&!img.naturalWidth)restoreOriginal(img);
  }
}
