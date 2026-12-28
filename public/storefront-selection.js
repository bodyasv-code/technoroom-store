import {cartProductIds,mergeCatalogRows} from './catalog-scope.js?v=20261013-cart-ids';

// A selection never fills the full catalog cache. The cart always reads current rows.
export async function loadStorefrontSelection(client,{columns,cart,recentIds,checkout}) {
  const cartIds=cartProductIds(cart);
  const ids=cartProductIds([...cartIds,...recentIds.slice(0,8)]);
  const active=()=>client.from('products').select(columns).eq('is_active',true);
  const [selection,extras]=await Promise.all([
    active().order('in_stock',{ascending:false}).order('created_at',{ascending:false})
      .order('id',{ascending:false}).limit(checkout?12:60),
    ids.length?active().in('id',ids):{data:[]}
  ]);
  if(extras.error)throw extras.error;
  // A failed recommendation list must not stop checkout.
  if(selection.error&&!checkout&&!ids.length)throw selection.error;
  const first=selection.error?[]:selection.data||[];
  return mergeCatalogRows(first.filter(row=>!ids.includes(Number(row.id))),extras.data||[]);
}
