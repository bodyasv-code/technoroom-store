import {previewMap} from './storefront-preview-map.js?v=20261228';

const origin='https://yioxzymgswewjphkuxjs.supabase.co';
const prefix='/storage/v1/object/public/product-images/';
export function previewUrl(source,role){
  if(typeof source!=='string'||!source.startsWith(origin+prefix))return source;
  const file=source.slice((origin+prefix).length);
  if(!Object.hasOwn(previewMap,file)||!Object.hasOwn(previewMap[file],role))return source;
  return '/previews/'+previewMap[file][role]+'.webp';
}

export function previewAttributes(source,role,escape){
  const preview=previewUrl(source,role);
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
