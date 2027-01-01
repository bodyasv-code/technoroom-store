import {cartProductIds,mergeCatalogRows} from './catalog-scope.js?v=20261013-cart-ids';

// Only the live cart lookup is authoritative, including when an item is missing.
// Never allow a later suggestion to supply a price or resurrect an inactive item.
export async function loadCheckoutCart(client,{columns,cart,recentIds}) {
  const ids=cartProductIds(cart);
  const current=ids.length
    ?await client.from('products').select(columns).eq('is_active',true).in('id',ids)
    :{data:[]};
  if(current.error)throw current.error;
  return {
    rows:current.data||[],
    async suggestions(){
      const rows=await loadStorefrontSelection(client,{
        columns,cart:[],recentIds:recentIds.filter(id=>!ids.includes(Number(id))),checkout:true
      });
      return rows.filter(row=>!ids.includes(Number(row.id)));
    }
  };
}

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
