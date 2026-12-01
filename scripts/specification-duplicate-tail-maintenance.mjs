const json=value=>"'"+JSON.stringify(value).replaceAll("'","''")+"'::jsonb";
export function specificationRepairSql(plans,{operation='spec-duplicate-tails-20261127',restore=false}={}) {
  if(!/^[a-z0-9-]+$/.test(operation)||!plans.length||plans.length>1500||new Set(plans.map(p=>p.id)).size!==plans.length)throw Error('Invalid repair scope');
  for(const p of plans){
    if(!Number.isSafeInteger(p.id)||p.id<1||!p.sku||!p.name||!p.category||!p.before||!p.after)throw Error('Missing identity or snapshot');
    for(const row of [p.before,p.after])if(Object.keys(row).some(k=>!['specifications','manual_overrides','description'].includes(k))||!row.specifications||Array.isArray(row.specifications)||!Object.hasOwn(row,'manual_overrides'))throw Error('Only approved content and its protection marks may change');
    if(Object.hasOwn(p.before,'description')!==Object.hasOwn(p.after,'description')||Object.hasOwn(p.after,'description')&&(!p.reviewed?.protectDescription||typeof p.after.description!=='string'||!p.after.description.trim()))throw Error('Description changes require a verified source and complete snapshots');
    if(JSON.stringify(p.before)===JSON.stringify(p.after))throw Error('Unchanged repair');
    if(p.reviewed&&(!/^https:\/\//.test(p.reviewed.source)||!Array.isArray(p.reviewed.keys)||!p.reviewed.keys.length||p.reviewed.keys.some(key=>typeof key!=='string'||!key||!p.reviewed.existingOperation&&(!Object.hasOwn(p.before.specifications,key)&&!Object.hasOwn(p.after.specifications,key)))))throw Error('Invalid manufacturer review');
    if(p.reviewed?.existingOperation){
      if(!/^[a-z0-9-]+$/.test(p.reviewed.existingOperation)||JSON.stringify(p.before.manual_overrides)!==JSON.stringify(p.after.manual_overrides))throw Error('Existing review must remain unchanged');
      const changed=[...new Set([...Object.keys(p.before.specifications),...Object.keys(p.after.specifications)])].filter(key=>JSON.stringify(p.before.specifications[key])!==JSON.stringify(p.after.specifications[key]));
      if(changed.some(key=>!p.reviewed.keys.includes(key)))throw Error('Change outside existing review');
    }
  }
  // The SQL editor/browser bridge has a message-size limit. Send the complete
  // before snapshot once and reconstruct the exact after snapshot from a patch.
  const compact=plans.map(p=>{
    const keys=[...new Set([...Object.keys(p.before.specifications),...Object.keys(p.after.specifications)])]
      .filter(key=>JSON.stringify(p.before.specifications[key])!==JSON.stringify(p.after.specifications[key]));
    return {id:p.id,sku:p.sku,brand:p.brand,name:p.name,category:p.category,before:p.before,
      after:{manual_overrides:p.after.manual_overrides,...(Object.hasOwn(p.after,'description')?{description:p.after.description}:{})},...(p.reviewed?{reviewed:p.reviewed}:{}),
      patch:Object.fromEntries(keys.filter(key=>Object.hasOwn(p.after.specifications,key)).map(key=>[key,p.after.specifications[key]])),
      removed:keys.filter(key=>!Object.hasOwn(p.after.specifications,key))};
  });
  const existingReviewCheck=`perform 1 from technoroom_maintenance.reviewed_product_content where product_id=(item->>'id')::bigint and sku=item->>'sku' and brand=item->>'brand' and operation=item->'reviewed'->>'existingOperation' and source=item->'reviewed'->>'source' and to_jsonb(specification_keys)=item->'reviewed'->'keys' and protect_description=coalesce((item->'reviewed'->>'protectDescription')::boolean,false) for update;
   if not found then raise exception 'Existing review changed';end if;`;
  return `begin;
set local lock_timeout='5s';set local statement_timeout='60s';set local technoroom.import_write='true';
create temporary table spec_tail_plan(payload jsonb) on commit drop;
alter table spec_tail_plan enable row level security;
insert into spec_tail_plan
select jsonb_agg((item-array['patch','removed'])||jsonb_build_object('after',(item->'after')||jsonb_build_object('specifications',((item->'before'->'specifications')-array(select jsonb_array_elements_text(item->'removed')))||(item->'patch'))))
from jsonb_array_elements(${json(compact)}) item;
do $repair$
declare item jsonb;original jsonb;expected jsonb;actual jsonb;restored jsonb;
begin
 if not(select relrowsecurity from pg_class where oid='technoroom_maintenance.product_repair_backup'::regclass) then raise exception 'Private backup required';end if;
 perform id from public.products where id in(select (value->>'id')::bigint from spec_tail_plan,jsonb_array_elements(payload)) order by id for update;
 for item in select value from spec_tail_plan,jsonb_array_elements(payload) loop
  select to_jsonb(p) into original from public.products p where p.id=(item->>'id')::bigint;
  if original is null or original->>'sku' is distinct from item->>'sku' or original->>'name' is distinct from item->>'name' or original->>'brand' is distinct from item->>'brand' or original->>'category' is distinct from item->>'category' or original->'is_active'<>'true'::jsonb then raise exception 'Product identity changed';end if;
  if exists(select 1 from jsonb_each(item->'${restore?'after':'before'}') e where original->e.key is distinct from e.value) then raise exception 'Snapshot changed';end if;
  ${restore?`select before_row into restored from technoroom_maintenance.product_repair_backup where operation='${operation}' and product_id=(item->>'id')::bigint;
  if restored is null or exists(select 1 from jsonb_each(item->'before') e where restored->e.key is distinct from e.value) then raise exception 'Backup missing or changed';end if;
  if item?'reviewed' then
   if item->'reviewed'?'existingOperation' then ${existingReviewCheck} else
   delete from technoroom_maintenance.reviewed_product_content where product_id=(item->>'id')::bigint and operation='${operation}' and sku=item->>'sku' and brand=item->>'brand';
   if not found then raise exception 'Review enrollment changed';end if;
   end if;
  end if;
  expected:=original||jsonb_build_object('specifications',restored->'specifications','manual_overrides',restored->'manual_overrides')||case when item->'before'?'description' then jsonb_build_object('description',restored->'description') else '{}'::jsonb end;`:`if exists(select 1 from technoroom_maintenance.product_repair_backup where operation='${operation}' and product_id=(item->>'id')::bigint) then raise exception 'Operation already backed up';end if;
  insert into technoroom_maintenance.product_repair_backup(operation,product_id,before_row,backed_up_at) values('${operation}',(item->>'id')::bigint,original,now());
  if item?'reviewed' then
   if not(select relrowsecurity from pg_class where oid='technoroom_maintenance.reviewed_product_content'::regclass) then raise exception 'Private review registry required';end if;
   if item->'reviewed'?'existingOperation' then ${existingReviewCheck} else
   if exists(select 1 from technoroom_maintenance.reviewed_product_content where product_id=(item->>'id')::bigint) then raise exception 'Product already reviewed';end if;
   insert into technoroom_maintenance.reviewed_product_content(product_id,sku,brand,source,protect_description,specification_keys,operation) values((item->>'id')::bigint,item->>'sku',item->>'brand',item->'reviewed'->>'source',coalesce((item->'reviewed'->>'protectDescription')::boolean,false),array(select jsonb_array_elements_text(item->'reviewed'->'keys')),'${operation}');
   end if;
  end if;
  expected:=original||(item->'after');`}
  perform set_config('technoroom.import_write',case when item?'reviewed' then 'false' else 'true' end,true);
  update public.products set specifications=expected->'specifications',manual_overrides=expected->'manual_overrides',description=expected->>'description' where id=(item->>'id')::bigint;
  select to_jsonb(p) into actual from public.products p where p.id=(item->>'id')::bigint;
  if (actual-'updated_at') is distinct from (expected-'updated_at') then raise exception 'Unexpected fields changed for %: %',item->>'id',(select string_agg(e.key,', ') from jsonb_each(actual) e where e.key<>'updated_at' and actual->e.key is distinct from expected->e.key);end if;
 end loop;
end $repair$;
select '${operation}' operation,${plans.length} expected_products,
 (select count(*) from technoroom_maintenance.product_repair_backup where operation='${operation}') backed_up_products,
 (select count(*) from public.products p join spec_tail_plan x on true join lateral jsonb_array_elements(x.payload) item on p.id=(item->>'id')::bigint where p.specifications=item->'${restore?'before':'after'}'->'specifications' and p.manual_overrides=item->'${restore?'before':'after'}'->'manual_overrides') verified_products;
commit;
`;
}
