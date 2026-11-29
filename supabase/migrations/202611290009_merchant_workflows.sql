begin;

create function public.merchant_stores() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.active_user() then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(private.store_dto(s) order by s.created_at,s.id),'[]')
  from public.store s join public.store_memberships m on m.store_id=s.id
  where m.user_id=auth.uid() and m.status<>'INACTIVE');
end $$;

create function public.merchant_update_store(sid uuid,details jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.merchant(sid) then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 perform 1 from public.store where id=sid for update;
 perform private.assert_merchant(sid);
 if length(trim(details->>'commercialName')) not between 2 and 120
  or length(coalesce(details->>'legalName',''))>160
  or nullif(details->>'ruc','') !~ '^[0-9]{11}$'
  or length(trim(details->>'businessType')) not between 2 and 120
  or coalesce(details->>'phone','') !~ '^[0-9]{7,9}$'
  or length(coalesce(details->>'address',''))>240
  or details->>'commercialName' is null or details->>'businessType' is null then
  raise exception 'Revisa los datos comerciales del negocio.' using errcode='22023';
 end if;
 update public.store set commercial_name=trim(details->>'commercialName'),legal_name=nullif(trim(details->>'legalName'),''),
  ruc=nullif(details->>'ruc',''),business_type=trim(details->>'businessType'),phone=details->>'phone',
  address=nullif(trim(details->>'address'),''),updated_at=clock_timestamp() where id=sid;
end $$;

create function public.update_own_profile(details jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.active_user() then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 if coalesce(length(trim(details->>'firstName')),0) not between 2 and 120
  or coalesce(length(trim(details->>'lastName')),0) not between 2 and 120
  or coalesce(details->>'phone','') !~ '^([0-9]{7,9})?$' then
  raise exception 'Revisa nombres, apellidos y teléfono.' using errcode='22023';
 end if;
 update public."user" set first_name=trim(details->>'firstName'),last_name=trim(details->>'lastName'),
  phone=nullif(details->>'phone',''),updated_at=clock_timestamp() where user_id=auth.uid();
end $$;

-- Enrich authorized results without changing calculations or historical contracts.
create or replace function public.financial_workspace(sid uuid,cid uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare workspace jsonb; customers jsonb; sales jsonb; payments jsonb;
begin
 workspace:=private.financial_workspace(sid,cid);
 select coalesce(jsonb_agg(item||jsonb_build_object('email',coalesce(c.email,''),'portalLinked',c.user_id is not null)),'[]')
 into customers from jsonb_array_elements(workspace->'customers') item
 join public.customer c on c.id=(item->>'id')::uuid and c.store_id=sid;
 select coalesce(jsonb_agg(item||jsonb_build_object('purchasedAt',s.purchased_at,'conditions',private.decimal_json(to_jsonb(c)))
  order by s.purchased_at,s.code),'[]') into sales from jsonb_array_elements(workspace->'sales') item
 join public.credit_sale s on s.id=(item->>'id')::uuid and s.store_id=sid
 join public.credit_conditions c on c.id=s.conditions_id;
 select coalesce(jsonb_agg(item||jsonb_build_object('allocations',coalesce((select jsonb_agg(private.decimal_json(to_jsonb(a))
  order by a.schedule_id,a.concept) from public.payment_allocations a where a.payment_id=(item->>'id')::uuid and a.store_id=sid),'[]'))
  order by item->>'date',item->>'receipt'),'[]') into payments from jsonb_array_elements(workspace->'payments') item;
 return workspace||jsonb_build_object('customers',customers,'sales',sales,'payments',payments);
end $$;

revoke all on function public.merchant_stores(),public.merchant_update_store(uuid,jsonb),public.update_own_profile(jsonb) from public,anon;
grant execute on function public.merchant_stores(),public.merchant_update_store(uuid,jsonb),public.update_own_profile(jsonb) to authenticated;
commit;
